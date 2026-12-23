// Runs code away from the notes: a frame with no origin of its own and no network, with the work in a worker inside it.
const CSP="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; worker-src blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data:";
export const frame=(body='')=>{const f=document.createElement('iframe');f.setAttribute('sandbox','allow-scripts');f.srcdoc=`<!DOCTYPE html><meta http-equiv="Content-Security-Policy" content="${CSP}">${body}`;return f};
const HOST='<script>onmessage=e=>{const w=new Worker(URL.createObjectURL(new Blob([e.data.src],{type:"text/javascript"})),{type:"classic"});w.onmessage=m=>parent.postMessage(m.data,"*");w.onerror=x=>parent.postMessage({err:x.message||"The worker could not start",end:1},"*");w.postMessage(e.data.data)};parent.postMessage({ready:1},"*")</scr'+'ipt>';
// Starts a worker and calls on(message) for each reply. Returns a function that stops it.
export const start=({src,data,limit=15000,on})=>{
  const f=frame(HOST);f.style.display='none';let t,live=true;
  const stop=why=>{if(!live)return;live=false;clearTimeout(t);removeEventListener('message',got);f.remove();if(why)on({err:why,end:1})};
  const got=e=>{if(e.source!==f.contentWindow||!live)return;const d=e.data||{};if(d.ready){f.contentWindow.postMessage({src,data},'*');if(limit)arm(limit)}else{if(d.started&&limit)arm(limit);const end=d.end;if(end)stop();on(d)}};
  const arm=ms=>{clearTimeout(t);t=setTimeout(()=>stop(`Stopped after ${ms/1000} seconds`),ms)};
  addEventListener('message',got);document.body.append(f);return stop;
};
// The output box under a code block.
export const output=(A,pre)=>{
  const r=A.output(pre);r.stop?.();r.innerHTML='<style>:host{display:block}div{padding:10px 16px;border-radius:14px;background:var(--qBg);font:14px/1.6 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;max-height:360px;overflow:auto}.e{color:var(--bad)}.m{color:var(--muted)}header{display:flex;gap:6px;justify-content:flex-end;margin:6px 0}button{border:0;border-radius:99px;padding:3px 12px;background:var(--bar);color:var(--btn);font:700 12px var(--ui)}iframe{width:100%;height:320px;border:1px solid var(--sep);border-radius:14px;background:#fff}table{border-collapse:collapse;margin:4px 0}td,th{border:1px solid var(--sep);padding:3px 9px;text-align:left}</style><header><button data-s hidden>Stop</button><button data-x>Hide</button></header><div></div>';
  const d=r.querySelector('div'),b=r.querySelector('[data-s]');let n=0;
  const o={root:r,box:d,log:(t,c='')=>{if((n+=t.length)>200000){if(c!=='m'){d.dataset.full??='1';return}}const s=document.createElement('span');s.className=c;s.textContent=t;d.append(s);d.scrollTop=1e7},busy:f=>{b.hidden=!f;r.stop=f;b.onclick=()=>f?.('Stopped')}};
  r.querySelector('[data-x]').onclick=()=>{r.stop?.();A.closeOutput(pre)};return o;
};
