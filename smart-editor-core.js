/* NB-PHASE04-SMART-EDITOR-01: pure editing geometry (Node-testable).
   Blocks keep the existing storage model: x/y/w/h in % of the content box (inside the margins). New optional block
   fields: name, locked, hidden, group, common, lockRatio. New optional page fields: snapGuides, masterOff, numberOff.
   Geometry G = {pw, ph, l, r, t, b} in mm (same as NBProduction geometry/pageBlock). Nothing here touches the DOM. */
(function(root){
'use strict';
const EPS=1e-9,r6=v=>Math.round(v*1e6)/1e6;
const cwOf=G=>G.pw-G.l-G.r,chOf=G=>G.ph-G.t-G.b;
/* % of content box <-> mm on the page (top-left of the paper) */
function toMM(b,G){const cw=cwOf(G),ch=chOf(G);return {x:G.l+b.x/100*cw,y:G.t+b.y/100*ch,w:b.w/100*cw,h:b.h/100*ch}}
function fromMM(m,G){const cw=cwOf(G),ch=chOf(G);return {x:r6((m.x-G.l)/cw*100),y:r6((m.y-G.t)/ch*100),w:r6(m.w/cw*100),h:r6(m.h/ch*100)}}
function setMM(b,m,G){Object.assign(b,fromMM(m,G));return b}
const boxes=G=>({page:{x:0,y:0,w:G.pw,h:G.ph},margin:{x:G.l,y:G.t,w:cwOf(G),h:chOf(G)}});
function union(rs){const x=Math.min(...rs.map(r=>r.x)),y=Math.min(...rs.map(r=>r.y)),R=Math.max(...rs.map(r=>r.x+r.w)),B=Math.max(...rs.map(r=>r.y+r.h));return {x,y,w:R-x,h:B-y}}
/* keep a rect on the paper */
function clampPage(m,G){return {...m,x:Math.min(Math.max(m.x,0),Math.max(0,G.pw-m.w)),y:Math.min(Math.max(m.y,0),Math.max(0,G.ph-m.h))}}
/* units: a group moves as one; locked units are skipped */
function units(blocks){const map=new Map();for(const b of blocks){const k=b.group||b.id;if(!map.has(k))map.set(k,[]);map.get(k).push(b)}return [...map.values()]}
const unitLocked=u=>u.some(b=>b.locked);
/* moves change x/y only — width and height are never recomputed */
function moveUnit(u,dx,dy,G){const cw=cwOf(G),ch=chOf(G);for(const b of u){b.x=r6(b.x+dx/cw*100);b.y=r6(b.y+dy/ch*100)}}
/* ---------------- alignment ---------------- */
const ALIGN=Object.freeze([['left','왼쪽'],['hcenter','가로 중앙'],['right','오른쪽'],['top','상단'],['vcenter','세로 중앙'],['bottom','하단'],['center','페이지 중앙']]);
const REFS=Object.freeze([['selection','선택 요소 기준'],['margin','여백 기준'],['page','페이지 기준']]);
function align(blocks,mode,ref,G){
 const us=units(blocks),free=us.filter(u=>!unitLocked(u)),skipped=us.length-free.length;if(!free.length)return {moved:0,skipped};
 const rects=us.map(u=>union(u.map(b=>toMM(b,G))));
 const R=ref==='page'?boxes(G).page:ref==='margin'||us.length<2?boxes(G).margin:union(rects);
 let moved=0;
 for(const u of free){const m=union(u.map(b=>toMM(b,G)));let x=m.x,y=m.y;
  if(mode==='left')x=R.x;else if(mode==='right')x=R.x+R.w-m.w;else if(mode==='hcenter')x=R.x+(R.w-m.w)/2;
  else if(mode==='top')y=R.y;else if(mode==='bottom')y=R.y+R.h-m.h;else if(mode==='vcenter')y=R.y+(R.h-m.h)/2;
  else if(mode==='center'){x=R.x+(R.w-m.w)/2;y=R.y+(R.h-m.h)/2}
  const c=clampPage({...m,x,y},G);if(Math.abs(c.x-m.x)>EPS||Math.abs(c.y-m.y)>EPS){moveUnit(u,c.x-m.x,c.y-m.y,G);moved++}}
 return {moved,skipped};
}
/* ---------------- distribution ---------------- */
/* mode: 'between' (first and last stay, equal gaps — inside the selection), 'margin' (equal gaps across the margin box), 'gap' (fixed gap in mm from the first) */
function distribute(blocks,axis,mode,G,gapMM=5){
 const us=units(blocks).filter(u=>!unitLocked(u));if(us.length<2)return {moved:0};
 const X=axis==='x',items=us.map(u=>({u,m:union(u.map(b=>toMM(b,G)))})).sort((a,b)=>X?a.m.x-b.m.x:a.m.y-b.m.y);
 const size=i=>X?i.m.w:i.m.h,start=i=>X?i.m.x:i.m.y,total=items.reduce((n,i)=>n+size(i),0);
 let pos,gap;
 if(mode==='margin'){const M=boxes(G).margin,span=X?M.w:M.h;gap=(span-total)/(items.length+1);pos=(X?M.x:M.y)+gap}
 else if(mode==='gap'){gap=gapMM;pos=start(items[0])}
 else{if(items.length<3&&mode==='between')return {moved:0};const first=items[0],last=items.at(-1),span=start(last)+size(last)-start(first);gap=(span-total)/(items.length-1);pos=start(first)}
 let moved=0;for(const it of items){const d=pos-start(it);if(Math.abs(d)>EPS){moveUnit(it.u,X?d:0,X?0:d,G);moved++}pos+=size(it)+gap}
 return {moved,gap:r6(gap)};
}
/* ---------------- snapping ---------------- */
/* candidates: {x:[{v,label}], y:[{v,label}]} in mm */
function candidates(page,G,{exclude=new Set(),includeBlocks=true,includeLines=true}={}){
 const xs=[],ys=[],B=boxes(G),add=(arr,v,label)=>arr.push({v:r6(v),label});
 add(xs,0,'페이지 가장자리');add(xs,G.pw,'페이지 가장자리');add(xs,G.pw/2,'페이지 중앙');add(ys,0,'페이지 가장자리');add(ys,G.ph,'페이지 가장자리');add(ys,G.ph/2,'페이지 중앙');
 add(xs,B.margin.x,'여백');add(xs,B.margin.x+B.margin.w,'여백');add(xs,B.margin.x+B.margin.w/2,'내용 중앙');add(ys,B.margin.y,'여백');add(ys,B.margin.y+B.margin.h,'여백');add(ys,B.margin.y+B.margin.h/2,'내용 중앙');
 for(const g of page.snapGuides||[])add(g.axis==='x'?xs:ys,g.mm,'사용자 가이드');
 for(const b of page.blocks||[]){if(b.hidden||exclude.has(b.id))continue;const m=toMM(b,G);
  if(includeBlocks){add(xs,m.x,'요소 가장자리');add(xs,m.x+m.w,'요소 가장자리');add(xs,m.x+m.w/2,'요소 중앙');add(ys,m.y,'요소 가장자리');add(ys,m.y+m.h,'요소 가장자리');add(ys,m.y+m.h/2,'요소 중앙')}
  if(includeLines&&['lines','check'].includes(b.type)){const sp=Number(b.spacing)||Number(page.spacing)||8;for(let y=m.y+sp,k=0;y<m.y+m.h-EPS&&k<200;y+=sp,k++)add(ys,y,'노트 줄')}}
 return {x:xs,y:ys};
}
/* rect in mm -> best offset within threshold; returns guides to draw only when snapped */
function snap(rect,cand,thr){
 const pick=(edges,list)=>{let best=null;for(const e of edges)for(const c of list){const d=c.v-e;if(Math.abs(d)<=thr&&(!best||Math.abs(d)<Math.abs(best.d)-EPS))best={d,v:c.v,label:c.label}}return best};
 const bx=pick([rect.x,rect.x+rect.w/2,rect.x+rect.w],cand.x),by=pick([rect.y,rect.y+rect.h/2,rect.y+rect.h],cand.y),guides=[];
 if(bx)guides.push({axis:'x',v:bx.v,label:bx.label});if(by)guides.push({axis:'y',v:by.v,label:by.label});
 return {dx:bx?bx.d:0,dy:by?by.d:0,guides};
}
/* ---------------- groups ---------------- */
function group(blocks,newId){if(blocks.length<2)return null;const gid=newId;for(const b of blocks)b.group=gid;return gid}
function ungroup(blocks){let n=0;for(const b of blocks)if(b.group){delete b.group;n++}return n}
function members(page,ids){const sel=new Set(ids),gs=new Set(page.blocks.filter(b=>sel.has(b.id)&&b.group).map(b=>b.group));return page.blocks.filter(b=>sel.has(b.id)||b.group&&gs.has(b.group))}
const ROTATABLE=new Set(['asset']);
/* scale about the bounding box top-left (k > 0); relative positions preserved */
function scaleGroup(blocks,k,G){const bb=union(blocks.map(b=>toMM(b,G)));for(const b of blocks){const m=toMM(b,G);setMM(b,{x:bb.x+(m.x-bb.x)*k,y:bb.y+(m.y-bb.y)*k,w:m.w*k,h:m.h*k},G)}return union(blocks.map(b=>toMM(b,G)))}
/* rotate every member centre about the group centre and add the angle to rotatable members */
function rotateGroup(blocks,deg,G){
 const bad=blocks.filter(b=>!ROTATABLE.has(b.type));if(bad.length)return {ok:false,reason:'회전할 수 없는 요소가 있습니다 (디자인 자산만 회전 가능)',count:bad.length};
 const bb=union(blocks.map(b=>toMM(b,G))),cx=bb.x+bb.w/2,cy=bb.y+bb.h/2,a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 for(const b of blocks){const m=toMM(b,G),px=m.x+m.w/2-cx,py=m.y+m.h/2-cy,nx=cx+px*c-py*s,ny=cy+px*s+py*c;setMM(b,{...m,x:nx-m.w/2,y:ny-m.h/2},G);let ang=((b.angle||0)+deg+540)%360-180;b.angle=r6(ang===-180?180:ang)}
 return {ok:true};
}
/* ---------------- layers ---------------- */
/* op: front | back | forward | backward; works on whole groups; returns new order */
function reorder(page,ids,op){
 const sel=new Set(members(page,ids).map(b=>b.id)),list=page.blocks,picked=list.filter(b=>sel.has(b.id)),rest=list.filter(b=>!sel.has(b.id));if(!picked.length)return false;
 if(op==='front')page.blocks=[...rest,...picked];
 else if(op==='back')page.blocks=[...picked,...rest];
 else{const first=list.findIndex(b=>sel.has(b.id)),last=list.length-1-[...list].reverse().findIndex(b=>sel.has(b.id));
  if(op==='forward'){const nextIdx=list.findIndex((b,i)=>i>last&&!sel.has(b.id));if(nextIdx<0)return false;const next=list[nextIdx],at=rest.indexOf(next);page.blocks=[...rest.slice(0,at+1),...picked,...rest.slice(at+1)]}
  else{let prevIdx=-1;for(let i=first-1;i>=0;i--)if(!sel.has(list[i].id)){prevIdx=i;break}if(prevIdx<0)return false;const prev=list[prevIdx],at=rest.indexOf(prev);page.blocks=[...rest.slice(0,at),...picked,...rest.slice(at)]}}
 return true;
}
function layerName(b,labels={},assetName=()=>null){return b.name||b.label||(b.type==='asset'?assetName(b.asset?.id):null)||(b.decoration?'장식':null)||labels[b.type]||b.type}
/* ---------------- styles ---------------- */
const TEXT_KEYS=['font','family','color','tracking','textLineHeight','leading','align','bold'];
const VISUAL=new Set(['asset','image','shape']);
function copyStyle(src,G){const isText=!VISUAL.has(src.type)&&!src.decoration,out={kind:isText?'text':'visual',values:{}};
 if(isText){for(const k of TEXT_KEYS)if(Object.hasOwn(src,k))out.values[k]=src[k]}else{const m=toMM(src,G);out.values={wMM:m.w,hMM:m.h,angle:src.angle||0,opacity:src.opacity??1}}return out}
/* applies only style keys; content (text, image, asset id) is never touched. Text styles keep the target's own key set otherwise. */
function applyStyle(style,targets,G){let n=0;
 for(const b of targets){if(b.locked)continue;const isText=!VISUAL.has(b.type)&&!b.decoration;
  if(style.kind==='text'&&isText){for(const k of TEXT_KEYS){if(Object.hasOwn(style.values,k))b[k]=style.values[k]}n++}
  else if(style.kind==='visual'&&!isText){const m=toMM(b,G),cx=m.x+m.w/2,cy=m.y+m.h/2;setMM(b,clampPage({x:cx-style.values.wMM/2,y:cy-style.values.hMM/2,w:style.values.wMM,h:style.values.hMM},G),G);if(b.type==='asset'){b.angle=style.values.angle;b.opacity=style.values.opacity}n++}}
 return n}
/* ---------------- pages ---------------- */
function pagesFor(spec,count,current){const all=[...Array(count).keys()];
 if(spec==='current')return [current];if(spec==='all')return all;if(spec==='odd')return all.filter(i=>i%2===0);if(spec==='even')return all.filter(i=>i%2===1);
 if(spec&&Array.isArray(spec.list))return [...new Set(spec.list.filter(i=>Number.isInteger(i)&&i>=0&&i<count))].sort((a,b)=>a-b);
 if(spec&&typeof spec.range==='string'){const out=new Set();for(const part of spec.range.split(',')){const m=/^\s*(\d+)\s*(?:-\s*(\d+))?\s*$/.exec(part);if(!m)throw Error('페이지 범위 형식: 예) 2-5, 8');const a=+m[1],b=m[2]?+m[2]:a;for(let i=Math.min(a,b);i<=Math.max(a,b);i++)if(i>=1&&i<=count)out.add(i-1)}return [...out].sort((a,b)=>a-b)}
 throw Error('적용할 페이지를 고르세요.')}
/* copies page-level design and chosen blocks from the source page to target pages.
   items: {background, paper, spacing, master, numbering, blocks:[ids]}. Previous copies of the same common block are
   replaced; any other content of the target pages is kept. Returns a summary (nothing deleted except earlier copies). */
function applyCommon(state,srcIndex,targets,items,uid){
 const src=state.pages[srcIndex],sum={pages:0,blocks:0,replaced:0,master:null,numbering:null},clone=v=>JSON.parse(JSON.stringify(v));
 const blocks=(items.blocks||[]).map(id=>src.blocks.find(b=>b.id===id)).filter(Boolean);
 for(const b of blocks)if(!b.common)b.common='c-'+uid();
 for(const i of targets){if(i===srcIndex&&!items.master&&!items.numbering)continue;const p=state.pages[i];if(!p)continue;sum.pages++;
  if(i!==srcIndex){
   if(items.background){p.background=src.background}
   if(items.paper){if(src.paperAsset)p.paperAsset=clone(src.paperAsset);else delete p.paperAsset;if(src.texture)p.texture=clone(src.texture);else delete p.texture}
   if(items.spacing)p.spacing=src.spacing;
   for(const b of blocks){const before=p.blocks.length;p.blocks=p.blocks.filter(x=>x.common!==b.common);sum.replaced+=before-p.blocks.length;const c=clone(b);c.id=uid();if(c.group)c.group=c.group+'-'+p.id;p.blocks.push(c);sum.blocks++}}
 }
 const tset=new Set(targets);
 if(items.master){state.master={...(state.master||{}),enabled:true};state.pages.forEach((p,i)=>{if(tset.has(i))delete p.masterOff;else p.masterOff=true});sum.master=targets.length}
 if(items.numbering){state.numbering=true;state.pages.forEach((p,i)=>{if(tset.has(i))delete p.numberOff;else p.numberOff=true});sum.numbering=targets.length}
 return sum;
}
/* ---------------- repeat placement ---------------- */
const REPEATS=Object.freeze([['corners','네 모서리'],['topBottom','상단·하단'],['mirror','좌우 대칭'],['rowX','가로 반복'],['colY','세로 반복'],['grid','일정 간격 반복'],['frame','테두리 형태']]);
/* returns {move: new x/y/w/h (% of content box) for the template or null, copies: new blocks}. opts: {count, gapMM, ref:'margin'|'page'} */
function repeat(tpl,kind,G,uid,opts={}){
 const R=boxes(G)[opts.ref==='page'?'page':'margin'],m=toMM(tpl,G),flip=tpl.type==='asset',out=[];
 const mk=(x,y,fx=false,fy=false)=>{const b=JSON.parse(JSON.stringify(tpl));b.id=uid();delete b.common;setMM(b,clampPage({x,y,w:m.w,h:m.h},G),G);if(flip){if(fx)b.flipX=!b.flipX||undefined;if(fy)b.flipY=!b.flipY||undefined;if(!b.flipX)delete b.flipX;if(!b.flipY)delete b.flipY}return b};
 const n=Math.max(2,Math.min(40,Math.round(opts.count||4))),gap=Number.isFinite(opts.gapMM)?opts.gapMM:5;
 if(kind==='corners'){out.push(mk(R.x,R.y),mk(R.x+R.w-m.w,R.y,true,false),mk(R.x,R.y+R.h-m.h,false,true),mk(R.x+R.w-m.w,R.y+R.h-m.h,true,true))}
 else if(kind==='topBottom'){const x=R.x+(R.w-m.w)/2;out.push(mk(x,R.y),mk(x,R.y+R.h-m.h,false,true))}
 else if(kind==='mirror'){out.push(mk(R.x+R.w-(m.x-R.x)-m.w,m.y,true,false))}
 else if(kind==='rowX'){const step=n>1?(R.w-m.w)/(n-1):0;for(let k=0;k<n;k++)out.push(mk(R.x+k*step,m.y))}
 else if(kind==='colY'){const step=n>1?(R.h-m.h)/(n-1):0;for(let k=0;k<n;k++)out.push(mk(m.x,R.y+k*step))}
 else if(kind==='grid'){const cols=Math.max(1,Math.floor((R.x+R.w-m.x+gap)/(m.w+gap))),rows=Math.max(1,Math.floor((R.y+R.h-m.y+gap)/(m.h+gap)));for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){if(!r&&!c)continue;if(out.length>=400)break;out.push(mk(m.x+c*(m.w+gap),m.y+r*(m.h+gap)))}}
 else if(kind==='frame'){const k=Math.max(2,n),sx=(R.w-m.w)/(k-1),rows=Math.max(2,Math.round(k*R.h/R.w)),sy=(R.h-m.h)/(rows-1);
  for(let c=0;c<k;c++){out.push(mk(R.x+c*sx,R.y));out.push(mk(R.x+c*sx,R.y+R.h-m.h,false,true))}for(let r=1;r<rows-1;r++){out.push(mk(R.x,R.y+r*sy));out.push(mk(R.x+R.w-m.w,R.y+r*sy,true,false))}}
 else throw Error('알 수 없는 반복 배치');
 /* patterns that start at a slot move the template there (keeps its id) instead of leaving a stray original */
 if(['corners','topBottom','rowX','colY','frame'].includes(kind)){const first=out.shift();return {move:{x:first.x,y:first.y,w:first.w,h:first.h},copies:out}}/* move is in % of the content box, like block x/y/w/h */
 return {move:null,copies:out};
}
const api={moveUnit,toMM,fromMM,setMM,boxes,union,clampPage,units,ALIGN,REFS,align,distribute,candidates,snap,group,ungroup,members,ROTATABLE,scaleGroup,rotateGroup,reorder,layerName,TEXT_KEYS,copyStyle,applyStyle,pagesFor,applyCommon,REPEATS,repeat};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBSmart=api;
})(typeof globalThis!=='undefined'?globalThis:this);
