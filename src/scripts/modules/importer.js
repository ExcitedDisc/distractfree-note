// Imports from other apps: Obsidian, Notion, Excel, and ChatGPT or Claude chat exports.
let A;
const HASH=/ ?[0-9a-f]{32}(?=$|\.|_all\.)/i,PIC=/\.(png|jpe?g|gif|webp|svg|bmp|avif)$/i,TEXT=/\.(md|markdown|txt|csv|tsv)$/i;
const CALLS={abstract:'note',summary:'note',tldr:'note',info:'note',todo:'note',question:'note',help:'note',faq:'note',example:'note',quote:'note',cite:'note',success:'tip',check:'tip',done:'tip',hint:'tip',caution:'warning',danger:'warning',error:'warning',bug:'warning',failure:'warning',fail:'warning',missing:'warning',attention:'warning'};
const MIME={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',svg:'image/svg+xml',bmp:'image/bmp',avif:'image/avif'};
const base=p=>p.split('/').pop(),bare=p=>base(p).replace(/\.[^.]+$/,''),un=s=>{try{return decodeURIComponent(s)}catch{return s}};
// edits text outside fenced code
const prose=(t,f)=>t.split(/(^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$)/m).map((s,i)=>i%2?s:f(s)).join('');

const front=t=>{
  const m=t.match(/^\ufeff?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);if(!m)return t;
  const o={};let k='';
  for(const l of m[1].split(/\r?\n/)){const a=l.match(/^([\w][\w -]*):\s*(.*)$/),b=l.match(/^\s*-\s+(.*)$/);if(a){k=a[1];o[k]=a[2].trim()?a[2].replace(/^\[|\]$/g,'').split(a[2].startsWith('[')?',':'\n').map(s=>s.trim()):[]}else if(b&&k)o[k].push(b[1].trim())}
  const clean=s=>s.replace(/^["']|["']$/g,''),key=Object.keys(o).find(k=>/^tags?$/i.test(k)),tags=(o[key]||[]).flatMap(s=>clean(s).split(/[\s,]+/)).map(s=>s.replace(/^#/,'')).filter(s=>/^\p{L}/u.test(s));
  const rest=Object.entries(o).filter(([n,v])=>n!==key&&v.some(Boolean)).map(([n,v])=>`- ${n}: ${v.map(clean).join(', ')}`);
  return (rest.length?`<details>\n<summary>Properties</summary>\n\n${rest.join('\n')}\n\n</details>\n\n`:'')+t.slice(m[0].length).trimStart()+(tags.length?'\n\n'+tags.map(s=>'#'+s).join(' '):'');
};

// Rewrites another app's files the way this editor's own backups look. Our own backups pass through untouched.
export const convert=async files=>{
  files=files.filter(f=>!/(^|\/)(__MACOSX|\.trash|\.git)\//.test(f.name)&&!/(^|\/)\.DS_Store$/.test(f.name));
  for(const z of files.filter(f=>/\.zip$/i.test(f.name)))try{files=files.filter(f=>f!==z).concat((await A.readZip(z.data.slice().buffer)).filter(f=>!f.name.startsWith('__MACOSX/')))}catch{}
  const notion=files.some(f=>/ [0-9a-f]{32}(_all)?\.(md|csv)$/i.test(f.name)),md=files.filter(f=>/\.(md|markdown)$/i.test(f.name));
  const foreign=notion||files.some(f=>/(^|\/)\.obsidian\//.test(f.name))||files.some(f=>PIC.test(f.name)&&!/^images\/[\w-]+\.(png|jpe?g|gif)$/i.test(f.name))||md.some(f=>/^\ufeff?---\r?\n[\s\S]*?\n---/.test(f.text)||/!\[\[[^\]]+\.\w{2,5}(\|[^\]]*)?\]\]/.test(f.text));
  if(!foreign||files.some(f=>f.name==='.data.json'))return files;
  const vault=files.find(f=>/(^|\/)\.obsidian\//.test(f.name))?.name.split('.obsidian/')[0]||'',keep=files.filter(f=>f.name.startsWith(vault)&&!/(^|\/)\./.test(f.name.slice(vault.length))).map(f=>({...f,name:f.name.slice(vault.length)}));
  const pics=keep.filter(f=>PIC.test(f.name)),ids=new Map(),by=new Map(pics.map(f=>[f.name.toLowerCase(),f]));pics.forEach(f=>{const b=base(f.name).toLowerCase();if(!by.has(b))by.set(b,f)});
  const img=async(ref,from)=>{
    const r=un(ref).replace(/^\.\//,'').toLowerCase(),dir=from.toLowerCase().split('/').slice(0,-1);let q=r;const up=[...dir];while(q.startsWith('../')){q=q.slice(3);up.pop()}
    const f=by.get([...up,q].join('/'))||by.get(r)||by.get(base(r));if(!f)return null;
    if(!ids.has(f)){let id=null;if(A.on('images'))try{id=await (await A.need('images')).importFile(new File([f.data],base(f.name),{type:MIME[f.name.split('.').pop().toLowerCase()]}))}catch{}ids.set(f,id)}
    return ids.get(f);
  };
  const swap=async(t,re,fn)=>{const ms=[...t.matchAll(re)];let o='',at=0;for(const m of ms){o+=t.slice(at,m.index)+await fn(m);at=m.index+m[0].length}return o+t.slice(at)};
  const label=s=>s.replace(/[[\]|]/g,' ').trim(),out=[];let lost=0;
  for(const f of keep){
    if(!TEXT.test(f.name)){if(!PIC.test(f.name)&&!/\.(html?|json|canvas|base)$/i.test(f.name))lost++;continue}
    let name=f.name,text=f.text;
    if(notion){if(/\.csv$/i.test(name)&&!/_all\.csv$/i.test(name)&&keep.some(x=>x.name===name.replace(/\.csv$/i,'_all.csv')))continue;name=name.split('/').map(s=>s.replace(HASH,'').replace(/_all(?=\.csv$)/i,'').trim()).join('/')}
    if(/\.(md|markdown)$/i.test(name)){
      text=front(text.replace(/\r/g,''));
      if(notion){const h=text.match(/^# (.*)\n*/);if(h&&h[1].trim().slice(0,40)===bare(name).slice(0,40))text=text.slice(h[0].length)}
      const parts=text.split(/(^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$)/m);
      for(let i=0;i<parts.length;i+=2){
        let s=parts[i];
        s=await swap(s,/!\[\[([^\]|#]+\.\w{2,5})(?:\|([^\]]*))?\]\]/g,async m=>{if(!PIC.test(m[1]))return `[[${m[1]}]]`;const id=await img(m[1],f.name),w=/^\d+/.exec(m[2]||'');return id?`![${label(bare(m[1]))}${w?'|'+Math.max(10,Math.min(100,Math.round(w[0]/7))):''}](images/${id})`:`(picture: ${base(m[1])})`});
        s=await swap(s,/!\[([^\]]*)\]\(<?([^)>\s]+(?: [^)>]+)?)>?\)/g,async m=>{if(/^images\/[\w-]+\.\w+$/.test(m[2])&&[...ids.values()].includes(m[2].slice(7)))return m[0];if(/^(https?|data):/i.test(m[2]))return `[${m[1]||'Picture'}](${m[2]})`;const id=await img(m[2],f.name);return id?`![${label(m[1])}](images/${id})`:`(picture: ${un(base(m[2]))})`});
        s=s.replace(/\[([^\]]+)\]\(<?([^)>:]+\.(?:md|csv))(?:#[^)>]*)?>?\)/gi,(m,t,u)=>`[[${notion?bare(un(u)).replace(/_all$/,'').replace(HASH,'').trim():bare(un(u))}]]`)
          .replace(/(!?)\[\[([^\]|#]*)(#[^\]|]*)?(?:\|([^\]]*))?\]\]/g,(m,e,t,h,a)=>e?`![[${t}${h||''}]]`:!t?(a||h?.slice(1)||''):a&&a.trim()!==t.trim()?`${a} ([[${t}]])`:`[[${t}]]`)
          .replace(/^(\s*>\s*\[!)(\w+)(\])[-+]?/gm,(m,a,k,b)=>a+(CALLS[k.toLowerCase()]||k)+b)
          .replace(/^\$\$[ \t]*\n?([\s\S]+?)\n?[ \t]*\$\$[ \t]*$/gm,(m,x)=>`$${x.replace(/\s*\n\s*/g,' ').trim()}$`)
          .replace(/<aside>\s*([\s\S]*?)\s*<\/aside>/g,(m,x)=>'> [!note]\n'+x.split('\n').filter(l=>l.trim()).map(l=>'> '+l).join('\n'));
        parts[i]=s;
      }
      text=parts.join('');
    }
    out.push({name,text,data:f.data});
  }
  if(lost)setTimeout(()=>A.toast(`${lost} attachment${lost>1?'s were':' was'} not imported: only notes and pictures are`),2500);
  return out;
};

// ---------- Excel ----------
const xml=t=>new DOMParser().parseFromString(t,'application/xml'),all=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
const col=r=>[...r.replace(/\d+/g,'')].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;
export const sheets=async buf=>{
  const z=new Map((await A.readZip(buf)).map(f=>[f.name,f.text])),book=z.get('xl/workbook.xml');if(!book)throw new Error('Not a spreadsheet');
  const str=z.has('xl/sharedStrings.xml')?all(xml(z.get('xl/sharedStrings.xml')),'si').map(s=>all(s,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')):[];
  const st=z.has('xl/styles.xml')?xml(z.get('xl/styles.xml')):null,fmt=new Map(st?all(st,'numFmt').map(n=>[n.getAttribute('numFmtId'),n.getAttribute('formatCode')]):[]);
  const xf=st&&all(st,'cellXfs')[0]?all(all(st,'cellXfs')[0],'xf').map(x=>{const id=+x.getAttribute('numFmtId'),c=(fmt.get(String(id))||'').replace(/"[^"]*"|\[[^\]]*\]|\\./g,'');return {date:(id>=14&&id<=22)||(id>=45&&id<=47)||/[ymdhs]/i.test(c)&&!/general/i.test(c),time:(id>=18&&id<=21)||id>=45&&id<=47||/h/i.test(c)&&!/[yd]/i.test(c),both:id===22||/h/i.test(c)&&/[yd]/i.test(c),pc:id===9||id===10||/%/.test(c)}}):[];
  const B=xml(book),d1904=/^(1|true)$/.test(all(B,'workbookPr')[0]?.getAttribute('date1904')||''),rel=new Map(all(xml(z.get('xl/_rels/workbook.xml.rels')),'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')])),out=[];
  const show=(v,s)=>{const f=xf[s];if(!f||v===''||isNaN(v))return v;if(f.pc)return +(v*100).toFixed(4)+'%';if(!f.date)return v;const t=new Date(Math.round((+v+(d1904?1462:0)-25569)*86400)*1000).toISOString();return f.time?t.slice(11,16):t.slice(0,10)+(f.both?' '+t.slice(11,16):'')};
  for(const s of all(B,'sheet')){
    const t=rel.get(s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id'))||'',src=z.get(t.startsWith('/')?t.slice(1):'xl/'+t);if(!src)continue;
    const rows=[];let cut=false;
    for(const r of all(xml(src),'row')){
      const i=(+r.getAttribute('r')||rows.length+1)-1;if(rows.length>=2000||i>20000){cut=true;break}const row=[];let n=0;
      for(const c of all(r,'c')){const k=c.getAttribute('r')?col(c.getAttribute('r')):n;n=k+1;if(k>199)continue;const ty=c.getAttribute('t'),v=all(c,'v')[0]?.textContent??'';row[k]=ty==='s'?str[+v]??'':ty==='inlineStr'?all(c,'t').map(t=>t.textContent).join(''):ty==='b'?(v==='1'?'TRUE':'FALSE'):ty==='str'||ty==='e'?v:show(v&&!isNaN(v)?String(+(+v).toPrecision(15)):v,+(c.getAttribute('s')||0))}
      if(row.some(x=>x))rows.push(Array.from(row,x=>x??''));
    }
    const w=Math.max(0,...rows.map(r=>r.length));if(w)out.push({name:s.getAttribute('name')||'Sheet',rows:rows.map(r=>Array.from({length:w},(_,i)=>String(r[i]??''))),cut});
  }
  return out;
};

// ---------- ChatGPT and Claude exports ----------
const said=c=>typeof c==='string'?c:Array.isArray(c)?c.map(said).filter(Boolean).join('\n\n'):c?.type==='text'||c?.text?c.text||'':c?.parts?said(c.parts):'';
const talk=c=>{
  if(Array.isArray(c.chat_messages))return {name:c.name||'Claude chat',t:Date.parse(c.updated_at||c.created_at)||0,by:'Claude',msgs:c.chat_messages.map(m=>({me:m.sender==='human',text:said(m.content?.length?m.content:m.text)||m.text||''}))};
  if(c.mapping){let id=c.current_node,l=[],n=0;if(!c.mapping[id])id=Object.keys(c.mapping).at(-1);while(id&&c.mapping[id]&&n++<5000){const m=c.mapping[id].message;if(m&&/^(user|assistant)$/.test(m.author?.role)&&(!m.recipient||m.recipient==='all')&&/^(text|multimodal_text)$/.test(m.content?.content_type||'text'))l.push({me:m.author.role==='user',text:said(m.content)});id=c.mapping[id].parent}return {name:c.title||'ChatGPT chat',t:(c.update_time||c.create_time||0)*1000,by:'ChatGPT',msgs:l.reverse()}}
  return null;
};
export const chats=async files=>{const f=files.filter(x=>/(^|\/)conversations(-\d+)?\.json$/.test(x.name));if(!f.length)return false;const l=[];for(const x of f)try{const j=JSON.parse(x.text);l.push(...(Array.isArray(j)?j:[j]))}catch{}return pickChats(l)};
const pickChats=raw=>{
  const L=raw.map(c=>c&&talk(c)).filter(c=>c?.msgs.some(m=>m.text.trim())).sort((a,b)=>b.t-a.t);if(!L.length)return false;
  if(L.length===1){addChat(L[0],true);return true}
  const S=new Set();let q='';
  A.view('Import chats',el=>{
    el.innerHTML=`<p>${L.length} chats found. Each one you choose becomes a note in the “AI chats” folder.</p><div class="acts"><input type="search" placeholder="Filter" aria-label="Filter"><button class="pill" data-p="all">Choose all shown</button></div><div class="pick"></div><div class="acts"><button class="pill pri" data-p="ok">Import</button><span class="muted" role="status">0 chosen</span></div>`;
    const list=()=>L.map((c,i)=>[c,i]).filter(([c])=>c.name.toLowerCase().includes(q)),n=()=>el.querySelector('[role=status]').textContent=S.size+' chosen';
    const draw=()=>{const l=list();el.querySelector('.pick').innerHTML=l.slice(0,300).map(([c,i])=>`<label><input type="checkbox" value="${i}"${S.has(i)?' checked':''}> ${A.esc(c.name)} <small>${c.by}${c.t?' · '+new Date(c.t).toLocaleDateString():''}</small></label>`).join('')+(l.length>300?'<p>Type to narrow the list.</p>':'');n()};draw();
    el.oninput=e=>{if(e.target.type==='search'){q=e.target.value.toLowerCase();draw()}};
    el.onchange=e=>{if(e.target.type==='checkbox'){S[e.target.checked?'add':'delete'](+e.target.value);n()}};
    el.onclick=e=>{const p=e.target.closest('[data-p]')?.dataset.p;if(p==='all'){list().forEach(([,i])=>S.add(i));draw()}else if(p==='ok'){if(!S.size)return A.toast('Choose some chats first');A.$('mp').close();const ids=[...S].map(i=>addChat(L[i]));A.load(ids[0]);A.toast(`Imported ${ids.length} chat${ids.length>1?'s':''}`)}};
  });
  return true;
};
const addChat=(c,open)=>{
  const id=A.addDoc(c.msgs.filter(m=>m.text.trim()).map(m=>`<h2>${m.me?'You':c.by}</h2>`+A.mdToHtml(prose(m.text,s=>s.replace(/^\s*#{1,6}\s+/gm,'### ').replace(/\\\[\s*([\s\S]+?)\s*\\\]|\\\(\s*(.+?)\s*\\\)/g,(x,a,b)=>`$${(a||b).replace(/\s*\n\s*/g,' ')}$`)))).join(''),c.name.replace(/\s+/g,' ').slice(0,80),'AI chats');
  if(open){A.load(id);A.toast('Chat imported')}return id;
};

// [name, html] for each note a file holds, or null when it was dealt with here
export const open=async f=>{
  if(/\.json$/i.test(f.name)){let j;try{j=JSON.parse(await f.text())}catch{A.toast('That file isn’t valid JSON');return null}if(!pickChats(Array.isArray(j)?j:j.conversations||[j]))A.toast('No ChatGPT or Claude chats were found in that file');return null}
  const s=await sheets(await f.arrayBuffer()),n=bare(f.name);if(!s.length){A.toast('That spreadsheet is empty');return null}
  if(s.some(x=>x.cut))setTimeout(()=>A.toast('Long sheets were cut to their first 2,000 rows'),2500);
  return s.map(x=>[s.length>1?`${n} – ${x.name}`:n,A.rowsHtml(x.rows)+'<p><br></p>']);
};
const choose=(accept,fn,dir)=>{const i=document.createElement('input');i.type='file';i.accept=accept;if(dir)i.webkitdirectory=true;i.onchange=()=>{if(i.files.length)fn([...i.files])};i.click()};
export const table=()=>{
  const r=A.keepSel();
  choose('.xlsx,.csv,.tsv',async([f])=>{
    try{
      const s=/\.xlsx$/i.test(f.name)?await sheets(await f.arrayBuffer()):[{name:f.name,rows:A.parseSep((await f.text()).replace(/^\ufeff|\r/g,''),/\.csv$/i.test(f.name)?',':'\t')}];
      if(!s.length)return A.toast('That file is empty');
      const put=x=>{A.restoreSel(r);const d=document.createElement('div');d.innerHTML=A.rowsHtml(x.rows);const t=d.firstChild;A.manual(()=>{A.insBlock(t);A.caretTo(t.querySelector('th,td'))});A.schedule();A.refreshSoon();if(x.cut)A.toast('Only the first 2,000 rows were added')};
      if(s.length===1)return put(s[0]);
      A.view('Which sheet?',el=>{el.innerHTML=`<div class="pick">${s.map((x,i)=>`<button data-i="${i}">${A.esc(x.name)} <small>${x.rows.length} rows</small></button>`).join('')}</div>`;el.onclick=e=>{const b=e.target.closest('[data-i]');if(b){A.$('mp').close();put(s[b.dataset.i])}}});
    }catch(e){console.error(e);A.toast('Could not read that file')}
  });
};
const folder=files=>{A.toast('Reading the folder…');Promise.all(files.filter(f=>TEXT.test(f.name)||PIC.test(f.name)||/\/\.obsidian\/app\.json$/.test(f.webkitRelativePath)).map(async f=>{const data=new Uint8Array(await f.arrayBuffer());return {name:f.webkitRelativePath.split('/').slice(1).join('/'),data}})).then(l=>l.length?A.importFiles([new File([A.makeZip(l)],'folder.zip',{type:'application/zip'})]):A.toast('No notes were found in that folder'))};
export const home=()=>A.view('Import from another app',el=>{
  el.innerHTML=`<p>Files are read in this browser and are not uploaded.</p><h3>Obsidian</h3><p>Choose your vault folder. Links, tags, pictures and callouts are kept.</p><div class="acts"><button class="pill" data-x="dir">Choose vault folder…</button><button class="pill" data-x="zip">Choose a .zip…</button></div><h3>Notion</h3><p>In Notion, open Settings → Export all workspace content → Markdown &amp; CSV, then choose the .zip.</p><div class="acts"><button class="pill" data-x="zip">Choose the .zip…</button></div><h3>Excel or CSV</h3><p>Each sheet becomes a note with a table.</p><div class="acts"><button class="pill" data-x="xls">Choose a spreadsheet…</button><button class="pill" data-x="tab">Insert into this note…</button></div><h3>ChatGPT or Claude</h3><p>Export your data from the service’s settings, then choose the .zip or conversations.json.</p><div class="acts"><button class="pill" data-x="chat">Choose the export…</button></div>`;
  el.onclick=e=>{const x=e.target.closest('[data-x]')?.dataset.x;if(!x)return;A.$('mp').close();
    if(x==='dir')choose('',folder,true);else if(x==='tab')table();else choose({zip:'.zip',xls:'.xlsx,.csv,.tsv',chat:'.zip,.json'}[x],A.importFiles)};
});
export const init=a=>A=a;
