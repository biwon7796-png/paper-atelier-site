/* NB-PROFESSIONAL-LAYOUT-ENGINE-01 (Track B) — 전문 편집 모드 UI.
   Independent workspace: own storage key (nb-editorial), own undo stack, own print path. The free-layout editor,
   its data (localStorage keys of the existing app) and its templates are not read or written here.
   Entry: NBUX.registerPurpose (home card) when the UX shell exists; window.NBEdUI.open() otherwise. */
(function(){
'use strict';
const M=window.NBEdModel,R=window.NBEdRender,T=window.NBEdTemplates,KEY='nb-editorial',BACKUP='nb-editorial-backup';
if(!M||!R)return;
const $=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const btn=(text,fn,cls='')=>{const b=$('button','edu-btn '+cls,text);b.type='button';b.onclick=fn;return b};
const LABEL={cover:'표지','title-page':'속표지','half-title':'반표제지',colophon:'판권면',dedication:'헌사',part:'부 시작','about-author':'지은이 소개',chapter:'장 시작',toc:'차례',h1:'대단원',h2:'중단원',h3:'소단원','numbered-heading':'번호 제목',para:'본문',emphasis:'강조 문단',list:'목록',scripture:'성경 인용',hebrew:'히브리어 원문',greek:'헬라어 원문',translit:'음역',morph:'형태 분석표',quote:'긴 인용',endnotes:'미주',bibliography:'참고문헌','research-question':'연구 질문',thesis:'핵심 논지',insight:'신학적 통찰',application:'적용',table:'표',relation:'관계도','history-flow':'흐름도',timeline:'연대표',figure:'그림',diagram:'다이어그램',abbreviations:'약어표','scripture-index':'색인',divider:'구분 장식',pagebreak:'쪽 나눔','word-study':'원어 연구 카드'};
const GROUPS=[['구조',['cover','title-page','chapter','toc','h1','h2','h3','numbered-heading','pagebreak','divider']],['본문',['para','emphasis','list','quote','scripture']],['원어',['hebrew','greek','translit','word-study','morph']],['학술',['research-question','thesis','insight','application','table','relation','history-flow','timeline','figure','diagram']],['참고',['endnotes','bibliography','abbreviations','scripture-index']]];
/* field schema per block type */
const F={cover:[['title','제목'],['subtitle','부제'],['range','본문 범위'],['researcher','연구자'],['date','날짜']],'title-page':[['title','제목'],['subtitle','부제']],
 chapter:[['number','장 번호','num'],['title','장 제목'],['summary','장 요약','area']],toc:[['title','제목']],h1:[['text','제목']],h2:[['text','제목']],h3:[['text','제목']],'numbered-heading':[['number','번호'],['text','제목'],['level','단계(1~3)','num']],
 para:[['text','본문','area']],emphasis:[['text','강조 문단','area']],quote:[['text','인용문','area']],scripture:[['text','성경 본문','area'],['reference','출처(장:절)'],['scriptureRefs','색인용 성구(쉼표 구분)','csv']],
 hebrew:[['text','히브리어 (입력한 순서 그대로 저장)','area-rtl']],greek:[['text','헬라어','area']],translit:[['text','음역','area']],
 list:[['ordered','번호 목록','bool'],['items','항목 (한 줄에 하나)','lines']],table:[['caption','표 제목'],['header','머리글 (| 구분)','pipe'],['rows','행 (한 줄에 한 행, | 구분)','rows']],morph:[['caption','표 제목'],['rows','행: 형태 | 분석 | 의미','rows']],
 'word-study':[['lang','언어','lang'],['lemma','표제어'],['translit','음역'],['pos','품사'],['gloss','기본 뜻'],['number','사전 번호'],['frequency','빈도'],['senses','의미 (한 줄에 하나)','lines'],['related','관련어 (한 줄에 하나)','lines'],['notes','해설','area']],
 'research-question':[['text','내용','area']],thesis:[['text','내용','area']],insight:[['text','내용','area']],application:[['text','내용','area']],
 relation:[['title','제목'],['nodes','항목: 이름 | 설명 (첫 줄이 중심)','nodes']],'history-flow':[['title','제목'],['nodes','단계: 이름 | 설명','nodes']],timeline:[['title','제목'],['nodes','시기 | 내용','nodes']],
 diagram:[['kind','종류','dkind'],['source','다이어그램 원문','area'],['caption','설명']],
 figure:[['src','이미지 (파일 선택)','image'],['alt','대체 텍스트'],['caption','설명'],['widthMm','너비(mm)','num']],endnotes:[['title','제목']],bibliography:[['title','제목'],['markUnverified','미검증 표시','bool']],abbreviations:[['title','제목']],
 'scripture-index':[['title','제목'],['kind','종류','kind']],divider:[],pagebreak:[]};
let outputPrefs=null;
let state=null,root=null,sel=null,undo=[],redo=[],renderTimer=null,saveTimer=null,lastRender=null,tab='edit';
/* ---------- storage ---------- */
/* stored form ↔ working form: see NBEdModel.toStored (diagrams stay readable for earlier versions) */
const storable=s=>({...s,docs:Object.fromEntries(Object.entries(s.docs||{}).map(([k,d])=>[k,M.toStored(d)]))});
const readStore=raw=>window.NBBackup.readBooks(raw,M.fromStored);
function loadStore(){try{return readStore(localStorage.getItem(KEY))}catch{return {docs:{},current:null,damaged:true}}}
/* a book list that cannot be read is never written over: saving stops, the original stays, and the person chooses what happens */
let unsaved=false,asked=false,keptOnlyHere=null;/* id of a book whose last save failed: its newest version is in this window only */
function blocked(){unsaved=true;status('저장 멈춤 · 저장된 책을 읽을 수 없음');if(root&&!root.hidden){if(!asked){asked=true;damagedDialog()}}else toast('저장된 책을 읽을 수 없어 저장하지 않았습니다. 「내 서재」의 전문 편집을 열어 복구 방법을 골라 주세요.')}
window.addEventListener('beforeunload',e=>{if(state&&(unsaved&&loadStore().damaged||keptOnlyHere===state.id)){e.preventDefault();e.returnValue=''}});
function saveStore(s,o={}){if(s.damaged){blocked();return false}try{localStorage.setItem(KEY,JSON.stringify(storable(s)));return true}catch(e){if(!o.quiet)toast('저장 공간이 부족해 자동 저장하지 못했습니다. 「출력」의 「이 책 백업 내려받기」로 백업해 주세요.');return false}}
function persist(){const s=loadStore();if(s.damaged)return blocked();state.modified=new Date().toISOString();s.docs[state.id]=state;s.current=state.id;
 /* keep the previous saved version as a one-step backup */
 try{const prev=localStorage.getItem(KEY);if(prev)localStorage.setItem(BACKUP,prev)}catch{}
 const embedded=hasEmbeddedImages(state)&&!!window.NBBookAssets;
 keptOnlyHere=state.id;if(saveStore(s,{quiet:embedded}))keptOnlyHere=null,status('저장됨 '+new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'}));else if(embedded)moveImagesAndRetry()}
/* PA-BOOK-PACKAGE STEP 03: when localStorage is full and the document carries embedded photos, the photos move to
   IndexedDB (one transaction, after a JSON backup of the document) and the document keeps only references. */
function hasEmbeddedImages(d){return !!(d&&(/^data:image\//i.test(d.coverSpec?.override?.photo||'')||(d.blocks||[]).some(b=>b.type==='figure'&&/^data:image\//i.test(b.src||''))))}
let migrating=false;
async function moveImagesAndRetry(){if(migrating)return;migrating=true;const id=state.id;try{const r=await window.NBBookAssets.migrateDoc(state);if(r.moved&&state.id===id){state.blocks=r.doc.blocks;if(r.doc.coverSpec)state.coverSpec=r.doc.coverSpec;const s=loadStore();s.docs[state.id]=state;s.current=state.id;if(!s.damaged&&saveStore(s)){keptOnlyHere=null;status('저장됨');toast('사진 '+r.moved+'개를 기기 저장소(IndexedDB)로 옮겨 저장했습니다.')}}}
 catch(e){toast('저장 공간이 부족합니다. 사진을 기기 저장소로 옮기지도 못했습니다('+(e&&e.message||e)+'). 「출력」의 「이 책 백업 내려받기」로 백업해 주세요.')}finally{migrating=false}}
function schedule(o={}){status('저장 대기…');clearTimeout(saveTimer);saveTimer=setTimeout(()=>{saveTimer=null;persist()},700);if(o.noRender)return;clearTimeout(renderTimer);renderTimer=setTimeout(preview,650)}
function commit(fn,o={}){undo.push(JSON.stringify(state));if(undo.length>100)undo.shift();redo=[];fn();schedule(o);drawNav();updateUndo()}
function doUndo(){if(!undo.length)return;redo.push(JSON.stringify(state));state=JSON.parse(undo.pop());afterLoad()}
function doRedo(){if(!redo.length)return;undo.push(JSON.stringify(state));state=JSON.parse(redo.pop());afterLoad()}
function afterLoad(){if(!state.blocks.find(b=>b.id===sel))sel=state.blocks[0]?.id||null;schedule();drawAll()}
/* ---------- shell ---------- */
let statusEl,undoB,redoB,navEl,edEl,pvEl,warnEl;
const status=t=>{if(statusEl)statusEl.textContent=t};
function toast(t){const n=document.getElementById('toast');if(n){n.textContent=t;window.raiseToast?.(n);n.classList.add('show');setTimeout(()=>n.classList.remove('show'),2600)}else status(t)}
function flushPending(){if(saveTimer&&state){clearTimeout(saveTimer);saveTimer=null;persist()}}
/* closing, reloading or leaving the app within the 0.7 s wait: save what is still waiting (nothing waiting → nothing is written,
   so an idle window never overwrites what another window saved) */
window.addEventListener('pagehide',flushPending);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushPending()});
/* a book that could not be saved is never dropped silently for another one */
const mayLeave=id=>!state||keptOnlyHere!==state.id||id===state.id||confirm('지금 책 「'+(M.titleText(state.title)||'제목 없음')+'」의 마지막 변경을 저장하지 못했습니다. 다른 책을 열면 그 변경이 사라집니다. 그래도 열까요?');
function open(docId,library=false){flushPending();if(docId&&!mayLeave(docId))return;outputPrefs=null;const s=loadStore();state=state&&keptOnlyHere===state.id&&(!docId||docId===state.id)?state:docId&&s.docs[docId]||s.current&&s.docs[s.current]||null;
 if(!root){build()}root.querySelectorAll('.edu-dlg').forEach(d=>d.remove());root.hidden=false;document.body.classList.add('edu-open');if(!state){showStart();return}sel=state.blocks[0]?.id||null;undo=[];redo=[];drawAll();preview();if(library)showStart()}
/* PA-EDITORIAL-WORK-RESUME-SAFETY-01: every saved book for the home list, newest first, from the one existing store */
const KIND={drx:'DeepReading 독서 연구',jbc:'BibleNote 성경 주석','book-package':'원고 패키지로 만든 책',markdown:'원고로 만든 책',text:'원고로 만든 책'};
function works(){flushPending();const s=loadStore(),docs={...s.docs};if(state&&keptOnlyHere===state.id)docs[state.id]=state;
 return {damaged:!!s.damaged,books:Object.values(docs).map(d=>({id:d.id,title:M.titleText(d.title)||'제목 없음',kind:d.jbc||d.scope?.kind==='jbc'?KIND.jbc:KIND[d.originalSource?.format]||'전문 조판',modified:d.modified||'',unsaved:keptOnlyHere===d.id,doc:d})).sort((a,b)=>b.modified.localeCompare(a.modified))}}
/* the same book, the same id: nothing is imported, copied or reset */
function resume(id){const s=loadStore();if(!s.docs[id]&&!(state&&state.id===id&&keptOnlyHere===id)){toast('이 책을 저장소에서 찾지 못했습니다. 목록을 새로 고칩니다.');return false}open(id);if(!state||state.id!==id)return false;setTab('preview');return true}
/* small front cover for lists; own cover photos come from the photo store */
async function thumb(doc,px=52){const cs=doc.coverSpec;if(!cs?.design||!window.NBBookCover?.DESIGNS.some(d=>d.id===cs.design))return null;await window.NBBookAssets?.preload({coverSpec:cs});return coverFront(doc,cs.design,cs.override||{},px)}
function openLibrary(){open(undefined,true)}
function close(){flushPending();root.hidden=true;document.body.classList.remove('edu-open');window.NBUX?.showHome?.()}
function build(){root=$('div','edu');root.id='eduRoot';root.setAttribute('role','dialog');root.setAttribute('aria-label','전문 편집');
 const top=$('header','edu-top');const back=btn('← 나가기',close,'ghost');back.id='eduClose';
 const title=$('input','edu-title');title.id='eduTitle';title.setAttribute('aria-label','문서 제목');title.oninput=()=>{if(!state)return;commit(()=>{state.title=title.value})};
 statusEl=$('span','edu-status','');undoB=btn('↶',doUndo,'icon');undoB.title='되돌리기 (Ctrl+Z)';undoB.setAttribute('aria-label','되돌리기');redoB=btn('↷',doRedo,'icon');redoB.title='다시 실행';redoB.setAttribute('aria-label','다시 실행');
 const docs=btn('문서',showStart,'ghost');docs.id='eduDocs';const podB=btn('출판 검수',()=>window.NBPodUI&&window.NBPodUI.open(),'ghost');podB.id='eduPod';const out=btn('출력',showOutput,'primary');out.id='eduOutput';
 top.append(back,title,statusEl,undoB,redoB,docs,podB,out);
 const tabs=$('nav','edu-tabs');tabs.setAttribute('aria-label','화면 전환');for(const [k,l] of [['nav','구조'],['edit','편집'],['preview','미리보기']]){const b=btn(l,()=>setTab(k),'tab');b.dataset.tab=k;tabs.append(b)}
 const body=$('div','edu-body');navEl=$('aside','edu-nav');edEl=$('section','edu-edit');pvEl=$('section','edu-preview');body.append(navEl,edEl,pvEl);
 root.append(top,tabs,body);document.body.append(root);setTab('edit');
 root.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.matches('input,textarea')){e.preventDefault();e.shiftKey?doRedo():doUndo()}})}
function setTab(k){tab=k;root.dataset.tab=k;for(const b of root.querySelectorAll('.edu-tabs .tab'))b.setAttribute('aria-pressed',String(b.dataset.tab===k));if(k==='preview')preview()}
function updateUndo(){undoB.disabled=!undo.length;redoB.disabled=!redo.length}
function drawAll(){root.querySelector('#eduTitle').value=state.title||'';drawNav();drawEditor();updateUndo()}
/* ---------- start / documents ---------- */
function dialog(titleText,bodyNodes,actions,onclose){const d=$('div','edu-dlg');d.setAttribute('role','dialog');d.setAttribute('aria-label',titleText);const box=$('div','edu-dlgbox');box.append($('h2',null,titleText),...bodyNodes);const act=$('div','edu-dlgact');for(const a of actions)act.append(a);box.append(act);d.append(box);root.append(d);const x=()=>{if(!d.isConnected)return;d.remove();onclose?.()};d.addEventListener('click',e=>{if(e.target===d)x()});return x}
function showStart(){flushPending();const s=loadStore();if(s.damaged)return damagedDialog();const list=$('div','edu-doclist');
 for(const d of Object.values(s.docs).sort((a,b)=>(b.modified||'').localeCompare(a.modified||''))){const row=$('div','edu-docrow');const o=btn(M.titleText(d.title)||'(제목 없음)',()=>{x();flushPending();/* the list may have been saved again since this window opened */const now=loadStore();if(now.damaged)return damagedDialog();state=now.docs[d.id]||d;sel=state.blocks[0]?.id;undo=[];redo=[];if(now.docs[d.id]){now.current=d.id;saveStore(now)}drawAll();preview()},'ghost wide');row.append(o,$('span','edu-muted',(d.blocks?.length||0)+'블록 · '+dateOf(d)));list.append(row)}
 if(!list.children.length)list.append($('p','edu-muted','저장된 전문 편집 문서가 없습니다.'));
 const blank=btn('빈 문서',()=>{x();newDoc(M.newDoc({title:'새 문서'}))});const tpl=T?btn('Sacred Scripture 성경 연구 템플릿',()=>{x();newDoc(T.instantiate(M,'sacred-scripture-study'))},'primary'):null;
 const imp=btn('파일 가져오기 (텍스트·Markdown·책 백업)',()=>{x();importFlow()});
 const worbs=btn('WORBS 연구 원고 가져오기',()=>{x();importFlow(true)},'primary');
 const convert=state?btn('현재 문서를 WORBS 스타일로 복제',()=>{x();const d=M.applyWorbs(state,{copy:true});newDoc(d);toast('원본은 보존하고 별도 WORBS 문서를 만들었습니다.')},'ghost'):null;
 const restore=btn('이전 저장본 복구',()=>{const b=localStorage.getItem(BACKUP);if(!b)return toast('복구할 이전 저장본이 없습니다.');try{const old=readStore(b);if(old.damaged||!Object.keys(old.docs).length)throw 0;if(loadStore().damaged){x();return damagedDialog()}x();const cur=localStorage.getItem(KEY);localStorage.setItem(KEY,b);if(cur)localStorage.setItem(BACKUP,cur);state=old.docs[old.current]||Object.values(old.docs)[0];if(state){sel=state.blocks[0]?.id;drawAll();preview()}toast('이전 저장본으로 되돌렸습니다. (되돌리기 전 상태는 다시 이전 저장본으로 남아 있습니다)')}catch{toast('이전 저장본을 읽지 못했습니다.')}},'ghost');
 const x=dialog('전문 편집 문서',[$('p','edu-muted','전문 편집 모드는 자유 배치 편집기와 따로 저장됩니다. 기존 작업에는 영향을 주지 않습니다.'),list],[T&&T.SAMPLES?btn('견본 도서로 시작하기',()=>{x();openSampleFlow()},'primary'):null,T&&T.BOOKS?btn('책 템플릿 라이브러리 (12종)',()=>{x();bookLibrary()},'ghost'):null,worbs,tpl,blank,imp,convert,restore,window.NBBackupUI?btn('복구용 저장본',()=>{x();NBBackupUI.recovery()},'ghost'):null,state?btn('닫기',()=>x(),'ghost'):btn('나가기',()=>{x();close()},'ghost')].filter(Boolean))}
/* PA-BOOK-TEMPLATE-LIBRARY-01: 책 한 권의 편집 디자인(판형·여백·글꼴·행간·제목 위계·각주·머리말·쪽번호·이미지 규칙)을 한 번에 */
function bookCard(t,onPick){const pg=M.pageFor(t.page.preset);const c=$('button','edu-bookcard');c.type='button';const sw=$('span','edu-bookswatch');const bs=t.bookStyle||{};
 sw.style.aspectRatio=pg.width+'/'+pg.height;sw.style.borderColor=(bs.colors&&bs.colors.orn)||'#b08d57';const ti=$('b',null,t.name);ti.style.color=(bs.colors&&bs.colors.title)||'';sw.append(ti);
 const f=M.BOOK_FONTS[bs.bodyFont]||M.BOOK_FONTS.serif;c.append(sw,$('span','edu-bookname',t.name),$('span','edu-muted',t.nameEn+' · '+pg.width+'×'+pg.height),$('span','edu-muted',t.purpose),$('span','edu-muted',f.label.split(' (')[0]+' '+bs.size+'pt · 행간 '+bs.leading));c.onclick=()=>onPick(t);return c}
function bookLibrary(){const grid=$('div','edu-bookgrid');for(const id of T.BOOKS){const t=T.TEMPLATES[id];grid.append(bookCard(t,t=>{x();newDoc(T.instantiate(M,t.id,{title:'[책 제목]'}));toast(t.name+' 템플릿으로 새 책을 만들었습니다. 자리표시자 [ ]를 원고로 바꾸세요.')}))}
 const x=dialog('책 템플릿 라이브러리',[$('p','edu-muted','책 전체의 편집 규칙(판형·여백·글꼴·행간·제목 위계·각주·머리말·판권·쪽번호·이미지 배치)이 들어 있는 템플릿입니다. 이미 쓰는 원고에는 문서 설정의 "책 디자인 적용"으로 디자인만 입힐 수 있습니다.'),grid],[btn('닫기',()=>x(),'ghost')])}

/* ---------- PA-COMPLETE-TEMPLATE-AND-SIMPLE-UX-01: 기본 설정 · 도서 정보 · 표지 · 견본 도서 ---------- */
function tableStyleSelect(cur,empty){const s=$('select');if(empty){const o=$('option',null,empty);o.value='';s.append(o)}for(const [v,l] of M.TABLE_STYLES){const o=$('option',null,l);o.value=v;s.append(o)}s.value=cur;return s}
function docBasic(reopen,leave){const box=$('div','edu-form edu-basic');const row=(label,node)=>{const r=$('label','edu-field');r.append($('span',null,label),node);box.append(r)};
 if(T&&T.BOOKS){const s=$('select');const cur=state.template?.design||state.template?.id||'';for(const [v,l] of [['','지금 디자인 유지'],...T.BOOKS.map(id=>[id,T.TEMPLATES[id].name+' · '+T.TEMPLATES[id].nameEn])]){const o=$('option',null,l);o.value=v;s.append(o)}s.value=T.BOOKS.includes(cur)?cur:'';
  s.onchange=()=>{if(!s.value)return;commit(()=>{window.PADesignApply?.reset(state);T.applyDesign(M,state,s.value)});toast(T.TEMPLATES[s.value].name+' 디자인으로 바꿨습니다. 원고 내용은 그대로입니다.');reopen()};row('책 디자인',s)}
 if(window.PAPubSignatureUI){const now=window.PAPubSignature.status(state),b=btn(now?now.name+' · 버전 '+now.version:'골라서 적용하기',()=>{leave?.();window.PAPubSignatureUI.open()},'ghost');b.id='eduPubSignature';row('출판 시그니처',b)}
 if(window.PADesignApplyUI){const now=window.PADesignApply.status(state),b=btn(now.length?now.map(i=>i.name).join(', '):'골라서 적용하기',()=>{leave?.();window.PADesignApplyUI.open()},'ghost');b.id='eduMyDesign';row('내 디자인',b)}
 if(window.PABodyTypeUI){const b=btn('보면서 조정하기',()=>{leave?.();window.PABodyTypeUI.open()},'ghost');b.id='eduBodyType';row('본문 조판',b)}
 const tid=state.template?.design||state.template?.id,base=(T&&T.TEMPLATES[tid]?.bookStyle?.size)||10.5,cur=M.bookStyleOf(state)?.size||base;
 const fs=$('select');for(const [v,l] of [[-0.5,'작게'],[0,'보통 (디자인 기본)'],[0.5,'조금 크게'],[1,'크게']]){const o=$('option',null,l+' · '+(base+Number(v))+'pt');o.value=v;fs.append(o)}fs.value=String([-0.5,0,0.5,1].reduce((a,v)=>Math.abs(base+v-cur)<Math.abs(base+a-cur)?v:a,0));
 fs.onchange=()=>commit(()=>{state.bookStyle={...(state.bookStyle||M.BOOK_DEFAULT),size:base+Number(fs.value)}});row('글자 크기',fs);
 const tst=tableStyleSelect(M.tableStyleOf(state).id);tst.id='eduTableStyle';tst.onchange=()=>commit(()=>{if(tst.value==='default')delete state.tableStyle;else state.tableStyle=tst.value});row('표 스타일',tst);
 const fl=$('select');fl.id='eduFlow';for(const [v,l] of [['0','기존 방식'],['1','제목과 첫 내용을 함께 배치']]){const o=$('option',null,l);o.value=v;fl.append(o)}fl.value=state.layout?.headFlow?'1':'0';fl.onchange=()=>commit(()=>M.applyFlow(state,fl.value==='1'));if(!state.signature)row('쪽 흐름',fl);
 {const base=state.signature&&window.NBSignatures?.get(state.signature.id,state.signature.version)?.typeRules,auto=M.typeRules({page:state.page},base),pick=(id,label,key,vals)=>{const s=$('select');s.id=id;const o0=$('option',null,'자동 · '+auto[key]+'pt');o0.value='';s.append(o0);for(const v of vals){const o=$('option',null,v+'pt');o.value=v;s.append(o)}s.value=state.typeRules?.[key]??'';s.onchange=()=>commit(()=>{const t={...(state.typeRules||{})};if(s.value)t[key]=Number(s.value);else delete t[key];if(Object.keys(t).length)state.typeRules=t;else delete state.typeRules});row(label,s)};
  pick('eduDgSize','다이어그램 글자','diagram',[9,9.5,10,10.5,11]);pick('eduDgMin','다이어그램 최소 글자','diagramMin',[7.5,8,8.5,9])}
 box.append($('p','edu-muted','판형·글꼴·행간 같은 세부 값은 디자인에 이미 들어 있습니다. 필요할 때만 아래 「전문 설정」을 여세요.'));return box}
function bookInfoDialog(){const I={...(state.bookInfo||{})};const form=$('div','edu-form');const inputs={};
 for(const [k,l] of M.BOOK_INFO_FIELDS){const r=$('label','edu-field');r.append($('span',null,l+(k==='isbn'||k==='date'||k==='price'?' (미정이면 비워 두세요)':'')));const long=k==='blurb'||k==='authorBio'||k==='colophonNote';const i=$(long?'textarea':'input');if(long)i.rows=4;i.value=I[k]||(k==='title'?state.title:k==='subtitle'?state.subtitle||'':'');inputs[k]=i;r.append(i);form.append(r)}
 const x=dialog('도서 정보',[$('p','edu-muted','한 번 입력하면 표지·반표제지·속표지·판권면·지은이 소개·머리글에 함께 반영됩니다. 비워 둔 칸은 지어내지 않고 비워 둡니다.'),form],[btn('저장하고 반영',()=>{const v={};for(const [k,i] of Object.entries(inputs))v[k]=i.value;commit(()=>{M.syncBookInfo(state,v)});x();drawAll();preview();toast('도서 정보를 반영했습니다.')},'primary'),btn('닫기',()=>x(),'ghost')])}
/* Cover dialog — one registry (NBBookCover.catalog: 16 existing + 32 refined), live previews built from this book's
   own data, light edits (colours, title font, graphics, photo) and series presets. Saved in state.coverSpec. */
const PRESET_KEY='nb-cover-series-presets';
function loadPresets(){try{return JSON.parse(localStorage.getItem(PRESET_KEY)||'[]')}catch(e){return []}}
function savePresets(l){try{localStorage.setItem(PRESET_KEY,JSON.stringify(l.slice(0,40)));return true}catch(e){toast('이 브라우저에서는 프리셋을 저장할 수 없습니다.');return false}}
function resampleImage(file,max=3000){return new Promise((ok,no)=>{const fr=new FileReader();fr.onerror=()=>no(new Error('사진을 읽지 못했습니다.'));fr.onload=()=>{const im=new Image();im.onerror=()=>no(new Error('사진 형식을 읽지 못했습니다.'));im.onload=()=>{const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));if(k===1&&/^data:image\/(jpeg|png|webp)/.test(fr.result)&&fr.result.length<14e6)return ok({url:fr.result,w:im.naturalWidth,h:im.naturalHeight,down:false});const cv=document.createElement('canvas');cv.width=Math.round(im.naturalWidth*k);cv.height=Math.round(im.naturalHeight*k);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);ok({url:cv.toDataURL('image/jpeg',.92),w:cv.width,h:cv.height,down:k<1,ow:im.naturalWidth,oh:im.naturalHeight})};im.src=fr.result};fr.readAsDataURL(file)})}
function coverFront(doc,id,override,px){const C=window.NBBookCover,o=C.build(doc,id,{spineMm:0,bleed:0,override});o.el.querySelectorAll('.bc-guide').forEach(x=>x.remove());const g=o.geometry,k=px/(g.trimW*3.7795);
 const box=$('div','edu-cv-front');Object.assign(box.style,{width:px+'px',height:Math.round(g.trimH*3.7795*k)+'px',overflow:'hidden',position:'relative'});const inner=$('div');Object.assign(inner.style,{position:'absolute',left:0,top:0,transformOrigin:'0 0',transform:'scale('+k+')'});
 Object.assign(o.el.style,{position:'absolute',left:-g.frontX+'mm',top:-g.top+'mm',margin:0});inner.append(o.el);box.append(inner);return box}
