/* NB-PHASE03-ASSET-LIBRARY-INTEGRATION-01: Jude Design Asset Library (JDAL) package inspection.
   Input: the NoteBinder package ZIP made by `jdal.py export-notebinder` (package_format jdal-notebinder/2).
   inspect() checks structure, manifest, SHA-256, image format and size, SVG safety, approval and rights, duplicates,
   and returns an import plan. Nothing is stored here; NBAssetStore.addOfficial() stores the plan in one transaction.
   No absolute JDAL path is kept: imported originals live in the browser and in binder backups. */
(function(root){
'use strict';
const Z=root.NBZip||(typeof require==='function'&&require('./zip-reader.js'));
const S=()=>root.NBAssetStore||(typeof require==='function'&&require('./asset-store.js'));
const FORMAT='jdal-notebinder/2';
const CATEGORIES=Object.freeze([['Botanical','꽃과 식물'],['Watercolor','수채화'],['Emboss_Deboss','양각·음각'],['Gold_Silver','금박·은박'],['Wax_Seals','인장'],['Ribbon_Lace_Pearl','리본·레이스·진주'],['Light_Glitter','빛·반짝이'],['Paper_Texture','종이·텍스처'],['Korean_Art','한국적 장식'],['Sacred_Art','신앙적 장식'],['Nature_Seasons','자연·계절'],['Frames_Borders','테두리·모서리'],['Patterns','패턴'],['Backgrounds','배경'],['Stickers','스티커'],['Typography_Ornaments','타이포그래피 장식']].map(Object.freeze));
const COLLECTIONS=Object.freeze([['Modern_Luxury','Modern Luxury'],['Pure_Emboss','Pure Emboss'],['Botanical_Art','Botanical Art'],['Dreamy_Light','Dreamy Light'],['Nordic_Minimal','Nordic Minimal'],['Romantic_Atelier','Romantic Atelier'],['Artistic_Watercolor','Artistic Watercolor'],['Korean_Modern','Korean Modern'],['Editorial_Chic','Editorial Chic'],['Playful_Pop','Playful Pop'],['Sacred_Elegance','Sacred Elegance'],['Nature_Seasons','Nature & Seasons']].map(Object.freeze));
/* personal / built-in assets use the 7 NoteBinder categories; map them onto the 16 browsing categories */
const FROM_NB={seal:'Wax_Seals',border:'Frames_Borders',corner:'Frames_Borders',paper:'Paper_Texture',illustration:'Backgrounds',ornament:'Typography_Ornaments',sticker:'Stickers'};
const NB_LICENSES=['own','commissioned','purchased','cc0','cc-by','ai-generated'];
const ID_RE=/^JDA-[A-Z]{3}-\d{6}(?:-V\d{3})?$/;
const browseCategory=m=>m?.jdal?.category||FROM_NB[m?.category]||'Stickers';
const catLabel=id=>(CATEGORIES.find(c=>c[0]===id)||[,id])[1];
const colLabel=id=>(COLLECTIONS.find(c=>c[0]===id)||[,id])[1];
const nbId=assetId=>'jda-'+String(assetId).toLowerCase().replace(/^jda-/,'');
const strList=(v,n=30,len=40)=>Array.isArray(v)&&v.length<=n&&v.every(x=>typeof x==='string'&&x.length<=len);
function validJdal(j){return !!(j&&ID_RE.test(j.assetId)&&/^v\d{3}$/.test(j.version)&&(j.versionOf===''||ID_RE.test(j.versionOf))&&CATEGORIES.some(c=>c[0]===j.category)&&strList(j.collections,12,40)&&strList(j.tags)&&strList(j.mood)&&strList(j.seasonal)&&strList(j.liturgical)&&strList(j.uses)
 &&Array.isArray(j.colors)&&j.colors.length<=8&&j.colors.every(c=>c&&/^#[0-9a-f]{6}$/.test(c.hex)&&Number.isFinite(c.ratio))&&typeof j.transparency==='boolean'&&typeof j.approvedBy==='string'&&j.approvedBy.trim()&&j.rights==='VERIFIED'&&typeof j.usage==='string'&&j.usage.length<=600&&['ALLOWED','NOT_ALLOWED','UNVERIFIED'].includes(j.commercial)&&j.package&&typeof j.package.name==='string')}
async function sha256(u8){const h=await (root.crypto||require('crypto').webcrypto).subtle.digest('SHA-256',u8);return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')}
const dec=new TextDecoder('utf-8');
const mimeOf=(u8,ext)=>{if(ext==='svg')return 'image/svg+xml';const r=S().rasterSize(u8);return r?r[0]:null};
/* existing: {bySha: Map(sha -> asset id), byJdal: Map(JDAL asset id -> sha)} from the current store */
async function inspect(u8,{existing={bySha:new Map(),byJdal:new Map()},onProgress=()=>{},packageName='package.zip'}={}){
 const errors=[],warnings=[],items=[],err=m=>errors.push(m);
 let entries;try{entries=Z.list(u8)}catch(e){return {ok:false,errors:[e.message],warnings,items}}
 const tops=new Set(entries.map(e=>e.name.split('/')[0]));const prefix=tops.size===1&&entries.every(e=>e.name.includes('/'))?[...tops][0]+'/':'';
 const byName=new Map(entries.map(e=>[e.name.slice(prefix.length),e]));
 for(const need of ['ASSET_MANIFEST.json','SHA256SUMS.txt','LICENSES.md','design-intake/intake.json'])if(!byName.has(need))err('필수 파일 없음: '+need);
 if(errors.length)return {ok:false,errors,warnings,items};
 const files=new Map();let n=0;
 try{for(const [name,e] of byName){files.set(name,await Z.read(u8,e));onProgress(++n/byName.size*.5,'압축 해제 '+n+'/'+byName.size)}}catch(e){return {ok:false,errors:[e.message],warnings,items}}
 let man,intake;try{man=JSON.parse(dec.decode(files.get('ASSET_MANIFEST.json')));intake=JSON.parse(dec.decode(files.get('design-intake/intake.json')))}catch{return {ok:false,errors:['매니페스트(JSON)를 읽을 수 없습니다.'],warnings,items}}
 if(man.library!=='Jude Design Asset Library'||man.project!=='NoteBinder')err('Jude Design Asset Library의 NoteBinder 패키지가 아닙니다.');
 if(man.package_format!==FORMAT)err('지원하지 않는 패키지 형식: '+(man.package_format||'(없음)')+' — JDAL jdal.py 0.2.1 이상으로 다시 내보내 주세요.');
 if(!Array.isArray(man.assets)||!man.assets.length||man.assets.length>1000)err('매니페스트의 자산 목록이 올바르지 않습니다.');
 if(!Array.isArray(intake)||intake.length!==(man.assets||[]).length)err('intake.json과 매니페스트의 자산 수가 다릅니다.');
 if(errors.length)return {ok:false,errors,warnings,items};
 /* SHA256SUMS: every file except itself must be listed, and every listed file must match */
 const sums=new Map();for(const line of dec.decode(files.get('SHA256SUMS.txt')).split(/\r?\n/)){if(!line.trim())continue;const m=/^([0-9a-f]{64})  (.+)$/.exec(line);if(!m){err('SHA256SUMS.txt 형식 오류');break}sums.set(m[2],m[1])}
 for(const name of files.keys())if(name!=='SHA256SUMS.txt'&&!sums.has(name))err('목록에 없는 파일이 들어 있습니다: '+name);
 for(const name of sums.keys())if(!files.has(name))err('SHA256SUMS에 있는 파일이 없습니다: '+name);
 const hashes=new Map();let k=0;for(const [name,data] of files){if(name==='SHA256SUMS.txt')continue;const h=await sha256(data);hashes.set(name,h);if(sums.has(name)&&sums.get(name)!==h)err('SHA-256 불일치 (변조 또는 손상): '+name);onProgress(.5+(++k/files.size)*.4,'해시 검사')}
 if(errors.length)return {ok:false,errors,warnings,items};
 const seenId=new Set(),seenSha=new Set();
 man.assets.forEach((a,i)=>{
  const where=(a&&a.asset_id||('#'+(i+1)))+': ',it=intake.find(x=>'design-intake/'+x.file===a.package_file);
  if(!a||!ID_RE.test(a.asset_id)){err(where+'자산 ID 형식 오류');return}
  if(seenId.has(a.asset_id))err(where+'패키지 안에서 자산 ID 중복');seenId.add(a.asset_id);
  if(!it){err(where+'intake.json 항목 없음');return}
  const data=files.get(a.package_file);if(!data){err(where+'파일 없음 '+a.package_file);return}
  const h=hashes.get(a.package_file);if(h!==a.sha256)err(where+'매니페스트 SHA-256과 파일이 다릅니다');
  if(seenSha.has(h))err(where+'패키지 안에 같은 파일이 두 번 있습니다');seenSha.add(h);
  if(a.approval_status!=='APPROVED'||!String(a.approved_by||'').trim())err(where+'캡틴 승인 기록이 없는 자산 (승인 상태 '+(a.approval_status||'없음')+')');
  if(a.rights_status!=='VERIFIED')err(where+'권리 검증이 끝나지 않은 자산 ('+(a.rights_status||'없음')+')');
  if(!NB_LICENSES.includes(it.license)||!NB_LICENSES.includes(a.license_type==='public-domain'?'cc0':a.license_type))err(where+'라이선스 정보 오류 ('+it.license+')');
  if(!S().CATEGORIES.some(c=>c[0]===a.notebinder_category)||it.category!==a.notebinder_category)err(where+'NoteBinder 분류 오류');
  if(!CATEGORIES.some(c=>c[0]===a.category))err(where+'JDAL 카테고리 오류');
  const ext=(/\.([a-z0-9]+)$/.exec(a.package_file)||[])[1],mime=mimeOf(data,ext),fmt=mime&&S().FORMATS[mime];
  if(!mime||!['png','jpg','webp','svg'].includes(ext)||(fmt!==ext&&!(fmt==='jpg'&&ext==='jpg')))err(where+'이미지 형식이 확장자와 다르거나 허용되지 않는 형식입니다');
  let w=a.width_px,hh=a.height_px;
  if(mime==='image/svg+xml'){try{const t=S().sanitizeSVG(dec.decode(data));[w,hh]=S().svgSize(t)}catch(e){err(where+e.message)}}
  else if(mime){const r=S().rasterSize(data);if(!r||r[1]!==a.width_px||r[2]!==a.height_px)err(where+'실제 해상도가 매니페스트와 다릅니다');if(data.length>S().LIMITS.raster)err(where+'25MB 초과');if(Math.max(a.width_px,a.height_px)>S().LIMITS.maxSide)err(where+'한 변 12000px 초과');else if(Math.max(a.width_px,a.height_px)<1500)warnings.push(where+'긴 변 '+Math.max(a.width_px,a.height_px)+'px — 큰 크기로 인쇄하면 해상도가 부족할 수 있습니다')}
  if(errors.length)return;
  const id=nbId(a.asset_id),dupe=existing.bySha.get(h),known=existing.byJdal.get(a.asset_id);
  if(known&&known!==h){err(where+'같은 자산 ID가 다른 파일로 이미 등록되어 있습니다 (새 버전은 새 ID로 내보내야 합니다)');return}
  const meta={id,name:String(a.name_ko||it.name).slice(0,80),category:a.notebinder_category,collection:a.collections?.[0]?colLabel(a.collections[0]).slice(0,60):'',mime,width:w,height:hh,bytes:data.length,status:'approved',
   license:{type:it.license,source:String(it.source||'').slice(0,300),author:String(it.author||'').slice(0,120),note:String(it.note||'').slice(0,500)},sha256:h,source:'official',addedAt:new Date().toISOString(),
   jdal:{assetId:a.asset_id,version:a.version,versionOf:a.version_of||'',category:a.category,subcategory:String(a.subcategory||'').slice(0,40),collections:(a.collections||[]).slice(0,12),tags:(a.tags||[]).slice(0,30),description:String(a.description||'').slice(0,500),
    transparency:!!a.transparency,mood:a.mood_tags||[],seasonal:a.seasonal_tags||[],liturgical:a.liturgical_tags||[],uses:a.intended_uses||[],colors:(a.dominant_colors||[]).slice(0,8).map(c=>({hex:c.hex,ratio:c.ratio})),
    approvedBy:String(a.approved_by),approvedAt:String(a.approved_at||''),rights:a.rights_status,usage:String(a.usage_conditions||'').slice(0,600),commercial:a.commercial_use_status||'UNVERIFIED',creator:String(a.creator||'').slice(0,120),
    package:{name:String(packageName).slice(0,120),format:FORMAT,manifestCreatedAt:String(man.created_at||'')}}};
  if(!validJdal(meta.jdal)||!S().validMeta(meta)){err(where+'자산 정보 검증 실패');return}
  items.push({action:dupe?'duplicate':'add',existingId:dupe||null,meta,bytes:data});
 });
 onProgress(1,'검사 완료');
 const ok=!errors.length;
 return {ok,errors,warnings,items:ok?items:[],summary:ok?{add:items.filter(x=>x.action==='add').length,duplicate:items.filter(x=>x.action==='duplicate').length,total:items.length}:null,manifest:ok?{created_at:man.created_at,approved_by:man.approved_by_for_notebinder||[]}:null};
}
const api={FORMAT,CATEGORIES,COLLECTIONS,FROM_NB,browseCategory,catLabel,colLabel,nbId,validJdal,sha256,inspect};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBJdalPackage=api;
})(typeof globalThis!=='undefined'?globalThis:this);
