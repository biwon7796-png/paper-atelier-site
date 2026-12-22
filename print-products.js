/* PA-PRINT-PRODUCT-EXPANSION-01 — Paper Atelier print products.
   One editor: every product is a layout (paper + pages of ordinary editor blocks) registered into the existing
   letter/card layout structure (NBLetterCard.register) and opened by the same "디자인 만들기" flow. Product
   attributes (STEP 03) live on the layout as `spec`; small items carry an `impose` default (multi-up output).
   Only products listed here are shown. No new storage format: pages are ordinary binder pages. */
(function(root){
'use strict';
const LC=root.NBLetterCard||(typeof require==='function'?require('./letter-card.js'):null);
const D=root.NBDecoration||(typeof require==='function'?require('./decorations.js'):null);
const blk=(uid,type,x,y,w,h,extra={})=>({id:uid(),type,x,y,w,h,label:'',text:'',font:3.5,...extra});
const txt=(uid,x,y,w,h,text,font,extra={})=>blk(uid,'text',x,y,w,h,{text,font,...extra});
function deco(uid,id,x,y,w,h,extra={}){const q=D.create(id,uid,[100,100],{});Object.assign(q,{x,y,w,h});if(q.decoration.scope)q.decoration.scope='content';Object.assign(q.decoration,extra);return q}
const sheet=(w,h,orientation,m)=>({size:'custom',w,h,orientation,mt:m,mb:m,ml:m,mr:m,gutter:0,mirror:false,numbering:false});
const named=(size,orientation,m)=>({size,orientation,mt:m,mb:m,ml:m,mr:m,gutter:0,mirror:false,numbering:false});
const IMP=(duplex,extra={})=>({on:true,sheet:'A4',orientation:'auto',gap:4,margin:8,marks:true,copies:1,fill:true,duplex,...extra});
const spec=(o)=>Object.freeze({custom:true,trim:false,foldLines:[],panels:1,fold:null,duplexFlip:null,outputs:['print','pdf','png'],...o});
/* panel x positions in % of a sheet laid out with 0 margin */
const pct=(mm,total)=>+(mm/total*100).toFixed(3);
const CATS=Object.freeze([
 {id:'record',title:'기록하기',desc:'노트·플래너·활동지·기록표'},
 {id:'heart',title:'마음 전하기',desc:'편지·카드·엽서·초대장·태그'},
 {id:'promo',title:'홍보·안내하기',desc:'포스터·전단·명함·브로셔·주보'},
 {id:'keep',title:'꾸미기·소장하기',desc:'책갈피·스티커·라벨·장서표·말씀 카드'},
 {id:'celebrate',title:'축하·기념하기',desc:'상장·수료증·감사장·임명장'}]);
/* existing products keep their ids; only their category is added */
const EXISTING_CAT=Object.freeze({note:'record',planner:'record',letter:'heart',card:'heart',postcard:'heart',envelope:'heart'});
const L=[];const add=(o)=>{L.push(Object.freeze({group:o.product,...o}));return o};
/* ---------- small items (multi-up) ---------- */
function frontBack(uid,{w,h,frontTitle,frontText,backText,vertical,image=true}){const f=vertical?3.2:3.4;return [
 {title:'',blocks:[...(image?[blk(uid,'image',0,0,100,vertical?48:46,{label:'이미지',border:false})]:[]),txt(uid,4,vertical?54:52,92,vertical?14:16,frontTitle,vertical?4.6:4.4,{align:'center',bold:true}),txt(uid,6,vertical?70:70,88,vertical?26:26,frontText,f,{align:'center'})]},
 {title:'',blocks:[txt(uid,6,vertical?10:12,88,vertical?80:76,backText,f,{align:'center'})]}]}
add({id:'bookmark-50x150',name:'책갈피 50×150',product:'bookmark',cat:'keep',desc:'앞면 이미지·문구, 뒷면 성경구절이나 메모 · A4 한 장에 자동 배열',sheet:sheet(50,150,'portrait',4),print:'양면 인쇄 · 긴 쪽 넘김 · A4 자동 배열 · 재단선을 따라 자르기',
 impose:IMP(true),spec:spec({type:'bookmark',size:[50,150],sizes:[[50,150],[60,180],[45,160]],orientation:'portrait',sides:2,safe:4,trim:true,duplexFlip:'long'}),
 pages:uid=>frontBack(uid,{w:50,h:150,vertical:true,frontTitle:'오늘의 말씀',frontText:'문구를 입력하세요',backText:'뒷면 문구나 성경구절을 입력하세요'})});
add({id:'bookmark-60x180',name:'책갈피 60×180',product:'bookmark',cat:'keep',desc:'조금 넓은 책갈피 · 앞뒷면 · A4 자동 배열',sheet:sheet(60,180,'portrait',5),print:'양면 인쇄 · 긴 쪽 넘김 · A4 자동 배열',
 impose:IMP(true),spec:spec({type:'bookmark',size:[60,180],sizes:[[50,150],[60,180]],orientation:'portrait',sides:2,safe:5,trim:true,duplexFlip:'long'}),
 pages:uid=>frontBack(uid,{w:60,h:180,vertical:true,frontTitle:'오늘의 말씀',frontText:'문구를 입력하세요',backText:'뒷면 문구'})});
add({id:'namecard-90x50',name:'명함 90×50',product:'namecard',cat:'promo',desc:'국내 표준 명함 · 앞면 이름·직함·연락처, 뒷면 기관명·로고 · A4 10장 배열',sheet:sheet(90,50,'landscape',5),print:'양면 인쇄 · 긴 쪽 넘김 · 두꺼운 용지 · 재단선을 따라 자르기',
 impose:IMP(true),spec:spec({type:'namecard',size:[90,50],sizes:[[90,50],[86,54]],orientation:'landscape',sides:2,safe:4,trim:true,duplexFlip:'long'}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,4,70,26,'홍길동',5.2,{bold:true}),txt(uid,0,32,70,16,'직함 · 부서',2.8),txt(uid,0,54,100,46,'010-0000-0000\nname@example.com\n주소를 입력하세요',2.5),blk(uid,'image',76,0,24,36,{label:'로고',border:false})]},
  {title:'',blocks:[blk(uid,'image',35,14,30,40,{label:'로고',border:false}),txt(uid,0,60,100,18,'기관명',4,{align:'center',bold:true}),txt(uid,0,80,100,14,'www.example.com',2.6,{align:'center'})]}]});
