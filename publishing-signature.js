/* PA-PHASE-F-PERSONAL-SIGNATURE-COLLECTION-01: a publishing signature = a named set of settings the engine already reads.
   - FIELDS is the only list of places a signature may write to. A value is a setting, null means "the engine's default".
     Manuscript, book information, photos, page numbers to start from and print colours are never part of a signature.
   - doc.pubSignature = {format,id,version,name,at,set:{path:{before?,value}},source:{the signature as applied},designUse?}.
     A book keeps its own copy, so editing or deleting a signature never reaches a finished book. reset() puts back only
     what still holds the signature's value.
   - Personal signatures live in one record (key 'signatures') of the prefs store of pa-design-library; the functions on
     that record are pure, the database call is design-library.js. No typesetting happens here.
   Not the dedicated signatures of signatures.js (doc.signature): books that use those are refused. */
(function(root){
'use strict';
const need=(g,f)=>root[g]||(typeof require==='function'?require(f):null);
const M=()=>need('NBEdModel','./editorial-model.js'),E=()=>need('PATypeElements','./type-elements.js'),A=()=>need('PADesignApply','./design-apply.js'),C=()=>need('NBBookCover','./book-cover.js'),B=()=>need('PABodyType','./body-type.js');
const FORMAT='pa-publishing-signature/1',USE='pa-pub-signature-use/1',KEY='signatures';
const copy=v=>JSON.parse(JSON.stringify(v)),same=(a,b)=>canon(a)===canon(b);
const canon=v=>v===undefined?'':JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:1)):x);
const fail=(m,code)=>Object.assign(Error(m),{code});

