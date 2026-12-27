/* 글자 바로 고치기 — a text box on the page can be edited where it is: double-click it (desktop) or tap it once
   more after selecting it (touch). Before, words could only be changed in the settings panel far below the page on a
   phone, so finished designs looked as if they could not be edited. Uses the same document and save path. */
(function(){
'use strict';
if(typeof document==='undefined'||typeof state==='undefined'||typeof renderPaper!=='function')return;
let sheet=null,now=null,down=null;const W=NBWriting;
const blockOf=id=>{for(const p of state.pages){const b=p.blocks.find(x=>x.id===id);if(b)return b}return null};
const docked=()=>!!window.NBWritingMode?.on();
/* words are stored while writing, not only at the end: a phone may close the app at any moment. The save runs inside an
   input event, so all words of one place stay one step of the editor's undo. */
let timer=0,saving=false,ok=true;const store=()=>{clearTimeout(timer);timer=0;ok=save()};
const flush=()=>{if(!timer||!sheet)return;saving=true;try{sheet.ta.dispatchEvent(new Event('input',{bubbles:true}))}finally{saving=false}};
window.addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
function close(commit=true){if(!sheet)return;flush();const s=sheet;sheet=null;now=null;s.remove();document.body.classList.remove('qte-open');window.NBWritingMode?.mark();if(commit){try{save()}catch(e){}}if(s.title)try{renderPages();controls()}catch(e){}}
const target=a=>a.id==='title'?page():blockOf(a.id);
function put(v){const q=target(now);if(now.id==='title'){q.title=v.replace(/\n+/g,' ');sheet.title=true;return}
 const [,h]=dimensions(),m=margins(state.pages.indexOf(page())),t=W.written(q,now.part,v,W.room(q,page(),(h-m.t-m.b)*q.h/100));
 if(now.fit){if(t)q.fitNoteLines=true;else delete q.fitNoteLines}q.text=t;now.box?.()}
const value=a=>a.id==='title'?page().title:W.read(blockOf(a.id),a.part);
/* one place after another in the same box, so the keyboard stays */
function load(a){const {ta}=sheet,q=target(a),v=value(a);if(now){flush();document.dispatchEvent(new Event('focusout'))}
 now={...a,start:v,raw:a.id==='title'?q.title:q.text,fit:a.id!=='title'&&W.ruleFit(q),steps:[v],typed:false,box:a.id==='title'?null:window.NBPen?.refit(q)};
 const list=W.areas(page()),i=list.findIndex(x=>x.id===a.id&&x.part===a.part);sheet.name.textContent=a.name;sheet.count.textContent=list.length>1?(i+1)+' / '+list.length:'';
 sheet.prev.disabled=i<1;sheet.next.disabled=i>=list.length-1;sheet.prev.onclick=()=>load(list[i-1]);sheet.next.onclick=()=>load(list[i+1]);
 ta.value=v;ta.rows=docked()?a.one?1:4:Math.min(8,Math.max(2,v.split('\n').length+1));window.NBPen?.source(sheet,a.id==='title'?null:q);ta.focus({preventScroll:true});ta.setSelectionRange(v.length,v.length);note();window.NBWritingMode?.mark(a);place();window.NBWritingMode?.reveal(a,sheet)}
function note(){if(!sheet)return;const q=target(now),mm=now.id==='title'?5:NBTextSpacing.supported.has(q.type)?NBTextSpacing.layout(q,page()).font:q.font||3.5,n=now.id==='title'?null:document.querySelector('#paper .block[data-id="'+now.id+'"]'),over=n&&q.text&&n.scrollHeight>n.clientHeight+2;
 sheet.info.textContent=!ok?'저장하지 못했습니다. 저장 공간을 확인해 주세요.':over?'칸보다 글이 깁니다. 넘친 부분은 인쇄되지 않을 수 있습니다.':'인쇄 글자 '+(mm*72/25.4).toFixed(1)+'pt';sheet.info.classList.toggle('warn',!ok||!!over);
 sheet.undo.disabled=now.steps.length<2;sheet.back.disabled=sheet.ta.value===now.start}
function open(id,part){const list=W.areas(page()),a=list.find(x=>x.id===id&&(part==null||x.part===part));if(!a)return;if(sheet&&docked()){load(a);return}close();
 const mk=(t,c,text)=>{const e=document.createElement(t);if(c)e.className=c;if(text)e.textContent=text;if(t==='button')e.type='button';return e};
 const s=mk('div','qte'+(docked()?' qte-dock':''));s.setAttribute('role','dialog');s.setAttribute('aria-label','글 쓰기');
 const head=mk('div','qte-head'),foot=mk('div','qte-row'),done=mk('button','primary','완료'),ta=mk('textarea');Object.assign(s,{ta,name:mk('span','qte-name'),count:mk('span','qte-count'),info:mk('span','qte-info'),undo:mk('button','','↶'),back:mk('button','','원본 복원'),prev:mk('button','','‹ 이전 칸'),next:mk('button','','다음 칸 ›')});
 s.undo.title='방금 쓴 글 취소';s.undo.setAttribute('aria-label','방금 쓴 글 취소');s.back.title='이 칸을 열었을 때의 글로 되돌립니다';s.info.setAttribute('role','status');
 ta.setAttribute('aria-label','글 쓰기');ta.dir='auto';ta.spellcheck=false;ta.setAttribute('autocorrect','off');ta.setAttribute('autocapitalize','off');
 let last=0,composing=false;ta.addEventListener('compositionstart',()=>composing=true);ta.addEventListener('compositionend',()=>{composing=false});
 ta.oninput=()=>{if(!saving){now.typed=true;put(ta.value);renderPaper();const n=Date.now();if(!composing){if(n-last>700||Math.abs(ta.value.length-now.steps.at(-1).length)>20)now.steps.push(ta.value);else now.steps[now.steps.length-1]=ta.value;if(now.steps.length===1)now.steps.unshift(now.start);last=n}clearTimeout(timer);timer=setTimeout(flush,500)}else store();note()};
 const set=v=>{ta.value=v;ta.dispatchEvent(new Event('input',{bubbles:true}))};
 s.undo.onclick=()=>{if(now.steps.length<2)return;now.steps.pop();const v=now.steps.at(-1),keep=now.steps.slice();set(v);now.steps=keep;last=0;ta.focus({preventScroll:true});note()};
 s.back.onclick=()=>{const q=target(now),n=now;set(n.start);if(n.id==='title')q.title=n.raw;else{q.text=n.raw;if(n.fit)delete q.fitNoteLines;n.box?.()}renderPaper();ta.focus({preventScroll:true});note()};
 done.onclick=()=>{close(true);if(typeof renderBlockSettings==='function')renderBlockSettings()};
 head.append(s.name,s.count,s.undo,done);foot.append(s.prev,s.next,s.info,s.back);s.append(head,ta,foot);
 s.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Enter'&&now.one&&!e.isComposing){e.preventDefault();done.click()}e.stopPropagation()});
 /* pressing a button must not close the keyboard */
 s.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault()});s.addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
 document.body.append(s);document.body.classList.add('qte-open');sheet=s;ok=true;load(a)}
