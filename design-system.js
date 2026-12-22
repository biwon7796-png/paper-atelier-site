/* NB-DESIGN-SYSTEM-RENEWAL-01: separates the Legacy design system (Phase02 code-drawn designs) from the renewal design system.
   Legacy items stay fully renderable and editable for existing work; they are hidden from new-creation libraries unless the
   user opens the Legacy archive. Nothing is deleted. Loaded before app.js. */
(function(root){
'use strict';
const D=root.NBDecoration||(typeof require==='function'?require('./decorations.js'):null);
const M=root.NBMood||(typeof require==='function'?require('./mood-presets.js'):null);
/* functional (non-aesthetic) elements that remain in the default library */
const FUNCTIONAL_DECORATIONS=Object.freeze(['fold-v','fold-h']);
const LEGACY=Object.freeze({
 label:'Legacy 디자인 v1 (Phase02, 2026-12)',
 decorations:Object.freeze(D.catalog.map(x=>x.id).filter(id=>!FUNCTIONAL_DECORATIONS.includes(id))),
 moods:Object.freeze(M.presets.map(p=>p.id)),
 palettes:Object.freeze(['dawn','lavender','olive','terracotta','rose','sea','autumn','forest','gold','ink','peach','celadon']),
 pairings:Object.freeze(['calm','formal','classic','soft','warm','diary','bright']),
 collections:Object.freeze(['gold-wedding','rose-gold-thanks','silver-christmas','vintage-letter','pearl-celebration','watercolor-garden','starlight-night','hanji-seal','emboss-minimal','classic-library']),
 seals:Object.freeze(['seal-wax','seal-monogram','seal-stamp-round','seal-stamp-square']),
 textures:Object.freeze(['cotton','linen','vintage','watercolor','hanji','pearl']),
 finishes:Object.freeze(['gold','silver','rose','pearl','glitter','emboss','deboss'])
});
const isLegacyDecoration=id=>LEGACY.decorations.includes(id);
const isFunctionalDecoration=id=>FUNCTIONAL_DECORATIONS.includes(id);
/* renewal registry (dist/design-system/renewal.json): structure only until approved designs arrive */
const ARR=['palettes','typography','collections','templates'];
function validRenewal(r){return !!(r&&r.version===1&&['awaiting-approval','approved'].includes(r.status)&&ARR.every(k=>Array.isArray(r[k])&&r[k].every(x=>x&&typeof x.id==='string'&&/^[a-z0-9-]{2,60}$/.test(x.id)&&typeof x.name==='string'&&x.name.trim()&&typeof x.approvedBy==='string'&&x.approvedBy.trim())))}
let renewal={version:1,status:'awaiting-approval',palettes:[],typography:[],collections:[],templates:[]},loading=null;
function load(base='design-system/'){if(loading)return loading;loading=(async()=>{try{const r=await fetch(base+'renewal.json',{cache:'no-cache'});if(r.ok){const j=await r.json();if(validRenewal(j))renewal=j}}catch{}return renewal})();return loading}
const isEmpty=()=>ARR.every(k=>!renewal[k].length);
/* user preference: open the Legacy archive in design dialogs (studio record, default off) */
const legacyVisible=studio=>!!studio?.showLegacy;
/* how much Legacy design a binder uses (for hints; never blocks anything) */
function audit(binder){
 const out={decorations:0,moods:0,textures:0,finishes:0,seals:0,total:0};
 for(const p of binder?.pages||[]){if(p.mood&&LEGACY.moods.includes(p.mood.id))out.moods++;if(p.texture&&LEGACY.textures.includes(p.texture.id))out.textures++;
  for(const b of p.blocks||[]){const d=b.decoration;if(!d)continue;if(LEGACY.seals.includes(d.id))out.seals++;else if(isLegacyDecoration(d.id))out.decorations++;if(d.finish&&LEGACY.finishes.includes(d.finish))out.finishes++}}
 out.total=out.decorations+out.moods+out.textures+out.seals;return out;
}
/* new-creation layouts: keep structure and functional guides, drop Legacy ornaments, turn the stamp ornament into a plain stamp box */
function stripLegacy(blocks,uid){const out=[];for(const b of blocks){const id=b.decoration?.id;if(!id||!isLegacyDecoration(id)){out.push(b);continue}
 if(id==='stamp')out.push({id:uid(),type:'box',x:b.x,y:b.y,w:b.w,h:b.h,label:'우표',text:'',font:2.6})}return out}
const api={LEGACY,FUNCTIONAL_DECORATIONS,isLegacyDecoration,isFunctionalDecoration,validRenewal,load,get renewal(){return renewal},isEmpty,legacyVisible,audit,stripLegacy};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBDesignSystem=api;
})(typeof globalThis!=='undefined'?globalThis:this);
/* ---- browser helpers (used by the design dialogs) ---- */
(function(root){
'use strict';
if(!root.NBDesignSystem)return;
const DS=root.NBDesignSystem;if(typeof fetch==='function'&&typeof document!=='undefined')DS.load();
const doc=()=>typeof document!=='undefined'?document:null;
/* sidebar: new design library first; premium button names what it now holds */
if(doc()){const a=doc().getElementById('assetLibrary'),m=doc().getElementById('moodDesign'),p=doc().getElementById('premiumDesign');if(a&&m)m.before(a);if(p)p.textContent='고해상도 이미지 · 인장'}
/* banner + switch shown at the top of design dialogs */
DS.banner=function(body,reopen){
 const on=DS.legacyVisible(studio),a=DS.audit(state),box=el('div','renewal-banner'+(on?' legacy-on':''));
 box.append(el('strong','',on?'Legacy 보관함 표시 중':'새 디자인 시스템 준비 중'),el('p','',on?'기존(Phase02) 디자인입니다. 기존 제작물 호환을 위해 보관하며, 새 디자인 라이브러리에는 포함되지 않습니다.':'기존 디자인은 Legacy로 보관되었습니다. 승인된 새 디자인은 「디자인 자산」과 새 컬렉션으로 등록됩니다.'+(DS.isEmpty()?' (현재 승인 대기)':'')));
 if(a.total)box.append(el('p','renewal-audit','이 바인더는 Legacy 디자인 '+a.total+'개를 사용합니다. 화면·인쇄·PDF에는 그대로 나오며, 페이지에서 직접 선택해 편집할 수 있습니다.'));
 const row=el('div','rowbtn');row.append(btn(on?'Legacy 보관함 닫기':'Legacy 보관함 열기',()=>{if(updateStudio(n=>{if(on)delete n.showLegacy;else n.showLegacy=true}))reopen()}));
 if(!on&&doc()?.getElementById('assetLibrary'))row.append(btn('디자인 자산 열기',()=>doc().getElementById('assetLibrary').click(),'primary'));
 box.append(row);body.prepend(box);return box;
};
})(typeof globalThis!=='undefined'?globalThis:this);
