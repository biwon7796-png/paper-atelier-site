/* Local image clipboard and file validation; images are not fetched from external URLs. */
(function(root){
'use strict';
const types=['image/png','image/jpeg','image/webp'],limit=2000000;
function supported(type){return types.includes(String(type||'').toLowerCase())}
function fromEvent(data){
 if(!data)return null;
 const items=Array.from(data.items||[]).filter(x=>x.kind==='file'&&String(x.type||'').startsWith('image/'));
 // If both supported and unsupported representations are present, prefer the supported one.
 for(const item of items.filter(x=>supported(x.type))){const file=item.getAsFile();if(file)return file}
 const files=Array.from(data.files||[]).filter(x=>String(x.type||'').startsWith('image/'));
 return files.find(x=>supported(x.type))||files[0]||items[0]?.getAsFile()||null;
}
async function fromClipboard(clipboard){
 if(!clipboard||typeof clipboard.read!=='function')throw Error('이 브라우저는 버튼으로 이미지 붙여넣기를 지원하지 않습니다. 이미지 영역을 클릭하고 Ctrl+V를 눌러 주세요.');
 const items=await clipboard.read();
 for(const type of types)for(const item of items)if(item.types.includes(type))return await item.getType(type);
 for(const item of items){const type=item.types.find(t=>t.startsWith('image/'));if(type)return await item.getType(type)}
 return null;
}
function validate(file){
 if(!file||!supported(file.type))throw Error('PNG, JPG, WebP 이미지만 지원합니다.');
 if(!file.size)throw Error('빈 이미지 파일입니다.');
 if(file.size>limit)throw Error('이미지는 2MB 이하로 붙여넣어 주세요.');
 return file;
}
/* large photos (phone pictures are often 3–12 MB) are accepted and fitted before they are stored, because the
   document lives in browser storage: an unfitted 9 MB photo makes saving fail and the design never opens.
   longPx: pixels needed on the long side (about 300 ppi at the placed size, capped). */
const sourceLimit=30000000;
function validateSource(file){if(!file||!supported(file.type))throw Error('PNG, JPG, WebP 이미지만 지원합니다.');if(!file.size)throw Error('빈 이미지 파일입니다.');if(file.size>sourceLimit)throw Error('이미지는 30MB 이하로 골라 주세요.');return file}
const readURL=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('이미지 파일을 읽지 못했습니다.'));r.onabort=()=>reject(Error('이미지 읽기가 취소되었습니다.'));r.readAsDataURL(file)});
function longPxFor(wmm,hmm,{ppi=300,min=900,max=3000}={}){const need=Math.ceil(Math.max(Number(wmm)||0,Number(hmm)||0)/25.4*ppi);return Math.max(min,Math.min(max,need||max))}
/* fit an image to the placed box: keeps aspect ratio and EXIF orientation, never enlarges, keeps enough pixels for
   about 300 ppi at the box size (cover: the short side that limits, contain: the long side), caps the long side.
   Returns {src,w,h,srcW,srcH,ppi}: ppi is the effective resolution at the box size — below 300 means the original
   photo itself is too small, and the UI says so instead of promising print quality. */
async function fitImage(file,{wmm=0,hmm=0,fit='cover',ppi=300,maxLong=4000,longPx=0,keepBytes=1500000,quality=.9}={}){validateSource(file);
 const D=root.document;if(!D||typeof root.createImageBitmap!=='function'){if(file.size>limit)throw Error('이 브라우저에서는 큰 이미지를 줄일 수 없습니다. 2MB 이하로 골라 주세요.');const src=await readURL(file);return {src,w:0,h:0,srcW:0,srcH:0,ppi:null}}
 let bmp;try{bmp=await root.createImageBitmap(file,{imageOrientation:'from-image'})}catch(e){throw Error('손상된 이미지이거나 읽을 수 없는 형식입니다.')}
 const W=bmp.width,H=bmp.height;if(!W||!H)throw Error('비어 있는 이미지입니다.');
 let k=1;if(wmm>0&&hmm>0){const bw=wmm/25.4*ppi,bh=hmm/25.4*ppi;k=fit==='contain'?Math.min(bw/W,bh/H):Math.max(bw/W,bh/H)}else if(longPx)k=longPx/Math.max(W,H);
 k=Math.min(1,k,maxLong/Math.max(W,H));
 const w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k));
 const eff=(wmm>0&&hmm>0)?Math.round((fit==='contain'?Math.max(w/wmm,h/hmm):Math.min(w/wmm,h/hmm))*25.4):null;
 if(k===1&&file.size<=keepBytes){bmp.close&&bmp.close();return {src:await readURL(file),w:W,h:H,srcW:W,srcH:H,ppi:eff}}
 const c=D.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(bmp,0,0,w,h);bmp.close&&bmp.close();
 let alpha=false;if(file.type!=='image/jpeg'){const t=D.createElement('canvas');t.width=t.height=48;const tx=t.getContext('2d');tx.drawImage(c,0,0,48,48);const d=tx.getImageData(0,0,48,48).data;for(let i=3;i<d.length;i+=4)if(d[i]<250){alpha=true;break}}
 let src;if(alpha){const wb=c.toDataURL('image/webp',.92);src=/^data:image\/webp/.test(wb)?wb:c.toDataURL('image/png')}else src=c.toDataURL('image/jpeg',quality);
 return {src,w,h,srcW:W,srcH:H,ppi:eff}}
async function fitToDataURL(file,opts={}){return (await fitImage(file,opts)).src}
/* plain-language note on the effective resolution (never claims 300 ppi when the photo cannot give it) */
function ppiNote(ppi){if(ppi==null)return '';if(ppi>=300)return '인쇄 해상도 약 '+ppi+'ppi';if(ppi>=200)return '약 '+ppi+'ppi · 인쇄에 쓸 만하지만 300ppi보다 낮습니다';return '약 '+ppi+'ppi · 원본 사진이 작아 인쇄하면 흐릿할 수 있습니다'}
const api={types,limit,sourceLimit,supported,fromEvent,fromClipboard,validate,validateSource,longPxFor,fitImage,fitToDataURL,ppiNote};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBImagePaste=api;
})(typeof globalThis!=='undefined'?globalThis:this);
