/* One dry-run on the existing inspection bench. These are review conditions
   for a classroom record, never a physical safety policy or a control loop. */
import {safe} from './seminar-tools.mjs';
import {explicit} from './scope61.mjs';
import {sonar61} from './sounding61.mjs';
const stages=['Sense','Locate','Predict','Read','Check','Sign'];
const inputs=[['loss','410 · Lost position'],['gain','353 · Gained position']];
const repeat='How many tiles are flagged in this photo?';
const unknown='Which pipes contained cracks?';
const standard='حسن الصورة بس متتبعش الحيطة';
const plain=s=>safe(String(s??''));
const fmt=(v,d=1)=>Number.isFinite(v)?v.toFixed(d):'—';
const line=(name,value,tone='')=>`<div class="m-line61 ${tone}"><span>${plain(name)}</span><bdi>${plain(value)}</bdi></div>`;
const hold='m-hold61';
const pageLink=(go,t,pressed=false)=>`<button type="button" data-act61="${go}" ${pressed?'aria-pressed="true"':''}>${plain(t)}</button>`;
const position=(p,k)=>p.paired&&p.views[k].x!=null?fmt(Math.abs(p.views[k].x-p.truth))+' px':p.paired?'No reading':'No reference';
// Published positions and the independent benchmark grid have distinct sources.
const validPhoto=(p,r)=>r&&r.motor_output===false&&p.scoreDigest&&r.scoreDigest===p.scoreDigest;
const sensorOrigin=r=>r.record_index==null?'Edited distances · no recorded label':'UCI · held-out row '+r.record_index;
const pct=v=>fmt(100*v,2)+'%';
const notes=[
 'Engineering exercise. Position, sonar and tile scores come from three separate records.',
 'DIP/main.py · pipe_score 1122–1129. DIP Lec10 pp. 15–17, 28–29. The 25-pixel test belongs to this study.',
 'NN/main.py · heldout_trace and predict. N.N. Full Lec..pdf pp. 1122, 1159–1162. Navigation is a candidate study.',
 'NLP/main.py · rb_tag and ordered_actions. NLP Full Lec..pdf pp. 48–49, 62, 68, 290–291, 305–311.',
 'NLP/main.py · rb_question 2589–2668. NLP Full Lec..pdf pp. 252–255, 265–269. Lab 3 cells 18 and 25.',
 'The four checks below apply only to this classroom exercise. New inputs have no held-out answer. No actuator interface exists.'
];
export function validateReview(s){
 const {a,n,r,q,allowed}=s;
 if(!a||a.motor_output!==false||!validPhoto(a,r)||!validPhoto(a,q)||
   !n||n.motor_output!==false||n.raw?.length!==4||!n.raw.every(v=>Number.isFinite(v)&&v>0&&v<=5)||
   !n.classes?.includes(n.predicted)||n.probabilities?.length!==4||
   !n.probabilities.every(v=>Number.isFinite(v)&&v>=0&&v<=1)||
   Math.abs(n.probabilities.reduce((a,b)=>a+b,0)-1)>1e-5||
   n.classes[n.probabilities.indexOf(Math.max(...n.probabilities))]!==n.predicted)
    throw Error('These readings cannot be verified together. Reload the frame.');
 const v=a.views.corrected,raw=a.views.raw;
 const positionOK=a.paired===true&&a.partition==='comparison'&&v.both===true&&v.middle===true&&v.bottom===true;
 const labelled=Number.isInteger(n.record_index)&&n.record_index>=4364&&n.record_index<=5455&&n.actual!=null;
 const positive=r.actions?.filter(t=>t.polarity==='want')||[];
 const understood=r.status==='readback'&&positive.length>0&&r.questions.length===0;
 const acceptable=!!(allowed&&q.answer&&q.status==='answered'&&['frame.count','frame.filter','frame.peak'].includes(q.key));
 const checks=[
  {name:'Position',ok:positionOK,detail:!a.paired?'No reference for this photo':a.partition!=='comparison'?'Development frame':v.x==null?'Held · no reading':!v.middle?'Outside middle mask':!v.bottom?'Bottom miss · '+position(a,'corrected'):raw.both?'Both checks pass':'Both pass after correction'},
  {name:'Navigation',ok:labelled&&n.predicted===n.actual,detail:!labelled?'No label for an edit':n.predicted===n.actual?'Matches row '+n.record_index:'Label mismatch · '+n.record_index},
  {name:'Request',ok:understood,detail:understood?'Reading proposed':'Ask for clarification'},
  {name:'Answer',ok:acceptable,detail:acceptable?q.key:q.answer?'Confirm the field first':'No matching evidence'}
 ];
 return {checks,canSign:checks.every(k=>k.ok),accepted:acceptable?q.answer:null}
}
export function bindReview({holder,post,notify,leave,reload}){
 const lookup=s=>holder.querySelector(s);
 let active=false,run=0,ctl,s,stage=0,playing=false,clock,decision=null,attempt;
 const log=()=>active&&s?.gate?{
   source:'Classroom simulation with separate observations. No vehicle interface.',
   scenario:s.scenario||'Current photograph',position_file:s.a.positionFile,score_record:s.a.scoreDigest,paired:s.a.paired,
   frame_case:s.a.id??null,frame_source:s.a.source,location:[s.a.views.raw.x,s.a.views.corrected.x],
   sensor:s.n,operator_text:s.command,proposed_reading:s.r,question:s.question,
   answer:s.gate.accepted,method:s.q.method,question_status:s.q.status,field:s.q.key??null,
   checks:s.gate.checks,eligible_for_note:s.gate.canSign,decision,
   human_confirmed:decision==='recorded',visited:[...s.visited].map(i=>stages[i]),motor_output:false
 }:null;
 function stop(){
   playing=false;clearTimeout(clock);
   const play=lookup('[data-act61="play"]');
   if(play){play.textContent='Play';play.setAttribute('aria-pressed','false')}
 }
 function clear(){
   stop();++run;ctl?.abort();active=false;s=null;attempt=null;
   holder.hidden=true;holder.replaceChildren()
 }
 function drawImage(k){
   const a=s.a,v=a.views.corrected,raw=k==='raw';
   const loc=raw?a.views.raw:v;
   // Plot only published coordinates. Never reconstruct a private image or mask.
   const x=loc.x,ref=a.truth,lo=Math.min(ref-42,x-9),hi=Math.max(ref+42,x+9);
   const u=p=>((p-lo)/(hi-lo)*472+44).toFixed(2);
   const ray=(pos,y,tag,num,tone)=>`<g fill="${tone}"><circle cx="${u(pos)}" cy="${y}" r="6"/>
    <path d="M${u(pos)} ${y} V151" stroke="${tone}" stroke-width="2"/>
    <text x="280" y="${y<151?44:258}" font-size="23" text-anchor="middle">${tag} · ${fmt(num)} px</text></g>`;
   return `<svg role="img" aria-label="Bottom row. Reference ${fmt(ref)}. Estimate ${fmt(x)}." viewBox="0 0 560 292" width="560" class="plot61">
    <rect x="${u(ref-25)}" y="114" width="${u(ref+25)-u(ref-25)}" height="74" fill="#9df3d81f" stroke="#9df3d875" stroke-dasharray="5 6"/>
    <path d="M35 151 H525" stroke="#b1c8c87a" stroke-width="2"/>
    ${ray(ref,77,'Reference',ref,'#9df3d8')}${ray(x,218,raw?'Input':'Enhanced',x,'#ffd18d')}
    <text x="${u(ref+25)}" y="104" text-anchor="middle" fill="#c7e0dc" font-size="17">+25</text>
    <text x="${u(ref-25)}" y="104" text-anchor="middle" fill="#c7e0dc" font-size="17">−25</text></svg>`
 }
 function part(i){
   const {a,n,r,q,gate}=s;
   const t=a.tile,v=a.views.corrected,win=Math.max(...n.probabilities);
   if(i===0)return [
      'Where do we start?',
      `<div class="m-hero61"><img alt="Concept rover on its dry stand" src="./app/Studio/dive/inside/scene/art/rover.webp"></div>`,
      `<p>Can the operator sign one inspection note? Check the picture, the turn and the meaning of a request.</p>
      ${line('Frame',a.paired?a.water+' · simulated water '+a.level:'Unpaired input')}
      ${line('Distances',sensorOrigin(n))}${line('Task',s.command)}
      <p class="m-quiet61">The sonar row, the position and the 64 tile scores are independent. The original photographs stay offline.</p>`,
      'Concept illustration · no live camera feed'
   ];
   if(i===1)return [
      a.paired&&v.both?'Did the position hold?':'Would you trust the line?',
      drawImage(s.layer),
      `<p>${!a.paired?'The line shows the estimate. We do not know the true position.':v.x==null?'No single bottom position survived. The locator holds.':'The middle point must land inside the mask. The bottom error must be below 25 px.'}</p>
       <div class="m-picks61">${pageLink('raw','Input',s.layer==='raw')}${pageLink('corrected','Enhanced',s.layer==='corrected')}</div>
       ${line('Bottom error',a.paired?position(a,'raw')+' → '+position(a,'corrected'):'Not measured',gate.checks[0].ok?'':hold)}
       ${a.paired?line('PSNR',fmt(a.views.raw.quality[1],2)+' → '+fmt(v.quality[1],2)+' dB'):''}
       ${line('Middle row',v.middle?'Inside the labelled span':'Missed the labelled span')}
       ${line('Limit','Bottom error strictly below 25 px')}`,
       `${s.layer==='raw'?'Input':'Enhanced'} · ${a.paired?'known x '+fmt(a.truth)+' · ':''}estimated x ${fmt(a.views[s.layer].x)}`
   ];
   if(i===2)return [
      !n.actual?'A different input.':n.actual===n.predicted?'The turn matches.':'A confident mistake.',
      sonar61(n).replace('Logged UCI sensor values.',plain(sensorOrigin(n))+'.'),
      `<p>The network gets four distances, independent of the photo.</p>
      <div class="m-picks61">${pageLink('r5064','5064',n.record_index===5064)}${pageLink('r5065','5065',n.record_index===5065)}${pageLink('edit','5064 at 89 cm',!n.actual)}</div>
      ${line('Prediction',n.predicted.replaceAll('-',' '))}${line('Top probability',pct(win))}
      ${line('Recorded',n.actual?.replaceAll('-',' ')||'No label for an edit',gate.checks[1].ok?'':hold)}
      <details><summary>All four classes</summary>${n.classes.map((x,j)=>line(x.replaceAll('-',' '),pct(n.probabilities[j]))).join('')}</details>`,
      sensorOrigin(n)+' · four distances in metres'
   ];
   if(i===3)return [
      r.status==='clarify'?'Ask before acting.':'Which action is excluded?',
      `<div class="m-words61"><blockquote dir="auto">${plain(s.command)}</blockquote>${r.actions.map(t=>line(t.polarity==='want'?'Requested':'Excluded',[t.action,t.target,t.condition].filter(Boolean).join(' '),t.polarity==='avoid'?hold:'')).join('')}</div>`,
      `<p>${r.status==='clarify'?'The reading is incomplete. Keep the request on hold.':'A requested inspection describes a task. It does not establish the result.'}</p>
      ${r.questions.map(t=>`<p>${plain(t)}</p>`).join('')}
      ${line('Representation',r.morph?'Split forms':'Whole words')}${line('Tagger',r.method==='context'?'Bigram with backoff':r.method)}
      ${pageLink('inspect3','Try another request ↗')}`,
      'AIE241 · operator language · proposed reading only'
   ];
   if(i===4)return [
      gate.accepted?'Check the claim.':'What is missing?',
      `<div class="m-tiles61 distinct61">
      <div role="img" aria-label="${t.flagged} flagged of 64 cells">${t.scores.flat().map(v=>`<i class="${v>=t.threshold?'flag61':''}" title="${fmt(v,5)}"></i>`).join('')}</div></div>`,
      `<p class="m-quiet61">This question uses the separate benchmark still. It cannot establish a defect in case ${a.id}.</p><p dir="auto">${plain(s.question)}</p>
       <p class="${gate.accepted?'':'m-hold61'}">${plain(gate.accepted||(!q.answer?q.reason:'The matched field has not been accepted. Ask again on the frame.'))}</p>
       ${line('At or above '+fmt(t.threshold,2),t.flagged+' / 64 tiles')}
       <div class="m-picks61">${pageLink('count','Count',s.question===repeat)}${pageLink('cracks','Cracks',s.question===unknown)}${pageLink('inspect4','Ask your own ↗')}</div>`,
      'Independent benchmark still · 8 × 8 tile scores · no crack labels'
   ];
   const blocked=gate.checks.filter(t=>!t.ok).length;
   return [
      decision==='recorded'?'Note recorded.':decision==='declined'?'Review withheld.':blocked?'Keep the hold.':'Ready to record?',
      `<div class="m-final61"><img src="./app/Studio/dive/inside/scene/art/rover.webp" alt="Stationary concept rover">
       <div><span>${decision?'Your decision':blocked?'Hold':'Awaiting a person'}</span>
       <strong>${decision==='recorded'?'Record only':decision==='declined'?'Withheld':blocked?blocked+' check'+(blocked===1?'':'s')+' unresolved':'Four checks passed'}</strong>
       <code>motor_output = false</code></div></div>`,
      `<div class="m-review61">${gate.checks.map((t,k)=>`<button type="button" data-act61="step${k+1}" class="${t.ok?'':'m-hold61'}"><span>${t.ok?'✓':'–'} ${t.name}</span><b>${plain(t.detail)} ↗</b></button>`).join('')}</div>
       ${decision?`<p role="status">${decision==='recorded'?'Simulated response. The operator saved a review in this tab. '+plain(gate.accepted):'The operator withheld the note. No response was issued.'}</p>${pageLink('reopen','Reopen review')}`:
       `<p class="m-quiet61">${blocked?'A failed check prevents a signed note. Revisit a row or try case 353.':s.visited.size<6?'Inspect all six steps before signing.':'Confirm the record only. The rover stays disconnected.'}</p>
       <div class="m-picks61"><button type="button" class="primary61" data-act61="sign" ${gate.canSign&&s.visited.size===6?'':'disabled'}>Confirm note</button>${pageLink('decline','Withhold')}</div>`}`,
      'Simulated review · no movement or physical safety clearance'
   ]
 }

 function render(focus=''){
   if(!s?.gate||!active)return;
   s.visited.add(stage);
   const [title,art,copy,caption]=part(stage);
   holder.innerHTML=`<nav class="m-nav61" aria-label="Operator review">${stages.map((t,k)=>`<button type="button" data-act61="step${k}" ${k===stage?'aria-current="step"':''}><small>0${k+1}</small> ${t}</button>`).join('')}</nav>
     <div class="m-body61">
       <figure><div class="m-art61" data-phase="${stage}">${art}</div><figcaption>${plain(caption)}</figcaption></figure>
       <section class="m-detail61" aria-live="polite"><p class="m-kicker61">${plain(s.scenario||'Current photo')}  /  ${stages[stage]}</p>
         <h3>${plain(title)}</h3>${copy}</section>
     </div>
     <footer class="m-foot61">
       <div class="m-picks61">${inputs.map(([v,k])=>pageLink(v,k)).join('')}${pageLink('inspect0','Photo lab')}</div>
       <div class="m-picks61">
         <button type="button" data-act61="back" aria-label="Previous review step" ${!stage?'disabled':''}>←</button>
         ${stage===5?pageLink('replay','Replay'):pageLink('play',playing?'Pause':'Play',playing)}
         <button type="button" data-act61="next" class="primary61">${stage===5?'Review from start':stages[stage+1]+' →'}</button>
       </div>
     </footer>
     <p class="m-ref61">${plain(notes[stage])}</p>`;
   const details=lookup('.m-detail61');details.scrollTop=0;
   if(focus){
     const control=lookup('[data-act61="'+focus+'"]');
     if(control&&!control.disabled)control.focus({preventScroll:true});
     else{details.tabIndex=-1;details.focus({preventScroll:true})}
   }
   const nav=lookup('nav'),current=lookup('[aria-current]');
   nav.scrollLeft=current.offsetLeft-nav.offsetLeft-nav.clientWidth/2+current.offsetWidth/2;
   if(holder.getBoundingClientRect().top<-72&&focus)holder.scrollIntoView({block:'start'});
 }
 function advance(index,automatic=false,focus=''){
   if(!active||!s?.gate)return;
   if(!automatic||index>=5)stop();
   stage=Math.max(0,Math.min(5,index));
   render(focus)
 }
 function schedule(){
   if(!playing||stage===5||document.hidden){stop();return}
   clock=setTimeout(()=>{
     if(playing){advance(stage+1,true);schedule()}
   },matchMedia('(prefers-reduced-motion:reduce)').matches?6800:5350)
 }
 async function start(data,at=0){
   stop();ctl?.abort();ctl=new AbortController();
   active=true;holder.hidden=false;stage=at;decision=null;
   attempt=data;
   const stamp=++run;
   const first=s?.a===data.a?s:null;
   const {a,request,index,raw,question,record,field,checked,method,scenario}=data;
   s=null;
   holder.innerHTML='<p role="status">Checking the three independent records…</p>';
   const req=(op,payload)=>post(op,payload,ctl.signal);
   const choice=raw?{raw}:{index:index??5064};
   const body={};
   try{
     const [n,r,q]=await Promise.all([
       req('sensor',choice),
       record&&validPhoto(a,record)?record:req('frame-request',{...body,text:request,morph:true}),
       field&&validPhoto(a,field)?field:req('frame-question',{...body,text:question,method:method||'counts'})
     ]);
     if(!active||stamp!==run)return;
     if(choice.index!=null&&n.record_index!==choice.index)throw Error('The replay returned a different sensor row.');
     if(raw&&(n.actual!=null||n.record_index!=null||raw.some((x,j)=>n.raw[j]!==x)))throw Error('An edit cannot carry a measured label.');
     const allowed=!!q.answer&&(field?checked:explicit(q.key,question));
     s={a,n,r,q,command:request,question,scenario,allowed,layer:'corrected',mask:false,visited:first?.visited??new Set()};
     if(first&&at===2)s.visited.delete(5);
     if(first&&at===4)s.visited.delete(5);
     s.gate=validateReview(s);
     // Keep the exact inspected readings available in the original lab.
     notify(s);
     render('step'+stage)
   }catch(e){
      if(stamp!==run||!active)return;
      s=null;
      holder.innerHTML=`<h3>Review on hold</h3><p role="alert">${plain(e.message)}</p>
        <div class="m-picks61">${pageLink('retry','Retry')+pageLink('inspect0','Back to frame')}</div>`
   }
 }
 function update(values,i){
   const p={...attempt,record:s.r,field:s.q,checked:s.allowed,...values};
   start(p,i)
 }
 function command(k){
   if(!active)return;
   if(k==='retry'){start(attempt,stage);return}
   if(k.startsWith('inspect')){stop();leave(Number(k.slice(-1)));return}
   if(!s?.gate)return;
   if(k==='play'){if(playing)stop();else{playing=true;render('play');schedule()}return}
   stop();
   if(k==='gain'||k==='loss'){reload(k);return}
   if(k.startsWith('step')){advance(Number(k.slice(-1)),false,k);return}
   if(k==='back'){advance(stage-1,false,'back');return}
   if(k==='next'&&stage!==5){advance(stage+1,false,'next');return}
   if(k==='next'||k==='replay'){
     decision=null;s.visited.clear();advance(0,false,'step0');return
   }
   if(k==='raw'||k==='corrected')s.layer=k;

   if(k==='r5064'||k==='r5065'){update({raw:null,index:Number(k.slice(1))},2);return}
   if(k==='edit'){
      update({index:null,raw:[.89,.692,1.573,1.375]},2);return
   }
   if(k==='count'||k==='cracks'){
      update({question:k==='count'?repeat:unknown,field:null,checked:false},4);return
   }
   if(k==='reopen')decision=null;
   if(k==='decline'&&stage===5)decision='declined';
   if(k==='sign'&&stage===5&&s.gate.canSign&&s.visited.size===6&&!decision)decision='recorded';
   render(k)
 }
 holder.addEventListener('click',e=>{
   const b=e.target.closest('[data-act61]');if(!b||b.disabled)return;
   e.preventDefault();e.stopPropagation();command(b.dataset.act61)
 });
 holder.addEventListener('keydown',e=>{
   if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.metaKey||e.ctrlKey||!active||!s?.gate)return;
   e.stopPropagation();e.preventDefault();
   const to=Math.min(5,Math.max(0,stage+(e.key==='ArrowRight'?1:-1)));
   advance(to,false,'step'+to)
 });
 return {start,log,stop,clear,active:()=>active}
}
export function presetReview(a,which,link){
 const gain=which==='gain',special=which==='story'&&link;
 return {a,request:standard,index:special?link.index:gain?5065:5064,raw:special?link.raw:null,
  question:special?link.question:gain?repeat:unknown,method:'counts',
  scenario:'Case '+a.id+' · simulated review'}
}
