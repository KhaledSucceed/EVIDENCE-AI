// The numerical frame record can be studied without distributing the photo.
import {safe} from './seminar-tools.mjs';
export function framePanel(root,{replay,onChange,ask,back}){
 const record={...replay,source:'Stored benchmark still'},t=record.tile,flat=t.scores.flat();
 const top=flat.indexOf(Math.max(...flat)),hit=flat.filter(x=>x>=t.threshold).length;
 if(flat.length!==64||hit!==t.flagged||t.peak[0]!==1+Math.floor(top/8)||t.peak[1]!==1+top%8)
  throw Error('This score grid is incomplete.');
 onChange(record);
 root.innerHTML=`<div class="map59">
 <section><div class="map59-head"><span>Recorded output · 8 × 8</span><span>Atto · ${t.threshold.toFixed(2)} threshold</span></div>
 <div class="map59-grid" aria-label="Recorded model scores" role="group">${flat.map((score,i)=>`<button type="button" data-tile="${i}" tabindex="${i===top?0:-1}" style="--score:${score.toFixed(5)}" aria-label="Row ${1+(i>>3)}, column ${1+(i%8)}, score ${score.toFixed(5)}, ${score>=t.threshold?'flagged':'below threshold'}" class="${score>=t.threshold?'yes':''}"><span>${score>=t.threshold?'◆':'·'}</span></button>`).join('')}</div>
 <div class="map59-stat" role="status"></div></section>
 <section class="fr-words"><p class="map59-head">One stored record · no camera</p>
 <h2>${hit} flags.<br><em>What can we say?</em></h2>
 <p>Each square is a score on the original RGB input. A diamond marks a value at or above ${t.threshold}. Select any square to check it.</p>
 <p>This training-source still has no crack labels. Scores can flag a region for review. They cannot establish that it contains a defect.</p>
 <div class="tools"><button type="button" data-action="ask">Ask about this record →</button><button type="button" data-action="peak">Strongest tile</button><button type="button" data-action="return">Back to request</button></div>
 <p class="map59-credit">${safe(record.water)} preset · ${safe(record.filter)} smoothing is a separate image path. <a href="./app/Bridge/README.md">Pi 4 timing</a> · Atto, 4 CPU threads, 118.10 ms mean inference over 300 calls on one still. No camera or motor output.</p>
 </section></div>`;
 const buttons=Array.from(root.querySelectorAll('[data-tile]')),info=root.querySelector('.map59-stat');
 function select(i,move){
  for(const [j,b]of buttons.entries()){b.setAttribute('aria-pressed',String(i===j));b.tabIndex=i===j?0:-1}
  if(move)buttons[i].focus({preventScroll:true});
  info.textContent=`Row ${1+(i>>3)} · column ${1+i%8}   /   ${flat[i].toFixed(5)}   ·   ${flat[i]>=t.threshold?'Flagged':'Below threshold'}`
 }
 select(top,false);
 for(const [i,b]of buttons.entries()){
   b.onclick=()=>select(i,false);
   b.onkeydown=e=>{
     const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-8,ArrowDown:8}[e.key];
     if(!step)return;
     e.preventDefault();e.stopPropagation();select(Math.max(0,Math.min(63,i+step)),true)
   }
 }
 root.querySelector('[data-action="peak"]').onclick=()=>select(top,true);
 root.querySelector('[data-action="ask"]').onclick=ask;
 root.querySelector('[data-action="return"]').onclick=back;
 return {dispose(){}}
}
