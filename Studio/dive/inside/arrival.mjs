/* Two stops joined by one shot. The shot is a function of t alone, so Next
   plays it, Back runs the same frames in reverse, and ?at=1.2 holds a frame. */
const by=id=>document.getElementById(id);
const body=document.body,scene=by('scene'),canvas=by('lens'),drawer=by('drawer');
const query=new URLSearchParams(location.search);
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const REWIND=2;                       // seconds for the whole shot in reverse
const stops=[
 {chapter:'01 / The box',title:'We wanted to think <br>a little bit <br><em>outside the box.</em>',line:'',
  place:'Floating box',controls:'<button type="button" class="primary" data-go="1">Open the box →</button>'},
 {chapter:'02 / The robot',title:'Meet <em>Evidence-AI.</em>',
  line:'An inspection robot concept, and three experiments that test when to believe it.',
  place:'Concept rover',controls:'<a class="primary" href="./">Start the journey →</a><button type="button" data-go="0">Replay ↺</button>'}
];
let film=null,reading=false,shown=-1;
let t=0,want=0,clock=0,last=0,raf=0,dirty=true,swap=0,again=false;
const held=query.has('at')?Math.max(0,Number(query.get('at'))||0):null;
const end=()=>film?film.END:1;

function write(i){
 if(shown===i)return;
 const first=shown<0;shown=i;
 const s=stops[i],focused=by('interaction').contains(document.activeElement);
 scene.dataset.stop=i;
 if(!first||i){
  by('chapter').textContent=s.chapter;by('title').innerHTML=s.title;
  by('storyline').textContent=s.line;by('storyline').hidden=!s.line;
  by('interaction').innerHTML=s.controls;
  if(focused)by('interaction').firstElementChild.focus({preventScroll:true})
 }
 by('place').innerHTML=s.place+'<br><strong>3D illustration</strong>'
}
function mark(){
 // The words come in while the rover is still settling.
 const done=t===(want?end():0),moving=!done&&!(want&&film&&t>=film.MET),state=moving?'moving':'ready';
 if(!moving)write(want);
 if(scene.dataset.state!==state)scene.dataset.state=state;
 by('count').textContent=`0${want+1} / 02`;
 by('tape').firstElementChild.style.transform=`scaleX(${want?1:.5})`;
 // Disabling the button that has focus would drop the keyboard user's place.
 for(const [b,off] of [[by('back'),!want],[by('next'),!!want&&done]]){
  if(off&&document.activeElement===b)by('play').focus({preventScroll:true});
  b.disabled=off
 }
}
function jump(){
 // No travelling: fade the picture out, change the frame, fade it back.
 clearTimeout(swap);
 const cut=()=>{t=want?end():0;mark();dirty=true;wake()};
 if(film&&!reading&&calm.matches){
  body.classList.add('swap');swap=setTimeout(()=>{cut();body.classList.remove('swap')},290)
 }else cut()
}
/* skip: a deliberate second press may cut the shot short. A wheel may not,
   because one trackpad flick sends many events. */
