/* NB-QUICK-PRINT-01 (Track A): quick creation and simple printing — pure logic, testable in Node.
   Scope: basic page filling for simple prints with the existing output paths. It is NOT a typesetting engine:
   footnotes, original-language setting, automatic contents and long-document pagination belong to Track B
   (NB-PROFESSIONAL-LAYOUT-ENGINE-01) and are connected later through the engine contract below.
   The original text is never summarised or edited: pages are consecutive slices whose concatenation equals the input
   (only CRLF/CR line endings are normalised to LF). Over the limit nothing is cut — the caller is told to split. */
(function(root){
'use strict';
const LIMITS=Object.freeze({pages:300,blankPages:200,copies:100,outputSheets:1000,fileBytes:5*1024*1024,chars:2000000});
/* sizes: existing app sizes (app.js `sizes`) are reused; ISO B5 is offered as a custom size (no change to the editor's list) */
const SIZE_CHOICES=Object.freeze([
 {id:'A4',label:'A4',w:210,h:297,size:'A4'},
 {id:'JIS-B5',label:'B5 (JIS)',w:182,h:257,size:'B5'},
 {id:'ISO-B5',label:'B5 (ISO)',w:176,h:250,size:'custom'},
 {id:'A5',label:'A5',w:148,h:210,size:'A5'},
 {id:'A6',label:'A6',w:105,h:148,size:'A6'},
 {id:'B6',label:'B6 (JIS)',w:128,h:182,size:'B6'},
 {id:'Letter',label:'Letter',w:215.9,h:279.4,size:'Letter'},
 {id:'Postcard',label:'엽서',w:100,h:148,size:'Postcard'},
 {id:'kb-a4',label:'교보 · A4 국배판',w:210,h:297,size:'custom',group:'교보문고 바로출판 POD'},
 {id:'kb-b5',label:'교보 · B5 46배판',w:188,h:254,size:'custom',group:'교보문고 바로출판 POD'},
 {id:'kb-crown',label:'교보 · 크라운판',w:176,h:248,size:'custom',group:'교보문고 바로출판 POD'},
 {id:'kb-square',label:'교보 · 정사각판',w:210,h:210,size:'custom',group:'교보문고 바로출판 POD'},
 {id:'kb-landscape',label:'교보 · 가로판',w:254,h:188,size:'custom',group:'교보문고 바로출판 POD'},
 {id:'kb-sinkuk',label:'교보 · 신국판',w:152,h:225,size:'custom',group:'교보문고 바로출판 POD'},
 {id:'kb-sinkuk-v',label:'교보 · 변형신국판',w:152,h:210,size:'custom',group:'교보문고 바로출판 POD'},
 {id:'kb-kuk',label:'교보 · 국판',w:148,h:210,size:'custom',group:'교보문고 바로출판 POD'},
 {id:'kb-46',label:'교보 · 46판',w:128,h:188,size:'custom',group:'교보문고 바로출판 POD'},
 {id:'kb-kukban',label:'교보 · 국반판(포켓북)',w:105,h:148,size:'custom',group:'교보문고 바로출판 POD'},
 {id:'bk-46',label:'부크크 · 46판',w:128,h:188,size:'custom',group:'부크크 POD'},
 {id:'bk-a5',label:'부크크 · A5',w:148,h:210,size:'custom',group:'부크크 POD'},
 {id:'bk-b5',label:'부크크 · B5',w:182,h:257,size:'custom',group:'부크크 POD'},
 {id:'bk-a4',label:'부크크 · A4',w:210,h:297,size:'custom',group:'부크크 POD'},
 {id:'custom',label:'사용자 지정',w:null,h:null,size:'custom'}]);
const BASE_DESIGNS=Object.freeze([
 {id:'white',label:'기본 흰 종이',type:'text',empty:'blank'},
 {id:'lined',label:'줄 노트',type:'lines',empty:'lined',fit:true},
 {id:'grid',label:'모눈 노트',type:'grid',empty:'grid'},
 {id:'dot',label:'도트 노트',type:'dots',empty:'dot'},
 {id:'blank',label:'무지 노트',type:'text',empty:'blank'}]);
const FONT_PT=Object.freeze([9,10,10.5,11,12,14,16]);
const LEADING=Object.freeze([['tight','좁게',1.4],['normal','보통',1.6],['loose','넓게',1.85]]);
const TRACKING=Object.freeze([['narrow','좁게',-.1],['normal','보통',0],['wide','넓게',.2]]);
const MARGINS=Object.freeze([['narrow','좁게',8],['normal','보통',12],['wide','넓게',20]]);
const GUTTERS=Object.freeze([['0','없음',0],['5','5mm',5],['10','10mm',10]]);
const PT_MM=25.4/72;
const clone=x=>JSON.parse(JSON.stringify(x));
const clampInt=(v,min,max,def)=>{v=Math.round(Number(v));return Number.isFinite(v)?Math.min(max,Math.max(min,v)):def};

/* ---------- input ---------- */
function normalizeText(s){return String(s==null?'':s).replace(/\r\n?/g,'\n')}
function checkInput(text){const t=normalizeText(text);if(t.length>LIMITS.chars)return {ok:false,message:'원고가 너무 깁니다 ('+t.length.toLocaleString('ko-KR')+'자). 빠른 인쇄는 '+LIMITS.chars.toLocaleString('ko-KR')+'자까지 받습니다. 원고를 나누어 주세요. 원고를 자르지 않았습니다.'};return {ok:true,text:t}}
function checkFile(file){const name=String(file&&file.name||'');if(!/\.(txt|md|markdown)$/i.test(name)&&!/^text\//.test(file&&file.type||''))return '일반 텍스트(.txt) 또는 Markdown(.md) 파일만 열 수 있습니다.';if((file&&file.size||0)>LIMITS.fileBytes)return '파일이 5MB를 넘습니다. 원고를 나누어 주세요. 내용을 자르지 않았습니다.';return ''}
/* text of an existing work, page order, then top-to-bottom, left-to-right; labels are kept as their own line */
const TEXT_TYPES=new Set(['text','lines','box','check','grid','dots','shape']);
function extractText(binder){const out=[];for(const p of (binder&&binder.pages)||[]){const blocks=(p.blocks||[]).filter(b=>TEXT_TYPES.has(b.type)&&!b.decoration&&typeof b.text==='string'&&b.text.trim()).slice().sort((a,b)=>(a.y-b.y)||(a.x-b.x));for(const b of blocks)out.push(b.label&&b.label.trim()?b.label.trim()+'\n'+b.text:b.text)}return out.join('\n\n')}

/* ---------- pagination (same algorithm family as the editor's 「원고 페이지 자동 나누기」, measurement injected) ----------
   fits(pageIndex, str) -> boolean. Returns {parts} or {overLimit:true, pagesSoFar}. */
function paginate(text,fits,{limit=LIMITS.pages}={}){
 const src=normalizeText(text),parts=[];let rest=src;
 while(rest.length){
  const i=parts.length;if(i>=limit)return {overLimit:true,pagesSoFar:parts.length,consumed:src.length-rest.length,total:src.length};
  let hi=Math.min(rest.length,4000);while(hi<rest.length&&fits(i,rest.slice(0,hi)))hi=Math.min(rest.length,hi*2);
  let lo=1,best=0;while(lo<=hi){const mid=(lo+hi)>>1;if(fits(i,rest.slice(0,mid))){best=mid;lo=mid+1}else hi=mid-1}
  if(!best)return {error:'글자 크기·줄 간격·여백이 너무 커서 한 쪽에 한 글자도 들어가지 않습니다. 설정을 줄여 주세요.'};
  if(best<rest.length){const head=rest.slice(0,best),br=head.lastIndexOf('\n');if(br>best*.55)best=br+1;else{const sp=head.lastIndexOf(' ');if(sp>best*.6)best=sp+1}if(/[\uD800-\uDBFF]/.test(rest[best-1]))best--}
  if(best<=0)return {error:'설정을 조정해 주세요.'};
  parts.push(rest.slice(0,best));rest=rest.slice(best);
 }
 return {parts};
}

/* ---------- document building (uid and page factory injected) ---------- */
function typography(s){const pt=FONT_PT.includes(Number(s.fontPt))?Number(s.fontPt):10.5,font=Math.round(pt*PT_MM*100)/100,lead=(LEADING.find(x=>x[0]===s.leading)||LEADING[1])[2],trk=(TRACKING.find(x=>x[0]===s.tracking)||TRACKING[1])[2];return {pt,font,lineHeight:Math.round(font*lead*100)/100,tracking:trk}}
function sizeOf(s){const c=SIZE_CHOICES.find(x=>x.id===s.sizeId)||SIZE_CHOICES[3];let w=c.w,h=c.h;if(c.id==='custom'){w=Math.min(420,Math.max(70,Number(s.customW)||148));h=Math.min(420,Math.max(70,Number(s.customH)||210))}return {size:c.size,label:c.id==='custom'?'사용자 지정 '+w+'×'+h:c.label,w,h}}
/* apply paper/margins/header settings to a binder (in place on a copy) */
/* keepTemplate: letter/card layouts and personal templates keep their own sheet, orientation, margins and gutter */
function applySettings(b,s){if(!s.keepTemplate){const z=sizeOf(s);b.size=z.size;b.width=z.w;b.height=z.h;b.orientation=s.orientation==='landscape'?'landscape':'portrait';
 const m=(MARGINS.find(x=>x[0]===s.margin)||MARGINS[1])[2];b.mt=b.mb=b.ml=b.mr=m;const g=(GUTTERS.find(x=>x[0]===String(s.gutter))||GUTTERS[0])[2];b.gutter=g;b.mirror=g>0}b.numbering=!!s.numbering;
 const header=String(s.header||'').slice(0,120),footer=String(s.footer||'').slice(0,120);if(header||footer)b.master={enabled:true,header,footer,color:'#64748b'};else if(b.master)b.master={...b.master,enabled:false};return b}
function styleTextBlock(q,s,design){const t=typography(s);q.font=t.font;q.family=s.family||'sans';q.textLineHeight=t.lineHeight;q.tracking=t.tracking;q.fitNoteLines=!!design.fit&&['lines','check'].includes(q.type);if(design.id==='white'||design.id==='blank')q.border=false;return q}
/* text page geometry: first page may carry the document title */
function textPage(part,{index,title,design,settings,uid,date}){const d=design||BASE_DESIGNS[0],t=typography(settings),first=index===0&&!!title;
 const q={id:uid(),type:d.type,x:0,y:first?13:0,w:100,h:first?87:100,label:'',text:part,font:3.5};styleTextBlock(q,settings,d);
 return {id:uid(),template:'article',title:first?title:'',titleLine:first,accent:'#315f8c',spacing:d.fit?Math.max(t.lineHeight,Math.round(t.font*1.25*100)/100):7,date:date||'',blocks:[q]}}
/* largest block that can hold text in a template page (content goes there; the rest of the design is kept) */
function mainTextBlock(page){return (page.blocks||[]).filter(b=>TEXT_TYPES.has(b.type)&&!b.decoration&&b.type!=='calendar').sort((a,b)=>b.w*b.h-a.w*a.h)[0]||null}

/* ---------- output plan ---------- */
function parseRange(text,total){const out=[];const s=String(text||'').replace(/\s/g,'');if(!s)return {error:'페이지 범위를 입력해 주세요. 예: 1-3, 5'};
 for(const part of s.split(',')){if(!part)continue;const m=/^(\d+)(?:-(\d+))?$/.exec(part);if(!m)return {error:'「'+part+'」은 올바른 범위가 아닙니다. 예: 1-3, 5'};let a=Number(m[1]),b=m[2]?Number(m[2]):a;if(a>b)[a,b]=[b,a];if(a<1||b>total)return {error:'1~'+total+'쪽 안에서 지정해 주세요.'};for(let i=a;i<=b;i++)if(!out.includes(i-1))out.push(i-1)}
 out.sort((x,y)=>x-y);return {pages:out}}
/* plan: which document pages, in which order, how many sheets. Copies are collated (1,2,3,1,2,3). */
function outputPlan({total,mode='all',current=0,range='',copies=1}){
 let pages;if(mode==='current')pages=[Math.min(Math.max(0,current|0),total-1)];else if(mode==='range'){const r=parseRange(range,total);if(r.error)return {error:r.error};pages=r.pages}else pages=[...Array(total).keys()];
 const c=clampInt(copies,1,LIMITS.copies,1),order=[];for(let k=0;k<c;k++)order.push(...pages);
 if(order.length>LIMITS.outputSheets)return {error:'한 번에 출력할 수 있는 면은 '+LIMITS.outputSheets+'면입니다 (현재 '+order.length+'면). 수량이나 범위를 줄여 주세요.'};
 return {pages,copies:c,order,documentPages:total,sheets:order.length}}
function planSummary(p){return '문서 '+p.documentPages+'쪽 중 '+p.pages.length+'쪽 × 수량 '+p.copies+' = 출력 '+p.sheets+'면'}

/* ---------- professional typesetting engine contract (PROPOSAL, not final) ----------
   Track B may register an adapter. Until one registers with ready:true, nothing in the UI offers it. */
const CONTRACT_VERSION='0.1-proposal';
const engines=new Map();
function validAdapter(a){return !!(a&&typeof a.id==='string'&&/^[a-z0-9-]{2,40}$/.test(a.id)&&typeof a.label==='string'&&typeof a.layout==='function'&&typeof a.accepts==='function'&&a.contract===CONTRACT_VERSION)}
function registerEngine(a){if(!validAdapter(a))throw Error('조판 엔진 어댑터 형식이 계약('+CONTRACT_VERSION+')과 맞지 않습니다.');engines.set(a.id,a);return true}
function availableEngines(){return [...engines.values()].filter(a=>a.ready===true)}
/* input sent to an engine; output expected back (see docs/QUICK_PRINT.md) */
function engineInput({text,format='text',docType='general',settings}){const z=sizeOf(settings);return {contract:CONTRACT_VERSION,source:{text:normalizeText(text),format},docType,page:{width:z.w,height:z.h,orientation:settings.orientation==='landscape'?'landscape':'portrait',sizeId:settings.sizeId},styleId:settings.styleId||null,margins:{preset:settings.margin||'normal',gutter:(GUTTERS.find(x=>x[0]===String(settings.gutter))||GUTTERS[0])[2]},output:{numbering:!!settings.numbering,header:settings.header||'',footer:settings.footer||'',color:settings.mono?'mono':'color'}}}
function validEngineResult(r){return !!(r&&r.contract===CONTRACT_VERSION&&Number.isInteger(r.pageCount)&&r.pageCount>=0&&Array.isArray(r.pages)&&Array.isArray(r.warnings)&&Array.isArray(r.errors)&&(r.pdf==null||typeof r.pdf==='object'))}

const api={LIMITS,SIZE_CHOICES,BASE_DESIGNS,FONT_PT,LEADING,TRACKING,MARGINS,GUTTERS,PT_MM,normalizeText,checkInput,checkFile,extractText,paginate,typography,sizeOf,applySettings,styleTextBlock,textPage,mainTextBlock,parseRange,outputPlan,planSummary,CONTRACT_VERSION,registerEngine,availableEngines,validAdapter,engineInput,validEngineResult,clone};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBQuickPrint=api;
})(typeof globalThis!=='undefined'?globalThis:this);
