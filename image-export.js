'use strict';
/* PA-IMAGE-EXPORT-01: save the work as image files (PNG/JPG).
   Current page, or every page as one ZIP. Uses the same renderer as PDF output (NBCommercial.paint). */
(function(){
const QUALITY={screen:[150,'화면·SNS용 (150 DPI)'],print:[300,'인쇄용 (300 DPI)'],high:[600,'고해상도 (600 DPI)']};
const safe=s=>(s||'PaperAtelier').replace(/[^\p{L}\p{N} _.-]/gu,'').trim()||'PaperAtelier';
function toBlob(canvas,type,q){return new Promise((res,rej)=>canvas.toBlob(b=>b?res(b):rej(Error('이미지 변환 실패')),type,q))}
function save(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),15000)}
/* render one page: JPG gets a white base (no transparency) */
async function pageImage(st,i,dpi,fmt){
 const r=await NBCommercial.paint(st,i,{dpi:dpi<300?300:dpi,bleed:0,crop:false});let c=r.canvas;
 if(dpi<300){const k=dpi/300,s=document.createElement('canvas');s.width=Math.round(c.width*k);s.height=Math.round(c.height*k);const x=s.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(c,0,0,s.width,s.height);c=s}
 if(fmt==='jpg'){const w=document.createElement('canvas');w.width=c.width;w.height=c.height;const x=w.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w.width,w.height);x.drawImage(c,0,0);c=w}
 return {blob:await toBlob(c,fmt==='jpg'?'image/jpeg':'image/png',fmt==='jpg'?.92:undefined),w:c.width,h:c.height,warnings:r.warnings||[]};
}
async function run({scope,fmt,quality},status){
 if(typeof NBCommercial==='undefined')throw Error('이미지 출력 모듈을 찾을 수 없습니다.');
 const st=clone(state),dpi=QUALITY[quality][0],ext=fmt==='jpg'?'jpg':'png',base=safe(state.name);
 const idx=scope==='all'?st.pages.map((_,i)=>i):[state.pages.indexOf(page())];
 if(idx.length===1){status('이미지를 만드는 중…');const p=await pageImage(st,idx[0],dpi,fmt);save(p.blob,NBFileName.file(state.name,'이미지',ext,(idx[0]+1)+'쪽'));return p.w+' × '+p.h+' px 저장'}
 const files=[];for(let k=0;k<idx.length;k++){status('이미지를 만드는 중… '+(k+1)+' / '+idx.length);const p=await pageImage(st,idx[k],dpi,fmt);files.push({name:base+'_'+String(idx[k]+1).padStart(3,'0')+'p.'+ext,data:new Uint8Array(await p.blob.arrayBuffer())})}
 status('ZIP으로 묶는 중…');save(new Blob([NBZip.write(files)],{type:'application/zip'}),NBFileName.file(state.name,'이미지','zip',ext));return idx.length+'장을 ZIP으로 저장';
}
function open(){
 const body=openStudio('이미지로 저장','지금 작업을 PNG 또는 JPG 그림 파일로 저장합니다. SNS·메신저 공유나 미리보기용으로 좋습니다.');
 const opt={scope:'page',fmt:'png',quality:'screen'};
 const group=(title,key,items)=>{const box=document.createElement('div');box.className='imgx-group';const h=document.createElement('h3');h.textContent=title;box.append(h);const row=document.createElement('div');row.className='imgx-row';
  for(const [v,label] of items){const b=document.createElement('button');b.type='button';b.className='imgx-opt';b.textContent=label;const sync=()=>b.classList.toggle('on',opt[key]===v);b.onclick=()=>{opt[key]=v;row.querySelectorAll('button').forEach(x=>x._sync());};b._sync=sync;sync();row.append(b)}
  box.append(row);body.append(box)};
 group('범위','scope',[['page','현재 쪽'],['all','모든 쪽 ('+state.pages.length+'장, ZIP)']]);
 group('형식','fmt',[['png','PNG · 선명함'],['jpg','JPG · 작은 용량']]);
 group('해상도','quality',Object.entries(QUALITY).map(([k,v])=>[k,v[1]]));
 const msg=document.createElement('p');msg.className='imgx-status';const go=document.createElement('button');go.type='button';go.className='primary full imgx-go';go.textContent='이미지 저장';
 go.onclick=async()=>{go.disabled=true;try{msg.textContent=await run(opt,t=>msg.textContent=t);toast('이미지를 저장했습니다.')}catch(e){msg.textContent='';toast(e.message||'이미지를 만들지 못했습니다.')}finally{go.disabled=false}};
 body.append(go,msg);
}
window.NBImageExport={open,run,QUALITY};
})();
