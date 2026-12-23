// Tidies code blocks with Prettier and checks JSON.
import { format as run } from 'prettier/standalone';
let A;
const P={js:async()=>['babel-ts',[await import('prettier/plugins/babel'),await import('prettier/plugins/estree')]],json:async()=>['json',[await import('prettier/plugins/babel'),await import('prettier/plugins/estree')]],css:async()=>['scss',[await import('prettier/plugins/postcss')]],html:async()=>['html',[await import('prettier/plugins/html'),await import('prettier/plugins/postcss'),await import('prettier/plugins/babel'),await import('prettier/plugins/estree')]]};
export const tidy=async pre=>{
  const t=A.codeText(pre),l=A.langOf(pre);if(!P[l])return A.toast('Formatting works for JavaScript, TypeScript, JSON, CSS and HTML');
  if(l==='json'){try{JSON.parse(t)}catch(e){return A.toast('Not valid JSON: '+e.message)}}
  try{const [parser,pl]=await P[l](),out=(await run(t,{parser,plugins:pl.map(p=>p.default||p),tabWidth:2})).replace(/\n$/,'');if(!pre.isConnected)return;if(out===t)return A.toast(l==='json'?'Valid JSON, already tidy':'Already tidy');A.manual(()=>{pre.textContent=out});A.schedule();A.refreshSoon();A.toast(l==='json'?'Valid JSON, now tidy':'Code tidied')}
  catch(e){A.toast('Can’t format this: '+String(e.message).split('\n')[0])}
};
export const init=a=>A=a;
