/* 글자 바로 고치기 — a text box on the page can be edited where it is: double-click it (desktop) or tap it once
   more after selecting it (touch). Before, words could only be changed in the settings panel far below the page on a
   phone, so finished designs looked as if they could not be edited. Uses the same document and save path. */
(function(){
'use strict';
if(typeof document==='undefined'||typeof state==='undefined'||typeof renderPaper!=='function')return;
const canvas=document.getElementById('canvas')||document.body;let sheet=null,down=null;
const blockOf=id=>{for(const p of state.pages){const b=p.blocks.find(x=>x.id===id);if(b)return b}return null};
function close(commit=true){if(!sheet)return;const s=sheet;sheet=null;s.remove();if(commit){try{save()}catch(e){}}}
function open(id){const blk=blockOf(id);if(!blk||blk.type!=='text'||blk.locked)return;close();
 const s=document.createElement('div');s.className='qte';s.setAttribute('role','dialog');s.setAttribute('aria-label','글자 고치기');
 const head=document.createElement('div');head.className='qte-head';head.textContent='글자 고치기';
 const ta=document.createElement('textarea');ta.value=blk.text||'';ta.rows=Math.min(8,Math.max(2,(blk.text||'').split('\n').length+1));
 const before=blk.text;ta.oninput=()=>{blk.text=ta.value;renderPaper()};
 const row=document.createElement('div');row.className='qte-row';
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='되돌리기';cancel.onclick=()=>{blk.text=before;renderPaper();close(false);try{save()}catch(e){}};
 const done=document.createElement('button');done.type='button';done.className='primary';done.textContent='완료';done.onclick=()=>{close(true);if(typeof renderBlockSettings==='function')renderBlockSettings()};
 row.append(cancel,done);s.append(head,ta,row);s.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();done.click()}e.stopPropagation()});
 document.body.append(s);sheet=s;place();ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}
/* keep the sheet on screen above the on-screen keyboard (visualViewport) and never taller than the visible area */
function place(){if(!sheet)return;const vv=window.visualViewport;const vh=vv?vv.height:window.innerHeight,top=vv?vv.offsetTop:0;const bottom=Math.max(0,window.innerHeight-(vh+top));
 sheet.style.bottom=(bottom+12)+'px';sheet.style.maxHeight=Math.max(160,vh-24)+'px';const ta=sheet.querySelector('textarea');if(ta)ta.style.maxHeight=Math.max(64,vh-150)+'px'}
if(window.visualViewport){window.visualViewport.addEventListener('resize',place);window.visualViewport.addEventListener('scroll',place)}window.addEventListener('resize',place);
/* photo boxes of finished designs are library pictures (asset blocks); tapping one again lets the user pick their
   own photo, which is fitted to the box and stored as an ordinary image block (same place, crop and position) */
const PHOTO=/^photo\d?$/;
function pickPhoto(id){const blk=blockOf(id);if(!blk||!(blk.type==='asset'&&PHOTO.test(blk.field||'')||blk.type==='image'))return;
 const inp=document.createElement('input');inp.type='file';inp.accept='image/png,image/jpeg,image/webp';
 inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;try{const [pw,ph]=dimensions();const r=await NBImagePaste.fitImage(f,{wmm:pw*blk.w/100,hmm:ph*blk.h/100,fit:blk.fit==='contain'?'contain':'cover'});const src=r.src;
  const old=JSON.parse(JSON.stringify(blk));blk.type='image';blk.image=src;delete blk.asset;delete blk.imageRef;delete blk.imageMigrated;blk.fit=blk.fit||'cover';blk.label=blk.label||'사진';
  if(!save()){Object.keys(blk).forEach(k=>delete blk[k]);Object.assign(blk,old);toast('저장 공간이 부족해 사진을 바꾸지 못했습니다.');return}renderPaper();if(typeof renderBlockSettings==='function')renderBlockSettings();toast('사진을 바꿨습니다.'+(r.ppi?' ('+NBImagePaste.ppiNote(r.ppi)+')':''))}
  catch(e){toast(e.message||'사진을 읽지 못했습니다.')}};inp.click()}
const photoEl=t=>{const el=t instanceof Element?t.closest('#paper .block'):null;if(!el)return null;const b=blockOf(el.dataset.id);return b&&(b.type==='asset'&&PHOTO.test(b.field||'')||b.type==='image')?el:null};
const textEl=t=>t instanceof Element?t.closest('#paper .block.text'):null;
document.addEventListener('dblclick',e=>{const el=textEl(e.target);if(el){e.preventDefault();open(el.dataset.id);return}const ph=photoEl(e.target);if(ph){e.preventDefault();pickPhoto(ph.dataset.id)}});
document.addEventListener('pointerdown',e=>{const el=textEl(e.target)||photoEl(e.target);down=el?{id:el.dataset.id,photo:!el.classList.contains('text'),was:selected===el.dataset.id,x:e.clientX,y:e.clientY,t:Date.now()}:null},true);
document.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||!d.was)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6||Date.now()-d.t>600)return;const tgt=(textEl(e.target)||photoEl(e.target))?.dataset.id;if(tgt!==d.id)return;if(d.photo)pickPhoto(d.id);else open(d.id)},true);
document.addEventListener('pointerdown',e=>{if(sheet&&!sheet.contains(e.target)&&!textEl(e.target))close(true)});
window.NBQuickText={open,close,pickPhoto};
})();
