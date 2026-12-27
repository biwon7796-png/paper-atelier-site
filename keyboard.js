'use strict';
(function(){
const {EditHistory,duplicateBlock,duplicatePage}=NoteBinderHistory;
const hist=new EditHistory(state);
let copied=null,applying=false,typingTarget=null,typingGroup=0,activeGroup=null;
const prefix='NOTEBINDER/1:';
const nativeSave=save;
function refreshButtons(){
 $('undoEdit').disabled=!hist.canUndo;
 $('redoEdit').disabled=!hist.canRedo;
 $('pasteEdit').disabled=!copied&&block()?.type!=='image';
}
save=function(){
 if(!applying)hist.observe(state,activeGroup);
 const ok=nativeSave();refreshButtons();return ok;
};
resetEditHistory=()=>{hist.reset(state);copied=null;typingTarget=null;activeGroup=null;refreshButtons()};
globalThis.NBEditStep=()=>{hist.breakGroup();hist.observe(state);refreshButtons()};
const typing=target=>target instanceof Element&&(target.closest('textarea,input,select,[contenteditable]:not([contenteditable="false"])')!==null||target.isContentEditable);
document.addEventListener('input',event=>{
 if(!typing(event.target))return;
 if(typingTarget!==event.target){typingTarget=event.target;typingGroup++}
 activeGroup=typingGroup;
 queueMicrotask(()=>{activeGroup=null});
},true);
document.addEventListener('focusout',()=>{typingTarget=null;activeGroup=null;hist.breakGroup()},true);
/* Screens that cover the editor. Only <dialog> used to be checked, so Delete on the home screen removed a page of the
   binder hidden behind it. While one of these is open the editor shortcuts stay silent. */
const COVERS='dialog[open],#uxHome:not([hidden]),#uxPreviewView,#eduRoot:not([hidden]),.sig-zoom';
const modalOpen=()=>document.querySelector(COVERS)!==null;
const modalKind=()=>{const c=document.querySelector(COVERS);return c?(c.id||'dialog'):''};
/* A whole page is removed by key only from the canvas or the page list, never from a toolbar button or an empty focus. */
const pageFocus=()=>{const a=document.activeElement;return a===$('canvas')||!!a?.closest?.('#canvas,#pages')};
globalThis.NBKeyScope={covered:modalOpen};
const focusedInput=()=>typing(document.activeElement);
function snapshotSelection(){return block()?{kind:'block',data:clone(block())}:{kind:'page',data:clone(page())}}
function serialize(x){return prefix+JSON.stringify(x)}
function validBlock(b){return b&&typeof b==='object'&&Object.hasOwn(labels,b.type)&&typeof b.label==='string'&&typeof b.text==='string'&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>0&&b.h>0&&b.w<=100&&b.h<=100&&b.x>=0&&b.y>=0&&b.x+b.w<=100.01&&b.y+b.h<=100.01&&(b.decoration==null||NBDecoration.validBlock(b))&&(b.inkSource==null||NBInk.valid(b.inkSource))}
function parseClip(s){
 if(typeof s!=='string'||!s.startsWith(prefix)||s.length>8*1024*1024)return null;
 try{const q=JSON.parse(s.slice(prefix.length));if(q.kind==='block'&&validBlock(q.data))return q;if(q.kind==='page'&&q.data&&typeof q.data.title==='string'&&typeof q.data.date==='string'&&typeof q.data.accent==='string'&&Number.isFinite(q.data.spacing)&&Array.isArray(q.data.blocks)&&q.data.blocks.length<=500&&q.data.blocks.every(validBlock)&&(q.data.ink==null||NBInk.valid(q.data.ink)))return q}catch{}
 return null;
}
function focusCanvas(){const canvas=$('canvas');canvas.focus({preventScroll:true})}
function restore(val){
 if(!val)return false;
 applying=true;
 try{state=val;selected=null;drag=null;renderTemplates();render()}
 finally{applying=false;refreshButtons()}
 focusCanvas();return true;
}
function undo(){if(restore(hist.undo()))toast('실행 취소');else toast('취소할 편집이 없습니다.')}
function redo(){if(restore(hist.redo()))toast('다시 실행');else toast('다시 실행할 편집이 없습니다.')}
function pasteObject(item){
 hist.breakGroup();
 if(item.kind==='block'){
  if(page().blocks.length>=500){toast('영역은 최대 500개까지 추가할 수 있습니다.');return false}
  const q=duplicateBlock(item.data,uid);page().blocks.push(q);selected=q.id;
 }else{
  if(state.pages.length>=1000){toast('바인더는 최대 1,000장까지 지원합니다.');return false}
  const q=duplicatePage(item.data,uid);state.pages.splice(state.pages.indexOf(page())+1,0,q);state.active=q.id;selected=null;
 }
 render();focusCanvas();toast(item.kind==='block'?'영역 붙여넣기':'페이지 붙여넣기');return true;
}
function pasteText(text){
 if(!text||!text.trim())return;
 if(page().blocks.length>=500){toast('영역은 최대 500개까지 추가할 수 있습니다.');return}
 hist.breakGroup();let q=b('text',8,15,75,35,'',text);page().blocks.push(q);selected=q.id;render();focusCanvas();toast('텍스트 영역을 추가했습니다.');
}
function removeSelected(){
 hist.breakGroup();
 if(block()){page().blocks=page().blocks.filter(q=>q.id!==selected);selected=null;render();focusCanvas();toast('영역 삭제');return true}
 if(state.pages.length===1){toast('최소 한 페이지가 필요합니다.');return false}
 let i=state.pages.indexOf(page());state.pages.splice(i,1);state.active=state.pages[Math.min(i,state.pages.length-1)].id;selected=null;render();focusCanvas();toast('페이지 삭제 · 실행 취소(Ctrl+Z)로 되돌릴 수 있습니다.');return true;
}
function capture(){copied=snapshotSelection();refreshButtons();toast(copied.kind==='block'?'영역 복사됨':'페이지 복사됨');return copied}
function toolbarCopy(){const item=capture();if(navigator.clipboard?.writeText)navigator.clipboard.writeText(serialize(item)).catch(()=>{});focusCanvas()}
function toolbarPaste(){const q=block();if(q?.type==='image'){pasteImageButton(q,copied?()=>pasteObject(copied):undefined);return}if(copied)pasteObject(copied);else toast('먼저 페이지 또는 영역을 복사하세요.')}
function duplicate(){pasteObject(snapshotSelection())}
function nudge(key,multiple){
 const q=block();if(!q)return false;
 const step=multiple?5:1;let x=q.x,y=q.y;
 if(key==='ArrowLeft')x-=step;else if(key==='ArrowRight')x+=step;else if(key==='ArrowUp')y-=step;else y+=step;
 hist.breakGroup();q.x=clamp(x,0,100-q.w);q.y=clamp(y,0,100-q.h);render();focusCanvas();return true
}
const priorBlockSettings=renderBlockSettings;renderBlockSettings=function(){priorBlockSettings();refreshButtons()};
$('undoEdit').onclick=undo;$('redoEdit').onclick=redo;$('copyEdit').onclick=toolbarCopy;$('pasteEdit').onclick=toolbarPaste;$('duplicateEdit').onclick=duplicate;
$('canvas').tabIndex=0;$('canvas').setAttribute('aria-label','노트 편집 캔버스');
document.addEventListener('copy',e=>{
 if(modalOpen()||typing(e.target)||focusedInput()||window.getSelection()?.toString())return;
 if(!e.clipboardData)return;
 const item=capture();e.clipboardData.setData('text/plain',serialize(item));e.preventDefault();
});
document.addEventListener('cut',e=>{
 if(modalOpen()||typing(e.target)||focusedInput()||window.getSelection()?.toString()||!e.clipboardData)return;
 if(!block()&&!pageFocus())return;
 if(!block()&&state.pages.length===1){e.preventDefault();toast('최소 한 페이지가 필요합니다.');return}
 const item=capture();e.clipboardData.setData('text/plain',serialize(item));e.preventDefault();removeSelected();
});
document.addEventListener('paste',e=>{
 if(modalOpen()||typing(e.target)||focusedInput()||!e.clipboardData)return;
 const image=NBImagePaste.fromEvent(e.clipboardData);
 if(image){e.preventDefault();const q=block();if(q?.type==='image'){hist.breakGroup();assignLocalImage(q,image)}else toast('이미지 박스를 먼저 선택해 주세요.');return}
 const text=e.clipboardData.getData('text/plain'),item=parseClip(text);
 if(item){e.preventDefault();copied=item;pasteObject(item)}
 else if(text.startsWith(prefix)){e.preventDefault();toast('복사한 디자인 형식을 확인해 주세요.')}
 else if(text.trim()){e.preventDefault();pasteText(text)}
});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||e.keyCode===229||typing(e.target)||focusedInput())return;
 const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
 if(modalOpen()){
  /* Preview shows this binder: saving and printing it stay available. On home only saving does. */
  const kind=modalKind();if(!(mod&&!e.altKey&&(k==='s'&&['uxHome','uxPreviewView'].includes(kind)||k==='p'&&kind==='uxPreviewView')))return;
 }
 if(mod&&!e.altKey){
  if(k==='z'){e.preventDefault();e.shiftKey?redo():undo();return}
  if(k==='y'){e.preventDefault();redo();return}
  if(k==='d'){e.preventDefault();duplicate();return}
  if(k==='s'){e.preventDefault();if(save())toast('현재 바인더 저장됨');else storageWarning();return}
  if(k==='p'){e.preventDefault();$('print').click();return}
  // Copy, cut and paste use the native ClipboardEvent to access the system clipboard.
 }
 if(!mod&&!e.altKey){
  if(e.key==='Delete'||e.key==='Backspace'){if(!block()&&(!pageFocus()||e.repeat))return;e.preventDefault();removeSelected();return}
  if(e.key==='Escape'){selected=null;renderPaper();renderBlockSettings();focusCanvas();return}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)&&block()){e.preventDefault();nudge(e.key,e.shiftKey)}
 }
});
$('shortcutHelp').onclick=()=>{
 const body=openStudio('편집 단축키','텍스트 입력 중에는 브라우저의 기본 편집 단축키가 유지됩니다.',false);
 const rows=[['Ctrl / ⌘ + C','선택 영역 또는 현재 페이지 복사'],['Ctrl / ⌘ + V','디자인 붙여넣기 · 이미지 박스에 이미지 · 일반 텍스트는 새 영역'],['Ctrl / ⌘ + X','잘라내기'],['Ctrl / ⌘ + D','복제'],['Ctrl / ⌘ + Z','실행 취소 (최대 50회, 메모리 한도 내)'],['Ctrl / ⌘ + Y · Shift + Z','다시 실행'],['Delete / Backspace','선택 영역 또는 현재 페이지 삭제'],['방향키 · Shift + 방향키','선택 영역 이동 (1% · 5%)'],['Esc','영역 선택 해제']];
 for(const [key,desc] of rows){const row=el('div','shortcut-row');row.append(el('kbd','',key),el('span','',desc));body.append(row)}
 body.append(el('p','hint','작업 기록은 현재 바인더의 편집 세션에만 보관되며, 페이지 새로고침 또는 다른 바인더 전환 시 초기화됩니다. 상품 버전 기록과는 별개입니다.'));
};
refreshButtons();
})();
