import {read as verified61} from './replay-bank.mjs';
/* Replay only. The course code produces every state. The viewer never fits parameters.
   Archive names and row numbers stay visible so a presenter can reproduce a claim. */
import {safe,by,pct,two,fmt,fname,shortLabel,parameter} from './seminar-tools.mjs';
import {lens57} from './turning.mjs';
import {browserRun,downloadTrace} from './browser-inference.mjs';
import {fieldName} from './scope61.mjs';
const abs=x=>Math.abs(x);
const c='#9df3d8',g='#ffd18d',e='#b1c8c8';
const row=(kind,name,val,note='')=>`<div class="kv61"><span>${name}</span><b class="${kind}">${val}</b>${note?`<small>${note}</small>`:''}</div>`;
const flag=(value,label,label2)=>`<strong class="${value?'good61':'warn61'}">${value?label:label2}</strong>`;
const cmd=(act,text,pressed,extra='')=>`<button type="button" data-op="${act}" ${pressed==null?'':`aria-pressed="${pressed}"`} ${extra}>${text}</button>`;
const options=(data,k)=>data.map(([val,txt])=>`<option value="${safe(val)}" ${val===k?'selected':''}>${safe(txt)}</option>`).join('');
const select=(id,text,arr,k)=>`<label>${text} <select id="${id}">${options(arr,k)}</select></label>`;
const hint=(desc,ref)=>`<div class="origin61"><p>${desc}</p><small>${ref}</small></div>`;
const switcher=(list,k)=>list.map(([i,title])=>cmd(i,title,k===i)).join('');
const split=(figure,note)=>`<div class="spread61"><section class="figure61">${figure}</section><section class="notes61">${note}</section></div>`;
const plotX=(idx,n)=>47+(idx/(n-1))*523;
const num=v=>v!==0&&abs(v)<1e-5?v.toExponential(2):fmt(v,5);
function chart(run,at,accuracy){
 const vs=run.values,n=vs.length;
 const x=i=>plotX(i,n),line=accuracy?3:1;
 const hi=accuracy?1:Math.max(...vs.flatMap(a=>a.slice(1,3)))*1.05;
 const low=accuracy?Math.floor(Math.min(...vs.flatMap(a=>a.slice(3,5)))*10)/10:0;
 const y=v=>224-193*((v-low)/(hi-low));
 const axis=v=>accuracy?pct(v,0):fmt(v,2);
 const series=(l,i)=>vs.slice(0,i+1).map((v,j)=>x(j)+','+y(v[l])).join(' ');
 const best=run.best-1;
 return `<svg id="trace61" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 590 261" role="img" aria-label="${accuracy?'Accuracy':'Cross-entropy'} by recorded epoch. Select an epoch with the slider.">
 ${[0,.25,.5,.75,1].map(frac=>{const val=low+frac*(hi-low);return `<path d="M47 ${y(val)}h523" stroke="#aadddd32"/><text x="39" y="${y(val)+5}" text-anchor="end">${axis(val)}</text>`}).join('')}
 ${[0,Math.round(n*.25)-1,Math.round(n*.5)-1,Math.round(n*.75)-1,n-1].map(i=>`<text x="${x(i)}" y="246" text-anchor="middle">${i+1}</text>`).join('')}
 <path d="M${x(best)} 24V224" stroke="${g}" stroke-width="1.8" stroke-dasharray="4 5"/><text x="${x(best)}" y="17" fill="${g}" text-anchor="end">Minimum loss · ${run.best}</text>
 <path d="M${x(at)} 27V224" stroke="#eef7f088" stroke-width="1.6"/>
 ${[c,g].map((color,i)=>`<g fill="none" stroke="${color}" stroke-linejoin="round"><polyline opacity=".23" points="${series(line+i,n-1)}" stroke-width="2"/><polyline points="${series(line+i,at)}" stroke-width="3"/><circle cx="${x(at)}" cy="${y(vs[at][line+i])}" r="5.4" fill="${color}" stroke="#082127" stroke-width="2.3"/></g>`).join('')}</svg>`
}
function learning(d,state,history){
 const {run,at,accuracy}=state;
 const arr=d.runs[run],r=arr.values[at],ex=history.runs[run].states[at].example;
 const val=i=>accuracy?pct(r[i+2],2):fmt(r[i],5);
 const m=arr.values[arr.best-1],final=arr.values.at(-1);
 return `<div class="ops61">
 ${select('config61','Run',d.runs.map((x,i)=>[i,(x.hidden?`${x.hidden} hidden`:'Linear')+` · η ${x.rate}`+(x.l2?` · L2 ${x.l2}`:'')+(i===d.winner?'  ✓ selected':'')]),run)}
 ${switcher([['loss','Loss'],['accuracy','Accuracy']],accuracy?'accuracy':'loss')}
 </div>`+split(`<div class="key61"><b>Training <span>${val(1)}</span></b><b>Validation <span>${val(2)}</span></b></div>
 ${chart(arr,at,accuracy)}
 <div class="keys61">${cmd('back','‹',null,'aria-label="Previous epoch"')}${cmd('play',state.play?'Pause':at===arr.values.length-1?'Replay':'Play')}${cmd('next','›',null,'aria-label="Next epoch"')}<b>Epoch ${r[0]} / ${arr.values.length}</b><input type="range" id="scrub61" min="1" max="${arr.values.length}" value="${r[0]}" aria-label="Recorded epoch"></div>`,
 `<small>Selection by validation loss</small><h3>${arr.best<arr.values.length?'Why stop at '+arr.best+'?':'Lowest at the final epoch.'}</h3>
 ${row('warn61','Epoch '+arr.best,fmt(m[2],5))}
 ${arr.best!==final[0]?row('','Epoch '+final[0],fmt(final[2],5)):''}
 <p>${run===d.winner?'The lowest value across all four runs. We keep these weights before examining the test set.':'This run did not win. The 12-unit model at epoch 98 had the lowest validation loss.'}</p>
 <div class="prob61"><small>Validation row ${ex.index} · ${shortLabel(d.classes[ex.actual])}</small>${probability(ex.probabilities,d.classes)}</div>`)
 +hint('380 saved epochs · 3,273 training rows and 1,091 validation rows. Each point comes from its own weights. The shaded lines show the rest of the recorded run.','N.N. Full Lec pp. 1506–1507, 1633 · NN/main.py 61–130 · review/history.json')
}
function probability(ps,classes){
 return ps.map((p,i)=>`<div class="pbar61"><span>${shortLabel(classes[i])}</span><i><b style="width:${p*100}%"></b></i><b>${p<.0001?'&lt;0.01%':pct(p,2)}</b></div>`).join('')
}
function trainingStep(d,state,h){
 const {atStep,k}=state,u=h.update;
 const v=h.momentum*u.previous_velocity[k]+u.gradient[k];
 const obs=atStep===3?u.after:u.before;
 const one=u.before.actual,gradient=u.before.probabilities[one]-1;
 const idx=u.previous_weights.map((_,i)=>[i,parameter(i)]);
 return `<div class="ops61">${switcher(['Forward','Backprop','Momentum','Update'].map((x,i)=>['step'+i,`${i+1} · ${x}`]),'step'+atStep)}
 ${select('param61','Parameter',idx,k)}</div>`+split(
 `<small>Training row ${obs.index} · ${atStep===3?'After update':'Before update'}</small><h3>${['Where does the score start?','Send the error back.','Keep part of the last step.','Read the same row again.'][atStep]}</h3>
 <div class="prob61">${probability(obs.probabilities,d.classes)}</div>
 ${row('warn61','Label',shortLabel(d.classes[one]))}
 ${row('good61','Row loss',num(-Math.log(obs.probabilities[one])))}
 <p>${['Normalize using the training set. Apply ReLU, then softmax across four output scores.',
 `For the labelled class the logit derivative is ${num(u.before.probabilities[one])} − 1 = ${num(gradient)}. Its error flows through W₂ and the active ReLU units.`,
 'The stored gradient is averaged over 64 examples. This single row cannot reproduce it alone.',
 `The update moves all 112 parameters together. This row’s labelled probability changed from ${pct(u.before.probabilities[one],3)} to ${pct(u.after.probabilities[one],3)}.`][atStep]}</p>`,
 `<small>Epoch ${u.epoch} · batch ${u.batch} · ${u.examples} training rows</small><h3>${parameter(k)}</h3>
 ${row('','Before',fmt(u.previous_weights[k],7))}
 <div class="${atStep<1?'mute61':''}">${row('','Batch gradient',fmt(u.gradient[k],7))}</div>
 <div class="${atStep<2?'mute61':''}">${row('','Previous velocity',fmt(u.previous_velocity[k],7))}
 ${row('warn61','0.9 × previous + gradient',fmt(v,7))}</div>
 <div class="${atStep<3?'mute61':''}">${row('good61','Before − 0.02 × velocity',fmt(u.weights[k],7))}</div>
 ${cmd('advance',atStep===3?'Replay change':'Next step →',null,'class="primary61"')}`)
 +hint('One archived mini-batch, no test updates. The labels on W and b count from 1. Velocities and gradients use the complete precision of the saved record.','N.N. Full Lec pp. 1122, 1159–1162, 1334–1482, 1574–1576 · NN/main.py 91–123 · history.json / update')
}

