/* PA-POD-PREFLIGHT-AND-COMPLIANCE-01 STEP 06 — read-only PDF inspector (no dependencies, no network, nothing executed).
   Reads what the print shop will receive: page boxes, page count, fonts (embedded / Type 1), placed image resolution,
   annotations, colour use, and the text on every page with its position. Anything it cannot read is listed in
   `limits`, and the preflight treats an unread item as "not verified", never as a pass. */
(function(root){
'use strict';
const MAX_BYTES=200*1024*1024,MAX_STREAM=160*1024*1024,PT_MM=25.4/72;
const WS=c=>c===32||c===10||c===13||c===9||c===12||c===0,DIG=c=>c>=48&&c<=57;
const DELIM=c=>c===40||c===41||c===60||c===62||c===91||c===93||c===123||c===125||c===47||c===37;
class Name{constructor(n){this.n=n}}class Ref{constructor(n){this.id=n}}class Op{constructor(o){this.o=o}}
const EOF=new Op('\u0000eof');
const nm=x=>x instanceof Name?x.n:null;
/* FNV-1a, only to tell whether a page or a picture is the same bytes as in another file (not a security hash) */
const fnv=b=>{let h=0x811c9dc5,g=0x9e3779b9;for(let i=0;i<b.length;i++){h=Math.imul(h^b[i],0x01000193);g=Math.imul(g^b[i],0x5bd1e995)^(g>>>15)}return (h>>>0).toString(16).padStart(8,'0')+(g>>>0).toString(16).padStart(8,'0')};
const str=(b,a,z)=>{let s='';for(let i=a;i<z;i++)s+=String.fromCharCode(b[i]);return s};
function find(b,word,from,to=b.length){const n=word.length,c=word.charCodeAt(0);outer:for(let i=from;i<=to-n;i++){if(b[i]!==c)continue;for(let j=1;j<n;j++)if(b[i+j]!==word.charCodeAt(j))continue outer;return i}return -1}
/* one lexer for file objects and content streams; strings are returned as Uint8Array */
class Lex{constructor(b,p=0,refs=true){this.b=b;this.p=p;this.refs=refs;this.depth=0}
 skip(){const b=this.b;for(;;){while(this.p<b.length&&WS(b[this.p]))this.p++;if(b[this.p]===37){while(this.p<b.length&&b[this.p]!==10&&b[this.p]!==13)this.p++}else return}}
 next(){this.skip();const b=this.b;if(this.p>=b.length)return EOF;const c=b[this.p];
  if(c===47){let s='';this.p++;while(this.p<b.length&&!WS(b[this.p])&&!DELIM(b[this.p])){if(b[this.p]===35&&this.p+2<b.length){const h=parseInt(str(b,this.p+1,this.p+3),16);if(!Number.isNaN(h)){s+=String.fromCharCode(h);this.p+=3;continue}}s+=String.fromCharCode(b[this.p++])}return new Name(s)}
  if(c===40)return this.lit();
  if(c===60){if(b[this.p+1]===60){this.p+=2;return this.dict()}return this.hex()}
  if(c===91){this.p++;if(++this.depth>200)throw Error('중첩이 너무 깊은 PDF입니다.');const a=[];for(;;){this.skip();if(this.p>=b.length)break;if(b[this.p]===93){this.p++;break}const v=this.next();if(v===EOF)break;a.push(v)}this.depth--;return a}
  if(c===62&&b[this.p+1]===62){this.p+=2;return new Op('>>')}
  if(c===93||c===41||c===62||c===123||c===125){this.p++;return new Op(String.fromCharCode(c))}
  if(DIG(c)||c===43||c===45||c===46){const st=this.p;this.p++;while(this.p<b.length&&(DIG(b[this.p])||b[this.p]===46||b[this.p]===45))this.p++;const n=parseFloat(str(b,st,this.p));
   if(this.refs&&DIG(c)&&Number.isInteger(n)){const sv=this.p;let q=this.p;if(WS(b[q])){while(WS(b[q]))q++;const g=q;while(DIG(b[q]))q++;if(q>g&&WS(b[q])){while(WS(b[q]))q++;if(b[q]===82&&(q+1>=b.length||WS(b[q+1])||DELIM(b[q+1]))){this.p=q+1;return new Ref(n)}}}this.p=sv}
   return Number.isFinite(n)?n:0}
  const st=this.p;while(this.p<b.length&&!WS(b[this.p])&&!DELIM(b[this.p]))this.p++;if(this.p===st)this.p++;const w=str(b,st,this.p);return w==='true'?true:w==='false'?false:w==='null'?null:new Op(w)}
 lit(){const b=this.b,o=[];let d=1;this.p++;while(this.p<b.length){let c=b[this.p++];if(c===92){c=b[this.p++];if(c===110)o.push(10);else if(c===114)o.push(13);else if(c===116)o.push(9);else if(c===98)o.push(8);else if(c===102)o.push(12);else if(c>=48&&c<=55){let v=c-48;for(let k=0;k<2&&b[this.p]>=48&&b[this.p]<=55;k++)v=v*8+b[this.p++]-48;o.push(v&255)}else if(c===13){if(b[this.p]===10)this.p++}else if(c!==10)o.push(c);continue}
   if(c===40)d++;else if(c===41&&--d===0)break;o.push(c)}return Uint8Array.from(o)}
 hex(){const b=this.b;this.p++;let s='';while(this.p<b.length&&b[this.p]!==62){const c=b[this.p++];if(!WS(c))s+=String.fromCharCode(c)}this.p++;if(s.length%2)s+='0';const o=new Uint8Array(s.length/2);for(let i=0;i<o.length;i++)o[i]=parseInt(s.substr(i*2,2),16)||0;return o}
 dict(){const m=new Map();if(++this.depth>200)throw Error('중첩이 너무 깊은 PDF입니다.');for(;;){const k=this.next();if(k===EOF||k instanceof Op&&k.o==='>>')break;if(!(k instanceof Name))continue;const v=this.next();if(v instanceof Op&&v.o==='>>'){break}if(v===EOF)break;m.set(k.n,v)}this.depth--;return m}}
async function inflate(data,limit=MAX_STREAM){const ds=new DecompressionStream('deflate'),w=ds.writable.getWriter(),r=ds.readable.getReader(),out=[];let n=0;
 const feed=(async()=>{try{await w.write(data);await w.close()}catch(e){}})();
 try{for(;;){const {value,done}=await r.read();if(done)break;n+=value.length;if(n>limit){try{await r.cancel()}catch(e){}throw Error('PDF 내부 자료가 너무 큽니다.')}out.push(value)}}catch(e){if(/너무 큽니다/.test(e.message)||!n)throw e}/* trailing bytes after the data end are tolerated */
 await feed;const o=new Uint8Array(n);let p=0;for(const c of out){o.set(c,p);p+=c.length}return o}
class Doc{constructor(b){this.b=b;this.o=new Map();this.trailers=[];this.limits=new Set();this.cache=new Map()}
 get(x){let k=0;while(x instanceof Ref&&k++<20){const e=this.o.get(x.id);x=e?e.v:null}return x}
 stream(x){let k=0;while(x instanceof Ref&&k++<20){const e=this.o.get(x.id);if(e&&e.data)return e;x=e?e.v:null}return null}
 scan(){const b=this.b;let i=0;while(i<b.length-3){const c=b[i];
   if(c===116&&find(b,'trailer',i,i+7)===i){const L=new Lex(b,i+7);const d=L.next();if(d instanceof Map)this.trailers.push(d);i=Math.max(i+7,L.p);continue}
   if(!(c===111&&b[i+1]===98&&b[i+2]===106&&i>3&&(WS(b[i-1])||DIG(b[i-1])))){i++;continue}
   let q=i-1;while(q>=0&&WS(b[q]))q--;let e=q;while(q>=0&&DIG(b[q]))q--;if(e===q||!WS(b[q])){i+=3;continue}while(q>=0&&WS(b[q]))q--;e=q;while(q>=0&&DIG(b[q]))q--;if(e===q){i+=3;continue}
   const id=parseInt(str(b,q+1,e+1),10),L=new Lex(b,i+3);const v=L.next(),ent={v};let end=L.p;
   if(v instanceof Map){L.skip();if(find(b,'stream',L.p,L.p+6)===L.p){let s=L.p+6;if(b[s]===13)s++;if(b[s]===10)s++;let len=v.get('Length');if(!(typeof len==='number'&&len>=0&&s+len<=b.length&&(()=>{let t=s+len;while(t<b.length&&WS(b[t]))t++;return find(b,'endstream',t,t+9)===t})())){const t=find(b,'endstream',s);len=(t<0?b.length:t)-s}
     ent.data=b.subarray(s,s+len);end=s+len}}
   this.o.set(id,ent);i=Math.max(i+3,end)}}
 async bytes(ent){if(ent.dec)return ent.dec;let d=ent.data,f=this.get(ent.v.get('Filter'));const fs=(Array.isArray(f)?f:f?[f]:[]).map(x=>nm(this.get(x)));for(const x of fs){if(x==='FlateDecode'||x==='Fl')d=await inflate(d);else{this.limits.add('읽지 못한 압축 방식: '+x);return null}}
  const p=this.get(ent.v.get('DecodeParms')),pr=p instanceof Map&&this.get(p.get('Predictor'));if(pr>1){const col=this.get(p.get('Columns'))||1,row=col+1,n=Math.floor(d.length/row),o=new Uint8Array(n*col);if(pr<10){this.limits.add('읽지 못한 예측 방식');return null}
   for(let r=0;r<n;r++){const t=d[r*row];for(let c=0;c<col;c++){const x=d[r*row+1+c],l=c?o[r*col+c-1]:0,u=r?o[(r-1)*col+c]:0,ul=r&&c?o[(r-1)*col+c-1]:0;let a=0;if(t===1)a=l;else if(t===2)a=u;else if(t===3)a=(l+u)>>1;else if(t===4){const g=l+u-ul,pa=Math.abs(g-l),pb=Math.abs(g-u),pc=Math.abs(g-ul);a=pa<=pb&&pa<=pc?l:pb<=pc?u:ul}o[r*col+c]=(x+a)&255}}d=o}
  if(d.length<4e6)ent.dec=d;return d}
 async expand(){for(const [,e] of [...this.o]){if(!e.data||nm(e.v.get('Type'))!=='ObjStm')continue;const d=await this.bytes(e);if(!d)continue;const N=this.get(e.v.get('N'))||0,F=this.get(e.v.get('First'))||0,L=new Lex(d,0,false),h=[];for(let i=0;i<N;i++){const a=L.next(),c=L.next();if(typeof a==='number'&&typeof c==='number')h.push([a,c])}
   for(const [id,off] of h)if(!this.o.has(id))this.o.set(id,{v:new Lex(d,F+off).next()})}}}
const mul=(m,n)=>[m[0]*n[0]+m[1]*n[2],m[0]*n[1]+m[1]*n[3],m[2]*n[0]+m[3]*n[2],m[2]*n[1]+m[3]*n[3],m[4]*n[0]+m[5]*n[2]+n[4],m[4]*n[1]+m[5]*n[3]+n[5]];
const u16=a=>{let s='';for(let i=0;i+1<a.length;i+=2)s+=String.fromCharCode(a[i]<<8|a[i+1]);return s};
const num=a=>{let v=0;for(const x of a)v=v*256+x;return v};
function cmap(d){const L=new Lex(d,0,false),map=new Map();let st=[],len=0;for(;;){const t=L.next();if(t===EOF)break;if(!(t instanceof Op)){st.push(t);continue}
  if(t.o==='endcodespacerange'){for(const x of st)if(x instanceof Uint8Array)len=Math.max(len,x.length)}
  else if(t.o==='endbfchar'){for(let i=0;i+1<st.length;i+=2)if(st[i] instanceof Uint8Array&&st[i+1] instanceof Uint8Array)map.set(num(st[i]),u16(st[i+1]))}
  else if(t.o==='endbfrange'){for(let i=0;i+2<st.length;i+=3){const a=st[i],z=st[i+1],v=st[i+2];if(!(a instanceof Uint8Array&&z instanceof Uint8Array))continue;const lo=num(a),hi=Math.min(num(z),lo+65535);if(Array.isArray(v))v.forEach((x,k)=>{if(x instanceof Uint8Array)map.set(lo+k,u16(x))});else if(v instanceof Uint8Array){const s=u16(v);for(let k=lo;k<=hi;k++)map.set(k,s.slice(0,-1)+String.fromCharCode(s.charCodeAt(s.length-1)+k-lo))}}}
  st=[]}return {map,len}}
async function inspect(input,{onProgress=()=>{}}={}){
 const b=input instanceof Uint8Array?input:new Uint8Array(input);if(b.length>MAX_BYTES)throw Error('PDF가 200MB를 넘어 검사할 수 없습니다.');
 if(find(b,'%PDF-',0,Math.min(b.length,1024))<0)throw Error('PDF 파일이 아닙니다.');
 const D=new Doc(b);D.scan();await D.expand();
 const G=x=>D.get(x);const heads=[...D.trailers,...[...D.o.values()].filter(e=>e.data&&nm(e.v.get('Type'))==='XRef').map(e=>e.v)];
 const base={bytes:b.length,version:(/^%PDF-([\d.]+)/.exec(str(b,find(b,'%PDF-',0,1024),find(b,'%PDF-',0,1024)+12))||[])[1]||''};
 if(heads.some(h=>h.get('Encrypt')))return {...base,encrypted:true,pageCount:0,pages:[],fonts:[],images:[],limits:['암호가 걸린 PDF는 검사할 수 없습니다.']};
 let cat=null;for(const h of heads){const r=G(h.get('Root'));if(r instanceof Map&&r.get('Pages'))cat=r}if(!cat)for(const e of D.o.values())if(e.v instanceof Map&&nm(e.v.get('Type'))==='Catalog')cat=e.v;
 if(!cat)throw Error('PDF 구조를 읽지 못했습니다.');
 const leaves=[],seen=new Set();const walk=(ref,inh,d)=>{const n=G(ref);if(!(n instanceof Map)||seen.has(n)||d>60)return;seen.add(n);const h={...inh};for(const k of ['MediaBox','CropBox','Rotate','Resources'])if(n.has(k))h[k]=n.get(k);const kids=G(n.get('Kids'));if(Array.isArray(kids))for(const k of kids)walk(k,h,d+1);else leaves.push({n,h})};walk(cat.get('Pages'),{},0);
 const box=x=>{const a=G(x);if(!Array.isArray(a)||a.length<4)return null;const v=a.map(G).map(Number);return [Math.min(v[0],v[2]),Math.min(v[1],v[3]),Math.max(v[0],v[2]),Math.max(v[1],v[3])]};
 const fontCache=new Map(),fonts=[],images=[],pages=[];
 async function font(ref){const f=G(ref);if(!(f instanceof Map))return null;if(fontCache.has(f))return fontCache.get(f);const sub=nm(G(f.get('Subtype')))||'?';let desc=G(f.get('FontDescriptor')),kid=null;if(sub==='Type0'){kid=G((G(f.get('DescendantFonts'))||[])[0]);desc=kid&&G(kid.get('FontDescriptor'))}
  const has=k=>desc instanceof Map&&!!D.stream(desc.get(k));const embedded=sub==='Type3'||has('FontFile')||has('FontFile2')||has('FontFile3');
  const F={name:nm(G(f.get('BaseFont')))||(desc instanceof Map&&nm(G(desc.get('FontName'))))||(sub==='Type3'?'(Type3)':'(이름 없음)'),type:sub,embedded,type1:sub==='Type1'||sub==='MMType1',pages:new Set(),two:sub==='Type0',map:null};
  const tu=D.stream(f.get('ToUnicode'));if(tu){const d=await D.bytes(tu);if(d){const c=cmap(d);F.map=c.map;if(c.len)F.two=c.len>1}}fontCache.set(f,F);fonts.push(F);return F}
 const dec=(F,s)=>{if(!F)return '';let o='';if(F.two){for(let i=0;i+1<s.length;i+=2){const c=s[i]<<8|s[i+1],u=F.map&&F.map.get(c);if(u!=null)o+=u;else if(c)o+='\uFFFD'}}else for(const c of s){const u=F.map&&F.map.get(c);o+=u!=null?u:F.map?'\uFFFD':String.fromCharCode(c)}return o.replace(/[\u0000-\u001f\u007f]/g,' ')};
 const rawHash=new Map(),hashOf=e=>{if(!rawHash.has(e))rawHash.set(e,fnv(e.data));return rawHash.get(e)};
 async function run(data,res,ctm0,P,depth,pcache){if(!data||depth>12)return;res=G(res);const R=(k,n)=>{const d=res instanceof Map&&G(res.get(k));return d instanceof Map?d.get(n):null};
  let ctm=ctm0,stk=[],F=null,fs=0,tm=[1,0,0,1,0,0],lm=tm,tl=0,mode=0,a=[];const L=new Lex(data,0,false);
  const show=s=>{if(!(s instanceof Uint8Array)||!s.length)return;if(F)F.pages.add(P.no);const t=dec(F,s);if(mode===3||!t)return;const m=mul(tm,ctm);P.runs.push({s:t,x:m[4],y:m[5],size:Math.abs(fs)*Math.hypot(m[2],m[3])})};
  const color=v=>{if(v.length===3&&v.every(Number.isFinite)&&Math.max(...v)-Math.min(...v)>.02)P.color=true;if(v.length===4&&v.slice(0,3).some(x=>x>.02))P.color=true};
  const xobj=async(ref,m)=>{const e=D.stream(ref);if(!e)return;const st=nm(G(e.v.get('Subtype')));if(st==='Image'){const w=G(e.v.get('Width'))||0,h=G(e.v.get('Height'))||0,wi=Math.hypot(m[0],m[1])/72,hi=Math.hypot(m[2],m[3])/72;if(!(wi>0&&hi>0))return;const xs=[m[4],m[4]+m[0],m[4]+m[2],m[4]+m[0]+m[2]],ys=[m[5],m[5]+m[1],m[5]+m[3],m[5]+m[1]+m[3]];const cs=G(e.v.get('ColorSpace')),cn=nm(cs)||(Array.isArray(cs)?nm(G(cs[0])):'');
     images.push({page:P.no,w,h,ppi:Math.round(Math.min(w/wi,h/hi)),mask:G(e.v.get('ImageMask'))===true,gray:/Gray/.test(cn||''),hash:hashOf(e),bbox:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]});return}
    if(st==='Form'){const mt=G(e.v.get('Matrix'));await run(await D.bytes(e),e.v.get('Resources')||res,Array.isArray(mt)?mul(mt.map(G),m):m,P,depth+1,pcache)}};
  for(;;){const t=L.next();if(t===EOF)break;if(!(t instanceof Op)){a.push(t);if(a.length>4000)a=a.slice(-64);continue}
   const n=a;a=[];switch(t.o){
   case 'q':stk.push([ctm,F,fs,mode]);break;case 'Q':if(stk.length)[ctm,F,fs,mode]=stk.pop();break;case 'cm':if(n.length>=6)ctm=mul(n.slice(-6),ctm);break;
   case 'BT':tm=lm=[1,0,0,1,0,0];break;case 'Tf':fs=+n.at(-1)||0;F=n[0] instanceof Name?await font(R('Font',n[0].n)):null;break;case 'Tr':mode=n[0];break;case 'TL':tl=+n[0]||0;break;
   case 'Tm':if(n.length>=6)tm=lm=n.slice(-6);break;case 'TD':tl=-n[1];/* falls through */case 'Td':if(n.length>=2)tm=lm=mul([1,0,0,1,+n[0]||0,+n[1]||0],lm);break;case 'T*':tm=lm=mul([1,0,0,1,0,-tl],lm);break;
   case 'Tj':show(n[0]);break;case "'":tm=lm=mul([1,0,0,1,0,-tl],lm);show(n[0]);break;case '"':tm=lm=mul([1,0,0,1,0,-tl],lm);show(n[2]);break;case 'TJ':if(Array.isArray(n[0]))for(const x of n[0])show(x);break;
   case 'rg':case 'RG':case 'k':case 'K':case 'sc':case 'SC':case 'scn':case 'SCN':{const z=n.at(-1);if(z instanceof Name){const pe=D.stream(R('Pattern',z.n));if(pe&&!pcache.has(pe)){pcache.add(pe);const mt=G(pe.v.get('Matrix'));await run(await D.bytes(pe),pe.v.get('Resources')||res,Array.isArray(mt)?mul(mt.map(G),ctm0):ctm0,P,depth+1,pcache)}}else color(n)}break;
   case 'Do':if(n[0] instanceof Name)await xobj(R('XObject',n[0].n),ctm);break;
   case 'BI':{const s=find(data,'ID',L.p);let e=s<0?data.length:s+3;for(;;){e=find(data,'EI',e);if(e<0){e=data.length;break}if(WS(data[e-1])&&(e+2>=data.length||WS(data[e+2])))break;e+=2}L.p=Math.min(data.length,e+2);P.inline=true}break}}}
 for(let i=0;i<leaves.length;i++){const {n,h}=leaves[i],m=box(h.MediaBox)||[0,0,612,792],rot=((G(h.Rotate)||0)%360+360)%360,uu=G(n.get('UserUnit'))||1,cb=box(n.get('CropBox')||h.CropBox);
  const vis=cb||m;let w=(vis[2]-vis[0])*uu*PT_MM,hh=(vis[3]-vis[1])*uu*PT_MM;if(rot%180)[w,hh]=[hh,w];const an=G(n.get('Annots'));
  const P={no:i+1,runs:[],color:false};const mm=x=>x?x.map(v=>+(v*PT_MM).toFixed(3)):null;
  let c=G(n.get('Contents')),ents=Array.isArray(c)?c.map(x=>D.stream(x)):[D.stream(n.get('Contents'))];const parts=[];for(const e of ents)if(e){const d=await D.bytes(e);if(d)parts.push(d,new Uint8Array([10]))}
  const tot=new Uint8Array(parts.reduce((s,x)=>s+x.length,0));let q=0;for(const x of parts){tot.set(x,q);q+=x.length}
  P.draw=fnv(tot);try{await run(tot,h.Resources,[1,0,0,1,0,0],P,0,new Set())}catch(e){D.limits.add((i+1)+'쪽 내용을 끝까지 읽지 못했습니다.')}
  /* links are how a browser prints the table of contents; only markup/comment/form annotations matter for printing */
  const kinds=(Array.isArray(an)?an:[]).map(x=>{const v=G(x);return v instanceof Map?nm(G(v.get('Subtype')))||'?':'?'});
  pages.push({no:i+1,wMm:+w.toFixed(2),hMm:+hh.toFixed(2),media:mm(m),trim:mm(box(n.get('TrimBox'))),bleed:mm(box(n.get('BleedBox'))),rotate:rot,links:kinds.filter(k=>k==='Link').length,annots:kinds.filter(k=>k!=='Link').length,color:P.color,draw:P.draw,
   runs:P.runs.map(r=>({s:r.s,x:+((r.x-vis[0])*uu*PT_MM).toFixed(2),y:+((vis[3]-r.y)*uu*PT_MM).toFixed(2),size:+(r.size*PT_MM).toFixed(2)})),text:P.runs.map(r=>r.s).join('')});
  if(P.inline)D.limits.add('본문에 직접 들어간 작은 이미지의 해상도는 읽지 못합니다.');if(i%20===19){onProgress((i+1)+' / '+leaves.length+'쪽 검사');await new Promise(r=>setTimeout(r,0))}}
 return {...base,encrypted:false,pageCount:pages.length,pages,fonts:fonts.filter(f=>f.pages.size).map(f=>({name:f.name,type:f.type,embedded:f.embedded,type1:f.type1,readable:!!f.map||!f.two,pages:[...f.pages].slice(0,20)})),images:images.map(im=>({...im,bbox:im.bbox.map(v=>+(v*PT_MM).toFixed(2))})),limits:[...D.limits]}}
const api={inspect,inflate};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBPdfInspect=api;
})(typeof globalThis!=='undefined'?globalThis:this);
