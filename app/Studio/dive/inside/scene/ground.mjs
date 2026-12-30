/* Read verified CP44 Python traces in the shared player. */
import {post} from './replay-bank.mjs';
import {sourceReading} from './ground-lines.mjs';
import {reviewOptics} from './ground-optics.mjs';
import {panels,markup,writeStory,initialText,fillExamples,trainingData} from './ground-story.mjs';
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const safe=result=>{
 if(!result)return null;
 const {ticket,expires_in_seconds,...trace}=result;
 return trace
};
export function groundLesson(owner,leave){
 const panel=document.createElement('dialog');
 panel.id='ground';panel.setAttribute('aria-labelledby','gTitle');panel.innerHTML=markup();
 document.body.append(panel);
 const $=id=>panel.querySelector('#g'+id);
 const all=s=>[...panel.querySelectorAll(s)];
 const viewer=$('Glass'),text=$('Text'),task=$('Mode'),select=$('Cases'),submit=$('Analyse'),pill=$('Status');
 const state={stage:'request',task:'mission',head:0,query:0,word:0,dimension:0,index:5064,frame:0,
    run:0,epoch:1,selected:0,angle:0,pitch:0,zoom:1,brightness:1,time:0,move:0,rear:0,focus:0,
    playing:false,learning:false,waiting:false,motion:true,graphics:null,held:null,ready:false};
 let catalog=null,raw=null,base=null,context=null,shown=null,sequence=0,timer,aborter,previous=0,pose=null,box=null;
 let running=false,dirty=true,expiry=0,scrollAt=0,clock=0,points=null,offline=false,returnFocus=null;
 const motionPref=matchMedia('(prefers-reduced-motion: reduce)');
 const motion=()=>owner.motion&&!motionPref.matches;
 const newSession=()=>[...crypto.getRandomValues(new Uint32Array(5))].map(a=>a.toString(16).padStart(8,'0')).join('');
 let session=newSession();
 function measure(){
   const rect=viewer.getBoundingClientRect();
   if(rect.width>0&&rect.height>0)box=rect;
   dirty=true
 }
 const watch=new ResizeObserver(measure);watch.observe(viewer);
 function note(msg,mode=''){
    pill.textContent=msg;pill.dataset.tone=mode;
 }
 function forget(){
    const id=session;session=newSession();
    if(raw?.ticket||running)post({session:id,operation:'withdraw'}).catch(()=>{});
    clearTimeout(timer);expiry=0;sequence++;aborter?.abort();running=false;raw=null;
    state.playing=state.learning=false;state.move=0;state.ready=false;
    dirty=true
 }
 function availability(){
   const locked=running||!catalog;
   submit.disabled=running;submit.textContent=running?'Checking…':!catalog?'Retry data':'Replay';
   for(const n of all('[data-prior]'))n.disabled=locked||!raw;
   for(const n of [task,text,select,$('Measure'),$('Image'),...all('[data-sensor]')])n.disabled=!catalog;
   $('Save').disabled=!raw||running;
   $('Reset').disabled=!catalog||running;
   $('Keep').disabled=!raw||running;
   $('Confirm').disabled=running||!raw?.ticket||!raw?.confirmation_required;
 }
 function model(){
   return {catalog,state,raw,base,context,entry:payload(),shown}
 }
 function redraw(which=state.stage,goTop=false){
   if(!raw&&which!=='request')which='request';
   const turning=which==='review'&&!!raw?.condition;
   if(state.stage!==which){
     state.angle=state.pitch=0;
     state.rear=turning?1:0;
   }
   state.stage=which;
   panel.dataset.scene=which;
   $('Form').hidden=which!=='request';
   $('Inspect').hidden=which==='request'&&!raw;
   $('Confirm').hidden=!(which==='review'&&raw?.confirmation_required);
   const simulation=raw?.response?.type==='simulation'&&raw.human_confirmed;
   $('Transport').hidden=!(which==='review'&&simulation);
   $('Continue').hidden=which==='review'&&raw?.confirmation_required;
   $('Continue').textContent=which==='review'?'New request':panels[panels.findIndex(v=>v[0]===which)+1][1]+' →';
   $('Next').hidden=which==='review';
   $('Prev').disabled=which==='request';
   $('Stamp').textContent=task.value==='mission'?'Inspection · 5 classes':'Ground · 6 classes';
   $('Direction').hidden=which==='attention'||which==='learn'||which==='evidence';
   for(const n of all('[data-stage]')){
      n.setAttribute('aria-current',String(n.dataset.stage===which));
      n.disabled=n.dataset.stage!=='request'&&!raw
   }
   if(which!=='learn')state.learning=false;
   if(which!=='review')state.playing=false;
   writeStory($,model(),escapeText);
   availability();measure();
   if(goTop)$('Body').scrollTop=0;
   updateControls()
 }
 function payload(){
   return {task:task.value,text:text.value,
      case:Number($('Image').value||0),index:state.index,readings:all('[data-sensor]').map(n=>n.value===''?null:n.valueAsNumber)}
 }
 function fillReadings(index){
    const m=catalog.measured.find(r=>r.record_index===index);
    if(!m)return;
    state.index=index;$('Measure').value=String(index);
    all('[data-sensor]').forEach((el,i)=>el.value=m.raw[i])
 }
 function populate(seed){
    state.task=task.value;
    const meta=catalog.tasks[state.task];
    state.run=meta.selected;state.epoch=meta.epoch;
    fillExamples(select,meta,state.task);
    const extras=catalog.extras[state.task],group=document.createElement('optgroup');
    group.label='Unscored examples · '+extras.length;
    extras.forEach((sample,n)=>group.append(new Option(sample,'extra-'+n)));
    select.append(group);
    $('Saved').replaceChildren(...Object.keys(catalog.links[state.task]).map(sample=>new Option(sample,sample)));
    text.value=seed?.text||initialText(state.task);select.value=meta.rows.find(v=>v.text===text.value)?.id??'';
    $('Measure').replaceChildren();
    for(const r of catalog.measured)$('Measure').add(new Option('UCI '+r.record_index+' · '+(r.actual===r.predicted?'correct':'error'),String(r.record_index)));
    $('Image').replaceChildren(...catalog.image_cases.map(id=>new Option('DIP '+id,String(id))));
    $('Image').value='0';fillReadings(5064);
    $('FrameField').hidden=state.task!=='mission'
 }
 function changed(msg='Choose an exact example and press Replay.'){
    forget();context=null;shown=null;state.head=state.query=state.word=state.dimension=0;
    note(msg);redraw('request')
 }
 async function start(seed){
   const here=++sequence;
   running=true;availability();
   note('Reading the selected checkpoints…');
   aborter=new AbortController();
   try{
      const next=catalog??await post({operation:'catalogue'},aborter.signal);
      if(here!==sequence)return;
      if(!next.tasks?.mission?.runs||!next.tasks?.steering?.runs)throw Error('Refresh to restore the two model records.');
      catalog=next;populate(seed);running=false;redraw('request',true);
      await analyse(false,seed?.stage)
   }catch(e){
      if(here===sequence){running=false;availability();note(e.name==='AbortError'?'Timeout. Retry data.':e.message,'bad')}
   }
 }
 async function analyse(confirm=false,section='request'){
    if(running)return;
    if(!catalog)return start();
    if(confirm&&(!raw?.ticket||!raw?.confirmation_required))return;
    const input=payload();
    if(!confirm){
       forget();state.head=state.query=state.word=state.dimension=0;
       if(!text.value.trim()||input.readings.some(x=>!Number.isFinite(x)||x<=0||x>5)){
          changed();note('Enter a request and four distances in (0, 5] metres.','bad');return
       }
    }else if(JSON.stringify(input)!==JSON.stringify(context)){changed();return}
    const id=++sequence,body={...input,session,operation:confirm?'confirm':'analyse'};
    if(confirm){body.confirmed=true;body.ticket=raw.ticket}
    running=true;availability();note(confirm?'Checking the unchanged request…':'Reading the words…');
    clearTimeout(timer);aborter=new AbortController();
    try{
       const result=await post(body,aborter.signal);
       if(id!==sequence||!panel.open)return;
       if(result.source!==catalog.source||result.encoder?.model!==catalog.tasks[input.task].digests[input.task+'-encoder.json'])
          throw Error('The Studio and the model changed. Reopen the review.');
       if(result.response?.type==='simulation'&&(!confirm||result.human_confirmed!==true||!result.condition?.passes))
          throw Error('A fresh review is required.');
       raw=result;context=input;running=false;state.ready=true;
       if(!base||base.task!==result.task)base={...safe(result),input};
       if(result.ticket){
          expiry=performance.now()+result.expires_in_seconds*1000;
          timer=setTimeout(()=>{
             if(sequence!==id||!panel.open)return;
             raw={...safe(raw),confirmation_required:false,reason:'Expired. Replay the same words again.'};
             expiry=0;note('Review expired. Replay again.','bad');redraw()
          },result.expires_in_seconds*1000)
       }
       if(confirm&&result.response?.type==='simulation'){
          state.move=motion()?0:1;state.playing=motion()
       }
       note(result.human_confirmed?'Confirmed · software only':result.condition&&!result.condition.passes?'Distance check withheld':
           result.confirmation_required?'Awaiting your review':result.response?.type==='read_only'?'Read-only evidence':'Request withheld',
           result.human_confirmed?'ok':result.confirmation_required?'ready':result.response?'ok':'bad');
       redraw(confirm?'review':section,true)
    }catch(e){
       if(id!==sequence)return;
       forget();redraw('request',true);note(e.name==='AbortError'?'No reply. Replay again.':e.message,'bad')
    }
 }
 function page(delta){
    if(!raw||running)return;
    const n=panels.findIndex(a=>a[0]===state.stage),to=clamp(n+delta,0,panels.length-1);
    redraw(panels[to][0],true)
 }
 function restore(){
    if(!base)return;
    if(task.value!==base.task){task.value=base.task;populate()}
    text.value=base.input.text;select.value=base.example.id||'';
    state.index=base.input.index;$('Measure').value=String(state.index??'');
    $('Image').value=String(base.input.case);
    all('[data-sensor]').forEach((x,i)=>x.value=base.input.readings[i]);
    state.angle=state.pitch=0;state.zoom=state.brightness=1;
    $('Zoom').value='1';$('Light').value='1';
    const meta=catalog.tasks[task.value];state.run=meta.selected;state.epoch=meta.epoch;
    changed('Rechecking baseline…');analyse()
 }
 function save(){
    if(!context||!raw)return;
    const t=catalog.tasks[raw.task],index=state.epoch;
    const payload={purpose:'Classroom review only',input:context,trace:safe(raw),baseline:base,
      test_scores:t.scores,selection:{epoch:t.epoch,run:t.selected,rate:t.runs[t.selected].rate},
      inspected_update:{...t.runs[state.run].history[index-1],rate:t.runs[state.run].rate},
      view:pose,selected:{head:state.head,query:state.query,word:state.word,coordinate:state.dimension},
      motor_output:false};
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
    link.download='AIE241-'+task.value+'-trace.json';panel.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),5000)
 }
 function updateControls(){
    $('Pause').textContent=state.playing?'Pause':state.move===1?'Replay':'Resume';
    $('Progress').value=String(Math.round(1000*state.move));
    if($('TrainPlay'))$('TrainPlay').textContent=state.learning?'Pause':state.epoch===300?'Replay':'Play';
    $('Rear').textContent=state.rear>.5?'Front view':'Rear view'
 }
 function updateLearning(){
    trainingData($,model());updateControls();dirty=true
 }
 $('Form').onsubmit=e=>{e.preventDefault();analyse()};
 $('Confirm').onclick=e=>{if(e.isTrusted)analyse(true)};
 task.onchange=()=>{
   if(!catalog)return;
   base=null;populate();changed('Changed language study.');analyse()
 };
 select.onchange=()=>{
    const record=select.value.startsWith('extra-')
        ?{text:catalog.extras[task.value][Number(select.value.slice(6))]}
        :catalog.tasks[task.value].rows.find(r=>r.id===select.value);
    if(!record){text.value='';changed('Search for an exact saved request.');text.focus();return}
    text.value=record.text;changed();analyse()
 };
 text.oninput=()=>{select.value='';changed()};
 $('Measure').onchange=e=>{
   if(e.target.value)fillReadings(Number(e.target.value));else state.index=null;
   changed('Distances changed. Check the same command again.')
 };
 $('Image').onchange=()=>changed('Image changed. Confirm a fresh request.');
 $('Close').onclick=()=>close();
 $('Save').onclick=save;
 $('Reset').onclick=restore;
 $('Keep').onclick=()=>{
    if(raw&&context){base={...safe(raw),input:context};note('Comparison input saved in this review.');redraw()}
 };
 $('Next').onclick=()=>page(1);$('Prev').onclick=()=>page(-1);
 $('Continue').onclick=()=>{if(state.stage==='review')redraw('request',true);else page(1)};
 $('Rear').onclick=()=>{state.rear=state.rear>.5?0:1;dirty=true;updateControls()};
 $('Zoom').oninput=e=>{state.zoom=Number(e.target.value);dirty=true};
 $('Light').oninput=e=>{state.brightness=Number(e.target.value);dirty=true};
 $('Home').onclick=()=>{
    state.pitch=state.angle=state.rear=0;state.zoom=state.brightness=1;
    $('Zoom').value=$('Light').value='1';dirty=true;updateControls()
 };
 $('Pause').onclick=()=>{
    if(raw?.response?.type!=='simulation')return;
    if(state.move===1)state.move=0;
    if(motion())state.playing=!state.playing;
    else state.move=1;
    dirty=true;updateControls()
 };
 $('Progress').oninput=e=>{
    if(raw?.response?.type!=='simulation')return;
    state.playing=false;state.move=Number(e.target.value)/1000;dirty=true;updateControls()
 };
 const reloadControls=id=>{
    const scroll=$('Body').scrollTop;
    redraw();$('Body').scrollTop=scroll;
    if(id)$(id)?.focus({preventScroll:true})
 };
 panel.addEventListener('input',e=>{
   const x=e.target;
   if(x.id==='gEpoch'){
      state.epoch=Number(x.value);state.learning=false;updateLearning()
   }
 });
 panel.addEventListener('change',e=>{
    const x=e.target,z=Number(x.value);
    if(!raw)return;
    if(x.id==='gRate'){state.run=z;state.learning=false;updateLearning();return}
    const name={gHead:'head',gQuery:'query',gKey:'word',gDim:'dimension'}[x.id];
    if(name){state[name]=z;reloadControls(x.id.slice(1))}
 });
 panel.addEventListener('click',e=>{
    const node=e.target.closest('button');
    if(!node||node.disabled)return;
    const a=node.dataset;
    if(a.stage)redraw(a.stage,true);
    if(a.sample!==undefined&&!running){
       text.value=a.sample;
       select.value=catalog.tasks[task.value].rows.find(v=>v.text===text.value)?.id??'';
       changed();analyse()
    }
    if(a.attend!==undefined){state.word=Number(a.attend);reloadControls('Word'+a.attend)}
    if(a.proceed)redraw(a.proceed,true);
    if(a.adjust){
       state.learning=false;state.epoch=clamp(state.epoch+Number(a.adjust),1,300);updateLearning()
    }
    if(node.id==='gSelected'){
       const t=catalog.tasks[task.value];
       state.run=t.selected;state.epoch=t.epoch;state.learning=false;updateLearning()
    }
    if(node.id==='gTrainPlay'){
       if(state.epoch===300)state.epoch=1;
       state.learning=!state.learning;clock=0;updateLearning()
    }
 });
 panel.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();close();return}
   if(e.target.closest('input,select,textarea')||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();page(e.key==='ArrowRight'?1:-1)}
 });
 viewer.onpointerdown=e=>{
    if(e.target.closest('button,a,input,summary,details,label')||!e.isPrimary)return;
    points=[e.clientX,e.clientY,state.angle,state.pitch];viewer.setPointerCapture(e.pointerId)
 };
 viewer.onpointermove=e=>{
    if(points&&viewer.hasPointerCapture(e.pointerId)){
      state.angle=clamp(points[2]-(e.clientX-points[0])*.009,-3.14,3.14);
      state.pitch=clamp(points[3]+(e.clientY-points[1])*.006,-.29,.61);dirty=true
    }
 };
 viewer.onpointerup=viewer.onpointercancel=()=>{points=null};
 panel.addEventListener('cancel',e=>{e.preventDefault();close()});
 const dismissCode=sourceReading(owner,panel,$('Reference'),()=>{state.playing=state.learning=false;updateControls()});
 function open(i,seed){
    if(panel.open)return;
    returnFocus=document.activeElement;scrollAt=window.scrollY;forget();
    base=null;context=null;state.angle=state.pitch=state.rear=state.focus=state.time=0;
    state.zoom=state.brightness=1;$('Zoom').value=$('Light').value='1';
    task.value=i>32&&!seed?.inspection?'steering':'mission';
    $('Byline').textContent=owner.speaker();
    state.task=task.value;state.graphics=null;state.motion=motion();previous=0;pose=null;offline=!!owner.reading;
    document.documentElement.dataset.ground='on';document.body.dataset.ground='on';
    panel.showModal();measure();redraw('request',true);start(seed)
 }
 function close(){
    if(!panel.open)return;
    dismissCode();forget();base=null;context=null;shown=null;points=null;
    panel.close();delete document.documentElement.dataset.ground;delete document.body.dataset.ground;
    window.scrollTo(0,scrollAt);
    $('Inspect').replaceChildren();$('Visual').replaceChildren();text.value='';leave()
 }
 document.addEventListener('visibilitychange',()=>{previous=0});
 function frame(now){
    if(!panel.open)return;
    const elapsed=previous?Math.max(0,(now-previous)*.001):0;
    const step=Math.min(.065,elapsed);previous=now;
    if(document.hidden)return;
    state.motion=motion();
    if(state.motion)state.time+=step;
    const focus=state.stage==='attention'?1:0;
    if(state.focus!==focus){
      state.focus=state.motion?state.focus+(focus-state.focus)*Math.min(1,step*8):focus;
      if(Math.abs(focus-state.focus)<.002)state.focus=focus;
      dirty=true
    }
    if(state.playing){
      // Only the confirmed animation follows elapsed time. No sensor values or epochs are synthesized.
       state.move=state.motion?Math.min(1,state.move+Math.min(.5,elapsed)/2.55):1;
      if(state.move===1)state.playing=false;
      dirty=true;updateControls()
    }
    if(state.learning){
       clock+=step;
       if(clock>.06){
         state.epoch=Math.min(300,state.epoch+1);clock=0;
         if(state.epoch===300)state.learning=false;
         updateLearning()
       }
    }
    if(expiry&&$('Expires')){
       const seconds=Math.max(0,Math.ceil((expiry-now)*.001));
       if($('Expires').textContent!==seconds+'s')$('Expires').textContent=seconds+'s'
    }
    if(owner.reading||!owner.cinema||offline){
       $('Still').hidden=false;panel.dataset.fallback='yes';return
    }
    $('Still').hidden=true;delete panel.dataset.fallback;
    if(!box||(!dirty&&!state.motion))return;
    dirty=false;
    try{
       pose=owner.cinema.drawReview(reviewOptics,{...state,box,trace:raw?.encoder,
            distance:raw?.navigation.raw,axis:raw?.navigation.axis_order.indexOf(raw?.condition?.axis),
            direction:raw?.direction,blocked:raw?.condition?.passes===false,settings:owner.settings});
       const widths=pose?.keys;
       if(widths?.length){
          const names=$('Names')?.children;
          if(names)for(let i=0;i<names.length;i++){
             const node=names[i],pos=widths[i];
             const tooTight=box.width/widths.length<65;
             node.style.visibility=state.focus<.86||!pos||pos[0]<5||pos[1]<22||pos[0]>box.width-5||pos[1]>box.height-13||(tooTight&&i!==state.word)?'hidden':'visible';
             if(pos){node.style.left=pos[0]+'px';node.style.top=pos[1]+'px'}
          }
       }
    }catch(error){
       offline=true;console.warn('3D review unavailable',error);$('Still').hidden=false
    }
 }
 return {open,close,frame,get active(){return panel.open},
   inspect(){return !panel.open?null:{stage:state.stage,language:task.value,selected:state.index,
     ready:!!raw,proposed:raw?.proposed,model:raw?.encoder.label,epoch:state.epoch,
     confirmed:!!raw?.human_confirmed,mayReview:!!raw?.ticket,playing:state.playing,
     motion:motion(),progress:state.move,pose:pose?structuredClone(pose):null,motor_output:false}}}
}
