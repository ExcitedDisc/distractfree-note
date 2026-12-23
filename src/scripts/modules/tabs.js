// Several notes open at once: tabs above the editor, and a second note beside it for reading.
let A,T=[],at=0,fresh=false,side=null;
const save=()=>A.set('wb-tabs',JSON.stringify({T,at}));
const alive=()=>{const ok=new Set(A.docs().map(d=>d.id)),c=T[at];T=T.filter(i=>ok.has(i));at=Math.max(0,T.indexOf(c))};
const draw=()=>{
  if(!A.on('tabs'))return;const n=A.$('tabs');n.hidden=T.length<2;
  n.innerHTML=T.map((id,i)=>`<span class="tab${i===at?' on':''}"><button role="tab" aria-selected="${i===at}" data-i="${i}">${A.esc(A.titleOf(A.docs().find(d=>d.id===id)||{}))}</button><button data-x="${i}" title="Close tab">×</button></span>`).join('')+'<button data-new title="Open another note in a tab">+</button>';
};
const onLoad=()=>{
  const id=A.doc().id;alive();const i=T.indexOf(id);
  if(i>=0)at=i;else if(fresh||!T.length){T.splice(at+1,0,id);at=T.indexOf(id)}else T[at]=id;
  fresh=false;save();draw();if(side===id)closeSide();
};
export const openIn=id=>{fresh=true;A.load(id)};
export const newTab=()=>{fresh=true;A.openPal('notes');A.$('pal').addEventListener('close',()=>setTimeout(()=>fresh=false,300),{once:true})};
export const close=(i=at)=>{if(T.length<2)return;const cur=i===at;T.splice(i,1);if(i<at||at>=T.length)at--;at=Math.max(0,at);save();cur?A.load(T[at]):draw()};
export const next=()=>{if(T.length>1)A.load(T[(at+1)%T.length])};
const showSide=id=>{
  const d=A.docs().find(x=>x.id===id);if(!d)return closeSide();side=id;const p=A.$('split');p.hidden=false;
  p.innerHTML=`<div class="acts"><b>${A.esc(A.titleOf(d))}</b><button class="pill" data-s="swap">Edit this one</button><button class="pill" data-s="x">Close</button></div><div id="spB"></div>`;
  const b=p.querySelector('#spB');b.innerHTML=A.store.isLocked(id)?'<p>This note is encrypted. Open it to unlock it.</p>':A.get('wb-d-'+id,'');A.renderMath(b);
};
const closeSide=()=>{side=null;A.$('split').hidden=true;A.$('split').replaceChildren()};
export const beside=()=>A.view('Open beside this note',el=>{
  const c=A.doc().id;el.innerHTML='<div class="pick">'+A.docs().filter(d=>d.id!==c).sort((a,b)=>b.updated-a.updated).map(d=>`<button data-n="${d.id}">${A.esc(A.titleOf(d))} <small>${A.esc(d.folder||'')}</small></button>`).join('')+'</div>'||'<p>No other notes yet.</p>';
  el.onclick=e=>{const n=e.target.closest('[data-n]')?.dataset.n;if(n){A.$('mp').close();showSide(n)}};
});
export const clear=()=>{A.$('tabs').hidden=true;closeSide()};
export const init=a=>{
  A=a;try{({T,at}=JSON.parse(A.get('wb-tabs')||'{"T":[],"at":0}'))}catch{}
  A.$('tabs').onclick=e=>{const t=e.target.closest('button');if(!t)return;if('new' in t.dataset)newTab();else if(t.dataset.x)close(+t.dataset.x);else A.load(T[+t.dataset.i])};
  A.$('tabs').onauxclick=e=>{const t=e.target.closest('.tab');if(t&&e.button===1){e.preventDefault();close([...A.$('tabs').children].indexOf(t))}};
  A.$('docs').addEventListener('auxclick',e=>{const r=e.target.closest('.doc');if(r&&e.button===1&&A.on('tabs')){e.preventDefault();openIn(r.dataset.id)}});
  A.$('split').onclick=e=>{const s=e.target.closest('[data-s]')?.dataset.s;if(s==='x')closeSide();else if(s==='swap'){const was=A.doc().id,id=side;A.load(id);showSide(was)}};
  A.hook('load',()=>A.on('tabs')&&onLoad());A.hook('save',()=>{alive();draw()});A.hook('mods',()=>A.on('tabs')?draw():clear());onLoad();
};
