/* Paper controls inside the existing pen studio; NBInk, NBAssetStore and workspace history own the work. */
(function(){'use strict';
const P=NBPaper,I=NBInk,mk=(t,c,text)=>{const e=document.createElement(t);if(c)e.className=c;if(text)e.textContent=text;return e},button=(text,fn,c='')=>{const b=mk('button',c,text);b.type='button';b.onclick=fn;return b},label=(text,...controls)=>{const l=mk('label','paper-field'+(controls.length>1?' has-val':''));l.append(mk('span','paper-field-name',text),...controls);return l},pick=(items,value,change)=>{const s=mk('select');for(const [v,n]of items){const o=mk('option','',n);o.value=v;s.append(o)}s.value=value;s.onchange=()=>change(s.value);return s},num=(value,min,max,step=1)=>{const i=mk('input');Object.assign(i,{type:'number',value,min,max,step});return i},range=(value,min,max,step=1)=>{const i=mk('input');Object.assign(i,{type:'range',min,max,step,value});return i},all=()=>[...P.C.presets,...(studio.paperPresets||[])],find=id=>all().find(s=>s.id===id)||P.preset('pc_10');
const fmtVal=(k,v)=>['fiberAngle','weaveAngle','angle'].includes(k)?Math.round(v)+'°':['grainSize','scale'].includes(k)?Number(v).toFixed(2)+'×':Math.round(v*100)+'%';
let draft=null,draftPage=null,tab='gallery',collection='all',mode='future',X=null;
const thumbCache=new Map();
const download=(blob,name)=>{const a=mk('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),15000)},json=(o,name)=>download(new Blob([JSON.stringify(o)],{type:'application/json'}),name),err=e=>toast(e.message||'작업을 마치지 못했습니다.');
const box=()=>{const g=X.geo();return [g.cw,g.ch]},active=()=>page().ink?.paper?.background||P.preset('pc_01');
function apply(s,m,expected){if(expected&&(page()!==expected.page||page().ink!==expected.ink))throw Error('작품이 바뀌었습니다. 미리보기를 다시 열어 주세요.');const p=page(),next=P.change(p.ink||null,s,m,box());if(!I.valid(next))throw Error('종이 설정 검사 실패');X.keep(p,next);X.flush();renderPaper();X.options();toast(m==='background'?'배경만 바꿨습니다. 이후 획의 표면도 그대로입니다.':m==='future'?'새로운 획부터 이 표면을 사용합니다.':'전체 획을 재표현했습니다. ↶로 되돌릴 수 있습니다.');}
function sampleInk(s,bid='PA-BR-03'){const b=P.brush(bid),st=[];for(let j=0;j<4;j++){const pts=Array.from({length:61},(_,i)=>[8+i*1.65,15+j*13+Math.sin(i/10)*4,.1+.85*Math.sin(Math.PI*i/60)]);st.push({...I.stroke({tool:bid==='PA-BR-09'?'m':'p',color:['#3e5463','#a76543','#577455','#836075'][j],width:1+j*.6,points:pts,range:[.1,2+j]}),b,sf:P.clone(P.effective(s))})}return {v:3,box:[120,75],s:st};}
function renderTo(cv,ink,g,s,background=true){const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.save();c.scale(cv.width/g.w,cv.height/g.h);if(background)P.paint(c,s,g.w,g.h);if(ink)for(const u of [true,false])I.paint(c,ink,g,u);c.restore();}
function thumb(s,bid){const key=bid||'PA-BR-03',sig=key+'|'+JSON.stringify(s);if(thumbCache.has(sig)){const cached=thumbCache.get(sig),cv=mk('canvas');cv.width=cached.width;cv.height=cached.height;cv.getContext('2d').drawImage(cached,0,0);return cv}const cv=mk('canvas');cv.width=400;cv.height=250;renderTo(cv,sampleInk(s,bid),{w:120,h:75,l:0,t:0,cw:120,ch:75},s);if(thumbCache.size<48)thumbCache.set(sig,cv);const copy=mk('canvas');copy.width=cv.width;copy.height=cv.height;copy.getContext('2d').drawImage(cv,0,0);return copy;}
function triggerApply(surface){try{if(!P.valid(surface))throw Error('종이 설정을 확인하세요.');if(mode==='all')preview(P.clone(surface));else{apply(surface,mode);X.openRefresh?.()}}catch(e){err(e)}}
function preview(s){const was={page:page(),ink:page().ink},g=X.geo(),next=P.change(was.ink||null,s,'all',box());X.shut();const host=openStudio('전체 획 재표현 미리보기','좌표·필압·색·화구·레이어는 보존합니다. 적용하기 전에는 작품을 바꾸지 않습니다.',false),grid=mk('div','paper-compare');
 for(const [title,k]of [['현재 작품',was.ink],['새 표면 · '+s.ko,next]]){const c=mk('canvas');c.width=720;c.height=Math.round(c.width*g.h/g.w);const figure=mk('figure');figure.append(mk('figcaption','',title),c);grid.append(figure);I.ready(k).then(()=>renderTo(c,k,g,k?.paper?.background||active())).catch(err)}host.append(grid,button('전체 획에 적용',()=>{try{apply(s,'all',was);closeStudio()}catch(e){err(e)}},'primary'),button('취소',()=>closeStudio()));}
const BRUSH_CATS=[['all','전체'],['fav','즐겨찾기'],['pen','펜·필기'],['draw','드로잉'],['paint','회화'],['marker','마커']];
const BRUSH_CAT_OF={ballpoint:'pen',fountain:'pen',brushpen:'pen',calligraphy:'pen',pencil:'draw',colored_pencil:'draw',charcoal:'draw',crayon:'draw',pastel:'draw',oriental:'paint',watercolor:'paint',oil:'paint',acrylic:'paint',marker:'marker',highlighter:'marker'};
const BRUSH_FIELDS={texture:['질감',0,1,.05,v=>Math.round(v*100)+'%'],graphiteHardness:['흑연 경도',0,1,.05,v=>Math.round(v*100)+'%'],pigmentDensity:['안료 밀도',0,1,.05,v=>Math.round(v*100)+'%'],powder:['목탄 가루',0,1,.05,v=>Math.round(v*100)+'%'],nibAngle:['촉 각도',0,90,5,v=>Math.round(v)+'°'],inkDensity:['먹 농도',0,1,.05,v=>Math.round(v*100)+'%'],moisture:['수분',0,1,.05,v=>Math.round(v*100)+'%'],dryBrush:['갈필',0,1,.05,v=>Math.round(v*100)+'%'],waterAmount:['수분량',0,1,.05,v=>Math.round(v*100)+'%'],pigmentLoad:['안료량',0,1,.05,v=>Math.round(v*100)+'%'],bleedEdge:['가장자리 번짐',0,1,.05,v=>Math.round(v*100)+'%'],impasto:['임파스토',0,1,.05,v=>Math.round(v*100)+'%'],bristle:['붓결',0,1,.05,v=>Math.round(v*100)+'%'],brushMark:['붓자국',0,1,.05,v=>Math.round(v*100)+'%']};
const brushThumbCache=new Map();
let brushCat='all';
function brushStrokePreview(b,color='#1f2937'){
 const sf=P.effective(active()),key=b.id+':'+b.preset+':'+color+':'+(b.texture??'')+':'+(b.nibAngle??'')+':'+(b.tipStyle??'')+':'+sf.id;
 if(brushThumbCache.has(key)){const c0=brushThumbCache.get(key),cv=mk('canvas','brush-preview');cv.width=c0.width;cv.height=c0.height;cv.getContext('2d').drawImage(c0,0,0);return cv}
 const cv=mk('canvas','brush-preview');cv.width=200;cv.height=44;
 const pts=Array.from({length:28},(_,i)=>{const t=i/27;return [4+t*52,7+Math.sin(t*Math.PI*2)*3.2,.15+.8*Math.sin(Math.PI*t)]});
 const w=Math.max(.35,Math.min(4.2,(b.size||8)/4.8)),st={...I.stroke({tool:b.id==='PA-BR-09'?'m':'p',color,width:w,points:pts,range:[.2,Math.min(5.5,w*1.6)]}),b,sf:P.clone(sf)};
 const ctx=cv.getContext('2d');ctx.save();ctx.scale(cv.width/60,cv.height/14);I.paint(ctx,{v:3,box:[60,14],s:[st]},{w:60,h:14,l:0,t:0,cw:60,ch:14});ctx.restore();
 if(brushThumbCache.size<120)brushThumbCache.set(key,cv);
 const copy=mk('canvas','brush-preview');copy.width=cv.width;copy.height=cv.height;copy.getContext('2d').drawImage(cv,0,0);return copy;
}
function brushStudio(host,opts){
 const {active,color='#1f2937',recent=[],favorites=[],customPresets=[],onSelect,onUpdate,onToggleFav,onSavePreset,onDeletePreset,onResetBasic,onPlace}=opts;const curB=active?P.clone(active):null;
 const wrap=mk('div','brush-studio');
 const head=mk('div','brush-studio-head'),curDef=curB&&P.C.brushes.find(x=>x.id===curB.id),curPre=curDef?.presets.find(p=>p.id===curB.preset);
 head.append(mk('strong','',curDef?curDef.name+' · '+(curPre?.name||curB.preset):'기본 벡터 펜'));
 if(curB&&onResetBasic)head.append(button('기본 펜',onResetBasic,'brush-chip'));
 wrap.append(head);
 if(recent.length){
  const rBox=mk('div','brush-studio-strip');rBox.append(mk('span','pen-label','최근 사용 화구'));
  const rRow=mk('div','brush-chip-row');
  for(const item of recent){const def=P.C.brushes.find(x=>x.id===item.id),pre=def?.presets.find(p=>p.id===item.preset);if(!def||!pre)continue;const isOn=curB?.id===def.id&&curB?.preset===pre.id;const bt=button(def.name+' '+pre.name,()=>onSelect(P.brush(def.id,pre.id)),'brush-chip'+(isOn?' active':''));bt.dataset.recentBrush=def.id+':'+pre.id;rRow.append(bt)}
  if(rRow.childElementCount){rBox.append(rRow);wrap.append(rBox)}
 }
 if(customPresets.length){
  const cBox=mk('div','brush-studio-strip');cBox.append(mk('span','pen-label','저장한 화구 프리셋'));
  const cRow=mk('div','brush-chip-row');
  for(const cp of customPresets){const grp=mk('span','brush-custom-item');const lbl=cp.width?cp.name+' ('+(cp.width>=10?Math.round(cp.width):cp.width)+'mm)':cp.name;grp.append(button(lbl,()=>onSelect(P.clone(cp.brush),cp.width),'brush-chip'),button('×',()=>onDeletePreset?.(cp.id),'brush-chip-del'));cRow.append(grp)}
  cBox.append(cRow);wrap.append(cBox);
 }
 if(curB&&curDef){
  const optBox=mk('div','brush-studio-opts');
  const oHead=mk('div','brush-studio-opts-head');oHead.append(mk('span','pen-label','화구 전문 옵션 ('+curDef.name+')'));
  const oActs=mk('div','brush-chip-row');
  oActs.append(button('기본값',()=>onSelect(P.brush(curB.id,curB.preset)),'brush-chip'));
  if(onSavePreset)oActs.append(button('프리셋 저장',()=>{const n=curDef.name+' '+(curPre?.name||'')+' 사용자';onSavePreset(n.trim(),P.clone(curB))},'brush-chip'));
  oHead.append(oActs);optBox.append(oHead);
  if(Object.hasOwn(curB,'tipStyle')){
   const tr=mk('div','brush-chip-row');tr.append(mk('span','pen-label','촉 모양'));
   for(const [val,lbl] of [['round','라운드'],['chisel','사각촉'],['brush','브러시촉']]){const b0=button(lbl,()=>{curB.tipStyle=val;onUpdate?.({...curB});for(const x of tr.querySelectorAll('button'))x.classList.toggle('active',x===b0)},'brush-chip'+(curB.tipStyle===val?' active':''));tr.append(b0)}
   optBox.append(tr);
  }
  const grid=mk('div','brush-opt-grid');
  for(const [k,[lbl,min,max,step,fmt]] of Object.entries(BRUSH_FIELDS)){
   if(!Object.hasOwn(curB,k))continue;
   const inp=range(curB[k],min,max,step),out=mk('output','paper-val',fmt(curB[k]));
   inp.setAttribute('aria-label',lbl);
   inp.oninput=()=>{const v=+inp.value;out.textContent=fmt(v);curB[k]=v;onUpdate?.({...curB})};
   grid.append(label(lbl,inp,out));
  }
  if(grid.childElementCount)optBox.append(grid);
  wrap.append(optBox);
 }
 const tabs=mk('div','brush-cat-tabs'),list=mk('div','brush-studio-list');
 const renderList=()=>{
  list.replaceChildren();
  const matched=P.C.brushes.filter(b=>brushCat==='all'||(brushCat==='fav'?favorites.includes(b.id):BRUSH_CAT_OF[b.mode]===brushCat));
  if(!matched.length){list.append(mk('p','pen-label','즐겨찾기한 화구가 없습니다. 화구 옆 ☆를 눌러 추가하세요.'));return}
  for(const b of matched){
   const isCurBrush=curB?.id===b.id,isFav=favorites.includes(b.id);
   const card=mk('div','brush-card'+(isCurBrush?' is-active':''));card.dataset.brushId=b.id;
   const top=mk('div','brush-card-top');
   const favBtn=button(isFav?'★':'☆',()=>onToggleFav?.(b.id),'brush-fav-btn'+(isFav?' on':''));favBtn.setAttribute('aria-label',b.name+(isFav?' 즐겨찾기 해제':' 즐겨찾기'));
   top.append(mk('strong','',b.name),brushStrokePreview(P.brush(b.id,isCurBrush?curB.preset:b.presets[0].id),color),favBtn);
   const presets=mk('div','brush-preset-row');
   for(const p of b.presets){
    const isOn=isCurBrush&&curB?.preset===p.id;
    const go=button(p.name,()=>onSelect(P.brush(b.id,p.id)),'brush-preset-btn'+(isOn?' active':''));
    go.dataset.material=b.id;go.dataset.preset=p.id;go.setAttribute('aria-pressed',String(isOn));
    presets.append(go);
   }
   card.append(top,presets);list.append(card);
  }
  onPlace?.();
 };
 for(const [id,title] of BRUSH_CATS){
  const tb=button(title,()=>{brushCat=id;for(const x of tabs.children)x.classList.toggle('active',x.dataset.cat===id);renderList()},'brush-cat-btn'+(brushCat===id?' active':''));
  tb.dataset.cat=id;tabs.append(tb);
 }
 renderList();
 wrap.append(tabs,list,mk('p','pen-label','디지털 화구 모사 · 필압은 기존 개인 보정(0.1~8mm)을 사용합니다. 물리 유체 혼합은 지원하지 않습니다.'));
 host.append(wrap);
}
function brushMenu(host,choose){const details=mk('details','paper-brush-catalog');details.append(mk('summary','','전문 화구 15종 · 프리셋 45종'));const grid=mk('div','paper-brush-grid');for(const b of P.C.brushes){const row=mk('div');row.append(mk('strong','',b.name));for(const p of b.presets){const go=button(p.name,()=>choose(P.brush(b.id,p.id)));go.dataset.material=b.id;go.dataset.preset=p.id;row.append(go)}grid.append(row)}details.append(grid,mk('p','pen-label','디지털 화구 모사 · 필압은 기존 개인 보정과 0.1~8mm 범위를 사용합니다.'));host.append(details);}
function swatch(s){const dot=mk('span','paper-swatch');if(s.transparent||s.baseColor==='transparent')dot.classList.add('is-transparent');else dot.style.background=s.baseColor;return dot}
function gallery(host){const options=[['all','전체 컬렉션'],...P.C.collections.map(c=>[c.id,c.ko]),['personal','내 종이']];host.append(label('컬렉션',pick(options,collection,v=>{collection=v;galleryRefresh()})));const grid=mk('div','paper-surface-grid');host.append(grid);function galleryRefresh(){const curBg=active();grid.replaceChildren();for(const s of all().filter(s=>collection==='all'||(collection==='personal'?!P.C.presets.includes(s):s.col===collection))){const isSelected=draft.id===s.id,isApplied=curBg.id===s.id;const card=mk('div','paper-surface-card'+(isSelected?' is-selected':'')+(isApplied?' is-applied':''));card.dataset.surface=s.id;card.setAttribute('aria-pressed',String(isSelected));const selectBtn=button('',()=>{draft=P.clone(s);X.openRefresh()},'paper-card-select');selectBtn.setAttribute('aria-pressed',String(isSelected));selectBtn.append(thumb(s),mk('strong','',s.ko),mk('small','',s.name||s.recField||'개인 종이'));const foot=mk('div','paper-card-foot');if(isApplied)foot.append(mk('span','paper-card-badge','적용 중'));else if(isSelected)foot.append(mk('span','paper-card-badge is-pick','선택됨'));else foot.append(mk('span','paper-card-badge is-empty',''));const applyOne=button(isApplied?'다시 적용':'적용',e=>{e.stopPropagation();draft=P.clone(s);triggerApply(draft)},'paper-card-apply');applyOne.setAttribute('aria-label',s.ko+' 적용');foot.append(applyOne);card.append(selectBtn,foot);grid.append(card)}}galleryRefresh();}
function lab(host){const tool=pick(P.C.brushes.map(b=>[b.id,b.name]),'PA-BR-03',()=>draw()),grid=mk('div','paper-lab-grid'),choices=['pc_01','pc_06','pc_10','pc_14','pc_22','pc_24'];host.append(label('화구 비교',tool),grid);function draw(){grid.replaceChildren();for(let i=0;i<6;i++){const card=mk('div'),sel=pick(all().map(s=>[s.id,s.ko]),choices[i],v=>{choices[i]=v;draw()});card.append(sel,thumb(find(choices[i]),tool.value));grid.append(card)}}draw();const report=mk('output');host.append(button('동일 표면 100획 측정',()=>{const s=draft,k=sampleInk(s,tool.value),t=performance.now();for(let j=0;j<25;j++)thumb(s,tool.value);report.textContent='현재 브라우저 · 100획 및 25개 미리보기 Canvas CPU 호출 '+(performance.now()-t).toFixed(1)+'ms (합성·실제 입력 지연 제외)'}),report);}
function designer(host){const name=mk('input');Object.assign(name,{value:draft.ko,maxLength:80});name.oninput=()=>{draft.ko=name.value;const elNow=document.querySelector('.paper-selected-name');if(elNow)elNow.textContent=draft.ko||'이름 없음'};host.append(label('종이 이름',name));const view=mk('div','paper-designer-view'),repaint=()=>{view.replaceChildren(thumb(draft));};
 const sliders=mk('div','paper-designer-grid'),sliderRefs=new Map();
 const baseColor=mk('input');baseColor.type='color';baseColor.value=draft.baseColor==='transparent'?'#ffffff':draft.baseColor;const baseVal=mk('output','paper-val',baseColor.value.toUpperCase());baseColor.oninput=()=>{draft.baseColor=baseColor.value;baseVal.textContent=baseColor.value.toUpperCase();delete draft.transparent;delete draft.virtualTextureId;if(P.valid(draft))repaint()};sliders.append(label('바탕색',baseColor,baseVal));
 for(const [k,title,min,max,step]of [['toothDepth','표면 요철',0,1,.01],['roughness','거칠기',0,1,.01],['contrast','대비',0,1,.01],['grainSize','입자 크기',.25,4,.05],['fiberDensity','섬유 밀도',0,1,.01],['fiberLength','섬유 길이',0,1,.01],['fiberAngle','섬유 방향',-180,180,1],['absorption','흡수',0,1,.01],['bleed','번짐',0,1,.01],['weaveDensity','직조',0,1,.01],['weaveAngle','직조 방향',-180,180,1],['reflectance','반사',0,1,.01],['scale','질감 크기',.25,4,.05],['angle','질감 회전',-180,180,1]]){
  const init=draft[k]??(k==='scale'?1:0),input=range(init,min,max,step),val=mk('output','paper-val',fmtVal(k,init));
  input.setAttribute('aria-label',title);
  input.oninput=()=>{draft[k]=+input.value;val.textContent=fmtVal(k,draft[k]);if(k==='toothDepth'){const q=document.querySelector('.paper-quick-tooth');if(q){q.value=Math.round(draft.toothDepth*100);const qv=document.querySelector('.paper-quick-tooth-val');if(qv)qv.textContent=q.value+'%'}}if(P.valid(draft))repaint()};
  sliderRefs.set(k,{input,val});sliders.append(label(title,input,val));
 }
 const seed=num(draft.seed??0,0,2147483647,1);seed.setAttribute('aria-label','시드');seed.oninput=()=>{draft.seed=+seed.value;if(P.valid(draft))repaint()};sliders.append(label('시드',seed));
 host.append(view,sliders);
 host._syncTooth=()=>{const r=sliderRefs.get('toothDepth');if(r){r.input.value=draft.toothDepth;r.val.textContent=fmtVal('toothDepth',draft.toothDepth)}repaint()};
 if(draft.transparent)host.append(label('투명 아트보드의 가상 표면',pick(P.C.presets.filter(s=>!s.transparent).map(s=>[s.id,s.ko]),draft.virtualTextureId||'pc_10',v=>{draft.virtualTextureId=v;repaint()})));
 const meta=mk('details','paper-meta-details');meta.append(mk('summary','','출처·외부 질감·저장'));
 for(const [k,t]of [['source','출처'],['author','저작자'],['rights','이용 권리'],['description','설명']]){const i=mk('input');i.maxLength=300;i.value=draft[k]||'';i.oninput=()=>{draft[k]=i.value};meta.append(label(t,i));}
 const file=mk('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.onchange=()=>file.files[0]&&external(file.files[0]).then(repaint).catch(err);meta.append(label('외부 질감',file),mk('p','pen-label','PNG/JPG/WebP 원본은 개인 자산 라이브러리에 보관합니다. 16×16 밝기 요철을 양축 미러링합니다.'));
 host.append(meta);repaint();
 const actRow=mk('div','paper-designer-actions');
 actRow.append(button('내 종이로 저장',()=>{try{const s={...P.clone(draft),id:'custom-'+Date.now().toString(36)};if(!P.valid(s))throw Error('종이 이름과 설정을 확인하세요.');if((studio.paperPresets||[]).length>=100)throw Error('개인 종이는 100개까지 보관할 수 있습니다.');if(updateStudio(st=>{st.paperPresets=[...(st.paperPresets||[]),s]})){draft=s;toast('내 종이로 저장했습니다. 전체 백업과 개인 프리셋 JSON에 포함됩니다.')}}catch(e){err(e)}}),button('개인 프리셋 JSON',()=>presetOut().catch(err)),button('개인 프리셋 불러오기',()=>chooseFile('.json',presetIn)),button('질감 타일 PNG',()=>{if(!P.valid(draft))return toast('설정을 확인하세요.');P.tile(draft).toBlob(b=>b&&download(b,'paper-texture-tile.png'),'image/png')}));
 host.append(actRow);
 host.ondragover=e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault()};host.ondrop=e=>{e.preventDefault();e.stopPropagation();if(e.dataTransfer.files[0])external(e.dataTransfer.files[0]).then(repaint).catch(err)};
}
async function external(file){if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20e6)throw Error('PNG/JPG/WebP 20MB 이하만 등록할 수 있습니다.');const p=draft,im=await createImageBitmap(file);try{if(im.width*im.height>40000000)throw Error('이미지는 4천만 픽셀 이하여야 합니다.');const cv=mk('canvas');cv.width=cv.height=16;const c=cv.getContext('2d');c.drawImage(im,0,0,16,16);const a=c.getImageData(0,0,16,16).data,map=Array.from({length:256},(_,i)=>Math.round(.299*a[i*4]+.587*a[i*4+1]+.114*a[i*4+2]));await NBAssetStore.init();const m=await NBAssetStore.add(file,{name:file.name.slice(0,80)||'외부 종이 질감',category:'paper',collection:'내 종이',license:{type:'unknown',source:file.name.slice(0,300),author:'',note:'사용자가 등록한 질감; 권리 확인 필요'},approved:false});Object.assign(p,{map,asset:m.id,source:file.name.slice(0,300)});toast('질감 원본과 요철을 등록했습니다.')}finally{im.close()}}
function chooseFile(accept,fn){const i=mk('input');i.type='file';i.accept=accept;i.onchange=()=>{if(i.files[0])fn(i.files[0]).catch(err)};i.click();}
const parse=async f=>{if(f.size>40e6)throw Error('JSON은 40MB 이하여야 합니다.');return JSON.parse(await f.text())};
async function assetPack(ink){return NBAssetStore.exportPack({pages:[{ink,blocks:[]}]})}
async function presetOut(){if(!P.valid(draft))throw Error('설정을 확인하세요.');const ink={v:1,box:[100,100],s:[],paper:{background:draft,future:draft}};json({schema:'pa-paper-preset-1',surface:draft,assets:await assetPack(ink)},'paper-preset.json')}
async function checkAssets(pack,ink){if(!NBAssetStore.validPack(pack))throw Error('작품 이미지 패키지 검사 실패');for(const a of pack){if(a.data.length>30e6)throw Error('이미지 데이터가 너무 큽니다.');const f=await(await fetch(a.data)).blob();if(a.meta.sha256){const sha=[...new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))].map(v=>v.toString(16).padStart(2,'0')).join('');if(sha!==a.meta.sha256)throw Error('원본 이미지 무결성 검사 실패')}if(a.meta.mime==='image/svg+xml')NBAssetStore.sanitizeSVG(await f.text())}await NBAssetStore.init();for(const id of I.assets(ink))if(!NBAssetStore.get(id)&&!pack.some(a=>a.meta.id===id))throw Error('원본 이미지가 없습니다: '+id);}
async function presetIn(f){const a=await parse(f);if(a.schema!=='pa-paper-preset-1'||!P.valid(a.surface))throw Error('개인 종이 프리셋 검사 실패');const k={v:1,box:[100,100],s:[],paper:{background:a.surface,future:a.surface}};await checkAssets(a.assets||[],k);await NBAssetStore.importPack(a.assets||[]);draft=P.clone(a.surface);tab='designer';X.openRefresh?.();toast('프리셋을 복원했습니다. 내 종이로 저장하거나 작품에 적용하세요.');}
function exportPane(host){const g=X.geo(),size=pick([['current','현재 판형'],['a4','A4 · 210 × 297'],['a5','A5 · 148 × 210'],['b5','B5 · 182 × 257'],['square','정방형 · 210 × 210'],['custom','사용자 지정']], 'current',v=>{const a={current:[g.w,g.h],a4:[210,297],a5:[148,210],b5:[182,257],square:[210,210]}[v];if(a){w.value=a[0];h.value=a[1]}info()}),w=num(g.w,20,420,.1),h=num(g.h,20,594,.1),dpi=pick([['300','300ppi'],['600','600ppi']],'300',()=>info()),kind=pick([['paper','종이 질감 포함'],['transparent','종이 제외 · 획별 표면 보존'],['virtual','가상 표면으로 재표현 · 투명']],'paper',()=>info()),report=mk('output'),previewCanvas=mk('canvas','paper-export-preview');
 host.append(label('출판 판형',size),label('너비 mm',w),label('높이 mm',h),label('해상도',dpi),label('출력 방식',kind),report,previewCanvas);w.oninput=h.oninput=info;
 function get(){const s=P.dimensions(+w.value,+h.value,+dpi.value),ink=kind.value==='virtual'?P.change(page().ink||null,draft,'all',box()):page().ink;return {s,ink}}
 async function info(){try{const {s,ink}=get();report.textContent=s.width+' × '+s.height+' px · '+s.dpi+'ppi · PNG pHYs 포함';previewCanvas.width=540;previewCanvas.height=Math.round(540*s.height/s.width);await I.ready(ink);renderTo(previewCanvas,ink,g,active(),kind.value==='paper')}catch(e){report.textContent=e.message}}
 host.append(button('PNG 다운로드',async()=>{try{const {s,ink}=get();await I.ready(ink);const cv=mk('canvas');cv.width=s.width;cv.height=s.height;renderTo(cv,ink,g,active(),kind.value==='paper');const b=await new Promise(r=>cv.toBlob(r,'image/png'));if(!b)throw Error('PNG 생성 실패');download(new Blob([P.pngDensity(await b.arrayBuffer(),s.dpi)],{type:'image/png'}),'Paper-Atelier-'+s.width+'x'+s.height+'-'+s.dpi+'ppi.png');cv.width=cv.height=0;toast(report.textContent)}catch(e){err(e)}},'primary'),button('편집 가능한 작품 JSON',async()=>{try{if(!page().ink)throw Error('저장할 작품이 없습니다.');X.flush();json({schema:'pa-paper-art-1',ink:page().ink,geometry:g,assets:await assetPack(page().ink)},'paper-artwork.json')}catch(e){err(e)}}),button('작품 JSON 불러오기',()=>chooseFile('.json',artIn)),mk('p','pen-label','출력 크기에 맞춰 현재 아트보드를 조정합니다. 문서 전체 PDF·인쇄는 기존 출판 메뉴를 사용하세요.'));info();}
async function artIn(f){const a=await parse(f);if(a.schema!=='pa-paper-art-1'||!P.validArtwork(a.ink,I))throw Error('작품 JSON 검사 실패');const expected={page:page(),ink:page().ink};await checkAssets(a.assets||[],a.ink);await NBAssetStore.importPack(a.assets||[]);if(page()!==expected.page||page().ink!==expected.ink)throw Error('작품이 바뀌어 불러오기를 중단했습니다.');X.keep(page(),a.ink,true);X.flush();renderPaper();X.options();toast('작품을 복원했습니다. ↶로 되돌릴 수 있습니다.');}
function examples(host){host.append(mk('p','pen-label','제공된 Gemini 작품 12종을 기존 레이어·필압 획으로 변환합니다. 현재 그림 위에 별도 레이어로 넣습니다.'));for(const s of (window.NBPaperExamples||[])){host.append(button(s.title,()=>{const g=X.geo(),k=page().ink||{v:1,box:box(),s:[]},L=I.layersOf(k);if(L.length>=I.LAYERS)return toast('레이어 한도를 확인하세요.');const scale=Math.min(k.box[0]/960,k.box[1]/680),items=s.strokes.map(st=>({...I.stroke({tool:st.brushId==='PA-BR-09'?'m':'p',color:st.color,width:Math.min(30,st.params.size*scale),points:st.points.map(p=>[p.x*scale,p.y*scale,p.p]),range:[.1,Math.min(8,Math.max(.2,st.params.size*scale))]}),b:P.brush(st.brushId,st.presetId),sf:P.clone(P.effective(find(s.surfaceId)))}));const ink=I.keepPaper(k,{v:2,box:k.box,L:[...L,{i:'sample'+Date.now().toString(36),n:s.title.slice(0,40),s:items}]});X.keep(page(),ink);X.flush();renderPaper();X.options();toast('예시를 새 레이어에 넣었습니다.');}));}}
function fill(host,helpers){X=helpers;X.openRefresh=()=>fill(host,X);if(!draft||draftPage!==page()){draft=P.clone(active());draftPage=page()}const applied=active();host.replaceChildren();const wrap=mk('div','paper-studio'),head=mk('div','paper-head'),nav=mk('div','paper-tabs'),content=mk('div','paper-pane');
 for(const [id,title]of [['gallery','종이 컬렉션'],['lab','Paper Laboratory'],['designer','Paper Designer'],['examples','작품 예시'],['export','출력·작품 데이터']])nav.append(button(title,()=>{tab=id;fill(host,X)},tab===id?'active':''));
 const status=mk('div','paper-current');
 const selChip=mk('span','paper-status-chip is-selected');selChip.append(swatch(draft),mk('span','paper-status-label','선택된 종이'),mk('strong','paper-selected-name',draft.ko));
 const appChip=mk('span','paper-status-chip is-applied');appChip.append(swatch(applied),mk('span','paper-status-label','현재 적용'),mk('strong','',applied.ko));
 status.append(selChip,appChip);
 head.append(mk('h3','','Paper & Canvas Studio'),nav,status);
 wrap.append(head,content);host.append(wrap);({gallery,lab,designer,examples,export:exportPane})[tab](content);
 if(['gallery','designer'].includes(tab)){
  const actions=mk('div','paper-apply');
  const toothInput=range(Math.round((draft.toothDepth??0)*100),0,100,1);toothInput.className='paper-quick-tooth';toothInput.setAttribute('aria-label','종이 질감 강도');
  const toothVal=mk('output','paper-val paper-quick-tooth-val',Math.round((draft.toothDepth??0)*100)+'%');
  toothInput.oninput=()=>{draft.toothDepth=+toothInput.value/100;toothVal.textContent=toothInput.value+'%';content._syncTooth?.()};
  actions.append(label('질감 강도',toothInput,toothVal));
  const row=mk('div','paper-apply-row');
  const go=button(mode==='all'?'전체 재표현 미리보기':'선택한 종이 적용',()=>triggerApply(draft),'primary');
  row.append(label('적용 방식',pick([['background','배경만 변경'],['future','이후 획에 적용'],['all','전체 획 재표현']],mode,v=>{mode=v;go.textContent=v==='all'?'전체 재표현 미리보기':'선택한 종이 적용'})),go);
  actions.append(row);wrap.append(actions);
 }
 requestAnimationFrame(()=>X.place?.());
}
document.addEventListener('paste',e=>{if(tab!=='designer'||!document.querySelector('.paper-studio')||document.querySelector('.pen-menu')?.hidden)return;const f=[...e.clipboardData?.items||[]].find(x=>['image/png','image/jpeg','image/webp'].includes(x.type))?.getAsFile();if(f){e.preventDefault();e.stopImmediatePropagation();external(f).then(()=>X.openRefresh()).catch(err)}},true);
function harmony(host,color,choose){const rgb=color.slice(1).match(/../g).map(v=>parseInt(v,16)/255),max=Math.max(...rgb),min=Math.min(...rgb),d=max-min,L=(max+min)/2,S=d?d/(1-Math.abs(2*L-1)):0;let H=0;if(d){H=(max===rgb[0]?(rgb[1]-rgb[2])/d%6:max===rgb[1]?(rgb[2]-rgb[0])/d+2:(rgb[0]-rgb[1])/d+4)*60}const hex=(h,s,l)=>{h=(h+720)%360;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h/60%2-1)),m=l-c/2,a=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return '#'+a.map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('')},group=mk('div','paper-harmony');for(const [name,angles]of [['유사색',[-30,-15,0,15,30]],['보색',[0,15,165,180,195]],['삼각 배색',[0,120,240]],['명도 배색',[0,0,0,0,0]]]){const row=mk('div');row.append(mk('span','pen-label',name));angles.forEach((a,i)=>{const c=hex(H+a,Math.max(.15,S),name==='명도 배색'?.18+i*.16:Math.max(.22,Math.min(.72,L))),b=button(c,()=>choose(c),'paper-color');b.style.background=c;b.style.color=(i%2?'white':'black');b.setAttribute('aria-label',name+' '+c);row.append(b)});group.append(row)}host.append(group);}
window.NBPaperUI={fill,harmony,brushMenu,brushStudio,brushStrokePreview,renderTo,sampleInk,apply,preview,artIn,external,get draft(){return draft},set draft(v){draft=v}};
})();
