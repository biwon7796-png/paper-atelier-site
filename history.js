/* Bounded, project-scoped editor undo/redo; no changes to persisted binder schema. */
(function(root){
'use strict';
const cloneValue=v=>JSON.parse(JSON.stringify(v));
function contentKey(state){const {active,...content}=state;return JSON.stringify(content)}
/* Handwriting (page.ink) can be long, and a stroke only adds to it: the steps hold a short name for it and share the strokes. */
const strokeSum=new WeakMap(),inkName=new WeakMap();
function sum(text,h1=0xdeadbeef,h2=0x41c6ce57){for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}return [h1>>>0,h2>>>0]}
function nameOf(ink){let n=inkName.get(ink);if(!n){const of=l=>l.map(s=>{let q=strokeSum.get(s);if(!q){q=sum(JSON.stringify(s)).join('.');strokeSum.set(s,q)}return q}),parts=ink.L?ink.L.flatMap(({s,...l})=>[JSON.stringify(l),...of(s)]):of(ink.s);n=parts.length+'-'+sum(ink.v+'|'+ink.box+'|'+parts.join()).join('-');inkName.set(ink,n)}return n}
const hasInk=p=>!!p&&!!p.ink&&(Array.isArray(p.ink.s)||Array.isArray(p.ink.L));
class EditHistory{
 constructor(initial,{limit=50,budget=12*1024*1024}={}){this.limit=limit;this.budget=budget;this.inks=new Map();this.reset(initial)}
 capture(value){let v=value;const inks=[];if(Array.isArray(value.pages)&&value.pages.some(hasInk))v={...value,pages:value.pages.map(p=>{if(!hasInk(p))return p;const name=nameOf(p.ink);if(!this.inks.has(name))this.inks.set(name,p.ink);inks.push(name);return {...p,ink:{kept:name}}})};return {project:value.projectId||null,key:contentKey(v),state:JSON.stringify(v),inks}}
 open(entry){const v=JSON.parse(entry.state);if(entry.inks.length)for(const p of v.pages)if(p.ink&&p.ink.kept)p.ink=this.inks.get(p.ink.kept);return v}
 tidy(){if(this.inks.size<=this.limit*2)return;const used=new Set([...this.past,...this.future,this.current].flatMap(e=>e.inks));for(const n of this.inks.keys())if(!used.has(n))this.inks.delete(n)}
 reset(value){this.past=[];this.future=[];this.inks.clear();this.current=this.capture(value);this.group=null}
 breakGroup(){this.group=null}
 observe(value,group=null){
  const next=this.capture(value);
  if(next.project!==this.current.project){this.reset(value);return}
  if(next.key===this.current.key){this.current=next;return}
  if(group===null||group!==this.group||!this.past.length)this.past.push(this.current);
  this.current=next;this.future=[];this.group=group;
  // If native text undo returned to the opening value, drop the redundant entry.
  if(this.past.at(-1)?.key===next.key){this.past.pop();this.group=null}
  while(this.past.length>this.limit||this.past.reduce((sum,x)=>sum+x.state.length*2,0)>this.budget)this.past.shift();
  this.tidy()
 }
 undo(){if(!this.past.length)return null;this.future.push(this.current);this.current=this.past.pop();this.group=null;return this.open(this.current)}
 redo(){if(!this.future.length)return null;this.past.push(this.current);this.current=this.future.pop();this.group=null;return this.open(this.current)}
 get canUndo(){return this.past.length>0}
 get canRedo(){return this.future.length>0}
}
function duplicateBlock(block,uid,offset=3){const q=cloneValue(block);q.id=uid();q.x=Math.max(0,Math.min(100-q.w,q.x+offset));q.y=Math.max(0,Math.min(100-q.h,q.y+offset));return q}
function duplicatePage(page,uid){const q=cloneValue(page),before=q.id;q.id=uid();q.blocks.forEach(b=>{b.id=uid();if(b.targetPage===before)b.targetPage=q.id});return q}
const api={EditHistory,duplicateBlock,duplicatePage};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NoteBinderHistory=api;
})(typeof globalThis!=='undefined'?globalThis:this);
