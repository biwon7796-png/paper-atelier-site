/* PA-SIGNATURE-DESIGN-ASSET-IMPORT-01 Phase B: file bytes in, checked designs out. Stores nothing and changes nothing:
   read() → a report, plan() → what would happen to a library, apply() → a NEW library array or an error. */
(function(root){
'use strict';
const need=(g,f)=>root[g]||require(f);
const L=()=>need('PADesignLiteral','./design-literal.js'),J=()=>need('PADesignJdp','./design-jdp.js'),A=()=>need('PADesignAdapters','./design-adapters.js'),C=()=>need('PADesignCompat','./design-compat.js'),Z=()=>need('NBZip','./zip-reader.js');
const ZIP_LIMITS=Object.freeze({maxEntries:300,maxEntry:20*1024*1024,maxTotal:80*1024*1024,maxRatio:120});
const FILE_MAX=80*1024*1024,ASSET=/\.(svg|png|jpe?g|webp|html?|css|txt|md)$/i;
const GUIDE='이 HTML에는 읽을 수 있는 디자인 데이터가 없습니다. 디자인 스튜디오에서 JDP JSON으로 내보낸 파일을 가져와 주세요.';
const decode=u8=>{const t=new TextDecoder('utf-8',{fatal:false}).decode(u8);return t.charCodeAt(0)===0xfeff?t.slice(1):t};
const kindOf=(u8)=>{if(u8.length>3&&u8[0]===0x50&&u8[1]===0x4b&&(u8[2]===3||u8[2]===5))return 'zip';const h=decode(u8.subarray(0,4000)).trimStart();if(/^[{[]/.test(h))return 'json';if(/^<(?:!doctype\s+html|html|head|!--)/i.test(h))return 'html';return null};
/* SVG allow-list, read as text. Drawing elements only; no script, event, style sheet, entity, or outside reference */
const SVG_EL=new Set('svg g path rect circle ellipse line polyline polygon text tspan textPath defs linearGradient radialGradient stop clipPath mask pattern symbol use title desc marker'.split(' ').map(x=>x.toLowerCase()));
function checkSvg(text){const s=String(text);if(s.length>2*1024*1024)throw Error('SVG 파일이 너무 큽니다 (2MB 이하).');const bad=w=>{throw Error('안전하지 않은 SVG입니다: '+w)};
 if(/<!(?:DOCTYPE|ENTITY)|<\?xml-stylesheet|<!\[CDATA\[/i.test(s))bad('문서 선언·엔티티·CDATA');const body=s.replace(/<!--[\s\S]*?-->/g,'').replace(/^\s*<\?xml[^>]*\?>/,'');if(!/^\s*<svg[\s>]/i.test(body))throw Error('SVG 문서가 아닙니다.');
 const re=/<(\/?)([^\s/>]+)((?:[^>"']|"[^"]*"|'[^']*')*)>/g;let m,end=0;while((m=re.exec(body))){if(body.slice(end,m.index).includes('<'))bad('깨진 태그');end=re.lastIndex;const el=m[2].toLowerCase();if(!SVG_EL.has(el))bad('허용하지 않는 요소 '+el.slice(0,30));if(m[1])continue;
  let a=m[3].replace(/\/\s*$/,'');const at=/([^\s=/"'<>]+)\s*=\s*("[^"]*"|'[^']*')/g;for(const q of a.matchAll(at)){const n=q[1].toLowerCase(),v=q[2].slice(1,-1).replace(/&#x([0-9a-f]{1,6});?/gi,(_,h)=>String.fromCodePoint(Math.min(parseInt(h,16),0x10ffff))).replace(/&#(\d{1,7});?/g,(_,d)=>String.fromCodePoint(Math.min(+d,0x10ffff))).replace(/[\u0000-\u0020]+/g,' ');
   if(n.startsWith('on'))bad('이벤트 속성');if((n==='href'||n.endsWith(':href')||n==='src')&&!/^\s*#[\w.-]+\s*$/.test(v))bad('외부 연결');if(!n.startsWith('xmlns')&&/(?:javascript|vbscript|data)\s*:|@import|expression\s*\(|\\/i.test(v))bad('실행될 수 있는 값');if(/url\s*\(/i.test(v)&&!/^[^(]*url\(\s*['"]?#[\w.-]+['"]?\s*\)[^(]*$/i.test(v))bad('외부 주소')}
  if(a.replace(at,'').trim())bad('깨진 속성')}
 if(body.slice(end).includes('<'))bad('깨진 태그');return s}
const magic=(u8,ext)=>{const b=[...u8.subarray(0,12)];return ext==='png'?b[0]===0x89&&b[1]===0x50&&b[2]===0x4e&&b[3]===0x47:/^jpe?g$/.test(ext)?b[0]===0xff&&b[1]===0xd8&&b[2]===0xff:ext==='webp'?String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP':true};

const base=n=>String(n||'').split(/[\\/]/).pop().slice(0,240);
/* turns a studio's own data into a checked jdp/1 package */
function build(ctx,src){const a=A().pick(ctx);if(!a)return null;const r=a.read(ctx);
 /* a font nobody declared a licence for is listed too, with an empty declaration */
 const said=r.rights.map(x=>x.for+' '+x.declared).join('\n');for(const f of new Set(r.designs.flatMap(d=>Object.keys(d.settings).filter(p=>p.endsWith('.font')).flatMap(p=>d.settings[p].value))))if(!said.includes(f))r.rights.push({for:f,declared:''});
 /* the values pass through the same checks as a file someone wrote by hand */
 return {adapter:a.name,label:a.label,checked:J().validate({format:J().FORMAT,source:{...src,adapter:a.name},designs:r.designs,shared:r.shared,sample:r.sample,rights:r.rights})}}
async function finish(rep,q,opt){const all=q.designs,listed=new Set((q.pkg?.assets||[]).map(a=>a.path));rep.warnings.push(...q.warnings);rep.errors.push(...q.errors);rep.pkg=q.pkg;rep.designs=[];
 for(const x of all){const errors=q.pkg?x.errors:[...x.errors,...q.errors],miss=(x.design?.assets||[]).filter(p=>!rep.files.some(f=>f.path===p)||!listed.has(p));const ok=x.design&&!errors.length;rep.designs.push({design:x.design,errors,hash:ok?await J().contentHash(x.design):null,compat:C().assess(ok?x.design:null,{fonts:opt.fonts,errors,missingAssets:miss})})}
 rep.ok=!!q.pkg&&q.pkg.designs.length>0;if(!rep.ok&&!rep.errors.length)rep.errors.push('쓸 수 있는 디자인이 없습니다.');rep.status=rep.ok?null:'INVALID';return rep}
async function read(name,bytes,opt={}){const u8=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);const rep={file:base(name),bytes:u8.length,sha256:null,type:null,adapter:null,status:'INVALID',ok:false,designs:[],pkg:null,files:[],reference:null,warnings:[],errors:[]};
 try{if(!u8.length)throw Error('빈 파일입니다.');if(u8.length>FILE_MAX)throw Error('파일이 너무 큽니다 (80MB 이하).');rep.sha256=await J().sha256(u8);rep.type=kindOf(u8);
  if(!rep.type){rep.status='UNSUPPORTED';throw Error('지원하지 않는 형식입니다. HTML, JSON, ZIP만 가져올 수 있습니다.')}
  const src={file:rep.file,sha256:rep.sha256};if(rep.type==='html')return await html(rep,decode(u8),src,opt);if(rep.type==='json')return await json(rep,decode(u8),src,opt);return await zip(rep,u8,src,opt)
 }catch(e){rep.errors.push(e.message);rep.ok=false;rep.pkg=null;rep.designs=[];return rep}}
async function html(rep,text,src,opt){const h=L().readHtml(text);rep.reference={title:h.title,cssVars:h.cssVars,pageSizes:h.pageSizes};rep.warnings.push(...h.notes);if(h.externalScripts)rep.warnings.push('외부 스크립트 '+h.externalScripts+'개는 불러오지 않았습니다.');
 const direct=h.json.find(b=>b.value&&b.value.format===J().FORMAT);if(direct){rep.adapter='jdp/1';return finish(rep,J().validate({...J().plain(direct.value),source:{...src,title:h.title,adapter:'jdp/1'}}),opt)}
 for(const b of h.json){const q=build({json:J().plain(b.value)},{...src,title:h.title});if(q){rep.adapter=q.adapter;return finish(rep,q.checked,opt)}}
 for(const [k,c] of Object.entries(h.constants))if(c.error&&/^[A-Z]/.test(k))rep.warnings.push('읽지 못한 선언: '+k+' ('+c.error+')');
 const q=build({html:h.constants},{...src,title:h.title});if(q){rep.adapter=q.adapter;return finish(rep,q.checked,opt)}
 rep.status='UNSUPPORTED';rep.errors.push(GUIDE);return rep}
async function json(rep,text,src,opt){if(text.length>J().LIMITS.json)throw Error('JSON 파일이 너무 큽니다 (8MB 이하).');let v;try{v=JSON.parse(text)}catch{throw Error('JSON 형식이 손상되었습니다.')}v=J().plain(v);
 if(v&&v.format===J().FORMAT){rep.adapter='jdp/1';const q=J().validate({...v,source:v.source||src});if(v.assets&&v.assets.length)rep.warnings.push('그림이 든 디자인입니다. 자산까지 가져오려면 ZIP 파일이 필요합니다.');return finish(rep,q,opt)}
 const q=build({json:v},src);if(q){rep.adapter=q.adapter;return finish(rep,q.checked,opt)}
 rep.status='UNSUPPORTED';rep.errors.push('디자인 데이터로 알아볼 수 없는 JSON입니다. JDP 형식('+J().FORMAT+')으로 내보낸 파일을 가져와 주세요.');return rep}
async function zip(rep,u8,src,opt){const z=Z(),entries=z.list(u8,ZIP_LIMITS),by=new Map(entries.map(e=>[e.name,e]));const lower=new Set();for(const e of entries){const k=e.name.toLowerCase();if(lower.has(k))throw Error('대소문자만 다른 같은 이름의 파일이 있습니다: '+e.name);lower.add(k)}
 const head=by.get('jdp.json');if(!head){rep.status='UNSUPPORTED';throw Error('ZIP 안에 jdp.json이 없습니다. JDP 패키지로 내보낸 ZIP을 가져와 주세요.')}
 let v;try{v=JSON.parse(decode(await z.read(u8,head)))}catch(e){throw Error(/압축|CRC/.test(e.message)?e.message:'jdp.json 형식이 손상되었습니다.')}v=J().plain(v);const q=J().validate({...v,source:v.source||src});if(!q.pkg)return finish(rep,q,opt);
 const listed=new Map();for(const a of q.pkg.assets){const bad=z.safeName(a.path);if(bad)throw Error('안전하지 않은 자산 경로: '+a.path.slice(0,80));if(listed.has(a.path))throw Error('자산 목록에 같은 파일이 두 번 있습니다: '+a.path);listed.set(a.path,a)}
 for(const e of entries)if(e.name!=='jdp.json'&&!listed.has(e.name))throw Error('자산 목록에 없는 파일이 들어 있습니다: '+e.name);
 for(const [p,a] of listed){const e=by.get(p);if(!e)throw Error('자산 파일이 빠졌습니다: '+p);const ext=(ASSET.exec(p)||[])[1]?.toLowerCase();if(!ext)throw Error('허용하지 않는 파일 형식입니다: '+p);const data=await z.read(u8,e);if(await J().sha256(data)!==a.sha256)throw Error('SHA-256이 맞지 않습니다 (변조 또는 손상): '+p);if(ext==='svg')checkSvg(decode(data));else if(!magic(data,ext))throw Error('내용이 확장자와 다릅니다: '+p);
  /* html and css are kept only as reference files; nothing in the app may render them */
  rep.files.push({path:p,sha256:a.sha256,bytes:data.length,reference:/^(html?|css|txt|md)$/.test(ext),data})}
 rep.adapter='jdp/1';return finish(rep,q,opt)}
/* ---- library: a plain array of {id,version,hash,design,…}. The caller owns storage (Phase C) ---- */
const parts=v=>{const m=/^(\d+)\.(\d+)\.(\d+)(?:-(.+))?$/.exec(v)||[0,0,0,0,''];return [+m[1],+m[2],+m[3],m[4]||'']};
function newer(a,b){const x=parts(a),y=parts(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return x[3]===y[3]?0:!x[3]?1:!y[3]?-1:x[3]<y[3]?-1:1}
/* new | duplicate (same content already there) | conflict (same ID and version, other content) | version (another version exists) | invalid */
function plan(library,rep){return rep.designs.map((x,i)=>{const d=x.design,o={index:i,id:d?.id||null,version:d?.version||null,status:x.compat.status};if(!x.hash)return {...o,action:'invalid',reason:x.errors.join(' / ')};
  const same=library.filter(e=>e.id===d.id),exact=same.find(e=>e.version===d.version);if(exact)return exact.hash===x.hash?{...o,action:'duplicate'}:{...o,action:'conflict',reason:'같은 ID와 버전에 다른 내용이 이미 있습니다'};
  const twin=same.find(e=>e.hash===x.hash);if(twin)return {...o,action:'duplicate',reason:'버전 표시만 다르고 내용이 같습니다 ('+twin.version+')'};
  if(same.length){const top=same.map(e=>e.version).sort(newer).pop();return {...o,action:'version',newer:newer(d.version,top)>0,existing:same.map(e=>e.version)}}return {...o,action:'new'}})}
/* all or nothing. `select` lists the design indexes the person ticked */
function apply(library,rep,select){const p=plan(library,rep),want=select||p.filter(x=>x.action==='new'||x.action==='version').map(x=>x.index),add=[];
 for(const i of new Set(want)){const x=p[i];if(!x)throw Error('없는 디자인을 골랐습니다.');if(x.action==='invalid')throw Error('가져올 수 없는 디자인입니다: '+(x.id||i)+' '+(x.reason||''));if(x.action==='conflict')throw Error(x.id+': '+x.reason+'. 기존 디자인을 덮어쓰지 않습니다.');if(x.action==='duplicate')continue;
  const r=rep.designs[i];add.push({id:x.id,version:x.version,hash:r.hash,kind:r.design.kind,status:r.compat.status,design:JSON.parse(JSON.stringify(r.design)),rights:JSON.parse(JSON.stringify(rep.pkg.rights)),source:{...rep.pkg.source}})}
 return {library:[...library,...add],added:add.map(e=>e.id+'@'+e.version)}}
const api={ZIP_LIMITS,GUIDE,read,plan,apply,checkSvg,compareVersions:newer};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PADesignImporter=api;
})(typeof globalThis!=='undefined'?globalThis:this);
