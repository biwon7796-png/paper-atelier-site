/* NB-PROFESSIONAL-LAYOUT-ENGINE-01 (Track B) — DOM measurement adapter and page renderer.
   Structured document (NBEdModel) → measured units → NBEdLayout.paginate → real HTML pages with live text.
   Text is split by searching break positions and re-measuring, never by clipping. User text is inserted
   with textContent only (no HTML execution). Hebrew/Greek keep their logical Unicode order; direction is set
   with dir/unicode-bidi. */
(function(root){
'use strict';
const M=root.NBEdModel||(typeof require!=='undefined'?require('./editorial-model.js'):null);
const L=root.NBEdLayout||(typeof require!=='undefined'?require('./editorial-layout.js'):null);
const SCALE={A4:1.08,'jis-b5':1,'iso-b5':.98,A5:.92};
const FONT_PROBES=[['400 16px "Noto Serif KR"','가나다'],['600 16px "Noto Serif KR"','가'],['500 16px "Noto Sans KR"','가'],['400 16px "EB Garamond"','λόγος ἀγάπη ἐν ἀρχῇ'],['italic 400 16px "EB Garamond"','a'],['600 16px "EB Garamond"','1'],['400 16px "Noto Serif Hebrew"','בְּרֵאשִׁית ֑ ־ ׃'],['600 16px "Noto Serif Hebrew"','א']];
async function fontsReady(doc=root.document){try{await Promise.all(FONT_PROBES.map(([f,t])=>doc.fonts.load(f,t)));await doc.fonts.ready}catch(e){}}
/* PA-PROFESSIONAL-TYPESETTING-MAXQUALITY-01: the web fonts are split into unicode-range subsets, so a glyph that
   has not been seen yet falls back to another font while it loads. Measuring before that subset arrives gives
   wrong line counts (text later grows and overlaps the footnotes). Load every subset the document can use first. */
const FIXED_LABELS='차례 미주 참고문헌 약어표 성구 색인 원어 연구 확인할 점 앞 표에서 이어짐 Chapter 0123456789 ()[].,:;—–-†?/ 연구 질문 핵심 논지 신학적 통찰 적용 음역 품사 기본 뜻 사전 번호 빈도 의미 관련어 해설 표시는 원문 대조로 확인되지 않은 서지 정보입니다. 등록된 참고문헌이 없습니다. 색인할 구조화 데이터가 없습니다. 그림 자리 (이미지 없음) ✦ →';
function docText(doc){const parts=[FIXED_LABELS,doc.title||'',doc.subtitle||'',doc.researcher||'',doc.range||''];const walk=v=>{if(typeof v==='string')parts.push(v);else if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')for(const [k,x] of Object.entries(v))if(k!=='src'&&k!=='originalSource')walk(x)};
 walk(doc.blocks||[]);walk(doc.footnotes||{});walk(doc.bibliography||[]);walk(doc.abbreviations||[]);return [...new Set([...parts.join('')])].join('')}
async function fontsReadyFor(doc,D=root.document){await fontsReady(D);const text=docText(doc);if(!D.fonts||!text)return;
 const bs=M.bookStyleOf?M.bookStyleOf(doc):null;const fams=[...new Set(['"Noto Serif KR"','"Noto Sans KR"','"EB Garamond"','"Noto Serif Hebrew"',...(bs?[M.BOOK_FONTS[bs.bodyFont].fam,M.BOOK_FONTS[bs.headFont].fam]:[])])],faces=['400','italic 400','500','600','700','italic 700'];
 try{await Promise.all(fams.flatMap(f=>faces.map(w=>D.fonts.load(w+' 16px '+f,text))));await D.fonts.ready}catch(e){}}
const el=(tag,cls,text)=>{const e=root.document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
/* ---------- inline tokens → DOM ---------- */
function renderTokens(tokens,ctx,host){
 for(const t of tokens){
  if(t.t==='fn'){const n=ctx.noteNo(t.id);const s=el('sup','ed-fnref');const a=el('a',null,n==null?'?':String(n));a.href='#fn-'+t.id;if(!ctx.noRefIds&&!ctx.seenRef.has(t.id)){s.id='fnref-'+t.id;ctx.seenRef.add(t.id)}s.appendChild(a);host.appendChild(s);continue}
  let node;
  if(t.t==='heb'){node=el('span','ed-heb',t.s);node.dir='rtl';node.lang='he'}
  else if(t.t==='grc'){node=el('span','ed-grc',t.s);node.lang='grc'}
  else if(t.t==='tr'){node=el('span','ed-tr',t.s)}
  else if(t.t==='url'){node=el('a','ed-source-link',t.s);node.href=t.href}
  else node=noBreakRuns(t.s);
  if(t.b||t.i){const w=el(t.b?'strong':'em');if(t.b&&t.i){const i2=el('em');i2.appendChild(node);w.appendChild(i2)}else w.appendChild(node);node=w}
  host.appendChild(node)}
 return host}
/* runt control: the last few characters of a paragraph never stand alone on the final line */
function keepLastTogether(host,n=6){let t=null;const w=root.document.createTreeWalker(host,4);let x;while((x=w.nextNode()))if(x.data.trim()&&!x.parentElement.closest('.ed-heb,.ed-grc,sup,.ed-label,.ed-ref,a'))t=x;
 if(!t)return;const s=t.data.replace(/\s+$/,'');const chars=[...s];if(chars.length<n+2)return;let k=chars.length-n;const head=chars.slice(0,k).join(''),tail=chars.slice(k).join('');
 if(/\s/.test(tail.trim()))return;const sp=root.document.createElement('span');sp.className='ed-nobr';sp.textContent=tail;const rest=t.data.slice(s.length);t.data=head;t.parentNode.insertBefore(sp,t.nextSibling);if(rest)sp.after(root.document.createTextNode(rest))}
/* 금칙: scripture references (창 18:10–14, 1:26–38), numbers with units/counters (12쪽, 3.5mm, 2027년) and
   numbers with their punctuation never break inside. Text is only wrapped in spans — characters and spaces unchanged. */
const NOBR=/(?:[가-힣A-Za-z]{1,4}\.?\s)?\d+:\d+(?:[–\-~]\d+(?::\d+)?)?(?:[,;]\s?\d+(?:[–\-]\d+)?)*|\d+(?:[.,]\d+)*(?:[–\-~]\d+(?:[.,]\d+)*)?\s?(?:(?:%|mm|cm|km|kg|pt|px|dpi)(?![A-Za-z])|쪽|면|장|절|권|호|년|월|일|시|분|초|명|개|회|차|원|부|번|세|살|주)|\d+(?:[.,]\d+)+|\d+[–\-~]\d+/g;
/* 가운뎃점(·)은 줄 앞에 오지 않는다: 앞 글자(또는 공백)와 묶는다 */
const NOBR2=new RegExp(NOBR.source+'|[^\\s\u00B7]\\s?\u00B7','g');
/* 본문 속 히브리어·헬라어: 해당 글꼴과 방향 격리 (원문 글자는 그대로) */
const LANG_RUN=/[\u0591-\u05F4\uFB1D-\uFB4F]+(?:[ \u05BE/-]+[\u0591-\u05F4\uFB1D-\uFB4F]+)*|[\u0370-\u03FF\u1F00-\u1FFF][\u0370-\u03FF\u1F00-\u1FFF\u0300-\u036F\u2019]*(?: +[\u0370-\u03FF\u1F00-\u1FFF][\u0370-\u03FF\u1F00-\u1FFF\u0300-\u036F\u2019]*)*/g;
function langRuns(s){const D=root.document;if(!/[\u0591-\u05F4\uFB1D-\uFB4F\u0370-\u03FF\u1F00-\u1FFF]/.test(s))return noBreakRuns0(s);const f=D.createDocumentFragment();let pos=0;
 for(const m of s.matchAll(LANG_RUN)){if(/^[\u0370-\u03FF]$/.test(m[0])&&!/[\u1F00-\u1FFF]/.test(m[0])&&/[A-Za-z]/.test(s[m.index-1]||'')){continue}
  if(m.index>pos)f.appendChild(noBreakRuns0(s.slice(pos,m.index)));const heb=/[\u0591-\u05F4\uFB1D-\uFB4F]/.test(m[0]);const sp=D.createElement('span');sp.className=(heb?'ed-heb':'ed-grc')+' ed-auto';sp.textContent=m[0];if(heb){sp.dir='rtl';sp.lang='he'}else sp.lang='grc';f.appendChild(sp);pos=m.index+m[0].length}
 if(pos<s.length)f.appendChild(noBreakRuns0(s.slice(pos)));return f}
function noBreakRuns(s){return langRuns(s)}
function noBreakRuns0(s){const D=root.document;if(!/\d|\u00B7/.test(s))return D.createTextNode(s);const f=D.createDocumentFragment();let pos=0;for(const m of s.matchAll(NOBR2)){if(m.index>pos)f.appendChild(D.createTextNode(s.slice(pos,m.index)));const sp=D.createElement('span');sp.className='ed-nobr';sp.textContent=m[0];f.appendChild(sp);pos=m.index+m[0].length}if(pos<s.length)f.appendChild(D.createTextNode(s.slice(pos)));return f}
const tlen=tokens=>tokens.reduce((s,t)=>s+(t.t==='fn'?0:t.s.length),0);
/* cut a token list after k characters (footnote markers stay with the text before them) */
function cutTokens(tokens,k){const a=[],b=[];let n=0;
 for(const t of tokens){if(t.t==='fn'){(n<=k&&!b.length?a:b).push(t);continue}
  if(n>=k){b.push(t);continue}
  if(n+t.s.length<=k){a.push(t);n+=t.s.length;continue}
  const c=k-n;a.push({...t,s:t.s.slice(0,c)});b.push({...t,s:t.s.slice(c)});n=k}
 /* leading spaces of the continuation are dropped from display only (the source block is untouched) */
 if(b.length&&b[0].t!=='fn'){b[0]={...b[0],s:b[0].s.replace(/^\s+/,'')};if(!b[0].s)b.shift()}
 return [a,b]}
function breakPoints(tokens){const s=tokens.map(t=>t.t==='fn'?'':t.s).join(''),bp=[];
 for(let i=1;i<s.length;i++)if(/\s/.test(s[i-1])&&!/\s/.test(s[i]))bp.push(i);
 /* very long unbroken runs (no spaces): allow character positions so nothing is ever clipped */
 if(bp.length<2||s.length/(bp.length+1)>40){for(let i=1;i<s.length;i++)if(!bp.includes(i))bp.push(i);bp.sort((x,y)=>x-y)}
 return bp}
const refsOfTokens=tokens=>tokens.filter(t=>t.t==='fn').map(t=>t.id);
/* ---------- main renderer ---------- */
function createRenderer(doc,opts={}){
 const D=root.document,page=doc.page,k=(M.bookStyleOf&&M.bookStyleOf(doc))?1:SCALE[page.preset]||Math.max(.85,Math.min(1.12,page.width/182));/* 전역 스타일이 있으면 pt 값을 그대로 쓴다 */
 const notesCfg=doc.numbering?.notes||'footnote',num=M.numberNotes(doc),warnings=[];
 const cw=page.width-page.margins.inner-page.margins.outer,ch=page.height-page.margins.top-page.margins.bottom;
 const BSV=M.bookStyleVars?M.bookStyleVars(doc,!/ed-out-/.test(opts.outClass||'')):null,OPN=(M.bookStyleOf&&M.bookStyleOf(doc)||{}).opener,applyBS=e=>{if(BSV){e.classList.add('ed-bs');if(OPN&&OPN!=='classic')e.classList.add('ed-op-'+OPN);for(const [a,v] of Object.entries(BSV))e.style.setProperty(a,v)}};
 const meas=el('div','ed-measure ed-flow '+(opts.outClass||''));meas.style.setProperty('--ed-k',k);applyBS(meas);meas.style.width=cw+'mm';(opts.host||D.body).appendChild(meas);
 const probe=el('div');probe.style.cssText='width:100mm;height:0;position:absolute';meas.appendChild(probe);
 const PXMM=probe.getBoundingClientRect().width/100||96/25.4;probe.remove();
 const hOf=node=>{meas.appendChild(node);const cs=root.getComputedStyle(node);const r=(node.getBoundingClientRect().height+(parseFloat(cs.marginTop)||0)+(parseFloat(cs.marginBottom)||0))/PXMM;node.remove();return r};
 let LIVE=null;const ctxBase=()=>LIVE||({noteNo:id=>num.map[id]?.n??null,seenRef:new Set(),noRefIds:true});
 const titles={};let curChapter=null;const DUP=new Set(M.duplicateHeadingIds?M.duplicateHeadingIds(doc):[]);
 /* text-like unit factory: wrapper(cls) + optional label (head only) + inline tokens (+ optional trailer on the last piece) */
 function textUnit(b,{cls,tokens,label,trailer,tag='p',dir,keepTogetherFrac=0,first=true,anchor=true,id,extra}){const chId=curChapter;
  const build=(tok,{isFirst,isLast,cont})=>{const w=el(tag==='p'?'p':'div',cls+(cont?' ed-cont':'')+(isLast?'':' ed-split-head'));if(dir){w.dir=dir}
   if(isFirst&&label){w.appendChild(typeof label==='function'?label():el('span','ed-label',label))}
   const body=extra?.bodyClass?el('span',extra.bodyClass):w;renderTokens(tok,ctxBase(),body);if(isLast&&!dir&&tlen(tok)>30)keepLastTogether(body);if(body!==w)w.appendChild(body);
   if(isLast&&trailer)w.appendChild(trailer());if(!isLast)w.style.textAlignLast='justify';return w};
  const mk=(tok,isFirst,cont)=>{const node=build(tok,{isFirst,isLast:true,cont}),h=hOf(node);
   const u={id:id||b.id,blockId:b.id,kind:b.type,h,refs:refsOfTokens(tok),chapterId:chId,tokens:tok,first:isFirst,
    render:()=>{const n=build(tok,{isFirst,isLast:u.isLast!==false,cont});if(isFirst&&anchor)n.id='blk-'+b.id;return n}};
   if(keepTogetherFrac&&h<=ch*keepTogetherFrac)u.keepTogether=true;
   u.split=(maxH,o={})=>{const bp=breakPoints(tok);if(!bp.length)return null;const lh=lineH(cls,dir);
    /* box padding, borders and labels are not text lines: subtract them before counting lines (boxes such as code
       blocks and callouts were over-counted, so a 1-line piece could pass the 2-line rule) */
    const chrome=isTail=>{const key=cls+'|'+(dir||'')+'|'+(isTail?'t':(isFirst?'f':'h'))+(cont?'c':'');if(chromeCache[key]==null){const one=[{t:'text',s:'가',b:false,i:false}];chromeCache[key]=Math.max(0,hOf(build(one,isTail?{isFirst:false,isLast:true,cont:true}:{isFirst,isLast:false,cont}))-lh)}return chromeCache[key]};
    const fits=i=>{const [a]=cutTokens(tok,bp[i]);return hOf(build(a,{isFirst,isLast:false,cont}))<=maxH+.01};
    let lo=0,hi=bp.length-1,best=-1;while(lo<=hi){const m=(lo+hi)>>1;if(fits(m)){best=m;lo=m+1}else hi=m-1}
    if(best<0)return null;
    /* widows/orphans: at least 2 lines on each side unless forced */
    const minLines=o.force?1:2;
    for(let guard=0;best>=0&&guard<6;guard++){const [a,c]=cutTokens(tok,bp[best]);const ha=hOf(build(a,{isFirst,isLast:false,cont})),hc=hOf(build(c,{isFirst:false,isLast:true,cont:true}));
     const la=Math.max(1,Math.round((ha-chrome(false))/lh)),lc=Math.max(1,Math.round((hc-chrome(true))/lh));
     if(la<minLines)return null;
     if(lc>=minLines||o.force){const head=mk(a,isFirst,cont);head.isLast=false;head.h=ha;const tail=mk(c,false,true);return {head,tail}}
     /* move one line to the next page: find the break that leaves one line less */
     const target=ha-lh;let j=best-1;while(j>=0&&hOf(build(cutTokens(tok,bp[j])[0],{isFirst,isLast:false,cont}))>target+.01)j--;best=j}
    return null};
   /* a block that cannot be split under the 2+2 line rule (fewer than 4 lines, or kept together) must move whole */
   u.minH=()=>{const lh=lineH(cls,dir);return (u.keepTogether||Math.round(h/lh)<4)?h:Math.min(h,lh*2+0.5)};return u};
  return mk(tokens,first,false)}
 const lhCache={},chromeCache={};
 function lineH(cls,dir){const key=cls+'|'+(dir||'');if(lhCache[key])return lhCache[key];const a=el('p',cls);if(dir)a.dir=dir;a.style.paddingTop='0';a.style.paddingBottom='0';a.style.marginBottom='0';a.style.borderWidth='0';a.textContent='가';const one=hOf(a);a.textContent='가\n가';a.style.whiteSpace='pre';const two=hOf(a);return lhCache[key]=Math.max(1,two-one)}
 const P=s=>M.parseInline(s||'');
 const wr=b=>doc.template?.id==='worbs-research'&&Object.hasOwn(M.WORBS_ROLES,b.worbsRole)?b.worbsRole:'body';
 const roleCls=b=>wr(b)==='body'?'':' ed-worbs-'+wr(b);
 // Only HTTP(S) links, preserving the displayed original string (including after pagination).
 function sourceTokens(s){return P(s).flatMap(t=>{
  if(t.t!=='text')return [t];const a=[];let pos=0;
  for(const m of t.s.matchAll(/https?:\/\/[^\s<>]+/gi)){if(m.index>pos)a.push({...t,s:t.s.slice(pos,m.index)});a.push({...t,t:'url',s:m[0],href:m[0]});pos=m.index+m[0].length}
  if(pos<t.s.length)a.push({...t,s:t.s.slice(pos)});return a;
 })}
 function listTokens(s,b){
  if(wr(b)==='sources')return sourceTokens(s);
  const tok=P(s);
  if(wr(b)!=='language')return tok;
  // Highlight only a leading Greek/Hebrew lexical expression already present in the manuscript.
  const t=tok[0];if(!t||t.t!=='text')return tok;
  const m=/^([\u0370-\u03ff\u1f00-\u1fff\u0590-\u05ff\u0300-\u036f]+(?:[ /]+[\u0370-\u03ff\u1f00-\u1fff\u0590-\u05ff\u0300-\u036f]+)*)/.exec(t.s);
  if(!m)return tok;const lang=/[\u0590-\u05ff]/.test(m[1])?'heb':'grc';
  if(/[\u0590-\u05ff]/.test(m[1])&&/[\u0370-\u03ff\u1f00-\u1fff]/.test(m[1]))return tok;
  return [{...t,t:lang,s:m[1],b:true},...(t.s.length>m[1].length?[{...t,s:t.s.slice(m[1].length)}]:[]),...tok.slice(1)];
 }
 function boxUnit(b,node,{keepTogether=true,scalable=false,keepWithNext=false,breakBefore=null,master=null,chapterId=curChapter,h}={}){
  const H=h??hOf(node.cloneNode(true));return {id:b.id,blockId:b.id,kind:b.type,h:H,keepTogether,scalable,keepWithNext,breakBefore,master,chapterId,refs:b.__refs||M.refsOfBlock(b),
   render:u=>{const n=node.cloneNode(true);n.id='blk-'+b.id;if(u&&u.scale&&u.scale<1){n.style.transform='scale('+u.scale+')';n.style.transformOrigin='top center';n.style.height=(H*u.scale)+'mm'}return n}}}
 /* table / morph: rows are never split; long tables continue with the header repeated */
 function tableUnits(b){const chId=curChapter;const header=b.header||(b.type==='morph'?['형태','분석','의미']:null),rows=b.rows||[];
  const build=(rs,cont)=>{const w=el('div','ed-tablewrap');if(cont)w.appendChild(el('div','ed-tcont','(앞 표에서 이어짐)'));else if(b.caption){const c=el('div','ed-tcap');renderTokens(P(b.caption),ctxBase(),c);w.appendChild(c)}
   const t=el('table','ed-table'+(b.type==='morph'?' ed-morph':'')+roleCls(b));
   if(doc.template?.id==='worbs-research'&&header?.length===2&&Number.isFinite(b.worbsRefWidth)){const cg=el('colgroup'),c=el('col'),c2=el('col');c.style.width=Math.max(18,Math.min(42,b.worbsRefWidth))+'%';cg.append(c,c2);t.append(cg);t.style.tableLayout='fixed'}
   if(header){const th=el('thead'),tr=el('tr');for(const h of header){const c=el('th');renderTokens(P(h),ctxBase(),c);tr.appendChild(c)}th.appendChild(tr);t.appendChild(th)}
   const tb=el('tbody');for(const r of rs){const tr=el('tr');r.forEach((cell,ci)=>{const c=el('td');const tok=P(cell);if(b.rtlCols?.includes(ci)||M.classify(M.plain(tok))==='hebrew'){c.dir='rtl';c.style.textAlign='right'}renderTokens(tok,ctxBase(),c);tr.appendChild(c)});tb.appendChild(tr)}t.appendChild(tb);w.appendChild(t);return w};
  const mk=(rs,cont,first)=>{const h=hOf(build(rs,cont));const u={id:b.id+(cont?'@'+rs.length:''),blockId:b.id,kind:b.type,h,chapterId:chId,refs:[...new Set(rs.flat().flatMap(c=>M.refsIn(c)).concat(first&&b.caption?M.refsIn(b.caption):[]))],
    render:()=>{const n=build(rs,cont);if(first)n.id='blk-'+b.id;return n}};
   u.split=(maxH,o={})=>{let lo=1,hi=rs.length-1,best=0;while(lo<=hi){const m=(lo+hi)>>1;if(hOf(build(rs.slice(0,m),cont))<=maxH+.01){best=m;lo=m+1}else hi=m-1}
    if(!best&&o.force&&rs.length>1)best=1;    if(!best)return null;if(!o.force&&rs.length>=4){if(best<2)return null;if(rs.length-best<2)best=rs.length-2;if(best<2)return null}
    return {head:mk(rs.slice(0,best),cont,first),tail:mk(rs.slice(best),true,false)}};
   u.minH=()=>hOf(build(rs.slice(0,Math.min(2,rs.length)),cont));if(h<=ch*.4)u.keepTogether=true;return u};
  /* a row taller than most of a page cannot obey "rows are not split" without clipping: it is set as flowing text
     (header: cell / …) between the table parts, so it can continue on the next page. Normal rows are never split. */
  const tall=rows.map(r=>hOf(build([r],true))>ch*.8);if(!tall.some(Boolean))return [mk(rows,false,true)];
  const out=[];let run=[],first=true;const flush=()=>{if(run.length){out.push(mk(run,!first,first));first=false;run=[]}};
  rows.forEach((r,ri)=>{if(!tall[ri]){run.push(r);return}flush();warnings.push({code:'ROW_AS_TEXT',id:b.id,row:ri+1});const toks=[];r.forEach((c,ci)=>{if(ci)toks.push({t:'text',s:' / ',b:false,i:false});if(header&&header[ci])toks.push({t:'text',s:header[ci]+': ',b:true,i:false});toks.push(...P(c))});
   out.push(textUnit({id:b.id,type:'table-row'},{cls:'ed-para ed-rowtext',tokens:toks,tag:'div',id:b.id+'@row'+ri,anchor:first}));first=false});flush();return out}
 function headingLabel(b){return b.type==='numbered-heading'&&b.number?()=>el('span','ed-numno',b.number):null}
 const CALLOUT={'research-question':['ed-callout','연구 질문'],thesis:['ed-callout ed-thesis','핵심 논지'],insight:['ed-callout ed-insight','신학적 통찰'],application:['ed-callout ed-application','적용']};
 /* ---------- notes ---------- */
 const noteText=id=>doc.footnotes[id]?.text??'';
 function noteNode(id,tok,cls,cont,isFirst){const w=el('div',cls+(cont?' ed-cont':''));const no=el('span','ed-noteno');
  if(isFirst){const a=el('a',null,String(num.map[id]?.n??'?'));a.href='#fnref-'+id;no.appendChild(a);w.id='fn-'+id}else no.textContent='';
  w.appendChild(no);const body=el('span','ed-notebody');renderTokens(tok,{noteNo:id=>num.map[id]?.n??null,seenRef:new Set(),noRefIds:true},body);w.appendChild(body);return w}
 function noteUnitFor(id,tok=P(noteText(id)),isFirst=true,cls='ed-note'){const node=noteNode(id,tok,cls,!isFirst,isFirst),h=hOf(node);
  const u={id,h,render:()=>noteNode(id,tok,cls,!isFirst,isFirst)};
  u.split=room=>{const bp=breakPoints(tok);let lo=0,hi=bp.length-1,best=-1;while(lo<=hi){const m=(lo+hi)>>1;if(hOf(noteNode(id,cutTokens(tok,bp[m])[0],cls,!isFirst,isFirst))<=room+.01){best=m;lo=m+1}else hi=m-1}
   if(best<0)return null;
   /* footnotes keep at least 2 lines on each side of a page break: move a line to the next page when the tail
      would be a single line; a note too short for 2+2 is not split (it moves whole to the continuation) */
   const lh=lineH(cls),lines=t=>Math.max(1,Math.round((hOf(noteNode(id,t,cls,!isFirst,isFirst))-noteChrome(cls))/lh));
   for(let guard=0;best>=0&&guard<6;guard++){const [a,c]=cutTokens(tok,bp[best]);if(!c.length)return null;const la=lines(a),lc=lines(c);if(la<2)return null;
    if(lc>=2){const head=noteUnitFor(id,a,isFirst,cls),tail=noteUnitFor(id,c,false,cls);return {head,tail}}
    const target=hOf(noteNode(id,a,cls,!isFirst,isFirst))-lh;let j=best-1;while(j>=0&&hOf(noteNode(id,cutTokens(tok,bp[j])[0],cls,!isFirst,isFirst))>target+.01)j--;best=j}
   return null};
  return u}
 const noteChromeCache={};const noteChrome=cls=>{if(noteChromeCache[cls]==null)noteChromeCache[cls]=Math.max(0,hOf(noteNode('__c',[{t:'text',s:'가',b:false,i:false}],cls,true,false))-lineH(cls));return noteChromeCache[cls]};
 const noteCache={};const noteUnit=id=>{if(!doc.footnotes[id])return null;return noteCache[id]||(noteCache[id]=noteUnitFor(id))};
 /* ---------- block → units ---------- */
 function sectionTitle(b,text){const n=el('div','ed-sectitle',text);return {id:b.id+'#t',blockId:b.id,kind:'section-title',h:hOf(n.cloneNode(true)),keepWithNext:true,chapterId:curChapter,refs:[],render:()=>{const x=n.cloneNode(true);x.id='blk-'+b.id;return x}}}
 function endnoteUnits(b,ids,title){const out=[sectionTitle(b,title)];for(const id of ids){const tok=P(noteText(id));const u=textUnit({id:b.id,type:'endnote'},{cls:'ed-endnote-p',tokens:tok,tag:'div',id:b.id+':'+id,label:()=>{const s=el('span','ed-noteno');const a=el('a',null,String(num.map[id]?.n??'?'));a.href='#fnref-'+id;s.appendChild(a);return s}});
   const r0=u.render;u.render=()=>{const n=r0();n.classList.add('ed-endnote');if(u.first!==false)n.id='fn-'+id;return n};u.refs=[];out.push(u)}return out}
 function unitsFor(b,env){const T=b.type;
  switch(T){
   case 'cover':case 'title-page':{const n=el('div',T==='cover'?'ed-cover':'ed-titlepage');
    if(T==='cover'){const add=(c,v)=>{if(v){const x=el('div',c);renderTokens(P(v),ctxBase(),x);n.appendChild(x)}};add('ed-crange',b.range);add('ed-ctitle',b.title||doc.title);add('ed-csub',b.subtitle);const meta=[b.researcher,b.date].filter(Boolean);if(meta.length)add('ed-cmeta',meta.join('\n'));n.lastChild&&(n.lastChild.style.whiteSpace='pre-line')}
    else{const x=el('div','ed-ttitle');renderTokens(P(b.title||doc.title),ctxBase(),x);n.appendChild(x);if(b.subtitle){const y=el('div','ed-csub');renderTokens(P(b.subtitle),ctxBase(),y);n.appendChild(y)}if(b.author){const y=el('div','ed-tauthor');renderTokens(P(b.author),ctxBase(),y);n.appendChild(y)}if(b.publisher){const y=el('div','ed-tpub');renderTokens(P(b.publisher),ctxBase(),y);n.appendChild(y)}}
    n.style.height=ch+'mm';const u=boxUnit(b,n,{breakBefore:'page',master:T==='cover'?'cover':'title',h:ch-0.02});u.fullPage=true;return [u]}
   case 'half-title':case 'dedication':case 'part':{const n=el('div','ed-'+T);
    if(T==='half-title'){const x=el('div','ed-httl');renderTokens(P(b.title||doc.title),ctxBase(),x);n.appendChild(x)}
    else if(T==='dedication'){const x=el('div','ed-dedi');renderTokens(P(b.text||''),ctxBase(),x);x.style.whiteSpace='pre-line';n.appendChild(x)}
    else{titles[b.id]=M.plain(P(b.title||''));if(b.label)n.appendChild(el('div','ed-partno',b.label));const t=el('div','ed-parttl');renderTokens(P(b.title||''),ctxBase(),t);n.appendChild(t);n.appendChild(el('div','ed-chrule'));if(b.summary){const sm=el('div','ed-partsum');renderTokens(P(b.summary),ctxBase(),sm);n.appendChild(sm)}}
    n.style.height=ch+'mm';const u=boxUnit(b,n,{breakBefore:T==='part'?'chapter':'page',master:T==='part'?'chapter':'title',h:ch-0.02});u.fullPage=true;if(T==='part')u.kind='chapter';return [u]}
   case 'about-author':{const out=[sectionTitle(b,b.title||'지은이 소개')];out[0].breakBefore='page';const nm=el('div','ed-author-name');renderTokens(P(b.name||''),ctxBase(),nm);if(b.name)out.push(boxUnit(b,nm,{keepWithNext:true}));
    for(const para of String(b.text||'').split(/\n\s*\n/).filter(x=>x.trim()))out.push(textUnit({...b,id:b.id+'#'+out.length},{cls:'ed-para ed-author-bio',tokens:P(para.trim()),id:b.id+'#'+out.length}));return out}
   case 'colophon':{const n=el('div','ed-colophon');const line=(c,v)=>{if(v){const x=el('div',c);renderTokens(P(String(v)),ctxBase(),x);n.appendChild(x)}};
    line('ed-coltitle',b.title||doc.title);line('ed-colsub',b.subtitle);const rows=[['시리즈',b.series],['지은이',b.author],['펴낸곳',b.publisher],['등록·주소',b.imprint],['발행',b.edition],['ISBN',b.isbn],['정가',b.price],['연락처',b.contact]].filter(r=>r[1]);
    if(rows.length){const t=el('div','ed-colrows');for(const [a,v] of rows){const r=el('div','ed-colrow');r.appendChild(el('span','ed-colkey',a));const vv=el('span','ed-colval');renderTokens(P(String(v)),ctxBase(),vv);r.appendChild(vv);t.appendChild(r)}n.appendChild(t)}
    line('ed-colnote',b.note);line('ed-colcopy',b.copyright);
    n.style.height=ch+'mm';const u=boxUnit(b,n,{breakBefore:'page',master:'title',h:ch-0.02});u.fullPage=true;return [u]}
   case 'chapter':{curChapter=b.id;titles[b.id]=M.plain(P(b.title));const n=el('div','ed-chapter'+(b.compact?' ed-compact':''));if(b.number){const lab=b.numberLabel||('Chapter '+b.number);n.appendChild(el('div','ed-chno'+(/[가-힣]/.test(lab)?' ed-chno-ko':''),lab))}const t=el('div','ed-chtitle');renderTokens(P(b.title),ctxBase(),t);n.appendChild(t);n.appendChild(el('div','ed-chrule'));if(b.summary){const s=el('div','ed-chsum');renderTokens(P(b.summary),ctxBase(),s);n.appendChild(s)}
    return [boxUnit(b,n,{breakBefore:b.breakBefore===false?null:'chapter',master:'chapter',keepWithNext:true,chapterId:b.id})]}
   case 'toc':{const ents=M.tocEntries(doc),pageOf=env.prev||{};const disp=p=>p==null?'—':String(p+(doc.numbering?.pageStart||1)-1);
    const rows=ents.map(e=>{const r=el('div','ed-toc-row l'+e.level);const a=el('a',null,e.text);a.href='#blk-'+e.id;a.style.color='inherit';a.style.textDecoration='none';r.appendChild(a);r.appendChild(el('span','ed-dots'));r.appendChild(el('span','ed-tocno',disp(pageOf[e.id])));return r});
    const out=[sectionTitle(b,b.title||'차례')];out[0].breakBefore=b.breakBefore===false?null:'page';out[0].master='toc';
    rows.forEach((r,i)=>out.push({id:b.id+'#'+i,blockId:b.id+'#'+i,kind:'toc-row',h:hOf(r.cloneNode(true)),chapterId:curChapter,refs:[],render:()=>r.cloneNode(true)}));if(b.breakAfter!==false)out.push({id:b.id+'#end',blockId:b.id,kind:'pagebreak',h:0,refs:[],chapterId:curChapter,render:()=>el('span')});/* 차례 다음 본문은 새 쪽에서 */return out}
   case 'h1':case 'h2':case 'h3':case 'numbered-heading':{if(DUP.has(b.id)){warnings.push({code:'DUP_HEADING_HIDDEN',id:b.id});return []}const cls=(T==='numbered-heading'?'ed-h'+(b.level||2):'ed-'+T)+roleCls(b)+(b.entryTitle?' ed-entry-title':'');const u=textUnit(b,{cls,tokens:P(b.text),label:headingLabel(b),tag:'div'});u.keepWithNext=true;u.keepTogether=true;u.chainKeep=true;/* 제목 연속(장→절→소제목)도 다음 본문과 함께 넘긴다 */if(b.breakBefore)u.breakBefore='page';return [u]}
   case 'para':{const u=textUnit(b,{cls:'ed-para'+roleCls(b),tokens:wr(b)==='sources'?sourceTokens(b.text):P(b.text)});if(wr(b)==='language'&&u.h<ch*.12)u.keepWithNext=true;return [u]}
   case 'emphasis':return [textUnit(b,{cls:'ed-emphasis',tokens:P(b.text)})];
   case 'quote':return [textUnit(b,{cls:'ed-quote'+(b.pre?' ed-pre':''),tokens:P(b.text),tag:'div',keepTogetherFrac:.3})];
   case 'scripture':return [textUnit(b,{cls:'ed-scripture',tokens:P(b.text),tag:'div',keepTogetherFrac:.35,trailer:b.reference?()=>{const r=el('span','ed-ref');renderTokens(P(b.reference),ctxBase(),r);return r}:null})];
   case 'hebrew':{const u=textUnit(b,{cls:'ed-hebrew',tokens:[{t:'text',s:b.text||'',b:false,i:false}],tag:'div',dir:'rtl',keepTogetherFrac:.25});const r0=u.render;u.render=()=>{const n=r0();n.lang='he';return n};return [u]}
   case 'greek':{const u=textUnit(b,{cls:'ed-greek',tokens:P(b.text),tag:'div',keepTogetherFrac:.25});const r0=u.render;u.render=()=>{const n=r0();n.lang='grc';return n};return [u]}
   case 'translit':return [textUnit(b,{cls:'ed-translit',tokens:P(b.text),tag:'div'})];
   case 'research-question':case 'thesis':case 'insight':case 'application':{const [cls,lab]=CALLOUT[T];return [textUnit(b,{cls,tokens:P(b.text),tag:'div',label:b.label||lab,keepTogetherFrac:.4})]}
   case 'list':return (b.items||[]).map((it,i)=>{const mark=b.ordered?(i+1)+'.':'•';const u=textUnit(b,{cls:'ed-li'+roleCls(b),tokens:listTokens(it,b),tag:'div',id:b.id+'#'+i,anchor:i===0,label:()=>el('span','ed-mark',mark),extra:{bodyClass:'ed-libody'},keepTogetherFrac:wr(b)==='language'?.35:0});return u});
   case 'table':case 'morph':return tableUnits(b);
   case 'word-study':{const lang=b.lang==='heb'?'heb':'grc',n=el('div','ed-ws-head');const meta=el('div','ed-ws-meta');
    const row=(k2,v)=>{if(!v)return;const d=el('div');d.appendChild(el('b',null,k2));renderTokens(P(v),ctxBase(),d);meta.appendChild(d)};
    row('음역',b.translit);row('품사',b.pos);row('기본 뜻',b.gloss);row('사전 번호',b.number);row('빈도',b.frequency);
    n.appendChild(meta);const lem=el('div','ed-ws-lemma '+lang,b.lemma||'');lem.lang=lang==='heb'?'he':'grc';if(lang==='heb')lem.dir='rtl';n.appendChild(lem);
    const head=boxUnit(b,n,{keepWithNext:true});head.keepTogether=true;head.master='language';head.refs=[b.gloss,b.translit,b.pos].flatMap(s=>M.refsIn(s||''));const out=[head];
    const sec=(key,label,text)=>{if(!text)return;out.push(textUnit(b,{cls:'ed-ws-sec ed-para',tokens:P(text),tag:'div',id:b.id+'#'+key,anchor:false,label}))};
    (b.senses||[]).forEach((s,i)=>sec('s'+i,i===0?'의미':null,(b.senses.length>1?(i+1)+'. ':'')+s));sec('rel','관련어',(b.related||[]).join(' · '));sec('n','해설',b.notes);
    out.forEach(u=>u.master='language');return out}
   case 'relation':case 'history-flow':{const n=el('div','ed-diagram ed-'+(T==='relation'?'relation':'flow'));if(b.title){const t=el('div','ed-dtitle');renderTokens(P(b.title),ctxBase(),t);n.appendChild(t)}
    const rowEl=el('div','ed-flowrow');(b.nodes||[]).forEach((nd,i)=>{if(i&&T==='history-flow')rowEl.appendChild(el('span','ed-arrow','→'));const x=el('div','ed-node'+(T==='relation'&&i===0?' ed-center':''));const lb=el('b');renderTokens(P(nd.label),ctxBase(),lb);x.appendChild(lb);if(nd.text){const s=el('span');renderTokens(P(nd.text),ctxBase(),s);x.appendChild(s)}rowEl.appendChild(x)});n.appendChild(rowEl);
    return [boxUnit(b,n,{scalable:true})]}
   case 'timeline':{const out=[];if(b.title){const t=el('div','ed-diagram ed-timeline');const tt=el('div','ed-dtitle');renderTokens(P(b.title),ctxBase(),tt);t.appendChild(tt);const u=boxUnit(b,t,{keepWithNext:true});out.push(u)}
    (b.nodes||[]).forEach((nd,i)=>{const r=el('div','ed-timeline');const g=el('div','ed-tl');const d=el('b');renderTokens(P(nd.label),ctxBase(),d);g.appendChild(d);const s=el('span');renderTokens(P(nd.text),ctxBase(),s);g.appendChild(s);r.appendChild(g);const u=boxUnit({...b,id:b.id+'#'+i,__refs:[...M.refsIn(nd.label||''),...M.refsIn(nd.text||'')]},r);u.blockId=i||b.title?b.id+'#'+i:b.id;out.push(u)});return out}
   case 'figure':{const n=el('figure','ed-figure');if(b.src&&/^(data:image\/(png|jpeg|webp|gif|svg\+xml);|blob:|assets\/|\.\/|https:\/\/)/i.test(b.src)){const img=el('img');img.src=b.src;img.alt=b.alt||'';/* 크기를 미리 알려 큰 그림이 늦게 풀려도 측정이 어긋나지 않게 */{const nw=opts.natural&&opts.natural[b.src],nh=opts.naturalH&&opts.naturalH[b.src];if(nw&&nh){img.width=nw;img.height=nh;img.style.aspectRatio=nw+' / '+nh}}if(b.widthMm)img.style.width=Math.min(cw,b.widthMm)+'mm';n.appendChild(img)}else{const ph=el('div','ed-node','그림 자리 (이미지 없음)');ph.style.height='30mm';n.appendChild(ph)}
    if(b.caption){const c=el('figcaption','ed-caption');renderTokens(P(b.caption),ctxBase(),c);n.appendChild(c)}
    const nw=opts.natural&&opts.natural[b.src];if(nw){const wmm=Math.min(cw,b.widthMm||cw);const dpi=Math.round(nw/(wmm/25.4));warnings.push({code:dpi<150?'LOW_DPI':'DPI',id:b.id,dpi})}return [boxUnit(b,n,{scalable:true})]}
   case 'divider':{const dv=el('div','ed-divider');dv.setAttribute('role','separator');dv.setAttribute('aria-label','✦ ✦ ✦');for(let k=0;k<3;k++)dv.appendChild(el('span','ed-orn-d'));return [boxUnit(b,dv,{keepTogether:true})]}/* 글꼴에 없는 ✦ 대신 CSS 장식 */
   case 'pagebreak':return [{id:b.id,blockId:b.id,kind:'pagebreak',h:0,refs:[],chapterId:curChapter,render:()=>el('span')}];
   case 'endnotes':{const ids=env.endnoteIds(b);if(!ids.length)return [];return endnoteUnits(b,ids,b.title||'미주')}
   case 'bibliography':{const list=M.sortBib(doc.bibliography||[]);const out=[sectionTitle(b,b.title||'참고문헌')];out[0].master='references';
    let unv=0;for(const e of list){const runs=M.formatBib(e);const ver=M.bibVerified(e);if(!ver)unv++;const build=()=>{const p=el('div','ed-bib');for(const r of runs){const s=r.i?el('i',null,r.s):D.createTextNode(r.s);p.appendChild(s)}if(!ver&&b.markUnverified!==false){const m=el('span','ed-unv',' †');m.title='확인되지 않은 서지 정보';p.appendChild(m)}p.id='bib-'+e.id;return p};
     out.push({id:b.id+':'+e.id,blockId:b.id+':'+e.id,kind:'bib',h:hOf(build()),keepTogether:true,master:'references',chapterId:curChapter,refs:[],render:build})}
    if(unv&&b.markUnverified!==false){const n=el('div','ed-tcont','† 표시는 원문 대조로 확인되지 않은 서지 정보입니다.');n.style.textAlign='left';out.push({id:b.id+'#unv',blockId:b.id+'#unv',kind:'bib-note',h:hOf(n.cloneNode(true)),refs:[],master:'references',render:()=>n.cloneNode(true)})}
    if(!list.length){const n=el('div','ed-tcont','등록된 참고문헌이 없습니다.');out.push({id:b.id+'#e',blockId:b.id+'#e',kind:'bib-note',h:hOf(n.cloneNode(true)),refs:[],render:()=>n.cloneNode(true)})}
    return out}
   case 'abbreviations':{const items=b.items||doc.abbreviations||[];return [sectionTitle(b,b.title||'약어표'),...tableUnits({id:b.id+'#t',type:'table',header:['약어','뜻'],rows:items.map(a=>[a.abbr||'',a.full||''])})]}
   case 'scripture-index':{const pageOf=env.prev||{},kind=b.kind||'scripture',idx=new Map();
    for(const x of doc.blocks){if(kind==='scripture'){const refs=[...(x.type==='scripture'&&x.reference?[M.plain(P(x.reference))]:[]),...(Array.isArray(x.scriptureRefs)?x.scriptureRefs:[])];for(const r of refs){if(!idx.has(r))idx.set(r,new Set());idx.get(r).add(x.id)}}
     else if(x.type==='word-study'&&x.lemma){const key=JSON.stringify([x.lemma,x.translit||'']);if(!idx.has(key))idx.set(key,new Set());idx.get(key).add(x.id)}}
    const out=[sectionTitle(b,b.title||(kind==='scripture'?'성구 색인':'원어 색인'))];
    for(const [key,ids] of idx){const pages=[...new Set([...ids].map(i=>pageOf[i]).filter(Boolean))].sort((a,c)=>a-c).map(p=>p+(doc.numbering?.pageStart||1)-1);const r=el('div','ed-toc-row l1');let a;if(kind!=='scripture'){const [lem,tr]=JSON.parse(key),isH=/[\u0590-\u05FF]/.test(lem);a=el('span');const l=el('span',isH?'ed-heb':'ed-grc',lem);l.lang=isH?'he':'grc';if(isH)l.dir='rtl';a.appendChild(l);if(tr){a.appendChild(D.createTextNode(' ('));a.appendChild(el('span','ed-tr',tr));a.appendChild(D.createTextNode(')'))}}else a=el('span',null,key);r.appendChild(a);r.appendChild(el('span','ed-dots'));r.appendChild(el('span','ed-tocno',pages.join(', ')||'—'));
     out.push({id:b.id+':'+key,blockId:b.id+':'+key,kind:'index-row',h:hOf(r.cloneNode(true)),refs:[],chapterId:curChapter,render:()=>r.cloneNode(true)})}
    if(!idx.size){const n=el('div','ed-tcont','색인할 구조화 데이터가 없습니다.');out.push({id:b.id+'#e',blockId:b.id+'#e',kind:'index-row',h:hOf(n.cloneNode(true)),refs:[],render:()=>n.cloneNode(true)})}
    return out}
   default:warnings.push({code:'UNKNOWN_BLOCK',id:b.id,type:T});return []}}
 /* endnote collection per mode */
 const chapterOf={};{let c=null;for(const b of doc.blocks){if(b.type==='chapter')c=b.id;chapterOf[b.id]=c}}
 function build(prev){curChapter=null;warnings.length=0;const units=[];let lastWasFull=false;
  const docEnd=notesCfg==='document-end',chEnd=notesCfg==='chapter-end';
  const env={prev,endnoteIds:b=>docEnd?num.order:chEnd?num.order.filter(id=>num.map[id].chapter===chapterOf[b.id]):[]};
  const hasExplicit=doc.blocks.some(b=>b.type==='endnotes');
  const flushChapter=(chId,beforeId)=>{if(!chEnd)return;const ids=num.order.filter(id=>num.map[id].chapter===chId);if(ids.length)units.push(...endnoteUnits({id:'en-'+(chId||'front')+'-'+beforeId,type:'endnotes'},ids,'미주'))};
  for(const b of doc.blocks){
   if(chEnd&&b.type==='chapter'&&curChapter!==null)flushChapter(curChapter,b.id);
   if(b.type==='endnotes'&&chEnd)continue;
   const us=unitsFor(b,env);for(const u of us){if(u.chapterId===undefined)u.chapterId=curChapter;if(lastWasFull&&!u.breakBefore)u.breakBefore='page';lastWasFull=!!u.fullPage;units.push(u)}}
  if(chEnd)flushChapter(curChapter,'end');
  if(docEnd&&!hasExplicit&&num.order.length)units.push(...endnoteUnits({id:'en-doc',type:'endnotes'},num.order,'미주'));
  return units}
 function paginate(){const bodyLH=lineH('ed-para');const env={runtMinH:bodyLH*3.2,runtTargetH:bodyLH*5.2,contentH:ch,notesMode:notesCfg==='footnote'?'footnote':'endnote',chapterRecto:doc.numbering?.chapterRecto!==false&&page.binding!=='simplex',noteUnit};
  const res=L.paginateStable(prev=>build(prev).map(u=>({...u})),env,4);res.warnings.push(...warnings);
  for(const id of num.missing)res.warnings.push({code:'MISSING_FOOTNOTE',id});for(const id of num.unused)res.warnings.push({code:'UNUSED_FOOTNOTE',id});return res}
 /* ---------- page DOM ---------- */
 function pageEls(res){LIVE={noteNo:id=>num.map[id]?.n??null,seenRef:new Set(),noRefIds:false};try{return pageEls0(res)}finally{LIVE=null}}
 function pageEls0(res){const out=[],start=doc.numbering?.pageStart||1,n=res.pages.length;let running=null;
  const creep=page.binding==='perfect'&&page.mirror?Math.min(3,Math.max(0,(n-64)/64)):0;if(creep>0)res.warnings.push({code:'BINDING_CREEP',mm:+creep.toFixed(2),pages:n});
  res.pages.forEach((pg,i)=>{const no=i+1,disp=no+start-1,recto=no%2===1,mg=L.marginsFor(no,page);if(creep>0&&page.margins.outer-creep>=12){if(recto){mg.left+=creep;mg.right-=creep}else{mg.left-=creep;mg.right+=creep}}
   if(pg.chapterId)running=pg.chapterId;const units=pg.units;const firstMaster=pg.blank?'blank':units[0]?.master||pg.master||'body';
   const master=pg.blank?'blank':units.some(u=>u.fullPage)?(units[0].master||'cover'):pg.master==='chapter'||units[0]?.kind==='chapter'?'chapter':units.some(u=>u.master==='references')?'references':units.some(u=>u.master==='language')?'language':units[0]?.master==='toc'?'toc':'body';
   const p=el('section','ed-page ed-m-'+master+' '+(opts.outClass||''));p.style.setProperty('--ed-k',k);applyBS(p);p.style.width=page.width+'mm';p.style.height=page.height+'mm';p.dataset.page=no;p.dataset.master=master;
   if(master==='cover'&&doc.output?.gold!==false)p.appendChild(el('div','ed-frame'));
   const c=el('div','ed-content');c.style.left=mg.left+'mm';c.style.top=mg.top+'mm';c.style.width=cw+'mm';c.style.height=ch+'mm';
   const flow=el('div','ed-flow');const nodes=units.map(u=>u.render(u));
   /* vertical justification: on pages that continue to the next page, spread the leftover space over block
      boundaries (more before headings, none inside lists), capped so pages never look stretched */
   const nextPg=res.pages[i+1];const continues=nextPg&&!nextPg.blank&&!(nextPg.units[0]&&(nextPg.units[0].breakBefore||nextPg.units[0].fullPage));
   if(opts.verticalJustify!==false&&continues&&['body','language','references','chapter'].includes(master)&&units.length>1&&!units.some(u=>u.scale)){
    const left=ch-pg.used-pg.notesH-(pg.notes.length?0.5:0);const cap=Math.min(left,opts.vjMax??12);
    if(cap>0.3){const isHead=u=>/^(h1|h2|h3|numbered-heading|section-title|word-study)$/.test(u.kind)||u.keepWithNext;
     const w=units.map((u,k)=>k===0?0:(units[k-1].blockId===u.blockId||(u.kind==='list'&&units[k-1].kind==='list')||units[k-1].keepWithNext&&!isHead(u))?0:isHead(u)?2:1);
     const tot=w.reduce((a,x)=>a+x,0);if(tot>0){const per=Math.min(cap/tot,4);w.forEach((x,k)=>{if(x>0){const sp=el('div','ed-vj');sp.style.height=(x*per).toFixed(3)+'mm';nodes[k]=[sp,nodes[k]]}})}}}
   for(const n of nodes.flat())flow.appendChild(n);c.appendChild(flow);
   if(pg.notes.length){const nt=el('div','ed-notes');for(const nu of pg.notes)nt.appendChild(nu.render());c.appendChild(nt)}
   p.appendChild(c);
   const showHead=master==='body'||master==='language'||master==='references',showNo=!['cover','blank','title'].includes(master);
   if(showHead&&doc.numbering?.showHead!==false){const hd=el('div','ed-head');hd.style.top=(mg.top-10)+'mm';hd.style.left=mg.left+'mm';hd.style.width=cw+'mm';hd.style.textAlign=recto?'right':'left';
    hd.textContent=master==='references'?'참고문헌':master==='language'?(recto?'원어 연구':doc.title):recto?(titles[running]||doc.title):doc.title;p.appendChild(hd)}
   if(showNo&&doc.numbering?.showPage!==false){const ft=el('div','ed-foot ed-pageno');ft.style.bottom=Math.max(1,mg.bottom-12)+'mm';ft.style.left=mg.left+'mm';ft.style.width=cw+'mm';ft.style.textAlign=master==='chapter'||doc.numbering?.folio==='center'?'center':recto?'right':'left';ft.textContent=String(disp);p.appendChild(ft)}
   out.push(p)});return out}
 function destroy(){meas.remove()}
 return {paginate,pageEls,destroy,contentH:ch,contentW:cw,scale:k,numbering:num,PXMM}}
/* render a document into a host element; returns pages + diagnostics */
async function render(doc,host,opts={}){const t0=(root.performance||Date).now();await fontsReadyFor(doc);
 /* any font that still arrives while measuring invalidates the measurements: render again (bounded) */
 let fontEvents=0;const onFont=()=>{fontEvents++};try{root.document.fonts.addEventListener('loadingdone',onFont)}catch(e){}
 const outClass=(opts.outputStyle&&opts.outputStyle!=='original'?'ed-out-'+(opts.outputStyle==='grayscale'?'grayscale':'ink'):'')+(doc.output?.gold===false?' ed-no-gold':'')+(doc.typography?.lineBreak==='word'?'':' ed-break-syllable');/* 확정 2026-12-22: 글자 단위가 기본, 명시적 'word'(어절)는 유지 */
 /* wait for images so measurement is exact */
 const natural={},naturalH={};const imgs=(doc.blocks||[]).filter(b=>b.type==='figure'&&b.src).map(b=>new Promise(r=>{const i=new Image();i.onload=async()=>{natural[b.src]=i.naturalWidth;naturalH[b.src]=i.naturalHeight;try{await i.decode()}catch(e){}r()};i.onerror=()=>r();i.src=b.src}));await Promise.all(imgs);
 let R,res,els,attempt=0;
 for(;attempt<3;attempt++){const before=fontEvents;R=createRenderer(doc,{host:opts.measureHost||root.document.body,outClass,natural,naturalH});try{res=R.paginate();els=R.pageEls(res);if(hasOuter(doc)){try{els=[outerCoverPage(doc),...els]}catch(e){res.warnings.push({code:'COVER_DESIGN',text:String(e&&e.message||e)})}}}finally{R.destroy()}
  if(host){host.textContent='';for(const e of els)host.appendChild(e)}
  try{await root.document.fonts.ready}catch(e){}if(fontEvents===before)break}
 try{root.document.fonts.removeEventListener('loadingdone',onFont)}catch(e){}
 if(attempt>0)res.warnings.push({code:'FONT_RELAYOUT',attempts:attempt+1});
 const ms=(root.performance||Date).now()-t0;return {pages:els,result:res,warnings:res.warnings,pageCount:els.length,ms,passes:res.passes,converged:res.converged,contentW:R.contentW,contentH:R.contentH}}
/* post-render self check: every page's flow + notes must fit inside the content box (no clipping) */
function checkPages(els,PX){const bad=[];for(const p of els){const c=p.querySelector('.ed-content');if(!c)continue;const cr=c.getBoundingClientRect();const f=c.querySelector('.ed-flow'),n=c.querySelector('.ed-notes');
  const fb=f?f.getBoundingClientRect():null,nb=n?n.getBoundingClientRect():null;
  if(fb&&fb.bottom>cr.bottom+1.5)bad.push({page:+p.dataset.page,code:'FLOW_OVERFLOW',px:+(fb.bottom-cr.bottom).toFixed(1)});
  if(fb&&nb&&fb.bottom>nb.top+1.5)bad.push({page:+p.dataset.page,code:'NOTES_OVERLAP',px:+(fb.bottom-nb.top).toFixed(1)});
  for(const x of c.querySelectorAll('.ed-flow > *')){if(x.scrollWidth>x.clientWidth+2&&getComputedStyle(x).overflowX!=='visible')bad.push({page:+p.dataset.page,code:'H_CLIP',id:x.id})}}
 return bad}
/* print: only the editorial pages, at the real page size */
async function printPages(els,page){const D=root.document;let box=D.getElementById('edPrint');if(!box){box=el('div');box.id='edPrint';D.body.appendChild(box)}box.textContent='';for(const e of els)box.appendChild(e.cloneNode(true));
 let st=D.getElementById('edPageSize');if(!st){st=el('style');st.id='edPageSize';D.head.appendChild(st)}st.textContent='@page{size:'+page.width+'mm '+page.height+'mm;margin:0}';
 D.body.classList.add('ed-printing');const done=()=>{D.body.classList.remove('ed-printing');st.remove();box.replaceChildren();root.removeEventListener('afterprint',done)};root.addEventListener('afterprint',done);
 try{const pr=root.NBPrintFidelity?await root.NBPrintFidelity.ready(box):null;root.__paLastPrintReport=pr;root.print();return pr}catch(e){done();throw e}}
/* front panel of the selected cover design, sized to the trim (used on the book's first page and when the cover is swapped) */
function coverLayer(doc,panel='front'){const D=root.document,C=root.NBBookCover,cs=doc.coverSpec||{},o=C.build(doc,cs.design,{spineMm:Number(cs.spineMm)||0,bleed:0,override:cs.override});o.el.querySelectorAll('.bc-guide').forEach(x=>x.remove());
 const lay=D.createElement('div');lay.className='ed-cover-design';Object.assign(lay.style,{position:'absolute',left:0,top:0,width:doc.page.width+'mm',height:doc.page.height+'mm',overflow:'hidden',zIndex:2});
 Object.assign(o.el.style,{position:'absolute',left:-(panel==='back'?o.geometry.bleed:o.geometry.frontX)+'mm',top:-o.geometry.top+'mm',margin:0});lay.appendChild(o.el);return lay}
/* POD body: the outer cover is printed separately, so the designed front is replaced by a plain title page (속표지) */
/* PA-COVER-APPLICATION-HOTFIX-01: the selected design is a separate outer cover page placed before page 1; the book's own
   inner cover / title page stays a body element. POD body = the same pages without the outer cover. */
function hasOuter(doc){const cs=doc&&doc.coverSpec;return !!(cs&&cs.design&&cs.front!==false&&root.NBBookCover&&root.document)}
function outerCoverPage(doc,panel='front'){const p=root.document.createElement('section');p.className='ed-page ed-m-cover ed-outer-cover';p.dataset.master='cover';p.dataset.outer=panel;
 Object.assign(p.style,{width:doc.page.width+'mm',height:doc.page.height+'mm',position:'relative',overflow:'hidden'});p.appendChild(coverLayer(doc,panel));return p}
function podBody(doc){const d=JSON.parse(JSON.stringify(doc));if(d.coverSpec)d.coverSpec={...d.coverSpec,front:false};return d}

const api={coverLayer,outerCoverPage,hasOuter,podBody,render,createRenderer,fontsReady,fontsReadyFor,docText,renderTokens,cutTokens,breakPoints,checkPages,printPages};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBEdRender=api;
})(typeof globalThis!=='undefined'?globalThis:this);
