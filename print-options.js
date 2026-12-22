'use strict';
/* NB-PHASE02-RC-VERIFY-01: binder print options — direct-print quality, printed fold guides, default PDF crop marks. */
(function(){
const box=$('printOptions');if(!box)return;
const q=el('label','','바로 인쇄 품질'),sel=el('select');for(const [v,n] of [['standard','표준 · 빠름 (장식 약 200 DPI)'],['high','고품질 · 장식 300 DPI']]){const o=el('option','',n);o.value=v;sel.append(o)}q.append(sel);
const check=(text)=>{const l=el('label','check',text),i=el('input');i.type='checkbox';l.prepend(i);return [l,i]};
const [fl,fold]=check('접는 선 인쇄'),[cl,crop]=check('PDF 저장 시 재단선 기본 표시');
box.append(q,fl,cl);
function commit(mut){const next=clone(state);mut(next);if(!commitWorkspace(next,studio).ok){storageWarning();sync();return}state=next;render()}
sel.onchange=()=>commit(n=>{if(sel.value==='standard')delete n.printQuality;else n.printQuality=sel.value});
fold.onchange=()=>commit(n=>{n.guides={...(n.guides||{}),fold:fold.checked}});
crop.onchange=()=>commit(n=>{n.guides={...(n.guides||{}),crop:crop.checked}});
function sync(){sel.value=state.printQuality||'standard';fold.checked=state.guides?.fold!==false;crop.checked=!!state.guides?.crop}
const previous=render;render=function(...a){const r=previous.apply(this,a);sync();return r};sync();
})();
/* PA-PRINT-PRODUCT-EXPANSION-01: multi-up output (한 장에 여러 개) — same plan for direct print and PDF */
(function(){const box=$('printOptions');if(!box||typeof NBImpose==='undefined')return;
 const wrap=el('fieldset','impose-opts');wrap.append(el('legend','','한 장에 여러 개 배열'));
 const ck=(t)=>{const l=el('label','check',t),i=el('input');i.type='checkbox';l.prepend(i);return [l,i]};
 const [onL,on]=ck('켜기'),[mkL,mk]=ck('재단선 표시'),[dxL,dx]=ck('양면 (앞뒤 짝 맞춤 · 긴 쪽 넘김)'),[flL,fl]=ck('디자인이 하나면 용지를 가득 채우기');
 const sheetL=el('label','','용지'),sheet=el('select');for(const k of Object.keys(NBImpose.SHEETS)){const o=el('option','',k);o.value=k;sheet.append(o)}sheetL.append(sheet);
 const num=(t,min,max,step)=>{const l=el('label','',t),i=el('input');i.type='number';i.min=min;i.max=max;i.step=step;l.append(i);return [l,i]};
 const [cpL,cp]=num('디자인별 수량',1,500,1),[gpL,gp]=num('간격(mm)',0,20,.5);const info=el('p','impose-info','');
 wrap.append(onL,sheetL,cpL,gpL,mkL,dxL,flL,info);box.append(wrap);
 function sync(){const o=NBImpose.normalize(state.impose||{});on.checked=o.on;sheet.value=o.sheet;cp.value=o.copies;gp.value=o.gap;mk.checked=o.marks;dx.checked=o.duplex;fl.checked=o.fill;
  for(const x of [sheet,cp,gp,mk,dx,fl])x.disabled=!o.on;const [w,h]=dimensions();const pl=NBImpose.plan(w,h,o);
  info.textContent=!o.on?'작은 인쇄물(책갈피·명함·카드·태그·스티커 등)을 실제 크기 그대로 한 용지에 배열합니다.':pl.ok?`${o.sheet} ${pl.orientation==='landscape'?'가로':'세로'} · 한 장에 ${pl.per}개 (${pl.cols}×${pl.rows}) · 실제 크기 100%`:pl.reason}
 function commit(m){const next=clone(state);next.impose={...NBImpose.normalize(state.impose||{}),...m};if(!commitWorkspace(next,studio).ok){storageWarning();sync();return}state=next;render();sync()}
 on.onchange=()=>commit({on:on.checked});sheet.onchange=()=>commit({sheet:sheet.value});cp.onchange=()=>commit({copies:+cp.value});gp.onchange=()=>commit({gap:+gp.value});mk.onchange=()=>commit({marks:mk.checked});dx.onchange=()=>commit({duplex:dx.checked});fl.onchange=()=>commit({fill:fl.checked});
 const r0=window.render;if(typeof r0==='function'){window.render=function(){const r=r0.apply(this,arguments);try{sync()}catch(e){}return r}}sync()})();
