// Browser evaluation of the locked CP59 course models. See NN/main.py:249–320
// and NLP/main.py:2050–2085, 2135–2182, 2242–2255, 2341–2362, 2443–2668.
// Inputs stay in memory. Network reads are GETs of predetermined, static files.
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const softmax=x=>{const peak=Math.max(...x),p=x.map(v=>Math.exp(v-peak)),s=p.reduce((a,b)=>a+b);return p.map(v=>v/s)};
const outer=(a,b)=>a.map(v=>b.map(w=>v*w));
const relu=x=>Math.max(x,0);
const sum=(x,y)=>x.map((v,i)=>v+y[i]);
const linear=(v,w,b)=>b.map((value,i)=>w.reduce((t,row,j)=>t+row[i]*v[j],0)+value);
const pick=(o,key,fallback)=>Object.hasOwn(o,key)?o[key]:fallback;
const cache=new Map();
async function readAsset(name,raw=false){
 if(!cache.has(name))cache.set(name,(async()=>{
   const r=await fetch('./'+name,{credentials:'omit',mode:'same-origin',signal:AbortSignal.timeout(45000)});
   if(!r.ok)throw Error('Could not load the saved model. Check the connection and retry.');
   return raw?r.text():r.json()
 })().catch(err=>{cache.delete(name);throw err}));
 return cache.get(name)
}

export function sensorReference(t,raw,index=null,label=null){
 if(!Array.isArray(raw)||raw.length!==4||raw.some(v=>!Number.isFinite(v)||v<=0||v>5))
  throw Error('Provide four distances above zero and at most 5 metres.');
 const {W1,b1,W2,b2,classes,weights,mean,std,axis_order,units,hidden,note}=t;
 const x=raw.map((v,i)=>(v-mean[i])/std[i]),a=linear(x,W1,b1),z=a.map(relu);
 const logits=linear(z,W2,b2),p=softmax(logits);
 const trace={source:index==null?'Entered distances, no measured label':'Held-out UCI observation',record_index:index,
  axis_order,units,raw,raw_metres:raw,normalized:x,mean,std,weights,hidden,W1,b1,W2,b2,
  hidden_preactivation:a,hidden_activation:z,activations:z,logits,probabilities:p,classes,
  actual:null,predicted:classes[p.indexOf(Math.max(...p))],motor_output:false,note};
 if(index!=null){
   const y=classes.indexOf(label);
   if(y<0||!Number.isInteger(index)||index<4364||index>=5456)throw Error('Choose a recorded test row from 4364 to 5455.');
   const dy=p.map((v,j)=>v-(j===y?1:0)),dh=W2.map((w,i)=>a[i]>0?dot(w,dy):0);
   Object.assign(trace,{actual:label,cross_entropy:-Math.log(p[y]),output_gradient:dy,hidden_gradient:dh,
     dW1:outer(x,dh),db1:dh,dW2:outer(z,dy),db2:dy})
 }
 return trace
}

