/* NB-PHASE02-PREMIUM-AESTHETICS-01: procedural paper textures, premium collections and saved personal seals.
   All textures and effects are drawn in code. Foil, pearl, glitter and emboss are DIGITAL SIMULATIONS for screen,
   PDF and ordinary printers; they are not real hot-foil stamping, embossing or special inks. Loaded before app.js. */
(function(root){
'use strict';
const D=root.NBDecoration||(typeof require==='function'?require('./decorations.js'):null);
const M=root.NBMood||(typeof require==='function'?require('./mood-presets.js'):null);
const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const textures=Object.freeze([['cotton','코튼지'],['linen','린넨'],['vintage','빈티지 종이'],['watercolor','수채화지'],['hanji','한지'],['pearl','진주광 종이']].map(Object.freeze));
const textureIds=new Set(textures.map(t=>t[0]));
const validTexture=t=>!!(t&&textureIds.has(t.id)&&Number.isFinite(t.strength)&&t.strength>=0&&t.strength<=1);
function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
const rgba=(h,a)=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return `rgba(${v.join(',')},${Math.max(0,Math.min(1,a)).toFixed(3)})`};
/* Paints a texture over an already-filled paper of w×h mm at (0,0). Deterministic for print/screen parity. */
function paintTexture(c,t,w,h,paper='#ffffff'){
 if(!validTexture(t)||!(w>0&&h>0))return false;const k=t.strength,r=rng(t.id.length*7919+11),mix=D.mix,p=hex(paper)?paper:'#ffffff';
 const dark=mix(p,'#4a3c2c',.6),warm=mix(p,'#c9a46a',.6),cool=mix(p,'#9fb3c8',.6),n=(base,cap)=>Math.min(cap,Math.round(base*w*h/2000));
 c.save();try{
  if(t.id==='cotton'){for(let i=0;i<n(260,3500);i++){c.fillStyle=rgba(i%4?dark:'#ffffff',.05+.09*k);const s=.12+r()*.25;c.fillRect(r()*w,r()*h,s,s)}c.strokeStyle=rgba(dark,.05+.07*k);c.lineWidth=.06;for(let i=0;i<n(12,180);i++){const x=r()*w,y=r()*h,a=r()*Math.PI;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*(1+r()*3),y+Math.sin(a)*(1+r()*3));c.stroke()}}
  else if(t.id==='linen'){c.lineWidth=.08;for(let y=0,i=0;y<h&&i<1200;y+=.55+r()*.2,i++){c.strokeStyle=rgba(dark,(.03+.05*k)*(.5+r()));c.beginPath();c.moveTo(0,y);c.lineTo(w,y+(r()-.5)*.4);c.stroke()}for(let x=0,i=0;x<w&&i<1200;x+=.6+r()*.2,i++){c.strokeStyle=rgba(dark,(.025+.04*k)*(.5+r()));c.beginPath();c.moveTo(x,0);c.lineTo(x+(r()-.5)*.4,h);c.stroke()}}
  else if(t.id==='vintage'){c.fillStyle=rgba(warm,.18+.22*k);c.fillRect(0,0,w,h);const band=Math.min(w,h)*.09;for(let i=0;i<14;i++){const ins=i*band/14;c.strokeStyle=rgba(mix(p,'#7a5a30',.7),(.06+.1*k)*(1-i/14));c.lineWidth=band/14+.05;c.strokeRect(ins,ins,w-2*ins,h-2*ins)}
   for(let i=0;i<n(3,60);i++){c.fillStyle=rgba(mix(p,'#8a5a2a',.7),.05+.08*k);c.beginPath();c.arc(r()*w,r()*h,.3+r()*1.6,0,Math.PI*2);c.fill()}c.lineWidth=.35;for(let i=0;i<3;i++){c.strokeStyle=rgba(mix(p,'#8a6a3a',.6),.04+.06*k);c.beginPath();c.arc(w*(.15+r()*.7),h*(.15+r()*.7),Math.min(w,h)*(.05+r()*.05),0,Math.PI*1.6+r());c.stroke()}}
  else if(t.id==='watercolor'){for(let i=0;i<n(70,1400);i++){c.fillStyle=rgba(i%2?'#ffffff':dark,.03+.05*k);c.beginPath();c.ellipse(r()*w,r()*h,.4+r()*1.1,.3+r()*.8,r()*Math.PI,0,Math.PI*2);c.fill()}for(let i=0;i<7;i++){c.fillStyle=rgba(i%2?cool:mix(p,'#d9a8b8',.6),.03+.05*k);c.beginPath();c.ellipse(r()*w,r()*h,Math.min(w,h)*(.12+r()*.2),Math.min(w,h)*(.08+r()*.15),r()*Math.PI,0,Math.PI*2);c.fill()}}
  else if(t.id==='hanji'){c.fillStyle=rgba(warm,.08+.12*k);c.fillRect(0,0,w,h);for(let i=0;i<n(16,320);i++){const x=r()*w,y=r()*h,L=4+r()*14,a=r()*Math.PI*2;c.strokeStyle=rgba(mix(p,'#8a7a62',.55),.08+.14*k);c.lineWidth=.06+r()*.16;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+Math.cos(a)*L*.3+(r()-.5)*3,y+Math.sin(a)*L*.3+(r()-.5)*3,x+Math.cos(a)*L*.7+(r()-.5)*3,y+Math.sin(a)*L*.7+(r()-.5)*3,x+Math.cos(a)*L,y+Math.sin(a)*L);c.stroke()}for(let i=0;i<n(30,600);i++){c.fillStyle=rgba(dark,.05+.07*k);c.fillRect(r()*w,r()*h,.2,.2)}}
  else if(t.id==='pearl'){const cols=['#f4d9e8','#dcd6f7','#d4f0e8','#fff2d6'];for(let i=0;i<14;i++){const x0=-h+i*(w+h)/13,bw=(w+h)/13;c.fillStyle=rgba(cols[i%4],.05+.11*k);c.beginPath();c.moveTo(x0,h);c.lineTo(x0+bw,h);c.lineTo(x0+bw+h,0);c.lineTo(x0+h,0);c.closePath();c.fill()}for(let i=0;i<n(40,700);i++){c.fillStyle=rgba('#ffffff',.15+.25*k);const s=.1+r()*.2;c.fillRect(r()*w,r()*h,s,s)}}
 }finally{c.restore()}return true;
}
const cache=new Map();
/* Screen/print: one cached image per texture, size and paper colour, shared by every page (keeps print memory flat). */
function textureURL(t,w,h,paper){
 if(!validTexture(t)||typeof document==='undefined')return null;const key=[t.id,t.strength,Math.round(w),Math.round(h),paper].join('|');if(cache.has(key))return cache.get(key);
 const d=Math.min(5,1600/Math.max(w,h)),cv=document.createElement('canvas');cv.width=Math.ceil(w*d);cv.height=Math.ceil(h*d);const x=cv.getContext('2d');if(!x)return null;x.setTransform(cv.width/w,0,0,cv.height/h,0,0);x.fillStyle=hex(paper)?paper:'#ffffff';x.fillRect(0,0,w,h);paintTexture(x,t,w,h,paper);
 const url=cv.toDataURL('image/jpeg',.88);cv.width=0;cv.height=0;if(cache.size>24)cache.clear();cache.set(key,url);return url;
}
/* Personal seals saved in the studio record (no new storage key). */
const sealKinds=Object.freeze(['seal-wax','seal-monogram','seal-stamp-round','seal-stamp-square']);
const validSeal=s=>!!(s&&typeof s.id==='string'&&s.id.length<=100&&typeof s.name==='string'&&s.name.trim()&&s.name.length<=40&&sealKinds.includes(s.kind)&&D.validSeal({text:s.text})&&hex(s.color)&&D.valid({id:s.kind,color:s.color,angle:0,opacity:1,finish:s.finish,strength:.7,seal:{text:s.text}}));
const validSeals=list=>Array.isArray(list)&&list.length<=30&&list.every(validSeal)&&new Set(list.map(s=>s.id)).size===list.length;
function sealBlock(seal,uid,dims,page){const q=D.create(seal.kind,uid,dims,page);Object.assign(q.decoration,{color:seal.color,finish:seal.finish||'flat',seal:{text:seal.text.trim()}});return q}
/* Premium collections: mood + paper texture + finished decorations, applied to the current page only. */
const item=(id,x,y,w,extra={})=>({id,x,y,w,...extra});
const C=(id,name,desc,mood,texture,items)=>Object.freeze({id,name,desc,mood:Object.freeze(mood),texture:Object.freeze(texture),items:Object.freeze(items)});
const collections=Object.freeze([
 C('gold-wedding','골드 웨딩','아이보리 코튼지에 금박 모서리와 이니셜 모노그램',{preset:'gratitude',pairing:'classic',paper:'#fffaf0'},{id:'cotton',strength:.5},[item('corner-classic',1,1,98,{finish:'gold',full:true}),item('seal-monogram',39,4,22,{finish:'gold',text:'J&L'}),item('div-diamond',25,22,50,{finish:'gold'})]),
 C('rose-gold-thanks','로즈골드 감사','진주광 종이에 로즈골드 꽃 모서리와 밀랍 인장',{preset:'lovely',pairing:'soft'},{id:'pearl',strength:.35},[item('corner-floral',1,1,98,{finish:'rose',full:true}),item('div-heart',30,20,40,{finish:'rose'}),item('seal-wax',42,80,16,{color:'#b0606f',text:'T'})]),
 C('silver-christmas','실버 성탄','린넨 질감 위 은박 별빛과 반짝이는 호랑가시',{preset:'christmas',pairing:'classic',palette:'forest'},{id:'linen',strength:.4},[item('ill-stars',1,1,98,{finish:'silver',full:true,opacity:.55}),item('frame-scallop',1,1,98,{finish:'silver',full:true}),item('holly',38,3,24,{finish:'glitter'})]),
 C('vintage-letter','빈티지 편지','바랜 종이 질감과 버건디 밀랍 인장, 소인과 우표',{preset:'vintage',pairing:'warm'},{id:'vintage',strength:.8},[item('stamp',84,2,14),item('postmark',60,3,24),item('seal-wax',78,82,17,{color:'#8e2f3a',text:'L'})]),
 C('pearl-celebration','진주 축하','진주광 꽃가루와 리본 테두리의 축하 카드',{preset:'celebration',pairing:'bright'},{id:'pearl',strength:.6},[item('ill-confetti',1,1,98,{finish:'pearl',full:true,opacity:.7}),item('frame-ribbon',1,1,98,{finish:'pearl',full:true})]),
 C('watercolor-garden','수채 정원','수채화지 위 정원 삽화와 데이지',{preset:'watercolor',pairing:'soft'},{id:'watercolor',strength:.8},[item('ill-garden',1,1,98,{full:true,opacity:.45}),item('daisy',76,4,18),item('div-vine',25,20,50)]),
 C('starlight-night','별빛 밤','반짝이 별빛과 금박 초승달',{preset:'research',pairing:'soft',palette:'dawn'},{id:'cotton',strength:.4},[item('ill-stars',1,1,98,{finish:'glitter',full:true,opacity:.6,color:'#b08d3c'}),item('moon',78,3,16,{finish:'gold'})]),
 C('hanji-seal','한지 인장','한지 결과 붉은 이름 도장, 단정한 음각 테두리',{preset:'library',pairing:'classic',palette:'ink'},{id:'hanji',strength:.8},[item('frame-single',1,1,98,{finish:'deboss',full:true}),item('seal-stamp-square',80,84,13,{text:'감사'})]),
 C('emboss-minimal','양각 미니멀','흰 코튼지에 양각 이중 테두리와 양각 이니셜',{preset:'minimal',pairing:'formal'},{id:'cotton',strength:.6},[item('frame-double',1,1,98,{finish:'emboss',full:true}),item('seal-monogram',38,38,24,{finish:'emboss',text:'M'})]),
 C('classic-library','클래식 서재','빈티지 종이, 음각 고전 모서리, 금박 구분선과 밀랍 인장',{preset:'library',pairing:'classic'},{id:'vintage',strength:.5},[item('corner-classic',1,1,98,{finish:'deboss',full:true}),item('div-diamond',25,22,50,{finish:'gold'}),item('seal-wax',80,82,16,{color:'#7a2733',text:'L'})])
]);
const collection=id=>collections.find(c=>c.id===id)||null;
/* Mutates and returns page. dims=[content width, content height] in mm. Existing blocks are kept; new decorations are appended
   (background illustrations go to the back). */
