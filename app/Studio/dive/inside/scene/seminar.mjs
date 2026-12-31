import {read as verified61} from './replay-bank.mjs';
import {room61} from './reel61.mjs';
import {bindField,explicit,offerEdit,showEdit} from './scope61.mjs';
/* The five-minute cuts share the main page, routes, presenter controls and proof drawer.
   Only supplied experiments, results and live local calculations enter the stage. */
import {speakerDesk,languageMinutes} from './presenter-desk.mjs?v=59';
import {browserRun,downloadTrace} from './browser-inference.mjs';
import {framePanel} from './tile-review.mjs?v=59.3';
import {by,safe,fmt,press,two} from './seminar-tools.mjs';
import {buildLanguage,languageSheet,sourceLabel57,caseFile57} from './readback.mjs';
import {buildNetwork,networkSheet} from './turning.mjs?v=59.3';

import {loadContrast,contrastOpening,contrastSheet} from './contrast.mjs?v=59.3';

async function readSession(){
 const embed=by('ss-record');
 if(embed)return JSON.parse(embed.textContent);
 return JSON.parse(new TextDecoder().decode(await verified61('review/seminar.json','cdd018bd2798f2ab0a617b9e155bc1c72e16735d34cbd2020f3533988f95ad0f')));
}

import {stage} from './defense-stage.mjs?v=60.5';
import {guided} from './guided.mjs?v=60.5';
async function loadComparison(){
 const record={};await loadContrast(record);return record
}
export async function start(){
 const startsWithLanguage=new URLSearchParams(location.search).get('present')==='AIE241'&&!by('ss-record');
 const [d,comparison]=await Promise.all([readSession(),startsWithLanguage?loadComparison():null]);
 if(comparison)Object.assign(d,comparison);
 const post=(kind,input)=>browserRun(kind,input,d);
 const query=new URLSearchParams(location.search),offline=!!by('ss-record'),course=by('ss-record')?.dataset.course||query.get('present');
 const solo=query.get('solo')==='1';
 const valid=course==='AIE241'?d.studies?.split.context.overall.n===84&&d.review?.motor_output===false:d.nn?.selected.epoch===98;
 if(d.version!==57||d.sheets?.[course]?.length!==6||!valid)throw Error('Check this edition’s data.');
 const language=course==='AIE241',lessons=language?languageMinutes(d.sheets[course]):d.sheets[course];
 const last=lessons.length-1,program=d.code[course];
 const turns=lessons.filter((q,i)=>i===0||q.slot!==lessons[i-1].slot);
 const sameSpeaker=(a,b)=>lessons[a]&&lessons[a].slot===lessons[b]?.slot;
 const following=i=>sameSpeaker(i,i+1)?lessons[i+1].seconds:0;
 const fullTurn=i=>lessons[i].turnSeconds||lessons[i].seconds;
 if(language)await loadContrast(d);
 const desk=speakerDesk({shots:lessons,course,first:0,last,speakingRoute:true,esc:safe,outline:lessons,portable:offline});
 desk.prepare(Object.fromEntries(lessons.map(q=>[q.id,[{slot:q.slot}]])),false);
 const media=matchMedia('(prefers-reduced-motion:reduce)');
 const s={pairSide:0,pairIndex:0,fit:'paired',zero:false,pHead:0,firstPair:language,
   index:-1,rev:0,parts:1,cue:false,method:'context',unit:0,head:0,fail:3,epoch:language?d.validation.split.epoch-1:0,
   corpus:d.corpus?.[0],corpusMethod:'context',mode:'command',current:d.commands?.[4],typed:null,error:'',
   provenance:'Authored example',morph:true,tagger:'context',retrieval:d.qa?.choice,busy:false,
   guess:-1,axis:0,hid:6,out:0,param:0,iter:language?0:d.nn.selected.epoch-1,sensor:d.nn?.readings[0],sample:0,
   frame:null,photo:false,liveunit:0,livehead:0,confirmed:false,brief:null,answers:[],offline,reduced:media.matches};
 let stageUI=null,panel=null,timer=0,running=false,request=0,sheetKey='',finished=false,remaining=0,deadline=0,progressTimer=0;
 const scene=by('scene'),drawer=by('drawer'),paper=by('paper'),track=by('track');
 document.title=language?'Read it back · AIE241':'The wrong turn · AIE231';
 document.documentElement.classList.toggle('ss-quiet',s.reduced);
 scene.setAttribute('aria-label',document.title);
 by('routes').querySelector(course==='AIE231'?'a[href$="#nn"]':'a[href$="#nlp"]')?.setAttribute('aria-current','page');
 by('lens').hidden=by('shade').hidden=by('markers').hidden=true;
 const external=scene.querySelector('.external');if(external)external.hidden=true;
 by('list').title='Chapters and speakers (M)';by('list').setAttribute('aria-label','Chapters and speakers');
 const notes=document.createElement('button');notes.id='ss-notes';notes.type='button';notes.title='Scientific record and handoff (T)';notes.textContent='Notes';notes.setAttribute('aria-haspopup','dialog');desk.button.before(notes);
 by('story').outerHTML=`<section id="ss-view" aria-label="${course} discussion"><div id="ss-slide"></div></section>`;
 const region=by('ss-view'),slide=by('ss-slide');
 const environment61=room61(course,lessons.length);
 track.setAttribute('aria-hidden','true');track.innerHTML=lessons.map(()=>'<div></div>').join('');
 by('proof').title='Open code, sources and the examiner question (E)';
 const announce=msg=>{by('caption').textContent=msg};
 function cue(){
   const slug=location.hash.slice(1).split('~')[0];
   const slot=new URL(location.href).searchParams.get('part');
   if(language&&['frame','lab'].includes(new URL(location.href).searchParams.get('view')))return last;
   const found=lessons.findIndex(row=>row.id===slug||row.slot===slot||(slot&&row.sourceSlot===slot));
   return found<0?0:found
 }
 function address(){
   const url=new URL(location.href);
   url.hash=s.index?lessons[s.index].id:'';
   url.searchParams.delete('part');
   if(s.photo)url.searchParams.set('view','frame');else url.searchParams.delete('view');
   try{history.replaceState(null,'',url.href)}catch{}
 }
 // Guided examples only change while the user has explicitly opened the rehearsal link.
 function demonstrate(i,step){
   const {review,record,...values}=step;
   const from=slide.querySelector('[data-lift]')?.getBoundingClientRect();
   Object.assign(s,values);
   if(record!=null)s.corpus=d.corpus[record];
   if(step.sample!=null)s.sensor=d.nn.readings[step.sample];
   if(review){
     if(panel){panel.dispose();panel=null}
     s.confirmed=false;s.typed=null;s.error='';s.provenance='Recorded example';
     if(review==='grid'){
       panel=framePanel(slide,{offline,replay:d.review,initial:null,
         onChange:frame=>{s.frame=frame},
         back:()=>{stop();paint()},
         ask:()=>{stop();s.mode='question';run(d.questions.empty.counts[0].text,'Example question')}});
       region.scrollTop=0;return
     }
     if(review==='request'){
       Object.assign(s,{current:d.commands[4],mode:'command',morph:true,tagger:'context',frame:null,retrieval:'counts',answers:[],brief:null})
     }else{
       const method=review==='tfidf'?'tfidf':'counts',id=review==='withhold'||review==='why'?2:0;
       s.mode='question';s.frame=d.review;s.retrieval=method;
       s.current=d.questions.atto[method][id]
     }
   }
   paint();
   const work=slide.querySelector('.ss-work'),mark=slide.querySelector('[data-lift]');
   if(review==='rank'||review==='tfidf'||review==='why'){
     const c=s.current,won=c.ranking[0];
     work.innerHTML=`<div class="rankTake60">
       <small>${c.method==='counts'?'Counts':'TF-IDF'} · cosine similarity · three highest of twelve</small>
       <p>${safe(c.text)}</p>
       ${c.ranking.map((r,j)=>`<div class="oneRank60"><span>${safe(r.field)}</span><div><i style="width:${r.score*100}%"></i></div><strong>${fmt(r.score,4)}</strong></div>`).join('')}
       <small>Shared with the top passage · ${won.words.map(safe).join(' · ')||'none'}</small>
       <div class="rankAnswer60 ${c.key?'':'held60'}"><b>${c.key?'Verified value':'Answer withheld'}</b>${safe(c.answer||c.reason)}</div>
       <button type="button" data-do="returnlab">Open this question ↗</button>
       </div>`;
     if(!s.reduced)for(const bar of work.querySelectorAll('.oneRank60 i'))bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:460,easing:'cubic-bezier(.2,.65,.25,1)'})
   }
   if(!s.reduced){
      if(mark&&from){
        const now=mark.getBoundingClientRect();
        mark.animate([{transform:'translate('+(from.x-now.x)+'px,'+(from.y-now.y)+'px)'},{transform:'none'}],{duration:550,easing:'cubic-bezier(.2,.78,.22,1)'})
      }else if(work)work.animate([{opacity:.68,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'})
   }
 }
 const story=guided({course,chapters:lessons,apply:demonstrate,halt:()=>stop(),reduced:()=>s.reduced});
 function updateClock(){
   const tail=following(s.index);
   const left=running?Math.max(0,Math.ceil((deadline-performance.now())/1000))+tail:0;
   by('readout').textContent=(running?left+'s · ':'')+(s.photo?'Recorded evidence':lessons[s.index].stage);
   by('play').setAttribute('aria-label',running?'Pause timed talk':'Play timed talk');
   by('play').title=running?'Pause (Space)':'Play the five-minute talk (Space)';
   const control=by('play');
   control.textContent=running?left+'s':finished?'↻':'▶︎';
   if(solo&&!s.photo){
     const action=running?'Pause':remaining?'Resume':finished?'Repeat':'Time';
     control.title=action+' this speaker · '+fullTurn(s.index)+'s (Space)';
     control.setAttribute('aria-label',control.title);
     if(!running)by('readout').textContent=finished?'Time up · repeat or advance':'Solo · '+(Math.ceil(remaining/1000||lessons[s.index].seconds)+tail)+'s'
   }
 }
 function stop(resume=true){
   if(running)remaining=resume?Math.max(1,deadline-performance.now()):0;
   if(!resume){remaining=0;finished=false}
   running=false;clearTimeout(timer);clearInterval(progressTimer);story?.pause();
   if(s.index>=0)updateClock()
 }
 function play(advance=false){
   if(s.photo)return;
   if(running){stop();return}
   if(!advance&&finished)go(solo?(lessons[s.index].turnStart??s.index):0);
   finished=false;
   running=true;
   const time=remaining||lessons[s.index].seconds*1000;
   deadline=(advance?deadline:performance.now())+time;remaining=0;updateClock();
   const tick=()=>{updateClock();story?.visit(s.index,lessons[s.index].seconds*1000-(deadline-performance.now()))};
   tick();progressTimer=setInterval(tick,400);
   timer=setTimeout(()=>{
     stop(false);
     if(s.index<last&&(!solo||sameSpeaker(s.index,s.index+1))){go(s.index+1);play(true)}
     else{finished=true;updateClock();announce('Time up. Repeat or advance when ready.')}
   },Math.max(0,deadline-performance.now()))
 }
 function paint(changed=false){
   desk.sync(s.index,s.index,null);
   const row=lessons[s.index],i=s.index;
   by('back').disabled=i===0&&!s.photo;by('next').disabled=i===last;
   by('play').disabled=s.photo;
   const turn=row.turn??i;
   by('count').textContent=two(turn+1)+' / '+two(turns.length);
   by('count').setAttribute('aria-label','Choose a speaker · '+(turn+1)+' of '+turns.length);
   // There are two experiments within the first minute. Preserve that visible change.
   const portion=language?lessons.slice(0,i+1).reduce((n,x)=>n+x.seconds,0)/300:(i+1)/lessons.length;
   document.querySelector('#tape span').style.width=portion*100+'%';
   updateClock();
   region.classList.toggle('ss-photo',s.photo);
   region.dataset.index=String(i);environment61(i);
   region.dataset.course=course;
   if(s.photo)return;
   const display=language&&i===0&&s.firstPair?contrastOpening(d,s):language?buildLanguage(d,s,i):buildNetwork(d,s,i);
   if(language&&i===0&&!s.firstPair)display.controls+=press('single','One action ↩');
   if(language&&i===3)display.controls+=press('contrast','Compare 36 pairs');
   if(language&&!offline&&i===2)display.controls+=press('listen','Inside attention ↗');
   if(language&&!offline&&i===last&&['127.0.0.1','localhost'].includes(location.hostname)&&!document.documentElement.hasAttribute('data-static60'))display.controls+=press('claim','Test a claim ↗');
   if(language&&!offline&&i===last&&s.current){
      if(s.mode==='command')display.controls+=press('listen','Inside attention ↗');
      else display.controls+=press('retrieve','Trace similarity ↗')
   }
   if(!language&&i===0)display.controls+=press('briefing','Project in 60 seconds');
   region.classList.toggle('c59-start',language&&i===0&&s.firstPair);
   const old=slide.contains(document.activeElement)?document.activeElement:null;
   const attribute=old?['do','range','lab','net'].find(v=>v in old.dataset):null;
   const previous=region.scrollTop;
   slide.innerHTML=`<div class="ss-copy">
     <p class="ss-kicker">${course} <span>·</span> ${safe(row.stage)}${language&&turn===0?' · '+(i+1)+'/2':''}</p>
     <h1 id="ss-title" aria-live="polite">${display.title.replace(/ *<br>/g,' <br>')}</h1>
     <p class="ss-intro">${safe(display.intro||row.copy)}</p>
     <div class="ss-buttons">${display.controls}</div>
    </div><div class="ss-work" aria-label="Interactive evidence" role="group">${display.content}</div>`;
   if(language&&i===last&&s.mode==='command'&&!offline&&s.current&&!s.busy){
     const holder=region.querySelector('.ss-result'),c=s.current;
     if(holder){
       if(c.status==='clarify')offerEdit(holder,c.text,next=>run(next,'Typed input',c.text));
       showEdit(holder,s.previousText)
     }
   }
   if(language&&i===last&&s.mode==='question'&&!s.busy&&s.fieldHold?.seq===request){
     const holder=region.querySelector('.ss-result'),hold=s.fieldHold;
     if(holder)bindField(holder,{key:hold.key,text:hold.text,reveal:hold.accept,decline:()=>{s.fieldHold=null;s.error='Withheld by reviewer. No answer added to the log.';paint()}})
   }
   if(changed){
     region.scrollTop=0;
     if(!s.reduced){
       const dir=changed===-1?-1:1;
       for(const [j,el] of [...slide.children].entries())el.animate([{opacity:0,transform:'translateY('+(dir*(14+j*15))+'px)'},{opacity:1,transform:'none'}],{duration:440+j*160,easing:'cubic-bezier(.18,.78,.2,1)'});
     }
   }else{
     if(attribute)slide.querySelector('[data-'+attribute+'="'+old.dataset[attribute]+'"]')?.focus({preventScroll:true});
     region.scrollTop=previous
   }
 }
 function go(n,snap=true){
   const j=Math.max(0,Math.min(n,last)),old=s.index;
   if(j===old&&!s.photo)return;
   stop(false);++request;s.busy=false;
   if(panel){panel.dispose();panel=null}
   s.photo=false;s.index=j;
   paint(old>j?-1:1);address();
   if(snap)align()
 }
 function align(){
    if(s.index>=0)window.scrollTo({top:s.index*track.firstElementChild.getBoundingClientRect().height,behavior:'instant'})
 }
 function sheet(title,body,which=''){
   stop();sheetKey=which;by('sheetTag').textContent=title;
   const pos=drawer.open&&drawer.dataset.page===which?drawer.scrollTop:0;
   drawer.dataset.page=which;
   const focus=paper.contains(document.activeElement)?document.activeElement:null;
   paper.replaceChildren();
   if(typeof body==='function')body(paper);else paper.innerHTML=body;
   if(!drawer.open){drawer.showModal();by('close').focus({preventScroll:true})}
   else if(focus?.dataset.range)paper.querySelector('[data-range="'+focus.dataset.range+'"]')?.focus({preventScroll:true});
   else if(focus?.dataset.do)paper.querySelector('[data-do="'+focus.dataset.do+'"]')?.focus({preventScroll:true});
   drawer.scrollTop=pos
 }
 function close(){if(drawer.open)drawer.close();sheetKey=''}
 function show(k){
   const q=lessons[s.index],student=desk.lookup(q.slot)||q.short;
   if(k==='contrast'&&language){sheet('AIE241  /  Controlled comparison',contrastSheet(d,s),k);return}
   if(k==='briefing'&&!language){
     const z=d.nn.selected, n=z.confusion.flat().reduce((a,b)=>a+b,0);
     const ok=z.confusion.reduce((a,line,i)=>a+line[i],0);
     sheet('AIE231  /  Proposed study',`<h2 id="sheetTitle">Can four distances<br><em>predict a turn?</em></h2>
      <p>Imagine a robot driving beside a wall. Every record gives its front, left, right and rear distances in metres, plus its recorded direction. The task is to predict the recorded behaviour from those four values.</p>
      <p><b>Navigation candidate.</b> Forest Cover is a separate assignment. This experiment uses logged data. There is no camera input, water test, motor command or claim that the recorded move was safe.</p>
      <h3>What the students can demonstrate</h3>
      <p>We keep the order of 5,456 UCI records. The first 3,273 supply both training and normalization. We select from four configurations using 1,091 validation examples. The last ${n.toLocaleString('en-US')} are reserved for testing.</p>
      <p>The network maps four inputs through ${z.hidden} ReLU units to four Softmax outputs. Its 96 weights and 16 biases are learned by backpropagation with momentum. The lowest validation loss selected epoch ${z.epoch}.</p>
      <h3>${ok.toLocaleString('en-US')} correct · ${n-ok} errors</h3>
      <p>The file has no header. On line 5,065, the model prefers forward at 72.78%. The log says sharp right. Holding the other three values fixed and changing 0.900 to 0.890 m flips the prediction. The edited input has no recorded label. The parameters stay fixed.</p>
      <p>The historical script hash differs from today’s NN/main.py. The replay checks weights and validation results for all 380 saved epochs.</p>
      <div class="tools">${press('go-2','Trace one prediction')}${press('go-3','Show a training update')}${press('go-5','Inspect the error')}</div>
      <p class="meta">Freire, Veloso &amp; Barreto (2009), UCI Wall-Following Robot Navigation Data. AIE231 pp. 989–990, 1095–1099, 1159–1162, 1334–1482, 1506–1507, 1574–1576 and 1605–1606. NN/main.py · load, forward, train, metrics and heldout_trace.</p>`,k);return
   }
   if(k==='menu'){
     const study='?present='+course+'&edition=study';
     sheet(course+'  /  '+(language?'Inspection language':'Navigation candidate'),`<h2 id="sheetTitle">Choose a <em>chapter.</em></h2>
      <p class="meta">${language?'Five speakers · one minute each. The first minute includes two examples.':'Five minutes for the core.'} Each speaker should be able to defend the full pipeline.</p>
      <div class="ss-contents">${turns.map((row,n)=>`<button type="button" data-do="go-${row.i}" ${sameSpeaker(row.i,s.index)?'aria-current="step"':''}><span>${two(n+1)}</span><strong>${safe(desk.lookup(row.slot)||row.short)}</strong><bdi>${safe(language&&n===0?'Negation in English and Egyptian Arabic':row.name)}</bdi><span>${fullTurn(row.i)}s</span></button>`).join('')}</div>
      ${language?'<div class="tools">'+press('go-1','0:27 · Egyptian example')+'</div>':''}
      <div class="tools">
       ${language?press('contrast','Compare 36 pairs'):press('briefing','Project brief')}${press('notes','Notes · T')}${press('speaker','Presenters · P')}${press('proof','Code · E')}${press('quiet',s.reduced?'Enable motion':'Reduce motion')}${press('reset','Reset this chapter')}</div>
      ${language?'<div class="tools">'+press('lab','Request lab')+press('frame','Inspect tile scores')+'</div>':''}
      ${offline?'<p>Offline replay. New inputs require studio.py.</p>':`<p><a href="${study}">Earlier ${language?15:10}-stop study ↗</a> · <a href="./?edition=full">35-stop journey ↗</a> · <a href="./DEFENSE.html">All presenters ↗</a>${language?' · <a href="./REPORT.html">Technical report ↗</a>':''}</p>`}
      <p class="meta">Use arrow keys, scroll or swipe. ${solo?'Space times one speaker.':'Space starts the timed run.'} Esc returns to the scene. The five-minute duration is a rehearsal target.</p>`,k);
     return
   }
   if(k==='speaker'){sheet('Presenters  /  '+course,host=>desk.editor(host,i=>{close();go(i)}),k);return}
   if(k==='notes'){
     const next=lessons[s.index+1];
     sheet('Evidence  /  '+q.seconds+' s',`<h2 id="sheetTitle">${safe(student)} <em>· ${safe(q.short)}</em></h2>
       <p>${safe(q.copy)}</p><h3>Experimental record</h3><p>${safe(q.data)}</p>
       <details><summary>${safe(q.ask)}</summary><p>${safe(q.answer)}</p></details>
       <p class="meta">${safe(d.citations[course])} · pp. ${safe(q.pages)}</p>
       ${next?'<h3>'+(next.slot===q.slot?'Continue · same speaker':'Next · '+safe(desk.lookup(next.slot)||next.short))+'</h3><p>'+safe(next.name)+'</p>':''}
       ${press('proof','Find it in the code')} · <a href="./DEFENSE.html">All presenters ↗</a>`,k);
     return
   }

   if(k==='proof'){
     const example=s.photo?'<p>Engineering bridge · NLP/readback/fixture.json · recorded scores from the original RGB input. DIP describes the frame separately. The four-sensor course candidate is independent. There is no hardware control.</p>':'';
     sheet('Evidence  /  '+course,`<h2 id="sheetTitle">${safe(q.name)}</h2>${example}
       ${language&&s.index===0?press('contrast','See the 36-pair results'):''}
       <p>${safe(q.data)}</p><p class="meta">${safe(d.citations[course])} · pp. ${safe(q.pages)}</p>
       <h3>${safe(q.ask)}</h3><p>${safe(q.answer)}</p>
       <h3>${program.path}</h3>
       ${q.functions.map(f=>{
        const z=program.functions[f];return `<details><summary>${safe(f)} · lines ${z.start}–${z.end}</summary><pre dir="ltr">${safe(z.code)}</pre></details>`
       }).join('')}
       <p class="meta ss-hash">Source SHA-256 · ${program.sha256}</p>${press('notes','Open the scientific record')}`,k);
     return
   }
   const body=language?languageSheet(k,d,s):networkSheet(k,d,s);
   if(body)sheet(q.short+' / '+course,body,k)
 }
 function openPhoto(){
   if(!language)return;
   announce('');
   close();stop(false);if(s.index!==last||s.photo)go(last);
   ++request;s.busy=false;s.photo=true;paint();address();region.scrollTop=0;
   panel=framePanel(slide,{offline,replay:d.review,initial:s.frame,onChange:record=>{
     if(record?.digest!==s.frame?.digest)s.answers=[];
     s.frame=record;
     if(s.mode==='question'){s.current=null;s.error='';s.typed='';s.provenance=''}
   },back:()=>go(last),ask:()=>{go(last);s.mode='question';run(d.questions.empty.counts[0].text,'Example question')}});
   if(s.brief){
     const h=slide.querySelector('.fr-words h2');
     h.textContent='What can we verify?';
     const p=document.createElement('p');p.className='ss-brief';p.dir='auto';
     p.textContent=s.brief.request.text;h.after(p);
   }
 }
 async function run(text,provenance,prior=null){
   s.previousText=prior;
   announce('');
   const ask=s.mode==='question',seq=++request;
   if(!ask){s.brief=null;s.answers=[]}
   s.fieldHold=null;s.error='';s.busy=true;s.typed=text;s.current=null;s.confirmed=false;s.liveunit=s.livehead=0;
   s.provenance=provenance;paint();
   try{
     let result;
     if(offline){
       const rows=ask?d.questions[s.frame?'atto':'empty'][s.retrieval]:s.morph?d.commands:d.plain;
       const chosen=rows.find(c=>c.text===text);
       if(!chosen)throw Error('The offline edition contains stored examples only.');
       result=chosen;
       if(!ask){
         // No gate replay for a different tagger. Display its own stored tags only.
         if(s.tagger!==chosen.method)result={...chosen,method:s.tagger,actions:chosen.passes[s.tagger].actions,questions:['Comparison tags only. Live review checks need the local host.'],status:'clarify'};
       }
     }else{
       result=await post(s.mode,ask?{text,receipt:!!s.frame,method:s.retrieval}:{text,morph:s.morph,method:s.tagger});
     }
     if(seq===request){
       const accept=()=>{
        if(seq!==request)return;
       s.fieldHold=null;s.current=result;
       if(ask&&s.frame){
         const entry={question:result,origin:sourceLabel57(d,s),context:s.frame.digest};
         s.answers=[...s.answers.filter(a=>a.question.text!==result.text||a.question.method!==result.method),entry].slice(-4)
       }
        if(!s.busy)paint()
       };
       if(ask&&provenance==='Typed input'&&result.answer&&!explicit(result.key,text)){
         s.fieldHold={seq,key:result.key,text,accept}
       }else accept()
     }
   }catch(e){
     if(seq===request){s.error=e.message;if(e.status===410){s.frame=null;s.answers=[]}}
   }finally{if(seq===request){s.busy=false;paint()}}
 }
 function example(index){
    const ask=s.mode==='question',list=ask?d.questions.empty.counts:d.commands;
    run(list[index].text,ask?'Example question':d.failures.some(f=>f.text===list[index].text)?'Recorded test case':'Authored example')
 }
 function useMode(m){
    if(m===s.mode&&s.current)return;
    s.mode=m;
    if(m==='command'&&s.brief){
      ++request;s.busy=false;s.error='';s.current=s.brief.request;s.confirmed=true;
      s.typed=s.current.text;s.provenance=s.brief.provenance;paint();return
    }
    example(m==='question'?s.frame?0:3:4)
 }
 function refill(){
   const value=by('ss-input')?.querySelector('textarea')?.value;
   if(value?.trim())run(value,s.provenance||'Typed input');
   else paint()
 }
 function change(index,name,sheetType=''){
    const cap={param:111,iter:language?0:d.nn.states.length-1,attention:language?d.attention.length-1:0};
    const field=name==='attention'?'epoch':name;
    s[field]=Math.max(0,Math.min(cap[name],index));
    if(sheetType)show(sheetType);else paint()
 }
 function moveWord(){
    const boxes=new Map([...slide.querySelectorAll('[data-word]')].map(el=>[el.dataset.word,el.getBoundingClientRect()]));
    s.rev=1-s.rev;paint();
    if(s.reduced)return;
    // The position of the two verbs changes, their observed bag of words does not.
    for(const el of slide.querySelectorAll('[data-word]')){
      const old=boxes.get(el.dataset.word),to=el.getBoundingClientRect();
      if(el.dataset.word==='the')continue;
      el.animate([{transform:'translate('+(old.left-to.left)+'px,'+(old.top-to.top)+'px)'},{transform:'none'}],
        {duration:590,easing:'cubic-bezier(.2,.7,.18,1)'})
    }
 }
 function handle(op){
   stop();
   const [kind,val]=op.split('-'),t=Number(val);
   if(kind==='go'){close();go(t);return}
   if(kind==='returnlab'){paint();slide.querySelector('#ss-input textarea')?.focus({preventScroll:true});return}
   if(language){
     if(kind==='claim'&&stageUI){stageUI.open('photo',{claim:true});return}
     if(kind==='listen'&&stageUI){
       const current=s.index===2?d.commands[3]:s.current;
       if(current?.kind==='command')stageUI.open(kind,{command:current,unit:s.index===2?s.unit:s.liveunit,head:s.index===2?s.head:s.livehead});
       return
     }
     if(kind==='retrieve'&&stageUI){
       if(s.current?.kind==='question')stageUI.open(kind,{question:s.current,receipt:!!s.frame});
       return
     }
     if(kind==='shiftword'){
       const old=slide.querySelector('[data-lift]')?.getBoundingClientRect();
       s.pairSide=1-s.pairSide;paint();
       const mark=slide.querySelector('[data-lift]'),now=mark?.getBoundingClientRect();
       if(!s.reduced&&old&&now)mark.animate([{transform:'translate('+(old.x-now.x)+'px,'+(old.y-now.y)+'px)'},{transform:'translate(0,0)'}],{duration:540,easing:'cubic-bezier(.22,.85,.22,1)'});
       return
     }
     if(kind==='twoparts'||kind==='single'){
       close();s.firstPair=kind==='single';s.rev=0;s.pairSide=0;
       if(s.index||s.photo)go(0);else paint(1);
       slide.querySelector('.ss-buttons button')?.focus({preventScroll:true});return
     }
     if(['pairback','pairnext','firstpair','fit','pos'].includes(kind)){
       if(kind==='fit')s.fit=val==='original'?'original':'paired';
       if(kind==='pos')s.zero=val==='0';
       if(kind==='firstpair')Object.assign(s,{fit:'paired',zero:false,pHead:0,pairIndex:0});
       if(kind==='pairnext'||kind==='pairback')s.pairIndex=(s.pairIndex+(kind==='pairnext'?1:35))%36;
       show('contrast');return
     }
     if(kind==='exportcomparison'){
       const p=d.contrast.pairs[s.pairIndex];
       downloadTrace({source:'AIE241 CP59 raw classifier replay',lock:d.contrast.lock,labels:d.contrast.labels,
         pair:p,position:d.positions.pairs[p.id]??null,motor_output:false},'comparison-'+(p?.id||'example'));
       return
     }
   }
   if(kind==='frame'){openPhoto();return}
   if(kind==='lab'){close();go(last);return}
   if(kind==='reset'){
      close();const i=s.index;
      if(i===0){s.rev=0;s.guess=-1;Object.assign(s,{pairSide:0,pairIndex:0,fit:'paired',firstPair:language,zero:false,pHead:0})}
      if(i===1){s.parts=1;s.cue=false;s.axis=0}
      if(i===2){s.method='context';s.unit=0;s.head=0;if(language)s.epoch=d.validation.split.epoch-1;s.hid=6;s.out=0}
      if(i===3){s.fail=3;s.param=0}
      if(i===4){if(!language)s.iter=d.nn.selected.epoch-1;s.corpus=d.corpus?.[0];s.corpusMethod='context'}
      if(i===last){
        if(s.photo)go(last);

        Object.assign(s,{sensor:d.nn?.readings[0],sample:0,frame:null,tagger:'context',morph:true,retrieval:d.qa?.choice,confirmed:false,brief:null,answers:[],current:null});
        if(language){useMode('command');return}
      }
      paint();return
   }
   if(kind==='quiet'){
     s.reduced=!s.reduced;document.documentElement.classList.toggle('ss-quiet',s.reduced);show('menu');return
   }
   if(kind==='reverse'){moveWord();return}
   if(['parts','unit','head','axis','guess'].includes(kind)){s[kind]=t;paint();return}
   if(kind==='cue'){s.cue=!s.cue;paint();return}
   if(kind==='inspect'){s.unit=s.unit===0?6:0;paint();return}
   if(kind==='method'){s.method=val;paint();return}
   if(kind==='liveunit'||kind==='livehead'){s[kind]=t;show('readtrace');return}
   if(kind==='miss'){s.fail=(s.fail+1)%d.failures.length;paint();return}
   if(kind==='error'){s.fail=t;close();paint();return}
   if(kind==='corpus'){s.corpus=d.corpus[s.corpus.index===43?1:0];paint();return}
   if(kind==='corpusmethod'){s.corpusMethod=val;paint();return}
   if(kind==='mode'){useMode(val);return}
   if(kind==='retrieval'){s.retrieval=val;refill();return}
    if(kind==='save'){if(s.current)downloadTrace({...s.current,original_before_edit:s.previousText||null,display_source:sourceLabel57(d,s),reviewed_in_browser:s.confirmed,photo_digest:s.frame?.digest||null,delivery:offline?'recorded':'browser'},'inspection-'+s.current.kind);return}
   if(kind==='confirm'&&s.current?.kind==='command'&&!s.current.questions.length){
     s.confirmed=true;s.answers=[];
     s.brief={request:s.current,origin:sourceLabel57(d,s),provenance:s.provenance};
     paint();announce('Reading reviewed locally. Motors remain off.');show('record');return
   }
   if(kind==='casefile'){downloadTrace(caseFile57(s),'inspection-review');return}
   if(kind==='askframe'){close();useMode('question');return}
   if(kind==='resetbrief'){close();handle('reset');return}
   if(kind==='askcase'||kind==='askcrack'){example(kind==='askcrack'?2:6);return}
   if(kind==='scalar'&&Number.isInteger(t)&&t>=0&&t<112&&!language){change(t,'param');return}
   if(kind==='best'){change(d.nn.selected.epoch-1,'iter');return}
   if(kind==='angle61'){s.angle61=s.angle61<0?.38:-.38;paint();return}
   if(kind==='sensor'){s.sample=t;s.sensor=d.nn.readings[t];paint();return}
   if(kind==='savenn'){downloadTrace(sheetKey==='probabilities'?d.nn.readings[0]:s.sensor,'navigation-trace');return}
   if(kind==='bestattention'){change(d.validation.split.epoch-1,'attention','curve');return}
   if(['attention','param','iter'].includes(kind)){
      change(s[kind==='attention'?'epoch':kind]+(val==='back'?-1:1),kind,kind==='attention'?'curve':'');return
   }
   show(kind)
 }
 function click(e){
   if(!language&&s.index===2&&!s.photo){
     const el=e.target.closest('[data-node61],[data-wire61],[data-port61]');
     if(el){stop();for(const [key,m]of [['node61','hid'],['wire61','axis'],['port61','out']]){
       if(el.dataset[key]!=null)s[m]=Number(el.dataset[key])
     }paint();return}
   }
   const b=e.target.closest('[data-do]');if(b&&!b.disabled){e.preventDefault();handle(b.dataset.do)}
 }
 slide.addEventListener('click',click);
 paper.addEventListener('click',click);
 function input(e){
   const el=e.target,range=el.dataset.range;
   if(range){
     stop();
     // Keep pointer capture while dragging. Update only the chart and numbers.
     const value=Number(el.value),key=range==='attention'?'epoch':range;
     s[key]=value;
     const temp=document.createElement('div');
     temp.innerHTML=range==='attention'?languageSheet('curve',d,s):buildNetwork(d,s,s.index).content;
     const here=range==='attention'?paper:slide.querySelector('.ss-work');
     const current=here.querySelector('.ss-scrub'),next=temp.querySelector('.ss-scrub');
     if(!current||!next)return;
     for(let n=0;n<here.children.length;n++){
       const old=here.children[n],replacement=temp.children[n];
       if(old!==current&&replacement)old.replaceWith(replacement.cloneNode(true))
     }
     [...current.querySelectorAll('button')].forEach((b,i)=>b.disabled=next.querySelectorAll('button')[i].disabled);
     return
   }
   if(el.closest('#ss-input')&&el.tagName==='TEXTAREA'){
     stop();announce('');
     ++request;s.current=null;s.busy=false;s.error='';s.typed=el.value;s.confirmed=false;s.provenance='Typed input';
      if(s.mode==='command'){s.brief=null;s.answers=[]}
     const submit=by('ss-input').querySelector('button');
     submit.disabled=false;submit.textContent=s.mode==='question'?'Ask':'Read';
     slide.querySelector('[data-do="record"]')?.toggleAttribute('hidden',!s.brief&&!s.frame);
     slide.querySelector('.ss-result').textContent='Submit to calculate this input.';
     slide.querySelector('.ss-footstatus span').textContent='Typed input'+(s.frame?' · Image '+s.frame.digest.slice(0,8):'');
   }
 }
 slide.addEventListener('input',input);paper.addEventListener('input',input);
 paper.addEventListener('change',e=>{
   const op=e.target.dataset.review;if(!op||!language||sheetKey!=='contrast')return;
   s[op==='pair'?'pairIndex':'pHead']=Number(e.target.value);show('contrast');
   paper.querySelector('[data-review="'+op+'"]')?.focus({preventScroll:true})
 });
 slide.addEventListener('change',e=>{
   const el=e.target;stop();
   if(el.dataset.lab==='example'&&el.value!==''){example(Number(el.value));return}
   if(el.dataset.lab==='tagger'){s.tagger=el.value;refill();return}
   if(el.dataset.lab==='morph'){s.morph=el.checked;refill();return}
   if(el.dataset.net){s[el.dataset.net==='hidden'?'hid':el.dataset.net==='input'?'axis':'out']=Number(el.value);paint()}
 });
 slide.addEventListener('submit',e=>{
   if(e.target.id!=='ss-input')return;
   e.preventDefault();stop();
   if(!s.busy)run(e.target.querySelector('textarea').value.replace(/[\r\n]+/g,' '),s.provenance||'Typed input')
 });
 paper.addEventListener('submit',async e=>{
   if(!['ss-huric','ss-sensors','ss-row'].includes(e.target.id))return;
   e.preventDefault();const form=e.target,kind=form.id,corpus=kind==='ss-huric';
   const values=[...form.querySelectorAll('input')].map(input=>input.valueAsNumber);
   const submit=form.querySelector('button');submit.disabled=true;
   try{
     const data=await post(corpus?'corpus':'sensor',kind==='ss-sensors'?{raw:values}:{index:values[0]});
     if(!drawer.open||!form.isConnected)return;
     if(corpus)s.corpus=data;else{s.sample=-1;s.sensor=data}
     close();paint()
   }catch(err){
     if(form.isConnected){by(corpus?'ss-huric-error':'ss-input-error').textContent=err.message;submit.disabled=false}
   }
 });
 by('close').onclick=close;by('count').onclick=by('list').onclick=()=>show('menu');
 by('proof').onclick=()=>show('proof');notes.onclick=()=>show('notes');desk.button.onclick=()=>show('speaker');
 drawer.addEventListener('click',e=>{if(e.target===drawer){
    const b=drawer.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
 }});
 by('play').onclick=()=>play();
 function shift(delta){
   if(s.photo){go(last);return}
   go(s.index+delta)
 }
 by('back').onclick=()=>shift(-1);by('next').onclick=()=>shift(1);
 document.addEventListener('keydown',e=>{
   if(e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||drawer.open||by('theatre60')?.open)return;
   if(e.key==='Escape'&&s.photo){go(last);return}
   if(e.target.matches('#ss-input textarea')&&e.key==='Enter'&&!e.isComposing){
     e.preventDefault();by('ss-input').requestSubmit();return
   }
   if(e.target.closest('input,select,textarea,form,[contenteditable=true]'))return;
   let k=e.key.toLowerCase();const next=['arrowdown','arrowright','pagedown'],prev=['arrowup','arrowleft','pageup'];
   if(next.includes(k)||prev.includes(k))shift(next.includes(k)?1:-1);
   else if(k==='home')go(0);else if(k==='end')go(last);
   else if(k===' '&&!e.target.closest('button,a,summary'))play();
   else if('pmte'.includes(k)&&k.length===1)show(({p:'speaker',m:'menu',t:'notes',e:'proof'})[k]);
   else if(k==='c')show(language?'contrast':'briefing');
   else if(k==='l'&&language)go(last);
   else if(k==='f'&&language)openPhoto();
   else return;
   e.preventDefault()
 });
 // The sticky stage has one native scroll interval per speaker. Inner material
 // scrolls first if a small viewport cannot fit it. No synthetic wheel easing.
 let pending=false;
 window.addEventListener('scroll',()=>{
   if(pending||drawer.open)return;pending=true;
   requestAnimationFrame(()=>{
    pending=false;const size=track.firstElementChild.getBoundingClientRect().height;
    if(!size||drawer.open)return;
    const i=Math.round(window.scrollY/size);
    if(i!==s.index)go(i,false)
   })
 },{passive:true});
 let finger;
 region.addEventListener('touchstart',e=>{
   finger=e.touches.length===1&&!e.target.closest('button,select,form,input,.ss-heat,.ss-tokens,.fr-mat')?e.touches[0]:null
 },{passive:true});
 region.addEventListener('touchend',e=>{
   if(!finger)return;const f=e.changedTouches[0],dx=f.clientX-finger.clientX,dy=f.clientY-finger.clientY;
   if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.6)shift(dx<0?1:-1);
   finger=null
 },{passive:true});
 window.addEventListener('resize',align);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)stop()});
 window.addEventListener('hashchange',()=>{desk.receive();go(cue())});
 media.addEventListener('change',e=>{s.reduced=e.matches;document.documentElement.classList.toggle('ss-quiet',s.reduced)});
 if('scrollRestoration'in history)history.scrollRestoration='manual';
 go(cue());
 if(!offline)stageUI=stage({course,desk,chapters:lessons,pause:()=>stop(),notes,getIndex:()=>s.index,go});
 if(language&&query.get('view')==='frame')openPhoto();
 if(query.get('check')==='pairs'&&language)show('contrast');
 if(query.get('check')==='brief'&&!language)show('briefing');
 document.addEventListener('pause61',()=>stop());
 by('loading').hidden=true;document.fonts.ready.then(align);
 story?.play(()=>play())
}
