/* NBLayoutComponents — reusable typesetting components (PA-BIBLE-ATLAS-SIGNATURE-V12-01).
   A component reads the document structure and sets optional layout fields on blocks. It never changes text,
   notes or assets. A signature lists the components it uses with options (def.components); any genre can
   use them. Blocks marked layoutManual are left as the user placed them. No chapter numbers or file names. */
(function(root){'use strict';
const isHead=b=>/^h[1-6]$/.test(b.type)||b.type==='numbered-heading';
const lvl=b=>b.type==='numbered-heading'?(b.level||2):Number(b.type[1]);
const plain=s=>String(s||'').replace(/\*\*|__|`/g,'').replace(/\[\^[^\]]+\]/g,'').trim();
const NUMBERED=/^\s*(\d{1,2})[.)]\s+\S/;
const REFS=new Set(['bibliography','image-credits','index','scripture-index']);
/* walk chapters: yields {chapter, component, blocks[]} */
function chapters(doc){const out=[];let cur=null;for(const b of doc.blocks||[]){if(b.type==='chapter'){cur={chapter:b,component:b.component||null,blocks:[]};out.push(cur);continue}if(cur)cur.blocks.push(b)}return out}

const C={};
/* 장 도입: a chapter opener page of its own (book chapters only, not front/back matter) */
C['chapter-opener']={label:'장 도입',apply(doc,o={}){for(const c of chapters(doc)){const b=c.chapter;if(b.layoutManual||c.component||b.chapterKind==='case-study')continue;if(o.fullPage!==false)b.openerFull=true}}};
/* 사례 연구: its own opener design for chapters the package marks kind:'case-study' (from the registry) */
C['case-study']={label:'사례 연구',apply(doc,o={}){for(const c of chapters(doc)){const b=c.chapter;if(b.layoutManual||b.chapterKind!=='case-study')continue;b.opener='case-study';b.openerFull=true;
  b.openerLabels={case:o.caseWord||'사례',purpose:o.purposeLabel||'연구 목적',question:o.questionLabel||'핵심 질문',keywords:o.keywordsLabel||'키워드'};if(o.mergeKicker)b.openerMergeKicker=true}}};
/* 연구 질문: a section whose body is three or more numbered sub-headings, each with its own short text,
   becomes a question page: grid cells keep question + reference + explanation together, 2 columns by default */
C['research-questions']={label:'연구 질문',apply(doc,o={}){const bl=doc.blocks||[];const minItems=o.minItems||3;let g=0;
  for(let i=0;i<bl.length;i++){const h=bl[i];if(!isHead(h)||NUMBERED.test(plain(h.text)))continue;const L=lvl(h);
   let j=i+1;const intro=[];while(j<bl.length&&!isHead(bl[j])&&bl[j].type!=='chapter'&&['para','quote','emphasis'].includes(bl[j].type)){intro.push(bl[j]);j++}
   const items=[];while(j<bl.length&&isHead(bl[j])&&lvl(bl[j])>=L&&NUMBERED.test(plain(bl[j].text))){const q=bl[j];const body=[];let k=j+1;
     while(k<bl.length&&!isHead(bl[k])&&bl[k].type!=='chapter'&&['para','list','quote','emphasis','scripture'].includes(bl[k].type)){body.push(bl[k]);k++}items.push({q,body});j=k}
   if(items.length<minItems||[h,...intro,...items.flatMap(x=>[x.q,...x.body])].some(b=>b.layoutManual))continue;
   const id='qg'+(++g);const len=items.map(x=>[x.q,...x.body].reduce((a,b)=>a+plain(b.text||(b.items||[]).join(' ')).length,0));
   const cols=o.cols||(Math.max(...len)>(o.longItem||420)?1:2);
   /* ownPage true: always a fresh page; 'auto' (default): the whole question set stays together, on this page if it fits, else on the next */
   if(o.ownPage===true&&!h.breakBefore)h.breakBefore=true;h.qset=id;h.keepNext=true;delete h.col;
   for(const b of intro){delete b.col;b.keepNext=true}
   items.forEach((x,n)=>{for(const b of [x.q,...x.body]){b.qgrid=id;b.qitem=n+1;b.qcols=cols;b.qkeep=o.ownPage!==false;delete b.col;delete b.small}});i=j-1}}};
/* 참고문헌·사진 출처: 'standard' = one column, hanging indent, open spacing (default); 'compact' = two columns, small */
C['references']={label:'참고문헌·사진 출처',apply(doc,o={}){const style0=o.style||'standard';
  for(const c of chapters(doc)){if(!REFS.has(c.component))continue;const style=c.component==='image-credits'&&o.imageCredits?o.imageCredits:style0;for(const b of c.blocks){if(b.layoutManual||!['para','list'].includes(b.type))continue;
   if(style==='compact'){b.col=2;b.small=true;delete b.lc}else{delete b.col;delete b.small;b.lc=(b.type==='list'?'ed-ref-entry':'ed-ref-note')}}}
  /* a chapter's own photo list (role credits) uses the same entry style */
  const cs=o.chapterCredits||'compact';for(const b of doc.blocks||[])if(b.role==='credits'&&b.type==='list'&&!b.layoutManual){if(cs==='compact'){b.col=2;b.small=true;delete b.lc}else{delete b.col;delete b.small;b.lc='ed-ref-entry'}}}};
/* 학술 표: a page group that opens with its heading and holds a table starts on a new page; caption stays with table */
C['academic-table']={label:'학술 표',apply(doc,o={}){const split=o.split!==false?{minRows:o.minRows||6,minEachSide:o.minEachSide||3}:null;if(split)doc.layout={...(doc.layout||{}),tableSplit:split};const bl=doc.blocks||[];let g=null;for(let i=0;i<bl.length;i++){const b=bl[i];if(!b.pageGroup||b.pageGroup===g)continue;g=b.pageGroup;
  const items=[];for(let j=i;j<bl.length&&bl[j].pageGroup===g;j++)items.push(bl[j]);if(b.layoutManual)continue;
  /* a table that may split travels with its heading (keep-with-next chain); only tables too short to split force a fresh page */
  const tabs=items.filter(x=>x.type==='table'||x.type==='morph');if(!tabs.length)continue;const short=tabs.some(t=>!split||(t.rows||[]).length<split.minRows);
  if(isHead(b)||(b.type==='para'&&b.role==='kicker')){if(short)b.breakBefore=true;else if(b.autoTableBreak!==false){delete b.breakBefore;delete b.autoBreak}}}}};
/* 다국어 타이포그래피: language words are kept whole; justification spreads between characters for Korean */
C['multilingual']={label:'다국어 타이포그래피',apply(doc,o={}){doc.typography={...(doc.typography||{}),justify:o.justify||'inter-character',keepLatinWords:true,prettyWrap:o.prettyWrap!==false,...(o.scriptRuns?{scriptRuns:true}:{})}}};
/* 지도와 해설·사진과 본문·지형 도식: placement is decided by atlas-columns rules; these entries record the policy so other
   signatures can opt in with the same rules (see signatures.js atlasColumns1) */
/* 지도와 해설·사진과 본문: column placement comes from atlas-columns rules; here full-width maps and photos become
   growable, so a page that would end with unused space can show its figure larger (candidates re-measured) */
const growable=(doc,kinds,o)=>{doc.layout={...(doc.layout||{}),growFigures:true,minPpi:o.minPpi||300};for(const b of doc.blocks||[])if(b.type==='figure'&&!b.layoutManual&&!b.col&&kinds(b)){b.growable=true;if(o.growMax)b.growMax=o.growMax;if(o.fitMin)b.fitMin=o.fitMin}};
C['map-notes']={label:'지도와 해설',apply(doc,o={}){growable(doc,b=>!!b.overlay||b.kind==='map'||/^지도/.test(plain(b.caption)),o)}};
C['photo-text']={label:'사진과 본문',apply(doc,o={}){growable(doc,b=>!b.overlay&&b.kind!=='map'&&!(b.pixels&&b.pixels[0]/b.pixels[1]>2.2)&&/^(사진|Photo)/.test(plain(b.caption)),o)}};
C['terrain-diagram']={label:'지형 도식',apply(doc){for(const b of doc.blocks||[])if(b.type==='figure'&&!b.layoutManual&&b.pixels&&b.pixels[0]/b.pixels[1]>2.2&&!b.col)b.placement=b.placement||'full-width'}};
/* 가독성 우선: maps, diagrams and other labelled academic figures are never drawn smaller than minScale of their set size */
C['figure-readability']={label:'지도·도식 가독성',apply(doc,o={}){const ms=o.minScale||0.9;for(const b of doc.blocks||[])if(b.type==='figure'&&!b.layoutManual&&(b.kind==='map'||b.kind==='diagram'||b.overlay||b.legend)){b.minScale=ms;if(b.growable&&(b.fitMin||0)<ms)b.fitMin=ms}}};
/* 펼침면: pagination looks at the facing page too (env.spread) */
C['spread']={label:'펼침면 배치',apply(doc,o={}){doc.layout={...(doc.layout||{}),spread:{mapNotesSameSpread:o.mapNotesSameSpread!==false,chapterRecto:o.chapterRecto!==false,lookahead:o.lookahead!==false}}}};

const LAYOUT_KEYS=['spread','tableSplit','growFigures','minPpi'];const BLOCK_KEYS=['qgrid','qitem','qcols','qkeep','qset','opener','openerLabels','openerMergeKicker','lc','growable','growMax','fitMin','minScale'];
function clear(doc){for(const b of doc.blocks||[])if(!b.layoutManual)for(const k of BLOCK_KEYS)delete b[k];if(doc.layout)for(const k of LAYOUT_KEYS)delete doc.layout[k];
  if(doc.typography){delete doc.typography.justify;delete doc.typography.keepLatinWords;delete doc.typography.prettyWrap;delete doc.typography.scriptRuns}}
function run(doc,spec){const used=[];for(const [name,opts] of Object.entries(spec||{})){const c=C[name];if(!c)throw Error('조판 구성 요소를 찾을 수 없습니다: '+name);c.apply(doc,opts||{});used.push(name)}
  doc.layout={...(doc.layout||{}),components:used};return doc}
const api={COMPONENTS:C,list:()=>Object.entries(C).map(([id,c])=>({id,label:c.label})),run,clear,chapters,NUMBERED};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBLayoutComponents=api;
})(typeof self!=='undefined'?self:globalThis);
