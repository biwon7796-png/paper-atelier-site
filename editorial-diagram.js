/* PA-COMPLEX-CONTENT-TYPESETTING-01: diagram typesetting for the editorial engine (independent module, no library).
   source text → parse() → graph → layout() → svg() string. Pure functions: text measurement is injected, so everything
   except cleanSvg() runs in Node. Output is SVG with real text and paths, so the PDF stays vector and searchable.
   Supported: Mermaid flowchart/graph and mindmap, "org" (indented list), "concept" (relation list), sanitised SVG.
   Anything else throws a DiagramError; the renderer then shows a visible warning together with the source. A diagram is
   never drawn partially and never turned into running text. */
(function(root){
'use strict';
class DiagramError extends Error{constructor(code,message,line){super(message);this.code=code;this.line=line||0}}
const fail=(code,msg,line)=>{throw new DiagramError(code,msg,line)};
const LIMITS=Object.freeze({source:200000,svg:400000,nodes:200,edges:400});
const KINDS=Object.freeze({mermaid:'Mermaid 흐름도',org:'조직도',concept:'개념 관계도',svg:'SVG 벡터 그림',unsupported:'지원하지 않는 콘텐츠'});
/* fence language → diagram kind (null: an ordinary code block) */
function kindOfFence(lang){const l=String(lang||'').trim().toLowerCase().split(/[\s{]/)[0];
 if(l==='mermaid'||l==='mmd')return 'mermaid';if(['org','orgchart','org-chart','조직도'].includes(l))return 'org';if(['concept','relation','concept-map','개념도','관계도','개념관계도'].includes(l))return 'concept';if(l==='svg')return 'svg';
 if(['plantuml','puml','dot','graphviz','d2','ditaa','tikz','wavedrom','vega','vega-lite','bpmn','excalidraw','drawio','nomnoml','svgbob','structurizr','erd','geojson','topojson','stl'].includes(l))return 'unsupported';return null}
/* ---------- labels ---------- */
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',middot:'·'};
function label(s){return String(s??'').replace(/<br\s*\/?>/gi,'\n').replace(/\\n/g,'\n').replace(/<\/?(?:b|i|u|em|strong|small|sub|sup|span|font|div|p)\b[^>]*>/gi,'').replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):+e.slice(1)):ENT[e.toLowerCase()]||m).replace(/#(quot|amp|lt|gt);/g,(m,e)=>ENT[e]).replace(/\*\*([^*]+)\*\*/g,'$1').split('\n').map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n')}
const unq=s=>{s=s.trim();const m=/^"([\s\S]*)"$/.exec(s);s=m?m[1]:s;const k=/^`([\s\S]*)`$/.exec(s);return label(k?k[1]:s)};
/* ---------- Mermaid flowchart ---------- */
const SHAPES=[['(((',')))','circle'],['((','))','circle'],['([','])','stadium'],['[[',']]','subroutine'],['[(',')]','cylinder'],['{{','}}','hexagon'],['[/','/]','para'],['[\\','\\]','para'],['[/','\\]','para'],['[\\','/]','para'],['(',')','round'],['[',']','rect'],['{','}','diamond'],['>',']','rect']];
function readNode(s,i,ln){const m=/^[\p{L}\p{N}_](?:[\p{L}\p{N}_.]|-(?![-.>]))*/u.exec(s.slice(i));if(!m)return null;let j=i+m[0].length;const n={id:m[0]};
 if(s.startsWith('@{',j))fail('DIAGRAM_SYNTAX','@{ } 도형 문법은 지원하지 않습니다.',ln);
 const cands=SHAPES.filter(x=>s.startsWith(x[0],j));if(cands.length){const w=cands[0][0].length;let best=null;
  for(const [o,c,shape] of cands.filter(x=>x[0].length===w)){let k=j+o.length,q=/^\s*"/.test(s.slice(k));let e;if(q){const a=s.indexOf('"',k),b=s.indexOf('"',a+1);if(b<0)fail('DIAGRAM_SYNTAX','따옴표가 닫히지 않았습니다.',ln);e=s.indexOf(c,b+1);if(e>=0&&s.slice(b+1,e).trim())e=-1}else e=s.indexOf(c,k);if(e>=0&&(!best||e<best.e))best={e,c,shape,text:s.slice(k,e)}}
  if(!best)fail('DIAGRAM_SYNTAX','도형 괄호가 닫히지 않았습니다.',ln);n.label=unq(best.text);n.shape=best.shape;j=best.e+best.c.length}
 const cl=/^:::[\w-]+/.exec(s.slice(j));if(cl)j+=cl[0].length;return {n,i:j}}
/* one link: returns {style,from,to,label,i} */
function readLink(s,i,ln){const r=s.slice(i);let m;
 if((m=/^(<|o(?=--|==)|x(?=--|==))?(--+|==+|-\.+-?)(>|(?<=[-=])[ox](?=\s|\||[\p{L}\p{N}_](?!.*(?:--|==))))?/u.exec(r))){let [all,l,body,e]=m;const style=body[0]==='='?'thick':body.includes('.')?'dotted':'solid';let j=all.length,text='';
  const whole=e||(style==='solid'?body.length>=3:style==='thick'?body.length>=3:/-$/.test(body)&&body.length>=3);
  if(!whole){/* "-- text -->"  "-. text .->"  "== text ==>" */
   const close=style==='dotted'?/\.+-(>|[ox](?=\s|$))?/:style==='thick'?/==+(>|[ox](?=\s|$))?/:/--+(>|[ox](?=\s|$))?/;const c=close.exec(r.slice(j));if(!c)fail('DIAGRAM_SYNTAX','연결선이 닫히지 않았습니다.',ln);text=r.slice(j,j+c.index);e=c[1];j+=c.index+c[0].length}
  const p=/^\s*\|([^|]*)\|/.exec(r.slice(j));if(p){text=p[1];j+=p[0].length}
  return {style,start:l?(l==='<'?'arrow':'dot'):'',end:e?(e==='>'?'arrow':'dot'):'',label:unq(text),i:i+j}}
 if((m=/^~~~+/.exec(r)))return {style:'hidden',start:'',end:'',label:'',i:i+m[0].length};return null}
function splitStatements(line){const out=[];let cur='',q=false;for(const c of line){if(c==='"')q=!q;if(c===';'&&!q){out.push(cur);cur=''}else cur+=c}out.push(cur);return out}
function parseMermaid(src){const all=src.replace(/\r\n?/g,'\n').split('\n');let i=0,title='';
 while(i<all.length&&!all[i].trim())i++;
 if(/^---\s*$/.test(all[i]||'')){let j=i+1;while(j<all.length&&!/^---\s*$/.test(all[j])){const t=/^\s*title\s*:\s*(.+)$/.exec(all[j]);if(t)title=unq(t[1]);j++}i=j+1}
 while(i<all.length&&(!all[i].trim()||/^\s*%%/.test(all[i])))i++;
 const head=(all[i]||'').trim(),h=/^(?:flowchart(?:-elk)?|graph)(?:\s+(TB|TD|BT|LR|RL))?\s*;?\s*(.*)$/i.exec(head);
 if(!h){if(/^mindmap\b/i.test(head))return parseMindmap(all,i+1,title);const w=(/^[A-Za-z][\w-]*/.exec(head)||[''])[0];fail('DIAGRAM_UNSUPPORTED',w?'지원하지 않는 Mermaid 다이어그램 종류입니다: '+w:'Mermaid 다이어그램 종류가 없습니다.',i+1)}
 const g={kind:'flow',dir:(h[1]||'TB').toUpperCase().replace('TD','TB'),nodes:[],edges:[],groups:[],title,ignored:[]},by=new Map(),stack=[];
 const put=(n)=>{let x=by.get(n.id);if(!x){x={id:n.id,label:n.id,shape:'rect',group:null};by.set(n.id,x);g.nodes.push(x)}if(n.label!==undefined){x.label=n.label||n.id;x.shape=n.shape}if(stack.length&&!x.group)x.group=stack[stack.length-1].id;return x};
 const body=[[h[2],i+1]];for(let k=i+1;k<all.length;k++)body.push([all[k],k+1]);
 for(const [raw,ln] of body)for(const st of splitStatements(raw.replace(/%%.*$/,''))){let s=st.trim();if(!s)continue;let m;
  if(/^(classDef|class|style|linkStyle|click)\b/.test(s)){g.ignored.push(s.split(/\s/)[0]);continue}
  if((m=/^accTitle\s*:\s*(.+)$/.exec(s))){g.title=g.title||unq(m[1]);continue}if(/^accDescr\b/.test(s)){if(/\{\s*$/.test(s))fail('DIAGRAM_SYNTAX','여러 줄 accDescr는 지원하지 않습니다.',ln);continue}
  if((m=/^subgraph\b\s*(.*)$/.exec(s))){const a=/^([\p{L}\p{N}_-]+)\s*\[(.*)\]$/u.exec(m[1].trim());const id=a?a[1]:'sg'+(g.groups.length+1)+':'+m[1].trim();const gr={id,label:a?unq(a[2]):unq(m[1]),parent:stack.length?stack[stack.length-1].id:null};g.groups.push(gr);stack.push(gr);continue}
  if(/^end$/i.test(s)){if(!stack.length)fail('DIAGRAM_SYNTAX','짝이 없는 end입니다.',ln);stack.pop();continue}
  if((m=/^direction\s+(TB|TD|BT|LR|RL)$/i.exec(s))){if(stack.length)g.ignored.push('direction');else g.dir=m[1].toUpperCase().replace('TD','TB');continue}
  const list=k=>{const ns=[];for(;;){while(/\s/.test(s[k]||''))k++;const r=readNode(s,k,ln);if(!r)fail('DIAGRAM_SYNTAX','해석할 수 없는 구문입니다: '+s.slice(k,k+40),ln);if(g.groups.some(x=>x.id===r.n.id&&!by.has(x.id)))fail('DIAGRAM_UNSUPPORTED','묶음(subgraph)에 직접 이은 선은 지원하지 않습니다: '+r.n.id,ln);ns.push(put(r.n));k=r.i;while(/\s/.test(s[k]||''))k++;if(s[k]==='&'){k++;continue}return {ns,k}}};
  let {ns,k}=list(0);while(k<s.length){const L=readLink(s,k,ln);if(!L)fail('DIAGRAM_SYNTAX','해석할 수 없는 연결입니다: '+s.slice(k,k+40),ln);const nx=list(L.i);for(const a of ns)for(const b of nx.ns)g.edges.push({from:a.id,to:b.id,label:L.label,style:L.style,start:L.start,end:L.end});ns=nx.ns;k=nx.k}}
 {const x=g.groups.find(q=>by.has(q.id));if(x)fail('DIAGRAM_UNSUPPORTED','묶음(subgraph)에 직접 이은 선은 지원하지 않습니다: '+x.id)}
 if(stack.length)fail('DIAGRAM_SYNTAX','subgraph가 end로 닫히지 않았습니다.',all.length);return check(g)}
function parseMindmap(all,i,title){const items=[];for(;i<all.length;i++){const raw=all[i].replace(/%%.*$/,'');if(!raw.trim())continue;if(/^\s*:::|^\s*::icon/.test(raw))continue;const s=raw.trim();const sh=/^(?:[\w-]*)(\(\(|\{\{|\(|\[|\)\)|\))([\s\S]*?)(\)\)|\}\}|\)|\]|\(\(|\()$/.exec(s);items.push({d:/^\s*/.exec(raw)[0].replace(/\t/g,'  ').length,t:sh?unq(sh[2]):unq(s),ln:i+1})}return tree(items,title)}
function parseOrg(src){const items=[];let title='';src.replace(/\r\n?/g,'\n').split('\n').forEach((raw,i)=>{if(!raw.trim()||/^\s*%%/.test(raw))return;const t=/^\s*(?:title|제목)\s*[:：]\s*(.+)$/i.exec(raw);if(t&&!items.length){title=label(t[1]);return}const m=/^(\s*)(?:[-*+]\s+)?(.+)$/.exec(raw);items.push({d:m[1].replace(/\t/g,'  ').length,t:label(m[2].replace(/\s+\|\s+/g,'\n')),ln:i+1})});return tree(items,title)}
function tree(items,title){if(!items.length)fail('DIAGRAM_EMPTY','다이어그램 내용이 없습니다.');const g={kind:'tree',dir:'TB',nodes:[],edges:[],groups:[],title,ignored:[]},st=[];for(const it of items){while(st.length&&st[st.length-1].d>=it.d)st.pop();const n={id:'n'+g.nodes.length,label:it.t,shape:'rect',group:null};g.nodes.push(n);if(st.length)g.edges.push({from:st[st.length-1].id,to:n.id,label:'',style:'solid',start:'',end:''});st.push({d:it.d,id:n.id})}return check(g)}
/* concept relations:  A -> B : 관계   A <-> B : 관계   A -- B : 관계   (one per line) */
function parseConcept(src){const g={kind:'concept',dir:'TB',nodes:[],edges:[],groups:[],title:'',ignored:[]},by=new Map();const put=t=>{t=t.trim();const wm=/^(?:"([^"]*)"|\[([^\]]*)\]|\(([^()]*)\))$/.exec(t);t=label(wm?wm[1]??wm[2]??wm[3]:t);if(!by.has(t)){const n={id:'c'+g.nodes.length,label:t,shape:'round',group:null};by.set(t,n);g.nodes.push(n)}return by.get(t).id};
 src.replace(/\r\n?/g,'\n').split('\n').forEach((raw,i)=>{const s=raw.trim().replace(/^[-*+]\s+/,'');if(!s||/^(%%|\/\/)/.test(s))return;const t=/^(?:title|제목)\s*[:：]\s*(.+)$/i.exec(s);if(t){g.title=label(t[1]);return}
  const m=/^(.+?)\s*(<->|<-->|↔|-->|->|→|--|—)\s*(.+?)(?:\s*[:：]\s+(.+)|\s*[:：]\s*)?$/.exec(s);if(!m){if(/^[^<>→↔]+$/.test(s)){put(s);return}fail('DIAGRAM_SYNTAX','「가 -> 나 : 관계」 형식이 아닙니다: '+s.slice(0,40),i+1)}
  const both=/^(<->|<-->|↔)$/.test(m[2]),none=/^(--|—)$/.test(m[2]);g.edges.push({from:put(m[1]),to:put(m[3]),label:label(m[4]||''),style:'solid',start:both?'arrow':'',end:none?'':'arrow'})});return check(g)}
function check(g){if(!g.nodes.length)fail('DIAGRAM_EMPTY','다이어그램 내용이 없습니다.');if(g.nodes.length>LIMITS.nodes||g.edges.length>LIMITS.edges)fail('DIAGRAM_TOO_LARGE','다이어그램이 너무 큽니다 (항목 '+LIMITS.nodes+'개, 연결 '+LIMITS.edges+'개까지).');return g}
function parse(kind,src){src=String(src||'');if(src.length>LIMITS.source)fail('DIAGRAM_TOO_LARGE','다이어그램 원문이 너무 깁니다.');if(kind==='mermaid')return parseMermaid(src);if(kind==='org')return parseOrg(src);if(kind==='concept')return parseConcept(src);return fail('DIAGRAM_UNSUPPORTED','지원하지 않는 다이어그램 형식입니다.')}
/* a bare "flowchart TD" / "graph LR" paragraph (pasted without its code fence) */
const isBareMermaid=line=>/^\s*(?:flowchart|graph)\s+(?:TB|TD|BT|LR|RL)\s*;?\s*$/i.test(line);
/* ---------- text ---------- */
let FS=9,LH=13,SUB=8,LL=11;const PADX=9,PADY=5;/* pt; set per layout by setType(), everything here is synchronous */
const setType=t=>{FS=t.fs;SUB=t.sub;LH=+(FS*1.444).toFixed(2);LL=+(SUB*1.375).toFixed(2);return t};
const estimate=(s,fs)=>{let w=0;for(const c of s){if(/[\u0300-\u036F\u0591-\u05C7]/.test(c))continue;w+=/[\u1100-\u11FF\u2E80-\uD7A3\uF900-\uFAFF\uFF00-\uFF60]/.test(c)?.92:/[ .,:;·'|!il()\[\]]/.test(c)?.3:/[A-ZMW@%]/.test(c)?.68:.54}return w*fs};
function wrap(text,max,fs,measure){const out=[];for(const part of text.split('\n')){let cur='';for(const w of part.split(/(?<=\s)/)){if(measure((cur+w).trimEnd(),fs)<=max||!cur){cur+=w}else{out.push(cur.trimEnd());cur=w}
   while(measure(cur.trimEnd(),fs)>max&&[...cur].length>1){let k=[...cur].length-1;const cs=[...cur];while(k>1&&measure(cs.slice(0,k).join(''),fs)>max)k--;/* no combining mark at a line start */while(k>1&&/[\u0300-\u036F\u0591-\u05C7]/.test(cs[k]))k--;out.push(cs.slice(0,k).join(''));cur=cs.slice(k).join('')}}
  if(cur.trim())out.push(cur.trimEnd())}return out}
function box(n,max,measure){const parts=n.label.split('\n');const lead=wrap(parts[0],max,FS,measure),sub=parts.length>1?wrap(parts.slice(1).join('\n'),max,SUB,measure):[];n.lines=[...lead.map(t=>({t,fs:FS,main:true})),...sub.map(t=>({t,fs:SUB,main:false}))];
 const tw=Math.max(...n.lines.map(l=>measure(l.t,l.fs))),th=n.lines.length*LH;let w=tw+PADX*2,h=th+PADY*2;if(n.shape==='diamond'){w=tw*1.35+PADX*3;h=th*1.7+PADY*3}else if(n.shape==='circle'){w=h=Math.max(Math.hypot(tw,th)+PADX,h)}else if(n.shape==='hexagon'||n.shape==='para'){w+=14}else if(n.shape==='stadium')w+=6;else if(n.shape==='cylinder')h+=10;else if(n.shape==='subroutine')w+=8;n.w=Math.max(w,44);n.h=n.shape==='circle'?n.w:h}
/* ---------- layered layout (flowcharts) ---------- */
/* least-squares positions for an ordered row with minimum separations (pool adjacent violators) */
function place(row,want,sep){const off=[0];for(let i=1;i<row.length;i++)off[i]=off[i-1]+sep(row[i-1],row[i]);const st=[];row.forEach((n,i)=>{let b={s:(want[i].x-off[i])*want[i].w,w:want[i].w,n:1};while(st.length&&st[st.length-1].s/st[st.length-1].w>=b.s/b.w){const a=st.pop();b={s:a.s+b.s,w:a.w+b.w,n:a.n+b.n}}st.push(b)});let k=0;for(const b of st)for(let j=0;j<b.n;j++,k++)row[k].x=b.s/b.w+off[k]}
function layered(g,measure,o){const H=g.dir==='LR'||g.dir==='RL',max=o.maxText;const N=g.nodes.map(n=>({...n})),by=new Map(N.map(n=>[n.id,n]));for(const n of N)box(n,max,measure);
 const wOf=n=>H?n.h:n.w,hOf=n=>H?n.w:n.h;for(const n of N){n.a=wOf(n);n.b=hOf(n)}
 const E=g.edges.map((e,i)=>({...e,i})),loops=E.filter(e=>e.from===e.to),R=E.filter(e=>e.from!==e.to);
 /* cycles: edges that close a cycle are reversed for ranking only */
 const out=new Map(N.map(n=>[n.id,[]]));for(const e of R)out.get(e.from).push(e);const mark={};const visit=id=>{mark[id]=1;for(const e of out.get(id)){if(mark[e.to]===1)e.rev=true;else if(!mark[e.to])visit(e.to)}mark[id]=2};const hasIn=new Set(R.map(e=>e.to));for(const n of N)if(!hasIn.has(n.id)&&!mark[n.id])visit(n.id);for(const n of N)if(!mark[n.id])visit(n.id);
 for(const e of R){e.s=e.rev?e.to:e.from;e.t=e.rev?e.from:e.to}
 const inc=new Map(N.map(n=>[n.id,[]])),dn=new Map(N.map(n=>[n.id,[]]));for(const e of R){inc.get(e.t).push(e);dn.get(e.s).push(e)}
 const rank=n=>{if(n.r!==undefined)return n.r;n.r=0;n.r=inc.get(n.id).reduce((m,e)=>Math.max(m,rank(by.get(e.s))+1),0);return n.r};N.forEach(rank);
 /* a source with a single later target sits right above it instead of at the top */
 for(const n of N)if(!inc.get(n.id).length&&dn.get(n.id).length){const m=Math.min(...dn.get(n.id).map(e=>by.get(e.t).r));if(m-1>n.r)n.r=m-1}
 const rows=[];const add=n=>{(rows[n.r]=rows[n.r]||[]).push(n)};N.forEach(add);const segs=[];
 for(const e of R){const s=by.get(e.s),t=by.get(e.t);let p=s;e.path=[s];for(let r=s.r+1;r<t.r;r++){const d={id:'~'+e.i+'.'+r,dummy:true,r,a:2,b:0,group:s.group&&s.group===t.group?s.group:null};add(d);segs.push({p,q:d,e});e.path.push(d);p=d}segs.push({p,q:t,e});e.path.push(t)}
 const up=new Map(),down=new Map();const all=rows.flat();for(const n of all){up.set(n,[]);down.set(n,[])}for(const s of segs){down.get(s.p).push(s.q);up.get(s.q).push(s.p)}
 /* crossing reduction: median sweeps, groups kept contiguous */
 const idx=()=>rows.forEach(r=>r.forEach((n,i)=>n.o=i));idx();const med=(ns)=>ns.length?ns.reduce((a,n)=>a+n.o,0)/ns.length:null;
 const cross=()=>{let c=0;for(let r=1;r<rows.length;r++){const s=segs.filter(x=>x.q.r===r);for(let i=0;i<s.length;i++)for(let j=i+1;j<s.length;j++)if((s[i].p.o-s[j].p.o)*(s[i].q.o-s[j].q.o)<0)c++}return c};
 let best=rows.map(r=>[...r]),bc=cross();for(let it=0;it<12&&bc>0;it++){const dnw=it%2===0;const seq=dnw?rows.map((_,i)=>i).slice(1):rows.map((_,i)=>i).slice(0,-1).reverse();for(const r of seq){const nb=dnw?up:down;const v=new Map(rows[r].map(n=>[n,med(nb.get(n))??n.o]));const gm={};for(const n of rows[r])if(n.group)(gm[n.group]=gm[n.group]||[]).push(v.get(n));const gk=n=>n.group?gm[n.group].reduce((a,x)=>a+x,0)/gm[n.group].length:v.get(n);rows[r].sort((a,b)=>gk(a)-gk(b)||String(a.group||'').localeCompare(String(b.group||''))||v.get(a)-v.get(b)||a.o-b.o);rows[r].forEach((n,i)=>n.o=i)}const c=cross();if(c<bc){bc=c;best=rows.map(r=>[...r])}}
 best.forEach((r,i)=>{rows[i]=r});idx();
 /* positions across the flow */
 const GAP=H?12:14,sep=(a,b)=>a.a/2+b.a/2+(a.dummy||b.dummy?10:GAP)+(a.group!==b.group?14:0);
 for(const r of rows){let x=0;r.forEach((n,i)=>{x+=i?sep(r[i-1],n):0;n.x=x})}
 for(let it=0;it<24;it++){const d=it%2===0;const seq=d?rows.slice(1):rows.slice(0,-1).reverse();for(const r of seq){const nb=d?up:down;place(r,r.map(n=>{const a=nb.get(n);return a.length?{x:a.reduce((s,m)=>s+m.x,0)/a.length,w:n.dummy?3:1}:{x:n.x,w:.2}}),sep)}}
 /* edge tracks between rows: fan-out shares one bus per source, fan-in one bus per target */
 const od={},id={};for(const s of segs){if(s.e.rev)continue;od[s.p.id]=(od[s.p.id]||0)+1;id[s.q.id]=(id[s.q.id]||0)+1}
 const portX=(s,n)=>n.x+(s.e.rev&&!n.dummy?Math.min(11,n.a/4):0);/* a returning edge leaves and enters beside the forward ones */
 const gaps=rows.slice(1).map((_,k)=>{const S=segs.filter(s=>s.q.r===k+1),bus=new Map();for(const s of S){const key=s.e.rev?'r'+s.e.i:od[s.p.id]>1||(id[s.q.id]||0)<2?'s'+s.p.id:'t'+s.q.id;s.bus=key;if(!bus.has(key))bus.set(key,{lo:1e9,hi:-1e9});const b=bus.get(key);b.lo=Math.min(b.lo,portX(s,s.p),portX(s,s.q));b.hi=Math.max(b.hi,portX(s,s.p),portX(s,s.q))}
  const tracks=[];for(const b of [...bus.values()].sort((a,c)=>a.lo-c.lo)){if(b.hi-b.lo<1){b.t=0;continue}let t=0;while(tracks[t]&&tracks[t].some(x=>x.lo<b.hi+6&&b.lo<x.hi+6))t++;(tracks[t]=tracks[t]||[]).push(b);b.t=t}
  const n=Math.max(1,tracks.length);let ls=0,lt=0;for(const s of S){if(s.e.label&&s===segs.find(x=>x.e===s.e)){s.lines=wrap(s.e.label,(H?70:90)*SUB/8,SUB,measure);s.lw=Math.max(...s.lines.map(x=>measure(x,SUB)))+6;s.lh=s.lines.length*LL;const need=(H?s.lw:s.lh)+6;s.side=s.bus[0]!=='t'?'t':'s';if(s.side==='t')lt=Math.max(lt,need);else ls=Math.max(ls,need)}}
  const gs=r=>new Set(rows[r].map(n=>n.group).filter(Boolean)),A=gs(k),B=gs(k+1);if(g.groups.length&&([...B].some(x=>!A.has(x))||[...A].some(x=>!B.has(x)))){ls+=11;lt+=10+SUB}/* room for the frames of the groups */
  return {S,bus,n,ls,lt,h:7+ls+(n-1)*6+12+lt}});
 let y=0;rows.forEach((r,k)=>{const rh=Math.max(...r.map(n=>n.b));for(const n of r){n.y=y+rh/2;if(n.dummy)n.b=rh}y+=rh;if(gaps[k]){gaps[k].y=y;y+=gaps[k].h}});
 const lines=[],labels=[];for(const e of R)e.pts=[];
 gaps.forEach((G)=>{for(const s of G.S){const b=G.bus.get(s.bus),ty=G.y+7+G.ls+b.t*6;let x1=portX(s,s.p),x2=portX(s,s.q);/* a few points of offset are straightened inside the box instead of drawing a small step */if(Math.abs(x1-x2)<6){const canP=!s.p.dummy&&s.p.a>30&&s.p.shape!=='diamond'&&s.p.shape!=='circle',canQ=!s.q.dummy&&s.q.a>30&&s.q.shape!=='diamond'&&s.q.shape!=='circle';if(s.e.rev?false:s.bus[0]==='s'?canQ:!canP&&canQ)x2=x1;else if(canP)x1=x2}
   const dip=(n,x)=>{const d=Math.abs(x-n.x),h=n.b/2;return n.dummy?0:n.shape==='diamond'?d/(n.a/2)*h:n.shape==='circle'?h-Math.sqrt(Math.max(0,h*h-d*d)):0};const y1=s.p.y+s.p.b/2-dip(s.p,x1),y2=s.q.y-s.q.b/2+dip(s.q,x2);s.e.pts.push([x1,y1],...(Math.abs(x1-x2)<.5?[]:[[x1,ty],[x2,ty]]),[x2,y2]);
   if(s.lines){const src=s.side==='s';const cy=src?(y1+ty)/2:(ty+y2-5)/2;labels.push({x:src?x1:x2,y:cy,w:s.lw,h:s.lh,lines:s.lines,e:s.e})}}});
 for(const e of R){if(e.style==='hidden')continue;let p=e.pts;if(e.rev)p=[...p].reverse();lines.push({pts:p,style:e.style,start:e.start,end:e.end,e})}
 for(const e of loops){const n=by.get(e.from),x=n.x+n.a/2,yy=n.y;lines.push({pts:[[x,yy-5],[x+14,yy-5],[x+14,yy+5],[x,yy+5]],style:e.style,start:e.start,end:e.end,e});n.loop=true;if(e.label){const ls=wrap(e.label,70*SUB/8,SUB,measure),lw=Math.max(...ls.map(q=>measure(q,SUB)))+4;labels.push({x:x+18+(H?ls.length*LL/2:lw/2),y:yy,w:lw,h:ls.length*LL,lines:ls,e})}}
 const flip=g.dir==='BT'||g.dir==='RL',tr=([a,b])=>{if(flip)b=y-b;return H?[b,a]:[a,b]};
 for(const n of N){const [a,b]=tr([n.x,n.y]);n.x=a;n.y=b}for(const l of lines)l.pts=l.pts.map(tr);for(const l of labels){const [a,b]=tr([l.x,l.y]);l.x=a;l.y=b}
 return {nodes:N,lines,labels,groups:g.groups,notes:[]}}
/* ---------- tree layout (organisation charts, mind maps) ---------- */
function treeLayout(g,measure,o){const N=g.nodes.map(n=>({...n,kids:[]})),by=new Map(N.map(n=>[n.id,n]));for(const n of N)box(n,o.maxText,measure);const child=new Set();const EK=new Map();for(const e of g.edges){by.get(e.from).kids.push(by.get(e.to));child.add(e.to);EK.set(e.to,e)}const roots=N.filter(n=>!child.has(n.id)),lines=[];
 const depth=[],walk=(n,d)=>{n.d=d;depth[d]=Math.max(depth[d]||0,n.h);n.kids.forEach(k=>walk(k,d+1))};roots.forEach(r=>walk(r,0));
 /* returns the width of the subtree; positions are relative to its left edge */
 const GX=12,GY=26,hang=n=>o.hang&&n.kids.length>1&&n.kids.every(k=>!k.kids.length);
 const size=n=>{if(!n.kids.length)return n.sw=n.w;if(hang(n)){return n.sw=Math.max(n.w,14+Math.max(...n.kids.map(k=>k.w)))}const s=n.kids.reduce((a,k)=>a+size(k),0)+GX*(n.kids.length-1);return n.sw=Math.max(n.w,s)};
 const put=(n,x,y)=>{if(!n.kids.length){n.x=x+n.sw/2;n.y=y+n.h/2;return}
  if(hang(n)){n.x=x+n.w/2;n.y=y+n.h/2;const sx=x+6;let yy=y+n.h+9;for(const k of n.kids){k.x=x+14+k.w/2;k.y=yy+k.h/2;lines.push({pts:[[sx,n.y+n.h/2],[sx,k.y],[k.x-k.w/2,k.y]],style:'solid',e:EK.get(k.id)});yy+=k.h+7}return}
  const tot=n.kids.reduce((a,k)=>a+k.sw,0)+GX*(n.kids.length-1);let cx=x+(n.sw-tot)/2;const ny=y+n.h+GY;for(const k of n.kids){put(k,cx,ny);cx+=k.sw+GX}n.x=(n.kids[0].x+n.kids[n.kids.length-1].x)/2;n.x=Math.min(Math.max(n.x,x+n.w/2),x+n.sw-n.w/2);n.y=y+n.h/2;const my=y+n.h+GY/2;for(const k of n.kids)lines.push({pts:Math.abs(k.x-n.x)<.5?[[n.x,y+n.h],[k.x,k.y-k.h/2]]:[[n.x,y+n.h],[n.x,my],[k.x,my],[k.x,k.y-k.h/2]],style:'solid',e:EK.get(k.id)})};
 let x=0;for(const r of roots){size(r);put(r,x,0);r.shape='rect';r.root=true;x+=r.sw+GX*2}return {nodes:N,lines,labels:[],groups:[],notes:[]}}
/* ---------- concept relations: the most connected idea in the centre, the others around it ---------- */
const hit=(n,dx,dy)=>{const k=Math.min(dx?n.w/2/Math.abs(dx):1e9,dy?n.h/2/Math.abs(dy):1e9);return [n.x+dx*k,n.y+dy*k]};
function conceptLayout(g,measure,o){const N=g.nodes.map(n=>({...n})),by=new Map(N.map(n=>[n.id,n]));for(const n of N)box(n,o.maxText,measure);const deg={};for(const e of g.edges){deg[e.from]=(deg[e.from]||0)+1;deg[e.to]=(deg[e.to]||0)+1}
 const c=[...N].sort((a,b)=>(deg[b.id]||0)-(deg[a.id]||0))[0],ring=N.filter(n=>n!==c);c.root=true;c.x=0;c.y=0;
 /* neighbours on the ring follow their own links, so ring edges stay short */
 const order=[],left=new Set(ring);while(left.size){let n=order.length?[...left].find(m=>g.edges.some(e=>e.from===order[order.length-1].id&&e.to===m.id||e.to===order[order.length-1].id&&e.from===m.id)):null;n=n||[...left][0];left.delete(n);order.push(n)}
 const LB=g.edges.map(e=>e.label?wrap(e.label,80*SUB/8,SUB,measure):null),mw=Math.max(0,...LB.filter(Boolean).flat().map(t=>measure(t,SUB)+6));
 const k=order.length,mb=Math.max(60,...order.map(n=>n.w));let rx=c.w/2+mb/2+Math.max(34,mw+22),ry=Math.max(c.h/2+34+Math.max(0,...order.map(n=>n.h))/2+22,74);
 const over=()=>N.some((a,i)=>N.some((b,j)=>j>i&&Math.abs(a.x-b.x)<(a.w+b.w)/2+10&&Math.abs(a.y-b.y)<(a.h+b.h)/2+12));
 for(let t=0;t<60;t++){order.forEach((n,i)=>{const a=(k===2?Math.PI:-Math.PI/2)+i*2*Math.PI/k;n.x=rx*Math.cos(a);n.y=ry*Math.sin(a)});if(!over())break;ry*=1.08;if(t%2)rx*=1.04}
 const lines=[],labels=[];const pair={};g.edges.forEach((e,i)=>{const a=by.get(e.from),b=by.get(e.to);if(a===b)fail('DIAGRAM_UNSUPPORTED','자기 자신과의 관계는 지원하지 않습니다: '+a.label);const key=[e.from,e.to].sort().join('|'),n=pair[key]=(pair[key]||0)+1;let dx=b.x-a.x,dy=b.y-a.y;const L=Math.hypot(dx,dy)||1,sh=(n-1)*9*(n%2?1:-1),ox=-dy/L*sh,oy=dx/L*sh;const p=hit(a,dx,dy),q=hit(b,-dx,-dy);const pts=[[p[0]+ox,p[1]+oy],[q[0]+ox,q[1]+oy]];lines.push({pts,style:e.style,start:e.start,end:e.end,straight:true,e});if(LB[i])labels.push({x:(pts[0][0]+pts[1][0])/2,y:(pts[0][1]+pts[1][1])/2,w:Math.max(...LB[i].map(t=>measure(t,SUB)))+6,h:LB[i].length*LL,lines:LB[i],e})});
 /* labels that would sit on each other or on a box slide along their line */
 labels.forEach((l,i)=>{const e=lines.filter((_,j)=>LB[j])[i];const bad=()=>labels.some((m,j)=>j<i&&Math.abs(m.x-l.x)<(m.w+l.w)/2&&Math.abs(m.y-l.y)<(m.h+l.h)/2)||N.some(n=>Math.abs(n.x-l.x)<(n.w+l.w)/2&&Math.abs(n.y-l.y)<(n.h+l.h)/2);for(const t of [.5,.42,.58,.35,.65,.28,.72]){l.x=e.pts[0][0]+(e.pts[1][0]-e.pts[0][0])*t;l.y=e.pts[0][1]+(e.pts[1][1]-e.pts[0][1])*t;if(!bad())break}});
 return {nodes:N,lines,labels,groups:[],notes:[]}}
/* ---------- fit to the page ---------- */
function finish(L){const P=[];const inc=(x0,y0,x1,y1)=>P.push([x0,y0],[x1,y1]);for(const n of L.nodes)inc(n.x-n.w/2,n.y-n.h/2,n.x+n.w/2,n.y+n.h/2);
 L.boxes=[];const depth=g=>{let d=0,p=g;while(p.parent&&(p=L.groups.find(x=>x.id===p.parent)))d++;return d};const under=(id,g)=>{while(id){if(id===g)return true;const x=L.groups.find(z=>z.id===id);id=x&&x.parent}return false};const maxD=Math.max(0,...L.groups.map(depth));
 for(const g of L.groups){const m=L.nodes.filter(n=>under(n.group,g.id));if(!m.length)continue;const pad=7+(maxD-depth(g))*6;const b={label:g.label,x0:Math.min(...m.map(n=>n.x-n.w/2))-pad,x1:Math.max(...m.map(n=>n.x+n.w/2))+pad,y0:Math.min(...m.map(n=>n.y-n.h/2))-pad-(g.label?SUB+5:0),y1:Math.max(...m.map(n=>n.y+n.h/2))+pad};
  if(L.nodes.some(n=>!under(n.group,g.id)&&n.x+n.w/2>b.x0&&n.x-n.w/2<b.x1&&n.y+n.h/2>b.y0&&n.y-n.h/2<b.y1))L.notes.push('DIAGRAM_GROUP_OVERLAP');L.boxes.push(b);inc(b.x0,b.y0,b.x1,b.y1)}
 for(const l of L.lines)for(const [x,y] of l.pts)inc(x,y,x,y);for(const l of L.labels)inc(l.x-l.w/2,l.y-l.h/2,l.x+l.w/2,l.y+l.h/2);
 L.x0=Math.min(...P.map(p=>p[0]))-2;L.y0=Math.min(...P.map(p=>p[1]))-2;L.w=Math.max(...P.map(p=>p[0]))+2-L.x0;L.h=Math.max(...P.map(p=>p[1]))+2-L.y0;return L}
const drawOnce=(g,measure,o)=>finish(g.kind==='tree'?treeLayout(g,measure,o):g.kind==='concept'?conceptLayout(g,measure,o):layered(g,measure,o));
const stepsOf=g=>g.kind==='tree'?[{maxText:120},{maxText:84},{maxText:110,hang:true},{maxText:72,hang:true}]:[{maxText:150},{maxText:110},{maxText:80},{maxText:60}];
/* one drawing in the author's own direction; narrower labels are tried before the type is reduced (scale < 1) */
function layout(g,{measure=estimate,maxW=450,maxH=650,type={fs:9,sub:8}}={}){setType(type);let best=null;for(const o of stepsOf(g)){const L=drawOnce(g,measure,o);L.type=type;L.scale=Math.min(1,maxW/L.w,maxH/L.h);if(!best||L.scale>best.scale*1.06||L.scale>=1&&best.scale<1)best=L;if(L.scale>=1)break}return best}
/* PA-COMPLEX-CONTENT-TYPESETTING-FINAL-QA-01 STEP 01: readable type first.
   compose() never goes below the minimum size to save space. Order: whole drawing on the page (preferred size, then smaller
   sizes down to the minimum) → the whole drawing turned on its own page → parts cut along the structure. Only when none of
   these is possible is the drawing scaled below the minimum, and that result is marked mode:'small' for the warning.
   maxW/maxH and rotW/rotH in pt. fit: auto | page | rotate | split. */
/* main text stays at 9pt or more (recommended 9–11), secondary text at the minimum or more */
const typeSteps=(size,min)=>{const lo=Math.max(min,9),out=[];for(let f=Math.max(size,lo);;f-=.5){const fs=Math.max(f,lo);out.push({fs,sub:Math.max(min,fs-1)});if(fs<=lo)break}return out};
function attempt(g,measure,W,H,types){const st=stepsOf(g);for(const t of types){setType(t);for(const o of (t===types[types.length-1]?st:st.slice(0,3))){const L=drawOnce(g,measure,o);L.type=t;L.scale=1;if(L.w<=W+.01&&L.h<=H+.01)return L}}return null}
function compose(g,{measure=estimate,maxW=450,maxH=650,rotW=0,rotH=0,size=10,min=8,fit='auto'}={}){const types=typeSteps(size,min);let L;
 if(fit!=='rotate'&&fit!=='split'&&(L=attempt(g,measure,maxW,maxH,types)))return done(g,'page',[L]);
 if((fit==='auto'||fit==='rotate')&&rotW>0&&(L=attempt(g,measure,rotW,rotH,types))){L.rotate=true;return done(g,'rotate',[L])}
 if(fit==='rotate'&&(L=attempt(g,measure,maxW,maxH,types)))return done(g,'page',[L]);
 if(fit==='auto'||fit==='split'){const P=split(g,measure,maxW,maxH,types);if(P)return done(g,P.length>1?'split':'page',P)}
 const t=types[types.length-1],a=layout(g,{measure,maxW,maxH,type:t}),b=rotW>0&&fit!=='page'?layout(g,{measure,maxW:rotW,maxH:rotH,type:t}):null;if(b&&b.scale>a.scale*1.05){b.rotate=true;return done(g,'small',[b])}return done(g,'small',[a])}
/* structural parts. Every node is drawn once and every link once: a link to a node of an earlier part is drawn in the later
   part, where that node is repeated as a dashed reference box. Cuts prefer whole levels (flow) or whole branches (tree). */
function split(g,measure,W,H,types){const seq=[],T=types;
 if(g.kind==='tree'){const kids=new Map(g.nodes.map(n=>[n.id,[]])),ch=new Set();for(const e of g.edges){kids.get(e.from).push(e.to);ch.add(e.to)}let br=0;const walk=(id,d)=>{if(d<=1)br++;seq.push({id,key:br});for(const k of kids.get(id))walk(k,d+1)};for(const n of g.nodes)if(!ch.has(n.id))walk(n.id,0)}
 else if(g.kind==='concept'){setType(T[T.length-1]);const L=conceptLayout(g,measure,{maxText:110});const c=L.nodes.find(n=>n.root);[c,...L.nodes.filter(n=>n!==c).sort((a,b)=>Math.atan2(a.y,a.x)-Math.atan2(b.y,b.x))].forEach((n,i)=>seq.push({id:n.id,key:i}))}
 else{setType(T[T.length-1]);const L=layered(g,measure,{maxText:110});[...L.nodes].sort((a,b)=>a.r-b.r||a.o-b.o).forEach(n=>seq.push({id:n.id,key:n.r}))}
 const part={},by=new Map(g.nodes.map(n=>[n.id,n])),seenG=new Set();
 const sub=(ids,p,only)=>{const has=new Set(ids),ghost=new Set(),edges=[];if(only)for(const e of only){for(const x of [e.from,e.to])if(!has.has(x))ghost.add(x);edges.push(e)}else for(const e of g.edges){const a=has.has(e.from),b=has.has(e.to);if(a&&b){edges.push(e);continue}if(!a&&!b)continue;const o=a?e.to:e.from;if(part[o]===undefined)continue;ghost.add(o);edges.push(e)}
  const nodes=[...g.nodes.filter(n=>has.has(n.id)),...[...ghost].map(id=>({...by.get(id),group:null,ghost:part[id]+1,label:by.get(id).label.split('\n')[0]+'\n(그림 '+(part[id]+1)+'에서)'}))];
  return {...g,nodes:nodes.sort((x,y)=>g.nodes.findIndex(n=>n.id===x.id)-g.nodes.findIndex(n=>n.id===y.id)),edges,groups:g.groups.map(x=>seenG.has(x.id)&&x.label?{...x,label:x.label+' (계속)'}:x)}};
 const parts=[],subs=[];let i=0;while(i<seq.length){if(parts.length>=24)return null;let ids=[],okL=null,okG=null,okN=0,keyL=null,keyG=null,keyN=0;
  for(let j=i;j<seq.length;j++){ids.push(seq[j].id);const sg=sub(ids,parts.length),L=attempt(sg,measure,W,H,T);if(!L)break;okL=L;okG=sg;okN=ids.length;if(j+1===seq.length||seq[j+1].key!==seq[j].key){keyL=L;keyG=sg;keyN=okN}}
  if(!okL){/* one node with more links than fit side by side: its links are spread over several parts, the node is repeated as a reference */
   const id=seq[i].id,E=g.edges.filter(e=>(e.from===id&&(e.to===id||part[e.to]!==undefined))||(e.to===id&&part[e.from]!==undefined));if(E.length<2)return null;let k=0,first=true;
   while(k<E.length){if(parts.length>=24)return null;let bl=null,bg=null,n=0;for(let m=1;k+m<=E.length;m++){const sg=sub(first?[id]:[],parts.length,E.slice(k,k+m)),L=attempt(sg,measure,W,H,T);if(!L)break;bl=L;bg=sg;n=m}if(!bl)return null;if(first){part[id]=parts.length;first=false}parts.push(bl);subs.push(bg);k+=n}
   i++;continue}
  if(keyN&&(keyN>=okN*.4||keyN>=3)){okL=keyL;okG=keyG;okN=keyN}
  for(const q of seq.slice(i,i+okN)){part[q.id]=parts.length;let gr=by.get(q.id).group;while(gr){seenG.add(gr);const x=g.groups.find(z=>z.id===gr);gr=x&&x.parent}}parts.push(okL);subs.push(okG);i+=okN}
 /* one type size for all parts */const t=parts.map(L=>L.type).reduce((a,b)=>b.fs<a.fs?b:a);return parts.map((L,k)=>L.type.fs===t.fs?L:attempt(subs[k],measure,W,H,[t])||L)}
/* STEP 02 self-check: the drawing must hold exactly the nodes and links of the source, once each */
function audit(g,parts){const n={},e={},miss=[];for(const L of parts){for(const x of L.nodes)if(!x.ghost&&!x.dummy)n[x.id]=(n[x.id]||0)+1;for(const l of L.lines)if(l.e){const k=edgeKey(l.e);e[k]=(e[k]||0)+1;if(l.style!==l.e.style||(l.start||'')!==(l.e.start||'')||(l.end||'')!==(l.e.end||''))miss.push('선 모양 '+k)}}
 for(const x of g.nodes)if(n[x.id]!==1)miss.push('항목 '+x.id);const want={};for(const x of g.edges)if(x.style!=='hidden'){const k=edgeKey(x);want[k]=(want[k]||0)+1}for(const k of new Set([...Object.keys(want),...Object.keys(e)]))if(want[k]!==e[k])miss.push('연결 '+k);
 const lb=parts.reduce((a,L)=>a+L.labels.length,0),wl=g.edges.filter(x=>x.label&&x.style!=='hidden').length;if(lb!==wl)miss.push('연결 설명 '+lb+'/'+wl);return miss}
const edgeKey=e=>e.from+' > '+e.to+' ['+e.style+']';
function done(g,mode,parts){const miss=audit(g,parts);if(miss.length)fail('DIAGRAM_INCOMPLETE','그림이 원문과 다릅니다: '+miss.slice(0,4).join(', '));return {mode,parts,minPt:Math.min(...parts.map(L=>L.type.sub*L.scale)),mainPt:Math.min(...parts.map(L=>L.type.fs*L.scale))}}
/* a relation that has not been checked against its original source is marked in the source itself:  %% 의미 검증: HOLD 사유 */
function holdNote(src){const m=/(?:%%|<!--)\s*의미\s*검증\s*[:：]\s*HOLD\b[ \t]*[—–:(-]?[ \t]*([^\n]*)/i.exec(String(src||''));return m?m[1].replace(/\s*-->.*$/,'').replace(/\)\s*$/,'').trim():null}
/* ---------- drawing ---------- */
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),f=x=>String(+x.toFixed(2));
const HEB='\\u0591-\\u05F4\\uFB1D-\\uFB4F',GRK='\\u0370-\\u03FF\\u1F00-\\u1FFF';const RUN=new RegExp('['+HEB+']+(?:[ \\u05BE]+['+HEB+']+)*|['+GRK+']['+GRK+'\\u0300-\\u036F\\u2019]*(?: +['+GRK+']['+GRK+'\\u0300-\\u036F\\u2019]*)*','g'),isHeb=new RegExp('['+HEB+']');
/* original-language runs get their own font and language; characters keep their logical order */
function runs(s){let o='',p=0;for(const m of s.matchAll(RUN)){o+=esc(s.slice(p,m.index));const h=isHeb.test(m[0]);o+='<tspan class="ed-dg-'+(h?'heb':'grc')+'" lang="'+(h?'he':'grc')+'">'+esc(m[0])+'</tspan>';p=m.index+m[0].length}return o+esc(s.slice(p))}
function path(pts,straight){if(straight||pts.length<3)return 'M'+pts.map(p=>f(p[0])+' '+f(p[1])).join('L');let d='M'+f(pts[0][0])+' '+f(pts[0][1]);for(let i=1;i<pts.length-1;i++){const [a,b,c]=[pts[i-1],pts[i],pts[i+1]],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(4,l1/2,l2/2);if(r<.3){d+='L'+f(b[0])+' '+f(b[1]);continue}d+='L'+f(b[0]+(a[0]-b[0])*r/l1)+' '+f(b[1]+(a[1]-b[1])*r/l1)+'Q'+f(b[0])+' '+f(b[1])+' '+f(b[0]+(c[0]-b[0])*r/l2)+' '+f(b[1]+(c[1]-b[1])*r/l2)}const z=pts[pts.length-1];return d+'L'+f(z[0])+' '+f(z[1])}
function tip(p,q,kind){const L=Math.hypot(q[0]-p[0],q[1]-p[1])||1,ux=(q[0]-p[0])/L,uy=(q[1]-p[1])/L;if(kind==='dot')return '<circle class="ed-dg-tip" cx="'+f(q[0]-ux*2.4)+'" cy="'+f(q[1]-uy*2.4)+'" r="2.4"/>';const bx=q[0]-ux*6,by=q[1]-uy*6;return '<path class="ed-dg-tip" d="M'+f(q[0])+' '+f(q[1])+'L'+f(bx-uy*2.6)+' '+f(by+ux*2.6)+'L'+f(bx+uy*2.6)+' '+f(by-ux*2.6)+'Z"/>'}
const cut=(pts,end,start)=>{const p=pts.map(x=>[...x]);const pull=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L>6){b[0]-=(b[0]-a[0])/L*5;b[1]-=(b[1]-a[1])/L*5}};if(end)pull(p[p.length-2],p[p.length-1]);if(start)pull(p[1],p[0]);return p};
function shape(n){const x=n.x-n.w/2,y=n.y-n.h/2,w=n.w,h=n.h,c='class="ed-dg-box'+(n.ghost?' ed-dg-ghost':'')+(n.root?' ed-dg-root':'')+(n.shape==='stadium'||n.shape==='circle'?' ed-dg-end':'')+(n.shape==='diamond'?' ed-dg-dec':'')+'"',r=(rx)=>'<rect '+c+' x="'+f(x)+'" y="'+f(y)+'" width="'+f(w)+'" height="'+f(h)+'" rx="'+f(rx)+'"/>',poly=p=>'<path '+c+' d="M'+p.map(q=>f(q[0])+' '+f(q[1])).join('L')+'Z"/>';
 switch(n.shape){case 'round':return r(6);case 'stadium':return r(h/2);case 'circle':return '<circle '+c+' cx="'+f(n.x)+'" cy="'+f(n.y)+'" r="'+f(w/2)+'"/>';case 'diamond':return poly([[n.x,y],[x+w,n.y],[n.x,y+h],[x,n.y]]);case 'hexagon':return poly([[x+8,y],[x+w-8,y],[x+w,n.y],[x+w-8,y+h],[x+8,y+h],[x,n.y]]);case 'para':return poly([[x+9,y],[x+w,y],[x+w-9,y+h],[x,y+h]]);
  case 'subroutine':return r(1.5)+'<path class="ed-dg-rule" d="M'+f(x+4)+' '+f(y)+'V'+f(y+h)+'M'+f(x+w-4)+' '+f(y)+'V'+f(y+h)+'"/>';case 'cylinder':{const e=5;return '<path '+c+' d="M'+f(x)+' '+f(y+e)+'A'+f(w/2)+' '+e+' 0 0 1 '+f(x+w)+' '+f(y+e)+'V'+f(y+h-e)+'A'+f(w/2)+' '+e+' 0 0 1 '+f(x)+' '+f(y+h-e)+'Z"/><path class="ed-dg-rule" d="M'+f(x)+' '+f(y+e)+'A'+f(w/2)+' '+e+' 0 0 0 '+f(x+w)+' '+f(y+e)+'"/>'}
  default:return r(1.5)}}
function svg(L,{title=''}={}){setType(L.type||{fs:9,sub:8});const o=[],gt=[];for(const b of L.boxes){o.push('<rect class="ed-dg-group" x="'+f(b.x0)+'" y="'+f(b.y0)+'" width="'+f(b.x1-b.x0)+'" height="'+f(b.y1-b.y0)+'" rx="3"/>');if(b.label)gt.push('<text class="ed-dg-gt" x="'+f(b.x0+5)+'" y="'+f(b.y0+SUB+2)+'" font-size="'+SUB+'">'+runs(b.label.replace(/\n/g,' '))+'</text>')}
 for(const l of L.lines)o.push('<path class="ed-dg-line ed-dg-'+l.style+'"'+(l.e?' data-e="'+esc(l.e.from+'>'+l.e.to)+'"':'')+' d="'+path(cut(l.pts,l.end==='arrow',l.start==='arrow'),l.straight)+'"/>'+(l.end?tip(l.pts[l.pts.length-2],l.pts[l.pts.length-1],l.end):'')+(l.start?tip(l.pts[1],l.pts[0],l.start):''));
 o.push(...gt);
 for(const l of L.labels){o.push('<rect class="ed-dg-lb" x="'+f(l.x-l.w/2)+'" y="'+f(l.y-l.h/2)+'" width="'+f(l.w)+'" height="'+f(l.h)+'"/>');l.lines.forEach((t,i)=>o.push('<text class="ed-dg-lt" x="'+f(l.x)+'" y="'+f(l.y-l.h/2+LL*i+SUB*1.05)+'" font-size="'+SUB+'" text-anchor="middle">'+runs(t)+'</text>'))}
 for(const n of L.nodes){if(n.dummy)continue;o.push(shape(n));const th=n.lines.length*LH,dy=n.shape==='cylinder'?3:0;n.lines.forEach((l,i)=>o.push('<text class="'+(l.main?'ed-dg-t':'ed-dg-s')+'" x="'+f(n.x)+'" y="'+f(n.y+dy-th/2+LH*i+LH/2+l.fs*.36)+'" font-size="'+l.fs+'" text-anchor="middle">'+runs(l.t)+'</text>'))}
 return '<svg xmlns="http://www.w3.org/2000/svg" role="img" class="ed-dg" viewBox="'+(L.rotate?[0,0,L.h,L.w]:[L.x0,L.y0,L.w,L.h]).map(f).join(' ')+'">'+(title?'<title>'+esc(title)+'</title>':'')+(L.rotate?'<g transform="translate('+f(-L.y0)+' '+f(L.w+L.x0)+') rotate(-90)">':'')+o.join('')+(L.rotate?'</g>':'')+'</svg>'}
/* ---------- pasted SVG: allow-list copy (browser only) ---------- */
const OKEL=new Set('svg g defs title desc path rect circle ellipse line polyline polygon text tspan textpath lineargradient radialgradient stop clippath mask pattern marker symbol use switch'.split(' '));
const OKAT=/^(id|class|d|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|fx|fy|dx|dy|width|height|points|transform|viewBox|preserveAspectRatio|fill|fill-opacity|fill-rule|clip-rule|stroke|stroke-width|stroke-opacity|stroke-linecap|stroke-linejoin|stroke-miterlimit|stroke-dasharray|stroke-dashoffset|opacity|color|display|visibility|font-size|font-weight|font-style|text-anchor|dominant-baseline|alignment-baseline|baseline-shift|letter-spacing|word-spacing|text-decoration|direction|unicode-bidi|writing-mode|rotate|textLength|lengthAdjust|offset|stop-color|stop-opacity|gradientUnits|gradientTransform|spreadMethod|patternUnits|patternContentUnits|patternTransform|clipPathUnits|maskUnits|maskContentUnits|clip-path|mask|marker-start|marker-mid|marker-end|markerWidth|markerHeight|markerUnits|orient|refX|refY|startOffset|xml:space|lang|xml:lang|role|aria-label|href|xlink:href|style)$/;
const OKCSS=/^(fill|fill-opacity|fill-rule|stroke|stroke-width|stroke-opacity|stroke-linecap|stroke-linejoin|stroke-dasharray|stroke-dashoffset|stroke-miterlimit|opacity|color|font-size|font-weight|font-style|text-anchor|dominant-baseline|letter-spacing|display|visibility|stop-color|stop-opacity|marker-start|marker-mid|marker-end|clip-path|mask|transform|text-decoration)$/;
const badVal=v=>/url\(\s*["']?(?!#)/i.test(v)||/javascript:|expression\(|@import|\\/i.test(v);
let uidSeq=0;
function cleanSvg(text,D=root.document){if(String(text).length>LIMITS.svg)fail('DIAGRAM_TOO_LARGE','SVG가 너무 큽니다.');if(/<!ENTITY/i.test(text))fail('SVG_UNSAFE','엔티티 선언이 있는 SVG입니다.');const P=new root.DOMParser();let doc=P.parseFromString(text,'image/svg+xml');if(doc.querySelector('parsererror')||doc.documentElement.localName!=='svg'){/* SVG copied out of a web page may not be well-formed XML */doc=P.parseFromString(text,'text/html')}
 const src=doc.documentElement.localName==='svg'?doc.documentElement:doc.querySelector('svg');if(!src)fail('SVG_PARSE','SVG를 해석할 수 없습니다.');
 const vb=(src.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number);let W=vb[2],H=vb[3],view=vb.length===4&&W>0&&H>0?vb.join(' '):'';if(!view){W=parseFloat(src.getAttribute('width'));H=parseFloat(src.getAttribute('height'));if(!(W>0&&H>0))fail('SVG_SIZE','SVG에 viewBox 또는 크기가 없습니다.');view='0 0 '+W+' '+H}
 const NS='http://www.w3.org/2000/svg',pre='dg'+(++uidSeq)+'-',dropped=new Set(),texts=[];const ref=v=>v.replace(/url\(\s*["']?#([^)"']+)["']?\s*\)/g,(m,i)=>'url(#'+pre+i+')');
 const css=v=>v.split(';').map(x=>x.trim()).filter(Boolean).map(x=>{const k=x.indexOf(':');return [x.slice(0,k).trim().toLowerCase(),x.slice(k+1).replace(/!important/i,'').trim()]}).filter(([k,v])=>OKCSS.test(k)&&v&&!badVal(v)&&!/[<>{}]/.test(v)).map(([k,v])=>k+':'+ref(v)).join(';');
 const ATTR=(s,t)=>{for(const a of [...s.attributes]){let n=a.name,v=a.value;if(!OKAT.test(n)){continue}if(n==='style'){v=css(v);if(!v)continue}else if(/href$/.test(n)){if(!/^#/.test(v)){dropped.add('외부 참조');continue}n='href';v='#'+pre+v.slice(1)}else if(n==='id')v=pre+v;else{if(badVal(v)){dropped.add('외부 참조');continue}v=ref(v)}t.setAttribute(n,v)}};
 const make=(s)=>{const ln=s.localName.toLowerCase();
  if(ln==='foreignobject'){/* HTML labels (Mermaid exports) become centred SVG text; nothing is lost silently */
   const w=parseFloat(s.getAttribute('width'))||0,h=parseFloat(s.getAttribute('height'))||0,x=parseFloat(s.getAttribute('x'))||0,y=parseFloat(s.getAttribute('y'))||0;const L=[''];const rd=n=>{for(const c of n.childNodes){if(c.nodeType===3)L[L.length-1]+=c.data;else if(c.nodeType===1){const b=/^(br|div|p|li|tr)$/i.test(c.localName);if(b&&L[L.length-1].trim())L.push('');if(/^(script|style)$/i.test(c.localName))continue;if(/^(img|video|iframe|canvas|input|math)$/i.test(c.localName))fail('SVG_UNSUPPORTED','SVG 안에 지원하지 않는 HTML 요소가 있습니다: '+c.localName);rd(c);if(b&&L[L.length-1].trim())L.push('')}}};rd(s);const ls=L.map(t=>t.replace(/\s+/g,' ').trim()).filter(Boolean);if(!ls.length)return null;const g=D.createElementNS(NS,'g'),fs=Math.min(16,h>0?h/ls.length/1.35:14);ls.forEach((t,i)=>{const e=D.createElementNS(NS,'text');e.setAttribute('x',x+w/2);e.setAttribute('y',f(y+h/2+(i-(ls.length-1)/2)*fs*1.35+fs*.36));e.setAttribute('text-anchor','middle');e.setAttribute('font-size',f(fs));if(w>0){e.dataset.maxw=f(w)}e.textContent=t;texts.push(t);g.appendChild(e)});return g}
  if(ln==='style'){return null}if(ln==='image')fail('SVG_UNSUPPORTED','SVG 안의 비트맵 이미지는 지원하지 않습니다. 그림 블록을 사용해 주세요.');
  if(!OKEL.has(ln)){if(ln==='script'||ln==='a')dropped.add(ln);if(ln==='a'){const g=D.createElementNS(NS,'g');kids(s,g);return g}if(s.textContent.trim()&&!/^(script|metadata|animate.*|set)$/.test(ln))fail('SVG_UNSUPPORTED','지원하지 않는 SVG 요소입니다: '+s.localName);dropped.add(s.localName);return null}
  const t=D.createElementNS(NS,s.localName);ATTR(s,t);kids(s,t);if(ln==='text')texts.push(s.textContent);return t};
 const kids=(s,t)=>{for(const c of s.childNodes){if(c.nodeType===3)t.appendChild(D.createTextNode(c.data));else if(c.nodeType===1){const n=make(c);if(n)t.appendChild(n)}}};
 const out=D.createElementNS(NS,'svg');out.setAttribute('viewBox',view);out.setAttribute('role','img');const rid=src.getAttribute('id')||'';out.id=pre+'root';if(src.getAttribute('class'))out.setAttribute('class',src.getAttribute('class'));for(const k of ['fill','stroke','font-size','stroke-width'])if(src.getAttribute(k)&&!badVal(src.getAttribute(k)))out.setAttribute(k,src.getAttribute(k));kids(src,out);
 /* style sheets inside the SVG: only plain rules, every selector confined to this picture */
 let sheet='';for(const s of src.querySelectorAll('style')){const c=s.textContent.replace(/\/\*[\s\S]*?\*\//g,'').replace(/@[\w-]+[^{};]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g,'').replace(/@[^;{}]*;/g,'');for(const m of c.matchAll(/([^{}]+)\{([^{}]*)\}/g)){const b=css(m[2]);if(!b)continue;const sel=m[1].split(',').map(x=>x.trim()).filter(x=>x&&/^[\w\s.#>:*()\[\]="'~+-]+$/.test(x)).map(x=>{x=x.replace(/#([\w-]+)/g,(q,i)=>i===rid?'#'+pre+'root':'#'+pre+i);return x.startsWith('#'+pre+'root')?x:'#'+pre+'root '+x});if(sel.length)sheet+=sel.join(',')+'{'+b+'}'}}
 if(sheet){const st=D.createElementNS(NS,'style');st.textContent=sheet;out.insertBefore(st,out.firstChild)}
 if(!out.querySelector('path,rect,circle,ellipse,line,polyline,polygon,text,use'))fail('SVG_EMPTY','SVG에 그릴 내용이 없습니다.');return {el:out,w:W,h:H,texts,dropped:[...dropped]}}
const api={DiagramError,KINDS,LIMITS,kindOfFence,isBareMermaid,parse,layout,compose,audit,holdNote,svg,cleanSvg,estimate,label,wrap};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBEdDiagram=api;
})(typeof globalThis!=='undefined'?globalThis:this);
