/* PA-SIGNATURE-DESIGN-ASSET-IMPORT-01 Phase B: the common design package format jdp/1 (CANDIDATE, not frozen).
   Pure data and pure functions: vocabulary, validation, content hash, combination rules. No storage, no DOM. */
(function(root){
'use strict';
const FORMAT='jdp/1',STAGE='candidate',NO_VERSION='0.0.0-undeclared';
const LIMITS=Object.freeze({json:8*1024*1024,designs:500,settings:400,depth:40,nodes:200000,text:400,free:200000});
/* setting vocabulary: every studio's own names are translated to these. t: num|color|font|text|bool */
const n=(unit,min,max)=>({t:'num',unit,min,max}),C={t:'color'},F={t:'font'},T={t:'text'},B={t:'bool'};
const SETTINGS=Object.freeze({
 'page.trim.width':n('mm',50,600),'page.trim.height':n('mm',50,600),'page.margin.inner':n('mm',0,120),'page.margin.outer':n('mm',0,120),'page.margin.top':n('mm',0,120),'page.margin.bottom':n('mm',0,120),'page.mirror':B,
 'grid.columns':T,'grid.units':n('',1,24),'grid.gap':n('mm',0,40),'grid.rail':n('%',0,60),'grid.notes':n('%',0,80),'grid.baseline':n('pt',4,60),'grid.measure':n('%',30,100),'structure.layout':T,
 'type.body.font':F,'type.body.size':n('pt',4,40),'type.body.leading':n('',.9,4),'type.body.tracking':n('em',-.2,.5),'type.body.indent':n('em',0,8),'type.body.gap':n('pt',0,80),'type.body.align':T,'type.body.break':T,'type.body.first':T,
 'type.heading.font':F,'type.heading.size':n('pt',4,120),'type.heading.ratio':n('',1,2.5),'type.note.font':F,'type.note.size':n('pt',4,20),'type.latin.font':F,'type.hebrew.font':F,'type.hebrew.scale':n('%',50,300),'type.hebrew.size':n('pt',4,60),'type.greek.font':F,'type.greek.scale':n('%',50,300),'type.greek.size':n('pt',4,60),
 'color.paper':C,'color.ink':C,'color.accent':C,'color.accent2':C,'color.heading':C,'color.subheading':C,'color.note':C,'color.original':C,'color.crossref':C,'color.quote':C,'color.rule':C,'color.table':C,'color.map':C,'color.caption':C,'color.folio':C,'color.muted':C,
 'cover.color.background':C,'cover.color.title':C,'cover.color.subtitle':C,'cover.color.spine':C,'cover.color.primary':C,'cover.color.accent':C,'cover.color.text':C,'cover.color.muted':C,'cover.fontpair':T,'cover.artwork':T,
 'note.placement':T,'note.style':T,'quote.style':T,'section.break':T,'folio.position':T,'opener.drop':n('mm',0,200),'opener.dropcap':T,'opener.variant':T,'plate.mode':T,'plate.art':T});
/* kind: owns = the settings this kind decides when designs are combined; core = at least one must reach the engine, or it is preview only */
const K=(label,owns,core,extra)=>Object.freeze({label,owns,core,...extra});
const KINDS=Object.freeze({
 typography:K('타이포그래피',['type.'],['type.body.size','type.body.font','type.body.leading']),
 layout:K('페이지 레이아웃',['page.','grid.','structure.'],['page.margin.inner','page.trim.width']),
 color:K('색상과 배색',['color.'],['color.ink','color.accent','color.heading']),
 cover:K('표지',['cover.'],['cover.color.background']),
 'chapter-opening':K('장별 도입',['opener.','plate.'],['opener.variant']),
 annotation:K('학술 주석',['note.','color.note','color.crossref'],['note.placement']),
 interior:K('본문 내지',[],['type.body.size','page.margin.inner']),
 literary:K('문학과 에세이',['quote.','section.'],['type.body.size','type.body.font']),
 poetry:K('시집',[],['type.body.size']),
 reading:K('독서형 본문',[],['structure.layout']),
 scholar:K('원어·성경 연구서',[],['page.margin.inner','color.ink']),
 cartography:K('지도',['color.map'],[],{ceiling:'PREVIEW_ONLY',why:'지도 그림은 코드로 그려지고 지리 자료가 검증되지 않았습니다'}),
 signature:K('통합 시그니처',[],['type.body.size','page.margin.inner','color.ink','color.accent']),
 other:K('분류 전',[],[],{ceiling:'UNSUPPORTED',why:'이 디자인을 읽는 어댑터가 아직 없습니다'})});
const BAD=new Set(['__proto__','constructor','prototype']);
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
/* copies plain JSON within the limits; refuses names that could touch object prototypes */
function plain(v,st={n:0},d=0){if(d>LIMITS.depth)throw Error('자료가 너무 깊게 중첩되었습니다');if(++st.n>LIMITS.nodes)throw Error('자료가 너무 많습니다');
 if(v===null||typeof v==='boolean')return v;if(typeof v==='number'){if(!Number.isFinite(v))throw Error('숫자가 아닌 값이 있습니다');return v}
 if(typeof v==='string'){if(v.length>LIMITS.free)throw Error('글이 너무 깁니다');return v}
 if(Array.isArray(v))return v.map(x=>plain(x,st,d+1));if(typeof v!=='object')throw Error('JSON으로 나타낼 수 없는 값입니다');
 const o={};for(const k of Object.keys(v)){if(BAD.has(k))throw Error('허용하지 않는 이름입니다: '+k);if(v[k]!==undefined)o[k]=plain(v[k],st,d+1)}return o}
const FONT=/^[\p{L}\p{N} ._-]{1,60}$/u,COLOR=/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
/* returns the stored form of one setting, or throws with the reason */
function setting(path,raw){const def=Object.hasOwn(SETTINGS,path)?SETTINGS[path]:null;if(!def)throw Error('모르는 설정입니다: '+path);const v=isObj(raw)?raw.value:raw,unit=isObj(raw)?raw.unit:undefined;
 if(def.t==='num'){if(typeof v!=='number'||!Number.isFinite(v))throw Error(path+': 숫자가 아닙니다');if((unit??'')!==def.unit)throw Error(path+': 단위가 '+(def.unit||'없음')+'이어야 합니다');if(v<def.min||v>def.max)throw Error(path+': 값 '+v+'이(가) 허용 범위('+def.min+'~'+def.max+')를 벗어났습니다');return def.unit?{value:v,unit:def.unit}:{value:v}}
 if(def.t==='color'){if(typeof v!=='string'||!COLOR.test(v))throw Error(path+': 색 값이 아닙니다');return {value:v.toUpperCase()}}
 if(def.t==='font'){const a=Array.isArray(v)?v:[v];if(!a.length||a.length>8||a.some(x=>typeof x!=='string'||!FONT.test(x)))throw Error(path+': 글꼴 이름이 아닙니다');return {value:[...a]}}
 if(def.t==='bool'){if(typeof v!=='boolean')throw Error(path+': 참·거짓 값이 아닙니다');return {value:v}}
 if(typeof v!=='string'||!v.trim()||v.length>LIMITS.text)throw Error(path+': 글 값이 아닙니다');return {value:v}}
const ID=/^[A-Za-z0-9][A-Za-z0-9._-]{1,63}$/,VER=/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]{1,40})?$/;
const text=(v,max)=>typeof v==='string'?v.slice(0,max):'';
/* one design → {design, errors, warnings}. Settings it does not know are kept under `preserved`, never dropped */
function design(x){const errors=[],warnings=[];if(!isObj(x))return {design:null,errors:['디자인 정보가 객체가 아닙니다'],warnings};
 const id=typeof x.id==='string'?x.id:'';if(!ID.test(id))errors.push('디자인 ID가 올바르지 않습니다: '+JSON.stringify(String(x.id)).slice(0,60));
 const at=(id||'?')+': ',nm=isObj(x.name)?x.name:{};const name={ko:text(nm.ko,120),en:text(nm.en,120)};if(!name.ko.trim()&&!name.en.trim())errors.push(at+'이름이 없습니다');
 let version=x.version;if(version==null||version===NO_VERSION)version=NO_VERSION;else if(typeof version!=='string'||!VER.test(version)){errors.push(at+'버전 표기가 올바르지 않습니다');version=NO_VERSION}
 let kind=x.kind;const preserved={};try{Object.assign(preserved,isObj(x.preserved)?plain(x.preserved):{})}catch(e){errors.push(at+e.message)}
 if(typeof kind!=='string'||!kind)errors.push(at+'디자인 유형이 없습니다');else if(!Object.hasOwn(KINDS,kind)){warnings.push(at+'모르는 유형이라 분류 전으로 둡니다: '+kind.slice(0,40));preserved['kind']=kind.slice(0,80);kind='other'}
 const settings={},src=x.settings==null?{}:x.settings;if(!isObj(src))errors.push(at+'settings가 객체가 아닙니다');else{const keys=Object.keys(src);if(keys.length>LIMITS.settings)errors.push(at+'설정이 너무 많습니다');else for(const k of keys.sort()){
   if(!Object.hasOwn(SETTINGS,k)){try{if(BAD.has(k))throw Error('허용하지 않는 이름입니다: '+k);preserved[k]=plain(src[k]);warnings.push(at+'지원하지 않는 설정을 보존했습니다: '+k)}catch(e){errors.push(at+e.message)}continue}
   try{settings[k]=setting(k,src[k])}catch(e){errors.push(at+e.message)}}}
 let components=[],assets=[],uses=[];try{components=plain(Array.isArray(x.components)?x.components:[])}catch(e){errors.push(at+e.message)}
 components=components.filter(c=>{const ok=isObj(c)&&typeof c.use==='string'&&c.use.trim()&&c.use.length<=200;if(!ok)errors.push(at+'컴포넌트 이름이 없습니다');return ok});
 for(const a of Array.isArray(x.assets)?x.assets:[]){if(typeof a==='string'&&a.length<=240)assets.push(a);else errors.push(at+'자산 경로가 올바르지 않습니다')}
 for(const u of Array.isArray(x.uses)?x.uses:[]){if(isObj(u)&&ID.test(u.id||'')&&VER.test(u.version||'')&&/^[0-9a-f]{64}$/.test(u.hash||''))uses.push({id:u.id,version:u.version,hash:u.hash});else errors.push(at+'조합에 쓴 디자인 표시가 올바르지 않습니다')}
 if(kind==='signature'&&!uses.length)errors.push(at+'통합 시그니처에 구성 디자인이 없습니다');
 const d={id,version,kind,name};if(text(x.category,80))d.category=text(x.category,80);if(text(x.description,2000))d.description=text(x.description,2000);
 d.settings=settings;if(components.length)d.components=components;if(assets.length)d.assets=assets;if(uses.length)d.uses=uses;if(Object.keys(preserved).length)d.preserved=preserved;
 if(Array.isArray(x.unread)&&x.unread.length)d.unread=x.unread.filter(u=>typeof u==='string').map(u=>u.slice(0,200));
 return {design:d,errors,warnings}}
