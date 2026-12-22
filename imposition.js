/* PA-PRINT-PRODUCT-EXPANSION-01 — common multi-up output ("한 장에 여러 개").
   Small items (bookmarks, business cards, tags, stickers, cards…) are placed at 100% size on a real paper sheet.
   Pure planning here; the DOM (direct print) and canvas (PDF/PNG) builders reuse the same plan, so screen and
   output match. Items are never scaled or rotated: the printed size is the designed size. */
(function(root){
'use strict';
const SHEETS=Object.freeze({A4:[210,297],A3:[297,420],B5:[182,257],A5:[148,210],Letter:[215.9,279.4]});
const MARK=Object.freeze({len:3,off:1});
const clampN=(v,a,b,d)=>{v=Number(v);return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};
function normalize(o={}){return {on:!!o.on,sheet:SHEETS[o.sheet]?o.sheet:'A4',orientation:['auto','portrait','landscape'].includes(o.orientation)?o.orientation:'auto',gap:clampN(o.gap,0,20,4),margin:clampN(o.margin,3,30,8),marks:o.marks!==false,copies:Math.round(clampN(o.copies,1,500,1)),fill:o.fill!==false,duplex:!!o.duplex}}
function fit(W,H,w,h,gap,margin,mark){const room=mark?Math.max(0,MARK.len+MARK.off-gap/2):0,m=margin+room;const cols=Math.floor((W-2*m+gap)/(w+gap)),rows=Math.floor((H-2*m+gap)/(h+gap));return {cols:Math.max(0,cols),rows:Math.max(0,rows)}}
/* best sheet orientation for the item; returns slot positions (top-left, mm), centred on the sheet */
function plan(itemW,itemH,opts={}){const o=normalize(opts),[a,b]=SHEETS[o.sheet];const cands=o.orientation==='auto'?[[a,b,'portrait'],[b,a,'landscape']]:o.orientation==='landscape'?[[b,a,'landscape']]:[[a,b,'portrait']];
 let best=null;for(const [W,H,ori] of cands){const f=fit(W,H,itemW,itemH,o.gap,o.margin,o.marks);const n=f.cols*f.rows;if(!best||n>best.per)best={W,H,orientation:ori,...f,per:n}}
 if(!best||best.per<1)return {ok:false,reason:'항목('+itemW+'×'+itemH+'mm)이 '+o.sheet+' 용지에 들어가지 않습니다.',opts:o};
 const bw=best.cols*itemW+(best.cols-1)*o.gap,bh=best.rows*itemH+(best.rows-1)*o.gap,x0=(best.W-bw)/2,y0=(best.H-bh)/2;const slots=[];
 for(let r=0;r<best.rows;r++)for(let c=0;c<best.cols;c++)slots.push({c,r,x:+(x0+c*(itemW+o.gap)).toFixed(3),y:+(y0+r*(itemH+o.gap)).toFixed(3)});
 return {ok:true,sheetW:best.W,sheetH:best.H,orientation:best.orientation,cols:best.cols,rows:best.rows,per:best.per,itemW,itemH,slots,opts:o}}
/* which design goes in each slot. designs: page indices. Single-sided: each design `copies` times (or fill whole sheets
   when fill is on and there is one design). Duplex: designs are front/back pairs; back sheets mirror columns for a
   long-edge flip so every back lands behind its front. */
function sequence(nPages,pl,opts={}){if(!pl.ok)return [];const o=pl.opts,per=pl.per,out=[];
 if(o.duplex){const pairs=[];for(let i=0;i+1<nPages;i+=2)pairs.push([i,i+1]);if(nPages%2)pairs.push([nPages-1,null]);
  let items=[];for(const p of pairs)for(let k=0;k<o.copies;k++)items.push(p);if(o.fill&&pairs.length===1){const n=Math.ceil(items.length/per)*per;while(items.length<n)items.push(pairs[0])}
  for(let s=0;s<items.length;s+=per){const chunk=items.slice(s,s+per);out.push({side:'front',fills:chunk.map((p,k)=>({slot:k,page:p[0]}))});
   out.push({side:'back',fills:chunk.map((p,k)=>{const sl=pl.slots[k],mirror=pl.slots.findIndex(x=>x.r===sl.r&&x.c===pl.cols-1-sl.c);return {slot:mirror,page:p[1]}}).filter(f=>f.page!=null)})}
  return out}
 let items=[];for(let i=0;i<nPages;i++)for(let k=0;k<o.copies;k++)items.push(i);if(o.fill&&nPages===1){const n=Math.ceil(items.length/per)*per;while(items.length<n)items.push(0)}
 for(let s=0;s<items.length;s+=per)out.push({side:'front',fills:items.slice(s,s+per).map((page,k)=>({slot:k,page}))});return out}
/* crop marks: short lines outside each item corner, never inside an item */
function marks(pl){if(!pl.ok||!pl.opts.marks)return [];const L=MARK.len,O=MARK.off,out=[],w=pl.itemW,h=pl.itemH,occupied=(x,y)=>pl.slots.some(s=>x>s.x+0.01&&x<s.x+w-0.01&&y>s.y+0.01&&y<s.y+h-0.01);
 for(const s of pl.slots)for(const [cx,cy,dx,dy] of [[s.x,s.y,-1,-1],[s.x+w,s.y,1,-1],[s.x,s.y+h,-1,1],[s.x+w,s.y+h,1,1]]){
  const hx1=cx+dx*O,hx2=cx+dx*(O+L),vy1=cy+dy*O,vy2=cy+dy*(O+L);
  if(!occupied((hx1+hx2)/2,cy))out.push([Math.min(hx1,hx2),cy,Math.max(hx1,hx2),cy]);if(!occupied(cx,(vy1+vy2)/2))out.push([cx,Math.min(vy1,vy2),cx,Math.max(vy1,vy2)])}
 const key=m=>m.map(v=>v.toFixed(2)).join(',');return [...new Map(out.map(m=>[key(m),m])).values()]}
/* DOM sheets for direct print: papers are the editor's own page elements (live text, exact mm) */
function buildSheets(doc,papers,pl,seq){return seq.map((sh,si)=>{const s=doc.createElement('div');s.className='impose-sheet';s.dataset.side=sh.side;Object.assign(s.style,{width:pl.sheetW+'mm',height:pl.sheetH+'mm',position:'relative',overflow:'hidden',background:'#fff',breakAfter:'page',pageBreakAfter:'always'});
 for(const f of sh.fills){const sl=pl.slots[f.slot];const p=papers[f.page].cloneNode(true);Object.assign(p.style,{position:'absolute',left:sl.x+'mm',top:sl.y+'mm',margin:'0',boxShadow:'none'});s.appendChild(p)}
 for(const [x1,y1,x2,y2] of marks(pl)){const m=doc.createElement('div');m.className='impose-mark';Object.assign(m.style,{position:'absolute',left:x1+'mm',top:y1+'mm',width:Math.max(.15,x2-x1)+'mm',height:Math.max(.15,y2-y1)+'mm',background:'#000'});s.appendChild(m)}
 return s})}
const api={SHEETS,MARK,normalize,plan,sequence,marks,buildSheets};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBImpose=api;
})(typeof globalThis!=='undefined'?globalThis:this);
