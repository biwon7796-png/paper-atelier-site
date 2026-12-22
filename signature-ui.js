/* PA-COMPLETE-TEMPLATE-AND-SIMPLE-UX-01 — 완성 디자인 갤러리 (디자인 만들기 첫 화면 + 제작물별 화면).
   ① 완성된 디자인 고르기 → ② 문구·사진 바꾸기 → ③ 편집 화면(미리보기·인쇄·PDF·이미지는 기존 「출력」 메뉴).
   Uses the shared editor; no separate editor is built. Preferences: favourites and recent designs only. */
(function(){
'use strict';
if(typeof document==='undefined'||!window.NBSignature||typeof openStudio!=='function')return;
const S=window.NBSignature,KEY='pa-signature-prefs';
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
/* v1 design ids (PA-COMPLETE-TEMPLATE) → their upgraded successors, so favourites and recent lists carry over */
const RENAMED={'sig-card-thanks-lily':'sig-card-thanks-botanical','sig-card-congrats-bright':'sig-card-congrats-luxury','sig-letter-river':'sig-letter-watercolor','sig-env-xmas':'sig-env-square-botanical'};
const mig=a=>[...new Set(a.filter(x=>typeof x==='string').map(x=>RENAMED[x]||x))];
const prefs=()=>{try{const p=JSON.parse(localStorage.getItem(KEY)||'{}');return {fav:Array.isArray(p.fav)?mig(p.fav).slice(0,200):[],recent:Array.isArray(p.recent)?mig(p.recent).slice(0,20):[]}}catch{return {fav:[],recent:[]}}};
const savePrefs=p=>{try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}};
const preview=(id,n=1)=>'assets/signature/'+id+'-'+n+'.webp';
const pagesOf=d=>d.pages(()=>'x').length;
function thumb(d,n=1,big=false){const f=mk('figure','sig-thumb'+(big?' big':''));const [w,h]=NBLetterCard.dims(d.sheet);f.style.aspectRatio=w+'/'+h;const im=mk('img');im.loading='lazy';im.decoding='async';im.alt=d.name+(n>1?' '+n+'쪽':'');im.src=preview(d.id,n);im.onerror=()=>{im.remove();f.classList.add('noimg');f.append(mk('span','sig-noimg',d.kind))};f.append(im);return f}
function card(d,onOpen){const p=prefs(),fav=p.fav.includes(d.id);const c=mk('div','sig-card');c.dataset.sig=d.id;
 const open=mk('button','sig-open');open.type='button';open.setAttribute('aria-label',d.name+' 열기');open.append(thumb(d),mk('strong','',d.name),mk('span','sig-meta',(d.sub||d.kind)+' · '+d.collection),mk('span','sig-size',NBLetterCard.dims(d.sheet).join('×')+'mm'+(pagesOf(d)>1?' · '+pagesOf(d)+'면':'')));open.onclick=()=>onOpen(d);
 const star=mk('button','sig-fav'+(fav?' on':''),fav?'★':'☆');star.type='button';star.setAttribute('aria-pressed',String(fav));star.setAttribute('aria-label',fav?'즐겨찾기 해제':'즐겨찾기');
 star.onclick=e=>{e.stopPropagation();const q=prefs();q.fav=q.fav.includes(d.id)?q.fav.filter(x=>x!==d.id):[d.id,...q.fav];savePrefs(q);const on=q.fav.includes(d.id);star.classList.toggle('on',on);star.textContent=on?'★':'☆';star.setAttribute('aria-pressed',String(on))};
 c.append(open,star);return c}
/* ① gallery */
function gallery(body,{product}={}){
 const sec=mk('section','sig-gallery');sec.id='sigGallery';
 const head=mk('div','sig-head');head.append(mk('h3','ux-step',product?'완성 디자인 · '+product.title:'완성 디자인으로 시작하기'),mk('p','sig-lead','문구와 사진만 바꾸면 바로 인쇄할 수 있는 디자인입니다.'));sec.append(head);
 let list=S.DESIGNS.filter(d=>!product||d.product===product.id);if(!list.length)return;
 const PN={card:'카드',letter:'편지지',envelope:'봉투',poster:'포스터',brochure:'브로셔',postcard:'엽서·디지털'};
 const state={f:'all',col:'',occ:'',q:''};const grid=mk('div','sig-grid');
 const chips=mk('div','sig-chips');chips.setAttribute('role','tablist');chips.setAttribute('aria-label','완성 디자인 분류');
 const opts=[['all','전체'],['fav','즐겨찾기'],...(product?[]:Object.keys(PN).filter(k=>list.some(d=>d.product===k)).map(k=>['prod:'+k,PN[k]]))];
 const tools=mk('div','sig-tools');const sel=(label,items)=>{const l=mk('label','sig-sel');l.append(mk('span','',label));const x=mk('select');x.append(new Option('전체',''));for(const v of items)x.append(new Option(v,v));l.append(x);tools.append(l);return x};
 const colSel=sel('컬렉션',S.FILTERS.collection.filter(c=>list.some(d=>d.collection===c)));const occSel=sel('용도',S.FILTERS.occasion.filter(o=>list.some(d=>d.occasion.includes(o))));
 const q=mk('input','sig-search');q.type='search';q.placeholder='용도·이름 검색 (예: 성탄, 초대)';q.setAttribute('aria-label','완성 디자인 검색');tools.append(q);
 const draw=()=>{grid.replaceChildren();const p=prefs();let L=list;const f=state.f;
  if(f==='fav')L=L.filter(d=>p.fav.includes(d.id));else if(f.startsWith('prod:'))L=L.filter(d=>d.product===f.slice(5));
  if(state.col)L=L.filter(d=>d.collection===state.col);if(state.occ)L=L.filter(d=>d.occasion.includes(state.occ));
  if(state.q){const t=state.q.toLowerCase();L=L.filter(d=>[d.name,d.kind,d.sub||'',d.collection,d.mood,...d.occasion].join(' ').toLowerCase().includes(t))}
  if(!L.length)grid.append(mk('p','ux-muted',f==='fav'?'즐겨찾기한 디자인이 없습니다. 카드의 ☆를 누르세요.':'해당하는 디자인이 없습니다.'));for(const d of L)grid.append(card(d,detail));
  for(const b of chips.children){const on=b.dataset.f===f;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on))}};
 colSel.onchange=()=>{state.col=colSel.value;draw()};occSel.onchange=()=>{state.occ=occSel.value;draw()};q.oninput=()=>{state.q=q.value.trim();draw()};
 for(const [id,l] of opts){const b=mk('button','sig-chip',l);b.type='button';b.dataset.f=id;b.setAttribute('role','tab');b.onclick=()=>{state.f=id;draw()};chips.append(b)}
 const rec=prefs().recent.map(id=>S.DESIGNS.find(d=>d.id===id)).filter(d=>d&&(!product||d.product===product.id)).slice(0,4);
 if(rec.length&&!product){const r=mk('div','sig-recent');r.append(mk('span','sig-recent-t','최근 사용'));for(const d of rec){const b=mk('button','ux-chip',d.name);b.type='button';b.onclick=()=>detail(d);r.append(b)}sec.append(r)}
 sec.append(chips,tools,grid);draw();body.append(sec)}
