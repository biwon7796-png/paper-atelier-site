/* PA-BOOK-PACKAGE-AUTO-TYPESETTING-01 STEP 03: publication images live in IndexedDB, not in localStorage.
   - One record per image, keyed by its SHA-256 (the same image is stored once; documents keep 'pa-asset:<sha>').
   - putAll() writes a whole set in ONE transaction after a storage estimate: either every image is stored or none.
   - preload(doc) turns 'pa-asset:' references into blob: URLs before layout, so rendering stays synchronous.
   - migrateDoc(doc) moves embedded data: images of an existing document into the store (used when localStorage is full);
     a JSON backup of the original document is written first, and the document is changed only after the images commit.
   The binder app's design-asset database (notebinder-design-assets) is not read or written here. */
(function(root){
'use strict';
const DB='pa-book-assets',VER=1,ST='images',BK='backups';
const urls=new Map(),svgs=new Map(),missing=new Set();let dbp=null;
function open(){if(dbp)return dbp;dbp=new Promise((ok,no)=>{if(!root.indexedDB)return no(new Error('이 브라우저는 IndexedDB를 지원하지 않습니다.'));const r=root.indexedDB.open(DB,VER);
 r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(ST))d.createObjectStore(ST,{keyPath:'sha256'});if(!d.objectStoreNames.contains(BK))d.createObjectStore(BK,{keyPath:'key'})};
 r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error||new Error('저장소를 열지 못했습니다.'));r.onblocked=()=>no(new Error('다른 탭이 저장소를 사용 중입니다.'))});dbp.catch(()=>{dbp=null});return dbp}
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function sha256(u8){return Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',u8)),v=>v.toString(16).padStart(2,'0')).join('')}
async function estimate(){try{const e=await root.navigator.storage.estimate();return {usage:e.usage||0,quota:e.quota||0,free:Math.max(0,(e.quota||0)-(e.usage||0))}}catch(e){return null}}
async function has(sha){const d=await open();return !!(await req(d.transaction(ST).objectStore(ST).getKey(sha)))}
/* items: [{sha256,type,bytes:Uint8Array,name}]; verifies each hash, skips images already stored, one transaction */
async function putAll(items,{docId=''}={}){const d=await open();const todo=[];let need=0;
 for(const it of items){const h=await sha256(it.bytes);if(it.sha256&&h!==it.sha256)throw Error('이미지 무결성 확인 실패: '+(it.name||it.sha256));if(await has(h))continue;todo.push({...it,sha256:h});need+=it.bytes.length}
 const est=await estimate();if(est&&est.quota&&need*1.2>est.free)throw Object.assign(Error('저장 공간이 부족합니다. 필요 '+Math.ceil(need/1048576)+'MB, 남은 공간 약 '+Math.floor(est.free/1048576)+'MB'),{code:'QUOTA_PRECHECK',need,free:est.free});
 if(!todo.length)return {stored:0,skipped:items.length,bytes:0};
 await new Promise((ok,no)=>{const tx=d.transaction(ST,'readwrite');const s=tx.objectStore(ST);for(const it of todo)s.put({sha256:it.sha256,type:it.type,blob:new Blob([it.bytes],{type:it.type}),size:it.bytes.length,name:it.name||'',docs:docId?[docId]:[],added:new Date().toISOString()});
  tx.oncomplete=()=>ok();tx.onerror=()=>no(tx.error||new Error('이미지를 저장하지 못했습니다.'));tx.onabort=()=>no(tx.error||new Error('저장이 취소되어 아무것도 저장하지 않았습니다.'))});
 return {stored:todo.length,skipped:items.length-todo.length,bytes:need}}
async function getRecord(sha){const d=await open();return req(d.transaction(ST).objectStore(ST).get(sha))}
async function bytes(sha){const r=await getRecord(sha);return r?new Uint8Array(await r.blob.arrayBuffer()):null}
async function verify(sha){const b=await bytes(sha);return !!b&&await sha256(b)===sha}
const keyOf=src=>String(src||'').startsWith('pa-asset:')?String(src).slice(9):'';
/* sanitised SVG text for inline drawing (so text in maps and diagrams uses the page fonts) */
function svgSync(src){const k=keyOf(src);return k?(svgs.get(k)||null):null}
function urlSync(src){const k=keyOf(src);return k?(urls.get(k)||''):src}
/* the photo a person put on the cover (coverSpec.override.photo) is stored and referred to like any other book photo */
const coverPhoto=doc=>{const s=doc&&doc.coverSpec;return s&&s.override&&typeof s.override.photo==='string'?s.override.photo:''};
async function preload(doc){const keys=new Set();for(const b of (doc&&doc.blocks)||[])if(b.type==='figure'){for(const x of [b.src,b.overlay,b.legend]){const k=keyOf(x);if(k)keys.add(k)}}
 {const k=keyOf(coverPhoto(doc));if(k)keys.add(k)}
 if(!keys.size)return {ok:true,missing:[]};let d;try{d=await open()}catch(e){return {ok:false,missing:[...keys],error:e.message}}const lost=[];
 for(const k of keys){if(urls.has(k))continue;const r=await req(d.transaction(ST).objectStore(ST).get(k));if(r&&r.blob){urls.set(k,URL.createObjectURL(r.blob));missing.delete(k);if(r.type==='image/svg+xml'){const t=await r.blob.text();try{const S=root.NBAssetStore;svgs.set(k,{text:S&&S.sanitizeSVG?S.sanitizeSVG(t):t})}catch(e){svgs.set(k,{error:String(e&&e.message||e)})}}}else{lost.push(k);missing.add(k)}}
 return {ok:!lost.length,missing:lost}}
async function backupDoc(doc,reason){const d=await open();const key='doc:'+(doc.id||'')+':'+new Date().toISOString();await new Promise((ok,no)=>{const tx=d.transaction(BK,'readwrite');tx.objectStore(BK).put({key,reason,json:JSON.stringify(doc)});tx.oncomplete=ok;tx.onerror=()=>no(tx.error)});return key}
function dataToBytes(src){const m=/^data:(image\/(?:png|jpeg|webp|gif|svg\+xml));base64,(.*)$/i.exec(src||'');if(!m)return null;const bin=atob(m[2]);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return {type:m[1].toLowerCase(),bytes:u}}
/* returns a NEW document whose embedded images are references; the original object is not modified */
async function migrateDoc(doc){const items=[],map=new Map();for(const b of doc.blocks||[])if(b.type==='figure'&&/^data:image\//i.test(b.src||'')){if(map.has(b.src))continue;const x=dataToBytes(b.src);if(!x)continue;const h=await sha256(x.bytes);map.set(b.src,h);items.push({sha256:h,type:x.type,bytes:x.bytes,name:b.alt||b.id})}
 const cp=coverPhoto(doc);if(/^data:image\//i.test(cp)&&!map.has(cp)){const x=dataToBytes(cp);if(x){const h=await sha256(x.bytes);map.set(cp,h);items.push({sha256:h,type:x.type,bytes:x.bytes,name:'표지 사진'})}}
 if(!items.length)return {doc,moved:0};const backup=await backupDoc(doc,'migrate-images');await putAll(items,{docId:doc.id});
 const out=JSON.parse(JSON.stringify(doc));for(const b of out.blocks)if(b.type==='figure'&&map.has(b.src))b.src='pa-asset:'+map.get(b.src);if(map.has(cp))out.coverSpec.override.photo='pa-asset:'+map.get(cp);await preload(out);return {doc:out,moved:items.length,backup}}
/* one picture into the store; returns its reference, ready to draw */
async function storeImage(src,{docId='',name=''}={}){const x=dataToBytes(src);if(!x)throw Error('사진 형식을 읽지 못했습니다.');const h=await sha256(x.bytes);await putAll([{sha256:h,type:x.type,bytes:x.bytes,name}],{docId});const ref='pa-asset:'+h;const r=await preload({blocks:[{type:'figure',src:ref}]});if(!r.ok)throw Error('사진을 저장하지 못했습니다.');return ref}
async function list(){const d=await open();return req(d.transaction(ST).objectStore(ST).getAll())}
/* PA-BACKUP-RESTORE-SAFETY-01: whole records for backup files, removal of images a failed restore added, recovery copies */
async function record(sha){return (await getRecord(sha))||null}
async function write(store,fn){const d=await open();await new Promise((ok,no)=>{const tx=d.transaction(store,'readwrite');fn(tx.objectStore(store));tx.oncomplete=()=>ok();tx.onerror=tx.onabort=()=>no(tx.error||new Error('저장하지 못했습니다.'))})}
const remove=shas=>shas.length?write(ST,s=>{for(const k of shas)s.delete(k)}):Promise.resolve();
const putBackup=rec=>write(BK,s=>s.put(rec)),deleteBackups=keys=>write(BK,s=>{for(const k of keys)s.delete(k)});
async function getBackup(key){const d=await open();return req(d.transaction(BK).objectStore(BK).get(key))}
async function backups(){const d=await open();return req(d.transaction(BK).objectStore(BK).getAll())}
const api={DB,open,putAll,has,bytes,verify,urlSync,svgSync,preload,migrateDoc,storeImage,backupDoc,estimate,list,backups,record,remove,putBackup,getBackup,deleteBackups,keyOf,missing:()=>[...missing]};
root.NBBookAssets=api;
})(typeof window!=='undefined'?window:globalThis);
