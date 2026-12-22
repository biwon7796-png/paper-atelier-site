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
const LABEL={cover:'표지','title-page':'속표지',chapter:'장 시작',toc:'차례',h1:'대단원',h2:'중단원',h3:'소단원','numbered-heading':'번호 제목',para:'본문',emphasis:'강조 문단',list:'목록',scripture:'성경 인용',hebrew:'히브리어 원문',greek:'헬라어 원문',translit:'음역',morph:'형태 분석표',quote:'긴 인용',endnotes:'미주',bibliography:'참고문헌','research-question':'연구 질문',thesis:'핵심 논지',insight:'신학적 통찰',application:'적용',table:'표',relation:'관계도','history-flow':'흐름도',timeline:'연대표',figure:'그림',abbreviations:'약어표','scripture-index':'색인',divider:'구분 장식',pagebreak:'쪽 나눔','word-study':'원어 연구 카드'};
const GROUPS=[['구조',['cover','title-page','chapter','toc','h1','h2','h3','numbered-heading','pagebreak','divider']],['본문',['para','emphasis','list','quote','scripture']],['원어',['hebrew','greek','translit','word-study','morph']],['학술',['research-question','thesis','insight','application','table','relation','history-flow','timeline','figure']],['참고',['endnotes','bibliography','abbreviations','scripture-index']]];
/* field schema per block type */
const F={cover:[['title','제목'],['subtitle','부제'],['range','본문 범위'],['researcher','연구자'],['date','날짜']],'title-page':[['title','제목'],['subtitle','부제']],
 chapter:[['number','장 번호','num'],['title','장 제목'],['summary','장 요약','area']],toc:[['title','제목']],h1:[['text','제목']],h2:[['text','제목']],h3:[['text','제목']],'numbered-heading':[['number','번호'],['text','제목'],['level','단계(1~3)','num']],
 para:[['text','본문','area']],emphasis:[['text','강조 문단','area']],quote:[['text','인용문','area']],scripture:[['text','성경 본문','area'],['reference','출처(장:절)'],['scriptureRefs','색인용 성구(쉼표 구분)','csv']],
 hebrew:[['text','히브리어 (입력한 순서 그대로 저장)','area-rtl']],greek:[['text','헬라어','area']],translit:[['text','음역','area']],
 list:[['ordered','번호 목록','bool'],['items','항목 (한 줄에 하나)','lines']],table:[['caption','표 제목'],['header','머리글 (| 구분)','pipe'],['rows','행 (한 줄에 한 행, | 구분)','rows']],morph:[['caption','표 제목'],['rows','행: 형태 | 분석 | 의미','rows']],
 'word-study':[['lang','언어','lang'],['lemma','표제어'],['translit','음역'],['pos','품사'],['gloss','기본 뜻'],['number','사전 번호'],['frequency','빈도'],['senses','의미 (한 줄에 하나)','lines'],['related','관련어 (한 줄에 하나)','lines'],['notes','해설','area']],
 'research-question':[['text','내용','area']],thesis:[['text','내용','area']],insight:[['text','내용','area']],application:[['text','내용','area']],
 relation:[['title','제목'],['nodes','항목: 이름 | 설명 (첫 줄이 중심)','nodes']],'history-flow':[['title','제목'],['nodes','단계: 이름 | 설명','nodes']],timeline:[['title','제목'],['nodes','시기 | 내용','nodes']],
 figure:[['src','이미지 (파일 선택)','image'],['alt','대체 텍스트'],['caption','설명'],['widthMm','너비(mm)','num']],endnotes:[['title','제목']],bibliography:[['title','제목'],['markUnverified','미검증 표시','bool']],abbreviations:[['title','제목']],
 'scripture-index':[['title','제목'],['kind','종류','kind']],divider:[],pagebreak:[]};
