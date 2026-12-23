// Asks Claude directly with the person's own API key. Requests go from this browser to api.anthropic.com.
import Anthropic from '@anthropic-ai/sdk';
import { review, about } from './pii.js';
import { noteEl } from './pick.js';
let A,key='',log=[],stream=null;
const MODELS={'claude-opus-5-6':['Claude Opus 5.6',4,20],'claude-sonnet-5-6':['Claude Sonnet 5.6',2,10],'claude-haiku-5-5':['Claude Haiku 5.5',.1,.5]};
const model=()=>MODELS[A.get('wb-ai-model')]?A.get('wb-ai-model'):'claude-opus-5-6';
const why=e=>e instanceof Anthropic.AuthenticationError?'That key was not accepted. Check it in the Claude Console'
  :e instanceof Anthropic.PermissionDeniedError?'This key isn’t allowed to use that model'
  :e instanceof Anthropic.RateLimitError?'Too many requests, or no credit left. Wait a moment and try again'
  :e instanceof Anthropic.BadRequestError?'Claude could not accept that: '+(e.error?.error?.message||'the request was not valid')
  :e instanceof Anthropic.APIConnectionError?'Could not reach api.anthropic.com. Check your connection'
  :e instanceof Anthropic.APIError?`Claude had a problem (${e.status||'no status'}). Try again`:'Something went wrong';
const ask=async(messages,m,onText)=>{
  const client=new Anthropic({apiKey:key,dangerouslyAllowBrowser:true});
  stream=client.beta.messages.stream({model:m,max_tokens:32000,output_config:{effort:'medium'},messages,...(m.includes('haiku')?{}:{betas:['server-side-fallback-2026-07-01'],fallbacks:'default'})});
  stream.on('text',onText);
  try{return await stream.finalMessage()}finally{stream=null}
};
const plain=r=>r.content.filter(b=>b.type==='text').map(b=>b.text).join('');
export const open=async()=>{
  const AI=await A.need('ai').catch(()=>null),src=AI?AI.current():{text:A.toMd(A.ed).trim(),what:'this note'};log=[];let answer='';
  await A.view('Ask Claude',el=>{
    const P=AI?AI.prompts():{},p0=P[A.S.ai]?.[1]||'';
    el.innerHTML=`${key?`<p>Using your API key. <button class="pill" data-x="forget">Forget key</button></p>`:`<form class="k"><p>Paste a Claude API key from platform.claude.com. You pay Anthropic for what you use. Set a spending limit there first.</p><label>API key <input class="full" name="k" type="password" autocomplete="off" required placeholder="sk-ant-…"></label><label><input type="checkbox" name="keep"> Remember it in this browser. Anyone using this browser profile could read it</label><div class="acts"><button class="pill pri">Use this key</button></div></form>`}
    <div class="acts"><label>Model <select name="m">${Object.entries(MODELS).map(([k,[n,i,o]])=>`<option value="${k}"${k===model()?' selected':''}>${n} ($${i} in, $${o} out per million tokens)</option>`).join('')}</select></label></div>
    <div class="chat"></div><textarea class="full q" rows="3" aria-label="What should Claude do?" placeholder="What should Claude do with ${A.esc(src.what)}?">${A.esc(p0.replace('{note}','').trim())}</textarea>
    <div class="acts"><button class="pill pri" data-x="go"${key?'':' disabled'}>Ask</button><button class="pill" data-x="stop" hidden>Stop</button><button class="pill" data-x="add" hidden>Add answer to note</button><button class="pill" data-x="copy" hidden>Copy answer</button><span class="muted" role="status"></span></div><p>Sends your question and ${A.esc(src.what)} (${about(src.text)}, estimate) to Anthropic, which keeps requests for up to 30 days.</p>`;
    const $=s=>el.querySelector(s),st=$('[role=status]'),chat=$('.chat'),busy=b=>{$('[data-x=go]').disabled=b||!key;$('[data-x=stop]').hidden=!b;for(const k of ['add','copy'])$(`[data-x=${k}]`).hidden=b||!answer};
    $('[name=m]').onchange=e=>A.set('wb-ai-model',e.target.value);
    if($('.k'))$('.k').onsubmit=e=>{e.preventDefault();const f=e.target.elements,k=f.k.value.trim();if(!/^sk-ant-/.test(k))return A.toast('Claude API keys start with sk-ant-');key=k;if(f.keep.checked)A.set('wb-ai-key',k);$('.k').remove();busy(false);$('.q').focus()};
    const go=async()=>{
      const q=$('.q').value.trim();if(!q)return $('.q').focus();
      const first=!log.length,t=await review(A,first?`${q}\n\n<note>\n${src.text}\n</note>`:q,'Anthropic');if(t===null)return;
      const you=document.createElement('p'),out=document.createElement('div');you.className='you';you.textContent=q;out.className='ans';chat.append(you,out);answer='';$('.q').value='';busy(true);st.textContent='Thinking…';
      let shown=0;const draw=()=>{shown=0;out.innerHTML=A.mdToHtml(answer);A.renderMath(out)},was=log;log=[...log,{role:'user',content:t}];
      try{
        const r=await ask(log,$('[name=m]').value,d=>{answer+=d;st.textContent='Writing…';shown||=setTimeout(draw,120)});clearTimeout(shown);
        if(r.stop_reason==='refusal'){answer='';out.textContent='Claude declined to answer this. Try asking in another way.';log=was;st.textContent=''}
        else{answer=plain(r);draw();log=[...log,{role:'assistant',content:r.content}];st.textContent=(r.stop_reason==='max_tokens'?'Cut short at the length limit. ':'')+`${(r.usage.input_tokens+(r.usage.cache_read_input_tokens||0)+(r.usage.cache_creation_input_tokens||0)).toLocaleString()} tokens in, ${r.usage.output_tokens.toLocaleString()} out`}
      }catch(e){clearTimeout(shown);log=was;if(e instanceof Anthropic.APIUserAbortError){if(answer)draw();st.textContent='Stopped'}else{console.error(e?.status||e?.name);answer='';out.remove();you.remove();$('.q').value=q;st.textContent=why(e)}}
      busy(false);$('.q').placeholder='Ask a follow-up';
    };
    el.onclick=e=>{const x=e.target.closest('[data-x]')?.dataset.x;if(!x)return;
      if(x==='go')go();else if(x==='stop')stream?.abort();else if(x==='copy')A.copyText(answer,'Answer copied');
      else if(x==='forget'){key='';A.store.del?.('wb-ai-key');localStorage.removeItem('wb-ai-key');open()}
      else{const t=document.createElement('template');t.innerHTML=A.mdToHtml(answer);A.$('mp').close();A.manual(()=>{A.ed.append(t.content)});A.renderMath();A.schedule();A.refreshSoon();A.toast('Added to the end of the note')}};
    $('.q').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!$('[data-x=go]').disabled)go()};
  },{onclose:()=>{stream?.abort()}});
};
export const init=a=>{A=a;key=A.get('wb-ai-key')||''};
