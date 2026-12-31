/* NB-QUICK-PRINT-01 (Track A): quick creation and simple printing screens.
   Flow: ① 내용 → ② 판형 → ③ 디자인(+글·여백 설정) → ④ 미리보기·확인 → ⑤ 인쇄·PDF·PNG.
   Entry points: home purpose card 「빠르게 인쇄하기」 and the 출력 menu item 「빠른 인쇄 (범위·수량·흑백)」. No top-bar button.
   Output reuses the existing paths: createPaper (screen and direct print) and NBCommercial.paint + NBProduction.PdfWriter (PDF/PNG).
   The result is an ordinary binder kept in 내 서재; the data model is unchanged. Professional typesetting is not offered here
   until a Track B engine registers through NBQuickPrint.registerEngine (contract in docs/QUICK_PRINT.md). */
(function(){
'use strict';
if(typeof NBQuickPrint==='undefined'||typeof createPaper!=='function')return;
const Q=NBQuickPrint,$id=id=>document.getElementById(id);
const defaultsQ=()=>({text:'',title:'',format:'auto',mdFile:false,sizeId:'A5',customW:148,customH:210,orientation:'portrait',design:{kind:'base',id:'white'},paper:'',blankPages:1,family:'sans',fontPt:10.5,leading:'normal',tracking:'normal',margin:'normal',gutter:'0',numbering:true,header:'',footer:'',mono:false,copies:1,mode:'all',range:'',current:0});
let S=defaultsQ(),structured=null,built=null,fromCurrent=false,unified=false,step=1,lastChecks=null;
function withState(b,fn){const before=state;state=b;try{return fn()}finally{state=before}}
const legacyOn=()=>!!(window.NBDesignSystem&&NBDesignSystem.legacyVisible(studio));

/* ---------- design sources ---------- */
function officialPages(){return defs.map(d=>({kind:'page',id:d.id,name:d.name,blocks:d.make()}))}
function officialLayouts(){if(typeof NBLetterCard==='undefined')return [];const DS=window.NBDesignSystem;return NBLetterCard.layouts.map(l=>{const pg=l.pages(()=>'p');return {kind:'layout',id:l.id,name:l.name,blocks:DS&&!legacyOn()?DS.stripLegacy(pg[0].blocks,()=>'p'):pg[0].blocks}})}
function myTemplates(){return typeof NBMyTemplates!=='undefined'?NBMyTemplates.sorted(studio.templates||[]):[]}
/* collections: approved paper designs only — built-in (approved by manifest) or official JDAL with VERIFIED rights. Personal images are not offered as collections. */
function paperCollections(){if(typeof NBAssetStore==='undefined')return [];return NBAssetStore.list({category:'paper'}).filter(a=>a.status==='approved'&&(String(a.id).startsWith('lib-')||String(a.id).startsWith('jda-')&&a.jdal&&a.jdal.rights==='VERIFIED'))}
function designLabel(d){if(d.kind==='base')return (Q.BASE_DESIGNS.find(x=>x.id===d.id)||{}).label;if(d.kind==='page')return (defs.find(x=>x.id===d.id)||{}).name+' (공식)';if(d.kind==='layout')return ((typeof NBLetterCard!=='undefined'&&NBLetterCard.layouts.find(x=>x.id===d.id))||{}).name+' (공식)';if(d.kind==='mine')return ((studio.templates||[]).find(x=>x.id===d.id)||{}).name+' (내 템플릿)';return ''}
const keepsTemplate=d=>d.kind==='layout'||d.kind==='mine';

/* ---------- measurement with the real page renderer ---------- */
async function fontsFor(family){try{const stack=NBMood.fonts[family]||NBMood.fonts.sans;await document.fonts.load('16px '+stack,'가나다abc');await document.fonts.ready}catch{}}
function measurer(b,design){
 const host=el('div');Object.assign(host.style,{position:'fixed',left:'-30000px',top:0,visibility:'hidden'});document.body.append(host);const cache={};
 const slackPx=Q.typography(S).lineHeight*96/25.4;
 function make(i){const p=Q.textPage('가',{index:i,title:S.title.trim(),design,settings:S,uid,date:fmtDate()});const paper=withState(b,()=>createPaper(p,i,false));host.append(paper);const e=paper.querySelector('.block'),body=e.querySelector('.block-text');body.style.flex='none';/* measure content height only (fit-note-lines stretches the body) */const cs=getComputedStyle(e);return {e,body,padB:parseFloat(cs.paddingBottom)||0}}
 const key=i=>i===0&&S.title.trim()?'first':b.mirror&&i%2?'odd':'even';
 const fits=(i,str)=>{const k=key(i);const m=cache[k]||(cache[k]=make(k==='first'?0:k==='odd'?1:2));m.body.textContent=str;return m.body.scrollHeight<=m.e.clientHeight-m.padB-m.body.offsetTop-slackPx};
 return {fits,dispose:()=>host.remove()};
}

/* ---------- build the printable binder from the choices ---------- */
async function build(){
 const inp=Q.checkInput(S.text);if(!inp.ok)return {error:inp.message};const text=inp.text,has=!!text.trim(),d=S.design;
 const b=defaults();b.custom=clone(state.custom||[]);b.projectId=uid();
 const title=S.title.trim(),name=title||(has?text.trim().split('\n')[0].slice(0,40):'')||'빠른 인쇄';
 const n=Math.max(1,Math.min(Q.LIMITS.blankPages,Math.round(Number(S.blankPages)||1)));
 let pages=[],src=b;
 if(d.kind==='base'){const design=Q.BASE_DESIGNS.find(x=>x.id===d.id)||Q.BASE_DESIGNS[0];Q.applySettings(b,S);
  if(has){await fontsFor(S.family);const m=measurer(b,design);let r;try{r=Q.paginate(text,m.fits)}finally{m.dispose()}
   if(r.error)return {error:r.error};
   if(r.overLimit)return {error:'원고가 빠른 인쇄 기본 배치 범위(최대 '+Q.LIMITS.pages+'쪽)를 넘습니다. 지금 설정으로 '+Q.LIMITS.pages+'쪽까지 원고의 '+Math.round(r.consumed/r.total*100)+'%만 들어갑니다. 원고를 자르지 않았습니다 — 원고를 나누어 만들거나 글자 크기·여백을 줄여 주세요. 긴 원고의 전문 조판은 전문 조판 엔진이 연결된 뒤 지원됩니다.',overLimit:true};
   pages=r.parts.map((part,i)=>Q.textPage(part,{index:i,title,design,settings:S,uid,date:fmtDate()}))}
  else for(let i=0;i<n;i++){const p=makePage(design.empty);p.title=i===0?title:'';if(!p.title)p.titleLine=false;pages.push(p)}}
 else if(d.kind==='page'){if(!defs.some(x=>x.id===d.id))return {error:'템플릿을 찾을 수 없습니다.'};Q.applySettings(b,S);for(let i=0;i<(has?1:n);i++)pages.push(makePage(d.id))}
 else if(d.kind==='layout'){const base=defaults();base.pages=[makePage('blank')];base.active=base.pages[0].id;let next;try{next=NBLetterCard.apply(base,d.id,uid,fmtDate,{legacy:legacyOn()})}catch(e){return {error:e.message}}src=next;pages=next.pages.slice(1);for(const k of ['size','width','height','orientation','mt','mb','ml','mr','gutter','mirror'])b[k]=next[k];Q.applySettings(b,{...S,keepTemplate:true})}
 else if(d.kind==='mine'){const t=(studio.templates||[]).find(x=>x.id===d.id);if(!t)return {error:'개인 템플릿을 찾을 수 없습니다.'};const tb=NBMyTemplates.instantiate(t,{uid});Object.assign(b,tb,{custom:b.custom,projectId:b.projectId});pages=b.pages;Q.applySettings(b,{...S,keepTemplate:true})}
 if(has&&d.kind!=='base'){const q=Q.mainTextBlock(pages[0]);if(!q)return {error:'이 템플릿에는 글을 넣을 영역이 없습니다. 기본 흰 종이나 줄 노트를 골라 주세요.'};q.text=text;Q.styleTextBlock(q,S,{id:'template',fit:['lines','check'].includes(q.type)})}
 if(S.paper){const a=paperCollections().find(x=>x.id===S.paper);if(a)for(const p of pages)p.paperAsset={id:a.id,opacity:.35,fit:'cover'}}
 b.pages=pages;b.active=pages[0].id;b.name=name;
 if(!valid(b))return {error:'만든 문서가 형식 검사를 통과하지 못했습니다. 설정을 바꿔 다시 시도해 주세요.'};
 return {binder:b,source:src};
}

/* ---------- checks before printing ---------- */
async function checks(b,{canvasLimit=40}={}){
 const issues=[],host=el('div');Object.assign(host.style,{position:'fixed',left:'-30000px',top:0,visibility:'hidden'});document.body.append(host);
 try{withState(b,()=>{for(let i=0;i<b.pages.length;i++){const p=b.pages[i],paper=createPaper(p,i,false);host.append(paper);for(const node of paper.querySelectorAll('.block')){const q=p.blocks.find(x=>x.id===node.dataset.id);if(!q)continue;if(node.scrollHeight>node.clientHeight+2&&node.textContent.trim()&&q.type!=='check')issues.push({page:i+1,level:'error',code:'CLIP',detail:'내용이 영역 밖으로 넘쳐 잘립니다'});if(q.type==='image'&&!q.image)issues.push({page:i+1,level:'warning',code:'IMAGE',detail:'이미지가 비어 있습니다'});if(q.type==='asset'&&typeof NBAssetStore!=='undefined'&&!NBAssetStore.get(q.asset?.id))issues.push({page:i+1,level:'error',code:'ASSET',detail:'디자인 자산을 찾을 수 없습니다'});if(q.x<0||q.y<0||q.x+q.w>100.01||q.y+q.h>100.01)issues.push({page:i+1,level:'warning',code:'BOUNDS',detail:'영역이 여백 밖으로 나갑니다'})}paper.remove()}})}finally{host.remove()}
 let painted=0;if(window.NBCommercial){for(let i=0;i<Math.min(b.pages.length,canvasLimit);i++){try{const r=await NBCommercial.paint(b,i,{dpi:300},true);r.canvas.width=1;painted++;for(const w of r.warnings)if(!issues.some(x=>x.page===i+1&&x.code==='CLIP')&&(w.level==='error'||w.code==='TEXT_OVERFLOW'))issues.push({page:i+1,level:w.level==='error'?'error':'warning',code:w.code||'PDF',detail:'PDF 출력: '+w.detail})}catch(e){issues.push({page:i+1,level:'error',code:'PDF',detail:'PDF 렌더링 실패: '+e.message})}}}
 return {issues,painted,total:b.pages.length};
}

/* ---------- output (existing renderers; range, copies and black-and-white added on top) ---------- */
let monoPrinting=false;
const endMono=()=>{if(monoPrinting){document.body.classList.remove('qp-mono');monoPrinting=false}};window.addEventListener('afterprint',()=>{const F=window.NBPrintFidelity;F&&F.release?F.release(endMono):endMono()});
async function directPrintPlan(b,plan,mono){
 if(typeof window.print!=='function'){toast('이 브라우저는 바로 인쇄를 지원하지 않습니다. PDF 저장을 이용해 주세요.');return false}
 window.NBPrintFidelity?.flush?.();const [w,h]=withState(b,()=>dimensions());const papers=withState(b,()=>plan.order.map((idx,k)=>{const p=createPaper(b.pages[idx],idx,false);if(k>=plan.pages.length)p.id+='-copy'+k;return p}));
 $id('printStyle').textContent='@page{size:'+w+'mm '+h+'mm;margin:0}';$id('printArea').replaceChildren(...papers);document.body.classList.toggle('qp-mono',!!mono);monoPrinting=!!mono;
 if(window.NBPrintFidelity){window.__paLastPrintReport=await window.NBPrintFidelity.ready($id('printArea'))}else{const imgs=[...$id('printArea').querySelectorAll('img')].map(i=>typeof i.decode==='function'?i.decode().catch(()=>null):null);await Promise.race([Promise.all([document.fonts?.ready,...imgs]),new Promise(r=>setTimeout(r,2500))])}
 window.print();return true}
function grayCanvas(c){const g=document.createElement('canvas');g.width=c.width;g.height=c.height;const x=g.getContext('2d');if('filter' in x){x.filter='grayscale(1)';x.drawImage(c,0,0);x.filter='none'}else x.drawImage(c,0,0);
 /* verify / fallback: make every pixel neutral */const d=x.getImageData(0,0,g.width,g.height),a=d.data;let fix=false;for(let i=0;i<a.length;i+=4){if(a[i]!==a[i+1]||a[i+1]!==a[i+2]){fix=true;break}}if(fix){for(let i=0;i<a.length;i+=4){const v=Math.round(.299*a[i]+.587*a[i+1]+.114*a[i+2]);a[i]=a[i+1]=a[i+2]=v}x.putImageData(d,0,0)}return g}
const toBlobP=(c,type,q)=>new Promise((res,rej)=>c.toBlob(x=>x?res(x):rej(Error('이미지 인코딩 실패')),type,q));
async function pdfPlan(b,plan,mono,progress){
 const C=NBProduction,o={dpi:300,bleed:0,crop:false},structural=C.inspect(b,o);if(structural.some(x=>x.level==='error'))throw Error(structural.filter(x=>x.level==='error').slice(0,3).map(x=>x.detail).join(' / '));
 if(document.fonts?.ready)await document.fonts.ready;const writer=new C.PdfWriter(plan.order.length),cache=new Map(),identity=plan.order.length===b.pages.length&&plan.order.every((v,i)=>v===i);let total=0;
 for(let k=0;k<plan.order.length;k++){const idx=plan.order[k];progress?.(k+1,plan.order.length);
  if(!cache.has(idx)){const r=await NBCommercial.paint(b,idx,o);const err=r.warnings.filter(w=>w.level==='error');if(err.length){r.canvas.width=1;throw Error((idx+1)+'쪽: '+err.slice(0,2).map(w=>w.detail).join(' / '))}const cv=mono?grayCanvas(r.canvas):r.canvas;const jpeg=new Uint8Array(await (await toBlobP(cv,'image/jpeg',.97)).arrayBuffer());r.canvas.width=1;cv.width=1;total+=jpeg.length;if(total>160*1024*1024)throw Error('PDF 용량 160MB를 초과합니다. 범위를 나누어 저장해 주세요.');cache.set(idx,{spec:r.spec,jpeg,links:r.links})}
  const c=cache.get(idx);writer.addPage(k,c.spec,c.jpeg,identity?c.links:[]);await new Promise(r=>setTimeout(r,0))}
 return writer.finish()}
async function pngPlan(b,plan,mono){const C=NBProduction,files=[];for(const idx of plan.pages){const r=await NBCommercial.paint(b,idx,{dpi:300});const cv=mono?grayCanvas(r.canvas):r.canvas;files.push([fname(b)+'_'+(idx+1)+'쪽.png',new Uint8Array(await (await toBlobP(cv,'image/png')).arrayBuffer())]);r.canvas.width=1;cv.width=1}
 if(files.length===1)downloadData(NBFileName.file(b.name,'이미지','png',(plan.pages[0]+1)+'쪽'),files[0][1],'image/png');else downloadData(NBFileName.file(b.name,'이미지','zip'),C.zip(files),'application/zip');return files.length}
const fname=b=>String(b.name||'NoteBinder').replace(/[\\/:*?"<>|]/g,'_').slice(0,60);

/* ---------- screens ---------- */
const STEPS=['내용','판형','디자인','미리보기·출력'];
function frame(title,desc){const body=openStudio(unified?'원고로 책 만들기':'빠르게 인쇄하기',desc);body.classList.add('qp');document.getElementById('studioDialog').draft=()=>!fromCurrent&&!!S.text.trim()&&S.text!==S.keptText;const nav=el('ol','qp-steps');if(unified){const labels=step===3?['원고 설정','노트 디자인','미리보기·출력']:['원고 설정','미리보기·출력'];labels.forEach((l,i)=>{const active=step===1?i===0:i===1;const a=el('li',active?'now':i===0?'done':'',l);if(i===0&&step!==1){a.tabIndex=0;a.setAttribute('role','button');a.onclick=()=>go(1);a.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go(1)}}}nav.append(a)});body.append(nav,el('h3','qp-title',title));return body}STEPS.forEach((s,i)=>{const li=el('li',i+1===step?'now':i+1<step?'done':'',(i+1)+'. '+s);if(i+1<step&&!fromCurrent){li.tabIndex=0;li.setAttribute('role','button');li.onclick=()=>go(i+1)}nav.append(li)});body.append(nav,el('h3','qp-title',title));return body}
function footer(body,{back,next,nextLabel='다음'}){const f=el('div','qp-foot');if(back)f.append(btn('이전',back,'qp-back'));if(next){const n=btn(nextLabel,next,'primary qp-next');n.id='qpNext';f.append(n)}body.append(f)}
function chip(label,on,fn,cls=''){const b=btn(label,fn,'qp-chip'+(on?' on':'')+(cls?' '+cls:''));b.setAttribute('aria-pressed',String(!!on));return b}
function go(n){if(unified&&n<=2){step=1;return stepUnifiedForm()}step=n;return [stepContent,stepSize,stepDesign,stepPreview][n-1]()}

const structuredMode=()=>!!(window.NBEdModel&&window.NBEdRender&&window.NBEdUI&&S.text.trim()&&(unified?S.style!=='plain':(S.format==='markdown'||S.format==='auto'&&(S.mdFile||NBEdModel.hasMarkdown(S.text)))));
/* PA-UNIFIED-MANUSCRIPT-STUDIO-01 — one source form, existing output engines. */
function applyChosenDesigns(doc){const TT=window.NBEdTemplates;
 if(S.bodyTemplate&&TT&&TT.TEMPLATES[S.bodyTemplate]){const p0=doc.page;TT.applyDesign(NBEdModel,doc,S.bodyTemplate);doc.page=p0}
 const c=chosenCover();if(c)doc.coverSpec=c;else delete doc.coverSpec;
 if(S.pubSig){const G=window.PAPubSignature,o={skip:S.cover?[]:['cover']};S.pubNotes=G.plan(doc,S.pubSig.set,o).conflicts;G.apply(doc,S.pubSig,o)}return doc}
const chosenCover=()=>S.cover&&S.coverDesign&&window.NBBookCover?{design:S.coverDesign,spineMm:0,platform:S.podPlatform||'kyobo',bleed:3,override:{},front:true}:null;
function stepUnifiedForm(){
 const body=frame('원고를 넣고 책 모양 고르기','원고를 넣고 조판 방식을 고르면 바로 미리볼 수 있습니다.');
 if(window.NBEdTemplates?.SAMPLES&&window.NBEdUI?.openSampleFlow){const sb=el('details','qp-start-option');sb.append(el('summary',null,'견본 도서로 시작하기'),el('p','muted','완성된 구성을 고른 뒤 도서 정보와 원고를 바꿉니다.'));const row=el('div','qp-sample-row');for(const [id,s] of Object.entries(NBEdTemplates.SAMPLES))if(NBEdTemplates.TEMPLATES[s.template]?.review!=='PENDING')row.append(btn(s.info.title+' · '+(NBEdTemplates.TEMPLATES[s.template]?.name||''),()=>{closeStudio();NBEdUI.openSampleFlow(id)}));sb.append(row);body.append(sb)}
 body.append(el('h4','qp-section-title','1. 원고 준비'));
 const [tl,ti]=field('원고 제목 (선택)',S.title);ti.id='unifiedTitle';ti.oninput=()=>S.title=ti.value;
 const al=el('label','studio-field','원고');const ta=el('textarea');ta.id='uxManuscript';ta.rows=10;ta.value=S.text;ta.placeholder='원고를 붙여넣거나 Markdown 파일을 가져오세요.';al.append(ta);
 const count=el('p','muted qp-count');const update=()=>{S.text=ta.value;count.textContent=S.text.trim()?S.text.length.toLocaleString('ko-KR')+'자':'원고를 입력하세요.'};ta.oninput=update;update();
 const tools=el('div','qp-tools');const fi=el('input');fi.type='file';fi.accept='.txt,.md,.markdown,text/plain,text/markdown';fi.hidden=true;fi.id='unifiedFile';
 fi.onchange=async()=>{const f=fi.files[0];fi.value='';if(!f)return;const error=Q.checkFile(f);if(error)return toast(error);try{ta.value=await f.text();update();if(!S.title.trim()&&!/\.(md|markdown)$/i.test(f.name)){S.title=f.name.replace(/\.[^.]+$/,'').slice(0,80);ti.value=S.title}}catch(e){toast('파일을 읽지 못했습니다.')}};
 tools.append(btn('원고 파일 불러오기',()=>fi.click()),fi,btn('클립보드 붙여넣기',async()=>{try{const t=await navigator.clipboard.readText();if(t){ta.value+= (ta.value?'\n':'')+t;update()}}catch{toast('원고 칸에 Ctrl+V로 붙여넣어 주세요.')}}));
 const projs=(typeof projectList==='function'?projectList():[]).filter(p=>p.binder&&Q.extractText(p.binder).trim());
 if(projs.length){const [pl,ps]=selector('기존 바인더에서 글 가져오기',[['','선택…'],...projs.map(p=>[p.id,p.name||'제목 없음'])],'');ps.onchange=()=>{const p=projs.find(x=>x.id===ps.value);if(p){ta.value=Q.extractText(p.binder);update();if(!S.title){S.title=p.name||'';ti.value=S.title}}};tools.append(pl)}
  /* choices that depend on the folded settings unfold them: own size (width, height) and a chosen signature */
  const showAdvanced=()=>{const d=body.querySelector('.qp-form-advanced');if(d)d.open=true};
  const pane=el('div','qp-size-field');
 const [sl,sz]=selector('판형',Q.SIZE_CHOICES.map(x=>[x.id,x.label+(x.w?' ('+x.w+'×'+x.h+')':'')]),S.sizeId);sz.id='unifiedSize';sz.onchange=()=>{S.sizeId=sz.value;custom.hidden=sz.value!=='custom';if(!custom.hidden)showAdvanced()};
 /* PA-POD-PREFLIGHT: publishing platform → only that platform's official trim sizes; margins follow the official minimum */
 const PS=window.NBPodUI&&window.NBPodSpecs;let pfl=null;const podSizes=()=>{const sp=PS&&PS.get(S.podPlatform);const keep=S.sizeId;for(const o of sz.options)o.hidden=o.disabled=!!sp&&!sp.formats.some(f=>f.id===o.value);if(sp&&!sp.formats.some(f=>f.id===keep))S.sizeId=sp.id==='kyobo'?'kb-kuk':'bk-a5';sz.value=S.sizeId;custom.hidden=S.sizeId!=='custom';ml.hidden=!!sp;ol.hidden=!!sp};
 if(PS){const [pl,ps]=selector('출판 플랫폼',[['','일반 인쇄 (플랫폼 없음)'],...PS.list().map(p=>[p.id,p.name])],S.podPlatform||'');ps.id='unifiedPlatform';ps.onchange=()=>{S.podPlatform=ps.value;bySig()};pfl=pl}
  const [ml,ms]=selector('여백',Q.MARGINS.map(x=>[x[0],x[1]+' '+x[2]+'mm']),S.margin);ms.id='unifiedMargin';ms.onchange=()=>S.margin=ms.value;pane.append(sl);
 const custom=el('div','studio-two');const [wl,wi]=field('너비 (mm)',S.customW,'number'),[hl,hi]=field('높이 (mm)',S.customH,'number');wi.min=hi.min=70;wi.max=hi.max=420;wi.oninput=()=>S.customW=wi.value;hi.oninput=()=>S.customH=hi.value;custom.append(wl,hl);custom.hidden=S.sizeId!=='custom';
 const [ol,os]=selector('방향',[['portrait','세로'],['landscape','가로']],S.orientation);os.onchange=()=>S.orientation=os.value;
 const [fl,fs]=selector('조판 스타일',[['auto','자동 추천'],['book','일반 서적 (장별 페이지 나눔)'],['academic','전문 학술 연구 (연속 조판)'],['worbs','WORBS 성경 연구'],['plain','일반 노트·디자인 (원문 기호 유지)']],S.style);fs.id='unifiedStyle';
 const choices=el('div','unified-options');const toggle=(t,key,id)=>{const l=el('label','master-check',t),c=el('input');c.type='checkbox';c.id=id;c.checked=!!S[key];c.onchange=()=>S[key]=c.checked;l.prepend(c);choices.append(l);return {l,c}};
 const cv=toggle('표지','cover','unifiedCover'),tc=toggle('자동 목차','toc','unifiedToc');toggle('페이지 번호','numbering','unifiedNumbering');
 /* PA-MANUSCRIPT-COVER-TEMPLATE-INTEGRATION-01: cover design (48, one registry) and body design (book templates) are chosen independently */
 const CB=window.NBBookCover,TT=window.NBEdTemplates;const designBox=el('div','studio-two unified-designs');
 let cdSel=null;if(CB&&CB.catalog){const [cl,cs]=selector('표지 디자인',[['','기본 속표지 (디자인 없음)']],S.coverDesign||'');cs.id='unifiedCoverDesign';
  for(const [k,l] of CB.FAMILIES){const og=document.createElement('optgroup');og.label=l;for(const it of CB.catalog().filter(x=>x.family===k)){const o=document.createElement('option');o.value=it.id;o.textContent=(it.recommended?'★ ':'')+it.name+(it.group&&it.group!==CB.LEGACY_GROUP?' · '+it.group:'');og.append(o)}cs.append(og)}
  if(S.coverDesign===undefined)S.coverDesign='le-type';cs.value=S.coverDesign;cs.onchange=()=>{S.coverDesign=cs.value;if(cs.value&&!S.cover){S.cover=true;cv.c.checked=true}};cdSel=cl;designBox.append(cl)}
 if(TT&&TT.BOOKS){const [bl,bs]=selector('본문 조판 디자인',[['','조판 스타일 기준 (기본)'],...TT.BOOKS.map(id=>[id,TT.TEMPLATES[id].name])],S.bodyTemplate||'');bs.id='unifiedBodyTemplate';bs.onchange=()=>S.bodyTemplate=bs.value;designBox.append(bl)}
 /* PA-PHASE-F: a publishing signature decides size, margins, body and cover, so those choices step back */
 let sigBox=null;const bySig=()=>{const on=!!S.pubSig&&S.style!=='plain',cov=on&&!!S.pubSig.set['coverSpec.design'];podSizes();ol.hidden=on||ol.hidden;ml.hidden=on||ml.hidden;if(on||S.sizeId==='custom')showAdvanced();pane.hidden=on&&!S.podPlatform;if(pane.hidden)custom.hidden=true;designBox.querySelectorAll('.studio-field').forEach(x=>x.hidden=on&&(x!==cdSel||cov));if(sigBox)sigBox.hidden=S.style==='plain'};
 if(window.PAPubSignatureUI){sigBox=window.PAPubSignatureUI.picker({value:S.pubSig,fresh:S.pubSig===undefined,change:v=>{S.pubSig=v;bySig()}})}
  const desc=el('p','hint');desc.id='unifiedMessage';desc.setAttribute('role','status');const say=(t,bad)=>{desc.textContent=t;desc.className=bad?'hint qp-error':'hint';if(bad)desc.scrollIntoView({block:'center'})};const goBtn=btn('자동 조판 및 미리보기',async()=>{if(S.style==='plain'){S.format='plain';structured=null;built=null;return go(3)}if(!S.text.trim()){packageDetails.open=true;if(window.NBBookPackageUI?.start())return;const t='아직 원고가 없습니다. 위 칸에 원고를 넣거나, 「여러 파일·패키지 가져오기」에서 파일을 먼저 불러오세요.';return say(t,true)}
  goBtn.disabled=true;goBtn.textContent='조판 중…';say('조판하는 중입니다. 잠시 기다려 주세요.');
  try{await new Promise(r=>setTimeout(r,40));if(!body.isConnected)return;
   const z=Q.sizeOf(S),land=S.orientation==='landscape',w=land?Math.max(z.w,z.h):Math.min(z.w,z.h),h=land?Math.min(z.w,z.h):Math.max(z.w,z.h),m=(Q.MARGINS.find(x=>x[0]===S.margin)||Q.MARGINS[1])[2];
   structured=NBEdModel.fromManuscript(S.text,{title:S.title,book:S.style==='book'||S.style==='auto'&&(S.cover||S.toc),cover:S.cover,toc:S.toc,width:w,height:h,margin:m,numbering:S.numbering,worbs:S.style==='worbs'?true:S.style==='auto'?'auto':false});
   if(S.podPlatform&&PS){structured.page=NBPodUI.pageFor(S.podPlatform,S.sizeId);structured.pod=NBPodPreflight.create(S.podPlatform,structured.page)}
   applyChosenDesigns(structured);if(S.docId)structured.id=S.docId;/* typesetting the same manuscript again updates the same book */
   S.current=0;S.mode='all';S.range='';step=4;await stepStructuredPreview();
  }catch(e){const t='조판하지 못했습니다: '+(e&&e.message||e);if(body.isConnected){updateStyle();say(t,true)}else{go(1);const m=$id('unifiedMessage');if(m){m.textContent=t;m.className='hint qp-error';m.scrollIntoView({block:'center'})}}toast(t)}finally{goBtn.disabled=false;if(goBtn.textContent==='조판 중…')goBtn.textContent='자동 조판 및 미리보기'}
 },'primary full');goBtn.id='uxManuscriptGo';
 function updateStyle(){const plain=S.style==='plain';desc.className='hint';cv.l.hidden=tc.l.hidden=plain;designBox.hidden=plain;goBtn.textContent=plain?'노트 디자인·글 설정':'자동 조판 및 미리보기';desc.textContent=plain?'줄·모눈·도트, 기존 노트 디자인 및 PNG 출력은 다음 화면에서 선택합니다.':'제목·본문·표·인용문을 자동 조판합니다. 표지와 목차는 선택 사항입니다.'}
 fs.onchange=()=>{S.style=fs.value;if(S.style==='book'){S.cover=S.toc=true;cv.c.checked=tc.c.checked=true}updateStyle();bySig()};updateStyle();
  const secondary=el('details','qp-more');secondary.append(el('summary','','기존 전문 문서·템플릿·JSON'),btn('저장된 조판 문서와 템플릿 열기',()=>{closeStudio();NBEdUI.openLibrary()}),btn('기존 줄맞춤 바인더 만들기',()=>window.NBUX?.openLegacyManuscriptFlow?.()));
 cv.c.addEventListener('change',()=>updateStyle());
  const advanced=el('details','qp-form-advanced');advanced.append(el('summary',null,'표지·목차·디자인·출판 세부 설정'),...(sigBox?[sigBox]:[]),...(pfl?[pfl]:[]),ml,custom,ol,choices,designBox);
  const packageDetails=el('details','qp-start-option qp-package-option');packageDetails.append(el('summary',null,'여러 파일·패키지 가져오기'));
  body.append(tl,al,count,tools,el('h4','qp-section-title','2. 책 모양'),fl,pane,advanced,desc,goBtn,packageDetails,secondary);podSizes();bySig();window.NBBookPackageUI?.section(packageDetails,{cover:chosenCover});/* PA-BOOK-PACKAGE: folder · ZIP · several manuscripts */
}
function stepContent(){
 const body=frame('① 무엇을 인쇄할까요?','글을 붙여넣거나 파일을 열고, 판형과 디자인만 고르면 인쇄·PDF까지 바로 갑니다. 원고는 요약·수정하지 않습니다.');
 const [tl,ti]=field('제목 (선택, 첫 쪽 위에 표시)',S.title);ti.maxLength=80;ti.id='qpTitle';ti.oninput=()=>S.title=ti.value;
 const al=el('label','studio-field','내용');const ta=el('textarea');ta.rows=11;ta.id='qpText';ta.value=S.text;ta.placeholder='여기에 직접 쓰거나 붙여넣으세요 (Ctrl+V). 비워 두면 줄·모눈·도트 노트처럼 빈 쪽을 만듭니다.';al.append(ta);
 const count=el('p','muted qp-count');const upd=()=>{S.text=ta.value;const t=Q.normalizeText(ta.value);count.textContent=t.trim()?t.length.toLocaleString('ko-KR')+'자 · '+t.split('\n').length.toLocaleString('ko-KR')+'줄':'내용 없음 — 빈 노트 쪽을 만듭니다'};ta.oninput=()=>{S.mdFile=false;upd()};upd();
 const tools=el('div','qp-tools');
 tools.append(btn('클립보드 붙여넣기',async()=>{try{const t=await navigator.clipboard.readText();if(!t){toast('클립보드에 글이 없습니다.');return}ta.value=ta.value?ta.value+(ta.value.endsWith('\n')?'':'\n')+t:t;upd();toast('붙여넣었습니다.')}catch{toast('클립보드 접근이 막혀 있습니다. 내용 칸을 누르고 Ctrl+V로 붙여넣어 주세요.')}}));
 const fi=el('input');fi.type='file';fi.accept='.txt,.md,.markdown,text/plain,text/markdown';fi.hidden=true;fi.id='qpFile';fi.onchange=async()=>{const f=fi.files[0];fi.value='';if(!f)return;const err=Q.checkFile(f);if(err){toast(err);return}const t=await f.text();ta.value=t;S.mdFile=/\.(md|markdown)$/i.test(f.name);if(!S.title.trim()&&!S.mdFile){S.title=f.name.replace(/\.[^.]+$/,'').slice(0,80);ti.value=S.title}upd();toast('「'+f.name+'」을 불러왔습니다.')};
 tools.append(btn('텍스트·Markdown 파일',()=>fi.click()),fi);
 const projs=(typeof projectList==='function'?projectList():[]).filter(p=>p.binder&&Q.extractText(p.binder).trim());
 if(projs.length){const [pl,ps]=selector('기존 제작물에서 글 가져오기',[['','선택…'],...projs.map(p=>[p.id,(p.name||'제목 없음')+' · '+p.binder.pages.length+'쪽'])],'');ps.id='qpFromWork';ps.onchange=()=>{const p=projs.find(x=>x.id===ps.value);if(!p)return;S.mdFile=false;ta.value=Q.extractText(p.binder);if(!S.title.trim()){S.title=p.name||'';ti.value=S.title}upd();toast('「'+(p.name||'')+'」의 글을 가져왔습니다. 원본 작업은 그대로입니다.')};tools.append(pl)}
 const [fmt,sel]=selector('글 배치 방식',[['auto','자동 감지 (Markdown은 전문 조판)'],['markdown','Markdown 자동 조판'],['plain','일반 글·노트 배치 (기호 그대로)']],S.format);sel.id='qpFormat';sel.onchange=()=>S.format=sel.value;
 body.append(tl,al,count,tools,fmt,el('p','hint','Markdown 제목·표·목록·인용·강조는 자동으로 조판합니다. 일반 글·노트 배치는 기존 종이 디자인과 PNG 저장을 지원합니다.'));
 footer(body,{next:()=>go(2)});
}
function stepSize(){
 const body=frame('② 판형','실제 인쇄 크기를 고르세요. 편지지·카드 템플릿과 내 템플릿은 템플릿의 판형을 그대로 씁니다.');
 const grid=el('div','qp-chips qp-sizes');for(const c of Q.SIZE_CHOICES)grid.append(chip(c.label+(c.w?' · '+c.w+'×'+c.h:''),S.sizeId===c.id,()=>{S.sizeId=c.id;stepSize()},'qp-size-'+c.id));body.append(grid);
 if(S.sizeId==='custom'){const row=el('div','studio-two');const [wl,wi]=field('너비 (mm, 70~420)',S.customW,'number'),[hl,hi]=field('높이 (mm, 70~420)',S.customH,'number');wi.min=hi.min=70;wi.max=hi.max=420;wi.onchange=()=>S.customW=wi.value;hi.onchange=()=>S.customH=hi.value;row.append(wl,hl);body.append(row)}
 const or=el('div','qp-chips');or.append(chip('세로',S.orientation==='portrait',()=>{S.orientation='portrait';stepSize()}),chip('가로',S.orientation==='landscape',()=>{S.orientation='landscape';stepSize()}));body.append(el('h4','','방향'),or);
 const z=Q.sizeOf(S);body.append(el('p','muted',z.label+' · '+(S.orientation==='landscape'?Math.max(z.w,z.h)+' × '+Math.min(z.w,z.h):Math.min(z.w,z.h)+' × '+Math.max(z.w,z.h))+' mm'));
 footer(body,{back:()=>go(1),next:()=>go(3)});
}
function miniCard(item,on,fn){const c=btn('',fn,'qp-tpl'+(on?' on':''));c.setAttribute('aria-pressed',String(!!on));c.dataset.design=item.kind+':'+item.id;c.append(miniature(item.blocks||[]),el('span','',item.name));return c}
function stepDesign(){
 if(structuredMode())return stepStructuredDesign();
 const body=frame('③ 디자인과 글 설정','종이와 글 모양을 고르세요. 세부 디자인은 나중에 편집기에서 고칠 수 있습니다.');const d=S.design,on=(k,id)=>d.kind===k&&d.id===id;const set=x=>{S.design=x;stepDesign()};
 const base=el('div','qp-chips');for(const x of Q.BASE_DESIGNS)base.append(chip(x.label,on('base',x.id),()=>set({kind:'base',id:x.id}),'qp-base-'+x.id));body.append(el('h4','','기본'),base);
 const mine=myTemplates();if(mine.length){const g=el('div','qp-tpls');for(const t of mine){const p=t.content.binder.pages[0];g.append(miniCard({kind:'mine',id:t.id,name:(t.favorite?'★ ':'')+t.name,blocks:p.blocks},on('mine',t.id),()=>set({kind:'mine',id:t.id})))}body.append(el('h4','','내 템플릿'),g)}
 const off=el('details','qp-official');off.open=d.kind==='page'||d.kind==='layout';off.append(el('summary','','공식 템플릿 (노트·플래너·편지지·카드)'));const g2=el('div','qp-tpls');for(const it of [...officialPages(),...officialLayouts()])g2.append(miniCard(it,on(it.kind,it.id),()=>set({kind:it.kind,id:it.id})));off.append(g2);body.append(off);
 const cols=paperCollections();if(cols.length){const g3=el('div','qp-chips');g3.append(chip('종이 디자인 없음',!S.paper,()=>{S.paper='';stepDesign()}));for(const a of cols)g3.append(chip(a.name+(String(a.id).startsWith('jda-')?' · 공식':' · 앱 기본'),S.paper===a.id,()=>{S.paper=a.id;stepDesign()}));body.append(el('h4','','디자인 컬렉션 (승인·권리 확인된 종이)'),g3)}
 if(!S.text.trim()&&(d.kind==='base'||d.kind==='page')){const [nl,ni]=field('빈 쪽 수 (1~'+Q.LIMITS.blankPages+')',S.blankPages,'number');ni.min=1;ni.max=Q.LIMITS.blankPages;ni.id='qpBlank';ni.onchange=()=>S.blankPages=ni.value;body.append(nl)}
 if(S.text.trim()&&d.kind!=='base')body.append(el('p','qp-note','템플릿을 고르면 글은 템플릿의 가장 큰 글 영역에 들어갑니다. 넘치면 미리보기에서 알려 드립니다. 긴 글은 「기본 흰 종이」나 「줄 노트」가 알맞습니다.'));
 if(keepsTemplate(d))body.append(el('p','muted','이 템플릿은 자체 판형·여백을 사용합니다.'));
 /* text settings */
 const ts=el('section','qp-settings');ts.append(el('h4','','글·여백'));
 const [fl,fs]=selector('글꼴',Object.entries(NBMood.fontNames),S.family);fs.id='qpFont';fs.onchange=()=>S.family=fs.value;
 const [zl,zs]=selector('글자 크기',Q.FONT_PT.map(p=>[String(p),p+'pt']),String(S.fontPt));zs.id='qpSize';zs.onchange=()=>S.fontPt=Number(zs.value);
 const [ml,ms]=selector('여백',Q.MARGINS.map(x=>[x[0],x[1]+' '+x[2]+'mm']),S.margin);ms.id='qpMargin';ms.onchange=()=>S.margin=ms.value;
 const num=el('label','master-check','페이지 번호'),nc=el('input');nc.type='checkbox';nc.checked=S.numbering;nc.id='qpNumbering';nc.onchange=()=>S.numbering=nc.checked;num.prepend(nc);
 const row=el('div','studio-two');row.append(fl,zl);const row2=el('div','studio-two');row2.append(ml,num);ts.append(row,row2);
 const more=el('details','qp-more');more.append(el('summary','','줄 간격·자간·제본 여백·머리말·꼬리말'));
 const [ll,ls]=selector('줄 간격',Q.LEADING.map(x=>[x[0],x[1]]),S.leading);ls.onchange=()=>S.leading=ls.value;const [kl,ks]=selector('자간',Q.TRACKING.map(x=>[x[0],x[1]]),S.tracking);ks.onchange=()=>S.tracking=ks.value;
 const [gl,gs]=selector('제본 여백 (양면 안쪽)',Q.GUTTERS.map(x=>[x[0],x[1]]),String(S.gutter));gs.onchange=()=>S.gutter=gs.value;
 const [hl,hi]=field('머리말',S.header);hi.maxLength=120;hi.id='qpHeader';hi.oninput=()=>S.header=hi.value;const [ftl,fti]=field('꼬리말',S.footer);fti.maxLength=120;fti.id='qpFooter';fti.oninput=()=>S.footer=fti.value;
 const r3=el('div','studio-two');r3.append(ll,kl);const r4=el('div','studio-two');r4.append(hl,ftl);more.append(r3,gl,r4);ts.append(more);body.append(ts);
 footer(body,{back:()=>go(2),next:async()=>{const n=$id('qpNext');n.disabled=true;n.textContent='쪽 구성 중…';try{const r=await build();if(r.error){toast(r.error);showError(body,r.error);return}built=r.binder;fromCurrent=false;S.current=0;go(4)}finally{if(n.isConnected){n.disabled=false;n.textContent='미리보기'}}},nextLabel:'미리보기'});
}
function showError(body,msg){let e=body.querySelector('.qp-error');if(!e){e=el('div','qp-error');e.setAttribute('role','alert');body.querySelector('.qp-foot').before(e)}e.textContent=msg}

async function stepStructuredDesign(){
 const body=frame('③ Markdown 조판 설정','제목·본문·표·인용문의 위계에 맞춘 명조 본문과 고딕 제목을 자동 적용합니다.');
 const [ml,ms]=selector('여백',Q.MARGINS.map(x=>[x[0],x[1]+' '+x[2]+'mm']),S.margin);ms.id='qpMargin';ms.onchange=()=>S.margin=ms.value;
 const num=el('label','master-check','페이지 번호'),nc=el('input');nc.type='checkbox';nc.checked=S.numbering;nc.onchange=()=>S.numbering=nc.checked;num.prepend(nc);
 body.append(ml,num,el('p','hint','글자가 살아 있는 PDF는 인쇄 창에서 PDF로 저장을 선택하세요. 기존 노트 디자인·PNG는 일반 글 배치에서 이용할 수 있습니다.'));
 footer(body,{back:()=>go(2),next:async()=>{const n=$id('qpNext');n.disabled=true;try{
  const z=Q.sizeOf(S),land=S.orientation==='landscape',w=land?Math.max(z.w,z.h):Math.min(z.w,z.h),h=land?Math.min(z.w,z.h):Math.max(z.w,z.h);
  const m=(Q.MARGINS.find(x=>x[0]===S.margin)||Q.MARGINS[1])[2];
  structured=NBEdModel.fromManuscript(S.text,{title:S.title,width:w,height:h,margin:m,numbering:S.numbering});
  S.current=0;S.mode='all';S.range='';step=4;await stepStructuredPreview();
 }catch(e){toast(e.message);if(body.isConnected)showError(body,e.message)}finally{n.disabled=false}},nextLabel:'미리보기'});
}
/* PA-COMPLEX-CONTENT-TYPESETTING-01: table style for this manuscript (기본 표 = the original table) */
function tableStyleSelect(id){const s=document.createElement('select');s.id=id;s.setAttribute('aria-label','표 스타일');for(const [v,l] of NBEdModel.TABLE_STYLES){const o=document.createElement('option');o.value=v;o.textContent='표 스타일 — '+l;s.append(o)}s.value=NBEdModel.tableStyleOf(structured).id;s.onchange=()=>{if(s.value==='default')delete structured.tableStyle;else structured.tableStyle=s.value;stepStructuredPreview().catch(e=>toast(e.message))};return s}
/* PA-EDITORIAL-WORK-RESUME-SAFETY-01: a typeset manuscript is a book at once — kept in the same store the editor uses, under one id */
function keepBook(){if(!unified)return false;const ok=NBEdUI.saveImported(structured);if(ok){S.docId=structured.id;S.keptText=S.text}const n=$id('unifiedKept');if(n){n.textContent=ok?'자동 저장했습니다. 홈의 「이어서 작업하기」에서 이 책을 계속할 수 있습니다.':'이 책을 저장하지 못했습니다. 창을 닫기 전에 「전문 편집」의 「출력」에서 백업해 주세요.';n.className=ok?'muted':'qp-error'}return ok}
async function stepStructuredPreview(){
 const body=frame(unified?'미리보기·출력':'④ Markdown 미리보기·출력','제목·본문·표·목록을 자동 조판한 결과입니다.');
 const status=el('p','muted','조판 중…');body.append(status);
 const list=el('div','qp-pages');list.id='qpStructuredPages';body.append(list);
 const out=el('section','qp-output');body.append(out);
 const r=await NBEdRender.render(structured,null,{outputStyle:S.mono?'grayscale':'original',measureHost:document.body});
 if(!body.isConnected)return;
 const size=structured.page,scale=Math.min(1,Math.max(100,Math.min(window.innerWidth-70,380))/(size.width*96/25.4));
 const host=el('div');Object.assign(host.style,{position:'fixed',left:'-30000px',top:0,visibility:'hidden'});document.body.append(host);host.append(...r.pages);const bad=NBEdRender.checkPages(r.pages),types=NBEdRender.typeCheck(r.pages,structured);host.remove();
 status.textContent=r.pageCount+'쪽 · '+size.width+' × '+size.height+' mm'+(bad.length?' · 넘침 '+bad.length+'건':' · 내용 배치 검사 완료')+(r.warnings.length?' · 확인 사항 '+r.warnings.length+'건':'');
 if(structured.pubSignature)status.after(el('p','muted','출판 시그니처: '+structured.pubSignature.name+(S.pubNotes?.length?' · '+S.pubNotes.join(' '):'')));
 if(unified){const kept=el('p','muted');kept.id='unifiedKept';kept.setAttribute('role','status');status.after(kept);keepBook()}
 /* result screen: change cover (first page swapped in place, body not re-typeset) · change body design (re-typeset) · full cover */
 if(unified&&window.NBBookCover?.catalog&&NBEdRender.coverLayer){const bar=el('div','qp-tools unified-result-tools');
  const cs=document.createElement('select');cs.id='unifiedResultCover';cs.setAttribute('aria-label','표지 바꾸기');const o0=document.createElement('option');o0.value='';o0.textContent='표지 바꾸기 — 기본 속표지';cs.append(o0);
  for(const [k,l] of NBBookCover.FAMILIES){const og=document.createElement('optgroup');og.label=l;for(const it of NBBookCover.catalog().filter(x=>x.family===k)){const o=document.createElement('option');o.value=it.id;o.textContent=(it.recommended?'★ ':'')+it.name;og.append(o)}cs.append(og)}
  const ts=tableStyleSelect('unifiedResultTable');
  cs.value=structured.coverSpec?.design||'';
  cs.onchange=async()=>{S.coverDesign=cs.value;if(cs.value){S.cover=true;structured.coverSpec={...(structured.coverSpec||{spineMm:0,platform:structured.pod?.platform||'kyobo',bleed:3}),design:cs.value,override:{},front:true}}else delete structured.coverSpec;
   /* the outer cover is its own first page: swap it in place (body untouched); adding or removing it re-renders once */
   const p0=r.pages[0],outer=p0&&p0.dataset.outer==='front';if(!cs.value||!outer)return stepStructuredPreview();
   const np=NBEdRender.outerCoverPage(structured);np.style.transform=p0.style.transform;np.style.transformOrigin=p0.style.transformOrigin;p0.replaceWith(np);r.pages[0]=np;keepBook();toast('표지를 바꿨습니다. 본문은 그대로입니다.')};
  const bs=document.createElement('select');bs.id='unifiedResultBody';bs.setAttribute('aria-label','본문 디자인 바꾸기');const b0=document.createElement('option');b0.value='';b0.textContent='본문 디자인 바꾸기 — 조판 스타일 기준';bs.append(b0);
  for(const id of (window.NBEdTemplates?.BOOKS||[])){const o=document.createElement('option');o.value=id;o.textContent=NBEdTemplates.TEMPLATES[id].name;bs.append(o)}bs.value=S.bodyTemplate||'';
  bs.onchange=()=>{S.bodyTemplate=bs.value;if(bs.value){const p0=structured.page;NBEdTemplates.applyDesign(NBEdModel,structured,bs.value);structured.page=p0}stepStructuredPreview().catch(e=>toast(e.message))};
  const full=btn('전체 표지 (앞·책등·뒤) 보기·PDF',()=>{if(!structured.coverSpec)return toast('먼저 표지 디자인을 고르세요.');closeStudio();NBEdUI.openImported(structured,'edit');NBEdUI.coverDialog()});full.id='unifiedFullCover';
  const info=btn('표지 정보 수정',()=>{closeStudio();NBEdUI.openImported(structured,'edit');NBEdUI.bookInfoDialog()});
  /* thumbnail picker: the user's own title on every design; picking swaps only the cover page */
  const pickBtn=btn('표지 고르기 (썸네일)',()=>{grid.hidden=!grid.hidden;if(!grid.hidden)drawGrid()},'primary');pickBtn.id='unifiedCoverPick';
  const grid=el('div','unified-cover-grid');grid.hidden=true;let fam=(NBBookCover.catalog().find(x=>x.id===cs.value)||{}).family||'legacy';
  function drawGrid(){grid.replaceChildren();const tabs=el('div','qp-chips');for(const [k,l] of NBBookCover.FAMILIES)tabs.append(chip(l,k===fam,()=>{fam=k;drawGrid()}));grid.append(tabs);const g=el('div','unified-cover-cards');
   for(const it of NBBookCover.catalog().filter(x=>x.family===fam)){const c=btn('',()=>{cs.value=it.id;cs.onchange();grid.querySelectorAll('.unified-cover-card').forEach(z=>z.classList.toggle('sel',z===c))},'unified-cover-card'+(it.id===cs.value?' sel':''));
    try{c.append(NBEdUI.coverFront({...structured,coverSpec:{design:it.id}},it.id,{},92))}catch(e){}c.append(el('span','unified-cover-name',(it.recommended?'★ ':'')+it.name),el('span','unified-cover-group',it.groupKo||''));g.append(c)}grid.append(g)}
  const podBtn=btn('출판 규격·검수',()=>{closeStudio();NBEdUI.openImported(structured,'edit');NBPodUI.open()},structured.pod?'primary':'');podBtn.id='unifiedPod';podBtn.hidden=!window.NBPodUI;
  /* PUBLISHING-WORKFLOW: compare another signature, or go to Master Studio for a closer adjustment */
  const tune=btn('디자인 조정',()=>{closeStudio();NBEdUI.openImported(structured,'preview');PAPubSignatureUI.open()});tune.id='unifiedTune';tune.hidden=!window.PAPubSignatureUI||!!structured.signature;bar.append(tune,pickBtn,cs,bs,ts,full,info,podBtn);body.insertBefore(bar,list);body.insertBefore(grid,list)}
 if(!body.querySelector('#unifiedResultTable')&&structured.blocks.some(b=>b.type==='table')){const bar=el('div','qp-tools');bar.append(tableStyleSelect('structuredTable'));body.insertBefore(bar,list)}
 {const W=r.warnings.filter(w=>/^(DIAGRAM|SVG|HTML|MATH|FIGURE_ERROR)/.test(w.code)&&!['DIAGRAM_ROTATED','DIAGRAM_SPLIT'].includes(w.code));if(W.length){const box=el('div','qp-note');box.id='structuredWarnings';box.setAttribute('role','alert');box.append(el('b','','확인할 내용이 '+W.length+'건 있습니다.'));for(const w of W.slice(0,8))box.append(el('div','',NBEdUI.warnText(w)));body.insertBefore(box,list)}
  if(types.findings.length){const d=document.createElement('details');d.className='qp-note';d.id='structuredTypeCheck';d.append(el('summary','','글자 크기 확인 '+types.findings.length+'건 (출판 전 검수)'));for(const f of types.findings.slice(0,20))d.append(el('div','',f.text));body.insertBefore(d,list)}}
 const listPages=r.pages.slice(0,60);listPages.forEach((paper,i)=>{const box=btn('',()=>{S.current=i;tapped=true;draw()},'qp-page');box.style.width=size.width*96/25.4*scale+'px';box.style.height=size.height*96/25.4*scale+'px';paper.style.transform='scale('+scale+')';paper.style.transformOrigin='top left';box.append(paper);list.append(box)});
 if(r.pageCount>60)body.append(el('p','muted','앞 60쪽 미리보기 · 전체 '+r.pageCount+'쪽 출력'));
 /* the same choices as the editor's output window; touching a page only marks it, the output stays the whole book until asked */
 let purpose='personal',tapped=S.mode==='current';const designed=!!structured.coverSpec?.design,outer=NBEdRender.hasOuter(structured)?1:0;
 function draw(){list.querySelectorAll('.qp-page').forEach((x,i)=>x.classList.toggle('sel',tapped&&S.current===i));out.replaceChildren();
  const kinds=el('div','qp-chips');kinds.setAttribute('role','group');kinds.setAttribute('aria-label','출력할 내용');for(const [v,l] of NBEdUI.OUTPUTS.slice(0,3)){const c=chip(l,purpose===v,()=>{purpose=v;draw()});if(v==='pod-cover'&&!designed){c.disabled=true;c.title='표지 디자인을 고르면 쓸 수 있습니다'}kinds.append(c)}out.append(kinds);const alone=purpose==='pod-cover';const mode=el('div','qp-chips');for(const [v,l] of [['all','전체 페이지'],['current','선택한 쪽 ('+(S.current+1)+')'],['range','페이지 범위']])mode.append(chip(l,S.mode===v,()=>{S.mode=v;draw()}));if(!alone)out.append(mode);
  const [rl,ri]=field('범위 (예: 1-3, 5)',S.range);ri.id='qpStructuredRange';ri.oninput=()=>{S.range=ri.value;sum()};if(S.mode==='range'&&!alone)out.append(rl);
  const [cl,ci]=field('출력 수량',S.copies,'number');ci.id='qpStructuredCopies';ci.min=1;ci.max=100;ci.oninput=()=>{S.copies=ci.value;sum()};if(!alone)out.append(cl);
  const mono=el('label','master-check','흑백 출력'),mc=el('input');mc.type='checkbox';mc.checked=S.mono;mc.onchange=()=>{S.mono=mc.checked;stepStructuredPreview().catch(e=>toast(e.message))};mono.prepend(mc);out.append(mono);
  const summary=el('p','qp-summary');out.append(summary);const skip=purpose==='pod-body'?outer:0;const plan=(total=r.pageCount+(purpose==='personal'?outer:-skip))=>S.mode==='current'&&S.current<skip?{error:'겉표지는 내지에 들어 있지 않습니다. 다른 쪽을 고르세요.'}:Q.outputPlan({total,mode:S.mode,current:S.current-skip,range:S.range,copies:S.copies});function sum(){if(alone){summary.textContent='앞표지·책등·뒤표지를 한 장으로 펼친 표지입니다.';return}const p=plan();summary.textContent=p.error||Q.planSummary(p)}sum();
  const print=btn('인쇄 / PDF 저장',async()=>{if(alone){if(structured.pod&&window.NBPodUI){closeStudio();NBEdUI.openImported(structured,'edit');NBPodUI.open();return}return NBEdUI.printBookCover(structured).catch(e=>toast(e.message))}let p=plan();if(p.error)return toast(p.error);if((bad.length||r.warnings.some(x=>['OVERFLOW','NOTE_TOO_TALL','MISSING_FOOTNOTE','DIAGRAM_SEMANTIC_HOLD'].includes(x.code)))&&!confirm(r.warnings.some(x=>x.code==='DIAGRAM_SEMANTIC_HOLD')?'의미 검증이 보류된 다이어그램이 있습니다. 교정용으로 출력할까요?':'조판 확인 사항이 있습니다. 계속 출력할까요?'))return;
   print.disabled=true;print.textContent='출력 준비 중…';
   try{const o=await NBEdRender.outputPages(structured,purpose,{outputStyle:S.mono?'grayscale':'original',measureHost:document.body});p=plan(o.pageCount);if(p.error)throw Error(p.error);Promise.resolve(NBEdRender.printPages(p.order.map(i=>o.pages[i]),structured.page,o.print)).catch(e=>toast(e.message))}catch(e){summary.textContent='출력하지 못했습니다: '+e.message;toast(e.message)}finally{print.disabled=false;print.textContent='인쇄 / PDF 저장'}},'primary');print.id='qpStructuredPrint';
  if(unified){const save=btn('내 서재에 저장',()=>{if(NBEdUI.saveImported(structured)){save.textContent='저장됨';save.disabled=true;toast('전문 조판 문서를 내 서재에 저장했습니다.')}});save.id='unifiedSave';const edit=btn('전문 편집',()=>{closeStudio();NBEdUI.openImported(structured,'edit',{style:S.mono?'grayscale':'original',mode:S.mode==='all'?'all':'range',range:S.mode==='current'?String(S.current+1):S.range,copies:S.copies})});edit.id='unifiedEdit';out.append(print,edit,save,btn('원고·조판 설정 바꾸기',()=>go(1)));if(window.NBPublishing)out.append(NBPublishing.panel(structured,{outputStyle:S.mono?'grayscale':'original'}))}else out.append(print,btn('전문 편집기로 저장·수정',()=>{closeStudio();NBEdUI.openImported(structured)}),btn('← 조판 설정 바꾸기',()=>go(3)));
 }
 draw();
}
function stepPreview(){
 if(!fromCurrent&&structuredMode()&&structured)return stepStructuredPreview();
 const b=built;if(!b){go(1);return}
 const body=frame(fromCurrent?'현재 작업 인쇄':'④ 미리보기 확인 후 출력',fromCurrent?'페이지 범위·수량·흑백을 정해 현재 작업을 인쇄합니다. 디자인 수정은 편집기에서 합니다.':'인쇄와 같은 모양입니다. 문제가 보이면 이전 단계나 편집기에서 고친 뒤 인쇄하세요.');
 const [w,h]=withState(b,()=>dimensions()),mg=withState(b,()=>margins(0));
 const info=el('dl','qp-info');const add=(k,v,id)=>{const dt=el('dt','',k),dd=el('dd','',v);if(id)dd.id=id;info.append(dt,dd)};
 add('판형',(b.size==='custom'?'사용자 지정':b.size)+' · '+w+' × '+h+' mm');add('방향',b.orientation==='landscape'?'가로':'세로');add('문서 쪽수',b.pages.length+'쪽','qpDocPages');add('여백','위 '+mg.t+' · 아래 '+mg.b+' · 안쪽/바깥 '+mg.l+'/'+mg.r+' mm'+(b.gutter?' (제본 '+b.gutter+'mm)':''));add('페이지 번호',b.numbering?'표시':'없음');add('디자인',fromCurrent?'현재 작업':designLabel(S.design));
 const chk=el('div','qp-checks');chk.id='qpChecks';chk.textContent='인쇄 전 검사 중…';
 const list=el('div','qp-pages'+(S.mono?' qp-mono-preview':''));list.id='qpPages';
 const avail=Math.min(window.innerWidth-70,260),px=w*96/25.4,sc=Math.min(1,avail/px);
 withState(b,()=>b.pages.forEach((p,i)=>{if(i>=60)return;const paper=createPaper(p,i,false);paper.removeAttribute('id');paper.style.transform='scale('+sc+')';paper.style.transformOrigin='top left';const box=btn('',()=>{S.current=i;S.mode='current';drawOut();list.querySelectorAll('.qp-page').forEach((x,j)=>x.classList.toggle('sel',j===i))},'qp-page'+(i===S.current?' sel':''));box.dataset.page=i+1;box.style.width=px*sc+'px';box.style.height=h*96/25.4*sc+'px';box.append(paper,el('span','qp-pno',(i+1)+'쪽'));list.append(box)}));
 if(b.pages.length>60)list.append(el('p','muted','앞 60쪽만 미리 보여 드립니다. 출력에는 전체 '+b.pages.length+'쪽이 들어갑니다.'));
 const out=el('section','qp-output');out.id='qpOutput';
 body.append(info,chk,list,out);
 function drawOut(){out.replaceChildren(el('h4','','⑤ 출력'));
  const modes=el('div','qp-chips');for(const [m,l] of [['all','전체 페이지'],['current','선택한 쪽 ('+(S.current+1)+'쪽)'],['range','페이지 범위']])modes.append(chip(l,S.mode===m,()=>{S.mode=m;drawOut()},'qp-mode-'+m));out.append(modes);
  if(S.mode==='range'){const [rl,ri]=field('범위 (예: 1-3, 5)',S.range);ri.id='qpRange';ri.oninput=()=>{S.range=ri.value;sum()};out.append(rl)}
  const row=el('div','studio-two');const [cl,ci]=field('출력 수량 (같은 쪽 여러 장)',S.copies,'number');ci.min=1;ci.max=Q.LIMITS.copies;ci.id='qpCopies';ci.oninput=()=>{S.copies=ci.value;sum()};
  const mono=el('label','master-check','흑백 출력'),mc=el('input');mc.type='checkbox';mc.checked=S.mono;mc.id='qpMono';mc.onchange=()=>{S.mono=mc.checked;list.classList.toggle('qp-mono-preview',S.mono);sum()};mono.prepend(mc);row.append(cl,mono);out.append(row);
  const summary=el('p','qp-summary');summary.id='qpSummary';out.append(summary);
  function sum(){const p=plan();summary.textContent=p.error?p.error:Q.planSummary(p)+(S.mono?' · 흑백':' · 컬러');summary.classList.toggle('danger',!!p.error)}sum();
  const acts=el('div','qp-actions');
  const a1=btn('바로 인쇄',()=>run('print'),'primary');a1.id='qpPrint';const a2=btn('PDF 저장',()=>run('pdf'),'primary');a2.id='qpPdf';const a3=btn('PNG 저장',()=>run('png'));a3.id='qpPng';
  const a4=btn(fromCurrent?'편집기로 돌아가기':'편집기에서 세부 수정',()=>{if(!fromCurrent&&!ensureSaved())return;closeStudio();window.NBUX?.hideHome?.();toast('편집기에서 세부 디자인을 고칠 수 있습니다. 출력 메뉴의 「빠른 인쇄」로 다시 올 수 있습니다.')});a4.id='qpEdit';
  acts.append(a1,a2,a3,a4);if(unified&&!fromCurrent){const save=btn('내 서재에 저장',()=>{if(ensureSaved()){save.textContent='저장됨';save.disabled=true}});save.id='unifiedPlainSave';acts.append(save)}out.append(acts);const st=el('p','muted');st.id='qpStatus';out.append(st);
  if(!fromCurrent)out.append(btn('← 디자인·글 설정 바꾸기',()=>go(3),'qp-back'));if(unified&&!fromCurrent)out.append(btn('원고·판형 바꾸기',()=>go(1),'qp-back'));
 }
 drawOut();
 (async()=>{const r=await checks(b);lastChecks=r;if(!chk.isConnected)return;chk.replaceChildren();const errs=r.issues.filter(x=>x.level==='error');
  chk.classList.toggle('bad',errs.length>0);chk.classList.toggle('ok',!r.issues.length);
  chk.append(el('strong','',r.issues.length?(errs.length?'인쇄 전 수정 필요 '+errs.length+'건':'확인 사항 '+r.issues.length+'건'):'검사 통과 · 내용 잘림 없음'));
  if(r.painted<r.total)chk.append(el('span','muted',' (PDF 렌더 검사는 앞 '+r.painted+'쪽, 나머지는 PDF 저장 때 검사)'));
  for(const i of r.issues.slice(0,12)){const row=el('div','issue-row'+(i.level==='error'?' danger':''));row.append(el('span','',i.page+'쪽 · '+i.detail));if(!fromCurrent&&i.code!=='ASSET')row.append(btn('고치기',()=>go(3)));else row.append(btn('편집기에서 보기',()=>{if(!fromCurrent&&!ensureSaved())return;state.active=state.pages[i.page-1]?.id||state.active;render();closeStudio();window.NBUX?.hideHome?.()}));chk.append(row)}
  for(const node of list.querySelectorAll('.qp-page'))node.classList.toggle('bad',r.issues.some(x=>x.level==='error'&&x.page===Number(node.dataset.page)))})();
}
function plan(){return Q.outputPlan({total:built.pages.length,mode:S.mode,current:S.current,range:S.range,copies:S.copies})}
/* the made document is kept in 내 서재 as a normal binder the first time it is output or opened in the editor */
function ensureSaved(){if(fromCurrent)return true;if(state.projectId===built.projectId)return true;if(!loadProject(built,{copy:false}))return false;built=clone(state);toast('「'+built.name+'」을 내 서재에 저장했습니다. 이전 작업도 서재에 보존됩니다.');return true}
async function run(kind){
 const p=plan();if(p.error){toast(p.error);return}
 const errs=(lastChecks?.issues||[]).filter(x=>x.level==='error');if(errs.length&&!confirm('인쇄 전 검사에서 '+errs.length+'건의 문제가 있습니다 (내용 잘림 등). 그대로 출력할까요?'))return;
 if(!ensureSaved())return;const b=fromCurrent?state:built,st=$id('qpStatus');const set=t=>{if(st)st.textContent=t};
 try{
  if(kind==='print'){if(await directPrintPlan(b,p,S.mono))set('인쇄 창을 열었습니다 · '+Q.planSummary(p))}
  else if(kind==='pdf'){set('PDF 만드는 중…');const data=await pdfPlan(b,p,S.mono,(i,n)=>set('PDF '+i+' / '+n+'면'));downloadData(NBFileName.file(b.name,'인쇄용','pdf',[b.size,S.mono?'흑백':''].filter(Boolean).join('_')),data,'application/pdf');set('PDF 저장 완료 · '+Q.planSummary(p)+' · '+(data.length/1048576).toFixed(2)+'MB');toast('PDF를 저장했습니다.')}
  else{set('PNG 만드는 중…');const n=await pngPlan(b,p,S.mono);set('PNG '+n+'장 저장 (300 DPI, 수량은 PNG에 반영하지 않음)');toast('PNG를 저장했습니다.')}
 }catch(e){set('출력 중단: '+(e.message||e));toast('출력하지 못했습니다: '+(e.message||''))}
}

/* sig: a design chosen in the exhibition or sent from Master Studio. It is a book then, with cover and contents, and what was typed stays */
function openUnified(sig){const kept=sig?.set&&unified&&step===1&&S?{text:S.text,title:S.title}:{};S={...defaultsQ(),style:'auto',cover:false,toc:false,...(sig?.set?{style:'book',cover:true,toc:true,pubSig:sig,...kept}:{})};structured=null;built=null;fromCurrent=false;unified=true;lastChecks=null;window.NBUX?.hideHome?.();go(1)}
function openQuick(){unified=false;S=defaultsQ();structured=null;built=null;fromCurrent=false;lastChecks=null;window.NBUX?.hideHome?.();go(1)}
function openQuickOutput(){unified=false;built=state;fromCurrent=true;S={...defaultsQ(),current:Math.max(0,state.pages.indexOf(page()))};lastChecks=null;step=4;stepPreview()}

window.NBUX?.registerOutput?.({title:'빠른 인쇄',desc:'현재 작업을 페이지 범위·여러 장·흑백으로 인쇄 · PDF · PNG',run:openQuickOutput});
window.NBQuickPrintUI={openUnified,openQuick,openQuickOutput,build:async s=>{unified=false;S={...defaultsQ(),...s};const r=await build();if(r.binder)built=r.binder;return r},checks,plan:()=>plan(),pdfPlan,pngPlan,directPrintPlan,grayCanvas,state:()=>({S,built,fromCurrent})};
})();
