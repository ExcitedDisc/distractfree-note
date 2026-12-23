// Graphs drawn from a "plot" code block: functions, data points, lines of best fit and sliders.
import { compile } from '../expr.js';
let A;const COL=['#3b7ddd','#d9534f','#2e9e5b','#b8860b','#8a5cd6','#0f9aa8'];
const num=s=>{const v=compile(s)({});if(!isFinite(v))throw new Error(`“${s}” isn’t a number`);return v};
const fit=(P,kind)=>{
  let X=P.map(p=>p[0]),Y=P.map(p=>p[1]),n=P.length;
  if(kind==='exponential'){if(Y.some(y=>y<=0))throw new Error('An exponential fit needs positive y values');Y=Y.map(Math.log)}
  const deg=kind==='quadratic'?2:1;if(n<deg+1)throw new Error('Add more points for that fit');
  const M=[...Array(deg+1)].map((_,i)=>[...[...Array(deg+1)].map((_,j)=>X.reduce((s,x)=>s+x**(i+j),0)),X.reduce((s,x,k)=>s+x**i*Y[k],0)]);
  for(let i=0;i<=deg;i++){let m=i;for(let r=i+1;r<=deg;r++)if(Math.abs(M[r][i])>Math.abs(M[m][i]))m=r;[M[i],M[m]]=[M[m],M[i]];if(Math.abs(M[i][i])<1e-12)throw new Error('Those points don’t have one best fit');for(let r=0;r<=deg;r++)if(r!==i){const k=M[r][i]/M[i][i];for(let c=i;c<=deg+1;c++)M[r][c]-=k*M[i][c]}}
  const c=M.map((r,i)=>r[deg+1]/r[i]),g=v=>+v.toPrecision(4),f=kind==='exponential'?x=>Math.exp(c[0]+c[1]*x):x=>c.reduce((s,a,i)=>s+a*x**i,0);
  const y=P.map(p=>p[1]),my=y.reduce((a,b)=>a+b,0)/n,st=y.reduce((s,v)=>s+(v-my)**2,0),r2=st?1-P.reduce((s,p)=>s+(p[1]-f(p[0]))**2,0)/st:1,sg=v=>v<0?` − ${g(-v)}`:` + ${g(v)}`;
  return {f,t:`${kind==='exponential'?`y = ${g(Math.exp(c[0]))}e^(${g(c[1])}x)`:deg===2?`y = ${g(c[2])}x²${sg(c[1])}x${sg(c[0])}`:`y = ${g(c[1])}x${sg(c[0])}`}, R² = ${r2.toFixed(3)}`};
};
const parse=t=>{
  const o={f:[],P:[],s:[],x:null,y:null,xl:'',yl:'',title:''};
  t.split('\n').forEach((l,i)=>{l=l.trim();if(!l||l.startsWith('#'))return;let m;
    try{
      if(m=l.match(/^(x|y)\s*:\s*(.+?)\s*(?:\.\.|to)\s*(.+)$/i)){const r=[num(m[2]),num(m[3])];if(r[0]>=r[1])throw new Error('The range should go from low to high');o[m[1].toLowerCase()]=r}
      else if(m=l.match(/^(title|xlabel|ylabel)\s*:\s*(.*)$/i))o[{title:'title',xlabel:'xl',ylabel:'yl'}[m[1].toLowerCase()]]=m[2];
      else if(m=l.match(/^points?\s*:\s*(.+)$/i))o.P.push({p:m[1].split(';').map(p=>p.trim()).filter(Boolean).map(p=>{const v=p.replace(/[()]/g,'').split(/[,\s]+/).filter(Boolean).map(Number);if(v.length!==2||v.some(isNaN))throw new Error('Write points as 1,2; 2,4');return v})});
      else if(m=l.match(/^fit\s*:\s*(linear|quadratic|exponential)$/i)){if(!o.P.length)throw new Error('Add points before a fit');o.P.at(-1).fit=m[1].toLowerCase()}
      else if(m=l.match(/^slider\s*:\s*([a-z])\s*=\s*(.+?)\s*(?:\.\.|to)\s*(.+)$/i)){const a=num(m[2]),b=num(m[3]);o.s.push({k:m[1],a,b,v:(a+b)/2})}
      else{const e=l.replace(/^(y|[fgh]\(x\))\s*=\s*/i,'');o.f.push({t:l,f:compile(e)})}
    }catch(e){throw new Error(`Line ${i+1}: ${e.message}`)}});
  return o;
};
const step=r=>{const p=10**Math.floor(Math.log10(r)),n=r/p;return (n<1.5?.2:n<3.5?.5:n<7.5?1:2)*p};
export const preview=(text,root)=>{
  root.innerHTML=`<style>:host{display:block}svg{display:block;width:100%;height:auto;touch-action:pan-y;cursor:crosshair;border-radius:14px;background:var(--qBg)}text{fill:var(--muted);font:12px var(--ui)}p{margin:6px 0;color:var(--bad);font:14px var(--ui)}div{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:6px;font:13px var(--ui);color:var(--muted)}button{border:0;border-radius:99px;padding:3px 12px;background:var(--bar);color:var(--btn);font:700 12px var(--ui)}label{display:flex;gap:6px;align-items:center}</style>`;
  let o;try{o=parse(text)}catch(e){root.append(Object.assign(document.createElement('p'),{textContent:e.message}));return}
  if(!o.f.length&&!o.P.length){root.append(Object.assign(document.createElement('p'),{textContent:'Write a function such as y = x^2, or points: 1,2; 2,4',style:'color:var(--muted)'}));return}
  const W=640,H=380,L=52,R=14,T0=o.title?34:14,Bm=o.xl?44:30,fits=[];
  try{o.P.forEach(s=>{if(s.fit){const f=fit(s.p,s.fit);fits.push(f);s.r=f}})}catch(e){root.append(Object.assign(document.createElement('p'),{textContent:e.message}));return}
  const xs=o.P.flatMap(s=>s.p.map(p=>p[0])),pad=(a,b)=>{const d=(b-a||Math.abs(a)||1)*.08;return [a-d,b+d]},vars=()=>Object.fromEntries(o.s.map(s=>[s.k,s.v]));
  const home=()=>{const x=o.x||(xs.length?pad(Math.min(...xs),Math.max(...xs)):[-10,10]);let y=o.y;if(!y){const v=o.P.flatMap(s=>s.p.map(p=>p[1])),q=vars(),s=[];for(const f of o.f)for(let i=0;i<=200;i++){const u=f.f({...q,x:x[0]+(x[1]-x[0])*i/200});if(isFinite(u))s.push(u)}s.sort((a,b)=>a-b);if(s.length){const c=s.length>40?.03:0;v.push(s[Math.floor(s.length*c)],s[Math.ceil(s.length*(1-c))-1])}y=v.length?pad(Math.min(...v),Math.max(...v)):[-10,10]}return {x:[...x],y:[...y]}};
  let V=home();const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','Graph of '+[...o.f.map(f=>f.t),...o.P.map(p=>p.p.length+' points')].join(', '));
  const X=x=>L+(x-V.x[0])/(V.x[1]-V.x[0])*(W-L-R),Y=y=>H-Bm-(y-V.y[0])/(V.y[1]-V.y[0])*(H-Bm-T0),id='c'+Math.random().toString(36).slice(2),n=v=>+v.toPrecision(6);
  const path=f=>{let d='',up=true,py;for(let i=0;i<=600;i++){const x=V.x[0]+(V.x[1]-V.x[0])*i/600,y=f(x),q=Y(y);if(!isFinite(y)||Math.abs(q)>1e5||(!up&&Math.abs(q-py)>H*1.5)){up=true;if(!isFinite(y)||Math.abs(q)>1e5)continue}d+=(up?'M':'L')+X(x).toFixed(1)+' '+q.toFixed(1);up=false;py=q}return d};
  const draw=()=>{
    let g='';const sx=step(V.x[1]-V.x[0]),sy=step(V.y[1]-V.y[0]),q=vars(),line=(a,b,c,d,s)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="var(--${s})"/>`;
    for(let x=Math.ceil(V.x[0]/sx)*sx;x<=V.x[1]+1e-9;x+=sx){g+=line(X(x),T0,X(x),H-Bm,Math.abs(x)<sx/1e6?'muted':'sep')+`<text x="${X(x)}" y="${H-Bm+16}" text-anchor="middle">${n(Math.abs(x)<sx/1e6?0:x)}</text>`}
    for(let y=Math.ceil(V.y[0]/sy)*sy;y<=V.y[1]+1e-9;y+=sy){g+=line(L,Y(y),W-R,Y(y),Math.abs(y)<sy/1e6?'muted':'sep')+`<text x="${L-6}" y="${Y(y)+4}" text-anchor="end">${n(Math.abs(y)<sy/1e6?0:y)}</text>`}
    g+=`<clipPath id="${id}"><rect x="${L}" y="${T0}" width="${W-L-R}" height="${H-Bm-T0}"/></clipPath><g clip-path="url(#${id})">`+o.f.map((f,i)=>`<path d="${path(x=>f.f({...q,x}))}" fill="none" stroke="${COL[i%6]}" stroke-width="2.2"/>`).join('')+o.P.map((s,i)=>{const c=COL[(o.f.length+i)%6];return (s.r?`<path d="${path(s.r.f)}" fill="none" stroke="${c}" stroke-width="1.8" stroke-dasharray="6 4"/>`:'')+s.p.map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4" fill="${c}"/>`).join('')}).join('')+'</g><g class="tr"></g>';
    if(o.title)g+=`<text x="${W/2}" y="20" text-anchor="middle" style="font-weight:700;font-size:14px;fill:var(--ink)">${A.esc(o.title)}</text>`;if(o.xl)g+=`<text x="${(L+W-R)/2}" y="${H-6}" text-anchor="middle">${A.esc(o.xl)}</text>`;if(o.yl)g+=`<text transform="translate(12 ${(T0+H-Bm)/2}) rotate(-90)" text-anchor="middle">${A.esc(o.yl)}</text>`;svg.innerHTML=g};
  draw();const bar=document.createElement('div');bar.innerHTML=o.f.map((f,i)=>`<span style="color:${COL[i%6]}">${A.esc(f.t)}</span>`).join('')+fits.map(f=>`<span>${f.t}</span>`).join('')+o.s.map((s,i)=>`<label>${s.k} = <b>${n(s.v)}</b><input type="range" data-i="${i}" min="${s.a}" max="${s.b}" step="${(s.b-s.a)/200}" value="${s.v}"></label>`).join('')+'<button data-z=".7">Zoom in</button><button data-z="1.4">Zoom out</button><button data-z="0">Reset</button>';root.append(svg,bar);
  const at=e=>{const r=svg.getBoundingClientRect();return [V.x[0]+((e.clientX-r.left)*W/r.width-L)/(W-L-R)*(V.x[1]-V.x[0]),V.y[0]+(H-Bm-(e.clientY-r.top)*H/r.height)/(H-Bm-T0)*(V.y[1]-V.y[0])]};
  const zoom=(k,c)=>{V.x=V.x.map(v=>c[0]+(v-c[0])*k);V.y=V.y.map(v=>c[1]+(v-c[1])*k);draw()};
  bar.oninput=e=>{const s=o.s[e.target.dataset.i];s.v=+e.target.value;e.target.parentNode.querySelector('b').textContent=n(s.v);draw()};
  bar.onclick=e=>{const z=e.target.dataset?.z;if(z===undefined)return;if(+z)zoom(+z,[(V.x[0]+V.x[1])/2,(V.y[0]+V.y[1])/2]);else{V=home();draw()}};
  svg.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom(e.deltaY>0?1.15:.87,at(e))},{passive:false});
  let drag=null;svg.onpointerdown=e=>{if(e.pointerType==='mouse'){drag=[e.clientX,e.clientY,{x:[...V.x],y:[...V.y]}];svg.setPointerCapture(e.pointerId)}};svg.onpointerup=svg.onpointercancel=()=>drag=null;
  svg.onpointermove=e=>{if(drag){const r=svg.getBoundingClientRect(),dx=(e.clientX-drag[0])*W/r.width/(W-L-R)*(drag[2].x[1]-drag[2].x[0]),dy=(e.clientY-drag[1])*H/r.height/(H-Bm-T0)*(drag[2].y[1]-drag[2].y[0]);V={x:drag[2].x.map(v=>v-dx),y:drag[2].y.map(v=>v+dy)};draw();return}
    const [x,my]=at(e),q=vars();if(x<V.x[0]||x>V.x[1])return;const c=[...o.f.map(f=>f.f({...q,x})),...fits.map(f=>f.f(x))].filter(isFinite).sort((a,b)=>Math.abs(a-my)-Math.abs(b-my))[0];if(c===undefined)return;const l=X(x)>W-170;svg.querySelector('.tr').innerHTML=`<circle cx="${X(x)}" cy="${Y(c)}" r="4" fill="var(--ink)"/><text x="${X(x)+(l?-8:8)}" y="${Math.max(T0+12,Math.min(H-Bm-4,Y(c)-8))}" text-anchor="${l?'end':'start'}" style="fill:var(--ink);font-weight:700">(${n(+x.toPrecision(4))}, ${n(+c.toPrecision(4))})</text>`};
  svg.onpointerleave=()=>{const t=svg.querySelector('.tr');if(t)t.innerHTML=''};
};
const block=t=>{A.manual(()=>{const p=document.createElement('pre');p.dataset.lang='plot';p.textContent=t;A.insBlock(p);A.caretTo(p)});A.schedule();A.refreshSoon()};
export const graph=()=>block('y = x^2 - 4\ny = 2x + 1\nx: -5..5');
export const fromTable=()=>{
  const t=A.curTable();if(!t)return A.toast('Put the cursor in a table with numbers first');
  const R=[...t.rows].map(r=>[...r.cells].map(A.cellText)),v=s=>parseFloat(s.replace(/,/g,'')),B=R.filter(r=>r.length>1&&!isNaN(v(r[0]))),H=R[0].some(c=>isNaN(v(c)))?R[0]:[];if(B.length<2)return A.toast('The first two columns need numbers');
  const w=B[0].length;block([...(H[0]?[`xlabel: ${H[0]}`]:[]),...(H[1]&&w===2?[`ylabel: ${H[1]}`]:[]),...[...Array(w-1)].flatMap((_,i)=>{const p=B.filter(r=>r[i+1]&&!isNaN(v(r[i+1]))).map(r=>`${v(r[0])},${v(r[i+1])}`);return p.length>1?['points: '+p.join('; '),'fit: linear']:[]})].join('\n'));
};
export const init=a=>A=a;
