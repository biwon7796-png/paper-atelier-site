/* DR-PA-RESEARCH-EXPORT-01: DRX (DeepReading Research Exchange Format v1.0) → editorial document.
   Reads what the DeepReading converter writes — deepreading-research-exchange-package (ZIP or folder) or the
   drx.json alone — and builds a typesetting copy for one of the six reading signatures (DR-01 … DR-06).
   Rules (same as the JBC importer): the source is never edited and is kept whole in doc.originalSource; every
   text is placed verbatim (no summary, no rewrite, no invented introduction); AI material (AI questions, the
   research binder, AI plans, sources marked AI / level D) keeps its label and is never shown as the reader's own;
   a missing record is reported, never replaced. The package check (manifest + SHA-256) is the one the JBC
   importer uses (book-package.js verifyManifest). */
(function(root){
'use strict';
const M=()=>root.NBEdModel||(typeof require==='function'?require('./editorial-model.js'):null);
const P=()=>root.NBBookPackage||(typeof require==='function'?require('./book-package.js'):null);
const S=()=>root.NBSignatures||(typeof require==='function'?require('./signatures.js'):null);
const FORMAT='deepreading-research-exchange',PACKAGE='deepreading-research-exchange-package',MAJOR=1;
const dec=new TextDecoder('utf-8');
const err=(code,text,extra)=>({code,text,...(extra||{})});
const arr=x=>Array.isArray(x)?x:[];
const esc=s=>String(s==null?'':s).replace(/([*_\\[\]{}])/g,'\\$1');
const lines=s=>String(s==null?'':s).replace(/\r\n?/g,'\n').split(/\n+/).map(x=>x.trim()).filter(Boolean);
const SECTIONS=Object.freeze([['overview','도서 개요와 핵심 문제의식'],['background','저술의 역사적·사회적 배경'],['author','저자의 생애와 사상'],['people','관련 인물과 학문적 배경'],['contents','확인된 목차와 장별 읽기 안내'],['concepts','핵심 개념과 용어'],['topics','주제별 심층 연구'],['critique','학술적 평가와 비판적 관점'],['related','관련 도서와 후속 독서']]);
const KINDS=Object.freeze({book:'도서에서 확인',background:'외부 자료 배경 연구',ai:'AI 분석·독서 제안'});
const levelCode=l=>{const m=/^\s*([ABCD])\b/.exec(String(l||''));return m?m[1]:''};
const isAiQ=q=>!!q&&(q.origin==='ai'||!!q.aiPlanId||!!q.aiGroup);
const isAiS=s=>!!s&&(s.origin==='ai'||levelCode(s.level)==='D');
const TEMPLATES=Object.freeze([
 {id:'dr-notes',code:'DR-01',name:'깊이 읽는 독서노트',trims:['kb-kuk','A5','kb-sinkuk'],size:10.5,leading:1.7,order:['info','questions','quotes','notes','summary','binder','plans','rnotes','sources']},
 {id:'dr-binder',code:'DR-02',name:'심층 독서 연구 바인더',trims:['A4','kb-b5','jis-b5'],size:10,leading:1.62,order:['info','binder','plans','sources','questions','quotes','notes','summary','rnotes']},
 {id:'dr-quotes',code:'DR-03',name:'인용과 사유의 서재',trims:['kb-46','kb-kuk'],size:10,leading:1.72,order:['quotes','notes','summary','info','questions','binder','plans','rnotes','sources']},
 {id:'dr-academic',code:'DR-04',name:'전문 학술 연구서',trims:['kb-sinkuk','kb-crown','kb-b5'],size:10,leading:1.65,order:['info','binder','quotes','questions','notes','summary','plans','rnotes','sources']},
 {id:'dr-topics',code:'DR-05',name:'주제별 지식 총서',trims:['kb-b5','kb-crown','A4'],size:10,leading:1.62,order:['topics','info','questions','quotes','notes','summary','binder','plans','rnotes','sources']},
 {id:'dr-journal',code:'DR-06',name:'사유의 기록',trims:['kb-46','A5'],size:10,leading:1.75,order:['journal','summary','questions','info','binder','plans','rnotes','sources']}]);
const TRIM_LABEL=Object.freeze({'kb-kuk':'국판 (148×210)',A5:'A5 (148×210)','kb-sinkuk':'신국판 (152×225)',A4:'A4 (210×297)','kb-b5':'46배판 (B5 188×254)','jis-b5':'B5 (182×257)','kb-46':'46판 (128×188)','kb-crown':'크라운판 (176×248)'});
const DEFAULTS=Object.freeze({cover:true,toc:true,colophon:true,bibliography:true,index:true,pageNumbers:true,notes:'footnote',record:true,ai:true});

/* ---------- source: package files / drx.json ---------- */
function isPackage(files){if(!files||!files.get)return false;const m=files.get('manifest.json');if(m){try{return JSON.parse(dec.decode(m)).format===PACKAGE}catch(e){return false}}
 const d=files.get('drx.json');if(!d)return false;try{return JSON.parse(dec.decode(d)).format===FORMAT}catch(e){return false}}
function isJson(text){try{const o=JSON.parse(text);return !!o&&o.format===FORMAT}catch(e){return false}}
function validate(d){const errors=[],warnings=[],E=(c,t)=>errors.push(err(c,t)),W=(c,t)=>warnings.push(err(c,t));
 if(!d||d.format!==FORMAT){E('DRX_INVALID','DeepReading 독서 연구 자료(DRX)가 아닙니다.');return {errors,warnings}}
 const v=/^(\d+)\.(\d+)\.(\d+)$/.exec(String(d.drx||''));if(!v||+v[1]!==MAJOR)E('SPEC_VERSION_UNSUPPORTED','DRX 버전 '+d.drx+' 은 읽을 수 없습니다 (1.x 만).');
 if(!Array.isArray(d.books)||!d.books.length){E('FIELD_INVALID','books 가 비어 있습니다.');return {errors,warnings}}
 const ids=new Set();
 for(const b of d.books){if(!b||!b.id||!b.meta||!b.record){E('FIELD_INVALID','책 기록이 올바르지 않습니다.');continue}
  if(ids.has(b.id))E('DUP_ID','책 ID 중복: '+b.id);ids.add(b.id);
  if(!/^[0-9a-f]{64}$/.test(String(b.record.sha256||'')))E('FIELD_INVALID','원본 지문(record.sha256) 없음: '+(b.meta.title||b.id));
  for(const l of ['questions','quotes','thoughts','notes','sources','aiPlans','researchNotes'])if(!Array.isArray(b[l]))E('FIELD_INVALID',l+' 가 목록이 아닙니다: '+(b.meta.title||b.id));
  if(!b.record.partial&&arr(b.noteOrder).length!==arr(b.quotes).length+arr(b.thoughts).length+arr(b.notes).length)E('FIELD_INVALID','기록 순서(noteOrder)와 기록 수가 다릅니다: '+(b.meta.title||b.id));
  const seen=new Set();for(const l of ['questions','quotes','thoughts','notes','sources','aiPlans','researchNotes'])for(const x of arr(b[l])){if(!x||!x.id){E('FIELD_INVALID','ID 없는 기록 ('+l+'): '+(b.meta.title||b.id));continue}if(seen.has(l+x.id))E('DUP_ID','기록 ID 중복: '+x.id);seen.add(l+x.id)}
  const sids=new Set(arr(b.sources).map(s=>s.id));
  for(const [k,l] of Object.entries(b.research&&b.research.sections||{})){if(!SECTIONS.some(s=>s[0]===k))W('SECTION_UNKNOWN','알 수 없는 바인더 영역 (영역 이름 그대로 조판): '+k);
   for(const e of arr(l)){if(!e||!e.id){E('FIELD_INVALID','ID 없는 연구 항목: '+k);continue}if(!KINDS[e.kind])W('KIND_UNKNOWN','자료 구분 없는 연구 항목: '+(e.title||e.id));for(const s of arr(e.sources))if(!sids.has(s))W('SOURCE_MISSING','연구 항목이 가리키는 출처가 패키지에 없음: '+s)}}
  if(b.record.partial)W('PARTIAL_EXPORT','부분 내보내기 — '+(b.record.reason||'')+': '+(b.meta.title||b.id))}
 for(const h of arr(d.holds))W('DRX_HOLD',h.code+' — '+h.text);
 return {errors,warnings}}
async function inspect(src){const plan={kind:'drx',source:src.source||'',drx:null,original:'',errors:[],warnings:[],files:src.files||new Map(),manifest:null,assets:new Map()};
 if(src.json!=null||src.text!=null&&!src.files){const t=src.json!=null?(typeof src.json==='string'?src.json:JSON.stringify(src.json)):src.text;plan.original=t;
  try{plan.drx=JSON.parse(t)}catch(e){plan.errors.push(err('DRX_INVALID','JSON 을 읽지 못했습니다: '+e.message));return plan}
  plan.warnings.push(err('NO_FINGERPRINTS','JSON 한 파일만 가져왔습니다 — 패키지 지문(SHA-256) 확인은 ZIP 패키지에서만 됩니다.'))}
 else{const F=plan.files,pk=P();const v=await pk.verifyManifest(F,PACKAGE,err);plan.errors.push(...v.errors);plan.warnings.push(...v.warnings);plan.manifest=v.manifest;
  const entry=(v.manifest&&v.manifest.entry)||'drx.json',u=F.get(entry);
  if(!u){plan.errors.push(err('NO_MANUSCRIPT',entry+' 이 없습니다.'));return plan}
  plan.original=dec.decode(u);try{plan.drx=JSON.parse(plan.original)}catch(e){plan.errors.push(err('DRX_INVALID',entry+' 을 읽지 못했습니다: '+e.message));return plan}
  for(const [p,b] of F)if(/^assets\//.test(p))plan.assets.set(p,b)}
 const v=validate(plan.drx);plan.errors.push(...v.errors);plan.warnings.push(...v.warnings);
 for(const b of arr(plan.drx&&plan.drx.books))if(b&&b.cover&&b.cover.asset&&!plan.assets.has(b.cover.asset)&&plan.files.size)plan.errors.push(err('FILE_MISSING','표지 파일 없음 (만들어 넣지 않습니다): '+b.cover.asset));
 return plan}

/* ---------- typesetting ---------- */
const timeOf=n=>{for(const k of ['createdAt','updated']){const v=+n[k];if(Number.isFinite(v)&&v>0)return v}const m=/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(String(n.date||''));return m?Date.UTC(+m[1],+m[2]-1,+m[3]):0};
const dateLabel=n=>{if(n.date)return String(n.date);const t=timeOf(n);return t?new Date(t).toISOString().slice(0,10):''};
function toDoc(plan,o={}){const m=M(),d=plan.drx;if(!d)throw Error('DRX 문서가 없습니다.');
 const tpl=TEMPLATES.find(t=>t.id===o.template)||TEMPLATES[0];const opt={...DEFAULTS,...(o.options||{})};const trim=o.trim||tpl.trims[0];
 const books=arr(d.books),one=books.length===1,ai=opt.ai!==false;
 const title=o.title||(one?books[0].meta.title:d.title)||'독서 연구',sub=one?[books[0].meta.author,books[0].meta.translator&&books[0].meta.translator+' 옮김'].filter(Boolean).join(' · '):(d.scope&&d.scope.label||'');
 const doc=m.newDoc({title,subtitle:sub,researcher:'',preset:trim,binding:'perfect'});
 doc.bookStyle={bodyFont:'serif',headFont:'sans',size:+(opt.bodySize||tpl.size),leading:+(opt.leading||tpl.leading),headScale:1,indent:0,gap:4,align:'justify'};
 doc.numbering={footnotes:'chapter',notes:opt.notes==='endnote'?'endnote':'footnote',chapterRecto:tpl.id==='dr-academic',pageStart:1,showHead:true,showPage:!!opt.pageNumbers,folio:'outer'};
 doc.toc={levels:['chapter','h1']};
 const B=[],add=b=>B.push(b),fn={},placed=new Set(),year=String(d.exportedAt||'').slice(0,4);
 const footSrc=tpl.id==='dr-academic';
 const paras=(text,lc,first)=>lines(text).forEach((t,k)=>add({type:'para',text:esc(t),lc,...(k===0&&first?first:{})}));
 const tagsOf=x=>arr(x&&x.tags).filter(t=>typeof t==='string'&&t.trim());
 if(opt.cover)add({type:'cover',title:doc.title,subtitle:doc.subtitle,researcher:'',date:year});
 add({type:'title-page',title:doc.title,subtitle:doc.subtitle,author:''});
 if(opt.colophon)add({type:'colophon',title:doc.title,subtitle:doc.subtitle,author:'',publisher:'',imprint:'',edition:[String(d.exportedAt||'').slice(0,10),(d.sourceApplication||'DeepReading')+' 에서 내보냄 (DRX '+(d.drx||'')+')'].filter(Boolean).join(' · '),isbn:'',contact:'',
  note:'개인 독서 연구 기록입니다. 도서 인용문과 표지는 저작권자의 권리이며, 외부 출판 전 인용 범위와 사용 허락을 확인해야 합니다.'+(ai?' AI 조사 자료(〔AI〕 표시)는 독자의 기록이 아니며 근거 수준(A–D)을 함께 적었습니다.':' 이 판에는 AI 조사 자료를 넣지 않았습니다.')});
 if(opt.toc)add({type:'toc',title:'차례'});
 for(const x of books){const mt=x.meta,qs=x.quotes,th=x.thoughts,srcById=new Map(x.sources.map(s=>[s.id,s]));
  const ch=(t,extra)=>add({type:'chapter',title:(one?'':esc(mt.title)+' — ')+t,...(extra||{})});
  const srcText=s=>[esc(s.title),s.level?'['+esc(s.level)+']':'',s.url?esc(s.url):''].filter(Boolean).join(' · ');
  if(!one)add({type:'part',title:esc(mt.title),subtitle:esc(mt.author||''),drxBook:x.id});
  const S={
   info(){ch('책 정보',{drxBook:one?x.id:undefined,indexTerms:tagsOf(mt)});
    add({type:'para',text:[mt.author,mt.translator&&mt.translator+' 옮김',mt.publisher,mt.published,mt.isbn&&'ISBN '+mt.isbn].filter(Boolean).map(esc).join(' · '),lc:'drx-meta'});
    const st=[mt.genre,mt.status,mt.page&&mt.total?'읽은 쪽 '+mt.page+' / '+mt.total:''].filter(Boolean);if(st.length)add({type:'para',text:st.map(esc).join(' · '),lc:'drx-meta'});
    if(tagsOf(mt).length)add({type:'para',text:'주제어: '+tagsOf(mt).map(esc).join(', '),lc:'drx-meta drx-tags'});
    if(x.record.partial)add({type:'para',text:'부분 내보내기 — '+esc(x.record.reason||''),lc:'drx-meta'});
    if(lines(mt.intro).length){add({type:'h2',text:'책 소개',keepNext:true});paras(mt.intro,'drx-body')}
    if(lines(mt.goal).length){add({type:'h2',text:'읽는 목적',keepNext:true});paras(mt.goal,'drx-body')}},
   questions(){const own=x.questions.filter(q=>!isAiQ(q)&&!placed.has('Q:'+q.id)),aq=ai?x.questions.filter(q=>isAiQ(q)&&!placed.has('Q:'+q.id)):[];if(!own.length&&!aq.length)return;
    ch('독서 질문과 답변');
    const one1=(q,lc)=>{placed.add('Q:'+q.id);const a=lines(q.a);add({type:'para',text:'**Q.** '+esc(q.q)+(a.length?'':' 〔답 미작성〕'),lc:'drx-q '+lc,keepNext:a.length>0,drxItem:'Q:'+q.id,indexTerms:tagsOf(q)});a.forEach(t=>add({type:'para',text:esc(t),lc:'drx-a'}))};
    if(own.length){add({type:'h1',text:'나의 독서 질문',keepNext:true});own.forEach(q=>one1(q,''))}
    if(aq.length){add({type:'h1',text:'AI 독서 질문 〔AI 자료 — 독자의 기록이 아님〕',keepNext:true});let g=null;
     for(const q of aq){const gg=q.aiGroup||'';if(gg!==g){g=gg;if(gg)add({type:'h2',text:esc(gg),keepNext:true,lc:'drx-ai-h'})}one1(q,'drx-ai')}}},
   quoteBlock(q){placed.add('N:'+q.id);const L=lines(q.body);if(q.title)add({type:'h3',text:esc(q.title),keepNext:true,lc:'drx-qt',drxItem:'N:'+q.id,indexTerms:tagsOf(q)});
    L.forEach((t,k)=>add({type:'quote',text:esc(t),lc:'drx-quote',keepNext:k<L.length-1,...(k===0&&!q.title?{drxItem:'N:'+q.id,indexTerms:tagsOf(q)}:{})}));
    if(!q.title&&!L.length)add({type:'para',text:'(빈 인용)',lc:'drx-loc',drxItem:'N:'+q.id});
    const loc=[q.location,dateLabel(q)].filter(Boolean);if(loc.length)add({type:'para',text:'— '+loc.map(esc).join(' · '),lc:'drx-loc'})},
   thoughtBlock(t,hdr){placed.add('N:'+t.id);add({type:'para',text:'**'+esc(hdr||'나의 생각')+'**'+(t.title?' — '+esc(t.title):'')+(t.quoteState==='detached'?' 〔인용과 연결 해제됨〕':''),lc:'drx-thought-h',keepNext:true,drxItem:'N:'+t.id,indexTerms:tagsOf(t)});paras(t.body,'drx-thought')},
   quotes(){const q1=qs.filter(q=>!placed.has('N:'+q.id)),t1=th.filter(t=>!placed.has('N:'+t.id));if(!q1.length&&!t1.length)return;
    ch('인용과 사유');for(const q of q1){S.quoteBlock(q);for(const t of t1.filter(t=>t.quoteId===q.id&&!placed.has('N:'+t.id)))S.thoughtBlock(t)}
    const rest=t1.filter(t=>!placed.has('N:'+t.id));if(rest.length){add({type:'h1',text:'인용문과 이어지지 않은 생각',keepNext:true});rest.forEach(t=>S.thoughtBlock(t))}},
   notes(){const ns=x.notes.filter(n=>!placed.has('N:'+n.id));if(!ns.length)return;ch('독서 기록');
    for(const n of ns){placed.add('N:'+n.id);add({type:'h2',text:esc(n.title||n.type||'기록'),keepNext:true,drxItem:'N:'+n.id,indexTerms:tagsOf(n)});add({type:'para',text:[n.type,n.location,dateLabel(n)].filter(Boolean).map(esc).join(' · '),lc:'drx-meta',keepNext:true});paras(n.body,'drx-body')}},
   summary(){if(!lines(mt.summary).length||placed.has('SUM:'+x.id))return;placed.add('SUM:'+x.id);ch('종합 독서노트',{drxSummary:x.id});paras(mt.summary,'drx-body')},
   entry(e,hl){placed.add('E:'+e.id);const kind=KINDS[e.kind]||'구분 없음';const ss=arr(e.sources).map(id=>srcById.get(id)).filter(Boolean);
    add({type:hl,text:esc(e.title),keepNext:true,lc:'drx-et',drxItem:'E:'+e.id,indexTerms:tagsOf(e)});
    let marks='';if(footSrc&&ss.length){marks=ss.map((s,i)=>{const id='src-'+String(e.id).replace(/[^\w-]/g,'').slice(0,40)+'-'+i;fn[id]={text:srcText(s)};return '[^'+id+']'}).join('')}
    add({type:'para',text:'〔'+esc(kind)+'〕'+marks,lc:'drx-kind drx-k-'+(KINDS[e.kind]?e.kind:'x'),keepNext:true});
    paras(e.body,'drx-body');
    for(const [f,lab] of [['context','맥락'],['relevance','이 책과의 관련'],['explore','더 탐구할 질문']]){const L=lines(e[f]);L.forEach((t,k)=>add({type:'para',text:(k?'':'**'+lab+'** ')+esc(t),lc:'drx-label'}))}
    if(!footSrc&&ss.length)add({type:'para',text:'출처: '+ss.map(s=>esc(s.title)+' ['+(levelCode(s.level)||'—')+']').join('; '),lc:'drx-src'})},
   binder(){if(!ai)return;const sec=x.research&&x.research.sections||{};const keys=[...SECTIONS.map(s=>s[0]),...Object.keys(sec).filter(k=>!SECTIONS.some(s=>s[0]===k))];
    const has=keys.some(k=>arr(sec[k]).some(e=>!placed.has('E:'+e.id)));if(!has)return;
    const lab=k=>(SECTIONS.find(s=>s[0]===k)||[k,k])[1];
    if(tpl.id==='dr-academic'){for(const k of keys){const l=arr(sec[k]).filter(e=>!placed.has('E:'+e.id));if(!l.length)continue;ch(esc(lab(k)));add({type:'para',text:'심층 연구 바인더 — AI 조사 자료 (독자의 기록이 아님)',lc:'drx-meta'});l.forEach(e=>S.entry(e,'h1'))}return}
    ch('심층 연구 바인더');add({type:'para',text:'아래는 AI 로 조사해 붙여 넣은 연구 자료입니다. 항목마다 〔도서에서 확인 · 외부 자료 배경 연구 · AI 분석·독서 제안〕 구분과 출처의 근거 수준(A–D)을 그대로 적었습니다.',lc:'drx-meta'});
    for(const k of keys){const l=arr(sec[k]).filter(e=>!placed.has('E:'+e.id));if(!l.length)continue;add({type:'h1',text:esc(lab(k)),keepNext:true});l.forEach(e=>S.entry(e,'h2'))}},
   plans(){if(!ai)return;const ps=x.aiPlans.filter(p=>!placed.has('P:'+p.id));if(!ps.length)return;ch('AI 연구 계획 〔AI 자료〕');
    for(const p of ps){placed.add('P:'+p.id);const P0=p.plan;add({type:'para',text:'AI 연구 계획'+(p.createdAt?' · '+new Date(+p.createdAt).toISOString().slice(0,10):''),lc:'drx-meta',drxItem:'P:'+p.id,keepNext:true});
     if(typeof P0==='string'){paras(P0,'drx-body');continue}if(!P0||typeof P0!=='object')continue;
     paras(P0.overview,'drx-body');if(arr(P0.goals).length){add({type:'h2',text:'읽기 목표',keepNext:true});add({type:'list',ordered:false,items:arr(P0.goals).map(esc)})}
     for(const s of arr(P0.sections)){add({type:'h2',text:esc(s.title),keepNext:true});paras(s.focus,'drx-meta');if(arr(s.questions).length)add({type:'list',ordered:false,items:arr(s.questions).map(esc)})}
     if(arr(P0.sources).length){add({type:'h2',text:'계획이 확인한 자료',keepNext:true});add({type:'list',ordered:false,items:arr(P0.sources).map(s=>'['+esc(s.level||'—')+'] '+esc(s.title)+(s.url?' — '+esc(s.url):'')+(s.note?' ('+esc(s.note)+')':''))})}}},
   rnotes(){const rs=x.researchNotes.filter(n=>!placed.has('R:'+n.id));if(!rs.length)return;ch('연구노트');const titleOf=id=>{const b=books.find(y=>y.id===id);return b?b.meta.title:id};
    for(const n of rs){placed.add('R:'+n.id);add({type:'h1',text:esc(n.title),keepNext:true,drxItem:'R:'+n.id,indexTerms:tagsOf(n)});if(tagsOf(n).length)add({type:'para',text:'주제: '+tagsOf(n).map(esc).join(', '),lc:'drx-meta'});
     for(const [f,h] of [['question','연구 질문'],['synthesis','비교와 종합'],['application','적용과 후속 연구']]){if(!lines(n[f]).length)continue;add({type:'h2',text:h,keepNext:true});paras(n[f],'drx-body')}
     if(arr(n.links).length){add({type:'h2',text:'연결 도서별 통찰',keepNext:true});for(const l of n.links){add({type:'para',text:'**'+esc(titleOf(l.bookId))+'**',lc:'drx-thought-h',keepNext:true});paras(l.note||l.insight,'drx-body')}}}},
   sources(){const ss=x.sources.filter(s=>(ai||!isAiS(s))&&!placed.has('S:'+s.id));if(!ss.length)return;ss.forEach(s=>placed.add('S:'+s.id));ch('참고 자료와 근거 수준');
    add({type:'para',text:'근거 수준: A 원문 직접 확인 · B 미리보기·발췌문 · C 서평·2차 자료 · D 미검증 AI 설명. 〔AI〕 는 AI 가 찾아 붙인 자료입니다.',lc:'drx-meta'});
    add({type:'table',header:['수준','자료','종류','메모'],rows:ss.map(s=>[(levelCode(s.level)||'—')+(isAiS(s)?' 〔AI〕':'')+(s.verified?' ✓':''),esc(s.title)+(s.url?' — '+esc(s.url):''),esc(s.type||''),lines(s.memo).map(esc).join(' ')]),repeatHeader:true,tableLc:'drx-src-t',colWidths:[12,38,10,40],drxSources:ss.map(s=>s.id)})},
   topics(){/* DR-05: 기록에 붙은 주제어마다 한 장 — 첫 주제어에 한 번만 싣고, 다른 주제어는 색인으로 찾는다 */
    const items=[...x.questions.filter(q=>ai||!isAiQ(q)).map(q=>['Q',q]),...qs.map(q=>['N',q]),...th.map(t=>['N',t]),...x.notes.map(n=>['N',n]),...(ai?Object.values(x.research&&x.research.sections||{}).flatMap(l=>arr(l)).map(e=>['E',e]):[]),...x.researchNotes.map(n=>['R',n])].filter(([,y])=>tagsOf(y).length);
    const by=new Map();for(const it of items){const t=tagsOf(it[1])[0];if(!by.has(t))by.set(t,[]);by.get(t).push(it)}
    if(!by.size){if(tagsOf(mt).length){ch('주제 지도');add({type:'para',text:'이 책의 주제어 — 기록에는 아직 주제어가 붙지 않아, 아래 장들은 기록 종류별로 실었습니다.',lc:'drx-meta'});add({type:'list',ordered:false,items:tagsOf(mt).map(esc)})}return}
    for(const [t,its] of [...by].sort((a,b)=>a[0].localeCompare(b[0],'ko'))){ch('주제 — '+esc(t));
     for(const [k,y] of its){if(placed.has(k+':'+y.id))continue;if(k==='Q')S.questionsOne(y);else if(k==='E')S.entry(y,'h1');else if(k==='R'){const keep=x.researchNotes;x.researchNotes=[y];S.rnotesInline();x.researchNotes=keep}
      else if(y.type==='인상 깊은 문장'){S.quoteBlock(y);th.filter(z=>z.quoteId===y.id&&!placed.has('N:'+z.id)).forEach(z=>S.thoughtBlock(z))}else if(y.type==='나의 생각')S.thoughtBlock(y);else{placed.add('N:'+y.id);add({type:'h2',text:esc(y.title||y.type),keepNext:true,drxItem:'N:'+y.id,indexTerms:tagsOf(y)});paras(y.body,'drx-body')}}}},
   questionsOne(q){placed.add('Q:'+q.id);const a=lines(q.a);add({type:'para',text:'**Q.** '+esc(q.q)+(isAiQ(q)?' 〔AI 질문〕':'')+(a.length?'':' 〔답 미작성〕'),lc:'drx-q'+(isAiQ(q)?' drx-ai':''),keepNext:a.length>0,drxItem:'Q:'+q.id,indexTerms:tagsOf(q)});a.forEach(t=>add({type:'para',text:esc(t),lc:'drx-a'}))},
   rnotesInline(){for(const n of x.researchNotes){placed.add('R:'+n.id);add({type:'h1',text:esc(n.title),keepNext:true,drxItem:'R:'+n.id,indexTerms:tagsOf(n)});for(const [f,h] of [['question','연구 질문'],['synthesis','비교와 종합'],['application','적용과 후속 연구']])if(lines(n[f]).length){add({type:'para',text:'**'+h+'**',lc:'drx-thought-h',keepNext:true});paras(n[f],'drx-body')}}},
   journal(){/* DR-06: 독자가 직접 쓴 인용 · 생각 · 기록을 쓴 날짜 순서로 (AI 자료는 뒤의 부록) */
    const own=[...qs,...th,...x.notes].filter(n=>!placed.has('N:'+n.id)).map((n,i)=>[n,i]).sort((a,b)=>timeOf(a[0])-timeOf(b[0])||a[1]-b[1]).map(a=>a[0]);if(!own.length)return;
    ch('사유의 기록');let day=null;
    for(const n of own){const dl=dateLabel(n);if(dl!==day){day=dl;add({type:'h1',text:esc(dl||'날짜 없음'),keepNext:true,lc:'drx-day'})}
     if(n.type==='인상 깊은 문장')S.quoteBlock(n);else if(n.type==='나의 생각'){const q=n.quoteId&&qs.find(z=>z.id===n.quoteId);S.thoughtBlock(n,q?'나의 생각 — 「'+(q.title||lines(q.body)[0]||'').slice(0,40)+'」에 대하여':'나의 생각')}
     else{placed.add('N:'+n.id);add({type:'h2',text:esc(n.title||n.type||'기록'),keepNext:true,drxItem:'N:'+n.id,indexTerms:tagsOf(n)});add({type:'para',text:[n.type,n.location].filter(Boolean).map(esc).join(' · '),lc:'drx-meta',keepNext:true});paras(n.body,'drx-body')}}}};
  for(const k of tpl.order)S[k]()}
 /* back matter */
 if(opt.bibliography){const bib=[];for(const x of books){const mt=x.meta;bib.push({id:'book-'+x.id,type:'book',authors:mt.author?[{name:mt.author}]:[],title:mt.title||'',publisher:mt.publisher||'',year:String(mt.published||'').slice(0,4),pages:'',note:[mt.translator&&mt.translator+' 옮김',mt.isbn&&'ISBN '+mt.isbn].filter(Boolean).join(' · ')});
   for(const s of x.sources)if(ai||!isAiS(s))bib.push({id:'src-'+s.id,type:'book',authors:[],title:s.title||'',publisher:'',year:'',pages:'',note:[s.level,s.url,isAiS(s)?'AI 가 찾은 자료':''].filter(Boolean).join(' · ')})}
  doc.bibliography=bib;add({type:'bibliography',title:'참고문헌'})}
 if(opt.index&&B.some(b=>arr(b.indexTerms).length))add({type:'scripture-index',kind:'term',title:'주제어 색인'});
 if(opt.record){add({type:'chapter',title:'자료 확인 기록',drxBack:'record'});
  add({type:'para',text:'이 책은 '+esc(d.sourceApplication||'DeepReading')+' 에서 내보낸 DRX 자료('+esc(d.documentId)+')를 그대로 조판했습니다. 인용문 · 생각 · 질문 · 연구 항목은 요약하거나 고쳐 쓰지 않았습니다.'+(ai?'':' AI 조사 자료는 이 판에서 뺐습니다.'),lc:'drx-meta'});
  add({type:'table',header:['책','범위','질문 (독자 / AI)','인용 · 생각','연구 항목 (도서 / 배경 / AI)','출처 (A/B/C/D)','원본 지문'],rows:books.map(x=>{const p=x.provenance||{},q=p.questions||{},r=p.research||{},s=(p.sources&&p.sources.byLevel)||{};
   return [esc(x.meta.title),x.record.partial?'부분':'전체',(q.reader??'—')+' / '+(q.ai??'—'),x.quotes.length+' · '+x.thoughts.length,(r.book??0)+' / '+(r.background??0)+' / '+(r.ai??0),[s.A||0,s.B||0,s.C||0,s.D||0].join('/'),String(x.record.sha256||'').slice(0,12)]}),repeatHeader:true,tableLc:'drx-src-t'});
  if(arr(d.holds).length)add({type:'list',ordered:false,items:d.holds.map(h=>'HOLD '+esc(h.code)+': '+esc(h.text))})}
 doc.blocks=B.map(b=>({id:m.uid(),...b}));doc.footnotes=fn;
 doc.drx={format:d.format,drx:d.drx,documentId:d.documentId,template:tpl.code,signature:tpl.id,trim,exportedAt:d.exportedAt,ai,books:books.map(x=>({id:x.id,sha256:x.record.sha256,partial:!!x.record.partial}))};
 doc.originalSource={format:'drx',text:plan.original};
 let out=doc;const sig=S();if(sig&&sig.get(tpl.id,'1.0.0')){const blocks=out.blocks;out=sig.apply({...out,blocks:[]},tpl.id,'1.0.0');out.blocks=blocks}
 return out}

/* what the book holds vs. what the package holds: every record once (AI material only when it is on) */
function expected(d,ai){const E=[];for(const x of arr(d.books)){for(const q of x.questions)if(ai||!isAiQ(q))E.push('Q:'+q.id);for(const n of [...x.quotes,...x.thoughts,...x.notes])E.push('N:'+n.id);
  if(ai){for(const l of Object.values(x.research&&x.research.sections||{}))for(const e of arr(l))E.push('E:'+e.id);for(const p of x.aiPlans)E.push('P:'+p.id)}
  for(const r of x.researchNotes)E.push('R:'+r.id);for(const s of x.sources)if(ai||!isAiS(s))E.push('S:'+s.id)}return E}
function check(doc,d){const problems=[],seen=new Map(),inc=k=>seen.set(k,(seen.get(k)||0)+1),ai=!doc.drx||doc.drx.ai!==false;
 for(const b of doc.blocks){if(b.drxItem)inc(b.drxItem);for(const s of arr(b.drxSources))inc('S:'+s)}
 for(const k of expected(d,ai)){const n=seen.get(k)||0;if(n!==1)problems.push('기록 '+k+' 가 '+n+'번 들어감')}
 if(!ai)for(const k of seen.keys())if(/^[EP]:/.test(k))problems.push('AI 자료를 빼는 판에 AI 자료가 들어감: '+k);
 for(const x of arr(d.books))if(String(x.meta.summary||'').trim()&&doc.blocks.filter(b=>b.drxSummary===x.id).length!==1)problems.push('종합 독서노트가 한 번 들어가지 않음: '+x.meta.title);
 return problems}
const api={FORMAT,PACKAGE,TEMPLATES,TRIM_LABEL,DEFAULTS,SECTIONS,KINDS,isAiQ,isAiS,levelCode,lines,validate,isPackage,isJson,inspect,toDoc,check,expected};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBDrxImport=api;
})(typeof window!=='undefined'?window:globalThis);
