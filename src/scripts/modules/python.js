// Python in the browser with Pyodide. The page downloads the files and hands them to the sandbox, which has no network.
import mjs from '../../../node_modules/pyodide/pyodide.mjs?url&no-inline';
import asm from '../../../node_modules/pyodide/pyodide.asm.mjs?url&no-inline';
import wasm from '../../../node_modules/pyodide/pyodide.asm.wasm?url&no-inline';
import std from '../../../node_modules/pyodide/python_stdlib.zip?url&no-inline';
import lock from '../../../node_modules/pyodide/pyodide-lock.json?url&no-inline';
import { start, output } from '../sandbox.js';
let A,files=null;
// Browsers refuse module workers in a frame with no origin, and Pyodide refuses classic ones, so this is a classic worker
// with importScripts taken away, which is how Pyodide tells them apart.
const W=`self.importScripts=()=>{throw new Error('off')};onmessage=async e=>{const {code,f}=e.data,u=(b,t)=>URL.createObjectURL(new Blob([b],{type:t}));
try{
  const T={'pyodide.asm.wasm':[f.wasm,'application/wasm'],'python_stdlib.zip':[f.std,'application/zip'],'pyodide-lock.json':[f.lock,'application/json']},asm=u(f.asm,'text/javascript');
  self.fetch=async x=>{const n=String(x.url||x).split('/').pop(),r=T[n];if(!r)throw new Error('No network here');return new Response(r[0],{headers:{'Content-Type':r[1]}})};
  self.__imp=x=>import(String(x).endsWith('pyodide.asm.mjs')?asm:x);
  const src=new TextDecoder().decode(f.mjs).replace(/\\bimport\\((?=[a-z]\\))/g,'self.__imp(');
  const {loadPyodide}=await import(u(src,'text/javascript'));
  const send=c=>({batched:s=>postMessage({out:s+'\\n',c})});
  const py=await loadPyodide({indexURL:'https://sandbox.invalid/',stdout:send('').batched,stderr:send('e').batched});
  postMessage({started:1});py.setStdin({stdin:()=>{throw new Error('input() is not available here')}});
  try{const v=await py.runPythonAsync(code);if(v!==undefined&&v!==null)postMessage({out:'→ '+(v.toString?.()??v)+'\\n',c:'m'})}catch(x){const l=String(x.message).trim().split('\\n'),i=l.findIndex(s=>s.includes('File "<exec>"'));postMessage({out:(i>0?l.slice(i):l.slice(-3)).join('\\n')+'\\n',c:'e'})}
}catch(x){postMessage({out:'Python could not start: '+x.message+'\\n',c:'e'})}postMessage({end:1})}`;
const get=()=>files??=Promise.all(Object.entries({mjs,asm,wasm,std,lock}).map(async([k,u])=>{const r=await fetch(u);if(!r.ok)throw new Error('download failed');return [k,await r.arrayBuffer()]})).then(Object.fromEntries).catch(e=>{files=null;throw e});
export const run=async pre=>{
  const o=output(A,pre);o.log('Starting Python…','m');let f;try{f=await get()}catch{o.box.replaceChildren();o.log('Python could not be downloaded. Check your connection.','e');return}
  let first=true;const clear=()=>{if(first){first=false;o.box.replaceChildren()}};
  o.busy(start({src:W,limit:30000,data:{code:A.codeText(pre),f},on:d=>{if(d.started)clear();if(d.out){clear();o.log(d.out,d.c)}if(d.err){clear();o.log(d.err,'e')}if(d.end){o.busy(null);if(!o.box.childNodes.length)o.log('Finished with no output','m')}}}));
};
export const init=a=>A=a;