add({id:'namecard-86x54',name:'명함 86×54 (카드 크기)',product:'namecard',cat:'promo',desc:'신용카드 크기 명함 · 앞뒷면 · A4 배열',sheet:sheet(86,54,'landscape',5),print:'양면 인쇄 · 긴 쪽 넘김 · 두꺼운 용지',
 impose:IMP(true),spec:spec({type:'namecard',size:[86,54],sizes:[[90,50],[86,54]],orientation:'landscape',sides:2,safe:4,trim:true,duplexFlip:'long'}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,4,70,26,'홍길동',5.2,{bold:true}),txt(uid,0,32,70,16,'직함 · 부서',2.8),txt(uid,0,58,100,40,'010-0000-0000\nname@example.com',2.6),blk(uid,'image',76,0,24,36,{label:'로고',border:false})]},
  {title:'',blocks:[txt(uid,0,40,100,20,'기관명',4,{align:'center',bold:true})]}]});
function cardSet(uid,n,kind){const out=[];for(let i=1;i<=n;i++){out.push({title:'',blocks:[txt(uid,4,8,92,10,kind+' '+i,3.2,{align:'center',bold:true}),txt(uid,6,24,88,58,'앞면 문구를 입력하세요',4.2,{align:'center'}),txt(uid,6,86,88,8,'출처',2.8,{align:'center'})]});out.push({title:'',blocks:[txt(uid,6,10,88,80,'뒷면: 묵상·설명·암송 확인을 적으세요',3.4)]})}return out}
for(const [id,name,kind,desc] of [['word-card','말씀 카드 74×105 (4종 묶음)','말씀','서로 다른 4장을 앞뒷면으로 · A4 한 장에 배열'],['study-card','학습 카드 74×105 (4종 묶음)','학습','앞면 질문·뒷면 답 · A4 배열'],['memory-card','암송 카드 74×105 (4종 묶음)','암송','앞면 구절·뒷면 확인 · A4 배열'],['prayer-card','기도 카드 74×105 (4종 묶음)','기도','앞면 기도 제목·뒷면 메모 · A4 배열'],['encourage-card','격려 카드 74×105 (4종 묶음)','격려','앞면 문구·뒷면 메시지 · A4 배열'],['pledge-card','신앙 서약 카드 74×105','서약','앞면 서약 문구·뒷면 이름과 날짜 · A4 배열']])
 add({id:id+'-74x105',name,product:id,cat:id==='pledge-card'?'celebrate':['prayer-card','encourage-card'].includes(id)?'heart':'keep',desc,sheet:sheet(74,105,'portrait',5),print:'양면 인쇄 · 긴 쪽 넘김 · 앞뒤가 맞게 자동 배열',
  impose:IMP(true,{fill:id==='pledge-card'}),spec:spec({type:'card',size:[74,105],sizes:[[74,105]],orientation:'portrait',sides:2,safe:5,trim:true,duplexFlip:'long'}),
  pages:uid=>id==='pledge-card'?[{title:'',blocks:[txt(uid,4,8,92,12,'서약',5,{align:'center',bold:true}),txt(uid,8,26,84,56,'서약 문구를 입력하세요',3.8,{align:'center'})]},{title:'',blocks:[blk(uid,'lines',8,30,84,40,{label:'이름 · 날짜',spacing:9})]}]:cardSet(uid,4,kind)});
add({id:'gift-tag-50x90',name:'선물 태그 50×90',product:'gift-tag',cat:'heart',desc:'구멍 자리 표시가 있는 직사각형 태그 · A4 배열',sheet:sheet(50,90,'portrait',4),print:'단면 인쇄 · A4 자동 배열 · 재단선을 따라 자른 뒤 구멍 뚫기',
 impose:IMP(false),spec:spec({type:'tag',size:[50,90],sizes:[[50,90],[60,60]],orientation:'portrait',sides:1,safe:4,trim:true}),
 pages:uid=>[{title:'',blocks:[blk(uid,'box',42,2,16,9,{round:3,label:'',border:true}),txt(uid,4,22,92,14,'For you',5,{align:'center',bold:true}),blk(uid,'image',10,40,80,34,{label:'이미지',border:false}),txt(uid,4,80,92,16,'From.',3.4,{align:'center'})]}]});
