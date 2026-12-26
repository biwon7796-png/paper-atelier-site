/* PA-MOBILE-PDF-OUTPUT-SAFETY-01 — PDF file on Android, made from the finished pages of the existing typesetting engine.
   Why: the Android print screen picks its own paper (the trim size is lost) and draws the page after print() has returned.
   How: every page is drawn by the browser itself, alone, at its real size (300 dpi, no screen scroll or zoom involved) and
   placed 1:1 on a PDF page of the trim size. An invisible text layer keeps the words searchable. Nothing of the app's screen
   is in the picture. Computers keep the browser's own print (vector text).
   PA-MOBILE-PDF-RENDER-FINAL-FIX-01: a picture (SVG) loads the fonts inside it on its own, later, and nobody can tell when; on a
   real phone they never arrived. So the picture now only holds lines, colours and images, and the letters are written on top
   with the fonts of this page, which are known to be loaded. Every letter is still checked on the finished pixels. */
(function(root){
'use strict';
const D=root.document,DPI=300,PT=72/25.4;
const mobile=()=>{const n=root.navigator||{},u=n.userAgent||'';return !!(n.userAgentData&&n.userAgentData.mobile&&/Android/i.test(n.userAgentData.platform||u))||/Android/i.test(u)||/X11; Linux/.test(u)&&n.maxTouchPoints>1&&!!root.matchMedia&&root.matchMedia('(pointer:coarse)').matches};
const enc=s=>new TextEncoder().encode(s),num=n=>String(+n.toFixed(3));
const hex=s=>{let o='';for(let i=0;i<s.length;i++)o+=s.charCodeAt(i).toString(16).padStart(4,'0');return o};

/* ---------------- PDF file ---------------- */
const FONT='AAEAAAAKAIAAAwAgT1MvMkT/RHgAAAEoAAAAYGNtYXAADABzAAABkAAAADRnbHlmAAAAAAAAAcwAAAABaGVhZCQVDOAAAACsAAAANmhoZWEDIgEuAAAA5AAAACRobXR4AfQAAAAAAYgAAAAGbG9jYQAAAAAAAAHEAAAABm1heHAAAwACAAABCAAAACBuYW1l+AQo2AAAAdAAAACTcG9zdAADAAAAAAJkAAAAIAABAAAAAQAA2RelG18PPPUAAwPoAAAAAOJ/ZgAAAAAA4n9mAAAAAAAAAAAAAAAAAwACAAAAAAAAAAEAAAMg/zgAAAH0AAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAEAAAACAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAwH0AZAABQAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAPz8/PwAAACAAIAMgAAAAAAMgAMgAAAAAAAAAAAAAAAAAAAAgAAAB9AAAAAAAAAAAAAIAAAADAAAAFAADAAEAAAAUAAQAIAAAAAQABAABAAAAIP//AAAAIP///+EAAQAAAAAAAAAAAAAAAAAAAAAAAAAGAE4AAQAAAAAAAQAQAAAAAQAAAAAAAgAHABAAAQAAAAAABgAQAAAAAwABBAkAAQAgABcAAwABBAkAAgAOADcAAwABBAkABgAgABdQYXBlckF0ZWxpZXJUZXh0UmVndWxhcgBQAGEAcABlAHIAQQB0AGUAbABpAGUAcgBUAGUAeAB0AFIAZQBnAHUAbABhAHIAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';
async function deflate(chunks){const c=new CompressionStream('deflate'),w=c.writable.getWriter(),out=new Response(c.readable).arrayBuffer();for(const x of chunks)await w.write(x);await w.close();return new Uint8Array(await out)}
class Pdf{
 constructor(){this.parts=[enc('%PDF-1.5\n'),new Uint8Array([37,226,227,207,211,10])];this.size=15;this.at=[0];this.pages=[];this.n=0}
 reserve(){this.at.push(0);return ++this.n}
 /* finished objects go into Blobs, so a long book does not stay in script memory */
 put(id,...body){this.at[id]=this.size;const b=new Blob([enc(id+' 0 obj\n'),...body.map(x=>typeof x==='string'?enc(x):x),enc('\nendobj\n')]);this.parts.push(b);this.size+=b.size;return id}
 obj(...body){return this.put(this.reserve(),...body)}
 stream(dict,data){return this.obj('<< '+dict+' /Length '+data.length+' >>\nstream\n',data,'\nendstream')}
 async textFont(){const f=Uint8Array.from(atob(FONT),c=>c.charCodeAt(0)),map=new Uint8Array(131072);for(let i=1;i<map.length;i+=2)map[i]=1;
  const file=this.stream('/Length1 '+f.length,f),gid=this.stream('/Filter /FlateDecode',await deflate([map]));let cm='/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def /CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange\n';
  for(let i=0;i<256;i+=64){cm+='64 beginbfrange\n';for(let k=i;k<i+64;k++){const h=k.toString(16).padStart(2,'0');cm+='<'+h+'00> <'+h+'FF> <'+h+'00>\n'}cm+='endbfrange\n'}cm+='endcmap CMapName currentdict /CMap defineresource pop end end';
  const uni=this.stream('/Filter /FlateDecode',await deflate([enc(cm)])),desc=this.obj('<< /Type /FontDescriptor /FontName /PaperAtelierText /Flags 5 /FontBBox [0 -200 500 800] /ItalicAngle 0 /Ascent 800 /Descent -200 /CapHeight 700 /StemV 80 /FontFile2 '+file+' 0 R >>');
  const cid=this.obj('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /PaperAtelierText /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+desc+' 0 R /DW 500 /CIDToGIDMap '+gid+' 0 R >>');
  this.font=this.obj('<< /Type /Font /Subtype /Type0 /BaseFont /PaperAtelierText /Encoding /Identity-H /DescendantFonts ['+cid+' 0 R] /ToUnicode '+uni+' 0 R >>')}
 page(p){const im=this.stream('/Type /XObject /Subtype /Image /Width '+p.w+' /Height '+p.h+' /BitsPerComponent 8 '+p.dict,p.data),c=this.stream('/Filter /FlateDecode',p.content),ann=p.links.map(l=>this.obj('<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect ['+l.rect.map(num).join(' ')+'] '+(l.page!=null?'/Dest ['+this.ids[l.page]+' 0 R /Fit]':'/A << /S /URI /URI ('+l.url.replace(/[\\()]/g,'\\$&')+') >>')+' >>'));
  const box=a=>'['+a.map(num).join(' ')+']';this.put(this.ids[this.pages.length],'<< /Type /Page /Parent '+this.root+' 0 R /MediaBox '+box([0,0,p.pw,p.ph])+' /BleedBox '+box([0,0,p.pw,p.ph])+' /TrimBox '+box([p.bleed,p.bleed,p.pw-p.bleed,p.ph-p.bleed])+' /Resources << /XObject << /Im0 '+im+' 0 R >> /Font << /F0 '+this.font+' 0 R >> >> /Contents '+c+' 0 R'+(ann.length?' /Annots ['+ann.map(a=>a+' 0 R').join(' ')+']':'')+' >>');this.pages.push(1)}
 async start(count){this.root=this.reserve();this.ids=Array.from({length:count},()=>this.reserve());await this.textFont()}
 finish(title){if(this.pages.length!==this.ids.length)throw Error('PDF 쪽수가 조판 쪽수와 다릅니다.');this.put(this.root,'<< /Type /Pages /Count '+this.ids.length+' /Kids ['+this.ids.map(i=>i+' 0 R').join(' ')+'] >>');const cat=this.obj('<< /Type /Catalog /Pages '+this.root+' 0 R /ViewerPreferences << /DisplayDocTitle true /PrintScaling /None >> >>'),info=this.obj('<< /Title <FEFF'+hex(title||'')+'> /Producer (Paper Atelier) >>'),x=this.size;
  this.parts.push(enc('xref\n0 '+(this.n+1)+'\n0000000000 65535 f \n'+this.at.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+(this.n+1)+' /Root '+cat+' 0 R /Info '+info+' 0 R >>\nstartxref\n'+x+'\n%%EOF\n'));return new Blob(this.parts,{type:'application/pdf'})}
}

/* ---------------- one page → picture ---------------- */
const small=new Map();
async function toData(url){if(/^data:/.test(url))return url;if(small.has(url))return small.get(url);const r=await fetch(url);if(!r.ok)throw Error('불러오지 못한 파일: '+url);const b=await r.blob(),d=await new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>no(f.error);f.readAsDataURL(b)});if(b.size<400000)small.set(url,d);return d}
const URLS=/url\(\s*(["']?)(.*?)\1\s*\)/g;
async function inlineUrls(text,base){const found=[...text.matchAll(URLS)].map(m=>m[2]).filter(u=>u&&u[0]!=='#'&&!/^data:/.test(u));for(const u of new Set(found))text=text.split(u).join(await toData(new URL(u,base).href));return text}
/* only the rules that touch these pages; media rules count as the screen sees them now, which is what the pages were set with */
async function pageCss(host){const out=[],fonts=[];
 const walk=async(rules,base)=>{for(const r of rules){if(r instanceof CSSFontFaceRule){fonts.push({rule:r,base});continue}
  if(root.CSSMediaRule&&r instanceof CSSMediaRule){if(root.matchMedia(r.conditionText).matches)await walk(r.cssRules,base);continue}
  if(root.CSSSupportsRule&&r instanceof CSSSupportsRule){if(CSS.supports(r.conditionText))await walk(r.cssRules,base);continue}
  if(!(r instanceof CSSStyleRule))continue;let hit=/(^|[\s,])(:root|html|body)\b/.test(r.selectorText);if(!hit)try{hit=!!host.querySelector(r.selectorText.replace(/::?(before|after|marker|first-letter|first-line)/g,'').replace(/(^|,)\s*(?=,|$)/g,'$1*'))}catch{hit=true}
  if(hit)out.push(await inlineUrls(r.cssText,base))}};
 for(const s of D.styleSheets){let rules;try{rules=s.cssRules}catch{continue}if(s.media&&s.media.mediaText&&!root.matchMedia(s.media.mediaText).matches)continue;await walk(rules,s.href||root.location.href)}
 return {css:out.join('\n'),fonts:fonts.map(({rule,base})=>{const g=k=>rule.style.getPropertyValue(k),src=/url\(["']?([^"')]+)["']?\)/.exec(g('src'));return src&&{family:g('font-family').replace(/["']/g,'').trim().toLowerCase(),url:new URL(src[1],base).href,ranges:g('unicode-range').split(',').map(t=>{const m=/U\+([0-9A-F?]+)(?:-([0-9A-F]+))?/i.exec(t);return m&&[parseInt(m[1].replace(/\?/g,'0'),16),parseInt(m[2]||m[1].replace(/\?/g,'F'),16)]}).filter(Boolean),head:'@font-face{font-family:'+g('font-family')+';font-weight:'+(g('font-weight')||'normal')+';font-style:'+(g('font-style')||'normal')+(g('unicode-range')?';unicode-range:'+g('unicode-range'):'')+';src:url('}}).filter(Boolean)}}
async function fontCss(page,fonts){const chars=new Set([32]),fams=new Set();for(const e of [page,...page.querySelectorAll('*')])for(const ps of [null,'::before','::after','::marker']){const s=root.getComputedStyle(e,ps);if(ps&&(!s.content||s.content==='none'||s.content==='normal')&&ps!=='::marker')continue;for(const f of s.fontFamily.split(','))fams.add(f.replace(/["']/g,'').trim().toLowerCase());if(ps)for(const c of s.content+'0123456789.')chars.add(c.codePointAt(0))}
 for(const c of page.textContent+page.textContent.toUpperCase())chars.add(c.codePointAt(0));const list=[...chars];let css='';
 for(const f of fonts)if(fams.has(f.family)&&(!f.ranges.length||f.ranges.some(([a,b])=>list.some(c=>c>=a&&c<=b))))css+=f.head+await toData(f.url)+')}\n';return css}
const WAIT={canvas:5000,picture:20000};
async function picture(page,mm,style,missing,marks,way){const {copy,inked}=way==='canvas'?split(page):{copy:page.cloneNode(true),inked:[]};copy.style.boxShadow='none';copy.style.margin='0';let photo=false;
 for(const i of copy.querySelectorAll('img')){try{i.src=await toData(i.currentSrc||i.src);i.removeAttribute('srcset');i.removeAttribute('loading');if(!/^data:image\/svg/.test(i.src))photo=true}catch{missing.push(i.alt||'그림')}}
 for(const i of copy.querySelectorAll('image')){const u=i.getAttribute('href')||i.getAttributeNS('http://www.w3.org/1999/xlink','href');if(u)try{i.setAttribute('href',await toData(new URL(u,root.location.href).href));photo=true}catch{missing.push('그림')}}
 for(const e of [copy,...copy.querySelectorAll('[style*="url("]')])if(/url\(/.test(e.getAttribute('style')||''))try{e.setAttribute('style',(await inlineUrls(e.getAttribute('style').replace(/&quot;/g,'"'),root.location.href)).replace(/url\("([^"]*)"\)/g,"url('$1')"));photo=photo||/url\(.data:image\/(?!svg)/.test(e.getAttribute('style'))}catch{missing.push('배경 그림')}
 const body=D.createElement('body');body.className=D.body.className.split(/\s+/).filter(c=>/^ed-/.test(c)&&c!=='ed-printing').join(' ');body.setAttribute('style','margin:0!important;padding:0!important;background:none!important;overflow:visible!important;min-height:0!important;height:auto!important');body.append(copy);
 const w=Math.round(mm.w/25.4*DPI),h=Math.round(mm.h/25.4*DPI),px=v=>v/25.4*96,css=(style.css+'\n'+(way==='canvas'&&inked.all?'':await fontCss(page,style.fonts))).replace(/&/g,'&amp;').replace(/</g,'&lt;');
 const svg='<svg xmlns="http://www.w3.org/2000/svg" lang="'+(D.documentElement.lang||'ko')+'" width="'+w+'" height="'+h+'" viewBox="0 0 '+px(mm.w)+' '+px(mm.h)+'" preserveAspectRatio="none"><style>'+css+'</style><foreignObject x="0" y="0" width="'+(px(mm.w)+1)+'" height="'+(px(mm.h)+1)+'">'+new XMLSerializer().serializeToString(body)+'</foreignObject></svg>';
 const img=new Image();img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);try{await img.decode()}catch{throw Error('쪽을 그리지 못했습니다.')}
 const cv=D.createElement('canvas');cv.width=w;cv.height=h;const cx=cv.getContext('2d',{willReadFrequently:true});if(!cx)throw Error('메모리가 부족합니다.');
 /* fonts inside the picture get ready a moment after decode(); until then letters are simply absent. So look at the pixels:
    draw again until every letter has ink and two draws in a row are the same. No guessing with a fixed delay. */
 try{let before=null,lost=marks;const end=Date.now()+WAIT[way];for(;;){cx.setTransform(1,0,0,1,0,0);cx.globalAlpha=1;cx.fillStyle='#fff';cx.fillRect(0,0,w,h);cx.drawImage(img,0,0,w,h);if(inked.length)write(cx,inked,w/px0(mm.w),h/px0(mm.h));const px=new Uint32Array(cx.getImageData(0,0,w,h).data.buffer);lost=unseen(px,w,h,marks,w/px0(mm.w));let sum=0;for(let i=0;i<px.length;i+=3)sum=(Math.imul(sum,31)+px[i])|0;
   if(!lost.length&&sum===before)break;before=sum;if(Date.now()>end)throw Object.assign(Error(lost.length?'글자가 그려지지 않은 쪽이 있어 PDF를 만들지 않았습니다. (‘'+lost.slice(0,8).map(m=>m.c).join('')+'’)':'쪽 그림이 완성되지 않았습니다.'),{undrawn:true});await new Promise(r=>setTimeout(r,40))}
  return {w,h,...await pack(cv,cx,photo)}}finally{cv.width=cv.height=1}}
const px0=v=>v/25.4*96,SVGNS='http://www.w3.org/2000/svg';
const WM=v=>/^vertical/.test(v),still=c=>c.transform!=='none'||c.rotate!=='none'&&c.rotate!==undefined||c.scale!=='none'&&c.scale!==undefined||c.translate!=='none'&&c.translate!==undefined;
/* A page in two layers. copy: boxes, lines, colours and images, every box nailed to the place the typesetting gave it, so nothing
   moves when the picture has no fonts. inked: the letters, word by word, with font, colour and place, to be written on top. */
function split(page){const all=[page,...page.querySelectorAll('*')],copy=page.cloneNode(true),twin=new Map([copy,...copy.querySelectorAll('*')].map((c,i)=>[all[i],c])),cs=new Map(all.map(e=>[e,root.getComputedStyle(e)])),inked=[];inked.all=true;
 const html=e=>e.namespaceURI!==SVGNS&&!(e.parentElement&&e.parentElement.closest('svg')),val=(e,k)=>cs.get(e)[k];
 /* measured without rotation and scale; those are put back as a matrix */
 const turned=all.filter(e=>html(e)&&still(cs.get(e))),spin=new Map(turned.map(e=>[e,{t:val(e,'transform'),o:val(e,'transformOrigin').split(' ').map(parseFloat),only:(val(e,'rotate')||'none')==='none'&&(val(e,'scale')||'none')==='none'&&(val(e,'translate')||'none')==='none'}])),old=turned.map(e=>e.getAttribute('style'));
 try{for(const e of turned)e.style.setProperty('transform','none','important');
  const at=page.getBoundingClientRect(),box=new Map(all.filter(html).map(e=>[e,e.getBoundingClientRect()])),looks=new Map();
  const look=e=>{if(looks.has(e))return looks.get(e);const c=cs.get(e),svg=e.namespaceURI===SVGNS;let alpha=1,flat=!(parseFloat(c.webkitTextStrokeWidth)>0)&&!(svg&&c.stroke!=='none')&&(!WM(c.writingMode)||c.writingMode==='vertical-rl'&&!svg),line=null,mx=new DOMMatrix();
   for(let a=e;a;a=a===page?null:a.parentElement){const k=cs.get(a);alpha*=+k.opacity;if(k.mixBlendMode!=='normal'||k.clipPath!=='none'||k.filter!=='none')flat=false;if(!line&&/underline|line-through/.test(k.textDecorationLine))line={u:/underline/.test(k.textDecorationLine),s:/line-through/.test(k.textDecorationLine),c:k.textDecorationColor,w:parseFloat(k.textDecorationThickness)||0,o:parseFloat(k.textUnderlineOffset)||0};
    const p=spin.get(a);if(p){if(!p.only)flat=false;else{const r=box.get(a),x=r.left-at.left+p.o[0],y=r.top-at.top+p.o[1];mx=new DOMMatrix().translate(x,y).multiply(new DOMMatrix(p.t)).translate(-x,-y).multiply(mx)}}}
   let zoom=1;if(svg&&e.getScreenCTM){const m=e.getScreenCTM();if(m)zoom=m.d;if(!m||Math.abs(m.b)>1e-4||Math.abs(m.c)>1e-4)flat=false}
   let shadow=null;if(c.textShadow!=='none'){const m=/^(rgba?\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px$/.exec(c.textShadow);if(m)shadow={c:m[1],x:+m[2],y:+m[3],b:+m[4]};else flat=false}
   const v={flat,alpha,line,shadow,mx,tall:WM(c.writingMode),font:c.fontStyle+' '+c.fontWeight+' '+parseFloat(c.fontSize)*zoom+'px '+c.fontFamily,size:parseFloat(c.fontSize)*zoom,color:svg?c.fill:c.webkitTextFillColor||c.color,space:c.letterSpacing==='normal'?'0px':parseFloat(c.letterSpacing)*zoom+'px',dir:c.direction,upper:c.textTransform,num:c.fontVariantNumeric,feat:c.fontFeatureSettings,kern:c.fontKerning,hidden:c.visibility==='hidden'};looks.set(e,v);return v};
  const runs=new Map(),w=D.createTreeWalker(page,NodeFilter.SHOW_TEXT);let t;
  while((t=w.nextNode())){const e=t.parentElement;if(!t.data.trim()||e.closest('style,script,title,desc'))continue;const v=look(e);if(v.hidden||!v.alpha)continue;if(!runs.has(e))runs.set(e,[]);runs.get(e).push(...(v.tall?tallRuns(t):wordRuns(t)))}
  const keep=new Set();
  for(const [e,list] of runs){const v=look(e);let on=v.flat;
   /* words cut off by a box stay in the picture, which knows how to cut them */
   for(let a=e;on&&a;a=a===page?null:a.parentElement)if(val(a,'overflow')!=='visible'&&(box.has(a)||a===e.closest('svg'))){const q=a.getBoundingClientRect();on=list.every(x=>x.l>=q.left-1&&x.e<=q.right+1&&x.top>=q.top-1&&x.top+x.h<=q.bottom+1)}
   if(!on){inked.all=false;let a=e;while(html(a)&&a!==page&&/^inline/.test(val(a,'display')))a=a.parentElement;keep.add(a);if(!html(a))for(let q=a;q;q=q.parentElement)if(q.localName==='svg'){keep.add(q);break}}else e.inkOn=1;
   const case_=x=>v.upper==='uppercase'?x.toUpperCase():v.upper==='lowercase'?x.toLowerCase():x;for(const q of list)inked.push({e,v,s:case_(q.s),up:q.up,ko:q.ko,x:q.l-at.left,y:q.top-at.top,w:q.e-q.l,h:q.h})}
  const kept=e=>{for(let a=e;a&&a!==page.parentElement;a=a.parentElement)if(keep.has(a))return a;return null},stay=new Map(all.map(e=>[e,kept(e)])),out=inked.filter(q=>!(stay.get(q.e)&&html(stay.get(q.e)))&&look(q.e).flat&&q.e.inkOn);out.all=inked.all;for(const e of all)delete e.inkOn;
  const on=new Set(out.map(q=>q.e)),px=v=>v+'px';
  for(const e of all){const c=twin.get(e),k=cs.get(e),set=(n,v)=>c.style.setProperty(n,v,'important');
   if(!html(e)){/* inside a drawing only the letters go */if(runs.has(e))e.namespaceURI===SVGNS?set('fill-opacity',on.has(e)?'0':k.fillOpacity):set('-webkit-text-fill-color',on.has(e)?'transparent':k.webkitTextFillColor);continue}
   if(e===page)continue;const up=e.parentElement,hold=stay.get(up);if(hold&&html(hold))continue;
   if(k.display==='none'||k.display==='contents')continue;if(k.display==='list-item'&&k.listStyleType!=='none')throw Object.assign(Error('쪽 그림이 완성되지 않았습니다.'),{undrawn:true});
   const b=box.get(e),pb=box.get(up),pk=cs.get(up),cell=/^table-(?!caption)/.test(k.display);set('box-sizing','border-box');
   if(cell){if(/^table-(cell|row)$/.test(k.display)){set('height',px(b.height));if(k.display==='table-cell'){set('width',px(b.width));set('position','relative')}}continue}
   const many=k.display==='inline'?[...e.getClientRects()].filter(r=>r.width>0):[b],put=(n,r)=>{for(const [a,v] of [['position','absolute'],['inset','auto'],['left',px(r.left-pb.left-parseFloat(pk.borderLeftWidth))],['top',px(r.top-pb.top-parseFloat(pk.borderTopWidth))],['width',px(r.width)],['height',px(r.height)],['min-width','0'],['min-height','0'],['max-width','none'],['max-height','none'],['margin','0'],['float','none'],['box-sizing','border-box']])n.style.setProperty(a,v,'important');if(k.display==='table'||k.display==='inline-table')n.style.setProperty('table-layout','fixed','important');else if(!(stay.get(e)===e))n.style.setProperty('display','block','important')};
   put(c,many[0]||b);for(const r of many.slice(1)){const n=c.cloneNode(false);n.removeAttribute('id');put(n,r);c.after(n)}
   if(k.position==='static'&&k.zIndex==='auto')set('z-index','auto')}
  /* the letters themselves leave the copy, so they cannot push anything */
  for(const e of on)if(html(e))for(const n of [...twin.get(e).childNodes])if(n.nodeType===3)n.remove();
  return {copy,inked:out}}
 finally{turned.forEach((e,i)=>old[i]==null?e.removeAttribute('style'):e.setAttribute('style',old[i]))}}
/* vertical writing: Korean and Chinese letters stand, Latin words and numbers lie on their side */
function tallRuns(t){const out=[],r=D.createRange();let i=0;for(const c of clusters(t.data)){r.setStart(t,i);r.setEnd(t,i+=c.length);if(!c.trim())continue;const b=r.getBoundingClientRect();if(!b.height)continue;const up=/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60]/.test(c),q=out[out.length-1];if(!up&&q&&!q.up&&Math.abs(q.top+q.h-b.top)<.6&&Math.abs(q.l-b.left)<1){q.s+=c;q.h+=b.height;continue}out.push({s:c,up,l:b.left,e:b.right,top:b.top,h:b.height})}return out}
/* a mark takes its Korean shape from the Korean before it; the spaces keep that letter out of the picture (plain spaces would cut the two apart) */
const BEFORE='가\u00a0\u00a0\u00a0';
function write(cx,list,kx,ky){let last=null;const cv=cx.canvas;cv.lang=D.documentElement.lang||'ko';if('lang' in cx)cx.lang=cv.lang;cx.textBaseline='alphabetic';cx.textAlign='left';
 for(const q of list){const v=q.v;if(v!==last){last=v;cv.style.fontVariantNumeric=v.num;cv.style.fontFeatureSettings=v.feat;cx.font=v.font;cx.letterSpacing=v.space;cx.fontKerning=v.kern;cx.direction=v.dir;cx.fillStyle=v.color;cx.globalAlpha=v.alpha;const d=v.shadow;cx.shadowColor=d?d.c:'transparent';cx.shadowOffsetX=d?d.x*kx:0;cx.shadowOffsetY=d?d.y*ky:0;cx.shadowBlur=d?d.b*kx:0}
  const m=cx.measureText(q.s),lead=q.ko?cx.measureText(BEFORE).width:0,wide=q.ko?cx.measureText(BEFORE+q.s).width-lead:m.width,A=m.fontBoundingBoxAscent,B=m.fontBoundingBoxDescent;cx.setTransform(new DOMMatrix([kx,0,0,ky,0,0]).multiply(v.mx));
  if(v.tall){if(q.up){cx.translate(q.x+q.w/2,Math.round(q.y+v.size*.88));cx.fillText(q.s,-(m.width-parseFloat(v.space))/2,0)}else{cx.translate(q.x+q.w/2,q.y);cx.rotate(Math.PI/2);cx.fillText(q.s,0,(A-B)/2)}continue}
  /* the browser lays lines on whole-pixel font heights; a mark such as · in a justified line has its extra room on both sides */
  const a=Math.round(A),plain=Math.abs(q.h-a-Math.round(B))<.6,s=plain?1:q.h/(A+B),fit=wide>0?q.w/(wide*s):1,near=Math.abs(fit-1)<.2;cx.translate(q.x+(near?0:(q.w-wide*s)/2),plain?Math.round(q.y+a):q.y+A*s);cx.scale(s*(near?fit:1),s);
  if(q.ko){cx.save();cx.beginPath();cx.rect(-v.size*.05,-A*2,wide+v.size*.1,(A+B)*3);cx.clip();cx.fillText(BEFORE+q.s,-lead,0);cx.restore()}else cx.fillText(q.s,0,0);
  if(v.line){const l=v.line,th=l.w||Math.max(1,v.size/18);cx.fillStyle=l.c;if(l.u)cx.fillRect(0,l.o||v.size*.11,wide,th);if(l.s)cx.fillRect(0,-v.size*.28,wide,th);cx.fillStyle=v.color}}
 cx.setTransform(1,0,0,1,0,0);cx.globalAlpha=1;cx.shadowColor='transparent'}
/* letters whose place on the picture is one flat colour */
function unseen(px,w,h,marks,k){return marks.filter(m=>{const x0=Math.max(0,Math.floor(m.x*k)),x1=Math.min(w,Math.ceil((m.x+m.w)*k)),y0=Math.max(0,Math.floor(m.y*k)),y1=Math.min(h,Math.ceil((m.y+m.h)*k));if(x1-x0<3||y1-y0<3)return false;const c=px[y0*w+x0];for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(px[y*w+x]!==c)return false;return true})}
async function pack(cv,cx,photo){const w=cv.width,h=cv.height;
 if(photo||typeof root.CompressionStream!=='function'){const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.95));if(!b||b.type!=='image/jpeg')throw Error('쪽 그림을 저장하지 못했습니다.');return {dict:'/ColorSpace /DeviceRGB /Filter /DCTDecode',data:new Uint8Array(await b.arrayBuffer()),blank:false}}
 const px=cx.getImageData(0,0,w,h).data;let gray=true,blank=true;for(let i=0;i<px.length;i+=4){if(px[i]!==px[i+1]||px[i]!==px[i+2]){gray=false;blank=false;break}if(px[i]!==px[0])blank=false}
 const n=gray?1:3,row=w*n,chunks=[];let prev=new Uint8Array(row),cur=new Uint8Array(row);const step=256;
 for(let y=0;y<h;y+=step){const c=Math.min(step,h-y),o=new Uint8Array(c*(row+1));for(let r=0;r<c;r++){let s=(y+r)*w*4;for(let x=0;x<row;x+=n,s+=4){cur[x]=px[s];if(n===3){cur[x+1]=px[s+1];cur[x+2]=px[s+2]}}let d=r*(row+1);o[d++]=2;for(let x=0;x<row;x++)o[d++]=cur[x]-prev[x];[prev,cur]=[cur,prev]}chunks.push(o)}
 return {dict:'/ColorSpace /Device'+(gray?'Gray':'RGB')+' /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors '+n+' /BitsPerComponent 8 /Columns '+w+' >>',data:await deflate(chunks),blank}}

/* ---------------- searchable text ---------------- */
const RTL=/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/;
const clusters=s=>root.Intl&&Intl.Segmenter?[...new Intl.Segmenter('ko',{granularity:'grapheme'}).segment(s)].map(x=>x.segment):Array.from(s);
/* the words of one text, each in as many pieces as it has lines. ko: a lone mark (— · …) after Korean, which then has its Korean shape */
const MARK=/^[^\p{L}\p{N}]+$/u,KO=/[\uac00-\ud7a3][^\p{L}]*$/u;
function wordRuns(t){const out=[],r=D.createRange();for(const m of t.data.matchAll(/\S+/g)){r.setStart(t,m.index);r.setEnd(t,m.index+m[0].length);const all=[...r.getClientRects()].filter(x=>x.width>0);if(!all.length)continue;
  if(all.every(x=>Math.abs(x.top-all[0].top)<x.height/2)){out.push({s:m[0],ko:MARK.test(m[0])&&KO.test(t.data.slice(0,m.index)),l:Math.min(...all.map(x=>x.left)),e:Math.max(...all.map(x=>x.right)),top:all[0].top,h:all[0].height});continue}
  let i=m.index;const runs=[];for(const c of clusters(m[0])){r.setStart(t,i);r.setEnd(t,i+=c.length);const b=r.getBoundingClientRect(),q=runs[runs.length-1];if(!b.width&&q){q.s+=c;continue}if(q&&Math.abs(q.top-b.top)<b.height/2){q.s+=c;q.l=Math.min(q.l,b.left);q.e=Math.max(q.e,b.right)}else runs.push({s:c,l:b.left,e:b.right,top:b.top,h:b.height})}out.push(...runs)}
 return out}
function words(page){const at=page.getBoundingClientRect(),out=[],w=D.createTreeWalker(page,NodeFilter.SHOW_TEXT);let t;
 while((t=w.nextNode())){if(!t.data.trim()||t.parentElement.closest('style,script,title,desc'))continue;const cs=root.getComputedStyle(t.parentElement);if(cs.visibility==='hidden'||+cs.opacity===0)continue;
  for(const q of wordRuns(t)){const x=q.l-at.left,y=q.top-at.top,p=out[out.length-1];
   /* one word made of several pieces (2026-12-2|5) stays one word */
   if(p&&!RTL.test(p.s+q.s)&&Math.abs(p.x+p.w-x)<.6&&Math.abs(p.y-y)<1&&Math.abs(p.h-q.h)<1){p.s+=q.s;p.w=q.e-at.left-p.x}else out.push({s:q.s,x,w:q.e-q.l,y,h:q.h})}}
 return out}
/* the space goes with its word: some readers (Chrome) skip a piece of only one letter */
function textLayer(list,ph,k){let o='BT 3 Tr\n';for(const q of list){const size=q.h*k,rtl=RTL.test(q.s),s=rtl?clusters(q.s).reverse().join(''):q.s;if(!(size>.5))continue;
  o+=(rtl?'/Span << /ActualText <FEFF'+hex(q.s)+'> >> BDC ':'')+'/F0 '+num(size)+' Tf '+num(q.w*k/(s.length*size*.5)*100)+' Tz 1 0 0 1 '+num(q.x*k)+' '+num(ph-(q.y+q.h*.8)*k)+' Tm <'+hex(s)+(rtl?'> Tj EMC <0020> Tj\n':'0020> Tj\n')}
 return o+'ET\n'}

/* every letter and digit that a reader should see, with its place on the page */
function letters(page){const at=page.getBoundingClientRect(),out=[],w=D.createTreeWalker(page,NodeFilter.SHOW_TEXT),r=D.createRange();let t;
 while((t=w.nextNode())){const e=t.parentElement;if(!t.data.trim()||e.closest('style,script,title,desc'))continue;const cs=root.getComputedStyle(e);if(cs.visibility==='hidden'||+cs.opacity===0||/^(transparent|rgba\(.*, 0\))$/.test(cs.color))continue;
  let l=at.left,tp=at.top,rt=at.right,b=at.bottom;for(let a=e;a&&a!==page;a=a.parentElement)if(root.getComputedStyle(a).overflow!=='visible'){const q=a.getBoundingClientRect();l=Math.max(l,q.left);tp=Math.max(tp,q.top);rt=Math.min(rt,q.right);b=Math.min(b,q.bottom)}
  for(const m of t.data.matchAll(/[\p{L}\p{N}]/gu)){r.setStart(t,m.index);r.setEnd(t,m.index+m[0].length);const q=r.getClientRects()[0];if(q&&q.width>1&&q.left>=l-.5&&q.right<=rt+.5&&q.top>=tp-.5&&q.bottom<=b+.5)out.push({c:m[0],x:q.left-at.left,y:q.top-at.top,w:q.width,h:q.height})}}
 return out}

/* ---------------- the whole book ---------------- */
async function build(els,mm,{title='',bleed=0,onProgress=()=>{},stopped=()=>false,way=''}={}){
 if(!els.length)throw Error('출력할 쪽이 없습니다.');const host=D.createElement('div');host.id='mpHost';host.setAttribute('aria-hidden','true');
 /* its own place, away from the preview: no zoom, no scroll, not affected by the phone's text size setting */
 Object.assign(host.style,{position:'fixed',left:'-30000px',top:'0',width:mm.w+'mm',zoom:'1',transform:'none',pointerEvents:'none'});host.style.setProperty('-webkit-text-size-adjust','100%');host.style.setProperty('text-size-adjust','100%');host.append(...els);D.body.append(host);
 const missing=[],blank=[],k=.75,ways=way?[way]:['canvas','picture'];
 try{const rep=root.NBPrintFidelity?await root.NBPrintFidelity.ready(host,{timeout:30000}):null;if(rep&&rep.timedOut)throw Error('그림이나 글꼴을 다 불러오지 못했습니다. 연결을 확인하고 다시 해 주세요.');
  const fs=new Set([...host.querySelectorAll('*')].map(e=>{const s=root.getComputedStyle(e);return s.fontStyle+' '+s.fontWeight+' 16px '+s.fontFamily}));const text=host.textContent+host.textContent.toUpperCase(),load=l=>Promise.all(l.map(f=>D.fonts.load(f,text).then(()=>null,()=>f))).then(x=>x.filter(Boolean));let late=await load([...fs]);if(late.length)late=await load(late);await D.fonts.ready;
  const style=await pageCss(host),pdf=new Pdf(),pw=mm.w*PT,ph=mm.h*PT;await pdf.start(els.length);const where=new Map();els.forEach((p,i)=>p.querySelectorAll('[id]').forEach(e=>{if(!where.has(e.id))where.set(e.id,i)}));
  for(let i=0;i<els.length;i++){if(stopped())throw Object.assign(Error('취소했습니다.'),{cancelled:true});onProgress(i+1,els.length);await new Promise(r=>setTimeout(r));const p=els[i],box=p.getBoundingClientRect(),list=words(p),marks=letters(p);let im;
   /* one way fails on this device → the other; what worked stays first for the rest of the book */
   for(const w of [...ways]){try{im=await picture(p,mm,style,missing,marks,w);if(w!==ways[0])ways.reverse();break}catch(e){if(!e.undrawn||w===ways[ways.length-1])throw e;missing.length=0}}
   if(im.blank&&(list.length||p.querySelector('img,svg')))blank.push(i+1);
   const links=[...p.querySelectorAll('a[href]')].flatMap(a=>{const h=a.getAttribute('href'),to=h[0]==='#'?where.get(decodeURIComponent(h.slice(1))):null;if(to==null&&!/^https?:/i.test(h))return [];return [...a.getClientRects()].map(b=>({page:to,url:to==null?encodeURI(decodeURI(h)):null,rect:[(b.left-box.left)*k,ph-(b.bottom-box.top)*k,(b.right-box.left)*k,ph-(b.top-box.top)*k]}))});
   pdf.page({...im,pw,ph,bleed:bleed*PT,links,content:await deflate([enc('q '+num(pw)+' 0 0 '+num(ph)+' 0 0 cm /Im0 Do Q\n'+textLayer(list,ph,k))])})}
  if(blank.length)throw Error('비어 보이는 쪽이 있어 PDF를 만들지 않았습니다: '+blank.slice(0,8).join(', ')+'쪽');
  return {blob:pdf.finish(title),pages:els.length,missing,fonts:late.length}}
 finally{host.remove();small.clear()}}

/* ---------------- screen ---------------- */
/* spec: {els,mm:{w,h},title,name,bleed,print} — print() opens the phone's print screen with the same pages */
function open(spec){const el=(t,c,x)=>{const e=D.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e},btn=(t,f,c='')=>{const b=el('button','edu-btn '+c,t);b.type='button';b.onclick=f;return b};
 const d=el('dialog','mp-dlg'),box=el('div','edu-dlgbox'),msg=el('p',null,'쪽을 준비하는 중입니다.'),bar=el('progress'),act=el('div','edu-dlgact'),size=num(spec.mm.w)+'×'+num(spec.mm.h)+'mm';msg.setAttribute('role','status');d.setAttribute('aria-label','PDF 파일 만들기');let stop=false,url='';
 const close=()=>{stop=true;if(d.open)d.close();d.remove();if(url)setTimeout(()=>URL.revokeObjectURL(url),60000)};d.addEventListener('cancel',e=>{e.preventDefault();close()});
 const print=()=>btn('인쇄 창 열기',()=>{close();spec.print()},'ghost');bar.max=spec.els.length;bar.value=0;act.append(btn('취소',close,'ghost'));box.append(el('h2',null,'PDF 파일 만들기'),msg,bar,act);d.append(box);D.body.append(d);d.showModal();
 return build(spec.els.map(e=>e.cloneNode(true)),spec.mm,{title:spec.title,bleed:spec.bleed,stopped:()=>stop,onProgress:(i,n)=>{bar.value=i;msg.textContent='전체 '+n+'쪽 가운데 '+i+'쪽을 만드는 중입니다. 화면을 켜 두세요.'}}).then(r=>{
  if(stop)return null;const file=new File([r.blob],spec.name,{type:'application/pdf'}),data={files:[file],title:spec.name};url=URL.createObjectURL(file);bar.remove();msg.textContent='PDF를 만들었습니다. '+r.pages+'쪽 · '+size+' · '+(file.size/1048576).toFixed(1)+'MB';
  if(r.missing.length)box.insertBefore(el('p','edu-warn','불러오지 못한 그림 '+r.missing.length+'개가 빠져 있습니다.'),act);
  if(r.fonts)box.insertBefore(el('p','edu-warn','책 글꼴 일부를 불러오지 못해 다른 글꼴로 나온 글자가 있을 수 있습니다. 연결을 확인하고 다시 만들어 주세요.'),act);
  box.insertBefore(el('p','edu-muted','글자까지 300dpi 그림으로 담은 파일이며 글자 검색이 됩니다. 인쇄소에 낼 파일은 컴퓨터에서 저장하세요. 인쇄 창은 휴대폰이 고른 용지에 맞춰 크기가 바뀔 수 있습니다.'),act);
  let can=false;try{can=!!(root.navigator.canShare&&root.navigator.canShare(data))}catch{}
  const done=msg.textContent,save=()=>{const a=el('a');a.href=url;a.download=spec.name;D.body.append(a);a.click();a.remove();msg.textContent=done+' · 저장을 시작했습니다. 휴대폰의 「다운로드」에서 확인하세요. 파일이 없으면 「PDF 파일 저장」을 눌러 주세요.'};
  act.replaceChildren(btn('PDF 파일 저장',save,'primary'),...(can?[btn('공유',()=>root.navigator.share(data).catch(e=>{if(e&&e.name!=='AbortError')msg.textContent='공유하지 못했습니다. 「PDF 파일 저장」을 이용해 주세요.'}))]:[]),print(),btn('닫기',close,'ghost'));save();return r})
 .catch(e=>{if(stop||e.cancelled)return null;bar.remove();msg.textContent='PDF를 만들지 못했습니다. '+(e.message||e);act.replaceChildren(print(),btn('닫기',close,'ghost'));return null})}
const api={mobile,build,open,Pdf,textLayer,unseen,DPI};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBMobilePdf=api;
})(typeof window!=='undefined'?window:globalThis);
