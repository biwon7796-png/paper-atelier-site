/* PAPER-MERGE-WIRED */
'use strict';
/* object-fit:cover for photo slots (PA-COMPLETE-TEMPLATE-AND-SIMPLE-UX-01): crop the source to the box aspect around posX/posY */
function coverCrop(iw,ih,bw,bh,px=50,py=50){const k=Math.max(bw/iw,bh/ih),sw=bw/k,sh=bh/k;return {sx:(iw-sw)*((px??50)/100),sy:(ih-sh)*((py??50)/100),sw,sh}}
(function(){
const C=NBProduction, mm=C.PT, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const pngMime='image/png',jpegMime='image/jpeg';
let running=false;
function blobDownload(name,data,type){const u=URL.createObjectURL(new Blob([data],{type})),a=el('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),15000)}
function toBlob(canvas,type,quality){return new Promise((resolve,reject)=>canvas.toBlob(x=>x?resolve(x):reject(Error('이미지 인코딩 실패')),type,quality))}
function color(v,def='#ffffff'){return /^#[0-9a-f]{6}$/i.test(v||'')||/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*(,\s*(0|1|0?\.\d+)\s*)?\)$/.test(v||'')?v:def}
function rect(ctx,x,y,w,h,fill,stroke,width=.25,round=0){ctx.beginPath();if(round&&ctx.roundRect)ctx.roundRect(x,y,w,h,Math.min(round,w/2,h/2));else ctx.rect(x,y,w,h);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function line(ctx,x,y,x2,y2,color='#aeb9c6',width=.22){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function getFont(ctx,fs,bold,family){ctx.font=(bold?'bold ':'')+fs+'px '+(typeof NBMood!=='undefined'&&NBMood.fonts[family]?NBMood.fonts[family]:family==='serif'?'Georgia, "Noto Serif KR", serif':family==='mono'?'monospace':'Arial, "Noto Sans KR", sans-serif');ctx.textBaseline='top'}
function wrap(text,width,measure){let result=[];for(const para of String(text??'').split('\n')){let row='';for(const ch of Array.from(para)){if(row&&measure(row+ch)>width){result.push(row);row=ch}else row+=ch}result.push(row)}return result}
/* the room a text block needs on the drawn page (mm): its widest row and the height of all rows, broken as write() breaks them */
function textSize(q,p,width){const t=NBTextSpacing.layout(q,p),ctx=document.createElement('canvas').getContext('2d'),mood=p.mood&&NBMood.valid(p.mood)?p.mood:null;getFont(ctx,t.font,q.bold,q.family||mood?.bodyFont);const native='letterSpacing' in ctx;if(native)ctx.letterSpacing=t.tracking+'px';
 const measure=row=>ctx.measureText(row).width+(native?0:Array.from(row).length*t.tracking),rows=wrap(q.text,width,measure);return {w:Math.max(...rows.map(measure)),h:rows.length*t.lineHeight,rows:rows.length}}
function write(ctx,text,x,y,w,h,fs,options={}){
 if(!text)return false;const lh=options.lineHeight??fs*(options.leading||1.55);getFont(ctx,fs,options.bold,options.family);ctx.fillStyle=options.color||'#273648';const align=options.align||'left',tracking=options.tracking||0,native='letterSpacing' in ctx;
 if(native)ctx.letterSpacing=tracking+'px';
 const measure=row=>native||!tracking?ctx.measureText(row).width:Array.from(row).reduce((sum,ch)=>sum+ctx.measureText(ch).width+tracking,0);
 const rows=wrap(text,w,measure),max=Math.max(0,Math.floor((h+.001)/lh)),wide=rows.some(r=>measure(r)>w+.02);
 const offset=options.fit?Math.max(0,(lh-fs)/2):0;
 rows.slice(0,max).forEach((row,i)=>{
  const top=y+i*lh+offset;
  if(native||!tracking){ctx.textAlign=align;ctx.fillText(row,x+(align==='center'?w/2:align==='right'?w:0),top)}
  else{ctx.textAlign='left';let px=x+(align==='center'?(w-measure(row))/2:align==='right'?w-measure(row):0);for(const ch of Array.from(row)){ctx.fillText(ch,px,top);px+=ctx.measureText(ch).width+tracking}}
 });
 if(native)ctx.letterSpacing='0px';
 return rows.length>max||wide||fs>lh+.001;
}
function loadImg(src){return new Promise((resolve,reject)=>{let img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('이미지 파일을 읽지 못했습니다.'));img.src=src})}
function pageTitle(p){let s=p.title||'';if(['calendar','monthly'].includes(p.template)&&p.date)s+=' · '+p.date.slice(0,7).replace('-','년 ')+'월';else if(['daily','weekly'].includes(p.template)&&p.date)s+=' · '+p.date;return s}
function calendarCells(date){if(typeof NBCalendar!=='undefined')return NBCalendar.cells(date||'2027-01');let d=new Date((date||'2027-01-01')+'T12:00:00');if(isNaN(+d))d=new Date('2027-01-01T12:00:00');let y=d.getFullYear(),m=d.getMonth(),first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();return Array.from({length:Math.ceil((first+n)/7)*7},(_,i)=>i-first+1>0&&i-first+1<=n?String(i-first+1):'')}
async function paint(s,i,opts,preview=false){
 if(typeof NBDesignAssets!=='undefined')await NBDesignAssets.loadFonts(s.pages[i]);
 const spec=C.boxes(s,opts),p=s.pages[i],g=C.geometry(s,i),b=spec.bleed,canvas=el('canvas');
 let ratio=preview?Math.min(1200/(g.w+2*b),1400/(g.h+2*b)):spec.dpi/25.4;
 canvas.width=preview?Math.round((g.w+2*b)*ratio):spec.pxW;canvas.height=preview?Math.round((g.h+2*b)*ratio):spec.pxH;
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas 출력 미지원');
 ctx.setTransform(canvas.width/(g.w+2*b),0,0,canvas.height/(g.h+2*b),0,0);ctx.fillStyle=color(p.background,'#ffffff');ctx.fillRect(0,0,g.w+2*b,g.h+2*b);if(typeof NBPremium!=='undefined'&&p.texture&&NBPremium.validTexture(p.texture))NBPremium.paintTexture(ctx,p.texture,g.w+2*b,g.h+2*b,color(p.background,'#ffffff'));if(p.ink?.paper&&typeof NBPaper!=='undefined'){const pbg=p.ink.paper.background;if(!pbg.transparent){ctx.clearRect(0,0,g.w+2*b,g.h+2*b);NBPaper.paint(ctx,pbg,g.w+2*b,g.h+2*b)}}ctx.translate(b,b);
 const mood=p.mood&&typeof NBMood!=='undefined'&&NBMood.valid(p.mood)?p.mood:null;
 const warnings=[],links=[],warn=(code,detail,level='warning')=>warnings.push({page:i+1,code,detail,level});
 if(p.paperAsset&&typeof NBAssetStore!=='undefined'&&NBAssetStore.validPaper(p.paperAsset)){const pm=NBAssetStore.get(p.paperAsset.id);if(!pm)warn('ASSET_MISSING','종이 텍스처 자산을 찾을 수 없음','error');else{try{const img=await NBAssetStore.image(pm.id),W=g.w+2*b,H=g.h+2*b;ctx.save();ctx.globalAlpha=p.paperAsset.opacity;
  if(p.paperAsset.fit==='tile'){const tw=pm.width/300*25.4,th=pm.height/300*25.4;let n=0;for(let ty=-b;ty<H-b&&n<4000;ty+=th)for(let tx=-b;tx<W-b&&n<4000;tx+=tw,n++)ctx.drawImage(img,tx,ty,tw,th)}else{const [cx,cy,cw2,ch2]=NBAssetStore.paperBox(pm.width,pm.height,W,H,p.paperAsset.fit,p.paperAsset.posX,p.paperAsset.posY);ctx.drawImage(img,cx-b,cy-b,cw2,ch2)}ctx.restore();
  if(p.paperAsset.fit!=='tile'&&NBAssetStore.dpiAt(pm,W,H)<150)warn('ASSET_LOW_DPI',pm.name+' 해상도 낮음 ('+Math.round(NBAssetStore.dpiAt(pm,W,H))+' DPI)');if(pm.status!=='approved'&&!String(pm.id).startsWith('usr-'))warn('ASSET_PENDING',pm.name+' 라이선스·디자인 승인 대기')}catch{warn('ASSET_READ','종이 텍스처 자산을 읽지 못함','error')}}}
 if(p.backgroundImage&&typeof NBMood!=='undefined'&&NBMood.imageOK(p.backgroundImage)){try{const img=await loadImg(p.backgroundImage);const [x,y,w,h]=NBMood.cover(img.naturalWidth,img.naturalHeight,g.w+2*b,g.h+2*b);ctx.save();ctx.globalAlpha=p.backgroundOpacity??.15;ctx.drawImage(img,x-b,y-b,w,h);ctx.restore();if(Math.min(img.naturalWidth/(w/25.4),img.naturalHeight/(h/25.4))<spec.dpi*.95)warn('LOW_BG_DPI','배경 이미지 해상도 확인')}catch{warn('BG_IMAGE_READ','배경 이미지 읽기 실패','error')}}
 let cw=g.w-g.l-g.r,ch=g.h-g.t-g.b;
 const ink=p.ink&&typeof NBInk!=='undefined'&&NBInk.valid(p.ink)?p.ink:null,inkAt={l:g.l,t:g.t,cw,ch};
 if(ink?.L){for(const id of await NBInk.ready(ink))warn('ASSET_MISSING','그림에 쓴 이미지를 찾을 수 없음 ('+id+')','error');const [kx,ky]=NBInk.scale(ink,inkAt);for(const l of ink.L)if(!l.h)for(const {q,m} of NBInk.leaves(l.s))if(q.t==='i'){const am=NBAssetStore.get(q.a);if(!am)continue;const dpi=NBAssetStore.dpiAt(am,q.w*Math.hypot(m[0]*kx,m[1]*ky),q.h*Math.hypot(m[2]*kx,m[3]*ky));if(dpi<150)warn('ASSET_LOW_DPI',am.name+' 해상도 낮음 ('+Math.round(dpi)+' DPI)')}NBInk.paint(ctx,ink,inkAt,true)}
 const accent=color(p.accent,'#315f8c'),title=pageTitle(p),titleH=ch*.1;
 if(title){if(write(ctx,title,g.l,g.t+titleH*.25,cw,titleH*.68,5,{bold:true,color:accent,leading:1.1,family:mood?.titleFont}))warn('TITLE_OVERFLOW','페이지 제목 넘침','error');if(p.titleLine!==false)line(ctx,g.l,g.t+titleH,g.l+cw,g.t+titleH,accent,.3)}
 if(s.master?.enabled&&!p.masterOff){write(ctx,s.master.header||'',g.l,2,cw,Math.max(3,g.t-3),2.6,{color:color(s.master.color,'#64748b')});write(ctx,s.master.footer||'',g.l,g.h-5,cw,4,2.6,{color:color(s.master.color,'#64748b'),align:'right'})}
 for(const q of p.blocks||[]){if(q.hidden)continue;
  const sb=q.decoration&&typeof NBDecoration!=='undefined'&&NBDecoration.scopeBox?NBDecoration.scopeBox(q.decoration,g.w,g.h,{l:g.l,r:g.r,t:g.t,b:g.b}):null,z=sb||C.pageBlock(s,i,q);if(![z.x,z.y,z.w,z.h].every(Number.isFinite)||z.w<=0||z.h<=0)continue;
  if(q.type==='asset'){const am=typeof NBAssetStore!=='undefined'?NBAssetStore.get(q.asset?.id):null;if(!am){warn('ASSET_MISSING','디자인 자산을 찾을 수 없음','error');continue}let img;try{img=await NBAssetStore.image(am.id)}catch{warn('ASSET_READ',am.name+' 자산을 읽지 못함','error');continue}
   ctx.save();try{ctx.globalAlpha=q.opacity??1;ctx.translate(z.x+z.w/2,z.y+z.h/2);ctx.rotate((q.angle||0)*Math.PI/180);if(q.flipX||q.flipY)ctx.scale(q.flipX?-1:1,q.flipY?-1:1);if(q.fit==='cover'){const c=coverCrop(img.naturalWidth||img.width,img.naturalHeight||img.height,z.w,z.h,q.posX,q.posY);ctx.drawImage(img,c.sx,c.sy,c.sw,c.sh,-z.w/2,-z.h/2,z.w,z.h)}else ctx.drawImage(img,-z.w/2,-z.h/2,z.w,z.h)}finally{ctx.restore()}
   const dpi=NBAssetStore.dpiAt(am,z.w,z.h);if(dpi<150)warn('ASSET_LOW_DPI',am.name+' 해상도 낮음 ('+Math.round(dpi)+' DPI)');if(am.status!=='approved'&&!String(am.id).startsWith('usr-'))warn('ASSET_PENDING',am.name+' 라이선스·디자인 승인 대기');continue}
  if(q.decoration&&s.guides?.fold===false&&typeof NBDecoration!=='undefined'&&NBDecoration.get(q.decoration.id)?.category==='guide')continue;
  const flip=q.flip===true,fx=z.x+z.w/2,fy=z.y+z.h/2;if(flip){ctx.save();ctx.translate(fx,fy);ctx.rotate(Math.PI);ctx.translate(-fx,-fy)}
  try{
  if(q.decoration!=null){if(typeof NBDecoration==='undefined'||!NBDecoration.validBlock(q)||!NBDecoration.paint(ctx,q.decoration,z.x,z.y,z.w,z.h,{blend:true,paper:color(p.background,'#ffffff'),band:sb?.band}))warn('DECORATION','장식 설정 오류','error');continue}
  const {x,y,w,h}=z,stroke=color(q.borderColor,mood?.rule||'#aeb9c6'),thick=clamp(Number(q.lineWidth)||.25,.1,2),pad=clamp(q.padding==null?2:Number(q.padding),0,15),font=clamp(Number(q.font)||3.5,1.5,40),spacing=clamp(Number(q.spacing||p.spacing)||7,2,25);
  ctx.save();rect(ctx,x,y,w,h,null,null,thick,Number(q.round)||0);ctx.clip();
  const isTransparent=['text','lines','dots','grid'].includes(q.type);
  const fill=q.bg==='transparent'?null:q.bg?color(q.bg):mood?(NBMood.resolve(p,q).bg):q.type==='shape'?'#eaf1f8':isTransparent?null:'#ffffff';
  const border=q.border===false?null:q.border===true?stroke:['text','lines','link'].includes(q.type)?null:stroke;
  rect(ctx,x,y,w,h,fill,border,thick,Number(q.round)||0);
  const lx=x+pad,ly=y+pad,lw=Math.max(.1,w-2*pad),lh=Math.max(.1,h-2*pad);let contentTop=ly;
  if(q.label&&!['image','table','calendar','link'].includes(q.type)){
   const labelH=font*1.4;if(write(ctx,q.label,lx,ly,lw,labelH,font*.86,{bold:true,color:accent,leading:1.2,family:q.family||mood?.bodyFont}))warn('LABEL_OVERFLOW',q.label+' 제목 줄바꿈 확인','error');contentTop+=labelH+1;
  }
  if(['lines','check','grid','dots'].includes(q.type)){
   let start=contentTop+spacing;
   if(q.type==='dots'){ctx.fillStyle=stroke;for(let ay=contentTop+spacing/2;ay<y+h-pad;ay+=spacing)for(let ax=lx+spacing/2;ax<x+w-pad;ax+=spacing){ctx.beginPath();ctx.arc(ax,ay,Math.max(.12,thick/2),0,Math.PI*2);ctx.fill()}}
   else{for(let ay=start;ay<y+h-pad+.001;ay+=spacing){line(ctx,lx,ay,x+w-pad,ay,stroke,thick);if(q.type==='check'&&!q.text)rect(ctx,lx,ay-spacing+1,Math.min(3,spacing*.55),Math.min(3,spacing*.55),null,stroke,thick)}if(q.type==='grid')for(let ax=lx+spacing;ax<x+w-pad;ax+=spacing)line(ctx,ax,contentTop,ax,y+h-pad,stroke,thick)}
  }
  if(q.type==='image'&&(q.image||q.imageRef)){
   try{let img=await loadImg(typeof blockImageSrc==='function'?blockImageSrc(q):q.image),r=Math.min(w/img.naturalWidth,h/img.naturalHeight),iw=img.naturalWidth*r,ih=img.naturalHeight*r;if(q.fit==='cover'){const c=coverCrop(img.naturalWidth,img.naturalHeight,w,h,q.posX,q.posY);ctx.drawImage(img,c.sx,c.sy,c.sw,c.sh,x,y,w,h);iw=w*img.naturalWidth/c.sw;ih=h*img.naturalHeight/c.sh}else ctx.drawImage(img,x+(w-iw)/2,y+(h-ih)/2,iw,ih);let dpi=Math.min(img.naturalWidth/(iw/25.4),img.naturalHeight/(ih/25.4));if(dpi<spec.dpi*.95)warn('LOW_DPI','이미지 유효 해상도 '+Math.round(dpi)+' DPI (목표 '+spec.dpi+')')}catch{warn('IMAGE_READ','이미지 읽기 실패','error')}
  }else if(q.type==='calendar'||q.type==='table'){
   let cols,rows,cells,head=0;
   if(q.type==='calendar'){cols=7;cells=calendarCells(p.date);rows=cells.length/7+1;cells=[...(typeof NBCalendar!=='undefined'?NBCalendar.WEEKDAYS:['일','월','화','수','목','금','토']),...cells];head=1}else{cols=clamp(Math.round(Number(q.cols)||3),1,12);rows=clamp(Math.round(Number(q.rows)||5),1,20);let source=String(q.text||'').split('\n').map(r=>r.split('|'));if(source.length>rows||source.some(r=>r.length>cols))warn('TABLE_OVERFLOW','표 데이터가 행·열 수를 초과합니다.','error');cells=[];for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)cells.push(source[r]?.[c]||'')}
   let ww=w/cols,hh=h/rows;if(head)rect(ctx,x,y,w,hh,mood?.panel||'#edf2f7');for(let n=1;n<cols;n++)line(ctx,x+n*ww,y,x+n*ww,y+h,stroke,thick);for(let n=1;n<rows;n++)line(ctx,x,y+n*hh,x+w,y+n*hh,stroke,thick);
   cells.forEach((t,n)=>{if(write(ctx,t,x+n%cols*ww+.8,y+Math.floor(n/cols)*hh+.8,ww-1.6,hh-1.6,Math.min(font,3),{bold:head&&n<7,align:head&&n<7?'center':'left',leading:1.15,color:q.color||mood?.ink,family:q.family||mood?.bodyFont}))warn('CELL_OVERFLOW','표 셀 내용 넘침','error')});
  }else if(q.type==='link'){
   const t=NBTextSpacing.layout(q,p);if(write(ctx,q.text||'페이지 이동',lx,ly,lw,lh,t.font,{color:accent,bold:q.bold,align:q.align,family:q.family||mood?.bodyFont,lineHeight:t.lineHeight,tracking:t.tracking}))warn('LINK_OVERFLOW','링크 문구 넘침','error');
   let a=spec.bleed+spec.mark,ri=[(a+x)*mm,(a+g.h-y-h)*mm,(a+x+w)*mm,(a+g.h-y)*mm];const pageIndex=s.pages.findIndex(pp=>pp.id===q.targetPage);links.push({rect:ri,page:pageIndex>=0?pageIndex:undefined,url:q.url});
  }else if(q.type!=='image'&&q.text){
   const t=NBTextSpacing.layout(q,p);if(write(ctx,q.text,lx,contentTop,lw,Math.max(.1,y+h-pad-contentTop),t.font,{bold:q.bold,color:color(q.color,mood?.ink||'#273648'),align:q.align||'left',family:q.family||mood?.bodyFont,lineHeight:t.lineHeight,tracking:t.tracking,fit:t.fit||q.lineCenter===true}))warn('TEXT_OVERFLOW',(q.label||labels[q.type]||'영역')+' 내용 넘침','error')
  }
  ctx.restore()
 
  }finally{if(flip)ctx.restore()}
 }
 if(ink)NBInk.paint(ctx,ink,inkAt);
 if(s.numbering&&!p.numberOff)write(ctx,String(i+1),0,g.h-5,g.w,4,2.7,{align:'center',color:'#64748b',leading:1.1});
 return {canvas,spec,warnings,links};
}
async function makePDF(s,o,onProgress){
 const structural=C.inspect(s,o);if(structural.some(x=>x.level==='error'))throw Error(structural.filter(x=>x.level==='error').slice(0,4).map(x=>x.detail).join(' / '));
 if(document.fonts?.ready)await document.fonts.ready;
 const imp=typeof NBImpose!=='undefined'&&s.impose?.on?(()=>{const g=C.geometry(s,0);return NBImpose.plan(g.w,g.h,s.impose)})():null;
 if(imp&&!imp.ok)throw Error(imp.reason);
 if(imp){/* multi-up PDF: each design painted once at full resolution, then placed at 100% on real sheets */
  const spec=C.boxes({width:imp.sheetW,height:imp.sheetH,orientation:imp.sheetW>imp.sheetH?'landscape':'portrait'},{dpi:o.dpi||300,bleed:0,crop:false}),seq=NBImpose.sequence(s.pages.length,imp),used=[...new Set(seq.flatMap(x=>x.fills.map(f=>f.page)))];
  const art={};let warnings=[...structural],total=0;for(const i of used){onProgress?.(used.indexOf(i)+1,used.length);const r=await paint(s,i,{...o,bleed:0,crop:false});warnings.push(...r.warnings);if(r.warnings.some(x=>x.level==='error'))throw Error((i+1)+'페이지: '+r.warnings.filter(x=>x.level==='error').slice(0,3).map(x=>x.detail).join(' / '));art[i]=r.canvas}
  const writer=new C.PdfWriter(seq.length),k=spec.dpi/25.4;
  for(let n=0;n<seq.length;n++){const cv=el('canvas');cv.width=spec.pxW;cv.height=spec.pxH;const ctx=cv.getContext('2d',{alpha:false});ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
   for(const f of seq[n].fills){const sl=imp.slots[f.slot];ctx.drawImage(art[f.page],sl.x*k,sl.y*k,imp.itemW*k,imp.itemH*k)}
   ctx.strokeStyle='#000';ctx.lineWidth=Math.max(1,.15*k);for(const [x1,y1,x2,y2] of NBImpose.marks(imp)){ctx.beginPath();ctx.moveTo(x1*k,y1*k);ctx.lineTo(x2*k,y2*k);ctx.stroke()}
   const jpeg=new Uint8Array(await (await toBlob(cv,jpegMime,.97)).arrayBuffer());cv.width=1;cv.height=1;total+=jpeg.length;if(total>160*1024*1024)throw Error('PDF 용량 160MB를 초과했습니다.');writer.addPage(n,spec,jpeg,[]);await new Promise(r=>setTimeout(r,0))}
  for(const c of Object.values(art)){c.width=1;c.height=1}
  return {data:writer.finish(),warnings,geometry:spec,imposition:{sheets:seq.length,per:imp.per,sheet:imp.opts.sheet,orientation:imp.orientation}}}
 const writer=new C.PdfWriter(s.pages.length);let warnings=[...structural],total=0;
 for(let i=0;i<s.pages.length;i++){
  onProgress?.(i+1,s.pages.length);let r=await paint(s,i,o);warnings.push(...r.warnings);
  if(r.warnings.some(x=>x.level==='error')){r.canvas.width=1;r.canvas.height=1;throw Error((i+1)+'페이지: '+r.warnings.filter(x=>x.level==='error').slice(0,3).map(x=>x.detail).join(' / '))}
  let jpeg=new Uint8Array(await (await toBlob(r.canvas,jpegMime,.97)).arrayBuffer());r.canvas.width=1;r.canvas.height=1;total+=jpeg.length;if(total>160*1024*1024)throw Error('PDF 용량 160MB를 초과했습니다. 판형·해상도·페이지 수를 줄여 주세요.');
  writer.addPage(i,r.spec,jpeg,r.links);await new Promise(resolve=>setTimeout(resolve,0))
 }
 return {data:writer.finish(),warnings,geometry:C.boxes(s,o)};
}
async function sha(data){if(!crypto.subtle)return null;return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('')}
function downloadJSON(name,value){blobDownload(name,JSON.stringify(value,null,2),'application/json;charset=utf-8')}
function fileName(s){return String(s||'NoteBinder').replace(/[\\/:*?"<>|]/g,'_').slice(0,90)}
function panelFor(snapshot,meta=null,version=null){
 const q=clone(snapshot),body=openStudio('PDF 저장 · 상업용 출력','PDF 파일을 다운로드하거나 상품 패키지를 생성합니다. 바로 인쇄는 상단의 별도 인쇄 버튼을 이용하세요.');
 let columns=el('div','production-grid'),left=el('div','production-settings'),right=el('div','production-preview');columns.append(left,right);body.append(columns);
 const [dl,dpi]=selector('출력 해상도',[['300','300 DPI · 일반 인쇄'],['450','450 DPI · 정밀'],['600','600 DPI · 고해상도']],'300'),[bl,bleed]=field('도련 (mm)','0','number'),[cl,crop]=field('재단선','');bleed.min=0;bleed.max=10;bleed.step=.5;crop.type='checkbox';crop.checked=!!q.guides?.crop;cl.className='master-check';cl.prepend(crop);const opt=()=>({dpi:Number(dpi.value),bleed:Number(bleed.value),crop:crop.checked});
 const dim=el('div','production-metrics'),status=el('p','muted'),issueBox=el('div','production-issues');left.append(el('h3','','출력 옵션'),dl,bl,cl,dim,el('p','hint','직접 PDF는 RGB 고해상도 이미지 기반입니다. 텍스트 검색·편집 및 CMYK/PDF-X 인증은 지원하지 않습니다. 기존 브라우저 인쇄는 별도로 사용 가능합니다.'));
 const [pl,pn]=selector('미리보기 페이지',q.pages.map((p,i)=>[String(i),(i+1)+'. '+(p.title||'무지노트')]),'0');right.append(pl);const canvasbox=el('div','production-sheet');right.append(canvasbox,issueBox);
 let token=0;
 async function refresh(){
  const n=++token;issueBox.replaceChildren();
  try{let g=C.boxes(q,opt());dim.textContent=g.w+' × '+g.h+' mm · '+q.pages.length+'장 · '+g.pxW+' × '+g.pxH+' px';let issues=C.inspect(q,opt());let r=await paint(q,Number(pn.value),opt(),true);if(n!==token)return;canvasbox.replaceChildren(r.canvas);let all=[...issues,...r.warnings];issueBox.append(el('strong','',all.some(x=>x.level==='error')?'검사 오류 발견':all.length?'확인 사항 '+all.length+'건':'현재 미리보기 검사 통과'));for(const w of all.slice(0,14)){let v=el('div','issue-row '+(w.level==='error'?'danger':''),(w.page?w.page+'p · ':'')+w.detail);issueBox.append(v)}if(all.length>14)issueBox.append(el('p','hint','다른 검사 사항 '+(all.length-14)+'건은 출력 시 확인합니다.'))}catch(e){if(n===token){dim.textContent=e.message;canvasbox.replaceChildren();issueBox.append(el('p','danger',e.message))}}
 }
 [dpi,bleed,crop,pn].forEach(x=>x.onchange=refresh);
 let lastReport=null;let btnPDF=btn('PDF 파일 다운로드',()=>run(false),'primary full'),btnZIP=btn('판매 패키지 ZIP 다운로드',()=>run(true),'full'),btnReport=btn('출력 검사 JSON 다운로드',()=>{if(lastReport)downloadJSON(lastReport.name,lastReport.manifest)},'full');btnReport.disabled=true;left.append(btnPDF,btnZIP,btnReport,status);
 async function run(pack){
  if(running)return;running=true;btnPDF.disabled=btnZIP.disabled=true;status.textContent='PDF 생성 중…';try{
   const options=opt(),out=await makePDF(q,options,(i,n)=>status.textContent='페이지 렌더링 '+i+' / '+n);
   if(out.warnings.some(w=>w.level==='warning')){status.textContent='주의 사항 '+out.warnings.filter(w=>w.level==='warning').length+'건';if(!confirm('인쇄 점검에서 주의 사항이 발견되었습니다. 확인용 파일을 다운로드할까요?'))return}
   const name=fileName(meta?.name||q.name),g=out.geometry,pdfName=name+'_'+q.size+'_'+g.dpi+'dpi.pdf',digest=await sha(out.data);
   const manifest={format:'NoteBinder commercial export',version:1,created:new Date().toISOString(),product:meta?{name:meta.name,category:meta.category,price:meta.price,currency:meta.currency,description:meta.description}:null,sourceVersion:version?.id||null,pages:q.pages.length,trimMM:[g.w,g.h],bleedMM:g.bleed,cropMarks:g.crop,rasterDPI:g.dpi,colorSpace:'RGB',pdfX:false,sha256:digest,file:pdfName,issues:out.warnings,release:'candidate',notes:'직접 출력은 이미지 기반 PDF입니다. 실물 교정 및 권리 검증 후 판매하세요.'};
   if(pack){const readme=(meta?.name||q.name)+'\n\n'+(meta?.description||'')+'\n\n'+q.pages.length+'페이지 · '+g.w+' × '+g.h+'mm · '+g.dpi+' DPI\nPDF를 실제 크기(100%)로 인쇄하세요.\n이 패키지는 판매 준비 후보입니다. 직접 PDF는 RGB 이미지 방식이며 PDF-X/CMYK 인증을 받지 않았습니다.\n판매자는 권리와 최종 실물 교정을 확인해야 합니다.\n';let preview=await paint(q,0,options,true);let png=new Uint8Array(await (await toBlob(preview.canvas,pngMime)).arrayBuffer());preview.canvas.width=1;const zip=C.zip([[pdfName,out.data],['표지_미리보기.png',png],['사용안내.txt',readme],['manifest.json',JSON.stringify(manifest,null,2)]]);blobDownload(NBFileName.file(meta?.name||q.name,'판매후보','zip'),zip,'application/zip')}
   else blobDownload(NBFileName.file(meta?.name||q.name,'인쇄용','pdf',q.size+'_'+g.dpi+'dpi'),out.data,'application/pdf');
   lastReport={name:NBFileName.file(meta?.name||q.name,'출력검사','json'),manifest};btnReport.disabled=false;status.textContent='내보내기 완료 · '+(out.data.length/1024/1024).toFixed(2)+' MB · SHA-256 '+(digest?digest.slice(0,12)+'…':'미지원');toast('출력 파일 생성 완료')
  }catch(e){status.textContent='출력 중단: '+e.message;toast('출력 검사 또는 생성 실패')}finally{running=false;btnPDF.disabled=btnZIP.disabled=false}
 }
 refresh();
}
window.NBCommercial={paint,makePDF,panelFor,textSize};
$('commercialPrint').onclick=()=>panelFor(state);
})();
