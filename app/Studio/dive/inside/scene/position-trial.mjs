/* One existing evaluation record. Re-run the locator only on the laptop with
   the retained source. All four numeric stage choices work without that image. */
import {read} from './replay-bank.mjs';
import './code-window.mjs?v=60';
const filePin='186d7e5c2975ac3a567f9c668df7443bd72f8ff8babe298247fbc004840ae3b2';
const routes=[['raw','Input'],['point','Point only'],['spatial','Mean only'],['corrected','Point + mean']];
const fmt=x=>Number(x).toFixed(1);
const log=(msg)=>document.getElementById('origin410').textContent=msg;
const gid=id=>document.getElementById(id);
export function mount({body,local,jump}){
 let current='raw',mask=false,live=true,shown=false,frame=null;
 if(!gid('style410')){
   const sheet=document.createElement('link');sheet.id='style410';sheet.rel='stylesheet';
   sheet.href=new URL('./position-trial.css?v=60',import.meta.url);document.head.append(sheet)
 }
 const ctrl=new AbortController();
 body.innerHTML='<div class="ready60">Verifying four recorded positions…</div>';
 async function load(){
   const study=JSON.parse(new TextDecoder().decode(await read('app/DIP/paired/results.json',filePin,ctrl.signal)));
   if(!live)return;
   const r=study.records[410],truth=r.truth,edge=truth+25;
   if(r.id!==410||study.motor_output!==false||r.raw.bottom!==true||r.corrected.bottom!==false)throw Error('Unexpected record.');
   const left=truth-40,right=truth+50;
   const portion=x=>100*(x-left)/(right-left);
   const label=()=>routes.find(([id])=>id===current)[1];
   const mm=(x,n=2)=>Number(x).toFixed(n);
   body.innerHTML=`<article class="lesson410">
   <div class="controls410">
    <div class="choices60" role="group" aria-label="Case 410 · processing path">${routes.map(([k,text])=>`<button type="button" data-branch="${k}" aria-pressed="${current===k}">${text}</button>`).join('')}</div>
    <button type="button" id="mask410" hidden aria-pressed="false">Show mask</button>
   </div>
   <div class="picture410">
    <div id="plane410">
      <div id="back410"></div><div id="line410"></div>
      <span class="tag410">410 &nbsp; / &nbsp; Green · 0.2</span><span id="measured410"></span>
    </div>
    <div class="ruler410" aria-label="Bottom position in pixels, enlarged around the reference">
      <div class="pass410" style="left:${portion(truth-25)}%;width:${portion(edge)-portion(truth-25)}%"></div>
      <div class="mark410" style="left:${portion(truth)}%"><span>Target ${fmt(truth)}</span></div>
      <div class="mark410 limit410" style="left:${portion(edge)}%"><span>Limit ${fmt(edge)}</span></div>
      <div id="pin410"></div>
    </div>
    <p id="origin410" role="status">Held-out photograph · saved positions only.</p>
   </div>
   <section class="story410">
    <p class="label60">Hold the locator fixed &nbsp; / &nbsp; Row 359</p>
    <h3>Which step <em>loses the hit?</em></h3>
    <div id="ask410">
      <p>The input passes. The combined result misses. Predict what happens when we run each operation on the original by itself.</p>
      <div class="choices60" role="group" aria-label="Predict the miss">
       <button data-guess="point">Point only</button><button data-guess="spatial">Mean only</button>
       <button data-guess="both">Each by itself</button></div>
      <p class="tip410">The bottom error must be strictly below 25 pixels. The middle has a separate mask check.</p>
    </div>
    <div id="show410" hidden>
      <p id="answer410" role="status"></p>
      <div class="list410">${routes.map(([k,text])=>`<button type="button" data-goto410="${k}"><span>${text}</span><span>${fmt(r[k].x)} px</span><strong>${fmt(Math.abs(r[k].x-truth))} · ${r[k].bottom?'hit':'miss'}</strong></button>`).join('')}</div>
      <p class="tip410">PSNR ${mm(r.raw.quality[1])} → ${mm(r.corrected.quality[1])} dB. SSIM ${mm(r.raw.quality[2],3)} → ${mm(r.corrected.quality[2],3)}. Both improved. The bottom position got worse.</p>
      <button type="button" id="again410">Try again</button>
    </div>
   </section>
   <div class="further410"><details><summary>How the numbers were obtained</summary>
     <p id="work410"></p><p id="why410"></p>
     <p>First compare the point operation with the input, then the mean with the input. The combined path applies the point operation first. The same dark-band measurement runs on every path. M5’s separate line fit is outside this comparison.</p>
     <p>One case cannot establish an overall effect. Among 600 evaluation variants the input passed both checks on 162 and the combined path on 183. Thirty-nine became hits and 18 lost a hit. Variants share source images.</p>
     <p>Similarity numbers come from the paired record. The laptop rechecks coordinates without using annotations to choose the position. In a new, unpaired picture there is no reference score.</p>
     <p>DIP FULL Lec pp. 33–41, 65–69, 419–446, 461 · Lecture 10 pp. 17, 28–29 · The 25 px rule belongs to this experiment.</p>
     <p><a href="./app/DIP/main.py#L63-L104">Adjust &amp; enhance</a> · <a href="./app/DIP/main.py#L1045-L1113">Measure the region</a> · <a href="./app/DIP/main.py#L1122-L1129">Check the location</a></p>
   </details><button type="button" id="own410">Try another image ↗</button></div></article>`;
   const photo=gid('back410'),pin=gid('pin410'),explain=gid('why410'),film=gid('plane410');
   function select(k){
    current=k;
    const level=r[k],error=Math.abs(level.x-truth),slice=frame?.stages[k];
    for(const b of body.querySelectorAll('[data-branch],[data-goto410]'))b.setAttribute('aria-pressed',String((b.dataset.branch||b.dataset.goto410)===k));
    const projected=shown||k==='raw';
    film.dataset.out=String(!level.bottom&&projected);
    pin.hidden=!projected;pin.style.left=portion(level.x)+'%';pin.textContent=fmt(level.x);
    pin.dataset.ok=String(level.bottom);
    gid('measured410').textContent=projected?label()+' · '+fmt(error)+' px error':label();
    if(slice){
     photo.replaceChildren();
     const im=document.createElement('img');im.src=slice[mask?'mask':'photo'];im.alt='Case 410 · '+label()+(mask?' · binary mask':' · image');
     photo.append(im);
     const [a,b]=slice.crossing[1];
     explain.textContent='Selected bottom span '+a+'–'+b+' → ('+a+' + '+b+') / 2 = '+fmt((a+b)/2)+' px. Threshold '+mm(slice.threshold,4)+'. There are '+slice.bottom_runs.length+' bottom runs. The selected region reaches the middle and passes the shape checks.';
     log('Local replay · four positions matched the record. '+(mask?'Mask':'Photograph')+' · 640 × 360')
    }else{
     photo.innerHTML=`<div class="numeric410"><span>Saved position</span><strong>${projected?fmt(level.x):'?'}</strong><span>${projected?'pixels at the bottom':'Make a prediction'}</span></div>`;
     explain.textContent='Positions are from DIP/paired/results.json, record 410. The original pixels are available only on the presentation laptop.'
    }
    gid('line410').hidden=!slice||!projected;
    if(slice){
      const x=level.x;
      gid('line410').innerHTML=`<svg viewBox="0 0 640 360" preserveAspectRatio="none" aria-label="Two measured rows. Amber is the bottom observation. Green marks the acceptable interval." role="img">
        <rect x="${truth-25}" y="335" width="50" height="25" fill="#85ffe3" fill-opacity=".25"/>
        <path d="M ${truth} 313 V360 M ${edge} 328 V360" stroke="#97ffdc" stroke-width="2"/>
        <path d="M ${x} 301 V360" stroke="#ffd789" stroke-width="2.6"/><circle cx="${x}" cy="352" r="5" fill="#ffcf83" stroke="#352600"/>
        <path d="M0 180 H640" stroke="#f2f9fa" opacity=".45" stroke-width="1.2" stroke-dasharray="6 6"/>
        <circle cx="${level.mid}" cy="180" r="6" fill="#061b22" stroke="#9bfdda" stroke-width="2.8"/></svg>`
    }
    gid('work410').textContent=label()+' · middle x = '+fmt(level.mid)+' in reference span '+r.middle_runs[0].join('–')+' px. Bottom |'+fmt(level.x)+' − '+fmt(truth)+'| = '+fmt(error)+' px. '+(level.bottom?'Pass.':'Miss.');
    gid('mask410').setAttribute('aria-pressed',String(mask));gid('mask410').textContent=mask?'Show photo':'Show mask';
   }
   for(const b of body.querySelectorAll('[data-branch],[data-goto410]'))b.onclick=()=>select(b.dataset.branch||b.dataset.goto410);
   const answer=gid('answer410');
   for(const b of body.querySelectorAll('[data-guess]'))b.onclick=()=>{
     shown=true;gid('ask410').hidden=true;gid('show410').hidden=false;
     answer.textContent=(b.dataset.guess==='both'?'Yes. ':'Look at both controls. ')+'Each alone misses. Mean alone is just 0.8 px over the limit.';
     select('corrected');body.querySelector('[data-goto410="corrected"]').focus({preventScroll:true});
     if(innerWidth<741)answer.scrollIntoView({block:'center'})
   };
   gid('mask410').onclick=()=>{mask=!mask;select(current)};
   gid('own410').onclick=jump;
   gid('again410').onclick=()=>{shown=false;mask=false;gid('ask410').hidden=false;gid('show410').hidden=true;select('raw');body.querySelector('[data-guess]').focus()};
   select('raw');

 }
 load().catch(e=>{if(live)console.error('Case 410',e);if(live)body.textContent='Case 410 could not be verified. Close this view and reload the presentation.'});
 return ()=>{live=false;ctrl.abort();frame=null}
}