let outputPrefs=null;
let state=null,root=null,sel=null,undo=[],redo=[],renderTimer=null,saveTimer=null,lastRender=null,tab='edit';
/* ---------- storage ---------- */
function loadStore(){try{return JSON.parse(localStorage.getItem(KEY)||'null')||{docs:{},current:null}}catch{return {docs:{},current:null}}}
function saveStore(s){try{localStorage.setItem(KEY,JSON.stringify(s));return true}catch(e){toast('저장 공간이 부족해 자동 저장하지 못했습니다. JSON 백업을 내려받아 주세요.');return false}}
function persist(){const s=loadStore();state.modified=new Date().toISOString();s.docs[state.id]=state;s.current=state.id;
 /* keep the previous saved version as a one-step backup */
 try{const prev=localStorage.getItem(KEY);if(prev)localStorage.setItem(BACKUP,prev)}catch{}
 if(saveStore(s))status('저장됨 '+new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'}))}
function schedule(){status('저장 대기…');clearTimeout(saveTimer);saveTimer=setTimeout(persist,700);clearTimeout(renderTimer);renderTimer=setTimeout(preview,650)}
function commit(fn){undo.push(JSON.stringify(state));if(undo.length>100)undo.shift();redo=[];fn();schedule();drawNav();updateUndo()}
function doUndo(){if(!undo.length)return;redo.push(JSON.stringify(state));state=JSON.parse(undo.pop());afterLoad()}
function doRedo(){if(!redo.length)return;undo.push(JSON.stringify(state));state=JSON.parse(redo.pop());afterLoad()}
function afterLoad(){if(!state.blocks.find(b=>b.id===sel))sel=state.blocks[0]?.id||null;schedule();drawAll()}
/* ---------- shell ---------- */
let statusEl,undoB,redoB,navEl,edEl,pvEl,warnEl;
const status=t=>{if(statusEl)statusEl.textContent=t};
function toast(t){const n=document.getElementById('toast');if(n){n.textContent=t;n.classList.add('show');setTimeout(()=>n.classList.remove('show'),2600)}else status(t)}
function flushPending(){if(saveTimer&&state){clearTimeout(saveTimer);saveTimer=null;persist()}}
function open(docId,library=false){flushPending();outputPrefs=null;const s=loadStore();state=docId&&s.docs[docId]||s.current&&s.docs[s.current]||null;
 if(!root){build()}root.querySelectorAll('.edu-dlg').forEach(d=>d.remove());root.hidden=false;document.body.classList.add('edu-open');if(!state){showStart();return}sel=state.blocks[0]?.id||null;undo=[];redo=[];drawAll();preview();if(library)showStart()}
function openLibrary(){open(undefined,true)}
function close(){flushPending();root.hidden=true;document.body.classList.remove('edu-open');window.NBUX?.showHome?.()}
function build(){root=$('div','edu');root.id='eduRoot';root.setAttribute('role','dialog');root.setAttribute('aria-label','전문 편집');
 const top=$('header','edu-top');const back=btn('← 나가기',close,'ghost');back.id='eduClose';
 const title=$('input','edu-title');title.id='eduTitle';title.setAttribute('aria-label','문서 제목');title.oninput=()=>{if(!state)return;commit(()=>{state.title=title.value})};
 statusEl=$('span','edu-status','');undoB=btn('↶',doUndo,'icon');undoB.title='되돌리기 (Ctrl+Z)';undoB.setAttribute('aria-label','되돌리기');redoB=btn('↷',doRedo,'icon');redoB.title='다시 실행';redoB.setAttribute('aria-label','다시 실행');
 const docs=btn('문서',showStart,'ghost');docs.id='eduDocs';const out=btn('출력',showOutput,'primary');out.id='eduOutput';
 top.append(back,title,statusEl,undoB,redoB,docs,out);
 const tabs=$('nav','edu-tabs');tabs.setAttribute('aria-label','화면 전환');for(const [k,l] of [['nav','구조'],['edit','편집'],['preview','미리보기']]){const b=btn(l,()=>setTab(k),'tab');b.dataset.tab=k;tabs.append(b)}
 const body=$('div','edu-body');navEl=$('aside','edu-nav');edEl=$('section','edu-edit');pvEl=$('section','edu-preview');body.append(navEl,edEl,pvEl);
 root.append(top,tabs,body);document.body.append(root);setTab('edit');
 root.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.matches('input,textarea')){e.preventDefault();e.shiftKey?doRedo():doUndo()}})}
