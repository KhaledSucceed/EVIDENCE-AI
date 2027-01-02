'use strict';
const main = $('scene'), panel = $('panel');
let running=false, timerHandle=null, passed=0, runStart=0, pointerFrame=0;
const setText=(id,t)=>{const n=$(id);if(n&&n.textContent!==t)n.textContent=t;};
const announce = message=>setText('announce',message);
const fullscreen = ()=>document.fullscreenElement || document.webkitFullscreenElement;
const fullscreenPossible=()=>document.fullscreenEnabled || document.webkitFullscreenEnabled;
const canTime=()=>S.scene>=1&&S.scene<=6;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const supported = ['menu','talk','evidence','lab','question','sources'];
let oldPanelFocus=null;

function mast() {
 document.documentElement.lang=tr('en','ar');
 document.documentElement.dir=tr('ltr','rtl');
 document.body.dataset.scene=route[S.scene];
 document.title=chapters()[S.scene]+tr(' · The blind turn',' · اللفّة العمياء')+' · Evidence AI';
 setText('course',tr('Neural Networks','الشبكات العصبية'));
 $('tools').setAttribute('aria-label',tr('Presentation controls','أدوات العرض'));
 $('tools').innerHTML=btn('lab',icon('sliders')+`<span>${tr('Live model','النموذج')}</span>`,'live-tool',accessible(tr('Live model · L','جرّب النموذج')))+
  btn('language',tr('عربي','EN'),'lang-switch',`lang="${tr('ar','en')}" ${accessible(tr('اعرض بالمصري','Switch to English'))}`)+
  (fullscreenPossible()?toolbtn('fullscreen',fullscreen()?'shrink':'fullscreen',tr('Full screen · F','ملء الشاشة'),'full'):'')+
  btn('menu',icon('grid')+`<span>${tr('Chapters','الفصول')}</span>`,'menu-tool',accessible(tr('Chapters and tools · M','الفصول والأدوات')));
}
function footer() {
 const current=S.scene;
 const nav=range(6,i=>btn('show:'+(i+1),`<i></i><span>${pad(i+1)}</span>`,'tick '+(current===i+1?'here':current>i+1?'passed':''),
  `${accessible(pad(i+1)+' · '+chapters()[i+1])} ${current===i+1?'aria-current="step"':''}`));
 const previous=btn('prev',icon('back'),'ring-btn',accessible(tr('Previous chapter','الفصل اللي فات')));
 const next=btn('next',icon('go'),'ring-btn next',accessible(tr('Next chapter','الفصل التالي')));
 const time=canTime()?btn('time',`${icon(running?'pause':'play')} <bdi id="timeText" dir="ltr">${clock(300)}</bdi>`,'clock',accessible(tr('Start or pause the five-minute rehearsal timer','شغّل أو وقّف مؤقّت الخمس دقايق'))):
    btn('timed',`${icon('clock')}<span>${tr('Timed run','تدريب موقّت')}</span>`,'clock',accessible(tr('Timed run','تدريب موقّت')));
 $('controls').innerHTML=`<div class="left-tools">${time}${btn(canTime()?'talk':'sources',icon('book')+`<span>${canTime()?tr('Speaker notes','نص العرض'):aboutLabel()}</span>`,'plain',accessible(canTime()?tr('Rehearse this turn','اتدرّب على الدور ده'):aboutLabel()))}</div>
 <nav class="progress" aria-label="${tr('Six chapters','ست فصول')}">${nav}</nav>
 <div class="right-tools">${current===0?btn('question','<span>'+tr('Questions','المناقشة')+'</span>'+icon('diag'),'plain',accessible(tr('Questions','المناقشة'))):btn('evidence','<span>'+tr('Evidence','الدليل')+'</span>'+icon('diag'),'plain',accessible(tr('Evidence','الدليل')))}${current?previous:''}${current<7?next:btn('show:0',icon('replay'),'ring-btn',accessible(tr('Start over','البداية')))}</div>`;
 if(canTime()&&running) {
  const cue=$('controls').querySelector('.left-tools .plain span');
  cue.innerHTML=`<bdi dir="ltr">${speakers[current-1]} · <span id="speakerTime"></span></bdi>`;
 }
 refreshTimer();
}
const seconds=()=>passed+(running?(performance.now()-runStart)/1000:0);
function refreshTimer() {
 const time=seconds();
 setText('timeText',clock(Math.max(0,Math.ceil(300-time))));
 const i=S.scene-1;
 const local=canTime()?Math.min(1,Math.max(0,(time-starts[i])/(starts[i+1]-starts[i]))):0;
 $('controls').style.setProperty('--elapsed',Math.floor(100*local)+'%');
 if (canTime()) setText('speakerTime',clock(Math.max(0,Math.ceil(starts[i+1]-time))));
}
// Time offsets are from each speaker's entrance. Manual controls always take priority.
const cues = [
 [[12,'guess',0]],
 [[16,'axis',2],[25,'axis',1],[34,'axis',0]],
 [[23,'unit',0],[32,'unit',1]],
 [[12,'learn',1],[27,'learn',2],[41,'learn',3]],
 [[15,'subset',1],[26,'subset',2],[38,'subset',0],[45,'subset',2]],
 [[20,'trial',1],[38,'trial',2],[42,'trial',3]]
];
let cueIndex=0, manual=false;
function resetChapter(i) {
 if(i===1)S.guess=-1;
 if(i===2)S.axis=0;
 if(i===3)S.unit=1;
 if(i===4)S.learn=0;
 if(i===5)S.subset=0;
 if(i===6){S.last=M.front(90);S.nearby=90;}
 cueIndex=0;manual=false;
}
function activateCues(t) {
 if(!canTime()||manual||!running)return;
 const queue=cues[S.scene-1], offset=t-starts[S.scene-1];
 while(cueIndex<queue.length&&queue[cueIndex][0]<=offset){
  const [,type,value]=queue[cueIndex++];
  pick(type,String(value),true);
 }
}


