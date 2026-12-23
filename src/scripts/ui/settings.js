// The settings dialog. Each control is bound to its setting in main.js; this file handles sections, search, themes, resets and storage.
import { analyticsEnabled, analyticsBlockedByBrowser, setAnalyticsEnabled, replayEnabled, setReplayEnabled } from '../analytics.js';
import { presetButtons, open as openLibrary } from './library.js';
let A,$,at='look';
const ICON={general:'set',look:'light',editor:'pen',writing:'focus',modules:'mods',keys:'keys',storage:'file',privacy:'shield',about:'info'};
const RESET={general:['lang','comf','prev'],look:['font','size','width','lh','pg'],editor:['auto','smart','spell','ln'],writing:['goal','lvl','dim','sent','type','sound']};
const THEMES=[['system','System'],['dark','Midnight','#19191c','#141416','#f4f4f5','#343439'],['light','Cloud','#fff','#f6f6f8','#18181b','#dedee5'],['paper','Linen','#faf8f2','#efece4','#262319','#d9d3c4']];
const secs=()=>[...$('setB').querySelectorAll('section')];

export const paintTheme=p=>{if(A)$('thm').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.th===p)))};
const go=s=>{at=s;$('setQ').value='';find();$('setB').scrollTop=0;if(s==='storage')storage();if(s==='privacy')analytics()};
// with a search, matching rows from every section are shown together
const find=()=>{
  const q=$('setQ').value.trim().toLowerCase();let any=false;
  secs().forEach(s=>{
    const head=s.querySelector('h2').textContent.toLowerCase().includes(q);let hit=head;
    s.querySelectorAll(':scope>label').forEach(l=>{const m=!q||head||l.textContent.toLowerCase().includes(q);l.hidden=!m;hit||=m});
    const on=q?hit:s.dataset.s===at;s.classList.toggle('on',on);any||=on;
  });
  $('setNo').hidden=any;
  $('setN').querySelectorAll('button').forEach(b=>{const on=!q&&b.dataset.s===at;b.setAttribute('aria-pressed',String(on));if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')});
};
const size=n=>n>=1e9?(n/1e9).toFixed(1)+' GB':n>=1e6?(n/1e6).toFixed(1)+' MB':Math.max(1,Math.round(n/1e3))+' KB';
const storage=async()=>{
  const e=await navigator.storage?.estimate?.().catch(()=>null),last=+A.get('wb-lastBackup',0),n=A.docs().length,pc=e?.quota?Math.min(100,e.usage/e.quota*100):0;
  $('stU').innerHTML=`<p><b>${n} note${n===1?'':'s'}</b>${e?` · ${size(e.usage)} used of about ${size(e.quota)} this browser allows`:''}</p>${e?`<div class="meter"><i style="width:${Math.max(1,pc)}%"${pc>80?' class="full"':''}></i></div>`:''}<p>${last?'Last backup: '+new Date(last).toLocaleString([],{dateStyle:'medium',timeStyle:'short'}):'No backup yet.'}</p>`;
};
const sw=(k,n,d,v,dis)=>`<label class="row"><span>${n}<small>${d}</small></span><input type="checkbox" role="switch" data-k="${k}"${v?' checked':''}${dis?' disabled':''}></label>`;
const analytics=()=>{
  const dis=analyticsBlockedByBrowser,on=analyticsEnabled();
  $('modA').innerHTML=sw('@analytics','Usage analytics (Amplitude)','Which buttons and pages are used, never your notes. About 140 KB',on,dis)+sw('@replay','Session recording','Replays clicks with all text hidden. Needs usage analytics. About 95 KB',on&&replayEnabled(),dis||!on)+(dis?'<p>Off because your browser asks sites not to track you.</p>':'');
};
export const open=s=>{A.closePops();go(s||at);if(!$('set').open)$('set').showModal()};

export const init=api=>{
  A=api;$=A.$;const d=$('set'),S=A.S;
  $('setN').innerHTML=secs().map(s=>`<button class="nv" data-s="${s.dataset.s}">${A.svg(A.I[ICON[s.dataset.s]])}<span>${s.querySelector('h2').firstChild.textContent}</span></button>`).join('');
  $('thm').innerHTML=THEMES.map(([k,n,card,side,ink,line])=>`<button data-th="${k}"><i${card?` style="--card:${card};--side:${side};--strong:${ink};--line:${line}"`:' class="sy"'}>Aa</i>${n}</button>`).join('');
  $('prs2').innerHTML=presetButtons();
  $('setN').onclick=e=>{const s=e.target.closest('button')?.dataset.s;if(s)go(s)};
  $('setQ').oninput=find;$('setX').onclick=()=>d.close();
  d.addEventListener('click',e=>{
    if(e.target===d)return d.close();
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.th)A.applyTheme(b.dataset.th);
    else if(b.dataset.preset){d.close();openLibrary(b.dataset.preset)}
    else if(b.dataset.reset){const l=RESET[b.dataset.reset],was={...S};l.forEach(k=>S[k]=A.S0[k]);const done=()=>{A.applySet();A.saveSet();A.stats();A.renderList()};done();if(b.dataset.reset==='look'){const t=A.theme();A.applyTheme('system');was.t=t}
      b.textContent='Undo reset';b.onclick=e=>{e.stopPropagation();l.forEach(k=>S[k]=was[k]);if(was.t)A.applyTheme(was.t);done();b.textContent='Reset';b.onclick=null}}
  });
  $('stB').onclick=async()=>{await A.backupAll();storage()};$('stI').onclick=()=>{d.close();A.pickFiles()};
  $('keysEd').onclick=()=>{d.close();A.call('keys','openKeys')};
  $('modA').onchange=e=>{const el=e.target;if(el.dataset.k==='@analytics'){setAnalyticsEnabled(el.checked);analytics();$('modA').querySelector('input').focus()}else setReplayEnabled(el.checked)};
};
