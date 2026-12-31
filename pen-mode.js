/* PAPER-MERGE-WIRED */
/* PA-TABLET-PEN-INPUT-01: pen, highlighter and eraser inside 기록 (writing-mode.js). Shown on tablets; on a phone the row
   appears once a pen touches it. A pen writes, fingers and palms only scroll. Blocks are never touched here: only page.ink
   changes. Tool, colour and width are kept for this visit only.
   PA-DESKTOP-PEN-DRAWING-01: on a computer (M.desk) the same tools take a pen tablet; the mouse draws only when asked to.
   PA-PEN-DYNAMIC-RANGE-AND-FOCUS-MODE-01: width by pressure alone, and the paper alone on the screen.
   PA-ART-OBJECT-LAYER-STUDIO-INTEGRATION-01: choosing, objects, layers and pictures are in art-tools.js (art). */
(function(){
'use strict';
if(typeof document==='undefined'||!window.NBWritingMode||!window.NBInk||!window.NBEditStep)return;
const I=NBInk,M=NBWritingMode,canvas=$('canvas'),body=document.body,bar=$('wmBar');
const PEN=[['#1f2937','검정'],['#1d4ed8','파랑'],['#c81e1e','빨강'],['#15803d','초록'],['#7c4a1e','갈색']],MARK=[['#ffd83d','노랑'],['#8fe36b','연두'],['#ff8fbf','분홍'],['#7cc8ff','하늘'],['#ffb066','주황']],FILL=[['#3b82f6','파랑'],['#ef4444','빨강'],['#22c55e','초록'],['#eab308','노랑'],['#1f2937','검정']];
const set={pen:{color:PEN[0][0],width:.4,opacity:1,colors:PEN,widths:[[.25,'가늘게'],[.4,'보통'],[.7,'굵게'],[1.2,'아주 굵게']]},marker:{color:MARK[0][0],width:5,opacity:1,colors:MARK,widths:[[3,'가늘게'],[5,'보통'],[8,'굵게']]},fill:{color:FILL[0][0],opacity:1,none:false,rule:'nonzero',colors:FILL}},eraser={size:2,opacity:1};
let tool='text',finger=false,mouse=false,pan=null,penSeen=false,lastPen=-1e9,live=null,dirty=false,since=0,timer=0,warned=false,told=-1e9,autoClose=true,recentColors=[],recentBrushes=[],favoriteBrushes=[],customBrushPresets=[],eyedropper=null;
const now=()=>performance.now(),write=()=>M.on()&&M.mode==='write',draws=()=>write()&&['pen','marker','fill','eraser','select'].includes(tool),busy=()=>write()&&tool!=='text';
const mk=(t,c,text,fn)=>{const e=el(t,c,text);if(t==='button'){e.type='button';if(fn)e.onclick=fn}return e};
/* ---------- the row of tools ---------- */
const row=mk('div','pen-row'),tools=mk('div','pen-tools'),opts=mk('div','pen-opts');row.id='penRow';tools.setAttribute('role','group');tools.setAttribute('aria-label','쓰기 도구');
const names=[['text','텍스트'],['pen','펜'],['marker','형광펜'],['fill','채우기'],['eraser','지우개'],['select','선택'],['hand','손']],tabs=names.map(([k,l])=>{const b=mk('button','',l,()=>choose(k));b.dataset.pen=k;tools.append(b);return b});const go=d=>{const i=state.pages.indexOf(page())+d;if(live||!state.pages[i])return;if(focused()){creativeJump(state.pages[i].id);return}flush();state.active=state.pages[i].id;selected=null;render();canvas.scrollTop=0},prev=mk('button','wm-icon','‹',()=>go(-1)),next=mk('button','wm-icon','›',()=>go(1)),where=mk('span','pen-where'),panels=mk('button','pen-panels','쪽·양식 목록',()=>wide(!body.classList.contains('pen-wide'))),nav=mk('div','pen-nav');prev.setAttribute('aria-label','이전 쪽');next.setAttribute('aria-label','다음 쪽');nav.append(prev,where,next,panels);row.append(tools,nav,opts);bar.insertBefore(row,bar.querySelector('.wm-hint'));
/* writing needs the paper large: the lists beside it step back until they are asked for or 디자인 is chosen */
function wide(v){if(body.classList.contains('pen-wide')===v)return;body.classList.toggle('pen-wide',v);panels.setAttribute('aria-pressed',String(!v));renderPaper()}
function pages(){const i=state.pages.indexOf(page());where.textContent=(i+1)+' / '+state.pages.length;prev.disabled=i<1;next.disabled=i>=state.pages.length-1}
const big=mk('button','pen-focus-btn','집중 드로잉',()=>focus(true));big.title='종이만 크게 놓고 그리기';tools.after(big);
function options(){opts.replaceChildren();const s=set[tool];if(s&&tool!=='fill')last=tool;
 if(tool==='fill'){const fs=set.fill;opts.append(colours(fs,()=>{fs.none=false;addRecentColor(fs.color);options()}),on(btn('pen-nofill','채우기 없음',()=>{fs.none=!fs.none;options()}),fs.none),inlineSlider('투명도',0,100,5,Math.round(fs.opacity*100),v=>v+'%',v=>{fs.opacity=+v/100}),eyedropBtn(c=>{fs.color=c;fs.none=false;options()}))}
 else if(s){const bm=btn('pen-brush-lib-btn',activeMaterial?'화구: '+(NBPaper.C.brushes.find(x=>x.id===activeMaterial.id)?.name||'화구'):'전문 화구',()=>show_('brush',bm));bm.setAttribute('aria-haspopup','dialog');bm.setAttribute('aria-expanded','false');if(activeMaterial)bm.classList.add('is-active');const sz=btn('pen-size-pill',(s.width>=10?Math.round(s.width):Number(s.width).toFixed(2))+'mm',()=>show_('brush',sz));sz.title='브러시 크기 조절 (0.05~'+maxBrushWidth()+'mm)';opts.append(bm,colours(s,()=>{addRecentColor(s.color);options()}),widths(tool,options),sz,inlineSlider('투명도',5,100,5,Math.round((s.opacity??1)*100),v=>v+'%',v=>{s.opacity=v/100}),eyedropBtn(c=>{s.color=c;options()}),on(btn('pen-autoclose','자동 닫힘',()=>{autoClose=!autoClose;keepPrefs();options()}),autoClose));if(tool==='pen'||tool==='marker'){const b=btn('pen-press-btn','필압',()=>show_('press',b));b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');opts.append(b)}}
 if(tool==='eraser')opts.append(inlineSlider('크기',.5,20,.5,eraser.size,v=>Number(v).toFixed(1)+'mm',v=>{eraser.size=+v}),inlineSlider('지우기 강도',10,100,5,Math.round(eraser.opacity*100),v=>v+'%',v=>{eraser.opacity=v/100}),mk('button','pen-clear',clearName(),clear));
 if(tool==='select'&&art.picked.length)opts.append(...chosen());
 if(s||tool==='eraser'||!M.desk&&tool==='select'&&!art.picked.length)opts.append(byHand(options));
 dockNow();art.bar();syncBrushPanel();
 opts.hidden=!opts.childElementCount;hint()}
const HINT={pen:'펜으로 종이에 바로 씁니다. 손가락은 화면만 움직입니다.',marker:'펜으로 칠합니다. 손가락은 화면만 움직입니다.',fill:'닫힌 도형을 누르면 선택한 색으로 채웁니다.',eraser:'닿은 획이 지워집니다. 글과 서식은 지워지지 않습니다.',select:'펜으로 둘러 그리거나 눌러 고르세요. 옮기고 크기를 바꾸거나 글자로 바꿀 수 있습니다. 원본은 남습니다.',hand:'화면만 움직입니다. 눌러도 써지지 않습니다.'},BY_HAND='손가락으로 씁니다. 화면을 움직이려면 「손」을 고르세요.';
const DESK={pen:'펜으로 바로 쓰고 그립니다. 펜 옆 버튼을 누른 채 긋거나 펜 뒤쪽 지우개를 대면 지워집니다.',marker:'펜으로 칠합니다.',fill:'닫힌 도형을 클릭하면 선택한 색으로 채웁니다.',eraser:HINT.eraser,select:'펜이나 마우스로 둘러 그리거나 눌러 고르세요. 옮기고 크기를 바꾸거나 글자로 바꿀 수 있습니다. 원본은 남습니다.',hand:'끌어서 화면을 움직입니다. 눌러도 써지지 않습니다.'};
function hintText(){if(M.desk)return busy()?DESK[tool]+(mouse&&draws()&&tool!=='select'?' 마우스로도 됩니다.':''):'';return write()&&tool==='text'&&penSeen?'칸을 누르고 입력창에 펜으로 쓰면 기기가 글자로 바꿉니다. 기기 설정에서 손글씨 입력이 켜져 있어야 합니다.':busy()?(finger&&draws()?BY_HAND:HINT[tool]):''}
function hint(){M.mark()}
function choose(k,stay){if(eyedropper)stopEyedropper();if(live)stop(false);shut();tool=k;if(art.picked.length&&!stay)art.none();if(k!=='text')NBQuickText.close();for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.pen===k));body.classList.toggle('pen-on',k!=='text');body.classList.toggle('pen-hand',k==='hand');if(k!=='text')wide(true);options()}
/* ---------- pressure (PA-PEN-DYNAMIC-RANGE-01) ----------
   A pen with pressure takes its width from the hand alone, from thin to thick; the chosen width is for a mouse, a finger and
   a pen without pressure. raw -> 0..1 within what this pen really gives (lo, hi) -> curve -> a place between thin and thick
   by ratio (NBInk.widthAt). The three feels differ in the curve only, so each reaches both ends. Kept in nb-ux. */
const CURVE={soft:.38,standard:.6,firm:1},FEELS=[['soft','부드럽게'],['standard','표준'],['firm','단단하게']],TARGETS=[['size','크기'],['opacity','투명도'],['both','크기+투명도'],['none','적용 안 함']],EVEN={lo:.02,hi:.8,thin:.1,thick:8,target:'size',minRatio:.15,minOpacity:.15},feel={v:2,mode:'standard',...EVEN};
const WIDE_MODES=new Set(['watercolor','oil','acrylic','oriental','charcoal','pastel','crayon']);
const pageShortSide=()=>{const [w,h]=dimensions();return Math.min(w,h)};
const maxBrushWidth=()=>Math.min(I.MAX_W,Math.max(150,Math.round(pageShortSide()*1.5)));
const r2w=v=>Math.round(v*100)/100;
let diagHud=null,diagOn=false;
try{const ux=JSON.parse(localStorage.getItem('nb-ux')||'{}'),v=ux.penPressure||{},n=Number.isFinite;
 if(v&&Object.keys(v).length&&!v.v){
  if(v.mode==='soft')feel.mode='standard';
  else if(v.mode==='standard')feel.mode='firm';
  else if(v.mode==='firm'){feel.mode='firm';feel.gamma=1.7}
 }else if(Object.hasOwn(CURVE,v.mode)){feel.mode=v.mode;if(n(v.gamma)&&v.gamma>=.2&&v.gamma<=3)feel.gamma=v.gamma}
 if(n(v.lo)&&n(v.hi)&&v.lo>=0&&v.hi<=1&&v.hi-v.lo>=.1)Object.assign(feel,{lo:v.lo,hi:v.hi});
 if(n(v.thin)&&n(v.thick)&&v.thin>=.1&&v.thin<=1&&v.thick>v.thin&&v.thick<=8)Object.assign(feel,{thin:v.thin,thick:v.thick});
 if(['size','opacity','both','none'].includes(v.target))feel.target=v.target;
 if(n(v.minRatio)&&v.minRatio>=.05&&v.minRatio<=1)feel.minRatio=v.minRatio;
 if(n(v.minOpacity)&&v.minOpacity>=.05&&v.minOpacity<=1)feel.minOpacity=v.minOpacity;
 if(typeof ux.autoClose==='boolean')autoClose=ux.autoClose;
 if(Array.isArray(ux.recentColors))recentColors=ux.recentColors.filter(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)).map(c=>c.toLowerCase()).slice(0,12);
 if(Array.isArray(ux.recentBrushes))recentBrushes=ux.recentBrushes.filter(x=>x&&typeof x.id==='string'&&typeof x.preset==='string').slice(0,8);
 if(Array.isArray(ux.favoriteBrushes))favoriteBrushes=ux.favoriteBrushes.filter(id=>typeof id==='string').slice(0,15);
 if(Array.isArray(ux.customBrushPresets))customBrushPresets=ux.customBrushPresets.filter(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&NBPaper.validBrush(x.brush)).slice(0,24)}catch{}
const keepPrefs=()=>{try{localStorage.setItem('nb-ux',JSON.stringify({...JSON.parse(localStorage.getItem('nb-ux')||'{}'),penPressure:{...feel,v:2},autoClose,recentColors,recentBrushes,favoriteBrushes,customBrushPresets}))}catch{}};
const keepFeel=keepPrefs;
function addRecentColor(hex){if(typeof hex!=='string'||!/^#[0-9a-f]{6}$/i.test(hex))return;const c=hex.toLowerCase();recentColors=[c,...recentColors.filter(x=>x!==c)].slice(0,12);keepPrefs()}
function addRecentBrush(b){if(!b?.id||!b?.preset)return;recentBrushes=[{id:b.id,preset:b.preset},...recentBrushes.filter(x=>!(x.id===b.id&&x.preset===b.preset))].slice(0,8);keepPrefs()}
function selectMaterialBrush(b,close=true,widthMm=null){if(!NBPaper.validBrush(b))return;activeMaterial=NBPaper.clone(b);addRecentBrush(activeMaterial);const k=b.id==='PA-BR-09'?'marker':'pen';const targetW=Number.isFinite(widthMm)?widthMm:Math.round(b.size/3.78*100)/100;set[k].width=clamp(r2w(targetW),.05,maxBrushWidth());if(Number.isFinite(b.opacity))set[k].opacity=clamp(Math.round(b.opacity*20)/20,.05,1);if(close)shut();if(tool!==k)choose(k);else options()}
const place=(raw,F=feel)=>Math.pow(clamp((raw-F.lo)/(F.hi-F.lo),0,1),F.gamma??CURVE[F.mode]);
/* a pen that has no pressure says 0.5 (or 0) all the time: until it says anything else, its width stays the chosen one */
let presses=false,readout=null,lastRead='';
function sense(H,e){const p=e.pressure;if(p>0&&p!==.5){presses=true;H.pressureSeen=true}if(p>0)H.felt=H.felt==null?p:H.felt*.25+p*.75;H.raw=p;return place(H.felt??.5,H.pressurePrefs)}
function rangeFor(widthMm,mat,F=feel){
 if(F.target==='none'||F.target==='opacity')return null;
 /* keep the original 0.1-8mm handwriting dynamic range only for default fine vector pen (no material, <=1.5mm) */
 if(!mat&&widthMm<=1.5)return [F.thin,F.thick];
 if(F.minRatio>=.99)return null;
 const minW=Math.max(.05,r2w(widthMm*F.minRatio));
 const maxW=Math.min(I.MAX_W,Math.max(minW+.05,r2w(widthMm)));
 return maxW>minW?[minW,maxW]:null;
}
/* Shared stroke setup, with the chosen brush, material and page surface frozen for this stroke. */
function brushStroke(k,p,mean=1){const s=set[k],material=activeMaterial&&NBPaper.C.brushes.find(b=>b.id===activeMaterial.id)?.mode==='highlighter'===(k==='marker')?NBPaper.clone(activeMaterial):null,F={...feel},wide=rangeFor(s.width,material,F);return {material,surface:p.ink?.paper?.future?NBPaper.clone(NBPaper.effective(p.ink.paper.future)):null,t:k==='marker'?'m':'p',color:s.color.toLowerCase(),width:Math.max(.05,Math.min(I.MAX_W,Math.round(s.width/mean*1000)/1000)),opacity:s.opacity??1,pressurePrefs:F,pressureSeen:false,felt:null,wide,range:wide&&Math.min(I.MAX_W,wide[1]/mean)>Math.max(.02,wide[0]/mean)?[Math.max(.02,wide[0]/mean),Math.min(I.MAX_W,wide[1]/mean)]:null}}
function setDiagnostics(v){diagOn=!!v;if(diagOn){if(!diagHud){diagHud=mk('output','pen-diag-hud','진단 대기 중 (실제 노트에 펜·마우스로 그어 보세요)');body.append(diagHud)}diagHud.hidden=false}else if(diagHud)diagHud.hidden=true}
if(location.search.includes('diag=1'))setDiagnostics(true);
function tellSaved(st,ptrType){if(!diagOn||!diagHud||!st)return;const ps=I.parts([st]).map(p=>p.w).filter(Number.isFinite),lo=ps.length?Math.min(...ps):st.w,hi=ps.length?Math.max(...ps):st.w;diagHud.textContent=`[저장완료/${ptrType}] s.w=${st.w}mm s.r=${st.r?st.r.join('~')+'mm':'없음'} s.f=${st.f?st.f.length+'점':'없음'} | 렌더굵기=${lo.toFixed(2)}~${hi.toFixed(2)}mm | o=${st.o??1} af=${st.af?st.af.length+'점':'없음'}`}
function tell(H,width,ptrType='pen'){const corr=place(H.felt??.5,H.pressurePrefs),hasR=!!H.range,finalW=H.pressureSeen&&hasR?I.widthAt(width,corr,H.range):width;lastRead=H.pressureSeen?'원본 '+Math.round((H.raw||H.felt||0)*100)+'% · 보정 '+Math.round(corr*100)+'% · 굵기 '+finalW.toFixed(2)+'mm':'필압 없음 · 굵기 '+width.toFixed(2)+'mm';if(readout?.isConnected)readout.textContent=lastRead;if(diagOn&&diagHud){diagHud.textContent=`[${ptrType}] raw=${(H.raw??0).toFixed(2)} corr=${corr.toFixed(2)} | 설정=${width.toFixed(2)}mm | 적용=${feel.target} min=${Math.round(feel.minRatio*100)}% alphaMin=${Math.round(feel.minOpacity*100)}% | 범위=${hasR?H.range.map(v=>v.toFixed(2)).join('~')+'mm':'고정'} -> 최종=${finalW.toFixed(2)}mm`}}
/* what is drawn, on the page and in the trial field alike */
const finished=L=>{const F=L.pressurePrefs??feel,detected=L.pen&&L.pressureSeen&&L.pts.every(q=>q[2]!=null),useSize=detected&&!!L.range&&(F.target==='size'||F.target==='both'),useAlpha=detected&&(F.target==='opacity'||F.target==='both'),pts=L.pts.map(q=>[q[0],q[1],useSize?q[2]:null,useAlpha?F.minOpacity+(1-F.minOpacity)*q[2]:null]);return {...I.stroke({tool:L.t,color:L.color,width:L.width,points:pts,range:useSize?L.range:null,opacity:L.opacity??1,closed:!!L.willClose}),...(L.material?{b:L.material}:{}),...(L.surface?{sf:L.surface}:{})}};
/* one press for mouse, finger and pen: a real pen slips a little, and then the browser sends no click */
function tap(b,fn){let at=-1e9,down=null;b.addEventListener('pointerdown',e=>{down=e.pointerType==='pen'&&e.button===0?e.pointerId:null});b.addEventListener('pointerup',e=>{if(down!==e.pointerId)return;down=null;const r=b.getBoundingClientRect();if(e.clientX<r.left-6||e.clientX>r.right+6||e.clientY<r.top-6||e.clientY>r.bottom+6)return;at=now();fn(e)});b.addEventListener('click',e=>{if(now()-at>500)fn(e)});return b}
const btn=(c,text,fn)=>tap(mk('button',c,text),fn),group=(label,...n)=>{const g=mk('div','pen-set');g.setAttribute('role','group');g.setAttribute('aria-label',label);g.append(...n);return g},on=(b,v)=>{b.setAttribute('aria-pressed',String(v));return b};
/* the trial field: the same millimetres, the same drawing as the page */
function trial(){const box=mk('div','pen-trial'),cv=el('canvas'),say=mk('p','pen-say2',''),list=[];let L=null,k=1,step=0,raws=[],light=0;cv.setAttribute('aria-label','필압 시험 필기 영역');readout=mk('output','pen-pressure-readout',lastRead||'필압 —');
 const paint=()=>{const r=cv.getBoundingClientRect(),d=devicePixelRatio||1,W=Math.round(r.width*d),H=Math.round(r.height*d);if(!W)return;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}k=scale*96/25.4;const x=cv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);x.scale(k*d,k*d);I.paint(x,{v:1,box:[1,1],s:L?.pts.length?[...list,finished(L)]:list},{l:0,t:0,cw:1,ch:1})};
 const at=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/k,(e.clientY-r.top)/k]};
 const move=e=>{for(const c of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const q=at(c),last=L.pts.at(-1);if(L.pen){q[2]=sense(L,c);if(c.pressure>0)raws.push(c.pressure);tell(L,L.width)}if(last&&Math.hypot(q[0]-last[0],q[1]-last[1])<.04){if(L.pen)last[2]=Math.max(last[2],q[2]);continue}L.pts.push(q)}if(!L.frame){const M1=L;L.frame=requestAnimationFrame(()=>{M1.frame=0;if(L===M1)paint()})}};
 cv.onpointerdown=e=>{if(L||e.button!==0||e.pointerType==='touch'&&!finger)return;e.preventDefault();cv.setPointerCapture(e.pointerId);k=scale*96/25.4;raws=[];L={id:e.pointerId,pen:e.pointerType==='pen',pts:[],...brushStroke(tool==='marker'?'marker':'pen',page())};move(e)};
 cv.onpointermove=e=>{if(L?.id===e.pointerId)move(e)};
 const end=e=>{if(L?.id!==e.pointerId)return;if(L.pts.length)list.push(finished(L));const pen=L.pen,seen=L.pressureSeen;L=null;if(list.length>40)list.shift();paint();if(step)measure(pen,seen)};cv.onpointerup=cv.onpointercancel=end;
 /* what this hand and this pen give: one light stroke, one firm stroke */
 function measure(pen,seen){if(!pen){say.textContent='펜으로 그어 주세요.';return}if(!seen){step=0;say.textContent='이 펜에서는 필압이 들어오지 않습니다. 고른 굵기로 일정하게 그립니다.';return}const v=raws.slice(Math.floor(raws.length*.2),Math.ceil(raws.length*.85)).sort((a,b)=>a-b);if(v.length<6){say.textContent='조금 더 길게 그어 주세요.';return}
  if(step===1){light=v[Math.floor(v.length*.4)];step=2;say.textContent='2 / 2  힘껏 눌러 길게 한 번 그으세요.';return}
  const firm=v[Math.floor(v.length*.6)];if(firm-light<.12){step=1;say.textContent='두 힘의 차이가 작습니다. 다시, 아주 살살 한 번 그으세요.';return}step=0;Object.assign(feel,{lo:Math.round(light*1000)/1000,hi:Math.round(firm*1000)/1000});keepFeel();list.length=0;paint();say.textContent='내 펜에 맞췄습니다 (원본 '+Math.round(light*100)+'~'+Math.round(firm*100)+'%).'}
 const acts=mk('div','pen-set');acts.append(btn('','내 펜에 맞추기',()=>{step=1;list.length=0;paint();say.textContent='1 / 2  아주 살살, 길게 한 번 그으세요.'}),btn('','시험 영역 지우기',()=>{list.length=0;paint()}));box.append(cv,readout,say,acts);box.paint=paint;return box}