/* ---- settings ---- */
const PARTS=Object.freeze({trim:'판형',layout:'여백과 제본',type:'글꼴과 크기',color:'색',body:'본문',heading:'제목 단계',quote:'성경 본문과 인용문',note:'각주와 출처',original:'원어',table:'표와 그림 설명',flow:'줄바꿈과 쪽 흐름',cover:'표지 디자인',parts:'책 구성'});
const num=(lo,hi)=>v=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi?v:undefined,pick=(...l)=>v=>l.includes(v)?v:undefined,bool=v=>typeof v==='boolean'?v:undefined;
const hex=v=>typeof v==='string'&&/^#[0-9a-f]{3,8}$/i.test(v)?v:undefined,obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const font=v=>typeof v==='string'&&Object.hasOwn(M().BOOK_FONTS,v)?v:undefined;
const only=(v,rules)=>{if(!obj(v))return;const o={};for(const [k,x] of Object.entries(v)){const y=Object.hasOwn(rules,k)?rules[k](x):undefined;if(y===undefined)return;o[k]=y}return o};
const element=k=>v=>{const c=obj(v)&&E().clean({[k]:v})[k];return c&&same(c,v)?c:undefined};
const recolor=v=>{if(!obj(v))return;const o={};for(const [k,x] of Object.entries(v)){if(!hex(k)||!hex(x))return;o[k]=x}return o};
/* what belongs to one book (photo, title line breaks) stays out of a signature */
const OVERRIDE={bg:hex,accent:hex,titleFont:pick('serif','sans'),hideArt:bool,recolor,titleScale:num(.7,1.4)};
const FIELDS=(()=>{const o={},f=(part,path,label,ok)=>{o[path]={part,label,ok}};
 f('trim','page.preset','판형',v=>v==='custom'||Object.hasOwn(M().PRESETS,v)?v:undefined);f('trim','page.width','너비',num(70,420));f('trim','page.height','높이',num(70,420));
 f('layout','page.binding','제본',pick('duplex','simplex','ring','perfect'));f('layout','page.mirror','좌우 대칭 여백',bool);for(const [k,l] of [['inner','안쪽 여백'],['outer','바깥 여백'],['top','위 여백'],['bottom','아래 여백']])f('layout','page.margins.'+k,l,num(5,80));
 f('type','bookStyle.bodyFont','본문 글꼴',font);f('type','bookStyle.headFont','제목 글꼴',font);f('type','bookStyle.size','본문 크기',num(7,16));
 for(const [k,l] of [['title','장·대단원 제목 색'],['sub','작은 제목 색'],['accent','강조색'],['orn','장식 색'],['quote','인용문 바탕'],['rule','선 색'],['body','본문 색'],['field','장 시작 바탕'],['fieldInk','장 시작 글자색']]){f('color','bookStyle.colors.'+k,l,hex);f('color','designColors.'+k,l,hex)}
 f('body','bookStyle.leading','줄 간격',num(1.2,2.4));f('body','bookStyle.indent','첫 줄 들여쓰기',num(0,4));f('body','bookStyle.gap','문단 사이',num(0,30));f('body','bookStyle.align','정렬',pick('justify','left'));f('body','typo.para','본문 세부',element('para'));f('body','typo.list','목록',element('list'));
 f('heading','bookStyle.headScale','제목 크기 비율',num(.5,2));f('heading','bookStyle.opener','장 시작 모양',v=>M().OPENERS.includes(v)?v:undefined);for(const [k,l] of [['title','장 제목'],['h1','대제목'],['h2','중제목'],['h3','소제목']])f('heading','typo.'+k,l,element(k));
 f('quote','typo.scripture','성경 본문',element('scripture'));f('quote','typo.quote','독립 인용문',element('quote'));
 f('note','typo.note','각주·미주',element('note'));f('note','typo.bib','참고문헌·출처',element('bib'));f('note','numbering.notes','주석 자리',pick('footnote','endnote'));f('note','numbering.footnotes','주석 번호',pick('document','chapter'));
 f('original','typo.heb','본문 속 히브리어',element('heb'));f('original','typo.grc','본문 속 헬라어',element('grc'));f('original','typography.tableWords','표 안의 원어 낱말',pick('keep','split'));
 f('table','tableStyle','표 스타일',v=>M().TABLE_STYLES.some(x=>x[0]===v)?v:undefined);f('table','typo.table','표 글자',element('table'));f('table','typo.caption','표·그림 제목과 설명',element('caption'));f('table','typeRules','도표 최소 글자',v=>only(v,{diagram:num(9,14),diagramMin:num(7,11),table:num(6,12),note:num(6,12),caption:num(6,12),body:num(7,14)}));
 f('flow','typography.lineBreak','한글 줄바꿈',pick('syllable','word','balanced'));f('flow','typography.tracking','글자 사이',num(-.05,.1));f('flow','layout.headFlow','제목과 첫 내용을 함께 배치',bool);f('flow','layout.tableSplit','긴 표 나누기',v=>only(v,{minRows:num(1,50),minEachSide:num(1,50)}));
 f('cover','coverSpec.design','표지 디자인',v=>typeof v==='string'&&/^[\w-]{1,40}$/.test(v)?v:undefined);f('cover','coverSpec.override','표지 색과 서체',v=>only(v,OVERRIDE));
 f('parts','numbering.chapterRecto','장을 오른쪽에서 시작',bool);f('parts','numbering.showHead','면주',bool);f('parts','numbering.folio','쪽 번호 자리',pick('outer','center'));f('parts','toc.levels','목차 단계',v=>Array.isArray(v)&&v.length<=6&&v.every(x=>['chapter','h1','h2','h3'].includes(x))?v.slice():undefined);
 for(const v of Object.values(o))Object.freeze(v);return Object.freeze(o)})();
const at=(o,p)=>p.split('.').reduce((x,k)=>x==null?undefined:x[k],o);
const put=(o,p,v)=>{const a=p.split('.'),l=a.pop();let x=o;for(const k of a){if(v===undefined&&x[k]==null)return;x=x[k]=x[k]&&typeof x[k]==='object'?x[k]:{}}if(v===undefined)delete x[l];else x[l]=v};
/* null and missing are the same thing: the engine's default */
const raw=v=>v===undefined?null:v;
function cleanSet(set){if(!obj(set))throw fail('설정이 없습니다.','BAD');const o={};for(const p of Object.keys(FIELDS))if(Object.hasOwn(set,p)){if(set[p]===null){if(p.startsWith('page.'))throw fail('설정 값이 올바르지 않습니다: '+FIELDS[p].label,'BAD');o[p]=null;continue}const v=FIELDS[p].ok(set[p]);if(v===undefined)throw fail('설정 값이 올바르지 않습니다: '+FIELDS[p].label,'BAD');o[p]=v}
 for(const p of Object.keys(set))if(!Object.hasOwn(FIELDS,p))throw fail('알 수 없는 설정입니다: '+String(p).slice(0,40),'BAD');if(!Object.keys(o).length)throw fail('설정이 없습니다.','BAD');return o}