function setTab(k){tab=k;root.dataset.tab=k;for(const b of root.querySelectorAll('.edu-tabs .tab'))b.setAttribute('aria-pressed',String(b.dataset.tab===k));if(k==='preview')preview()}
function updateUndo(){undoB.disabled=!undo.length;redoB.disabled=!redo.length}
function drawAll(){root.querySelector('#eduTitle').value=state.title||'';drawNav();drawEditor();updateUndo()}
/* ---------- start / documents ---------- */
function dialog(titleText,bodyNodes,actions){const d=$('div','edu-dlg');d.setAttribute('role','dialog');d.setAttribute('aria-label',titleText);const box=$('div','edu-dlgbox');box.append($('h2',null,titleText),...bodyNodes);const act=$('div','edu-dlgact');for(const a of actions)act.append(a);box.append(act);d.append(box);root.append(d);const x=()=>d.remove();d.addEventListener('click',e=>{if(e.target===d)x()});return x}
function showStart(){const s=loadStore(),list=$('div','edu-doclist');
 for(const d of Object.values(s.docs).sort((a,b)=>(b.modified||'').localeCompare(a.modified||''))){const row=$('div','edu-docrow');const o=btn(d.title||'(제목 없음)',()=>{x();flushPending();state=d;sel=d.blocks[0]?.id;undo=[];redo=[];s.current=d.id;saveStore(s);drawAll();preview()},'ghost wide');row.append(o,$('span','edu-muted',(d.blocks?.length||0)+'블록'));list.append(row)}
 if(!list.children.length)list.append($('p','edu-muted','저장된 전문 편집 문서가 없습니다.'));
 const blank=btn('빈 문서',()=>{x();newDoc(M.newDoc({title:'새 문서'}))});const tpl=T?btn('Sacred Scripture 성경 연구 템플릿',()=>{x();newDoc(T.instantiate(M,'sacred-scripture-study'))},'primary'):null;
 const imp=btn('파일 가져오기 (텍스트·Markdown·JSON)',()=>{x();importFlow()});
 const worbs=btn('WORBS 연구 원고 가져오기',()=>{x();importFlow(true)},'primary');
 const convert=state?btn('현재 문서를 WORBS 스타일로 복제',()=>{x();const d=M.applyWorbs(state,{copy:true});newDoc(d);toast('원본은 보존하고 별도 WORBS 문서를 만들었습니다.')},'ghost'):null;
 const restore=btn('이전 저장본 복구',()=>{const b=localStorage.getItem(BACKUP);if(!b)return toast('복구할 이전 저장본이 없습니다.');try{const old=JSON.parse(b);x();const cur=localStorage.getItem(KEY);localStorage.setItem(KEY,b);if(cur)localStorage.setItem(BACKUP,cur);state=old.docs[old.current]||Object.values(old.docs)[0];if(state){sel=state.blocks[0]?.id;drawAll();preview()}toast('이전 저장본으로 되돌렸습니다. (되돌리기 전 상태는 다시 이전 저장본으로 남아 있습니다)')}catch{toast('이전 저장본을 읽지 못했습니다.')}},'ghost');
 const x=dialog('전문 편집 문서',[$('p','edu-muted','전문 편집 모드는 자유 배치 편집기와 따로 저장됩니다. 기존 작업에는 영향을 주지 않습니다.'),list],[T&&T.BOOKS?btn('책 템플릿 라이브러리 (12종)',()=>{x();bookLibrary()},'primary'):null,worbs,tpl,blank,imp,convert,restore,state?btn('닫기',()=>x(),'ghost'):btn('나가기',()=>{x();close()},'ghost')].filter(Boolean))}
