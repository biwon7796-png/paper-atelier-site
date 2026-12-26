/* PA-EXTERNAL-HTML-TEMPLATE-INTEGRATION-01: 「HTML 서식 가져오기」 inside 내 템플릿.
   choose a file → checked report and page preview → choose how to keep it → 내 템플릿에 저장. Nothing is stored before that button.
   The result is an ordinary personal template (kind 'design'), so using, copying, editing, printing and backup are the existing ones. */
(function(){
'use strict';
const F=window.PAFormTemplate,R=window.PAFormReader,T=window.NBMyTemplates,A=window.NBAssetStore;if(!F||!R||!T||!A||typeof openStudio!=='function'||typeof createPaper!=='function')return;
const p=(t,c='')=>el('p',c,t),button=(t,f,c='')=>{const b=btn(t,f,c);b.type='button';return b};
const withState=(b,fn)=>{const before=state;state=b;try{return fn()}finally{state=before}};
const sha=async u8=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',u8))].map(x=>x.toString(16).padStart(2,'0')).join('');
const more=(title,lines,open)=>{const d=el('details','ftp-more');d.open=!!open;d.append(el('summary','',title));const u=el('ul');for(const x of lines)u.append(el('li','',x));d.append(u);return d};

/* editing screen only: an empty place shows its name and outline. Never on paper, in PDF or in a preview for print */
const basePaper=createPaper;createPaper=function(pg,i,interactive){const paper=basePaper(pg,i,interactive);if(interactive)for(const q of pg.blocks){if(!q.form?.role||q.hidden)continue;const e=[...paper.querySelectorAll('.block')].find(x=>x.dataset.id===q.id);if(!e)continue;if(q.form.role!=='field'){if(q.locked)e.classList.add('form-fixed');continue}e.classList.add('form-field');if(!q.text){const s=el('span','form-hint',q.form.name||'입력칸');s.style.lineHeight=(q.textLineHeight||4)+'mm';e.append(s)}}return paper};

/* one press on a place opens the writing sheet (the page may move a little when a block is selected, so a second press could miss it); dragging still moves the block */
let press=null;document.addEventListener('pointerdown',e=>{const x=e.target instanceof Element&&e.button===0&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey?e.target.closest('#paper .block.form-field'):null;press=x&&!(e.target.closest('.block').querySelector('.handle,.resize')?.contains(e.target))?{id:x.dataset.id,x:e.clientX,y:e.clientY,t:Date.now()}:null},true);
document.addEventListener('pointerup',e=>{const d=press;press=null;if(!d||Math.hypot(e.clientX-d.x,e.clientY-d.y)>6||Date.now()-d.t>600)return;setTimeout(()=>{if(!document.querySelector('.qte'))window.NBQuickText?.open(d.id)})},true);

const LICENSE=[['unknown','확인 필요'],['own','직접 만든 디자인'],['ai-generated','AI 도구로 만든 디자인 (도구 약관 확인)'],['purchased','구매한 디자인'],['commissioned','의뢰해 받은 디자인']];
let run=0;
function view(given){const me=++run,alive=()=>me===run&&body.isConnected,body=openStudio('HTML 서식 가져오기','외부 디자인 도구에서 만든 인쇄용 HTML을 개인 템플릿으로 옮깁니다. 원본 파일은 바뀌지 않고, 파일 안의 프로그램은 실행하지 않습니다.');body.classList.add('ftp-body');
 const input=el('input');input.type='file';input.accept='.html,.htm,text/html';input.hidden=true;input.id='ftpFile';input.onchange=()=>{const f=input.files[0];input.value='';if(f)take(f)};
 const zone=el('div','ftp-drop');zone.append(p('A4, A5, B5 등 인쇄용 HTML 파일 하나를 고르세요.'),button('파일 고르기',()=>input.click(),'primary'),input);const status=p('','muted ftp-status');status.setAttribute('role','status');const out=el('div','ftp-out');
 body.append(zone,status,out);body.ondragover=e=>{if([...e.dataTransfer?.types||[]].includes('Files')){e.preventDefault();e.dataTransfer.dropEffect='copy'}};body.ondrop=e=>{e.preventDefault();const f=e.dataTransfer?.files[0];if(f)take(f)};
 let source=null,busy=false;
 async function take(f){if(busy)return;busy=true;out.replaceChildren();status.textContent='파일을 읽는 중입니다.';try{if(f.size>4*1024*1024)throw Error('HTML 파일이 너무 큽니다 (4MB 이하).');const u8=new Uint8Array(await f.arrayBuffer());source={name:f.name,sha256:await sha(u8),text:new TextDecoder().decode(u8)};await show(false)}catch(e){if(alive()){status.textContent='';out.append(p(e.message||'파일을 읽지 못했습니다.','ftp-bad'))}}finally{busy=false}}
 async function show(mono,keep={}){status.textContent='인쇄 모양을 재는 중입니다.';const r=await R.read(source.text,{name:source.name,sha256:source.sha256,mono});if(!alive())return;status.textContent='';out.replaceChildren();report(r,mono,keep)}
 function report(r,mono,keep){const {model,report:q}=r,has=q.fields.length>0;let type=keep.type||(has?'editable':'fixed'),sample=!!keep.sample;
  const top=el('div','ftp-facts');top.append(el('h3','',model.title),p(q.paper.label+' · '+q.pages+'쪽'+(q.margins.mirror?' · 양면(안쪽 여백 '+q.margins.inner+' mm가 좌우로 바뀜)':'')));
  if(q.holes&&q.paper.app==='A5')top.append(p('A5 20공 타공 자리가 비어 있습니다 (구멍은 가장자리에서 '+F.HOLES.reach+' mm까지, 안쪽 여백 '+q.margins.inner+' mm).','muted'));else if(q.paper.app==='A5'&&q.margins.inner!=null)top.append(p('안쪽 여백이 '+q.margins.inner+' mm라 A5 20공 구멍(가장자리에서 '+F.HOLES.reach+' mm까지)과 겹칠 수 있습니다.','ftp-bad'));
  if(q.margins.leftFirst)top.append(p('첫 쪽이 왼쪽 면인 서식입니다. 제본 여백은 원본 그대로 두며, 쪽 순서를 바꾸면 여백 방향이 맞지 않을 수 있습니다.','muted'));
  const pages=el('div','ftp-pages');out.append(top,pages);
  const kinds=el('fieldset','ftp-choice');kinds.append(el('legend','','어떻게 쓸까요'));const radio=(v,t,d,off)=>{const l=el('label','ftp-radio'),i=el('input');i.type='radio';i.name='ftpType';i.value=v;i.checked=type===v;i.disabled=!!off;i.onchange=()=>{type=v;sampleLabel.hidden=v==='fixed'||!hasSample;draw()};const s=el('span');s.append(el('strong','',t),el('small','',d));l.append(i,s);return l};
  const hasSample=model.pages.some(x=>x.fields.some(y=>y.sample)),sampleLabel=el('label','ftp-check'),sc=el('input');sc.type='checkbox';sc.checked=sample;sc.onchange=()=>{sample=sc.checked;draw()};sampleLabel.append(sc,el('span','','원본의 예시 글도 넣기 (끄면 빈 서식)'));sampleLabel.hidden=type==='fixed'||!hasSample;
  kinds.append(radio('editable','편집 가능한 템플릿',has?'입력칸 '+q.fields.length+'곳에 글을 넣어 인쇄하거나, 비워 둔 채 인쇄합니다.':'이 파일에서는 입력칸을 찾지 못했습니다.',!has),radio('fixed','고정형 인쇄 서식','입력칸 없이 빈 서식만 인쇄해 손으로 씁니다.'),sampleLabel);
  const ml=el('label','ftp-check'),mc=el('input');mc.type='checkbox';mc.checked=mono;mc.id='ftpMono';mc.onchange=async()=>{mc.disabled=true;try{await show(mc.checked,{type,sample,name:n.value,license:li.value})}catch(e){toast(e.message)}};ml.append(mc,el('span','','흑백으로 가져오기'+(q.ownMono||mono&&!q.ownMono?mono?q.ownMono?' (원본의 흑백 설정 사용)':' (색을 같은 밝기의 회색으로)':'':'')));kinds.append(ml);out.append(kinds);
  if(has){const by=el('ul','ftp-fields');for(const x of q.fields){const li2=el('li');li2.append(el('b','',F.KINDS[x.kind]),el('span','',x.name+(x.lines>1?' · '+x.lines+'줄':'')+(q.pages>1?' · '+x.page+'쪽':'')));by.append(li2)}const d=el('details','ftp-more');d.append(el('summary','','입력칸 '+q.fields.length+'곳'),by);out.append(d)}
  const notes=lostNotes(q);out.append(notes.length?more('원본과 다르게 되는 것 '+notes.length+'가지',notes,true):p('원본과 다르게 되는 것을 찾지 못했습니다. 저장하기 전에 미리보기를 원본과 비교해 주세요.','muted'));
  const safe=[];if(q.scripts)safe.push('스크립트 '+q.scripts+'개를 실행하지 않고 뺐습니다.');if(q.external.length)safe.push('외부 주소 '+q.external.length+'곳을 부르지 않습니다. 앱에 들어 있는 글꼴과 규칙으로 대신합니다.');if(safe.length)out.append(more('안전하게 뺀 것',safe));
  const [nl,n]=field('템플릿 이름',keep.name||model.title);n.maxLength=80;n.id='ftpName';const [ll,li]=selector('디자인 권리',LICENSE,keep.license||'unknown');li.id='ftpRights';const declared=[q.info.rights&&'파일에 적힌 권리: '+q.info.rights,q.info.fonts&&'글꼴: '+q.info.fonts,q.info.images&&'그림: '+q.info.images].filter(Boolean);
  const go=button('내 템플릿에 저장',save,'primary full');go.id='ftpSave';out.append(nl,ll,...declared.map(x=>p(x,'muted')),go,p('저장하면 이 기기에만 비공개로 보관됩니다. 원본 HTML은 앱에 저장하지 않습니다.','muted'));
  const art=F.drawings(model),opts=()=>({type,sample,name:n.value.trim()||model.title,uid,date:fmtDate()});
  function draw(){const b=F.toBinder(model,{...opts(),art:art.map((x,i)=>'usr-preview-'+i)});pages.replaceChildren();withState(b,()=>b.pages.forEach((pg,i)=>{const paper=basePaper(pg,i,false);paper.removeAttribute('id');const hole=paper.querySelector('.asset-missing');if(hole&&art[i]){const im=el('img','asset-img');im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(art[i]);im.alt='';hole.replaceWith(im)}const [w]=dimensions(),box=el('figure','ftp-page'),sc2=Math.min(1,(Math.min(340,(out.clientWidth||340)-4))/(w*96/25.4)),[,h]=dimensions();Object.assign(box.style,{width:w*sc2+'mm'});const hold=el('div','ftp-hold');Object.assign(hold.style,{width:w*sc2+'mm',height:h*sc2+'mm'});paper.style.transform='scale('+sc2+')';paper.style.transformOrigin='0 0';hold.append(paper);hold.inert=true;box.append(hold,el('figcaption','',(i+1)+'쪽'));pages.append(box)}))}
  async function save(){if(busy)return;if(T.usable(studio.templates||[]).length>=T.LIMIT){toast('개인 템플릿은 최대 '+T.LIMIT+'개까지 저장할 수 있습니다.');return}busy=true;go.disabled=true;go.textContent='저장하는 중';const added=[];
   try{const o=opts(),ids=[];for(const [i,s] of art.entries()){if(!s){ids.push(null);continue}const clean=A.sanitizeSVG(window.PADesignImporter?window.PADesignImporter.checkSvg?.(s)||s:s),m=await A.add(new File([clean],'form-'+(i+1)+'.svg',{type:'image/svg+xml'}),{name:(o.name+' '+(i+1)+'쪽 선과 무늬').slice(0,80),category:'illustration',collection:'HTML 서식',license:{type:li.value,source:source.name,note:q.info.rights||''},approved:false});added.push(m.id);await A.update(m.id,{hidden:true});ids.push(m.id)}
    const b=F.toBinder(model,{...o,art:ids});if(!valid(b))throw Error('서식을 앱 형식으로 옮기지 못했습니다.');const fixed=b.form.type==='fixed',t=T.create(b,{name:o.name,description:(fixed?'고정형 인쇄 서식':'편집 가능한 템플릿 · 입력칸 '+q.fields.length+'곳')+' · '+q.paper.label+' · '+q.pages+'쪽 · '+source.name,category:'note',tags:['HTML 서식',fixed?'고정형':'편집 가능',q.paper.name,...(mono?['흑백']:[])]},{uid,getAsset:id=>A.get(id)});
    if(!updateStudio(x=>{x.templates=Array.isArray(x.templates)?x.templates:[];x.templates.unshift(t)}))throw Error('저장 공간이 부족하거나 저장이 멈춰 있습니다.');
    if(!alive()){toast('「'+t.name+'」을 내 템플릿에 저장했습니다.');return}out.replaceChildren(p('「'+t.name+'」을 내 템플릿에 저장했습니다.','ftp-done'),p(fixed?'새 작업을 만들어 바로 인쇄하거나, 쪽을 복제해 여러 장을 만들 수 있습니다.':'새 작업에서 점선 칸을 누르면 글을 넣을 수 있습니다. 비워 둔 칸은 인쇄되지 않습니다.'),acts(button('이 템플릿으로 새로 만들기',()=>window.NBMyTemplatesUI.useTemplate(t),'primary'),button('내 템플릿 보기',()=>window.NBMyTemplatesUI.manager()),button('다른 파일 가져오기',()=>view())));zone.hidden=true;status.textContent=''}
   catch(e){for(const id of added)await A.remove(id).catch(()=>null);if(alive()){go.disabled=false;go.textContent='내 템플릿에 저장'}toast('저장하지 못했습니다. '+(e.message||''))}finally{busy=false}}
  draw()}
 if(given)take(given)}
const acts=(...n)=>{const d=el('div','studio-actions');d.append(...n);return d};
/* everything that will not look or behave as in the original, in plain words */
function lostNotes(q){const o=[];for(const f of q.fonts)if(!f.same)o.push('글꼴 '+(f.from||'이름 없음')+' 대신 앱의 '+F.FAMILY[f.family]+'로 인쇄합니다.');
 for(const x of q.lost)o.push(({'중간 굵기(500) 글자':'중간 굵기 글자는 보통 굵기로 나옵니다','예시 그림':'예시로 그려 둔 그림은 넣지 않고 빈칸으로 둡니다','칸보다 긴 예시 글(예시만 작게)':'칸보다 긴 예시 글은 예시를 넣을 때만 조금 작게 넣습니다','그림 안의 글자(기기 글꼴로 인쇄)':'그림 안의 글자는 기기에 있는 글꼴로 나옵니다','4.3pt보다 작은 글자':'4.3pt보다 작은 글자는 4.3pt로 키웁니다','기울임 글자':'기울임 글자는 바로 선 글자로 나옵니다'}[x.what]||x.what+'은(는) 옮기지 못해 뺐습니다')+' ('+x.count+'곳).');
 for(const [k,c] of Object.entries(q.dropped))o.push('지원하지 않는 요소 '+k+' '+c+'개를 뺐습니다.');if(q.externalImages)o.push('외부 그림 '+q.externalImages+'개는 가져오지 않습니다. 필요하면 앱에서 이미지를 넣어 주세요.');if(q.unknownClasses.length)o.push('모양을 알 수 없는 외부 규칙: '+q.unknownClasses.slice(0,8).join(', '));if(q.scriptDraws)o.push('이 파일은 스크립트로 화면 일부를 그립니다. 그 부분은 빠지므로 미리보기에서 빠진 것이 없는지 확인해 주세요.');return o}

/* one more button where personal templates are managed, and an offer when 「디자인 가져오기」 is given such a file */
const baseLibrary=libraryView;libraryView=function(){baseLibrary();document.querySelector('#mytplLibrary .studio-actions')?.append(button('HTML 서식 가져오기',()=>view()))};if(typeof $==='function'&&$('library'))$('library').onclick=libraryView;
window.PAFormTemplateUI={view,lostNotes};
})();
