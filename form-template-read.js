/* PA-EXTERNAL-HTML-TEMPLATE-INTEGRATION-01: measures an outside HTML form without running it.
   1. The file is parsed as inert text; scripts, handlers, frames, links and every outside address are removed.
   2. What is left (tags and style rules) is laid out in a hidden frame that may not run scripts (sandbox) and may not reach
      any address but the app's own fonts (content security policy). Print rules are used, so what is measured is the printed page.
   3. Lines, boxes, dots, words and places to fill in are read off as numbers (mm). The frame is then thrown away.
   Anything that cannot be carried over is listed; nothing is replaced by something similar. */
(function(root){
'use strict';
const F=()=>root.PAFormTemplate,MAX=4*1024*1024,ZOOM=16;
const DROP='script,noscript,iframe,frame,object,embed,link,meta,base,template,video,audio,source,canvas,dialog,portal,style,title,foreignObject,animate,animateTransform,animateMotion,set';
const SAMPLE='[data-pa-sample],.sample-content,.sample-text,.sample,[data-sample]',FIELD='[data-pa-field],[contenteditable]:not([contenteditable="false"]),input,textarea';
const noUrl=s=>String(s).replace(/@import[^;]*;?/gi,'').replace(/url\s*\([^)]*\)/gi,'none').replace(/(?:expression|image-set|-webkit-image-set|src)\s*\(/gi,'none(');

/* ---- 1. inert document ---- */
function clean(text){const doc=new DOMParser().parseFromString(text,'text/html'),rep={scripts:0,external:[],scriptDraws:false,images:0,tailwind:false,dropped:{}};
 const css=[...doc.querySelectorAll('style')].map(s=>s.textContent).join('\n');
 for(const s of doc.querySelectorAll('script')){rep.scripts++;const u=s.getAttribute('src');if(u){rep.external.push(u);if(/tailwind/i.test(u))rep.tailwind=true}else if(/createElement|innerHTML|insertAdjacentHTML|document\.write|appendChild/.test(s.textContent))rep.scriptDraws=true}
 for(const l of doc.querySelectorAll('link[href]'))if(/stylesheet|font/i.test(l.rel||''))rep.external.push(l.getAttribute('href'));
 for(const m of css.matchAll(/@import[^;]*|url\(\s*["']?(?!data:)[^)]+/gi))rep.external.push(m[0].slice(0,120));
 const title=(doc.title||'').trim(),meta=k=>(doc.querySelector('meta[name="'+k+'"]')?.getAttribute('content')||'').trim().slice(0,300),info={standard:meta('pa-form'),name:meta('pa-form-name'),rights:meta('pa-form-rights'),fonts:meta('pa-form-fonts'),images:meta('pa-form-images')};
 for(const e of [...doc.querySelectorAll(DROP)]){const t=e.localName;if(['canvas','video','audio','iframe','object','embed','foreignobject'].includes(t.toLowerCase()))rep.dropped[t]=(rep.dropped[t]||0)+1;e.remove()}
 for(const a of [...doc.querySelectorAll('svg a')])a.replaceWith(...a.childNodes);
 for(const e of doc.querySelectorAll('*'))for(const a of [...e.attributes]){const k=a.name.toLowerCase();if(k==='style'){e.setAttribute('style',noUrl(a.value));continue}
  if(k==='src'&&e.localName==='img'){if(/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=\s]+$/i.test(a.value))continue;rep.images++;e.removeAttribute(a.name);continue}
  /* fill="url(…)", mask, clip-path …: only a mark inside the same file may stay, and no escaped spelling */
  if(e.namespaceURI!=='http://www.w3.org/1999/xhtml'&&(/\\/.test(a.value)||/url\s*\((?!\s*["']?#)/i.test(a.value))){rep.external.push(a.value.slice(0,120));e.removeAttribute(a.name);continue}
  if(k.startsWith('on')||['src','srcset','srcdoc','action','formaction','background','poster','ping','data'].includes(k)||(k==='href'||k.endsWith(':href'))&&!/^#[\w.-]+$/.test(a.value))e.removeAttribute(a.name)}
 return {doc,css,title,info,rep}}

/* ---- the few Tailwind rules a printed page may lean on, built here instead of loading the service ---- */
const PREFLIGHT='*,::before,::after{box-sizing:border-box;border-width:0;border-style:solid;border-color:#e5e7eb}html{line-height:1.5}body{margin:0;line-height:inherit}h1,h2,h3,h4,h5,h6{font-size:inherit;font-weight:inherit}h1,h2,h3,h4,h5,h6,p,figure,blockquote,dl,dd,pre,hr,ul,ol,menu{margin:0}ul,ol,menu{padding:0;list-style:none}table{border-collapse:collapse;border-color:inherit;text-indent:0}img,svg{display:block;vertical-align:middle}img{max-width:100%;height:auto}';
function utility(c){const len=v=>/^\[(.+)\]$/.test(v)?v.slice(1,-1).replace(/_/g,' '):v==='px'?'1px':v==='full'?'100%':/^\d+\/\d+$/.test(v)?(v.split('/')[0]/v.split('/')[1]*100)+'%':/^[\d.]+$/.test(v)?v*.25+'rem':v==='auto'?'auto':null;
 const one={flex:'display:flex','inline-flex':'display:inline-flex',grid:'display:grid',block:'display:block','inline-block':'display:inline-block',inline:'display:inline',hidden:'display:none','flex-col':'flex-direction:column','flex-row':'flex-direction:row','flex-wrap':'flex-wrap:wrap','flex-1':'flex:1 1 0%','flex-none':'flex:none','flex-shrink-0':'flex-shrink:0','shrink-0':'flex-shrink:0','flex-grow':'flex-grow:1',grow:'flex-grow:1','items-center':'align-items:center','items-start':'align-items:flex-start','items-end':'align-items:flex-end','items-baseline':'align-items:baseline','items-stretch':'align-items:stretch','justify-between':'justify-content:space-between','justify-center':'justify-content:center','justify-end':'justify-content:flex-end','justify-start':'justify-content:flex-start',relative:'position:relative',absolute:'position:absolute','text-left':'text-align:left','text-center':'text-align:center','text-right':'text-align:right','font-normal':'font-weight:400','font-medium':'font-weight:500','font-semibold':'font-weight:600','font-bold':'font-weight:700',uppercase:'text-transform:uppercase','whitespace-nowrap':'white-space:nowrap','overflow-hidden':'overflow:hidden',border:'border-width:1px','border-t':'border-top-width:1px','border-b':'border-bottom-width:1px','border-l':'border-left-width:1px','border-r':'border-right-width:1px','border-dotted':'border-style:dotted','border-dashed':'border-style:dashed','bg-white':'background-color:#fff','bg-transparent':'background-color:transparent','text-black':'color:#000','leading-none':'line-height:1','leading-tight':'line-height:1.25','leading-snug':'line-height:1.375','leading-normal':'line-height:1.5','leading-relaxed':'line-height:1.625','leading-loose':'line-height:2'};if(one[c])return one[c];
 const size={xs:'.75rem;line-height:1rem',sm:'.875rem;line-height:1.25rem',base:'1rem;line-height:1.5rem',lg:'1.125rem;line-height:1.75rem',xl:'1.25rem;line-height:1.75rem','2xl':'1.5rem;line-height:2rem'};let m;
 if(m=/^text-(xs|sm|base|lg|xl|2xl)$/.exec(c))return 'font-size:'+size[m[1]];
 if(m=/^(text|bg|border)-\[(#[0-9a-f]{3,8}|rgba?\([\d.,%_]+\))\]$/i.exec(c))return ({text:'color',bg:'background-color',border:'border-color'})[m[1]]+':'+m[2].replace(/_/g,' ');
 if(m=/^(text|leading|tracking)-\[([\d.-]+(?:mm|pt|px|em|rem|cm)?)\]$/.exec(c))return ({text:'font-size',leading:'line-height',tracking:'letter-spacing'})[m[1]]+':'+m[2];
 if(m=/^grid-cols-(\d+)$/.exec(c))return 'grid-template-columns:repeat('+m[1]+',minmax(0,1fr))';if(m=/^col-span-(\d+)$/.exec(c))return 'grid-column:span '+m[1]+' / span '+m[1];
 if(m=/^(p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|w|h|min-w|min-h|gap|gap-x|gap-y|top|right|bottom|left|inset)-(\S+)$/.exec(c)){const v=len(m[2]);if(v==null)return null;const P={x:['left','right'],y:['top','bottom'],t:['top'],r:['right'],b:['bottom'],l:['left']};if(/^[pm]/.test(m[1])&&!/^min/.test(m[1])){const base=m[1][0]==='p'?'padding':'margin',s=m[1][1];return s?P[s].map(x=>base+'-'+x+':'+v).join(';'):base+':'+v}return ({w:'width',h:'height','min-w':'min-width','min-h':'min-height',gap:'gap','gap-x':'column-gap','gap-y':'row-gap'})[m[1]]?({w:'width',h:'height','min-w':'min-width','min-h':'min-height',gap:'gap','gap-x':'column-gap','gap-y':'row-gap'})[m[1]]+':'+v:m[1]+':'+v}
 return null}

/* ---- 2. the frame ---- */
async function frame(src){const f=document.createElement('iframe');f.setAttribute('sandbox','allow-same-origin');f.setAttribute('aria-hidden','true');f.tabIndex=-1;Object.assign(f.style,{position:'fixed',left:'-30000px',top:'0',width:'1400px',height:'1200px',border:'0',visibility:'hidden'});
 const origin=location.origin,base=new URL('.',location.href).href,fonts=['fonts/editorial-fonts.css','fonts/fonts.css'].map(x=>'<link rel="stylesheet" href="'+base+x+'">').join('');
 f.srcdoc='<!doctype html><html lang="ko"><head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\' '+origin+'; font-src '+origin+'; img-src data:">'+fonts+'</head><body></body></html>';
 await new Promise((ok,no)=>{f.onload=ok;f.onerror=()=>no(Error('측정 화면을 열지 못했습니다.'));document.body.append(f)});
 const d=f.contentDocument;if(!d)throw Error('측정 화면을 열지 못했습니다.');
 /* the state that prints blank: helper switches such as sample text, hole guides and grey preview are off */
 const quiet=c=>String(c||'').split(/\s+/).filter(x=>x&&!/sample|guide|punch|preview|bw|mono/i.test(x)).join(' ');
 d.documentElement.className=quiet(src.doc.documentElement.className);d.body.className=quiet(src.doc.body.className)+(src.bodyClass?' '+src.bodyClass:'');for(const a of ['style','id'])if(src.doc.body.hasAttribute(a))d.body.setAttribute(a,src.doc.body.getAttribute(a));
 const st=d.createElement('style');st.textContent=noUrl(src.css);d.head.append(st);
 for(const n of [...src.doc.body.childNodes])d.body.append(d.adoptNode(n));
 if(src.rep.tailwind){const used=new Set([...d.body.querySelectorAll('[class]')].flatMap(e=>[...e.classList])),own=st.textContent;let u='';src.unknown=new Set();for(const c of used){if(own.includes('.'+c))continue;const v=utility(c);if(v)u+='.'+CSS.escape(c)+'{'+v+'}';else src.unknown.add(c)}const tw=d.createElement('style');tw.textContent=PREFLIGHT+u;d.head.append(tw)}
 const media=rules=>{for(let i=rules.length-1;i>=0;i--){const r=rules[i];if(r.media&&r.cssRules){const m=r.media.mediaText;r.media.mediaText=/\bprint\b/.test(m)?m.replace(/\bprint\b/g,'all'):/\bscreen\b/.test(m)?'not all':m;media(r.cssRules)}else if(r.cssRules&&r.type!==1&&r.type!==7)media(r.cssRules)}};for(const s of d.querySelectorAll('style'))media(s.sheet.cssRules);
 const z=d.createElement('style');z.textContent='html{zoom:'+ZOOM+'}*,*::before,*::after{transition:none!important;animation:none!important}';d.head.append(z);
 await Promise.race([(async()=>{const w=d.defaultView,need=new Map();for(const e of d.body.querySelectorAll('*')){const t=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join('').trim();if(!t)continue;const c=w.getComputedStyle(e),k=F().FAMILY[F().font(c.fontFamily).family],key=c.fontWeight+' 16px "'+k+'"';need.set(key,(need.get(key)||'')+t)}await Promise.all([...need].map(([k,t])=>d.fonts.load(k,t).catch(()=>null)));await d.fonts.ready})(),new Promise(r=>setTimeout(r,8000))]);
 return f}

/* ---- 3. numbers ---- */
function measure(f,src,opt){const d=f.contentDocument,w=d.defaultView,K=F(),mono=!!opt.mono,note=new Map(),say=(k,c=1)=>note.set(k,(note.get(k)||0)+c),fonts=new Map(),cs=e=>w.getComputedStyle(e);
 /* zoomed layout measures finely; two factors bring both kinds of number back to mm */
 const probe=d.createElement('div');probe.style.cssText='all:initial;display:block;position:absolute;left:0;top:0;width:100px;height:10px;border-top:10px solid #000;box-sizing:content-box';d.body.append(probe);const kr=25.4/96*100/probe.getBoundingClientRect().width,kc=25.4/96*10/parseFloat(cs(probe).borderTopWidth);probe.remove();
 /* a browser prints every border at whole pixels, never under one (0.25pt comes out as 0.26 mm): the same here, so lines are as strong and rows sit as in the original print */
 for(const e of d.body.querySelectorAll('*')){if(e.ownerSVGElement)continue;const c=cs(e),set=[];for(const s of ['top','right','bottom','left']){const p='border-'+s+'-width',v=parseFloat(c.getPropertyValue(p))*kc*96/25.4;if(v>0){const n=Math.max(1,Math.floor(v+.02));if(Math.abs(n-v)>.01)set.push([p,n+'px'])}}for(const [p,v] of set)e.style.setProperty(p,v,'important')}
 /* stops of a pattern keep the unit they were written in */const UNIT={mm:1,cm:10,in:25.4,pt:25.4/72,pc:25.4/6,q:.25},px=v=>(parseFloat(v)||0)*(UNIT[/[a-z]+$/i.exec(String(v))?.[0].toLowerCase()]||kc),rect=e=>{const r=e.getBoundingClientRect();return {x:r.left*kr,y:r.top*kr,w:r.width*kr,h:r.height*kr}},same=(a,b,t=.7)=>Math.abs(a-b)<=t;
 const color=v=>K.hex(v,mono);
 /* pages */
 const want=K.pageSize(src.css),sizes=want?[want]:K.PAPERS.flatMap(p=>[[p[1],p[2]],[p[2],p[1]]]);let pages=[...d.querySelectorAll('[data-pa-page]')];
 if(!pages.length)pages=[...d.body.querySelectorAll('*')].filter(e=>{if(e.ownerSVGElement)return false;const r=rect(e);return sizes.some(s=>same(r.w,s[0])&&same(r.h,s[1]))}).filter((e,i,a)=>!a.some(o=>o!==e&&o.contains(e)));
 if(!pages.length&&want){pages=[...d.body.querySelectorAll('*')].filter(e=>{const r=rect(e);return same(r.w,want[0])&&r.h>want[1]*.5&&/page|sheet|paper/i.test(e.className&&e.className.baseVal==null?e.className:'')}).filter((e,i,a)=>!a.some(o=>o!==e&&o.contains(e)));for(const e of pages)if(rect(e).h>want[1]+.7)say('쪽 높이를 넘는 내용')}
 pages=pages.filter(e=>cs(e).display!=='none');if(!pages.length)throw Error('인쇄할 쪽을 찾지 못했습니다. 쪽 요소에 data-pa-page 표시와 mm 크기가 필요합니다.');if(pages.length>40)throw Error('쪽이 너무 많습니다 (40쪽 이하).');
 const first=rect(pages[0]);for(const p of pages){const r=rect(p);if(!same(r.w,first.w)||!same(r.h,want?first.h:r.h)&&!same(r.h,first.h))throw Error('쪽마다 크기가 다릅니다. 한 파일에는 같은 판형만 넣어 주세요.')}

 if(src.unknown)src.unknown=[...src.unknown].filter(c=>pages.some(p=>[p,...p.getElementsByClassName(c)].some(e=>e.classList.contains(c)&&e.getClientRects().length)));
 const strict=pages.some(p=>p.querySelector('[data-pa-field]')),isSample=e=>!!e.closest(SAMPLE);
 const hidden=(e,stop)=>{for(let x=e;x;x=x.parentElement){const c=cs(x);if(c.display==='none'||x===e&&c.visibility!=='visible'||+c.opacity===0&&!x.matches(SAMPLE))return true;if(x===stop)break}return false};
 const inner=e=>{const r=rect(e),c=cs(e);const l=px(c.borderLeftWidth)+px(c.paddingLeft),t=px(c.borderTopWidth)+px(c.paddingTop);return {x:r.x+l,y:r.y+t,w:r.w-l-px(c.borderRightWidth)-px(c.paddingRight),h:r.h-t-px(c.borderBottomWidth)-px(c.paddingBottom)}};
 const boxed=e=>{const c=cs(e);return ['Top','Right','Bottom','Left'].some(s=>px(c['border'+s+'Width'])>0&&c['border'+s+'Style']!=='none'&&color(c['border'+s+'Color']))||!!color(c.backgroundColor)||c.backgroundImage!=='none'};
 const type=e=>{const c=cs(e),fn=K.font(c.fontFamily),size=px(c.fontSize);fonts.set(fn.from,fn);let line=c.lineHeight==='normal'?size*1.45:px(c.lineHeight);const wt=+c.fontWeight||400;if(wt===500)say('중간 굵기(500) 글자');if(c.fontStyle==='italic')say('기울임 글자');if(size<1.5)say('4.3pt보다 작은 글자');return {font:Math.max(1.5,size),line:Math.max(2,line),bold:wt>=600,family:fn.family,color:color(c.color)||'#000000',tracking:c.letterSpacing==='normal'?0:Math.min(1.5,Math.max(-.5,px(c.letterSpacing))),align:/center/.test(c.textAlign)?'center':/right|end/.test(c.textAlign)?'right':'left',up:c.textTransform==='uppercase'}};
 /* characters of a text node, line by line, as they are laid out */
 const lines=t=>{const out=[],r=d.createRange(),s=t.data;let cur=null;for(let i=0;i<s.length;){const n=s.codePointAt(i)>0xffff?2:1;r.setStart(t,i);r.setEnd(t,i+n);const q=r.getClientRects();const b=q[q.length-1];if(b&&b.width>0){const y=b.top*kr,h=b.height*kr;if(!cur||Math.abs(y-cur.y)>h*.5){cur={text:'',x:b.left*kr,y,h,r:0};out.push(cur)}cur.text+=/\s/.test(s[i])?' ':s.slice(i,i+n);cur.r=b.right*kr}i+=n}return out.filter(x=>x.text.trim())};
 const words=e=>{const o=[],k=d.createTreeWalker(e,4);while(k.nextNode()){const n=k.currentNode;if(n.data.trim()&&!n.parentElement.ownerSVGElement&&n.parentElement.localName!=='svg')o.push(n)}return o};
 const fixedWords=e=>words(e).filter(n=>!isSample(n.parentElement)),centre=e=>{const s=d.createElement('span');s.textContent='가';e.prepend(s);const r=s.getBoundingClientRect(),y=(r.top+r.height/2)*kr;s.remove();return y};
 const sampleText=e=>{const raw=(e.innerText||e.textContent||'').replace(/\u00a0/g,' ').replace(/\r/g,'');return raw.replace(/[ \t]+$/gm,'').replace(/^\n+|\n+$/g,'')};

 const model=pages.map((page,at)=>{const o=rect(page),rel=r=>({...r,x:r.x-o.x,y:r.y-o.y}),shapes=[],texts=[],images=[],fields=[],taken=new Set();
  const all=[page,...page.querySelectorAll('*')].filter(e=>!e.ownerSVGElement);
  /* --- places to fill in --- */
  /* its name: data-pa-label, else the word printed right beside it, else the heading of its section (bold, Korean first) */
  const nameOf=e=>{const own=e.closest('[data-pa-label]')?.getAttribute('data-pa-label');if(own)return own;let fallback='';const tidy=n=>n.data.trim().replace(/\s+/g,' ');for(let x=e.parentElement;x&&page.contains(x);x=x.parentElement){const before=fixedWords(x).filter(n=>e.compareDocumentPosition(n)&2&&/\p{L}/u.test(n.data));if(!before.length)continue;if(x.matches('span,label')||before.length===1)return tidy(before.at(-1));
   const heads=before.filter(n=>+cs(n.parentElement).fontWeight>=600&&/[가-힣]/.test(n.data));if(heads.length)return tidy(heads.at(-1)).replace(/^\d+\s*·\s*/,'');fallback=fallback||tidy(before.at(-1))}return fallback||'입력칸'};
  const put=(e,box,y0,q)=>{const t=type(q.from||e),name=nameOf(e)+(q.head?' · '+q.head:'');fields.push({...rel({x:box.x,y:y0-q.line/2,w:box.w,h:q.lines*q.line+.03}),font:t.font,bold:false,family:t.family,color:t.color,tracking:t.tracking,align:q.align||t.align,line:q.line,lines:q.lines,sample:q.sample||'',name,kind:K.KINDS[e.closest('[data-pa-type]')?.getAttribute('data-pa-type')]?e.closest('[data-pa-type]').getAttribute('data-pa-type'):K.fieldKind(name)})};
  const rowsOf=e=>{const k=[...e.children].filter(c=>!hidden(c,page));if(k.length<2)return null;const h=rect(k[k.length-1]).h,same2=k.filter(c=>c.className===k[k.length-1].className&&same(rect(c).h,h,.25));return same2.length>=2&&h>=3&&h<=12&&same2.every((c,i)=>!i||same(rect(c).y-rect(same2[i-1]).y,h,.3))?same2:null};
  /* a run of equal rows with nothing printed in them is one place with several lines (per column) */
  const group=(e)=>{const rows=rowsOf(e);if(!rows)return false;const cols=Math.max(...rows.map(r=>r.children.length)),slots=[];
   const plain=rows.every(r=>[...r.children].every(c=>isSample(c)))&&rows.every(r=>!fixedWords(r).length);
   if(plain)slots.push(rows);else if(rows.every(r=>r.children.length===cols)&&rows.every(r=>!fixedWords(r).length))for(let j=0;j<cols;j++){const c=rows.map(r=>r.children[j]);if(c.some(x=>x.querySelector(SAMPLE))&&!c.some(x=>x.matches(SAMPLE))){c.head=rows[0].previousElementSibling?.children[j]?.textContent.trim().slice(0,20);slots.push(c)}else if(c.some(x=>rect(x).w<5&&boxed(x)))return false}
   if(!slots.length)return false;
   for(const s of slots){const pitch=rect(rows[1]).y-rect(rows[0]).y,b=inner(s[0]),c0=cs(s[0]),smp=s.map(x=>sampleText(x).trim()),from=s.map(x=>x.querySelector(SAMPLE)||(x.matches(SAMPLE)?x:null)).find(Boolean);put(s[0],b,centre(s[0]),{head:s.head,line:pitch,lines:s.length,sample:smp.join('\n').replace(/\n+$/,''),from:from||s[0],align:/center/.test(c0.justifyContent)&&/flex/.test(c0.display)?'center':undefined});for(const x of s)taken.add(x)}
   for(const r of rows)taken.add(r);return true};
  const single=e=>{let box=e;const lone=x=>{const p=x.parentElement;return p&&p!==page&&![...p.children].some(c=>c!==x&&!hidden(c,page))&&!fixedWords(p).length?p:null};
   if(!e.matches(FIELD)||e.matches(SAMPLE))for(let p;!boxed(box)&&(p=lone(box));)box=p;
   const c=cs(box),pc=box.parentElement&&cs(box.parentElement);let b=inner(box);
   /* a word-sized sample beside a printed mark: the place runs on to the next mark, or to the end of the line */
   if(!boxed(box)&&pc&&!/grid/.test(pc.display)&&(/flex/.test(pc.display)&&/row/.test(pc.flexDirection)||/inline/.test(c.display))){const p=inner(box.parentElement),next=[...box.parentElement.children].filter(x=>x!==box&&!hidden(x,page)&&rect(x).x>=b.x+b.w-.1).map(x=>rect(x).x);b={...b,w:Math.min(p.x+p.w,...next.map(x=>x-.6))-b.x}}
   const s=e.matches(SAMPLE)?e:e.querySelector(SAMPLE),host=s||e,svg=host.localName==='svg',t=type(svg?box:host),smp=svg?'':e.matches('input,textarea')?e.value:sampleText(e);const given=+e.getAttribute('data-pa-lines')||0;
   const y=svg||!words(host).length||e.matches('input,textarea')?(boxed(box)&&!given&&b.h<t.line*1.9?b.y+b.h/2:centre(box.matches('input,textarea,svg')?box.parentElement:box)):(()=>{const l=lines(words(host)[0])[0];return l?l.y+l.h/2:b.y+t.line/2})();
   let line=svg?5:t.line;const room=Math.max(1,Math.floor((b.y+b.h-(y-line/2)+.25)/line)),n=given||(b.h>line*1.9?room:1);if(svg)say('예시 그림');
   put(e,{x:b.x,w:b.w},svg?b.y+2.5:y,{line,lines:Math.min(200,n),sample:smp,from:svg?box:host,align:/center/.test(c.justifyContent)&&/flex/.test(c.display)?'center':undefined});taken.add(box);taken.add(e)};
  const seeds=all.filter(e=>!hidden(e,page)&&(strict?e.matches('[data-pa-field]'):e.matches(SAMPLE+','+FIELD))),done=e=>{for(let x=e;x&&x!==page;x=x.parentElement)if(taken.has(x))return true;return false};
  for(const e of seeds){if(done(e))continue;if(strict){if(!group(e))single(e);taken.add(e);continue}
   let grouped=false;for(let x=e.parentElement,i=0;x&&page.contains(x)&&i<4;x=x.parentElement,i++)if(rowsOf(x)&&[...rowsOf(x)].some(r=>r.contains(e))){grouped=group(x);break}if(!grouped)single(e)}

  /* --- lines, boxes, dots, drawings --- */
  const paint=(e,c,r)=>{if(c.boxShadow!=='none')say('그림자');if(c.filter!=='none'||c.backdropFilter&&c.backdropFilter!=='none')say('화면 효과(filter)');
   const bg=color(c.backgroundColor),rad=Math.min(px(c.borderTopLeftRadius),r.w/2,r.h/2),B=['Top','Right','Bottom','Left'].map(s=>({w:px(c['border'+s+'Width']),s:c['border'+s+'Style'],c:color(c['border'+s+'Color'])})).map(b=>b.w>0&&!/none|hidden/.test(b.s)&&b.c?b:null);
   const even=B.every(b=>b&&b.w===B[0].w&&b.c===B[0].c&&b.s===B[0].s);
   if(bg&&!(e===page)){if(!(bg==='#ffffff'&&!rad))shapes.push({t:'rect',...r,r:rad,fill:bg})}
   back(c,r);
   if(even){const q=B[0].w;shapes.push({t:'rect',x:r.x+q/2,y:r.y+q/2,w:r.w-q,h:r.h-q,r:Math.max(0,rad-q/2),stroke:B[0].c,sw:q,dash:B[0].s==='dotted'?[q,q]:B[0].s==='dashed'?[q*3,q*2]:null})}
   else B.forEach((b,i)=>{if(!b)return;if(!/solid|dotted|dashed/.test(b.s))say('이중선·입체선');const h=b.w/2,L=i===0?[r.x,r.y+h,r.x+r.w,r.y+h]:i===2?[r.x,r.y+r.h-h,r.x+r.w,r.y+r.h-h]:i===1?[r.x+r.w-h,r.y,r.x+r.w-h,r.y+r.h]:[r.x+h,r.y,r.x+h,r.y+r.h];shapes.push({t:'line',x1:L[0],y1:L[1],x2:L[2],y2:L[3],stroke:b.c,sw:b.w,style:b.s})})};
  /* dot grids and ruled lines drawn with a repeating background */
  const back=(c,r)=>{if(c.backgroundImage==='none')return;const split=s=>{const o=[];let n=0,k='';for(const ch of s){if(ch==='(')n++;if(ch===')')n--;if(ch===','&&!n){o.push(k.trim());k=''}else k+=ch}o.push(k.trim());return o};
   const im=split(c.backgroundImage),sz=split(c.backgroundSize),ps=split(c.backgroundPosition);im.forEach((g,i)=>{const s=sz[i%sz.length].split(' '),p=ps[i%ps.length].split(' '),m=/^(repeating-)?(radial|linear)-gradient\((.*)\)$/s.exec(g);if(!m)return say('배경 그림');
    const len=(v,full)=>/%$/.test(v)?parseFloat(v)/100*full:v==='auto'||v==null?full:px(v),W=len(s[0],r.w),H=len(s[1]??'auto',r.h),off=(v,free)=>/%$/.test(v||'')?parseFloat(v)/100*free:px(v||0),ox=off(p[0],r.w-W),oy=off(p[1],r.h-H),part=split(m[3]);
    const stop=t=>{const k=/^(rgba?\([^)]*\)|#[0-9a-f]+)\s*(.*)$/i.exec(t);return k?{c:color(k[1]),at:k[2].split(/\s+/).filter(Boolean)}:null};
    if(m[2]==='radial'){const st=part.map(stop).filter(Boolean),a=st[0];if(m[1]||st.length<2||!a.c||st[1].c||W>40||H>40)return say('둥근 번짐 배경');const e0=px(a.at.at(-1)||0),e1=px(st[1].at[0]||0),rr=(e0+Math.max(e0,e1))/2,pts=[];for(let y=r.y+((oy%H)-H)%H+H/2;y<r.y+r.h+H;y+=H)for(let x=r.x+((ox%W)-W)%W+W/2;x<r.x+r.w+W;x+=W)if(x-rr>=r.x-.01&&x+rr<=r.x+r.w+.01&&y-rr>=r.y-.01&&y+rr<=r.y+r.h+.01)pts.push([x,y]);if(pts.length>20000)return say('너무 촘촘한 점 배경');if(pts.length)shapes.push({t:'dots',r:rr,fill:a.c,at:pts});return}
    const dir=/^(to |[-\d.]+deg)/.test(part[0])?part.shift():'to bottom',vert=/to (bottom|top)$|^(0|180)deg/.test(dir),horiz=/to (right|left)$|^(90|270)deg/.test(dir);if(!vert&&!horiz)return say('기울어진 번짐 배경');const full=vert?H:W,st=[];for(const x of part){const k=stop(x);if(!k)return say('번짐 배경');for(const a of k.at.length?k.at:[null])st.push({c:k.c,p:a==null?null:len(a,full)})}
    if(!st.length)return;if(st[0].p==null)st[0].p=0;if(st.at(-1).p==null)st.at(-1).p=full;if(st.some(x=>x.p==null))return say('번짐 배경');for(let k=1;k<st.length;k++)st[k].p=Math.max(st[k].p,st[k-1].p);const flip=/to (top|left)$|^(0|270)deg/.test(dir),bands=[];
    for(let k=0;k<st.length-1;k++)if(st[k+1].p-st[k].p>.001){if(st[k].c!==st[k+1].c)return say('번짐 배경');if(st[k].c)bands.push([st[k].p,st[k+1].p,st[k].c])}const step=m[1]?st.at(-1).p:full;if(!(step>.3))return say('번짐 배경');const start=m[1]?0:vert?oy:ox,end=vert?r.h:r.w;let count=0;
    for(let q=((start%step)-step)%step;q<end;q+=step)for(const [a,b,k] of bands){const lo=Math.max(0,flip?q+step-b:q+a),hi=Math.min(end,flip?q+step-a:q+b);if(hi-lo<.005||++count>2000)continue;shapes.push(vert?{t:'rect',x:r.x,y:r.y+lo,w:r.w,h:hi-lo,fill:k}:{t:'rect',x:r.x+lo,y:r.y,w:hi-lo,h:r.h,fill:k})}})};
  const drawing=(e,r)=>{const PROPS=['fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','fill-rule','opacity','fill-opacity','stroke-opacity','font-size','font-weight','text-anchor'],k=e.cloneNode(true),from=[e,...e.querySelectorAll('*')],to=[k,...k.querySelectorAll('*')];if(e.querySelector('text'))say('그림 안의 글자(기기 글꼴로 인쇄)');
   to.forEach((x,i)=>{const c=cs(from[i]);for(const a of [...x.attributes])if(/^(class|style|id|xmlns.*|data-.*|aria-.*|role|width|height|x|y)$/i.test(a.name)&&(x===k||!/^(width|height|x|y)$/i.test(a.name)))x.removeAttribute(a.name);for(const p of PROPS){let v=c.getPropertyValue(p);if(!v||x===k&&p==='opacity')continue;if(p==='fill'||p==='stroke')v=v==='none'?'none':color(v)||'none';else if(/width|size/.test(p)&&/px$/.test(v))v=String(parseFloat(v)*kc/(25.4/96));x.setAttribute(p,v)}});
   const vb=e.getAttribute('viewBox')||'0 0 '+(e.getAttribute('width')||24)+' '+(e.getAttribute('height')||24),attr=[...k.attributes].filter(a=>PROPS.includes(a.name)).map(a=>a.name+'="'+a.value.replace(/[<>"&]/g,'')+'"').join(' '),ser=new XMLSerializer();shapes.push({t:'svg',...r,head:'viewBox="'+vb.replace(/[^\d.\s,-]/g,'')+'" '+attr,body:[...k.children].map(x=>ser.serializeToString(x).replace(/ xmlns(:\w+)?="[^"]*"/g,'')).join('')})};
  for(const e of all){if(e.localName==='br'||hidden(e,page)||e!==page&&isSample(e))continue;const c=cs(e),r=rel(rect(e));if(c.transform!=='none'&&!/^matrix\(1, 0, 0, 1,/.test(c.transform)){say('회전·확대한 요소');continue}
   if(e.localName==='svg'){if(r.w>0&&r.h>0)drawing(e,r);continue}
   if(e.localName==='img'){if(e.getAttribute('src'))images.push({...r,src:e.getAttribute('src').replace(/\s+/g,'')});continue}
   if(r.w>0&&r.h>0&&c.display!=='contents')paint(e,c,r)}
  /* --- printed words --- */
  for(const node of fixedWords(page)){const e=node.parentElement;if(hidden(e,page)||strict&&e.closest('[data-pa-field]')||e.closest('input,textarea'))continue;let bad=false;for(let x=e;x&&x!==page;x=x.parentElement){const c=cs(x);if(c.transform!=='none'&&!/^matrix\(1, 0, 0, 1,/.test(c.transform)||c.writingMode!=='horizontal-tb')bad=true}if(bad){say('회전·세로쓰기 글자');continue}
   const l=lines(node);if(!l.length)continue;const t=type(e),up=s=>t.up?s.toUpperCase():s,step=l.length>1?(l.at(-1).y-l[0].y)/(l.length-1):t.line;texts.push({x:Math.min(...l.map(q=>q.x))-o.x,r:Math.max(...l.map(q=>q.r))-o.x,cy:l[0].y+l[0].h/2-o.y,n:l.length,...t,line:Math.max(2,step),text:l.map(q=>up(q.text.trim())).join('\n')})}
  /* --- ::before / ::after are read last: they are made real one at a time, so no rule sees a changed document --- */
  for(const e of all){if(hidden(e,page)||e.localName==='svg')continue;for(const w2 of ['::before','::after']){const c=w.getComputedStyle(e,w2);if(!c.content||/^(none|normal)$/.test(c.content)||c.display==='none')continue;const txt=/^"(.*)"$/s.exec(c.content);if(!txt){say('자동 번호·그림 꾸밈(::before, ::after)');continue}
    const s=d.createElement('span');for(const p of c)s.style.setProperty(p,c.getPropertyValue(p));s.textContent=txt[1].replace(/\\"/g,'"');const off=d.createElement('style');off.textContent='[data-pa-x]'+w2+'{content:none!important}';d.head.append(off);e.setAttribute('data-pa-x','');w2==='::before'?e.prepend(s):e.append(s);
    const r=rel(rect(s)),q=cs(s);if(!isSample(e)){if(r.w>0&&r.h>0)paint(s,q,r);const l=s.firstChild&&s.textContent.trim()?lines(s.firstChild):[];if(l.length){const t=type(s);texts.push({x:l[0].x-o.x,r:l[0].r-o.x,cy:l[0].y+l[0].h/2-o.y,n:l.length,...t,text:l.map(z=>z.text.trim()).join('\n')})}}s.remove();e.removeAttribute('data-pa-x');off.remove()}}
  const c=cs(page);return {w:o.w,h:want?want[1]:o.h,name:(page.getAttribute('data-pa-page-name')||page.querySelector('h1,h2,.sheet-title,.page-title')?.textContent||'').trim().replace(/\s+/g,' ').slice(0,40),background:color(c.backgroundColor),shapes,texts,images,fields}});

 /* words get a little room on their open side, never past the printed area */
 for(const p of model){const xs=[...p.shapes.filter(s=>s.t!=='dots').flatMap(s=>s.t==='line'?[s.x1,s.x2]:[s.x,s.x+s.w]),...p.texts.flatMap(t=>[t.x,t.r]),...p.fields.flatMap(q=>[q.x,q.x+q.w])],L=Math.min(...xs),R=Math.max(...xs);
  p.texts=p.texts.map(t=>{const width=t.r-t.x,room=.8+width*.06;let x=t.x,r=t.r,align='left';if(t.align==='center'){align='center';const k=Math.min(room,x-L,R-r);x-=k;r+=k}else if(t.align==='right'||R-r<room&&x-L>room){align='right';x=Math.max(L,x-room);if(R-r<.35)r=R}else r=Math.min(R,r+room);const {r:_,cy,n,up,...rest}=t;return {...rest,align,x,w:r-x,y:cy-t.line/2,h:n*t.line+.03}})}
 return {pages:model,note,fonts:[...fonts.values()]}}

/* the strongest colour of the form becomes the page's accent colour */
function accent(pages){const c=new Map();for(const p of pages)for(const x of [...p.texts.map(t=>t.color),...p.shapes.map(s=>s.stroke||s.fill)])if(/^#[0-9a-f]{6}$/.test(x||'')){const v=[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));if(Math.max(...v)-Math.min(...v)>50)c.set(x,(c.get(x)||0)+1)}return [...c].sort((a,b)=>b[1]-a[1])[0]?.[0]||'#315f8c'}

/* long sample lines: the box keeps its size, so a sample that is too wide is set a little smaller, or reported */
function fitSamples(pages,note){const c=document.createElement('canvas').getContext('2d'),stack=k=>root.NBMood?.fonts?.[k]||'sans-serif';for(const p of pages)for(const q of p.fields){if(!q.sample)continue;const wide=()=>{c.font=q.font*10+'px '+stack(q.family);if('letterSpacing' in c)c.letterSpacing=(q.tracking||0)*10+'px';return Math.max(...q.sample.split('\n').map(l=>c.measureText(l).width/10))};let k=wide();if(q.lines===1&&k>q.w-.1||q.lines>1&&k>q.w-.1&&q.sample.split('\n').length>q.lines*.55){const s=Math.max(.78,(q.w-.15)/k);if(s<1){q.sampleFont=Math.round(q.font*s*100)/100;note.set('칸보다 긴 예시 글(예시만 작게)',(note.get('칸보다 긴 예시 글(예시만 작게)')||0)+1)}}}}

/* file text → {ok, model, report}. Throws only for files that are not a printable form. opts: {name, sha256, mono} */
async function read(text,opts={}){if(String(text).length>MAX)throw Error('HTML 파일이 너무 큽니다 (4MB 이하).');const src=clean(String(text));src.bodyClass='';
 if(opts.mono){const m=/body\.([\w-]*(?:bw|mono|grayscale)[\w-]*)/i.exec(src.css);if(m)src.bodyClass=m[1]}
 const f=await frame(src);try{const r=measure(f,src,opts),model={title:(src.info.name||src.title||String(opts.name||'').replace(/\.html?$/i,'')||'인쇄 서식').slice(0,80),source:{file:String(opts.name||'').slice(0,240),sha256:opts.sha256||null},pages:r.pages,accent:accent(r.pages)};
  if(!model.pages.some(p=>p.shapes.length||p.texts.length))throw Error('인쇄할 내용을 찾지 못했습니다.');fitSamples(model.pages,r.note);
  const m=F().margins(model.pages),fields=model.pages.flatMap((p,i)=>p.fields.map(q=>({page:i+1,name:q.name,kind:q.kind,lines:q.lines})));
  return {ok:true,model,report:{paper:F().paper(model.pages[0].w,model.pages[0].h),pages:model.pages.length,margins:m,holes:F().holesClear(m),fields,fonts:r.fonts,lost:[...r.note].map(([what,count])=>({what,count})),scripts:src.rep.scripts,scriptDraws:src.rep.scriptDraws,external:[...new Set(src.rep.external)],externalImages:src.rep.images,dropped:src.rep.dropped,unknownClasses:src.unknown||[],tailwind:src.rep.tailwind,info:src.info,ownMono:src.bodyClass||null}}}
 finally{f.remove()}}
/* a quick look at the text, before anything is measured */
const looksLikeForm=text=>/data-pa-page|@page\b[^{]*\{[^}]*size\s*:/i.test(String(text));
root.PAFormReader={read,looksLikeForm,clean,utility};
})(window);
