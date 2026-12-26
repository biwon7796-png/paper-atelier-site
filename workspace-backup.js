/* PA-BACKUP-RESTORE-SAFETY-01 — whole-app backup (format versions 3 and 4), checked restore and recovery copies.
   Backup file: a plain ZIP (stored entries) holding the raw saved values, every book photo and every design image, with a
   manifest that lists size and SHA-256 of each file. Version 2 (JSON, binders only) is still read.
   Restore order: check the whole file → keep a recovery copy → add images → replace the saved values in one go → verify.
   Any failure puts the previous values back. No new storage key: recovery copies live in the existing 'backups' store
   of pa-book-assets. Keys are an explicit list, so access keys (nb-cloud-settings) can never slip into a backup.
   Version 4 = version 3 plus the design library. A backup without library designs is still written as version 3, so earlier
   apps can open it; with designs it is version 4, which earlier apps refuse as newer instead of dropping them unnoticed.
   Pure logic; screens are in workspace-backup-ui.js. */
(function(root){
'use strict';
const FORMAT='notebinder-studio-backup',VERSION=4,PLAIN=3,LIBRARY='design-library/';
const CURRENT='notebinder-v1',STUDIO='notebinder-studio-v2',BOOKS='nb-editorial',BOOKS_PREV='nb-editorial-backup',COVERS='nb-cover-series-presets',AGENT='nb-agent-sync';
const PREFS=Object.freeze(['nb-ux','nb-smart-prefs','pa-signature-prefs',AGENT]);
const INCLUDED=Object.freeze([CURRENT,STUDIO,BOOKS,COVERS,...PREFS]);
const EXCLUDED=Object.freeze({[BOOKS_PREV]:'책 편집기의 직전 저장본 (현재 책은 모두 들어 있음)','nb-cloud-settings':'디자인 공급 서버 주소와 접속 키','pa-install-hint-v1':'이 기기의 앱 설치 안내 표시','폴더 연결 권한':'수집 폴더와 Obsidian 보관함 연결은 기기마다 다시 선택','디자인 공급 기록':'다시 동기화하면 만들어지는 임시 기록'});
const MANIFEST='manifest.json',MANIFEST_SUM='manifest.sha256',MAX32=0xffffffff-1;
const DL=()=>root.PADesignLibrary||(typeof require==='function'?require('./design-library.js'):null);
const Z=()=>root.NBZip||(typeof require==='function'?require('./zip-reader.js'):null);
const fail=(message,code)=>Object.assign(Error(message),{code});
const enc=s=>new TextEncoder().encode(s),dec=u=>new TextDecoder('utf-8',{fatal:true}).decode(u);
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const sha256=async u8=>hex(await root.crypto.subtle.digest('SHA-256',u8));
const bytesOf=async b=>new Uint8Array(await b.arrayBuffer());
const parse=(raw,what)=>{try{return JSON.parse(raw)}catch{throw fail(what+'을(를) 읽을 수 없습니다. 파일이 손상되었습니다.','BAD_JSON')}};
const REF=/pa-asset:([0-9a-f]{64})/g;
const imageRefs=v=>[...new Set(Array.from(String(typeof v==='string'?v:JSON.stringify(v)||'').matchAll(REF),m=>m[1]))];

/* ---------------- archive ---------------- */
const u16=n=>[n&255,n>>>8&255],u32=n=>[n&255,n>>>8&255,n>>>16&255,n>>>24&255];
/* files: [{path,blob}] — one file is in memory at a time */
async function writeArchive(files,describe){
 const parts=[],central=[],listed=[];let off=0,n=0;
 const add=async(path,blob)=>{const u=await bytesOf(blob),name=enc(path),crc=Z().crc32(u),mid=[...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(u.length),...u32(u.length),...u16(name.length),...u16(0)];
  if(off+u.length+30+name.length>MAX32||n>=65534)throw fail('백업이 4GB 또는 65,534개를 넘어 한 파일로 만들 수 없습니다.','TOO_LARGE');
  parts.push(new Uint8Array([...u32(0x04034b50),...mid]),name,blob);central.push(new Uint8Array([...u32(0x02014b50),...u16(20),...mid,...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),name);
  off+=30+name.length+u.length;n++;return {path,size:u.length,sha256:await sha256(u)}};
 for(const f of files)listed.push(await add(f.path,f.blob));
 const manifest=enc(JSON.stringify({...describe,files:listed},null,1));
 await add(MANIFEST,new Blob([manifest]));await add(MANIFEST_SUM,new Blob([await sha256(manifest)]));
 const size=central.reduce((a,x)=>a+x.length,0);
 return new Blob([...parts,...central,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(n),...u16(n),...u32(size),...u32(off),...u16(0)])],{type:'application/zip'});
}
async function readArchive(blob){
 const bad=()=>fail('백업 파일이 손상되었거나 끝까지 받아지지 않았습니다.','DAMAGED');
 if(blob.size<22)throw bad();
 const tailAt=Math.max(0,blob.size-65557),tail=await bytesOf(blob.slice(tailAt)),tv=new DataView(tail.buffer);let e=tail.length-22;while(e>=0&&tv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw bad();
 const n=tv.getUint16(e+10,true),size=tv.getUint32(e+12,true),at=tv.getUint32(e+16,true);if(at+size!==tailAt+e)throw bad();
 const c=await bytesOf(blob.slice(at,at+size)),v=new DataView(c.buffer),out=new Map();let p=0;
 for(let i=0;i<n;i++){
  if(p+46>c.length||v.getUint32(p,true)!==0x02014b50)throw bad();
  const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),packed=v.getUint32(p+20,true),len=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),skip=v.getUint16(p+30,true)+v.getUint16(p+32,true),local=v.getUint32(p+42,true);
  let name;try{name=dec(c.subarray(p+46,p+46+nl))}catch{throw bad()}p+=46+nl+skip;
  if(name.endsWith('/'))continue;
  if(Z().safeName(name)||out.has(name))throw bad();
  if(method!==0||packed!==len||flags&1)throw fail('다시 압축한 백업 파일은 읽을 수 없습니다. 앱에서 내려받은 원래 파일을 고르세요.','REPACKED');
  const h=await bytesOf(blob.slice(local,local+30));if(h.length<30)throw bad();const hv=new DataView(h.buffer);if(hv.getUint32(0,true)!==0x04034b50)throw bad();
  const start=local+30+hv.getUint16(26,true)+hv.getUint16(28,true);if(start+len>at)throw bad();out.set(name,blob.slice(start,start+len))}
 return out;
}
/* every listed file must be there, nothing else may be there, and every SHA-256 must match */
async function openArchive(blob){
 const files=await readArchive(blob),m=files.get(MANIFEST),sum=files.get(MANIFEST_SUM);if(!m||!sum)throw fail('Paper Atelier 백업 파일이 아닙니다.','NOT_BACKUP');
 const mu=await bytesOf(m);if(await sha256(mu)!==(await sum.text()).trim())throw fail('백업 목록이 손상되었습니다.','DAMAGED');
 const manifest=parse(dec(mu),'백업 목록');if(manifest.format!==FORMAT||!Array.isArray(manifest.files))throw fail('Paper Atelier 백업 파일이 아닙니다.','NOT_BACKUP');
 if(!Number.isInteger(manifest.version)||manifest.version>VERSION)throw fail('더 새로운 앱에서 만든 백업입니다. 앱을 새로 고친 뒤 다시 여세요.','NEWER');
 if(manifest.files.length!==files.size-2)throw fail('백업에 빠지거나 더해진 파일이 있습니다.','DAMAGED');
 for(const f of manifest.files){const b=files.get(f.path);if(!b||b.size!==f.size||await sha256(await bytesOf(b))!==f.sha256)throw fail('백업 안의 파일이 손상되었습니다: '+f.path,'DAMAGED')}
 return {manifest,files};
}