/* placed size (mm) of the block that carries a field, for fitting replacement photos */
function boxMm(d,key){const [W,H]=NBLetterCard.dims(d.sheet);for(const p of d.pages(()=>'x'))for(const b of p.blocks)if(b&&b.field===key)return [W*b.w/100,H*b.h/100,b.fit||'cover'];return [W,H,'cover']}
/* ② detail: big preview of every face, rights, words/photo form */
function detail(d){
 const body=openStudio(d.name,'② 문구와 사진을 바꾸고 「이 디자인으로 만들기」를 누르면 편집 화면이 열립니다. 지금 작업은 내 서재에 보존됩니다.');
 const n=pagesOf(d);const faces=mk('div','sig-faces');const names=d.spread?['바깥면','안쪽면']:n>1?['앞면','뒷면']:['디자인'];
 for(let i=1;i<=n;i++){const f=mk('div','sig-face');const t=thumb(d,i,true);t.tabIndex=0;t.setAttribute('role','button');t.setAttribute('aria-label',names[i-1]+' 크게 보기');t.onclick=t.onkeydown=e=>{if(e.type==='keydown'&&e.key!=='Enter'&&e.key!==' ')return;zoom(d,i)};f.append(t,mk('span','sig-face-t',names[i-1]||i+'쪽'));faces.append(f)}
 body.append(faces);
 const info=mk('div','sig-info');const [w,h]=NBLetterCard.dims(d.sheet);info.append(mk('p','',d.desc),mk('p','sig-spec',w+'×'+h+'mm · '+(d.print||NBLetterCard.byId(d.id)?.print||'')));
 const R=S.rightsOf(d.id,id=>window.NBAssetStore?.get?.(id));const lab={'free-stock':'무료 이용 사진','cc0':'CC0','public-domain':'퍼블릭 도메인','ai-generated':'승인 디자인 자산(AI 생성)'};
 info.append(mk('p','sig-spec','컬렉션 '+d.collection+' · '+(S.LAYOUT_NAMES[d.layout]||'')+' · '+d.mood));
 if(R.status==='no-image')info.append(mk('p','sig-rights','사진 없이 글자와 선으로만 만든 디자인입니다.'));
 else{info.append(mk('p','sig-rights','이미지: '+R.items.map(x=>x.name+' ('+(lab[x.type]||'확인 필요')+')').join(', ')));
  info.append(mk('p','sig-rights'+(R.status==='HOLD'?' hold':''),R.status==='HOLD'?'개인·교회 내부 인쇄에 사용할 수 있습니다. 판매용 인쇄물은 이미지의 상업적 사용 권리가 확인되기 전까지 보류(HOLD)입니다.':'판매용 인쇄물은 각 이미지의 이용 조건을 확인하세요.'))}
 if(/엠보스|양각|금박|골드|활판|레터프레스|Emboss|Letterpress|Luxury/.test(d.desc+d.collection))info.append(mk('p','sig-rights','양각·금박·활판 느낌은 인쇄로 표현한 시각 효과이며 실제 후가공이 아닙니다.'));
 body.append(info);
 /* form: sample wording prefilled */
 const sample={};for(const p of d.pages(()=>'x'))for(const b of p.blocks)if(b&&b.field&&b.type==='text'&&!(b.field in sample))sample[b.field]=b.text;
 const form=mk('div','sig-form');const vals={};const pending=new Set();const go=mk('button','primary','이 디자인으로 만들기');go.type='button';
 for(const [key,label] of d.fields){if(/^photo/.test(key)){const l=mk('label','studio-field');l.append(mk('span','',label+' (선택)'));const inp=mk('input');inp.type='file';inp.accept='image/png,image/jpeg,image/webp';inp.dataset.key=key;
   /* phone photos are fitted to the photo box (about 300 ppi) before use: an unfitted large photo overflowed browser
      storage and the design did not open */
   const box=boxMm(d,key);inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;pending.add(key);go.disabled=true;go.textContent='사진 준비 중…';
    try{const r=await NBImagePaste.fitImage(f,{wmm:box[0],hmm:box[1],fit:box[2]});const src=r.src;if(!/^data:image\/(png|jpeg|webp);base64,/.test(src))throw Error('PNG·JPG·WebP 사진만 사용할 수 있습니다.');vals[key]={image:src};toast('사진을 바꿀 준비가 되었습니다.'+(r.ppi?' ('+NBImagePaste.ppiNote(r.ppi)+')':''))}
    catch(e){inp.value='';delete vals[key];toast(e.message||'사진을 읽지 못했습니다.')}finally{pending.delete(key);if(!pending.size){go.disabled=false;go.textContent='이 디자인으로 만들기'}}};l.append(inp);form.append(l);continue}
  if(!(key in sample))continue;const l=mk('label','studio-field');l.append(mk('span','',label));const long=sample[key].length>40||sample[key].includes('\n');const inp=mk(long?'textarea':'input');if(long)inp.rows=Math.min(7,Math.max(2,Math.ceil(sample[key].length/38)));inp.value=sample[key];inp.dataset.key=key;inp.oninput=()=>{vals[key]=inp.value};l.append(inp);form.append(l)}
 body.append(mk('h3','ux-step','문구·사진 바꾸기'),form);
 const act=mk('div','studio-actions');go.onclick=()=>{if(pending.size){toast('사진을 준비하고 있습니다. 잠시 후 다시 눌러 주세요.');return}create(d.id,vals)};
 const back=mk('button','ux-back','← 다른 디자인 보기');back.type='button';back.onclick=()=>window.NBUX?.openDesignFlow?.();act.append(go,back);body.append(act)}