/* PA-BOOK-TEMPLATE-LIBRARY-01: 책 한 권의 편집 디자인(판형·여백·글꼴·행간·제목 위계·각주·머리말·쪽번호·이미지 규칙)을 한 번에 */
function bookCard(t,onPick){const pg=M.pageFor(t.page.preset);const c=$('button','edu-bookcard');c.type='button';const sw=$('span','edu-bookswatch');const bs=t.bookStyle||{};
 sw.style.aspectRatio=pg.width+'/'+pg.height;sw.style.borderColor=(bs.colors&&bs.colors.orn)||'#b08d57';const ti=$('b',null,t.name);ti.style.color=(bs.colors&&bs.colors.title)||'';sw.append(ti);
 const f=M.BOOK_FONTS[bs.bodyFont]||M.BOOK_FONTS.serif;c.append(sw,$('span','edu-bookname',t.name),$('span','edu-muted',t.nameEn+' · '+pg.width+'×'+pg.height),$('span','edu-muted',t.purpose),$('span','edu-muted',f.label.split(' (')[0]+' '+bs.size+'pt · 행간 '+bs.leading));c.onclick=()=>onPick(t);return c}
function bookLibrary(){const grid=$('div','edu-bookgrid');for(const id of T.BOOKS){const t=T.TEMPLATES[id];grid.append(bookCard(t,t=>{x();newDoc(T.instantiate(M,t.id,{title:'[책 제목]'}));toast(t.name+' 템플릿으로 새 책을 만들었습니다. 자리표시자 [ ]를 원고로 바꾸세요.')}))}
 const x=dialog('책 템플릿 라이브러리',[$('p','edu-muted','책 전체의 편집 규칙(판형·여백·글꼴·행간·제목 위계·각주·머리말·판권·쪽번호·이미지 배치)이 들어 있는 템플릿입니다. 이미 쓰는 원고에는 문서 설정의 "책 디자인 적용"으로 디자인만 입힐 수 있습니다.'),grid],[btn('닫기',()=>x(),'ghost')])}
function newDoc(d){flushPending();state=d;sel=d.blocks[0]?.id||null;undo=[];redo=[];persist();drawAll();preview()}
/* ---------- import (safe: parsed as data, never executed; original file untouched) ---------- */
function importFlow(preferWorbs=false){const inp=$('input');inp.type='file';inp.accept='.txt,.md,.markdown,.json,text/plain,text/markdown,application/json';
 inp.onchange=async()=>{const f=inp.files[0];if(!f)return;if(f.size>8*1024*1024)return toast('8MB 이하 파일만 가져올 수 있습니다.');let text;try{text=await f.text()}catch{return toast('파일을 읽지 못했습니다.')}
  let doc,err=null;try{if(/\.json$/i.test(f.name))doc=M.fromJSON(JSON.parse(text));else if(/\.(md|markdown)$/i.test(f.name))doc=M.fromMarkdown(text);else doc=M.fromText(text)}catch(e){err=e.message}
  if(doc&&!/\.json$/i.test(f.name))doc.originalSource={format:/\.(md|markdown)$/i.test(f.name)?'markdown':'text',text};
  if(err){dialog('가져오기 실패',[$('p',null,err)],[btn('확인',e=>e.target.closest('.edu-dlg').remove())]);return}
  const counts={};for(const b of doc.blocks)counts[b.type]=(counts[b.type]||0)+1;const ul=$('ul','edu-muted');for(const [k,v] of Object.entries(counts))ul.append($('li',null,(LABEL[k]||k)+' '+v));
  const sample=$('div','edu-sample');for(const b of doc.blocks.slice(0,8))sample.append($('div',null,'['+(LABEL[b.type]||b.type)+'] '+String(b.text||b.title||'').slice(0,80)));
  const v=M.validate(doc);const suggested=M.detectWorbs(doc);
   const choice=$('label','edu-field');choice.append($('span',null,'조판 템플릿'));const mode=$('select');for(const [val,label] of [['standard','기존 전문 조판'],['worbs','WORBS 연구 전용']]){const o=$('option',null,label);o.value=val;mode.append(o)}mode.value=preferWorbs||suggested?'worbs':'standard';choice.append(mode);
   const front=$('label','edu-field');const fc=$('input');fc.type='checkbox';fc.checked=false;front.append($('span',null,'표지와 자동 목차 추가 (긴 연구서용)'),fc);front.hidden=mode.value!=='worbs';mode.onchange=()=>front.hidden=mode.value!=='worbs';
   const x=dialog('가져오기 미리보기 — '+f.name,[$('p',null,'블록 '+doc.blocks.length+'개 · 각주 '+Object.keys(doc.footnotes||{}).length+'개'+(v.length?' · 확인 필요 '+v.length:'')),choice,front,ul,sample,$('p','edu-muted','원본 파일은 변경하지 않습니다. 저장하면 새 전문 편집 문서로 만들어집니다.')],
   [btn('새 문서로 저장',()=>{x();newDoc(mode.value==='worbs'?M.applyWorbs(doc,{frontMatter:fc.checked,copy:/\.json$/i.test(f.name)}):doc);toast('가져온 원고를 새 문서로 저장했습니다.')},'primary'),btn('취소',()=>x(),'ghost')])};
 inp.click()}
