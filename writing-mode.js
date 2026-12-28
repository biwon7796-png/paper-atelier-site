/* PA-MOBILE-EDITOR-USABILITY-01: 기록 / 디자인 on phones and tablets.
   기록 (the start): one press on a place opens the writing sheet, nothing on the paper can move, a finger scrolls the page.
   디자인: a press selects, only the round handle (or the arrow buttons) moves, the corner handle resizes; every tool stays.
   With a mouse on a wide screen nothing here is active and the editor works as before. The mode is not stored.
   PA-DESKTOP-PEN-DRAWING-01: there 「펜으로 쓰기」 opens the same 기록 (desk) and 디자인 closes it again. */
(function(){
'use strict';
if(typeof document==='undefined'||typeof state==='undefined'||typeof renderPaper!=='function'||!window.NBSmartUI)return;
const W=NBWriting,S=NBSmart,U=NBSmartUI,slim=matchMedia('(max-width:650px)'),touch=matchMedia('(pointer:coarse)'),canvas=$('canvas'),body=document.body;
let mode='write',place=null,desk=false;
const on=()=>slim.matches||touch.matches||desk,design=()=>mode==='design';
const mk=(t,c,text,fn)=>{const e=el(t,c,text);if(t==='button'){e.type='button';if(fn)e.onclick=fn}return e};
const nodeOf=id=>document.querySelector('#paper .block[data-id="'+id+'"]');
const boxOf=a=>{if(a.id==='title')return document.querySelector('#paper .paperTitle');const n=nodeOf(a.id);if(!n||a.part==null)return n;const [r,c]=a.part.split(',').map(Number);return n.querySelector('table')?.rows[r]?.cells[c]||n};
/* ---------- bar: mode, undo, save ---------- */
const bar=mk('div','wm-bar'),seg=mk('div','wm-seg');bar.id='wmBar';seg.setAttribute('role','group');seg.setAttribute('aria-label','편집 방식');
const tabs=[['write','기록'],['design','디자인']].map(([k,l])=>{const b=mk('button','',l,()=>setMode(k));b.dataset.wm=k;seg.append(b);return b});
const undo=mk('button','wm-icon','↶',()=>$('undoEdit').click()),redo=mk('button','wm-icon','↷',()=>$('redoEdit').click()),keep=mk('button','wm-save','저장',()=>($('uxSave')||{click(){save()}}).click()),hint=mk('p','wm-hint');
undo.setAttribute('aria-label','실행 취소');redo.setAttribute('aria-label','다시 실행');bar.append(seg,undo,redo,keep,hint);
canvas.parentElement.insertBefore(bar,canvas.parentElement.querySelector('.toolbar'));
const sync=()=>{undo.disabled=$('undoEdit').disabled;redo.disabled=$('redoEdit').disabled};
new MutationObserver(sync).observe($('undoEdit').parentElement,{subtree:true,attributes:true,attributeFilter:['disabled']});
/* ---------- bar for the selected element ---------- */
const pick=mk('div','wm-pick'),pickName=mk('span','wm-pick-name');pick.id='wmPick';pick.setAttribute('role','toolbar');pick.setAttribute('aria-label','선택한 요소');
const STEP=.5,list=()=>page().blocks.filter(b=>U.sel.has(b.id));
const geo=()=>{const [pw,ph]=dimensions(),m=margins(state.pages.indexOf(page()));return {pw,ph,l:m.l,r:m.r,t:m.t,b:m.b}};
const done=()=>{renderPaper();renderBlockSettings();save()};
function nudge(dx,dy){const l=list(),g=geo();if(!l.length||l.some(b=>b.locked))return;const bb=S.union(l.map(b=>S.toMM(b,g))),c=S.clampPage({...bb,x:bb.x+dx,y:bb.y+dy},g);S.moveUnit(l,c.x-bb.x,c.y-bb.y,g);done()}
const arrows=[['◀','왼쪽',-1,0],['▲','위',0,-1],['▼','아래',0,1],['▶','오른쪽',1,0]].map(([t,n,x,y])=>{const b=mk('button','wm-icon',t,()=>nudge(x*STEP,y*STEP));b.setAttribute('aria-label',n+'으로 '+STEP+'mm 이동');return b});
arrows[1].setAttribute('aria-label','위로 '+STEP+'mm 이동');arrows[2].setAttribute('aria-label','아래로 '+STEP+'mm 이동');
const write=mk('button','','글 쓰기',()=>{const b=list()[0];if(b)NBQuickText.open(b.id)}),lock=mk('button','','잠금',()=>U.doLock(!list().every(b=>b.locked))),more=mk('button','','설정',()=>{const s=$('blockSettings').closest('section');fold(s,false);$('blockSettings').scrollIntoView({block:'start'})});
pick.append(pickName,more,...arrows,write,lock);body.append(pick);
function drawPick(){const l=on()&&design()&&!body.classList.contains('ux-home-open')?list():[];pick.hidden=!l.length;body.classList.toggle('wm-picked',!!l.length);if(!l.length)return;
 const locked=l.some(b=>b.locked);pickName.textContent=(l.length>1?l.length+'개 선택':S.layerName(l[0],labels,id=>typeof NBAssetStore!=='undefined'?NBAssetStore.get(id)?.name:null))+(locked?' · 잠김':'');
 for(const a of arrows)a.disabled=locked;write.hidden=l.length>1||!W.writable(l[0]);lock.textContent=l.every(b=>b.locked)?'잠금 해제':'잠금'}
/* ---------- handles: kept outside the paper, which is drawn again on every change ---------- */
const grips=mk('div','wm-grips'),frame=mk('div','wm-frame'),move=mk('div','wm-grip wm-move','✥'),size=mk('div','wm-grip wm-size','⤡');move.setAttribute('aria-hidden','true');size.setAttribute('aria-hidden','true');grips.append(frame,move,size);canvas.append(grips);
function drawGrips(){const l=on()&&design()?list():[],ns=l.map(b=>nodeOf(b.id)).filter(Boolean);grips.hidden=!ns.length;grips.classList.toggle('locked',l.some(b=>b.locked));if(grips.hidden)return;
 const c=canvas.getBoundingClientRect(),rs=ns.map(n=>n.getBoundingClientRect()),x=Math.min(...rs.map(r=>r.left)),y=Math.min(...rs.map(r=>r.top)),r=Math.max(...rs.map(r=>r.right)),b=Math.max(...rs.map(r=>r.bottom)),X=v=>v-c.left+canvas.scrollLeft-canvas.clientLeft,Y=v=>v-c.top+canvas.scrollTop-canvas.clientTop;
 Object.assign(frame.style,{left:X(x)+'px',top:Y(y)+'px',width:r-x+'px',height:b-y+'px'});Object.assign(move.style,{left:Math.max(2,X((x+r)/2)-22)+'px',top:Math.max(2,Y(y)-34)+'px'});Object.assign(size.style,{left:Math.min(canvas.scrollWidth-42,X(r)-12)+'px',top:Y(b)-12+'px'})}
let drag=null;
for(const [h,resize] of [[move,false],[size,true]]){
 h.addEventListener('pointerdown',ev=>{if(ev.button!==0||drag)return;ev.preventDefault();ev.stopPropagation();const l=list();if(!l.length||l.some(b=>b.locked))return;const g=geo(),rect=$('paper').querySelector('.content').getBoundingClientRect(),orig=new Map(l.map(b=>[b.id,{...b}]));h.setPointerCapture(ev.pointerId);h.classList.add('on');
  drag={h,resize,id:ev.pointerId,x:ev.clientX,y:ev.clientY,k:(g.pw-g.l-g.r)/rect.width,g,l,orig,box:S.union([...orig.values()].map(o=>S.toMM(o,g))),cand:S.candidates(page(),g,{exclude:new Set(orig.keys())}),moved:false}});
 h.addEventListener('pointermove',ev=>{const d=drag;if(!d||ev.pointerId!==d.id)return;const dx=(ev.clientX-d.x)*d.k,dy=(ev.clientY-d.y)*d.k,g=d.g,o=d.box,thr=5*d.k;if(!d.moved&&Math.hypot(ev.clientX-d.x,ev.clientY-d.y)<4)return;d.moved=true;for(const b of d.l)Object.assign(b,d.orig.get(b.id));
  if(!d.resize){let x=o.x+dx,y=o.y+dy;if(U.prefs.snap){const s=S.snap({...o,x,y},d.cand,thr);x+=s.dx;y+=s.dy}const c=S.clampPage({...o,x,y},g);S.moveUnit(d.l,c.x-o.x,c.y-o.y,g)}
  else if(d.l.length>1)S.scaleGroup(d.l,Math.max(.1,(o.w+dx)/o.w),g);
  else{const b=d.l[0],ratio=b.lockRatio??b.type==='asset',w=Math.min(g.pw-o.x,Math.max(2,o.w+dx)),t=ratio?o.h*w/o.w:Math.max(2,o.h+dy);S.setMM(b,S.clampPage({x:o.x,y:o.y,w,h:Math.min(t,g.ph-o.y)},g),g)}
  for(const b of d.l){const n=nodeOf(b.id);if(n)Object.assign(n.style,{left:b.x+'%',top:b.y+'%',width:b.w+'%',height:b.h+'%'})}drawGrips()});
 const end=ok=>ev=>{const d=drag;if(!d||ev.pointerId!==d.id)return;drag=null;h.classList.remove('on');if(!ok)for(const b of d.l)Object.assign(b,d.orig.get(b.id));if(d.moved){if(ok)done();else renderPaper()}};
 h.addEventListener('pointerup',end(true));h.addEventListener('pointercancel',end(false))}
/* ---------- fingers on the paper ----------
   The editor took every touch as the start of a drag, so scrolling over a page also moved its elements. Here a touch does
   nothing by itself: the browser scrolls or zooms, and only a real press (its click) selects or writes. */
const onPaper=t=>t instanceof Element&&!!$('paper')?.contains(t);
for(const type of ['pointerdown','dblclick'])window.addEventListener(type,ev=>{if(on()&&onPaper(ev.target)){if(type==='pointerdown')window.NBPen?.press(ev);ev.stopImmediatePropagation()}},true);
const PHOTO=q=>q&&!q.locked&&!q.hidden&&(q.type==='asset'&&/^photo\d?$/.test(q.field||'')||q.type==='image'&&!q.form);
/* the place under the finger; drawings and locked words above it do not catch the press, a near miss still counts */
function hit(x,y){let best=null,score=Infinity;for(const a of W.areas(page())){const n=boxOf(a);if(!n)continue;const r=n.getBoundingClientRect(),d=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));if(d>12)continue;const v=d*1e6+r.width*r.height;if(v<score){score=v;best=a}}return best}
window.addEventListener('click',ev=>{if(!on()||!onPaper(ev.target)||document.querySelector('.ux-menu'))return;ev.stopImmediatePropagation();ev.preventDefault();if(window.NBPen?.busy())return;
 const n=ev.target.closest('.block[data-id]'),q=n&&page().blocks.find(b=>b.id===n.dataset.id);
 if(!design()){const a=hit(ev.clientX,ev.clientY);if(a)NBQuickText.open(a.id,a.part);else{NBQuickText.close();if(PHOTO(q)&&!(q.image||q.imageRef))NBQuickText.pickPhoto(q.id)}return}
 NBQuickText.close();if(!q){U.sel.clear();selected=null}
 else{const ids=S.members(page(),[q.id]).map(b=>b.id);
  if(U.multiMode){const was=U.sel.has(q.id);for(const id of ids)was?U.sel.delete(id):U.sel.add(id);if(!U.sel.has(selected))selected=[...U.sel][0]||null}
  else if(U.sel.size===1&&selected===q.id&&W.writable(q)){const td=ev.target.closest('td');NBQuickText.open(q.id,td?td.parentElement.rowIndex+','+td.cellIndex:null);return}
  else if(U.sel.size===1&&selected===q.id&&PHOTO(q)){NBQuickText.pickPhoto(q.id);return}
  else U.selectIds(ids,q.id)}
 renderPaper();renderBlockSettings()},true);
