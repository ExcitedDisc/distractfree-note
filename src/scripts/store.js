// Note storage. Note text (wb-d-ID) and versions (wb-h-ID) live in IndexedDB; the index and settings stay in localStorage.
// All of it is held in memory too, so the editor can read and write without waiting.
const BIG=/^wb-[dh]-/,J='wb-j-',ENC='enc1:',MARK='wb-idb',KEEP=30*864e5;
const LS={get:k=>{try{return localStorage.getItem(k)}catch{return null}},del:k=>{try{localStorage.removeItem(k)}catch{}},keys:()=>{try{return Object.keys(localStorage)}catch{return []}}};
let db=null,mem=null,queue=new Map(),busy=null,onError=()=>{};
const plain=new Map(),chan='BroadcastChannel' in self?new BroadcastChannel('dfn-notes'):null;
export const vault={seal:null,opened:null};

const open=()=>new Promise((res,rej)=>{
  const t=setTimeout(()=>rej(new Error('timeout')),8000),r=indexedDB.open('dfn-notes',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('misc')};
  r.onsuccess=()=>{clearTimeout(t);r.result.onversionchange=()=>r.result.close();res(r.result)};
  r.onerror=()=>{clearTimeout(t);rej(r.error)};
});
const tx=(store,mode,fn)=>new Promise((res,rej)=>{const t=db.transaction(store,mode),r=fn(t.objectStore(store));t.oncomplete=()=>res(r?.result);t.onerror=t.onabort=()=>rej(t.error)});
const readAll=async()=>{let ks,vs;await tx('kv','readonly',s=>{ks=s.getAllKeys();vs=s.getAll()});return new Map(ks.result.map((k,i)=>[k,vs.result[i]]))};

// Returns false when notes were moved to IndexedDB earlier but it can't be opened now: carrying on would show old text.
export const boot=async()=>{
  try{db=await open()}catch{return !LS.get(MARK)}
  try{
    if(!LS.get(MARK)){
      const old=LS.keys().filter(k=>BIG.test(k)).map(k=>[k,LS.get(k)]);
      await tx('kv','readwrite',s=>{old.forEach(([k,v])=>s.put(v,k))});
      const now=await readAll();
      if(old.some(([k,v])=>now.get(k)!==v))throw new Error('copy failed');
      localStorage.setItem(MARK,String(Date.now()));
    }
    // edits that were saved here while the page closed; read inside the transaction so another tab's newer text wins
    await tx('kv','readwrite',s=>{LS.keys().filter(k=>k.startsWith(J)).forEach(k=>{const v=LS.get(k);if(v!==null)s.put(v,k.slice(J.length))})});
    LS.keys().filter(k=>k.startsWith(J)).forEach(LS.del);
    mem=await readAll();
  }catch{if(LS.get(MARK))return false;db=null;mem=null;return true}
  if(Date.now()-LS.get(MARK)>KEEP)dropCopies();
  return true;
};
// The pre-move copies are only a safety net, so they go first when localStorage needs room.
export const dropCopies=()=>{if(!mem)return false;const k=LS.keys().filter(k=>BIG.test(k));k.forEach(LS.del);return k.length>0};

const flush=()=>busy??=(async()=>{
  while(queue.size){
    const q=queue;queue=new Map();
    try{
      await tx('kv','readwrite',s=>{q.forEach((v,k)=>v===null?s.delete(k):s.put(v,k))});
      q.forEach((v,k)=>{if(v===null||LS.get(J+k)===v)LS.del(J+k);chan?.postMessage([k,v])});
    }catch(e){q.forEach((v,k)=>{if(!queue.has(k))queue.set(k,v)});if(!await onError(e))break}
  }
})().finally(()=>busy=null);
const write=(k,v)=>{v===null?mem.delete(k):mem.set(k,v);queue.set(k,v);queueMicrotask(flush)};
export const settle=async()=>{await sealing;await flush()};
export const setErrorHandler=f=>onError=f;

