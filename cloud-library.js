/* NB-CLOUD-DESIGN-LIBRARY-INTEGRATION-01: cloud design supply (client).
   - Off by default: no network request until the user turns it on with an endpoint and a public (anon) key.
   - Every downloaded package goes through the same checks as a manual import (NBJdalPackage.inspect: structure, SHA-256,
     image format, approval APPROVED, rights VERIFIED) and the same all-or-nothing store (NBAssetStore.addOfficial).
   - Originals are cached in IndexedDB by the asset store, so synced designs keep working offline.
   - Version pinning: each JDAL version has its own app id (jda-…-v002), blocks keep the id they were placed with,
     and withdrawn packages are never deleted locally.
   - A service-role / secret key is refused: only the public read key may live in the app.
   Pure helpers work in Node for tests. */
(function(root){
'use strict';
const SKEY='nb-cloud-settings',FORMAT='notebinder-cloud-catalog/1',MIN_INTERVAL=30*60*1000,TIMEOUT=20000;
const S=()=>root.NBAssetStore,P=()=>root.NBJdalPackage;
const b64u=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return typeof atob==='function'?atob(s):Buffer.from(s,'base64').toString('binary')};
function keyRole(k){k=String(k||'').trim();if(/^sb_secret_/i.test(k))return 'service_role';if(/^sb_publishable_/i.test(k))return 'anon';const p=k.split('.');if(p.length!==3)return null;try{return JSON.parse(b64u(p[1])).role||null}catch{return null}}
function validateSettings(s){
 const e=[];if(!s||!s.enabled)return e;
 const url=String(s.endpoint||'').trim();let u=null;try{u=new URL(url)}catch{}
 if(!u)e.push('공급 주소가 올바르지 않습니다.');
 else if(!(u.protocol==='https:'||u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)))e.push('공급 주소는 https:// 이어야 합니다 (로컬 모의 서버만 http 허용).');
 if(u&&(u.username||u.password))e.push('주소에 계정 정보를 넣을 수 없습니다.');
 if(!['rest','supabase'].includes(s.mode||'rest'))e.push('공급 방식이 올바르지 않습니다.');
 const k=String(s.anonKey||'').trim();if(!k)e.push('공개(anon) 키가 필요합니다.');
 const r=keyRole(k);if(r==='service_role'||/service/i.test(r||''))e.push('서비스 역할(관리자) 키는 앱에 넣을 수 없습니다. 공개(anon) 키만 사용하세요.');
 return e;
}
const hex=/^[0-9a-f]{64}$/;
function validCatalog(c){return !!(c&&c.format===FORMAT&&Array.isArray(c.packages)&&c.packages.length<=5000&&c.packages.every(p=>p&&hex.test(p.sha256)&&Number.isInteger(p.size)&&p.size>0&&typeof p.url==='string'&&Array.isArray(p.assets)&&p.assets.every(a=>a&&typeof a.nb_id==='string'&&/^jda-/.test(a.nb_id)&&hex.test(a.sha256))))}
/* Supabase view rows (published_catalog) -> catalog */
function fromSupabaseRows(rows){const m=new Map();for(const r of rows||[]){if(!m.has(r.package_sha256))m.set(r.package_sha256,{sha256:r.package_sha256,size:Number(r.size_bytes),label:r.label||'',published_at:r.published_at,url:r.public_path,assets:[]});m.get(r.package_sha256).assets.push({asset_id:r.asset_id,nb_id:r.nb_id,sha256:r.sha256,name:r.name,category:r.category,collection:r.collection,version:r.version})}return {format:FORMAT,packages:[...m.values()],collections:[...new Set((rows||[]).map(r=>r.collection).filter(Boolean))].sort()}}
/* which packages to download: any asset not yet present (by app id or by original SHA-256) */
function plan(catalog,local){
 const ids=local.officialIds||new Set(),shas=local.shaSet||new Set(),applied=new Set(local.applied||[]),out={fetch:[],current:[],withdrawn:[]};
 const live=new Set(catalog.packages.map(p=>p.sha256));
 for(const p of catalog.packages){const missing=p.assets.filter(a=>!ids.has(a.nb_id)&&!shas.has(a.sha256)).length;if(missing)out.fetch.push({...p,missing});else out.current.push(p.sha256)}
 for(const s of applied)if(!live.has(s))out.withdrawn.push(s);
 return out;
}
/* ---------------- browser part ---------------- */
let db=null,running=null;
const loadSettings=()=>{try{return {enabled:false,mode:'rest',endpoint:'',anonKey:'',...JSON.parse(root.localStorage?.getItem(SKEY)||'{}')}}catch{return {enabled:false,mode:'rest',endpoint:'',anonKey:''}}};
function saveSettings(s){const e=validateSettings(s);if(e.length)throw Error(e.join(' '));root.localStorage.setItem(SKEY,JSON.stringify({enabled:!!s.enabled,mode:s.mode||'rest',endpoint:String(s.endpoint||'').trim().replace(/\/+$/,''),anonKey:String(s.anonKey||'').trim()}));return loadSettings()}
function openDB(){if(db)return Promise.resolve(db);return new Promise((res,rej)=>{const r=root.indexedDB.open('notebinder-cloud',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(db=r.result);r.onerror=()=>rej(r.error)})}
async function kv(k,v){const d=await openDB();return new Promise((res,rej)=>{const t=d.transaction('kv',v===undefined?'readonly':'readwrite'),s=t.objectStore('kv');const q=v===undefined?s.get(k):s.put(v,k);t.oncomplete=()=>res(v===undefined?q.result:v);t.onerror=t.onabort=()=>rej(t.error)})}
async function state(){return {applied:[],errors:{},withdrawn:[],lastSync:null,lastError:'',catalog:null,...(await kv('state').catch(()=>null)||{})}}
async function get(url,s,asBytes){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),TIMEOUT);try{const r=await fetch(url,{headers:{apikey:s.anonKey,...(s.mode==='supabase'?{authorization:'Bearer '+s.anonKey}:{})},signal:ctl.signal,cache:'no-store',credentials:'omit'});if(!r.ok)throw Error('공급 서버 응답 '+r.status);return asBytes?new Uint8Array(await r.arrayBuffer()):r.json()}catch(e){throw Error(e.name==='AbortError'?'공급 서버 응답 시간 초과':e.message==='Failed to fetch'?'공급 서버에 연결할 수 없습니다 (네트워크 확인)':e.message)}finally{clearTimeout(t)}}
async function fetchCatalog(s){
 if(s.mode==='supabase'){const rows=await get(s.endpoint+'/rest/v1/published_catalog?select=*',s);const c=fromSupabaseRows(rows);c.packages.forEach(p=>p.url=s.endpoint+'/storage/v1/object/public/design-public/'+p.url);return c}
 const c=await get(s.endpoint+'/catalog',s);c.packages.forEach(p=>{if(!/^https?:/.test(p.url))p.url=s.endpoint+p.url});return c;
}
const sha256=async u8=>[...new Uint8Array(await root.crypto.subtle.digest('SHA-256',u8))].map(b=>b.toString(16).padStart(2,'0')).join('');
/* one sync at a time: a second caller waits for the one already running */
function sync(opts={}){if(running)return running;running=doSync(opts).finally(()=>{running=null});return running}
async function doSync({force=false,onProgress=()=>{}}={}){
 const s=loadSettings(),st=await state();if(!s.enabled)return {skipped:'꺼짐'};
 if(!force&&st.lastSync&&Date.now()-Date.parse(st.lastSync)<MIN_INTERVAL)return {skipped:'최근 동기화함'};
const sum={added:0,packages:0,failed:[],withdrawn:[]};
 try{
  await S().init();const c=await fetchCatalog(s);if(!validCatalog(c))throw Error('공급 카탈로그 형식이 올바르지 않습니다.');
  const ix=S().existingIndex(),officialIds=new Set(S().list({source:'official',hidden:true}).map(a=>a.id));
  const pl=plan(c,{officialIds,shaSet:new Set(ix.bySha.keys()),applied:st.applied});let k=0;
  for(const p of pl.fetch){onProgress(++k/Math.max(1,pl.fetch.length),'패키지 '+k+'/'+pl.fetch.length+' 내려받는 중');
   try{const u8=await get(p.url,s,true);if(u8.length!==p.size||await sha256(u8)!==p.sha256)throw Error('내려받은 패키지의 SHA-256이 카탈로그와 다릅니다');
    const est=await S().storageEstimate();if(est&&est.quota&&est.usage+u8.length*2.2>est.quota)throw Error('브라우저 저장 공간 부족');
    const res=await P().inspect(u8,{existing:S().existingIndex(),packageName:p.label||p.sha256});
    if(!res.ok)throw Error('검사 실패: '+res.errors.slice(0,3).join(' / '));
    const ids=await S().addOfficial(res.items);sum.added+=ids.length;sum.packages++;if(!st.applied.includes(p.sha256))st.applied.push(p.sha256);delete st.errors[p.sha256]}
   catch(e){st.errors[p.sha256]=String(e.message||e).slice(0,300);sum.failed.push({sha256:p.sha256,error:st.errors[p.sha256]})}}
  for(const x of pl.current)if(!st.applied.includes(x))st.applied.push(x);
  st.withdrawn=pl.withdrawn;sum.withdrawn=pl.withdrawn;st.catalog={packages:c.packages.length,assets:c.packages.reduce((n,p)=>n+p.assets.length,0),collections:c.collections||[]};
  st.lastSync=new Date().toISOString();st.lastError=sum.failed.length?sum.failed.length+'개 패키지 실패 (다음 동기화 때 다시 시도)':'';await kv('state',st);return sum;
 }catch(e){const off=root.navigator&&root.navigator.onLine===false;st.lastError=(off?'오프라인으로 보입니다 — ':'')+String(e.message||e)+' · 저장된 디자인으로 계속 작업할 수 있습니다.';await kv('state',st).catch(()=>{});throw e}
}
/* ---------------- UI ---------------- */
function openDialog(){
 const body=openStudio('클라우드 디자인 공급','캡틴이 승인하고 권리 검증·공개 허가를 마친 디자인만 공급됩니다. 받은 디자인은 이 기기에 저장되어 오프라인에서도 쓸 수 있고, 이미 만든 작업물의 디자인은 바뀌지 않습니다.');
 const s=loadSettings(),info=el('div','cloud-info'),form=el('div','cloud-form');
 const on=el('label','cloud-toggle');const cb=el('input');cb.type='checkbox';cb.checked=s.enabled;on.append(cb,document.createTextNode(' 클라우드 공급 사용'));
 const [l1,ep]=field('공급 주소',s.endpoint,'url'),[l2,key]=field('공개(anon) 키',s.anonKey,'password'),[l3,mode]=selector('방식',[['rest','NoteBinder 공급 서버'],['supabase','Supabase']],s.mode||'rest');
 key.autocomplete='off';form.append(on,l1,l2,l3,el('p','hint','관리자(서비스 역할) 키는 넣지 마세요. 앱은 공개 읽기 키만 저장합니다.'));
 const status=el('div','import-status'),bar=el('progress');bar.max=1;bar.hidden=true;
 const draw=async()=>{const st=await state(),n=S().list({source:'official',hidden:true}).length;info.replaceChildren();
  for(const [k,v] of [['상태',loadSettings().enabled?'사용 중':'꺼짐'],['마지막 동기화',st.lastSync?new Date(st.lastSync).toLocaleString('ko-KR'):'-'],['공급 카탈로그',st.catalog?st.catalog.packages+'개 패키지 · 디자인 '+st.catalog.assets+'개':'-'],['이 기기의 공식 디자인',n+'개'],['공급 중단된 패키지',st.withdrawn.length?st.withdrawn.length+'개 (이미 받은 디자인은 그대로 유지)':'없음'],['최근 오류',st.lastError||'없음']])info.append(el('span','',k),el('span','',v))};
 const acts=el('div','studio-actions');
 acts.append(btn('설정 저장',()=>{try{saveSettings({enabled:cb.checked,endpoint:ep.value,anonKey:key.value,mode:mode.value});toast('저장했습니다.');draw()}catch(e){toast(e.message)}}),
  btn('지금 동기화',async()=>{try{saveSettings({enabled:cb.checked,endpoint:ep.value,anonKey:key.value,mode:mode.value});bar.hidden=false;status.textContent='카탈로그 확인 중';const r=await sync({force:true,onProgress:(v,t)=>{bar.value=v;status.textContent=t}});
   status.textContent=r.skipped?'건너뜀: '+r.skipped:r.offline?'오프라인입니다. 저장된 디자인으로 계속 작업할 수 있습니다.':'완료 · 새 디자인 '+r.added+'개'+(r.failed.length?' · 실패 '+r.failed.length+'개 패키지 (아무것도 반쯤 등록되지 않음)':'')}catch(e){status.textContent='동기화하지 못했습니다 — '+e.message+' · 저장된 디자인은 그대로입니다.'}bar.value=1;draw()},'primary'));
 body.append(form,acts,bar,status,info);info.className='asset-meta cloud-info';draw();
}
function attach(){const t=document.querySelector('#assetDock .dock-tools');if(t&&!t.querySelector('.cloud-open')){const b=btn('클라우드',openDialog,'cloud-open');t.insertBefore(b,t.firstChild?.nextSibling||null)}}
const cloudHeld=typeof document!=='undefined'&&document.documentElement.dataset.paCloud==='hold';
if(typeof document!=='undefined'&&!cloudHeld){
 new MutationObserver(attach).observe(document.body,{childList:true});attach();
 const auto=()=>{if(loadSettings().enabled)sync().catch(()=>{})};
 root.addEventListener('online',auto);setTimeout(auto,1500);
}
const api={FORMAT,keyRole,validateSettings,validCatalog,fromSupabaseRows,plan,loadSettings,saveSettings,sync,state,openDialog};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else if(!cloudHeld)root.NBCloudLibrary=api;
})(typeof globalThis!=='undefined'?globalThis:this);
