'use strict';
/* NB-DESIGN-ART-DIRECTION-RESET-01: 디자인 자산 창, asset block settings, asset-aware backup/restore. */
(function(){
const S=NBAssetStore;
const catName=id=>(S.CATEGORIES.find(c=>c[0]===id)||[,id])[1],licName=id=>(S.LICENSES.find(l=>l[0]===id)||[,id])[1];
S.init().then(()=>{try{renderPaper();renderBlockSettings()}catch{}});S.onChange(()=>{try{renderPaper()}catch{}});
function contentDims(){const [w,h]=dimensions(),m=margins(state.pages.indexOf(page()));return [w-m.l-m.r,h-m.t-m.b]}
function edit(mut,sel){const next=clone(state),p=next.pages.find(x=>x.id===next.active)||next.pages[0];try{if(mut(p,next)===false)return false;if(!commitWorkspace(next,studio).ok){storageWarning();return false}state=next;if(sel!==undefined)selected=sel;render();return lastSaveOK}catch(e){toast(e.message||'적용하지 못했습니다.');return false}}
const usedCount=id=>state.pages.reduce((n,p)=>n+(p.paperAsset?.id===id?1:0)+p.blocks.filter(b=>b.type==='asset'&&b.asset?.id===id).length,0);
function placement(meta){const [cw,ch]=contentDims(),ar=meta.width/meta.height,fit=(maxW,maxH)=>{let w=maxW,h=w*cw/ar/ch;if(h>maxH){h=maxH;w=h*ch*ar/cw}return [w,h]};
 if(meta.category==='border'||meta.category==='illustration'){const [w,h]=fit(100,100);return {x:(100-w)/2,y:(100-h)/2,w,h}}
 const [w,h]=fit(meta.category==='corner'?25:meta.category==='seal'?20:30,40);return {x:meta.category==='corner'?0:(100-w)/2,y:meta.category==='corner'?0:40,w,h}}
function addToPage(meta){
 if(meta.category==='paper'){if(edit(p=>{p.paperAsset={id:meta.id,opacity:1,fit:'cover'}})){closeStudio();toast(meta.name+' 종이 텍스처 적용')}return}
 if(page().blocks.length>=500){toast('영역은 최대 500개까지 추가할 수 있습니다.');return}
 const q={id:uid(),type:'asset',...placement(meta),label:'',text:'',font:3.5,asset:{id:meta.id},angle:0,opacity:1};
 if(edit(p=>{meta.category==='illustration'?p.blocks.unshift(q):p.blocks.push(q)},q.id)){window.NBAssetGallery?.touchRecent(meta.id);closeStudio();toast(meta.name+' 추가'+(meta.status!=='approved'?' · 승인 대기 자산':''))}
}
function thumb(meta){const i=el('img','asset-thumb');i.alt='';i.loading='lazy';i.src=meta.thumb||S.url(meta.id)||'';return i}
function open(view='all'){
 const body=openStudio('디자인 자산','승인된 고해상도 이미지·SVG 문양·종이 텍스처를 페이지에 배치합니다. 원본 파일은 그대로 보존됩니다.');
 let cat=view,col='';
 const tabs=el('div','decoration-tabs'),filters=el('div','asset-filters'),grid=el('div','asset-grid'),info=el('div','asset-info');
 const favs=()=>studio.assetFavorites||[];
 function draw(){
  tabs.replaceChildren();for(const [id,name] of [['all','전체'],...S.CATEGORIES,['fav','★ 즐겨찾기'],['mine','내 자산']]){const b=btn(name,()=>{cat=id;draw()},'decoration-tab');b.setAttribute('aria-pressed',String(cat===id));tabs.append(b)}
  filters.replaceChildren();const cs=S.collections();if(cs.length){const l=el('label','','컬렉션'),s=el('select');for(const [v,n] of [['','모든 컬렉션'],...cs.map(c=>[c,c])]){const o=el('option','',n);o.value=v;s.append(o)}s.value=col;s.onchange=()=>{col=s.value;draw()};l.append(s);filters.append(l)}
  const items=S.list({category:S.CATEGORIES.some(c=>c[0]===cat)?cat:null,collection:col||null,ids:cat==='fav'?favs():null,source:cat==='mine'?'user':null});
  grid.replaceChildren();if(!items.length)grid.append(el('p','muted',cat==='fav'?'즐겨찾기한 자산이 없습니다.':'등록된 자산이 없습니다. 승인된 디자인 자산이 도착하면 이곳에 표시됩니다. 아래 「자산 추가」로 직접 등록할 수도 있습니다.'));
  for(const m of items){const card=el('div','asset-card'),star=btn(favs().includes(m.id)?'★':'☆',()=>{if(updateStudio(n=>{const f=new Set(n.assetFavorites||[]);f.has(m.id)?f.delete(m.id):f.add(m.id);n.assetFavorites=[...f].slice(0,500)}))draw()},'asset-star');star.setAttribute('aria-label','즐겨찾기');
   card.append(thumb(m),el('strong','',m.name),el('small','',catName(m.category)+(m.collection?' · '+m.collection:'')+' · '+(m.mime==='image/svg+xml'?'SVG':m.width+'×'+m.height)),el('small',m.status==='approved'?'asset-ok':'asset-pending',m.status==='approved'?'승인됨 · '+licName(m.license.type):'승인 대기 · '+licName(m.license.type)));
   const row=el('div','rowbtn');row.append(btn(m.category==='paper'?'종이에 적용':'추가',()=>addToPage(m),'primary'),btn('정보',()=>showInfo(m)),star);card.append(row);grid.append(card)}
 }
 function showInfo(m){info.replaceChildren(el('h3','',m.name));const dl=el('div','asset-meta');for(const [k,v] of [['분류',catName(m.category)],['컬렉션',m.collection||'-'],['형식',S.FORMATS[m.mime].toUpperCase()],['원본 크기',m.width+' × '+m.height+(m.mime==='image/svg+xml'?' (벡터)':' px')],['A5 전체 폭 인쇄 해상도',m.mime==='image/svg+xml'?'제한 없음':Math.round(S.dpiAt(m,148,148*m.height/m.width))+' DPI'],['파일 크기',(m.bytes/1024).toFixed(0)+' KB'],['라이선스',licName(m.license.type)],['출처',m.license.source||'-'],['저작자',m.license.author||'-'],['비고',m.license.note||'-'],['상태',m.status==='approved'?'승인됨':'승인 대기'],['SHA-256',m.sha256?m.sha256.slice(0,16)+'…':'-'],['사용 중',usedCount(m.id)+'곳 (현재 바인더)']])dl.append(el('span','',k),el('span','',v));info.append(dl);
  if(m.id.startsWith('usr-')){const r=el('div','rowbtn');r.append(btn(m.status==='approved'?'승인 대기로 되돌리기':'사용 승인',async()=>{try{await S.update(m.id,{status:m.status==='approved'?'pending':'approved'});toast('상태를 바꿨습니다.');draw();showInfo(S.get(m.id))}catch(e){toast(e.message)}}),btn('삭제',async()=>{const n=usedCount(m.id);if(!confirm((n?'현재 바인더의 '+n+'곳에서 사용 중입니다. 삭제하면 해당 위치에 "자산 없음"이 표시됩니다.\n':'')+'이 자산을 삭제할까요?'))return;try{await S.remove(m.id);info.replaceChildren();draw();toast('삭제했습니다.')}catch(e){toast(e.message)}},'danger'));info.append(r)}
  else info.append(el('p','hint','앱 기본 자산은 승인 절차를 거쳐 등록되며 여기서 지우거나 바꿀 수 없습니다.'));info.scrollIntoView?.({block:'nearest'})}
 /* current paper texture asset */
 const paperBox=el('div');function drawPaper(){paperBox.replaceChildren();const pa=page().paperAsset;if(!pa)return;const m=S.get(pa.id);paperBox.append(el('h3','','현재 페이지 종이 텍스처'),el('p','muted',m?m.name:'자산 없음'));
  const l=el('label','','표시 강도 '+Math.round(pa.opacity*100)+'%'),r=el('input');r.type='range';r.min=5;r.max=100;r.value=Math.round(pa.opacity*100);r.onchange=()=>{edit(p=>{p.paperAsset={...p.paperAsset,opacity:Number(r.value)/100}});drawPaper()};l.append(r);
  const [fl,fs]=selector('채우기',[['cover','채우기 (페이지 가득)'],['contain','맞추기 (전체 보이기)'],['tile','바둑판 반복 (300 DPI 기준 크기)']],pa.fit||'cover');fs.onchange=()=>{edit(p=>{p.paperAsset={...p.paperAsset,fit:fs.value}});drawPaper()};
  paperBox.append(l,fl,btn('종이 텍스처 제거',()=>{edit(p=>{delete p.paperAsset});drawPaper()},'danger'))}
 /* add user assets */
 const form=el('div','asset-form'),file=el('input');file.type='file';file.multiple=true;file.accept='image/png,image/webp,image/svg+xml,image/jpeg,.svg';
 const name=el('input'),coll=el('input'),src=el('input'),author=el('input'),note=el('input');name.placeholder='자산 이름 (여러 파일이면 파일명 사용)';coll.placeholder='예: 골드 웨딩';src.placeholder='구매처·링크·계약서 번호';author.placeholder='저작자·디자이너';note.placeholder='사용 조건 메모';
 const [cl,cs]=selector('분류',S.CATEGORIES.map(c=>[c[0],c[1]]),'ornament'),[ll,ls]=selector('라이선스',S.LICENSES.map(l=>[l[0],l[1]]),'own');
 const lab=(t,i)=>{const l=el('label','',t);l.append(i);return l},approve=el('input');approve.type='checkbox';const al=el('label','check','디자인·사용 승인 완료 (승인 전 자산은 인쇄 전 검사에서 경고)');al.prepend(approve);
 let pending=[];const picked=el('p','muted','선택한 파일 없음');
 file.onchange=()=>{pending=[...file.files];picked.textContent=pending.length?pending.map(f=>f.name).join(', '):'선택한 파일 없음'};
 const paste=btn('클립보드 이미지 붙여넣기',async()=>{try{const b=await NBImagePaste.fromClipboard(navigator.clipboard);if(!b){toast('클립보드에 이미지가 없습니다.');return}pending=[new File([b],'붙여넣은 이미지.'+(S.FORMATS[b.type]||'png'),{type:b.type})];picked.textContent=pending[0].name}catch(e){toast(e.message||'붙여넣기를 할 수 없습니다.')}});
 const save=btn('자산 등록',async()=>{if(!pending.length){toast('등록할 파일을 선택하세요.');return}save.disabled=true;let ok=0;
  for(const f of pending){try{await S.add(f,{name:(pending.length===1&&name.value.trim())||f.name.replace(/\.[^.]+$/,''),category:cs.value,collection:coll.value,license:{type:ls.value,source:src.value,author:author.value,note:note.value},approved:approve.checked});ok++}catch(e){toast(f.name+': '+e.message)}}
  save.disabled=false;if(ok){toast('자산 '+ok+'개 등록 · 원본 보존');pending=[];file.value='';picked.textContent='선택한 파일 없음';cat='mine';draw()}},'primary full');
 form.append(el('p','premium-note','투명 배경 PNG·WebP, SVG 문양, 고해상도 종이 텍스처를 등록합니다. 인쇄용은 사용할 크기에서 300 DPI 이상(예: A5 전체 폭 1748px 이상)을 권장합니다. 다른 사람의 저작물은 라이선스를 확인한 경우에만 등록하세요.'),file,paste,picked,lab('이름',name),cl,lab('컬렉션',coll),ll,lab('출처',src),lab('저작자',author),lab('메모',note),al,save);
 body.append(tabs,filters,grid,info,paperBox,el('h3','','자산 추가'),form);draw();drawPaper();
}
window.NBAssetUI={edit,contentDims,usedCount,placement,addToPage,open};
$('assetLibrary').onclick=()=>window.NBAssetGallery?NBAssetGallery.toggle():open();
/* settings pane for asset blocks */
const previous=renderBlockSettings;
renderBlockSettings=function(){
 previous();const q=block();if(!q||q.type!=='asset')return;const m=S.get(q.asset?.id),holder=$('blockSettings'),pane=el('div','blockinfo asset-settings');holder.replaceChildren(pane);
 pane.append(el('strong','',m?m.name:'자산을 찾을 수 없음'));if(m)pane.append(el('small',m.status==='approved'?'asset-ok':'asset-pending',(m.status==='approved'?'승인됨':'승인 대기')+' · '+licName(m.license.type)));
 const set=(k,v)=>edit(p=>{const b=p.blocks.find(x=>x.id===q.id);if(['x','y','w','h'].includes(k)){if(!Number.isFinite(v))return false;b[k]=clamp(v,k==='w'||k==='h'?1:0,k==='x'?100-b.w:k==='y'?100-b.h:k==='w'?100-b.x:100-b.y)}else b[k]=v},q.id);
 const num=(label,key,val,min,max,step=.5)=>{const l=el('label','',label),n=el('input');n.type='number';n.value=Math.round(val*10)/10;n.min=min;n.max=max;n.step=step;n.onchange=()=>{const v=Number(n.value);if(n.value.trim()!==''&&Number.isFinite(v))set(key,clamp(v,min,max))};l.append(n);return l};
 const row=el('div','two');row.append(num('가로 위치 (%)','x',q.x,0,100),num('세로 위치 (%)','y',q.y,0,100),num('너비 (%)','w',q.w,1,100),num('높이 (%)','h',q.h,1,100),num('회전 (°)','angle',q.angle||0,-180,180,1));pane.append(row);
 const ol=el('label','','투명도 '+Math.round((q.opacity??1)*100)+'%'),or=el('input');or.type='range';or.min=5;or.max=100;or.value=Math.round((q.opacity??1)*100);or.onchange=()=>set('opacity',Number(or.value)/100);ol.append(or);pane.append(ol);
 const fx=el('label','check','좌우 반전'),fc=el('input');fc.type='checkbox';fc.checked=!!q.flipX;fc.onchange=()=>set('flipX',fc.checked?true:undefined);fx.prepend(fc);const fy=el('label','check','상하 반전'),fyc=el('input');fyc.type='checkbox';fyc.checked=!!q.flipY;fyc.onchange=()=>set('flipY',fyc.checked?true:undefined);fy.prepend(fyc);pane.append(fx,fy);
 if(m&&typeof NBAssetBrowse!=='undefined'){const pr=el('div','dock-presets');for(const [v,n] of NBAssetBrowse.PRESETS.filter(x=>x[0]!=='full'))pr.append(btn(n,()=>{const [cw,ch]=contentDims(),r=NBAssetBrowse.place(m.width/m.height,cw,ch,v,q.w);edit(p=>{Object.assign(p.blocks.find(x=>x.id===q.id),r)},q.id)}));pane.append(el('small','','배치 위치'),pr)}
 if(m){const [cw,ch]=contentDims(),dpi=S.dpiAt(m,cw*q.w/100,ch*q.h/100);pane.append(el('p',dpi<150?'hint danger':'hint',m.mime==='image/svg+xml'?'벡터(SVG): 어떤 크기에서도 선명합니다.':'현재 크기 인쇄 해상도 약 '+Math.round(dpi)+' DPI'+(dpi<300?' · 300 DPI 이상 권장':'')));
  const r=el('div','rowbtn');r.append(btn('원본 비율로',()=>edit(p=>{const b=p.blocks.find(x=>x.id===q.id);b.h=clamp(b.w*cw/(m.width/m.height)/ch,1,100-b.y)},q.id)),btn('본문에 맞춤',()=>edit(p=>{const b=p.blocks.find(x=>x.id===q.id);Object.assign(b,placement({...m,category:'border'}))},q.id)));pane.append(r)}
 const layers=el('div','rowbtn');layers.append(btn('맨 앞으로',()=>edit(p=>{const i=p.blocks.findIndex(b=>b.id===q.id);p.blocks.push(p.blocks.splice(i,1)[0])},q.id)),btn('맨 뒤로',()=>edit(p=>{const i=p.blocks.findIndex(b=>b.id===q.id);p.blocks.unshift(p.blocks.splice(i,1)[0])},q.id)));
 const act=el('div','rowbtn');act.append(btn('복제',()=>{const c=NoteBinderHistory.duplicateBlock(q,uid);edit(p=>{p.blocks.push(c)},c.id)}),btn('삭제',()=>edit(p=>{p.blocks=p.blocks.filter(b=>b.id!==q.id)},null),'danger'));pane.append(layers,act,btn('선택 해제',()=>{selected=null;renderPaper();renderBlockSettings()},'full'));
};
/* backup includes original bytes of user assets used by the binder; restore re-imports them first */
$('backup').onclick=async()=>{try{const pack=await S.exportPack(state);const data=pack.length?{...state,assetPack:pack}:state;download((state.name||'notebinder').replace(/[\\/:*?"<>|]/g,'_')+'.json',JSON.stringify(data,null,2));if(pack.length)toast('디자인 자산 '+pack.length+'개 원본을 백업에 포함했습니다.')}catch(e){toast('백업을 만들지 못했습니다: '+(e.message||''))}};
document.addEventListener('change',async e=>{
 const input=e.target;if(!input||input.id!=='file'||input.__assetPass)return;const f=input.files?.[0];if(!f)return;e.stopImmediatePropagation();e.stopPropagation();
 let out=f;try{const data=JSON.parse(await f.text());if(data&&data.assetPack){const n=await S.importPack(data.assetPack);delete data.assetPack;out=new File([JSON.stringify(data)],f.name,{type:'application/json'});if(n)toast('디자인 자산 '+n+'개를 복원했습니다.')}}catch(err){if(err?.message&&/자산/.test(err.message))toast(err.message)}
 try{const dt=new DataTransfer();dt.items.add(out);input.files=dt.files}catch{}input.__assetPass=true;try{input.dispatchEvent(new Event('change',{bubbles:true}))}finally{input.__assetPass=false}
},true);
})();
