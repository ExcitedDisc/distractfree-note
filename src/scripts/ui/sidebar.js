// The notes list: views, folders, previews, row menus, renaming, drag and drop, and the sidebar's width.
let A,$,S;
const FAV='\u0000fav',LOOSE='\u0000notes',TY='text/x-dfn-note';
// text of a note for previews and word counts, kept until the note changes
const cache=new Map();
const info=d=>{
  if(d.enc)return {t:'',w:0};
  const c=cache.get(d.id);if(c&&c.u===d.updated)return c;
  const t=A.plainBlocks(A.get('wb-d-'+d.id,'')).replace(/\u200b/g,''),L=t.split('\n').map(l=>l.trim()).filter(Boolean),o={u:d.updated,w:A.count(t),t:(L.find(l=>!A.titleOf(d).startsWith(l.slice(0,60)))||'').slice(0,90)};
  cache.set(d.id,o);return o;
};
const words=n=>`${n} word${n===1?'':'s'}`;
const row=(d,q,brief)=>{
  const cur=d.id===A.cur(),x=!brief&&(cur||S.prev)?info(d):null,meta=brief?[]:cur?[A.fmt(d.updated),d.enc?'Encrypted':words(x.w)]:S.comf||q?[A.fmt(d.updated)]:[];if(q&&d.folder)meta.push(d.folder);
  return `<div class="doc${cur?' on':''}${brief?' brief':''}" draggable="true" data-id="${A.esc(d.id)}"><button class="dt"${cur?' aria-current="true"':''}><span>${d.enc?A.svg(A.I.lock):''}${A.esc(A.titleOf(d))}</span>${x?.t?`<small class="pv1">${A.esc(x.t)}</small>`:''}${meta.length?`<small>${A.esc(meta.join(' · '))}</small>`:''}</button>${d.pin?`<button class="ib on" data-pin title="Remove from favourites">${A.svg(A.I.star)}</button>`:''}<button class="ib" data-more aria-haspopup="true" title="Note options">${A.svg(A.I.more)}</button></div>`;
};
const none=t=>`<p class="hint">${t}</p>`;
const group=(key,name,n,shut)=>`<button class="grp" data-g="${A.esc(key)}" aria-expanded="${!shut}">${A.svg(A.I.chev)}<span>${A.esc(name)}</span><small>${n}</small></button>`;

export const render=()=>{
  const q=$('q').value.trim().toLowerCase(),all=A.docs().filter(A.visible).sort((a,b)=>b.updated-a.updated),pins=all.filter(d=>d.pin),F=A.FOLD;
  const L=A.on('links')&&A.MX.links;if(L)L.tagBar();
  $('allN').textContent=all.length||'';$('favN').textContent=pins.length||'';
  document.querySelectorAll('#views [data-v]').forEach(b=>{if(b.dataset.v!=='today')b.setAttribute('aria-pressed',String(!q&&b.dataset.v===S.view))});
  const list=(l,empty)=>l.map(d=>row(d,true)).join('')||none(empty);
  let h='';
  if(L&&/^#\S+$/.test(q)){const l=all.filter(d=>L.hasTag(d,q.slice(1)));h=list(l.length?l:all.filter(d=>L.anyTag(d,q.slice(1))),'No notes with this tag')}
  else if(q){const hit=all.filter(d=>A.titleOf(d).toLowerCase().includes(q)||(d.folder||'').toLowerCase().includes(q)||A.plain(A.get('wb-d-'+d.id,'')).toLowerCase().includes(q)),M=A.on('search')&&q.length>1&&A.MX.search;h=list(M?M.find(q,hit,all):hit,'No matching notes')}
  else if(S.view==='recent'){const r=A.recent(),at=d=>{const i=r.indexOf(d.id);return i<0?99:i};h=list(all.slice().sort((a,b)=>at(a)-at(b)||b.updated-a.updated).slice(0,30),'No notes yet')}
  else if(S.view==='fav')h=list(pins,'Star a note to keep it here');
  else{
    const fs=A.folders(),rest=all.filter(d=>!d.folder);
    if(pins.length){const shut=F.has(FAV);h+=group(FAV,'Favourites',pins.length,shut)+(shut?'':`<div class="fld">${pins.map(d=>row(d,false,true)).join('')}</div>`)}
    const tree=base=>[...new Set(fs.filter(f=>!base||f.startsWith(base+'/')).map(f=>f.slice(base?base.length+1:0).split('/')[0]))].sort((a,b)=>a.localeCompare(b)).map(k=>{
      const p=base?base+'/'+k:k,inside=all.filter(d=>d.folder===p||d.folder.startsWith(p+'/')),shut=F.has(p);
      return `<div class="fld">${group(p,k,inside.length,shut)}${shut?'':inside.filter(d=>d.folder===p).map(d=>row(d)).join('')+tree(p)}</div>`}).join('');
    h+=`<div class="grp" data-g=""><span>Folders</span><button class="ib" data-newf title="New note in a new folder">${A.svg(A.I.plus)}</button></div>`+(fs.length?tree(''):none('Drag notes onto a folder, or use + to make one.'));
    if(rest.length){const shut=F.has(LOOSE);h+=group(LOOSE,'Not in a folder',rest.length,shut)+(shut?'':`<div class="fld">${rest.map(d=>row(d)).join('')}</div>`)}
  }
  $('docs').innerHTML=h;
};

export const rename=id=>{
  const el=[...$('docs').querySelectorAll('.doc')].find(r=>r.dataset.id===id),d=A.doc(id);if(!d)return;
  if(!el||!S.side)return A.ask({title:'Rename note',input:true,value:d.name||A.titleOf(d),ok:'Rename'}).then(v=>v!==null&&A.setName(id,v));
  const i=document.createElement('input');i.value=A.titleOf(d);i.setAttribute('aria-label','Note name');el.draggable=false;el.replaceChildren(i);i.focus();i.select();
  let done=false;const end=ok=>{if(done)return;done=true;if(ok&&i.value.trim()!==A.titleOf(d))A.setName(id,i.value);render();[...$('docs').querySelectorAll('.doc')].find(r=>r.dataset.id===id)?.querySelector('.dt').focus()};
  i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();end(true)}else if(e.key==='Escape')end(false)};i.onblur=()=>end(true);
};
const rowMenu=(id,rect)=>{
  const d=A.doc(id);if(!d)return;
  A.openMenu([['Open','',()=>pick(id)],...(A.on('tabs')?[['Open in a new tab','',()=>A.need('tabs').then(m=>m.openIn(id))]]:[]),[d.pin?'Remove from favourites':'Add to favourites','',()=>A.togglePin(id)],['Rename','F2',()=>rename(id)],['Duplicate','',()=>A.dupDoc(id)],['Move to folder…','',()=>A.setFolder(id)],['Move to trash','Del',()=>A.delDoc(id),'dg']],rect,0,true);
};
const pick=id=>{if(id!==A.cur())A.load(id);A.closeNarrow();A.ed.focus({preventScroll:true})};

