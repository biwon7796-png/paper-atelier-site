/* PAPER-MERGE-WIRED */
/* PA-ART-OBJECT-LAYER-STUDIO-INTEGRATION-01: choosing, placing and layering what is drawn or put on a page.
   Part of the pen tools (pen-mode.js calls NBArtTools with its helpers); the data and the drawing are NBInk's. Nothing here
   rewrites strokes or picture files: only m, c, o, k of an object and the list of layers change.
   The way of working (handles, a bar for the chosen object, a panel of layers) follows the Gemini prototype
   "Art Object & Layer Studio"; its engine, storage and text objects are not used.
   Pictures and kept drawings live in NBAssetStore, so backup, restore and the design library know them already. */
(function(){
'use strict';
if(typeof document==='undefined')return;
window.NBArtTools=function(X){
const {I,mk,btn,group,on,canvas,geo,sheet,show,keep,box:boxNow}=X,S=()=>window.NBAssetStore,NS='http://www.w3.org/2000/svg',svg=(t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);return e};
let layerPicked=new Set(),layerAnchor=null,layerFocus=false,collapsed=new Set(),panelCollapsed=false,opacityEdit=null,lastLayerClick=null,suppressHoldClickUntil=0;
let picked=[],shape='lasso',ratio=true,crop=null,drag=null,tapAt=null;const act=new Map();
const round=(v,n=1)=>Math.round(v*10**n)/10**n,uid=()=>'l'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),deg=r=>r*180/Math.PI;
/* ---------- the layer in hand ---------- */
const ink=()=>page().ink||null,layers=()=>I.layersOf(ink()),cur=()=>{const L=layers(),id=act.get(page().id);return L.find(l=>l.i===id)||L.at(-1)};
const why=l=>{l=I.layerState(ink(),l);return l.f?'레이어 그룹 안의 레이어를 선택하세요.':l.h?'숨긴 레이어입니다. 「레이어」에서 보이게 한 뒤 그리세요.':l.k?'잠근 레이어입니다. 「레이어」에서 잠금을 푸세요.':''};
function blocked(){const t=why(cur());if(t)toast(t);return !!t}
const set=(items,p=page())=>keep(p,I.change(p.ink||null,cur().i,()=>({s:items}),boxNow()));
const setLayers=(L,id)=>{if(id)act.set(page().id,id);picked=picked.filter(q=>L.some(l=>l.s.includes(q)));keep(page(),I.keepPaper(ink(),I.compose(ink()?ink().box:boxNow(),L)))};
/* ---------- measures: P takes the ink's own measure to millimetres of the writing area ---------- */
const P=()=>{const g=geo(),[x,y]=ink()?I.scale(ink(),g):[1,1];return [x,0,0,y,0,0]};
function point(ev){const r=$('paper').getBoundingClientRect(),g=geo();return [(ev.clientX-r.left)/r.width*g.w-g.l,(ev.clientY-r.top)/r.height*g.h-g.t]}
const fromBox=b=>[b[2]-b[0],0,0,b[3]-b[1],b[0],b[1]];
/* unit square -> the frame of what is chosen: turned with one object, upright around several */
function frameOf(list){const p=P();if(list.length===1&&I.isObj(list[0]))return I.mul(p,I.mul(list[0].m||I.ONE,fromBox(I.frame(list[0]))));const b=I.bounds(list);return I.mul(p,fromBox(b))}
const lens=F=>[Math.hypot(F[0],F[1]),Math.hypot(F[2],F[3])],angle=F=>I.det(F)<0?deg(Math.atan2(-F[1],-F[0])):deg(Math.atan2(F[1],F[0])),centre=F=>I.put(F,[.5,.5]);
const about=(c,m)=>I.mul([1,0,0,1,c[0],c[1]],I.mul(m,[1,0,0,1,-c[0],-c[1]])),turn=a=>{const r=a*Math.PI/180,c=Math.cos(r),s=Math.sin(r);return [c,s,-s,c,0,0]};
const locked=()=>!!why(cur())||picked.some(q=>q.k);
/* T: a change in millimetres of the writing area; strokes become an object first */
function apply(T){if(!picked.length||locked())return;const p=P(),t=I.mul(I.inv(p),I.mul(T,p)),a=I.lift(cur().s,picked),map=new Map(a.chosen.map(q=>[q,I.moved(q,t)]));picked=a.chosen.map(q=>map.get(q));set(I.swap(a.items,map));refresh()}
function patch(f){if(why(cur()))return;const map=new Map(picked.map(q=>[q,f(q)]));picked=picked.map(q=>map.get(q));set(I.swap(cur().s,map));refresh()}
function hasClosed(q){return q.t==='g'?q.s.some(hasClosed):q.t!=='i'&&!!q.cl}
function hasStroke(q){return q.t==='g'?q.s.some(hasStroke):q.t!=='i'}
function allStrokes(list,out=[]){for(const q of list){if(q.t==='g')allStrokes(q.s,out);else if(q.t!=='i')out.push(q)}return out}
function mapStrokeItem(q,fn){if(q.k||q.t==='i')return q;if(q.t==='g')return {...q,s:q.s.map(x=>mapStrokeItem(x,fn))};return fn(q)}
function canCloseStroke(s){return !s.cl&&I.decode(s).length>=3}
function fillAt(ev){const q=I.put(I.inv(P()),point(ev)),r=1.5/Math.min(1.5,Math.max(.6,scale));let hit=null,hitLayer=null;
 for(const l of [...layers()].reverse()){if(l.f||I.layerState(ink(),l).h)continue;const x=I.topAt(l.s,q,r,true);if(x){hit=x;hitLayer=l;break}}
 if(!hit)return;
 if(I.layerState(ink(),hitLayer).k||hit.k){toast('잠긴 레이어 또는 객체는 변경할 수 없습니다.');return}
 if(!hasStroke(hit)){toast('이미지에는 채우기를 적용할 수 없습니다.');return}
 if(!hasClosed(hit)){toast('열린 패스는 채울 수 없습니다. 선택 도구에서 「패스 닫기」를 먼저 실행하세요.');return}
 const fs=X.fillState(),next=mapStrokeItem(hit,s=>{if(!s.cl)return s;const r={...s};if(fs.none){delete r.fc;delete r.fo;delete r.fr;if(r.sn)delete r.sn}else{r.fc=fs.color.toLowerCase();if(fs.opacity<1)r.fo=round(fs.opacity,3);else delete r.fo;if(fs.rule==='evenodd')r.fr='evenodd';else delete r.fr}return r});
 if(!fs.none)X.addRecentColor(fs.color);
 act.set(page().id,hitLayer.i);
 keep(page(),I.change(ink(),hitLayer.i,l=>({s:l.s.map(x=>x===hit?next:x)}),boxNow()))}
/* ---------- the frame and its handles, in screen pixels over the paper ---------- */
const GRIPS=[[0,0],[1,0],[1,1],[0,1],[.5,0],[1,.5],[.5,1],[0,.5]];
/* mm of the writing area -> px in the paper holder */
const px=q=>{const g=geo(),k=scale*96/25.4;return [(q[0]+g.l)*k,(q[1]+g.t)*k]};
function frameNow(){if(crop&&picked.length===1){const q=picked[0];return I.mul(P(),I.mul(q.m||I.ONE,fromBox(crop.c)))}return frameOf(picked)}
function spots(F){const at=GRIPS.map(u=>px(I.put(F,u))),[W,H]=lens(F),k=scale*96/25.4,list=GRIPS.map((u,i)=>({u,at:at[i]})).filter((h,i)=>i<4||(i%2?H:W)*k>70);if(crop)return list;
 /* the handle for turning stands above the frame, or below or in it where there is no room */
 const c=px(centre(F)),t=at[4],d=Math.hypot(t[0]-c[0],t[1]-c[1])||1,u=[(t[0]-c[0])/d,(t[1]-c[1])/d],room=[$('paperHolder').clientWidth,$('paperHolder').clientHeight],fits=p=>p[0]>4&&p[1]>4&&p[0]<room[0]-4&&p[1]<room[1]-4,out=[t[0]+u[0]*30,t[1]+u[1]*30],low=[2*c[0]-out[0],2*c[1]-out[1]];
 list.push({turn:true,from:fits(out)||!fits(low)?t:at[6],at:fits(out)?out:fits(low)?low:[t[0]-u[0]*30,t[1]-u[1]*30]});return list}
function drawBox(F){document.querySelector('.pen-box')?.remove();if(!picked.length||!$('paperHolder'))return;F=F||frameNow();const o=svg('svg',{class:'pen-box'+(locked()?' locked':''),'aria-hidden':'true'}),poly=G=>GRIPS.slice(0,4).map(u=>px(I.put(G,u)).map(v=>round(v)).join()).join(' ');
 if(crop){const q=picked[0];o.append(svg('polygon',{points:poly(I.mul(P(),I.mul(q.m||I.ONE,fromBox(I.full(q))))),class:'whole'}))}
 o.append(svg('polygon',{points:poly(F),class:'pen-picked'}));
 if(!locked())for(const h of spots(F)){if(h.turn)o.append(svg('line',{x1:h.from[0],y1:h.from[1],x2:h.at[0],y2:h.at[1]}));o.append(svg(h.turn?'circle':'rect',h.turn?{cx:h.at[0],cy:h.at[1],r:8,class:'turn'}:{x:h.at[0]-5,y:h.at[1]-5,width:10,height:10,rx:2}))}
 $('paperHolder').append(o)}
function refresh(){const items=why(cur())?[]:cur().s;picked=picked.filter(q=>items.includes(q));if(!picked.length||picked.length>1)crop=null;drawBox();bar()}
/* ---------- pressing the paper with the choosing tool ---------- */
function handleAt(ev,r){if(!picked.length||locked())return null;const F=frameNow(),b=$('paperHolder').getBoundingClientRect(),q=[ev.clientX-b.left,ev.clientY-b.top];let best=null,far=r;for(const h of spots(F)){const d=Math.hypot(h.at[0]-q[0],h.at[1]-q[1]);if(d<=far){far=d;best=h}}
 if(best)return {F,h:best};if(crop)return null;const u=I.put(I.inv(F),point(ev));return u[0]>=0&&u[0]<=1&&u[1]>=0&&u[1]<=1?{F,h:null}:null}
/* what a press begins: a change of what is chosen, or nothing (then a line round something, or a tap) */
function grab(ev){layerFocus=false;const g=handleAt(ev,ev.pointerType==='mouse'?12:20);if(!g)return null;return drag={...g,ev:{x:ev.clientX,y:ev.clientY},from:point(ev),T:null,crop:crop&&{...crop}}}
function begin(d){d.on=true;if(d.crop)return;const a=I.lift(cur().s,picked);d.items=a.items;d.chosen=a.chosen;const now=I.change(ink(),cur().i,()=>({s:a.items}),boxNow());show(now);const all=[...$('paper').querySelectorAll('.paper-ink g,.paper-ink-under g')];d.nodes=a.chosen.map(q=>all.find(n=>n.__s?.length===1&&n.__s[0]===q))}
function moveTo(ev){const d=drag,q=point(ev);if(!d.on){if(Math.hypot(ev.clientX-d.ev.x,ev.clientY-d.ev.y)<4)return;begin(d)}
 if(d.crop){const it=picked[0],m=I.inv(I.mul(P(),it.m||I.ONE)),z=I.put(m,q),f=I.full(it),c=[...d.crop.c],[ux,uy]=d.h.u,min=.04;if(ux!==.5)c[ux*2]=ux?Math.min(f[2],Math.max(c[0]+(f[2]-f[0])*min,z[0])):Math.max(f[0],Math.min(c[2]-(f[2]-f[0])*min,z[0]));if(uy!==.5)c[1+uy*2]=uy?Math.min(f[3],Math.max(c[1]+(f[3]-f[1])*min,z[1])):Math.max(f[1],Math.min(c[3]-(f[3]-f[1])*min,z[1]));crop={c};drawBox();return}
 const F=d.F;let T;
 if(!d.h){const g=geo(),c=centre(F),x=Math.min(g.w-g.l,Math.max(-g.l,c[0]+q[0]-d.from[0])),y=Math.min(g.h-g.t,Math.max(-g.t,c[1]+q[1]-d.from[1]));T=[1,0,0,1,x-c[0],y-c[1]]}
 else if(d.h.turn){const c=centre(F),a=Math.atan2(q[1]-c[1],q[0]-c[0])-Math.atan2(d.from[1]-c[1],d.from[0]-c[0]),was=picked.length===1&&I.isObj(picked[0])?angle(F):0;let to=was+deg(a);const step=ev.shiftKey?15:90,near=Math.round(to/step)*step;if(ev.shiftKey||Math.abs(to-near)<2.5)to=near;T=about(c,turn(to-was))}
 else{const [ux,uy]=d.h.u,A=[ux===.5?.5:1-ux,uy===.5?.5:1-uy],[W,H]=lens(F),free=ux===.5||uy===.5||ratio===ev.shiftKey;let sx=1,sy=1;
  if(free){const u=I.put(I.inv(F),q),s=I.put(I.inv(F),d.from);if(ux!==.5)sx=(u[0]-s[0]+ux-A[0])/(ux-A[0]);if(uy!==.5)sy=(u[1]-s[1]+uy-A[1])/(uy-A[1])}
  else{const a=I.put(F,A),b=I.put(F,d.h.u),v=[b[0]-a[0],b[1]-a[1]];sx=sy=1+((q[0]-d.from[0])*v[0]+(q[1]-d.from[1])*v[1])/(v[0]*v[0]+v[1]*v[1])}
  sx=Math.max(1/Math.max(1,W),sx);sy=Math.max(1/Math.max(1,H),sy);if(!free)sx=sy=Math.max(sx,sy);T=I.mul(F,I.mul(about(A,[sx,0,0,sy,0,0]),I.inv(F)))}
 d.T=T;const p=P(),t=I.mul(I.inv(p),I.mul(T,p));d.chosen.forEach((o,i)=>{const n=d.nodes[i],m=I.mul(t,o.m||I.ONE);n?.setAttribute('transform','matrix('+m.map(v=>v.toFixed(6)).join(' ')+')')});const G=I.mul(T,F);drawBox(G);say(G)}
function end(ok,ev){const d=drag;drag=null;if(!d)return;if(!d.on){if(ok&&!d.h&&ev)tap(ev);return}
 if(d.crop){if(!ok)crop=d.crop;else{const f=I.full(picked[0]),c=crop.c.map(v=>round(v,4));patch(q=>{const {c:_,...r}=q;return c.every((v,i)=>Math.abs(v-f[i])<.01)?r:{...r,c}})}drawBox();return}
 if(!ok||!d.T){show(ink());drawBox();bar();return}
 const p=P(),t=I.mul(I.inv(p),I.mul(d.T,p)),map=new Map(d.chosen.map(q=>[q,I.moved(q,t)]));picked=d.chosen.map(q=>map.get(q));set(I.swap(d.items,map));refresh()}
/* a tap takes the topmost thing under it, in whichever open layer it is, and that layer into the hand */
function tap(ev){layerFocus=false;if(crop){crop=null;refresh();return}const q=I.put(I.inv(P()),point(ev)),r=1.5/Math.min(1.5,Math.max(.6,scale));let got=null;for(const l of [...layers()].reverse()){if(l.f||why(l))continue;const x=I.topAt(l.s,q,r);if(x){got=x;if(!ev.shiftKey||cur().i===l.i){if(cur().i!==l.i)act.set(page().id,l.i);break}got=null}}
 if(ev.shiftKey)picked=got?picked.includes(got)?picked.filter(x=>x!==got):[...picked,got]:picked;else picked=got?[got]:[];refresh();X.options()}
/* a line or a rectangle round things: the layer in hand only */
function ring(poly,add){layerFocus=false;const l=cur();if(l.h||l.k){blocked();return}const got=I.inside(l.s.filter(q=>!q.k),poly);if(!got.length)toast(l.s.length?'둘러싼 그림이나 손글씨가 없습니다.':'이 레이어는 비어 있습니다.');picked=add?[...new Set([...picked,...got])]:got;crop=null;refresh();X.options()}
const all=()=>{const l=cur();if(l.h||l.k){blocked();return}picked=l.s.filter(q=>!q.k);if(!picked.length)toast('이 레이어는 비어 있습니다.');X.choose('select',true);refresh();X.options()};
/* ---------- what can be done with the chosen ---------- */
const drop=()=>{if(locked()){toast('잠긴 그림입니다. 「더보기」에서 잠금을 푼 뒤 지우세요.');return}const gone=new Set(picked);picked=[];crop=null;set(cur().s.filter(q=>!gone.has(q)));refresh();X.options()},none=()=>{picked=[];crop=null;refresh();X.options()};
function copy(){if(locked()||!picked.length)return;const a=I.lift(cur().s,picked),k=P(),d=[1,0,0,1,4/k[0],4/k[3]],two=a.chosen.map(q=>I.moved(q,d)),i=a.items.findLastIndex(q=>a.chosen.includes(q)),s=picked.every(I.isObj)?a.items:cur().s,at=picked.every(I.isObj)?i:s.findLastIndex(q=>picked.includes(q));picked=two;set([...s.slice(0,at+1),...two,...s.slice(at+1)]);refresh();X.options()}
function pile(where){const s=cur().s,P1=new Set(picked),rest=s.filter(q=>!P1.has(q)),mine=s.filter(q=>P1.has(q)),first=s.findIndex(q=>P1.has(q)),last=s.findLastIndex(q=>P1.has(q));let i;if(where==='top')i=rest.length;else if(where==='low')i=0;else if(where==='up')i=s.slice(0,last+1).filter(q=>!P1.has(q)).length+1;else i=s.slice(0,first).length-1;i=Math.max(0,Math.min(rest.length,i));set([...rest.slice(0,i),...mine,...rest.slice(i)]);refresh()}
function together(){if(locked()||picked.length<2)return;const a=I.group(cur().s,picked);if(I.deep(a.chosen[0])>I.DEEP-4){toast('그룹이 너무 여러 겹입니다. 안쪽 그룹을 먼저 푸세요.');return}picked=a.chosen;set(a.items);refresh()}
function apart(){if(locked())return;const map=new Map(picked.filter(I.canOpen).map(q=>[q,I.openGroup(q)]));picked=picked.flatMap(q=>map.get(q)||[q]);set(cur().s.flatMap(q=>map.get(q)||[q]));refresh();X.options()}
function send(d){const L=layers(),i=L.indexOf(cur()),to=L[i+d],t=to&&why(to);if(!to||t){toast(t||'그쪽에는 레이어가 없습니다.');return}const mine=cur().s.filter(q=>picked.includes(q));setLayersKeep(L.map(l=>l===to?{...l,s:[...l.s,...mine]}:l===L[i]?{...l,s:l.s.filter(q=>!mine.includes(q))}:l),to.i);toast('「'+to.n+'」 레이어로 옮겼습니다.')}
const setLayersKeep=(L,id)=>{setLayers(L,id);refresh();X.options()};
const flip=(x,y)=>{const F=frameOf(picked),f=x?[-1,0,0,1,0,0]:[1,0,0,-1,0,0];apply(I.mul(F,I.mul(about([.5,.5],f),I.inv(F))))};
/* ---------- the bar of the chosen ---------- */
const strip=mk('div','art-bar'),dim=mk('span','art-dim'),B={};strip.hidden=true;strip.setAttribute('role','toolbar');strip.setAttribute('aria-label','고른 그림 편집');strip.append(dim);
for(const [k,label,fn] of [['style','채우기·선'],['size','크기'],['turn','회전'],['flip','반전'],['fade','투명도'],['copy','복제',()=>{X.shut();copy()}],['more','더보기'],['whole','원래 크기로',()=>{const q=picked[0];patch(({c:_,...r})=>r);crop={c:I.full(q)};refresh()}],['done','자르기 끝',()=>{crop=null;refresh()}]]){const b=btn('',label,fn||(()=>X.open('art-'+k,b)));b.dataset.art=k;B[k]=b;strip.append(b)}document.body.append(strip);
function say(F){if(crop){dim.textContent='자르기';return}const [w,h]=lens(F),one=picked.length===1&&I.isObj(picked[0]),closedTag=picked.some(hasClosed)?'닫힌 패스 · ':'';dim.textContent=closedTag+(picked.length>1?picked.length+'개 · ':'')+round(w)+' × '+round(h)+' mm'+(one&&Math.abs(angle(F))>=.05?' · '+round(angle(F))+'°':'')}
function bar(){const v=!!picked.length&&X.selecting();strip.hidden=!v;if(!v)return;const l=locked();for(const k in B)B[k].hidden=crop?!['whole','done'].includes(k):['whole','done'].includes(k)||l&&k!=='more'||k==='style'&&!picked.some(hasStroke);say(frameNow());if(l)dim.textContent='잠긴 그림'}
/* ---------- menus ---------- */
const row=(label,...n)=>{const r=mk('label','art-row');r.append(mk('span','',label),...n);return r};
function number(label,v,done,unit){const i=el('input');Object.assign(i,{type:'number',step:'any',value:round(v)});i.setAttribute('aria-label',label);i.onchange=()=>{const n=parseFloat(i.value);if(Number.isFinite(n))done(n)};return row(label,i,mk('span','',unit))}
function slider(label,v,done){const i=el('input'),t=mk('span','',v+'%');Object.assign(i,{type:'range',min:0,max:100,step:5,value:v});i.setAttribute('aria-label',label);i.oninput=()=>{t.textContent=i.value+'%'};i.onchange=()=>done(+i.value/100);return row(label,i,t)}
const TITLES={'art-style':'채우기·선','art-size':'크기','art-turn':'회전','art-flip':'반전','art-fade':'투명도','art-more':'더보기','art-pick':'선택','art-insert':'삽입','art-layers':'레이어','art-output':'작품 저장·출력'};
function fill(kind,b){if(kind==='art-output'){b.append(group('작품 저장·출력',btn('primary','작품으로 저장',()=>{X.shut();keepArt(false)}),btn('','투명 PNG 300ppi',()=>{X.shut();out(300,false)}),btn('','투명 PNG 600ppi',()=>{X.shut();out(600,false)}),btn('','SVG',()=>{X.shut();out('svg',false)})));return}const again=()=>X.reopen(kind),one=picked.length===1&&I.isObj(picked[0])?picked[0]:null,act1=(label,fn,stay)=>btn('',label,()=>{if(!stay)X.shut();fn();if(stay)again()});
 if(kind==='art-style'){
  const list=allStrokes(picked),closedList=list.filter(s=>s.cl),canClose=list.some(canCloseStroke),first=list[0],firstC=closedList[0]||first;
  if(!list.length){b.append(mk('p','pen-label','선택한 그림에 편집할 벡터 패스가 없습니다.'));return}
  let preview=null;
  const applyStyle=(fn,commit=true)=>{if(locked())return;const map=new Map(picked.map(q=>[q,mapStrokeItem(q,fn)])),items=I.swap(cur().s,map);if(commit){preview=null;picked=picked.map(q=>map.get(q));set(items);refresh()}else{preview={items,chosen:picked.map(q=>map.get(q))};show(I.change(ink(),cur().i,()=>({s:preview.items}),boxNow()))}};
  const commitPreview=()=>{if(!preview)return;const p=preview;preview=null;picked=p.chosen;set(p.items);refresh()};
  const resetPreview=()=>{if(preview)show(ink());preview=null};
  const statusRow=group('패스 상태',mk('span','pen-label',closedList.length?'닫힌 패스 '+closedList.length+'개':'열린 패스 '+list.length+'개'));
  if(canClose)statusRow.append(btn('primary','패스 닫기',()=>{applyStyle(s=>canCloseStroke(s)?{...s,cl:true}:s);again()}));
  if(closedList.length)statusRow.append(btn('','패스 열기',()=>{applyStyle(s=>{if(!s.cl)return s;const {cl:_,fc:_2,fo:_3,fr:_4,sn:_5,...r}=s;return r});again()}));
  b.append(statusRow);
  const fillSec=mk('div','art-style-sec');fillSec.append(mk('strong','','내부 채우기'));
  if(!closedList.length){fillSec.append(mk('p','pen-label','닫힌 패스만 내부를 채울 수 있습니다.'))}
  else{
   const curFc=firstC.fc||'#3b82f6',hasFill=!!firstC.fc,curFo=Math.round((firstC.fo??1)*100),curFr=firstC.fr||'nonzero';
   const fillModel={color:curFc,colors:[['#3b82f6','파랑'],['#ef4444','빨강'],['#22c55e','초록'],['#eab308','노랑'],['#1f2937','검정']]};
   const setFillColor=c=>{X.addRecentColor(c);applyStyle(s=>s.cl?{...s,fc:c.toLowerCase()}:s);again()};
   fillSec.append(X.colours(fillModel,()=>setFillColor(fillModel.color)));
   const recF=X.recentRow(setFillColor,hasFill?curFc:'');if(recF)fillSec.append(recF);
   fillSec.append(group('채우기 옵션',on(btn('','채우기 없음',()=>{applyStyle(s=>{if(!s.cl)return s;const {fc:_,fo:_2,fr:_3,...r}=s;if(r.sn)delete r.sn;return r});again()}),!hasFill),X.eyedropBtn(setFillColor)));
   fillSec.append(opacityControls('채우기 투명도',curFo,v=>{applyStyle(s=>{if(!s.cl)return s;const r={...s,fc:(s.fc||curFc).toLowerCase()};if(v<1)r.fo=round(v,3);else delete r.fo;return r},false)},commitPreview,resetPreview));
   fillSec.append(group('채우기 규칙',on(btn('','Non-Zero',()=>{applyStyle(s=>{if(!s.cl)return s;const {fr:_,...r}=s;return r});again()}),curFr==='nonzero'),on(btn('','Even-Odd',()=>{applyStyle(s=>s.cl?{...s,fr:'evenodd'}:s);again()}),curFr==='evenodd')));
  }
  const strokeSec=mk('div','art-style-sec');strokeSec.append(mk('strong','','윤곽선'));
  const curSc=first.c||'#1f2937',noStroke=!!first.sn,curSw=round(first.w,2),curSo=Math.round((first.o??1)*100);
  const strokeModel={color:curSc,colors:[['#1f2937','검정'],['#1d4ed8','파랑'],['#c81e1e','빨강'],['#15803d','초록'],['#7c4a1e','갈색']]};
  const setStrokeColor=c=>{X.addRecentColor(c);applyStyle(s=>{const {sn:_,...r}=s;return {...r,c:c.toLowerCase()}});again()};
  strokeSec.append(X.colours(strokeModel,()=>setStrokeColor(strokeModel.color)));
  const recS=X.recentRow(setStrokeColor,!noStroke?curSc:'');if(recS)strokeSec.append(recS);
  strokeSec.append(group('윤곽선 옵션',on(btn('','윤곽선 없음',()=>{applyStyle(s=>({...s,sn:true}));again()}),noStroke),X.eyedropBtn(setStrokeColor)));
  const wRange=el('input'),wOut=mk('span','',curSw+'mm');Object.assign(wRange,{type:'range',min:.05,max:15,step:.05,value:Math.min(15,curSw)});wRange.setAttribute('aria-label','윤곽선 두께');
  wRange.oninput=()=>{const v=+wRange.value;wOut.textContent=v.toFixed(2)+'mm';applyStyle(s=>{const {sn:_,...r}=s;return {...r,w:v}},false)};
  wRange.onchange=commitPreview;
  strokeSec.append(row('두께',wRange,wOut));
  strokeSec.append(opacityControls('윤곽선 투명도',curSo,v=>{applyStyle(s=>{const {sn:_,...r}=s;if(v<1)r.o=round(v,3);else delete r.o;return r},false)},commitPreview,resetPreview));
  b.append(fillSec,strokeSec);
  return;
 }
 if(kind==='art-size'){const [w,h]=lens(frameOf(picked)),to=(sx,sy)=>{const F=frameOf(picked);apply(I.mul(F,I.mul(about([.5,.5],[sx,0,0,sy,0,0]),I.inv(F))));again()},c=el('input');c.type='checkbox';c.checked=ratio;c.onchange=()=>{ratio=c.checked};
  b.append(number('너비',w,n=>n>=.5&&n<=2000&&to(n/w,ratio?n/w:1),'mm'),number('높이',h,n=>n>=.5&&n<=2000&&to(ratio?n/h:1,n/h),'mm'),row('비율 유지',c),group('배율',...[50,80,125,200].map(n=>btn('',n+'%',()=>to(n/100,n/100)))))}
 else if(kind==='art-turn'){const F=frameOf(picked),now=one?angle(F):0,to=a=>{apply(about(centre(frameOf(picked)),turn(a)));again()};b.append(number(one?'각도':'더 돌릴 각도',now,n=>Math.abs(n)<=3600&&to(n-now),'°'),group('돌리기',...[-90,-15,15,90].map(a=>btn('',(a>0?'+':'−')+Math.abs(a)+'°',()=>to(a)))))}
 else if(kind==='art-flip')b.append(group('반전',act1('좌우 반전',()=>flip(true),true),act1('상하 반전',()=>flip(false),true)));
 else if(kind==='art-fade'){let preview=null;const reset=()=>{if(preview)show(ink());preview=null};b.append(opacityControls('불투명도',Math.round((one?.o??1)*100),v=>{if(locked())return;const a=I.lift(cur().s,picked),map=new Map(a.chosen.map(q=>[q,{...q,o:v}]));preview={items:I.swap(a.items,map),chosen:a.chosen.map(q=>map.get(q))};show(I.change(ink(),cur().i,()=>({s:preview.items}),boxNow()))},()=>{if(!preview)return;const p=preview;preview=null;picked=p.chosen;set(p.items);refresh()},reset))}
 else if(kind==='art-more'){const l=locked();if(l)b.append(act1('잠금 해제',()=>patch(({k:_,...q})=>q)));else{
   b.append(group('순서',act1('맨 앞으로',()=>pile('top')),act1('앞으로',()=>pile('up')),act1('뒤로',()=>pile('down')),act1('맨 뒤로',()=>pile('low'))));
   const g=[];if(picked.some(hasStroke)){g.push(act1('채우기·선 편집',()=>X.open('art-style',B.style)))}if(allStrokes(picked).some(canCloseStroke)){g.push(act1('패스 닫기',()=>{const map=new Map(picked.map(q=>[q,mapStrokeItem(q,s=>canCloseStroke(s)?{...s,cl:true}:s)]));picked=picked.map(q=>map.get(q));set(I.swap(cur().s,map));refresh()}))}if(picked.some(hasClosed)){g.push(act1('패스 열기',()=>{const map=new Map(picked.map(q=>[q,mapStrokeItem(q,s=>{if(!s.cl)return s;const {cl:_,fc:_2,fo:_3,fr:_4,sn:_5,...r}=s;return r})]));picked=picked.map(q=>map.get(q));set(I.swap(cur().s,map));refresh()}))}if(picked.length>1)g.push(act1('그룹으로 묶기',together));if(picked.some(I.canOpen))g.push(act1('그룹 풀기',apart));if(one)g.push(act1('자르기',()=>{crop={c:I.frame(one)};refresh()}));if(picked.some(q=>q.m&&I.isObj(q)))g.push(act1('변형 되돌리기',()=>patch(({m:_,...q})=>q)));g.push(act1('잠금',()=>{const a=I.lift(cur().s,picked);picked=a.chosen;const map=new Map(picked.map(q=>[q,{...q,k:true}]));picked=picked.map(q=>map.get(q));set(I.swap(a.items,map));refresh()}));b.append(group('묶기와 자르기',...g));
   if(layers().length>1)b.append(group('레이어 옮기기',act1('위 레이어로',()=>send(1)),act1('아래 레이어로',()=>send(-1))));
   const last=[act1('작품으로 저장',()=>keepArt(true))];if(I.plain(picked).some(s=>s.t==='p'))last.push(act1('글자로 바꾸기',X.convert));last.push(act1('지우기',drop));b.append(group('그림',...last))}b.append(act1('선택 해제',none))}
 else if(kind==='art-pick')b.append(group('고르는 방법',...[['lasso','둘러 그리기'],['rect','사각형']].map(([k,t])=>on(btn('',t,()=>{shape=k;X.shut()}),shape===k))),act1('이 레이어 모두 고르기',all));
 else if(kind==='art-insert')insertMenu(b);else if(kind==='art-layers')layerMenu(b,again)}
/* ---------- layers ---------- */
function thumb(l){const c=el('canvas','art-thumb'),g=geo(),k=44/Math.max(g.w,g.h);c.width=Math.round(g.w*k*2);c.height=Math.round(g.h*k*2);if((l.s.length||l.f)&&ink()){const x=c.getContext('2d'),rendered=l.f?I.renderLayers({...ink(),L:layers().filter(q=>q.i===l.i||(()=>{let p=q;while(p.g){if(p.g===l.i)return true;p=layers().find(x=>x.i===p.g);if(!p)break}return false})()).map(q=>q.i===l.i?(({g,...r})=>({...r,h:false}))(q):q)})[0]:l,one={v:2,box:ink().box,L:[{...rendered,h:false,u:false,o:1}]};I.ready(one).then(()=>{x.scale(k*2,k*2);I.paint(x,one,g)})}return c}
function selectedLayers(){const L=layers();layerPicked=new Set([...layerPicked].filter(id=>L.some(l=>l.i===id)));return L.filter(l=>layerPicked.size?layerPicked.has(l.i):l.i===cur().i)}
function validateLayers(L){
 const candidate=L.length&&I.keepPaper(ink(),I.compose(ink()?.box||boxNow(),L));
 if(!L.length||candidate&&!I.valid(candidate))throw Error('레이어 구조 또는 객체 수 제한을 확인하세요.');
}
function commitLayers(L,id){validateLayers(L);setLayers(L,id);picked=[];refresh();X.options()}
function guarded(fn){try{fn()}catch(e){toast(e.message)}}
function planLayerAction(kind){const L=layers(),a=selectedLayers(),ids=a.map(l=>l.i),c=cur(),i=L.findIndex(l=>l.i===c.i);let M,id;
 if(kind==='add'||kind==='newfolder'){if(L.length>=I.LAYERS)throw Error('레이어 수 제한입니다.');id=uid();const at=c.f?i:i+1;M=[...L.slice(0,at),{i:id,n:kind==='newfolder'?'레이어 그룹':'레이어 '+(L.length+1),s:[],...(kind==='newfolder'?{f:true}:{}),...(c.f?{g:c.i}:c.g?{g:c.g}:{}),...(c.u?{u:true}:{})},...L.slice(at)]}
 else if(kind==='duplicate'){const all=new Set(ids);for(let n=0;n<L.length;n++)for(const l of L)if(all.has(l.g))all.add(l.i);const chosen=L.filter(l=>all.has(l.i));if(L.length+chosen.length>I.LAYERS)throw Error('레이어 수 제한입니다.');const map=new Map(chosen.map(l=>[l.i,uid()])),copies=chosen.map(l=>({...l,i:map.get(l.i),n:(l.n+' 복사본').slice(0,40),...(map.has(l.g)?{g:map.get(l.g)}:{})}));const at=L.indexOf(chosen.at(-1))+1;M=[...L.slice(0,at),...copies,...L.slice(at)];id=copies.at(-1).i}
 else if(kind==='delete'){const all=new Set(ids);for(let n=0;n<L.length;n++)for(const l of L)if(all.has(l.g))all.add(l.i);if(L.some(l=>all.has(l.i)&&I.layerState(ink(),l).k))throw Error('잠금 레이어를 먼저 해제하세요.');M=L.filter(l=>!all.has(l.i));if(!M.length)throw Error('마지막 레이어는 지울 수 없습니다.');id=M.at(-1).i}
 else if(kind==='group'){M=I.groupLayers(L,ids,uid());id=M.find(l=>l.f&&!L.includes(l))?.i}
 else if(kind==='ungroup'){M=I.ungroupLayer(L,c.i);id=M.at(-1).i}
 else if(kind==='merge'||kind==='visible'||kind==='down'){const chosen=kind==='visible'?L.filter(l=>!l.f&&!I.layerState(ink(),l).h):kind==='down'?[L[i-1],c].filter(Boolean):a;if(chosen.some(l=>I.layerState(ink(),l).k||I.layerState(ink(),l).h))throw Error('숨김·잠금 레이어는 합칠 수 없습니다.');M=I.mergeLayers(L,chosen.map(l=>l.i));id=chosen[0].i}
 if(kind==='up'||kind==='lower'){
  const sibling=L.filter(l=>l.g===c.g),direction=kind==='up'?1:-1;
  const target=sibling[sibling.findIndex(l=>l.i===c.i)+direction];
  if(!target)throw Error('이 방향에 레이어가 없습니다.');
  M=I.reorderLayers(L,[c.i],target.i,direction===1?'after':'before');
 }
 if(!M)return null;
 validateLayers(M);
 return {layers:M,id};
}
function canLayerAction(kind){try{return !!planLayerAction(kind)}catch{return false}}
function layerAction(kind){
 lastLayerClick=null;
 guarded(()=>{
  const plan=planLayerAction(kind);
  if(!plan)return;
  commitLayers(plan.layers,plan.id);
  if(plan.id)layerPicked=new Set([plan.id]);
 });
 X.reopen('art-layers');
}
function opacityControls(label,value,preview,finish,cancel){const r=el('input'),n=el('input');Object.assign(r,{type:'range',min:0,max:100,step:1,value});Object.assign(n,{type:'number',min:0,max:100,step:1,value});r.setAttribute('aria-label',label);n.setAttribute('aria-label',label+' 숫자');
 const update=e=>{const v=+e.target.value;if(!Number.isFinite(v)||v<0||v>100)return;r.value=n.value=v;preview(v/100)},done=()=>finish();for(const e of [r,n]){e.oninput=update;e.onchange=done;e.onblur=done;e.onkeydown=ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopImmediatePropagation();cancel();r.value=n.value=value}}}r.onpointercancel=()=>{cancel();r.value=n.value=value};return row(label,r,n,mk('span','','%'))}