/* keep the sheet on screen above the on-screen keyboard (visualViewport) and never taller than the visible area */
function place(){if(!sheet)return;const vv=window.visualViewport;const vh=vv?vv.height:window.innerHeight,top=vv?vv.offsetTop:0;const bottom=Math.max(0,window.innerHeight-(vh+top)),dock=sheet.classList.contains('qte-dock');sheet.classList.toggle('qte-tight',dock&&vh<360);
 sheet.style.bottom=(bottom+(dock?0:12))+'px';sheet.style.maxHeight=Math.max(160,vh-24)+'px';sheet.ta.style.maxHeight=Math.max(64,dock?vh*(vh<360?.28:.42):vh-170)+'px'}
/* the keyboard has just come up: show the place above it, but never move the page once words are being written */
function moved(){place();if(sheet&&!now.typed)window.NBWritingMode?.reveal(now,sheet)}
if(window.visualViewport){window.visualViewport.addEventListener('resize',moved);window.visualViewport.addEventListener('scroll',place)}window.addEventListener('resize',moved);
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
/* a double press writes into ruled paper, boxes and table cells too, not only into text boxes */
const noteAt=t=>{const el=t instanceof Element?t.closest('#paper .block'):null;if(!el||!W.writable(blockOf(el.dataset.id)))return null;const td=t.closest('td');return {id:el.dataset.id,part:td?td.parentElement.rowIndex+','+td.cellIndex:null}};
/* the first press draws the paper again, so the browser sends no dblclick for these blocks: two quick presses count */
let press=null,tap=null;document.addEventListener('pointerdown',e=>{const n=e.button===0&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey&&!e.target.classList?.contains('resize')?noteAt(e.target):null;press=n&&{...n,x:e.clientX,y:e.clientY}},true);
document.addEventListener('pointerup',e=>{const d=press;press=null;if(!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>4){tap=null;return}const t=Date.now();if(tap&&tap.id===d.id&&tap.part===d.part&&t-tap.t<450){tap=null;if(!sheet)setTimeout(()=>{if(!sheet)open(d.id,d.part)})}else tap={...d,t}},true);
document.addEventListener('dblclick',e=>{const el=textEl(e.target);if(el){e.preventDefault();open(el.dataset.id);return}const ph=photoEl(e.target);if(ph){e.preventDefault();pickPhoto(ph.dataset.id)}});
document.addEventListener('pointerdown',e=>{const el=textEl(e.target)||photoEl(e.target);down=el?{id:el.dataset.id,photo:!el.classList.contains('text'),was:selected===el.dataset.id,x:e.clientX,y:e.clientY,t:Date.now()}:null},true);
document.addEventListener('pointerup',e=>{const d=down;down=null;if(!d||!d.was)return;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6||Date.now()-d.t>600)return;const tgt=(textEl(e.target)||photoEl(e.target))?.dataset.id;if(tgt!==d.id)return;if(d.photo)pickPhoto(d.id);else open(d.id)},true);
document.addEventListener('pointerdown',e=>{if(sheet&&!sheet.classList.contains('qte-dock')&&!sheet.contains(e.target)&&!textEl(e.target))close(true)});
window.NBQuickText={open,close,pickPhoto,get sheet(){return sheet}};
})();
