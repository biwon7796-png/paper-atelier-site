/* PA-BOOK-PACKAGE-AUTO-TYPESETTING-01: publication signatures (design layer only).
   A signature is a versioned design definition: page defaults, CSS scope and font manifest. Content packages
   never contain design; a document records {id, version, layoutEngine, packageSchema, fonts} so the same
   version can be re-applied later. Each version keeps its own CSS scope (ed-sig-<id>-<x-y-z>) in signatures.css;
   a new version adds a new scope and never edits an old one. Font set hashes are checked by the tests. */
(function(root){
'use strict';
const ENGINE='paper-atelier-editorial-layout/1.0.0',SCHEMA='1.0.0';
const F={serifKR:{family:'Noto Serif KR',css:'fonts/editorial-fonts.css',license:'fonts/editorial/noto-serif-kr/LICENSE',files:248,setSha256:'557f19614881024232fb0da1b0072f1201b7dcf7bf814fbba4c20e16ec7b8416'},
 sansKR:{family:'Noto Sans KR',css:'fonts/editorial-fonts.css',license:'fonts/editorial/noto-sans-kr/LICENSE',files:124,setSha256:'482db7f9e784c9df01a63b25fcc8becaf01cd8904e4cc214505acf7e6169fea9'},
 garamond:{family:'EB Garamond',css:'fonts/editorial-fonts.css',license:'fonts/editorial/eb-garamond/LICENSE',files:21,setSha256:'0378b65db836162d863714a6e2f641d6790c2781522ab3f699e9c1e6c1588b5f'},
 hebrew:{family:'Noto Serif Hebrew',css:'fonts/editorial-fonts.css',license:'fonts/editorial/noto-serif-hebrew/LICENSE',files:6,setSha256:'35addb3e065b313c2e0ae6bc5cc8904e2613676d76e1df607353391f0988a069'},
 batang:{family:'Gowun Batang',css:'fonts/fonts.css',license:'fonts/OFL-gowun-batang.txt',files:190,setSha256:'a0a7ab8f0aef16661fb5bbced14bc5d480ca5ae8316ab7b1283c17e15e1d24c6'}};
const DEFS=[
 {id:'classic-editorial',version:'1.0.0',name:'Classic Editorial',genres:['essay','humanities','theology','commentary','study'],page:null,fonts:[F.serifKR,F.sansKR,F.garamond,F.hebrew],note:'기존 기본 조판(2026-12-22 승인)을 그대로 씀. 추가 CSS 없음.'},
 {id:'bible-atlas',version:'1.0.0',name:'말씀의숲 성경아틀라스',genres:['atlas','image-led'],page:{width:188,height:254,margins:{inner:20,outer:18,top:22,bottom:20}},toc:{levels:['chapter']},fonts:[F.serifKR,F.sansKR,F.garamond,F.hebrew],
  basis:'성경아틀라스 제1권 조판 기준(188×254mm, 본문 명조·보조 고딕, 본문색 #1d2926, 보조색 #68716d, 괘선 #c5c9bf)을 앱의 라이선스 서체(Noto)로 옮김. 원 조판의 나눔 서체는 앱에 없어 대체.'},
 {id:'bible-atlas',version:'1.1.0',name:'말씀의숲 성경아틀라스',genres:['atlas','image-led'],page:{width:188,height:254,margins:{inner:20,outer:18,top:22,bottom:20}},toc:{levels:['chapter']},layout:{colGap:6,headsOnlyNoBreak:true},rules:'atlas-columns-1',fonts:[F.serifKR,F.sansKR,F.garamond,F.hebrew],
  basis:'1.0.0 기준선을 보존하고, 승인본의 1단·2단 혼합 편집을 공통 엔진의 단 묶음으로 구현. 장 도입 전용 쪽, 세로 지도 + 측면 설명, 가로 지도·사진 전폭 + 2단 설명, 참고문헌·사진 출처 2단.'},
 {id:'bible-atlas',version:'1.2.0',name:'말씀의숲 성경아틀라스',genres:['atlas','image-led'],page:{width:188,height:254,margins:{inner:20,outer:18,top:22,bottom:20}},toc:{levels:['chapter']},layout:{colGap:6,headsOnlyNoBreak:true,keepGroups:true},rules:'atlas-columns-1',cssExtends:'1.1.0',
  components:{'chapter-opener':{},'case-study':{},'research-questions':{},'references':{style:'standard'},'academic-table':{},'map-notes':{fitMin:0.8},'photo-text':{fitMin:0.56},'multilingual':{},'terrain-diagram':{},'spread':{}},fonts:[F.serifKR,F.sansKR,F.garamond,F.hebrew],
  basis:'1.1.0 기준선을 보존하고, 공통 구성 요소(장 도입·사례 연구·연구 질문·참고문헌 1단 표준·학술 표·다국어 조판·펼침면)를 얹은 전문 북디자인 판.'},
 {id:'bible-atlas',version:'1.2.1',name:'말씀의숲 성경아틀라스',genres:['atlas','image-led'],page:{width:188,height:254,margins:{inner:20,outer:18,top:22,bottom:20}},toc:{levels:['chapter']},layout:{colGap:6,headsOnlyNoBreak:true,keepGroups:true},rules:'atlas-columns-1',cssExtends:['1.1.0','1.2.0'],
  components:{'chapter-opener':{},'case-study':{mergeKicker:true},'research-questions':{},'references':{style:'standard',imageCredits:'compact'},'academic-table':{},'map-notes':{fitMin:0.9},'photo-text':{fitMin:0.56},'multilingual':{scriptRuns:true},'terrain-diagram':{},'figure-readability':{minScale:0.9},'spread':{}},fonts:[F.serifKR,F.sansKR,F.garamond,F.hebrew],
  basis:'1.2.0 최종 디자인 결정(2026-12-23): 사례 번호·키커 중복 제거, 사진 최소 56% 유지, 지도·도식 90% 미만 축소 금지, 사진 출처 2단 압축형. 참고문헌은 1단.'},
 {id:'devotional',version:'1.0.0',name:'묵상집',genres:['devotional','sermon'],page:{width:128,height:188,margins:{inner:17,outer:14,top:18,bottom:18}},toc:{levels:['chapter']},fonts:[F.batang,F.sansKR,F.garamond,F.hebrew]},
 {id:'reading-notes',version:'1.0.0',name:'독서 연구집',genres:['reading'],page:{width:148,height:210,margins:{inner:19,outer:15,top:20,bottom:20}},fonts:[F.serifKR,F.sansKR,F.garamond]},
 /* BN-PA-BIBLE-COMMENTARY-EXPORT-01 — 성경 주석 시그니처 4종 (JBC 가져오기용). 판형은 문서가 고른 것을 그대로 둔다(page:null).
    design:'pending' — 캡틴 디자인 승인 전 후보. 승인되면 이 필드만 바꾸고 CSS 범위는 그대로 둔다. */
 {id:'jbc-personal',version:'1.0.0',name:'JBC 개인 연구성경 (본문 아래 주석)',genres:['bible-commentary'],code:'JBC-SIGNATURE-01',design:'pending',layout:{keepGroups:true},page:null,toc:{levels:['chapter','h1']},fonts:[F.serifKR,F.sansKR,F.garamond,F.hebrew]},
 {id:'jbc-study',version:'1.0.0',name:'JBC 전문 스터디 바이블 (상단 본문 · 하단 주석)',genres:['bible-commentary'],code:'JBC-SIGNATURE-02',design:'pending',layout:{keepGroups:true},page:null,toc:{levels:['chapter','h1']},fonts:[F.serifKR,F.sansKR,F.garamond,F.hebrew]},
 {id:'jbc-pastor',version:'1.0.0',name:'JBC 목회자 연구성경 (좌우 대조)',genres:['bible-commentary'],code:'JBC-SIGNATURE-03',design:'pending',layout:{keepGroups:true},page:null,toc:{levels:['chapter','h1']},fonts:[F.serifKR,F.sansKR,F.garamond,F.hebrew]},
 {id:'jbc-worbs',version:'1.0.0',name:'JBC WORBS 전문 주석집 (학술)',genres:['bible-commentary'],code:'JBC-SIGNATURE-04',design:'pending',layout:{keepGroups:true},page:null,toc:{levels:['chapter','h1']},fonts:[F.serifKR,F.sansKR,F.garamond,F.hebrew]},
 /* DR-PA-RESEARCH-EXPORT-01 — 독서 출판 시그니처 6종 (DeepReading DRX 가져오기용). 판형은 문서가 고른 것 (page:null). design:'pending' — 캡틴 디자인 승인 전 후보 */
 {id:'dr-notes',version:'1.0.0',name:'DR 깊이 읽는 독서노트',genres:['reading-research'],code:'DR-01',design:'pending',layout:{keepGroups:true},page:null,toc:{levels:['chapter','h1']},fonts:[F.serifKR,F.sansKR,F.garamond]},
 {id:'dr-binder',version:'1.0.0',name:'DR 심층 독서 연구 바인더',genres:['reading-research'],code:'DR-02',design:'pending',layout:{keepGroups:true},page:null,toc:{levels:['chapter','h1']},fonts:[F.serifKR,F.sansKR,F.garamond]},
 {id:'dr-quotes',version:'1.0.0',name:'DR 인용과 사유의 서재',genres:['reading-research'],code:'DR-03',design:'pending',layout:{keepGroups:true},page:null,toc:{levels:['chapter']},fonts:[F.serifKR,F.sansKR,F.garamond]},
 {id:'dr-academic',version:'1.0.0',name:'DR 전문 학술 연구서',genres:['reading-research'],code:'DR-04',design:'pending',layout:{keepGroups:true},page:null,toc:{levels:['chapter','h1']},fonts:[F.serifKR,F.sansKR,F.garamond]},
 {id:'dr-topics',version:'1.0.0',name:'DR 주제별 지식 총서',genres:['reading-research'],code:'DR-05',design:'pending',layout:{keepGroups:true},page:null,toc:{levels:['chapter','h1']},fonts:[F.serifKR,F.sansKR,F.garamond]},
 {id:'dr-journal',version:'1.0.0',name:'DR 사유의 기록',genres:['reading-research'],code:'DR-06',design:'pending',layout:{keepGroups:true},page:null,toc:{levels:['chapter','h1']},fonts:[F.serifKR,F.sansKR,F.garamond]}];
const key=(id,v)=>id+'@'+v;const BY=new Map(DEFS.map(d=>[key(d.id,d.version),Object.freeze(d)]));
function get(id,version){if(version)return BY.get(key(id,version))||null;const all=DEFS.filter(d=>d.id===id);return all.length?all[all.length-1]:null}
function className(sig){if(!sig)return '';const id=typeof sig==='string'?sig.split('@')[0]:sig.id;const v=typeof sig==='string'?sig.split('@')[1]:sig.version;const d=get(id,v);if(!d)return 'ed-sig-missing';if(id==='classic-editorial')return '';const base=d.cssExtends?[].concat(d.cssExtends).map(v=>'ed-sig-'+d.id+'-'+v.replace(/\./g,'-')+' ').join(''):'';return base+'ed-sig-'+d.id+'-'+d.version.replace(/\./g,'-')}
function record(id,version){const d=get(id,version);if(!d)return null;return {id:d.id,version:d.version,layoutEngine:ENGINE,packageSchema:SCHEMA,fonts:d.fonts.map(f=>({family:f.family,files:f.files,setSha256:f.setSha256,license:f.license}))}}
/* atlas-columns-1 (bible-atlas@1.1.0): automatic page-type selection from structure and asset data only
   (no chapter numbers or file names). Text is never changed; only layout fields are set: col, placement,
   breakBefore, openerFull, colManual. A field the user set by hand (colManual / layoutManual) is kept. */
function atlasColumns1(doc,def){const page=def.page,cw=page.width-page.margins.inner-page.margins.outer,ch=page.height-page.margins.top-page.margins.bottom,colW=(cw-(def.layout.colGap||6))/2;
 const bl=doc.blocks;const isHead=b=>/^h[123]$/.test(b.type)||b.type==='numbered-heading';const refsComp=new Set(['bibliography','image-credits','index','scripture-index']);let comp=null,group=null,afterHead=false,groupHasBigFigure=false;
 const figH=b=>{const px=b.pixels;if(!px)return null;const w=Math.min(cw,b.widthMm||cw);return w*px[1]/px[0]};
 for(let i=0;i<bl.length;i++){const b=bl[i];if(b.layoutManual)continue;
  if(b.type==='chapter'){comp=b.component||null;if(!comp)b.openerFull=true;group=null;continue}
  if(['toc','title-page','half-title','colophon','part','dedication','about-author'].includes(b.type))continue;
  /* a new page-type group from the manuscript's own layout hint */
  if(b.pageGroup&&b.pageGroup!==group){group=b.pageGroup;const items=[];for(let j=i;j<bl.length&&bl[j].pageGroup===group;j++)items.push(bl[j]);const big=items.find(x=>x.type==='figure'&&(figH(x)||0)>ch*.55);groupHasBigFigure=!!big;
   if(/^mapFull/.test(b.layoutPage||'')&&big&&!b.breakBefore)b.breakBefore=true;
   /* a page that opens with its heading and holds a table: start it on a new page so the heading is not stranded above a table that moves on */
   if(!b.breakBefore&&(isHead(b)||(b.type==='para'&&b.role==='kicker'))&&items.some(x=>x.type==='table'||x.type==='morph'))b.breakBefore=true}
  if(isHead(b)){afterHead=true;/* small headings inside the body (h3, unkickered) run inside the columns, as in the approved pages */
   const lv=b.type==='numbered-heading'?(b.level||2):Number(b.type[1]);if(lv>=3&&!b.kicker&&!comp){const nx=bl[i+1];if(nx&&['para','list','insight','emphasis'].includes(nx.type)&&!nx.layoutManual)b.col=2}continue}
  if(b.type==='para'&&b.role==='kicker'){b.keepNext=true;continue}
  if(b.type==='quote'&&afterHead){afterHead=false;b.lead=true;b.keepNext=true;continue}/* lead sentence under a heading stays full width */
  afterHead=false;
  if(b.type==='table'||b.type==='morph'||b.type==='hebrew'||b.type==='greek'||b.type==='scripture')continue;
  if(b.type==='figure'){const px=b.pixels;const portrait=px&&px[1]/px[0]>1.15;const w=b.widthMm||cw;
   const beside=[];for(let j=i+1;j<bl.length&&bl[j].pageGroup===b.pageGroup&&!isHead(bl[j])&&bl[j].type!=='figure'&&bl[j].type!=='table';j++)beside.push(bl[j]);
   if(portrait&&w<=colW*1.25&&beside.length){b.col=2;b.widthMm=Math.min(w,colW);}/* narrow portrait map/photo with notes: left frame, notes beside it */
   else{delete b.col;b.placement=b.placement||'full-width'}continue}
  if(comp&&refsComp.has(comp)&&['para','list'].includes(b.type)){b.col=2;b.small=true;continue}
  if(['para','list','insight','emphasis'].includes(b.type))b.col=2}
 doc.layout={...(doc.layout||{}),colGap:def.layout.colGap||6};return doc}
const RULES={'atlas-columns-1':atlasColumns1};
/* applies the signature's page defaults to a document without touching its content */
function apply(doc,id,version){const d=get(id,version);if(!d)throw Error('시그니처를 찾을 수 없습니다: '+id+(version?'@'+version:''));const out=JSON.parse(JSON.stringify(doc));out.signature=record(d.id,d.version);if(d.page){out.page={...out.page,width:d.page.width,height:d.page.height,margins:{...(out.page.margins||{}),...d.page.margins}}}if(d.toc)out.toc={...(out.toc||{}),...d.toc};if(out.layout){delete out.layout.headsOnlyNoBreak;delete out.layout.keepGroups;delete out.layout.components}const LC=root.NBLayoutComponents||(typeof require==='function'?require('./layout-components.js'):null);if(LC)LC.clear(out);if(d.layout)out.layout={...(out.layout||{}),...d.layout};
 /* layout fields of another signature version are cleared first, so re-applying 1.0.0 gives the 1.0.0 result */
 for(const b of out.blocks||[])if(!b.layoutManual){delete b.col;delete b.openerFull;delete b.lead;delete b.keepNext;delete b.small;if(b.autoBreak){delete b.breakBefore;delete b.autoBreak}}
 if(d.rules&&RULES[d.rules]){const before=new Set((out.blocks||[]).filter(b=>b.breakBefore).map(b=>b.id));RULES[d.rules](out,d);for(const b of out.blocks)if(b.breakBefore&&!before.has(b.id))b.autoBreak=true}
 if(d.components){if(!LC)throw Error('조판 구성 요소 모듈이 없습니다');const before=new Set((out.blocks||[]).filter(b=>b.breakBefore).map(b=>b.id));LC.run(out,d.components);for(const b of out.blocks)if(b.breakBefore&&!before.has(b.id))b.autoBreak=true}return out}
const api={ENGINE,SCHEMA,DEFS,FONTS:F,get,className,record,apply,list:()=>DEFS.map(d=>({id:d.id,version:d.version,name:d.name,genres:d.genres}))};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBSignatures=api;
})(typeof window!=='undefined'?window:globalThis);
