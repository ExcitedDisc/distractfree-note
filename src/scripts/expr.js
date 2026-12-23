// Small expression parser for graphs: turns "2x^2 + sin(x)" into a function of x and named values. No eval.
const FN={sin:Math.sin,cos:Math.cos,tan:Math.tan,asin:Math.asin,acos:Math.acos,atan:Math.atan,sinh:Math.sinh,cosh:Math.cosh,tanh:Math.tanh,exp:Math.exp,ln:Math.log,log:Math.log10,sqrt:Math.sqrt,cbrt:Math.cbrt,abs:Math.abs,floor:Math.floor,ceil:Math.ceil,round:Math.round,sign:Math.sign};
const K={pi:Math.PI,'π':Math.PI,e:Math.E};
export const compile=src=>{
  const s=src.replace(/[−–]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/²/g,'^2').replace(/³/g,'^3').replace(/\*\*/g,'^'),T=[];let i=0;
  while(i<s.length){const r=s.slice(i),m=r.match(/^\s+/)||r.match(/^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i)||r.match(/^[A-Za-zπ]+/)||r.match(/^[-+*/^(),|]/);if(!m)throw new Error(`“${s[i]}” isn’t understood`);
    if(/^[A-Za-zπ]/.test(m[0])){let w=m[0];while(w){const f=[...Object.keys(FN),...Object.keys(K)].filter(k=>w.toLowerCase().startsWith(k)).sort((a,b)=>b.length-a.length)[0]||w[0];T.push(f in FN||f in K?f.toLowerCase():w[0]);w=w.slice(f.length)}}
    else if(m[0].trim())T.push(m[0]);i+=m[0].length}
  let p=0;const take=t=>T[p]===t&&(p++,true),want=t=>{if(!take(t))throw new Error(`Missing “${t}”`)};let bars=0;
  const starts=t=>t!==undefined&&(/^[\d.(]/.test(t)||/^[A-Za-zπ]/.test(t)||t==='|'&&!bars);
  const add=()=>{let a=mul();for(;;){if(take('+')){const l=a,r=mul();a=v=>l(v)+r(v)}else if(take('-')){const l=a,r=mul();a=v=>l(v)-r(v)}else return a}};
  const mul=()=>{let a=un();for(;;){if(take('*')){const l=a,r=un();a=v=>l(v)*r(v)}else if(take('/')){const l=a,r=un();a=v=>l(v)/r(v)}else if(starts(T[p])){const l=a,r=pow();a=v=>l(v)*r(v)}else return a}};
  const un=()=>{if(take('-')){const a=un();return v=>-a(v)}if(take('+'))return un();return pow()};
  const pow=()=>{const a=atom();if(take('^')){const b=un();return v=>{const x=a(v),y=b(v);if(x<0&&y%1){const n=Math.round(1/y);if(n%2&&Math.abs(1/y-n)<1e-9)return -Math.pow(-x,y)}return Math.pow(x,y)}}return a};
  const atom=()=>{const t=T[p++];if(t===undefined)throw new Error('Something is missing at the end');
    if(/^[\d.]/.test(t)){const n=parseFloat(t);return ()=>n}
    if(t==='('){const o=bars;bars=0;const a=add();want(')');bars=o;return a}if(t==='|'){bars++;const a=add();want('|');bars--;return v=>Math.abs(a(v))}
    if(t in FN){const f=FN[t];let n=null;if(take('^'))n=atom();const a=take('(')?(()=>{const o=bars;bars=0;const x=add();want(')');bars=o;return x})():un();return n?v=>Math.pow(f(a(v)),n(v)):v=>f(a(v))}
    if(t in K)return ()=>K[t];if(/^[A-Za-z]$/.test(t))return v=>v[t]??NaN;throw new Error(`“${t}” is in the wrong place`)};
  const f=add();if(p<T.length)throw new Error(`“${T[p]}” is in the wrong place`);return f;
};