function layerOpacity(v){if(selectedLayers().some(l=>I.layerState(ink(),l).k)){toast('잠금 레이어는 불투명도를 바꿀 수 없습니다.');return}if(!opacityEdit)opacityEdit={before:ink(),ids:selectedLayers().map(l=>l.i),page:page()};const e=opacityEdit;if(page()!==e.page)return;const base=e.before;show(I.keepPaper(base,I.compose(base?.box||boxNow(),I.layersOf(base).map(l=>e.ids.includes(l.i)?{...l,o:v}:l))));e.value=v}
function endOpacity(ok=true){const e=opacityEdit;opacityEdit=null;if(!e)return;if(page()!==e.page)return;if(ok){const L=I.layersOf(e.before).map(l=>e.ids.includes(l.i)?{...l,o:e.value}:l);commitLayers(L)}else show(e.before);}
const layerIcons={
 eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 hidden:'M3 3l18 18 M10 5c7-1 12 7 12 7a22 22 0 0 1-4 4M6 7a22 22 0 0 0-4 5s4 7 10 7c2 0 3-.5 4-1',
 lock:'M8 10V7a4 4 0 0 1 8 0v3',
 unlock:'M7 10V6.5a4.5 4.5 0 0 1 8.8-1.3 M5 10h14v11H5z',
 more:'M4 12h2m5 0h2m5 0h2', collapse:'m6 15 6-6 6 6', expand:'m6 9 6 6 6-6',
 folder:'M3 7h7l2 2h9v11H3z M16 12v5m-2.5-2.5h5',
 add:'M12 5v14M5 12h14', duplicate:'M8 8h12v12H8z M16 5H5v11',
 delete:'M5 7h14m-9-3h4m-7 3 1 13h8l1-13',
};
function layerButton(glyph,label,run,title=label){
 const button=btn('art-layer-icon',null,run);
 const icon=svg('svg',{width:16,height:16,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});
 if(glyph==='lock'){
  icon.append(svg('path',{d:layerIcons.lock,'stroke-width':2.1}),svg('rect',{x:5,y:10,width:14,height:11,rx:2,fill:'currentColor',stroke:'currentColor','stroke-width':1}),svg('circle',{cx:12,cy:15.2,r:1.4,fill:'#fdfbf7',stroke:'none'}));
 }else{
  icon.append(svg('path',{d:layerIcons[glyph]}));
 }
 button.append(icon);button.title=title;button.setAttribute('aria-label',label);
 return button;
}
function layerMenu(b,again,passive=false){
 if(!passive)layerFocus=true;
 b.addEventListener("pointerdown",()=>{layerFocus=true},true);b.addEventListener("focusin",()=>{layerFocus=true});
 const L=layers(),active=cur(),ids=selectedLayers().map(l=>l.i);
 const header=mk('div','art-layer-header'),top=mk('div','art-layer-heading');
 const list=mk('div','art-layers'),footer=mk('div','art-layer-footer');
 const context=mk('div','art-context');
 const change=(l,t)=>{commitLayers(layers().map(q=>q.i===l.i?{...q,...t}:q));again()};
 const rename=()=>{
  const name=list.querySelector('.art-layer.active .art-name');
  if(name){name.scrollIntoView({block:'nearest'});name.ondblclick()}
  else if(panelCollapsed){panelCollapsed=false;again();requestAnimationFrame(()=>document.querySelector('.art-layer.active .art-name')?.ondblclick())}
 };
 context.hidden=true;context.setAttribute('role','menu');context.setAttribute('aria-label','레이어 명령');
 const showCommands=(x,y)=>{
  const current=cur(),state=I.layerState(ink(),current);
  const items=[
   ['이름 변경',rename,!state.k],
   ['복제','duplicate'],['삭제','delete'],
   [current.h?'레이어 표시':'레이어 숨김',()=>change(current,{h:!current.h}),true],
   [current.k?'잠금 해제':'잠금',()=>change(current,{k:!current.k}),true],
   ['모두 골라 변형',()=>{layerFocus=false;X.shut();all()},!why(current)&&current.s.some(q=>!q.k)],
   ['선택 레이어 그룹화','group'],['레이어 그룹 해제','ungroup'],
   ['아래와 합치기','down'],['선택 레이어 합치기','merge'],['보이는 레이어 합치기','visible'],
   [current.u?'글 위에 두기':'글 아래에 두기',()=>change(current,{u:!current.u}),!current.g&&!current.f&&!state.k],
   ['위로','up'],['아래로','lower'],
  ];
  context.replaceChildren(...items.map(([label,run,enabled])=>{
   const button=btn('',label,()=>{if(performance.now()<suppressHoldClickUntil)return;context.hidden=true;if(typeof run==='string')layerAction(run);else run()});
   button.setAttribute('role','menuitem');
   button.disabled=typeof run==='string'?!canLayerAction(run):!enabled;
   return button;
  }));
  context.hidden=false;
  const bounds=context.getBoundingClientRect();
  context.style.left=Math.max(8,Math.min(x,innerWidth-bounds.width-8))+'px';
  context.style.top=Math.max(8,Math.min(y,innerHeight-bounds.height-8))+'px';
  context.querySelector('button:enabled')?.focus({preventScroll:true});
 };
 b.showLayerCommands=showCommands;
 context.addEventListener('pointerdown',()=>{suppressHoldClickUntil=0},true);
 context.addEventListener('click',e=>{if(performance.now()<suppressHoldClickUntil){e.preventDefault();e.stopImmediatePropagation()}},true);
 context.onkeydown=e=>{
  if(!['ArrowUp','ArrowDown','Home','End','Tab'].includes(e.key))return;
  if(e.key==='Tab'){context.hidden=true;return}
  const items=[...context.querySelectorAll('button:enabled')];
  if(!items.length)return;
  e.preventDefault();e.stopPropagation();
  const at=items.indexOf(document.activeElement);
  const next=e.key==='Home'?0:e.key==='End'?items.length-1:(at+(e.key==='ArrowUp'?-1:1)+items.length)%items.length;
  items[next].focus();
 };
 const toggle=layerButton(panelCollapsed?'expand':'collapse','레이어 목록 '+(panelCollapsed?'펼치기':'접기'),()=>{panelCollapsed=!panelCollapsed;again()});
 toggle.setAttribute('aria-expanded',String(!panelCollapsed));
 const more=layerButton('more','레이어 더보기',()=>{const r=more.getBoundingClientRect();showCommands(r.right,r.bottom)});
 more.setAttribute('aria-haspopup','menu');
 top.append(mk('strong','','레이어'),toggle,more);header.append(top);
 const opacity=opacityControls('레이어 불투명도',Math.round((active.o??1)*100),layerOpacity,()=>endOpacity(),()=>{endOpacity(false);again()});
 opacity.classList.add('art-layer-opacity');
 opacity.firstChild.textContent='불투명도';
 if(selectedLayers().some(l=>I.layerState(ink(),l).k))opacity.querySelectorAll('input').forEach(input=>input.disabled=true);
 opacity.hidden=list.hidden=footer.hidden=panelCollapsed;
 header.append(opacity);
 list.setAttribute('role','listbox');list.setAttribute('aria-label','그림 레이어');list.setAttribute('aria-multiselectable','true');
 const openForRow=(layer,x,y)=>{
  if(!ids.includes(layer.i)){
   layerPicked=new Set([layer.i]);layerAnchor=layer.i;act.set(page().id,layer.i);
   picked=[];refresh();X.options();again();
  }
  document.querySelector('.pen-menu:not([hidden]) .art-layer-panel')?.showLayerCommands(x,y);
 };
 for(const layer of [...L].reverse()){
  let depth=0,ancestor=layer,hidden=false;
  while(ancestor.g){
   depth++;hidden ||= collapsed.has(ancestor.g);
   ancestor=L.find(l=>l.i===ancestor.g);
   if(!ancestor)break;
  }
  if(hidden)continue;
  const r=mk('div','art-layer'),state=I.layerState(ink(),layer),inheritedLock=state.k&&!layer.k;
  r.dataset.layer=layer.i;r.tabIndex=0;r.draggable=true;
  r.setAttribute('role','option');r.setAttribute('aria-selected',String(ids.includes(layer.i)));
  r.classList.toggle('active',layer.i===active.i);
  r.classList.toggle('is-locked',state.k);
  r.classList.toggle('is-hidden',state.h);
  if(inheritedLock)r.dataset.lockInherited='true';
  r.style.setProperty('--layer-indent',Math.min(depth,6)*10+'px');
  let hold=null,origin=null,held=false;
  const stopHold=()=>{clearTimeout(hold);hold=null;origin=null};
  const select=(ev={})=>{
   if(held||performance.now()<suppressHoldClickUntil){held=false;return}
   const plain=!ev.ctrlKey&&!ev.shiftKey&&!ev.metaKey;
   const double=plain&&lastLayerClick?.id===layer.i&&performance.now()-lastLayerClick.time<350;
   lastLayerClick=plain?{id:layer.i,time:performance.now()}:null;
   const index=L.findIndex(l=>l.i===layer.i),anchor=L.findIndex(l=>l.i===layerAnchor);
   if(ev.shiftKey&&anchor>=0)layerPicked=new Set(L.slice(Math.min(anchor,index),Math.max(anchor,index)+1).map(l=>l.i));
   else if(ev.ctrlKey||ev.metaKey){
    if(!layerPicked.size)layerPicked.add(active.i);
    if(layerPicked.has(layer.i)&&layerPicked.size>1)layerPicked.delete(layer.i);else layerPicked.add(layer.i);
    layerAnchor=layer.i;
   }else{layerPicked=new Set([layer.i]);layerAnchor=layer.i}
   act.set(page().id,layerPicked.has(layer.i)?layer.i:[...layerPicked].at(-1));
   picked=[];refresh();X.options();again();
   if(double)requestAnimationFrame(()=>document.querySelector('.art-layer[data-layer="'+layer.i+'"] .art-name')?.ondblclick());
  };
  const name=btn('art-name',null,select);
  name.title=layer.n;name.append(thumb(layer),mk('span','',layer.n));
  name.ondblclick=()=>{
   if(state.k||!name.isConnected)return;
   const input=el('input','art-layer-rename');input.value=layer.n;input.maxLength=40;
   input.setAttribute('aria-label','레이어 이름 변경');name.replaceWith(input);
   let done=false;
   const finish=(save=true)=>{
    if(done)return;done=true;
    const n=input.value.trim();
    if(save&&n&&n!==layer.n)change(layer,{n});else again();
   };
   input.onblur=()=>finish();
   input.onkeydown=e=>{
    if(e.isComposing||!['Enter','Escape'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();finish(e.key==='Enter');
   };
   input.focus();input.select();
  };
  const eye=on(layerButton(state.h?'hidden':'eye',layer.n+' 보이기',()=>change(layer,{h:!layer.h}),layer.h?'레이어 표시':state.h?'상위 그룹이 숨겨져 있음':'레이어 숨김'),!state.h);
  const lock=on(layerButton(state.k?'lock':'unlock',layer.n+' 잠그기',()=>change(layer,{k:!layer.k}),layer.k?'잠금 해제':state.k?'상위 그룹이 잠겨 있음':'잠금'),state.k);
  lock.classList.add('art-lock-btn');
  if(inheritedLock)lock.dataset.lockInherited='true';
  const tree=mk('div','art-layer-tree');
  if(layer.f){
   const fold=layerButton(collapsed.has(layer.i)?'expand':'collapse',layer.n+(collapsed.has(layer.i)?' 펼치기':' 접기'),()=>{if(collapsed.has(layer.i))collapsed.delete(layer.i);else collapsed.add(layer.i);again()});
   fold.setAttribute('aria-expanded',String(!collapsed.has(layer.i)));tree.append(fold);
  }
  r.append(eye,lock,tree,name);
  if(state.k){const badge=mk('span','art-state-badge',inheritedLock?'상위 잠김':'잠김');badge.setAttribute('aria-hidden','true');r.append(badge)}
  list.append(r);
  r.oncontextmenu=e=>{
   if(e.target.closest('input'))return;
   e.preventDefault();stopHold();
   if(!held&&performance.now()>=suppressHoldClickUntil)openForRow(layer,e.clientX,e.clientY);
  };
  r.onpointerdown=e=>{
   held=false;suppressHoldClickUntil=0;
   if(e.pointerType!=='touch'||!e.isPrimary||e.target.closest('input,.art-layer-icon'))return;
   origin=[e.clientX,e.clientY];
   hold=setTimeout(()=>{if(!r.isConnected||!origin)return;held=true;suppressHoldClickUntil=performance.now()+900;openForRow(layer,...origin);stopHold()},520);
  };
  r.onpointermove=e=>{if(origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>9)stopHold()};
  r.onpointerup=()=>{if(held)suppressHoldClickUntil=performance.now()+500;stopHold()};
  r.onpointercancel=r.onlostpointercapture=stopHold;
  r.onkeydown=e=>{
   if(e.target!==r)return;
   if(e.key==='ContextMenu'||e.shiftKey&&e.key==='F10'){e.preventDefault();const box=r.getBoundingClientRect();openForRow(layer,box.left,box.bottom)}
   else if(e.key==='Enter'||e.key===' '){e.preventDefault();select(e)}
  };
  r.ondragstart=e=>{
   stopHold();
   if(state.k||held){e.preventDefault();return}
   if(!ids.includes(layer.i))layerPicked=new Set([layer.i]);
   e.dataTransfer.setData('application/x-pa-layer',JSON.stringify([...layerPicked]));
   e.dataTransfer.effectAllowed='move';
  };
  r.ondragover=e=>{
   if(!e.dataTransfer.types.includes('application/x-pa-layer'))return;
   e.preventDefault();
   const rect=r.getBoundingClientRect(),y=(e.clientY-rect.top)/rect.height;
   r.dataset.insert=layer.f&&y>.3&&y<.7?'inside':y<.5?'after':'before';
  };
  r.ondragleave=()=>delete r.dataset.insert;
  r.ondrop=e=>{
   const data=e.dataTransfer.getData('application/x-pa-layer');
   if(!data)return;
   e.preventDefault();e.stopPropagation();
   const where=r.dataset.insert;delete r.dataset.insert;
   if(where)guarded(()=>commitLayers(I.reorderLayers(layers(),JSON.parse(data),layer.i,where)));
   again();
  };
  r.ondragend=()=>list.querySelectorAll('[data-insert]').forEach(q=>delete q.dataset.insert);
 }
 for(const [glyph,label,kind] of [['add','새 레이어','add'],['folder','새 그룹','newfolder'],['duplicate','복제','duplicate'],['delete','삭제','delete']]){
  const button=layerButton(glyph,label,()=>layerAction(kind));button.disabled=!canLayerAction(kind);footer.append(button);
 }
 b.classList.add('art-layer-panel');b.append(header,list,footer,context);
}
/* ---------- pictures ---------- */
const TYPES=['image/png','image/jpeg','image/webp','image/svg+xml'];
const sha=async f=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))].map(x=>x.toString(16).padStart(2,'0')).join('');
const trouble=e=>/quota/i.test(e?.name+e?.message)?'이 기기의 저장 공간이 모자라 넣지 못했습니다. 쓰지 않는 이미지를 지운 뒤 다시 해 주세요.':e?.message||'이미지를 넣지 못했습니다.';
async function take(files){const list=[...files||[]];for(const f of list)try{let type=f.type==='image/jpg'?'image/jpeg':f.type;if(!type&&/\.svg$/i.test(f.name||''))type='image/svg+xml';if(!TYPES.includes(type))throw Error('JPG, PNG, WebP, SVG 이미지만 넣을 수 있습니다.');const p=page(),file=type===f.type?f:new File([f],f.name||'그림',{type});await S().init();
   const have=crypto.subtle?S().existingIndex().bySha.get(await sha(file)):null,m=have?S().get(have):await S().add(file,{name:String(f.name||'').replace(/\.[^.]+$/,'').trim().slice(0,80)||'붙여넣은 이미지',category:'illustration',collection:'',license:{type:'unknown',source:'',author:'',note:''},approved:false});if(page()!==p){toast('쪽이 바뀌어 넣지 않았습니다. 이미지는 「삽입」의 내 이미지에 있습니다.');return}place(m)}catch(e){toast(trouble(e))}}