function refreshCoverPreview(){const host=pvEl&&pvEl.querySelector('.edu-pages');if(!host||!R.outerCoverPage)return preview();const old=host.querySelector('.ed-outer-cover[data-outer="front"]');
 try{if(R.hasOuter(state)){const np=R.outerCoverPage(state);if(old)old.replaceWith(np);else host.prepend(np)}else if(old)old.remove()}catch(e){return preview()}
 const n=host.querySelectorAll('.ed-page').length,bar=pvEl.querySelector('.edu-pvbar span');if(bar)bar.textContent=n+'쪽 (겉표지 포함)'}
function coverDialog(){const C=window.NBBookCover;if(!C)return toast('표지 기능을 불러오지 못했습니다.');const col=(T&&T.TEMPLATES[state.template?.design||state.template?.id]?.collection)||'';
 const cat=C.catalog?C.catalog():C.forCollection(col).map(d=>({id:d.id,name:d.name,family:'legacy',group:''}));const listed=id=>cat.some(x=>x.id===id);
 const first=(C.forCollection(col).find(d=>listed(d.id))||cat.find(d=>d.recommended)||cat[0]).id;
 const opts={design:listed(state.coverSpec?.design)?state.coverSpec.design:first,spineMm:state.coverSpec?.spineMm||'',platform:state.coverSpec?.platform||'kyobo',bleed:state.coverSpec?.bleed??3,override:{...(state.coverSpec?.override||{})},front:state.coverSpec?.front!==false};
 let chosen=!!state.coverSpec?.design,touched=false;let fam=(cat.find(x=>x.id===opts.design)||{}).family||'legacy';
 const body=$('div','edu-cover');const tabs=$('div','edu-cover-tabs');const pick=$('div','edu-cover-picks edu-cv-grid');const pv=$('div','edu-cover-pv');const st=$('div','edu-cover-status');
 const form=$('div','edu-form');const f=(label,node,parent=form)=>{const r=$('label','edu-field');r.append($('span',null,label),node);parent.append(r);return node};
 const plat=f('인쇄처',$('select'));for(const [k,p] of Object.entries(C.PLATFORM)){const o=$('option',null,p.name);o.value=k;plat.append(o)}plat.value=opts.platform;
 const spine=f('책등 두께 (mm)',$('input'));spine.type='number';spine.min=0;spine.max=80;spine.step=0.1;spine.value=opts.spineMm;spine.placeholder='인쇄처 계산값을 입력';
 const pages=$('p','edu-muted','본문 쪽수 확인 중…');form.append(pages);R.render(R.podBody?R.podBody(state):M.clone(state),null,{measureHost:root}).then(r=>{opts.pages=r.pageCount;const official=!!(window.NBPodSpecs&&NBPodSpecs.get(plat.value));const e=!official&&C.spineEstimate&&C.spineEstimate(r.pageCount,'mojo80');pages.textContent='POD 본문 '+r.pageCount+'쪽(겉표지 제외) · 책등 두께는 이 쪽수와 종이·제본 방식으로 인쇄처가 계산합니다.'+(e?' (참고 추정: '+e.paper+' 기준 약 '+e.mm+'mm — 버튼을 눌러야 입력됩니다)':'');if(e){const use=btn('추정값 '+e.mm+'mm 넣기',()=>{spine.value=e.mm;draw()},'ghost');pages.append(' ',use)}if(official&&window.NBPodUI)pages.append(' ',btn('공식 규격으로 책등 정하기',()=>{keep();x();NBPodUI.open()},'ghost'));draw()}).catch(()=>{pages.textContent=''});
 /* unified edits for all 48 designs (stored per book; designs and earlier saved settings are not changed).
    Controls that a design cannot use are disabled with the reason shown. */
 const info={...(state.bookInfo||{})};const pvDoc=()=>({...state,bookInfo:{...(state.bookInfo||{}),...info}});
 const ed=$('details','edu-cv-edit');ed.open=true;ed.append($('summary',null,'표지 편집 — 색상·서체·사진·글'));const ef=$('div','edu-form');ed.append(ef);
 const cur=()=>C.DESIGNS.find(d=>d.id===opts.design)||{};
 const bgI=f('배경색',$('input'),ef);bgI.type='color';const acI=f('강조색',$('input'),ef);acI.type='color';
 const fontS=f('제목 서체',$('select'),ef);for(const [v,l] of [['','디자인 기본'],['serif','명조'],['sans','고딕']]){const o=$('option',null,l);o.value=v;fontS.append(o)}
 const artL=$('label','edu-check');const artC=$('input');artC.type='checkbox';const artT=$('span',null,' 그래픽 표시');artL.append(artC,artT);ef.append(artL);
 const frL=$('label','edu-check');const frC=$('input');frC.type='checkbox';frL.append(frC,$('span',null,' 미리보기·통합 PDF 맨 앞에 이 겉표지 넣기 (속표지는 본문에 그대로 둡니다)'));ef.append(frL);
 const ph=f('사진 교체 (원본 그대로, 큰 사진만 자동 축소)',$('input'),ef);ph.type='file';ph.accept='image/*';
 const posS=f('사진 위치',$('select'),ef);for(const [v,l] of [['','디자인 기본'],['center','가운데'],['center 25%','위쪽'],['center 75%','아래쪽'],['25% center','왼쪽'],['75% center','오른쪽']]){const o=$('option',null,l);o.value=v;posS.append(o)}
 const phInfo=$('p','edu-muted');ef.append(phInfo);
 const txt=(label,key,long)=>{const i=f(label,$(long?'textarea':'input'),ef);if(long)i.rows=3;i.value=info[key]||'';i.oninput=()=>{info[key]=i.value;drawSoon()};return i};
 txt('부제','subtitle');txt('지은이','author');txt('출판사','publisher');txt('뒤표지 소개문','blurb',true);
 const adv=$('details','edu-cv-edit');adv.append($('summary',null,'제목 배치 조정 (전문 설정)'));const af=$('div','edu-form');adv.append(af);ef.append(adv);
 const scI=f('제목 크기 (%)',$('input'),af);scI.type='range';scI.min=70;scI.max=140;scI.step=5;const scV=$('span','edu-muted');af.append(scV);
 const sxI=f('제목 가로 위치 (mm, − 왼쪽 / + 오른쪽)',$('input'),af);sxI.type='number';sxI.min=-20;sxI.max=20;sxI.step=1;
 const syI=f('제목 세로 위치 (mm, − 위 / + 아래)',$('input'),af);syI.type='number';syI.min=-30;syI.max=30;syI.step=1;
 const brI=f('제목 줄바꿈 (Enter로 줄을 나눕니다 · 글자는 도서 정보 제목과 같아야 합니다)',$('textarea'),af);brI.rows=3;const brMsg=$('p','edu-muted');af.append(brMsg);
 const reset=btn('편집 되돌리기',()=>{opts.override={};Object.assign(info,state.bookInfo||{});draw()},'ghost');ef.append(reset);
 const hex=v=>/^#[0-9a-f]{6}$/i.test(v||'')?v:'#ffffff';let soon=0;const drawSoon=()=>{clearTimeout(soon);soon=setTimeout(()=>draw(),250)};
 const syncEdit=()=>{const d=cur(),o=opts.override,art=d.style==='art';bgI.value=hex(o.bg||d.bg);acI.value=hex(o.accent||d.accent);fontS.value=o.titleFont||'';
  artC.checked=!o.hideArt;artC.disabled=!art;artT.textContent=art?' 그래픽 표시':' 그래픽 표시 (이 디자인은 그래픽이 디자인과 한 몸이어서 끌 수 없습니다)';frC.checked=opts.front;
  ph.disabled=posS.disabled=!d.photo;posS.value=o.photoPos||'';if(!d.photo)phInfo.textContent='이 디자인에는 사진 자리가 없습니다.';
  scI.value=Math.round((o.titleScale||1)*100);scV.textContent=scI.value+'%';sxI.value=(o.titleShift||{}).x||0;syI.value=(o.titleShift||{}).y||0;
  const base=info.title||state.title||'';if(document.activeElement!==brI)brI.value=o.titleText&&o.titleText.replace(/\s+/g,'')===base.replace(/\s+/g,'')?o.titleText:base};
 const recolor=(key,v)=>{const d=cur(),o=opts.override,orig=d[key];o[key]=v;if(d.style==='art'&&/^#[0-9a-f]{6}$/i.test(orig||'')){o.recolor={...(o.recolor||{})};o.recolor[orig.toUpperCase()]=v}drawSoon()};
 bgI.oninput=()=>recolor('bg',bgI.value);acI.oninput=()=>recolor('accent',acI.value);fontS.onchange=()=>{if(fontS.value)opts.override.titleFont=fontS.value;else delete opts.override.titleFont;draw()};
 artC.onchange=()=>{if(artC.checked)delete opts.override.hideArt;else opts.override.hideArt=true;draw()};frC.onchange=()=>{opts.front=frC.checked;draw()};
 posS.onchange=()=>{if(posS.value)opts.override.photoPos=posS.value;else delete opts.override.photoPos;draw()};
 scI.oninput=()=>{const v=Number(scI.value)/100;if(v===1)delete opts.override.titleScale;else opts.override.titleScale=v;drawSoon()};
 sxI.oninput=syI.oninput=()=>{const x=Number(sxI.value)||0,y=Number(syI.value)||0;if(!x&&!y)delete opts.override.titleShift;else opts.override.titleShift={x,y};drawSoon()};
 brI.oninput=()=>{const base=(info.title||state.title||'').replace(/\s+/g,''),v=brI.value;if(v.replace(/\s+/g,'')!==base){brMsg.textContent='줄바꿈과 띄어쓰기만 바꿀 수 있습니다. 제목 글자는 도서 정보에서 고칩니다.';return}brMsg.textContent='';if(v.includes('\n'))opts.override.titleText=v;else delete opts.override.titleText;drawSoon()};
 ph.onchange=async()=>{const fl=ph.files&&ph.files[0];ph.value='';if(!fl)return;const work=(async()=>{try{phInfo.textContent='사진을 넣는 중입니다…';const r=await resampleImage(fl,6000);let src=r.url;/* a large photo would fill the small text storage: it goes to the photo store at once */if(src.length>1.2e6&&window.NBBookAssets)try{src=await NBBookAssets.storeImage(src,{docId:state.id,name:'표지 사진'})}catch(e){}opts.override.photo=src;opts.override.photoPx=r.w+'×'+r.h+'px'+(r.down?' (원본 '+r.ow+'×'+r.oh+'px에서 축소)':'');draw()}catch(e){toast(e.message)}})();coverWork=work;await work};
 /* effective resolution of every photo at its printed size (never upscaled to pass) */
 const ppiCheck=async(out)=>{const els=[...out.el.querySelectorAll('.bc-photo')];if(!els.length||!cur().photo)return;const k=out.el.getBoundingClientRect().width/out.geometry.width;let worst=null;
  for(const e of els){const m=/url\("?([^")]+)"?\)/.exec(e.style.backgroundImage||'');if(!m)continue;const im=new Image();im.src=m[1];try{await im.decode()}catch(err){continue}
   const r=e.getBoundingClientRect(),wIn=r.width/k/25.4,hIn=r.height/k/25.4,bs=e.style.backgroundSize,z=/%$/.test(bs)?parseFloat(bs)/100:1;if(!wIn||!hIn)continue;
   const ppi=bs==='cover'||!bs?Math.min(im.naturalWidth/wIn,im.naturalHeight/hIn):im.naturalWidth/(wIn*z);if(!worst||ppi<worst.ppi)worst={ppi:Math.round(ppi),w:Math.round(wIn*25.4),h:Math.round(hIn*25.4),src:im.naturalWidth+'×'+im.naturalHeight}}
  if(!worst)return;phInfo.textContent=(opts.override.photo?'교체한 사진 '+(opts.override.photoPx||''):'디자인 기본 사진')+' · 인쇄 크기 약 '+worst.w+'×'+worst.h+'mm에서 유효 '+worst.ppi+'ppi'+(worst.ppi>=300?' — 인쇄 권장 기준(300ppi) 충족':' — 300ppi 미만: 인쇄 전 더 큰 원본 사진으로 바꾸기를 권합니다 (확대해서 통과시키지 않습니다)');phInfo.className=worst.ppi>=300?'edu-muted':'edu-warn'};
 /* series presets: the shared look (design, colours, font, trim) — title, volume and blurb stay per book */
 const pr=$('details','edu-cv-edit');pr.append($('summary',null,'시리즈 프리셋'));const pf=$('div','edu-form');pr.append(pf);
 const prS=f('저장된 프리셋',$('select'),pf);const fillPresets=()=>{prS.replaceChildren();const l=loadPresets();const o0=$('option',null,l.length?'선택…':'저장된 프리셋 없음');o0.value='';prS.append(o0);l.forEach((p,i)=>{const o=$('option',null,p.name);o.value=String(i);prS.append(o)})};fillPresets();
 pf.append(btn('프리셋 적용',()=>{const p=loadPresets()[+prS.value];if(!p)return toast('프리셋을 고르세요.');if(!listed(p.design))return toast('이 프리셋의 디자인을 찾을 수 없습니다.');opts.design=p.design;opts.override={...(p.override||{})};fam=(cat.find(x=>x.id===p.design)||{}).family||fam;if(p.page&&(p.page.width!==state.page.width||p.page.height!==state.page.height))toast('프리셋 판형 '+p.page.width+'×'+p.page.height+'mm와 이 책의 판형이 다릅니다. 판형은 전문 설정에서 바꿉니다.');draw()},'ghost'),
  btn('현재 표지를 프리셋으로 저장',()=>{const name=prompt('프리셋 이름 (예: 처음 만나는 성경 시리즈)',state.bookInfo?.series||'');if(!name)return;const {photo,photoPx,...ov}=opts.override;const l=loadPresets().filter(p=>p.name!==name);l.unshift({name,design:opts.design,override:ov,page:{width:state.page.width,height:state.page.height},saved:new Date().toISOString().slice(0,10)});if(savePresets(l)){fillPresets();toast('시리즈 프리셋을 저장했습니다. 권별 제목·권수·색상은 도서 정보와 위 편집에서 바꿉니다.')}},'ghost'),
  $('p','edu-muted','공통: 디자인·서체·레이아웃·책등 구성·그래픽 배치. 권별: 제목·부제·시리즈명·권수(도서 정보), 대표 색상·사진(위 편집).'));
 const drawPicks=()=>{tabs.replaceChildren();for(const [k,l] of (C.FAMILIES||[['legacy','표지']])){const n=cat.filter(x=>x.family===k).length;if(!n)continue;tabs.append(btn(l+' '+n,()=>{fam=k;drawPicks()},k===fam?'primary':'ghost'))}
  pick.replaceChildren();for(const it of cat.filter(x=>x.family===fam)){const card=$('button','edu-cv-card'+(it.id===opts.design?' sel':''));card.type='button';card.onclick=()=>{if(it.id!==opts.design){opts.design=it.id;opts.override={}}else if(!chosen)touched=true;draw()};
   try{card.append(coverFront(pvDoc(),it.id,it.id===opts.design?opts.override:{},96))}catch(e){card.append($('div','edu-muted','미리보기 오류'))}
   card.append($('span','edu-cv-name',(it.recommended?'추천 · ':'')+it.name),$('span','edu-cv-group',it.group));pick.append(card)}};
 const draw=()=>{opts.platform=plat.value;opts.spineMm=spine.value;opts.bleed=C.PLATFORM[opts.platform].bleed;drawPicks();syncEdit();
  const out=C.build(pvDoc(),opts.design,opts);pv.replaceChildren();const wrap=$('div','edu-cover-scale');wrap.append(out.el);pv.append(wrap);const avail=Math.max(240,(pv.getBoundingClientRect().width||540)-24),natural=out.el.getBoundingClientRect().width||out.geometry.width*3.7795;wrap.style.zoom=Math.min(1,avail/natural);
  ppiCheck(out).catch(()=>{});const s=C.status(pvDoc(),opts);st.replaceChildren($('p',null,'전개도 '+out.geometry.width+'×'+out.geometry.height+'mm (재단 여분 '+out.geometry.bleed+'mm 포함) · '+s.platform.source));for(const i of s.issues)st.append($('p',i.level==='VERIFY'?'edu-warn':'edu-muted',(i.level==='VERIFY'?'확인 필요 · ':'')+i.text));
  st.append($('p','edu-muted','점선 안내 상자와 편집용 안내선은 화면에만 보이고 PDF·인쇄에는 나오지 않습니다. 고른 표지와 편집 내용은 바로 책에 적용되고 자동 저장됩니다.'));if(!chosen&&!touched)st.prepend($('p','edu-warn','아직 이 책에 디자인 표지가 없습니다. 위에서 디자인을 누르면 적용됩니다.'));applySoon()};
 if(state.pod){plat.value=state.pod.platform;plat.disabled=true;spine.readOnly=true;spine.title='「출판 검수」에서 정한 공식 규격입니다'}
 plat.onchange=spine.oninput=draw;body.append(tabs,pick,pv,st,ed,pr,form);
 /* PA-COVER-APPLICATION-HOTFIX-01: every choice or edit applies to the book at once (autosaved, undoable); the preview's
    outer cover page is swapped in place, the body is not typeset again (book-info text changes do re-typeset). */
 const sig=()=>JSON.stringify([opts.design,opts.override,opts.front,Number(opts.spineMm)||0,opts.platform,['subtitle','author','publisher','blurb'].map(k=>info[k]||'')]);let lastSig=sig(),applyT=0;
 /* chosen: this book already has a designed cover; until a design is touched, only looking at this window adds none */
 const applyNow=()=>{clearTimeout(applyT);opts.platform=plat.value;opts.spineMm=spine.value;if(sig()===lastSig&&!touched)return;touched=false;chosen=true;const textChanged=['subtitle','author','publisher','blurb'].some(k=>(info[k]||'')!==((state.bookInfo||{})[k]||''));lastSig=sig();keep({noRender:!textChanged});if(textChanged){drawAll();preview()}else refreshCoverPreview()};
 const applySoon=()=>{if(sig()===lastSig&&!touched)return;clearTimeout(applyT);applyT=setTimeout(applyNow,300)};
 const keep=(o={})=>commit(()=>{const changed=['subtitle','author','publisher','blurb'].some(k=>(info[k]||'')!==((state.bookInfo||{})[k]||''));if(changed)M.syncBookInfo(state,{...(state.bookInfo||{}),...info});state.coverSpec={design:opts.design,spineMm:Number(opts.spineMm)||0,platform:opts.platform,bleed:opts.bleed,override:opts.override,front:opts.front}},o);
 const x=dialog('표지 (앞표지 · 책등 · 뒤표지)',[body],[btn('책 출력',()=>{x();showOutput()},'primary'),btn('도서 정보',()=>{x();bookInfoDialog()},'ghost'),btn('닫기',()=>x(),'ghost')],applyNow);
 (window.NBBookAssets?NBBookAssets.preload(state).catch(()=>{}):Promise.resolve()).then(()=>requestAnimationFrame(draw))}
