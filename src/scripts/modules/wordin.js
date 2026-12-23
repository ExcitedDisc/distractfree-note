// Word import with mammoth. Its HTML is rebuilt from a short list of allowed tags, never inserted as it is.
import mammoth from 'mammoth/mammoth.browser.min.js';
let A;
const INL={STRONG:'b',B:'b',EM:'i',I:'i',S:'strike',DEL:'strike',CODE:'code',MARK:'mark',U:'u'};
const inline=(from,to)=>from.childNodes.forEach(n=>{
  if(n.nodeType===3)return to.append(n.data);if(n.nodeType!==1)return;const t=n.tagName;
  if(t==='BR')to.append(document.createElement('br'));
  else if(t==='IMG'){if(n.dataset.id){const i=document.createElement('img');i.dataset.img=n.dataset.id;i.alt=(n.alt||'').replace(/[[\]|]/g,' ').slice(0,120);to.append(i)}}
  else if(t==='A'&&n.hasAttribute('href')&&/^(https?:|mailto:)/i.test(n.getAttribute('href'))){const a=document.createElement('a');a.href=n.getAttribute('href');inline(n,a);if(a.textContent)to.append(a)}
  else if(INL[t]){const e=document.createElement(INL[t]);inline(n,e);if(e.textContent||e.querySelector('img'))to.append(e)}
  else if(!/^(UL|OL|TABLE|SCRIPT|STYLE)$/.test(t))inline(n,to);
});
const list=n=>{const l=document.createElement(n.tagName);[...n.children].forEach(li=>{const x=document.createElement('li');inline(li,x);if(!x.childNodes.length)x.append(document.createElement('br'));l.append(x);[...li.children].filter(c=>/^[OU]L$/.test(c.tagName)).forEach(c=>x.append(list(c)))});return l};
const blocks=(from,out)=>[...from.childNodes].forEach(n=>{
  if(n.nodeType===3){if(n.data.trim()){const p=document.createElement('p');p.append(n.data);out.push(p)}return}if(n.nodeType!==1)return;const t=n.tagName;
  if(/^[OU]L$/.test(t))out.push(list(n));
  else if(t==='TABLE'){const w=Math.max(...[...n.rows].map(r=>[...r.cells].reduce((s,c)=>s+c.colSpan,0))),d=document.createElement('table'),h=d.createTHead(),b=d.createTBody();[...n.rows].forEach((r,i)=>{const x=(i?b:h).insertRow();[...r.cells].forEach(c=>{const y=document.createElement(i?'td':'th');[...(c.children.length?c.children:[c])].forEach((p,j)=>{if(j)y.append(document.createElement('br'));inline(p,y)});if(!y.childNodes.length)y.append(document.createElement('br'));x.append(y);for(let k=1;k<Math.min(c.colSpan,50);k++){const z=document.createElement(i?'td':'th');z.append(document.createElement('br'));x.append(z)}});while(x.cells.length<w){const z=document.createElement(i?'td':'th');z.append(document.createElement('br'));x.append(z)}});out.push(d)}
  else if(/^(DIV|SECTION|ARTICLE)$/.test(t))blocks(n,out);
  else{const e=document.createElement(/^H[1-6]$/.test(t)?'h'+Math.min(3,+t[1]):t==='BLOCKQUOTE'?'blockquote':t==='PRE'?'pre':'p');inline(n,e);if(e.childNodes.length)out.push(e)}
});
export const open=async f=>{
  const im=A.on('images')?await A.need('images'):null;let lost=0;
  const {value}=await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()},{convertImage:mammoth.images.imgElement(async i=>{try{if(!im)throw 0;return {src:'','data-id':await im.importFile(new Blob([await i.readAsArrayBuffer()],{type:i.contentType}))}}catch{lost++;return {src:''}}})});
  const d=new DOMParser().parseFromString(value,'text/html'),out=[];blocks(d.body,out);
  if(lost)setTimeout(()=>A.toast(im?`${lost} picture${lost>1?'s':''} could not be read`:'Pictures were left out because Images is off'),2500);
  return [[f.name.replace(/\.docx$/i,''),out.map(e=>e.outerHTML).join('')||'<p><br></p>']];
};
export const pick=()=>{const i=document.createElement('input');i.type='file';i.accept='.docx';i.multiple=true;i.onchange=()=>i.files.length&&A.importFiles([...i.files]);i.click()};
export const init=a=>A=a;
