/* NB-PROFESSIONAL-LAYOUT-ENGINE-01 (Track B) — pagination engine (pure; measurement is injected).
   A "unit" is a measured piece of flow: {id, blockId, kind, h(mm), breakBefore:'page'|'chapter'|null, keepWithNext,
   keepTogether, scalable, refs:[footnote ids], master, chapterId, headingText, split(maxH)->{head,tail}|null, minH()}
   The adapter (DOM in the app, synthetic in tests) creates units and footnote units; this file only decides placement.
   Rules: heading kept with next block, orphans/widows (adapter split honours ≥2 lines), short quotes kept together,
   long blocks split safely, table header repeat (adapter), figure+caption together, explicit page break,
   chapter start on a new (optionally recto) page, footnotes on the page of their reference (with safe continuation). */
(function(root){
'use strict';
const EPS=0.01,MAX_PAGES=5000;
function paginate(units,env){
 const {contentH,notesMode='footnote',noteGap=3,noteMaxFrac=.6,chapterRecto=true,noteUnit,noteMinH=9}=env,warnings=[];
 const pages=[];let page=null,placedNotes=new Set(),carry=[];const partCache=new WeakMap();
 const newPage=(master)=>{page={units:[],notes:[],used:0,notesH:0,master:master||'body'};pages.push(page);
  /* continued footnotes from the previous page go first */
  const c=carry;carry=[];for(const n of c)addNote(n,true);if(pages.length>MAX_PAGES)throw Error('페이지 수 한도 초과 (조판 중단)')};
 const notesHeight=list=>list.length?list.reduce((s,n)=>s+n.h,0)+noteGap:0;
 const addNote=(n,force)=>{const maxH=contentH*noteMaxFrac,cur=page.notesH,room=Math.min(maxH-(cur||noteGap),contentH-page.used-(cur||noteGap));
  /* keep note order: once a note has been pushed to the next page, the following ones follow it */
  if(carry.length){carry.push(n);return}
  if(n.h<=room+EPS||force&&!page.notes.length&&n.h<=maxH-noteGap+EPS){page.notes.push(n);page.notesH=notesHeight(page.notes);return}
  const sp=n.split&&n.split(Math.max(0,room));if(sp&&sp.head.h<=room+EPS){page.notes.push(sp.head);page.notesH=notesHeight(page.notes);carry.push(sp.tail);return}
  if(!page.notes.length&&!page.used){page.notes.push(n);page.notesH=notesHeight(page.notes);warnings.push({code:'NOTE_TOO_TALL',id:n.id});return}
  carry.push(n)};
 const newRefs=u=>notesMode==='footnote'?(u.refs||[]).filter(r=>!placedNotes.has(r)):[];
 const notesFor=refs=>refs.map(r=>noteUnit(r)).filter(Boolean);
 const deltaFor=refs=>{if(!refs.length)return 0;/* long notes continue on later pages, so a page never reserves more than its note area */const cap=Math.max(0,contentH*noteMaxFrac-page.notesH-(page.notes.length?0:noteGap));/* a splittable note only needs its first lines on the reference page; the rest continues on the next page */const part=n=>{if(!n.split||n.h<=noteMinH)return n.h;if(partCache.has(n))return partCache.get(n);const sp=n.split(noteMinH);const v=sp&&sp.head.h>0?Math.min(n.h,sp.head.h):n.h;partCache.set(n,v);return v};const add=Math.min(cap,notesFor(refs).reduce((s,n)=>s+part(n),0));return add+(page.notes.length?0:noteGap)};
 const avail=()=>contentH-page.used-page.notesH;
 const place=u=>{page.units.push(u);page.used+=u.h;for(const r of newRefs(u)){placedNotes.add(r);const n=noteUnit(r);if(n)addNote(n,false)}if(u.chapterId&&!page.chapterId)page.chapterId=u.chapterId};
 const q=[...units];newPage(q[0]?.master);
 let guard=0;
 while(q.length){if(++guard>units.length*60+2000)throw Error('조판 반복 한도 초과 (무한 루프 방지)');
  const u=q.shift();
  if(u.breakBefore&&page.units.length){newPage(u.master);if(u.breakBefore==='chapter'&&chapterRecto&&pages.length%2===0){page.blank=true;page.master='blank';newPage(u.master)}}
  else if(u.breakBefore==='chapter'&&chapterRecto&&pages.length%2===0&&!page.units.length&&pages.length>1){page.blank=true;page.master='blank';newPage(u.master)}
  if(!page.units.length&&u.master)page.master=u.master;
  if(u.kind==='pagebreak'){if(page.units.length)newPage();continue}
  const refs=newRefs(u),need=u.h+deltaFor(refs);
  /* keep heading with the start of the next unit */
  if(u.keepWithNext&&q.length&&page.units.length){const nx=q[0];let nxMin=nx.keepTogether?nx.h:nx.minH?nx.minH():nx.h;if(u.chainKeep&&nx.keepWithNext&&q[1]&&!q[1].breakBefore){const n2=q[1];nxMin=nx.h+(n2.keepTogether?n2.h:n2.minH?n2.minH():n2.h)}if(need+nxMin>avail()+EPS){newPage(u.master&&u.master!=='body'?u.master:undefined);q.unshift(u);continue}}
  /* runt look-ahead: u fits, but what follows up to the next forced break (e.g. a closing ornament, a last short
     paragraph) would not, and would be left as a runt page of a few lines. Split u so its last lines go with it,
     or move u whole when it cannot be split. Nothing is shrunk; the 2-line rule is kept by split(). */
  if(env.runtMinH&&need<=avail()+EPS&&page.units.length&&!u.fullPage&&!u.keepWithNext&&q.length&&!(q[0].breakBefore||q[0].kind==='pagebreak'||q[0].fullPage)){
   let rest=0,k=0;for(;k<q.length&&!(q[k].breakBefore||q[k].kind==='pagebreak'||q[k].fullPage);k++)rest+=q[k].h;
   if(rest>0&&rest<env.runtMinH&&need+rest>avail()+EPS){const want=Math.max(0,(env.runtTargetH||env.runtMinH*1.6)-rest);
    const sp=u.split&&u.split(Math.max(0,Math.min(avail(),u.h-want)-deltaFor(refs)));
    if(sp&&sp.head.h>0&&sp.head.h+deltaFor(newRefs(sp.head))<=avail()+EPS&&sp.tail.h+rest<=contentH*.9){place(sp.head);q.unshift(sp.tail);newPage();warnings.push({code:'RUNT_AVOIDED',id:u.blockId});continue}
    if(!sp&&u.h+rest<=contentH*.5&&page.used>contentH*.5){newPage();q.unshift(u);warnings.push({code:'RUNT_AVOIDED',id:u.blockId,moved:true});continue}}}
  if(need<=avail()+EPS){place(u);continue}
  const empty=!page.units.length;
  /* a figure that would leave its heading/chapter opener alone on the page is scaled into the remaining space (>=55%) */
  if(u.scalable&&!empty&&page.units.every(x=>x.keepWithNext)&&avail()/u.h>=(env.minFigScale??0.55)){u.scale=avail()/u.h;u.h=avail();place(u);warnings.push({code:'SCALED_WITH_HEADING',id:u.blockId,scale:+u.scale.toFixed(3)});continue}
  /* keep-together is soft for splittable blocks: moving them would leave more than softKeep of the page empty */
  if(u.keepTogether&&u.h<=contentH&&!empty&&!(u.split&&avail()>contentH*(env.softKeep??0.3)&&u.h>contentH*0.25)){newPage();q.unshift(u);continue}
  if(u.split){
   /* largest head that fits together with the footnotes it brings (binary search on the height offered to split) */
   const fitsWithNotes=sp=>sp&&sp.head.h>0&&sp.head.h+deltaFor(newRefs(sp.head))<=avail()+EPS;
   const search=o=>{/* fast path: offer the space left after the notes already known to come with this unit */const first=u.split(Math.max(0,avail()-deltaFor(refs)),o);if(fitsWithNotes(first)){if(!refs.length)return first;const grow=u.split(avail(),o);return fitsWithNotes(grow)?grow:first}
    let lo=0,hi=avail(),best=null;for(let t=0;t<16&&hi-lo>0.25;t++){const mid=(lo+hi)/2,sp=u.split(mid,o);
     if(sp&&sp.head.h>0&&sp.head.h+deltaFor(newRefs(sp.head))<=avail()+EPS){best=sp;lo=mid}else hi=mid}
    if(!best){const sp=u.split(avail(),o);if(sp&&sp.head.h>0&&sp.head.h+deltaFor(newRefs(sp.head))<=avail()+EPS)best=sp}return best};
   let sp=search();
   /* runt control (PA-FINAL-RELEASE-AND-STABILIZATION-01): when the split would leave only a few lines as the last
      page of a section (next unit starts a new page, or the document ends), give that page more lines by moving
      lines from this page. Type size and spacing are never reduced; the 2-line widow/orphan rule still applies. */
   if(sp&&env.runtMinH){let rest=sp.tail.h,k=0;for(;k<q.length&&!(q[k].breakBefore||q[k].kind==='pagebreak'||q[k].fullPage);k++)rest+=q[k].h;
    if(rest<env.runtMinH){const want=(env.runtTargetH||env.runtMinH*1.6)-rest,sp2=u.split(Math.max(0,avail()-deltaFor(refs)-want));
     if(fitsWithNotes(sp2)&&sp2.head.h>=contentH*.25&&sp2.tail.h+rest-sp.tail.h<=contentH*.9){sp=sp2;warnings.push({code:'RUNT_AVOIDED',id:u.blockId})}
     else if(u.h+rest-sp.tail.h<=contentH*.5&&page.used>contentH*.5){newPage();q.unshift(u);warnings.push({code:'RUNT_AVOIDED',id:u.blockId,moved:true});continue}}}
   if(sp){place(sp.head);q.unshift(sp.tail);newPage();continue}
   if(empty){const f=search({force:true});if(f){place(f.head);q.unshift(f.tail);newPage();warnings.push({code:'FORCED_SPLIT',id:u.blockId});continue}}}
  if(!empty){newPage();q.unshift(u);continue}
  /* empty page and the unit still does not fit: scale (figures/diagrams) or place with a warning — never drop content */
  if(u.scalable){u.scale=Math.max(.2,avail()/u.h);u.h=avail();place(u);warnings.push({code:'SCALED_TO_FIT',id:u.blockId,scale:+u.scale.toFixed(3)});continue}
  place(u);warnings.push({code:'OVERFLOW',id:u.blockId});newPage()}
 /* trailing continued footnotes */
 let g2=0;while(carry.length&&g2++<200)newPage();
 while(pages.length>1&&!pages.at(-1).units.length&&!pages.at(-1).notes.length&&!pages.at(-1).blank)pages.pop();
 return {pages,warnings}}
/* run pagination repeatedly until table-of-contents page numbers are stable */
function paginateStable(build,env,maxPass=4){let prev=null,res=null,pass=0;
 for(;pass<maxPass;pass++){const units=build(prev);res=paginate(units,env);const map=pageMap(res.pages);const sig=JSON.stringify(map);if(prev&&sig===JSON.stringify(prev))break;prev=map}
 res.passes=pass+1;res.converged=pass<maxPass;res.pageOf=prev||pageMap(res.pages);return res}
function pageMap(pages){const m={};pages.forEach((p,i)=>{for(const u of p.units)if(u.blockId&&!(u.blockId in m))m[u.blockId]=i+1});return m}
/* mirrored margins: physical page 1 is recto (odd) → inner margin on the left */
function marginsFor(pageNo,page){const m=page.margins,recto=pageNo%2===1;if(!page.mirror)return {left:m.inner,right:m.outer,top:m.top,bottom:m.bottom};return recto?{left:m.inner,right:m.outer,top:m.top,bottom:m.bottom}:{left:m.outer,right:m.inner,top:m.top,bottom:m.bottom}}
const api={paginate,paginateStable,pageMap,marginsFor};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBEdLayout=api;
})(typeof globalThis!=='undefined'?globalThis:this);
