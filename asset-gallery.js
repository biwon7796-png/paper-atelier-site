'use strict';
/* NB-PHASE03-ASSET-LIBRARY-INTEGRATION-01: design library dock (desktop side panel / mobile bottom sheet).
   Browse official JDAL designs, personal images and the Legacy archive; search & filter; detail preview on
   white / dark / checker / current paper colour; click, tap or drag to place; placement presets; background fill.
   Also: JDAL package import (inspect -> preview -> confirm -> one transaction) and personal image export. */
(function(){
const S=NBAssetStore,B=NBAssetBrowse,P=NBJdalPackage,U=()=>window.NBAssetUI;
const CHUNK=60;
let dock=null,index=[],dirty=true,shown=0,current=[],observer=null,detailId=null,bg='checker';
const f={showHidden:false,q:'',source:'',collection:'',category:'',color:'',mood:'',season:'',use:'',transparency:'',favoritesOnly:false,recentOnly:false,sort:''};
const favs=()=>studio.assetFavorites||[],recent=()=>studio.assetRecent||[];
const sourceName={official:'공식 디자인 라이브러리',user:'내 디자인 (개인 이미지)',builtin:'앱 기본 자산'};
function touchRecent(id){updateStudio(n=>{n.assetRecent=[id,...(n.assetRecent||[]).filter(x=>x!==id)].slice(0,60)})}
function rebuild(){index=B.buildIndex(S.list({hidden:f.showHidden}));dirty=false}
S.onChange(()=>{dirty=true;if(dock&&!dock.hidden)draw()});
function opt(sel,items,label,val){sel.replaceChildren();const o0=el('option','',label);o0.value='';sel.append(o0);for(const [v,n] of items){const o=el('option','',n);o.value=v;sel.append(o)}sel.value=items.some(x=>x[0]===val)?val:'';return sel}
function build(){
 dock=el('aside','asset-dock');dock.id='assetDock';dock.hidden=true;dock.setAttribute('aria-label','디자인 라이브러리');
 dock.innerHTML='<div class="dock-head"><strong>디자인 라이브러리</strong><span class="dock-tools"></span></div><div class="dock-sources" role="tablist"></div><input class="dock-search" type="search" placeholder="이름·키워드·태그 검색" aria-label="디자인 검색"><div class="dock-cols"></div><div class="dock-filters"></div><div class="dock-body"><div class="dock-grid" role="list"></div><div class="dock-detail" hidden></div></div><div class="dock-bg"></div>';
 document.body.append(dock);
 const tools=dock.querySelector('.dock-tools');tools.append(btn('패키지 가져오기',openImport),btn('내 이미지 등록',()=>U().open('mine')),btn('내 디자인 내보내기',exportPersonal),btn('닫기',()=>toggle(false),'dock-close'));
 dock.querySelector('.dock-search').oninput=e=>{f.q=e.target.value;draw()};
 document.addEventListener('paste',e=>{if(dock.hidden||!e.clipboardData)return;const item=[...e.clipboardData.items].find(i=>i.type.startsWith('image/'));if(!item)return;e.preventDefault();quickPersonal(item.getAsFile())});
}
async function quickPersonal(file){if(!file)return;try{const m=await S.add(new File([file],'붙여넣은 이미지.'+(S.FORMATS[file.type]||'png'),{type:file.type}),{name:'붙여넣은 이미지 '+new Date().toLocaleTimeString('ko-KR'),category:'sticker',collection:'',license:{type:'own',source:'클립보드 붙여넣기',author:'',note:''},approved:false});toast('내 디자인에 등록했습니다 · '+m.name);f.source='user';draw();detail(m.id)}catch(e){toast(e.message||'붙여넣기를 등록하지 못했습니다.')}}
function toggle(on){if(!dock)build();const show=on??dock.hidden;dock.hidden=!show;document.body.classList.toggle('assets-open',show);if(show)draw()}
function draw(){
 if(dirty)rebuild();const fc=B.facets(index);
 const src=dock.querySelector('.dock-sources');src.replaceChildren();
 for(const [v,n] of [['','전체'],['official','기본 디자인'],['legacy','꾸미기'],['user','내 디자인']]){const b=btn(n,()=>{f.source=v;f.collection='';draw()},'dock-chip');b.setAttribute('aria-pressed',String(f.source===v));src.append(b)}
 const cols=dock.querySelector('.dock-cols');cols.replaceChildren();
 const colItems=f.source==='user'?fc.myCollections.map(([n,c])=>['my:'+n,n,c]):fc.collections;
 for(const [id,label,count] of colItems){const b=btn(label+(count?' '+count:''),()=>{f.collection=f.collection===id?'':id;draw()},'dock-col'+(count?'':' empty'));b.setAttribute('aria-pressed',String(f.collection===id));cols.append(b)}
 if(f.source!=='user'&&fc.myCollections.length)for(const [n,c] of fc.myCollections){const id='my:'+n,b=btn('내 '+n+' '+c,()=>{f.collection=f.collection===id?'':id;draw()},'dock-col mine');b.setAttribute('aria-pressed',String(f.collection===id));cols.append(b)}
 const fl=dock.querySelector('.dock-filters');fl.replaceChildren();
 const sel=(key,items,label)=>{const s=opt(el('select'),items,label,f[key]);s.onchange=()=>{f[key]=s.value;draw()};s.setAttribute('aria-label',label);fl.append(s)};
 sel('category',fc.categories.map(([id,l,c])=>[id,l+(c?' ('+c+')':'')]),'모든 카테고리');
 sel('sort',[['new','신규 등록순'],['name','이름순'],['recent','최근 사용순']],'기본 순서');
 if(fc.colors.length)sel('color',fc.colors.map(([v,c])=>[v,(B.COLOR_FAMILIES.find(x=>x[0]===v)||[,v])[1]+' ('+c+')']),'색상');
 if(fc.moods.length)sel('mood',fc.moods.map(([v,c])=>[v,v+' ('+c+')']),'분위기');
 if(fc.seasons.length)sel('season',fc.seasons.map(([v,c])=>[v,v+' ('+c+')']),'계절');
 if(fc.uses.length)sel('use',fc.uses.map(([v,c])=>[v,v+' ('+c+')']),'용도');
 if(fc.transparencyKnown)sel('transparency',[['yes','투명 배경'],['no','배경 있음']],'배경 투명도');
 for(const [k,n] of [['favoritesOnly','★ 즐겨찾기'],['recentOnly','최근 사용'],['showHidden','숨긴 자산']]){const b=btn(n,()=>{f[k]=!f[k];if(k==='showHidden')dirty=true;draw()},'dock-chip');b.setAttribute('aria-pressed',String(f[k]));fl.append(b)}
 const grid=dock.querySelector('.dock-grid');grid.replaceChildren();observer?.disconnect();
 if(f.source==='legacy'){cols.replaceChildren();fl.replaceChildren();drawDecorations(grid);return}
 current=B.filter(index,{...f,source:f.source||'',favorites:favs(),recent:recent(),sort:f.sort||(f.recentOnly?'recent':'')});shown=0;
 if(!current.length){const col=f.collection&&!f.collection.startsWith('my:')?P.colLabel(f.collection):'';
  grid.append(el('p','dock-empty',col?'「'+col+'」 컬렉션에는 아직 등록된 디자인이 없습니다. 캡틴이 승인한 디자인이 JDAL 패키지로 들어오면 이곳에 표시됩니다.':index.length?'조건에 맞는 디자인이 없습니다.':'아직 등록된 디자인이 없습니다. 「패키지 가져오기」로 승인된 JDAL 디자인을 가져오거나 「내 이미지 등록」으로 개인 이미지를 추가하세요.'));return}
 more(grid);drawBackground();
}
function more(grid){
 const end=Math.min(current.length,shown+CHUNK);for(let i=shown;i<end;i++)grid.append(card(current[i].a));shown=end;
 if(shown<current.length){const s=el('div','dock-more','더 보기 ('+(current.length-shown)+')');grid.append(s);s.onclick=()=>{s.remove();more(grid)};
  if('IntersectionObserver' in window){observer=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){observer.disconnect();s.remove();more(grid)}},{root:grid.parentElement});observer.observe(s)}}
}
function card(m){
 const c=el('div','dock-card');c.setAttribute('role','listitem');c.draggable=true;c.dataset.id=m.id;c.title=m.name;
 const im=el('img');im.loading='lazy';im.decoding='async';im.alt='';im.src=m.thumb||S.url(m.id)||'';
 const fav=favs().includes(m.id);c.append(el('span','dock-thumb'),el('span','dock-name',(fav?'★ ':'')+m.name));c.firstChild.append(im);
 const add=btn('추가',e=>{e.stopPropagation();place(m,'center')},'dock-add');add.setAttribute('aria-label',m.name+' 추가');c.append(add);
 c.onclick=()=>detail(m.id);c.ondragstart=e=>{e.dataTransfer.setData('application/x-nb-asset',m.id);e.dataTransfer.setData('text/plain',m.name);e.dataTransfer.effectAllowed='copy'};
 return c;
}
function place(m,preset){
 if(!m){toast('자산을 찾을 수 없습니다.');return}
 if(preset==='full'||m.category==='paper'&&preset==='center'){setBackground(m,'cover');return}
 const [cw,ch]=U().contentDims(),q={id:uid(),type:'asset',...B.place(m.width/m.height,cw,ch,preset),label:'',text:'',font:3.5,asset:{id:m.id},angle:0,opacity:1};
 if(page().blocks.length>=500){toast('영역은 최대 500개까지 추가할 수 있습니다.');return}
 if(U().edit(p=>{p.blocks.push(q)},q.id)){touchRecent(m.id);toast(m.name+' 추가')}
}
function placeAt(m,fx,fy){const [cw,ch]=U().contentDims(),q={id:uid(),type:'asset',...B.placeAt(m.width/m.height,cw,ch,fx,fy),label:'',text:'',font:3.5,asset:{id:m.id},angle:0,opacity:1};if(U().edit(p=>{p.blocks.push(q)},q.id)){touchRecent(m.id);toast(m.name+' 배치')}}
function setBackground(m,fit){if(U().edit(p=>{p.paperAsset={id:m.id,opacity:1,fit,posX:50,posY:50}})){touchRecent(m.id);toast(m.name+' 배경 적용');drawBackground()}}
/* drag from the dock onto the paper */
document.addEventListener('dragover',e=>{if(e.dataTransfer?.types?.includes('application/x-nb-asset')&&e.target.closest?.('#paper')){e.preventDefault();e.dataTransfer.dropEffect='copy'}});
document.addEventListener('drop',e=>{const id=e.dataTransfer?.getData('application/x-nb-asset');if(!id)return;const paper=e.target.closest?.('#paper');if(!paper)return;e.preventDefault();const box=(paper.querySelector('.content')||paper).getBoundingClientRect(),m=S.get(id);if(!m)return;
 placeAt(m,Math.min(1,Math.max(0,(e.clientX-box.left)/box.width)),Math.min(1,Math.max(0,(e.clientY-box.top)/box.height)))});
