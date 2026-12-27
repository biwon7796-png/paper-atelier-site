/* PA-TABLET-PEN-INPUT-01: pen, highlighter and eraser inside 기록 (writing-mode.js). Shown on tablets; on a phone the row
   appears once a pen touches it. A pen writes, fingers and palms only scroll. Blocks are never touched here: only page.ink
   changes. Tool, colour and width are kept for this visit only. */
(function(){
'use strict';
if(typeof document==='undefined'||!window.NBWritingMode||!window.NBInk||!window.NBEditStep)return;
const I=NBInk,M=NBWritingMode,canvas=$('canvas'),body=document.body,bar=$('wmBar');
const PEN=[['#1f2937','검정'],['#1d4ed8','파랑'],['#c81e1e','빨강'],['#15803d','초록'],['#7c4a1e','갈색']],MARK=[['#ffd83d','노랑'],['#8fe36b','연두'],['#ff8fbf','분홍'],['#7cc8ff','하늘'],['#ffb066','주황']];
const set={pen:{color:PEN[0][0],width:.4,colors:PEN,widths:[[.25,'가늘게'],[.4,'보통'],[.7,'굵게'],[1.2,'아주 굵게']]},marker:{color:MARK[0][0],width:5,colors:MARK,widths:[[3,'가늘게'],[5,'보통'],[8,'굵게']]}},RUB=2;
let picked=[],tool='text',finger=false,penSeen=false,lastPen=-1e9,live=null,dirty=false,since=0,timer=0,warned=false,told=0;
const now=()=>performance.now(),write=()=>M.on()&&M.mode==='write',draws=()=>write()&&['pen','marker','eraser','select'].includes(tool),busy=()=>write()&&tool!=='text';
const mk=(t,c,text,fn)=>{const e=el(t,c,text);if(t==='button'){e.type='button';if(fn)e.onclick=fn}return e};
/* ---------- the row of tools ---------- */
const row=mk('div','pen-row'),tools=mk('div','pen-tools'),opts=mk('div','pen-opts');row.id='penRow';tools.setAttribute('role','group');tools.setAttribute('aria-label','쓰기 도구');
const names=[['text','텍스트'],['pen','펜'],['marker','형광펜'],['eraser','지우개'],['select','선택'],['hand','손']],tabs=names.map(([k,l])=>{const b=mk('button','',l,()=>choose(k));b.dataset.pen=k;tools.append(b);return b});const go=d=>{const i=state.pages.indexOf(page())+d;if(live||!state.pages[i])return;flush();state.active=state.pages[i].id;selected=null;render();canvas.scrollTop=0},prev=mk('button','wm-icon','‹',()=>go(-1)),next=mk('button','wm-icon','›',()=>go(1)),where=mk('span','pen-where'),panels=mk('button','pen-panels','쪽·양식 목록',()=>wide(!body.classList.contains('pen-wide'))),nav=mk('div','pen-nav');prev.setAttribute('aria-label','이전 쪽');next.setAttribute('aria-label','다음 쪽');nav.append(prev,where,next,panels);row.append(tools,nav,opts);bar.insertBefore(row,bar.querySelector('.wm-hint'));
/* writing needs the paper large: the lists beside it step back until they are asked for or 디자인 is chosen */
function wide(v){if(body.classList.contains('pen-wide')===v)return;body.classList.toggle('pen-wide',v);panels.setAttribute('aria-pressed',String(!v));renderPaper()}
function pages(){const i=state.pages.indexOf(page());where.textContent=(i+1)+' / '+state.pages.length;prev.disabled=i<1;next.disabled=i>=state.pages.length-1}
function options(){opts.replaceChildren();const s=set[tool];
 if(s){const cs=mk('div','pen-set');cs.setAttribute('role','group');cs.setAttribute('aria-label','색');for(const [c,l] of s.colors){const b=mk('button','pen-color',null,()=>{s.color=c;options()});b.style.setProperty('--c',c);b.setAttribute('aria-label',l);b.setAttribute('aria-pressed',String(s.color===c));cs.append(b)}
  const own=el('input','pen-own');own.type='color';own.value=s.color;own.setAttribute('aria-label','다른 색 고르기');own.onchange=()=>{s.color=own.value;options()};cs.append(own);
  const ws=mk('div','pen-set');ws.setAttribute('role','group');ws.setAttribute('aria-label','굵기');for(const [w,l] of s.widths){const b=mk('button','pen-width',null,()=>{s.width=w;options()}),i=el('i');i.style.height=Math.max(1.5,Math.min(18,w*(tool==='pen'?6:2)))+'px';i.style.background=s.color;b.append(i);b.setAttribute('aria-label',l+' '+w+'mm');b.setAttribute('aria-pressed',String(s.width===w));ws.append(b)}opts.append(cs,ws)}
 if(tool==='eraser')opts.append(mk('button','pen-clear','이 쪽 필기 모두 지우기',clear));
 if(tool==='select'&&picked.length)opts.append(mk('span','pen-count','획 '+picked.length+'개'),mk('button','primary','글자로 바꾸기',convert),mk('button','','지우기',()=>{const gone=new Set(picked);picked=[];keep(page(),I.without(page().ink,gone));options()}),mk('button','','선택 해제',()=>{picked=[];renderPaper();options()}));
 if(set[tool]||tool==='eraser'||tool==='select'&&!picked.length){const f=mk('button','pen-finger','손가락으로 쓰기',()=>{finger=!finger;options()});f.setAttribute('aria-pressed',String(finger));opts.append(f)}
 opts.hidden=!opts.childElementCount;hint()}
const HINT={pen:'펜으로 종이에 바로 씁니다. 손가락은 화면만 움직입니다.',marker:'펜으로 칠합니다. 손가락은 화면만 움직입니다.',eraser:'닿은 획이 지워집니다. 글과 서식은 지워지지 않습니다.',select:'글자로 바꿀 손글씨를 펜으로 둘러 그리세요. 바꾸기 전까지 필기는 쓴 그대로 남습니다.',hand:'화면만 움직입니다. 눌러도 써지지 않습니다.'},BY_HAND='손가락으로 씁니다. 화면을 움직이려면 「손」을 고르세요.';
function hintText(){return write()&&tool==='text'&&penSeen?'칸을 누르고 입력창에 펜으로 쓰면 기기가 글자로 바꿉니다. 기기 설정에서 손글씨 입력이 켜져 있어야 합니다.':busy()?(finger&&draws()?BY_HAND:HINT[tool]):''}
function hint(){M.mark()}
function choose(k){if(live)stop(false);tool=k;if(picked.length){picked=[];renderPaper()}if(k!=='text')NBQuickText.close();for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.pen===k));body.classList.toggle('pen-on',k!=='text');if(k!=='text')wide(true);options()}
/* ---------- where a point is on the page ---------- */
const geo=()=>{const [w,h]=dimensions(),m=margins(state.pages.indexOf(page()));return {w,h,l:m.l,t:m.t,cw:w-m.l-m.r,ch:h-m.t-m.b}};
function spot(ev,L){const r=$('paper').getBoundingClientRect(),g=L.g,x=Math.min(g.w,Math.max(0,(ev.clientX-r.left)/r.width*g.w)),y=Math.min(g.h,Math.max(0,(ev.clientY-r.top)/r.height*g.h));return [(x-g.l)/L.k[0],(y-g.t)/L.k[1]]}
const sheet=()=>{const paper=$('paper');let s=paper.querySelector(':scope>.paper-ink');if(!s){s=I.layer(null,geo());paper.append(s)}return s};
const show=ink=>I.update(sheet(),ink,geo());
/* ---------- one stroke ---------- */
const onPaper=t=>t instanceof Element&&!!$('paper')?.contains(t);
function saw(ev){penSeen=true;lastPen=now();if(finger){finger=false;options()}if(!body.classList.contains('pen-seen'))body.classList.add('pen-seen')}
/* called by writing-mode.js for every press on the paper */
function press(ev){const pen=ev.pointerType==='pen';if(pen&&write())saw(ev);if(!draws())return;
 if(live){if(live.touch&&(pen||ev.pointerType==='touch'))stop(false);if(!pen)return;if(live)return}
 if(pen||ev.pointerType==='mouse'&&ev.button===0||ev.pointerType==='touch'&&finger&&now()-lastPen>600);else{if(ev.pointerType==='touch'&&!penSeen&&!finger&&now()-told>20000){told=now();toast('펜이 없으면 「손가락으로 쓰기」를 켜세요.')}return}
 const lasso=tool==='select';if(lasso&&!page().ink){toast('이 쪽에는 필기가 없습니다.');return}
 const p=page(),g=geo(),rub=!lasso&&(tool==='eraser'||pen&&(ev.button===5||ev.button===2||(ev.buttons&34)!==0)),s=set[tool],k=p.ink?I.scale(p.ink,g):[1,1];
 live={lasso,id:ev.pointerId,pen,touch:ev.pointerType==='touch',p,g,k,rub,ink:p.ink||null,pts:[],felt:null,mean:Math.sqrt(k[0]*k[1])};
 if(!rub&&!lasso)Object.assign(live,{t:tool==='marker'?'m':'p',color:s.color.toLowerCase(),width:Math.round(s.width/live.mean*1000)/1000});
 ev.preventDefault();getSelection()?.removeAllRanges();track(ev)}