/* on the layer in hand, or on a new one above if that is hidden or locked; never larger than 72 % of the writing area */
function onto(item,layer){const L=layers(),c=cur(),n=ink()?ink().box:boxNow();if(layer||why(c)){if(L.length>=I.LAYERS){toast('레이어 수 제한입니다.');return false}let top=c;while(top.g)top=L.find(l=>l.i===top.g);const id=uid(),i=L.indexOf(top);act.set(page().id,id);picked=[item];keep(page(),I.keepPaper(ink(),I.compose(n,[...L.slice(0,i+1),{i:id,n:layer||'불러온 그림',s:[item]},...L.slice(i+1)])))}else{picked=[item];set([...c.s,item])}X.choose('select',true);refresh();X.options();return true}
function place(m){const g=geo(),k=Math.min(g.cw*.72/m.width,g.ch*.72/m.height,m.mime==='image/svg+xml'?1e9:25.4/96),w=m.width*k,h=m.height*k,p=P();if(onto({t:'i',a:m.id,x:round((g.cw-w)/2/p[0],3),y:round((g.ch-h)/2/p[3],3),w:round(w/p[0],3),h:round(h/p[3],3)}))toast(m.mime==='image/svg+xml'?'벡터 그림을 넣었습니다.':'이미지를 넣었습니다 (원본 '+m.width+' × '+m.height+' px 그대로).')}
/* ---------- kept drawings ---------- */
const arts=()=>S().list({source:'user'}).filter(m=>m.art).reverse(),photos=()=>S().list({source:'user'}).filter(m=>!m.art).reverse();
/* the drawing in millimetres, and the box around what can be seen */
function snapshot(chosen){const p=P(),g=geo(),norm=s=>Math.abs(p[0]-1)<1e-6&&Math.abs(p[3]-1)<1e-6?s:s.length?[{t:'g',s,m:p}]:s,L=chosen?[{i:I.BASE,n:cur().n,s:norm(cur().s.filter(q=>picked.includes(q)).map(({k:_,...q})=>q))}]:layers().map(l=>({...l,s:norm(l.s)})),seen=I.renderLayers({v:ink()?.v||2,L}).filter(l=>!l.h&&l.s.length);if(!seen.length)return null;const b=I.bounds(seen.flatMap(l=>l.s));return {art:{...(ink()?.paper?{paper:ink().paper}:{}),v:ink()?.v===4&&!chosen?4:ink()?.v===3?3:2,box:[round(g.cw,3),round(g.ch,3)],L},b:[b[0]-.5,b[1]-.5,b[2]+.5,b[3]+.5]}}
async function png({art,b},dpi){await I.ready(art);const w=b[2]-b[0],h=b[3]-b[1],k=Math.min(dpi/25.4,8000/Math.max(w,h),Math.sqrt(4e7/(w*h))),c=el('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));const x=c.getContext('2d');x.scale(c.width/w,c.height/h);for(const u of [true,false])I.paint(x,art,{l:-b[0],t:-b[1],cw:art.box[0],ch:art.box[1]},u);const f=await new Promise((r,j)=>c.toBlob(q=>q?r(q):j(Error('그림이 너무 커서 PNG로 만들지 못했습니다.')),'image/png'));c.width=c.height=0;return new Blob([NBPaper.pngDensity(await f.arrayBuffer(),Math.round(k*25.4))],{type:'image/png'})}
const dataURL=f=>new Promise((r,j)=>{const x=new FileReader();x.onload=()=>r(x.result);x.onerror=()=>j(Error('이미지를 읽지 못했습니다.'));x.readAsDataURL(f)});
/* the same nodes the screen uses; pictures are put into the file itself */
async function vector({art,b}){const v=svg('svg',{xmlns:NS,width:round(b[2]-b[0],3)+'mm',height:round(b[3]-b[1],3)+'mm',viewBox:[b[0],b[1],b[2]-b[0],b[3]-b[1]].map(n=>round(n,3)).join(' ')}),ids=I.assets(art),src=new Map();for(const id of ids){const u=S().url(id);if(!u)throw Error('그림에 쓴 이미지를 찾을 수 없어 SVG로 만들지 못했습니다.');const f=await (await fetch(u)).blob();src.set(u,await dataURL(f))}
 for(const u of [true,false]){const part=I.layer(art,{w:1,h:1,l:0,t:0,cw:art.box[0],ch:art.box[1]},u);v.append(...part.firstChild.childNodes)}for(const n of v.querySelectorAll('image'))n.setAttribute('href',src.get(n.getAttribute('href')));return new Blob([new XMLSerializer().serializeToString(v)],{type:'image/svg+xml'})}
function saveFile(f,ext){const a=el('a'),u=URL.createObjectURL(f);a.href=u;a.download=NBFileName.file(state.name,'그림',ext);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),15000)}
async function out(kind,chosen){const s=snapshot(chosen);if(!s){toast('내보낼 그림이 없습니다.');return}try{saveFile(kind==='svg'?await vector(s):await png(s,kind),kind==='svg'?'svg':'png');toast('그림을 내보냈습니다. 바탕은 투명합니다.')}catch(e){toast(trouble(e))}}
/* kept as a personal image (a vector file while it is only strokes, else a clear PNG) that also carries its strokes and layers */
function keepArt(chosen){const s=snapshot(chosen);if(!s){toast('저장할 그림이 없습니다.');return}const b=openStudio('작품으로 저장','획, 레이어, 원본 이미지를 함께 보관합니다. 다른 문서에서도 고쳐 쓸 수 있습니다.',false),name=el('input');Object.assign(name,{type:'text',maxLength:80,value:(page().title||'내 그림').slice(0,70)});name.setAttribute('aria-label','작품 이름');
 const go=mk('button','primary','저장',async()=>{const n=name.value.trim();if(!n){toast('작품 이름을 적어 주세요.');name.focus();return}go.disabled=true;try{let f=I.assets(s.art).length?null:await vector(s);if(!f||f.size>S().LIMITS.svg)f=await png(s,300);await S().add(new File([f],n,{type:f.type}),{name:n,category:'illustration',collection:'내 작품',license:{type:I.assets(s.art).length?'unknown':'own',source:'',author:'',note:I.assets(s.art).length?'외부 이미지가 들어 있는 작품 · 권리 확인 필요':''},approved:!I.assets(s.art).length,art:s.art});closeStudio();toast('작품으로 저장했습니다. 「삽입」에서 다시 넣을 수 있습니다.')}catch(e){toast(trouble(e))}finally{go.disabled=false}}),a=mk('div','studio-actions');a.append(go);b.append(row('작품 이름',name),a);name.focus();name.select()}
