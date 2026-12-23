// Anki decks: reads .apkg and text exports into a note, and writes this note's cards as .apkg.
import initSql from 'sql.js/dist/sql-wasm-browser.js';
import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url';
let A;const sql=()=>initSql({locateFile:()=>wasm});
const flat=h=>{const d=new DOMParser().parseFromString(h.replace(/<br\s*\/?>|<\/(div|p|li)>/gi,' / ').replace(/\[sound:[^\]]*\]/g,''),'text/html').body.textContent.replace(/\s+/g,' ').trim();return d.replace(/^[/\s]+|[/\s]+$/g,'')};
export const importDeck=()=>{const i=document.createElement('input');i.type='file';i.accept='.apkg,.txt';i.onchange=()=>i.files[0]&&read(i.files[0]);i.click()};
export const read=async f=>{
  let rows=[];
  try{
    if(/\.txt$/i.test(f.name))rows=(await f.text()).split(/\r?\n/).filter(l=>l&&!l.startsWith('#')).map(l=>l.split('\t'));
    else{
      const z=await A.readZip(await f.arrayBuffer());
      if(z.some(x=>x.name==='collection.anki21b'))return A.ask({title:'Export this deck again',text:'In Anki’s export window, tick “Support older Anki versions”, then import the new file.',ok:'Got it',cancel:false});
      const c=z.find(x=>x.name==='collection.anki21')||z.find(x=>x.name==='collection.anki2');if(!c)throw new Error('no collection');
      const S=await sql(),db=new S.Database(c.data);try{rows=(db.exec('select flds from notes')[0]?.values||[]).map(r=>String(r[0]).split('\x1f'))}finally{db.close()}
    }
  }catch(e){console.error(e);return A.toast('That deck could not be read')}
  const l=rows.map(r=>[flat(r[0]||''),flat(r[1]||'')]).filter(r=>r[0]&&r[1]);if(!l.length)return A.toast('No cards with a front and back were found');
  A.load(A.addDoc(l.map(([a,b])=>`<p>${A.esc(a)} :: ${A.esc(b)}</p>`).join(''),f.name.replace(/\.\w+$/,''),'Flashcards'));A.toast(`Imported ${l.length} card${l.length>1?'s':''}. Pictures and sounds are not included`);
};
const sha=async s=>parseInt([...new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(s)))].slice(0,4).map(b=>b.toString(16).padStart(2,'0')).join(''),16);
export const exportDeck=async()=>{
  A.saveNow();const d=A.doc(),C=(await A.need('cards')).cardsOf(d);if(!C.length)return A.toast('This note has no cards. Write lines like “front :: back”');
  const S=await sql(),db=new S.Database(),now=Date.now(),sec=Math.floor(now/1000),did=now,mid=now+1,name=A.titleOf(d);
  const deck=(id,n)=>({id,name:n,mod:sec,usn:-1,lrnToday:[0,0],revToday:[0,0],newToday:[0,0],timeToday:[0,0],collapsed:false,browserCollapsed:false,desc:'',dyn:0,conf:1,extendNew:0,extendRev:0});
  const fld=(n,ord)=>({name:n,ord,sticky:false,rtl:false,font:'Arial',size:20,media:[]});
  const model={id:mid,name:'Distractfree basic',type:0,mod:sec,usn:-1,sortf:0,did,tmpls:[{name:'Card 1',ord:0,qfmt:'{{Front}}',afmt:'{{FrontSide}}<hr id=answer>{{Back}}',did:null,bqfmt:'',bafmt:''}],flds:[fld('Front',0),fld('Back',1)],css:'.card{font-family:arial;font-size:20px;text-align:center}',latexPre:'',latexPost:'',req:[[0,'any',[0]]],tags:[],vers:[]};
  const dconf={1:{id:1,name:'Default',mod:0,usn:0,maxTaken:60,autoplay:true,timer:0,replayq:true,dyn:false,new:{bury:true,delays:[1,10],initialFactor:2500,ints:[1,4,7],order:1,perDay:20,separate:true},rev:{bury:true,ease4:1.3,fuzz:.05,ivlFct:1,maxIvl:36500,minSpace:1,perDay:200},lapse:{delays:[10],leechAction:0,leechFails:8,minInt:1,mult:0}}};
  db.run(`create table col(id integer primary key,crt integer not null,mod integer not null,scm integer not null,ver integer not null,dty integer not null,usn integer not null,ls integer not null,conf text not null,models text not null,decks text not null,dconf text not null,tags text not null);
create table notes(id integer primary key,guid text not null,mid integer not null,mod integer not null,usn integer not null,tags text not null,flds text not null,sfld integer not null,csum integer not null,flags integer not null,data text not null);
create table cards(id integer primary key,nid integer not null,did integer not null,ord integer not null,mod integer not null,usn integer not null,type integer not null,queue integer not null,due integer not null,ivl integer not null,factor integer not null,reps integer not null,lapses integer not null,left integer not null,odue integer not null,odid integer not null,flags integer not null,data text not null);
create table revlog(id integer primary key,cid integer not null,usn integer not null,ease integer not null,ivl integer not null,lastIvl integer not null,factor integer not null,time integer not null,type integer not null);
create table graves(usn integer not null,oid integer not null,type integer not null);
create index ix_notes_usn on notes(usn);create index ix_cards_usn on cards(usn);create index ix_revlog_usn on revlog(usn);create index ix_cards_nid on cards(nid);create index ix_cards_sched on cards(did,queue,due);create index ix_revlog_cid on revlog(cid);create index ix_notes_csum on notes(csum);`);
  db.run('insert into col values(1,?,?,?,11,0,0,0,?,?,?,?,?)',[sec,now,now,JSON.stringify({nextPos:1,estTimes:true,activeDecks:[1],sortType:'noteFld',timeLim:0,sortBackwards:false,addToCur:true,curDeck:1,newBury:true,newSpread:0,dueCounts:true,curModel:String(mid),collapseTime:1200}),JSON.stringify({[mid]:model}),JSON.stringify({1:deck(1,'Default'),[did]:deck(did,name)}),JSON.stringify(dconf),'{}']);
  const tex=h=>h.replace(/<span[^>]*data-tex="([^"]*)"[^>]*>.*?<\/span>/g,'\\($1\\)').replace(/<img[^>]*>/g,'').replace(/\s(class|contenteditable|data-[\w-]+)="[^"]*"/g,'');
  for(let i=0;i<C.length;i++){const f=tex(C[i].f),b=tex(C[i].b),t=f.replace(/<[^>]+>/g,'');db.run('insert into notes values(?,?,?,?,-1,?,?,?,?,0,?)',[now+i,C[i].id,mid,sec,'',f+'\x1f'+b,t,await sha(t),'']);db.run('insert into cards values(?,?,?,0,?,-1,0,0,?,0,0,0,0,0,0,0,0,?)',[now+i,now+i,did,sec,i+1,''])}
  const data=db.export();db.close();A.saveBlob(name.replace(/[\\/:*?"<>|]/g,'')+'.apkg',A.makeZip([{name:'collection.anki2',data},{name:'media',text:'{}'}]));A.toast(`Saved ${C.length} card${C.length>1?'s':''} for Anki`);
};
export const init=a=>A=a;
