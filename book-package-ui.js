/* PA-BOOK-PACKAGE-AUTO-TYPESETTING-01: '원고로 책 만들기' — package import (folder, ZIP, several manuscripts).
   Flow: choose → automatic analysis → missing/mismatch list → trim & signature → typeset → preview → PDF (existing output).
   Nothing is imported silently: the check list is shown first; errors stay visible in the draft and block "출판 준비 완료". */
(function(root){
'use strict';
const D=root.document;const J=()=>root.NBJbcImport;const X=()=>root.NBDrxImport;const P=()=>root.NBBookPackage,S=()=>root.NBSignatures,A=()=>root.NBBookAssets;
const el=(t,c,x)=>{const n=D.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const button=(t,f,cls='ghost')=>{const b=el('button','btn '+cls,t);b.type='button';b.onclick=f;return b};
const toast=t=>{const n=D.getElementById('toast');if(n){n.textContent=t;root.raiseToast?.(n);n.classList.add('show');setTimeout(()=>n.classList.remove('show'),3200)}};
const LABEL={FILE_MISSING:'파일 없음',SHA_MISMATCH:'SHA-256 불일치',SIZE_MISMATCH:'크기 불일치',PATH_OUTSIDE_PACKAGE:'안전하지 않은 경로',DUP_ID:'중복 ID',MARKER_UNRESOLVED:'연결되지 않은 그림·표',
 RIGHTS_MISSING:'권리 기록 없음',RIGHTS_MISMATCH:'권리 기록 불일치',RIGHTS_VERIFY:'권리 확인 전',APPROVAL_NOT_APPROVED:'승인 전',SPEC_VERSION_UNSUPPORTED:'규격 버전 불일치',FOOTNOTE_REF_MISSING:'각주 내용 없음',
 FOOTNOTE_DEF_UNUSED:'쓰이지 않은 각주',ASSET_UNUSED:'쓰이지 않은 자산',CAPTION_MISSING:'캡션 없음',CREDIT_MISSING:'출처 줄 없음',CREDIT_AUTHOR_NOT_IN_CREDITS:'사진 저작자가 출처 목록에 없음',FILE_UNLISTED:'목록에 없는 파일',ASSET_VERIFY:'연결 확인 필요(VERIFY)',CHAPTER_ORDER_GAP:'장 순서',
 COMPONENT_MISSING:'구성 요소 원고 없음',NO_MANUSCRIPT:'원고 없음',MANIFEST_INVALID:'manifest 오류',ASSET_TYPE:'이미지 형식',MARKER_UNKNOWN:'알 수 없는 표지',ASSET_UNLISTED:'목록에 없는 이미지',TABLE_INVALID:'표 오류'};
let last=null;
/* PA-MOBILE-OUTPUT-UNIFICATION-01: the form above a loaded package tells which cover was chosen, and its main button can start
   the package (goNow). Work in progress and failures are written next to the button, not only in a passing notice. */
let chosenCover=()=>null,goNow=null;
const withCover=doc=>{const c=chosenCover();if(c)doc.coverSpec=c;return doc};
function goButton(host,make){const note=el('p','qp-package-go');note.setAttribute('role','status');note.hidden=true;const b=button('자동 조판하고 미리보기',async()=>{if(b.disabled)return;b.disabled=true;b.textContent='조판 중…';note.hidden=false;note.className='qp-package-go';note.textContent='조판하는 중입니다. 잠시 기다려 주세요.';
  try{await new Promise(r=>setTimeout(r,40));if(!note.isConnected)return;await make()}catch(e){const t='조판하지 못했습니다: '+(e&&e.message||e);note.className='qp-package-go qp-error';note.textContent=t;note.scrollIntoView({block:'center'});toast(t)}finally{b.disabled=false;b.textContent='자동 조판하고 미리보기'}},'primary');
 goNow=()=>b.isConnected?(b.scrollIntoView({block:'center'}),b.click(),true):false;note.style.flexBasis='100%';host.append(b,note)}
function section(host,{cover}={}){chosenCover=cover||(()=>null);goNow=null;if(!P())return;const box=el('section','qp-package');box.append(el('h3','ux-step','원고 패키지 가져오기'),el('p','muted','장별 원고 폴더, ZIP, 여러 원고 파일을 한 번에 가져와 책 전체를 조판합니다. 이미지·캡션·출처는 manifest.json 또는 원고의 이미지 참조로 연결하며, 연결되지 않은 자산은 추정하지 않고 표시합니다.'));
 const pick=(attrs)=>{const i=el('input');i.type='file';i.hidden=true;Object.assign(i,attrs);if(attrs.dir){i.setAttribute('webkitdirectory','');i.setAttribute('directory','')}i.onchange=async()=>{const fs=[...i.files];i.value='';if(fs.length)await load(fs,report)};box.append(i);return i};
 const fDir=pick({dir:true,multiple:true}),fZip=pick({accept:'.zip,application/zip'}),fMany=pick({multiple:true,accept:'.md,.markdown,.txt,.json,.png,.jpg,.jpeg,.webp,.svg,.csv'});
 const row=el('div','qp-tools');const fJbc=pick({accept:'.zip,.json,.md,application/zip,application/json'});fJbc.dataset.jbc='file';const fDrx=pick({accept:'.zip,.json,application/zip,application/json'});fDrx.dataset.drx='file';
 row.append(button('폴더 선택',()=>fDir.click()),button('ZIP 파일',()=>fZip.click()),button('장별 원고 여러 개',()=>fMany.click()),button('BibleNote 성경 주석',()=>fJbc.click()),button('DeepReading 독서 연구',()=>fDrx.click()));box.append(row);
 const report=el('div','qp-package-report');box.append(report);host.append(box)}
async function load(fs,host){goNow=null;host.textContent='분석 중…';try{const isZip=fs.length===1&&/\.zip$/i.test(fs[0].name);
  /* BN-PA-BIBLE-COMMENTARY-EXPORT-01: BibleNote 성경 주석 (JBC JSON · 구조화 Markdown · JBC 패키지) */
  if(J()&&fs.length===1&&/\.(json|md|markdown)$/i.test(fs[0].name)){const t=await fs[0].text();if(J().isJson(t)||J().isMarkdown(t)){await jbcLoad({text:t,source:'file'},host);return}
   /* DR-PA-RESEARCH-EXPORT-01: DeepReading 독서 연구 (DRX JSON) */
   if(X()&&X().isJson(t)){await drxLoad({text:t,source:'file'},host);return}}
  const src=isZip?await P().fromZip(new Uint8Array(await fs[0].arrayBuffer())):await P().fromFileList(fs);
  if(J()&&J().isPackage(src.files)){await jbcLoad(src,host);return}
  if(X()&&X().isPackage(src.files)){await drxLoad(src,host);return}
  const t0=performance.now();const plan=await P().inspect(src);last={plan,ms:Math.round(performance.now()-t0)};show(host)}catch(e){host.textContent='';host.append(el('p','qp-error','가져오지 못했습니다: '+(e&&e.message||e)))}}
function list(items,cls){const ul=el('ul',cls);const byCode={};for(const x of items)(byCode[x.code]=byCode[x.code]||[]).push(x);for(const [c,xs] of Object.entries(byCode)){const li=el('li');li.append(el('b',null,(LABEL[c]||c)+' '+xs.length+'건'),el('span','muted',' ('+c+')'));const sub=el('ul');for(const x of xs.slice(0,8))sub.append(el('li',null,x.text));if(xs.length>8)sub.append(el('li','muted','… 외 '+(xs.length-8)+'건'));li.append(sub);ul.append(li)}return ul}
function show(host){const {plan}=last;const s=P().summary(plan);host.textContent='';
 const head=el('div','qp-package-sum');head.append(el('p',null,(plan.kind==='publication-package'?'Paper Atelier 출판 패키지':plan.manifest.synthesized?'manifest 없는 원고 묶음 (파일 이름 순서)':'출판 패키지 '+plan.manifest.format+' · 규격 '+plan.manifest.specVersion)+' — 장 '+s.chapters+' · 자산 '+s.assets+' · 오류 '+s.errors+' · 확인 '+s.warnings));host.append(head);
 if(plan.chapters.length){const ol=el('ol','qp-package-ch');for(const c of [...plan.chapters].sort((a,b)=>(a.order??0)-(b.order??0)).slice(0,60))ol.append(el('li',null,(c.title?c.title+' — ':'')+c.manuscript));host.append(ol)}
 if(plan.errors.length){host.append(el('h4','qp-error','오류 (초벌 조판은 가능, 출판 준비 완료는 차단)'),list(plan.errors,'qp-errlist'))}
 if(plan.warnings.length){host.append(el('h4',null,'확인할 항목'),list(plan.warnings,'qp-warnlist'))}
 const opt=el('div','qp-tools');const sel=el('select');sel.setAttribute('aria-label','시그니처');const want=(plan.manifest.book&&plan.manifest.book.signature)||'classic-editorial@1.0.0';
 for(const d of S().list()){if(/^(jbc|dr)-/.test(d.id))continue;const o=el('option',null,d.name+' '+d.version);o.value=d.id+'@'+d.version;if(o.value===want||(!want.includes('@')&&d.id===want))o.selected=true;sel.append(o)}
 const lab=el('label','studio-field','시그니처 (디자인)');lab.append(sel);opt.append(lab);
 goButton(opt,()=>build(sel.value));host.append(opt)}
async function build(sigKey){const {plan}=last;const [id,ver]=sigKey.split('@');const t0=performance.now();const r=await P().toDoc(plan,{signature:sigKey});if(!r.doc)throw Error('문서를 만들지 못했습니다.');
  let doc=S().apply(r.doc,id,ver);const bt=plan.manifest.book&&plan.manifest.book.trim;if(bt&&bt.widthMm)doc.page={...doc.page,width:bt.widthMm,height:bt.heightMm};
  if(r.assets.length){if(!A())throw Error('이미지 저장소를 쓸 수 없습니다.');await A().putAll(r.assets,{docId:doc.id})}
  doc.package={...(doc.package||{}),importMs:Math.round(performance.now()-t0),publishReady:r.publishReady};root.__paLastPackage={errors:r.errors,warnings:r.warnings,publishReady:r.publishReady,assets:r.assets.length,ms:doc.package.importMs};
  if(typeof root.closeStudio==='function')root.closeStudio();root.NBEdUI.openImported(withCover(doc),'preview');
  toast(r.publishReady?'자동 조판을 마쳤습니다. 출판 준비 완료 조건을 충족합니다.':'초벌 조판입니다. 오류 '+r.errors.length+'건 · 확인 '+r.warnings.filter(w=>w.block).length+'건이 남아 출판 준비 완료로 판정하지 않습니다.')}

/* ---------- BibleNote 성경 주석 (JBC) — 원고 불러오기 → 템플릿 → 판형 → 미리보기 · PDF ---------- */
const JLABEL={DRX_INVALID:'DRX 형식 오류',DRX_HOLD:'보류 · 권리 (HOLD)',PARTIAL_EXPORT:'부분 내보내기',SECTION_UNKNOWN:'알 수 없는 바인더 영역',KIND_UNKNOWN:'자료 구분 없음',SOURCE_MISSING:'연구 출처 없음',JBC_INVALID:'JBC 형식 오류',FIELD_MISSING:'필수 항목 없음',FIELD_INVALID:'항목 형식 오류',BOOK_UNKNOWN:'알 수 없는 성경 권',VERSE_INVALID:'본문 절 오류',VERSE_DUPLICATE:'본문 절 중복',VERSE_ORDER:'장절 순서 오류',
 REF_INVALID:'장절 연결 오류',REF_UNRESOLVED:'없는 절에 연결된 주석',APPROVAL_INVALID:'승인 상태 기록 오류',SOURCE_FINGERPRINT:'원본 지문 없음',REFERENCE_MISSING:'참고문헌 연결 없음',RESEARCH_COPY_MISMATCH:'연구 사본 불일치',RESEARCH_COPY_MISSING:'연구 사본 없음',
 NO_FINGERPRINTS:'패키지 지문 확인 안 됨',MARKDOWN_SOURCE:'Markdown 원고 (지문 없음)',CONTENT_LOST:'옮기지 못한 요소',HOLD:'HOLD (원본 미확보)'};
let jlast=null;
async function jbcLoad(src,host){const plan=await J().inspect(src);jlast={plan};jbcShow(host)}
function jbcShow(host){const {plan}=jlast,d=plan.jbc;host.textContent='';
 const lab=c=>JLABEL[c]||LABEL[c]||c;
 if(!d){host.append(el('p','qp-error','성경 주석 자료를 읽지 못했습니다.'));if(plan.errors.length)host.append(listJ(plan.errors,'qp-errlist',lab));return}
 const holds=d.research.filter(r=>r.approval&&r.approval.level!=='source-recorded').length;
 host.append(el('p','qp-package-sum',(plan.fromMarkdown?'BibleNote 성경 주석 (구조화 Markdown)':'BibleNote 성경 주석 JBC '+(d.schemaVersion||''))+' — '+(d.scope&&d.scope.label||d.title)+' · 본문 '+d.scripture.length+'절 · 개인 주석 '+d.annotations.length+' · 연구 '+d.research.length+'편'+(holds?' (승인 전 '+holds+'편)':'')+' · 오류 '+plan.errors.length+' · 확인 '+plan.warnings.length));
 if(plan.errors.length)host.append(el('h4','qp-error','오류 (미리보기는 가능, 출판 준비 완료는 차단)'),listJ(plan.errors,'qp-errlist',lab));
 if(plan.warnings.length)host.append(el('h4',null,'확인할 항목'),listJ(plan.warnings,'qp-warnlist',lab));
 const opt=el('div','qp-tools');const tSel=el('select');tSel.setAttribute('aria-label','성경 주석 템플릿');tSel.dataset.jbc='template';
 for(const t of J().TEMPLATES){const o=el('option',null,t.code.replace('JBC-SIGNATURE-','')+' '+t.name);o.value=t.id;tSel.append(o)}
 const trSel=el('select');trSel.setAttribute('aria-label','판형');trSel.dataset.jbc='trim';
 const fill=()=>{const t=J().TEMPLATES.find(x=>x.id===tSel.value);trSel.textContent='';for(const k of t.trims){const o=el('option',null,J().TRIM_LABEL[k]||k);o.value=k;trSel.append(o)}};tSel.onchange=fill;fill();
 const l1=el('label','studio-field','템플릿');l1.append(tSel);const l2=el('label','studio-field','판형');l2.append(trSel);opt.append(l1,l2);host.append(opt);
 /* 전문 설정 — 필요할 때만 */
 const adv=el('details','qp-jbc-adv');adv.append(el('summary',null,'전문 설정'));const box=el('div','qp-tools');const O={};
 const num=(k,label,v,min,max,step)=>{const i=el('input');i.type='number';i.min=min;i.max=max;i.step=step;i.placeholder=v;i.dataset.jbc=k;const L=el('label','studio-field',label);L.append(i);box.append(L);O[k]=()=>i.value?+i.value:undefined};
 const chk=(k,label,on)=>{const i=el('input');i.type='checkbox';i.checked=on;i.dataset.jbc=k;const L=el('label','studio-field');L.append(i,D.createTextNode(' '+label));box.append(L);O[k]=()=>i.checked};
 num('bodySize','본문 글자 크기 (pt)','템플릿 기본',8,14,.5);num('leading','줄간격','템플릿 기본',1.3,2.2,.05);
 const ns=el('select');for(const [v,t] of [['m','주석 크기 기본'],['s','주석 작게'],['l','주석 크게']]){const o=el('option',null,t);o.value=v;ns.append(o)}const L3=el('label','studio-field','주석 글자 크기');L3.append(ns);box.append(L3);O.noteSize=()=>ns.value;
 chk('color','주석 · 관주 색 (끄면 검정)',true);chk('cover','표지',true);chk('toc','목차',true);chk('colophon','판권',true);chk('bibliography','참고문헌',true);chk('index','성경 장절 색인',true);chk('pageNumbers','쪽 번호',true);chk('record','자료 확인 기록',true);
 /* 원어 (JBC 1.1 · 1.2): 패키지에 있는 것만 켜고 끌 수 있음 — 없는 항목은 보이지 않음 */
 const OT=Array.isArray(d.originalText)&&d.originalText.length?d.originalText:null;
 if(OT){const R=OT.some(o=>Array.isArray(o.words)&&o.words.some(w=>w.ko!==undefined||w.translit!==undefined)),W=OT.some(o=>Array.isArray(o.words)&&o.words.length);
  chk('original','원어 본문',true);if(R){chk('pron','한글 발음 (근사 표기)',true);chk('translit','학술 음역 (SBL)',true)}
  if(W){chk('morphology','원어 형태 분석표 (04)',false);chk('mLemma','표: 원어 표제어',true);chk('mStrong','표: Strong 번호',true);chk('mCode','표: 원본 형태 코드',true);if(R){chk('mKo','표: 한글 형태 해설',true);chk('mGloss','표: 기본 의미',true)}}}
 const nt=el('select');for(const [v,t] of [['footnote','각주 (쪽 아래)'],['endnote','미주 (장 끝)']]){const o=el('option',null,t);o.value=v;nt.append(o)}const L4=el('label','studio-field','각주');L4.append(nt);box.append(L4);O.notes=()=>nt.value;
 adv.append(box);host.append(adv);
 const go=el('div','qp-tools');goButton(go,()=>jbcBuild(tSel.value,trSel.value,Object.fromEntries(Object.entries(O).map(([k,f])=>[k,f()]).filter(([,v])=>v!==undefined))));host.append(go)}
function listJ(items,cls,lab){const ul=el('ul',cls);const by={};for(const x of items)(by[x.code]=by[x.code]||[]).push(x);for(const [c,xs] of Object.entries(by)){const li=el('li');li.append(el('b',null,lab(c)+' '+xs.length+'건'),el('span','muted',' ('+c+')'));const sub=el('ul');for(const x of xs.slice(0,8))sub.append(el('li',null,x.text));if(xs.length>8)sub.append(el('li','muted','… 외 '+(xs.length-8)+'건'));li.append(sub);ul.append(li)}return ul}
async function jbcBuild(template,trim,options){const {plan}=jlast;const t0=performance.now();const doc=J().toDoc(plan,{template,trim,options});const assets=await J().resolveAssets(doc,plan);
  if(assets.length){if(!A())throw Error('이미지 저장소를 쓸 수 없습니다.');await A().putAll(assets,{docId:doc.id})}
  const problems=J().check(doc,plan.jbc);const publishReady=!plan.errors.length&&!problems.length&&!plan.warnings.some(w=>w.block);
  doc.package={...(doc.package||{}),importMs:Math.round(performance.now()-t0),publishReady};root.__paLastJbc={errors:plan.errors,warnings:plan.warnings,problems,publishReady,template,trim,assets:assets.length,ms:doc.package.importMs};
  if(typeof root.closeStudio==='function')root.closeStudio();root.NBEdUI.openImported(withCover(doc),'preview');
  toast(problems.length?'조판 대조에서 문제 '+problems.length+'건: '+problems[0]:publishReady?'자동 조판을 마쳤습니다.':'초벌 조판입니다 — 오류 '+plan.errors.length+'건 · 권리/승인 확인이 남아 출판 준비 완료로 판정하지 않습니다.')}

/* DR-PA-RESEARCH-EXPORT-01: DeepReading 독서 연구 (DRX) — 같은 흐름: 확인 목록 → 시그니처 · 판형 → 자동 조판 → 미리보기 */
let xlast=null;
async function drxLoad(src,host){const plan=await X().inspect(src);xlast={plan};drxShow(host)}
function drxShow(host){const {plan}=xlast,d=plan.drx;host.textContent='';const lab=c=>JLABEL[c]||LABEL[c]||c;
 if(!d||!Array.isArray(d.books)){host.append(el('p','qp-error','독서 연구 자료를 읽지 못했습니다.'));if(plan.errors.length)host.append(listJ(plan.errors,'qp-errlist',lab));return}
 const n=k=>d.books.reduce((a,b)=>a+(Array.isArray(b[k])?b[k].length:0),0),ent=d.books.reduce((a,b)=>a+Object.values(b.research&&b.research.sections||{}).reduce((s,l)=>s+(Array.isArray(l)?l.length:0),0),0);
 host.append(el('p','qp-package-sum','DeepReading 독서 연구 DRX '+(d.drx||'')+' — '+(d.scope&&d.scope.label||d.title)+' · 도서 '+d.books.length+' · 질문 '+n('questions')+' · 인용 '+n('quotes')+' · 생각 '+n('thoughts')+' · 연구 항목 '+ent+' · 출처 '+n('sources')+' · 오류 '+plan.errors.length+' · 확인 '+plan.warnings.length));
 if(plan.errors.length)host.append(el('h4','qp-error','오류 (미리보기는 가능, 출판 준비 완료는 차단)'),listJ(plan.errors,'qp-errlist',lab));
 if(plan.warnings.length)host.append(el('h4',null,'확인할 항목'),listJ(plan.warnings,'qp-warnlist',lab));
 const opt=el('div','qp-tools');const tSel=el('select');tSel.setAttribute('aria-label','독서 출판 시그니처');tSel.dataset.drx='template';
 for(const t of X().TEMPLATES){const o=el('option',null,t.code+' '+t.name);o.value=t.id;tSel.append(o)}
 const trSel=el('select');trSel.setAttribute('aria-label','판형');trSel.dataset.drx='trim';
 const fill=()=>{const t=X().TEMPLATES.find(x=>x.id===tSel.value);trSel.textContent='';for(const k of t.trims){const o=el('option',null,X().TRIM_LABEL[k]||k);o.value=k;trSel.append(o)}};tSel.onchange=fill;fill();
 const l1=el('label','studio-field','시그니처');l1.append(tSel);const l2=el('label','studio-field','판형');l2.append(trSel);opt.append(l1,l2);host.append(opt);
 const adv=el('details','qp-drx-adv');adv.append(el('summary',null,'전문 설정'));const box=el('div','qp-tools');const O={};
 const num=(k,label,v,min,max,step)=>{const i=el('input');i.type='number';i.min=min;i.max=max;i.step=step;i.placeholder=v;i.dataset.drx=k;const L=el('label','studio-field',label);L.append(i);box.append(L);O[k]=()=>i.value?+i.value:undefined};
 const chk=(k,label,on)=>{const i=el('input');i.type='checkbox';i.checked=on;i.dataset.drx=k;const L=el('label','studio-field');L.append(i,D.createTextNode(' '+label));box.append(L);O[k]=()=>i.checked};
 num('bodySize','본문 글자 크기 (pt)','시그니처 기본',8,14,.5);num('leading','줄간격','시그니처 기본',1.3,2.2,.05);
 chk('ai','AI 조사 자료 넣기 (〔AI〕 표시 · 근거 수준)',true);chk('cover','표지',true);chk('toc','목차',true);chk('colophon','판권',true);chk('bibliography','참고문헌',true);chk('index','주제어 색인',true);chk('pageNumbers','쪽 번호',true);chk('record','자료 확인 기록',true);
 const nt=el('select');for(const [v,t] of [['footnote','각주 (쪽 아래)'],['endnote','미주 (장 끝)']]){const o=el('option',null,t);o.value=v;nt.append(o)}const L4=el('label','studio-field','각주');L4.append(nt);box.append(L4);O.notes=()=>nt.value;
 adv.append(box);host.append(adv);
 const go=el('div','qp-tools');goButton(go,()=>drxBuild(tSel.value,trSel.value,Object.fromEntries(Object.entries(O).map(([k,f])=>[k,f()]).filter(([,v])=>v!==undefined))));host.append(go)}
async function drxBuild(template,trim,options){const {plan}=xlast;const t0=performance.now();const doc=X().toDoc(plan,{template,trim,options});
  const problems=X().check(doc,plan.drx);const publishReady=!plan.errors.length&&!problems.length&&!plan.warnings.some(w=>w.block||w.code==='DRX_HOLD');
  doc.package={...(doc.package||{}),importMs:Math.round(performance.now()-t0),publishReady};root.__paLastDrx={errors:plan.errors,warnings:plan.warnings,problems,publishReady,template,trim,ms:doc.package.importMs};
  if(typeof root.closeStudio==='function')root.closeStudio();root.NBEdUI.openImported(withCover(doc),'preview');
  toast(problems.length?'조판 대조에서 문제 '+problems.length+'건: '+problems[0]:publishReady?'자동 조판을 마쳤습니다.':'초벌 조판입니다 — 인용 · AI 자료 · 권리 확인(HOLD)이 남아 출판 준비 완료로 판정하지 않습니다.')}
root.NBBookPackageUI={section,start:()=>!!goNow&&goNow(),drxLoad:async(src)=>{const h=el('div');await drxLoad(src,h);return xlast},drxBuild,get xlast(){return xlast},jbcLoad:async(src)=>{const h=el('div');await jbcLoad(src,h);return jlast},jbcBuild,get jlast(){return jlast},load:async(fs)=>{const h=el('div');await load(fs,h);return last},build,get last(){return last}};
})(window);
