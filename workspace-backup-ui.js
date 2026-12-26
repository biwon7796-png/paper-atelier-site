/* PA-BACKUP-RESTORE-SAFETY-01 — screens for the whole-app backup, checked restore, binder files and recovery copies.
   Uses the existing studio dialog. The button text always says what is stored: 새 …로 복원 / … 교체 / 취소. */
(function(){
'use strict';
const B=window.NBBackup,A=window.NBBookAssets,S=window.NBAssetStore;if(!B||!A||!S||typeof openStudio!=='function')return;
const env=()=>({storage:localStorage,books:A,designs:S,library:window.PADesignLibrary}),V=()=>({valid,validStudio,uid,assets:S});
const p=(t,c='')=>el('p',c,t);
const when=s=>{const d=new Date(s);return s&&!isNaN(d)?d.toLocaleString('ko-KR',{dateStyle:'medium',timeStyle:'short'}):'날짜 기록 없음'};
const saveBlob=(blob,name)=>{const a=el('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)};
const pick=(accept,fn)=>{const i=el('input');i.type='file';i.accept=accept;i.onchange=()=>{const f=i.files[0];if(f)fn(f)};i.click()};
const actions=(...b)=>{const d=el('div','studio-actions wb-actions');d.append(...b);return d};
const problem=(title,e)=>{const body=openStudio(title,'기존 내용은 바뀌지 않았습니다.',false);if(e&&e.code==='UNCERTAIN')body.previousSibling?.querySelector('p')?.replaceChildren('이 창을 닫지 마세요.');body.append(p(String(e&&e.message||e),'wb-warn'),actions(...(e&&e.code==='UNCERTAIN'?[btn('복구용 저장본',recovery,'primary')]:[]),btn('닫기',closeStudio)))};
function choice(name,rows){const box=el('div','wb-choice');box.setAttribute('role','radiogroup');const get=()=>box.querySelector('input:checked').value;rows.forEach(([v,label,desc],i)=>{const l=el('label'),r=el('input');r.type='radio';r.name=name;r.value=v;r.checked=!i;const t=el('span');t.append(el('b','',label),el('small','',desc));l.append(r,t);box.append(l)});return {box,get}}
function agree(text){const l=el('label','wb-agree'),c=el('input');c.type='checkbox';l.append(c,el('span','',text));return {label:l,box:c}}

/* newest content: what is on screen first, then what is saved */
function live(){window.NBEdUI?.flush?.();save();const o={[B.CURRENT]:JSON.stringify(state),[B.STUDIO]:JSON.stringify(studio)};
 const open=window.NBEdUI?.state;if(open){const s=NBEdUI._store(),kept=s.docs[open.id];if(!s.damaged&&(!kept||(open.modified||'')>(kept.modified||''))){s.docs[open.id]=open;for(const k in s.docs)s.docs[k]=NBEdModel.toStored(s.docs[k]);o[B.BOOKS]=JSON.stringify(s)}}
 return o}

/* ---------------- whole app ---------------- */
let busy=false;
async function backupAll(){if(busy)return;busy=true;const body=openStudio('플랫폼 전체 백업','모든 자료를 파일 하나로 모읍니다.',false),st=p('자료를 모으고 확인하는 중입니다.');st.setAttribute('role','status');body.append(st);
 try{const r=await B.build({...env(),live:live(),assets:S,raw:workspaceStorage.blocked?workspaceStorage.readRaw():null});await B.inspect(r.blob,V());/* the file must be restorable before it is called a backup */
  saveBlob(r.blob,NBFileName.backup('전체백업','zip'));const s=r.summary;st.textContent='백업 파일을 내려받았습니다. 저장된 위치를 확인하세요.';
  body.append(table([['책',s.books.length],['바인더',s.binders],['제품 · 인쇄물',s.products],['개인 템플릿 · 양식',s.templates],['표지 시리즈',s.covers],['책 사진',r.images],['내 디자인 이미지',r.designs],...(r.library?[['디자인 라이브러리',r.library]]:[])].map(([a,n])=>[a,n+'개'])),...r.warnings.map(w=>p(w,'wb-warn')),...(r.library?[p('디자인 라이브러리가 들어 있어 이전 판의 앱에서는 열 수 없습니다.')]:[]),...(window.NBEdUI?.state&&NBEdUI._store().damaged?[p('지금 열린 책은 아직 저장되지 않아 넣지 못했습니다. 「출력」의 「이 책 백업 내려받기」로 따로 보관하세요.','wb-warn')]:[]),p('접속 키와 폴더 연결 권한은 넣지 않습니다. 이 파일에는 내 원고와 사진이 그대로 들어 있으니 안전한 곳에 보관하세요.','muted'),actions(btn('닫기',closeStudio,'primary')))}
 catch(e){problem('전체 백업을 만들지 못했습니다',e)}finally{busy=false}}
function table(rows,head){const t=el('table','wb-table');for(const [i,r] of [...(head?[head]:[]),...rows].entries()){const tr=el('tr');r.forEach((c,j)=>tr.append(el(head&&!i||!j?'th':'td','',String(c))));t.append(tr)}return t}
const restoreAll=()=>pick('.zip,.json,application/zip,application/json',openBackup);
async function openBackup(file){if(busy)return;busy=true;const wait=openStudio('전체 백업 복원','파일을 확인하는 중입니다. 아직 아무것도 바꾸지 않았습니다.',false);let plan,now;
 try{plan=await B.inspect(file,V());const l=live();now=B.summarize(B.collect(localStorage,l));now.images=(await A.list()).length;now.designs=(await S.records()).length;now.library=(await window.PADesignLibrary.list()).designs}catch(e){busy=false;return problem('이 백업은 복원할 수 없습니다',e)}
 busy=false;wait.replaceChildren();const body=openStudio('전체 백업 복원','복원하면 지금 내용이 백업 내용으로 바뀝니다. 아직 아무것도 바꾸지 않았습니다.',false),n=plan.summary,keep='그대로 둠';
 const row=(name,a,b)=>[name,a+'개',b];const L=plan.legacy;
 body.append(p(file.name+' · '+(plan.createdAt?when(plan.createdAt)+'에 만든 백업':'이전 형식의 백업')),table([row('책',now.books.length,L?keep:n.books.length+'개로 교체'),row('바인더',now.binders,n.binders+'개로 교체'),row('제품 · 인쇄물',now.products,n.products+'개로 교체'),row('개인 템플릿 · 양식',now.templates,n.templates+'개로 교체'),row('표지 시리즈',now.covers,plan.data[B.COVERS]==null?keep:n.covers+'개로 교체'),row('책 사진',now.images,plan.images.length?'없는 것만 추가 (백업 '+plan.images.length+'개)':keep),row('내 디자인 이미지',now.designs,plan.designs.length?'없는 것만 추가 (백업 '+plan.designs.length+'개)':keep),['디자인 라이브러리',now.library.length+'개',plan.library?'없는 것만 추가 (백업 '+plan.library.designs.length+'개)':keep],['환경설정','-',n.prefs?'백업 값으로 교체':keep]],['항목','지금','복원 후']));
 const clash=plan.library?PADesignLibrary.compare(now.library,plan.library).kept:[];if(clash.length)body.append(p('번호와 버전이 같고 내용이 다른 디자인 '+clash.length+'개는 지금 것을 그대로 두고 백업 것은 넣지 않습니다: '+clash.map(PADesignLibrary.nameOf).join(', '),'wb-warn'));
 if(n.books.length){const d=el('details');d.append(el('summary','','백업에 든 책 '+n.books.length+'권'),el('p','',n.books.map(b=>b.title).join(', ')));body.append(d)}
 const ids=new Set(n.books.map(b=>b.id)),gone=L?[]:now.books.filter(b=>!ids.has(b.id));if(gone.length)body.append(p('지금 있는 책 '+gone.length+'권은 백업에 없어 복원하면 사라집니다: '+gone.map(b=>b.title).join(', '),'wb-warn'));
 if(!L&&window.NBEdUI?._store().damaged)body.append(p('지금 저장된 책을 읽을 수 없어 책 수가 0으로 보입니다. 손상된 원문은 복원 전에 따로 보관합니다.'+(NBEdUI.state?' 지금 열린 책은 저장되지 않았으니 「출력」의 「이 책 백업 내려받기」를 먼저 하세요.':''),'wb-warn'));for(const w of plan.warnings)body.append(p(w,'wb-warn'));body.append(p('복원 직전 상태는 이 브라우저에 자동으로 보관하며 「내 서재」의 「복구용 저장본」에서 되돌릴 수 있습니다. 이 앱을 연 다른 창은 먼저 닫아 주세요.','muted'));
 const ok=agree('지금 내용이 백업 내용으로 바뀌는 것을 확인했습니다'),go=btn('지금 내용을 백업으로 교체',async()=>{if(busy)return;busy=true;go.disabled=cancel.disabled=ok.box.disabled=true;go.textContent='복원하는 중';try{live();await B.apply(plan,env());finish('복원했습니다. 앱을 다시 엽니다.')}catch(e){problem('복원하지 못했습니다',e)}finally{busy=false}},'primary'),cancel=btn('취소',closeStudio);
 go.disabled=true;ok.box.onchange=()=>go.disabled=!ok.box.checked;body.append(ok.label,actions(go,cancel))}
/* the page in memory still shows the old content: start again from what was just saved */
function finish(msg){lastSaveOK=true;const body=openStudio(msg,'잠시만 기다려 주세요.',false);body.append(p(''));setTimeout(()=>location.reload(),900)}

/* ---------------- one binder ---------------- */
async function openBinder(file){let q,pack=[],pics=[];
 try{let t;try{t=JSON.parse(await file.text())}catch{throw Error('올바른 NoteBinder 백업 파일이 아닙니다.')}
  if(t&&t.format===B.FORMAT)throw Error('플랫폼 전체 백업입니다. 「내 서재」의 「전체 백업 복원」에서 여세요.');
  const {assetPack,imagePack,...rest}=t||{};q=rest;pack=assetPack||[];if(!valid(q))throw Error('올바른 NoteBinder 백업 파일이 아닙니다.');if(!S.validPack(pack))throw Error('백업의 디자인 자산 정보가 올바르지 않습니다.');
  for(const x of imagePack||[]){if(!/^[0-9a-f]{64}$/.test(x?.sha256)||!/^data:image\/[a-z0-9.+-]+;base64,/.test(x.data))throw Error('백업의 사진 정보가 올바르지 않습니다.');const blob=await (await fetch(x.data)).blob();pics.push({sha256:x.sha256,type:blob.type,name:'workspace-image',blob})}}
 catch(e){return problem('이 파일은 불러올 수 없습니다',e)}
 const body=openStudio('바인더 파일 불러오기','「'+q.name+'」 · '+q.pages.length+'쪽. 아직 아무것도 바꾸지 않았습니다.',false);
 const c=choice('wbBinder',[['new','새 바인더로 복원','지금 바인더 「'+state.name+'」은 내 서재에 그대로 남습니다.'],['replace','지금 바인더를 교체','「'+state.name+'」의 내용이 파일 내용으로 바뀝니다. 바꾸기 전 내용은 복구용 저장본에 보관합니다.']]);
 const ok=agree('「'+state.name+'」의 내용이 바뀌는 것을 확인했습니다');ok.label.hidden=true;
 const go=btn('새 바인더로 복원',async()=>{if(busy)return;busy=true;go.disabled=true;const replace=c.get()==='replace';let undo=null;try{
   if(replace)await B.keepCopy(A,'binder',state.name,state);
   undo=(await B.addImages(pics,A)).undo;if(pack.length)await S.importPack(pack);
   const next=clone(q);let done;if(replace){next.projectId=state.projectId;done=switchWorkspace(next,clone(studio))}else done=loadProject(next,{copy:true});
   if(!done)throw Error($('saved').textContent+' · 불러오지 못했습니다.');
   if(replace)B.prune(A,'binder').catch(()=>{});closeStudio();toast(replace?'지금 바인더를 파일 내용으로 교체했습니다.':'새 바인더로 복원했습니다. 이전 바인더는 내 서재에 있습니다.')}
  catch(e){if(undo)await undo().catch(()=>{});problem('불러오지 못했습니다',e)}finally{busy=false}},'primary');
 const update=()=>{const r=c.get()==='replace';ok.label.hidden=!r;go.textContent=r?'지금 바인더를 교체':'새 바인더로 복원';go.disabled=r&&!ok.box.checked};c.box.onchange=ok.box.onchange=update;
 body.append(c.box,ok.label,actions(go,btn('취소',closeStudio)))}
/* photos the storage move put outside the binder travel with its file */
async function binderImages(b){const out=[];for(const sha of B.imageRefs(b)){const r=await A.record(sha);if(!r)throw Error('바인더가 쓰는 사진이 이 브라우저에 없습니다.');out.push({sha256:sha,data:await new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>no(f.error);f.readAsDataURL(new Blob([r.blob],{type:r.type}))})})}return out}

/* ---------------- recovery copies ---------------- */
const NAME={workspace:'전체',book:'책',binder:'바인더',damaged:'손상 원문'};
async function recovery(){let list;try{list=await B.copies(A)}catch(e){return problem('복구용 저장본을 열지 못했습니다',e)}
 const body=openStudio('복구용 저장본','교체나 전체 복원 직전에 자동으로 보관한 내용입니다. 이 브라우저에만 있습니다.',false);
 if(!list.length)body.append(p('아직 보관된 내용이 없습니다.','muted'));
 for(const r of list){const row=el('div','wb-copy');row.append(el('span','',NAME[r.kind]+' · '+r.title+' · '+when(r.at)),btn(r.kind==='damaged'?'원문 내려받기':r.kind==='workspace'?'이때로 되돌리기':'새 '+(r.kind==='book'?'문서':'바인더')+'로 복원',()=>useCopy(r)));body.append(row)}
 body.append(p('최근 전체 5개, 책과 바인더는 각각 20개까지 보관합니다. 손상 원문은 지우지 않습니다.','muted'),actions(btn('닫기',closeStudio)))}
async function useCopy(r){if(busy)return;busy=true;try{
  if(r.kind==='workspace'){if(!confirm('모든 책과 바인더를 '+when(r.at)+' 상태로 되돌릴까요? 지금 상태도 복구용 저장본에 보관합니다.'))return;live();await B.revert(r.key,env());return finish('되돌렸습니다. 앱을 다시 엽니다.')}
  const c=await B.readCopy(A,r.key);if(r.kind==='damaged')saveBlob(new Blob([c.value],{type:'text/plain'}),NBFileName.backup('손상된책목록원문','txt'));else if(r.kind==='binder'){if(!loadProject(c.value,{copy:true}))throw Error($('saved').textContent);closeStudio();toast('새 바인더로 복원했습니다.')}
  else{closeStudio();window.NBUX?.hideHome?.();await NBEdUI.restoreBook(NBEdModel.fromStored(c.value),'new')}}
 catch(e){problem('되돌리지 못했습니다',e)}finally{busy=false}}
/* after a restore that was cut off while writing */
async function checkInterrupted(){let r;try{r=await B.interrupted(env())}catch{return}if(!r)return;
 const body=openStudio('복원이 중간에 끊겼습니다','복원 직전 상태로 되돌릴 수 있습니다.',false);body.append(p(when(r.at)+'에 시작한 복원이 끝나지 않아 내용이 섞였을 수 있습니다. 되돌리기를 권합니다.','wb-warn'),actions(btn('복원 전 상태로 되돌리기',async()=>{if(busy)return;busy=true;try{await B.revert(r.key,env());const {value,...rec}=await B.readCopy(A,r.key);await A.putBackup({...rec,state:'done'});finish('되돌렸습니다. 앱을 다시 엽니다.')}catch(e){problem('되돌리지 못했습니다',e)}finally{busy=false}},'primary'),btn('나중에',closeStudio)))}

window.NBBackupUI={backupAll,restoreAll,openBackup,openBinder,binderImages,recovery,choice,agree,saveBlob};
if(window.indexedDB)indexedDB.databases?.().then(d=>{if(d.some(x=>x.name===A.DB))checkInterrupted()}).catch(()=>{});
})();
