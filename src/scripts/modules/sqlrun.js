// SQLite playground. Each note has its own database, kept until the page closes. Tables in the note can be queried too.
import initSql from 'sql.js/dist/sql-wasm-browser.js';
import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url';
import { output } from '../sandbox.js';
let A,S=null;const DB=new Map();
const q=s=>'"'+String(s).replace(/"/g,'""')+'"';
export const run=async pre=>{
  const o=output(A,pre);S??=await initSql({locateFile:()=>wasm});const id=A.doc().id;if(!DB.has(id))DB.set(id,new S.Database());const db=DB.get(id);
  try{
    [...A.ed.querySelectorAll('table')].forEach((t,i)=>{const R=[...t.rows].map(r=>[...r.cells].map(A.cellText));if(R.length<2)return;const seen=new Set(),H=R[0].map((h,k)=>{let n=h||'col'+(k+1);while(seen.has(n.toLowerCase()))n+='_';seen.add(n.toLowerCase());return n}),n='note_table'+(i+1);db.run(`drop table if exists ${n}; create table ${n}(${H.map(q).join(',')})`);const st=db.prepare(`insert into ${n} values(${H.map(()=>'?').join(',')})`);R.slice(1).forEach(r=>st.run(H.map((_,k)=>{const v=r[k]??'';return v===''?null:!isNaN(v)?+v:v})));st.free()});
    const r=db.exec(A.codeText(pre));if(!r.length)o.log(`Done. ${db.getRowsModified()} row${db.getRowsModified()===1?'':'s'} changed`,'m');
    r.forEach(x=>{const t=document.createElement('table');t.innerHTML=`<tr>${x.columns.map(c=>`<th>${A.esc(c)}</th>`).join('')}</tr>${x.values.slice(0,500).map(v=>`<tr>${v.map(c=>`<td>${c===null?'NULL':A.esc(c)}</td>`).join('')}</tr>`).join('')}`;o.box.append(t);if(x.values.length>500)o.log(`Showing 500 of ${x.values.length} rows`,'m')});
  }catch(e){o.log(e.message,'e')}
};
export const reset=()=>{const id=A.doc().id;DB.get(id)?.close();DB.delete(id);A.toast('This note’s database is empty again')};
export const init=a=>A=a;
