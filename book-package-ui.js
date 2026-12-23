/* PA-BOOK-PACKAGE-AUTO-TYPESETTING-01: '원고로 책 만들기' — package import (folder, ZIP, several manuscripts).
   Flow: choose → automatic analysis → missing/mismatch list → trim & signature → typeset → preview → PDF (existing output).
   Nothing is imported silently: the check list is shown first; errors stay visible in the draft and block "출판 준비 완료". */
(function(root){
'use strict';
const D=root.document;const P=()=>root.NBBookPackage,S=()=>root.NBSignatures,A=()=>root.NBBookAssets;
const el=(t,c,x)=>{const n=D.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const button=(t,f,cls='ghost')=>{const b=el('button','btn '+cls,t);b.type='button';b.onclick=f;return b};
const toast=t=>{const n=D.getElementById('toast');if(n){n.textContent=t;n.classList.add('show');setTimeout(()=>n.classList.remove('show'),3200)}};
const LABEL={FILE_MISSING:'파일 없음',SHA_MISMATCH:'SHA-256 불일치',SIZE_MISMATCH:'크기 불일치',PATH_OUTSIDE_PACKAGE:'안전하지 않은 경로',DUP_ID:'중복 ID',MARKER_UNRESOLVED:'연결되지 않은 그림·표',
 RIGHTS_MISSING:'권리 기록 없음',RIGHTS_MISMATCH:'권리 기록 불일치',RIGHTS_VERIFY:'권리 확인 전',APPROVAL_NOT_APPROVED:'승인 전',SPEC_VERSION_UNSUPPORTED:'규격 버전 불일치',FOOTNOTE_REF_MISSING:'각주 내용 없음',
 FOOTNOTE_DEF_UNUSED:'쓰이지 않은 각주',ASSET_UNUSED:'쓰이지 않은 자산',CAPTION_MISSING:'캡션 없음',CREDIT_MISSING:'출처 줄 없음',CREDIT_AUTHOR_NOT_IN_CREDITS:'사진 저작자가 출처 목록에 없음',FILE_UNLISTED:'목록에 없는 파일',ASSET_VERIFY:'연결 확인 필요(VERIFY)',CHAPTER_ORDER_GAP:'장 순서',
 COMPONENT_MISSING:'구성 요소 원고 없음',NO_MANUSCRIPT:'원고 없음',MANIFEST_INVALID:'manifest 오류',ASSET_TYPE:'이미지 형식',MARKER_UNKNOWN:'알 수 없는 표지',ASSET_UNLISTED:'목록에 없는 이미지',TABLE_INVALID:'표 오류'};
let last=null;
function section(host){if(!P())return;const box=el('section','qp-package');box.append(el('h3','ux-step','원고 패키지 가져오기'),el('p','muted','장별 원고 폴더, ZIP, 여러 원고 파일을 한 번에 가져와 책 전체를 조판합니다. 이미지·캡션·출처는 manifest.json 또는 원고의 이미지 참조로 연결하며, 연결되지 않은 자산은 추정하지 않고 표시합니다.'));
 const pick=(attrs)=>{const i=el('input');i.type='file';i.hidden=true;Object.assign(i,attrs);if(attrs.dir){i.setAttribute('webkitdirectory','');i.setAttribute('directory','')}i.onchange=async()=>{const fs=[...i.files];i.value='';if(fs.length)await load(fs,report)};box.append(i);return i};
 const fDir=pick({dir:true,multiple:true}),fZip=pick({accept:'.zip,application/zip'}),fMany=pick({multiple:true,accept:'.md,.markdown,.txt,.json,.png,.jpg,.jpeg,.webp,.svg,.csv'});
 const row=el('div','qp-tools');row.append(button('폴더 선택',()=>fDir.click()),button('ZIP 파일',()=>fZip.click()),button('장별 원고 여러 개',()=>fMany.click()));box.append(row);
 const report=el('div','qp-package-report');box.append(report);host.append(box)}
async function load(fs,host){host.textContent='분석 중…';try{const isZip=fs.length===1&&/\.zip$/i.test(fs[0].name);const src=isZip?await P().fromZip(new Uint8Array(await fs[0].arrayBuffer())):await P().fromFileList(fs);
  const t0=performance.now();const plan=await P().inspect(src);last={plan,ms:Math.round(performance.now()-t0)};show(host)}catch(e){host.textContent='';host.append(el('p','qp-error','가져오지 못했습니다: '+(e&&e.message||e)))}}
function list(items,cls){const ul=el('ul',cls);const byCode={};for(const x of items)(byCode[x.code]=byCode[x.code]||[]).push(x);for(const [c,xs] of Object.entries(byCode)){const li=el('li');li.append(el('b',null,(LABEL[c]||c)+' '+xs.length+'건'),el('span','muted',' ('+c+')'));const sub=el('ul');for(const x of xs.slice(0,8))sub.append(el('li',null,x.text));if(xs.length>8)sub.append(el('li','muted','… 외 '+(xs.length-8)+'건'));li.append(sub);ul.append(li)}return ul}
function show(host){const {plan}=last;const s=P().summary(plan);host.textContent='';
 const head=el('div','qp-package-sum');head.append(el('p',null,(plan.kind==='publication-package'?'Paper Atelier 출판 패키지':plan.manifest.synthesized?'manifest 없는 원고 묶음 (파일 이름 순서)':'출판 패키지 '+plan.manifest.format+' · 규격 '+plan.manifest.specVersion)+' — 장 '+s.chapters+' · 자산 '+s.assets+' · 오류 '+s.errors+' · 확인 '+s.warnings));host.append(head);
 if(plan.chapters.length){const ol=el('ol','qp-package-ch');for(const c of [...plan.chapters].sort((a,b)=>(a.order??0)-(b.order??0)).slice(0,60))ol.append(el('li',null,(c.title?c.title+' — ':'')+c.manuscript));host.append(ol)}
 if(plan.errors.length){host.append(el('h4','qp-error','오류 (초벌 조판은 가능, 출판 준비 완료는 차단)'),list(plan.errors,'qp-errlist'))}
 if(plan.warnings.length){host.append(el('h4',null,'확인할 항목'),list(plan.warnings,'qp-warnlist'))}
 const opt=el('div','qp-tools');const sel=el('select');sel.setAttribute('aria-label','시그니처');const want=(plan.manifest.book&&plan.manifest.book.signature)||'classic-editorial@1.0.0';
 for(const d of S().list()){const o=el('option',null,d.name+' '+d.version);o.value=d.id+'@'+d.version;if(o.value===want||(!want.includes('@')&&d.id===want))o.selected=true;sel.append(o)}
 const lab=el('label','studio-field','시그니처 (디자인)');lab.append(sel);opt.append(lab);
 opt.append(button('자동 조판하고 미리보기',()=>build(sel.value),'primary'));host.append(opt)}
async function build(sigKey){const {plan}=last;const [id,ver]=sigKey.split('@');try{const t0=performance.now();const r=await P().toDoc(plan,{signature:sigKey});if(!r.doc)throw Error('문서를 만들지 못했습니다.');
  let doc=S().apply(r.doc,id,ver);const bt=plan.manifest.book&&plan.manifest.book.trim;if(bt&&bt.widthMm)doc.page={...doc.page,width:bt.widthMm,height:bt.heightMm};
  if(r.assets.length){if(!A())throw Error('이미지 저장소를 쓸 수 없습니다.');await A().putAll(r.assets,{docId:doc.id})}
  doc.package={...(doc.package||{}),importMs:Math.round(performance.now()-t0),publishReady:r.publishReady};root.__paLastPackage={errors:r.errors,warnings:r.warnings,publishReady:r.publishReady,assets:r.assets.length,ms:doc.package.importMs};
  if(typeof root.closeStudio==='function')root.closeStudio();root.NBEdUI.openImported(doc,'preview');
  toast(r.publishReady?'자동 조판을 마쳤습니다. 출판 준비 완료 조건을 충족합니다.':'초벌 조판입니다. 오류 '+r.errors.length+'건 · 확인 '+r.warnings.filter(w=>w.block).length+'건이 남아 출판 준비 완료로 판정하지 않습니다.')}
 catch(e){toast('조판하지 못했습니다: '+(e&&e.message||e))}}
root.NBBookPackageUI={section,load:async(fs)=>{const h=el('div');await load(fs,h);return last},build,get last(){return last}};
})(window);