/* ---------------- contents ---------------- */
const booksIn=raw=>{if(raw==null)return {docs:{},current:null};const s=parse(raw,'책 저장 내용');if(!s||typeof s.docs!=='object'||!s.docs||Array.isArray(s.docs))throw fail('책 저장 내용의 형식이 올바르지 않습니다.','BAD_DATA');
 for(const [k,d] of Object.entries(s.docs))if(!d||d.id!==k||!Array.isArray(d.blocks)||typeof d.format!=='string')throw fail('책 문서의 형식이 올바르지 않습니다: '+String(d&&d.title||k),'BAD_DATA');return s};
/* what the book editor may work with. damaged: the saved text is not a complete book list, so nothing may be written over it;
   docs then holds only the books that can still be read */
function readBooks(raw,open=d=>d){if(raw==null)return {docs:{},current:null};let s;try{s=JSON.parse(raw)}catch{return {docs:{},current:null,damaged:true}}
 if(s===null)return {docs:{},current:null};if(typeof s!=='object'||!s.docs||typeof s.docs!=='object'||Array.isArray(s.docs))return {docs:{},current:null,damaged:true};
 const docs={};let damaged=false;for(const [k,d] of Object.entries(s.docs))try{const x=d&&Array.isArray(d.blocks)&&d.blocks.every(b=>b&&typeof b==='object')&&open(d);if(!x)throw 0;docs[k]=x}catch{damaged=true}
 return damaged?{...s,docs,damaged}:{...s,docs}}
