/* PAPER-MERGE-WIRED */
/* PA-TABLET-PEN-INPUT-01: handwriting of a page, as vectors.
   page.ink = {v:1, box:[w,h], s:[{t:'p'|'m', c:'#rrggbb', w:mm, d:'points', f:'pressure'}]}
   - Points are millimetres from the corner of the writing area (inside the margins), so writing stays on its rules when the
     margins mirror, the zoom changes or the paper is resized (box = the size of that area when the first stroke was made).
   - d holds steps of 0.05 mm, written as base64 VLQ; f holds one character per point and only exists for a pen with pressure.
   - r:[thin,thick] mm (PA-PEN-DYNAMIC-RANGE-01, pen with pressure only): f is then the place between the two widths, by
     ratio, so 0.1 to 8 mm fit into it as evenly as a hand feels them. Without r a stroke keeps the older rule
     w*(0.4+1.2f), so what was written before looks the same. The w beside r is the middle width, for older versions.
   - An ink object is never changed in place: a new stroke makes a new object. The undo history relies on it.
   Screen, direct print (SVG) and PDF, PNG (canvas) all draw the list that parts() returns. */
(function(root){
'use strict';
const Paper=root.NBPaper||(typeof require==='function'?require('./paper-surface.js'):null);
const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',AT=Object.fromEntries([...A].map((c,i)=>[c,i])),UNIT=.05,MARK_ALPHA=.42,LEVEL=.03,CHUNK=60,MAX=20000,MAX_W=650;
const r2=v=>Math.round(v*1000)/1000,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
/* ---------- points <-> text ---------- */
function vlq(n){let v=n<0?-n*2+1:n*2,s='';do{const d=v%32;v=Math.floor(v/32);s+=A[d+(v?32:0)]}while(v);return s}
function encode(pts){let X=0,Y=0,d='';for(const p of pts){const x=Math.round(p[0]/UNIT),y=Math.round(p[1]/UNIT);d+=vlq(x-X)+vlq(y-Y);X=x;Y=y}return d}
const pressures=(pts,axis=2)=>pts.map(p=>A[Math.round(clamp(p[axis]??.5,0,1)*63)]).join('');
/* Optional af: pointwise opacity factor, independent of width f; absent on old strokes. */
const pointCount=d=>[...d].filter(c=>AT[c]<32).length/2;
function decode(s){const n=[];let v=0,m=1;for(const c of s.d){const q=AT[c];v+=(q%32)*m;if(q>=32)m*=32;else{n.push(v%2?-(v-1)/2:v/2);v=0;m=1}}
 const out=[];let x=0,y=0;for(let i=0;i+1<n.length;i+=2){x+=n[i];y+=n[i+1];const p=[x*UNIT,y*UNIT,s.f&&s.f[i/2]?AT[s.f[i/2]]/63:null];if(s.af)p.push(AT[s.af[i/2]]/63);out.push(p)}return out}
/* ---------- checking ---------- */
const TEXT=/^[A-Za-z0-9+/]+$/;
const validStroke=s=>!!s&&(s.t==='p'||s.t==='m')&&typeof s.c==='string'&&/^#[0-9a-f]{6}$/i.test(s.c)&&Number.isFinite(s.w)&&s.w>=.05&&s.w<=MAX_W&&typeof s.d==='string'&&s.d.length<=400000&&TEXT.test(s.d)&&(s.f==null||typeof s.f==='string'&&s.f.length<=200000&&TEXT.test(s.f))&&(s.af==null||typeof s.af==='string'&&s.af.length<=200000&&TEXT.test(s.af)&&s.af.length===pointCount(s.d))&&(s.r==null||!!s.f&&Array.isArray(s.r)&&s.r.length===2&&s.r.every(Number.isFinite)&&s.r[0]>=.02&&s.r[0]<s.r[1]&&s.r[1]<=MAX_W)&&(s.o==null||Number.isFinite(s.o)&&s.o>=0&&s.o<=1)&&(s.cl==null||s.cl===true)&&(s.fc==null||typeof s.fc==='string'&&/^#[0-9a-f]{6}$/i.test(s.fc))&&(s.fo==null||Number.isFinite(s.fo)&&s.fo>=0&&s.fo<=1)&&(s.fr==null||s.fr==='nonzero'||s.fr==='evenodd')&&(s.sn==null||s.sn===true)&&(s.sf==null||Paper.valid(s.sf))&&(s.b==null||Paper.validBrush(s.b));
const valid=k=>!!k&&(k.paper==null||Paper.validState(k.paper))&&validBody(k);
const validBody=k=>k?.v===4?!!k.L&&validArt(k)&&validFolders(k.L):k?.v===3?validBody({...k,v:k.L?2:1}):k?.v===2?validArt(k):!!k&&k.v===1&&Array.isArray(k.box)&&k.box.length===2&&k.box.every(n=>Number.isFinite(n)&&n>0&&n<=2000)&&Array.isArray(k.s)&&k.s.length<=MAX&&k.s.every(validStroke);
/* ---------- a finished stroke ---------- */
const widthAt=(w,p,r)=>p==null?w:r?r[0]*Math.pow(r[1]/r[0],p):w*(.4+1.2*p);
/* drops the points a smooth line does not need; the pressure counts as a third direction */
function simplify(pts,w,tol=.045,r=null){if(pts.length<3)return pts.slice();const keep=new Uint8Array(pts.length),st=[[0,pts.length-1]],z=r?p=>(p[2]??.5)*Math.log(r[1]/r[0]):p=>(p[2]??.5)*w*.6,alphaAxis=p=>(p[3]??1)*4;keep[0]=keep[pts.length-1]=1;
 while(st.length){const [a,b]=st.pop(),P=pts[a],Q=pts[b],dx=Q[0]-P[0],dy=Q[1]-P[1],dz=z(Q)-z(P),da=alphaAxis(Q)-alphaAxis(P),L=dx*dx+dy*dy+dz*dz+da*da;let far=0,at=-1;
  for(let i=a+1;i<b;i++){const p=pts[i],ex=p[0]-P[0],ey=p[1]-P[1],ez=z(p)-z(P),ea=alphaAxis(p)-alphaAxis(P),t=L?clamp((ex*dx+ey*dy+ez*dz+ea*da)/L,0,1):0,e=Math.hypot(ex-t*dx,ey-t*dy,ez-t*dz,ea-t*da);if(e>far){far=e;at=i}}
  if(far>tol){keep[at]=1;st.push([a,at],[at,b])}}
 return pts.filter((_,i)=>keep[i])}
function stroke({tool,color,width,points,range=null,opacity=null,closed=false,fillColor=null,fillOpacity=null,fillRule=null,strokeNone=false}){const f=points.map(p=>p[2]).filter(v=>v!=null),felt=(tool==='p'||!!range)&&f.length===points.length&&Math.max(...f)-Math.min(...f)>.02,alpha=points.length>0&&points.every(p=>Number.isFinite(p[3])&&p[3]>=0&&p[3]<=1),src=felt?points:points.map(p=>[p[0],p[1],null,p[3]]),r=range&&f.length===points.length?range.map(r2):null;
 /* one pressure all along is one width */
 if(r)width=clamp(r2(widthAt(0,f.reduce((a,b)=>a+b,0)/f.length,r)),.05,MAX_W);
 const pts=simplify(src,width,.045,felt?r:null),s={t:tool,c:color,w:width,d:encode(pts)};if(felt){s.f=pressures(pts);if(r)s.r=r}if(alpha)s.af=pressures(pts,3);if(opacity!=null&&Number.isFinite(opacity)&&opacity<1&&opacity>=0)s.o=r2(clamp(opacity,0,1));if(closed&&pts.length>=3)s.cl=true;if(fillColor&&/^#[0-9a-f]{6}$/i.test(fillColor)){s.fc=fillColor.toLowerCase();if(fillOpacity!=null&&Number.isFinite(fillOpacity)&&fillOpacity<1&&fillOpacity>=0)s.fo=r2(clamp(fillOpacity,0,1));if(fillRule==='evenodd')s.fr='evenodd'}if(strokeNone)s.sn=true;return s}
const add=(ink,s,box)=>({...ink,v:ink?.v===3||s.b||s.sf?3:1,box:ink?ink.box:box.map(r2),s:[...(ink?ink.s:[]),s]});
const without=(ink,gone)=>{const s=ink.s.filter(q=>!gone.has(q));return s.length?{...ink,s}:ink.paper?{...ink,s:[]}:null};
/* ---------- drawing: a smooth line through the points; a pressed pen is cut into runs of one width ---------- */
const n=v=>String(Math.round(v*1000)/1000);
/* widths a wide range is drawn in: steps of 0.02 mm up to 1 mm, of 2 % above */
const rung=W=>W<1?W/.02:50+Math.log(W)/.02,ofRung=i=>i<50?Math.max(.06,i*.02):Math.exp((i-50)*.02);
function loopPts(pts){if(pts.length<3)return pts;return Math.hypot(pts.at(-1)[0]-pts[0][0],pts.at(-1)[1]-pts[0][1])<=.01&&pts.length>3?pts.slice(0,-1):pts}
function contour(pts){const p=loopPts(pts);if(p.length<3)return '';const N=p.length,seg=p.map((a,i)=>{const b=p[(i+1)%N];return [b[0]-a[0],b[1]-a[1]]}),len=seg.map(s=>Math.hypot(...s)||1e-6);
 const dir=(i,side)=>{const a=seg[(i-1+N)%N],b=seg[i%N];if((a[0]*b[0]+a[1]*b[1])/(len[(i-1+N)%N]*len[i%N])<.35)return side?[b[0]/len[i%N],b[1]/len[i%N]]:[a[0]/len[(i-1+N)%N],a[1]/len[(i-1+N)%N]];const L=len[(i-1+N)%N]+len[i%N];return [(a[0]+b[0])/L,(a[1]+b[1])/L]};
 let d='M'+n(p[0][0])+' '+n(p[0][1]);for(let i=0;i<N;i++){const P=p[i],Q=p[(i+1)%N],u=dir(i,1),v=dir(i+1,0),h=len[i]/3;d+='C'+[n(P[0]+u[0]*h)+' '+n(P[1]+u[1]*h),n(Q[0]-v[0]*h)+' '+n(Q[1]-v[1]*h),n(Q[0])+' '+n(Q[1])].join(' ')}return d+'Z'}
function lines(pts,w,r,closed=false){if(!pts.length)return [];const alphaLevel=p=>p==null?null:Math.round(p*32)/32,lvl=p=>r?r2(ofRung(Math.round(rung(widthAt(w,p,r))))):Math.max(.06,Math.round(widthAt(w,p)/LEVEL)*LEVEL);
 if(pts.length===1)return [{w:pts[0][2]==null?w:lvl(pts[0][2]),d:'M'+n(pts[0][0])+' '+n(pts[0][1])+'h.01',...(pts[0][3]!=null?{a:alphaLevel(pts[0][3])}:{})}];
 const useClosed=closed&&pts.length>=3,pList=useClosed?loopPts(pts):pts,N=pList.length,seg=[];for(let i=0;i<(useClosed?N:N-1);i++){const a=pList[i],b=pList[(i+1)%N];seg.push([b[0]-a[0],b[1]-a[1]])}const len=seg.map(s=>Math.hypot(...s)||1e-6);
 /* direction at a point: along both neighbours, but a corner stays a corner */
 const dir=(i,side)=>{const a=useClosed?seg[(i-1+N)%N]:seg[i-1],b=useClosed?seg[i%N]:seg[i];if(!a)return [b[0]/len[i],b[1]/len[i]];if(!b)return [a[0]/len[i-1],a[1]/len[i-1]];const ia=useClosed?(i-1+N)%N:i-1,ib=useClosed?i%N:i;if((a[0]*b[0]+a[1]*b[1])/(len[ia]*len[ib])<.35)return side?[b[0]/len[ib],b[1]/len[ib]]:[a[0]/len[ia],a[1]/len[ia]];const L=len[ia]+len[ib];return [(a[0]+b[0])/L,(a[1]+b[1])/L]};
 const out=[];let run=null;
 const put=(q,W,A=null)=>{if(!run||run.w!==W||(run.a??null)!==A){run={w:W,d:'M'+n(q[0][0])+' '+n(q[0][1]),...(A!=null?{a:A}:{})};out.push(run)}run.d+='C'+q.slice(1).map(p=>n(p[0])+' '+n(p[1])).join(' ')};
 for(let i=0;i<seg.length;i++){const P=pList[i],Q=pList[(i+1)%N],u=dir(i,1),v=dir(i+1,0),h=len[i]/3;let q=[[P[0],P[1]],[P[0]+u[0]*h,P[1]+u[1]*h],[Q[0]-v[0]*h,Q[1]-v[1]*h],[Q[0],Q[1]]];
  if(P[2]==null&&P[3]==null){put(q,w);continue}
  const a=widthAt(w,P[2],r),b=widthAt(w,Q[2],r),ak=P[3]==null?1:Math.max(1,Math.ceil(Math.abs((Q[3]??P[3])-P[3])*32)),k=Math.max(ak,r?Math.min(160,Math.max(1,Math.round(Math.abs(rung(b)-rung(a))))):Math.min(24,Math.max(1,Math.round(Math.abs(b-a)/LEVEL))));
  for(let j=0;j<k;j++){const t=1/(k-j),m=(x,y)=>[x[0]+(y[0]-x[0])*t,x[1]+(y[1]-x[1])*t],A1=m(q[0],q[1]),B1=m(q[1],q[2]),C1=m(q[2],q[3]),D1=m(A1,B1),E1=m(B1,C1),F=m(D1,E1),W=P[2]==null?w:r?lvl(P[2]+(Q[2]-P[2])*(j+.5)/k):Math.max(.06,Math.round((a+(b-a)*(j+.5)/k)/LEVEL)*LEVEL),A=P[3]==null?null:alphaLevel(P[3]+((Q[3]??P[3])-P[3])*(j+.5)/k);
   put(t===1?q:[q[0],A1,D1,F],r2(W),A);q=[F,E1,C1,q[3]]}}
 if(useClosed&&out.length===1&&pList[0][2]==null)out[0].d+='Z';
 return out}
/* the same with one path for each width: for a stroke still being drawn */
function runs(pts,w,r,closed=false){const at=new Map();for(const l of lines(pts,w,r,closed))at.set(l.w,(at.get(l.w)||'')+l.d);return [...at].map(([w,d])=>({w,d}))}
const memo=new WeakMap(),shape=s=>{let m=memo.get(s);if(!m){const pts=decode(s);m={pts,lines:lines(pts,s.w,s.r,!!s.cl),fillD:s.cl?contour(pts):''};let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const p of pts){a=Math.min(a,p[0]);b=Math.min(b,p[1]);c=Math.max(c,p[0]);d=Math.max(d,p[1])}const e=s.sn?0:(s.r?widthAt(0,Math.max(...pts.map(p=>p[2])),s.r):widthAt(s.w,s.f?1:null))/2;m.bb=[a-e,b-e,c+e,d+e];memo.set(s,m)}return m};
const fillPart=s=>s.cl&&s.fc&&(s.fo??1)>0&&shape(s).fillD?{fill:s.fc,fr:s.fr||'nonzero',o:r2(s.fo??1),d:shape(s).fillD}:null;
/* highlighters lie under the pen; pen strokes of one colour and width share a path */
function legacyParts(list){const out=[];for(const s of list)if(s.t==='m'){const fp=fillPart(s);if(fp)out.push(fp);if(!s.sn){if(s.af||s.r)out.push(...shape(s).lines.map(l=>({c:s.c,w:l.w,o:r2(MARK_ALPHA*(s.o??1)*(l.a??1)),d:l.d})));else out.push({c:s.c,w:s.w,o:r2(MARK_ALPHA*(s.o??1)),d:shape(s).lines.map(l=>l.d).join('')})}}
 let at=null,key='';for(const s of list){if(s.t!=='p')continue;const fp=fillPart(s);if(fp){out.push(fp);at=null;key=''}if(s.sn)continue;const op=s.o??1,k=s.c+':'+op;if(s.af){at=null;key='';out.push(...shape(s).lines.map(l=>({c:s.c,w:l.w,o:r2(op*(l.a??1)),d:l.d})));continue;}if(k!==key){key=k;at=new Map()}for(const l of shape(s).lines){let q=at.get(l.w);if(!q){q={c:s.c,w:l.w,o:op,d:''};at.set(l.w,q);out.push(q)}q.d+=l.d}}return out}
const materialMemo=new WeakMap();
function material(s){let a=materialMemo.get(s);if(!a){a=Paper.parts(s,{decode,widthAt});materialMemo.set(s,a)}return a}
function parts(list){if(!list.some(s=>s.b||s.sf))return legacyParts(list);const out=[];for(const t of ['m','p']){let run=[];const end=()=>{out.push(...legacyParts(run));run=[]};for(const s of list.filter(s=>s.t===t)){if(s.b||s.sf){end();const fp=fillPart(s);if(fp)out.push(fp);if(!s.sn)out.push(...material(s))}else run.push(s)}end()}return out}
/* g: {w,h} page, {l,t} corner and {cw,ch} size of the writing area, all in mm */
const scale=(ink,g)=>[g.cw/ink.box[0],g.ch/ink.box[1]];
function paint(ctx,ink,g,under=false){if(under&&!ink.L)return;const [sx,sy]=scale(ink,g);ctx.save();ctx.translate(g.l,g.t);ctx.scale(sx,sy);ctx.lineCap=ctx.lineJoin='round';if(ink.L)for(const l of renderLayers(ink)){if(!l.h&&!!l.u===under&&l.s.length)veil(ctx,l.o,l.s.map(boxOf).reduce(join4,NONE),c=>paintItems(c,l.s))}else paintRun(ctx,ink.s);ctx.restore()}
const NS='http://www.w3.org/2000/svg',node=(t,a)=>{const e=root.document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
const pathNode=p=>p.fill?node('path',{d:p.d,fill:p.fill,'fill-rule':p.fr||'nonzero',stroke:'none',...(p.o<1?{'fill-opacity':p.o}:{})}):node('path',{d:p.d,fill:'none',stroke:p.c,'stroke-width':p.w,'stroke-linecap':'round','stroke-linejoin':'round',...(p.o<1?{'stroke-opacity':p.o}:{})});
function fill(g,list){g.replaceChildren(...parts(list).map(pathNode))}
/* keeps the pieces whose strokes did not change, so a full page stays quick to write on */
function update(svg,ink,g,under=false){const box=svg.firstChild;if(!!ink?.L!==!!svg.__art){svg.__art=!!ink?.L;box.replaceChildren(...(ink?.L?[]:[node('g',{}),node('g',{})]))}if(ink)box.setAttribute('transform','translate('+n(g.l)+' '+n(g.t)+') scale('+scale(ink,g).map(v=>Math.round(v*1e6)/1e6).join(' ')+')');
 if(ink?.L){updateArt(box,ink,under);return}
 for(const [i,t] of ['m','p'].entries()){const list=ink?ink.s.filter(s=>s.t===t):[],layer=box.children[i];for(let c=0;c*CHUNK<list.length;c++){const part=list.slice(c*CHUNK,c*CHUNK+CHUNK);let k=layer.children[c];if(!k){k=node('g',{});layer.append(k)}if(!k.__s||k.__s.length!==part.length||k.__s.some((s,j)=>s!==part[j])){fill(k,part);k.__s=part}}
  while(layer.children.length>Math.ceil(list.length/CHUNK))layer.lastChild.remove()}}
function layer(ink,g,under=false){const svg=node('svg',{class:under?'paper-ink-under':'paper-ink',viewBox:'0 0 '+n(g.w)+' '+n(g.h),'aria-hidden':'true',focusable:'false'}),box=node('g',{});Object.assign(svg.style,{position:'absolute',left:0,top:0,width:g.w+'mm',height:g.h+'mm',pointerEvents:'none',...(under?{}:{zIndex:3})});box.append(node('g',{}),node('g',{}));svg.append(box);update(svg,ink,g,under);return svg}
/* ---------- eraser: which strokes a move of the eraser touches (all in the units of the ink) ---------- */
function gap(a,b,c,d){const pt=(p,u,v)=>{const x=v[0]-u[0],y=v[1]-u[1],L=x*x+y*y,t=L?clamp(((p[0]-u[0])*x+(p[1]-u[1])*y)/L,0,1):0;return Math.hypot(p[0]-u[0]-t*x,p[1]-u[1]-t*y)},o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 if(o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0)return 0;return Math.min(pt(a,c,d),pt(b,c,d),pt(c,a,b),pt(d,a,b))}
function hits(list,a,b,r,insideClosed=false){const x0=Math.min(a[0],b[0])-r,y0=Math.min(a[1],b[1])-r,x1=Math.max(a[0],b[0])+r,y1=Math.max(a[1],b[1])+r;return list.filter(s=>{const {pts,bb}=shape(s);if(bb[0]>x1||bb[2]<x0||bb[1]>y1||bb[3]<y0)return false;if(s.cl&&(s.fc||insideClosed)&&pts.length>=3){const rule=s.fr||'nonzero',mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(withinRule(a,pts,rule)||withinRule(b,pts,rule)||withinRule(mid,pts,rule))return true}const w=(s.sn?0:s.w/2)+r,at=p=>s.sn?r:widthAt(0,p,s.r)/2+r;if(pts.length===1)return gap(a,b,pts[0],pts[0])<=(s.r?at(pts[0][2]):w);
 /* a long piece may go from thin to thick: look at it in parts */
 const near=(P,Q)=>{const k=Math.max(1,Math.ceil(Math.abs(Q[2]-P[2])*16)),m=j=>[0,1,2].map(i=>P[i]+(Q[i]-P[i])*j/k);for(let j=0;j<k;j++)if(gap(a,b,m(j),m(j+1))<=at(m(j+.5)[2]))return true;return false};
 for(let i=1;i<pts.length;i++)if(s.r?near(pts[i-1],pts[i]):gap(a,b,pts[i-1],pts[i])<=w)return true;if(s.cl&&pts.length>=3&&gap(a,b,pts.at(-1),pts[0])<=w)return true;return false})}
/* ---------- choosing strokes, and giving them to a text box ----------
   A text box made from handwriting keeps the strokes in block.inkSource (same form as page.ink), so they can come back. */
const within=(q,poly)=>{let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
function winding(q,poly){let wn=0;for(let i=0,n=poly.length;i<n;i++){const a=poly[i],b=poly[(i+1)%n];if(a[1]<=q[1]){if(b[1]>q[1]&&(b[0]-a[0])*(q[1]-a[1])-(q[0]-a[0])*(b[1]-a[1])>0)wn++}else{if(b[1]<=q[1]&&(b[0]-a[0])*(q[1]-a[1])-(q[0]-a[0])*(b[1]-a[1])<0)wn--}}return wn!==0}
const withinRule=(q,poly,rule='nonzero')=>rule==='evenodd'?within(q,poly):winding(q,poly);
const pathLength=pts=>pts.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0);
const inside=(list,poly)=>list.filter(s=>{const pts=isObj(s)?pointsOf(s):shape(s).pts;return pts.filter(q=>within(q,poly)).length*2>pts.length});
const bounds=list=>list.reduce((b,s)=>{const q=boxOf(s);return [Math.min(b[0],q[0]),Math.min(b[1],q[1]),Math.max(b[2],q[2]),Math.max(b[3],q[3])]},[1e9,1e9,-1e9,-1e9]);
/* written lines from top to bottom, each in the order of writing */
function rows(list){const out=[];for(const s of [...list].sort((a,b)=>shape(b).bb[3]-shape(b).bb[1]-(shape(a).bb[3]-shape(a).bb[1]))){const [,t,,b]=shape(s).bb,m=(t+b)/2,r=out.find(r=>m>=r.t-(r.b-r.t)*.25&&m<=r.b+(r.b-r.t)*.25);if(r){r.s.push(s);r.t=Math.min(r.t,t);r.b=Math.max(r.b,Math.min(b,r.b+(r.b-r.t)*.25))}else out.push({s:[s],t,b})}
 return out.sort((a,b)=>a.t-b.t).map(r=>({top:r.t,bottom:r.b,s:list.filter(s=>r.s.includes(s))}))}
/* strokes back onto a page whose handwriting may have another measure */
function join(ink,src,id){if(!ink)return {...src};if(ink.L){const s=join({v:1,box:ink.box,s:[]},src).s;return change(ink,ink.L.some(l=>l.i===id)?id:ink.L[0].i,l=>({s:[...l.s,...s]}))}const kx=ink.box[0]/src.box[0],ky=ink.box[1]/src.box[1],same=Math.abs(kx-1)<1e-6&&Math.abs(ky-1)<1e-6;return {...ink,v:ink.v===3||src.v===3?3:ink.v,s:[...ink.s,...(same?src.s:src.s.map(s=>({...s,w:clamp(Math.round(s.w*Math.sqrt(kx*ky)*1000)/1000,.05,MAX_W),...(s.r?{r:s.r.map(v=>clamp(r2(v*Math.sqrt(kx*ky)),.02,MAX_W))}:{}),d:encode(decode(s).map(q=>[q[0]*kx,q[1]*ky]))})))]}}
/* ---------- objects and layers (PA-ART-OBJECT-LAYER-STUDIO-INTEGRATION-01) ----------
   A page with nothing but strokes stays {v:1,s}. Layers or objects make it
     {v:2, box, L:[{i:id, n:name, h?:hidden, k?:locked, o?:opacity, u?:under the words, s:[item]}]}   bottom layer first
     item  a stroke as above, or an object: {t:'g', s:[item]} a group (also one moved stroke), {t:'i', a:asset, x,y,w,h} a picture
     object  m?:[a,b,c,d,e,f] its place, o?:opacity, c?:[x0,y0,x1,y1] crop in its own measure, k?:locked
   The strokes and the picture file are never rewritten: a change of place, size, angle or side is only another m, a crop only
   another c. A matrix keeps every combination exactly, so opening a turned, stretched, mirrored group moves nothing. */
const ONE=[1,0,0,1,0,0],mul=(p,q)=>[p[0]*q[0]+p[2]*q[1],p[1]*q[0]+p[3]*q[1],p[0]*q[2]+p[2]*q[3],p[1]*q[2]+p[3]*q[3],p[0]*q[4]+p[2]*q[5]+p[4],p[1]*q[4]+p[3]*q[5]+p[5]],det=m=>m[0]*m[3]-m[1]*m[2],
 inv=m=>{const d=det(m);return [m[3]/d,-m[1]/d,-m[2]/d,m[0]/d,(m[2]*m[5]-m[3]*m[4])/d,(m[1]*m[4]-m[0]*m[5])/d]},put=(m,p)=>[m[0]*p[0]+m[2]*p[1]+m[4],m[1]*p[0]+m[3]*p[1]+m[5]],r7=v=>Math.round(v*1e7)/1e7||0,tidy=m=>m.map(r7),same1=m=>!m||m.every((v,i)=>Math.abs(v-ONE[i])<1e-7);
const isObj=q=>q.t==='g'||q.t==='i',BASE='base',BASE_NAME='기본 레이어',DEEP=24,LAYERS=40,PIC=/^(lib|usr|jda)-[a-z0-9][a-z0-9-]{2,80}$/;
const okO=o=>o==null||Number.isFinite(o)&&o>=0&&o<=1,okB=b=>b==null||typeof b==='boolean',num=(v,m)=>Number.isFinite(v)&&Math.abs(v)<=m;
function validItem(q,n,deep=0){if(!q||deep>DEEP||++n.all>MAX)return false;if(!isObj(q))return validStroke(q);
 if(!okO(q.o)||!okB(q.k)||q.m!=null&&!(Array.isArray(q.m)&&q.m.length===6&&q.m.every(v=>num(v,1e6))&&Math.abs(det(q.m))>1e-10)||q.c!=null&&!(Array.isArray(q.c)&&q.c.length===4&&q.c.every(v=>num(v,1e5))&&q.c[0]<q.c[2]&&q.c[1]<q.c[3]))return false;
 return q.t==='i'?typeof q.a==='string'&&PIC.test(q.a)&&num(q.x,1e5)&&num(q.y,1e5)&&num(q.w,1e4)&&num(q.h,1e4)&&q.w>0&&q.h>0:Array.isArray(q.s)&&q.s.length>0&&q.s.every(x=>validItem(x,n,deep+1))}
const okBox=b=>Array.isArray(b)&&b.length===2&&b.every(n=>Number.isFinite(n)&&n>0&&n<=2000);
function validArt(k){const n={all:0},ids=new Set();return (k.v===4||!k.L?.some(l=>l.f!=null||l.g!=null))&&okBox(k.box)&&Array.isArray(k.L)&&k.L.length>0&&k.L.length<=LAYERS&&k.L.every(l=>l&&typeof l.i==='string'&&/^[a-z0-9]{1,24}$/.test(l.i)&&!ids.has(l.i)&&ids.add(l.i)&&typeof l.n==='string'&&l.n.length>0&&l.n.length<=40&&okO(l.o)&&okB(l.h)&&okB(l.k)&&okB(l.u)&&Array.isArray(l.s)&&l.s.every(q=>validItem(q,n)))}
/* ink without layers is one layer */
const layersOf=ink=>ink?.L||[{i:BASE,n:BASE_NAME,s:ink?.s||[]}];
/* back to the plainest form that says the same */
function compose(box,L){if(L.some(l=>l.f||l.g))return {v:4,box:box.map(r2),L};const l=L[0],material=L.some(l=>leaves(l.s).some(({q})=>q.b||q.sf));if(L.length===1&&l.n===BASE_NAME&&!l.h&&!l.k&&!l.u&&(l.o==null||l.o===1)&&!l.s.some(isObj))return l.s.length?{v:material?3:1,box:box.map(r2),s:l.s}:null;return {v:material?3:2,box:box.map(r2),L}}
const keepPaper=(ink,out)=>out?.paper?{...out,v:out.v===4?4:3}:ink?.paper?{...(out||{box:ink.box,s:[]}),v:out?.v===4?4:3,paper:ink.paper}:out;
const change=(ink,id,f,box)=>keepPaper(ink,compose(ink?ink.box:box,layersOf(ink).map(l=>l.i===id?{...l,...f(l)}:l)));
/* Folder records live in the same bottom-first L array; children precede their folder.
   v4 protects them from older validators. Render folders as isolated SVG/Canvas groups. */
function validFolders(L){
 const by=new Map(L.map(l=>[l.i,l])),seen=new Set(),order=[];
 if(L.some(l=>l.f!=null&&l.f!==true||l.g!=null&&(typeof l.g!=='string'||!by.get(l.g)?.f)||l.f&&l.s.length))return false;
 function walk(parent,depth){if(depth>DEEP)return false;for(const l of L.filter(l=>l.g===parent)){if(seen.has(l.i))return false;seen.add(l.i);if(l.f&&!walk(l.i,depth+1))return false;order.push(l.i)}return true}
 if(!walk(undefined,0)||order.length!==L.length||order.some((id,i)=>id!==L[i].i))return false;
 return L.every(l=>!l.g||!!l.u===!!by.get(l.g).u);
}
function layerState(ink,l){const by=new Map(layersOf(ink).map(q=>[q.i,q]));let h=!!l.h,k=!!l.k,p=l,seen=new Set();while(p.g&&!seen.has(p.g)){seen.add(p.g);p=by.get(p.g);if(!p)break;h=h||!!p.h;k=k||!!p.k}return {...l,h,k}}
const renderMemo=new WeakMap();
function renderLayers(ink){if(!ink?.L)return layersOf(ink);if(ink.v!==4)return ink.L;let out=renderMemo.get(ink);if(out)return out;
 const children=id=>ink.L.filter(l=>l.g===id&&!l.h).map(l=>l.f?{...l,s:children(l.i).filter(q=>q.s.length).map(q=>({t:'g',s:q.s,...((q.o??1)<1?{o:q.o}:{})}))}:l);
 out=children(undefined);renderMemo.set(ink,out);return out;
}
function mergeLayers(L,ids){const chosen=L.filter(l=>ids.includes(l.i));if(chosen.length<2)throw Error('두 개 이상 레이어를 선택하세요.');if(chosen.some(l=>l.f||layerState({L},l).h||layerState({L},l).k))throw Error('그룹·숨김·잠금 레이어는 합칠 수 없습니다.');const first=L.indexOf(chosen[0]);if(chosen.some((l,i)=>L[first+i]!==l||l.g!==chosen[0].g||!!l.u!==!!chosen[0].u))throw Error('같은 그룹과 출력 위치의 연속 레이어만 합칠 수 있습니다.');let m=chosen[0];for(const l of chosen.slice(1)){m=merge(m,l);if(m.s.some(q=>deep(q)>DEEP))throw Error('객체 그룹의 깊이 제한을 넘습니다.')}return [...L.slice(0,first),m,...L.slice(first+chosen.length)]}
function groupLayers(L,ids,id){const a=L.filter(l=>ids.includes(l.i));if(!a.length||L.length>=LAYERS)throw Error('그룹으로 묶을 레이어 또는 빈 레이어 자리가 필요합니다.');const first=L.indexOf(a[0]);if(a.some((l,i)=>l.f||layerState({L},l).h||layerState({L},l).k||l.g!==a[0].g||!!l.u!==!!a[0].u||L[first+i]!==l))throw Error('같은 그룹과 출력 위치의 보이는 연속 레이어를 선택하세요.');const f={i:id,n:'레이어 그룹',f:true,s:[],...(a[0].g?{g:a[0].g}:{}),...(a[0].u?{u:true}:{})},out=[...L.slice(0,first),...a.map(l=>({...l,g:id})),f,...L.slice(first+a.length)];if(!validFolders(out))throw Error('그룹 깊이 또는 순서를 확인하세요.');return out}
function ungroupLayer(L,id){const f=L.find(l=>l.i===id);if(!f?.f)throw Error('레이어 그룹을 선택하세요.');if(layerState({L},f).h||layerState({L},f).k||(f.o??1)!==1)throw Error('표현 보존을 위해 그룹을 표시하고 잠금을 풀고 불투명도 100%에서 해제하세요.');return L.filter(l=>l!==f).map(l=>{if(l.g!==id)return l;const {g,...q}=l;return f.g?{...q,g:f.g}:q})}
function reorderLayers(L,ids,target,where){const by=new Map(L.map(l=>[l.i,l])),all=new Set(ids);let changed=true;while(changed){changed=false;for(const l of L)if(l.g&&all.has(l.g)&&!all.has(l.i)){all.add(l.i);changed=true}}
 const moving=L.filter(l=>all.has(l.i)),to=by.get(target);if(!to||all.has(target)||moving.some(l=>layerState({L},l).k)||layerState({L},to).k||where==='inside'&&layerState({L},to).h)throw Error('이 위치로 옮길 수 없습니다.');const roots=moving.filter(l=>!all.has(l.g)),parent=where==='inside'?to.i:to.g;if(where==='inside'&&!to.f)throw Error('그룹 안으로만 넣을 수 있습니다.');if(roots.some(l=>!!l.u!==!!to.u))throw Error('글 위·아래 순서가 다른 레이어는 옮길 수 없습니다.');const rest=L.filter(l=>!all.has(l.i));let at=rest.indexOf(to)+(where==='after'?1:0);if(where==='before'&&to.f){const children=new Set([to.i]);for(let j=rest.indexOf(to)-1;j>=0;j--){let p=rest[j];while(p?.g&&!children.has(p.g))p=by.get(p.g);if(p?.g&&children.has(p.g))at=j;else break}}
 const out=[...rest.slice(0,at),...moving.map(l=>{if(!roots.includes(l))return l;const {g,...q}=l;return parent?{...q,g:parent}:q}),...rest.slice(at)];if(!validFolders(out))throw Error('그룹 안팎의 순서를 확인하세요.');return out}

/* ---------- measures ---------- */
const cornersOf=b=>[[b[0],b[1]],[b[2],b[1]],[b[2],b[3]],[b[0],b[3]]],join4=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])],NONE=[1e9,1e9,-1e9,-1e9],around=P=>P.reduce((b,p)=>join4(b,[p[0],p[1],p[0],p[1]]),NONE);
const fullMemo=new WeakMap(),full=q=>{if(q.t==='i')return [q.x,q.y,q.x+q.w,q.y+q.h];let b=fullMemo.get(q.s);if(!b){b=q.s.map(boxOf).reduce(join4,NONE);fullMemo.set(q.s,b)}return b},frame=q=>q.c||full(q);
const boxOf=q=>isObj(q)?around(cornersOf(frame(q)).map(p=>put(q.m||ONE,p))):shape(q).bb;
/* every stroke and picture with the matrix it is seen through */
function leaves(items,m=ONE,out=[]){for(const q of items)if(q.t==='g')leaves(q.s,mul(m,q.m||ONE),out);else out.push({q,m:q.t==='i'?mul(m,q.m||ONE):m});return out}
const assets=ink=>[...new Set([...layersOf(ink).flatMap(l=>leaves(l.s)).flatMap(x=>x.q.t==='i'?[x.q.a]:x.q.sf?.asset?[x.q.sf.asset]:[]),...([ink?.paper?.background?.asset,ink?.paper?.future?.asset].filter(Boolean))])];
/* the strokes as they are seen, as plain strokes: for reading handwriting and measuring */
function plain(items){return leaves(items).filter(x=>x.q.t!=='i').map(({q,m})=>{if(same1(m))return q;const k=Math.sqrt(Math.abs(det(m)));return {...q,w:clamp(r2(q.w*k),.05,MAX_W),...(q.r?{r:[clamp(r2(q.r[0]*k),.02,MAX_W-1),clamp(r2(q.r[1]*k),.03,MAX_W)]}:{}),d:encode(decode(q).map(p=>put(m,p)))}})}
const strokes=ink=>layersOf(ink).filter(l=>!l.f&&!layerState(ink,l).h).flatMap(l=>plain(l.s));
/* ---------- finding ---------- */
const inBox=(b,p)=>p[0]>=b[0]&&p[0]<=b[2]&&p[1]>=b[1]&&p[1]<=b[3];
function touches(q,p,r,insideClosed=false){if(!isObj(q))return hits([q],p,p,r,insideClosed).length>0;const m=q.m||ONE,z=put(inv(m),p);if(!inBox(frame(q),z)&&q.t==='i')return false;if(q.c&&!inBox(q.c,z))return false;return q.t==='i'||q.s.some(x=>touches(x,z,r/Math.sqrt(Math.abs(det(m))),insideClosed))}
const topAt=(items,p,r,insideClosed=false)=>{for(let i=items.length-1;i>=0;i--)if(touches(items[i],p,r,insideClosed))return items[i];return null};
const pointsOf=q=>q.t==='i'?(b=>[...cornersOf(b),[(b[0]+b[2])/2,(b[1]+b[3])/2]].map(p=>put(q.m||ONE,p)))(frame(q)):leaves([q]).flatMap(({q:x,m})=>x.t==='i'?cornersOf(frame(x)).map(p=>put(m,p)):shape(x).pts.map(p=>put(m,p)));
/* the eraser: strokes only, also those inside groups; pictures and locked objects stay. The same list comes back if nothing was touched */
function rub(items,a,b,r){let hit=false;const out=[];for(const q of items){if(q.t==='i'||q.k){out.push(q);continue}if(q.t!=='g'){if(hits([q],a,b,r).length)hit=true;else out.push(q);continue}
  const n=inv(q.m||ONE),A=put(n,a),B=put(n,b);if(q.c&&!inBox(q.c,A)&&!inBox(q.c,B)){out.push(q);continue}const s=rub(q.s,A,B,r/Math.sqrt(Math.abs(det(q.m||ONE))));if(s===q.s)out.push(q);else{hit=true;if(s.length)out.push({...q,s})}}return hit?out:items}
/* vector opacity-aware eraser: at 100% strength it deletes touched strokes; below 100% it attenuates each touched stroke once per drag */
function rubFade(items,a,b,r,strength,seen){if(strength>=.99)return rub(items,a,b,r);let hit=false;const out=[];for(const q of items){if(q.t==='i'||q.k){out.push(q);continue}if(q.t!=='g'){if(!seen.has(q)&&hits([q],a,b,r).length){seen.add(q);hit=true;const nextO=q.sn?0:r2((q.o??1)*(1-strength)),nextFo=q.fc?r2((q.fo??1)*(1-strength)):0,keepStroke=!q.sn&&nextO>=.02,keepFill=!!q.fc&&nextFo>=.02;if(keepStroke||keepFill){const q2={...q};if(!q.sn){if(keepStroke)q2.o=nextO;else q2.sn=true}if(q.fc){if(keepFill)q2.fo=nextFo;else{delete q2.fc;delete q2.fo;delete q2.fr}}seen.add(q2);out.push(q2)}}else out.push(q);continue}
  const n=inv(q.m||ONE),A=put(n,a),B=put(n,b);if(q.c&&!inBox(q.c,A)&&!inBox(q.c,B)){out.push(q);continue}const s=rubFade(q.s,A,B,r/Math.sqrt(Math.abs(det(q.m||ONE))),strength,seen);if(s===q.s)out.push(q);else{hit=true;if(s.length)out.push({...q,s})}}return hit?out:items}
/* ---------- changing ---------- */
const moved=(q,T)=>({...q,m:tidy(mul(T,q.m||ONE))});
/* chosen strokes become one object (a picture between them keeps its place in the pile), objects stay what they are */
function lift(items,chosen){const set=new Set(chosen),out=[],now=[];let run=[],last=-1;const end=()=>{if(!run.length)return;const g={t:'g',s:run};out.splice(last,0,g);now.push(g);run=[]};
 for(const q of items){if(isObj(q)){end();out.push(q);if(set.has(q))now.push(q)}else if(set.has(q)){run.push(q);last=out.length}else out.push(q)}end();return {items:out,chosen:now}}
const swap=(items,map)=>items.map(q=>map.get(q)||q);
const deep=q=>q.t==='g'?1+Math.max(...q.s.map(deep)):0;
function group(items,chosen){const set=new Set(chosen),g={t:'g',s:items.filter(q=>set.has(q))},last=items.findLastIndex(q=>set.has(q));return {items:items.flatMap((q,i)=>i===last?[g]:set.has(q)?[]:[q]),chosen:[g]}}
const canOpen=q=>q.t==='g'&&(q.s.length>1||isObj(q.s[0]));
function openGroup(q){const o=q.o??1;if(q.c)return q.s.map(x=>({...q,s:[x]}));return q.s.map(x=>{if(!isObj(x))return same1(q.m)&&o===1?x:{t:'g',s:[x],...(same1(q.m)?{}:{m:q.m}),...(o<1?{o}:{})};const y=same1(q.m)?{...x}:moved(x,q.m);if(o<1)y.o=r2((x.o??1)*o);return y})}
/* two layers in one, looking the same: what a layer did to all of it at once is kept as a group */
function merge(low,up){const wrap=(l,must)=>l.s.length&&((l.o??1)<1||must)?[{t:'g',s:l.s,...((l.o??1)<1?{o:l.o}:{})}]:l.s,tail=low.s.slice(low.s.findLastIndex(isObj)+1),end=up.s.findIndex(isObj),head=end<0?up.s:up.s.slice(0,end),K=l=>new Set(l.map(x=>x.c)),a=K(tail),b=K(head),over=tail.length&&head.length&&(head.some(x=>x.t==='m')||new Set([...a,...b]).size>1&&[...b].some(c=>a.has(c)));
 const {o:_o,...rest}=low;return {...rest,s:[...wrap(low,false),...wrap(up,over)]}}
/* ---------- drawing of objects ---------- */
const mat=m=>'matrix('+m.map(v=>+v.toFixed(7)).join(' ')+')',pics=new Map(),store=()=>root.NBAssetStore;
function pieces(items){const out=[];let run=[];const end=()=>{for(const t of ['m','p']){const l=run.filter(s=>s.t===t);for(let i=0;i<l.length;i+=CHUNK)out.push(l.slice(i,i+CHUNK))}run=[]};for(const q of items)if(isObj(q)){end();out.push([q])}else run.push(q);end();return out}
function objNode(q,bare){const g=node('g',{...(q.m&&!bare?{transform:mat(q.m)}:{}),...((q.o??1)<1?{opacity:q.o}:{})});let to=g;if(q.c){const [x,y,X,Y]=q.c;to=node('svg',{x,y,width:X-x,height:Y-y,viewBox:[x,y,X-x,Y-y].join(' '),preserveAspectRatio:'none',overflow:'hidden'});g.append(to)}
 if(q.t==='g'){fit(to,q.s);return g}
 const href=store()?.url(q.a);to.append(href?node('image',{x:q.x,y:q.y,width:q.w,height:q.h,preserveAspectRatio:'none',href}):node('rect',{x:q.x,y:q.y,width:q.w,height:q.h,class:'ink-lost',fill:'#e8edf3',stroke:'#8a99ab','stroke-width':.3,'stroke-dasharray':'2 1'}));return g}
/* gives g the nodes of these items and keeps those that did not change */
function fit(g,items){const old=new Map([...g.children].filter(c=>c.__s).map(c=>[c.__s[0],c])),want=pieces(items).map(part=>{const k=old.get(part[0]);if(k&&k.__s.length===part.length&&k.__s.every((s,j)=>s===part[j]))return k;const e=isObj(part[0])?objNode(part[0]):node('g',{});if(!isObj(part[0]))fill(e,part);e.__s=part;return e});
 want.forEach((e,i)=>{if(g.children[i]!==e)g.insertBefore(e,g.children[i]||null)});while(g.children.length>want.length)g.lastChild.remove()}
function updateArt(box,ink,under){const old=new Map([...box.children].filter(c=>c.__id).map(c=>[c.__id,c])),want=renderLayers(ink).filter(l=>!l.h&&!!l.u===under).map(l=>{const g=old.get(l.i)||node('g',{});g.__id=l.i;if((l.o??1)<1)g.setAttribute('opacity',l.o);else g.removeAttribute('opacity');fit(g,l.s);return g});box.replaceChildren(...want)}
/* several things faded together: drawn aside first, as <g opacity> does on the screen */
function veil(ctx,o,b,draw){if((o??1)>=1){draw(ctx);return}const T=ctx.getTransform(),M=[T.a,T.b,T.c,T.d,T.e,T.f],[a0,b0,c0,d0]=around(cornersOf(b).map(p=>put(M,p))),x=Math.max(0,Math.floor(a0)-1),y=Math.max(0,Math.floor(b0)-1),w=Math.min(ctx.canvas.width,Math.ceil(c0)+1)-x,h=Math.min(ctx.canvas.height,Math.ceil(d0)+1)-y;if(!(w>0&&h>0)||!o)return;
 const cv=root.document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');c.setTransform(T.a,T.b,T.c,T.d,T.e-x,T.f-y);c.lineCap=c.lineJoin='round';c.imageSmoothingQuality='high';draw(c);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha*=o;ctx.drawImage(cv,x,y);ctx.restore();cv.width=cv.height=0}
function paintRun(ctx,list){const a=ctx.globalAlpha;for(const p of parts(list)){ctx.globalAlpha=a*p.o;if(p.fill){ctx.fillStyle=p.fill;ctx.fill(new Path2D(p.d),p.fr||'nonzero')}else{ctx.strokeStyle=p.c;ctx.lineWidth=p.w;ctx.stroke(new Path2D(p.d))}}ctx.globalAlpha=a}
function paintItems(ctx,items){let run=[];const end=()=>{if(run.length)paintRun(ctx,run);run=[]};for(const q of items){if(!isObj(q)){run.push(q);continue}end();veil(ctx,q.o,boxOf(q),c=>{c.save();if(q.m)c.transform(...q.m);if(q.c){c.beginPath();c.rect(q.c[0],q.c[1],q.c[2]-q.c[0],q.c[3]-q.c[1]);c.clip()}if(q.t==='g')paintItems(c,q.s);else{const im=pics.get(q.a);if(im){c.imageSmoothingQuality='high';c.drawImage(im,q.x,q.y,q.w,q.h)}}c.restore()})}end()}
/* the pictures must be there before paint(); returns the ones that are not */
async function ready(ink){const lost=[];if(!ink?.L)return lost;await store()?.init?.();for(const id of assets(ink))try{pics.set(id,await store().image(id))}catch{pics.delete(id);lost.push(id)}return lost}
const api={validFolders,layerState,renderLayers,mergeLayers,groupLayers,ungroupLayer,reorderLayers,keepPaper,ONE,mul,inv,put,det,isObj,BASE,LAYERS,DEEP,layersOf,compose,change,full,frame,boxOf,leaves,assets,plain,strokes,touches,topAt,rub,rubFade,moved,lift,swap,deep,group,canOpen,openGroup,merge,objNode,ready,inside,bounds,rows,join,UNIT,MAX,MAX_W,encode,decode,valid,simplify,stroke,add,without,lines,runs,contour,parts,scale,paint,layer,update,pathNode,hits,widthAt,withinRule,pathLength};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBInk=api;
})(typeof globalThis!=='undefined'?globalThis:this);