const refs=l=>{if(!Array.isArray(l))return [];return l.map(d=>{if(!obj(d)||!/^[A-Za-z0-9._-]{1,64}$/.test(d.id||''))throw fail('참조한 디자인 정보가 올바르지 않습니다.','BAD');return {id:d.id,version:String(d.version||'').slice(0,20),kind:String(d.kind||'').slice(0,30),name:String(d.name||d.id).slice(0,80),hash:/^[0-9a-f]{64}$/.test(d.hash||'')?d.hash:''}})};

/* ---- from a book ---- */
/* a value the book holds that a signature cannot carry is reported, never bent */
function capture(doc,{cover=true}={}){if(doc.signature)throw fail('전용 시그니처로 조판한 책의 설정은 저장할 수 없습니다.','DEDICATED');const set={},left=[];
 for(const [p,f] of Object.entries(FIELDS)){if(f.part==='cover'&&(!cover||!doc.coverSpec?.design))continue;let v=at(doc,p);
  if(p==='coverSpec.override'&&obj(v))v=Object.fromEntries(Object.entries(v).filter(([k])=>Object.hasOwn(OVERRIDE,k)));
  if(v===undefined||v===null){if(!p.startsWith('page.'))set[p]=null;continue}
  const ok=f.ok(v);if(ok===undefined){left.push(f.label);if(!p.startsWith('page.'))set[p]=null}else set[p]=copy(ok)}
 const u=doc.designUse,on=new Set(u?A().status(doc).map(x=>x.id):[]),designs=u&&Array.isArray(u.items)?u.items.filter(i=>on.has(i.id)).map(i=>({id:i.id,version:i.version,kind:i.kind,name:i.design.name.ko||i.design.name.en,hash:i.hash})):doc.pubSignature?.source?.designs||[];
 return {set,designs:refs(designs),left}}