function track(ev){const L=live;for(const e of (ev.type==='pointermove'&&ev.getCoalescedEvents?.().length?ev.getCoalescedEvents():[ev])){const q=spot(e,L),last=L.pts.at(-1);
  if(L.rub){const a=last||q;L.pts=[q];if(!L.ink)continue;const r=RUB/L.mean/Math.max(.5,Math.min(2,scale)),gone=I.hits(L.ink.s,a,q,r);if(gone.length){L.ink=I.without(L.ink,new Set(gone));L.changed=true}continue}
  if(last&&Math.hypot(q[0]-last[0],q[1]-last[1])<.04)continue;
  if(L.pen&&!L.lasso){const f=e.pressure>0?e.pressure:L.felt??.5;L.felt=L.felt==null?f:L.felt*.55+f*.45;q[2]=L.felt}L.pts.push(q)}
 if(!L.frame)L.frame=requestAnimationFrame(()=>{L.frame=0;if(live===L)draw(L)})}
function draw(L){if(page()!==L.p||!$('paper'))return;if(L.rub){if(L.changed)show(L.ink);return}
 const box=sheet().firstChild;if(!L.p.ink)box.setAttribute('transform','translate('+L.g.l+' '+L.g.t+')');if(!L.node||L.node.parentNode!==box){L.node=document.createElementNS('http://www.w3.org/2000/svg','g');box.append(L.node)}
 if(L.lasso){L.node.replaceChildren(dash('path',{d:'M'+L.pts.map(q=>q[0].toFixed(2)+' '+q[1].toFixed(2)).join('L')}));return}
 const s={t:L.t,c:L.color,w:L.width};L.node.replaceChildren(...(L.t==='m'?[{c:s.c,w:s.w,o:.42,d:I.lines(L.pts,s.w).map(l=>l.d).join('')}]:I.lines(L.pts,s.w).map(l=>({c:s.c,w:l.w,o:1,d:l.d}))).map(I.pathNode))}