function pressPanel(){const box=mk('div','pen-press'),modes=group('필압 감도');for(const [m,l] of FEELS){const b=btn('pen-pressure',l,()=>{feel.mode=m;delete feel.gamma;keepFeel();for(const x of modes.children)on(x,x.dataset.pressure===m)});b.dataset.pressure=m;modes.append(on(b,feel.mode===m&&!feel.gamma))}
 const targets=group('필압 적용 방식');for(const [k,l] of TARGETS){const b=btn('pen-pressure-target',l,()=>{feel.target=k;keepFeel();for(const x of targets.children)on(x,x.dataset.target===k)});b.dataset.target=k;targets.append(on(b,feel.target===k))}
 const minRow=sliderRow('최소 크기 비율',5,100,5,Math.round(feel.minRatio*100),v=>v+'%',v=>{feel.minRatio=v/100;keepFeel()});
 const alphaRow=sliderRow('최소 불투명도 비율',5,100,5,Math.round(feel.minOpacity*100),v=>v+'%',v=>{feel.minOpacity=v/100;keepFeel()});
 const note=el('p','pen-say2','최소 크기와 최소 불투명도는 독립 설정입니다. 재질 화구의 크기 비율이 75%면 굵기 변화가 작습니다.');
 const more=el('details','pen-more');more.append(el('summary','','필압 세부 설정'));const sync=[];
 for(const [label,key,min,max,step] of [['가장 가는 굵기','thin',.1,1,.05],['가장 굵은 굵기','thick',1.5,8,.5]]){const l=el('label','',label+' '),v=el('span'),r=el('input');Object.assign(r,{type:'range',min,max,step});r.setAttribute('aria-label',label);const show=()=>{r.value=feel[key];v.textContent=feel[key]+'mm'};r.oninput=()=>{feel[key]=+r.value;keepFeel();v.textContent=feel[key]+'mm'};show();sync.push(show);l.append(v,r);more.append(l)}
 more.append(on(btn('','실시간 입력 진단 표시',e=>{setDiagnostics(!diagOn);on(e.currentTarget,diagOn)}),diagOn),btn('','처음 값으로',()=>{Object.assign(feel,{v:2,mode:'standard',...EVEN});delete feel.gamma;keepFeel();for(const f of sync)f();for(const [row,key] of [[minRow,'minRatio'],[alphaRow,'minOpacity']]){row.querySelector('input').value=Math.round(feel[key]*100);row.querySelector('output').textContent=Math.round(feel[key]*100)+'%'}for(const x of modes.children)on(x,x.dataset.pressure==='standard');for(const x of targets.children)on(x,x.dataset.target==='size')}));const t=trial();box.append(modes,targets,minRow,alphaRow,note,t,more);box.shown=t.paint;return box}
