'use strict';
/* NB-PHASE02-PREMIUM-AESTHETICS-01 UI: collections, seal maker + saved seals, paper texture, high-resolution PNG. */
(function(){
const P=NBPremium,D=NBDecoration;
function contentDims(){const [w,h]=dimensions(),m=margins(state.pages.indexOf(page()));return [w-m.l-m.r,h-m.t-m.b]}
function edit(mutator,selection){
 const next=clone(state),p=next.pages.find(x=>x.id===next.active)||next.pages[0];
 try{if(mutator(p,next)===false)return false;if(!commitWorkspace(next,studio).ok){storageWarning();return false}state=next;if(selection!==undefined)selected=selection;render();return lastSaveOK}
 catch(e){toast(e.message||'적용하지 못했습니다.');return false}
}
function preview(canvas,pageLike,w=148,h=210,m=12){
 const k=1.6;canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);const c=canvas.getContext('2d');if(!c)return;c.setTransform(k,0,0,k,0,0);
 const paper=pageLike.background||'#ffffff';c.fillStyle=paper;c.fillRect(0,0,w,h);if(pageLike.texture)P.paintTexture(c,pageLike.texture,w,h,paper);
 const cw=w-2*m,ch=h-2*m;for(const b of pageLike.blocks)if(b.decoration)D.paint(c,b.decoration,m+cw*b.x/100,m+ch*b.y/100,cw*b.w/100,ch*b.h/100,{paper,blend:true});
 c.fillStyle=pageLike.mood?.ink||'#333';c.globalAlpha=.25;for(let i=0;i<6;i++)c.fillRect(m+cw*.22,m+ch*(.42+i*.06),cw*.56,.5);c.globalAlpha=1;
}
function sealPreview(canvas,s,px=120){canvas.width=px*2;canvas.height=px*2;const q=P.sealBlock(s,()=>'preview',[100,100],{});const r=D.get(s.kind).ratio,w=r>1?40:34,h=w/r;const c=canvas.getContext('2d');if(!c)return;c.setTransform(canvas.width/44,0,0,canvas.height/44,0,0);c.fillStyle='#fffdf8';c.fillRect(0,0,44,44);D.paint(c,q.decoration,(44-w)/2,(44-h)/2,w,h,{paper:'#fffdf8'})}
function download(blob,name){const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function pngSection(body){
 /* high resolution export */
 body.append(el('h3','','고해상도 이미지'));
 const [dl,ds]=selector('해상도',[['300','300 DPI · 인쇄'],['600','600 DPI · 고해상도']],'300'),status=el('p','premium-note','');
 const ex=btn('현재 페이지 PNG 저장',async()=>{if(typeof NBCommercial==='undefined'){toast('이미지 출력 모듈을 찾을 수 없습니다.');return}ex.disabled=true;status.textContent='이미지를 만드는 중…';
  try{const i=state.pages.indexOf(page()),r=await NBCommercial.paint(clone(state),i,{dpi:Number(ds.value),bleed:0,crop:false});const blob=await new Promise((res,rej)=>r.canvas.toBlob(b=>b?res(b):rej(Error('PNG 변환 실패')),'image/png'));
   download(blob,NBFileName.file(state.name,'이미지','png',(i+1)+'쪽_'+ds.value+'dpi'));status.textContent=r.canvas.width+' × '+r.canvas.height+' px 저장';if(r.warnings.some(w=>w.level==='error'))toast('출력 검사 경고가 있습니다. PDF 저장 화면에서 확인하세요.')}
  catch(e){status.textContent='';toast(e.message||'이미지를 만들지 못했습니다.')}finally{ex.disabled=false}},'full');
 body.append(dl,ex,status);
}
const DSX=typeof NBDesignSystem!=='undefined'?NBDesignSystem:null;
function open(){if(DSX&&!DSX.legacyVisible(studio)){const body=openStudio('고해상도 이미지 · 인장','현재 페이지를 인쇄용 고해상도 PNG로 저장합니다. 인장·마감 효과·종이 질감·컬렉션은 관리 도구에서 「꾸미기 장식 보이기」를 켜면 다시 나타납니다.');DSX.banner(body,open);pngSection(body);return}openLegacyPremium()}
function openLegacyPremium(){
 const body=openStudio('프리미엄 · 인장','소장하고 선물하고 싶은 마감을 더합니다. 금박·은박·진주·반짝이·양각·음각은 화면과 PDF, 일반 프린터를 위한 디지털 표현입니다.');if(DSX)DSX.banner(body,open);
 /* collections */
 body.append(el('h3','','프리미엄 컬렉션'),el('p','premium-note','현재 페이지에 분위기·종이 질감·장식을 한 번에 적용합니다. 글과 기존 영역은 그대로 남고, 실행 취소(Ctrl+Z)로 되돌릴 수 있습니다.'));
 const grid=el('div','premium-grid');
 for(const col of P.collections){const card=el('div','premium-card'),cv=el('canvas');const demo={id:'demo',blocks:[]};P.applyCollection(demo,col.id,()=>'d',[124,186]);preview(cv,demo);
  card.append(cv,el('strong','',col.name),el('small','',col.desc),btn('현재 페이지에 적용',()=>{if(edit(p=>{P.applyCollection(p,col.id,uid,contentDims())},null)){closeStudio();toast(col.name+' 적용 · 금박·양각은 디지털 효과입니다')}},'primary full'));grid.append(card)}
 body.append(grid);
 /* seal maker */
 body.append(el('h3','','인장 만들기'));
 const draft={id:'',name:'',kind:'seal-wax',text:'J',color:D.get('seal-wax').color,finish:'flat'};
 const box=el('div','premium-seal'),cv=el('canvas'),form=el('div');
 const [kl,ks]=selector('종류',P.sealKinds.map(k=>[k,D.get(k).name]),draft.kind),tl=el('label','','글자 (이름·이니셜 1~4자)'),ti=el('input'),cl=el('label','','색상'),ci=el('input'),[fl,fs]=selector('마감 효과',D.finishes.map(f=>[f[0],f[1]]),draft.finish);
 ti.value=draft.text;ti.maxLength=8;ci.type='color';ci.value=draft.color;tl.append(ti);cl.append(ci);
 const redraw=()=>{if(!D.validSeal({text:ti.value}))return;draft.text=ti.value.trim();sealPreview(cv,draft)};
 ks.onchange=()=>{draft.kind=ks.value;draft.color=D.get(ks.value).color;ci.value=draft.color;draft.finish=ks.value==='seal-monogram'?'gold':'flat';fs.value=draft.finish;redraw()};ti.oninput=redraw;ci.oninput=()=>{draft.color=ci.value;redraw()};fs.onchange=()=>{draft.finish=fs.value;redraw()};
 const addSeal=s=>{if(!D.validSeal({text:s.text})){toast('인장 글자는 1~4자로 입력해 주세요.');return}if(page().blocks.length>=500){toast('영역은 최대 500개까지 추가할 수 있습니다.');return}const q=P.sealBlock(s,uid,contentDims(),page());if(edit(p=>{p.blocks.push(q)},q.id)){closeStudio();toast(D.get(s.kind).name+' 추가 완료')}};
 const saved=el('div');
 function drawSaved(){saved.replaceChildren();const list=studio.seals||[];if(!list.length)saved.append(el('p','muted','저장한 인장이 없습니다.'));for(const s of list){const row=el('div','premium-saved'),c=el('canvas');sealPreview(c,s,38);row.append(c,el('span','',s.name+' · '+s.text),btn('추가',()=>addSeal(s)),btn('삭제',()=>{if(!confirm('이 인장을 삭제할까요? 이미 페이지에 놓인 인장은 그대로 남습니다.'))return;if(updateStudio(n=>{n.seals=(n.seals||[]).filter(x=>x.id!==s.id)}))drawSaved()},'danger'));saved.append(row)}}
 const actions=el('div','premium-row');actions.append(btn('페이지에 추가',()=>addSeal(draft),'primary'),btn('내 인장으로 저장',()=>{
  if((studio.seals||[]).length>=30){toast('내 인장은 최대 30개까지 저장할 수 있습니다.');return}const name=prompt('인장 이름',draft.text+' '+D.get(draft.kind).name);if(name==null||!name.trim())return;
  const s={...draft,id:uid(),name:name.trim().slice(0,40)};if(!P.validSeal(s)){toast('인장 이름과 글자를 확인해 주세요.');return}if(updateStudio(n=>{n.seals=[...(n.seals||[]),s]})){drawSaved();toast('내 인장에 저장했습니다.')}}));
 form.append(kl,tl,cl,fl,actions);box.append(cv,form);body.append(box,el('h3','','내 인장'),saved);sealPreview(cv,draft);drawSaved();
 /* paper texture */
 body.append(el('h3','','종이 질감'));
 const cur=page().texture,[tl2,ts]=selector('질감',[['none','없음'],...P.textures.map(t=>[t[0],t[1]])],cur?.id||'none'),sl=el('label','','질감 강도 '),srVal=el('span','premium-val',Math.round((cur?.strength??.6)*100)+'%'),sr=el('input'),[scl,sc]=selector('적용 범위',[['current','현재 페이지'],['all','바인더 전체']],'current');
 sr.type='range';sr.min=0;sr.max=100;sr.value=Math.round((cur?.strength??.6)*100);sr.oninput=()=>{srVal.textContent=sr.value+'%'};sl.append(srVal,sr);
 const row=el('div','premium-row');row.append(btn('질감 적용',()=>{const t=ts.value==='none'?null:{id:ts.value,strength:Number(sr.value)/100};if(t&&!P.validTexture(t))return;
  if(edit((p,next)=>{for(const q of sc.value==='all'?next.pages:[p]){if(t)q.texture={...t};else delete q.texture}})){closeStudio();toast(t?'종이 질감을 적용했습니다.':'종이 질감을 제거했습니다.')}},'primary'));
 body.append(tl2,sl,scl,row,el('p','premium-note','질감은 화면·바로 인쇄·PDF에 같은 무늬로 그려집니다. 실제 종이 재질을 바꾸지는 않으므로, 실물 질감은 코튼지·한지 같은 용지 선택과 함께 쓰는 것이 가장 자연스럽습니다.'));
 pngSection(body);
 body.append(el('h3','','실제 후가공 안내'),el('p','premium-note','실제 금박·은박·형압(양각·음각)·밀랍은 인쇄소나 공방의 후가공으로만 만들 수 있습니다. 이 화면의 효과는 그 느낌을 색과 빛으로 옮긴 디지털 모사이며, 상품 설명에는 "금박 느낌 인쇄"처럼 구분해 표기하세요. 실제 후가공을 맡길 때는 해당 장식만 남긴 페이지를 별도 PDF로 저장해 인쇄소와 판 데이터를 협의하세요.'));
}
$('premiumDesign').onclick=open;
})();
