/* Independent page copies, committed in one editor operation. */
(function(root){
'use strict';
const LIMIT=1000;
function quantity(raw,existing){
 const text=String(raw??'').trim();
 if(!/^\d+$/.test(text))throw Error('추가할 장수를 1 이상의 정수로 입력해 주세요.');
 const n=Number(text);
 if(!Number.isSafeInteger(n)||n<1)throw Error('추가할 장수를 1 이상의 정수로 입력해 주세요.');
 const capacity=LIMIT-existing;
 if(capacity<1)throw Error('바인더는 최대 1,000장까지 지원합니다.');
 if(n>capacity)throw Error('현재 최대 '+capacity.toLocaleString('ko-KR')+'장까지 추가할 수 있습니다.');
 return n;
}
function prepare(template,n,uid){
 if(!Number.isInteger(n)||n<1||n>LIMIT)throw Error('잘못된 복제 수량입니다.');
 return Array.from({length:n},()=>{
  const p=JSON.parse(JSON.stringify(template)),old=p.id;p.id=uid();
  p.blocks=(p.blocks||[]).map(b=>{b.id=uid();if(b.targetPage===old)b.targetPage=p.id;return b});
  return p;
 });
}
function insert(pages,at,template,raw,uid){
 if(!Array.isArray(pages)||!Number.isInteger(at)||at<0||at>pages.length)throw Error('잘못된 페이지 위치입니다.');
 const n=quantity(raw,pages.length),copies=prepare(template,n,uid);
 pages.splice(at,0,...copies);
 return copies;
}
const api={LIMIT,quantity,prepare,insert};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBPageBatch=api;
})(typeof globalThis!=='undefined'?globalThis:this);
