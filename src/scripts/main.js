import { analyticsEnabled, analyticsBlockedByBrowser, setAnalyticsEnabled, replayEnabled, setReplayEnabled } from './analytics.js';
import { MODS, CATS } from './modules/registry.js';
import * as store from './store.js';
import { PanelLeft, Search, TableOfContents, Focus, History, SlidersHorizontal, Download, Plus, X, ChevronUp, ChevronDown, Highlighter, Code, Link, List, ListOrdered, ListChecks, TextQuote, Trash2, Pin, Command, Eye, Undo2, Redo2, KeyboardOff, CircleHelp, Heading1, Heading2, Heading3, Heading, Bold, Italic, Strikethrough, Sigma, Omega, SquareSlash, Moon, Sun, BookOpen, Sparkles, GripVertical, ChevronRight, Blocks, Lock } from 'lucide';
const $=i=>document.getElementById(i),ed=$('ed'),wrap=$('wrap'),tb=$('tb'),root=document.documentElement,B=document.body;
const MAC=/Mac|iP(hone|ad)/.test(navigator.platform),MK=MAC?'⌘':'Ctrl';
const toastEl=$('toast'),tmsg=$('tmsg'),tact=$('tact');let tt;
const hideToast=()=>toastEl.classList.remove('on');
const toast=(m,act)=>{tmsg.textContent=m;tact.hidden=!act;if(act){tact.textContent=act.label;tact.onclick=()=>{hideToast();act.fn()}}toastEl.classList.add('on');clearTimeout(tt);tt=setTimeout(hideToast,act?7000:2600)};
if(!await store.boot()){B.innerHTML='<p style="margin:20vh auto;max-width:420px;padding:20px">Your notes are safe, but this browser couldn’t open them. Close other tabs of the editor, then <a href="">reload</a>.</p>';throw new Error('Note storage could not be opened')}
const get=(k,d=null)=>{try{const v=store.isBig(k)?store.read(k):localStorage.getItem(k);return v===null?d:v}catch{return d}};
// when storage is full, the oldest note in the trash makes room first
const dropOldest=()=>{const T=getJ('wb-trash',[]);if(!T.length)return false;const x=T.shift();del('wb-d-'+x.d.id);del('wb-h-'+x.d.id);try{localStorage.setItem('wb-trash',JSON.stringify(T))}catch{}return true};
const set=(k,v,room=true)=>{if(store.isBig(k))return store.save(k,v);for(;;){try{localStorage.setItem(k,v);return true}catch{if(store.dropCopies()||room&&dropOldest())continue;toast('Browser storage is full: back up, then delete some notes');return false}}};
const del=k=>{if(store.isBig(k))return store.drop(k);try{localStorage.removeItem(k)}catch{}};
store.setErrorHandler(async e=>{if(e?.name==='QuotaExceededError'&&dropOldest())return true;savedUI('err');toast('Could not save: this device may be out of space. Back up your notes');return false});
const getJ=(k,d)=>{try{return JSON.parse(get(k))??d}catch{return d}};
const setJ=(k,v,room)=>set(k,JSON.stringify(v),room);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ex=(c,v=null)=>document.execCommand(c,false,v);
const count=s=>(s.match(/\S+/g)||[]).length;
const firstLine=s=>s.replace(/​/g,'').trim().split('\n')[0].trim().slice(0,60);
const nid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const txtToHtml=s=>s.replace(/\r/g,'').split('\n').map(l=>`<p>${esc(l)||'<br>'}</p>`).join('');
const ALIAS={js:'js',javascript:'js',ts:'js',typescript:'js',jsx:'js',tsx:'js',node:'js',py:'py',python:'py',python3:'py',java:'java',c:'c',cpp:'c','c++':'c',h:'c',hpp:'c',cc:'c',cs:'cs',csharp:'cs','c#':'cs',html:'html',xml:'html',svg:'html',htm:'html',vue:'html',css:'css',scss:'css',less:'css',json:'json',sql:'sql',mysql:'sql',postgres:'sql',sqlite:'sql',sh:'sh',bash:'sh',shell:'sh',zsh:'sh',console:'sh',terminal:'sh',text:'plain',txt:'plain',plain:'plain',diff:'diff',patch:'diff',mermaid:'mermaid',mindmap:'mindmap',plot:'plot',graph:'plot'};
const normLang=s=>ALIAS[(s||'').toLowerCase()]||'';
const EXN={js:'javascript',py:'python',java:'java',c:'cpp',cs:'csharp',html:'html',css:'css',json:'json',sql:'sql',sh:'bash',plain:'text',diff:'diff',mermaid:'mermaid',mindmap:'mindmap',plot:'plot'};
const okUrl=u=>/^(https?:|mailto:|#|\/)/i.test(u);
const plain=h=>h.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const plainBlocks=h=>plain(h.replace(/<\/(p|h\d|li|div|pre|blockquote|tr)>|<br\s*\/?>/gi,'\n'));

const I={menu:PanelLeft,find:Search,outline:TableOfContents,focus:Focus,hist:History,set:SlidersHorizontal,exp:Download,plus:Plus,x:X,up:ChevronUp,down:ChevronDown,mark:Highlighter,code:Code,link:Link,ul:List,ol:ListOrdered,task:ListChecks,quote:TextQuote,trash:Trash2,pin:Pin,cmd:Command,eye:Eye,undo:Undo2,redo:Redo2,kbd:KeyboardOff,help:CircleHelp,h1:Heading1,h2:Heading2,h3:Heading3,heading:Heading,bold:Bold,italic:Italic,strike:Strikethrough,sigma:Sigma,omega:Omega,slash:SquareSlash,dark:Moon,light:Sun,paper:BookOpen,ai:Sparkles,grip:GripVertical,chev:ChevronRight,mods:Blocks,lock:Lock};
const svg=n=>`<svg class="lc" viewBox="0 0 24 24" aria-hidden="true">${(n||[]).map(([t,a])=>`<${t} ${Object.entries(a).map(([k,v])=>`${k}="${v}"`).join(' ')}/>`).join('')}</svg>`;
document.querySelectorAll('[data-i]').forEach(b=>{if(I[b.dataset.i])b.innerHTML=svg(I[b.dataset.i])});

// ---------- Markdown in ----------
let FN={};
const fnHtml=t=>`<sup class="fn" contenteditable="false" data-fn="${esc(t)}"></sup>`;
const inl=s=>{
  const T=[];
  s=s.replace(/\\([\\`*_{}\[\]()#+\-.!|=~$>])|`([^`]+)`|\$(?!\s)([^$\n]+?)(?<!\s)\$|\[\^([^\]\s]+)\]/g,(m,e,c,t,f)=>(T.push(f!=null?(Object.hasOwn(FN,f)?fnHtml(FN[f]):esc(m)):e!=null?esc(e):c!=null?`<code>${esc(c)}</code>`:`<span class="math" contenteditable="false" data-tex="${esc(t)}"></span>`),`\u0001${T.length-1}\u0001`));
  s=esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/__(.+?)__/g,'<b>$1</b>').replace(/~~(.+?)~~/g,'<strike>$1</strike>').replace(/==(.+?)==/g,'<mark>$1</mark>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*/g,'$1<i>$2</i>').replace(/(^|\W)_([^_\s][^_]*?)_(?=\W|$)/g,'$1<i>$2</i>')
    .replace(/!\[([^\]|]*)(?:\|(\d+))?\]\(images\/([\w-]+\.(?:png|jpg|gif))\)/g,(m,t,w,id)=>`<img data-img="${id}" alt="${t}"${w?` data-w="${w}"`:''}>`).replace(/!(?=\[[^\]]+\]\()/g,'')
    .replace(/\[\[([^\[\]|\n]+)\]\]/g,(m,t)=>`<a class="nl" contenteditable="false">${t.trim()}</a>`)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(m,t,u)=>okUrl(u)?`<a href="${u}">${t}</a>`:m);
  return s.replace(/\u0001(\d+)\u0001/g,(m,i)=>T[i]);
};
const CALL={note:'Note',tip:'Tip',important:'Important',warning:'Warning'};
const TOC='<div class="toc" data-toc="" contenteditable="false"></div>';
const mdToHtml=src=>{
  FN={};let code=false;
  const lines=src.replace(/\r/g,'').split('\n').filter(l=>{if(/^\s*```/.test(l))code=!code;const m=!code&&l.match(/^\[\^([^\]\s]+)\]:\s*(.*)$/);if(m)FN[m[1]]=m[2];return !m}),out=[],L=[];
  const shut=()=>out.push(L.pop().k==='ol'?'</ol>':'</ul>'),close=()=>{while(L.length)shut()};
  const open=(k,line)=>{
    const n=line.match(/^\s*/)[0].replace(/\t/g,'    ').length;
    while(L.length>1&&n<L[L.length-1].n)shut();
    const top=L[L.length-1],deeper=top&&n>top.n+1;
    if(top&&!deeper&&top.k!==k)shut();
    if(!L.length||deeper||top.k!==k){out.push(k==='task'?'<ul class="task">':`<${k}>`);L.push({k,n})}
  };
  let colMeta='';
  const row=l=>l.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(c=>inl(c.trim().replace(/\\\|/g,'|')));
  for(let i=0;i<lines.length;i++){
    const line=lines[i];let m;
    if(/^\s*```/.test(line)){close();const lg=normLang(line.replace(/^\s*```/,'').trim()),buf=[];while(++i<lines.length&&!/^\s*```/.test(lines[i]))buf.push(lines[i]);out.push(`<pre${lg?` data-lang="${lg}"`:''}>${esc(buf.join('\n'))||'<br>'}</pre>`)}
    else if(m=line.match(/^\s*<!-- cols: (.*) -->\s*$/)){close();colMeta=m[1]}
    else if(/^\s*\|/.test(line)){close();const rows=[];while(i<lines.length&&/^\s*\|/.test(lines[i]))rows.push(lines[i++]);i--;
      const sep=/^\s*\|?\s*:?-{2,}/,cols=rows[1]&&sep.test(rows[1])?rows[1].trim().replace(/^\||\|$/g,'').split('|').map(c=>{const x=c.trim();return x.endsWith(':')?{a:x.startsWith(':')?'c':'r'}:{}}):[];
      if(colMeta){try{JSON.parse(colMeta).forEach((c,i)=>{if(cols[i]&&c&&COLT[c.t])Object.assign(cols[i],{t:c.t},Array.isArray(c.o)?{o:c.o.map(String)}:{})})}catch{}colMeta=''}
      const [h,...rest]=rows.filter(r=>!sep.test(r)).map(row),meta=colAttr(cols);
      out.push(`<table${meta?` data-cols="${esc(meta)}"`:''}><thead><tr>${h.map(c=>`<th>${c||'<br>'}</th>`).join('')}</tr></thead><tbody>${rest.map(r=>`<tr>${r.map(c=>`<td>${c||'<br>'}</td>`).join('')}</tr>`).join('')}</tbody></table>`)}
    else if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)){close();out.push('<hr>')}
    else if(m=line.match(/^(#{1,6})\s+(.*)/)){close();const n=Math.min(3,m[1].length);out.push(`<h${n}>${inl(m[2])||'<br>'}</h${n}>`)}
    else if(m=line.match(/^\s*[-*+]\s+\[([ xX])\]\s*(.*)/)){open('task',line);out.push(`<li data-checked="${m[1]!==' '}">${inl(m[2])||'<br>'}</li>`)}
    else if(m=line.match(/^\s*[-*+]\s+(.*)/)){open('ul',line);out.push(`<li>${inl(m[1])||'<br>'}</li>`)}
    else if(m=line.match(/^\s*\d+[.)]\s+(.*)/)){open('ol',line);out.push(`<li>${inl(m[1])||'<br>'}</li>`)}
    else if(/^>/.test(line)){close();const q=[];while(i<lines.length&&/^>/.test(lines[i]))q.push(lines[i++].replace(/^>\s?/,''));i--;
      const c=q[0].match(/^\[!(\w+)\]\s*(.*)/),k=c&&CALL[c[1].toLowerCase()]?c[1].toLowerCase():'';if(k){q.shift();if(c[2])q.unshift(c[2])}
      out.push(`<blockquote${k?` data-callout="${k}"`:''}>${q.map(inl).join('<br>')||'<br>'}</blockquote>`)}
    else if((m=line.match(/^\s*<details( open)?>\s*(?:<summary>(.*)<\/summary>)?\s*$/))&&(()=>{let d=0;for(let j=i;j<lines.length;j++){if(/^\s*<details/.test(lines[j]))d++;if(/<\/details>\s*$/.test(lines[j])&&!--d)return m.end=j}return 0})()){
      close();const body=lines.slice(i+1,m.end);let t=m[2];if(t==null){const s=(body[0]||'').match(/^\s*<summary>(.*)<\/summary>\s*$/);t=s?(body.shift(),s[1]):'Details'}
      while(body.length&&!body[0].trim())body.shift();while(body.length&&!body.at(-1).trim())body.pop();
      out.push(`<div class="tog"${m[1]?' data-open="1"':''}><p>${inl(t)||'<br>'}</p>${body.length?mdToHtml(body.join('\n')):'<p><br></p>'}</div>`);i=m.end}
    else if(/^\s*\[TOC\]\s*$/i.test(line)){close();out.push(TOC)}
    else if(m=line.match(/^\s*!\[\[([^\[\]|]+)\]\]\s*$/)){close();out.push(`<div class="emb" contenteditable="false" data-embed="${esc(m[1].trim())}"></div>`)}
    else if(!line.trim()){let j=i+1;while(j<lines.length&&!lines[j].trim())j++;const nx=lines[j]||'';
      const k=/^\s*[-*+]\s+\[[ xX]\]/.test(nx)?'task':/^\s*[-*+]\s/.test(nx)?'ul':/^\s*\d+[.)]\s/.test(nx)?'ol':null;if(!k||(L[0]?.k!==k&&!/^\s{2,}/.test(nx)))close()}
    else{close();out.push(`<p>${inl(line)}</p>`)}
  }
  close();return out.join('');
};

// ---------- Markdown out ----------
// file: also keep what Markdown can't express (column types), as an HTML comment
const toMd=(rootEl,{file=false,names}={})=>{
  const notes=[];
  const il=n=>[...n.childNodes].map(c=>{
    if(c.nodeType===3)return c.textContent.replace(/ /g,' ').replace(/​/g,'');
    if(c.nodeType!==1)return '';
    if(c.classList.contains('math'))return '$'+c.dataset.tex+'$';
    if(c.classList.contains('fn')){notes.push(c.dataset.fn);return `[^${notes.length}]`}
    if(c.classList.contains('pv'))return '';
    if(c.dataset.img)return file?`![${c.alt}${c.dataset.w?'|'+c.dataset.w:''}](images/${c.dataset.img})`:`[Image${c.alt?': '+c.alt:''}]`;
    const t=c.tagName;
    if(t==='BR')return '\n';if(t==='HR')return '\n\n---\n\n';if(t==='UL'||t==='OL')return '';
    const x=il(c);if(!x.trim())return x;
    if(t==='B'||t==='STRONG')return `**${x}**`;
    if(t==='I'||t==='EM')return `*${x}*`;
    if(t==='S'||t==='STRIKE'||t==='DEL')return `~~${x}~~`;
    if(t==='MARK')return `==${x}==`;
    if(t==='CODE')return '`'+x+'`';
    if(c.classList.contains('nl')){const id=c.dataset.note||'',d=doc(id);return `[[${(names?.get(id)||(d?titleOf(d):x)).replace(/[[\]|]/g,'')}]]`}
    if(t==='A')return `[${x}](${c.getAttribute('href')||''})`;
    return x;
  }).join('');
  const list=(el,d)=>{let i=0;const task=el.classList.contains('task');return [...el.children].map(c=>{
    if(c.tagName==='UL'||c.tagName==='OL')return list(c,d+1);
    if(c.tagName!=='LI')return '';
    const pre='  '.repeat(d)+(el.tagName==='OL'?`${++i}. `:'- ')+(task?(c.dataset.checked==='true'?'[x] ':'[ ] '):'');
    const subs=[...c.children].filter(s=>s.tagName==='UL'||s.tagName==='OL').map(s=>'\n'+list(s,d+1)).join('');
    return pre+il(c).trim().replace(/\n/g,' ')+subs;
  }).filter(Boolean).join('\n')};
  const block=el=>{
    if(el.nodeType===3)return el.textContent.replace(/​/g,'').trim();
    if(el.nodeType!==1)return '';
    const t=el.tagName;
    if(/^H[1-6]$/.test(t))return '#'.repeat(Math.min(3,+t[1]))+' '+il(el).trim();
    if(t==='UL'||t==='OL')return list(el,0);
    if(t==='HR')return '---';
    if(t==='PRE')return '```'+(EXN[el.dataset.lang]||'')+'\n'+codeText(el)+'\n```';
    if(t==='TABLE'){const rows=[...el.rows].map(r=>'| '+[...r.cells].map(c=>il(c).trim().replace(/\n/g,' ').replace(/\|/g,'\\|')).join(' | ')+' |');
      const cols=colsOf(el);
      if(rows.length)rows.splice(1,0,'| '+cols.map(c=>c.a==='c'?':---:':c.a==='r'?'---:':'---').join(' | ')+' |');
      if(file&&cols.some(c=>c.t))rows.unshift(`<!-- cols: ${JSON.stringify(cols.map(({t,o})=>({t,o}))).replace(/>/g,'\\u003e')} -->`);
      return rows.join('\n')}
    if(t==='BLOCKQUOTE'){const nested=[...el.children].some(c=>/^(P|DIV|H\d|UL|OL|PRE|TABLE)$/.test(c.tagName));
      if(el.dataset.callout)return `> [!${el.dataset.callout.toUpperCase()}]\n`+il(el).trim().split('\n').map(l=>'> '+l).join('\n');
      return (nested?[...el.childNodes].map(block).filter(s=>s.trim()).join('\n\n'):il(el).trim()).split('\n').map(l=>'> '+l).join('\n')}
    if('toc' in el.dataset)return file?'[TOC]':'';
    if(el.classList.contains('pv'))return '';
    if(el.classList.contains('emb'))return `![[${el.dataset.embed}]]`;
    if(el.classList.contains('tog')){const [h,...rest]=el.childNodes;return `<details${el.dataset.open?' open':''}>\n<summary>${h?il(h.nodeType===1?h:el).trim().replace(/\n/g,' '):''}</summary>\n\n${rest.map(block).filter(s=>s.trim()).join('\n\n')}\n\n</details>`}
    if(t==='DIV'&&el.querySelector('p,h1,h2,h3,ul,ol,pre,table,blockquote'))return [...el.childNodes].map(block).filter(s=>s.trim()).join('\n\n');
    return il(el).replace(/\n+$/,'');
  };
  const out=[...rootEl.childNodes].map(block).filter(s=>s.trim()).join('\n\n')+'\n';
  return out+(notes.length?'\n'+notes.map((t,i)=>`[^${i+1}]: ${t.replace(/\s+/g,' ')}`).join('\n')+'\n':'');
};

// ---------- table columns: alignment (a: c|r), type (t) and select options (o), kept in data-cols ----------
const COLT={check:'Checkbox',select:'Select',date:'Date'};
const colAttr=cols=>cols.some(c=>c&&(c.t||c.a))?JSON.stringify(cols):'';
const colsOf=t=>{let c=[];try{c=JSON.parse(t.dataset.cols||'[]')}catch{}return Array.from({length:Math.max(0,...[...t.rows].map(r=>r.cells.length))},(_,i)=>c[i]||{})};
const setCols=(t,cols)=>{const v=colAttr(cols);if(v)t.dataset.cols=v;else delete t.dataset.cols;syncTable(t)};
const bodyRows=t=>[...t.rows].slice(t.tHead?t.tHead.rows.length:1);
const cellText=c=>(c?.textContent||'').replace(/\u200b/g,'').trim();
const setCell=(c,v)=>{if(v)c.textContent=v;else c.innerHTML='<br>'};
const optsOf=(t,i)=>[...new Set([...(colsOf(t)[i]?.o||[]),...bodyRows(t).map(r=>cellText(r.cells[i])).filter(Boolean)])];
const syncTable=t=>{
  if(!t.dataset.cols&&!t.querySelector('[data-a],[data-t]'))return;
  const cols=colsOf(t),rows=bodyRows(t),opts=cols.map((c,i)=>c.t==='select'?optsOf(t,i):null);
  for(const r of t.rows){const body=rows.includes(r);[...r.cells].forEach((c,i)=>{
    const k=cols[i]||{},ty=body?k.t:null;
    setA(c,'a',k.a||null);setA(c,'t',ty||null);
    if(ty==='check'&&!/^[☑☐]$/.test(cellText(c)))c.textContent=/^(x|yes|true|✓|✔)$/i.test(cellText(c))?'☑':'☐';
    const o=ty==='select'?opts[i].indexOf(cellText(c)):-1;setA(c,'c',o<0?null:String(o%6));
  })}
};

// ---------- maths (KaTeX, loaded on demand) ----------
const renderMath=(r=ed)=>{
  if(on('images')&&r.querySelector('img[data-img]:not([src])'))need('images').then(m=>m.hydrate(r),()=>{});
  const ms=r.querySelectorAll('.math');if(!ms.length)return;
  const raw=m=>m.textContent='$'+m.dataset.tex+'$';
  if(!on('maths')){ms.forEach(raw);offer('maths');return}
  if(MX.maths){ms.forEach(m=>{try{MX.maths.render(m,m.dataset.tex||'')}catch{raw(m)}});return}
  ms.forEach(m=>{if(!m.firstChild)raw(m)});
  need('maths').then(()=>renderMath(r),()=>{});
};
const cleanClone=(src=ed)=>{
  const c=src.cloneNode(true);c.querySelectorAll('.pv').forEach(n=>n.remove());
  c.querySelectorAll('.fh,.ans,.rev').forEach(n=>{n.classList.remove('fh','ans','rev');if(!n.classList.length)n.removeAttribute('class')});
  c.querySelectorAll('[data-badge],[data-st],[data-ln]').forEach(n=>{n.removeAttribute('data-badge');n.removeAttribute('data-st');n.removeAttribute('data-ln')});
  c.querySelectorAll('img[data-img]').forEach(n=>n.removeAttribute('src'));c.querySelectorAll('[data-toc]').forEach(n=>n.textContent='');
  return c;
};
const serialize=()=>{const c=cleanClone();c.querySelectorAll('.math').forEach(m=>m.textContent='');return c.innerHTML.replace(/​/g,'')};
// exports have no hover text, so footnotes go in a list at the end
const withNotes=c=>{const f=c.querySelectorAll('.fn');if(f.length){const h=document.createElement('hr'),o=document.createElement('ol');f.forEach(s=>{const l=document.createElement('li');l.textContent=s.dataset.fn;o.append(l)});c.append(h,o)}return c};
const syncNotes=()=>{const f=ed.querySelectorAll('.fn');f.forEach((s,i)=>{const t=String(i+1);if(s.textContent!==t)s.textContent=t;s.title=s.dataset.fn});const h=[...f].map(s=>`<li>${esc(s.dataset.fn)}</li>`).join('');if($('fns').innerHTML!==h)$('fns').innerHTML=h;$('fns').hidden=!h};
const textOf=()=>{const c=withNotes(cleanClone());c.removeAttribute('id');c.removeAttribute('contenteditable');c.querySelectorAll('.math').forEach(m=>m.textContent='$'+m.dataset.tex+'$');c.style.cssText='position:fixed;left:-9999px;top:0;width:700px;white-space:pre-wrap';document.body.append(c);const t=c.innerText.replace(/​/g,'');c.remove();return t};

// ---------- settings ----------
const FONTS={round:'var(--ui)',serif:'Charter,"Iowan Old Style",Georgia,"Times New Roman",serif',sans:'system-ui,"Segoe UI",Roboto,Helvetica,Arial,sans-serif',mono:'ui-monospace,"Cascadia Code",Menlo,Consolas,monospace'};
const S=Object.assign({size:18,width:780,font:'round',lh:1.75,pg:.6,goal:0,sound:false,side:innerWidth>900,ol:false,spell:true,lang:'en-GB',smart:true,auto:true,type:false,sent:false},getJ('wb-set',{}));
const saveSet=()=>setJ('wb-set',S);
const applySet=()=>{
  const p=(k,v)=>root.style.setProperty(k,v);
  p('--fs',S.size+'px');p('--w',S.width+'px');p('--ff',FONTS[S.font]||FONTS.round);p('--lh',S.lh);p('--pg',S.pg+'em');
  $('sSize').value=S.size;$('oSize').textContent=S.size+'px';$('sWidth').value=S.width;$('oWidth').textContent=S.width+'px';
  $('sLh').value=S.lh;$('oLh').textContent=(+S.lh).toFixed(2);$('sPg').value=S.pg;$('oPg').textContent=(+S.pg).toFixed(1);
  $('sFont').value=S.font;$('sGoal').value=S.goal||'';$('sSound').checked=!!S.sound;$('sSpell').checked=!!S.spell;$('sLang').value=S.lang;$('sSmart').checked=!!S.smart;$('sAuto').checked=!!S.auto;$('sType').checked=!!S.type;$('sSent').checked=!!S.sent;
  ed.spellcheck=!!S.spell;ed.lang=S.lang;
};
const bindSet=(id,k,f=v=>v)=>$(id).addEventListener('input',e=>{const t=e.target;S[k]=f(t.type==='checkbox'?t.checked:t.value);applySet();saveSet();if(k==='goal')stats()});
bindSet('sSize','size',Number);bindSet('sWidth','width',Number);bindSet('sLh','lh',Number);bindSet('sPg','pg',Number);bindSet('sFont','font');
bindSet('sGoal','goal',v=>Math.max(0,parseInt(v)||0));bindSet('sSound','sound');bindSet('sSpell','spell');bindSet('sLang','lang');bindSet('sSmart','smart');bindSet('sAuto','auto');bindSet('sType','type');bindSet('sSent','sent');

// ---------- modules: optional features, listed in modules/registry.js ----------
// PICK holds only the user's own choices, so everything else follows the registry's defaults
const PICK=getJ('wb-mods',null)??(()=>{
  const p={};getJ('wb-mods-off',[]).forEach(k=>p[k]=false);
  // people who already have notes keep Maths, so their equations don't turn into LaTeX source
  if(['wb-index','writebox-dark-html','writebox-dark'].some(k=>get(k)!==null))p.maths??=true;
  if(setJ('wb-mods',p))del('wb-mods-off');
  return p;
})();
const HK={load:[],save:[],refresh:[],mods:[]},hook=(n,f)=>HK[n].push(f),emit=n=>HK[n].forEach(f=>{try{f()}catch(e){console.error(e)}});
const MX={},MODK=Object.keys(MODS),on=k=>PICK[k]??!MODS[k].off;
const need=async k=>{if(MX[k])return MX[k];const m=await MODS[k].load();if(!MX[k]){MX[k]=m;m.init?.(api)}return m};
// a module lists its commands in the registry, or builds them itself once loaded
const call=(k,f,...a)=>need(k).then(m=>m[f](...a)).catch(e=>{console.error(e);toast(`${MODS[k].n} could not start`)});
const modCommands=()=>MODK.filter(on).flatMap(k=>MX[k]?.commands?.()||(MODS[k].cmds||[]).map(([t,h,f])=>[t,h,()=>call(k,f)]));
// Tells the service worker which module files to keep for offline use.
const syncOffline=()=>{if(import.meta.env.PROD)navigator.serviceWorker?.ready.then(r=>r.active?.postMessage({type:'modules',off:MODK.filter(k=>!on(k)),all:MODK,vendor:MODK.filter(k=>!on(k)&&MODS[k].vendor).map(k=>MODS[k].vendor)}))};
const applyMods=async()=>{
  document.querySelectorAll('[data-mod]').forEach(e=>e.hidden=!on(e.dataset.mod));
  $('modsN').textContent=MODK.filter(on).length;
  await Promise.all(MODK.filter(k=>MODS[k].eager&&on(k)).map(k=>need(k).catch(()=>{})));
  refresh();renderMath();renderOutline();renderList();emit('mods');syncOffline();
};
const setMod=async(k,v)=>{
  if(v){try{await need(k)}catch{toast(`Could not download ${MODS[k].n}. Check your connection`);return false}}
  if(v===!MODS[k].off)delete PICK[k];else PICK[k]=v;
  setJ('wb-mods',PICK);
  if(k==='links'&&!v)MX.links?.clear();
  if(k==='exam'&&!v){if(B.classList.contains('quiz'))toggleQuiz(false);MX.exam?.clear(ed,setA)}
  await applyMods();return true;
};
// Suggests a module when a note needs one that is off. Once each per visit, and never over another message.
const offered=new Set();
const offer=(k,force)=>{
  if(on(k)||offered.has(k)&&!force)return;offered.add(k);
  const show=()=>{if(on(k))return;if(!force&&toastEl.classList.contains('on'))return setTimeout(show,1000);toast(`${MODS[k].n} is turned off`,{label:'Turn on',fn:async()=>{if(await setMod(k,true))toast(`${MODS[k].n} is on`)}})};
  show();
};
const sizeOf=m=>m.kb<5?'under 5 KB':m.kb<1000?`about ${m.kb} KB`:`about ${Math.round(m.kb/1000)} MB`;
const modRow=(id,n,d,v,{icon,tag='',dis=false}={})=>`<label class="mod${v?' on':''}"><i class="mi">${icon?svg(icon):''}</i><span><b>${esc(n)}</b><small>${esc(d)}</small>${tag}</span><em aria-hidden="true">${v?'On':'Off'}</em><input type="checkbox" role="switch" data-k="${id}"${v?' checked':''}${dis?' disabled':''}></label>`;
const modCount=()=>{$('modC').textContent=`${MODK.filter(on).length} of ${MODK.length} on`;$('modR').disabled=MODK.every(k=>on(k)===!MODS[k].off)};
const renderMods=()=>{
  $('modL').innerHTML=Object.entries(CATS).map(([c,t])=>{
    const l=MODK.filter(k=>MODS[k].cat===c);
    return l.length?`<section><h3>${esc(t)}</h3>${l.map(k=>modRow(k,MODS[k].n,MODS[k].d,on(k),{icon:MODS[k].i,tag:`<u${MODS[k].off?' class="hv"':''}>${MODS[k].off?'Heavy · ':''}${sizeOf(MODS[k])}</u>`})).join('')}</section>`:''}).join('');
  modCount();
};
const renderAnalytics=()=>{
  const dis=analyticsBlockedByBrowser,a=analyticsEnabled();
  $('modA').innerHTML=modRow('@analytics','Usage analytics (Amplitude)','Which buttons and pages are used. Never your notes. About 140 KB',a,{dis})+modRow('@replay','Session recording','Replays clicks with all text hidden. Needs usage analytics. About 95 KB',a&&replayEnabled(),{dis:dis||!a})+(dis?'<p class="muted">Off because your browser asks sites not to track you.</p>':'');
};
const openMods=()=>{closePops();renderMods();renderAnalytics();if(!$('mods').open)$('mods').showModal()};
const paintMod=(el,v)=>{el.checked=v;const r=el.closest('.mod');r.classList.toggle('on',v);r.querySelector('em').textContent=v?'On':'Off'};
$('mods').addEventListener('change',async e=>{
  const el=e.target,k=el.dataset.k,v=el.checked;
  if(k==='@analytics'){setAnalyticsEnabled(v);renderAnalytics();$('modA').querySelector('input').focus()}
  else if(k==='@replay'){setReplayEnabled(v);paintMod(el,v)}
  else if(MODS[k]){
    const row=el.closest('.mod');row.classList.add('busy');row.querySelector('em').textContent='Loading';
    await setMod(k,v);row.classList.remove('busy');paintMod(el,on(k));modCount();
  }
});
$('modR').onclick=async()=>{for(const k of MODK)if(on(k)!==!MODS[k].off)await setMod(k,!MODS[k].off);renderMods()};
$('mods').addEventListener('click',e=>{if(e.target===$('mods'))$('mods').close()});
$('mClose').onclick=()=>$('mods').close();$('modsBtn').onclick=$('modsBtn2').onclick=openMods;

// theme
const meta=document.querySelector('meta[name=theme-color]'),THEMES=['dark','light','paper'];
let themePref=get('writebox-theme','system');
const sysT=()=>matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
const applyTheme=p=>{themePref=p;set('writebox-theme',p);const t=p==='system'?sysT():p;root.dataset.theme=t;$('themeBtn').innerHTML=svg(I[t]);$('sTheme').value=p;$('themeBtn').title=`Theme: ${p==='system'?'system ('+t+')':t}. Click to switch`;if(loaded)refreshSoon();requestAnimationFrame(()=>meta.content=getComputedStyle(root).getPropertyValue('--bg').trim())};
$('themeBtn').onclick=()=>{const t=THEMES[(THEMES.indexOf(root.dataset.theme)+1)%3];applyTheme(t);toast('Theme: '+t[0].toUpperCase()+t.slice(1))};
$('sTheme').onchange=e=>applyTheme(e.target.value);
matchMedia('(prefers-color-scheme: light)').addEventListener?.('change',()=>{if(themePref==='system')applyTheme('system')});

// ---------- in-page dialogs ----------
const dlg=$('dlg');
const ask=({type='text',title,text='',input=false,value='',ok='OK',danger=false,list=[],placeholder='',cancel=true})=>new Promise(res=>{
  $('dT').textContent=title;$('dX').textContent=text;$('dX').hidden=!text;
  const di=$('dI');di.hidden=!input;di.type=type;di.value=value;di.placeholder=placeholder;
  $('dL').innerHTML=list.map(x=>`<option value="${esc(x)}">`).join('');
  $('dO').textContent=ok;$('dO').classList.toggle('danger',danger);$('dO').classList.toggle('pri',!danger);$('dC').hidden=!cancel;
  let done=false;const fin=v=>{if(done)return;done=true;dlg.close();res(v)};
  $('dlgF').onsubmit=e=>{e.preventDefault();fin(input?di.value:true)};
  $('dC').onclick=()=>fin(null);dlg.oncancel=e=>{e.preventDefault();fin(null)};dlg.onclick=e=>{if(e.target===dlg)fin(null)};
  dlg.showModal();if(input){di.focus();di.select()}else $('dO').focus();
});

// one dialog shared by every module's own screen
const view=async(title,render,{wide=false,onclose}={})=>{
  const d=$('mp'),same=d.open&&$('mpT').textContent===title,b=$('mpB').cloneNode(false);
  if(!same){d.dataset.x='';viewEnd?.();viewEnd=null}
  viewEnd=onclose||viewEnd;closePops();$('mpT').textContent=title;d.classList.toggle('wide',wide);
  $('mpB').replaceWith(b);if(!d.open)d.showModal();await render(b);return b;
};
let viewEnd=null;
$('mp').addEventListener('close',()=>{viewEnd?.();viewEnd=null;$('mpB').replaceChildren()});
$('mp').addEventListener('click',e=>{if(e.target===$('mp')||e.target.closest('#mpX'))$('mp').close()});

// ---------- selection helpers ----------
const sel=()=>getSelection();
const inEd=()=>{const s=sel();return s.rangeCount&&ed.contains(s.anchorNode)};
const up=tag=>{let n=sel().anchorNode;while(n&&n!==ed){if(n.nodeType===1&&n.tagName===tag)return n;n=n.parentNode}return null};
const blockEl=()=>{let n=sel().anchorNode;while(n&&n!==ed){if(n.nodeType===1&&/^(P|H1|H2|H3|LI|BLOCKQUOTE|DIV|PRE|TD|TH)$/.test(n.tagName))return n;n=n.parentNode}return null};
const selectNode=(n,contents)=>{const r=document.createRange();contents?r.selectNodeContents(n):r.selectNode(n);const s=sel();s.removeAllRanges();s.addRange(r);return r};
const caretTo=(n,end=true)=>{const r=document.createRange();r.selectNodeContents(n);r.collapse(!end);const s=sel();s.removeAllRanges();s.addRange(r)};
const keepSel=()=>inEd()?sel().getRangeAt(0).cloneRange():null;
const restoreSel=r=>{ed.focus({preventScroll:true});if(r&&ed.contains(r.startContainer)){const s=sel();s.removeAllRanges();s.addRange(r)}};
const pathOf=(n,o)=>{const p=[];while(n&&n!==ed){if(!n.parentNode)return null;p.unshift([...n.parentNode.childNodes].indexOf(n));n=n.parentNode}return n===ed?{p,o}:null};
const caretPath=()=>{const s=sel();if(!s.rangeCount||!inEd())return null;const a=pathOf(s.anchorNode,s.anchorOffset),f=pathOf(s.focusNode,s.focusOffset);return a&&f?[a,f]:null};
const nodeAt=p=>{let n=ed;for(const i of p){n=n.childNodes[i];if(!n)return null}return n};
const setCaret=c=>{if(!c)return false;const a=nodeAt(c[0].p),f=nodeAt(c[1].p);try{if(a&&f){sel().setBaseAndExtent(a,Math.min(c[0].o,a.length??a.childNodes.length),f,Math.min(c[1].o,f.length??f.childNodes.length));return true}}catch{}return false};

// ---------- undo layer for script edits ----------
let nat=0;const U=[],R=[];
const snapU=()=>({h:ed.innerHTML,c:caretPath(),n:nat});
const manual=fn=>{
  const u=snapU();U.push(u);if(U.length>60)U.shift();R.length=0;
  const done=()=>{if(ed.innerHTML===u.h){const k=U.lastIndexOf(u);if(k>=0)U.splice(k,1)}u.n=nat};
  const r=fn();if(r&&r.then)r.then(done,done);else done();return u;
};
const restoreU=x=>{ed.innerHTML=x.h;ed.focus({preventScroll:true});setCaret(x.c);fix();renderMath();refreshSoon();schedule()};
const doUndo=()=>{if(U.length&&U[U.length-1].n===nat){const x=U.pop();R.push(snapU());restoreU(x)}else ex('undo')};
const doRedo=()=>{if(R.length&&R[R.length-1].n===nat){const x=R.pop();U.push(snapU());restoreU(x)}else ex('redo')};

// ---------- documents ----------
let idx=getJ('wb-index',null),cur=null,dirty=false,saveT,loaded=false,lastCaret=null;
const P=getJ('wb-pos',{});
const doc=(id=cur)=>idx.find(d=>d.id===id);
const titleOf=d=>d.name||d.first||'Untitled';
const fmt=t=>{const d=new Date(t),n=new Date();return d.toDateString()===n.toDateString()?d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString([],{day:'numeric',month:'short',year:d.getFullYear()===n.getFullYear()?undefined:'numeric'})};
const normF=s=>(s||'').split('/').map(x=>x.trim()).filter(Boolean).join('/');
const FOLD=new Set(getJ('wb-fold',[]));
const inTrash=id=>getJ('wb-trash',[]).some(x=>x.d.id===id);
// titles are compared without the characters file names and links can't hold
const linkKey=s=>s.replace(/[\\/:*?"<>|[\]]/g,'').replace(/\s+/g,' ').trim().slice(0,120).toLowerCase();
const findNote=t=>{const k=linkKey(t),s=[...idx].sort((a,b)=>b.updated-a.updated);return s.find(d=>d.folder&&linkKey(d.folder+'/'+titleOf(d))===k)||s.find(d=>linkKey(titleOf(d))===k)||s.find(d=>linkKey(titleOf(d)).slice(0,60)===k.slice(0,60))};
const visible=d=>!on('spaces')||(d.ws||'')===get('wb-ws-cur','');
const folders=()=>[...new Set(idx.filter(visible).map(d=>d.folder).filter(Boolean))].sort((a,b)=>a.localeCompare(b));

const renderList=()=>{
  const q=$('q').value.trim().toLowerCase(),sorted=idx.filter(visible).sort((a,b)=>b.updated-a.updated);
  const row=d=>`<div class="doc${d.id===cur?' on':''}" draggable="true" data-id="${esc(d.id)}"><button class="dt"><span>${d.enc?svg(I.lock):''}${esc(titleOf(d))}</span><small>${esc(fmt(d.updated))}${q&&d.folder?' · '+esc(d.folder):''}</small></button><button class="ib sm${d.pin?' on':''}" data-pin title="${d.pin?'Unpin':'Pin to top'}">${svg(I.pin)}</button><button class="ib sm" data-del title="Delete note">${svg(I.trash)}</button></div>`;
  const grp=t=>`<div class="grp" data-f="">${esc(t)}</div>`;
  let h='';
  const L=on('links')&&MX.links;if(L)L.tagBar();
  if(L&&/^#\S+$/.test(q)){const l=sorted.filter(d=>L.hasTag(d,q.slice(1)));h=(l.length?l:sorted.filter(d=>L.anyTag(d,q.slice(1)))).map(row).join('')||'<p class="hint">No notes with this tag</p>'}
  else if(q){const hit=sorted.filter(d=>titleOf(d).toLowerCase().includes(q)||(d.folder||'').toLowerCase().includes(q)||plain(get('wb-d-'+d.id,'')).toLowerCase().includes(q)),F=on('search')&&q.length>1&&MX.search;h=(F?F.find(q,hit,sorted):hit).map(row).join('')||'<p class="hint">No matching notes</p>'}
  else{
    const pins=sorted.filter(d=>d.pin),fs=folders(),rest=sorted.filter(d=>!d.pin&&!d.folder);
    if(pins.length)h+=grp('Pinned')+pins.map(row).join('');
    const tree=(base,depth)=>{
      const kids=[...new Set(fs.filter(f=>!base||f.startsWith(base+'/')).map(f=>f.slice(base?base.length+1:0).split('/')[0]))].sort((a,b)=>a.localeCompare(b));
      return kids.map(k=>{
        const p=base?base+'/'+k:k,all=sorted.filter(d=>!d.pin&&(d.folder===p||d.folder.startsWith(p+'/')));if(!all.length)return '';
        const shut=FOLD.has(p);
        return `<div class="fld" style="--d:${depth}"><button class="grp" data-f="${esc(p)}" aria-expanded="${!shut}">${svg(I.chev)}<span>${esc(k)}</span>${shut?`<small>${all.length}</small>`:''}</button>${shut?'':all.filter(d=>d.folder===p).map(row).join('')+tree(p,depth+1)}</div>`}).join('')};
    h+=tree('',0);
    if(rest.length){if(pins.length||fs.length)h+=grp('Notes');h+=rest.map(row).join('')}
  }
  $('docs').innerHTML=h;
};
$('docs').onclick=e=>{
  const g=e.target.closest('button.grp');if(g){const f=g.dataset.f;if(!FOLD.delete(f))FOLD.add(f);setJ('wb-fold',[...FOLD]);renderList();return}
  const r=e.target.closest('.doc');if(!r)return;const id=r.dataset.id;
  if(e.target.closest('[data-del]'))return delDoc(id);
  if(e.target.closest('[data-pin]'))return togglePin(id);
  if(id!==cur)load(id);
  if(innerWidth<=900)toggleSide(false);
  ed.focus({preventScroll:true});
};
$('q').oninput=renderList;$('q').onfocus=()=>{if(on('search')&&!MX.search)call('search','ready')};
const moveTo=(d,f)=>{const was=d.folder;if(was===f)return;d.folder=f;setJ('wb-index',idx);titleUI();renderList();toast(f?`Moved to ${f}`:'Moved out of its folder',{label:'Undo',fn:()=>{d.folder=was;setJ('wb-index',idx);titleUI();renderList()}})};
{
  const el=$('docs'),TY='text/x-dfn-note',to=e=>{const g=e.target.closest('.grp');if(g)return [g,g.dataset.f];const r=e.target.closest('.doc'),d=r&&doc(r.dataset.id);return d&&!d.pin?[r,d.folder]:null};
  const off=()=>el.querySelectorAll('.over').forEach(x=>x.classList.remove('over'));
  el.addEventListener('dragstart',e=>{const r=e.target.closest?.('.doc');if(r){e.dataTransfer.setData(TY,r.dataset.id);e.dataTransfer.effectAllowed='move';el.classList.add('drag')}});
  el.addEventListener('dragover',e=>{if(!e.dataTransfer.types.includes(TY))return;off();const t=to(e);if(t){e.preventDefault();t[0].classList.add('over')}});
  el.addEventListener('drop',e=>{const id=e.dataTransfer.getData(TY),t=to(e);if(id&&t){e.preventDefault();const d=doc(id);if(d)moveTo(d,t[1])}});
  el.addEventListener('dragend',()=>{off();el.classList.remove('drag')});
}
const togglePin=(id=cur)=>{const d=doc(id);d.pin=!d.pin;setJ('wb-index',idx);renderList();toast(d.pin?'Pinned to top':'Unpinned')};

const snap=(h,force,id=cur)=>{
  if(!id)return;
  const k='wb-h-'+id,H=getJ(k,[]),last=H[H.length-1];
  if(last&&last.h===h)return;
  if(!force&&last&&Date.now()-last.t<180000)return;
  if(!h.replace(/<[^>]+>/g,'').trim()&&!last)return;
  H.push({t:Date.now(),h});while(H.length>40)H.shift();
  if(!setJ(k,H,false)){H.splice(0,10);setJ(k,H,false)}
};
const savedEl=$('saved');
const savedUI=st=>{savedEl.className=st;savedEl.textContent=st==='ok'?'✓ Saved':st==='err'?'Not saved':'Saving…'};
const saveNow=()=>{
  clearTimeout(saveT);
  if(!cur||!dirty)return;
  dirty=false;if(store.isLocked(cur))return;
  const h=serialize(),d=doc();
  const ok=set('wb-d-'+cur,h);d.updated=Date.now();d.first=d.enc?'':firstLine(ed.innerText);setJ('wb-index',idx);
  savedUI(ok?'ok':'err');protect();
  snap(h,false);renderList();renderOutline();titleUI();writeFile();emit('save');
};
// Firefox asks the user, so there it waits for the button in Storage and backups
const protect=()=>{if(get('wb-kept')||/Firefox/.test(navigator.userAgent))return;set('wb-kept','1');navigator.storage?.persist?.().catch(()=>{})};
const schedule=()=>{dirty=true;savedUI('busy');clearTimeout(saveT);saveT=setTimeout(saveNow,400)};
const savePos=()=>{if(!cur)return;P[cur]={s:Math.round(wrap.scrollTop),c:caretPath()||lastCaret};setJ('wb-pos',P)};
const titleUI=()=>{const d=doc();if(!d)return;$('title').value=d.name||'';$('title').placeholder=d.first||'Untitled';$('folderBtn').textContent=d.folder||'+ Folder';document.title=titleOf(d)+' · Distractfree Note'};

let recent=getJ('wb-recent',[]);
const load=id=>{
  if(loaded&&cur&&doc()){saveNow();snap(serialize(),true);savePos()}
  cur=id;set('wb-cur',id);U.length=0;R.length=0;lastCaret=null;
  const shut=store.isLocked(id);B.classList.toggle('locked',shut);ed.contentEditable=!shut;
  ed.innerHTML=get('wb-d-'+id,'');normalize();fix();renderMath();
  if(B.classList.contains('quiz'))toggleQuiz(false);
  titleUI();refresh();renderList();renderOutline();updLink();savedUI('ok');
  const p=P[id];wrap.scrollTop=p?.s||0;
  if(p?.c){ed.focus({preventScroll:true});setCaret(p.c);wrap.scrollTop=p.s||0}
  loaded=true;recent=[id,...recent.filter(x=>x!==id)].slice(0,30);setJ('wb-recent',recent);emit('load');
  if(B.classList.contains('finding'))search();
};
const addDoc=(html='',name='',folder='')=>{
  const id=nid();const ws=on('spaces')?get('wb-ws-cur',''):'';idx.push({id,name,folder,...(ws?{ws}:{}),pin:false,first:html?firstLine(plainBlocks(html)):'',updated:Date.now()});
  set('wb-d-'+id,html);setJ('wb-index',idx);return id;
};
const newDoc=(html='',name='',folder='')=>{saveNow();const id=addDoc(html,name,folder);load(id);ed.focus();return id};
// replaces a note's text from outside the editor, keeping the old text in its version history
const putDoc=(id,h)=>{
  const d=doc(id);if(!d)return;if(id===cur)saveNow();snap(get('wb-d-'+id,''),true,id);set('wb-d-'+id,h);d.updated=Date.now();d.first=d.enc?'':firstLine(plainBlocks(h));setJ('wb-index',idx);
  if(id===cur){dirty=false;loaded=false;load(id)}else renderList();
};
const delDoc=id=>{
  const d=doc(id);if(!d)return;
  if(id===cur)saveNow();
  setJ('wb-trash',[...getJ('wb-trash',[]),{d:{...d},t:Date.now()}]);
  idx=idx.filter(x=>x.id!==id);setJ('wb-index',idx);delete P[id];
  if(fhDoc===id){fh=null;fhDoc=null}
  if(id===cur){dirty=false;cur=null;if(idx.length)load([...idx].sort((a,b)=>b.updated-a.updated)[0].id);else newDoc()}
  else renderList();
  toast(`Moved "${titleOf(d)}" to the trash`,{label:'Undo',fn:()=>unTrash(id)});
};
const unTrash=id=>{
  const T=getJ('wb-trash',[]),x=T.find(x=>x.d.id===id);if(!x)return toast('That note is no longer in the trash');
  if(!doc(id))idx.push(x.d);setJ('wb-index',idx);setJ('wb-trash',T.filter(y=>y!==x));load(id);toast('Note restored');
};
// the note's text and versions stay under their own keys until it leaves the trash
const purge=gone=>{const T=getJ('wb-trash',[]),keep=T.filter(x=>!gone(x));if(keep.length===T.length)return;setJ('wb-trash',keep);T.filter(x=>!keep.includes(x)).forEach(({d})=>{if(!doc(d.id)){del('wb-d-'+d.id);del('wb-h-'+d.id)}})};
const renderTrash=()=>{
  const T=getJ('wb-trash',[]).reverse();$('trE').hidden=!T.length;
  $('trL').innerHTML=T.map(x=>`<div class="tr" data-id="${esc(x.d.id)}"><span><b>${esc(titleOf(x.d))}</b><small>${esc(x.d.folder?x.d.folder+' · ':'')}deleted ${esc(fmt(x.t))}, ${Math.max(1,30-Math.floor((Date.now()-x.t)/864e5))} days left</small></span><button class="pill" data-r>Restore</button><button class="ib sm" data-x title="Delete for good">${svg(I.trash)}</button></div>`).join('')||'<p class="muted">The trash is empty.</p>';
};
const openTrash=()=>{closePops();renderTrash();$('trash').showModal()};
$('trash').onclick=async e=>{
  if(e.target===$('trash')||e.target.closest('#trX')){$('trash').close();return}
  const id=e.target.closest('.tr')?.dataset.id;
  if(e.target.closest('[data-r]')){$('trash').close();unTrash(id)}
  else if(e.target.closest('[data-x]')){if(await ask({title:'Delete this note for good?',text:'This can’t be undone.',ok:'Delete',danger:true})){purge(x=>x.d.id===id);renderTrash()}}
  else if(e.target.closest('#trE')){if(await ask({title:'Empty the trash?',text:'Every note in it is deleted for good. This can’t be undone.',ok:'Empty trash',danger:true})){purge(()=>true);renderTrash()}}
};
$('trashBtn').onclick=openTrash;
const TPL={
  exam:`# Exam practice\n\n**Q1. (3 marks)**\n\nWrite the question here.\n\n**Q2. (4 marks)**\n\nWrite the question here.\n\n**Q3. (6 marks)**\n\nWrite the question here.\n`,
  rev:`# Topic\n\n## Key ideas\n\n- \n\n## Key terms\n\n| Term | Meaning |\n| --- | --- |\n|  |  |\n\n## Equations\n\n| Equation | Symbols and units |\n| --- | --- |\n|  |  |\n\n## Common mistakes\n\n- \n\n## Check yourself\n\n- [ ] \n`,
  prac:`# Practical: \n\n## Aim\n\nTo investigate how … affects …\n\n## Variables\n\n- Independent: \n- Dependent: \n- Control: \n\n## Equipment\n\n- \n\n## Method\n\n1. \n\n## Risk assessment\n\n| Hazard | Risk | Precaution |\n| --- | --- | --- |\n|  |  |  |\n\n## Results\n\n|  |  |\n| --- | --- |\n|  |  |\n\n## Conclusion\n\n## Evaluation\n`
};
const userTpl=()=>getJ('wb-tpl',[]);
const newFromUser=id=>{const t=userTpl().find(x=>x.id===id);closePops();if(t)newDoc(t.h);if(innerWidth<=900)toggleSide(false)};
const saveTpl=async()=>{
  saveNow();const T=userTpl(),n=(await ask({title:'Save as template',text:'New notes can start from a copy of this one. An existing template with the same name is replaced.',input:true,value:titleOf(doc()),list:T.map(t=>t.n),ok:'Save'}))?.trim();if(!n)return;
  const old=T.find(t=>t.n.toLowerCase()===n.toLowerCase()),h=serialize();if(old){old.h=h;old.n=n}else T.push({id:nid(),n,h});
  if(setJ('wb-tpl',T))toast(`Template "${n}" saved`);
};
// one note per day; a template called "Daily" is used if there is one
const daily=()=>{
  closePops();const t=new Date(),day=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`,name=t.toLocaleDateString(S.lang,{weekday:'long',day:'numeric',month:'long',year:'numeric'}).replace(/,/g,'');
  const had=idx.find(d=>d.day===day)||idx.find(d=>d.folder==='Daily'&&d.name===name);
  if(had){if(had.id!==cur)load(had.id);ed.focus()}
  else{const id=newDoc(userTpl().find(x=>x.n.toLowerCase()==='daily')?.h||'',name,'Daily');doc(id).day=day;setJ('wb-index',idx)}
  if(innerWidth<=900)toggleSide(false);
};
const newFromTpl=k=>{if(k==='daily')return daily();closePops();if(k==='blank'||!TPL[k])newDoc();else newDoc(mdToHtml(TPL[k]));if(innerWidth<=900)toggleSide(false)};
$('newBtn').onclick=()=>{const T=userTpl();$('tplU').innerHTML=T.length?'<hr>'+T.map(t=>`<div class="tu"><button data-u="${esc(t.id)}">${esc(t.n)}</button><button class="ib sm" data-ux="${esc(t.id)}" title="Delete template">${svg(I.trash)}</button></div>`).join(''):'';openPop($('tpl'),$('newBtn'))};
$('tpl').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.u)newFromUser(b.dataset.u);
  else if(b.dataset.ux){const T=userTpl(),i=T.findIndex(t=>t.id===b.dataset.ux),x=T[i];closePops();if(x){T.splice(i,1);setJ('wb-tpl',T);toast(`Template "${x.n}" deleted`,{label:'Undo',fn:()=>setJ('wb-tpl',[...userTpl(),x])})}}
  else newFromTpl(b.dataset.t)};
$('title').oninput=e=>{const d=doc();d.name=e.target.value.trim();d.updated=Date.now();setJ('wb-index',idx);renderList();document.title=titleOf(d)+' · Distractfree Note'};
$('title').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();ed.focus()}};
$('lockB').onclick=async()=>{if(!on('vault')&&!await setMod('vault',true))return;if(await (await need('vault')).unlock())load(cur)};
const setFolder=async()=>{
  const d=doc(),f=await ask({title:'Folder',text:'Use / for folders inside folders, e.g. Physics/Electricity. Leave empty for none.',input:true,value:d.folder||'',list:folders(),placeholder:'Physics',ok:'Save'});
  if(f===null)return;d.folder=normF(f);setJ('wb-index',idx);titleUI();renderList();
};
$('folderBtn').onclick=setFolder;
const toggleSide=v=>{S.side=v??!S.side;B.classList.toggle('noside',!S.side);$('sideBtn').classList.toggle('on',S.side);saveSet()};
$('sideBtn').onclick=()=>toggleSide();

// ---------- editor structure ----------
ex('defaultParagraphSeparator','p');
const fix=()=>{if(!ed.firstChild||ed.innerHTML==='<br>')ed.innerHTML='<p><br></p>';const l=ed.lastElementChild;if(l&&(/^(PRE|TABLE|HR)$/.test(l.tagName)||l.matches('.tog,.toc,.emb,.pv'))){const p=document.createElement('p');p.innerHTML='<br>';ed.append(p)}
  ed.querySelectorAll('.tog').forEach(t=>{const e=t.lastElementChild;if(!e||/^(PRE|TABLE|HR)$/.test(e.tagName)){const p=document.createElement('p');p.innerHTML='<br>';t.append(p)}})};
const BLK=/^(UL|OL|PRE|TABLE|BLOCKQUOTE|P|H1|H2|H3|HR|DIV)$/;
const normalize=()=>{
  let bad;try{bad=[...ed.querySelectorAll(':is(p,h1,h2,h3):has(> :is(ul,ol,pre,table,blockquote,p,h1,h2,h3,hr,div))')].reverse()}catch{return}
  if(!bad.length)return;
  const s=sel(),a=s.anchorNode,ao=s.anchorOffset,f=s.focusNode,fo=s.focusOffset;
  bad.forEach(p=>{
    if(!p.isConnected)return;
    let grp=null;const out=[];
    [...p.childNodes].forEach(n=>{
      if(n.nodeType===1&&BLK.test(n.tagName)){grp=null;out.push(n)}
      else{if(!grp){grp=document.createElement(p.tagName);out.push(grp)}grp.append(n)}
    });
    out.forEach(n=>{if(n.nodeType===1&&n.tagName===p.tagName&&!n.textContent.trim()&&!n.querySelector('.math,img')&&out.length>1)return;p.before(n)});
    p.remove();
  });
  try{if(a&&a.isConnected&&f&&f.isConnected)s.setBaseAndExtent(a,ao,f,fo)}catch{}
  fix();
};

// folding headings
const applyFolds=()=>{
  let hide=0;
  for(const el of ed.children){
    const h=/^H([1-3])$/.exec(el.tagName),lvl=h?+h[1]:9;
    if(hide&&lvl<=hide)hide=0;
    const hid=!!hide;
    if(el.classList.contains('fh')!==hid){el.classList.toggle('fh',hid);if(!el.classList.length)el.removeAttribute('class')}
    if(h&&!hid&&el.dataset.fold)hide=lvl;
  }
};
const unfoldAll=()=>{ed.querySelectorAll('[data-fold]').forEach(h=>delete h.dataset.fold);applyFolds();schedule()};
const toggleFold=h=>{
  if(h.dataset.fold)delete h.dataset.fold;else h.dataset.fold='1';
  applyFolds();
  if(inEd()){let n=sel().anchorNode;while(n&&n.parentNode!==ed)n=n.parentNode;if(n&&n.classList?.contains('fh'))caretTo(h)}
  schedule();
};

// questions: "Q1. (3 marks)" headers get a word-count badge; answers are tracked for self-test
let QS=[];
const setA=(el,k,v)=>{if(v==null){if(k in el.dataset)delete el.dataset[k]}else if(el.dataset[k]!==v)el.dataset[k]=v};
const analyze=()=>{QS=MX.exam&&on('exam')?MX.exam.analyze(ed,count,setA):[]};

// stats
const ring=$('ringFg'),C=94.25;
const stats=()=>{
  let s;if(ed.querySelector('.fh,.tog:not([data-open])')){ed.classList.add('cnt');s=ed.innerText;ed.classList.remove('cnt')}else s=ed.innerText;
  s=s.replace(/​/g,'');
  const w=count(s),sl=sel();
  ed.classList.toggle('empty',!s.trim()&&!ed.querySelector('li,h1,h2,h3,blockquote,pre,table,hr,img,.math'));
  let pre='';
  if(sl.rangeCount&&!sl.isCollapsed&&ed.contains(sl.anchorNode))pre=count(sl.toString())+' of ';
  $('stxt').textContent=`${pre}${w} words · ${Math.max(1,Math.ceil(w/230))} min read`;
  let tip=`${s.replace(/\s/g,'').length} characters (no spaces) · ${s.split(/\n+/).filter(x=>x.trim()).length} paragraphs`;
  if(QS.length){const done=QS.filter(q=>q.w).length;tip+=` · ${done}/${QS.length} questions answered`}
  $('ring').style.display=S.goal?'':'none';
  if(S.goal){const p=Math.min(1,w/S.goal);ring.style.strokeDashoffset=C*(1-p);ring.style.stroke=p>=1?'var(--ok)':'var(--acc)';tip+=` · goal ${w}/${S.goal}`}
  $('stat').title=tip+' · click to set a word goal';
};
// ---------- boxes under code blocks: live previews and the output of code that was run ----------
// They are drawn in shadow roots and left out of saved notes, so a note's text is only ever the code block.
const FENCE=Object.fromEntries(MODK.flatMap(k=>(MODS[k].fence||[]).map(l=>[l,k]))),PV=new WeakMap();
const boxOf=pre=>{let v=PV.get(pre);if(!v){v=document.createElement('div');v.className='pv';v.contentEditable='false';v.attachShadow({mode:'open'});PV.set(pre,v)}return v};
const syncPv=()=>{
  const live=new Set();
  for(const pre of ed.querySelectorAll('pre')){
    const k=FENCE[pre.dataset.lang];if(k&&!on(k))offer(k);
    const show=k&&on(k),v=show?boxOf(pre):PV.get(pre);if(!v||!show&&!v.keep)continue;
    live.add(v);if(pre.nextElementSibling!==v)pre.after(v);if(!show)continue;
    const t=codeText(pre),key=root.dataset.theme+t;if(v.key===key)continue;
    clearTimeout(v.wait);v.wait=setTimeout(()=>need(k).then(m=>m.preview(t,v.shadowRoot)).catch(e=>{console.error(e);v.key=null;v.shadowRoot.textContent=MODS[k].n+' could not be loaded'}),v.key===undefined?0:350);v.key=key;
  }
  ed.querySelectorAll('.pv').forEach(v=>{if(!live.has(v)){v.shadowRoot?.stop?.();v.remove()}});
};
const output=pre=>{const v=boxOf(pre);v.keep=true;syncPv();fix();return v.shadowRoot};
const closeOutput=pre=>{const v=PV.get(pre);if(v){v.keep=false;PV.delete(pre);v.remove()}};
let rq=0;
const refresh=()=>{rq=0;syncToc();syncPv();syncNotes();ed.querySelectorAll('table').forEach(syncTable);applyFolds();analyze();hlAll();stats();if(on('links'))MX.links?.sync();emit('refresh')};
const refreshSoon=()=>{if(!rq)rq=requestAnimationFrame(refresh)};
$('stat').onclick=()=>{openPop($('set'),$('setBtn'));$('sGoal').focus();$('sGoal').select()};

// ---------- commands ----------
const wrapInline=tag=>{const c=up(tag.toUpperCase());if(c){selectNode(c);ex('insertText',c.textContent)}else{const t=sel().toString();if(t)ex('insertHTML',`<${tag}>${esc(t)}</${tag}>`)}};
const editMath=async m=>{
  const r=keepSel();
  const t=await ask({title:m?'Edit maths':'Insert maths',text:'Write it in LaTeX, for example:\nV = IR     \\frac{V}{I}     12\\,\\Omega     x^2     \\Delta E = mc\\Delta\\theta'+(m?'\nLeave empty to remove it.':''),input:true,value:m?m.dataset.tex:(r?r.toString():''),placeholder:'V = IR',ok:m?'Update':'Insert'});
  restoreSel(r);
  if(t===null)return;
  if(m){manual(()=>{if(!t.trim())m.remove();else{m.dataset.tex=t.trim();m.textContent='';renderMath()}});schedule();refreshSoon();return}
  if(!t.trim())return;
  ex('insertHTML',`<span class="math" contenteditable="false" data-tex="${esc(t.trim())}"></span> `);renderMath();
};
const cmds={
  h1:()=>ex('formatBlock',up('H1')?'p':'h1'),
  h2:()=>ex('formatBlock',up('H2')?'p':'h2'),
  h3:()=>ex('formatBlock',up('H3')?'p':'h3'),
  quote:()=>ex('formatBlock',up('BLOCKQUOTE')?'p':'blockquote'),
  pre:()=>ex('formatBlock',up('PRE')?'p':'pre'),
  code:()=>wrapInline('code'),
  mark:()=>wrapInline('mark'),
  hr:()=>ex('insertHorizontalRule'),
  sym:()=>ex('insertText','\\'),
  callout:()=>{const q=document.createElement('blockquote');q.dataset.callout='note';q.innerHTML='<br>';insBlock(q);caretTo(q)},
  toggle:()=>{const d=document.createElement('div');d.className='tog';d.dataset.open='1';d.innerHTML='<p><br></p><p><br></p>';insBlock(d);caretTo(d.firstChild)},
  toc:()=>{const d=document.createElement('div');d.innerHTML=TOC;const t=insBlock(d.firstChild);caretTo(t.nextElementSibling,false)},
  date:()=>ex('insertText',new Date().toLocaleDateString(S.lang,{day:'numeric',month:'long',year:'numeric'})),
  image:()=>{$('imgFile').click()},
  question:()=>{analyze();ex('insertHTML',`<p><b>Q${QS.length+1}. (3 marks)</b></p><p>Write the question here.</p><p><br></p>`)},
  table:()=>{ex('insertHTML','<table><thead><tr><th><br></th><th><br></th><th><br></th></tr></thead><tbody><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table><p><br></p>');
    normalize();const ts=[...ed.querySelectorAll('table')];const t=ts.find(x=>x.nextElementSibling&&x.nextElementSibling.contains(sel().anchorNode))||ts[ts.length-1];const th=t?.querySelector('th');if(th)caretTo(th)},
  math:()=>editMath(null),
  link:async()=>{
    const r=keepSel(),a=up('A');
    const u=await ask({title:a?'Edit link':'Add link',text:a?'Leave empty to remove the link.':'',input:true,value:a?a.getAttribute('href'):'https://',placeholder:'https://…',ok:a?'Update':'Add link'});
    restoreSel(r);if(u===null)return;
    let v=u.trim();if(v&&!okUrl(v)&&/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v))v='https://'+v;
    if(!v||v==='https://'){if(a){selectNode(a);ex('unlink')}return}
    if(!okUrl(v)){toast('Links must start with http(s)://, mailto:, # or /');return}
    if(a){selectNode(a);ex('createLink',v)}else if(sel().isCollapsed)ex('insertHTML',`<a href="${esc(v)}">${esc(v)}</a> `);else ex('createLink',v);
  },
  task:()=>{const ul=up('UL');if(ul&&ul.classList.contains('task')){ul.classList.remove('task');ex('insertUnorderedList')}else{if(!ul)ex('insertUnorderedList');normalize();up('UL')?.classList.add('task')}}
};
const exec=c=>{
  const post=()=>{normalize();fix();refreshSoon();schedule();place()};
  const mod=c.match(/^@(\w+):(\w+)$/),r=(mod?()=>call(mod[1],mod[2]):cmds[c]||(()=>ex(c)))();
  if(r&&r.then)return r.then(post);post();
};
const run=c=>{if(!inEd())ed.focus();return manual(()=>exec(c))};

// floating toolbar (mouse) + bottom toolbar (touch)
tb.addEventListener('mousedown',e=>e.preventDefault());
tb.addEventListener('click',e=>{const b=e.target.closest('button');if(b)run(b.dataset.c)});
const active=()=>{
  const st={h1:!!up('H1'),h2:!!up('H2'),h3:!!up('H3'),quote:!!up('BLOCKQUOTE'),code:!!up('CODE'),mark:!!up('MARK'),link:!!up('A'),math:false,task:!!up('UL')?.classList.contains('task')};
  for(const b of tb.querySelectorAll('button')){const c=b.dataset.c;let on=c in st?st[c]:false;
    if(!(c in st))try{on=document.queryCommandState(c)}catch{}
    if(c==='insertUnorderedList'&&st.task)on=false;
    b.classList.toggle('act',!!on)}
};
const place=()=>{
  const s=sel();
  if(!inEd()||s.isCollapsed||M||B.classList.contains('coarse')||B.classList.contains('quiz')){tb.classList.remove('on');return}
  const r=s.getRangeAt(0);let rc=r.getBoundingClientRect();if(!rc.width&&!rc.height)rc=r.getClientRects()[0]||rc;
  tb.classList.add('on');active();
  const w=tb.offsetWidth,h=tb.offsetHeight;
  let top=rc.top-h-10;if(top<8)top=rc.bottom+10;
  tb.style.top=top+'px';tb.style.left=Math.max(8,Math.min(innerWidth-w-8,rc.left+rc.width/2-w/2))+'px';
};
const mtb=$('mtb');
if(matchMedia('(pointer:coarse)').matches)B.classList.add('coarse');
mtb.addEventListener('pointerdown',e=>e.preventDefault());
mtb.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;const m=b.dataset.m;
  if(m==='undo')doUndo();else if(m==='redo')doRedo();else if(m==='done')ed.blur();
  else if(m==='slash'){const bl=blockEl();if(bl&&!bl.textContent.trim())ex('insertText','/');else{ex('insertParagraph');ex('insertText','/')}}
  else if(m==='sym')ex('insertText','\\');
  else run(m);
});
ed.addEventListener('focus',()=>B.classList.add('edf'));
ed.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==ed)B.classList.remove('edf')},100));
const vv=window.visualViewport;
const posM=()=>{if(vv)mtb.style.bottom=Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px'};
vv?.addEventListener('resize',posM);vv?.addEventListener('scroll',posM);

// focus mode + typewriter scrolling
const fstyle=$('fstyle');
const focusMark=()=>{
  if(!B.classList.contains('focus')||!inEd())return;
  let n=sel().anchorNode;while(n&&n.parentNode!==ed)n=n.parentNode;
  const i=n?[...ed.children].indexOf(n):-1;
  fstyle.textContent=i>=0?`body.focus #ed>:nth-child(${i+1}){opacity:1}`:'';
};
const center=()=>{
  const s=sel();if(!s.rangeCount||!inEd())return;
  let rc=s.getRangeAt(0).getClientRects()[0];if(!rc)rc=blockEl()?.getBoundingClientRect();if(!rc)return;
  const wr=wrap.getBoundingClientRect();wrap.scrollTop+=rc.top-(wr.top+wrap.clientHeight*.42);
};
// sentence focus: the rest of the paragraph is dimmed and the current sentence is highlighted
const sentence=()=>{
  if(!window.Highlight)return;CSS.highlights.delete('sent');B.classList.toggle('sent',!!S.sent);if(!S.sent||!B.classList.contains('focus')||!inEd())return;
  const b=blockEl(),s=sel();if(!b||s.anchorNode.nodeType!==3)return;
  const w=document.createTreeWalker(b,NodeFilter.SHOW_TEXT),ns=[];let n,t='',at=0;while(n=w.nextNode()){if(n===s.anchorNode)at=t.length+s.anchorOffset;ns.push([n,t.length]);t+=n.data}
  let a=0,z=t.length;for(const m of t.matchAll(/[.!?…]+["'”’)]*\s+/g)){const e=m.index+m[0].length;if(e<=at)a=e;else{z=e;break}}
  const pt=(p,end)=>{for(let i=ns.length-1;i>=0;i--)if(ns[i][1]<p||!end&&ns[i][1]<=p||i===0)return [ns[i][0],Math.min(p-ns[i][1],ns[i][0].length)]};
  const r=document.createRange();r.setStart(...pt(a));r.setEnd(...pt(z,true));CSS.highlights.set('sent',new Highlight(r));
};
const toggleFocus=v=>{
  const on=B.classList.toggle('focus',v);$('focusBtn').classList.toggle('on',on);
  if(on){ed.focus({preventScroll:true});if(!inEd()||!lastCaret||!setCaret(lastCaret))caretTo(ed.lastElementChild||ed);focusMark();center();toast('Focus mode: Esc to exit')}
  else{fstyle.textContent='';ed.focus({preventScroll:true})}
};
$('focusBtn').onclick=()=>toggleFocus();
ed.addEventListener('keyup',e=>{if((B.classList.contains('focus')||S.type)&&/^(Arrow|Enter|Page|Home|End)/.test(e.key))center()});

let selT=0;
document.addEventListener('selectionchange',()=>{
  place();focusMark();sentence();if(M&&M.kind!=='lang')checkMenus();placeCbar();placeTbar();matchHL();
  if(inEd()){clearTimeout(selT);selT=setTimeout(()=>{lastCaret=caretPath();stats()},120)}
});
let posT;
wrap.addEventListener('scroll',()=>{place();placeCbar();placeTbar();if(M)renderMenu();outlineActive();clearTimeout(posT);posT=setTimeout(()=>{if(cur){P[cur]={s:Math.round(wrap.scrollTop),c:lastCaret}}},300)});
addEventListener('resize',place);

// ---------- block menu (/) and symbol menu (\) ----------
const SL=[['Heading 1','#','h1'],['Heading 2','##','h2'],['Heading 3','###','h3'],['Question','Q + marks','question','exam'],['Bullet list','-','insertUnorderedList'],['Numbered list','1.','insertOrderedList'],['Checklist','[]','task'],['Quote','>','quote'],['Code block','```','pre'],['Table','3 × 3','table'],['Divider','---','hr'],['Callout','note, tip','callout'],['Toggle','hide and show','toggle'],['Image','','image','images'],['Today’s date','','date'],['Table of contents','','toc'],['Maths','LaTeX','math','maths'],['Symbol','\\','sym']];
const SYM=[['ohm','Ω'],['micro','μ'],['degree','°'],['squared','²'],['cubed','³'],['inverse','⁻¹'],['times','×'],['divide','÷'],['approx','≈'],['notequal','≠'],['le','≤'],['ge','≥'],['plusminus','±'],['sqrt','√'],['pi','π'],['delta','Δ'],['theta','θ'],['lambda','λ'],['rho','ρ'],['eta','η'],['alpha','α'],['beta','β'],['gamma','γ'],['sigma','Σ'],['propto','∝'],['arrow','→'],['equilibrium','⇌'],['infinity','∞'],['half','½'],['quarter','¼'],['dot','·'],['therefore','∴'],['because','∵']];
MODK.forEach(k=>MODS[k].slash?.forEach(([n,h,f])=>SL.push([n,h,`@${k}:${f}`,k])));
const menu=$('menu');let M=null,dismissed=null;
const renderMenu=()=>{
  if(!M)return;
  menu.innerHTML=M.items.map((x,i)=>`<button data-i="${i}" class="${i===M.i?'sel':''}">${esc(x[0])}<small>${esc(x[1])}</small></button>`).join('');
  menu.classList.add('on');tb.classList.remove('on');
  const r=M.rect();let top=r.bottom+6;if(top+menu.offsetHeight>innerHeight-8)top=r.top-menu.offsetHeight-6;
  menu.style.top=top+'px';menu.style.left=Math.max(8,Math.min(innerWidth-menu.offsetWidth-8,r.left))+'px';
  menu.querySelector('.sel')?.scrollIntoView({block:'nearest'});
};
const openMenu=(items,rect,i=0)=>{M={key:'x',kind:'lang',items,i,rect,pick:x=>x[2]()};renderMenu()};
const closeMenu=()=>{menu.classList.remove('on');M=null};
const pickMenu=i=>{const m=M,x=m?.items[i];closeMenu();if(x)m.pick(x)};
menu.addEventListener('mousedown',e=>e.preventDefault());
document.addEventListener('mousedown',e=>{if(M?.kind==='lang'&&!e.target.closest('#menu,#cbar,#tbar'))closeMenu()},true);
menu.addEventListener('click',e=>{const b=e.target.closest('button');if(b)pickMenu(+b.dataset.i)});
const checkMenus=()=>{
  const s=sel();
  if(!s.rangeCount||!s.isCollapsed||!inEd()||B.classList.contains('quiz')){closeMenu();return}
  const b=blockEl();
  if(dismissed&&dismissed.nodeType===1&&(b!==dismissed||!b.textContent.startsWith('/')))dismissed=null;
  if(b&&/^(P|DIV)$/.test(b.tagName)&&(b.parentNode===ed||b.parentNode.classList.contains('tog'))&&/^\/[^\s/]{0,15}$/.test(b.textContent)){
    const q=b.textContent.slice(1).toLowerCase(),key='s:'+q;
    if(dismissed===b)return closeMenu();
    const hit=SL.filter(x=>x[0].toLowerCase().includes(q)||x[2].toLowerCase().startsWith(q)),isOff=x=>x[3]&&!on(x[3]);
    // blocks from modules that are off are only offered once you search for them
    const items=[...hit.filter(x=>!isOff(x)),...(q?hit.filter(isOff).map(x=>[x[0],'turn on',x[2],x[3]]):[])];
    if(items.length){const i=M&&M.key===key?M.i:0;M={key,items,i:Math.min(i,items.length-1),rect:()=>b.getBoundingClientRect(),kind:'slash',pick:async x=>{if(isOff(x)&&!await setMod(x[3],true))return;manual(()=>{clearBlock(b);return exec(x[2])})}};renderMenu();return}
  }
  const n=s.anchorNode,o=s.anchorOffset;
  if(n.nodeType===3&&!n.parentElement.closest('code,pre,.math')){
    const w=on('links')&&MX.links&&n.data.slice(0,o).match(/\[\[([^\[\]|\n]{0,60})$/);
    if(w){
      const start=o-w[0].length,key='n:'+w[1];
      if(dismissed&&dismissed.n===n&&dismissed.start===start)return closeMenu();
      const items=MX.links.suggest(w[1]);
      if(items.length){
        M={key,n,start,items,i:M&&M.key===key?Math.min(M.i,items.length-1):0,kind:'note',
          rect:()=>{const r=document.createRange();r.setStart(n,Math.min(start,n.length));r.setEnd(n,Math.min(start+1,n.length));return r.getBoundingClientRect()},
          pick:x=>{const s2=sel();if(!n.isConnected)return;const id=x[2](),to=s2.anchorNode===n?s2.anchorOffset:n.length;
            manual(()=>{const r=document.createRange();r.setStart(n,start);r.setEnd(n,n.data.slice(to,to+2)===']]'?to+2:to);r.deleteContents();
              const a=document.createElement('a'),sp=document.createTextNode('\u00a0');a.className='nl';a.contentEditable='false';a.dataset.note=id;a.textContent=titleOf(doc(id));r.insertNode(sp);r.insertNode(a);caretTo(sp)});
            schedule();refreshSoon();renderList()}};
        renderMenu();return}
    }
    const m=n.data.slice(0,o).match(/\\([A-Za-z]{0,14})$/);
    if(m){
      const start=o-m[0].length,q=m[1].toLowerCase(),key='y:'+q;
      if(dismissed&&dismissed.n===n&&dismissed.start===start)return closeMenu();
      const a=SYM.filter(x=>x[0].startsWith(q)),bb=SYM.filter(x=>!x[0].startsWith(q)&&x[0].includes(q));
      const items=[...a,...bb].map(x=>[`${x[1]}   ${x[0]}`,'\\'+x[0],x[1],x[0]]);
      if(items.length){const i=M&&M.key===key?M.i:0;
        M={key,q,n,start,items,i:Math.min(i,items.length-1),kind:'sym',
          rect:()=>{const r=document.createRange();r.setStart(n,Math.min(start,n.length));r.setEnd(n,Math.min(start+1,n.length));return r.getBoundingClientRect()},
          pick:x=>{const s2=sel();if(!n.isConnected)return;const r=document.createRange();r.setStart(n,start);r.setEnd(s2.anchorNode,s2.anchorOffset);s2.removeAllRanges();s2.addRange(r);ex('insertText',x[2])}};
        renderMenu();return}
    }
  }
  closeMenu();
};
const clearBlock=b=>{selectNode(b,true);ex('delete');if(!b.isConnected)return;if(!b.firstChild||!b.textContent)b.innerHTML='<br>';caretTo(b,false)};

// ---------- code blocks: highlighting + editor behaviour ----------
const LANGS={js:{n:'JavaScript / TS',i:2,lc:'//'},py:{n:'Python',i:4,lc:'#'},java:{n:'Java',i:4,lc:'//'},c:{n:'C / C++',i:4,lc:'//'},cs:{n:'C#',i:4,lc:'//'},html:{n:'HTML / XML',i:2,lc:'<!--'},css:{n:'CSS',i:2,lc:'/*'},json:{n:'JSON',i:2,lc:''},sql:{n:'SQL',i:2,lc:'--'},sh:{n:'Bash / shell',i:2,lc:'#'},diff:{n:'Diff',i:2,lc:''},mermaid:{n:'Mermaid diagram',i:2,lc:'%%'},mindmap:{n:'Mind map',i:2,lc:''},plot:{n:'Graph',i:2,lc:'#'},plain:{n:'Plain text',i:4,lc:''}};
const detect=t=>MX.code&&on('code')?MX.code.detect(t):'plain';
const ptext=pre=>{let s='';for(const n of pre.childNodes)s+=n.nodeType===3?n.data:n.nodeName==='BR'?'\n':n.textContent;return s};
const codeText=pre=>ptext(pre).replace(/\u200b/g,'').replace(/\n$/,'');
const langOf=(pre,t)=>{const l=pre.dataset.lang;return l&&LANGS[l]?l:detect(t??ptext(pre))};
const segs=pre=>{const S=[];let pos=0,i=0;for(const n of pre.childNodes){const br=n.nodeName==='BR',l=n.nodeType===3?n.data.length:br?1:n.textContent.length;S.push({n,s:pos,l,br:br||n.nodeType!==3,i:i++});pos+=l}return S};
const posToDom=(pre,pos,S)=>{
  let lo=0,hi=S.length-1,ans=-1;
  while(lo<=hi){const mid=(lo+hi)>>1;if(S[mid].s<=pos){ans=mid;lo=mid+1}else hi=mid-1}
  for(let i=Math.max(0,ans-1);i<=Math.min(S.length-1,ans+1);i++){const g=S[i];if(!g.br&&pos>=g.s&&pos<=g.s+g.l)return [g.n,pos-g.s]}
  for(let i=Math.max(0,ans);i<S.length;i++)if(S[i].s>=pos)return [pre,S[i].i];
  return [pre,pre.childNodes.length];
};
const linOf=(pre,node,off,S)=>{
  if(node===pre){let p=0;for(let i=0;i<off&&i<S.length;i++)p+=S[i].l;return p}
  let n=node;while(n&&n.parentNode!==pre)n=n.parentNode;if(!n)return 0;
  const g=S.find(x=>x.n===n);return g?g.s+(n===node&&node.nodeType===3?off:0):0;
};
const selPos=pre=>{const s=sel(),S=segs(pre),a=linOf(pre,s.anchorNode,s.anchorOffset,S),b=linOf(pre,s.focusNode,s.focusOffset,S);return a<=b?[a,b]:[b,a]};
const selectLinear=(pre,a,b=a)=>{const S=segs(pre),[n1,o1]=posToDom(pre,a,S),[n2,o2]=posToDom(pre,b,S);sel().setBaseAndExtent(n1,o1,n2,o2)};
const flattenPre=pre=>{const t=ptext(pre),here=inEd()&&up('PRE')===pre?selPos(pre):null;pre.textContent=t;if(here)selectLinear(pre,here[0],here[1])};

const CT=['kw','str','num','com','fn','ty','prop','tag','attr','lit','op'],HLC=new Map(),HAS_HL=!!(window.CSS&&CSS.highlights&&window.Highlight);
const hlPre=pre=>{
  if(pre.querySelector('*:not(br)'))flattenPre(pre);
  const t=ptext(pre),lang=langOf(pre,t);
  const ln=Array.from({length:t.replace(/\n$/,'').split('\n').length},(_,i)=>i+1).join('\n');
  if(pre.dataset.ln!==ln)pre.dataset.ln=ln;
  if(!HAS_HL)return;
  const re=MX.code&&on('code')?MX.code.reOf(lang):null,key=(re?'1':'0')+lang+'\u0001'+pre.childNodes.length+'\u0001'+t,c=HLC.get(pre);
  if(c&&c.key===key)return;
  const r={};CT.forEach(x=>r[x]=[]);
  if(re){const S=segs(pre);re.lastIndex=0;let m,guard=0;
    while((m=re.exec(t))&&guard++<30000){
      if(!m[0]){re.lastIndex++;continue}
      let g=1;while(m[g]===undefined)g++;
      const [n1,o1]=posToDom(pre,m.index,S),[n2,o2]=posToDom(pre,m.index+m[0].length,S);
      try{const rg=new Range();rg.setStart(n1,o1);rg.setEnd(n2,o2);r[MX.code.kindOf(lang,g-1)].push(rg)}catch{}
    }}
  HLC.set(pre,{key,r});
};
const flushHL=()=>{
  if(!HAS_HL)return;
  for(const p of [...HLC.keys()])if(!ed.contains(p))HLC.delete(p);
  CT.forEach(x=>{const all=[];HLC.forEach(v=>all.push(...v.r[x]));CSS.highlights.set('c-'+x,new Highlight(...all))});
};
const hlAll=()=>{ed.querySelectorAll('pre').forEach(hlPre);flushHL()};
const matchHL=()=>{
  if(!HAS_HL)return;const rs=[];
  const pre=inEd()&&sel().isCollapsed?up('PRE'):null;
  if(pre){
    const t=ptext(pre),[a]=selPos(pre),O='([{',C=')]}';let i=-1;
    if(O.includes(t[a])||C.includes(t[a]))i=a;else if(t[a-1]&&(O.includes(t[a-1])||C.includes(t[a-1])))i=a-1;
    if(i>=0){const ch=t[i],o=O.includes(ch),pair=o?C[O.indexOf(ch)]:O[C.indexOf(ch)];let d=0,j=i;
      for(;o?j<t.length:j>=0;o?j++:j--){if(t[j]===ch)d++;else if(t[j]===pair&&--d===0)break}
      if(j>=0&&j<t.length&&t[j]===pair){const S=segs(pre);for(const x of [i,j]){const [n1,o1]=posToDom(pre,x,S),[n2,o2]=posToDom(pre,x+1,S);const r=new Range();r.setStart(n1,o1);r.setEnd(n2,o2);rs.push(r)}}}
  }
  CSS.highlights.set('c-match',new Highlight(...rs));
};

const escRe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const editLines=(pre,fn)=>{
  const t=ptext(pre);let [a,b]=selPos(pre);
  if(b>a&&t[b-1]==='\n')b--;
  const ls=t.lastIndexOf('\n',a-1)+1;let le=t.indexOf('\n',b);if(le<0)le=t.length;
  const old=t.slice(ls,le),lines=old.split('\n'),out=fn(lines),nu=out.join('\n');
  if(nu===old)return;
  selectLinear(pre,ls,le);ex('insertText',nu);
  if(a===b&&lines.length===1)selectLinear(pre,Math.max(ls,a+out[0].length-lines[0].length));else selectLinear(pre,ls,ls+nu.length);
};
const toggleComment=(pre,L)=>{
  if(!L.lc)return;
  const [o,c]=L.lc==='/*'?['/* ',' */']:L.lc==='<!--'?['<!-- ',' -->']:[L.lc+' ',''];
  editLines(pre,lines=>{
    const ne=lines.filter(l=>l.trim());if(!ne.length)return lines;
    const all=ne.every(l=>l.trimStart().startsWith(o.trim())),ind=Math.min(...ne.map(l=>l.match(/^\s*/)[0].length));
    return lines.map(l=>{if(!l.trim())return l;
      if(all){let s=l.replace(new RegExp('^(\\s*)'+escRe(o.trim())+' ?'),'$1');if(c)s=s.replace(new RegExp(' ?'+escRe(c.trim())+'\\s*$'),'');return s}
      return l.slice(0,ind)+o+l.slice(ind)+c});
  });
};
const exitCode=pre=>{
  const nx=pre.nextElementSibling;
  if(nx&&nx.tagName==='P'&&!nx.textContent.trim()){caretTo(nx,false);return}
  manual(()=>{const p=document.createElement('p');p.innerHTML='<br>';pre.after(p);caretTo(p,false)});schedule();
};
const PAIR={'(':')','[':']','{':'}','"':'"',"'":"'",'`':'`'};
const codeKey=(e,pre)=>{
  const k=e.key,mod=e.ctrlKey||e.metaKey,lang=langOf(pre),L=LANGS[lang],unit=' '.repeat(L.i);
  const t=ptext(pre),[a,b]=selPos(pre),ls=t.lastIndexOf('\n',a-1)+1,before=t.slice(ls,a);
  const ins=s=>ex('insertText',s);
  const tl=t.replace(/\u200b/g,'').replace(/\n$/,'').length;
  if(mod&&k==='a'&&!(a===0&&b>=tl)){e.preventDefault();selectLinear(pre,0,tl);return true}
  if(k==='Backspace'&&!mod){
    if(!t.replace(/[\n\u200b]/g,'')){e.preventDefault();deleteBlock(pre,'Code block removed');return true}
    if(a===0&&b>=tl){e.preventDefault();deleteBlock(pre,'Code block deleted');return true}
    if(a===0&&b===0){e.preventDefault();selectLinear(pre,0,tl);toast('Press Backspace again to delete this code block');return true}
  }
  if(k==='Delete'&&!mod&&a===b&&a>=tl){e.preventDefault();const nx=pre.nextElementSibling;if(nx&&nx.tagName==='P'&&!nx.textContent.trim()&&nx.nextElementSibling){manual(()=>nx.remove());schedule()}return true}
  if(k==='ArrowUp'&&!pre.previousElementSibling&&!t.slice(0,a).includes('\n')){e.preventDefault();manual(()=>{const p=document.createElement('p');p.innerHTML='<br>';pre.before(p);caretTo(p)});schedule();return true}
  if(k==='Enter'&&!e.shiftKey&&!mod&&a===b&&!before&&!t.slice(a).replace(/[\n\u200b]/g,'')&&t.slice(0,a).endsWith('\n\n')){e.preventDefault();selectLinear(pre,a-2,t.length);ex('delete');exitCode(pre);return true}
  if(k==='Enter'&&(e.shiftKey||mod)){e.preventDefault();exitCode(pre);return true}
  if(k==='Enter'){
    e.preventDefault();
    const ind=before.match(/^[ \t]*/)[0],last=before.trimEnd().slice(-1),nx=t[b]||'';
    const open=/[{[(]/.test(last)||(last===':'&&lang==='py')||(lang==='html'&&/<[a-zA-Z][^<>]*[^\/]>\s*$/.test(before)&&!/<(br|img|input|meta|link|hr)\b/i.test(before.slice(before.lastIndexOf('<'))));
    const s='\n'+ind+(open?unit:''),tail=open&&(PAIR[last]===nx||(lang==='html'&&t.slice(b,b+2)==='</'))?'\n'+ind:'';
    ins(s+tail);if(tail)selectLinear(pre,a+s.length);
    return true;
  }
  if(k==='Tab'){
    e.preventDefault();
    if(a===b&&!e.shiftKey){ins(unit);return true}
    editLines(pre,lines=>lines.map(l=>e.shiftKey?l.replace(new RegExp('^(?: {1,'+L.i+'}|\\t)'),''):(l.trim()||lines.length===1?unit+l:l)));
    return true;
  }
  if(mod&&(k==='/'||e.code==='Slash')){e.preventDefault();e.stopPropagation();toggleComment(pre,L);return true}
  if(mod||e.altKey)return false;
  if(k in PAIR){
    const q=k===PAIR[k];
    if(a!==b){e.preventDefault();const s=t.slice(a,b);ins(k+s+PAIR[k]);selectLinear(pre,a+1,a+1+s.length);return true}
    if(q&&t[a]===k){e.preventDefault();selectLinear(pre,a+1);return true}
    if(/\w/.test(t[a]||'')||(q&&/\w/.test(t[a-1]||'')))return false;
    e.preventDefault();ins(k+PAIR[k]);selectLinear(pre,a+1);return true;
  }
  if(/^[)\]}]$/.test(k)&&a===b){
    if(t[a]===k){e.preventDefault();selectLinear(pre,a+1);return true}
    if(/^[ \t]+$/.test(before)&&before.length>=L.i){e.preventDefault();selectLinear(pre,a-L.i,a);ins(k);return true}
    return false;
  }
  if(k==='Backspace'&&a===b){
    if(PAIR[t[a-1]]&&PAIR[t[a-1]]===t[a]){e.preventDefault();selectLinear(pre,a-1,a+1);ex('delete');return true}
    if(/^ +$/.test(before)){const n=before.length%L.i||L.i;if(n>1){e.preventDefault();selectLinear(pre,a-n,a);ex('delete');return true}}
  }
  return false;
};
const topOf=n=>{while(n&&n.parentNode!==ed)n=n.parentNode;return n};
const atStart=el=>{const s=sel();if(!s.rangeCount)return false;const r=document.createRange();r.selectNodeContents(el);r.setEnd(s.anchorNode,s.anchorOffset);return !r.toString().replace(/\u200b/g,'')&&!r.cloneContents().querySelector('.math,img')};
const atEnd=el=>{const s=sel();if(!s.rangeCount)return false;const r=document.createRange();r.selectNodeContents(el);r.setStart(s.anchorNode,s.anchorOffset);return !r.toString().replace(/[\u200b\n]/g,'')&&!r.cloneContents().querySelector('.math,img')};
const caretIntoBlock=(el,end)=>{if(el.tagName==='PRE'){selectLinear(el,end?codeText(el).length:0)}else if(el.tagName==='TABLE'){const cs=el.querySelectorAll('th,td');caretTo(cs[end?cs.length-1:0],end)}else caretTo(el,end)};
const deleteBlock=(el,msg)=>{manual(()=>{const p=document.createElement('p');p.innerHTML='<br>';el.replaceWith(p);caretTo(p,false)});fix();refreshSoon();schedule();placeCbar();placeTbar();toast(msg,{label:'Undo',fn:doUndo})};
// table bar
const tbarEl=$('tbar');let tbCell=null;
const placeTbar=()=>{
  const c=inEd()?(up('TD')||up('TH')):null;tbCell=c;
  if(!c||B.classList.contains('quiz')){tbarEl.classList.remove('on');return}
  const t=c.closest('table'),r=t.getBoundingClientRect(),wr=wrap.getBoundingClientRect();
  if(r.bottom<wr.top+10||r.top>wr.bottom){tbarEl.classList.remove('on');return}
  tbarEl.classList.add('on');let top=r.top-tbarEl.offsetHeight-6;if(top<wr.top+4)top=r.bottom+6;
  tbarEl.style.top=top+'px';tbarEl.style.left=Math.max(8,r.right-tbarEl.offsetWidth)+'px';
};
const tblOp=op=>{
  const cell=tbCell;if(!cell||!cell.isConnected)return;
  const t=cell.closest('table'),tr=cell.parentNode,ci=cell.cellIndex,ri=[...t.rows].indexOf(tr);
  if(op==='del'||(op==='row-'&&t.rows.length<=1)||(op==='col-'&&tr.cells.length<=1))return deleteBlock(t,'Table deleted');
  manual(()=>{
    if(op==='row+'){const n=document.createElement('tr');n.innerHTML=Array(tr.cells.length).fill('<td><br></td>').join('');if(tr.parentNode.tagName==='THEAD')(t.tBodies[0]||t.createTBody()).prepend(n);else tr.after(n);caretTo(n.cells[Math.min(ci,n.cells.length-1)],false)}
    else if(op==='col+'){for(const r of t.rows){const c=document.createElement(r.parentNode.tagName==='THEAD'?'th':'td');c.innerHTML='<br>';const ref=r.cells[ci];ref?ref.after(c):r.append(c)}const k=colsOf(t);k.splice(ci+1,0,{});k.pop();setCols(t,k);caretTo(t.rows[ri].cells[ci+1],false)}
    else if(op==='row-'){const nx=t.rows[ri+1]||t.rows[ri-1];tr.remove();if(t.tHead&&!t.tHead.rows.length)t.tHead.remove();caretTo(nx.cells[Math.min(ci,nx.cells.length-1)],false)}
    else if(op==='col-'){const k=colsOf(t);k.splice(ci,1);for(const r of [...t.rows])r.cells[ci]?.remove();setCols(t,k);const r0=t.rows[ri];caretTo(r0.cells[Math.min(ci,r0.cells.length-1)],false)}
  });
  schedule();refreshSoon();placeTbar();
};
tbarEl.addEventListener('mousedown',e=>e.preventDefault());
const num=s=>{const n=s.replace(/[\s,£$€%]/g,'');return n&&isFinite(n)?+n:null};
const tblEdit=(cell,fn)=>{const t=cell.closest('table');manual(()=>{fn(t);syncTable(t);if(cell.isConnected)caretTo(cell)});schedule();refreshSoon();placeTbar()};
const sortTable=(cell,dir)=>tblEdit(cell,t=>{
  const i=cell.cellIndex,rows=bodyRows(t),v=new Map(rows.map(r=>[r,cellText(r.cells[i])])),full=rows.filter(r=>v.get(r)),nums=full.every(r=>num(v.get(r))!=null);
  const cmp=nums?(a,b)=>num(v.get(a))-num(v.get(b)):(a,b)=>v.get(a).localeCompare(v.get(b),undefined,{numeric:true,sensitivity:'base'});
  const par=rows[0]?.parentNode;if(par)par.append(...full.sort((a,b)=>dir*cmp(a,b)),...rows.filter(r=>!v.get(r)));
});
const moveRow=(cell,d)=>{const r=cell.parentNode,rows=bodyRows(cell.closest('table')),o=rows[rows.indexOf(r)+d];if(!rows.includes(r)||!o)return;tblEdit(cell,()=>d<0?o.before(r):o.after(r))};
const moveCol=(cell,d)=>{const i=cell.cellIndex,j=i+d;if(j<0||j>=cell.parentNode.cells.length)return;tblEdit(cell,t=>{
  const k=colsOf(t);[k[i],k[j]]=[k[j],k[i]];
  for(const r of t.rows){const a=r.cells[i],b=r.cells[j];if(a&&b)d<0?b.before(a):b.after(a)}setCols(t,k)})};
const setCol=(cell,o)=>tblEdit(cell,t=>{const k=colsOf(t);k[cell.cellIndex]={...k[cell.cellIndex],...o};setCols(t,k)});
const setType=(cell,ty)=>{
  const t=cell.closest('table'),i=cell.cellIndex,was=colsOf(t)[i].t;
  tblEdit(cell,()=>{
    if(was==='check'&&ty!=='check')bodyRows(t).forEach(r=>r.cells[i]&&setCell(r.cells[i],cellText(r.cells[i])==='☑'?'Yes':''));
    const k=colsOf(t);delete k[i].t;delete k[i].o;if(ty)k[i].t=ty;
    if(ty==='select'){const o=optsOf(t,i);k[i].o=o.length?o:['To do','Doing','Done']}
    setCols(t,k);
  });
};
const editOpts=async cell=>{
  const t=cell.closest('table'),i=cell.cellIndex,v=await ask({title:'Options',text:'Separate options with commas.',input:true,value:optsOf(t,i).join(', '),ok:'Save'});
  if(v===null||!cell.isConnected)return;setCol(cell,{o:[...new Set(v.split(',').map(s=>s.trim()).filter(Boolean))]});
};
const toCsv=t=>[...t.rows].map(r=>[...r.cells].map(c=>{const s=cellText(c);return /[",\n]/.test(s)?`"${s.replace(/"/g,'""')}"`:s}).join(',')).join('\r\n');
const openBoard=async t=>{
  if(!t)return toast('Click inside a table first');
  try{(await need('board')).open(t)}catch{toast('Could not open the board')}
};
const curTable=()=>inEd()?up('TABLE'):null;
const tblMenu=(cell,rect)=>{
  const t=cell.closest('table'),k=colsOf(t)[cell.cellIndex]||{},ck=b=>b?'✓':'';
  openMenu([['Sort A to Z','',()=>sortTable(cell,1)],['Sort Z to A','',()=>sortTable(cell,-1)],
    ['Move row up','Alt+↑',()=>moveRow(cell,-1)],['Move row down','Alt+↓',()=>moveRow(cell,1)],['Move column left','',()=>moveCol(cell,-1)],['Move column right','',()=>moveCol(cell,1)],
    ['Align left',ck(!k.a),()=>setCol(cell,{a:undefined})],['Align centre',ck(k.a==='c'),()=>setCol(cell,{a:'c'})],['Align right',ck(k.a==='r'),()=>setCol(cell,{a:'r'})],
    ['Column: text',ck(!k.t),()=>setType(cell)],...Object.entries(COLT).map(([ty,n])=>['Column: '+n.toLowerCase(),ck(k.t===ty),()=>setType(cell,ty)]),
    ...(k.t==='select'?[['Edit options…','',()=>editOpts(cell)]]:[]),
    ...(on('board')?[['Open as board','',()=>openBoard(t)]]:[]),['Copy as CSV','for Excel, Sheets',()=>copyText(toCsv(t),'Table copied as CSV')]],rect);
};
// clicks inside typed cells
const cellClick=c=>{
  const t=c.closest('table'),i=c.cellIndex,ty=c.dataset.t,put=v=>{manual(()=>{setCell(c,v);syncTable(t)});schedule();refreshSoon()};
  if(ty==='check')put(cellText(c)==='☑'?'☐':'☑');
  else if(ty==='select')openMenu([...optsOf(t,i).map(o=>[o,o===cellText(c)?'✓':'',()=>put(o)]),['Clear','',()=>put('')],['Edit options…','',()=>editOpts(c)]],()=>c.getBoundingClientRect());
  else if(ty==='date'){
    const d=$('dp'),r=c.getBoundingClientRect();d.style.left=r.left+'px';d.style.top=r.bottom+'px';
    d.value=/^\d{4}-\d\d-\d\d$/.test(cellText(c))?cellText(c):'';d.onchange=()=>{if(c.isConnected)put(d.value)};
    try{d.showPicker()}catch{}
  }
};
// spreadsheet and CSV text to rows; quoted cells may hold separators and new lines
const parseSep=(s,d)=>{
  const rows=[[]];let v='',q=false,start=true;
  for(let i=0;i<s.length;i++){const ch=s[i];
    if(q){if(ch==='"'){if(s[i+1]==='"'){v+='"';i++}else q=false}else v+=ch}
    else if(ch==='"'&&start){q=true;start=false}
    else if(ch===d){rows.at(-1).push(v);v='';start=true}
    else if(ch==='\n'){rows.at(-1).push(v);v='';start=true;rows.push([])}
    else{v+=ch;start=false}}
  rows.at(-1).push(v);if(rows.length>1&&rows.at(-1).every(x=>!x))rows.pop();
  return rows;
};
const sheetRows=t=>{
  const s=t.replace(/\n+$/,'');
  if(/^[^\t\n]*\S?\t/.test(s)&&/\S/.test(s)&&!/^\t/.test(s)){const r=parseSep(s,'\t');if(r[0].length>1&&r.every(x=>x.length===r[0].length))return r}
  if(s.includes('\n')&&!/, /.test(s.replace(/"[^"]*"/g,''))&&!/[;{}()]/.test(s)){const r=parseSep(s,',');if(r[0].length>2&&r.every(x=>x.length===r[0].length))return r}
  return null;
};
const rowsHtml=r=>{const c=(t,v)=>`<${t}>${esc(v.trim()).replace(/\n/g,'<br>')||'<br>'}</${t}>`;return `<table><thead><tr>${r[0].map(v=>c('th',v)).join('')}</tr></thead><tbody>${r.slice(1).map(x=>`<tr>${r[0].map((_,i)=>c('td',x[i]||'')).join('')}</tr>`).join('')}</tbody></table>`};
const pasteRows=rows=>{
  const cell=up('TD')||up('TH');
  if(!cell){manual(()=>{const d=document.createElement('div');d.innerHTML=rowsHtml(rows);const t=d.firstChild;insBlock(t);caretTo(t.rows[0].cells[0])});return}
  // inside a table: fill from the current cell, growing the table if needed
  tblEdit(cell,t=>{
    const r0=[...t.rows].indexOf(cell.parentNode),c0=cell.cellIndex,w=Math.max(c0+rows[0].length,...[...t.rows].map(r=>r.cells.length));
    while(t.rows.length<r0+rows.length)(t.tBodies[0]||t.createTBody()).append(document.createElement('tr'));
    for(const r of t.rows)while(r.cells.length<w){const c=document.createElement(r.parentNode.tagName==='THEAD'?'th':'td');c.innerHTML='<br>';r.append(c)}
    rows.forEach((r,y)=>r.forEach((v,x)=>setCell(t.rows[r0+y].cells[c0+x],v.trim())));
  });
};
// puts a block in place of the current empty line, or after the current block
const curBlock=()=>{let n=inEd()?sel().anchorNode:null;while(n&&n.parentNode!==ed&&!n.parentNode?.classList?.contains('tog'))n=n.parentNode;return n};
const insBlock=el=>{
  const b=curBlock();
  if(!b)ed.append(el);else if(b.tagName==='P'&&!b.textContent.replace(/\u200b/g,'').trim()&&!b.querySelector('.math,img'))b.replaceWith(el);else b.after(el);
  if(!el.nextElementSibling){const p=document.createElement('p');p.innerHTML='<br>';el.after(p)}
  return el;
};
tbarEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.t==='more'){if(tbCell)tblMenu(tbCell,()=>b.getBoundingClientRect())}else tblOp(b.dataset.t)});
// ---------- blocks: move, duplicate, turn into, drag ----------
const newP=()=>{const p=document.createElement('p');p.innerHTML='<br>';return p};
// a folded heading travels with the section it hides
const grpOf=el=>{const g=[el];if(el.dataset.fold)for(let n=el.nextElementSibling;n?.classList.contains('fh');n=n.nextElementSibling)g.push(n);return g};
const withCaret=fn=>{const s=sel(),[a,ao,f,fo]=[s.anchorNode,s.anchorOffset,s.focusNode,s.focusOffset];fn();try{if(a?.isConnected&&f?.isConnected)s.setBaseAndExtent(a,ao,f,fo)}catch{}};
const blkEdit=fn=>{manual(()=>withCaret(fn));fix();schedule();refreshSoon()};
const moveBlk=(d,el)=>{
  ed.querySelectorAll('.pv').forEach(v=>v.remove());
  const li=!el&&up('LI');
  if(li){const o=d<0?li.previousElementSibling:li.nextElementSibling;if(o){blkEdit(()=>d<0?o.before(li):o.after(li));return}}
  let b=el||curBlock();if(!b)return;
  if(b.parentNode!==ed&&b===b.parentNode.firstElementChild)b=b.parentNode;
  const g=grpOf(b);let o=d<0?b.previousElementSibling:g.at(-1).nextElementSibling;
  while(d<0&&o?.classList.contains('fh'))o=o.previousElementSibling;
  if(!o||(b.parentNode!==ed&&o===b.parentNode.firstElementChild))return;
  blkEdit(()=>d<0?o.before(...g):grpOf(o).at(-1).after(...g));b.scrollIntoView({block:'nearest'});
};
const dupBlk=el=>{const b=el||curBlock();if(!b)return;const g=grpOf(b);blkEdit(()=>g.at(-1).after(...g.map(n=>n.cloneNode(true))))};
const delBlk=el=>{const g=grpOf(el);manual(()=>{const n=g.at(-1).nextElementSibling||el.previousElementSibling;g.forEach(x=>x.remove());fix();caretTo(n?.isConnected?n:ed.firstElementChild,false)});schedule();refreshSoon();toast('Block deleted',{label:'Undo',fn:doUndo})};
const TURN=[['Text','p'],['Heading 1','h1'],['Heading 2','h2'],['Heading 3','h3'],['Bullet list','ul'],['Numbered list','ol'],['Checklist','task'],['Quote','quote'],['Callout','callout'],['Toggle','toggle'],['Code block','pre']];
const linesOf=b=>{
  if(b.tagName==='PRE')return codeText(b).split('\n').map(esc);
  if(/^[UO]L$/.test(b.tagName))return [...b.querySelectorAll('li')].map(li=>{const c=li.cloneNode(true);c.querySelectorAll('ul,ol').forEach(n=>n.remove());return c.innerHTML});
  if(b.classList.contains('tog'))return [...b.children].flatMap(linesOf);
  if(b.tagName==='BLOCKQUOTE')return b.innerHTML.split(/<br\s*\/?>/i).filter((l,i,a)=>l||i<a.length-1);
  return [b.innerHTML];
};
const turnInto=(b,k)=>{
  const L=linesOf(b),out=[],mk=(t,h)=>{const e=document.createElement(t);e.innerHTML=h||'<br>';out.push(e);return e};
  if(/^(p|h[1-3])$/.test(k))L.forEach(l=>mk(k,l));
  else if(k==='pre'){const d=document.createElement('div');d.innerHTML=L.join('\n');d.querySelectorAll('.math').forEach(m=>m.replaceWith('$'+m.dataset.tex+'$'));mk('pre','').textContent=d.textContent.replace(/\u200b/g,'')||'\n'}
  else if(k==='quote'||k==='callout'){const q=mk('blockquote',L.join('<br>'));if(k==='callout')q.dataset.callout='note'}
  else if(k==='toggle'){const d=mk('div',L.map(l=>`<p>${l||'<br>'}</p>`).join('')+(L.length<2?'<p><br></p>':''));d.className='tog';d.dataset.open='1'}
  else{const l=mk(k==='ol'?'ol':'ul',L.map(x=>`<li>${x||'<br>'}</li>`).join(''));if(k==='task')l.className='task'}
  manual(()=>{b.replaceWith(...out);fix();const e=out[0];caretTo(e.matches('ul,ol,.tog')?e.firstElementChild:e)});schedule();refresh();
};
const canTurn=b=>b&&!/^(TABLE|HR)$/.test(b.tagName)&&!('toc' in b.dataset)&&!b.querySelector('img');
const turnMenu=(el,rect)=>{const b=el||curBlock();if(!canTurn(b))return toast('This block can’t be changed to another type');openMenu(TURN.map(([n,k])=>[n,'',()=>turnInto(b,k)]),rect||(()=>b.getBoundingClientRect()))};
const syncToc=()=>{
  const ts=ed.querySelectorAll('[data-toc]');if(!ts.length)return;
  // titles are drawn with CSS so they don't count as words or show up in Find
  const h=[...ed.children].filter(e=>/^H[1-3]$/.test(e.tagName)).map((e,i)=>`<span class="l${e.tagName[1]}" data-h="${i}" data-t="${esc(cellText(e)||'Untitled heading')}"></span>`).join('')||'<span data-t="Add headings to fill this table of contents"></span>';
  const d=document.createElement('div');d.innerHTML=h;ts.forEach(t=>{if(t.innerHTML!==d.innerHTML)t.innerHTML=h});
};
const callMenu=q=>openMenu([...Object.entries(CALL).map(([k,n])=>[n,q.dataset.callout===k?'✓':'',()=>{manual(()=>{q.dataset.callout=k});schedule()}]),['Plain quote','',()=>{manual(()=>{delete q.dataset.callout});schedule()}]],()=>q.getBoundingClientRect());
const imgMenu=i=>openMenu([...[['Small',30],['Medium',60],['Full width',0]].map(([n,w])=>[n,+(i.dataset.w||0)===w?'✓':'',()=>{manual(()=>{if(w)i.dataset.w=w;else delete i.dataset.w});schedule()}]),
  ...[['draw','Draw on picture','onImage'],['ocr','Read text in picture','fromImage']].filter(x=>MODS[x[0]]).map(([k,t,f])=>[t,on(k)?'':'turned off',()=>on(k)?call(k,f,i):offer(k,true)]),
  ['Description…','',async()=>{const v=await ask({title:'Image description',text:'Read aloud by screen readers and used in exports.',input:true,value:i.alt,ok:'Save'});if(v!==null&&i.isConnected){manual(()=>{i.alt=v.replace(/[[\]|]/g,' ').trim()});schedule()}}],
  ['Delete image','',()=>{manual(()=>{const p=i.parentNode;i.remove();if(p.tagName==='P'&&!p.childNodes.length){p.innerHTML='<br>'}caretTo(p)});schedule();refreshSoon();toast('Image deleted',{label:'Undo',fn:doUndo})}]],()=>{const r=i.getBoundingClientRect();return {left:r.left,top:r.top,bottom:Math.min(r.bottom,innerHeight/2)}});
// toggles and callouts: Enter and Backspace
const boxKey=e=>{
  const b=curBlock(),tg=b?.parentNode!==ed?b?.parentNode:null,q=up('BLOCKQUOTE');
  const empty=n=>!n.textContent.replace(/\u200b/g,'').trim()&&!n.querySelector('.math,img');
  if(q?.dataset.callout){
    if(e.key==='Enter'){
      const last=[...q.childNodes].filter(n=>n.nodeType!==3||n.data.replace(/\u200b/g,'')).slice(-2);
      if(empty(q)){manual(()=>{const p=newP();q.replaceWith(p);caretTo(p)})}
      else if(atEnd(q)&&last.length===2&&last.every(n=>n.nodeName==='BR'))manual(()=>{last.forEach(n=>n.remove());const p=newP();q.after(p);caretTo(p)});
      else{ex('insertLineBreak');return true}
      schedule();refreshSoon();return true}
    if(e.key==='Backspace'&&atStart(q)){manual(()=>{delete q.dataset.callout});schedule();return true}
  }
  if(!tg)return false;
  if(e.key==='Enter'&&b===tg.firstElementChild){
    if(!tg.dataset.open){manual(()=>{const p=newP();tg.after(p);caretTo(p)});schedule();return true}
    if(atEnd(b)){manual(()=>{const p=newP();b.after(p);caretTo(p)});schedule();return true}
  }
  else if(e.key==='Enter'&&b.tagName==='P'&&b===tg.lastElementChild&&empty(b)&&tg.children.length>2){manual(()=>{tg.after(b);caretTo(b)});schedule();return true}
  if(e.key==='Backspace'&&b===tg.firstElementChild&&atStart(b)){manual(()=>{const k=[...tg.children];tg.replaceWith(...k);caretTo(k[0],false)});schedule();refreshSoon();return true}
  return false;
};
// drag handle (mouse only; touch and keyboard use the menus)
const grip=$('grip'),dropl=$('dropl');let gEl=null,gDrag=null;
const hideGrip=()=>{if(!gDrag){grip.classList.remove('on');gEl=null}};
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
  wrap.addEventListener('mousemove',e=>{
    if(gDrag||e.buttons||B.classList.contains('quiz')||grip.contains(e.target))return;
    const r=ed.getBoundingClientRect(),b=topOf(e.target===ed||!ed.contains(e.target)?document.elementFromPoint(r.left+r.width/2,e.clientY):e.target);
    if(!b||b===document||!b.getBoundingClientRect)return;
    gEl=b;const br=b.getBoundingClientRect();grip.classList.add('on');grip.style.left=Math.max(0,r.left+(innerWidth<=600?0:2))+'px';grip.style.top=Math.max(br.top+Math.min(br.height/2,18)-13,wrap.getBoundingClientRect().top)+'px';
  });
  wrap.addEventListener('mouseleave',e=>{if(!grip.contains(e.relatedTarget))hideGrip()});
}
const dropAt=y=>{let last=null;for(const c of ed.children){if(c.classList.contains('fh'))continue;const r=c.getBoundingClientRect();if(y<r.top+r.height/2)return [c,r.top-3];last=r}return [null,(last?.bottom??0)+3]};
grip.addEventListener('mousedown',e=>e.preventDefault());
grip.addEventListener('pointerdown',e=>{if(e.button||!gEl)return;grip.setPointerCapture(e.pointerId);gDrag={el:gEl,y:e.clientY,on:false}});
grip.addEventListener('pointermove',e=>{
  if(!gDrag)return;if(!gDrag.on&&Math.abs(e.clientY-gDrag.y)<5)return;
  if(!gDrag.on){gDrag.on=true;closeMenu();B.classList.add('dragging')}
  const w=wrap.getBoundingClientRect();if(e.clientY<w.top+40)wrap.scrollTop-=14;else if(e.clientY>w.bottom-40)wrap.scrollTop+=14;
  const r=ed.getBoundingClientRect();gDrag.at=dropAt(e.clientY);grip.style.top=e.clientY-13+'px';
  dropl.style.cssText=`display:block;left:${r.left+36}px;width:${Math.max(0,r.width-76)}px;top:${gDrag.at[1]}px`;
});
const endDrag=(e,ok)=>{
  if(!gDrag)return;const {el,on:moved,at}=gDrag;gDrag=null;dropl.style.display='none';B.classList.remove('dragging');
  if(ok&&!moved){const rc=()=>grip.getBoundingClientRect();
    openMenu([...(canTurn(el)?[['Turn into…','',()=>turnMenu(el,rc)]]:[]),['Duplicate','',()=>dupBlk(el)],['Move up','Alt+↑',()=>moveBlk(-1,el)],['Move down','Alt+↓',()=>moveBlk(1,el)],['Delete','',()=>delBlk(el)]],rc);return}
  hideGrip();if(!ok||!at||!el.isConnected)return;
  const g=grpOf(el),t=at[0];if(g.includes(t)||g.at(-1).nextElementSibling===t)return;
  blkEdit(()=>t?t.before(...g):ed.append(...g));
};
grip.addEventListener('pointerup',e=>endDrag(e,true));grip.addEventListener('pointercancel',e=>endDrag(e,false));
// images
const addImages=files=>{const f=[...files].filter(x=>x.type.startsWith('image/'));if(!f.length)return false;if(!on('images')){offer('images',true);return true}need('images').then(m=>m.insertFiles(f),()=>toast('Could not add that image'));return true};
$('imgFile').onchange=e=>{addImages(e.target.files);e.target.value=''};
const imgIds=h=>[...h.matchAll(/data-img=\\?"([\w.-]+)/g)].map(m=>m[1]);
// pictures in encrypted notes can't be seen here, so nothing is cleaned while there are any
const cleanImages=()=>{if(store.anyEnc())return;const used=new Set();for(const k of store.keys()){if(k.startsWith('wb-'))imgIds(get(k,'')).forEach(x=>used.add(x))}return need('images').then(m=>m.clean(used)).catch(()=>{})};
// code bar: language picker + copy
const cbar=$('cbar');let cbPre=null;
const LANG_LIST=[['auto','Auto-detect'],...Object.entries(LANGS).map(([k,v])=>[k,v.n])];
const placeCbar=()=>{
  const pre=inEd()?up('PRE'):null;cbPre=pre;
  if(!pre||B.classList.contains('quiz')){cbar.classList.remove('on');return}
  const r=pre.getBoundingClientRect(),wr=wrap.getBoundingClientRect();
  if(r.bottom<wr.top+40||r.top>wr.bottom-20){cbar.classList.remove('on');return}
  const l=pre.dataset.lang;
  $('clang').textContent=(l&&LANGS[l]?LANGS[l].n:'Auto · '+LANGS[detect(ptext(pre))].n)+' ▾';
  const lg=langOf(pre),bs=MODK.filter(k=>MODS[k].code?.[2].includes(lg)).map(k=>`<button data-k="${k}" title="${esc(MODS[k].n+(on(k)?'':', turned off'))}">${MODS[k].code[0]}</button>`).join('');if($('cx').innerHTML!==bs)$('cx').innerHTML=bs;
  cbar.classList.add('on');cbar.style.top=Math.max(r.top,wr.top)+6+'px';cbar.style.left=Math.max(8,r.right-cbar.offsetWidth-8)+'px';
};
cbar.addEventListener('mousedown',e=>e.preventDefault());
$('clang').onclick=()=>{
  const pre=cbPre;if(!pre)return;const curL=pre.dataset.lang&&LANGS[pre.dataset.lang]?pre.dataset.lang:'auto';
  M={key:'lang',kind:'lang',items:LANG_LIST.map(([k,n])=>[n,k===curL?'✓':'',k]),i:LANG_LIST.findIndex(x=>x[0]===curL),rect:()=>$('clang').getBoundingClientRect(),
    pick:x=>{manual(()=>{if(x[2]==='auto')delete pre.dataset.lang;else pre.dataset.lang=x[2]});hlPre(pre);flushHL();schedule();placeCbar();ed.focus({preventScroll:true})}};
  renderMenu();
};
$('cx').onclick=async e=>{const k=e.target.closest('[data-k]')?.dataset.k,pre=cbPre;if(!k||!pre)return;if(!on(k)){offer(k,true);return}call(k,MODS[k].code[1],pre)};
$('cdel').onclick=()=>{if(cbPre)deleteBlock(cbPre,'Code block deleted')};
$('ccopy').onclick=()=>{if(cbPre){const t=codeText(cbPre);(navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>toast('Code copied'),()=>{const ta=document.createElement('textarea');ta.value=t;document.body.append(ta);ta.select();document.execCommand('copy');ta.remove();toast('Code copied')})}};

// ---------- typing ----------
let ac;
const click=k=>{try{ac=ac||new AudioContext();const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.value=k==='Enter'?700:k==='Backspace'?1000:1400+Math.random()*500;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.045);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+.05)}catch{}};
const shortcuts={'#':'h1','##':'h2','###':'h3','-':'insertUnorderedList','*':'insertUnorderedList','1.':'insertOrderedList','>':'quote','[]':'task','[ ]':'task','```':'pre','---':'hr','—':'hr','–-':'hr'};
let lastSc=null,plainPaste=false,pasting=false;
ed.addEventListener('keydown',e=>{
  const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(B.classList.contains('quiz')&&!mod)return;
  if(S.sound&&!mod&&(e.key.length===1||e.key==='Enter'||e.key==='Backspace'))click(e.key);
  if(mod&&k==='z'){e.preventDefault();e.shiftKey?doRedo():doUndo();return}
  if(mod&&k==='y'){e.preventDefault();doRedo();return}
  if(M){
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();M.i=(M.i+(e.key==='ArrowDown'?1:-1)+M.items.length)%M.items.length;renderMenu();return}
    if(e.key==='Enter'||e.key==='Tab'){e.preventDefault();pickMenu(M.i);return}
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismissed=M.kind!=='slash'&&M.n?{n:M.n,start:M.start}:blockEl();closeMenu();return}
    if(e.key===' '&&M.kind==='sym'){const x=M.items.find(it=>it[3]===M.q);if(x){const m=M;closeMenu();m.pick(x)}else closeMenu()}
  }
  if(e.altKey&&!mod&&/^Arrow(Up|Down)$/.test(e.key)){e.preventDefault();const d=e.key==='ArrowUp'?-1:1,c=up('TD')||up('TH');if(e.shiftKey){if(d>0)dupBlk()}else if(c)moveRow(c,d);else moveBlk(d);return}
  if(!mod&&!e.shiftKey&&sel().isCollapsed&&(e.key==='Enter'||e.key==='Backspace')&&!up('PRE')&&!up('LI')&&!up('TABLE')&&boxKey(e)){e.preventDefault();return}
  hideGrip();
  {const pre=up('PRE');if(pre&&!(e.key==='Backspace'&&lastSc&&U[U.length-1]===lastSc&&lastSc.n===nat&&!ptext(pre).replace(/\n/g,''))&&codeKey(e,pre))return}
  if(!mod&&!e.shiftKey&&sel().isCollapsed&&/^(Backspace|Delete|ArrowUp|Enter)$/.test(e.key)){
    const bl=blockEl(),top=topOf(sel().anchorNode),prev=top?.previousElementSibling?.matches('.pv')?top.previousElementSibling.previousElementSibling:top?.previousElementSibling,next=top?.nextElementSibling;
    if(bl&&bl.tagName==='BLOCKQUOTE'&&((e.key==='Enter'&&!bl.textContent.replace(/\u200b/g,'').trim())||(e.key==='Backspace'&&atStart(bl)))){e.preventDefault();run('quote');return}
    if(e.key==='Backspace'&&top&&/^(P|H1|H2|H3)$/.test(top.tagName)&&prev&&/^(PRE|TABLE)$/.test(prev.tagName)&&atStart(top)){
      e.preventDefault();if(!top.textContent.replace(/\u200b/g,'').trim()&&!top.querySelector('.math,img'))manual(()=>top.remove());caretIntoBlock(prev,true);fix();schedule();return}
    if(e.key==='Delete'&&top&&/^(P|H1|H2|H3)$/.test(top.tagName)&&next&&/^(PRE|TABLE|HR)$/.test(next.tagName)&&atEnd(top)){
      e.preventDefault();if(!top.textContent.replace(/\u200b/g,'').trim()&&!top.querySelector('.math,img')){manual(()=>top.remove());if(next.tagName!=='HR')caretIntoBlock(next,false)}else if(next.tagName==='HR')manual(()=>next.remove());else caretIntoBlock(next,false);fix();schedule();return}
    if(e.key==='ArrowUp'&&top&&top.tagName==='TABLE'&&!prev&&top.rows[0]?.contains(sel().anchorNode)){e.preventDefault();manual(()=>{const p=document.createElement('p');p.innerHTML='<br>';top.before(p);caretTo(p)});schedule();return}
  }
  if((e.key===' '||e.key==='Enter')&&!mod&&sel().isCollapsed){const b=blockEl(),m=b&&/^(P|DIV)$/.test(b.tagName)?b.textContent.match(/^```([\w+#-]*)$/):null;
    if(m&&(m[1]||e.key==='Enter')){e.preventDefault();const lg=normLang(m[1]);lastSc=manual(()=>{clearBlock(b);exec('pre');const p=up('PRE');if(p&&lg)p.dataset.lang=lg});hlAll();return}}
  if(e.key==='Backspace'&&lastSc&&U[U.length-1]===lastSc&&lastSc.n===nat&&sel().isCollapsed&&!(blockEl()?.textContent.replace(/​/g,''))){
    e.preventDefault();U.pop();restoreU(lastSc);lastSc=null;ex('insertText',' ');return;
  }
  if(e.key===' '&&!mod){
    const b=blockEl(),s=sel();if(!b||!s.isCollapsed)return;
    const key=b.textContent;
    if(!(key in shortcuts)||!(/^(P|DIV)$/.test(b.tagName)||(b.tagName==='LI'&&shortcuts[key]==='task')))return;
    const r=document.createRange();r.selectNodeContents(b);r.setEnd(s.anchorNode,s.anchorOffset);if(r.toString()!==key)return;
    e.preventDefault();const cmd=shortcuts[key];lastSc=manual(()=>{clearBlock(b);return exec(cmd)});return;
  }
  if(e.key==='Tab'){
    e.preventDefault();
    const cell=up('TD')||up('TH');
    if(cell){const t=cell.closest('table');let cells=[...t.querySelectorAll('th,td')];const i=cells.indexOf(cell)+(e.shiftKey?-1:1);
      if(i>=cells.length){manual(()=>{const tr=document.createElement('tr');tr.innerHTML=Array(cell.parentNode.cells.length).fill('<td><br></td>').join('');(t.tBodies[0]||t).append(tr)});refreshSoon();cells=[...t.querySelectorAll('th,td')];schedule()}
      if(i>=0)caretTo(cells[i]);return}
    if(up('LI'))ex(e.shiftKey?'outdent':'indent');else ex('insertText','\t');return;
  }
  if(mod&&k==='k'){e.preventDefault();run('link');return}
  if(mod&&e.shiftKey&&k==='v')plainPaste=true;
});

// live Markdown + smart punctuation
const LIVE=[[/\*\*([^*\s](?:[^*]*[^*\s])?)\*\*$/,'b'],[/__([^_\s](?:[^_]*[^_\s])?)__$/,'b'],[/(?:^|[^*\w])\*([^*\s](?:[^*]*[^*\s])?)\*$/,'i'],[/(?:^|[^_\w])_([^_\s](?:[^_]*[^_\s])?)_$/,'i'],[/`([^`]+)`$/,'code'],[/~~([^~\s](?:[^~]*[^~\s])?)~~$/,'strike'],[/==([^=\s](?:[^=]*[^=\s])?)==$/,'mark']];
const replaceBefore=(n,o,k,txt)=>{const r=document.createRange();r.setStart(n,o-k);r.setEnd(n,o);const s=sel();s.removeAllRanges();s.addRange(r);ex('insertText',txt)};
const transform=e=>{
  if(e.inputType!=='insertText'||!e.data||pasting)return;
  const s=sel();if(!s.isCollapsed||!s.rangeCount)return;const n=s.anchorNode,o=s.anchorOffset;
  if(n.nodeType!==3||n.parentElement.closest('code,pre,.math'))return;
  const before=n.data.slice(0,o),d=e.data;
  if(S.auto&&/[*_`~=]/.test(d)){
    for(const [re,tag] of LIVE){const m=before.match(re);if(!m)continue;
      const full=m[0].slice(m[0].search(/[*_`~=]/));
      manual(()=>{replaceBefore(n,o,full.length,'');const r2=sel().getRangeAt(0),el=document.createElement(tag),z=document.createTextNode('​');el.textContent=m[1];r2.insertNode(z);r2.insertNode(el);sel().collapse(z,1)});
      schedule();return}
  }
  if(!S.smart)return;
  const p=before[o-2]??'',p2=before.slice(-3);
  const open=!p||/[\s(\[{—–-]/.test(p);
  if(d==='"')replaceBefore(n,o,1,open?'“':'”');
  else if(d==="'")replaceBefore(n,o,1,open?'‘':'’');
  else if(d==='-'&&p==='-'&&!/^[-\s]*$/.test(before))replaceBefore(n,o,2,'–');
  else if(d==='-'&&p==='–')replaceBefore(n,o,2,'—');
  else if(d==='>'&&p==='-')replaceBefore(n,o,2,'→');
  else if(d==='>'&&p==='=')replaceBefore(n,o,2,'⇒');
  else if(d==='.'&&p2==='...')replaceBefore(n,o,3,'…');
};
ed.addEventListener('input',e=>{
  nat++;
  normalize();fix();refreshSoon();schedule();
  if(B.classList.contains('focus'))center();
  if(B.classList.contains('finding'))searchSoon();
  transform(e);
  checkMenus();
});

// clicks: fold arrows, self-test reveal, checkboxes, maths, ctrl-click links
ed.addEventListener('click',e=>{
  if(B.classList.contains('quiz')){const a=e.target.closest('.ans');if(a)a.classList.toggle('rev');return}
  const h=e.target.closest('#ed>h1,#ed>h2,#ed>h3');
  if(h&&e.clientX<h.getBoundingClientRect().left){e.preventDefault();toggleFold(h);return}
  const m=e.target.closest('.math');if(m){e.preventDefault();editMath(m);return}
  const fn=e.target.closest('.fn');if(fn){if(on('cite'))call('cite','edit',fn);else toast(fn.dataset.fn);return}
  const em=e.target.closest('.emb');if(em){const d=findNote(em.dataset.embed.split('#')[0]);if(d)toast(titleOf(d),{label:'Open',fn:()=>load(d.id)});return}
  const nl=e.target.closest('a.nl');
  if(nl){const d=doc(nl.dataset.note||'')||findNote(nl.textContent);if(d)load(d.id);else if(inTrash(nl.dataset.note))toast('That note is in the trash',{label:'Restore',fn:()=>unTrash(nl.dataset.note)});else toast('No note with that name',{label:'Create it',fn:()=>newDoc('',nl.textContent.trim(),doc().folder)});return}
  const tg=e.target.closest('.tog');
  if(tg&&e.target===tg&&e.clientX-tg.getBoundingClientRect().left<28){manual(()=>{if(tg.dataset.open)delete tg.dataset.open;else tg.dataset.open='1'});schedule();refreshSoon();return}
  const cq=e.target.closest('[data-callout]');if(cq&&e.target===cq&&e.clientX-cq.getBoundingClientRect().left<40){callMenu(cq);return}
  const im=e.target.closest('img[data-img]');if(im){imgMenu(im);return}
  const th=e.target.closest('[data-h]');if(th){const x=[...ed.children].filter(n=>/^H[1-3]$/.test(n.tagName))[+th.dataset.h];if(x)jumpTo(x);return}
  const tc=e.target.closest('td[data-t]');if(tc&&sel().isCollapsed){cellClick(tc);return}
  const li=e.target.closest('ul.task>li');
  if(li&&e.target===li&&e.clientX-li.getBoundingClientRect().left<28){if(on('tasks')&&!MX.tasks)need('tasks').catch(()=>{});manual(()=>{li.dataset.checked=li.dataset.checked!=='true';if(on('tasks'))MX.tasks?.ticked(li)});schedule();return}
  const a=e.target.closest('a[href]'),lk=a?.getAttribute('href').match(/^#(pdf|audio):(.+)$/);if(lk){e.preventDefault();on(lk[1])?call(lk[1],'openLink',lk[2]):offer(lk[1],true);return}
  if(a&&(e.ctrlKey||e.metaKey))window.open(a.href,'_blank','noopener');
});
const MDRE=/(^|\n)\s*(#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s?|```|\|.*\||<details)|\*\*[^*\n]+\*\*|(?:^|[^*\w])\*[^*\s](?:[^*\n]*[^*\s])?\*(?![*\w])|`[^`\n]+`|~~[^~\n]+~~|==[^=\n]+==|\[[^\]\n]+\]\([^)\s]+\)|\\[*_`#|]/;
ed.addEventListener('paste',e=>{
  e.preventDefault();
  if(!e.clipboardData.getData('text/plain')&&addImages(e.clipboardData.files))return;
  const t=e.clipboardData.getData('text/plain').replace(/\r/g,'');
  if(!plainPaste&&!up('PRE')){const rows=sheetRows(t);if(rows){pasteRows(rows);schedule();refreshSoon();return}}
  if(plainPaste||up('PRE')||!S.auto||!MDRE.test(t)){plainPaste=false;pasting=true;ex('insertText',t);pasting=false;return}
  const block=t.includes('\n')||/^\s*(#{1,6}\s|[-*+]\s|\d+[.)]\s|>|```|\||<details)/.test(t);
  manual(()=>{ex('insertHTML',block?mdToHtml(t):inl(t));normalize();fix();renderMath()});
  refreshSoon();schedule();
});

// ---------- self-test ----------
const toggleQuiz=v=>{
  const on=v??!B.classList.contains('quiz');
  if(on){
    saveNow();analyze();
    if(!QS.length){ask({title:'No questions found',text:'Self-test hides the answers under question headers such as "Q1. (3 marks)".\nAdd one with / then Question, or use the Exam practice template.',ok:'Got it',cancel:false});return}
    B.classList.add('quiz');ed.contentEditable='false';tb.classList.remove('on');closeMenu();
    toast(`${QS.length} questions: click an answer to reveal it. Esc to exit`);
  }else{B.classList.remove('quiz');ed.contentEditable='true';ed.querySelectorAll('.rev').forEach(x=>x.classList.remove('rev'))}
  $('quizBtn').classList.toggle('on',B.classList.contains('quiz'));
};
$('quizBtn').onclick=()=>toggleQuiz();

// ---------- find & replace ----------
// $1, $2 and $& work in the replacement when regex is on
const fill=x=>$('fre').classList.contains('on')?fr.value.replace(/\$(\$|&|\d{1,2})/g,(m,k)=>k==='$'?'$':k==='&'?x[0]:x[+k]??''):fr.value;
const hl=!!(window.CSS&&CSS.highlights&&window.Highlight);
let F=[],fi=-1,fT;
const fq=$('fq'),fr=$('fr');
const walker=()=>document.createTreeWalker(ed,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest('.math')?2:1});
const findRe=()=>{const q=fq.value,rx=$('fre').classList.contains('on');if(!q)return null;try{return new RegExp(rx?q:escRe(q),'g'+(rx?'mu':'')+($('fcase').classList.contains('on')?'':'i'))}catch{return null}};
const search=keep=>{
  F=[];const q=findRe();$('find').classList.toggle('bad',!!fq.value&&!q);
  if(q){const w=walker();let n;while(n=w.nextNode())for(const x of n.data.matchAll(q)){if(!x[0])continue;const r=new Range();r.setStart(n,x.index);r.setEnd(n,x.index+x[0].length);r.x=x;F.push(r)}}
  fi=keep?Math.min(fi,F.length-1):(F.length?0:-1);if(fi<0&&F.length)fi=0;
  paintFind();
};
const searchSoon=()=>{clearTimeout(fT);fT=setTimeout(()=>search(true),120)};
const paintFind=()=>{
  if(hl){const h1=new Highlight(...F),h2=new Highlight(...(F[fi]?[F[fi]]:[]));h1.priority=10;h2.priority=11;CSS.highlights.set('f',h1);CSS.highlights.set('fc',h2)}
  $('fcount').textContent=F.length?`${fi+1}/${F.length}`:(fq.value?'0/0':'');
};
const reveal=r=>{
  let n=r.startContainer;while(n&&n.parentNode!==ed)n=n.parentNode;
  if(n?.classList?.contains('fh')){unfoldAll();search(true)}
  for(let g=r.startContainer.parentElement?.closest('.tog');g;g=g.parentElement.closest('.tog'))g.dataset.open='1';
  const rc=r.getBoundingClientRect(),wr=wrap.getBoundingClientRect();if(rc.top<wr.top+40||rc.bottom>wr.bottom-40)wrap.scrollTop+=rc.top-wr.top-wrap.clientHeight/3;
};
const go=d=>{if(!F.length)return;fi=(fi+d+F.length)%F.length;paintFind();reveal(F[fi]);if(!hl){const s=sel();s.removeAllRanges();s.addRange(F[fi])}};
const openFind=rep=>{B.classList.add('finding');$('findBtn').classList.add('on');const t=inEd()?sel().toString():'';if(t&&!t.includes('\n'))fq.value=t;(rep?fr:fq).focus();fq.select();search()};
const closeFind=()=>{B.classList.remove('finding');$('findBtn').classList.remove('on');if(hl){CSS.highlights.delete('f');CSS.highlights.delete('fc')}F=[];ed.focus({preventScroll:true})};
fq.oninput=()=>{search();if(F[fi])reveal(F[fi])};
fq.onkeydown=fr.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(e.target===fr&&!e.shiftKey)replaceOne();else go(e.shiftKey?-1:1)}else if(e.key==='Escape'){e.preventDefault();closeFind()}};
$('fnext').onclick=()=>go(1);$('fprev').onclick=()=>go(-1);
$('fcase').onclick=e=>{e.currentTarget.classList.toggle('on');search()};
$('fre').onclick=e=>{e.currentTarget.classList.toggle('on');search()};
$('fclose').onclick=closeFind;
$('findBtn').onclick=()=>B.classList.contains('finding')?closeFind():openFind(false);
const replaceOne=()=>{if(!F[fi])return;ed.focus({preventScroll:true});const s=sel();s.removeAllRanges();s.addRange(F[fi]);ex('insertText',fill(F[fi].x));search(true);if(F[fi])reveal(F[fi]);fr.focus()};
$('frep').onclick=replaceOne;
$('fall').onclick=()=>{
  const re=findRe();if(!re||!F.length)return;
  const n0=F.length;
  manual(()=>{const w=walker(),nodes=[];let n;while(n=w.nextNode())nodes.push(n);nodes.forEach(n=>{const v=n.data.replace(re,(...a)=>a[0]?fill(a):'');if(v!==n.data)n.data=v})});
  schedule();refreshSoon();search();toast(`Replaced ${n0} match${n0>1?'es':''}`,{label:'Undo',fn:()=>{doUndo();search()}});
};

// ---------- outline ----------
let HS=[];
const HSall=()=>[...ed.children].filter(el=>/^H[1-3]$/.test(el.tagName)||el.dataset.badge!=null);
const renderOutline=()=>{
  if(!B.classList.contains('ol'))return;
  analyze();HS=HSall();
  $('outline').innerHTML='<b>Outline</b>'+(HS.length?HS.map((h,i)=>{const q=h.dataset.st;const t=h.textContent.replace(/​/g,'').trim()||'Untitled heading';
    return `<button class="${q?'lq':'l'+h.tagName[1]}" data-i="${i}" title="${esc(t+(q?' · '+h.dataset.badge:''))}">${q?`<i class="${q}"></i>`:''}<span>${esc(t)}</span></button>`}).join(''):'<p>Add headings (type # then space) or questions (/ then Question) to build an outline.</p>')+(on('links')&&MX.links?.backlinks()||'');
  outlineActive();
};
const outlineActive=()=>{
  if(!HS.length||!B.classList.contains('ol'))return;
  const top=wrap.getBoundingClientRect().top+90;let a=0;
  HS.forEach((h,i)=>{if(h.getBoundingClientRect().top<top&&!h.classList.contains('fh'))a=i});
  $('outline').querySelectorAll('[data-i]').forEach((b,i)=>b.classList.toggle('on',i===a));
};
const jumpTo=h=>{if(h.classList.contains('fh'))unfoldAll();h.scrollIntoView({behavior:'smooth',block:'start'});ed.focus({preventScroll:true});caretTo(h)};
$('outline').onclick=e=>{const lk=e.target.closest('[data-lk]');if(lk){MX.links?.linkMention(lk.dataset.lk);renderOutline();return}const b=e.target.closest('button');if(!b)return;if(b.dataset.n){load(b.dataset.n);if(innerWidth<=900)toggleOutline(false);return}const h=HS[+b.dataset.i];if(h)jumpTo(h);if(innerWidth<=900)toggleOutline(false)};
const toggleOutline=v=>{S.ol=v??!S.ol;B.classList.toggle('ol',S.ol);$('olBtn').classList.toggle('on',S.ol);saveSet();renderOutline()};
$('olBtn').onclick=()=>toggleOutline();

// ---------- history ----------
const hd=$('hist');let hSel=-1,hData=[];
const openHist=()=>{
  saveNow();snap(serialize(),true);
  hData=getJ('wb-h-'+cur,[]).slice().reverse();
  $('hList').innerHTML=hData.length?hData.map((v,i)=>`<button data-i="${i}">${esc(new Date(v.t).toLocaleString([],{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}))}<small>${i===0?'Current · ':''}${count(plain(v.h))} words</small></button>`).join(''):'<p class="muted" style="padding:0 12px">No versions yet: keep writing.</p>';
  pickHist(hData.length>1?1:0);hd.showModal();
};
const pickHist=i=>{hSel=i;$('hList').querySelectorAll('button').forEach((b,j)=>b.classList.toggle('on',j===i));const v=hData[i];$('hPrev').innerHTML=v?v.h:'';if(v&&on('compare')&&$('hDiff').checked)need('compare').then(m=>{if(hSel===i)$('hPrev').innerHTML=m.versions(v.h,serialize())},()=>toast('Could not compare'));renderMath($('hPrev'));$('hRestore').disabled=!v||i===0};
$('hDiff').onchange=()=>pickHist(hSel);
$('hList').onclick=e=>{const b=e.target.closest('button');if(b)pickHist(+b.dataset.i)};
$('hRestore').onclick=()=>{const v=hData[hSel];if(!v)return;snap(serialize(),true);manual(()=>{ed.innerHTML=v.h;fix();renderMath()});schedule();saveNow();refresh();hd.close();toast('Version restored',{label:'Undo',fn:doUndo})};
$('hClose').onclick=$('hCancel').onclick=()=>hd.close();
hd.addEventListener('click',e=>{if(e.target===hd)hd.close()});
$('histBtn').onclick=openHist;

// ---------- popovers ----------
let popBtn=null;
const closePops=()=>{document.querySelectorAll('.pop.on:not(#menu)').forEach(p=>p.classList.remove('on'));if(popBtn)popBtn.classList.remove('on');popBtn=null;B.classList.remove('barpin')};
const openPop=(p,btn)=>{const was=p.classList.contains('on');closePops();if(was)return;p.classList.add('on');btn.classList.add('on');popBtn=btn;if(btn.closest('#bar'))B.classList.add('barpin');const r=btn.getBoundingClientRect();p.style.top=Math.min(r.bottom+8,innerHeight-p.offsetHeight-8)+'px';p.style.left=Math.max(8,Math.min(innerWidth-p.offsetWidth-8,r.left+r.width/2-p.offsetWidth/2))+'px'};
document.addEventListener('mousedown',e=>{if(!e.target.closest('.pop')&&!(popBtn&&popBtn.contains(e.target)))closePops()});
$('bar').addEventListener('mousedown',e=>{if(e.target.closest('button'))e.preventDefault()});
$('storeBtn').onclick=async()=>{closePops();if(on('backup')||await setMod('backup',true))call('backup','openPanel')};
$('expBtn').onclick=()=>openPop($('exp'),$('expBtn'));
$('setBtn').onclick=()=>openPop($('set'),$('setBtn'));

// ---------- export / files ----------
const fname=()=>(titleOf(doc()).replace(/[^\w\- ]/g,'').trim().slice(0,50)||'untitled');
const saveBlob=(name,blob)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)};
const download=(ext,data,type='text/plain')=>saveBlob(fname()+'.'+ext,new Blob([data],{type:type+';charset=utf-8'}));
const exportClone=async(src=ed)=>{
  const c=cleanClone(src),pres=[...src.querySelectorAll('pre')],X=c.querySelector('.math')&&on('maths')?await need('maths').catch(()=>null):null;
  c.querySelectorAll('.math').forEach(m=>{if(X)m.innerHTML=X.mathml(m.dataset.tex);else m.textContent='$'+m.dataset.tex+'$'});
  [...c.querySelectorAll('pre')].forEach((p,i)=>{const s=FENCE[p.dataset.lang]&&PV.get(pres[i])?.shadowRoot.querySelector('svg');if(!s)return;const d=document.createElement('div'),cs=getComputedStyle(root);d.innerHTML=s.outerHTML.replace(/var\((--[\w-]+)\)/g,(m,k)=>cs.getPropertyValue(k).trim().replace(/"/g,"'"));p.replaceWith(d)});for(const a of ['id','contenteditable','spellcheck','class'])c.removeAttribute(a);
  c.querySelectorAll('[contenteditable]').forEach(n=>n.removeAttribute('contenteditable'));
  const hs=[...c.children].filter(n=>/^H[1-3]$/.test(n.tagName));
  c.querySelectorAll('[data-toc]').forEach(t=>{const u=document.createElement('ul');hs.forEach((h,i)=>{h.id='h-'+i;const l=document.createElement('li'),a=document.createElement('a');a.href='#h-'+i;a.textContent=cellText(h);l.append(a);l.style.marginLeft=(+h.tagName[1]-1)*1.2+'em';u.append(l)});t.replaceWith(u)});
  [...c.querySelectorAll('.tog')].reverse().forEach(t=>{const d=document.createElement('details'),s=document.createElement('summary');d.open=!!t.dataset.open;const [h,...r]=t.childNodes;if(h)s.append(...(h.nodeType===1?[...h.childNodes]:[h]));d.append(s,...r);t.replaceWith(d)});
  c.querySelectorAll('a.nl').forEach(a=>a.replaceWith(a.textContent));
  c.querySelectorAll('[data-callout]').forEach(q=>{const b=document.createElement('b');b.textContent=CALL[q.dataset.callout]+': ';q.prepend(b);delete q.dataset.callout});
  for(const i of c.querySelectorAll('img[data-img]')){const u=await need('images').then(m=>m.dataUrl(i.dataset.img)).catch(()=>null);if(u)i.src=u;i.style.maxWidth=(i.dataset.w||100)+'%';delete i.dataset.img;delete i.dataset.w}
  c.querySelectorAll('[data-a]').forEach(n=>n.style.textAlign=n.dataset.a==='c'?'center':'right');
  c.querySelectorAll('table,th,td').forEach(n=>{for(const k of ['cols','a','t','c'])delete n.dataset[k]});
  return c;
};
const htmlExport=async()=>{
  const c=withNotes(await exportClone());
  return `<!DOCTYPE html><html lang="${esc(S.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titleOf(doc()))}</title><style>body{max-width:760px;margin:48px auto;padding:0 20px;font:17px/1.7 system-ui,sans-serif;color:#222}h1,h2,h3{line-height:1.25}code,pre{font-family:ui-monospace,Menlo,Consolas,monospace;background:#f3f1ec;border-radius:6px}code{padding:.1em .4em;font-size:.9em}pre{padding:14px 18px;white-space:pre;overflow-x:auto}blockquote{margin:0;padding:.4em 1em;background:#f5f5f5;border-radius:12px;color:#555}mark{background:#ffe58a}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:6px 10px;text-align:left}ul.task{list-style:none;padding-left:.2em}ul.task li::before{content:"☐ "}ul.task li[data-checked=true]::before{content:"☑ "}ul.task li[data-checked=true]{color:#888;text-decoration:line-through}hr{border:0;border-top:2px solid #ddd}</style></head><body>${c.innerHTML.replace(/​/g,'')}</body></html>`;
};
const copySync=t=>{const r=keepSel(),ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;top:0;opacity:0';document.body.append(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch{}ta.remove();if(r)restoreSel(r);return ok};
const copyText=(t,msg='Markdown copied')=>{(navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>toast(msg),()=>toast(copySync(t)?msg:'Could not copy'))};
// Google Docs, Word and Notion read the HTML; plain-text apps get Markdown.
const copyRich=()=>{
  const html=(async()=>{
    const c=withNotes(await exportClone());
    c.querySelectorAll('.math').forEach(m=>m.replaceWith('$'+m.dataset.tex+'$'));
    c.querySelectorAll('ul.task>li').forEach(li=>li.prepend(li.dataset.checked==='true'?'☑ ':'☐ '));
    c.querySelectorAll('table').forEach(t=>{t.border='1';t.style.borderCollapse='collapse'});
    return new Blob([c.innerHTML.replace(/\u200b/g,'')],{type:'text/html'});
  })();
  if(!window.ClipboardItem||!navigator.clipboard?.write)return copyText(toMd(ed));
  navigator.clipboard.write([new ClipboardItem({'text/html':html,'text/plain':new Blob([toMd(ed)],{type:'text/plain'})})]).then(()=>toast('Copied with formatting'),()=>copyText(toMd(ed)));
};
const share=()=>navigator.share({title:titleOf(doc()),text:toMd(ed)}).catch(e=>{if(e.name!=='AbortError')toast('Could not share this note')});
const saveDocx=async()=>{
  try{const {docxFiles}=await need('docx');saveBlob(fname()+'.docx',new Blob([makeZip(await docxFiles(withNotes(cleanClone()),{title:titleOf(doc()),codeText,getImage:id=>need('images').then(m=>m.getImage(id))}))],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}))}
  catch{toast('Could not create the Word file')}
};

$('shareBtn').hidden=!navigator.share;

let fh=null,fhDoc=null;
const updLink=()=>{const on=fh&&fhDoc===cur;$('linkBtn').textContent=on?`Stop auto-saving to ${fh.name}`:'Auto-save to a file on disk…';$('fstat').textContent=on?'↻ '+fh.name:''};
const writeFile=async()=>{if(!fh||fhDoc!==cur)return;try{const w=await fh.createWritable();await w.write(toMd(ed,{file:true}));await w.close()}catch{toast('Lost access to the file: link it again');fh=null;fhDoc=null;updLink()}};
const linkFile=async()=>{
  if(fh&&fhDoc===cur){fh=null;fhDoc=null;updLink();toast('Stopped auto-saving to file');return}
  if(!window.showSaveFilePicker){toast('Auto-save to disk needs Chrome or Edge on a computer');return}
  try{fh=await showSaveFilePicker({suggestedName:fname()+'.md',types:[{description:'Markdown',accept:{'text/markdown':['.md']}}]});fhDoc=cur;updLink();await writeFile();toast('Auto-saving to '+fh.name)}
  catch(e){if(e.name!=='AbortError')toast('Could not link the file')}
};

// zip backup (no library: stored entries, read stored or deflated)
const crcT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=crcT[(c^b[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
const makeZip=files=>{
  const enc=new TextEncoder(),parts=[],cd=[],d=new Date();let off=0;
  const dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
  for(const f of files){
    const nm=enc.encode(f.name),data=f.data||enc.encode(f.text),crc=crc32(data);
    const h=new DataView(new ArrayBuffer(30));
    [[0,0x04034b50,4],[4,20,2],[6,0x0800,2],[8,0,2],[10,tm,2],[12,dt,2],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,nm.length,2],[28,0,2]].forEach(([o,v,s])=>s===4?h.setUint32(o,v,true):h.setUint16(o,v,true));
    const c=new DataView(new ArrayBuffer(46));
    [[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0800,2],[10,0,2],[12,tm,2],[14,dt,2],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,nm.length,2],[42,off,4]].forEach(([o,v,s])=>s===4?c.setUint32(o,v,true):c.setUint16(o,v,true));
    parts.push(h,nm,data);cd.push(c,nm);off+=30+nm.length+data.length;
  }
  const size=cd.reduce((s,x)=>s+x.byteLength,0),e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cd,e],{type:'application/zip'});
};
const readZip=async buf=>{
  const v=new DataView(buf),u=new Uint8Array(buf),dec=new TextDecoder();let e=-1;
  for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('not a zip');
  const n=v.getUint16(e+10,true),out=[];let p=v.getUint32(e+16,true);
  for(let k=0;k<n;k++){
    if(v.getUint32(p,true)!==0x02014b50)break;
    const method=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true),name=dec.decode(u.subarray(p+46,p+46+nl));
    p+=46+nl+xl+cl;if(name.endsWith('/'))continue;
    const ds=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true),raw=u.subarray(ds,ds+cs);let data;
    if(method===0)data=raw;
    else if(method===8&&window.DecompressionStream)data=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else continue;
    out.push({name,data,text:dec.decode(data)});
  }
  return out;
};
// what modules keep outside notes that is worth backing up
const LSDATA=['wb-exams','wb-results','wb-conf','wb-schemes','wb-days','wb-keys','wb-tasks','wb-prompts','wb-words'],MISCDATA=['cards','draws','pdfs','pdfmarks','audios'];
const mergeData=async(text,made)=>{
  let o;try{o=JSON.parse(text)}catch{return}const swap=v=>{let s=JSON.stringify(v);for(const [a,p] of Object.entries(o.ids||{}))if(/^\w{6,}$/.test(a)&&made.has(p))s=s.split(a).join(made.get(p));return JSON.parse(s)};
  const mix=(a,b)=>Array.isArray(b)?[...new Map([...(Array.isArray(a)?a:[]),...b].map(x=>[JSON.stringify(x),x])).values()]:{...b,...a};
  for(const k of LSDATA)if(o.ls?.[k]&&typeof o.ls[k]==='object')setJ(k,mix(getJ(k,null),swap(o.ls[k])));
  for(const k of MISCDATA)if(o.misc?.[k]&&typeof o.misc[k]==='object')await store.misc.put(k,mix(await store.misc.get(k),swap(o.misc[k])));
  MX.cards?.forget();emit('mods');
};
const buildBackup=async()=>{
  saveNow();const used=new Set(),clean=s=>s.replace(/[\\/:*?"<>|]/g,'').trim();
  const pathFor=(t,f)=>{const base=clean(t).slice(0,60)||'Untitled',dir=normF((f||'').split('/').map(clean).join('/')),pre=dir?dir+'/':'';let nm=pre+base,i=2;while(used.has(nm.toLowerCase()))nm=`${pre}${base} ${i++}`;used.add(nm.toLowerCase());return nm};
  const T=userTpl(),paths=new Map(idx.map(d=>[d.id,pathFor(titleOf(d),d.folder)])),bases=[...paths.values()].map(p=>p.split('/').pop().toLowerCase());
  // links use the file name, with its folder only when two notes share a name
  const names=new Map([...paths].map(([id,p])=>{const b=p.split('/').pop();return [id,bases.filter(x=>x===b.toLowerCase()).length>1?p:b]}));
  const md=(h,name)=>{const div=document.createElement('div');div.innerHTML=h;return {name:name+'.md',text:toMd(div,{file:true,names})}};
  const files=idx.filter(d=>!d.enc).map(d=>md(get('wb-d-'+d.id,''),paths.get(d.id))),notes=idx.length;
  const W=Object.fromEntries(idx.filter(d=>d.ws).map(d=>[d.enc?'.encrypted/'+d.id+'.json':paths.get(d.id)+'.md',d.ws]));if(Object.keys(W).length)files.push({name:'.workspaces.json',text:JSON.stringify(W)});
  // schedules and results refer to notes by id, which changes on import, so the ids are listed with their files
  const ls=Object.fromEntries(LSDATA.map(k=>[k,getJ(k,null)]).filter(x=>x[1])),misc={};for(const k of MISCDATA){const v=await store.misc.get(k).catch(()=>null);if(v)misc[k]=v}
  if(Object.keys(ls).length||Object.keys(misc).length)files.push({name:'.data.json',text:JSON.stringify({ids:Object.fromEntries(idx.map(d=>[d.id,d.enc?'.encrypted/'+d.id+'.json':paths.get(d.id)+'.md'])),ls,misc})});
  for(const [k,pre] of [['pdfs','pdf-'],['audios','audio-']])for(const x of misc[k]||[]){const f=await store.files.get(pre+x.id);if(f)files.push({name:'.files/'+pre+x.id,data:new Uint8Array(await f.arrayBuffer())})}
  // encrypted notes stay encrypted in the backup
  for(const d of idx.filter(d=>d.enc)){await store.settle();const x=(await need('vault')).exportNote(d.id);if(!x)throw new Error('No key details for an encrypted note');files.push({name:`.encrypted/${d.id}.json`,text:JSON.stringify({...x,name:d.name,folder:d.folder})})}
  T.forEach(t=>files.push(md(t.h,pathFor(t.n,'.templates'))));
  const ids=new Set([...idx.map(d=>d.enc?'':get('wb-d-'+d.id,'')),...T.map(t=>t.h)].flatMap(imgIds));
  if(ids.size){const im=await need('images').then(m=>m.zipFiles(ids)).catch(()=>[]);files.push(...im);if(im.length<ids.size)toast('Some images could not be added to the backup')}
  const t=new Date(),ds=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
  return {blob:makeZip(files),name:`distractfree-note-backup-${ds}.zip`,notes};
};
const backupAll=async()=>{
  try{const {blob,name,notes}=await buildBackup();saveBlob(name,blob);set('wb-lastBackup',String(Date.now()));toast(`Backed up ${notes} note${notes>1?'s':''}`)}
  catch(e){toast('The backup could not be made: '+(e?.message||'unknown problem'))}
};
const importFiles=async files=>{
  let n=0,nt=0,last=null;const added=[],book=/\.(xlsx|docx|json)$/i;saveNow();
  const add=(name,text)=>{const parts=name.split('/'),file=parts.pop(),folder=normF(parts.join('/'));
    if(parts[0]==='__MACOSX'||file.startsWith('.'))return;
    if(parts[0]==='.templates'){if(/\.md$/i.test(file)){const T=userTpl(),nm=file.slice(0,-3),h=mdToHtml(text);if(!T.some(t=>t.n===nm&&t.h===h)){T.push({id:nid(),n:nm,h});if(setJ('wb-tpl',T))nt++}}return}
    if(!/\.(md|markdown|txt|text|csv|tsv)$/i.test(file))return;
    last=addDoc(/\.(md|markdown)$/i.test(file)?mdToHtml(text):/\.[ct]sv$/i.test(file)?rowsHtml(parseSep(text.replace(/^\ufeff|\r/g,''),/\.csv$/i.test(file)?',':'\t')):txtToHtml(text),file.replace(/\.[^.]+$/,''),folder);added.push(last);n++};
  for(let f of files){
    try{
      if(/\.dfnbackup$/i.test(f.name)){
        const {unsealFile}=await import('./crypt.js'),p=await ask({title:'Password for this backup',input:true,type:'password',ok:'Open'});if(p===null)continue;
        try{f=new File([await unsealFile(p,await f.arrayBuffer())],'backup.zip')}catch{toast('That password didn’t work, or the file is damaged');return}
      }
      if(/\.zip$/i.test(f.name)||f.type==='application/zip'){
        let all=await readZip(await f.arrayBuffer());if(on('importer')){const I=await need('importer');if(await I.chats(all))continue;all=await I.convert(all)}const WS=(()=>{try{return JSON.parse(all.find(x=>x.name==='.workspaces.json')?.text||'{}')}catch{return {}}})(),made=new Map(),inWs=(x,had)=>{if(last!==had)made.set(x,last);if(typeof WS[x]==='string'&&last!==had){const w=WS[x].slice(0,40),L=getJ('wb-ws',[]);doc(last).ws=w;if(!L.includes(w))setJ('wb-ws',[...L,w])}},im=all.filter(x=>/(^|\/)images\/[^/]+\.(png|jpe?g|gif)$/i.test(x.name)),map=[];
        for(const x of im){const was=x.name.split('/').pop();try{const now=await (await need('images')).restore(was,x.data);if(now!==was)map.push([`(images/${was})`,`(images/${now})`])}catch{toast(`Couldn't read ${was}`)}}
        for(const x of all.filter(x=>/^\.encrypted\/[^/]+\.json$/.test(x.name))){try{const o=JSON.parse(x.text),h=await (await need('vault')).importNote(o);if(h===null)break;last=addDoc(h,String(o.name||''),normF(String(o.folder||'')));added.push(last);n++;inWs(x.name)}catch{toast('An encrypted note could not be opened');break}}
        for(const x of all)if(!im.includes(x)&&!/^\.(encrypted|files)\//.test(x.name)){const had=last;add(x.name,map.reduce((s,[a,b])=>s.split(a).join(b),x.text));inWs(x.name,had)}setJ('wb-index',idx);const data=all.find(x=>x.name==='.data.json');if(data)await mergeData(data.text,made);for(const x of all){const n=x.name.match(/^\.files\/((?:pdf|audio)-\w+)$/);if(n)await store.files.put(n[1],new Blob([x.data]))}}
      else if(book.test(f.name)){
        const k=/docx$/i.test(f.name)?'wordin':'importer';if(!on(k)){offer(k,true);return}
        const h=await (await need(k)).open(f);if(h===null)continue;for(const [name,html] of h){last=addDoc(html,name);added.push(last);n++}
      }
      else if(/\.(md|markdown|txt|text|csv|tsv)$/i.test(f.name)||f.type.startsWith('text/'))add(f.webkitRelativePath||f.name,await f.text())}
    catch(e){console.error(e);toast(`Couldn't read ${f.name}`);if(files.length===1)return}
  }
  // point [[links]] at their notes now, so renaming a note later doesn't break them
  added.forEach(id=>{const h=get('wb-d-'+id,'');if(!h.includes('class="nl"'))return;const t=document.createElement('template');t.innerHTML=h;t.content.querySelectorAll('a.nl').forEach(a=>{const d=findNote(a.textContent);if(d)a.dataset.note=d.id});set('wb-d-'+id,t.innerHTML)});
  if(last){load(last);renderList()}
  if(!n&&!nt&&files.every(f=>/\.(json|docx|xlsx|zip)$/i.test(f.name)))return;
  toast(n?`Imported ${n} note${n>1?'s':''}`:nt?`Imported ${nt} template${nt>1?'s':''}`:'No .md, .txt or .csv files found');
};
const fileIn=$('file');
fileIn.onchange=()=>{importFiles([...fileIn.files]);fileIn.value=''};
$('backupBtn').onclick=backupAll;$('importBtn').onclick=()=>fileIn.click();
addEventListener('dragover',e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()});
addEventListener('drop',e=>{if(e.dataTransfer?.files.length){e.preventDefault();const f=[...e.dataTransfer.files],pdfs=f.filter(x=>/\.pdf$/i.test(x.name)),docs=f.filter(x=>!x.type.startsWith('image/')&&!pdfs.includes(x));addImages(f);if(pdfs.length){if(on('pdf'))call('pdf','addFiles',pdfs);else offer('pdf',true)}if(docs.length)importFiles(docs)}});
const expo=a=>{
  closePops();saveNow();
  if(a==='md'){const md=toMd(ed,{file:true}),ids=imgIds(ed.innerHTML);
    if(!ids.length)download('md',md,'text/markdown');
    else need('images').then(m=>m.zipFiles(new Set(ids))).catch(()=>[]).then(f=>{saveBlob(fname()+'.zip',makeZip([{name:fname()+'.md',text:md},...f]));toast('Saved as a .zip with its images')})}
  else if(a==='txt')download('txt',textOf());
  else if(a==='html')htmlExport().then(h=>download('html',h,'text/html'));
  else if(a==='docx')saveDocx();
  else if(a==='copy')copyText(toMd(ed));
  else if(a==='rich')copyRich();
  else if(a==='share')share();
  else if(a==='print'){if(B.classList.contains('quiz'))toggleQuiz(false);setTimeout(()=>window.print(),50)}
  else if(a==='link')linkFile();
  else if(a==='open'||a==='import')fileIn.click();
  else if(a==='backup')backupAll();
};
$('exp').onclick=e=>{const b=e.target.closest('button');if(b?.dataset.call){closePops();saveNow();const [k,f]=b.dataset.call.split('.');call(k,f)}else if(b?.dataset.a)expo(b.dataset.a)};

// ---------- command palette ----------
const pal=$('pal'),pq=$('pq'),pl=$('pl');let PA=[],PI=[],pi=0,pMode='all',pSel=null;
const commandList=()=>[
  ['New note','',()=>newDoc()],['Today’s note','daily note',()=>daily()],['Save this note as a template','',saveTpl],...userTpl().map(t=>['New note: '+t.n,'your template',()=>newFromUser(t.id)]),['Trash','deleted notes',openTrash],['New note: Revision notes','template',()=>newFromTpl('rev')],['New note: Practical write-up','template',()=>newFromTpl('prac')],
  ['Find and replace',MK+'+F',()=>openFind(false)],['Outline panel','',()=>toggleOutline()],['Focus mode',MK+'+Shift+F',()=>toggleFocus()],...(on('exam')?[['Self-test: hide answers','',()=>toggleQuiz()],['New note: Exam practice','template',()=>newFromTpl('exam')],['Insert question','Q + marks',()=>run('question')]]:[]),['Modules: turn features on or off','',openMods],
  ['Version history','',openHist],['Settings','',()=>openPop($('set'),$('setBtn'))],['Switch theme','',()=>$('themeBtn').click()],['Show / hide sidebar',MK+'+\\',()=>toggleSide()],
  ['Set folder for this note','',setFolder],['Pin / unpin this note','',()=>togglePin()],['Delete this note','',()=>delDoc(cur)],['Expand all folded headings','',unfoldAll],
  ['Insert table','',()=>run('table')],...(on('maths')?[['Insert maths','LaTeX',()=>run('math')]]:[]),['Insert code block','',()=>run('pre')],['Insert divider','',()=>run('hr')],['Insert callout','',()=>run('callout')],['Insert toggle','',()=>run('toggle')],['Insert table of contents','',()=>run('toc')],['Insert today’s date','',()=>run('date')],...(on('images')?[['Insert image','',()=>run('image')]]:[]),
  ['Turn into another block…','',()=>turnMenu()],['Move block up','Alt+↑',()=>moveBlk(-1)],['Move block down','Alt+↓',()=>moveBlk(1)],['Duplicate block','Alt+Shift+↓',()=>dupBlk()],['Insert checklist','',()=>run('task')],
  ['Save as Markdown (.md)',MK+'+S',()=>expo('md')],['Save as plain text (.txt)','',()=>expo('txt')],['Save as web page (.html)','',()=>expo('html')],['Copy as Markdown','',()=>expo('copy')],['Print / save as PDF','',()=>expo('print')],
  ...(on('docx')?[['Save as Word (.docx)','',()=>expo('docx')]]:[]),['Copy with formatting','for Docs, Word, Notion',()=>expo('rich')],...(navigator.share?[['Share this note','',()=>expo('share')]]:[]),
  ...modCommands(),...(on('board')&&curTable()?[['Open table as board','',()=>openBoard(curTable())]]:[]),
  ['Auto-save to a file on disk','',linkFile],['Back up all notes (.zip)','',backupAll],['Import notes (.zip, .md, .txt)','',()=>fileIn.click()],['Keyboard shortcuts',MK+'+/',()=>openKeys()],['Guides and help','',()=>{saveNow();location.href='/guides/'}],['Home page','',()=>{saveNow();location.href='/?home'}]
];
const palRender=()=>{
  const q=pq.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let list=PA.filter(x=>{const s=(x.t+' '+x.h).toLowerCase();return q.every(w=>s.includes(w))});
  if(q.length)list=list.map((x,i)=>[x,(x.t.toLowerCase().startsWith(q[0])?0:1),i]).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).map(x=>x[0]);
  PI=list.slice(0,80);pi=Math.min(pi,Math.max(0,PI.length-1));
  pl.innerHTML=PI.map((x,i)=>`<button data-i="${i}" class="${i===pi?'sel':''}"><span>${esc(x.t)}</span><small>${esc(x.h)}</small></button>`).join('')||'<p class="muted">Nothing found</p>';
  pl.querySelector('.sel')?.scrollIntoView({block:'nearest'});
};
const openPal=mode=>{
  pMode=mode;pSel=keepSel();closePops();closeMenu();saveNow();
  PA=[];
  if(mode!=='notes')commandList().forEach(([t,h,f])=>PA.push({t,h,f,k:'cmd'}));
  const seen=d=>{const i=recent.indexOf(d.id);return i<0?99:i};
  const ns=idx.filter(d=>visible(d)&&(d.id!==cur||mode==='notes')).sort((a,b)=>seen(a)-seen(b)||b.updated-a.updated).map(d=>({t:titleOf(d),h:(seen(d)<99?'Recent':'Note')+(d.folder?' · '+d.folder:''),f:()=>load(d.id),k:'note'}));
  PA=mode==='notes'?ns:[...ns.filter(x=>x.h.startsWith('Recent')).slice(0,5),...PA,...ns.filter(x=>!x.h.startsWith('Recent')),...ns.filter(x=>x.h.startsWith('Recent')).slice(5)];
  if(mode!=='notes')HSall().forEach(h=>PA.push({t:h.textContent.replace(/​/g,'').trim()||'Heading',h:h.dataset.badge?'Question · '+h.dataset.badge:'Heading',f:()=>jumpTo(h),k:'h'}));
  pq.value='';pq.placeholder=mode==='notes'?'Jump to a note…':'Type a command, note or heading…';pi=0;palRender();pal.showModal();pq.focus();
};
const palRun=i=>{const x=PI[i];if(!x)return;pal.close();if(x.k==='cmd')restoreSel(pSel);x.f()};
pq.oninput=()=>{pi=0;palRender()};
pq.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(PI.length){pi=(pi+(e.key==='ArrowDown'?1:-1)+PI.length)%PI.length;palRender()}}else if(e.key==='Enter'){e.preventDefault();palRun(pi)}};
pl.onclick=e=>{const b=e.target.closest('button');if(b)palRun(+b.dataset.i)};
pal.addEventListener('click',e=>{if(e.target===pal)pal.close()});
$('palBtn').onclick=()=>openPal('all');

// ---------- shortcuts sheet ----------
const KEYS=[[MK+'+P','Command palette: every action, note and heading'],[MK+'+O','Jump to a note'],[MK+'+F  /  '+MK+'+H','Find  /  replace'],[MK+'+S','Save as .md (or to the linked file)'],[MK+'+Z  /  '+MK+'+Shift+Z','Undo  /  redo'],[MK+'+B  /  '+MK+'+I','Bold  /  italic'],[MK+'+K','Add or edit a link'],[MK+'+Shift+F','Focus mode'],[MK+'+\\','Show or hide notes'],[MK+'+Shift+V','Paste without formatting'],[MK+'+/','This list'],['/','Insert a block (start of a line)'],['[[','Link to another note'],['#tag','Tag a note, then filter by it in the sidebar'],['\\','Insert a symbol: \\ohm  \\micro  \\degree…'],['#  ##  ###','Headings (then space)'],['-  1.  []  >','Bullet, numbered, checklist, quote'],['```  ---','Code block, divider'],['**b**  *i*  `c`  ~~s~~  ==h==','Inline formatting'],['" \'  --  ->  ...','Smart quotes, dashes, arrows, ellipsis'],['Backspace','Right after a shortcut: undo it'],['Alt+↑  /  Alt+↓','Move the block, list item or table row'],['Alt+Shift+↓','Duplicate the block'],['Tab  /  Shift+Tab','Indent list  /  next or previous table cell'],['```python  (then Enter)','Code block in a language: js, py, java, cpp, cs, html, css, json, sql, bash'],['In code: Tab  /  Shift+Tab','Indent  /  outdent the selected lines'],['In code: '+MK+'+/','Comment or uncomment lines'],['In code: Shift+Enter (or Enter on 2 empty lines)','Leave the code block'],['In code: Backspace at the start, twice','Delete the code block (or use Delete on its bar)'],['In code: '+MK+'+A','Select just the code (press again for the whole note)'],['Click left of a heading','Fold or unfold its section'],['Esc','Close menus, find, focus or self-test']];
$('kl').innerHTML=KEYS.map(([k,d])=>`<kbd>${esc(k)}</kbd><span>${esc(d)}</span>`).join('');
const combo=e=>{const k=e.code.startsWith('Key')?e.code.slice(3):e.code.startsWith('Digit')?e.code.slice(5):e.key.length===1?e.key.toUpperCase():e.key;return e.ctrlKey||e.metaKey||e.altKey||/^F\d+$/.test(k)?[(e.ctrlKey||e.metaKey)&&'Ctrl',e.altKey&&'Alt',e.shiftKey&&'Shift',k].filter(Boolean).join('+'):''};
document.addEventListener('keydown',e=>{
  if(!on('keys')||e.repeat||document.querySelector('dialog[open]'))return;const t=getJ('wb-keys',{})[combo(e)||' '];if(!t)return;
  const c=commandList().find(x=>x[0]===t);if(c){e.preventDefault();e.stopPropagation();c[2]()}
},true);
const openKeys=()=>{closePops();$('keys').showModal()};
$('kClose').onclick=()=>$('keys').close();$('keysBtn').onclick=openKeys;
$('keys').addEventListener('click',e=>{if(e.target===$('keys'))$('keys').close()});

// ---------- global keys ----------
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]'))return;
  const mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();
  if(mod&&k==='s'){e.preventDefault();saveNow();if(fh&&fhDoc===cur){writeFile();toast('Saved to '+fh.name)}else expo('md');return}
  if(mod&&e.shiftKey&&k==='f'){e.preventDefault();toggleFocus();return}
  if(mod&&k==='f'){e.preventDefault();openFind(false);return}
  if(mod&&k==='h'){e.preventDefault();openFind(true);return}
  if(mod&&k==='p'){e.preventDefault();openPal('all');return}
  if(mod&&k==='o'){e.preventDefault();openPal('notes');return}
  if(mod&&(k==='/'||e.code==='Slash')){e.preventDefault();openKeys();return}
  if(mod&&(k==='\\'||e.code==='Backslash')){e.preventDefault();toggleSide();return}
  if(e.key==='?'&&!e.target.closest('input,textarea,select,[contenteditable=true]')){e.preventDefault();openKeys();return}
  if(e.key==='Escape'){
    if(M){closeMenu();return}
    if(document.querySelector('.pop.on:not(#menu)'))closePops();
    else if(B.classList.contains('quiz'))toggleQuiz(false);
    else if(B.classList.contains('finding'))closeFind();
    else if(B.classList.contains('focus'))toggleFocus(false);
  }
});
addEventListener('beforeprint',()=>{saveNow();tb.classList.remove('on')});
addEventListener('beforeunload',()=>{saveNow();savePos()});
addEventListener('pagehide',()=>{saveNow();savePos()});
document.addEventListener('click',e=>{if(e.target.closest('a[href^="/"]')){saveNow();savePos()}},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){saveNow();savePos()}});

// ---------- init ----------
const api={keep:()=>set('wb-d-'+cur,serialize()),get,plainBlocks,titleOf,linkKey,findNote,inTrash,addDoc,renderList:()=>renderList(),docs:()=>idx,nid,set,insBlock,restoreSel,$,esc,ask,manual,schedule,refreshSoon,refresh,colsOf,setCols,bodyRows,cellText,setCell,optsOf,caretTo,ed,S,MK,saveSet,doc,toMd,count,toast,copySync,keepSel,openPop,closePops,saveNow,store,on,need,setMod,view,load,titleUI,saveIndex:()=>setJ('wb-index',idx),buildBackup,backupAll,importFiles,putDoc,exportClone,withNotes,htmlExport,rowsHtml,parseSep,okUrl,offer,copyText,saveBlob,pickFiles:()=>fileIn.click(),hook,openPal,commandList,combo,renderMath,renderImages:r=>{if(on('images'))need('images').then(m=>m.hydrate(r),()=>{})},visible,folders,normF,delDoc:id=>delDoc(id),reload:()=>{dirty=false;loaded=false;load(cur)},codeText,mdToHtml,ex,langOf,output,closeOutput,openMenu,findText:t=>{sel().removeAllRanges();openFind(false);$('fre').classList.remove('on');fq.value=t;search();if(F[fi])reveal(F[fi])},makeZip,readZip,curTable,questions:()=>{analyze();return QS}};
ed.dataset.k=MK+'+P';
if(!Array.isArray(idx)||!idx.length){
  const oldH=get('writebox-dark-html'),oldT=get('writebox-dark');
  const h=oldH??(oldT?txtToHtml(oldT):'');
  idx=[];const id=addDoc(h);set('wb-cur',id);
}
idx.forEach(d=>{d.folder=normF(d.folder);d.pin??=false});
purge(x=>Date.now()-x.t>30*864e5);
applyTheme(themePref);
applySet();
B.classList.toggle('noside',!S.side);$('sideBtn').classList.toggle('on',S.side);
B.classList.toggle('ol',S.ol);$('olBtn').classList.toggle('on',S.ol);
const c0=get('wb-cur');
load(idx.some(d=>d.id===c0)?c0:[...idx].sort((a,b)=>b.updated-a.updated)[0].id);
applyMods();
if(get('wb-has-images'))setTimeout(cleanImages,8000);
if(window.__note){const t=window.__note;delete window.__note;if(on('present'))call('present','receive',t);else offer('present',true)}
if(!P[cur]?.c)ed.focus();
if(!get('wb-since'))set('wb-since',String(Date.now()));
{
  const now=Date.now(),lb=+get('wb-lastBackup',0),since=+get('wb-since',now),nag=+get('wb-nag',0);
  const hasWords=idx.some(d=>d.first);
  if(hasWords&&now-Math.max(lb,since)>7*864e5&&now-nag>864e5){set('wb-nag',String(now));setTimeout(()=>toast(lb?'It’s been a week since your last backup':'Back up your notes? Browser storage can be cleared',{label:'Back up',fn:backupAll}),1500)}
}

// opening the notes can take longer than the page itself, so load may already have happened
if(import.meta.env.PROD&&'serviceWorker' in navigator){const reg=()=>navigator.serviceWorker.register('/sw.js').catch(()=>{});if(document.readyState==='complete')reg();else addEventListener('load',reg)}
