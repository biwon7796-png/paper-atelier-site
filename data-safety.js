/* Keep V10 keys and JSON format. A synchronous two-key transaction with rollback
   on write failure; localStorage is not a crash-atomic database. */
(function(root){
'use strict';
const CURRENT='notebinder-v1', STUDIO='notebinder-studio-v2', KEYS=[CURRENT,STUDIO];
class WorkspaceStorage{
 constructor(getStorage,validCurrent,validStudio){
  this.getStorage=getStorage;this.validators=[validCurrent,validStudio];this.raw=null;this.blocked=false;
 }
 readRaw(){const storage=this.getStorage();return KEYS.map(k=>storage.getItem(k))}
 load(){
  const values=[null,null];
  try{
   this.raw=this.readRaw();
   this.raw.forEach((raw,i)=>{if(raw===null)return;try{const v=JSON.parse(raw);if(!this.validators[i](v))throw Error('invalid');values[i]=v}catch{this.blocked=true}});
  }catch{this.blocked=true}
  return {current:values[0],studio:values[1],blocked:this.blocked};
 }
 commit(current,studio,{recover=false}={}){
  if(this.blocked&&!recover)return {ok:false,reason:'blocked'};
  let before,next,storage;
  try{
   if(!this.validators[0](current)||!this.validators[1](studio))return {ok:false,reason:'invalid'};
   next=[JSON.stringify(current),JSON.stringify(studio)];
   storage=this.getStorage();before=KEYS.map(k=>storage.getItem(k));
   if(this.raw&&before.some((v,i)=>v!==this.raw[i])){this.blocked=true;return {ok:false,reason:'conflict'}}
   if(!this.raw&&!recover)return {ok:false,reason:'blocked'};
  }catch{return {ok:false,reason:'storage'}}
  const changed=[0,1].filter(i=>next[i]!==before[i]).sort((a,b)=>(next[a].length-(before[a]?.length||0))-(next[b].length-(before[b]?.length||0)));
  const written=[];
  try{
   for(const i of changed){storage.setItem(KEYS[i],next[i]);written.push(i)}
   if(KEYS.some((k,i)=>storage.getItem(k)!==next[i]))throw Error('verification');
  }catch{
   let rollback=true;
   for(const i of written.reverse()){
    try{
     // Never overwrite a value that has changed since our own write.
     if(storage.getItem(KEYS[i])!==next[i]){rollback=false;continue}
     if(before[i]===null)storage.removeItem(KEYS[i]);else storage.setItem(KEYS[i],before[i]);
    }catch{rollback=false}
   }
   try{rollback=rollback&&KEYS.every((k,i)=>storage.getItem(k)===before[i])}catch{rollback=false}
   if(!rollback){this.blocked=true;return {ok:false,reason:'uncertain'}}
   return {ok:false,reason:'storage'};
  }
  this.raw=next;this.blocked=false;return {ok:true};
 }
}
const api={WorkspaceStorage,CURRENT,STUDIO};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBDataSafety=api;
})(typeof globalThis!=='undefined'?globalThis:this);
