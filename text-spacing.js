/* Shared physical text spacing for HTML preview, print and PDF rendering. */
(function(root){
'use strict';
const supported=new Set(['text','lines','box','check','grid','dots','shape','link']);
const ruled=q=>['lines','check'].includes(q.type);
function number(v,defaultValue,min,max){if(v==null||v==='')return defaultValue;v=Number(v);return Number.isFinite(v)?Math.min(max,Math.max(min,v)):defaultValue}
function settings(lineHeight,tracking,fit){return {lineHeight:number(lineHeight,5.5,2,25),tracking:number(tracking,0,-.5,1.5),fit:!!fit}}
function apply(q,o){if(!supported.has(q.type))return false;q.textLineHeight=o.lineHeight;q.tracking=o.tracking;q.fitNoteLines=!!o.fit&&ruled(q);return true}
function layout(q,p){
 const spacing=number(q.spacing??p.spacing,7,2,25);
 const requestedFont=number(q.font,3.5,1.5,20),fit=q.fitNoteLines===true&&ruled(q);
 const font=fit?Math.min(requestedFont,spacing*.8):requestedFont;
 const exact=q.textLineHeight!=null;
 const lineHeight=fit?spacing:exact?number(q.textLineHeight,5.5,2,25):font*number(q.leading,1.55,1,2.5);
 return {font,lineHeight,tracking:number(q.tracking,0,-.5,1.5),spacing,fit,exact};
}
const api={settings,apply,layout,ruled,supported};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBTextSpacing=api;
})(typeof globalThis!=='undefined'?globalThis:this);