function stop(ok){const L=live;if(!L)return;live=null;cancelAnimationFrame(L.frame);L.node?.remove();if(L.pen)lastPen=now();if(page()!==L.p)return;
 if(L.lasso){if(ok){const b=L.pts,far=Math.max(...b.map(q=>Math.hypot(q[0]-b[0][0],q[1]-b[0][1])));picked=far<2?I.hits(L.p.ink.s,b[0],b[0],1.5).slice(-1):I.inside(L.p.ink.s,b);if(!picked.length&&far>=2)toast('둘러싼 손글씨가 없습니다.')}drawPicked();options();return}
 if(L.rub){if(!L.changed)return;if(ok)keep(L.p,L.ink);else show(L.p.ink||null);return}
 if(!ok||!L.pts.length)return;if((L.p.ink?.s.length||0)>=I.MAX){toast('한 쪽에 쓸 수 있는 필기 양을 넘었습니다.');return}
 keep(L.p,I.add(L.p.ink||null,I.stroke({tool:L.t,color:L.color,width:L.width,points:L.pts}),[L.g.cw,L.g.ch]))}
/* one stroke = one step of 실행 취소 at once; the browser storage is written when the pen rests, so writing never waits for it */
function keep(p,ink){if(ink)p.ink=ink;else delete p.ink;show(p.ink||null);NBEditStep();if(!dirty){dirty=true;since=now()}clearTimeout(timer);timer=setTimeout(flush,now()-since>4000?0:500)}
function flush(){if(!dirty)return;clearTimeout(timer);dirty=false;if(save())warned=false;else if(!warned){warned=true;storageWarning()}}
function clear(){const p=page();if(!p.ink){toast('이 쪽에는 필기가 없습니다.');return}keep(p,null);toast('필기를 지웠습니다. ↶로 되돌릴 수 있습니다.')}
/* ---------- handwriting to words ----------
   Writing with the pen tool is kept as it is. Words come about in two ways only: the device's own handwriting input in the
   text sheet, or here, for strokes the person has chosen. The browser's recogniser reads them when it knows Korean, otherwise
   ink-reader.js does, on this device; nothing is sent anywhere. The strokes stay in the text box and can come back. */
