// The module library: a searchable grid of optional features, and presets that switch several at once.
import { KEEP, PRESETS } from '../modules/registry.js';
let A,$,show='all',ask=null;
// the registry's categories, gathered into a few filters
const GROUPS={write:['Writing',['write','plan']],study:['Study',['study','stem']],code:['Code',['dev']],more:['Files and media',['media','io','store']],ai:['AI',['ai']]};
const size=kb=>kb<5?'under 5 KB':kb<1000?`about ${kb} KB`:`about ${Math.round(kb/1000)} MB`;
const card=k=>{const m=A.MODS[k],v=A.on(k);return `<label class="mod${v?' on':''}"><i class="mi">${A.svg(m.i)}</i><b>${A.esc(m.n)}</b><input type="checkbox" role="switch" data-k="${k}"${v?' checked':''}><small>${A.esc(m.d)}</small><u${m.off?' class="hv"':''}>${m.off?'Larger download · ':''}${size(m.kb)}</u><em aria-hidden="true">${v?'On':'Off'}</em></label>`};
const count=()=>{$('modC').textContent=`${A.MODK.filter(A.on).length} of ${A.MODK.length} on`;$('modR').disabled=A.MODK.every(k=>A.on(k)===!A.MODS[k].off)};

const changes=p=>{const want=new Set(PRESETS[p].on),l=A.MODK.filter(k=>!KEEP.includes(k));return {on:l.filter(k=>want.has(k)&&!A.on(k)),off:l.filter(k=>!want.has(k)&&A.on(k))}};
export const presetButtons=()=>Object.entries(PRESETS).map(([k,p])=>`<button data-preset="${k}"><b>${p.n}</b><small class="muted">${p.d}</small></button>`).join('');
const preview=()=>{
  if(!ask)return '';const c=changes(ask),names=l=>l.map(k=>A.esc(A.MODS[k].n)).join(', '),kb=c.on.reduce((n,k)=>n+A.MODS[k].kb,0);
  if(!c.on.length&&!c.off.length)return `<div class="pvw" role="status"><p>Your modules already match <b>${PRESETS[ask].n}</b>.</p><button class="pill" data-p="no">Close</button></div>`;
  return `<div class="pvw" role="status"><p><b>${PRESETS[ask].n}</b> changes these modules. Your notes stay the same.</p>${c.on.length?`<p><b>Turns on:</b> ${names(c.on)} <span class="muted">(${size(kb)} to download)</span></p>`:''}${c.off.length?`<p><b>Turns off:</b> ${names(c.off)}</p>`:''}<div class="df" style="justify-content:flex-start"><button class="pill pri" data-p="yes">Use ${PRESETS[ask].n}</button><button class="pill" data-p="no">Cancel</button></div></div>`;
};
const drawPresets=()=>{$('prs').innerHTML=`<h3>Presets</h3><div class="prs">${presetButtons()}</div>${preview()}`};
const draw=()=>{
  const q=$('modQ').value.trim().toLowerCase(),hit=k=>{const m=A.MODS[k];return !q||(m.n+' '+m.d+' '+A.CATS[m.cat]).toLowerCase().includes(q)};
  $('modF').innerHTML=[['all','All'],['on','Turned on'],...Object.entries(GROUPS).map(([k,[n]])=>[k,n])].map(([k,n])=>`<button data-f="${k}" aria-pressed="${k===show}">${n}</button>`).join('');
  $('prs').hidden=!!q||show!=='all';
  $('modL').innerHTML=Object.entries(GROUPS).filter(([g])=>show==='all'||show==='on'||show===g).map(([,[n,cats]])=>{const l=A.MODK.filter(k=>cats.includes(A.MODS[k].cat)&&hit(k)&&(show!=='on'||A.on(k)));return l.length?`<h3>${n}</h3><div class="cards">${l.map(card).join('')}</div>`:''}).join('')||'<p class="hint">No modules match.</p>';
  count();
};
const paint=el=>{const v=A.on(el.dataset.k),r=el.closest('.mod');el.checked=v;r.classList.toggle('on',v);r.querySelector('em').textContent=v?'On':'Off'};

const setAll=async want=>{const failed=[];for(const [k,v] of want)if(A.on(k)!==v&&!await A.setMod(k,v))failed.push(k);return failed};
const apply=async p=>{
  const c=changes(p),was=[...c.on,...c.off].map(k=>[k,A.on(k)]);ask=null;
  $('prs').setAttribute('aria-busy','true');$('modC').textContent=`Setting up ${PRESETS[p].n}…`;
  const failed=await setAll([...c.on.map(k=>[k,true]),...c.off.map(k=>[k,false])]);
  $('prs').removeAttribute('aria-busy');drawPresets();draw();
  if(!failed.length){$('mods').close();A.toast(`${PRESETS[p].n} is set up`,{label:'Undo',fn:async()=>{await setAll(was);A.toast('Modules restored')}})}
};
export const open=preset=>{ask=preset||null;show='all';$('modQ').value='';drawPresets();draw();if(!$('mods').open)$('mods').showModal();$('modB').scrollTop=0};
export const init=api=>{
  A=api;$=A.$;const d=$('mods');
  $('modQ').oninput=draw;$('mClose').onclick=()=>d.close();
  $('modF').onclick=e=>{const f=e.target.closest('[data-f]')?.dataset.f;if(f){show=f;draw();$('modF').querySelector(`[data-f=${f}]`).focus()}};
  $('modL').addEventListener('change',async e=>{const el=e.target,r=el.closest('.mod');r.classList.add('busy');r.querySelector('em').textContent='Loading';await A.setMod(el.dataset.k,el.checked);r.classList.remove('busy');paint(el);count()});
  $('modR').onclick=async()=>{await setAll(A.MODK.map(k=>[k,!A.MODS[k].off]));draw()};
  $('prs').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.preset){ask=b.dataset.preset;drawPresets();$('prs').querySelector('[data-p]').focus()}else if(b.dataset.p==='yes')apply(ask);else{ask=null;drawPresets()}};
  d.addEventListener('click',e=>{if(e.target===d)d.close()});
};
