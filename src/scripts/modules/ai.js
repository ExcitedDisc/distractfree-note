// send to an AI service: always copied, and prefilled when the service supports it and the link is short enough
let A,aiSel=null;const $=(i)=>document.getElementById(i);
const AI={claude:['Claude','https://claude.ai/new','q'],chatgpt:['ChatGPT','https://chatgpt.com/','q'],gemini:['Gemini','https://gemini.google.com/app'],perplexity:['Perplexity','https://www.perplexity.ai/','q']};
const AI_MAX=6000;
const PROMPTS={
  none:['Just the note',''],
  sum:['Summarise it','Summarise the note below in a few short bullet points, then list anything that looks wrong or missing.'],
  quiz:['Quiz me on it','Quiz me on the note below. Ask one question at a time, wait for my answer, then tell me what I got right and what I missed.'],
  mark:['Mark my answers','The note below has exam questions with the marks available, followed by my answers. Mark each answer out of the marks shown, explain where I lost marks and show how to improve it.'],
  simple:['Explain it simply','Explain the note below in simple words with an everyday example for each main idea.']
};
const aiText=()=>{
  let md;if(aiSel){const d=document.createElement('div');d.append(aiSel.cloneContents());md=A.toMd(d)}else{const n=A.doc().name;md=(n?`# ${n}\n\n`:'')+A.toMd(A.ed)}
  const p=(PROMPTS[A.S.ai]||PROMPTS.none)[1];return (p?p+'\n\n---\n\n':'')+md.trim();
};
const sendAI=k=>{
  const [name,url,param]=AI[k],t=aiText();A.closePops();A.saveNow();
  if(!A.count(t)){A.toast('Write something first');return}
  const copied=A.copySync(t),q=encodeURIComponent(t),fill=param&&q.length<=AI_MAX;
  window.open(url+(fill?`?${param}=${q}`:''),'_blank','noopener,noreferrer');
  A.toast(!copied?(fill?`Opened ${name}`:'Could not copy the note: use Copy as Markdown'):fill?`Opened ${name}. If the box is empty, press ${A.MK}+V`:`Copied. Press ${A.MK}+V in ${name}`);
};
const grab=()=>{const r=A.keepSel();aiSel=r&&!r.collapsed?r:null};
const openAI=()=>{grab();$('aiWhat').textContent=aiSel?'Send the selected text to':'Send this note to';A.openPop($('ai'),$('aiBtn'))};
export const init=api=>{
  A=api;
  $('aiP').innerHTML=Object.entries(PROMPTS).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('');
  $('aiP').value=PROMPTS[A.S.ai]?A.S.ai:'none';
  $('aiP').onchange=e=>{A.S.ai=e.target.value;A.saveSet()};
  $('ai').onclick=e=>{const k=e.target.closest('button')?.dataset.ai;if(k)sendAI(k)};
  $('aiBtn').onclick=openAI;
};
export const commands=()=>Object.entries(AI).map(([k,v])=>['Send to '+v[0],'AI',()=>{grab();sendAI(k)}]);