function heldout(d,state){
 const {trace:t,reference:ref,j,kOut:k,locked,axis:f}=state;
 if(!t)return `<p>Opening the recorded observation…</p>`;
 const p1=t.normalized[f]*t.W1[f][j],z=t.hidden_activation[j],w=t.W2[j][k],scores=probability(t.probabilities,d.classes);
 const selectErrors=d.errors.map(idx=>[idx,`#${idx}${d.neighbours.touches_change.rows_with_error.includes(idx)?' · change':''}`]);
 const hit=t.actual===t.predicted,original=t.record_index!=null;
 return `<div class="ops61">${select('error61','21 errors',[[null,'Go to a miss'],...selectErrors],d.errors.includes(ref.record_index)?ref.record_index:null)}
 <form id="trial61"><label>Test row <input name="index" id="index61" type="number" min="4364" max="5455" value="${ref.record_index}" required></label><button>Read</button></form>
 ${cmd('turn','5064',ref.record_index===5064&&original)}${cmd('neighbour','5065',ref.record_index===5065&&original)}
 ${cmd('alter','Front −1 cm',!original&&t.raw[0]===+(ref.raw[0]-.01).toFixed(5))}${cmd('resetRow','Reset row')}
 </div>`+split(
 `<small>${original?'UCI · held out · #'+t.record_index:'Modified distances · no measured label'}</small>
 <div class="tracesvg61">${lens57(t,{hid:j,out:k},true)}</div><form id="ranges61" class="keys61">
 ${t.raw.map((v,i)=>`<label>${safe(t.axis_order[i])} <input name="r${i}" aria-label="${safe(t.axis_order[i])} in metres" type="number" min=".001" max="5" step=".001" value="${v}" required></label>`).join('')}
 <button ${locked?'disabled':''}>Try metres</button></form>
 <div class="keys61">${select('in61','Input',t.axis_order.map((x,i)=>[i,x]),f)}
 ${select('unit61','Unit',Array.from({length:12},(_,i)=>[i,'h'+(i+1)]),j)}
 ${select('out61','Output',d.classes.map((x,i)=>[i,shortLabel(x)]),k)}</div>
 <p class="edgekey61">Mint links have positive weights. Amber links have negative weights. Width follows magnitude up to the display limit.</p>`,
 `<small>${original?flag(hit,'Correct','Wrong')+` · Label ${shortLabel(t.actual)}`:'Unlabelled · original '+shortLabel(ref.predicted)+' '+pct(Math.max(...ref.probabilities),2)}</small>
 <h3>${shortLabel(t.predicted)}</h3>
 <div class="prob61">${scores}</div>
 ${row('','Normalized '+t.axis_order[f],fmt(t.normalized[f],4))}
 ${row('','× weight '+fmt(t.W1[f][j],4),fmt(p1,4))}
 ${row('','All four terms + bias '+fmt(t.b1[j],4),fmt(t.hidden_preactivation[j],4))}
 ${row('good61','ReLU · h'+(j+1),fmt(z,4))}
 ${row('','× output weight '+fmt(w,4),fmt(w*z,4))}
 ${row('','12 terms + bias '+fmt(t.b2[k],4),fmt(t.logits[k],4))}
 ${original?`<details><summary>Inspect loss and gradients</summary>
 ${row('','Cross-entropy',num(t.cross_entropy))}
 ${row('','∂L / ∂ logit '+(k+1),num(t.output_gradient[k]))}
 ${row('','∂L / ∂W₂ ['+(j+1)+', '+(k+1)+']',num(t.dW2[j][k]))}
 ${row('','∂L / ∂b₁ ['+(j+1)+']',num(t.db1[j]))}
 ${row('','∂L / ∂W₁ ['+(f+1)+', '+(j+1)+']',num(t.dW1[f][j]))}
 <p>Read only. No update uses a held-out example.</p></details>`:'<p>Compare predictions only. We cannot score a new input without a label.</p>'}`)
 +hint('1,071 / 1,092 test labels matched. There were 15 errors among 141 rows touching a label change and 6 among the other 951. This is a post-test observation. No test inputs change the classifier.','N.N. Full Lec pp. 1095–1099, 1122, 1159–1162, 1334–1482, 1605–1606 · NN/main.py 249–365 · UCI four-sensor file')
}
const probeKinds={
 scope:'Negation scope',ambiguous:'Ambiguity',conflicting:'Conflict',conditional:'Condition',unsupported:'Out of scope',field:'Question',withhold:'Missing evidence'
};
function actionList(actions){
 if(!actions?.length)return '<p>No action returned.</p>';
 return actions.map(a=>{
  const [polarity,action,target,ifPart]=a.split('|');
  return `<div dir="auto" class="act61"><bdi class="${polarity==='avoid'?'warn61':'good61'}">${safe(polarity)}</bdi> <bdi>${safe(action)}</bdi> <bdi>${safe(target||'—')}</bdi> ${ifPart?' <bdi>· '+safe(ifPart)+'</bdi>':''}</div>`
 }).join('')
}
function language(n,state){
 const {id,role,retrieval}=state,r=n.rows[id],request=!!r.units,scope=r.group==='scope';
 const chosen=request?role:retrieval,calc=r.methods[chosen];
 const score=n.report[r.group],keys=request?Object.entries(fname):[['counts','Counts'],['tfidf','TF-IDF']];
 const results=keys.map(([k,title])=>[k,title+((scope||!request)?'  '+(score.exact||score.fields)[k]+'/'+score.count:'')]);
 const accepted=scope?calc.exact:request?r.correct:calc.correct;
 const nav=`<div class="ops61">
 ${select('probe61','Probe',n.rows.map((a,i)=>[i,`${two(i+1)} / ${probeKinds[a.group]} · ${/[ء-ي]/u.test(a.text)?'EG':'EN'}`]),id)}
 ${cmd('prevProbe','‹',null,'aria-label="Previous probe"')}${cmd('nextProbe','›',null,'aria-label="Next probe"')}
 ${scope?cmd('flip','Swap the negation'):''}${cmd('egypt','مصري')}${cmd('askHold','Clarify')}${cmd('over','Wrong field')}
 </div>`;
 const showKeys=`<div class="keys61">${switcher(results,chosen)}</div>`;
 let left,right;
 if(request){
  const ord=scope?r.target:[];
  const tokens=r.units.map((w,i)=>`<span data-tag="${safe(calc.tags[i])}"><bdi>${safe(w)}</bdi><small>${safe(calc.tags[i])}</small></span>`).join('');
  left=`${showKeys}<div class="words61" dir="${/[ء-ي]/u.test(r.text)?'rtl':'ltr'}">${tokens}</div>
  <p>${scope?'Compare the assigned roles for each occurrence of the verb. The score above requires all actions, polarities, targets and conditions in order.':'The tokens above show model output only. The selected pipeline checks whether the request is specific enough to read back.'}</p>`;
  right=`<small>${scope?'Ordered actions · '+safe(fname[chosen]):'Roles before review · '+safe(fname[chosen])}</small>
  ${actionList(calc.actions)}
  <h3>${scope?flag(accepted,'Exact match','Scope changed'):flag(accepted,'Clarification','Review missed')}</h3>
  ${scope?'<small>Expected reading</small>'+actionList(ord)+`<p>Selected pipeline · <b>${safe(r.status)}</b>. ${r.status==='clarify'?'The phrase “لو سمحت” also trips the condition check. Correct tags can still lead to an unnecessary question.':'Swap the two clauses and check which target stays forbidden.'}</p>`:
   `<p>Expected clarification. The chosen bigram pipeline returned <b>${safe(r.status)}</b>. The decision below is fixed while you compare role predictions.</p>
   ${r.checks.map(t=>`<p>${safe(t)}</p>`).join('')}`}
  <small>Review only · motor_output = false</small>`;
 }else{
  left=`${showKeys}<p>Ranked fields · cosine similarity</p><div class="rank61">${calc.ranking.map(v=>`<div><b>${safe(v.field)}</b><i><b style="width:${Math.max(0,v.score*100)}%"></b></i>${fmt(v.score,3)}<span dir="auto">${v.words.map(safe).join(' · ')||'No shared terms'}</span></div>`).join('')}</div>`;
  right=`<small>Frozen retrieval · recorded fixture</small>
  <h3>${flag(accepted,r.target?'Correct field':'Withheld',calc.key?'Wrong field':'Missed field')}</h3>
  ${row('','Expected',safe(r.target||'Withhold'))}${row(accepted?'good61':'warn61','Returned',safe(calc.key||'Withhold'))}
  ${calc.answer?`<p><b>${accepted?'Recorded answer':'Incorrect response for this request'}</b><br>${safe(calc.answer)}</p>`:`<p>${safe(calc.reason)}</p>`}
  <p>${!accepted&&calc.key?`The retrieved value covers only ${safe(fieldName(calc.key))}. A count of visible defects is unavailable. Check the proposed field before releasing a live result.`:!accepted?'The supplied terms failed to retrieve the expected record. Try another wording and compare.':'The result refers to the recorded 64-tile example. A new image receives its own record.'}</p>`;
 }
 return nav+split(`<small>Authored challenge · ${two(id+1)} / ${n.rows.length}</small><h3 class="speech61" dir="auto">${safe(r.text)}</h3>${left}`,right)
 +hint('36 authored probes with labels fixed before scoring. No model was fitted or selected on these prompts. The examples are separate from HuRIC and the course test results.',
 request?'NLP Full Lec pp. 34, 101–104, 126–131, 290–291, 305–311 · NLP/main.py 2050–2158, 2364–2506':'NLP Full Lec pp. 96–104, 252–255, 265–272 · Lab 3 cells 18 and 25 · NLP/main.py 2516–2695')
}