add({id:'gift-tag-60x60',name:'선물 태그 60×60 (정사각형)',product:'gift-tag',cat:'heart',desc:'정사각형 태그 · A4 배열',sheet:sheet(60,60,'portrait',4),print:'단면 인쇄 · A4 자동 배열',
 impose:IMP(false),spec:spec({type:'tag',size:[60,60],sizes:[[50,90],[60,60]],orientation:'portrait',sides:1,safe:4,trim:true}),
 pages:uid=>[{title:'',blocks:[txt(uid,4,20,92,24,'Thank you',5,{align:'center',bold:true}),txt(uid,4,58,92,20,'문구를 입력하세요',3.2,{align:'center'})]}]});
add({id:'exlibris-70x90',name:'장서표 70×90',product:'exlibris',cat:'keep',desc:'EX LIBRIS · 이름 · 이미지 · A4 배열',sheet:sheet(70,90,'portrait',5),print:'단면 인쇄 · A4 자동 배열 · 재단선을 따라 자르기',
 impose:IMP(false),spec:spec({type:'exlibris',size:[70,90],sizes:[[70,90]],orientation:'portrait',sides:1,safe:5,trim:true}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,4,100,12,'EX LIBRIS',4.6,{align:'center',bold:true,family:'serif'}),blk(uid,'image',12,20,76,52,{label:'이미지',border:false}),txt(uid,0,78,100,16,'이름',4,{align:'center'})]}]});
add({id:'label-70x37',name:'라벨 70×37',product:'label',cat:'keep',desc:'A4 3×8 배열에 가까운 라벨 크기 · 이름표·분류표',sheet:sheet(70,37,'landscape',3),print:'단면 인쇄 · A4 자동 배열 (라벨지 칸 위치는 제품마다 다르므로 시험 인쇄로 확인)',
 impose:IMP(false,{gap:0,margin:8,marks:false}),spec:spec({type:'label',size:[70,37],sizes:[[70,37],[50,50]],orientation:'landscape',sides:1,safe:3,trim:false}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,14,100,40,'라벨 제목',4.4,{align:'center',bold:true}),txt(uid,0,58,100,30,'설명',3,{align:'center'})]}]});
function sticker(uid,shape,w,h){const round=shape==='circle'?Math.min(w,h)/2:shape==='rounded'?4:0;return [{title:'',blocks:[blk(uid,'box',0,0,100,100,{round,border:true,lineWidth:.25,label:''}),blk(uid,'image',15,12,70,52,{label:'이미지 (투명 PNG 가능)',border:false}),txt(uid,8,68,84,22,'문구',3.6,{align:'center',bold:true})]}]}
for(const [shape,nm,w,h] of [['circle','원형 50mm',50,50],['square','사각 50×50',50,50],['rounded','둥근 사각 70×40',70,40]])
 add({id:'sticker-'+shape,name:'스티커 '+nm,product:'sticker',cat:'keep',desc:'외곽선 포함 · A4 자동 배열 · 일반 스티커 용지에 인쇄 후 손으로 자르기',sheet:sheet(w,h,shape==='rounded'?'landscape':'portrait',0),print:'단면 인쇄 · A4 스티커 용지 · 자동 커팅 장비 호환은 확인하지 않았습니다',
  impose:IMP(false,{gap:4}),spec:spec({type:'sticker',shape,size:[w,h],sizes:[[w,h]],orientation:shape==='rounded'?'landscape':'portrait',sides:1,safe:3,trim:true,cutter:'unverified'}),pages:uid=>sticker(uid,shape,w,h)});
add({id:'ticket-150x60',name:'티켓·초대권 150×60',product:'ticket',cat:'promo',desc:'행사명·일시·장소·번호 · 절취선 자리 · A4 배열',sheet:sheet(150,60,'landscape',4),print:'단면 인쇄 · A4 자동 배열 · 재단선을 따라 자르기',
 impose:IMP(false),spec:spec({type:'ticket',size:[150,60],sizes:[[150,60]],orientation:'landscape',sides:1,safe:4,trim:true}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,4,72,24,'행사명',6,{bold:true}),txt(uid,0,34,72,30,'일시: 2027년  월  일\n장소:',3.2),deco(uid,'fold-v',75,0,2,100),txt(uid,80,10,20,20,'No.',3.2,{align:'center'}),txt(uid,80,40,20,50,'입장권',3.6,{align:'center',bold:true})]}]});
