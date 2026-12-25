/* PA-BOOK-PACKAGE-AUTO-TYPESETTING-01: common publication package reader (paper-atelier-book-package/1).
   Input : a folder (FileList with webkitRelativePath), a ZIP, one or more Markdown files, or a
           paper-atelier-publication-package/1 ZIP made by this app (round trip).
   Output: inspect() -> plan {manifest, chapters, assets, errors, warnings, publishReady}
           toDoc(plan) -> {doc, assets:[{sha256,type,bytes}]}  (figures refer to images as 'pa-asset:<sha256>')
   Rules : nothing is guessed or generated. An unresolved reference stays an error that is shown in the draft
           and blocks "publish ready". Content (manuscript, assets, rights, metadata) is kept separate from the
           design (signature) and from the engine. Pure functions; runs in browsers and Node 18+. */
(function(root){
'use strict';
const M=()=>root.NBEdModel||(typeof require==='function'&&require('./editorial-model.js'));
const Z=()=>root.NBZip||(typeof require==='function'&&require('./zip-reader.js'));
const FORMAT='paper-atelier-book-package/1',SCHEMA='1.0.0',ENGINE='paper-atelier-editorial-layout/1.0.0';
const SUPPORTED=/^1\.\d+\.\d+$/;
const LIMITS=Object.freeze({files:4000,file:60*1024*1024,total:900*1024*1024,manuscript:4*1024*1024});
const IMG=Object.freeze({jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml',gif:'image/gif'});
const TEXT=/\.(md|markdown|txt|json|csv)$/i;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8');
const ext=p=>(String(p).split('.').pop()||'').toLowerCase();
const norm=p=>String(p||'').replace(/\\/g,'/').replace(/^\.\//,'');
/* same safety rules as the ZIP reader, applied to every path from any source */
function badPath(p){const n=norm(p);if(!n||n.length>400)return 'name length';if(/[\u0000-\u001f\u007f]/.test(n))return 'control';if(n.startsWith('/')||/^[a-zA-Z]:/.test(n)||/^[a-z]+:\/\//i.test(n))return 'absolute path';if(n.split('/').some(x=>x==='..'||x==='.'))return 'parent path';return ''}
function resolveRel(base,rel){const r=norm(decodeURIComponent(String(rel||'').split('#')[0].split('?')[0]));if(/^[a-z]+:/i.test(r)||r.startsWith('/'))return {err:'absolute path',path:r};const parts=(base?base.split('/').slice(0,-1):[]);for(const s of r.split('/')){if(s==='..'){if(!parts.length)return {err:'parent path',path:r};parts.pop()}else if(s&&s!=='.')parts.push(s)}return {path:parts.join('/')}}
async function sha256(u8){const c=root.crypto&&root.crypto.subtle?root.crypto:(typeof require==='function'&&require('node:crypto').webcrypto);return Array.from(new Uint8Array(await c.subtle.digest('SHA-256',u8)),v=>v.toString(16).padStart(2,'0')).join('')}
function pixelsOf(u8,type){try{const b=u8,be32=i=>(b[i]<<24|b[i+1]<<16|b[i+2]<<8|b[i+3])>>>0,le24=i=>b[i]|b[i+1]<<8|b[i+2]<<16;
 if(type==='image/png')return [be32(16),be32(20)];
 if(type==='image/webp'){const t=String.fromCharCode(b[12],b[13],b[14],b[15]);if(t==='VP8X')return [le24(24)+1,le24(27)+1];if(t==='VP8 ')return [(b[26]|b[27]<<8)&0x3fff,(b[28]|b[29]<<8)&0x3fff];if(t==='VP8L'){const v=b[21]|b[22]<<8|b[23]<<16|b[24]<<24;return [(v&0x3fff)+1,((v>>14)&0x3fff)+1]}}
 if(type==='image/jpeg'){let i=2;while(i<b.length-9){if(b[i]!==0xff){i++;continue}const m=b[i+1],len=b[i+2]<<8|b[i+3];if(m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc)return [b[i+7]<<8|b[i+8],b[i+5]<<8|b[i+6]];i+=2+len}}
 if(type==='image/svg+xml'){const t=dec.decode(u8.subarray(0,4096));const vb=/viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(t);if(vb)return [+vb[1],+vb[2]]}}catch(e){}return null}
function magic(u8){if(u8[0]===0xff&&u8[1]===0xd8)return 'image/jpeg';if(u8[0]===0x89&&u8[1]===0x50)return 'image/png';if(u8[0]===0x52&&u8[1]===0x49&&u8[8]===0x57&&u8[9]===0x45)return 'image/webp';if(u8[0]===0x47&&u8[1]===0x49)return 'image/gif';const head=dec.decode(u8.subarray(0,512)).trim().toLowerCase();if(head.startsWith('<svg')||(head.startsWith('<?xml')&&head.includes('<svg')))return 'image/svg+xml';return ''}
/* ---------- collect: every source becomes {files: Map(path -> Uint8Array), errors} ---------- */
function stripCommonTop(map){const keys=[...map.keys()];if(!keys.length)return map;const first=keys[0].split('/')[0];if(keys.every(k=>k.includes('/')&&k.split('/')[0]===first)&&!map.has('manifest.json')){const out=new Map();for(const [k,v] of map)out.set(k.slice(first.length+1),v);return out}return map}
async function fromZip(bytes,opts={}){const z=Z();const u8=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);const lim={...z.DEFAULTS,maxEntries:LIMITS.files,maxEntry:LIMITS.file,maxTotal:LIMITS.total,...(opts.limits||{})};
 const entries=z.list(u8,lim);const files=new Map();for(const e of entries){if(e.name.endsWith('/'))continue;files.set(norm(e.name),await z.read(u8,e,lim))}return {files:stripCommonTop(files),source:'zip'}}
async function fromFileList(list){const files=new Map();let total=0;const arr=[...list];if(arr.length>LIMITS.files)throw Error('파일이 너무 많습니다 ('+arr.length+'개, 최대 '+LIMITS.files+'개).');
 for(const f of arr){const p=norm(f.webkitRelativePath||f.name);if(f.size>LIMITS.file)throw Error('파일이 너무 큽니다: '+p);total+=f.size;if(total>LIMITS.total)throw Error('패키지 전체 용량이 너무 큽니다.');files.set(p,new Uint8Array(await f.arrayBuffer()))}
 return {files:stripCommonTop(files),source:arr.some(f=>f.webkitRelativePath)?'folder':'files'}}
function fromTexts(obj){const files=new Map();for(const [k,v] of Object.entries(obj))files.set(norm(k),typeof v==='string'?enc.encode(v):v);return {files,source:'test'}}
/* ---------- manifest ---------- */
const naturalKey=s=>String(s).replace(/\d+/g,d=>d.padStart(6,'0'));
function synthManifest(files,source){/* no manifest: Markdown files in natural path order become chapters; nothing else is assumed */
 const mds=[...files.keys()].filter(p=>/\.(md|markdown|txt)$/i.test(p)&&!/(^|\/)(validation|rights|references)\//i.test(p)&&!/(^|\/)(README|LICENSE|CHANGELOG)[^/]*$/i.test(p)).sort((a,b)=>naturalKey(a).localeCompare(naturalKey(b)));
 return {format:FORMAT,specVersion:SCHEMA,synthesized:true,createdBy:{agent:source||'unknown'},book:{id:'',title:''},chapters:mds.map((p,i)=>({id:'C'+String(i+1).padStart(2,'0'),order:i+1,manuscript:p,markup:'auto'})),assets:[],files:[]}}
function fromPublicationPackage(files){/* this app's own export: document.json + assets/<sha>.<ext> */
 let man=null,doc=null;try{man=JSON.parse(dec.decode(files.get('manifest.json')))}catch(e){}try{doc=JSON.parse(dec.decode(files.get('document.json')))}catch(e){}
 return {man,doc}}
/* ---------- markup detection and parsing ---------- */
const ATLAS=/^\s*(\[\[(FIG|PHOTO|PHOTOR|PAIR|TABLE|BOX|\/BOX|CREDITS)\b|<!--\s*PAGE\s+\d+\s*\|)|^(KICKER|TITLE|DECK|METHOD|QUESTION|CHIPS|SIDE):/m;
function markupOf(text,declared){if(declared&&declared!=='auto')return declared;return ATLAS.test(text)?'atlas-v1':'markdown'}
/* Turns one chapter's text into editorial blocks. Directives become placeholders that fromMarkdown keeps as
   paragraphs, so the ordinary Markdown parser (headings, quotes, lists, tables, footnotes) is reused unchanged. */
function parseChapter(text,ch,ctx){const Mm=M();const ph=[];const put=x=>{ph.push(x);return '\n\n\u27e6PA:'+(ph.length-1)+'\u27e7\n\n'};
 let src=String(text).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');const markup=markupOf(src,ch.markup);
 // footnote ids are made chapter-local so two chapters can both use [^1]
 src=src.replace(/\[\^([\w.-]{1,48})\]/g,(m,id)=>'[^'+ch.id+'.'+id+']');
 if(markup==='atlas-v1'){
  const lines=src.split('\n'),out=[];let page=null,inBox=null,cover=null;
  for(const raw of lines){const l=raw.replace(/\s+$/,'');let m;
   if((m=/^<!--\s*PAGE\s+(\d+)\s*\|\s*(\w+)\s*-->/.exec(l))){page=m[2];if(page==='cover')cover={};out.push(put({k:'page',page}));continue}
   if(cover&&(m=/^(KICKER|TITLE|DECK|METHOD|QUESTION|CHIPS):\s*(.*)$/.exec(l))){cover[m[1].toLowerCase()]=m[2];if(m[1]==='CHIPS'){out.push(put({k:'cover',f:cover}));cover=null}continue}
   if(cover&&l.trim()&&!/^(KICKER|TITLE|DECK|METHOD|QUESTION|CHIPS):/.test(l)){out.push(put({k:'cover',f:cover}));cover=null}
   if((m=/^KICKER:\s*(.*)$/.exec(l))){out.push(put({k:'kicker',text:m[1]}));continue}
   if((m=/^SIDE:\s*(.*)$/.exec(l))){out.push(put({k:'side',text:m[1]}));continue}
   if((m=/^\[\[(FIG|PHOTO|PHOTOR) ([\w.-]+)\]\]\s*(.*)$/.exec(l))){out.push(put({k:'fig',kind:m[1],ref:m[2],caption:m[3],page}));continue}
   if((m=/^\[\[PAIR ([^\]]+)\]\]\s*(.*)$/.exec(l))){const rs=m[1].split(/[\s,|]+/).filter(Boolean);/* two pictures side by side share one caption: it is set under the last picture (text unchanged) */rs.forEach((r,i)=>out.push(put({k:'fig',kind:'PAIR',ref:r,caption:i===rs.length-1?(m[2]||''):'',pairCaption:i<rs.length-1&&!!m[2],page})));continue}
   if((m=/^\[\[TABLE ([\w.-]+)\]\]\s*(.*)$/.exec(l))){out.push(put({k:'table',ref:m[1],caption:m[2]}));continue}
   if((m=/^\[\[BOX\s*([^\]]*)\]\]\s*(.*?)\s*\[\[\/BOX\]\]\s*$/.exec(l))){out.push(put({k:'box',title:m[1].trim(),text:m[2].trim()}));continue}/* one-line form */
   if((m=/^\[\[BOX\s*([^\]]*)\]\]\s*(.*)$/.exec(l))){inBox={title:m[1].trim(),lines:m[2]?[m[2]]:[]};continue}
   if(/^\[\[\/BOX\]\]/.test(l)){if(inBox){out.push(put({k:'box',title:inBox.title,text:inBox.lines.join('\n').trim()}));inBox=null}continue}
   if(inBox){inBox.lines.push(l);continue}
   if(/^\[\[CREDITS\]\]/.test(l)){out.push(put({k:'credits'}));continue}
   if((m=/^\[\[([A-Z\/]+)[^\]]*\]\]/.exec(l))){out.push(put({k:'unknown',marker:m[1],line:l}));continue}
   out.push(raw)}
  if(cover)out.push(put({k:'cover',f:cover}));if(inBox)out.push(put({k:'box',title:inBox.title,text:inBox.lines.join('\n').trim(),unclosed:true}));
  src=out.join('\n');
 }
 // standard Markdown images (both markups): ![caption](relative/path "title")
 src=src.replace(/!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g,(m,cap,p)=>put({k:'img',path:p,caption:cap}));
 const d=Mm.fromMarkdown(src);const blocks=[];const title=d.title||'';
 let pendingKicker=null,coverSeen=false,pageType=null,pageNo=0;
 const tok=t=>{const m=/^\u27e6PA:(\d+)\u27e7$/.exec(String(t||'').trim());return m?ph[+m[1]]:null};
 const tag=b=>{if(pageType){b.layoutPage=pageType;b.pageGroup=ch.id+'#'+pageNo}return b};const push0=blocks.push.bind(blocks);blocks.push=(...xs)=>push0(...xs.map(tag));
 for(const b of d.blocks){const x=b.type==='para'?tok(b.text):null;
  if(!x){if(pendingKicker&&/^h[123]$/.test(b.type)){b.kicker=pendingKicker;pendingKicker=null}else if(pendingKicker){blocks.push({id:ctx.uid(),type:'para',text:pendingKicker,role:'kicker'});pendingKicker=null}
   if(b.type==='para'&&/\u27e6PA:\d+\u27e7/.test(b.text||'')){ctx.err('MARKER_INLINE','장 '+ch.id+': 문단 안에 섞인 표지는 지원하지 않습니다.',{chapter:ch.id});b.text=b.text.replace(/\u27e6PA:\d+\u27e7/g,'')}
   blocks.push(b);continue}
  switch(x.k){
   case 'page':pageType=x.page;pageNo++;break;
   case 'cover':{coverSeen=true;blocks.push({id:ctx.uid(),type:'chapter',title:x.f.title||title||ch.title||ch.id,numberLabel:x.f.kicker||'',summary:x.f.deck||'',method:x.f.method||'',chips:(x.f.chips||'').split('|').map(s=>s.trim()).filter(Boolean),chapterKey:ch.id,...(x.f.question?{question:x.f.question}:{}),...(ch.kind?{chapterKind:String(ch.kind)}:{}),...(ch.caseLabel?{caseLabel:String(ch.caseLabel)}:{})});break}
   case 'kicker':pendingKicker=x.text;break;
   case 'side':blocks.push({id:ctx.uid(),type:'insight',variant:'side',text:x.text});break;
   case 'box':blocks.push({id:ctx.uid(),type:'insight',variant:'box',label:x.title||'',text:x.text});if(x.unclosed)ctx.err('BOX_UNCLOSED','장 '+ch.id+': [[BOX]]가 닫히지 않았습니다.',{chapter:ch.id});break;
   case 'fig':case 'img':blocks.push(ctx.figure(ch,x));break;
   case 'table':blocks.push(...ctx.table(ch,x));break;
   case 'credits':blocks.push(...ctx.credits(ch));break;
   default:ctx.err('MARKER_UNKNOWN','장 '+ch.id+': 알 수 없는 표지 '+x.line,{chapter:ch.id});blocks.push({id:ctx.uid(),type:'para',text:'[확인 필요] '+x.line,error:'MARKER_UNKNOWN'})}}
 if(pendingKicker)blocks.push({id:ctx.uid(),type:'para',text:pendingKicker,role:'kicker'});
 if(!coverSeen)blocks.unshift({id:ctx.uid(),type:'chapter',title:ch.title||title||ch.id,chapterKey:ch.id,...(ch.kind?{chapterKind:String(ch.kind)}:{}),...(ch.caseLabel?{caseLabel:String(ch.caseLabel)}:{})});
 blocks.push=push0;return {blocks,footnotes:d.footnotes||{},markup,title:title||ch.title||''}}
/* ---------- inspect: validation without side effects ---------- */
async function inspect(input){const files=input.files;const errors=[],warnings=[];const E=(code,text,x={})=>errors.push({code,text,...x}),W=(code,text,x={})=>warnings.push({code,text,...x});
 for(const p of files.keys()){const b=badPath(p);if(b)E('PATH_OUTSIDE_PACKAGE','안전하지 않은 경로: '+p+' ('+b+')',{path:p})}
 let man=null,kind='book-package';
 if(files.has('manifest.json')){try{man=JSON.parse(dec.decode(files.get('manifest.json')))}catch(e){E('MANIFEST_INVALID','manifest.json을 읽을 수 없습니다: '+e.message)}}
 if(man&&man.format==='paper-atelier-publication-package/1'){kind='publication-package';const doc=(()=>{try{return JSON.parse(dec.decode(files.get('document.json')))}catch(e){return null}})();
  if(!doc)E('FILE_MISSING','document.json이 없습니다.');
  for(const f of man.files||[]){const u=files.get(norm(f.path));if(!u){E('FILE_MISSING','파일 없음: '+f.path,{path:f.path});continue}if(u.length!==f.bytes)E('SIZE_MISMATCH','크기 불일치: '+f.path,{path:f.path});else if(await sha256(u)!==f.sha256)E('SHA_MISMATCH','SHA-256 불일치: '+f.path,{path:f.path})}
  return {kind,manifest:man,doc,files,errors,warnings,chapters:[],assets:[],publishReady:false,source:input.source}}
 if(man&&man.format!==FORMAT){E('SPEC_VERSION_UNSUPPORTED','지원하지 않는 형식입니다: '+man.format);man=null}
 if(man&&!SUPPORTED.test(String(man.specVersion||'')))E('SPEC_VERSION_UNSUPPORTED','지원하지 않는 규격 버전입니다: '+man.specVersion+' (지원: 1.x)');
 if(!man)man=synthManifest(files,input.source);
 if(!man.chapters||!man.chapters.length)E('NO_MANUSCRIPT','원고(.md)를 찾지 못했습니다.');
 // files: size + sha
 const listed=new Map();for(const f of man.files||[]){const p=norm(f.path);if(listed.has(p))E('DUP_ID','files 목록에 같은 경로가 두 번 있습니다: '+p,{path:p});listed.set(p,f);const u=files.get(p);if(!u){E('FILE_MISSING','파일 없음: '+p,{path:p});continue}if(f.bytes!=null&&u.length!==f.bytes)E('SIZE_MISMATCH','크기 불일치: '+p,{path:p});if(f.sha256&&await sha256(u)!==f.sha256)E('SHA_MISMATCH','SHA-256 불일치: '+p,{path:p})}
 if(!man.synthesized)for(const p of files.keys())if(p!=='manifest.json'&&!listed.has(p)&&!/^validation\//.test(p))W('FILE_UNLISTED','manifest files 목록에 없는 파일: '+p,{path:p});
 // ids
 const seen=new Set();const id=(k,v)=>{if(seen.has(k+':'+v)){E('DUP_ID','중복 ID: '+v,{id:v});return false}seen.add(k+':'+v);return true};
 const orders=new Set();for(const c of man.chapters||[]){id('chapter',c.id);if(orders.has(c.order))W('CHAPTER_ORDER_GAP','장 순서 번호 중복: '+c.order);orders.add(c.order);const m=norm(c.manuscript);const b=badPath(m);if(b)E('PATH_OUTSIDE_PACKAGE','원고 경로가 안전하지 않습니다: '+m);else if(!files.has(m))E('FILE_MISSING','원고 파일 없음: '+m,{chapter:c.id,path:m});else if(files.get(m).length>LIMITS.manuscript)E('MANUSCRIPT_TOO_LARGE','원고가 너무 큽니다: '+m)}
 const ord=[...orders].filter(Number.isFinite).sort((a,b)=>a-b);for(let i=1;i<ord.length;i++)if(ord[i]-ord[i-1]>1)W('CHAPTER_ORDER_GAP','장 순서 번호가 건너뜁니다: '+ord[i-1]+' → '+ord[i]);
 const assets=new Map();for(const a of man.assets||[]){if(!id('asset',a.id))continue;if(a.status==='VERIFY'){E('ASSET_VERIFY','연결 확인이 필요한 자산(VERIFY): '+a.id,{id:a.id});assets.set(a.id,{...a,missing:true});continue}
  const p=norm(a.file);const b=badPath(p);if(b){E('PATH_OUTSIDE_PACKAGE','자산 경로가 안전하지 않습니다: '+a.id);continue}const u=files.get(p);if(!u){E('FILE_MISSING','자산 파일 없음: '+a.id+' → '+p,{id:a.id,path:p});assets.set(a.id,{...a,missing:true});continue}
  const h=await sha256(u);if(a.sha256&&a.sha256!==h)E('SHA_MISMATCH','자산 SHA-256 불일치: '+a.id,{id:a.id});const type=a.kind==='table'?'text/markdown':(magic(u)||IMG[ext(p)]||'');if(a.kind!=='table'&&!/^image\//.test(type))E('ASSET_TYPE','이미지 형식을 알 수 없습니다: '+a.id,{id:a.id});
  let ovOk=true;if(a.overlay){const op=norm(a.overlay);const ou=files.get(op);if(badPath(op)||!ou){E('FILE_MISSING','지도 지명 레이어 없음: '+a.id+' → '+op,{id:a.id,path:op});ovOk=false}else{if(a.overlaySha256&&await sha256(ou)!==a.overlaySha256)E('SHA_MISMATCH','지명 레이어 SHA-256 불일치: '+a.id,{id:a.id});if(magic(ou)!=='image/svg+xml'){E('ASSET_TYPE','지명 레이어가 SVG가 아닙니다: '+a.id,{id:a.id});ovOk=false}}}
  let lgOk=true;if(a.legend){const lp=norm(a.legend);const lu=files.get(lp);if(badPath(lp)||!lu){E('FILE_MISSING','지도 범례 없음: '+a.id+' → '+lp,{id:a.id,path:lp});lgOk=false}else{if(a.legendSha256&&await sha256(lu)!==a.legendSha256)E('SHA_MISMATCH','범례 SHA-256 불일치: '+a.id,{id:a.id});if(magic(lu)!=='image/svg+xml'){E('ASSET_TYPE','범례가 SVG가 아닙니다: '+a.id,{id:a.id});lgOk=false}}}
  assets.set(a.id,{...a,file:p,sha:h,type,bytes:u.length,overlay:a.overlay?norm(a.overlay):null,overlayOk:ovOk,legend:a.legend?norm(a.legend):null,legendOk:lgOk})}
 // rights
 const rights=new Map();const rp=norm(man.rights||'rights/rights.json');if(files.has(rp)){try{const r=JSON.parse(dec.decode(files.get(rp)));for(const x of (Array.isArray(r)?r:r.entries||[]))rights.set(x.id,x)}catch(e){E('RIGHTS_INVALID','권리 기록을 읽을 수 없습니다: '+rp)}}
 for(const a of assets.values()){if(a.kind==='table')continue;if(!a.rights){E('RIGHTS_MISSING','권리 기록이 지정되지 않음: '+a.id,{id:a.id});continue}const r=rights.get(a.rights);if(!r){E('RIGHTS_MISSING','권리 기록 없음: '+a.rights+' ('+a.id+')',{id:a.id});continue}
  const want=r.local_sha256||r.sha256;const got=a.derivedFrom&&a.derivedFrom.sha256?a.derivedFrom.sha256:a.sha;if(want&&got&&want!==got)E('RIGHTS_MISMATCH','권리 기록의 SHA-256이 자산과 다릅니다: '+a.id,{id:a.id});if(r.status!=='cleared')W('RIGHTS_VERIFY','권리 확인 전(출판 차단): '+a.id+' — '+(r.status||'상태 없음'),{id:a.id,block:true})}
 // credits (PA-PRODUCTION-RELEASE-GATE-01): a missing credit line or a photo author absent from the image-credits back matter blocks publication
 {const usesCredits=[...assets.values()].some(a=>a.credit);let ct='';for(const c of man.components||[])if(c.type==='image-credits'&&c.file&&files.has(norm(c.file)))ct+=dec.decode(files.get(norm(c.file)));const sq=s=>String(s||'').replace(/\s+/g,'');
  if(usesCredits)for(const a of assets.values()){if(a.kind==='table'||a.missing)continue;if(!a.credit){const ref=a.creditIn&&assets.get(a.creditIn);if(ref&&ref.credit&&(man.chapters||[]).some(c=>(c.assets||[]).includes(a.id)&&(c.assets||[]).includes(a.creditIn)))continue;W('CREDIT_MISSING','출처 줄 없음(출판 차단): '+a.id+(a.creditIn?' (creditIn '+a.creditIn+' 확인 불가)':''),{id:a.id,block:true});continue}
   if(a.kind==='photo'&&ct){const m=/^\s*Photo:\s*([^,]+)/.exec(a.credit);if(m&&!sq(ct).includes(sq(m[1])))W('CREDIT_AUTHOR_NOT_IN_CREDITS','사진 저작자가 사진 출처 목록에 없음(출판 차단): '+a.id+' — '+m[1].trim(),{id:a.id,block:true})}}}
 // components that need authored files
 for(const c of man.components||[]){if(c.file){const p=norm(c.file);if(!files.has(p))E('COMPONENT_MISSING','구성 요소 원고 없음: '+c.type+' → '+p,{path:p})}}
 const approved=man.approval&&man.approval.status==='APPROVED';if(!approved)W('APPROVAL_NOT_APPROVED','승인 상태: '+((man.approval&&man.approval.status)||'기록 없음')+' (출판 차단)',{block:true});
 return {kind,manifest:man,files,errors,warnings,assets,rights,chapters:man.chapters||[],source:input.source,publishReady:false}}
/* ---------- toDoc: build the editorial document; every reference is resolved or reported ---------- */
async function toDoc(plan,opts={}){const Mm=M();if(plan.kind==='publication-package')return restorePublication(plan);
 const man=plan.manifest,files=plan.files,meta=(()=>{const p=norm(man.metadata||'metadata.json');try{return files.has(p)?JSON.parse(dec.decode(files.get(p))):{}}catch(e){return {}}})();
 const book=man.book||{};const trim=opts.trim||book.trim||{};
 const d=Mm.newDoc({title:meta.title||book.title||(plan.chapters[0]&&plan.chapters[0].title)||'',subtitle:meta.subtitle||''});
 d.page={...d.page,width:Number(trim.widthMm)||d.page.width,height:Number(trim.heightMm)||d.page.height};if(opts.margins)d.page.margins={...(d.page.margins||{}),...opts.margins};
 const out=[],errors=[...plan.errors],used=new Set(),assets=new Map();let n=0;const uid=()=>'bp-'+(++n).toString(36);
 const err=(code,text,x={})=>errors.push({code,text,...x});
 const byPath=new Map();for(const a of plan.assets.values())if(a.file)byPath.set(a.file,a);
 const figNo={};const ctx={uid,err,
  figure(ch,x){let a=null;if(x.k==='img'){const r=resolveRel(ch.manuscript,x.path);if(r.err){err('PATH_OUTSIDE_PACKAGE','장 '+ch.id+': 이미지 경로가 안전하지 않습니다: '+x.path,{chapter:ch.id})}else{a=byPath.get(r.path)||null;
     if(!a&&files.has(r.path)){const u=files.get(r.path);const type=magic(u)||IMG[ext(r.path)]||'';a={id:r.path,file:r.path,kind:'image',type,bytes:u.length,implicit:true};byPath.set(r.path,a);if(!plan.manifest.synthesized)err('ASSET_UNLISTED','manifest에 없는 이미지: '+r.path,{chapter:ch.id})}}
    if(!a)err('MARKER_UNRESOLVED','장 '+ch.id+': 이미지를 찾을 수 없습니다: '+x.path,{chapter:ch.id,ref:x.path})}
   else{const key=ch.id+'.'+x.ref;a=plan.assets.get(key)||plan.assets.get(x.ref)||null;if(!a)err('MARKER_UNRESOLVED','장 '+ch.id+': [['+x.kind+' '+x.ref+']]에 연결된 자산이 manifest에 없습니다.',{chapter:ch.id,ref:key})}
   if(a)used.add(a.id);const fig={id:uid(),type:'figure',caption:x.caption||'',alt:(a&&a.alt)||x.caption||'',assetId:a?a.id:(x.ref?ch.id+'.'+x.ref:x.path)};
   if(!x.caption&&!x.pairCaption&&a&&!a.missing)plan.warnings.push({code:'CAPTION_MISSING',text:'캡션 없는 그림: '+a.id,id:a.id});
   if(a&&a.placement)fig.placement=a.placement;else if(x.page==='mapFull'||x.page==='mapFull2')fig.placement='full-width';
   if(a&&a.kind)fig.kind=a.kind;if(a&&a.widthMm)fig.widthMm=Number(a.widthMm);if(a&&a.overlay){if(a.overlayOk&&files.has(a.overlay))fig.pendingOverlay=a.overlay;else{fig.error='OVERLAY_MISSING';fig.errorText=a.id}}if(a&&a.legend){if(a.legendOk&&files.has(a.legend)){fig.pendingLegend=a.legend;if(a.legendText)fig.legendText=a.legendText}else{fig.error='LEGEND_MISSING';fig.errorText=a.id}}if(a&&a.credit)fig.credit=a.credit;
   if(a&&!a.missing&&a.file&&files.has(a.file)){fig.src='pa-asset:'+(a.sha||'');fig.pending=a.file;if(a.pixels)fig.pixels=a.pixels}else{fig.error=a?(a.missing?'FILE_MISSING':'ASSET'):'MARKER_UNRESOLVED';fig.errorText=fig.assetId}
   return fig},
  table(ch,x){const key=ch.id+'.'+x.ref;const a=plan.assets.get(key)||plan.assets.get(x.ref);if(!a||a.missing||!files.has(a.file)){err('MARKER_UNRESOLVED','장 '+ch.id+': [[TABLE '+x.ref+']] 표 원본이 없습니다.',{chapter:ch.id,ref:key});return [{id:uid(),type:'para',text:'[표 없음: '+key+']',error:'MARKER_UNRESOLVED'}]}
   used.add(a.id);const t=Mm.fromMarkdown(dec.decode(files.get(a.file)));const tb=t.blocks.filter(b=>b.type==='table');if(!tb.length){err('TABLE_INVALID','표 원본에 Markdown 표가 없습니다: '+a.file);return []}
   return tb.map(b=>({...b,id:uid(),caption:x.caption||a.caption||'',assetId:a.id}))},
  credits(ch){const list=[...plan.assets.values()].filter(a=>(ch.assets||[]).includes(a.id)||String(a.id).startsWith(ch.id+'.')).filter(a=>a.kind!=='table');const items=[];
   for(const a of list){const r=plan.rights&&plan.rights.get(a.rights);if(!r)continue;const who=[r.artist,r.credit].filter(Boolean).join(', ');items.push([a.alt||a.id,who,r.license,r.page||r.license_url,r.accessed?'접근 '+r.accessed:''].filter(Boolean).join(' · '))}
   if(!items.length)return [];return [{id:uid(),type:'list',ordered:false,items,role:'credits',generated:true}]}};
 // components (authored files only; generated parts come from metadata)
 /* without a manifest or metadata there is no known book title: no title page is generated (nothing invented) */
 const hasTitle=!!(meta.title||book.title);const comp=man.components||[...(hasTitle?[{type:'title-page'}]:[]),{type:'toc'},{type:'chapters'}];let chaptersDone=false;
 const authored=(c)=>{const p=norm(c.file);return files.has(p)?dec.decode(files.get(p)):null};
 for(const c of comp){switch(c.type){
  case 'half-title':out.push({id:uid(),type:'half-title',title:meta.title||d.title,series:meta.series||'',generated:true});break;
  case 'title-page':out.push({id:uid(),type:'title-page',title:meta.title||d.title,subtitle:meta.subtitle||'',author:meta.authorLine||(meta.authors||[]).join(', ')||meta.author||'',publisher:meta.publisher||'',generated:true});break;
  case 'colophon':out.push({id:uid(),type:'colophon',title:meta.title||d.title,subtitle:meta.subtitle||'',series:meta.series||'',author:(meta.authors||[]).join(', ')||meta.author||'',publisher:meta.publisher||'',edition:meta.edition||'',isbn:meta.isbn||'',copyright:meta.copyright||'',note:meta.note||'',generated:true});break;
  case 'toc':out.push({id:uid(),type:'toc',title:c.title||'차례',generated:true});break;
  case 'dedication':{const t=c.file&&authored(c);if(t)out.push({id:uid(),type:'dedication',text:t.trim()});break}
  case 'about-author':{const t=c.file&&authored(c);if(t)out.push({id:uid(),type:'about-author',title:c.title||'지은이 소개',name:meta.author||'',text:t.trim()});break}
  case 'chapters':chaptersDone=true;await addChapters();break;
  default:{const t=c.file&&authored(c);if(t){const r=parseChapter(t,{id:String(c.type).toUpperCase(),manuscript:norm(c.file),title:c.title||'',markup:'auto'},ctx);if(r.blocks[0]&&r.blocks[0].type==='chapter'){r.blocks[0].title=c.title||r.title||r.blocks[0].title;r.blocks[0].component=c.type}out.push(...r.blocks);Object.assign(d.footnotes,r.footnotes)}}}}
 if(!chaptersDone)await addChapters();
 async function addChapters(){const chs=[...plan.chapters].sort((a,b)=>(a.order??0)-(b.order??0));let part=null;
  for(const ch of chs){const p=norm(ch.manuscript);if(!files.has(p))continue;if(ch.part&&ch.part!==part&&ch.partTitle){out.push({id:uid(),type:'part',title:ch.partTitle,label:ch.partLabel||''});part=ch.part}
   const r=parseChapter(dec.decode(files.get(p)),ch,ctx);out.push(...r.blocks);Object.assign(d.footnotes,r.footnotes)}}
 // footnotes: every reference must have a definition
 const refs=new Set();for(const b of out)for(const t of [b.text,b.title,...(b.items||[]),...((b.rows||[]).flat())])String(t||'').replace(/\[\^([\w.-]+)\]/g,(m,id)=>refs.add(id));
 for(const r of refs)if(!d.footnotes[r]){err('FOOTNOTE_REF_MISSING','각주 내용 없음: [^'+r.replace(/^[^.]+\./,'')+'] ('+r.split('.')[0]+')',{id:r});d.footnotes[r]={text:'[각주 내용 없음]',error:true}}
 for(const k of Object.keys(d.footnotes))if(!refs.has(k))plan.warnings.push({code:'FOOTNOTE_DEF_UNUSED',text:'쓰이지 않은 각주: '+k,id:k});
 for(const a of plan.assets.values())if(!used.has(a.id)&&!a.missing)plan.warnings.push({code:'ASSET_UNUSED',text:'원고에 쓰이지 않은 자산: '+a.id,id:a.id});
 // asset bytes (deduplicated by sha)
 for(const b of out)if(b.type==='figure'&&b.pending){const u=files.get(b.pending);const h=await sha256(u);b.src='pa-asset:'+h;const a=byPath.get(b.pending);const type=(a&&a.type)||magic(u)||IMG[ext(b.pending)];if(!/^image\//.test(type)){b.error='ASSET_TYPE';delete b.src}else{assets.set(h,{sha256:h,type,bytes:u,name:b.pending});const px=pixelsOf(u,type);if(px&&px[0]>0&&px[1]>0)b.pixels=px}delete b.pending}
 for(const b of out)if(b.type==='figure'&&b.pendingLegend){const u=files.get(b.pendingLegend);const h=await sha256(u);b.legend='pa-asset:'+h;assets.set(h,{sha256:h,type:'image/svg+xml',bytes:u,name:b.pendingLegend});delete b.pendingLegend}
 for(const b of out)if(b.type==='figure'&&b.pendingOverlay){const u=files.get(b.pendingOverlay);const h=await sha256(u);b.overlay='pa-asset:'+h;assets.set(h,{sha256:h,type:'image/svg+xml',bytes:u,name:b.pendingOverlay});delete b.pendingOverlay}
 /* stable ids (PA-PRODUCTION-RELEASE-GATE-01): blocks parsed from Markdown get ids from their content, so a layout edit file keeps pointing at the same block after re-import */
 {const fnv=t=>{let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return h.toString(36)};const seen=new Map();let chap='';
  for(const b of out){if(b.type==='chapter')chap=String(b.title||b.id);if(/^bp-/.test(b.id))continue;const key=chap+'|'+b.type+'|'+JSON.stringify([b.text,b.items,b.rows,b.title,b.level]);const base='bs-'+fnv(key);const k=(seen.get(base)||0)+1;seen.set(base,k);b.id=k>1?base+'-'+k:base}}
 d.blocks=out;d.originalSource={format:'book-package',package:{format:FORMAT,specVersion:man.specVersion,bookId:book.id||'',synthesized:!!man.synthesized,source:plan.source}};
 const sig=opts.signature||book.signature||null;if(sig)d.signature=signatureRecord(sig);
 d.package={bookId:book.id||'',chapters:plan.chapters.map(c=>({id:c.id,order:c.order,manuscript:norm(c.manuscript)})),approval:man.approval||null,rights:[...(plan.rights||new Map()).values()],errors:errors.map(e=>({code:e.code,text:e.text})),blocking:[...errors,...plan.warnings.filter(w=>w.block)].length};
 d.title=meta.title||d.title||((out.find(b=>b.type==='chapter')||{}).title)||'';
 const ready=!errors.length&&!plan.warnings.some(w=>w.block);
 return {doc:d,assets:[...assets.values()],errors,warnings:plan.warnings,publishReady:ready}}
function signatureRecord(sig){const S=root.NBSignatures;const id=typeof sig==='string'?sig.split('@')[0]:sig.id;const ver=typeof sig==='string'?(sig.split('@')[1]||''):sig.version;const def=S&&S.get?S.get(id,ver):null;
 return {id,version:(def&&def.version)||ver||'',layoutEngine:ENGINE,packageSchema:SCHEMA,fonts:(def&&def.fonts)||[]}}
async function restorePublication(plan){const d=plan.doc;if(!d)return {doc:null,assets:[],errors:plan.errors,warnings:plan.warnings,publishReady:false};const assets=new Map();
 for(const b of d.blocks||[])if(b.type==='figure'){for(const key of ['src','overlay','legend']){const v=b[key];if(!v||/^data:|^pa-asset:/.test(v))continue;const p=norm(v);const u=plan.files.get(p);if(!u){plan.errors.push({code:'FILE_MISSING',text:'이미지 없음: '+p});b.error='FILE_MISSING';continue}const h=await sha256(u);assets.set(h,{sha256:h,type:magic(u)||IMG[ext(p)],bytes:u,name:p});b[key]='pa-asset:'+h}}
 return {doc:d,assets:[...assets.values()],errors:plan.errors,warnings:plan.warnings,publishReady:false}}
function summary(plan){const c=x=>x.reduce((a,e)=>(a[e.code]=(a[e.code]||0)+1,a),{});return {chapters:plan.chapters.length,assets:plan.assets?plan.assets.size:0,errors:plan.errors.length,warnings:plan.warnings.length,errorCodes:c(plan.errors),warningCodes:c(plan.warnings),blocked:plan.errors.length>0||plan.warnings.some(w=>w.block)}}
/* manifest.json (+ SHA256SUMS.txt) of a content package: safe paths, every listed file present with the same size and SHA-256.
   Shared by the JBC (BibleNote) and DRX (DeepReading) importers; err(code,text) builds their report entries. */
async function verifyManifest(F,format,err){const errors=[],warnings=[];let man=null;
 for(const p of F.keys()){const why=badPath(p);if(why)errors.push(err('PATH_OUTSIDE_PACKAGE','안전하지 않은 경로: '+p+' ('+why+')'))}
 const mf=F.get('manifest.json');
 if(!mf){errors.push(err('MANIFEST_INVALID','manifest.json 이 없습니다 — 지문 확인을 할 수 없습니다.'));return {manifest:null,errors,warnings}}
 try{man=JSON.parse(dec.decode(mf))}catch(e){errors.push(err('MANIFEST_INVALID','manifest.json 을 읽지 못했습니다.'));return {manifest:null,errors,warnings}}
 if(man.format!==format)errors.push(err('MANIFEST_INVALID','패키지 형식이 '+format+' 이 아닙니다: '+man.format));
 const listed=new Set(['manifest.json']);
 for(const f of Array.isArray(man.files)?man.files:[]){const p=String(f.path||'');listed.add(p);if(badPath(p)){errors.push(err('PATH_OUTSIDE_PACKAGE','안전하지 않은 경로: '+p));continue}
  const u=F.get(p);if(!u){errors.push(err('FILE_MISSING','파일 없음: '+p));continue}
  if(u.length!==f.bytes)errors.push(err('SIZE_MISMATCH','크기 불일치: '+p));if(await sha256(u)!==f.sha256)errors.push(err('SHA_MISMATCH','SHA-256 불일치 (손상 또는 변조): '+p))}
 for(const p of F.keys())if(!listed.has(p))warnings.push(err('FILE_UNLISTED','목록에 없는 파일 (쓰지 않음): '+p));
 const sums=F.get('SHA256SUMS.txt');if(sums){for(const l of dec.decode(sums).split('\n')){const m=/^([0-9a-f]{64})\s+\*?(.+)$/.exec(l.trim());if(!m)continue;const e=(man.files||[]).find(x=>x.path===m[2]);if(!e||e.sha256!==m[1])errors.push(err('SHA_MISMATCH','SHA256SUMS.txt 와 manifest 가 다름: '+m[2]))}}
 return {manifest:man,errors,warnings}}
const api={FORMAT,SCHEMA,ENGINE,LIMITS,pixelsOf,badPath,resolveRel,sha256,magic,fromZip,fromFileList,fromTexts,inspect,toDoc,parseChapter,markupOf,summary,signatureRecord,verifyManifest};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBBookPackage=api;
})(typeof window!=='undefined'?window:globalThis);
