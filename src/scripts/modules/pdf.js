// PDF reader with highlights and notes. Files stay in the browser's private file system.
import * as P from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';
P.GlobalWorkerOptions.workerSrc=workerUrl;
let A;const COL={yellow:[1,.84,.2],green:[.45,.85,.5],blue:[.45,.7,1],pink:[1,.55,.75]};
const list=async()=>await A.store.misc.get('pdfs')||[];
const marksOf=async id=>(await A.store.misc.get('pdfmarks')||{})[id]||[];
const saveMarks=async(id,m)=>{const all=await A.store.misc.get('pdfmarks')||{};if(m.length)all[id]=m;else delete all[id];await A.store.misc.put('pdfmarks',all)};
export const addFiles=async fs=>{let last;for(const f of fs){const id=A.nid();try{await A.store.files.put('pdf-'+id,f);await A.store.misc.put('pdfs',[...await list(),{id,name:f.name.replace(/\.pdf$/i,''),size:f.size,t:Date.now()}]);last=id}catch(e){A.toast(e?.name==='QuotaExceededError'?'No space left for this PDF':'Could not save that PDF')}}if(last)open(last)};
const pick=()=>{const i=document.createElement('input');i.type='file';i.accept='application/pdf,.pdf';i.multiple=true;i.onchange=()=>addFiles([...i.files]);i.click()};
let rg=null;
export const library=async()=>{const l=await list();rg=A.keepSel()||rg;A.view('PDFs',el=>{
  el.innerHTML=`<div class="acts"><button class="pill pri" data-add>Add a PDF</button></div>${l.sort((a,b)=>b.t-a.t).map(p=>`<div class="tr"><span><b>${A.esc(p.name)}</b><small>${(p.size/1e6).toFixed(1)} MB</small></span><button class="pill pri" data-o="${p.id}">Open</button><button class="pill" data-l="${p.id}">Link in note</button><button class="pill" data-d="${p.id}">Delete</button></div>`).join('')||'<p>No PDFs yet. You can also drop one onto the page.</p>'}`;
  el.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset,p=l.find(x=>x.id===(D.o||D.l||D.d));if('add' in D)pick();else if(D.o)open(p.id);else if(D.l){A.$('mp').close();link(p,1)}
    else if(D.d&&await A.ask({title:`Delete “${p.name}”?`,text:'The file and its highlights are removed from this browser. Links to it stop working.',ok:'Delete',danger:true})){await A.store.files.del('pdf-'+p.id);await saveMarks(p.id,[]);await A.store.misc.put('pdfs',(await list()).filter(x=>x.id!==p.id));library()}};
})};
const link=(p,n,quote='')=>{A.restoreSel(rg);A.manual(()=>A.ex('insertHTML',(quote?`<blockquote>${A.esc(quote)}</blockquote><p>`:'')+`<a href="#pdf:${p.id}:${n}">${A.esc(p.name)}, page ${n}</a>${quote?'</p>':'&nbsp;'}`));A.schedule();A.refreshSoon()};
export const openLink=s=>{const [id,n]=s.split(':');open(id,+n||1)};
export const open=async(id,start=1)=>{
  rg=A.keepSel()||rg;const p=(await list()).find(x=>x.id===id),blob=p&&await A.store.files.get('pdf-'+id);if(!blob)return A.toast('That PDF isn’t in this browser');
  const base=import.meta.env.BASE_URL.replace(/\/?$/,'/')+'vendor/pdfjs/';let doc,task,obs,marks=await marksOf(id),scale=1.3,cur=start,sel=null;
  const bytes=new Uint8Array(await blob.arrayBuffer());
  const done=()=>{obs?.disconnect();task?.destroy()};
  A.view(p.name,async el=>{
    el.innerHTML=`<div class="acts pdfb"><button class="pill" data-a="lib">All PDFs</button><button class="pill" data-a="out">−</button><button class="pill" data-a="in">+</button><label>Page <input type="number" min="1" value="${start}"> of <span></span></label><span class="hls" hidden>${Object.keys(COL).map(c=>`<button class="hl" data-c="${c}" title="Highlight ${c}" style="background:rgb(${COL[c].map(x=>x*255)})"></button>`).join('')}<button class="pill" data-a="quote">Quote in note</button></span><button class="pill" data-a="marks">Highlights</button><button class="pill" data-a="link">Link this page</button><button class="pill" data-a="save">Save a copy</button></div><div class="pdf" tabindex="0"><p>Opening…</p></div>`;
    const box=el.querySelector('.pdf'),num=el.querySelector('input'),hls=el.querySelector('.hls');
    try{task=P.getDocument({data:bytes.slice(),isEvalSupported:false,cMapUrl:base+'cmaps/',cMapPacked:true,standardFontDataUrl:base+'standard_fonts/',wasmUrl:base+'wasm/'});task.onPassword=async(cb,why)=>{const v=await A.ask({title:why===2?'That password didn’t work':'This PDF has a password',input:true,type:'password',ok:'Open'});if(v===null){task.destroy();A.$('mp').close()}else cb(v)};doc=await task.promise}
    catch(e){box.innerHTML='<p>This PDF could not be opened.</p>';return}
    el.querySelector('label span').textContent=doc.numPages;num.max=doc.numPages;
    const paint=d=>{d.querySelectorAll('.mk1').forEach(x=>x.remove());marks.filter(m=>m.p===+d.dataset.p).forEach(m=>m.r.forEach(r=>{const x=document.createElement('i');x.className='mk1';x.dataset.m=m.id;x.title=m.n||'';x.style.cssText=`left:${r[0]*100}%;top:${r[1]*100}%;width:${r[2]*100}%;height:${r[3]*100}%;background:rgb(${COL[m.c].map(v=>v*255)})`;d.append(x)}))};
    const render=async d=>{if(d.dataset.s===String(scale))return;d.dataset.s=scale;const page=await doc.getPage(+d.dataset.p),v=page.getViewport({scale}),c=document.createElement('canvas'),k=Math.min(2,devicePixelRatio||1);c.width=v.width*k;c.height=v.height*k;const t=document.createElement('div');t.className='textLayer';d.replaceChildren(c,t);d.style.width=v.width+'px';d.style.height=v.height+'px';d.style.setProperty('--scale-factor',scale);d.style.setProperty('--total-scale-factor',scale);paint(d);
      try{await page.render({canvas:c,viewport:v,transform:k===1?null:[k,0,0,k,0,0]}).promise;await new P.TextLayer({textContentSource:page.streamTextContent(),container:t,viewport:v}).render()}catch(e){if(e?.name!=='RenderingCancelledException')console.warn(e)}};
    const layout=async()=>{obs?.disconnect();const v=(await doc.getPage(1)).getViewport({scale});box.innerHTML='';obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)render(e.target)}),{root:box,rootMargin:'600px'});for(let i=1;i<=doc.numPages;i++){const d=document.createElement('div');d.className='pg';d.dataset.p=i;d.style.cssText=`width:${v.width}px;height:${v.height}px`;box.append(d);obs.observe(d)}go(cur)};
    const go=n=>{cur=Math.max(1,Math.min(doc.numPages,n));box.children[cur-1]?.scrollIntoView({block:'start'});num.value=cur};
    await layout();
    box.onscroll=()=>{const t=box.getBoundingClientRect().top+80;for(const d of box.children)if(d.getBoundingClientRect().bottom>t){cur=+d.dataset.p;if(document.activeElement!==num)num.value=cur;break}};
    num.onchange=()=>go(+num.value);
    const look=()=>{const s=getSelection();if(!s.rangeCount||s.isCollapsed||!box.contains(s.anchorNode)){hls.hidden=true;return}const r=s.getRangeAt(0),d=(r.startContainer.nodeType===1?r.startContainer:r.startContainer.parentElement).closest('.pg');if(!d)return;const b=d.getBoundingClientRect(),R=[...r.getClientRects()].filter(x=>x.width>1&&x.height>1&&x.top<b.bottom&&x.bottom>b.top).map(x=>[(x.left-b.left)/b.width,(x.top-b.top)/b.height,x.width/b.width,x.height/b.height].map(v=>+v.toFixed(5)));sel={p:+d.dataset.p,r:R.filter((x,i)=>!R.some((y,j)=>j<i&&Math.abs(x[0]-y[0])<.002&&Math.abs(x[1]-y[1])<.004)),t:s.toString().replace(/\s+/g,' ').trim(),d};hls.hidden=!sel.r.length};
    box.onpointerup=()=>setTimeout(look,10);box.onkeyup=look;
    const keep=()=>saveMarks(id,marks).catch(()=>A.toast('Could not save the highlight'));
    box.onclick=async e=>{const m=marks.find(x=>x.id===e.target.dataset?.m);if(!m)return;const v=await A.ask({title:'Note on this highlight',text:'Clear the text and save to keep only the colour. Type “delete” to remove the highlight.',input:true,value:m.n||'',ok:'Save'});if(v===null)return;if(v.trim().toLowerCase()==='delete')marks=marks.filter(x=>x!==m);else m.n=v.trim();await keep();box.querySelectorAll('.pg').forEach(paint)};
    el.querySelector('.pdfb').onmousedown=e=>{if(e.target.closest('.hls'))e.preventDefault()};
    el.querySelector('.pdfb').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
      if(b.dataset.c){marks.push({id:A.nid(),p:sel.p,r:sel.r,c:b.dataset.c,t:sel.t,n:''});await keep();paint(sel.d);getSelection().removeAllRanges();hls.hidden=true}
      else if(a==='lib'){done();library()}else if(a==='in'||a==='out'){scale=Math.max(.5,Math.min(4,scale*(a==='in'?1.2:1/1.2)));layout()}
      else if(a==='quote'){const s=sel;A.$('mp').close();link(p,s.p,s.t)}else if(a==='link'){A.$('mp').close();link(p,cur)}
      else if(a==='marks'){if(!marks.length)return A.toast('Select some text to highlight it');A.$('mp').close();A.restoreSel(rg);const h=`<h2>${A.esc(p.name)}</h2><ul>${[...marks].sort((x,y)=>x.p-y.p||x.r[0][1]-y.r[0][1]).map(m=>`<li>${A.esc(m.t)}${m.n?` <i>${A.esc(m.n)}</i>`:''} <a href="#pdf:${id}:${m.p}">page ${m.p}</a></li>`).join('')}</ul><p><br></p>`;A.manual(()=>A.ex('insertHTML',h));A.schedule();A.refreshSoon();A.toast('Highlights added to this note')}
      else if(a==='save'){try{const {PDFDocument,rgb}=await import('pdf-lib'),D=await PDFDocument.load(bytes);for(const m of marks){const pg=D.getPage(m.p-1),vp=(await doc.getPage(m.p)).getViewport({scale:1});for(const r of m.r){const [x1,y1]=vp.convertToPdfPoint(r[0]*vp.width,r[1]*vp.height),[x2,y2]=vp.convertToPdfPoint((r[0]+r[2])*vp.width,(r[1]+r[3])*vp.height);pg.drawRectangle({x:Math.min(x1,x2),y:Math.min(y1,y2),width:Math.abs(x2-x1),height:Math.abs(y2-y1),color:rgb(...COL[m.c]),opacity:.4})}}A.saveBlob(p.name+' (highlighted).pdf',new Blob([await D.save()],{type:'application/pdf'}))}catch(x){console.error(x);A.toast('This PDF can’t be saved with highlights')}}};
  },{wide:true,onclose:done});
};
export const init=a=>A=a;