/* one object, or its layers above those of the page; a copy either way: the kept drawing and the page never change each other */
function putArt(m,open){const a=JSON.parse(JSON.stringify(m.art)),p=P(),g=geo(),seen=I.renderLayers(a).filter(l=>!l.h&&l.s.length),b=I.bounds(seen.flatMap(l=>l.s)),k=Math.min(1,g.cw*.96/(b[2]-b[0]),g.ch*.96/(b[3]-b[1])),T=I.mul([1/p[0],0,0,1/p[3],0,0],[k,0,0,k,g.cw/2-(b[0]+b[2])/2*k,g.ch/2-(b[1]+b[3])/2*k]);if(T.every((v,i)=>Math.abs(v-I.ONE[i])<1e-6))T.splice(0,6,...I.ONE);
 if(open){const L=layers().length===1&&!layers()[0].s.length?[]:layers();if(L.length+a.L.length>I.LAYERS){toast('레이어는 '+I.LAYERS+'개까지 만들 수 있습니다.');return}const ids=new Map(a.L.map(l=>[l.i,uid()])),add=a.L.map(l=>({...l,i:ids.get(l.i),...(l.g?{g:ids.get(l.g)}:{}),s:l.s.length?[I.moved({t:'g',s:l.s},T)]:[]}));picked=[];setLayers([...L,...add],add.at(-1).i);refresh();X.options();toast('작품을 레이어째 넣었습니다.');return}
 const s=seen.length===1&&(seen[0].o??1)===1?seen[0].s:seen.map(l=>({t:'g',s:l.s,...((l.o??1)<1?{o:l.o}:{})}));if(I.deep({t:'g',s})>I.DEEP-6){toast('그룹이 너무 여러 겹인 작품입니다. 「레이어째 넣기」를 쓰세요.');return}if(onto(I.moved({t:'g',s},T)))toast('작품을 넣었습니다. 고쳐도 저장한 작품은 그대로입니다.')}