/* ---------- brushes, colours, widths: the same parts in the row and in the menus ----------
   A new brush is one more line in BRUSHES; the bar itself never grows. */
let activeMaterial=null;
const BRUSHES=[['pen','펜'],['marker','형광펜']];
const nameOf=k=>activeMaterial&&set[k]&&k!=='fill'?(NBPaper.C.brushes.find(b=>b.id===activeMaterial.id)?.name||'펜'):[...BRUSHES,['fill','채우기'],['eraser','지우개'],['select','선택'],['hand','손']].find(x=>x[0]===k)?.[1]||'펜';
function colours(s,done,custom=false){const g=group('색');for(const [c,l] of s.colors){const b=btn('pen-color',null,()=>{s.color=c;done()});b.style.setProperty('--c',c);b.setAttribute('aria-label',l);g.append(on(b,s.color.toLowerCase()===c.toLowerCase()))}if(custom)return g;const own=el('input','pen-own');own.type='color';own.value=s.color;own.setAttribute('aria-label','다른 색 고르기');own.onchange=()=>{s.color=own.value;done()};g.append(own);return g}
/* In-app HSV picker: pointer capture keeps drag input in the panel; only Apply mutates the brush. */
const colorModel=()=>tool==='fill'?set.fill:(set[tool]||set[last]||set.pen);
function colorEditor(initial,commit){
 const valid=c=>/^#[0-9a-f]{6}$/i.test(c),fromHex=c=>{const [r,g,b]=c.slice(1).match(/../g).map(x=>parseInt(x,16)/255),v=Math.max(r,g,b),d=v-Math.min(r,g,b);let h=d?(v===r?(g-b)/d:v===g?(b-r)/d+2:(r-g)/d+4)*60:0;return [(h+360)%360,v?d/v:0,v]};
 const toHex=(h,s,v)=>{const k=n=>(n+h/60)%6,f=n=>v-v*s*Math.max(0,Math.min(k(n),4-k(n),1));return '#'+[5,3,1].map(n=>Math.round(f(n)*255).toString(16).padStart(2,'0')).join('')};
 let [h,s,v]=fromHex(valid(initial)?initial:'#1f2937'),draft=toHex(h,s,v);
 const root=mk('div','pa-color-editor'),sv=mk('div','pa-color-sv'),dot=mk('i','pa-color-dot'),hue=mk('div','pa-color-hue'),mark=mk('i','pa-color-hue-mark'),preview=mk('span','pa-color-preview'),hex=el('input','pa-color-hex');
 sv.setAttribute('aria-label','채도 및 명도');hue.setAttribute('aria-label','색상 색조');sv.append(dot);hue.append(mark);
 hex.type='text';hex.maxLength=7;hex.spellcheck=false;hex.setAttribute('aria-label','HEX 색상');hex.autocomplete='off';
 const apply=btn('primary','색상 적용',()=>{if(valid(hex.value))commit(hex.value.toLowerCase())});
 const update=(writeHex=true)=>{draft=toHex(h,s,v);sv.style.setProperty('--hue','hsl('+h+' 100% 50%)');dot.style.left=(s*100)+'%';dot.style.top=((1-v)*100)+'%';dot.style.background=draft;mark.style.left=(h/360*100)+'%';preview.style.background=draft;if(writeHex)hex.value=draft.toUpperCase();hex.setAttribute('aria-invalid',String(!valid(hex.value)));apply.disabled=!valid(hex.value)};
 const drag=(node,fn)=>{let id=null;node.addEventListener('pointerdown',e=>{if(e.button!==0||id!==null)return;e.preventDefault();id=e.pointerId;node.setPointerCapture(id);fn(e)});node.addEventListener('pointermove',e=>{if(e.pointerId===id)fn(e)});const end=e=>{if(e.pointerId===id)id=null};node.addEventListener('pointerup',e=>{if(e.pointerId===id){fn(e);end(e)}});node.addEventListener('pointercancel',end);node.addEventListener('lostpointercapture',end)};
 drag(sv,e=>{const r=sv.getBoundingClientRect();s=clamp((e.clientX-r.left)/r.width,0,1);v=1-clamp((e.clientY-r.top)/r.height,0,1);update()});
 drag(hue,e=>{const r=hue.getBoundingClientRect();h=clamp((e.clientX-r.left)/r.width,0,.999999)*360;update()});
 hex.oninput=()=>{if(valid(hex.value)){[h,s,v]=fromHex(hex.value);update(false)}else{hex.setAttribute('aria-invalid','true');apply.disabled=true}};
 hex.onkeydown=e=>{if(e.key==='Enter'&&valid(hex.value)){e.preventDefault();commit(hex.value.toLowerCase())}};
 const line=mk('div','pa-color-value');preview.setAttribute('aria-hidden','true');line.append(preview,hex,apply);
 root.append(sv,hue,line);update();return root;
}
function recentRow(onPick,cur=''){if(!recentColors.length)return null;const wrap=mk('div','pen-recent-wrap'),g=group('최근 사용 색상');for(const c of recentColors){const b=btn('pen-color',null,()=>{onPick(c)});b.style.setProperty('--c',c);b.setAttribute('aria-label','최근 색상 '+c);g.append(on(b,cur&&cur.toLowerCase()===c))}wrap.append(mk('span','pen-label','최근 사용 색상'),g);return wrap}
function eyedropBtn(onPick){const b=btn('pen-eyedrop-btn','스포이드',()=>{shut();startEyedropper(onPick)});b.title='캔버스에서 색상 추출';b.setAttribute('aria-label','스포이드로 색상 추출');return b}
function stopEyedropper(){if(!eyedropper)return;const e=eyedropper;eyedropper=null;e.ov.remove();if(e.cv)e.cv.width=e.cv.height=0;body.classList.remove('pen-eyedrop')}
async function startEyedropper(onPick){stopEyedropper();const p=page(),paperEl=$('paper');if(!p||!paperEl){toast('캔버스에서 색상을 추출할 수 없습니다.');return}
 const g=geo(),r=paperEl.getBoundingClientRect(),dpi=Math.max(96,Math.min(192,(devicePixelRatio||1)*96)),cv=el('canvas');
 cv.width=Math.max(1,Math.round(g.w*dpi/25.4));cv.height=Math.max(1,Math.round(g.h*dpi/25.4));
 const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.fillStyle=p.background||'#ffffff';ctx.fillRect(0,0,cv.width,cv.height);
 ctx.save();ctx.scale(cv.width/g.w,cv.height/g.h);
 if(p.ink?.paper?.background&&typeof NBPaper!=='undefined')NBPaper.paint(ctx,p.ink.paper.background,g.w,g.h);
 if(p.ink){await I.ready(p.ink);for(const u of [true,false])I.paint(ctx,p.ink,g,u)}
 ctx.restore();
 const ov=mk('div','pen-eyedrop-overlay'),loupe=mk('div','pen-eyedrop-loupe');ov.append(loupe);body.append(ov);body.classList.add('pen-eyedrop');
 const readAt=ev=>{const rect=paperEl.getBoundingClientRect(),u=(ev.clientX-rect.left)/rect.width,v=(ev.clientY-rect.top)/rect.height;if(u<0||u>1||v<0||v>1)return null;const px=clamp(Math.floor(u*cv.width),0,cv.width-1),py=clamp(Math.floor(v*cv.height),0,cv.height-1);try{const d=ctx.getImageData(px,py,1,1).data;return '#'+[d[0],d[1],d[2]].map(x=>x.toString(16).padStart(2,'0')).join('')}catch{return 'TAINTED'}};
 const move=ev=>{const c=readAt(ev);loupe.style.left=clamp(ev.clientX+16,8,innerWidth-110)+'px';loupe.style.top=clamp(ev.clientY-40,8,innerHeight-44)+'px';if(c&&c!=='TAINTED'){loupe.style.setProperty('--c',c);loupe.textContent=c.toUpperCase();loupe.hidden=false}else loupe.hidden=true};
 ov.onpointermove=move;
 ov.onpointerdown=ev=>{ev.preventDefault();move(ev)};
 ov.onpointerup=ev=>{ev.preventDefault();const c=readAt(ev);stopEyedropper();if(!c){toast('종이 영역 위를 눌러 색상을 추출하세요.');return}if(c==='TAINTED'){toast('보안 제한으로 인해 외부 이미지에서 색상을 추출할 수 없습니다.');return}addRecentColor(c);onPick(c);toast('추출한 색상: '+c.toUpperCase())};
 ov.onpointercancel=stopEyedropper;
 eyedropper={ov,cv};toast('캔버스에서 추출할 색상을 누르세요.');}
