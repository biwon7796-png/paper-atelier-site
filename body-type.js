/* PA-PHASE-E-CLASSICAL-READING-STANDARD: 본문 조판 values and the 「고전 읽기」 (Classical Reading) preset.
   The preset repeats the body setting of the approved Christian Classics sample (PA-TY-06 body + PA-LY-01 margins). Those
   designs are not changed; the only difference is the line breaking, which opens a word on a loose line only.
   Values go where the engine already reads them (page.margins, bookStyle, typography), so preview and PDF share them. */
(function(root){
'use strict';
const M=()=>root.NBEdModel||(typeof require==='function'?require('./editorial-model.js'):null);
const E=()=>root.PATypeElements||(typeof require==='function'?require('./type-elements.js'):null);
const freeze=o=>{for(const v of Object.values(o))if(v&&typeof v==='object')freeze(v);return Object.freeze(o)};
const CLASSICAL=freeze({id:'classical-reading',version:'1.0.0',name:'고전 읽기',nameEn:'Classical Reading',from:['PA-TY-06','PA-LY-01'],
 para:{leading:1.78,indent:1,gap:4,align:'justify',lineBreak:'balanced',tracking:0},type:{bodyFont:'batang',size:9.6},margins:{inner:20,outer:18,top:18,bottom:22}});
const RANGE=freeze({size:[8,14,.1],leading:[1.3,2.2,.02],indent:[0,3,.5],gap:[0,14,.5],tracking:[-.05,.1,.005]});
/* foreign words in table cells: kept whole, or (the user's own choice) divided when a cell is too narrow */
const WORDS=['keep','split'],BREAKS=['balanced','word','syllable'],STYLE=['bodyFont','size','leading','indent','gap','align'];
function clean(v){const m=M(),o={};for(const [k,[lo,hi]] of Object.entries(RANGE))if(v[k]!=null&&v[k]!==''&&Number.isFinite(+v[k]))o[k]=Math.round(Math.min(hi,Math.max(lo,+v[k]))*1000)/1000;
 if(v.align==='left'||v.align==='justify')o.align=v.align;if(BREAKS.includes(v.lineBreak))o.lineBreak=v.lineBreak;if(WORDS.includes(v.tableWords))o.tableWords=v.tableWords;if(Object.hasOwn(m.BOOK_FONTS,v.bodyFont||''))o.bodyFont=v.bodyFont;return o}
/* what the book uses now */
function read(doc){const m=M(),b=m.bookStyleOf(doc)||m.BOOK_DEFAULT,t=doc.typography||{};return {bodyFont:b.bodyFont,size:b.size,leading:b.leading,indent:b.indent,gap:b.gap,align:b.align,tracking:m.trackingOf(doc),lineBreak:BREAKS.includes(t.lineBreak)?t.lineBreak:'syllable',tableWords:t.tableWords==='split'?'split':'keep'}}
/* writes only the values that differ from the book. margins: extra room for ring and perfect binding is kept */
function apply(doc,values={},{margins=null,typo}={}){if(doc.signature)throw Error('시그니처 조판을 쓰는 책에는 적용할 수 없습니다.');const m=M(),now=read(doc),v=clean(values),ch=Object.keys(v).filter(k=>v[k]!==now[k]);let page=null;
 if(margins){const g={...margins};g.inner+={ring:4,perfect:3}[doc.page.binding]||0;if(doc.page.width-g.inner-g.outer<60||doc.page.height-g.top-g.bottom<90)throw Error('이 책의 판형에는 여백이 너무 넓습니다.');page={...doc.page,margins:g}}
 const st=ch.filter(k=>STYLE.includes(k));if(st.length){doc.bookStyle={...(doc.bookStyle||{...m.BOOK_DEFAULT,headFont:'serif'})};for(const k of st)doc.bookStyle[k]=v[k]}
 if(ch.includes('lineBreak'))doc.typography={...(doc.typography||{}),lineBreak:v.lineBreak};
 if(ch.includes('tableWords')){doc.typography={...(doc.typography||{}),tableWords:v.tableWords};if(v.tableWords==='keep')delete doc.typography.tableWords}
 if(ch.includes('tracking')){doc.typography={...(doc.typography||{}),tracking:v.tracking};if(!v.tracking)delete doc.typography.tracking}
 if(typo!==undefined){const t=E().clean(typo);if(Object.keys(t).length)doc.typo=t;else delete doc.typo}
 if(page)doc.page=page;return doc}
/* PA-EDITORIAL-DENSITY: how full the running text pages are and why a page ends early. A finding to look at, never a rule:
   last pages of a chapter, blank pages and whole-page pictures are not counted */
const WHY={heading:'제목을 다음 본문과 함께 옮김',table:'표',figure:'그림',quote:'나누지 않는 인용문',box:'나누지 않는 상자',note:'각주 자리',lines:'문단 두 줄 규칙'};
function fill(r){const ps=r.result.pages,H=r.contentH,low=[];let n=0,sum=0,blank=0;ps.forEach((p,i)=>{if(p.blank){blank++;return}const next=ps[i+1],u=next&&next.units&&next.units[0];if(!u||next.blank||u.breakBefore||u.fullPage||!p.units.length||p.units.some(x=>x.fullPage)||!p.units.some(x=>x.kind==='para'||x.kind==='list'))return;
  const f=Math.min(1,(p.used+p.notesH)/H);n++;sum+=f;if(f<.88){const k=u.kind,why=/^(h[1-3]|numbered-heading|section-title)$/.test(k)||u.keepWithNext?'heading':/table|morph/.test(k)?'table':/figure|diagram/.test(k)?'figure':/quote|scripture|hebrew|greek/.test(k)?'quote':u.keepTogether?'box':(u.refs||[]).length?'note':'lines';low.push({page:i+1,fill:Math.round(f*100),why})}});
 return {pages:n,mean:n?Math.round(sum/n*100):null,low,blank}}
const preset=({type=true}={})=>({...CLASSICAL.para,...(type?CLASSICAL.type:{})});
const api={CLASSICAL,RANGE,BREAKS,clean,read,apply,preset,fill,WHY};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PABodyType=api;
})(typeof globalThis!=='undefined'?globalThis:this);
