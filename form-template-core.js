/* PA-EXTERNAL-HTML-TEMPLATE-INTEGRATION-01: printed forms made outside the app (HTML) → an ordinary binder.
   This file only calculates: it takes the measured pages of form-template-read.js (mm, page corner = 0,0) and returns
   a binder that the existing editor, personal templates, printing and PDF already understand.
   A page becomes one locked line drawing (SVG), locked text for the printed words, and open text blocks for the places to fill in. */
(function(root){
'use strict';
const STANDARD='pa-form/1';
/* real width × height in mm. "B5" alone is ambiguous, so every name says which one it is */
const PAPERS=Object.freeze([['A4',210,297,'A4','A4'],['A5',148,210,'A5','A5'],['A6',105,148,'A6','A6'],['B5-JIS',182,257,'B5','JIS B5 (일본 규격, 앱의 B5)'],['B5-ISO',176,250,null,'ISO B5 (국제 규격)'],['B6-JIS',128,182,'B6','JIS B6 (사륙판 크기, 앱의 B6)'],['B6-ISO',125,176,null,'ISO B6 (국제 규격)'],['LETTER',215.9,279.4,'Letter','레터']].map(Object.freeze));
const r2=v=>Math.round(v*100)/100,r4=v=>Math.round(v*1e4)/1e4,near=(a,b,t=.6)=>Math.abs(a-b)<=t;
/* → {name, app, label, w, h}; app is the size name the page settings use, or 'custom' */
function paper(w,h){const s=Math.min(w,h),l=Math.max(w,h),p=PAPERS.find(x=>near(x[1],s)&&near(x[2],l)),dims=r2(w)+' × '+r2(h)+' mm';return p?{name:p[0],app:p[3]||'custom',label:p[4]+' · '+dims,w:w>h?p[2]:p[1],h:w>h?p[1]:p[2]}:{name:'custom',app:'custom',label:'직접 정한 크기 · '+dims,w:r2(w),h:r2(h)}}
/* @page { size: … } → [w,h] in mm or null */
function pageSize(css){const m=/@page[^{]*\{[^}]*?size\s*:\s*([^;}]+)/i.exec(String(css||'').replace(/\/\*[\s\S]*?\*\//g,''));if(!m)return null;const t=m[1].trim().toLowerCase(),U={mm:1,cm:10,in:25.4,pt:25.4/72,px:25.4/96},n=[...t.matchAll(/([\d.]+)(mm|cm|in|pt|px)/g)].map(x=>+x[1]*U[x[2]]);
 let s=n.length===2?n:n.length===1?[n[0],n[0]]:null;if(!s){const k=/\b(a4|a5|a6|b5|b6|jis-b5|jis-b6|letter)\b/.exec(t);if(!k)return null;/* CSS: "B5" is ISO, "JIS-B5" is JIS */const id={a4:'A4',a5:'A5',a6:'A6',b5:'B5-ISO',b6:'B6-ISO','jis-b5':'B5-JIS','jis-b6':'B6-JIS',letter:'LETTER'}[k[1]],p=PAPERS.find(x=>x[0]===id);s=[p[1],p[2]]}
 return /landscape/.test(t)&&s[0]<s[1]?[s[1],s[0]]:s}

/* ---- what a place to fill in is for ---- */
const KINDS=Object.freeze({title:'제목',date:'날짜',scripture:'성경 주소',book:'도서 정보',person:'이름',number:'번호',body:'본문'});
function fieldKind(name){const s=String(name||'').toLowerCase();if(/날짜|완독일|일자|date|finished/.test(s))return 'date';if(/성경|구절|passage|scripture|번역본|version|본문 참조|passage · 본문/.test(s)&&!/교차|질문/.test(s))return 'scripture';if(/도서|책|저자|역자|출판|book|author|publisher|isbn/.test(s)&&!/한 문장|연결/.test(s))return 'book';if(/^(no\.?|번호|쪽|p\.)$/.test(s.trim()))return 'number';if(/이름|작성자|name/.test(s))return 'person';if(/제목|title/.test(s))return 'title';return 'body'}

/* ---- fonts: only faces that ship with the app, so screen, print and PDF agree ---- */
function font(stack){const list=String(stack||'').split(',').map(x=>x.trim().replace(/^["']|["']$/g,'')).filter(Boolean),first=list[0]||'';const has=re=>list.some(x=>re.test(x));
 const own=[[/^noto sans kr$/i,'gothic'],[/^noto serif kr$/i,'myeongjo'],[/^gowun batang$/i,'batang'],[/^gowun dodum$/i,'dodum'],[/^nanum pen script$/i,'pen'],[/^eb garamond$/i,'garamond']];
 for(const [re,k] of own)if(re.test(first))return {family:k,from:first,same:true};
 for(const [re,k] of own)if(has(re))return {family:k,from:first,same:false};
 return {family:has(/^serif$|batang|myeongjo|명조|바탕|georgia|times|garamond/i)&&!/sans/i.test(first)?'myeongjo':'gothic',from:first,same:false}}
const FAMILY=Object.freeze({gothic:'Noto Sans KR',myeongjo:'Noto Serif KR',batang:'고운 바탕',dodum:'고운 돋움',pen:'나눔손글씨 펜',garamond:'EB Garamond'});

/* ---- colour: "rgb(…)" / "rgba(…)" / "#rrggbb" → "#rrggbb" laid on white paper, or null when nothing is printed ---- */
function hex(v,mono){let c;const s=String(v||'').trim();if(/^#[0-9a-f]{6}$/i.test(s))c=[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));else{const m=/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(s);if(!m)return null;const a=m[4]==null?1:m[4].endsWith('%')?parseFloat(m[4])/100:+m[4];if(a<.004)return null;c=[1,2,3].map(i=>255-(255-+m[i])*a)}
 if(mono){const y=.2126*c[0]+.7152*c[1]+.0722*c[2];c=[y,y,y]}return '#'+c.map(x=>Math.round(Math.min(255,Math.max(0,x))).toString(16).padStart(2,'0')).join('')}

/* ---- the line drawing ---- */
const n=v=>String(Math.round(v*1000)/1000);
function shape(s,ox,oy){const X=v=>n(v-ox),Y=v=>n(v-oy);
 if(s.t==='rect')return '<rect x="'+X(s.x)+'" y="'+Y(s.y)+'" width="'+n(s.w)+'" height="'+n(s.h)+'"'+(s.r?' rx="'+n(s.r)+'"':'')+' fill="'+(s.fill||'none')+'"'+(s.stroke?' stroke="'+s.stroke+'" stroke-width="'+n(s.sw)+'"':'')+(s.dash?' stroke-dasharray="'+s.dash.map(n).join(' ')+'"':'')+'/>';
 if(s.t==='line'){const dash=s.style==='dotted'?' stroke-dasharray="0 '+n(s.sw*2)+'" stroke-linecap="round"':s.style==='dashed'?' stroke-dasharray="'+n(s.sw*3)+' '+n(s.sw*2)+'"':'';return '<line x1="'+X(s.x1)+'" y1="'+Y(s.y1)+'" x2="'+X(s.x2)+'" y2="'+Y(s.y2)+'" stroke="'+s.stroke+'" stroke-width="'+n(s.sw)+'"'+dash+'/>'}
 if(s.t==='dots'){let d='';for(const [x,y] of s.at)d+='M'+X(x)+' '+Y(y)+'h0';return '<path d="'+d+'" fill="none" stroke="'+s.fill+'" stroke-width="'+n(s.r*2)+'" stroke-linecap="round"/>'}
 if(s.t==='svg')return '<svg x="'+X(s.x)+'" y="'+Y(s.y)+'" width="'+n(s.w)+'" height="'+n(s.h)+'" '+s.head+'>'+s.body+'</svg>';
 return ''}
function artSvg(shapes,box){const w=box.w,h=box.h;return '<svg xmlns="http://www.w3.org/2000/svg" width="'+n(w*10)+'" height="'+n(h*10)+'" viewBox="0 0 '+n(w)+' '+n(h)+'">'+shapes.map(s=>shape(s,box.x,box.y)).join('')+'</svg>'}

/* ---- margins: the printed area of every page, turned into the page settings (mirrored when the binding side alternates) ---- */
function extent(p){let l=p.w,t=p.h,r=0,b=0;const add=(x,y,w,h)=>{l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+w);b=Math.max(b,y+h)};
 for(const s of p.shapes){if(s.t==='line'){const e=s.sw/2,flat=s.y1===s.y2;add(Math.min(s.x1,s.x2)-(flat?0:e),Math.min(s.y1,s.y2)-(flat?e:0),Math.abs(s.x2-s.x1)+(flat?0:2*e),Math.abs(s.y2-s.y1)+(flat?2*e:0))}else if(s.t==='dots')for(const [x,y] of s.at)add(x-s.r,y-s.r,2*s.r,2*s.r);else add(s.x,s.y,s.w,s.h)}
 for(const x of [...p.texts,...p.fields,...p.images])add(x.x,x.y,x.w,x.h);
 return r>l?{l:Math.max(0,l),t:Math.max(0,t),r:Math.max(0,p.w-r),b:Math.max(0,p.h-b)}:null}
function margins(pages){const e=pages.map(extent).filter(Boolean);if(!e.length)throw Error('인쇄할 내용이 있는 쪽을 찾지 못했습니다.');const down=v=>{const s=Math.round(v*2)/2;return Math.abs(s-v)<.04?s:Math.floor(v*100+1e-6)/100},min=k=>down(Math.min(...e.map(x=>x[k]))),mt=min('t'),mb=min('b');
 const sides=pages.map(extent),odd=sides.filter((x,i)=>x&&i%2===0),even=sides.filter((x,i)=>x&&i%2),lo=(a,k)=>Math.min(...a.map(x=>x[k]));
 if(odd.length&&even.length){const ol=lo(odd,'l'),or=lo(odd,'r'),el=lo(even,'l'),er=lo(even,'r');if(ol-or>1&&near(ol,er,.7)&&near(or,el,.7)){const outer=down(Math.min(or,el)),inner=down(Math.min(ol,er));return {mt,mb,ml:outer,mr:outer,gutter:r2(inner-outer),mirror:true,inner,outer}}
  if(or-ol>1&&near(or,el,.7)&&near(ol,er,.7))return {mt,mb,ml:min('l'),mr:min('r'),gutter:0,mirror:false,inner:null,outer:null,leftFirst:true}}
 const l=min('l'),r=min('r');return {mt,mb,ml:l,mr:r,gutter:0,mirror:false,inner:pages.length===1?Math.max(l,r):null,outer:null}}
const side=(m,i)=>m.mirror&&i%2?{l:m.mr,r:r2(m.ml+m.gutter)}:{l:r2(m.ml+m.gutter),r:m.mr};
/* 20-hole binding (A5): Ø5.5 mm, centre 7 mm from the edge; the holes reach 9.75 mm */
const HOLES=Object.freeze({count:20,diameter:5.5,pitch:9.5,centre:7,reach:9.75});
const holesClear=m=>m.inner!=null&&m.inner>=HOLES.reach;

/* ---- binder ----
   opts: {type:'editable'|'fixed', sample, name, uid, date, art:[asset id per page]} */
function toBinder(model,opts){const {uid}=opts,m=margins(model.pages),fixed=opts.type==='fixed',size=paper(model.pages[0].w,model.pages[0].h),form={standard:STANDARD,type:fixed?'fixed':'editable',source:model.source||null};
 const pages=model.pages.map((p,i)=>{const s=side(m,i),W=p.w-s.l-s.r,H=p.h-m.mt-m.mb,box={x:s.l,y:m.mt,w:W,h:H},blocks=[];
  const place=q=>{const x=Math.max(0,(q.x-box.x)/W*100),y=Math.max(0,(q.y-box.y)/H*100);return {x:r4(x),y:r4(y),w:r4(Math.min(100-x,q.w/W*100)),h:r4(Math.min(100-y,q.h/H*100))}};
  if(p.shapes.length)blocks.push({id:uid(),type:'asset',asset:{id:opts.art[i]},x:0,y:0,w:100,h:100,label:'',text:'',font:3.5,locked:true,lockRatio:false,form:{role:'art'}});
  for(const q of p.images)blocks.push({id:uid(),type:'image',image:q.src,...place(q),label:'',text:'',font:3.5,border:false,padding:0,fit:'contain',locked:true,form:{role:'image'}});
  const text=(q,role,value)=>({id:uid(),type:'text',...place(q),label:'',text:value,font:r2(value&&role==='field'&&q.sampleFont||q.font),bold:!!q.bold,align:q.align||'left',family:q.family,color:q.color,bg:'transparent',padding:0,textLineHeight:r4(q.line),tracking:r4(q.tracking||0),lineCenter:true,locked:role==='label',form:role==='label'?{role}:{role,name:String(q.name||'').slice(0,60),kind:q.kind||'body',lines:q.lines||1}});
  for(const q of p.texts)blocks.push(text(q,'label',q.text));
  if(!fixed)for(const q of p.fields)blocks.push(text(q,'field',opts.sample?q.sample||'':''));
  return {id:uid(),template:'blank',title:'',formName:(i+1)+'쪽'+(p.name?' · '+p.name:''),titleLine:false,accent:model.accent||'#315f8c',spacing:5,date:opts.date,...(p.background&&p.background!=='#ffffff'?{background:p.background}:{}),blocks}});
 return {version:1,name:String(opts.name||model.title||'인쇄 서식').slice(0,120),size:size.app,width:Math.min(size.w,size.h),height:Math.max(size.w,size.h),orientation:size.w>size.h?'landscape':'portrait',mt:m.mt,mb:m.mb,ml:m.ml,mr:m.mr,gutter:m.gutter,mirror:m.mirror,numbering:false,pages,active:pages[0].id,custom:[],form}}
/* the drawing of each page, cut to the same printed area as the blocks */
function drawings(model){const m=margins(model.pages);return model.pages.map((p,i)=>{if(!p.shapes.length)return null;const s=side(m,i);return artSvg(p.shapes,{x:s.l,y:m.mt,w:p.w-s.l-s.r,h:p.h-m.mt-m.mb})})}
const api={STANDARD,PAPERS,KINDS,FAMILY,HOLES,paper,pageSize,fieldKind,font,hex,artSvg,margins,holesClear,drawings,toBinder};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PAFormTemplate=api;
})(typeof globalThis!=='undefined'?globalThis:this);
