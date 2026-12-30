import {room61} from './reel61.mjs';
/* One CSE281 photograph, seven speakers. The story holds the same image plane
   across all seven cues. We move the camera or wipe between archived pixels.
   We never synthesise a transition frame as an experimental output. */
import {speakerDesk} from './presenter-desk.mjs?v=59';
import {$,esc,fmt,num,label,stages,channels,readIndex,gallery,traceAt,evidence,pointText,measured,watchMatrix,rehearsal} from './visibility-record.mjs?v=59.3';

import {readPaired,mountEvidence,exhibition,pairedSheet} from './pipe-cases.mjs?v=59.3';

// The discussion has a strict ceiling. Leave time for the handover on request.
const showOptions=new URLSearchParams(location.search);
const reserve=showOptions.get('reserve')==='15'&&showOptions.get('guided')==='1'&&!['solo','try','view','check'].some(x=>showOptions.has(x));
const durations=reserve?[32,38,43,43,50,38,41]:[35,40,45,45,50,40,45];
const scenes=[
 {id:'exposure',name:'Simulation and noise',short:'Simulation',act:'The problem',
  question:'What would you look for a second time?',
  answer:'Look for the fine rules on the right of the synthetic pipe. The scored study used separate photographs. Similarity to a reference does not measure human recognition.'},
 {id:'water',name:'Water conditions and colour',short:'Water conditions',act:'The challenge',
  question:'Are there 600 independent underwater scenes?',
  answer:'There are 40 distinct test originals. The blue, green and cloudy inputs on screen are controlled variants of one synthetic target, separate from those 40. At a fixed point, the channel values change. Each condition has its own settings.'},
 {id:'gain',name:'Contrast and sharpening',short:'Point operations',act:'The engineering',
  question:'Why change each channel separately?',
  answer:'The same change to all three channels would restrict how we could correct a colour cast. We choose a scale and an offset per channel on development pairs. Each new value depends on the input at that position alone.'},
 {id:'kernel',name:'Denoising and its limits',short:'Smoothing',act:'The engineering',
  question:'Why look at the eight surrounding pixels?',
  answer:'Small variations remain after colour adjustment. Smoothing combines nearby values. An individual fleck can be noise or a genuine detail, so compare the images before deciding what to trust.'},
 {id:'relief',name:'Edges and the line in the gap',short:'Edges and lines',act:'Edge evidence',
  question:'Why does a fitted line fall between two strips?',
  answer:'The single fit pools endpoints from both sides. On two symmetric strips it crosses the gap. The recorded team edge diagnostic and the project mask check are separate paths.'},
 {id:'exceptions',name:'Segmentation and localisation',short:'Localisation',act:'Localisation',
  question:'Does a better photograph give a better location?',
  answer:'Compare 410 and 353. The same location check runs before and after each operation. Offline segmentation in the team repository uses two separately trained models.'},
 {id:'return',name:'Frequency and compression',short:'Compression',act:'Compression',
  question:'What does compression preserve?',
  answer:'Decode each JPEG and compare it to the same corrected pixels before compression. These scores measure storage loss. We tested localisation before compression.'}
].map((s,i)=>({...s,i,seconds:durations[i],slot:'DIP-'+num(i+1)}));
const last=scenes.length-1;
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const portable=!!$('dip-frames');
const playMotion=matchMedia('(prefers-reduced-motion: reduce)');
const zoomLevels=[1,2,4,8];
const pairs={adjust:['input','point'],smooth:['point','both'],compare:['input','both'],truth:['both','ref']};
const glyph={
  large:'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6',
  fit:'M10 4v6H4m16 0h-6V4m0 16v-6h6M4 14h6v6',
  zoom:'M15.5 15.5 21 21M7 11h8m-4-4v8M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  aim:'M12 2v5m0 10v5M2 12h5m10 0h5M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  again:'M4 4v6h6m-6 0a8 8 0 1 1 2 8',
  input:'M3 12h18m-6-6 6 6-6 6', wipe:'M7 8l-4 4 4 4m10-8 4 4-4 4M12 5v14'
};
const icon=name=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${glyph[name]}"/></svg>`;
const button=(action,text,attr='')=>`<button type="button" data-v="${action}" ${attr}>${text}</button>`;
const option=(action,text,active)=>button(action,text,'aria-pressed="'+active+'"');
const tag=n=>`<span class="v-tag">${n}</span>`;
const note=(s,m='')=>`<p class="v-note ${m}">${s}</p>`;
const splitLabel=(left,right)=>stages[left]+' on the left, '+stages[right].toLowerCase()+' on the right';
function defaultStop(){
 const name=location.hash.slice(1).split('~')[0];
 const param=new URLSearchParams(location.search).get('part');
 const part=scenes.findIndex(s=>s.slot===param);
 if(part>=0)return part;
 return Math.max(0,scenes.findIndex(s=>s.id===(name==='planes'?'gain':name)))
}
function changeAddress(i){
 const url=new URL(location.href);
 url.hash=i?'#'+scenes[i].id:'';
 url.searchParams.delete('part');
 try{history.replaceState(null,'',url.href)}catch{/* Some local file viewers do not allow address edits. */}
}
import {stage} from './defense-stage.mjs?v=60.5';
import {guided} from './guided.mjs?v=60.5';
export async function start(){
 const solo=new URLSearchParams(location.search).get('solo')==='1';
 // Begin the existing downloads together. A direct presenter link must
 // never show another experiment while its source records are arriving.
 const index=readIndex(),stream=gallery(index,showOptions.get('guided')==='1');
 const {cards}=stream;
 let noticeProblem=false;
 const [d,paired]=await Promise.all([index,readPaired().catch(()=>null),stream.ready]);
 if(!paired)await stream.complete;
 const desk=speakerDesk({shots:scenes,course:'CSE281',first:0,last,speakingRoute:true,esc,outline:scenes,portable});
 desk.prepare(Object.fromEntries(scenes.map(t=>[t.id,[{slot:t.slot}]])),false);
 const scene=$('scene'),drawer=$('drawer'),paper=$('paper'),track=$('track');
 const environment61=room61('CSE281',scenes.length);
 const ctx={index:-1,main:12,demo:12,failure:0,channel:1,x:160,y:90,mode:'source',zoom:1,focus:[.79,.46],
           cut:48,wide:false,weights:false,playing:false,reduced:playMotion.matches,pointing:false};
 ctx.exhibit=exhibition();ctx.measured=paired;ctx.failed=!paired;ctx.previous=false;
 const current=()=>cards.get(ctx.index===5?ctx.failure:ctx.index===4?ctx.demo:ctx.index===6||!ctx.index?12:ctx.main);
 const trace=()=>traceAt(current(),ctx.x,ctx.y);
 let reel=null;
 let timer,revision=0,request=0,stepHeight=0,drag=null,adjusting=false;
 document.title='Underwater visibility · CSE281';
 scene.setAttribute('aria-label','Underwater visibility · Digital Image Processing');
 document.querySelector('#routes a[href="?present=CSE281"]')?.setAttribute('aria-current','page');
 $('list').title='Chapters and speakers (M)';
 $('list').setAttribute('aria-label','Chapters and speakers');
 $('proof').title='Recorded values, lecture pages and source (E)';
 const notes=document.createElement('button');notes.id='v-notes59';notes.type='button';notes.title='Scientific record and handoff (T)';notes.textContent='Notes';notes.setAttribute('aria-haspopup','dialog');desk.button.before(notes);
 notes.onclick=()=>rehearse();
 $('play').title='Play guided comparison (Space)';
 $('lens').hidden=$('shade').hidden=$('markers').hidden=true;
 // Same page, navigation, presenter desk, evidence sheet and controls as the integrated review.
 $('story').outerHTML=`<section id="visibility" aria-labelledby="v-title">
   <div id="v-copy"><p id="v-act"></p><h1 id="v-title" aria-live="polite" aria-atomic="true"></h1>
   <p id="v-deck"></p><div id="v-ops"></div></div>
   <figure id="v-figure">
    <div id="v-mini" hidden aria-hidden="true"><img alt="" draggable="false"><i></i><span>Full frame</span></div>
    <div id="v-plane">
     <div id="v-window" role="group" aria-label="Photograph">
      <div id="v-photo"><img id="v-right" alt="" draggable="false"><div id="v-mask"><img id="v-left" alt="" draggable="false"></div></div>
      <div id="v-focus" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div id="v-pin" aria-hidden="true"></div>
      <div id="v-labels"><span id="v-before"></span><span id="v-after"></span></div>
      <div id="v-rule" aria-hidden="true"><i>${icon('wipe')}</i></div>
      <input id="v-slider" type="range" min="0" max="100" step="1" value="48" aria-label="Image comparison" aria-describedby="v-advice">
      <div id="v-advice"></div>
      <div id="v-strips" hidden>
        ${['input','both','ref'].map(k=>'<div><img draggable="false" alt="" src="'+cards.get(12).urls[k]+'"><span>'+stages[k]+'</span></div>').join('')}
        <label><span>Scan</span><input id="v-scan" min="0" max="100" type="range" value="94" aria-label="Scan the same detail across all three photographs"></label>
      </div>
     </div>
     <div id="v-loupe" hidden></div>
    </div>
    <figcaption id="v-tools"><div id="v-legend"></div><div id="v-actions"></div></figcaption>
    <div id="v-stages"></div>
   </figure>
   <div id="v-bottom"></div>
   <div id="paired59" hidden></div>
   <p class="v-reader" id="v-live" role="status"></p>
 </section>`;
 track.setAttribute('aria-hidden','true');
 track.innerHTML=scenes.map(()=>'<div></div>').join('');
 const el=$('visibility'),win=$('v-window'),slider=$('v-slider'),copy=$('v-copy');
 const pr=$('paired59');
 const inTrial=()=>!!ctx.measured&&ctx.index>=4&&!ctx.previous;
 function displayed(reveal=false){
   const use=inTrial();
   el.classList.toggle('p59-active',use);pr.hidden=!use;
   el.setAttribute('aria-labelledby',use?'p59-title':'v-title');
   if(use){
     mountEvidence(pr,ctx,ctx.index,reveal);say('');
     const replay=pr.querySelector('[data-v="pr:previous"]');
     if(ctx.index===5&&replay&&!cards.has(ctx.failure)){
       replay.disabled=true;replay.dataset.wait61=String(ctx.failure);
       replay.textContent=noticeProblem?'Reload to retry':'Loading replay…'
     }
   }
   else{
     pr.replaceChildren();delete scene.dataset.archive61;
     if(ctx.index>=4&&ctx.measured&&!$('v-ops').querySelector('[data-v="pr:again"]'))
        $('v-ops').insertAdjacentHTML('beforeend',button('pr:again','Back to '+scenes[ctx.index].short,'class="v-inline"'));
     if(ctx.index>=4&&ctx.failed&&!$('v-evidence-error'))
        $('v-ops').insertAdjacentHTML('beforeend','<p class="v-note" id="v-evidence-error" role="alert">Localisation records unavailable. Refresh to load the case records. The synthetic target is still available.</p>');
   }
 }
 function scores(redraw=false,team=false){
   if(!redraw)ctx.exhibit.teamView=team&&!!ctx.measured.team;
   const top=redraw?drawer.scrollTop:0,previous=document.activeElement;
   const val=previous?.dataset.v,key=previous?.dataset.exhibit;
   drawer.dataset.page='paired';
   sheet('CSE281  /  Measured locations',pairedSheet(ctx));
   if(redraw){
      const control=paper.querySelector(key?'[data-exhibit="'+key+'"]':'[data-v="'+val+'"]');
      control?.focus({preventScroll:true});drawer.scrollTop=top;
   }
 }
 function pickCase(id){
   const v=ctx.exhibit;
   if(!ctx.measured.gallery.photos[id])return;
   v.numeric=v.case=id;v.method=id===75||id===44?'retry':id<300?'filtered':'corrected';
   v.view=id<300?'filters':'visibility';v.mode='image';v.cut=50;v.markers=true;
   ctx.previous=false;exit();
   if(ctx.index!==5)go(5);else displayed()
 }
 let liveStage=null;
 function actTrial(op){
   const [,kind,val]=op.split(':'),v=ctx.exhibit;
   if(kind==='trace410'){liveStage?.open('case410');return}
   if(kind==='team'&&ctx.measured.team){
     v.teamId=ctx.index===5&&v.case===353?353:410;
     scores(false,true);return
   }
   if(kind==='lab'){
     if(ctx.index===5&&v.case!==v.teamId){
       v.case=v.numeric=v.teamId;v.mode='image';v.method='corrected';v.view='visibility';v.markers=true;
       displayed()
     }
     scores();return
   }
   if(kind==='teamcase'||kind==='teamlayer'||kind==='teamphotos'){
     if(kind==='teamcase')v.teamId=val==='353'?353:410;
     else v.teamMasks=kind==='teamlayer';
     scores(true);return
   }
   if(kind==='results'){scores();return}
   if(kind==='bothlayer'||kind==='bothmarks'){
      if(kind==='bothlayer')v.mode=val;else v.markers=!v.markers;
      displayed();scores(true);return
   }
   if(kind==='group'){v.view=val;scores(true);return}
   if(kind==='pick'){pickCase(Number(val));return}
   if(kind==='example'){example(4);return}
   if(kind==='nextcase'||kind==='prevcase'){v.numeric=(v.numeric+(kind==='nextcase'?1:899))%900;scores(true);return}
   if(kind==='save'){
      const data=ctx.measured.data,record=data.records[v.numeric];
      const link=document.createElement('a');
      link.href=URL.createObjectURL(new Blob([JSON.stringify({study:'CSE281 same-frame comparison',protocol:data.protocol,
        program:data.program,record,
        separate_team_comparison:ctx.measured.team?{revision:ctx.measured.team.revision,
          design:'Different raw and restored segmentation models. Software only.',measurement:ctx.measured.team.rows[v.numeric]}:null,
        motor_output:false},null,2)],{type:'application/json'}));
      link.download='location-'+v.numeric+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);return
   }
   if(kind==='previous'&&ctx.index===5&&!cards.has(ctx.failure))return;
   if(kind==='previous'||kind==='again'){
     ctx.previous=kind==='previous';ctx.wide=false;settle();render(false);
     (inTrial()?pr.querySelector('button'):$('v-ops').querySelector('button'))?.focus({preventScroll:true});return
   }
   if(kind==='surface')v.surface=({raw:'mask',mask:'axis',axis:'raw'})[v.surface];
   if(kind==='pixels')v.pixels=!v.pixels;
   if(kind==='magnify61')v.magnify61=!v.magnify61;
   if(kind==='marks')v.markers=!v.markers;
   if(kind==='raw'||kind==='split'||kind==='after'){
      if(!['image','mask','edges'].includes(v.mode))v.mode='image';
      v.cut=kind==='raw'?100:kind==='after'?0:50
   }
   if(['fixture','layer','mode','row'].includes(kind))v[kind]=val;
   if(kind==='fixture'){v.probe=null;v.predict=false}
   if(kind==='layer'||kind==='predict')v.planes=false;
   if(kind==='planes')v.planes=!v.planes;
   if(kind==='predict'){
     if(v.probe!==null&&!v.predict){v.probe=null}
     v.predict=!v.predict
   }
   if(kind==='q')v.quality=Number(val);
   if(kind==='zoom')v.enlarge=!v.enlarge;
   if(kind==='scale')v.scale=v.scale==='full'?'detail':'full';
   if(kind==='another')v.archiveId=v.archiveId===410?353:410;
   displayed()
 }
 pr.addEventListener('input',e=>{
   if(e.target.id==='testColumn60')return;
   if(e.target.dataset.exhibit==='wipe'){
     pause();ctx.exhibit.cut=e.target.valueAsNumber;
     const mat=e.target.closest('.p59-mat');
     mat.style.setProperty('--cut',ctx.exhibit.cut+'%');
     const caps=mat.querySelectorAll('.p59-label span');
     caps[0].hidden=ctx.exhibit.cut<16;caps[1].hidden=ctx.exhibit.cut>84;
     mat.querySelector('.p59-divider').hidden=ctx.exhibit.cut===0||ctx.exhibit.cut===100;
   }
 });
 for(const host of [paper,pr])host.addEventListener('change',e=>{
   const key=e.target.dataset.exhibit;
   if(!key||key==='wipe')return;
   pause();
   if(key==='case'){pickCase(Number(e.target.value));pr.querySelector('[data-exhibit="case"]')?.focus({preventScroll:true})}
   if(key==='method'){ctx.exhibit.method=e.target.value;ctx.exhibit.view=['median','unsharp','filtered','retry'].includes(e.target.value)?'filters':'visibility';displayed()}
   if(key==='numeric'){ctx.exhibit.numeric=Number(e.target.value);scores(true)}
 });
 const split=()=>pairs[ctx.mode],scan=$('v-scan');
 const stripLabel=()=>ctx.index===4?'Same pixel across input, adjusted and enhanced images':'Aligned crops of the input, enhanced image and underwater reference';
 function scanDetail(){
   // Three identical viewports. Each image is exactly three strip widths
   // across, so all three show the same pixels at the same magnification.
   const z=ctx.zoom,h=1/(6*z),u=h+Number(scan.value)/100*(1-2*h);
   const v=clamp(.46,.5/z,1-.5/z);
   const matrix=`translate(${(1/6-u*z)*100}%,${(.5-v*z)*100}%) scale(${z})`;
   for(const img of $('v-strips').querySelectorAll('img'))img.style.transform=matrix;
   const x=Math.floor(320*u),y=Math.floor(180*v);
   let detail='Centred on x '+x+', y '+y;
   if(ctx.index===4){
     const q=traceAt(current(),x,y);
     const values=[q.before[1],q.adjusted[1],q.after[1]];
     $('v-strips').querySelectorAll(':scope > div > span').forEach((s,i)=>{
       s.innerHTML=stages[['input','point','both'][i]]+'<b>G '+values[i]+'</b>'
     });
     detail+=' · Green '+values.join(' → ');
   }
   scan.setAttribute('aria-valuetext',detail);
   if(ctx.wide){
     const box=$('v-mini').querySelector('i');
     box.style.width=200*h+'%';box.style.height=100/z+'%';
     box.style.left=(u-h)*100+'%';box.style.top=(v-.5/z)*100+'%'
   }
 }
 const setActive=(parent,token)=>{for(const b of $(parent).querySelectorAll('button[aria-pressed]'))b.setAttribute('aria-pressed',String(b.dataset.v===token))};
 const say=msg=>{$('v-live').textContent=msg};
 function zoomTo(value,centre){
   ctx.zoom=value;ctx.focus=centre||ctx.focus;
   const half=.5/ctx.zoom;
   const [x,y]=ctx.focus.map(v=>clamp(v,half,1-half));
   const transform=`translate(${(0.5-x*ctx.zoom)*100}%,${(0.5-y*ctx.zoom)*100}%) scale(${ctx.zoom})`;
   $('v-right').style.transform=$('v-left').style.transform=transform;
   win.dataset.zoom=String(value);
   positionPin();
   if($('v-zoom')){$('v-zoom').innerHTML=icon('zoom')+value+'×';$('v-zoom').setAttribute('aria-label','Zoom · '+value+'×. '+(value===8?'Return to full frame':'Increase zoom'))}
 }
 function positionPin(){
   const h=.5/ctx.zoom;
   const display=(num,axis)=>.5+ctx.zoom*(num-clamp(ctx.focus[axis],h,1-h));
   const x=display((ctx.x+.5)/320,0),y=display((ctx.y+.5)/180,1);
   const pin=$('v-pin');
   pin.style.left=x*100+'%';pin.style.top=y*100+'%';
   pin.hidden=![1,2,3].includes(ctx.index)||x<0||x>1||y<0||y>1;
   pin.classList.toggle('is-picking',ctx.pointing);
   const fx=display(.79,0),fy=display(.46,1);
   $('v-focus').style.left=fx*100+'%';$('v-focus').style.top=fy*100+'%';
   $('v-focus').hidden=!!ctx.index||ctx.zoom>1;
   $('v-loupe').classList.toggle('right',x<.41);
   if(ctx.mode==='strips')scanDetail();
   else if(ctx.wide){
     const box=$('v-mini').querySelector('i');
     box.style.width=box.style.height=100/ctx.zoom+'%';
     box.style.left=(clamp(ctx.focus[0],h,1-h)-h)*100+'%';
     box.style.top=(clamp(ctx.focus[1],h,1-h)-h)*100+'%';
   }
 }
 function wipe(n){
   ctx.cut=clamp(Math.round(n),0,100);
   win.style.setProperty('--cut',ctx.cut+'%');slider.value=ctx.cut;
   $('v-before').hidden=!!split()&&(ctx.cut<21||ctx.pointing);
   $('v-after').hidden=!split()||(!ctx.pointing&&ctx.cut>79);
   if(split())slider.setAttribute('aria-valuetext',ctx.cut+'% '+stages[split()[0]]+', '+(100-ctx.cut)+'% '+stages[split()[1]])
 }
 function showImages(sweep=false){
   const crops=ctx.mode==='strips';
   const rec=current(),keys=split(),left=keys?.[0],right=keys?.[1]||(crops?'input':ctx.mode);
   $('v-strips').hidden=!crops;
   if(crops){
     const steps=ctx.index===4?['input','point','both']:['input','both','ref'];
     $('v-strips').classList.toggle('v-probe',ctx.index===4);
     $('v-strips').querySelectorAll(':scope > div').forEach((box,i)=>{
       box.querySelector('img').src=rec.urls[steps[i]];
       box.querySelector('span').textContent=stages[steps[i]]
     });
     scan.setAttribute('aria-label','Scan all three · '+stripLabel());
     scanDetail()
   }
   $('v-photo').hidden=crops;positionPin();
   const before=$('v-left'),after=$('v-right');
   if(keys)before.src=rec.urls[left];
   after.src=rec.urls[right];
   if(ctx.wide){
     const mini=$('v-mini');
     mini.querySelector('img').src=rec.urls[left||right];
     mini.querySelector('span').textContent=stages[left||right]+' · full frame'
   }
   const show=!!keys;
   win.classList.toggle('v-split',show);
   $('v-mask').hidden=$('v-rule').hidden=slider.hidden=!show;
   slider.disabled=ctx.pointing;
   const explanation=crops?stripLabel():show?splitLabel(left,right):stages[right];
   win.setAttribute('aria-label','Demo '+rec.id+' · '+label(rec)+' · '+explanation);
   slider.setAttribute('aria-label','Image comparison · '+explanation);
   $('v-before').textContent=stages[left||right];$('v-after').textContent=show?stages[right]:'';
   $('v-labels').hidden=ctx.index===0||crops;
   win.dataset.pick=String(ctx.pointing);
   $('v-advice').textContent=ctx.pointing?'Pick a pixel · Esc to finish':show?'Drag to compare':'';
   $('v-advice').hidden=!ctx.pointing&&(!show||[3,6].includes(ctx.index));
   wipe(ctx.cut);
   if(sweep&&show&&!ctx.reduced&&!ctx.pointing){
     const transition={duration:900,easing:'cubic-bezier(.18,.75,.2,1)'};
     $('v-mask').animate([{clipPath:'inset(0 0% 0 0)'},{clipPath:'inset(0 '+(100-ctx.cut)+'% 0 0)'}],transition);
     $('v-rule').animate([{left:'100%'},{left:ctx.cut+'%'}],transition)
   }
 }
 function settle(){
   for(const node of [$('v-mask'),$('v-rule')])node.getAnimations().forEach(a=>a.cancel())
 }
 function actionBar(){
   const i=ctx.index,r=current();
   let actions='',text='';
   if(i){
     actions=button('zoom',icon('zoom')+ctx.zoom+'×','id="v-zoom" title="Cycle zoom · Z"')+
       button('wide',icon(ctx.wide?'fit':'large'),'title="Enlarge or return · F" aria-label="'+(ctx.wide?'Return to story':'Enlarge target')+'" aria-pressed="'+ctx.wide+'"');
     if(!ctx.wide&&[2,3].includes(i))actions=button('pick',icon('aim')+'<span>Pixel</span>','aria-label="Pick a pixel" title="Pick a pixel or move with arrows" aria-pressed="'+ctx.pointing+'"')+actions;
     text=`<strong>${label(r)} · Synthetic</strong><span>${[1,2,3].includes(i)?'x '+ctx.x+'  y '+ctx.y:'Demo '+r.id}</span>`;
   }else text=tag('Synthetic target')+'<span>Simulated cloudiness · 0.6</span>';
   $('v-legend').innerHTML=text;
   $('v-actions').innerHTML=actions;
   zoomTo(ctx.zoom);
 }
 function heading(bucket,html,deck){
   $('v-act').textContent=bucket;
   if($('v-title').innerHTML!==html)$('v-title').innerHTML=html;
   $('v-deck').textContent=deck
 }
 function channelBar(){
   return `<div class="v-channels" role="group" aria-label="Colour channel">${channels.map((s,j)=>option('channel-'+j,s,ctx.channel===j)).join('')}</div>`
 }
 function showMath(){
   const r=current(),q=trace(),c=ctx.channel;
   const cell=channels[c].toLowerCase(),owner=$('v-equation');
   if(!owner)return;
   if(ctx.index===2){
     owner.innerHTML=`<p>${pointText(q,c)} <b>→ ${q.adjusted[c]}</b></p><small>${channels[c]} · Clip to 0–255, then drop the fraction.</small>`;
   }else{
     owner.innerHTML=`<p>${q.totals[c]} ÷ ${q.div} <b>→ ${q.after[c]}</b></p><small>${channels[c]} centre · ${q.adjusted[c]} before, ${q.after[c]} after smoothing.</small>`;
     const items=q.patch.flat().map((bgr,k)=>{
       return `<span style="--pixel:rgb(${bgr.slice().reverse().join(',')})" ${k===4?'class="v-centre"':''}>${ctx.weights?'×'+q.mask[k]:bgr[c]}</span>`
     });
     $('v-loupe').innerHTML=`<div class="v-cellgrid" role="img" aria-label="${ctx.weights?'Kernel numerators':'Adjusted '+cell+' channel values'} · ${ctx.weights?q.mask.join(', '):q.patch.flat().map(b=>b[c]).join(', ')}">${items.join('')}</div>
       <small>${ctx.weights?'Weights ÷ '+q.div:channels[c]+' · 3×3'}</small>`;
     $('v-loupe').classList.toggle('right',parseFloat($('v-pin').style.left)<41);
   }
   say('Pixel '+q.x+', '+q.y+' · '+cell+' · '+owner.innerText);
   if($('v-legend'))$('v-legend').innerHTML=`<strong>${label(r)} · Synthetic</strong><span>x ${ctx.x}  y ${ctx.y}</span>`
 }
 function renderScore(){
   const r=current(),key=ctx.mode;
   // The two numbers must follow the two pictures, also for a single operation.
   const [left,right]=split()||['input',key==='strips'?'both':key];
   const reference=right==='ref',compare=(!!split()||key==='strips')&&!reference;
   const v=compare?measured(r,right,left):null;
   const name=key==='spatial'?'Separate filter check':key==='point'?'After adjustment':key==='input'?'Before processing':'Against the reference';
   const values=r.scores[right];
   $('v-score').innerHTML=reference?`<p class="v-explain">The reference is the synthetic target before simulation. The preset never sees it during this comparison.</p>`:
   `<div class="v-scores"><span>PSNR · dB<b>${compare?fmt(v.p)+' → ':''}${fmt(values[1])}</b></span><span>SSIM<b>${compare?fmt(v.s,4)+' → ':''}${fmt(values[2],4)}</b></span></div>
   <small>${compare?stages[left]+' → '+stages[right]+' · '+v.outcome:name}</small>`;
   const help=$('v-help');
   if(help){
     help.textContent=key==='strips'?'Drag to scan. G is the green value at each ring. The scores compare the first and last images against the reference.':
       key==='spatial'?'This check skips the point operation. It sits outside the two-step pipeline.':
       key==='point'?'Each channel has been scaled, shifted and clipped. Smoothing comes next.':
       key==='input'?'The archived input, resized to the 320 × 180 pixels used for scoring.':
       key==='both'?'Point adjustment followed by '+r.trace.filter+' smoothing.':
       key==='ref'?'Look for detail that the preset missed.':
       key==='truth'?'Slide between the result and its paired underwater reference.':
       key==='adjust'?'Slide to isolate the change in colour before smoothing.':
       key==='smooth'?'The two sides differ only by the '+r.trace.filter+' filter. Zoom to inspect the grain.':
       r.sourceID===1?'Drag over the markings. How much changed before the filter ran?':'Follow the dark band. Which details survive the adjustment?'
   }
 }
 function bar(options){
   return `<div class="v-buttons" role="group" aria-label="Image stages">${options.map(([name,title])=>option('view-'+name,title,name===ctx.mode)).join('')}</div>`
 }
 function stageBar(i){
   if(i===2)return bar([['input','Input'],['adjust','Compare'],['point','Adjusted']]);
   if(i===3)return bar([['point','Adjusted'],['smooth','Compare'],['both','Enhanced']]);
   if(i===4||i===5||i===6){
     const compare=[['compare','Compare'],['input','Input']];
     if(i===4)compare.push(['point','Adjusted']);
     if(i===6)compare.unshift(['strips','Detail']);
     compare.push(['both','Enhanced'],['ref','Reference']);
     return bar(compare)
   }
   return ''
 }

 function waiting(id,kind){
   const row=d.caseData.find(r=>r.id===id);
   const text=kind==='water'?label(row).split(' ')[0]:label(row);
   return button(kind+'-'+id,'<span>'+text+' · '+(noticeProblem?'Retry':'…')+'</span>',
     'disabled data-wait61="'+id+'" title="'+(noticeProblem?'Reload to retry':'Checking the saved pixels')+'"')
 }
 function waterOption(id,kind){
   const r=cards.get(id);
   if(!r)return waiting(id,kind);
   return option(kind+'-'+id,'<img alt="" src="'+r.urls.input+'"><span>'+(kind==='water'?label(r).split(' ')[0]:label(r))+'</span>',current().id===id)
 }
 function casesBar(ids,kind){
   return '<div class="v-cases" role="group" aria-label="'+(kind==='water'?'Simulated water':'Blue level')+'">'+ids.map(id=>waterOption(id,kind)).join('')+'</div>'
 }
 function render(sweep=false){
   const i=ctx.index,s=scenes[i];
   // The measured location study does not require a synthetic colour replay.
   if(inTrial()){
     scope();displayed(true);syncChapter(i,s);return
   }
   const r=current(),t=trace(),act=s.act;
   const op=$('v-ops'),bottom=$('v-bottom');
   scope();bottom.replaceChildren();
   $('v-loupe').hidden=i!==3;
   if(i===0){
     heading('CSE281  /  Underwater visibility','Would you<br>follow this <em>line?</em>','The rover needs the pipe’s position. What if a clearer picture puts the line in the wrong place?');
     op.innerHTML=button('begin','Follow the pipe '+icon('input'),'class="v-primary"')+button('detail','Look closer','class="v-plain"');
   }else if(i===1){
     heading(act,'One scene.<br><em>Three casts.</em>','Hold one pixel still. Change the water around it. How much of its colour comes from the water?');
     op.innerHTML=casesBar([2,7,12],'water')+
       `<div class="v-values">${channels.map((a,j)=>'<span>'+a+' <b>'+t.before[j]+'</b></span>').join('')}</div>`+
       note('Synthetic target · Three inputs at level 0.6');
   }else if(i===2||i===3){
     if(i===2)heading('01  /  Point operations','Start with<br><em>one pixel.</em>','Scale and shift each channel separately. We chose the settings on other images. What happens to the grain?');
     else heading('02  /  Spatial smoothing','Bring in the<br><em>neighbours.</em>',t.filter==='Gaussian'?'To soften grain, a Gaussian filter gives the centre more weight. Fine texture can soften too.':'To soften grain, a Mean filter gives all nine positions equal weight. Fine texture can soften too.');
     op.innerHTML=channelBar()+'<div id="v-equation"></div>'+
       (i===3?button('weights',ctx.weights?'Show pixel values':'Show filter weights','class="v-inline" aria-pressed="'+ctx.weights+'"'):'')+
       button('details',i===2?'How we chose the settings ↗':'Why '+t.filter+'? ↗','class="v-inline"');
     showMath()
   }else if(i===4){
     heading(act,'See for<br><em>yourself.</em>','');
     op.innerHTML=`<p id="v-help"></p><div id="v-score"></div>
       <div class="v-links">${button('stages','Play stages','id="v-run" aria-label="Play processing stages"')}${button('cases','Cases','aria-haspopup="dialog" aria-label="Choose a case"')}${button('extras','Views','aria-haspopup="dialog" aria-label="More views"')}</div>`;
     renderScore()
   }else if(i===5){
     const lower=r.id===0;
     const g=d.levels.find(a=>a.family==='blue'&&a.severity===r.severity);
     heading('The exception',lower?'Two scores.<br><em>One trade-off.</em>':'Same preset.<br><em>New result.</em>',lower?
       'On this mild blue target, PSNR rose while SSIM fell.':
       'With more blue in this scene, the same preset lifts both scores.');
     op.innerHTML=casesBar([0,2],'blue')+'<div id="v-score"></div>'+button('summary','See all 600 comparisons ↗','class="v-inline"');
     renderScore();
     bottom.innerHTML=note('In the separate test set, PSNR fell for '+g.psnrLower+' of '+g.n+' inputs at this level.','v-population')
   }else{
     heading('The human decision','Look again<br><em>at the marks.</em>','Compare the fine lines on this synthetic target. The totals below refer to the separate photograph study.');
     op.innerHTML=`<p class="v-answer">Of ${d.means.all.n} test pairs, <b>${d.totals.plus}</b> improved on both measures. ${d.totals.mixed} were mixed. ${d.totals.minus} fell on both.</p>`+
       button('truth','Compare full frame '+icon('input'),'class="v-primary"')+button('restart','Replay','class="v-plain"');
     bottom.innerHTML=note('A closer match does not prove a person can identify more detail.','v-population')
   }
   $('v-stages').innerHTML=stageBar(i);
   $('v-stages').hidden=!$('v-stages').childElementCount;
   actionBar();showImages(sweep&&!inTrial());displayed(true);
   syncChapter(i,s)
 }
 function syncChapter(i,s){
   $('count').textContent=num(i+1)+' / '+num(scenes.length);
   $('readout').textContent=s.act;
   $('count').setAttribute('aria-label','Choose a chapter · '+(i+1)+' of '+scenes.length);
   desk.sync(i,i,null);
   $('back').disabled=i===0;$('next').disabled=i===last;
   $('tape').firstElementChild.style.width=(100*(i+1)/scenes.length)+'%';
   $('tape').firstElementChild.style.transform='none';
 }
 function scope(){
   el.dataset.cue=String(ctx.index);environment61(ctx.index);
   // Public illustration and local archive share water settings, never pixels or labels.
   if(ctx.index>=1&&ctx.index<=3){
     const frame=current();
     el.dataset.water61=frame.family;el.dataset.level61=String(frame.severity)
   }else{delete el.dataset.water61;delete el.dataset.level61}
   scene.classList.toggle('v-expanded',ctx.wide);el.classList.toggle('v-wide',ctx.wide);
   copy.inert=ctx.wide;
   $('v-mini').hidden=!ctx.wide;
   $('v-bottom').inert=ctx.wide;
   $('v-loupe').hidden=ctx.index!==3||ctx.wide;
 }
 function go(i,scroll=true,animate=true){
   i=clamp(i,0,last);
   if(scroll&&stepHeight)window.scrollTo({top:i*stepHeight,behavior:'instant'});
   if(i===ctx.index)return;
   timeLeft=0;
   const old=ctx.index;
   const rect=$('v-window').getBoundingClientRect();
   if(i===4&&old!==5)ctx.demo=ctx.main;
   const fallback=['source','input','adjust','smooth','compare','compare','strips'];
   if(i===6)scan.value=94;
   ctx.previous=false;
   if(i===6&&old===5){
     const v=ctx.exhibit;
     if(ctx.measured?.gallery.photos[v.case]?.archive)v.archiveId=v.case;
     v.cut=50
   }
   ctx.index=i;finished=false;ctx.mode=fallback[i];ctx.pointing=false;ctx.wide=false;
   if(i===2&&old!==3){ctx.x=160;ctx.y=90}
   ctx.zoom=1;ctx.focus=[.79,.46];
   ctx.cut=i===6?42:i===3?65:i===2?35:48;ctx.weights=false;drag=null;
   ctx.channel=old===2&&i===3||old===3&&i===2?ctx.channel:1;
   settle();render(animate&&old>=0);changeAddress(i);
   if(!ctx.playing)playStatus(false);
   if(!ctx.reduced&&animate&&old>=0){
     const dir=old<i?1:-1;
     copy.getAnimations().forEach(a=>a.cancel());
     copy.animate([{opacity:0,translate:'0 '+dir*20+'px'},{opacity:1,translate:'0 0'}],{duration:480,easing:'cubic-bezier(.17,.74,.3,1)'});
     const plane=$('v-plane'),now=win.getBoundingClientRect();
     plane.getAnimations().forEach(a=>a.cancel());
     // FLIP moves one surviving plane between a full-bleed cover and a 16:9 proof.
     // Use a uniform scale, so a moving frame never stretches the photograph.
     const k=Math.max(rect.width/now.width,rect.height/now.height);
     const dx=rect.left+rect.width/2-now.left-now.width/2,dy=rect.top+rect.height/2-now.top-now.height/2;
     if(rect.width&&now.width&&Number.isFinite(k)&&(Math.abs(dx)>1||Math.abs(k-1)>.01))
       plane.animate([{transform:`translate(${dx}px,${dy}px) scale(${k})`},{transform:'none'}],{duration:760,easing:'cubic-bezier(.16,.75,.24,1)'})
   }
 }
 function size(){
   stepHeight=track.firstElementChild.getBoundingClientRect().height;
   if(ctx.index>=0)window.scrollTo({top:stepHeight*ctx.index,behavior:'instant'})
 }
 function showMode(m,fromAction=true){
   if(!(m in stages||m in pairs||m==='strips'))return;
   settle();
   ctx.mode=m;ctx.pointing=false;
   if(split())ctx.cut=ctx.index===2?35:ctx.index===3?65:48;
   showImages(fromAction);setActive('v-stages','view-'+m);
   if($('v-score'))renderScore();
   if($('v-actions').querySelector('[data-v="pick"]'))$('v-actions').querySelector('[data-v="pick"]').setAttribute('aria-pressed','false');
   positionPin();
   const truth=el.querySelector('[data-v="truth"]');
   if(truth)truth.innerHTML=(m==='strips'?'Compare full frame':'See all three')+' '+icon('input');
   say(m==='strips'?stripLabel():split()?splitLabel(...split()):stages[m])
 }
 function choosePixel(x,y){
   ctx.x=clamp(x,0,319);ctx.y=clamp(y,0,179);
   if(ctx.zoom>1&&!drag){
     const h=.5/ctx.zoom;
     const pos=[(ctx.x+.5)/320,(ctx.y+.5)/180];
     if(pos.some((n,j)=>Math.abs(n-clamp(ctx.focus[j],h,1-h))>h*.92))zoomTo(ctx.zoom,pos)
   }
   positionPin();showMath()
 }
 function zoom(value){
   const where=ctx.index===2||ctx.index===3?[(ctx.x+.5)/320,(ctx.y+.5)/180]:[.79,.46];
   zoomTo(value||zoomLevels[(zoomLevels.indexOf(ctx.zoom)+1)%zoomLevels.length],where);
   say('Magnification '+ctx.zoom+'×');
   if(!ctx.index){const b=el.querySelector('[data-v="detail"]');b.textContent=ctx.zoom===1?'Look closer':'Return to frame'}
 }
 function enlarge(){
   if(!ctx.index)return;
   const focus=document.activeElement?.dataset?.v;
   ctx.wide=!ctx.wide;ctx.pointing=false;
   if(ctx.wide){
     ctx.priorZoom=ctx.zoom;ctx.priorFocus=[...ctx.focus];
     if(matchMedia('(max-aspect-ratio:9/10)').matches&&ctx.zoom===1)zoom(2)
   }else{ctx.zoom=ctx.priorZoom;ctx.focus=ctx.priorFocus}
   scope();actionBar();showImages();
   if(focus==='wide'||ctx.wide&&copy.contains(document.activeElement))$('v-actions').querySelector('[data-v="wide"]').focus({preventScroll:true});
 }
 function again(){
   timeLeft=0;
   ctx.main=ctx.demo=12;ctx.failure=0;ctx.x=160;ctx.y=90;ctx.channel=1;
   if(ctx.index===0){zoom(1);render()}else go(0)
 }
 function menu(){
   const panel=`<h2 id="sheetTitle">One frame. <em>Seven voices.</em></h2>
     <div class="v-menu">${scenes.map(s=>button('jump-'+s.i,
       '<span>'+num(s.i+1)+'</span><strong>'+esc(desk.lookup(s.slot)||s.short)+'</strong><small>'+s.name+' · '+s.seconds+'s</small>',ctx.index===s.i?'aria-current="step"':'')).join('')}</div>
     <p class="meta">${solo?'Play times this chapter only.':'Play allows five minutes for the seven speakers.'} Space pauses or resumes the current chapter.</p>
     <div class="tools">${button('rehearse-'+ctx.index,'Chapter evidence')+button('edit','Edit presenters')+button('motion',ctx.reduced?'Use full motion':'Reduce motion')+button('restart','Start over')}</div>
     <p class="meta">Scroll or swipe vertically to progress. Use ← and → for chapters, Space to play, E for evidence, M for this menu, P for presenters and T for chapter evidence. Use Z to zoom and F for a larger view. Escape returns to the story.</p>
     <p class="meta">Drag the split or focus it and use the arrow keys. Zoom centres on the markings or your chosen pixel. Drag a zoomed single image to pan. The images stay aligned.</p>
     <p class="meta">Speaking cues only. The last two parts are provisional. Use C for the full location study. Open the target replay from chapters five to seven.</p>
     ${ctx.measured?button('pr:results','Explore the 900 cases'):''}
     ${portable?'':'<p><a href="?present=CSE281&amp;edition=pipe">Previous PipeFollow presentation ↗</a> · <a href="?present=CSE281&amp;lab=pipe#exceptions">PipeFollow lab ↗</a> · <a href="DEFENSE.html#CSE281">All presenters ↗</a></p>'}`;
   sheet('Contents  /  CSE281',panel)
 }
 function sheet(tag,body){
   pause();drawer.dataset.page=tag.includes('Measured locations')?'paired':'course';$('sheetTag').textContent=tag;
   if(typeof body==='function')body(paper);else paper.innerHTML=body;
   if(!drawer.open)drawer.showModal();
   drawer.scrollTop=0;$('close').focus({preventScroll:true})
 }
 function exit(){if(drawer.open)drawer.close()}
 function showEvidence(i=ctx.index,focus=null){
   if(inTrial()){scores();return}
   sheet('Evidence  /  CSE281',evidence(d,current(),trace(),ctx.channel,scenes[i]));
   watchMatrix(d,current());
   if(focus)$(focus)?.scrollIntoView({block:'start',behavior:'instant'})
 }
 function rehearse(i=ctx.index){sheet('This chapter  /  '+num(i+1),rehearsal(scenes[i],desk,scenes))}
 function example(i){
   exit();
   ctx.exhibit=exhibition();
   ctx.main=ctx.demo=12;ctx.failure=0;ctx.channel=1;ctx.x=160;ctx.y=90;
   ctx.index=-1;go(i,true,false)
 }
 function speaker(){
   sheet('Presenters  /  CSE281',host=>desk.editor(host,i=>{exit();go(i)}))
 }
 function choose(){
   sheet('Synthetic target  /  CSE281',`<h2 id="sheetTitle">Try another <em>case.</em></h2>
    <p>Five illustrations outside the 600 scored pairs. We applied the same saved settings to a synthetic calibration target. Each comparison uses the unaltered target as its reference.</p>
    <div class="v-menu v-picker">${d.cases.map(picker).join('')}</div>`)
 }
 function picker(id){
   if(!cards.has(id))return waiting(id,'case');

       const r=cards.get(id);
       return button('case-'+id,`<img alt="" src="${r.urls.input}"><strong>${label(r)}</strong><small>${measured(r).outcome} · Synthetic · Demo ${id}</small>`,id===ctx.demo?'aria-current="true"':'')
     }
 function more(){
   const r=current();
   sheet('Separate comparisons  /  Demo '+r.id,`<h2 id="sheetTitle">Isolate a <em>step.</em></h2>
    <p>These comparisons use synthetic demo ${r.id} throughout. The normal sequence goes from input to adjusted to enhanced.</p>
    <div class="v-menu v-extra">${[
      ['strips','Scan three stages','Move one point across the input, adjustment and final image.'],
      ['adjust','Input vs adjusted','See the effect of the point operation.'],
      ['smooth','Adjusted vs enhanced','See what '+r.trace.filter+' smoothing changed.'],
      ['spatial','Filter alone','A separate check that leaves out colour adjustment.'],
      ['truth','Enhanced vs reference','Look for texture the output missed.'],
      ['compare','Input vs enhanced','Return to the full comparison.']
    ].map(([m,a,b])=>button('other-'+m,'<strong>'+a+'</strong><small>'+b+'</small>',ctx.mode===m?'aria-current="true"':'')).join('')}</div>`)
 }

 function playStatus(value){
   ctx.playing=value;
   $('play').textContent=value?'Ⅱ':finished?'↻':'▶︎';
   $('play').title=value?'Pause (Space)':'Play guided comparison (Space)';
   if(solo){
     const action=value?'Pause':timeLeft?'Resume':finished?'Repeat':'Time';
     $('play').title=action+' this chapter · '+scenes[ctx.index].seconds+'s (Space)';
     if(!value)$('readout').textContent=finished?'Time up · repeat or advance':'Solo · '+Math.ceil(timeLeft/1000||scenes[ctx.index].seconds)+'s'
   }
   $('play').setAttribute('aria-label',$('play').title)
 }
 // A short demonstration, separate from automatic chapter advance. This
 // reveals three saved arrays. The timings are for reading, never inference.
 function endStages(){
   if(!reel)return;
   clearTimeout(reel.timer);reel.animation?.cancel();reel.cover?.remove();reel=null;
   const btn=$('v-run');
   if(btn){
     btn.textContent='Play stages';btn.setAttribute('aria-label','Play processing stages');
     btn.removeAttribute('aria-pressed');renderScore()
   }
 }
 function runStages(){
   if(reel){
     if(!reel.waiting){
       clearTimeout(reel.timer);reel.animation?.finish();reel.waiting=true;
       $('v-run').textContent='Resume';$('v-run').setAttribute('aria-label','Resume processing stages')
     }else{reel.waiting=false;previewStep()}
     return
   }
   pause();reel={at:0};previewStep()
 }
 function previewStep(){
   const anim=reel;
   const keys=['input','point','both','compare'],k=keys[anim.at++];
   if(k==='compare'){endStages();scan.value=50;showMode('strips');return}
   const r=current(),old=keys[anim.at-2];
   showMode(k,false);
   const run=$('v-run');
   run.textContent='Pause';run.setAttribute('aria-label','Pause processing stages');run.setAttribute('aria-pressed','true');
   $('v-help').textContent=[
     '1 of 3 · Start with the input at 320 × 180. Follow the same patch.',
     '2 of 3 · Adjust each channel. PSNR is now '+fmt(r.scores.point[1])+' dB, before smoothing.',
     '3 of 3 · '+r.trace.filter+' smoothing follows the colour adjustment. Compare the fine texture.'
   ][anim.at-1];
   say($('v-help').textContent);
   if(old&&!ctx.reduced){
     const cover=document.createElement('div'),image=$('v-right').cloneNode(false);
     image.removeAttribute('id');image.src=r.urls[old];cover.className='v-cover';
     cover.append(image);$('v-photo').append(cover);
     const motion=cover.animate([{clipPath:'inset(0 0 0 0)'},{clipPath:'inset(0 100% 0 0)'}],{duration:1150,easing:'cubic-bezier(.4,0,.22,1)'});
     motion.onfinish=()=>cover.remove();anim.cover=cover;anim.animation=motion
   }
   anim.timer=setTimeout(()=>{if(reel===anim&&!anim.waiting)previewStep()},3800)
 }
 let deadline=0,timeLeft=0,clock=0,finished=false;
 const story=guided({course:'CSE281',chapters:scenes,halt:()=>pause(),reduced:()=>ctx.reduced,
   apply(i,step){
     if(i===0&&step.zoom){zoom(step.zoom);return}
     if(i===1){
       ctx.demo=ctx.main=step.water;ctx.mode='input';ctx.cut=48;
       ctx.zoom=1;ctx.focus=[.79,.46];ctx.pointing=false;render(true);return
     }
     if(i===2){
       ctx.channel=step.channel;setActive('v-ops','channel-'+step.channel);showMath();return
     }
     if(i===3){
       ctx.weights=step.weights;showMath();
       const button=el.querySelector('[data-v=weights]');
       if(button){button.textContent=ctx.weights?'Show pixel values':'Show filter weights';button.setAttribute('aria-pressed',ctx.weights)}
       return
     }
     if(i>=4){
       Object.assign(ctx.exhibit,step);
       if(inTrial()){
         displayed();
         if(!ctx.reduced)pr.querySelector('.p59-right')?.animate([{opacity:.66,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'})
       }
     }
   }
 });
 function pause(complete=false){
   story?.pause();
   clearTimeout(timer);clearInterval(clock);cancelAnimationFrame(request);revision++;endStages();
   if(ctx.playing){
      timeLeft=complete?0:Math.max(1,deadline-performance.now());
      $('readout').textContent=scenes[ctx.index].act;playStatus(false)
   }
 }
 function animatePlay(advance=false){
   const mark=++revision,i=ctx.index,ms=timeLeft||scenes[i].seconds*1000;
   const start=performance.now();
   deadline=(advance?deadline:start)+ms;timeLeft=0;
   const tick=()=>{
     const label=Math.max(0,Math.ceil((deadline-performance.now())/1000))+'s';
     $('play').textContent=label;$('readout').textContent=label+' · '+scenes[i].act;
     story?.visit(i,scenes[i].seconds*1000-(deadline-performance.now()))
   };
   clearInterval(clock);tick();clock=setInterval(tick,400);
   if(!ctx.reduced&&split()){
     const glide=time=>{
       if(revision!==mark||ctx.index!==i)return;
       const delta=clamp((time-start-1900)/6700,0,1);
       if(delta>0)wipe(49-42*Math.sin(2*Math.PI*delta));
       if(delta<1)request=requestAnimationFrame(glide)
     };
     request=requestAnimationFrame(glide)
   }
   timer=setTimeout(()=>{
     if(mark!==revision)return;
     if(solo||i===last){finished=true;pause(true);say('Time up. Repeat or advance when ready.');return}
     go(i+1);animatePlay(true)
   },Math.max(0,deadline-performance.now()))
 }
 function togglePlay(){
   endStages();
   if(ctx.playing){pause();return}
   if(!solo&&finished)again();
   finished=false;
   if(ctx.wide)enlarge();
   if(ctx.pointing)showMode(ctx.mode,false);
   playStatus(true);animatePlay()
 }
 function action(v,b){
   if(v.startsWith('pr:')){pause();actTrial(v);return}
   const [kind,key]=v.split('-');
   if(kind==='stages'){runStages();return}
   pause();
   if(['restart','jump','case','other'].includes(kind))exit();
   if(kind==='jump')go(Number(key));
   else if(kind==='begin')go(1);
   else if(kind==='restart')again();
   else if(kind==='detail')zoom(ctx.zoom===1?2:1);
   else if(kind==='zoom')zoom();
   else if(kind==='wide')enlarge();
   else if(kind==='pick'){
     ctx.pointing=!ctx.pointing;
     b.setAttribute('aria-pressed',ctx.pointing);
     showImages();positionPin();
     if(ctx.pointing)say('Select a pixel on the target or use the arrow keys. Escape finishes selection.')
   }else if(kind==='channel'){
     ctx.channel=Number(key);
     setActive('v-ops',v);
     const w=el.querySelector('[data-v="weights"]');if(w)w.setAttribute('aria-pressed',ctx.weights);
     showMath()
   }else if(kind==='weights'){
     ctx.weights=!ctx.weights;showMath();
     b.textContent=ctx.weights?'Show pixel values':'Show filter weights';
     b.setAttribute('aria-pressed',ctx.weights)
   }else if(['case','blue','water'].includes(kind)){
     const id=Number(key);
     if(!cards.has(id))return;
     if(kind==='case'){
       if(ctx.index!==4)go(4,true,false);
       ctx.demo=id
     }
     if(kind==='blue')ctx.failure=id;
     if(kind==='water'){ctx.main=id;ctx.demo=id}
     ctx.mode=kind==='water'?'input':'compare';ctx.cut=48;
     ctx.zoom=1;ctx.focus=[.79,.46];ctx.pointing=false;
     render(true);
     if(kind!=='case')el.querySelector('[data-v="'+v+'"]')?.focus({preventScroll:true});
     say(label(current())+' · '+(kind==='water'?'Channel values '+trace().before.join(', '):measured(current()).outcome));
   }else if(kind==='view'||kind==='other')showMode(key);
   else if(kind==='truth'){
     showMode(ctx.mode==='strips'?'compare':'strips');
   }else if(kind==='details')showEvidence(ctx.index,ctx.index===3?'v-why':'v-point');
   else if(kind==='rehearse')rehearse(Number(key));
   else if(kind==='example')example(Number(key));
   else if(kind==='summary')showEvidence(5);
   else if(kind==='motion'){
     ctx.reduced=!ctx.reduced;switchMotion();
     b.textContent=ctx.reduced?'Use full motion':'Reduce motion'
   }else if(kind==='cases')choose();
   else if(kind==='extras')more();
   else if(kind==='edit')speaker()
 }
 for(const host of [paper,el])host.addEventListener('click',e=>{
   const b=e.target.closest('button[data-v]');
   if(b)action(b.dataset.v,b)
 });
 $('back').onclick=()=>{pause();go(ctx.index-1)};
 $('next').onclick=()=>{pause();go(ctx.index+1)};
 $('play').onclick=togglePlay;
 $('proof').onclick=()=>showEvidence();
 $('count').onclick=$('list').onclick=menu;
 desk.button.onclick=speaker;
 $('close').onclick=exit;
 drawer.addEventListener('click',e=>{if(e.target===drawer){
   const r=drawer.getBoundingClientRect();
   if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom)exit()
 }});
 slider.oninput=()=>{pause();settle();wipe(Number(slider.value))};
 scan.oninput=()=>{pause();scanDetail()};
 function atPointer(ev){
   const bounds=$('v-right').getBoundingClientRect();
   return [Math.floor(320*(ev.clientX-bounds.left)/bounds.width),Math.floor(180*(ev.clientY-bounds.top)/bounds.height)]
 }
 function setPointer(ev){
   if(!drag||ev.pointerId!==drag.id)return;
   const r=win.getBoundingClientRect();
   if(ctx.pointing){choosePixel(...atPointer(ev));return}
   if(drag.type==='split'){wipe(100*(ev.clientX-r.left)/r.width);return}
   if(drag.type==='strips'){scan.value=100*(ev.clientX-r.left)/r.width;scanDetail();return}
   const half=.5/ctx.zoom;
   zoomTo(ctx.zoom,drag.focus.map((v,i)=>clamp(v-(i?ev.clientY-drag.y:ev.clientX-drag.x)/((i?r.height:r.width)*ctx.zoom),half,1-half)))
 }
 win.addEventListener('pointerdown',ev=>{
   if(ev.button!==0||!ev.isPrimary)return;
   pause();settle();
   if(ev.target===scan||ctx.mode!=='strips'&&!ctx.pointing&&!split()&&ctx.zoom===1)return;
   const half=.5/ctx.zoom;
   drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,focus:ctx.focus.map(v=>clamp(v,half,1-half)),type:ctx.mode==='strips'?'strips':split()?'split':'pan'};
   if(split()&&!ctx.pointing){slider.focus({preventScroll:true});ev.preventDefault()}
   if(ctx.mode==='strips'){scan.focus({preventScroll:true});ev.preventDefault()}
   win.setPointerCapture(ev.pointerId);win.classList.add('v-dragging');setPointer(ev)
 });
 win.addEventListener('pointermove',setPointer);
 const release=e=>{if(e.pointerId===drag?.id){drag=null;win.classList.remove('v-dragging')}};
 for(const name of ['pointerup','pointercancel','lostpointercapture'])win.addEventListener(name,release);
 document.addEventListener('keydown',e=>{
   if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||drawer.open||$('theatre60')?.open)return;
   if(e.target.closest('#paired59 select,#paired59 input'))return;
   if(e.key.toLowerCase()==='c'&&ctx.measured){e.preventDefault();scores();return}
   if(inTrial()&&['z','f'].includes(e.key.toLowerCase())){
      if(ctx.index===6){pause();actTrial('pr:zoom')}
      e.preventDefault();return
   }
   const key=e.key.toLowerCase(),arrow=['arrowdown','arrowright','arrowup','arrowleft'].includes(key);
   if(key==='escape'){
     if(ctx.pointing)action('pick',$('v-actions').querySelector('[data-v="pick"]'));
     else if(ctx.wide)enlarge();else{pause();if(e.target===slider||e.target===scan)e.target.blur()}return
   }
   if(ctx.pointing&&arrow){
     e.preventDefault();
     const step=e.shiftKey?10:1;
     choosePixel(ctx.x+step*((key==='arrowright')-(key==='arrowleft')),ctx.y+step*((key==='arrowdown')-(key==='arrowup')));return
   }
   if((e.target===slider||e.target===scan)&&(arrow||['home','end','pageup','pagedown'].includes(key)))return;
   if(key===' '&&e.target.closest('button,input,a,select,summary'))return;
   if(e.target.closest('select,textarea,input:not([type="range"]),[contenteditable="true"]'))return;
   if(arrow||['home','end','pageup','pagedown'].includes(key)){
     pause();go(key==='home'?0:key==='end'?last:ctx.index+(['arrowleft','arrowup','pageup'].includes(key)?-1:1))
   }else if(key==='m')menu();
   else if(key==='p')speaker();
   else if(key==='t')rehearse();
   else if(key==='e')showEvidence();
   else if(key===' '){if(reel)runStages();else togglePlay()}
   else if(key==='f'){pause();enlarge()}
   else if(key==='z'){pause();zoom()}
   else if(key==='r'){pause();again()}
   else return;
   e.preventDefault()
 });
 function switchMotion(){
   document.documentElement.classList.toggle('v-still',ctx.reduced);
   document.documentElement.classList.toggle('v-full',!ctx.reduced);
   if(ctx.reduced){settle();for(const a of el.getAnimations({subtree:true}))a.cancel()}
 }
 playMotion.addEventListener('change',()=>{ctx.reduced=playMotion.matches;switchMotion();pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 window.addEventListener('resize',size);
 window.addEventListener('hashchange',()=>{pause();desk.receive();go(defaultStop())});
 window.addEventListener('scroll',()=>{
   if(adjusting||!stepHeight||drawer.open)return;
   adjusting=true;
   requestAnimationFrame(()=>{
     adjusting=false;
     const v=clamp(Math.round(scrollY/stepHeight),0,last);
     if(v!==ctx.index&&!drawer.open){pause();go(v,false)}
   })
 },{passive:true});
 history.scrollRestoration='manual';
 // A late comparison can enable its own control without replacing the active
 // slide, a selected pixel, keyboard focus or an examiner's open dialog.
 stream.changes.addEventListener('update',()=>{
   for(const el of document.querySelectorAll('[data-wait61]')){
     const id=Number(el.dataset.wait61);
     if(!cards.has(id))continue;
     const name=el.dataset.v;
     if(name==='pr:previous'){
       el.disabled=false;el.textContent='Visibility replay';delete el.dataset.wait61
     }else el.outerHTML=name.startsWith('case-')?picker(id):waterOption(id,name.split('-')[0])
   }
 });
 stream.complete.catch(()=>{
   noticeProblem=true;
   for(const b of document.querySelectorAll('[data-wait61]'))b.textContent='Reload to retry';
   say('Some extra targets could not be verified. Reload to retry.')
 });
 size();switchMotion();go(defaultStop(),true,false);
 playStatus(false);
 if(!$('dip-results59'))liveStage=stage({course:'CSE281',desk,chapters:scenes,pause:()=>pause(),notes,getIndex:()=>ctx.index,go});
 document.addEventListener('pause61',()=>pause());
 $('loading').hidden=true;
 const check=showOptions.get('check');
 if(ctx.measured&&(check==='records'||check==='team'))scores(false,check==='team');
 if(reserve&&story){
   // A projector can take time to wake. Wait for the presenter, keeping the same play button.
   const play=$('play');
   play.title='Start the 4:45 presentation (Space) · 15 seconds held in reserve';
   play.setAttribute('aria-label',play.title);
   $('readout').textContent='Ready · 4:45';
   story.ready();
 }else story?.play(togglePlay);
}
