// Public, read-only entry for the common 35-stop camera. No network transport to Python.
import {shots,course,firstView as first,finalView as last,itinerary,readableStop,clamp,defaults,escape as esc} from './core/route.mjs';
import {descent} from './scene/tide61.mjs';
import {workshop} from './scene/workshop61.mjs';
import {loadBank} from './data/review-bank.mjs?v=47';
import {read,directory,evidencePage} from './story/reading-room.mjs?v=47';
import {studies,begin,finish,changeLook,inLens} from './scene/recheck.mjs';
import './scene/code-window.mjs?v=60';
import {attachDefense} from './scene/defend.mjs';
import {address} from './data/topology.mjs';
import {chosen} from './data/request.mjs';
import {speakerDesk} from './scene/presenter-desk.mjs?v=59';
const $=id=>document.getElementById(id);
const speakingRoute=(!course||course==='CSE281'||course==='AIE241')&&new URLSearchParams(location.search).get('talk')!=='0';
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
     if(d.hidden)d.hidden=false;
     if(d.firstChild.textContent!==caption)d.firstChild.textContent=caption;
     if(d.lastChild.textContent!==reading)d.lastChild.textContent=reading;
     d.classList.toggle('hot',!!v.active);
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
   for(;n<cache.length;n++)if(!cache[n].hidden)cache[n].hidden=true
 }
}

