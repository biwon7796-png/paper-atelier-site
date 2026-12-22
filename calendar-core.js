/* PA-PRINT-PRODUCT-EXPANSION-01 — shared calendar rules. Every calendar and monthly planner starts on Sunday
   (일 월 화 수 목 금 토). Dates are calendar dates (no time zone shifts); "today" is Korean time (Asia/Seoul).
   No holidays are shown: no verified holiday data is bundled. */
(function(root){
'use strict';
const WEEKDAYS=Object.freeze(['일','월','화','수','목','금','토']);
const pad=n=>String(n).padStart(2,'0');
function todayKST(now=new Date()){try{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const g=t=>p.find(x=>x.type===t).value;return g('year')+'-'+g('month')+'-'+g('day')}catch(e){const k=new Date(now.getTime()+9*3600e3);return k.getUTCFullYear()+'-'+pad(k.getUTCMonth()+1)+'-'+pad(k.getUTCDate())}}
function parseYM(date){const m=/^(\d{4})-(\d{2})/.exec(String(date||''));if(m){const y=+m[1],mo=+m[2]-1;if(mo>=0&&mo<12)return [y,mo]}const t=todayKST().split('-');return [+t[0],+t[1]-1]}
const isLeap=y=>y%4===0&&(y%100!==0||y%400===0);
const daysIn=(y,m)=>[31,isLeap(y)?29:28,31,30,31,30,31,31,30,31,30,31][m];
/* weekday of the 1st, Sunday = 0 (Zeller-free: UTC date math, independent of the device time zone) */
const firstWeekday=(y,m)=>new Date(Date.UTC(y,m,1)).getUTCDay();
/* cells for a month grid starting on Sunday: '' for leading/trailing blanks; length is a multiple of 7 (4–6 weeks) */
function cells(date){const [y,m]=parseYM(date),f=firstWeekday(y,m),n=daysIn(y,m);return Array.from({length:Math.ceil((f+n)/7)*7},(_,i)=>i-f+1>0&&i-f+1<=n?String(i-f+1):'')}
const weeks=date=>cells(date).length/7;
const api={WEEKDAYS,todayKST,parseYM,isLeap,daysIn,firstWeekday,cells,weeks};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBCalendar=api;
})(typeof globalThis!=='undefined'?globalThis:this);
