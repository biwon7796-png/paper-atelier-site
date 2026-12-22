/* PA-PROFESSIONAL-TEMPLATE-QUALITY-UPGRADE-01 — 완성형 디자인 인쇄물 (Signature Designs v2).
   Every template is a finished piece: wording, image, type pairing, colour and spacing are set; the user changes only
   names, words, dates and photos. Templates are built from
     • the 12 approved signature collections (each with its own type pairing, palette, ornament set and spacing), and
     • 12 layout recipes (full image, asymmetric editorial, centred type, botanical, watermark, classic frame, split,
       whitespace, collage, monogram, texture, photo+type),
   and are registered as ordinary layouts (NBLetterCard.register), so the same editor, print, PDF and PNG paths apply.
   Images: built-in library only. JDAL / captain-approved AI assets are design-approved but their commercial rights are
   not confirmed — a template using them is marked "판매용 HOLD". Free-stock / public-domain images are marked as such.
   Wording is original sample text; names, dates, places are placeholders (○○). Effects such as emboss, gold foil or
   letterpress are printed as a visual impression only — no physical finishing is implied. */
(function(root){
'use strict';
const LC=root.NBLetterCard||(typeof require==='function'?require('./letter-card.js'):null);
const D=root.NBDecoration||(typeof require==='function'?require('./decorations.js'):null);
const PP=root.NBPrintProducts||(typeof require==='function'?require('./print-products.js'):null);
function G(W,H,m){const cw=W-2*m,ch=H-2*m,r=v=>+v.toFixed(3);return (x,y,w,h)=>({x:r((x-m)/cw*100),y:r((y-m)/ch*100),w:r(w/cw*100),h:r(h/ch*100)})}
const base=(uid,type,g,extra)=>({id:uid(),type,...g,label:'',text:'',font:3.5,...extra});
const T=(uid,g,text,font,o={})=>base(uid,'text',g,{text,font,border:false,bg:'transparent',padding:o.padding??0.6,...o});
const BOX=(uid,g,bg,o={})=>base(uid,'box',g,{bg,border:false,...o});
const LINES=(uid,g,spacing,color,o={})=>base(uid,'lines',g,{spacing,borderColor:color,border:false,field:o.field||'lines'});
const IMG=(uid,g,asset,o={})=>base(uid,'asset',g,{asset:{id:asset},fit:o.fit||'cover',posX:o.posX??50,posY:o.posY??50,opacity:o.opacity??1,...(o.field===null?{}:{field:o.field||'photo'})});
function FOLD(uid,xmm,W){if(!D)return null;const q=D.create('fold-v',uid,[100,100],{});Object.assign(q,{x:+(xmm/W*100-1).toFixed(3),y:0,w:2,h:100});if(q.decoration.scope)q.decoration.scope='content';return q}
function FOLDH(uid,ymm,H){if(!D)return null;let q;try{q=D.create('fold-h',uid,[100,100],{})}catch(e){return null}if(!q)return null;Object.assign(q,{x:0,y:+(ymm/H*100-1).toFixed(3),w:100,h:2});if(q.decoration&&q.decoration.scope)q.decoration.scope='content';return q}
const sheet=(size,orientation,m,w,h)=>Object.freeze({size,orientation,mt:m,mb:m,ml:m,mr:m,gutter:0,mirror:false,numbering:false,...(w?{w,h}:{})});
const custom=(w,h,o)=>sheet('custom',o||(w>=h?'landscape':'portrait'),0,w,h);

/* ---------------- images ---------------- */
const A={
 /* JDAL & captain (design-approved, commercial rights not confirmed) */
 goldBranch:'lib-jda-gld-000001-df58f7f8',goldCorner:'lib-jda-gld-000002-3719bca4',
 lilyEmboss:'lib-jda-emb-000001-e685eb63',cotton:'lib-jda-tex-000001-1791ea9f',butterfly:'lib-jda-emb-000002-7627ca1b',wreathFrame:'lib-pa-cpt-015-f9bf069f',warmCotton:'lib-pa-cpt-006-7e75c97d',
 hydrangea:'lib-jda-bot-000001-7add8ad9',roseCorner:'lib-jda-bot-000002-a38b937c',peony:'lib-jda-bot-000003-7eacd03f',wildflower:'lib-jda-bot-000004-f894fdbf',fern:'lib-pa-cpt-003-25a54f6f',
 lavender:'lib-jda-bkg-000001-ccd7fdbb',moonSeal:'lib-jda-wax-000001-703ef57c',stardust:'lib-jda-lgt-000001-00c3a757',moonCloud:'lib-pa-cpt-010-1b467fdb',blueRibbon:'lib-pa-cpt-002-3eff810b',
 eucalyptus:'lib-jda-bot-000005-9841aff8',linen:'lib-jda-tex-000002-3c71ea7a',ginkgo:'lib-pa-cpt-001-e83ff62f',
 roseRibbon:'lib-jda-rlp-000001-a964fa49',lace:'lib-jda-rlp-000002-e065551b',burgundySeal:'lib-jda-wax-000002-5995432c',pearl:'lib-jda-rlp-000003-8b33715f',
 wcMeadow:'lib-jda-wat-000001-4a19df5f',wcLake:'lib-jda-wat-000002-48f5e037',wcSummer:'lib-jda-nat-000005-5b32b93b',wcWinter:'lib-jda-nat-000004-65d6a423',
 holly:'lib-jda-nat-000001-65854dbe',lilyOlive:'lib-jda-sac-000001-c6169194',
 daisy:'lib-jda-bot-000006-3e3997fc',gingham:'lib-jda-pat-000001-8b6e5e06',balloons:'lib-jda-stk-000001-7139580d',
 /* free-stock photos & public-domain paintings */
 river:'lib-pa-photo-0ff4179277-7e05d956',lily:'lib-pa-easter-p11655963-512a3c64',lilies:'lib-pa-easter-p15312442-49e9eadd',riverside:'lib-pa-photo-e75c8f650e-61a0f473',
 wreath:'lib-pa-advent-p41136832-2a2d7550',lantern:'lib-pa-christmas-p6058256-e7e5d853',manger:'lib-pa-christmas-p29062900-2e298513',pyramid:'lib-pa-christmas-p41415666-04db9533',
 adoration:'lib-pa-christmas-art1-a431a4d4',angelus:'lib-pa-thanksgiving-art2-6c7aaccf',dove:'lib-pa-pentecost-p33978515-4bbeee55',meadow:'lib-pa-photo-f11c67db34-4c7a06ad',
 monet:'lib-pa-photo-14809c912a-3cf1f0b6',renoir:'lib-pa-photo-c70ebe0016-bb264039'};

/* ---------------- the 12 approved collections: each is a whole design language ---------------- */
const S={
 'modern-luxury':{name:'Modern Luxury',ko:'모던 럭셔리',t:'myeongjo',b:'gothic',a:'garamond',bg:'#f6f2ea',ink:'#1f1e1b',soft:'#6f6a60',acc:'#a8874f',line:'#d9cfbd',lang:'금빛 가는 선, 큰 현대 명조, 넓은 여백'},
 'pure-emboss':{name:'Pure Emboss',ko:'퓨어 엠보스',t:'myeongjo',b:'myeongjo',a:'garamond',bg:'#fbfaf7',ink:'#3c3b38',soft:'#857f76',acc:'#9d968a',line:'#e2ded6',lang:'흰 바탕 위 흰 양각의 인상, 조용하고 작은 글자'},
 'botanical-art':{name:'Botanical Art',ko:'보태니컬 아트',t:'myeongjo',b:'myeongjo',a:'script',bg:'#fffdf8',ink:'#3b3a35',soft:'#7c766b',acc:'#b5636b',line:'#eadcd4',lang:'섬세한 식물 세밀화, 가운데 정렬 고전 구성'},
 'dreamy-light':{name:'Dreamy Light',ko:'드리미 라이트',t:'batang',b:'batang',a:'script',bg:'#f2f0f8',ink:'#353857',soft:'#6f7298',acc:'#8b8fc7',line:'#d9d8ea',lang:'부드러운 빛, 라벤더 밤하늘, 떠 있는 글자'},
 'nordic-minimal':{name:'Nordic Minimal',ko:'노르딕 미니멀',t:'gothic',b:'gothic',a:'garamond',bg:'#f6f6f3',ink:'#2f3430',soft:'#737a74',acc:'#7d8f7a',line:'#d6dcd5',lang:'격자와 여백, 작은 산세리프, 식물 하나'},
 'romantic-atelier':{name:'Romantic Atelier',ko:'로맨틱 아틀리에',t:'myeongjo',b:'myeongjo',a:'script',bg:'#fbf4f1',ink:'#4a3033',soft:'#8a6a6d',acc:'#a35a63',line:'#ecd8d6',lang:'레이스·리본, 따뜻한 장미색, 필기체 포인트'},
 'artistic-watercolor':{name:'Artistic Watercolor',ko:'아티스틱 수채화',t:'batang',b:'batang',a:'garamond',bg:'#fbfaf6',ink:'#33403f',soft:'#66777a',acc:'#5f8a8b',line:'#d8e2e1',lang:'크게 쓰는 수채 풍경, 자연스러운 가장자리, 차분한 바탕체'},
 'classic-monogram':{name:'Classic Monogram',ko:'클래식 모노그램',t:'garamond',b:'myeongjo',a:'garamond',bg:'#f5f1e8',ink:'#23314a',soft:'#5b6479',acc:'#8a6a35',line:'#d8cfbd',lang:'이니셜, 대칭 고전 액자, 네이비와 브론즈'},
 'vintage-letterpress':{name:'Vintage Letterpress',ko:'빈티지 레터프레스',t:'gothic',b:'myeongjo',a:'garamond',bg:'#efe8da',ink:'#2a2522',soft:'#6b6158',acc:'#9b3d2e',line:'#cbbfa9',lang:'굵은 활자 블록, 괘선과 별, 먹빛 붉은 포인트 (활판 인쇄의 시각 인상)'},
 'sacred-christmas':{name:'Sacred Christmas',ko:'세이크리드 크리스마스',t:'myeongjo',b:'myeongjo',a:'script',bg:'#f8f4ec',ink:'#3a2622',soft:'#7a6458',acc:'#7a2f33',line:'#e3d6c6',lang:'경건한 성탄, 촛불, 와인색과 짙은 초록'},
 'gentle-pastel':{name:'Gentle Pastel',ko:'젠틀 파스텔',t:'dodum',b:'dodum',a:'pen',bg:'#fdf8ef',ink:'#4a4540',soft:'#857c72',acc:'#d98580',line:'#efe1d2',lang:'둥근 글꼴, 파스텔 면, 친근한 구성'},
 'elegant-black':{name:'Elegant Black',ko:'엘레강트 블랙',t:'myeongjo',b:'gothic',a:'garamond',bg:'#151515',ink:'#f2efe8',soft:'#c4bdaf',acc:'#cdb88f',line:'#3a3834',dark:true,lang:'검은 면, 아이보리 글자, 가는 샴페인 선'}};

/* ---------------- layout recipes (front of a card / face of a postcard) ----------------
   p = panel {x,y,w,h} in mm on the sheet; c = content; s = collection style. Each returns blocks. */
const R={
 'full-image':(u,g,p,c,s)=>[IMG(u,g(p.x,p.y,p.w,p.h),c.img,{posX:c.posX,posY:c.posY}),BOX(u,g(p.x+p.w*.08,p.y+p.h*.66,p.w*.84,p.h*.26),s.dark?'rgba(21,21,21,.86)':'rgba(255,255,255,.9)'),
  T(u,g(p.x+p.w*.12,p.y+p.h*.685,p.w*.76,p.h*.13),c.title,c.tf||p.w*.07,{family:s.t,color:s.ink,align:'left',field:'title',bold:true}),T(u,g(p.x+p.w*.12,p.y+p.h*.815,p.w*.76,p.h*.08),c.sub,p.w*.032,{family:s.b,color:s.soft,align:'left',field:'sub'})],
 'asym-editorial':(u,g,p,c,s)=>[T(u,g(p.x+p.w*.1,p.y+p.h*.08,p.w*.8,p.h*.08),c.en||'',c.enF||p.w*.04,{family:s.a,color:s.acc}),T(u,g(p.x+p.w*.1,p.y+p.h*.15,p.w*.8,p.h*.22),c.title,c.tf||p.w*.085,{family:s.t,color:s.ink,bold:true,leading:1.25,field:'title'}),
  BOX(u,g(p.x+p.w*.1,p.y+p.h*.39,p.w*.14,.6),s.acc),T(u,g(p.x+p.w*.1,p.y+p.h*.41,p.w*.62,p.h*.1),c.sub,p.w*.032,{family:s.b,color:s.soft,leading:1.6,field:'sub'}),
  IMG(u,g(p.x+p.w*.36,p.y+p.h*.52,p.w*.64,p.h*.48),c.img,{posX:c.posX,posY:c.posY,fit:c.fit||'cover',...(c.imgField===null?{field:null}:{})})],
 'centered-type':(u,g,p,c,s)=>[...(c.orn?[IMG(u,g(p.x+p.w*(1-(c.ornW||.4))/2,p.y+p.h*(c.ornY||.15),p.w*(c.ornW||.4),p.h*(c.ornH||.18)),c.orn,{fit:'contain',field:null})]:[]),...(c.rules?[BOX(u,g(p.x+p.w*.12,p.y+p.h*.31,p.w*.76,.9),s.ink),BOX(u,g(p.x+p.w*.12,p.y+p.h*.31+1.6,p.w*.76,.3),s.ink),BOX(u,g(p.x+p.w*.12,p.y+p.h*.585,p.w*.76,.3),s.ink),BOX(u,g(p.x+p.w*.12,p.y+p.h*.585+1,p.w*.76,.9),s.ink)]:[]),T(u,g(p.x+p.w*.06,p.y+p.h*.35,p.w*.88,p.h*.22),c.title,c.tf||p.w*.09,{family:s.t,color:s.ink,align:'center',bold:true,leading:1.3,field:'title'}),
  ...(c.rules?[]:[BOX(u,g(p.x+p.w*.44,p.y+p.h*.6,p.w*.12,.5),s.acc)]),T(u,g(p.x+p.w*.08,p.y+p.h*.63,p.w*.84,p.h*.08),c.sub,p.w*.034,{family:s.b,color:s.soft,align:'center',field:'sub'}),
  T(u,g(p.x+p.w*.1,p.y+p.h*.84,p.w*.8,p.h*.08),c.en||'',c.enF||p.w*.05,{family:s.a,color:s.acc,align:'center'})],
 'botanical':(u,g,p,c,s)=>[IMG(u,g(p.x+p.w*.14,p.y+p.h*.07,p.w*.72,p.h*.5),c.orn,{fit:'contain',field:null}),T(u,g(p.x+p.w*.08,p.y+p.h*.59,p.w*.84,p.h*.14),c.title,c.tf||p.w*.08,{family:s.t,color:s.ink,align:'center',field:'title'}),
  T(u,g(p.x+p.w*.1,p.y+p.h*.73,p.w*.8,p.h*.1),c.en||'',p.w*.06,{family:s.a,color:s.acc,align:'center'}),T(u,g(p.x+p.w*.1,p.y+p.h*.85,p.w*.8,p.h*.08),c.sub,p.w*.032,{family:s.b,color:s.soft,align:'center',field:'sub'})],
 'watermark':(u,g,p,c,s)=>[IMG(u,g(p.x+p.w*.05,p.y+p.h*.16,p.w*.9,p.h*.66),c.orn,{fit:'contain',opacity:.18,field:null}),T(u,g(p.x+p.w*.08,p.y+p.h*.38,p.w*.84,p.h*.16),c.title,c.tf||p.w*.085,{family:s.t,color:s.ink,align:'center',field:'title'}),
  T(u,g(p.x+p.w*.1,p.y+p.h*.55,p.w*.8,p.h*.1),c.en||'',p.w*.06,{family:s.a,color:s.acc,align:'center'}),T(u,g(p.x+p.w*.1,p.y+p.h*.86,p.w*.8,p.h*.08),c.sub,p.w*.032,{family:s.b,color:s.soft,align:'center',field:'sub'})],
 'classic-frame':(u,g,p,c,s)=>[BOX(u,g(p.x+6,p.y+6,p.w-12,p.h-12),'transparent',{border:true,borderColor:s.acc,lineWidth:.35}),BOX(u,g(p.x+8,p.y+8,p.w-16,p.h-16),'transparent',{border:true,borderColor:s.acc,lineWidth:.18}),
  ...(c.img?[IMG(u,g(p.x+p.w*.18,p.y+p.h*.12,p.w*.64,p.h*.42),c.img,{posX:c.posX,posY:c.posY,field:c.fixedImg?'photo-fixed':'photo'})]:[]),
  T(u,g(p.x+p.w*.12,p.y+p.h*.56,p.w*.76,p.h*.07),c.en||'',p.w*.04,{family:s.a,color:s.acc,align:'center'}),T(u,g(p.x+p.w*.1,p.y+p.h*.63,p.w*.8,p.h*.14),c.title,c.tf||p.w*.068,{family:s.t,color:s.ink,align:'center',field:'title'}),
  T(u,g(p.x+p.w*.14,p.y+p.h*.78,p.w*.72,p.h*.1),c.sub,Math.max(3,p.w*.028),{family:s.b,color:s.soft,align:'center',leading:1.5,field:'sub'})],
 'split':(u,g,p,c,s)=>[BOX(u,g(p.x,p.y,p.w,p.h*.46),c.block||s.acc),T(u,g(p.x+p.w*.1,p.y+p.h*.09,p.w*.8,p.h*.07),c.en||'',p.w*.042,{family:s.a,color:'#ffffff'}),
  T(u,g(p.x+p.w*.1,p.y+p.h*.17,p.w*.8,p.h*.22),c.title,c.tf||p.w*.085,{family:s.t,color:'#ffffff',bold:true,leading:1.25,field:'title'}),IMG(u,g(p.x,p.y+p.h*.46,p.w,p.h*.42),c.img,{posX:c.posX,posY:c.posY}),
  T(u,g(p.x+p.w*.1,p.y+p.h*.9,p.w*.8,p.h*.07),c.sub,p.w*.032,{family:s.b,color:s.soft,field:'sub'})],
 'whitespace':(u,g,p,c,s)=>[...(c.orn?[IMG(u,g(p.x+p.w*.56,p.y+p.h*.07,p.w*.34,p.h*.34),c.orn,{fit:'contain',field:null})]:[]),T(u,g(p.x+p.w*.1,p.y+p.h*.66,p.w*.8,p.h*.16),c.title,c.tf||p.w*.07,{family:s.t,color:s.ink,leading:1.3,field:'title'}),
  T(u,g(p.x+p.w*.1,p.y+p.h*.83,p.w*.8,p.h*.08),c.sub,p.w*.034,{family:s.b,color:s.soft,field:'sub'})],
 'collage':(u,g,p,c,s)=>[IMG(u,g(p.x+p.w*.08,p.y+p.h*.07,p.w*.5,p.h*.36),c.imgs[0],{field:'photo'}),IMG(u,g(p.x+p.w*.6,p.y+p.h*.07,p.w*.32,p.h*.17),c.imgs[1],{field:'photo2'}),IMG(u,g(p.x+p.w*.6,p.y+p.h*.26,p.w*.32,p.h*.17),c.imgs[2],{field:'photo3'}),
  T(u,g(p.x+p.w*.08,p.y+p.h*.5,p.w*.84,p.h*.18),c.title,c.tf||p.w*.08,{family:s.t,color:s.ink,bold:true,leading:1.25,field:'title'}),BOX(u,g(p.x+p.w*.08,p.y+p.h*.7,p.w*.14,.6),s.acc),
  T(u,g(p.x+p.w*.08,p.y+p.h*.73,p.w*.84,p.h*.1),c.sub,p.w*.032,{family:s.b,color:s.soft,leading:1.6,field:'sub'})],
 'monogram':(u,g,p,c,s)=>{const r=p.w*.42;return [BOX(u,g(p.x+(p.w-r)/2,p.y+p.h*.12,r,r),'transparent',{border:true,borderColor:s.acc,lineWidth:.35,round:r/2}),BOX(u,g(p.x+(p.w-r)/2+1.6,p.y+p.h*.12+1.6,r-3.2,r-3.2),'transparent',{border:true,borderColor:s.acc,lineWidth:.15,round:(r-3.2)/2}),
  T(u,g(p.x+(p.w-r)/2,p.y+p.h*.12+r*.25,r,r*.5),c.mono,r*.25,{family:s.t,color:s.ink,align:'center',field:'mono'}),
  T(u,g(p.x+p.w*.06,p.y+p.h*.56,p.w*.88,p.h*.11),c.title,c.tf||p.w*.056,{family:s.b,color:s.ink,align:'center',field:'title'}),BOX(u,g(p.x+p.w*.42,p.y+p.h*.69,p.w*.16,.4),s.acc),
  T(u,g(p.x+p.w*.1,p.y+p.h*.72,p.w*.8,p.h*.13),c.sub,p.w*.032,{family:s.b,color:s.soft,align:'center',leading:1.6,field:'sub'})]},
 'texture':(u,g,p,c,s)=>[IMG(u,g(p.x,p.y,p.w,p.h),c.tex,{field:null}),IMG(u,g(p.x+p.w*.22,p.y+p.h*.12,p.w*.56,p.h*.36),c.orn,{fit:'contain',field:null}),
  T(u,g(p.x+p.w*.08,p.y+p.h*.54,p.w*.84,p.h*.14),c.title,c.tf||p.w*.075,{family:s.t,color:s.ink,align:'center',field:'title'}),T(u,g(p.x+p.w*.1,p.y+p.h*.68,p.w*.8,p.h*.08),c.en||'',p.w*.04,{family:s.a,color:s.soft,align:'center'}),
  T(u,g(p.x+p.w*.1,p.y+p.h*.85,p.w*.8,p.h*.08),c.sub,p.w*.032,{family:s.b,color:s.soft,align:'center',field:'sub'})],
 'photo-type':(u,g,p,c,s)=>[IMG(u,g(p.x,p.y,p.w,p.h*.72),c.img,{posX:c.posX,posY:c.posY,field:c.fixedImg?'photo-fixed':'photo'}),BOX(u,g(p.x+p.w*.06,p.y+p.h*.6,p.w*.88,p.h*.31),s.bg),
  T(u,g(p.x+p.w*.08,p.y+p.h*.62,p.w*.84,p.h*.14),c.title,c.tf||p.w*.08,{family:s.a==='script'?'script':s.t,color:s.acc,align:'center',field:'title'}),T(u,g(p.x+p.w*.1,p.y+p.h*.77,p.w*.8,p.h*.1),c.sub,p.w*.034,{family:s.b,color:s.soft,align:'center',leading:1.5,field:'sub'})]};
const LAYOUT_NAMES={'full-image':'전체 이미지형','asym-editorial':'비대칭 에디토리얼형','centered-type':'중앙 타이포그래피형','botanical':'보태니컬 일러스트형','watermark':'미니멀 워터마크형','classic-frame':'클래식 프레임형','split':'분할형','whitespace':'여백 중심형','collage':'이미지 콜라주형','monogram':'모노그램형','texture':'텍스처 중심형','photo-type':'사진·타이포 결합형'};
const Q='○○';const DS=[];const EXTRA_LABEL={photo2:'사진 2',photo3:'사진 3',mono:'이니셜',verse:'말씀 한 구절',photo:'사진',guide:'안내 상자'};
/* every editable field placed in the design is listed in the form (labels for extra photos / initials are generic) */
const def=o=>{const keys=[...new Set(o.pages(()=>'x').flatMap(p=>p.blocks.filter(b=>b&&b.field).map(b=>b.field)))];const have=new Set(o.fields.map(f=>f[0]));
 const fields=[...o.fields.filter(([k])=>keys.includes(k)),...keys.filter(k=>!have.has(k)&&EXTRA_LABEL[k]).map(k=>[k,EXTRA_LABEL[k]])];DS.push(Object.freeze({...o,fields}));return o};

/* restrained signature mark on the back of a card, one per collection (watercolour has none: the front already speaks) */
const BACK_ORN={'modern-luxury':{asset:A.goldBranch},'pure-emboss':{asset:A.lilyEmboss,op:.7},'botanical-art':{asset:A.fern},'dreamy-light':{asset:A.moonSeal,op:.85},
 'nordic-minimal':{asset:A.ginkgo},'romantic-atelier':{asset:A.roseRibbon},'artistic-watercolor':null,'classic-monogram':{text:'P·A',fam:'garamond',f:6},
 'vintage-letterpress':{text:'★',f:6},'sacred-christmas':{asset:A.holly},'gentle-pastel':{asset:A.daisy},'elegant-black':{rule:true}};
/* ---------------- cards (A5 landscape, folded to 105×148, side fold: no 180° rotation needed) ---------------- */
const CARD=sheet('A5','landscape',0);
function card(o){const s=S[o.col];return {id:o.id,name:o.name,product:'card',kind:o.kind,collection:s.name,col:o.col,layout:o.layout,mood:o.mood,occasion:o.occasion,desc:o.desc,sheet:CARD,spread:true,
 print:'양면 인쇄 · 짧은 쪽 넘김(가로 A5) · 가운데 접는 선을 따라 반 접기 · 옆으로 여는 카드라 뒷면 180° 회전 불필요 · 두꺼운 용지 권장',
 fields:[['title','앞면 제목'],['sub','앞면 작은 글'],...(o.layout==='monogram'?[['mono','이니셜']]:[]),['verse','안쪽 왼쪽 글'],['to','받는 분'],['message','안쪽 메시지'],...(o.info?[['info','안내 (일시·장소)']]:[]),['from','보내는 이'],...(o.noPhoto?[]:[['photo','앞면 사진']])],
 pages:u=>{const g=G(210,148,0),panel=x=>BOX(u,g(x,0,105,148),s.bg);const front=R[o.layout](u,g,{x:105,y:0,w:105,h:148},o.c,s);
  const bo=o.backOrn===false?null:BACK_ORN[o.col];
  const back=[...(bo&&bo.asset?[IMG(u,g(40.5,104,24,18),bo.asset,{fit:'contain',opacity:bo.op||.9,field:null})]:[]),...(bo&&bo.text?[T(u,g(27.5,106,50,14),bo.text,bo.f||6,{family:bo.fam||s.t,color:s.acc,align:'center'})]:[]),...(bo&&bo.rule?[BOX(u,g(46.5,121,12,.4),s.acc)]:[]),
   T(u,g(15,126,75,8),o.c.backMark||'마음을 담아',3.1,{family:s.a==='script'||s.a==='pen'?'garamond':s.a,color:s.soft,align:'center'})];
  const io=o.c.insideOrn;const inside=[...(io?[IMG(u,g(30,22,45,40),io,{fit:'contain',field:null})]:[]),
   T(u,g(12,io?68:54,81,34),o.c.verse,3.8,{family:s.b,color:s.acc,align:'center',leading:1.9,field:'verse'}),
   T(u,g(116,18,82,9),o.c.to,4.2,{family:s.t,color:s.ink,field:'to'}),BOX(u,g(116,29,16,.5),s.acc),
   ...(o.info?[T(u,g(116,35,82,50),o.c.message,3.5,{family:s.b,color:s.ink,leading:2,field:'message'}),BOX(u,g(116,90,82,26),s.dark?'#232323':'rgba(0,0,0,.035)'),T(u,g(120,93,74,20),o.c.info,3.3,{family:s.b,color:s.ink,leading:1.7,field:'info'})]
     :[T(u,g(116,35,82,80),o.c.message,3.6,{family:s.b,color:s.ink,leading:2.05,field:'message'})]),
   T(u,g(128,121,70,9),o.c.from,3.7,{family:s.b,color:s.soft,align:'right',field:'from'})];
  return [{title:'',blocks:[panel(0),panel(105),...back,...front,FOLD(u,105,210)].filter(Boolean)},{title:'',blocks:[panel(0),panel(105),...inside,FOLD(u,105,210)].filter(Boolean)}]}}}
def(card({id:'sig-card-thanks-botanical',name:'수국 감사 카드',kind:'감사 카드',col:'botanical-art',layout:'botanical',mood:'우아한',occasion:['감사','스승의 날','어버이날'],desc:'분홍 수국 세밀화 아래 정갈한 명조 제목',noPhoto:true,
 c:{orn:A.hydrangea,title:'고맙습니다',en:'Thank you',sub:'늘 고마운 마음을 담아',verse:'받은 마음은\n오래도록 남습니다.',to:Q+'님께',message:'늘 곁에서 마음을 써 주셔서 고맙습니다. 바쁜 날에도 먼저 안부를 묻고, 힘든 날에는 조용히 손을 내밀어 주신 덕분에 한 해를 잘 지나올 수 있었습니다.',from:Q+' 드림',insideOrn:A.fern}}));
def(card({id:'sig-card-thanks-emboss',name:'백합 양각 감사 카드',kind:'감사 카드',col:'pure-emboss',layout:'texture',mood:'정갈한',occasion:['감사','조문 답례'],desc:'코튼 종이 질감 위 백합 양각의 인상 · 흰 위에 흰색의 절제',noPhoto:true,
 c:{tex:A.cotton,orn:A.lilyEmboss,title:'감사합니다',en:'with gratitude',sub:Q+' 드림',verse:'조용한 마음으로\n감사를 전합니다.',to:Q+'님께',message:'보내 주신 마음과 정성에 깊이 감사드립니다. 그 따뜻함이 큰 힘이 되었습니다. 늘 평안하시기를 기도합니다.',from:Q+' 올림'}}));
def(card({id:'sig-card-congrats-luxury',name:'골드 라인 축하 카드',kind:'축하 카드',col:'modern-luxury',layout:'centered-type',mood:'고급스러운',occasion:['축하','승진','개업','결혼'],desc:'금빛 가지 하나와 큰 명조 제목 · 장식은 가늘게',noPhoto:true,
 c:{orn:A.goldBranch,ornW:.62,ornH:.2,ornY:.12,tf:11,enF:5.6,title:'축하합니다',sub:'새로운 출발을 진심으로 기뻐하며',en:'Congratulations',verse:'좋은 날의 기쁨이\n오래 머물기를.',to:Q+'님께',message:'새로운 출발을 진심으로 축하드립니다. 그동안 쌓아 오신 시간과 노력이 이렇게 빛나는 결실이 되었네요. 앞으로의 길에도 기쁨과 보람이 가득하시길 바랍니다.',from:Q+' 드림'}}));
def(card({id:'sig-card-congrats-letterpress',name:'활판 졸업 축하 카드',kind:'축하 카드',col:'vintage-letterpress',layout:'centered-type',mood:'단단한',occasion:['졸업','입학','축하'],desc:'굵은 고딕 블록과 별 장식 · 활판 인쇄의 인상(실제 압인 아님)',noPhoto:true,
 c:{title:'졸업을\n축하합니다',tf:9,rules:true,enF:5.4,sub:'★  CLASS OF 2027  ★',en:'well done',verse:'끝은 언제나\n새로운 시작입니다.',to:Q+'에게',message:'긴 시간 성실하게 걸어온 너를 정말 축하해. 이제 펼쳐질 새 길에서도 지금처럼 단단하고 너답게 나아가길 응원할게.',from:Q+'가'}}));
def(card({id:'sig-card-birthday-pastel',name:'풍선 생일 카드',kind:'생일 카드',col:'gentle-pastel',layout:'asym-editorial',mood:'밝은',occasion:['생일'],desc:'둥근 글꼴과 파스텔 풍선 · 왼쪽 정렬 큰 제목',noPhoto:true,
 c:{img:A.balloons,fit:'contain',imgField:null,tf:11,enF:5.4,title:'생일\n축하해요',en:'Happy Birthday',sub:'오늘은 온전히 당신의 날',verse:'태어나 줘서\n고마워요.',to:Q+'에게',message:'생일 정말 축하해! 올해도 네 곁에 좋은 사람들과 웃을 일이 가득하길 바라. 오늘만큼은 맛있는 것 먹고 마음껏 축하받자.',from:Q+'가'}}));
def(card({id:'sig-card-comfort-nordic',name:'유칼립투스 위로 카드',kind:'위로 카드',col:'nordic-minimal',layout:'whitespace',mood:'차분한',occasion:['위로','조문'],desc:'넓은 여백과 작은 잎 하나 · 낮은 목소리의 위로',noPhoto:true,
 c:{orn:A.eucalyptus,title:'당신의 곁에서',sub:'깊은 위로를 전합니다',verse:'말로 다 할 수 없는 마음을\n함께 나눕니다.',to:Q+'님께',message:'어떤 말로도 위로가 다 되지 않겠지만, 같은 마음으로 함께 슬퍼하고 기도합니다. 필요한 순간이 오면 언제든 곁에 있겠습니다.',from:Q+' 드림'}}));
def(card({id:'sig-card-cheer-watercolor',name:'호숫가 격려 카드',kind:'격려 카드',col:'artistic-watercolor',layout:'full-image',mood:'맑은',occasion:['격려','응원','수험'],desc:'아침 호수 수채화를 한 면 가득 · 제목 상자는 아래쪽에',
 c:{img:A.wcLake,title:'오늘도 힘내요',sub:'천천히, 그러나 멈추지 않고',verse:'당신의 걸음을\n응원합니다.',to:Q+'님께',message:'지금 걷는 길이 조금 버겁게 느껴질 때, 지나온 걸음을 한번 돌아보세요. 이미 충분히 잘해 오셨습니다. 늘 응원하고 있어요.',from:Q+' 드림'}}));
def(card({id:'sig-xmas-adoration',name:'목자들의 경배 성탄 카드',kind:'성탄 카드',col:'sacred-christmas',layout:'classic-frame',mood:'경건한',occasion:['성탄'],desc:'혼토르스트 〈목자들의 경배〉(1622, 퍼블릭 도메인)를 이중 액자에',noPhoto:true,
 c:{img:A.adoration,fixedImg:true,posY:45,en:'Gloria in excelsis Deo',title:'영광의 빛이 오신 날',sub:'헤라르트 반 혼토르스트, 〈목자들의 경배〉(1622)',verse:'어둠 속에 있던 이들이\n큰 빛을 보았습니다.',to:Q+'님께',message:'목자들이 들판에서 들은 기쁜 소식이 올해도 우리에게 들려옵니다. 그 빛이 가정에 오래 머물기를 기도합니다. 평안한 성탄과 소망 가득한 새해를 맞으세요.',from:Q+' 드림',insideOrn:A.holly}}));
def(card({id:'sig-xmas-silent',name:'고요한 밤 성탄 카드',kind:'성탄 카드',col:'sacred-christmas',layout:'photo-type',mood:'따뜻한',occasion:['성탄','연말'],desc:'대림절 촛불 사진 위에 필기체 성탄 인사',
 c:{img:A.wreath,posX:48,title:'Merry Christmas',sub:'평화가 함께하기를 빕니다',verse:'가장 낮은 곳에\n가장 큰 빛이 오셨습니다.',to:Q+'님께',message:'아기 예수님의 오심을 기뻐하는 성탄절입니다. 한 해 동안 베풀어 주신 사랑에 감사드리며, 새해에도 주님의 평화와 기쁨이 가득하시기를 기도합니다.',from:Q+' 드림'}}));
def(card({id:'sig-card-easter-split',name:'백합 부활절 카드',kind:'부활절 카드',col:'nordic-minimal',layout:'split',mood:'맑은',occasion:['부활절'],desc:'세이지 색 면과 흰 백합 사진의 상하 분할',
 c:{img:A.lilies,posY:40,block:'#7d8f7a',en:'Happy Easter',title:'다시 사신\n주님의 기쁨',tf:7.6,sub:'부활절의 소망을 함께 나눕니다',verse:'무덤은 비었고\n소망은 살아났습니다.',to:Q+'님께',message:'부활의 아침처럼 새로운 소망이 가정과 일터에 가득하기를 기도합니다. 다시 사신 주님의 기쁨을 함께 누리는 부활절 되세요.',from:Q+' 드림'}}));
def(card({id:'sig-card-newyear-black',name:'블랙 연하장',kind:'연하장',col:'elegant-black',layout:'centered-type',mood:'고급스러운',occasion:['새해','연말'],desc:'검은 바탕 위 아이보리 명조와 샴페인 선 하나',noPhoto:true,
 c:{title:'새해 복\n많이 받으세요',tf:7.4,sub:'2027년 새해를 맞이하며',en:'Happy New Year',verse:'새해에도 늘\n건강하고 평안하시기를.',to:Q+'님께',message:'지난 한 해 베풀어 주신 마음에 감사드립니다. 새해에는 더 많이 웃고, 더 자주 평안하시기를 바랍니다. 복된 한 해 되세요.',from:Q+' 드림',backMark:'2027'}}));
def(card({id:'sig-card-invite-monogram',name:'모노그램 초청장',kind:'초청장',col:'classic-monogram',layout:'monogram',mood:'고전적인',occasion:['초대','결혼','기념식'],desc:'이중 원형 이니셜 · 안쪽에 일시·장소 안내',info:true,noPhoto:true,
 c:{mono:'K & J',title:'소중한 자리에 초대합니다',sub:'함께 기뻐해 주시면\n더없는 기쁨이겠습니다',verse:'귀한 걸음으로\n자리를 빛내 주세요.',to:Q+'님께',message:'저희에게 뜻깊은 날을 함께 축하해 주시기를 정중히 청합니다. 오셔서 기쁨을 나누어 주세요.',info:'일시  2027년 5월 ○일(토) 오후 ○시\n장소  ○○홀 (○○시 ○○구)',from:Q+' · '+Q+' 드림'}}));
def(card({id:'sig-card-welcome-romantic',name:'장미 워터마크 환영 카드',kind:'환영 카드',col:'romantic-atelier',layout:'watermark',mood:'따뜻한',occasion:['환영','새가족'],desc:'은은한 장미 수채 워터마크와 필기체 영문',noPhoto:true,
 c:{orn:A.roseCorner,title:'환영합니다',en:'Welcome',sub:'함께하게 되어 기쁩니다',verse:'새로운 만남에\n감사합니다.',to:Q+'님께',message:'저희 공동체에 오신 것을 진심으로 환영합니다. 낯선 마음이 곧 편안함으로 바뀌도록 곁에서 돕겠습니다. 언제든 편히 말씀해 주세요.',from:Q+' 드림',insideOrn:A.roseRibbon}}));
def(card({id:'sig-card-dreamy-night',name:'달빛 안부 카드',kind:'격려 카드',col:'dreamy-light',layout:'texture',mood:'몽환적인',occasion:['안부','격려','위로'],desc:'라벤더 달빛 수채 배경과 밀랍 인장 · 떠 있는 바탕체 제목',noPhoto:true,
 c:{tex:A.lavender,orn:A.moonSeal,title:'오늘 밤도 평안하기를',tf:6.2,en:'good night',sub:Q+'에게',verse:'고요한 밤이\n당신을 쉬게 하기를.',to:Q+'에게',message:'요즘 많이 지치지는 않았는지 궁금했어요. 오늘 밤은 걱정을 내려놓고 푹 쉬었으면 좋겠어요. 늘 곁에서 응원할게요.',from:Q+'가'}}));

/* ---------------- letters (A5 portrait) — writing lines 8.5–9 mm, optional ---------------- */
function letter(o){const s=S[o.col];return {id:o.id,name:o.name,product:'letter',kind:'편지지',sub:o.type,collection:s.name,col:o.col,layout:o.layout,mood:o.mood,occasion:o.occasion,desc:o.desc,sheet:sheet('A5','portrait',0),lined:true,
 print:'단면 인쇄 · 실제 크기(100%) · 가정용 프린터의 인쇄되지 않는 가장자리(약 3–5mm)를 피해 글자와 줄은 안쪽 12mm부터 · 미색 모조지 100g 이상 권장',
 fields:[['greeting','첫 인사'],['sign','날짜·보내는 이']],
 pages:u=>{const g=G(148,210,0);return [{title:'',blocks:[BOX(u,g(0,0,148,210),s.bg),...o.blocks(u,g,s)]}]}}}
const writeLines=(u,g,s,y,h,sp=8.6)=>LINES(u,g(18,y,112,h),sp,s.line);
const signLine=(u,g,s,y=187)=>T(u,g(60,y,70,12),'20   .     .     .\n보내는 이',3.1,{family:s.b,color:s.soft,align:'right',leading:1.6,field:'sign'});
def(letter({id:'sig-letter-lace',name:'레이스 상단 편지지',type:'상단 장식형',col:'romantic-atelier',layout:'full-image',mood:'우아한',occasion:['안부','감사'],desc:'위쪽 레이스 띠와 필기체 머리글',
 blocks:(u,g,s)=>[IMG(u,g(0,12,148,24),A.lace,{posY:50,field:null}),T(u,g(18,40,112,12),'Dear,',6.4,{family:'script',color:s.acc}),T(u,g(18,52,112,9),'사랑하는 '+Q+'에게',4.1,{family:s.t,color:s.ink,field:'greeting'}),writeLines(u,g,s,64,118),signLine(u,g,s)]}));
def(letter({id:'sig-letter-emboss',name:'백합 워터마크 편지지',type:'은은한 워터마크형',col:'pure-emboss',layout:'watermark',mood:'정갈한',occasion:['안부','위로'],desc:'코튼 질감 위 가운데 백합 양각 워터마크 · 줄은 아주 옅게',
 blocks:(u,g,s)=>[IMG(u,g(0,0,148,210),A.cotton,{field:null}),IMG(u,g(24,62,100,92),A.lilyEmboss,{fit:'contain',opacity:.2,field:null}),T(u,g(18,18,112,9),'사랑하는 '+Q+'에게',4.1,{family:s.t,color:s.ink,field:'greeting'}),BOX(u,g(18,29,20,.4),s.acc),writeLines(u,g,s,36,146,9),signLine(u,g,s)]}));
def(letter({id:'sig-letter-botanical',name:'장미 모서리 편지지',type:'보태니컬형',col:'botanical-art',layout:'botanical',mood:'우아한',occasion:['감사','축하'],desc:'오른쪽 위 장미 수채 모서리와 아래 고사리 잎',
 blocks:(u,g,s)=>[IMG(u,g(84,0,64,52),A.roseCorner,{fit:'contain',posX:100,posY:0,field:null}),T(u,g(18,24,62,9),'To. '+Q+'님',4.2,{family:s.t,color:s.ink,field:'greeting'}),writeLines(u,g,s,56,120),IMG(u,g(8,178,30,28),A.fern,{fit:'contain',field:null}),signLine(u,g,s)]}));
def(letter({id:'sig-letter-monogram',name:'모노그램 편지지',type:'클래식 모노그램형',col:'classic-monogram',layout:'monogram',mood:'고전적인',occasion:['안부','공식 서신'],desc:'위 가운데 이중 원형 이니셜과 가는 이중선',
 blocks:(u,g,s)=>[BOX(u,g(61,10,26,26),'transparent',{border:true,borderColor:s.acc,lineWidth:.3,round:13}),BOX(u,g(62.6,11.6,22.8,22.8),'transparent',{border:true,borderColor:s.acc,lineWidth:.14,round:11.4}),T(u,g(61,14.5,26,16),'J',9,{family:'garamond',color:s.ink,align:'center',field:'mono'}),
  BOX(u,g(18,42,112,.3),s.acc),BOX(u,g(18,43.4,112,.15),s.acc),T(u,g(18,48,112,9),Q+'님께',4.2,{family:s.b,color:s.ink,field:'greeting'}),writeLines(u,g,s,60,122,8.8),signLine(u,g,s)]}));
def(letter({id:'sig-letter-quiet',name:'은행잎 편지지',type:'미니멀형',col:'nordic-minimal',layout:'whitespace',mood:'차분한',occasion:['안부','감사'],desc:'은행잎 하나와 넓은 여백',
 blocks:(u,g,s)=>[IMG(u,g(110,12,22,22),A.ginkgo,{fit:'contain',field:null}),T(u,g(18,17,80,8),'Dear',3.6,{family:'garamond',color:s.acc}),T(u,g(18,25,90,9),Q+'에게',4.2,{family:s.t,color:s.ink,field:'greeting'}),writeLines(u,g,s,42,140,9),signLine(u,g,s)]}));
def(letter({id:'sig-letter-watercolor',name:'수채 풍경 편지지',type:'감성 일러스트형',col:'artistic-watercolor',layout:'full-image',mood:'맑은',occasion:['안부','응원'],desc:'아래쪽에 전원 수채화가 놓인 하단 장식',
 blocks:(u,g,s)=>[IMG(u,g(0,150,148,60),A.wcMeadow,{posY:60,field:null}),T(u,g(18,18,112,9),'오늘, '+Q+'에게',4.4,{family:s.t,color:s.ink,field:'greeting'}),BOX(u,g(18,29,16,.5),s.acc),writeLines(u,g,s,36,102,8.5),T(u,g(48,138,82,8),'20   .     .     .   보내는 이',3,{family:s.b,color:s.soft,align:'right',field:'sign'})]}));

/* ---------------- envelopes ---------------- */
const zip=(u,g,x,y,col)=>Array.from({length:5},(_,i)=>BOX(u,g(x+i*6.4,y,5.6,7),'transparent',{border:true,borderColor:col,lineWidth:.25}));
function envelope(o){const s=S[o.col];return {id:o.id,name:o.name,product:'envelope',kind:o.kind||'봉투',sub:o.sizeName,collection:s.name,col:o.col,layout:o.layout||'whitespace',mood:o.mood,occasion:o.occasion,desc:o.desc,sheet:o.sheet,
 print:o.print||'완성 봉투를 수동 급지에 넣고 실제 크기(100%)로 단면 인쇄 · 프린터의 봉투 방향 표시 확인 · 봉투 크기와 판형이 같은지 먼저 확인',fields:o.fields||[['from','보내는 사람'],['to','받는 사람']],
 pages:u=>{const [W,H]=LC.dims(o.sheet);const g=G(W,H,0);return [{title:'',blocks:[BOX(u,g(0,0,W,H),s.bg),...o.blocks(u,g,s,W,H)].filter(Boolean)}]}}}
/* writing lines sit under the address text so the address stays clickable/editable */
const addr=(u,g,s,x,y,w)=>[T(u,g(x,y,w,7),'받는 분',2.9,{family:s.b,color:s.acc}),LINES(u,g(x,y+10,w,20),8.5,s.line,{field:'addrlines'}),T(u,g(x,y+7,w,22),'이름 귀하\n주소',4.2,{family:s.t,color:s.ink,leading:1.8,field:'to'}),...zip(u,g,x,y+33,s.line)];
const sender=(u,g,s,x,y)=>[T(u,g(x,y,64,15),'보내는 사람\n이름 · 주소',2.9,{family:s.b,color:s.soft,leading:1.6,field:'from'}),...zip(u,g,x,y+16,s.line)];
const stamp=(u,g,s,x,y)=>[BOX(u,g(x,y,20,24),'transparent',{border:true,borderColor:s.line,lineWidth:.3}),T(u,g(x,y+8,20,8),'STAMP',2.6,{family:'garamond',color:s.soft,align:'center',role:'caption'})];
def(envelope({id:'sig-env-quiet',name:'은행잎 C6 봉투',sizeName:'C6',col:'nordic-minimal',mood:'차분한',occasion:['안부','감사'],sheet:sheet('C6','landscape',0),desc:'C6(114×162) 봉투 앞면 · 우편번호 칸과 우표 자리 · A6 카드용',
 blocks:(u,g,s)=>[...sender(u,g,s,12,10),...stamp(u,g,s,130,10),...addr(u,g,s,62,52,88),IMG(u,g(12,88,16,16),A.ginkgo,{fit:'contain',field:null})]}));
def(envelope({id:'sig-env-dl-luxury',name:'골드 라인 DL 봉투',sizeName:'DL',col:'modern-luxury',mood:'고급스러운',occasion:['초대','공식 서신'],sheet:custom(220,110),desc:'DL(220×110) 봉투 앞면 · 가는 금빛 세로선과 넓은 받는 분 자리',
 blocks:(u,g,s)=>[BOX(u,g(10,10,.4,90),s.acc),...sender(u,g,s,16,10),...stamp(u,g,s,188,10),...addr(u,g,s,100,48,104)]}));
def(envelope({id:'sig-env-c5-letterpress',name:'활판 C5 봉투',sizeName:'C5',col:'vintage-letterpress',mood:'단단한',occasion:['공식 서신','서류'],sheet:custom(229,162),desc:'C5(229×162) 봉투 앞면 · A5 서류·카드용 · 굵은 괘선',
 blocks:(u,g,s)=>[BOX(u,g(12,12,205,1.2),s.ink),BOX(u,g(12,15,205,.3),s.ink),...sender(u,g,s,14,22),...stamp(u,g,s,195,22),...addr(u,g,s,110,82,104),T(u,g(14,140,80,9),'★ IMPORTANT ★',3.4,{family:'gothic',bold:true,color:s.acc})]}));
def(envelope({id:'sig-env-square-botanical',name:'수국 정사각 봉투',sizeName:'정사각 155',col:'botanical-art',mood:'우아한',occasion:['감사','초대'],sheet:custom(155,155),desc:'정사각(155×155) 봉투 앞면 · 정사각 카드용',
 blocks:(u,g,s)=>[IMG(u,g(10,8,44,44),A.hydrangea,{fit:'contain',field:null}),...stamp(u,g,s,123,10),...addr(u,g,s,40,76,100),T(u,g(12,128,80,15),'보내는 사람\n이름 · 주소',2.9,{family:s.b,color:s.soft,leading:1.6,field:'from'})]}));
/* print-and-fold envelope die for an A6 card: cut on dark lines, fold on fold guides, glue on the marked flaps */
def(envelope({id:'sig-env-fold-a4',name:'직접 접는 봉투 도안 (A6 카드용)',kind:'봉투 도안',sizeName:'A4 도안',col:'pure-emboss',mood:'정갈한',occasion:['감사','안부'],sheet:sheet('A4','portrait',0),
 desc:'A4 한 장에 인쇄해 진한 선을 자르고 접는 봉투 · 완성 118×166mm (A6 카드 105×148 수납)',print:'A4 단면 인쇄 · 실제 크기(100%) · 진한 선은 자르는 선, 점선 안내는 접는 선, 「풀칠」 칸에 풀 · 도안은 가정용 프린터 여백 안에 있음',
 fields:[['to','받는 사람'],['from','보내는 사람']],
 blocks:(u,g,s)=>{const x=46,y=58,w=118,h=166;const cut=(a,b,c,d)=>BOX(u,g(a,b,c,d),'transparent',{border:true,borderColor:'#4a4a4a',lineWidth:.35});return [
  cut(x,y,w,h),cut(x-16,y+8,16,h-16),cut(x+w,y+8,16,h-16),cut(x+6,y-44,w-12,44),
  T(u,g(x-15,y+h/2-6,14,12),'풀칠',3,{family:'gothic',color:'#8a8a8a',align:'center'}),T(u,g(x+w+1,y+h/2-6,14,12),'풀칠',3,{family:'gothic',color:'#8a8a8a',align:'center'}),
  T(u,g(x+10,y-30,w-20,10),'덮개 · 접어서 닫기',3,{family:'gothic',color:'#8a8a8a',align:'center'}),
  T(u,g(12,6,186,10),'진한 선을 따라 자르고, 양옆 풀칠 칸을 안으로 접어 붙인 뒤 카드를 넣고 덮개를 접습니다.',3,{family:'gothic',color:'#555',align:'center'}),
  T(u,g(x+14,y+20,w-28,8),'받는 분',2.9,{family:s.b,color:s.acc}),LINES(u,g(x+14,y+31,w-28,20),8.5,s.line,{field:'addrlines'}),T(u,g(x+14,y+28,w-28,24),'이름 귀하\n주소',4.2,{family:s.t,color:s.ink,leading:1.8,field:'to'}),
  T(u,g(x+14,y+h-30,w-28,16),'보내는 사람\n이름 · 주소',2.9,{family:s.b,color:s.soft,leading:1.6,field:'from'}),
  FOLDH(u,y,297),FOLD(u,x,210),FOLD(u,x+w,210)]}}));

/* ---------------- posters (A4 portrait; A3 = 141% at a print shop) ---------------- */
function poster(o){const s=S[o.col];return {id:o.id,name:o.name,product:'poster',kind:'포스터',sub:o.kind,collection:s.name,col:o.col,layout:o.layout,mood:o.mood,occasion:o.occasion,desc:o.desc,sheet:sheet('A4','portrait',0),
 print:'A4 단면 인쇄 · 실제 크기(100%) · A3는 인쇄소에서 141% 확대 · 사진을 가장자리까지 쓴 디자인은 가정용 프린터에서 흰 테두리가 남음',
 fields:[['kicker','윗줄'],['title','행사 제목'],['sub','부제'],['info0','일시'],['info1','장소'],['info2','대상·출연'],['org','주최'],['contact','문의'],...(o.noPhoto?[]:[['photo','대표 사진']])],
 pages:u=>{const g=G(210,297,0);return [{title:'',blocks:[BOX(u,g(0,0,210,297),s.bg),...o.blocks(u,g,s)]}]}}}
/* poster type scale (A4 at 100%; A3 = ×1.41): title 12.5–18 mm, key info (일시·장소) 5.2 mm bold, other info 4.6 mm,
   kicker 4.6 mm, sub 4.8–5 mm, contact 3.8 mm. Nothing on a poster is smaller than 3.4 mm except picture credits. */
const PT={key:5.2,info:4.6,label:4.2,contact:3.8};
const info=(u,g,s,x,y,rows,w=150,lab,step=13)=>rows.flatMap(([k,v],i)=>[T(u,g(x,y+i*step,26,11),k,PT.label,{family:'gothic',bold:true,color:lab||s.acc}),
 T(u,g(x+26,y+i*step,w,11),v,i<2?PT.key:PT.info,{family:'gothic',bold:i<2,color:s.ink,field:'info'+i})]);
const PI=(date,place,who)=>[['일시',date],['장소',place],['대상',who]];
const foot=(u,g,s,org,fam)=>[BOX(u,g(18,262,174,.3),s.line),T(u,g(18,268,100,10),'문의 000-0000-0000',PT.contact,{family:'gothic',color:s.soft,field:'contact'}),T(u,g(110,266,82,12),org,6,{family:fam||s.t,bold:true,color:s.ink,align:'right',field:'org'})];
def(poster({id:'sig-poster-church-event',name:'창립 기념 예배 포스터',kind:'교회 행사',col:'nordic-minimal',layout:'asym-editorial',mood:'정돈된',occasion:['교회 행사','기념일'],desc:'40mm 기념 숫자와 왼쪽 정렬 제목 · 사진은 오른쪽 아래 비대칭',
 blocks:(u,g,s)=>[T(u,g(16,12,70,48),'30',40,{family:'garamond',color:s.acc,leading:1,field:'kicker'}),T(u,g(76,42,110,10),'YEARS OF GRACE',4.6,{family:'garamond',color:s.acc}),
  T(u,g(18,64,174,36),'창립 30주년\n기념 감사예배',14,{family:s.t,bold:true,color:s.ink,leading:1.2,field:'title'}),
  BOX(u,g(18,106,30,.8),s.acc),T(u,g(18,110,110,22),'지나온 30년의 은혜를 기억하며\n다음 걸음을 함께 내딛습니다',4.6,{family:s.b,color:s.soft,leading:1.6,field:'sub'}),
  IMG(u,g(104,146,106,104),A.meadow,{posY:55}),
  ...[['일시','2027년 6월 ○일(주일) 오전 11시'],['장소','○○교회 본당'],['대상','온 성도와 초대받은 분']].flatMap(([k,v],i)=>[T(u,g(18,146+i*30,78,9),k,PT.label,{family:'gothic',bold:true,color:s.acc}),T(u,g(18,155+i*30,80,17),v,i<2?PT.key:PT.info,{family:'gothic',bold:i<2,color:s.ink,leading:1.4,field:'info'+i})]),
  ...foot(u,g,s,Q+'교회')]}));
def(poster({id:'sig-poster-concert-black',name:'블랙 음악회 포스터',kind:'음악회',col:'elegant-black',layout:'centered-type',mood:'고급스러운',occasion:['음악회','찬양제'],desc:'검은 바탕 중앙 타이포그래피 · 밝은 아이보리 안내 글자로 대비 확보',noPhoto:true,
 blocks:(u,g,s)=>[T(u,g(20,30,170,10),'○○ CHAMBER CONCERT',4.6,{family:'garamond',color:s.acc,align:'center',field:'kicker'}),BOX(u,g(95,46,20,.5),s.acc),T(u,g(12,54,186,52),'봄밤의\n세레나데',18,{family:s.t,color:s.ink,align:'center',leading:1.2,field:'title'}),
  T(u,g(20,110,170,12),'현악 사중주와 함께하는 저녁 음악회',5,{family:s.b,color:s.soft,align:'center',field:'sub'}),T(u,g(24,134,162,46),'모차르트 · 현악 사중주 17번 「사냥」\n드보르자크 · 현악 사중주 12번 「아메리카」\n곡목은 사정에 따라 바뀔 수 있습니다',4.4,{family:'gothic',color:s.ink,align:'center',leading:1.9}),
  BOX(u,g(30,190,150,.3),s.acc),...[['일시','2027년 4월 ○일(금) 저녁 7시 30분'],['장소','○○홀'],['출연','○○ 현악 사중주']].flatMap(([k,v],i)=>[T(u,g(36,198+i*13,26,11),k,PT.label,{family:'gothic',bold:true,color:s.acc}),T(u,g(62,198+i*13,128,11),v,i<2?PT.key:PT.info,{family:'gothic',bold:i<2,color:s.ink,field:'info'+i})]),
  T(u,g(20,250,170,10),'문의 000-0000-0000',PT.contact,{family:'gothic',color:s.soft,align:'center',field:'contact'}),T(u,g(20,264,170,10),'주최  '+Q,4.4,{family:'gothic',color:s.ink,align:'center',field:'org'})]}));
def(poster({id:'sig-poster-xmas',name:'성탄 축하 예배 포스터',kind:'성탄절',col:'sacred-christmas',layout:'full-image',mood:'따뜻한',occasion:['성탄','교회 행사'],desc:'구유와 촛불 사진 위로 크림 안내 면이 겹쳐 올라오는 구성',
 blocks:(u,g,s)=>[IMG(u,g(0,0,210,176),A.manger,{posY:55}),BOX(u,g(12,148,186,140),s.bg),BOX(u,g(12,148,186,1.2),s.acc),
  T(u,g(20,154,170,14),'Merry Christmas',8,{family:'script',color:s.acc,field:'kicker'}),T(u,g(20,169,170,23),'성탄 축하 예배',14,{family:s.t,bold:true,color:s.ink,field:'title'}),
  T(u,g(20,193,170,10),'평화의 왕으로 오신 예수님을 함께 맞이합니다',4.8,{family:s.b,color:s.soft,field:'sub'}),...info(u,g,s,20,208,PI('2027년 12월 25일(토) 오전 11시','○○교회 본당','온 가족 누구나'),144),
  BOX(u,g(20,252,170,.3),s.line),T(u,g(20,258,100,10),'문의 000-0000-0000',PT.contact,{family:'gothic',color:s.soft,field:'contact'}),T(u,g(108,256,82,12),Q+'교회',6,{family:s.t,bold:true,color:s.ink,align:'right',field:'org'})]}));
def(poster({id:'sig-poster-easter',name:'부활절 연합예배 포스터',kind:'부활절',col:'pure-emboss',layout:'split',mood:'정갈한',occasion:['부활절','교회 행사'],desc:'흰 백합 사진과 백색 면의 상하 분할 · 큰 명조 제목과 굵은 일시',
 blocks:(u,g,s)=>[IMG(u,g(0,0,210,140),A.lilies,{posY:45}),T(u,g(18,148,174,10),'2027 부활절',4.6,{family:'gothic',bold:true,color:'#8a7a52',field:'kicker'}),T(u,g(18,159,174,26),'부활절 연합예배',16,{family:s.t,bold:true,color:s.ink,field:'title'}),
  T(u,g(18,186,174,10),'다시 사신 주님을 함께 찬양합니다',5,{family:s.b,color:s.soft,field:'sub'}),BOX(u,g(18,200,28,.8),'#a8874f'),
  ...[['일시','2027년 3월 28일(주일) 오후 3시'],['장소','○○교회 본당'],['대상','온 성도와 이웃 누구나']].flatMap(([k,v],i)=>[T(u,g(18,206+i*15,26,12),k,PT.label,{family:'gothic',bold:true,color:'#8a7a52'}),T(u,g(44,205+i*15,148,13),v,i===0?6:i===1?PT.key:PT.info,{family:'gothic',bold:i<2,color:s.ink,field:'info'+i})]),
  ...foot(u,g,s,Q+'교회')]}));
def(poster({id:'sig-poster-harvest',name:'추수감사 찬양의 밤 포스터',kind:'추수감사절',col:'vintage-letterpress',layout:'classic-frame',mood:'고전적인',occasion:['추수감사절','교회 행사'],desc:'밀레 〈만종〉(퍼블릭 도메인)을 액자로 · 활판풍 굵은 제목',noPhoto:true,
 blocks:(u,g,s)=>[BOX(u,g(20,16,170,138),'#f8f3e8',{border:true,borderColor:s.ink,lineWidth:.5}),IMG(u,g(24,20,162,130),A.angelus,{field:'photo-fixed'}),T(u,g(20,155,170,7),'장프랑수아 밀레, 〈만종〉(1857–1859) · 퍼블릭 도메인',2.8,{family:s.b,color:s.soft,align:'right',role:'caption'}),
  T(u,g(18,165,174,10),'★  2027 추수감사주일  ★',4.6,{family:'gothic',bold:true,color:s.acc,field:'kicker'}),T(u,g(18,176,174,22),'추수감사 찬양의 밤',13,{family:'gothic',bold:true,color:s.ink,field:'title'}),
  T(u,g(18,199,174,10),'한 해의 은혜를 노래로 감사합니다',5,{family:s.b,color:s.soft,field:'sub'}),BOX(u,g(18,212,174,.8),s.ink),...info(u,g,s,18,218,[['일시','2027년 11월 21일(주일) 저녁 7시'],['장소','○○교회 본당'],['함께','○○교회 찬양대와 청년부']]),...foot(u,g,s,Q+'교회','gothic')]}));
def(poster({id:'sig-poster-seminar',name:'리더십 세미나 포스터',kind:'세미나',col:'modern-luxury',layout:'centered-type',mood:'정돈된',occasion:['세미나','강연'],desc:'행사 정보는 짙은 띠로 먼저, 주차별 프로그램은 옅은 상자로 다음 · 금빛 선 하나',noPhoto:true,
 blocks:(u,g,s)=>[T(u,g(20,22,170,10),'○○ 리더십 세미나',4.6,{family:'gothic',bold:true,color:s.acc,field:'kicker'}),T(u,g(20,35,170,44),'말씀으로\n세우는 공동체',15,{family:s.t,bold:true,color:s.ink,leading:1.2,field:'title'}),
  BOX(u,g(20,84,40,.6),s.acc),T(u,g(20,90,170,11),'소그룹 리더를 위한 성경적 공동체 세우기',4.8,{family:s.b,color:s.soft,field:'sub'}),
  BOX(u,g(20,108,170,46),'#1f1e1b'),...[['일시','2027년 9월 매주 ○요일 저녁 7시 30분'],['장소','○○교회 교육관'],['강사','○○○ 목사']].flatMap(([k,v],i)=>[T(u,g(28,114+i*12.5,24,11),k,PT.label,{family:'gothic',bold:true,color:'#d4b77c'}),T(u,g(52,114+i*12.5,134,11),v,i<2?PT.key:PT.info,{family:'gothic',bold:i<2,color:'#f6f2ea',field:'info'+i})]),
  T(u,g(20,164,170,9),'PROGRAM  ·  4주 과정',4.2,{family:'garamond',color:s.acc}),BOX(u,g(20,174,170,76),'rgba(168,135,79,.09)'),
  ...[['1주','말씀과 공동체'],['2주','경청과 돌봄'],['3주','갈등을 다루는 지혜'],['4주','함께 세우는 비전']].flatMap(([k,v],i)=>[T(u,g(28,181+i*16,22,12),k,4.6,{family:'garamond',color:s.acc}),T(u,g(52,181+i*16,130,12),v,4.8,{family:s.t,color:s.ink})]),
  ...foot(u,g,s,Q+'교회')]}));
def(poster({id:'sig-poster-exhibition',name:'명화 전시회 포스터',kind:'전시회',col:'artistic-watercolor',layout:'photo-type',mood:'예술적인',occasion:['전시회','문화 행사'],desc:'모네 〈아침 안개의 센강〉(퍼블릭 도메인)을 크게 · 아래 제목 띠',noPhoto:true,
 blocks:(u,g,s)=>[IMG(u,g(0,0,210,180),A.monet,{field:'photo-fixed'}),T(u,g(18,186,174,10),'EXHIBITION  2027',4.6,{family:'garamond',color:s.acc,field:'kicker'}),
  T(u,g(18,196,174,22),'빛과 물의 화가들',13,{family:s.t,color:s.ink,field:'title'}),T(u,g(18,219,174,10),'인상주의 풍경화 복제 작품전',4.8,{family:s.b,color:s.soft,field:'sub'}),
  ...[['기간','2027년 5월 ○일 – ○일'],['장소','○○갤러리'],['관람','무료 · 누구나']].flatMap(([k,v],i)=>[T(u,g(18,232+i*11,22,10),k,PT.label,{family:'gothic',bold:true,color:s.acc}),T(u,g(40,232+i*11,110,10),v,i<2?4.8:PT.info,{family:'gothic',bold:i<2,color:s.ink,field:'info'+i})]),
  T(u,g(18,268,100,10),'문의 000-0000-0000',PT.contact,{family:'gothic',color:s.soft,field:'contact'}),T(u,g(120,266,72,10),'주최  '+Q,4.4,{family:'gothic',color:s.ink,align:'right',field:'org'}),T(u,g(18,280,174,8),'클로드 모네, 〈아침 안개의 센강〉 · 퍼블릭 도메인',2.8,{family:s.b,color:s.soft,role:'caption'})]}));
def(poster({id:'sig-poster-festival-pastel',name:'가족 봄 축제 포스터',kind:'일반 행사',col:'gentle-pastel',layout:'collage',mood:'밝은',occasion:['바자회','가족 행사','교회 행사'],desc:'수채 풍경·데이지·풍선을 같은 수채 화풍으로 맞춘 콜라주 · 둥근 고딕 제목',
 blocks:(u,g,s)=>[BOX(u,g(0,0,210,122),'#fbe7e3'),BOX(u,g(122,0,88,122),'#e5f0f5'),IMG(u,g(16,16,100,90),A.wcMeadow,{posX:45,field:'photo'}),IMG(u,g(130,14,72,46),A.daisy,{fit:'contain',field:'photo2'}),IMG(u,g(130,62,72,46),A.balloons,{fit:'contain',field:'photo3'}),
  T(u,g(18,129,174,12),'함께 웃는 하루',5.2,{family:'pen',color:s.acc,field:'kicker'}),T(u,g(18,142,174,24),'온 가족 봄 축제',14,{family:s.t,bold:true,color:s.ink,field:'title'}),T(u,g(18,166,174,10),'놀이 · 먹거리 · 나눔 장터가 함께합니다',5,{family:s.b,color:s.soft,field:'sub'}),
  BOX(u,g(18,182,174,64),'#fff3d6',{round:4}),...info(u,g,s,26,190,PI('2027년 5월 ○일(토) 오전 11시 – 오후 4시','○○교회 앞마당','어린이부터 어른까지 누구나'),140,'#c4706b',16),...foot(u,g,s,Q+'교회')]}));

/* ---------------- brochures (A4 landscape) — panel roles fixed by the fold ---------------- */
function brochure(o){const s=S[o.col];const sp=PP&&PP.LAYOUTS?PP.LAYOUTS.find(l=>l.id===o.specFrom):null;return {id:o.id,name:o.name,product:'brochure',kind:'브로셔',sub:o.kind,collection:s.name,col:o.col,layout:o.layout,mood:o.mood,occasion:o.occasion,desc:o.desc,sheet:sheet('A4','landscape',0),spread:true,specFrom:o.specFrom,spec:sp?.spec,
 print:o.print,panels:o.panels,fields:o.fields,pages:u=>{const g=G(297,210,0);const fold=x=>FOLD(u,x,297);return o.pages(u,g,s,fold).map(p=>({title:'',blocks:[BOX(u,g(0,0,297,210),s.bg),...p].filter(Boolean)}))}}}
const head=(u,g,s,x,y,w,en,ko)=>[T(u,g(x,y,w,7),en,3.2,{family:'garamond',color:s.acc}),T(u,g(x,y+7,w,12),ko,6,{family:s.t,bold:true,color:s.ink})];
def(brochure({id:'sig-brochure-church',name:'교회 소개 브로셔 (3단)',kind:'교회 소개',col:'nordic-minimal',layout:'asym-editorial',mood:'맑은',occasion:['교회 소개','새가족'],specFrom:'brochure-roll3',
 desc:'3단 말아접기 · 바깥: 새가족 / 오시는 길 / 앞표지 · 안쪽: 비전 / 예배 / 공동체',print:'양면 인쇄 · 짧은 쪽 넘김(A4 가로) · 오른쪽 면이 표지가 되도록 3단 말아접기 · 안으로 접히는 면(97mm)은 2–3mm 좁게',
 panels:['바깥 ① 안쪽 접힘면 97mm: 새가족 환영','바깥 ② 뒷면 100mm: 오시는 길·연락처','바깥 ③ 앞표지 100mm','안쪽 ① 비전','안쪽 ② 예배 안내','안쪽 ③ 공동체'],
 fields:[['title','표지 제목'],['sub','표지 부제'],['org','교회 이름'],['vision','우리의 비전'],['worship','예배 안내'],['address','오시는 길'],['contact','연락처'],['verse','말씀 한 구절'],['photo','표지 사진']],
 pages:(u,g,s,fold)=>[[
  ...head(u,g,s,10,16,77,'WELCOME','새가족을 환영합니다'),T(u,g(10,40,77,56),'처음 오신 분도 편안히 머무를 수 있도록 안내 위원이 예배 전후로 기다리고 있습니다. 궁금한 점은 언제든 물어 주세요.',3.5,{family:s.b,color:s.ink,leading:2}),
  IMG(u,g(10,104,77,72),A.dove,{posY:40,field:'photo2'}),
  ...head(u,g,s,107,16,80,'VISIT','오시는 길'),T(u,g(107,40,80,40),'○○시 ○○구 ○○로 00\n지하철 ○호선 ○○역 0번 출구 도보 5분\n주차: 교회 앞 주차장',3.5,{family:'gothic',color:s.ink,leading:1.9,field:'address'}),
  BOX(u,g(107,86,80,52),'#e9ece8'),T(u,g(113,92,68,40),'처음 오시는 길이 낯설면\n안내 데스크에 말씀해 주세요.\n주차와 대중교통을 자세히 알려 드립니다.',3.3,{family:'gothic',color:s.ink,leading:1.8,field:'guide'}),T(u,g(107,158,80,24),Q+'교회\n전화 000-0000-0000',3.6,{family:'gothic',color:s.ink,leading:1.8,field:'contact'}),
  IMG(u,g(197,0,100,124),A.river,{posX:55,posY:55}),T(u,g(207,132,82,18),'함께 걷는 교회',9,{family:s.t,bold:true,color:s.ink,field:'title'}),T(u,g(207,150,82,10),Q+'교회를 소개합니다',4.2,{family:s.b,color:s.soft,field:'sub'}),
  BOX(u,g(207,164,20,.6),s.acc),T(u,g(207,180,82,12),Q+'교회',4.6,{family:'gothic',bold:true,color:s.ink,field:'org'}),fold(97),fold(197)],[
  ...head(u,g,s,10,16,80,'OUR VISION','우리의 비전'),BOX(u,g(10,140,80,40),'rgba(125,143,122,.1)'),T(u,g(15,146,70,28),'“서로 사랑하라”\n요한복음 13:34',4,{family:s.t,color:s.acc,leading:1.8,field:'verse'}),T(u,g(10,42,80,92),'말씀으로 서고, 예배로 하나 되며, 이웃의 삶 속으로 걸어가는 교회를 꿈꿉니다.\n\n주일 예배와 주중 소그룹에서 성경을 함께 읽고, 받은 은혜를 지역의 필요를 채우는 일로 나눕니다.',3.6,{family:s.b,color:s.ink,leading:2.1,field:'vision'}),
  ...head(u,g,s,110,16,80,'WORSHIP','예배 안내'),T(u,g(110,42,80,110),'주일 1부 예배   오전 9시\n주일 2부 예배   오전 11시\n주일 오후 예배   오후 2시\n수요 기도회   저녁 7시 30분\n새벽 기도회   오전 5시 30분 (월–토)',3.6,{family:'gothic',color:s.ink,leading:2.3,field:'worship'}),
  BOX(u,g(110,160,80,24),'#eef0ec'),T(u,g(114,164,72,16),'예배 시간은 교회 사정에 따라 바뀔 수 있습니다.',3.2,{family:'gothic',color:s.soft,leading:1.7}),
  IMG(u,g(200,0,97,96),A.meadow,{posY:50,field:'photo3'}),...head(u,g,s,208,104,80,'COMMUNITY','함께하는 공동체'),T(u,g(208,128,80,60),'어린이부·청소년부·청년부와 장년 소그룹이 매주 모입니다. 나이와 형편에 맞는 모임을 안내해 드립니다.',3.6,{family:s.b,color:s.ink,leading:2.1}),fold(100),fold(200)]]}));
def(brochure({id:'sig-brochure-welcome',name:'새가족 환영 브로셔 (2단)',kind:'새가족 환영',col:'romantic-atelier',layout:'watermark',mood:'따뜻한',occasion:['새가족','환영'],specFrom:'brochure-bifold',
 desc:'반으로 접는 4면 · 바깥: 연락처 / 앞표지 · 안쪽: 처음 오신 분 / 예배와 모임',print:'양면 인쇄 · 짧은 쪽 넘김(A4 가로) · 가운데를 반 접기 · 오른쪽 면이 앞표지',
 panels:['바깥 ① 뒷면: 감사 인사·연락처','바깥 ② 앞표지','안쪽 ① 처음 오신 분께','안쪽 ② 예배와 모임'],
 fields:[['title','표지 제목'],['org','교회 이름'],['welcome','환영 인사'],['steps','처음 오신 분 안내'],['worship','예배와 모임'],['contact','연락처']],
 pages:(u,g,s,fold)=>[[
  ...head(u,g,s,16,22,116,'THANK YOU','함께해 주셔서 고맙습니다'),T(u,g(16,48,116,60),'오늘 처음 오신 분께 진심으로 환영의 인사를 드립니다. 이 안내서가 교회를 알아 가는 작은 길잡이가 되기를 바랍니다.',3.7,{family:s.b,color:s.ink,leading:2.1,field:'welcome'}),
  BOX(u,g(16,150,116,.3),s.line),T(u,g(16,156,116,30),'○○교회  ·  ○○시 ○○구 ○○로 00\n전화 000-0000-0000',3.4,{family:'gothic',color:s.soft,leading:1.8,field:'contact'}),
  IMG(u,g(160,22,126,98),A.roseCorner,{fit:'contain',opacity:.3,field:null}),T(u,g(160,90,126,16),'Welcome',8,{family:'script',color:s.acc,align:'center'}),T(u,g(160,108,126,20),'환영합니다',11,{family:s.t,color:s.ink,align:'center',field:'title'}),
  BOX(u,g(213,132,20,.5),s.acc),T(u,g(160,170,126,12),Q+'교회',4.8,{family:'gothic',bold:true,color:s.soft,align:'center',field:'org'}),fold(148.5)],[
  ...head(u,g,s,16,20,116,'FIRST VISIT','처음 오신 분께'),T(u,g(16,46,116,140),'1. 안내 데스크에서 새가족 카드를 받아 주세요.\n2. 예배 후 새가족실에서 차 한 잔과 함께 인사를 나눕니다.\n3. 4주 동안 새가족 모임에서 교회와 신앙의 기초를 함께 배웁니다.\n4. 원하시면 가까운 소그룹을 소개해 드립니다.',3.7,{family:'gothic',color:s.ink,leading:2.3,field:'steps'}),
  ...head(u,g,s,164,20,116,'GATHERINGS','예배와 모임'),T(u,g(164,46,116,90),'주일 예배   오전 9시 · 11시\n수요 기도회   저녁 7시 30분\n청년부 모임   주일 오후 2시\n소그룹   주중 각 가정',3.7,{family:'gothic',color:s.ink,leading:2.3,field:'worship'}),
  IMG(u,g(214,146,60,44),A.roseRibbon,{fit:'contain',field:null}),fold(148.5)]]}));
def(brochure({id:'sig-brochure-event',name:'여름 성경학교 안내 브로셔 (3단)',kind:'행사 안내',col:'gentle-pastel',layout:'collage',mood:'밝은',occasion:['행사 안내','여름 성경학교','수련회'],specFrom:'brochure-roll3',
 desc:'3단 · 바깥: 신청 / 문의 / 앞표지 · 안쪽: 프로그램 / 일정표 / 준비물',print:'양면 인쇄 · 짧은 쪽 넘김(A4 가로) · 오른쪽 면이 표지가 되도록 3단 말아접기',
 panels:['바깥 ① 신청 안내','바깥 ② 문의','바깥 ③ 앞표지','안쪽 ① 프로그램','안쪽 ② 일정표','안쪽 ③ 준비물'],
 fields:[['title','표지 제목'],['sub','표지 부제'],['org','주최'],['schedule','일정표'],['items','준비물'],['apply','신청 안내'],['photo','표지 사진']],
 pages:(u,g,s,fold)=>[[
  BOX(u,g(0,0,97,210),'#fff3d6'),...head(u,g,s,10,18,77,'APPLY','신청 안내'),T(u,g(10,44,77,80),'신청 기간  6월 ○일 – ○일\n신청 방법  교회 안내 데스크 또는 담당 교사\n참가비  ○○원 (간식·교재 포함)',3.5,{family:'gothic',color:s.ink,leading:2.1,field:'apply'}),
  ...head(u,g,s,107,18,80,'CONTACT','문의'),T(u,g(107,44,80,40),'담당  ○○ 전도사\n전화 000-0000-0000',3.6,{family:'gothic',color:s.ink,leading:1.9}),IMG(u,g(117,110,60,60),A.daisy,{fit:'contain',field:null}),
  BOX(u,g(197,0,100,210),'#fbe7e3'),IMG(u,g(207,14,80,96),A.riverside,{field:'photo'}),T(u,g(207,116,80,12),'2027 여름',4.8,{family:'pen',color:s.acc}),T(u,g(207,128,80,24),'여름 성경학교',9,{family:s.t,bold:true,color:s.ink,field:'title'}),
  T(u,g(207,152,80,10),'말씀과 함께 자라는 3일',4.2,{family:s.b,color:s.soft,field:'sub'}),T(u,g(207,184,80,10),Q+'교회 교회학교',4.2,{family:'gothic',bold:true,color:s.ink,field:'org'}),fold(97),fold(197)],[
  ...head(u,g,s,10,18,80,'PROGRAM','이런 시간을 보내요'),IMG(u,g(10,100,80,74),A.lilies,{posY:45,field:'photo2'}),T(u,g(10,44,80,50),'성경 이야기와 찬양, 만들기, 야외 놀이로 하루를 채웁니다. 친구와 함께 오면 더 즐거워요!',3.7,{family:s.b,color:s.ink,leading:2.1}),
  ...head(u,g,s,110,18,80,'SCHEDULE','일정표'),BOX(u,g(110,44,80,130),'#e5f0f5',{round:3}),T(u,g(116,50,68,118),'1일  만남과 찬양\n2일  성경 탐험 · 만들기\n3일  야외 놀이 · 발표회\n\n매일 오전 10시 – 오후 3시',3.7,{family:'gothic',color:s.ink,leading:2.2,field:'schedule'}),
  ...head(u,g,s,208,18,80,'CHECK','준비물'),T(u,g(208,44,80,120),'성경책 · 필기도구\n물병 · 모자\n갈아입을 옷 (야외 놀이)',3.7,{family:'gothic',color:s.ink,leading:2.3,field:'items'}),IMG(u,g(222,140,50,50),A.balloons,{fit:'contain',field:null}),fold(100),fold(200)]]}));
def(brochure({id:'sig-brochure-mission',name:'선교 소식 브로셔 (2단)',kind:'선교 소개',col:'artistic-watercolor',layout:'full-image',mood:'예술적인',occasion:['선교','기관 소개'],specFrom:'brochure-bifold',
 desc:'반 접는 4면 · 바깥: 후원 안내 / 앞표지 풍경 · 안쪽: 사역 이야기 / 기도 제목',print:'양면 인쇄 · 짧은 쪽 넘김(A4 가로) · 가운데를 반 접기 · 오른쪽 면이 앞표지',
 panels:['바깥 ① 뒷면: 후원·연락','바깥 ② 앞표지','안쪽 ① 사역 이야기','안쪽 ② 기도 제목'],
 fields:[['title','표지 제목'],['sub','표지 부제'],['story','사역 이야기'],['prayer','기도 제목'],['support','후원 안내'],['verse','말씀 한 구절'],['photo','표지 사진']],
 pages:(u,g,s,fold)=>[[
  ...head(u,g,s,16,22,116,'SUPPORT','함께하는 방법'),T(u,g(16,48,116,80),'기도로 함께해 주세요.\n정기 후원  ○○은행 000-0000-0000 (예금주 ○○)\n문의  000-0000-0000',3.6,{family:'gothic',color:s.ink,leading:2.1,field:'support'}),
  IMG(u,g(16,140,116,50),A.wcLake,{field:null}),
  IMG(u,g(148.5,0,148.5,138),A.wcSummer,{posY:50,field:'photo'}),T(u,g(160,145,126,9),'MISSION LETTER',3.6,{family:'garamond',color:s.acc}),T(u,g(160,155,126,18),'땅끝까지 이르는 사랑',9,{family:s.t,color:s.ink,field:'title'}),
  T(u,g(160,175,126,10),'○○ 선교 소식 · 2027',4.2,{family:s.b,color:s.soft,field:'sub'}),fold(148.5)],[
  ...head(u,g,s,16,20,116,'STORY','사역 이야기'),T(u,g(16,46,116,88),'○○ 지역의 아이들과 함께 배우고 자라는 공부방을 운영하고 있습니다. 올해는 도서관을 새로 열어 더 많은 아이들이 책을 만날 수 있게 되었습니다. 기도와 후원으로 함께해 주신 모든 분께 감사드립니다.',3.7,{family:s.b,color:s.ink,leading:2.1,field:'story'}),
  ...head(u,g,s,164,20,116,'PRAYER','기도 제목'),T(u,g(164,46,116,96),'1. 공부방 아이들의 건강과 배움을 위해\n2. 현지 교사들의 지혜와 힘을 위해\n3. 새 도서관이 지역의 쉼터가 되도록',3.7,{family:'gothic',color:s.ink,leading:2.3,field:'prayer'}),IMG(u,g(16,140,116,50),A.wcMeadow,{posY:55,field:'photo2'}),BOX(u,g(164,150,116,40),'rgba(95,138,139,.08)'),T(u,g(170,156,104,28),'“너희는 온 천하에 다니며\n복음을 전파하라”  마가복음 16:15',3.6,{family:s.t,color:s.acc,leading:1.8,field:'verse'}),fold(148.5)]]}));

/* ---------------- postcards (100×148) and digital cards (4:5) ---------------- */
function postcardBack(u,land,message){const gb=G(land?148:100,land?100:148,0),st={line:'#cfcfcf',soft:'#9a9a9a'};
 return land?[BOX(u,gb(0,0,148,100),'#ffffff'),T(u,gb(8,10,62,72),message,3.3,{family:'myeongjo',color:'#3a3a3a',leading:1.9,field:'message'}),BOX(u,gb(76,8,.3,84),'#cfcfcf'),...stamp(u,gb,st,120,8),LINES(u,gb(82,44,58,36),9,'#d6d6d6',{field:'addrlines'}),...zip(u,gb,82,84,'#cfcfcf')]
  :[BOX(u,gb(0,0,100,148),'#ffffff'),...stamp(u,gb,st,72,8),T(u,gb(8,36,84,48),message,3.3,{family:'myeongjo',color:'#3a3a3a',leading:1.9,field:'message'}),BOX(u,gb(8,88,84,.3),'#cfcfcf'),LINES(u,gb(8,94,84,32),9,'#d6d6d6',{field:'addrlines'}),...zip(u,gb,8,132,'#cfcfcf')]}
function postcard(o){const s=S[o.col];const land=!!o.land;const W=land?148:100,H=land?100:148;return {id:o.id,name:o.name,product:'postcard',kind:'엽서',sub:o.kind,collection:s.name,col:o.col,layout:o.layout,mood:o.mood,occasion:o.occasion,desc:o.desc,sheet:sheet('Postcard',land?'landscape':'portrait',0),
 print:'양면 인쇄 · '+(land?'짧은 쪽':'긴 쪽')+' 넘김 · 두꺼운 용지(200g 이상) · A4에 여러 장은 출력 메뉴의 다면 배치 사용',fields:[['title','앞면 글'],['sub','앞면 작은 글'],['message','뒷면 글'],...(o.noPhoto?[]:[['photo','앞면 사진']])],
 pages:u=>{const g=G(W,H,0);const front=o.front?o.front(u,g,s):[BOX(u,g(0,0,W,H),s.bg),...R[o.layout](u,g,{x:0,y:0,w:W,h:H},o.c,s)];return [{title:'',blocks:front},{title:'',blocks:postcardBack(u,land,o.c.message)}]}}}
def(postcard({id:'sig-postcard-photo',name:'강가 사진 엽서',kind:'사진형',col:'nordic-minimal',layout:'photo-type',land:true,mood:'맑은',occasion:['안부','여행'],desc:'가로 사진 엽서 · 사진 아래 작은 제목 한 줄',
 c:{message:'여기는 바람이 맑아요. 당신 생각이 나서 몇 자 적습니다. 다음엔 꼭 함께 걸어요.'},
 front:(u,g,s)=>[BOX(u,g(0,0,148,100),s.bg),IMG(u,g(8,8,132,68),A.river,{posY:55}),T(u,g(8,80,96,10),'오늘의 풍경을 보냅니다',4.2,{family:s.t,color:s.ink,field:'title'}),T(u,g(100,81,40,9),'Yosemite',3.6,{family:'garamond',color:s.acc,align:'right',field:'sub'})]}));
def(postcard({id:'sig-postcard-illust',name:'수채 숲길 엽서',kind:'일러스트형',col:'artistic-watercolor',layout:'full-image',mood:'예술적인',occasion:['안부','계절 인사'],desc:'여름 숲길 수채화를 가득 · 아래 제목 상자',
 c:{img:A.wcSummer,title:'여름 안부',sub:'초록이 짙어지는 계절에',message:'초록이 짙어지는 계절, 잘 지내고 계신가요? 더운 날 건강 조심하시고, 시원한 소식 기다릴게요.'}}));
def(postcard({id:'sig-postcard-phrase',name:'한 줄 문구 엽서',kind:'감성 문구형',col:'gentle-pastel',layout:'centered-type',mood:'다정한',occasion:['응원','안부'],desc:'파스텔 바탕 가운데 다정한 한 문장',noPhoto:true,
 c:{orn:A.daisy,title:'오늘도\n충분히 잘했어',tf:7,sub:'작은 응원을 보내요',en:'you did well',message:'요즘 많이 바쁘지? 너무 애쓰지 말고 가끔은 쉬어 가. 언제나 네 편이야.'}}));
def(postcard({id:'sig-postcard-minimal',name:'블랙 미니멀 엽서',kind:'미니멀형',col:'elegant-black',layout:'whitespace',mood:'고급스러운',occasion:['감사','안부'],desc:'검은 바탕에 아이보리 명조 두 줄',noPhoto:true,
 c:{title:'고마운 마음을\n오래 기억할게요',tf:5.8,sub:'Thank you',message:'짧은 엽서에 다 담기 어려운 마음이지만, 정말 고마웠다는 말을 꼭 전하고 싶었어요.'}}));
def(postcard({id:'sig-postcard-painting',name:'르누아르 명화 엽서',kind:'명화 활용형',col:'classic-monogram',layout:'classic-frame',mood:'고전적인',occasion:['안부','감사'],desc:'르누아르 〈강가 풍경〉(퍼블릭 도메인)을 액자로',noPhoto:true,
 c:{img:A.renoir,fixedImg:true,en:'Pierre-Auguste Renoir',title:'강가에서 보내는 안부',tf:5.6,sub:'르누아르, 〈강가 풍경〉 · 퍼블릭 도메인',message:'그림 속 강가처럼 마음이 잔잔한 날이 많기를 바라요. 보고 싶은 마음을 담아 보냅니다.'}}));
function digital(o){const s=S[o.col];return {id:o.id,name:o.name,product:'postcard',kind:'디지털 카드',sub:o.kind,collection:s.name,col:o.col,layout:o.layout,mood:o.mood,occasion:o.occasion,desc:o.desc,digital:true,sheet:custom(96,120,'portrait'),
 print:'메신저 공유용 · 출력 → 「이미지 저장」 PNG (화면 품질 567×709px · 인쇄 품질 1134×1417px) · 4:5 세로',fields:[['title','제목'],['sub','작은 글'],...(o.noPhoto?[]:[['photo','사진']])],
 pages:u=>{const g=G(96,120,0);return [{title:'',blocks:[BOX(u,g(0,0,96,120),s.bg),...R[o.layout](u,g,{x:0,y:0,w:96,h:120},o.c,s)]}]}}}
def(digital({id:'sig-digital-xmas',name:'성탄 디지털 카드',kind:'성탄',col:'sacred-christmas',layout:'photo-type',mood:'따뜻한',occasion:['성탄'],desc:'촛불 피라미드 사진과 필기체 인사 · 메신저 공유용 4:5',
 c:{img:A.pyramid,posY:45,title:'Merry Christmas',sub:'평안한 성탄 보내세요\n○○ 드림'}}));
def(digital({id:'sig-digital-thanks',name:'감사 디지털 카드',kind:'감사',col:'botanical-art',layout:'botanical',mood:'우아한',occasion:['감사'],desc:'야생화 꽃다발 세밀화와 감사 문장 · 메신저 공유용 4:5',noPhoto:true,
 c:{orn:A.wildflower,title:'고맙습니다',en:'Thank you',sub:'마음을 담아 · ○○'}}));

/* ---------------- registration & services ---------------- */
const DESIGNS=DS;
const LAYOUTS=DS.map(d=>Object.freeze({id:d.id,name:d.name,group:d.product,product:d.product,cat:PP?.LAYOUTS?.find(l=>l.product===d.product)?.cat||(['letter','card','envelope','postcard'].includes(d.product)?'heart':'promo'),
 desc:d.desc,sheet:d.sheet,print:d.print||'',spec:d.spec,signature:true,pages:d.pages}));
let registered=false;function registerAll(){if(registered||!LC||!LC.register)return;for(const l of LAYOUTS)if(!LC.byId(l.id))LC.register(l);registered=true}
registerAll();
const pagesOf=id=>{const d=DS.find(x=>x.id===id);return d?d.pages(()=>'x'):[]};
function assetsOf(id){const ids=new Set();for(const p of pagesOf(id))for(const b of p.blocks)if(b&&b.type==='asset')ids.add(b.asset.id);return [...ids]}
/* placed size of every asset (mm) — for effective resolution checks */
function placements(id){const d=DS.find(x=>x.id===id);if(!d)return [];const [W,H]=LC.dims(d.sheet),out=[];for(const p of pagesOf(id))for(const b of p.blocks)if(b&&b.type==='asset')out.push({asset:b.asset.id,wmm:b.w/100*W,hmm:b.h/100*H,fit:b.fit||'fill'});return out}
function samples(id){const out={};for(const p of pagesOf(id))for(const b of p.blocks)if(b&&b.field&&b.type==='text'&&!(b.field in out))out[b.field]=b.text;return out}
const PLACEHOLDER=/○○|○일|○시|○요일|○호선|000-0000-0000|\[[^\]]{1,24}\]/;
/* blocks still carrying sample wording or placeholders, checked before output */
function unreplaced(binder,designId){const sm=designId?samples(designId):{};const out=[];(binder.pages||[]).forEach((p,i)=>{for(const b of p.blocks||[]){if(b.type!=='text'||!b.text)continue;
 if(b.field&&sm[b.field]===b.text)out.push({page:i+1,field:b.field,kind:'sample',text:b.text.slice(0,30)});else if(PLACEHOLDER.test(b.text))out.push({page:i+1,field:b.field||null,kind:'placeholder',text:b.text.slice(0,30)})}});return out}
/* replace words / photo; an emptied field removes its block (space is freed); writing lines can be turned off */
function fill(pages,values={}){return pages.map(p=>({...p,blocks:p.blocks.flatMap(b=>{if(!b)return [];if(b.field==='lines'||b.field==='addrlines')return values.lines===false?[]:[b];
 if(!b.field||!(b.field in values))return [b];const v=values[b.field];
 if(b.type==='asset'&&v&&typeof v==='object'&&/^data:image\/(png|jpeg|webp);base64,/.test(v.image||''))return [{...b,type:'image',image:v.image,asset:undefined,label:'사진'}];
 if(b.type==='text'&&typeof v==='string')return v.trim()===''?[]:[{...b,text:v.slice(0,2000)}];return [b]})}))}
const glyphW=(ch,f)=>/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3\u4e00-\u9fff]/.test(ch)?f*1.02:/[A-Z0-9○★&]/.test(ch)?f*.68:ch===' '?f*.3:f*.56;
function fitReport(id){const l=LAYOUTS.find(x=>x.id===id);if(!l)return null;const [W,H]=LC.dims(l.sheet),cw=W-l.sheet.ml-l.sheet.mr,ch=H-l.sheet.mt-l.sheet.mb,out=[];
 for(const p of l.pages(()=>'x'))for(const q of p.blocks){if(!q||q.type!=='text'||!q.text)continue;const pad=q.padding??2,bw=q.w/100*cw-2*pad,bh=q.h/100*ch-2*pad;let lines=0;
  for(const para of q.text.split('\n')){const wd=[...para].reduce((a,c)=>a+glyphW(c,q.font),0);lines+=Math.max(1,Math.ceil(wd/(bw*.92)))}const need=lines*q.font*(q.leading||1.55);if(need>bh+0.01)out.push({field:q.field||null,text:q.text.slice(0,20),need:+need.toFixed(1),have:+bh.toFixed(1)})}return out}