function dash(t,a){const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const [k,v] of Object.entries({fill:'#2c75c814',stroke:'#2c75c8','stroke-width':.35,'stroke-dasharray':'1.4 1',...a}))e.setAttribute(k,v);return e}
function drawPicked(){document.querySelector('#paper .pen-picked')?.remove();const ink=page().ink;picked=ink?picked.filter(s=>ink.s.includes(s)):[];if(!picked.length)return;const [a,b,c,d]=I.bounds(picked);const r=dash('rect',{class:'pen-picked',x:a-1,y:b-1,width:c-a+2,height:d-b+2,rx:1});sheet().firstChild.append(r)}
function picture(list){const [a,b,c,d]=I.bounds(list),w=c-a+4,h=d-b+4,k=Math.min(12,1600/w,1200/h),cv=el('canvas');cv.width=Math.ceil(w*k);cv.height=Math.ceil(h*k);const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.scale(k,k);I.paint(x,{v:1,box:[1,1],s:list},{l:2-a,t:2-b,cw:1,ch:1});const im=el('img','pen-source');im.src=cv.toDataURL('image/png');im.alt='원본 손글씨';return im}
async function reader(){if(typeof navigator.createHandwritingRecognizer!=='function'||typeof HandwritingStroke!=='function')return null;for(const languages of [['ko','en'],['ko'],['en']])try{const r=await navigator.createHandwritingRecognizer({languages});if(r)return {r,languages}}catch{}return null}
async function read(list){const k=await reader();if(!k)return null;const out=[];try{for(const row of I.rows(list.filter(s=>s.t==='p'))){const d=k.r.startDrawing({recognitionType:'text',inputType:'stylus',alternatives:3});for(const s of row.s){const q=new HandwritingStroke();for(const [x,y] of I.decode(s))q.addPoint({x:x*10,y:y*10});d.addStroke(q)}const got=await d.getPrediction();d.clear?.();out.push((got||[]).map(g=>g.text).filter(Boolean))}}catch{return {languages:k.languages,rows:null}}finally{try{k.r.finish()}catch{}}return {languages:k.languages,rows:out}}
async function convert(){const p=page(),list=picked.slice();if(!list.length)return;const box=openStudio('손글씨를 글자로 바꾸기','원본 손글씨는 글상자가 보관합니다. 언제든 되돌릴 수 있습니다.',false),say=mk('p','pen-say','글씨를 읽고 있습니다.'),pickRow=mk('div','pen-guess'),ta=el('textarea','pen-words');say.setAttribute('role','status');ta.rows=Math.min(8,Math.max(3,I.rows(list).length+1));ta.dir='auto';ta.spellcheck=false;ta.setAttribute('aria-label','바꿀 글자');let guess='';
 const go=mk('button','primary','글상자로 바꾸기',()=>{const t=ta.value.replace(/\r\n?/g,'\n').trim();if(!t){toast('바꿀 글자를 적어 주세요.');ta.focus();return}go.disabled=true;make(p,list,t).then(done=>{if(done&&ta.isConnected)closeStudio()}).finally(()=>{go.disabled=false})}),acts=mk('div','studio-actions');acts.append(go);const from=mk('a','pen-credit','글씨 인식 모델 출처: korean-handwriting-rec, AI 허브(aihub.or.kr)');from.href='hand/NOTICE.txt';from.target='_blank';from.rel='noopener';box.append(picture(list),say,pickRow,ta,acts,from);dialog.draft=()=>!!ta.value.trim()&&ta.value!==guess;ta.focus();
 const show=(t,note)=>{guess=t;if(!ta.value)ta.value=t;say.textContent='읽은 글자입니다. 원본과 비교해 틀린 곳을 고친 뒤 바꾸세요.'+(note||'');if(/[^\n]\n[^\n]/.test(t))pickRow.append(mk('button','','줄 이어 붙이기',()=>{const same=ta.value===guess;ta.value=NBInkReader.flow(ta.value);if(same)guess=ta.value;ta.focus()}))};
 const r=await read(list);if(!ta.isConnected)return;if(r?.languages.includes('ko')&&r.rows?.some(x=>x.length)){show(r.rows.map(x=>x[0]||'').join('\n'));if(r.rows.length===1)for(const t of r.rows[0].slice(0,3))pickRow.append(mk('button','',t,()=>{ta.value=t;ta.focus()}));return}
 const hand=' 위 글씨를 보며 아래 칸에 적으셔도 됩니다.';if(!NBInkReader.able()){say.textContent='이 브라우저에서는 글씨를 읽을 수 없습니다.'+hand;return}
 try{const a=await NBInkReader.read(list,(got,want)=>{if(ta.isConnected)say.textContent=got<want?'글씨 읽는 기능을 준비하고 있습니다. '+Math.floor(got/want*100)+'% (처음 한 번 약 30MB를 받고, 다음부터는 오프라인에서도 됩니다)':'글씨를 읽고 있습니다.'});if(!ta.isConnected)return;
  if(a.text)show(a.text,a.doubt.length?' 특히 볼 곳: '+a.doubt.slice(0,8).join(', '):'');else say.textContent='글씨를 찾지 못했습니다.'+hand}
 catch(e){if(ta.isConnected)say.textContent=(navigator.onLine===false?'인터넷에 연결되어 있지 않아 글씨 읽는 기능을 받지 못했습니다. 연결된 곳에서 한 번 쓰면 다음부터는 오프라인에서도 됩니다.':'글씨를 읽지 못했습니다. 잠시 뒤 다시 눌러 주세요.')+hand}}