function widths(k,done){const s=set[k],g=group('굵기');for(const [w,l] of s.widths){const b=btn('pen-width',null,()=>{s.width=w;done()}),i=el('i');i.style.height=Math.max(1.5,Math.min(18,w*(k==='pen'?6:2)))+'px';i.style.background=s.color;b.append(i);b.setAttribute('aria-label',l+' '+w+'mm');g.append(on(b,s.width===w))}return g}
function sliderRow(label,min,max,step,value,fmt,change){const r=mk('label','pen-slider-row'),i=el('input'),out=mk('output','',fmt(value));Object.assign(i,{type:'range',min,max,step,value});i.setAttribute('aria-label',label);i.oninput=()=>{out.textContent=fmt(i.value);change(+i.value)};r.append(mk('span','',label),i,out);return r}
function inlineSlider(label,min,max,step,value,fmt,change){const r=mk('label','pen-inline-slider'),i=el('input'),out=mk('output','',fmt(value));Object.assign(i,{type:'range',min,max,step,value});i.setAttribute('aria-label',label);i.oninput=()=>{out.textContent=fmt(i.value);change(+i.value)};r.append(mk('span','',label),i,out);return r}
function byHand(done){return M.desk?on(btn('pen-finger','마우스로 그리기',()=>{mouse=finger=!mouse;done()}),mouse):on(btn('pen-finger','손가락으로 쓰기',()=>{finger=!finger;done()}),finger)}
const chosen=()=>[mk('span','pen-count',(art.picked.some(I.isObj)?'그림 ':'획 ')+art.picked.length+'개'),btn('primary','글자로 바꾸기',()=>{shut();convert()}),btn('','지우기',()=>art.drop()),btn('','선택 해제',()=>art.none())];
/* ---------- menus: open when asked for, closed by a choice, a press beside them or the next stroke ---------- */
const menu=mk('div','pen-menu');menu.hidden=true;menu.setAttribute('role','dialog');let menuKind='',menuFrom=null;
function shut(){art?.endOpacity?.();if(!menuKind)return;show(page().ink||null);menuKind='';menu.hidden=true;menu.replaceChildren();readout=null;menuFrom?.setAttribute('aria-expanded','false');menuFrom=null}
function show_(kind,from){if(kind==='brush'&&canPinBrush()){shut();setBrushPanel(brushPanel.hidden);return}const same=menuKind===kind;shut();if(same)return;fillMenu(kind);menuKind=kind;menuFrom=from;from?.setAttribute('aria-expanded','true');menu.hidden=false;menu.scrollTop=0;place_();menu.firstChild.shown?.()}
function place_(){const a=(menuFrom?.isConnected?menuFrom:dock).getBoundingClientRect(),r=menu.getBoundingClientRect(),low=art.strip.contains(menuFrom),top=creativeHeader.contains(menuFrom),side=!low&&!top&&focused()&&dock.offsetHeight>dock.offsetWidth,x=side?a.right+12:a.left+a.width/2-r.width/2,y=top?a.bottom+8:side?a.top:low?a.top-r.height-14:focused()?dock.getBoundingClientRect().top-r.height-8:a.bottom+8;menu.style.left=clamp(x,8,Math.max(8,innerWidth-r.width-8))+'px';menu.style.top=clamp(y,8,Math.max(8,innerHeight-r.height-8))+'px'}
function sizeControls(cs){
 const minW=.05,maxW=maxBrushWidth(),short=pageShortSide();
 const toPos=w=>Math.round(1000*Math.log(clamp(w,minW,maxW)/minW)/Math.log(maxW/minW));
 const fromPos=pos=>{const raw=minW*Math.pow(maxW/minW,clamp(pos,0,1000)/1000);return raw<1?Math.round(raw*20)/20:raw<10?Math.round(raw*10)/10:Math.round(raw)};
 const wrap=mk('div','pen-size-box'),top=mk('div','pen-size-row');
 const rng=el('input');Object.assign(rng,{type:'range',min:0,max:1000,step:1,value:toPos(cs.width)});rng.setAttribute('aria-label','브러시 크기');
 const num=el('input','pen-size-num');Object.assign(num,{type:'number',min:minW,max:maxW,step:'any',value:r2w(cs.width)});num.setAttribute('aria-label','브러시 크기 숫자');
 const applyW=v=>{const w=clamp(r2w(v),minW,maxW);cs.width=w;rng.value=toPos(w);num.value=w;options()};
 const stepOf=w=>w<1?.05:w<10?.5:w<50?2:10;
 const minus=btn('pen-step-btn','−',()=>applyW(cs.width-stepOf(cs.width))),plus=btn('pen-step-btn','＋',()=>applyW(cs.width+stepOf(cs.width)));
 minus.setAttribute('aria-label','크기 줄이기');plus.setAttribute('aria-label','크기 키우기');
 rng.oninput=()=>applyW(fromPos(+rng.value));
 num.onchange=()=>{const n=parseFloat(num.value);if(Number.isFinite(n))applyW(n);else num.value=r2w(cs.width)};
 top.append(mk('span','','크기'),minus,rng,plus,num,mk('span','','mm'));
 const quick=group('빠른 크기',
  ...[
   ['세필',1],
   ['중형',10],
   ['대형',40],
   ['광폭',Math.round(short*.5)],
   ['초대형',Math.round(short)],
   ['150%',Math.min(I.MAX_W,Math.round(short*1.5))]
  ].map(([lbl,val])=>{const b=btn('pen-quick-size',lbl,()=>applyW(val));b.dataset.quickSize=val;b.title=val+'mm';return b})
 );
 wrap.append(top,quick);return wrap;
}
function fillMenu(kind,target=menu){const box=mk('div','pen-menu-in'),pinned=target===brushPanelBody,refresh=()=>pinned?syncBrushPanel(true):fillMenu('brush'),position=()=>{if(!pinned)place_()};if(!pinned){menu.classList.toggle('art-layer-popover',kind==='art-layers');menu.setAttribute('aria-label',{brush:'브러시',color:'색상',fill:'채우기',press:'필압',eraser:'지우개',paper:'종이·캔버스'}[kind]||art.titles[kind]);}
 if(kind==='color'){const s=colorModel(),pick=c=>{s.color=c;if(s===set.fill)s.none=false;addRecentColor(c);shut();options()};box.append(colorEditor(s.color,pick),colours(s,()=>pick(s.color),true));const rec=recentRow(c=>{s.color=c;if(tool==='fill')s.none=false;addRecentColor(c);shut();options()},s.color);if(rec)box.append(rec);box.append(eyedropBtn(c=>{s.color=c;if(tool==='fill')s.none=false;options()}));NBPaperUI.harmony(box,s.color,c=>{s.color=c;if(tool==='fill')s.none=false;addRecentColor(c);shut();options()})}
 else if(kind==='fill'){const fs=set.fill;const pick=c=>{fs.color=c;fs.none=false;addRecentColor(c);shut();options()};box.append(colorEditor(fs.color,pick),colours(fs,()=>pick(fs.color),true));const rec=recentRow(c=>{fs.color=c;fs.none=false;addRecentColor(c);shut();options()},fs.color);if(rec)box.append(rec);box.append(sliderRow('채우기 투명도',0,100,5,Math.round(fs.opacity*100),v=>v+'%',v=>{fs.opacity=v/100;options()}),group('채우기 옵션',on(btn('','채우기 없음',()=>{fs.none=!fs.none;shut();options()}),fs.none),eyedropBtn(c=>{fs.color=c;fs.none=false;options()})),group('채우기 규칙',on(btn('','Non-Zero',()=>{fs.rule='nonzero';shut();options()}),fs.rule==='nonzero'),on(btn('','Even-Odd',()=>{fs.rule='evenodd';shut();options()}),fs.rule==='evenodd')))}
 else if(kind==='paper')NBPaperUI.fill(box,{shut,options,flush,geo,keep,place:place_});
 else if(kind==='eraser'){const sl=mk('div','pen-sliders');sl.append(sliderRow('크기',.5,20,.5,eraser.size,v=>Number(v).toFixed(1)+'mm',v=>{eraser.size=v;options()}),sliderRow('투명도',10,100,5,Math.round(eraser.opacity*100),v=>v+'%',v=>{eraser.opacity=v/100;options()}));box.append(sl,mk('p','pen-eraser-note','벡터 획 단위 지우개입니다. 100%는 닿은 획을 삭제하고, 미만은 획을 부드럽게 흐리게 합니다. (부분 픽셀 지우기 미지원)'),btn('pen-clear',clearName(),()=>{shut();clear()}))}
 else if(kind.startsWith('art-'))art.fill(kind,box);
 else if(kind==='press'){const p=pressPanel();box.append(p);box.shown=p.shown}
 else{const pickTool=k=>()=>{activeMaterial=null;shut();choose(k);if(pinned)syncBrushPanel(true)},g=group('브러시');g.classList.add('pen-brushes');for(const [k,l] of BRUSHES){const b=btn('pen-brush',null,pickTool(k)),i=el('i');i.style.cssText='height:'+(k==='marker'?12:4)+'px;background:'+set[k].color+(k==='marker'?';opacity:.5':'');b.append(i,l);g.append(on(b,tool===k))}
  const curKey=set[tool]&&tool!=='fill'?tool:last,cs=set[curKey],sl=mk('div','pen-sliders');
  sl.append(sizeControls(cs),sliderRow('투명도',5,100,5,Math.round((cs.opacity??1)*100),v=>v+'%',v=>{cs.opacity=v/100;options()}));
  const t=group('도구',on(btn('','손',pickTool('hand')),tool==='hand'),on(btn('',pinned?'획 자동 닫힘':'자동 닫힘',()=>{autoClose=!autoClose;keepPrefs();refresh();options()}),autoClose));box.append(g,sl,t);
  NBPaperUI.brushStudio(box,{active:activeMaterial,color:cs.color,recent:recentBrushes,favorites:favoriteBrushes,customPresets:customBrushPresets,onSelect:(b,wMm)=>{const before=brushStamp;selectMaterialBrush(b,!pinned,wMm);if(pinned&&brushStamp===before)syncBrushPanel(true)},onUpdate:b=>{if(!NBPaper.validBrush(b))return;activeMaterial=NBPaper.clone(b);options()},onToggleFav:id=>{favoriteBrushes=favoriteBrushes.includes(id)?favoriteBrushes.filter(x=>x!==id):[...favoriteBrushes,id].slice(0,15);keepPrefs();refresh()},onSavePreset:(name,b)=>{if(!NBPaper.validBrush(b))return;customBrushPresets=[{id:'bp-'+Date.now().toString(36),name:name.slice(0,40),brush:b,width:cs.width},...customBrushPresets].slice(0,24);keepPrefs();toast('화구 프리셋을 저장했습니다.');refresh()},onDeletePreset:id=>{customBrushPresets=customBrushPresets.filter(x=>x.id!==id);keepPrefs();refresh()},onResetBasic:()=>{activeMaterial=null;refresh();options()},onPlace:position});
  const s=curKey,more=el('details','pen-more');if(s==='pen')t.append(btn('','필압',()=>{const f=pinned?CA.pressure:menuFrom;shut();show_('press',f)}));
  more.append(el('summary','','세부 설정'),mk('span','pen-label',s==='pen'?'마우스·필압 없는 펜의 굵기':'형광펜 굵기'),widths(s,()=>{if(!pinned)shut();options();if(pinned)refresh()}),byHand(()=>{if(!pinned)shut();options();if(pinned)refresh()}),btn('pen-clear',clearName(),()=>{shut();clear()}));more.ontoggle=position;box.append(more)}
 target.replaceChildren(box)}
