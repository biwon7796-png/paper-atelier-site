'use strict';
/* PA-TEMPLATE-DECOR-THEMES-01: ready-made decoration sets for templates.
   A theme = background (built-in library paper asset, cover) + a few ornaments placed behind the content + accent colour,
   with separate choices for portrait and landscape sheets. Applied once when a new work is created from a template;
   everything stays editable afterwards. Uses only approved built-in library assets (looked up by id prefix). */
(function(root){
const T=(id,name,accent,p,l)=>Object.freeze({id,name,accent,p:Object.freeze(p),l:Object.freeze(l)});
const THEMES=Object.freeze([
 T('rose','로즈 가든','#b5606f',{bg:'lib-pa-cpt-022'},{bg:'lib-pa-cpt-024'}),
 T('hydrangea','수국 수채화','#9a5f93',{bg:'lib-pa-cpt-021'},{bg:'lib-pa-cpt-018'}),
 T('gold','골드 클래식','#9a7a45',{bg:'lib-jda-tex-000001',frame:{id:'frame-double',color:'#b08d57'}},{bg:'lib-pa-cpt-017'}),
 T('sage','세이지 린넨','#5f7d68',{bg:'lib-pa-cpt-016'},{bg:'lib-pa-cpt-006',orn:[{a:'lib-jda-bot-000005',at:'tr',size:16}]}),
 T('emboss','순백 양각','#6f7d8c',{bg:'lib-pa-cpt-014'},{bg:'lib-pa-cpt-028'}),
 T('moon','달빛 구름','#6a6db0',{bg:'lib-pa-cpt-023'},{bg:'lib-pa-cpt-010'}),
 T('hanji','한지 매화','#a8423f',{bg:'lib-jda-tex-000003',orn:[{a:'lib-jda-kor-000001',at:'tr',size:46}]},{bg:'lib-pa-cpt-013'}),
 T('grace','은혜 · 백합과 십자가','#6f7f5a',{bg:'lib-jda-tex-000001',orn:[{a:'lib-jda-sac-000001',at:'bl',size:30}]},{bg:'lib-pa-cpt-025'}),
 T('christmas','성탄 호랑가시','#8c2f2f',{bg:'lib-jda-tex-000001',orn:[{a:'lib-jda-nat-000001',at:'tr',size:48}]},{bg:'lib-pa-cpt-026'}),
 T('daisy','데이지 깅엄','#b88a1c',{bg:'lib-jda-tex-000001',orn:[{a:'lib-jda-bot-000006',at:'br',size:26}]},{bg:'lib-pa-cpt-019'})
]);
/* recommended theme per product (falls back by category) */
const BY_PRODUCT={note:'sage',planner:'sage',letter:'rose',card:'hydrangea',envelope:'rose',postcard:'moon',
 worksheet:'sage','reading-log':'sage',habit:'daisy','reading-plan':'grace','binder-index':'sage',divider:'sage',
 'prayer-card':'grace','encourage-card':'hydrangea','gift-tag':'rose',invitation:'gold',
 namecard:'emboss',ticket:'gold',poster:'emboss',flyer:'emboss',notice:'emboss',tent:'emboss',brochure:'sage',bulletin:'grace',program:'grace',newsletter:'sage',
 bookmark:'hanji','word-card':'grace','study-card':'sage','memory-card':'moon',exlibris:'gold',label:'daisy',sticker:'daisy',
 'pledge-card':'emboss',award:'gold',completion:'gold',thanks:'rose',appointment:'gold',certificate:'gold'};
const BY_LAYOUT={'letter-a5':'rose','card-a6-half':'hydrangea','envelope-c6':'rose',postcard:'moon'};
const get=id=>THEMES.find(t=>t.id===id)||null;
function recommend(productId,layoutId){return BY_PRODUCT[productId]||BY_LAYOUT[layoutId]||(layoutId?'emboss':'sage')}
function store(){return root.NBAssetStore||null}
function resolve(prefix){const S=store();if(!S)return null;return S.list({hidden:true}).find(a=>a.id===prefix||a.id.startsWith(prefix+'-'))||null}
function variant(t,w,h){return h>=w?t.p:t.l}
/* keep the template's own frame ornaments (e.g. the gold certificate frame) for this theme and orientation */
function keepsFrame(id,w,h){const t=get(id);return !!(t&&variant(t,w,h).legacy)}
const hasFrame=p=>p.blocks.some(q=>q.decoration&&root.NBDecoration&&root.NBDecoration.get(q.decoration.id)?.category==='frame');
/* thumbnail URL of the background for previews */
function previewURL(id,w=148,h=210){const t=get(id);if(!t)return '';const m=resolve(variant(t,w,h).bg),S=store();return m&&S?S.url(m.id)||'':''}
/* placement in % of the content box (same rule as the design library presets) */
function box(aspect,cw,ch,at,size){
 let w=size,hh=w*cw/aspect/ch;if(hh>size*1.6){hh=size*1.6;w=hh*ch*aspect/cw}
 const X={l:0,c:(100-w)/2,r:100-w},Y={t:0,c:(100-hh)/2,b:100-hh},map={tl:['l','t'],tr:['r','t'],bl:['l','b'],br:['r','b'],tc:['c','t'],bc:['c','b']},[hx,vy]=map[at]||map.br;
 return {x:X[hx],y:Y[vy],w,h:hh};
}
/* apply to a binder object in place; returns a short report */
function apply(b,themeId,makeId){
 const t=get(themeId);if(!t||!b||!Array.isArray(b.pages))return {applied:false};
 let W=Number(b.width)||148,H=Number(b.height)||210;if(b.orientation==='landscape'&&W<H)[W,H]=[H,W];else if(b.orientation==='portrait'&&W>H)[W,H]=[H,W];const v=variant(t,W,H),bg=resolve(v.bg);
 const cw=W-(Number(b.ml)||0)-(Number(b.mr)||0),ch=H-(Number(b.mt)||0)-(Number(b.mb)||0);
 const orn=(v.orn||[]).map(o=>({o,m:resolve(o.a)})).filter(x=>x.m);let placed=0;
 for(const p of b.pages){
  if(bg)p.paperAsset={id:bg.id,opacity:1,fit:'cover',posX:50,posY:50};
  if(!hasFrame(p))for(const {o,m} of orn){if(p.blocks.length>=500)break;p.blocks.unshift({id:makeId(),type:'asset',...box(m.width/m.height,cw,ch,o.at,o.size),label:'',text:'',font:3.5,asset:{id:m.id},angle:o.angle||0,opacity:o.opacity??1});placed++}
  const D=root.NBDecoration;if(v.frame&&D&&!hasFrame(p)&&p.blocks.length<500){try{const q=D.create(v.frame.id,makeId,[cw,ch],p);if(q){q.decoration.color=v.frame.color;p.blocks.unshift(q);placed++}}catch{}}
  if(/^#[0-9a-f]{6}$/i.test(t.accent))p.accent=t.accent;
 }
 return {applied:!!bg||placed>0,background:bg?.name||'',ornaments:placed};
}
const api={THEMES,get,recommend,resolve,variant,keepsFrame,previewURL,apply,box};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
root.NBDecorThemes=api;
})(typeof window!=='undefined'?window:globalThis);