/* ---------- structure navigator ---------- */
function drawNav(){navEl.textContent='';const add=btn('+ 블록 추가',()=>addMenu(),'primary wide');add.id='eduAdd';navEl.append(add);
 const ul=$('ol','edu-tree');ul.setAttribute('aria-label','문서 구조');
 for(const b of state.blocks){const li=$('li','edu-node t-'+b.type+(b.id===sel?' on':''));li.tabIndex=0;li.dataset.id=b.id;li.setAttribute('aria-current',b.id===sel?'true':'false');
  const name=M.plain(M.parseInline(b.title||b.text||b.lemma||b.caption||'')).slice(0,40);li.append($('span','edu-type',LABEL[b.type]||b.type),$('span','edu-name',name));
  li.onclick=()=>{sel=b.id;drawNav();drawEditor();if(matchMedia('(max-width:899px)').matches)setTab('edit');scrollPreviewTo(b.id)};li.onkeydown=e=>{if(e.key==='Enter')li.click()};ul.append(li)}
 navEl.append(ul);
 const tools=$('div','edu-navtools');tools.append(btn('각주 관리',footnoteManager,'ghost'),btn('참고문헌 관리',bibManager,'ghost'),btn('문서 설정',docSettings,'ghost'));navEl.append(tools)}
function addMenu(){const wrap=$('div','edu-addgrid');for(const [g,types] of GROUPS){wrap.append($('h3',null,g));const row=$('div','edu-addrow');for(const t of types)row.append(btn(LABEL[t],()=>{x();insertBlock(t)},'ghost'));wrap.append(row)}
 const x=dialog('블록 추가',[wrap],[btn('닫기',()=>x(),'ghost')])}