/* ---------- focus: the paper alone, and ten buttons ---------- */
let last='pen',from=null;const focused=()=>body.classList.contains('pen-focus');
const dock=mk('div','pen-dock'),D={};dock.setAttribute('role','toolbar');dock.setAttribute('aria-label','그리기 도구');
for(const [k,sign,label,fn] of [['exit','✕','나가기',()=>focus(false)],['brush','✎','브러시',()=>show_('brush',D.brush)],['fill','▣','채우기',()=>{if(tool==='fill')show_('fill',D.fill);else{shut();choose('fill')}}],['color','','색상',()=>show_('color',D.color)],['eraser','⌫','지우개',()=>{if(tool==='eraser')show_('eraser',D.eraser);else{shut();choose('eraser')}}],['select','⬚','선택',()=>{if(tool==='select')show_('art-pick',D.select);else{shut();choose('select')}}],['insert','＋','삽입',()=>show_('art-insert',D.insert)],['layers','❏','레이어',()=>creativeOpen('layers')],['paper','▧','종이·캔버스',()=>show_('paper',D.paper)],['undo','↶','실행 취소',()=>{shut();$('undoEdit').click()}],['redo','↷','다시 실행',()=>{shut();$('redoEdit').click()}],['fit','⛶','화면 맞춤',()=>{shut();zoom=0;renderPaper();canvas.scrollTo(0,0)}]]){const b=btn('',null,fn);b.dataset.dock=k;b.append(mk('i','',sign),mk('span','',label));b.setAttribute('aria-label',label);D[k]=b;dock.append(b)}
for(const k of ['brush','fill','color','eraser','insert','layers','paper']){D[k].setAttribute('aria-haspopup','dialog');D[k].setAttribute('aria-expanded','false')}
big.after(btn('pen-paper-btn','종이·캔버스',()=>show_('paper',D.paper)));
const corner=mk('div','pen-corner'),pct=mk('span','pen-pct'),back=btn('','‹',()=>go(-1)),forth=btn('','›',()=>go(1)),leaf=mk('span','pen-leaf'),middle=()=>{const r=canvas.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]};back.setAttribute('aria-label','앞 쪽으로');forth.setAttribute('aria-label','뒤 쪽으로');
const less=btn('','−',()=>zoomTo(scale/1.25,...middle())),larger=btn('','＋',()=>zoomTo(scale*1.25,...middle()));less.setAttribute('aria-label','작게 보기');larger.setAttribute('aria-label','크게 보기');corner.append(back,leaf,forth,less,pct,larger);body.append(dock,corner,menu);
/* PA-UNIFIED-CREATIVE-STUDIO-INTERFACE-INTEGRATION-01: Adaptive V3 shell;
   no alternate canvas, document model, brush engine, asset store or layer engine. */
const creativeHeader=mk('header','creative-head'),creativeTitle=mk('div','creative-title'),creativeName=mk('strong','','Paper Atelier'),creativePage=mk('span',''),creativeActions=mk('div','creative-actions');
creativeHeader.id='creativeStudioHeader';creativeHeader.hidden=true;creativeTitle.append(creativeName,creativePage);creativeHeader.append(creativeTitle,creativeActions);
const creativeDrawer=mk('aside','pen-menu creative-drawer');creativeDrawer.id='creativeStudioDrawer';creativeDrawer.hidden=true;creativeDrawer.setAttribute('aria-label','작업 패널');
const creativeTabs=mk('div','creative-tabs'),creativeBody=mk('div','creative-body');creativeTabs.setAttribute('role','tablist');creativeDrawer.append(creativeTabs,creativeBody);
let creativeTab='layers',creativeOn=false,creativeTimer=0,creativeQuery='',creativeFilter='all',creativeLimit=24,creativeSelected=null;
const CT={};for(const [k,label] of [['layers','레이어'],['pages','페이지'],['assets','작품']]){const b=btn('',label,()=>creativeOpen(k,true));b.dataset.creativeTab=k;b.setAttribute('role','tab');CT[k]=b;creativeTabs.append(b)}
const drawerClose=btn('creative-close','×',()=>creativeSet(false));drawerClose.setAttribute('aria-label','작업 패널 닫기');creativeTabs.append(drawerClose);
const CA={};function cAction(k,label,fn){const b=btn('',label,fn);b.dataset.creativeAction=k;CA[k]=b;creativeActions.append(b);return b}
cAction('exit','나가기',()=>focus(false));
cAction('brush','화구',()=>show_('brush',CA.brush));
cAction('pressure','필압',()=>show_('press',CA.pressure));
cAction('layers','레이어',()=>creativeOpen('layers'));
cAction('pages','페이지',()=>creativeOpen('pages'));
cAction('assets','작품 보관함',()=>creativeOpen('assets'));
cAction('output','저장·출력',()=>show_('art-output',CA.output));
cAction('undo','↶',()=>{shut();$('undoEdit').click()}).setAttribute('aria-label','실행 취소');
cAction('redo','↷',()=>{shut();$('redoEdit').click()}).setAttribute('aria-label','다시 실행');
cAction('theme','어두운 UI',()=>{const dark=body.classList.toggle('creative-dark');on(CA.theme,dark)});
body.append(creativeHeader,creativeDrawer);
/* Desktop creative studio: persistent work panel, independent from all transient tool dialogs. */
const brushPanel=mk('aside','pen-menu brush-pinned'),brushPanelHead=mk('div','brush-pinned-head'),brushPanelBody=mk('div','brush-pinned-body');
brushPanel.id='creativeBrushPanel';brushPanel.hidden=true;brushPanel.setAttribute('aria-label','화구 패널');brushPanel.setAttribute('role','region');
const brushClose=btn('brush-pinned-close','×',()=>setBrushPanel(false));brushClose.setAttribute('aria-label','화구 패널 닫기');brushPanelHead.append(mk('strong','','화구'),brushClose);brushPanel.append(brushPanelHead,brushPanelBody);body.append(brushPanel);
D.brush.setAttribute('aria-controls',brushPanel.id);CA.brush.setAttribute('aria-controls',brushPanel.id);CA.brush.setAttribute('aria-expanded','false');
let brushStamp='';
function canPinBrush(){return focused()&&innerWidth>=1000&&innerHeight>=500}
function syncBrushPanel(force=false){if(brushPanel.hidden)return;const k=set[tool]&&tool!=='fill'?tool:last,stamp=[tool,k,set[k]?.color,activeMaterial?.id,activeMaterial?.preset].join('|');if(!force&&stamp===brushStamp)return;
 const y=brushPanelBody.scrollTop,listY=brushPanelBody.querySelector('.brush-studio-list')?.scrollTop||0,more=!!brushPanelBody.querySelector('.pen-more')?.open;
 brushStamp=stamp;fillMenu('brush',brushPanelBody);const list=brushPanelBody.querySelector('.brush-studio-list');if(list)list.scrollTop=listY;const details=brushPanelBody.querySelector('.pen-more');if(details)details.open=more;brushPanelBody.scrollTop=y;
}
function setBrushPanel(v){v=!!v&&canPinBrush();if(v===!brushPanel.hidden)return;brushPanel.hidden=!v;body.classList.toggle('brush-panel-open',v);brushStamp='';
 for(const b of [D.brush,CA.brush])b.setAttribute('aria-expanded',String(v));on(CA.brush,v);
 if(v)syncBrushPanel(true);else brushPanelBody.replaceChildren();
 if(focused()&&!zoom)M.view(creativeFit());if(focused())dockNow();
}
function creativeSet(v){if(!focused())return;art.endOpacity();creativeOn=!!v;creativeDrawer.hidden=!creativeOn;body.classList.toggle('creative-drawer-open',creativeOn);on(CA.layers,creativeOn&&creativeTab==='layers');on(CA.pages,creativeOn&&creativeTab==='pages');on(CA.assets,creativeOn&&creativeTab==='assets');on(D.layers,creativeOn&&creativeTab==='layers');if(creativeOn)creativeDraw();if(!zoom)M.view(creativeFit());}
function creativeFit(){const c=getComputedStyle(canvas),[w,h]=dimensions(),px=(...n)=>n.reduce((a,x)=>a+(parseFloat(c[x])||0),0);return clamp(Math.min((canvas.clientWidth-px('paddingLeft','paddingRight'))/w,(canvas.clientHeight-px('paddingTop','paddingBottom'))/h)*25.4/96,.1,4)}
function creativeOpen(k,force=false){if(!focused()){show_('art-layers',D.layers);return}shut();const same=creativeTab===k;creativeTab=k;creativeSet(force||!creativeOn||!same);}
function creativeJump(id){if(live||id===page().id||!state.pages.some(p=>p.id===id))return;art.endOpacity();shut();flush();art.resetContext();state.active=id;selected=null;render();canvas.scrollTo(0,0);canvas.focus({preventScroll:true});}
function creativePages(){const holder=mk('div','creative-pages'),head=mk('div','creative-page-head'),add=btn('','+ 쪽',()=>{if(live)return;art.endOpacity();flush();art.resetContext();const n=$('pageQuantity'),old=n.value;try{n.value='1';addPageBatch(makePage('blank'))}finally{n.value=old}canvas.scrollTo(0,0)});head.append(mk('strong','','문서 페이지'),add);holder.append(head);const list=mk('div','creative-page-list');state.pages.forEach((p,i)=>{const b=btn('creative-page-card',null,()=>creativeJump(p.id));b.dataset.creativePage=p.id;b.setAttribute('aria-current',p.id===page().id?'page':'false');b.append(mk('span','creative-page-number',String(i+1)),mk('span','',p.title||p.formName||'무지노트'));list.append(b)});holder.append(list);creativeBody.append(holder)}
function creativeAssets(){const holder=mk('div','creative-assets'),search=el('input');search.type='search';search.placeholder='작품·이미지 검색';search.value=creativeQuery;search.setAttribute('aria-label','개인 작품 검색');const filters=group('개인 자산 유형');for(const [k,label] of [['all','전체'],['art','작품'],['image','이미지']]){const b=btn('',label,()=>{creativeFilter=k;creativeLimit=24;creativeDraw()});on(b,creativeFilter===k);filters.append(b)}const list=mk('div','creative-asset-grid'),inspect=mk('div','creative-inspector'),more=btn('creative-more','더 보기',()=>{creativeLimit+=24;draw()});
 const draw=()=>{let records=art.library();const q=creativeQuery.trim().toLocaleLowerCase();records=records.filter(m=>(creativeFilter==='all'||(creativeFilter==='art')===!!m.art)&&(!q||[m.name,m.collection,...(m.tags||[])].filter(Boolean).join(' ').toLocaleLowerCase().includes(q)));list.replaceChildren();inspect.replaceChildren();more.hidden=records.length<=creativeLimit;
 if(!records.length)list.append(mk('p','creative-empty','개인 작품이나 이미지가 없습니다.'));
 for(const m of records.slice(0,creativeLimit)){const b=btn('creative-asset-card',null,()=>{creativeSelected=m.id;draw()});b.dataset.assetId=m.id;b.setAttribute('aria-pressed',String(creativeSelected===m.id));const im=el('img');im.loading='lazy';im.alt='';im.src=m.thumb||NBAssetStore.url(m.id)||'';b.append(im,mk('span','',m.name),mk('small','',m.art?'편집 가능 작품':'이미지'));list.append(b)}
 const m=records.find(x=>x.id===creativeSelected);if(m){inspect.append(mk('strong','',m.name),mk('span','',m.width+' × '+m.height+(m.mime==='image/svg+xml'?' · SVG':' px')+' · '+(m.status==='approved'?'승인됨':'권리 검수 대기')));const put=btn('primary','객체로 넣기',()=>{if(!live)art.libraryInsert(m)});inspect.append(put);if(m.art)inspect.append(btn('','레이어째 넣기',()=>{if(!live)art.libraryInsert(m,true)}))}}
 search.oninput=()=>{creativeQuery=search.value;creativeLimit=24;draw()};holder.append(search,filters,list,more,inspect,group('작품 관리',btn('','이미지 가져오기',()=>show_('art-insert',CA.assets)),btn('','현재 작품 저장',()=>{shut();art.librarySave()})));creativeBody.append(holder);draw();NBAssetStore.init().then(()=>{if(holder.isConnected)draw()}).catch(()=>{if(holder.isConnected)toast('개인 자산 저장소를 열지 못했습니다.')});}