/* ---------- A-size single sheets ---------- */
function cert(uid,title,body,land){return [{title:'',blocks:[txt(uid,0,land?10:12,100,12,title,land?11:12,{align:'center',bold:true}),txt(uid,0,land?26:28,100,8,'성명  ○○○',land?5:5.4,{align:'center'}),txt(uid,12,land?40:42,76,land?26:24,body,land?4.2:4.4,{align:'center'}),txt(uid,0,land?72:74,100,6,'2027년    월    일',3.8,{align:'center'}),txt(uid,10,land?82:84,60,10,'기관명\n대표  ○○○',4.4,{align:'center',bold:true}),blk(uid,'image',72,land?78:80,16,land?18:14,{label:'직인',border:false})]}]}
for(const [id,title,body] of [['award','상    장','위 사람은 ○○에서 뛰어난 성과를 보였으므로 이 상장을 수여합니다.'],['completion','수 료 증','위 사람은 ○○ 과정을 성실히 마쳤으므로 이 증서를 수여합니다.'],['thanks','감 사 장','귀하께서 베풀어 주신 수고와 헌신에 깊이 감사하며 이 감사장을 드립니다.'],['appointment','임 명 장','위 사람을 ○○로 임명합니다.'],['certificate','인 증 서','위 사람은 ○○ 기준을 충족하였음을 인증합니다.']]){
 add({id:id+'-a4p',name:title.replace(/\s+/g,'')+' A4 세로',product:id,cat:'celebrate',desc:'제목·수여 대상·본문·날짜·기관명·서명·직인 자리',sheet:named('A4','portrait',22),print:'단면 인쇄 · 실제 크기(100%) · 두꺼운 용지 권장',spec:spec({type:'certificate',size:[210,297],sizes:[[210,297]],orientation:'portrait',sides:1,safe:22}),pages:uid=>cert(uid,title,body,false)});
 add({id:id+'-a4l',name:title.replace(/\s+/g,'')+' A4 가로',product:id,cat:'celebrate',desc:'가로형 · 같은 편집 항목',sheet:named('A4','landscape',20),print:'단면 인쇄 · 실제 크기(100%)',spec:spec({type:'certificate',size:[297,210],sizes:[[297,210]],orientation:'landscape',sides:1,safe:20}),pages:uid=>cert(uid,title,body,true)})}
add({id:'poster-a4',name:'포스터 A4',product:'poster',cat:'promo',desc:'큰 제목·이미지·안내 문구',sheet:named('A4','portrait',12),print:'단면 인쇄 · 실제 크기(100%) · 이미지 300dpi 권장',spec:spec({type:'poster',size:[210,297],sizes:[[210,297],[297,420]],orientation:'portrait',sides:1,safe:12}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,2,100,14,'행사 제목',13,{bold:true}),txt(uid,0,17,100,6,'부제 또는 한 줄 소개',4.6),blk(uid,'image',0,26,100,48,{label:'대표 이미지',border:false}),txt(uid,0,78,60,20,'일시  2027.  .  .\n장소\n문의',4),txt(uid,62,78,38,20,'기관명',5,{align:'right',bold:true})]}]});
add({id:'poster-a3',name:'포스터 A3',product:'poster',cat:'promo',desc:'A3 297×420 · 같은 구성',sheet:sheet(297,420,'portrait',16),print:'A3 용지 · 실제 크기(100%) — A3 인쇄가 안 되는 프린터는 인쇄소 이용',spec:spec({type:'poster',size:[297,420],sizes:[[210,297],[297,420]],orientation:'portrait',sides:1,safe:16}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,2,100,14,'행사 제목',18,{bold:true}),txt(uid,0,17,100,6,'부제 또는 한 줄 소개',6.5),blk(uid,'image',0,26,100,48,{label:'대표 이미지',border:false}),txt(uid,0,78,60,20,'일시\n장소\n문의',5.6),txt(uid,62,78,38,20,'기관명',7,{align:'right',bold:true})]}]});
for(const [id,size,m,f] of [['flyer-a4','A4',14,1],['flyer-a5','A5',10,.78]])
 add({id,name:'전단지 '+size+' 앞·뒤',product:'flyer',cat:'promo',desc:'앞면 홍보 · 뒷면 상세 안내 (행사·교육·도서 홍보 공통 구조)',sheet:named(size,'portrait',m),print:'양면 인쇄 · 긴 쪽 넘김 · 여러 장은 인쇄 매수로',spec:spec({type:'flyer',size:size==='A4'?[210,297]:[148,210],sizes:[[210,297],[148,210],[182,257]],orientation:'portrait',sides:2,safe:m,duplexFlip:'long'}),
  pages:uid=>[{title:'',blocks:[txt(uid,0,2,100,12,'제목',11*f,{bold:true}),blk(uid,'image',0,16,100,44,{label:'이미지',border:false}),txt(uid,0,64,100,22,'핵심 안내 문구를 입력하세요',4.6*f),txt(uid,0,88,100,10,'기관명 · 연락처',3.8*f,{bold:true})]},{title:'',blocks:[txt(uid,0,0,100,8,'자세한 안내',6*f,{bold:true}),blk(uid,'table',0,12,100,40,{label:'',rows:5,cols:2}),blk(uid,'lines',0,58,100,40,{label:'메모',spacing:8})]}]});