/* ---- on a book ---- */
const text=(p,v)=>{if(v===null||v===undefined)return '기본';const T=E(),W={duplex:'양면',simplex:'단면',ring:'링 제본',perfect:'무선 제본',justify:'양쪽 맞춤',left:'왼쪽 맞춤',syllable:'글자 단위',word:'어절 단위',balanced:'어절 우선, 벌어지면 낱말 안에서',keep:'나누지 않음',split:'좁으면 나눔',footnote:'쪽 아래',endnote:'미주',document:'책 전체',chapter:'장마다',page:'쪽마다',outer:'바깥쪽',center:'가운데',classic:'기본',low:'낮게 시작',field:'색 바탕',numeral:'큰 숫자',rule:'선'};
 if(p.startsWith('typo.'))return Object.entries(v).map(([k,x])=>{const d=T.PROPS[k];return d[0]+' '+(k==='font'?(M().BOOK_FONTS[x]?.label||x):d[1]==='pick'?d[2][x]:x+(d[3]||''))}).join(', ');
 if(p==='tableStyle')return (M().TABLE_STYLES.find(x=>x[0]===v)||[0,v])[1];if(p==='coverSpec.design')return C()?.DESIGNS.find(d=>d.id===v)?.name||v;if(p==='page.preset')return trimName(v);
 if(/Font$/.test(p))return M().BOOK_FONTS[v]?.label||M().BOOK_FONTS[v]?.fam?.replace(/"/g,'')||v;if(p==='toc.levels')return v.map(x=>({chapter:'장',h1:'대제목',h2:'중제목',h3:'소제목'})[x]).join(', ')||'없음';if(obj(v))return '따로 정함';if(v===true)return '예';if(v===false)return '아니요';
 if(typeof v==='number')return v+(p==='bookStyle.size'||p==='bookStyle.gap'?'pt':/^page\./.test(p)?'mm':p==='bookStyle.indent'?'자':p==='typography.tracking'?'em':'배');return Object.hasOwn(W,v)?W[v]:String(v)};
const trimName=id=>{for(const g of M().PRESET_GROUPS||[])for(const [k,l] of g[1])if(k===id)return l;const p=M().PRESETS[id];return p?id+' ('+p[0]+'×'+p[1]+')':'직접 입력'};
/* what applying would do here. set: {path:value}; skip: parts left alone by the person */
function plan(doc,set,{skip=[]}={}){const drop=new Set(skip),conflicts=[];
 if(doc.signature)return {ok:false,write:{},changes:[],conflicts:['전용 시그니처로 조판한 책에는 적용할 수 없습니다.']};
 const has=part=>!drop.has(part)&&Object.keys(set).some(p=>FIELDS[p].part===part);
 if(doc.pod&&doc.pod.platform&&(has('trim')||has('layout'))){drop.add('trim');drop.add('layout');conflicts.push('인쇄처 규격으로 만든 책이라 판형과 여백은 그대로 둡니다.')}
 if(has('cover')&&set['coverSpec.design']&&C()&&!C().DESIGNS.some(d=>d.id===set['coverSpec.design'])){drop.add('cover');conflicts.push('표지 디자인을 이 앱에서 찾을 수 없어 지금 표지를 그대로 둡니다.')}
 const g=p=>!drop.has(FIELDS[p].part)&&Object.hasOwn(set,p)?set[p]:at(doc,p),room=()=>g('page.width')-g('page.margins.inner')-g('page.margins.outer')>=60&&g('page.height')-g('page.margins.top')-g('page.margins.bottom')>=90;
 if(!room()&&has('layout')){drop.add('layout');conflicts.push('이 판형에는 여백이 너무 넓어 지금 여백을 그대로 둡니다.')}
 if(!room()&&has('trim')){drop.add('trim');conflicts.push('지금 여백에 비해 판형이 작아 판형을 그대로 둡니다.')}
 const write={};for(const [p,v] of Object.entries(set))if(!drop.has(FIELDS[p].part))write[p]=v;
 if(Object.hasOwn(write,'coverSpec.design')){const own=Object.fromEntries(Object.entries(doc.coverSpec?.override||{}).filter(([k])=>!Object.hasOwn(OVERRIDE,k)));write['coverSpec.override']={...(set['coverSpec.override']||{}),...own}}
 const changes=Object.entries(write).filter(([p,v])=>!same(raw(at(doc,p)),v)&&!(p==='coverSpec.override'&&!Object.keys(v).length&&!at(doc,p))).map(([p,v])=>({path:p,part:FIELDS[p].part,label:FIELDS[p].label,from:text(p,at(doc,p)),to:text(p,v)})).filter(c=>c.from!==c.to);
 if(changes.some(c=>c.path==='tableStyle')&&(doc.blocks||[]).some(b=>b.tableStyle))conflicts.push('표마다 따로 고른 모양은 그대로 둡니다.');
 return {ok:true,write,changes,conflicts,dropped:[...drop]}}
const KEYS=['page','bookStyle','designColors','typography','typo','tableStyle','typeRules','layout','numbering','toc','coverSpec','designUse','pubSignature'];
const HOLD=['bookStyle.colors','bookStyle','designColors','typography','typo','layout','coverSpec'];
const COVER={'coverSpec.spineMm':0,'coverSpec.platform':'kyobo','coverSpec.bleed':3,'coverSpec.front':true};
function tidy(doc,had){for(const p of HOLD){const v=at(doc,p);if(obj(v)&&!Object.keys(v).length&&!had?.includes(p))put(doc,p,undefined)}return doc}
const holds=(doc,p,s)=>same(raw(at(doc,p)),raw(s.value));
/* sig: {id,version,name,set,designs}. Everything is prepared on a copy; the book changes in one step or not at all */
function apply(doc,sig,opt={}){const set=cleanSet(sig.set),next=copy(doc);reset(next);const pl=plan(next,set,opt);if(!pl.ok)throw fail(pl.conflicts[0],'DEDICATED');
 const used={},w={...pl.write},had=HOLD.filter(p=>obj(at(next,p)));if(w['coverSpec.design']&&!next.coverSpec)for(const [p,v] of Object.entries(COVER))w[p]=v;
 const old=next.designUse;delete next.designUse;
 for(const [p,v] of Object.entries(w)){const b=at(next,p);used[p]={...(b===undefined?{}:{before:copy(b)}),value:copy(v)};put(next,p,v===null?undefined:copy(v))}
 next.pubSignature={format:USE,id:sig.id,version:sig.version,name:sig.name,at:opt.at||new Date().toISOString(),set:used,had,source:{id:sig.id,version:sig.version,name:sig.name,set,designs:refs(sig.designs)},...(old?{designUse:old}:{})};
 for(const k of KEYS)if(next[k]===undefined)delete doc[k];else doc[k]=next[k];return doc}
/* designs chosen after the signature are taken back with it, because they stand on its values */
function reset(doc){const u=doc.pubSignature;if(!u||u.format!==USE)return doc;if(doc.designUse)A().reset(doc);for(const [p,s] of Object.entries(u.set||{}))if((Object.hasOwn(FIELDS,p)||Object.hasOwn(COVER,p))&&holds(doc,p,s))put(doc,p,s.before);
 if(u.designUse)doc.designUse=u.designUse;delete doc.pubSignature;return tidy(doc,u.had)}
function status(doc){const u=doc&&doc.pubSignature;if(!u||u.format!==USE)return null;const l=Object.entries(u.set||{});return {id:u.id,version:u.version,name:u.name,at:u.at,fields:l.length,changed:l.filter(([p,s])=>!holds(doc,p,s)).length,later:!!doc.designUse}}

/* ---- put together from checked designs ---- */
const ORDER=['typography','literary','layout','color'];
function neutral(trim='kb-sinkuk',binding='duplex'){const d=M().newDoc({preset:trim,binding});d.numbering.chapterRecto=false;d.numbering.showHead=true;M().applyFlow(d);d.bookStyle={...M().BOOK_DEFAULT};return d}
/* designs: [{design,hash}] from the library. overlaps: settings two designs both decide; the later one wins and is named */
function compose({base=null,trim='',designs=[],cover}={}){const d=neutral(trim||undefined),keep=[];if(base){for(const [p,v] of Object.entries(cleanSet(base.set)))put(d,p,v===null?undefined:copy(v));if(trim&&trim!==base.set['page.preset'])d.page=M().pageFor(trim,d.page.binding);const kinds=new Set(designs.map(x=>x.design.kind));keep.push(...refs(base.designs).filter(x=>!kinds.has(x.kind)))}
 const overlaps=[],by={};for(const x of [...designs].sort((a,b)=>ORDER.indexOf(a.design.kind)-ORDER.indexOf(b.design.kind))){const name=x.design.name.ko||x.design.name.en;for(const s of A().plan(x.design))for(const [f,v] of s.fields){if(by[f]&&!same(by[f].v,v))overlaps.push({label:s.label,used:name,instead:by[f].name});by[f]={v,name}}A().apply(d,x.design,x.hash)}
 if(cover!==undefined){if(cover)d.coverSpec={design:cover};else delete d.coverSpec}
 const c=capture(d);return {set:c.set,designs:refs([...keep,...c.designs]),overlaps,left:c.left}}

/* ---- personal signatures: pure functions on the stored record ---- */
const GENRES=Object.freeze({bible:'성경 연구',academic:'학술',pastoral:'목회·설교',devotion:'묵상',geography:'성경 지리',classic:'고전',reading:'독서 연구',literary:'문학·에세이',education:'교육·교재',other:'기타'});
const MINE=/^my-[a-z0-9]{8,24}$/,LIMIT={items:500,versions:200,bytes:4e6};
const newId=()=>'my-'+Array.from({length:2},()=>Math.random().toString(36).slice(2,10).padEnd(8,'0')).join('').slice(0,16);
const line=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,n),stamp=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT/.test(v)?v.slice(0,30):'';
const blank=()=>({key:KEY,format:FORMAT,items:[],favorites:[],recent:[],base:null});
function check(x){if(!obj(x)||!MINE.test(x.id||''))throw fail('시그니처 번호가 올바르지 않습니다.','BAD');const name=line(x.name,60);if(!name)throw fail('시그니처 이름이 없습니다.','BAD');if(!Array.isArray(x.versions)||!x.versions.length||x.versions.length>LIMIT.versions)throw fail('버전 기록이 없습니다: '+name,'BAD');
 const versions=x.versions.map((v,i)=>{if(!obj(v)||v.version!==i+1)throw fail('버전 순서가 올바르지 않습니다: '+name,'BAD');return {version:v.version,at:stamp(v.at),note:line(v.note,120),set:cleanSet(v.set),designs:refs(v.designs)}});
 return {id:x.id,name,description:line(x.description,300),genre:Object.hasOwn(GENRES,x.genre)?x.genre:'other',from:line(x.from,64),created:stamp(x.created),versions}}
