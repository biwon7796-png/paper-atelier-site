/* PA-PHASE-F: the eight representative collections, as data. Values repeat checked designs (from) that Phase D and E already
   typeset; `tuned` names each value that differs from them and why. tests/publishing-signature.test.cjs compares both.
   status: READY = everything the collection promises is typeset by the engine · PARTIAL = usable, `lacks` is missing ·
   PREVIEW_ONLY = cannot be chosen for a manuscript. None of them says that a printed proof was checked.
   via: made by an existing dedicated signature instead; that signature is not changed.
   RESEARCH: candidates that BibleNote and DeepReading may read later. Nothing in those apps uses it yet. */
(function(root){
'use strict';
const P=()=>root.PAPubSignature||(typeof require==='function'?require('./publishing-signature.js'):null);
const FORMAT='pa-signature-collections/1';
const freeze=o=>{for(const v of Object.values(o))if(v&&typeof v==='object')freeze(v);return Object.freeze(o)};
const CLASSIC={'page.margins.inner':20,'page.margins.outer':18,'page.margins.top':18,'page.margins.bottom':22};
const colors=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>['bookStyle.colors.'+k,v]));
const BALANCED='벌어지는 줄에서만 낱말 안에서 나눕니다 (Phase E 「고전 읽기」 기준)';
const LIST=[
 {id:'pa-col-scripture-study',version:'1.0.0',name:'성경 연구',nameEn:'Scripture Study',genre:'bible',status:'PARTIAL',description:'성경 본문, 원어, 해설을 구분해 읽는 연구서',trim:'kb-sinkuk',
  from:['PA-TY-03','PA-LY-01','PA-CL-02'],set:{...CLASSIC,'bookStyle.bodyFont':'serif','bookStyle.headFont':'sans','bookStyle.size':9.2,'bookStyle.leading':1.74,'bookStyle.indent':0,'bookStyle.gap':4,'bookStyle.align':'justify','typography.lineBreak':'balanced',...colors({title:'#2155A4',sub:'#C85A32',accent:'#1E4B8F',body:'#232528',rule:'#CFCBC3'}),'typo.scripture':{frame:'rule'},'tableStyle':'study-bible','coverSpec.design':'tc-navy'},
  tuned:{'typography.lineBreak':BALANCED},lacks:['옆단 주석','히브리어·헬라어 글꼴 선택'],structures:['headings','scripture','original','footnotes','table','quote','list']},
 {id:'pa-col-biblical-scholar',version:'1.0.0',name:'성서학 연구',nameEn:'Biblical Scholar',genre:'academic',status:'PARTIAL',description:'각주와 원어가 많은 학술 연구서',trim:'kb-sinkuk',
  from:['PA-TY-01','PA-LY-01','PA-CL-01'],set:{...CLASSIC,'bookStyle.bodyFont':'serif','bookStyle.headFont':'serif','bookStyle.size':9.4,'bookStyle.leading':1.72,'bookStyle.indent':1,'bookStyle.gap':3,'bookStyle.align':'justify','typography.lineBreak':'balanced',...colors({title:'#1B2A4A',sub:'#7A2334',accent:'#162B49',body:'#222428',rule:'#C5C0B6'}),'typo.quote':{frame:'none'},'tableStyle':'academic-classic','coverSpec.design':'tc-navy'},
  tuned:{'typography.lineBreak':BALANCED},lacks:['히브리어·헬라어 글꼴 선택','두 단 각주'],structures:['headings','original','footnotes','table','quote','bibliography']},
 {id:'pa-col-pastoral-reading',version:'1.0.0',note:'고운바탕에 없는 음역 글자(ʾ ʿ ṣ ḥ ṭ)는 함께 넣은 EB Garamond로 찍습니다. 음역이 많은 원어 연구에는 성경 연구나 성서학 연구가 더 고르게 보입니다.',name:'목회와 묵상 읽기',nameEn:'Pastoral Reading',genre:'pastoral',status:'PARTIAL',description:'설교, 목회 글, 묵상을 편히 읽는 단행본',trim:'kb-sinkuk',
  from:['PA-TY-12','PA-CL-11'],set:{...CLASSIC,'bookStyle.bodyFont':'batang','bookStyle.headFont':'batang','bookStyle.size':10.2,'bookStyle.leading':1.8,'bookStyle.indent':1,'bookStyle.gap':4,'bookStyle.align':'justify','typography.lineBreak':'balanced',...colors({title:'#263859',sub:'#8C3B4A',accent:'#1E3A5F',body:'#2D2E32',rule:'#D6CFC5'}),'coverSpec.design':'dv-sage'},
  tuned:{'typography.lineBreak':BALANCED,'bookStyle.align':'긴 글을 양쪽으로 맞춥니다','bookStyle.leading':'1.92에서 줄여 쪽마다 글을 더 담습니다','bookStyle.gap':'8pt에서 줄이고 첫 줄 들여쓰기로 문단을 구분합니다','bookStyle.indent':'문단 사이를 줄인 대신 들여씁니다'},lacks:['핵심 문장 모양','장식 선이 있는 인용문'],structures:['headings','scripture','quote','list']},
 {id:'pa-col-biblical-atlas',version:'1.0.0',name:'성경 아틀라스',nameEn:'Biblical Atlas',genre:'geography',status:'PREVIEW_ONLY',description:'지도와 도판이 중심인 책',trim:'kb-a4',from:['PA-CL-07'],set:null,via:{signature:'bible-atlas',how:'성경 아틀라스 전용 시그니처로 만든 책은 지금처럼 그 시그니처를 씁니다. 일반 원고에는 이 컬렉션을 적용할 수 없습니다.'},
  tuned:{},lacks:['지도 디자인 조판','지도와 해설의 좌우 배치','지리 정확성 확인'],structures:['headings','figure','table']},
 {id:'pa-col-christian-classics',version:'1.0.0',note:'고운바탕에 없는 음역 글자(ʾ ʿ ṣ ḥ ṭ)는 함께 넣은 EB Garamond로 찍습니다. 음역이 많은 원어 연구에는 성경 연구나 성서학 연구가 더 고르게 보입니다.',name:'기독교 고전',nameEn:'Christian Classics',genre:'classic',status:'READY',description:'긴 글을 이어 읽는 고전 단행본. 승인된 기독교 고전편의 본문 값과 같습니다',trim:'kb-sinkuk',
  from:['PA-TY-06','PA-LY-01','PA-CL-04'],set:{...CLASSIC,'bookStyle.bodyFont':'batang','bookStyle.headFont':'batang','bookStyle.size':9.6,'bookStyle.leading':1.78,'bookStyle.indent':1,'bookStyle.gap':4,'bookStyle.align':'justify','typography.lineBreak':'balanced',...colors({title:'#8B1E24',sub:'#243B55',accent:'#6E2336',body:'#2A231E',rule:'#CFC6B8'}),'coverSpec.design':'tc-ivory'},
  tuned:{'typography.lineBreak':BALANCED},lacks:[],structures:['headings','quote','footnotes']},
 {id:'pa-col-deepreading-library',version:'1.0.0',name:'깊이 읽기 서재',nameEn:'DeepReading Library',genre:'reading',status:'PARTIAL',description:'DeepReading 독서 기록과 연구 바인더',trim:'kb-kuk',from:[],set:null,via:{signature:'dr-notes',how:'DeepReading에서 내보낸 파일을 가져올 때 독서 시그니처 여섯 가지 가운데 고릅니다. 일반 원고에는 이 컬렉션을 적용할 수 없습니다.'},
  tuned:{},lacks:['라이브러리 디자인을 전용 시그니처 책에 적용하기'],structures:['drx']},
 {id:'pa-col-literary-atelier',version:'1.0.0',name:'문학 아틀리에',nameEn:'Literary Atelier',genre:'literary',status:'PARTIAL',description:'에세이, 산문, 이야기',trim:'kb-46',
  from:['PA-LT-01'],set:{'page.margins.inner':19,'page.margins.outer':16,'page.margins.top':20,'page.margins.bottom':22,'bookStyle.bodyFont':'serif','bookStyle.headFont':'serif','bookStyle.size':9.6,'bookStyle.leading':1.8,'bookStyle.indent':1,'bookStyle.gap':2,'bookStyle.align':'justify','typography.lineBreak':'balanced','bookStyle.colors.accent':'#1E4B8A','bookStyle.opener':'low','numbering.folio':'center','coverSpec.design':'le-type'},
  tuned:{},lacks:['첫 글자 장식','장면 전환 표시','시 행갈이 전용 조판'],structures:['headings','quote']},
 {id:'pa-col-ministry-workbook',version:'1.0.0',name:'사역 워크북',nameEn:'Ministry Workbook',genre:'education',status:'PARTIAL',description:'성경공부 교재와 소그룹 자료',trim:'kb-crown',
  from:['PA-TY-03','PA-LY-11'],set:{'page.margins.inner':20,'page.margins.outer':14,'page.margins.top':15,'page.margins.bottom':17,'bookStyle.bodyFont':'serif','bookStyle.headFont':'sans','bookStyle.size':10.5,'bookStyle.leading':1.7,'bookStyle.indent':0,'bookStyle.gap':4,'bookStyle.align':'justify','typography.lineBreak':'balanced',...colors({title:'#1E4B8F',accent:'#1E4B8F',body:'#222427'}),'typo.scripture':{frame:'rule'},'tableStyle':'modern-blue','coverSpec.design':'le-type'},
  tuned:{'typography.lineBreak':BALANCED,'bookStyle.size':'글줄이 긴 판형이라 9.2pt에서 키웠습니다','bookStyle.leading':'글자를 키운 만큼 1.74에서 줄였습니다','page.margins.bottom':'쪽 번호 자리를 위해 14mm에서 늘렸습니다'},lacks:['필기 공간','좌우로 나눈 질문과 답'],structures:['headings','scripture','list','table']}];