function detail(id){
 const m=S.get(id);if(!m)return;detailId=id;const d=dock.querySelector('.dock-detail'),g=dock.querySelector('.dock-grid');d.hidden=false;g.hidden=true;d.replaceChildren();
 const src=S.sourceOf(id),j=m.jdal,fav=favs().includes(id);
 const view=el('div','dock-preview bg-'+bg),img=el('img');img.alt=m.name;img.src=S.url(id)||m.thumb||'';view.append(img);
 const paperColor=page().background||'#ffffff';if(bg==='paper')view.style.background=paperColor;
 const bgs=el('div','dock-bgs');for(const [v,n] of [['white','흰색'],['dark','어두운색'],['checker','체크무늬'],['paper','현재 배경색']]){const b=btn(n,()=>{bg=v;detail(id)},'dock-chip');b.setAttribute('aria-pressed',String(bg===v));bgs.append(b)}
 const head=el('div','dock-detail-head');head.append(btn('← 목록',()=>{d.hidden=true;g.hidden=false;detailId=null}),btn(fav?'★ 즐겨찾기':'☆ 즐겨찾기',()=>{updateStudio(n=>{const s=new Set(n.assetFavorites||[]);s.has(id)?s.delete(id):s.add(id);n.assetFavorites=[...s].slice(0,500)});detail(id)}));
 d.append(head,view,bgs,el('h3','',m.name));
 const presets=el('div','dock-presets');for(const [v,n] of B.PRESETS)presets.append(btn(n,()=>place(m,v)));
 const acts=el('div','rowbtn');acts.append(btn('페이지에 추가',()=>place(m,'center'),'primary'),btn('배경 · 채우기',()=>setBackground(m,'cover')),btn('배경 · 맞추기',()=>setBackground(m,'contain')));
 d.append(acts,el('p','dock-label','배치 위치'),presets);
 const rows=[['자산 출처',sourceName[src]],['자산 ID',j?j.assetId+' ('+j.version+')':m.id],['컬렉션',j?(j.collections.map(c=>P.colLabel(c)).join(', ')||'-'):(m.collection||'-')],['카테고리',P.catLabel(P.browseCategory(m))],
  ['해상도',m.mime==='image/svg+xml'?'벡터 (SVG)':m.width+' × '+m.height+' px · A5 전체 폭 '+Math.round(S.dpiAt(m,148,148*m.height/m.width))+' DPI'],['투명 배경',j?(j.transparency?'있음':'없음'):'확인 정보 없음'],
  ['이용 조건',j?(j.usage||'-')+' · 상업 이용 '+({ALLOWED:'가능',NOT_ALLOWED:'불가',UNVERIFIED:'미확인'}[j.commercial]):(m.license.note||'개인 이미지 — 권리는 등록한 사람이 확인')],
  ['승인',src==='official'?'캡틴 승인 '+(j.approvedBy||'')+' · 권리 검증 완료':src==='user'?(m.status==='approved'?'내 사용 확인됨 (공식 승인 아님)':'공식 승인·권리 검증 없음'):'앱 기본 자산'],
  ...(j&&j.mood.length?[['분위기',j.mood.join(', ')]]:[]),...(j&&j.seasonal.length?[['계절',j.seasonal.join(', ')]]:[]),...(j&&j.uses.length?[['용도',j.uses.join(', ')]]:[]),...(m.tags?.length?[['태그',m.tags.join(', ')]]:[]),
  ['사용 중',U().usedCount(id)+'곳 (현재 바인더)']];
 const dl=el('div','asset-meta');for(const [k,v] of rows)dl.append(el('span','',k),el('span','',v));d.append(dl);
 if(src==='user')d.append(personalEditor(m));
 if(src==='official'){const h=btn(m.hidden?'숨김 해제':'목록에서 숨기기',async()=>{await S.update(id,{hidden:!m.hidden});toast(m.hidden?'다시 표시합니다.':'숨겼습니다. 이미 배치한 곳은 그대로 표시됩니다.');detail(id)});d.append(h,el('p','hint','공식 디자인의 원본과 승인 정보는 JDAL에서 관리합니다. 앱에서는 숨김만 할 수 있습니다.'))}
}
function personalEditor(m){
 const box=el('div','dock-edit'),name=el('input'),coll=el('input'),tags=el('input');name.value=m.name;coll.value=m.collection||'';tags.value=(m.tags||[]).join(', ');coll.placeholder='내 컬렉션 이름';tags.placeholder='태그 (쉼표로 구분)';
 const [cl,cs]=selector('분류',S.CATEGORIES.map(c=>[c[0],c[1]]),m.category),lab=(t,i)=>{const l=el('label','',t);l.append(i);return l};
 const save=btn('저장',async()=>{try{await S.update(m.id,{name:name.value.trim().slice(0,80)||m.name,collection:coll.value.trim().slice(0,60),category:cs.value,tags:tags.value.split(',').map(x=>x.trim()).filter(Boolean).slice(0,20).map(x=>x.slice(0,30))});toast('저장했습니다.');detail(m.id)}catch(e){toast(e.message)}},'primary');
 const del=btn('삭제',async()=>{const n=U().usedCount(m.id);if(n){if(confirm('현재 바인더의 '+n+'곳에서 사용 중입니다. 삭제하면 그 자리에 "자산 없음"이 표시됩니다.\n삭제 대신 목록에서 숨길까요? (확인 = 숨기기, 취소 = 아무것도 하지 않음)')){await S.update(m.id,{hidden:true});toast('숨겼습니다. 배치한 곳은 그대로 유지됩니다.');detail(m.id)}return}
  if(!confirm('「'+m.name+'」을(를) 삭제할까요? 원본이 브라우저 저장소에서 지워집니다.'))return;try{await S.remove(m.id);toast('삭제했습니다.');dock.querySelector('.dock-detail').hidden=true;dock.querySelector('.dock-grid').hidden=false;draw()}catch(e){toast(e.message)}},'danger');
 const hide=btn(m.hidden?'숨김 해제':'숨기기',async()=>{await S.update(m.id,{hidden:!m.hidden});detail(m.id)});
 const r=el('div','rowbtn');r.append(save,hide,del);box.append(el('h3','','내 디자인 정보'),lab('이름',name),cl,lab('내 컬렉션',coll),lab('태그',tags),r);return box;
}
/* current page background controls */
function drawBackground(){const box=dock?.querySelector('.dock-bg');if(!box)return;box.replaceChildren();const pa=page().paperAsset;if(!pa)return;const m=S.get(pa.id);
 box.append(el('strong','','현재 배경: '+(m?m.name:'자산 없음')));
 const [fl,fs]=selector('채우기 방식',[['cover','채우기 (페이지 가득)'],['contain','맞추기 (전체 보이기)'],['tile','바둑판 반복']],pa.fit||'cover');fs.onchange=()=>{U().edit(p=>{p.paperAsset={...p.paperAsset,fit:fs.value}});drawBackground()};
 const slider=(label,key,min,max,val)=>{const l=el('label','',label),r=el('input');r.type='range';r.min=min;r.max=max;r.value=val;r.onchange=()=>{U().edit(p=>{p.paperAsset={...p.paperAsset,[key]:key==='opacity'?Number(r.value)/100:Number(r.value)}});drawBackground()};l.append(r);return l};
 box.append(fl,slider('가로 위치','posX',0,100,pa.posX??50),slider('세로 위치','posY',0,100,pa.posY??50),slider('표시 강도 '+Math.round(pa.opacity*100)+'%','opacity',5,100,Math.round(pa.opacity*100)),btn('배경 제거',()=>{U().edit(p=>{delete p.paperAsset});drawBackground()},'danger'))}
