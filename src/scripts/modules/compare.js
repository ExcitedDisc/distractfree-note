// Shows what changed between two texts.
import { diffLines, diffWordsWithSpace } from 'diff';
let A;
const mark=(p,esc)=>p.map(x=>x.added?`<ins>${esc(x.value)}</ins>`:x.removed?`<del>${esc(x.value)}</del>`:esc(x.value)).join('');
export const words=(a,b)=>`<div class="diff">${mark(diffWordsWithSpace(a,b),A.esc)}</div>`;
export const versions=(a,b)=>words(A.plainBlocks(a).trim(),A.plainBlocks(b).trim());
const sides=(a,b)=>{
  const P=diffLines(a,b),L=[],R=[];
  for(let i=0;i<P.length;i++){const x=P[i],l=x.value.replace(/\n$/,'').split('\n');
    if(x.removed&&P[i+1]?.added){const r=P[++i].value.replace(/\n$/,'').split('\n');for(let k=0;k<Math.max(l.length,r.length);k++){const w=l[k]!==undefined&&r[k]!==undefined?diffWordsWithSpace(l[k],r[k]):null;L.push(l[k]===undefined?null:['del',w?w.filter(z=>!z.added).map(z=>z.removed?`<del>${A.esc(z.value)}</del>`:A.esc(z.value)).join(''):A.esc(l[k])]);R.push(r[k]===undefined?null:['ins',w?w.filter(z=>!z.removed).map(z=>z.added?`<ins>${A.esc(z.value)}</ins>`:A.esc(z.value)).join(''):A.esc(r[k])])}}
    else l.forEach(t=>{const e=A.esc(t);L.push(x.added?null:[x.removed?'del':'',e]);R.push(x.removed?null:[x.added?'ins':'',e])})}
  return `<table class="cmp"><tbody>${L.map((l,i)=>`<tr>${[l,R[i]].map(c=>`<td class="${c?c[0]:'no'}">${c?c[1]:''}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
};
export const openCompare=()=>{A.saveNow();return A.view('Compare notes or code',el=>{
  const src=[...[...A.ed.querySelectorAll('pre')].map((p,i)=>['Code block '+(i+1),()=>A.codeText(p)]),...A.docs().map(d=>[A.titleOf(d),()=>{const x=document.createElement('div');x.innerHTML=A.get('wb-d-'+d.id,'');return A.toMd(x)}])],codes=A.ed.querySelectorAll('pre').length,c=codes>1?[0,1]:[codes+A.docs().findIndex(d=>d.id===A.doc().id),codes];
  const o=s=>src.map((x,i)=>`<option value="${i}"${i===s?' selected':''}>${A.esc(x[0])}</option>`).join('');
  el.innerHTML=`<div class="acts"><select aria-label="First">${o(c[0])}</select><select aria-label="Second">${o(c[1])}</select></div><div class="out"></div>`;
  const s=el.querySelectorAll('select'),go=()=>{const a=src[+s[0].value][1](),b=src[+s[1].value][1]();el.querySelector('.out').innerHTML=a===b?'<p>These are the same.</p>':sides(a,b)};
  el.onchange=go;go();
},{wide:true})};
export const init=a=>A=a;
