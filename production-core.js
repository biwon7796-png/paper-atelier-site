/* Print geometry, PDF assembly and store-only ZIP. Browser/Node compatible. */
(function(root){
'use strict';
const PT=72/25.4, enc=new TextEncoder(), num=n=>Number(n.toFixed(4)), bytes=x=>typeof x==='string'?enc.encode(x):x;
function concat(chunks){let size=chunks.reduce((a,x)=>a+x.length,0),out=new Uint8Array(size),off=0;for(const c of chunks){out.set(c,off);off+=c.length}return out}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function geometry(s,i=0){
 let w=Number(s.width),h=Number(s.height);if(s.orientation==='landscape')[w,h]=[Math.max(w,h),Math.min(w,h)];else [w,h]=[Math.min(w,h),Math.max(w,h)];
 let l=Number(s.ml),r=Number(s.mr),t=Number(s.mt),b=Number(s.mb),g=Number(s.gutter)||0;
 if(s.mirror&&i%2){[l,r]=[r,l];r+=g}else l+=g;
 return {w,h,l:clamp(l,0,w*.4),r:clamp(r,0,w*.4),t:clamp(t,0,h*.4),b:clamp(b,0,h*.4),requested:{l,r,t,b}};
}
function settings(o={}){
 let dpi=Number(o.dpi)||300,bleed=Number(o.bleed)||0,crop=!!o.crop;
 if(![300,450,600].includes(dpi)||bleed<0||bleed>10||!Number.isFinite(bleed))throw Error('출력 해상도 또는 도련값이 올바르지 않습니다.');
 return {dpi,bleed,crop,mark:crop?6:0};
}
function boxes(s,o={}){
 const {w,h}=geometry(s),p=settings(o),a=p.bleed+p.mark;
 if(!Number.isFinite(w)||!Number.isFinite(h)||w<20||h<20||w>420||h>420)throw Error('판형 범위를 확인해 주세요 (20~420mm).');
 const pxW=Math.round((w+2*p.bleed)*p.dpi/25.4),pxH=Math.round((h+2*p.bleed)*p.dpi/25.4);
 if(pxW*pxH>40e6)throw Error('이 판형과 해상도의 조합은 메모리 한도를 초과합니다. 해상도를 낮춰 주세요.');
 return {...p,w,h,pxW,pxH,media:[0,0,num((w+2*a)*PT),num((h+2*a)*PT)],trim:[num(a*PT),num(a*PT),num((a+w)*PT),num((a+h)*PT)],bleedBox:[num(p.mark*PT),num(p.mark*PT),num((p.mark+w+2*p.bleed)*PT),num((p.mark+h+2*p.bleed)*PT)]};
}
function pageBlock(s,i,q){const g=geometry(s,i),cw=g.w-g.l-g.r,ch=g.h-g.t-g.b;return {x:g.l+q.x/100*cw,y:g.t+q.y/100*ch,w:q.w/100*cw,h:q.h/100*ch}}
function inspect(s,o={}){
 const results=[],add=(page,level,code,detail)=>results.push({page,level,code,detail});
 let b;try{b=boxes(s,o)}catch(e){add(0,'error','SIZE',e.message);return results}
 if(!s.pages?.length)add(0,'error','EMPTY','출력할 페이지가 없습니다.');
 if(!s.pages?.length)return results;
 const ids=new Set(s.pages.map(p=>p.id));if(ids.size!==s.pages.length)add(0,'error','DUPLICATE_ID','페이지 ID가 중복되었습니다.');
 for(let i=0;i<s.pages.length;i++){
  const p=s.pages[i],g=geometry(s,i),n=i+1;
  if(Object.values(g.requested).some(v=>!Number.isFinite(v)||v<0))add(n,'error','MARGIN','여백 값이 유효하지 않습니다.');
  else if(['l','r','t','b'].some(k=>Math.abs(g[k]-g.requested[k])>.001))add(n,'warning','MARGIN_CLAMP','요청 여백이 용지의 40%를 넘어 제한됩니다.');
  if(Math.min(g.l,g.r,g.t,g.b)<3)add(n,'warning','SAFE','안전 여백 3mm 미만입니다.');
  if(s.master?.enabled&&(g.t<8||g.b<8))add(n,'warning','MASTER','머리말·꼬리말 공간이 부족할 수 있습니다.');
  for(const q of p.blocks||[]){
   const name=q.label||q.type||'영역';
   if(![q.x,q.y,q.w,q.h].every(Number.isFinite)||q.x<0||q.y<0||q.w<=0||q.h<=0||q.x+q.w>100.01||q.y+q.h>100.01){add(n,'error','BOUNDS',name+' 영역이 페이지 범위를 벗어납니다.');continue}
   const z=pageBlock(s,i,q);
   if(Math.min(z.w,z.h)<3)add(n,'warning','SMALL',name+' 영역의 폭 또는 높이가 3mm 미만입니다.');
   if(Number(q.font||3.5)<2.1&&q.text)add(n,'warning','FONT',name+' 글자 크기가 약 6pt 미만입니다.');
   if(q.type==='image'&&!q.image&&!q.imageRef)add(n,'error','IMAGE','이미지 미등록');
   if(q.type==='link'&&!ids.has(q.targetPage)&&!/^https?:\/\//i.test(q.url||''))add(n,'error','LINK','링크 대상 미설정');
  }
 }
 if(b.bleed>0)add(0,'info','BLEED','도련은 페이지 배경색으로 확장됩니다. 가장자리 이미지 도련은 별도 확인하세요.');
 return results;
}
class PdfWriter{
 constructor(pageCount){if(!Number.isInteger(pageCount)||pageCount<1||pageCount>1000)throw Error('페이지 수 범위 오류');this.count=pageCount;this.objects=[null];this.catalog=this.reserve();this.pages=this.reserve();this.pageIds=Array.from({length:pageCount},()=>this.reserve());this.ready=0}
 reserve(){this.objects.push(null);return this.objects.length-1}
 set(id,value){this.objects[id]=Array.isArray(value)?value.map(bytes):[bytes(value)]}
 obj(value){const i=this.reserve();this.set(i,value);return i}
 stream(dict,data){return this.obj(['<< '+dict+' /Length '+data.length+' >>\nstream\n',data,'\nendstream'])}
 addPage(i,g,jpeg,links=[]){
  if(i!==this.ready||!jpeg||!jpeg.length||jpeg[0]!==255||jpeg[1]!==216)throw Error('JPEG 페이지 또는 순서 오류');
  const im=this.stream('/Type /XObject /Subtype /Image /Width '+g.pxW+' /Height '+g.pxH+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',jpeg);
  const [x,y,x2,y2]=g.bleedBox;let commands='q '+num(x2-x)+' 0 0 '+num(y2-y)+' '+x+' '+y+' cm /Im0 Do Q\n';
  if(g.crop){
   const [a,b,c,d]=g.trim,inner=(g.bleed+1)*PT,outer=(g.bleed+4.5)*PT;
   const seg=(x1,y1,x2,y2)=>[x1,y1,x2,y2].map(num).join(' ').replace(/^([^ ]+) ([^ ]+) ([^ ]+) ([^ ]+)$/,'$1 $2 m $3 $4 l S\n');
   commands+='0 G 0.35 w\n';for(const [tx,ty,dx,dy] of [[a,b,-1,-1],[a,d,-1,1],[c,b,1,-1],[c,d,1,1]])commands+=seg(tx+dx*inner,ty,tx+dx*outer,ty)+seg(tx,ty+dy*inner,tx,ty+dy*outer);
  }
  const content=this.stream('',bytes(commands)),ann=[];
  for(const l of links){if(!l.rect||l.rect.length!==4||!l.rect.every(Number.isFinite))continue;let action='';if(Number.isInteger(l.page)&&l.page>=0&&l.page<this.count)action='/Dest ['+this.pageIds[l.page]+' 0 R /Fit]';else if(/^https?:\/\//i.test(l.url||'')){let u=String(l.url);action='/A << /S /URI /URI <'+Array.from(enc.encode(u),v=>v.toString(16).padStart(2,'0')).join('')+'> >>'}if(action)ann.push(this.obj('<< /Type /Annot /Subtype /Link /Rect ['+l.rect.map(num).join(' ')+'] /Border [0 0 0] '+action+' >>'))}
  this.set(this.pageIds[i],'<< /Type /Page /Parent '+this.pages+' 0 R /MediaBox ['+g.media.join(' ')+'] /TrimBox ['+g.trim.join(' ')+'] /BleedBox ['+g.bleedBox.join(' ')+'] /Resources << /XObject << /Im0 '+im+' 0 R >> >> /Contents '+content+' 0 R'+(ann.length?' /Annots ['+ann.map(x=>x+' 0 R').join(' ')+']':'')+' >>');this.ready++;
 }
 finish(){if(this.ready!==this.count)throw Error('PDF 페이지 수 불일치');this.set(this.catalog,'<< /Type /Catalog /Pages '+this.pages+' 0 R >>');this.set(this.pages,'<< /Type /Pages /Count '+this.count+' /Kids ['+this.pageIds.map(x=>x+' 0 R').join(' ')+'] >>');
 let chunks=[bytes('%PDF-1.4\n'),Uint8Array.from([37,226,227,207,211,10])],off=chunks.reduce((a,x)=>a+x.length,0),offsets=[0];for(let i=1;i<this.objects.length;i++){offsets.push(off);let group=[bytes(i+' 0 obj\n'),...this.objects[i],bytes('\nendobj\n')];chunks.push(...group);off+=group.reduce((s,x)=>s+x.length,0)}
 chunks.push(bytes('xref\n0 '+this.objects.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+this.objects.length+' /Root '+this.catalog+' 0 R >>\nstartxref\n'+off+'\n%%EOF\n'));return concat(chunks)}
}
const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc32(data){let c=0xffffffff;for(const v of data)c=crcTable[(c^v)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function zip(entries){if(!entries.length||entries.length>1000)throw Error('ZIP 파일 개수 오류');let parts=[],central=[],offset=0;for(const [name,value] of entries){let n=bytes(name),d=bytes(value),crc=crc32(d);if(n.length>65535||d.length>0xffffffff)throw Error('ZIP 크기 오류');const l=new Uint8Array(30),v=new DataView(l.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,0x21,true);v.setUint32(14,crc,true);v.setUint32(18,d.length,true);v.setUint32(22,d.length,true);v.setUint16(26,n.length,true);parts.push(l,n,d);const c=new Uint8Array(46),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,0x21,true);w.setUint32(16,crc,true);w.setUint32(20,d.length,true);w.setUint32(24,d.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);central.push(c,n);offset+=l.length+n.length+d.length}const size=central.reduce((a,x)=>a+x.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,entries.length,true);e.setUint16(10,entries.length,true);e.setUint32(12,size,true);e.setUint32(16,offset,true);return concat([...parts,...central,end])}
const api={PT,geometry,settings,boxes,pageBlock,inspect,PdfWriter,zip,crc32};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBProduction=api;
})(typeof globalThis!=='undefined'?globalThis:this);
