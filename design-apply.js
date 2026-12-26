/* PA-SIGNATURE-DESIGN-ASSET-IMPORT-01 Phase D: a library design applied to one book.
   - Only designs in VERIFIED (exact content hash) can be applied. A design is added here after its real PDF was checked.
   - Which setting goes where is decided by design-compat.js alone. A setting the engine does not take is never converted:
     it stays in the copy of the design kept in the book and is listed as not applied.
   - doc.designUse = {format, items:[design + hash], set:{field:{before,value,by}}}. Manuscript, notes, pictures, cover
     and trim size are not touched. reset() puts back only fields that still hold the design's value, so a later change
     made by the person stays. */
(function(root){
'use strict';
const C=()=>root.PADesignCompat||require('./design-compat.js');
const FORMAT='pa-design-use/1';
const VERIFIED=Object.freeze({
 'PA-TY-01':'3b9f6276a75f2b884e1782c55115153cb1d12909fb9e6cb7a80d573249bae4a7',
 'PA-LY-01':'d5802eec16d18cb46d2072255ce77278cf825246e7a6fb4bc463c791faa76248',
 'PA-CL-01':'22fbf671ed8d4744589982e498960ed832127f3583e200de6b0354b872121abe',
 'PA-TY-03':'59ac0e98198404ef57cedc677f3a7d5e113d386f94d15ebe825a98ac51888cd5',
 'PA-TY-04':'4018f23f7bf6aab6726c291736af6e962d1fc966853b15840a4e272795bc0124',
 'PA-TY-06':'d16301ffb27d188c3e48801b892e45f1192f2d7e9797061a91a9a120c276cd0c',
 'PA-TY-12':'901359f58ba5c4131195c822e4a5a7103fe81811da5f3e4a7500d544d8ca4cdd',
 'PA-LY-09':'ad2a0977a36055292e07b7c94c3cffd3f138d1ad9ebc06fd4ed9844cda0ed61d',
 'PA-LY-11':'fac99cb95c4a282129a448187ace18d55fc6f87cd4907efcd0b0a96eb3b96eba',
 'PA-LT-01':'94f35a2c915c0d463559381a7f9304c45477bad4917e4a22c9f2abf44c32820d',
 'PA-LT-07':'ca1669c176e7570322af6ff561741b359b2fa873e4fd969f6e3dbb13c86764cb',
 'PA-CL-02':'a93f4dad844af4e88b079e3038ca3374481b5c1b68fb00acf67c5f357dd3128c',
 'PA-CL-04':'549335553a8e218562ee5caea8435ab5266766beb9f86d1a0030a8ab361c26e8',
 'PA-CL-07':'34388f065847b5dcae7e741548fd12ebc1e65dc7d9addeed676ad18b2e6e47c2',
 'PA-CL-11':'e1d6bab6a1ca8fc42c00ce78d797f1baebc0e221296b263b9a35f62e2be2e5eb'});
const NAMES=Object.freeze({'PA-TY-01':'고전 학술서','PA-LY-01':'고전적인 단행본 조판','PA-CL-01':'고전 학술',
 'PA-TY-03':'성경 연구서','PA-TY-04':'히브리어 문헌학','PA-TY-06':'신학 총서','PA-TY-12':'프리미엄 묵상집','PA-LY-09':'문학적 독서 중심 조판','PA-LY-11':'교육 및 연구 노트 조판','PA-LT-01':'고전 문학','PA-LT-07':'목회 칼럼','PA-CL-02':'성경 연구','PA-CL-04':'르네상스 고전','PA-CL-07':'성경 지리','PA-CL-11':'프리미엄 묵상'});
const LABEL={'page.trim.width':'판형 너비','page.trim.height':'판형 높이','page.margin.inner':'안쪽 여백','page.margin.outer':'바깥 여백','page.margin.top':'위 여백','page.margin.bottom':'아래 여백','page.mirror':'좌우 대칭 여백','grid.columns':'단 수','grid.baseline':'기준선 간격','grid.gap':'단 사이','grid.notes':'주석 영역','grid.rail':'옆단','grid.units':'격자 수','grid.measure':'글줄 너비',
 'type.body.font':'본문 글꼴','type.heading.font':'제목 글꼴','type.note.font':'각주 글꼴','type.latin.font':'영문 글꼴','type.hebrew.font':'히브리어 글꼴','type.greek.font':'헬라어 글꼴','type.body.size':'본문 크기','type.body.leading':'줄 간격','type.body.indent':'첫 줄 들여쓰기','type.body.gap':'문단 사이','type.body.align':'정렬','type.body.break':'한글 줄바꿈','type.body.tracking':'글자 사이','type.heading.ratio':'제목 단계 비율','type.hebrew.scale':'히브리어 크기 비율','type.greek.scale':'헬라어 크기 비율',
 'color.ink':'본문 색','color.accent':'강조색','color.accent2':'보조 강조색','color.heading':'장·대단원 제목 색','color.subheading':'작은 제목 색','color.quote':'인용문 글자색','color.rule':'선 색','color.paper':'종이색','color.caption':'그림 설명 색','color.folio':'쪽 번호 색','color.note':'각주 색','color.original':'원어 색','color.crossref':'상호 참조 색','color.table':'표 강조색','color.map':'지도 강조색','cover.color.background':'표지 바탕색','cover.color.title':'표지 제목 색','cover.color.subtitle':'표지 부제 색','cover.color.spine':'책등 색','note.placement':'각주 자리','quote.style':'인용문 모양',
 'folio.position':'쪽 번호 자리','opener.drop':'장 시작 위치','opener.dropcap':'첫 글자 장식','plate.art':'도판 그림','plate.mode':'도판 배치','section.break':'장면 전환 표시','type.body.first':'첫 문단 모양'};
const FONT=()=>(root.NBEdModel||require('./editorial-model.js')).BOOK_FONTS;
/* the only places a design may write to; other `to` texts of the table only explain */
const FIELD=/^(page\.(width|height|mirror|margins\.(inner|outer|top|bottom))|bookStyle\.\w+|bookStyle\.colors\.\w+|typography\.lineBreak)$/;
const at=(o,p)=>p.split('.').reduce((x,k)=>x==null?undefined:x[k],o);
const put=(o,p,v)=>{const a=p.split('.'),l=a.pop();let x=o;for(const k of a){if(v===undefined&&x[k]==null)return;x=x[k]=x[k]&&typeof x[k]==='object'?x[k]:{}}if(v===undefined)delete x[l];else x[l]=v};
const copy=v=>JSON.parse(JSON.stringify(v));
const canApply=(d,hash)=>!!d&&Object.hasOwn(VERIFIED,d.id)&&VERIFIED[d.id]===hash;
/* every setting of the design: what is set in the book, or why it is not */
function plan(d){const F=FONT();return C().assess(d).settings.map(s=>{const v=s.value.value,use=s.state==='supported'||s.apply===true,to=!use||!s.to?[]:(Array.isArray(s.to)?s.to:[s.to]).filter(t=>FIELD.test(t)),val=/\.font$/.test(s.path)?Object.keys(F).find(k=>F[k].fam==='"'+v[0]+'"'):s.path==='type.body.break'?'word':v;
 return {path:s.path,label:LABEL[s.path]||s.path,value:v,unit:s.value.unit||'',state:s.state,note:s.note||'',fields:val===undefined?[]:to.map(t=>[t,val])}})}
function fieldsOf(doc,d){const out=new Map(plan(d).flatMap(s=>s.fields));
 if(out.has('page.mirror')&&(doc.page.binding!=='simplex')!==out.get('page.mirror'))out.set('page.binding',out.get('page.mirror')?'duplex':'simplex');
 /* a book without its own global style keeps its type sizes: colours alone go to designColors */
 const styled=!!doc.bookStyle||[...out.keys()].some(k=>/^bookStyle\.(?!colors\.)/.test(k));
 return styled?out:new Map([...out].map(([k,v])=>[k.replace(/^bookStyle\.colors\./,'designColors.'),v]))}
const holds=(doc,f,s)=>at(doc,f)===s.value;
function tidy(doc){for(const p of ['bookStyle.colors','bookStyle','designColors','typography']){const v=at(doc,p);if(v&&typeof v==='object'&&!Object.keys(v).length)put(doc,p,undefined)}return doc}
/* writes into doc. force: the app's own sample page in the library, never a book */
function apply(doc,design,hash,{force=false}={}){if(!force&&!canApply(design,hash))throw Error('아직 책에 적용할 수 없는 디자인입니다.');if(!force&&doc.signature)throw Error('시그니처 조판을 쓰는 책에는 적용할 수 없습니다.');
 const next=copy(doc),old=next.designUse&&next.designUse.format===FORMAT?next.designUse:{items:[],set:{}},gone=new Set(old.items.filter(i=>i.kind===design.kind).map(i=>i.id)),set={...old.set};
 for(const [f,s] of Object.entries(old.set))if(gone.has(s.by)){if(holds(next,f,s))put(next,f,s.before);delete set[f]}
 tidy(next);
 for(const [f,value] of fieldsOf(next,design)){const was=set[f]&&holds(next,f,set[f])?set[f].before:at(next,f);put(next,f,value);set[f]={...(was===undefined?{}:{before:was}),value,by:design.id}}
 const m=next.page.margins;if(next.page.width-m.inner-m.outer<60||next.page.height-m.top-m.bottom<90)throw Error('이 책의 판형에는 여백이 너무 넓은 디자인입니다.');
 if(!force)next.designUse={format:FORMAT,items:[...old.items.filter(i=>i.kind!==design.kind),{id:design.id,version:design.version,kind:design.kind,hash,design:copy(design)}],set};
 for(const k of ['page','bookStyle','designColors','typography','designUse'])if(next[k]===undefined)delete doc[k];else doc[k]=next[k];return doc}
function reset(doc){const u=doc.designUse;if(!u)return doc;for(const [f,s] of Object.entries(u.set||{}))if(holds(doc,f,s))put(doc,f,s.before);delete doc.designUse;return tidy(doc)}
/* designs that still shape the book; changed = fields the person set differently afterwards */
function status(doc){const u=doc&&doc.designUse;if(!u||!Array.isArray(u.items))return [];return u.items.map(i=>{const own=Object.entries(u.set||{}).filter(([,s])=>s.by===i.id);return {id:i.id,kind:i.kind,name:i.design.name.ko||i.design.name.en,fields:own.length,changed:own.filter(([f,s])=>!holds(doc,f,s)).length}}).filter(i=>i.fields>i.changed)}
const api={FORMAT,VERIFIED,NAMES,LABEL,canApply,plan,apply,reset,status};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PADesignApply=api;
})(typeof globalThis!=='undefined'?globalThis:this);
