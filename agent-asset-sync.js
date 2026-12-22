/* NB-AGENT-ASSET-AUTO-INTAKE-01 — Paper Atelier side of the agent asset intake.
   The JDAL tool (12_TOOLS/jdal_agent_intake.py) turns files saved in 01_INBOX/AGENT/INBOX into checked personal assets
   in 01_INBOX/AGENT/PROCESSED (+ personal-library.json). Here the user connects that PROCESSED folder once (browser
   folder permission, File System Access API); afterwards every load syncs new assets automatically while the browser
   keeps the permission, and "지금 동기화" asks again when it does not. Nothing is uploaded; browser security is not bypassed.
   Assets are added through the existing personal-asset path (NBAssetStore.add: format/SVG/size checks) as 'pending'
   personal assets — never as official JDAL designs, never as approved or rights-cleared. */
(function(root){
'use strict';
const KEY='nb-agent-sync',DB='nb-agent-sync',LIC=new Set(['own','commissioned','purchased','cc0','cc-by','ai-generated','unknown']);
const pref=()=>{try{return {enabled:true,...JSON.parse(localStorage.getItem(KEY)||'{}')}}catch{return {enabled:true}}};
const setPref=p=>{try{localStorage.setItem(KEY,JSON.stringify({...pref(),...p}))}catch{}};
const supported=()=>typeof root.showDirectoryPicker==='function';
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function saveHandle(h){const d=await idb();await new Promise((res,rej)=>{const t=d.transaction('h','readwrite');t.objectStore('h').put(h,'processed');t.oncomplete=res;t.onerror=()=>rej(t.error)});d.close()}
async function loadHandle(){try{const d=await idb();const h=await new Promise(res=>{const r=d.transaction('h').objectStore('h').get('processed');r.onsuccess=()=>res(r.result||null);r.onerror=()=>res(null)});d.close();return h}catch{return null}}
async function hex(buf){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',buf))].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function fileAt(dir,rel){const parts=String(rel).split('/');if(parts.some(p=>!p||p==='..'||p==='.'))throw Error('잘못된 경로');let d=dir;for(const p of parts.slice(0,-1))d=await d.getDirectoryHandle(p);return (await d.getFileHandle(parts.at(-1))).getFile()}
/* the user may pick AGENT or AGENT/PROCESSED: find personal-library.json */
async function libraryDir(h){for(const cand of [h,'PROCESSED']){try{const d=typeof cand==='string'?await h.getDirectoryHandle(cand):cand;await d.getFileHandle('personal-library.json');return d}catch{}}throw Error('선택한 폴더에 personal-library.json 이 없습니다. JDAL의 01_INBOX\\AGENT\\PROCESSED 폴더를 고르세요.')}
/* core sync: idempotent (SHA-256), one asset failing never stops the others */
async function syncFrom(handle,{store=root.NBAssetStore,templates=root.NBMyTemplatesUI}={}){
 const dir=await libraryDir(handle);const lib=JSON.parse(await (await (await dir.getFileHandle('personal-library.json')).getFile()).text());
 if(!lib||lib.format!=='jdal-personal-library'||!Array.isArray(lib.assets))throw Error('수집 목록 형식이 올바르지 않습니다.');
 await store.init();const have=store.existingIndex().bySha;const out={added:[],skipped:0,failed:[],templates:0,review:0,total:lib.assets.length};
 for(const a of lib.assets){if(have.has(a.sha256)){out.skipped++;continue}
  try{const f=await fileAt(dir,a.file);const buf=await f.arrayBuffer();if(await hex(buf)!==a.sha256)throw Error('SHA-256 불일치');
   const file=new File([buf],a.original_name||a.file.split('/').pop(),{type:a.mime});
   const meta=await store.add(file,{name:a.name||'자동 수집 자산',category:a.notebinder_category||'sticker',collection:(a.collections&&a.collections[0])||'자동 수집',
    license:{type:LIC.has(a.license_type)?a.license_type:'unknown',source:String(a.source||'에이전트 자동 수집').slice(0,300),author:String(a.creator||'').slice(0,120),note:'자동 수집 · 개인 자산 · 공식 승인·권리 확인 아님'},approved:false});
   const tags=[...new Set([...(a.tags||[]),...(a.review?['검토 필요']:[]),'자동 수집'])].filter(t=>typeof t==='string'&&t.trim()).map(t=>t.slice(0,30)).slice(0,20);
   await store.update(meta.id,{tags});have.set(a.sha256,meta.id);out.added.push({id:meta.id,name:meta.name,category:a.category,review:!!a.review});if(a.review)out.review++}
  catch(e){out.failed.push({file:a.file,reason:e.message||String(e)})}}
 const done=new Set(pref().templateShas||[]);
 for(const t of lib.templates||[]){if(done.has(t.sha256)||!templates?.importPackData)continue;try{const pack=JSON.parse(await (await fileAt(dir,t.file)).text());const r=templates.importPackData(pack);out.templates+=r.added||0;done.add(t.sha256)}catch(e){out.failed.push({file:t.file,reason:e.message})}}
 const recent=[...(pref().recent||[])];for(const x of out.added)recent.unshift({...x,at:new Date().toISOString()});
 setPref({lastSync:new Date().toISOString(),lastResult:{added:out.added.length,skipped:out.skipped,failed:out.failed.length,review:out.review,templates:out.templates,total:out.total},recent:recent.slice(0,24),templateShas:[...done],toolFailed:(lib.failed||[]).length,quarantined:(lib.quarantined||[]).slice(-20),reviewFiles:(lib.review||[]).slice(-20),libUpdated:lib.updated||null});
 return out}
async function permission(h,ask){if(!h?.queryPermission)return 'denied';let p=await h.queryPermission({mode:'read'});if(p!=='granted'&&ask)p=await h.requestPermission({mode:'read'});return p}
async function connect(){if(!supported())throw Error('이 브라우저는 폴더 연결을 지원하지 않습니다 (데스크톱 Chrome·Edge 필요).');const h=await root.showDirectoryPicker({id:'jdal-agent',mode:'read'});await libraryDir(h);await saveHandle(h);setPref({connected:h.name,enabled:true});return h}
async function syncNow(ask=true){const h=await loadHandle();if(!h)throw Error('수집 폴더가 연결되지 않았습니다.');if(await permission(h,ask)!=='granted'){setPref({permission:'prompt'});throw Error('폴더 읽기 권한이 필요합니다. 「지금 동기화」를 눌러 허용해 주세요.')}setPref({permission:'granted'});return syncFrom(h)}
/* automatic: on load, only when enabled and the browser still grants permission (no prompt, no bypass) */
async function autoSync(){if(!pref().enabled||!supported())return null;const h=await loadHandle();if(!h)return null;if(await permission(h,false)!=='granted'){setPref({permission:'prompt'});return null}try{const r=await syncFrom(h);if(r.added.length&&typeof toast==='function')toast('자동 수집 자산 '+r.added.length+'개를 내 디자인에 추가했습니다.');return r}catch(e){setPref({lastError:e.message});return null}}
/* ---------- minimal admin panel (관리 도구) ---------- */
function panel(){if(typeof openStudio!=='function')return;const p=pref(),mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
 const body=openStudio('자동 수집 폴더','AI 에이전트가 JDAL 수집 폴더(01_INBOX\\AGENT\\INBOX)에 저장한 이미지가 검사·분류된 뒤 내 디자인(개인 자산)으로 들어옵니다. 공식 디자인 승인·상업적 사용 권한과는 별개입니다.');
 const st=mk('div','agent-sync-status');const row=(k,v)=>{const r=mk('div','agent-row');r.append(mk('b','',k),mk('span','',v));st.append(r)};
 row('연결',p.connected?p.connected+(p.permission==='prompt'?' · 권한 다시 필요':''):'연결 안 됨');row('자동 수집',p.enabled?'켜짐 (앱을 열 때)':'꺼짐');row('마지막 동기화',p.lastSync?new Date(p.lastSync).toLocaleString('ko-KR'):'없음');
 if(p.lastResult)row('최근 결과','추가 '+p.lastResult.added+' · 이미 있음 '+p.lastResult.skipped+' · 검토 필요 '+p.lastResult.review+' · 실패 '+p.lastResult.failed+(p.lastResult.templates?' · 템플릿 '+p.lastResult.templates:''));
 if(p.toolFailed||p.quarantined?.length||p.reviewFiles?.length)row('수집 도구','실패 '+(p.toolFailed||0)+' · 격리 '+(p.quarantined?.length||0)+' · 검토 대기 '+(p.reviewFiles?.length||0));
 if(!supported())st.append(mk('p','agent-warn','이 브라우저는 폴더 연결을 지원하지 않습니다. 데스크톱 Chrome 또는 Edge에서 여세요.'));
 const list=mk('div','agent-recent');for(const r of (p.recent||[]).slice(0,8)){const it=mk('div','agent-item');const u=root.NBAssetStore?.url?.(r.id);if(u){const im=mk('img');im.src=u;im.alt='';it.append(im)}it.append(mk('span','',r.name+(r.review?' · 검토 필요':'')));list.append(it)}
 const q=(p.quarantined||[]).concat(p.reviewFiles||[]);const bad=mk('ul','agent-bad');for(const x of q.slice(0,8))bad.append(mk('li','',x.file+' — '+(x.reason||'')));
 const btn=(t,f,cls='')=>{const b=mk('button',cls,t);b.type='button';b.onclick=f;return b};
 const msg=mk('p','agent-msg','');const run=async(f)=>{msg.textContent='처리 중…';try{const r=await f();msg.textContent=r&&r.added?'추가 '+r.added.length+'개 · 이미 있음 '+r.skipped+' · 실패 '+r.failed.length:'완료';setTimeout(panel,600)}catch(e){msg.textContent=e.message}};
 const acts=mk('div','agent-acts');acts.append(btn(p.connected?'폴더 다시 연결':'수집 폴더 연결',()=>run(async()=>{const h=await connect();return syncFrom(h)}),'primary'),btn('지금 동기화',()=>run(()=>syncNow(true))),btn(p.enabled?'자동 수집 끄기':'자동 수집 켜기',()=>{setPref({enabled:!p.enabled});panel()}));
 body.append(st,acts,msg);if(list.children.length)body.append(mk('h3','','최근 자동 등록'),list);if(bad.children.length)body.append(mk('h3','','격리·검토 파일 (JDAL 수집 폴더)'),bad);
 body.append(mk('p','agent-note','미분류·검토 필요 자산은 디자인 라이브러리에서 「검토 필요」 태그로 찾을 수 있습니다. 공식 디자인으로 올리는 일은 기존 JDAL 승인 절차에서만 합니다.'))}
root.NBAgentSync={syncFrom,syncNow,autoSync,connect,panel,pref,supported};
function register(){if(root.NBUX&&!register.done){register.done=true;try{root.NBUX.registerAdmin({title:'자동 수집 폴더 (에이전트 디자인)',label:'열기',run:panel})}catch{}}}
register();root.addEventListener?.('load',()=>{register();setTimeout(()=>{autoSync()},1200)});
})(typeof window!=='undefined'?window:globalThis);