function insertMenu(b){const pick=el('input');Object.assign(pick,{type:'file',accept:'image/png,image/jpeg,image/webp,image/svg+xml',multiple:true,hidden:true});pick.setAttribute('aria-label','그림 파일');pick.onchange=()=>{const f=[...pick.files];X.shut();take(f)};
 b.append(pick,group('넣기',btn('primary','사진·그림 파일',()=>pick.click()),btn('','붙여넣기',async()=>{try{const f=await NBImagePaste.fromClipboard(navigator.clipboard);X.shut();if(f)take([f]);else toast('클립보드에 이미지가 없습니다.')}catch(e){toast(e.name==='NotAllowedError'?'브라우저가 클립보드 읽기를 막았습니다. Ctrl+V를 눌러 주세요.':e.message)}})),mk('span','pen-label','파일을 종이 위로 끌어다 놓거나 Ctrl+V를 눌러도 됩니다.'));
 const shelf=(title,list,each)=>{if(!list.length)return;const g=mk('div','art-shelf');for(const m of list.slice(0,24)){const c=mk('div','art-card'),t=btn('',null,()=>{X.shut();each(m)}),im=el('img');im.src=m.thumb||S().url(m.id);im.alt='';t.append(im,mk('span','',m.name));t.setAttribute('aria-label',m.name+' 넣기');c.append(t);if(m.art)c.append(btn('art-open','레이어째 넣기',()=>{X.shut();putArt(m,true)}));g.append(c)}b.append(mk('span','pen-label',title+(list.length>24?' (최근 24개)':'')),g)};
 shelf('저장한 작품',arts(),m=>putArt(m));shelf('내 이미지',photos(),place);
 b.append(group('이 쪽의 그림',btn('','작품으로 저장',()=>{X.shut();keepArt(false)}),btn('','투명 PNG',()=>{X.shut();out(300,false)}),btn('','고해상도 PNG',()=>{X.shut();out(600,false)}),btn('','SVG',()=>{X.shut();out('svg',false)})))}
