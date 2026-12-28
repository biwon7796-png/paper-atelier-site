/* PAPER-MERGE-WIRED */
/* NB-DESIGN-ART-DIRECTION-RESET-01: design asset registry.
   - Built-in library: approved files shipped in dist/assets/library + manifest.json (same origin, original files untouched).
   - User assets: original Blob kept unchanged in IndexedDB; only references live in the binder JSON (localStorage stays small).
   - Every asset carries a licence record and an approval status. SVG is sanitised and always rendered as an image (no scripts).
   Pure helpers work in Node for tests; storage helpers need a browser. Loaded before app.js. */
(function(root){
'use strict';
const CATEGORIES=Object.freeze([['seal','인장'],['border','테두리'],['corner','모서리 장식'],['paper','종이 텍스처'],['illustration','배경 삽화'],['ornament','문양'],['sticker','스티커·기타']].map(Object.freeze));
const LICENSES=Object.freeze([['own','직접 제작'],['commissioned','의뢰 제작 (권리 양도·이용 허락 계약)'],['purchased','구매 라이선스'],['cc0','CC0 · 퍼블릭 도메인'],['cc-by','CC BY (출처 표기 필요)'],['ai-generated','AI 생성 (도구 약관 확인)'],['free-stock','무료 사진 라이선스 (Pexels·Unsplash 등, 조건 확인)'],['unknown','확인 필요']].map(Object.freeze));
const FORMATS=Object.freeze({'image/png':'png','image/webp':'webp','image/svg+xml':'svg','image/jpeg':'jpg'});
const LIMITS=Object.freeze({raster:25*1024*1024,svg:2*1024*1024,maxSide:12000});
const has=(list,v)=>list.some(x=>x[0]===v);
const str=(v,max)=>typeof v==='string'&&v.length<=max;
const idOK=v=>typeof v==='string'&&/^(lib|usr|jda)-[a-z0-9][a-z0-9-]{2,80}$/.test(v);
/* NB-PHASE03: three sources — built-in 'lib-' (shipped manifest), official JDAL 'jda-' (imported package, IndexedDB), personal 'usr-' (IndexedDB) */
const J=()=>root.NBJdalPackage||(typeof require==='function'?require('./jdal-package.js'):null);
const sourceOf=id=>String(id).startsWith('usr-')?'user':String(id).startsWith('jda-')?'official':'builtin';
const validTags=t=>t==null||Array.isArray(t)&&t.length<=20&&t.every(x=>typeof x==='string'&&x.trim()&&x.length<=30);
function validLicense(l){return !!(l&&has(LICENSES,l.type)&&str(l.source||'',300)&&str(l.author||'',120)&&str(l.note||'',500)&&(l.type!=='cc-by'||String(l.author||'').trim())&&(l.type!=='free-stock'||String(l.source||'').trim()))}
function validMeta(m){
 return !!(m&&idOK(m.id)&&str(m.name,80)&&m.name.trim()&&has(CATEGORIES,m.category)&&str(m.collection||'',60)&&Object.hasOwn(FORMATS,m.mime)&&Number.isInteger(m.width)&&Number.isInteger(m.height)&&m.width>0&&m.height>0&&m.width<=LIMITS.maxSide&&m.height<=LIMITS.maxSide&&Number.isInteger(m.bytes)&&m.bytes>0
  &&['approved','pending'].includes(m.status)&&validLicense(m.license)&&(m.sha256==null||/^[0-9a-f]{64}$/.test(m.sha256))&&(m.file==null||/^[a-z0-9-]+\/[a-z0-9-]+\.(png|webp|svg|jpg)$/.test(m.file))&&(m.id.startsWith('lib-')?m.status==='approved'&&typeof m.file==='string':true)
  &&(m.id.startsWith('jda-')?m.status==='approved'&&m.source==='official'&&m.file==null&&!!J()?.validJdal(m.jdal):m.jdal==null)&&validTags(m.tags)&&(m.hidden==null||typeof m.hidden==='boolean')&&(m.art==null||m.id.startsWith('usr-')&&validArt(m.art)));
}
function validManifest(x){return !!(x&&x.version===1&&Array.isArray(x.assets)&&x.assets.length<=5000&&x.assets.every(a=>a.id.startsWith('lib-')&&validMeta(a))&&new Set(x.assets.map(a=>a.id)).size===x.assets.length)}
/* PA-ART-OBJECT-LAYER-STUDIO-INTEGRATION-01: a drawing kept for reuse is a personal image like any other; meta.art holds the
   strokes, layers and picture references it was made from (NBInk form), so it can be opened again. */
const K=()=>root.NBInk||(typeof require==='function'?require('./ink-core.js'):null);
const validArt=a=>!!a&&[2,3,4].includes(a.v)&&Array.isArray(a.L)&&!!K()?.valid(a);
/* block / page references stored in the binder */
const validRef=r=>!!(r&&idOK(r.id));
const validAssetBlock=b=>!!(b&&b.type==='asset'&&validRef(b.asset)&&(b.angle==null||Number.isFinite(b.angle)&&b.angle>=-180&&b.angle<=180)&&(b.opacity==null||Number.isFinite(b.opacity)&&b.opacity>=.05&&b.opacity<=1)&&(b.flipX==null||typeof b.flipX==='boolean')&&(b.flipY==null||typeof b.flipY==='boolean'));
const validPaper=p=>p==null||!!(validRef(p)&&Number.isFinite(p.opacity)&&p.opacity>=.05&&p.opacity<=1&&(p.fit==null||['cover','contain','tile'].includes(p.fit))&&['posX','posY'].every(k=>p[k]==null||Number.isFinite(p[k])&&p[k]>=0&&p[k]<=100));
/* background placement box for cover/contain with an anchor (posX/posY 0..100, default centre) */
function paperBox(iw,ih,W,H,fit='cover',posX=50,posY=50){const k=fit==='contain'?Math.min(W/iw,H/ih):Math.max(W/iw,H/ih),w=iw*k,h=ih*k;return [(W-w)*(posX??50)/100+0,(H-h)*(posY??50)/100+0,w,h]}
/* SVG safety: rendered via <img>/drawImage only, but we still refuse active or external content. */
function sanitizeSVG(text){
 const s=String(text||'');if(s.length>LIMITS.svg)throw Error('SVG 파일이 너무 큽니다 (2MB 이하).');
 if(!/<svg[\s>]/i.test(s))throw Error('SVG 문서가 아닙니다.');
 const bad=[[/<script/i,'스크립트'],[/\son[a-z]+\s*=/i,'이벤트 속성'],[/<foreignObject/i,'외부 HTML'],[/(?:href|src)\s*=\s*["']\s*(?:https?:|\/\/|javascript:|data:text\/html)/i,'외부 링크'],[/<!ENTITY/i,'엔티티 선언'],[/@import/i,'외부 스타일']];
 for(const [re,why] of bad)if(re.test(s))throw Error('안전하지 않은 SVG입니다: '+why+' 포함');
 return s;
}
function svgSize(s){const vb=/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s),w=/<svg[^>]*\swidth\s*=\s*["']([\d.]+)(?:px)?["']/i.exec(s),h=/<svg[^>]*\sheight\s*=\s*["']([\d.]+)(?:px)?["']/i.exec(s);
 const W=w?+w[1]:vb?+vb[1]:0,H=h?+h[1]:vb?+vb[2]:0;if(!(W>0&&H>0))throw Error('SVG에 viewBox 또는 width·height가 필요합니다.');const k=Math.max(1,2000/Math.max(W,H));return [Math.round(W*k),Math.round(H*k)]}
/* header sniffing (no decoding) for PNG / WebP / JPEG; used by the Node registration tool and as a cross-check */
function rasterSize(u8){
 const b=u8,be32=i=>(b[i]<<24|b[i+1]<<16|b[i+2]<<8|b[i+3])>>>0,le24=i=>b[i]|b[i+1]<<8|b[i+2]<<16;
 if(b[0]===0x89&&b[1]===0x50&&b[2]===0x4e&&b[3]===0x47)return ['image/png',be32(16),be32(20)];
 if(b[0]===0x52&&b[1]===0x49&&b[2]===0x46&&b[3]===0x46&&b[8]===0x57&&b[9]===0x45&&b[10]===0x42&&b[11]===0x50){const t=String.fromCharCode(b[12],b[13],b[14],b[15]);
  if(t==='VP8X')return ['image/webp',le24(24)+1,le24(27)+1];if(t==='VP8L')return ['image/webp',1+((b[21]|b[22]<<8)&0x3fff),1+(((b[22]>>6)|(b[23]<<2)|(b[24]<<10))&0x3fff)];if(t==='VP8 ')return ['image/webp',(b[26]|b[27]<<8)&0x3fff,(b[28]|b[29]<<8)&0x3fff]}
 if(b[0]===0xff&&b[1]===0xd8){let i=2;while(i<b.length){if(b[i]!==0xff){i++;continue}const m=b[i+1],len=b[i+2]<<8|b[i+3];if(m>=0xc0&&m<=0xc3)return ['image/jpeg',b[i+7]<<8|b[i+8],b[i+5]<<8|b[i+6]];i+=2+len}}
 return null;
}
/* effective resolution of an asset placed at w×h mm */
const dpiAt=(m,wmm,hmm)=>m.mime==='image/svg+xml'?Infinity:Math.min(m.width/(wmm/25.4),m.height/(hmm/25.4));
const slug=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'asset';
/* ---------------- browser storage ---------------- */
const lib=new Map(),user=new Map(),official=new Map(),urls=new Map(),images=new Map();let ready=null,db=null;
const listeners=new Set();const emit=()=>listeners.forEach(f=>{try{f()}catch{}});
function openDB(){return new Promise((res,rej)=>{const r=root.indexedDB.open('notebinder-design-assets',1);r.onupgradeneeded=()=>{r.result.createObjectStore('assets',{keyPath:'id'})};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error||Error('IndexedDB'))})}
const tx=(mode,fn)=>new Promise((res,rej)=>{const t=db.transaction('assets',mode),s=t.objectStore('assets');const out=fn(s);t.oncomplete=()=>res(out&&'result' in out?out.result:undefined);t.onerror=t.onabort=()=>rej(t.error||Error('저장 실패'))});
async function init(base='assets/library/'){
 if(ready)return ready;
 ready=(async()=>{
  try{const r=await fetch(base+'manifest.json',{cache:'no-cache'});if(r.ok){const m=await r.json();if(validManifest(m))for(const a of m.assets){lib.set(a.id,a);urls.set(a.id,base+a.file)}}}catch{}
  if(root.indexedDB){try{db=await openDB();const all=await tx('readonly',s=>s.getAll());for(const rec of all||[]){if(validMeta(rec.meta)&&rec.blob){(rec.meta.id.startsWith('jda-')?official:user).set(rec.meta.id,{...rec.meta,thumb:rec.thumb});urls.set(rec.meta.id,URL.createObjectURL(rec.blob))}}}catch{db=null}}
  emit();return true})();
 return ready;
}
const get=id=>lib.get(id)||official.get(id)||user.get(id)||null;
const url=id=>urls.get(id)||null;
function list({category=null,collection=null,ids=null,source=null,hidden=false}={}){return [...lib.values(),...official.values(),...user.values()].filter(a=>(hidden||!a.hidden)&&(!category||a.category===category)&&(!collection||a.collection===collection)&&(!ids||ids.includes(a.id))&&(!source||source===sourceOf(a.id)))}
const collections=()=>[...new Set(list().map(a=>a.collection).filter(Boolean))].sort();
function image(id){if(images.has(id))return images.get(id);const u=url(id);if(!u)return Promise.reject(Error('자산 없음'));const p=new Promise((res,rej)=>{const i=new Image();i.decoding='async';i.onload=()=>res(i);i.onerror=()=>rej(Error('자산을 읽지 못했습니다'));i.src=u});images.set(id,p);p.catch(()=>images.delete(id));return p}
function measure(blob){return new Promise((res,rej)=>{const u=URL.createObjectURL(blob),i=new Image();i.onload=()=>{res([i.naturalWidth,i.naturalHeight]);URL.revokeObjectURL(u)};i.onerror=()=>{URL.revokeObjectURL(u);rej(Error('이미지를 읽을 수 없습니다'))};i.src=u})}
async function thumbOf(blob,w,h){const u=URL.createObjectURL(blob);try{const i=await new Promise((res,rej)=>{const x=new Image();x.onload=()=>res(x);x.onerror=rej;x.src=u});const k=Math.min(1,320/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(i,0,0,c.width,c.height);const d=c.toDataURL('image/png');c.width=0;c.height=0;return d}finally{URL.revokeObjectURL(u)}}
async function sha256(blob){if(!root.crypto?.subtle)return undefined;const h=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')}
/* Adds one user file. info: {name,category,collection,license:{type,source,author,note},approved:boolean}. Original bytes stored unchanged. */
async function add(file,info){
 await init();if(!db)throw Error('이 브라우저에서는 자산 저장소(IndexedDB)를 쓸 수 없습니다.');
 const mime=file.type==='image/jpg'?'image/jpeg':file.type;if(!Object.hasOwn(FORMATS,mime))throw Error('PNG, WebP, SVG, JPG만 등록할 수 있습니다.');
 if(mime==='image/svg+xml'){if(file.size>LIMITS.svg)throw Error('SVG 파일이 너무 큽니다 (2MB 이하).');sanitizeSVG(await file.text())}else if(file.size>LIMITS.raster)throw Error('이미지는 25MB 이하로 등록해 주세요.');
 let [w,h]=mime==='image/svg+xml'?svgSize(await file.text()):await measure(file);if(w>LIMITS.maxSide||h>LIMITS.maxSide)throw Error('한 변이 12000px를 넘는 이미지는 등록할 수 없습니다.');
 const id='usr-'+slug(info.name)+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
 const meta={id,name:String(info.name||'').trim().slice(0,80),category:info.category,collection:String(info.collection||'').trim().slice(0,60),mime,width:w,height:h,bytes:file.size,status:info.approved?'approved':'pending',license:{type:info.license?.type||'unknown',source:String(info.license?.source||'').slice(0,300),author:String(info.license?.author||'').slice(0,120),note:String(info.license?.note||'').slice(0,500)},sha256:await sha256(file),addedAt:new Date().toISOString(),originalName:String(file.name||'').slice(0,120),...(info.art?{art:info.art}:{})};
 if(!validMeta(meta))throw Error(!validLicense(meta.license)?'라이선스 정보를 확인해 주세요 (CC BY는 저작자 필수).':'자산 정보를 확인해 주세요.');
 const thumb=await thumbOf(file,w,h);const blob=file.slice(0,file.size,mime);
 await tx('readwrite',s=>s.put({id,meta,blob,thumb}));user.set(id,{...meta,thumb});urls.set(id,URL.createObjectURL(blob));emit();return {...meta};
}
async function update(id,patch){await init();const map=user.has(id)?user:official.has(id)?official:null;if(!map||!db)throw Error('수정할 수 없는 자산입니다.');
 /* official assets: only the local 'hidden' flag may change — name, licence, approval and rights come from JDAL */
 if(map===official&&Object.keys(patch).some(k=>k!=='hidden'))throw Error('공식 디자인의 정보는 JDAL에서만 바꿀 수 있습니다.');
 const rec=await tx('readonly',s=>s.get(id));const meta={...rec.meta,...patch,id,mime:rec.meta.mime,width:rec.meta.width,height:rec.meta.height,bytes:rec.meta.bytes,sha256:rec.meta.sha256};if(!validMeta(meta))throw Error('자산 정보를 확인해 주세요.');await tx('readwrite',s=>s.put({...rec,meta}));map.set(id,{...meta,thumb:rec.thumb});emit();return meta}
async function remove(id){await init();if(!user.has(id)||!db)throw Error(official.has(id)?'공식 디자인은 삭제하지 않고 숨김으로 관리합니다.':'기본 자산은 삭제할 수 없습니다.');await tx('readwrite',s=>s.delete(id));user.delete(id);const u=urls.get(id);if(u)URL.revokeObjectURL(u);urls.delete(id);images.delete(id);emit()}
/* assets referenced by a binder (blocks + page paper) */
function refs(binder){const out=new Set();for(const p of binder?.pages||[]){if(p.ink)for(const id of K().assets(p.ink))out.add(id);if(p.paperAsset?.id)out.add(p.paperAsset.id);for(const b of p.blocks||[])if(b.type==='asset'&&b.asset?.id)out.add(b.asset.id)}for(const t of binder?.custom||[])for(const b of t.blocks||[])if(b.type==='asset'&&b.asset?.id)out.add(b.asset.id);return [...out]}
/* backup pack: user assets used by the binder, original bytes as data URLs */
async function exportPack(binder){await init();const out=[],ids=new Set(refs(binder));for(const id of ids){const a=get(id)?.art;if(a)for(const x of K().assets(a))ids.add(x)}for(const id of ids){if(!(id.startsWith('usr-')||id.startsWith('jda-'))||!db)continue;const rec=await tx('readonly',s=>s.get(id));if(!rec)continue;const data=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(rec.blob)});out.push({meta:rec.meta,data})}return out}
const validPack=p=>Array.isArray(p)&&p.length<=500&&p.every(x=>x&&validMeta(x.meta)&&(x.meta.id.startsWith('usr-')||x.meta.id.startsWith('jda-'))&&typeof x.data==='string'&&x.data.startsWith('data:'+x.meta.mime+';base64,'));
async function importPack(pack){await init();if(!validPack(pack))throw Error('백업의 디자인 자산 정보가 올바르지 않습니다.');if(!db)throw Error('자산 저장소를 쓸 수 없습니다.');let n=0;
 for(const {meta,data} of pack){const map=meta.id.startsWith('jda-')?official:user;if(map.has(meta.id))continue;const blob=await (await fetch(data)).blob();if(meta.sha256&&await sha256(blob)!==meta.sha256)throw Error('백업의 디자인 자산이 손상되었습니다: '+meta.name);if(meta.mime==='image/svg+xml')sanitizeSVG(await blob.text());const thumb=await thumbOf(blob,meta.width,meta.height);await tx('readwrite',s=>s.put({id:meta.id,meta,blob,thumb}));map.set(meta.id,{...meta,thumb});urls.set(meta.id,URL.createObjectURL(blob));n++}emit();return n}
/* official JDAL import: thumbnails first, then ONE IndexedDB transaction for all records (all or nothing) */
async function addOfficial(plan,onProgress=()=>{}){
 await init();if(!db)throw Error('이 브라우저에서는 자산 저장소(IndexedDB)를 쓸 수 없습니다.');
 const todo=plan.filter(x=>x.action==='add'),recs=[];let i=0;
 for(const x of todo){if(!validMeta(x.meta)||!x.meta.id.startsWith('jda-'))throw Error('가져올 자산 정보가 올바르지 않습니다: '+(x.meta&&x.meta.name));if(official.has(x.meta.id))continue;const blob=new Blob([x.bytes],{type:x.meta.mime});
  recs.push({id:x.meta.id,meta:x.meta,blob,thumb:await thumbOf(blob,x.meta.width,x.meta.height)});onProgress(++i/Math.max(1,todo.length),'미리보기 만들기 '+i+'/'+todo.length)}
 await new Promise((res,rej)=>{const t=db.transaction('assets','readwrite'),s=t.objectStore('assets');for(const r of recs)s.add(r);t.oncomplete=res;t.onerror=t.onabort=()=>rej(t.error||Error('저장 실패 — 아무것도 등록하지 않았습니다.'))});
 for(const r of recs){official.set(r.id,{...r.meta,thumb:r.thumb});urls.set(r.id,URL.createObjectURL(r.blob))}emit();return recs.map(r=>r.id);
}
function existingIndex(){const bySha=new Map(),byJdal=new Map();for(const a of [...lib.values(),...official.values(),...user.values()]){if(a.sha256)bySha.set(a.sha256,a.id);if(a.jdal)byJdal.set(a.jdal.assetId,a.sha256)}return {bySha,byJdal}}
async function originalBytes(id){await init();if(!db)return null;const rec=await tx('readonly',s=>s.get(id));return rec?{meta:rec.meta,bytes:new Uint8Array(await rec.blob.arrayBuffer())}:null}
/* PA-BACKUP-RESTORE-SAFETY-01: every stored image (personal and official) for the whole-app backup; one transaction to add or remove */
async function records(){await init();if(!db){if(root.indexedDB)throw Error('디자인 이미지 저장소를 열지 못했습니다.');return []}return ((await tx('readonly',s=>s.getAll()))||[]).filter(r=>r&&r.meta&&r.blob)}
async function putRecords(items){await init();if(!items.length)return;if(!db)throw Error('자산 저장소를 쓸 수 없습니다.');
 const recs=[];for(const x of items){if(!validMeta(x.meta)||x.meta.id.startsWith('lib-'))throw Error('디자인 이미지 정보가 올바르지 않습니다.');recs.push({id:x.meta.id,meta:x.meta,blob:new Blob([await x.blob.arrayBuffer()],{type:x.meta.mime}),thumb:x.thumb||''})}
 await tx('readwrite',s=>{for(const r of recs)s.add(r)});for(const r of recs){(r.id.startsWith('jda-')?official:user).set(r.id,{...r.meta,thumb:r.thumb});urls.set(r.id,URL.createObjectURL(r.blob))}emit()}
async function deleteRecords(ids){await init();if(!ids.length||!db)return;await tx('readwrite',s=>{for(const id of ids)s.delete(id)});for(const id of ids){user.delete(id);official.delete(id);const u=urls.get(id);if(u)URL.revokeObjectURL(u);urls.delete(id);images.delete(id)}emit()}
async function storageEstimate(){try{const e=await root.navigator?.storage?.estimate?.();return e?{usage:e.usage||0,quota:e.quota||0}:null}catch{return null}}
const api={sourceOf,paperBox,addOfficial,existingIndex,originalBytes,storageEstimate,CATEGORIES,LICENSES,FORMATS,LIMITS,validLicense,validMeta,validManifest,validRef,validAssetBlock,validPaper,sanitizeSVG,svgSize,rasterSize,dpiAt,slug,init,get,url,list,collections,image,add,update,remove,refs,records,putRecords,deleteRecords,exportPack,validPack,importPack,onChange:f=>{listeners.add(f);return()=>listeners.delete(f)}};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBAssetStore=api;
})(typeof globalThis!=='undefined'?globalThis:this);