function applyCollection(page,id,uid,dims,A=root.NBDesignAssets||(typeof require==='function'?require('./design-assets.js'):null)){
 const col=collection(id);if(!col)throw Error('프리미엄 컬렉션을 확인해 주세요.');const [cw,ch]=dims;if(!(cw>0&&ch>0))throw Error('여백을 확인해 주세요.');
 if(page.blocks.length+col.items.length>500)throw Error('영역은 최대 500개까지 추가할 수 있습니다.');
 let style={...M.presets.find(p=>p.id===col.mood.preset)};if(A&&col.mood.pairing)style=A.applyPairing(style,col.mood.pairing);if(A&&col.mood.palette)style=A.applyPalette(style,col.mood.palette);if(col.mood.paper)style.paper=col.mood.paper;
 M.apply(page,style);page.texture={...col.texture};
 const back=[],front=[];
 for(const it of col.items){const q=D.create(it.id,uid,[cw,ch],page),cat=D.get(it.id).category;
  if(!it.full){q.x=it.x;q.y=String(page.title||'').trim()?Math.max(it.y,11):it.y;q.w=Math.min(it.w,100-it.x);const ratio=D.get(it.id).ratio;q.h=Math.min(100-q.y,Math.max(2,q.w/100*cw/ratio/ch*100))}
  if(it.finish)q.decoration.finish=it.finish;if(it.opacity)q.decoration.opacity=it.opacity;if(it.color)q.decoration.color=it.color;if(it.text)q.decoration.seal={text:it.text};
  (cat==='illustration'?back:front).push(q)}
 page.blocks=[...back,...page.blocks,...front];return page;
}
const api={textures,validTexture,paintTexture,textureURL,sealKinds,validSeal,validSeals,sealBlock,collections,collection,applyCollection,finishes:D.finishes};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBPremium=api;
})(typeof globalThis!=='undefined'?globalThis:this);