add({id:'notice-a4',name:'안내문 A4',product:'notice',cat:'promo',desc:'제목·본문·일정표·연락처',sheet:named('A4','portrait',18),print:'단면 인쇄 · 실제 크기(100%)',spec:spec({type:'notice',size:[210,297],sizes:[[210,297]],orientation:'portrait',sides:1,safe:18}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,0,100,8,'안내문 제목',7.5,{bold:true}),txt(uid,0,11,100,30,'본문을 입력하세요.',4),blk(uid,'table',0,45,100,30,{label:'일정',rows:5,cols:3}),txt(uid,0,82,100,14,'문의: 기관명 · 연락처',3.8)]}]});
add({id:'tent-a4',name:'탁상 안내판 (A4 반접이)',product:'tent',cat:'promo',desc:'A4를 가로로 반 접어 세우는 양면 안내판 · 위쪽 면은 인쇄 시 180° 회전되어 접으면 바로 섭니다',sheet:named('A4','portrait',10),print:'단면 인쇄 · 실제 크기(100%) · 가운데 점선을 따라 인쇄면이 바깥으로 오게 접기',
 spec:spec({type:'tent',size:[210,297],sizes:[[210,297]],orientation:'portrait',sides:1,fold:'half-horizontal',panels:2,foldLines:[{axis:'h',at:148.5}],safe:10,folded:'top panel printed rotated 180°'}),
 pages:uid=>[{title:'',blocks:[txt(uid,4,10,92,20,'안내 문구',9,{align:'center',bold:true,flip:true}),txt(uid,4,32,92,10,'부제',4.4,{align:'center',flip:true}),deco(uid,'fold-h',0,49,100,2),txt(uid,4,58,92,10,'부제',4.4,{align:'center'}),txt(uid,4,70,92,20,'안내 문구',9,{align:'center',bold:true})]}]});
/* ---------- folded brochures (A4 landscape, exact panel widths) ---------- */
const W=297,H=210,S=6;
function panelBlocks(uid,x0,w,role){const x=pct(x0+S,W),ww=pct(w-2*S,W);const top=pct(S,H),hh=100-2*top;const t=(y,h,text,f,ex={})=>txt(uid,x,top+y*hh/100,ww,h*hh/100,text,f,ex);
 if(role==='front')return [t(6,14,'제목',8,{bold:true,align:'center'}),blk(uid,'image',x,top+24*hh/100,ww,44*hh/100,{label:'표지 이미지',border:false}),t(74,10,'기관명',4.6,{align:'center',bold:true})];
 if(role==='back')return [t(8,40,'연락처·지도·약도 안내',3.6),t(84,10,'기관명',4,{bold:true})];
 return [t(4,10,role,5.4,{bold:true}),t(16,80,'내용을 입력하세요',3.6)]}
function folds(uid,xs){return xs.map(x=>deco(uid,'fold-v',+(pct(x,W)-1).toFixed(3),0,2,100))}
add({id:'brochure-bifold',name:'브로셔 2단 반접이 (A4)',product:'brochure',cat:'promo',desc:'A4 가로를 반으로 접는 4면 브로셔 · 1쪽 바깥면(뒤표지|앞표지), 2쪽 안쪽면',sheet:{...named('A4','landscape',0)},print:'양면 인쇄 · 짧은 쪽 넘김 · 가운데 접는 선을 따라 반 접기',
 spec:spec({type:'brochure',fold:'half',panels:2,size:[297,210],sizes:[[297,210]],orientation:'landscape',sides:2,safe:S,duplexFlip:'short',foldLines:[{axis:'v',at:148.5}],panelOrder:{outside:['back','front'],inside:['inside-left','inside-right']}}),
 pages:uid=>[{title:'',blocks:[...panelBlocks(uid,0,148.5,'back'),...panelBlocks(uid,148.5,148.5,'front'),...folds(uid,[148.5])]},{title:'',blocks:[...panelBlocks(uid,0,148.5,'안쪽 왼쪽'),...panelBlocks(uid,148.5,148.5,'안쪽 오른쪽'),...folds(uid,[148.5])]}]});
add({id:'brochure-roll3',name:'브로셔 3단 말아접기 (A4)',product:'brochure',cat:'promo',desc:'안으로 접히는 면을 2~3mm 좁힌 정식 패널 폭 100·100·97mm · 1쪽 바깥면, 2쪽 안쪽면',sheet:{...named('A4','landscape',0)},print:'양면 인쇄 · 짧은 쪽 넘김 · 좁은 면(97mm)이 안으로 들어가게 말아 접기',
 spec:spec({type:'brochure',fold:'roll3',panels:3,size:[297,210],sizes:[[297,210]],orientation:'landscape',sides:2,safe:S,duplexFlip:'short',panelWidths:{outside:[97,100,100],inside:[100,100,97]},foldLines:[{side:'outside',axis:'v',at:[97,197]},{side:'inside',axis:'v',at:[100,200]}],panelOrder:{outside:['inside-flap','back','front'],inside:['inside-1','inside-2','inside-3 (fold-in)']}}),
 pages:uid=>[{title:'',blocks:[...panelBlocks(uid,0,97,'안쪽 접힘 면'),...panelBlocks(uid,97,100,'back'),...panelBlocks(uid,197,100,'front'),...folds(uid,[97,197])]},{title:'',blocks:[...panelBlocks(uid,0,100,'안쪽 1'),...panelBlocks(uid,100,100,'안쪽 2'),...panelBlocks(uid,200,97,'안쪽 3 (접혀 들어감)'),...folds(uid,[100,200])]}]});