function creativeDraw(){if(!focused()||!creativeOn)return;const old=creativeBody.querySelector('.art-layers'),scroll=old?.scrollTop||0;for(const [k,b] of Object.entries(CT)){b.setAttribute('aria-selected',String(k===creativeTab));on(b,k===creativeTab)}creativeBody.replaceChildren();if(creativeTab==='layers'){const box=mk('div','pen-menu-in');art.embedLayers(box,creativeDraw);creativeBody.append(box);const list=box.querySelector('.art-layers');if(list)list.scrollTop=scroll}else if(creativeTab==='pages')creativePages();else creativeAssets()}
function creativeRefresh(){if(!focused()||!creativeOn||creativeTab==='assets')return;clearTimeout(creativeTimer);creativeTimer=setTimeout(()=>{if(!focused()||!creativeOn||creativeBody.querySelector('.art-context:not([hidden])')||creativeBody.contains(document.activeElement)&&document.activeElement.matches('input'))return;creativeDraw()},115)}
NBAssetStore.onChange(()=>{if(focused()&&creativeOn&&creativeTab==='assets'&&!creativeBody.contains(document.activeElement))creativeDraw()});

function dockNow(){if(!focused())return;creativePage.textContent=(state.pages.indexOf(page())+1)+' / '+state.pages.length+' · '+(page().title||page().formName||'무지노트');CA.undo.disabled=$('undoEdit').disabled;CA.redo.disabled=$('redoEdit').disabled;const aside=tool==='eraser'||tool==='select'||tool==='fill';D.brush.lastChild.textContent=nameOf(aside?last:tool);on(D.brush,!aside);on(D.fill,tool==='fill');on(D.select,tool==='select');on(D.eraser,tool==='eraser');D.color.firstChild.style.background=colorModel().color;D.undo.disabled=$('undoEdit').disabled;D.redo.disabled=$('redoEdit').disabled;pct.textContent=Math.round(scale*100)+'%';const i=state.pages.indexOf(page()),many=state.pages.length>1;leaf.textContent=(i+1)+' / '+state.pages.length;back.hidden=forth.hidden=leaf.hidden=!many;back.disabled=i<1;forth.disabled=i>=state.pages.length-1}
new MutationObserver(dockNow).observe($('undoEdit').parentElement,{subtree:true,attributes:true,attributeFilter:['disabled']});
function focus(v){if(v===focused())return;if(!v){const f=from;drop();if(f?.shut)M.setMode('design');else renderPaper();return}
 from={shut:!M.on(),zoom};if(!write())M.open();if(live)stop(false);shut();NBQuickText.close();body.classList.add('pen-focus');creativeHeader.hidden=false;creativeTab='layers';creativeOn=innerWidth>=1000&&innerHeight>=500;creativeDrawer.hidden=!creativeOn;body.classList.toggle('creative-drawer-open',creativeOn);zoom=0;if(!set[tool])choose('pen');renderPaper();creativeSet(creativeOn);options();canvas.scrollTo(0,0);canvas.focus({preventScroll:true})}
/* also called when 디자인 is opened in any other way */
function drop(){shut();setBrushPanel(false);art.resetContext();body.classList.remove('art-panels-hidden');if(art.picked.length)art.none();if(!focused())return;if(live)stop(false);flush();body.classList.remove('pen-focus','creative-drawer-open','creative-dark');creativeHeader.hidden=true;creativeDrawer.hidden=true;creativeOn=false;creativeBody.replaceChildren();clearTimeout(creativeTimer);zoom=from?.zoom||0;from=null;pinch=null;canvas.style.touchAction='';options()}
/* the point under the hand stays there */
const anchor=(x,y)=>{const a=$('paper').getBoundingClientRect();return {u:(x-a.left)/a.width,v:(y-a.top)/a.height,x,y}};
let held=null;function zoomTo(k,x,y,at){k=clamp(k,.1,6);if(!at){if(!held||now()-held.t>500||Math.hypot(x-held.x,y-held.y)>4)held=anchor(x,y);held.t=now();at=held}const {u,v}=at;zoom=k;M.view(k);const b=$('paper').getBoundingClientRect();canvas.scrollLeft+=b.left+u*b.width-x;canvas.scrollTop+=b.top+v*b.height-y;dockNow();art.refresh()}
canvas.addEventListener('wheel',ev=>{if(!focused()||!(ev.ctrlKey||ev.metaKey))return;ev.preventDefault();if(!live)zoomTo(scale*Math.exp(-ev.deltaY*(Math.abs(ev.deltaY)<50?.01:.002)),ev.clientX,ev.clientY)},{passive:false});
let pinch=null;const two=t=>({x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2,d:Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)||1});
canvas.addEventListener('touchstart',ev=>{if(!focused()||ev.touches.length!==2||live?.pen||now()-lastPen<600)return;if(live)stop(false);shut();const t=two(ev.touches);pinch={d:t.d,k:scale,at:anchor(t.x,t.y)};if(ev.cancelable)ev.preventDefault()},{passive:false});
canvas.addEventListener('touchmove',ev=>{if(!pinch||ev.touches.length!==2)return;if(ev.cancelable)ev.preventDefault();const n=two(ev.touches);zoomTo(pinch.k*n.d/pinch.d,n.x,n.y,pinch.at)},{passive:false});
for(const t of ['touchend','touchcancel'])canvas.addEventListener(t,ev=>{if(ev.touches.length<2)pinch=null});
for(const t of ['gesturestart','gesturechange'])document.addEventListener(t,ev=>{if(focused())ev.preventDefault()},{passive:false});
/* a press beside a menu closes it; on the paper press() does it, and the stroke begins at once */
addEventListener('pointerdown',ev=>{for(const commands of [menu,creativeDrawer].flatMap(x=>[...x.querySelectorAll('.art-context:not([hidden])')]))if(!commands.contains(ev.target))commands.hidden=true;if(menuKind&&ev.target instanceof Node&&!menu.contains(ev.target)&&!menuFrom?.contains(ev.target)&&!dock.contains(ev.target)&&!art.strip.contains(ev.target))shut()},true);
addEventListener('resize',()=>{if(!brushPanel.hidden&&!canPinBrush())setBrushPanel(false);if(menuKind)place_()});
/* ---------- where a point is on the page ---------- */
const geo=()=>{const [w,h]=dimensions(),m=margins(state.pages.indexOf(page()));return {w,h,l:m.l,t:m.t,cw:w-m.l-m.r,ch:h-m.t-m.b}};
function spot(ev,L){const r=$('paper').getBoundingClientRect(),g=L.g,x=Math.min(g.w,Math.max(0,(ev.clientX-r.left)/r.width*g.w)),y=Math.min(g.h,Math.max(0,(ev.clientY-r.top)/r.height*g.h));return [(x-g.l)/L.k[0],(y-g.t)/L.k[1]]}
const sheet=under=>{const paper=$('paper');let s=paper.querySelector(under?':scope>.paper-ink-under':':scope>.paper-ink');if(!s){s=I.layer(null,geo(),!!under);if(under)paper.querySelector(':scope>.content').before(s);else paper.append(s)}return s};
const show=ink=>{I.update(sheet(),ink,geo());const low=!!ink?.L?.some(l=>l.u);$('paper').classList.toggle('ink-below',low);if(low||$('paper').querySelector(':scope>.paper-ink-under'))I.update(sheet(true),ink?.L?ink:null,geo(),true)};
const boxNow=()=>{const g=geo();return [g.cw,g.ch]};
const art=NBArtTools({I,mk,btn,group,on,canvas,geo,sheet,show,keep,box:boxNow,shut,options,place:()=>place_(),open:(k,b)=>show_(k,b),reopen(k){if(k==='art-layers'&&focused()&&creativeOn&&creativeTab==='layers')creativeDraw();if(menuKind!==k)return;this.wide=!!menu.querySelector('details')?.open;const y=menu.scrollTop,layerScroll=menu.querySelector('.art-layers')?.scrollTop;fillMenu(k);place_();menu.scrollTop=y;if(layerScroll!=null)menu.querySelector('.art-layers').scrollTop=layerScroll},wide:false,convert:()=>convert(),choose:(k,stay)=>{if(tool!==k)choose(k,stay)},writing:write,busy,selecting:()=>write()&&tool==='select',filling:()=>write()&&tool==='fill',colours,recentRow,eyedropBtn,addRecentColor,fillState:()=>set.fill});
/* ---------- one stroke ---------- */
const onPaper=t=>t instanceof Element&&!!$('paper')?.contains(t);
function saw(ev){penSeen=true;lastPen=now();if(finger){finger=false;options()}if(!body.classList.contains('pen-seen'))body.classList.add('pen-seen')}
/* called by writing-mode.js for every press on the paper */
function press(ev){if(menuKind)shut();const pen=ev.pointerType==='pen';if(pen&&write())saw(ev);if(M.desk&&write()&&(tool==='hand'&&ev.button===0||focused()&&ev.button===1)&&ev.pointerType!=='touch'){pan={id:ev.pointerId,x:ev.clientX,y:ev.clientY};ev.preventDefault();return}if(!draws())return;
 if(live){if(live.touch&&(pen||ev.pointerType==='touch'))stop(false);if(!pen)return;if(live)return}
 /* a finger that does not draw may still hold what is chosen, or choose with a tap; anywhere else it scrolls */
 if(tool==='select'&&ev.pointerType==='touch'&&!finger&&page().ink&&now()-lastPen>600){if(art.grab(ev)){live={art:true,id:ev.pointerId,touch:true,p:page(),last:ev};ev.preventDefault()}else art.tapAt={id:ev.pointerId,x:ev.clientX,y:ev.clientY};return}
 if(pen||ev.pointerType==='mouse'&&ev.button===0&&(!M.desk||mouse||tool==='select')||ev.pointerType==='touch'&&finger&&now()-lastPen>600);else{if(M.desk&&ev.pointerType==='mouse'&&ev.button===0&&now()-told>20000){told=now();toast('마우스로 그리려면 「마우스로 그리기」를 켜세요. 펜인데 이 안내가 보이면 태블릿 설정에서 Windows Ink 사용을 켜야 필압이 들어옵니다.')}if(!M.desk&&ev.pointerType==='touch'&&!penSeen&&!finger&&now()-told>20000){told=now();toast('펜이 없으면 「손가락으로 쓰기」를 켜세요.')}return}
 if(tool==='fill'){ev.preventDefault();art.fillAt(ev);return}
 const lasso=tool==='select';if(lasso&&!page().ink){toast('이 쪽에는 필기가 없습니다.');return}
 if(lasso&&art.grab(ev)){live={art:true,id:ev.pointerId,pen,touch:ev.pointerType==='touch',p:page(),last:ev};ev.preventDefault();getSelection()?.removeAllRanges();return}
 if(!lasso&&art.blocked()){ev.preventDefault();return}
 art.leaveLayerFocus();const p=page(),g=geo(),rub=!lasso&&(tool==='eraser'||pen&&(ev.button===5||ev.button===2||(ev.buttons&34)!==0)),s=set[tool],k=p.ink?I.scale(p.ink,g):[1,1];
 live={lasso,id:ev.pointerId,pen,touch:ev.pointerType==='touch',p,g,k,rub,ink:p.ink||null,items:art.cur().s,shift:ev.shiftKey,pts:[],mean:Math.sqrt(k[0]*k[1]),away:false,willClose:false,maxDist:0};
 if(!rub&&!lasso)Object.assign(live,brushStroke(tool,p,live.mean));
 if(rub)Object.assign(live,{eraserSize:eraser.size,eraserOpacity:eraser.opacity,rubSeen:new WeakSet()});
 try{ev.target?.setPointerCapture?.(ev.pointerId)}catch{}
 ev.preventDefault();getSelection()?.removeAllRanges();track(ev)}