/* a stored item that no longer passes the checks is kept as it is and only counted */
function read(rec){const s=rec&&rec.format===FORMAT&&Array.isArray(rec.items)?rec:null;if(rec&&!s)throw fail('저장된 출판 시그니처를 읽을 수 없습니다. 저장된 내용은 그대로 둡니다.','DAMAGED');const o={...blank(),...(s||{})},items=[],broken=[];for(const x of o.items)try{items.push(check(x))}catch(e){broken.push(line(x&&x.name,60)||'이름 없음')}
 const ids=l=>Array.isArray(l)?l.filter(x=>typeof x==='string'):[];return {items,broken,favorites:ids(o.favorites),recent:ids(o.recent),base:typeof o.base==='string'?o.base:null}}
const state=rec=>{read(rec);return rec?copy(rec):blank()};
const find=(s,id)=>{const x=s.items.find(i=>i&&i.id===id);if(!x)throw fail('시그니처를 찾을 수 없습니다. 다른 창에서 지웠을 수 있습니다.','GONE');return x};
const now=()=>new Date().toISOString();
const Ops={
 create(rec,{name,description='',genre='other',set,designs=[],from='',id=newId()}){const s=state(rec);if(s.items.length>=LIMIT.items)throw fail('시그니처는 '+LIMIT.items+'개까지 저장합니다.','FULL');if(s.items.some(x=>x&&x.id===id))throw fail('같은 번호의 시그니처가 있습니다.','CONFLICT');s.items.push(check({id,name,description,genre,from,created:now(),versions:[{version:1,at:now(),set,designs}]}));return s},
 /* equal settings make no new version */
 revise(rec,id,{set,designs=[],note=''}){const s=state(rec),x=find(s,id),l=x.versions[x.versions.length-1];if(same(cleanSet(set),l.set)&&same(refs(designs),refs(l.designs)))return s;if(x.versions.length>=LIMIT.versions)throw fail('버전은 '+LIMIT.versions+'개까지 보관합니다. 복제해서 이어 가세요.','FULL');x.versions.push({version:l.version+1,at:now(),note,set:cleanSet(set),designs:refs(designs)});check(x);return s},
 describe(rec,id,{name,description,genre}){const s=state(rec),x=find(s,id);Object.assign(x,{name:line(name,60),description:line(description,300),genre});Object.assign(x,check(x));return s},
 remove(rec,id){const s=state(rec);find(s,id);s.items=s.items.filter(x=>!(x&&x.id===id));s.favorites=s.favorites.filter(x=>x!==id);s.recent=s.recent.filter(x=>x!==id);if(s.base===id)s.base=null;return s},
 favorite(rec,id,on){const s=state(rec);s.favorites=s.favorites.filter(x=>x!==id);if(on)s.favorites.unshift(id);return s},
 base(rec,id){const s=state(rec);s.base=id||null;return s},
 used(rec,id){const s=state(rec);s.recent=[id,...s.recent.filter(x=>x!==id)].slice(0,8);return s},
 /* choices: {id:'add'|'copy'|'skip'} from compare(). What is here is never replaced */
 merge(rec,pack,choices={}){const s=state(rec);for(const r of compare(rec,pack)){const c=choices[r.item.id]??r.suggest;if(c==='skip')continue;
   if(r.state==='new')s.items.push(r.item);else if(r.state==='newer')find(s,r.item.id).versions.push(...r.item.versions.slice(find(s,r.item.id).versions.length));else if(r.state==='conflict'&&c==='copy')s.items.push(check({...r.item,id:newId(),name:line(r.item.name,48)+' (가져온 것)',from:r.item.id}))}
  if(s.items.length>LIMIT.items)throw fail('시그니처는 '+LIMIT.items+'개까지 저장합니다.','FULL');const ids=new Set(s.items.map(x=>x&&x.id));for(const f of pack.favorites)if((ids.has(f)||COLLECTION(f))&&!s.favorites.includes(f))s.favorites.push(f);return s}};
