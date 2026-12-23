/* PA-PWA-INSTALLATION-01 — install as an app, work offline, update safely.
   Registers sw.js (scope = this folder). Never touches saved documents (localStorage / IndexedDB).
   UI: one short install hint on phones (once, dismissible) and an "update ready" bar when a new release is waiting. */
(function(){'use strict';
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const KEY='pa-install-hint-v1';
function bar(text,actions,id){let b=document.getElementById(id);if(b)b.remove();b=document.createElement('div');b.id=id;b.setAttribute('role','status');
 b.style.cssText='position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:99999;max-width:560px;margin:0 auto;background:#19263B;color:#fff;border-radius:12px;padding:10px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;font:14px/1.45 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.25)';
 const t=document.createElement('span');t.style.flex='1 1 200px';t.textContent=text;b.append(t);
 for(const [label,fn,primary] of actions){const k=document.createElement('button');k.type='button';k.textContent=label;k.style.cssText='border:0;border-radius:8px;padding:7px 12px;font:inherit;cursor:pointer;'+(primary?'background:#E5CB91;color:#19263B;font-weight:700':'background:transparent;color:#fff;text-decoration:underline');k.onclick=()=>{fn();};b.append(k)}
 document.body.append(b);return b}
/* install hint (phones only, once) */
let deferred=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;maybeHint()});
addEventListener('appinstalled',()=>{try{localStorage.setItem(KEY,'installed')}catch(e){}document.getElementById('paInstallHint')?.remove()});
function maybeHint(){if(standalone())return;let seen='';try{seen=localStorage.getItem(KEY)||''}catch(e){}if(seen)return;if(!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)&&!deferred)return;
 const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent);const close=()=>{try{localStorage.setItem(KEY,'dismissed')}catch(e){}document.getElementById('paInstallHint')?.remove()};
 if(deferred)bar('홈 화면에 설치하면 주소창 없이 앱처럼 쓰고, 인터넷이 없어도 열 수 있습니다.',[['설치',async()=>{const d=deferred;deferred=null;d.prompt();try{await d.userChoice}catch(e){}close()},true],['닫기',close]],'paInstallHint');
 else if(ios)bar('설치: 사파리 공유 버튼(□↑) → 「홈 화면에 추가」. 주소창 없이 앱처럼 쓰고 인터넷이 없어도 열 수 있습니다.',[['닫기',close]],'paInstallHint')}
/* service worker */
if(!('serviceWorker' in navigator)||!(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1'))return;
/* reload only for a real update: the page was already controlled, or the user tapped 「지금 적용」. A first install (no controller yet) never reloads, so nothing typed on a first visit is lost. */
const hadController=!!navigator.serviceWorker.controller;let refreshing=false,applying=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(refreshing||!(hadController||applying))return;refreshing=true;location.reload()});
function offerUpdate(w){bar('새 버전이 준비되었습니다. 저장된 문서는 그대로 유지됩니다.',[['지금 적용',()=>{applying=true;w.postMessage({type:'SKIP_WAITING'})},true],['나중에',()=>document.getElementById('paUpdate')?.remove()]],'paUpdate')}
addEventListener('load',async()=>{try{try{const c=await caches.open('pa-probe');await c.put('pa-probe',new Response('1'));await caches.delete('pa-probe')}catch(err){try{await caches.delete('pa-probe')}catch(e){}return}
 const reg=await navigator.serviceWorker.register('sw.js',{scope:'./'});
 if(reg.waiting&&navigator.serviceWorker.controller)offerUpdate(reg.waiting);
 reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)offerUpdate(w)})});
 const ready=await navigator.serviceWorker.ready;const save=navigator.connection&&navigator.connection.saveData;if(!save)ready.active&&ready.active.postMessage({type:'WARM'});
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 setTimeout(maybeHint,2500)}catch(e){/* the app keeps working online without offline support */}});
window.NBPwa={standalone,status:()=>new Promise(res=>{const c=navigator.serviceWorker.controller;if(!c)return res(null);const f=e=>{if(e.data&&e.data.type==='PWA_STATUS'){navigator.serviceWorker.removeEventListener('message',f);res(e.data)}};navigator.serviceWorker.addEventListener('message',f);c.postMessage({type:'STATUS'})})};
})();
