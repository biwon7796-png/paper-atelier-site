/* JUDE-STUDIO-OBSIDIAN-BRIDGE-01 — 「Obsidian 저장」 for a typeset manuscript and for the production record of a binder.
   The manuscript text comes from the existing Markdown export (NBPublishing.markdown). Documents are only read.
   Rights and approval of design assets are copied as they are recorded; nothing is marked cleared or approved here.
   Vault rules live in obsidian-bridge.js (the same file in BibleNote and DeepReading). */
(function(root){
'use strict';
const text=v=>v==null?'':String(v);
const cell=v=>text(v).replace(/\|/g,'\\|').replace(/\s+/g,' ').trim()||'—';
const table=(head,rows)=>['| '+head.join(' | ')+' |','| '+head.map(()=>'---').join(' | ')+' |',...rows.map(r=>'| '+r.map(cell).join(' | ')+' |')].join('\n');
const lines=l=>l.filter(x=>x&&text(x[1]).trim()).map(([k,v])=>'- '+k+': '+text(v).replace(/\s+/g,' ').trim()).join('\n');
/* {heb|…} {grc|…} {tr|…} are typesetting marks: the note keeps the letters inside, unchanged */
const plainMarks=s=>s.replace(/\{(?:heb|grc|tr)\|([^}]*)\}/g,'$1');
const RIGHTS_NOTE='*앱에 기록된 상태를 그대로 옮긴 것이며 이용 허락이나 출판 승인이 아닙니다.*';
const KEEP=['final_pdf','final_pdf_sha256'];
const url=()=>root.location?root.location.origin+root.location.pathname:'';
function manuscript(doc){const P=root.NBPublishing,I=doc.bookInfo||{},pack=doc.package||{},rights=(pack.rights||[]).filter(Boolean),cover=doc.coverSpec&&doc.coverSpec.design,title=I.title||doc.title||'제목 없는 원고';
 const kind=I.isbn||cover?'출판':'저술',author=I.author||doc.researcher||'';
 const md=plainMarks(P.markdown(doc)).replace(/^# .*\n+/,'').trim();if(!md)throw Error('저장할 원고 내용이 없습니다.');
 const figures=(doc.blocks||[]).filter(b=>b.type==='figure'),pod=doc.pod||{},img=pod.imageRights;
 const rows=rights.map(r=>[r.id,[r.artist,r.credit].filter(Boolean).join(', '),r.license,r.status||'확인 필요']);
 const body=['## 편집 원고','',md,'','## 제작 기록','',lines([['분류',kind],['부제',I.subtitle||doc.subtitle],['지은이',author],['옮긴이',I.translator],['엮은이',I.editor],['출판사',I.publisher],['ISBN',I.isbn],['판·쇄',I.edition],['발행일',I.date],['저작권 표기',I.copyright],['판형',doc.page&&doc.page.width+'×'+doc.page.height+'mm'],['표지 디자인',cover],['POD 플랫폼',pod.platform],['그림',figures.length?figures.length+'점 (이미지 파일은 Paper Atelier에 있음)':''],['참고문헌',(doc.bibliography||[]).length?doc.bibliography.length+'건':''],['출판 패키지',pack.bookId]]),
  '','## 디자인 자산의 권리 상태','',RIGHTS_NOTE,'',rows.length?table(['자산','제작자·출처','이용 조건','상태'],rows):figures.length?'그림 '+figures.length+'점의 권리 기록이 없습니다. 확인이 필요합니다.':'권리 기록이 필요한 그림이 없습니다.',...(img&&img.state?['','이미지 권리 사용자 기록: '+(img.state==='approved'?'확인함':'확인 전')+(img.note?' — '+text(img.note).replace(/\s+/g,' '):'')]:[])].join('\n');
 const approval=pack.approval?(typeof pack.approval==='string'?pack.approval:JSON.stringify(pack.approval)):'';
 return {app:'Paper Atelier',id:'paperatelier/document/'+doc.id,title,author,group:kind,type:kind+' 원고',passages:[],created:doc.created||'',updated:doc.modified||'',
  sources:pack.bookId?['출판 패키지 '+pack.bookId]:[],verification:approval?'패키지에 적힌 승인 기록: '+approval:'원본에 표기 없음',ai:'원본에 AI 표시 없음',rights:rows.length?'자산별 권리 상태는 본문 참조':'UNVERIFIED',scope:'저술·출판 원고',
  tags:[],topics:[],links:[...(author?[{name:author,by:'user',why:'지은이'}]:[]),...(I.series?[{name:I.series,by:'user',why:'시리즈'}]:[]),{name:title,by:'auto',why:'같은 제목'}],
  extra:{classification:kind,...(I.isbn?{isbn:I.isbn}:{}),design_rights:rows.length?rows.map(r=>r[0]+': '+r[3]):figures.length?['그림 '+figures.length+'점: 권리 기록 없음']:[]},keep:KEEP,
  location:'Paper Atelier › 전문 편집 › '+title,url:url(),body,files:[]}}
function binder(b){const S=root.NBAssetStore,name=b.name||'이름 없는 바인더',ids=S?S.refs(b):[];
 const label=t=>(S.LICENSES.find(x=>x[0]===t)||[,'확인 필요'])[1];
 const rows=ids.map(id=>{const m=S.get(id);if(!m)return [id,'기록을 찾지 못함','확인 필요','확인 필요'];const l=m.license||{};return [m.name+' ('+id+')',[l.author,l.source].filter(Boolean).join(' · '),label(l.type),[m.status==='approved'?'승인됨':'승인 전',m.jdal&&m.jdal.rights?'권리 '+m.jdal.rights:''].filter(Boolean).join(' · ')]});
 const body=['## 제작 기록','',lines([['분류','디자인'],['판형',b.size+' · '+b.width+'×'+b.height+'mm'],['방향',b.orientation==='landscape'?'가로':'세로'],['여백 (위·아래·왼쪽·오른쪽·제본)',[b.mt,b.mb,b.ml,b.mr,b.gutter].map(v=>v??0).join(' · ')+'mm'],['쪽수',(b.pages||[]).length+'쪽'],['디자인 자산',ids.length+'점']]),'','*페이지에 적은 글은 옮기지 않습니다. 원본은 Paper Atelier 서재에 있습니다.*','','## 디자인 자산의 권리 상태','',RIGHTS_NOTE,'',rows.length?table(['자산','제작자·출처','이용 조건','상태'],rows):'라이브러리 디자인 자산을 쓰지 않았습니다.'].join('\n');
 return {app:'Paper Atelier',id:'paperatelier/binder/'+b.projectId,title:name,author:'',group:'디자인',type:'디자인 제작 기록',passages:[],created:'',updated:'',sources:[],verification:'원본에 표기 없음',ai:rows.some(r=>r[2]===label('ai-generated'))?'AI 생성 자산 포함 (본문 표 참조)':'원본에 AI 표시 없음',rights:rows.length?'자산별 권리 상태는 본문 참조':'UNVERIFIED',scope:'디자인 제작 기록',tags:[],topics:[],links:[{name,by:'auto',why:'같은 제목'}],
  extra:{classification:'디자인',design_rights:rows.map(r=>r[0]+': '+r[3])},keep:KEEP,location:'Paper Atelier › 내 서재 › '+name,url:url(),body,files:[]}}
/* the PDF stays where it is: only its place in the vault (or its name) and its hash are noted */
async function withPdf(vaultDir,make){const [h]=await root.showOpenFilePicker({types:[{description:'PDF',accept:{'application/pdf':['.pdf']}}]});const f=await h.getFile(),bytes=new Uint8Array(await f.arrayBuffer());
 if(new TextDecoder('latin1').decode(bytes.subarray(0,5))!=='%PDF-')throw Error('PDF 파일이 아닙니다.');
 const path=await vaultDir.resolve(h).catch(()=>null),p=make();p.extra.final_pdf=path?'[['+path.join('/')+']]':f.name+' (보관함 밖에 있음)';p.extra.final_pdf_sha256=await root.JudeObsidian.sha256(bytes);return p}
function run(make){const U=root.JudeObsidianUI;/* no new storage key: the folder handle sits in the store the agent folder already uses */
 U.configure({db:'nb-agent-sync',store:'h',key:'obsidian-vault',accent:'#23364D',fileName:p=>root.NBFileName.file(p.title,'Obsidian','md')});
 return U.save(async()=>make(),{more:typeof root.showOpenFilePicker==='function'?[{label:'최종 PDF 위치 연결',run:dir=>withPdf(dir,make)}]:[]})}
const api={manuscript,binder,withPdf,run,saveManuscript:doc=>run(()=>manuscript(doc))};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else{root.NBObsidian=api;
 root.NBUX?.registerOutput?.({title:'Obsidian 저장',desc:'제작 기록과 디자인 자산의 권리 상태를 보관함에 저장',run:()=>run(()=>binder(state))})}
})(typeof window!=='undefined'?window:globalThis);
