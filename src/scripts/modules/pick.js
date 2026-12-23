// A dialog for choosing several notes. Resolves to their ids in the order they were chosen, or null.
export const pickNotes=(A,title,ok,{text='',start=[]}={})=>new Promise(res=>{
  const S=new Set(start);let done=null,q='';
  A.view(title,el=>{
    el.innerHTML=`${text?`<p>${A.esc(text)}</p>`:''}<div class="acts"><input type="search" placeholder="Filter" aria-label="Filter"><button class="pill" data-p="all">Choose all shown</button><button class="pill" data-p="none">Clear</button></div><div class="pick"></div><div class="acts"><button class="pill pri" data-p="ok">${A.esc(ok)}</button><span class="muted" role="status"></span></div>`;
    const list=()=>A.docs().filter(d=>A.visible(d)&&!A.store.isLocked(d.id)&&(A.titleOf(d)+' '+(d.folder||'')).toLowerCase().includes(q)).sort((a,b)=>b.updated-a.updated);
    const n=()=>el.querySelector('[role=status]').textContent=S.size+' chosen';
    const draw=()=>{el.querySelector('.pick').innerHTML=list().map(d=>`<label><input type="checkbox" value="${d.id}"${S.has(d.id)?' checked':''}> ${A.esc(A.titleOf(d))} <small>${A.esc(d.folder||'')}</small></label>`).join('')||'<p>No notes match.</p>';n()};
    draw();
    el.oninput=e=>{if(e.target.type==='search'){q=e.target.value.toLowerCase();draw()}};
    el.onchange=e=>{if(e.target.type==='checkbox'){S[e.target.checked?'add':'delete'](e.target.value);n()}};
    el.onclick=e=>{const p=e.target.closest('[data-p]')?.dataset.p;if(!p)return;if(p==='all')list().forEach(d=>S.add(d.id));else if(p==='none')S.clear();else{if(!S.size)return A.toast('Choose some notes first');done=[...S];A.$('mp').close();return}draw()};
  },{onclose:()=>res(done)});
});
export const noteEl=(A,id)=>{const d=document.createElement('div');d.innerHTML=A.get('wb-d-'+id,'');return d};
