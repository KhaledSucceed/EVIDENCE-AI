/* The rehearsal and full routes share the same measured language cases. */
export const panels=[['request','Request'],['attention','Attention'],['learn','Training'],['evidence','Errors'],['review','Review']];
const tasks={mission:['Follow the wall','Follow the wall and turn left','Enhance the image','What is navigation accuracy?'],
  steering:['لف يمين','لف شمال','لف يمين ووقف','Turn right','Follow the wall','Go straight']};
export const initialText=task=>tasks[task][0];
const names={mission:'Inspection',steering:'Ground turns'};
const number=(v,d=4)=>Number(v).toFixed(d).replace(/^-0\.0000$/,'0.0000');
const pct=v=>number(v*100,2)+'%';
const option=(a,i)=>`<option value="${i}">${a}</option>`;
function dataFile(task){return task==='mission'?'commands.csv':'steering/turns.csv'}
export function fillExamples(select,t,type){
  select.replaceChildren(new Option('Find a saved request',''));
  for(const split of ['test','validation','train']){
    const g=document.createElement('optgroup');g.label=split+' · '+t.rows.filter(r=>r.split===split).length;
    for(const r of t.rows)if(r.split===split)g.append(new Option(r.id+' · '+r.text,r.id));
    select.append(g)
  }
}
const glyph=`<svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.4"><path d="M1 14Q14 -4 27 14Q14 32 1 14ZM7 4Q14 -1 21 4M7 24Q14 29 21 24"/><circle cx="14" cy="14" r="5"/></g><circle fill="currentColor" cx="14" cy="14" r="2"/></svg>`;
export function markup(){
 return `<div id="gShell">
 <header id="gHeader"><div class="gBrand">${glyph}<span id="gTitle">Transformer <i>study</i></span></div>
 <span id="gByline" dir="auto"></span><span class="gOn"><i></i>AIE241 <b>· replay</b></span>
 <button id="gClose" type="button" title="Return to the same story stop · Esc">Back <span aria-hidden="true">×</span></button></header>
 <nav id="gNav" aria-label="Trace a request">${panels.map(([k,v],i)=>`<button data-stage="${k}" type="button"><i>0${i+1}</i> ${v}</button>`).join('')}</nav>
 <section id="gPanel" aria-label="Model and measurements">
  <div id="gBody" tabindex="0">
   <div class="gKicker"><span id="gStamp"></span><span id="gSource"></span></div>
   <h2 id="gHeading"></h2>
   <form id="gForm">
    <div class="gFields"><label>Model<select id="gMode"><option value="mission">Inspection</option><option value="steering">Ground turns</option></select></label>
    <label>Example<select id="gCases"></select></label></div>
    <div class="gInput"><input id="gText" type="text" list="gSaved" aria-label="Find an exact saved request" dir="auto" maxlength="180" autocapitalize="off" autocomplete="off" spellcheck="false"><button type="submit" id="gAnalyse" class="gPrimary">Replay</button></div><datalist id="gSaved"></datalist>
    <div id="gSamples" aria-label="Quick requests"></div>
    <p class="gNote">Saved Python runs. <a href="https://github.com/KhaledSucceed/EVIDENCE-AI/blob/main/app/NLP/Transformer.md#run-it" target="_blank" rel="noopener">Try new words in Python ↗</a></p>
    <details id="gReadings"><summary>Distances &amp; inspection frame</summary>
    <div class="gFields"><label>Distance source<select id="gMeasure"></select></label><label id="gFrameField">Image<select id="gImage"></select></label></div>
    <div class="gMeters">${['Front','Left','Right','Back'].map((s,i)=>`<label>${s} · m<input aria-label="${s} metres" data-sensor="${i}" type="number" readonly step="any" min=".000001" max="5" inputmode="decimal"></label>`).join('')}</div>
    <p class="gNote">These UCI distances and the underwater scores come from separate studies. They were never measured together.</p></details>
   </form>
   <div id="gInspect"></div>
  </div>
  <div id="gCta"><div id="gStatus" role="status" aria-live="polite"></div><button id="gConfirm" class="gPrimary" hidden>Confirm simulation</button><button id="gContinue" class="gPrimary" data-prior>Attention →</button></div>
 </section>
 <section id="gLens" aria-label="Review scene">
    <div id="gGlass" aria-label="Drag to orbit the illustration" tabindex="0">
     <div id="gStill" hidden>Reading view · calculated values remain available</div>
     <div id="gVisual"></div>
     <div id="gDirection" aria-live="polite"></div>
     <details id="gCamera"><summary title="Adjust view">Optics</summary>
      <button id="gRear" type="button">Rear view</button>
      <label>Zoom<input type="range" id="gZoom" min=".68" max="1.46" step=".02" value="1"></label>
      <label>Light<input type="range" id="gLight" min=".35" max="2" step=".05" value="1"></label>
      <button id="gHome" type="button">Reset view</button>
     </details>
    </div>
    <div id="gTransport" hidden><button id="gPause" type="button">Pause</button><input type="range" id="gProgress" aria-label="Animation position" min="0" max="1000" value="0"></div>
    <div class="gLegend"><span id="gHint"></span><code>motor_output=false</code></div>
 </section>
 <footer id="gFoot"><button id="gPrev" aria-label="Previous step">←</button><button id="gNext" data-prior aria-label="Next step">→</button>
 <button id="gReference" type="button" title="Open the verified Python lines" aria-haspopup="dialog"></button><button id="gKeep" title="Use the current input for comparison">Pin input</button><button id="gReset" title="Reload the pinned request and distances">Reset</button>
 <button id="gSave" title="Save a local JSON trace without the session or approval token">Export <b>↓</b></button></footer>
 </div>`
}
function row(key,value,tone=''){
 return `<div class="gValue ${tone}"><span>${key}</span><b>${value}</b></div>`
}
function widths(v){return Math.max(.15,Math.min(100,v*100))+'%'}
function distribution(labels,probabilities,label,escape){
 return labels.map((l,k)=>`<div class="gBar ${l===label?'gBest':''}"><span>${escape(l)}</span><div><i style="width:${widths(probabilities[k])}"></i></div><b>${pct(probabilities[k])}</b></div>`).join('')
}
function reveal(s,esc){return `<bdi>${esc(s)}</bdi>`}
function values(i,esc){
 const t=i.raw.encoder,s=i.state,head=t.attention[s.head][s.query],op=t.words.map((a,j)=>option((j+1)+' · '+esc(a),j)).join('');
 const key=s.word,d=s.dimension;
 const v=t.value[s.head][key][d],a=head[key],q=t.query[s.head][s.query],k=t.key[s.head][key];
 const words=t.words.map((w,j)=>`<button type="button" id="gWord${j}" data-attend="${j}" aria-pressed="${j===key}"><bdi>${esc(w)}</bdi> <b>${pct(head[j])}</b></button>`).join('');
 const options=Array.from({length:q.length},(_,c)=>option(c+1,c)).join('');
 return `<div class="gFields"><label>Head<select id="gHead">${t.attention.map((_,h)=>option(h+1,h)).join('')}</select></label>
 <label>Query word<select id="gQuery">${op}</select></label></div>
 <div class="gWordList">${words}</div>
 <div class="gFields"><label>Key / value word<select id="gKey">${op}</select></label><label>Coordinate<select id="gDim">${options}</select></label></div>
 ${row('Q · K &nbsp; / &nbsp; '+q.length+' coordinates',number(t.dot[s.head][s.query][key],6))}
 ${row('SoftMax weight',number(a,6),'gEm')}
 ${row('Weight × value',number(a)+' × '+number(v)+' = '+number(a*v,5))}
 ${row('Sum over all words',number(t.weighted[s.head][s.query][d],6),'gEm')}
 <details><summary>What entered this head?</summary>
 ${row('Word index',t.indices[s.query]||'Unknown · 0')}
 ${row('Word + position',number(t.embeddings[s.query][d])+' + '+number(t.positions[s.query][d]))}
 ${row('Combined input',number(t.combined[s.query][d]))}
 ${row('Query coordinate',number(q[d],6))}
 ${row('Key coordinate',number(k[d],6))}
 ${row('Sum of the weights',number(head.reduce((a,b)=>a+b,0),6))}
 <p class="gNote">The input coordinate is shown before projection. Query and key have their own learned projections. SoftMax is applied to all dot products in this row.</p></details>
 <details><summary>From the heads to the class</summary>
 <p>Concatenate ${t.attention.length} heads of width ${q.length}. Project, then apply the shared feed-forward layers. We selected the contextual output for the first word.</p>
 ${row('Joined width',t.joined[0].length)}
 ${row('Projection · first word',number(t.projected[0][d]))}
 ${row('First layer → ReLU',number(t.preactivation[0][d])+' → '+number(t.relu[0][d]))}
 ${row('Output coordinate',number(t.encoded[0][d]))}
 ${row('Class weight',number(t.output_weights[t.labels.indexOf(t.label)][d]))}
 ${row('Class bias',number(t.output_bias[t.labels.indexOf(t.label)]))}
 ${row('Score before SoftMax',number(t.logits[t.labels.indexOf(t.label)]))}
 ${distribution(t.labels,t.probabilities,t.label,esc)}</details>
 <p class="gNote">A heavy strand is a larger weight in this row. It cannot explain the whole class decision by itself.</p>`
}
function curve(history,chosen){
 const upper=Math.max(...history.flatMap(a=>[a.validation_loss,a.train_loss]));
 const Y=v=>185-151*v/upper,X=epoch=>34+(epoch-1)*458/299;
 return `<svg viewBox="0 0 515 218" role="img" aria-label="All 300 training and validation measurements"><path d="M34 28V185H493" stroke="#97b9b980" fill="none"/>
 ${['train_loss','validation_loss'].map((name,i)=>`<path d="${history.map(a=>'M'+number(X(a.epoch),2)+' '+number(Y(a[name]),2)+'h1.42').join('')}" stroke="${i?'#ffbb77':'#8befe1'}" stroke-width="2.7" fill="none"/>`).join('')}
 <g font-family="Field,sans-serif" font-size="13" fill="#d4e8eb"><text x="4" y="35">${upper.toFixed(1)}</text><text x="14" y="187">0</text><text x="34" y="206">1</text><text x="465" y="206">300</text>
 <text x="360" y="207">Epoch</text>${chosen?`<path d="M${X(chosen)} 23V185" stroke="#ffc57b" stroke-dasharray="4 3"/><text x="${Math.min(X(chosen),451)}" y="16" fill="#ffcf8b">${chosen}</text>`:''}</g>
 <line id="gNeedle" y1="25" y2="185" stroke="white" stroke-width="1.6"/></svg>`
}
export function trainingData($,{catalog,state:s}){
 if(!catalog||s.stage!=='learn')return;
 const m=catalog.tasks[s.task],r=m.runs[s.run],a=r.history[s.epoch-1];
 $('Rate').value=String(s.run);$('Epoch').value=String(s.epoch);
 $('At').textContent='Epoch '+s.epoch;
 $('Update').innerHTML=row('Train · loss',number(a.train_loss,5)+' · '+a.train_correct+'/'+m.splits[0])+
    row('Validation · loss',number(a.validation_loss,5)+' · '+a.validation_correct+'/'+m.splits[1])+
    row('Weight before',number(a.before,7))+row('Training gradient',number(a.gradient,7))+
    row('After SGD',number(a.after,7),'gEm');
 if($('Plot').dataset.run!==String(s.run)){
   $('Plot').innerHTML=curve(r.history,m.selected===s.run?m.epoch:null);
   $('Plot').dataset.run=String(s.run)
 }
 const x=34+(s.epoch-1)*458/299;
 $('Needle').setAttribute('x1',x);$('Needle').setAttribute('x2',x);
 $('Selected').textContent='Selected · '+m.epoch
}
export function writeStory($,model,esc){
 const {catalog,state:s,raw:r,base,entry}=model;
 const out=$('Inspect'),glass=$('Visual'),kind=s.task,a=catalog?.tasks[kind],mission=kind==='mission';
 const reference=(pages,lines)=>{$('Reference').dataset.lines=lines;$('Reference').textContent='NLP Full Lec..pdf · '+pages+'  /  L'+lines};
 $('Direction').textContent='';$('Heading').textContent=mission?'What did I ask?':'Which way?';
 $('Source').textContent=r?.example?.id!=null?r.example.split+' · '+r.example.id:r?.example?.split==='probe'?'Unscored probe':r?'Recorded input':'';
 $('Hint').textContent='Concept rover · drag to orbit';
 if($('Samples').dataset.name!==kind){
   $('Samples').dataset.name=kind;
   $('Samples').innerHTML=tasks[kind].slice(1).map((x,j)=>`<button type="button" data-sample="${esc(x)}">${mission?['Compound','Enhance','Report'][j]:esc(x)}</button>`).join('')+
     `<button type="button" data-sample="${esc(initialText(kind))}">${mission?'Follow':esc(initialText(kind))}</button>`
 }
 reference('48–49, 62, 68',mission?'67–80, 1506–1527':'1051–1066, 1414–1438');
 glass.replaceChildren();out.replaceChildren();
 if(!r)return;
 const t=r.encoder,m=t.labels.indexOf(t.label),unknown=t.unknown.length;
 const badge=`<div class="gFlag">${reveal(t.text,esc)}<small>${esc(r.example.origin)}${r.example.match==='same token sequence'?' · matching tokens':''}</small></div>`;
 const measured=r.navigation;
 if(s.stage==='request'){
   const token=t.words.map((w,i)=>`<span class="gToken ${t.indices[i]?'':'gAlert'}">${reveal(w,esc)}<small>${t.indices[i]||'?'}</small></span>`).join('');
   out.innerHTML=`<div class="gTokens">${token}</div>
      ${row('Transformer',esc(t.label)+' · '+pct(t.probabilities[m]),'gEm')}
      ${row('Word count · BoW',esc(r.baseline.label))}
      ${row(mission?'Full request':'Language check',mission?esc(r.rule_label):r.language.eligible?'eligible':'withheld')}
      <p class="gNote">${esc(r.language.reason)} ${unknown?'Outside vocabulary · '+t.unknown.map(esc).join(', '):''}</p>
      <details><summary>Inspect all five scores</summary>${distribution(t.labels,t.probabilities,t.label,esc)}
      <p class="gNote">${dataFile(kind)} · ${a.splits.join(' / ')} for training, validation and test. ${a.vocabulary_size} training words. A typed input can match an existing example.</p></details>
      <p class="gNote">${mission?'This model reads English inspection requests. Use Ground turns for a separate direction task.':'Use one supported English or Egyptian Arabic instruction. The full statement must match the model before distance review.'}</p>`.replace('all five scores','all '+t.labels.length+' scores');
   $('Direction').innerHTML=`<span>${r.proposed?'Suggestion':'Withheld'}</span><strong>${esc(r.proposed||'No request')}</strong>`;
   glass.innerHTML=`<div class="gOverline">${r.request?esc(r.request.intent)+' &nbsp; / &nbsp; '+esc(r.request.target):r.direction?'Selected range · '+esc(r.condition.axis):'Software only'}</div>`;
   if(base?.task===kind&&JSON.stringify(base.input)!==JSON.stringify(entry)){
     out.insertAdjacentHTML('beforeend',`<h3>Compared with pinned input</h3>${row('Pinned',reveal(base.input.text,esc))}
     ${row('Class',esc(base.encoder.label)+' → '+esc(t.label))}
     ${row('Proposed route',esc(base.direction||'none')+' → '+esc(r.direction||'none'))}
     ${row('Score for '+esc(t.label),pct(base.encoder.probabilities[m])+' → '+pct(t.probabilities[m]))}`)
   }
 }else if(s.stage==='attention'){
   $('Heading').textContent='Self-attention.';
   out.innerHTML=values(model,esc);
   for(const [x,v] of [['Head',s.head],['Query',s.query],['Key',s.word],['Dim',s.dimension]])$(x).value=String(v);
   const row=t.attention[s.head][s.query];
   glass.innerHTML=`<div class="gFiber"><span>Head ${s.head+1} &nbsp; / &nbsp; ${reveal(t.words[s.query],esc)} → ${reveal(t.words[s.word],esc)}</span>
       <b>${pct(row[s.word])}</b></div><div id="gNames">${t.words.map((w,j)=>`<button tabindex="-1" data-attend="${j}" class="gPointer" aria-label="Select key ${esc(w)}" data-selected="${j===s.word}"><bdi>${esc(w)}</bdi></button>`).join('')}</div><div class="gQuery">Query &nbsp; ${reveal(t.words[s.query],esc)}</div>`;
   $('Hint').textContent='Key order · gold marks your selection';
   reference('148–153, 157–160','1195–1208, 1294–1334')
 }else if(s.stage==='learn'){
   $('Heading').textContent='How it learned.';
   out.innerHTML=`<p class="gNote">${a.parameters.toLocaleString('en')} parameter entries · ${a.design.heads} heads · ${a.design.width} coordinates · hidden width ${a.design.hidden}. One compact encoder trained from scratch.</p>
   <div class="gPlay"><label>Learning rate<select id="gRate">${a.runs.map((v,k)=>option(v.rate,k)).join('')}</select></label><button id="gSelected">Selected</button></div>
   <label id="gScrub"><span id="gAt"></span><input id="gEpoch" type="range" aria-label="Training epoch" min="1" max="300" step="1"></label>
   <div class="gPlay"><button data-adjust="-1">−1</button><button id="gTrainPlay">Play</button><button data-adjust="1">+1</button></div>
   <div id="gUpdate"></div><p class="gNote">One output weight, out.weight[0,0]. Subtract the learning rate times its recorded training gradient. Losses were measured after the update.</p>
   <p class="gNote">The smallest validation loss chose rate ${a.runs[a.selected].rate} and epoch ${a.epoch} across three designs. The two runs here belong to the chosen design. Scrubbing reads saved measurements. Predictions use the frozen checkpoint.</p>`;
   glass.innerHTML=`<div class="gChart"><div class="gKey">Cross-entropy <span>Train</span><b>Validation</b></div><div id="gPlot"></div></div>`;
   $('Hint').textContent='300 measured updates · training only';
   trainingData($,model);reference('161, 212–213','1217–1283')
 }else if(s.stage==='evidence'){
   const score=a.scores.test,modelScore=score.Transformer;
   $('Heading').textContent='Where it failed.';
   const bad=a.rows.filter(x=>x.split==='test'&&x.saved.Transformer!==x.expected);
   const held=a.rows.find(v=>v.split==='test'&&v.id===r.example.id);
   const failure=held||bad.find(v=>v.id===(mission?'119':'T275'))||bad[0];
   const matched=failure.saved.Transformer===failure.expected;
   const other='BoW';
   const comparison=failure.saved[other];
   if(!held)$('Source').textContent='Input · '+$('Source').textContent;
   if(held)$('Heading').textContent=matched?'This one was right.':'This one failed.';
   out.innerHTML=`<div class="gKicker">Same ${modelScore.total} held-out rows · macro F1</div>
    ${Object.entries(score).map(([n,k])=>row(esc(n),k.correct+'/'+k.total+' &nbsp; · &nbsp; '+number(k.macro_f1),n==='Transformer'?'gEm':'')).join('')}
    <p class="gNote">${mission?'Rules check the complete request. These are previously examined authored examples.':'The language check admitted '+a.covered.may_reach_review+' of '+a.covered.movement_requests+' intended movements before distance review.'} BoW led the trained classifiers.</p>
    <h3>Replay a model mistake</h3>
    ${bad.map(k=>`<button class="gError" data-sample="${esc(k.text)}"><span>${k.id} &nbsp; ${reveal(k.text,esc)}</span><small>${esc(k.saved.Transformer)} → expected ${esc(k.expected)}</small></button>`).join('')}
    <p class="gNote">${dataFile(kind)} · authored examples. Similar phrases can share vocabulary. These scores do not measure driving.</p>`;
   glass.innerHTML=`<div class="gFailure"><small>${held?'Selected test':'Example error'} · ${failure.id}</small><strong>${reveal(failure.text,esc)}</strong>
      <div>Transformer ${esc(failure.saved.Transformer)}${comparison?' · '+other+' '+esc(comparison):''} · Expected ${esc(failure.expected)}</div>
      <button data-sample="${esc(failure.text)}">Replay this case →</button></div>`;
   $('Hint').textContent=matched?'The other test errors are listed separately.':'A withheld mistake still counts as an error';
   reference('101–104, 265–272','1441–1500')
 }else{
   const condition=r.condition,reply=r.response,image=reply?.image;
   $('Heading').textContent=r.human_confirmed?'You confirmed.':reply?'Read the record.':r.confirmation_required?'Your decision.':'Why we stopped.';
   out.innerHTML=badge+row('Model',esc(t.label)+' · '+pct(t.probabilities[m]))+
      row('Language',r.language.eligible?'eligible':'withheld')+
      (r.request?row('Intent / target',esc(r.request.intent)+' / '+esc(r.request.target)):'')+
      (condition?row('Navigation model',esc(measured.predicted))+
        row('Reading source',measured.record_index==null?'Edited · no label':'UCI '+measured.record_index)+
        (measured.actual?row('Recorded class',esc(measured.actual)):'')+
        row('Direction from',condition.delegated?'NN · follow':'Transformer · explicit')+
        row('Range / preview limit',esc(condition.axis)+' '+condition.metres+' / '+condition.minimum+' m',condition.passes?'gEm':'gWarn')+
        '<p class="gNote">Preview rule only. Schematic angles and travel. No physical safety claim.</p>':'')+
      (r.proposed==='enhance'?row('Archived frame',String(r.case)):'')+
      (image?['MSE','PSNR · dB','SSIM'].map((name,j)=>row(name,number(image.scores.before[j],3)+' → '+number(image.scores.after[j],3))).join('')+'<p class="gNote">Recorded paired scores. The photographs remain private.</p>':'')+
      (reply?.passages?.length?'<p>'+esc(reply.passages[0].text)+'</p>':'')+
      '<p class="gNote">'+esc(r.reason)+'</p>'+
      (r.confirmation_required?row('Unchanged input only','<span id="gExpires"></span>'):'')+
      '<button data-proceed="request">Change example ↗</button>';
   $('Confirm').textContent=r.proposed==='enhance'?'Show scores':'Confirm simulation';
   $('Direction').innerHTML=image?'':`<span>${r.human_confirmed?'Simulation':r.response?'Read only':r.confirmation_required?'Proposed':'Withheld'}</span><strong>${esc(r.direction||r.proposed||'No action')}</strong>`;
   if(image)glass.innerHTML=`<div class="gPair"><label>Pair ${image.case} · ${esc(image.family)}<p>PSNR · dB<br>${number(image.scores.before[1],2)} → ${number(image.scores.after[1],2)}</p></label><label>Level ${esc(image.level)}<p>SSIM<br>${number(image.scores.before[2],4)} → ${number(image.scores.after[2],4)}</p></label></div>`;
   $('Hint').textContent=image?'CSE281 · independent image pipeline':r.direction?'Simulated range review · no device':'Human review · software only';
   reference('48–49, 62, 101',mission?'1506–1527':'1414–1438')
 }
}
