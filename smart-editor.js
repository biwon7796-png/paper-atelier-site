'use strict';
/* NB-PHASE04-SMART-EDITOR-01: smart editing layer on top of the existing single editor.
   Multi-select (Shift/Ctrl click, marquee, mobile mode), group-aware drag with magnetic guides, group resize,
   align / distribute, groups, layers (rename, order, hide, lock), precise mm geometry, style copy, repeat placement,
   common design across pages, user guides. Every operation is one save() = one undo step. */
(function(){
const S=NBSmart,K='nb-smart-prefs';
const sel=new Set();let multiMode=false,tool='',styleClip=null,drag=null,marquee=null,suppressClick=false,swallowClick=false;
const prefs=(()=>{try{return {snap:true,...JSON.parse(localStorage.getItem(K)||'{}')}}catch{return {snap:true}}})();
const savePrefs=()=>{try{localStorage.setItem(K,JSON.stringify(prefs))}catch{}};
function G(){const [pw,ph]=dimensions(),m=margins(state.pages.indexOf(page()));return {pw,ph,l:m.l,r:m.r,t:m.t,b:m.b}}
const byId=id=>page().blocks.find(b=>b.id===id);
function selBlocks(){return page().blocks.filter(b=>sel.has(b.id))}
function syncSel(){if(!selected||!byId(selected))sel.clear();for(const id of [...sel])if(!byId(id))sel.delete(id);if(selected&&byId(selected)&&!sel.size)sel.add(selected);if(selected&&!sel.has(selected))selected=sel.size?[...sel][0]:null}
function selectIds(ids,primary){sel.clear();for(const id of ids)sel.add(id);selected=primary??(ids[0]||null)}
function expand(id){return S.members(page(),[id]).map(b=>b.id)}
function commit(msg){renderPaper();renderBlockSettings();const ok=save();if(msg)toast(msg);drawBar();return ok}
const scoped=b=>!!(b.decoration&&typeof NBDecoration!=='undefined'&&NBDecoration.scopeBox&&NBDecoration.scopeBox(b.decoration,1,1,{l:0,r:0,t:0,b:0}));
/* ---------- decorate the editor after every render ---------- */
const baseRender=renderPaper;
renderPaper=function(){baseRender();syncSel();const paper=$('paper');if(!paper)return;
 for(const n of paper.querySelectorAll('.block[data-id]')){const b=byId(n.dataset.id);if(!b)continue;n.classList.toggle('multi-selected',sel.size>1&&sel.has(b.id));n.classList.toggle('locked-block',!!b.locked);if(b.locked&&!n.querySelector('.lock-badge'))n.append(el('span','lock-badge','잠금'));if(b.group)n.dataset.group=b.group}
 const ov=el('div','smart-overlay');ov.setAttribute('aria-hidden','true');const g=G(),pxmm=96/25.4;
 for(const u of page().snapGuides||[]){const l=el('div','smart-user-guide '+u.axis);if(u.axis==='x')l.style.left=u.mm*pxmm+'px';else l.style.top=u.mm*pxmm+'px';ov.append(l)}
 if(sel.size>1){const bb=S.union(selBlocks().map(b=>S.toMM(b,g))),r=el('div','smart-sel-box');Object.assign(r.style,{left:bb.x*pxmm+'px',top:bb.y*pxmm+'px',width:bb.w*pxmm+'px',height:bb.h*pxmm+'px'});ov.append(r)}
 paper.append(ov);drawBar()};
function showGuides(guides){const ov=$('paper')?.querySelector('.smart-overlay');if(!ov)return;ov.querySelectorAll('.smart-guide').forEach(x=>x.remove());const pxmm=96/25.4;for(const g of guides){const l=el('div','smart-guide '+g.axis);if(g.axis==='x')l.style.left=g.v*pxmm+'px';else l.style.top=g.v*pxmm+'px';l.title=g.label;ov.append(l)}}
/* ---------- pointer: selection, group drag with snapping, group resize, marquee ---------- */
document.addEventListener('pointerdown',ev=>{
 const paper=$('paper');if(!paper||!paper.contains(ev.target)||ev.button!==0)return;
 const node=ev.target.closest('.block[data-id]');
 if(!node){if(ev.target.closest('.decoration-hit'))return;marquee={x:ev.clientX,y:ev.clientY,add:ev.shiftKey||multiMode,box:null};return}
 const b=byId(node.dataset.id);if(!b||node.classList.contains('decoration-scoped'))return;
 ev.preventDefault();ev.stopPropagation();$('canvas').focus({preventScroll:true});swallowClick=true;
 if(ev.shiftKey||ev.ctrlKey||ev.metaKey||multiMode){const on=sel.has(b.id);for(const id of expand(b.id)){if(on)sel.delete(id);else sel.add(id)}if(!sel.size)selected=null;else if(!sel.has(selected))selected=[...sel][0];renderPaper();renderBlockSettings();return}
 if(!sel.has(b.id))selectIds(expand(b.id),b.id);else selected=b.id;
 const list=selBlocks(),locked=list.some(x=>x.locked);renderPaper();renderBlockSettings();if(locked){toast('잠긴 요소입니다. 레이어에서 잠금을 풀면 움직일 수 있습니다.');return}
 const content=$('paper').querySelector('.content'),rect=content.getBoundingClientRect(),g=G();
 drag={resize:ev.target.classList.contains('resize'),sx:ev.clientX,sy:ev.clientY,mmPerPx:(g.pw-g.l-g.r)/rect.width,orig:new Map(list.map(x=>[x.id,{...x}])),g,moved:false,
  cand:S.candidates(page(),g,{exclude:new Set(list.map(x=>x.id))}),primary:b.id,ratio:(b.lockRatio??b.type==='asset')||ev.shiftKey||list.length>1};
},true);
window.addEventListener('pointermove',ev=>{
 if(marquee){const dx=ev.clientX-marquee.x,dy=ev.clientY-marquee.y;if(!marquee.box&&Math.hypot(dx,dy)<5)return;const paper=$('paper');if(!marquee.box){marquee.box=el('div','smart-marquee');paper.parentElement.append(marquee.box)}const hr=paper.parentElement.getBoundingClientRect(),x=Math.min(ev.clientX,marquee.x),y=Math.min(ev.clientY,marquee.y);Object.assign(marquee.box.style,{left:x-hr.left+'px',top:y-hr.top+'px',width:Math.abs(dx)+'px',height:Math.abs(dy)+'px'});marquee.end={x:ev.clientX,y:ev.clientY};return}
 if(!drag)return;const g=drag.g,dxMM=(ev.clientX-drag.sx)*drag.mmPerPx,dyMM=(ev.clientY-drag.sy)*drag.mmPerPx;if(!drag.moved&&Math.hypot(ev.clientX-drag.sx,ev.clientY-drag.sy)<3)return;drag.moved=true;
 const list=[...drag.orig.keys()].map(byId).filter(Boolean),thr=6*drag.mmPerPx;
 if(drag.resize){
  if(list.length>1){const ob=S.union([...drag.orig.values()].map(o=>S.toMM(o,g))),k=Math.max(.1,(ob.w+dxMM)/ob.w);for(const b of list)Object.assign(b,drag.orig.get(b.id));S.scaleGroup(list,k,g)}
  else{const b=list[0],o=S.toMM(drag.orig.get(b.id),g);let w=Math.max(2,o.w+dxMM),h=Math.max(2,o.h+dyMM);if(drag.ratio){const k=w/o.w;h=o.h*k}
   if(prefs.snap){const sn=S.snap({x:o.x+w,y:o.y+h,w:0,h:0},drag.cand,thr);w+=sn.dx;h=drag.ratio?o.h*w/o.w:h+sn.dy;showGuides(sn.guides)}
   S.setMM(b,S.clampPage({x:o.x,y:o.y,w:Math.min(w,g.pw-o.x),h:Math.min(h,g.ph-o.y)},g),g)}}
 else{const ob=S.union([...drag.orig.values()].map(o=>S.toMM(o,g)));let mx=dxMM,my=dyMM;if(prefs.snap&&!ev.altKey){const sn=S.snap({...ob,x:ob.x+mx,y:ob.y+my},drag.cand,thr);mx+=sn.dx;my+=sn.dy;showGuides(sn.guides);window.__nbSnapLast={raw:[dxMM,dyMM],sn,thr}}else showGuides([]);
  const c=S.clampPage({...ob,x:ob.x+mx,y:ob.y+my},g);mx=c.x-ob.x;my=c.y-ob.y;for(const b of list){const o=drag.orig.get(b.id);b.x=o.x;b.y=o.y}S.moveUnit(list,mx,my,g)}
 for(const b of list){const n=$('paper').querySelector('.block[data-id="'+b.id+'"]');if(n)Object.assign(n.style,{left:b.x+'%',top:b.y+'%',width:b.w+'%',height:b.h+'%'})}
});
window.addEventListener('pointerup',()=>{setTimeout(()=>{swallowClick=false},400);
 if(marquee){const m=marquee;marquee=null;if(m.box){m.box.remove();suppressClick=true;const a={x:Math.min(m.x,m.end.x),y:Math.min(m.y,m.end.y)},z={x:Math.max(m.x,m.end.x),y:Math.max(m.y,m.end.y)},hit=[];
   for(const n of $('paper').querySelectorAll('.block[data-id]')){const r=n.getBoundingClientRect();if(r.right>a.x&&r.left<z.x&&r.bottom>a.y&&r.top<z.y)hit.push(n.dataset.id)}
   const ids=new Set(m.add?sel:[]);for(const id of hit)for(const x of expand(id))ids.add(x);selectIds([...ids]);renderPaper();renderBlockSettings();if(ids.size)toast(ids.size+'개 선택')}return}
 if(!drag)return;const d=drag;drag=null;showGuides([]);if(d.moved)commit();
});
/* a block press re-renders the paper, so the following click lands on the paper: swallow it, or the app would deselect */
document.addEventListener('click',ev=>{if(swallowClick){swallowClick=false;if(!ev.target.closest('#smartBar,#smartPanel,#blockSettings,dialog,.asset-dock')){ev.stopPropagation();ev.preventDefault();return}}if(suppressClick&&$('paper')?.contains(ev.target)){suppressClick=false;ev.stopPropagation();ev.preventDefault();return}suppressClick=false;if($('paper')?.contains(ev.target)&&!ev.target.closest('.block')){sel.clear()}},true);
/* ---------- keyboard ---------- */
const typingNow=()=>{const a=document.activeElement;return a&&(a.closest?.('input,textarea,select,[contenteditable]')||a.isContentEditable)};
document.addEventListener('keydown',ev=>{
 if(typingNow()||(typeof NBKeyScope!=='undefined'?NBKeyScope.covered():document.querySelector('dialog[open]')))return;syncSel();const list=selBlocks();
 const mine=list.length>1||list.some(b=>b.locked);/* single unlocked selection: keep the existing keyboard handlers */
 if((ev.key==='Delete'||ev.key==='Backspace')&&list.length&&mine){ev.preventDefault();ev.stopImmediatePropagation();const ok=list.filter(b=>!b.locked);if(!ok.length){toast('잠긴 요소는 지울 수 없습니다.');return}const ids=new Set(ok.map(b=>b.id));page().blocks=page().blocks.filter(b=>!ids.has(b.id));sel.clear();selected=null;commit(ok.length+'개 삭제'+(list.length>ok.length?' · 잠긴 요소 '+(list.length-ok.length)+'개 유지':''));return}
 if(ev.key.startsWith('Arrow')&&list.length&&mine){ev.preventDefault();ev.stopImmediatePropagation();const ok=list.filter(b=>!b.locked);if(!ok.length){toast('잠긴 요소는 움직일 수 없습니다.');return}const st=ev.shiftKey?5:1,g=G(),dx=ev.key==='ArrowLeft'?-st:ev.key==='ArrowRight'?st:0,dy=ev.key==='ArrowUp'?-st:ev.key==='ArrowDown'?st:0,bb=S.union(ok.map(b=>S.toMM(b,g))),c=S.clampPage({...bb,x:bb.x+dx,y:bb.y+dy},g);S.moveUnit(ok,c.x-bb.x,c.y-bb.y,g);commit();return}
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='g'&&list.length){ev.preventDefault();ev.stopImmediatePropagation();ev.shiftKey?doUngroup():doGroup();return}
 if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==='a'&&$('canvas').contains(document.activeElement)){ev.preventDefault();ev.stopImmediatePropagation();selectIds(page().blocks.filter(b=>!b.hidden&&!scoped(b)).map(b=>b.id));renderPaper();renderBlockSettings()}
},true);
/* ---------- actions ---------- */
function doGroup(){const list=selBlocks();if(list.length<2){toast('두 개 이상 선택하세요.');return}S.group(list,'g-'+uid());commit('그룹으로 묶었습니다 ('+list.length+'개)')}
function doUngroup(){const n=S.ungroup(selBlocks());if(n)commit('그룹을 풀었습니다');else toast('선택한 요소에 그룹이 없습니다.')}
function doLock(on){const list=selBlocks();if(!list.length)return;for(const b of list){if(on)b.locked=true;else delete b.locked}commit(on?'잠갔습니다':'잠금을 풀었습니다')}
/* ---------- contextual bar ---------- */
let bar=null,panel=null;
function ensureBar(){if(bar)return;bar=el('div','smart-bar');bar.id='smartBar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','스마트 편집');panel=el('div','smart-panel');panel.id='smartPanel';panel.hidden=true;const c=$('canvas');c.parentElement.insertBefore(bar,c);c.parentElement.insertBefore(panel,c)}
function tb(label,fn,on=false,cls=''){const b=btn(label,fn,'smart-btn'+(cls?' '+cls:''));b.setAttribute('aria-pressed',String(!!on));return b}
function drawBar(){ensureBar();syncSel();const n=sel.size,list=selBlocks();bar.replaceChildren();
 bar.append(tb(multiMode?'다중 선택 켬':'다중 선택',()=>{multiMode=!multiMode;toast(multiMode?'누르는 요소마다 선택에 더하거나 뺍니다.':'다중 선택 모드를 껐습니다.');drawBar()},multiMode,'smart-multi'),tb(prefs.snap?'자석 켬':'자석 끔',()=>{prefs.snap=!prefs.snap;savePrefs();drawBar()},prefs.snap));
 if(n){bar.append(el('span','smart-count',n+'개 선택'));for(const [k,l] of [['align','정렬'],['space','간격'],['precise','정밀'],['style','스타일'],['repeat','반복']])bar.append(tb(l,()=>openTool(k),tool===k));
  const grouped=list.some(b=>b.group);bar.append(tb(grouped?'그룹 해제':'그룹',()=>grouped?doUngroup():doGroup()),tb(list.every(b=>b.locked)?'잠금 해제':'잠금',()=>doLock(!list.every(b=>b.locked))))}
 for(const [k,l] of [['layers','레이어'],['pages','페이지 공통'],['guides','가이드']])bar.append(tb(l,()=>openTool(k),tool===k));
 if(tool)drawPanel()}