const width=v=>{S.sw=Math.round(Math.max(200,Math.min(480,v)));document.documentElement.style.setProperty('--sw',S.sw+'px');const g=$('grab');g.setAttribute('aria-valuemin',200);g.setAttribute('aria-valuemax',480);g.setAttribute('aria-valuenow',S.sw)};

export const init=api=>{
  A=api;$=A.$;S=A.S;const el=$('docs');width(S.sw);
  $('q').oninput=render;$('q').onfocus=()=>{if(A.on('search')&&!A.MX.search)A.call('search','ready')};
  $('views').onclick=e=>{const v=e.target.closest('[data-v]')?.dataset.v;if(!v)return;if(v==='today')return A.daily();S.view=v;$('q').value='';A.saveSet();render()};
  el.onclick=e=>{
    if(e.target.closest('[data-newf]'))return A.newFolder();
    const g=e.target.closest('button.grp');if(g){const f=g.dataset.g,F=A.FOLD;if(!F.delete(f))F.add(f);A.set('wb-fold',JSON.stringify([...F]));render();[...el.querySelectorAll('button.grp')].find(b=>b.dataset.g===f)?.focus();return}
    const r=e.target.closest('.doc');if(!r||e.target.closest('input'))return;const id=r.dataset.id,m=e.target.closest('[data-more]');
    if(m){const c=m.getBoundingClientRect();return rowMenu(id,()=>c)}
    if(e.target.closest('[data-pin]'))return A.togglePin(id);
    pick(id);
  };
  el.addEventListener('contextmenu',e=>{const r=e.target.closest('.doc');if(!r||e.target.closest('input'))return;e.preventDefault();const x=e.clientX||r.getBoundingClientRect().left+20,y=e.clientY||r.getBoundingClientRect().bottom;rowMenu(r.dataset.id,()=>({left:x,right:x,top:y,bottom:y}))});
  el.addEventListener('keydown',e=>{
    const all=[...el.querySelectorAll('.dt,button.grp')],i=all.indexOf(document.activeElement),id=document.activeElement.closest?.('.doc')?.dataset.id;if(i<0)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();all[i+(e.key==='ArrowDown'?1:-1)]?.focus()}
    else if(id&&e.key==='F2'){e.preventDefault();rename(id)}else if(id&&e.key==='Delete'){e.preventDefault();A.delDoc(id)}
  });
  // drop on a folder, on a note in it, on Favourites, or on the headings to leave a folder
  const to=e=>{const g=e.target.closest('.grp');if(g)return [g,g.dataset.g===LOOSE?'':g.dataset.g];const f=e.target.closest('.doc')?.parentElement,h=f?.querySelector(':scope>.grp')||f?.previousElementSibling?.closest('.grp');return h?[h,h.dataset.g===LOOSE?'':h.dataset.g]:null};
  const off=()=>el.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));
  el.addEventListener('dragstart',e=>{const r=e.target.closest?.('.doc');if(r){e.dataTransfer.setData(TY,r.dataset.id);e.dataTransfer.effectAllowed='move';el.classList.add('drag');r.classList.add('mv')}});
  el.addEventListener('dragover',e=>{if(!e.dataTransfer.types.includes(TY))return;off();const t=to(e);if(t){e.preventDefault();t[0].classList.add('over')}});
  el.addEventListener('drop',e=>{const id=e.dataTransfer.getData(TY),t=to(e),d=id&&A.doc(id);if(d&&t){e.preventDefault();off();if(t[1]===FAV){if(!d.pin)A.togglePin(id)}else A.moveTo(d,t[1])}});
  el.addEventListener('dragend',()=>{off();el.classList.remove('drag');el.querySelectorAll('.mv').forEach(x=>x.classList.remove('mv'))});
  const g=$('grab');
  g.onpointerdown=e=>{if(e.button)return;e.preventDefault();g.setPointerCapture(e.pointerId);g.classList.add('on')};
  g.onpointermove=e=>{if(g.classList.contains('on'))width(e.clientX)};
  g.onpointerup=g.onpointercancel=()=>{g.classList.remove('on');A.saveSet()};
  g.ondblclick=()=>{width(264);A.saveSet()};
  g.onkeydown=e=>{const d={ArrowLeft:-16,ArrowRight:16}[e.key];if(d){e.preventDefault();width(S.sw+d);A.saveSet()}};
};
