/* NB-UX-SIMPLIFICATION-01: interface inventory and levels (pure data, testable in Node).
   Every existing control is listed with its class and where it lives before/after. Nothing is removed:
   a control is either visible in basic mode, shown with 「고급 설정」, reachable from 「관리 도구」, or proxied from a menu. */
(function(root){
'use strict';
/* class: core 일반 핵심 · aux 일반 보조 · advanced 고급 편집 · admin 관리자 · duplicate 중복 · legacy Legacy · future 향후 확장 */
const F=(id,label,cls,before,after,level,sel)=>({id,label,cls,before,after,level,sel:sel||null});
const FEATURES=Object.freeze([
 F('home','홈 (목적 선택)','core','없음','상단 「홈」 · 시작 화면','basic','#uxHomeBtn'),
 F('design-flow','디자인 만들기 (제작물 → 템플릿)','core','없음 (왼쪽 라이브러리·편지카드 대화 상자로 분산)','홈 카드','basic',null),
 F('manuscript-flow','원고로 책 만들기 (기초 자동 페이지 나누기)','core','오른쪽 「글 자동 채우기」에만 있음','홈 카드 → 원고 입력 → 판형 → 페이지 구성','basic',null),
 F('quick-print','빠르게 인쇄하기 (내용 → 판형 → 디자인 → 미리보기 → 인쇄·PDF·PNG)','core','없음','통합 원고 미리보기 · 「출력」 메뉴 「빠른 인쇄」 (범위·수량·흑백)','basic',null),
 F('library','내 서재','core','상단','상단 「내 서재」 · 홈 카드','basic','#library'),
 F('save','저장','core','자동 저장 표시만','상단 「저장」 (자동 저장 유지)','basic','#uxSave'),
 F('preview','미리보기','core','없음 (인쇄 대화 상자로만)','상단 「미리보기」','basic','#uxPreview'),
 F('pdf','PDF 저장','core','상단','상단 「출력」 메뉴','basic','#commercialPrint'),
 F('print','바로 인쇄','core','상단','상단 「출력」 메뉴 · Ctrl+P','basic','#print'),
 F('binder-name','바인더 이름','core','상단','상단 (그대로)','basic','#binderName'),
 F('page-library','페이지 양식 (템플릿)','core','왼쪽','왼쪽 (그대로)','basic','#templates'),
 F('page-quantity','추가·복제 장수','aux','왼쪽','왼쪽 (그대로)','basic','#pageQuantity'),
 F('pages','내 바인더 페이지 목록','core','왼쪽','왼쪽 (그대로)','basic','#pages'),
 F('undo','실행 취소·다시 실행·복사·붙여넣기·복제','core','편집 막대','편집 막대 (그대로)','basic','#undoEdit'),
 F('zoom','확대·축소·맞춤','aux','편집 막대','편집 막대 (그대로)','basic','#fit'),
 F('shortcuts','단축키 안내','aux','편집 막대','편집 막대 (그대로)','basic','#shortcutHelp'),
 F('paper-size','판형·방향','core','오른쪽 용지 설정','오른쪽 「용지」 기본','basic','#size'),
 F('margin-preset','여백 3단계 (좁게·보통·넓게)','core','오른쪽 용지 설정','오른쪽 「용지」 기본','basic',null),
 F('paper-custom','너비·높이 직접 입력','advanced','오른쪽 용지 설정','고급 설정','advanced','#width'),
 F('margin-detail','세부 여백 (위·아래·왼쪽·오른쪽)','advanced','오른쪽 용지 설정','고급 설정','advanced','#mt'),
 F('gutter','제본 여백·양면 제본','advanced','오른쪽 용지 설정','고급 설정','advanced','#gutter'),
 F('page-title','페이지 제목','core','오른쪽 현재 페이지','기본','basic','#pageTitle'),
 F('page-number','페이지 번호 표시','aux','오른쪽 현재 페이지','기본','basic','#numbering'),
 F('page-accent','강조색','aux','오른쪽 현재 페이지','고급 설정 (색상은 분위기에서 기본 제공)','advanced','#accent'),
 F('page-spacing','줄 간격','advanced','오른쪽 현재 페이지','고급 설정','advanced','#spacing'),
 F('page-date','기준 날짜','advanced','오른쪽 현재 페이지','고급 설정','advanced','#date'),
 F('mood','분위기 · 내 스타일 (글꼴·색상 조합)','core','오른쪽','기본 「분위기」','basic','#moodDesign'),
 F('assets','디자인 자산 (디자인 라이브러리)','core','오른쪽','기본','basic','#assetLibrary'),
 F('decoration','꾸미기 · 장식 (Phase02 꾸미기 장식)','legacy','오른쪽','고급 설정 (꾸미기 장식과 함께)','advanced','#decorationDesign'),
 F('premium','프리미엄 · 인장 (Phase02 꾸미기 장식)','legacy','오른쪽','고급 설정','advanced','#premiumDesign'),
 F('page-design-adv','페이지 디자인 세부 (design-tools)','advanced','오른쪽','고급 설정','advanced','#pageDesignAdvanced'),
 F('letter-card','편지·카드 만들기','core','오른쪽 제작 도구','홈 「디자인 만들기」 + 오른쪽 제작 도구 (그대로)','basic','#letterCard'),
 F('batch','날짜·반복 페이지 만들기','advanced','오른쪽 제작 도구','고급 설정','advanced','#batch'),
 F('master','마스터 페이지 설정','advanced','오른쪽 제작 도구','고급 설정','advanced','#master'),
 F('preflight','인쇄 전 검사','advanced','오른쪽 제작 도구','고급 설정 + 「출력」 메뉴','advanced','#preflight'),
 F('print-options','전문 출력 설정 (인쇄 품질·가이드)','advanced','오른쪽 제작 도구','고급 설정','advanced','#printOptions'),
 F('add-blocks','영역 추가 (텍스트·줄·상자·체크·격자·도트·표·도형·이미지·링크)','core','오른쪽 영역 편집','기본 「기본 배치」','basic','.addBlocks'),
 F('block-settings','선택 영역 설정','core','오른쪽 영역 편집','기본 (선택했을 때)','basic','#blockSettings'),
 F('save-as-form','현재 디자인을 내 양식으로 저장','aux','오른쪽 영역 편집','기본 (그대로)','basic',null),
 F('fill','글 자동 채우기 (선택 영역·제목별 분배·원고 페이지 나누기)','core','오른쪽','기본 + 「원고로 책 만들기」','basic','#fill'),
 F('fill-typography','글자·문단 설정 (글줄 간격·자간·노트 줄 맞춤)','advanced','오른쪽 글 자동 채우기','고급 설정','advanced','.fill-typography'),
 F('smart-basic','다중 선택·자석·정렬·그룹·잠금·레이어','core','종이 위 막대','종이 위 막대 (기본)','basic','#smartBar'),
 F('smart-precise','정밀 배치·간격·스타일 복사·반복 배치·페이지 공통·가이드','advanced','종이 위 막대','종이 위 막대 (고급 설정)','advanced',null),
 F('commerce','상품 스튜디오 (판매용 패키지)','advanced','상단','「출력」 메뉴 (고급 설정)','advanced','#commerce'),
 F('jdal-import','JDAL 패키지 가져오기','admin','디자인 라이브러리 도구','관리 도구','admin',null),
 F('cloud','클라우드 디자인 설정·동기화','admin','디자인 라이브러리 도구','관리 도구 (공급 권한은 서버 정책)','admin',null),
 F('legacy-archive','꾸미기 장식 보이기','legacy','각 디자인 대화 상자','관리 도구','admin',null),
 F('backup','현재 바인더 파일 백업','admin','상단','관리 도구 · 내 서재','admin','#backup'),
 F('restore','바인더 파일 불러오기','admin','상단','관리 도구','admin','#restore'),
 F('platform-backup','플랫폼 전체 백업·복원','admin','내 서재','내 서재 (그대로) · 관리 도구','admin',null),
 F('reset-binder','현재 바인더 초기화 (새 바인더 버튼)','duplicate','상단','관리 도구 (새 제작물은 홈·내 서재의 보존형 「새 바인더」 사용)','admin','#newBinder'),
 F('system-info','시스템 정보','admin','없음','관리 도구','admin',null),
 F('my-images','내 이미지 등록·내 디자인 내보내기','aux','디자인 라이브러리 도구','디자인 라이브러리 (그대로)','basic',null),
 F('obsidian','Obsidian 저장 (원고·제작 기록)','aux','없음','전문 편집 「출력」 · 「출력」 메뉴','basic',null),
 F('collect-book','자료 모아 책 만들기','future','없음','노출하지 않음 (NB-KNOWLEDGE-STUDIO-01)','hidden',null),
 F('pro-layout','전문 자동 조판','core','없음','통합 원고 미리보기 → 전문 편집 · 내 서재','basic',null),
 F('pro-templates','전문 조판 템플릿','aux','없음','전문 편집 내 구조 템플릿','basic',null),
 F('my-templates','개인 템플릿 (저장·복제·수정·삭제·즐겨찾기·백업)','aux','없음 (「내 양식」은 페이지 단위로 별도 유지)','내 서재 「내 템플릿」 · 디자인 만들기 단계','basic',null),
 F('design-library','디자인 가져오기 · 나의 디자인 라이브러리','aux','없음','내 서재 「나의 디자인 라이브러리」','basic',null),
 F('publishing-signature','출판 시그니처 (저장·조합·적용·버전·내보내기)','aux','없음','내 서재 「출판 시그니처」 · 원고로 책 만들기 · 「문서 설정」의 「출판 시그니처」','basic',null),
 F('body-type','본문 조판','aux','없음','전문 편집 「문서 설정」의 「본문 조판」','basic',null),
 F('design-apply','내 디자인 적용','aux','없음','전문 편집 「문서 설정」의 「내 디자인」','basic',null),
 F('book-cover','책 표지 제작','future','없음','노출하지 않음 (NB-BOOK-PRODUCTION-01)','hidden',null),
 F('pod','POD 출판','future','없음','노출하지 않음 (NB-POD-PUBLISHING-01)','hidden',null),
]);
/* purpose cards on the home screen: only available ones are rendered */
const PURPOSES=Object.freeze([
 {id:'design',title:'디자인 만들기',desc:'노트·플래너·편지지·카드·봉투·엽서',available:true},
 {id:'manuscript',title:'원고로 책 만들기',desc:'자동 조판·전문 편집·인쇄·PDF',available:true},
 {id:'free',title:'자유 편집',desc:'빈 페이지에서 자유롭게 · 지금 작업 이어서',available:true},
 {id:'library',title:'내 서재',desc:'바인더·전문 조판 문서·내 템플릿',available:true},
 {id:'collect',title:'자료 모아 책 만들기',desc:'',available:false},
]);
/* 디자인 만들기: products that exist today (브로셔 등 미구현 제작물은 넣지 않음) */
const PRODUCTS=Object.freeze([
 {id:'note',title:'노트',desc:'코넬·줄·모눈·성경 연구·설교 준비 등',kind:'page',group:'note'},
 {id:'planner',title:'플래너 바인더',desc:'위클리·먼슬리·데일리·캘린더',kind:'page',group:'plan'},
 {id:'letter',title:'편지지',desc:'A5·B5',kind:'layout',group:'letter'},
 {id:'card',title:'카드',desc:'반 접는 카드·4면 카드·한 장 카드',kind:'layout',group:'card'},
 {id:'envelope',title:'봉투',desc:'C6 봉투 앞면',kind:'layout',ids:['envelope-c6']},
 {id:'postcard',title:'엽서',desc:'엽서 앞·뒤',kind:'layout',ids:['postcard']},
]);
const LEVELS=Object.freeze(['basic','advanced','admin','hidden']);
const visibleIn=(f,mode)=>mode==='advanced'?f.level==='basic'||f.level==='advanced':f.level==='basic';
const counts=()=>FEATURES.reduce((m,f)=>(m[f.level]=(m[f.level]||0)+1,m),{});
function matrixCSV(){const esc=v=>/[",\n]/.test(String(v??''))?'"'+String(v??'').replace(/"/g,'""')+'"':String(v??'');const rows=[['feature_id','기능','분류','변경 전 위치','변경 후 위치','표시 단계','보존','선택자']];for(const f of FEATURES)rows.push([f.id,f.label,f.cls,f.before,f.after,f.level,f.cls==='future'?'해당 없음(미구현·미노출)':'보존',f.sel||'']);return rows.map(r=>r.map(esc).join(',')).join('\n')+'\n'}
const api={FEATURES,PURPOSES,PRODUCTS,LEVELS,visibleIn,counts,matrixCSV};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBUXModel=api;
})(typeof globalThis!=='undefined'?globalThis:this);
