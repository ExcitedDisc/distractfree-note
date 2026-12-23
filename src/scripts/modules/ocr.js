// Reads text from pictures with Tesseract. Everything it needs is served by this site.
import { createWorker } from 'tesseract.js';
let A;const base=new URL(import.meta.env.BASE_URL.replace(/\/?$/,'/')+'vendor/ocr/',location.origin).href;
let busy=false;
export const readBlob=async blob=>{let w;try{w=await createWorker('eng',1,{workerPath:base+'worker.min.js',corePath:base,langPath:base,gzip:true,logger:m=>{if(m.status==='recognizing text')A.toast(`Reading the picture… ${Math.round(m.progress*100)}%`)}});return (await w.recognize(blob)).data.text.trim()}finally{await w?.terminate()}};
export const fromImage=async img=>{
  if(busy)return;busy=true;A.toast('Reading the picture…');
  try{const x=await A.need('images').then(m=>m.getImage(img.dataset.img)),t=await readBlob(x.blob);if(!t)return A.toast('No text was found in that picture');
    A.manual(()=>{const top=img.closest('#ed>*'),f=document.createElement('template');f.innerHTML=t.split(/\n{2,}/).map(p=>`<p>${A.esc(p.replace(/\n/g,' '))}</p>`).join('');top.after(f.content)});A.schedule();A.refreshSoon();A.toast('Text added under the picture. Check it for mistakes')}
  catch(e){console.error(e);A.toast('Could not read that picture')}finally{busy=false}
};
export const pick=()=>{const l=[...A.ed.querySelectorAll('img[data-img]')];if(!l.length)return A.toast('Add a picture to this note first');fromImage(l.at(-1))};
export const init=a=>A=a;
