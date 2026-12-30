/* A rehearsal deadline shares the section budgets, independent of slide play.
   Touching a sample, opening a proof or scrolling never quietly stops it. */
export function rehearsalClock({chapters,getIndex,desk,pause}){
 const solo=new URLSearchParams(location.search).get('solo')==='1';
 const pad=k=>String(k).padStart(2,'0'),format=n=>Math.floor(n/60)+':'+pad(n%60);
 const holder=document.createElement('div'),proof=document.getElementById('proof');
 holder.id='timing60';proof.before(holder);holder.append(proof);
 holder.insertAdjacentHTML('afterbegin',`<span id="pass60" aria-live="polite"></span><button type="button" id="pace60" aria-keyshortcuts="B"></button><button type="button" id="resetPace60" hidden title="Reset rehearsal clock" aria-label="Reset rehearsal clock">↺</button>`);
 const button=holder.querySelector('#pace60'),reset=holder.querySelector('#resetPace60'),hint=holder.querySelector('#pass60');
 const current=()=>chapters[getIndex()];
 const budget=()=>1000*(solo?(current().turnSeconds||current().seconds):chapters.reduce((t,x)=>t+x.seconds,0));
 let left=budget(),deadline=0,interval=0,lastNotice='',initial=current().slot;
 function indicate(text){
   if(text!==lastNotice){hint.textContent=text;lastNotice=text}
 }
 function paint(){
   if(interval)left=Math.max(0,deadline-performance.now());
   if(left===0)stop();
   const time=Math.ceil(left/1000);
   button.textContent=time?format(time):'0:00';
   button.setAttribute('aria-pressed',String(!!interval));
   button.setAttribute('aria-label',(interval?'Pause':left===0?'Restart':left===budget()?'Start':'Resume')+' rehearsal clock, '+format(time)+' remaining');
   button.title='B · '+(solo?'This speaker':'Full talk')+' · runs through interaction and questions';
   holder.dataset.urgent=String(time<=15);
   reset.hidden=left===budget()||!!interval;
   if(!left){indicate('Time up');return}
   if(!interval||solo){indicate('');return}
   const used=(budget()-left)/1000;
   let end=0,n=0;
   for(;n<chapters.length;n++){end+=chapters[n].seconds;if(used<end)break}
   const row=chapters[n],next=chapters[n+1];
   if(row&&row.slot!==current().slot)indicate('Due · '+(desk.lookup(row.slot)||row.short));
   else if(next&&row?.slot!==next.slot&&end-used<9)indicate('Next · '+(desk.lookup(next.slot)||next.short));
   else indicate('')
 }
 function stop(){clearInterval(interval);interval=0}
 function restore(){stop();left=budget();paint()}
 function toggle(){
   if(interval){left=Math.max(0,deadline-performance.now());stop()}
   else{
     if(!left)left=budget();pause();
     deadline=performance.now()+left;interval=setInterval(paint,240)
   }
   paint()
 }
 button.onclick=toggle;reset.onclick=restore;
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.repeat||document.querySelector('dialog[open]')||
     e.target.closest('textarea,select,input,[contenteditable=true]'))return;
  if(e.key.toLowerCase()==='b'){e.preventDefault();toggle()}
 });
 if(solo)new MutationObserver(()=>{if(initial!==current().slot){initial=current().slot;restore()}}).observe(document.getElementById('count'),{childList:true});
 paint()
}
