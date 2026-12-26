/* PA-MASTER-CORE-WORKFLOW-COMPLETION-01: a Master Studio file (PA-MASTER-02-FINAL-JDP 2.x) → publishing signatures.
   Pure: nothing is saved or typeset here. The result passes the same checks as any signature file (publishing-signature.js), so it can
   only write where a signature may, and a book changes only after the reader compares and applies. What has no exact place in a book is
   named, never bent. The designs a signature came from are kept as names without a hash: this app has not checked those files. */
(function(root){
'use strict';
const need=(g,f)=>root[g]||(typeof require==='function'?require(f):null),S=()=>need('PAPubSignature','./publishing-signature.js'),E=()=>need('PATypeElements','./type-elements.js'),M=()=>need('NBEdModel','./editorial-model.js');
const TYPE='PA-MASTER-02-FINAL-JDP',obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),fail=m=>Object.assign(Error(m),{code:'BAD'}),has=v=>v!==undefined&&v!==null;
const TRIM={'46b5':'kb-b5','iso-b5':'iso-b5',shinguk:'kb-sinkuk',a5:'A5',a4:'A4'},FONT={'Noto Serif KR':'serif','Gowun Batang':'batang','Noto Sans KR':'sans','Gowun Dodum':'dodum'};
const KIND={typography:'typography',layout:'layout',color:'color',chapter:'chapter',annotation:'annotation',table:'table',cover:'cover',trim:'layout'};
const is=v=>obj(v)&&v.packageType===TYPE;
/* the same signature of the same Master Studio always gets the same number here */
function number(id){let a=0x811c9dc5,b=0x1000193;for(const c of 'master:'+id){a=Math.imul(a^c.codePointAt(0),0x01000193)>>>0;b=Math.imul(b+c.codePointAt(0),0x5bd1e995)>>>0;b^=b>>>13}return 'my-'+(a.toString(36)+(b>>>0).toString(36)).padEnd(12,'0').slice(0,16)}
/* one state → {set, lost, designs} */
function settings(st){if(!obj(st))throw fail('시그니처의 설정이 없습니다.');const set={},lost=[],g=k=>obj(st[k])?st[k]:{},t=g('typography'),c=g('color'),l=g('layout'),h=g('chapter'),a=g('annotation'),b=g('table'),v=g('cover');
 const to=(p,x)=>{if(has(x))set[p]=x},font=n=>{if(!has(n))return;if(!Object.hasOwn(FONT,n))throw fail('이 앱에 없는 글꼴입니다: '+String(n).slice(0,40));return FONT[n]};
 const el=(k,o)=>{const e={};for(const [q,x] of Object.entries(o))if(has(x)){const y=E().value(k,q,x);if(y===undefined||(typeof x==='number'&&Math.abs(y-x)>.001))throw fail('설정 값이 올바르지 않습니다: '+E().ELEMENTS[k].label);e[q]=y}if(Object.keys(e).length)set['typo.'+k]=e};
 if(has(st.trim)){const id=Object.hasOwn(TRIM,st.trim)?TRIM[st.trim]:null;if(!id)throw fail('알 수 없는 판형입니다.');const [w,x]=M().PRESETS[id];set['page.preset']=id;set['page.width']=w;set['page.height']=x}
 to('page.margins.top',l.marginTop);to('page.margins.bottom',l.marginBottom);to('page.margins.inner',l.marginInside);to('page.margins.outer',l.marginOutside);
 if(has(l.columns)&&l.columns!=='1col')lost.push((l.columns==='2col'?'2단':'옆단')+' 구성: 이 앱의 본문은 1단입니다');
 to('bookStyle.bodyFont',has(t.fontName)?font(t.fontName):t.bodyFont);/* Master Studio draws headings in the serif face unless one was chosen */set['bookStyle.headFont']=has(t.headFont)?font(t.headFont):'serif';
 to('bookStyle.size',t.fontSize);to('bookStyle.leading',t.lineHeight);to('typography.tracking',t.tracking);to('bookStyle.indent',l.indent);to('bookStyle.gap',t.gap);to('bookStyle.align',t.align);to('typography.lineBreak',t.lineBreak);
 to('bookStyle.colors.title',c.heading??c.accent);to('bookStyle.colors.sub',c.sub??c.accent);to('bookStyle.colors.accent',c.accent);to('bookStyle.colors.body',c.ink);to('bookStyle.colors.rule',c.rule);
 el('title',{size:h.size,color:h.color,align:h.align});el('note',{font:font(a.font),size:a.size,leading:a.leading,color:c.note});el('table',{font:font(b.font),size:b.size,leading:b.leading});el('caption',{size:b.captionSize,leading:b.captionLeading,color:c.caption});el('heb',{color:c.original});el('grc',{color:c.original});
 to('numbering.notes',a.place);to('numbering.footnotes',a.scope);
 if(has(a.footnoteStyle)&&a.footnoteStyle!=='arabic')lost.push('각주 번호 모양: 이 앱은 1, 2, 3만 씁니다');
 if(has(c.paper))lost.push('종이색 '+String(c.paper).slice(0,9)+': 인쇄할 종이가 정하므로 책에 칠하지 않습니다');
 if(has(c.secondary))lost.push('보조 강조색 '+String(c.secondary).slice(0,9)+': 책에서 쓰는 자리가 없습니다');
 if(obj(st.cover))lost.push('표지 색 '+['bg','title','sub','spine'].filter(k=>has(v[k])).map(k=>String(v[k]).slice(0,9)).join(', ')+': 표지 디자인을 이 앱에서 고른 뒤 정합니다');
 if(has(b.booktabs))lost.push('표 선 모양: 「표 스타일」에서 고릅니다');
 if(has(st.collection))lost.push('컬렉션의 면주와 표지 구성');if(obj(st.illustration)||obj(st.infographic))lost.push('삽화와 도해 종류');if(obj(st.manuscript))lost.push('견본 원고의 제목과 부제');
 const by={};for(const [k,s] of Object.entries(g('sources')))if(obj(s)&&Object.hasOwn(KIND,k)&&!by[s.id])by[s.id]={id:s.id,version:s.version,kind:KIND[k],name:s.name,hash:''};
 return {set:S().cleanSet(set),lost,designs:Object.values(by)}}
/* rec: the signatures already here. A changed one continues its own versions, so nothing here is replaced.
   → {pack for merge(), lost:{id:[…]}, active: number of the design that was open in Master Studio} */
function convert(v,rec=null){if(!is(v))throw fail('Master Studio 파일이 아닙니다.');if(!/^2\./.test(v.version||''))throw fail('더 새로운 Master Studio에서 만든 파일입니다. 앱을 새로 고친 뒤 다시 여세요.');
 const P=S(),lib=Array.isArray(v.SIGNATURE_LIBRARY)?v.SIGNATURE_LIBRARY:[],now=v.UNIFIED_STATE,on=obj(v.ACTIVE_SIGNATURE)?v.ACTIVE_SIGNATURE:{};if(!obj(now)||lib.length>200)throw fail('Master Studio 파일의 내용이 올바르지 않습니다.');
 for(const s of lib)if(!obj(s)||typeof s.id!=='string'||!s.id||typeof s.name!=='string')throw fail('Master Studio 파일의 시그니처가 올바르지 않습니다.');
 const open=lib.find(s=>s.id===on.id&&P.same(s.state,now))||lib.find(s=>P.same(s.state,now)),list=open?lib:[{id:'draft:'+JSON.stringify(now),name:(typeof on.name==='string'&&on.name?on.name.slice(0,40):'Master Studio 디자인')+' (저장하지 않은 변경)',state:now},...lib],mine=P.read(rec).items,lost={},items=[],at=new Date().toISOString();
 for(const s of list){const r=settings(s.state),id=number(s.id),was=mine.find(x=>x.id===id),next={at,note:'Master Studio에서 가져옴',set:r.set,designs:r.designs};if(items.some(x=>x.id===id))throw fail('같은 시그니처가 두 번 들어 있습니다.');
  const known=was&&was.versions.some(x=>P.same(x.set,r.set)&&P.same(x.designs,r.designs.map(d=>({...d,version:String(d.version||'').slice(0,20)}))));
  items.push(P.check(was?{...was,versions:known?was.versions:[...was.versions,{...next,version:was.versions.length+1}]}:{id,name:s.name.replace(/\s+/g,' ').trim().slice(0,60)||'이름 없음',description:'Master Studio에서 가져온 시그니처입니다.',genre:'other',from:'',created:at,versions:[{...next,version:1}]}));lost[id]=r.lost}
 return {pack:{items,favorites:[]},lost,active:number((open||list[0]).id)}}
/* the other way: settings of a signature → the part of a Master Studio state that says the same. What Master Studio cannot show is named;
   studio-link.js later takes over only what was changed there, so nothing is lost by it */
const BACK=(o,v)=>Object.keys(o).find(k=>o[k]===v);
function state(set){const st={},notes=[],v=p=>{const x=set[p];return x===null?undefined:x},put=(d,k,x)=>{if(has(x))(st[d]=st[d]||{})[k]=x};
 const fit=(d,k,x,lo,hi,label)=>{if(!has(x))return;const y=Math.min(hi,Math.max(lo,x));if(y!==x)notes.push(label+' '+x+': Master Studio에서는 '+y+'로 보입니다');put(d,k,y)},hex=x=>/^#[0-9a-f]{6}$/i.test(x||'')?x.toUpperCase():undefined;
 const t=BACK(TRIM,v('page.preset'));if(t)st.trim=t;else if(v('page.width'))notes.push('판형 '+v('page.width')+'×'+v('page.height')+'mm: Master Studio에 없어 다른 판형으로 보입니다');
 for(const [k,p,l] of [['marginTop','top','위 여백'],['marginBottom','bottom','아래 여백'],['marginInside','inner','안쪽 여백'],['marginOutside','outer','바깥 여백']])fit('layout',k,v('page.margins.'+p),8,40,l);st.layout={...st.layout,columns:'1col'};
 const f=v('bookStyle.bodyFont')||'serif',h=v('bookStyle.headFont')||'serif',n=BACK(FONT,f);put('typography','bodyFont',f==='sans'||f==='dodum'?'sans':'serif');put('typography','fontName',n);put('typography','headFont',BACK(FONT,h));for(const x of [f,h])if(!BACK(FONT,x))notes.push('글꼴 '+(M().BOOK_FONTS[x]?.label||x)+': Master Studio에 없습니다');
 fit('typography','fontSize',v('bookStyle.size'),8.5,12.5,'본문 크기');fit('typography','lineHeight',v('bookStyle.leading'),1.4,2,'줄 간격');fit('typography','tracking',v('typography.tracking')??0,-.05,.1,'글자 사이');fit('layout','indent',v('bookStyle.indent')??1,0,3,'들여쓰기');fit('typography','gap',v('bookStyle.gap'),0,14,'문단 사이');put('typography','align',v('bookStyle.align'));
 if(['word','syllable'].includes(v('typography.lineBreak')))put('typography','lineBreak',v('typography.lineBreak'));
 const c=k=>hex(v('bookStyle.colors.'+k)),e=k=>v('typo.'+k)||{},rng=(x,lo,hi)=>has(x)&&x>=lo&&x<=hi?x:undefined;put('color','accent',c('accent')||c('sub'));put('color','ink',c('body'));put('color','heading',c('title'));put('color','sub',c('sub'));put('color','rule',c('rule'));put('color','original',hex(e('heb').color));put('color','note',hex(e('note').color));put('color','caption',hex(e('caption').color));
 put('chapter','color',hex(e('title').color));put('chapter','size',rng(e('title').size,12,40));if(['left','center'].includes(e('title').align))put('chapter','align',e('title').align);
 put('annotation','place',v('numbering.notes'));put('annotation','scope',v('numbering.footnotes'));put('annotation','size',rng(e('note').size,7.5,12));put('annotation','leading',rng(e('note').leading,1.2,2.4));put('annotation','font',BACK(FONT,e('note').font));
 put('table','size',rng(e('table').size,8,12));put('table','leading',rng(e('table').leading,1.2,2.4));put('table','font',BACK(FONT,e('table').font));put('table','captionSize',rng(e('caption').size,7.5,12));put('table','captionLeading',rng(e('caption').leading,1.2,2.4));
 const o=v('coverSpec.override')||{};put('cover','bg',hex(o.bg));return {state:st,notes}}
const api={TYPE,is,settings,state,convert,number};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PAMasterJdp=api;
})(typeof globalThis!=='undefined'?globalThis:this);
