/* PA-HANDWRITING-RECOGNITION-01 — reads pictures of handwritten lines on this device (ONNX Runtime Web, WebAssembly).
   Started by ink-reader.js the first time handwriting is turned into words. The files in hand/ come from this site only and
   are kept by the service worker, so later readings work offline. A file in hand/ never changes under the same name. */
import * as ort from './hand/ort.mjs';
const SIZE={'ort.wasm':14848852,'ko.onnx':14791084,'en.onnx':13401252};
const loaded={};let words=null,wasm=null,got=0,want=0;
async function bytes(name){const r=await fetch('hand/'+name);if(!r.ok)throw Error(name+' '+r.status);want+=SIZE[name];const b=new Uint8Array(SIZE[name]),q=r.body.getReader();let n=0;for(;;){const {done,value}=await q.read();if(done)break;if(n+value.length>b.length)throw Error(name+' size');b.set(value,n);n+=value.length;got+=value.length;postMessage({got,want})}if(n!==b.length)throw Error(name+' size');return b}
const once=(k,make)=>loaded[k]||(loaded[k]=make().catch(e=>{delete loaded[k];throw e}));
const engine=()=>once('engine',async()=>{const [d,w]=await Promise.all([fetch('hand/dict.txt').then(r=>{if(!r.ok)throw Error('dict '+r.status);return r.text()}),bytes('ort.wasm')]);words=d.replace(/\r/g,'').replace(/\n+$/,'').split('\n');wasm=w;ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=wasm});
const model=m=>once(m,async()=>{const [,b]=await Promise.all([engine(),bytes(m+'.onnx')]);return ort.InferenceSession.create(b,{executionProviders:['wasm']})});
/* the English model knows the same signs without the last two; the last class is the space */
const sign=(i,n)=>i===n-1?' ':words[i-1];
async function line(s,{w,px}){const x=new Float32Array(3*48*w);for(let i=0;i<48*w;i++)x[i]=x[i+48*w]=x[i+96*w]=px[i]/127.5-1;
 const t=new ort.Tensor('float32',x,[1,3,48,w]),r=await s.run({[s.inputNames[0]]:t}),o=r[s.outputNames[0]],[,T,n]=o.dims,p=o.data,out=[];let last=0;
 for(let j=0;j<T;j++){let b=0,v=-1;for(let i=0,k=j*n;i<n;i++)if(p[k+i]>v){v=p[k+i];b=i}if(b&&b!==last)out.push({c:sign(b,n),a:j,b:j,p:v});else if(b){const q=out[out.length-1];q.b=j;q.p=Math.max(q.p,v)}last=b}
 return out.map(q=>[q.c,(q.a+q.b+1)/2/T,q.p])}
let turn=Promise.resolve();
onmessage=({data:{id,model:m,lines}})=>{turn=turn.then(async()=>{try{const s=await model(m),out=[];for(const l of lines)out.push(await line(s,l));postMessage({id,out})}catch(e){postMessage({id,error:String(e&&e.message||e)})}})};
