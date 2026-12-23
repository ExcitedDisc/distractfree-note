// Asks any AI service that speaks the Anthropic Messages or OpenAI Chat Completions format, straight from this browser.
// Plain fetch, because SDKs add headers that many compatible servers refuse in their CORS checks.
import { review, about } from './pii.js';
let A,key='',log=[],stop=null;
const TYPES={openai:['OpenAI-compatible','https://api.openai.com/v1'],anthropic:['Anthropic-compatible','https://api.anthropic.com']};
const conf=()=>{let c;try{c=JSON.parse(A.get('wb-ai-conf')||'null')}catch{}return TYPES[c?.type]&&c.url?c:null};
const local=h=>/^(localhost|127\.0\.0\.1|\[::1\])$/.test(h);
const root=(type,s)=>{
  let u;try{u=new URL(s.trim())}catch{throw new Error('That address isn’t valid')}
  if(u.protocol!=='https:'&&!(u.protocol==='http:'&&local(u.hostname)))throw new Error('Use an https:// address, or http:// for a server on this computer');
  if(u.username||u.password)throw new Error('Leave the user name and password out of the address');
  const p=u.pathname.replace(/\/+$/,'').replace(type==='openai'?/\/(chat\/completions|models)$/:/(\/v1)?(\/(messages|models))?$/,'');
  return u.origin+p;
};
const at=(c,p)=>c.url+(c.type==='openai'?'/':'/v1/')+p;
const call=async(c,path,body)=>{
  const h=body?{'Content-Type':'application/json'}:{},k=c.key??key;
  if(c.type==='openai'){if(k)h.Authorization='Bearer '+k}
  else{h['anthropic-version']='2023-06-01';if(k)h['x-api-key']=k;if(new URL(c.url).hostname==='api.anthropic.com')h['anthropic-dangerous-direct-browser-access']='true'}
  let r;try{r=await fetch(at(c,path),{method:body?'POST':'GET',headers:h,body:body&&JSON.stringify(body),signal:stop?.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'})}
  catch(e){if(e.name==='AbortError')throw e;throw new Error(`Could not reach ${new URL(c.url).host}. It must be running and allow requests from this site (CORS)`)}
  if(r.ok)return r;
  let m='';try{const j=await r.json();m=j.error?.message||j.message||(typeof j.error==='string'?j.error:'')}catch{}
  throw new Error((r.status===401?'The API key was not accepted':r.status===403?'This key isn’t allowed to do that':r.status===404?'Not found. Check the address and model name':r.status===429?'Too many requests, or no credit left':`The service answered ${r.status}`)+(m?': '+String(m).slice(0,240):''));
};
const events=async function*(r){
  const d=r.body.pipeThrough(new TextDecoderStream()).getReader();let b='';
  for(;;){const {done,value}=await d.read();b+=value||'';if(done)b+='\n';const l=b.split(/\r?\n/);b=l.pop();
    for(const x of l)if(x.startsWith('data:')){const t=x.slice(5).trim();if(t==='[DONE]')return;if(t){const j=JSON.parse(t);if(j.error)throw new Error('The service had a problem: '+(j.error.message||j.error));yield j}}
    if(done)return}
};
const json=r=>/\bjson\b/.test(r.headers.get('Content-Type')||'');
// Both return {text, message to keep in the conversation, why it ended, tokens in, tokens out}.
const SEND={
  openai:async(c,messages,on)=>{
    const r=await call(c,'chat/completions',{model:c.model,messages,stream:true});let text='',no='',end='',u=null;
    const take=(d,j)=>{if(j.usage)u=j.usage;const x=j.choices?.[0];if(!x)return;const m=x[d]||{};if(typeof m.content==='string'&&m.content){text+=m.content;on(m.content)}if(m.refusal)no+=m.refusal;if(x.finish_reason)end=x.finish_reason};
    if(json(r))take('message',await r.json());else for await(const j of events(r))take('delta',j);
    if(!end&&!text)throw new Error('The service sent an empty answer');
    return {text,message:{role:'assistant',content:text},end:no||end==='content_filter'?'refused':end==='length'?'cut':'',i:u?.prompt_tokens,o:u?.completion_tokens};
  },
  anthropic:async(c,messages,on)=>{
    const r=await call(c,'messages',{model:c.model,max_tokens:c.max,messages,stream:true});let B=[],end='',u={};
    if(json(r)){const j=await r.json();B=j.content||[];end=j.stop_reason;u=j.usage||{};B.forEach(b=>b.type==='text'&&on(b.text))}
    else for await(const j of events(r)){
      if(j.type==='message_start')u={...j.message?.usage};
      else if(j.type==='content_block_start'){B[j.index]={...j.content_block};if(j.content_block.text)on(j.content_block.text)}
      else if(j.type==='content_block_delta'){const b=B[j.index],d=j.delta;if(!b)continue;if(d.type==='text_delta'){b.text=(b.text||'')+d.text;on(d.text)}else if(d.type==='thinking_delta')b.thinking=(b.thinking||'')+d.thinking;else if(d.type==='signature_delta')b.signature=(b.signature||'')+d.signature}
      else if(j.type==='message_delta'){end=j.delta?.stop_reason||end;Object.assign(u,j.usage)}
    }
    B=B.filter(b=>b&&(b.type!=='text'||b.text));if(!end&&!B.length)throw new Error('The service sent an empty answer');
    // thinking blocks go back unchanged, which the API requires in follow-ups
    return {text:B.filter(b=>b.type==='text').map(b=>b.text).join(''),message:{role:'assistant',content:B},end:end==='refusal'?'refused':end==='max_tokens'?'cut':'',i:u.input_tokens==null?undefined:u.input_tokens+(u.cache_read_input_tokens||0)+(u.cache_creation_input_tokens||0),o:u.output_tokens};
  }
};

export const settings=()=>A.view('AI service',el=>{
  const c=conf()||{type:'openai',url:'',model:'',max:16000},e=A.esc;
  el.innerHTML=`<p>Use any service or local server with one of these API formats. It must allow requests from ${e(location.origin)} (CORS).</p><form>
  <div class="acts"><label>API format <select name="type">${Object.entries(TYPES).map(([k,[n]])=>`<option value="${k}"${k===c.type?' selected':''}>${n}</option>`).join('')}</select></label></div>
  <label>Base address <input class="full" name="url" type="url" required value="${e(c.url)}"></label>
  <label>API key <input class="full" name="key" type="password" autocomplete="off" placeholder="${key?'Saved. Leave empty to keep it':'Leave empty if the server needs none'}"></label>
  <label><input type="checkbox" name="keep"${A.get('wb-ai-key')?' checked':''}> Remember the key in this browser. Anyone using this browser profile could read it</label>
  <div class="acts"><label class="grow">Model <input class="full" name="model" required list="aiModels" autocomplete="off" value="${e(c.model)}"></label><button class="pill" type="button" data-x="list">Find models</button></div><datalist id="aiModels"></datalist>
  <label class="mx">Longest answer, in tokens <input name="max" type="number" min="256" max="200000" step="1" required value="${c.max||16000}"></label>
  <p role="status"></p><div class="acts"><button class="pill pri">Save</button>${conf()?'<button class="pill" type="button" data-x="forget">Forget this service</button>':''}</div></form>`;
  const f=el.querySelector('form').elements,st=el.querySelector('[role=status]'),look=()=>{f.url.placeholder=TYPES[f.type.value][1];el.querySelector('.mx').hidden=f.type.value!=='anthropic'};look();f.type.onchange=look;
  const read=()=>{
    const n={type:f.type.value,url:root(f.type.value,f.url.value),model:f.model.value.trim(),max:Math.max(256,Math.round(+f.max.value)||16000)};
    // a key is only ever sent to the server it was entered for
    n.key=f.key.value.trim()||(c.url&&new URL(c.url).origin===new URL(n.url).origin?key:'');return n;
  };
  el.querySelector('form').onsubmit=ev=>{ev.preventDefault();try{const n=read();if(!n.model)return f.model.focus();key=n.key;delete n.key;A.set('wb-ai-conf',JSON.stringify(n));if(f.keep.checked&&key)A.set('wb-ai-key',key);else localStorage.removeItem('wb-ai-key');open()}catch(x){st.textContent=x.message}};
  el.onclick=async ev=>{const x=ev.target.closest('[data-x]')?.dataset.x;
    if(x==='forget'){key='';localStorage.removeItem('wb-ai-key');localStorage.removeItem('wb-ai-conf');A.toast('Address and key deleted');settings()}
    else if(x==='list')try{const n=read();st.textContent='Looking…';const j=await (await call(n,'models')).json(),l=(j.data||j.models||[]).map(m=>m.id||m.name).filter(Boolean);el.querySelector('datalist').innerHTML=l.map(m=>`<option value="${e(m)}">`).join('');st.textContent=l.length?`${l.length} models found. Type in the Model box to choose one`:'The service listed no models. Type the name yourself';if(l.length===1&&!f.model.value)f.model.value=l[0]}catch(x){st.textContent=x.message}};
});

export const open=async()=>{
  const c=conf();if(!c)return settings();
  const AI=await A.need('ai').catch(()=>null),src=AI?AI.current():{text:A.toMd(A.ed).trim(),what:'this note'},host=new URL(c.url).host;log=[];let answer='';
  await A.view('Ask AI',el=>{
    const p0=(AI?AI.prompts():{})[A.S.ai]?.[1]||'';
    el.innerHTML=`<p>${A.esc(c.model)} at ${A.esc(host)} <button class="pill" data-x="set">Change</button></p>
    <div class="chat"></div><textarea class="full q" rows="3" aria-label="What should the AI do?" placeholder="What should it do with ${A.esc(src.what)}?">${A.esc(p0.replace('{note}','').trim())}</textarea>
    <div class="acts"><button class="pill pri" data-x="go">Ask</button><button class="pill" data-x="stop" hidden>Stop</button><button class="pill" data-x="add" hidden>Add answer to note</button><button class="pill" data-x="copy" hidden>Copy answer</button><span class="muted" role="status"></span></div><p>Sends your question and ${A.esc(src.what)} (${about(src.text)}, estimate) to ${A.esc(host)}.</p>`;
    const $=s=>el.querySelector(s),st=$('[role=status]'),chat=$('.chat'),busy=b=>{$('[data-x=go]').disabled=b;$('[data-x=stop]').hidden=!b;for(const k of ['add','copy'])$(`[data-x=${k}]`).hidden=b||!answer};
    const go=async()=>{
      const q=$('.q').value.trim();if(!q)return $('.q').focus();
      const t=await review(A,log.length?q:`${q}\n\n<note>\n${src.text}\n</note>`,host);if(t===null)return;
      const you=document.createElement('p'),out=document.createElement('div');you.className='you';you.textContent=q;out.className='ans';chat.append(you,out);answer='';$('.q').value='';busy(true);st.textContent='Waiting for an answer…';
      let due=0;const draw=()=>{due=0;out.innerHTML=A.mdToHtml(answer);A.renderMath(out)},was=log;log=[...log,{role:'user',content:t}];stop=new AbortController();
      try{
        const r=await SEND[c.type](c,log,d=>{answer+=d;st.textContent='Writing…';due||=setTimeout(draw,120)});clearTimeout(due);
        if(r.end==='refused'){answer='';out.textContent='The model declined to answer this. Try asking in another way.';log=was;st.textContent=''}
        else{answer=r.text;draw();log=[...log,r.message];st.textContent=(r.end==='cut'?'Cut short at the length limit. ':'')+(r.o==null?'':`${(r.i||0).toLocaleString()} tokens in, ${r.o.toLocaleString()} out`)}
      }catch(e){clearTimeout(due);log=was;if(e.name==='AbortError'){if(answer)draw();st.textContent='Stopped'}else{answer='';out.remove();you.remove();$('.q').value=q;st.textContent=e.message}}
      stop=null;busy(false);if(log.length)$('.q').placeholder='Ask a follow-up';
    };
    el.onclick=e=>{const x=e.target.closest('[data-x]')?.dataset.x;if(!x)return;
      if(x==='go')go();else if(x==='stop')stop?.abort();else if(x==='copy')A.copyText(answer,'Answer copied');else if(x==='set'){stop?.abort();settings()}
      else{const t=document.createElement('template');t.innerHTML=A.mdToHtml(answer);A.$('mp').close();A.manual(()=>{A.ed.append(t.content)});A.renderMath();A.schedule();A.refreshSoon();A.toast('Added to the end of the note')}};
    $('.q').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!$('[data-x=go]').disabled)go()};
  },{onclose:()=>stop?.abort()});
};
export const init=a=>{A=a;key=A.get('wb-ai-key')||''};
