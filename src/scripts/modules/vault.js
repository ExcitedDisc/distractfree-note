// Encrypted notes: one password for all of them, asked for again after a quiet spell.
import { keyFrom, sealText, unsealText, b64, un64, rand, ITER } from '../crypt.js';
let A,key=null,timer,last=0;
const conf=()=>JSON.parse(A.get('wb-vault')||'null');
const CHECK='distractfree';
export const unlocked=()=>!!key;
const use=k=>{key=k;A.store.vault.seal=t=>sealText(k,t);A.store.vault.opened=s=>unsealText(k,s);tick()};
const tick=()=>{clearTimeout(timer);last=Date.now();const m=conf()?.mins??10;if(key&&m)timer=setTimeout(lock,m*6e4)};
export const lock=async()=>{
  if(!key)return;clearTimeout(timer);A.saveNow();await A.store.closeAll();key=null;
  if(A.store.isEnc(A.doc().id))A.load(A.doc().id);else A.renderList();
};
const create=async()=>{
  const p=await A.ask({title:'Choose a password for encrypted notes',text:'The same password opens every encrypted note. It can’t be reset: if you forget it, those notes are gone.',input:true,type:'password',ok:'Next'});
  if(p===null)return false;if(p.length<8){A.toast('Use at least 8 characters');return false}
  const q=await A.ask({title:'Type the password again',input:true,type:'password',ok:'Set password'});
  if(q===null)return false;if(p!==q){A.toast('The passwords don’t match');return false}
  const salt=rand(16),k=await keyFrom(p,salt);
  if(!A.set('wb-vault',JSON.stringify({salt:b64(salt),iter:ITER,check:await sealText(k,CHECK),mins:10})))return false;
  use(k);return true;
};
export const unlock=async()=>{
  if(key)return true;const c=conf();if(!c)return create();
  const p=await A.ask({title:'Unlock encrypted notes',input:true,type:'password',ok:'Unlock'});if(p===null)return false;
  try{
    const k=await keyFrom(p,un64(c.salt),c.iter);if(await unsealText(k,c.check)!==CHECK)throw 0;
    await A.store.openAll(s=>unsealText(k,s));use(k);
  }catch{A.toast('That password didn’t work');return false}
  return true;
};
export const toggle=async(id=A.doc().id)=>{
  if(!A.store.canEncrypt())return A.toast('Encryption isn’t available in this browser');
  A.saveNow();const d=A.docs().find(x=>x.id===id);
  if(A.store.isEnc(id)){
    if(!await unlock())return;
    await A.store.unlockNote(id);delete d.enc;A.saveIndex();A.load(A.doc().id);A.toast('Encryption removed from this note');return;
  }
  if(!await unlock())return;
  if(!d.name)d.name=A.titleOf(d)||'Encrypted note';
  await A.store.lockNote(id);d.enc=true;d.first='';A.saveIndex();A.renderList();A.titleUI();
  A.toast('Note encrypted. Its title, folder and pictures are not');
};
export const minutes=v=>{const c=conf();if(!c)return null;if(v!==undefined){c.mins=v;A.set('wb-vault',JSON.stringify(c));tick()}return c.mins};
export const exportNote=id=>{const c=conf();return c&&{salt:c.salt,iter:c.iter,data:A.store.raw('wb-d-'+id).slice(5)}};
const keys=new Map();
export const importNote=async x=>{
  const c=conf();let k=key&&c.salt===x.salt?key:keys.get(x.salt);
  if(!k){const p=await A.ask({title:'Password for the encrypted notes in this backup',input:true,type:'password',ok:'Open'});if(p===null)return null;k=await keyFrom(p,un64(x.salt),Math.min(1e7,+x.iter||ITER))}
  const t=await unsealText(k,x.data);keys.set(x.salt,k);return t;
};
export const commands=()=>[[A.store.isEnc(A.doc().id)?'Remove encryption from this note':'Encrypt this note','password',()=>toggle()],...(key?[['Lock encrypted notes now','',lock]]:[])];
export const init=api=>{A=api;['keydown','pointerdown'].forEach(e=>addEventListener(e,()=>{if(key&&Date.now()-last>5000)tick()},{passive:true,capture:true}));
  document.addEventListener('visibilitychange',()=>{const m=conf()?.mins;if(!document.hidden&&key&&m&&Date.now()-last>m*6e4)lock()})};
