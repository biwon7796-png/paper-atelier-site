'use strict';
(function(){
const D=NBDecoration,A=typeof NBDesignAssets!=='undefined'?NBDesignAssets:null;
function sampleSize(item){if(item.category==='tape'||item.category==='highlight')return [54,10];const r=item.ratio,w=Math.min(64,44*r);return [w,w/r]}
function edit(mutator,selection){
 const next=clone(state),p=next.pages.find(p=>p.id===next.active)||next.pages[0];
 try{if(mutator(p)===false)return false;if(!commitWorkspace(next,studio).ok){storageWarning();return false}
 state=next;if(selection!==undefined)selected=selection;render();return lastSaveOK}
 catch(e){toast(e.message||'장식을 변경하지 못했습니다.');return false}
}
function add(item){
 const [w,h]=dimensions(),m=margins(state.pages.indexOf(page()));
 if(page().blocks.length>=500){toast('영역은 최대 500개까지 추가할 수 있습니다.');return false}
 const q=D.create(item.id,uid,[w-m.l-m.r,h-m.t-m.b],page());
 /* background illustrations sit behind existing content; everything else goes on top as before */
 if(edit(p=>{if(item.category==='illustration')p.blocks.unshift(q);else p.blocks.push(q)},q.id)){closeStudio();toast(item.name+' 추가 완료');return true}return false;
}
const DS=typeof NBDesignSystem!=='undefined'?NBDesignSystem:null;
function open(){if(DS&&!DS.legacyVisible(studio))return openRenewal();const body=openLegacy();if(DS)DS.banner(body,open)}
function openRenewal(){
 const body=openStudio('꾸미기 · 장식','새 디자인 장식은 「디자인 자산」에서 고릅니다. 여기에는 인쇄용 안내선만 있습니다.');DS.banner(body,open);
 const grid=el('div','decoration-grid');for(const item of D.catalog.filter(i=>DS.isFunctionalDecoration(i.id))){const b=btn('',()=>add(item),'decoration-choice');b.type='button';b.setAttribute('aria-label',item.name+' 추가');const c=el('canvas','decoration-sample');D.drawCanvas(c,{id:item.id,color:item.color,angle:0,opacity:1},item.id==='fold-v'?6:54,item.id==='fold-v'?50:6);b.append(c,el('span','',item.name));grid.append(b)}
 body.append(el('h3','','안내선'),grid);return body;
}
function openLegacy(){
 const body=openStudio('꾸미기 · 장식','필요한 장식을 골라 현재 페이지에 배치하세요.');
 const tabs=el('div','decoration-tabs'),grid=el('div','decoration-grid'),list=el('div','decoration-list'),note=el('p','hint decoration-note');
 const mood=page().mood,rec=A&&mood?A.recommend(mood.id):null;
 let category=rec?'recommend':'sticker';
 function mine(){
  const box=el('div','asset-mine');
  const go=(label,after)=>btn(label,()=>{closeStudio();const add=document.querySelector('[data-add="image"]');if(!add){toast('이미지 영역을 추가할 수 없습니다.');return}add.click();after()},'full');
  box.append(el('p','hint','사진·손그림·로고 같은 내 이미지를 현재 페이지에 넣습니다. PNG·JPG·WebP, 2MB 이하.'),
   go('이미지 파일 선택',()=>$('blockSettings').querySelector('input[type=file]')?.click()),
   go('클립보드 이미지 붙여넣기',()=>{const b=[...$('blockSettings').querySelectorAll('button')].find(x=>x.textContent.includes('붙여넣기'));b?b.click():toast('이미지 영역을 선택한 뒤 Ctrl+V를 누르세요.')}),
   el('p','hint','다른 사람이 만든 사진·그림·캐릭터는 권리자의 허락을 받은 경우에만 사용하세요. 판매용 제작물에는 특히 주의가 필요합니다.'),el('p','hint','종이 전체 배경 사진은 「분위기 · 내 스타일」의 배경 이미지에서 선택합니다. 이미지 영역을 선택한 상태에서 Ctrl+V로도 붙여넣을 수 있습니다.'));
  return box;
 }
 function draw(){
  tabs.replaceChildren();grid.replaceChildren();note.textContent='';
  const all=[...(rec?[['recommend','추천']]:[]),...(D.tabs||D.groups),['mine','내 이미지']];
  for(const [id,name] of all){let b=btn(name,()=>{category=id;draw()},'decoration-tab');b.setAttribute('aria-pressed',String(category===id));tabs.append(b)}
  if(category==='mine'){grid.append(mine());return}
  const items=category==='recommend'?rec.decorations.map(D.get).filter(Boolean):D.catalog.filter(i=>(i.tab||i.category)===category);
  if(category==='recommend')note.textContent='「'+mood.name+'」 분위기에 어울리는 장식입니다.';
  else if(category==='illustration')note.textContent='배경 삽화는 본문 뒤에 은은하게 깔립니다. 표시 강도로 농도를 조절하세요.';
  for(const item of items){const b=btn('',()=>add(item),'decoration-choice');b.type='button';b.setAttribute('aria-label',item.name+' 추가');
   const c=el('canvas','decoration-sample');const [w,h]=sampleSize(item);D.drawCanvas(c,{id:item.id,color:item.color,angle:0,opacity:item.category==='illustration'?.9:D.defaultOpacity?D.defaultOpacity(item):1},w,h);b.append(c,el('span','',item.name));grid.append(b)}
 }
 function drawList(){list.replaceChildren();for(const q of page().blocks.filter(D.isDecoration)){
  const row=el('div','decoration-row'),name=D.get(q.decoration.id).name;
  row.append(el('span','',name),btn('선택',()=>{selected=q.id;renderPaper();renderBlockSettings();closeStudio()}),btn('삭제',()=>{if(confirm(name+' 장식을 삭제할까요?')&&edit(p=>{p.blocks=p.blocks.filter(b=>b.id!==q.id)},selected===q.id?null:selected))drawList()},'danger'));list.append(row)
 }if(!list.children.length)list.append(el('p','muted','현재 페이지에 장식이 없습니다.'))}
 body.append(tabs,note,grid,el('h3','','현재 페이지 장식'),list);draw();drawList();return body;
}
$('decorationDesign').onclick=open;
const previous=renderBlockSettings;
renderBlockSettings=function(){
 previous();const selectedBlock=block();if(!D.isDecoration(selectedBlock))return;
 const q=selectedBlock,item=D.get(q.decoration.id),holder=$('blockSettings'),pane=el('div','blockinfo decoration-settings');
 holder.replaceChildren(pane);pane.append(el('strong','',item.name));
 function set(k,v){edit(p=>D.change(p.blocks.find(b=>b.id===q.id),k,v),q.id)}
 function number(label,key,value,min,max,step=1){const l=el('label','',label),n=el('input');n.type='number';n.value=Math.round(value*10)/10;n.min=min;n.max=max;n.step=step;n.onchange=()=>{if(n.value.trim()==='')return;const v=Number(n.value);if(Number.isFinite(v))set(key,clamp(v,min,max))};l.append(n);return l}
 let row=el('div','two');row.append(number('가로 위치 (%)','x',q.x,0,100-q.w,.5),number('세로 위치 (%)','y',q.y,0,100-q.h,.5),number('너비 (%)','w',q.w,2,100-q.x,.5),number('높이 (%)','h',q.h,2,100-q.y,.5),number('회전 (°)','angle',q.decoration.angle,-180,180));
 const col=el('label','','장식 색상'),color=el('input');color.type='color';color.value=q.decoration.color;color.onchange=()=>set('color',color.value);col.append(color);row.append(col);pane.append(row);
 const l=el('label','','표시 강도 '+Math.round(q.decoration.opacity*100)+'%'),range=el('input');range.type='range';range.min=10;range.max=item.category==='highlight'?60:100;range.value=Math.round(q.decoration.opacity*100);range.onchange=()=>set('opacity',Number(range.value)/100);l.append(range);pane.append(l);
 if(D.fullPage(item)){const l=el('label','','적용 범위'),s=el('select');for(const [v,n] of [['content','본문 영역'],['margin','여백 띠 (본문과 겹치지 않음)'],['page','전체 페이지']]){const o=el('option','',n);o.value=v;s.append(o)}s.value=q.decoration.scope||'content';s.onchange=()=>set('scope',s.value);l.append(s);pane.append(l);if(s.value==='page')pane.append(el('p','hint','가정용 프린터는 용지 가장자리 3~5mm를 인쇄하지 못해 일부가 잘릴 수 있습니다.'))}
 if(item.category!=='guide'){const [fl,fs]=(()=>{const l=el('label','','마감 효과'),s=el('select');for(const [v,n] of D.finishes){const o=el('option','',n);o.value=v;s.append(o)}s.value=q.decoration.finish||'flat';s.onchange=()=>set('finish',s.value);l.append(s);return [l,s]})();pane.append(fl);
  if((q.decoration.finish||'flat')!=='flat'){const sl=el('label','','효과 강도 '+Math.round((q.decoration.strength??.7)*100)+'%'),sr=el('input');sr.type='range';sr.min=0;sr.max=100;sr.value=Math.round((q.decoration.strength??.7)*100);sr.onchange=()=>set('strength',Number(sr.value)/100);sl.append(sr);pane.append(sl,el('p','hint','금박·은박·진주·반짝이·양각·음각은 화면과 일반 프린터용 디지털 표현입니다. 실제 금박·형압 가공은 인쇄소 후가공이 필요합니다.'))}}
 if(item.category==='seal'){const tl=el('label','','인장 글자 (1~4자)'),ti=el('input');ti.maxLength=8;ti.value=q.decoration.seal.text;ti.onchange=()=>{const v=ti.value.trim();if(!D.validSeal({text:v})){toast('인장 글자는 1~4자로 입력해 주세요.');ti.value=q.decoration.seal.text;return}set('sealText',v)};tl.append(ti);pane.append(tl)}
 const layers=el('div','rowbtn');layers.append(btn('맨 앞으로',()=>edit(p=>{const i=p.blocks.findIndex(b=>b.id===q.id);p.blocks.push(p.blocks.splice(i,1)[0])},q.id)),btn('맨 뒤로',()=>edit(p=>{const i=p.blocks.findIndex(b=>b.id===q.id);p.blocks.unshift(p.blocks.splice(i,1)[0])},q.id)));pane.append(layers);
 const actions=el('div','rowbtn');actions.append(btn('복제',()=>{if(page().blocks.length>=500){toast('영역은 최대 500개까지 추가할 수 있습니다.');return}const copy=NoteBinderHistory.duplicateBlock(q,uid);edit(p=>p.blocks.push(copy),copy.id)}),btn('삭제',()=>edit(p=>{p.blocks=p.blocks.filter(b=>b.id!==q.id)},null),'danger'));pane.append(actions,btn('선택 해제',()=>{selected=null;renderPaper();renderBlockSettings()},'full'));
 if(item.category==='highlight')pane.append(el('p','hint','반투명 강조를 페이지 위에 놓습니다. 본문 자체는 변경하지 않습니다.'));
 if(D.fullPage(item)&&item.category==='frame')pane.append(el('p','hint','테두리는 본문 영역 가장자리에 그려집니다. 글과 겹치면 여백을 넓히거나 글 영역을 조금 안쪽으로 옮기세요.'));
 if(item.category==='illustration')pane.append(el('p','hint','배경 삽화입니다. 표시 강도 20~40%가 글 읽기에 편합니다. 가장자리를 끌어 위치를 옮길 수 있습니다.'));
};
(typeof window!=='undefined'?window:globalThis).NBDecorationUI={add,catalog:()=>D.catalog.filter(i=>!(DS&&DS.isFunctionalDecoration(i.id)))};
})();