const ease=x=>x*x*(3-2*x);
const fromAddress=()=>clamp(shots.findIndex(t=>t.id===location.hash.slice(1)),first,last);
export async function start(){
 const scene=$('scene'),lens=$('lens'),sheet=$('drawer'),paper=$('paper'),tape=$('tape').firstElementChild,markers=lettering();
 const status=(label,t)=>{$('notice').textContent=label;$('meter').value=t};
 const stage=speakerDesk({shots,course,first,last,speakingRoute,esc});
 const prefs=matchMedia('(prefers-reduced-motion:reduce)');
 let motion=!prefs.matches,settings=defaults(),courseTrack=itinerary(settings),i=fromAddress(),p=i,playing=false,fly=null,clock=0,frame=null,proof,mode='',tip='',dirty=true;
 let previous=performance.now(),committed=0,elapsed=0,cinema=null,dead=false,pending=0;
 let currentHash=location.hash,landing=null,addressed=null;
 const readingOnly=new URLSearchParams(location.search).get('graphics')==='read';
 const surface=!course&&!readingOnly?descent({scene,lens,pref:prefs}):null;
 surface?.(p,motion);
 const cinemaImport=readingOnly?Promise.resolve(null):import('./scene/cinema.mjs?v=59.3').then(lib=>({lib}),error=>({error}));
 const talkImport=speakingRoute?(async()=>{
   try{
     const lib=await import('./scene/talk.mjs?v=55');
     for(let attempt=0;attempt<2;attempt++){
       try{return {...await lib.loadTalk(course),paper:lib.talkPaper}}
       catch(e){
        if(attempt||!/(fetch|timed? out|aborted|network|interrupted)/i.test(String(e?.message)))throw e;
        await new Promise(ready=>setTimeout(ready,360))
       }
     }
   }catch(e){console.warn('Recorded discussion unavailable.',e);return null}
 })():null;
 const ctx=await loadBank(status),{o,api,bank}=ctx;
 const talk=await talkImport;
 // Open the return on the pipe that began the investigation.
 const resetSelection=()=>{
   if(talk&&!course&&params.get('baseline')!=='1')o.review=0
 };
 if(speakingRoute&&!talk)tip='Discussion data unavailable · showing the earlier study. Reload to retry.';
 let credited='';
 let lesson=null,returnTo=null;
 const params=new URLSearchParams(location.search);
 resetSelection();
 const initialStudy=studies.indexOf(params.get('compare'));
 if(!course&&initialStudy>=0&&(!location.hash||i===34)){
   i=p=34;begin(o,initialStudy)
 }
 function syncStudy(){
   const url=new URL(location.href),v=o.recheck?studies[o.review]:null;
   if(url.searchParams.get('compare')===v)return;
   if(v)url.searchParams.set('compare',v);
   else url.searchParams.delete('compare');
   history.replaceState(null,'',url.pathname+url.search+url.hash)
 }
 stage.prepare(bank.lessons,!!talk);
 const drawCtx={o,api,settings,edits:{}};
 // Attach the existing CP44 Studio to this public route. Keep one renderer
 // and one animation clock. Only the selected text crosses the view boundary.
 const groundButton=$('transformer'),enabled=!course||course==='AIE241';
 let ground=null,opening=false;
 const bay=workshop({cinema:()=>cinema,motion:()=>motion,settings,exit(){previous=performance.now();dirty=true;frame=null}});
 function openRover(view=0){
   if(field?.active||ground?.active||document.querySelector('dialog[open]'))return;
   playback(false);cancelStop();
   bay.open(view)
 }
 let field=null,entering=false;
 const fieldButton=$('fieldStart');
 const fieldKind=()=>i>=2&&i<=7?'pipe':i>=18&&i<=32?'language':null;
 function markField(){
   const kind=fieldKind();
   fieldButton.hidden=!kind;
   if(!kind)return;
    const title=kind==='pipe'?(proof?.data?.kind==='strips'?'Case 3':stage.slot==='DIP-07'&&proof?.talk?'900 trials':'PipeFollow'):proof.currentStudy?'Earlier study':'Classifier';
   if(fieldButton.textContent!==title)fieldButton.textContent=title;
   fieldButton.title=(kind==='pipe'?'Inspect the pipe and compare 900 measurements':'Try a new sentence on the saved classifiers')+' · B';
 }
 async function openField(kind=fieldKind(),view,part=''){
    if(!kind||entering||sheet.open||opening||ground?.active||field?.active)return;
    if(course&&(kind==='pipe'?course!=='CSE281':course!=='AIE241'))return;
    entering=true;playback(false);fieldButton.setAttribute('aria-busy','true');
    try{
      if(!field){
        const {fieldLab}=await import('./scene/field.mjs?v=53');
        field=fieldLab({settings,speakers:stage,alignPart:stage.set,get motion(){return motion},get cinema(){return cinema},get reading(){return dead||!cinema}},()=>{
          previous=performance.now();frame=null;dirty=true;
          (fieldButton.hidden?$('proof'):fieldButton).focus({preventScroll:true})
        })
      }
      if(!sheet.open&&!ground?.active)field.open(kind,view,part,proof?.talk?proof.data.id:null);
    }catch(error){fieldButton.textContent='Retry lab';console.warn('Study unavailable',error)}
    finally{entering=false;fieldButton.removeAttribute('aria-busy')}
 }
 function presenterLab(){
   const part=speakingRoute||stage.lookup(stage.slot)?stage.slot:'';
   openField(fieldKind(),undefined,part)
 }
 fieldButton.onclick=presenterLab;

 groundButton.hidden=!enabled;
 function closeReview(){
   previous=performance.now();frame=null;dirty=true;
   const link=new URL(location.href);
   if(link.searchParams.has('ground')){
      link.searchParams.delete('ground');
      history.replaceState(null,'',link.pathname+link.search+link.hash)
   }
   (returnTo?.isConnected?returnTo:groundButton).focus({preventScroll:true});
   returnTo=null
 }
 async function openReview(){
   if(!enabled||sheet.open||opening||ground?.active||field?.active||entering)return;
   returnTo=document.activeElement?.matches('[data-do="encode"]')?document.activeElement:groundButton;
   opening=true;playback(false);groundButton.setAttribute('aria-busy','true');
   try{
     if(!ground){
       const lib=await import('./scene/ground.mjs?v=47');
       const host={api,settings,get motion(){return motion},get cinema(){return cinema},
           get reading(){return dead||!cinema},speaker(){return stage.button.dataset.assigned==='yes'?stage.button.lastChild.textContent:''}};
       ground=lib.groundLesson(host,closeReview)
     }
     if(sheet.open)return;
     const plate=i===34&&o.recheck&&o.review===2?inLens(ctx):null;
     const message=plate?plate.message.input:i>=18&&i<=32&&i!==28?chosen(o,bank.mission,i)?.input:null;
     const section=({21:'attention',22:'attention',23:'attention',24:'attention',25:'learn',26:'evidence',27:'evidence',32:'review'})[i]||'request';
     ground.open(i,message?{text:message,stage:section,inspection:!!plate}:null)
   }catch(error){
     groundButton.textContent='Retry model';
     groundButton.title='Loading failed. Check your connection and try again.';
     console.warn('Review unavailable',error)
   }finally{opening=false;groundButton.removeAttribute('aria-busy')}
 }
 groundButton.onclick=openReview;

 const nav=$('routes').querySelectorAll('a');
 nav[['', 'CSE281','AIE231','AIE241'].indexOf(course||'')].setAttribute('aria-current','page');
 if('scrollRestoration'in history)history.scrollRestoration='manual';
 function layout(){
   courseTrack=itinerary(settings,talk&&(!course||course==='CSE281')?{begin:{span:1.78},exposure:{span:2.2},relief:{span:2.2}}:{});
   $('track').style.height=Math.ceil(courseTrack.end+innerHeight)+'px';
   window.scrollTo(0,courseTrack.offset(p));
   dirty=true;frame=null
 }
 layout();
 function addressBar(){
   // An external fragment can reach the address bar before hashchange fires.
   // Never let a pending animation frame overwrite a speaker's new link.
   if(location.hash!==currentHash)return;
   const hash='#'+shots[i].id;
   if(currentHash!==hash){
     history.replaceState(null,'',location.pathname+location.search+hash);
     currentHash=hash
   }
 }
 function acceptAddress(){
   if(location.hash===currentHash)return;
   stage.receive();
   if(field?.active)field.close();
   if(ground?.active)ground.close();
   currentHash=location.hash;
   if(sheet.open)sheet.close();
   const n=fromAddress();
   seek(n,true);
   // Let mobile history restoration and a just-closed dialog settle. The
   // first wheel, touch, key or pointer interaction releases this immediately.
   landing={n,frames:3}
 }
 function playback(on){
   if(on&&i===last&&p>=last-.001){seek(first,true)}
   if(!on&&playing)stage.hold(p);if(on)stage.reset();
   playing=on;elapsed=0;fly=null;
   $('play').textContent=playing?'Ⅱ':'▶';
   $('play').setAttribute('aria-label',playing?'Pause guided journey':'Play guided journey');
   dirty=true
 }
 let coast=0,touching=false,nativeScroll=false,heading=0,originY=0;
 let arriving=null;
 function switchStop(next){
    if(next!==34&&o.recheck)finish(o);
    i=next;stage.sync(i,p,null);
    if(arriving?.i===i){stage.set(arriving.slot,i);arriving=null}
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
    credited=stage.slot;
    if(talk)proof=talk.adapt(proof,credited,ctx);
    drawCtx.afterword=proof.afterword;
    drawCtx.instrument=proof.instrument;
    if(['water','colour','cross'].includes(proof.data?.kind))scene.dataset.archive61=proof.data.id;
    else delete scene.dataset.archive61;
    syncStudy();
    const comparing=!!proof.bands;
    scene.classList.toggle('comparing',comparing);
    $('testMe').hidden=!proof.topic;markField();
    const [one,two]=proof.title.split('*');
    scene.dataset.i=i;scene.dataset.side=t.side;
    const heading=esc(one)+' <br><em>'+esc(two)+'</em>';
    if($('title').innerHTML!==heading)$('title').innerHTML=heading;
    scene.classList.toggle('readback61',!!proof.currentStudy);
    scene.classList.toggle('optics61',!!proof.talk&&i<=7);
    $('chapter').textContent=i>=18&&i<=32&&!proof.currentStudy?'Baseline / '+proof.chapter.split('/').at(-1).trim():proof.chapter;
    $('storyline').textContent=proof.copy;
    if(comparing)$('value').innerHTML=proof.bands;
    else $('value').textContent=proof.value;
    $('outcome').hidden=!comparing;
    $('outcome').textContent=comparing?proof.caption:'';
    const focused=document.activeElement,hasFocus=$('interaction').contains(focused),key=focused?.dataset?.key,what=focused?.dataset?.do;
    if(keep){
       if(comparing){
         const slider=$('interaction').querySelector('input[type=range]');
         const next=document.createElement('template');next.innerHTML=proof.controls;
         const label=next.content.querySelector('input[type=range]')?.getAttribute('aria-valuetext');
         if(slider&&label){slider.setAttribute('aria-valuetext',label);slider.nextElementSibling.textContent=label}
       }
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
    $('caption').textContent=tip||(comparing?'Select the lens to change study · No motor output':proof.caption);
    $('back').disabled=i===first&&!stage.within(-1);$('next').disabled=i===last&&!stage.within(1);
    if(!proof.currentStudy&&(i===18||i===32||i===34)&&!comparing&&!$('interaction').querySelector('.readback-link')){
       const a=document.createElement('a');a.className='readback-link';
       a.href='?present=AIE241'+(i===18?'':'#evidence');
       a.textContent=i===18?'Token roles ↗':'Live lab ↗';$('interaction').appendChild(a)
    }
    if(i===last&&!comparing&&!$('interaction').querySelector('[data-do="restart"]')){
       const b=document.createElement('button');b.textContent='Replay ↺';b.dataset.do='restart';$('interaction').appendChild(b)
    }
    if(dead)readingPanel();
    frame=null;dirty=true
 }
 function seek(j,immediate=false,slot=''){
   cancelStop();landing=null;playback(false);j=clamp(j,first,last);
   // A discrete step departs with the person who just spoke. Resetting the desk
   // before the camera leaves a shared view briefly credits the previous person.
   if(!immediate&&motion&&j!==i&&stage.shared)stage.set(stage.slot,i);
   else stage.reset();
   arriving=slot?{i:j,slot}:null;
   if(!motion||immediate||Math.abs(p-j)>1.85){
     p=j;scrollTo(0,courseTrack.offset(p));switchStop(j);addressBar();return
   }
   fly={step:true,from:p,to:j,at:performance.now(),duration:((surface&&Math.min(p,j)<.52?1610:650)+195*Math.abs(p-j))/settings.speed};dirty=true
 }
 function advance(n){
   const part=stage.within(n);
   if(part&&!fly){playback(false);stage.set(part);dirty=true;return}
   const next=(fly?Math.round(fly.to):i)+n;
   seek(next,false,stage.arrival(next,n))
 }
 function readingPanel(){
   let aside=$('study-reading');
   if(!aside){
     aside=document.createElement('aside');aside.id='study-reading';aside.setAttribute('aria-label','Measurements at this stop');scene.append(aside)
   }
   const lines=proof.rows?.length?proof.rows:[['Image','Case '+bank.frame.id],['Distance record','Row '+o.index],['Motor output','Off']];
   const u=new URL(location.href);u.searchParams.delete('graphics');u.hash=shots[i].id;
   aside.innerHTML=`<small>${readingOnly?'Reading view':'Graphics unavailable'} · ${esc(proof.number)}</small>
      <div>${esc(proof.provenance||proof.caption||shots[i].name)}</div>
      <dl>${lines.slice(0,4).map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
      <a href="${esc(u.href)}">${readingOnly?'View in 3D':'Retry 3D'} ↗</a>`;
   aside.querySelector('a').onclick=e=>{if(!readingOnly){e.preventDefault();location.reload()}}
 }
 function fallback(reason){
   if(dead)return;
   if(!readingOnly)console.warn('Opening the measured study view.',reason?.message||String(reason));
   dead=true;cinema=null;tip='Reading view · use Evidence to inspect the full record';
   document.body.classList.add('reading');$('caption').textContent=tip;dirty=true;
   readingPanel();
   $('lens').setAttribute('data-fallback',String(reason?.message||reason))
 }
 function paperView(next,practice=false){
   lesson?.abort();lesson=null;
   playback(false);mode=next;
   $('sheetTag').textContent=next==='evidence'?proof.number+'   /   Evidence · '+stage.reading:next==='cast'?'Presenter settings':'Presentation director';
   if(next==='cast')stage.editor(paper,(dest,role)=>{sheet.close();seek(dest,true);stage.set(role)});
   else {
     paper.innerHTML=next==='evidence'?
       (proof.talk?talk.paper(proof,practice):evidencePage({...proof,notes:proof.notes.map(stage.note)}).replace('Speaking slots are open.','The names below are rehearsal labels.')):
       directory(i,settings,motion);
     if(next==='menu'){
       stage.annotate(paper);
       const b=document.createElement('button');b.id='castMenu';b.textContent='Edit names · P';b.onclick=()=>paperView('cast');
       const rover=document.createElement('button');rover.id='rigMenu';rover.textContent='Explore the rover · R';
       rover.onclick=()=>{sheet.close();openRover()};
       paper.querySelector('h2').after(b,rover)
     }
   }
   if(next==='evidence'&&proof.topic&&!proof.talk){
      const el=$('practice');lesson=new AbortController();
      if(practice)el.open=true;
      attachDefense(stage,el,shots[i].id,proof.topic,lesson.signal)
   }
   if(next==='evidence'&&proof.data)$('raw').addEventListener('toggle',()=>{
      if($('raw').open)$('raw').querySelector('pre').textContent=JSON.stringify(proof.data,null,2)
   });
   if(!sheet.open)sheet.showModal();
   sheet.scrollTop=0;dirty=true
 }
 const openMenu=()=>paperView('menu');
 const openProof=()=>paperView('evidence');
 const testMe=()=>{if(proof.topic)paperView('evidence',true)};
 function save(){
   const out={stop:shots[i].id,source:proof.provenance,measurement:proof.value,selection:proof.data,course_reference:proof.topic,software_review:true,motor_output:false};
   const link=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}));
   link.href=u;link.download='Evidence-'+shots[i].id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(u),2500)
 }
 function run(k){
   if(k==='rover'){openRover();return}
   if(/^talk[0-2]$/.test(k)&&proof.choose){playback(false);proof.choose(Number(k.at(-1)));refresh();return}
   if(k==='compare'&&!course){
     if(sheet.open)sheet.close();
     if(i!==34)seek(34,true);
     playback(false);begin(o,o.review);refresh();$('interaction').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});return
   }
   if(k==='exitLens'){finish(o);refresh();$('interaction').querySelector('[data-do=compare]')?.focus({preventScroll:true});return}
   if(k==='encode'){openReview();return}
   if(k==='row5064'){ctx.setRow(5064);refresh();return}
   if(/^lens[012]$/.test(k)){change('review',Number(k.at(-1)));return}
   if(k==='export'){save();return}
   if(k==='proof'){openProof();return}
   if(k==='motion'){motion=!motion;openMenu();return}
   if(k==='reset'){
     ctx.reset();talk?.reset();resetSelection();Object.assign(settings,defaults());layout();switchStop(i);sheet.close();return
   }
   if(k==='next'){advance(1);return}
   if(k==='restart'){ctx.reset();talk?.reset();resetSelection();seek(first,true);return}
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
   if(k==='rover'){openRover();return}
   if(k==='query61'&&proof.selectQuery){playback(false);proof.selectQuery(+v);refresh();return}
   if(k==='talk'&&proof.talk){run('talk'+v);return}
   if(typeof k!=='string')return;
   playback(false);
   const n=Number(v);
    if(k==='jump'&&Number.isInteger(n)){seek(n,true);return}
    if(changeLook(o,k,n)){refresh(keep);return}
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
    if(location.hash!==currentHash)acceptAddress();
    if(!sheet.open){
      if(landing){
         const y=courseTrack.offset(landing.n);
         if(Math.abs(scrollY-y)>.6)scrollTo(0,y);
         if(--landing.frames===0)landing=null
      }else if(fly){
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
    // Keep the UI and native scroll responsive even without hardware WebGL.
    // Avoid queuing decorative frames behind navigation and evidence changes.
    if(dirty||(!sheet.open&&motion&&cinema&&!cinema.software)){
      const stop=clamp(Math.round(p),first,last);
      if(i!==stop)switchStop(stop);
      stage.sync(i,p,playing?{index:playAt,ratio:elapsed/shots[playAt].seconds}:null);
      if(talk&&credited!==stage.slot)refresh();
      // Two speakers can share a camera. Copying or refreshing their address
      // keeps the same part without putting any name in the URL.
      if(talk&&addressed!==stage.slot&&location.hash===currentHash){
        const u=new URL(location.href);
        if(stage.slot==='DIP-02'||stage.slot==='DIP-06')u.searchParams.set('part',stage.slot);
        else u.searchParams.delete('part');
        if(u.search!==location.search)history.replaceState(null,'',u.pathname+u.search+u.hash);
        addressed=stage.slot
      }
      // The second speaker at each shared stop gets time at the settled lens.
      // Progress remains continuous and reversible at the camera cut.
      const local=p-i;
      const linger=!fly?.step&&proof.talk&&(i===2||i===6)&&local>0;
      const eyeAt=!motion?i:linger?i+.5*ease(clamp((local-.34)/.16)):p;
      const fraction=Math.abs(i-eyeAt),transit=motion&&!!cinema?ease(clamp((fraction-.152)/.334)):0;
      const alpha=1-transit*.95;
      $('story').style.opacity=alpha;$('shade').style.opacity=1-transit*.78;
      $('story').style.pointerEvents='none';
      $('interaction').style.pointerEvents=alpha>.5?'auto':'none';
       $('testMe').style.pointerEvents=alpha>.5?'auto':'none';
      tape.style.transform='scaleX('+clamp((1+p-first)/(last-first+1))+')';
      if(location.hash.slice(1)!==shots[i].id&&(!fly||fraction<.02)&&t-committed>180){addressBar();committed=t}
      if(!frame)frame=$('story').getBoundingClientRect();
      if(cinema){
        if(motion&&!sheet.open)clock+=dt;
        try{
           const tags=cinema.render({...drawCtx,p:eyeAt,t:clock,dt:motion?dt:0,motion:motion&&!sheet.open,layer:null});
           if(tags===null){dirty=true;return}
           markers(tags,alpha,frame)
        }catch(err){console.error(err);fallback(err)}
      }
      surface?.(eyeAt,motion,cinema?.view.window61);
      dirty=false
    }
 }
 let playAt=first;
 function toggle(){
    if(!playing){playAt=i>=last?first:i;p=playAt;scrollTo(0,courseTrack.offset(p))}
    playback(!playing)
 }
 function animate(t){if(bay.active){bay.draw(t);requestAnimationFrame(animate);return}if(document.documentElement.classList.contains('testing61')){requestAnimationFrame(animate);return}if(field?.active)field.frame(t);else if(ground?.active)ground.frame(t);else move(t);requestAnimationFrame(animate)}
 switchStop(i);
 const result=await cinemaImport;
 if(readingOnly)fallback('Selected reading view');
 else try{
    if(result.error)throw result.error;
    cinema=result.lib.makeCinema(lens,fallback);
    await cinema.ready;
    await cinema.prepare({...drawCtx,p,primer:talk?.primer},(m,q)=>status(m,.26+.74*q));
 }catch(err){fallback(err)}
 lens.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fallback('Graphics context lost')});
 document.addEventListener('pause61',()=>playback(false));
 $('loading').hidden=true;
 $('back').onclick=()=>advance(-1);$('next').onclick=()=>advance(1);$('play').onclick=toggle;
 $('list').onclick=$('count').onclick=openMenu;$('proof').onclick=openProof;
 $('testMe').onclick=testMe;
 const pass=()=>{if(stage.shared){playback(false);stage.hand();dirty=true}};
 stage.button.onclick=()=>paperView('cast');
 stage.swap.onclick=pass;
 $('close').onclick=()=>sheet.close();
 sheet.addEventListener('close',()=>{if(!sheet.open){lesson?.abort();lesson=null;dirty=true;mode='';frame=null}});
 sheet.addEventListener('click',e=>{if(e.target===sheet&&e.clientX<sheet.getBoundingClientRect().left)sheet.close()});
 document.addEventListener('click',e=>{
   const el=e.target.closest('[data-do],[data-jump]');if(!el)return;
   if(el.hasAttribute('data-jump')){sheet.close();seek(Number(el.dataset.jump),true,el.dataset.role||'')}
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
    if(e.defaultPrevented||field?.active||entering||ground?.active||sheet.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable]'))return;
    const key=e.key.toLowerCase();
    if(['arrowdown','arrowright','pagedown'].includes(key))advance(1);
    else if(['arrowup','arrowleft','pageup'].includes(key))advance(-1);
    else if(key==='home')seek(first,true);
    else if(key==='end')seek(last,true);
    else if(key===' '&&!e.target.closest('button,a'))toggle();
    else if(key==='e')openProof();
    else if(key==='t'&&proof.topic)testMe();
    else if(key==='g'&&enabled)openReview();
    else if(key==='b'&&fieldKind())presenterLab();
    else if(key==='p')paperView('cast');
    else if(key==='h')pass();
    else if(key==='m')openMenu();
    else if(key==='r')openRover();
    else if(key==='escape'&&o.recheck)run('exitLens');
    else if(key==='escape')playback(false);
    else return;
    e.preventDefault()
 });
 // Let the OS finish a wheel or touch gesture first. Rest at a legible
 // camera pose, including a separate plateau for each shared handoff.
 document.addEventListener('registered61',()=>{dirty=true});
 function cancelStop(){clearTimeout(coast);nativeScroll=false;heading=0}
 function settle(){
   if(!nativeScroll||touching||fly||playing||document.hidden||document.querySelector('dialog[open]')||ground?.active||field?.active)return;
   const q=courseTrack.position(scrollY),change=scrollY-originY;
   const direction=Math.abs(change)>2?Math.sign(change):heading;
   const to=clamp(readableStop(q,direction,!!talk),first,last);
   cancelStop();
   if(Math.abs(to-q)<.0002)return;
   if(!motion){p=to;scrollTo(0,courseTrack.offset(p));dirty=true;return}
   const span=Math.abs(p-to),opening=surface&&Math.min(p,to)<.6;
   fly={from:p,to,at:performance.now(),duration:(235+(opening?920:545)*span)/settings.speed};dirty=true
 }
 function afterRelease(){
   clearTimeout(coast);if(nativeScroll&&!touching)coast=setTimeout(settle,225)
 }
 const interrupt=e=>{
   if(sheet.open||document.querySelector('dialog[open]')||ground?.active||field?.active||e?.ctrlKey)return;
   landing=null;arriving=null;if(playing||fly)playback(false);
   if(e?.type==='wheel'&&e.deltaY){if(!nativeScroll)originY=scrollY;heading=Math.sign(e.deltaY);nativeScroll=true;afterRelease()}
 };
 addEventListener('touchstart',()=>{touching=true;cancelStop();originY=scrollY},{passive:true});
 addEventListener('touchmove',e=>{if(!e.target.closest('dialog'))nativeScroll=true},{passive:true});
 for(const k of ['touchend','touchcancel'])addEventListener(k,()=>{touching=false;afterRelease()},{passive:true});
 addEventListener('scroll',afterRelease,{passive:true});
 document.addEventListener('pause61',cancelStop);
 addEventListener('keydown',cancelStop,{capture:true});
 addEventListener('wheel',interrupt,{passive:true});addEventListener('touchstart',e=>{if(!e.target.closest('#play'))interrupt()},{passive:true});
 addEventListener('hashchange',acceptAddress);
 for(const event of ['pointerdown','keydown'])addEventListener(event,()=>{landing=null},{capture:true,passive:true});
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
   edition:'CP61',presentationEdition:'CP61',baseEdition:'CP47',activeInstrument:proof?.data?.kind,labFocus:proof?.data?.choice,field:field?.inspect()??null,compare:o.recheck?studies[o.review]:null,lens:o.recheck?cinema?.view.returnLens??null:null,
   reviewer:bay.inspect(),review:ground?.inspect()??null,
   closing:proof?.afterword?{question:proof.data.question.text,index:proof.data.distances.record_index??null,
      raw:proof.data.distances.actual?null:[...proof.data.distances.raw]}:null,
   id:shots[i].id,i,p,course,first,last,playing,motion,travel:fly?{to:fly.to,ms:fly.duration}:null,markerCount:[...$('markers').children].filter(x=>!x.hidden).length,
   graphics:cinema?{epilogue:i===34&&proof?.afterword?.pair&&!o.recheck?cinema.view.resultPlate:null,plate:cinema.view.registered61,at:cinema.view.at,camera:cinema.view.camera?.slice(),calls:cinema.view.calls,triangles:cinema.view.triangles,renderer:cinema.view.renderer,
      picks:cinema.picks.map(({kind,value,x,y})=>({kind,value,x,y}))}:null,
   input:o.index,case:bank.frame.id,request:o.mKey,epoch:o.epoch,settings:{...settings},motor_output:false
 })});
 addressBar();layout();move(performance.now());requestAnimationFrame(animate);
 if(params.get('part')){
   const u=new URL(location.href);u.searchParams.delete('part');
   history.replaceState(null,'',u.pathname+u.search+u.hash);
   stage.set(params.get('part'));dirty=true
 }
 if(params.get('lab')==='pipe'&&params.get('trial')==='colour')stage.set('DIP-02');
 const labKind=params.get('lab');
 if(['language','pipe'].includes(labKind))openField(labKind,params.get('view'));
 else if(enabled&&params.get('ground')==='1')openReview();
 else if(params.get('practice')==='1'&&proof.topic)testMe();
 else if(params.get('rover')==='1'&&!params.has('try'))openRover();
}
