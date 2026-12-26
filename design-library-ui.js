/* PA-SIGNATURE-DESIGN-ASSET-IMPORT-01 Phase C: 「디자인 가져오기」 and 「나의 디자인 라이브러리」.
   One screen: choose files → checked list with previews → tick → 내 디자인에 저장. Opened from 내 서재.
   A file is only ever read as text by the importer. Previews are drawn here from the values that were read (page diagram,
   colours) or by the app's own typesetting engine with the app's own sample text; names and notes are shown as text.
   Nothing here changes a book: a verified design is applied in the book editor (design-apply-ui.js), and the screen says which. */
(function(){
'use strict';
const I=window.PADesignImporter,J=window.PADesignJdp,C=window.PADesignCompat,L=window.PADesignLibrary,AP=window.PADesignApply;if(!I||!J||!C||!L||!AP||typeof openStudio!=='function'||typeof libraryView!=='function')return;
const STATUS={READY:'설정 지원',PARTIAL:'일부 지원',PREVIEW_ONLY:'미리보기만',UNSUPPORTED:'지원 안 됨',INVALID:'오류'},ACTION={new:'새 디자인',duplicate:'이미 있음',conflict:'내용 충돌',invalid:'오류'};
const MAX=80*1024*1024,p=(t,c='')=>el('p',c,t),val=(d,k)=>d.settings[k]?.value;
const nameOf=d=>d.name.ko||d.name.en,kindOf=d=>J.KINDS[d.kind].label,versionOf=v=>v===J.NO_VERSION?'버전 표시 없음':v;
const button=(t,f,c='')=>{const b=btn(t,f,c);b.type='button';return b};
const box=(...n)=>{const d=el('div','studio-actions');d.append(...n);return d};
function more(title,lines){const d=el('details','dlb-more');d.append(el('summary','',title));for(const x of lines)d.append(typeof x==='string'?p(x):x);return d}

/* ---- previews ---- */
const first=(d,...k)=>{for(const x of k)if(val(d,x))return val(d,x);return ''};
const colours=d=>[...new Set(Object.keys(d.settings).filter(k=>/(^|\.)color\./.test(k)).map(k=>val(d,k)))];
function swatches(d,n=99){const s=el('div','dlb-swatches');s.setAttribute('role','img');const c=colours(d).slice(0,n);s.setAttribute('aria-label','색 '+c.join(', '));for(const x of c){const i=el('i');i.style.background=x;i.title=x;s.append(i)}return s}
/* a page or cover diagram from the design's own numbers. A map is never imitated: only its colours are shown */
function mini(d){const f=el('div','dlb-mini');f.setAttribute('aria-hidden','true');if(d.kind==='cartography'||d.kind==='other'){f.append(swatches(d,6));return f}
 const w=val(d,'page.trim.width')||148,h=val(d,'page.trim.height')||210,s=el('div','dlb-page');s.style.aspectRatio=w+'/'+h;f.append(s);
 const bar=(top,left,width,height,color)=>{const i=el('i');Object.assign(i.style,{top:top+'%',left:left+'%',width:width+'%',height:height+'%',background:color});s.append(i)};
 if(d.kind==='cover'){s.style.background=first(d,'cover.color.background')||'#fff';const t=first(d,'cover.color.title','cover.color.text','cover.color.primary')||'#333';bar(24,18,64,6,t);bar(33,28,44,3,first(d,'cover.color.subtitle','cover.color.muted')||t);bar(82,40,20,2,first(d,'cover.color.accent')||t);return f}
 s.style.background=first(d,'color.paper')||'#fff';const m=(k,def,of)=>(val(d,'page.margin.'+k)??def)/of*100,l=m('inner',18,w),r=m('outer',16,w),t=m('top',18,h),b=m('bottom',20,h),W=100-l-r,H=100-t-b,ink=first(d,'color.ink')||'#444';if(W<10||H<10)return f;
 bar(t,l,W*.62,Math.min(4,H/8),first(d,'color.heading','color.accent')||ink);const step=Math.max(3.4,(val(d,'type.body.size')||10)*(val(d,'type.body.leading')||1.7)/h*70);let n=0;for(let y=t+Math.min(9,H/5);y<t+H-1&&n<24;y+=step,n++)bar(y,l,n%6===5?W*.55:W,.9,n===6?first(d,'color.accent2','color.accent')||ink:ink);
 return f}
const SAMPLE='# 견본 장 제목\n\n이 글은 앱에 들어 있는 견본입니다. 가져온 디자인에서 지금 엔진이 받는 설정만 써서 한 쪽을 조판했습니다. 판형과 여백, 글자 크기와 줄 간격, 색을 여기서 살펴볼 수 있습니다.\n\n둘째 문단은 들여쓰기와 문단 사이를 보여 줍니다. 문장이 여러 줄로 이어질 때 줄 간격이 읽기에 알맞은지, 양쪽 끝이 고르게 맞는지 확인하기 좋도록 조금 길게 적었습니다.\n\n## 작은 제목\n\n작은 제목 아래의 본문입니다. 제목과 본문의 간격, 두 글꼴의 어울림을 함께 봅니다.\n\n> 인용문은 본문과 구별되는 색과 여백으로 놓입니다.\n\n마지막 문단입니다. 지면 아래쪽 여백과 쪽 번호가 놓이는 자리를 확인합니다.\n';
/* a throwaway document in memory: only settings the engine accepts unchanged are used, nothing is saved */
function sampleDoc(d,compat){const M=window.NBEdModel,ok=new Map(compat.settings.filter(s=>s.state==='supported').map(s=>[s.path,s])),g=k=>ok.has(k)?val(d,k):undefined;
 const doc=M.fromManuscript(SAMPLE,{title:'견본',width:g('page.trim.width')||148,height:g('page.trim.height')||210,margin:14,cover:false,toc:false,book:false,worbs:false}),mg=doc.page.margins;for(const k of ['inner','outer','top','bottom'])mg[k]=g('page.margin.'+k)??mg[k];
 if(doc.page.width-mg.inner-mg.outer<40||doc.page.height-mg.top-mg.bottom<60)throw Error('여백이 넓어 견본을 그릴 수 없습니다.');
 doc.bookStyle={};return AP.apply(doc,d,'',{force:true})}
async function engineSample(d,compat,host){try{const doc=sampleDoc(d,compat),r=await window.NBEdRender.render(doc,null,{measureHost:document.body});if(!host.isConnected)return;const page=r.pages[0],scale=Math.min(300,host.clientWidth||300)/(doc.page.width*96/25.4),f=el('div','dlb-sheet');Object.assign(f.style,{width:doc.page.width*scale+'mm',height:doc.page.height*scale+'mm'});page.style.transform='scale('+scale+')';page.style.transformOrigin='0 0';f.append(page);f.inert=true;host.replaceChildren(f,p('앱의 견본 글로 그린 한 쪽입니다.','muted'))}
 catch(e){if(host.isConnected)host.replaceChildren(mini(d),p('견본을 그리지 못했습니다: '+e.message,'muted'))}}
function detail(d,compat,{rights=[],source={}}={}){const w=el('div','dlb-detail'),show=el('div','dlb-show'),info=el('div','dlb-info');w.append(show,info);
 if(['READY','PARTIAL'].includes(compat.status)&&window.NBEdModel&&window.NBEdRender){show.append(p('견본을 그리는 중입니다.','muted'));queueMicrotask(()=>engineSample(d,compat,show))}else show.append(mini(d));
 if(d.description)info.append(p(d.description));const facts=[kindOf(d)];if(val(d,'page.trim.width')&&val(d,'page.trim.height'))facts.push(val(d,'page.trim.width')+'×'+val(d,'page.trim.height')+'mm');if(val(d,'type.body.size'))facts.push('본문 '+val(d,'type.body.size')+'pt');facts.push(versionOf(d.version));info.append(p(facts.join(' · '),'muted'));
 if(colours(d).length)info.append(swatches(d));
 const lost=[...new Set(compat.fonts.filter(f=>!f.available).map(f=>f.requested[0]))];if(lost.length)info.append(p('앱에 없는 글꼴: '+lost.join(', ')+'. 견본은 앱 기본 글꼴로 그립니다.'));
 const notes=new Map();for(const s of compat.settings)if(s.state!=='supported')notes.set(s.note,(notes.get(s.note)||0)+1);
 info.append(more(STATUS[compat.status]+' · 이유 보기',[...compat.reasons,...[...notes].map(([t,n])=>t+(n>1?' ('+n+'개)':''))]),more('출처와 권리',[source.file?'파일: '+source.file:'파일 정보 없음','권리는 아직 확인되지 않았습니다.',...rights.map(r=>r.for+(r.declared?': '+r.declared:': 표시 없음'))]));return w}
/* a row that opens its preview in place */
function expander(row,make){let open=null;const b=button('미리보기',()=>{if(open){open.remove();open=null}else{open=make();row.append(open)}b.textContent=open?'닫기':'미리보기';b.setAttribute('aria-expanded',String(!!open))});b.setAttribute('aria-expanded','false');return b}
const chip=(t,c)=>el('span','dlb-chip '+c,t);

/* ---- import ---- */
let run=0;
function importView(){const me=++run,body=openStudio('디자인 가져오기','디자인 스튜디오에서 만든 HTML, JSON, ZIP 파일을 고르세요. 원본 파일은 바뀌지 않습니다.'),alive=()=>me===run&&body.isConnected;
 body.classList.add('dlb-body');const zone=el('div','dlb-drop'),input=el('input');input.type='file';input.multiple=true;input.accept='.html,.htm,.json,.zip';input.hidden=true;input.id='dlbFiles';input.onchange=()=>{const f=[...input.files];input.value='';take(f)};
 zone.append(p('파일을 여기에 끌어다 놓으세요'),button('파일 고르기',()=>input.click(),'primary'),input);
 const status=p('','muted');status.setAttribute('role','status');const out=el('div','dlb-files'),foot=el('div','dlb-foot');body.append(zone,status,out,foot,box(button('나의 디자인 라이브러리',view)));foot.hidden=true;
 const drag=on=>e=>{if(![...e.dataTransfer?.types||[]].includes('Files'))return;e.preventDefault();zone.classList.toggle('over',on);if(on)e.dataTransfer.dropEffect='copy'};body.ondragover=drag(true);body.ondragleave=e=>{if(!body.contains(e.relatedTarget))zone.classList.remove('over')};body.ondrop=e=>{drag(false)(e);if(e.dataTransfer?.files.length)take([...e.dataTransfer.files])};
 const reps=[],picks=new Map(),seen=new Set();let busy=false,have=null;
 const all=el('input');all.type='checkbox';const allLabel=el('label','dlb-all');allLabel.append(all,el('span','','모두 고르기'));const go=button('',save,'primary');go.id='dlbSave';foot.append(allLabel,go);
 const total=()=>[...picks.values()].reduce((a,s)=>a+s.size,0),sync=()=>{const n=total(),boxes=[...out.querySelectorAll('input[type=checkbox]')];go.textContent=n?'고른 디자인 '+n+'개를 내 디자인에 저장':'저장할 디자인을 고르세요';go.disabled=!n||busy;all.checked=boxes.length>0&&n===boxes.length;all.indeterminate=n>0&&n<boxes.length;foot.hidden=!boxes.length};
 all.onchange=()=>{const on=all.checked;for(const c of out.querySelectorAll('input[type=checkbox]')){c.checked=on;c.onchange(null,true)}sync()};
 async function take(files){if(busy||!files.length)return;busy=true;sync();try{
   if(!have)try{have=(await L.list()).designs.map(e=>({id:e.id,version:e.version,hash:e.hash}))}catch(e){status.textContent='디자인 라이브러리를 열지 못했습니다. '+e.message;return}
   for(const [i,f] of files.entries()){if(!alive())return;status.textContent='파일을 확인하는 중입니다 ('+(i+1)+'/'+files.length+')';await new Promise(r=>setTimeout(r));let rep;
    try{rep=f.size>MAX?{file:f.name,designs:[],warnings:[],errors:['파일이 너무 큽니다 (80MB 이하).']}:await I.read(f.name,new Uint8Array(await f.arrayBuffer()))}catch{rep={file:f.name,designs:[],warnings:[],errors:['파일을 읽을 수 없습니다. 폴더라면 안의 파일을 고르세요.']}}
    if(!alive())return;if(rep.sha256&&seen.has(rep.sha256)){out.append(fileBlock({...rep,designs:[],errors:['같은 파일을 이미 읽었습니다.']},[]));continue}if(rep.sha256)seen.add(rep.sha256);
    const plan=I.plan(have,rep);for(const x of plan)if(x.action==='new'||x.action==='version')have.push({id:x.id,version:x.version,hash:rep.designs[x.index].hash});reps.push(rep);const block=fileBlock(rep,plan);out.append(block);/* a printable form, not a book design: 내 템플릿 takes it */if(!rep.designs.length&&/\.html?$/i.test(f.name)&&f.size<=4194304&&window.PAFormTemplateUI&&window.PAFormReader.looksLikeForm(await f.text()))block.append(p('인쇄용 서식으로 보입니다. 개인 템플릿으로 가져올 수 있습니다.'),button('HTML 서식으로 가져오기',()=>window.PAFormTemplateUI.view(f)))}
   const n=reps.reduce((a,r)=>a+r.designs.length,0);const ready=reps.reduce((a,r)=>a+r.designs.filter(x=>AP.canApply(x.design,x.hash)).length,0);status.textContent=n?'디자인 '+n+'개를 찾았습니다. '+(ready?'이 중 '+ready+'개를 책에 적용할 수 있습니다.':'책에 적용할 수 있는 디자인은 없습니다.'):'가져올 수 있는 디자인을 찾지 못했습니다.'}finally{busy=false;if(alive())sync()}}
 function fileBlock(rep,plan){const s=el('section','dlb-file'),set=new Set();s.append(el('h3','',rep.file));if(!rep.designs.length||rep.errors.length&&!rep.ok)for(const e of rep.errors)s.append(p(e,'dlb-bad'));if(plan.length)picks.set(rep,set);
  for(const x of plan){const r=rep.designs[x.index],d=r.design,row=el('div','dlb-row'),can=x.action==='new'||x.action==='version',label=x.action==='version'?(x.newer?'새 버전':'이전 버전'):ACTION[x.action];
   const l=el('label','dlb-pick'),c=el('input');if(can){c.type='checkbox';c.checked=r.compat.status!=='UNSUPPORTED';if(c.checked)set.add(x.index);c.onchange=(e,quiet)=>{c.checked?set.add(x.index):set.delete(x.index);if(!quiet)sync()};l.append(c)}else l.append(el('span','dlb-no'))
   const text=el('span','dlb-name');text.append(el('strong','',d&&nameOf(d)||x.id||'이름 없음'),el('small','',d?kindOf(d)+' · '+versionOf(d.version):''));l.append(d&&r.hash?mini(d):el('div','dlb-mini'),text);
   const side=el('div','dlb-side');side.append(chip(label,'a-'+x.action),...(r.hash?[chip(STATUS[r.compat.status],'s-'+r.compat.status),expander(row,()=>detail(d,r.compat,{rights:rep.pkg?.rights,source:rep.pkg?.source}))]:[]));row.append(l,side);if(x.reason)row.append(p(x.reason+(x.action==='conflict'?'. 기존 디자인을 그대로 둡니다.':''),x.action==='duplicate'?'muted dlb-why':'dlb-bad dlb-why'));s.append(row)}
  if(rep.warnings.length)s.append(more('파일에서 읽지 않은 것 '+rep.warnings.length+'건',rep.warnings.slice(0,50)));return s}
 async function save(){if(busy||!total())return;busy=true;sync();go.textContent='저장하는 중';try{const keys=await L.save([...picks].filter(([,s])=>s.size).map(([rep,s])=>({rep,select:[...s]})));if(!alive()){toast('디자인 '+keys.length+'개를 저장했습니다.');return}await view();toast('디자인 '+keys.length+'개를 저장했습니다.')}
  catch(e){busy=false;if(!alive())return toast('디자인을 저장하지 못했습니다.');sync();foot.querySelector('.dlb-bad')?.remove();foot.append(p('저장하지 못했습니다. '+e.message,'dlb-bad'))}}
}

/* ---- library ---- */
const ORDER=Object.keys(J.KINDS),group=list=>{const m=new Map();for(const e of list){if(!m.has(e.id))m.set(e.id,[]);m.get(e.id).push(e)}for(const v of m.values())v.sort((a,b)=>I.compareVersions(b.version,a.version));return [...m.values()].sort((a,b)=>ORDER.indexOf(a[0].kind)-ORDER.indexOf(b[0].kind)||a[0].id.localeCompare(b[0].id))};
const filter={q:'',kind:'',fav:false};
async function view(){const me=++run,body=openStudio('나의 디자인 라이브러리','가져온 디자인을 모아 둔 곳입니다. 「책에 적용 가능」 표시가 있는 것은 책의 「문서 설정」에서 적용합니다.');let all;try{all=await L.list()}catch(e){if(me===run)body.append(p('디자인 라이브러리를 열지 못했습니다. '+e.message,'dlb-bad'));return}if(me!==run||!body.isConnected)return;
 const groups=group(all.designs),fav=new Set(all.favorites),add=button('디자인 가져오기',importView,'primary');if(!groups.length){body.append(p('저장한 디자인이 없습니다.'),box(add));return}
 const tools=el('div','dlb-tools'),q=el('input');q.type='search';q.placeholder='이름·설명 검색';q.setAttribute('aria-label','디자인 검색');q.value=filter.q;const kinds=[...new Set(groups.map(g=>g[0].kind))];if(!kinds.includes(filter.kind))filter.kind='';
 const k=el('select');k.setAttribute('aria-label','디자인 종류');k.append(new Option('모든 종류',''),...kinds.map(x=>new Option(J.KINDS[x].label,x)));k.value=filter.kind;const fl=el('label','dlb-all'),fc=el('input');fc.type='checkbox';fc.checked=filter.fav;fl.append(fc,el('span','','즐겨찾기만'));tools.append(q,k,fl,add);
 const count=p('','muted');count.setAttribute('role','status');const grid=el('div','dlb-grid');body.append(tools,count,grid);
 const draw=()=>{const t=filter.q.trim().toLowerCase(),show=groups.filter(g=>(!filter.kind||g[0].kind===filter.kind)&&(!filter.fav||fav.has(g[0].id))&&(!t||g.some(e=>[e.id,e.design.name.ko,e.design.name.en,e.design.category,e.design.description,kindOf(e.design)].join(' ').toLowerCase().includes(t))));count.textContent='디자인 '+show.length+'개';grid.replaceChildren(...show.map(card))};
 function card(g){const d=g[0].design,c=el('div','dlb-card'),open=button('',()=>one(g),'dlb-open');open.append(mini(d),el('strong','',nameOf(d)),el('small','',kindOf(d)+(g.length>1?' · 버전 '+g.length+'개':'')),chip(STATUS[C.assess(d).status],'s-'+C.assess(d).status),...(AP.canApply(d,g[0].hash)?[chip('책에 적용 가능','a-new')]:[]));
  const star=button('',async()=>{const on=!fav.has(d.id);star.disabled=true;try{await L.favorite(d.id,on);on?fav.add(d.id):fav.delete(d.id);mark();if(filter.fav)draw()}catch(e){toast('즐겨찾기를 저장하지 못했습니다.')}finally{star.disabled=false}},'dlb-star'),mark=()=>{const on=fav.has(d.id);star.textContent=on?'★':'☆';star.setAttribute('aria-pressed',String(on));star.setAttribute('aria-label',nameOf(d)+' 즐겨찾기')};mark();c.append(open,star);return c}
 q.oninput=()=>{filter.q=q.value;draw()};k.onchange=()=>{filter.kind=k.value;draw()};fc.onchange=()=>{filter.fav=fc.checked;draw()};draw()}
function one(g,at=0){run++;const e=g[at],body=openStudio(nameOf(e.design),kindOf(e.design));if(g.length>1){const [l,s]=selector('버전',g.map((x,i)=>[String(i),versionOf(x.version)+(i?'':' (최신)')]),String(at));s.onchange=()=>one(g,+s.value);body.append(l)}
 body.append(p(AP.canApply(e.design,e.hash)?'책을 열고 「문서 설정」의 「내 디자인」에서 적용합니다.':'아직 책에 적용할 수 없습니다.'),detail(e.design,C.assess(e.design),e),box(button('← 라이브러리',view)))}

/* 내 서재: one more button in the existing row */
const base=libraryView;libraryView=function(){base();const row=document.querySelector('#studioDialog .studio-body>.studio-actions');if(row)row.append(button('나의 디자인 라이브러리',view))};
if(typeof $==='function'&&$('library'))$('library').onclick=libraryView;
window.PADesignLibraryUI={view,importView,SAMPLE};
})();
