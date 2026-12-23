// On-device AI: summaries and search by meaning. Notes never leave the browser; only the models are downloaded.
let A,W=null,n=0,say=()=>{};const wait=new Map(),base=new URL(import.meta.env.BASE_URL.replace(/\/?$/,'/')+'vendor/ort/',location.origin).href;
const stop=()=>{W?.terminate();W=null;wait.forEach(w=>w[1](new Error('stopped')));wait.clear()};
const job=(job,text)=>new Promise((ok,no)=>{
  if(!W){W=new Worker(new URL('../ai-worker.js',import.meta.url),{type:'module'});
    W.onmessage=({data:d})=>{if(d.load!=null)return say(d.load<d.of?`Downloading the model: ${Math.round(d.load/1e6)} of ${Math.round(d.of/1e6)} MB`:'Starting the model…');const w=wait.get(d.id);wait.delete(d.id);if(w)d.err?w[1](new Error(d.err)):w[0](d.out)};
    W.onerror=()=>stop()}
  wait.set(++n,[ok,no]);W.postMessage({id:n,job,text,base});
});
const agree=async(k,mb,what)=>A.get('wb-ai-ok','').includes(k)||!!await A.ask({title:`Download the ${what} model?`,text:`It is about ${mb} MB, comes from huggingface.co and stays in this browser. Your notes are not sent anywhere.`,ok:'Download'})&&(A.set('wb-ai-ok',A.get('wb-ai-ok','')+k),true);
const parts=(t,size)=>{const w=t.split(/\s+/).filter(Boolean),o=[];for(let i=0;i<w.length;i+=size)o.push(w.slice(i,i+size).join(' '));if(o.length>1&&o.at(-1).split(' ').length<size/5)o[o.length-2]+=' '+o.pop();return o};
const textOf=d=>{const t=document.createElement('template');t.innerHTML=A.get('wb-d-'+d.id,'');t.content.querySelectorAll('pre').forEach(x=>x.remove());return A.plainBlocks(t.innerHTML)};
const fail=e=>e.message==='stopped'?'Stopped':navigator.onLine===false?'You’re offline, and the model isn’t downloaded yet':'It did not work: '+e.message.slice(0,140);

export const summary=async()=>{
  A.saveNow();if(A.store.isLocked(A.doc().id))return A.toast('Unlock this note first');
  const r=A.keepSel(),t=r&&!r.collapsed&&A.count(r.toString())>40?r.toString():textOf(A.doc());if(A.count(t)<60)return A.toast('This needs at least 60 words to summarise');
  if(!await agree('s',285,'summary'))return;let out='';
  await A.view('Summary',el=>{
    el.innerHTML='<p>Made on this device by a small model for English text. It can get facts wrong, so check it.</p><ul class="sum"></ul><p role="status">Starting…</p><div class="acts"><button class="pill pri" data-x="add" hidden>Add to top of note</button><button class="pill" data-x="stop">Stop</button></div>';
    const st=el.querySelector('[role=status]'),L=[],ul=el.querySelector('ul');say=m=>st.textContent=m;
    el.onclick=e=>{const x=e.target.closest('[data-x]')?.dataset.x;if(x==='stop')stop();else if(x==='add'){const q=document.createElement('blockquote');q.dataset.callout='note';q.innerHTML=L.map(s=>A.esc(s)).join('<br>');A.$('mp').close();A.manual(()=>A.ed.prepend(q));A.schedule();A.refreshSoon()}};
    (async()=>{try{const P=parts(t,550).slice(0,40);for(let i=0;i<P.length;i++){st.textContent=P.length>1?`Reading part ${i+1} of ${P.length}…`:'Reading…';const s=(await job('sum',P[i])).replace(/\s+([.,;:!?])/g,'$1');L.push(s);const li=document.createElement('li');li.textContent=s;ul.append(li)}st.textContent=''}catch(e){st.textContent=fail(e)}
      const b=el.querySelector('[data-x=add]');b.hidden=!L.length;el.querySelector('[data-x=stop]').hidden=true})();
  },{onclose:()=>{say=()=>{};if(wait.size)stop()}});
};

// Each note is split into passages; their vectors are kept so only changed notes are read again.
const index=async()=>{
  const V=await A.store.misc.get('vecs')||{},D=A.docs().filter(d=>!d.enc),ids=new Set(D.map(d=>d.id));let i=0,ch=false;for(const k of Object.keys(V))if(!ids.has(k)){delete V[k];ch=true}
  const todo=D.filter(d=>V[d.id]?.u!==d.updated);
  for(const d of todo){say(`Reading notes: ${++i} of ${todo.length}`);const P=parts(textOf(d),120).slice(0,60).map(p=>(A.titleOf(d)+'. '+p).slice(0,1200)),v=[];for(let j=0;j<P.length;j+=8)v.push(...await job('embed',P.slice(j,j+8)));V[d.id]={u:d.updated,v:v.map(x=>Float32Array.from(x))};ch=true;if(i%20===0)await A.store.misc.put('vecs',V)}
  if(ch)await A.store.misc.put('vecs',V);return V;
};
export const meaning=async()=>{
  A.saveNow();if(!await agree('e',23,'search'))return;let V=null;
  await A.view('Search by meaning',el=>{
    el.innerHTML='<p>Finds notes about the same idea, even when the words differ. Works best in English.</p><form class="acts"><input class="grow" type="search" name="q" placeholder="How do plants make food?" aria-label="What are you looking for?"><button class="pill pri">Search</button></form><p role="status"></p><div class="pick"></div>';
    const st=el.querySelector('[role=status]'),pick=el.querySelector('.pick');say=m=>st.textContent=m;let turn=0;
    const ready=index().then(v=>{V=v;if(!turn)st.textContent='Ready'}).catch(e=>{st.textContent=fail(e)});
    el.querySelector('form').onsubmit=async e=>{e.preventDefault();const q=e.target.elements.q.value.trim(),me=++turn;if(!q)return;await ready;if(!V||me!==turn)return;
      try{const [x]=await job('embed',[q]);if(me!==turn)return;const R=[];for(const d of A.docs()){let best=-1,at=0;V[d.id]?.v.forEach((v,j)=>{let s=0;for(let k=0;k<v.length;k++)s+=v[k]*x[k];if(s>best){best=s;at=j}});if(best>.22)R.push([d,best,at])}
        R.sort((a,b)=>b[1]-a[1]);st.textContent=R.length?'':'Nothing close enough was found';pick.innerHTML=R.slice(0,20).map(([d,s,j])=>`<button data-o="${d.id}">${A.esc(A.titleOf(d))} <small>${A.esc((parts(textOf(d),120)[j]||'').slice(0,140))}</small></button>`).join('')}catch(e){st.textContent=fail(e)}};
    pick.onclick=e=>{const b=e.target.closest('[data-o]');if(b){A.$('mp').close();A.load(b.dataset.o)}};
    el.querySelector('input').focus();
  },{onclose:()=>{say=()=>{};if(wait.size)stop()}});
};
export const forget=async()=>{stop();await caches.delete('transformers-cache');await A.store.misc.del('vecs');A.set('wb-ai-ok','');A.toast('Downloaded models deleted')};
export const init=a=>A=a;
