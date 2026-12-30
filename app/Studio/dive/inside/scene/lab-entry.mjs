/* One optional field instrument. It opens above the current camera position.
   No request, photo, session token or path is placed in the address. */
const q=new URLSearchParams(location.search);
const route=q.get('present');
const local=!document.documentElement.hasAttribute('data-static60')&&location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
const by=id=>document.getElementById(id);
const call=document.createElement('button');
call.id='dock61';call.type='button';
call.setAttribute('aria-haspopup','dialog');
call.setAttribute('aria-keyshortcuts','L');
call.title='Open the inspection lab (L)';
call.setAttribute('aria-label','Open the inspection lab');
call.innerHTML=' <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/><circle cx="12" cy="12" r="5"/><path d="M10 12h4m-2-2v4"/></svg><span>Lab</span>';
const modal=document.createElement('dialog');
modal.id='deck61';
modal.setAttribute('aria-labelledby','caseTitle61');
const requested=q.get('try')==='photo'?(route==='AIE241'?'inspect':'field'):q.get('try');
const map={claim:'claim','learn':'learn','failure':'failure','field':'field','diagnostic':'diagnostic','receive':'receive','review':'review','inspect':'inspect','mission':'mission'};
let release,focus,turn=0;
function abort(){
 ++turn;
 release?.();release=null;
 modal.replaceChildren();
 document.documentElement.classList.remove('testing61');
 if(focus?.isConnected)focus.focus({preventScroll:true})
}
function close(){
 if(!modal.open)return;
 modal.close();abort()
}
// The public edition has no upload, pairing, frame archive or controller endpoint.
export function publicInput(kind='field',source){
 if(!modal.isConnected||modal.open)return;
 return open(kind,source||by('bring60')||call)
}
async function open(which,source,preset,carry){
 const lesson=null;
 const below=source?.closest?.('#station61[open]');
 if(document.querySelector(below?'dialog[open]:not(#station61)':'dialog[open]'))return;
 focus=source||document.activeElement;
 document.dispatchEvent(new Event('pause61'));
 const run=++turn;
 document.documentElement.classList.add('testing61');
 const presenter=by('speaker')?.querySelector('bdi,b,strong,.name')?.textContent||by('speaker')?.innerText.replace(/presenting/ig,'').trim()||'';
 modal.innerHTML=`<header><div class="title61"><img alt="" src="./seal.svg"><div><small>Evidence AI &nbsp; / &nbsp; <span id="kind61"></span></small><h2 id="caseTitle61">Inspection lab</h2></div></div><div class="reader61"><small>Presenting</small><bdi></bdi></div><button aria-label="Close the inspection lab" id="depart61" title="Return to your place (Esc)">×</button></header><div id="stage61" role="status">Bringing the measurement into view…</div>`;
 modal.querySelector('.reader61 bdi').textContent=presenter;
 const unit=which==='learn'?'AIE231':which==='diagnostic'?'AIE241':which==='inspect'||which==='claim'?'AIE241':which==='mission'?'Operator simulation':route==='CSE281'?'CSE281':'Inspection study';
  by('kind61').textContent=unit;
  modal.querySelector('.reader61 small').textContent=unit===route?'Presenting':'Return to';
 by('depart61').onclick=close;modal.showModal();
 const body=by('stage61');
 try{
  const mod=await (which==='learn'||which==='diagnostic'?import('./records61.mjs'):import('./pages61.mjs'));
  if(turn!==run||!modal.open)return;
  body.removeAttribute('role');
  release=mod.mount({body,close,local,which,route,carry,lesson,view:preset??(which==='field'||which==='edges'?source?.dataset.archive61??by('scene')?.dataset.archive61??q.get('case'):q.get('case')),open:(part)=>{close();open(part,source,part==='field'?'pixel':undefined)}})
 }catch(e){
  if(run!==turn)return;
  body.textContent='The lab could not open. Check your connection and retry. Press Esc to keep presenting.';
  console.error(e)
 }
}
modal.addEventListener('cancel',e=>{e.preventDefault();close()});
modal.addEventListener('close',()=>{if(!modal.open&&modal.childNodes.length)abort()});
modal.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){e.preventDefault();close()}});
for(const event of ['touchstart','touchend','wheel'])modal.addEventListener(event,e=>e.stopPropagation(),{passive:true});
const choose=()=>{
 const shot=Number(by('scene').dataset.i);
 if(route==='AIE231'||(shot>=8&&shot<=17))return 'learn';
 if(!route&&shot>=33)return 'mission';
 if(route==='AIE241'||(shot>=18&&shot<=32))return location.hash==='#evidence'||shot>=30?'inspect':'diagnostic';
 return 'field'
};
call.onclick=()=>open(choose(),call);
document.addEventListener('enterLab61',e=>{
 const {which,view,button}=e.detail||{};
 if(Object.hasOwn(map,which)&&button?.closest?.('#station61[open]'))open(which,button,view)
});
document.addEventListener('click',e=>{const b=e.target.closest('[data-lab61]');if(b)open(b.dataset.lab61,b)});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open]'))return;
 if(e.key.toLowerCase()==='l'&&call.isConnected){e.preventDefault();open(choose(),call)}
});
function ready(){
 if(!by('loading')?.hidden)return;
 check.disconnect();
 document.body.append(modal);
 by('count').after(call);
 if(Object.hasOwn(map,requested))open(map[requested],call)
}
const check=new MutationObserver(ready);
check.observe(by('loading'),{attributes:true,attributeFilter:['hidden']});ready();
