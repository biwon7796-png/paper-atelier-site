/* PA-MOBILE-EDITOR-USABILITY-01: which places of a page are for writing, and how words go in and out of them.
   Nothing is stored for this: the places are read from the blocks every page already has, so old works get them too. */
(function(root){
'use strict';
const NOTE=new Set(['text','lines','box','check','grid','dots']),MARK=/^[□☐■☑☒✓✔](?=\s|$)/,NAMES={text:'글',lines:'줄노트',box:'빈 상자',check:'체크리스트',grid:'격자',dots:'도트',table:'표',shape:'도형 글'};
const writable=q=>!!q&&!q.hidden&&!q.locked&&!q.decoration&&(NOTE.has(q.type)||q.type==='table'||q.type==='shape'&&!!q.text);
const size=q=>[Math.min(20,Math.max(1,Number(q.rows)||5)),Math.min(12,Math.max(1,Number(q.cols)||3))];
/* the places in the order of the page: its title, then its blocks; a table gives one place per cell */
function areas(p){const out=[];if(p.title)out.push({id:'title',part:null,name:'페이지 제목',one:true});
 for(const q of p.blocks){if(!writable(q))continue;const name=q.form?.name||q.label||q.name||NAMES[q.type];
  if(q.type!=='table'){out.push({id:q.id,part:null,name,one:false});continue}
  const [rows,cols]=size(q);for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)out.push({id:q.id,part:r+','+c,name:name+' '+(r+1)+'행 '+(c+1)+'열',one:true})}
 return out}
/* a check list prints its empty boxes only while it has no words, so the boxes are written into the words and hidden in the sheet */
const boxed=q=>q.type==='check'&&(q.text||'').split('\n').every(l=>!l.trim()||MARK.test(l));
function read(q,part){const t=q.text||'';if(part!=null){const [r,c]=part.split(',').map(Number);return ((t.split('\n')[r]||'').split('|')[c])||''}
 return boxed(q)?t.split('\n').map(l=>l.replace(/^□\s?/,'')).join('\n').replace(/\n+$/,''):t}
/* the new words as stored; room = how many check boxes fit; only the pressed cell of a table changes */
function written(q,part,value,room=1){const v=String(value).replace(/\r\n?/g,'\n');
 if(part!=null){const [r,c]=part.split(',').map(Number),rows=(q.text||'').split('\n');while(rows.length<=r)rows.push('');const cells=rows[r].split('|');while(cells.length<=c)cells.push('');cells[c]=v.replace(/\n+/g,' ').replace(/\|/g,'｜');rows[r]=cells.join('|');return rows.join('\n').replace(/[|\s]/g,'')?rows.join('\n'):''}
 if(!boxed(q))return v;if(!v.trim())return '';
 const l=v.split('\n').map(x=>MARK.test(x)?x:'□'+(x?' '+x:''));while(l.length<room)l.push('□');return l.join('\n')}
/* first words on ruled paper sit on its rules (the setting the editor already has); a style chosen before is never touched */
const ruleFit=q=>(q.type==='lines'||q.type==='check')&&!q.text&&q.fitNoteLines==null&&q.textLineHeight==null;
const room=(q,p,heightMM)=>Math.max(1,Math.floor((heightMM-(q.label?9.2:4))/(Number(q.spacing)||p.spacing||7)));
const api={writable,areas,read,written,ruleFit,room,boxed,size};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBWriting=api;
})(typeof globalThis!=='undefined'?globalThis:this);
