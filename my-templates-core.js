/* NB-PHASE05-MY-TEMPLATES-01: personal templates (pure data, testable in Node).
   Storage: studio.templates inside the existing 'notebinder-studio-v2' key (no new storage key).
   Kinds: design (implemented) · typeset · composite (reserved for NB-AUTOLAYOUT-ENGINE-01 / NB-PRO-TEMPLATE-LIBRARY-01).
   Reserved kinds are kept and backed up but never created, listed for use or instantiated here.
   A template owns a deep copy of the binder; a work created from it gets another deep copy, so the two never share objects.
   Personal templates are always private (visibility 'private'); there is no publish path in the app. */
(function(root){
'use strict';
const SCHEMA=1,FORMAT='notebinder-my-templates',FORMAT_VERSION=1,LIMIT=200;
const KINDS=Object.freeze({design:{label:'디자인 템플릿',supported:true},typeset:{label:'전문 조판 템플릿',supported:false},composite:{label:'복합 제작 템플릿',supported:false}});
const CATEGORIES=Object.freeze([['note','노트'],['planner','플래너 바인더'],['letter','편지지'],['card','카드'],['envelope','봉투'],['postcard','엽서'],['other','기타']]);
const CAT_IDS=CATEGORIES.map(c=>c[0]);
const clone=x=>JSON.parse(JSON.stringify(x));
const str=(v,max)=>typeof v==='string'&&v.length<=max;
const iso=v=>typeof v==='string'&&v.length<=40&&!Number.isNaN(Date.parse(v));
const idOK=v=>typeof v==='string'&&/^tpl-[a-z0-9-]{4,60}$/.test(v);
function cleanTags(tags){const src=Array.isArray(tags)?tags:String(tags||'').split(/[,#\n]/);const out=[];for(const t of src){const v=String(t).trim().replace(/\s+/g,' ').slice(0,30);if(v&&!out.includes(v))out.push(v);if(out.length>=12)break}return out}
const validTags=t=>Array.isArray(t)&&t.length<=12&&t.every(x=>typeof x==='string'&&x.trim()&&x.length<=30);
const validPreview=p=>!!(p&&Number.isFinite(p.w)&&Number.isFinite(p.h)&&p.w>0&&p.h>0&&str(p.bg||'',20)&&str(p.accent||'',20)&&Array.isArray(p.blocks)&&p.blocks.length<=80&&p.blocks.every(b=>Array.isArray(b)&&b.length===5&&b.slice(0,4).every(Number.isFinite)&&typeof b[4]==='string'&&b[4].length<=12)&&(p.pages==null||Number.isInteger(p.pages)));
const validAssetRef=a=>!!(a&&str(a.id,100)&&a.id&&['user','official','builtin'].includes(a.source)&&(a.version==null||str(a.version,20))&&(a.sha256==null||/^[0-9a-f]{64}$/.test(a.sha256))&&str(a.status||'',20)&&str(a.rights||'',40)&&(a.commercial==null||str(a.commercial,40))&&(a.missing==null||typeof a.missing==='boolean'));
/* Structural check shared by every kind. Unknown future kinds are accepted (kept, not used) so an older app never blocks the workspace. */
function validBase(t){return !!(t&&idOK(t.id)&&Number.isInteger(t.schema)&&t.schema>=1&&typeof t.kind==='string'&&/^[a-z-]{2,30}$/.test(t.kind)&&str(t.name,80)&&t.name.trim()&&str(t.description||'',500)&&(t.category==null||str(t.category,30))&&validTags(t.tags||[])&&typeof t.favorite==='boolean'&&t.visibility==='private'&&t.official!==true&&iso(t.created)&&iso(t.updated)&&(t.preview==null||validPreview(t.preview))&&Array.isArray(t.assets||[])&&(t.assets||[]).length<=500&&(t.assets||[]).every(validAssetRef)&&t.origin&&typeof t.origin==='object'&&t.origin.type==='user'&&t.content&&typeof t.content==='object')}
/* validBinder: the app's own binder validator (app.js valid). */
function validTemplate(t,validBinder){if(!validBase(t))return false;if(t.kind==='design')return t.schema===SCHEMA&&CAT_IDS.includes(t.category)&&typeof validBinder==='function'&&validBinder(t.content.binder);return true}
function validList(list,validBinder){return Array.isArray(list)&&list.length<=LIMIT*2&&list.every(t=>validTemplate(t,validBinder))&&new Set(list.map(t=>t.id)).size===list.length}
const supported=t=>!!(t&&KINDS[t.kind]&&KINDS[t.kind].supported);

/* ---------- snapshots ---------- */
function binderSnapshot(binder){const b=clone(binder);delete b.projectId;b.custom=[];return b}
function guessCategory(binder){const ids=new Set((binder?.pages||[]).map(p=>p.template));const tags=(binder?.pages||[]).map(p=>p.layout||p.letterCard||'').join(' ');
 if(/envelope/.test(tags))return 'envelope';if(/postcard/.test(tags))return 'postcard';if(/card/.test(tags))return 'card';if(/letter/.test(tags))return 'letter';
 if(['weekly','monthly','daily','calendar','todo','study'].some(x=>ids.has(x)))return 'planner';return 'note'}
const TYPE_CODE={text:'t',lines:'l',box:'b',check:'c',grid:'g',dots:'d',calendar:'k',table:'tb',shape:'s',image:'i',link:'a',asset:'as'};
function makePreview(binder){const p=(binder.pages||[]).find(x=>x.id===binder.active)||binder.pages[0];const land=binder.orientation==='landscape';const w=land?Math.max(binder.width,binder.height):Math.min(binder.width,binder.height),h=land?Math.min(binder.width,binder.height):Math.max(binder.width,binder.height);
 const r=v=>Math.round(v*10)/10;return {w:r(w),h:r(h),bg:String(p.background||(p.mood&&p.mood.paper)||'#ffffff').slice(0,20),accent:String(p.accent||'#315f8c').slice(0,20),pages:binder.pages.length,blocks:(p.blocks||[]).filter(b=>!b.hidden).slice(0,80).map(b=>[r(b.x),r(b.y),r(b.w),r(b.h),b.decoration?'dec':(TYPE_CODE[b.type]||'b')])}}
/* getAsset(id) → asset meta or null (NBAssetStore.get in the browser). */
function assetRefs(binder,getAsset){const ids=new Set();for(const p of binder.pages||[]){if(p.paperAsset&&p.paperAsset.id)ids.add(p.paperAsset.id);if(p.ink&&p.ink.L)for(const id of (root.NBInk||require('./ink-core.js')).assets(p.ink))ids.add(id);for(const b of p.blocks||[])if(b.type==='asset'&&b.asset&&b.asset.id)ids.add(b.asset.id)}
 const out=[];for(const id of ids){const m=typeof getAsset==='function'?getAsset(id):null;const source=String(id).startsWith('usr-')?'user':String(id).startsWith('jda-')?'official':'builtin';
  const ref={id:String(id).slice(0,100),source,version:m&&m.jdal&&m.jdal.version?String(m.jdal.version):null,sha256:m&&/^[0-9a-f]{64}$/.test(m.sha256||'')?m.sha256:null,status:m?String(m.status||''):'',rights:source==='official'?String(m&&m.jdal&&m.jdal.rights||'UNVERIFIED'):source==='user'?String(m&&m.license&&m.license.type||'unknown'):'builtin',commercial:source==='official'&&m&&m.jdal&&m.jdal.commercial?String(m.jdal.commercial):null};
  if(!m)ref.missing=true;out.push(ref)}return out}
/* Rights summary for display. Personal templates stay private whatever this says; it never unlocks publishing. */
function rightsSummary(t){const a=t.assets||[];const unverified=a.filter(x=>x.source==='official'&&x.rights!=='VERIFIED'||x.source==='user'&&x.status!=='approved'||x.missing);return {total:a.length,official:a.filter(x=>x.source==='official').length,user:a.filter(x=>x.source==='user').length,unverified:unverified.length,personalOnly:a.some(x=>x.source==='user')||unverified.length>0}}

/* ---------- operations (return new objects; never mutate inputs) ---------- */
function create(binder,info,{uid,now=new Date().toISOString(),getAsset}={}){
 const kind=info&&info.kind||'design';if(kind!=='design')throw Error((KINDS[kind]?KINDS[kind].label:'이 유형')+'은 아직 지원하지 않습니다.');
 const name=String(info&&info.name||'').trim().slice(0,80);if(!name)throw Error('템플릿 이름을 입력해 주세요.');
 const content={binder:binderSnapshot(binder)};
 return {id:'tpl-'+uid(),schema:SCHEMA,kind:'design',name,description:String(info.description||'').trim().slice(0,500),category:CAT_IDS.includes(info.category)?info.category:guessCategory(binder),tags:cleanTags(info.tags),favorite:!!info.favorite,visibility:'private',
  origin:{type:'user',fromProject:typeof binder.projectId==='string'?binder.projectId.slice(0,80):'',fromTemplate:info.fromTemplate?String(info.fromTemplate).slice(0,80):''},created:now,updated:now,preview:makePreview(content.binder),assets:assetRefs(content.binder,getAsset),content};
}
function updateMeta(t,patch,now=new Date().toISOString()){const n=clone(t);if(patch.name!=null){const v=String(patch.name).trim().slice(0,80);if(!v)throw Error('템플릿 이름을 입력해 주세요.');n.name=v}
 if(patch.description!=null)n.description=String(patch.description).trim().slice(0,500);if(patch.category!=null&&CAT_IDS.includes(patch.category))n.category=patch.category;if(patch.tags!=null)n.tags=cleanTags(patch.tags);if(patch.favorite!=null)n.favorite=!!patch.favorite;n.updated=now;return n}
/* replace the stored design with a new binder (수정: 현재 작업 내용으로 덮어쓰기) */
function replaceContent(t,binder,{now=new Date().toISOString(),getAsset}={}){if(!supported(t))throw Error('지원하지 않는 템플릿 유형입니다.');const n=clone(t);n.content={binder:binderSnapshot(binder)};n.preview=makePreview(n.content.binder);n.assets=assetRefs(n.content.binder,getAsset);n.updated=now;return n}
function duplicate(t,{uid,now=new Date().toISOString()}={}){const n=clone(t);n.id='tpl-'+uid();n.name=(t.name+' 복사본').slice(0,80);n.favorite=false;n.created=n.updated=now;n.origin={...n.origin,fromTemplate:t.id};return n}
function toggleFavorite(t,now=new Date().toISOString()){return updateMeta(t,{favorite:!t.favorite},now)}
/* new work: a fresh deep copy with a new project id; the template is not touched */
function instantiate(t,{uid,name}={}){if(!supported(t))throw Error('지원하지 않는 템플릿 유형입니다.');const b=clone(t.content.binder);b.projectId=uid();b.name=String(name||t.name).slice(0,120);if(!b.pages.some(p=>p.id===b.active))b.active=b.pages[0].id;return b}
/* list helpers */
function usable(list){return (list||[]).filter(supported)}
function sorted(list){return usable(list).slice().sort((a,b)=>(b.favorite-a.favorite)||String(b.updated).localeCompare(String(a.updated)))}
function search(list,q,category){const s=String(q||'').trim().toLowerCase();return sorted(list).filter(t=>(!category||category==='all'||t.category===category)&&(!s||[t.name,t.description,...(t.tags||[])].join(' ').toLowerCase().includes(s)))}
function forProduct(list,productId){return sorted(list).filter(t=>t.category===productId)}

/* ---------- backup / restore ---------- */
function exportPack(list,now=new Date().toISOString()){return {format:FORMAT,version:FORMAT_VERSION,exported:now,visibility:'private',templates:clone(list||[])}}
/* merge: incoming templates are added; an id already present gets a new id (nothing existing is overwritten). */
function importPack(pack,existing,{uid,validBinder,now=new Date().toISOString()}={}){
 if(!pack||pack.format!==FORMAT||pack.version!==FORMAT_VERSION||!Array.isArray(pack.templates))throw Error('올바른 개인 템플릿 백업 파일이 아닙니다.');
 const list=clone(existing||[]),ids=new Set(list.map(t=>t.id));let added=0,skipped=0;
 for(const raw of pack.templates){const t=clone(raw);if(t&&t.visibility!=='private')t.visibility='private';if(t)delete t.official;if(!validTemplate(t,validBinder)){skipped++;continue}
  if(list.length>=LIMIT*2){skipped++;continue}if(ids.has(t.id)){t.id='tpl-'+uid();t.origin={...t.origin,restoredAt:now}}ids.add(t.id);list.push(t);added++}
 return {list,added,skipped};
}
const api={SCHEMA,FORMAT,FORMAT_VERSION,LIMIT,KINDS,CATEGORIES,validTemplate,validList,supported,create,updateMeta,replaceContent,duplicate,toggleFavorite,instantiate,usable,sorted,search,forProduct,makePreview,assetRefs,rightsSummary,guessCategory,cleanTags,exportPack,importPack,binderSnapshot};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBMyTemplates=api;
})(typeof globalThis!=='undefined'?globalThis:this);
