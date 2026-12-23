// Keeps notes as .md files in a folder on this computer or on a WebDAV server.
// A file or note changed on both sides is kept twice; nothing is overwritten without the other copy being known.
let A,conf,state=null,dir=null,pass='',timer,busy=false,last='',paused=false;
const PIC=/^images\/[\w-]+\.(png|jpe?g|gif)$/i,enc=new TextEncoder();
const hash=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(t)))].slice(0,12).map(b=>b.toString(16).padStart(2,'0')).join('');
const gone=(m='The file changed while syncing')=>Object.assign(new Error(m),{race:true});

// ---------- where the files are ----------
const folderStore=root=>{
  const at=async(p,create)=>{let d=root;const parts=p.split('/'),f=parts.pop();for(const x of parts)d=await d.getDirectoryHandle(x,{create});return [d,f]};
  const rev=f=>f.lastModified+'-'+f.size;
  const now=async p=>{try{const [d,f]=await at(p);return rev(await (await d.getFileHandle(f)).getFile())}catch(e){if(e.name==='NotFoundError')return null;throw e}};
  return {
    list:async()=>{const out=new Map(),walk=async(d,pre)=>{for await(const [raw,h] of d.entries()){const n=raw.normalize();if(n.startsWith('.'))continue;if(h.kind==='directory')await walk(h,pre+n+'/');else if(/\.md$/i.test(n)||PIC.test(pre+n))out.set(pre+n,rev(await h.getFile()))}};await walk(root,'');return out},
    read:async p=>{const [d,f]=await at(p),x=await (await d.getFileHandle(f)).getFile();return {blob:x,rev:rev(x)}},
    write:async(p,data,was)=>{if(await now(p)!==was)throw gone();const [d,f]=await at(p,true),h=await d.getFileHandle(f,{create:true}),w=await h.createWritable();await w.write(data);await w.close();return rev(await h.getFile())},
    del:async(p,was)=>{const r=await now(p);if(r===null)return;if(r!==was)throw gone();const [d,f]=await at(p);await d.removeEntry(f)}
  };
};
const davStore=c=>{
  const root=c.url.replace(/\/*$/,'/'),auth='Basic '+btoa(String.fromCharCode(...enc.encode(c.user+':'+pass))),path=p=>root+p.split('/').map(encodeURIComponent).join('/');
  const go=async(method,url,h={},body,okay=[])=>{
    let r;try{r=await fetch(url,{method,headers:{Authorization:auth,...h},body,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'})}catch{throw new Error('The server could not be reached. It must allow requests from this site (CORS)')}
    if(r.ok||okay.includes(r.status))return r;if(r.status===412)throw gone();if(r.status===401||r.status===403)throw new Error('The server refused the user name or password');throw new Error(`The server answered ${r.status}`);
  };
  const tag=r=>r.headers.get('ETag'),made=new Set(['']);
  const dirs=async p=>{const parts=p.split('/').slice(0,-1);for(let i=1;i<=parts.length;i++){const d=parts.slice(0,i).join('/');if(!made.has(d)){await go('MKCOL',path(d)+'/',{},undefined,[405]);made.add(d)}}};
  const props=async(url,depth)=>{const r=await go('PROPFIND',url,{Depth:depth,'Content-Type':'application/xml'},'<?xml version="1.0"?><d:propfind xmlns:d="DAV:"><d:prop><d:resourcetype/><d:getetag/><d:getlastmodified/><d:getcontentlength/></d:prop></d:propfind>',[404]);if(r.status===404)return null;
    return [...new DOMParser().parseFromString(await r.text(),'application/xml').getElementsByTagNameNS('DAV:','response')].map(n=>{const g=t=>n.getElementsByTagNameNS('DAV:',t)[0]?.textContent?.trim()||'';return {href:new URL(g('href'),root).pathname,dir:!!n.getElementsByTagNameNS('DAV:','collection').length,rev:g('getetag')||g('getlastmodified')+'-'+g('getcontentlength')}})};
  const one=async p=>(await props(path(p),'0'))?.[0]?.rev||null;
  return {
    list:async()=>{
      const out=new Map(),base=new URL(root).pathname,seen=new Set();
      const walk=async url=>{if(seen.has(url)||seen.size>2000)return;seen.add(url);const l=await props(url,'1');if(!l){if(url===root){await go('MKCOL',root,{},undefined,[405]);return}return}
        for(const x of l){let p;try{p=decodeURIComponent(x.href)}catch{continue}const b=decodeURIComponent(base);if(!p.startsWith(b)||p.replace(/\/$/,'')===decodeURIComponent(new URL(url).pathname).replace(/\/$/,''))continue;p=p.slice(b.length);if(p.split('/').some(s=>s.startsWith('.')))continue;if(x.dir){made.add(p.replace(/\/$/,''));await walk(new URL(x.href.replace(/\/*$/,'/'),root).href)}else if(/\.md$/i.test(p)||PIC.test(p))out.set(p,x.rev)}};
      await walk(root);return out},
    read:async p=>{const r=await go('GET',path(p));return {blob:await r.blob(),rev:tag(r)||await one(p)}},
    write:async(p,data,was)=>{const strong=was&&/^"/.test(was);if(was&&!strong&&await one(p)!==was)throw gone();await dirs(p);const r=await go('PUT',path(p),{'Content-Type':typeof data==='string'?'text/markdown;charset=utf-8':'application/octet-stream',...(was===null?{'If-None-Match':'*'}:strong?{'If-Match':was}:{})},data);return tag(r)||await one(p)},
    del:async(p,was)=>{const strong=/^"/.test(was);if(!strong&&await one(p)!==was)throw gone();await go('DELETE',path(p),strong?{'If-Match':was}:{},undefined,[404])}
  };
};

// ---------- one round ----------
const clean=s=>s.replace(/[\\/:*?"<>|]/g,'').trim();
const md=(d,names)=>{const e=document.createElement('div');e.innerHTML=A.get('wb-d-'+d.id,'');return A.toMd(e,{file:true,names})};
const round=async(R,ask)=>{
  A.saveNow();await A.store.settle();
  const files=await R.list(),N=state.notes,notes=A.docs().filter(d=>!d.enc),live=new Set(notes.map(d=>d.id)),used=new Set([...files.keys()].map(p=>p.toLowerCase()));
  const lostHere=Object.keys(N).filter(id=>!live.has(id)&&files.has(N[id].p)),lostThere=notes.filter(d=>N[d.id]&&!files.has(N[d.id].p)),many=n=>n>3&&n>Object.keys(N).length/2;
  // An emptied folder or library is more often an accident than a wish, so ask first.
  if(many(lostHere.length)||many(lostThere.length)){
    if(!ask){paused=true;A.toast('Sync paused: many notes are missing on one side',{label:'Review',fn:()=>now()});return}
    if(!await A.ask({title:many(lostThere.length)?`Move ${lostThere.length} notes to the trash?`:`Delete ${lostHere.length} files?`,text:many(lostThere.length)?'Their files are gone from the synced folder. If that wasn’t you, cancel and check the folder.':'Those notes were deleted here, so their synced files would be deleted too.',ok:'Continue',danger:true})){paused=true;return}
  }
  paused=false;const c={up:0,down:0,both:0,del:0,skip:0};
  const wish=d=>{const f=A.normF((d.folder||'').split('/').map(s=>clean(s).replace(/^\.+/,'')).join('/'));return ((f?f+'/':'')+(clean(A.titleOf(d)).replace(/^\.+/,'').slice(0,60).trim()||'Untitled')).normalize()};
  const pathOf=(d,own)=>{const b=wish(d);let p=b+'.md',i=2;while(p!==own&&used.has(p.toLowerCase())){p=`${b} ${i++}.md`}return p};
  const names=new Map(notes.map(d=>[d.id,clean(A.titleOf(d))||'Untitled']));
  const images=async t=>{for(const [,id] of t.matchAll(/\]\(images\/([\w-]+\.\w+)\)/g)){const p='images/'+id;if(files.has(p))continue;const x=await A.need('images').then(m=>m.getImage(id));if(x)files.set(p,await R.write(p,x.blob,null))}};
  const pull=async(p,t)=>{for(const [,id] of t.matchAll(/\]\(images\/([\w-]+\.\w+)\)/g))if(files.has('images/'+id))try{const I=await A.need('images');if(await I.getImage(id))continue;const was=await I.restore(id,new Uint8Array(await (await R.read('images/'+id)).blob.arrayBuffer()));if(was!==id)t=t.split(`(images/${id})`).join(`(images/${was})`)}catch{}return A.mdToHtml(t)};
  const read=async p=>{const x=await R.read(p);return {t:await x.blob.text(),rev:x.rev}};
  const put=async(d,t,p,was)=>{await images(t);const rev=await R.write(p,t,was);files.set(p,rev);used.add(p.toLowerCase());N[d.id]={p,rev,h:await hash(t),f:await hash(t),k:pathOf(d,p)};c.up++};
  const took=async(d,p,x)=>{N[d.id]={p,rev:x.rev,h:await hash(md(d,names)),f:await hash(x.t),k:pathOf(d,p)};c.down++};
  const fresh=async(p,x,suffix='')=>{const parts=p.replace(/\.md$/i,'').split('/'),n=parts.pop(),id=A.addDoc(await pull(p,x.t),n+suffix,A.normF(parts.join('/')));delete A.doc(id).ws;names.set(id,clean(n+suffix));return A.doc(id)};
  const each=async fn=>{try{await fn()}catch(e){if(!e.race)throw e;c.skip++}};

  for(const d of notes)await each(async()=>{
    if(!A.doc(d.id))return;const s=N[d.id];let t=md(d,names);
    if(!s){
      const same=[...files.keys()].find(p=>p.toLowerCase()===(wish(d)+'.md').toLowerCase()&&!Object.values(N).some(x=>x.p===p));
      if(same){const x=await read(same);if(x.t.trim()===t.trim()){N[d.id]={p:same,rev:x.rev,h:await hash(t),f:await hash(x.t),k:pathOf(d,same)};return}}
      if(!t.trim()&&!d.name)return;return put(d,t,pathOf(d,''),null);
    }
    const mine=await hash(t)!==s.h,rev=files.get(s.p);
    if(rev===undefined){if(mine||!state.done)return put(d,t,pathOf(d,''),null);
      // the same text under a new name means the file was renamed or moved
      for(const p of files.keys())if(/\.md$/i.test(p)&&!Object.values(N).some(x=>x.p===p)){const y=await read(p);if(await hash(y.t)===s.f){const parts=p.replace(/\.md$/i,'').split('/');d.name=parts.pop();d.folder=A.normF(parts.join('/'));N[d.id]={...s,p,rev:y.rev,k:pathOf(d,p)};if(A.doc().id===d.id)A.titleUI();c.down++;return}}
      delete N[d.id];A.delDoc(d.id);c.del++;return}
    let x=null;if(rev!==s.rev){x=await read(s.p);if(await hash(x.t)===s.f){s.rev=x.rev;x=null}}
    if(x){
      t=md(d,names);const late=await hash(t)!==s.h;
      if(!late){const h=await pull(s.p,x.t);A.saveNow();if(md(d,names)!==t)return c.skip++;A.putDoc(d.id,h);return took(d,s.p,x)}
      if(x.t.trim()===t.trim())return took(d,s.p,x);
      const o=await fresh(s.p,x,` (other copy, ${new Date().toLocaleDateString('en-CA')})`);await put(o,md(o,names),pathOf(o,''),null);await put(d,t,s.p,x.rev);c.both++;return;
    }
    const to=pathOf(d,s.p);
    if(to!==s.p&&to!==s.k){const old=s.p,r=files.get(old);await put(d,t,to,null);await R.del(old,r);files.delete(old);used.delete(old.toLowerCase());return}
    if(mine)await put(d,t,s.p,s.rev);
  });
  for(const id of Object.keys(N))if(!live.has(id)&&!A.doc(id)||A.doc(id)?.enc)await each(async()=>{
    const s=N[id],rev=files.get(s.p);if(rev===undefined){delete N[id];return}
    if(rev!==s.rev){const x=await read(s.p);if(await hash(x.t)!==s.f){delete N[id];return}s.rev=x.rev}
    await R.del(s.p,s.rev);files.delete(s.p);delete N[id];c.del++;
  });
  const known=new Set(Object.values(N).map(s=>s.p));
  for(const p of files.keys())if(/\.md$/i.test(p)&&!known.has(p))await each(async()=>{const x=await read(p),d=await fresh(p,x);await took(d,p,x)});
  state.done=true;A.saveIndex();A.renderList();return c;
};

const key=()=>conf.mode==='dav'?'dav:'+conf.url+'|'+conf.user:'dir:'+(conf.dirId||'');
const saveState=()=>A.store.misc.put('sync-state',state);
const ready=()=>conf.mode==='dir'?!!dir:conf.mode==='dav'?!!(conf.url&&pass):false;
const run=async ask=>{
  if(busy||!ready()||(paused&&!ask))return;busy=true;clearTimeout(timer);
  try{await navigator.locks.request('dfn-sync',{ifAvailable:true},async lock=>{
    if(!lock){if(ask)A.toast('Another tab is syncing');return}
    if(conf.mode==='dir'&&dir.queryPermission&&await dir.queryPermission({mode:'readwrite'})!=='granted'&&!(ask&&await dir.requestPermission({mode:'readwrite'})==='granted')){if(!ask&&last!=='perm'){last='perm';A.toast('Sync needs permission for your folder',{label:'Allow',fn:()=>run(true)})}return}
    state=await A.store.misc.get('sync-state');if(state?.key!==key())state={key:key(),notes:{},done:false};
    let c;try{c=await round(conf.mode==='dir'?folderStore(dir):davStore(conf),ask)}finally{await saveState()}
    if(!c)return;last='Last synced '+new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
    if(c.both)A.toast(`${c.both} note${c.both>1?'s':''} changed in both places. Both copies were kept`);else if(ask)A.toast(c.up+c.down+c.del?`Synced: ${c.up} sent, ${c.down} received${c.del?`, ${c.del} deleted`:''}`:'Everything is up to date');
  })}catch(e){console.error(e);const m=e.name==='NotFoundError'?'The synced folder is gone: choose it again':e.message||'unknown problem';if(ask||last!==m)A.toast('Sync failed: '+m);last=m}
  finally{busy=false;plan(3e5)}
};
const plan=ms=>{clearTimeout(timer);if(A.on('sync')&&ready())timer=setTimeout(()=>run(),ms)};
export const now=()=>conf.mode&&(conf.mode==='dir'?dir:pass)?run(true):home();
export const home=()=>A.view('Folder and WebDAV sync',el=>{
  const pick=!!window.showDirectoryPicker,e=A.esc;
  el.innerHTML=`<p>Every note is kept as a .md file, both ways. If a note changes in both places, you get both copies. Encrypted notes are never synced.</p>${conf.mode?`<h3>Now</h3><p>${conf.mode==='dir'?`Syncing with the folder <b>${e(dir?.name||'?')}</b>`:`Syncing with <b>${e(conf.url)}</b>${pass?'':'. Enter the password to continue'}`}. <span role="status">${e(last==='perm'?'Waiting for permission':last)}</span></p><div class="acts">${ready()?'<button class="pill pri" data-x="now">Sync now</button>':''}<button class="pill" data-x="stop">Stop syncing</button></div>`:''}
  <h3>Folder on this computer</h3>${pick?`<p>Works while the editor is open. Pick an empty folder, or one with .md files to bring in.</p><div class="acts"><button class="pill" data-x="dir">${conf.mode==='dir'?'Change folder…':'Choose folder…'}</button></div>`:'<p>This needs Chrome or Edge on a computer.</p>'}
  <h3>WebDAV server</h3><p>For example Nextcloud. Notes go straight from this browser to your server, which must allow requests from ${e(location.origin)} (CORS). Use an app password.</p><form><label>Folder address <input class="full" name="url" type="url" required placeholder="https://cloud.example.com/remote.php/dav/files/me/Notes/" value="${e(conf.url||'')}"></label><div class="acts"><label class="grow">User name <input class="full" name="user" autocomplete="username" value="${e(conf.user||'')}"></label><label class="grow">Password <input class="full" name="pass" type="password" autocomplete="current-password" required></label></div><label><input type="checkbox" name="keep"> Remember the password in this browser. Anyone using this browser profile could read it</label><div class="acts"><button class="pill">Connect</button></div></form>`;
  el.onclick=async ev=>{const x=ev.target.closest('[data-x]')?.dataset.x;if(!x)return;
    if(x==='now')await run(true);
    else if(x==='stop'){conf={};pass='';dir=null;last='';clearTimeout(timer);save();await A.store.misc.del('sync-dir');await A.store.misc.del('sync-state');A.toast('Sync stopped. Your notes and files stay as they are')}
    else{let d;try{d=await showDirectoryPicker({mode:'readwrite',id:'dfn-sync'})}catch{return}dir=d;conf={mode:'dir',dirId:A.nid()};pass='';paused=false;save();await A.store.misc.put('sync-dir',d);await run(true)}
    if(A.$('mp').open)home()};
  el.querySelector('form').onsubmit=async ev=>{ev.preventDefault();const f=ev.target.elements;let u;try{u=new URL(f.url.value.trim())}catch{return A.toast('That address isn’t valid')}
    if(u.protocol!=='https:'&&!/^(localhost|127\.0\.0\.1)$/.test(u.hostname))return A.toast('Use an https:// address, so your password stays private');if(u.username||u.password)return A.toast('Leave the user name and password out of the address');
    u.hash=u.search='';conf={mode:'dav',url:u.href.replace(/\/*$/,'/'),user:f.user.value.trim(),...(f.keep.checked?{pass:f.pass.value}:{})};pass=f.pass.value;paused=false;save();await run(true);if(A.$('mp').open)home()};
});
const save=()=>A.set('wb-sync',JSON.stringify(conf));
export const start=async()=>{conf=JSON.parse(A.get('wb-sync')||'{}');pass=conf.pass||'';dir=conf.mode==='dir'?await A.store.misc.get('sync-dir').catch(()=>null)||null:null;if(ready())plan(2000)};
export const init=async a=>{A=a;await start();A.hook('save',()=>plan(15000));A.hook('mods',()=>plan(2000));document.addEventListener('visibilitychange',()=>{if(!document.hidden)plan(1000)})};
