/* PA-POD-PREFLIGHT-AND-COMPLIANCE-01 STEP 01 — 출판 플랫폼 제작 규격 등록부.
   Every value here was read from the platform's own page on the date in `checked`. A value that could not be found in an
   official source is not filled in: it is listed in `open` with status HOLD and the preflight reports it as HOLD.
   Specs belong to one platform only. Nothing is shared or inherited between platforms (B5 and 46판 really differ).
   26.1 mm (the 2026-12-24 rejection) is a regression test value and is not present in this file. */
(function(root){
'use strict';
const CHECKED='2026-12-24';
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);Object.values(o).forEach(freeze)}return o};
const NOTION='https://accidental-thought-b51.notion.site/';
const S=(title,url,note)=>({title,url,checked:CHECKED,note:note||''});
const SPECS={
 kyobo:{
  id:'kyobo',name:'교보문고 바로출판 POD',version:'kyobo/2026-12-24',status:'VERIFIED',checked:CHECKED,
  sources:{
   studio:S('바로출판 제작 스튜디오 (표지·내지 규격 계산)','https://kyobobookpod.github.io/baro-publishing-guide/','판형·용지·책등·표지 크기·날개·양장·바코드 영역'),
   checklist:S('바로출판 POD 등록 전 체크리스트','https://accidental-thought-b51.notion.site/2a77fd9fbff4809fbd8edbee5268eb89','2026.11.19 갱신본'),
   spine:S('책등 두께 확인 (파트너 시스템 「가격책정 미리보기」)',NOTION+'2a77fd9fbff481fba2f3c0cd17527418'),
   coverSize:S('표지 크기 확인',NOTION+'2a77fd9fbff481ca9e1cec3d4c4c3db1'),
   logo:S('퍼플 로고 규정 안내','https://store.kyobobook.co.kr/pod/notice/1000183','2023.11.10 공지. 모양 변형 금지, 크기·색상 자유, 책등 10mm 이하 생략 가능'),
   colophon:S('판권 페이지 안내',NOTION+'2-2a77fd9fbff481fb8052e1f589905de7'),
   colophonNotice:S('판권 표기 공지','https://store.kyobobook.co.kr/pod/notice/1006529'),
   margin:S('원고 최소여백 체크',NOTION+'2a77fd9fbff481a7ae2adadf366447c8','상하좌우 30mm 추천, 최소 20mm'),
   bleed:S('원고 PDF 도련 3mm 여분 작업',NOTION+'PDF-3mm-2a77fd9fbff48182b3b3e39703a8d834','재단 오차 1~2mm 안내 포함'),
   font:S('폰트 오류 체크',NOTION+'2a77fd9fbff48132b643f9476815b9a2'),
   barcode:S('ISBN 바코드·물류 스티커 영역',NOTION+'ISBN-2a77fd9fbff481989a73c98d99bc6c44'),
   folio:S('원고 페이지 번호 체크',NOTION+'2a77fd9fbff4810a8db4d2618e612342')},
  formats:[
   {id:'kb-a4',name:'A4 국배판',w:210,h:297,bindings:['perfect']},
   {id:'kb-b5',name:'B5 46배판',w:188,h:254,bindings:['perfect','flap','hard']},
   {id:'kb-crown',name:'크라운판',w:176,h:248,bindings:['perfect','flap','hard']},
   {id:'kb-sinkuk',name:'신국판',w:152,h:225,bindings:['perfect','flap','hard']},
   {id:'kb-square',name:'정사각판',w:210,h:210,bindings:['perfect','hard']},
   {id:'kb-sinkuk-v',name:'변형 신국판',w:152,h:210,bindings:['perfect','flap','hard']},
   {id:'kb-kuk',name:'A5 국판',w:148,h:210,bindings:['perfect','flap','hard']},
   {id:'kb-landscape',name:'가로판',w:254,h:188,bindings:['perfect','hard']},
   {id:'kb-46',name:'B6 46판',w:128,h:188,bindings:['perfect','flap','hard']},
   {id:'kb-kukban',name:'A6 국반판',w:105,h:148,bindings:['perfect','flap','hard'],flap:60}],
  bindings:{perfect:{name:'무선 제본'},flap:{name:'날개 제본',flap:100},hard:{name:'양장 제본'}},
  /* mm per sheet (2 pages) — the studio's own coefficients */
  papers:[
   {id:'ivory80',name:'미색모조 80g',perSheet:.09,color:'any'},{id:'white80',name:'백색모조 80g',perSheet:.09,color:'any'},
   {id:'ivory100',name:'미색모조 100g',perSheet:.114,color:'any'},{id:'white100',name:'백색모조 100g',perSheet:.114,color:'any'},
   {id:'white150',name:'백색모조 150g (컬러 전용)',perSheet:.167,color:'color'},{id:'snow100',name:'스노우 100g',perSheet:.096,color:'any'},
   {id:'elight80',name:'이라이트 80g',perSheet:.125,color:'any',unavailable:'2027년 초까지 공급 중단으로 선택할 수 없습니다.'}],
  spine:{kind:'per-sheet',add:.78,hardAdd:6,hardMin:11,round:.1,text:'종이 두께 × 쪽수 ÷ 2 + 0.78mm (면지 0.28 + 표지 0.5). 양장은 +6mm, 최소 11mm. 마지막에 한 번만 0.1mm 단위로 반올림',
   how:'교보 파트너 시스템 → POD 등록 → 「가격책정 미리보기」의 예상 책등 두께',source:'studio'},
  cover:{bleed:3,tolerance:.5,hard:{panelW:-3,panelH:7,hinge:10,wrap:25},flapBleed:[2,3],source:'coverSize'},
  /* No official number exists for cover text. holdMm = official trimming error (1–2 mm); adviseMm is this app's own advice. */
  safe:{holdMm:2,holdBasis:'공식 안내의 재단 오차 1~2mm',adviseMm:5,adviseOfficial:false,adviseBasis:'공식 수치가 없어 앱이 제안하는 값',flapText:5,source:'bleed',textSource:'studio'},
  logo:{required:true,individualName:'퍼플 로고',spineOmitMm:10,minWidthMm:0,
   /* placement of the logo in the official template (inches → mm); used as the evidence for a safe logo position */
   front:{minX:7.1,minY:6.1,ratioX:.08,ratioY:.055,hRatio:.075,hMin:9.1,hMax:13.2},spine:{minY:3.6,ratioY:.055,wRatio:.64,wMin:4.6,wMax:8.6},source:'logo',positionSource:'studio'},
  barcode:{w:55,h:35,inset:8,text:'뒤표지 오른쪽 아래 55×35mm 이상을 비워 둡니다 (물류 스티커 45×25mm)',source:'barcode'},
  body:{bleed:3,bleedRequired:true,min:1,max:1000,warnBelow:[[30,'30쪽 미만은 종이 빠짐 위험이 있어 요청사항에 확인 문구를 적어야 합니다.'],[50,'50쪽 미만은 납본 대상에서 제외됩니다. 요청사항에 확인 문구를 적어야 합니다.']],marginMin:20,marginAdvise:30,marginInner:26,tolerance:.5,source:'studio',marginSource:'margin'},
  pdf:{maxMB:null,embedFonts:true,noType1:true,noAnnotations:true,imageDpi:300,imageDpiRequired:false,coverPages:1,source:'checklist',fontSource:'font'},
  colophon:{required:true,source:'colophon',
   individual:{publisher:'퍼플',registration:'제300-2012-167호 (2012년 09월 07일)',address:'서울시 종로구 종로1',phone:'1544-1900',homepage:'www.kyobobook.co.kr',notice:'본 책 내용의 전부 또는 일부를 재사용하려면 반드시 저작권자의 동의를 받으셔야 합니다.'}},
  template:{formats:['pptx'],text:'제작 스튜디오에서 내려받는 표지 PPTX 템플릿',url:'https://kyobobookpod.github.io/baro-publishing-guide/',spineExact:true},
  open:[
   {item:'표지 글자의 재단 안전거리 수치',status:'HOLD',text:'공식 안내에는 「재단선에서 떨어뜨려 주세요」만 있고 숫자가 없습니다. 재단 오차 2mm 안쪽은 HOLD, 5mm 안쪽은 확인 권고로만 알립니다.'},
   {item:'PDF 용량 한도',status:'HOLD',text:'공식 문서에서 용량 한도를 찾지 못했습니다.'},
   {item:'PDF 버전·색상 프로파일(PDF/X 등)',status:'HOLD',text:'공식 문서에서 요구 규격을 찾지 못했습니다.'}]},
 bookk:{
  id:'bookk',name:'부크크',version:'bookk/2026-12-24',status:'VERIFIED',checked:CHECKED,
  sources:{
   check:S('부크크 표지·내지 규격 체크','https://bookk.co.kr/auto-size-preview.html','재단 여분 3mm, 표지 안쪽 5mm, 내지 여백 7/12mm 권장'),
   make:S('부크크 책만들기 계산기 (두께·용지·쪽수)','https://bookk.co.kr/author/make/paperBook','쪽수별 두께 실측: 50→4.35, 300→18.1, 399→23.545, 400→19.6, 978→45.61mm'),
   size:S('FAQ 판형, 날개 지원유무','https://bookk.co.kr/community/faq?family=book','2026.11.2 수정본'),
   coverFaq:S('FAQ 내가 만드는 표지, 어떻게 만드는게 좋을까?','https://bookk.co.kr/community/faq?family=book','표지 크기 공식, 300dpi 이상'),
   bleedFaq:S('FAQ 풀빼다(재단 여백) 작업 안내','https://bookk.co.kr/community/faq?family=book','중요한 내용은 끝선에서 10~15mm 안쪽'),
   colophonFaq:S('FAQ 판권지 다운로드','https://bookk.co.kr/community/faq?family=book','ISBN 도서는 판권지 필수, 2쪽 또는 마지막 쪽'),
   logoFaq:S('FAQ 부크크 로고파일 다운로드','https://bookk.co.kr/community/faq?family=book','가로 2cm 이상, 같은 비율, 색상 자유'),
   folioFaq:S('FAQ 페이지 번호 배정하기 · 반려 후 재등록','https://bookk.co.kr/community/faq?family=book','홀수 오른쪽, 짝수 왼쪽')},
  formats:[
   {id:'bk-46',name:'46판',w:127,h:188,bindings:['perfect','flap']},{id:'bk-a5',name:'A5',w:148,h:210,bindings:['perfect','flap']},
   {id:'bk-b5',name:'B5',w:182,h:257,bindings:['perfect','flap']},{id:'bk-a4',name:'A4',w:210,h:297,bindings:['perfect']}],
  bindings:{perfect:{name:'무선 제본'},flap:{name:'무선 제본 · 날개',flap:100}},
  /* the paper is not a choice: the official calculator sets it from the page count and the print colour */
  papers:[{id:'auto',name:'쪽수에 따라 자동 (399쪽까지 100g, 400쪽부터 80g · 흑백 미색모조, 컬러 백색모조)',color:'any'}],
  spine:{kind:'per-page-steps',base:1.6,steps:[{upTo:399,perPage:.055,paper:'100g'},{upTo:978,perPage:.045,paper:'80g'}],round:.001,text:'1.6mm + 쪽수 × 0.055 (399쪽까지, 100g) 또는 × 0.045 (400쪽부터, 80g). 공식 계산기 결과와 일치',
   how:'부크크 → 책만들기 → 종이책 → 쪽수 입력 후 「두께」',source:'make'},
  cover:{bleed:3,tolerance:1,source:'coverFaq'},
  safe:{holdMm:0,holdBasis:'재단선 밖은 잘립니다',adviseMm:5,adviseOfficial:true,adviseBasis:'공식 규격 체크의 권장 안쪽 여백',flapText:5,source:'check',textSource:'check'},
  logo:{required:false,individualName:'부크크 로고',spineOmitMm:null,minWidthMm:20,front:{minX:5,minY:5,ratioX:0,ratioY:0,hRatio:.05,hMin:8,hMax:12},spine:{minY:5,ratioY:0,wRatio:.6,wMin:4,wMax:8},source:'logoFaq',positionSource:'check'},
  barcode:null,
  body:{bleed:3,bleedRequired:false,min:50,max:978,warnBelow:[],marginMin:7,marginMinRequired:false,marginAdvise:10,marginInner:12,tolerance:1,source:'make',marginSource:'check'},
  pdf:{maxMB:100,embedFonts:true,noType1:false,noAnnotations:false,imageDpi:300,imageDpiRequired:true,coverPages:1,source:'make',fontSource:null},
  colophon:{required:'isbn',source:'colophonFaq',individual:null},
  template:{formats:['svg'],text:'책만들기 → 직접 올리기에서 내려받는 표지 SVG 템플릿',url:'https://bookk.co.kr/author/make/paperBook',spineExact:false},
  open:[
   {item:'공식 판권지 파일의 고정 문구',status:'HOLD',text:'판권지 파일은 내려받기 전용이라 본문 문구를 대조하지 못했습니다. ISBN 도서는 공식 판권지와 대조했다는 확인이 있어야 통과합니다.'},
   {item:'바코드 위치와 크기',status:'HOLD',text:'공식 문서에서 바코드 확보 영역의 숫자를 찾지 못했습니다.'},
   {item:'978쪽 도서의 제작 가능 여부',status:'HOLD',text:'계산기는 978쪽까지 입력되지만 「978페이지 이상은 제작 불가능」이라는 문구도 있습니다.'},
   {item:'PDF 글꼴 포함 요구',status:'HOLD',text:'공식 문서에 글꼴 포함 규정이 없습니다. 인쇄 사고를 막기 위해 같은 검사를 적용합니다.'}]}};
freeze(SPECS);
const get=id=>Object.hasOwn(SPECS,String(id))?SPECS[id]:null;
const format=(p,id)=>{const s=get(p);return s&&s.formats.find(f=>f.id===id)||null};
/* a trim size belongs to a platform only when it equals one of that platform's own formats */
const matchFormat=(p,w,h)=>{const s=get(p);return s&&s.formats.find(f=>Math.abs(f.w-w)<.05&&Math.abs(f.h-h)<.05)||null};
const paper=(p,id)=>{const s=get(p);return s&&s.papers.find(x=>x.id===id)||null};
const list=()=>Object.values(SPECS);
function evidence(p){const s=get(p);return s?Object.entries(s.sources).map(([id,x])=>({id,...x,status:'VERIFIED'})):[]}
/* complete, readable snapshot for POD-SPECIFICATION.json and the evidence list */
const snapshot=p=>{const s=get(p);return s?JSON.parse(JSON.stringify(s)):null};
const api={CHECKED,SPECS,get,format,matchFormat,paper,list,evidence,snapshot};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBPodSpecs=api;
})(typeof globalThis!=='undefined'?globalThis:this);