function zoom(d,i){const dlg=mk('div','sig-zoom');dlg.setAttribute('role','dialog');dlg.setAttribute('aria-label',d.name+' 크게 보기');const im=mk('img');im.src=preview(d.id,i);im.alt=d.name;const x=mk('button','sig-zoom-x','닫기');x.type='button';const close=()=>dlg.remove();x.onclick=close;dlg.onclick=e=>{if(e.target===dlg)close()};dlg.addEventListener('keydown',e=>{if(e.key==='Escape')close()});dlg.append(im,x);document.body.append(dlg);x.focus()}
/* ③ create through the existing layout path; signature designs never get an extra decoration set */
function create(id,vals={}){const l=NBLetterCard.byId(id),d=S.DESIGNS.find(x=>x.id===id);if(!l||!d)return false;
 const b0=defaults();b0.pages=[makePage('blank')];b0.active=b0.pages[0].id;let next;try{next=NBLetterCard.apply(b0,id,uid,fmtDate,{legacy:true})}catch(e){toast(e.message);return false}
 next.pages=S.fill(next.pages.slice(1),vals);next.active=next.pages[0].id;next.name=d.name;next.sigId=id;next.custom=JSON.parse(JSON.stringify(state.custom||[]));
 if(!loadProject(next,{copy:true})){toast('저장 공간이 부족해 디자인을 열지 못했습니다. 사진을 줄이거나 내 서재에서 쓰지 않는 작업을 정리한 뒤 다시 시도해 주세요.');return false}const p=prefs();p.recent=[id,...p.recent.filter(x=>x!==id)].slice(0,20);savePrefs(p);
 if(typeof closeStudio==='function')closeStudio();window.NBUX?.hideHome?.();window.NBUX?.showFlow?.('design');toast('「'+d.name+'」을 만들었습니다. 글자나 사진을 두 번 누르면 그 자리에서 바꿀 수 있고, 상단 「출력」에서 인쇄·PDF·이미지로 저장합니다.');return true}
window.NBUX?.registerDesignSection?.((body,{step,product})=>{if(step==='top')gallery(body,{});else if(step==='templates')gallery(body,{product})});
/* before output: list blocks still holding sample wording or ○○ placeholders */
function checkBeforePrint(){const id=state&&state.sigId;const list=S.unreplaced(state,id);return list}
let armed=0;
function guard(e){if(Date.now()<armed)return;let list=[];try{list=checkBeforePrint()}catch{}if(!list.length)return;e.preventDefault();e.stopImmediatePropagation();armed=Date.now()+10000;
 const ex=list.slice(0,3).map(x=>'「'+x.text.replace(/\n/g,' ').slice(0,14)+'」').join(', ');toast('견본 문구나 ○○ 자리표시가 '+list.length+'곳 남아 있습니다 ('+ex+(list.length>3?' 외':'')+'). 고친 뒤 출력하거나, 그대로 출력하려면 한 번 더 누르세요.')}
for(const id of ['print','commercialPrint']){const b=document.getElementById(id);if(b)b.addEventListener('click',guard,true)}
window.NBSignatureUI={gallery,detail,create,zoom,prefs,checkBeforePrint};
})();