/* the words take the look of the place they were written on, or of the last text box of the page */
const LOOK=['font','family','color','align','bold','leading','textLineHeight','tracking'];
/* the box is as large as its words: measured as the screen sets them and as the PDF draws them (their Korean serif differs),
   whichever is larger, plus the usual inner margin of a text box (2 mm) */
const PAD=2,SPARE=.4;
function stage(p,q){const host=el('div');host.style.cssText='position:fixed;left:-20000px;top:0;visibility:hidden';const paper=createPaper({...p,blocks:[q],ink:undefined,texture:null,paperAsset:null,backgroundImage:null},state.pages.indexOf(p),false);paper.removeAttribute('id');host.append(paper);document.body.append(host);return {host,n:paper.querySelector('.block'),room:paper.querySelector('.content')}}
function size(p,q,most,g){const {host,n,room}=stage(p,q);try{const k=g.cw/room.getBoundingClientRect().width,pad=(q.padding??PAD)*2,r=document.createRange();r.selectNodeContents(n);Object.assign(n.style,{height:'auto',textAlign:'left',width:'max-content',maxWidth:most+'mm'});
 const box=r.getBoundingClientRect(),ink=NBCommercial.textSize(q,p,most-pad);let w=Math.min(most,Math.max(box.width*k,ink.w)+pad+SPARE);const tall=()=>n.getBoundingClientRect().height*k,h=tall();n.style.width=w+'mm';if(tall()>h+.1)n.style.width=(w=most)+'mm';
 return {w,h:Math.max(tall(),NBCommercial.textSize(q,p,w-pad).h+pad)+SPARE/2}}finally{host.remove()}}
/* start: where the words begin and what they stood on, mm in the writing area. The left top corner stays; the box ends before
   the page, the area it is in and its neighbours, and moves up only if it would lie on what is below. */