/* smallest reading text (picture credits and the STAMP box label are captions) and the per-product minimum it must meet */
const MIN_FONT={card:3,letter:3,envelope:2.9,poster:3.8,brochure:3.2,postcard:3};
function minFont(id){let m=99;for(const p of pagesOf(id))for(const b of p.blocks)if(b&&b.type==='text'&&b.text&&b.role!=='caption')m=Math.min(m,b.font);return m}
/* rights summary from library metadata: anything not free-stock / CC0 / public domain is HOLD for sale */
const OPEN_LICENSES=['free-stock','cc0','public-domain'];
function rightsOf(id,lookup){const ids=assetsOf(id),items=ids.map(a=>{const m=lookup&&lookup(a);const t=m&&m.license&&m.license.type||'unknown';return {id:a,name:m&&m.name||a,type:t,open:OPEN_LICENSES.includes(t)}});
 const hold=items.filter(x=>!x.open);return {items,status:!items.length?'no-image':hold.length?'HOLD':'OPEN',personal:true,commercial:hold.length?'HOLD':'이미지 이용 조건 확인 후 가능',holdCount:hold.length}}
const uniq=a=>[...new Set(a)];
const FILTERS=Object.freeze({kind:uniq(DS.map(d=>d.kind)),mood:uniq(DS.map(d=>d.mood)),collection:uniq(DS.map(d=>d.collection)),occasion:uniq(DS.flatMap(d=>d.occasion)),layout:uniq(DS.map(d=>d.layout)),product:uniq(DS.map(d=>d.product))});
const api={DESIGNS,LAYOUTS,FILTERS,STYLES:S,RECIPES:Object.keys(R),LAYOUT_NAMES,IMAGES:A,PLACEHOLDER,assetsOf,placements,rightsOf,MIN_FONT,samples,unreplaced,fill,fitReport,minFont,registerAll,G};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBSignature=api;
})(typeof globalThis!=='undefined'?globalThis:this);