/* ---------- view ---------- */
const HINT={write:'칸을 누르면 바로 쓸 수 있습니다. 디자인은 움직이지 않습니다.',design:'요소를 누른 뒤 ✥ 손잡이나 방향 버튼으로 옮깁니다.'};
/* on a narrow screen the paper takes the whole width and the page is the only thing that scrolls */
/* the paper at one scale, without drawing it again */
function view(k){const [w,h]=dimensions(),W0=w*96/25.4,H0=h*96/25.4;scale=k;$('paper').style.transform='scale('+k+')';$('paperHolder').style.width=W0*k+'px';$('paperHolder').style.height=H0*k+'px';$('zoomLabel').textContent=Math.round(k*100)+'%'}
function fit(){if(body.classList.contains('pen-focus')){if(zoom)return;const c=getComputedStyle(canvas),[w,h]=dimensions(),px=(...n)=>n.reduce((a,x)=>a+(parseFloat(c[x])||0),0);view(clamp(Math.min((canvas.clientWidth-px('paddingLeft','paddingRight'))/w,(canvas.clientHeight-px('paddingTop','paddingBottom'))/h)*25.4/96,.1,4));return}const pen=!slim.matches&&!design()&&on()&&body.classList.contains('pen-wide');if(!slim.matches&&!pen||zoom)return;const [w]=dimensions(),W0=w*96/25.4,k=Math.min(pen?1.6:1,Math.max(.2,(canvas.clientWidth-(pen?60:20))/W0));if(!canvas.clientWidth)return;view(k)}
function mark(a){place=a||null;const paper=$('paper');if(!paper)return;paper.querySelectorAll('.wm-area,.wm-now').forEach(n=>n.classList.remove('wm-area','wm-now'));if(!on())return;if(!design()){const all=W.areas(page());for(const x of all)boxOf(x)?.classList.add('wm-area');hint.textContent=all.length?HINT.write:'이 쪽에는 쓸 칸이 없습니다. 디자인에서 요소를 더하거나 잠금을 풀 수 있습니다.'}else hint.textContent=HINT.design;if(!design())hint.textContent=window.NBPen?.hintText()||hint.textContent;if(place)boxOf(place)?.classList.add('wm-now')}
const base=renderPaper;renderPaper=function(){base();fit();mark(place);drawGrips();drawPick()};
const baseSet=renderBlockSettings;renderBlockSettings=function(){baseSet();drawPick()};
/* bring the place being written into the part of the screen above the sheet */
function reveal(a,sheet){if(!on())return;const n=boxOf(a);if(!n)return;const vv=window.visualViewport,r=n.getBoundingClientRect(),top=(vv?vv.offsetTop:0)+8,bottom=sheet.getBoundingClientRect().top-10;if(r.top>=top&&r.bottom<=bottom)return;const free=bottom-top;scrollBy(0,r.height>=free?r.top-top:r.top-top-(free-r.height)/2)}
function setMode(m){NBQuickText.close();if(m==='design')window.NBPen?.drop();mode=m==='design'?'design':'write';/* strokes still waiting to be stored: now, not in the middle of a drag */if(design())window.NBPen?.flush();if(desk&&design()){desk=false;window.NBPen?.choose('text');if(!on())mode='write'}if(!design()){U.sel.clear();selected=null;U.multiMode=false;if(U.tool)U.openTool(U.tool)}apply();renderPaper();renderBlockSettings()}
function apply(){const o=on();body.classList.toggle('wm',o);body.classList.toggle('wm-desk',desk);body.classList.toggle('wm-write',o&&!design());body.classList.toggle('wm-design',o&&design());for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.wm===mode));sync()}
/* ---------- the settings below the paper fold up; the page library opens on demand ---------- */
const right=document.querySelector('aside.right'),secs=[...right.querySelectorAll('section')];
function fold(s,v){s.classList.toggle('wm-shut',v);s.querySelector('h3').setAttribute('aria-expanded',String(!v))}
for(const s of secs){const h=s.querySelector('h3');if(!h)continue;if(s.contains($('blockSettings')))s.classList.add('wm-first');h.addEventListener('click',()=>{if(slim.matches)fold(s,!s.classList.contains('wm-shut'))});h.addEventListener('keydown',e=>{if(slim.matches&&(e.key==='Enter'||e.key===' ')){e.preventDefault();h.click()}})}
function roles(){for(const s of secs){const h=s.querySelector('h3');if(!h)continue;if(slim.matches){h.setAttribute('role','button');h.tabIndex=0;fold(s,true)}else{h.removeAttribute('role');h.removeAttribute('tabindex');h.removeAttribute('aria-expanded');s.classList.remove('wm-shut')}}}
const add=mk('button','wm-lib','양식 더하기',()=>{const v=body.classList.toggle('wm-lib-open');add.setAttribute('aria-expanded',String(v))});add.setAttribute('aria-expanded','false');$('addBlank').before(add);
/* a computer with a pen tablet: 기록 is opened by hand, so nothing changes for work with the mouse */
const open=()=>{if(!on())desk=true;setMode('write')},start=mk('button','wm-start','펜으로 쓰기',()=>{open();window.NBPen?.choose('pen');canvas.focus({preventScroll:true})}),big=mk('button','wm-start-focus','집중 드로잉',()=>window.NBPen?.focus(true));big.title='종이만 크게 놓고 그리기';start.title='펜 태블릿이나 마우스로 쓰고 그리기';document.querySelector('.toolbar .toolRight').prepend(start,big);
const change=()=>{apply();roles();renderPaper();renderBlockSettings()};slim.addEventListener('change',change);touch.addEventListener('change',change);
window.NBWritingMode={on,get desk(){return desk},get mode(){return mode},setMode,open,view,mark,reveal,hit};
change();
})();