let coverWork=null;
async function frontPNG(doc,dpi=300){const C=window.NBBookCover,cs=doc.coverSpec||{};const o=C.build(doc,cs.design,{spineMm:Number(cs.spineMm)||0,bleed:0,override:cs.override});o.el.querySelectorAll('.bc-guide').forEach(x=>x.remove());
 const g=o.geometry,host=$('div');Object.assign(host.style,{position:'fixed',left:'-30000px',top:0,width:g.trimW+'mm',height:g.trimH+'mm',overflow:'hidden'});Object.assign(o.el.style,{position:'absolute',left:-g.frontX+'mm',top:-g.top+'mm',margin:0});host.append(o.el);document.body.append(host);
 try{await document.fonts.ready;const toData=async u=>{const b=await (await fetch(u)).blob();return await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)})};
  for(const e of o.el.querySelectorAll('[style*="url("]')){const m=/url\("?([^")]+)"?\)/.exec(e.style.backgroundImage||'');if(m&&!/^data:/.test(m[1]))e.style.backgroundImage='url("'+await toData(m[1])+'")'}
  const chars=new Set([...o.el.textContent]);const fams=new Set([...o.el.querySelectorAll('*')].map(e=>(getComputedStyle(e).fontFamily||'').split(',')[0].replace(/["']/g,'').trim()));let css='';
  for(const sh of document.styleSheets){let rules;try{rules=sh.cssRules}catch(e){continue}for(const r of rules){if(!(r instanceof CSSFontFaceRule))continue;const fam=r.style.getPropertyValue('font-family').replace(/["']/g,'').trim();if(!fams.has(fam))continue;
   const ur=r.style.getPropertyValue('unicode-range');if(ur){const hit=ur.split(',').some(part=>{const m=/U\+([0-9A-F?]+)(?:-([0-9A-F]+))?/i.exec(part.trim());if(!m)return false;const lo=parseInt(m[1].replace(/\?/g,'0'),16),hi=m[2]?parseInt(m[2],16):parseInt(m[1].replace(/\?/g,'F'),16);for(const ch of chars){const c=ch.codePointAt(0);if(c>=lo&&c<=hi)return true}return false});if(!hit)continue}
   const src=/url\(["']?([^"')]+)["']?\)/.exec(r.style.getPropertyValue('src'));if(!src)continue;const url=new URL(src[1],sh.href||location.href).href;css+='@font-face{font-family:"'+fam+'";font-weight:'+(r.style.getPropertyValue('font-weight')||'normal')+';font-style:'+(r.style.getPropertyValue('font-style')||'normal')+';src:url('+await toData(url)+')}'}}
  const pxmm=96/25.4,w=Math.round(g.trimW*pxmm),h=Math.round(g.trimH*pxmm),xml=new XMLSerializer().serializeToString(host);
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><style>'+css+'</style><foreignObject width="100%" height="100%">'+xml.replace(/left: ?-30000px;?/,'left:0;')+'</foreignObject></svg>';
  const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);await img.decode();await new Promise(r=>setTimeout(r,200));
  const k=dpi/96,cv=document.createElement('canvas');cv.width=Math.round(w*k);cv.height=Math.round(h*k);const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(img,0,0,cv.width,cv.height);
  return await new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('PNG를 만들지 못했습니다.')),'image/png'))}finally{host.remove()}}