/* a package: every design is judged on its own, so one bad design does not hide the others */
function validate(x){const errors=[],warnings=[],designs=[];if(!isObj(x))return {ok:false,errors:['JDP 패키지가 아닙니다'],warnings,pkg:null,designs};
 if(x.format!==FORMAT)errors.push('형식 표시가 '+FORMAT+'이 아닙니다');if(!Array.isArray(x.designs)||!x.designs.length)errors.push('디자인이 없습니다');else if(x.designs.length>LIMITS.designs)errors.push('디자인이 너무 많습니다');
 if(errors.length)return {ok:false,errors,warnings,pkg:null,designs};
 const seen=new Set();for(const r of x.designs){const q=design(r);if(q.design&&!q.errors.length){const k=q.design.id+'@'+q.design.version;if(seen.has(k))q.errors.push(q.design.id+': 같은 파일 안에 ID와 버전이 겹칩니다');seen.add(k)}warnings.push(...q.warnings);designs.push(q)}
 const pkg={format:FORMAT,stage:STAGE};try{if(isObj(x.source))pkg.source=plain(x.source);if(isObj(x.shared)&&Object.keys(x.shared).length)pkg.shared=plain(x.shared);if(isObj(x.sample))pkg.sample={status:'DEMO',data:plain(x.sample.data??null)};
  /* a file cannot verify its own rights: whatever it claims is kept as a claim */
  pkg.rights=(Array.isArray(x.rights)?x.rights:[]).filter(isObj).map(r=>({for:text(r.for,200),declared:text(r.declared??r.license,2000),...(r.status&&r.status!=='UNVERIFIED'?{declaredStatus:text(String(r.status),60)}:r.declaredStatus?{declaredStatus:text(r.declaredStatus,60)}:{}),status:'UNVERIFIED'}));
  pkg.assets=(Array.isArray(x.assets)?x.assets:[]).map(a=>{if(!isObj(a)||typeof a.path!=='string'||!/^[0-9a-f]{64}$/.test(a.sha256||''))throw Error('자산 목록에 경로나 SHA-256이 없습니다');return {path:a.path,sha256:a.sha256,...(text(a.role,60)?{role:text(a.role,60)}:{})}})}catch(e){errors.push(e.message)}
 pkg.designs=designs.filter(q=>q.design&&!q.errors.length).map(q=>q.design);return {ok:!errors.length&&pkg.designs.length===designs.length,errors,warnings,pkg:errors.length?null:pkg,designs}}