/* ---------------- JDAL package import ---------------- */
function openImport(){
 const body=openStudio('공식 디자인 패키지 가져오기','Jude Design Asset Library에서 만든 NoteBinder 패키지(ZIP)를 검사한 뒤 등록합니다. 원본은 바꾸지 않고, 하나라도 문제가 있으면 아무것도 등록하지 않습니다.');
 const file=el('input');file.type='file';file.accept='.zip,application/zip';const status=el('div','import-status'),bar=el('progress');bar.max=1;bar.value=0;bar.hidden=true;const out=el('div','import-out');
 const steps=['패키지 선택','파일 구조 검사','매니페스트 검사','SHA-256 검증','이미지 형식 검사','해상도 확인','승인·권리 정보 확인','중복 자산 확인','가져오기 미리보기','사용자 확인','최종 등록'];
 body.append(el('ol','import-steps',''),file,bar,status,out);steps.forEach(s=>body.querySelector('.import-steps').append(el('li','',s)));
 file.onchange=async()=>{const fl=file.files?.[0];out.replaceChildren();if(!fl)return;bar.hidden=false;
  try{if(fl.size>S.LIMITS.raster*16)throw Error('패키지가 너무 큽니다 (400MB 이하).');const est=await S.storageEstimate();if(est&&est.quota&&est.usage+fl.size*2.2>est.quota)throw Error('브라우저 저장 공간이 부족합니다 (사용 '+Math.round(est.usage/1048576)+'MB / 한도 '+Math.round(est.quota/1048576)+'MB).');
   const u8=new Uint8Array(await fl.arrayBuffer()),res=await P.inspect(u8,{existing:S.existingIndex(),packageName:fl.name,onProgress:(v,t)=>{bar.value=v*.6;status.textContent=t}});
   if(!res.ok){status.textContent='등록하지 않았습니다 — 문제 '+res.errors.length+'건';const ul=el('ul','import-errors');res.errors.slice(0,40).forEach(x=>ul.append(el('li','',x)));out.append(ul);return}
   status.textContent='검사 통과 · 새로 등록 '+res.summary.add+'개 · 이미 있음 '+res.summary.duplicate+'개';
   if(res.warnings.length){const ul=el('ul','import-warn');res.warnings.forEach(x=>ul.append(el('li','',x)));out.append(ul)}
   const pv=el('div','import-preview');const tmp=[];for(const it of res.items){const u=URL.createObjectURL(new Blob([it.bytes],{type:it.meta.mime}));tmp.push(u);const c=el('div','import-item'+(it.action==='duplicate'?' dup':''));const i=el('img');i.src=u;i.alt='';c.append(i,el('strong','',it.meta.name),el('small','',it.meta.jdal.assetId+' · '+P.catLabel(it.meta.jdal.category)+(it.action==='duplicate'?' · 이미 있음':'')));pv.append(c)}out.append(pv);
   const go=btn(res.summary.add?'확인 — '+res.summary.add+'개 등록':'새로 등록할 자산 없음',async()=>{go.disabled=true;try{const ids=await S.addOfficial(res.items,(v,t)=>{bar.value=.6+v*.4;status.textContent=t});bar.value=1;status.textContent=ids.length+'개 등록 완료';tmp.forEach(u=>URL.revokeObjectURL(u));toast('공식 디자인 '+ids.length+'개를 등록했습니다.');f.source='official';dirty=true;closeStudio();toggle(true)}catch(e){status.textContent='등록 실패 — 아무것도 등록하지 않았습니다: '+(e.message||'');go.disabled=false}},'primary');go.disabled=!res.summary.add;out.append(go);
  }catch(e){status.textContent=e.message||'패키지를 읽지 못했습니다.'}};
}
/* 꾸미기 장식: the app's built-in code-drawn decorations (stickers, tape, frames, seals ...), placed with one tap */
function drawDecorations(grid){
 const UI=window.NBDecorationUI,D=window.NBDecoration;if(!UI||!D){grid.append(el('p','dock-empty','꾸미기 장식을 불러오지 못했습니다.'));return}
 const q=(f.q||'').trim().toLowerCase(),items=UI.catalog().filter(i=>!q||i.name.toLowerCase().includes(q));
 if(!items.length){grid.append(el('p','dock-empty','조건에 맞는 꾸미기 장식이 없습니다.'));return}
 for(const [tab,label] of D.tabs){const list=items.filter(i=>(i.tab||i.category)===tab);if(!list.length)continue;
  grid.append(el('h4','dock-deco-head',label+' '+list.length));
  for(const item of list){const b=el('button','dock-deco');b.type='button';b.title=item.name+' 추가';b.setAttribute('aria-label',item.name+' 추가');
   const c=el('canvas','dock-deco-sample'),wide=item.category==='tape'||item.category==='highlight'||item.category==='divider',w=wide?96:Math.min(96,72*(item.ratio||1)),h=wide?(item.category==='divider'?24:18):w/(item.ratio||1);
   try{D.drawCanvas(c,{id:item.id,color:item.color,angle:0,opacity:1},w,h)}catch{}
   b.append(c,el('span','',item.name));b.onclick=()=>UI.add(item);grid.append(b)}}
}
/* personal images export: originals + manifest (no approval or rights claims added) */
async function exportPersonal(){
 const mine=S.list({source:'user',hidden:true});if(!mine.length){toast('내보낼 개인 이미지가 없습니다.');return}
 const files=[],man=[];for(const m of mine){const r=await S.originalBytes(m.id);if(!r)continue;const name='images/'+m.id+'.'+S.FORMATS[m.mime];files.push({name,data:r.bytes});man.push({id:m.id,file:name,name:m.name,category:m.category,collection:m.collection||'',tags:m.tags||[],mime:m.mime,width:m.width,height:m.height,sha256:m.sha256||'',license:m.license,userStatus:m.status,hidden:!!m.hidden,addedAt:m.addedAt||''})}
 files.unshift({name:'personal-manifest.json',data:new TextEncoder().encode(JSON.stringify({app:'NoteBinder Studio',kind:'personal-design-export',note:'개인 이미지입니다. 공식 승인·권리 검증 정보가 아닙니다.',exportedAt:new Date().toISOString(),assets:man},null,2))});
 const zip=NBZip.write(files),u=URL.createObjectURL(new Blob([zip],{type:'application/zip'})),a=el('a');a.href=u;a.download='notebinder-my-designs-'+new Date().toISOString().slice(0,10)+'.zip';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),15000);toast('개인 이미지 '+man.length+'개를 내보냈습니다.');
}
window.NBAssetGallery={toggle,draw,detail,place,placeAt,openImport,exportPersonal,touchRecent,state:()=>({filters:{...f},shown,total:current.length,index:index.length})};
})();
