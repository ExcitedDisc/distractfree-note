// Flashcards with FSRS spaced repetition. Cards come from "front :: back" lines and from exam questions with answers.
import { fsrs, createEmptyCard, Rating } from 'ts-fsrs';
let A,F=fsrs({enable_fuzz:true}),state=null;
const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}return (a>>>0).toString(36)+(b>>>0).toString(36)};
const norm=s=>s.replace(/\u200b/g,'').replace(/\s+/g,' ').trim();
export const load=async()=>state??=await A.store.misc.get('cards')||{};
export const save=()=>A.store.misc.put('cards',state);
export const forget=()=>{state=null};
const html=nodes=>{const d=document.createElement('div');nodes.forEach(n=>d.append(n.cloneNode(true)));return d.innerHTML};
const Q=/^\s*Q(?:uestion)?\s*\.?\s*\d+\s*[a-z]?\s*[.):]?\s*[(\[]?\s*\d+\s*marks?\s*[)\]]?\s*/i;
export const cardsOf=d=>{
  const out=[],t=document.createElement('template');t.innerHTML=A.get('wb-d-'+d.id,'');
  const add=(f,b)=>{const k=norm(f.replace(/<span[^>]*data-tex="([^"]*)"[^>]*>.*?<\/span>/g,'$1').replace(/<[^>]+>/g,' '));if(k&&norm(b.replace(/<(?!img|span)[^>]+>/g,'')))out.push({id:hash(k.toLowerCase()),f,b,note:d.id,folder:d.folder||''})};
  t.content.querySelectorAll('p,li').forEach(p=>{if(p.querySelector('ul,ol'))return;const h=p.innerHTML,i=h.search(/\s::\s/);if(i>0)add(h.slice(0,i),h.slice(i).replace(/^\s::\s/,''))});
  const kids=[...t.content.children],qs=kids.map((e,i)=>/^(P|H[1-3])$/.test(e.tagName)&&Q.test(e.textContent)?i:-1).filter(i=>i>=0);
  qs.forEach((i,n)=>{let l=kids.slice(i+1,qs[n+1]??kids.length);const s=l.findIndex(e=>/^H[12]$/.test(e.tagName));if(s>=0)l=l.slice(0,s);l=l.filter(e=>norm(e.textContent)||e.querySelector('.math,img'));
    const own=norm(kids[i].textContent.replace(Q,''));if(own.length>=12)add(html([kids[i]]),html(l));else if(l.length>1)add(html([kids[i],l[0]]),html(l.slice(1)))});
  return out;
};
const all=()=>{const m=new Map();A.docs().filter(d=>A.visible(d)&&!A.store.isLocked(d.id)).forEach(d=>cardsOf(d).forEach(c=>{if(!m.has(c.id))m.set(c.id,c)}));return [...m.values()]};
export const stats=async()=>{A.saveNow();await load();const now=Date.now(),l=all();return l.map(c=>({...c,s:state[c.id],due:!state[c.id]||+new Date(state[c.id].due)<=now}))};
const ago=t=>{const m=Math.round((t-Date.now())/6e4);return m<60?Math.max(1,m)+' min':m<1440?Math.round(m/60)+' h':m<43200?Math.round(m/1440)+' d':Math.round(m/43200)+' mo'};
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const G=[[Rating.Again,'Again'],[Rating.Hard,'Hard'],[Rating.Good,'Good'],[Rating.Easy,'Easy']];
const study=(deck,practice,title)=>{
  let shown=false,done=0;const n=deck.length;
  return A.view(title,el=>{
    const draw=()=>{
      const c=deck[0];if(!c){el.innerHTML=`<p>${done?`Finished: ${done} card${done>1?'s':''} reviewed.`:'Nothing to review.'}</p><div class="acts"><button class="pill pri" data-a="home">Back to flashcards</button></div>`;el.querySelector('button').focus();return}
      const base=state[c.id]?{...state[c.id],due:new Date(state[c.id].due),last_review:state[c.id].last_review?new Date(state[c.id].last_review):undefined}:createEmptyCard(),opt=practice?null:F.repeat(base,new Date());
      el.innerHTML=`<p>${deck.length} left${practice?' · practice, your schedule won’t change':''}</p><div class="card"><div>${c.f}</div>${shown?`<hr><div>${c.b}</div>`:''}</div><div class="acts mid">${!shown?'<button class="pill pri" data-a="show">Show answer <kbd>Space</kbd></button>':practice?'<button class="pill" data-a="p0">Show again later</button><button class="pill pri" data-a="p1">Got it <kbd>Space</kbd></button>':G.map(([r,t])=>`<button class="pill${r===Rating.Good?' pri':''}" data-r="${r}">${t} <small>${ago(+opt[r].card.due)}</small></button>`).join('')}</div>`;
      A.renderMath(el);A.renderImages(el);el.querySelector('.pri').focus();
      el.rate=async r=>{const x=opt[r].card;state[c.id]={...x,due:x.due.toISOString(),last_review:x.last_review?.toISOString()};const D=JSON.parse(A.get('wb-days')||'{}'),k=today();D[k]=(D[k]||0)+1;A.set('wb-days',JSON.stringify(D));deck.shift();if(+x.due-Date.now()<20*6e4)deck.push(c);done++;shown=false;draw();try{await save()}catch{A.toast('Could not save this review')}};
    };
    el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;if(b.dataset.r)el.rate(+b.dataset.r);else if(a==='show'){shown=true;draw()}else if(a==='home')home();else if(a){const c=deck.shift();if(a==='p0')deck.push(c);else done++;shown=false;draw()}};
    el.onkeydown=e=>{if(shown&&!practice&&/^[1-4]$/.test(e.key)){e.preventDefault();el.rate(+e.key)}};
    draw();
  });
};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
export const home=async()=>{
  const l=await stats(),here=A.doc().id,decks=[['All cards',l],['This note',l.filter(c=>c.note===here)],...[...new Set(l.map(c=>c.folder).filter(Boolean))].sort().map(f=>[f,l.filter(c=>c.folder===f||c.folder.startsWith(f+'/'))])].filter((d,i)=>!i||d[1].length);
  A.view('Flashcards',el=>{
    el.innerHTML=l.length?decks.map(([n,c],i)=>`<div class="tr"><span><b>${A.esc(n)}</b><small>${c.filter(x=>x.due&&x.s).length} due · ${c.filter(x=>!x.s).length} new · ${c.length} in all</small></span><button class="pill" data-p="${i}">Random practice</button><button class="pill pri" data-d="${i}"${c.some(x=>x.due)?'':' disabled'}>Review</button></div>`).join('')
      :'<p>No cards yet. Write a line like this in any note:</p><p><b>Unit of resistance :: ohm</b></p><p>Exam questions with an answer under them become cards too.</p>';
    el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;if(D.d)study(decks[D.d][1].filter(c=>c.due).sort((a,b)=>!!b.s-!!a.s||new Date(a.s?.due||0)-new Date(b.s?.due||0)).slice(0,200),false,'Review: '+decks[D.d][0]);else study(shuffle([...decks[D.p][1]]),true,'Practice: '+decks[D.p][0])};
  });
};
export const insert=()=>{A.restoreSel(A.keepSel());A.ex('insertText','Question :: answer');A.schedule()};
export const init=a=>{A=a};
