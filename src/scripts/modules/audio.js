// Voice recordings kept in the browser and linked from notes.
let A,rec=null;const list=async()=>await A.store.misc.get('audios')||[];
const len=s=>`${Math.floor(s/60)}:${String(Math.round(s)%60).padStart(2,'0')}`;
export const record=async()=>{
  if(rec)return rec.stop();if(!navigator.mediaDevices||!window.MediaRecorder)return A.toast('This browser can’t record audio');
  const rg=A.keepSel();let s;try{s=await navigator.mediaDevices.getUserMedia({audio:true})}catch{return A.toast('Allow the microphone to record')}
  const parts=[],t0=Date.now(),b=A.$('recB');rec=new MediaRecorder(s);rec.ondataavailable=e=>e.data.size&&parts.push(e.data);b.hidden=false;const h=setInterval(()=>b.textContent=`● ${len((Date.now()-t0)/1000)} · Stop`,250);
  rec.onstop=async()=>{clearInterval(h);b.hidden=true;s.getTracks().forEach(t=>t.stop());const blob=new Blob(parts,{type:rec.mimeType});rec=null;const id=A.nid(),sec=(Date.now()-t0)/1000,name='Recording '+new Date(t0).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    try{await A.store.files.put('audio-'+id,blob);await A.store.misc.put('audios',[...await list(),{id,name,sec,type:blob.type,t:t0}])}catch{return A.toast('Could not save the recording')}
    A.restoreSel(rg);A.manual(()=>A.ex('insertHTML',`<a href="#audio:${id}">${A.esc(name)} (${len(sec)})</a>&nbsp;`));A.schedule();A.toast('Recording added. Click its link to play')};
  rec.start(1000);
};
export const openLink=id=>library(id);
export const library=async id=>{const l=(await list()).filter(x=>!id||x.id===id);let u=[];A.view(id?l[0]?.name||'Recording':'Recordings',async el=>{
  el.innerHTML=(id?'':'<div class="acts"><button class="pill pri" data-r>Record</button></div>')+(l.map(x=>`<div class="tr"><span><b>${A.esc(x.name)}</b><small>${len(x.sec)}</small></span><audio controls preload="none" data-a="${x.id}"></audio><button class="pill" data-s="${x.id}">Save</button><button class="pill" data-d="${x.id}">Delete</button></div>`).join('')||`<p>${id?'That recording isn’t in this browser.':'No recordings yet.'}</p>`);
  for(const a of el.querySelectorAll('audio')){const f=await A.store.files.get('audio-'+a.dataset.a),x=l.find(y=>y.id===a.dataset.a);if(f){a.src=URL.createObjectURL(new Blob([f],{type:x.type}));u.push(a.src)}}
  el.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;if('r' in D){A.$('mp').close();record()}else if(D.s){const x=l.find(y=>y.id===D.s),f=await A.store.files.get('audio-'+D.s);if(f)A.saveBlob(x.name.replace(/[:/\\]/g,'.')+(/mp4/.test(x.type)?'.m4a':/ogg/.test(x.type)?'.ogg':'.webm'),new Blob([f],{type:x.type}))}
    else if(D.d&&await A.ask({title:'Delete this recording?',text:'Links to it in your notes stop working.',ok:'Delete',danger:true})){await A.store.files.del('audio-'+D.d);await A.store.misc.put('audios',(await list()).filter(y=>y.id!==D.d));id?A.$('mp').close():library()}};
},{onclose:()=>{u.forEach(URL.revokeObjectURL)}})};
export const init=a=>{A=a;A.$('recB').onclick=()=>rec?.stop()};
