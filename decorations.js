/* Original geometric paper decorations and design-asset illustrations; shared editor and output painter.
   All motifs are drawn in code: no external graphics, fonts or network requests. */
(function(root){
'use strict';
const catalog=[
 ['flower','꽃잎','sticker','#c77991',1],['leaf','나뭇잎','sticker','#71956b',1],['heart','하트','sticker','#c76b7d',1],['star','별','sticker','#c79b45',1],['sprig','작은 잎사귀','sticker','#6c8b69',.8],['snow','눈꽃','sticker','#789ebd',1],['tree','성탄 트리','sticker','#5e8066',.8],['cross','십자가','sticker','#b28a55',.72],
 ['tape-solid','무지 테이프','tape','#c69a8b',4],['tape-stripe','사선 테이프','tape','#809eb3',4],['tape-dot','도트 테이프','tape','#b49acb',4],['tape-check','체크 테이프','tape','#97aa83',4],
 ['highlight','형광펜','highlight','#f3cd49',6],['underline','밑줄 강조','highlight','#9dc895',6],['double-line','두 줄 강조','highlight','#e3a0b1',6],
 ['frame-single','얇은 테두리','frame','#9e8c72',.72],['frame-double','이중 테두리','frame','#9e8c72',.72],['frame-corners','모서리 장식','frame','#799271',.72],
 /* design asset library: [id,name,behaviour category,default color,width/height ratio,library tab] */
 ['rose','장미','sticker','#bf6a7e',1,'botanical'],['tulip','튤립','sticker','#cf7468',.8,'botanical'],['daisy','데이지','sticker','#d9b54f',1,'botanical'],['lavender','라벤더','sticker','#8b78b5',.55,'botanical'],['fern','고사리 잎','sticker','#5f8a5c',.6,'botanical'],['eucalyptus','유칼립투스','sticker','#7a9b91',.7,'botanical'],['olive','올리브 가지','sticker','#7d8c57',1.8,'botanical'],['wildflowers','들꽃 다발','sticker','#ad78a4',.8,'botanical'],
 ['blossom','봄 · 벚꽃 가지','sticker','#e09fb2',1.5,'season'],['sun','여름 · 햇살','sticker','#dfa143',1,'season'],['wave','여름 · 물결','sticker','#6d9db6',2.2,'season'],['maple','가을 · 단풍','sticker','#c0623a',1,'season'],['acorn','가을 · 도토리','sticker','#97704a',.85,'season'],['holly','겨울 · 호랑가시','sticker','#3e7451',1.3,'season'],['moon','밤 · 달과 별','sticker','#c4a256',1,'season'],
 ['div-diamond','마름모 구분선','divider','#9e8c72',12,'divider'],['div-vine','덩굴 구분선','divider','#6f8f68',9,'divider'],['div-dots','점 구분선','divider','#a3968a',16,'divider'],['div-heart','하트 구분선','divider','#c27b8b',12,'divider'],['div-wave','물결 구분선','divider','#7c9cb3',14,'divider'],['div-floral','꽃 구분선','divider','#b0798a',9,'divider'],
 ['corner-floral','꽃 모서리','frame','#b07b8a',.72,'corner'],['corner-vine','덩굴 모서리','frame','#6f8f68',.72,'corner'],['corner-classic','고전 모서리','frame','#9b8256',.72,'corner'],['frame-scallop','물결 테두리','frame','#8ea3b6',.72,'corner'],
 ['frame-airmail','항공 편지 테두리','frame','#b65a5a',.72,'stationery'],['frame-ribbon','리본 카드 테두리','frame','#b37b8b',.72,'stationery'],['frame-lace','레이스 테두리','frame','#b9a7b0',.72,'stationery'],['stamp','우표','sticker','#c37962',.8,'stationery'],['postmark','소인','sticker','#727a8a',1.5,'stationery'],['seal','실링 왁스','sticker','#9a3b45',1,'stationery'],['envelope','편지 봉투','sticker','#b09574',1.45,'stationery'],['label','이름표 라벨','divider','#a48d6a',3.4,'stationery'],
 ['ill-wreath','꽃 화관','illustration','#94ad8f',.72,'illustration'],['ill-garden','정원 풍경','illustration','#8fab86',.72,'illustration'],['ill-mountain','산과 노을','illustration','#9cabc2',.72,'illustration'],['ill-watercolor','수채 번짐','illustration','#c0aed6',.72,'illustration'],['ill-leaves','흩날리는 잎','illustration','#9fbb96',.72,'illustration'],['ill-stars','별이 빛나는 밤','illustration','#b9a36a',.72,'illustration'],['ill-confetti','축하 꽃가루','illustration','#d4a95c',.72,'illustration'],
 /* NB-PHASE02-LETTER-CARD-LAYOUTS-01: light printed fold guides for folded cards */
 ['fold-v','세로 접는 선','guide','#a9a196',.02,'stationery'],['fold-h','가로 접는 선','guide','#a9a196',50,'stationery'],
 /* NB-PHASE02-PREMIUM-AESTHETICS-01: personal seals (text from the user) */
 ['seal-wax','밀랍 인장','seal','#9a3b45',1,'premium'],['seal-monogram','이니셜 모노그램','seal','#b08d3c',1.3,'premium'],['seal-stamp-round','둥근 이름 도장','seal','#b3262f',1,'premium'],['seal-stamp-square','네모 이름 도장','seal','#b3262f',1,'premium']
].map(([id,name,category,color,ratio,tab=category])=>Object.freeze({id,name,category,color,ratio,tab}));
Object.freeze(catalog);
const byId=Object.freeze(Object.fromEntries(catalog.map(x=>[x.id,x])));
const groups=Object.freeze([['sticker','스티커'],['tape','마스킹테이프'],['highlight','형광펜'],['frame','장식 테두리']]);
/* Library tabs shown in the asset picker. groups (behaviour) is kept unchanged for backward compatibility. */
const tabs=Object.freeze([['sticker','스티커'],['botanical','식물·꽃'],['season','계절'],['divider','구분선'],['corner','모서리'],['frame','장식 테두리'],['stationery','편지·카드'],['illustration','배경 삽화'],['premium','인장·프리미엄'],['tape','마스킹테이프'],['highlight','형광펜']].map(Object.freeze));
const defaultOpacity=item=>item.category==='highlight'?.42:item.category==='tape'?.82:item.category==='illustration'?.4:item.category==='guide'?.7:1;
const fullPage=item=>item.category==='frame'||item.category==='illustration';
const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const get=id=>Object.hasOwn(byId,id)?byId[id]:null;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
const SCOPES=new Set(['content','margin','page']);
const FINISHES=new Set(['flat','gold','silver','rose','pearl','glitter','emboss','deboss']);
const sealOK=s=>!!(s&&typeof s.text==='string'&&[...s.text.trim()].length>=1&&[...s.text].length<=4&&!/[<>\n\r\t]/.test(s.text));
const valid=d=>!!(d&&get(d.id)&&hex(d.color)&&Number.isFinite(d.angle)&&d.angle>=-180&&d.angle<=180&&Number.isFinite(d.opacity)&&d.opacity>=.1&&d.opacity<=(get(d.id).category==='highlight'?.6:1)&&(d.finish==null||FINISHES.has(d.finish))&&(d.strength==null||Number.isFinite(d.strength)&&d.strength>=0&&d.strength<=1)&&(get(d.id).category==='seal'?sealOK(d.seal):d.seal==null)&&(d.scope==null||SCOPES.has(d.scope)&&fullPage(get(d.id))));
const validBlock=b=>!!(b?.type==='shape'&&valid(b.decoration)&&b.text===''&&b.label===''&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.x>=0&&b.y>=0&&b.w>=2&&b.h>=2&&b.x+b.w<=100.01&&b.y+b.h<=100.01);
const isDecoration=b=>b?.decoration!=null&&validBlock(b);
function create(id,uid,dimensions,page){
 const item=get(id);if(!item)throw Error('장식 종류를 확인해 주세요.');
 const [cw,ch]=dimensions;if(!Number.isFinite(cw)||!Number.isFinite(ch)||cw<=0||ch<=0)throw Error('여백을 확인해 주세요.');
 if(item.category==='seal'){const w=item.ratio>1?18:14,h=clamp(w/100*cw/item.ratio/ch*100,4,40);return {id:uid(),type:'shape',x:(100-w)/2,y:40,w,h,label:'',text:'',font:3.5,border:false,decoration:{id,color:item.color,angle:0,opacity:1,finish:id==='seal-monogram'?'gold':'flat',strength:.7,seal:{text:id.includes('stamp')?'이름':'J'}}}}
 if(item.category==='guide'){const v=item.id==='fold-v';return {id:uid(),type:'shape',x:v?49:0,y:v?0:49,w:v?2:100,h:v?100:2,label:'',text:'',font:3.5,border:false,decoration:{id,color:item.color,angle:0,opacity:defaultOpacity(item)}}}
 const frame=fullPage(item),divider=item.category==='divider',w=frame?98:item.category==='sticker'?(item.ratio>1?Math.min(36,18*item.ratio):18):divider?(item.ratio<5?36:70):item.category==='tape'?40:42;
 const h=frame?98:clamp(w/100*cw/item.ratio/ch*100,divider?2:5,40);
 const color=item.category==='frame'&&item.tab==='frame'&&hex(page?.mood?.rule)?page.mood.rule:item.color;
 const q={id:uid(),type:'shape',x:frame?1:clamp(item.category==='sticker'?75:divider?(100-w)/2:18,0,100-w),y:frame?1:item.category==='highlight'?25:divider?45:12,w,h,label:'',text:'',font:3.5,border:false,decoration:{id,color,angle:0,opacity:defaultOpacity(item)}};
 /* NB-PHASE02-RC-VERIFY-01: new frames live in the margin band, background illustrations cover the page */
 if(frame)q.decoration.scope=item.category==='frame'?'margin':'page';
 return q;
}
function change(b,key,value){
 if(!isDecoration(b))return false;
 if(['x','y','w','h'].includes(key)){if(!Number.isFinite(value))return false;b[key]=clamp(value,key==='w'||key==='h'?2:0,key==='x'?100-b.w:key==='y'?100-b.h:key==='w'?100-b.x:100-b.y);return true}
 if(!['color','angle','opacity','finish','strength','sealText','scope'].includes(key))return false;
 const next=key==='sealText'?{...b.decoration,seal:{...b.decoration.seal,text:String(value).trim()}}:{...b.decoration,[key]:value};if(!valid(next))return false;b.decoration=next;return true;
}
function path(c,points,close=true){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath()}
function line(c,x,y,x2,y2){path(c,[[x,y],[x2,y2]],false);c.stroke()}
function circle(c,x,y,r){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function ellipse(c,x,y,rx,ry,angle=0){c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fill()}
function star(c,n=5){let a=[];for(let i=0;i<n*2;i++){const r=i%2?20:43,t=-Math.PI/2+i*Math.PI/n;a.push([Math.cos(t)*r,Math.sin(t)*r])}path(c,a);c.fill()}
function sticker(c,id,color){
 c.fillStyle=color;c.strokeStyle=color;c.lineWidth=4;c.lineCap='round';c.lineJoin='round';
 if(id==='flower'){for(let i=0;i<6;i++){let a=i*Math.PI/3;ellipse(c,22*Math.cos(a),22*Math.sin(a),22,13,a)}c.fillStyle='#f4db92';circle(c,0,0,12)}
 else if(id==='leaf'){c.beginPath();c.moveTo(-31,33);c.bezierCurveTo(-53,-9,-15,-42,38,-42);c.bezierCurveTo(43,5,17,47,-31,33);c.closePath();c.fill();c.strokeStyle='#f3f6e9';line(c,-30,32,27,-30)}
 else if(id==='heart'){c.beginPath();c.moveTo(0,40);c.bezierCurveTo(-70,-7,-37,-57,0,-27);c.bezierCurveTo(37,-57,70,-7,0,40);c.closePath();c.fill()}
 else if(id==='star')star(c);
 else if(id==='sprig'){line(c,-13,43,13,-43);for(let i=0;i<3;i++){let y=24-i*24,x=-y*.3;ellipse(c,x-15,y-8,20,8,.65);ellipse(c,x+15,y-14,20,8,-.7)}}
 else if(id==='snow'){for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);line(c,0,0,0,-43);line(c,0,-29,-10,-38);line(c,0,-29,10,-38);c.restore()}}
 else if(id==='tree'){c.fillStyle='#9c7354';c.fillRect(-6,25,12,17);c.fillStyle=color;for(const [y,w] of [[-43,20],[-20,30],[4,40]]){path(c,[[0,y],[-w,y+28],[w,y+28]]);c.fill()}c.fillStyle='#ebd18a';circle(c,0,-43,4)}
 else if(id==='cross'){c.fillRect(-7,-42,14,84);c.fillRect(-31,-17,62,14)}
}
function tape(c,id,w,h,color){
 const x=-w/2,y=-h/2,t=Math.min(h*.11,w*.03);let pts=[[x+t,y],[x+w-t,y],[x+w,y+h*.2],[x+w-t,y+h*.4],[x+w,y+h*.6],[x+w-t,y+h*.8],[x+w,y+h],[x,y+h],[x+t,y+h*.8],[x,y+h*.6],[x+t,y+h*.4],[x,y+h*.2]];
 path(c,pts);c.fillStyle=color;c.fill();c.clip();c.fillStyle='#fffdf5';c.strokeStyle='#fffdf5';c.globalAlpha*=.42;
 if(id==='tape-stripe'){c.lineWidth=h*.1;for(let p=x-h;p<x+w+h;p+=h*.38)line(c,p,y+h,p+h,y)}
 if(id==='tape-dot'){for(let p=x+h*.16;p<x+w;p+=h*.34)for(let q=y+h*.18;q<y+h;q+=h*.34)circle(c,p,q,h*.065)}
 if(id==='tape-check'){for(let p=x;p<x+w;p+=h*.32)c.fillRect(p,y,h*.14,h);for(let q=y;q<y+h;q+=h*.32)c.fillRect(x,q,w,h*.14)}
}
function highlight(c,id,w,h,color){
 c.fillStyle=color;
 if(id==='highlight'){path(c,[[-w*.48,-h*.34],[-w*.18,-h*.42],[w*.46,-h*.35],[w*.49,h*.26],[w*.17,h*.39],[-w*.49,h*.31]]);c.fill()}
 else if(id==='underline')c.fillRect(-w*.49,h*.13,w*.98,h*.29);
 else{c.fillRect(-w*.49,-h*.26,w*.98,h*.2);c.fillRect(-w*.49,h*.12,w*.98,h*.2)}
}
function frame(c,id,w,h,color,band){
 const m=band?band*.45:Math.min(w,h)*.025,x=-w/2+m,y=-h/2+m,ww=w-2*m,hh=h-2*m;c.strokeStyle=color;c.lineWidth=Math.max(.16,Math.min(.6,m*.3));c.lineCap='round';
 if(id==='frame-corners'){const len=Math.min(ww,hh)*.13;for(const [a,b,sx,sy] of [[x,y,1,1],[x+ww,y,-1,1],[x,y+hh,1,-1],[x+ww,y+hh,-1,-1]]){path(c,[[a+sx*len,b],[a,b],[a,b+sy*len]],false);c.stroke();c.fillStyle=color;circle(c,a+sx*len*.7,b+sy*len*.7,c.lineWidth*1.8)}}
 else{c.strokeRect(x,y,ww,hh);if(id==='frame-double'){const k=m*.7;c.strokeRect(x+k,y+k,ww-2*k,hh-2*k)}}
}
/* ---- Design asset library (NB-PHASE02-DESIGN-ASSETS-01). Every motif below is original vector code painted at output resolution. ---- */
const mix=(a,b,t)=>{if(!hex(a)||!hex(b))return a;const p=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')};
function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function petals(c,n,r,rx,ry,off=0){for(let i=0;i<n;i++){const a=off+i*2*Math.PI/n;ellipse(c,r*Math.cos(a),r*Math.sin(a),rx,ry,a)}}
function bloom(c,x,y,r,color,center='#f6df9c',off=0){c.save();c.translate(x,y);c.fillStyle=color;petals(c,5,r*.55,r*.6,r*.42,off);c.fillStyle=center;circle(c,0,0,r*.26);c.restore()}
function leafAt(c,x,y,len,wid,ang,color,vein){c.save();c.translate(x,y);c.rotate(ang);c.fillStyle=color;c.beginPath();c.moveTo(-len/2,0);c.bezierCurveTo(-len/4,-wid,len/4,-wid,len/2,0);c.bezierCurveTo(len/4,wid,-len/4,wid,-len/2,0);c.closePath();c.fill();if(vein){c.strokeStyle=vein;c.lineWidth=Math.max(.05,wid*.18);line(c,-len/2,0,len*.4,0)}c.restore()}
function starAt(c,x,y,r){c.save();c.translate(x,y);c.scale(r/43,r/43);star(c);c.restore()}
function heartAt(c,x,y,r){c.beginPath();c.moveTo(x,y+r*.95);c.bezierCurveTo(x-r*1.7,y-r*.15,x-r*.9,y-r*1.35,x,y-r*.62);c.bezierCurveTo(x+r*.9,y-r*1.35,x+r*1.7,y-r*.15,x,y+r*.95);c.closePath();c.fill()}
const green='#6f8f68';
function crescent(c,x,y,r){c.beginPath();c.moveTo(x+r*.3,y-r*.92);c.bezierCurveTo(x-r*1.25,y-r*.92,x-r*1.25,y+r*.92,x+r*.3,y+r*.92);c.bezierCurveTo(x-r*.5,y+r*.6,x-r*.5,y-r*.6,x+r*.3,y-r*.92);c.closePath();c.fill()}
function art(c,id,color,hw,hh){
 const light=mix(color,'#ffffff',.38),dark=mix(color,'#1d1d1d',.28);
 c.fillStyle=color;c.strokeStyle=color;c.lineWidth=4;c.lineCap='round';c.lineJoin='round';
 if(id==='rose'){c.fillStyle=green;ellipse(c,-24,30,19,8,-.6);ellipse(c,24,30,19,8,.6);c.fillStyle=light;petals(c,5,20,22,17,.3);c.fillStyle=color;petals(c,5,11,15,12,.95);c.fillStyle=dark;circle(c,0,0,9);c.strokeStyle=light;c.lineWidth=2.5;c.beginPath();c.arc(0,0,5,0,Math.PI*1.4);c.stroke()}
 else if(id==='tulip'){c.strokeStyle=green;line(c,0,hh-4,0,-8);c.fillStyle='#7a9a6e';ellipse(c,-13,hh*.42,22,7,-1);ellipse(c,13,hh*.6,20,6,1);c.fillStyle=color;c.beginPath();c.moveTo(-24,-hh*.62);c.lineTo(-12,-hh*.45);c.lineTo(0,-hh*.66);c.lineTo(12,-hh*.45);c.lineTo(24,-hh*.62);c.bezierCurveTo(28,-hh*.02,-28,-hh*.02,-24,-hh*.62);c.closePath();c.fill()}
 else if(id==='daisy'){c.strokeStyle=mix(color,'#8a8a8a',.55);c.lineWidth=1.6;for(let i=0;i<12;i++){const a=i*Math.PI/6;c.fillStyle='#fffaf0';c.beginPath();c.ellipse(27*Math.cos(a),27*Math.sin(a),18,7,a,0,Math.PI*2);c.fill();c.stroke()}c.fillStyle=color;circle(c,0,0,12)}
 else if(id==='lavender'){for(const k of [-1,0,1]){const tx=k*16,ty=-hh+8,bx=k*3,by=hh-4;c.strokeStyle='#7d9a72';c.lineWidth=3;line(c,bx,by,tx,ty);c.fillStyle=k?color:dark;for(let j=0;j<8;j++){const t=j*.065,x=tx+(bx-tx)*t,y=ty+(by-ty)*t;ellipse(c,x+(j%2?4:-4),y,5,7.5,j%2?.5:-.5)}}}
 else if(id==='fern'){c.lineWidth=3;line(c,0,hh-3,0,-hh+5);for(let i=0;i<9;i++){const y=hh-14-i*(2*hh-22)/9,L=26*(1-i/11);leafAt(c,-L*.55,y-3,L,4.5,.35,color);leafAt(c,L*.55,y-3,L,4.5,-.35,color)}}
 else if(id==='eucalyptus'){c.strokeStyle=dark;c.lineWidth=3;line(c,0,hh-3,4,-hh+4);for(let i=0;i<6;i++){const y=hh-14-i*(2*hh-22)/6,r=12-i*1.2;c.fillStyle=i%2?color:light;circle(c,-r-1,y,r);c.fillStyle=i%2?light:color;circle(c,r+4,y-6,r)}}
 else if(id==='olive'){c.strokeStyle='#7b6a52';c.lineWidth=3;line(c,-hw+6,8,hw-6,-6);for(let i=0;i<8;i++){const t=i/7,x=-hw+14+t*(2*hw-28),y=8-t*14,sg=i%2?1:-1;leafAt(c,x+6,y+sg*9,28,4.5,sg*.45-.15,color,light)}c.fillStyle=mix(color,'#2c3a20',.5);ellipse(c,-hw*.35,18,6,8,.3);ellipse(c,hw*.3,10,6,8,-.3)}
 else if(id==='wildflowers'){const knot=hh*.42,heads=[[-26,-hh+20,color],[-8,-hh+8,light],[12,-hh+16,'#e2c46a'],[28,-hh+28,'#93abc8'],[0,-hh+34,mix(color,'#ffffff',.2)]];c.strokeStyle=green;c.lineWidth=2.5;for(const [x,y] of heads)line(c,0,knot,x,y);line(c,0,knot,-7,hh-3);line(c,0,knot,7,hh-3);line(c,0,knot,0,hh-3);for(const [x,y,col] of heads)bloom(c,x,y,13,col,'#fff7df');c.fillStyle=dark;path(c,[[0,knot],[-14,knot-7],[-14,knot+7]]);c.fill();path(c,[[0,knot],[14,knot-7],[14,knot+7]]);c.fill();circle(c,0,knot,3.5)}
 else if(id==='blossom'){c.strokeStyle='#7b5b4a';c.beginPath();c.moveTo(-hw+4,20);c.bezierCurveTo(-hw*.3,-10,hw*.2,25,hw-4,-18);c.stroke();[[-hw*.55,0],[-hw*.1,9],[hw*.35,-1],[hw*.72,-14]].forEach(([x,y],i)=>bloom(c,x,y,i%2?11:14,i%2?light:color,'#f7e3a1',i*.4));c.fillStyle=color;circle(c,-hw*.32,-10,4);circle(c,hw*.15,18,4)}
 else if(id==='sun'){circle(c,0,0,20);c.lineWidth=4.5;for(let i=0;i<12;i++){const a=i*Math.PI/6;line(c,26*Math.cos(a),26*Math.sin(a),(i%2?36:42)*Math.cos(a),(i%2?36:42)*Math.sin(a))}}
 else if(id==='wave'){c.lineWidth=5;for(let k=0;k<3;k++){const y0=-18+k*16;c.strokeStyle=k===1?color:light;c.beginPath();for(let x=-hw+4,i=0;x<=hw-4;x+=4,i++){const y=y0+Math.sin((x+k*14)/14)*7;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}
 else if(id==='maple'){c.strokeStyle='#7b5b4a';c.lineWidth=3;line(c,0,12,5,hh-3);const pts=[];for(let i=0;i<15;i++){const a=-Math.PI/2+i*2*Math.PI/15,r=i%3===0?44:i%3===1?26:30;pts.push([r*Math.cos(a),r*Math.sin(a)*.95])}path(c,pts);c.fill();c.strokeStyle=light;c.lineWidth=1.6;for(let i=0;i<5;i++){const a=-Math.PI/2+i*2*Math.PI/5;line(c,0,4,34*Math.cos(a),34*Math.sin(a))}}
 else if(id==='acorn'){ellipse(c,0,12,23,29);c.fillStyle=mix(color,'#3b2a1a',.45);c.beginPath();c.ellipse(0,-12,30,16,0,Math.PI,2*Math.PI);c.closePath();c.fill();c.fillRect(-3,-36,6,10);c.strokeStyle=light;c.lineWidth=1.4;for(let i=-2;i<=2;i++)line(c,i*10-6,-24,i*10+6,-13)}
 else if(id==='holly'){for(const [cx,ang] of [[-22,.3],[22,-.3]]){c.save();c.translate(cx,-4);c.rotate(ang);const L=29,pts=[];for(let i=0;i<=6;i++)pts.push([-L+i*L/3,i%2?-12:-6]);for(let i=6;i>=0;i--)pts.push([-L+i*L/3,i%2?12:6]);path(c,pts.map(([x,y],i)=>[x,i===0||i===7||i===6||i===13?0:y]));c.fillStyle=color;c.fill();c.strokeStyle=light;c.lineWidth=1.5;line(c,-L+4,0,L-4,0);c.restore()}c.fillStyle='#b8333d';for(const [x,y] of [[0,6],[-8,14],[8,14]])circle(c,x,y,7)}
 else if(id==='moon'){crescent(c,0,0,36);c.fillStyle=light;starAt(c,30,-26,9);starAt(c,36,20,6)}
 else if(id==='stamp'){const w=hw-4,h=hh-4,r=4;c.fillStyle='#fffaf2';c.fillRect(-w,-h,2*w,2*h);c.fillStyle=mix(color,'#ffffff',.82);for(let x=-w;x<=w;x+=r*2.2){circle(c,x,-h,r);circle(c,x,h,r)}for(let y=-h;y<=h;y+=r*2.2){circle(c,-w,y,r);circle(c,w,y,r)}c.fillStyle=mix(color,'#ffffff',.55);c.fillRect(-w+9,-h+9,2*w-18,2*h-18);c.fillStyle=color;heartAt(c,0,0,14);c.strokeStyle=color;c.lineWidth=2;c.strokeRect(-w+9,-h+9,2*w-18,2*h-18)}
 else if(id==='postmark'){c.lineWidth=2.6;c.beginPath();c.arc(-hw*.38,0,30,0,Math.PI*2);c.stroke();c.beginPath();c.arc(-hw*.38,0,22,0,Math.PI*2);c.stroke();starAt(c,-hw*.38,0,8);for(let k=-1;k<=1;k++){c.beginPath();for(let x=-hw*.05,i=0;x<=hw-4;x+=3,i++){const y=k*12+Math.sin(x/6)*3.5;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}}
 else if(id==='seal'){const pts=[];for(let i=0;i<18;i++){const a=i*Math.PI/9,r=i%2?38:42;pts.push([r*Math.cos(a),r*Math.sin(a)])}path(c,pts);c.fill();c.fillStyle=dark;circle(c,0,0,27);c.fillStyle=light;heartAt(c,0,1,12)}
 else if(id==='envelope'){const w=hw-4,h=hh-6;c.fillStyle=mix(color,'#ffffff',.72);c.fillRect(-w,-h,2*w,2*h);c.strokeStyle=color;c.lineWidth=2.5;c.strokeRect(-w,-h,2*w,2*h);path(c,[[-w,-h],[0,h*.15],[w,-h]],false);c.stroke();line(c,-w,h,-w*.25,-h*.1);line(c,w,h,w*.25,-h*.1);c.fillStyle='#a33a44';heartAt(c,0,h*.12,7)}
}
function divider(c,id,w,h,color){
 const hw=w/2*.98,r=h/2,lw=Math.max(.1,Math.min(.5,h*.07));c.strokeStyle=color;c.fillStyle=color;c.lineWidth=lw;c.lineCap='round';
 if(id==='div-diamond'){line(c,-hw,0,-r*1.5,0);line(c,r*1.5,0,hw,0);path(c,[[0,-r*.85],[r*.85,0],[0,r*.85],[-r*.85,0]]);c.fill();circle(c,-r*2.6,0,r*.2);circle(c,r*2.6,0,r*.2)}
 else if(id==='div-vine'){c.beginPath();const n=Math.min(400,Math.ceil(2*hw/(h*.12)));for(let i=0;i<=n;i++){const x=-hw+i*2*hw/n,y=Math.sin(x/(h*.7))*r*.25;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke();const step=h*1.3,m=Math.min(200,Math.floor(2*hw/step));for(let i=1;i<m;i++){const x=-hw+i*step,y=Math.sin(x/(h*.7))*r*.25,sg=i%2?1:-1;leafAt(c,x,y+sg*r*.35,h*.55,h*.14,sg*.6,color)}}
 else if(id==='div-dots'){const step=h*.95,m=Math.min(300,Math.floor(2*hw/step));for(let i=0;i<=m;i++){const x=-hw+i*2*hw/Math.max(1,m);circle(c,x,0,i%4===0?r*.24:r*.13)}}
 else if(id==='div-heart'){line(c,-hw,0,-r*1.6,0);line(c,r*1.6,0,hw,0);heartAt(c,0,0,r*.9);circle(c,-r*2.5,0,r*.16);circle(c,r*2.5,0,r*.16)}
 else if(id==='div-wave'){c.lineWidth=lw*1.3;c.beginPath();const n=Math.min(400,Math.ceil(2*hw/(h*.1)));for(let i=0;i<=n;i++){const x=-hw+i*2*hw/n,y=Math.sin(x/(h*.45))*r*.45;i?c.lineTo(x,y):c.moveTo(x,y)}c.stroke()}
 else if(id==='div-floral'){line(c,-hw,0,-r*2.4,0);line(c,r*2.4,0,hw,0);leafAt(c,-r*1.45,0,r*1.6,r*.35,-.25,green);leafAt(c,r*1.45,0,r*1.6,r*.35,.25,green);bloom(c,0,0,r*.95,color,'#f6df9c')}
 else if(id==='label'){const x=-hw,y=-r*.9,ww=2*hw,hh=r*1.8,k=hh*.5;c.fillStyle=mix(color,'#ffffff',.8);path(c,[[x+k,y],[x+ww,y],[x+ww,y+hh],[x+k,y+hh],[x,y+hh/2]]);c.fill();c.lineWidth=Math.max(.12,Math.min(.45,hh*.03));c.stroke();c.fillStyle='#ffffff';circle(c,x+k*.75,y+hh/2,hh*.09);c.beginPath();c.arc(x+k*.75,y+hh/2,hh*.09,0,Math.PI*2);c.stroke();c.strokeStyle=mix(color,'#ffffff',.35);c.strokeRect(x+k*1.35,y+hh*.18,ww-k*1.6,hh*.64)}
}
function corners(c,w,h,color,each,band){const m=band?band*.3:Math.min(w,h)*.025,x=-w/2+m,y=-h/2+m,ww=w-2*m,hh=h-2*m,L=band?Math.min(Math.min(ww,hh)*.2,band*1.75):Math.min(ww,hh)*.2;c.strokeStyle=color;c.fillStyle=color;c.lineWidth=Math.max(.16,Math.min(.6,m*.3));c.lineCap='round';
 for(const [cx,cy,sx,sy] of [[x,y,1,1],[x+ww,y,-1,1],[x,y+hh,1,-1],[x+ww,y+hh,-1,-1]]){c.save();c.translate(cx,cy);c.scale(sx,sy);each(L,c.lineWidth);c.restore()}return {x,y,ww,hh,L}}
function frameArt(c,id,w,h,color,band){
 const light=mix(color,'#ffffff',.4),inset=(def)=>band?band*.4:Math.min(w,h)*def;
 if(id==='corner-floral')corners(c,w,h,color,(L,lw)=>{c.beginPath();c.moveTo(L*1.25,0);c.bezierCurveTo(L*.6,L*.05,L*.15,L*.2,L*.1,L*.6);c.bezierCurveTo(L*.05,L*.9,0,L*1.1,0,L*1.25);c.stroke();leafAt(c,L*.75,L*.12,L*.32,L*.07,.35,green);leafAt(c,L*.12,L*.75,L*.32,L*.07,1.2,green);bloom(c,L*.26,L*.26,L*.22,color,'#f6df9c');bloom(c,L*.62,L*.05,L*.12,light,'#f6df9c');bloom(c,L*.05,L*.62,L*.12,light,'#f6df9c')},band);
 else if(id==='corner-vine')corners(c,w,h,color,(L,lw)=>{c.beginPath();c.moveTo(L*1.3,L*.04);c.bezierCurveTo(L*.7,L*.25,L*.3,0,L*.18,L*.18);c.bezierCurveTo(0,L*.3,L*.25,L*.7,L*.04,L*1.3);c.stroke();for(const [x,y,a] of [[L*.95,L*.1,.4],[L*.6,L*.18,-.5],[L*.1,L*.95,1.2],[L*.18,L*.6,2]])leafAt(c,x,y,L*.24,L*.07,a,color);circle(c,L*.18,L*.18,lw*2.2)},band);
 else if(id==='corner-classic')corners(c,w,h,color,(L,lw)=>{path(c,[[L,0],[0,0],[0,L]],false);c.stroke();path(c,[[L*.75,L*.1],[L*.1,L*.1],[L*.1,L*.75]],false);c.stroke();c.beginPath();c.moveTo(L*.18,L*.45);c.bezierCurveTo(L*.18,L*.25,L*.25,L*.18,L*.45,L*.18);c.stroke();path(c,[[L*.22,L*.12],[L*.3,L*.22],[L*.22,L*.32],[L*.14,L*.22]]);c.fill();circle(c,L,0,lw*2);circle(c,0,L,lw*2)},band);
 else if(id==='frame-scallop'){const m=inset(.03),x=-w/2+m,y=-h/2+m,ww=w-2*m,hh=h-2*m,s=band?Math.min(Math.min(ww,hh)/18,band*.7):Math.min(ww,hh)/18,lw=Math.max(.16,Math.min(.5,s*.08));c.strokeStyle=color;c.lineWidth=lw;c.strokeRect(x+s*.6,y+s*.6,ww-s*1.2,hh-s*1.2);for(const [ax,ay,bx,by,rot] of [[x,y,x+ww,y,Math.PI],[x+ww,y,x+ww,y+hh,Math.PI*1.5],[x,y+hh,x+ww,y+hh,0],[x,y,x,y+hh,Math.PI*.5]]){const len=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.min(120,Math.round(len/s))),dx=(bx-ax)/n,dy=(by-ay)/n;for(let i=0;i<n;i++){c.beginPath();c.arc(ax+dx*(i+.5)+(rot===Math.PI*1.5?-s*.1:rot===Math.PI*.5?s*.1:0),ay+dy*(i+.5)+(rot===Math.PI?s*.1:rot===0?-s*.1:0),Math.hypot(dx,dy)/2,rot,rot+Math.PI);c.stroke()}}}
 else if(id==='frame-airmail'){const m=band?band*.25:Math.min(w,h)*.008,x=-w/2+m,y=-h/2+m,ww=w-2*m,hh=h-2*m,b=band?Math.min(Math.min(ww,hh)*.022,band*.5):Math.min(ww,hh)*.022,step=b*1.25,blue='#45689e';
  const strip=(len,fn)=>{const n=Math.min(400,Math.ceil(len/step)+1);for(let i=0;i<n;i++){c.fillStyle=i%2?blue:color;fn(i*step)}};
  strip(ww,t=>{path(c,[[x+t,y],[x+t+b*.8,y],[x+t+b*.2,y+b],[x+t-b*.6,y+b]]);c.fill();path(c,[[x+t,y+hh],[x+t+b*.8,y+hh],[x+t+b*.2,y+hh-b],[x+t-b*.6,y+hh-b]]);c.fill()});
  strip(hh,t=>{path(c,[[x,y+t],[x,y+t+b*.8],[x+b,y+t+b*.2],[x+b,y+t-b*.6]]);c.fill();path(c,[[x+ww,y+t],[x+ww,y+t+b*.8],[x+ww-b,y+t+b*.2],[x+ww-b,y+t-b*.6]]);c.fill()})}
 else if(id==='frame-lace'){const m=inset(.02),x=-w/2+m,y=-h/2+m,ww=w-2*m,hh=h-2*m,s=band?Math.min(Math.min(ww,hh)/16,band*.75):Math.min(ww,hh)/16,lw=Math.max(.1,Math.min(.35,s*.06)),body=mix(color,'#ffffff',.72);c.lineWidth=lw;
  for(const [ax,ay,bx,by,nx,ny] of [[x,y,x+ww,y,0,-1],[x+ww,y+hh,x,y+hh,0,1],[x,y+hh,x,y,-1,0],[x+ww,y,x+ww,y+hh,1,0]]){const len=Math.hypot(bx-ax,by-ay),n=Math.max(2,Math.min(160,Math.round(len/s))),dx=(bx-ax)/n,dy=(by-ay)/n,r=Math.hypot(dx,dy)/2,rot=Math.atan2(ny,nx)-Math.PI/2;
   for(let i=0;i<n;i++){const cx=ax+dx*(i+.5)-nx*r*.2,cy=ay+dy*(i+.5)-ny*r*.2;c.fillStyle=body;c.strokeStyle=color;c.beginPath();c.arc(cx,cy,r,rot,rot+Math.PI);c.closePath();c.fill();c.stroke();c.fillStyle='#ffffff';c.beginPath();c.arc(cx+nx*r*.45,cy+ny*r*.45,r*.22,0,Math.PI*2);c.fill();c.stroke();c.fillStyle=color;circle(c,cx-nx*r*.55,cy-ny*r*.55,lw*1.4)}}
  c.strokeStyle=color;c.lineWidth=lw;c.strokeRect(x+s*.45,y+s*.45,ww-s*.9,hh-s*.9)}
 else if(id==='frame-ribbon'){const m=inset(.03),x=-w/2+m,y=-h/2+m,ww=w-2*m,hh=h-2*m,s=band?Math.min(Math.min(ww,hh),band*7):Math.min(ww,hh),lw=Math.max(.16,Math.min(.6,s*.004));c.strokeStyle=color;c.lineWidth=lw;c.strokeRect(x,y,ww,hh);c.strokeRect(x+s*.015,y+s*.015,ww-s*.03,hh-s*.03);const by=y+s*.015;c.fillStyle=light;ellipse(c,-s*.06,by,s*.06,s*.032,-.25);ellipse(c,s*.06,by,s*.06,s*.032,.25);c.fillStyle=color;path(c,[[-s*.01,by],[-s*.05,by+s*.1],[-s*.025,by+s*.09],[-s*.015,by+s*.105]]);c.fill();path(c,[[s*.01,by],[s*.05,by+s*.1],[s*.025,by+s*.09],[s*.015,by+s*.105]]);c.fill();circle(c,0,by,s*.018)}
}
function illustration(c,id,w,h,color){
 const S=Math.min(w,h),light=mix(color,'#ffffff',.4),dark=mix(color,'#1d1d1d',.25),r=rng(id.length*977+7);
 if(id==='ill-wreath'){const R=S*.34,cy=-h*.04,n=36;c.strokeStyle=dark;c.lineWidth=Math.max(.2,S*.004);c.beginPath();c.arc(0,cy,R,0,Math.PI*2);c.stroke();for(let i=0;i<n;i++){const a=i*2*Math.PI/n,sg=i%2?1:-1;leafAt(c,(R+sg*S*.02)*Math.cos(a),cy+(R+sg*S*.02)*Math.sin(a),S*.07,S*.018,a+Math.PI/2+sg*.5,i%3?color:dark)}const pink=mix(color,'#d98fa5',.7);for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;bloom(c,R*Math.cos(a),cy+R*Math.sin(a),S*.03,i%2?pink:light,'#f6df9c',i)}}
 else if(id==='ill-garden'){const base=h/2;c.fillStyle=light;ellipse(c,-w*.25,base,w*.45,h*.09);ellipse(c,w*.3,base,w*.4,h*.07);c.strokeStyle=color;c.lineWidth=Math.max(.2,S*.004);for(let i=0;i<46;i++){const x=-w/2+r()*w,t=h*(.05+r()*.13),lean=(r()-.5)*S*.04;line(c,x,base,x+lean,base-t);if(i%3===0){const col=[mix(color,'#d98fa5',.75),mix(color,'#e6c46a',.75),mix(color,'#9fb5d6',.7),'#fffaf0'][i%4];bloom(c,x+lean,base-t,S*.018+r()*S*.012,col,'#f6df9c',i)}else leafAt(c,x+lean*.5,base-t*.55,S*.03,S*.007,-1.2+r()*.6,color)}}
 else if(id==='ill-mountain'){const base=h/2;c.fillStyle=mix(color,'#f2c9a0',.55);circle(c,w*.18,base-h*.3,S*.07);c.fillStyle=light;path(c,[[-w/2,base],[-w/2,base-h*.18],[-w*.25,base-h*.3],[-w*.02,base-h*.2],[w*.22,base-h*.33],[w/2,base-h*.2],[w/2,base]]);c.fill();c.fillStyle=color;path(c,[[-w/2,base],[-w/2,base-h*.1],[-w*.3,base-h*.2],[-w*.1,base-h*.12],[w*.12,base-h*.22],[w*.35,base-h*.11],[w/2,base-h*.15],[w/2,base]]);c.fill();c.fillStyle=dark;path(c,[[-w/2,base],[-w/2,base-h*.05],[-w*.15,base-h*.08],[w*.2,base-h*.045],[w/2,base-h*.07],[w/2,base]]);c.fill();c.strokeStyle=dark;c.lineWidth=Math.max(.15,S*.003);for(let i=0;i<3;i++){const x=-w*.05+i*S*.05,y=-h*.3+i*S*.03;path(c,[[x-S*.015,y],[x,y+S*.008],[x+S*.015,y]],false);c.stroke()}}
 else if(id==='ill-watercolor'){const a0=c.globalAlpha;const cols=[color,light,mix(color,'#d98fa5',.5),mix(color,'#9fc4c9',.5)];for(let i=0;i<14;i++){const top=i<7,x=(top?-w/2:w/2)+(top?1:-1)*r()*w*.35,y=(top?-h/2:h/2)+(top?1:-1)*r()*h*.25;c.globalAlpha=a0*(.25+r()*.25);c.fillStyle=cols[i%4];ellipse(c,x,y,S*(.08+r()*.12),S*(.06+r()*.1),r()*Math.PI)}c.globalAlpha=a0}
 else if(id==='ill-leaves'){for(let i=0;i<38;i++){const edge=i%2,x=(r()-.5)*w,y=edge?(-h/2+r()*h*.28):(h/2-r()*h*.28);leafAt(c,x,y,S*(.04+r()*.04),S*(.01+r()*.008),r()*Math.PI*2,[color,dark,light][i%3],i%2?light:null)}}
 else if(id==='ill-stars'){c.fillStyle=color;for(let i=0;i<54;i++){const x=(r()-.5)*w*.96,y=(r()-.5)*h*.96;if(i%4===0)starAt(c,x,y,S*(.01+r()*.012));else circle(c,x,y,S*(.002+r()*.004))}c.fillStyle=light;crescent(c,w*.3,-h*.36,S*.07)}
 else if(id==='ill-confetti'){const cols=[color,'#e28a9b','#7fb0c8','#9cbf86',light];for(let i=0;i<76;i++){const x=(r()-.5)*w*.96,y=-h/2+Math.pow(r(),1.6)*h*.95,s=S*(.006+r()*.008);c.fillStyle=cols[i%5];if(i%3)circle(c,x,y,s*.7);else{c.save();c.translate(x,y);c.rotate(r()*Math.PI);c.fillRect(-s*1.6,-s*.5,s*3.2,s);c.restore()}}}
}
function guide(c,id,w,h,color){
 const v=id==='fold-v',len=v?h:w,dash=Math.max(.8,len/120),gap=dash*.8,lw=Math.max(.12,Math.min(.3,Math.min(w,h)*.15));c.strokeStyle=color;c.lineWidth=lw;
 const n=Math.min(600,Math.floor(len/(dash+gap)));for(let i=0;i<=n;i++){const a=-len/2+i*(dash+gap),b=Math.min(len/2,a+dash);if(b<=a)continue;v?line(c,0,a,0,b):line(c,a,0,b,0)}
}
/* ---- NB-PHASE02-PREMIUM-AESTHETICS-01: seals and digital finishes (simulations, not real foil/embossing) ---- */
const finishes=Object.freeze([['flat','기본 인쇄'],['gold','금박 효과'],['silver','은박 효과'],['rose','로즈골드 효과'],['pearl','진주광 효과'],['glitter','반짝이 효과'],['emboss','양각 효과'],['deboss','음각 효과']].map(Object.freeze));
const finishIds=new Set(finishes.map(f=>f[0]));
const sealStyles=Object.freeze({'seal-wax':'wax','seal-monogram':'monogram','seal-stamp-round':'stamp-round','seal-stamp-square':'stamp-square'});
const sealChars=t=>[...String(t||'').trim()];
const validSeal=s=>!!(s&&typeof s.text==='string'&&sealChars(s.text).length>=1&&sealChars(s.text).length<=4&&!/[<>\n\r\t]/.test(s.text));
const SEAL_FONT='"Gowun Batang", "Batang", Georgia, serif';
function sealText(c,chars,cx,cy,box,color,stamp){
 c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';const n=chars.length;
 const put=(ch,x,y,size,sy=1)=>{c.save();c.translate(x,y);c.scale(1,sy);c.font=`700 ${size}px ${SEAL_FONT}`;c.fillText(ch,0,size*.04);c.restore()};
 if(!stamp){const size=n===1?box*.62:n===2?box*.42:box*.3;c.font=`700 ${size}px ${SEAL_FONT}`;c.fillText(chars.join(''),cx,cy+size*.04);return}
 if(n===1)put(chars[0],cx,cy,box*.7);
 else if(n===2){put(chars[0],cx,cy-box*.22,box*.42);put(chars[1],cx,cy+box*.22,box*.42)}
 else if(n===3){put(chars[0],cx+box*.22,cy,box*.4,1.9);put(chars[1],cx-box*.22,cy-box*.22,box*.4);put(chars[2],cx-box*.22,cy+box*.22,box*.4)}
 else{put(chars[0],cx+box*.22,cy-box*.22,box*.4);put(chars[1],cx+box*.22,cy+box*.22,box*.4);put(chars[2],cx-box*.22,cy-box*.22,box*.4);put(chars[3],cx-box*.22,cy+box*.22,box*.4)}
}
function seal(c,id,d,hw,hh){
 const color=d.color,chars=sealChars(d.seal?.text||'J'),style=sealStyles[id],light=mix(color,'#ffffff',.35),dark=mix(color,'#1d1d1d',.3);
 if(style==='wax'){const r=rng(chars.join('').length*131+chars.join('').charCodeAt(0)),pts=[];const lobes=[0,1,2,3].map(j=>[j*18+r()*8,3.5+r()*4.5]);for(let i=0;i<72;i++){const a=i*2*Math.PI/72;let rad=40.5+Math.sin(i*.9+r())*1.1;for(const [c0,amp] of lobes){const dd=Math.min(Math.abs(i-c0),72-Math.abs(i-c0));rad+=amp*Math.exp(-dd*dd/10)}pts.push([rad*Math.cos(a),rad*Math.sin(a)])}
  c.fillStyle=dark;c.save();c.translate(1.2,1.6);path(c,pts);c.fill();c.restore();c.fillStyle=color;path(c,pts);c.fill();
  c.fillStyle=mix(color,'#ffffff',.18);circle(c,-1.2,-1.2,33.5);c.fillStyle=mix(color,'#000000',.22);circle(c,1,1,32);c.fillStyle=mix(color,'#000000',.08);circle(c,0,0,30.5);
  c.fillStyle=mix(color,'#000000',.28);circle(c,.8,.8,27.5);c.fillStyle=mix(color,'#000000',.1);circle(c,-.3,-.3,26.5);
  c.fillStyle=mix(color,'#ffffff',.3);for(let i=0;i<28;i++){const a=i*Math.PI/14;circle(c,29.2*Math.cos(a),29.2*Math.sin(a),.75)}
  sealText(c,chars,1,1.2,56,mix(color,'#000000',.45));sealText(c,chars,-.5,-.5,56,mix(color,'#ffffff',.38));sealText(c,chars,0,0,56,mix(color,'#000000',.05));
  const ga=c.globalAlpha;c.globalAlpha=ga*.35;c.fillStyle='#ffffff';c.beginPath();c.ellipse(-17,-22,13,4.5,-.55,0,Math.PI*2);c.fill();c.globalAlpha=ga*.18;c.beginPath();c.ellipse(20,18,7,2.5,-.55,0,Math.PI*2);c.fill();c.globalAlpha=ga}
 else if(style==='monogram'){c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2.2;for(const sg of [-1,1]){c.beginPath();c.moveTo(sg*10,hh*.78);c.bezierCurveTo(sg*hw*.95,hh*.6,sg*hw*.95,-hh*.55,sg*hw*.35,-hh*.85);c.stroke();for(let i=0;i<7;i++){const t=i/6,a=Math.PI*(.62+t*.85),x=sg*Math.cos(a)*hw*.72*-1,y=Math.sin(a)*hh*.78*-1;leafAt(c,x,y,13,4,sg*(a-Math.PI/2),color)}}
  sealText(c,chars,0,2,62,color);c.lineWidth=1.2;line(c,-18,hh*.62,18,hh*.62);circle(c,0,hh*.62,1.8)}
 else{const round=style==='stamp-round';c.strokeStyle=color;c.lineWidth=5;if(round){c.beginPath();c.arc(0,0,44,0,Math.PI*2);c.stroke();c.lineWidth=1.4;c.beginPath();c.arc(0,0,38,0,Math.PI*2);c.stroke()}else{c.strokeRect(-43,-43,86,86);c.lineWidth=1.4;c.strokeRect(-37,-37,74,74)}
  sealText(c,chars,0,0,round?62:70,color,true)}
}
const metal={gold:['#6e4f12','#b58a2e','#e8cf86','#fff1c9','#c79b3b','#8a6519','#d9b45e'],silver:['#5d6268','#a7adb4','#e9ecef','#ffffff','#b9bec4','#757a80','#d5d9de'],rose:['#8a4c43','#c4857a','#f0c4b8','#fde6de','#d39a8c','#9c5d52','#e2ab9e']};
function defaultMake(w,h){const doc=root.document;if(doc&&typeof doc.createElement==='function'){const c=doc.createElement('canvas');c.width=w;c.height=h;return c}if(typeof root.OffscreenCanvas==='function')return new root.OffscreenCanvas(w,h);return null}
function tinted(mk,mask,W,H,fill,op='source-in'){const t=mk(W,H),x=t.getContext('2d');x.drawImage(mask,0,0);x.globalCompositeOperation=op;x.fillStyle=fill;x.fillRect(0,0,W,H);return t}
function blurred(mk,src,W,H,px){const t=mk(W,H),x=t.getContext('2d');if(px>0&&'filter' in x)x.filter='blur('+px.toFixed(2)+'px)';x.drawImage(src,0,0);return t}
function paintLayered(c,d,x,y,w,h,opts,make){
 /* every temporary layer is released right after compositing so long PDF exports do not accumulate canvas memory */
 const made=[],mk=(a,b)=>{const t=make(a,b);if(t)made.push(t);return t};
 try{return paintLayeredInner(c,d,x,y,w,h,opts,mk)}finally{for(const t of made){try{t.width=0;t.height=0}catch{}}}
}
function paintLayeredInner(c,d,x,y,w,h,opts,mk){
 const t=typeof c.getTransform==='function'?c.getTransform():null,base=t?Math.max(Math.hypot(t.a,t.b),Math.hypot(t.c,t.d)):(opts.scale||8);
 const s=Math.max(1,Math.min(base,3072/Math.max(w,h))),W=Math.max(1,Math.ceil(w*s)),H=Math.max(1,Math.ceil(h*s)),mask=mk(W,H);if(!mask)return false;const m=mask.getContext('2d');if(!m)return false;
 m.setTransform(W/w,0,0,H/h,0,0);draw(m,{...d,opacity:1},0,0,w,h,{band:opts.band});
 const item=get(d.id),finish=d.finish||'flat',k=d.strength??.7,paper=hex(opts.paper)?opts.paper:'#ffffff';
 if(item.category==='seal'&&sealStyles[d.id].startsWith('stamp')){const r=rng(97+sealChars(d.seal.text).length);m.setTransform(W/w,0,0,H/h,0,0);m.globalCompositeOperation='destination-out';m.fillStyle='#000';for(let i=0;i<160;i++){const px=r()*w,py=r()*h;circle(m,px,py,Math.min(w,h)*(.004+r()*.01))}m.globalCompositeOperation='source-over'}
 /* metallic foil: smooth multi-stop sheen, two soft reflections, original detail kept with soft-light, fine grain */
 const foil=cols=>{const t2=mk(W,H),x2=t2.getContext('2d');x2.drawImage(mask,0,0);x2.globalCompositeOperation='source-in';const gr=x2.createLinearGradient(0,0,W*.85,H);cols.forEach((col,i)=>gr.addColorStop(i/(cols.length-1),col));x2.fillStyle=gr;x2.fillRect(0,0,W,H);
  x2.globalCompositeOperation='source-atop';const hl=x2.createLinearGradient(W,0,0,H);for(const [o,a] of [[0,0],[.3,0],[.4,.18+.3*k],[.5,0],[.68,0],[.74,.1+.2*k],[.8,0],[1,0]])hl.addColorStop(o,'rgba(255,255,255,'+a.toFixed(3)+')');x2.fillStyle=hl;x2.fillRect(0,0,W,H);
  x2.globalCompositeOperation='soft-light';x2.globalAlpha=.5;x2.drawImage(mask,0,0);x2.globalAlpha=1;
  x2.globalCompositeOperation='source-atop';const r=rng(29),g=Math.max(1,Math.round(Math.min(W,H)/260));for(let i=0;i<Math.min(2500,Math.round(W*H/500));i++){x2.fillStyle=i%2?'rgba(255,255,255,.10)':'rgba(60,40,10,.08)';x2.fillRect(r()*W,r()*H,g,g)}return t2};
 c.save();try{c.globalAlpha=(Number.isFinite(c.globalAlpha)?c.globalAlpha:1)*d.opacity;if(opts.blend&&item.category==='highlight')c.globalCompositeOperation='multiply';
  let out=mask;const lift=Math.max(.08,Math.min(w,h)*.004);
  if(['gold','silver','rose','pearl'].includes(finish)){const cols=finish==='pearl'?[mix(d.color,'#ffffff',.2),mix('#f2c9dd',d.color,.4),mix(d.color,'#ffffff',.6),'#fbf7fb',mix('#c9ece2',d.color,.4),mix(d.color,'#ffffff',.35),mix('#e4dcf7',d.color,.35)]:metal[finish];
   c.drawImage(blurred(mk,tinted(mk,mask,W,H,'rgba(60,40,10,'+(.18+.12*k).toFixed(3)+')'),W,H,lift*s*1.2),x+lift,y+lift,w,h);out=foil(cols)}
  else if(finish==='glitter'){const t2=mk(W,H),x2=t2.getContext('2d');x2.drawImage(mask,0,0);x2.globalCompositeOperation='source-atop';const r=rng(13),base=Math.max(1,Math.min(W,H)*.0035);
   for(let i=0;i<Math.min(2400,Math.round(W*H/450));i++){x2.fillStyle=i%4?'rgba(255,255,255,'+(.25+.45*k*r()).toFixed(3)+')':'rgba(255,232,160,'+(.5+.4*r()).toFixed(3)+')';x2.beginPath();x2.arc(r()*W,r()*H,base*(.4+r()*1.1),0,Math.PI*2);x2.fill()}
   for(let i=0;i<Math.min(140,Math.round(W*H/9000));i++){const px=r()*W,py=r()*H,sz=base*(2.5+r()*3.5);x2.fillStyle='rgba(255,255,255,'+(.18+.2*k).toFixed(3)+')';x2.beginPath();x2.arc(px,py,sz*.9,0,Math.PI*2);x2.fill();x2.fillStyle='rgba(255,255,255,.95)';x2.fillRect(px-sz*.12,py-sz,sz*.24,sz*2);x2.fillRect(px-sz,py-sz*.12,sz*2,sz*.24)}out=t2}
  else if(finish==='emboss'||finish==='deboss'){const o=Math.max(.18,Math.min(w,h)*.012*(.55+k)),sg=finish==='emboss'?1:-1,soft=o*s*.9;
   c.drawImage(blurred(mk,tinted(mk,mask,W,H,'rgba(70,50,30,'+(.32+.3*k).toFixed(3)+')'),W,H,soft),x+sg*o,y+sg*o,w,h);
   c.drawImage(blurred(mk,tinted(mk,mask,W,H,'rgba(255,255,255,'+Math.min(1,.8+.2*k).toFixed(3)+')'),W,H,soft*.7),x-sg*o,y-sg*o,w,h);
   out=tinted(mk,mask,W,H,mix(finish==='emboss'?mix(paper,'#ffffff',.3):mix(paper,'#5a4630',.07),d.color,.12))}
  c.drawImage(out,x,y,w,h);
 }finally{c.restore()}return true;
}
function paint(c,d,x,y,w,h,opts={}){
 if(!valid(d)||![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return false;
 const layered=(d.finish&&d.finish!=='flat')||get(d.id).category==='seal';
 if(layered){const mk=opts.makeCanvas===undefined?defaultMake:opts.makeCanvas;if(mk){try{if(paintLayered(c,d,x,y,w,h,opts,mk))return true}catch(e){/* fall back to the plain painter */}}}
 return draw(c,d,x,y,w,h,opts);
}
function draw(c,d,x,y,w,h,{blend=false,band=null}={}){
 const item=get(d.id),a=d.angle*Math.PI/180,cos=Math.abs(Math.cos(a)),sin=Math.abs(Math.sin(a));
 const factor=Math.min(w/(w*cos+h*sin),h/(w*sin+h*cos));
 c.save();try{c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x+w/2,y+h/2);c.rotate(a);c.scale(factor,factor);c.globalAlpha=(Number.isFinite(c.globalAlpha)?c.globalAlpha:1)*d.opacity;
 if(blend&&item.category==='highlight')c.globalCompositeOperation='multiply';
 if(item.category==='sticker'){const s=Math.min(w,h)/100;c.scale(s,s);if(item.tab==='sticker')sticker(c,d.id,d.color);else art(c,d.id,d.color,w/s/2,h/s/2)}
 else if(item.category==='tape')tape(c,d.id,w,h,d.color);
 else if(item.category==='highlight')highlight(c,d.id,w,h,d.color);
 else if(item.category==='divider')divider(c,d.id,w,h,d.color);
 else if(item.category==='illustration')illustration(c,d.id,w,h,d.color);
 else if(item.category==='guide')guide(c,d.id,w,h,d.color);
 else if(item.category==='seal'){const s=Math.min(w,h)/100;c.scale(s,s);seal(c,d.id,d,w/s/2,h/s/2)}
 else if(item.tab==='frame')frame(c,d.id,w,h,d.color,band);
 else frameArt(c,d.id,w,h,d.color,band);
 }finally{c.restore()}return true;
}
function drawCanvas(canvas,d,w,h,opts={}){if(w<=0||h<=0)return false;const density=Math.min(opts.maxDensity||12,2048/Math.max(w,h));canvas.width=Math.max(1,Math.ceil(w*density));canvas.height=Math.max(1,Math.ceil(h*density));const ctx=canvas.getContext('2d');if(!ctx)return false;ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);return paint(ctx,d,0,0,w,h,opts)}
/* Page-coordinate box for margin/page scoped full-page decorations; null = use the block's content geometry. */
function scopeBox(d,W,H,m){if(!d||!d.scope||d.scope==='content'||!fullPage(get(d.id)||{}))return null;const band=Math.max(1.5,Math.min(m.l,m.r,m.t,m.b));return d.scope==='page'?{x:0,y:0,w:W,h:H,band:null}:{x:0,y:0,w:W,h:H,band}}
/* Overlap check for the print preflight: decorations covering the page title band or text (highlights, background and margin-scoped items excluded). */
function overlap(page,q){
 if(!isDecoration(q))return null;const item=get(q.decoration.id);if(['highlight','illustration','guide'].includes(item.category)||(q.decoration.scope&&q.decoration.scope!=='content'))return null;
 if(item.category!=='frame'&&String(page.title||'').trim()&&q.y<10)return 'title';
 if(item.category==='frame')return null;
 const hit=b=>b!==q&&!b.decoration&&String(b.text||'').trim()&&q.x<b.x+b.w&&b.x<q.x+q.w&&q.y<b.y+b.h&&b.y<q.y+q.h;return (page.blocks||[]).some(hit)?'text':null;
}
const api={scopeBox,overlap,catalog,groups,tabs,finishes,sealChars,validSeal,get,defaultOpacity,fullPage,mix,valid,validBlock,isDecoration,create,change,paint,drawCanvas};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBDecoration=api;
})(typeof globalThis!=='undefined'?globalThis:this);
