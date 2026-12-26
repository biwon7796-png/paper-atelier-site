/* PA-SIGNATURE-DESIGN-ASSET-IMPORT-01 Phase D: 문서 설정 → 「내 디자인 적용」. Compares this book now and with the design, drawn by
   the same engine as the preview and the PDF, then applies or takes back. One undo step each. */
(function(){
'use strict';
const A=window.PADesignApply,L=window.PADesignLibrary,U=window.NBEdUI,R=window.NBEdRender,J=window.PADesignJdp;if(!A||!L||!U||!R||!J)return;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const button=(t,f,c='ghost')=>{const b=el('button','edu-btn '+c,t);b.type='button';b.onclick=f;return b};
const say=t=>{if(typeof toast==='function')toast(t)};
const WORD={justify:'양쪽 맞춤',left:'왼쪽 맞춤','keep-all':'어절 단위','1':'1단','1col':'1단','2':'2단','2col':'2단','3':'3단',asym:'비대칭 단',rail:'옆단 있음',none:'없음',hairline:'가는 선','bottom-center':'아래 가운데','bottom-outer':'아래 바깥쪽','no-indent':'들여쓰기 없음','lead-bold':'첫 줄 강조',em:'자',ratio:''};
const show=s=>{const v=Array.isArray(s.value)?s.value[0]:s.value===true?'예':s.value===false?'아니요':s.value;return typeof v==='string'&&Object.hasOwn(WORD,v)?WORD[v]:v+(Object.hasOwn(WORD,s.unit)?WORD[s.unit]:s.unit||'')};
async function sheet(doc,label){const r=await R.render(doc,null,{measureHost:document.getElementById('eduRoot')||document.body}),b=doc.blocks,c=b.findIndex(x=>x.type==='chapter'),t=b.slice(Math.max(0,c)).find(x=>x.type==='para')||b.find(x=>x.type==='para');
 const pages=r.pages.filter(p=>!p.classList.contains('ed-outer-cover')),pg=t&&pages.find(p=>p.querySelector('#blk-'+CSS.escape(t.id)))||pages[0],box=el('figure','dau-page'),frame=el('div','dau-frame');box.append(frame,el('figcaption','edu-muted',label+' · '+r.pageCount+'쪽'));
 const page=pg.cloneNode(true);page.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));page.inert=true;frame.append(page);
 box.fit=()=>{const w=frame.clientWidth,k=w/(doc.page.width*96/25.4);page.style.transform='scale('+k+')';page.style.transformOrigin='0 0';page.style.margin='0';frame.style.height=doc.page.height*96/25.4*k+'px'};return box}
function lists(d){const w=el('div'),all=A.plan(d),used=s=>s.fields.length>0||s.state==='supported',on=all.filter(used),off=all.filter(s=>!used(s)),row=(s,why)=>el('li',null,s.label+' '+show(s)+(why&&s.note?' — '+s.note:''));
 const add=(t,xs)=>{if(!xs.length)return;const x=el('details','edu-help');const u=el('ul','dau-list');u.append(...xs);x.append(el('summary',null,t+' '+xs.length+'개'),u);w.append(x)};
 add('책에 반영',on.map(s=>row(s,true)));add('반영하지 않음',off.map(s=>row(s,true)));
 const gone=[...Object.keys(d.preserved||{}),...(d.unread||[])];if(gone.length)w.append(el('p','edu-muted','디자인에 보관만 하는 정보 '+gone.length+'개'));return w}
async function open(){const doc=U.state;if(!doc)return;let lib;try{lib=(await L.list()).designs}catch(e){return say('디자인 라이브러리를 열지 못했습니다. '+e.message)}
 if(U.state!==doc)return;const can=lib.filter(e=>A.canApply(e.design,e.hash)),now=A.status(doc),body=[],go=button('이 책에 적용',()=>{},'primary');go.id='dauApply';go.disabled=true;let x;
 if(now.length)body.push(el('p',null,'지금 적용한 디자인: '+now.map(i=>i.name+' ('+J.KINDS[i.kind].label+')'+(i.changed?', 직접 바꾼 값 '+i.changed+'개':'')).join(', ')));
 if(doc.signature)body.push(el('p','edu-warn','시그니처 조판을 쓰는 책에는 아직 적용할 수 없습니다.'));
 else if(!can.length)body.push(el('p',null,'적용할 수 있는 디자인이 라이브러리에 없습니다. 「내 서재」의 「나의 디자인 라이브러리」에서 먼저 가져오세요.'),el('p','edu-muted','지금 적용할 수 있는 디자인: '+Object.values(A.NAMES).join(', ')));
 else{const s=el('select');s.id='dauPick';s.setAttribute('aria-label','디자인');s.append(new Option('디자인 고르기',''),...can.map((e,i)=>new Option((e.design.name.ko||e.design.name.en)+' · '+J.KINDS[e.design.kind].label,i)));const f=el('label','edu-field');f.append(el('span',null,'디자인'),s);
  const view=el('div','dau-compare'),info=el('div'),note=el('p','edu-muted',lib.length>can.length?'라이브러리의 나머지 '+(lib.length-can.length)+'개는 아직 책에 적용할 수 없습니다.':'');note.setAttribute('role','status');body.push(f,note,view,info);let turn=0,before=null;
  s.onchange=async()=>{const me=++turn;go.disabled=true;view.replaceChildren();info.replaceChildren();if(s.value==='')return;const e=can[+s.value];note.textContent='이 책으로 비교하는 중입니다.';
   try{const base=JSON.parse(JSON.stringify(doc)),next=A.apply(JSON.parse(JSON.stringify(doc)),e.design,e.hash);before=before||await sheet(base,'지금');const after=await sheet(next,'적용하면');if(me!==turn||!view.isConnected)return;view.replaceChildren(before,after);before.fit();after.fit();info.replaceChildren(lists(e.design));note.textContent='원고와 표지는 바뀌지 않습니다.';
    go.disabled=false;go.onclick=()=>{if(U.state!==doc){x();return}try{U.edit(d=>A.apply(d,e.design,e.hash));x();say((e.design.name.ko||e.design.name.en)+' 디자인을 적용했습니다.')}catch(err){note.textContent=err.message}}}
   catch(err){if(me===turn)note.textContent='적용할 수 없습니다. '+err.message}}}
 const back=doc.designUse?button('적용 전으로 되돌리기',()=>{if(U.state!==doc)return x();U.edit(d=>A.reset(d));x();say('디자인을 적용하기 전으로 되돌렸습니다. 원고는 그대로입니다.')}):null;if(back)back.id='dauReset';
 x=U.dialog('내 디자인 적용',body,[...(can.length&&!doc.signature?[go]:[]),...(back?[back]:[]),button('닫기',()=>x())])}
window.PADesignApplyUI={open,sheet};
})();
