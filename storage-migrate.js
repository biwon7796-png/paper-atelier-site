/* NBStorageMigrate — PA-PROFESSIONAL-TYPESETTING-FINALIZATION-01 STEP 02.
   Moves large embedded images (data: URIs) of the design workspace (localStorage keys 'notebinder-v1' and
   'notebinder-studio-v2') into IndexedDB (NBBookAssets, keyed by SHA-256) and leaves a reference
   (block.imageRef = 'pa-asset:<sha256>') in place of block.image. Nothing else changes.
   Safety: (1) plan() only reads; (2) run() first keeps a full copy of both keys in IndexedDB backups and returns it
   for download; (3) images are stored and re-read and their SHA-256 checked before any localStorage write;
   (4) the new JSON is written, read back and compared; every reference is resolved and checked again;
   (5) on any failure the original strings are written back and verified (restore); (6) other keys (BibleNote,
   editorial documents, settings) are never read for writing or touched. Real user data is migrated only after
   separate approval; the app must be reloaded after a run. */
(function(root){'use strict';
const KEYS=['notebinder-v1','notebinder-studio-v2'];
const DATA=/^data:(image\/(png|jpeg|webp));base64,([A-Za-z0-9+/=\s]+)$/i;
const REF=/^pa-asset:[0-9a-f]{64}$/;
const MIN=200*1024;/* data URIs shorter than this stay inline */
function b64bytes(s){const bin=(root.atob?root.atob(s.replace(/\s/g,'')):Buffer.from(s,'base64').toString('binary'));const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u}
/* every image block (also inside saved projects) with a large data URI */
function findImages(obj,min=MIN){const out=[];const walk=(o,path)=>{if(Array.isArray(o)){o.forEach((v,i)=>walk(v,path+'['+i+']'));return}if(!o||typeof o!=='object')return;
  if(o.type==='image'&&typeof o.image==='string'&&o.image.length>=min&&DATA.test(o.image))out.push({path,block:o,chars:o.image.length});for(const [k,v] of Object.entries(o))if(v&&typeof v==='object')walk(v,path+'.'+k)};walk(obj,'');return out}
function refsIn(obj){const s=new Set();const walk=o=>{if(Array.isArray(o)){o.forEach(walk);return}if(!o||typeof o!=='object')return;if(typeof o.imageRef==='string'&&REF.test(o.imageRef))s.add(o.imageRef);for(const v of Object.values(o))if(v&&typeof v==='object')walk(v)};walk(obj);return [...s]}
function readKeys(storage){const raw={},json={};for(const k of KEYS){raw[k]=storage.getItem(k);json[k]=raw[k]==null?null:JSON.parse(raw[k])}return {raw,json}}
async function sha(u8){const d=await (root.crypto||require('crypto').webcrypto).subtle.digest('SHA-256',u8);return [...new Uint8Array(d)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function shaText(s){return sha(new TextEncoder().encode(s))}
/* read-only report */
function plan(storage,{min=MIN}={}){const {raw,json}=readKeys(storage);const items=[];let chars=0;for(const k of KEYS){if(!json[k])continue;for(const f of findImages(json[k],min)){items.push({key:k,path:f.path,chars:f.chars});chars+=f.chars}}
 let total=0;for(let i=0;i<storage.length;i++){const k=storage.key(i);total+=k.length+(storage.getItem(k)||'').length}
 return {items,imageChars:chars,keysChars:KEYS.reduce((a,k)=>a+(raw[k]||'').length,0),originChars:total,afterChars:total-chars+items.length*80}}
async function verifyRefs(json,A){const bad=[];for(const r of [...new Set(KEYS.flatMap(k=>json[k]?refsIn(json[k]):[]))]){const ok=await A.verify(r.slice(9));if(!ok)bad.push(r)}return bad}
async function run(storage,{min=MIN,assets=root.NBBookAssets,dryRun=false,failAt=null}={}){
 if(!assets)throw Error('이미지 저장소(NBBookAssets)가 없습니다');const log=[];const step=s=>{log.push(s);if(failAt===s)throw Error('시험용 중단: '+s)};
 const before=readKeys(storage);const beforeSha={};for(const k of KEYS)beforeSha[k]=before.raw[k]==null?null:await shaText(before.raw[k]);
 const p=plan(storage,{min});if(!p.items.length)return {ok:true,changed:0,log:['nothing-to-do'],plan:p};
 /* 1. full copy of both keys in IndexedDB backups (and returned for download) */
 let backupKey=null,backup=null;try{
 backup={format:'paper-atelier-workspace-backup/1',createdAt:new Date().toISOString(),keys:before.raw,sha256:beforeSha};
 backupKey='workspace:'+new Date().toISOString();
 await keepBackup(assets,backupKey,backup);step('backup');
 /* 2. store images, re-read and check */
 const next={};for(const k of KEYS)next[k]=before.json[k]==null?null:JSON.parse(before.raw[k]);const items=[];
 for(const k of KEYS){if(!next[k])continue;for(const f of findImages(next[k],min)){const m=DATA.exec(f.block.image);const bytes=b64bytes(m[3]);items.push({k,f,type:m[1].toLowerCase(),bytes,sha256:await sha(bytes)})}}
 if(dryRun)return {ok:true,dryRun:true,plan:p,images:items.map(x=>({key:x.k,path:x.f.path,sha256:x.sha256,bytes:x.bytes.length})),backup,log};
  await assets.putAll(items.map(x=>({sha256:x.sha256,type:x.type,bytes:x.bytes,name:'workspace-image'})),{docId:'workspace'});step('stored');
  for(const x of items)if(!(await assets.verify(x.sha256)))throw Error('저장한 이미지를 다시 읽어 확인하지 못했습니다: '+x.sha256);step('verified-images');
  /* 3. references in place of the data URI; nothing else in the block changes */
  for(const x of items){x.f.block.imageRef='pa-asset:'+x.sha256;x.f.block.imageMigrated={chars:x.f.chars,type:x.type,at:new Date().toISOString()};delete x.f.block.image}
  const out={};for(const k of KEYS)if(next[k]!=null)out[k]=JSON.stringify(next[k]);
  /* the same keys must still hold what we read (no concurrent change) */
  for(const k of KEYS)if(storage.getItem(k)!==before.raw[k])throw Error('저장소가 도중에 바뀌어 중단했습니다: '+k);
  /* 4. write smaller key first, read back and compare */
  for(const k of Object.keys(out).sort((a,b)=>out[a].length-out[b].length)){storage.setItem(k,out[k]);if(storage.getItem(k)!==out[k])throw Error('쓰기 확인 실패: '+k)}step('written');
  const check=readKeys(storage);const bad=await verifyRefs(check.json,assets);if(bad.length)throw Error('참조 확인 실패: '+bad.length);step('verified-refs');
  /* the documents are the same except image -> imageRef (structure check) */
  const strip=o=>JSON.stringify(o,(key,v)=>key==='image'||key==='imageRef'||key==='imageMigrated'?undefined:v);for(const k of KEYS)if(before.json[k]&&strip(before.json[k])!==strip(check.json[k]))throw Error('문서 구조가 달라졌습니다: '+k);step('verified-docs');
  const afterSha={};for(const k of KEYS)afterSha[k]=check.raw[k]==null?null:await shaText(check.raw[k]);
  return {ok:true,changed:items.length,images:items.map(x=>({key:x.k,path:x.f.path,sha256:x.sha256,bytes:x.bytes.length})),beforeSha,afterSha,backupKey,backup,plan:p,log}}
 catch(e){const r=restore(storage,before.raw);return {ok:false,error:String(e.message||e),restored:r.ok,log,backupKey,backup}}}
/* writes the original strings back and checks them */
function restore(storage,raw){let ok=true;for(const k of KEYS){try{if(raw[k]==null)storage.removeItem(k);else storage.setItem(k,raw[k]);if(storage.getItem(k)!==raw[k])ok=false}catch(e){ok=false}}return {ok}}
async function keepBackup(A,key,backup){const d=await A.open();await new Promise((ok,no)=>{const tx=d.transaction('backups','readwrite');tx.objectStore('backups').put({key,reason:'storage-migrate before',json:JSON.stringify(backup)});tx.oncomplete=ok;tx.onerror=()=>no(tx.error)})}
async function backups(A=root.NBBookAssets){return (await A.backups()).filter(b=>/storage-migrate/.test(b.reason||''))}
/* restore from the IndexedDB copy kept by run() */
async function rollback(storage,key,A=root.NBBookAssets){const all=await A.backups();const b=all.find(x=>x.key===key);if(!b)throw Error('백업을 찾을 수 없습니다: '+key);const bk=JSON.parse(b.json);
 for(const k of KEYS)if(bk.keys[k]!=null&&await shaText(bk.keys[k])!==bk.sha256[k])throw Error('백업 무결성 확인 실패: '+k);return restore(storage,bk.keys)}
/* image source for a design block: inline data URI or a preloaded IndexedDB reference */
function imageSrc(b){if(!b)return '';if(typeof b.image==='string'&&/^data:image\/(png|jpeg|webp);base64,/i.test(b.image))return b.image;if(typeof b.imageRef==='string'&&REF.test(b.imageRef)&&root.NBBookAssets)return root.NBBookAssets.urlSync(b.imageRef)||'';return ''}
async function preload(objs,A=root.NBBookAssets){if(!A)return 0;const refs=[...new Set(objs.filter(Boolean).flatMap(refsIn))];if(!refs.length)return 0;await A.preload({blocks:refs.map(r=>({type:'figure',src:r}))});return refs.length}
const api={KEYS,MIN,plan,run,restore,rollback,backups,findImages,refsIn,imageSrc,preload,validRef:r=>REF.test(r)};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBStorageMigrate=api;
/* app start: resolve references already in the workspace, then redraw once */
if(root.document&&!(typeof module!=='undefined'&&module.exports))root.addEventListener&&root.addEventListener('load',async()=>{try{const s=typeof studio!=='undefined'?studio:null,c=typeof state!=='undefined'?state:null;const n=await preload([c,s]);if(n&&typeof renderPaper==='function')renderPaper()}catch(e){}});
})(typeof self!=='undefined'?self:globalThis);
