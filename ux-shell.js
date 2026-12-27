/* NB-UX-SIMPLIFICATION-01: purpose-first shell over the existing editor.
   - Home: 디자인 만들기 · 원고로 책 만들기 · 내 서재 (+ 이어서 작업하기: 디자인과 책, 추천 템플릿). Unavailable purposes are not rendered.
   - Top bar: 홈 · 내 서재 | 저장 · 미리보기 · 출력▾ | 관리 도구. Original buttons are kept (stashed) and driven by proxies,
     so every existing handler, id and shortcut keeps working.
   - Basic / advanced: advanced controls are tagged and hidden with one switch (remembered). Nothing is removed.
   - Admin tools are a convenience menu only; supply and permissions are enforced by the server policy (cloud/), not by hiding.
   Extension points: NBUX.registerPurpose / registerOutput / registerAdmin (future publishing features plug in here). */
(function(){
'use strict';
const M=window.NBUXModel,PREF='nb-ux',$id=id=>document.getElementById(id);
const pref=()=>{try{return {advanced:false,start:'home',...JSON.parse(localStorage.getItem(PREF)||'{}')}}catch{return {advanced:false,start:'home'}}};
const setPref=p=>{try{localStorage.setItem(PREF,JSON.stringify({...pref(),...p}))}catch{}};
const purposes=[],outputs=[],admins=[],designSections=[];
const mk=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const button=(text,fn,cls='')=>{const b=mk('button',cls,text);b.type='button';b.onclick=fn;return b};
const proxy=id=>()=>{const b=$id(id);if(b&&!b.disabled)b.click()};

/* ---------------- top bar ---------------- */
const stash=mk('div','ux-stash');stash.hidden=true;stash.id='uxStash';
function buildTop(){
 const top=document.querySelector('header.top');if(!top||top.dataset.ux)return;top.dataset.ux='1';
 for(const id of ['commercialPrint','print','commerce','newBinder','backup','restore'])if($id(id))stash.append($id(id));
 document.body.append(stash);
 const nav=mk('nav','ux-nav');nav.setAttribute('aria-label','이동');
 const home=button('홈',goHome,'ux-navbtn');home.id='uxHomeBtn';
 const brand=$id('brandHome');if(brand)brand.onclick=goHome;
 const lib=$id('library');if(lib){lib.className='ux-navbtn';nav.append(home,lib)}else nav.append(home);
 const main=mk('div','ux-main');main.setAttribute('role','group');main.setAttribute('aria-label','저장·미리보기·출력');
 const sv=button('저장',doSave,'ux-btn');sv.id='uxSave';
 const pv=button('미리보기',()=>openPreview(),'ux-btn');pv.id='uxPreview';
 const out=button('출력',e=>{e.stopPropagation();toggleMenu(out,outputMenu)},'ux-btn primary');out.id='uxOutput';out.setAttribute('aria-haspopup','menu');
 main.append(sv,pv,out);
 const adm=button('관리 도구',()=>openAdmin(),'ux-admin');adm.id='uxAdmin';adm.title='JDAL 가져오기 · 클라우드 · 꾸미기 장식 · 백업·복원 · 시스템 정보';
 const oa=top.querySelector('.output-actions'),ac=top.querySelector('.actions');if(oa)oa.hidden=true;if(ac)ac.hidden=true;
 top.append(nav,main,adm);
}
let openMenu=null;
function toggleMenu(anchor,build){if(openMenu){const was=openMenu.anchor===anchor;closeMenu();if(was)return}
 const m=mk('div','ux-menu');m.setAttribute('role','menu');build(m);document.body.append(m);const r=anchor.getBoundingClientRect();
 m.style.top=(r.bottom+6)+'px';m.style.left=Math.max(8,Math.min(window.innerWidth-m.offsetWidth-8,r.right-m.offsetWidth))+'px';openMenu={el:m,anchor};}
function closeMenu(){if(openMenu){openMenu.el.remove();openMenu=null}}
document.addEventListener('click',e=>{if(openMenu&&!openMenu.el.contains(e.target))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key!=='Escape'||e.isComposing)return;if(openMenu){const a=openMenu.anchor;closeMenu();a.focus?.();return}if($id('uxPreviewView')&&!document.querySelector('dialog[open]')){e.preventDefault();e.stopImmediatePropagation();closePreview()}},true);
const item=(m,title,desc,fn,{adv=false,id=''}={})=>{const b=mk('button','ux-item');b.type='button';b.setAttribute('role','menuitem');if(id)b.id=id;if(adv)b.dataset.uxAdv='1';b.append(mk('strong','',title),mk('small','',desc));b.onclick=()=>{closeMenu();fn()};m.append(b)};
function outputMenu(m){
 item(m,'PDF 저장','인쇄소·보관용 PDF 파일 (300·450·600 DPI)',proxy('commercialPrint'),{id:'uxOutPdf'});
 item(m,'이미지 저장','PNG·JPG 그림 파일 (현재 쪽 또는 모든 쪽 ZIP)',()=>window.NBImageExport?.open(),{id:'uxOutImage'});
 item(m,'바로 인쇄','연결된 프린터로 인쇄 (Ctrl+P)',proxy('print'),{id:'uxOutPrint'});
 item(m,'인쇄 전 검사','넘침·해상도·여백 확인',proxy('preflight'),{adv:true});
 item(m,'상품 스튜디오','판매용 제작물 패키지',proxy('commerce'),{adv:true});
 for(const o of outputs)item(m,o.title,o.desc||'',o.run,{adv:!!o.advanced});
}
function doSave(){const ok=typeof save==='function'?save():false;toast(ok?'저장했습니다. 이 기기에 자동으로도 저장됩니다.':'저장하지 못했습니다 — 관리 도구에서 파일 백업을 해 주세요.')}

/* ---------------- basic / advanced ---------------- */
const tag=(node,v='1')=>{if(node)node.dataset.uxAdv=v};
const labelOf=id=>$id(id)?.closest('label');
function tagAdvanced(){
 ['width','height','mt','mb','ml','mr','gutter','accent','spacing','date'].forEach(id=>tag(labelOf(id)));
 tag(labelOf('mirror'));
 const mt=$id('mt');if(mt){const grid=mt.closest('.two');if(grid)tag(grid)}
 ['decorationDesign','premiumDesign','pageDesignAdvanced','batch','master','preflight','printOptions'].forEach(id=>tag($id(id)));
 tag(document.querySelector('.fill-typography'));tag($id('applyFillStyle'));
 const right=document.querySelector('aside.right');
 if(right&&!$id('uxModeBar')){const bar=mk('div','ux-modebar');bar.id='uxModeBar';const l=mk('label','ux-switch');const cb=mk('input');cb.type='checkbox';cb.id='uxAdvanced';cb.checked=pref().advanced;cb.onchange=()=>setAdvanced(cb.checked);l.append(cb,mk('span','','고급 설정 보기'));bar.append(mk('span','ux-modehint','기본 설정만 보이는 중'),l);right.insertBefore(bar,right.firstChild?.nextSibling||null)}
 /* 오른쪽 섹션 제목을 사용자 용어로 */
 for(const h of document.querySelectorAll('aside.right h3')){const t=h.firstChild&&h.firstChild.nodeType===3?h.firstChild:null;if(!t)continue;const map={'용지 설정':'용지','영역 편집':'기본 배치','글 자동 채우기':'글 넣기','제작 도구':'제작 도구'};if(map[t.textContent.trim()])t.textContent=map[t.textContent.trim()]}
}
const SMART_ADV=['정밀','간격','스타일','반복','페이지 공통','가이드'];
function tagSmart(){const bar=$id('smartBar');if(!bar)return;for(const b of bar.querySelectorAll('button'))if(SMART_ADV.includes(b.textContent.trim()))b.dataset.uxAdv='1';
 const dock=document.querySelector('#assetDock .dock-tools');if(dock)for(const b of dock.querySelectorAll('button'))if(/^(패키지 가져오기|클라우드)$/.test(b.textContent.trim()))b.dataset.uxAdmin='1'}
function setAdvanced(on){setPref({advanced:!!on});document.body.classList.toggle('ux-basic',!on);const cb=$id('uxAdvanced');if(cb)cb.checked=!!on;const h=document.querySelector('.ux-modehint');if(h)h.textContent=on?'모든 설정이 보이는 중':'기본 설정만 보이는 중'}

/* ---------------- home ---------------- */
let homeEl=null;
function card(title,desc,fn,cls=''){const c=mk('button','ux-card '+cls);c.type='button';c.append(mk('strong','',title),mk('span','',desc));c.onclick=fn;return c}
/* PA-EDITORIAL-WORK-RESUME-SAFETY-01: 이어서 작업하기 — designs and books in one list, newest first. Books are read from the
   editor's own store; opening one keeps its id, cover and settings. */
const when=t=>{const d=new Date(t||'');return isNaN(d)?'저장 시각 기록 없음':'마지막 저장 '+d.toLocaleString('ko-KR',{month:'long',day:'numeric',hour:'numeric',minute:'2-digit'})};
function workList(){const box=mk('section','ux-works');box.append(mk('h2','','이어서 작업하기'));const items=[];
 const paper=b=>typeof miniature==='function'&&b?.pages?.[0]?miniature((b.pages.find(p=>p.id===b.active)||b.pages[0]).blocks):null;
 items.push({id:'uxContinue',kind:'디자인 작업',title:state.name||'나의 노트 바인더',at:commitWorkspace.saved?.at||state.updated||'',info:state.pages.length+'쪽',thumb:paper(state),open:()=>hideHome()});
 for(const p of (typeof projectList==='function'?projectList():[]).filter(p=>p.id!==state.projectId))items.push({kind:'디자인 작업',title:p.name||'제목 없음',at:p.binder?.updated||p.updated||'',info:(p.binder?.pages?.length||0)+'쪽',thumb:paper(p.binder),open:()=>{if(typeof loadProject==='function'&&loadProject(p.binder)){hideHome();toast('「'+p.name+'」을 열었습니다.')}}});
 let W={books:[]};try{W=window.NBEdUI?.works?.()||W}catch(e){W={books:[],damaged:true}}
 for(const b of W.books)items.push({book:b,kind:b.kind,title:b.title,at:b.modified,open:()=>{hideHome();if(!NBEdUI.resume(b.id))showHome()}});
 items.sort((a,b)=>String(b.at).localeCompare(String(a.at)));
 if(W.damaged){const d=card('저장된 책 일부를 읽을 수 없습니다','원본은 그대로 보관되어 있습니다. 눌러서 복구 방법을 고르세요.',()=>{hideHome();NBEdUI.open()},'ux-continue ux-work-warn');box.append(d)}
 const list=mk('div','ux-work-list');box.append(list);const FIRST=6;
 const add=x=>{const c=card(x.title,x.kind+(x.info?' · '+x.info:''),x.open,'ux-continue ux-work');if(x.id)c.id=x.id;if(x.book)c.dataset.book=x.book.id;const text=mk('div','ux-work-text');text.append(...c.childNodes,mk('small','',x.book?.unsaved?'아직 저장되지 않음':when(x.at)));const pic=mk('div','ux-work-pic');pic.setAttribute('aria-hidden','true');c.append(pic,text);
  if(x.thumb)pic.append(x.thumb);else if(x.book){pic.append(mk('div','ux-work-paper',x.title.slice(0,24)));NBEdUI.thumb(x.book.doc).then(t=>{if(t)pic.replaceChildren(t)}).catch(()=>{})}list.append(c)};
 items.slice(0,FIRST).forEach(add);if(items.length>FIRST){const more=button('모두 보기 ('+items.length+')',()=>{more.remove();items.slice(FIRST).forEach(add)},'ux-chip');more.id='uxMoreWork';box.append(more)}
 return box}
function showHome(){
 closeMenu();if(typeof closeStudio==='function')closeStudio();
 if(!homeEl){homeEl=mk('section','ux-home');homeEl.id='uxHome';homeEl.setAttribute('aria-label','홈');document.body.append(homeEl)}
 homeEl.replaceChildren();const wrap=mk('div','ux-home-inner');
 const studio=mk('a','ux-studio','Jude Studio 홈');studio.href=STUDIO;studio.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();goStudio()};
 const hero=mk('header','ux-hero');const brand=mk('div','ux-hero-brand');
 const mark=mk('img','ux-hero-icon');mark.src='assets/icon-192.png?v=paper-atelier-1';mark.alt='';mark.width=56;mark.height=56;
 const word=mk('h1','ux-wordmark','Paper Atelier');word.lang='en';
 // Render the wordmark only with its exact face; never flash the default heading.
 if(document.fonts?.load)document.fonts.load('400 84px "PA Home Wordmark"',word.textContent)
  .then(faces=>{if(faces.some(face=>face.family.replace(/["']/g,'')==='PA Home Wordmark'&&face.status==='loaded'))word.classList.add('ux-wordmark-ready')})
  .catch(()=>{}); // The inline WOFF2 has no network dependency; keep other home controls available on decode failure.
 else word.classList.add('ux-wordmark-ready');
 brand.append(mark,word,mk('p','ux-hero-ko','나만의 종이 공방'),mk('span','ux-hero-rule'),mk('p','ux-hero-tag','기록과 마음에 아름다움을 더하다'));
 const fig=mk('figure','ux-hero-art');const art=mk('img');art.src='assets/paper-atelier-hero.jpg?v=paper-atelier-1';art.alt='코튼 노트와 금빛 펜, 밀랍 인장 봉투';art.width=632;art.height=630;art.decoding='async';fig.append(art);
 hero.append(brand,fig);
 const head=mk('div','ux-home-head');head.append(mk('p','ux-pillars','기록 · 디자인 · 인쇄'),mk('h2','ux-home-q','당신의 기록이 작품이 되는 곳'));
 const grid=mk('div','ux-purposes');
 const act={free:()=>openFreeFlow(),design:openDesignFlow,manuscript:openManuscriptFlow,library:()=>{hideHome();if(typeof libraryView==='function')libraryView()}};
 for(const p of [...M.PURPOSES,...purposes].filter(p=>p.available&&!['quick','editorial'].includes(p.id)))grid.append(card(p.title,p.desc,p.open||act[p.id],'purpose-'+p.id));
 const cur=workList();
 const sug=mk('div','ux-suggest');sug.append(mk('h2','','추천 템플릿'));const sl=mk('div','ux-suggest-list');
 for(const [kind,id,name] of [['page','cornell','코넬노트'],['page','bible','성경 연구'],['page','sermon','설교 준비'],['page','reading','깊이 읽는 독서'],['page','weekly','위클리플래너'],['layout','letter-a5','편지지 A5'],['layout','card-a6-half','반 접는 카드'],['layout','envelope-c6','봉투 C6']])sl.append(button(name,()=>createFrom(kind,id,name),'ux-chip'));
 sug.append(sl);
 const foot=mk('label','ux-startpref');const cb=mk('input');cb.type='checkbox';cb.checked=pref().start==='home';cb.onchange=()=>setPref({start:cb.checked?'home':'editor'});foot.append(cb,mk('span','','시작할 때 홈 보기'));
 wrap.append(studio,hero,head,grid,cur,sug,foot);homeEl.append(wrap);homeEl.hidden=false;document.body.classList.add('ux-home-open');lockBack();
}
/* BRAND-HOME-NAVIGATION-01: the brand area (and 홈) save first, then show the home without a page load.
   If saving fails nothing is discarded: the work stays open in this tab and the user decides. */
function goHome(){
 window.NBQuickText?.close?.();
 if(typeof save==='function'&&!save()&&!confirm('변경한 내용을 기기에 저장하지 못했습니다. 작업은 이 탭에 그대로 남아 있지만, 닫거나 새로고침하기 전에 백업해 주세요. 홈으로 이동할까요?'))return;
 showHome();homeEl.tabIndex=-1;homeEl.focus({preventScroll:true});
}
/* Jude Studio home, the page that opens the three apps (JUDE-STUDIO-FINAL-INTEGRATION-01). What is waiting is saved first;
   if saving fails, app.js asks before the page is left (beforeunload). */
const STUDIO='https://jude-studio-1h1.pages.dev/';
function goStudio(){window.NBEdUI?.flush?.();const at=homeEl&&!homeEl.hidden;if(!at&&typeof save==='function')save();location.assign(STUDIO)}
function hideHome(){if(homeEl)homeEl.hidden=true;document.body.classList.remove('ux-home-open');lockBack()}

/* new work = new project; the current binder is kept in 내 서재 (loadProject) */
function newBinder({name,size='A5',orientation='portrait',pages,margin,decorate}){
 const q=defaults();q.name=name;q.size=size;[q.width,q.height]=sizes[size]||sizes.A5;if(orientation==='landscape'){q.orientation='landscape';if(q.width<q.height)[q.width,q.height]=[q.height,q.width]}
 if(margin!=null)q.mt=q.mb=q.ml=q.mr=margin;q.pages=pages||[makePage('blank')];q.active=q.pages[0].id;q.custom=clone(state.custom||[]);
 if(decorate)decorate(q);
 return loadProject(q,{copy:true});
}
/* theme: a decoration set id from NBDecorThemes, 'none' for plain, undefined = the template's recommended set */
function createFrom(kind,id,name,theme){
 let ok=false;const TH=window.NBDecorThemes;if(theme===undefined)theme=TH?TH.recommend(null,kind==='page'?null:id):'none';
 const deco=b=>{if(TH&&theme&&theme!=='none')TH.apply(b,theme,uid)};
 if(kind==='page'){const n=Number(flowQty||1);const pages=[];for(let i=0;i<Math.max(1,Math.min(50,n));i++)pages.push(makePage(id));ok=newBinder({name,pages,decorate:deco})}
 else{const DS=window.NBDesignSystem,sheet=NBLetterCard.layouts.find(l=>l.id===id)?.sheet,[lw,lh]=sheet?NBLetterCard.dims(sheet):[148,210],legacy=(!DS||DS.legacyVisible(studio))&&(!theme||theme==='none'||!!(TH&&TH.keepsFrame(theme,lw,lh)));const base=defaults();base.pages=[makePage('blank')];base.active=base.pages[0].id;
  const next=NBLetterCard.apply(base,id,uid,fmtDate,{legacy});next.pages=next.pages.slice(1);next.active=next.pages[0].id;next.name=name;next.custom=clone(state.custom||[]);deco(next);ok=loadProject(next,{copy:true})}
 if(ok){hideHome();closeStudio();showFlow('design');toast('「'+name+'」을 만들었습니다. 이전 작업은 내 서재에 보존되어 있습니다.')}
}
let flowQty=1;
function openDesignFlow(){
 const body=openStudio('디자인 만들기','① 제작물 → ② 템플릿 → ③ 간편 편집 → ④ 미리보기 → ⑤ 출력');
 for(const f of designSections)try{f(body,{step:'top'})}catch(e){console.warn(e)}
 body.append(mk('h3','ux-step','① 무엇을 만들까요?'));
 /* PA-PRINT-PRODUCT-EXPANSION-01: products grouped by purpose (only implemented products are listed) */
 const cats=window.NBPrintProducts?window.NBPrintProducts.catalog(M.PRODUCTS):[{id:'all',title:'',products:M.PRODUCTS}];
 for(const c of cats){const sec=mk('section','ux-cat');sec.dataset.cat=c.id;if(c.title)sec.append(mk('h4','ux-cat-title',c.title));const grid=mk('div','ux-products');for(const p of c.products)grid.append(card(p.title,p.desc,()=>pickTemplate(p),'product-'+p.id));sec.append(grid);body.append(sec)}
 for(const f of designSections)try{f(body,{step:'products'})}catch(e){console.warn(e)}
}
function pickTemplate(p,themeArg){
 const body=openStudio(p.title+' 템플릿','② 꾸밈과 템플릿을 고르면 배경·장식까지 갖춘 새 작업으로 만들고 편집 화면으로 갑니다. 지금 작업은 내 서재에 보존됩니다.');
 const TH=window.NBDecorThemes,theme=themeArg||(TH?TH.recommend(p.id):'none');
 if(TH){const strip=mk('div','ux-themes');strip.setAttribute('role','radiogroup');strip.setAttribute('aria-label','꾸밈 선택');
  const chip=(id,label,url)=>{const b=mk('button','ux-theme'+(id===theme?' on':''));b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked',String(id===theme));const sw=mk('span','ux-theme-sw');if(url)sw.style.backgroundImage='url("'+url+'")';b.append(sw,mk('span','',label));b.onclick=()=>pickTemplate(p,id);return b};
  strip.append(chip('none','꾸밈 없이',''));for(const t of TH.THEMES)strip.append(chip(t.id,t.name,TH.previewURL(t.id)));
  body.append(mk('h3','ux-step','꾸밈 고르기'),strip)}
 const dress=(mini,w,h)=>{if(!TH||theme==='none')return;const u=TH.previewURL(theme,w,h);if(u){mini.style.backgroundImage='url("'+u+'")';mini.classList.add('themed')}};
 const list=mk('div','ux-templates');
 if(p.kind==='page'){
  const q=mk('label','ux-qty');const inp=mk('input');inp.type='number';inp.min=1;inp.max=50;inp.value=p.id==='planner'?7:1;q.append(mk('span','','처음 만들 쪽 수'),inp);body.append(q);
  for(const d of defs.filter(d=>d.group===p.group)){const c=card(d.name,'',()=>{flowQty=inp.value;createFrom('page',d.id,d.name,theme)},'tpl');const mini=miniature(d.make());dress(mini,148,210);c.prepend(mini);list.append(c)}
 }else{
  for(const l of NBLetterCard.layouts.filter(l=>!l.signature&&(p.ids?p.ids.includes(l.id):l.group===p.group))){const c=card(l.name,l.desc||'',()=>createFrom('layout',l.id,l.name,theme),'tpl');const pg=l.pages(()=>'p');const DS=window.NBDesignSystem;const [w,h]=NBLetterCard.dims(l.sheet);const strip=DS&&(!DS.legacyVisible(studio)||theme!=='none'&&!(TH&&TH.keepsFrame(theme,w,h)));const blocks=strip?DS.stripLegacy(pg[0].blocks,()=>'p'):pg[0].blocks;const mini=miniature(blocks);mini.style.aspectRatio=w+'/'+h;dress(mini,w,h);c.prepend(mini);list.append(c)}
 }
 for(const f of designSections)try{f(body,{step:'templates',product:p})}catch(e){console.warn(e)}
 body.append(mk('h3','ux-step ux-official','공식 템플릿'),list,button('← 제작물 다시 고르기',openDesignFlow,'ux-back'));
}
/* PA-COMPLETE-TEMPLATE-AND-SIMPLE-UX-01: 자유 편집 — blank page or continue the current work (same editor) */
function openFreeFlow(){const body=openStudio('자유 편집','빈 페이지에서 시작하거나 지금 작업을 이어서 엽니다. 어느 쪽이든 같은 편집 화면입니다.');const g=mk('div','ux-products');
 g.append(card('빈 페이지 A5','세로 148×210',()=>{if(newBinder({name:'자유 편집 A5',size:'A5'})){hideHome();closeStudio();showFlow('design')}},'free-a5'),card('빈 페이지 A4','세로 210×297',()=>{if(newBinder({name:'자유 편집 A4',size:'A4'})){hideHome();closeStudio();showFlow('design')}},'free-a4'),card('지금 작업 이어서',(state.name||'나의 노트 바인더')+' · '+state.pages.length+'쪽',()=>{hideHome();closeStudio()},'free-continue'));body.append(g)}
function openManuscriptFlow(){
 if(window.NBQuickPrintUI?.openUnified&&window.NBEdUI)return NBQuickPrintUI.openUnified();
 return openLegacyManuscriptFlow();
}
function openLegacyManuscriptFlow(){
 const body=openStudio('원고로 책 만들기','① 원고 입력 → ② 판형·여백 → ③ 페이지 구성 → ④ 미리보기 → ⑤ 출력. Markdown 원고는 제목·본문·표·인용문을 자동 조판합니다. 일반 글은 기존 페이지 배치를 이용할 수 있습니다.');
 const [nl,name]=field('책 이름 (선택)','');let mdFile=false;
 const tl=mk('label','studio-field','① 원고');const ta=mk('textarea');ta.rows=10;ta.id='uxManuscript';ta.placeholder='원고를 붙여넣으세요. Markdown 제목·표·인용문도 지원합니다.';ta.oninput=()=>mdFile=false;$id('studioDialog').draft=()=>!!ta.value.trim();tl.append(ta);
 const fl=mk('label','studio-field','텍스트 파일에서 불러오기 (.txt · .md)');const fi=mk('input');fi.type='file';fi.accept='.txt,.md,.markdown,text/plain,text/markdown';fi.onchange=async()=>{const f=fi.files?.[0];if(f){if(f.size>5*1024*1024)return toast('파일을 나누어 가져오세요 (5MB 이하).');ta.value=await f.text();mdFile=/\.(md|markdown)$/i.test(f.name)}};fl.append(fi);
 const [sl,size]=selector('② 판형',[['A5','A5 (148×210)'],['B6','B6 (128×182)'],['B5','B5 (182×257)'],['A4','A4 (210×297)']],'A5');
 const [ml,margin]=selector('여백',[['8','좁게 8mm'],['12','보통 12mm'],['20','넓게 20mm']],'12');
 const ll=mk('label','ux-inline');const lines=mk('input');lines.type='checkbox';ll.append(lines,mk('span','','노트 줄에 맞춰 배치 (공책처럼 줄 위에 글)'));
 const [fmt,format]=selector('글 배치 방식',[['auto','자동 감지 (Markdown은 전문 조판)'],['markdown','Markdown 자동 조판'],['plain','일반 글·노트 배치']], 'auto');format.id='uxManuscriptFormat';
 const coverLabel=mk('label','ux-inline'),coverCheck=mk('input');coverCheck.type='checkbox';coverCheck.checked=true;coverLabel.append(coverCheck,mk('span','','표지 추가 (Markdown)'));
 const tocLabel=mk('label','ux-inline'),tocCheck=mk('input');tocCheck.type='checkbox';tocCheck.checked=true;tocLabel.append(tocCheck,mk('span','','자동 목차 추가 (Markdown)'));
 const go=button('③ 페이지 구성하기',()=>{
  const text=ta.value;if(!text.trim()){toast('원고를 입력하세요.');return}
  const md=window.NBEdModel&&window.NBEdUI&&!lines.checked&&(format.value==='markdown'||format.value==='auto'&&(mdFile||NBEdModel.hasMarkdown(text)));
  if(md){try{const dim={A5:[148,210],B6:[128,182],B5:[182,257],A4:[210,297]}[size.value];const d=NBEdModel.fromManuscript(text,{title:name.value,book:true,cover:coverCheck.checked,toc:tocCheck.checked,width:dim[0],height:dim[1],margin:Number(margin.value)});closeStudio();hideHome();NBEdUI.openImported(d)}catch(e){toast(e.message)}return}
  const cover=makePage('cover');cover.title=name.value.trim()||'나의 원고';
  if(!newBinder({name:cover.title,size:size.value,margin:Number(margin.value),pages:[cover]}))return;
  closeStudio();hideHome();
  $id('source').value=text;$id('fillMode').value='paginate';const fit=$id('fillFitLines');if(fit)fit.checked=lines.checked;
  const before=state.pages.length;$id('fill').click();
  const made=state.pages.length-before;if(made>0){showFlow('manuscript');toast('표지 1쪽 + 본문 '+made+'쪽으로 구성했습니다. 미리보기로 확인하세요.')}
 },'primary full');go.id='uxManuscriptGo';
 body.append(nl,tl,fl,fmt,sl,ml,coverLabel,tocLabel,ll,go);
}

/* ---------------- flow guide (after a flow starts) ---------------- */
function showFlow(kind){
 let f=$id('uxFlow');if(!f){f=mk('div','ux-flow');f.id='uxFlow';const main=document.querySelector('main');if(main)main.insertBefore(f,main.firstChild)}
 const steps=kind==='manuscript'?['원고 입력','판형·여백','페이지 구성','미리보기','출력']:['제작물 선택','템플릿 선택','간편 편집','미리보기','출력'],cur=kind==='manuscript'?3:2;
 f.replaceChildren();steps.forEach((s,i)=>{const b=mk(i>=3?'button':'span','ux-flowstep'+(i<cur?' done':i===cur?' now':''),(i+1)+'. '+s);if(i===3)b.onclick=()=>openPreview();if(i===4)b.onclick=e=>{e.stopPropagation();toggleMenu($id('uxOutput'),outputMenu)};f.append(b)});
 f.append(button('×',()=>f.remove(),'ux-flowclose'));
}

/* ---------------- preview ---------------- */
let previewFrom=null;
function closePreview(){$id('uxPreviewView')?.remove();lockBack();previewFrom?.isConnected&&previewFrom.focus?.({preventScroll:true});previewFrom=null}
/* the editor behind home, preview or the typesetting screen takes no focus */
function lockBack(){const on=['uxHome','uxPreviewView','eduRoot'].some(x=>{const n=$id(x);return n&&!n.hidden});for(const n of [document.querySelector('header.top'),document.querySelector('.workspace')])if(n&&n.inert!==on)n.inert=on}
function openPreview(){
 closeMenu();let ov=$id('uxPreviewView');if(ov)ov.remove();else previewFrom=document.activeElement;
 ov=mk('div','ux-preview');ov.id='uxPreviewView';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','미리보기');
 const bar=mk('div','ux-preview-bar');bar.append(mk('strong','','미리보기 · '+state.pages.length+'쪽 (인쇄와 같은 모양)'),button('출력',e=>{e.stopPropagation();toggleMenu(e.currentTarget,outputMenu)},'primary'),button('닫기',()=>closePreview()));
 const list=mk('div','ux-preview-pages');
 try{preparePrint();const papers=[...$id('printArea').children];const avail=Math.min(window.innerWidth-48,760);
  for(const p of papers){const c=p.cloneNode(true);c.removeAttribute('id');const wmm=parseFloat(c.style.width)||148,hmm=parseFloat(c.style.height)||210,px=wmm*96/25.4,s=Math.min(1,avail/px);const box=mk('div','ux-preview-page');box.style.width=px*s+'px';box.style.height=hmm*96/25.4*s+'px';c.style.transform='scale('+s+')';c.style.transformOrigin='top left';box.append(c);list.append(box)}}
 catch(e){list.append(mk('p','ux-muted','미리보기를 만들지 못했습니다: '+(e.message||'')))}
 finally{try{resetPrint()}catch{}}
 ov.append(bar,list);document.body.append(ov);lockBack();bar.lastChild.focus({preventScroll:true});
}

/* ---------------- admin tools ---------------- */
function openAdmin(){
 closeMenu();const body=openStudio('관리 도구','관리·보관용 기능입니다. 디자인 공급과 권한은 서버 정책으로 따로 통제되며, 이 메뉴는 편의상 모아 둔 것입니다.');
 const sec=(title,rows)=>{const s=mk('section','ux-admin-sec');s.append(mk('h3','',title));for(const r of rows)s.append(r);body.append(s)};
 sec('디자인 자산',[button('JDAL 패키지 가져오기',()=>{closeStudio();window.NBAssetGallery?.openImport()},'ux-admin-btn'),...(window.NBCloudLibrary?[button('클라우드 디자인 설정',()=>window.NBCloudLibrary.openDialog(),'ux-admin-btn')]:[])]);
 const legacyOn=!!(window.NBDesignSystem&&NBDesignSystem.legacyVisible(studio));
 sec('꾸미기 장식',[mk('p','ux-muted','앱에 기본으로 들어 있는 스티커·테두리·인장·종이 질감·컬렉션입니다. 숨겨도 이미 놓은 장식은 그대로 열리고 인쇄됩니다.'),button(legacyOn?'꾸미기 장식 숨기기':'꾸미기 장식 보이기',()=>{if(typeof updateStudio==='function'&&updateStudio(n=>{if(legacyOn)n.showLegacy=false;else delete n.showLegacy})){toast(legacyOn?'꾸미기 장식을 숨겼습니다.':'꾸미기 장식을 다시 보이게 했습니다.');openAdmin()}},'ux-admin-btn')]);
 sec('데이터 백업 및 복원',[button('현재 바인더 파일로 백업',proxy('backup'),'ux-admin-btn'),button('바인더 파일 불러오기',proxy('restore'),'ux-admin-btn'),button('플랫폼 전체 백업·복원 (내 서재)',()=>{if(typeof libraryView==='function')libraryView()},'ux-admin-btn'),button('현재 바인더 초기화',proxy('newBinder'),'ux-admin-btn danger')]);
 for(const a of admins)sec(a.title,[button(a.label||a.title,a.run,'ux-admin-btn')]);
 const info=mk('div','asset-meta ux-sysinfo');info.id='uxSysInfo';sec('시스템 정보',[info]);
 (async()=>{const S=window.NBAssetStore;let est=null;try{est=await S?.storageEstimate()}catch{}
  const cnt=src=>S?S.list({source:src,hidden:true}).length:0,cs=window.NBCloudLibrary?.loadSettings?.()||{};
  const rows=[['화면 구성','NB-UX-SIMPLIFICATION-01 (기본·고급·관리 분리)'],['현재 바인더',(state.name||'')+' · '+state.pages.length+'쪽'],['서재 프로젝트',(typeof projectList==='function'?projectList().length:0)+'개'],['디자인 자산','공식 '+cnt('official')+' · 내 이미지 '+cnt('user')+' · 앱 기본 '+cnt('lib')],['클라우드 공급',window.NBCloudLibrary?(cs.enabled?'사용 중':'꺼짐'):'검증 대기'],['저장 공간',est&&est.quota?Math.round(est.usage/1048576)+'MB / '+Math.round(est.quota/1048576)+'MB':'확인 불가'],['고급 설정',pref().advanced?'보임':'숨김'],['브라우저',navigator.userAgent.replace(/\s*\(.*?\)\s*/g,' ').slice(0,80)]];
  for(const [k,v] of rows)info.append(mk('span','',k),mk('span','',v))})();
}

/* ---------------- init ---------------- */
function init(){
 buildTop();tagAdvanced();setAdvanced(pref().advanced);tagSmart();
 let pending=false;new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;tagSmart()})}).observe(document.body,{childList:true,subtree:true});
 new MutationObserver(lockBack).observe(document.body,{attributes:true,attributeFilter:['class']});
 if(pref().start==='home')showHome();
}
window.NBUX={registerDesignSection:f=>{designSections.push(f)},showFlow,registerPurpose:p=>{purposes.push(p)},registerOutput:o=>{outputs.push(o)},registerAdmin:a=>{admins.push(a)},showHome,goHome,goStudio,hideHome,setAdvanced,openPreview,openAdmin,openDesignFlow,openManuscriptFlow,openLegacyManuscriptFlow,pref,setPref,closePreview};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
