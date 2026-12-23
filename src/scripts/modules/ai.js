// send to an AI service: always copied, and prefilled when the service supports it and the link is short enough
import { pickNotes, noteEl } from './pick.js';
import { review, about } from './pii.js';
let A,aiSel=null,many=null;const $=(i)=>document.getElementById(i);
const AI={claude:['Claude','https://claude.ai/new','q'],chatgpt:['ChatGPT','https://chatgpt.com/','q'],gemini:['Gemini','https://gemini.google.com/app'],perplexity:['Perplexity','https://www.perplexity.ai/','q']};
const AI_MAX=6000;
const PROMPTS={
  none:['Just the note',''],
  sum:['Summarise it','Summarise the note below in a few short bullet points, then list anything that looks wrong or missing.'],
  quiz:['Quiz me on it','Quiz me on the note below. Ask one question at a time, wait for my answer, then tell me what I got right and what I missed.'],
  mark:['Mark my answers','The note below has exam questions with the marks available, followed by my answers. Mark each answer out of the marks shown, explain where I lost marks and show how to improve it.'],
  simple:['Explain it simply','Explain the note below in simple words with an everyday example for each main idea.']
};
const own=()=>{try{const l=JSON.parse(A.get('wb-prompts')||'[]');return Array.isArray(l)?l.filter(p=>p?.id&&p.n):[]}catch{return []}};
export const prompts=()=>({...PROMPTS,...Object.fromEntries(own().map(p=>['u:'+p.id,[p.n,p.t]]))});
const named=(el,n)=>(n?`# ${n}\n\n`:'')+A.toMd(el).trim();
export const source=()=>{
  if(aiSel){const d=document.createElement('div');d.append(aiSel.cloneContents());return A.toMd(d).trim()}
  if(many)return many.map(id=>named(id===A.doc().id?A.ed:noteEl(A,id),A.titleOf(A.doc(id)))).join('\n\n---\n\n');
  return named(A.ed,A.doc().name);
};
export const build=(k,t=source())=>{const p=(prompts()[k]||PROMPTS.none)[1];return !p?t:p.includes('{note}')?p.split('{note}').join(t):p+'\n\n---\n\n'+t};
const aiText=()=>build(A.S.ai);
const sendAI=async k=>{
  A.closePops();A.saveNow();
  if(!A.count(source())){A.toast('Write something first');return}
  if(k==='key')return A.need('aikey').then(m=>m.open()).catch(e=>{console.error(e);A.toast('The AI service could not start')});
  const [name,url,param]=AI[k],t=await review(A,aiText(),name);if(t===null)return;
  const copied=A.copySync(t),q=encodeURIComponent(t),fill=param&&q.length<=AI_MAX;
  window.open(url+(fill?`?${param}=${q}`:''),'_blank','noopener,noreferrer');
  A.toast(!copied?(fill?`Opened ${name}`:'Could not copy the note: use Copy as Markdown'):fill?`Opened ${name}. If the box is empty, press ${A.MK}+V`:`Copied. Press ${A.MK}+V in ${name}`);
};
const grab=()=>{const r=A.keepSel();aiSel=r&&!r.collapsed?r:null;many=null};
const size=()=>{$('aiTok').textContent='Length: '+about(aiText())+' (estimate)'};
const fill=()=>{const P=prompts();$('aiP').innerHTML=Object.entries(P).map(([k,v])=>`<option value="${k}">${A.esc(v[0])}</option>`).join('');$('aiP').value=P[A.S.ai]?A.S.ai:'none'};
const show=()=>{$('aiWhat').textContent=many?`Send ${many.length} note${many.length>1?'s':''} to`:aiSel?'Send the selected text to':'Send this note to';fill();size();A.openPop($('ai'),$('aiBtn'))};
const openAI=()=>{grab();show()};
export const several=async()=>{A.closePops();A.saveNow();const ids=await pickNotes(A,'Send several notes to AI','Next',{start:[A.doc().id]});if(!ids)return;aiSel=null;many=ids;show()};
export const manage=(edit)=>{A.closePops();return A.view('My AI prompts',el=>{
  const L=own(),p=edit&&(L.find(x=>x.id===edit)||{id:'',n:'',t:''}),keep=l=>{A.set('wb-prompts',JSON.stringify(l));fill()};
  el.innerHTML=p?`<form><label>Name <input class="full" name="n" maxlength="60" required value="${A.esc(p.n)}"></label><label>What to ask <textarea class="full" name="t" rows="7" required placeholder="Turn the note into ten flashcards.">${A.esc(p.t)}</textarea></label><p>Write {note} where the note should go. Without it, the note goes at the end.</p><div class="acts"><button class="pill pri">Save</button><button class="pill" type="button" data-e="">Back</button></div></form>`
    :`<p>These appear under “Ask it to” when you send a note to AI.</p>${L.map(x=>`<div class="tr"><span><b>${A.esc(x.n)}</b><small>${A.esc(x.t)}</small></span><button class="pill" data-e="${x.id}">Edit</button><button class="pill" data-rm="${x.id}">Delete</button></div>`).join('')||'<p>None yet.</p>'}<div class="acts"><button class="pill pri" data-e="new">New prompt</button></div>`;
  el.onclick=e=>{const b=e.target.closest('[data-e],[data-rm]');if(!b)return;if(b.dataset.rm){keep(L.filter(x=>x.id!==b.dataset.rm));manage()}else manage(b.dataset.e)};
  const f=el.querySelector('form');if(f)f.onsubmit=e=>{e.preventDefault();const n=f.elements.n.value.trim(),t=f.elements.t.value.trim();if(!n||!t)return;const o={id:p.id||A.nid(),n,t};keep(p.id?L.map(x=>x.id===p.id?o:x):[...L,o]);A.S.ai='u:'+o.id;A.saveSet();manage()};
})};
export const init=api=>{
  A=api;fill();
  $('aiP').onchange=e=>{A.S.ai=e.target.value;A.saveSet();size()};
  $('ai').onclick=e=>{const b=e.target.closest('button');if(b?.dataset.ai)sendAI(b.dataset.ai);else if(b?.dataset.x==='many')several();else if(b?.dataset.x==='own')manage()};
  $('aiBtn').onclick=openAI;
};
export const commands=()=>[...Object.entries(AI).map(([k,v])=>['Send to '+v[0],'AI',()=>{grab();sendAI(k)}]),['Send several notes to AI','',several],['My AI prompts','templates',()=>manage()]];
export const current=()=>({text:source(),what:many?`${many.length} notes`:aiSel?'the selected text':'this note'});