function blankBlock(t){const b={id:M.uid(),type:t};for(const [k,,kind] of F[t]||[]){if(kind==='lines'||kind==='csv')b[k]=[];else if(kind==='rows')b[k]=[];else if(kind==='nodes')b[k]=[];else if(kind==='bool')b[k]=k==='markUnverified';else if(kind==='lang')b[k]='heb';else if(kind==='kind')b[k]='scripture';else if(kind!=='num'&&kind!=='image'&&kind!=='pipe')b[k]=''}if(t==='h1'||t==='h2'||t==='h3'||t==='para')b.text='';return b}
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
  else if(kind==='image'){inp=$('input');inp.type='file';inp.accept='image/png,image/jpeg,image/webp';inp.onchange=()=>{const f=inp.files[0];if(!f)return;if(f.size>6*1024*1024)return toast('6MB 이하 이미지만 넣을 수 있습니다.');const r=new FileReader();r.onload=()=>set(r.result);r.readAsDataURL(f)}}
  else{inp=$('input');inp.type=kind==='num'?'number':'text';inp.value=kind==='pipe'?(b[k]||[]).join(' | '):kind==='csv'?(b[k]||[]).join(', '):(b[k]??'');if(b.type==='word-study'&&k==='lemma'&&b.lang==='heb'){inp.dir='rtl';inp.lang='he'}
   inp.oninput=()=>{const v=inp.value;set(kind==='num'?(v===''?undefined:+v):kind==='pipe'?v.split('|').map(s=>s.trim()).filter(Boolean):kind==='csv'?v.split(',').map(s=>s.trim()).filter(Boolean):v)}}
  inp.id=id;row.append(inp);form.append(row)}
 if(state.template?.id==='worbs-research'&&['h1','h2','h3','numbered-heading','para','list','table','morph'].includes(b.type)){
  const row=$('label','edu-field');row.append($('span',null,'WORBS 디자인 역할'));const s=$('select');for(const [v,l] of Object.entries(M.WORBS_ROLES)){const o=$('option',null,l);o.value=v;s.append(o)}s.value=b.worbsRole||'body';s.onchange=()=>commit(()=>{b.worbsRole=s.value});row.append(s);form.append(row);
  if(b.type==='table'&&b.header?.length===2){const row=$('label','edu-field');row.append($('span',null,'첫 열 너비 (%) · 0 = 자동'));const n=$('input');n.type='number';n.min=0;n.max=42;n.value=b.worbsRefWidth||0;n.onchange=()=>commit(()=>{const v=+n.value;if(v===0)delete b.worbsRefWidth;else b.worbsRefWidth=Math.max(18,Math.min(42,v))});row.append(n);form.append(row)}
 }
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
 sel2('한글 줄바꿈',[['syllable','글자 단위 (기본 · 영어·원어는 단어 단위)'],['word','어절 단위']],state.typography?.lineBreak==='word'?'word':'syllable',v=>commit(()=>{state.typography={...(state.typography||{}),lineBreak:v}}));
 sel2('장 시작',[['1','홀수(오른쪽) 페이지에서 시작'],['0','바로 다음 페이지']],state.numbering.chapterRecto!==false?'1':'0',v=>commit(()=>{state.numbering.chapterRecto=v==='1'}));
 sel2('금색 장식선',[['1','표시'],['0','숨김']],state.output.gold!==false?'1':'0',v=>commit(()=>{state.output.gold=v==='1'}));
 const r=$('label','edu-field');r.append($('span',null,'시작 쪽 번호'));const i=$('input');i.type='number';i.min=1;i.value=state.numbering.pageStart||1;i.onchange=()=>commit(()=>{state.numbering.pageStart=Math.max(1,+i.value||1)});r.append(i);form.append(r);

 /* 전역 스타일: 제목·본문·인용문을 문서 전체에서 한 번에 */
 form.append($('h3','edu-formhead','책 디자인 · 전역 스타일'));
 if(T&&T.BOOKS)sel2('책 디자인 적용',[['','선택 (원고 내용은 그대로)'],...T.BOOKS.map(id=>[id,T.TEMPLATES[id].name+' · '+T.TEMPLATES[id].nameEn])],'',v=>{if(!v)return;commit(()=>{T.applyDesign(M,state,v)});toast(T.TEMPLATES[v].name+' 디자인을 적용했습니다. 원고 내용은 바뀌지 않았습니다.');x();docSettings()});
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
 const x=dialog('문서 설정',[form],[btn('닫기',()=>x(),'ghost')])}
