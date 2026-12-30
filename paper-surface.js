/* PA-PAPER-CANVAS-STUDIO-MERGE-01. Physical units: mm. No storage or input engine. */
(function(root){'use strict';
const C=root.NBPaperCatalog||(typeof require==='function'?require('./paper-catalog.js'):null),clone=x=>JSON.parse(JSON.stringify(x)),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const UNIT=['roughness','fiberDensity','fiberLength','toothDepth','absorption','bleed','reflectance','contrast','weaveDensity'],TEXT=x=>typeof x==='string'&&x.length<=300;
function valid(s){return !!s&&typeof s==='object'&&!Array.isArray(s)&&typeof s.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(s.id)&&typeof s.ko==='string'&&s.ko.length>0&&s.ko.length<=80&&(s.baseColor==='transparent'||/^#[0-9a-f]{6}$/i.test(s.baseColor))&&UNIT.every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=1)&&Number.isFinite(s.grainSize)&&s.grainSize>=.25&&s.grainSize<=4&&['fiberAngle','weaveAngle','angle'].every(k=>s[k]==null||Number.isFinite(s[k])&&s[k]>=-180&&s[k]<=180)&&Number.isInteger(s.seed)&&s.seed>=0&&s.seed<=2147483647&&(s.scale==null||Number.isFinite(s.scale)&&s.scale>=.25&&s.scale<=4)&&(s.transparent==null||typeof s.transparent==='boolean')&&(s.virtualTextureId==null||C.presets.some(x=>x.id===s.virtualTextureId&&x.id!=='pc_24'))&&(s.map==null||Array.isArray(s.map)&&s.map.length===256&&s.map.every(x=>Number.isInteger(x)&&x>=0&&x<=255))&&(s.asset==null||/^usr-[a-z0-9][a-z0-9-]{2,80}$/.test(s.asset))&&['source','author','rights','description'].every(k=>s[k]==null||TEXT(s[k]));}
const validState=p=>!!p&&valid(p.background)&&valid(p.future),validList=a=>Array.isArray(a)&&a.length<=100&&a.every(valid)&&new Set(a.map(x=>x.id)).size===a.length;
const preset=id=>C.presets.find(x=>x.id===id)||C.presets[9],effective=s=>s.transparent&&s.virtualTextureId?{...preset(s.virtualTextureId),scale:s.scale??1,angle:s.angle??0}:s;
const fract=x=>x-Math.floor(x),hash=(x,y,s)=>fract(Math.sin(x*127.1+y*311.7+s*.137)*43758.5453123),mix=(a,b,t)=>a+(b-a)*t;
function noise(x,y,s){const X=Math.floor(x),Y=Math.floor(y),u=fract(x),v=fract(y),f=t=>t*t*(3-2*t),h=(a,b)=>hash((a%16+16)%16,(b%16+16)%16,s);return mix(mix(h(X,Y),h(X+1,Y),f(u)),mix(h(X,Y+1),h(X+1,Y+1),f(u)),f(v));}
function sample(s,x,y){s=effective(s);const fold=v=>{v=((v%16)+16)%16;return v<=8?v:16-v};x=fold(x);y=fold(y);const sc=s.scale??1,a=(s.angle||0)*Math.PI/180,X=(x*Math.cos(a)-y*Math.sin(a))/sc,Y=(x*Math.sin(a)+y*Math.cos(a))/sc,g=s.grainSize;
 let t=noise(X/g*2,Y/g*2,s.seed)*.65+noise(X/g*8,Y/g*8,s.seed+17)*.35;
 const r=(s.weaveAngle||0)*Math.PI/180,wx=X*Math.cos(r)-Y*Math.sin(r),wy=X*Math.sin(r)+Y*Math.cos(r);t=mix(t,(Math.cos(wx*Math.PI*4/g)+Math.cos(wy*Math.PI*4/g)+2)/4,s.weaveDensity*.75);
 const f=(s.fiberAngle||0)*Math.PI/180,F=X*Math.cos(f)-Y*Math.sin(f),G=X*Math.sin(f)+Y*Math.cos(f);t=mix(t,(Math.sin(G*18/g+Math.sin(F/(1+s.fiberLength*12)))+1)/2,s.fiberDensity*.35);
 if(s.map){const mirror=v=>{v=fract(v/2)*2;return v<=1?v:2-v},u=mirror(X/8)*15,v=mirror(Y/8)*15,i=Math.floor(u),j=Math.floor(v),at=(a,b)=>s.map[Math.min(15,b)*16+Math.min(15,a)]/255;t=mix(t,mix(mix(at(i,j),at(i+1,j),u-i),mix(at(i,j+1),at(i+1,j+1),u-i),v-j),.8)}
 return clamp(.5+(t-.5)*(.2+.8*s.toothDepth),0,1);}
/* Mirror a finite sampled tile on both axes. Edges match exactly; cache is bounded. */
const cache=new Map();
function tile(s){const key=JSON.stringify(s);if(cache.has(key)){const t=cache.get(key);cache.delete(key);cache.set(key,t);return t}const cv=root.document.createElement('canvas');cv.width=cv.height=192;const c=cv.getContext('2d'),d=c.createImageData(192,192),rgb=(s.baseColor==='transparent'?'ffffff':s.baseColor.slice(1)).match(/../g).map(x=>parseInt(x,16)),e=effective(s);
 for(let y=0;y<192;y++)for(let x=0;x<192;x++){const X=(x<=95?x:191-x)/96*8,Y=(y<=95?y:191-y)/96*8,t=sample(s,X,Y),relief=t-sample(s,X+.04,Y+.04),v=(t-.5)*42*e.roughness*e.contrast+relief*85*e.contrast+(e.reflectance-.5)*2,i=(y*192+x)*4;for(let k=0;k<3;k++)d.data[i+k]=clamp(Math.round(rgb[k]+v),0,255);d.data[i+3]=255}c.putImageData(d,0,0);cache.set(key,cv);if(cache.size>32)cache.delete(cache.keys().next().value);return cv;}
function paint(ctx,s,w,h){if(!s||s.transparent||s.baseColor==='transparent')return;const t=tile(s);ctx.save();ctx.scale(16/t.width,16/t.height);ctx.fillStyle=ctx.createPattern(t,'repeat');ctx.fillRect(0,0,w*t.width/16,h*t.height/16);ctx.restore();}
let serial=0;const NS='http://www.w3.org/2000/svg',node=(t,a)=>{const e=root.document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
function layer(s,w,h){const v=node('svg',{class:'paper-material',viewBox:`0 0 ${w} ${h}`,'aria-hidden':'true'});v.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0';if(!s||s.transparent)return v;const id='pa-surface-'+(++serial),d=node('defs',{}),p=node('pattern',{id,width:16,height:16,patternUnits:'userSpaceOnUse'});p.append(node('image',{width:16,height:16,href:tile(s).toDataURL('image/png'),preserveAspectRatio:'none'}));d.append(p);v.append(d,node('rect',{width:w,height:h,fill:'url(#'+id+')'}));return v;}
function background(ink){return ink?.paper?.background||null}
function change(ink,s,mode,box){if(!valid(s)||!['background','future','all'].includes(mode))throw Error('종이 설정 또는 적용 방식이 올바르지 않습니다.');const k=ink||{v:1,box,s:[]},p=k.paper||{background:clone(preset('pc_01')),future:null},next={...k,v:k.v===4?4:3,paper:{background:clone(s),future:mode==='background'?p.future:clone(s)}};
 /* null future is intentional: background-only on an old page must leave future strokes plain. */
 if(mode==='all'){const visit=q=>q.t==='g'?{...q,s:q.s.map(visit)}:q.t==='i'?q:{...q,sf:clone(effective(s))};if(k.L)next.L=k.L.map(l=>({...l,s:l.s.map(visit)}));else next.s=k.s.map(visit)}return next;}
const validPaper=p=>!!p&&valid(p.background)&&(p.future===null||valid(p.future));
function brush(id,pid){const b=C.brushes.find(x=>x.id===id)||C.brushes[0],p=b.presets.find(x=>x.id===pid)||b.presets[0];return {id:b.id,preset:p.id,...b.defaults,...p.params};}
function validBrush(b){if(!b||typeof b!=='object'||Array.isArray(b)||!C.brushes.some(x=>x.id===b.id&&x.presets.some(p=>p.id===b.preset)))return false;const a=brush(b.id,b.preset);if(!Object.keys(a).every(k=>Object.hasOwn(b,k))||!Object.keys(b).every(k=>Object.hasOwn(a,k)))return false;
 for(const k of Object.keys(a)){if(k==='id'||k==='preset')continue;const v=b[k];if(k==='tipStyle'){if(!['round','chisel','brush'].includes(v))return false;continue}if(!Number.isFinite(v))return false;if(k==='size'&&(v<.5||v>120))return false;else if(k==='opacity'&&(v<.05||v>1))return false;else if(k==='nibAngle'&&(v<-180||v>180))return false;else if(k==='nibWidth'&&(v<1||v>100))return false;else if(k==='spacing'&&(v<.01||v>2))return false;else if(!['size','opacity','nibAngle','nibWidth','spacing'].includes(k)&&(v<0||v>1))return false}return true;}
function shiftHex(hex,d){const rgb=(hex||'#1f2937').slice(1).match(/../g).map(x=>clamp(parseInt(x,16)+d,0,255));return '#'+rgb.map(x=>x.toString(16).padStart(2,'0')).join('')}
/* Same small vector parts go to SVG and Canvas. Pressure geometry remains NBInk's. Digital material simulation. */
function parts(s,I){const b=s.b||brush(s.t==='m'?'PA-BR-09':'PA-BR-01'),mode=C.brushes.find(x=>x.id===b.id).mode,sf=s.sf||preset('pc_01'),wet=['watercolor','oriental','fountain'].includes(mode),dry=['pencil','colored_pencil','charcoal','crayon','pastel'].includes(mode),P=I.decode(s),out=[],groups=new Map();
 const add=(w,o,d,col=s.c)=>{w=Math.max(.025,Math.round(w*1000)/1000);o=clamp(Math.round(o*256)/256,.00390625,1);const key=col+':'+w+':'+o;let g=groups.get(key);if(!g){g={c:col,w,o,d:''};groups.set(key,g);out.push(g)}g.d+=d;};
 const num=x=>Math.round(x*1000)/1000,so=s.o??1,dark=mode==='oil'?shiftHex(s.c,-34):s.c,light=mode==='oil'?shiftHex(s.c,38):s.c;
 const wide=s.w>=12;
 const pointAlpha=q=>q[3]??1;
 if(wide&&(mode==='watercolor'||mode==='oil'||mode==='acrylic'||mode==='oriental'||mode==='charcoal'||mode==='pastel'||mode==='crayon')){
  /* Continuous offset ribbons avoid overlapping round-cap bubbles while preserving per-point pen pressure */
  const pts=s.cl&&P.length>=3?[...P,P[0]]:P;
  if(pts.length===1){const w=I.widthAt(s.w,pts[0][2],s.r);add(w,b.opacity*so*pointAlpha(pts[0]),`M${num(pts[0][0])} ${num(pts[0][1])}h.01`);return out}
  const total=pts.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0),step=Math.max(1.2,Math.min(s.w*.08,6),total/240),S=[];
  for(let i=0;i<pts.length-1;i++){const a=pts[i],z=pts[i+1],L=Math.hypot(z[0]-a[0],z[1]-a[1]),n=Math.max(1,Math.ceil(L/step)),dx=(z[0]-a[0])/(L||1),dy=(z[1]-a[1])/(L||1);for(let j=0;j<n;j++){const t=j/n;S.push([mix(a[0],z[0],t),mix(a[1],z[1],t),a[2]==null?null:mix(a[2],z[2]??a[2],t),-dy,dx,mix(pointAlpha(a),pointAlpha(z),t)])}if(i===pts.length-2)S.push([z[0],z[1],z[2],-dy,dx,pointAlpha(z)])}
  const hasP=S[0][2]!=null,qW=p=>{const raw=I.widthAt(s.w,p,s.r);return hasP?Math.max(.05,Math.round(raw*2)/2):raw},t0=sample(sf,S[0][0],S[0][1]),tex=clamp((b.texture??.4)*(.2+sf.roughness*.8)+(mode==='oriental'?(b.dryBrush||0)*.28:0),0,1);
  const alpha=b.opacity*so*(dry?1-tex*(1-t0)*.55:mode==='watercolor'?.44+sf.absorption*.22:wet?.65+sf.absorption*.22:.92);
  /* ribbon scales offset & width proportionally to local pressure-driven W(i), splitting cleanly only when width level changes */
  const ribbon=(offFrac,wFrac,op,col=s.c,skipFn=null,minW=0,maxW=1e9)=>{
   let d='',curW=null,curA=null,open=false;
   const flush=()=>{if(d&&curW!=null)add(curW,op*(curA??1),d,col);d='';open=false};
   for(let i=0;i<S.length;i++){
    const q=S[i],W=qW(q[2]),off=offFrac*W,ww=clamp(W*wFrac,minW,maxW),x=q[0]+q[3]*off,y=q[1]+q[4]*off,A=s.af?Math.round(q[5]*32)/32:1;
    if(skipFn&&skipFn(x,y,i/Math.max(1,S.length-1))){open=false;continue}
    if(curW!=null&&(Math.abs(ww-curW)>.25||curA!==A)){if(open)d+='L'+num(x)+' '+num(y);flush();curW=ww;curA=A;d='M'+num(x)+' '+num(y);open=true;continue}
    if(curW==null){curW=ww;curA=A;}
    d+=(open?'L':'M')+num(x)+' '+num(y);open=true;
   }
   flush();
  };
  if(mode==='watercolor'){
   const water=b.waterAmount??.72,pig=b.pigmentLoad??.62,edge=b.bleedEdge??.76;
   ribbon(0,.96,alpha*.42*(.7+pig*.3));
   for(let j=0;j<5;j++){const u=(j/4-.5)*2;ribbon(u*.32,.34,alpha*.22*(.8+sample(sf,S[0][0]+u*s.w*.3,S[0][1])*.35))}
   if(water>.2){ribbon(.46,.09,alpha*.32*edge,s.c,null,1);ribbon(-.46,.09,alpha*.32*edge,s.c,null,1)}
   return out;
  }
  if(mode==='oil'||mode==='acrylic'){
   const isOil=mode==='oil',imp=isOil?(b.impasto??.74):(b.brushMark??.65),nT=isOil?9:7;
   if(isOil&&imp>.25)ribbon(.08,.96,alpha*.32*imp,dark);
   ribbon(0,.92,alpha*(isOil?.55:.68));
   for(let j=0;j<nT;j++){const u=(j/(nT-1)-.5)*2;ribbon(u*.42,isOil?.18:.2,alpha*(.48-Math.abs(u)*.14),s.c,(x,y)=>!isOil&&tex>.65&&sample(sf,x,y)<tex*.38)}
   if(imp>.15){ribbon(.28,.07,imp*so*.34,isOil?light:s.c,null,.4,3);ribbon(-.24,.06,imp*so*.26,isOil?light:s.c,null,.4,3)}
   return out;
  }
  if(mode==='oriental'){
   const dryV=b.dryBrush??.42,moist=b.moisture??.58,dens=b.inkDensity??.82;
   if(moist>.2)ribbon(0,1+moist*.16,alpha*dens*.16*moist);
   ribbon(0,.82,alpha*dens*(.62-dryV*.35));
   for(let j=0;j<9;j++){const u=(j/8-.5)*2;ribbon(u*.44,.15,alpha*dens*(.58-Math.abs(u)*.2),s.c,(x,y,prog)=>dryV>.18&&hash(Math.floor(x*3)+j,Math.floor(y*3),sf.seed+7)<Math.abs(u)*dryV*(.4+prog*.65))}
   return out;
  }
  /* charcoal, pastel, crayon */
  if(mode==='charcoal'||mode==='pastel')ribbon(0,1.12,alpha*(mode==='pastel'?.2:.16*(b.powder??.8)));
  ribbon(0,.88,alpha*(mode==='crayon'?.46:.32));
  for(let j=0;j<9;j++){const u=(j/8-.5)*2;ribbon(u*.42,.16,alpha*(mode==='crayon'?.55:.42),s.c,(x,y)=>sample(sf,x,y)<tex*(mode==='charcoal'?.52:.42))}
  return out;
 }
 const draw=(x,y,X,Y,p,prog,alpha=1)=>{const heading=Math.atan2(Y-y,X-x),nib=mode==='calligraphy'?.22+.78*Math.abs(Math.sin(heading-(b.nibAngle||45)*Math.PI/180)):mode==='marker'&&b.tipStyle==='chisel'?.52+.48*Math.abs(Math.sin(heading-Math.PI/4)):1,w=I.widthAt(s.w,p,s.r)*nib,t0=sample(sf,x,y),tex=clamp((b.texture??.2)*(.2+sf.roughness*.8)+(mode==='oriental'?(b.dryBrush||0)*.28:0),0,1),baseAlpha=b.opacity*so*alpha*(dry?1-tex*(1-t0)*.88:mode==='watercolor'?.48+sf.absorption*.24:wet?.62+sf.absorption*.25:1-tex*(1-t0)*.18)*(.94+sf.absorption*.06)*(mode==='pencil'?1-(b.graphiteHardness||0)*.22:mode==='colored_pencil'?.78+(b.pigmentDensity||0)*.22:mode==='oriental'?.72+(b.inkDensity||0)*.28:mode==='watercolor'?.72+(b.pigmentLoad||.6)*.28:1);
  const dx=X-x,dy=Y-y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
  const tracks=mode==='charcoal'||mode==='pastel'||mode==='oil'||mode==='oriental'?5:mode==='crayon'||mode==='acrylic'?4:dry?3:1;
  if(mode==='charcoal'||mode==='pastel'){add(w*(mode==='pastel'?1.28:1.2),baseAlpha*(mode==='pastel'?.2:.15*(b.powder??.8)),`M${num(x)} ${num(y)}L${num(X)} ${num(Y)}`)}
  if(mode==='watercolor'){const water=b.waterAmount??.72;if(water<.25&&t0<tex*.55)return;add(w*(1+water*.26),baseAlpha*.24*(b.bleedEdge??.76),`M${num(x)} ${num(y)}L${num(X)} ${num(Y)}`);add(w*.78,baseAlpha*(.45+t0*.3),`M${num(x)} ${num(y)}L${num(X)} ${num(Y)}`);if(sf.bleed>.12||water>.4)add(w*(1.08+water*.18),baseAlpha*.14*water,`M${num(x+nx*w*.42)} ${num(y+ny*w*.42)}L${num(X+nx*w*.42)} ${num(Y+ny*w*.42)}M${num(x-nx*w*.42)} ${num(y-ny*w*.42)}L${num(X-nx*w*.42)} ${num(Y-ny*w*.42)}`);return}
  if(mode==='oil'&&(b.impasto||0)>.25){const imp=b.impasto||.7,sh=Math.min(w*.12,4);add(w*.94,baseAlpha*.28*imp,`M${num(x+sh)} ${num(y+sh)}L${num(X+sh)} ${num(Y+sh)}`,dark)}
  for(let j=0;j<tracks;j++){const u=tracks===1?0:(j/(tracks-1)-.5)*2,off=u*w*(mode==='oil'||mode==='oriental'?.42:.38),tj=tracks===1?t0:sample(sf,x+nx*off,y+ny*off);if((dry||mode==='acrylic'&&tex>.65)&&hash(Math.floor((x+nx*off)*13)+j,Math.floor((y+ny*off)*13),sf.seed)<tex*(1-tj)*(mode==='charcoal'?.62:.52))continue;if(mode==='oriental'&&(b.dryBrush||0)>.18&&hash(Math.floor((x+nx*off)*11)+j,Math.floor((y+ny*off)*11),sf.seed+7)<Math.abs(u)*(b.dryBrush||0)*(.45+prog*.65))continue;const ww=tracks===1?w:w*(dry?.26:.32),o=tracks===1?baseAlpha:baseAlpha*(1-Math.abs(u)*.28)*(.75+tj*.35);add(ww,o,`M${num(x+nx*off)} ${num(y+ny*off)}L${num(X+nx*off)} ${num(Y+ny*off)}`)}
  if(wet&&(sf.bleed>.15||mode==='oriental'&&(b.moisture||0)>.3))add(w*(1+sf.bleed*.12+(mode==='oriental'?(b.moisture||0)*.16:0)),baseAlpha*.14*(mode==='oriental'?(b.moisture||.5):.6),`M${num(x)} ${num(y)}L${num(X)} ${num(Y)}`);
  if(mode==='oil'||mode==='acrylic'){const relief=mode==='oil'?(b.impasto||0):(b.brushMark||0);if(relief>.15){const rw=Math.max(.12,Math.min(w*.1,3.5));add(rw,relief*so*alpha*(.18+t0*.18),`M${num(x+nx*w*.28)} ${num(y+ny*w*.28)}L${num(X+nx*w*.28)} ${num(Y+ny*w*.28)}`,mode==='oil'?light:s.c)}}
 };
 const count=s.cl&&P.length>=3?P.length:Math.max(1,P.length-1),total=P.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-P[i][0],p[1]-P[i][1]),0),step=Math.max(.55,total/1800);
 for(let i=0;i<count;i++){const a=P[i],z=P[(i+1)%P.length]||[a[0]+.001,a[1],a[2]],L=Math.hypot(z[0]-a[0],z[1]-a[1]),n=Math.max(1,Math.ceil(L/step));for(let j=0;j<n;j++){const t=j/n,u=(j+1)/n,p=a[2]==null?null:mix(a[2],z[2]??a[2],(t+u)/2);draw(mix(a[0],z[0],t),mix(a[1],z[1],t),mix(a[0],z[0],u),mix(a[1],z[1],u),p,(i+t)/count,mix(pointAlpha(a),pointAlpha(z),(t+u)/2))}}return out;}
function dimensions(w,h,dpi){if(![w,h,dpi].every(Number.isFinite)||w<20||h<20||w>420||h>594||![300,600].includes(dpi))throw Error('출력 크기는 20~420 × 20~594mm, 300/600ppi입니다.');const width=Math.round(w*dpi/25.4),height=Math.round(h*dpi/25.4);if(width*height>60000000)throw Error('출력 크기가 6천만 픽셀을 넘습니다. 300ppi나 작은 판형을 고르세요.');return {width,height,dpi};}
function pngDensity(bytes,dpi){const a=new Uint8Array(bytes),view=new DataView(a.buffer,a.byteOffset,a.byteLength);if(a.length<33||view.getUint32(0)!==0x89504e47)throw Error('PNG 형식 오류');const p=new Uint8Array(21),v=new DataView(p.buffer);v.setUint32(0,9);p.set([112,72,89,115],4);v.setUint32(8,Math.round(dpi/0.0254));v.setUint32(12,Math.round(dpi/0.0254));p[16]=1;let crc=0xffffffff;for(const b of p.slice(4,17)){crc^=b;for(let j=0;j<8;j++)crc=crc&1?0xedb88320^(crc>>>1):crc>>>1}v.setUint32(17,(crc^0xffffffff)>>>0);const chunks=[a.slice(0,33),p];for(let at=33;at<a.length;){const n=view.getUint32(at)+12;if(at+n>a.length)throw Error('PNG 청크 오류');if(String.fromCharCode(...a.slice(at+4,at+8))!=='pHYs')chunks.push(a.slice(at,at+n));at+=n}const out=new Uint8Array(chunks.reduce((n,c)=>n+c.length,0));let pos=0;for(const c of chunks){out.set(c,pos);pos+=c.length}return out;}
function validArtwork(k,I){if(!I.valid(k))return false;const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';for(const l of I.layersOf(k))for(const {q:s}of I.leaves(l.s)){if(s.t==='i')continue;let values=0,m=1;for(const c of s.d){const v=alphabet.indexOf(c);if(v<0)return false;if(v>=32){m*=32;if(m>1073741824)return false}else{values++;m=1}}if(m!==1||values<2||values%2||s.f!=null&&s.f.length!==values/2||s.af!=null&&s.af.length!==values/2)return false;const pts=I.decode(s);if(pts.some(p=>!p.slice(0,2).every(n=>Number.isFinite(n)&&Math.abs(n)<=100000)))return false;}return true;}
const api={C,clone,valid,validArtwork,validState:validPaper,validList,preset,effective,sample,tile,paint,layer,background,change,brush,validBrush,parts,dimensions,pngDensity,cacheSize:()=>cache.size};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBPaper=api;
})(typeof globalThis!=='undefined'?globalThis:this);
