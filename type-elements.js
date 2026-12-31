/* PA-EDITORIAL-READABILITY-STANDARD-01: settings per element (doc.typo.<element>.<property>). Only listed elements, properties and
   ranges are read; text values never reach a style. Without doc.typo nothing changes. css() writes the rules in editorial.css
   (tools/build-type-css.cjs), the renderer only sets classes and variables on the page and on the measuring box. */
(function(root){
'use strict';
const H=['font','size','leading','tracking','color','align','before','after','line'];
const T=(label,sel,props,size)=>({label,sel,props,size});
const ELEMENTS={
 title:T('장 제목',['.ed-chtitle','.ed-h1.ed-worbs-title','.ed-h1.ed-entry-title'],['font','size','leading','tracking','color','align'],[12,40]),
 h1:T('대제목',['.ed-h1:not(.ed-worbs-title,.ed-entry-title)'],H,[9,30]),h2:T('중제목',['.ed-h2'],H,[8.5,24]),h3:T('소제목',['.ed-h3'],H,[8.5,20]),
 para:T('본문',['.ed-para:not(.ed-worbs-sources)'],['hang','color'],null),
 scripture:T('성경 본문',['.ed-scripture'],['font','size','leading','tracking','color','align','inset','frame'],[8.5,16]),
 quote:T('독립 인용문',['.ed-quote:not(.ed-pre)'],['font','size','leading','tracking','color','align','inset','before','after','frame'],[8.5,16]),
 list:T('목록',['.ed-li:not(.ed-worbs-sources)'],['font','size','leading','color','align','inset','after'],[8.5,14]),
 note:T('각주·미주',['.ed-note','.ed-endnote','.ed-endnote-p'],['font','size','leading','color','align','after'],[7.5,12]),
 bib:T('참고문헌·출처',['.ed-bib','.ed-li.ed-worbs-sources','.ed-para.ed-worbs-sources'],['font','size','leading','color','align','after'],[8,13]),
 table:T('표',['.ed-table'],['font','size','leading','color'],[8,12]),
 caption:T('표·그림 제목과 설명',['.ed-caption','.ed-tcap'],['font','size','leading','tracking','color','align'],[7.5,12]),
 heb:T('본문 속 히브리어',['.ed-heb'],['ratio','color'],null),grc:T('본문 속 헬라어',['.ed-grc'],['ratio','color'],null)};
/* label, kind, [min,max,step] or choices, unit, css */
const PROPS={font:['글꼴','font'],size:['크기','num',null,'pt','font-size:V'],leading:['줄 간격','num',[1.2,2.4,.05],'배','line-height:V'],tracking:['글자 사이','num',[-.05,.2,.01],'em','letter-spacing:V'],
 color:['색','color',null,'','color:V'],align:['정렬','pick',{left:'왼쪽',justify:'양쪽 맞춤',center:'가운데'},'','text-align:V'],
 before:['위 간격','num',[0,30,.5],'pt','padding-top:V'],after:['아래 간격','num',[0,30,.5],'pt','padding-bottom:V'],inset:['안으로 들이기','num',[0,20,.5],'mm','padding-left:V'],
 hang:['내어쓰기','num',[0,3,.5],'자','padding-left:V;text-indent:calc(-1*V)'],ratio:['본문 대비 크기','num',[.9,1.6,.02],'배','font-size:V'],
 line:['아래 선','pick',{under:'가는 선'},''],frame:['테두리와 바탕','pick',{none:'없음',rule:'왼쪽 선만'},'']};
const FONTS={serif:"'Noto Serif KR','EB Garamond',serif",batang:"'Gowun Batang','Noto Serif KR',serif",sans:"'Noto Sans KR',sans-serif",dodum:"'Gowun Dodum','Noto Sans KR',sans-serif"};
const UNIT={size:'pt',tracking:'em',before:'pt',after:'pt',inset:'mm',hang:'em',ratio:'em',leading:''};
const range=(e,p)=>p==='size'?[...ELEMENTS[e].size,.1]:PROPS[p][2];
function value(e,p,v){const [,kind,opts]=PROPS[p];if(kind==='num'){if(v===''||v==null||!Number.isFinite(+v))return;const [lo,hi]=range(e,p);return Math.round(Math.min(hi,Math.max(lo,+v))*1000)/1000}
 if(kind==='color')return /^#[0-9a-f]{6}$/i.test(v)?String(v).toLowerCase():undefined;return typeof v==='string'&&Object.hasOwn(kind==='font'?FONTS:opts,v)?v:undefined}
function clean(t){const o={};if(!t||typeof t!=='object')return o;for(const [e,d] of Object.entries(ELEMENTS)){const s=Object.hasOwn(t,e)?t[e]:null;if(!s||typeof s!=='object')continue;const c={};for(const p of d.props)if(Object.hasOwn(s,p)){const v=value(e,p,s[p]);if(v!==undefined)c[p]=v}if(Object.keys(c).length)o[e]=c}return o}
/* books with a signature keep their own look */
function paint(doc,node,colors=true){if(!doc||!doc.typo||doc.signature)return;for(const [e,s] of Object.entries(clean(doc.typo)))for(const [p,v] of Object.entries(s)){if(p==='color'&&!colors)continue;const k=PROPS[p][1];if(e==='title'&&p==='align'&&v==='center')node.classList.add('ed-ty-title-mid');node.classList.add('ed-ty','ed-ty-'+e+'-'+p+(k==='pick'&&p!=='align'?'-'+v:''));if(k!=='pick'||p==='align')node.style.setProperty('--ty-'+e+'-'+p,k==='font'?(root.NBEdModel?.withMarks?root.NBEdModel.withMarks(doc,FONTS[v]):FONTS[v]):v+(UNIT[p]||''))}}
const fonts=doc=>doc&&doc.typo&&!doc.signature?[...new Set(Object.values(clean(doc.typo)).map(s=>s.font).filter(Boolean))]:[];
function css(){const out=[];for(const [e,d] of Object.entries(ELEMENTS)){const on=(c,x='')=>d.sel.map(s=>'.ed-ty.ed-ty-'+e+'-'+c+' '+s+x).join(',');for(const p of [...d.props].sort((a,b)=>(b==='frame')-(a==='frame'))){const V='var(--ty-'+e+'-'+p+')';
  if(p==='font')out.push(on(p)+'{font-family:'+V+'}');
  else if(p==='line')out.push(on('line-under')+'{border-bottom:.16mm solid currentColor;margin-bottom:3pt!important}');
  else if(p==='frame')out.push(on('frame-none')+'{background:none;border-left:0;padding-top:0;padding-bottom:0}',on('frame-rule')+'{background:none;border-left:.3mm solid var(--ed-rule)}');
  else out.push(on(p)+'{'+PROPS[p][4].replaceAll('V',V)+'}');
  if(e==='table'&&p==='font')out.push(on(p,' th')+'{font-family:inherit}');if(e==='table'&&p==='color')out.push(on(p,' td')+'{color:inherit}')}}return out.join('\n')}
/* 「영역 구분」: the A5 묵상·연구 시트 separates areas by small sans headings (.03em) and hairlines
   instead of boxes. Its type sizes (5.3–7.4pt) are for handwriting sheets and are not copied */
const AREAS=Object.freeze({h1:{font:'sans',size:14,leading:1.5,tracking:.03,line:'under'},h2:{font:'sans',size:11.5,leading:1.5,tracking:.03},h3:{font:'sans',size:10,leading:1.5,tracking:.03},scripture:{frame:'rule'},quote:{frame:'none'}});
const api={ELEMENTS,PROPS,FONTS,AREAS,range,value,clean,paint,fonts,css};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PATypeElements=api;
})(typeof globalThis!=='undefined'?globalThis:this);
