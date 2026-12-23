// Map of how notes link to each other.
import cytoscape from 'cytoscape';
let A;
export const openGraph=async()=>{
  A.saveNow();const L=await A.need('links'),docs=A.docs(),css=k=>getComputedStyle(document.documentElement).getPropertyValue(k).trim(),cur=A.doc().id;let cy;
  A.view('Knowledge graph',el=>{
    el.innerHTML='<div class="acts"><input type="search" placeholder="Highlight notes" aria-label="Highlight notes"><label><input type="checkbox"> Hide notes with no links</label><span class="muted"></span></div><div class="cy"></div>';
    const edges=[],deg=new Map();for(const d of docs)for(const t of L.targets(d)){edges.push({data:{source:d.id,target:t}});deg.set(d.id,(deg.get(d.id)||0)+1);deg.set(t,(deg.get(t)||0)+1)}
    el.querySelector('.acts span').textContent=`${docs.length} notes, ${edges.length} links`;
    cy=cytoscape({container:el.querySelector('.cy'),wheelSensitivity:.3,
      elements:[...docs.map(d=>({data:{id:d.id,t:A.titleOf(d),s:18+Math.min(30,(deg.get(d.id)||0)*4)},classes:(d.id===cur?'cur ':'')+(deg.has(d.id)?'':'lone')})),...edges],
      style:[{selector:'node',style:{label:'data(t)',width:'data(s)',height:'data(s)','background-color':css('--acc'),color:css('--ink'),'font-size':11,'text-valign':'bottom','text-margin-y':4,'text-max-width':120,'text-wrap':'ellipsis'}},{selector:'.cur',style:{'background-color':css('--warn')}},{selector:'.dim',style:{opacity:.15}},{selector:'edge',style:{width:1.5,'line-color':css('--box'),'target-arrow-color':css('--box'),'target-arrow-shape':'triangle','arrow-scale':.7,'curve-style':'bezier'}}],
      layout:{name:docs.length>600?'grid':'cose',animate:false,nodeRepulsion:9000,idealEdgeLength:90}});
    cy.on('tap','node',e=>{A.$('mp').close();A.load(e.target.id())});
    el.querySelector('input[type=search]').oninput=e=>{const q=e.target.value.toLowerCase();cy.nodes().forEach(n=>n.toggleClass('dim',!!q&&!n.data('t').toLowerCase().includes(q)))};
    el.querySelector('input[type=checkbox]').onchange=e=>{cy.nodes('.lone').style('display',e.target.checked?'none':'element')};
  },{wide:true,onclose:()=>cy?.destroy()});
};
export const init=a=>A=a;
