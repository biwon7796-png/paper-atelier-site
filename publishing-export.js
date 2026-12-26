/* PA-PROFESSIONAL-PUBLISHING-EXPORT-01: offline editorial handoff, no uploads. */
(function(root){
'use strict';
const M=root.NBEdModel||(typeof require==='function'&&require('./editorial-model.js'));
const F=root.NBFileName||(typeof require==='function'&&require('./filename.js'));
const Z=root.NBZip||(typeof require==='function'&&require('./zip-reader.js'));
const enc=new TextEncoder(), dec=new TextDecoder(), MAX=96*1024*1024;
const bytes=x=>typeof x==='string'?enc.encode(x):x instanceof Uint8Array?x:new Uint8Array(x);
const json=x=>JSON.stringify(x,null,2)+'\n';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=x=>String(x??'');
async function sha(data){const c=root.crypto||(typeof require==='function'&&require('node:crypto').webcrypto);return Array.from(new Uint8Array(await c.subtle.digest('SHA-256',bytes(data))),v=>v.toString(16).padStart(2,'0')).join('')}
function markdown(doc,assetPaths={}){
 const out=['# '+text(doc.title)], add=(...s)=>out.push(...s.filter(x=>x!==undefined&&x!==null).map(text)), table=(h,rs)=>{const row=a=>'| '+a.map(x=>text(x).replace(/\|/g,'\\|').replace(/\n/g,' ')).join(' | ')+' |';if(h.length)add(row(h),row(h.map(()=> '---')),...rs.map(row));};
 for(const b of doc.blocks){out.push('');switch(b.type){
 case 'cover':case 'title-page':add('## '+text(b.title),b.subtitle,b.range,b.researcher,b.date);break;
 case 'chapter':add('# '+[b.number,b.title].filter(Boolean).join(' '),b.summary);break;
 case 'h1':case 'h2':case 'h3':case 'numbered-heading':add('#'.repeat(b.type==='numbered-heading'?Math.max(2,Math.min(4,(Number(b.level)||1)+1)):Number(b.type[1])+1)+' '+[b.number,b.text].filter(Boolean).join(' '));break;
 case 'list':add(...(b.items||[]).map((s,i)=>(b.ordered?(i+1)+'. ':'- ')+s));break;
 case 'table':case 'morph':add(b.caption);{const rows=b.rows||[],h=b.header?.length?b.header:b.type==='morph'?['형태','분석','의미']:Array.from({length:rows[0]?.length||0},(_,i)=>'열 '+(i+1));table(h,rows)}break;
 case 'quote':case 'scripture':add(...text(b.text).split('\n').map(s=>'> '+s),b.reference);break;
 case 'word-study':add('### '+text(b.lemma),...['translit','pos','gloss','number','frequency'].map(k=>b[k]),...(b.senses||[]),...(b.related||[]),b.notes);break;
 case 'relation':case 'history-flow':case 'timeline':add('### '+text(b.title),...(b.nodes||[]).map(n=>'- '+[n.label,n.text].filter(Boolean).join(': ')));break;
 case 'figure':add(assetPaths[b.id]?'!['+text(b.alt).replace(/[\[\]]/g,'')+']('+assetPaths[b.id]+')':'[이미지: '+text(b.alt)+']',b.caption);break;
 case 'diagram':{const src=text(b.source).replace(/^\n+|\s+$/g,'');if(b.kind==='svg')add(src,b.caption);else if(b.kind==='unsupported'&&/^</.test(src))add(src,b.caption);else add('```'+(b.kind==='unsupported'?text(b.what).replace(/ 다이어그램$/,''):b.kind),...src.split('\n'),'```',b.caption);}break;
 case 'bibliography': add('## '+(b.title||'참고문헌'),...M.sortBib(doc.bibliography||[]).map(x=>'- '+M.formatBib(x).map(y=>y.s).join('')+(x.status?' ['+x.status+']':'')));break;
 case 'abbreviations':add('## '+(b.title||'약어'),...(doc.abbreviations||[]).map(x=>'- '+Object.values(x).map(text).join(' · ')));break;
 case 'toc':case 'scripture-index':case 'endnotes':add('<!-- 자동 생성: '+b.type+'; document.json 및 layout.html 참조 -->');break;
 case 'pagebreak':add('<!-- 페이지 나눔 -->');break;
 case 'divider':add('---');break;
 default:add(b.title,b.text,b.reference);break;
 }}
 if(Object.keys(doc.footnotes||{}).length){out.push('');for(const [id,n] of Object.entries(doc.footnotes))add('[^'+id+']: '+text(n.text).replace(/\n/g,'\n    '))}
 return out.join('\n')+'\n';
}
function fontPaths(css){const paths=[...new Set([...css.matchAll(/url\(([^)]+)\)/g)].map(m=>m[1].trim().replace(/^['"]|['"]$/g,'')))];if(!paths.length||paths.some(p=>!/^editorial\/[a-z-]+\/[\w.-]+\.woff2$/.test(p)))throw Error('예상하지 못한 서체 경로');return paths}
function imageType(a){if(a.length>8&&a[0]===137&&a[1]===80&&a[2]===78&&a[3]===71)return 'png';if(a[0]===255&&a[1]===216&&a[2]===255)return 'jpg';if(dec.decode(a.slice(0,4))==='RIFF'&&dec.decode(a.slice(8,12))==='WEBP')return 'webp';if(/^GIF8[79]a$/.test(dec.decode(a.slice(0,6))))return 'gif';{const h=dec.decode(a.slice(0,512)).trim().toLowerCase();if(h.startsWith('<svg')||(h.startsWith('<?xml')&&h.includes('<svg')))return 'svg'}/* PA-BOOK-PACKAGE: diagrams and map label layers */throw Error('지원하지 않거나 손상된 이미지입니다. PNG/JPEG/WebP/GIF/SVG만 패키지에 포함할 수 있습니다.')}
function localPath(s){return /^(?:\.\/)?assets\/[a-zA-Z0-9_./-]+$/.test(s)&&!s.split('/').includes('..')}
async function fetchLocal(path){const url=new URL(path,root.location.href);if(url.origin!==root.location.origin)throw Error('외부 파일은 가져오지 않습니다.');const r=await root.fetch(url.href,{credentials:'same-origin',redirect:'error'});if(!r.ok)throw Error('파일 읽기 실패: '+path);return new Uint8Array(await r.arrayBuffer())}
function pdfOkay(a){return a.length>=8&&dec.decode(a.slice(0,5))==='%PDF-'}
async function build(doc,{previewPdf=null,outputStyle='original',read=fetchLocal,render=null,extraFiles=[],onProgress=()=>{}}={}){
 const d=M.clone(doc),errors=M.validate(d);if(errors.length)throw Error(errors.join(' / '));if(![d.page.width,d.page.height].every(x=>Number.isFinite(Number(x))&&Number(x)>=50&&Number(x)<=420))throw Error('지원하는 판형 범위를 확인해 주세요.');
 const original=d.originalSource&&typeof d.originalSource.text==='string'?d.originalSource:null;
 const files=[],seen=new Set();let total=0;const add=(name,data)=>{data=bytes(data);if(data.length>Z.DEFAULTS.maxEntry)throw Error('파일 하나가 60MB 한도를 초과했습니다: '+name);if(seen.has(name)||Z.safeName(name))throw Error('중복/잘못된 경로: '+name);total+=data.length;if(total>MAX)throw Error('출판 패키지 96MB 한도를 초과했습니다.');seen.add(name);files.push({name,data})};
 const copy=async(path,to=path)=>add(to,await read(path));
 onProgress('이미지 및 원고 보존 중…');const assetPaths=Object.create(null),srcPaths=Object.create(null),assetHashes=new Map();const portable=Object.create(null);
 for(const b of d.blocks.filter(b=>b.type==='figure'&&b.src)){
  const src=text(b.src);let a;
  if(/^data:image\/(?:png|jpeg|webp|gif);base64,/i.test(src)){const raw=src.split(',')[1];if(raw.length>MAX*1.4)throw Error('이미지가 너무 큽니다.');a=Uint8Array.from(atob(raw),c=>c.charCodeAt(0))}
  else if(/^pa-asset:[0-9a-f]{64}$/.test(src)&&root.NBBookAssets){a=await root.NBBookAssets.bytes(src.slice(9));if(!a)throw Error('기기 저장소에서 이미지를 찾지 못했습니다. 블록: '+b.id)}/* PA-BOOK-PACKAGE */
  else if(localPath(src))a=bytes(await read(src.replace(/^\.\//,'')));
  else throw Error('외부·임시·지원하지 않는 이미지가 있습니다. 원본 PNG/JPEG/WebP 파일을 다시 넣어 주세요. 블록: '+b.id);
  const ext=imageType(a),hash=await sha(a),name=assetHashes.get(hash)||'assets/'+hash.slice(0,24)+'.'+ext;
  if(!assetHashes.has(hash)){assetHashes.set(hash,name);add(name,a)}assetPaths[b.id]=name;srcPaths[src]=name;
  /* PA-BOOK-PACKAGE: device-store images are written as package files; the rendered page uses a blob: URL for them */
  if(/^pa-asset:/.test(src)){const u=root.NBBookAssets.urlSync(src);if(u)srcPaths[u]=name;(portable[b.id]=portable[b.id]||{}).src=name}
  if(b.overlay){const o=text(b.overlay);let ob=null;if(/^pa-asset:[0-9a-f]{64}$/.test(o)&&root.NBBookAssets)ob=await root.NBBookAssets.bytes(o.slice(9));if(!ob)throw Error('지도 지명 레이어를 찾지 못했습니다. 블록: '+b.id);if(imageType(ob)!=='svg')throw Error('지명 레이어가 SVG가 아닙니다. 블록: '+b.id);const oh=await sha(ob),on=assetHashes.get(oh)||'assets/'+oh.slice(0,24)+'.svg';if(!assetHashes.has(oh)){assetHashes.set(oh,on);add(on,ob)}(portable[b.id]=portable[b.id]||{}).overlay=on}
  if(b.legend){const o=text(b.legend);let ob=null;if(/^pa-asset:[0-9a-f]{64}$/.test(o)&&root.NBBookAssets)ob=await root.NBBookAssets.bytes(o.slice(9));if(!ob)throw Error('지도 범례를 찾지 못했습니다. 블록: '+b.id);if(imageType(ob)!=='svg')throw Error('범례가 SVG가 아닙니다. 블록: '+b.id);const lh=await sha(ob),ln=assetHashes.get(lh)||'assets/'+lh.slice(0,24)+'.svg';if(!assetHashes.has(lh)){assetHashes.set(lh,ln);add(ln,ob)}(portable[b.id]=portable[b.id]||{}).legend=ln}
 }
 /* PA-POD-PREFLIGHT: the user's own cover logos are drawn on the front cover page */
 for(const l of Object.values(d.pod?.logos||{})){const src=l&&text(l.src);if(!src||!/^data:image\/(?:png|jpeg|webp);base64,/.test(src)||srcPaths[src])continue;const a=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0)),hash=await sha(a),name=assetHashes.get(hash)||'assets/'+hash.slice(0,24)+'.'+imageType(a);if(!assetHashes.has(hash)){assetHashes.set(hash,name);add(name,a)}srcPaths[src]=name}
 {const ds=M.toStored(d);{const cp=ds.coverSpec&&ds.coverSpec.override&&ds.coverSpec.override.photo;if(/^pa-asset:[0-9a-f]{64}$/.test(cp||'')&&root.NBBookAssets){const cb=await root.NBBookAssets.bytes(cp.slice(9));if(!cb)throw Error('표지 사진을 찾지 못했습니다.');let bin='';for(let i=0;i<cb.length;i+=32768)bin+=String.fromCharCode(...cb.subarray(i,i+32768));ds.coverSpec={...ds.coverSpec,override:{...ds.coverSpec.override,photo:'data:image/'+(imageType(cb)==='jpg'?'jpeg':imageType(cb))+';base64,'+btoa(bin)}}}}/* own cover photo travels inside the document */add('document.json',json(Object.keys(portable).length?{...ds,blocks:ds.blocks.map(b=>portable[b.id]?{...b,...portable[b.id]}:b)}:ds))}/* pa-asset references become package paths */add('manuscript.md',markdown(d,assetPaths));
 const originalPath=original?(original.format==='text'?'manuscript.original.txt':'manuscript.original.md'):null;if(originalPath)add(originalPath,original.text);
 add('layout-settings.json',json({format:'paper-atelier-publishing-layout/1',documentId:d.id,style:d.style,template:d.template||null,page:d.page,numbering:d.numbering,toc:d.toc,output:d.output,previewOutputStyle:outputStyle,assetPaths}));
 onProgress('서체와 라이선스 동봉 중…');const fc=dec.decode(await read('fonts/editorial-fonts.css'));add('fonts/editorial-fonts.css',fc);
 const paths=fontPaths(fc);const licenses=[...new Set(paths.map(p=>p.split('/').slice(0,2).join('/')+'/LICENSE'))];const all=[...paths,...licenses];for(let i=0;i<all.length;i+=16){await Promise.all(all.slice(i,i+16).map(p=>copy('fonts/'+p)));onProgress('서체 '+Math.min(i+16,all.length)+' / '+all.length)}
 const css=dec.decode(await read('editorial.css'));if(/url\s*\(|@import/i.test(css))throw Error('외부 CSS 참조 확인 필요');
 add('typography.css',css+'\n@page{size:'+Number(d.page.width)+'mm '+Number(d.page.height)+'mm;margin:0}\nbody{margin:0;background:#eee}main{display:grid;justify-content:center;gap:12px;padding:12px}.ed-page{box-shadow:0 1px 8px #0002} @media print{body{background:white}main{display:block;padding:0}.ed-page{break-after:page;page-break-after:always;box-shadow:none;print-color-adjust:exact;-webkit-print-color-adjust:exact}.ed-page:last-child{break-after:auto;page-break-after:auto}}\n');
 onProgress('페이지 조판 및 검사 중…');
 const renderer=render||((doc,opts)=>root.NBEdRender.render(doc,null,opts));
 const r=await renderer(d,{outputStyle,measureHost:root.document?.body});
 let html='',checks=r.checks||[],types=null;
 if(r.pages?.length){
  if(root.document&&!render){const h=root.document.createElement('div');Object.assign(h.style,{position:'fixed',left:'-30000px',top:'0',visibility:'hidden'});root.document.body.append(h);try{h.append(...r.pages);checks=root.NBEdRender.checkPages(r.pages);types=root.NBEdRender.typeCheck(r.pages,d)}finally{h.remove()}}
  html=r.pages.map(p=>{const n=p.cloneNode(true);for(const img of n.querySelectorAll('img')){const s=img.getAttribute('src');if(!Object.hasOwn(srcPaths,s))throw Error('페이지에 미등록 이미지가 있습니다.');img.setAttribute('src',srcPaths[s])}return n.outerHTML}).join('\n');
 }else throw Error('조판한 페이지가 없습니다.');
 add('layout.html','<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data:; font-src \'self\'; base-uri \'none\'; form-action \'none\'"><title>'+esc(M.titleText?M.titleText(d.title):d.title)+'</title><link rel="stylesheet" href="fonts/editorial-fonts.css"><link rel="stylesheet" href="typography.css"></head><body><main>'+html+'</main></body></html>');
 /* diagrams: the source as written, next to its state; the drawing itself is in layout.html under the same block id */
 {const list=d.blocks.filter(b=>b.type==='diagram');if(list.length){const ext={mermaid:'mmd',svg:'svg'},idx=[];list.forEach((b,i)=>{const file='diagrams/'+String(i+1).padStart(2,'0')+'.'+(ext[b.kind]||'txt');add(file,text(b.source));const h=M.semanticOf(b);idx.push({blockId:b.id,kind:b.kind,source:file,layoutElement:'blk-'+b.id,meaning:h?'HOLD':b.semantic?.state==='CONFIRMED'?'CONFIRMED':'not-reviewed',...(h&&h.note?{note:h.note}:{})})});add('diagrams/index.json',json(idx))}}
 for(const p of ['editorial-model.js','editorial-diagram.js','editorial-layout.js','editorial-render.js'])await copy(p,'engine/'+p);
 if(previewPdf){const a=bytes(previewPdf);if(!pdfOkay(a))throw Error('PDF 파일 형식이 아닙니다.');add('preview.pdf',a)}
 for(const x of extraFiles)add(x.name,x.data);/* PA-POD-PREFLIGHT: verified preflight files (pod/…) */
 add('README.md','# 출판 편집 인계 패키지\n\n- document.json: 현재 전문 조판 구조의 정본(원문·각주·참고문헌·이미지 데이터 포함).\n- manuscript.md: 현재 내용의 편집용 Markdown 표현. 자동 생성 블록·모든 구조 정보는 JSON을 기준으로 하십시오.\n- '+(originalPath||'원본 입력 미확보: 기존 문서에서 원본을 추정하지 않음')+'\n- layout.html: 출력 당시 실제 페이지 HTML. CSS 수정 후 페이지 넘침 검수 필요. 로컬 HTTP 서버에서 열면 동봉 서체를 안정적으로 로드할 수 있습니다.\n- engine/: 기존 조판 코드, 재조판 개발 참고용(실행 앱 아님).\n- PDF: '+(previewPdf?'사용자가 첨부한 파일. 현재 조판과 일치 여부는 확인되지 않음.':'브라우저의 인쇄 / PDF 저장에서 직접 저장하십시오. 자동 PDF 생성은 지원하지 않음.')+'\n- 서체: 각 fonts/editorial 하위 LICENSE 포함. 서체 단독 판매 금지. 이미지 이용 권리는 별도 확인.\n- 검증: SHA-256은 manifest.json의 files 목록으로 확인. 전문 출판, 실물 인쇄, 권리 검증은 별도 수행.\n');
 const entries=[];for(const f of files)entries.push({path:f.name,bytes:f.data.length,sha256:await sha(f.data)});entries.sort((a,b)=>a.path.localeCompare(b.path));
 const manifest={format:'paper-atelier-publication-package/1',createdAt:new Date().toISOString(),documentId:d.id,documentVersion:d.version,originalSource:originalPath?{status:'captured-text',path:originalPath,format:original.format}: {status:'unavailable'},previewPdf:previewPdf?'user-attached-unverified':'not-included',pageCount:r.pageCount||r.pages.length,outputStyle,warnings:r.warnings||[],layoutChecks:checks,...(types?{typeCheck:types}:{}),rights:'font licenses included; image rights not verified',files:entries};
 add('manifest.json',json(manifest));
 if(extraFiles.length){const sums=[];for(const f of files)sums.push(await sha(f.data)+'  '+f.name);add('SHA256SUMS',sums.sort((a,b)=>a.slice(66).localeCompare(b.slice(66))).join('\n')+'\n')}
onProgress('ZIP 생성 중…');return {zip:Z.write(files),manifest,filename:F.file(M.titleText(d.title),'출판패키지','zip',extraFiles.length?'검수완료':''),files};
}
function panel(doc,{outputStyle='original'}={}){
 const D=root.document,box=D.createElement('details');box.className='qp-more';const summary=D.createElement('summary');summary.textContent='전문 출판용 내보내기 (ZIP)';box.append(summary);
 const note=D.createElement('p');note.className='hint';note.textContent='원고·편집 JSON·실제 조판 HTML·CSS·이미지·서체를 함께 저장합니다. PDF는 인쇄 / PDF 저장 후 선택적으로 첨부할 수 있습니다.';box.append(note);
 const label=D.createElement('label');label.textContent='미리보기 PDF 첨부 (선택) ';const pdf=D.createElement('input');pdf.type='file';pdf.accept='.pdf,application/pdf';label.append(pdf);box.append(label);
 const run=D.createElement('button');run.type='button';run.className='primary';run.textContent='출판 패키지 ZIP 저장';box.append(run);const status=D.createElement('p');status.setAttribute('role','status');box.append(status);
 run.onclick=async()=>{run.disabled=true;try{if(pdf.files[0]?.size>MAX)throw Error('PDF 96MB 한도 초과');const previewPdf=pdf.files[0]?new Uint8Array(await pdf.files[0].arrayBuffer()):null;const result=await build(doc,{previewPdf,outputStyle:typeof outputStyle==='function'?outputStyle():outputStyle,onProgress:s=>status.textContent=s});const url=URL.createObjectURL(new Blob([result.zip],{type:'application/zip'}));const a=D.createElement('a');a.href=url;a.download=result.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='ZIP 생성 완료 · '+result.manifest.pageCount+'쪽 · 확인 사항 '+(result.manifest.warnings.length+result.manifest.layoutChecks.length)+'건'+(previewPdf?' · PDF 첨부(일치 미검증)':' · PDF 미포함')}catch(e){status.textContent='내보내기 실패: '+e.message}finally{run.disabled=false}};
 return box;
}
const api={sha,markdown,fontPaths,imageType,localPath,pdfOkay,build,panel};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBPublishing=api;
})(typeof globalThis!=='undefined'?globalThis:this);
