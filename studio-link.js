/* JUDE-STUDIO-PUBLISHING-WORKFLOW-FINAL-01: the way between Paper Atelier and Master Studio (design exhibition included).
   Only design settings travel, in the part of the address after # (never sent to a server) or by a message between the two windows.
   Manuscript, book information and photos are never in it. Everything received is checked again here, and nothing is saved or applied
   before the reader presses a button (publishing-signature-ui.js).
   - to Master Studio    #pa-adjust={v,design:{name},state,notes,back:{doc,sig,set}}
   - from the exhibition #pa-design={v,use:'pa-show-11'}
   - from Master Studio  #pa-design={v,name,state,sent,back}   sent: the settings as Master Studio received them */
(function(root){
'use strict';
const need=(g,f)=>root[g]||(typeof require==='function'?require(f):null),S=()=>need('PAPubSignature','./publishing-signature.js'),J=()=>need('PAMasterJdp','./master-jdp.js'),W=()=>need('PAShowcaseDesigns','./showcase-designs.js'),K=()=>need('PASignatureCollections','./signature-collections.js');
const MASTER='https://jude-studio-1h1.pages.dev/master/',MAX=60000,obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),fail=m=>Object.assign(Error(m),{code:'BAD'}),copy=v=>JSON.parse(JSON.stringify(v));
const encode=v=>{const b=new TextEncoder().encode(JSON.stringify(v));let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const decode=t=>{if(typeof t!=='string'||t.length>MAX||!/^[\w-]+$/.test(t))throw fail('주소에 담긴 디자인을 읽을 수 없습니다.');try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))))}catch{throw fail('주소에 담긴 디자인이 손상되었습니다.')}};
const ready=id=>W()?.get(id)||K()?.get(id)||null;
/* what the reader changed in Master Studio, laid over the settings the design had: the rest (cover, table style, changes by hand) stays */
function overlay(base,sent,now){const a=J().settings(sent),b=J().settings(now),out=copy(base);
 for(const p of new Set([...Object.keys(a.set),...Object.keys(b.set)])){const x=a.set[p],y=b.set[p];if(S().same(x,y))continue;
  if(p.startsWith('typo.')){const e={...(out[p]||{})};for(const q of new Set([...Object.keys(x||{}),...Object.keys(y||{})]))if(!S().same(x?.[q],y?.[q])){if(y?.[q]===undefined)delete e[q];else e[q]=y[q]}out[p]=Object.keys(e).length?e:null}
  else if(y!==undefined)out[p]=y;else if(!p.startsWith('page.'))out[p]=null}
 return {set:S().cleanSet(out),lost:b.lost.filter(t=>!a.lost.includes(t)),designs:b.designs}}
const line=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f]+/g,' ').trim().slice(0,n);
/* → {use} or {name,set,lost,designs,changes,own: number of the reader's signature it came from,doc} */
function receive(v){if(!obj(v))throw fail('디자인 정보가 없습니다.');if(v.v!==1)throw fail('더 새로운 앱에서 보낸 디자인입니다. 앱을 새로 고친 뒤 다시 보내 주세요.');
 if(v.use!==undefined){const c=typeof v.use==='string'?W()?.get(v.use):null;if(!c)throw fail('알 수 없는 디자인입니다.');if(!c.set)throw fail('「'+c.name+'」은 아직 책으로 만들 수 없습니다. '+c.why);return {use:c.id}}
 if(!obj(v.state))throw fail('디자인 설정이 없습니다.');const b=obj(v.back)?v.back:{},sig=obj(b.sig)&&/^[\w-]{1,64}$/.test(b.sig.id||'')?b.sig:null,from=sig&&ready(sig.id),base=obj(b.set)?S().cleanSet(b.set):from?.set||null;let r;
 if(base&&obj(v.sent))r=overlay(base,v.sent,v.state);else{const x=J().settings(v.state);r={set:base?S().cleanSet({...copy(base),...x.set}):x.set,lost:x.lost,designs:x.designs}}
 const F=S().FIELDS,changes=Object.keys(r.set).filter(p=>!base||!S().same(base[p]??null,r.set[p])).map(p=>({label:F[p].label,from:base?S().text(p,base[p]):'',to:S().text(p,r.set[p])})).filter(c=>c.from!==c.to);
 return {name:line(v.name,60),set:r.set,lost:r.lost,designs:r.designs,changes,based:!!base,own:sig&&/^my-[a-z0-9]{8,24}$/.test(sig.id)?sig.id:'',doc:typeof b.doc==='string'&&/^[\w.:-]{1,80}$/.test(b.doc)?b.doc:''}}
/* the settings of a book or a signature → what Master Studio opens with */
function adjust(sig,doc=''){const s=J().state(sig.set);return {v:1,design:{name:line(sig.name,60)},state:s.state,notes:s.notes,back:{doc,sig:{id:sig.id||'',version:sig.version||0},set:sig.set}}}
const api={MASTER,encode,decode,receive,adjust,overlay};
if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
root.PAStudioLink=api;
/* ---- browser ---- */
let take=null,waiting=null;const give=(v,reply)=>{if(!take)return void(waiting=[v,reply]);take(v);reply?.()};
api.open=(sig,doc)=>window.open(MASTER+'#pa-adjust='+encode(adjust(sig,doc)),'_blank');
/* publishing-signature-ui.js is loaded later and says when it can show something */
api.listen=f=>{take=f;fromHash();if(waiting){const w=waiting;waiting=null;give(...w)}};
function fromHash(){const m=/^#pa-design=(.*)$/.exec(location.hash);if(!m)return;history.replaceState(history.state,'',location.pathname+location.search);let v;try{v=decode(m[1])}catch(e){v={error:e.message}}give(v)}
addEventListener('hashchange',fromHash);
addEventListener('message',e=>{if(e.origin!==new URL(MASTER).origin||!obj(e.data)||e.data.type!=='PA_DESIGN_BACK'||JSON.stringify(e.data.design||'').length>MAX)return;give(e.data.design,()=>e.source?.postMessage({type:'PA_DESIGN_TAKEN',nonce:e.data.nonce},e.origin))});
})(typeof globalThis!=='undefined'?globalThis:this);
