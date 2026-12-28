// Static public inputs only. Never put a student's sentence or filename in a URL.
// The two Python entry points define the science. This is their CPU inference view.
const root=new URL('../../../',import.meta.url);
const manifest={
  'DIP/pipe-study.json':'4f528339fcfa0abdd53eb97dbc6500d08bb06bd6991ad2b58f7bb19f1ccd30d4',
  'NLP/language-study.json':'d88545af2006df513e52a1ab51c2b6ee322e83db910f86f8affbd109748f8658'
};
const cache=new Map();
async function verified(name,pin=manifest[name]){
  if(!pin||!/^[a-f0-9]{64}$/.test(pin))throw Error('Missing study fingerprint.');
  if(cache.has(pin))return cache.get(pin);
  if(!globalThis.crypto?.subtle)throw Error('Open the HTTPS site or a localhost preview to verify the evidence.');
  const bytes=async()=>{
    const u=new URL(name,root);u.searchParams.set('v',pin.slice(0,10));
    const response=await fetch(u,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(45000)});
    if(!response.ok)throw Error('Missing study file ('+response.status+').');
    const buf=await response.arrayBuffer();
    const digest=await crypto.subtle.digest('SHA-256',buf);
    const result=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
    if(result!==pin)throw Error('Study versions differ. Reload after the publication completes.');
    return JSON.parse(new TextDecoder().decode(buf));
  };
  const promise=bytes();cache.set(pin,promise);
  try{return await promise}catch(e){cache.delete(pin);throw e}
}
export const pipeStudy=()=>verified('DIP/pipe-study.json');
export const languageStudy=()=>verified('NLP/language-study.json');
export async function loadClassifiers(task){
  if(!['mission','steering'].includes(task))throw Error('Select a study.');
  const study=await languageStudy();
  const get=name=>verified('NLP/steering/'+name+'.json',study.models[name+'.json']);
  const [encoder,base]=await Promise.all([get(task+'-encoder'),task==='mission'?verified('NLP/model.json',study.bow):get('steering-counts')]);
  return {task,encoder,counts:task==='mission'?base.models.BoW:base,study};
}