function fitter(p,q,start){const g=geo(),mm=z=>[z.x*g.cw/100,z.y*g.ch/100,(z.x+z.w)*g.cw/100,(z.y+z.h)*g.ch/100],[pw,ph]=dimensions(),m=margins(state.pages.indexOf(p)),scoped=z=>z.decoration&&NBDecoration.scopeBox(z.decoration,pw,ph,m),cross=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
 const others=p.blocks.filter(z=>z.id!==q.id&&!z.hidden&&!scoped(z)),own=new Set(q.inkSource?.s),[sx,sy]=p.ink?I.scale(p.ink,g):[1,1],near=[...others.map(mm),...(p.ink?.s||[]).filter(s=>s.t==='p'&&!own.has(s)).map(s=>{const b=I.bounds([s]);return [b[0]*sx,b[1]*sy,b[2]*sx,b[3]*sy]})].filter(r=>!cross(r,start));
 const cx=(start[0]+start[2])/2,cy=(start[1]+start[3])/2,home=others.filter(z=>NBWriting.writable(z)&&!z.inkSource).map(mm).find(r=>cx>=r[0]&&cx<=r[2]&&cy>=r[1]&&cy<=r[3]&&start[2]<=r[2]+1),pad=q.padding??PAD,least=2*pad+NBTextSpacing.layout(q,p).font*1.3,x=clamp(start[0]-pad,0,Math.max(0,g.cw-least)),top=Math.max(0,start[1]-pad);
 return ()=>{let right=Math.min(g.cw,home?home[2]:g.cw),y=top,s;const over=r=>r[0]<x+s.w-pad&&r[2]>x+pad;
  for(let i=0;i<4;i++){s=size(p,q,Math.max(least,right-x),g);const side=near.filter(r=>r[0]>=start[2]-.5&&r[0]<x+s.w-pad&&r[1]<y+s.h-pad&&r[3]>y+pad);if(!side.length)break;right=Math.min(...side.map(r=>r[0]))}
  const floor=Math.min(g.ch,...near.filter(r=>r[1]>=start[3]-.5&&over(r)).map(r=>r[1]+pad)),need=y+s.h-floor;if(need>0){const roof=Math.max(0,...near.filter(r=>r[3]<=start[1]+.5&&over(r)).map(r=>r[3]-pad));y-=Math.min(need,Math.max(0,y-roof))}
  const h=Math.min(s.h,g.ch-y);Object.assign(q,{x:x/g.cw*100,y:y/g.ch*100,w:s.w/g.cw*100,h:h/g.ch*100});return y+s.h<=floor+.1}}
/* a box still as it was fitted goes on fitting while its words are corrected; one that was given another size is left alone */
function refit(q){if(!q?.inkSource||!q.text)return null;const p=page(),g=geo(),pad=q.padding??PAD,t={...q},at=[q.x*g.cw/100+pad,q.y*g.ch/100+pad,(q.x+q.w)*g.cw/100-pad,(q.y+q.h)*g.ch/100-pad];fitter(p,t,at)();return Math.abs(t.w-q.w)*g.cw<60&&Math.abs(t.h-q.h)*g.ch<60&&Math.abs(t.y-q.y)*g.ch<60?fitter(p,q,at):null}
/* letters of a web font arrive in parts: have those of these words before measuring */
async function lettersOf(p,q){const {host,n}=stage(p,q);try{const c=getComputedStyle(n);await Promise.race([document.fonts.load(c.fontWeight+' 16px '+c.fontFamily,q.text),new Promise(r=>setTimeout(r,2000))])}catch{}finally{host.remove()}}
async function make(p,list,text){const gone=()=>page()!==p||!p.ink||!list.every(s=>p.ink.s.includes(s));if(gone()){toast('그사이 필기가 바뀌었습니다. 다시 골라 주세요.');return false}if(p.blocks.length>=500){toast('영역은 최대 500개까지 추가할 수 있습니다.');return false}
 const g=geo(),[sx,sy]=I.scale(p.ink,g),[a,b0,c,d]=I.bounds(list),start=[a*sx,b0*sy,c*sx,d*sy],cx=(start[0]+start[2])/2/g.cw*100,cy=(start[1]+start[3])/2/g.ch*100,under=p.blocks.find(q=>NBWriting.writable(q)&&!q.inkSource&&q.type!=='table'&&cx>=q.x&&cx<=q.x+q.w&&cy>=q.y&&cy<=q.y+q.h),like=under||p.blocks.findLast(q=>q.type==='text'&&q.text&&!q.hidden&&!q.decoration);
 const q=b('text',0,0,50,10,'',text);for(const k of LOOK)if(like&&like[k]!=null)q[k]=like[k];q.inkSource={v:1,box:p.ink.box,s:list};await lettersOf(p,q);if(gone()){toast('그사이 필기가 바뀌었습니다. 다시 골라 주세요.');return false}
 const free=fitter(p,q,start)();NBEditStep();p.blocks.push(q);const rest=I.without(p.ink,new Set(list));if(rest)p.ink=rest;else delete p.ink;picked=[];render();options();toast('글상자로 바꿨습니다. 원본은 「손글씨로 되돌리기」로 돌아옵니다.'+(free?'':' 글이 길어 아래 내용과 겹치거나 쪽을 넘칠 수 있으니 「디자인」에서 확인해 주세요.'));return true}
