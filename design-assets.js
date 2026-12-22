/* NB-PHASE02-DESIGN-ASSETS-01: font pairings, harmonious palettes, mood recommendations and local font loading.
   Pure data and helpers; no network fetch except the bundled same-origin font files declared in fonts/fonts.css. */
(function(root){
'use strict';
const M=root.NBMood||(typeof require==='function'?require('./mood-presets.js'):null);
const D=root.NBDecoration||(typeof require==='function'?require('./decorations.js'):null);
const webFonts=Object.freeze({
 batang:Object.freeze({family:'Gowun Batang',weights:[400,700],license:'OFL-1.1',copyright:'Copyright 2021 The Gowun Batang Project Authors (https://github.com/yangheeryu/Gowun-Batang)',source:'https://github.com/google/fonts · npm @fontsource/gowun-batang@5.3.1'}),
 dodum:Object.freeze({family:'Gowun Dodum',weights:[400],license:'OFL-1.1',copyright:'Copyright 2021 The Gowun Dodum Project Authors (https://github.com/yangheeryu/Gowun-Dodum)',source:'https://github.com/google/fonts · npm @fontsource/gowun-dodum@5.3.1'}),
 pen:Object.freeze({family:'Nanum Pen Script',weights:[400],license:'OFL-1.1',copyright:'Copyright 2010 NHN Corporation. Font designed by Sandoll Communications Inc.',source:'https://github.com/google/fonts · npm @fontsource/nanum-pen-script@5.3.1'})
});
const pair=(id,name,titleFont,bodyFont,note)=>Object.freeze({id,name,titleFont,bodyFont,note});
const pairings=Object.freeze([
 pair('calm','차분한 정리','sans','sans','연구·강의 노트'),
 pair('formal','단정한 문서','serif','sans','보고서·안내문'),
 pair('classic','클래식 서재','batang','batang','묵상·필사·감사'),
 pair('soft','부드러운 감성','batang','dodum','편지·카드·일기'),
 pair('warm','따뜻한 손편지','pen','dodum','편지·축하 카드'),
 pair('diary','손글씨 일기','pen','pen','짧은 메모·일기'),
 pair('bright','밝은 안내','dodum','dodum','초대장·포스터')
]);
const pal=(id,name,paper,accent,ink)=>Object.freeze({id,name,paper,accent,ink});
const palettes=Object.freeze([
 pal('dawn','새벽 안개','#f5f7fa','#4a6a8a','#263646'),
 pal('lavender','라벤더 편지','#faf7fd','#6f5799','#3a3048'),
 pal('olive','올리브 정원','#f6f7ef','#5c6a33','#2f3a24'),
 pal('terracotta','테라코타','#fdf6f0','#9e5233','#4a3026'),
 pal('rose','장미 정원','#fff6f7','#a24a62','#4b2f37'),
 pal('sea','바다 엽서','#f2f8f9','#2a6f78','#1f3d42'),
 pal('autumn','가을 단풍','#fdf5ea','#9a5420','#45311f'),
 pal('forest','겨울 숲','#f4f7f4','#3f6b55','#22372d'),
 pal('gold','금빛 축하','#fffaec','#8a6414','#463619'),
 pal('ink','먹과 한지','#faf8f2','#3d3a35','#23211e'),
 pal('peach','복숭아','#fff6f1','#a9533a','#4d3329'),
 pal('celadon','청자','#f2f7f4','#3e7466','#233d36')
]);
const rec=(pairing,palettes,decorations)=>Object.freeze({pairing,palettes:Object.freeze(palettes),decorations:Object.freeze(decorations)});
const recommendations=Object.freeze({
 research:rec('calm',['dawn','celadon','ink'],['div-dots','div-diamond','corner-classic','label','highlight','tape-solid']),
 library:rec('classic',['ink','autumn','terracotta'],['corner-classic','div-diamond','frame-double','stamp','olive','ill-leaves']),
 minimal:rec('formal',['ink','dawn','celadon'],['div-dots','frame-single','label','underline']),
 letter:rec('warm',['terracotta','peach','lavender'],['frame-airmail','stamp','postmark','seal','envelope','div-floral','ill-watercolor']),
 lovely:rec('soft',['rose','peach','lavender'],['rose','heart','div-heart','corner-floral','frame-ribbon','ill-wreath']),
 vintage:rec('classic',['autumn','terracotta','ink'],['stamp','postmark','corner-classic','tape-check','envelope','seal']),
 watercolor:rec('soft',['lavender','sea','rose'],['ill-watercolor','tulip','lavender','div-wave','frame-scallop']),
 botanical:rec('soft',['olive','forest','celadon'],['fern','eucalyptus','olive','wildflowers','corner-vine','div-vine','ill-garden','ill-wreath']),
 celebration:rec('bright',['gold','peach','sea'],['ill-confetti','star','frame-ribbon','div-diamond','sun','tape-dot']),
 gratitude:rec('classic',['rose','lavender','gold'],['corner-floral','rose','div-floral','seal','frame-ribbon','ill-wreath']),
 christmas:rec('classic',['forest','gold','rose'],['holly','tree','snow','star','ill-stars','corner-vine']),
 poster:rec('bright',['dawn','sea','ink'],['div-dots','label','tape-stripe','moon','ill-mountain'])
});
const byId=list=>id=>list.find(x=>x.id===id)||null;
const pairing=byId(pairings),palette=byId(palettes);
function recommend(moodId){return Object.hasOwn(recommendations,moodId)?recommendations[moodId]:null}
function applyPairing(style,id){const p=pairing(id);if(!p)throw Error('글꼴 조합을 확인해 주세요.');return {...style,titleFont:p.titleFont,bodyFont:p.bodyFont}}
function applyPalette(style,id){
 const p=palette(id);if(!p)throw Error('컬러 팔레트를 확인해 주세요.');
 return {...style,paper:p.paper,accent:p.accent,ink:p.ink,rule:D.mix(p.accent,p.paper,.62),panel:D.mix(p.accent,p.paper,.9)};
}
function usedFonts(pages){
 const need=new Map(),add=(k,t)=>{if(Object.hasOwn(webFonts,k))need.set(k,(need.get(k)||'')+t)};
 for(const p of [].concat(pages||[])){
  if(!p||!Array.isArray(p.blocks))continue;
  const mood=M&&M.valid(p.mood)?p.mood:null,title=(p.title||'')+(p.date||'');
  if(mood)add(mood.titleFont,title);
  for(const b of p.blocks){if(b.decoration?.seal?.text)add('batang',b.decoration.seal.text);const t=(b.label||'')+(b.text||'');add(b.family||mood?.bodyFont,t);if(mood&&b.label)add(mood.titleFont,b.label)}
  if(mood)add(mood.bodyFont,'');
 }
 return need;
}
const sample='가나다라마바사아자차카타파하 ABCabc 0123456789';
function chars(t){return [...new Set([...(sample+t)])].join('').slice(0,4000)}
async function loadFonts(pages,{timeout=6000}={}){
 const doc=root.document,need=usedFonts(pages);
 if(!need.size)return {ok:true,families:[]};
 if(!doc?.fonts?.load)return {ok:false,families:[...need.keys()],reason:'unsupported'};
 const jobs=[];for(const [k,t] of need){const f=webFonts[k];for(const w of f.weights)jobs.push(doc.fonts.load(`${w} 16px "${f.family}"`,chars(t)).catch(()=>[]))}
 let timer;const done=await Promise.race([Promise.all(jobs).then(()=>true),new Promise(r=>{timer=setTimeout(()=>r(false),timeout)})]);clearTimeout(timer);
 const missing=[...need.keys()].filter(k=>typeof doc.fonts.check==='function'&&!doc.fonts.check(`16px "${webFonts[k].family}"`,'가'));
 return {ok:done&&!missing.length,families:[...need.keys()],missing};
}
const api={webFonts,pairings,palettes,recommendations,pairing,palette,recommend,applyPairing,applyPalette,usedFonts,loadFonts};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBDesignAssets=api;
})(typeof globalThis!=='undefined'?globalThis:this);
