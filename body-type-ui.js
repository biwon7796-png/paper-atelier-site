/* PA-PHASE-E-CLASSICAL-READING-STANDARD: 문서 설정 → 「본문 조판」. One chapter is typeset again by the book engine while the values
   move; the whole book is typeset once, after 「이 책에 적용」 (one undo step). */
(function(){
'use strict';
const B=window.PABodyType,E=window.PATypeElements,U=window.NBEdUI,R=window.NBEdRender,M=window.NBEdModel;if(!B||!E||!U||!R||!M)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const button=(t,f,c='ghost')=>{const b=el('button','edu-btn '+c,t);b.type='button';b.onclick=f;return b};
const copy=o=>JSON.parse(JSON.stringify(o)),say=t=>{if(typeof toast==='function')toast(t)};
const ROWS=[['indent','첫 줄 들여쓰기','자'],['tracking','글자 사이','em'],['leading','줄 간격','배'],['gap','문단 사이','pt'],['size','본문 크기','pt']];
const BREAK=[['balanced','어절 우선, 벌어지는 줄만 글자 단위'],['word','어절 단위'],['syllable','글자 단위']];
/* one chapter as a small book: same settings, no cover */
function chapters(doc){const b=doc.blocks||[],at=b.map((x,i)=>x.type==='chapter'?i:-1).filter(i=>i>=0),cut=at.length?at.map((s,n)=>[s,at[n+1]??b.length]):[[0,b.length]];
 return cut.map(([s,e])=>({title:at.length?M.plain(M.parseInline(String(b[s].title||'장'))):'본문',blocks:b.slice(s,Math.min(e,s+120))})).filter(c=>c.blocks.some(x=>x.type==='para'))}
function open(){const doc=U.state;if(!doc)return;const now=B.read(doc),list=chapters(doc),body=[];let v={...now},margins=null,typo=E.clean(doc.typo),x,turn=0,timer=0,at=null,nowPages=null;
 if(doc.signature){x=U.dialog('본문 조판',[el('p','edu-warn','시그니처 조판을 쓰는 책은 전용 모양을 지키기 위해 여기서 바꾸지 않습니다.')],[button('닫기',()=>x())]);return}
 const form=el('div','edu-form'),ctl={},out={},field=(t,n)=>{const f=el('label','edu-field');f.append(el('span',null,t),n);form.append(f);return f};
 const note=el('p','edu-muted');note.setAttribute('role','status');const view=el('div','dau-compare'),nav=el('div','edu-inline'),go=button('이 책에 적용',apply,'primary');go.id='btApply';
 const pick=(id,opts,val,fn)=>{const s=el('select');s.id=id;s.append(...opts.map(([a,t])=>new Option(t,a)));s.value=val;s.onchange=()=>fn(s.value);return s};
 for(const [k,t,u] of ROWS){const [lo,hi,st]=B.RANGE[k],i=el('input');i.type='range';i.id='bt-'+k;Object.assign(i,{min:lo,max:hi,step:st});out[k]=el('output');ctl[k]=i;i.oninput=()=>{v[k]=B.clean({[k]:i.value})[k];paint();soon()};field(t,i).firstChild.append(' ',out[k]);out[k].dataset.u=u}
 ctl.align=pick('bt-align',[['justify','양쪽 맞춤'],['left','왼쪽 맞춤']],v.align,a=>{v.align=a;soon()});field('정렬',ctl.align);
 ctl.lineBreak=pick('bt-break',BREAK,v.lineBreak,a=>{v.lineBreak=a;soon()});field('한글 줄바꿈',ctl.lineBreak);ctl.tableWords=pick('bt-tablewords',[['keep','나누지 않음 (기본)'],['split','칸이 좁으면 나눔']],v.tableWords,a=>{v.tableWords=a;soon()});field('표의 원어 단어 (「벌어지는 줄만」에서)',ctl.tableWords);
 const opt=(id,t)=>{const l=el('label','bt-check'),c=el('input');c.type='checkbox';c.checked=true;c.id=id;l.append(c,' '+t);return [l,c]},[l1,c1]=opt('btType','본문 글꼴과 크기'),[l2,c2]=opt('btMargins','좌우 제본 여백');
 const box=el('div','bt-preset');box.append(el('p',null,'「'+B.CLASSICAL.name+'」 ('+B.CLASSICAL.nameEn+') 기독교 고전편의 본문 조판'),l1,l2,Object.assign(button('이 조판 불러오기',()=>{v={...now,...B.preset({type:c1.checked})};margins=c2.checked?B.CLASSICAL.margins:null;paint();draw()}),{id:'btPreset'}),Object.assign(button('지금 책의 값으로',()=>{v={...now};margins=null;paint();draw()}),{id:'btBack'}));
 /* one element at a time; an empty field means the design's own value */
 const part=el('div','edu-form'),which=pick('btElement',Object.entries(E.ELEMENTS).map(([k,d])=>[k,d.label]),'h1',()=>{fields();seek=true;draw()}),areas=button('「영역 구분」 제목 불러오기',()=>{for(const [k,s] of Object.entries(E.AREAS))typo[k]={...(typo[k]||{}),...s};fields();draw()}),plain=button('이 요소를 기본값으로',()=>{delete typo[which.value];fields();draw()});areas.id='btAreas';plain.id='btElementReset';let seek=false;
 function put(p,raw){const k=which.value,s={...(typo[k]||{})},val=E.value(k,p,raw);if(val===undefined)delete s[p];else s[p]=val;if(Object.keys(s).length)typo[k]=s;else delete typo[k];soon();return val}
 function fields(){const k=which.value,s=typo[k]||{};part.replaceChildren();const add=(t,n)=>{const f=el('label','edu-field');f.append(el('span',null,t),n);part.append(f)};
  for(const p of E.ELEMENTS[k].props){const [t,kind,opts,u]=E.PROPS[p];if(kind==='num'){const [lo,hi,st]=E.range(k,p),i=el('input');i.type='number';i.id='bte-'+p;Object.assign(i,{min:lo,max:hi,step:st,placeholder:'기본',value:s[p]??''});i.oninput=()=>put(p,i.value);i.onchange=()=>{const val=put(p,i.value);i.value=val??''};add(t+' ('+lo+'–'+hi+(u?' '+u:'')+')',i)}
   else if(kind==='color'){const w=el('div','edu-inline'),i=el('input'),b=button('기본 색',()=>{put(p,'');fields()});i.type='color';i.id='bte-color';i.value=s[p]||'#222427';i.oninput=()=>{put(p,i.value);b.disabled=false};b.disabled=!s[p];w.append(i,b);add(t,w)}
   else{const list=kind==='font'?Object.entries(M.BOOK_FONTS).map(([a,f])=>[a,f.label]):Object.entries(opts);add(t,pick('bte-'+p,[['','기본'],...list],s[p]||'',a=>put(p,a)))}}}
 const pro=el('details','edu-pro'),bar=el('div','edu-inline');bar.append(areas,plain);const wf=el('label','edu-field');wf.append(el('span',null,'요소'),which);pro.append(el('summary',null,'요소별 설정 — 제목·성경 본문·인용문·각주·표·원어'),wf,part,bar);
 const chap=pick('btChapter',list.map((c,i)=>[i,c.title]),'0',()=>{at=null;nowPages=null;draw()});if(list.length>1)field('미리 볼 장',chap);
 function paint(){for(const [k] of ROWS){ctl[k].value=v[k];out[k].textContent=v[k]+out[k].dataset.u}ctl.align.value=v.align;ctl.lineBreak.value=v.lineBreak;ctl.tableWords.value=v.tableWords}
 const changed=()=>!!margins||JSON.stringify(typo)!==JSON.stringify(E.clean(doc.typo))||Object.keys(now).some(k=>v[k]!==now[k]);
 function soon(){clearTimeout(timer);timer=setTimeout(draw,120)}
 const small=set=>{const d=copy({...doc,blocks:list[+chap.value].blocks});delete d.coverSpec;return set?B.apply(d,v,{margins,typo}):d};
 const typeset=async d=>{const r=await R.render(d,null,{measureHost:document.getElementById('eduRoot')||document.body}),p=r.pages.filter(p=>!p.classList.contains('ed-outer-cover'));p.fill=B.fill(r);p.warn=r.warnings.filter(w=>/^TABLE_WORDS/.test(w.code));return p};
 const full=f=>f.mean==null?'':' · 본문 쪽 채움 '+f.mean+'%'+(f.low.length?', 아래가 빈 쪽 '+f.low.length+'개 ('+[...new Set(f.low.map(x=>B.WHY[x.why]))].join(', ')+')':'');
 function sheet(pages,n,label){const box=el('figure','dau-page'),frame=el('div','dau-frame'),pg=pages[Math.min(n,pages.length-1)].cloneNode(true);pg.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));pg.inert=true;frame.append(pg);box.append(frame,el('figcaption','edu-muted',label+' · 이 장 '+pages.length+'쪽'+full(pages.fill)+(pages.warn.some(w=>w.code==='TABLE_WORDS_WIDE')?' · 원어 단어가 칸보다 넓은 표가 있습니다. 표의 원어 처리나 표 글자 크기를 골라 주세요':pages.warn.length?' · 원어 단어를 지키느라 길어진 표 '+pages.warn.length+'개':'')));
  box.fit=()=>{const k=frame.clientWidth/(doc.page.width*96/25.4);Object.assign(pg.style,{transform:'scale('+k+')',transformOrigin:'0 0',margin:'0'});frame.style.height=doc.page.height*96/25.4*k+'px'};return box}
 async function draw(){const me=++turn;go.disabled=true;if(!list.length){note.textContent='본문 문단이 없습니다.';return}
  try{const next=small(true);nowPages=nowPages||await typeset(small(false));const pages=await typeset(next);if(me!==turn||!view.isConnected)return;const has=n=>!!n.querySelector(E.ELEMENTS[which.value].sel.join(',')),found=!pro.open||pages.some(has);if(seek&&found&&!has(pages[Math.min(at||0,pages.length-1)]))at=pages.findIndex(has);seek=false;if(at==null){at=pages.findIndex(p=>p.querySelectorAll('.ed-para').length>2);if(at<0)at=0}
   const last=Math.max(pages.length,nowPages.length)-1;at=Math.min(at,last);const a=sheet(nowPages,at,'지금'),b=sheet(pages,at,'바꾸면');view.replaceChildren(a,b);a.fit();b.fit();
   const show=d=>{at=Math.max(0,Math.min(last,at+d));const p=sheet(nowPages,at,'지금'),q=sheet(pages,at,'바꾸면');view.replaceChildren(p,q);p.fit();q.fit();where.textContent=(at+1)+' / '+(last+1)},where=el('span',null,(at+1)+' / '+(last+1));nav.replaceChildren(button('‹ 앞쪽',()=>show(-1)),where,button('뒤쪽 ›',()=>show(1)));
   go.disabled=!changed();note.textContent=(found?'':'이 장에는 「'+E.ELEMENTS[which.value].label+'」이 없습니다. 다른 장을 고르면 볼 수 있습니다. ')+'원고는 바뀌지 않습니다. 책 전체 쪽수는 적용한 뒤 미리보기에 나옵니다.'+(!doc.bookStyle&&next.bookStyle?' 이 책은 처음으로 전역 스타일을 쓰게 되어 제목 모양도 함께 바뀝니다.':'')}
  catch(e){if(me===turn)note.textContent='적용할 수 없습니다. '+e.message}}
 function apply(){if(U.state!==doc)return x();try{B.apply(copy({...doc,blocks:[]}),v,{margins,typo});U.edit(d=>B.apply(d,v,{margins,typo}));x();say('본문 조판을 적용했습니다. 원고는 그대로입니다.')}catch(e){note.textContent=e.message}}
 pro.ontoggle=()=>{if(pro.open){seek=true;draw()}};fields();const set=el('div','bt-set'),see=el('div','bt-see'),cols=el('div','bt-cols');set.append(box,form,pro);see.append(nav,view,note);cols.append(see,set);body.push(cols);x=U.dialog('본문 조판',body,[go,button('닫기',()=>x())]);cols.closest('.edu-dlg')?.classList.add('bt-dlg');paint();draw()}
window.PABodyTypeUI={open};
})();