add({id:'brochure-z3',name:'브로셔 3단 병풍접기 (A4)',product:'brochure',cat:'promo',desc:'같은 폭 99mm 세 면을 지그재그로 접기 · 1쪽 바깥면, 2쪽 안쪽면',sheet:{...named('A4','landscape',0)},print:'양면 인쇄 · 짧은 쪽 넘김 · 접는 선을 따라 번갈아 접기',
 spec:spec({type:'brochure',fold:'z3',panels:3,size:[297,210],sizes:[[297,210]],orientation:'landscape',sides:2,safe:S,duplexFlip:'short',panelWidths:{outside:[99,99,99],inside:[99,99,99]},foldLines:[{axis:'v',at:[99,198]}],panelOrder:{outside:['back-2','back-1','front'],inside:['1','2','3']}}),
 pages:uid=>[{title:'',blocks:[...panelBlocks(uid,0,99,'뒷면 2'),...panelBlocks(uid,99,99,'back'),...panelBlocks(uid,198,99,'front'),...folds(uid,[99,198])]},{title:'',blocks:[...panelBlocks(uid,0,99,'1'),...panelBlocks(uid,99,99,'2'),...panelBlocks(uid,198,99,'3'),...folds(uid,[99,198])]}]});
/* ---------- bulletins, programmes, newsletters (single sheets; booklet imposition is not offered) ---------- */
const order=items=>items.map(([a,b])=>a+'  ……  '+b).join('\n');
const W_ORDER=order([['예배로 부름','인도자'],['찬송','다 같이'],['기도','맡은 이'],['성경 봉독','본문'],['설교','설교자'],['찬송','다 같이'],['축도','']]);
add({id:'bulletin-a4-one',name:'주보 한 장형 A4',product:'bulletin',cat:'promo',desc:'기관명·날짜·예배 순서·교회 소식·연락처 · 한 면',sheet:named('A4','portrait',14),print:'단면 인쇄 · 실제 크기(100%)',spec:spec({type:'bulletin',size:[210,297],sizes:[[210,297]],orientation:'portrait',sides:1,safe:14}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,0,70,8,'기관명',7,{bold:true}),txt(uid,70,1,30,6,'2027.  .  .',3.6,{align:'right'}),txt(uid,0,11,48,60,'예배 순서\n\n'+W_ORDER,3.6),txt(uid,52,11,48,48,'교회 소식\n\n· 소식을 입력하세요',3.6),blk(uid,'image',52,62,48,22,{label:'사진',border:false}),txt(uid,0,90,100,8,'주소 · 연락처',3.2)]}]});
add({id:'bulletin-a4-half',name:'주보 반접이형 (A4 → A5)',product:'bulletin',cat:'promo',desc:'A4 가로를 반 접는 4면 주보 · 표지·예배 순서·소식·뒷면',sheet:named('A4','landscape',0),print:'양면 인쇄 · 짧은 쪽 넘김 · 가운데를 반 접기',
 spec:spec({type:'bulletin',fold:'half',panels:2,size:[297,210],sizes:[[297,210]],orientation:'landscape',sides:2,safe:S,duplexFlip:'short',foldLines:[{axis:'v',at:148.5}],panelOrder:{outside:['back','front'],inside:['order','news']}}),
 pages:uid=>[{title:'',blocks:[...panelBlocks(uid,0,148.5,'back'),...panelBlocks(uid,148.5,148.5,'front'),...folds(uid,[148.5])]},{title:'',blocks:[txt(uid,pct(S,W),pct(S,H),pct(148.5-2*S,W),80,'예배 순서\n\n'+W_ORDER,3.6),txt(uid,pct(148.5+S,W),pct(S,H),pct(148.5-2*S,W),80,'교회 소식\n\n· 소식을 입력하세요',3.6),...folds(uid,[148.5])]}]});
for(const [id,nm,items] of [['program-worship','예배 순서지',[['예배로 부름',''],['찬송',''],['기도',''],['말씀',''],['설교',''],['축도','']]],['program-event','행사 프로그램',[['개회',''],['인사',''],['발표',''],['공연',''],['폐회','']]],['program-wedding','결혼식 순서지',[['개식',''],['신랑·신부 입장',''],['서약',''],['성혼 선언',''],['축가',''],['행진','']]],['program-memorial','추모예배 순서지',[['묵도',''],['찬송',''],['기도',''],['말씀',''],['추모',''],['축도','']]],['program-concert','공연·발표회 순서지',[['1부',''],['2부',''],['3부',''],['마침','']]]])
 add({id:id+'-a5',name:nm+' A5',product:'program',cat:'promo',desc:'제목·일시·장소·순서 목록',sheet:named('A5','portrait',12),print:'단면 인쇄 · 실제 크기(100%)',spec:spec({type:'program',size:[148,210],sizes:[[148,210]],orientation:'portrait',sides:1,safe:12}),
  pages:uid=>[{title:'',blocks:[txt(uid,0,2,100,10,nm.replace(/ 순서지$/,''),7,{align:'center',bold:true}),txt(uid,0,14,100,6,'2027.  .  .  ·  장소',3.4,{align:'center'}),txt(uid,8,26,84,58,order(items.map(([a])=>[a,'맡은 이'])),4,{align:'left'}),txt(uid,0,90,100,8,'기관명',3.6,{align:'center',bold:true})]}]});
