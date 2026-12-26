/* PA-SIGNATURE-DESIGN-ASSET-IMPORT-01 Phase B: what the current typesetting engine can really take (main 9923ec3).
   ENGINE is the single table to update when Phase D/E adds a feature; the statuses follow from it. */
(function(root){
'use strict';
const J=()=>root.PADesignJdp||require('./design-jdp.js');
/* the seven families shipped with the app (dist/fonts); a test compares this list with the files */
const APP_FONTS=Object.freeze(['EB Garamond','Gowun Batang','Gowun Dodum','Nanum Pen Script','Noto Sans KR','Noto Serif Hebrew','Noto Serif KR']);
const BOOK_FONTS=['Noto Serif KR','Gowun Batang','Noto Sans KR','Gowun Dodum'];
const ROLE={'type.body.font':BOOK_FONTS,'type.heading.font':BOOK_FONTS,'type.note.font':['Noto Serif KR','Noto Sans KR','Gowun Batang'],'type.latin.font':['EB Garamond','Noto Sans KR'],'type.hebrew.font':['Noto Serif Hebrew'],'type.greek.font':['EB Garamond']};
const yes=to=>({state:'supported',to}),part=(note,to)=>({state:'partial',note,...(to?{to}:{})}),wide=(note,to)=>({...part(note,to),apply:true}),no=note=>({state:'unsupported',note});
const between=(lo,hi,to)=>v=>v>=lo&&v<=hi?yes(to):part('앱이 받는 범위('+lo+'~'+hi+')를 벗어나 그대로 적용하지 않습니다',to);
const fixed=name=>v=>v[0]===name?yes('엔진 기본 글꼴과 같음'):no('이 글꼴을 따로 고르는 기능이 없습니다');
const ENGINE=Object.freeze({
 'page.trim.width':yes('page.width'),'page.trim.height':yes('page.height'),'page.margin.inner':yes('page.margins.inner'),'page.margin.outer':yes('page.margins.outer'),'page.margin.top':yes('page.margins.top'),'page.margin.bottom':yes('page.margins.bottom'),
 'page.mirror':v=>yes('page.mirror'),
 'grid.columns':v=>v==='1'||v==='1col'?yes('기본 1단'):part('1단으로 조판됩니다. 다단·비대칭 단은 엔진 작업이 필요합니다'),
 /* the literary studio sets chapter titles in the body font */
 'type.body.font':(v,d)=>BOOK_FONTS.includes(v[0])?yes(d.kind==='literary'?['bookStyle.bodyFont','bookStyle.headFont']:'bookStyle.bodyFont'):part('대체 글꼴 승인이 필요합니다','bookStyle.bodyFont'),
 'type.heading.font':v=>BOOK_FONTS.includes(v[0])?yes('bookStyle.headFont'):part('대체 글꼴 승인이 필요합니다','bookStyle.headFont'),
 'type.body.size':between(8.5,14,'bookStyle.size'),'type.body.leading':between(1.3,2.2,'bookStyle.leading'),'type.body.indent':between(0,3,'bookStyle.indent'),'type.body.gap':between(0,14,'bookStyle.gap'),
 'type.body.align':v=>/^(justify|left)$/.test(v)?yes('bookStyle.align'):no('양끝 정렬과 왼쪽 정렬만 있습니다'),'type.body.break':v=>v==='keep-all'?yes('typography.lineBreak'):no('어절 단위와 글자 단위만 있습니다'),
 'type.heading.ratio':part('단계별 비율 대신 제목 전체 배율만 있습니다','bookStyle.headScale'),
 'type.latin.font':part('본문 속 영문은 본문 글꼴을 따르고, 음역만 EB Garamond로 나옵니다'),'type.hebrew.font':fixed('Noto Serif Hebrew'),'type.greek.font':fixed('EB Garamond'),
 'color.ink':yes('bookStyle.colors.body'),'color.accent':(v,d)=>d.kind==='typography'?wide('장·대단원 제목과 각주 번호에 씁니다. 중단원 제목 색은 책의 색을 따릅니다',['bookStyle.colors.title','bookStyle.colors.accent']):yes('bookStyle.colors.accent'),'color.accent2':part('엔진에 보조 강조색을 쓰는 자리가 없습니다'),'color.heading':yes('bookStyle.colors.title'),'color.subheading':wide('머리글·쪽 번호·그림 설명도 같은 색이 됩니다','bookStyle.colors.sub'),'color.quote':part('엔진의 인용문 색은 바탕색이라 글자색으로 쓸 수 없습니다'),'color.rule':yes('bookStyle.colors.rule'),
 'color.paper':part('종이색은 화면 참고용이며 인쇄하지 않습니다'),
 'note.placement':v=>v==='bottom-1'||v==='bottom'?part('책에서 고른 각주 방식을 그대로 둡니다 (기본은 하단 각주)'):v==='hidden'?no('각주를 숨기는 설정은 적용하지 않습니다'):/^bottom/.test(v)?part('하단 각주로 조판하며 다단 각주는 없습니다'):no('옆 주석이 없어 하단 각주로 바꿔야 합니다'),
 'opener.variant':v=>['classic','low','field','numeral','rule'].includes(v)?yes('bookStyle.opener'):no('앱에 없는 도입 모양입니다'),'opener.drop':part('시작 위치 수치 대신 정해진 모양 5종만 있습니다','bookStyle.opener')});
const NONE=no('엔진에 연결할 기능이 없습니다');
function fontPlan(d,fonts=APP_FONTS){const have=new Set(fonts),out=[];for(const p of Object.keys(ROLE)){const s=d.settings[p];if(!s)continue;const first=s.value[0],ok=have.has(first);out.push({role:p,requested:s.value,available:ok,candidates:ok?[]:[...new Set([...s.value.slice(1),...ROLE[p]])].filter(f=>have.has(f)),approved:false})}return out}
function assess(d,{fonts=APP_FONTS,errors=[],missingAssets=[]}={}){const Jd=J();if(errors.length||!d)return {status:'INVALID',reasons:errors.length?[...errors]:['디자인을 읽을 수 없습니다'],settings:[],fonts:[],counts:{supported:0,partial:0,unsupported:0,preserved:0,unread:0}};
 const settings=Object.keys(d.settings).map(p=>{const e=Object.hasOwn(ENGINE,p)?ENGINE[p]:NONE,r=typeof e==='function'?e(d.settings[p].value,d):e;return {path:p,value:d.settings[p],...r}});
 const c={supported:0,partial:0,unsupported:0,preserved:Object.keys(d.preserved||{}).length,unread:(d.unread||[]).length};for(const s of settings)c[s.state]++;
 const fp=fontPlan(d,fonts),missing=fp.filter(f=>!f.available),K=Jd.KINDS[d.kind],reasons=[];
 const core=K.core.some(p=>settings.some(s=>s.path===p&&s.state==='supported'));
 if(c.unsupported||c.partial)reasons.push('엔진이 그대로 받지 못하는 설정 '+(c.unsupported+c.partial)+'개');if(c.preserved)reasons.push('뜻을 정하지 않고 보존한 값 '+c.preserved+'개');if(c.unread)reasons.push('코드로 만들어져 가져오지 않은 부분 '+c.unread+'개');if(missing.length)reasons.push('앱에 없는 글꼴 '+[...new Set(missing.map(f=>f.requested[0]))].join(', '));if(missingAssets.length)reasons.push('자산 파일이 없습니다: '+missingAssets.join(', '));if((d.components||[]).length)reasons.push('앱에 연결되지 않은 컴포넌트 '+d.components.length+'개');
 let status;if(K.ceiling){status=K.ceiling;reasons.unshift(K.why)}else if(!settings.length)status='UNSUPPORTED';else if(!core){status='PREVIEW_ONLY';reasons.unshift('이 유형의 핵심 설정을 엔진이 받지 못합니다')}else status=reasons.length?'PARTIAL':'READY';
 return {status,reasons,settings,fonts:fp,counts:c}}
/* fonts change only where a person approved a candidate; the design itself is never modified */
function withFonts(d,approvals={},fonts=APP_FONTS){const out=JSON.parse(JSON.stringify(d)),pending=[];for(const f of fontPlan(d,fonts)){if(f.available)continue;const pick=Object.hasOwn(approvals,f.role)?approvals[f.role]:null;if(pick==null){pending.push(f.role);continue}if(!f.candidates.includes(pick))throw Error(f.role+': 후보에 없는 글꼴입니다: '+pick);out.settings[f.role]={value:[pick]};(out.preserved=out.preserved||{})['font.requested.'+f.role]=f.requested}return {design:out,pending}}
const api={APP_FONTS,ENGINE,STATUSES:Object.freeze(['READY','PARTIAL','PREVIEW_ONLY','UNSUPPORTED','INVALID']),assess,fontPlan,withFonts};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PADesignCompat=api;
})(typeof globalThis!=='undefined'?globalThis:this);