/* the cover alone (back · spine · front on one sheet), only when it was asked for in an output menu */
async function printBookCover(doc){const C=window.NBBookCover,cs=doc.coverSpec||{};if(!C.DESIGNS.some(d=>d.id===cs.design))throw Error('선택한 표지 디자인을 찾을 수 없습니다. 표지 창에서 표지를 다시 골라 주세요.');await window.NBBookAssets?.preload(doc);
 const o={...cs,spineMm:Number(cs.spineMm)||0},s=C.status(doc,o);if(!s.ok&&!confirm('책등 두께 등 확인할 항목이 남아 있습니다. 교정용으로 출력할까요?'))return;const out=C.build(doc,cs.design,o);if(out.el.dataset.lostPhoto)throw Error('표지 사진을 이 기기에서 찾을 수 없습니다. 표지 창에서 사진을 다시 넣어 주세요.');return printSpread(out.el,out.geometry,doc.title)}
async function printSpread(node,geometry,title,printer){const P=window.NBMobilePdf;if(!printer&&P&&P.mobile()){const c=node.cloneNode(true);c.querySelectorAll('.bc-guide').forEach(x=>x.remove());c.style.margin=0;return P.open({els:[c],mm:{w:geometry.width,h:geometry.height},bleed:geometry.bleed||0,title:M.titleText(title||''),name:NBFileName.file(M.titleText(title||'')||'제목 없음','표지','pdf'),print:()=>printSpread(node,geometry,title,true)})}
 window.NBPrintFidelity?.flush?.();const out={el:node,geometry};const D=document,oldTitle=D.title,newTitle=title?NBFileName.base(M.titleText(title),'표지'):'';let box=D.getElementById('edPrint');if(!box){box=$('div');box.id='edPrint';D.body.appendChild(box)}box.replaceChildren(out.el);
 let stl=D.getElementById('edPageSize');if(!stl){stl=$('style');stl.id='edPageSize';D.head.appendChild(stl)}stl.textContent='@page{size:'+out.geometry.width+'mm '+out.geometry.height+'mm;margin:0}#edPrint .bc-guide{display:none!important}';
 D.body.classList.add('ed-printing');const done=()=>{D.body.classList.remove('ed-printing');stl.remove();box.replaceChildren();if(newTitle&&D.title===newTitle)D.title=oldTitle;window.removeEventListener('afterprint',after)};const after=()=>{const F=window.NBPrintFidelity;F&&F.release?F.release(done):done()};window.addEventListener('afterprint',after);
 try{const pr=window.NBPrintFidelity?await window.NBPrintFidelity.ready(box):null;window.__paLastPrintReport=pr;if(pr&&pr.missing.length)toast('불러오지 못한 이미지 '+pr.missing.length+'개가 있습니다. 인쇄 미리보기에서 확인해 주세요.');if(newTitle)D.title=newTitle;window.print();return pr}catch(e){done();throw e}}
function openSampleFlow(pre){if(!T||!T.SAMPLES)return;if(!root)build();root.hidden=false;document.body.classList.add('edu-open');window.NBUX?.hideHome?.();
 const ids=Object.keys(T.SAMPLES).filter(id=>T.TEMPLATES[T.SAMPLES[id].template]?.review!=='PENDING');let chosen=pre&&T.SAMPLES[pre]?pre:ids[0];const grid=$('div','edu-bookgrid');
 const drawGrid=()=>{grid.replaceChildren();for(const id of ids){const s=T.SAMPLES[id],t=T.TEMPLATES[s.template];const c=bookCard(t,()=>{chosen=id;drawGrid()});c.classList.toggle('on',id===chosen);c.querySelector('.edu-bookname').textContent=s.info.title;c.querySelector('.edu-bookswatch b').textContent=s.info.title;grid.append(c)}};drawGrid();
 const form=$('div','edu-form');const inputs={};for(const [k,l] of [['title','책 제목'],['subtitle','부제'],['author','지은이'],['publisher','출판사'],['date','발행일 (미정이면 비움)'],['isbn','ISBN (미발급이면 비움)'],['blurb','책 소개'],['authorBio','지은이 소개']]){const r=$('label','edu-field');r.append($('span',null,l));const long=k==='blurb'||k==='authorBio';const i=$(long?'textarea':'input');if(long)i.rows=3;inputs[k]=i;r.append(i);form.append(r)}
 const mr=$('label','edu-field');mr.append($('span',null,'원고 (선택 · 비워 두면 견본 글로 미리 봅니다)'));const ta=$('textarea');ta.rows=8;ta.placeholder='원고를 붙여넣으세요. # 장 제목, ## 소제목, > 인용, [^1] 각주를 알아봅니다.';mr.append(ta);form.append(mr);
 const x=dialog('견본 도서로 책 만들기',[$('p','edu-muted','① 견본 도서 고르기 → ② 도서 정보 → ③ 원고 붙여넣기 → 자동 조판. 원고를 넣으면 견본 글은 빠지고 표지·속표지·판권·차례 구성만 남습니다.'),grid,form],[btn('책 만들기',()=>{const info={};for(const [k,i] of Object.entries(inputs))if(i.value.trim())info[k]=i.value.trim();let d;try{d=T.instantiateSample(M,chosen,{info,manuscript:ta.value})}catch(e){return toast(e.message)}x();newDoc(d);toast(ta.value.trim()?'원고로 책을 조판했습니다. 표지는 상단 「표지」에서 만드세요.':'견본 도서를 열었습니다. 원고는 「구조」에서 바꾸거나 다시 이 화면에서 붙여넣으세요.')},'primary'),btn('취소',()=>{x();if(!state)close()},'ghost')])}
