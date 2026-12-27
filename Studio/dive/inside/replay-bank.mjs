/* Static transport for the existing Studio. Only the recorded CP44 inputs can
   open a trace. No inference code runs and no request text is sent to a host. */
const root = new URL('../../../',import.meta.url);
const prefix='review/transformer/';
const manifest='3daf7ae5069ebcdcba17897280e280c3501070d5ce6e037aa0d378747c3455fd';
let current,source;
const cache=new Map(),pending=new Map();
const stopped=signal=>{if(signal?.aborted)throw new DOMException('Cancelled','AbortError')};
export async function checksum(bytes){
 if(!globalThis.crypto?.subtle)throw Error('Open the HTTPS version to verify the recorded values.');
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 return [...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('')
}
async function read(path,hash,signal){
 const url=new URL(path,root);
 if(url.origin!==location.origin||!url.pathname.startsWith(root.pathname))throw Error('Invalid evidence address.');
 const res=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
 if(!res.ok)throw Error('This file could not be loaded. Reopen the shared link.');
 const bytes=await res.arrayBuffer();
 if(await checksum(bytes)!==hash)throw Error('A different version of this file is cached. Refresh the page.');
 return bytes
}
async function index(signal){
 if(!current){
   const value=JSON.parse(new TextDecoder().decode(await read(prefix+'index.json',manifest,signal)));
   if(value.motor_output!==false||!value.archive)throw Error('Missing verified examples.');
   current=value
 }
 return current
}
export async function request(action,q,signal){
 if(action!=='source'||q.course!=='NLP')throw Error('Choose NLP/main.py.');
 const data=await index(signal);
 if(!source)source=new TextDecoder().decode(await read('NLP/main.py',data.source,signal));
 return {source,sha256:data.source,symbols:data.code.symbols}
}
async function find(bank,task,text,signal){
 const keys=bank.links[task],exact=text.trim();
 const link=Object.hasOwn(keys,exact)?keys[exact]:null;
 if(!link)throw Error('Choose an exact saved example. Use NLP/main.py to analyse a new sentence.');
 const [file,i]=link;
 if(!cache.has(file)){
    if(!globalThis.DecompressionStream)throw Error('Use a current browser to open this compressed trace.');
    const bytes=await read(prefix+file,bank.archive[file].sha256,signal);
    const list=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
    if(cache.size>=3)cache.delete(cache.keys().next().value);
    cache.set(file,list)
 }
 const base=cache.get(file)[i],meta=bank.tasks[task];
 if(base?.encoder?.text!==exact||base.encoder.model!==meta.digests[task+'-encoder.json']||base.motor_output!==false)throw Error('This example cannot be verified.');
 return {...base,encoder:{...base.encoder,output_weights:meta.output_weights,output_bias:meta.output_bias}}
}
export async function post(q,signal){
 const sid=q.session;
 if(q.operation==='withdraw'){pending.delete(sid);return}
 const db=await index(signal);
 if(q.operation==='catalogue')return db;
 const identity=JSON.stringify([q.task,q.text,q.index,q.readings,q.case]);
 const review=pending.get(sid);
 pending.delete(sid);
 if(q.operation==='confirm'){
   if(!q.confirmed||!review||review.ticket!==q.ticket||identity!==review.identity||performance.now()>review.end)throw Error('Review this unchanged example again.');
   const result=review.result,image=result.proposed==='enhance';
   if(!result.confirmation_required||(!image&&!result.condition?.passes))throw Error('No preview allowed.');
   const response=image?{type:'image',image:db.frames[result.case],motor_output:false}:
      {type:'simulation',direction:result.direction,motor_output:false};
   return {...result,confirmation_required:false,human_confirmed:true,response,
     reason:image?'Recorded paired scores only. Image files stay private.':'Simulation replay only. No device connection.'}
 }
 if(q.operation!=='analyse'||!Object.hasOwn(db.links,q.task)||!db.image_cases.includes(q.case))throw Error('Select a saved request.');
 const reading=db.measured.find(r=>r.record_index===q.index);
 if(!reading||!reading.raw.every((v,i)=>v===q.readings[i]))throw Error('Select one recorded set of distances.');
 const t=await find(db,q.task,q.text,signal);
 stopped(signal);
 const result={...t,task:q.task,case:q.case,navigation:reading,source:db.source,condition:null,direction:null,reason:t.language.reason,
    confirmation_required:false,human_confirmed:false,motor_output:false,response:null,publication:'Recorded Python trace. Human review and animation in this tab only.'};
 const proposal=t.proposed;
 if(!proposal)return result;
 if(proposal==='vision_report'||proposal==='nav_report'){
    result.response={type:'read_only',passages:t.passages||[],motor_output:false};
    result.reason='Read-only evidence. No movement or confirmation.';return result
 }
 if(proposal==='enhance'){
    result.confirmation_required=true;
    result.reason='Show the recorded image scores for this pair. No private photographs are published.'
 }else{
    const option=db.routing[proposal]?.[String(q.index)];
    if(!option)throw Error('No recorded outcome for this input.');
    Object.assign(result,option)
 }
 if(!result.confirmation_required)return result;
 const ticket=Array.from(crypto.getRandomValues(new Uint32Array(4))).join('.');
 pending.set(sid,{result,ticket,identity,end:performance.now()+db.seconds*1000});
 return {...result,ticket,expires_in_seconds:db.seconds}
}
