/* PA-HANDWRITING-RECOGNITION-01 — chosen handwriting to words, on this device. Strokes are grouped into lines (NBInk.rows),
   each line is drawn 48 pixels high and read by ink-reader-worker.js; spaces come from the gaps between strokes, because the
   Korean model does not give them. English words are read again by the general model, which knows Latin script better.
   Nothing is sent anywhere. */
(function(root){
'use strict';
const I=root.NBInk||(typeof require==='function'?require('./ink-core.js'):null);
const GAP=.17,PEN=.05,FINE=2,PAD=.1,DOUBT=.7;
const latin=t=>/[A-Za-z].*[A-Za-z]/.test(t)&&!/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(t);
/* a line: its strokes as points, its height, and where the words part */
function measure(strokes,least=0){const pts=strokes.map(s=>I.decode(s)),x=pts.flat().map(q=>q[0]),y=pts.flat().map(q=>q[1]),l=Math.min(...x),r=Math.max(...x),t=Math.min(...y),b=Math.max(...y),h=Math.max(b-t,least,1),pad=PAD*h+PEN*h/2,top=(t+b-h)/2-pad,left=l-pad,wide=r-l+2*pad,gaps=[];
 const run=pts.map(q=>[Math.min(...q.map(v=>v[0])),Math.max(...q.map(v=>v[0]))]).sort((a,b)=>a[0]-b[0]);let end=run[0][1];for(const [a,z] of run){if(a-end>GAP*h)gaps.push(((a+end)/2-left)/wide);end=Math.max(end,z)}
 return {strokes,pts,h,left,top,wide,tall:h+2*pad,gaps}}
function draw(m){const k=48/m.tall,w=Math.max(8,Math.min(3200,Math.ceil(m.wide*k))),sheet=(w,h)=>{const cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d',{willReadFrequently:true});c.fillStyle='#fff';c.fillRect(0,0,w,h);return c},c=sheet(w*FINE,48*FINE);c.setTransform(w*FINE/m.wide,0,0,k*FINE,-m.left*w*FINE/m.wide,-m.top*k*FINE);c.lineWidth=PEN*m.h;c.lineCap=c.lineJoin='round';c.strokeStyle='#000';
 for(const q of m.pts){c.beginPath();c.moveTo(q[0][0],q[0][1]);for(const v of q)c.lineTo(v[0],v[1]);if(q.length===1)c.lineTo(q[0][0]+.01,q[0][1]);c.stroke()}
 const small=sheet(w,48);small.imageSmoothingQuality='high';small.drawImage(c.canvas,0,0,w,48);const d=small.getImageData(0,0,w,48).data,px=new Uint8Array(w*48);for(let i=0;i<px.length;i++)px[i]=d[i*4];return {w,px}}
/* signs with their place in the line → words, each with its span and its least certain sign */
function split(signs,gaps){const out=[];let last=0,cut=true;for(const [c,x,p] of signs){if(c===' '){continue}if(cut||gaps.some(g=>last<g&&g<=x))out.push({t:'',p:1,a:gaps.filter(g=>g<=x).pop()??0,b:gaps.find(g=>g>x)??1});cut=false;const w=out[out.length-1];w.t+=c;w.p=Math.min(w.p,p);w.b=gaps.find(g=>g>x)??1;last=x}return out}
/* neighbouring English words are read together: their model puts the spaces itself */
function english(ws){const out=[];ws.forEach((w,i)=>{if(!latin(w.t))return;const r=out[out.length-1];if(r&&r.to===i-1)r.to=i;else out.push({from:i,to:i})});return out}
const plain=signs=>{const t=signs.map(s=>s[0]).join('').replace(/\s+/g,' ').trim();return t?t.split(' ').map(t=>({t,p:Math.min(...signs.filter(s=>s[0]!==' ').map(s=>s[2]))})):[]};
/* a dot or a short stroke that stands off its line is not a line of its own */
function gather(rows){const hs=rows.map(r=>r.b-r.t).sort((a,b)=>a-b),usual=hs[hs.length>>1],out=rows.filter(r=>r.b-r.t>=.45*usual);for(const r of rows){if(out.includes(r))continue;const far=o=>Math.max(o.t-r.b,r.t-o.b,0),near=out.reduce((a,o)=>!a||far(o)<far(a)?o:a,null);if(near&&far(near)<.5*usual)near.s=near.s.concat(r.s);else{out.push(r);out.sort((a,b)=>a.t-b.t)}}return out}
/* line breaks stay; a wide space between lines is a new paragraph */
function compose(rows){const mid=rows.map(r=>(r.t+r.b)/2),step=mid.slice(1).map((v,i)=>v-mid[i]).sort((a,b)=>a-b),usual=step[(step.length-1)>>1];return rows.map((r,i)=>(i?(step.length>1&&mid[i]-mid[i-1]>1.6*usual?'\n\n':'\n'):'')+r.words.map(w=>w.t).join(' ').replace(/ +(?=[.,!?;:…]+(?: |$))/g,'')).join('')}
const flow=t=>t.replace(/([^\n]) *\n(?=[^\n])/g,'$1 ');
let worker=null,idle=0,next=1,progress=null;const waiting=new Map();
function stop(why){worker?.terminate();worker=null;for(const w of waiting.values())w.no(Error(why));waiting.clear()}
function ask(model,lines){clearTimeout(idle);if(!worker){worker=new Worker('ink-reader-worker.js',{type:'module'});worker.onmessage=({data:d})=>{if(d.want){progress?.(d.got,d.want);return}const w=waiting.get(d.id);waiting.delete(d.id);if(!waiting.size)idle=setTimeout(()=>stop('idle'),9e4);d.error?w?.no(Error(d.error)):w?.yes(d.out)};worker.onerror=e=>{e.preventDefault?.();stop(e.message||'worker')}}
 return new Promise((yes,no)=>{const id=next++;waiting.set(id,{yes,no});worker.postMessage({id,model,lines})})}
async function read(strokes,onProgress){const rows=gather(I.rows(strokes.filter(s=>s.t==='p')).map(r=>({s:r.s,t:r.top,b:r.bottom})));if(!rows.length)return {text:'',lines:0,doubt:[]};progress=onProgress||null;
 try{const hs=rows.map(r=>r.b-r.t).sort((a,b)=>a-b),least=hs[hs.length>>1]*.6,ms=rows.map(r=>measure(r.s,least)),got=await ask('ko',ms.map(draw));rows.forEach((r,i)=>r.words=split(got[i],ms[i].gaps));
  const runs=rows.flatMap((r,i)=>english(r.words).map(e=>({...e,r,m:ms[i]})));
  if(runs.length)try{const part=runs.map(e=>{const a=e.r.words[e.from].a*e.m.wide+e.m.left,b=e.r.words[e.to].b*e.m.wide+e.m.left;return e.m.strokes.filter((s,i)=>{const x=e.m.pts[i].map(q=>q[0]),c=(Math.min(...x)+Math.max(...x))/2;return c>=a&&c<=b})}),en=await ask('en',part.map(s=>draw(measure(s.length?s:strokes,least))));
   runs.map((e,i)=>({...e,w:part[i].length?plain(en[i]):[]})).reverse().forEach(e=>{if(e.w.length)e.r.words.splice(e.from,e.to-e.from+1,...e.w)})}catch{/* without the second model the first reading stands */}
  const full=rows.filter(r=>r.words.length);return {text:compose(full),lines:full.length,doubt:rows.flatMap(r=>r.words).filter(w=>w.p<DOUBT).map(w=>w.t)}}
 finally{progress=null}}
const able=()=>typeof Worker==='function'&&typeof WebAssembly==='object';
const api={read,able,flow,split,english,compose,gather,measure,_ask:ask,_draw:draw};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBInkReader=api;
})(typeof window!=='undefined'?window:globalThis);