function newDoc(d){flushPending();state=d;sel=d.blocks[0]?.id||null;undo=[];redo=[];persist();drawAll();preview()}
/* ---------- import (safe: parsed as data, never executed; original file untouched) ---------- */
function importFlow(preferWorbs=false){const inp=$('input');inp.type='file';inp.accept='.txt,.md,.markdown,.json,.zip,text/plain,text/markdown,application/json,application/zip';
 inp.onchange=async()=>{const f=inp.files[0];if(!f)return;const zip=/\.zip$/i.test(f.name);/* our own backups may carry photos, so only plain manuscripts keep the 8MB limit */
  if(!zip&&f.size>(/\.json$/i.test(f.name)?256:8)*1024*1024)return toast((/\.json$/i.test(f.name)?'256':'8')+'MB 이하 파일만 가져올 수 있습니다.');let text='';if(!zip)try{text=await f.text()}catch{return toast('파일을 읽지 못했습니다.')}
  let doc,err=null,pack=null;try{if(zip){pack=await window.NBBackup.readBook(f);doc=M.fromJSON(pack.json)}else if(/\.json$/i.test(f.name)){const q=JSON.parse(text);doc=M.fromJSON(q);if(q.format===M.FORMAT&&!preferWorbs)pack={images:[],warnings:[]}}else if(/\.(md|markdown)$/i.test(f.name))doc=M.fromMarkdown(text);else doc=M.fromText(text)}catch(e){err=e.message}
  if(doc&&!pack&&!/\.json$/i.test(f.name))doc.originalSource={format:/\.(md|markdown)$/i.test(f.name)?'markdown':'text',text};
  if(err){dialog('가져오기 실패',[$('p',null,err)],[btn('확인',e=>e.target.closest('.edu-dlg').remove())]);return}
  if(pack)return restoreDialog(doc,pack,f.name);
  if(loadStore().docs[doc.id])doc.id=freshId();
  const counts={};for(const b of doc.blocks)counts[b.type]=(counts[b.type]||0)+1;const ul=$('ul','edu-muted');for(const [k,v] of Object.entries(counts))ul.append($('li',null,(LABEL[k]||k)+' '+v));
  const sample=$('div','edu-sample');for(const b of doc.blocks.slice(0,8))sample.append($('div',null,'['+(LABEL[b.type]||b.type)+'] '+String(b.text||b.title||'').slice(0,80)));
  const v=M.validate(doc);const suggested=M.detectWorbs(doc);
   const choice=$('label','edu-field');choice.append($('span',null,'조판 템플릿'));const mode=$('select');for(const [val,label] of [['standard','기존 전문 조판'],['worbs','WORBS 연구 전용']]){const o=$('option',null,label);o.value=val;mode.append(o)}mode.value=preferWorbs||suggested?'worbs':'standard';choice.append(mode);
   const front=$('label','edu-field');const fc=$('input');fc.type='checkbox';fc.checked=false;front.append($('span',null,'표지와 자동 목차 추가 (긴 연구서용)'),fc);front.hidden=mode.value!=='worbs';mode.onchange=()=>front.hidden=mode.value!=='worbs';
   const x=dialog('가져오기 미리보기 — '+f.name,[$('p',null,'블록 '+doc.blocks.length+'개 · 각주 '+Object.keys(doc.footnotes||{}).length+'개'+(v.length?' · 확인 필요 '+v.length:'')),choice,front,ul,sample,$('p','edu-muted','원본 파일은 변경하지 않습니다. 저장하면 새 전문 편집 문서로 만들어집니다.')],
   [btn('새 문서로 저장',()=>{x();const nd=mode.value==='worbs'?M.applyWorbs(doc,{frontMatter:fc.checked,copy:/\.json$/i.test(f.name)}):doc;if(!/\.json$/i.test(f.name)){nd.title=M.titleText(nd.title);M.applyFlow(nd)}newDoc(nd);toast('가져온 원고를 새 문서로 저장했습니다.')},'primary'),btn('취소',()=>x(),'ghost')])};
 inp.click()}
/* PA-BACKUP-RESTORE-SAFETY-01: a book backup never replaces a book unless that is chosen and confirmed */
const freshId=()=>{const s=loadStore();let id;do id=M.uid('doc');while(s.docs[id]);return id};
const dateOf=d=>{const t=new Date(d.modified||'');return isNaN(t)?'날짜 기록 없음':t.toLocaleString('ko-KR',{dateStyle:'medium',timeStyle:'short'})};
/* the saved book list cannot be read: keep the original first, then continue with what can be read */
function damagedDialog(){if(!root||root.querySelector('.edu-damaged'))return;const raw=localStorage.getItem(KEY),kept=loadStore(),prev=readStore(localStorage.getItem(BACKUP)),U=window.NBBackupUI,n=s=>Object.keys(s.docs).length;
 const msg=$('p','edu-warn');msg.hidden=true;msg.setAttribute('role','alert');const all=[];
 const use=(label,s,cls)=>{const b=btn(label,async()=>{all.forEach(x=>x.disabled=true);try{await replaceDamaged(raw,s);x();if(state){sel=state.blocks.some(k=>k.id===sel)?sel:state.blocks[0]?.id;drawAll();preview();status('저장됨')}else showStart();toast('손상된 원문을 보관하고 책 '+n(loadStore())+'권으로 계속합니다. 원문은 「복구용 저장본」에 있습니다.')}catch(e){msg.textContent=String(e&&e.message||e);msg.hidden=false;all.forEach(x=>x.disabled=false)}},cls);all.push(b);return b};
 const x=dialog('저장된 책을 읽을 수 없습니다',[$('p',null,'책 목록의 저장 내용이 손상되어 자동 저장을 멈췄습니다. 손상된 원문은 지우거나 덮어쓰지 않고 그대로 두었습니다.'),...(state?[$('p','edu-warn','지금 열린 책 「'+(M.titleText(state.title)||'제목 없음')+'」의 새 내용은 아직 저장되지 않았습니다. 아래에서 계속할 방법을 고르면 함께 저장합니다.')]:[]),
  $('p','edu-muted','어느 방법을 골라도 손상된 원문을 먼저 이 브라우저의 복구용 저장본에 보관합니다. 「내 서재」의 「전체 백업 복원」으로 되살릴 수도 있습니다.'),msg],
  [...(!prev.damaged&&n(prev)?[use('이전 저장본으로 복구 ('+n(prev)+'권)',prev,'primary')]:[]),use(n(kept)?'읽을 수 있는 책 '+n(kept)+'권으로 계속':'빈 목록으로 시작',{...kept,damaged:undefined},'ghost'),
   btn('손상된 원문 내려받기',()=>U.saveBlob(new Blob([raw??''],{type:'text/plain'}),NBFileName.backup('손상된책목록원문','txt')),'ghost'),btn('나중에',()=>{x();if(!state)close()},'ghost')]);root.lastElementChild.classList.add('edu-damaged')}
async function replaceDamaged(raw,s){await window.NBBackup.keepCopy(window.NBBookAssets,'damaged','손상된 책 목록',raw);const next={docs:{...s.docs},current:s.current};if(state){next.docs[state.id]=state;next.current=state.id}
 if(localStorage.getItem(KEY)!==raw)throw Error('다른 창에서 내용이 바뀌었습니다. 이 창을 닫고 다시 열어 주세요.');const text=JSON.stringify(storable(next));
 try{localStorage.setItem(KEY,text);if(localStorage.getItem(KEY)!==text)throw 0}catch{try{localStorage.setItem(KEY,raw)}catch{}throw Error('저장 공간이 부족해 바꾸지 못했습니다. 손상된 원문은 그대로입니다.')}unsaved=false}
/* writes one book and reads it back; on failure both saved values are exactly as before */
function storeBook(d){const before=[localStorage.getItem(KEY),localStorage.getItem(BACKUP)];let s;s=readStore(before[0]);if(s.damaged){throw Error('저장된 책 목록을 읽을 수 없어 복원하지 않았습니다. 「내 서재」의 「플랫폼 전체 백업」으로 원문을 먼저 보관하세요.')}
 s.docs[d.id]=d;s.current=d.id;const next=JSON.stringify(storable(s));
 try{localStorage.removeItem(BACKUP);localStorage.setItem(KEY,next);if(localStorage.getItem(KEY)!==next)throw 0}
 catch{localStorage.removeItem(KEY);if(before[0]!=null)localStorage.setItem(KEY,before[0]);if(before[1]!=null)localStorage.setItem(BACKUP,before[1]);return false}
 if(before[0]!=null)try{localStorage.setItem(BACKUP,before[0])}catch{}return true}
async function restoreBook(doc,mode,images=[]){const B=window.NBBackup,A=window.NBBookAssets;flushPending();let d=M.clone(doc);
 if(state){const kept=loadStore().docs[state.id];if(!kept||kept.modified!==state.modified)throw Error('지금 열린 책이 아직 저장되지 않았습니다. 먼저 그 책을 백업하세요.')}
 if(mode==='replace'){const old=loadStore().docs[d.id];if(!old)throw Error('교체할 책이 없습니다.');await B.keepCopy(A,'book',M.titleText(old.title)||'제목 없음',M.toStored(old))}else d.id=freshId();
 d.modified=new Date().toISOString();const {undo}=await B.addImages(images,A);
 try{let ok=storeBook(d);if(!ok&&hasEmbeddedImages(d)){d=(await A.migrateDoc(d)).doc;ok=storeBook(d)}if(!ok)throw Error('저장 공간이 부족해 복원하지 못했습니다. 기존 책은 그대로입니다.')}catch(e){await undo().catch(()=>{});throw e}
 if(mode==='replace')B.prune(A,'book').catch(()=>{});
 outputPrefs=null;if(!root)build();root.querySelectorAll('.edu-dlg').forEach(x=>x.remove());root.hidden=false;document.body.classList.add('edu-open');state=d;sel=d.blocks[0]?.id||null;undo_reset();drawAll();preview();
 toast(mode==='replace'?'기존 문서를 백업 내용으로 교체했습니다. 이전 내용은 「복구용 저장본」에 있습니다.':'새 문서로 복원했습니다. 기존 문서는 그대로입니다.');return d.id}
const undo_reset=()=>{undo=[];redo=[]};
function restoreDialog(doc,pack,name){const U=window.NBBackupUI,old=loadStore().docs[doc.id],title=M.titleText(doc.title)||'제목 없음';
 const rows=[['new','새 문서로 복원',old?'지금 있는 책은 그대로 두고 따로 저장합니다.':'새 책으로 저장합니다.']];if(old)rows.push(['replace','기존 문서 교체','「'+(M.titleText(old.title)||'제목 없음')+'」의 내용이 백업 내용으로 바뀝니다. 바꾸기 전 내용은 복구용 저장본에 보관합니다.']);
 const c=U.choice('eduRestore',rows),ok=U.agree('기존 문서의 내용이 바뀌는 것을 확인했습니다');ok.label.hidden=true;const msg=$('p','edu-warn');msg.hidden=true;msg.setAttribute('role','alert');
 const go=btn('새 문서로 복원',async()=>{go.disabled=true;try{await restoreBook(doc,c.get(),pack.images)}catch(e){msg.textContent=String(e.message||e);msg.hidden=false;go.disabled=false}},'primary');go.id='eduRestoreGo';
 c.box.onchange=ok.box.onchange=()=>{const r=c.get()==='replace';ok.label.hidden=!r;go.textContent=r?'기존 문서 교체':'새 문서로 복원';go.disabled=r&&!ok.box.checked};
 const x=dialog('책 백업 복원',[$('p',null,'「'+title+'」 · '+doc.blocks.length+'블록 · 사진 '+pack.images.length+'개 · 마지막 수정 '+dateOf(doc)),...(old?[$('p',(old.modified||'')>(doc.modified||'')?'edu-warn':'edu-muted','같은 책이 이미 있습니다. 지금 책의 마지막 수정: '+dateOf(old)+((old.modified||'')>(doc.modified||'')?' (백업보다 새 내용입니다)':''))]:[]),...pack.warnings.map(w=>$('p','edu-warn',w)),c.box,ok.label,msg,$('p','edu-muted','아직 아무것도 바꾸지 않았습니다. 파일: '+name)],[go,btn('취소',()=>x(),'ghost')])}
/* ---------- structure navigator ---------- */
function drawNav(){navEl.textContent='';const add=btn('+ 블록 추가',()=>addMenu(),'primary wide');add.id='eduAdd';navEl.append(add);
 const ul=$('ol','edu-tree');ul.setAttribute('aria-label','문서 구조');
 for(const b of state.blocks){const li=$('li','edu-node t-'+b.type+(b.id===sel?' on':''));li.tabIndex=0;li.dataset.id=b.id;li.setAttribute('aria-current',b.id===sel?'true':'false');
  const name=M.plain(M.parseInline(b.title||b.text||b.lemma||b.caption||'')).slice(0,40);li.append($('span','edu-type',LABEL[b.type]||b.type),$('span','edu-name',name));
  li.onclick=()=>{sel=b.id;drawNav();drawEditor();if(matchMedia('(max-width:899px)').matches)setTab('edit');scrollPreviewTo(b.id)};li.onkeydown=e=>{if(e.key==='Enter')li.click()};ul.append(li)}
 navEl.append(ul);
 const tools=$('div','edu-navtools');tools.append(btn('도서 정보',bookInfoDialog,'ghost'),btn('표지',coverDialog,'ghost'),btn('각주 관리',footnoteManager,'ghost'),btn('참고문헌 관리',bibManager,'ghost'),btn('문서 설정',docSettings,'ghost'));navEl.append(tools)}
function addMenu(){const wrap=$('div','edu-addgrid');for(const [g,types] of GROUPS){wrap.append($('h3',null,g));const row=$('div','edu-addrow');for(const t of types)row.append(btn(LABEL[t],()=>{x();insertBlock(t)},'ghost'));wrap.append(row)}
 const x=dialog('블록 추가',[wrap],[btn('닫기',()=>x(),'ghost')])}