const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':isObj(v)?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v);
async function sha256(data){const u=typeof data==='string'?new TextEncoder().encode(data):data;const c=root.crypto||require('crypto').webcrypto;return [...new Uint8Array(await c.subtle.digest('SHA-256',u))].map(b=>b.toString(16).padStart(2,'0')).join('')}
/* identity of what a design looks like: version, category and description are left out so a re-export compares equal */
const contentHash=d=>sha256(canonical({id:d.id,kind:d.kind,name:d.name,settings:d.settings,components:d.components||[],assets:d.assets||[],uses:d.uses||[],preserved:d.preserved||{}}));
const stringify=pkg=>JSON.stringify(pkg,null,1);
/* combination: the kind that owns a setting decides it; when no single owner exists and values differ, a person must choose */
function combine(designs,picks={}){const settings={},from={},overridden=[],conflicts=[];const paths=[...new Set(designs.flatMap(d=>Object.keys(d.settings)))].sort();
 for(const p of paths){const have=designs.filter(d=>Object.hasOwn(d.settings,p));const owners=have.filter(d=>(KINDS[d.kind]?.owns||[]).some(o=>p.startsWith(o)));const same=new Set(have.map(d=>canonical(d.settings[p]))).size===1;
  let win=null;if(Object.hasOwn(picks,p)){win=have.find(d=>d.id===picks[p]);if(!win)throw Error(p+': 고른 디자인에 이 설정이 없습니다')}else if(have.length===1||same)win=have[0];else if(owners.length===1)win=owners[0];
  if(!win){conflicts.push({path:p,options:have.map(d=>({id:d.id,value:clone(d.settings[p])}))});continue}
  settings[p]=clone(win.settings[p]);from[p]=win.id;for(const d of have)if(d!==win&&canonical(d.settings[p])!==canonical(win.settings[p]))overridden.push({path:p,id:d.id,value:clone(d.settings[p]),by:win.id})}
 return {settings,from,overridden,conflicts}}
async function signature({id,version='1.0.0',name,designs,picks}){const r=combine(designs,picks);if(r.conflicts.length)throw Error('먼저 고를 설정이 있습니다: '+r.conflicts.map(c=>c.path).join(', '));
 const uses=[];for(const d of designs)uses.push({id:d.id,version:d.version,hash:await contentHash(d)});
 const preserved={};for(const d of designs)if(d.preserved)preserved[d.id]=clone(d.preserved);const q=design({id,version,kind:'signature',name,settings:r.settings,uses,preserved,components:designs.flatMap(d=>clone(d.components||[])),assets:[...new Set(designs.flatMap(d=>d.assets||[]))],unread:designs.flatMap(d=>(d.unread||[]).map(u=>d.id+': '+u))});if(q.errors.length)throw Error(q.errors.join('\n'));return {design:q.design,from:r.from,overridden:r.overridden}}
const api={FORMAT,STAGE,NO_VERSION,LIMITS,SETTINGS,KINDS,plain,setting,design,validate,canonical,sha256,contentHash,stringify,combine,signature};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PADesignJdp=api;
})(typeof globalThis!=='undefined'?globalThis:this);