const STRUCTURES={headings:'장과 세 단계 제목',scripture:'성경 본문 블록',original:'히브리어·헬라어 본문',footnotes:'각주',table:'표',quote:'독립 인용문',list:'목록',bibliography:'참고문헌',figure:'그림',drx:'DeepReading 내보내기 파일'};
/* kind: as written in the exports of each app */
const RESEARCH=[
 {app:'BibleNote',kind:'study',label:'개인 연구',collection:'pa-col-scripture-study',status:'CANDIDATE'},{app:'BibleNote',kind:'worbs',label:'WORBS 연구',collection:'pa-col-biblical-scholar',status:'CANDIDATE',note:'WORBS 승인 연구 지침이 먼저입니다. 여기서는 조판만 고릅니다.'},
 {app:'BibleNote',kind:'jbc-package',label:'성경 주석 패키지',collection:null,status:'EXISTING',note:'앱의 성경 주석 시그니처 네 가지를 그대로 씁니다.'},
 {app:'DeepReading',kind:'drx',label:'독서 연구 자료',collection:'pa-col-deepreading-library',status:'EXISTING',note:'앱의 독서 시그니처 여섯 가지를 그대로 씁니다.'},{app:'DeepReading',kind:'markdown',label:'독서 글 (Markdown 원고)',collection:'pa-col-christian-classics',status:'CANDIDATE'}];
