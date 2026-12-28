/* Paper Atelier commands for shortcuts.js. Each one presses the existing button or calls the existing screen, so printing,
   checks and saving are the same as by mouse. Key settings go inside the existing nb-ux preferences (no new storage key).
   Editing keys on the canvas (undo, copy, delete, arrows, grouping) stay in keyboard.js and smart-editor.js. */
(function(){
'use strict';
const id=x=>document.getElementById(x),UX=window.NBUX;if(!UX||typeof createShortcuts!=='function')return;
const home=()=>{const h=id('uxHome');return !!h&&!h.hidden},preview=()=>!!id('uxPreviewView'),book=()=>{const e=id('eduRoot');return !!e&&!e.hidden},editor=()=>!NBKeyScope.covered();
const press=x=>()=>{const b=id(x);if(b&&!b.disabled)b.click()};
/* fields that apply on change (names, sizes) are committed before the screen is left or saved */
function settle(){const a=document.activeElement;if(a&&a.matches?.('input:not([type=file]),textarea,select'))a.dispatchEvent(new Event('change',{bubbles:true}));document.querySelector('.qte .primary')?.click()}
function goHome(){settle();if(preview())UX.closePreview();if(book()){window.NBEdUI.close();return}UX.goHome()}
function saveNow(){if(book()){window.NBEdUI.flush();toast('이 기기에 저장했습니다.');return}settle();if(save())toast('현재 바인더 저장됨');else storageWarning()}
const card=k=>home()?document.querySelector('#uxHome .purpose-'+k):null;
const commands=[
 {commandId:'common.palette',label:'명령 팔레트',description:'기능 이름으로 찾아 실행',shortcut:'Ctrl+/',scope:'common',context:'모든 화면',handler:()=>keys.openPalette(),showKeyHint:false,editableContext:true,palette:false},
 {commandId:'common.save',label:'지금 저장',description:'작업 중인 내용을 이 기기에 바로 저장',shortcut:'Ctrl+S',scope:'common',context:'모든 화면',handler:saveNow,targetElement:()=>id('uxSave'),showKeyHint:true,editableContext:true,keywords:['즉시 저장','보관']},
 {commandId:'common.print',label:'바로 인쇄',description:'연결된 프린터로 현재 바인더 인쇄',shortcut:'Ctrl+P',scope:'common',context:'편집 화면, 미리보기',enabled:()=>editor()||preview(),handler:()=>{settle();press('print')()},showKeyHint:false,editableContext:true,keywords:['프린트','출력']},
 {commandId:'common.home',label:'홈',description:'홈 화면으로',shortcut:'Alt+H',scope:'common',context:'홈 밖',enabled:()=>!home()||book()||preview(),handler:goHome,targetElement:()=>document.querySelector('header.top .brand'),showKeyHint:true,editableContext:true,keywords:['처음']},
 {commandId:'common.studio',label:'Jude Studio 홈',description:'세 앱을 여는 첫 화면으로',shortcut:'',scope:'common',context:'모든 화면',handler:()=>{settle();UX.goStudio()},showKeyHint:false,keywords:['통합 홈','다른 앱','DeepReading','BibleNote']},
 {commandId:'common.new',label:'디자인 만들기',description:'템플릿을 골라 새 디자인 시작',shortcut:'Alt+N',scope:'common',context:'홈, 편집 화면',enabled:()=>!book()&&!preview(),handler:()=>UX.openDesignFlow(),targetElement:()=>card('design'),showKeyHint:true,editableContext:false,keywords:['새 작업','템플릿 선택','편지','카드']},
 {commandId:'common.help',label:'단축키 도움말',description:'전체 단축키 보기와 바꾸기',shortcut:'?',scope:'common',context:'입력 중이 아닐 때',handler:()=>id('shortcutHelp').onclick(),targetElement:()=>id('shortcutHelp'),showKeyHint:true,editableContext:false,fixed:true,keywords:['키보드','설정']},
 {commandId:'common.close',label:'맨 위 창 닫기',description:'',shortcut:'Esc',scope:'common',context:'창이 열렸을 때',handler(){},native:true,palette:false},
 {commandId:'paperatelier.manuscript',label:'원고로 책 만들기',description:'원고를 붙여 넣어 자동으로 조판',shortcut:'Alt+M',scope:'app',context:'홈, 편집 화면',enabled:()=>!book()&&!preview(),handler:()=>UX.openManuscriptFlow(),targetElement:()=>card('manuscript'),showKeyHint:true,editableContext:false,keywords:['자동 조판','원고 편집','책']},
 {commandId:'paperatelier.library',label:'내 서재',description:'보존한 바인더 열기와 백업',shortcut:'Alt+L',scope:'app',context:'홈, 편집 화면',enabled:()=>!book()&&!preview(),handler:()=>{UX.hideHome();libraryView()},targetElement:()=>card('library')||id('library'),showKeyHint:true,editableContext:false,keywords:['바인더','백업','복원']},
 {commandId:'paperatelier.continue',label:'이어서 작업하기',description:'작업하던 바인더로 돌아가기',shortcut:'',scope:'app',context:'홈',enabled:()=>home()&&!book(),handler:()=>UX.hideHome(),showKeyHint:false,keywords:['편집 화면']},
 {commandId:'paperatelier.preview',label:'미리보기',description:'인쇄와 같은 모양으로 보기',shortcut:'Alt+V',scope:'app',context:'편집 화면',enabled:editor,handler:()=>{settle();UX.openPreview()},targetElement:()=>id('uxPreview'),showKeyHint:true,editableContext:true,keywords:['인쇄 미리보기']},
 {commandId:'paperatelier.pdf',label:'PDF 저장',description:'인쇄소와 보관용 PDF 출력 창 열기',shortcut:'Alt+P',scope:'app',context:'편집 화면, 미리보기, 전문 조판',enabled:()=>editor()||preview()||book()&&!!window.NBEdUI.state,handler:()=>{settle();press(book()?'eduOutput':'commercialPrint')()},targetElement:()=>book()?id('eduOutput'):id('uxOutput'),showKeyHint:true,editableContext:true,keywords:['내보내기','출력']},
 {commandId:'paperatelier.image',label:'이미지 상자 넣기',description:'현재 페이지에 이미지 상자 추가',shortcut:'Alt+I',scope:'app',context:'편집 화면',enabled:editor,handler:()=>document.querySelector('[data-add=image]').click(),targetElement:()=>document.querySelector('[data-add=image]'),showKeyHint:true,editableContext:false,keywords:['사진','그림','삽입']},
 {commandId:'paperatelier.preflight',label:'인쇄 전 검사',description:'넘침, 해상도, 여백 확인',shortcut:'',scope:'app',context:'편집 화면',enabled:editor,handler:press('preflight'),showKeyHint:false,keywords:['출판 사전 검수','확인']},
 {commandId:'paperatelier.publish-check',label:'출판 검사와 출력',description:'전문 조판 문서의 출력 창 (출판 검사 포함)',shortcut:'',scope:'app',context:'전문 조판',enabled:()=>book()&&!!window.NBEdUI.state,handler:press('eduOutput'),showKeyHint:false,keywords:['출판 사전 검수','인쇄 전 검사']},
 {commandId:'paperatelier.cover',label:'표지 편집',description:'앞표지, 책등, 뒤표지',shortcut:'',scope:'app',context:'전문 조판',enabled:()=>book()&&!!window.NBEdUI.state,handler:()=>window.NBEdUI.coverDialog(),showKeyHint:false,keywords:['표지','책등']}
];
const drawing=()=>editor()&&!!window.NBPen?.busy()&&!window.NBPen.art.dragging&&!document.activeElement?.closest?.('input,textarea,select,[contenteditable]');
for(const [name,label,shortcut,handler] of [
 ['move','이동','V',()=>NBPen.choose('select',true)],['rect','사각형 선택','M',()=>NBPen.art.command('rect')],['lasso','올가미 선택','L',()=>NBPen.art.command('lasso')],['brush','브러시','B',()=>NBPen.choose('pen')],['fill','채우기','G',()=>NBPen.choose('fill')],['eyedropper','스포이드','I',()=>NBPen.eyedrop()],['eraser','지우개','E',()=>NBPen.choose('eraser')],
 ...[['duplicate','선택 복제','Ctrl+J'],['down','아래 레이어와 병합','Ctrl+E'],['visible','보이는 레이어 병합','Ctrl+Shift+E'],['group','선택 그룹화','Ctrl+G'],['ungroup','그룹 해제','Ctrl+Shift+G'],['transform','자유 변형','Ctrl+T'],['deselect','선택 해제','Ctrl+D'],['panels','도구 패널 숨김·복원','Tab']].map(([k,l,s])=>[k,l,s,()=>NBPen.art.command(k)])
])commands.push({commandId:'art.'+name,label,shortcut,scope:'app',context:'그리기 도구 사용 중',enabled:drawing,handler,editableContext:false,showKeyHint:false});
for(const [id,label,key] of [['undoEdit','실행 취소','Ctrl+Z'],['redoEdit','다시 실행','Ctrl+Shift+Z']])commands.push({commandId:'art.'+id,label,shortcut:key,scope:'app',context:'그리기 도구 사용 중',enabled:()=>editor()&&!!window.NBPen?.busy()&&!window.NBPen.art.dragging&&!document.activeElement?.closest?.('input:not([type=range]),textarea,select,[contenteditable]'),handler:press(id),editableContext:true});
const keys=createShortcuts({appName:'Paper Atelier',commands,load:()=>UX.pref().shortcuts,save:v=>UX.setPref({shortcuts:v}),
 isModal:()=>!!document.querySelector('dialog[open],#eduRoot:not([hidden]) .edu-dlg,.sig-zoom'),reserved:['Ctrl+D','Ctrl+G','Ctrl+Shift+G']});
window.NBKeys=keys;
/* the existing shortcut dialog keeps its list of canvas keys and gains the ones that can be changed */
const help=id('shortcutHelp'),before=help.onclick;help.onclick=e=>{before(e);const body=document.querySelector('#studioDialog .studio-body'),box=el('div');body.append(el('h3','','기능 단축키'),box);keys.renderSettings(box)};
})();
