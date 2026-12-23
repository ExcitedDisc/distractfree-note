// Suggests tags from the words that set this note apart, and from tags on similar notes. Runs on this device.
import { STOP } from './stop.js';
const words=t=>(t.toLowerCase().match(/\p{L}[\p{L}'’-]{3,}/gu)||[]).map(w=>w.replace(/['’]s$/,'')).filter(w=>!STOP.has(w)&&w.length>3);
const bag=t=>{const m=new Map();words(t).forEach(w=>m.set(w,(m.get(w)||0)+1));return m};
export const suggest=(meta,docs,cur)=>{
  const M=docs.map(d=>({d,m:meta(d)})),B=new Map(M.map(({d,m})=>[d.id,bag(m.text+' '+(d.name||''))])),df=new Map();B.forEach(b=>b.forEach((n,w)=>df.set(w,(df.get(w)||0)+1)));
  const idf=w=>Math.log(1+docs.length/(df.get(w)||1)),me=B.get(cur.id),had=meta(cur).tags,vec=b=>{const v=new Map();let s=0;b.forEach((n,w)=>{const x=(1+Math.log(n))*idf(w);v.set(w,x);s+=x*x});return {v,s:Math.sqrt(s)||1}},a=vec(me),near=new Map(),out=new Map();
  for(const {d,m} of M)if(d.id!==cur.id&&m.tags.size){const b=vec(B.get(d.id));let s=0;a.v.forEach((x,w)=>s+=x*(b.v.get(w)||0));s/=a.s*b.s;if(s>.08)m.tags.forEach(t=>near.set(t,Math.max(near.get(t)||0,s)))}
  M.forEach(({m})=>m.tags.forEach(t=>{if(me.has(t.split('/').pop().replace(/-/g,' '))||me.has(t))near.set(t,1)}));
  [...near].sort((x,y)=>y[1]-x[1]).slice(0,5).forEach(([t])=>out.set(t,'used on similar notes'));
  [...me].map(([w,n])=>[w,n*idf(w)*(words(cur.name||'').includes(w)?2:1)]).sort((x,y)=>y[1]-x[1]).slice(0,8).forEach(([w])=>{if(!out.has(w)&&!out.has(w+'s')&&!out.has(w.replace(/s$/,'')))out.set(w,'from the text')});
  had.forEach(t=>out.delete(t));return [...out].slice(0,8);
};
export const open=(A,meta)=>{
  A.saveNow();const cur=A.doc(),L=suggest(meta,A.docs().filter(d=>!A.store.isLocked(d.id)),cur);if(!L.length)return A.toast('Write a little more first');
  A.view('Suggested tags',el=>{
    el.innerHTML=`<p>Worked out on this device from this note and your other notes.</p><div class="pick">${L.map(([t,w])=>`<label><input type="checkbox" value="${A.esc(t)}"> #${A.esc(t)} <small>${w}</small></label>`).join('')}</div><div class="acts"><button class="pill pri">Add to note</button></div>`;
    el.onclick=e=>{if(!e.target.closest('button'))return;const t=[...el.querySelectorAll(':checked')].map(i=>'#'+i.value).join(' ');if(!t)return A.toast('Choose a tag first');A.$('mp').close();
      A.manual(()=>{let p=A.ed.lastElementChild;if(p?.tagName==='P'&&/^(\s*#[\p{L}\p{N}_/-]+)+\s*$/u.test(p.textContent))p.append(' '+t);else{if(!(p?.tagName==='P'&&!p.textContent.trim())){p=document.createElement('p');A.ed.append(p)}p.textContent=t}});A.schedule();A.refreshSoon()};
  });
};
