/* PA-TABLET-PEN-INPUT-01: handwriting of a page, as vectors.
   page.ink = {v:1, box:[w,h], s:[{t:'p'|'m', c:'#rrggbb', w:mm, d:'points', f:'pressure'}]}
   - Points are millimetres from the corner of the writing area (inside the margins), so writing stays on its rules when the
     margins mirror, the zoom changes or the paper is resized (box = the size of that area when the first stroke was made).
   - d holds steps of 0.05 mm, written as base64 VLQ; f holds one character per point and only exists for a pen with pressure.
   - An ink object is never changed in place: a new stroke makes a new object. The undo history relies on it.
   Screen, direct print (SVG) and PDF, PNG (canvas) all draw the list that parts() returns. */
(function(root){
'use strict';
const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',AT=Object.fromEntries([...A].map((c,i)=>[c,i])),UNIT=.05,MARK_ALPHA=.42,LEVEL=.03,CHUNK=60,MAX=20000;
const r2=v=>Math.round(v*1000)/1000,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/* ---------- points <-> text ---------- */
function vlq(n){let v=n<0?-n*2+1:n*2,s='';do{const d=v%32;v=Math.floor(v/32);s+=A[d+(v?32:0)]}while(v);return s}
function encode(pts){let X=0,Y=0,d='';for(const p of pts){const x=Math.round(p[0]/UNIT),y=Math.round(p[1]/UNIT);d+=vlq(x-X)+vlq(y-Y);X=x;Y=y}return d}
const pressures=pts=>pts.map(p=>A[Math.round(clamp(p[2]??.5,0,1)*63)]).join('');
function decode(s){const n=[];let v=0,m=1;for(const c of s.d){const q=AT[c];v+=(q%32)*m;if(q>=32)m*=32;else{n.push(v%2?-(v-1)/2:v/2);v=0;m=1}}
 const out=[];let x=0,y=0;for(let i=0;i+1<n.length;i+=2){x+=n[i];y+=n[i+1];out.push([x*UNIT,y*UNIT,s.f&&s.f[i/2]?AT[s.f[i/2]]/63:null])}return out}
/* ---------- checking ---------- */
const TEXT=/^[A-Za-z0-9+/]+$/;
const validStroke=s=>!!s&&(s.t==='p'||s.t==='m')&&typeof s.c==='string'&&/^#[0-9a-f]{6}$/i.test(s.c)&&Number.isFinite(s.w)&&s.w>=.05&&s.w<=30&&typeof s.d==='string'&&s.d.length<=400000&&TEXT.test(s.d)&&(s.f==null||typeof s.f==='string'&&s.f.length<=200000&&TEXT.test(s.f));
const valid=k=>!!k&&k.v===1&&Array.isArray(k.box)&&k.box.length===2&&k.box.every(n=>Number.isFinite(n)&&n>0&&n<=2000)&&Array.isArray(k.s)&&k.s.length<=MAX&&k.s.every(validStroke);
/* ---------- a finished stroke ---------- */
const widthAt=(w,p)=>p==null?w:w*(.4+1.2*p);
/* drops the points a smooth line does not need; the pressure counts as a third direction */
function simplify(pts,w,tol=.045){if(pts.length<3)return pts.slice();const keep=new Uint8Array(pts.length),st=[[0,pts.length-1]],z=p=>(p[2]??.5)*w*.6;keep[0]=keep[pts.length-1]=1;
 while(st.length){const [a,b]=st.pop(),P=pts[a],Q=pts[b],dx=Q[0]-P[0],dy=Q[1]-P[1],dz=z(Q)-z(P),L=dx*dx+dy*dy+dz*dz;let far=0,at=-1;
  for(let i=a+1;i<b;i++){const p=pts[i],ex=p[0]-P[0],ey=p[1]-P[1],ez=z(p)-z(P),t=L?clamp((ex*dx+ey*dy+ez*dz)/L,0,1):0,e=Math.hypot(ex-t*dx,ey-t*dy,ez-t*dz);if(e>far){far=e;at=i}}
  if(far>tol){keep[at]=1;st.push([a,at],[at,b])}}
 return pts.filter((_,i)=>keep[i])}
function stroke({tool,color,width,points}){const f=points.map(p=>p[2]).filter(v=>v!=null),felt=tool==='p'&&f.length===points.length&&Math.max(...f)-Math.min(...f)>.02,src=felt?points:points.map(p=>[p[0],p[1],null]),pts=simplify(src,width);
 const s={t:tool,c:color,w:width,d:encode(pts)};if(felt)s.f=pressures(pts);return s}
const add=(ink,s,box)=>({v:1,box:ink?ink.box:box.map(r2),s:[...(ink?ink.s:[]),s]});
const without=(ink,gone)=>{const s=ink.s.filter(q=>!gone.has(q));return s.length?{...ink,s}:null};
/* ---------- drawing: a smooth line through the points; a pressed pen is cut into runs of one width ---------- */
const n=v=>String(Math.round(v*1000)/1000);
function lines(pts,w){if(!pts.length)return [];const lvl=p=>Math.max(.06,Math.round(widthAt(w,p)/LEVEL)*LEVEL);
 if(pts.length===1)return [{w:pts[0][2]==null?w:lvl(pts[0][2]),d:'M'+n(pts[0][0])+' '+n(pts[0][1])+'h.01'}];
 const seg=[];for(let i=0;i<pts.length-1;i++)seg.push([pts[i+1][0]-pts[i][0],pts[i+1][1]-pts[i][1]]);const len=seg.map(s=>Math.hypot(...s)||1e-6);
 /* direction at a point: along both neighbours, but a corner stays a corner */
 const dir=(i,side)=>{const a=seg[i-1],b=seg[i];if(!a)return [b[0]/len[i],b[1]/len[i]];if(!b)return [a[0]/len[i-1],a[1]/len[i-1]];if((a[0]*b[0]+a[1]*b[1])/(len[i-1]*len[i])<.35)return side?[b[0]/len[i],b[1]/len[i]]:[a[0]/len[i-1],a[1]/len[i-1]];const L=len[i-1]+len[i];return [(a[0]+b[0])/L,(a[1]+b[1])/L]};
 const out=[];let run=null;
 const put=(q,W)=>{if(!run||run.w!==W){run={w:W,d:'M'+n(q[0][0])+' '+n(q[0][1])};out.push(run)}run.d+='C'+q.slice(1).map(p=>n(p[0])+' '+n(p[1])).join(' ')};
 for(let i=0;i<seg.length;i++){const P=pts[i],Q=pts[i+1],u=dir(i,1),v=dir(i+1,0),h=len[i]/3;let q=[[P[0],P[1]],[P[0]+u[0]*h,P[1]+u[1]*h],[Q[0]-v[0]*h,Q[1]-v[1]*h],[Q[0],Q[1]]];
  if(P[2]==null){put(q,w);continue}
  const a=widthAt(w,P[2]),b=widthAt(w,Q[2]),k=Math.min(24,Math.max(1,Math.round(Math.abs(b-a)/LEVEL)));
  for(let j=0;j<k;j++){const t=1/(k-j),m=(x,y)=>[x[0]+(y[0]-x[0])*t,x[1]+(y[1]-x[1])*t],A1=m(q[0],q[1]),B1=m(q[1],q[2]),C1=m(q[2],q[3]),D1=m(A1,B1),E1=m(B1,C1),F=m(D1,E1),W=Math.max(.06,Math.round((a+(b-a)*(j+.5)/k)/LEVEL)*LEVEL);
   put(t===1?q:[q[0],A1,D1,F],r2(W));q=[F,E1,C1,q[3]]}}
 return out}
const memo=new WeakMap(),shape=s=>{let m=memo.get(s);if(!m){const pts=decode(s);m={pts,lines:lines(pts,s.w)};let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of pts){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}const e=widthAt(s.w,s.f?1:null)/2;m.bb=[a-e,b-e,c+e,d+e];memo.set(s,m)}return m};
/* highlighters lie under the pen; pen strokes of one colour and width share a path */
function parts(list){const out=[];for(const s of list)if(s.t==='m')out.push({c:s.c,w:s.w,o:MARK_ALPHA,d:shape(s).lines.map(l=>l.d).join('')});
 let at=null,color='';for(const s of list){if(s.t!=='p')continue;if(s.c!==color){color=s.c;at=new Map()}for(const l of shape(s).lines){let q=at.get(l.w);if(!q){q={c:s.c,w:l.w,o:1,d:''};at.set(l.w,q);out.push(q)}q.d+=l.d}}return out}
/* g: {w,h} page, {l,t} corner and {cw,ch} size of the writing area, all in mm */
const scale=(ink,g)=>[g.cw/ink.box[0],g.ch/ink.box[1]];
function paint(ctx,ink,g){const [sx,sy]=scale(ink,g);ctx.save();ctx.translate(g.l,g.t);ctx.scale(sx,sy);ctx.lineCap=ctx.lineJoin='round';for(const p of parts(ink.s)){ctx.globalAlpha=p.o;ctx.strokeStyle=p.c;ctx.lineWidth=p.w;ctx.stroke(new Path2D(p.d))}ctx.restore()}
const NS='http://www.w3.org/2000/svg',node=(t,a)=>{const e=root.document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
const pathNode=p=>node('path',{d:p.d,fill:'none',stroke:p.c,'stroke-width':p.w,'stroke-linecap':'round','stroke-linejoin':'round',...(p.o<1?{'stroke-opacity':p.o}:{})});
function fill(g,list){g.replaceChildren(...parts(list).map(pathNode))}
/* keeps the pieces whose strokes did not change, so a full page stays quick to write on */
function update(svg,ink,g){const box=svg.firstChild;if(ink)box.setAttribute('transform','translate('+n(g.l)+' '+n(g.t)+') scale('+scale(ink,g).map(v=>Math.round(v*1e6)/1e6).join(' ')+')');
 for(const [i,t] of ['m','p'].entries()){const list=ink?ink.s.filter(s=>s.t===t):[],layer=box.children[i];for(let c=0;c*CHUNK<list.length;c++){const part=list.slice(c*CHUNK,c*CHUNK+CHUNK);let k=layer.children[c];if(!k){k=node('g',{});layer.append(k)}if(!k.__s||k.__s.length!==part.length||k.__s.some((s,j)=>s!==part[j])){fill(k,part);k.__s=part}}
  while(layer.children.length>Math.ceil(list.length/CHUNK))layer.lastChild.remove()}}
function layer(ink,g){const svg=node('svg',{class:'paper-ink',viewBox:'0 0 '+n(g.w)+' '+n(g.h),'aria-hidden':'true',focusable:'false'}),box=node('g',{});Object.assign(svg.style,{position:'absolute',left:0,top:0,width:g.w+'mm',height:g.h+'mm',pointerEvents:'none',zIndex:3});box.append(node('g',{}),node('g',{}));svg.append(box);update(svg,ink,g);return svg}
/* ---------- eraser: which strokes a move of the eraser touches (all in the units of the ink) ---------- */
function gap(a,b,c,d){const pt=(p,u,v)=>{const x=v[0]-u[0],y=v[1]-u[1],L=x*x+y*y,t=L?clamp(((p[0]-u[0])*x+(p[1]-u[1])*y)/L,0,1):0;return Math.hypot(p[0]-u[0]-t*x,p[1]-u[1]-t*y)},o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 if(o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0)return 0;return Math.min(pt(a,c,d),pt(b,c,d),pt(c,a,b),pt(d,a,b))}
function hits(list,a,b,r){const x0=Math.min(a[0],b[0])-r,y0=Math.min(a[1],b[1])-r,x1=Math.max(a[0],b[0])+r,y1=Math.max(a[1],b[1])+r;return list.filter(s=>{const {pts,bb}=shape(s);if(bb[0]>x1||bb[2]<x0||bb[1]>y1||bb[3]<y0)return false;const w=s.w/2+r;if(pts.length===1)return gap(a,b,pts[0],pts[0])<=w;for(let i=1;i<pts.length;i++)if(gap(a,b,pts[i-1],pts[i])<=w)return true;return false})}
/* ---------- choosing strokes, and giving them to a text box ----------
   A text box made from handwriting keeps the strokes in block.inkSource (same form as page.ink), so they can come back. */
const within=(q,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const inside=(list,poly)=>list.filter(s=>{const {pts}=shape(s);return pts.filter(q=>within(q,poly)).length*2>pts.length});
const bounds=list=>list.reduce((b,s)=>{const q=shape(s).bb;return [Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])]},[1e9,1e9,-1e9,-1e9]);
/* written lines from top to bottom, each in the order of writing */
function rows(list){const out=[];for(const s of [...list].sort((a,b)=>shape(b).bb[3]-shape(b).bb[1]-(shape(a).bb[3]-shape(a).bb[1]))){const [,t,,b]=shape(s).bb,m=(t+b)/2,r=out.find(r=>m>=r.t-(r.b-r.t)*.25&&m<=r.b+(r.b-r.t)*.25);if(r){r.s.push(s);r.t=Math.min(r.t,t);r.b=Math.max(r.b,Math.min(b,r.b+(r.b-r.t)*.25))}else out.push({s:[s],t,b})}
 return out.sort((a,b)=>a.t-b.t).map(r=>({top:r.t,bottom:r.b,s:list.filter(s=>r.s.includes(s))}))}
/* strokes back onto a page whose handwriting may have another measure */
function join(ink,src){if(!ink)return {...src};const kx=ink.box[0]/src.box[0],ky=ink.box[1]/src.box[1],same=Math.abs(kx-1)<1e-6&&Math.abs(ky-1)<1e-6;return {...ink,s:[...ink.s,...(same?src.s:src.s.map(s=>({...s,w:clamp(Math.round(s.w*Math.sqrt(kx*ky)*1000)/1000,.05,30),d:encode(decode(s).map(q=>[q[0]*kx,q[1]*ky]))})))]}}
const api={inside,bounds,rows,join,UNIT,MAX,encode,decode,valid,simplify,stroke,add,without,lines,parts,scale,paint,layer,update,pathNode,hits,widthAt};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBInk=api;
})(typeof globalThis!=='undefined'?globalThis:this);