function openTool(k){tool=tool===k?'':k;panel.hidden=!tool;drawBar();if(!tool)panel.replaceChildren()}
function row(...kids){const r=el('div','smart-row');r.append(...kids);return r}
function field(label,value,onchange,{step=.1,min,max,disabled}={}){const l=el('label','smart-field',label),i=el('input');i.type='number';i.step=step;if(min!=null)i.min=min;if(max!=null)i.max=max;i.value=Number.isFinite(value)?Math.round(value*100)/100:'';i.disabled=!!disabled;i.onchange=()=>{const v=Number(i.value);if(i.value.trim()!==''&&Number.isFinite(v))onchange(v)};l.append(i);return l}
function drawPanel(){panel.replaceChildren();panel.hidden=false;const list=selBlocks(),g=G();const head=el('div','smart-panel-head');head.append(el('strong','',{align:'정렬',space:'간격 맞춤',precise:'정밀 위치·크기 (mm)',style:'스타일 복사',repeat:'반복 배치',layers:'레이어',pages:'페이지 공통 디자인',guides:'사용자 가이드'}[tool]),btn('닫기',()=>openTool(tool)));panel.append(head);
 if(tool==='align'){let ref=list.length>1?'selection':'margin';const [rl,rs]=selector('기준',S.REFS.map(x=>[x[0],x[1]]),ref);rs.onchange=()=>ref=rs.value;panel.append(rl);const r=el('div','smart-grid');for(const [m,l] of S.ALIGN)r.append(btn(l,()=>{const res=S.align(selBlocks(),m,ref,G());commit(res.moved?'정렬 완료':'이미 정렬되어 있습니다'+(res.skipped?' · 잠긴 요소 '+res.skipped+'개 제외':''))}));panel.append(r,el('p','hint','크기와 비율은 바꾸지 않습니다. 그룹은 한 덩어리로 맞춥니다.'))}
 if(tool==='space'){let gap=5;const gf=field('일정 간격 (mm)',gap,v=>gap=v,{step:.5,min:0});const r=el('div','smart-grid');
  for(const [axis,al] of [['x','가로'],['y','세로']])for(const [mode,ml] of [['between','선택 영역 안 균등'],['margin','여백 안 균등'],['gap','일정 간격']])r.append(btn(al+' · '+ml,()=>{const res=S.distribute(selBlocks(),axis,mode,G(),gap);commit(res.moved?'간격을 맞췄습니다'+(res.gap!=null?' (간격 '+res.gap.toFixed(1)+'mm)':''):'바꿀 것이 없습니다 (선택 영역 안 균등은 3개 이상)')}));panel.append(gf,r)}
 if(tool==='precise'){if(!list.length){panel.append(el('p','hint','요소를 선택하세요.'));return}
  const bb=S.union(list.map(b=>S.toMM(b,g))),one=list.length===1?list[0]:null,lockedNow=list.some(b=>b.locked);
  const apply=fn=>{if(lockedNow){toast('잠긴 요소가 있습니다.');return}fn();commit()};
  const ratio=one?(one.lockRatio??one.type==='asset'):true;
  const setBox=(k,v)=>apply(()=>{const nb={...bb,[k]:v};if(k==='w'&&ratio)nb.h=bb.h*v/bb.w;if(k==='h'&&ratio)nb.w=bb.w*v/bb.h;
   if(one){S.setMM(one,S.clampPage(nb,g),g)}else if(k==='x'||k==='y'){S.moveUnit(list,nb.x-bb.x,nb.y-bb.y,g)}else{S.scaleGroup(list,(k==='w'?nb.w/bb.w:nb.h/bb.h),g)}});
  panel.append(row(field('X (mm)',bb.x,v=>setBox('x',v)),field('Y (mm)',bb.y,v=>setBox('y',v)),field('너비 (mm)',bb.w,v=>setBox('w',v),{min:1}),field('높이 (mm)',bb.h,v=>setBox('h',v),{min:1})));
  if(one){const lr=el('label','check','가로세로 비율 고정'),lc=el('input');lc.type='checkbox';lc.checked=ratio;lc.onchange=()=>{one.lockRatio=lc.checked;commit()};lr.prepend(lc);panel.append(lr)}
  const assets=list.filter(b=>b.type==='asset');
  if(one&&one.type==='asset'){panel.append(row(field('회전 (°)',one.angle||0,v=>apply(()=>{one.angle=Math.max(-180,Math.min(180,v))}),{step:1,min:-180,max:180}),field('투명도 (%)',Math.round((one.opacity??1)*100),v=>apply(()=>{one.opacity=Math.max(.05,Math.min(1,v/100))}),{step:1,min:5,max:100})));
   for(const [k,l] of [['flipX','좌우 반전'],['flipY','상하 반전']]){const c=el('label','check',l),i=el('input');i.type='checkbox';i.checked=!!one[k];i.onchange=()=>apply(()=>{if(i.checked)one[k]=true;else delete one[k]});c.prepend(i);panel.append(c)}}
  else if(list.length>1){let deg=15;panel.append(row(field('그룹 회전 (°)',deg,v=>deg=v,{step:1,min:-180,max:180}),btn('회전 적용',()=>{if(lockedNow){toast('잠긴 요소가 있습니다.');return}const r=S.rotateGroup(list,deg,g);if(!r.ok){toast(r.reason);return}commit('그룹을 '+deg+'° 회전했습니다')})));if(assets.length===list.length)panel.append(field('그룹 투명도 (%)',Math.round((assets[0].opacity??1)*100),v=>apply(()=>{for(const b of assets)b.opacity=Math.max(.05,Math.min(1,v/100))}),{step:1,min:5,max:100}))}
  panel.append(el('p','hint','X·Y는 종이 왼쪽 위 모서리에서 잰 거리입니다. 출력 좌표와 같은 기준입니다.'+(lockedNow?' 잠긴 요소가 있어 바꿀 수 없습니다.':'')))}
 if(tool==='style'){const src=list[0];panel.append(row(btn('선택 요소 스타일 복사',()=>{if(!src){toast('요소를 선택하세요.');return}styleClip=S.copyStyle(src,G());toast((styleClip.kind==='text'?'글자':'이미지') +' 스타일을 복사했습니다.');drawPanel()}),btn('선택 요소에 적용',()=>{if(!styleClip){toast('먼저 스타일을 복사하세요.');return}const n=S.applyStyle(styleClip,selBlocks(),G());if(n)commit(n+'개에 적용 (내용은 그대로)');else toast('적용할 수 있는 요소가 없습니다 ('+(styleClip.kind==='text'?'글자 요소':'이미지·도형 요소')+'만, 잠긴 요소 제외).')},'primary')));
  panel.append(el('p','hint',styleClip?(styleClip.kind==='text'?'글자 스타일: 글꼴·크기·색·자간·줄 간격·정렬·굵기':'이미지 스타일: 크기·회전·투명도')+' 복사됨':'글자: 글꼴·크기·색·자간·줄 간격·정렬·굵기 / 이미지·장식: 크기·회전·투명도. 글 내용과 원본 이미지는 바꾸지 않습니다.'))}
 if(tool==='repeat'){const one=list.length===1?list[0]:null;if(!one){panel.append(el('p','hint','반복할 요소 하나를 선택하세요 (디자인 자산·장식 권장).'));return}
  let count=4,gap=5,ref='margin';const [rl,rs]=selector('기준',[['margin','여백 안'],['page','페이지 전체']],ref);rs.onchange=()=>ref=rs.value;panel.append(row(field('개수',count,v=>count=v,{step:1,min:2,max:40}),field('간격 (mm)',gap,v=>gap=v,{step:.5,min:0})),rl);
  const r=el('div','smart-grid');for(const [k,l] of S.REPEATS)r.append(btn(l,()=>{if(one.locked){toast('잠긴 요소입니다.');return}const res=S.repeat(one,k,G(),uid,{count,gapMM:gap,ref});if(page().blocks.length+res.copies.length>500){toast('한 페이지 요소는 500개까지입니다.');return}
   if(res.move)Object.assign(one,res.move);const gid='g-'+uid();one.group=gid;for(const c of res.copies)c.group=gid;const at=page().blocks.indexOf(one);page().blocks.splice(at+1,0,...res.copies);selectIds([one.id,...res.copies.map(c=>c.id)],one.id);commit(l+' · '+(res.copies.length+1)+'개 (한 그룹)')}));panel.append(r,el('p','hint','선택한 요소를 복제해 배치합니다. 새 이미지는 만들지 않습니다. 결과는 한 그룹이며, 실행 취소로 한 번에 되돌릴 수 있습니다.'))}
 if(tool==='layers'){const listEl=el('div','smart-layers'),blocks=[...page().blocks].reverse();if(!blocks.length)listEl.append(el('p','hint','요소가 없습니다.'));
  const nameOf=b=>S.layerName(b,labels,id=>typeof NBAssetStore!=='undefined'?NBAssetStore.get(id)?.name:null);
  for(const b of blocks){const it=el('div','smart-layer'+(sel.has(b.id)?' on':'')+(b.hidden?' off':''));const nm=el('button','smart-layer-name',(b.group?'◇ ':'')+nameOf(b));nm.onclick=()=>{if(b.hidden)return;selectIds([b.id],b.id);renderPaper();renderBlockSettings()};nm.title='이 요소만 선택 (그룹 안 개별 편집)';
   const act=(l,fn,t)=>{const x=btn(l,fn,'smart-mini');x.title=t||l;return x};
   it.append(nm,act('이름',()=>{const v=prompt('레이어 이름',b.name||nameOf(b));if(v==null)return;const t=v.trim().slice(0,60);if(t)b.name=t;else delete b.name;commit()}),
    act(b.hidden?'표시':'숨김',()=>{if(b.hidden)delete b.hidden;else{b.hidden=true;sel.delete(b.id);if(selected===b.id)selected=null}commit(b.hidden?'숨겼습니다 (출력에도 나오지 않음)':'다시 표시합니다')}),
    act(b.locked?'잠금 해제':'잠금',()=>{if(b.locked)delete b.locked;else b.locked=true;commit()}),
    act('▲',()=>{S.reorder(page(),[b.id],'forward')&&commit()},'한 단계 앞으로'),act('▼',()=>{S.reorder(page(),[b.id],'backward')&&commit()},'한 단계 뒤로'),act('맨 앞',()=>{S.reorder(page(),[b.id],'front');commit()}),act('맨 뒤',()=>{S.reorder(page(),[b.id],'back');commit()}));listEl.append(it)}
  panel.append(el('p','hint','위쪽이 앞입니다. ◇ 표시는 그룹이며, 순서를 바꾸면 그룹 전체가 함께 움직입니다.'),listEl)}
 if(tool==='pages'){const items={background:false,paper:false,spacing:false,master:false,numbering:false};const box=el('div','smart-checks');
  const chk=(k,l)=>{const c=el('label','check',l),i=el('input');i.type='checkbox';i.onchange=()=>items[k]=i.checked;c.prepend(i);box.append(c)};
  chk('background','배경색');chk('paper','종이 텍스처·배경 이미지');chk('spacing','노트 줄 간격');chk('master','머리말·꼬리말 (대상 페이지에만 표시)');chk('numbering','페이지 번호 (대상 페이지에만 표시)');
  const bl=list.filter(b=>!b.hidden);const bc=el('label','check','선택한 요소 '+bl.length+'개 (테두리·모서리 장식·공통 이미지 등)'),bi=el('input');bi.type='checkbox';bi.disabled=!bl.length;bc.prepend(bi);box.append(bc);
  let spec='all';const [tl,ts]=selector('대상',[['current','현재 페이지'],['all','전체 페이지'],['odd','홀수 페이지'],['even','짝수 페이지'],['range','페이지 범위'],['pick','페이지 선택']],spec);const rg=el('input');rg.placeholder='예) 2-5, 8';rg.hidden=true;const pick=el('div','smart-pick');pick.hidden=true;
  state.pages.forEach((p,i)=>{const c=el('label','check',String(i+1)),x=el('input');x.type='checkbox';x.value=i;c.prepend(x);pick.append(c)});
  ts.onchange=()=>{spec=ts.value;rg.hidden=spec!=='range';pick.hidden=spec!=='pick'};
  const go=btn('적용',()=>{let targets;try{targets=S.pagesFor(spec==='range'?{range:rg.value}:spec==='pick'?{list:[...pick.querySelectorAll('input:checked')].map(x=>+x.value)}:spec,state.pages.length,state.pages.indexOf(page()))}catch(e){toast(e.message);return}
   const any=Object.values(items).some(Boolean)||bi.checked;if(!any){toast('적용할 항목을 고르세요.');return}if(!targets.length){toast('대상 페이지가 없습니다.');return}
   if(!confirm(targets.length+'개 페이지('+targets.map(i=>i+1).join(', ').slice(0,80)+')에 적용합니다.\n각 페이지의 기존 내용과 장식은 지우지 않으며, 같은 공통 요소의 이전 사본만 새것으로 바뀝니다.'+(items.master||items.numbering?'\n머리말·꼬리말/페이지 번호는 대상이 아닌 페이지에서 숨겨집니다.':'')+'\n실행 취소로 한 번에 되돌릴 수 있습니다.'))return;
   const sum=S.applyCommon(state,state.pages.indexOf(page()),targets,{...items,blocks:bi.checked?bl.map(b=>b.id):[]},uid);commit(sum.pages+'개 페이지에 적용 · 요소 '+sum.blocks+'개'+(sum.replaced?' (이전 사본 '+sum.replaced+'개 교체)':''))},'primary');
  panel.append(box,tl,rg,pick,go,el('p','hint','현재 페이지의 디자인을 기준으로 복사합니다.'))}
 if(tool==='guides'){const p=page();const listEl=el('div','smart-layers');for(const [i,gd] of (p.snapGuides||[]).entries()){const it=el('div','smart-layer');it.append(el('span','smart-layer-name',(gd.axis==='x'?'세로선 X ':'가로선 Y ')+gd.mm+'mm'),btn('삭제',()=>{p.snapGuides.splice(i,1);if(!p.snapGuides.length)delete p.snapGuides;commit()},'smart-mini'));listEl.append(it)}
  let v=g.pw/2;const add=axis=>{if(!Number.isFinite(v)||v<0||v>(axis==='x'?g.pw:g.ph)){toast('종이 안의 값을 입력하세요.');return}p.snapGuides=[...(p.snapGuides||[]),{axis,mm:Math.round(v*10)/10}].slice(0,40);commit('가이드 추가')};
  panel.append(row(field('위치 (mm)',v,x=>v=x,{step:.5,min:0}),btn('세로 가이드',()=>add('x')),btn('가로 가이드',()=>add('y'))),listEl,el('p','hint','가이드는 화면에만 보이며 출력되지 않습니다. 이동할 때 자석처럼 맞춰집니다.'))}
}
/* personal images in a commercial (product studio) flow: one rights notice, no repeated approval warnings */
$('commerce')?.addEventListener('click',()=>setTimeout(()=>{try{const ids=NBAssetStore.refs(state).filter(id=>id.startsWith('usr-'));const body=document.querySelector('#studioDialog .studio-body');if(ids.length&&body&&!body.querySelector('.rights-notice'))body.prepend(el('p','rights-notice','이 바인더에는 개인 이미지 '+ids.length+'개가 들어 있습니다. 판매·배포용으로 만들 때는 이미지의 저작권과 사용 권리를 직접 확인해 주세요. 개인 제작·일반 인쇄에는 확인이 필요하지 않습니다.'))}catch{}},60));
window.NBSmartUI={showTool(k){tool=k||'';panel&&(panel.hidden=!tool);drawBar()},get tool(){return tool},sel,selectIds,drawBar,openTool,get multiMode(){return multiMode},set multiMode(v){multiMode=!!v;drawBar()},prefs,doGroup,doUngroup,doLock};
renderPaper();
})();