function track(ev){const L=live;L.last=ev;if(L.art){if(page()===L.p)art.moveTo(ev);return}for(const e of (ev.type==='pointermove'&&ev.getCoalescedEvents?.().length?ev.getCoalescedEvents():[ev])){const q=spot(e,L),last=L.pts.at(-1);
  if(L.rub){const a=last||q;L.pts=[q];if(!L.ink)continue;const r=(L.eraserSize??eraser.size)/L.mean/Math.max(.5,Math.min(2,scale)),left=I.rubFade(L.items,a,q,r,L.eraserOpacity??eraser.opacity,L.rubSeen);if(left!==L.items){L.items=left;L.changed=true}continue}
  if(L.pen&&(L.t==='p'||L.t==='m')){q[2]=sense(L,e);tell({...L,range:L.wide},L.width*L.mean,e.pointerType)}
  else if(diagOn&&!L.rub&&!L.lasso){tell({felt:null,raw:e.pressure,range:null},L.width*L.mean,e.pointerType)}
  /* pressing harder on the spot makes the spot larger */
  if(last&&Math.hypot(q[0]-last[0],q[1]-last[1])<.04){if(q[2]!=null)last[2]=Math.max(last[2],q[2]);continue}
  L.pts.push(q);
  if(!L.rub&&!L.lasso&&L.pts.length>=2){const d0=Math.hypot(q[0]-L.pts[0][0],q[1]-L.pts[0][1]),tol=clamp((L.touch?20:14)/(scale*96/25.4)/L.mean,1.5,12);if(d0>L.maxDist)L.maxDist=d0;if(L.maxDist>=Math.max(5,tol*1.5))L.away=true;L.willClose=autoClose&&L.away&&L.pts.length>=6&&d0<=tol&&I.pathLength(L.pts)>=Math.max(18,tol*3)}}
 if(!L.frame)L.frame=requestAnimationFrame(()=>{L.frame=0;if(live===L)draw(L)})}
function draw(L){if(page()!==L.p||!$('paper'))return;const rest=()=>I.change(L.ink,art.cur().i,()=>({s:L.items}));if(L.rub){if(L.changed)show(rest());return}
 const under=!L.lasso&&art.cur().u,base=sheet(under).firstChild,box=!L.lasso&&L.p.ink?.L&&[...base.children].find(c=>c.__id===art.cur().i)||base;if(!L.p.ink)box.setAttribute('transform','translate('+L.g.l+' '+L.g.t+')');if(!L.node||L.node.parentNode!==box){L.node=document.createElementNS('http://www.w3.org/2000/svg','g');box.append(L.node)}
 if(L.lasso){L.node.replaceChildren(dash('path',{d:'M'+ringOf(L).map(q=>q[0].toFixed(2)+' '+q[1].toFixed(2)).join('L')+(art.shape==='rect'?'Z':'')}));return}
 const nodes=I.parts([finished(L)]).map(I.pathNode);if(L.willClose)nodes.push(closeSnapNode(L));L.node.replaceChildren(...nodes)}
function closeSnapNode(L){const p0=L.pts[0],p1=L.pts.at(-1),g=document.createElementNS('http://www.w3.org/2000/svg','g'),r=clamp(2.2/L.mean,1.2,4.5);g.append(dash('line',{x1:p1[0].toFixed(2),y1:p1[1].toFixed(2),x2:p0[0].toFixed(2),y2:p0[1].toFixed(2),'stroke-width':r*.22}),dash('circle',{cx:p0[0].toFixed(2),cy:p0[1].toFixed(2),r:r.toFixed(2),fill:'#2c75c828','stroke-width':r*.28,'stroke-dasharray':'none'}));return g}
/* what is drawn round things: the line itself, or a rectangle from its two ends */
const ringOf=L=>{if(art.shape!=='rect')return L.pts;const a=L.pts[0],b=L.pts.at(-1);return [a,[b[0],a[1]],b,[a[0],b[1]]]};
function stop(ok){const L=live;if(!L)return;live=null;cancelAnimationFrame(L.frame);L.node?.remove();if(L.pen)lastPen=now();if(L.art){art.end(ok&&page()===L.p,L.last);options();return}if(page()!==L.p)return;
 if(L.lasso){if(ok){const b=L.pts,far=Math.max(...b.map(q=>Math.hypot(q[0]-b[0][0],q[1]-b[0][1])));if(far<2)art.tap(L.last);else art.ring(ringOf(L),L.shift)}return}
 if(L.rub){if(!L.changed)return;if(ok)keep(L.p,I.change(L.ink,art.cur().i,()=>({s:L.items})));else show(L.p.ink||null);return}
 if(!ok||!L.pts.length)return;if(I.layersOf(L.p.ink).reduce((n,l)=>n+(L.p.ink?.L?I.leaves(l.s):l.s).length,0)>=I.MAX-1){toast('한 쪽에 쓸 수 있는 필기 양을 넘었습니다.');return}
 addRecentColor(L.color);
 const doneStroke=finished(L);
 keep(L.p,I.change(L.p.ink||null,art.cur().i,l=>({s:[...l.s,doneStroke]}),[L.g.cw,L.g.ch]));
 tellSaved(doneStroke,L.pen?'pen':L.touch?'touch':'mouse')}
/* one stroke = one step of 실행 취소 at once; the browser storage is written when the pen rests, so writing never waits for it */
function keep(p,ink,replace=false){if(!replace)ink=I.keepPaper(p.ink,ink);if(ink)p.ink=ink;else delete p.ink;show(p.ink||null);NBEditStep();creativeRefresh();if(!dirty){dirty=true;since=now()}clearTimeout(timer);timer=setTimeout(flush,now()-since>4000?0:500)}
function flush(){if(!dirty)return;clearTimeout(timer);dirty=false;if(save())warned=false;else if(!warned){warned=true;storageWarning()}}
const clearName=()=>art.layers().length>1?'이 레이어 모두 지우기':'이 쪽 필기 모두 지우기';
function clear(){const p=page();if(!p.ink){toast('이 쪽에는 필기가 없습니다.');return}if(art.blocked())return;keep(p,p.ink.L?.length>1?I.change(p.ink,art.cur().i,()=>({s:[]})):null);art.refresh();toast('필기를 지웠습니다. ↶로 되돌릴 수 있습니다.')}
/* ---------- handwriting to words ----------
   Writing with the pen tool is kept as it is. Words come about in two ways only: the device's own handwriting input in the
   text sheet, or here, for strokes the person has chosen. The browser's recogniser reads them when it knows Korean, otherwise
   ink-reader.js does, on this device; nothing is sent anywhere. The strokes stay in the text box and can come back. */
function dash(t,a){const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const [k,v] of Object.entries({fill:'#2c75c814',stroke:'#2c75c8','stroke-width':.35,'stroke-dasharray':'1.4 1',...a}))e.setAttribute(k,v);return e}
function picture(list){const [a,b,c,d]=I.bounds(list),w=c-a+4,h=d-b+4,k=Math.min(12,1600/w,1200/h),cv=el('canvas');cv.width=Math.ceil(w*k);cv.height=Math.ceil(h*k);const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.scale(k,k);I.paint(x,{v:1,box:[1,1],s:list},{l:2-a,t:2-b,cw:1,ch:1});const im=el('img','pen-source');im.src=cv.toDataURL('image/png');im.alt='원본 손글씨';return im}
async function reader(){if(typeof navigator.createHandwritingRecognizer!=='function'||typeof HandwritingStroke!=='function')return null;for(const languages of [['ko','en'],['ko'],['en']])try{const r=await navigator.createHandwritingRecognizer({languages});if(r)return {r,languages}}catch{}return null}
async function read(list){const k=await reader();if(!k)return null;const out=[];try{for(const row of I.rows(list.filter(s=>s.t==='p'))){const d=k.r.startDrawing({recognitionType:'text',inputType:'stylus',alternatives:3});for(const s of row.s){const q=new HandwritingStroke();for(const [x,y] of I.decode(s))q.addPoint({x:x*10,y:y*10});d.addStroke(q)}const got=await d.getPrediction();d.clear?.();out.push((got||[]).map(g=>g.text).filter(Boolean))}}catch{return {languages:k.languages,rows:null}}finally{try{k.r.finish()}catch{}}return {languages:k.languages,rows:out}}
async function convert(){const p=page(),from0=art.picked.slice(),list=I.plain(from0);if(!list.some(s=>s.t==='p')){toast('글자로 바꿀 손글씨가 없습니다.');return}const box=openStudio('손글씨를 글자로 바꾸기','원본 손글씨는 글상자가 보관합니다. 언제든 되돌릴 수 있습니다.',false),say=mk('p','pen-say','글씨를 읽고 있습니다.'),pickRow=mk('div','pen-guess'),ta=el('textarea','pen-words');say.setAttribute('role','status');ta.rows=Math.min(8,Math.max(3,I.rows(list).length+1));ta.dir='auto';ta.spellcheck=false;ta.setAttribute('aria-label','바꿀 글자');let guess='';
 const go=mk('button','primary','글상자로 바꾸기',()=>{const t=ta.value.replace(/\r\n?/g,'\n').trim();if(!t){toast('바꿀 글자를 적어 주세요.');ta.focus();return}go.disabled=true;make(p,list,t,from0).then(done=>{if(done&&ta.isConnected)closeStudio()}).finally(()=>{go.disabled=false})}),acts=mk('div','studio-actions');acts.append(go);const from=mk('a','pen-credit','글씨 인식 모델 출처: korean-handwriting-rec, AI 허브(aihub.or.kr)');from.href='hand/NOTICE.txt';from.target='_blank';from.rel='noopener';box.append(picture(list),say,pickRow,ta,acts,from);dialog.draft=()=>!!ta.value.trim()&&ta.value!==guess;ta.focus();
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
 const others=p.blocks.filter(z=>z.id!==q.id&&!z.hidden&&!scoped(z)),own=new Set(q.inkSource?.s),[sx,sy]=p.ink?I.scale(p.ink,g):[1,1],near=[...others.map(mm),...I.strokes(p.ink).filter(s=>s.t==='p'&&!own.has(s)).map(s=>{const b=I.bounds([s]);return [b[0]*sx,b[1]*sy,b[2]*sx,b[3]*sy]})].filter(r=>!cross(r,start));
 const cx=(start[0]+start[2])/2,cy=(start[1]+start[3])/2,home=others.filter(z=>NBWriting.writable(z)&&!z.inkSource).map(mm).find(r=>cx>=r[0]&&cx<=r[2]&&cy>=r[1]&&cy<=r[3]&&start[2]<=r[2]+1),pad=q.padding??PAD,least=2*pad+NBTextSpacing.layout(q,p).font*1.3,x=clamp(start[0]-pad,0,Math.max(0,g.cw-least)),top=Math.max(0,start[1]-pad);
 return ()=>{let right=Math.min(g.cw,home?home[2]:g.cw),y=top,s;const over=r=>r[0]<x+s.w-pad&&r[2]>x+pad;
  for(let i=0;i<4;i++){s=size(p,q,Math.max(least,right-x),g);const side=near.filter(r=>r[0]>=start[2]-.5&&r[0]<x+s.w-pad&&r[1]<y+s.h-pad&&r[3]>y+pad);if(!side.length)break;right=Math.min(...side.map(r=>r[0]))}
  const floor=Math.min(g.ch,...near.filter(r=>r[1]>=start[3]-.5&&over(r)).map(r=>r[1]+pad)),need=y+s.h-floor;if(need>0){const roof=Math.max(0,...near.filter(r=>r[3]<=start[1]+.5&&over(r)).map(r=>r[3]-pad));y-=Math.min(need,Math.max(0,y-roof))}
  const h=Math.min(s.h,g.ch-y);Object.assign(q,{x:x/g.cw*100,y:y/g.ch*100,w:s.w/g.cw*100,h:h/g.ch*100});return y+s.h<=floor+.1}}