function go(to,skip=true){
 again=false;
 if(want===to){if(skip&&t!==(to?end():0))jump();return}
 want=to;
 if(reading||calm.matches){jump();return}
 mark();wake()
}
function play(){
 if(want&&t===end()){go(0);again=!calm.matches&&!reading}
 else go(1)
}
function tick(now){
 raf=0;
 if(document.hidden||reading||!film)return;
 const dt=last?Math.min(.05,(now-last)/1000):1/60;last=now;
 if(!calm.matches){
  clock+=dt;
  const goal=want?film.END:0,before=t;
  if(t<goal)t=Math.min(goal,t+dt);
  else if(t>goal)t=Math.max(goal,t-dt*film.END/REWIND);
  if(before!==t)mark();
  if(again&&t===0){again=false;go(1)}
 }
 if(held!==null){t=Math.min(film.END,held);clock=4}
 if(!calm.matches||dirty){film.draw(t,clock);dirty=false;body.classList.add('drawn')}
 if(!calm.matches&&held===null)raf=requestAnimationFrame(tick)
}
function wake(){if(!raf){last=0;raf=requestAnimationFrame(tick)}}
function read(){
 reading=true;cancelAnimationFrame(raf);raf=0;
 body.classList.add('reading');body.classList.remove('drawn','swap');
 by('still').hidden=false;t=want?end():0;mark()
}
function open(tag,html){
 by('sheetTag').textContent=tag;by('paper').innerHTML=html;
 if(!drawer.open)drawer.showModal();drawer.scrollTop=0
}
const contents=()=>open('Contents',`<h2>Where <em>to?</em></h2><div class="routegrid">
 ${stops.map((s,i)=>`<button type="button" data-go="${i}"${i===want?' aria-current="true"':''}><b>0${i+1}</b>${['The box','Meet Evidence-AI'][i]}</button>`).join('')}</div>
 <h3>The detailed review</h3><p><a href="./">Full journey</a></p><p><a href="./?present=CSE281">DIP: underwater images</a></p>
 <p><a href="./?present=AIE231">NN: the wrong turn</a></p><p><a href="./?present=AIE241">NLP: the instruction</a></p>`);
const evidence=()=>open('What is real here',`<h2>This part is <em>drawn.</em></h2>
 <p>The box, the water and the rover are a 3D illustration. The rover is a concept, and it has not been tested underwater.</p>
 <p>The measurements come later, from three separate course experiments.</p><p><a href="./REPORT.html">Read the report</a></p>`);

by('next').onclick=()=>go(1);by('back').onclick=()=>go(0);by('play').onclick=play;
by('list').onclick=by('count').onclick=contents;by('proof').onclick=evidence;
by('close').onclick=()=>drawer.close();
drawer.addEventListener('click',e=>{if(e.target===drawer)drawer.close()});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-go]');if(!b)return;
 if(drawer.open)drawer.close();
 if(b.textContent.startsWith('Replay'))play();else go(Number(b.dataset.go))
});
addEventListener('keydown',e=>{
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||drawer.open)return;
 const onControl=e.target.closest?.('button,a'),k=e.key;
 if(['ArrowRight','ArrowDown','PageDown'].includes(k)){e.preventDefault();go(1)}
 else if(['ArrowLeft','ArrowUp','PageUp'].includes(k)){e.preventDefault();go(0)}
 else if(k===' '&&!onControl){e.preventDefault();play()}
 else if(k==='m'||k==='M')contents();
 else if(k==='e'||k==='E')evidence()
});
addEventListener('wheel',e=>{if(!drawer.open&&!e.ctrlKey&&Math.abs(e.deltaY)>12)go(e.deltaY>0?1:0,false)},{passive:true});
let from=null;
canvas.parentElement.addEventListener('pointerdown',e=>{from=e.pointerType==='mouse'||!e.isPrimary||e.target.closest('button,a')?null:[e.clientX,e.clientY]});
addEventListener('pointerup',e=>{
 if(!from)return;
 const dx=e.clientX-from[0],dy=e.clientY-from[1],most=Math.abs(dx)>Math.abs(dy)?dx:dy;from=null;
 if(Math.abs(most)>36)go(most<0?1:0)
});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')film?.look(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5)},{passive:true});
addEventListener('resize',()=>{dirty=true;wake()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){dirty=true;wake()}});
calm.addEventListener('change',()=>{t=want?end():0;mark();dirty=true;wake()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();read()});

mark();
if(query.get('graphics')==='read')read();
else import('./arrival-scene.mjs').then(async m=>{
 const made=await m.makeArrival(canvas);
 if(reading)return;
 film=made;if(calm.matches)t=want?end():0;
 mark();dirty=true;wake()
}).catch(e=>{console.warn('Opening in reading view:',e.message);read()});
