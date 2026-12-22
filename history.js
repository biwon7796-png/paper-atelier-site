/* Bounded, project-scoped editor undo/redo; no changes to persisted binder schema. */
(function(root){
'use strict';
const cloneValue=v=>JSON.parse(JSON.stringify(v));
function contentKey(state){const {active,...content}=state;return JSON.stringify(content)}
class EditHistory{
 constructor(initial,{limit=50,budget=12*1024*1024}={}){this.limit=limit;this.budget=budget;this.reset(initial)}
 capture(value){return {project:value.projectId||null,key:contentKey(value),state:JSON.stringify(value)}}
 reset(value){this.past=[];this.future=[];this.current=this.capture(value);this.group=null}
 breakGroup(){this.group=null}
 observe(value,group=null){
  const next=this.capture(value);
  if(next.project!==this.current.project){this.reset(value);return}
  if(next.key===this.current.key){this.current=next;return}
  if(group===null||group!==this.group||!this.past.length)this.past.push(this.current);
  this.current=next;this.future=[];this.group=group;
  // If native text undo returned to the opening value, drop the redundant entry.
  if(this.past.at(-1)?.key===next.key){this.past.pop();this.group=null}
  while(this.past.length>this.limit||this.past.reduce((sum,x)=>sum+x.state.length*2,0)>this.budget)this.past.shift()
 }
 undo(){if(!this.past.length)return null;this.future.push(this.current);this.current=this.past.pop();this.group=null;return JSON.parse(this.current.state)}
 redo(){if(!this.future.length)return null;this.past.push(this.current);this.current=this.future.pop();this.group=null;return JSON.parse(this.current.state)}
 get canUndo(){return this.past.length>0}
 get canRedo(){return this.future.length>0}
}
function duplicateBlock(block,uid,offset=3){const q=cloneValue(block);q.id=uid();q.x=Math.max(0,Math.min(100-q.w,q.x+offset));q.y=Math.max(0,Math.min(100-q.h,q.y+offset));return q}
function duplicatePage(page,uid){const q=cloneValue(page),before=q.id;q.id=uid();q.blocks.forEach(b=>{b.id=uid();if(b.targetPage===before)b.targetPage=q.id});return q}
const api={EditHistory,duplicateBlock,duplicatePage};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NoteBinderHistory=api;
})(typeof globalThis!=='undefined'?globalThis:this);
