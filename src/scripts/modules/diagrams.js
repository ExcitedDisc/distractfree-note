// Mermaid diagrams from "mermaid" code blocks.
// The ready-made build is one file; importing 'mermaid' would split into about 230.
import 'mermaid/dist/mermaid.min.js';
const mermaid=globalThis.mermaid;
let A,n=0,chain=Promise.resolve();
const KIND={Flowchart:'flowchart TD\n  A[Start] --> B{Ready?}\n  B -->|Yes| C[Go]\n  B -->|No| D[Wait]\n  D --> B','Sequence diagram':'sequenceDiagram\n  Browser->>Server: Request\n  Server-->>Browser: Response','Gantt chart':'gantt\n  title Project plan\n  dateFormat YYYY-MM-DD\n  section Research\n  Read papers :a1, 2026-01-05, 7d\n  Take notes :after a1, 5d\n  section Writing\n  First draft :2026-01-19, 10d','Mind map':'mindmap\n  root((Topic))\n    Idea one\n      Detail\n    Idea two\n    Idea three',Timeline:'timeline\n  title Key dates\n  1905 : Special relativity\n  1915 : General relativity','Pie chart':'pie title Marks\n  "Paper 1" : 40\n  "Paper 2" : 35\n  "Coursework" : 25','Class diagram':'classDiagram\n  Animal <|-- Dog\n  Animal : +String name\n  Dog : +bark()'};
export const preview=(text,root)=>chain=chain.then(async()=>{
  const css='<style>:host{display:block;text-align:center}svg{max-width:100%;height:auto}p{margin:6px 0;font:14px var(--ui);color:var(--muted);text-align:left;white-space:pre-wrap}</style>';if(!text.trim()){root.innerHTML=css+'<p>Write a diagram above to see it here.</p>';return}
  const id='mm'+ ++n;
  try{mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:document.documentElement.dataset.theme==='dark'?'dark':'neutral',fontFamily:'system-ui, sans-serif',suppressErrorRendering:true});const {svg}=await mermaid.render(id,text);root.innerHTML=css+svg}
  catch(e){root.innerHTML=css+`<p>${A.esc(String(e?.message||e).split('\n').slice(0,5).join('\n'))}</p>`}
  finally{document.getElementById('d'+id)?.remove()}
});
const add=t=>{A.manual(()=>{const p=document.createElement('pre');p.dataset.lang='mermaid';p.textContent=t;A.insBlock(p);A.caretTo(p)});A.schedule();A.refreshSoon()};
export const insert=()=>{const r=A.keepSel();A.view('Insert a diagram',el=>{el.innerHTML='<div class="pick">'+Object.keys(KIND).map(k=>`<button data-k="${k}">${k}</button>`).join('')+'</div>';el.onclick=e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(k){A.$('mp').close();A.restoreSel(r);add(KIND[k])}}})};
export const gantt=()=>add(KIND['Gantt chart']);
export const init=a=>A=a;
