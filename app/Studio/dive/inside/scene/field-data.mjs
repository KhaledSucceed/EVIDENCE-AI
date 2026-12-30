// Static public inputs only. Never put a student's sentence or filename in a URL.
// The two Python entry points define the science. This is their CPU inference view.
const root=new URL('../../../../../',import.meta.url);
const manifest={
  'app/DIP/pipe-study.json':'4f528339fcfa0abdd53eb97dbc6500d08bb06bd6991ad2b58f7bb19f1ccd30d4',
  'app/NLP/language-study.json':'d88545af2006df513e52a1ab51c2b6ee322e83db910f86f8affbd109748f8658'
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
export const pipeStudy=()=>verified('app/DIP/pipe-study.json');
export const languageStudy=()=>verified('app/NLP/language-study.json');
export async function loadClassifiers(task){
  if(!['mission','steering'].includes(task))throw Error('Select a study.');
  const study=await languageStudy();
  const get=name=>verified('app/NLP/steering/'+name+'.json',study.models[name+'.json']);
  const [encoder,base]=await Promise.all([get(task+'-encoder'),task==='mission'?verified('app/NLP/model.json',study.bow):get('steering-counts')]);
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


// CP51 reuses the two original forward paths. There is no negation shortcut.
const pairSHA='64d30dcd8dcd8b21d6151a7437751760be2b9ba81e5220606aa7664e3f0cff37';
const pipeSHA='7c39cf00642e7d20273a8531d086f59d0069198e5fa714b0472ae7950dbaed1b';
export async function pairedStudy(task){
  if(!['mission','steering'].includes(task))throw Error('Select a study.');
  const [source,report]=await Promise.all([languageStudy(),verified('app/NLP/negation/evaluation.json',pairSHA)]);
  const taskReport=report[task];
  const arms=['archived','original_training','paired_encoder','paired_counts'];
  const tensors=await Promise.all(arms.map(k=>{
    const old=k==='archived',file=task+'-'+(old?'encoder':k)+'.json';
    return verified('app/NLP/'+(old?'steering/':'negation/')+file,(old?source.models:report.models)[file]);
  }));
  const models=Object.fromEntries(arms.map((key,i)=>[key,tensors[i]]));
  const examples={},pairs={};
  for(const split of ['practice','challenge','regression']){
    for(const row of taskReport[split]?.cases??[]){
      const id=split==='practice'?'P'+row.id:row.id;
      examples[id]={...row,id,split};
      if(row.pair!=null)(pairs[split+row.pair]??=[]).push(id);
    }
  }
  for(const ids of Object.values(pairs)){
    if(ids.length!==2)throw Error('Incomplete request pair.');
    examples[ids[0]].partner=ids[1];examples[ids[1]].partner=ids[0];
  }
  for(const [arm,m] of Object.entries(models)){
    if(m.task!==task||m.test_rows_used_for_fitting_or_selection!==0||
       m.epoch!==taskReport.runs[arm].epoch||m.rate!==taskReport.runs[arm].rate||
       (arm!=='archived'&&m.extension!==report.lock))throw Error('Unexpected training record.');
  }
  const checkpoints={archived:source.models[task+'-encoder.json']};
  for(const arm of arms.slice(1))checkpoints[arm]=report.models[task+'-'+arm+'.json'];
  return {task,models,counts:models.paired_counts,study:{policy:source.policy,examples,checkpoints,
     comparison:taskReport,manifest:pairSHA}};
}
export function evaluatePair(text,data,arm='paired_encoder'){
  const words=textUnits(text,data.task),raw={};
  for(const key of ['archived','original_training','paired_encoder']){
    const result=encode(data.models[key],words);
    result.model=data.task+'/'+key; // The optics cache has to change even if the input did not.
    raw[key]=result;
  }
  const counts={...baseline(data.counts,words,raw.paired_encoder.labels),labels:data.counts.labels};
  const decision=languageGate(raw.paired_encoder,data.study.policy);
  return {text,normalized:words.join(' '),task:data.task,raw,counts,encoder:raw[arm],decision,
          policyInput:'paired_encoder',motor_output:false,human_confirmed:false};
}
export async function recoveryStudy(){
  const [original,recovery]=await Promise.all([pipeStudy(),verified('app/DIP/pipe-recovery.json',pipeSHA)]);
  if(recovery.parent!==manifest['app/DIP/pipe-study.json']||recovery.motor_output!==false||
     recovery.records.length!==original.records.length||recovery.records.some((r,i)=>
       r.id!==i||original.records[i].filtered.reason!==r.prior))throw Error('Image pairs do not match.');
  return {...original,recovery,manifest:pipeSHA};
}
export function outcome(row){
  if(row.x==null)return 'held';
  if(row.middle&&row.bottom)return 'both';
  return row.middle?'middle_only':row.bottom?'bottom_only':'neither';
}
export function recoveredPoints(study,water,metric){
  const check=r=>metric==='both'?r.middle&&r.bottom:metric==='readings'?r.x!=null:r[metric];
  return measured(study,water,'middle').map(({level,total})=>{
    const rows=study.records.filter(r=>r.water===water&&r.level===level);
    const latest=rows.map(r=>study.recovery.records[r.id]);
    return {level,total,raw:rows.filter(r=>check(r.filtered)).length,filtered:latest.filter(check).length,
            held:latest.filter(r=>r.x==null).length};
  });
}


// Measured frame colours and references made from training photographs only.
// The test label is deliberately unavailable to the distance calculation.
const swatchHash='57816ce07818536ce378fdbb5bc5f8a5f8538ec41f7eb705318c786026705a71',waterHash='8519752dee4a586a4393796b636dd6c9215bcee8820adb71d8ab6cfadc6c1d99';
export async function colourStudy(){
  const [source,bank,water]=await Promise.all([pipeStudy(),
    verified('app/DIP/water-colours.json',swatchHash),verified('app/DIP/water-study.json',waterHash)]);
  if(water.references!==swatchHash||water.parent!==manifest['app/DIP/pipe-study.json']||
     bank.n!==191*640*360||bank.conditions.length!==15||water.motor_output!==false||
     water.records.length!==source.records.length||water.records.some((z,i)=>z.id!==i||z.match!==(z.closest===source.records[i].water)))
    throw Error('Colour references do not match the training archive.');
  const refs=bank.conditions.map(({water,level,sums})=>({water,level,rgb:sums.map(v=>v/bank.n)}));
  return {...source,refs,water,manifest:waterHash};
}
export function compareRGB(rgb,refs){
  if(rgb.length!==3||rgb.some(x=>!Number.isFinite(x)||x<0||x>255))throw Error('Enter three channel means from 0 to 255.');
  const comparisons=refs.map(ref=>{
    const squared=rgb.map((v,j)=>(v-ref.rgb[j])**2);
    return {...ref,squared,distance:Math.sqrt(squared.reduce((a,b)=>a+b,0))};
  }).sort((a,b)=>a.distance-b.distance);
  const tie=comparisons[0].distance===comparisons[1].distance;
  return {rgb,comparisons,closest:tie?null:comparisons[0].water,reference_level:tie?null:comparisons[0].level,motor_output:false};
}