add({id:'newsletter-a4',name:'소식지 A4',product:'newsletter',cat:'promo',desc:'제목·기사 2단·사진과 캡션 · 기관/선교 소식',sheet:named('A4','portrait',14),print:'단면 또는 양면 인쇄 · 여러 쪽은 페이지 추가',spec:spec({type:'newsletter',size:[210,297],sizes:[[210,297]],orientation:'portrait',sides:1,safe:14}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,0,100,9,'소식지 제목  ·  2027년  월호',7,{bold:true}),blk(uid,'image',0,12,100,32,{label:'대표 사진',border:false}),txt(uid,0,45,100,4,'사진 설명',2.8),txt(uid,0,52,48,46,'기사 제목\n\n기사 본문을 입력하세요.',3.6),txt(uid,52,52,48,46,'기사 제목\n\n기사 본문을 입력하세요.',3.6)]}]});
/* ---------- record templates (variants of note/planner pages) ---------- */
add({id:'worksheet-a4',name:'학습 활동지 A4',product:'worksheet',cat:'record',desc:'학습 목표·활동 칸·정리 질문 (가정·교회·개인 학습 공통)',sheet:named('A4','portrait',14),print:'단면 인쇄 · 여러 장은 인쇄 매수로',spec:spec({type:'worksheet',size:[210,297],sizes:[[210,297]],orientation:'portrait',sides:1,safe:14}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,0,70,7,'활동지 제목',6.5,{bold:true}),txt(uid,70,1,30,6,'이름 ____  날짜 ____',3.2,{align:'right'}),blk(uid,'box',0,10,100,10,{label:'학습 목표'}),blk(uid,'box',0,23,100,40,{label:'활동 1'}),blk(uid,'lines',0,66,100,32,{label:'정리하기',spacing:8})]}]});
add({id:'reading-log-a5',name:'독서 기록지 A5',product:'reading-log',cat:'record',desc:'책 정보·인상 깊은 문장·생각 정리',sheet:named('A5','portrait',12),print:'단면 인쇄 · 바인더용은 고급 설정에서 제본 여백',spec:spec({type:'record',size:[148,210],sizes:[[148,210]],orientation:'portrait',sides:1,safe:12}),
 pages:uid=>[{title:'',blocks:[blk(uid,'table',0,0,100,20,{label:'책 정보',rows:4,cols:2}),blk(uid,'lines',0,24,100,34,{label:'인상 깊은 문장',spacing:7}),blk(uid,'lines',0,62,100,36,{label:'생각 정리',spacing:7})]}]});
const habitText=(from,to)=>['날짜|습관 1|습관 2|습관 3|습관 4',...Array.from({length:to-from+1},(_,i)=>(from+i)+'||||')].join('\n');
add({id:'habit-a4',name:'습관 기록표 A4 (31일 · 습관 4개)',product:'habit',cat:'record',desc:'1~31일 × 습관 4개 체크 칸 · 두 표로 나눠 한 장에',sheet:named('A4','portrait',12),print:'단면 인쇄 · 한 달에 한 장',spec:spec({type:'record',size:[210,297],sizes:[[210,297]],orientation:'portrait',sides:1,safe:12}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,0,100,6,'습관 기록표  ·  2027년   월',5.5,{bold:true}),blk(uid,'table',0,8,49,90,{label:'',rows:17,cols:5,text:habitText(1,16)}),blk(uid,'table',51,8,49,90,{label:'',rows:16,cols:5,text:habitText(17,31)})]}]});
add({id:'reading-plan-a4',name:'성경통독표 A4 (날짜·범위·확인)',product:'reading-plan',cat:'record',desc:'날짜·읽을 범위·확인·메모 칸 · 통독 계획을 직접 채우는 범용 표',sheet:named('A4','portrait',12),print:'단면 인쇄',spec:spec({type:'record',size:[210,297],sizes:[[210,297]],orientation:'portrait',sides:1,safe:12}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,0,100,6,'성경통독표',6,{bold:true}),blk(uid,'table',0,8,100,90,{label:'',rows:20,cols:4,text:'날짜|읽을 범위|확인|메모'})]}]});
add({id:'binder-index-a4',name:'바인더 인덱스 A4',product:'binder-index',cat:'record',desc:'섹션 목록과 쪽 번호 · 첫 장 차례용',sheet:named('A4','portrait',16),print:'단면 인쇄 · 바인더 여백은 고급 설정',spec:spec({type:'record',size:[210,297],sizes:[[210,297]],orientation:'portrait',sides:1,safe:16}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,0,100,8,'INDEX',7,{bold:true,family:'serif'}),blk(uid,'table',0,12,100,86,{label:'',rows:14,cols:3,text:'번호|섹션|쪽'})]}]});
add({id:'divider-a4',name:'구분지 A4',product:'divider',cat:'record',desc:'섹션 제목이 큰 바인더 구분 페이지',sheet:named('A4','portrait',18),print:'단면 인쇄 · 두꺼운 용지 권장',spec:spec({type:'record',size:[210,297],sizes:[[210,297]],orientation:'portrait',sides:1,safe:18}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,38,100,14,'섹션 제목',14,{align:'center',bold:true}),txt(uid,0,56,100,8,'설명',4.4,{align:'center'})]}]});
add({id:'invitation-a6',name:'초대장 A6 (한 장)',product:'invitation',cat:'heart',desc:'행사명·일시·장소·초대 문구',sheet:named('A6','portrait',8),print:'단면 인쇄 · 두꺼운 용지 · 여러 장은 A4에 4장 배열',impose:IMP(false,{on:false}),spec:spec({type:'card',size:[105,148],sizes:[[105,148]],orientation:'portrait',sides:1,safe:8}),
 pages:uid=>[{title:'',blocks:[txt(uid,0,8,100,10,'Invitation',6,{align:'center',bold:true,family:'serif'}),txt(uid,4,24,92,30,'초대 문구를 입력하세요',4,{align:'center'}),txt(uid,4,62,92,26,'일시  2027.  .  .\n장소',3.8,{align:'center'})]}]});
