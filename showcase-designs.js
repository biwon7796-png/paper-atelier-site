/* JUDE-STUDIO-PUBLISHING-WORKFLOW-FINAL-01: the twelve books of the design exhibition (JS-SHOWCASE V3) as publishing signatures.
   The exhibition stays the captain's own file; here are only the names and the values a book needs.
   set: typeset and checked as a real PDF → 「이 디자인으로 책 만들기」. Without set it stays 연구·시연 and why says what the engine cannot draw.
   mark: format | fonts | colours as written in the exhibition; Master Studio offers a design only while the file still says the same.
   tuned: the exhibition is drawn for the screen, so sizes and margins in mm/pt are decided here. tools/build-showcase.cjs hands the list to Master Studio. */
(function(root){
'use strict';
const need=(g,f)=>root[g]||(typeof require==='function'?require(f):null);
const FORMAT='pa-showcase-designs/1';
const colors=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>['bookStyle.colors.'+k,v]));
const area=c=>({font:'sans',size:12,leading:1.5,color:c,line:'under'});
const PRINT={'bookStyle.size':'전시관은 화면용 크기라 인쇄 크기로 정했습니다','page.margins.inner':'제본과 인쇄소 최소 여백에 맞췄습니다','typography.lineBreak':'벌어지는 줄에서만 낱말 안에서 나눕니다 (Phase E 기준)'};
const CLASSIC={'page.margins.inner':20,'page.margins.outer':18,'page.margins.top':18,'page.margins.bottom':22};
const LIST=[
 {n:1,name:'말씀의 숲 Study Bible',mark:'46배판 (188×254mm)|Noto Serif KR · Inter|#FAF9F5,#1F2226,#1D4E89,#B84A27',why:'바깥쪽 관주 레일과 하단 2단 연구를 아직 조판할 수 없습니다.'},
 {n:2,name:'히브리어 본문 연구집',genre:'bible',description:'히브리어 원문, 형태론 표, 어휘 해설을 큰 판형에 담는 원어 연구서',mark:'46배판 (188×254mm)|Frank Ruhl Libre · Noto Serif KR|#FAF9F5,#1A222E,#1A2E4C,#B84A27',trim:'kb-b5',
  set:{'bookStyle.bodyFont':'serif','bookStyle.headFont':'sans','bookStyle.size':10,'bookStyle.leading':1.72,'bookStyle.indent':0,'bookStyle.gap':5,'bookStyle.align':'justify','typography.lineBreak':'balanced',...colors({title:'#1A2E4C',sub:'#1A2E4C',accent:'#1A2E4C',orn:'#B84A27',body:'#1A222E',rule:'#CFCBC2'}),'typo.h1':area('#1a2e4c'),'typo.h2':{font:'sans',size:10.5,leading:1.5,color:'#b84a27'},'typo.heb':{color:'#1a222e'},'typo.scripture':{frame:'none'},'tableStyle':'academic-classic','coverSpec.design':'tc-navy','coverSpec.override':{bg:'#1D3E6E',accent:'#93C5FD'}},
  lacks:['절 관계 상자','Frank Ruhl Libre 글꼴 (앱의 히브리어 명조로 조판합니다)','제목 줄 오른쪽 표시']},
 {n:3,name:'헬라어 본문 연구집',mark:'46배판 (188×254mm)|Gentium Plus · Noto Serif KR|#FAF9F5,#1F2226,#1F4E9A,#7A283B',why:'낱말 아래에 음역과 뜻을 다는 행간 번역을 아직 조판할 수 없습니다.'},
 {n:4,name:'정경적·구속사적 성경 주석',mark:'신국판 (152×225mm)|Noto Serif KR · Inter|#FAF8F4,#1F2226,#1F4D3A,#6E2336',why:'바깥쪽 배경 레일을 아직 조판할 수 없습니다.'},
 {n:5,name:'성경 아틀라스',mark:'46배판 (188×254mm)|Noto Sans KR · Noto Serif KR|#F8F5EE,#242728,#1E5266,#9E4A2E',why:'지도 중심 배치는 성경 아틀라스 전용 시그니처로만 만듭니다. 지도의 지리 검증도 따로 필요합니다.'},
 {n:6,name:'성경개관 시리즈',mark:'46배판 (188×254mm)|Noto Sans KR · Noto Serif KR|#FAF9F6,#1F2226,#2B3A55,#B45309',why:'구조도와 연대표를 나란히 놓는 쪽 구성을 아직 조판할 수 없습니다.'},
 {n:7,name:'52주 속회공과',genre:'education',description:'주차별 도입, 쉬운 해설, 나눔 질문, 마무리 기도로 이어지는 소그룹 교재',mark:'ISO B5 (176×250mm)|Noto Sans KR · Noto Serif KR|#FAF9F5,#222428,#1A4D43,#8A5A3B',trim:'iso-b5',
  set:{'page.margins.inner':22,'page.margins.outer':17,'page.margins.top':19,'page.margins.bottom':21,'bookStyle.bodyFont':'serif','bookStyle.headFont':'sans','bookStyle.size':10.5,'bookStyle.leading':1.72,'bookStyle.indent':0,'bookStyle.gap':5,'bookStyle.align':'justify','typography.lineBreak':'balanced',...colors({title:'#222428',sub:'#1A4D43',accent:'#1A4D43',orn:'#1A4D43',body:'#222428',rule:'#1A4D43'}),'typo.title':{font:'serif'},'typo.h1':area('#1a4d43'),'typo.h2':{font:'sans',size:10.5,leading:1.5,color:'#8a5a3b'},'typo.scripture':{frame:'rule'},'typo.quote':{frame:'rule'},'tableStyle':'academic-classic','coverSpec.design':'tc-navy','coverSpec.override':{bg:'#1A4D43',accent:'#B7D9D0'}},
  lacks:['필기 줄','제목 줄 오른쪽의 시간 표시']},
 {n:8,name:'장년부 성경 교육 교재',mark:'46배판 (188×254mm)|Noto Sans KR · Noto Serif KR|#FFFFFF,#1F2328,#164E63,#475569',why:'여백 키워드와 6mm 필기 줄을 아직 조판할 수 없습니다.'},
 {n:9,name:'기독교 고전 읽기',genre:'classic',description:'가운데 놓인 장 제목과 들여 쓴 인용문이 중심인 고전 단행본',mark:'신국판 (152×225mm)|Cormorant Garamond · Noto Serif KR|#FAF7F0,#222428,#6E2336,#5A5248',trim:'kb-sinkuk',
  set:{...CLASSIC,'bookStyle.bodyFont':'serif','bookStyle.headFont':'serif','bookStyle.size':9.6,'bookStyle.leading':1.78,'bookStyle.indent':1,'bookStyle.gap':3,'bookStyle.align':'justify','typography.lineBreak':'balanced','bookStyle.opener':'low','numbering.folio':'center',...colors({title:'#222428',sub:'#6E2336',accent:'#6E2336',orn:'#6E2336',body:'#222428',rule:'#CFC6B8'}),'typo.title':{align:'center'},'typo.h1':area('#6e2336'),'typo.quote':{frame:'none',inset:6,color:'#5a5248'},'typo.scripture':{frame:'none',inset:6},'coverSpec.design':'tc-navy','coverSpec.override':{bg:'#3E2A35',accent:'#D6BCC8'}},
  lacks:['첫 글자 장식','— § — 장식','로마 숫자 장 번호 (원고에 적은 번호를 씁니다)']},
 {n:10,name:'목회자 독서 연구집',mark:'46배판 (188×254mm)|Noto Serif KR · Inter|#FAF9F5,#222428,#1E3A5F,#1B6B52',why:'인용문과 사유를 55:45로 나누는 두 칸 쪽을 아직 조판할 수 없습니다.'},
 {n:11,name:'설교집과 신앙 에세이',genre:'literary',description:'깊은 위 여백과 넉넉한 줄 간격으로 읽는 설교집, 산문 단행본',mark:'신국판 (152×225mm)|Noto Serif KR|#FAF8F4,#222428,#5A4236,#C5BEB2',trim:'kb-sinkuk',
  set:{...CLASSIC,'bookStyle.bodyFont':'serif','bookStyle.headFont':'serif','bookStyle.size':10,'bookStyle.leading':1.85,'bookStyle.indent':1,'bookStyle.gap':3,'bookStyle.align':'justify','typography.lineBreak':'balanced','bookStyle.opener':'low','numbering.folio':'center',...colors({title:'#222428',sub:'#5A4236',accent:'#5A4236',orn:'#5A4236',body:'#222428',rule:'#C5BEB2'}),'typo.quote':{frame:'none',align:'center',color:'#5a4236'},'typo.scripture':{frame:'none',inset:6},'coverSpec.design':'tc-navy','coverSpec.override':{bg:'#222428',accent:'#C5BEB2'}},
  lacks:['첫 글자 장식','왼쪽 면의 머리 인용구','· · · 맺음 장식']},
 {n:12,name:'A5 말씀 묵상·연구 시트',mark:'A5 (148×210mm · 20공 바인더)|Noto Sans KR · Noto Serif KR|#FAF9F5,#222428,#4A5D4E,#8A7E6E',why:'원고 조판에는 5mm 도트 필기 공간이 없습니다. 이런 낱장은 Paper Atelier의 노트와 HTML 서식 가져오기로 만드세요.'}];
let made=null;const freeze=o=>{for(const v of Object.values(o))if(v&&typeof v==='object')freeze(v);return Object.freeze(o)},copy=v=>JSON.parse(JSON.stringify(v));
/* complete settings, as the collections: the look does not depend on the book it is put on */
function all(){if(made)return made;const S=need('PAPubSignature','./publishing-signature.js');return made=freeze(LIST.map(({n,set,...c})=>({id:'pa-show-'+String(n).padStart(2,'0'),pub:'PUB-'+String(n).padStart(2,'0'),version:'1.0.0',showcase:true,status:set?'PARTIAL':'STUDY',lacks:[],tuned:set?PRINT:{},designs:[],nameEn:'',...c,set:set?S.cleanSet({...S.capture(S.neutral(c.trim)).set,...copy(set)}):null})))}
const get=id=>all().find(c=>c.id===id||c.pub===id)||null;
const api={FORMAT,all,get,usable:()=>all().filter(c=>c.set)};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PAShowcaseDesigns=api;
})(typeof globalThis!=='undefined'?globalThis:this);
