// Workspaces keep separate sets of notes, and bulk tools change many notes at once.
let A;
const names=()=>JSON.parse(A.get('wb-ws')||'[]');
const cur=()=>A.get('wb-ws-cur','');
export const draw=()=>{const s=A.$('ws'),n=names();s.hidden=!A.on('spaces')||!n.length;s.innerHTML=['',...n].map(x=>`<option value="${A.esc(x)}"${x===cur()?' selected':''}>${A.esc(x||'My notes')}</option>`).join('')+'<option value="\u0001">Manage workspaces…</option>'};
export const go=(w,open=true)=>{A.set('wb-ws-cur',w);draw();A.renderList();if(open&&(A.doc().ws||'')!==w){const d=A.docs().filter(d=>(d.ws||'')===w).sort((a,b)=>b.updated-a.updated)[0];A.load(d?d.id:A.addDoc('','',''))}};
export const addNames=l=>{const n=names();l.forEach(x=>{if(x&&!n.includes(x))n.push(x)});A.set('wb-ws',JSON.stringify(n));draw()};
export const manage=()=>A.view('Workspaces',el=>{
  const n=names(),c=w=>A.docs().filter(d=>(d.ws||'')===w).length;
  el.innerHTML=`<p>Each workspace has its own notes and folders. Search and backups work too: backups include every workspace.</p>${['',...n].map((w,i)=>`<div class="tr"><span><b>${A.esc(w||'My notes')}</b><small>${c(w)} note${c(w)===1?'':'s'}</small></span><button class="pill" data-go="${i}">Open</button>${w?`<button class="pill" data-re="${i}">Rename</button><button class="pill" data-rm="${i}">Remove</button>`:''}</div>`).join('')}<div class="acts"><button class="pill pri" data-new>New workspace</button></div>`;
  el.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset,w=['',...n];
    const clean=s=>s?.trim().slice(0,40);
    if('new' in D){const v=clean(await A.ask({title:'Name this workspace',input:true,ok:'Create'}));if(!v)return;if(n.includes(v))return A.toast('That name is taken');addNames([v]);A.$('mp').close();go(v);return}
    if(D.go){A.$('mp').close();go(w[D.go]);return}
    const o=w[D.re||D.rm];
    if(D.re){const v=clean(await A.ask({title:'Rename workspace',input:true,value:o,ok:'Rename'}));if(!v||v===o)return;if(n.includes(v))return A.toast('That name is taken');A.set('wb-ws',JSON.stringify(n.map(x=>x===o?v:x)));A.docs().forEach(d=>{if(d.ws===o)d.ws=v});if(cur()===o)A.set('wb-ws-cur',v)}
    else{if(!await A.ask({title:`Remove “${o}”?`,text:'Its notes move to My notes. Nothing is deleted.',ok:'Remove'}))return;A.set('wb-ws',JSON.stringify(n.filter(x=>x!==o)));A.docs().forEach(d=>{if(d.ws===o)delete d.ws});if(cur()===o)A.set('wb-ws-cur','')}
    A.saveIndex();draw();A.renderList();manage()};
});
export const bulk=()=>{const pick=new Set();return A.view('Edit several notes',el=>{
  const W=names();let q='';
  const list=()=>A.docs().filter(d=>A.visible(d)&&(A.titleOf(d)+' '+(d.folder||'')).toLowerCase().includes(q)).sort((a,b)=>b.updated-a.updated);
  const rows=()=>{el.querySelector('.pick').innerHTML=list().map(d=>`<label><input type="checkbox" value="${d.id}"${pick.has(d.id)?' checked':''}> ${A.esc(A.titleOf(d))} <small>${A.esc(d.folder||'')}</small></label>`).join('')||'<p>No notes match.</p>';el.querySelector('.n').textContent=pick.size+' chosen'};
  el.innerHTML=`<div class="acts"><input type="search" placeholder="Filter" aria-label="Filter"><button class="pill" data-b="all">Choose all shown</button><button class="pill" data-b="none">Clear</button><span class="n muted" role="status"></span></div><div class="pick"></div><div class="acts"><button class="pill" data-b="folder">Move to folder…</button><button class="pill" data-b="tag">Add tag…</button><button class="pill" data-b="pin">Pin</button><button class="pill" data-b="unpin">Unpin</button>${W.length?`<select aria-label="Move to workspace"><option value="">Move to workspace…</option>${['',...W].map((w,i)=>`<option value="${i+1}">${A.esc(w||'My notes')}</option>`).join('')}</select>`:''}<button class="pill" data-b="trash">Move to trash</button></div>`;
  rows();
  const each=f=>{A.docs().filter(d=>pick.has(d.id)).forEach(f);A.saveIndex();A.titleUI();A.renderList();rows()};
  el.oninput=e=>{if(e.target.type==='search'){q=e.target.value.toLowerCase();rows()}};
  el.onchange=e=>{const t=e.target;if(t.type==='checkbox'){t.checked?pick.add(t.value):pick.delete(t.value);el.querySelector('.n').textContent=pick.size+' chosen'}
    else if(t.tagName==='SELECT'&&t.value){const w=['',...W][t.value-1];t.value='';if(!pick.size)return;each(d=>{if(w)d.ws=w;else delete d.ws});pick.clear();rows();A.toast('Moved to '+(w||'My notes'))}};
  el.onclick=async e=>{const b=e.target.closest('[data-b]')?.dataset.b;if(!b)return;
    if(b==='all'){list().forEach(d=>pick.add(d.id));return rows()}if(b==='none'){pick.clear();return rows()}
    if(!pick.size)return A.toast('Choose some notes first');A.saveNow();
    if(b==='folder'){const f=await A.ask({title:'Move to folder',text:'Leave empty for no folder.',input:true,list:A.folders(),ok:'Move'});if(f!==null)each(d=>d.folder=A.normF(f))}
    else if(b==='tag'){const t=(await A.ask({title:'Tag to add',input:true,placeholder:'revision',ok:'Add'}))?.trim().replace(/^#/,'').replace(/\s+/g,'-');if(!t||!/^\p{L}/u.test(t))return;let skip=0;each(d=>{if(A.store.isLocked(d.id)){skip++;return}const k='wb-d-'+d.id;A.set(k,A.get(k,'')+`<p>#${A.esc(t)}</p>`);d.updated=Date.now()});if(pick.has(A.doc().id))A.reload();A.toast(skip?`Tag added. ${skip} locked note${skip>1?'s':''} skipped`:'Tag added')}
    else if(b==='trash'){if(await A.ask({title:`Move ${pick.size} note${pick.size>1?'s':''} to the trash?`,ok:'Move to trash',danger:true})){[...pick].forEach(id=>A.delDoc(id));pick.clear();rows()}}
    else each(d=>d.pin=b==='pin')};
},{wide:true})};
export const init=a=>{A=a;A.$('ws').onchange=e=>{const v=e.target.value;if(v==='\u0001'){draw();manage()}else go(v)};A.hook('load',()=>{const w=A.doc().ws||'';if(A.on('spaces')&&w!==cur()){A.set('wb-ws-cur',w);draw();A.renderList()}});A.hook('mods',draw);draw()};
