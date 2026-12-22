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
const api={types,limit,supported,fromEvent,fromClipboard,validate};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBImagePaste=api;
})(typeof globalThis!=='undefined'?globalThis:this);