function readWords(text){
 if(typeof text!=='string'||!text.trim()||[...text].length>300)throw Error('Enter one short, typed request (up to 300 characters).');
 const norm=text.toLowerCase().replaceAll('’',"'").replace(/[\u064b-\u0652\u0640]/g,'').replace(/[٠-٩]/g,w=>'٠١٢٣٤٥٦٧٨٩'.indexOf(w));
 if(/[^a-zء-غف-ي0-9 '!?.،,؟:;-]/.test(norm))throw Error('Use English or Arabic words, digits and ordinary punctuation.');
 const words=norm.match(/[a-z]+(?:'[a-z]+)?|[ء-غف-ي]+|[0-9]+(?:[.][0-9]+)?/g)||[];
 if(!words.length||words.length>48)throw Error('Use 1 to 48 words.');
 return words
}
function pieces(w,split,lex){
 if(split){
   const lead=w.startsWith('و')?['و']:[],bare=w.slice(lead.length);
   if(lead.length&&lex.positive.includes(bare))return [...lead,bare];
   if(bare.endsWith('ش'))for(const prefix of ['ما','م','']){
     const stem=bare.slice(prefix.length,-1);
     if(bare.startsWith(prefix)&&lex.action.includes(stem))return [...lead,...(prefix?['ما']:[]),stem,'ش']
   }
 }
 return [w]
}
function predictRoles(model,words,context){
 const tags=[],steps=[];
 for(const token of words){
   const previous=tags.at(-1)||'',row=context?pick(model.context,previous,{}):{};
   const via=Object.hasOwn(row,token)?'bigram':Object.hasOwn(model.lexicon,token)?'unigram':'default';
   const label=pick(row,token,pick(model.lexicon,token,model.default));
   steps.push({token,previous,via,label});tags.push(label)
 }
 return {tags,steps}
}
// This encoder uses the unscaled query-key product implemented by rb_encoder.
function attention(m,words,observe=null){
 const w=m.weights,token_ids=words.map(x=>pick(m.ids,x,0));
 const x=token_ids.map((id,i)=>sum(w['word.weight'][id],w['position.weight'][Math.min(i,m.cap)]));
 const project=(rows,key)=>rows.map(row=>w[key+'.weight'].map((k,i)=>dot(row,k)+(w[key+'.bias']?.[i]??0)));
 const split=key=>{
  const rows=project(x,key),width=rows[0].length/m.heads;
  return Array.from({length:m.heads},(_,h)=>rows.map(r=>r.slice(h*width,(h+1)*width)))
 };
 const q=split('query'),k=split('key'),v=split('value');
 const logits=q.map((head,h)=>head.map(row=>k[h].map(col=>dot(row,col))));
 const matrix=logits.map(head=>head.map(softmax));
 const joined=words.map((_,i)=>matrix.flatMap((head,h)=>v[h][0].map((_,j)=>
   head[i].reduce((t,p,r)=>t+p*v[h][r][j],0))));
 const z=project(joined,'project'),hidden=project(z,'first').map(r=>r.map(relu));
 const last=project(hidden,'last'),probabilities=last.map(softmax);
 if(observe)observe({token_ids,words,q,k,v,logits,matrix,joined,z,hidden,last,probabilities,labels:m.labels,
   word:token_ids.map(id=>w['word.weight'][id]),position:words.map((_,i)=>w['position.weight'][Math.min(i,m.cap)]),x});
 return {tags:probabilities.map(p=>m.labels[p.indexOf(Math.max(...p))]),token_ids,labels:m.labels,probabilities,attention:matrix}
}
function attachRoles(pass,surface,parts){
 let offset=0;const spans=[],actions=[],gaps=[];
 const at_words=parts.map(row=>{
   offset+=row.length;
   return pass.tags[offset-(row.length>1&&row.at(-1)==='ش'?2:1)]
 });
 at_words.forEach((label,i)=>{
   if(label==='other')return;
   const last=spans.at(-1);
   if(last&&last[0]===label&&last[2]===i&&!['want','avoid','action'].includes(label))last[2]=i+1;
   else spans.push([label,i,i+1])
 });
 for(const [role,a,b]of spans){
   const text=surface.slice(a,b).join(' '),recent=actions.at(-1);
   if(role==='want'||role==='avoid'){
      const u=parts[a],action=u.length>1&&u.at(-1)==='ش'?u.at(-2):u.at(-1);
      actions.push({polarity:role,action,target:'',condition:'',at:a,surface:text});
   }else if(role==='target'||role==='condition'){
      if(!recent)gaps.push('unattached '+role);
      else if(recent[role])gaps.push('multiple '+role+' spans under one action');
      else recent[role]=text
   }
 }
 if(!actions.length)gaps.push('no requested action');
 for(const item of actions)if(!item.target)gaps.push('missing target');
 return {...pass,at_words,actions,gaps}
}
export function command(model,lex,text,morph=true,method=model.selected){
 const surface=readWords(text),parts=surface.map(w=>pieces(w,morph,lex)),units=parts.flat();
 const raw={word:predictRoles(model,units,false),context:predictRoles(model,units,true),attention:attention(model.encoder,units)};
 if(!Object.hasOwn(raw,method))throw Error('Choose one of the recorded taggers.');
 const passes=Object.fromEntries(Object.entries(raw).map(([k,r])=>[k,attachRoles(r,surface,parts)]));
 const reading=passes[method],actions=reading.actions,questions=[];
 const unknown=[...new Set(units.filter(w=>!model.vocab.includes(w)))].sort();
 const has=phrase=>phrase.split(' ').some(k=>units.includes(k));
 if(has('it that this one either or them there ده دي ولا او أو التاني الاتنين'))questions.push('Name each target explicitly and choose one instruction per clause.');
 if(unknown.length)questions.push('Unseen words need confirmation: '+unknown.join(', ')+'.');
 if(has('if unless without instead except only excepting لو إلا غير بدون'))questions.push('This reading does not resolve exceptions or conditional instructions.');
 if(/[?؟]/.test(text)||'how what were was where which كام فين هل'.split(' ').includes(units[0]))questions.push('If this is a question, switch to evidence and ask about one record.');
 if(reading.gaps.length)questions.push('Check the missing or unattached part of the request.');
 if(reading.tags.filter(w=>w==='negator').length!==actions.filter(a=>a.polarity==='avoid').length)
   questions.push('The negative cues and predicted prohibitions do not agree.');
 if(actions.some(a=>actions.some(b=>a.at!==b.at&&a.target===b.target&&a.polarity!==b.polarity)))
   questions.push('Opposite instructions mention the same target. Please clarify.');
 if(has('then وبعدين بعدها بعد before after ثم وبعدها'))questions.push('Check the order with the operator. Text order alone is not a schedule.');
 const issues=actions.map(a=>a.condition).filter(Boolean);
 return {kind:'command',text,surface,units,parts,method,selected:model.selected,morphology:morph,unknown,actions,passes,questions,
    requested_conditions:issues,status:questions.length?'clarify':'readback',
    limit:issues.length?'A requested condition is not a finding. This system has no defect labels.':'Please check the proposed reading. No action is sent to the rover.',
    human_confirmed:false,motor_output:false}
}

// CountVectorizer and TfidfVectorizer use the vocabulary and matrices fitted by
// rb_index. Only the input vector is computed here, never a new vocabulary.
function normalize(x){
 const magnitude=Math.sqrt(dot(x,x));
 return magnitude?x.map(n=>n/magnitude):x
}
function retrieve(index,words,method,observe=null){
 const m=index.matrices[method];
 if(!['counts','tfidf'].includes(method))throw Error('Select counts or tfidf.');
 const bow=Array(Object.keys(m.vocab).length).fill(0);
 for(const w of words.join(' ').match(/[\p{L}\p{N}_]+/gu)||[])if(Object.hasOwn(m.vocab,w))bow[m.vocab[w]]++;
 const x=m.idf?normalize(bow.map((n,i)=>n*m.idf[i])):bow;
 const unit=normalize(x),terms=[...new Set(words)].sort();
 if(observe)observe({fields:index.fields,terms,bow,unit,x,m,rows:m.rows.map(normalize)});
 return index.fields.map((field,i)=>({field,score:dot(unit,normalize(m.rows[i])),
   words:terms.filter(t=>Object.hasOwn(m.vocab,t)&&m.rows[i][m.vocab[t]]>0)}))
  .sort((a,b)=>b.score-a.score||(a.field<b.field?-1:a.field>b.field?1:0))
}
function checkScope(w,field,receipt,d){
 const keys=new Set(w),has=items=>(Array.isArray(items)?items:items.split(' ')).some(x=>keys.has(x));
 const ids=w.filter(v=>/^\d+$/.test(v)).map(Number),i=ids.length===1?ids[0]:null;
 const metric=has('psnr ssim decibels ديسيبل التشابه');
 const no=reason=>['no_record',reason],ask=reason=>['clarify',reason];
 if(has(d.unsupported))return no('There is no defect, safety or segmentation record. A tile score cannot answer this.');
 if(has('last yesterday previous earlier prior قبلها السابقة امبارح الليفاتت'))return no('No previous field inspection is stored in this session.');
 if(has('weather email emails motor motors battery turns pii health wifi person name fingerprint حرارة الشحن'))return no('There is no matching inspection measurement.');
 if(ids.length>1||w.some(v=>v.includes('.')))return ask('Use a single integer record identifier per question.');
 if(has('or either ولا أو او'))return ask('Ask for one piece of evidence at a time.');
 if(has('better worse improved increased fell rose lower dropped gains losses')&&has('both together')&&!field.startsWith('study.'))
   return ask('The closest passage does not give a combined result for this study.');
 if(has('ssim')&&has('psnr')&&!has('both together الاتنين معا'))return ask('Choose one measure for a case or ask about both measures across the study.');
 if(field.startsWith('case.')){
   if(i==null){
     if(metric&&(receipt||has('this live current upload uploaded دي الحالية')))return no('An uploaded frame has no paired reference. Only recorded test pairs have these scores.');
     return ask('Which recorded case? Use an index from 0 to 599.')
   }
   if(i<0||i>=600)return no('Case outside the 0–599 test register.')
 }else if(field==='nav.record'){
   if(i!==5064)return ask('The linked sensor example is record 5064. Name it to inspect that row.')
 }else if(ids.length&&!(field==='pi.time'&&i===4))return no('The retrieved field cannot support that record number.');
 if(field.startsWith('frame.')&&!receipt)return no('No active image record. Run one photograph first.');
 if(field.startsWith('frame.')&&metric)return no('A photo without a paired reference has no PSNR or SSIM.');
 if(field.startsWith('study.')&&field!=='study.size'&&!has('both together الاتنين المقياسين'))
   return ask('Specify both measures for the study, or one measure and a case number.');
 if(field==='pi.time'&&!has('pi raspberry atto الراسبيري'))return ask('Which benchmark do you mean?');
 if(field==='nav.performance'&&!has('nn navigation network wall الشبكة الملاحة'))return ask('Which classifier do you mean?');
 if(field==='frame.count'&&has(d.focus['frame.peak']))return ask('Ask for a single value, a count or the maximum score.');
 if(field==='frame.filter'&&!has('this frame photo photograph uploaded current latest active دي الحالية'))return ask('Specify the active photo or an indexed case.');
 if(field==='nav.record'&&has('filter psnr ssim tiles pi'))return no('The navigation example only records a direction.');
 if(!has(d.focus[field]))return ask('The strongest passage does not establish the requested field.');
 return ['answered','Verified field and record scope.',i]
}
export function question(d,text,method,receipt=false){
 const words=readWords(text);
 if(/[-−]\s*[0-9٠-٩]/.test(text))throw Error('A case identifier must be a nonnegative integer.');
 const ranking=retrieve(d,words,method).slice(0,3),winner=ranking[0];
 let [status,reason,index]=checkScope(words,winner.field,receipt,d),key=null,answer=null,source=null;
 if(status==='answered'&&(winner.score<=0||Math.abs(winner.score-ranking[1].score)<1e-12)){
   status='clarify';reason='There is no unique matching passage.'
 }
 if(status==='answered'){
   key=winner.field+(winner.field.startsWith('case.')?':'+index:'');
   if(!d.answers[key])throw Error('No verified evidence for the chosen field.');
   [answer,source]=d.answers[key]
 }
 return {kind:'question',text,words,method,ranking,status,reason,answer,source,key,motor_output:false,human_confirmed:false}
}

export async function browserRun(kind,input,session){
 if(kind==='sensor'){
   if(input.raw)return sensorReference(session.nn.readings[0],input.raw);
   const i=input.index;
   if(!Number.isInteger(i)||i<4364||i>=5456)throw Error('Choose a held-out row between 4364 and 5455.');
   const lines=await readAsset('app/NN/sensor_readings_4.csv',true),row=lines.trim().split(/\r?\n/)[i].trim().split(',');
   return sensorReference(session.nn.readings[0],row.slice(0,4).map(Number),i,row[4])
 }
 if(kind==='corpus'){
   if(!Number.isInteger(input.index)||input.index<0||input.index>=120)throw Error('Select a held-out HuRIC example from 0 to 119.');
   return (await readAsset('review/corpus59.json'))[input.index]
 }
 const lookup=await readAsset('review/questions59.json');
 if(kind==='command'){
   const model=await readAsset(input.morph?'app/NLP/readback/frozen/split.json':'app/NLP/readback/frozen/plain.json');
   return command(model,lookup.arabic,input.text,input.morph,input.method)
 }
 if(kind==='question')return question(lookup,input.text,input.method,!!input.receipt);
 throw Error('Choose a request, a question, a recorded command or a distance reading.')
}
// The visual inspector observes the same pass, leaving the scientific return value unchanged.
export async function inspectHeads(words,morph=true){
 if(!Array.isArray(words)||!words.length||words.length>64)throw Error('Select a short recorded or live request.');
 const model=await readAsset('app/NLP/readback/frozen/'+(morph?'split':'plain')+'.json');
 let trace;
 const out=attention(model.encoder,words,t=>{trace=t});
 return {...trace,tags:out.tags,motor_output:false}
}
export async function inspectQuestion(text,method,receipt){
 const data=await readAsset('review/questions59.json');
 const result=question(data,text,method,receipt);
 let trace;
 const all=retrieve(data,result.words,method,t=>{trace=t});
 const terms=[...new Set([...trace.terms,...Object.keys(trace.m.vocab).filter(w=>trace.bow[trace.m.vocab[w]]>0)])].map(word=>{
   const col=Object.hasOwn(trace.m.vocab,word)?trace.m.vocab[word]:-1;
   return {word,col,count:col<0?0:trace.bow[col],query:col<0?0:trace.unit[col]}
 });
 const fields=all.map(f=>{
   const idx=trace.fields.indexOf(f.field);
   return {...f,terms:terms.map(t=>{
     const weight=t.col<0?0:trace.rows[idx][t.col];return {...t,weight,part:t.query*weight}
   })}
 });
 return {result,fields,terms,motor_output:false}
}
export function downloadTrace(value,name){
 const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download=name+'.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(url),2000)
}