const booksOf=raw=>{try{return Object.values(booksIn(raw).docs)}catch{return []}};
function summarize(data){const cur=data[CURRENT]!=null?JSON.parse(data[CURRENT]):null,st=data[STUDIO]!=null?JSON.parse(data[STUDIO]):null,books=booksOf(data[BOOKS]).map(d=>({id:d.id,title:String(d.title||'(제목 없음)'),modified:d.modified||''}));
 return {books,binders:(cur?1:0)+(st?st.projects.filter(p=>!cur||p.id!==cur.projectId).length:0),products:st?st.products.length:0,templates:(st&&st.templates||[]).length+(cur&&cur.custom||[]).length,covers:data[COVERS]!=null?JSON.parse(data[COVERS]).length:0,prefs:PREFS.filter(k=>data[k]!=null).length}}
function checkData(data,V){
 if(data[CURRENT]==null||data[STUDIO]==null)throw fail('백업에 바인더 저장 내용이 없습니다.','BAD_DATA');
 if(!V.valid(parse(data[CURRENT],'바인더'))||!V.validStudio(parse(data[STUDIO],'내 서재')))throw fail('바인더 또는 내 서재의 형식이 올바르지 않습니다.','BAD_DATA');
 booksIn(data[BOOKS]);if(data[COVERS]!=null&&!Array.isArray(parse(data[COVERS],'표지 시리즈')))throw fail('표지 시리즈의 형식이 올바르지 않습니다.','BAD_DATA');
 for(const k of PREFS)if(data[k]!=null){const p=parse(data[k],'환경설정');if(!p||typeof p!=='object'||Array.isArray(p))throw fail('환경설정의 형식이 올바르지 않습니다.','BAD_DATA')}
}
/* live: {[key]: string} — values still in memory that are newer than the saved ones */
function collect(storage,live={}){const data={};for(const k of INCLUDED){let v=live[k]??storage.getItem(k);if(v!=null&&k===AGENT){try{v=JSON.stringify({enabled:JSON.parse(v).enabled!==false})}catch{v=null}}if(v!=null)data[k]=v}return data}
async function build({storage,live,books,designs,library=null,raw=null,assets,app='Paper Atelier',now=new Date()}){
 const data=collect(storage,live),warnings=[],files=[],images=[],items=[];
 /* a value that cannot be read is never counted as backed up: its raw text travels along and the user is told */
 try{booksIn(data[BOOKS])}catch{files.push({path:'raw/'+BOOKS+'.txt',blob:new Blob([data[BOOKS]])});delete data[BOOKS];warnings.push('저장된 책 목록을 읽을 수 없습니다. 원문만 넣었으며, 이 백업을 복원해도 책은 돌아오지 않습니다.')}
 const summary=summarize(data);
 for(const [k,v] of Object.entries(data))files.push({path:'data/'+k+'.json',blob:new Blob([v])});
 /* one damaged image must not stop the backup of everything else: it is left out and reported */
 let broken=0;for(const r of await books.list()){if(await sha256(await bytesOf(r.blob))!==r.sha256){broken++;continue}images.push({sha256:r.sha256,type:r.type,name:r.name||''});files.push({path:'images/'+r.sha256,blob:r.blob})}
 if(broken)warnings.push('손상된 책 사진 '+broken+'개는 넣지 못했습니다.');
 const lostDesigns=[];for(const r of await designs.records()){try{await checkDesign(r,assets)}catch{lostDesigns.push(String(r.meta&&r.meta.name||'이름 없음'));continue}const path='designs/'+r.meta.id;items.push({meta:r.meta,thumb:r.thumb||''});files.push({path,blob:r.blob})}
 if(lostDesigns.length)warnings.push('손상되거나 정보가 맞지 않는 디자인 이미지는 넣지 못했습니다: '+lostDesigns.join(', '));
 files.push({path:'data/designs.json',blob:new Blob([JSON.stringify(items)])});
 let kept=0;if(library){let all=null;try{all=await library.dump()}catch{warnings.push('디자인 라이브러리를 열지 못해 넣지 못했습니다.')}
  if(all&&all.designs.length){const k=await DL().pack(all);if(k.lost.length)warnings.push('손상된 라이브러리 디자인은 넣지 못했습니다: '+k.lost.join(', '));
   if(k.count){kept=k.count;files.push({path:LIBRARY+'library.json',blob:new Blob([k.json])},...k.files.map(f=>({path:LIBRARY+'files/'+f.sha256,blob:f.blob})))}}}
 /* the format stays as it is (an earlier app would drop unknown data silently), so the person is told */
 if(library&&library.pref){let n=0;try{n=(await library.pref('signatures'))?.items?.length||0}catch{}if(n)warnings.push('나의 출판 시그니처 '+n+'개는 이 백업에 들어 있지 않습니다. 「내 서재」의 「출판 시그니처」에서 「모두 내보내기」로 따로 저장하세요. 책에 적용한 설정은 책과 함께 들어 있습니다.')}
 if(raw){warnings.push('저장된 바인더 또는 내 서재를 읽을 수 없습니다. 원문을 함께 넣었지만 복원하면 지금 화면의 내용만 돌아옵니다.');raw.forEach((v,i)=>{if(v!=null)files.push({path:'raw/'+[CURRENT,STUDIO][i]+'.txt',blob:new Blob([v])})})}
 const have=new Set(images.map(x=>x.sha256)),lost=imageRefs(Object.values(data).join('\n')).filter(x=>!have.has(x));if(lost.length)warnings.push('문서가 쓰는 사진 '+lost.length+'개가 이 브라우저에 없어 백업하지 못했습니다.');
 const blob=await writeArchive(files,{format:FORMAT,version:kept?VERSION:PLAIN,kind:'workspace',app,createdAt:now.toISOString(),counts:{books:summary.books.length,binders:summary.binders,products:summary.products,templates:summary.templates,covers:summary.covers,prefs:summary.prefs,images:images.length,designs:items.length,...(kept?{library:kept}:{})},images,excluded:EXCLUDED,warnings});
 return {blob,summary,images:images.length,designs:items.length,library:kept,warnings};
}
async function checkDesign({meta,blob},S){if(!S.validMeta(meta)||meta.id.startsWith('lib-')||blob.size!==meta.bytes)throw fail('백업의 디자인 이미지 정보가 올바르지 않습니다.','BAD_DATA');if(meta.sha256&&await sha256(await bytesOf(blob))!==meta.sha256)throw fail('디자인 이미지가 손상되었습니다: '+meta.name,'DAMAGED');if(meta.mime==='image/svg+xml')S.sanitizeSVG(await blob.text())}
/* reads and checks everything; changes nothing */
async function inspect(blob,V){
 const head=(await bytesOf(blob.slice(0,64))).find(x=>x>32&&x<128);
 if(head===0x7b){const q=parse(await blob.text(),'백업 파일');
  if(q&&q.format===FORMAT&&q.version===2&&q.current&&q.studio){if(!V.valid(q.current)||!V.validStudio(q.studio))throw fail('백업의 바인더 또는 내 서재 형식이 올바르지 않습니다.','BAD_DATA');
   const cur={...q.current};if(!cur.projectId)cur.projectId=V.uid();const data={[CURRENT]:JSON.stringify(cur),[STUDIO]:JSON.stringify({...q.studio,active:cur.projectId})};
   return {version:2,createdAt:'',data,images:[],designs:[],library:null,warnings:['이전 형식의 백업이라 바인더와 내 서재만 들어 있습니다. 책, 표지 시리즈, 환경설정은 지금 그대로 둡니다.'],summary:summarize(data),legacy:true}}
  throw fail('플랫폼 전체 백업이 아닙니다. 바인더 파일은 「바인더 파일 불러오기」, 책은 「전문 조판 문서」의 「파일 가져오기」에서 여세요.','NOT_BACKUP')}
 const {manifest,files}=await openArchive(blob);
 if(manifest.kind!=='workspace')throw fail('책 한 권의 백업입니다. 「전문 조판 문서」의 「파일 가져오기」에서 여세요.','WRONG_KIND');
 const data={};for(const k of INCLUDED){const f=files.get('data/'+k+'.json');if(f)data[k]=dec(await bytesOf(f))}checkData(data,V);
 const cur=JSON.parse(data[CURRENT]);if(!cur.projectId){cur.projectId=V.uid();data[CURRENT]=JSON.stringify(cur)}
 const images=(manifest.images||[]).map(x=>imageItem(x,files)),S=V.assets;
 const list=files.get('data/designs.json'),designs=(list?parse(await list.text(),'디자인 이미지 목록'):[]).map(x=>{const b=x&&x.meta&&files.get('designs/'+x.meta.id);if(!b)throw fail('백업의 디자인 이미지 정보가 올바르지 않습니다.','BAD_DATA');return {meta:x.meta,thumb:typeof x.thumb==='string'&&/^data:image\//.test(x.thumb)?x.thumb:'',blob:b}});
 for(const d of designs)await checkDesign(d,S);for(const x of images)if(await sha256(await bytesOf(x.blob))!==x.sha256)throw fail('백업의 사진이 손상되었습니다.','DAMAGED');
 const lf=files.get(LIBRARY+'library.json');if(!lf&&manifest.version>PLAIN)throw fail('백업에 디자인 라이브러리가 없습니다.','BAD_DATA');
 const library=lf?await DL().unpack(await lf.text(),sha=>files.get(LIBRARY+'files/'+sha)):null;
 return {version:manifest.version,createdAt:manifest.createdAt||'',data,images,designs,library,warnings:(manifest.warnings||[]).map(String),summary:summarize(data),legacy:false};
}
const imageItem=(x,files)=>{const b=x&&/^[0-9a-f]{64}$/.test(x.sha256)&&files.get('images/'+x.sha256);if(!b||!/^image\/[a-z0-9.+-]+$/.test(x.type))throw fail('백업의 사진 정보가 올바르지 않습니다.','BAD_DATA');return {sha256:x.sha256,type:x.type,name:String(x.name||''),blob:b}};

/* ---------------- one book ---------------- */
/* a book whose photos live in the image store is saved as a ZIP with those photos; any other book stays plain JSON */
async function buildBook(doc,books){
 const refs=imageRefs(doc);if(!refs.length)return null;const files=[{path:'data/book.json',blob:new Blob([JSON.stringify(doc)])}],images=[],warnings=[];let lost=0;
 for(const sha of refs){const r=await books.record(sha);if(!r){lost++;continue}images.push({sha256:sha,type:r.type,name:r.name||''});files.push({path:'images/'+sha,blob:r.blob})}
 if(lost)warnings.push('이 책이 쓰는 사진 '+lost+'개가 이 브라우저에 없어 넣지 못했습니다.');
 return {blob:await writeArchive(files,{format:FORMAT,version:PLAIN,kind:'book',app:'Paper Atelier',createdAt:new Date().toISOString(),counts:{books:1,images:images.length},images,warnings}),images:images.length,warnings};
}
async function readBook(blob){const {manifest,files}=await openArchive(blob);if(manifest.kind!=='book')throw fail('플랫폼 전체 백업입니다. 「내 서재」의 「전체 백업 복원」에서 여세요.','WRONG_KIND');
 const f=files.get('data/book.json');if(!f)throw fail('백업에 책 내용이 없습니다.','BAD_DATA');return {json:parse(await f.text(),'책 내용'),images:(manifest.images||[]).map(x=>imageItem(x,files)),warnings:(manifest.warnings||[]).map(String)}}

/* ---------------- recovery copies (existing 'backups' store) ---------------- */
const KINDS=Object.freeze({workspace:['workspace-restore:',5],book:['book-replace:',20],binder:['binder-replace:',20],damaged:['books-damaged:',Infinity]});
async function keepCopy(books,kind,title,value,extra={}){
 const json=JSON.stringify(value),rec={key:KINDS[kind][0]+new Date().toISOString()+'-'+Math.random().toString(36).slice(2,6),reason:'before-restore',kind,title:String(title||''),at:new Date().toISOString(),sha256:await sha256(enc(json)),json,...extra};
 try{await books.putBackup(rec);const back=await books.getBackup(rec.key);if(!back||back.json!==json)throw Error('확인 실패')}catch(e){throw fail('복구용 저장본을 만들 수 없어 아무것도 바꾸지 않았습니다. ('+(e&&e.message||e)+')','NO_COPY')}
 return rec}
async function copies(books){return (await books.backups()).filter(r=>r.reason==='before-restore'&&KINDS[r.kind]).sort((a,b)=>b.at.localeCompare(a.at))}
async function readCopy(books,key){const r=await books.getBackup(key);if(!r||await sha256(enc(r.json))!==r.sha256)throw fail('복구용 저장본이 손상되었습니다.','DAMAGED');return {...r,value:JSON.parse(r.json)}}
async function prune(books,kind){const old=(await copies(books)).filter(r=>r.kind===kind).slice(KINDS[kind][1]);if(old.length)await books.deleteBackups(old.map(r=>r.key))}

/* ---------------- images ---------------- */
/* adds only what is missing; returns how to undo exactly that */
async function addImages(items,books){
 const fresh=[];for(const x of items)if(!await books.has(x.sha256))fresh.push(x);
 const need=fresh.reduce((a,x)=>a+x.blob.size,0),est=await books.estimate();if(est&&est.quota&&need*1.2>est.free)throw fail('저장 공간이 부족합니다. 사진에 '+Math.ceil(need/1048576)+'MB가 필요합니다.','QUOTA');
 const done=[],undo=()=>books.remove(done);
 try{for(const x of fresh){done.push(x.sha256);await books.putAll([{sha256:x.sha256,type:x.type,name:x.name,bytes:await bytesOf(x.blob)}])}}catch(e){await undo().catch(()=>{});throw e}
 return {added:done.length,undo}}
async function addDesigns(items,designs){
 const have=new Map((await designs.records()).map(r=>[r.meta.id,r.meta.sha256])),fresh=items.filter(x=>!have.has(x.meta.id));
 /* an official image already here (perhaps a newer edition) stays as it is */
 for(const x of items)if(!x.meta.id.startsWith('jda-')&&have.has(x.meta.id)&&have.get(x.meta.id)!==x.meta.sha256)throw fail('같은 번호의 다른 디자인 이미지가 이미 있습니다: '+x.meta.name,'CONFLICT');
 await designs.putRecords(fresh);return {added:fresh.length,undo:()=>designs.deleteRecords(fresh.map(x=>x.meta.id))}}

/* ---------------- replacing the saved values ---------------- */
const readKeys=storage=>{const o={};for(const k of [...INCLUDED,BOOKS_PREV])o[k]=storage.getItem(k);return o};
const put=(s,k,v)=>v==null?s.removeItem(k):s.setItem(k,v);
/* synchronous: no other code of this page runs in between */
function swapKeys(storage,before,next){
 const keys=Object.keys(next).filter(k=>next[k]!==before[k]);
 for(const k of Object.keys(before))if(storage.getItem(k)!==before[k])throw fail('다른 창에서 내용이 바뀌어 복원하지 않았습니다. 다른 창을 닫고 다시 하세요.','CONFLICT');
 try{
  /* the editor's one-step copy only takes room here; it is kept in the recovery copy and written again below if it fits */
  if(before[BOOKS_PREV]!=null)storage.removeItem(BOOKS_PREV);
  for(const k of keys.sort((a,b)=>(next[a]||'').length-(before[a]||'').length-(next[b]||'').length+(before[b]||'').length))put(storage,k,next[k]);
  for(const k of Object.keys(next))if(k!==BOOKS_PREV&&storage.getItem(k)!==next[k])throw Error('쓰기 확인 실패');
 }catch(e){
  let ok=true;try{for(const k of [...keys,BOOKS_PREV])storage.removeItem(k)}catch{ok=false}
  for(const k of Object.keys(before))try{if(storage.getItem(k)!==before[k])put(storage,k,before[k]);if(storage.getItem(k)!==before[k])ok=false}catch{ok=false}
  throw ok?fail('저장 공간이 부족하거나 저장이 거부되어 복원하지 못했습니다. 기존 내용은 그대로입니다.','QUOTA'):fail('복원에 실패했고 이전 상태도 모두 되돌리지 못했습니다. 이 창을 닫지 말고 「복구용 저장본」에서 되돌리세요.','UNCERTAIN')}
 const prev=next[BOOKS]!==before[BOOKS]?before[BOOKS]:before[BOOKS_PREV];if(prev!=null)try{storage.setItem(BOOKS_PREV,prev)}catch{}
}
const sumOf=async o=>sha256(enc(JSON.stringify([CURRENT,STUDIO,BOOKS].map(k=>o[k]??null))));
async function replaceAll(next,{storage,books,title,step=()=>{},before=readKeys(storage)}){
 /* unreadable books are kept on their own too: whole-app copies are thinned out, this one never is */
 if(next[BOOKS]!=null&&next[BOOKS]!==before[BOOKS]&&readBooks(before[BOOKS]).damaged)await keepCopy(books,'damaged','손상된 책 목록',before[BOOKS]);
 const copy=await keepCopy(books,'workspace',title,before,{state:'ready',next:await sumOf({...before,...next})});step('copy');return {copy,async commit(){
  await books.putBackup({...copy,state:'writing'});step('writing');
  try{swapKeys(storage,before,next)}catch(e){await books.putBackup({...copy,state:e.code==='UNCERTAIN'?'writing':'cancelled'}).catch(()=>{});throw e}
  await books.putBackup({...copy,state:'done'}).catch(()=>{});await prune(books,'workspace').catch(()=>{})}}}
function nextKeys(plan,storage){const next={};for(const k of INCLUDED)if(plan.data[k]!=null)next[k]=plan.data[k];
 if(!plan.legacy&&next[BOOKS]==null)next[BOOKS]=JSON.stringify({docs:{},current:null});
 if(next[AGENT]!=null){let old={};try{old=JSON.parse(storage.getItem(AGENT)||'{}')||{}}catch{}next[AGENT]=JSON.stringify({...old,enabled:JSON.parse(next[AGENT]).enabled!==false})}return next}
async function apply(plan,{storage,books,designs,library=null,step=()=>{}}){
 if(plan.library&&!library)throw fail('이 앱에서는 디자인 라이브러리를 복원할 수 없습니다.','NEWER');
 const before=readKeys(storage),job=await replaceAll(nextKeys(plan,storage),{storage,books,title:'전체 백업 복원 전',step,before}),undo=[];
 try{const a=await addImages(plan.images,books);undo.push(a.undo);step('images');const b=await addDesigns(plan.designs,designs);undo.push(b.undo);step('designs');
  const l=plan.library?await library.restore(plan.library):{added:0,kept:[]};if(l.undo)undo.push(l.undo);step('library');await job.commit();return {images:a.added,designs:b.added,library:l.added,kept:l.kept,copy:job.copy.key}}
 catch(e){for(const u of undo.reverse())await u().catch(()=>{});throw e}
}
async function revert(key,{storage,books}){const c=await readCopy(books,key);if(c.kind!=='workspace')throw fail('전체 저장본이 아닙니다.','WRONG_KIND');await (await replaceAll(c.value,{storage,books,title:'되돌리기 전'})).commit()}
/* a restore that was cut off while writing (browser killed, power lost): returns the copy to go back to, or null */
async function interrupted({storage,books}){for(const r of await copies(books)){if(r.kind!=='workspace'||r.state!=='writing')continue;const now=await sumOf(readKeys(storage));
  if(now===r.next||now===await sumOf(JSON.parse(r.json))){await books.putBackup({...r,state:now===r.next?'done':'cancelled'});continue}return r}return null}

const api={FORMAT,VERSION,PLAIN,CURRENT,STUDIO,BOOKS,BOOKS_PREV,COVERS,PREFS,INCLUDED,EXCLUDED,imageRefs,writeArchive,openArchive,collect,summarize,readBooks,build,inspect,buildBook,readBook,keepCopy,copies,readCopy,prune,addImages,addDesigns,swapKeys,readKeys,apply,revert,interrupted,bytesOf};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBBackup=api;
})(typeof globalThis!=='undefined'?globalThis:this);