function blankBlock(t){const b={id:M.uid(),type:t};for(const [k,,kind] of F[t]||[]){if(kind==='lines'||kind==='csv')b[k]=[];else if(kind==='rows')b[k]=[];else if(kind==='nodes')b[k]=[];else if(kind==='bool')b[k]=k==='markUnverified';else if(kind==='lang')b[k]='heb';else if(kind==='kind')b[k]='scripture';else if(kind!=='num'&&kind!=='image'&&kind!=='pipe')b[k]=''}if(t==='h1'||t==='h2'||t==='h3'||t==='para')b.text='';if(t==='diagram'){b.kind='mermaid';b.source='flowchart TD\n  A[시작] --> B[다음 단계]'}return b}
function insertBlock(t){const b=blankBlock(t);commit(()=>{const i=state.blocks.findIndex(x=>x.id===sel);state.blocks.splice(i<0?state.blocks.length:i+1,0,b);sel=b.id});drawEditor()}
/* ---------- block editor ---------- */
function drawEditor(){edEl.textContent='';const b=state.blocks.find(x=>x.id===sel);if(!b){edEl.append($('p','edu-muted','왼쪽 구조에서 블록을 고르거나 새 블록을 추가하세요.'));return}
 const head=$('div','edu-edhead');head.append($('h2',null,LABEL[b.type]||b.type));
 const tb=$('div','edu-edtools');tb.append(btn('위로',()=>commit(()=>M.moveBlock(state,b.id,-1)),'ghost'),btn('아래로',()=>commit(()=>M.moveBlock(state,b.id,1)),'ghost'),btn('복제',()=>commit(()=>{const c={...JSON.parse(JSON.stringify(b)),id:M.uid()};state.blocks.splice(state.blocks.indexOf(b)+1,0,c);sel=c.id}),'ghost'),
  btn('삭제',()=>{if(!confirm('이 블록을 삭제할까요? (되돌리기로 복구할 수 있습니다)'))return;commit(()=>{const i=state.blocks.indexOf(b);const ids=M.refsOfBlock(b);state.blocks.splice(i,1);sel=state.blocks[Math.min(i,state.blocks.length-1)]?.id||null;/* orphaned footnotes stay in doc.footnotes (reported as unused), never silently lost */});drawEditor()},'danger'));
 head.append(tb);edEl.append(head);
 const form=$('div','edu-form');
 for(const [k,label,kind='text'] of F[b.type]||[]){const id='f-'+k;const row=$('label','edu-field');row.htmlFor=id;row.append($('span',null,label));let inp;
  const set=v=>commit(()=>{b[k]=v});
  if(kind==='area'||kind==='area-rtl'||kind==='lines'||kind==='rows'||kind==='nodes'){inp=$('textarea');inp.rows=kind==='area'||kind==='area-rtl'?6:5;
   inp.value=kind==='lines'?(b[k]||[]).join('\n'):kind==='rows'?(b[k]||[]).map(r=>r.join(' | ')).join('\n'):kind==='nodes'?(b[k]||[]).map(n=>[n.label,n.text].filter(x=>x!=null&&x!=='').join(' | ')).join('\n'):(b[k]??'');
   if(kind==='area-rtl'){inp.dir='rtl';inp.lang='he';inp.classList.add('rtl')}
   inp.oninput=()=>{const v=inp.value;set(kind==='lines'?v.split('\n').filter(s=>s.trim()):kind==='rows'?v.split('\n').filter(s=>s.trim()).map(s=>s.split('|').map(c=>c.trim())):kind==='nodes'?v.split('\n').filter(s=>s.trim()).map(s=>{const [l,...r]=s.split('|');return {label:l.trim(),text:r.join('|').trim()}}):v)}}
  else if(kind==='bool'){inp=$('input');inp.type='checkbox';inp.checked=!!b[k];inp.onchange=()=>set(inp.checked)}
  else if(kind==='lang'||kind==='kind'){inp=$('select');for(const [v,l] of kind==='lang'?[['heb','히브리어'],['grc','헬라어']]:[['scripture','성구 색인'],['lemma','원어 색인']]){const o=$('option',null,l);o.value=v;inp.append(o)}inp.value=b[k]||'';inp.onchange=()=>set(inp.value)}
  else if(kind==='dkind'){inp=$('select');for(const [v,l] of Object.entries(window.NBEdDiagram?.KINDS||{})){const o=$('option',null,l);o.value=v;inp.append(o)}inp.value=b[k]||'mermaid';inp.onchange=()=>set(inp.value)}
  else if(kind==='image'){inp=$('input');inp.type='file';inp.accept='image/png,image/jpeg,image/webp';inp.onchange=()=>{const f=inp.files[0];if(!f)return;if(f.size>6*1024*1024)return toast('6MB 이하 이미지만 넣을 수 있습니다.');const r=new FileReader();r.onload=()=>set(r.result);r.readAsDataURL(f)}}
  else{inp=$('input');inp.type=kind==='num'?'number':'text';inp.value=kind==='pipe'?(b[k]||[]).join(' | '):kind==='csv'?(b[k]||[]).join(', '):(b[k]??'');if(b.type==='word-study'&&k==='lemma'&&b.lang==='heb'){inp.dir='rtl';inp.lang='he'}
   inp.oninput=()=>{const v=inp.value;set(kind==='num'?(v===''?undefined:+v):kind==='pipe'?v.split('|').map(s=>s.trim()).filter(Boolean):kind==='csv'?v.split(',').map(s=>s.trim()).filter(Boolean):v)}}
  inp.id=id;row.append(inp);form.append(row)}
 if(state.template?.id==='worbs-research'&&['h1','h2','h3','numbered-heading','para','list','table','morph'].includes(b.type)){
  const row=$('label','edu-field');row.append($('span',null,'WORBS 디자인 역할'));const s=$('select');for(const [v,l] of Object.entries(M.WORBS_ROLES)){const o=$('option',null,l);o.value=v;s.append(o)}s.value=b.worbsRole||'body';s.onchange=()=>commit(()=>{b.worbsRole=s.value});row.append(s);form.append(row);
  if(b.type==='table'&&b.header?.length===2){const row=$('label','edu-field');row.append($('span',null,'첫 열 너비 (%) · 0 = 자동'));const n=$('input');n.type='number';n.min=0;n.max=42;n.value=b.worbsRefWidth||0;n.onchange=()=>commit(()=>{const v=+n.value;if(v===0)delete b.worbsRefWidth;else b.worbsRefWidth=Math.max(18,Math.min(42,v))});row.append(n);form.append(row)}
 }
 if(b.type==='table'||b.type==='morph'){const row=$('label','edu-field');row.append($('span',null,'이 표의 스타일'));const s=tableStyleSelect(b.tableStyle||'','문서 설정 따름');s.onchange=()=>commit(()=>{if(s.value)b.tableStyle=s.value;else delete b.tableStyle});row.append(s);form.append(row)}
 if(b.type==='diagram'){const pick=(id,label,opts,val,fn)=>{const r=$('label','edu-field');r.append($('span',null,label));const s=$('select');s.id=id;for(const [v,l] of opts){const o=$('option',null,l);o.value=v;s.append(o)}s.value=val;s.onchange=()=>commit(()=>fn(s.value));r.append(s);form.append(r)};
  pick('eduDgFit','배치',[['auto','자동 (한 쪽 → 가로 → 나누기)'],['page','세로 한 쪽'],['rotate','가로 한 쪽'],['split','여러 그림으로 나누기']],b.fit||'auto',v=>{if(v==='auto')delete b.fit;else b.fit=v});
  pick('eduDgSemantic','의미 검증',[['','표시 없음'],['HOLD','보류 — 원본 확인 전'],['CONFIRMED','원본과 대조해 확인함']],b.semantic?.state||(M.semanticOf(b)?'HOLD':''),v=>{if(v)b.semantic={...(b.semantic||{}),state:v,at:new Date().toISOString()};else delete b.semantic})}
 if(b.type==='diagram')form.append($('p','edu-muted','흐름도: Mermaid flowchart · 조직도: 들여쓴 목록 · 관계도: 「가 -> 나 : 관계」를 한 줄에 하나씩. 그리지 못하면 경고와 원문이 함께 표시됩니다.'));
 edEl.append(form);
 if(M.textsOf(b).length&&!['cover','pagebreak','divider','toc','bibliography','abbreviations','scripture-index','endnotes'].includes(b.type)){
  const fn=$('div','edu-fnbar');fn.append(btn('각주 추가',()=>{const t=prompt('각주 내용을 입력하세요.');if(!t)return;commit(()=>M.addFootnote(state,b.id,t));drawEditor()},'ghost'));
  const refs=M.refsOfBlock(b);if(refs.length){const n=M.numberNotes(state);fn.append($('span','edu-muted','이 블록의 각주: '+refs.map(r=>n.map[r]?.n??'?').join(', ')))}edEl.append(fn)}
 const help=$('details','edu-help');help.append($('summary',null,'입력 표기법'),$('p',null,'**굵게**  *기울임*  {heb|히브리어}  {grc|헬라어}  {tr|음역}  [^각주id] — 글자 앞에 \\ 를 쓰면 표기법이 아닌 글자로 남습니다. 히브리어는 입력한 순서 그대로 저장되고 화면·PDF에서 오른쪽→왼쪽으로 표시됩니다.'));edEl.append(help)}
/* ---------- managers ---------- */
function footnoteManager(){const n=M.numberNotes(state),list=$('div','edu-list');
 for(const id of n.order){const row=$('div','edu-fnrow');const ta=$('textarea');ta.rows=2;ta.value=state.footnotes[id].text;ta.setAttribute('aria-label','각주 '+n.map[id].n);ta.oninput=()=>commit(()=>{state.footnotes[id].text=ta.value});
  row.append($('b',null,String(n.map[id].n)),ta,btn('본문으로',()=>{x();const b=state.blocks.find(bl=>M.refsOfBlock(bl).includes(id));if(b){sel=b.id;drawNav();drawEditor();scrollPreviewTo(b.id)}},'ghost'),btn('삭제',()=>{if(confirm('각주와 본문 속 참조 표시를 함께 삭제할까요?')){commit(()=>M.removeFootnote(state,id));x();footnoteManager()}},'danger'));list.append(row)}
 if(n.unused.length)list.append($('p','edu-warn','본문에서 참조되지 않는 각주 '+n.unused.length+'개가 보관되어 있습니다.'));if(n.missing.length)list.append($('p','edu-warn','내용이 없는 각주 참조: '+n.missing.join(', ')));
 if(!n.order.length&&!n.unused.length)list.append($('p','edu-muted','각주가 없습니다. 블록 편집 화면에서 "각주 추가"를 누르세요.'));
 const mode=$('select');for(const [v,l] of [['footnote','각주(페이지 아래)'],['chapter-end','미주(장 끝)'],['document-end','미주(문서 끝)']]){const o=$('option',null,l);o.value=v;mode.append(o)}mode.value=state.numbering.notes||'footnote';mode.onchange=()=>commit(()=>{state.numbering.notes=mode.value});
 const reset=$('select');for(const [v,l] of [['document','문서 전체 연속 번호'],['chapter','장마다 새 번호']]){const o=$('option',null,l);o.value=v;reset.append(o)}reset.value=state.numbering.footnotes||'document';reset.onchange=()=>commit(()=>{state.numbering.footnotes=reset.value});
 const x=dialog('각주 관리',[$('div','edu-inline',null),mode,reset,list],[btn('닫기',()=>{x();drawEditor()},'ghost')])}
const BIBF=[['type','형식','bt'],['authors','저자 (성, 이름; 한 줄에 한 명)','people'],['editors','편집자','people'],['translators','번역자','people'],['title','제목'],['journal','학술지'],['container','사전·총서명'],['edition','판'],['series','총서'],['volume','권'],['issue','호'],['pages','쪽'],['place','출판지'],['publisher','출판사'],['year','연도'],['doi','DOI'],['url','URL'],['site','사이트'],['accessed','접속일'],['status','검증 상태','st'],['note','메모']];
function bibManager(){const list=$('div','edu-list');const draw=()=>{list.textContent='';for(const e of M.sortBib(state.bibliography)){const row=$('div','edu-bibrow');const p=$('div','edu-bibtext');for(const r of M.formatBib(e))p.append(r.i?$('i',null,r.s):document.createTextNode(r.s));row.append(p,$('span','edu-badge '+(M.bibVerified(e)?'ok':'warn'),M.bibVerified(e)?'확인됨':'미검증'),btn('수정',()=>bibEdit(e,draw),'ghost'),btn('삭제',()=>{if(confirm('이 서지 항목을 삭제할까요?')){commit(()=>{state.bibliography=state.bibliography.filter(x=>x!==e)});draw()}},'danger'));list.append(row)}if(!state.bibliography.length)list.append($('p','edu-muted','서지 항목이 없습니다.'))};draw();
 const x=dialog('참고문헌 관리',[$('p','edu-muted','입력한 정보만 표시합니다. 비어 있는 항목은 만들어 넣지 않습니다. "확인됨"은 원문을 직접 대조한 경우에만 고르세요.'),list],[btn('+ 항목 추가',()=>bibEdit(null,draw),'primary'),btn('닫기',()=>{x()},'ghost')])}
function bibEdit(e,after){const cur=e?JSON.parse(JSON.stringify(e)):{id:'bib-'+M.uid(),type:'book',status:'UNVERIFIED'};const form=$('div','edu-form');
 for(const [k,l,kind] of BIBF){const row=$('label','edu-field');row.append($('span',null,l));let inp;
  if(kind==='bt'||kind==='st'){inp=$('select');for(const v of kind==='bt'?M.BIB_TYPES:['UNVERIFIED','VERIFIED']){const o=$('option',null,kind==='st'?(v==='VERIFIED'?'확인됨 (원문 대조 완료)':'미검증'):v);o.value=v;inp.append(o)}inp.value=cur[k]||''}
  else if(kind==='people'){inp=$('textarea');inp.rows=2;inp.value=(cur[k]||[]).map(p=>p.last?p.last+(p.first?', '+p.first:''):p.name||'').join('\n')}
  else{inp=$('input');inp.value=cur[k]||''}inp.dataset.k=k;inp.dataset.kind=kind||'';row.append(inp);form.append(row)}
 const x=dialog(e?'서지 수정':'서지 추가',[form],[btn('저장',()=>{for(const inp of form.querySelectorAll('[data-k]')){const k=inp.dataset.k,v=inp.value.trim();if(inp.dataset.kind==='people'){const a=v.split('\n').map(s=>s.trim()).filter(Boolean).map(s=>{const [l,f]=s.split(',').map(t=>t.trim());return f?{last:l,first:f}:{name:l}});if(a.length)cur[k]=a;else delete cur[k]}else if(v)cur[k]=v;else delete cur[k]}
   commit(()=>{const i=state.bibliography.findIndex(b=>b.id===cur.id);if(i>=0)state.bibliography[i]=cur;else state.bibliography.push(cur)});x();after()},'primary'),btn('취소',()=>x(),'ghost')])}
