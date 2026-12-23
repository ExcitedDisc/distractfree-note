// Scientific calculator with units, matrices and algebra.
import { create, all } from 'mathjs';
let A;const M=create(all,{}),lim=()=>{throw new Error('That function is turned off here')},ev=M.evaluate.bind(M),simplify=M.simplify.bind(M),derivative=M.derivative.bind(M),parse=M.parse.bind(M);
M.import({import:lim,createUnit:lim,reviver:lim},{override:true});
let scope={},log=[];
const tidy=s=>s.replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/π/g,'pi').replace(/√\s*\(/g,'sqrt(').replace(/√\s*([\d.]+)/g,'sqrt($1)').replace(/²/g,'^2').replace(/³/g,'^3').replace(/\blog\((?![^()]*,)/g,'log10(').replace(/\bln\(/g,'log(');
const fmt=v=>typeof v==='function'?'function saved':M.format(v,{precision:12});
const FR=v=>{const f=M.fraction(v);return Math.abs(Number(f.n)/Number(f.d)-v)<1e-10&&f.d<1000n?`${f.s<0n?'-':''}${f.n}${f.d===1n?'':'/'+f.d}`:M.format(v,{precision:10})};
// Coefficients of the unknowns, found by sampling and then checked, so anything that isn't linear is refused.
export const solve=src=>{
  const eqs=src.split(/[;\n]|,(?![^(\[]*[)\]])/).map(s=>s.trim()).filter(Boolean),E=eqs.map(s=>{const p=s.split('=');if(p.length!==2)throw new Error('Write each equation with one = sign');return parse(`(${tidy(p[0])})-(${tidy(p[1])})`)});
  const V=[...new Set(E.flatMap(e=>e.filter((n,p,par)=>n.isSymbolNode&&!(par?.isFunctionNode&&p==='fn')&&!['pi','e','i'].includes(n.name)).map(n=>n.name)))].sort(),f=E.map(e=>{const c=e.compile();return o=>{const v=c.evaluate({...o});if(typeof v!=='number'||!isFinite(v))throw new Error('Only real polynomial equations can be solved');return v}});
  if(!V.length)throw new Error('There is no unknown to solve for');if(E.length!==V.length)throw new Error(`${V.length} unknowns need ${V.length} equations; there ${E.length===1?'is':'are'} ${E.length}`);
  const zero=Object.fromEntries(V.map(v=>[v,0])),near=(a,b)=>Math.abs(a-b)<1e-7*Math.max(1,Math.abs(a),Math.abs(b));
  if(V.length===1){const x=V[0],g=v=>f[0]({[x]:v}),c=g(0),a=(g(1)+g(-1))/2-c,b=(g(1)-g(-1))/2;for(const t of [2,-3,.5])if(!near(g(t),a*t*t+b*t+c))throw new Error('Only linear and quadratic equations can be solved');
    if(Math.abs(a)<1e-12){if(Math.abs(b)<1e-12)return Math.abs(c)<1e-12?`Any value of ${x} works`:'There is no solution';return `${x} = ${FR(-c/b)}`}
    const d=b*b-4*a*c;if(Math.abs(d)<1e-10)return `${x} = ${FR(-b/(2*a))} (repeated)`;if(d>0){const r=[(-b-Math.sqrt(d))/(2*a),(-b+Math.sqrt(d))/(2*a)].sort((p,q)=>p-q);return `${x} = ${FR(r[0])} or ${x} = ${FR(r[1])}`}
    return `No real solutions. ${x} = ${FR(-b/(2*a))} ± ${FR(Math.sqrt(-d)/Math.abs(2*a))}i`}
  const k=f.map(g=>g(zero)),m=f.map((g,i)=>V.map(v=>g({...zero,[v]:1})-k[i]));for(const t of [2,-1.5]){const o=Object.fromEntries(V.map((v,i)=>[v,t*(i+1)]));f.forEach((g,i)=>{if(!near(g(o),k[i]+V.reduce((s,v,j)=>s+m[i][j]*o[v],0)))throw new Error('Simultaneous equations need to be linear')})}
  if(Math.abs(M.det(m))<1e-12)throw new Error('These equations don’t have one solution');const r=M.lusolve(m,k.map(v=>-v));return V.map((v,i)=>`${v} = ${FR(r[i][0])}`).join(', ');
};
export const calc=src=>{
  const s=src.trim();let m;if(m=s.match(/^solve\s*[:(]?\s*(.+?)\)?$/i)&&s.match(/^solve\s*(?:\((.+)\)|:?\s*(.+))$/i))return solve(m[1]??m[2]);
  if(m=s.match(/^simplify\s*(?:\((.+)\)|:?\s*(.+))$/i))return simplify(tidy(m[1]??m[2])).toString();
  if(m=s.match(/^(?:differentiate|diff|d\/dx)\s*(?:\((.+)\)|:?\s*(.+))$/i))return derivative(tidy(m[1]??m[2]),'x').toString();
  if(m=s.match(/^expand\s*(?:\((.+)\)|:?\s*(.+))$/i))return M.rationalize(tidy(m[1]??m[2])).toString();
  const v=ev(tidy(s),scope);scope.ans=v?.entries&&M.typeOf(v)==='ResultSet'?v.entries.at(-1):v;return fmt(scope.ans);
};
const KEYS=['7','8','9','÷','(',')','sin(','4','5','6','×','^','√(','cos(','1','2','3','−','π','e','tan(','0','.','E','+','ans','log(','ln('];
const LAB={'log(':'log','ln(':'ln','sin(':'sin','cos(':'cos','tan(':'tan','√(':'√'};
const U={Length:['mm','cm','m','km','inch','ft','yd','mi'],Mass:['mg','g','kg','tonne','oz','lb','stone'],Time:['ms','s','minute','hour','day','week'],Temperature:['degC','degF','K'],Area:['cm^2','m^2','km^2','hectare','acre'],Volume:['ml','l','m^3','cup','pint','gallon'],Speed:['m/s','km/h','mi/h'],Energy:['J','kJ','cal','kcal','Wh','kWh','eV'],Pressure:['Pa','kPa','bar','atm','psi'],Force:['N','kN','lbf'],Power:['W','kW','MW','hp'],Angle:['deg','rad','grad'],Data:['bit','B','kB','MB','GB','TB']};
export const openCalc=()=>{const rg=A.keepSel();return A.view('Calculator',el=>{
  el.innerHTML=`<div class="clog" aria-live="polite"></div><form class="acts"><input name="x" class="grow" autocomplete="off" spellcheck="false" placeholder="2(3+4)^2, 5 km to miles, solve x^2-5x+6=0" aria-label="Calculation"><button class="pill pri">=</button></form><div class="ckeys">${KEYS.map(k=>`<button class="pill" data-k="${k}">${LAB[k]||k}</button>`).join('')}</div><div class="acts"><label><input type="checkbox"${A.get('wb-deg')!=='0'?' checked':''} data-deg> Angles in degrees</label><button class="pill" data-ins>Put last answer in note</button></div>
  <h3>Convert units</h3><div class="acts u"><select data-u="k">${Object.keys(U).map(k=>`<option>${k}</option>`).join('')}</select><input type="number" step="any" value="1" data-u="v" aria-label="Amount"><select data-u="a"></select> to <select data-u="b"></select><b></b></div>
  <details><summary>What you can type</summary><p>Matrices: [1,2;3,4]*[5;6], det([1,2;3,4]), inv(…), transpose(…)</p><p>Algebra: solve x^2-5x+6=0 · solve 2x+y=5; x-y=1 · simplify 2x+3x · expand (x+1)^3 · differentiate x^3</p><p>Values: a = 5, then a*2. ans is the last answer.</p></details>`;
  const i=el.querySelector('[name=x]'),L=el.querySelector('.clog'),r=el.querySelector('form.acts');i.focus();
  const show=()=>{L.innerHTML=log.map(([q,a,bad])=>`<div><span>${A.esc(q)}</span><b class="${bad?'bad':''}">${A.esc(a)}</b></div>`).join('');L.scrollTop=1e6};show();
  const deg=()=>{const on=el.querySelector('[data-deg]').checked;A.set('wb-deg',on?'1':'0');const w={};for(const f of ['sin','cos','tan'])w[f]=on?x=>typeof x==='number'?+Math[f](x*Math.PI/180).toFixed(15):M[f](x):undefined;for(const f of ['asin','acos','atan'])w[f]=on?x=>Math[f](x)*180/Math.PI:undefined;for(const k in w)if(w[k])scope[k]=w[k];else delete scope[k]};deg();
  r.onsubmit=e=>{e.preventDefault();const q=i.value.trim();if(!q)return;try{log.push([q,calc(q)]);i.value=''}catch(x){log.push([q,x.message.replace(/^SyntaxError: /,''),true])}log=log.slice(-50);show()};
  const u=k=>el.querySelector(`[data-u=${k}]`),units=()=>{const l=U[u('k').value].map(x=>`<option>${x}</option>`).join('');u('a').innerHTML=l;u('b').innerHTML=l;u('b').selectedIndex=1;conv()},conv=()=>{try{el.querySelector('.u b').textContent='= '+M.format(M.unit(+u('v').value,u('a').value).toNumber(u('b').value),{precision:8})+' '+u('b').value}catch{el.querySelector('.u b').textContent=''}};units();
  el.oninput=e=>{const k=e.target.dataset;if(k.u==='k')units();else if(k.u)conv();else if('deg' in k)deg()};
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k){i.setRangeText(b.dataset.k,i.selectionStart,i.selectionEnd,'end');i.focus()}else if('ins' in b.dataset){const l=log.filter(x=>!x[2]).at(-1);if(!l)return;A.$('mp').close();A.restoreSel(rg);A.ex('insertText',`${l[0]} = ${l[1]}`);A.schedule()}};
})};
export const init=a=>A=a;
