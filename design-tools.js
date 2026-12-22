'use strict';
(function(){
let styleClip=null;
window.NBDesignGuides=false;
const clampLocal=(v,a,b)=>Math.max(a,Math.min(b,v));
const prevControls=controls,prevBlockSettings=renderBlockSettings;
function setting(parent,name,value,type,onchange,min,max,step){
 let l=el('label','',name),e=el('input');e.type=type;e.value=value;if(min!==undefined)e.min=min;if(max!==undefined)e.max=max;if(step!==undefined)e.step=step;e.onchange=()=>onchange(type==='number'?Number(e.value):e.value);l.append(e);parent.append(l);return e
}
function checkbox(parent,label,checked,onchange){let l=el('label','check',label),e=el('input');e.type='checkbox';e.checked=checked;e.onchange=()=>onchange(e.checked);l.prepend(e);parent.append(l)}
function drawPageSettings(){let area=$('pageDesignAdvanced');area.replaceChildren();let p=page();setting(area,'페이지 배경색',p.background||'#ffffff','color',v=>{p.background=v;renderPaper();save()});checkbox(area,'페이지 제목 구분선',p.titleLine!==false,v=>{p.titleLine=v;renderPaper();save()});checkbox(area,'내용 안전 영역 가이드',window.NBDesignGuides,v=>{window.NBDesignGuides=v;renderPaper()})}
controls=function(){prevControls();drawPageSettings()};
const styleKeys=['font','color','bg','borderColor','round','family','bold','align','lineWidth','padding','leading','spacing','border','textLineHeight','tracking','fitNoteLines'];
function redraw(){renderPaper();renderBlockSettings();save()}
renderBlockSettings=function(){prevBlockSettings();const q=block();if(!q)return;let parent=$('blockSettings'),pane=el('div','blockinfo advanced-design');pane.append(el('strong','','정밀 디자인'));
 let row=el('div','two');setting(row,'선 두께 (mm)',q.lineWidth??.25,'number',v=>{q.lineWidth=clampLocal(v,.1,2);redraw()},.1,2,.05);setting(row,'내부 여백 (mm)',q.padding??2,'number',v=>{q.padding=clampLocal(v,0,15);redraw()},0,15,.25);setting(row,'글 줄높이 배율',q.leading??1.55,'number',v=>{q.leading=clampLocal(v,1,2.5);delete q.textLineHeight;q.fitNoteLines=false;redraw()},1,2.5,.05);setting(row,'노트 줄 간격 (mm)',q.spacing??page().spacing,'number',v=>{q.spacing=clampLocal(v,2,25);redraw()},2,25,.5);pane.append(row);
 if(NBTextSpacing.supported.has(q.type)){const t=NBTextSpacing.layout(q,page()),textRow=el('div','two');setting(textRow,'글줄 간격 (mm)',Number(t.lineHeight.toFixed(2)),'number',v=>{q.textLineHeight=clampLocal(v,2,25);q.fitNoteLines=false;redraw()},2,25,.5);setting(textRow,'자간 (mm)',t.tracking,'number',v=>{q.tracking=clampLocal(v,-.5,1.5);redraw()},-.5,1.5,.1);pane.append(textRow);if(NBTextSpacing.ruled(q))checkbox(pane,'노트 줄에 글 맞춤',!!q.fitNoteLines,v=>{q.fitNoteLines=v;redraw()})}
 checkbox(pane,'영역 테두리 표시',q.border??!['text','lines','link'].includes(q.type),v=>{q.border=v;redraw()});
 let align=el('div','design-action-grid');for(const [label,fn] of [['왼쪽',()=>q.x=0],['가운데',()=>q.x=(100-q.w)/2],['오른쪽',()=>q.x=100-q.w],['위',()=>q.y=0],['중앙',()=>q.y=(100-q.h)/2],['아래',()=>q.y=100-q.h]]){let a=el('button','',label);a.onclick=()=>{fn();redraw()};align.append(a)}pane.append(el('p','hint','내용 영역 기준 정렬'),align);
 let stack=el('div','design-action-grid');for(const [label,toFront] of [['맨 앞으로',true],['맨 뒤로',false]]){let a=el('button','',label);a.onclick=()=>{let list=page().blocks;list.splice(list.indexOf(q),1);toFront?list.push(q):list.unshift(q);redraw()};stack.append(a)}pane.append(el('p','hint','레이어 순서'),stack);
 let styleRow=el('div','rowbtn'),copy=el('button','','서식 복사'),paste=el('button','','서식 적용');paste.disabled=!styleClip;copy.onclick=()=>{styleClip={};for(const k of styleKeys)if(Object.hasOwn(q,k))styleClip[k]=q[k];paste.disabled=false;toast('서식 복사됨')};paste.onclick=()=>{if(!styleClip)return;for(const k of styleKeys){if(Object.hasOwn(styleClip,k))q[k]=styleClip[k];else delete q[k]}redraw();toast('서식 적용 완료')};styleRow.append(copy,paste);pane.append(styleRow);parent.append(pane)
};
drawPageSettings();renderBlockSettings();
})();