/* ---------- files brought from outside, while the pen tools are in use ---------- */
const mine=()=>X.writing()&&!NBKeyScope.covered();
addEventListener('paste',ev=>{if(!mine()||!X.busy()||ev.target instanceof Element&&ev.target.closest('input,textarea,[contenteditable]'))return;const f=NBImagePaste.fromEvent(ev.clipboardData);if(!f)return;ev.preventDefault();ev.stopImmediatePropagation();take([f])},true);
const files=ev=>mine()&&X.busy()&&[...ev.dataTransfer?.types||[]].includes('Files');
addEventListener('dragover',ev=>{if(files(ev)){ev.preventDefault();ev.dataTransfer.dropEffect='copy'}},true);
addEventListener('drop',ev=>{if(!files(ev))return;ev.preventDefault();ev.stopImmediatePropagation();take(ev.dataTransfer.files)},true);
/* arrows move the chosen by 1 mm, with Shift by 5 mm */
addEventListener('keydown',ev=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];if(ev.isComposing||ev.keyCode===229||!d||!picked.length||!X.selecting()||!mine()||crop||ev.ctrlKey||ev.altKey||ev.metaKey||ev.target instanceof Element&&ev.target.closest('input,textarea,select,[contenteditable]'))return;ev.preventDefault();ev.stopImmediatePropagation();const n=ev.shiftKey?5:1;apply([1,0,0,1,d[0]*n,d[1]*n])},true);
const command=k=>{if(['duplicate','delete','group','ungroup'].includes(k)&&!layerFocus&&picked.length){({duplicate:copy,delete:drop,group:together,ungroup:apart})[k]();return}if(k==='deselect'){none();layerPicked.clear();return}if(k==='transform'){layerFocus=false;if(picked.length){X.choose('select',true);refresh()}else all();return}if(k==='rect'||k==='lasso'){layerFocus=false;shape=k;X.choose('select',true);return}if(k==='panels'){document.body.classList.toggle('art-panels-hidden');return}layerAction(k)};
document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.art-name'))lastLayerClick=null},true);document.addEventListener('focusin',e=>{if(e.target.matches?.('input,textarea,select'))lastLayerClick=null});
const objContext=mk('div','art-context');objContext.hidden=true;objContext.setAttribute('role','menu');objContext.setAttribute('aria-label','객체 명령');document.body.append(objContext);
function hideObjContext(){objContext.hidden=true}
function showObjContext(ev,x,y){
 if(!picked.length&&ev){const q=I.put(I.inv(P()),point(ev)),r=1.5/Math.min(1.5,Math.max(.6,scale));for(const l of [...layers()].reverse()){if(l.f||why(l))continue;const got=I.topAt(l.s,q,r);if(got){act.set(page().id,l.i);picked=[got];refresh();X.options();break}}}
 if(!picked.length)return;
 const l=locked(),strokes=allStrokes(picked),items=[];
 if(l){items.push(['잠금 해제',()=>patch(({k:_,...q})=>q),true])}
 else{
  if(strokes.length)items.push(['채우기·선 편집',()=>X.open('art-style',B.style),true]);
  if(strokes.some(canCloseStroke))items.push(['패스 닫기',()=>{const map=new Map(picked.map(q=>[q,mapStrokeItem(q,s=>canCloseStroke(s)?{...s,cl:true}:s)]));picked=picked.map(q=>map.get(q));set(I.swap(cur().s,map));refresh()},true]);
  if(picked.some(hasClosed)){
   items.push(['패스 열기',()=>{const map=new Map(picked.map(q=>[q,mapStrokeItem(q,s=>{if(!s.cl)return s;const {cl:_,fc:_2,fo:_3,fr:_4,sn:_5,...r}=s;return r})]));picked=picked.map(q=>map.get(q));set(I.swap(cur().s,map));refresh()},true]);
   items.push(['채우기 지우기',()=>{const map=new Map(picked.map(q=>[q,mapStrokeItem(q,s=>{if(!s.cl)return s;const {fc:_,fo:_2,fr:_3,...r}=s;if(r.sn)delete r.sn;return r})]));picked=picked.map(q=>map.get(q));set(I.swap(cur().s,map));refresh()},true]);
  }
  items.push(['복제',copy,true]);
  if(picked.length>1)items.push(['그룹으로 묶기',together,true]);
  if(picked.some(I.canOpen))items.push(['그룹 풀기',apart,true]);
  items.push(['잠금',()=>{const a=I.lift(cur().s,picked);picked=a.chosen;const map=new Map(picked.map(q=>[q,{...q,k:true}]));picked=picked.map(q=>map.get(q));set(I.swap(a.items,map));refresh()},true]);
  items.push(['지우기',drop,true]);
 }
 objContext.replaceChildren(...items.map(([label,run,enabled])=>{const b=btn('',label,()=>{hideObjContext();run()});b.setAttribute('role','menuitem');b.disabled=!enabled;return b}));
 objContext.hidden=false;
 const rect=objContext.getBoundingClientRect();
 objContext.style.left=Math.max(8,Math.min(x,innerWidth-rect.width-8))+'px';
 objContext.style.top=Math.max(8,Math.min(y,innerHeight-rect.height-8))+'px';
}
addEventListener('pointerdown',e=>{if(!objContext.hidden&&!objContext.contains(e.target))hideObjContext()},true);
canvas.addEventListener('contextmenu',e=>{if((X.selecting()||X.filling())&&e.target instanceof Element&&$('paper')?.contains(e.target)){e.preventDefault();showObjContext(e,e.clientX,e.clientY)}});
let paperHold=null,paperHoldPos=null;
canvas.addEventListener('pointerdown',e=>{clearTimeout(paperHold);if(e.pointerType==='touch'&&e.isPrimary&&(X.selecting()||X.filling())&&e.target instanceof Element&&$('paper')?.contains(e.target)){paperHoldPos=[e.clientX,e.clientY];paperHold=setTimeout(()=>{paperHold=null;showObjContext(e,paperHoldPos[0],paperHoldPos[1])},520)}});
for(const t of ['pointermove','pointerup','pointercancel'])canvas.addEventListener(t,e=>{if(t==='pointermove'&&paperHoldPos&&Math.hypot(e.clientX-paperHoldPos[0],e.clientY-paperHoldPos[1])<=9)return;clearTimeout(paperHold);paperHold=null;paperHoldPos=null});
return {resetContext(){hideObjContext();lastLayerClick=null;layerFocus=false;layerPicked.clear()},command,endOpacity,cur,layers,blocked,embedLayers:(b,again)=>layerMenu(b,again,true),leaveLayerFocus:()=>{layerFocus=false},library:()=>[...arts(),...photos()],libraryInsert:(m,asLayers=false)=>{const current=S().get(m.id);if(!current||S().sourceOf(current.id)!=='user'){toast('개인 자산을 찾을 수 없습니다.');return}if(current.art)putArt(current,asLayers);else place(current)},librarySave:()=>keepArt(false),set,grab,moveTo,end,tap,ring,drop,none,fill,fillAt,titles:TITLES,strip,refresh,bar,take,get layerFocused(){return layerFocus},get picked(){return picked},set picked(v){picked=v},get shape(){return shape},get dragging(){return !!drag},get cropping(){return !!crop},stopCrop(){crop=null;refresh()},get tapAt(){return tapAt},set tapAt(v){tapAt=v},active:id=>act.set(page().id,id)}};
})();
