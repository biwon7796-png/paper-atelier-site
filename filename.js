/* JUDE-STUDIO-COMMON-EXPORT-FILENAME-01 (1.0) — one place that names every file saved from Paper Atelier.
   Document files: 문서제목_자료유형[_세부조건].확장자   Whole-app backups: PaperAtelier_자료유형_YYYYMMDD_HHMMSS.확장자
   Same rules as DeepReading's FileName (docs/JUDE-STUDIO-COMMON-EXPORT-FILENAME-01.md).
   Outer names only: names inside a ZIP or a publication package are kept, because hashes and lists point to them. */
(function(root){
'use strict';
const MAX=180;/* UTF-8 bytes for one part (60 Korean letters) */
const size=c=>{const n=c.codePointAt(0);return n<0x80?1:n<0x800?2:n<0x10000?3:4};
function clean(s,fallback='제목 없음'){
 s=String(s??'').normalize('NFC').replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g,'').replace(/[\t\n\r]+/g,' ')
  .replace(/\s*[\\/:*?"<>|\x00-\x1f\x7f]+\s*/g,'_').replace(/_{2,}/g,'_').replace(/\s+/g,' ').replace(/^[_ .]+/,'');
 let out='',n=0;for(const c of s){n+=size(c);if(n>MAX)break;out+=c}
 out=out.replace(/[_ .]+$/,'').replace(/^(con|prn|aux|nul|com\d|lpt\d)(?=\.|$)/i,'_$1');
 return out||fallback}
const base=(title,type,detail)=>[clean(title),clean(type,'자료').replace(/ /g,''),detail?clean(detail,'').replace(/ /g,''):''].filter(Boolean).join('_');
const file=(title,type,ext,detail)=>base(title,type,detail)+'.'+ext;
const two=n=>String(n).padStart(2,'0');
const stamp=(d=new Date())=>d.getFullYear()+two(d.getMonth()+1)+two(d.getDate())+'_'+two(d.getHours())+two(d.getMinutes())+two(d.getSeconds());
const backup=(type,ext,d)=>base('PaperAtelier',type)+'_'+stamp(d)+'.'+ext;
const api={clean,base,file,backup,stamp};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBFileName=api;
})(typeof window!=='undefined'?window:globalThis);