function docSettings(){const form=$('div','edu-form');const sel2=(label,opts,val,fn)=>{const r=$('label','edu-field');r.append($('span',null,label));const s=$('select');for(const [v,l] of opts){const o=$('option',null,l);o.value=v;s.append(o)}s.value=val;s.onchange=()=>fn(s.value);r.append(s);form.append(r);return s};
 sel2('판형',[['jis-b5','B5 (JIS 182×257)'],['iso-b5','B5 (ISO 176×250)'],['A4','A4 (210×297)'],['A5','A5 (148×210)'],...(M.PRESET_GROUPS||[]).flatMap(g=>g[1]),['custom','직접 입력']],state.page.preset,v=>{commit(()=>{state.page=M.pageFor(v,state.page.binding,state.page)});x();docSettings()});
 sel2('제본',[['duplex','양면 (좌우 대칭 여백)'],['simplex','단면'],['ring','링 제본'],['perfect','무선 제본']],state.page.binding,v=>commit(()=>{const p=M.pageFor(state.page.preset,v,state.page);state.page=p}));
 if(state.page.preset==='custom'){for(const k of ['width','height']){const r=$('label','edu-field');r.append($('span',null,k==='width'?'너비(mm)':'높이(mm)'));const i=$('input');i.type='number';i.min=90;i.max=420;i.value=state.page[k];i.onchange=()=>commit(()=>{state.page[k]=Math.max(90,Math.min(420,+i.value||state.page[k]))});r.append(i);form.append(r)}}
 for(const k of ['inner','outer','top','bottom']){const r=$('label','edu-field');r.append($('span',null,{inner:'안쪽 여백',outer:'바깥 여백',top:'위 여백',bottom:'아래 여백'}[k]+' (mm)'));const i=$('input');i.type='number';i.min=5;i.max=60;i.value=state.page.margins[k];i.onchange=()=>commit(()=>{state.page.margins[k]=Math.max(5,Math.min(60,+i.value||state.page.margins[k]))});r.append(i);form.append(r)}
 sel2('한글 줄바꿈',[['syllable','글자 단위 (기본 · 영어·원어는 단어 단위)'],['word','어절 단위'],['balanced','어절 우선, 벌어지는 줄만 글자 단위']],state.typography?.lineBreak==='balanced'?'balanced':state.typography?.lineBreak==='word'?'word':'syllable',v=>commit(()=>{state.typography={...(state.typography||{}),lineBreak:v}}));
 sel2('첫 장 제목과 같은 첫 제목',[['auto','한 번만 표시 (기본 · 원고는 그대로)'],['show','둘 다 표시']],state.typography?.duplicateTitle==='show'?'show':'auto',v=>commit(()=>{state.typography={...(state.typography||{}),duplicateTitle:v}}));
 sel2('장 시작',[['1','홀수(오른쪽) 페이지에서 시작'],['0','바로 다음 페이지']],state.numbering.chapterRecto!==false?'1':'0',v=>commit(()=>{state.numbering.chapterRecto=v==='1'}));
 sel2('금색 장식선',[['1','표시'],['0','숨김']],state.output.gold!==false?'1':'0',v=>commit(()=>{state.output.gold=v==='1'}));
 const r=$('label','edu-field');r.append($('span',null,'시작 쪽 번호'));const i=$('input');i.type='number';i.min=1;i.value=state.numbering.pageStart||1;i.onchange=()=>commit(()=>{state.numbering.pageStart=Math.max(1,+i.value||1)});r.append(i);form.append(r);

 /* 전역 스타일: 제목·본문·인용문을 문서 전체에서 한 번에 */
 form.append($('h3','edu-formhead','책 디자인 · 전역 스타일'));
 if(false)sel2('책 디자인 적용',[['','선택 (원고 내용은 그대로)'],...T.BOOKS.map(id=>[id,T.TEMPLATES[id].name+' · '+T.TEMPLATES[id].nameEn])],'',v=>{if(!v)return;commit(()=>{T.applyDesign(M,state,v)});toast(T.TEMPLATES[v].name+' 디자인을 적용했습니다. 원고 내용은 바뀌지 않았습니다.');x();docSettings()});
 const cur=M.bookStyleOf(state);
 if(!cur){const b=btn('전역 스타일 켜기',()=>{commit(()=>{state.bookStyle={...M.BOOK_DEFAULT}});x();docSettings()},'ghost');form.append(b)}
 else{const setBS=(k,v)=>commit(()=>{state.bookStyle={...(state.bookStyle||{}),[k]:v}});const fonts=Object.entries(M.BOOK_FONTS).map(([k,f])=>[k,f.label]);
  sel2('본문 글꼴',fonts,cur.bodyFont,v=>setBS('bodyFont',v));sel2('제목 글꼴',fonts,cur.headFont,v=>setBS('headFont',v));
  const num=(label,k,min,max,step)=>{const r=$('label','edu-field');r.append($('span',null,label));const i=$('input');i.type='number';i.min=min;i.max=max;i.step=step;i.value=cur[k];i.onchange=()=>setBS(k,Math.max(min,Math.min(max,+i.value||cur[k])));r.append(i);form.append(r)};
  num('본문 크기 (pt)','size',8,14,.5);num('행간 (배수)','leading',1.3,2.2,.05);num('제목 크기 비율','headScale',.8,1.4,.05);num('첫 줄 들여쓰기 (글자)','indent',0,3,.5);num('문단 간격 (pt)','gap',0,14,1);
  sel2('정렬',[['justify','양쪽 맞춤'],['left','왼쪽 맞춤']],cur.align,v=>setBS('align',v));
  sel2('머리글 (책 제목·장 제목)',[['1','표시'],['0','숨김']],state.numbering.showHead!==false?'1':'0',v=>commit(()=>{state.numbering.showHead=v==='1'}));
  sel2('쪽번호 위치',[['outer','바깥쪽'],['center','가운데']],state.numbering.folio==='center'?'center':'outer',v=>commit(()=>{state.numbering.folio=v}));
  form.append(btn('전역 스타일 끄기 (기본 디자인으로)',()=>{commit(()=>{delete state.bookStyle});x();docSettings()},'ghost'))}
 const basic=docBasic(()=>{x();docSettings()},()=>x());const det=$('details','edu-pro');det.append($('summary',null,'전문 설정 — 판형·여백·글꼴·행간·들여쓰기·머리글·쪽번호'),form);
 const x=dialog('문서 설정',[basic,det],[btn('닫기',()=>x(),'ghost')])}
/* ---------- preview ---------- */
let rendering=false,again=false;
async function preview(){if(!state||!pvEl)return;if(rendering){again=true;return}rendering=true;if(!pvEl.querySelector('.ed-page'))pvEl.replaceChildren($('p','edu-muted','조판 중입니다…'));
 try{const style=pvEl.dataset.style||'original';const host=$('div','edu-pages');const r=await R.render(state,host,{outputStyle:style,measureHost:root});lastRender={r,style};
  pvEl.textContent='';const bar=$('div','edu-pvbar');const st=$('select');st.setAttribute('aria-label','출력 스타일');for(const [v,l] of [['original','원본 색상'],['grayscale','흑백'],['ink','잉크 절약']]){const o=$('option',null,l);o.value=v;st.append(o)}st.value=style;st.onchange=()=>{pvEl.dataset.style=st.value;preview()};
  const vw=$('select');vw.setAttribute('aria-label','보기 방식');for(const [v,l] of [['single','한 쪽씩'],['spread','펼침면']]){const o=$('option',null,l);o.value=v;vw.append(o)}vw.value=pvEl.dataset.view||'single';vw.onchange=()=>{pvEl.dataset.view=vw.value;setSpread(host);fitPreview(host)};
  bar.append($('span',null,r.pageCount+'쪽 · '+Math.round(r.ms)+'ms'),st,vw);pvEl.append(bar);setSpread(host);
  const ws=r.warnings.filter(w=>w.code!=='UNUSED_FOOTNOTE'&&w.code!=='DPI'&&!NOTE_ONLY.has(w.code)),notes=r.warnings.filter(w=>NOTE_ONLY.has(w.code));if(ws.length){const w=$('details','edu-warn');w.append($('summary',null,'확인할 점 '+ws.length+'건'));for(const x of ws.slice(0,30)){const d=$('div',null,warnText(x));if(x.id){d.style.cursor='pointer';d.title='해당 위치로 이동';d.onclick=()=>scrollPreviewTo(x.id)}w.append(d)}pvEl.append(w)}
  if(notes.length){const n=$('details','edu-muted');n.append($('summary',null,'자동 조정 '+notes.length+'건 (문제 아님)'));const seen=new Set();for(const x of notes){if(seen.has(x.code))continue;seen.add(x.code);n.append($('div',null,warnText(x)+' · '+notes.filter(y=>y.code===x.code).length+'곳'))}pvEl.append(n)}
  pvEl.append(host);fitPreview(host);
  /* STEP 01: type size check, shown apart from layout problems (existing designs are reported, never changed) */
  {const tc=R.typeCheck([...host.querySelectorAll('.ed-page')],state);lastRender.typeCheck=tc;if(tc.findings.length){const w=$('details','edu-warn');w.id='eduTypeCheck';w.append($('summary',null,'글자 크기 확인 '+tc.findings.length+'건 (출판 전 검수)'));for(const f of tc.findings.slice(0,30)){const d=$('div',null,f.text);if(f.id){d.style.cursor='pointer';d.onclick=()=>document.getElementById(f.id)?.scrollIntoView({block:'center'})}w.append(d)}pvEl.insertBefore(w,host)}}}
 catch(e){pvEl.textContent='';pvEl.append($('p','edu-warn','미리보기를 만들지 못했습니다: '+e.message))}
 finally{rendering=false;if(again){again=false;preview()}}}
const NOTE_ONLY=new Set(['RUNT_AVOIDED','DIVIDER_OMITTED','FONT_RELAYOUT','DUP_HEADING_HIDDEN','BINDING_CREEP','DIAGRAM_ROTATED','DIAGRAM_SPLIT','COVER_REPEAT']);
const WT={COVER_REPEAT:'디자인 겉표지가 있어, 같은 제목의 기본 표지 한 쪽은 겹쳐 넣지 않았습니다 (속표지와 원고는 그대로입니다)',DIVIDER_OMITTED:'장 끝의 구분 장식만 다음 쪽에 홀로 남게 되어, 그 장식 하나를 찍지 않았습니다 (원고는 그대로입니다)',RUNT_AVOIDED:'짧은 끝부분이 다음 쪽에 홀로 남지 않도록 쪽 나눔을 자동 조정했습니다',FONT_RELAYOUT:'글꼴을 다 불러온 뒤 한 번 더 조판했습니다',DUP_HEADING_HIDDEN:'겹치는 제목 하나를 표시하지 않았습니다',BINDING_CREEP:'두꺼운 책이라 안쪽 여백을 조금 보정했습니다',COVER_DESIGN:'선택한 표지를 그리지 못했습니다. 표지 창에서 다시 골라 주세요',FLOW_OVERFLOW:'본문 칸을 넘친 내용이 있습니다',TABLE_WORDS_WIDE:'표의 원어 단어가 칸보다 넓어 표가 지면을 넘습니다 (문서 설정 – 본문 조판에서 표의 원어 처리나 표 글자 크기를 고르거나, 표의 열을 줄이세요)',TABLE_WORDS_TALL:'원어 단어를 나누지 않으려고 표가 길어졌습니다 (문서 설정 – 본문 조판에서 표의 원어 처리를 고를 수 있습니다)',TEXT_OFF_PAGE:'글자가 종이 밖으로 나갑니다',H_CLIP:'가로 폭을 넘쳐 잘릴 수 있는 내용이 있습니다',NOTES_OVERLAP:'각주와 본문이 겹칠 수 있는 쪽이 있습니다',ROW_AS_TEXT:'표의 한 줄을 일반 글로 바꿔 배치했습니다',SCALED_WITH_HEADING:'제목과 함께 두려고 그림/도표를 조금 줄였습니다',UNUSED_FOOTNOTE:'본문에서 쓰지 않은 각주가 있습니다',OVERFLOW:'한 페이지보다 큰 블록이 있습니다',FORCED_SPLIT:'최소 줄 규칙을 지키지 못하고 나눈 블록',SCALED_TO_FIT:'페이지에 맞춰 축소된 그림/도표',NOTE_TOO_TALL:'페이지 아래 영역보다 긴 각주',MISSING_FOOTNOTE:'내용 없는 각주 참조',LOW_DPI:'인쇄 해상도가 낮은 그림 (150dpi 미만)',UNKNOWN_BLOCK:'알 수 없는 블록',DIAGRAM_UNSUPPORTED:'지원하지 않는 다이어그램·콘텐츠라 원문을 표시했습니다',DIAGRAM_SYNTAX:'다이어그램 문법을 해석하지 못해 원문을 표시했습니다',DIAGRAM_EMPTY:'다이어그램 내용이 비어 있습니다',DIAGRAM_TOO_LARGE:'다이어그램이 너무 커서 원문을 표시했습니다',DIAGRAM_SMALL_TEXT:'다이어그램 글자가 작습니다. 나누거나 가로 판형을 권합니다',DIAGRAM_GROUP_OVERLAP:'다이어그램 묶음 상자가 다른 항목과 겹칩니다',MATH_UNSUPPORTED:'수식 조판은 지원하지 않아 원문 그대로 표시했습니다',DIAGRAM_ROTATED:'글자 크기를 지키기 위해 다이어그램을 한 쪽에 가로로 배치했습니다',DIAGRAM_SPLIT:'글자 크기를 지키기 위해 다이어그램을 구조에 따라 여러 그림으로 나눴습니다',DIAGRAM_SEMANTIC_HOLD:'의미 검증 보류: 다이어그램의 연결 관계를 원본과 대조해야 합니다',DIAGRAM_INCOMPLETE:'그림이 원문과 달라 원문을 표시했습니다',TYPE_SMALL:'글자가 기준보다 작습니다',NEWER_DOCUMENT:'더 새로운 버전에서 만든 문서입니다. 모르는 블록은 원문 그대로 표시하고 저장할 때도 보존합니다',UNKNOWN_BLOCK_SHOWN:'이 버전에서 다루지 못하는 블록이라 내용을 원문으로 표시했습니다',DIAGRAM_STYLE_IGNORED:'다이어그램의 개별 색상·링크·묶음 방향 지정은 적용하지 않았습니다. 색에 뜻이 있다면 확인해 주세요',SVG_UNSAFE:'안전하지 않은 SVG라 원문을 표시했습니다',SVG_UNSUPPORTED:'SVG에 지원하지 않는 요소가 있어 원문을 표시했습니다',SVG_PARSE:'SVG를 해석하지 못해 원문을 표시했습니다',SVG_SIZE:'SVG 크기 정보가 없어 원문을 표시했습니다',SVG_EMPTY:'SVG에 그릴 내용이 없습니다',SVG_PART_DROPPED:'SVG의 일부 요소를 안전을 위해 뺐습니다',TABLE_STYLE_UNKNOWN:'알 수 없는 표 스타일이라 기본 표로 그렸습니다',HTML_DROPPED:'원고의 HTML 요소를 넣지 못했습니다',FIGURE_ERROR:'그림을 넣지 못했습니다'};
const warnText=w=>w.code==='TYPE_SMALL'?w.text:(WT[w.code]||'조판 확인 사항')+(w.dpi?' ('+w.dpi+'dpi)':'')+(w.mm?' ('+w.mm+'mm)':'')+(w.pt?' ('+w.pt+'pt)':'')+(w.what?' ('+w.what+(w.count?' '+w.count+'개':'')+')':'')+(w.text&&/^(DIAGRAM|SVG|UNKNOWN)_/.test(w.code)?' — '+w.text:'')+(w.line?' ('+w.line+'번째 줄)':'');
/* 펼침면 보기: pages side by side as they face each other in the book (page 1 alone on the right, then 2|3, 4|5 …);
   preview only — the print copy and PDF are not affected */
