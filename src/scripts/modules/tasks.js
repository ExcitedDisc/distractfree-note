// Every checklist item across notes, a calendar for the dated ones, and tasks that repeat.
let A;const DATE=/@(\d{4}-\d\d-\d\d)\b/,REP=/\bevery (day|weekday|week|month|year|(\d+) days)\b/i;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,day=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const text=li=>{const c=li.cloneNode(true);c.querySelectorAll('ul,ol').forEach(x=>x.remove());return c.textContent.replace(/[\u200b\s]+/g,' ').trim()};
const all=()=>A.docs().filter(d=>A.visible(d)&&!A.store.isLocked(d.id)).flatMap(d=>{const h=A.get('wb-d-'+d.id,'');if(!h.includes('class="task'))return [];const t=document.createElement('template');t.innerHTML=h;return [...t.content.querySelectorAll('ul.task>li')].map((li,i)=>{const s=text(li);return {d,i,s,done:li.dataset.checked==='true',due:s.match(DATE)?.[1]}}).filter(x=>x.s)});
export const nextDate=(from,rule)=>{const d=day(from),m=rule.match(REP);if(!m)return null;const r=m[1].toLowerCase(),n=d.getDate();if(m[2])d.setDate(n+Math.max(1,+m[2]));else if(r==='day')d.setDate(n+1);else if(r==='weekday')do d.setDate(d.getDate()+1);while(d.getDay()%6===0);else if(r==='week')d.setDate(n+7);else{const k=r==='month'?1:12;d.setDate(1);d.setMonth(d.getMonth()+k);d.setDate(Math.min(n,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}return iso(d)};
// A repeating task that is ticked leaves a copy with its next date.
const repeat=li=>{const s=text(li);if(!REP.test(s))return;const today=iso(new Date());let n=s.match(DATE)?.[1]||today;do n=nextDate(n,s);while(n<today);const c=li.cloneNode(true);delete c.dataset.checked;c.querySelectorAll('[data-checked]').forEach(x=>x.dataset.checked='false');c.dataset.checked='false';
  const w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let t,hit=false;while(t=w.nextNode())if(DATE.test(t.data)){t.data=t.data.replace(DATE,'@'+n);hit=true;break}if(!hit)c.insertBefore(document.createTextNode(' @'+n),c.querySelector('ul,ol'));
  // the finished one stops repeating, so ticking it again doesn't make another copy
  for(const x of li.childNodes)if(x.nodeType===3&&REP.test(x.data)){x.data=x.data.replace(REP,'').replace(/\s+/g,' ');break}
  li.after(c)};
export const ticked=li=>{if(li.dataset.checked==='true')repeat(li)};
const set=(x,v)=>{
  A.saveNow();const k='wb-d-'+x.d.id,t=document.createElement('template');t.innerHTML=A.get(k,'');const li=t.content.querySelectorAll('ul.task>li')[x.i];if(!li||text(li)!==x.s)return A.toast('That note has changed. Try again');
  li.dataset.checked=String(v);if(v)repeat(li);if(!A.set(k,t.innerHTML))return;x.d.updated=Date.now();A.saveIndex();if(x.d.id===A.doc().id)A.reload();else A.renderList();
};
const row=(x,i)=>`<div class="tr"><label><input type="checkbox" data-i="${i}"${x.done?' checked':''}> <span>${A.esc(x.s.replace(DATE,'').trim())}</span></label><small>${x.due?day(x.due).toLocaleDateString([],{weekday:'short',day:'numeric',month:'short'}):''}</small><button class="pill" data-o="${i}">${A.esc(A.titleOf(x.d))}</button></div>`;
let old=false;
export const openTasks=()=>{A.saveNow();A.view('Tasks',el=>{
  const L=all(),t=iso(new Date()),o=L.filter(x=>!x.done),G=[['Overdue',o.filter(x=>x.due&&x.due<t)],['Today',o.filter(x=>x.due===t)],['Coming up',o.filter(x=>x.due>t)],['No date',o.filter(x=>!x.due)],...(old?[['Done',L.filter(x=>x.done)]]:[])];
  el.innerHTML=`<div class="acts"><button class="pill" data-a="cal">Calendar</button><button class="pill" data-a="old">${old?'Hide':'Show'} done</button></div>${G.map(([n,l])=>l.length?`<h3>${n}</h3>${l.sort((a,b)=>(a.due||'').localeCompare(b.due||'')).map(x=>row(x,L.indexOf(x))).join('')}`:'').join('')||'<p>No open tasks. Checklist items from every note show up here.</p>'}<p>Add a date like @${t}, or repeat with “every week”, “every weekday” or “every 3 days”.</p>`;
  el.onchange=e=>{const i=e.target.dataset.i;if(i){set(L[i],e.target.checked);openTasks()}};el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.o){A.$('mp').close();A.load(L[b.dataset.o].d.id)}else if(b.dataset.a==='cal')calendar();else{old=!old;openTasks()}};
})};
export const calendar=(at=new Date())=>{A.saveNow();const y=at.getFullYear(),m=at.getMonth();A.view('Calendar',el=>{
  const L=all().filter(x=>x.due),ex=JSON.parse(A.get('wb-exams')||'[]'),first=new Date(y,m,1),off=(first.getDay()+6)%7,today=iso(new Date()),names=new Map(A.docs().filter(A.visible).map(d=>[A.titleOf(d),d]));let h='';
  for(let i=0;i<42;i++){const d=new Date(y,m,1-off+i),k=iso(d);if(i===35&&d.getMonth()!==m)break;const l=L.filter(x=>x.due===k),note=names.get(k);h+=`<div class="cd${d.getMonth()===m?'':' dim'}${k===today?' now':''}" data-day="${k}"><b>${d.getDate()}</b>${ex.filter(x=>x.date===k).map(x=>`<span class="ex">Exam: ${A.esc(x.subject)}</span>`).join('')}${note?`<button data-n="${note.id}">Daily note</button>`:''}${l.slice(0,4).map(x=>`<button data-n="${x.d.id}" class="${x.done?'dn':''}">${A.esc(x.s.replace(DATE,'').trim())}</button>`).join('')}${l.length>4?`<small>and ${l.length-4} more</small>`:''}</div>`}
  el.innerHTML=`<div class="acts"><button class="pill" data-m="-1" title="Previous month">‹</button><b class="cm">${first.toLocaleDateString(A.S.lang,{month:'long',year:'numeric'})}</b><button class="pill" data-m="1" title="Next month">›</button><button class="pill" data-m="0">Today</button><button class="pill" data-t>Task list</button></div><div class="cal">${[...Array(7)].map((_,i)=>`<small>${new Date(2024,0,1+i).toLocaleDateString(A.S.lang,{weekday:'short'})}</small>`).join('')}${h}</div><p>Click a day to add a task to the open note.</p>`;
  el.onclick=async e=>{const b=e.target.closest('button');if(b){if(b.dataset.m)calendar(+b.dataset.m?new Date(y,m+ +b.dataset.m,1):new Date());else if('t' in b.dataset)openTasks();else if(b.dataset.n){A.$('mp').close();A.load(b.dataset.n)}return}
    const k=e.target.closest('[data-day]')?.dataset.day;if(!k)return;const v=await A.ask({title:'Task for '+day(k).toLocaleDateString(A.S.lang,{weekday:'long',day:'numeric',month:'long'}),text:`It’s added to “${A.titleOf(A.doc())}”.`,input:true,ok:'Add'});if(!v?.trim())return;
    A.manual(()=>{const u=A.ed.querySelectorAll(':scope>ul.task'),l=document.createElement('li');l.dataset.checked='false';l.textContent=`${v.trim()} @${k}`;if(u.length)[...u].at(-1).append(l);else{const n=document.createElement('ul');n.className='task';n.append(l);A.ed.append(n)}});A.schedule();A.saveNow();calendar(at)};
},{wide:true})};
export const init=a=>A=a;