/* ---------- preview ---------- */
let rendering=false,again=false;
async function preview(){if(!state||!pvEl)return;if(rendering){again=true;return}rendering=true;
 try{const style=pvEl.dataset.style||'original';const host=$('div','edu-pages');const r=await R.render(state,host,{outputStyle:style,measureHost:root});lastRender={r,style};
  pvEl.textContent='';const bar=$('div','edu-pvbar');const st=$('select');st.setAttribute('aria-label','출력 스타일');for(const [v,l] of [['original','원본 색상'],['grayscale','흑백'],['ink','잉크 절약']]){const o=$('option',null,l);o.value=v;st.append(o)}st.value=style;st.onchange=()=>{pvEl.dataset.style=st.value;preview()};
  bar.append($('span',null,r.pageCount+'쪽 · '+Math.round(r.ms)+'ms'),st);pvEl.append(bar);
  const ws=r.warnings.filter(w=>w.code!=='UNUSED_FOOTNOTE'&&w.code!=='DPI');if(ws.length){const w=$('details','edu-warn');w.append($('summary',null,'확인할 점 '+ws.length+'건'));for(const x of ws.slice(0,30))w.append($('div',null,warnText(x)));pvEl.append(w)}
  pvEl.append(host);fitPreview(host)}
 catch(e){pvEl.textContent='';pvEl.append($('p','edu-warn','미리보기를 만들지 못했습니다: '+e.message))}
 finally{rendering=false;if(again){again=false;preview()}}}