let made=null;
/* complete settings: the engine's neutral book + the values above, so a collection looks the same on every book */
function all(){if(made)return made;const S=P(),M=root.NBEdModel||require('./editorial-model.js');return made=freeze(LIST.map(c=>{const x={...c};if(c.set){const d=S.neutral(c.trim),base=S.capture(d).set;x.set=S.cleanSet({...base,...JSON.parse(JSON.stringify(c.set))});const N=(root.PADesignApply||require('./design-apply.js'));x.designs=c.from.map(id=>({id,version:'',kind:'',name:N.NAMES[id],hash:N.VERIFIED[id]}))}else x.designs=[];return x}))}
const get=id=>all().find(c=>c.id===id)||null;
const catalog=()=>({format:FORMAT,structures:STRUCTURES,collections:all().map(({id,version,name,nameEn,genre,status,description,trim,from,tuned,lacks,structures,via,note,set})=>({id,version,name,nameEn,genre,status,description,trim,from,lacks,structures,applicable:!!set,...(via?{via}:{}),...(note?{note}:{}),tuned:Object.keys(tuned)})),research:RESEARCH});
const api={FORMAT,STRUCTURES,RESEARCH:freeze(RESEARCH),all,get,usable:()=>all().filter(c=>c.set),catalog};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PASignatureCollections=api;
})(typeof globalThis!=='undefined'?globalThis:this);
