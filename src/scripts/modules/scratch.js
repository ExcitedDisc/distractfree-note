// Scratchpad for catching a thought without leaving the note.
let A;
export const openPad=()=>A.view('Scratchpad',el=>{
  el.innerHTML='<textarea class="full" rows="10" placeholder="Jot something down. It’s kept here until you clear it." aria-label="Scratchpad"></textarea><div class="acts"><button class="pill pri" data-a="new">Make a note</button><button class="pill" data-a="add">Add to this note</button><button class="pill" data-a="clear">Clear</button></div>';
  const t=el.querySelector('textarea');t.value=A.get('wb-scratch','');t.focus();t.setSelectionRange(t.value.length,t.value.length);t.oninput=()=>A.set('wb-scratch',t.value);
  t.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();el.querySelector('[data-a=new]').click()}};
  el.onclick=e=>{const a=e.target.dataset.a,v=t.value.trim();if(!a||!v)return;const h=A.mdToHtml(v);A.set('wb-scratch','');A.$('mp').close();if(a==='new')A.load(A.addDoc(h,'',''));else if(a==='add'){if(A.store.isLocked(A.doc().id)){A.set('wb-scratch',v);return A.toast('Unlock this note first')}A.manual(()=>A.ed.insertAdjacentHTML('beforeend',h));A.renderMath();A.schedule();A.refreshSoon();A.toast('Added to the end of this note')}else A.toast('Scratchpad cleared',{label:'Undo',fn:()=>A.set('wb-scratch',v)})};
});
export const init=a=>A=a;
