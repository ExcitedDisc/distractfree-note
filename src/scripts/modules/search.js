// Fuzzy search across every note, and a finder for notes that are nearly the same.
import MiniSearch from 'minisearch';
let A,M;const seen=new Map();
const text=id=>A.plainBlocks(A.get('wb-d-'+id,''));
const sync=()=>{
  M??=new MiniSearch({fields:['title','folder','text'],searchOptions:{prefix:t=>t.length>2,fuzzy:t=>t.length>3?.2:false,boost:{title:3,folder:1.5},combineWith:'AND'}});
  const live=new Set();
  for(const d of A.docs()){
    live.add(d.id);const k=d.updated+A.titleOf(d)+d.folder+A.store.isLocked(d.id);if(seen.get(d.id)===k)continue;
    if(seen.has(d.id))M.discard(d.id);seen.set(d.id,k);M.add({id:d.id,title:A.titleOf(d),folder:d.folder||'',text:text(d.id)});
  }
  for(const id of seen.keys())if(!live.has(id)){M.discard(id);seen.delete(id)}
};
// Exact matches come first, in the order given, then close ones by score.
export const find=(q,exact,docs)=>{sync();const had=new Set(exact.map(d=>d.id)),by=new Map(docs.map(d=>[d.id,d]));return [...exact,...M.search(q).slice(0,50).map(r=>by.get(r.id)).filter(d=>d&&!had.has(d.id))]};
export const ready=()=>A.renderList();
const grams=t=>{const w=t.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[],s=new Set();for(let i=0;i<=w.length-3;i++)s.add(w[i]+' '+w[i+1]+' '+w[i+2]);return s};
export const duplicates=()=>A.view('Possible duplicate notes',el=>{
  A.saveNow();
  const L=A.docs().map(d=>[d,grams(text(d.id))]).filter(x=>x[1].size>4).sort((a,b)=>a[1].size-b[1].size),out=[];
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length&&L[i][1].size/L[j][1].size>.6;j++){let n=0;for(const g of L[i][1])if(L[j][1].has(g))n++;const s=n/(L[i][1].size+L[j][1].size-n);if(s>.6)out.push([s,L[i][0],L[j][0]])}
  el.innerHTML=out.length?out.sort((a,b)=>b[0]-a[0]).slice(0,50).map(([s,a,b])=>`<div class="tr"><span><b>${A.esc(A.titleOf(a))}</b><small>and ${A.esc(A.titleOf(b))} · ${Math.round(s*100)}% the same</small></span><button class="pill" data-n="${a.id}">Open first</button><button class="pill" data-n="${b.id}">Open second</button></div>`).join(''):'<p>No notes look alike.</p>';
  el.onclick=e=>{const n=e.target.closest('[data-n]')?.dataset.n;if(n){A.$('mp').close();A.load(n)}};
});
export const init=a=>A=a;