const WT={OVERFLOW:'한 페이지보다 큰 블록이 있습니다',FORCED_SPLIT:'최소 줄 규칙을 지키지 못하고 나눈 블록',SCALED_TO_FIT:'페이지에 맞춰 축소된 그림/도표',NOTE_TOO_TALL:'페이지 아래 영역보다 긴 각주',MISSING_FOOTNOTE:'내용 없는 각주 참조',LOW_DPI:'인쇄 해상도가 낮은 그림 (150dpi 미만)',UNKNOWN_BLOCK:'알 수 없는 블록'};
const warnText=w=>(WT[w.code]||w.code)+(w.id?' — '+w.id:'')+(w.dpi?' ('+w.dpi+'dpi)':'');
function fitPreview(host){const w=pvEl.clientWidth-24,first=host.querySelector('.ed-page');if(!first)return;const pw=first.getBoundingClientRect().width;const s=Math.min(1,w/pw);host.style.setProperty('--pv',s);host.style.zoom=s}
function scrollPreviewTo(id){const n=pvEl&&pvEl.querySelector('#blk-'+CSS.escape(id));if(n)n.scrollIntoView({block:'center',behavior:'smooth'})}
/* ---------- output ---------- */
async function showOutput(){
 const doc=M.clone(state);const style=$('select');style.setAttribute('aria-label','출력 색상');for(const [v,l] of [['original','원본 색상'],['grayscale','흑백'],['ink','잉크 절약']]){const o=$('option',null,l);o.value=v;style.append(o)}style.value=outputPrefs?.style||pvEl.dataset.style||'original';
 const mode=$('select');mode.setAttribute('aria-label','출력 범위');for(const [v,l] of [['all','전체 페이지'],['range','페이지 범위']]){const o=$('option',null,l);o.value=v;mode.append(o)}mode.value=outputPrefs?.mode||'all';
 const range=$('input');range.placeholder='예: 1-3, 5';range.setAttribute('aria-label','페이지 범위 입력');range.hidden=mode.value!=='range';range.value=outputPrefs?.range||'';
 const copies=$('input');copies.type='number';copies.min=1;copies.max=100;copies.value=outputPrefs?.copies||1;copies.setAttribute('aria-label','출력 수량');
 const field=(label,input)=>{const l=$('label','edu-field');l.append($('span',null,label),input);return l};
 const rangeField=field('범위',range);rangeField.hidden=mode.value!=='range';
 const status=$('p','edu-muted','쪽 수 확인 중…');let readyCount=0;
 const plan=()=>window.NBQuickPrint.outputPlan({total:readyCount,mode:mode.value,range:range.value,copies:copies.value});
 const update=()=>{rangeField.hidden=range.hidden=mode.value!=='range';if(readyCount){const p=plan();status.textContent=p.error||NBQuickPrint.planSummary(p);print.disabled=!!p.error}};
 const remember=()=>{outputPrefs={style:style.value,mode:mode.value,range:range.value,copies:copies.value};update()};mode.onchange=range.oninput=copies.oninput=style.onchange=remember;
 const print=btn('인쇄 / PDF 저장',async()=>{print.disabled=true;try{
  const r=await R.render(doc,null,{outputStyle:style.value,measureHost:root});readyCount=r.pageCount;const p=plan();if(p.error){status.textContent=p.error;return}
  const host=$('div');Object.assign(host.style,{position:'fixed',left:'-30000px',top:0,visibility:'hidden'});document.body.append(host);host.append(...r.pages);const bad=R.checkPages(r.pages);host.remove();
  if((bad.length||r.warnings.some(w=>['OVERFLOW','NOTE_TOO_TALL','MISSING_FOOTNOTE'].includes(w.code)))&&!confirm('조판 확인 사항이 있습니다. 계속 출력할까요?'))return;
  x();R.printPages(p.order.map(i=>r.pages[i]),doc.page);
 }catch(e){status.textContent='출력 실패: '+e.message}finally{update()}},'primary');print.disabled=true;
 const backup=btn('JSON 백업 내려받기',()=>{const blob=new Blob([JSON.stringify(doc,null,1)],{type:'application/json'});const a=$('a');a.href=URL.createObjectURL(blob);a.download=(doc.title||'문서').replace(/[^\w가-힣 .-]/g,'')+'.nb-editorial.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)},'ghost');
 const x=dialog('출력',[$('p',null,'인쇄 창에서 PDF로 저장을 고르면 검색·복사 가능한 PDF가 만들어집니다. '+doc.page.width+'×'+doc.page.height+'mm.'),field('색상',style),field('출력 범위',mode),rangeField,field('출력 수량',copies),status,...(window.NBPublishing?[NBPublishing.panel(doc,{outputStyle:()=>style.value})]:[])],[print,backup,btn('닫기',()=>x(),'ghost')]);
 try{const r=await R.render(doc,null,{outputStyle:style.value,measureHost:root});readyCount=r.pageCount;update()}catch(e){status.textContent='조판 실패: '+e.message}
}
function saveImported(doc){
 flushPending();const s=loadStore(),d=M.clone(doc);d.modified=new Date().toISOString();s.docs[d.id]=d;s.current=d.id;
 try{const old=localStorage.getItem(KEY);if(old)localStorage.setItem(BACKUP,old)}catch{}
 return saveStore(s)
}
function openImported(doc,view='preview',prefs=null){flushPending();outputPrefs=prefs;if(!root)build();pvEl.dataset.style=prefs?.style||'original';root.querySelectorAll('.edu-dlg').forEach(d=>d.remove());root.hidden=false;document.body.classList.add('edu-open');window.NBUX?.hideHome?.();newDoc(doc);setTab(view)}
window.NBEdUI={open,openLibrary,openImported,saveImported,close,get state(){return state},preview,_store:loadStore};
/* ---------- registration (additive) ---------- */
function register(){if(window.NBUX&&!register.done){register.done=true;
  try{window.NBUX.registerAdmin({id:'editorial',title:'전문 조판 문서 열기',run:()=>openLibrary()})}catch{}
  if(document.querySelector('.ux-home:not([hidden])')&&window.NBUX.showHome)window.NBUX.showHome()}}
register();document.addEventListener('DOMContentLoaded',register);
})();
