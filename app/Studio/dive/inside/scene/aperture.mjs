/* The 144-frame camera move is rendered from camera-instrument.mjs. Scrubbing
   moves the point of view, never the underlying observations or model scores. */
const id=x=>document.getElementById(x);
const asset=name=>new URL('./art/'+name,import.meta.url).href;
const cap=n=>Math.min(1,Math.max(0,n));
export function aperture({nip,getIndex}){
 const scope=nip?id('ss-view'):id('visibility'),track=id('track');
 const film=document.createElement('div');
 film.id='bay60';film.className=nip?'spokenBay60':'imageBay60';
 film.innerHTML=`<div class="movie60">
  <img alt="A six-wheel concept inspection rover on a dry display bench" draggable="false">
  <video muted playsinline disablepictureinpicture preload="none" aria-hidden="true"></video>
 </div><div class="shuttle60"><button type="button" aria-label="Play the camera move" title="Play the camera move">▶</button><input type="range" min="0" max="100" step="1" value="0" aria-label="Camera position along the concept rover lens"><span>Concept rover</span></div>`;
 const video=film.querySelector('video'),fallback=film.querySelector('img'),lever=film.querySelector('input'),play=film.querySelector('button');
 const caption=film.querySelector('.shuttle60 span');
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 const stills=['rover','cutaway','glass'].map(v=>asset(v+'.webp'));
 fallback.src=stills[0];
 let bad=false,start=false,showing=false,frame=0,raf=0,pointer=false,active=false,autoCue=0;
 let manual=false,wasChapter=-1,playing=false;
 const signs={
   next:'<path d="m6 5 7 7-7 7m12-14v14"/>',
   pause:'<path d="M8 5v14m8-14v14" stroke-width="3.6"/>',
   replay:'<path d="M3.5 5v6h6M4.3 10a8 8 0 1 1 2.4 8.1"/>',
   play:'<path fill="currentColor" d="M7 5 19 12 7 19Z"/>'
 };
 function label(){
  caption.textContent=frame<.44?'Concept rover':frame<.84?'Lens cutaway':'Concept lens';
  lever.setAttribute('aria-valuetext',caption.textContent+' · '+Math.round(100*frame)+'%');
  lever.style.setProperty('--q60',frame);
  const action=bad||reduced.matches?'Next camera view':playing?'Pause camera move':frame>.98?'Replay camera move':'Play camera move';
  if(play.title!==action||!play.firstElementChild){
   const mark=bad||reduced.matches?'next':playing?'pause':frame>.98?'replay':'play';
   play.setAttribute('aria-label',action);play.title=action;
   play.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round">${signs[mark]}</svg>`
  }
 }
 function oldStill(){fallback.src=stills[frame<.37?0:frame<.86?1:2]}
 function fail(){
  bad=true;playing=false;film.classList.remove('on60');
  play.disabled=false;label();oldStill()
 }
 function prime(){
  if(start||bad||reduced.matches)return;
  start=true;video.muted=true;video.src=asset('approach.mp4');
  video.load()
 }
 function display(){
  if(!active||reduced.matches||bad)return;
  film.classList.add('on60')
 }
 function seek(n){
  frame=cap(n);lever.value=Math.round(100*frame);label();
  if(reduced.matches||bad){oldStill();return}
  if(!start&&!frame)return;
  prime();
  if(video.readyState>=1&&Number.isFinite(video.duration)){
     const time=frame*(video.duration-.034);
     if(Math.abs(time-video.currentTime)>.012)video.currentTime=time
  }
 }
 function pause(){video.pause();playing=false;label()}
 function run(){
  if(playing){pause();return}
  if(reduced.matches||bad){seek(frame>.98?0:frame>.45?1:.72);return}
  prime();if(frame>.98)seek(0);
  playing=true;label();video.play().catch(()=>{playing=false;label()})
 }
 function trackFrame(){
  if(!playing||!active||video.paused)return;
  if(Number.isFinite(video.duration)){
    frame=cap(video.currentTime/video.duration);lever.value=Math.round(100*frame);
    label()
  }
  raf=requestAnimationFrame(trackFrame)
 }
 video.addEventListener('loadedmetadata',()=>{if(!playing)seek(frame)});
 video.addEventListener('loadeddata',display);video.addEventListener('seeked',display);
 video.addEventListener('error',fail);
 video.addEventListener('playing',()=>{cancelAnimationFrame(raf);trackFrame()});
 video.addEventListener('ended',()=>{playing=false;frame=1;lever.value=100;label()});
 lever.oninput=()=>{manual=true;pause();seek(Number(lever.value)/100)};
 lever.onkeydown=e=>e.stopPropagation();
 play.onclick=()=>{manual=true;run()};
 lever.onpointerdown=()=>pointer=true;lever.onpointerup=lever.onpointercancel=()=>pointer=false;
 const activate=document.createElement('button');
 activate.type='button';activate.id='openLens60';activate.className='v-primary';
 activate.innerHTML='See the input <span aria-hidden="true">↗</span>';
 function reveal(withMotion=true){
   if(nip||showing||!active)return;
   showing=true;clearTimeout(autoCue);pause();
   scope.classList.remove('museum60');
   const zoom=id('v-ops').querySelector('[data-v=detail]');
   if(withMotion&&!reduced.matches){
     const wipe=id('v-figure');
     if(wipe)wipe.animate([{clipPath:'circle(1% at 72% 48%)'},{clipPath:'circle(106% at 72% 48%)'}],{duration:980,easing:'cubic-bezier(.19,.76,.15,1)'})
   }
   if(document.activeElement===activate)zoom?.focus({preventScroll:true})
 }
 activate.onclick=()=>reveal();
 const replay=document.createElement('button');replay.id='returnLens60';replay.type='button';replay.className='v-plain';replay.textContent='Rover';
 replay.onclick=()=>{showing=false;scope.classList.add('museum60');manual=true;pause();seek(0);activate.focus({preventScroll:true})};
 function sync(){
  const i=getIndex();
  if(i!==wasChapter){
    active=i===0;manual=false;showing=false;clearTimeout(autoCue);
    wasChapter=i;pause();
    if(!active){film.remove();scope.classList.remove('museum60');return}
    frame=0;seek(0)
  }
  if(i!==0)return;
  if(nip){
    const copy=scope.querySelector('.ss-copy');
    if(copy&&!copy.contains(film))copy.prepend(film)
  }else{
    if(!scope.contains(film))scope.append(film);
    const ops=id('v-ops');
    if(ops&&!ops.contains(activate)){ops.prepend(activate);ops.append(replay)}
    scope.classList.toggle('museum60',!showing)
  }
  if(!start&&!bad&&!reduced.matches)prime();
  label()
 }
 const observer=new MutationObserver(sync);
 observer.observe(scope,{attributes:true,attributeFilter:[nip?'data-index':'data-cue']});
 observer.observe(nip?id('ss-slide'):id('v-ops'),{childList:true});
 function move(){
   if(!active||manual||pointer||showing||playing||reduced.matches||document.querySelector('dialog[open]'))return;
   const span=track.firstElementChild?.offsetHeight||innerHeight;
   const k=cap(scrollY/span*2.1);
   if(Math.abs(k-frame)>.012)seek(k)
 }
 function mute(){
   if(document.hidden||document.querySelector('dialog[open]'))pause()
 }
 window.addEventListener('scroll',move,{passive:true});
 document.addEventListener('visibilitychange',mute);
 const modal=new MutationObserver(mute);
 for(const d of document.querySelectorAll('dialog'))modal.observe(d,{attributes:true,attributeFilter:['open']});
 const schedule=new MutationObserver(()=>{
    if(nip||getIndex()!==0||showing)return;
    const ticking=/^\d+s/.test(id('play').textContent);
    if(!ticking){clearTimeout(autoCue);autoCue=0;return}
    if(autoCue)return;
    if(!manual&&!reduced.matches)run();
    autoCue=setTimeout(()=>{if(!document.querySelector('dialog[open]'))reveal()},5400)
 });
 if(!nip)schedule.observe(id('play'),{childList:true});
 reduced.addEventListener('change',()=>{
   pause();film.classList.remove('on60');oldStill();
   if(!reduced.matches){prime();if(video.readyState>=2)display()}
 });
 sync();
}
