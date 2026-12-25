/* BN-PA-BIBLE-COMMENTARY-EXPORT-01: JBC (Jude Bible Commentary Exchange Format v1.0) → editorial document.
   Reads what BibleNote exports — jbc-package/1 (ZIP or folder), jbc/1 JSON, or its structured Markdown — and
   builds a typesetting copy for one of the four commentary signatures (jbc-personal, jbc-study, jbc-pastor,
   jbc-worbs). The source is never edited: the original JSON is kept whole in doc.originalSource (fields this
   module does not use are kept there too), and the copy is a new document. Research text is placed verbatim
   (no summary, no rewrite, no invented preface or introduction); research that is HOLD, CANDIDATE, VERIFY or
   personal stays labelled as such, never as approved. Missing files and images are reported, never replaced. */
(function(root){
'use strict';
const M=()=>root.NBEdModel||(typeof require==='function'?require('./editorial-model.js'):null);
const P=()=>root.NBBookPackage||(typeof require==='function'?require('./book-package.js'):null);
const S=()=>root.NBSignatures||(typeof require==='function'?require('./signatures.js'):null);
const FORMAT='jbc/1',PACKAGE='jbc-package/1',MAJOR=1;
const BOOKS66=Object.freeze(['GEN','EXO','LEV','NUM','DEU','JOS','JDG','RUT','1SA','2SA','1KI','2KI','1CH','2CH','EZR','NEH','EST','JOB','PSA','PRO','ECC','SNG','ISA','JER','LAM','EZK','DAN','HOS','JOL','AMO','OBA','JON','MIC','NAM','HAB','ZEP','HAG','ZEC','MAL',
 'MAT','MRK','LUK','JHN','ACT','ROM','1CO','2CO','GAL','EPH','PHP','COL','1TH','2TH','1TI','2TI','TIT','PHM','HEB','JAS','1PE','2PE','1JN','2JN','3JN','JUD','REV']);
/* 개역 계열 권 이름 (구조화 Markdown 의 장 제목 → 권 ID). 정경순 */
const KO=Object.freeze(['창세기','출애굽기','레위기','민수기','신명기','여호수아','사사기','룻기','사무엘상','사무엘하','열왕기상','열왕기하','역대상','역대하','에스라','느헤미야','에스더','욥기','시편','잠언','전도서','아가','이사야','예레미야','예레미야애가','에스겔','다니엘','호세아','요엘','아모스','오바댜','요나','미가','나훔','하박국','스바냐','학개','스가랴','말라기',
 '마태복음','마가복음','누가복음','요한복음','사도행전','로마서','고린도전서','고린도후서','갈라디아서','에베소서','빌립보서','골로새서','데살로니가전서','데살로니가후서','디모데전서','디모데후서','디도서','빌레몬서','히브리서','야고보서','베드로전서','베드로후서','요한일서','요한이서','요한삼서','유다서','요한계시록']);
const canon=id=>{const i=BOOKS66.indexOf(id);return i<0?999:i};
const cmpRef=(a,b)=>canon(a.book)-canon(b.book)||a.chapter-b.chapter||(a.verse??0)-(b.verse??0);
const dec=new TextDecoder();
const ISO=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const LEVELS=['personal-unverified','source-recorded','hold','candidate','verify'];
const APPROVED_WORDS=/^(approved|승인|승인됨)$/i;
const err=(code,text,extra)=>({code,text,...(extra||{})});

/* ---------- 1. validation (same rules as BibleNote src/lib/jbc.ts validateJbc, with codes) ---------- */
function validate(d){const E=[],W=[];
 if(!d||typeof d!=='object'||Array.isArray(d))return {errors:[err('JBC_INVALID','JBC 문서가 객체가 아닙니다.')],warnings:W};
 if(d.format!==FORMAT)E.push(err('JBC_INVALID','format 이 '+FORMAT+' 이 아닙니다: '+d.format));
 if(typeof d.schemaVersion!=='string'||Number(String(d.schemaVersion).split('.')[0])!==MAJOR)E.push(err('SPEC_VERSION_UNSUPPORTED','지원하지 않는 규격 버전: '+d.schemaVersion));
 for(const k of ['documentId','title','bibleBookId','bibleBookName','exportedAt','createdAt'])if(typeof d[k]!=='string'||!d[k])E.push(err('FIELD_MISSING','필수 항목 없음: '+k));
 for(const k of ['exportedAt','createdAt'])if(typeof d[k]==='string'&&!ISO.test(d[k]))E.push(err('FIELD_INVALID',k+' 날짜 형식 오류'));
 if(d.bibleBookId&&canon(d.bibleBookId)===999)E.push(err('BOOK_UNKNOWN','알 수 없는 성경 권: '+d.bibleBookId));
 for(const k of ['scripture','annotations','research','crossReferences','references','holds'])if(!Array.isArray(d[k])){E.push(err('FIELD_MISSING',k+' 배열 없음'));d={...d,[k]:[]}}
 if(!d.bibleTranslation||typeof d.bibleTranslation.name!=='string')E.push(err('FIELD_MISSING','bibleTranslation 없음'));
 const ids=new Set(),uniq=(id,what)=>{if(typeof id!=='string'||!id){E.push(err('FIELD_MISSING',what+' id 없음'));return}if(ids.has(id))E.push(err('DUP_ID','중복 id: '+id));ids.add(id)};
 const verseKey=r=>r.book+':'+r.chapter+':'+r.verse,verses=new Set();let prev=null;
 for(const v of d.scripture){if(!v||canon(v.book)===999||!(v.chapter>=1)||!(v.verse>=1)||typeof v.text!=='string'){E.push(err('VERSE_INVALID','본문 절 형식 오류: '+JSON.stringify(v).slice(0,80)));continue}
  const k=verseKey(v);if(verses.has(k))E.push(err('VERSE_DUPLICATE','본문 절 중복: '+k));verses.add(k);if(prev&&cmpRef(prev,v)>0)E.push(err('VERSE_ORDER','본문 절 순서 오류: '+k));prev=v}
 for(const a of d.annotations){uniq(a&&a.id,'주석');if(!a||!a.ref||canon(a.ref.book)===999||!(a.ref.verse>=1)){E.push(err('REF_INVALID','주석 장절 오류: '+(a&&a.id)));continue}
  if(d.scripture.length&&!verses.has(verseKey(a.ref)))E.push(err('REF_UNRESOLVED','주석이 내보낸 본문에 없는 절을 가리킴: '+a.id+' → '+verseKey(a.ref)));if(typeof a.text!=='string')E.push(err('FIELD_INVALID','주석 내용 없음: '+a.id))}
 const refIds=new Set();for(const r of d.references){uniq(r&&r.id,'참고문헌');if(r&&r.id)refIds.add(r.id)}
 for(const r of d.research){uniq(r&&r.id,'연구');if(!r)continue;
  if(r.kind!=='study'&&r.kind!=='worbs')E.push(err('FIELD_INVALID','연구 종류 오류: '+r.id));
  if(!r.anchor||canon(r.anchor.book)===999||!(r.anchor.chapter>=1))E.push(err('REF_INVALID','연구 위치 오류: '+r.id));
  if(!Array.isArray(r.refs)||r.refs.some(x=>!x||canon(x.book)===999||!(x.verse>=1)))E.push(err('REF_INVALID','연구 연결 절 오류: '+r.id));
  if(typeof r.markdown!=='string')E.push(err('FIELD_INVALID','연구 원고 없음: '+r.id));
  const ap=r.approval;if(!ap||!LEVELS.includes(ap.level))E.push(err('APPROVAL_INVALID','승인 상태 기록 오류: '+r.id));
  else{if(r.kind==='study'&&ap.level!=='personal-unverified')E.push(err('APPROVAL_INVALID','개인 연구에 승인 상태가 붙음: '+r.id));
   if(ap.level==='hold'&&!/HOLD/i.test(String(ap.value||'')))E.push(err('APPROVAL_INVALID','HOLD 표기가 원본과 다름: '+r.id));
   if(APPROVED_WORDS.test(String(ap.label||'').trim())&&ap.level!=='source-recorded')E.push(err('APPROVAL_INVALID','승인 표기가 원본 기록과 맞지 않음: '+r.id))}
  if(!r.source||!/^[0-9a-f]{64}$/.test(String(r.source.sha256||'')))E.push(err('SOURCE_FINGERPRINT','원본 지문(sha256) 없음: '+r.id));
  for(const x of r.references||[])if(!refIds.has(x))E.push(err('REFERENCE_MISSING','연구가 가리키는 참고문헌 없음: '+r.id+' → '+x))}
 for(const x of d.crossReferences)uniq(x&&x.id,'관주');
 /* JBC 1.1 (optional): original-language text per verse, with editions (source · license · attribution) */
 if(d.originalText!==undefined){if(!Array.isArray(d.originalText))E.push(err('FIELD_INVALID','originalText 배열 아님'));else{
  const eds=new Map((d.editions||[]).map(e=>[e.id,e])),seen=new Set();
  for(const e of eds.values())if(!e.license||!e.attribution||!e.source)E.push(err('EDITION_RIGHTS','원어 판본의 출처 · 라이선스 · 저작자 표시 누락: '+e.id));
  for(const o of d.originalText){if(!o||canon(o.book)===999||!(o.verse>=1)){E.push(err('REF_INVALID','원어 본문 장절 오류'));continue}const k=verseKey(o);
   if(seen.has(k))E.push(err('VERSE_DUPLICATE','원어 본문 중복: '+k));seen.add(k);
   if(!verses.has(k))E.push(err('REF_UNRESOLVED','원어 본문이 내보낸 본문에 없는 절을 가리킴: '+k));
   if(!eds.has(o.corpus))E.push(err('EDITION_MISSING','원어 본문 판본 정보 없음: '+o.corpus));
   if(o.status==='ok'&&!o.text)E.push(err('FIELD_INVALID','원어 본문 비어 있음: '+k));
   if(o.status!=='ok'&&o.text)E.push(err('FIELD_INVALID','보류한 절에 원어 본문이 있음: '+k))}
  if(Number(String(d.schemaVersion).split('.')[1])<1)E.push(err('SPEC_VERSION_UNSUPPORTED','원어 본문이 있는데 규격 버전이 1.1 미만: '+d.schemaVersion));
  /* JBC 1.2 (optional): reading aid — Korean pronunciation · SBL transliteration · Korean morphology note · basic gloss, with rule versions */
  const hasRead=d.originalText.some(o=>o&&(o.reading||(Array.isArray(o.words)&&o.words.some(w=>w&&(w.ko!==undefined||w.translit!==undefined)))));
  if(hasRead){if(Number(String(d.schemaVersion).split('.')[1])<2)E.push(err('SPEC_VERSION_UNSUPPORTED','원어 읽기 도움이 있는데 규격 버전이 1.2 미만: '+d.schemaVersion));
   if(!Array.isArray(d.readingSystems)||!d.readingSystems.some(r=>r&&(r.language==='hbo'||r.language==='grc')&&r.id&&r.basis))E.push(err('READING_SYSTEM_MISSING','원어 읽기 도움의 규칙 판(readingSystems) 누락'));
   for(const o of d.originalText)for(const w of (o&&o.words)||[])if(w&&w.rs&&!['ok','verify','ketiv','divine-name'].includes(w.rs)){E.push(err('FIELD_INVALID','발음 판정 값 오류: '+verseKey(o)));break}}}}
 return {errors:E,warnings:W}}

/* ---------- 2. sources: package files / JSON / structured Markdown ---------- */
function isPackage(files){if(!files||!files.get)return false;const m=files.get('manifest.json');if(m){try{return JSON.parse(dec.decode(m)).format===PACKAGE}catch(e){return false}}
 const c=files.get('commentary.json');if(!c)return false;try{return JSON.parse(dec.decode(c)).format===FORMAT}catch(e){return false}}
function isJson(text){try{const o=JSON.parse(text);return !!o&&o.format===FORMAT}catch(e){return false}}
function isMarkdown(text){return /^\uFEFF?---[ \t]*\n(?:[^\n]*\n)*?jbc:\s*1\./.test(String(text||''))}
async function inspect(src){const plan={kind:'jbc',source:src.source||'',jbc:null,original:'',errors:[],warnings:[],files:src.files||new Map(),manifest:null,assets:new Map(),fromMarkdown:false};
 if(src.json!=null||src.text!=null&&!src.files){const t=src.json!=null?(typeof src.json==='string'?src.json:JSON.stringify(src.json)):src.text;
  if(isMarkdown(t)){plan.fromMarkdown=true;plan.original=t;plan.jbc=fromStructuredMarkdown(t,plan);}
  else{plan.original=t;try{plan.jbc=JSON.parse(t)}catch(e){plan.errors.push(err('JBC_INVALID','JSON 을 읽지 못했습니다: '+e.message));return plan}}
  if(!plan.fromMarkdown)plan.warnings.push(err('NO_FINGERPRINTS','JSON 한 파일만 가져왔습니다 — 패키지 지문(SHA-256) 확인은 ZIP 패키지에서만 됩니다.'))}
 else{const F=plan.files,pk=P();
  /* manifest · SHA-256 check is shared with the DRX importer (book-package.js verifyManifest) */
  const v=await pk.verifyManifest(F,PACKAGE,err);plan.errors.push(...v.errors);plan.warnings.push(...v.warnings);if(v.manifest)plan.manifest=v.manifest;
  const c=F.get('commentary.json');
  if(!c){const md=F.get('manuscript.md');if(md){plan.fromMarkdown=true;plan.original=dec.decode(md);plan.jbc=fromStructuredMarkdown(plan.original,plan)}else{plan.errors.push(err('NO_MANUSCRIPT','commentary.json 이 없습니다.'));return plan}}
  else{plan.original=dec.decode(c);try{plan.jbc=JSON.parse(plan.original)}catch(e){plan.errors.push(err('JBC_INVALID','commentary.json 을 읽지 못했습니다: '+e.message));return plan}}
  /* the per-research copies must say the same as commentary.json */
  if(plan.jbc&&!plan.fromMarkdown)for(const r of plan.jbc.research||[]){const p='research/'+String(r.id).replace('/','-')+'.md',u=F.get(p);if(!u){plan.warnings.push(err('RESEARCH_COPY_MISSING','연구 사본 없음 (commentary.json 으로 조판): '+p));continue}
   const t=dec.decode(u).replace(/^<!--[^\n]*-->\n/,'');if(t!=='# '+r.title+'\n\n'+r.markdown+'\n')plan.errors.push(err('RESEARCH_COPY_MISMATCH','연구 사본이 commentary.json 과 다름: '+p))}
  for(const [p,u] of F)if(/^assets\//.test(p))plan.assets.set(p,u)}
 if(!plan.jbc)return plan;
 if(!plan.fromMarkdown){const v=validate(plan.jbc);plan.errors.push(...v.errors);plan.warnings.push(...v.warnings)}
 const d=plan.jbc;
 for(const r of d.research||[]){for(const a of r.assets||[])if(!plan.assets.has(a))plan.errors.push(err('FILE_MISSING','연구 그림 없음 (만들어 넣지 않습니다): '+a+' — '+r.title));
  if(r.lost&&r.lost.length)plan.warnings.push(err('CONTENT_LOST','원고에서 옮기지 못한 요소 '+r.lost.length+'개: '+r.title));
  if(r.approval&&r.approval.level!=='source-recorded')plan.warnings.push(err('APPROVAL_NOT_APPROVED',(r.approval.label||r.approval.level)+' — '+r.title,{level:r.approval.level}))}
 for(const h of d.holds||[])plan.warnings.push(err('HOLD',h.text,{hold:h.code}));
 if(/권리 확인 필요|개인 연구|검토용/.test(String(d.license||'')))plan.warnings.push(err('RIGHTS_VERIFY','외부 배포 권리 미확인 — 개인 검토용: '+d.license,{block:true}));
 return plan}
/* BibleNote manuscript.md → the same JBC shape (no fingerprints, so approval is read from the visible label only) */
function fromStructuredMarkdown(text,plan){const src=String(text).replace(/\r\n?/g,'\n');const fm=/^\uFEFF?---\n([\s\S]*?)\n---\n/.exec(src);const meta={};
 if(fm)for(const l of fm[1].split('\n')){const m=/^(\w+):\s*(.*)$/.exec(l);if(m)meta[m[1]]=m[2]}
 const body=fm?src.slice(fm[0].length):src,lines=body.split('\n');
 const d={format:FORMAT,schemaVersion:meta.jbc||'1.0.0',documentId:meta.documentId||'md-'+Date.now(),title:'',author:'',bibleBookId:'',bibleBookName:'',books:[],bibleTranslation:{id:'',name:meta.translation||'',copyright:''},
  chapterRange:null,scope:{kind:'range',label:meta.range||''},include:{},createdAt:meta.exported||'',exportedAt:meta.exported||'',sourceApplication:'BibleNote (Markdown)',sourceVersion:'',copyright:'',license:'개인 연구 · 검토용 (Markdown 원고 — 지문 없음)',
  scripture:[],annotations:[],research:[],crossReferences:[],references:[],holds:[{code:'MARKDOWN_SOURCE',text:'구조화 Markdown 에서 가져와 원본 지문 · 승인 기록을 확인할 수 없습니다.'}],extensions:{}};
 let cur=null,research=null,n=0;const close=()=>{if(research){research.markdown=research.buf.join('\n').replace(/^\n+|\n+$/g,'').replace(/^(#{4,6}) /gm,(m,h)=>'#'.repeat(h.length-3)+' ');delete research.buf;d.research.push(research);research=null}};
 for(const l of lines){let m;
  if((m=/^# (.+)$/.exec(l))){close();const t=m[1].trim();const c=/^(.+?)\s+(\d+)장$/.exec(t);if(c&&KO.includes(c[1])){const id=BOOKS66[KO.indexOf(c[1])];cur={book:id,chapter:+c[2]};if(!d.books.some(b=>b.id===id))d.books.push({id,name:c[1]})}
   else if(!d.title&&!cur)d.title=t;else cur=null;continue}
  if(!cur){continue}
  if((m=/^> \*\*(\d+)\*\* (.*)$/.exec(l))){close();d.scripture.push({book:cur.book,chapter:cur.chapter,verse:+m[1],text:m[2]});continue}
  if(!research&&(m=/^- 개인 주석 \((\d+):(\d+)\): (.*)$/.exec(l))){d.annotations.push({id:'md-note/'+(++n),kind:'personal',ref:{book:cur.book,chapter:+m[1],verse:+m[2]},text:m[3],createdAt:'',updatedAt:''});continue}
  if((m=/^### (.+)$/.exec(l))){close();const last=d.scripture.filter(v=>v.book===cur.book&&v.chapter===cur.chapter).pop();research={id:'md-research/'+(++n),kind:'study',title:m[1].trim(),refs:[],chapters:[],anchor:{book:cur.book,chapter:cur.chapter,...(last?{verse:last.verse}:{})},rangeLabel:'',lost:[],tags:[],categories:[],approval:{value:null,level:'personal-unverified',label:''},references:[],assets:[],source:{app:'markdown',id:'',sha256:''},createdAt:'',updatedAt:'',buf:[]};continue}
  if(research){if(!research.buf.length&&!research.rangeLabel&&(m=/^\*(.+) · (WORBS|개인 연구) · (.+)\*$/.exec(l))){research.rangeLabel=m[1];research.kind=m[2]==='WORBS'?'worbs':'study';research.approval.label=m[3];research.approval.level=/HOLD/i.test(m[3])?'hold':m[2]==='WORBS'?'verify':'personal-unverified';continue}research.buf.push(l)}}
 close();d.bibleBookId=d.books[0]?.id||'';d.bibleBookName=d.books[0]?.name||'';
 const vs=d.scripture;if(vs.length)d.chapterRange={from:{book:vs[0].book,chapter:vs[0].chapter},to:{book:vs.at(-1).book,chapter:vs.at(-1).chapter}};
 if(plan)plan.warnings.push(err('MARKDOWN_SOURCE','구조화 Markdown 원고 — 지문 · 승인 기록 · 관주 · 참고문헌은 JBC JSON 또는 ZIP 패키지에서만 확인됩니다.'));
 return d}

/* ---------- 3. typesetting copy ---------- */
const TEMPLATES=Object.freeze([
 {id:'jbc-personal',code:'JBC-SIGNATURE-01',name:'개인 연구성경 — 본문 아래 주석형',trims:['kb-b5','jis-b5','A4'],size:12,leading:1.7},
 {id:'jbc-study',code:'JBC-SIGNATURE-02',name:'전문 스터디 바이블 — 상단 본문 · 하단 주석형',trims:['kb-b5','jis-b5','kb-a4'],size:10,leading:1.6},
 {id:'jbc-pastor',code:'JBC-SIGNATURE-03',name:'목회자 연구성경 — 좌우 대조형',trims:['A4','kb-a4'],size:10.5,leading:1.62},
 {id:'jbc-worbs',code:'JBC-SIGNATURE-04',name:'WORBS 전문 주석집 — 학술 출판형',trims:['kb-b5','kb-sinkuk','A4'],size:10,leading:1.65}]);
const TRIM_LABEL=Object.freeze({'kb-b5':'46배판 (B5 188×254)','jis-b5':'B5 (182×257)','A4':'A4 (210×297)','kb-a4':'국배판 (210×297)','kb-sinkuk':'신국판 (152×225)'});
const DEFAULTS=Object.freeze({cover:true,toc:true,colophon:true,bibliography:true,index:true,pageNumbers:true,notes:'footnote',noteSize:'m',color:true,record:true,original:true,morphology:false,pron:true,translit:true,mLemma:true,mStrong:true,mCode:true,mKo:true,mGloss:true});
/* {heb|…}/{grc|…} around original-language runs: a presentation marker only (RTL isolation and the language font) */
const HEB=/[\u0591-\u05F4\uFB1D-\uFB4F]+(?:[ \u05BE\-]+[\u0591-\u05F4\uFB1D-\uFB4F]+)*/g;
const GRK=/[\u0370-\u03FF\u1F00-\u1FFF][\u0370-\u03FF\u1F00-\u1FFF\u0300-\u036F]*(?: +[\u0370-\u03FF\u1F00-\u1FFF][\u0370-\u03FF\u1F00-\u1FFF\u0300-\u036F]*)*/g;
function markOrig(s){s=String(s||'');if(/\{(heb|grc)\|/.test(s))return s;return s.replace(HEB,m=>'{heb|'+m+'}').replace(GRK,m=>'{grc|'+m+'}')}
function markLines(md){let fence=false;return md.split('\n').map(l=>{if(/^```/.test(l)){fence=!fence;return l}return fence?l:markOrig(l)}).join('\n')}
const esc=s=>String(s||'').replace(/([*_\\[\]{}])/g,'\\$1');
const paras=t=>String(t||'').split(/\n\s*\n/).map(x=>x.replace(/\n/g,' ').trim()).filter(Boolean);

function nameOf(d,b){return (d.books||[]).find(x=>x.id===b)?.name||KO[canon(b)]||b}
function refLabel(d,r){return nameOf(d,r.book)+' '+r.chapter+(r.verse?':'+r.verse:'')}

/* one research note → blocks. Headings move down two steps (the note's own title is an h1); footnote ids get the
   note's prefix so two notes never share one; image lines become figures from the package (or a visible error). */
function researchBlocks(r,i,plan,lc,ctx){const m=M(),out=[],pre='r'+i+'-';
 out.push({type:'h1',text:markOrig(r.title),lc:lc+' jbc-rt',keepNext:true,jbcResearch:r.id});
 out.push({type:'para',text:[r.rangeLabel,r.kind==='worbs'?'WORBS 연구':'개인 연구',r.approval&&r.approval.label].filter(Boolean).map(esc).join(' · '),lc:lc+' jbc-meta',keepNext:true});
 let md=String(r.markdown||'').replace(/\[\^([\w.-]{1,56})\]/g,(x,id)=>'[^'+pre+id+']').replace(/^(#{1,4}) /gm,(x,h)=>'#'.repeat(Math.min(6,h.length+2))+' ');
 md=markLines(md);
 const segs=md.split(/^(!\[[^\]\n]*\]\([^)\s]+\))[ \t]*$/m);
 for(let k=0;k<segs.length;k++){const s=segs[k];if(k%2){const f=/^!\[([^\]]*)\]\(([^)\s]+)\)/.exec(s);const p=f[2].replace(/^\.\//,'');const u=plan.assets.get(p);
   if(u)out.push({type:'figure',src:'',caption:f[1]||'',jbcAsset:p});else{out.push({type:'figure',src:'',caption:(f[1]||'')+' — 그림 없음: '+p,error:'FILE_MISSING'})}continue}
  if(!s.trim())continue;const sub=m.fromMarkdown('\n'+s);for(const [k2,v] of Object.entries(sub.footnotes))ctx.footnotes[k2]=v;
  for(const b of sub.blocks){if(b.type==='chapter'){out.push({type:'h2',text:b.title,lc});continue}const {id,...rest}=b;out.push({...rest,lc:((rest.lc?rest.lc+' ':'')+lc).trim()})}}
 /* 원고 첫 줄이 연구 제목과 같으면(원고가 제목을 한 번 더 적은 경우) 출력에서만 한 번 보인다. 원문(commentary.json · originalSource)은 그대로 */
 {const nt=x=>m.plain(m.parseInline(String(x||''))).replace(/\{(heb|grc)\|([^}]*)\}/g,'$2').replace(/\s+/g,' ').trim();
  /* 처음 두 줄까지만 본다 (예: '핵심 연구' 표지 다음 줄의 제목) */
  const seen=[];for(let j=2;j<out.length&&seen.length<2;j++){const b=out[j];if((b.type==='para'||b.type==='hr')&&nt(b.text)==='')continue;seen.push(j)}
  const k=seen.find(j=>['h1','h2','h3','h4','h5','h6','numbered-heading','para'].includes(out[j].type)&&nt(out[j].text)&&nt(out[j].text)===nt(r.title));
  if(k!=null){const b=out[k];out.splice(k,1);(ctx.dedup||(ctx.dedup=[])).push({research:r.id,type:b.type,text:nt(b.text)})}}
 const refs=(r.references||[]).map(x=>ctx.refs.get(x)).filter(Boolean);
 if(refs.length)out.push({type:'para',text:'출처: '+refs.map(x=>[x.author,'『'+x.title+'』',x.publisher,x.year,x.page?x.page+'쪽':''].filter(Boolean).map(esc).join(', ')).join(' / '),lc:lc+' jbc-src'});
 if(r.lost&&r.lost.length)out.push({type:'para',text:'원고에서 옮기지 못한 요소: '+r.lost.map(esc).join(', '),lc:lc+' jbc-meta'});
 return out}

function toDoc(plan,o={}){const m=M(),d=plan.jbc;if(!d)throw Error('JBC 문서가 없습니다.');
 const tpl=TEMPLATES.find(t=>t.id===o.template)||TEMPLATES[0];const opt={...DEFAULTS,...(o.options||{})};const trim=o.trim||tpl.trims[0];
 const doc=m.newDoc({title:o.title||d.title||'성경 주석',subtitle:d.scope&&d.scope.label||'',researcher:d.author||'',preset:trim,binding:'perfect'});
 doc.bookStyle={bodyFont:'serif',headFont:'sans',size:+(opt.bodySize||tpl.size),leading:+(opt.leading||tpl.leading),headScale:1,indent:0,gap:4,align:'justify'};
 doc.numbering={footnotes:'chapter',notes:opt.notes==='endnote'?'endnote':'footnote',chapterRecto:true,pageStart:1,showHead:true,showPage:!!opt.pageNumbers,folio:'outer'};
 doc.toc={levels:['chapter','h1']};
 const ns=' jbc-ns-'+(['s','m','l'].includes(opt.noteSize)?opt.noteSize:'m')+(opt.color===false?' jbc-mono':'');
 const ctx={footnotes:{},refs:new Map((d.references||[]).map(r=>[r.id,r]))};const B=[];const add=b=>B.push(b);
 const year=String(d.exportedAt||'').slice(0,4);
 /* original-language text (JBC 1.1): shown when the package has it and the option is on; never created here */
 const useOrig=opt.original!==false&&Array.isArray(d.originalText)&&d.originalText.length>0,eds=d.editions||[];
 const origMap=new Map(useOrig?d.originalText.map(o=>[o.book+':'+o.chapter+':'+o.verse,o]):[]);
 const origAt=(c,v)=>origMap.get(c.book+':'+c.chapter+':'+v);
 const origText=o=>o.status==='ok'?markOrig(o.text):'*'+esc(o.note||'원어 연결 보류')+'*';
 const origLc=o=>(o.status==='ok'?(o.corpus==='oshb'?' jbc-o-heb':' jbc-o-grc'):' jbc-o-hold');
 /* JBC 1.2 reading aid: Korean pronunciation · SBL transliteration lines under the original text (LTR, smaller). Never created here:
    only what the package carries. † = 규칙으로 정할 수 없어 확인 대상(rs=verify); 케티브는 읽지 않음 */
 const rsys=useOrig&&Array.isArray(d.readingSystems)?d.readingSystems:[];
 const hasRead=o=>o&&o.status==='ok'&&Array.isArray(o.words)&&o.words.some(w=>w.ko!==undefined||w.translit!==undefined);
 const readKo=o=>o.words.filter(w=>w.rs!=='ketiv'&&w.ko).map(w=>esc(w.ko)+(w.rs==='verify'?'†':'')).join(' ');
 const readTr=o=>o.words.filter(w=>w.rs!=='ketiv'&&w.translit).map(w=>esc(w.translit)+(w.rs==='verify'?'†':'')).join(' ');
 const readParas=(o,pfx,extra={})=>{if(!hasRead(o))return [];const out=[];if(opt.pron!==false){const t=readKo(o);if(t)out.push({type:'para',text:t,lc:pfx+'-r jbc-r jbc-r-ko',...extra})}
  if(opt.translit!==false){const t=readTr(o);if(t)out.push({type:'para',text:'*'+t+'*',lc:pfx+'-r jbc-r jbc-r-tr',...extra})}return out};
 const readInline=o=>{if(!hasRead(o))return '';const xs=[opt.pron!==false?readKo(o):'',opt.translit!==false?'*'+readTr(o)+'*':''].filter(x=>x&&x!=='**');return xs.length?' 〔'+xs.join(' / ')+'〕':''};
 const anyVerify=useOrig&&d.originalText.some(o=>hasRead(o)&&o.words.some(w=>w.rs==='verify'));
 if(opt.cover)add({type:'cover',title:doc.title,subtitle:doc.subtitle,researcher:d.author||'',date:year});
 add({type:'title-page',title:doc.title,subtitle:doc.subtitle,author:d.author||''});
 if(opt.colophon)add({type:'colophon',title:doc.title,subtitle:doc.subtitle,author:d.author||'',publisher:'',imprint:'',edition:[String(d.exportedAt||'').slice(0,10),(d.sourceApplication||'BibleNote')+' '+(d.sourceVersion||'')+' 에서 내보냄 (JBC '+(d.schemaVersion||'')+')'].filter(Boolean).join(' · '),isbn:'',contact:'',
  note:[d.license,'성경 본문: '+(d.bibleTranslation&&d.bibleTranslation.name||'')+(d.bibleTranslation&&d.bibleTranslation.rights?' — '+d.bibleTranslation.rights:''),'연구의 승인 상태는 원본 기록을 그대로 따릅니다 (개인 연구 = 미검증).',...(useOrig?eds.map(e=>'원어 본문: '+e.name+(e.version?' '+e.version:'')+' — '+e.license+'. '+e.attribution):[]),...rsys.map(r=>'원어 읽기 도움: '+r.name+' ('+r.id+')'+(r.license?' — '+r.license:'')),...(rsys.length?['한글 발음은 근사 표기입니다'+(anyVerify?' († 표시는 규칙으로 정할 수 없어 확인이 필요한 발음)':'')+'. 하나님의 이름은 원문 자음을 그대로 두고 음역 YHWH, 전통 독법은 한글 줄에 따로 적습니다.']:[])].filter(Boolean).join(' / '),copyright:(d.bibleTranslation&&d.bibleTranslation.copyright)||d.copyright||''});
 if(opt.toc)add({type:'toc',title:'차례'});
 /* chapters in canonical order */
 const chs=new Map();const ck=(b,c)=>b+':'+c;
 for(const v of d.scripture)chs.set(ck(v.book,v.chapter),{book:v.book,chapter:v.chapter});
 for(const r of d.research)chs.set(ck(r.anchor.book,r.anchor.chapter),{book:r.anchor.book,chapter:r.anchor.chapter});
 for(const a of d.annotations)chs.set(ck(a.ref.book,a.ref.chapter),{book:a.ref.book,chapter:a.ref.chapter});
 let ri=0;const rb=(r,lc)=>researchBlocks(r,++ri,plan,lc+ns,ctx);
 const xrefsAt=(c,v)=>(d.crossReferences||[]).filter(x=>x.fromRef&&x.fromRef.book===c.book&&x.fromRef.chapter===c.chapter&&x.fromRef.verse===v);
 const xrefText=x=>'→ '+x.to.map(esc).join(', ')+(x.relation?' ('+esc(x.relation)+')':'')+(x.note?' — '+esc(x.note):'');
 const notesAt=(c,v)=>d.annotations.filter(a=>a.ref.book===c.book&&a.ref.chapter===c.chapter&&a.ref.verse===v);
 for(const c of [...chs.values()].sort(cmpRef)){
  add({type:'chapter',number:c.chapter,title:nameOf(d,c.book)+' '+c.chapter+'장',jbcChapter:ck(c.book,c.chapter)});
  const verses=d.scripture.filter(v=>v.book===c.book&&v.chapter===c.chapter);
  const vs=verses.length?verses.map(v=>v.verse):[...new Set([...d.annotations.filter(a=>a.ref.book===c.book&&a.ref.chapter===c.chapter).map(a=>a.ref.verse),...d.research.filter(r=>r.anchor.book===c.book&&r.anchor.chapter===c.chapter&&r.anchor.verse!=null).map(r=>r.anchor.verse)])].sort((a,b)=>a-b);
  const chapterResearch=d.research.filter(r=>r.anchor.book===c.book&&r.anchor.chapter===c.chapter&&r.anchor.verse==null);
  const researchAt=v=>d.research.filter(r=>r.anchor.book===c.book&&r.anchor.chapter===c.chapter&&r.anchor.verse===v);
  const verseText=v=>{const x=verses.find(y=>y.verse===v);return x?x.text:''};
  if(tpl.id==='jbc-personal'){
   for(const r of chapterResearch)B.push(...rb(r,'jbc1-r'));
   for(const v of vs){const t=verseText(v);const ns2=notesAt(c,v),xs=xrefsAt(c,v),rs=researchAt(v);
    const o=origAt(c,v);
    if(t)add({type:'para',text:'**'+v+'** '+markOrig(t),lc:'jbc1-v',keepNext:!!(ns2.length||xs.length||o),jbcVerse:ck(c.book,c.chapter)+':'+v});
    if(o){const rp=readParas(o,'jbc1');add({type:'para',text:origText(o),lc:'jbc1-o jbc-o'+origLc(o),keepNext:!!(ns2.length||xs.length||rp.length),jbcOrig:ck(c.book,c.chapter)+':'+v});rp.forEach((b,i)=>add({...b,keepNext:i<rp.length-1||!!(ns2.length||xs.length)}))}
    for(const a of ns2)paras(a.text).forEach((p,k)=>add({type:'para',text:(k?'':'**'+c.chapter+':'+v+'** ')+markOrig(p),lc:'jbc1-note'+ns,jbcNote:a.id}));
    for(const x of xs)add({type:'para',text:xrefText(x),lc:'jbc1-xref'+ns,jbcXref:x.id});
    for(const r of rs)B.push(...rb(r,'jbc1-r'))}}
  else if(tpl.id==='jbc-study'||tpl.id==='jbc-pastor'){
   for(const r of chapterResearch)B.push(...rb(r,tpl.id==='jbc-study'?'jbc2-r':'jbc3-r'));
   /* units: a new unit starts after a verse that carries research, or after 8 verses — verses are never split or reordered */
   const units=[];let u=[];for(const v of vs){u.push(v);if(researchAt(v).length||u.length>=8){units.push(u);u=[]}}if(u.length)units.push(u);
   for(const un of units){const lab=c.chapter+':'+un[0]+(un.length>1?'–'+un.at(-1):'');
    if(tpl.id==='jbc-study'){
     add({type:'para',text:'**'+nameOf(d,c.book)+' '+lab+'**',lc:'jbc2-unit',keepNext:true});
     un.forEach((v,k)=>{const t=verseText(v);if(t)add({type:'para',text:'**'+v+'** '+markOrig(t),lc:'jbc2-v',col:2,jbcVerse:ck(c.book,c.chapter)+':'+v});const o=origAt(c,v);if(o){add({type:'para',text:origText(o),lc:'jbc2-o jbc-o'+origLc(o),col:2,jbcOrig:ck(c.book,c.chapter)+':'+v});readParas(o,'jbc2',{col:2}).forEach(add)}});
     const comm=[];for(const v of un){for(const a of notesAt(c,v))paras(a.text).forEach((p,k)=>comm.push({type:'para',text:(k?'':'**'+c.chapter+':'+v+'** ')+markOrig(p),lc:'jbc2-c'+ns,col:2,jbcNote:a.id}));for(const x of xrefsAt(c,v))comm.push({type:'para',text:'**'+c.chapter+':'+v+'** '+xrefText(x),lc:'jbc2-xref'+ns,col:2,jbcXref:x.id})}
     const rs=un.flatMap(v=>researchAt(v));
     if(comm.length||rs.length){add({type:'para',text:'주석 · '+lab,lc:'jbc2-rule',keepNext:true});B.push(...comm);for(const r of rs)B.push(...rb(r,'jbc2-r'))}}
    else{
     const rows=un.map(v=>{const t=verseText(v);const right=[...notesAt(c,v).map(a=>markOrig(a.text.replace(/\n+/g,' '))),...xrefsAt(c,v).map(xrefText),...researchAt(v).map(r=>'▷ 연구: '+esc(r.title))].join(' · ');const o=origAt(c,v);return ['**'+v+'** '+markOrig(t)+(o?' ⟨'+origText(o)+'⟩'+readInline(o):''),right]});
     add({type:'table',header:['본문 · '+lab,'연구 · 주석'],rows,repeatHeader:true,tableLc:'jbc3-par'+(opt.color===false?' jbc-mono':''),colWidths:[52,48],ltrCols:[0,1],jbcUnit:lab});
     for(const r of un.flatMap(v=>researchAt(v)))B.push(...rb(r,'jbc3-r'))}}}
  else{ /* jbc-worbs */
   const units=[];let u=[];for(const v of vs){u.push(v);if(u.length>=8){units.push(u);u=[]}}if(u.length)units.push(u);
   add({type:'h1',text:'본문 — '+nameOf(d,c.book)+' '+c.chapter+'장',lc:'jbc4-head'});
   for(const un of units){const text=un.filter(v=>verseText(v)).map(v=>'**'+v+'** '+markOrig(verseText(v))).join(' ');if(text)add({type:'scripture',text,reference:(d.bibleTranslation&&d.bibleTranslation.name||'')+' '+nameOf(d,c.book)+' '+c.chapter+':'+un[0]+(un.length>1?'–'+un.at(-1):''),lc:'jbc4-text'})}
   const ovs=useOrig?vs.map(v=>[v,origAt(c,v)]).filter(x=>x[1]):[];
   if(ovs.length){const ed=eds.find(e=>e.id===ovs[0][1].corpus);
    add({type:'h2',text:'원어 본문 — '+(ed?ed.name+(ed.version?' '+ed.version:''):''),lc:'jbc4-head',keepNext:true});
    for(const [v,o] of ovs){const key=ck(c.book,c.chapter)+':'+v;
     if(o.status!=='ok')add({type:'para',text:'**'+v+'** '+origText(o),lc:'jbc4-ohold',jbcOrig:key});
     else{if(o.corpus==='oshb')add({type:'hebrew',text:v+' '+o.text,lc:'jbc4-orig',jbcOrig:key});
      else add({type:'greek',text:'**'+v+'** '+o.text,lc:'jbc4-orig',jbcOrig:key});readParas(o,'jbc4').forEach(add)}}
    if(ed)add({type:'para',text:esc(ed.attribution)+' ('+esc(ed.license)+')',lc:'jbc4-credit'});
    if(opt.morphology){const R=ovs.some(([,o])=>hasRead(o));const flagT=w=>w.flag==='k'?' (크티브)':w.flag==='q'?' (케레)':w.flag==='o'?' (THGNT 어순 다름)':'';
     /* columns: 절 · 낱말 always; the rest by option (reading columns only when the package carries them) */
     const cols=[['절',8,(v,w,i)=>i?'':String(v)],['낱말',22,(v,w)=>markOrig(String(w.w).replace(/\//g,''))],
      ...(R&&opt.pron!==false?[['한글 발음',14,(v,w)=>w.rs==='ketiv'?'(읽지 않음)':esc(w.ko||'')+(w.rs==='verify'?'†':'')]]:[]),
      ...(R&&opt.translit!==false?[['학술 음역',14,(v,w)=>w.rs==='ketiv'?'':'*'+esc(w.translit||'')+'*']]:[]),
      ...(opt.mLemma!==false||opt.mStrong!==false?[[opt.mLemma!==false&&opt.mStrong!==false?'원형 · Strong':opt.mLemma!==false?'원형':'Strong',16,(v,w)=>[opt.mLemma!==false?esc(w.lemma||''):'',opt.mStrong!==false&&w.strong?esc(w.strong):''].filter(Boolean).join(' · ')]]:[]),
      ...(opt.mCode!==false?[['형태 코드',12,(v,w)=>esc(w.morph||'')+flagT(w)]]:[]),
      ...(R&&opt.mKo!==false?[['형태 해설',20,(v,w)=>esc(w.morphKo||'')]]:[]),
      ...(R&&opt.mGloss!==false?[['기본 의미',14,(v,w)=>esc(w.gloss||'')]]:[])];
     const rows=[];for(const [v,o] of ovs)if(o.status==='ok'&&Array.isArray(o.words))o.words.forEach((w,i)=>rows.push(cols.map(c=>c[2](v,w,i))));
     const tot=cols.reduce((a,c)=>a+c[1],0),cw=cols.map(c=>Math.round(c[1]*100/tot));
     if(rows.length){add({type:'h2',text:'원어 형태 분석',lc:'jbc4-head',keepNext:true});add({type:'table',header:cols.map(c=>c[0]),rows,repeatHeader:true,tableLc:'jbc4-morph',colWidths:cw,ltrCols:cols.map((c,i)=>c[0]==='낱말'?-1:i).filter(i=>i>=0)})}}}
   const holds=(d.holds||[]).filter(h=>h.code==='ORIGINAL_TEXT'||h.code==='TRANSLATION');
   for(const h of holds)add({type:'para',text:(h.code==='TRANSLATION'?'사역: HOLD — ':'원어 본문 · 사역: HOLD — ')+esc(h.text.replace(/^사역:\s*/,'')),lc:'jbc4-hold'});
   const ann=vs.flatMap(v=>notesAt(c,v).map(a=>[v,a]));
   if(ann.length){add({type:'h2',text:'개인 주석',lc:'jbc4-head'});for(const [v,a] of ann)paras(a.text).forEach((p,k)=>add({type:'para',text:(k?'':'**'+c.chapter+':'+v+'** ')+markOrig(p),lc:'jbc4-note'+ns,jbcNote:a.id}))}
   const xs=vs.flatMap(v=>xrefsAt(c,v));if(xs.length){add({type:'h2',text:'관주',lc:'jbc4-head'});for(const x of xs)add({type:'para',text:'**'+esc(x.from)+'** '+xrefText(x),lc:'jbc4-xref'+ns,jbcXref:x.id})}
   for(const r of [...chapterResearch,...vs.flatMap(v=>researchAt(v))])B.push(...rb(r,'jbc4-r'))}}
 /* back matter */
 if((d.crossReferences||[]).length&&tpl.id!=='jbc-worbs'){const loose=d.crossReferences.filter(x=>!x.fromRef||x.fromRef.verse==null||!d.scripture.some(v=>v.book===x.fromRef.book&&v.chapter===x.fromRef.chapter&&v.verse===x.fromRef.verse));
  if(loose.length){add({type:'chapter',title:'관주',jbcBack:'xrefs'});add({type:'table',header:['기준 본문','연결 본문','관계','설명'],rows:loose.map(x=>[esc(x.from),x.to.map(esc).join(', '),esc(x.relation||''),esc(x.note||'')]),repeatHeader:true})}}
 if(opt.bibliography&&(d.references||[]).length){doc.bibliography=d.references.map(r=>({id:r.id,type:'book',authors:r.author?[{name:r.author}]:[],title:r.title,publisher:r.publisher||'',year:r.year||'',pages:r.page||'',note:[r.source,r.rights&&r.rights!=='unknown'?'권리: '+r.rights:''].filter(Boolean).join(' · ')}));add({type:'bibliography',title:'참고문헌'})}
 if(opt.index)add({type:'scripture-index',title:'성경 장절 색인'});
 if(opt.record){add({type:'chapter',title:'자료 확인 기록',jbcBack:'record'});
  add({type:'para',text:'이 책은 '+esc(d.sourceApplication||'BibleNote')+' 에서 내보낸 JBC 자료('+esc(d.documentId)+')를 그대로 조판했습니다. 연구 내용은 요약 · 재작성하지 않았고, 승인 상태는 원본 기록을 따릅니다.',lc:'jbc-meta'});
  if(d.research.length)add({type:'table',header:['연구','종류','승인 상태','원본 지문'],rows:d.research.map(r=>[esc(r.title),r.kind==='worbs'?'WORBS':'개인 연구',esc(r.approval&&r.approval.label||''),String(r.source&&r.source.sha256||'—').slice(0,12)]),repeatHeader:true});
  if(useOrig&&eds.length)add({type:'table',header:['원어 판본','라이선스','저작자 표시','바꾼 점'],rows:eds.map(e=>[esc(e.name+(e.version?' '+e.version:''))+' ('+esc(String(e.commit||'').slice(0,10))+')',esc(e.license),esc(e.attribution),esc(e.changes||'')]),repeatHeader:true});
  if((d.holds||[]).length)add({type:'list',ordered:false,items:d.holds.map(h=>'HOLD '+esc(h.code)+': '+esc(h.text))})}
 doc.blocks=B.map(b=>({id:m.uid(),...b}));doc.footnotes=ctx.footnotes;
 doc.jbc={format:d.format,schemaVersion:d.schemaVersion,documentId:d.documentId,template:tpl.code,signature:tpl.id,trim,exportedAt:d.exportedAt,sourceApplication:d.sourceApplication,fromMarkdown:!!plan.fromMarkdown,
  counts:{verses:d.scripture.length,annotations:d.annotations.length,research:d.research.length,crossReferences:(d.crossReferences||[]).length,references:(d.references||[]).length,original:useOrig?d.originalText.length:0},editions:useOrig?eds.map(e=>e.id):[],titleShownOnce:ctx.dedup||[]};
 doc.originalSource={format:plan.fromMarkdown?'markdown':'jbc',text:plan.original};
 let out=tpl.id==='jbc-worbs'&&m.applyWorbs?m.applyWorbs(doc):doc;
 /* the signature is applied to the document frame first: apply() clears layout fields (lc, col, keepNext) of every
    block, and these blocks carry the commentary layout, so they are attached after it */
 const sig=S();if(sig&&sig.get(tpl.id,'1.0.0')){const blocks=out.blocks;out=sig.apply({...out,blocks:[]},tpl.id,'1.0.0');out.blocks=blocks}
 return out}
/* images of the package → book assets, figures point at pa-asset:<sha> (same store the package import uses) */
async function resolveAssets(doc,plan){const pk=P(),assets=new Map();for(const b of doc.blocks){if(b.type!=='figure'||!b.jbcAsset)continue;const u=plan.assets.get(b.jbcAsset);if(!u){b.error='FILE_MISSING';continue}
 const h=await pk.sha256(u);assets.set(h,{sha256:h,type:pk.magic(u),bytes:u,name:b.jbcAsset});b.src='pa-asset:'+h;const px=pk.pixelsOf(u,pk.magic(u));if(px)b.pixels=px}
 return [...assets.values()]}
/* what the book holds vs. what the source holds: every verse once, every note once, every research note once */
function check(doc,jbc){const problems=[],B=doc.blocks,inc=(mp,k)=>mp.set(k,(mp.get(k)||0)+1);const V=new Map(),R=new Map(),N=new Map();
 for(const b of B){if(b.jbcVerse)inc(V,b.jbcVerse);if(b.jbcResearch)inc(R,b.jbcResearch);if(b.jbcNote&&/^\*\*\d+:\d+\*\*/.test(b.text||''))inc(N,b.jbcNote);
  if(b.type==='table'&&b.jbcUnit){const ch=b.jbcUnit.split(':')[0];for(const r of b.rows){const m=/^\*\*(\d+)\*\*/.exec(r[0]);if(m)inc(V,'t:'+ch+':'+m[1])}}
  if(b.type==='scripture'){const ch=/(\d+):\d+/.exec(b.reference||'');for(const m of String(b.text||'').matchAll(/\*\*(\d+)\*\*/g))inc(V,'s:'+(ch?ch[1]:'?')+':'+m[1])}}
 const nV=[...V.values()].reduce((a,b)=>a+b,0);if(nV!==jbc.scripture.length)problems.push('본문 절 수 '+nV+' ≠ 원본 '+jbc.scripture.length);
 for(const [k,n] of V)if(n>1)problems.push('본문 중복: '+k);
 for(const r of jbc.research){const n=R.get(r.id)||0;if(n!==1)problems.push('연구 '+r.id+' 가 '+n+'번 들어감')}
 const parallel=B.some(b=>b.type==='table'&&b.jbcUnit);
 if(Array.isArray(jbc.originalText)&&jbc.originalText.length&&B.some(b=>b.jbcOrig||(b.type==='table'&&b.jbcUnit&&b.rows.some(r=>r[0].includes('⟨'))))){const O=new Map();
  for(const b of B){if(b.jbcOrig)inc(O,b.jbcOrig);if(b.type==='table'&&b.jbcUnit){const ch=b.jbcUnit.split(':')[0];for(const r of b.rows){const m=/^\*\*(\d+)\*\*/.exec(r[0]);if(m&&r[0].includes('⟨'))inc(O,'t:'+ch+':'+m[1])}}}
  const nO=[...O.values()].reduce((a,b)=>a+b,0);if(nO!==jbc.originalText.length)problems.push('원어 본문 절 수 '+nO+' ≠ 원본 '+jbc.originalText.length);for(const [k,n] of O)if(n>1)problems.push('원어 본문 중복: '+k)}
 for(const a of jbc.annotations){const n=parallel?B.filter(b=>b.type==='table'&&b.jbcUnit).reduce((s,b)=>s+b.rows.filter(r=>r[1].includes(markOrig(String(a.text).replace(/\n+/g,' ')))).length,0):(N.get(a.id)||0);if(n!==1)problems.push('주석 '+a.id+' 가 '+n+'번 들어감')}
 return problems}
const api={FORMAT,PACKAGE,BOOKS66,KO,TEMPLATES,TRIM_LABEL,DEFAULTS,canon,validate,isPackage,isJson,isMarkdown,inspect,fromStructuredMarkdown,toDoc,resolveAssets,check,markOrig};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBJbcImport=api;
})(typeof window!=='undefined'?window:globalThis);
