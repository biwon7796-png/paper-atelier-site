/* NB-PHASE02-LETTER-CARD-LAYOUTS-01: ready-to-print letter, postcard, folded card and envelope layouts.
   Pure layout data + apply(); the UI part runs only in the browser. Geometry is % of the content box, so every
   layout sets symmetric margins, no gutter and no mirroring to keep fold lines on the physical sheet centre. */
(function(root){
'use strict';
const D=root.NBDecoration||(typeof require==='function'?require('./decorations.js'):null);
const M=root.NBMood||(typeof require==='function'?require('./mood-presets.js'):null);
const DSYS=()=>root.NBDesignSystem||(typeof require==='function'?require('./design-system.js'):null);
const sizes=Object.freeze({A4:[210,297],A5:[148,210],B5:[182,257],A6:[105,148],Postcard:[100,148],C6:[114,162]});
const sizeNames=Object.freeze({A4:'A4',A5:'A5',B5:'B5',A6:'A6',Postcard:'엽서 100×148',C6:'봉투 C6 114×162'});
const blk=(uid,type,x,y,w,h,extra={})=>({id:uid(),type,x,y,w,h,label:'',text:'',font:3.5,...extra});
const txt=(uid,x,y,w,h,text,font,extra={})=>blk(uid,'text',x,y,w,h,{text,font,...extra});
function deco(uid,id,x,y,w,h,extra={}){const q=D.create(id,uid,[100,100],{});Object.assign(q,{x,y,w,h});if(q.decoration.scope)q.decoration.scope='content';Object.assign(q.decoration,extra);return q}
const sheet=(size,orientation,m)=>({size,orientation,mt:m,mb:m,ml:m,mr:m,gutter:0,mirror:false,numbering:false});
const L=(id,name,group,desc,sh,print,pages)=>Object.freeze({id,name,group,desc,sheet:Object.freeze(sh),print,pages});
function letter(uid,big){return [{title:'',blocks:[txt(uid,0,0,72,8,'사랑하는 ○○에게',big?5.2:4.6),deco(uid,'div-floral',22,9.5,56,4),blk(uid,'lines',0,15,100,73,{spacing:big?9:8}),txt(uid,45,90,55,10,'20   년    월    일\n보내는 이',big?3.8:3.4,{align:'right'})]}]}
function halfCard(uid,big){const f=big?1.4:1;return [
 {title:'',blocks:[deco(uid,'ill-wreath',52,2,48,96,{opacity:.5}),txt(uid,57,40,38,18,'고맙습니다',9*f,{align:'center',bold:true}),txt(uid,57,60,38,8,'마음을 담아 전합니다',3.6*f,{align:'center'}),txt(uid,6,86,36,8,'with love',3*f,{align:'center'}),deco(uid,'fold-v',49,0,2,100)]},
 {title:'',blocks:[txt(uid,4,8,40,12,'To.',5*f),txt(uid,4,24,40,60,'',4*f),blk(uid,'lines',54,6,44,82,{spacing:8*f}),txt(uid,54,90,44,8,'From.',4*f,{align:'right'}),deco(uid,'fold-v',49,0,2,100)]}]}
const layouts=([
 L('letter-a5','편지지 A5','letter','받는 이·본문 줄·날짜와 서명이 있는 A5 편지지',sheet('A5','portrait',16),'단면 인쇄 · 실제 크기(100%)',uid=>letter(uid,false)),
 L('letter-b5','편지지 B5','letter','넉넉한 줄 간격의 B5 편지지',sheet('B5','portrait',18),'단면 인쇄 · 실제 크기(100%)',uid=>letter(uid,true)),
 L('postcard','엽서 앞·뒤','post','사진 앞면과 메시지·주소·우표 칸이 있는 뒷면',sheet('Postcard','landscape',6),'양면 인쇄 · 짧은 쪽 넘김 · 200g 이상 두꺼운 용지 권장',uid=>[
  {title:'',blocks:[blk(uid,'image',0,0,100,100,{label:'사진'})]},
  {title:'',blocks:[txt(uid,0,0,54,13,'To.',3.8),blk(uid,'lines',0,14,54,86,{spacing:7}),deco(uid,'fold-v',56,4,2,92),deco(uid,'stamp',82,2,16,30),blk(uid,'lines',60,46,40,50,{label:'받는 분',spacing:8})]}]),
 L('card-a6-half','반 접는 카드 A6 (A5 용지)','card','A5 가로 용지를 반으로 접어 A6 카드 · 바깥면과 안쪽면 2쪽',sheet('A5','landscape',6),'양면 인쇄 · 짧은 쪽으로 넘기기 · 가운데 점선을 따라 반 접기',uid=>halfCard(uid,false)),
 L('card-a5-half','반 접는 카드 A5 (A4 용지)','card','A4 가로 용지를 반으로 접어 A5 카드 · 바깥면과 안쪽면 2쪽',sheet('A4','landscape',8),'양면 인쇄 · 짧은 쪽으로 넘기기 · 가운데 점선을 따라 반 접기',uid=>halfCard(uid,true)),
 L('card-a6-quarter','4면 접는 카드 A6 (A4 용지)','card','A4 한 장을 두 번 접는 단면 카드 · 위쪽 두 면은 180° 뒤집혀 인쇄됩니다',sheet('A4','portrait',6),'단면 인쇄 · 인쇄면이 바깥으로 오게 가로 점선을 따라 반 접은 뒤, 세로 점선을 따라 다시 반 접기',uid=>[
  {title:'',blocks:[blk(uid,'lines',2,4,45,42,{flip:true,spacing:7}),txt(uid,55,6,42,38,'To.\n\n\n\nFrom.',4.2,{flip:true}),
   deco(uid,'ill-wreath',51,51,49,49,{opacity:.5}),txt(uid,55,66,41,12,'고맙습니다',7.5,{align:'center',bold:true}),txt(uid,4,92,40,6,'with love',2.8,{align:'center'}),
   deco(uid,'fold-h',0,49,100,2),deco(uid,'fold-v',49,0,2,100)]}]),
 L('card-a6-flat','한 장 카드 A6','card','접지 않는 A6 감사·초대 카드',sheet('A6','portrait',6),'단면 인쇄 · 실제 크기(100%) · 두꺼운 용지 권장',uid=>[
  {title:'',blocks:[deco(uid,'frame-ribbon',1,1,98,98),txt(uid,10,30,80,16,'감사합니다',8,{align:'center',bold:true}),txt(uid,10,52,80,30,'소중한 마음을 담아\n작은 카드를 보냅니다.',4,{align:'center'})]}]),
 L('envelope-c6','봉투 C6 앞면','post','보내는 사람·받는 사람·우표 자리가 있는 C6 봉투 (A6 카드용)',sheet('C6','landscape',8),'봉투를 수동 급지에 넣고 실제 크기(100%)로 단면 인쇄 · 프린터의 봉투 방향 표시 확인',uid=>[
  {title:'',blocks:[txt(uid,0,0,45,24,'보내는 사람\n',3.4),deco(uid,'stamp',84,0,16,30),blk(uid,'lines',38,48,60,50,{label:'받는 분',spacing:9})]}])
]);
const byId=id=>layouts.find(x=>x.id===id)||null;
/* PA-PRINT-PRODUCT-EXPANSION-01: other modules add layouts through the same structure (one editor, one apply).
   A sheet may carry its own w/h (mm) instead of a named size. */
const sheetWH=sh=>Number.isFinite(sh.w)&&Number.isFinite(sh.h)?[sh.w,sh.h]:sizes[sh.size];
function register(l){if(!l||!l.id||byId(l.id))throw Error('양식 등록 오류: '+(l&&l.id));const [w,h]=sheetWH(l.sheet)||[];if(!(w>=20&&h>=20&&w<=420&&h<=420))throw Error('양식 판형 오류: '+l.id);layouts.push(Object.freeze(l));return l}
function dims(sh){const [a,b]=sheetWH(sh);return sh.orientation==='landscape'?[Math.max(a,b),Math.min(a,b)]:[Math.min(a,b),Math.max(a,b)]}
function changesPaper(state,id){const l=byId(id);if(!l)return false;const s=l.sheet,[w,h]=sheetWH(s);return state.size!==s.size||Math.min(state.width,state.height)!==Math.min(w,h)||(state.orientation||'portrait')!==s.orientation||['mt','mb','ml','mr','gutter'].some(k=>state[k]!==s[k])||!!state.mirror!==s.mirror}
/* Returns a new binder: paper settings applied, layout pages appended after the existing ones, first new page active.
   The current page's mood (if any) is carried to the new pages. Existing pages and blocks are not modified. */
function apply(state,id,uid,fmtDate=()=>'',{legacy=true}={}){
 const l=byId(id);if(!l)throw Error('편지·카드 양식을 확인해 주세요.');
 const next=JSON.parse(JSON.stringify(state)),s=l.sheet,[w,h]=sheetWH(s);
 const pages=l.pages(uid).map(p=>legacy||!DSYS()?p:{...p,blocks:DSYS().stripLegacy(p.blocks,uid)});if(next.pages.length+pages.length>1000)throw Error('페이지는 최대 1000장까지 만들 수 있습니다.');
 Object.assign(next,{size:sizes[s.size]?s.size:'custom',width:w,height:h,orientation:s.orientation,mt:s.mt,mb:s.mb,ml:s.ml,mr:s.mr,gutter:s.gutter,mirror:s.mirror,numbering:s.numbering});
 /* multi-up output setting travels with the product (small items); other layouts clear it */
 if(l.impose)next.impose={...l.impose};else delete next.impose;
 const cur=state.pages.find(p=>p.id===state.active)||state.pages[0],mood=cur&&M&&M.valid(cur.mood)?cur.mood:null;
 const made=pages.map(p=>{const q={id:uid(),template:'blank',title:p.title,titleLine:false,accent:cur?.accent||'#315f8c',spacing:7,date:fmtDate(),blocks:p.blocks,layout:l.id};if(mood)M.apply(q,mood);return q});
 next.pages.push(...made);next.active=made[0].id;return next;
}
const api={sizes,sizeNames,layouts,byId,dims,changesPaper,apply,register,sheetWH};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBLetterCard=api;
/* ---- browser UI ---- */
if(typeof document==='undefined'||typeof openStudio!=='function')return;
function open(){
 const DS=root.NBDesignSystem,legacy=!DS||DS.legacyVisible(studio);
 const body=openStudio('편지·카드 만들기','양식을 고르면 용지·여백을 맞추고 페이지를 추가합니다. 기존 페이지 내용은 그대로 둡니다.'+(legacy?'':' 기본 양식은 장식 없이 구조만 만들며, 디자인은 「디자인 자산」으로 더합니다.'));
 for(const [g,title] of [['letter','편지지'],['card','카드'],['post','엽서·봉투']]){
  body.append(el('h3','',title));const grid=el('div','letter-grid');
  for(const l of layouts.filter(x=>x.group===g)){const card=el('div','letter-choice'),pages=l.pages(()=>'preview').map(p=>legacy||!DS?p:{...p,blocks:DS.stripLegacy(p.blocks,()=>'preview')}),[w,h]=dims(l.sheet),row=el('div','letter-thumbs');
   for(const p of pages){const m=miniature(p.blocks);m.style.aspectRatio=w+'/'+h;row.append(m)}
   card.append(row,el('strong','',l.name),el('span','',sizeNames[l.sheet.size]+' '+(l.sheet.orientation==='landscape'?'가로':'세로')+' · '+pages.length+'쪽'),el('small','',l.desc),el('small','letter-print','인쇄: '+l.print));
   const make=btn('만들기',()=>{
    if(changesPaper(state,l.id)&&!confirm('용지 설정이 바인더 전체에 적용됩니다.\n'+sizeNames[l.sheet.size]+' '+(l.sheet.orientation==='landscape'?'가로':'세로')+' · 여백 '+l.sheet.mt+'mm · 제본 여백 0 · 페이지 번호 끔\n기존 페이지의 배치는 바뀐 용지에 맞춰 다시 그려집니다. 계속할까요?'))return;
    try{const next=apply(state,l.id,uid,typeof fmtDate==='function'?fmtDate:()=>'',{legacy});if(!commitWorkspace(next,studio).ok){storageWarning();return}state=next;selected=null;render();closeStudio();toast(l.name+' 추가 · '+l.print)}catch(e){toast(e.message||'양식을 추가하지 못했습니다.')}
   },'primary full');card.append(make);grid.append(card)}
  body.append(grid);
 }
 body.append(el('p','hint','인쇄 대화상자에서 배율은 "실제 크기(100%)", 여백은 "없음" 또는 "기본"을 선택하세요. 양면 인쇄를 지원하지 않는 프린터는 1쪽 인쇄 후 용지를 뒤집어 2쪽을 인쇄하세요.'));
}
const trigger=document.getElementById('letterCard');if(trigger)trigger.onclick=open;
})(typeof globalThis!=='undefined'?globalThis:this);