function setSpread(host){const on=pvEl&&pvEl.dataset.view==='spread';host.classList.toggle('edu-spread',on);host.querySelectorAll('.edu-spread-pair,.edu-spread-gap').forEach(x=>{if(x.classList.contains('edu-spread-pair'))x.replaceWith(...x.childNodes);else x.remove()});
 if(!on)return;const pages=[...host.querySelectorAll(':scope > .ed-page')];for(let i=0;i<pages.length;i+=(i===0?1:2)){const pair=$('div','edu-spread-pair');pages[i].before(pair);if(i===0){pair.append($('div','edu-spread-gap'),pages[0]);pair.firstChild.style.width=pages[0].style.width}else{pair.append(pages[i]);if(pages[i+1])pair.append(pages[i+1])}}}
function fitPreview(host){const w=pvEl.clientWidth-24,first=host.querySelector('.ed-page');if(!first)return;const pw=first.getBoundingClientRect().width*(host.classList.contains('edu-spread')?2:1)/(parseFloat(host.style.zoom)||1);const s=Math.min(1,w/pw);host.style.setProperty('--pv',s);host.style.zoom=s}
function scrollPreviewTo(id){const n=pvEl&&pvEl.querySelector('#blk-'+CSS.escape(id));if(n)n.scrollIntoView({block:'center',behavior:'smooth'})}
/* ---------- output ---------- */
/* one menu for every screen. Order: the whole book first; the cover alone only when chosen here */
const OUTPUTS=[['personal','전체 책 PDF'],['pod-body','내지 PDF'],['pod-cover','표지 PDF'],['ebook','전자책 PDF'],['front-png','앞표지 그림 (PNG)']];
const OUTNOTE={personal:' (앞표지·본문·뒤표지)','pod-body':' (겉표지 제외 · POD 본문)','pod-cover':' (앞·책등·뒤 펼침)',ebook:' (앞표지·본문, 화면 색상)'};
async function showOutput(){
 if(coverWork)await coverWork;let doc=M.clone(state);const style=$('select');style.setAttribute('aria-label','출력 색상');for(const [v,l] of [['original','원본 색상'],['grayscale','흑백'],['ink','잉크 절약']]){const o=$('option',null,l);o.value=v;style.append(o)}style.value=outputPrefs?.style||pvEl.dataset.style||'original';
 /* PA-COVER-ADAPTIVE-LAYOUT-AND-FINAL-RELEASE-01: output purpose. POD body never contains the outer cover. */
 const purpose=$('select');purpose.setAttribute('aria-label','출력 목적');const hasCover=!!(doc.coverSpec&&doc.coverSpec.design);
 for(const [v,l] of OUTPUTS){const o=$('option',null,l+(hasCover||v==='pod-cover'?OUTNOTE[v]||'':''));o.value=v;if(!hasCover&&['pod-cover','front-png'].includes(v))o.disabled=true;purpose.append(o)}
 purpose.value='personal';const coverName=hasCover?'겉표지: '+((window.NBBookCover?.DESIGNS.find(d=>d.id===doc.coverSpec.design)||{}).name||'알 수 없는 디자인')+(doc.coverSpec.override?.photo?' (내 사진)':'')+(doc.coverSpec.front===false?' — 통합 PDF에 넣지 않도록 설정됨':''):'디자인 겉표지를 고르지 않은 책입니다. 「구조」의 「표지」에서 고를 수 있습니다.';
 const mode=$('select');mode.setAttribute('aria-label','출력 범위');for(const [v,l] of [['all','전체 페이지'],['range','페이지 범위']]){const o=$('option',null,l);o.value=v;mode.append(o)}mode.value=outputPrefs?.mode||'all';
 const range=$('input');range.placeholder='예: 1-3, 5';range.setAttribute('aria-label','페이지 범위 입력');range.hidden=mode.value!=='range';range.value=outputPrefs?.range||'';
 const copies=$('input');copies.type='number';copies.min=1;copies.max=100;copies.value=outputPrefs?.copies||1;copies.setAttribute('aria-label','출력 수량');
 const field=(label,input)=>{const l=$('label','edu-field');l.append($('span',null,label),input);return l};
 const rangeField=field('범위',range);rangeField.hidden=mode.value!=='range';
 const status=$('p','edu-muted','쪽 수 확인 중…');let readyCount=0;
 const plan=()=>window.NBQuickPrint.outputPlan({total:readyCount,mode:mode.value,range:range.value,copies:copies.value});
 const update=()=>{rangeField.hidden=range.hidden=mode.value!=='range';if(readyCount){const p=plan();status.textContent=p.error||NBQuickPrint.planSummary(p);print.disabled=!!p.error}};
 const recount=async()=>{if(['pod-cover','front-png'].includes(purpose.value)){readyCount=1;status.textContent=purpose.value==='pod-cover'?'앞표지·책등·뒤표지를 한 장으로 펼친 표지입니다. 책등 두께는 「구조」의 「표지」에서 정합니다.':'앞표지를 재단 크기 300dpi PNG로 저장합니다.';print.disabled=false;return}const want=purpose.value;try{const r=await R.outputPages(doc,want,{outputStyle:style.value,measureHost:root});if(purpose.value!==want)return;readyCount=r.pageCount;update()}catch(e){if(purpose.value===want){readyCount=0;print.disabled=true;status.textContent='출력할 수 없습니다: '+e.message}}};
 const remember=()=>{outputPrefs={style:style.value,mode:mode.value,range:range.value,copies:copies.value};update()};mode.onchange=range.oninput=copies.oninput=style.onchange=remember;purpose.onchange=()=>{remember();recount()};
 const print=btn('인쇄 / PDF 저장',async()=>{print.disabled=true;try{doc=M.clone(state);/* always the book as it is now */
  if(purpose.value==='pod-cover'){if(doc.pod&&window.NBPodUI){x();NBPodUI.open();return}const job=printBookCover(doc);x();job.catch(e=>toast('출력하지 못했습니다: '+e.message));return}
  if(purpose.value==='front-png'){const blob=await frontPNG(doc,300);const a=$('a');a.href=URL.createObjectURL(blob);a.download=NBFileName.file(M.titleText(doc.title),'앞표지','png','300dpi');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);status.textContent='앞표지 PNG를 내려받았습니다 (재단 크기, 300dpi, 편집 안내선 제외).';return}
  const r=await R.outputPages(doc,purpose.value,{outputStyle:purpose.value==='ebook'?'original':style.value,measureHost:root});readyCount=r.pageCount;const p=plan();if(p.error){status.textContent=p.error;return}
  const host=$('div');Object.assign(host.style,{position:'fixed',left:'-30000px',top:0,visibility:'hidden'});document.body.append(host);host.append(...r.pages);const bad=R.checkPages(r.pages);host.remove();
  if((bad.length||r.warnings.some(w=>['OVERFLOW','NOTE_TOO_TALL','MISSING_FOOTNOTE','TABLE_WORDS_WIDE','DIAGRAM_SEMANTIC_HOLD'].includes(w.code)))&&!confirm(r.warnings.some(w=>w.code==='DIAGRAM_SEMANTIC_HOLD')?'의미 검증이 보류된 다이어그램이 있습니다. 교정용으로 출력할까요?':'조판 확인 사항이 있습니다. 계속 출력할까요?'))return;
  x();Promise.resolve(R.printPages(p.order.map(i=>r.pages[i]),doc.page,r.print)).catch(e=>toast('인쇄 준비 실패: '+e.message));
 }catch(e){status.textContent='출력 실패: '+e.message}finally{update()}},'primary');print.disabled=true;
 const backup=btn('이 책 백업 내려받기',async()=>{try{const stored=M.toStored(doc),z=window.NBBackup&&await NBBackup.buildBook(stored,window.NBBookAssets);const blob=z?z.blob:new Blob([JSON.stringify(stored,null,1)],{type:'application/json'});const a=$('a');a.href=URL.createObjectURL(blob);a.download=NBFileName.file(M.titleText(doc.title),'편집원고',z?'zip':'json');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);if(z)toast(z.warnings[0]||'사진 '+z.images+'개를 함께 백업했습니다.')}catch(e){toast('백업을 만들지 못했습니다: '+(e.message||e))}},'ghost');
 const x=dialog('출력',[$('p',null,(window.NBMobilePdf?.mobile()?'휴대폰에서는 전체 쪽을 PDF 파일로 만들어 저장하거나 공유합니다. ':'인쇄 창에서 PDF로 저장을 고르면 검색·복사 가능한 PDF가 만들어집니다. ')+doc.page.width+'×'+doc.page.height+'mm.'),$('p','edu-muted',coverName),field('출력 목적',purpose),field('색상',style),field('출력 범위',mode),rangeField,field('출력 수량',copies),status,...(window.NBPublishing?[NBPublishing.panel(doc,{outputStyle:()=>style.value})]:[])],[print,backup,...(window.NBObsidian?[btn('Obsidian 저장',()=>{x();NBObsidian.saveManuscript(doc)},'ghost')]:[]),btn('닫기',()=>x(),'ghost')]);
 recount();
}
function saveImported(doc){
 flushPending();const s=loadStore();if(s.damaged){blocked();return false}const d=M.clone(doc);d.modified=new Date().toISOString();s.docs[d.id]=d;s.current=d.id;
 try{const old=localStorage.getItem(KEY);if(old)localStorage.setItem(BACKUP,old)}catch{}
 return saveStore(s)
}
function openImported(doc,view='preview',prefs=null){flushPending();if(!mayLeave(doc.id))return;outputPrefs=prefs;if(!root)build();pvEl.replaceChildren();pvEl.dataset.style=prefs?.style||'original';root.querySelectorAll('.edu-dlg').forEach(d=>d.remove());root.hidden=false;document.body.classList.add('edu-open');window.NBUX?.hideHome?.();newDoc(doc);setTab(view)}
/* PA-POD-PREFLIGHT: entry points for the publishing check panel (same document, same undo history) */
function goPage(n){setTab('preview');const go=k=>{const l=pvEl.querySelectorAll('.edu-pages .ed-page:not(.ed-outer-cover)')[n-1];if(l)l.scrollIntoView({block:'center',behavior:'smooth'});else if(k)setTimeout(()=>go(k-1),400)};setTimeout(()=>go(20),300)}
function goBlock(id){const b=state.blocks.find(x=>x.id===id);if(b){sel=b.id;drawAll()}setTab('preview');const go=k=>{if(pvEl.querySelector('#blk-'+CSS.escape(id)))scrollPreviewTo(id);else if(k)setTimeout(()=>go(k-1),400)};setTimeout(()=>go(20),300)}
window.NBEdUI={edit:(fn,o)=>{commit(()=>fn(state),o);if(o&&o.noRender)refreshCoverPreview()},dialog,printSpread,goPage,goBlock,warnText,coverFront,frontPNG,printBookCover,OUTPUTS,works,resume,thumb,open,openLibrary,openSampleFlow,bookInfoDialog,coverDialog,openImported,saveImported,restoreBook,close,flush:flushPending,get state(){return state},preview,_store:loadStore};
/* ---------- registration (additive) ---------- */
function register(){if(window.NBUX&&!register.done){register.done=true;
  try{window.NBUX.registerAdmin({id:'editorial',title:'전문 조판 문서 열기',run:()=>openLibrary()})}catch{}
  if(document.querySelector('.ux-home:not([hidden])')&&window.NBUX.showHome)window.NBUX.showHome()}}
register();document.addEventListener('DOMContentLoaded',register);
})();