/* a box still as it was fitted goes on fitting while its words are corrected; one that was given another size is left alone */
function refit(q){if(!q?.inkSource||!q.text)return null;const p=page(),g=geo(),pad=q.padding??PAD,t={...q},at=[q.x*g.cw/100+pad,q.y*g.ch/100+pad,(q.x+q.w)*g.cw/100-pad,(q.y+q.h)*g.ch/100-pad];fitter(p,t,at)();return Math.abs(t.w-q.w)*g.cw<60&&Math.abs(t.h-q.h)*g.ch<60&&Math.abs(t.y-q.y)*g.ch<60?fitter(p,q,at):null}
/* letters of a web font arrive in parts: have those of these words before measuring */
async function lettersOf(p,q){const {host,n}=stage(p,q);try{const c=getComputedStyle(n);await Promise.race([document.fonts.load(c.fontWeight+' 16px '+c.fontFamily,q.text),new Promise(r=>setTimeout(r,2000))])}catch{}finally{host.remove()}}
async function make(p,list,text,items){const home=()=>I.layersOf(p.ink).find(l=>items.every(s=>l.s.includes(s))),gone=()=>page()!==p||!p.ink||!home();if(gone()){toast('그사이 필기가 바뀌었습니다. 다시 골라 주세요.');return false}if(p.blocks.length>=500){toast('영역은 최대 500개까지 추가할 수 있습니다.');return false}
 const g=geo(),[sx,sy]=I.scale(p.ink,g),[a,b0,c,d]=I.bounds(list),start=[a*sx,b0*sy,c*sx,d*sy],cx=(start[0]+start[2])/2/g.cw*100,cy=(start[1]+start[3])/2/g.ch*100,under=p.blocks.find(q=>NBWriting.writable(q)&&!q.inkSource&&q.type!=='table'&&cx>=q.x&&cx<=q.x+q.w&&cy>=q.y&&cy<=q.y+q.h),like=under||p.blocks.findLast(q=>q.type==='text'&&q.text&&!q.hidden&&!q.decoration);
 const q=b('text',0,0,50,10,'',text);for(const k of LOOK)if(like&&like[k]!=null)q[k]=like[k];q.inkSource={v:list.some(s=>s.b||s.sf)?3:1,box:p.ink.box,s:list};await lettersOf(p,q);if(gone()){toast('그사이 필기가 바뀌었습니다. 다시 골라 주세요.');return false}
 const free=fitter(p,q,start)();NBEditStep();p.blocks.push(q);const mine=new Set(items),rest=I.change(p.ink,home().i,l=>({s:l.s.filter(s=>!mine.has(s))}));if(rest)p.ink=rest;else delete p.ink;art.picked=[];render();options();toast('글상자로 바꿨습니다. 원본은 「손글씨로 되돌리기」로 돌아옵니다.'+(free?'':' 글이 길어 아래 내용과 겹치거나 쪽을 넘칠 수 있으니 「디자인」에서 확인해 주세요.'));return true}
function restore(id){const p=state.pages.find(p=>p.blocks.some(q=>q.id===id)),q=p?.blocks.find(q=>q.id===id);if(!q?.inkSource)return;p.ink=I.join(p.ink||null,q.inkSource,p===page()?art.cur().i:undefined);p.blocks=p.blocks.filter(x=>x!==q);if(selected===id)selected=null;render();toast('원본 손글씨로 되돌렸습니다. ↶로 취소할 수 있습니다.')}
/* in the text sheet: the original beside the words, and the way back */
function source(s,q){s.querySelector('.pen-orig')?.remove();if(!q?.inkSource)return;const o=mk('div','pen-orig');o.append(picture(q.inkSource.s),mk('button','','손글씨로 되돌리기',()=>{const id=q.id;NBQuickText.close(true);restore(id)}));s.ta.before(o)}
/* ---------- events ---------- */
/* a second finger, also beside the paper, means scrolling or zooming */
addEventListener('pointerdown',ev=>{if(live?.touch&&ev.pointerId!==live.id)stop(false)},true);
const mine=ev=>live&&ev.pointerId===live.id;
addEventListener('pointermove',ev=>{if(pan&&ev.pointerId===pan.id){if(!ev.buttons){pan=null;return}const x=pan.x-ev.clientX,y=pan.y-ev.clientY,t=canvas.scrollTop;pan.x=ev.clientX;pan.y=ev.clientY;canvas.scrollLeft+=x;canvas.scrollTop+=y;if(canvas.scrollTop===t)scrollBy(0,y);return}
 /* the button was let go outside the window */
 if(mine(ev)&&!live.touch&&M.desk&&!ev.buttons){stop(true);return}
 if(mine(ev)){track(ev);if(live.pen)lastPen=now()}},true);
addEventListener('pointerup',ev=>{const t=art.tapAt;if(t?.id===ev.pointerId){art.tapAt=null;if(!pinch&&Math.hypot(ev.clientX-t.x,ev.clientY-t.y)<8)art.tap(ev)}if(pan?.id===ev.pointerId)pan=null;if(mine(ev)){track(ev);stop(true)}},true);
/* a pen that the system interrupts keeps what is written; a finger does not */
addEventListener('pointercancel',ev=>{art.tapAt=null;if(pan?.id===ev.pointerId)pan=null;if(mine(ev))stop(live.pen)},true);
const brushCursor=mk('div','pen-brush-cursor');brushCursor.hidden=true;brushCursor.setAttribute('aria-hidden','true');body.append(brushCursor);
function updateCursor(ev){if(!write()||menuKind||eyedropper||ev.pointerType==='touch'||!['pen','marker','eraser'].includes(tool)||!onPaper(ev.target)){brushCursor.hidden=true;return}const wMm=tool==='eraser'?eraser.size*2:set[tool].width,diam=Math.max(4,wMm*scale*96/25.4);brushCursor.style.width=brushCursor.style.height=diam+'px';brushCursor.style.left=ev.clientX+'px';brushCursor.style.top=ev.clientY+'px';brushCursor.hidden=false}
canvas.addEventListener('pointermove',updateCursor);
canvas.addEventListener('pointerleave',()=>{brushCursor.hidden=true});
/* near the screen a pen already announces itself: then nothing on the paper may scroll, not even under a resting palm */
for(const t of ['pointerover','pointermove'])canvas.addEventListener(t,ev=>{if(ev.pointerType==='pen'&&!ev.buttons&&write()){if(!penSeen)saw(ev);if(draws()||M.desk&&tool==='hand'){lastPen=now();canvas.style.touchAction='none'}}});
canvas.addEventListener('pointerleave',ev=>{if(ev.pointerType==='pen')canvas.style.touchAction=''});
/* without that announcement (most iPads) the first touch decides: pen and palm do not scroll, a finger does */
canvas.addEventListener('touchstart',ev=>{if(!draws()||!onPaper(ev.target)||!ev.cancelable)return;const t=ev.changedTouches[0];if(t.touchType==='stylus'||live||now()-lastPen<600||Math.max(t.radiusX||0,t.radiusY||0)>32)ev.preventDefault()},{passive:false});
canvas.addEventListener('touchmove',ev=>{if(live&&ev.cancelable)ev.preventDefault()},{passive:false});
canvas.addEventListener('contextmenu',ev=>{if(busy()&&onPaper(ev.target))ev.preventDefault()});
/* with a drawing tool in hand Delete and Esc mean the handwriting, never the page behind it; a stroke is finished before anything else */
addEventListener('keydown',ev=>{if(ev.isComposing||ev.keyCode===229)return;if(ev.key==='Escape'&&eyedropper){ev.preventDefault();ev.stopImmediatePropagation();stopEyedropper();return}if(ev.key==='Escape'&&!menuKind&&!brushPanel.hidden&&brushPanel.contains(document.activeElement)){ev.preventDefault();ev.stopImmediatePropagation();setBrushPanel(false);return}if(ev.key==='Escape'&&!menuKind&&creativeDrawer.querySelector('.art-context:not([hidden])')){ev.preventDefault();ev.stopImmediatePropagation();creativeDrawer.querySelector('.art-context:not([hidden])').hidden=true;return}if(ev.key==='Escape'&&menuKind&&!NBKeyScope.covered()){ev.preventDefault();ev.stopImmediatePropagation();const commands=menu.querySelector('.art-context:not([hidden])');if(commands){commands.hidden=true;menu.querySelector('[aria-haspopup=menu]')?.focus();return}const rename=menu.querySelector('.art-layer-rename:focus');if(rename&&!ev.isComposing){rename.onkeydown(ev);return}art.endOpacity(false);shut();return}if(ev.isComposing||ev.keyCode===229||!busy()||NBKeyScope.covered()||ev.target instanceof Element&&ev.target.closest('input,textarea,select,[contenteditable]'))return;const del=ev.key==='Delete'||ev.key==='Backspace',esc=ev.key==='Escape',z=(ev.ctrlKey||ev.metaKey)&&live;if(!del&&!esc&&!z)return;if(!esc||live||art.picked.length||focused()){ev.preventDefault();ev.stopImmediatePropagation()}
 if(esc&&live)stop(false);else if(esc&&art.cropping)art.stopCrop();else if(esc&&art.picked.length)art.none();else if(esc&&focused())focus(false);else if(del&&!live&&(art.picked.length||art.layerFocused))art.command('delete')},true);
addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden){if(live)stop(live.pen);flush()}});
const baseSave=save;save=function(){dirty=false;clearTimeout(timer);return baseSave()};
const baseRender=renderPaper;renderPaper=function(){baseRender();pages();art.refresh();dockNow();creativeRefresh()};
window.NBPen={paper:()=>show_('paper',D.paper),openBrushStudio:()=>show_('brush',focused()?D.brush:row.querySelector('.pen-brush-lib-btn')||D.brush),material:()=>activeMaterial,setMaterial:(b,wMm)=>{if(b)selectMaterialBrush(b,false,wMm);else{activeMaterial=null;options()}},maxBrushWidth,rangeFor,setDiagnostics,recentBrushes:()=>[...recentBrushes],favoriteBrushes:()=>[...favoriteBrushes],customBrushPresets:()=>[...customBrushPresets],brushState:()=>({pen:{width:set.pen.width,opacity:set.pen.opacity},marker:{width:set.marker.width,opacity:set.marker.opacity},fill:{color:set.fill.color,opacity:set.fill.opacity,none:set.fill.none,rule:set.fill.rule},eraser:{...eraser}}),setBrush:(k,v)=>{if(k==='fill'){if(typeof v.color==='string')set.fill.color=v.color;if(Number.isFinite(v.opacity))set.fill.opacity=clamp(v.opacity,0,1);if(typeof v.none==='boolean')set.fill.none=v.none;if(v.rule==='nonzero'||v.rule==='evenodd')set.fill.rule=v.rule}else if(set[k]){if(Number.isFinite(v.width))set[k].width=clamp(r2w(v.width),.05,I.MAX_W);if(Number.isFinite(v.opacity))set[k].opacity=clamp(v.opacity,.05,1)}else if(k==='eraser'){if(Number.isFinite(v.size))eraser.size=clamp(v.size,.5,20);if(Number.isFinite(v.opacity))eraser.opacity=clamp(v.opacity,.1,1)}options()},get autoClose(){return autoClose},setAutoClose:v=>{autoClose=!!v;keepPrefs();options()},recentColors:()=>[...recentColors],addRecentColor,eyedrop:cb=>startEyedropper(cb||(c=>{const s=colorModel();s.color=c;if(tool==='fill')s.none=false;options()})),art,focus,drop,get focused(){return focused()},feel:()=>({...feel,gamma:feel.gamma??CURVE[feel.mode]}),setFeel:v=>{if(v.mode&&Object.hasOwn(CURVE,v.mode)){feel.mode=v.mode;delete feel.gamma}if(['size','opacity','both','none'].includes(v.target))feel.target=v.target;if(Number.isFinite(v.minRatio))feel.minRatio=clamp(v.minRatio,.05,1);if(Number.isFinite(v.minOpacity))feel.minOpacity=clamp(v.minOpacity,.05,1);keepFeel()},place,CURVE,source,restore,refit,press,busy,hintText,flush,choose,get tool(){return tool},get seen(){return penSeen}};
choose('text');
})();
