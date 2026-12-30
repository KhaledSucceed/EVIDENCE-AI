import {camera61} from './reel61.mjs';
const limit=x=>Math.max(0,Math.min(1,x));
const ease=(a,b,q)=>{const t=limit((q-a)/(b-a));return t*t*(3-2*t)};
export function descent({lens,pref,scene}){
 const view=document.createElement('div');
 view.id='tide61';view.setAttribute('aria-hidden','true');
 view.innerHTML=`<img alt=""><video playsinline disablepictureinpicture muted preload="none"></video>
  <div class="legend61"><i></i><span>Underwater pipeline<br><strong>3D illustration</strong></span></div>`;
 lens.after(view);
 const seek=camera61(view,pref,{cover:true,onMissing(){view.hidden=true;view.dataset.unavailable='yes';scene.classList.remove('atsea61')}});
 let current=0;
 function draw(q,animate=true,ring=''){
  current=q;
  const visible=q<(ring ? .717 : .572)&&!view.dataset.unavailable;
  if(view.hidden===visible)view.hidden=!visible;
  if(!visible){scene.classList.remove('atsea61');return}
  // Preserve mobile line breaks while the original text fades out.
  scene.classList.toggle('atsea61',q<.5);
  const moving=animate&&!pref.matches;
  const aperture=moving&&ring;
  const opacity=aperture?1-ease(.425,.704,q)*.92-.08*ease(.26,.43,q):moving?1-ease(.324,.569,q):Number(q<.5);
  view.style.opacity=String(opacity);
  view.style.clipPath=aperture||'none';
  view.style.setProperty('--clear61',String(1-ease(.08,.255,q)));
  seek(q/.618,animate)
 }
 pref.addEventListener('change',()=>draw(current,!pref.matches));
 return draw
}
