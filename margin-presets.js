/* Presets change only the four base margins; binding gutter remains independent. */
(function(root){
'use strict';
const values=Object.freeze({narrow:8,normal:12,wide:20});
const labels=Object.freeze({narrow:'좁게',normal:'보통',wide:'넓게'});
const keys=['mt','mb','ml','mr'];
function detect(state){
 for(const [name,value] of Object.entries(values))if(keys.every(key=>state[key]===value))return name;
 return 'custom';
}
function apply(state,name){
 if(!Object.hasOwn(values,name))return false;
 if(detect(state)===name)return false;
 for(const key of keys)state[key]=values[name];
 return true;
}
const api={values,labels,detect,apply};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NBMarginPresets=api;
})(typeof globalThis!=='undefined'?globalThis:this);
