// Lets people choose their own shortcut for any command.
let A;
const all=()=>JSON.parse(A.get('wb-keys')||'{}');
const TAKEN=/^(Ctrl\+(Shift\+)?[CVXZYATNWRBIKFPOSH]|Ctrl\+[\\/]|F5|F11|F12)$/;
export const openKeys=()=>A.view('Your shortcuts',el=>{
  let wait=null;
  const draw=()=>{const K=all(),by=Object.fromEntries(Object.entries(K).map(([k,t])=>[t,k])),q=el.querySelector('input')?.value.toLowerCase()||'';
    el.querySelector('.pick').innerHTML=A.commandList().map(([t,h])=>[t,h]).filter(([t])=>t.toLowerCase().includes(q)).map(([t,h])=>`<div class="tr"><span><b>${A.esc(t)}</b><small>${/\+|Alt/.test(h)?'Built in: '+A.esc(h):''}</small></span>${by[t]?`<kbd>${A.esc(by[t])}</kbd><button class="pill" data-rm="${A.esc(by[t])}">Remove</button>`:`<button class="pill" data-t="${A.esc(t)}">${wait===t?'Press keys…':'Set'}</button>`}</div>`).join('')};
  el.innerHTML='<p>Press Set, then the keys you want. Use Ctrl or Alt with another key. Esc cancels.</p><div class="acts"><input type="search" placeholder="Find a command" aria-label="Find a command"></div><div class="pick"></div>';draw();
  el.oninput=draw;
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.rm){const K=all();delete K[b.dataset.rm];A.set('wb-keys',JSON.stringify(K));draw()}else{wait=b.dataset.t;draw();el.querySelector(`[data-t="${CSS.escape(wait)}"]`)?.focus()}};
  el.onkeydown=e=>{if(!wait||/^(Control|Shift|Alt|Meta)$/.test(e.key))return;e.preventDefault();e.stopPropagation();
    if(e.key==='Escape'){wait=null;return draw()}
    const c=A.combo(e);if(!c)return A.toast('Include Ctrl or Alt, or use a function key');if(TAKEN.test(c))return A.toast(c+' is already used by the editor or browser');
    const K=all();K[c]=wait;A.set('wb-keys',JSON.stringify(K));wait=null;draw()};
});
export const init=a=>A=a;