/* product menu entries (one per product; templates = its layouts) */
const PRODUCTS=(()=>{const seen=new Map();for(const l of L)if(!seen.has(l.product))seen.set(l.product,{id:l.product,title:l.name.replace(/\s*[0-9]+[×x][0-9]+.*$|\s+A[3-6].*$|\s*\(.*$|\s+(한 장형|반접이형).*$/,'').trim(),desc:'',kind:'layout',group:l.product,cat:l.cat,count:0});
 for(const l of L){const p=seen.get(l.product);p.count++}
 const T={bookmark:'책갈피',namecard:'명함','gift-tag':'선물 태그',exlibris:'장서표',label:'라벨',sticker:'스티커',ticket:'티켓·초대권',poster:'포스터',flyer:'전단지',notice:'안내문',tent:'탁상 안내판',brochure:'브로셔',bulletin:'주보',program:'순서지',newsletter:'소식지',worksheet:'학습 활동지','reading-log':'독서 기록지',habit:'습관 기록표','reading-plan':'성경통독표','binder-index':'바인더 인덱스',divider:'구분지',invitation:'초대장',award:'상장',completion:'수료증',thanks:'감사장',appointment:'임명장',certificate:'인증서','word-card':'말씀 카드','study-card':'학습 카드','memory-card':'암송 카드','prayer-card':'기도 카드','encourage-card':'격려 카드','pledge-card':'신앙 서약 카드'};
 return Object.freeze([...seen.values()].map(p=>Object.freeze({...p,title:T[p.id]||p.title,desc:L.filter(l=>l.product===p.id).map(l=>l.name.replace(T[p.id]||'','').trim()).filter(Boolean).slice(0,3).join(' · ')||L.find(l=>l.product===p.id).desc})))})();
/* text safety: shrink placeholder text that would not fit its box (same rule as the PDF check: 2 mm padding,
   line height 1.55 × font). Estimated with conservative glyph widths so the real measurement passes. */
const glyphW=(ch,f)=>/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3\u4e00-\u9fff]/.test(ch)?f*1.02:/[A-Z0-9○]/.test(ch)?f*.68:ch===' '?f*.3:f*.56;
function needH(text,f,w){let lines=0;for(const para of String(text).split('\n')){const wd=[...para].reduce((a,c)=>a+glyphW(c,f),0);lines+=Math.max(1,Math.ceil(wd/(w*.92)))}return lines*f*1.55}
function fitPages(l,pages){const [W,H]=LC.sheetWH(l.sheet).map(Number);const [w0,h0]=l.sheet.orientation==='landscape'?[Math.max(W,H),Math.min(W,H)]:[Math.min(W,H),Math.max(W,H)];const cw=w0-l.sheet.ml-l.sheet.mr,ch=h0-l.sheet.mt-l.sheet.mb;
 for(const pg of pages)for(const q of pg.blocks){if(q.type!=='text'||!q.text)continue;if(q.padding==null&&Math.min(cw,ch)<70)q.padding=.8;const pad=q.padding??2,bw=q.w/100*cw-2*pad,bh=q.h/100*ch-2*pad;let f=q.font;while(f>1.8&&(needH(q.text,f,bw)>bh||f*1.55>bh))f=+(f-.1).toFixed(2);q.font=f}return pages}
let registered=false;function registerAll(){if(registered||!LC||!LC.register)return;for(const l of L)if(!LC.byId(l.id))LC.register({...l,pages:uid=>fitPages(l,l.pages(uid))});registered=true}
/* catalog: existing products + new ones, grouped by purpose; nothing unimplemented is listed */
function catalog(existing=[]){const all=[...existing.map(p=>({...p,cat:p.cat||EXISTING_CAT[p.id]||'record'})),...PRODUCTS];return CATS.map(c=>({...c,products:all.filter(p=>p.cat===c.id)})).filter(c=>c.products.length)}
registerAll();
const api={CATS,PRODUCTS,LAYOUTS:L,catalog,registerAll,EXISTING_CAT};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBPrintProducts=api;
})(typeof globalThis!=='undefined'?globalThis:this);
