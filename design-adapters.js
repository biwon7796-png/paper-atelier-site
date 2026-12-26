/* PA-SIGNATURE-DESIGN-ASSET-IMPORT-01 Phase B: studio adapters. Each one only DESCRIBES how a studio names things;
   the reading, preserving and checking below is shared. A new studio = one register({...}) call, no engine change. */
(function(root){
'use strict';
const J=()=>root.PADesignJdp||require('./design-jdp.js');
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const list=[];
/* ---- value translators: return a setting value, or undefined to keep the original under `preserved` ---- */
const unit=(v,u)=>{if(typeof v==='number')return v;const m=typeof v==='string'&&/^\s*(-?\d+(?:\.\d+)?)\s*([a-z%]*)\s*$/i.exec(v);return m&&(m[2]===''||m[2]===u)?Number(m[1]):undefined};
const num=u=>v=>{const x=unit(v,u);return x===undefined?undefined:u?{value:x,unit:u}:{value:x}};
const mm=num('mm'),pt=num('pt'),em=num('em'),pc=num('%'),ratio=num(''),raw=v=>typeof v==='string'&&v.trim()||typeof v==='boolean'?{value:v}:undefined,color=v=>typeof v==='string'&&/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v)?{value:v}:undefined;
const words=v=>typeof v==='number'?{value:String(v)}:raw(v);
/* "'Noto Serif KR', Georgia, serif" → ["Noto Serif KR","Georgia"]; notes in brackets are not part of a name */
const GENERIC=/^(serif|sans-serif|monospace|cursive|fantasy|system-ui)$/i;
const fonts=v=>{if(typeof v!=='string')return undefined;const a=v.replace(/\([^)]*\)/g,'').split(',').map(x=>x.trim().replace(/^['"]|['"]$/g,'').trim()).filter(x=>x&&!GENERIC.test(x));return a.length&&a.every(x=>/^[\p{L}\p{N} ._-]{1,60}$/u.test(x))?{value:a}:undefined};
/* "Noto Sans KR 9pt Bold" → font + size. Anything more elaborate stays as written */
const fontLine=(f,s)=>v=>{const m=typeof v==='string'&&/^([A-Za-z][A-Za-z ]*?) (\d+(?:\.\d+)?)pt(?: (?:Bold|Regular|Medium))?$/.exec(v.trim());return m?[[f,{value:[m[1]]}],[s,{value:Number(m[2]),unit:'pt'}]]:undefined};
const META=new Set(['id','design_id','version','ver','nameKo','nameEn','name','category','cat','description','desc','philosophy']);
/* walks one studio record: mapped names become settings, everything else is preserved under its own path */
function convert(def,item,extra={}){const settings={},preserved={},assigned=[];
 const put=(p,s)=>{if(Object.hasOwn(settings,p)&&J().canonical(settings[p])!==J().canonical(s))return false;settings[p]=s;return true};
 const walk=(o,pre,strip)=>{for(const k of Object.keys(o)){if(!pre&&META.has(k))continue;const v=o[k],full=pre?pre+'.'+k:k,key=strip?full.slice(strip.length+1):full;
   const f=Object.hasOwn(def.map,key)?def.map[key]:Object.hasOwn(def.map,full)?def.map[full]:null;
   if(f){const r=typeof f==='function'?f(v):(x=>x&&[[f[0],x]])(f[1](v));if(r&&r.length&&r.every(([p,s])=>put(p,s))){assigned.push(full);continue}preserved[full]=v;continue}
   if(isObj(v)&&!pre&&(def.blocks||[]).includes(k)){walk(v,k,k);continue}
   if(isObj(v)&&Object.keys(v).length){walk(v,full,strip);continue}
   preserved[full]=v}};
 walk(item,'','');const ver=item.version??item.ver??extra.version;
 return {id:item.id??item.design_id,...(ver!=null?{version:ver}:{}),kind:def.kind,name:{ko:String(item.nameKo??''),en:String(item.nameEn??(typeof item.name==='string'?item.name:''))},category:item.category??item.cat,description:item.philosophy??item.desc,settings,...(Object.keys(preserved).length?{preserved}:{})}}
/* studio blocks that are run-time state, not design */
const RUNTIME=/^(STATE|APP_STATE|DEFAULT_PREFS|PREFS|JDP_TABS|Components|PageComponents|MAP_COMPONENTS|SVGS)$/;
const SAMPLE=/^(CONTENT_DATA|DEMO_MANUSCRIPT|MANUSCRIPT_DATA|MANUSCRIPTS|CONTENT_TYPES|SAMPLE_BOOKS|BOOK_DATA|SERIES_DATA|GEO_DATA|FLUID_OVERFLOW_PAGE|STRESS_\w+|demoManuscript|bookData|seriesData|geoData)$/;
const RIGHTS=/^(RIGHTS_MANIFEST|ASSET_MANIFEST|ASSET_REGISTRY|assetRegistry)$/;
function rightsOf(blocks){const out=[];const add=(f,d)=>{if(f)out.push({for:String(f).slice(0,200),declared:String(d??'').slice(0,2000)})};
 const walk=(v,k)=>{if(typeof v==='string')add(k,v);else if(Array.isArray(v))v.forEach(x=>typeof x==='string'?add(x,k):walk(x,k));else if(isObj(v)){const nm=v.family||v.name||v.title||v.id;if(nm)add(nm,[v.license,v.source,v.status,v.classification,v.basis].filter(x=>typeof x==='string').join(' / '));else for(const q of Object.keys(v))walk(v[q],k?k+'.'+q:q)}};
 for(const k of Object.keys(blocks))walk(blocks[k],'');return out}
/* sorts everything that is not a design record: sample text, rights, shared rules */
function rest(blocks,used){const shared={},sample={},rights={};for(const k of Object.keys(blocks)){if(used.has(k)||RUNTIME.test(k)||!/^[A-Za-z]/.test(k))continue;if(SAMPLE.test(k))sample[k]=blocks[k];else if(RIGHTS.test(k)){rights[k]=blocks[k];shared[k]=blocks[k]}else shared[k]=blocks[k]}
 return {shared,sample:Object.keys(sample).length?{status:'DEMO',data:sample}:undefined,rights:rightsOf(rights)}}
const upper=o=>Object.fromEntries(Object.entries(o).filter(([k])=>/^[A-Z][A-Z0-9_]*$/.test(k)||RUNTIME.test(k)));
/* collections: a constant holding N records (HTML), a catalogue {systems:[…]}, a JDP bundle for the one open design, or its token file */
function collection(def){const isId=x=>isObj(x)&&def.id.test(String(x.id??x.design_id??''));
 const find=c=>{if(c.html){const k=c.html[def.list];return k&&Array.isArray(k.value)&&k.value.length&&k.value.every(isId)?{items:k.value,blocks:upper(Object.fromEntries(Object.entries(c.html).filter(([,x])=>x.value!==undefined).map(([n,x])=>[n,x.value]))),used:new Set([def.list]),unread:k.unread}:null}
  const j=c.json;if(!isObj(j))return null;if(Array.isArray(j.systems)&&j.systems.length&&j.systems.every(isId))return {items:j.systems,blocks:j,used:new Set(['systems','brand','collection','trim']),unread:[]};
  for(const b of ['DESIGN_TOKENS','COLOR_TOKENS'])if(isId(j[b]))return {items:[j[b]],blocks:j,used:new Set([b,'packageType','version','generatedAt','readme']),unread:[]};
  return isId(j)?{items:[j],blocks:Object.fromEntries(Object.entries(j).filter(([k])=>SAMPLE.test(k))),used:new Set(),drop:SAMPLE,unread:[]}:null};
 return {name:def.name,kind:def.kind,label:def.label,detect:c=>!!find(c),read(c){const f=find(c);const designs=f.items.map((it,i)=>{let x=def.prepare?def.prepare(it):it;if(f.drop)x=Object.fromEntries(Object.entries(x).filter(([k])=>!f.drop.test(k)));const d=convert(def,x);const pre='['+i+'].',u=f.unread.filter(q=>q.path.startsWith(pre)).map(q=>q.path.slice(pre.length)+' ('+q.why+')');if(u.length)d.unread=u;return d});
  return {designs,...rest(f.blocks,f.used)}}}}
/* one-book editions: a single specification block, no list */
function edition(def){const find=c=>{const blocks=c.html?upper(Object.fromEntries(Object.entries(c.html).filter(([,x])=>x.value!==undefined).map(([n,x])=>[n,x.value]))):null;if(blocks)for(const b of def.specs)if(isObj(blocks[b])&&def.match(blocks[b]))return {spec:blocks[b],blocks,used:new Set([b])};return isObj(c.json)&&def.match(c.json)?{spec:c.json,blocks:{},used:new Set()}:null};
 return {name:def.name,kind:def.kind,label:def.label,detect:c=>!!find(c),read(c){const f=find(c);const d=convert(def,def.prepare(f.spec));const comps=f.blocks[def.components]||f.spec;const names=(comps&&comps.reusableComponents)||f.spec.pageTypes||[];if(names.length)d.components=names.filter(x=>typeof x==='string').map(use=>({use}));return {designs:[d],...rest(f.blocks,f.used)}}}}
function register(a){if(!a||!a.name||typeof a.detect!=='function'||typeof a.read!=='function')throw Error('어댑터 정의가 올바르지 않습니다');if(list.some(x=>x.name===a.name))throw Error('이미 등록된 어댑터입니다: '+a.name);list.push(a);return a}

const MARGIN={mTop:['page.margin.top',mm],mBot:['page.margin.bottom',mm],mIn:['page.margin.inner',mm],mOut:['page.margin.outer',mm]};
register(collection({name:'signature-typography',label:'Signature Typography Studio',kind:'typography',id:/^PA-TY-\d{2,3}$/,list:'TYPO_SYSTEMS',blocks:['defaults','tokens'],map:{
 paper:['color.paper',color],ink:['color.ink',color],accent:['color.accent',color],accentSec:['color.accent2',color],fTitle:['type.heading.font',fonts],fBody:['type.body.font',fonts],fFn:['type.note.font',fonts],fEn:['type.latin.font',fonts],fHeb:['type.hebrew.font',fonts],fGrk:['type.greek.font',fonts],
 size:['type.body.size',pt],lh:['type.body.leading',ratio],ls:['type.body.tracking',em],pg:['type.body.gap',pt],indent:['type.body.indent',em],align:['type.body.align',raw],wb:['type.body.break',raw],scale:['type.heading.ratio',ratio],hebS:['type.hebrew.scale',pc],grkS:['type.greek.scale',pc],cols:['grid.columns',words],measure:['grid.measure',pc],fnStyle:['note.placement',raw],bqStyle:['quote.style',raw]}}));
register(collection({name:'signature-layout',label:'Signature Page Layout Studio',kind:'layout',id:/^PA-LY-\d{2,3}$/,list:'LAYOUT_SYSTEMS',blocks:['defaults','cfg'],map:{...MARGIN,
 cols:['grid.columns',words],gridCols:['grid.units',ratio],railW:['grid.rail',pc],colGap:['grid.gap',mm],botH:['grid.notes',pc],mirror:['page.mirror',raw],basePt:['grid.baseline',pt]}}));
register(collection({name:'signature-color',label:'Signature Color & Harmony Studio',kind:'color',id:/^PA-CL-\d{2,3}$/,list:'COLOR_SYSTEMS',blocks:['tokens'],map:{
 coverBg:['cover.color.background',color],coverTitle:['cover.color.title',color],coverSub:['cover.color.subtitle',color],spineBg:['cover.color.spine',color],paperBg:['color.paper',color],bodyText:['color.ink',color],chapterTitle:['color.heading',color],subTitle:['color.subheading',color],noteText:['color.note',color],origLang:['color.original',color],crossRef:['color.crossref',color],quoteText:['color.quote',color],ruleColor:['color.rule',color],tableAccent:['color.table',color],mapAccent:['color.map',color],captionText:['color.caption',color],folioText:['color.folio',color]}}));
register(collection({name:'signature-cover',label:'Signature Cover Design Collection',kind:'cover',id:/^PA-CV-\d{2,3}$/,list:'COVER_SYSTEMS',blocks:['defaultColors','colors'],map:{
 bg:['cover.color.background',color],primary:['cover.color.primary',color],accent:['cover.color.accent',color],text:['cover.color.text',color],muted:['cover.color.muted',color],defaultFontPair:['cover.fontpair',raw],defaultArtwork:['cover.artwork',raw]}}));
register(collection({name:'signature-interior',label:'Editorial Interior Design',kind:'interior',id:/^PA-ED-\d{2,3}$/,list:'DESIGN_SYSTEMS',blocks:['gridSpec','typography','palette'],
 /* the export repeats the same values as tokens and generated CSS; they stay preserved */
 prepare:x=>({...x,...(Array.isArray(x.palette)?{palette:roles(x.palette)}:{})}),map:{
 marginIn:['page.margin.inner',mm],marginOut:['page.margin.outer',mm],marginTop:['page.margin.top',mm],marginBot:['page.margin.bottom',mm],columns:['structure.layout',raw],heading:fontLine('type.heading.font','type.heading.size'),bodySize:['type.body.size',pt],bodyLeading:['type.body.leading',ratio],footnote:['note.style',raw],background:['color.paper',color],ink:['color.ink',color],accent:['color.accent',color],secondary:['color.accent2',color]}}));
register(collection({name:'signature-literary',label:'Signature Literary & Essay Studio',kind:'literary',id:/^PA-LT-\d{2,3}$/,list:'LITERARY_SYSTEMS',blocks:['defaults','params'],map:{...MARGIN,
 paper:['color.paper',color],accent:['color.accent',color],font:['type.body.font',fonts],size:['type.body.size',pt],lh:['type.body.leading',ratio],ls:['type.body.tracking',em],pg:['type.body.gap',pt],indent:['type.body.indent',em],drop:['opener.dropcap',words],firstP:['type.body.first',raw],bq:['quote.style',raw],sb:['section.break',raw],folio:['folio.position',raw],plateMode:['plate.mode',raw],plateSvg:['plate.art',raw],chDrop:['opener.drop',mm]}}));
register(collection({name:'signature-reading',label:'DeepReading Signature Reading Design Studio',kind:'reading',id:/^PA-DR-\d{2,3}$/,list:'TYPO_READING_SYSTEMS',blocks:['style'],map:{accent:['color.accent',color],layout:['structure.layout',raw],size:['type.body.size',pt],lh:['type.body.leading',ratio]}}));
register(collection({name:'signature-cartography',label:'Signature Cartography Collection',kind:'cartography',id:/^PA-MP-\d{2,3}$/,list:'MAP_SYSTEMS',blocks:['palette','typography'],prepare:x=>({...x,...(Array.isArray(x.palette)?{palette:roles(x.palette)}:{})}),map:{
 ground:['color.paper',color],ink:['color.ink',color],accent:['color.accent',color],secondary:['color.accent2',color],title:fontLine('type.heading.font','type.heading.size'),layoutStructure:['structure.layout',raw]}}));
/* [{name,hex,role}] → {role:hex}; colour names and any repeated role are kept beside it */
function roles(a){const o={},names={};for(const c of a){if(!isObj(c)||typeof c.role!=='string'||typeof c.hex!=='string'||Object.hasOwn(o,c.role))return {list:a};o[c.role]=c.hex;if(c.name)names[c.role]=c.name}return Object.keys(names).length?{...o,colorNames:names}:o}
const B5=(s,key)=>{const t=(s[key]||{})['46b5'];if(!t)return s;const m=t.marginsMm||{inner:t.gutterMm,outer:t.outerMm,top:t.topMm,bottom:t.botMm};return {...s,page:{width:t.widthMm,height:t.heightMm,inner:m.gutter??m.inner,outer:m.outer,top:m.top,bottom:m.bottom}}};
const PAGE={'page.width':['page.trim.width',mm],'page.height':['page.trim.height',mm],'page.inner':['page.margin.inner',mm],'page.outer':['page.margin.outer',mm],'page.top':['page.margin.top',mm],'page.bottom':['page.margin.bottom',mm]};
register(edition({name:'greek-scholar',label:'Greek Scripture Scholar Edition',kind:'scholar',specs:['DESIGN_SPEC_JSON'],components:'ENGINE_SPEC',match:s=>s.id==='PA-SB-GREEK-SCHOLAR-01',prepare:s=>({...B5(s,'trims'),nameKo:s.series,nameEn:s.edition}),map:{...PAGE,'palette.paperPrint':['color.paper',color],'palette.ink':['color.ink',color],'palette.cobalt':['color.accent',color],'palette.terracotta':['color.accent2',color],'typography.polytonicGreek':['type.greek.font',fonts],'typography.koreanBody':['type.body.font',fonts],'typography.greekDefaultPt':['type.greek.size',pt]}}));
register(edition({name:'hebrew-scholar',label:'Hebrew Scripture Scholar Edition',kind:'scholar',specs:['DESIGN_TOKENS'],components:'COMPONENT_SPECS',match:s=>s.id==='PA-SB-HEBREW-SCHOLAR-01',prepare:s=>({...B5(s,'formats'),nameKo:s.series,nameEn:'Hebrew Scripture Scholar Edition'}),map:{...PAGE,'colors.paperPrint':['color.paper',color],'colors.ink':['color.ink',color],'colors.cobalt':['color.accent',color],'colors.terracotta':['color.accent2',color],'typography.hebrew':['type.hebrew.font',fonts],'typography.koreanSerif':['type.body.font',fonts],'typography.koreanSans':['type.heading.font',fonts],'typography.latinSans':['type.latin.font',fonts],'typography.hebrewDefaultPt':['type.hebrew.size',pt]}}));
/* V2 has no ID of its own: this one is assigned by the adapter and says so */
register(edition({name:'b5-scholar-v2',label:'B5 Scholar Edition V2',kind:'scholar',specs:['DESIGN_SPEC_JSON'],components:'-',match:s=>s.schemaVersion==='2.0.0'&&/B5 Scholar Edition/.test(s.edition||''),prepare:s=>{const {pageTypes,schemaVersion,...r}=s;return {...B5(r,'trims'),id:'PA-SB-B5-SCHOLAR',version:schemaVersion,idAssigned:true,nameKo:s.series,nameEn:s.edition}},map:{...PAGE,'tokens.colors.paper':['color.paper',color],'tokens.colors.inkPrimary':['color.ink',color],'tokens.colors.cobalt':['color.accent',color],'tokens.colors.terracotta':['color.accent2',color],'tokens.colors.inkSecondary':['color.note',color],'tokens.typography.serif':['type.body.font',fonts],'tokens.typography.sans':['type.heading.font',fonts],'tokens.typography.hebrew':['type.hebrew.font',fonts],'tokens.typography.scriptureSizePt':['type.body.size',pt],'tokens.typography.scriptureLineHeight':['type.body.leading',ratio],'tokens.typography.footnoteSizePt':['type.note.size',pt]}}));
/* a studio nobody described yet: keep every value, claim nothing */
const UNKNOWN={name:'unknown-collection',kind:'other',label:'어댑터가 없는 디자인 묶음',find:c=>{const good=v=>Array.isArray(v)&&v.length&&v.every(x=>isObj(x)&&/^PA-[A-Z]{2,5}-\d{2,3}$/.test(x.id||'')&&(x.nameKo||x.nameEn));if(c.html){for(const k of Object.keys(c.html))if(good(c.html[k].value))return {key:k,items:c.html[k].value}}else if(isObj(c.json)&&good(c.json.systems))return {key:'systems',items:c.json.systems};return null},
 detect(c){return !!this.find(c)},read(c){const f=this.find(c);return {designs:f.items.map(x=>convert({kind:'other',map:{}},x)),shared:{},rights:[]}}};
const pick=c=>list.find(a=>a.detect(c))||(UNKNOWN.detect(c)?UNKNOWN:null);
const api={register,collection,edition,pick,names:()=>list.map(a=>a.name),all:()=>list.slice(),t:{mm,pt,em,percent:pc,ratio,color,text:raw,words,fonts,fontLine}};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PADesignAdapters=api;
})(typeof globalThis!=='undefined'?globalThis:this);
