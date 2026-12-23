// Exam practice: finds "Q1. (3 marks)" headers, badges them and marks the answer blocks.
const QRE=/^\s*Q(?:uestion)?\s*\.?\s*(\d+)\s*[a-z]?\s*[.):]?\s*[(\[]?\s*(\d+)\s*marks?\s*[)\]]?/i;
export const analyze=(ed,count,setA)=>{
  const kids=[...ed.children],qset=new Set(),ans=new Set(),QS=[];
  const qi=[];kids.forEach((el,i)=>{if(/^(P|H1|H2|H3)$/.test(el.tagName)&&el.textContent.length<160&&QRE.test(el.textContent)){qi.push(i);qset.add(el)}});
  qi.forEach((i,k)=>{
    const el=kids[i],m=el.textContent.match(QRE),marks=+m[2];
    let blocks=kids.slice(i+1,k+1<qi.length?qi[k+1]:kids.length);
    const stop=blocks.findIndex(b=>/^H[12]$/.test(b.tagName));if(stop>=0)blocks=blocks.slice(0,stop);
    let body=blocks.filter(b=>b.textContent.replace(/​/g,'').trim()||b.querySelector('.math,img'));
    if(el.textContent.slice(m[0].length).trim().length<12&&body.length)body=body.slice(1);
    body.forEach(b=>ans.add(b));
    const txt=body.map(b=>b.textContent).join(' '),w=count(txt.replace(/​/g,''));
    const calc=/=|\d\s*[×x*\/÷]\s*\d/.test(txt);
    const st=!w?'none':(!calc&&w<marks*10)?'short':'ok';
    setA(el,'badge',(w?`${w} word${w>1?'s':''}`:'Not answered')+` · ${marks} mark${marks>1?'s':''}`+(st==='short'?' · a bit short':''));setA(el,'st',st);
    QS.push({el,n:m[1],marks,w,st});
  });
  kids.forEach(el=>{
    if(!qset.has(el)){setA(el,'badge',null);setA(el,'st',null)}
    const a=ans.has(el);if(el.classList.contains('ans')!==a){el.classList.toggle('ans',a);if(!a)el.classList.remove('rev');if(!el.classList.length)el.removeAttribute('class')}
  });
  return QS;
};
export const clear=(ed,setA)=>{
  for(const el of ed.children){setA(el,'badge',null);setA(el,'st',null);if(el.classList.contains('ans')){el.classList.remove('ans','rev');if(!el.classList.length)el.removeAttribute('class')}}
};
