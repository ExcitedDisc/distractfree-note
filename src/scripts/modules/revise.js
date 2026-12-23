// Exam dates, timed papers with self-marking, confidence ratings, progress and a revision timetable.
let A,timer=null;
const J=(k,d)=>{try{return JSON.parse(A.get(k)||'')??d}catch{return d}},put=(k,v)=>A.set(k,JSON.stringify(v));
const exams=()=>J('wb-exams',[]),results=()=>J('wb-results',[]);
const DAY=864e5,mid=d=>{const x=new Date(d);x.setHours(0,0,0,0);return +x},iso=d=>{const x=new Date(d);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return +new Date(y,m-1,d)};
const left=e=>Math.round((parse(e.date)-mid(Date.now()))/DAY);
const when=n=>n<0?'done':n===0?'today':n===1?'tomorrow':`in ${n} days`;
const CONF=['','Not started','Shaky','Getting there','Confident','Exam ready'];
const subjects=()=>[...new Set([...exams().map(e=>e.subject),...A.docs().filter(A.visible).map(d=>(d.folder||'').split('/')[0])].filter(Boolean))].sort();
const topics=s=>A.docs().filter(d=>A.visible(d)&&(d.folder===s||(d.folder||'').startsWith(s+'/')));
export const draw=()=>{const e=A.on('revise')&&exams().filter(e=>left(e)>=0).sort((a,b)=>parse(a.date)-parse(b.date))[0],b=A.$('examB');b.hidden=!e;if(e)b.textContent=`${e.subject}: ${when(left(e))}`};
const bars=(l,fmt=x=>x)=>{const m=Math.max(1,...l.map(x=>x[1]));return `<div class="bars" role="img" aria-label="${A.esc(l.map(x=>x[0]+': '+fmt(x[1])).join(', '))}">${l.map(([t,v])=>`<span title="${A.esc(t)}: ${fmt(v)}"><i style="height:${v/m*100}%"></i><small>${A.esc(t)}</small></span>`).join('')}</div>`};
export const home=()=>A.view('Revision',async el=>{
  const E=exams().sort((a,b)=>parse(a.date)-parse(b.date)),C=J('wb-conf',{}),R=results(),D=J('wb-days',{}),S=subjects();
  const cards=A.on('cards')?await A.need('cards').then(m=>m.stats()).catch(()=>[]):[];
  const week=[...Array(14)].map((_,i)=>{const t=mid(Date.now())-(13-i)*DAY;return [new Date(t).toLocaleDateString([],{day:'numeric',month:'numeric'}),D[iso(t)]||0]});
  let streak=0;for(let t=mid(Date.now())-(D[iso(Date.now())]?0:DAY);D[iso(t)];t=mid(t-DAY/2))streak++;
  el.innerHTML=`<h3>Exams</h3>${E.map((e,i)=>`<div class="tr"><span><b>${A.esc(e.subject)}</b><small>${new Date(parse(e.date)).toLocaleDateString([],{weekday:'short',day:'numeric',month:'long'})} · ${when(left(e))}</small></span><button class="pill" data-rm="${i}">Remove</button></div>`).join('')}
  <form class="acts"><input name="s" list="subs" placeholder="Subject or paper" required aria-label="Subject"><datalist id="subs">${S.map(s=>`<option value="${A.esc(s)}">`).join('')}</datalist><input name="d" type="date" required aria-label="Exam date" min="${iso(Date.now())}"><button class="pill pri">Add exam</button></form>
  <div class="acts"><button class="pill" data-a="timed">Timed exam with this note</button><button class="pill" data-a="plan"${E.some(e=>left(e)>0)?'':' disabled'}>Make a revision timetable</button>${A.on('cards')?'<button class="pill" data-a="cards">Flashcards</button>':''}</div>
  <h3>Confidence</h3>${S.length?S.map(s=>`<details><summary><b>${A.esc(s)}</b> ${sel(s,C[s])}<small> ${cards.length?`${cards.filter(c=>c.folder.split('/')[0]===s&&c.s&&!c.due).length} of ${cards.filter(c=>c.folder.split('/')[0]===s).length} cards up to date`:''}</small></summary>${topics(s).map(d=>`<div class="tr"><span>${A.esc(A.titleOf(d))}</span>${sel('n:'+d.id,C['n:'+d.id])}</div>`).join('')}</details>`).join(''):'<p>Put notes in a folder for each subject, or add an exam, to rate them.</p>'}
  <h3>Progress</h3><p>${streak} day${streak===1?'':'s'} in a row · ${Object.values(D).reduce((a,b)=>a+b,0)} cards reviewed in all</p>${bars(week)}
  ${R.length?`<h3>Marked papers</h3>${bars(R.slice(-10).map(r=>[r.name.slice(0,14),Math.round(r.got/r.max*100)]),v=>v+'%')}${R.slice(-5).reverse().map(r=>`<p>${A.esc(r.name)}: ${r.got}/${r.max} (${Math.round(r.got/r.max*100)}%), ${new Date(r.t).toLocaleDateString()}</p>`).join('')}`:''}`;
  el.onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);put('wb-exams',[...exams(),{subject:f.get('s').trim(),date:f.get('d')}]);draw();home()};
  el.onchange=e=>{const k=e.target.dataset.k;if(k){const c=J('wb-conf',{});c[k]=+e.target.value;put('wb-conf',c)}};
  el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.rm){const x=E[b.dataset.rm];put('wb-exams',exams().filter(y=>y.subject!==x.subject||y.date!==x.date));draw();home()}
    else if(b.dataset.a==='timed')timed();else if(b.dataset.a==='plan')plan();else if(b.dataset.a==='cards')A.need('cards').then(m=>m.home())};
});
const sel=(k,v=0)=>`<select data-k="${A.esc(k)}" aria-label="Confidence">${CONF.map((c,i)=>`<option value="${i}"${i===v?' selected':''}>${c||'Not rated'}</option>`).join('')}</select>`;

