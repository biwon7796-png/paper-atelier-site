/* NB-PHASE05-MY-TEMPLATES-01: personal template screens.
   - 내 서재: 「내 템플릿」 section (wraps libraryView, studio.js untouched) + full manager.
   - 디자인 만들기: personal templates shown next to official ones (NBUX.registerDesignSection).
   - No new top-bar menu. Data lives in studio.templates (existing studio key) through updateStudio().
   - Only design templates are created; typeset/composite are reserved and never offered here. */
(function(){
'use strict';
if(typeof NBMyTemplates==='undefined'||typeof updateStudio!=='function')return;
const T=NBMyTemplates,catName=Object.fromEntries(T.CATEGORIES);
const getAsset=id=>typeof NBAssetStore!=='undefined'?NBAssetStore.get(id):null;
const all=()=>Array.isArray(studio.templates)?studio.templates:[];
function commit(mutator){return updateStudio(next=>{next.templates=Array.isArray(next.templates)?next.templates:[];mutator(next)})}

/* ---------- preview (generated from the stored layout summary, no image stored) ---------- */
function previewEl(t){const p=t.preview,box=el('div','mytpl-preview');if(!p){box.append(el('span','mytpl-noprev','미리보기 없음'));return box}
 const sheet=el('div','mytpl-sheet');sheet.style.aspectRatio=p.w+'/'+p.h;sheet.style.background=p.bg||'#fff';sheet.style.setProperty('--tpl-accent',p.accent||'#315f8c');
 const bar=el('i','mytpl-title');sheet.append(bar);
 for(const [x,y,w,h,k] of p.blocks){const i=el('i','mytpl-b mytpl-'+k);Object.assign(i.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});sheet.append(i)}
 box.append(sheet);return box}
function badges(t){const row=el('div','mytpl-badges');row.append(el('span','mytpl-badge personal','내 템플릿'),el('span','mytpl-badge',catName[t.category]||'기타'));if(t.preview?.pages>1)row.append(el('span','mytpl-badge',t.preview.pages+'쪽'));
 const r=T.rightsSummary(t);if(r.personalOnly)row.append(el('span','mytpl-badge warn',r.unverified?'권리 미검증 자산 '+r.unverified+'개 · 개인용':'내 이미지 포함 · 개인용'));return row}

/* ---------- actions ---------- */
function useTemplate(t){
 let b;try{b=T.instantiate(t,{uid})}catch(e){toast(e.message);return false}
 b.custom=clone(state.custom||[]);
 if(!loadProject(b,{copy:true}))return false;
 closeStudio();window.NBUX?.hideHome?.();window.NBUX?.showFlow?.('design');
 toast('「'+t.name+'」 템플릿으로 새 작업을 만들었습니다. 템플릿 원본은 그대로입니다.');return true}
function toggleFav(t,after){if(commit(n=>{n.templates=n.templates.map(x=>x.id===t.id?T.toggleFavorite(x):x)}))after()}
function duplicateTemplate(t,after){if(T.usable(all()).length>=T.LIMIT){toast('개인 템플릿은 최대 '+T.LIMIT+'개까지 저장할 수 있습니다.');return}
 const copy=T.duplicate(t,{uid});if(commit(n=>{n.templates.unshift(copy)})){toast('「'+copy.name+'」을 만들었습니다.');after()}}
function removeTemplate(t,after){if(!confirm('개인 템플릿 「'+t.name+'」을 삭제할까요?\n이 템플릿으로 이미 만든 작업은 그대로 남습니다.'))return;if(commit(n=>{n.templates=n.templates.filter(x=>x.id!==t.id)})){toast('템플릿을 삭제했습니다.');after()}}

/* save current work as a template, or edit an existing one */
function editor(existing,back){
 const isNew=!existing;
 const body=openStudio(isNew?'현재 작업을 템플릿으로 저장':'템플릿 수정',isNew?'지금 작업의 판형·페이지·디자인을 개인 템플릿으로 보존합니다. 저장 후에도 지금 작업과 템플릿은 서로 영향을 주지 않습니다.':'이름·설명·분류·태그를 바꿉니다. 원하면 디자인 내용을 지금 작업으로 바꿀 수 있습니다.',false);
 const [nl,n]=field('템플릿 이름',existing?existing.name:(state.name||'나의 템플릿'));n.maxLength=80;n.id='mytplName';
 const [dl,d]=field('설명',existing?existing.description:'','textarea');d.maxLength=500;d.rows=3;
 const [cl,c]=selector('분류',T.CATEGORIES,existing?existing.category:T.guessCategory(state));
 const [tl,tg]=field('태그 (쉼표로 구분, 최대 12개)',existing?existing.tags.join(', '):'');
 const fav=el('label','master-check','즐겨찾기'),favc=el('input');favc.type='checkbox';favc.checked=!!existing?.favorite;fav.prepend(favc);
 body.append(nl,dl,cl,tl,fav);
 let replace=null;
 if(!isNew){const l=el('label','master-check','디자인 내용을 지금 작업('+(state.name||'현재 바인더')+' · '+state.pages.length+'쪽)으로 바꾸기'),cb=el('input');cb.type='checkbox';l.prepend(cb);replace=cb;body.append(l)}
 const preview=T.create(state,{name:'미리보기',category:c.value},{uid:()=>'preview',getAsset});const r=T.rightsSummary(preview);
 if(isNew&&r.personalOnly)body.append(el('p','mytpl-note',r.unverified?'권리 검증이 끝나지 않은 자산이 '+r.unverified+'개 있습니다. 개인 템플릿은 비공개로만 보관되며 공식 템플릿으로 공급되지 않습니다.':'내 이미지가 포함되어 있습니다. 개인 템플릿은 비공개로만 보관됩니다.'));
 body.append(el('p','muted','개인 템플릿은 이 기기에만 비공개로 저장됩니다 (자동 공개 없음). 내 서재의 템플릿 백업으로 파일 보관할 수 있습니다.'));
 const go=btn(isNew?'템플릿으로 저장':'수정 내용 저장',()=>{
  try{
   if(isNew){if(T.usable(all()).length>=T.LIMIT){toast('개인 템플릿은 최대 '+T.LIMIT+'개까지 저장할 수 있습니다.');return}
    const t=T.create(state,{name:n.value,description:d.value,category:c.value,tags:tg.value,favorite:favc.checked},{uid,getAsset});
    if(!commit(x=>{x.templates.unshift(t)}))return;toast('「'+t.name+'」을 내 템플릿에 저장했습니다.')}
   else{let t=T.updateMeta(existing,{name:n.value,description:d.value,category:c.value,tags:tg.value,favorite:favc.checked});if(replace&&replace.checked){if(!confirm('템플릿의 디자인을 지금 작업 내용으로 바꿀까요? 이 템플릿으로 이미 만든 작업은 바뀌지 않습니다.'))return;t=T.replaceContent(t,state,{getAsset})}
    if(!commit(x=>{x.templates=x.templates.map(y=>y.id===t.id?t:y)}))return;toast('템플릿을 수정했습니다.')}
   (back||refresh)();
  }catch(e){toast(e.message||'저장하지 못했습니다.')}
 },'primary full');go.id='mytplSave';
 body.append(go,btn('취소',()=>(back||refresh)(),'full'));
}

function card(t,after,{compact=false}={}){
 const c=el('article','studio-card mytpl-card');c.dataset.tpl=t.id;c.append(previewEl(t));
 const head=el('div','mytpl-head');head.append(el('h3','',t.name));const star=btn(t.favorite?'★':'☆',()=>toggleFav(t,after),'mytpl-star'+(t.favorite?' on':''));star.title=t.favorite?'즐겨찾기 해제':'즐겨찾기';star.setAttribute('aria-label',star.title);star.setAttribute('aria-pressed',String(!!t.favorite));head.append(star);c.append(head,badges(t));
 if(t.description)c.append(el('p','muted mytpl-desc',t.description));
 if(t.tags?.length){const tags=el('div','mytpl-tags');for(const x of t.tags)tags.append(el('span','','#'+x));c.append(tags)}
 const a=el('div','studio-actions');a.append(btn('이 템플릿으로 새로 만들기',()=>useTemplate(t),'primary'));
 if(!compact)a.append(btn('복제',()=>duplicateTemplate(t,after)),btn('수정',()=>editor(t,after)),btn('삭제',()=>removeTemplate(t,after),'danger'));
 c.append(a);return c}

/* ---------- backup / restore (templates only; the platform backup also contains them) ---------- */
/* pictures and drawings a template uses travel in the same file (assetPack); files without it still restore as before */
async function assetPack(list){if(typeof NBAssetStore==='undefined')return [];const m=new Map();for(const t of list)for(const x of await NBAssetStore.exportPack(t.content?.binder))m.set(x.meta.id,x);return [...m.values()]}
async function backupTemplates(){const list=all();if(!list.length){toast('백업할 개인 템플릿이 없습니다.');return}const pack=T.exportPack(list);try{const a=await assetPack(list);if(a.length)pack.assetPack=a}catch(e){toast('템플릿의 그림을 읽지 못해 백업하지 않았습니다.');return}download(NBFileName.backup('내템플릿','json'),JSON.stringify(pack,null,2));toast('개인 템플릿 '+list.length+'개를 파일로 백업했습니다.')}
const restoreInput=el('input');restoreInput.type='file';restoreInput.accept='.json,application/json';restoreInput.hidden=true;restoreInput.id='mytplRestoreFile';document.body.append(restoreInput);
restoreInput.onchange=async()=>{try{const f=restoreInput.files[0];if(!f)return;const pack=JSON.parse(await f.text());const r=T.importPack(pack,all(),{uid,validBinder:valid});if(!r.added){toast('복원할 수 있는 템플릿이 없습니다'+(r.skipped?' ('+r.skipped+'개 형식 오류)':'')+'.');return}
 if(pack.assetPack?.length&&typeof NBAssetStore!=='undefined')await NBAssetStore.importPack(pack.assetPack);
 if(commit(n=>{n.templates=r.list})){toast('개인 템플릿 '+r.added+'개를 복원했습니다'+(r.skipped?' · '+r.skipped+'개 건너뜀':'')+'. 기존 템플릿은 그대로입니다.');manager()}}
 catch(e){toast(e.message&&/템플릿|자산/.test(e.message)?e.message:'올바른 개인 템플릿 백업 파일이 아닙니다.')}finally{restoreInput.value=''}};

/* ---------- full manager ---------- */
let q='',cat='all';
const refresh=()=>manager(true);
/* keep=true only when redrawing after an action; opening the manager starts with no filter */
function manager(keep){if(keep!==true){q='';cat='all'}
 const body=openStudio('내 템플릿','직접 만든 디자인을 템플릿으로 보존하고 새 작업의 출발점으로 씁니다. 공식 템플릿은 「디자인 만들기」에 있습니다.');
 const tools=el('div','studio-actions');tools.append(btn('현재 작업을 템플릿으로 저장',()=>editor(null,refresh),'primary'),btn('템플릿 백업',backupTemplates),btn('템플릿 복원',()=>restoreInput.click()),btn('내 서재',()=>libraryView()));body.append(tools);
 const filters=el('div','mytpl-filters');const s=el('input');s.type='search';s.placeholder='이름·설명·태그 검색';s.value=q;s.setAttribute('aria-label','템플릿 검색');const sel=el('select');sel.setAttribute('aria-label','분류');for(const [v,t] of [['all','전체 분류'],...T.CATEGORIES]){const o=el('option','',t);o.value=v;sel.append(o)}sel.value=cat;filters.append(s,sel);body.append(filters);
 const grid=el('div','project-grid mytpl-grid');body.append(grid);
 const reserved=all().filter(t=>!T.supported(t)).length;
 function draw(){grid.replaceChildren();const list=T.search(all(),q,cat);if(!list.length){const e=el('div','studio-empty');e.append(el('h3','',T.usable(all()).length?'조건에 맞는 템플릿이 없습니다.':'아직 저장한 개인 템플릿이 없습니다.'),el('p','','편집 중인 작업을 「현재 작업을 템플릿으로 저장」으로 보존하면 여기에서 새 작업을 바로 만들 수 있습니다.'));grid.append(e);return}for(const t of list)grid.append(card(t,refresh))}
 s.oninput=()=>{q=s.value;draw()};sel.onchange=()=>{cat=sel.value;draw()};draw();
 if(reserved)body.append(el('p','muted','이후 버전용 템플릿 '+reserved+'개는 보관만 되어 있습니다 (전문 조판 기능 준비 중).'));
}

/* ---------- 내 서재 section ---------- */
const baseLibrary=libraryView;
libraryView=function(){baseLibrary();const body=document.querySelector('#studioDialog .studio-body');if(!body)return;
 const sec=el('section','mytpl-section');sec.id='mytplLibrary';const head=el('div','mytpl-sechead');head.append(el('h3','','내 템플릿'),el('span','muted','공식 템플릿과 따로 보관되는 나만의 템플릿'));sec.append(head);
 const a=el('div','studio-actions');a.append(btn('현재 작업을 템플릿으로 저장',()=>editor(null,libraryView)),btn('내 템플릿 전체 관리',manager));sec.append(a);
 const list=T.sorted(all());if(list.length){const grid=el('div','project-grid mytpl-grid');for(const t of list.slice(0,6))grid.append(card(t,libraryView));sec.append(grid);if(list.length>6)sec.append(el('p','muted','외 '+(list.length-6)+'개 · 「내 템플릿 전체 관리」에서 모두 볼 수 있습니다.'))}
 else sec.append(el('p','muted','아직 저장한 개인 템플릿이 없습니다.'));
 body.append(sec)};
if(typeof $==='function'&&$('library'))$('library').onclick=libraryView;

/* ---------- 디자인 만들기 ---------- */
window.NBUX?.registerDesignSection?.((body,{step,product})=>{
 /* the design flow calls sections for 'top' and 'products' on the same page: show 내 템플릿 once, after the products (PA-OPERATIONS-RELEASE-APPROVAL-01 fix: it was shown twice with a duplicate id) */
 if(step==='top')return;
 const list=step==='templates'?T.forProduct(all(),product.id):T.sorted(all());if(!list.length)return;
 const sec=el('section','mytpl-flow');sec.id='mytplFlow';sec.append(el('h3','ux-step',step==='templates'?'내 템플릿 · '+product.title:'내 템플릿에서 시작하기'));
 const grid=el('div','ux-templates mytpl-flowgrid');for(const t of list.slice(0,step==='templates'?12:6)){const c=el('button','ux-card tpl mytpl-pick');c.type='button';c.dataset.tpl=t.id;c.append(previewEl(t),el('strong','',(t.favorite?'★ ':'')+t.name),el('span','',(catName[t.category]||'기타')+' · 내 템플릿'));c.onclick=()=>useTemplate(t);grid.append(c)}
 sec.append(grid);if(list.length>(step==='templates'?12:6))sec.append(btn('내 템플릿 전체 보기',manager,'ux-back'));body.append(sec)});

/* NB-AGENT-ASSET-AUTO-INTAKE-01: same restore path for packs collected by the agent intake folder (validation unchanged) */
function importPackData(pack){const r=T.importPack(pack,all(),{uid,validBinder:valid});if(!r.added)return {added:0,skipped:r.skipped||0};return commit(n=>{n.templates=r.list})?{added:r.added,skipped:r.skipped||0}:{added:0,skipped:r.skipped||0,error:'저장 실패'}}
window.NBMyTemplatesUI={manager,editor,useTemplate,backupTemplates,importPackData};
})();
