/* 전문 표지 (앞표지 · 책등 · 뒤표지 전개도).
   PA-COMPLETE-TEMPLATE-AND-SIMPLE-UX-01 STEP 07 → PA-PROFESSIONAL-TEMPLATE-QUALITY-UPGRADE-01 → PA-FINAL-TYPOGRAPHY-AND-DESIGN-REFINEMENT-01.
   Spread = bleed + back + spine + front + bleed. Spine width is never invented: it must be entered from the printer's
   own calculator (교보문고 바로출판: 파트너 시스템 「가격책정 미리보기」 · 부크크: 출판 단계 안내); the paper-based figure here
   is a reference estimate only. Kyobo POD cover guide (무선 제본) states 3 mm bleed on every side.
   Cover titles follow their own rules (not the body text's character-unit breaking): the user's own line breaks first,
   otherwise breaks at word boundaries, balanced, preferring a break after a particle; size shrinks only within
   [0.6 × max, max] and a title that still does not fit is reported (TITLE_FIT) instead of being squeezed further. */
(function(root){
'use strict';
const PLATFORM=Object.freeze({
 kyobo:{name:'교보문고 바로출판 POD',bleed:3,bleedStatus:'VERIFIED',source:'교보 POD 표지 제작 가이드(무선 제본) — 여분 3mm, 책등은 파트너 시스템 가격책정 미리보기 값',spineHow:'파트너 시스템 → POD 등록 → 가격책정 미리보기에서 사양·쪽수 입력 후 예상 책등 두께'},
 bookk:{name:'부크크',bleed:3,bleedStatus:'VERIFIED',source:'부크크 규격 체크·FAQ 표지 크기 안내 (2026-12-24 확인) — 여분 3mm',spineHow:'부크크 책만들기에서 쪽수를 입력하면 나오는 「두께」'},
 other:{name:'기타 인쇄소',bleed:3,bleedStatus:'VERIFY',source:'인쇄소 규격 확인 필요',spineHow:'인쇄소가 알려 준 책등 두께'}});
/* reference paper thickness per sheet (2 pages). Typical published values; real figures vary by mill — estimate only. */
const PAPER=Object.freeze({'mojo80':{name:'백색 모조 80g',mm:.1},'mojo100':{name:'백색 모조 100g',mm:.12},'ivory80':{name:'미색 모조 80g',mm:.1},'snow100':{name:'스노우 100g',mm:.09},'lite70':{name:'경량지 70g',mm:.11}});
const PH=f=>'assets/library/illustration/'+f;
/* one design per genre family; colours, type and layout differ — never a colour swap of another design */
const ART=root.NBCoverArt||(typeof require==='function'?(()=>{try{return require('./book-cover-art.js')}catch(e){return null}})():null);
const DESIGNS=Object.freeze([
 {id:'tc-navy',collection:'theological-classic',name:'클래식 네이비',bg:'#1f2c40',ink:'#f3ecdc',accent:'#c3a467',spineBg:'#1f2c40',style:'centered-serif',mood:'정통성·권위'},
 {id:'tc-ivory',collection:'theological-classic',name:'아이보리 액자',bg:'#f4efe3',ink:'#2a2620',accent:'#8a6a35',spineBg:'#e9e1cf',style:'framed',mood:'고전·품위'},
 {id:'le-photo',collection:'literary-essay',name:'사진 띠',bg:'#fbfaf6',ink:'#2b2b2b',accent:'#9a5b3c',spineBg:'#fbfaf6',style:'photo-band',photo:PH('pa-photo-c228690720-c38dfb37.webp'),mood:'감성 에디토리얼'},
 {id:'le-type',collection:'literary-essay',name:'글자만',bg:'#efe9df',ink:'#2b2b2b',accent:'#9a5b3c',spineBg:'#efe9df',style:'type-left',mood:'담백한 에디토리얼'},
 {id:'dv-sage',collection:'devotional',name:'세이지 빛',bg:'#7d8f7a',ink:'#fbfaf5',accent:'#e9dfc4',spineBg:'#7d8f7a',style:'centered-serif',mood:'고요'},
 {id:'dv-morning',collection:'devotional',name:'아침 들판',bg:'#f7f4ec',ink:'#3e4a3a',accent:'#8a6a3a',spineBg:'#f7f4ec',style:'photo-full',photo:PH('pa-photo-f11c67db34-4c7a06ad.webp'),mood:'사색·여백'},
 {id:'ar-journal',collection:'academic-research',name:'학술 세로띠',bg:'#fbfbf8',ink:'#1e2a36',accent:'#2f6f73',spineBg:'#1e2a36',spineInk:'#f3f1ea',style:'academic',label:'RESEARCH MONOGRAPH',mood:'학술적 신뢰'},
 {id:'ss-split',collection:'sacred-scripture',name:'성경 연구 상하 분할',bg:'#f3efe6',ink:'#22302a',accent:'#9a7b3f',field:'#26372f',fieldInk:'#f1ead8',spineBg:'#26372f',spineInk:'#f1ead8',style:'scripture',label:'SACRED SCRIPTURE STUDY',mood:'성경 연구의 깊이'},
 {id:'bc-series',collection:'biblical-commentary',name:'주석 시리즈 띠',bg:'#f6f1e7',ink:'#2b1f1c',accent:'#6e2a2a',spineBg:'#6e2a2a',spineInk:'#f6efe0',style:'series-band',label:'성경 주석 시리즈',mood:'주석의 체계'},
 {id:'sc-arch',collection:'sermon-collection',name:'따뜻한 아치',bg:'#f5ede2',ink:'#3b2a22',accent:'#a5603d',field:'#ead7c3',spineBg:'#a5603d',spineInk:'#fbf3e8',style:'arch',mood:'품위·따뜻함'},
 {id:'ce-textbook',collection:'christian-education',name:'교재 색면',bg:'#ffffff',ink:'#1f2a44',accent:'#2b5aa8',field:'#2b5aa8',fieldInk:'#ffffff',spineBg:'#2b5aa8',spineInk:'#ffffff',style:'textbook',label:'성경공부 교재',mood:'명확한 위계'},
 {id:'sg-workbook',collection:'small-group',name:'함께 쓰는 공과',bg:'#fbf8f1',ink:'#2e3b2f',accent:'#c0762f',spineBg:'#2e3b2f',spineInk:'#fbf8f1',style:'workbook',label:'속회 · 소그룹 공과',mood:'함께 쓰는 책'},
 {id:'se-vertical',collection:'spiritual-essay',name:'세로 제목',bg:'#fbfaf7',ink:'#2d2a26',accent:'#8d7a5c',spineBg:'#fbfaf7',style:'vertical',mood:'사색·여백'},
 {id:'gb-bold',collection:'gospel-booklet',name:'굵은 소책자',bg:'#e9a23b',ink:'#2a1d0e',accent:'#fff7e8',spineBg:'#e9a23b',style:'booklet',mood:'분명한 초대'},
 {id:'is-story',collection:'illustrated-story',name:'그림 이야기',bg:'#f8f3ea',ink:'#3a2f28',accent:'#b0603c',spineBg:'#f8f3ea',style:'story',photo:PH('pa-photo-c70ebe0016-bb264039.webp'),mood:'작품의 정서'},
 {id:'ba-atlas',collection:'biblical-atlas',name:'지도 격자',bg:'#1c2b3a',ink:'#f2ecdc',accent:'#d2b26f',field:'#f2ecdc',fieldInk:'#1c2b3a',spineBg:'#1c2b3a',style:'atlas',label:'BIBLE ATLAS',mood:'정보 구조'},
/* PA-PUBLISHING-DESIGN-REFERENCE-DRIVEN-UPGRADE-01 — 검토 후보(review:'PENDING'). 새 컬렉션에만 연결되어 기존 템플릿 화면에는 나타나지 않는다.
   국내 2025~2026 도서 조사(docs/research/publishing-2026)의 구성 원리로 새로 만든 독립 디자인. 특정 표지의 구성·로고를 재현하지 않는다. */
 {id:'kc-field',collection:'korean-contemporary',review:'PENDING',name:'색면과 점',bg:'#F3EFE6',ink:'#1E1E1E',accent:'#E2552E',field:'#2E5BBA',spineBg:'#2E5BBA',spineInk:'#FFFFFF',style:'color-field',mood:'현대 한국 문학 · 큰 색면'},
 {id:'ep-frame',collection:'emotional-photography',review:'PENDING',name:'여백 사진',bg:'#FAF8F4',ink:'#2A2A2A',accent:'#8C7B66',spineBg:'#FAF8F4',style:'photo-margin',photo:PH('pa-photo-f11c67db34-4c7a06ad.webp'),mood:'사진 한 장과 넓은 여백'},
 {id:'mf-shapes',collection:'modern-fiction',review:'PENDING',name:'도형 소설',bg:'#F2C94C',ink:'#1B1B1B',accent:'#D9452B',field:'#1F4E8C',spineBg:'#1F4E8C',spineInk:'#F2C94C',style:'graphic-shapes',mood:'고채도 · 기하 도형'},
 {id:'bt-giant',collection:'bold-typography',review:'PENDING',name:'큰 제목',bg:'#E5322D',ink:'#FFFFFF',accent:'#111111',spineBg:'#E5322D',spineInk:'#FFFFFF',style:'giant-type',mood:'제목이 곧 그래픽'},
 {id:'em-grid',collection:'editorial-minimal',review:'PENDING',name:'격자 미니멀',bg:'#FFFFFF',ink:'#111111',accent:'#0057B8',spineBg:'#FFFFFF',style:'swiss-grid',mood:'격자 · 흰 바탕 · 한 가지 색'},
 {id:'ic-rules',collection:'intellectual-classic',review:'PENDING',name:'고전 괘선',bg:'#F1ECE1',ink:'#1D2A3A',accent:'#B03A2E',spineBg:'#1D2A3A',spineInk:'#F1ECE1',style:'classic-rules',label:'HUMANITIES',mood:'지적 고전 · 붉은 괘선'},
 {id:'at-pattern',collection:'academic-theology',review:'PENDING',name:'기하 패턴 학술',bg:'#FBF8F2',ink:'#1C1C1C',accent:'#C8372D',field:'#1C1C1C',spineBg:'#1C1C1C',spineInk:'#FBF8F2',style:'pattern-band',label:'THEOLOGY',mood:'밝은 학술 · 반복 패턴'},
 {id:'mc-symbol',collection:'modern-christian',review:'PENDING',name:'하늘색 상징',bg:'#8EC5E8',ink:'#0E2A47',accent:'#FFFFFF',spineBg:'#8EC5E8',spineInk:'#0E2A47',style:'bright-symbol',mood:'밝은 단색 · 선 상징'},
 {id:'sp-light',collection:'spiritual-contemplation',review:'PENDING',name:'새벽빛',bg:'#F6E7D8',bg2:'#D9E4EE',ink:'#3A3A48',accent:'#B88A5A',spineBg:'#EDE5DF',style:'soft-light',mood:'고요한 빛 · 세로선'},
 {id:'ph-cloth',collection:'premium-hardcover',review:'PENDING',name:'천 장정 라벨',bg:'#2F4A3F',ink:'#E9DDBF',accent:'#C9A85C',field:'#EFE6CF',fieldInk:'#2F3A33',spineBg:'#2F4A3F',spineInk:'#E9DDBF',style:'cloth-label',mood:'양장 · 천 질감 · 라벨 (색 표현, 박 효과 아님)'},
 {id:'si-number',collection:'series-identity',review:'PENDING',name:'번호 시리즈',bg:'#FFFFFF',ink:'#141414',accent:'#2A9D8F',spineBg:'#2A9D8F',spineInk:'#FFFFFF',style:'series-number',label:'SERIES',mood:'고정 구성 · 권마다 색'},...(ART?ART.designs:[])]);
/* ISBN: only a valid ISBN-13 (978/979, check digit) gets a barcode; nothing is invented */
const isbnDigits=v=>String(v||'').replace(/[\s-]/g,'');
function isbn13Valid(v){const d=isbnDigits(v);if(!/^97[89]\d{10}$/.test(d))return false;let s=0;for(let i=0;i<12;i++)s+=(+d[i])*(i%2?3:1);return (10-s%10)%10===+d[12]}
/* well-known example / test numbers: valid checksums but never real publication numbers → preview only */
const SAMPLE_ISBNS=Object.freeze(['9780306406157','9781234567897','9780000000002','9780123456786']);
const isSampleIsbn=v=>SAMPLE_ISBNS.includes(isbnDigits(v));
const L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const Gc=L.map(c=>[...c].map(b=>b==='1'?'0':'1').reverse().join('')),Rc=L.map(c=>[...c].map(b=>b==='1'?'0':'1').join(''));
const PAR=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
/* EAN-13 module string (95 modules: 101 + 6×7 + 01010 + 6×7 + 101) */
function ean13Bits(v){const d=isbnDigits(v);if(!isbn13Valid(d))return null;const par=PAR[+d[0]];let s='101';for(let i=1;i<=6;i++)s+=(par[i-1]==='L'?L:Gc)[+d[i]];s+='01010';for(let i=7;i<=12;i++)s+=Rc[+d[i]];return s+='101'}
/* nominal EAN-13 at 100 %: 37.29 × 25.93 mm, module 0.33 mm, quiet zones 11 (left) / 7 (right) modules */
const BARCODE=Object.freeze({w:37.29,h:25.93,module:.33,quietL:11,quietR:7});
function barcodeSVG(v,{w=BARCODE.w,h=BARCODE.h}={}){const bits=ean13Bits(v);if(!bits)return null;const d=isbnDigits(v),m=w/113,x0=11*m,bh=h-9;let r='';
 for(let i=0;i<95;i++)if(bits[i]==='1'){const guard=i<3||(i>=45&&i<50)||i>=92;r+=`<rect x="${(x0+i*m).toFixed(3)}" y="4" width="${m.toFixed(3)}" height="${(bh+(guard?2.4:0)).toFixed(3)}"/>`}
 const hy=d.slice(0,3)+'-'+d.slice(3,12)+'-'+d[12];
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}mm" height="${h}mm"><rect width="${w}" height="${h}" fill="#fff"/><text x="${w/2}" y="3" font-size="2.4" text-anchor="middle" font-family="sans-serif">ISBN ${hy}</text><g fill="#000">${r}</g><text x="${(x0-1.6*m*7).toFixed(2)}" y="${h-1.4}" font-size="2.6" font-family="monospace">${d[0]}</text><text x="${(x0+24*m).toFixed(2)}" y="${h-1.4}" font-size="2.6" font-family="monospace" text-anchor="middle">${d.slice(1,7)}</text><text x="${(x0+70*m).toFixed(2)}" y="${h-1.4}" font-size="2.6" font-family="monospace" text-anchor="middle">${d.slice(7)}</text></svg>`}
/* ---- cover title typography ---- */
const isWide=c=>/[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3\u4e00-\u9fff\u3000-\u303f]/.test(c);
const textW=(t,f)=>[...t].reduce((a,c)=>a+(isWide(c)?f:c===' '?f*.3:/[A-Z]/.test(c)?f*.68:f*.56),0);
const PARTICLE=/(의|와|과|에|에서|으로|로|을|를|은|는|이|가|도|만|께|며|고|[,:;·—–])$/;
/* break words into n lines, balanced; prefer a break after a particle or punctuation */
function balance(words,n,f){if(n<=1||words.length<2)return [words.join(' ')];let best=null;
 const rec=(i,k,acc)=>{if(k===1){const line=words.slice(i).join(' ');const lines=[...acc,line];const ws=lines.map(l=>textW(l,f));const cost=Math.max(...ws)-Math.min(...ws)*.35+lines.slice(0,-1).reduce((a,l)=>a+(PARTICLE.test(l)?0:f*1.2),0);if(!best||cost<best.cost)best={cost,lines};return}
  for(let j=i+1;j<=words.length-k+1;j++)rec(j,k-1,[...acc,words.slice(i,j).join(' ')])};
 rec(0,Math.min(n,words.length),[]);return best.lines}
function titleLayout(title,boxW,boxH,max,{lh=1.3,minRatio=.6,maxLines=3}={}){const t=String(title||'').trim();if(!t)return {lines:[],size:max,ok:true,text:''};
 const min=Math.max(4,+(max*minRatio).toFixed(2)),manual=t.includes('\n');const paras=t.split('\n').map(x=>x.trim()).filter(Boolean);
 for(let f=max;f>=min-1e-9;f=+(f-.25).toFixed(2)){let lines;
  if(manual)lines=paras;else{const words=t.split(/\s+/);lines=null;for(let n=1;n<=maxLines;n++){const c=balance(words,n,f);if(c.every(l=>textW(l,f)<=boxW*.96)){lines=c;break}}if(!lines)continue}
  const fits=lines.every(l=>textW(l,f)<=boxW*.96)&&lines.length*f*lh<=boxH;if(fits)return {lines,size:+f.toFixed(2),ok:true,text:lines.join('\n'),manual}}
 const words=t.split(/\s+/),lines=manual?paras:balance(words,maxLines,min);return {lines,size:min,ok:false,text:lines.join('\n'),manual}}
/* kept for compatibility: size only */
function titleSize(title,boxW,max){return titleLayout(title,boxW,1e9,max,{maxLines:3}).size}
/* title box per style (front panel, mm) — shared by build() and status() so warnings match what is drawn */
function frontSpec(style,W,H){const S={
 'centered-serif':{x:.1,y:.25,w:.8,h:.25,max:Math.min(13,W*.085)},framed:{x:.14,y:.26,w:.72,h:.24,max:Math.min(12,W*.08)},
 'photo-band':{x:.1,y:.63,w:.8,h:.16,max:Math.min(11,W*.075)},'type-left':{x:.12,y:.14,w:.76,h:.36,max:Math.min(15,W*.105)},'photo-full':{x:.14,y:.15,w:.72,h:.18,max:Math.min(11,W*.08)},
 academic:{x:.2,y:.2,w:.7,h:.28,max:Math.min(12,W*.08)},scripture:{x:.1,y:.2,w:.8,h:.3,max:Math.min(13,W*.085)},'series-band':{x:.1,y:.34,w:.8,h:.26,max:Math.min(13,W*.085)},
 arch:{x:.2,y:.3,w:.6,h:.26,max:Math.min(11,W*.072)},textbook:{x:.1,y:.18,w:.8,h:.22,max:Math.min(13,W*.09)},workbook:{x:.1,y:.13,w:.8,h:.24,max:Math.min(13,W*.09)},
 vertical:{x:.62,y:.1,w:.26,h:.62,max:Math.min(12,W*.08),vertical:true},booklet:{x:.1,y:.3,w:.8,h:.34,max:Math.min(20,W*.14)},story:{x:.14,y:.7,w:.72,h:.13,max:Math.min(10,W*.07)},
 atlas:{x:.1,y:.58,w:.8,h:.2,max:Math.min(13,W*.085)},
 'color-field':{x:.1,y:.66,w:.8,h:.17,max:Math.min(10.5,W*.075)},'photo-margin':{x:.1,y:.7,w:.8,h:.12,max:Math.min(10,W*.068)},'graphic-shapes':{x:.1,y:.1,w:.66,h:.24,max:Math.min(12,W*.085)},
 'giant-type':{x:.08,y:.08,w:.84,h:.6,max:Math.min(30,W*.2)},'swiss-grid':{x:.07,y:.06,w:.56,h:.22,max:Math.min(9.5,W*.066)},'classic-rules':{x:.12,y:.3,w:.76,h:.24,max:Math.min(12,W*.08)},
 'pattern-band':{x:.1,y:.55,w:.8,h:.22,max:Math.min(12,W*.08)},'bright-symbol':{x:.1,y:.6,w:.8,h:.2,max:Math.min(14,W*.1)},'soft-light':{x:.14,y:.56,w:.72,h:.18,max:Math.min(10,W*.07)},
 'cloth-label':{x:.23,y:.27,w:.54,h:.18,max:Math.min(10,W*.07)},'series-number':{x:.1,y:.62,w:.8,h:.14,max:Math.min(10,W*.07)}}[style]||{x:.1,y:.25,w:.8,h:.25,max:Math.min(12,W*.08)};return {...S,X:S.x*W,Y:S.y*H,Wm:S.w*W,Hm:S.h*H}}
const TLOPT=st=>st==='booklet'?{maxLines:2,lh:1.25}:st==='giant-type'?{maxLines:4,lh:1.08}:st==='series-number'?{maxLines:2,lh:1.25}:{maxLines:3,lh:1.3};
/* PA-COVER-ADAPTIVE-LAYOUT-AND-FINAL-RELEASE-01 — adaptive title placement.
   1) the design's own box (unchanged result whenever it fits; the user's line breaks always win)
   2) semantic breaks: split after "—", "–", ":" so a heading and its qualifier stay on separate lines
   3) the design's growth room (d.titleGrow {up,down} as fractions of the trim height, measured per design so the
      title never runs into its graphics or the subtitle/author lines) with one or two more lines
   Never below 0.6 × max, never letter-spacing compression; if nothing fits → TITLE_FIT + manual controls
   (title size %, position, own line breaks). d.titleScale / d.titleShift are the user's manual adjustments. */
const SEP=/\s+([—–]|-{1,2})\s+|:\s+/;
function semanticParas(t){if(t.includes('\n'))return null;const m=SEP.exec(t);if(!m)return null;const i=m.index+m[0].length,keepSep=m[1]?' '+m[1]:':';const a=t.slice(0,m.index).trim()+(m[1]?' '+m[1]:':'),b=t.slice(i).trim();return a&&b?[a,b]:null}
function layoutParas(paras,boxW,boxH,max,{lh=1.3,minRatio=.6,maxLines=3}={}){const min=Math.max(4,+(max*minRatio).toFixed(2));
 for(let f=max;f>=min-1e-9;f=+(f-.25).toFixed(2)){const lines=[];let okW=true;
  for(const p of paras){const words=p.split(/\s+/);let got=null;for(let n=1;n<=maxLines;n++){const c=balance(words,n,f);if(c.every(l=>textW(l,f)<=boxW*.96)){got=c;break}}if(!got){okW=false;break}lines.push(...got)}
  if(okW&&lines.length<=maxLines+1&&lines.length*f*lh<=boxH)return {lines,size:+f.toFixed(2),ok:true,text:lines.join('\n')}}
 return null}
function frontTitle(doc,d){const I=doc.bookInfo||{},W=doc.page.width,H=doc.page.height,base=I.title||doc.title||'',tt=d.titleText,title=tt&&String(tt).replace(/\s+/g,'')===String(base).replace(/\s+/g,'')?String(tt):base;
 let sp=d.titleSpec?(t=>({...t,max:+Math.min(t.maxMm||99,W*t.max).toFixed(1),X:t.x*W,Y:t.y*H,Wm:t.w*W,Hm:t.h*H}))(d.titleSpec):frontSpec(d.style,W,H);
 /* manual adjustments (stored per book in coverSpec.override) */
 const sc=Math.min(1.4,Math.max(.7,Number(d.titleScale)||1)),sh=d.titleShift||{};if(sc!==1)sp={...sp,max:+(sp.max*sc).toFixed(2)};
 if(sh.x||sh.y)sp={...sp,X:Math.min(W-sp.Wm-4,Math.max(4,sp.X+(Number(sh.x)||0))),Y:Math.min(H-sp.Hm-4,Math.max(4,sp.Y+(Number(sh.y)||0)))};
 if(sp.vertical){/* vertical title: each line (user break, else word) is one column, right to left; at most 3 columns */
  const words=title.trim().split(/\s+/);let cols=title.includes('\n')?title.split('\n').map(x=>x.trim()).filter(Boolean):words;
  if(!title.includes('\n')&&words.length>3){/* group words into 2–4 balanced columns (semantic separators end a column) */let best=null;for(let n=2;n<=4;n++){const c=balance(words,n,10);const L=Math.max(...c.map(x=>[...x].length)),f=Math.min(sp.max,sp.Hm/(L*1.12),sp.Wm/(c.length*1.5));if(!best||f>best.f)best={c,f}}cols=best.c}
  const longest=Math.max(1,...cols.map(c=>[...c].length));
  const g=d.titleGrow||{},Hg=sp.Hm+((g.up||0)+(g.down||0))*H,fitAt=h=>Math.min(sp.max,h/(longest*1.12),sp.Wm/(cols.length*1.5)),min=+(sp.max*.6).toFixed(2);
  let fit=fitAt(sp.Hm),mode='box';if(fit<min&&Hg>sp.Hm){fit=fitAt(Hg);mode='expanded';sp={...sp,Y:sp.Y-(g.up||0)*H,Hm:Hg}}
  const f=Math.max(min,fit);return {lines:cols,size:+f.toFixed(2),ok:fit>=min&&cols.length<=4,text:cols.join('\n'),spec:sp,mode}}
 const opt0=d.titleOpt||TLOPT(d.style),first=titleLayout(title,sp.Wm,sp.Hm,sp.max,opt0);if(first.ok)return {...first,spec:sp,mode:'box'};
 const mm0=d.titleSpec&&d.titleSpec.minMm,opt=mm0?{...opt0,minRatio:Math.min(.6,Math.max(.35,mm0/sp.max))}:opt0;
 const paras=title.includes('\n')?title.split('\n').map(x=>x.trim()).filter(Boolean):semanticParas(title.trim());
 if(paras){const r=layoutParas(paras,sp.Wm,sp.Hm,sp.max,opt);if(r)return {...r,manual:title.includes('\n'),spec:sp,mode:'semantic'}}
 const g=d.titleGrow||{};if((g.up||0)+(g.down||0)>0){const sp2={...sp,Y:sp.Y-(g.up||0)*H,Hm:sp.Hm+((g.up||0)+(g.down||0))*H};const o2={...opt,maxLines:(opt.maxLines||3)+2};
  const r=paras?layoutParas(paras,sp2.Wm,sp2.Hm,sp2.max,o2):null;if(r)return {...r,spec:sp2,mode:'expanded'};
  const r2=titleLayout(title,sp2.Wm,sp2.Hm,sp2.max,o2);if(r2.ok)return {...r2,spec:sp2,mode:'expanded'}}
 return {...first,spec:sp,mode:'fail'}}
/* ---- spine ---- */
const lenU=t=>[...String(t||'')].reduce((x,c)=>x+(isWide(c)?1:.6),0);
function spinePlan(doc,spine){const I=doc.bookInfo||{},H=doc.page.height,title=(I.spineTitle||I.title||doc.title||'').replace(/\n/g,' '),pub=I.publisher||'';
 const a1=(I.author||doc.researcher||'').split(/[,·]/)[0].trim(),meta=[a1,pub].filter(Boolean).join('  ·  ');
 if(!(spine>=6))return {show:false,reason:spine>0?'SPINE_THIN':'SPINE_MISSING',title,meta};
 /* PA-POD-PREFLIGHT: a user-attached spine logo keeps its own room at the foot of the spine */
 const lg=doc.pod&&doc.pod.logos&&doc.pod.logos.spine,cut=lg&&Number.isFinite(lg.y)&&lg.y>H*.6?Math.max(0,H-12-lg.y+3):0;const L=H-24-cut,mf=Math.min(3,spine*.4),metaLen=lenU(meta)*mf*1.1+(meta?8:0),need=lenU(title)*1.12,tf=Math.min(4.2,spine*.55,(L-metaLen)/Math.max(1,need));
 const MIN=2.8;return {show:true,title,meta,mf,tf:Math.max(MIN,tf),fits:tf>=MIN,abbreviated:!!I.spineTitle,L}}
function spineEstimate(pages,paperId='mojo80'){const p=PAPER[paperId];const n=Math.max(0,Math.round(Number(pages)||0));if(!p||!n)return null;return {mm:+(Math.ceil(n/2)*p.mm).toFixed(1),paper:p.name,note:'참고용 추정 — 플랫폼·인쇄소 계산값을 입력하세요'}}
/* ---- back cover: items keep their order; space is shared, type shrinks at most to 85 % before an overflow is reported ---- */
function backPlan(doc,o={}){const I=doc.bookInfo||{},W=doc.page.width,H=doc.page.height,bw=W*(o.w||.76),top=H*(o.top||.1),bottom=H*(o.bottom||1)-12-30,gap=o.gap||4;
 const items=[['tagline',I.tagline,4.2*(o.tagF||1),o.tagLh||1.5],['blurb',I.blurb,Math.min(3.5,W*.025),1.85],['recommend',I.recommend,Math.min(3.5,W*.025)*.92,1.75],['authorBio',I.authorBio?I.authorBio.split(/\n\s*\n/)[0]:'',2.9,1.7]].filter(x=>x[1]&&String(x[1]).trim());
 const est=(t,f,lh,w)=>{const per=Math.max(8,Math.floor(w/f*1.02));return String(t).split('\n').reduce((a,p)=>a+Math.max(1,Math.ceil(lenU(p)/per)),0)*f*lh+1};
 for(let k=1;k>=.849;k=+(k-.05).toFixed(2)){let y=top;const out=[];for(const [key,t,f,lh] of items){const w=key==='recommend'?bw-4:bw,h=est(t,f*k,lh,w);out.push({key,text:String(t),f:+(f*k).toFixed(2),lh,y,h});y+=h+gap}
  if(y-gap<=bottom)return {items:out,scale:k,fits:true,empty:!items.length}}
 let y=top;const out=items.map(([key,t,f,lh])=>{const h=est(t,f*.85,lh,key==='recommend'?bw-4:bw),o={key,text:String(t),f:+(f*.85).toFixed(2),lh,y,h:Math.max(6,Math.min(h,bottom-y))};y+=h+gap;return o});return {items:out,scale:.85,fits:false,empty:false}}
/* public catalogue (PA-MODERN/CHRISTIAN/BIBLE-EDUCATIONAL-COVER-COLLECTION finalisation): 16 existing + 32 refined = 48.
   Review originals (review:'PENDING') are kept for comparison and never listed. */
const LEGACY_GROUP='Classic Library';
const FAMILY=d=>!d.group?'legacy':/^(kc|ep|mf|bt|em)-/.test(d.id)?'modern':/^si-/.test(d.id)?'bible':'christian';
const FAMILIES=Object.freeze([['legacy','기존 출판 표지'],['modern','현대 출판'],['christian','신학·신앙·묵상·기념판'],['bible','성경개관·교육 시리즈']]);
const catalog=()=>DESIGNS.filter(d=>d.review!=='PENDING').map(d=>({id:d.id,name:d.name,family:FAMILY(d),group:d.group||LEGACY_GROUP,groupKo:d.groupKo||'기존 표지',art:d.style==='art',recommended:!!d.recommended,collection:d.collection,photo:!!d.photo,bg:d.bg,accent:d.accent}));
const groups=()=>{const m=new Map();for(const d of catalog()){if(!m.has(d.group))m.set(d.group,[]);m.get(d.group).push(d)}return [...m].map(([name,items])=>({name,items}))};
const forCollection=c=>{const l=DESIGNS.filter(d=>d.collection===c);return l.length?l:DESIGNS.filter(d=>d.id==='le-type'||d.id==='tc-ivory')};
function geometry(doc,{spineMm=0,bleed=3}={}){const w=doc.page.width,h=doc.page.height,s=Math.max(0,Number(spineMm)||0),b=Math.max(0,Number(bleed)||0);
 return {trimW:w,trimH:h,spine:s,bleed:b,width:+(2*w+s+2*b).toFixed(2),height:+(h+2*b).toFixed(2),backX:b,spineX:b+w,frontX:b+w+s,top:b}}
function status(doc,opts={}){const p=PLATFORM[opts.platform||'kyobo']||PLATFORM.other,issues=[],I=doc.bookInfo||{},spine=Number(opts.spineMm)||0;
 const d=DESIGNS.find(x=>x.id===opts.design)||forCollection(doc.template&&doc.template.collection||'')[0]||DESIGNS[0];
 if(!(spine>0))issues.push({code:'SPINE_MISSING',level:'VERIFY',text:'책등 두께가 입력되지 않았습니다. '+p.spineHow+'를 입력하세요.'});
 if(p.bleedStatus!=='VERIFIED')issues.push({code:'BLEED_UNVERIFIED',level:'VERIFY',text:p.name+' 재단 여분은 공식 규격으로 확인되지 않았습니다 ('+p.source+').'});
 if(!I.isbn)issues.push({code:'ISBN_EMPTY',level:'INFO',text:'ISBN이 비어 있어 바코드를 넣지 않습니다.'});
 else if(!isbn13Valid(I.isbn))issues.push({code:'ISBN_INVALID',level:'VERIFY',text:'ISBN 형식이나 검증 숫자가 맞지 않아 바코드를 만들지 않았습니다 (978/979로 시작하는 13자리).'});
 else if(isSampleIsbn(I.isbn))issues.push({code:'ISBN_SAMPLE',level:'VERIFY',text:'예시·시험용으로 널리 쓰이는 ISBN입니다. 바코드는 화면 미리보기에만 보이고 인쇄되지 않습니다. 실제 발급 번호를 입력하세요.'});
 else issues.push({code:'ISBN_REGISTRY',level:'INFO',text:'ISBN 검증 숫자는 맞습니다. 실제 발급 여부는 여기서 확인할 수 없으니 발급 기관의 번호인지 확인하세요.'});
 const sp=spinePlan(doc,spine);if(spine>0&&!sp.show)issues.push({code:'SPINE_THIN',level:'INFO',text:'책등이 6mm보다 얇아 책등 글자를 넣지 않습니다.'});
 if(sp.show&&!sp.fits)issues.push({code:'SPINE_TITLE_LONG',level:'VERIFY',text:'책등에 제목이 다 들어가지 않습니다. 도서 정보의 「책등 제목」에 줄인 제목을 입력하세요 (자동으로 줄이지 않습니다).'});
 if(opts.pages&&spine>0){const e=spineEstimate(opts.pages,opts.paper||'mojo80');if(e&&Math.abs(e.mm-spine)>Math.max(1.5,e.mm*.25))issues.push({code:'SPINE_CHECK',level:'INFO',text:'입력한 책등 '+spine+'mm가 '+opts.pages+'쪽·'+e.paper+' 기준 참고 추정치 약 '+e.mm+'mm와 많이 다릅니다. 플랫폼 계산값인지 확인하세요.'})}
 const ft=frontTitle(doc,d);if(!ft.ok)issues.push({code:'TITLE_FIT',level:'VERIFY',text:'앞표지 제목이 디자인의 제목 영역(확장 영역 포함)에 다 들어가지 않습니다. 표지 편집의 「제목 크기·위치」로 조정하거나, 제목에 직접 줄바꿈을 넣거나, 일부를 부제로 옮겨 주세요. 글자를 최소 크기 아래로 줄이거나 자간을 좁히지 않습니다.'});
 if(!backPlan(doc,d.back||{}).fits)issues.push({code:'BACK_OVERFLOW',level:'VERIFY',text:'뒤표지 글이 길어 바코드 영역 위에 다 들어가지 않습니다. 책 소개·추천의 글을 줄여 주세요.'});
 return {ok:!issues.some(i=>i.level==='VERIFY'),platform:p,issues,title:ft}}
/* DOM build (browser only). mm units; guides are separate elements with class .bc-guide (hidden in print) */
function build(doc,designId,opts={}){const D=root.document,d={...(DESIGNS.find(x=>x.id===designId)||DESIGNS[0]),...(opts.override||{})},g=geometry(doc,opts),I=doc.bookInfo||{};
 /* own photo kept in the device's photo store */let lostPhoto=false;if(/^pa-asset:/.test(d.photo||'')){d.photo=root.NBBookAssets&&root.NBBookAssets.urlSync(d.photo)||'';lostPhoto=!d.photo}
 const sub=I.subtitle||doc.subtitle||'',author=[I.author,I.translator&&I.translator+' 옮김',I.editor&&I.editor+' 엮음'].filter(Boolean).join(' · ')||doc.researcher||'',pub=I.publisher||'';
 const el=(tag,cls,css,text)=>{const e=D.createElement(tag);if(cls)e.className=cls;if(css)Object.assign(e.style,css);if(text!=null)e.textContent=text;return e};
 const mm=v=>v+'mm';const box=(x,y,w,h,css={},cls='bc-el',text)=>el('div',cls,{position:'absolute',left:mm(x),top:mm(y),width:mm(w),height:mm(h),boxSizing:'border-box',...css},text);
 const root_=el('div','bc-spread',{overflowWrap:'anywhere',position:'relative',width:mm(g.width),height:mm(g.height),background:d.bg,color:d.ink,overflow:'hidden',fontFamily:"'Noto Serif KR',serif"});
 root_.dataset.design=d.id;if(lostPhoto)root_.dataset.lostPhoto='1';root_.dataset.width=g.width;root_.dataset.height=g.height;
 const F=g.frontX,B=g.backX,T=g.top,W=g.trimW,H=g.trimH,serif="'Noto Serif KR','EB Garamond',serif",sans="'Noto Sans KR',sans-serif";
 const ft=frontTitle(doc,d),sp=ft.spec;
 const titleEl=(css={})=>box(F+sp.X,T+sp.Y,sp.Wm,sp.Hm,{fontFamily:serif,fontSize:mm(ft.size),lineHeight:1.3,fontWeight:600,wordBreak:'keep-all',whiteSpace:'pre-line',display:'flex',flexDirection:'column',justifyContent:'center',...css,...(d.titleFont==='sans'?{fontFamily:sans}:d.titleFont==='serif'?{fontFamily:serif}:{})},'bc-el bc-title',ft.text);
 const subEl=(x,y,w,h,css={})=>sub?box(x,y,w,h,{fontSize:mm(Math.min(4.4,W*.03)),lineHeight:1.5,wordBreak:'keep-all',...css},'bc-el bc-sub',sub):null;
 const authEl=(x,y,w,css={})=>author?box(x,y,w,8,{fontFamily:sans,fontSize:mm(Math.min(3.8,W*.027)),letterSpacing:'.06em',...css},'bc-el bc-author',author):null;
 const pubEl=(x,y,w,css={})=>pub?box(x,y,w,6,{fontFamily:sans,fontSize:mm(3),letterSpacing:'.16em',color:d.accent,...css},'bc-el bc-pub',pub):null;
 /* spine */
 if(g.spine>0){root_.append(box(g.spineX,0,g.spine,g.height,{background:d.spineBg}));const pl=spinePlan(doc,g.spine);
  if(pl.show){const st=box(g.spineX,T+12,g.spine,pl.L,{writingMode:'vertical-rl',textOrientation:'mixed',display:'flex',alignItems:'center',justifyContent:'space-between',gap:'6mm',fontSize:mm(pl.tf*(d.spineScale||1)),letterSpacing:'.06em',color:d.spineInk||d.ink,fontFamily:d.spineFont==='sans'?sans:serif,fontWeight:d.spineWeight||'normal',lineHeight:1,whiteSpace:'nowrap',overflow:'hidden'},'bc-el bc-spine');
   st.append(el('span','bc-spine-title',{overflow:'hidden',textOverflow:'ellipsis',minHeight:'0',flex:'0 1 auto'},pl.title),el('span','bc-spine-meta',{fontSize:mm(pl.mf),fontFamily:sans,flex:'0 0 auto'},pl.meta));root_.append(st)}}
 /* front */
 const front=[];const add=(...e)=>front.push(...e.filter(Boolean));const ctr={textAlign:'center',alignItems:'center'};
 switch(d.style){
 case 'art':ART&&ART.render(d.art,{d,doc,g,I,F,B,T,W,H,sub,author,pub,ft,sp,el,box,mm,add,titleEl,subEl,authEl,pubEl,serif,sans,ctr});break;
 case 'centered-serif':add(box(F+W*.18,T+H*.2,W*.64,.5,{background:d.accent}),titleEl(ctr),subEl(F+W*.12,T+H*.52,W*.76,H*.1,{textAlign:'center',color:d.accent,fontFamily:serif}),box(F+W*.18,T+H*.64,W*.64,.5,{background:d.accent}),
  authEl(F+W*.1,T+H*.78,W*.8,{textAlign:'center',letterSpacing:'.12em'}),pubEl(F+W*.1,T+H*.9,W*.8,{textAlign:'center',letterSpacing:'.2em'}));break;
 case 'framed':add(box(F+8,T+8,W-16,H-16,{border:'0.35mm solid '+d.accent}),box(F+10,T+10,W-20,H-20,{border:'0.2mm solid '+d.accent}),titleEl({...ctr,justifyContent:'flex-end',lineHeight:1.35}),
  box(F+W*.42,T+H*.53,W*.16,.4,{background:d.accent}),subEl(F+W*.14,T+H*.56,W*.72,H*.1,{textAlign:'center',color:d.accent}),authEl(F+W*.14,T+H*.8,W*.72,{textAlign:'center'}),pubEl(F+W*.14,T+H*.87,W*.72,{textAlign:'center',letterSpacing:'.2em'}));break;
 case 'photo-band':add(box(F,T-g.bleed,W+g.bleed,H*.58+g.bleed,{backgroundImage:'url("'+d.photo+'")',backgroundSize:'cover',backgroundPosition:'center'},'bc-photo'),titleEl({justifyContent:'flex-start'}),
  subEl(F+W*.1,T+H*.8,W*.8,8,{color:d.accent,fontSize:mm(Math.min(3.8,W*.028))}),authEl(F+W*.1,T+H*.9,W*.5),pubEl(F+W*.55,T+H*.9,W*.35,{textAlign:'right'}));break;
 case 'type-left':add(titleEl({justifyContent:'flex-end',lineHeight:1.25}),box(F+W*.12,T+H*.53,16,.6,{background:d.accent}),subEl(F+W*.12,T+H*.56,W*.76,H*.12,{lineHeight:1.6}),authEl(F+W*.12,T+H*.86,W*.76),pubEl(F+W*.12,T+H*.92,W*.76));break;
 case 'photo-full':add(box(F,0,W+g.bleed,g.height,{backgroundImage:'url("'+d.photo+'")',backgroundSize:'cover',backgroundPosition:'center 60%'},'bc-photo'),box(F+W*.1,T+H*.12,W*.8,H*.34,{background:'rgba(251,250,245,.9)'}),titleEl(ctr),
  subEl(F+W*.14,T+H*.34,W*.72,H*.1,{textAlign:'center',color:d.accent,fontSize:mm(Math.min(3.8,W*.03))}),authEl(F+W*.1,T+H*.88,W*.8,{textAlign:'center',color:'#fff',textShadow:'0 0 2mm rgba(0,0,0,.45)'}));break;
 case 'academic':add(box(F,T-g.bleed,W*.09,H+2*g.bleed,{background:d.ink}),box(F+W*.09,T-g.bleed,1.2,H+2*g.bleed,{background:d.accent}),box(F+W*.2,T+H*.1,W*.7,6,{fontFamily:sans,fontSize:mm(2.8),letterSpacing:'.28em',color:d.accent},'bc-el bc-label',d.label),
  titleEl({justifyContent:'flex-start'}),subEl(F+W*.2,T+H*.5,W*.7,H*.1,{fontFamily:sans,fontSize:mm(Math.min(3.8,W*.027)),lineHeight:1.6}),box(F+W*.2,T+H*.64,W*.7,.3,{background:d.ink}),
  authEl(F+W*.2,T+H*.67,W*.7,{fontSize:mm(Math.min(3.8,W*.027))}),pubEl(F+W*.2,T+H*.9,W*.7,{color:d.ink,letterSpacing:'.12em'}));break;
 case 'scripture':add(box(F,T-g.bleed,W+g.bleed,H*.62+g.bleed,{background:d.field}),box(F+W*.1,T+H*.11,W*.8,6,{textAlign:'center',fontFamily:"'EB Garamond',serif",fontSize:mm(3.2),letterSpacing:'.3em',color:d.accent},'bc-el bc-label',d.label),
  box(F+W*.42,T+H*.16,W*.16,.4,{background:d.accent}),titleEl({...ctr,color:d.fieldInk}),box(F+W*.42,T+H*.53,W*.16,.4,{background:d.accent}),
  subEl(F+W*.1,T+H*.66,W*.8,H*.1,{textAlign:'center',fontFamily:serif,color:d.ink}),authEl(F+W*.1,T+H*.8,W*.8,{textAlign:'center'}),pubEl(F+W*.1,T+H*.9,W*.8,{textAlign:'center',letterSpacing:'.2em'}));break;
 case 'series-band':add(box(F,T-g.bleed,W+g.bleed,H*.27+g.bleed,{background:d.accent}),box(F+W*.1,T+H*.1,W*.8,7,{fontFamily:sans,fontSize:mm(3.2),letterSpacing:'.2em',color:'#f6efe0'},'bc-el bc-label',(I.series||d.label)+(I.volume?'  ·  '+I.volume:'')),
  titleEl({justifyContent:'flex-start'}),box(F+W*.1,T+H*.62,W*.2,.8,{background:d.accent}),subEl(F+W*.1,T+H*.65,W*.8,H*.1,{fontFamily:serif,color:d.accent}),authEl(F+W*.1,T+H*.84,W*.8),pubEl(F+W*.1,T+H*.91,W*.8,{color:d.ink}));break;
 case 'arch':add(box(F+W*.14,T+H*.16,W*.72,H*.58,{background:d.field,borderRadius:mm(W*.36)+' '+mm(W*.36)+' 2mm 2mm'}),box(F+W*.38,T+H*.25,W*.24,.5,{background:d.accent}),titleEl(ctr),
  subEl(F+W*.2,T+H*.58,W*.6,H*.1,{textAlign:'center',fontFamily:serif,color:d.accent}),authEl(F+W*.1,T+H*.8,W*.8,{textAlign:'center',letterSpacing:'.12em'}),pubEl(F+W*.1,T+H*.9,W*.8,{textAlign:'center'}));break;
 case 'textbook':add(box(F,T-g.bleed,W+g.bleed,H*.45+g.bleed,{background:d.field}),box(F+W*.1,T+H*.08,W*.5,7,{fontFamily:sans,fontSize:mm(3.2),fontWeight:700,letterSpacing:'.1em',color:'#dfe8f7'},'bc-el bc-label',I.series||d.label),
  titleEl({fontFamily:sans,fontWeight:800,color:d.fieldInk,justifyContent:'flex-end',lineHeight:1.25}),subEl(F+W*.1,T+H*.5,W*.8,H*.1,{fontFamily:sans,fontWeight:600,color:d.accent,fontSize:mm(Math.min(4.4,W*.032))}),
  box(F+W*.1,T+H*.62,W*.8,.3,{background:'#c9d3e6'}),authEl(F+W*.1,T+H*.66,W*.8,{color:d.ink}),box(F,T+H*.94,W+g.bleed,H*.06+g.bleed,{background:d.accent}),pubEl(F+W*.1,T+H*.88,W*.8,{color:d.ink,fontWeight:700}));break;
 case 'workbook':{const lines=[];for(let k=0;k<9;k++)lines.push(box(F+W*.1,T+H*(.52+k*.038),W*.8,.25,{background:'#d9cfbd'}));
  add(box(F+W*.1,T+H*.07,W*.8,6,{fontFamily:sans,fontSize:mm(3),fontWeight:700,letterSpacing:'.12em',color:d.accent},'bc-el bc-label',I.series||d.label),titleEl({fontFamily:sans,fontWeight:800,justifyContent:'flex-start',lineHeight:1.25}),
   subEl(F+W*.1,T+H*.39,W*.8,H*.08,{fontFamily:sans,color:d.accent,fontWeight:600}),...lines,box(F+W*.1,T+H*.52,6,6,{border:'0.35mm solid '+d.accent,borderRadius:'1mm'}),box(F+W*.1,T+H*.594,6,6,{border:'0.35mm solid '+d.accent,borderRadius:'1mm'}),
   authEl(F+W*.1,T+H*.88,W*.6),pubEl(F+W*.55,T+H*.88,W*.35,{textAlign:'right',color:d.ink}));break}
 case 'vertical':add(box(F+sp.X,T+sp.Y,sp.Wm,sp.Hm,{writingMode:'vertical-rl',textOrientation:'upright',fontFamily:serif,fontSize:mm(ft.size),lineHeight:1.5,fontWeight:500,letterSpacing:'.12em',whiteSpace:'pre-line'},'bc-el bc-title',ft.text),
  box(F+W*.52,T+H*.1,.3,H*.62,{background:d.accent}),sub?box(F+W*.42,T+H*.1,W*.08,H*.5,{writingMode:'vertical-rl',fontFamily:serif,fontSize:mm(Math.min(3.6,W*.026)),letterSpacing:'.1em',color:d.accent,whiteSpace:'nowrap',overflow:'hidden'},'bc-el bc-sub',sub):null,
  authEl(F+W*.1,T+H*.84,W*.6),pubEl(F+W*.1,T+H*.9,W*.6));break;
 case 'booklet':add(box(F+W*.1,T+H*.18,W*.3,1.6,{background:d.ink}),titleEl({fontFamily:sans,fontWeight:900,lineHeight:1.25,justifyContent:'flex-start',paddingTop:'2mm'}),subEl(F+W*.1,T+H*.66,W*.8,H*.12,{fontFamily:sans,fontWeight:600,fontSize:mm(Math.min(5,W*.036)),lineHeight:1.45}),
  authEl(F+W*.1,T+H*.86,W*.8,{fontWeight:600}),pubEl(F+W*.1,T+H*.92,W*.8,{color:d.ink}));break;
 case 'story':add(box(F+W*.08,T+H*.07,W*.84,H*.6,{backgroundImage:'url("'+d.photo+'")',backgroundSize:'cover',backgroundPosition:'center',borderRadius:'4mm'},'bc-photo'),box(F+W*.1,T+H*.69,W*.8,H*.16,{background:'#fffaf2',borderRadius:'3mm',border:'0.3mm solid '+d.accent}),
  titleEl({...ctr,lineHeight:1.25}),subEl(F+W*.1,T+H*.86,W*.8,6,{textAlign:'center',color:d.accent,fontFamily:serif,fontSize:mm(Math.min(3.6,W*.027))}),authEl(F+W*.1,T+H*.91,W*.8,{textAlign:'center'}));break;
 case 'atlas':{const grid='repeating-linear-gradient(0deg,rgba(210,178,111,.22) 0 .25mm,transparent .25mm 12mm),repeating-linear-gradient(90deg,rgba(210,178,111,.22) 0 .25mm,transparent .25mm 12mm)';
  add(box(F,T-g.bleed,W+g.bleed,H+2*g.bleed,{backgroundImage:grid}),box(F+W*.78,T+H*.07,W*.12,W*.12,{border:'0.35mm solid '+d.accent,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'EB Garamond',serif",fontSize:mm(W*.045),color:d.accent},'bc-el bc-compass','N'),
   box(F+W*.1,T+H*.1,W*.6,7,{fontFamily:"'EB Garamond',serif",fontSize:mm(3.4),letterSpacing:'.3em',color:d.accent},'bc-el bc-label',(I.series||d.label)+(I.volume?' · '+I.volume:'')),
   box(F,T+H*.55,W+g.bleed,H*.3,{background:d.field}),titleEl({color:d.fieldInk,justifyContent:'center'}),subEl(F+W*.1,T+H*.78,W*.8,H*.06,{color:'#5b4a2a',fontFamily:serif}),authEl(F+W*.1,T+H*.89,W*.6),pubEl(F+W*.6,T+H*.89,W*.3,{textAlign:'right'}))}break;
 /* ---- PA-PUBLISHING-DESIGN-REFERENCE-DRIVEN-UPGRADE-01 review candidates ---- */
 case 'color-field':add(box(F+W*.2,T-g.bleed,W*.8+g.bleed,H*.6+g.bleed,{background:d.field}),
   box(F+W*.08,T+H*.43,W*.2,W*.2,{background:d.accent,borderRadius:'50%'}),
   box(F+W*.1,T+H*.62,W*.12,.5,{background:d.ink}),
   titleEl({fontFamily:serif,fontWeight:600,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start'}),
   subEl(F+W*.1,T+H*.83,W*.62,H*.05,{fontFamily:sans,fontSize:mm(Math.min(3.2,W*.024)),color:'#555'}),authEl(F+W*.1,T+H*.9,W*.5),pubEl(F+W*.55,T+H*.9,W*.35,{textAlign:'right',color:d.ink}));break;
 case 'photo-margin':add(box(F+W*.1,T+H*.08,W*.8,H*.56,{backgroundImage:'url("'+d.photo+'")',backgroundSize:'cover',backgroundPosition:'center'}),
   box(F+W*.47,T+H*.66,W*.06,.35,{background:d.accent}),
   titleEl({...ctr,fontWeight:500,letterSpacing:'.02em'}),subEl(F+W*.12,T+H*.82,W*.76,H*.05,{textAlign:'center',color:'#6a6258',fontSize:mm(Math.min(3.2,W*.024))}),
   authEl(F+W*.1,T+H*.88,W*.8,{textAlign:'center'}),pubEl(F+W*.1,T+H*.93,W*.8,{textAlign:'center'}));break;
 case 'graphic-shapes':add(box(F+W*.38,T+H*.3,W*.9,W*.9,{background:d.field,borderRadius:'50%'}),
   box(F-g.bleed,T+H*.72,W*.56+g.bleed,W*.56,{background:d.accent,borderRadius:mm(W*.28)+' '+mm(W*.28)+' 0 0'}),
   box(F+W*.1,T+H*.37,W*.16,W*.16,{border:'0.6mm solid '+d.ink,borderRadius:'50%'}),
   titleEl({fontFamily:serif,fontWeight:700,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start'}),
   authEl(F+W*.1,T+H*.9,W*.5,{color:'#fff'}),pubEl(F+W*.55,T+H*.9,W*.35,{textAlign:'right',color:'#fff'}),
   sub?box(F+W*.1,T+H*.36+W*.2,W*.5,H*.1,{fontFamily:sans,fontSize:mm(Math.min(3.3,W*.025)),lineHeight:1.5,wordBreak:'keep-all'},'bc-el bc-sub',sub):null);break;
 case 'giant-type':add(titleEl({fontFamily:sans,fontWeight:900,lineHeight:1.08,letterSpacing:'-.03em',textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',color:d.ink}),
   box(F+W*.08,T+H*.72,W*.84,.5,{background:d.ink,opacity:.9}),
   subEl(F+W*.08,T+H*.75,W*.84,H*.08,{fontFamily:sans,fontWeight:500,color:d.ink}),authEl(F+W*.08,T+H*.88,W*.6,{color:d.ink,fontWeight:700}),pubEl(F+W*.6,T+H*.88,W*.32,{textAlign:'right',color:d.accent}));break;
 case 'swiss-grid':{const gl='0.2mm solid #d4d4d4';add(box(F+W/3,T-g.bleed,0,H+2*g.bleed,{borderLeft:gl}),box(F+2*W/3,T-g.bleed,0,H+2*g.bleed,{borderLeft:gl}),box(F,T+H*.34,W+g.bleed,0,{borderTop:gl}),box(F,T+H*.67,W+g.bleed,0,{borderTop:gl}),
   box(F+W/3,T+H*.34,W/3,H*.33,{background:d.accent}),
   box(F+W*.07,T+H*.36,W*.22,8,{fontFamily:sans,fontSize:mm(Math.min(7,W*.05)),fontWeight:700,color:d.accent},'bc-el bc-label',I.volume?String(I.volume).padStart(2,'0'):''),
   titleEl({fontFamily:sans,fontWeight:700,lineHeight:1.25,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start',letterSpacing:'-.01em'}),
   subEl(F+W*.07,T+H*.27,W*.56,H*.06,{fontFamily:sans,fontSize:mm(Math.min(3,W*.022)),color:'#555'}),authEl(F+W*.07,T+H*.7,W*.25,{fontSize:mm(Math.min(3.2,W*.024))}),pubEl(F+2*W/3+W*.03,T+H*.92,W*.28,{color:d.ink}))}break;
 case 'classic-rules':add(box(F+W*.12,T+H*.16,W*.76,.5,{background:d.accent}),box(F+W*.12,T+H*.17,W*.76,.2,{background:d.accent}),
   box(F+W*.12,T+H*.2,W*.76,6,{fontFamily:"'EB Garamond',serif",fontSize:mm(3),letterSpacing:'.35em',color:d.accent,textAlign:'center'},'bc-el bc-label',(I.series||d.label)+(I.volume?' · '+I.volume:'')),
   titleEl({...ctr,fontWeight:600}),box(F+W*.44,T+H*.57,W*.12,.35,{background:d.ink}),
   subEl(F+W*.14,T+H*.6,W*.72,H*.08,{textAlign:'center',fontSize:mm(Math.min(3.4,W*.026))}),
   box(F+W*.12,T+H*.78,W*.76,.2,{background:d.accent}),box(F+W*.12,T+H*.785,W*.76,.5,{background:d.accent}),
   authEl(F+W*.12,T+H*.81,W*.76,{textAlign:'center'}),pubEl(F+W*.12,T+H*.9,W*.76,{textAlign:'center'}));break;
 case 'pattern-band':{const c1=d.accent,c2=d.field,pat=`repeating-conic-gradient(from 45deg at 50% 50%, ${c1} 0 25%, ${c2} 0 50%, #fff 0 75%, ${c2} 0 100%)`;
  add(box(F,T-g.bleed,W+g.bleed,H*.46+g.bleed,{backgroundImage:pat,backgroundSize:mm(W*.16)+' '+mm(W*.16)}),
   box(F+W*.1,T+H*.5,W*.8,6,{fontFamily:sans,fontSize:mm(2.8),fontWeight:700,letterSpacing:'.28em',color:d.accent},'bc-el bc-label',(I.series||d.label)+(I.volume?'  '+I.volume:'')),
   titleEl({fontFamily:serif,fontWeight:700,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start'}),
   subEl(F+W*.1,T+H*.78,W*.8,H*.07,{fontSize:mm(Math.min(3.3,W*.025)),color:'#444'}),authEl(F+W*.1,T+H*.88,W*.55),pubEl(F+W*.6,T+H*.88,W*.3,{textAlign:'right',color:d.ink}))}break;
 case 'bright-symbol':add(box(F+W*.7,T+H*.09,.5,H*.42,{background:d.accent}),box(F+W*.55,T+H*.2,W*.3,.5,{background:d.accent}),
   box(F+W*.46,T+H*.12,W*.48,W*.48,{border:'0.45mm solid '+d.accent,borderRadius:'50%'}),
   titleEl({fontFamily:sans,fontWeight:800,lineHeight:1.2,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-end',letterSpacing:'-.02em'}),
   subEl(F+W*.1,T+H*.81,W*.8,H*.06,{fontFamily:sans,fontSize:mm(Math.min(3.3,W*.025))}),authEl(F+W*.1,T+H*.9,W*.55,{fontWeight:700}),pubEl(F+W*.6,T+H*.9,W*.3,{textAlign:'right',color:d.ink}));break;
 case 'soft-light':add(box(F,T-g.bleed,W+g.bleed,H+2*g.bleed,{background:`linear-gradient(180deg, ${d.bg} 0%, ${d.bg2||d.bg} 100%)`}),
   box(F+W*.5-W*.035,T+H*.12,W*.07,W*.07,{background:d.accent,borderRadius:'50%',opacity:.85}),box(F+W*.5-.15,T+H*.12+W*.09,.3,H*.3,{background:d.accent}),
   titleEl({...ctr,fontWeight:400,letterSpacing:'.04em'}),subEl(F+W*.14,T+H*.75,W*.72,H*.06,{textAlign:'center',color:'#5a5868',fontSize:mm(Math.min(3.2,W*.024))}),
   authEl(F+W*.14,T+H*.86,W*.72,{textAlign:'center'}),pubEl(F+W*.14,T+H*.92,W*.72,{textAlign:'center'}));break;
 case 'cloth-label':{const cloth='repeating-linear-gradient(45deg, rgba(255,255,255,.035) 0 .4mm, transparent .4mm .9mm), repeating-linear-gradient(-45deg, rgba(0,0,0,.06) 0 .4mm, transparent .4mm .9mm)';
  add(box(F,T-g.bleed,W+g.bleed,H+2*g.bleed,{backgroundImage:cloth}),
   box(F+W*.18,T+H*.22,W*.64,H*.3,{background:d.field,boxShadow:'inset 0 0 0 .35mm '+d.accent+', inset 0 0 0 1.4mm '+d.field+', inset 0 0 0 1.7mm '+d.accent}),
   titleEl({...ctr,color:d.fieldInk,fontWeight:600}),
   sub?box(F+W*.22,T+H*.455,W*.56,H*.05,{fontSize:mm(Math.min(3,W*.022)),textAlign:'center',color:d.fieldInk,wordBreak:'keep-all'},'bc-el bc-sub',sub):null,
   box(F+W*.44,T+H*.6,W*.12,.35,{background:d.accent}),authEl(F+W*.12,T+H*.64,W*.76,{textAlign:'center',color:d.ink}),pubEl(F+W*.12,T+H*.9,W*.76,{textAlign:'center'}))}break;
 case 'series-number':add(box(F,T-g.bleed,W+g.bleed,H*.14+g.bleed,{background:d.accent}),
   box(F+W*.1,T+H*.05,W*.8,6,{fontFamily:sans,fontSize:mm(3),fontWeight:700,letterSpacing:'.22em',color:'#fff'},'bc-el bc-label',I.series||d.label),
   box(F+W*.07,T+H*.17,W*.86,H*.4,{fontFamily:sans,fontWeight:800,fontSize:mm(W*.4),lineHeight:1,letterSpacing:'-.05em',color:d.accent},'bc-el bc-volume',String(I.volume||'1').replace(/[^0-9A-Za-z]/g,'').slice(0,3)||'1'),
   box(F+W*.1,T+H*.59,W*.8,.4,{background:d.ink}),
   titleEl({fontFamily:sans,fontWeight:700,lineHeight:1.25,textAlign:'left',alignItems:'flex-start',justifyContent:'flex-start'}),
   subEl(F+W*.1,T+H*.77,W*.8,H*.06,{fontFamily:sans,fontSize:mm(Math.min(3.2,W*.024)),color:'#555'}),authEl(F+W*.1,T+H*.88,W*.55),pubEl(F+W*.6,T+H*.88,W*.3,{textAlign:'right',color:d.ink}));break;
 }
 root_.append(...front);const _sp=root_.querySelector('.bc-spine');if(_sp)root_.append(_sp);
 /* safe area of the front panel (screen only) */
 root_.append(box(F+5,T+5,W-10,H-10,{border:'0.2mm dotted #6aa9d8',pointerEvents:'none'},'bc-guide bc-safe'));
 if(!ft.ok)root_.append(box(F+sp.X,T+sp.Y,sp.Wm,sp.Hm,{outline:'0.5mm dashed #e0457b',pointerEvents:'none'},'bc-guide bc-warn'));
 /* back */
 const BK=d.back||{},plan=backPlan(doc,BK),bx=B+W*(BK.x||.12),bw=W*(BK.w||.76),cssOf={tagline:f=>({fontFamily:serif,fontWeight:BK.tagWeight||600,...(BK.tagCss||{})}),blurb:()=>({}),recommend:()=>({borderLeft:'0.4mm solid '+d.accent,paddingLeft:'3mm'}),authorBio:()=>({opacity:.85})};
 for(const it of plan.items)root_.append(box(bx,T+it.y,bw,it.h,{fontSize:mm(it.f),lineHeight:it.lh,wordBreak:'keep-all',whiteSpace:'pre-line',overflow:'hidden',color:(it.key==='tagline'&&BK.tagInk)||d.backInk||d.ink,...cssOf[it.key](it.f)},'bc-el bc-'+it.key,it.text));
 if(plan.empty)root_.append(box(bx,T+H*.12,bw,H*.3,{border:'0.25mm dashed #b9a98a',color:'#9a8f7b',fontFamily:sans,fontSize:mm(3),display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center',padding:'4mm'},'bc-guide','도서 정보에서 책 소개·추천의 글·지은이 소개를 입력하면 이 자리에 들어갑니다. (인쇄되지 않는 안내)'));
 const valid=I.isbn&&isbn13Valid(I.isbn),sample=valid&&isSampleIsbn(I.isbn),svg=valid?barcodeSVG(I.isbn):null;
 if(svg){const bc=box(B+W-12-BARCODE.w,T+H-12-BARCODE.h,BARCODE.w,BARCODE.h,{},sample?'bc-guide bc-barcode':'bc-barcode');bc.innerHTML=svg;root_.append(bc);if(sample)root_.append(box(B+W-12-BARCODE.w,T+H-12-BARCODE.h-6,BARCODE.w,5,{fontFamily:sans,fontSize:mm(2.4),color:'#e0457b',textAlign:'center'},'bc-guide','시험용 ISBN · 인쇄 안 됨'))}
 else root_.append(box(B+W-12-38,T+H-12-26,38,26,{border:'0.25mm dashed #b9a98a',background:'rgba(255,255,255,.82)',color:'#9a8f7b',fontFamily:sans,fontSize:mm(2.3),display:'flex',alignItems:'center',justifyContent:'center',textAlign:'center',whiteSpace:'pre-line'},'bc-guide',I.isbn?'ISBN 확인 필요\n바코드 미생성':'ISBN 입력 시\n바코드 생성'));
 if(pub)root_.append(box(B+12,T+H-12-12,W*.5,6,{fontFamily:serif,fontSize:mm(3.4),letterSpacing:'.18em',fontWeight:600,color:BK.pubInk||d.accent},'bc-el bc-wordmark',pub));
 if(I.price)root_.append(box(B+12,T+H-12-5,40,5,{fontFamily:sans,fontSize:mm(3)},'bc-el bc-price','값 '+I.price));
 /* PA-POD-PREFLIGHT: logos are only ever the user's own files (doc.pod.logos); nothing is bundled or drawn */
 if(doc.pod&&doc.pod.logos&&opts.logos!==false)for(const [k,x0] of [['front',F],['spine',g.spine>0?g.spineX+(g.spine-(opts.spineZoneMm||g.spine))/2:null]]){const l=doc.pod.logos[k];if(!l||x0==null||!/^data:image\/(png|jpeg|webp);base64,/.test(l.src||''))continue;const im=el('img','bc-logo bc-logo-'+k,{position:'absolute',left:mm(x0+Number(l.x||0)),top:mm(T+Number(l.y||0)),height:mm(Number(l.h)||10),width:mm((Number(l.h)||10)*(Number(l.ratio)||1)),objectFit:'contain',zIndex:3});im.src=l.src;im.alt=k==='front'?'앞표지 로고':'책등 로고';root_.append(im)}
 /* trim and spine guides (screen only) */
 const guide=(x,y,w,h,c)=>root_.append(box(x,y,w,h,{border:'0.25mm dashed '+c,pointerEvents:'none'},'bc-guide'));
 guide(g.bleed,g.bleed,g.width-2*g.bleed,g.height-2*g.bleed,'#e0457b');if(g.spine>0)guide(g.spineX,0,g.spine,g.height,'#2fa36b');
 if(d.photoPos&&/^[a-z0-9% .]+$/i.test(d.photoPos))root_.querySelectorAll('.bc-photo').forEach(e=>{e.style.backgroundPosition=d.photoPos});
 return {el:root_,geometry:g,design:d,title:ft,back:plan}}
const api={catalog,groups,FAMILIES,LEGACY_GROUP,PLATFORM,PAPER,DESIGNS,BARCODE,SAMPLE_ISBNS,forCollection,geometry,status,build,isbn13Valid,isSampleIsbn,ean13Bits,barcodeSVG,titleSize,titleLayout,frontSpec,frontTitle,spinePlan,spineEstimate,backPlan};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBBookCover=api;
})(typeof globalThis!=='undefined'?globalThis:this);
