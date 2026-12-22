'use strict';
(function(){
const M=NBMood, copy=v=>JSON.parse(JSON.stringify(v));
function openMood(){
 const owner=state,ownerPage=page().id,body=openStudio('분위기 · 내 스타일','글과 배치는 그대로, 종이와 글꼴·색상만 바꿉니다.');
 const DS=typeof NBDesignSystem!=='undefined'?NBDesignSystem:null,legacyOn=!DS||DS.legacyVisible(studio);if(DS)DS.banner(body,openMood);
 let draft=M.current(page()),picked=draft.id,removeImage=false,readToken=0;
 const layout=el('div','mood-layout'),left=el('div','mood-picker'),right=el('div','mood-detail');layout.append(left,right);body.append(layout);
 const saved=el('div','mood-grid'),grid=el('div','mood-grid'),preview=el('div','mood-preview'),swatches=el('div','mood-swatches');
 const photoNote=el('p','hint');let photoBusy=false;
 const [scopeLabel,scope]=selector('적용 범위',[['current','현재 페이지'],['all','바인더 전체']],'current');
 const unifyLabel=el('label','master-check','개별 영역의 글꼴·글자색·선 색상도 통일'),unify=el('input');unify.type='checkbox';unifyLabel.prepend(unify);
 const fields=el('div','mood-fields'),inputs={};
 const A=typeof NBDesignAssets!=='undefined'?NBDesignAssets:null,pairBox=el('div','asset-chips asset-pairings'),palBox=el('div','asset-chips asset-palettes');
 function sync(){for(const [k,e] of Object.entries(inputs))e.value=draft[k]}
 function drawAssets(){
  if(!A||!legacyOn)return;const r=A.recommend(draft.id);
  pairBox.replaceChildren(...A.pairings.map(p=>{const b=btn('',()=>{draft=A.applyPairing(draft,p.id);markCustom();sync();drawAssets();drawPreview()},'asset-chip');b.type='button';b.setAttribute('aria-pressed',String(draft.titleFont===p.titleFont&&draft.bodyFont===p.bodyFont));
   const t=el('strong','',p.name);t.style.fontFamily=M.fonts[p.titleFont];const n=el('small','',(r?.pairing===p.id?'추천 · ':'')+p.note);n.style.fontFamily=M.fonts[p.bodyFont];b.append(t,n);return b}));
  const order=[...A.palettes].sort((a,b)=>(r?.palettes.includes(b.id)?1:0)-(r?.palettes.includes(a.id)?1:0));
  palBox.replaceChildren(...order.map(p=>{const b=btn('',()=>{draft=A.applyPalette(draft,p.id);markCustom();sync();drawAssets();drawPreview()},'asset-chip palette-chip');b.type='button';b.setAttribute('aria-label',p.name+' 팔레트 적용');b.setAttribute('aria-pressed',String(draft.paper===p.paper&&draft.accent===p.accent&&draft.ink===p.ink));
   const dots=el('span','palette-dots');for(const c of [p.paper,p.accent,p.ink]){const d=el('i');d.style.backgroundColor=c;dots.append(d)}b.append(dots,el('small','',(r?.palettes.includes(p.id)?'추천 · ':'')+p.name));return b}));
 }
 function card(style,custom=false){
  const wrap=el('div','mood-tile'),button=el('button','mood-choice');button.type='button';button.setAttribute('aria-pressed',String(picked===style.id));
  const sample=el('div','mood-mini');sample.style.backgroundColor=style.paper;sample.style.color=style.ink;
  const title=el('strong','', '나의 기록');title.style.fontFamily=M.fonts[style.titleFont];title.style.color=style.accent;title.style.borderBottomColor=style.accent;sample.append(title);
  for(let i=0;i<3;i++){const line=el('i');line.style.borderBottomColor=style.rule;sample.append(line)}
  let dots=el('div','mood-dots');for(const color of [style.accent,style.ink,style.panel]){let dot=el('i');dot.style.backgroundColor=color;dots.append(dot)}
  button.append(sample,el('span','',style.name),dots);button.onclick=()=>{draft=copy(style);picked=style.id;removeImage=false;readToken++;photoBusy=false;draw()};wrap.append(button);
  if(custom){const del=btn('삭제',()=>{if(!confirm('이 내 스타일을 삭제할까요? 적용된 페이지는 그대로 유지됩니다.'))return;if(updateStudio(next=>{next.styles=next.styles.filter(x=>x.id!==style.id)})){if(picked===style.id){picked=null;draft=M.current(page())}draw();toast('내 스타일을 삭제했습니다.')}},'mood-delete');del.type='button';wrap.append(del)}
  return wrap;
 }
 if(legacyOn)left.append(el('h3','','분위기'+(DS?' (Legacy)':'')),grid);else left.append(el('h3','','분위기'),el('p','muted','새 분위기 컬렉션은 디자인 승인 후 등록됩니다. 지금은 아래 내 스타일과 오른쪽 세부 조정을 사용할 수 있습니다.'));left.append(el('h3','','내 스타일'),saved);
 for(const [key,label] of [['paper','종이'],['accent','제목·강조'],['ink','본문'],['rule','노트 줄'],['panel','상자']]){
  const l=el('label','mood-color',label),e=el('input');e.type='color';inputs[key]=e;l.append(e);fields.append(l);e.oninput=()=>{draft[key]=e.value;markCustom();drawPreview()}
 }
 for(const [key,label] of [['titleFont','제목 글꼴'],['bodyFont','본문 글꼴']]){
  const [l,e]=selector(label,Object.entries(M.fontNames),draft[key]);inputs[key]=e;fields.append(l);e.onchange=()=>{draft[key]=e.value;markCustom();drawAssets();drawPreview()}
 }
 function markCustom(){picked=null;draft.name='사용자 지정';for(const b of left.querySelectorAll('.mood-choice'))b.setAttribute('aria-pressed','false')}
 function activeImage(){return removeImage?null:draft.backgroundImage||page().backgroundImage}
 function opacity(){return draft.backgroundOpacity??page().backgroundOpacity??.15}
 function drawPreview(){
  preview.replaceChildren();preview.style.backgroundColor=draft.paper;preview.style.color=draft.ink;
  const image=activeImage();if(M.imageOK(image)){const im=el('img','mood-photo');im.src=image;im.alt='';im.style.opacity=opacity();preview.append(im)}
  const content=el('div','mood-preview-content'),title=el('strong','',draft.name);title.style.fontFamily=M.fonts[draft.titleFont];title.style.color=draft.accent;title.style.borderBottomColor=draft.accent;
  const text=el('p','','오늘 발견한 소중한 생각을 한 장씩 쌓아 갑니다.');text.style.fontFamily=M.fonts[draft.bodyFont];content.append(title,text);for(let i=0;i<3;i++){let line=el('i');line.style.borderBottomColor=draft.rule;content.append(line)}
  const panel=el('div','mood-preview-panel','나의 생각');panel.style.backgroundColor=draft.panel;panel.style.borderColor=draft.rule;panel.style.fontFamily=M.fonts[draft.bodyFont];content.append(panel);preview.append(content);
  swatches.replaceChildren();for(const key of ['paper','accent','ink','rule','panel']){const v=el('span','');v.style.backgroundColor=draft[key];v.title=draft[key];swatches.append(v)}
  photoNote.textContent=photoBusy?'이미지를 읽는 중…':image?'배경 이미지 · '+Math.round(opacity()*100)+'%':'배경 이미지 없음';
  opacityInput.value=Math.round(opacity()*100);opacityInput.disabled=!image;applyButton.disabled=photoBusy;saveButton.disabled=photoBusy;
 }
 function draw(){grid.replaceChildren(...M.presets.map(s=>card(s)));saved.replaceChildren(...(studio.styles||[]).map(s=>card(s,true)));if(!saved.children.length)saved.append(el('span','muted','저장한 스타일이 없습니다.'));sync();drawAssets();drawPreview()}
 const file=el('input');file.type='file';file.accept='image/png,image/jpeg,image/webp';file.hidden=true;
 const opacityLabel=el('label','mood-opacity','배경 투명도 (표시 강도)'),opacityInput=el('input');opacityInput.type='range';opacityInput.min=0;opacityInput.max=100;opacityLabel.append(opacityInput);
 opacityInput.oninput=()=>{if(activeImage()){draft.backgroundOpacity=Number(opacityInput.value)/100;draft.backgroundImage=activeImage();drawPreview()}};
 file.onchange=async()=>{
  const f=file.files[0];file.value='';if(!f)return;const token=++readToken;photoBusy=true;drawPreview();
  try{NBImagePaste.validate(f);const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=r.onabort=()=>reject(Error('이미지를 읽지 못했습니다.'));r.readAsDataURL(f)});
   if(!M.imageOK(src))throw Error('PNG, JPG, WebP 이미지만 사용할 수 있습니다.');
   await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>i.naturalWidth&&i.naturalHeight?resolve():reject(Error('빈 이미지입니다.'));i.onerror=()=>reject(Error('손상된 이미지입니다.'));i.src=src});
   if(token!==readToken||state!==owner||!body.isConnected)return;draft.backgroundImage=src;draft.backgroundOpacity=.15;removeImage=false;
  }catch(e){if(token===readToken&&body.isConnected)toast(e.message||'배경 이미지를 읽을 수 없습니다.')}
  finally{if(token===readToken){photoBusy=false;if(body.isConnected)drawPreview()}}
 };
 const photos=el('div','studio-actions');photos.append(btn('배경 이미지 선택',()=>file.click()),btn('배경 제거',()=>{readToken++;photoBusy=false;delete draft.backgroundImage;delete draft.backgroundOpacity;removeImage=true;drawPreview()}));
 const applyButton=btn('분위기 적용',()=>{
  if(state!==owner||page().id!==ownerPage){toast('편집 중인 페이지가 바뀌었습니다. 다시 열어 주세요.');closeStudio();return}
  try{const next=M.applyToBinder(state,draft,scope.value,unify.checked);if(removeImage){for(const p of scope.value==='all'?next.pages:[next.pages.find(p=>p.id===next.active)||next.pages[0]]){delete p.backgroundImage;delete p.backgroundOpacity}}
   if(!commitWorkspace(next,studio).ok){storageWarning();return}state=next;render();closeStudio();if(lastSaveOK)toast('분위기를 적용했습니다.');else storageWarning()
  }catch(e){toast(e.message||'분위기 적용에 실패했습니다.')}
 },'primary full');
 const saveButton=btn('내 스타일로 저장',()=>{
  if((studio.styles||[]).length>=40){toast('내 스타일은 최대 40개까지 저장할 수 있습니다.');return}
  const n=prompt('스타일 이름',draft.name);if(n==null||!n.trim())return;
  try{const s={...draft,id:uid(),name:n.trim()};if(!s.backgroundImage&&activeImage()&&confirm('현재 배경 이미지도 스타일에 함께 저장할까요?')){s.backgroundImage=activeImage();s.backgroundOpacity=opacity()}
   if(!M.valid(s))throw Error('스타일 이름은 80자 이내로 입력해 주세요.');
   if(updateStudio(next=>{next.styles=[...(next.styles||[]),s]})){draft=copy(s);picked=s.id;draw();toast('내 스타일에 저장했습니다.')}
  }catch(e){toast(e.message||'스타일을 저장하지 못했습니다.')}
 },'full');
 right.append(preview,swatches,...(legacyOn?[el('h3','','글꼴 조합'+(DS?' (Legacy)':'')),pairBox,el('h3','','컬러 팔레트'+(DS?' (Legacy)':'')),palBox]:[]),el('h3','','세부 조정'),fields,el('h3','','배경 이미지'),file,photos,opacityLabel,photoNote,scopeLabel,unifyLabel,applyButton,saveButton,el('p','hint','용지·여백·글자 크기·내용은 변경하지 않습니다. 고운 바탕·고운 돋움·나눔손글씨 펜은 앱에 포함된 무료(OFL) 글꼴로 화면·인쇄·PDF에 같이 쓰입니다.'));
 draw();
}
$('moodDesign').onclick=openMood;
})();
