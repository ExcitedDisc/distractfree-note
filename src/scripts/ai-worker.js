// Runs small language models off the main thread. The runtime comes from this site, the models from Hugging Face.
import { env, pipeline } from '@huggingface/transformers';
const M={embed:['feature-extraction','Xenova/all-MiniLM-L6-v2'],sum:['summarization','Xenova/distilbart-cnn-6-6']},P={};
env.allowLocalModels=false;
const load=(k,base)=>{env.backends.onnx.wasm.wasmPaths=base;env.backends.onnx.wasm.numThreads=1;const files={};
  return P[k]??=pipeline(...M[k],{device:'wasm',dtype:'q8',progress_callback:p=>{if(p.status==='progress'&&p.total){files[p.file]=[p.loaded,p.total];const v=Object.values(files);postMessage({load:v.reduce((s,x)=>s+x[0],0),of:v.reduce((s,x)=>s+x[1],0)})}}}).catch(e=>{delete P[k];throw e})};
onmessage=async({data:{id,job,text,base}})=>{
  try{const p=await load(job,base);
    if(job==='embed'){const r=await p(text,{pooling:'mean',normalize:true});postMessage({id,out:r.tolist()})}
    else{const r=await p(text,{max_new_tokens:120,min_length:20,no_repeat_ngram_size:3});postMessage({id,out:r[0].summary_text.trim()})}
  }catch(e){postMessage({id,err:e?.message||'failed'})}
};