function restore(id){const p=state.pages.find(p=>p.blocks.some(q=>q.id===id)),q=p?.blocks.find(q=>q.id===id);if(!q?.inkSource)return;p.ink=I.join(p.ink||null,q.inkSource);p.blocks=p.blocks.filter(x=>x!==q);if(selected===id)selected=null;render();toast('원본 손글씨로 되돌렸습니다. ↶로 취소할 수 있습니다.')}
/* in the text sheet: the original beside the words, and the way back */
function source(s,q){s.querySelector('.pen-orig')?.remove();if(!q?.inkSource)return;const o=mk('div','pen-orig');o.append(picture(q.inkSource.s),mk('button','','손글씨로 되돌리기',()=>{const id=q.id;NBQuickText.close(true);restore(id)}));s.ta.before(o)}
/* ---------- events ---------- */
/* a second finger, also beside the paper, means scrolling or zooming */
addEventListener('pointerdown',ev=>{if(live?.touch&&ev.pointerId!==live.id)stop(false)},true);
const mine=ev=>live&&ev.pointerId===live.id;
addEventListener('pointermove',ev=>{if(mine(ev)){track(ev);if(live.pen)lastPen=now()}},true);
addEventListener('pointerup',ev=>{if(mine(ev)){track(ev);stop(true)}},true);
/* a pen that the system interrupts keeps what is written; a finger does not */
addEventListener('pointercancel',ev=>{if(mine(ev))stop(live.pen)},true);
/* near the screen a pen already announces itself: then nothing on the paper may scroll, not even under a resting palm */
for(const t of ['pointerover','pointermove'])canvas.addEventListener(t,ev=>{if(ev.pointerType==='pen'&&!ev.buttons&&write()){if(!penSeen)saw(ev);if(draws()){lastPen=now();canvas.style.touchAction='none'}}});
canvas.addEventListener('pointerleave',ev=>{if(ev.pointerType==='pen')canvas.style.touchAction=''});
/* without that announcement (most iPads) the first touch decides: pen and palm do not scroll, a finger does */
canvas.addEventListener('touchstart',ev=>{if(!draws()||!onPaper(ev.target)||!ev.cancelable)return;const t=ev.changedTouches[0];if(t.touchType==='stylus'||live||now()-lastPen<600||Math.max(t.radiusX||0,t.radiusY||0)>32)ev.preventDefault()},{passive:false});
canvas.addEventListener('touchmove',ev=>{if(live&&ev.cancelable)ev.preventDefault()},{passive:false});
canvas.addEventListener('contextmenu',ev=>{if(busy()&&onPaper(ev.target))ev.preventDefault()});
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(live)stop(live.pen);flush()}});
const baseSave=save;save=function(){dirty=false;clearTimeout(timer);return baseSave()};
const baseRender=renderPaper;renderPaper=function(){baseRender();pages();drawPicked()};
window.NBPen={source,restore,refit,press,busy,hintText,flush,choose,get tool(){return tool},get seen(){return penSeen}};
choose('text');
})();