function tickTimer() {
 if(!running)return;
 const t=seconds(),target=starts.findIndex(c=>c>t);
 if(target<0) {
  stopTimer();show(7,{replace:true});return;
 }
 if(target!==S.scene)show(target,{fromClock:true,replace:true});
 activateCues(t);
 refreshTimer();
}
function stopTimer() {
 if(!running)return;
 passed=seconds();running=false;
 clearInterval(timerHandle);timerHandle=null;
}
function switchClock() {
 if(running)stopTimer();
 else{
  if(!canTime())show(1);
  runStart=performance.now();running=true;timerHandle=setInterval(tickTimer,180);
 }
 footer();
}
function show(i,{fromClock=false,replace=false,skipUrl=false,focus=true}={}) {
 cancelGlide();
 i=Math.max(0,Math.min(7,i));
 if(panel.open)closePanel();
 if(!fromClock) {
  stopTimer();passed=i===0?0:starts[i-1];
 }
 resetChapter(i);
 S.scene=i;
 if(!skipUrl) {
  const url='#'+route[i];
  if(location.hash!==url){
   try {history[replace?'replaceState':'pushState'](null,'',url);}
   catch {location.hash=url;}
  }
 }
 drawPage(focus);
}
function drawPage(focus=true) {
 mast();
 const pages=[cover,readings,scaling,network,training,testPage,experiment,conclusion];
 main.innerHTML=pages[S.scene]();
 if(S.scene===0)bindRover();
 footer();
 window.scrollTo(0,0);
 if(focus)main.focus({preventScroll:true});
 announce(chapters()[S.scene]);
}
// The 6 × 6 sheet is rendered from the original Studio vehicle. Load it on
// first interaction only. A static view remains usable without WebGL or JS 3D.
function bindRover(){
 const control=main.querySelector('.rover-control'), body=main.querySelector('.robot');
 const hint=$('rotateHint'), label=hint.textContent, sheet=new Image();
 let angle=0, drag=null, ready=false;
 sheet.alt='';
 function paint(){
  if(!ready)return;
  const n=angle/10;
  sheet.style.left=-(n%6)*100+'%';
  sheet.style.top=-Math.floor(n/6)*100+'%';
  body.classList.toggle('rotated',angle!==0);
  hint.textContent=angle?angle+'°':label;
  control.setAttribute('aria-valuenow',angle);
  control.setAttribute('aria-valuetext',angle+'°');
 }
 sheet.onload=()=>{
  ready=true;
  body.append(sheet);
  control.removeAttribute('aria-busy');
  paint();
 };
 sheet.onerror=()=>{
  control.removeAttribute('aria-busy');
  hint.textContent=tr('Tap to retry','اضغط للمحاولة');
  sheet.removeAttribute('src');
 };
 function load(){
  if(sheet.hasAttribute('src'))return;
  hint.textContent=tr('Loading views…','بنحمّل الزوايا…');
  control.setAttribute('aria-busy','true');
  sheet.src=main.dataset.orbit;
 }
 function rotate(degrees){
  angle=((Math.round(degrees/10)%36)+36)%36*10;
  load();
  paint();
 }
 control.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,start:angle,moved:false};
  control.setPointerCapture(e.pointerId);
  load();
 });
 control.addEventListener('pointermove',e=>{
  if(e.pointerId!==drag?.id)return;
  const dx=e.clientX-drag.x;
  if(Math.abs(dx)>5)drag.moved=true;
  if(drag.moved)rotate(drag.start+dx*360/control.clientWidth);
 });
 control.addEventListener('pointerup',e=>{
  if(e.pointerId===drag?.id&&!drag.moved)rotate(angle+30);
 });
 control.addEventListener('lostpointercapture',()=>{drag=null;});
 control.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return;
  const next={ArrowLeft:angle-10,ArrowRight:angle+10,ArrowUp:angle+10,ArrowDown:angle-10,
              Home:0,End:350,PageUp:angle+90,PageDown:angle-90}[e.key];
  if(next===undefined)return;
  e.preventDefault();
  e.stopPropagation();
  rotate(next);
 });
}
function firstRoute(){
 const id=location.hash.slice(1);
 // The opening cover has no speaker. A direct notes link starts at the first talk.
 const i=id==='talk'?1:route.indexOf(id);
 show(i<0?0:i,{skipUrl:true,focus:false});
 if(supported.includes(id))openPanel(id);
}
function closePanel(){
 panel.close();
 const focus=oldPanelFocus;
 if(focus&&focus.isConnected)focus.focus({preventScroll:true});
}
function openPanel(id,focusInside=true){
 cancelGlide();
 const comingFromPanel=panel.open;
 if(!comingFromPanel)oldPanelFocus=document.activeElement;
 if(running){stopTimer();footer();}
 if(id==='question'&&S.scene>=1&&S.scene<=6&&bank[S.question][0]!==S.scene) {
  S.question=bank.findIndex(q=>q[0]===S.scene);S.known=false;
 }
 const [title,html]=sheetFor(id);
 $('close').innerHTML=icon('close');
 $('close').setAttribute('aria-label',tr('Close','اقفل'));
 setText('panelTitle',title);
 $('sheet').innerHTML=html;
 panel.dataset.page=id;
 if(id==='lab')refreshLab(true);
 if(!comingFromPanel)panel.showModal();
 if(focusInside)$('close').focus({preventScroll:true});
 panel.scrollTop=0;
}
function setButtons(group,k) {
 for (const b of group.querySelectorAll('[aria-pressed]')) b.setAttribute('aria-pressed',String(b.dataset.action.split(':')[1]===String(k)));
}
function pick(action,k,automatic=false) {
 if(!automatic&&['trial','cm','learn','axis','guess','unit','subset'].includes(action))manual=true;
 const n=Number(k);
 if(action==='show')show(n);
 else if(action==='next')show(S.scene+1);
 else if(action==='prev')show(S.scene-1);
 else if(action==='close')closePanel();
 else if(action==='time')switchClock();
 else if(action==='timed'){show(1);switchClock();}
 else if(action==='runHere'){show(S.scene,{replace:true});switchClock();}
 else if(action==='language'){
  cancelGlide();
  const focused=document.activeElement?.dataset.action;S.ar=!S.ar;drawPage(false);
  if(focused==='language')document.querySelector('[data-action=language]').focus({preventScroll:true});
 }
 else if(action==='fullscreen'){
  const root=document.documentElement;
  const fn=fullscreen()?(document.exitFullscreen||document.webkitExitFullscreen):(root.requestFullscreen||root.webkitRequestFullscreen);
  if(fn)Promise.resolve(fn.call(fullscreen()?document:root)).catch(()=>announce(tr('Full screen is unavailable in this window.','ملء الشاشة مش متاح في النافذة دي.')));
 }
 else if(action==='guess'){
  S.guess=n;setButtons($('choices'),n);$('reason').innerHTML=guessVerdict();main.querySelector('.art').innerHTML=readingArt();
 }
 else if(action==='axis'){S.axis=n;updateScale();}
 else if(action==='unit'){S.unit=n;updateNetwork();}
 else if(action==='learn'){S.learn=n;updateTraining();}
 else if(action==='subset'){S.subset=n;updateTest();}
 else if(action==='trial')trial(n);
 else if(action==='cm'){cancelGlide();moveFront(n);}
 else if(action==='inspect'){S.lab=M.measure(n);S.filter='all';openPanel('lab');}
 else if(action==='editTrial'){S.lab=M.measure(S.last.id,S.last.raw);S.filter='all';openPanel('lab');}
 else if(supported.includes(action))openPanel(action);
 else sheetAction(action,k);
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-action]');
 if(!button || button.disabled)return;
 const [action,k]=button.dataset.action.split(':');pick(action,k);
});
document.addEventListener('input',e=>{
 if(e.target.id==='distance'){manual=true;cancelGlide();moveFront(e.target.valueAsNumber);}
 else if(e.target.id==='epoch')moveEpoch(e.target.valueAsNumber);
 else if(e.target.dataset.input!==undefined)editReading(e.target);
});
document.addEventListener('change',e=>{
 if(e.target.id==='questionChoice')sheetAction('q',e.target.value);
 if(e.target.id==='record')loadRecord(+e.target.value);
 if(e.target.id==='filter')filterRows(e.target.value);
});
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return;
 if(e.target.matches('input,select,textarea,[contenteditable]'))return;
 if(panel.open)return;
 const key=e.key.toLowerCase();
 if(key===' ' && e.target.closest('button,a'))return;
 const fast={'arrowright':S.ar?'prev':'next','arrowleft':S.ar?'next':'prev','pagedown':'next','pageup':'prev',' ':'next',
  'm':'menu','f':'fullscreen','e':'evidence','n':'talk','l':'lab','q':'question','t':'time','home':'show:0','end':'show:7'};
 if(S.scene===6&&['1','2','3'].includes(key)) {e.preventDefault();if(!e.repeat)pick('trial',key);return;}
 const cmd=fast[key];if(!cmd)return;
 e.preventDefault();if(e.repeat)return;
 if(cmd==='talk'&&!canTime())return;
 pick(...cmd.split(':'));
});
let touch;
main.addEventListener('touchstart',e=>{
 touch=e.touches.length!==1||e.target.closest('input,select,a,button,.no-swipe,details')?null:e.touches[0];
},{passive:true});
main.addEventListener('touchend',e=>{
 if(!touch||e.touches.length||panel.open)return;
 const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
 touch=null;
 if(Math.abs(dx)>75&&Math.abs(dx)>Math.abs(dy)*2)pick((dx<0)!==S.ar?'next':'prev');
},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stopTimer();footer();}});
document.addEventListener('fullscreenchange',mast);
document.addEventListener('webkitfullscreenchange',mast);
panel.addEventListener('cancel',e=>{e.preventDefault();closePanel();});
panel.addEventListener('click',e=>{
 if(e.target!==panel)return;
 const b=panel.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closePanel();
});
window.addEventListener('hashchange',()=>{if(location.hash.slice(1)!==route[S.scene])firstRoute();});
window.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||panel.open||reduce.matches||pointerFrame||S.scene>0)return;
 pointerFrame=requestAnimationFrame(()=>{
  pointerFrame=0;
  document.body.style.setProperty('--mx', (e.clientX/innerWidth-.5).toFixed(3));
  document.body.style.setProperty('--my', (e.clientY/innerHeight-.5).toFixed(3));
 });
});
firstRoute();
