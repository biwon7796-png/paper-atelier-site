/* NB-PHASE03-ASSET-LIBRARY-INTEGRATION-01: design asset browsing (search index, filters, facets, colour families)
   and placement presets. Pure functions — used by the gallery panel and by Node tests (performance at 2,000 assets). */
(function(root){
'use strict';
const P=()=>root.NBJdalPackage||(typeof require==='function'?require('./jdal-package.js'):null);
const COLOR_FAMILIES=Object.freeze([['red','빨강'],['orange','주황'],['yellow','노랑'],['green','초록'],['blue','파랑'],['purple','보라'],['pink','분홍'],['brown','갈색'],['gray','회색'],['white','흰색'],['black','검정']]);
function family(hex){
 const n=parseInt(hex.slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn,s=d===0?0:d/(1-Math.abs(2*l-1));
 if(l>.9&&s<.35)return 'white';if(l<.14)return 'black';if(s<.16)return l>.78?'white':'gray';
 let h=d===0?0:mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h=(h*60+360)%360;
 if(h<15||h>=345)return l>.7?'pink':'red';if(h<40)return l<.45?'brown':'orange';if(h<65)return l<.4?'brown':'yellow';if(h<170)return 'green';if(h<255)return 'blue';if(h<290)return 'purple';return 'pink';
}
const lower=s=>String(s||'').toLowerCase();
/* one entry per asset; built once per library change (not per keystroke) */
function buildIndex(assets){
 const J=P();return assets.map(a=>{const j=a.jdal||null,cat=J?J.browseCategory(a):'',cols=j?j.collections:(J&&a.collection&&!String(a.id).startsWith('usr-')?J.COLLECTIONS.filter(([id,l])=>l===a.collection||id.replace(/_/g,' ')===a.collection).map(c=>c[0]):[]);
  const fam=j?[...new Set(j.colors.filter(c=>c.ratio>=.08).map(c=>family(c.hex)))]:[];
  const hay=lower([a.id,a.name,a.collection,(a.tags||[]).join(' '),j&&[j.assetId,j.tags.join(' '),j.mood.join(' '),j.seasonal.join(' '),j.liturgical.join(' '),j.uses.join(' '),j.description,cols.map(c=>J.colLabel(c)).join(' ')].join(' '),J?J.catLabel(cat):''].join(' ')).normalize('NFC');
  return {a,id:a.id,source:String(a.id).startsWith('usr-')?'user':String(a.id).startsWith('jda-')?'official':'builtin',cat,cols,fam,hay,
   transparency:j?j.transparency:null,mood:j?j.mood:[],seasonal:j?j.seasonal:[],uses:j?j.uses:[],added:Date.parse(a.addedAt||j?.approvedAt||'')||0}})
}
/* f: {q, source, collection ('Botanical_Art' or 'my:<name>'), category, color, mood, season, use, transparency ('yes'|'no'), favorites:[ids], favoritesOnly, recent:[ids], recentOnly, sort ('new'|'name'|'recent')} */
function filter(index,f={}){
 const toks=lower(f.q).normalize('NFC').split(/\s+/).filter(Boolean),fav=new Set(f.favorites||[]),rec=f.recent||[],recSet=new Set(rec);
 let out=index.filter(x=>(!f.source||(x.source===f.source||f.source==='official'&&x.source==='builtin'))
  &&(!f.collection||(f.collection.startsWith('my:')?x.source==='user'&&x.a.collection===f.collection.slice(3):x.cols.includes(f.collection)))
  &&(!f.category||x.cat===f.category)&&(!f.color||x.fam.includes(f.color))&&(!f.mood||x.mood.includes(f.mood))&&(!f.season||x.seasonal.includes(f.season))&&(!f.use||x.uses.includes(f.use))
  &&(!f.transparency||x.transparency===(f.transparency==='yes'))&&(!f.favoritesOnly||fav.has(x.id))&&(!f.recentOnly||recSet.has(x.id))&&toks.every(t=>x.hay.includes(t)));
 if(f.sort==='new')out=out.slice().sort((p,q)=>q.added-p.added);
 else if(f.sort==='name')out=out.slice().sort((p,q)=>p.a.name.localeCompare(q.a.name,'ko'));
 else if(f.sort==='recent'||f.recentOnly){const pos=new Map(rec.map((id,i)=>[id,i]));out=out.slice().sort((p,q)=>(pos.get(p.id)??1e9)-(pos.get(q.id)??1e9))}
 return out;
}
/* facets only from metadata that actually exists */
function facets(index){const count=(get)=>{const m=new Map();for(const x of index)for(const v of get(x))m.set(v,(m.get(v)||0)+1);return [...m].sort((a,b)=>b[1]-a[1])};
 const J=P();return {collections:(J?J.COLLECTIONS:[]).map(([id,label])=>[id,label,index.filter(x=>x.cols.includes(id)).length]),
  myCollections:count(x=>x.source==='user'&&x.a.collection?[x.a.collection]:[]),categories:(J?J.CATEGORIES:[]).map(([id,label])=>[id,label,index.filter(x=>x.cat===id).length]),
  colors:count(x=>x.fam),moods:count(x=>x.mood),seasons:count(x=>x.seasonal),uses:count(x=>x.uses),transparencyKnown:index.some(x=>x.transparency!=null)}}
/* placement presets in % of the content box. aspect = image w/h; cw,ch = content box in mm. */
const PRESETS=Object.freeze([['tl','왼쪽 위'],['tr','오른쪽 위'],['bl','왼쪽 아래'],['br','오른쪽 아래'],['tc','상단 중앙'],['bc','하단 중앙'],['center','페이지 중앙'],['full','전체 배경']]);
function place(aspect,cw,ch,preset='center',size){
 const s=size??(preset==='center'?40:28),fit=(maxW,maxH)=>{let w=maxW,h=w*cw/aspect/ch;if(h>maxH){h=maxH;w=h*ch*aspect/cw}return [w,h]};
 if(preset==='full'){const [w,h]=fit(100,100);return {x:(100-w)/2,y:(100-h)/2,w,h}}
 const [w,h]=fit(s,s*1.4),X={l:0,c:(100-w)/2,r:100-w},Y={t:0,c:(100-h)/2,b:100-h};
 const map={tl:['l','t'],tr:['r','t'],bl:['l','b'],br:['r','b'],tc:['c','t'],bc:['c','b'],center:['c','c']},[hx,vy]=map[preset]||map.center;
 return {x:X[hx],y:Y[vy],w,h};
}
/* drop point (fractions of the content box) -> block centred on the point, kept inside the box */
function placeAt(aspect,cw,ch,fx,fy,size=28){const [w,h]=(()=>{let w=size,h=w*cw/aspect/ch;if(h>40){h=40;w=h*ch*aspect/cw}return [w,h]})();return {x:Math.min(100-w,Math.max(0,fx*100-w/2)),y:Math.min(100-h,Math.max(0,fy*100-h/2)),w,h}}
const api={COLOR_FAMILIES,family,buildIndex,filter,facets,PRESETS,place,placeAt};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBAssetBrowse=api;
})(typeof globalThis!=='undefined'?globalThis:this);