export function mount({body,open,local,which,view}){
 const nn=which==='learn',controller=new AbortController(),signal=controller.signal;
 const initial=()=>({run:1,at:97,accuracy:false,atStep:0,k:0,j:1,kOut:2,axis:0,role:'context',retrieval:'counts',id:0,play:false,locked:false});
 const st=initial();
 if(view!==null&&/^\d+$/.test(view)&&+view>=1&&+view<=36)st.id=+view-1;
 let mode=nn?(view==='test'?'test':view==='update'?'update':'learn'):'diagnostic',d,history,session,timer,slide=0;
 by('caseTitle61').textContent=nn?'Where did the model learn?':'Which meaning survived?';
 function stop(){clearInterval(timer);st.play=false}
 const asset='./app/Studio/dive/inside/scene/art/diagnostics.json';
 const pins={
 "review/seminar.json": "cdd018bd2798f2ab0a617b9e155bc1c72e16735d34cbd2020f3533988f95ad0f",
 "review/history.json": "1bfa70736208045f89f9d7cccb229ad6921f8443641b7fd7f2fac911107c812e",
 "app/Studio/dive/inside/scene/art/diagnostics.json": "2c1a76571c3bbfcb043c06a0efc9f55afdca7f79b7ae2baaf5b3dc377ed59292"
};
 async function resource(path){
   const key=path.slice(2);
   return JSON.parse(new TextDecoder().decode(await verified61(key,pins[key],signal)))
 }
 function display(anchor){
  if(signal.aborted||!d)return;
  const held=document.activeElement,focus=anchor||held?.id;
  const subj=held?.dataset?.op;
  let title=nn?switcher([['learn','Epochs'],['update','One update'],['test','Held-out rows']],mode):cmd('archive','Show study');
  body.innerHTML=`<div class="review61">
   <div class="ops61 topline61">${title}
   <div>${cmd('restart','Reset')} ${cmd('export','Save trace')} ${cmd('open',nn?'Try language →':'Try a new input →',null,'class="primary61"')}</div></div>
   <div role="alert" id="readError61" hidden></div>
   ${mode==='learn'?learning(d,st,history):mode==='update'?trainingStep(d,st,history):mode==='test'?heldout(d,st):language(d,st)}
   <div id="rules61" hidden></div></div>`;
  const seek=by('trace61');
  if(seek)seek.onclick=ev=>{
   const m=seek.getScreenCTM();
   if(!m)return;
   const x=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(m.inverse()).x;
   toEpoch(Math.round((x-47)/523*(d.runs[st.run].values.length-1)))
  };
  if(focus&&body.contains(by(focus)))by(focus).focus({preventScroll:true});
  else if(subj)body.querySelector('button[data-op="'+subj+'"]')?.focus({preventScroll:true})
 }
 function explain(){
  const extra=by('rules61');
  if(!extra.hidden){extra.hidden=true;by('deck61').scrollTop=0;return}
  extra.hidden=false;
  const {scope,field,withhold}=d.report;
  extra.innerHTML=`<h3>What counted as correct?</h3><p>${safe(d.scoring)}</p>
  <div class="reviewed61"><div>${row('good61','Ordered readings · bigram',scope.exact.context+'/12')}
  ${row('','Unigram',scope.exact.word+'/12')+row('','Attention encoder',scope.exact.attention+'/12')}
  ${row('warn61','Correct reading but asked again',d.rows.filter(r=>r.group==='scope'&&r.correct&&r.status==='clarify').length+'/12')}
  ${row('','Clarification expected',d.rows.slice(12,24).filter(r=>r.correct).length+'/12')}</div>
  <div>${row('','Supported · counts',field.fields.counts+'/6')+row('','Supported · TF-IDF',field.fields.tfidf+'/6')+row('warn61','Withheld · counts',withhold.fields.counts+'/6')+row('warn61','Withheld · TF-IDF',withhold.fields.tfidf+'/6')}</div></div>
  <p>${safe(d.origin)} These scores describe these prompts only. The public English HuRIC records are a separate study.</p>
  <p>Probe file SHA-256 · <code>${safe(d.lock)}</code></p>${cmd('archive','Back to the sentence')}`;
  extra.scrollIntoView({block:'start'})
 }
 function toEpoch(idx,pause=true){
  if(pause)stop();
  const end=d.runs[st.run].values.length-1;
  st.at=Math.max(0,Math.min(idx,end));
  if(st.at===end)stop();
  display()
 }
 async function readSensor(payload){
  const stamp=++slide;
  st.locked=true;
  try{
   const tr=await browserRun('sensor',payload,session);
   if(signal.aborted||stamp!==slide)return;
   if(tr.motor_output!==false||!tr.probabilities?.length)throw Error('Invalid trace');
   st.trace=tr;
   if(payload.index!=null)st.reference=tr;
   st.locked=false;display()
  }catch(error){
   if(signal.aborted||stamp!==slide)return;
   st.locked=false;display();const alert=by('readError61');
   alert.textContent='No new prediction. Check the server, the test row and each distance (0.001–5 m). The last completed trace stays visible.';alert.hidden=false;
  }
 }
 function save(){
  let obj;
  if(mode==='learn')obj={weights_file:d.weights_sha,history_file:d.history_sha,columns:d.values,run:d.runs[st.run],at:st.at+1,state:history.runs[st.run].states[st.at]};
  if(mode==='update')obj={parameter:parameter(st.k),index:st.k,update:history.update,momentum:history.momentum};
  if(mode==='test')obj={original:st.reference,visible:st.trace,unit:st.j+1,axis:st.axis+1,output:st.kOut+1};
  if(mode==='diagnostic')obj={probe_file:d.lock,origin:d.origin,id:st.id+1,scoring:d.scoring,method:d.rows[st.id].units?st.role:st.retrieval,record:d.rows[st.id]};
  downloadTrace({mode,...obj,motor_output:false},'evidence-'+mode)
 }
 function toggle(op){
  if(op==='play'){
   if(st.play){stop();display();return}
   if(st.at===d.runs[st.run].values.length-1)st.at=0;
   st.play=true;display();timer=setInterval(()=>{if(!document.hidden)toEpoch(st.at+1,false)},280);return
  }
  if(op==='export'){save();return}
  if(op==='archive'){explain();return}
  if(op==='open'){open(nn?'diagnostic':'inspect');return}
  stop();
  if(op==='restart'){
   ++slide;Object.assign(st,initial());mode=nn?'learn':'diagnostic'
  }
  if(op==='back'||op==='next'){toEpoch(st.at+(op==='back'?-1:1));return}
  if(['learn','update','test'].includes(op)){
   mode=op;
   if(op==='test'&&!st.trace)readSensor({index:5064})
  }
  if(op==='accuracy'||op==='loss')st.accuracy=op==='accuracy';
  if(op.startsWith('step'))st.atStep=Number(op.at(-1));
  if(op==='advance')st.atStep=(st.atStep+1)%4;
  if(op==='turn'||op==='neighbour'||op==='resetRow'){
   readSensor({index:op==='turn'?5064:op==='neighbour'?5065:st.reference.record_index});return
  }
  if(op==='alter'){
   const raw=[...st.reference.raw];raw[0]=+(raw[0]-.01).toFixed(5);readSensor({raw});return
  }
  if(op==='flip')st.id^=1;
  if(op==='nextProbe'||op==='prevProbe')st.id=(st.id+(op==='nextProbe'?1:35))%36;
  if(op==='egypt')st.id=6;
  if(op==='askHold')st.id=14;
  if(op==='over')st.id=31;
  if(op in fname)st.role=op;
  if(op==='counts'||op==='tfidf')st.retrieval=op;
  display()
 }
 const listen=(name,fn)=>body.addEventListener(name,fn,{signal});
 listen('click',evt=>{const b=evt.target.closest('button[data-op]');if(b)toggle(b.dataset.op)});
 listen('submit',evt=>{
  evt.preventDefault();
  const fd=new FormData(evt.target);
  readSensor(evt.target.id==='trial61'?{index:Number(fd.get('index'))}:{raw:[0,1,2,3].map(i=>Number(fd.get('r'+i)))})
 });
 listen('input',evt=>{
  if(evt.target.id!=='scrub61')return;
  stop();
  st.at=Number(evt.target.value)-1;
  // Keep the range element mounted through pointer capture.
  const tmp=document.createElement('div');tmp.innerHTML=learning(d,st,history);
  for(const selector of ['.key61','.notes61','.keys61 > b','[data-op=play]'])body.querySelector(selector).innerHTML=tmp.querySelector(selector).innerHTML;
  by('trace61').innerHTML=tmp.querySelector('#trace61').innerHTML;
 });
 listen('change',evt=>{
  const id=evt.target.id,val=+evt.target.value;
  if(id==='error61'&&val>=4364){readSensor({index:val});return}
  if(id==='config61'){stop();st.run=val;st.at=d.runs[val].best-1;display();return}
  const key={probe61:'id',param61:'k',unit61:'j',in61:'axis',out61:'kOut'}[id];
  if(key){st[key]=val;display()}
 });
 Promise.all([resource(asset),nn?resource('./review/history.json'):null,nn&&!local?resource('./review/seminar.json'):null]).then(([a,h,ss])=>{
  if(signal.aborted)return;
  d=nn?a.nn:a.nlp;history=h;session=ss;
  if(nn)st.at=d.runs[st.run].best-1;
  display();
  if(mode==='test')readSensor({index:5064})
 }).catch(()=>{
  if(signal.aborted)return;
  body.innerHTML='<p>The saved records could not load. Check your connection and reopen the lab. Esc returns to the talk.</p>'
 });
 return ()=>{++slide;stop();controller.abort()}
}