// text_units, turn_tokens and token_input. No spelling replacement in this view.
export function textUnits(text,task){
  if(typeof text!=='string')throw Error('Type one request.');
  const phrase=text.replaceAll('’',"'").toLowerCase();
  if(task==='steering'){
    const s=phrase.replace(/[\u064b-\u0652]/g,'').replace(/^ +| +$/g,'');
    const words=s.match(/[a-z]+(?:'[a-z]+)?|[ء-غف-ي]+/g)||[];
    if(text.length>180||/[\r\n]/.test(text)||!/^[a-zء-غف-ي ']+[.!?؟]?$/.test(s)||
       !words.length||words.length>16||words.join(' ')!==s.replace(/[.!?؟]$/,'').trim().replace(/ +/g,' '))
      throw Error('Enter 1–16 English or Arabic words, separated by spaces. Use at most one final punctuation mark.');
    return words;
  }
  const t=phrase.trim().replace(/[!?.]+$/,'').trim().replace(/ +/g,' ');
  const words=t.match(/[a-z]+(?:'[a-z]+)?/g)||[];
  if(text.length>500||/[\u0000-\u001f\u007f]/.test(text)||!/^[a-zA-Z ']+[!?.]*$/.test(text.replaceAll('’',"'").trim())||
      !words.length||words.length>16||words.join(' ')!==t)
    throw Error('Enter 1–16 English words without numbers or internal punctuation. For Egyptian Arabic, choose Ground turns.');
  return words;
}
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const project=(x,W,b)=>W.map((weights,i)=>dot(x,weights)+(b?.[i]??0));
const add=(a,b)=>a.map((x,i)=>x+b[i]);
function softmax(logits){
  const m=Math.max(...logits),v=logits.map(x=>Math.exp(x-m)),total=v.reduce((a,b)=>a+b,0);
  if(!(total>0))throw Error('Invalid score. No review is possible.');
  return v.map(x=>x/total);
}
function output(logits,labels){
  const probabilities=softmax(logits);
  return {logits,probabilities,label:labels[probabilities.indexOf(Math.max(...probabilities))]};
}

// _forward_text in NLP/main.py. The recorded heads use the raw dot product.
// Beginning with a trained word row and the position row, keep every intermediate.
export function encode(model,words){
  const {heads,width,positions:limit}=model.design,dim=width/heads;
  if(!words.length||words.length>limit)throw Error('The input exceeds the saved positions.');
  const indices=words.map(w=>model.vocabulary.indexOf(w)+1);
  const unknown=words.filter((_,i)=>!indices[i]),A=model.tensors;
  const embeddings=indices.map(i=>A['word.weight'][i]);
  const positions=A['position.weight'].slice(0,words.length);
  const combined=embeddings.map((v,i)=>add(v,positions[i]));
  const linear=(x,n)=>project(x,A[n+'.weight'],A[n+'.bias']);
  function headsOf(n){
    const rows=combined.map(x=>linear(x,n));
    return Array.from({length:heads},(_,h)=>rows.map(row=>row.slice(h*dim,(h+1)*dim)));
  }
  const query=headsOf('query'),key=headsOf('key'),value=headsOf('value');
  const scores=query.map((head,h)=>head.map(q=>key[h].map(k=>dot(q,k))));
  const attention=scores.map(head=>head.map(softmax));
  const weighted=attention.map((head,h)=>head.map(row=>Array.from({length:dim},(_,j)=>
    row.reduce((s,w,i)=>s+w*value[h][i][j],0))));
  const joined=words.map((_,i)=>weighted.flatMap(head=>head[i]));
  const projected=joined.map(x=>linear(x,'project'));
  const preactivation=projected.map(x=>linear(x,'first'));
  const relu=preactivation.map(x=>x.map(a=>Math.max(0,a)));
  const encoded=relu.map(x=>linear(x,'second'));
  return {task:model.task,model:model.task,words,indices,unknown,labels:model.labels,embeddings,positions,combined,
    query,key,value,dot:scores,attention,weighted,joined,projected,preactivation,relu,encoded,
    output_weights:A['out.weight'],output_bias:A['out.bias'],...output(linear(encoded[0],'out'),model.labels)};
}
function baseline(model,words,labels){
  const vocab=model.spec?.vocabulary??model.vocabulary;
  const weight=model.weight??model.tensors['out.weight'],bias=model.bias??model.tensors['out.bias'];
  const features=[],vector=vocab.map((term,index)=>{
    const count=words.filter(w=>term===w).length;
    if(count){
      const w=weight.map(row=>row[index]);
      features.push({term,index,count,weight:w,contribution:w.map(x=>x*count)});
    }
    return count;
  });
  return {features,bias,...output(project(vector,weight,bias),labels)};
}
export function languageGate(trace,policy){
  const {words,task,label,unknown}=trace;
  const signals=Object.fromEntries(['negative','compound','stop'].map(k=>[k,words.filter(w=>
    policy[k].includes(w)||(k==='negative'&&w.endsWith("n't")))]));
  const matches=Object.entries(policy[task]).filter(([,pattern])=>new RegExp('^(?:'+pattern+')$').test(words.join(' ')));
  const matched=matches.length===1?matches[0][0]:null;
  const reason=signals.negative.length?'negation':signals.compound.length?'compound':signals.stop.length?'stop':
    unknown.length?'unknown':!matched?(words.some(w=>policy.clarify.includes(w))?'ambiguous':'unsupported'):
    ['reject','hold'].includes(label)?'refusal':matched!==label?'disagreement':'agreement';
  return {reason,status:reason==='agreement'?'review':'withhold',matched,signals,
    advisory:reason==='agreement'?label:null,motor_output:false,human_confirmed:false};
}
export function evaluate(text,models){
  const {task,encoder,counts,study}=models,words=textUnits(text,task);
  const trace=encode(encoder,words);
  return {text,normalized:words.join(' '),task,encoder:trace,counts:baseline(counts,words,trace.labels),
    decision:languageGate(trace,study.policy),motor_output:false,human_confirmed:false};
}
export function omit(index,source,models){
  const words=source.encoder.words.filter((_,i)=>i!==index);
  if(!words.length||words.length===source.encoder.words.length)return null;
  // The altered input has no expected label and is never sent to the interpreter.
  return {encoder:encode(models.encoder,words),counts:baseline(models.counts,words,models.encoder.labels),
    origin:'token omitted for inspection only',motor_output:false};
}

// The five synthetic probes are constant down every column. Use the measured
// signed profile from Python, with no approximation or interpolation of pixels.
export function fixtureAt(fixture,threshold=null){
  const original=fixture.reading;
  if(threshold===null)return original;
  if(!Number.isFinite(threshold)||threshold<0||threshold>255)throw Error('Invalid threshold.');
  const spans=[];
  for(let x=0;x<fixture.signed.length;x++){
    if(Math.max(fixture.signed[x],0)<=threshold)continue;
    const tail=spans.at(-1);
    if(tail&&tail[1]+1===x)tail[1]=x;
    else spans.push([x,x]);
  }
  const ok=spans.length===1&&spans[0][0]>0&&spans[0][1]<original.size[0]-1;
  const mid=ok?(spans[0][0]+spans[0][1])/2:null;
  return {...original,iterations:[],threshold,rows:original.rows.map(row=>({y:row.y,spans})),
    foreground:spans.reduce((n,[a,b])=>n+1+b-a,0)*original.size[1],
    crossing:ok?[spans[0],spans[0]]:null,mid,x:mid,status:ok?'review':'hold',
    reason:ok?'one_region':spans.length>1?'multiple_regions':!spans.length?'missing_region':'clipped_region'};
}
export function measured(study,water,metric){
  const levels=['0.2','0.4','0.6','0.8','1.0'];
  return levels.map(level=>{
    const rows=study.records.filter(row=>row.water===water&&row.level===level);
    const count=key=>rows.filter(row=>row[key][metric]).length;
    if(rows.length!==60)throw Error('Missing comparison rows.');
    return {level,total:rows.length,raw:count('raw'),filtered:count('filtered'),held:rows.filter(r=>r.filtered.x==null).length};
  });
}
