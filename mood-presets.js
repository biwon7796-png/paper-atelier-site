/* Original coordinated paper palettes. Fonts are system fonts or bundled local OFL fonts; no remote assets or new storage keys. */
(function(root){
'use strict';
const fonts={sans:'Arial, "Malgun Gothic", "Noto Sans KR", sans-serif',serif:'Georgia, "Batang", "Noto Serif KR", serif',mono:'"D2Coding", Consolas, monospace',
 /* Bundled OFL web fonts (dist/fonts). System fonts follow as fallbacks. */
 batang:'"Gowun Batang", Georgia, "Batang", "Noto Serif KR", serif',dodum:'"Gowun Dodum", Arial, "Malgun Gothic", "Noto Sans KR", sans-serif',pen:'"Nanum Pen Script", "Gowun Dodum", "Malgun Gothic", cursive',
 /* PA-COMPLETE-TEMPLATE-AND-SIMPLE-UX-01: bundled OFL faces already loaded by fonts/editorial-fonts.css and ux-shell.css */
 myeongjo:'"Noto Serif KR", "Gowun Batang", Georgia, serif',gothic:'"Noto Sans KR", "Gowun Dodum", Arial, sans-serif',garamond:'"EB Garamond", "Noto Serif KR", Georgia, serif',script:'"Pinyon Script", "EB Garamond", cursive'};
const fontNames={sans:'단정한 고딕',serif:'클래식 명조',mono:'고정폭',batang:'고운 바탕 (감성 명조)',dodum:'고운 돋움 (부드러운 고딕)',pen:'나눔손글씨 펜 (손글씨)',myeongjo:'본명조 (Noto Serif KR)',gothic:'본고딕 (Noto Sans KR)',garamond:'가라몬드 (영문 세리프)',script:'핀연 스크립트 (영문 필기체)'};
const make=(id,name,paper,accent,ink,rule,panel,titleFont,bodyFont)=>({id,name,paper,accent,ink,rule,panel,titleFont,bodyFont});
const presets=[
make('research','차분한 연구','#f8fafb','#315f8c','#263648','#a9bbc9','#edf3f7','sans','sans'),
make('library','클래식한 서재','#fcf7ed','#76533d','#3c3028','#c7b39a','#f1e7d7','serif','serif'),
make('minimal','미니멀','#ffffff','#333333','#252525','#c6c6c6','#f5f5f5','sans','sans'),
make('letter','따뜻한 편지','#fffaf1','#a05c45','#49342d','#d7b9a4','#f8e9d9','serif','sans'),
make('lovely','사랑스러운 감성','#fff4f6','#9d4765','#4a313b','#d9a9ba','#f8e0e8','serif','sans'),
make('vintage','빈티지','#f8efdc','#765b35','#443526','#c7b18a','#eadcc1','serif','serif'),
make('watercolor','수채화','#f8f7ff','#6a5d95','#38364d','#c6bedb','#eae5f7','serif','sans'),
make('botanical','자연과 꽃','#f4f8ee','#4c704a','#2d4530','#b0c7a6','#e4edda','serif','sans'),
make('celebration','밝은 축하','#fff8e6','#97631c','#46351d','#e3c693','#f8ebc9','sans','sans'),
make('gratitude','우아한 감사','#f8f4f0','#76596a','#46333c','#c9b2bf','#eee2e8','serif','serif'),
make('christmas','따뜻한 성탄','#fffaf0','#8b353b','#294838','#bdc8ad','#e8efdf','serif','serif'),
make('poster','세련된 포스터','#f3f5f8','#2d4c71','#16283d','#abbccc','#e1e9f2','sans','sans')
].map(Object.freeze);
Object.freeze(presets);
const hex=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
const imageOK=v=>typeof v==='string'&&v.length<=2800000&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/i.test(v);
const valid=s=>!!(s&&typeof s.id==='string'&&s.id.length<=100&&typeof s.name==='string'&&s.name.trim()&&s.name.length<=80&&['paper','accent','ink','rule','panel'].every(k=>hex(s[k]))&&Object.hasOwn(fonts,s.titleFont)&&Object.hasOwn(fonts,s.bodyFont)&&(s.backgroundImage==null||imageOK(s.backgroundImage))&&(s.backgroundOpacity==null||Number.isFinite(s.backgroundOpacity)&&s.backgroundOpacity>=0&&s.backgroundOpacity<=1));
const validPage=p=>(p.mood==null||valid(p.mood))&&(p.backgroundImage==null||imageOK(p.backgroundImage))&&(p.backgroundOpacity==null||Number.isFinite(p.backgroundOpacity)&&p.backgroundOpacity>=0&&p.backgroundOpacity<=1);
const validStyles=styles=>Array.isArray(styles)&&styles.length<=40&&styles.every(valid)&&new Set(styles.map(s=>s.id)).size===styles.length;
const clone=x=>JSON.parse(JSON.stringify(x));
function current(p){
 const s=valid(p.mood)?clone(p.mood):clone(presets[0]);
 s.name=valid(p.mood)?p.mood.name:'현재 디자인';s.paper=hex(p.background)?p.background:'#ffffff';s.accent=hex(p.accent)?p.accent:s.accent;
 delete s.backgroundImage;delete s.backgroundOpacity;return s;
}
function apply(p,s,{unify=false}={}){
 if(!valid(s))throw Error('올바른 분위기 설정이 아닙니다.');
 const theme=clone(s);delete theme.backgroundImage;delete theme.backgroundOpacity;
 p.mood=theme;p.background=s.paper;p.accent=s.accent;
 if(s.backgroundImage){p.backgroundImage=s.backgroundImage;p.backgroundOpacity=s.backgroundOpacity??.15}
 if(unify)for(const b of p.blocks){delete b.color;delete b.family;delete b.borderColor}
 return p;
}
function applyToBinder(binder,s,scope,unify=false){
 if(!['current','all'].includes(scope)||!valid(s))throw Error('올바른 적용 설정이 아닙니다.');
 if(scope==='all'&&s.backgroundImage&&s.backgroundImage.length*binder.pages.length>8*1024*1024)throw Error('배경 이미지가 전체 페이지에 적용되기에는 너무 큽니다. 현재 페이지 또는 작은 이미지를 선택해 주세요.');
 const next=clone(binder);const active=next.pages.find(p=>p.id===next.active)||next.pages[0];
 for(const p of scope==='all'?next.pages:[active])apply(p,s,{unify});
 return next;
}
function capture(p,id,name,includeImage=false){
 const style={...current(p),id,name:name.trim()};
 if(includeImage&&imageOK(p.backgroundImage)){style.backgroundImage=p.backgroundImage;style.backgroundOpacity=p.backgroundOpacity??.15}
 if(!valid(style))throw Error('스타일 이름 또는 설정을 확인해 주세요.');return style;
}
const transparent=new Set(['text','lines','grid','dots','image','link']);
function resolve(p,b){
 const s=valid(p.mood)?p.mood:null;
 return {color:b.color||s?.ink||'#273648',family:b.family||s?.bodyFont||'sans',rule:b.borderColor||s?.rule||'#aeb9c6',bg:b.bg||(s?(transparent.has(b.type)?null:s.panel):null)};
}
function cover(iw,ih,w,h){const factor=Math.max(w/iw,h/ih);return [(w-iw*factor)/2,(h-ih*factor)/2,iw*factor,ih*factor]}
const api={presets,fonts,fontNames,valid,validPage,validStyles,imageOK,current,apply,applyToBinder,capture,resolve,cover};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBMood=api;
})(typeof globalThis!=='undefined'?globalThis:this);
