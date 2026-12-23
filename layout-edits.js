/* NBLayoutEdits — PA-PROFESSIONAL-TYPESETTING-FINALIZATION-01 STEP 05.
   Precise editing of an automatically typeset book by people or agents (Claude Code, Codex) without touching the
   manuscript. An edit file (paper-atelier-layout-edits/1) lists layout-only changes per block, each with the page
   it was made on, who made it and why. apply() refuses any key that is not a layout key, so text, notes, captions,
   sources and assets cannot change through it. classify() compares two documents and separates manuscript
   changes from layout changes, so a reviewer sees both lists apart. */
(function(root){'use strict';
const FORMAT='paper-atelier-layout-edits/1';
/* the only block keys an edit may set (layout); everything else is manuscript or asset data */
const LAYOUT=new Set(['breakBefore','keepNext','col','small','widthMm','placement','growable','growMax','fitMin','minScale','openerFull','qcols','layoutManual','lc']);
const DOC_LAYOUT=new Set(['colGap','tableSplit','growFigures','minPpi','keepGroups','headsOnlyNoBreak']);
const IGNORE=new Set(['autoBreak','qgrid','qitem','qkeep','qset','opener','openerLabels','openerMergeKicker','lead','pageGroup','layoutPage','pixels']);
function validate(edits){const errs=[];if(!edits||edits.format!==FORMAT)errs.push('FORMAT');for(const [i,e] of (edits&&edits.edits||[]).entries()){if(!e.block)errs.push(i+':BLOCK');for(const k of Object.keys(e.set||{}))if(!LAYOUT.has(k))errs.push(i+':NOT_LAYOUT:'+k);for(const k of e.unset||[])if(!LAYOUT.has(k))errs.push(i+':NOT_LAYOUT:'+k);if(!e.by)errs.push(i+':BY');if(e.page!=null&&!Number.isInteger(e.page))errs.push(i+':PAGE')}
 for(const k of Object.keys(edits&&edits.doc||{}))if(!DOC_LAYOUT.has(k))errs.push('doc:NOT_LAYOUT:'+k);return errs}
/* returns a new document; marks edited blocks layoutManual so re-applying a signature keeps them */
function apply(doc,edits){const errs=validate(edits);if(errs.length)throw Object.assign(Error('조판 편집 파일이 올바르지 않습니다: '+errs.join(', ')),{errors:errs});
 const out=JSON.parse(JSON.stringify(doc));const by=new Map(out.blocks.map(b=>[b.id,b]));const log=[];
 for(const e of edits.edits){const b=by.get(e.block);if(!b){log.push({block:e.block,status:'MISSING'});continue}const before={};for(const k of [...Object.keys(e.set||{}),...(e.unset||[])])before[k]=b[k];
  Object.assign(b,e.set||{});for(const k of e.unset||[])delete b[k];b.layoutManual=true;log.push({block:e.block,page:e.page??null,by:e.by,note:e.note||'',before,after:Object.fromEntries(Object.keys(before).map(k=>[k,b[k]]))})}
 if(edits.doc)out.layout={...(out.layout||{}),...edits.doc};out.layoutEdits={format:FORMAT,applied:log.length,source:edits.id||null};return {doc:out,log}}
const strip=(b,keep)=>Object.fromEntries(Object.entries(b).filter(([k])=>keep(k)));
/* manuscript vs layout differences between two versions of the same book */
function classify(a,b){const A=new Map(a.blocks.map(x=>[x.id,x])),B=new Map(b.blocks.map(x=>[x.id,x]));const manuscript=[],layout=[];
 for(const [id,x] of A){const y=B.get(id);if(!y){manuscript.push({block:id,change:'removed'});continue}
  const cm=JSON.stringify(strip(x,k=>!LAYOUT.has(k)&&!IGNORE.has(k))),cn=JSON.stringify(strip(y,k=>!LAYOUT.has(k)&&!IGNORE.has(k)));if(cm!==cn)manuscript.push({block:id,change:'content'});
  const lm=strip(x,k=>LAYOUT.has(k)),ln=strip(y,k=>LAYOUT.has(k));const keys=[...new Set([...Object.keys(lm),...Object.keys(ln)])].filter(k=>JSON.stringify(lm[k])!==JSON.stringify(ln[k]));if(keys.length)layout.push({block:id,keys})}
 for(const id of B.keys())if(!A.has(id))manuscript.push({block:id,change:'added'});
 const order=a.blocks.map(x=>x.id).filter(id=>B.has(id)).join(),order2=b.blocks.map(x=>x.id).filter(id=>A.has(id)).join();if(order!==order2)manuscript.push({change:'order'});
 const notes=JSON.stringify(a.footnotes||{})!==JSON.stringify(b.footnotes||{});if(notes)manuscript.push({change:'footnotes'});return {manuscript,layout,manuscriptChanged:manuscript.length>0}}
/* page of each block in a rendered book (for the edit log) */
function pageMap(pageEls){const m={};pageEls.forEach((p,i)=>{for(const n of p.querySelectorAll('[id^="blk-"]')){const id=n.id.slice(4);if(!(id in m))m[id]=i+1}});return m}
const api={FORMAT,LAYOUT:[...LAYOUT],validate,apply,classify,pageMap};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBLayoutEdits=api;
})(typeof self!=='undefined'?self:globalThis);
