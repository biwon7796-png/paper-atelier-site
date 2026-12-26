/* PA-SIGNATURE-DESIGN-ASSET-IMPORT-01 Phase C: the personal design library, in its own database pa-design-library.
   - designs: one record per ID and version. Records are only ever added; nothing here overwrites a design.
   - files: pictures and reference files from ZIP packages, keyed by SHA-256. prefs: favourites (list of design IDs).
   - One save = one transaction, and duplicates or conflicts are judged inside it, so a failure, a full disk or a second
     window leaves the library as it was.
   Books, photos, design images and localStorage are never read or written here. */
(function(root){
'use strict';
const DB='pa-design-library',VER=1,ST='designs',FL='files',PF='prefs',FORMAT='pa-design-library/1';
const need=(g,f)=>root[g]||(typeof require==='function'?require(f):null);
const J=()=>need('PADesignJdp','./design-jdp.js'),I=()=>need('PADesignImporter','./design-importer.js');
const fail=(message,code)=>Object.assign(Error(message),{code});
const keyOf=e=>e.id+'@'+e.version,nameOf=e=>e.design.name.ko||e.design.name.en||e.id;
const bytesOf=async b=>new Uint8Array(await b.arrayBuffer());
const TYPE={svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'};

/* ---- pure part ---- */
/* jobs: [{rep, select}] from the importer. Throws when anything chosen may not be saved */
function merge(have,jobs,now=new Date().toISOString()){let lib=[...have];const add=[],files=new Map();
 for(const {rep,select} of jobs){const n=lib.length;lib=I().apply(lib,rep,select).library;const used=new Set(rep.designs.flatMap(x=>x.design?.assets||[]));
  for(let i=n;i<lib.length;i++){const e=lib[i],own=rep.files.filter(f=>(e.design.assets||[]).includes(f.path)||!used.has(f.path));
   lib[i]={...e,key:keyOf(e),added:now,files:own.map(f=>({path:f.path,sha256:f.sha256,bytes:f.bytes,reference:!!f.reference}))};add.push(lib[i]);for(const f of own)files.set(f.sha256,f)}}
 return {add,files:[...files.values()].map(f=>({sha256:f.sha256,blob:new Blob([f.data],{type:TYPE[f.path.split('.').pop().toLowerCase()]||'application/octet-stream'})}))}}
/* a stored record goes through the same checks as a new file; its content must still give the same hash */
async function check(e){if(!e||typeof e!=='object'||!e.design)throw Error('디자인 정보가 없습니다');const q=J().validate({format:J().FORMAT,source:e.source,rights:e.rights,designs:[e.design]});if(!q.ok)throw Error([...q.errors,...q.designs.flatMap(x=>x.errors)].join(' / '));
 const d=q.pkg.designs[0];if(d.id!==e.id||d.version!==e.version||await J().contentHash(d)!==e.hash)throw Error('내용이 기록과 다릅니다');
 const files=(Array.isArray(e.files)?e.files:[]).map(f=>{if(!f||typeof f.path!=='string'||f.path.length>240||!/^[0-9a-f]{64}$/.test(f.sha256))throw Error('자산 정보가 올바르지 않습니다');return {path:f.path,sha256:f.sha256,bytes:+f.bytes||0,reference:!!f.reference}});
 return {key:keyOf(d),id:d.id,version:d.version,hash:e.hash,kind:d.kind,status:String(e.status||''),design:d,rights:q.pkg.rights,source:q.pkg.source||{},added:typeof e.added==='string'?e.added.slice(0,30):'',files}}
async function checkFile(f,blob){if(!blob||await J().sha256(await bytesOf(blob))!==f.sha256)throw Error('자산 파일이 없거나 손상되었습니다: '+f.path);if(/\.svg$/i.test(f.path))I().checkSvg(await blob.text())}
/* for a backup: what can be proven intact, and the names of what cannot */
async function pack(dump){const blobs=new Map(dump.files.map(f=>[f.sha256,f.blob])),designs=[],files=new Map(),lost=[];
 for(const e of dump.designs)try{const r=await check(e);for(const f of r.files)await checkFile(f,blobs.get(f.sha256));designs.push(r);for(const f of r.files)files.set(f.sha256,blobs.get(f.sha256))}catch{lost.push(String(e&&(e.design?.name?.ko||e.design?.name?.en||e.id)||'이름 없음'))}
 return {json:JSON.stringify({format:FORMAT,designs,favorites:dump.favorites}),files:[...files].map(([sha256,blob])=>({sha256,blob})),count:designs.length,lost}}
/* from a backup: everything must be right, or the whole file is refused */
async function unpack(text,blobOf){let v;try{v=J().plain(JSON.parse(text))}catch{throw fail('백업의 디자인 라이브러리를 읽을 수 없습니다.','BAD_DATA')}
 if(!v||v.format!==FORMAT||!Array.isArray(v.designs))throw fail('백업의 디자인 라이브러리 형식이 올바르지 않습니다.','BAD_DATA');
 const designs=[],files=new Map(),seen=new Set();for(const e of v.designs)try{const r=await check(e);if(seen.has(r.key))throw Error('같은 디자인이 두 번 있습니다');seen.add(r.key);for(const f of r.files)if(!files.has(f.sha256)){const b=blobOf(f.sha256);await checkFile(f,b);files.set(f.sha256,new Blob([b],{type:TYPE[f.path.split('.').pop().toLowerCase()]||'application/octet-stream'}))}designs.push(r)}catch(x){throw fail('백업의 디자인이 올바르지 않습니다: '+String(e&&e.id||'?').slice(0,64)+' ('+x.message+')','BAD_DATA')}
 return {designs,files:[...files].map(([sha256,blob])=>({sha256,blob})),favorites:(Array.isArray(v.favorites)?v.favorites:[]).filter(x=>typeof x==='string'&&x.length<=64)}}
/* what a restore would do: add what is missing, keep what is here */
function compare(have,lib){const by=new Map(have.map(e=>[e.key,e.hash])),fresh=[],same=[],kept=[];for(const e of lib.designs)(!by.has(e.key)?fresh:by.get(e.key)===e.hash?same:kept).push(e);return {fresh,same,kept}}

/* ---- database ---- */
let dbp=null;
function open(){if(dbp)return dbp;dbp=new Promise((ok,no)=>{if(!root.indexedDB)return no(Error('이 브라우저에는 디자인을 저장할 수 없습니다.'));const r=root.indexedDB.open(DB,VER);
 r.onupgradeneeded=()=>{const d=r.result;if(!d.objectStoreNames.contains(ST))d.createObjectStore(ST,{keyPath:'key'});if(!d.objectStoreNames.contains(FL))d.createObjectStore(FL,{keyPath:'sha256'});if(!d.objectStoreNames.contains(PF))d.createObjectStore(PF,{keyPath:'key'})};
 r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>{d.close();dbp=null};d.onclose=()=>{dbp=null};ok(d)};r.onerror=()=>no(r.error||Error('디자인 라이브러리를 열지 못했습니다.'));r.onblocked=()=>no(Error('다른 창이 디자인 라이브러리를 쓰고 있습니다.'))});dbp.catch(()=>{dbp=null});return dbp}
/* reading must not create an empty database for someone who never used the library */
async function exists(){if(dbp)return true;if(!root.indexedDB)return false;if(!root.indexedDB.databases)return true;return (await root.indexedDB.databases()).some(d=>d.name===DB)}
/* fn(tx, done, stop): requests only, no awaiting. Any error aborts everything */
async function work(mode,fn){const d=await open();return new Promise((ok,no)=>{let out,why=null,tx;try{tx=d.transaction([ST,FL,PF],mode,mode==='readwrite'?{durability:'strict'}:undefined)}catch(e){dbp=null;return no(e)}
 const stop=e=>{why=why||e;try{tx.abort()}catch{}},guard=f=>(...a)=>{try{f(...a)}catch(e){stop(e)}};
 tx.oncomplete=()=>ok(out);tx.onabort=()=>{const e=why||tx.error;no(e&&e.name==='QuotaExceededError'?fail('저장 공간이 부족합니다. 아무것도 저장하지 않았습니다.','QUOTA'):e&&!(root.DOMException&&e instanceof root.DOMException)?e:fail('저장이 중단되었습니다. 아무것도 저장하지 않았습니다.','ABORTED'))};guard(fn)(tx,v=>{out=v},guard)})}
async function dump(){if(!await exists())return {designs:[],files:[],favorites:[]};return work('readonly',(tx,done)=>{const o={designs:[],files:[],favorites:[]};done(o);tx.objectStore(ST).getAll().onsuccess=e=>{o.designs=e.target.result};tx.objectStore(FL).getAll().onsuccess=e=>{o.files=e.target.result};tx.objectStore(PF).get('fav').onsuccess=e=>{o.favorites=e.target.result?.ids||[]}})}
async function list(){if(!await exists())return {designs:[],favorites:[]};return work('readonly',(tx,done)=>{const o={designs:[],favorites:[]};done(o);tx.objectStore(ST).getAll().onsuccess=e=>{o.designs=e.target.result};tx.objectStore(PF).get('fav').onsuccess=e=>{o.favorites=e.target.result?.ids||[]}})}
async function room(size){let est=null;try{est=await root.navigator.storage.estimate()}catch{}if(est&&est.quota&&size*1.2>est.quota-(est.usage||0))throw fail('저장 공간이 부족합니다. '+Math.max(1,Math.ceil(size/1048576))+'MB가 필요합니다. 아무것도 저장하지 않았습니다.','QUOTA')}
/* add() refuses an existing key, so even a mistake above could not replace a design */
const put=(tx,add,files,have)=>{const fresh=files.filter(f=>!have.has(f.sha256));for(const f of fresh)tx.objectStore(FL).add(f);for(const e of add)tx.objectStore(ST).add(e);return fresh.map(f=>f.sha256)};
async function save(jobs){await room(jobs.reduce((a,j)=>a+j.rep.files.reduce((s,f)=>s+f.bytes,0)+j.rep.bytes/4,0));
 return work('readwrite',(tx,done,guard)=>{tx.objectStore(FL).getAllKeys().onsuccess=guard(k=>{tx.objectStore(ST).getAll().onsuccess=guard(e=>{const m=merge(e.target.result,jobs);put(tx,m.add,m.files,new Set(k.target.result));done(m.add.map(x=>x.key))})})})}
async function favorite(id,on){return work('readwrite',(tx,done,guard)=>{const s=tx.objectStore(PF);s.get('fav').onsuccess=guard(e=>{const ids=(e.target.result?.ids||[]).filter(x=>x!==id);if(on)ids.unshift(id);s.put({key:'fav',ids});done(ids)})})}
/* one record of the same store, for data that belongs with the designs (publishing signatures). Earlier apps never read or
   write such keys. fn(old) returns the new record inside the transaction; if it throws, nothing changes */
async function pref(key){if(!await exists())return null;return work('readonly',(tx,done)=>{done(null);tx.objectStore(PF).get(key).onsuccess=e=>done(e.target.result||null)})}
async function changePref(key,fn){if(key==='fav')throw Error('favorite()');return work('readwrite',(tx,done,guard)=>{const s=tx.objectStore(PF);s.get(key).onsuccess=guard(e=>{const r=fn(e.target.result||null);s.put({...r,key});done(r)})})}
/* a restore only adds. undo removes exactly what this call added */
async function restore(lib){await room(lib.files.reduce((a,f)=>a+f.blob.size,0)+JSON.stringify(lib.designs).length);
 const r=await work('readwrite',(tx,done,guard)=>{tx.objectStore(FL).getAllKeys().onsuccess=guard(k=>{tx.objectStore(ST).getAll().onsuccess=guard(e=>{const c=compare(e.target.result,lib),want=new Set(c.fresh.flatMap(x=>x.files.map(f=>f.sha256))),files=put(tx,c.fresh,lib.files.filter(f=>want.has(f.sha256)),new Set(k.target.result)),p=tx.objectStore(PF);
  p.get('fav').onsuccess=guard(v=>{const ids=v.target.result?.ids||[],favs=lib.favorites.filter(x=>!ids.includes(x));if(favs.length)p.put({key:'fav',ids:[...ids,...favs]});done({keys:c.fresh.map(x=>x.key),files,favs,kept:c.kept.map(nameOf)})})})})});
 return {added:r.keys.length,kept:r.kept,undo:()=>work('readwrite',(tx,done,guard)=>{for(const k of r.keys)tx.objectStore(ST).delete(k);for(const k of r.files)tx.objectStore(FL).delete(k);const p=tx.objectStore(PF);p.get('fav').onsuccess=guard(v=>{const ids=v.target.result?.ids;if(ids&&r.favs.length)p.put({key:'fav',ids:ids.filter(x=>!r.favs.includes(x))})})})}}
const api={DB,FORMAT,keyOf,nameOf,merge,pack,unpack,compare,list,dump,save,favorite,pref,changePref,restore};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PADesignLibrary=api;
})(typeof globalThis!=='undefined'?globalThis:this);
