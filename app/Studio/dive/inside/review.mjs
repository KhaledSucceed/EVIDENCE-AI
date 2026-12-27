// Public, read-only entry for the common 35-stop camera. No network transport to Python.
import {shots,course,firstView as first,finalView as last,itinerary,clamp,defaults,escape as esc} from './core/route.mjs';
import {loadBank} from './data/review-bank.mjs';
import {read,directory,evidencePage} from './story/reading-room.mjs';
import {address} from './data/topology.mjs';
const $=id=>document.getElementById(id);
function lettering(){
 const host=$('markers'),cache=[];
 return (items,opacity,frame)=>{
   if(opacity<.15){host.hidden=true;return}
   host.hidden=false;host.style.opacity=opacity;
   const w=innerWidth,h=innerHeight,mobile=w<=700;
   const rects=[],a=frame.top,b=frame.bottom,x0=frame.left,x1=frame.right;
   const max=mobile?5:8,top=mobile&&h>724?92:63,bottom=h-(mobile?70:90);let n=0;
   for(const v of items.slice().sort((a,b)=>((b.active?15:0)+(b.priority||0))-((a.active?15:0)+(a.priority||0)))){
     if(n>=max)break;
     const caption=String(v.caption??''),reading=String(v.reading??'');
     if((!caption&&!reading)||caption.length+reading.length>(mobile?42:58))continue;
     let d=cache[n];
     if(!d){
       d=document.createElement('div');d.append(document.createElement('span'),document.createElement('strong'));host.append(d);cache.push(d)
     }
     d.hidden=false;
     if(d.firstChild.textContent!==caption)d.firstChild.textContent=caption;
     if(d.lastChild.textContent!==reading)d.lastChild.textContent=reading;
     d.className=v.active?'hot':'';
     const width=d.offsetWidth,height=d.offsetHeight;
     let x=clamp(v.x+(v.dx||0)-width*.5,10,w-width-10),y=v.y+(v.dy??-23)-height*.5;
     const collision=y=>y<top||y+height>bottom||x<x1+8&&x+width>x0-8&&y<b+9&&y+height>a-9||
        rects.some(([l,t,r,u])=>x<r+3&&x+width>l-3&&y<u+3&&y+height>t-3);
     if(collision(y)){
       y=v.y-(v.dy??-23)-height*.5;
       if(collision(y))continue
     }
     rects.push([x,y,x+width,y+height]);n++;
     d.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
   }
   for(;n<cache.length;n++)cache[n].hidden=true
 }
}
const ease=x=>x*x*(3-2*x);
const fromAddress=()=>clamp(shots.findIndex(t=>t.id===location.hash.slice(1)),first,last);
export async function start(){
 const scene=$('scene'),lens=$('lens'),sheet=$('drawer'),paper=$('paper'),tape=$('tape').firstElementChild,markers=lettering();
 const status=(label,t)=>{$('notice').textContent=label;$('meter').value=t};
 const prefs=matchMedia('(prefers-reduced-motion:reduce)');
 let motion=!prefs.matches,settings=defaults(),courseTrack=itinerary(settings),i=fromAddress(),p=i,playing=false,fly=null,clock=0,frame=null,proof,mode='',tip='',dirty=true;
 let previous=performance.now(),committed=0,elapsed=0,cinema=null,dead=false,pending=0;
 const cinemaImport=import('./scene/cinema.mjs').then(lib=>({lib}),error=>({error}));
 const ctx=await loadBank(status),{o,api,bank}=ctx;
 const drawCtx={o,api,settings,edits:{}};
 const nav=$('routes').querySelectorAll('a');
 nav[['', 'CSE281','AIE231','AIE241'].indexOf(course||'')].setAttribute('aria-current','page');
 if('scrollRestoration'in history)history.scrollRestoration='manual';
 function layout(){
   courseTrack=itinerary(settings);
   $('track').style.height=Math.ceil(courseTrack.end+innerHeight)+'px';
   window.scrollTo(0,courseTrack.offset(p));
   dirty=true;frame=null
 }
 layout();
 function addressBar(){
   const hash='#'+shots[i].id;
   if(location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash)
 }
 function playback(on){
   if(on&&i===last&&p>=last-.001){seek(first,true)}
   playing=on;elapsed=0;fly=null;
   $('play').textContent=playing?'Ⅱ':'▶';
   $('play').setAttribute('aria-label',playing?'Pause guided journey':'Play guided journey');
   dirty=true
 }
 function switchStop(next){
    i=next;
    if(i===17&&o.index!==5064){ctx.setRow(5064)}
    if(i===18&&!['0','negated'].includes(o.mKey))ctx.choose('0');
    if(i===22)o.mModel=1;
    if(i===23)o.mModel=0;
    if(i===31){pair(false)}
    if(i===32&&!['0','negated'].includes(o.mKey))ctx.choose('0');
    refresh()
 }
 function pair(other){
   for(const [n,key] of (other?['25','conflict']:['0','negated']).entries()){
     const q=bank.mission.traces[key];
     o.mAttempts[n]={draft:q.input,answer:q,issue:'',expect:q.expected||''}
   }
   o.mSlot=0
 }
 function refresh(keep=false){
    const t=shots[i];proof=read(ctx,i);
    const [one,two]=proof.title.split('*');
    scene.dataset.i=i;scene.dataset.side=t.side;
    const heading=esc(one)+'<br><em>'+esc(two)+'</em>';
    if($('title').innerHTML!==heading)$('title').innerHTML=heading;
    $('chapter').textContent=proof.chapter;
    $('storyline').textContent=proof.copy;$('value').textContent=proof.value;
    const focused=document.activeElement,hasFocus=$('interaction').contains(focused),key=focused?.dataset?.key,what=focused?.dataset?.do;
    if(keep){
       // Retain the focused slider and its pointer capture throughout a drag.
       const flip=$('interaction').querySelector('[data-do="flip"]');
       if(flip)flip.textContent=o.metres?'90 cm':'89 cm'
    }else{
       $('interaction').innerHTML=proof.controls;
       if(hasFocus){
         const next=$('interaction').querySelector(key?'[data-key="'+key+'"]':'[data-do="'+what+'"]')||$('interaction').querySelector('button,select,input');
         next?.focus({preventScroll:true})
       }
    }
    $('count').textContent=proof.number;$('readout').textContent=course||'Inspection robot';
    $('caption').textContent=tip||proof.caption;
    $('back').disabled=i===first;$('next').disabled=i===last;
    if(i===last&&!$('interaction').querySelector('[data-do="restart"]')){
       const b=document.createElement('button');b.textContent='Replay ↺';b.dataset.do='restart';$('interaction').appendChild(b)
    }
    frame=null;dirty=true
 }
 function seek(j,immediate=false){
   playback(false);j=clamp(j,first,last);
   if(!motion||immediate||Math.abs(p-j)>1.85){
     p=j;scrollTo(0,courseTrack.offset(p));switchStop(j);addressBar();return
   }
   fly={from:p,to:j,at:performance.now(),duration:(605+195*Math.abs(p-j))/settings.speed};dirty=true
 }
 function advance(n){seek((fly?fly.to:i)+n)}
 function fallback(reason){
   if(dead)return;
   dead=true;cinema=null;tip='3D unavailable · measured values remain active';
   document.body.classList.add('reading');$('caption').textContent=tip;dirty=true;
   $('lens').setAttribute('data-fallback',String(reason?.message||reason))
 }
 function paperView(next){
   playback(false);mode=next;
   $('sheetTag').textContent=next==='evidence'?proof.number+'   /   Evidence':'Presentation director';
   paper.innerHTML=next==='evidence'?evidencePage(proof):directory(i,settings,motion);
   if(next==='evidence'&&proof.data)$('raw').addEventListener('toggle',()=>{
      if($('raw').open)$('raw').querySelector('pre').textContent=JSON.stringify(proof.data,null,2)
   });
   if(!sheet.open)sheet.showModal();
   sheet.scrollTop=0;dirty=true
 }
 const openMenu=()=>paperView('menu');
 const openProof=()=>paperView('evidence');
 function save(){
   const out={stop:shots[i].id,source:proof.provenance,measurement:proof.value,selection:proof.data,course_reference:proof.topic,software_review:true,motor_output:false};
   const link=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}));
   link.href=u;link.download='Evidence-'+shots[i].id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(u),2500)
 }
 function run(k){
   if(k==='export'){save();return}
   if(k==='proof'){openProof();return}
   if(k==='motion'){motion=!motion;openMenu();return}
   if(k==='reset'){
     ctx.reset();Object.assign(settings,defaults());layout();switchStop(i);sheet.close();return
   }
   if(k==='next'){advance(1);return}
   if(k==='restart'){ctx.reset();seek(first,true);return}
   if(k==='gate'){seek(32);return}
   if(k==='miss'){seek(27);return}
   playback(false);
   if(k==='blue')o.blue=o.blue?0:2;
   if(k==='cloud')o.metricCase=o.source*15+o.blue;
   if(k==='forty'){o.source=Math.floor(o.metricCase/15);o.metricCase=null;o.blue=0}
   if(k==='after')o.after=1-o.after;
   if(k==='reverse')o.backStep=(o.backStep+1)%3;
   if(k==='flip')ctx.setSweep(o.metres?100:0);
   if(k==='negate')ctx.choose(o.mKey==='0'?'negated':'0');
   if(k==='original')ctx.choose('0');
   if(k==='pair')pair(o.mAttempts[0].answer.input===bank.mission.traces['0'].input);
   if(k==='withhold')o.mWithheld=o.mSerial===o.mWithheld?null:o.mSerial;
   refresh()
 }
 function change(k,v,keep=false){
   if(typeof k!=='string')return;
   playback(false);
   const n=Number(v);
   switch(k){
    case 'case':ctx.setFrame(n);break;
    case 'row':ctx.setRow(n);break;
    case 'channel':o.ch=n;break;
    case 'sweep':ctx.setSweep(n-8900);break;
    case 'distance':ctx.setSweep(n);break;
    case 'mKey':case 'request':ctx.choose(String(v));break;
    case 'mPart':o.mPart=n;o.mEntry=bank.mission.rows.find(row=>row.split===['train','validation','test'][n]).id;break;
    case 'architecture':o.architecture=n;o.epoch=bank.history.runs[n].best;o.replayUnit=null;break;
    case 'pair':o.source=n;break;
    case 'edge':{
       const h=address(n,bank.record);o.hotEdge=n;
       for(const t of ['unit','input','out'])if(Number.isInteger(h[t]))o[t]=h[t];break
    }
    case 'mWord':o.mWord=n;o.mHit=-1;break;
    case 'mLookup':o.mLookup=n;break;
    case 'mModel':o.mModel=n;o.mWord=0;o.mHit=-1;break;
    case 'mError':o.mError=n;o.mWitness=-1;break;
    case 'unit':if(i===16)o.replayUnit=n;else o.unit=n;break;
    case 'mTest':case 'mEntry':case 'mEpoch':case 'mTrue':case 'mGuess':case 'mClass':case 'mSum':case 'mRule':
    case 'mWitness':case 'mPOS':case 'mHit':case 'mSlot':case 'mTagger':case 'mToken':
    case 'input':case 'out':case 'stage':case 'tap':case 'epoch':case 'weight':case 'metricCase':case 'ch':case 'review':
       if(Number.isInteger(n))o[k]=n;break;
    default:return
   }
   refresh(keep)
 }
 function move(t){
    const dt=Math.min(.09,Math.max(0,(t-previous)*.001));previous=t;
    if(document.hidden)return;
    if(!sheet.open){
      if(fly){
         const frac=clamp((t-fly.at)/fly.duration);
         p=fly.from+(fly.to-fly.from)*ease(frac);scrollTo(0,courseTrack.offset(p));
         if(frac===1){p=fly.to;fly=null}
         dirty=true
      }else if(playing){
         elapsed+=dt*settings.speed;
         const duration=shots[playAt].seconds,ratio=clamp(elapsed/duration);
         const q=motion?ease(clamp((ratio-.69)/.31)):(ratio===1?1:0);
         p=Math.min(last,playAt+q);scrollTo(0,courseTrack.offset(p));
         if(ratio>=1){elapsed=0;if(playAt>=last)playback(false);else playAt++}
         dirty=true
      }else{
         const next=courseTrack.position(scrollY);
         if(Math.abs(next-p)>.00052){
            const delta=next-p,amount=motion&&settings.damping>.001?1-Math.exp(-dt/settings.damping):1;
            p=Math.abs(delta)<.004?next:p+delta*amount;dirty=true
         }
      }
    }
    if(dirty||(!sheet.open&&motion&&cinema)){
      const stop=clamp(Math.round(p),first,last);
      if(i!==stop)switchStop(stop);
      const fraction=Math.abs(i-p),transit=motion&&!!cinema?ease(clamp((fraction-.152)/.334)):0;
      const alpha=1-transit*.95;
      $('story').style.opacity=alpha;$('shade').style.opacity=1-transit*.78;
      $('story').style.pointerEvents='none';
      $('interaction').style.pointerEvents=alpha>.5?'auto':'none';
      tape.style.transform='scaleX('+clamp((1+p-first)/(last-first+1))+')';
      if(location.hash.slice(1)!==shots[i].id&&(!fly||fraction<.02)&&t-committed>180){addressBar();committed=t}
      if(!frame)frame=$('story').getBoundingClientRect();
      if(cinema){
        if(motion&&!sheet.open)clock+=dt;
        try{
           const tags=cinema.render({...drawCtx,p,t:clock,dt:motion?dt:0,motion:motion&&!sheet.open,layer:null});
           markers(tags,alpha,frame)
        }catch(err){console.error(err);fallback(err)}
      }
      dirty=false
    }
 }
 let playAt=first;
 function toggle(){
    if(!playing){playAt=i>=last?first:i;p=playAt;scrollTo(0,courseTrack.offset(p))}
    playback(!playing)
 }
 function animate(t){move(t);requestAnimationFrame(animate)}
 switchStop(i);
 const result=await cinemaImport;
 try{
    if(result.error)throw result.error;
    cinema=result.lib.makeCinema(lens,fallback);
    await cinema.ready;
    await cinema.prepare({...drawCtx,p},(m,q)=>status(m,.26+.74*q));
 }catch(err){fallback(err)}
 lens.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fallback('Graphics context lost')});
 $('loading').hidden=true;
 $('back').onclick=()=>advance(-1);$('next').onclick=()=>advance(1);$('play').onclick=toggle;
 $('list').onclick=$('count').onclick=openMenu;$('proof').onclick=openProof;
 $('close').onclick=()=>sheet.close();
 sheet.addEventListener('close',()=>{dirty=true;mode='';frame=null});
 sheet.addEventListener('click',e=>{if(e.target===sheet&&e.clientX<sheet.getBoundingClientRect().left)sheet.close()});
 document.addEventListener('click',e=>{
   const el=e.target.closest('[data-do],[data-jump]');if(!el)return;
   if(el.hasAttribute('data-jump')){sheet.close();seek(Number(el.dataset.jump),true)}
   else run(el.dataset.do)
 });
 document.addEventListener('input',e=>{
   const el=e.target,k=el.dataset.setting;
   if(k){
      const v=el.valueAsNumber;settings[k]=v;
      el.nextElementSibling.textContent=v;if(k==='pace')layout();
      dirty=true;return
   }
   if(el.dataset.key){
     const keep=el.type==='range';
     if(keep)el.nextElementSibling.textContent=el.value;
     change(el.dataset.key,el.value,keep)
   }
 });
 document.addEventListener('keydown',e=>{
    if(sheet.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable]'))return;
    const key=e.key.toLowerCase();
    if(['arrowdown','arrowright','pagedown'].includes(key))advance(1);
    else if(['arrowup','arrowleft','pageup'].includes(key))advance(-1);
    else if(key==='home')seek(first,true);
    else if(key==='end')seek(last,true);
    else if(key===' '&&!e.target.closest('button,a'))toggle();
    else if(key==='e')openProof();
    else if(key==='m')openMenu();
    else if(key==='escape')playback(false);
    else return;
    e.preventDefault()
 });
 const interrupt=()=>{if(!sheet.open&&(playing||fly))playback(false)};
 addEventListener('wheel',interrupt,{passive:true});addEventListener('touchstart',e=>{if(!e.target.closest('#play'))interrupt()},{passive:true});
 addEventListener('hashchange',()=>seek(fromAddress(),true));
 addEventListener('resize',()=>{clearTimeout(pending);pending=setTimeout(layout,90)});
 document.fonts.ready.then(()=>{frame=null;dirty=true});
 prefs.addEventListener('change',()=>{motion=!prefs.matches;dirty=true});
 lens.addEventListener('pointermove',e=>{
    if(!cinema||e.pointerType==='touch')return;
    const {clientX:x,clientY:y}=e;
    if(motion){cinema.hover.x=2*x/innerWidth-1;cinema.hover.y=2*y/innerHeight-1}
    const hit=cinema.pickAt(x,y);
    lens.style.cursor=hit?'pointer':'';lens.title=hit?.title||''
 });
 lens.addEventListener('click',e=>{
    const hit=cinema?.pickAt(e.clientX,e.clientY);
    if(hit)change(hit.kind,hit.value)
 });
 // Read-only inspection for the presenter and acceptance tests.
 Object.defineProperty(window,'reviewState',{get:()=>({
   id:shots[i].id,i,p,course,first,last,playing,motion,markerCount:[...$('markers').children].filter(x=>!x.hidden).length,
   graphics:cinema?{at:cinema.view.at,camera:cinema.view.camera?.slice(),calls:cinema.view.calls,triangles:cinema.view.triangles,renderer:cinema.view.renderer,
      picks:cinema.picks.map(({kind,value,x,y})=>({kind,value,x,y}))}:null,
   input:o.index,case:bank.frame.id,request:o.mKey,epoch:o.epoch,settings:{...settings},motor_output:false
 })});
 addressBar();layout();move(performance.now());requestAnimationFrame(animate)
}
