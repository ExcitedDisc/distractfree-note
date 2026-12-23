// Drawing board: pen, shapes, text and circuit symbols on an endless page, or on top of a picture.
let A;const NS='http://www.w3.org/2000/svg';
const SYM={resistor:'M0 0H15M15-8H45V8H15ZM45 0H60',battery:'M0 0H26M26-14V14M34-7V7M34 0H60',cell2:'M0 0H20M20-14V14M27-7V7M33-14V14M40-7V7M40 0H60',lamp:'M0 0H17M43 0H60M17 0a13 13 0 1 0 26 0a13 13 0 1 0-26 0M21-9L39 9M21 9L39-9',switch:'M0 0H15M15 0L42-14M45 0H60M13 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M43 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',ammeter:'M0 0H17M43 0H60M17 0a13 13 0 1 0 26 0a13 13 0 1 0-26 0M25 6L30-7L35 6M27 2H33',voltmeter:'M0 0H17M43 0H60M17 0a13 13 0 1 0 26 0a13 13 0 1 0-26 0M25-6L30 7L35-6',capacitor:'M0 0H27M27-13V13M33-13V13M33 0H60',diode:'M0 0H20M20-10V10L40 0ZM40-10V10M40 0H60',variable:'M0 0H15M15-8H45V8H15ZM45 0H60M14 14L46-14M46-14l-8 1M46-14l-2 8',ground:'M30-15V0M18 0H42M22 5H38M26 10H34'};
const NAME={battery:'cell',cell2:'battery',variable:'variable resistor'};
const TOOLS=[['pen','Pen'],['line','Line'],['arrow','Arrow'],['rect','Box'],['ell','Oval'],['text','Text'],['sym','Circuit'],['move','Move'],['erase','Erase'],['pan','Pan']];
const el1=(n,a)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e};
const smooth=p=>p.length<3?`M${p.map(q=>q.join(' ')).join('L')}${p.length===1?'l.1 0':''}`:p.slice(1,-1).reduce((s,q,i)=>s+`Q${q[0]} ${q[1]} ${(q[0]+p[i+2][0])/2} ${(q[1]+p[i+2][1])/2}`,`M${p[0].join(' ')}`)+`L${p.at(-1).join(' ')}`;
const shape=s=>{
  const g=el1('g',{fill:'none',stroke:s.c,'stroke-width':s.w,'stroke-linecap':'round','stroke-linejoin':'round',transform:`translate(${s.x||0} ${s.y||0})`}),[a,b]=s.p||[];
  if(s.k==='pen')g.append(el1('path',{d:smooth(s.p)}));
  else if(s.k==='line'||s.k==='arrow'){let d=`M${a.join(' ')}L${b.join(' ')}`;if(s.k==='arrow'){const t=Math.atan2(b[1]-a[1],b[0]-a[0]),n=8+s.w*2;for(const o of [2.6,-2.6])d+=`M${b.join(' ')}L${b[0]+n*Math.cos(t+o)} ${b[1]+n*Math.sin(t+o)}`}g.append(el1('path',{d}))}
  else if(s.k==='rect')g.append(el1('rect',{x:Math.min(a[0],b[0]),y:Math.min(a[1],b[1]),width:Math.abs(b[0]-a[0]),height:Math.abs(b[1]-a[1]),rx:6}));
  else if(s.k==='ell')g.append(el1('ellipse',{cx:(a[0]+b[0])/2,cy:(a[1]+b[1])/2,rx:Math.abs(b[0]-a[0])/2,ry:Math.abs(b[1]-a[1])/2}));
  else if(s.k==='sym'&&SYM[s.s]){g.append(el1('path',{d:SYM[s.s],transform:`translate(${a.join(' ')}) rotate(${s.r||0}) scale(1.4)`}))}
  else if(s.k==='text'){s.t.split('\n').forEach((l,i)=>{const t=el1('text',{x:a[0],y:a[1]+i*(12+s.w*4)*1.25,fill:s.c,stroke:'none','font-size':12+s.w*4,'font-family':'system-ui, sans-serif'});t.textContent=l;g.append(t)})}
  return g;
};
const drawings=async()=>await A.store.misc.get('draws')||{};
export const start=()=>edit([],null,null);
export const onImage=async img=>{const d=(await drawings())[img.dataset.img];if(d)return edit(d.s,d.bg,img);const u=await A.need('images').then(m=>m.dataUrl(img.dataset.img)),i=new Image();i.src=u;await i.decode();edit([],{u,w:i.naturalWidth,h:i.naturalHeight},img)};
const edit=(from,bg,img)=>{
  let S=structuredClone(from),undo=[],redo=[],tool='pen',color=bg?'#e03131':'#1c1c1c',width=3,sym='resistor',V=null,act=null,saved=true;const rg=A.keepSel(),pts=new Map();
  const mark=()=>{undo.push(JSON.stringify(S));if(undo.length>100)undo.shift();redo=[];saved=false};
  A.view(img?'Edit picture':'Drawing',el=>{
    el.innerHTML=`<div class="acts dt" role="toolbar">${TOOLS.map(([k,n])=>`<button class="pill${k===tool?' on':''}" data-t="${k}">${n}</button>`).join('')}<select aria-label="Circuit symbol" hidden>${Object.keys(SYM).map(k=>`<option value="${k}">${NAME[k]||k}</option>`).join('')}</select><input type="color" value="${color}" aria-label="Colour"><label>Size <input type="range" min="1" max="12" value="3"></label><button class="pill" data-a="undo">Undo</button><button class="pill" data-a="redo">Redo</button><button class="pill" data-a="fit">Fit</button><button class="pill pri" data-a="save">${img?'Save':'Put in note'}</button></div><div class="dw"></div>`;
    const box=el.querySelector('.dw'),svg=el1('svg',{tabindex:0,'aria-label':'Drawing area'}),L=el1('g',{});box.append(svg);if(bg)svg.append(el1('image',{href:bg.u,width:bg.w,height:bg.h}));svg.append(L);
    const draw=()=>{L.replaceChildren(...S.map((s,i)=>{const g=shape(s);g.dataset.i=i;return g}))},view=()=>svg.setAttribute('viewBox',`${V.x} ${V.y} ${V.w} ${V.h}`),size=()=>{const r=box.getBoundingClientRect();return [r.width||800,r.height||500]};
    const bounds=()=>{if(bg)return {x:0,y:0,w:bg.w,h:bg.h};if(!S.length)return null;const b=L.getBBox();return {x:b.x-16,y:b.y-16,w:b.width+32,h:b.height+32}};
    const fit=()=>{const [w,h]=size(),b=bounds();if(!b){V={x:0,y:0,w,h};return view()}const k=Math.max(b.w/w,b.h/h,.2)*1.04;V={w:w*k,h:h*k};V.x=b.x+b.w/2-V.w/2;V.y=b.y+b.h/2-V.h/2;view()};
    draw();fit();
    const at=e=>{const r=svg.getBoundingClientRect();return [+(V.x+(e.clientX-r.left)/r.width*V.w).toFixed(1),+(V.y+(e.clientY-r.top)/r.height*V.h).toFixed(1)]};
    const zoom=(k,e)=>{const [x,y]=at(e);V={x:x-(x-V.x)*k,y:y-(y-V.y)*k,w:V.w*k,h:V.h*k};view()};
    const hit=e=>{const p=at(e),r=V.w/svg.getBoundingClientRect().width*10;for(let i=S.length-1;i>=0;i--){const g=L.children[i];if(!g)continue;const b=g.getBBox(),x=p[0]-(S[i].x||0),y=p[1]-(S[i].y||0);if(x<b.x-r||y<b.y-r||x>b.x+b.width+r||y>b.y+b.height+r)continue;if(S[i].k==='text'||S[i].k==='sym')return i;const q=S[i].k==='pen'?S[i].p:null;if(q){if(q.some((a,j)=>{const c=q[j+1]||a,dx=c[0]-a[0],dy=c[1]-a[1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/l)):0;return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<r+S[i].w}))return i}else{const o=g.firstChild,n=o.getTotalLength();for(let d=0;d<=n;d+=Math.max(2,n/200)){const u=o.getPointAtLength(d);if(Math.hypot(u.x-x,u.y-y)<r+S[i].w)return i}}}return -1};
    svg.onpointerdown=async e=>{
      if(e.button>1)return;e.preventDefault();svg.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
      if(pts.size===2){if(act?.k==='draw'){S.pop();undo.pop();draw()}act={k:'pinch',d:null};return}
      const p=at(e);if(tool==='pan'||e.button===1){act={k:'pan',s:[e.clientX,e.clientY],v:{...V}};return}
      if(tool==='erase'){act={k:'erase',done:false};erase(e);return}
      if(tool==='move'){const i=hit(e);if(i>=0){mark();act={k:'move',i,s:p,o:[S[i].x||0,S[i].y||0]}}return}
      if(tool==='text'){pts.clear();const t=await A.ask({title:'Text',input:true,ok:'Add'});if(t?.trim()){mark();S.push({k:'text',c:color,w:width,p:[p],t:t.trim()});draw()}return}
      mark();S.push(tool==='pen'?{k:'pen',c:color,w:width,p:[p]}:tool==='sym'?{k:'sym',s:sym,c:color,w:Math.min(width,3),p:[p],r:0}:{k:tool,c:color,w:width,p:[p,p]});act={k:'draw',s:p};draw()};
    const erase=e=>{const i=hit(e);if(i<0)return;if(!act.done){mark();act.done=true}S.splice(i,1);draw()};
    svg.onpointermove=e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,[e.clientX,e.clientY]);if(!act)return;
      if(act.k==='pinch'){const [a,b]=[...pts.values()];if(!b)return;const d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(act.d){const r=svg.getBoundingClientRect();V.x-=(m[0]-act.m[0])/r.width*V.w;V.y-=(m[1]-act.m[1])/r.height*V.h;zoom(act.d/d,{clientX:m[0],clientY:m[1]})}act.d=d;act.m=m;return}
      if(act.k==='pan'){const r=svg.getBoundingClientRect();V.x=act.v.x-(e.clientX-act.s[0])/r.width*V.w;V.y=act.v.y-(e.clientY-act.s[1])/r.height*V.h;return view()}
      if(act.k==='erase')return erase(e);const p=at(e);if(act.k==='move'){S[act.i].x=act.o[0]+p[0]-act.s[0];S[act.i].y=act.o[1]+p[1]-act.s[1];return draw()}
      const s=S.at(-1);if(s.k==='pen'){for(const c of e.getCoalescedEvents?.()||[e])s.p.push(at(c))}else if(s.k==='sym'){if(Math.hypot(p[0]-act.s[0],p[1]-act.s[1])>12)s.r=Math.round(Math.atan2(p[1]-act.s[1],p[0]-act.s[0])/Math.PI*4)*45}else s.p[1]=e.shiftKey&&s.k!=='line'&&s.k!=='arrow'?[act.s[0]+Math.sign(p[0]-act.s[0])*Math.max(Math.abs(p[0]-act.s[0]),Math.abs(p[1]-act.s[1])),act.s[1]+Math.sign(p[1]-act.s[1])*Math.max(Math.abs(p[0]-act.s[0]),Math.abs(p[1]-act.s[1]))]:p;
      L.lastChild?.replaceWith(Object.assign(shape(s)))};
    svg.onpointerup=svg.onpointercancel=e=>{pts.delete(e.pointerId);if(act?.k==='pinch'&&pts.size)return;if(act?.k==='draw'){const s=S.at(-1);if(['line','arrow','rect','ell'].includes(s?.k)&&Math.hypot(s.p[1][0]-s.p[0][0],s.p[1][1]-s.p[0][1])<3){S.pop();undo.pop()}draw()}act=null};
    svg.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey||e.metaKey||!e.deltaX&&Math.abs(e.deltaY)>=50)zoom(e.deltaY>0?1.12:.89,e);else{V.x+=e.deltaX*V.w/svg.clientWidth;V.y+=e.deltaY*V.h/svg.clientHeight;view()}},{passive:false});
    const step=(a,b)=>{if(!a.length)return;b.push(JSON.stringify(S));S=JSON.parse(a.pop());saved=false;draw()};
    svg.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.stopPropagation();e.shiftKey?step(redo,undo):step(undo,redo)}};
    el.querySelector('.dt').oninput=e=>{const t=e.target;if(t.type==='color')color=t.value;else if(t.type==='range')width=+t.value;else sym=t.value};
    el.querySelector('.dt').onclick=async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.a;
      if(b.dataset.t){tool=b.dataset.t;el.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x===b));el.querySelector('select').hidden=tool!=='sym';svg.style.cursor={pan:'grab',move:'move',erase:'cell',text:'text'}[tool]||'crosshair'}
      else if(a==='undo')step(undo,redo);else if(a==='redo')step(redo,undo);else if(a==='fit')fit();
      else if(a==='save'){if(!S.length&&!bg)return A.toast('Draw something first');b.disabled=true;try{await save()}catch(x){console.error(x);b.disabled=false;A.toast('Could not save the drawing')}}};
    const save=async()=>{
      const b=bounds(),k=bg?1:Math.min(2,3000/Math.max(b.w,b.h)),out=svg.cloneNode(true);out.setAttribute('xmlns',NS);out.setAttribute('viewBox',`${b.x} ${b.y} ${b.w} ${b.h}`);out.setAttribute('width',b.w);out.setAttribute('height',b.h);out.removeAttribute('style');
      const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(out));await i.decode();const c=document.createElement('canvas');c.width=Math.max(1,Math.round(b.w*k));c.height=Math.max(1,Math.round(b.h*k));const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);
      const blob=await new Promise(r=>c.toBlob(r,'image/png')),m=await A.need('images'),id=await m.add(blob,c.width,c.height),D=await drawings();D[id]={s:S,bg};await A.store.misc.put('draws',D);saved=true;A.$('mp').close();
      if(img?.isConnected){A.manual(()=>{img.removeAttribute('src');img.dataset.img=id});A.renderMath()}else{A.restoreSel(rg);await m.place(id,'Drawing')}A.schedule();A.refreshSoon()};
  },{wide:true,onclose:()=>{if(!saved&&S.length){const s=S;A.toast('Drawing closed without saving',{label:'Reopen',fn:()=>edit(s,bg,img)})}}});
};
export const init=a=>A=a;
