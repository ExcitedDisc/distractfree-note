// Runs JavaScript, previews HTML and tests regular expressions, all inside a sandbox.
import { start, frame, output } from '../sandbox.js';
let A;
const JS=`const show=v=>{if(typeof v==='string')return v;if(v instanceof Error)return v.stack||String(v);if(typeof v==='function')return String(v);try{const s=new WeakSet();return JSON.stringify(v,(k,x)=>{if(typeof x==='bigint')return x+'n';if(x instanceof Map)return {Map:[...x]};if(x instanceof Set)return {Set:[...x]};if(typeof x==='object'&&x){if(s.has(x))return '[seen]';s.add(x)}return x},2)??String(v)}catch{return String(v)}};
const send=(c,a)=>postMessage({out:a.map(show).join(' ')+'\\n',c});for(const k of ['log','info','debug','table','dir'])console[k]=(...a)=>send('',a);console.warn=(...a)=>send('m',a);console.error=(...a)=>send('e',a);
onunhandledrejection=e=>{e.preventDefault();send('e',[e.reason])};
onmessage=async e=>{try{const F=Object.getPrototypeOf(async()=>{}).constructor;const v=await new F(e.data)();if(v!==undefined)send('m',['→',v])}catch(x){send('e',[x?.name?x.name+': '+x.message:x])}setTimeout(()=>postMessage({end:1}),50)}`;
export const run=pre=>{
  const t=A.codeText(pre),lang=A.langOf(pre),o=output(A,pre);
  if(lang==='html'||lang==='css'){const f=frame(lang==='css'?`<style>${t.replace(/<\/style/gi,'')}</style><h1>Heading</h1><p>Some text with a <a href="#">link</a>.</p><button>Button</button><ul><li>List item</li></ul>`:t);f.title='Preview';o.box.replaceWith(f);return}
  o.busy(start({src:JS,data:t,on:d=>{if(d.out)o.log(d.out,d.c);if(d.err)o.log(d.err,'e');if(d.end){o.busy(null);if(!o.box.childNodes.length)o.log('Finished with no output','m')}}}));
};
const RX=`onmessage=e=>{const {p,f,t}=e.data;try{const r=new RegExp(p,f.includes('g')?f:f+'g'),m=[];for(const x of t.matchAll(r)){m.push([x.index,x[0].length,[...x].slice(1),x.groups&&{...x.groups}]);if(m.length>=2000)break}postMessage({m,end:1})}catch(x){postMessage({err:x.message,end:1})}}`;
export const regex=()=>{const sel=getSelection().toString();return A.view('Regular expression tester',el=>{
  el.innerHTML='<div class="acts"><input class="grow" data-r="p" placeholder="(\\w+)@(\\w+)" aria-label="Pattern" spellcheck="false"><input data-r="f" value="g" size="5" aria-label="Flags"></div><textarea data-r="t" rows="6" class="full" aria-label="Text to test"></textarea><p role="status"></p><div class="diff rx"></div><div class="rl"></div>';
  const g=k=>el.querySelector(`[data-r=${k}]`);g('t').value=sel||'Mail ada@example or alan@example';let stop,h;
  const go=()=>{stop?.();const p=g('p').value,t=g('t').value,st=el.querySelector('p'),x=el.querySelector('.rx'),l=el.querySelector('.rl');if(!p){st.textContent='Type a pattern to see its matches.';x.textContent=t;l.innerHTML='';return}
    stop=start({src:RX,data:{p,f:g('f').value,t},limit:2000,on:d=>{if(d.err){st.textContent=/Stopped/.test(d.err)?'That pattern takes too long on this text.':d.err;x.textContent=t;l.innerHTML='';return}let i=0,s='';d.m.forEach(([a,n])=>{s+=A.esc(t.slice(i,a))+`<ins>${A.esc(t.slice(a,a+n))}</ins>`;i=a+n});x.innerHTML=s+A.esc(t.slice(i));st.textContent=`${d.m.length} match${d.m.length===1?'':'es'}`;l.innerHTML=d.m.some(m=>m[2].length)?d.m.slice(0,50).map((m,k)=>`<p>${k+1}: ${m[2].map((v,j)=>`$${j+1} = <b>${A.esc(v??'nothing')}</b>`).join(', ')}</p>`).join(''):''}})};
  el.oninput=()=>{clearTimeout(h);h=setTimeout(go,150)};go();
})};
export const init=a=>A=a;
