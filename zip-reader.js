/* NB-PHASE03-ASSET-LIBRARY-INTEGRATION-01: minimal, defensive ZIP reader/writer (no dependencies).
   Reads only what JDAL packages need: stored (0) and deflate (8) entries, no encryption, no ZIP64.
   Safety: path traversal, absolute/drive paths, duplicate names, entry/total size limits, compression-ratio (zip bomb)
   limits, CRC-32 check, and inflation capped at the declared size. Works in browsers and Node 18+ (DecompressionStream). */
(function(root){
'use strict';
const DEFAULTS=Object.freeze({maxEntries:2000,maxEntry:60*1024*1024,maxTotal:400*1024*1024,maxRatio:120,maxNameLength:240});
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(u8){let c=0xffffffff;for(let i=0;i<u8.length;i++)c=CRC_TABLE[(c^u8[i])&0xff]^(c>>>8);return (c^0xffffffff)>>>0}
const td=new TextDecoder('utf-8',{fatal:false});
function safeName(name){
 if(!name||name.length>DEFAULTS.maxNameLength)return 'name length';
 if(/[\u0000-\u001f\u007f\\]/.test(name))return 'control or backslash';
 if(name.startsWith('/')||/^[a-zA-Z]:/.test(name))return 'absolute path';
 if(name.split('/').some(p=>p==='..'||p==='.'))return 'parent path';
 return '';
}
/* Parses the central directory. Throws Error with a Korean message on any structural or safety problem. */
function list(u8,opts={}){
 const o={...DEFAULTS,...opts},dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);
 if(u8.length<22)throw Error('ZIP 파일이 아닙니다.');
 let eocd=-1;for(let i=u8.length-22;i>=Math.max(0,u8.length-22-65535);i--){if(dv.getUint32(i,true)===0x06054b50){eocd=i;break}}
 if(eocd<0)throw Error('ZIP 끝 구조를 찾을 수 없습니다 (손상된 파일).');
 const count=dv.getUint16(eocd+10,true),cdSize=dv.getUint32(eocd+12,true),cdOff=dv.getUint32(eocd+16,true);
 if(count===0xffff||cdOff===0xffffffff)throw Error('ZIP64 패키지는 지원하지 않습니다.');
 if(count>o.maxEntries)throw Error('ZIP 항목이 너무 많습니다 ('+count+'개).');
 if(cdOff+cdSize>eocd)throw Error('ZIP 목록이 손상되었습니다.');
 const out=[],names=new Set();let p=cdOff,total=0;
 for(let k=0;k<count;k++){
  if(p+46>u8.length||dv.getUint32(p,true)!==0x02014b50)throw Error('ZIP 목록이 손상되었습니다.');
  const flags=dv.getUint16(p+8,true),method=dv.getUint16(p+10,true),crc=dv.getUint32(p+16,true),csize=dv.getUint32(p+20,true),usize=dv.getUint32(p+24,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),attr=dv.getUint32(p+38,true),off=dv.getUint32(p+42,true);
  const name=td.decode(u8.subarray(p+46,p+46+nl)).normalize('NFC');p+=46+nl+xl+cl;
  const bad=safeName(name);if(bad)throw Error('안전하지 않은 경로: '+JSON.stringify(name.slice(0,80))+' ('+bad+')');
  if(names.has(name))throw Error('같은 이름의 항목이 두 번 있습니다: '+name);names.add(name);
  if(flags&1)throw Error('암호화된 ZIP은 가져올 수 없습니다.');
  if(name.endsWith('/'))continue;
  if(((attr>>>16)&0xf000)===0xa000)throw Error('심볼릭 링크 항목은 허용하지 않습니다: '+name);
  if(method!==0&&method!==8)throw Error('지원하지 않는 압축 방식: '+name);
  if(usize>o.maxEntry)throw Error('파일이 너무 큽니다: '+name);
  if(method===8&&csize>0&&usize/csize>o.maxRatio)throw Error('압축률이 비정상적입니다 (압축 폭탄 의심): '+name);
  if(method===0&&csize!==usize)throw Error('ZIP 항목 크기가 맞지 않습니다: '+name);
  total+=usize;if(total>o.maxTotal)throw Error('패키지 전체 크기가 한도를 넘습니다.');
  if(off+30>u8.length||dv.getUint32(off,true)!==0x04034b50)throw Error('ZIP 항목 머리가 손상되었습니다: '+name);
  const dataAt=off+30+dv.getUint16(off+26,true)+dv.getUint16(off+28,true);if(dataAt+csize>u8.length)throw Error('ZIP 항목이 잘렸습니다: '+name);
  out.push({name,method,crc,csize,usize,dataAt});
 }
 return out;
}
async function inflateRaw(data,limit){
 if(typeof DecompressionStream==='undefined')throw Error('이 브라우저는 압축 해제를 지원하지 않습니다.');
 const ds=new DecompressionStream('deflate-raw'),w=ds.writable.getWriter(),r=ds.readable.getReader(),chunks=[];let n=0;
 const feed=(async()=>{try{await w.write(data);await w.close()}catch{}})();
 try{for(;;){const {done,value}=await r.read();if(done)break;n+=value.length;if(n>limit){try{await r.cancel()}catch{}throw Error('압축 해제 크기가 선언보다 큽니다 (압축 폭탄 의심).')}chunks.push(value)}}
 catch(e){if(/압축/.test(e.message||''))throw e;throw Error('압축 해제에 실패했습니다 (손상된 항목).')}
 await feed;const out=new Uint8Array(n);let o=0;for(const c of chunks){out.set(c,o);o+=c.length}return out;
}
async function read(u8,entry){
 const raw=u8.subarray(entry.dataAt,entry.dataAt+entry.csize),data=entry.method===0?raw.slice():await inflateRaw(raw,entry.usize);
 if(data.length!==entry.usize)throw Error('압축 해제 크기가 맞지 않습니다: '+entry.name);
 if(crc32(data)!==entry.crc)throw Error('CRC 검사 실패 (손상된 항목): '+entry.name);
 return data;
}
/* stored (uncompressed) ZIP writer for exports: [{name, data:Uint8Array}] */
function write(files){
 const te=new TextEncoder(),parts=[],central=[];let off=0;
 const u16=v=>[v&255,v>>8&255],u32=v=>[v&255,v>>>8&255,v>>>16&255,v>>>24&255];
 for(const f of files){const nm=te.encode(f.name),c=crc32(f.data);if(safeName(f.name))throw Error('파일 이름 오류: '+f.name);
  const head=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(f.data.length),...u32(f.data.length),...u16(nm.length),...u16(0)]);
  parts.push(head,nm,f.data);central.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(f.data.length),...u32(f.data.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);off+=head.length+nm.length+f.data.length}
 const cdSize=central.reduce((n,x)=>n+x.length,0),end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cdSize),...u32(off),...u16(0)]);
 const all=[...parts,...central,end],out=new Uint8Array(all.reduce((n,x)=>n+x.length,0));let p=0;for(const x of all){out.set(x,p);p+=x.length}return out;
}
const api={DEFAULTS,crc32,safeName,list,read,write};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBZip=api;
})(typeof globalThis!=='undefined'?globalThis:this);
