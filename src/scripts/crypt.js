// Password encryption: PBKDF2-SHA-256 for the key, AES-256-GCM for the data.
export const ITER=600000;
const enc=new TextEncoder(),dec=new TextDecoder();
export const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
export const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export const rand=n=>crypto.getRandomValues(new Uint8Array(n));
export const keyFrom=async(pass,salt,iterations=ITER)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations},await crypto.subtle.importKey('raw',enc.encode(pass.normalize('NFKC')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
export const seal=async(key,data)=>{const iv=rand(12),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,data)),o=new Uint8Array(12+c.length);o.set(iv);o.set(c,12);return o};
export const unseal=async(key,u)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.subarray(0,12)},key,u.subarray(12)));
export const sealText=async(key,t)=>b64(await seal(key,enc.encode(t)));
export const unsealText=async(key,s)=>dec.decode(await unseal(key,un64(s)));

// Encrypted backup file: "DFNB", version, iterations, salt, then the sealed zip.
export const sealFile=async(pass,blob)=>{const salt=rand(16),h=new Uint8Array(9);h.set(enc.encode('DFNB'));h[4]=1;new DataView(h.buffer).setUint32(5,ITER);return new Blob([h,salt,await seal(await keyFrom(pass,salt),new Uint8Array(await blob.arrayBuffer()))])};
export const unsealFile=async(pass,buf)=>{
  const u=new Uint8Array(buf);if(dec.decode(u.subarray(0,4))!=='DFNB'||u[4]!==1)throw new Error('format');
  const n=new DataView(buf).getUint32(5);if(n<1000||n>1e7)throw new Error('format');
  return (await unseal(await keyFrom(pass,u.slice(9,25),n),u.subarray(25))).buffer;
};