// ----- timed papers -----
export const timed=async()=>{
  if(timer)return stop();A.need('exam');const qs=A.questions(),marks=qs.reduce((s,q)=>s+q.marks,0);
  const v=await A.ask({title:'Timed exam',text:marks?`This note has ${qs.length} questions worth ${marks} marks. Papers often allow about a minute a mark.`:'Add questions such as "Q1. (3 marks)" to mark yourself afterwards.',input:true,value:String(marks||60),ok:'Start'});
  if(v===null)return;const m=parseFloat(v);if(!(m>0&&m<=600))return A.toast('Enter a number of minutes up to 600');
  A.$('mp').close();const end=Date.now()+m*6e4,b=A.$('examT');b.hidden=false;
  timer=setInterval(tick,500);function tick(){const s=Math.max(0,Math.ceil((end-Date.now())/1000));b.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')} left · Finish`;b.classList.toggle('low',s<300);if(!s)stop(true)}tick();
};
const stop=async up=>{clearInterval(timer);timer=null;A.$('examT').hidden=true;A.saveNow();if(up)A.toast('Time’s up');if(A.questions().length)mark()};
export const mark=()=>{
  const Q=A.questions();if(!Q.length)return A.toast('No questions like "Q1. (3 marks)" in this note');
  const id=A.doc().id,name=A.titleOf(A.doc()),sch=J('wb-schemes',{}),mine=sch[id]||{},kids=[...A.ed.children];
  A.view('Mark your answers',el=>{
    el.innerHTML='<p>Paste the mark scheme beside each answer, then give yourself marks. The scheme is kept with this note.</p>'+Q.map((q,i)=>{const a=kids.indexOf(q.el),z=i+1<Q.length?kids.indexOf(Q[i+1].el):kids.length;return `<section class="mk"><h3>${A.esc(q.el.textContent.replace(/\u200b/g,''))}</h3><div>${kids.slice(a+1,z).filter(x=>!x.matches('.pv')).map(x=>x.outerHTML).join('')||'<p>No answer</p>'}</div><textarea data-q="${q.n}" rows="4" placeholder="Mark scheme" aria-label="Mark scheme for question ${q.n}">${A.esc(mine[q.n]||'')}</textarea><label>Marks <input type="number" min="0" max="${q.marks}" value="0" data-i="${i}"> of ${q.marks}</label></section>`}).join('')+'<div class="acts"><b class="sum"></b><button class="pill pri">Save result</button></div>';
    const got=()=>[...el.querySelectorAll('[data-i]')].reduce((s,x)=>s+Math.min(+x.max,Math.max(0,+x.value||0)),0),max=Q.reduce((s,q)=>s+q.marks,0),sum=()=>el.querySelector('.sum').textContent=`${got()} of ${max} (${max?Math.round(got()/max*100):0}%)`;sum();
    el.oninput=e=>{if(e.target.dataset.q){mine[e.target.dataset.q]=e.target.value;sch[id]=mine;put('wb-schemes',sch)}else sum()};
    el.querySelector('.pri').onclick=()=>{put('wb-results',[...results(),{name,got:got(),max:max||1,t:Date.now()}].slice(-200));home()};
  },{wide:true});
};

// ----- timetable -----
export const plan=()=>A.view('Revision timetable',el=>{
  el.innerHTML=`<p>Splits the days until each exam between your subjects. Sooner exams and lower confidence get more time.</p><form class="frm"><label>Sessions each weekday<input name="w" type="number" min="0" max="12" value="2"></label><label>Sessions each weekend day<input name="e" type="number" min="0" max="12" value="3"></label><label>Minutes in a session<input name="m" type="number" min="10" max="180" value="45"></label><button class="pill pri">Make timetable</button></form>`;
  el.onsubmit=e=>{e.preventDefault();const f=new FormData(e.target),C=J('wb-conf',{}),E=exams().filter(e=>left(e)>0),last=Math.min(120,Math.max(...E.map(left))),done=new Map(),tp=new Map();let h='';
    for(let n=0;n<last;n++){const t=mid(Date.now()+n*DAY+DAY/8),day=new Date(t).getDay(),k=+f.get(day%6?'w':'e')||0,out=[];let prev='';
      for(let i=0;i<k;i++){const l=E.filter(x=>left(x)>n);if(!l.length)break;
        const pick=l.map(x=>[x,(6-(C[x.subject]||2))/Math.sqrt(left(x)-n)/(1+(done.get(x.subject)||0))*(x.subject===prev&&l.length>1?.3:1)]).sort((a,b)=>b[1]-a[1])[0][0];prev=pick.subject;done.set(prev,(done.get(prev)||0)+1);
        const T=topics(prev).sort((a,b)=>(C['n:'+a.id]||2)-(C['n:'+b.id]||2)),j=tp.get(prev)||0;tp.set(prev,j+1);out.push(prev+(T.length?': '+A.titleOf(T[j%T.length]):''))}
      const ex=E.filter(x=>left(x)===n);if(out.length||ex.length)h+=`<h3>${new Date(t).toLocaleDateString(A.S.lang,{weekday:'long',day:'numeric',month:'long'})}</h3>${ex.map(x=>`<p><b>Exam: ${A.esc(x.subject)}</b></p>`).join('')}<ul class="task">${out.map(o=>`<li data-checked="false">${A.esc(o)} (${+f.get('m')||45} min) @${iso(t)}</li>`).join('')}</ul>`}
    A.$('mp').close();A.load(A.addDoc(h||'<p>No sessions fit before your exams.</p>','Revision timetable',''))};
});
export const init=a=>{A=a;A.$('examB').onclick=home;A.$('examT').onclick=()=>stop();A.hook('mods',draw);draw()};
