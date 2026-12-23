// Slideshows, one PDF from several notes, and links that carry a whole note.
import { pickNotes, noteEl } from './pick.js';
let A;
const MAX=30000,enc=new TextEncoder(),dec=new TextDecoder();
const body=async src=>{const c=A.withNotes(await A.exportClone(src));c.querySelectorAll('.emb').forEach(e=>e.replaceWith('['+e.dataset.embed+']'));return c};

// ---------- slideshow ----------
// A divider starts a new slide. Without dividers, each main or section heading does.
const split=c=>{
  const kids=[...c.children],hr=kids.some(n=>n.tagName==='HR'&&!n.dataset.notes),out=[[]];
  for(const n of kids){if(hr?n.tagName==='HR':/^H[12]$/.test(n.tagName)&&out.at(-1).length)out.push([]);if(!(hr&&n.tagName==='HR'))out.at(-1).push(n)}
  return out.filter(s=>s.some(n=>n.textContent.trim()||n.querySelector('img,svg')||n.tagName==='IMG'));
};
export const slides=async()=>{
  A.saveNow();if(A.store.isLocked(A.doc().id))return A.toast('Unlock this note first');
  const S=split(await body());if(!S.length)return A.toast('Write something first');
  const d=document.createElement('dialog');d.id='show';d.setAttribute('aria-label','Slideshow');
  d.innerHTML='<article></article><footer><button class="pill" data-s="-1" aria-label="Previous slide">‹</button><span role="status"></span><button class="pill" data-s="1" aria-label="Next slide">›</button><button class="pill" data-s="0">End</button></footer>';
  document.body.append(d);const a=d.firstChild;let i=0;
  const fit=()=>{let s=Math.min(innerWidth/26,innerHeight/14,60);do{a.style.fontSize=s+'px';s*=.92}while(s>12&&(a.scrollHeight>a.clientHeight+2||a.scrollWidth>a.clientWidth+2))};
  const go=n=>{i=Math.max(0,Math.min(S.length-1,n));a.replaceChildren(...S[i]);a.classList.toggle('lone',S[i].length===1&&/^H/.test(S[i][0].tagName));d.lastChild.querySelector('span').textContent=`${i+1} / ${S.length}`;a.scrollTop=0;fit();a.querySelectorAll('img').forEach(m=>m.complete||(m.onload=fit))};
  const end=()=>{removeEventListener('resize',fit);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});d.remove();A.ed.focus()};
  d.addEventListener('close',end);addEventListener('resize',fit);
  d.onkeydown=e=>{const k=e.key;if(/^(ArrowRight|ArrowDown|PageDown| |Enter)$/.test(k)&&!e.target.closest('button'))go(i+1);else if(/^(ArrowRight|PageDown)$/.test(k))go(i+1);else if(/^(ArrowLeft|ArrowUp|PageUp|Backspace)$/.test(k))go(i-1);else if(k==='Home')go(0);else if(k==='End')go(S.length-1);else if(k==='f')document.fullscreenElement?document.exitFullscreen():d.requestFullscreen?.().catch(()=>{});else return;e.preventDefault()};
  d.onclick=e=>{const b=e.target.closest('[data-s]');if(b){if(b.dataset.s==='0')d.close();else go(i+ +b.dataset.s)}else if(!e.target.closest('a,summary'))go(i+(e.clientX<innerWidth/3?-1:1))};
  d.showModal();d.tabIndex=-1;d.focus();go(0);d.requestFullscreen?.().catch(()=>{});
};

// ---------- combined PDF ----------
export const pdf=async()=>{
  A.saveNow();const ids=await pickNotes(A,'Combined PDF','Make PDF',{text:'Each note starts on a new page, in the order you choose them. Then pick “Save as PDF” in the print window.',start:A.store.isLocked(A.doc().id)?[]:[A.doc().id]});if(!ids)return;
  const p=document.createElement('div');p.id='printAll';
  for(const id of ids){
    const c=await body(id===A.doc().id?undefined:noteEl(A,id)),s=document.createElement('section'),t=A.titleOf(A.doc(id)),h=c.querySelector('h1');
    if(!h||h.textContent.trim()!==t){const x=document.createElement('h1');x.textContent=t;s.append(x)}
    c.querySelectorAll('details').forEach(d=>d.open=true);s.append(...c.childNodes);
    s.querySelectorAll('[id]').forEach(e=>{e.id=id+e.id});s.querySelectorAll('a[href^="#h-"]').forEach(a=>a.setAttribute('href','#'+id+a.getAttribute('href').slice(1)));p.append(s);
  }
  document.body.append(p);document.body.classList.add('printall');
  await Promise.all([...p.querySelectorAll('img')].map(i=>i.decode().catch(()=>{})));
  const title=document.title;document.title=ids.length>1?`${ids.length} notes`:A.titleOf(A.doc(ids[0]));
  addEventListener('afterprint',()=>{p.remove();document.body.classList.remove('printall');document.title=title},{once:true});print();
};

// ---------- links that contain the note ----------
const pipe=(u,s)=>new Blob([u]).stream().pipeThrough(s);
const b64=u=>{let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const pack=async o=>b64(new Uint8Array(await new Response(pipe(enc.encode(JSON.stringify(o)),new CompressionStream('deflate-raw'))).arrayBuffer()));
const unpack=async t=>{
  const u=Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)),r=pipe(u,new DecompressionStream('deflate-raw')).getReader(),l=[];let n=0;
  for(;;){const {done,value}=await r.read();if(done)break;n+=value.length;if(n>2e6){r.cancel();throw new Error('too big')}l.push(value)}
  return JSON.parse(dec.decode(await new Blob(l).arrayBuffer()));
};
export const link=async()=>{
  A.saveNow();const d=A.doc();if(A.store.isLocked(d.id))return A.toast('Unlock this note first');
  const md=A.toMd(A.ed,{file:true}).replace(/!\[([^\]]*)\]\(images\/[^)]+\)/g,(m,t)=>`(picture${t?': '+t.split('|')[0]:''})`),pics=A.ed.querySelectorAll('img[data-img]').length;if(!A.count(md))return A.toast('Write something first');
  const url=`${location.origin}${location.pathname}#n=${await pack({n:d.name||'',m:md})}`;
  if(url.length>MAX)return A.toast('This note is too long for a link. Save it as a file instead');
  if(!await A.ask({title:'Copy a link to this note?',text:`Anyone with the link can read the note, and it can’t be taken back. The text is inside the link itself and is never sent to our server.${d.enc?'\n\nThis note is encrypted here, but the link is not.':''}${pics?'\n\nPictures are left out.':''}${url.length>2000?`\n\nThe link is ${url.length.toLocaleString()} characters, which some chat apps cut short.`:''}`,ok:'Copy link'}))return;
  A.copyText(url,'Link copied');
};
export const receive=async t=>{
  let o;try{o=await unpack(t);if(typeof o?.m!=='string')throw 0}catch{return A.toast('That shared link is damaged or incomplete')}
  const n=String(o.n||'').slice(0,120);
  if(await A.ask({title:n?`Add “${n}” to your notes?`:'Add this shared note?',text:o.m.replace(/[#*_`>|]/g,'').trim().slice(0,240)+(o.m.length>240?'…':''),ok:'Add note'})){A.saveNow();A.load(A.addDoc(A.mdToHtml(o.m),n));A.toast('Note added')}
};
export const init=a=>A=a;
