/* PA-SIGNATURE-DESIGN-ASSET-IMPORT-01 Phase B: reads declared data out of a design studio's HTML as TEXT.
   Nothing is executed and no DOM is built. Only literals (string, number, boolean, null, array, object) become values;
   calls, variables, functions and computed strings are reported as unread, never guessed. Works in browsers and Node. */
(function(root){
'use strict';
const LIMITS=Object.freeze({html:8*1024*1024,nodes:200000,depth:40,scripts:200,consts:2000});
const BAD_KEYS=new Set(['__proto__','constructor','prototype']);
class Unread{constructor(why){this.why=why}}
const fail=m=>{throw Error(m)};
const ID=/[\p{ID_Start}$_][\p{ID_Continue}$\u200c\u200d]*/uy;
const ident=(s,i)=>{ID.lastIndex=i;const m=ID.exec(s);return m?m[0]:''};

/* ---- token helpers: every one returns an index past what it read, or throws at the end of the text ---- */
function ws(s,i){for(;;){while(i<s.length&&/\s/.test(s[i]))i++;
 if(s.startsWith('//',i)){const e=s.indexOf('\n',i);i=e<0?s.length:e}
 else if(s.startsWith('/*',i)){const e=s.indexOf('*/',i+2);if(e<0)fail('주석이 닫히지 않았습니다');i=e+2}
 else return i}}
const ESC={n:'\n',t:'\t',r:'\r',b:'\b',f:'\f',v:'\v',0:'\0'};
function string(s,i){const q=s[i++];let o='';while(i<s.length){const c=s[i++];if(c===q)return [o,i];
 if(c==='\n'&&q!=='`')fail('문자열이 닫히지 않았습니다');
 if(c!=='\\'){if(q==='`'&&c==='$'&&s[i]==='{')return [new Unread('template'),template(s,i-1,true)];o+=c;continue}
 const d=s[i++];
 if(d==='u'){let h;if(s[i]==='{'){const e=s.indexOf('}',i);h=s.slice(i+1,e);i=e+1}else{h=s.substr(i,4);i+=4}const n=/^[0-9a-f]{1,6}$/i.test(h)?parseInt(h,16):-1;if(n<0||n>0x10ffff)fail('잘못된 유니코드 표기');o+=n>0xffff?String.fromCodePoint(n):String.fromCharCode(n)}
 else if(d==='x'){const h=s.substr(i,2);if(!/^[0-9a-f]{2}$/i.test(h))fail('잘못된 문자 표기');o+=String.fromCharCode(parseInt(h,16));i+=2}
 else if(d==='\r'){if(s[i]==='\n')i++}else if(d!=='\n')o+=Object.hasOwn(ESC,d)?ESC[d]:d}
 fail('문자열이 닫히지 않았습니다')}
/* past the closing backtick; `inside` means i is already within the template text */
function template(s,i,inside){if(!inside)i++;while(i<s.length){const c=s[i];if(c==='\\'){i+=2;continue}if(c==='`')return i+1;if(c==='$'&&s[i+1]==='{'){i=code(s,i+2,'}')+1;continue}i++}fail('템플릿 문자열이 닫히지 않았습니다')}
function regex(s,i){let cls=false;for(i++;i<s.length;i++){const c=s[i];if(c==='\\'){i++;continue}if(c==='\n')return -1;if(c==='[')cls=true;else if(c===']')cls=false;else if(c==='/'&&!cls){i++;while(/[a-z]/i.test(s[i]||''))i++;return i}}return -1}
/* skips program text up to an unnested stop character (or , ) ] } when stop is null). onDecl is told about const/let/var. */
function code(s,i,stop,onDecl){let depth=0,prev='';while(i<s.length){i=ws(s,i);if(i>=s.length)break;const c=s[i];
 if(!depth&&(stop?c===stop:',)]}'.includes(c)))return i;
 if(c==='"'||c==='\''){i=string(s,i)[1];prev='a';continue}
 if(c==='`'){i=template(s,i);prev='a';continue}
 if(c==='/'&&(prev===''||'(,=:[!&|?{};+-*%<>~^r'.includes(prev))){const e=regex(s,i);if(e>0){i=e;prev='a';continue}}
 const w=ident(s,i);if(w){i+=w.length;if(onDecl&&(w==='const'||w==='let'||w==='var')&&prev!=='.'){const e=onDecl(i);if(e>i)i=e}prev=/^(return|typeof|case|in|of|delete|void|throw|new|else|do)$/.test(w)?'r':'a';continue}
 if('([{'.includes(c))depth++;else if(')]}'.includes(c))depth=Math.max(0,depth-1);
 prev=/[0-9]/.test(c)?'a':c;i++}
 if(stop===EOF)return i;fail('코드가 중간에 끝났습니다')}
const EOF='\u0000end';
/* ---- literal values ---- */
function value(s,i,st,d){if(d>LIMITS.depth)fail('자료가 너무 깊게 중첩되었습니다');if(++st.n>LIMITS.nodes)fail('자료가 너무 많습니다');i=ws(s,i);const at=i,c=s[i];let v;
 const giveUp=why=>[new Unread(why),code(s,at,null)];
 if(c==='{'){v={};i++;for(;;){i=ws(s,i);if(i>=s.length)fail('객체가 닫히지 않았습니다');if(s[i]==='}'){i++;break}
   let k;if(s[i]==='"'||s[i]==='\''){[k,i]=string(s,i)}else{k=ident(s,i)||(/^\d+/.exec(s.slice(i,i+20))||[''])[0];if(!k){i=code(s,i,null);v['?'+st.n++]=new Unread('member');if(s[i]===',')i++;else if(s[i]!=='}')fail('객체 구조를 읽을 수 없습니다');continue}i+=k.length}
   if(BAD_KEYS.has(k))fail('허용하지 않는 이름입니다: '+k);
   i=ws(s,i);if(s[i]===':'){[v[k],i]=value(s,i+1,st,d+1)}else{i=code(s,i,null);v[k]=new Unread('member')}
   i=ws(s,i);if(s[i]===',')i++;else if(s[i]!=='}')fail('객체 구조를 읽을 수 없습니다')}}
 else if(c==='['){v=[];i++;for(;;){i=ws(s,i);if(i>=s.length)fail('배열이 닫히지 않았습니다');if(s[i]===']'){i++;break}if(s[i]===','){fail('빈 배열 칸은 읽지 않습니다')}let x;[x,i]=value(s,i,st,d+1);v.push(x);i=ws(s,i);if(s[i]===',')i++;else if(s[i]!==']')fail('배열 구조를 읽을 수 없습니다')}}
 else if(c==='"'||c==='\''||c==='`'){[v,i]=string(s,i)}
 else{const m=/^(?:true|false|null|-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?![\w$.])/i.exec(s.slice(i,i+40));if(!m)return giveUp(/^(?:function|async|\(|[\w$]+\s*=>)/.test(s.slice(i,i+60))?'function':'expression');
  i+=m[0].length;v=m[0]==='true'?true:m[0]==='false'?false:m[0]==='null'?null:Number(m[0])}
 if(d){const e=ws(s,i);if(!',]}'.includes(s[e]||'\n'))return giveUp('expression')}
 return [v,i]}
/* { NAME: {value, unread:[path…]} | {error} } for every const/let/var whose value is an object or array literal */
function constants(src){const out={};let count=0;const st={n:0};const s=String(src);
 const onDecl=i=>{i=ws(s,i);const name=ident(s,i);if(!name)return 0;i=ws(s,i+name.length);if(s[i]!=='='||s[i+1]==='=')return 0;i=ws(s,i+1);let frozen=false;if(s.startsWith('Object.freeze(',i)){frozen=true;i=ws(s,i+14)}
  if(s[i]!=='{'&&s[i]!=='[')return 0;if(++count>LIMITS.consts)fail('선언이 너무 많습니다');
  try{let [v,e]=value(s,i,st,0);e=ws(s,e);if(frozen){if(s[e]!==')')fail('계산된 값');e=ws(s,e+1)}
   if('.([?+*&|`'.includes(s[e]||';'))fail('계산된 값');const unread=[];const val=clean(v,'',unread);
   if(Object.hasOwn(out,name))out[name].repeated=true;else out[name]={value:val,unread};return e}
  catch(x){if(!Object.hasOwn(out,name))out[name]={error:x.message};return 0}};
 code(s,0,EOF,onDecl);return out}
function clean(v,p,unread){if(v instanceof Unread){unread.push({path:p,why:v.why});return undefined}
 if(Array.isArray(v))return v.map((x,i)=>clean(x,p+'['+i+']',unread)).filter(x=>x!==undefined);
 if(v&&typeof v==='object'){const o={};for(const k of Object.keys(v)){const x=clean(v[k],p?p+'.'+k:k,unread);if(x!==undefined)o[k]=x}return o}return v}
/* ---- HTML as text ---- */
const attr=(a,n)=>{const m=new RegExp('(?:^|\\s)'+n+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i').exec(a);return m?(m[1]??m[2]??m[3]):null};
function readHtml(text){const s=String(text);if(s.length>LIMITS.html)fail('HTML 파일이 너무 큽니다 (8MB 이하).');
 if(!/<(?:!doctype\s+html|html|head|body|script|style)[\s>]/i.test(s.slice(0,200000)))fail('HTML 문서가 아닙니다.');
 const title=(/<title[^>]*>([\s\S]{0,400}?)<\/title>/i.exec(s)||['',''])[1].replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').trim();
 const body=s.replace(/<!--[\s\S]*?-->/g,m=>/<script/i.test(m)?'':m);const json=[],constant={},notes=[];let external=0,n=0;const re=/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;let m;
 while((m=re.exec(body))){if(++n>LIMITS.scripts)fail('스크립트가 너무 많습니다.');const type=(attr(m[1],'type')||'').toLowerCase().trim();if(attr(m[1],'src')!=null){external++;continue}
  if(type==='application/json'||type.endsWith('+json')){try{json.push({id:attr(m[1],'id')||'',value:JSON.parse(m[2])})}catch{notes.push('JSON 데이터 블록을 읽지 못했습니다: '+(attr(m[1],'id')||'이름 없음'))}continue}
  if(type&&!/^(module|text\/javascript|application\/javascript)$/.test(type))continue;
  try{const c=constants(m[2]);for(const k of Object.keys(c)){if(Object.hasOwn(constant,k)&&/^[A-Z]/.test(k))notes.push('같은 이름의 선언이 여러 번 있습니다: '+k);else if(!Object.hasOwn(constant,k))constant[k]=c[k];if(c[k].repeated&&/^[A-Z]/.test(k))notes.push('같은 이름의 선언이 여러 번 있습니다: '+k)}}catch(e){notes.push('스크립트 하나를 끝까지 읽지 못했습니다: '+e.message)}}
 const css=[...s.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi)].map(x=>x[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
 const vars={};for(const r of css.matchAll(/:root\s*\{([^{}]*)\}/g))for(const d of r[1].split(';')){const q=/^\s*(--[\w-]{1,60})\s*:\s*([^;]{1,200}?)\s*$/.exec(d);if(q&&!Object.hasOwn(vars,q[1]))vars[q[1]]=q[2]}
 const pages=[...new Set([...css.matchAll(/@page[^{]*\{[^}]*?size\s*:\s*([^;}]{1,60})/g)].map(x=>x[1].trim()))];
 return {title,json,constants:constant,cssVars:vars,pageSizes:pages,externalScripts:external,notes}}
const api={LIMITS,BAD_KEYS,constants,readHtml};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PADesignLiteral=api;
})(typeof globalThis!=='undefined'?globalThis:this);
