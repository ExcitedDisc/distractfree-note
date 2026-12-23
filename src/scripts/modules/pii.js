// Looks for personal details before text leaves the browser. It can miss things, and says so.
const luhn=s=>{let n=0;[...s].reverse().forEach((c,i)=>{let d=+c;if(i%2){d*=2;if(d>9)d-=9}n+=d});return n%10===0};
const iban=s=>{const t=s.slice(4)+s.slice(0,4);let r=0;for(const c of t)for(const d of parseInt(c,36).toString())r=(r*10+ +d)%97;return r===1};
const KINDS=[
  ['Secret key',/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)|\b(?:sk-[\w-]{20,}|gh[pousr]_\w{30,}|github_pat_\w{30,}|AKIA[0-9A-Z]{16}|xox[abprs]-[\w-]{10,}|AIza[\w-]{35})/g],
  ['Password',/\b(?:password|passcode|passwd|pin)\s*(?:is|:|=)\s*\S{4,}/gi],
  ['Email address',/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g],
  ['Bank account (IBAN)',/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){2,7}(?: ?[A-Z0-9]{1,3})?\b/g,s=>iban(s.replace(/ /g,''))],
  ['Card number',/\b\d(?:[ -]?\d){12,18}\b/g,s=>luhn(s.replace(/\D/g,''))],
  ['National Insurance number',/\b[A-CEGHJ-PR-TW-Z][A-CEGHJ-NPR-TW-Z] ?\d{2} ?\d{2} ?\d{2} ?[A-D]\b/g],
  ['Social Security number',/\b(?!000|666|9)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g],
  ['Phone number',/(?<![\w.+])(?:\+\d{1,3}[ .-]?(?:\(0?\)[ .-]?)?|\(?0)\d(?:[ .()-]{0,2}\d){7,12}(?![\w.]?\d)/g],
  ['Date of birth',/\b(?:d\.?o\.?b\.?|date of birth|born(?: on)?)\s*:?\s*\d{1,4}[/. -](?:\d{1,2}|[a-z]{3,9})[/. -]\d{2,4}/gi],
  ['UK postcode',/\b[A-Z]{1,2}\d[A-Z\d]? \d[ABD-HJLNP-UW-Z]{2}\b/g]
];
export const scan=t=>{const out=[];for(const [k,re,ok] of KINDS)for(const m of t.matchAll(re)){const a=m.index,b=a+m[0].length;if((!ok||ok(m[0]))&&!out.some(x=>a<x.b&&b>x.a))out.push({k,a,b,t:m[0]})}return out.sort((x,y)=>x.a-y.a)};
export const hide=(t,l)=>{let o='',i=0;for(const x of l){o+=t.slice(i,x.a)+`[${x.k.toLowerCase()} removed]`;i=x.b}return o+t.slice(i)};
// Rough: services count tokens differently, so this is only a guide.
export const tokens=t=>{const wide=(t.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g)||[]).length;return Math.ceil(wide+(t.length-wide)/3.6)};
export const about=t=>{const n=tokens(t);return 'about '+(n<100?n:+n.toPrecision(2)).toLocaleString()+' tokens'};

// Resolves to the text to send, or null.
export const review=(A,text,to)=>new Promise(res=>{
  const l=scan(text);if(!l.length)return res(text);
  const d=document.createElement('dialog'),G=new Map();d.id='pii';l.forEach(x=>G.set(x.k,[...(G.get(x.k)||[]),x.t]));
  d.innerHTML=`<b>Personal details found</b><p>This text is about to go to ${A.esc(to)}. It seems to contain:</p><ul>${[...G].map(([k,v])=>`<li>${k}${v.length>1?` (${v.length})`:''} <small>${A.esc([...new Set(v)].slice(0,3).map(s=>s.length>28?s.slice(0,26)+'…':s).join(', '))}</small></li>`).join('')}</ul><p>This check can miss things such as names and addresses.</p><div class="acts"><button class="pill pri" data-v="hide">Remove and send</button><button class="pill" data-v="all">Send as it is</button><button class="pill" data-v="">Cancel</button></div>`;
  document.body.append(d);let v=null;d.onclick=e=>{const b=e.target.closest('[data-v]');if(b){v=b.dataset.v==='hide'?hide(text,l):b.dataset.v?text:null;d.close();d.remove();res(v)}};d.oncancel=()=>{d.remove();res(null)};d.showModal();
});