const idOf=k=>k.slice(5);
export const isBig=k=>!!mem&&BIG.test(k);
export const isEnc=id=>!!mem?.get('wb-d-'+id)?.startsWith(ENC);
export const isLocked=id=>isEnc(id)&&!plain.has('wb-d-'+id);
export const anyEnc=()=>!!mem&&[...mem.values()].some(v=>v.startsWith(ENC));
export const raw=k=>mem?.get(k)??null;
export const read=k=>{if(plain.has(k))return plain.get(k);const v=mem.get(k);return v===undefined?null:v.startsWith(ENC)?plain.get(k)??null:v};
let sealing=Promise.resolve();
const sealed=(k,v)=>{plain.set(k,v);sealing=sealing.then(async()=>{if(plain.get(k)!==v||!vault.seal)return;const c=await vault.seal(v);if(plain.has(k)&&mem.has('wb-d-'+idOf(k)))write(k,ENC+c)}).catch(e=>onError(e))};
export const save=(k,v)=>{
  if(isEnc(idOf(k))){if(isLocked(idOf(k))||!vault.seal)return false;sealed(k,v);return true}
  if(k.startsWith('wb-d-'))try{localStorage.setItem(J+k,v)}catch{LS.del(J+k)}
  write(k,v);return true;
};
export const drop=k=>{plain.delete(k);LS.del(k);LS.del(J+k);if(mem?.has(k))write(k,null)};
export const keys=()=>[...new Set([...LS.keys(),...(mem?.keys()||[])])];

// Encrypted notes: ciphertext is stored, and the readable text is only in memory while unlocked.
export const lockNote=async id=>{for(const k of ['wb-d-'+id,'wb-h-'+id]){const v=mem.get(k);if(v===undefined||v.startsWith(ENC))continue;const c=await vault.seal(v);plain.set(k,v);LS.del(k);LS.del(J+k);write(k,ENC+c)}await flush()};
export const unlockNote=async id=>{await sealing;for(const k of ['wb-d-'+id,'wb-h-'+id]){const v=plain.get(k);if(v===undefined)continue;plain.delete(k);write(k,v)}await flush()};
export const openAll=async decrypt=>{const out=[];for(const [k,v] of mem)if(v.startsWith(ENC))out.push([k,await decrypt(v.slice(ENC.length))]);out.forEach(([k,v])=>plain.set(k,v))};
export const closeAll=async()=>{await sealing;plain.clear();vault.seal=null};
export const canEncrypt=()=>!!mem&&!!crypto.subtle;

if(chan)chan.onmessage=({data:[k,v]})=>{if(!mem||queue.has(k))return;if(v===null){mem.delete(k);plain.delete(k);return}mem.set(k,v);if(!v.startsWith(ENC))plain.delete(k);else if(plain.has(k)||vault.seal)vault.opened?.(v.slice(ENC.length)).then(t=>{if(mem.get(k)===v)plain.set(k,t)},()=>{})};
// A tab still running the version before the move keeps writing to localStorage: take its edits too.
addEventListener('storage',e=>{if(mem&&e.key&&BIG.test(e.key)&&e.newValue!==null&&!isEnc(idOf(e.key)))write(e.key,e.newValue)});

// Data owned by modules: settings, file handles, review schedules.
export const misc={
  get:async k=>db?tx('misc','readonly',s=>s.get(k)):undefined,
  put:async(k,v)=>{if(!db)throw new Error('IndexedDB is not available');return tx('misc','readwrite',s=>s.put(v,k))},
  del:async k=>db&&tx('misc','readwrite',s=>s.delete(k)),
  keys:async()=>db?tx('misc','readonly',s=>s.getAllKeys()):[]
};
// Large attachments: the browser's private file system when it has one, otherwise IndexedDB.
const dir=async()=>{const r=await navigator.storage?.getDirectory?.();if(!r)throw new Error('no OPFS');const d=await r.getDirectoryHandle('files',{create:true});return d};
export const files={
  put:async(name,blob)=>{try{const f=await (await dir()).getFileHandle(name,{create:true});if(!f.createWritable)throw new Error('read only');const w=await f.createWritable();await w.write(blob);await w.close()}catch(e){if(e.name==='QuotaExceededError')throw e;await misc.put('f:'+name,blob)}},
  get:async name=>{const b=await misc.get('f:'+name);if(b)return b;try{return await (await (await dir()).getFileHandle(name)).getFile()}catch{return null}},
  del:async name=>{await misc.del('f:'+name);try{await (await dir()).removeEntry(name)}catch{}},
  list:async()=>{const out=(await misc.keys()).filter(k=>String(k).startsWith('f:')).map(k=>k.slice(2));try{for await(const n of (await dir()).keys())out.push(n)}catch{}return [...new Set(out)]}
};
