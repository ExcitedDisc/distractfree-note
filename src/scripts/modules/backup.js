// Storage and backups: space used, protection from clean-up, encrypted backups, and automatic backups to a folder.
import { sealFile } from '../crypt.js';
let A,dir=null,timer,running=false;
const conf=()=>({every:1440,keep:10,...JSON.parse(A.get('wb-auto')||'{}')});
const save=c=>A.set('wb-auto',JSON.stringify(c));
const PRE='distractfree-note-auto-';
const size=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':n>=1e6?(n/1e6).toFixed(1)+' MB':Math.max(1,Math.round(n/1e3))+' KB';
const allowed=async ask=>{const o={mode:'readwrite'};let p=await dir.queryPermission(o);if(p==='prompt'&&ask)p=await dir.requestPermission(o);return p==='granted'};
const run=async(ask=false)=>{
  if(!dir||running)return false;running=true;
  try{
    if(!await allowed(ask)){if(!ask)A.toast('Automatic backup needs permission for your folder',{label:'Allow',fn:()=>run(true)});return false}
    const {blob}=await A.buildBackup(),t=new Date(),n=`${PRE}${t.toISOString().slice(0,16).replace(/[:T]/g,'-')}.zip`;
    const w=await (await dir.getFileHandle(n,{create:true})).createWritable();await w.write(blob);await w.close();
    A.set('wb-lastBackup',String(Date.now()));A.set('wb-lastAuto',String(Date.now()));
    const old=[];for await(const k of dir.keys())if(k.startsWith(PRE)&&k.endsWith('.zip'))old.push(k);
    for(const k of old.sort().slice(0,-conf().keep))await dir.removeEntry(k);
    if(ask)A.toast('Backed up to '+dir.name);return true;
  }catch(e){A.toast(e?.name==='NotFoundError'?'The backup folder is gone: choose it again':'Automatic backup failed');return false}
  finally{running=false;plan()}
};
const plan=()=>{clearTimeout(timer);if(!dir)return;const wait=+A.get('wb-lastAuto',0)+conf().every*6e4-Date.now();timer=setTimeout(()=>run(),Math.min(2**31-1,Math.max(wait,60000)))};
export const encrypted=async()=>{
  const p=await A.ask({title:'Password for this backup',text:'You need it to restore the backup. It can’t be recovered.',input:true,type:'password',ok:'Next'});if(p===null)return;
  if(p.length<8)return A.toast('Use at least 8 characters');
  const q=await A.ask({title:'Type the password again',input:true,type:'password',ok:'Save backup'});if(q===null)return;if(p!==q)return A.toast('The passwords don’t match');
  const {blob,name}=await A.buildBackup();A.saveBlob(name.replace(/\.zip$/,'.dfnbackup'),await sealFile(p,blob));A.set('wb-lastBackup',String(Date.now()));A.toast('Encrypted backup saved');
};
export const openPanel=()=>A.view('Storage and backups',async el=>{
  const e=await navigator.storage?.estimate?.().catch(()=>null),kept=await navigator.storage?.persisted?.().catch(()=>false),c=conf(),pick=!!window.showDirectoryPicker,V=A.on('vault')&&A.get('wb-vault')?await A.need('vault'):null,last=+A.get('wb-lastBackup',0),pc=e?.quota?e.usage/e.quota*100:0;
  el.innerHTML=`<h3>Space</h3>${e?`<div class="meter"><i style="width:${Math.max(1,pc)}%"${pc>80?' class="full"':''}></i></div><p>${size(e.usage)} used of about ${size(e.quota)} this browser allows.${pc>80?' <b>Nearly full: back up and delete what you don’t need.</b>':''}</p>`:'<p>This browser doesn’t report how much space is used.</p>'}
  <p>${kept?'Protected: the browser won’t clear your notes to free up space.':'The browser may clear notes if the device runs low on space.'} ${kept?'':'<button class="pill" data-x="keep">Protect my notes</button>'}</p>
  <h3>Backups</h3><p>${last?'Last backup: '+new Date(last).toLocaleString():'No backup yet.'}</p><div class="acts"><button class="pill pri" data-x="zip">Back up now</button><button class="pill" data-x="enc">Encrypted backup…</button><button class="pill" data-x="imp">Restore a backup…</button></div>
  <h3>Automatic backups</h3>${pick?`<p>${dir?`Saving to the folder <b>${A.esc(dir.name)}</b> while the editor is open.`:'Choose a folder on this computer, such as one your cloud drive syncs.'}</p><div class="acts"><button class="pill" data-x="dir">${dir?'Change folder':'Choose folder'}</button>${dir?`<button class="pill" data-x="now">Back up to folder now</button><button class="pill" data-x="stop">Stop</button><label>Every <select data-c="every">${[[60,'hour'],[1440,'day'],[10080,'week']].map(([v,t])=>`<option value="${v}"${v===c.every?' selected':''}>${t}</option>`).join('')}</select></label><label>Keep <select data-c="keep">${[5,10,30].map(v=>`<option${v===c.keep?' selected':''}>${v}</option>`).join('')}</select></label>`:''}</div>`:'<p>This needs Chrome or Edge on a computer. Here, you’ll be reminded each week instead.</p>'}
  ${V?`<h3>Encrypted notes</h3><label>Lock after <select data-c="mins">${[[1,'1 minute'],[5,'5 minutes'],[10,'10 minutes'],[30,'30 minutes'],[0,'closing the page only']].map(([v,t])=>`<option value="${v}"${v===V.minutes()?' selected':''}>${t}</option>`).join('')}</select></label>`:''}`;
  el.onclick=async ev=>{const x=ev.target.closest('[data-x]')?.dataset.x;if(!x)return;
    if(x==='keep')A.toast(await navigator.storage?.persist?.()?'Your notes are protected':'The browser said no. Installing the app usually helps');
    else if(x==='zip')await A.backupAll();else if(x==='enc')await encrypted();else if(x==='imp')return A.pickFiles();
    else if(x==='dir'){try{dir=await showDirectoryPicker({mode:'readwrite',id:'dfn-backup'})}catch{return}await A.store.misc.put('backup-dir',dir);await run(true)}
    else if(x==='now')await run(true);else if(x==='stop'){dir=null;clearTimeout(timer);await A.store.misc.del('backup-dir')}
    openPanel()};
  el.onchange=ev=>{const k=ev.target.dataset.c,v=+ev.target.value;if(k==='mins')V.minutes(v);else if(k){save({...conf(),[k]:v});plan()}};
});
export const commands=()=>[['Storage and backups','space, automatic, encrypted',openPanel],['Encrypted backup','password',encrypted]];
export const init=async api=>{A=api;dir=await A.store.misc.get('backup-dir').catch(()=>null)||null;plan()};
