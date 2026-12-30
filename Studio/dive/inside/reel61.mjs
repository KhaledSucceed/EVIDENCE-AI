// Real camera frames only. Never tween observation values between chapters.
const asset=name=>new URL('./art/'+name,import.meta.url).href;
const reel=asset('descent.mp4');
const bound=x=>Math.max(0,Math.min(1,x));
export function camera61(host,pref,{onMissing,cover=false}={}){
 const poster=host.querySelector('img'),el=host.querySelector('video');
 let opened=false,failed=false,wanted=0,next=-1;
 el.muted=true;el.playsInline=true;
 function still(){host.classList.remove('playing61')}
 function sync(){
   if(el.seeking||failed||!opened||host.hidden||document.hidden||pref.matches||!Number.isFinite(el.duration)||el.readyState<2)return;
   const frame=Math.min(95,Math.round(wanted*95));
   if(Math.abs(el.currentTime-frame/24)>.014){el.currentTime=frame/24;return}
   host.classList.toggle('playing61',frame>0)
 }
 function play(position,allowed=true){
   wanted=allowed&&!pref.matches?bound(position):0;
   if(!wanted)still();
   if(!reel||failed||!allowed||pref.matches||host.hidden)return;
   if(!opened){
     opened=true;
     el.src=reel;
     el.load()
   }
   const advancing=Math.round(95*wanted);
   if(next!==advancing){next=advancing;sync()}
 }
 poster.onerror=()=>{if(!el.readyState)onMissing?.()};
 poster.decoding='async';
 if(cover)poster.fetchPriority='high';
 poster.src=asset('seam.webp');
 el.onloadeddata=sync;
 el.onseeked=()=>{host.classList.toggle('playing61',wanted>.005&&!pref.matches&&!failed);sync()};
 el.onerror=()=>{failed=true;still()};
 el.onstalled=()=>{if(el.readyState<2)still()};
 document.addEventListener('visibilitychange',sync);
 pref.addEventListener('change',()=>{if(pref.matches){still();next=-1}});
 return play
}
// The three short talks share one background camera. Its depth follows
// the existing section position, including native touch scrolling.
export function room61(course,count){
 const scene=document.getElementById('scene'),track=document.getElementById('track');
 const host=document.createElement('div');host.id='room61';host.setAttribute('aria-hidden','true');
 host.innerHTML='<img alt=""><video playsinline muted disablepictureinpicture preload="none"></video>';
 scene.prepend(host);
 scene.classList.add('exhibit61');scene.dataset.exhibit=course;
 const media=matchMedia('(prefers-reduced-motion:reduce)');
 const film=camera61(host,media);
 let target=0,progress=-1,tick=0,when=0;
 function draw(t){
   tick=0;
   if(document.hidden||media.matches||scene.closest('.testing61')||document.querySelector('dialog[open]'))return;
   if(progress<0)progress=target;
   const f=1-Math.exp(-Math.min(180,Math.max(0,t-when))*.0063);
   when=t;progress+=(target-progress)*f;
   if(Math.abs(progress-target)<.003)progress=target;
   film(progress);
   if(progress!==target)tick=requestAnimationFrame(draw)
 }
 function move(){
   if(media.matches){film(0,false);return}
   const step=track.firstElementChild?.getBoundingClientRect().height||innerHeight;
   target=bound(scrollY/Math.max(1,step*(count-1)));
   if(!tick){
     when=performance.now()-17;
     tick=requestAnimationFrame(draw)
   }
 }
 addEventListener('scroll',move,{passive:true});
 addEventListener('resize',move,{passive:true});
 document.addEventListener('visibilitychange',move);
 document.addEventListener('close',move,true);
 media.addEventListener('change',move);
 move();
 let at=-1;
 return n=>{
  if(n===at)return;
  at=n;scene.dataset.cue61=String(n);
  if(at>=0)move()
 }
}
