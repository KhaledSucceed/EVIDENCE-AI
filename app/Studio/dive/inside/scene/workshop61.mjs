/* One director, one canvas. This instrument borrows the existing station rig.
   It can read the retained benchmark but cannot open a device. */
import {timing,readings} from './station-data61.mjs';
const by=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const titles=['Rover','Lens','Boards','Evidence'];
const rail=['Source','Process','Result'];
const hold='Engineering illustration · motors off';
const choices=(items,property,current,title)=>`<div class="choices-bay" role="group" aria-label="${title}">${items.map((t,i)=>`<button type="button" data-${property}="${i}" aria-pressed="${i===current}">${t}</button>`).join('')}</div>`;
const example=(id,text)=>`<button type="button" data-exercise61="${id}" class="start-bay">${text} ↗</button>`;
function graph(rec){
 const extent=Math.max(...rec.rows.map(x=>x.net));
 const base=Math.min(...rec.rows.map(x=>x.net));
 const at=n=>6+428*n/299,y=k=>64-58*(k-base)/(extent-base||1);
 const traces=[0,1,2,3].map(k=>`<polyline fill="none" stroke="${k===0||k===2?'#97f2d5':'#efc486'}" stroke-width="1.4" points="${rec.rows.slice(k*75,k*75+75).map((r,i)=>at(i+75*k).toFixed(2)+','+y(r.net).toFixed(2)).join(' ')}"/>`);
 return `<div class="clock-bay"><svg id="plot-bay" viewBox="0 0 440 70" aria-label="300 measured inference times in four runs, in acquisition order. Use the slider to inspect each value."><path d="M6 64h428M6 6h428" stroke="#ffffff29"/>${traces.join('')}<circle id="sample-bay" r="4.25" fill="#fff" stroke="#001820" data-base="${base}" data-range="${extent-base||1}"/></svg>
 <div class="limits-bay"><span>${(base/1e6).toFixed(2)}–${(extent/1e6).toFixed(2)} ms</span><span>Four runs × 75</span></div>
 <input aria-label="Measured call" id="call-bay" type="range" min="0" max="299" value="0"><output id="this-bay"></output></div>`
}
export function workshop({cinema,motion,settings,exit}){
 const shell=document.createElement('dialog');
 shell.id='station61';shell.setAttribute('aria-labelledby','caption-bay');
 shell.innerHTML=`<header><b><img src="./seal.svg" width="30" height="30" alt=""> <span>INSPECTION &nbsp; / &nbsp; <em id="caption-bay">On the bench</em></span></b><span id="operator-bay" dir="auto"></span><button type="button" aria-label="Return to presentation" id="close-bay">Back ×</button></header>
 <div class="hull-bay"><div class="media-bay">
 <div class="box-bay" id="bay61" aria-label="Illustration of the rover on a dry bench. Drag or use arrow keys to change the view." tabindex="0"><img class="sub-bay" src="./app/Studio/dive/inside/scene/art/rover.webp" alt="Concept rover" hidden><div class="pins-bay"></div></div>
 <div id="bench-adjust"><label>Orbit<input id="orbit-bay" type="range" min="-180" max="180" value="0"></label><label>Height<input id="angle-bay" type="range" min="-18" max="36" value="0"></label><label>Separate<input id="lift-bay" type="range" min="0" max="100" value="74"></label><button type="button" id="reset-bay" aria-label="Reset the 3D view">Reset</button></div>
 </div><article class="read-bay"><div id="modes-bay"></div><div id="facts-bay"></div></article></div>
 <footer><span id="plate-caption">${hold}</span><span id="access-bay">Drag to turn &nbsp; · &nbsp; 1–4 switch view &nbsp; · &nbsp; Esc to return</span><span>motor_output = false</span></footer>`;
 document.body.append(shell);
 const box=by('bay61'),pins=box.querySelector('.pins-bay'),facts=by('facts-bay');
 const inputs={orbit:by('orbit-bay'),height:by('angle-bay'),lift:by('lift-bay')};
 const ctl={mode:0,motion:false,orbit:0,height:0,lift:74,trace:null,annotate};
 let stamps,source,call=0,branch=0,step=0,condition=0,clock=0,prev=0,dirty=true;
 let noGraphic=false,trigger,controller,rect,down=null,failed={},pending={};
 const frame=()=>{dirty=true;rect=null};
 const resize=new ResizeObserver(frame);
 function annotate(state){
    const points=state.pins.filter(([,x,y])=>x>=34&&y>=17&&x<ctl.box.w-26&&y<ctl.box.h-19);
    const names=points.map(v=>v[0]).join(' ');
    if(names!==pins.dataset.labels){
     pins.dataset.labels=names;
     pins.innerHTML=points.map(([name])=>{
       const trace=rail.indexOf(name),jump=({Optics:1,Electronics:2})[name];
       return trace<0&&!jump?`<span>${name}</span>`:`<button type="button" ${trace>=0?'data-slice61="'+trace+'"':'data-panel61="'+jump+'"'}>${name} ↗</button>`
     }).join('')
    }
    for(let i=0;i<points.length;i++){
       const [,x,y]=points[i],el=pins.children[i];
       el.style.left=clamp(x,55,ctl.box.w-55)+'px';
       el.style.top=clamp(y-16,13,ctl.box.h-14)+'px'
    }
 }
 function fallback(){
   noGraphic=true;shell.classList.add('read61');pins.replaceChildren();
   box.querySelector('img').hidden=false;box.tabIndex=-1;
   by('plate-caption').textContent='Still illustration · 3D unavailable · motors off';
   by('access-bay').textContent='Use 1–4 to switch view'
 }
 function position(){
   if(!rect){rect=box.getBoundingClientRect();ctl.box={w:rect.width,h:rect.height,x:rect.left,y:rect.top}}
 }
 function draw(t){
   if(!shell.open||document.hidden||noGraphic)return;
   const dt=prev?clamp((t-prev)/1000,.001,.085):1/60;
   prev=t;
   if(!dirty)return;
   position();if(!ctl.box.w||!ctl.box.h)return;
   const host=cinema();
   if(!host){fallback();return}
   ctl.motion=motion();
   try{
     if(ctl.motion)clock+=dt;
     dirty=!host.displayStation(ctl,settings,dt,clock)
   }catch(e){console.warn('Bench in reading mode',e.message);fallback()}
 }
 function reset(){
   down=null;ctl.orbit=0;ctl.height=0;ctl.lift=74;
   for(const [key,input] of Object.entries(inputs))input.value=ctl[key];
   frame()
 }
 function control(){
   for(const [key,input] of Object.entries(inputs))ctl[key]=input.valueAsNumber;
   dirty=true
 }
 function current(){
   if(!stamps||!by('sample-bay'))return;
   const dot=by('sample-bay'),a=stamps[condition].rows[call];
   dot.setAttribute('cx',6+428*call/299);
   dot.setAttribute('cy',64-58*(a.net-Number(dot.dataset.base))/Number(dot.dataset.range));
   const time=v=>(v/1e6).toFixed(2);
   by('call-bay').value=call;
   const caption=`Run ${a.round} · call ${a.i} · ${time(a.net)} ms inference`;
   by('call-bay').setAttribute('aria-valuetext',caption);
   by('this-bay').innerHTML=`<b>${caption}</b><span>Prep ${time(a.prep)} · after ${time(a.post)} · total ${time(a.total)} ms</span>`
 }
 function unready(key){
   return failed[key]?`<p role="alert">The ${key==='clock'?'timings':'measurement tables'} could not be verified. Reload these records.</p><button data-reload61="${key}">Retry</button>`:'<p role="status">Checking the saved measurements…</p>'
 }
 function show(moveFocus=false){
   const mode=ctl.mode;
   const last=document.activeElement,group=last?.matches('button')?[...last.attributes].find(a=>a.name.startsWith('data-')):null;
   if((mode===1||mode===3)&&!source&&!failed.courses)load('courses');
   if(mode===2&&!stamps&&!failed.clock)load('clock');
   if(pins.dataset.mode!==String(mode)){pins.dataset.mode=mode;pins.replaceChildren();delete pins.dataset.labels}
   by('modes-bay').innerHTML=choices(titles,'panel61',mode,'Bench view');
   inputs.lift.parentElement.hidden=mode===0;
   by('bench-adjust').hidden=noGraphic;
   ctl.trace=null;
   if(noGraphic)box.querySelector('img').src='./app/Studio/dive/inside/scene/art/'+(mode===1?'cutaway':'rover')+'.webp';
   let html;
   if(mode===0)html=`<p class="tag-bay">01 / Ground concept</p><h2>Where does the <em>evidence</em> start?</h2>
     <p>The lens represents the image input. The four distances come from a recorded wall-following robot. The inspection question comes from a person.</p>
     <p>The computer puts those separate records side by side. This illustrated chassis has no verified underwater operation or physical steering in this demo.</p>
     <div class="actions-bay"><button type="button" data-panel61="1" class="start-bay">Open the lens →</button>${example('mission','Simulate review')}</div>`;
   if(mode===1){
     const tile=source?.tile;
     html=`<p class="tag-bay">02 / Image input</p><h2>What does the <em>lens</em> see?</h2>
      <p>The optics unfold to show the path of a photo. This is a drawing. Here your picture stays in your browser. The recorded scores below come from a different image.</p>
      ${tile?`<div class="number-bay"><strong>${tile.flagged} / 64</strong> flags at ${tile.threshold}</div>
      <p>On the recorded Atto still, row ${tile.peak[0]} and column ${tile.peak[1]} score highest at ${tile.peak[2].toFixed(4)}. A tile is a region to review. There is no crack label.</p>`:unready('courses')}
      <div class="actions-bay">${example('field','Choose a photo')}${example('inspect','Ask about the flags')}</div>`
   }
   if(mode===2){
     html=`<p class="tag-bay">03 / Historical Pi 4 timing</p><h2>What ran on the <em>Pi?</em></h2>`;
     if(!stamps)html+=unready('clock');
     else{
       const s=stamps[condition];
       html+=`<div class="test-bay">${choices(['Atto','Atto-both'],'net61',condition>>1,'Checkpoint')}${choices(['4 threads','1 thread'],'cores61',condition%2,'CPU threads')}</div>
       <div class="number-bay"><strong>${s.mean.toFixed(2)} ms</strong> <span>mean inference<br>p95 ${s.p95.toFixed(2)} ms</span></div>
       ${graph(s)}<p class="small-bay">One training-source still. The ${s.total.toFixed(2)} ms mean with preparation and postprocessing starts in memory. It excludes capture, networking, language and motion.</p>
       <details><summary>What was verified?</summary><p>We checked all 1,200 recorded calls and recalculated the timing summaries. Two checkpoints, two thread settings, four rounds each. No camera frame rate, process RAM peak or accuracy follows from this timing run.</p>
       <p>Pi 4 and ESP32 placement is illustrative. No controller is connected by this view. <a href="./app/Bridge/measured.csv" download>Measurements ↓</a></p></details>`
     }
   }
   if(mode===3){
      if(!source)html=unready('courses');
      else{
       const r=source.readings[branch],v=r.steps[step];
       ctl.trace={k:branch,level:step,reading:r,color:r.color,status:r.status,stamp:r.stamp};
       html=`<p class="tag-bay">04 / ${r.stamp}</p><h2>${r.title}</h2>
        ${choices(['Image','Distances','Words'],'channel61',branch,'Course record')}
        <div class="signal-bay">${choices(rail,'slice61',step,'Calculation stage')}</div>
        <h3>${v[0]}<span>${step===0&&branch===2?'':v[1]}</span></h3><p id="passage-bay">${v[2]}</p>
        <details><summary>Trace to source</summary><p><a href="${r.href}" target="_blank" rel="noopener">${r.cite}</a></p></details>
        <div class="actions-bay">${example(['field','learn','diagnostic'][branch],['Inspect 410','Explore 5064','Test a new question'][branch])}</div>`
      }
   }
   facts.innerHTML=html;current();
   if(moveFocus&&group){
     const again=shell.querySelector('.read-bay ['+group.name+'="'+group.value+'"]');
     (again||by('modes-bay').querySelector('[aria-pressed=true]')).focus({preventScroll:true})
   }
   frame()
 }
 async function load(key){
    if(pending[key])return;
    const {signal}=controller;
    pending[key]=true;
    try{
       const result=await (key==='clock'?timing:readings)(signal);
       if(signal.aborted)return;
       if(key==='clock')stamps=result;else source=result
    }catch{
       if(signal.aborted)return;
       failed[key]=true
    }
    if(!signal.aborted){pending[key]=false;show(true)}
 }
 function view(k){
   if(ctl.mode!==k){reset();ctl.mode=k;by('station61').scrollTop=0;facts.closest('.read-bay').scrollTop=0}
   show(true)
 }
 function dismiss(){
   if(!shell.open)return;
   controller.abort();
   shell.close();
   resize.disconnect();
   by('scene').classList.remove('showing-bay');
   try{cinema()?.endStation()}finally{
     exit();if(trigger?.isConnected)trigger.focus({preventScroll:true})
   }
 }
 function open(k=0){
   if(shell.open||document.querySelector('dialog[open]'))return;
   noGraphic=!cinema();
   controller=new AbortController();pending={};failed={};trigger=document.activeElement;
   ctl.mode=k;prev=0;call=condition=branch=step=0;
   const name=by('speaker')?.querySelector('bdi,b,strong,.name')?.textContent||by('speaker')?.innerText.replace(/presenting/ig,'').trim();
   by('operator-bay').textContent=name||'';
   shell.classList.remove('read61');
   box.tabIndex=0;box.querySelector('img').hidden=true;
   by('plate-caption').textContent=hold;
   by('access-bay').textContent='Drag to turn  ·  1–4 switch view  ·  Esc to return';
   by('scene').classList.add('showing-bay');
   if(noGraphic)fallback();
   reset();shell.showModal();shell.scrollTop=0;
   resize.observe(box);show()
 }
 shell.oncancel=e=>{e.preventDefault();dismiss()};
 by('close-bay').onclick=dismiss;
 shell.addEventListener('scroll',frame,{passive:true});
 window.addEventListener('resize',()=>{if(shell.open)frame()},{passive:true});
 shell.addEventListener('click',e=>{
   e.stopPropagation();
   const button=e.target.closest('button');if(!button)return;
   const d=button.dataset;
   if(button.id==='reset-bay')reset();
   if('panel61' in d)view(Number(d.panel61));
   if('net61' in d){condition=+d.net61*2+condition%2;show(true)}
   if('cores61' in d){condition=condition-(condition%2)+Number(d.cores61);show(true)}
   if('channel61' in d){branch=Number(d.channel61);step=0;show(true)}
   if('slice61' in d){step=Number(d.slice61);show(true)}
   if('reload61' in d){failed[d.reload61]=false;show(true)}
   if('exercise61' in d){
      const which=d.exercise61,view=({field:'410',learn:'test',diagnostic:'32'})[which];
      button.focus({preventScroll:true});
      document.dispatchEvent(new CustomEvent('enterLab61',{detail:{which,view,button}}))
   }
 });
 shell.addEventListener('input',e=>{
    e.stopPropagation();
    if(e.target.id==='call-bay'){call=e.target.valueAsNumber;current()}else control()
 });
 shell.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();dismiss();return}
   if(e.target.matches('input,select,button[role=slider]'))return;
   if(e.key==='r'||e.key==='R'){e.preventDefault();dismiss();return}
   if(/^[1-4]$/.test(e.key)){e.preventDefault();view(Number(e.key)-1);return}
   if(!e.key.startsWith('Arrow')||noGraphic)return;
   e.preventDefault();
   inputs.orbit.value=ctl.orbit+({ArrowLeft:-6,ArrowRight:6}[e.key]||0);
   inputs.height.value=ctl.height+({ArrowDown:-3,ArrowUp:3}[e.key]||0);control()
 });
 box.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||!e.isPrimary||noGraphic)return;
    box.setPointerCapture(e.pointerId);down={x:e.clientX,y:e.clientY,a:ctl.orbit,h:ctl.height}
 });
 box.addEventListener('pointermove',e=>{
    if(down&&box.hasPointerCapture(e.pointerId)){
       inputs.orbit.value=down.a+(e.clientX-down.x)*.52;
       inputs.height.value=down.h+(e.clientY-down.y)*.17;control()
    }
 });
 box.addEventListener('lostpointercapture',()=>{down=null});
 for(const t of ['wheel','touchstart','touchend'])shell.addEventListener(t,e=>e.stopPropagation(),{passive:true});
 return {open,get active(){return shell.open},draw,inspect:()=>shell.open?{mode:ctl.mode,hasGraphics:!noGraphic,
    call,condition,branch,step,orbit:ctl.orbit,height:ctl.height,lift:ctl.lift,view:cinema()?.view.station??null,motor_output:false}:null}
}
