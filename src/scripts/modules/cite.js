// Footnotes and citations. The note text sits in data-fn; numbering, the list and Markdown are handled by the editor.
let A;
const put=(text)=>{const s=document.createElement('sup');s.className='fn';s.contentEditable='false';s.dataset.fn=text;const r=getSelection().getRangeAt(0),sp=document.createTextNode('\u200b');r.collapse(false);r.insertNode(sp);r.insertNode(s);A.caretTo(sp)};
const add=(r,t)=>{A.restoreSel(r);A.manual(()=>put(t));A.schedule();A.refreshSoon()};
export const footnote=async()=>{const r=A.keepSel(),t=await A.ask({title:'Footnote',input:true,ok:'Add'});if(t?.trim())add(r,t.trim());else A.restoreSel(r)};
export const edit=async s=>{const t=await A.ask({title:'Edit footnote',text:'Leave empty to remove it.',input:true,value:s.dataset.fn,ok:'Save'});if(t===null||!s.isConnected)return;A.manual(()=>{if(t.trim())s.dataset.fn=t.trim();else s.remove()});A.schedule();A.refreshSoon()};
const STY={
  harvard:o=>`${o.author||'Anon'} (${o.year||'no date'}) ${o.title}.${o.source?` ${o.source}.`:''}${o.url?` Available at: ${o.url} (Accessed: ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}).`:''}`,
  apa:o=>`${o.author||'Anonymous'} (${o.year||'n.d.'}). ${o.title}.${o.source?` ${o.source}.`:''}${o.url?` ${o.url}`:''}`,
  mla:o=>`${o.author||'Anonymous'}. “${o.title}.”${o.source?` ${o.source},`:''}${o.year?` ${o.year}`:''}${o.url?`, ${o.url}`:''}.`
};
export const citation=()=>{
  const r=A.keepSel(),st=A.get('wb-cite','harvard');
  A.view('Add a citation',el=>{
    el.innerHTML=`<form class="frm">${[['author','Author','Hawking, S.'],['year','Year','1988'],['title','Title','A Brief History of Time'],['source','Publisher or website','Bantam'],['url','Link','https://…']].map(([k,n,p])=>`<label>${n}<input name="${k}" placeholder="${p}"${k==='title'?' required':''}></label>`).join('')}<label>Style<select name="style">${[['harvard','Harvard'],['apa','APA'],['mla','MLA']].map(([v,n])=>`<option value="${v}"${v===st?' selected':''}>${n}</option>`).join('')}</select></label><button class="pill pri">Add citation</button></form>`;
    el.querySelector('form').onsubmit=e=>{e.preventDefault();const o=Object.fromEntries(new FormData(e.target));for(const k in o)o[k]=o[k].trim();A.set('wb-cite',o.style);A.$('mp').close();add(r,STY[o.style](o))};
  });
};
export const init=a=>A=a;
