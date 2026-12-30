/* CP60. Keep one course and one presenter clock behind every inspection.
   Neither the host nor any other page receives a photograph automatically. */
import {publicInput} from './lab-entry.mjs';
import {safe} from './seminar-tools.mjs';
import {aperture} from './aperture.mjs?v=60';
import {rehearsalClock} from './clock.mjs?v=60';
const by=id=>document.getElementById(id);
const control=(id,text,title)=>{
 const b=document.createElement('button');b.id=id;b.type='button';b.innerHTML=text;
 b.title=title;b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-label',title);
 return b
};
export function stage({course,desk,getIndex,chapters,pause,notes,go}){
 const nip=course==='AIE241';
 const local=!document.documentElement.hasAttribute('data-static60')&&location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
 const current=()=>chapters[getIndex()],speaker=()=>desk.lookup(current().slot)||current().short;
 const root=document.documentElement;
 root.classList.add('show60');
 // Pages includes this sheet before the header is painted. Keep the
 // fallback for standalone entries that load the controls on demand.
 if(!by('presenter-style61')){
   const style=document.createElement('link');
   style.rel='stylesheet';style.id='presenter-style61';
   style.href=new URL('./defense-stage.css?v=60.5',import.meta.url);
   document.head.append(style)
 }
 if(course==='AIE231'){
  rehearsalClock({chapters,getIndex,desk,pause});return
 }
 const qa=control('ask60','Q&amp;A','Practice examiner questions (Q)');
 qa.setAttribute('aria-keyshortcuts','Q');
 const photo=control('bring60','<svg width="18" height="16" viewBox="0 0 20 18" aria-hidden="true"><rect x="1" y="1" rx="3" width="18" height="16"/><circle cx="6" cy="6" r="1.6"/><path d="m2 14 5-4 3 2 4-5 5 5"/></svg><span>Try <b>a photo</b></span>','Try a photo (U)');
 if(nip){
   photo.querySelector('span').textContent='Ask';
   photo.title='Question the recorded scores (U)';photo.setAttribute('aria-label',photo.title)
 }
 photo.setAttribute('aria-keyshortcuts','U');
 notes.before(photo,qa);
 const overlay=document.createElement('dialog');overlay.id='theatre60';
 overlay.setAttribute('aria-labelledby','cap60');document.body.append(overlay);
 let cleanup=null,version=0,trigger;
 function close(){if(overlay.open){overlay.close();dispose()}}
 function dispose(){
   ++version;cleanup?.();cleanup=null;overlay.replaceChildren();
   root.classList.remove('inside60');trigger?.focus({preventScroll:true});
 }
 overlay.addEventListener('cancel',e=>{e.preventDefault();close()});
 overlay.addEventListener('close',()=>{if(!overlay.open&&overlay.hasChildNodes())dispose()});
 async function open(kind,payload=null){
   if(by('drawer')?.open||overlay.open)return;
   if(kind==='photo'){
     pause();
     publicInput(nip?(payload?.claim?'claim':'inspect'):'field',photo);
     return
   }
   pause();trigger=kind==='photo'?photo:kind==='exam'?qa:document.activeElement;
   const turn=++version;
   root.classList.add('inside60');
   overlay.className='mode-'+kind;
   overlay.innerHTML=`<div class="mast60"><span class="course60">${course}</span><h2 id="cap60">${{photo:'Photo lab',exam:'Oral practice',listen:'Inside attention',retrieve:'Inside retrieval',case410:'Where the hit was lost'}[kind]}</h2><span class="p60"><span>Presenting</span> <bdi>${safe(speaker())}</bdi></span><button id="leave60" type="button" aria-label="Return to presentation" title="Return to presentation (Esc)">×</button></div><div id="live60" role="status">Loading the evidence…</div>`;
   by('leave60').onclick=close;
   overlay.showModal();overlay.scrollTop=0;
   try{
     const mod=await(kind==='case410'?import('./position-trial.mjs?v=60'):kind==='exam'?import('./examiner.mjs?v=60'):import('./language-depth.mjs?v=60'));
     if(!overlay.open||version!==turn)return;
     const body=by('live60');body.removeAttribute('role');
     cleanup=mod.mount({body,course,nip,local,close,chapters,index:getIndex(),speaker,desk,go,payload,jump:()=>{
       close();overlay.addEventListener('close',()=>open('photo'),{once:true})
     }})
   }catch(e){
     if(version===turn&&overlay.open)by('live60').textContent='The demonstration could not load. Return to the recorded evidence and reload this page.';
     console.error(e)
   }
 }
 photo.onclick=()=>open('photo');qa.onclick=()=>open('exam');
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||overlay.open||by('drawer')?.open)return;
   if(e.target.closest('input,textarea,select,[contenteditable=true]'))return;
   const k=e.key.toLowerCase();
   if(k==='v'){e.preventDefault();if(nip)open('photo',{claim:true});else open('case410');return}
   if(k==='u'||k==='q'){e.preventDefault();open(k==='u'?'photo':'exam')}
 });
 const use=new URLSearchParams(location.search).get('try');
 if(use==='exam'||(!nip&&use==='case410'))open(use);

 aperture({nip,getIndex});
 rehearsalClock({chapters,getIndex,desk,pause});
 return {open,overlay}
}