const settled=v=>({set:v.set,designs:refs(v.designs)});
/* new · same · newer (the file continues this one) · older · conflict (same number, different content) */
function compare(rec,pack){const {items}=read(rec);return pack.items.map(item=>{const mine=items.find(x=>x.id===item.id),alike=x=>same(x.versions.map(settled),item.versions.map(settled));if(!mine)return {item,state:'new',suggest:'add'};if(items.some(x=>(x.id===item.id||x.from===item.id)&&alike(x)))return {item,state:'same',suggest:'skip'};
 const n=Math.min(mine.versions.length,item.versions.length);if(!same(mine.versions.slice(0,n).map(settled),item.versions.slice(0,n).map(settled)))return {item,state:'conflict',suggest:'copy'};return item.versions.length>n?{item,state:'newer',suggest:'add'}:{item,state:'older',suggest:'skip'}})}
function pack(rec,ids=null){const s=read(rec),items=s.items.filter(x=>!ids||ids.includes(x.id));if(!items.length)throw fail('내보낼 시그니처가 없습니다.','EMPTY');return JSON.stringify({format:FORMAT,app:'Paper Atelier',exported:now(),items,favorites:ids?[]:s.favorites},null,1)}
/* the whole file is right, or nothing is read from it */
function unpack(txt){if(typeof txt!=='string'||txt.length>LIMIT.bytes)throw fail('파일이 너무 큽니다.','BAD');let v;try{v=JSON.parse(txt.replace(/^\ufeff/,''))}catch{throw fail('파일이 손상되었거나 JSON이 아닙니다.','BAD')}
 if(!obj(v)||typeof v.format!=='string'||!v.format.startsWith('pa-publishing-signature/'))throw fail('출판 시그니처 파일이 아닙니다.','BAD');if(v.format!==FORMAT)throw fail('더 새로운 앱에서 만든 파일입니다. 앱을 새로 고친 뒤 다시 여세요.','NEWER');
 if(!Array.isArray(v.items)||!v.items.length||v.items.length>LIMIT.items)throw fail('파일에 시그니처가 없습니다.','BAD');const items=v.items.map(check);if(new Set(items.map(x=>x.id)).size!==items.length)throw fail('같은 시그니처가 두 번 들어 있습니다.','BAD');return {items,favorites:Array.isArray(v.favorites)?v.favorites.filter(x=>typeof x==='string'&&x.length<=64):[]}}
/* designs a signature was made from that are not in the library here (its values are complete without them) */
const missing=(designs,have)=>refs(designs).filter(d=>!have.some(e=>e.id===d.id&&(!d.version||e.version===d.version)&&(!d.hash||e.hash===d.hash)));

const COLL=()=>need('PASignatureCollections','./signature-collections.js'),SHOW=()=>need('PAShowcaseDesigns','./showcase-designs.js'),COLLECTION=id=>COLL()?.get(id)||SHOW()?.get(id)||null;
/* one form for both kinds: what apply() takes */
const latest=x=>{const v=x.versions[x.versions.length-1];return {id:x.id,version:v.version,name:x.name,set:v.set,designs:v.designs}};
const api={FORMAT,USE,KEY,PARTS,FIELDS,GENRES,trimName,text,cleanSet,capture,plan,apply,reset,status,neutral,compose,check,read,find,compare,pack,unpack,missing,latest,same,...Ops};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PAPubSignature=api;
})(typeof globalThis!=='undefined'?globalThis:this);
