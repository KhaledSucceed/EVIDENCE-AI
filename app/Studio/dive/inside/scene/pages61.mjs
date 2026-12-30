/* Public delivery of the existing lab. Only published records are read.
   Source images, the private API, device discovery and motor control are absent. */
import './code-window.mjs?v=60';
import {read} from './replay-bank.mjs';
import {browserRun,downloadTrace} from './browser-inference.mjs';
import {bindField} from './scope61.mjs';
import {safe} from './seminar-tools.mjs';
import {bindReview,presetReview} from './mission61.mjs';
import {photo} from './pixel-web61.mjs';
const by=id=>document.getElementById(id);
const json=async (path,pin,signal)=>JSON.parse(new TextDecoder().decode(await read(path,pin,signal)));
const pin='cdd018bd2798f2ab0a617b9e155bc1c72e16735d34cbd2020f3533988f95ad0f';
const positions='186d7e5c2975ac3a567f9c668df7443bd72f8ff8babe298247fbc004840ae3b2';
const count='How many tiles are flagged in this photo?',cracks='Which pipes contained cracks?';
const cmd='حسن الصورة بس متتبعش الحيطة';
function checked(s){
 const {tile,tile:{scores,threshold,flagged}}=s.review;
 // The source file and the resized model input have different digests.
 if(s.review.motor_output!==false||s.review.digest!=='cb15eb2b29180fe12ce6655bbe7a7e5b0a08620677724f137e31dad63d4e026c'||
   tile.input_digest!=='11700e33c7c7e43d33f736781a78c4b8622f673295a2d35cbaf202d67f56c78a'||
   scores.length!==8||!scores.every(r=>r.length===8&&r.every(x=>Number.isFinite(x)&&x>=0&&x<=1))||
   scores.flat().filter(v=>v>=threshold).length!==flagged)throw Error('Unverified grid.');
 return tile
}
function inspect(body,session,signal,claim){
 const tile=checked(session),values=tile.scores.flat(),limit=tile.threshold;
 let index=values.indexOf(Math.max(...values)),turn=0,type='question',last;
 const prompts=[['Count',count],['Cracks',cracks],['Peak','Which tile has the highest score in this photo?'],['Missing field','كام خانة فيها ثقوب جوه الماسورة'],['Request',cmd]];
 body.innerHTML=`<div class="websplit61 questionWeb61">
 <section><div class="line61"><b>${tile.flagged} of 64 tiles flagged</b><span>Threshold ≥ ${limit}</span></div>
 <div id="tilesWeb61" role="group" aria-label="Eight rows of recorded scores">${values.map((x,i)=>`<button data-pick61="${i}" aria-label="Row ${1+Math.floor(i/8)}, column ${1+i%8}, score ${x.toFixed(6)}" class="${x>=limit?'yes61':''}" style="--tone:${Math.round(12+x*74)}%">${i+1}</button>`).join('')}</div>
 <div id="tileWeb61" aria-live="polite"></div>
 <p>Recorded Atto scores on one training-source still. No crack labels. The photograph stays offline.</p>
 </section>
 <section class="wordsWeb61"><small>Read back the evidence</small>
 <div class="switch61">${prompts.map(([label],i)=>`<button data-prompt61="${i}">${label}</button>`).join('')}</div>
 <form id="askWeb61"><label for="wordsWeb61">Try your own wording</label>
 <textarea dir="auto" rows="2" id="wordsWeb61" maxlength="300" required></textarea>
 <div class="switch61"><select aria-label="Interpretation" id="modeWeb61"><option value="question">Ask a question</option><option value="command">Read a request</option></select>
 <select id="reprWeb61" aria-label="Representation"><option value="counts">Counts</option><option value="tfidf">TF-IDF</option></select>
 <button type="submit" class="primary61">Run →</button></div></form>
 <div id="resultWeb61" aria-live="polite"></div>
 <div class="switch61"><button data-page61="diagnostic">36 probes ↗</button><button data-page61="mission">Review ↗</button><button type="button" id="saveWeb61" disabled>Trace ↓</button></div>
 <p>Your text stays in this tab. A trace contains the text and decision. No movement is possible.</p></section></div>`;
 const area=by('wordsWeb61'),selector=by('modeWeb61'),repr=by('reprWeb61'),display=by('resultWeb61'),save=by('saveWeb61');
 function pick(i){
   index=i;
   for(const b of by('tilesWeb61').children){
     const on=Number(b.dataset.pick61)===i;
     b.setAttribute('aria-pressed',String(on));b.tabIndex=on?0:-1
   }
   by('tileWeb61').textContent='Row '+(1+(i>>3))+' · column '+(1+i%8)+' · '+values[i].toFixed(6)+' · '+(values[i]>=limit?'Flagged':'Below threshold')
 }
 by('tilesWeb61').onclick=e=>{if(e.target.dataset.pick61!=null)pick(+e.target.dataset.pick61)};
 by('tilesWeb61').onkeydown=e=>{
   const d={ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[e.key];if(!d)return;
   e.preventDefault();pick(Math.min(63,Math.max(0,index+d)));by('tilesWeb61').children[index].focus()
 };
 function invalidate(){++turn;last=null;save.disabled=true;display.replaceChildren()}
 function change(){
   invalidate();type=selector.value;
   repr.innerHTML=type==='command'?'<option value="context">Bigram + backoff</option><option value="word">Unigram</option><option value="attention">Attention</option>':'<option value="counts">Counts</option><option value="tfidf">TF-IDF</option>'
 }
 async function go(){
   invalidate();const seq=turn;
   const input={text:area.value.trim(),method:repr.value,morph:true,receipt:true};
   display.textContent='Reading the saved evidence…';
   try{
     const r=await browserRun(type,input,session);
     if(seq!==turn||signal.aborted)return;
     if(r.motor_output!==false)throw Error('Unexpected response.');
     const status=v=>{last={record:r,review:v,motor_output:false};save.disabled=false};
     if(type==='command'){
       display.innerHTML=`<b>${r.status==='clarify'?'Ask for clarification':'Proposed reading'}</b><div class="piecesWeb61">${r.units.map(u=>`<bdi>${safe(u)}</bdi>`).join(' ')}</div>${r.actions.map(a=>`<p>${a.polarity==='avoid'?'Excluded':'Requested'} · <bdi>${safe([a.action,a.target,a.condition].filter(Boolean).join(' '))}</bdi></p>`).join('')}${r.questions.map(t=>`<p>${safe(t)}</p>`).join('')}<p><a href="./app/NLP/main.py#L2443-L2491">Action roles</a> · NLP Full Lec pp. 290–291, 305–311</p>`;
       status('proposal');return
     }
     display.innerHTML='<div class="feedbackWeb61"></div><details><summary>Why this result?</summary>'+r.ranking.map(a=>`<p>${safe(a.field)} · ${a.score.toFixed(5)}</p>`).join('')+'<p><a href="./app/NLP/main.py#L2589-L2668">Retrieval and review</a> · NLP Full Lec pp. 252–255, 265–269. Lab 3 cells 18 and 25.</p></details>';
     const result=display.firstElementChild;
     if(!r.answer){result.textContent='Withheld · '+r.reason;status('withheld');return}
     bindField(result,{key:r.key,text:input.text,reveal:()=>{
       if(seq!==turn)return;
       result.innerHTML=`<b>${safe(r.answer)}</b><p>${safe(r.source)}</p>`;status('field shown')
     },decline:()=>status('withheld by reviewer')})
   }catch(e){if(seq===turn&&!signal.aborted)display.textContent=e.message}
 }
 function preset(i){selector.value=i===4?'command':'question';change();area.value=prompts[i][1];go()}
 repr.onchange=invalidate;area.oninput=invalidate;selector.onchange=change;
 by('askWeb61').onsubmit=e=>{e.preventDefault();go()};
 save.onclick=()=>{if(last)downloadTrace(last,'readback')};
 body.querySelectorAll('[data-prompt61]').forEach(b=>b.onclick=()=>preset(+b.dataset.prompt61));
 pick(index);preset(claim?1:0)
}
function operator(body,session,study,open,signal,view){
 const tile=checked(session);
 if(study.motor_output!==false||study.records.length!==900)throw Error('Unexpected position study.');
 body.innerHTML='<section id="dry61" aria-label="Simulated operator review"></section><div class="switch61 bottomWeb61"><button id="traceWeb61">Save trace ↓</button><button data-page61="learn">Training ↗</button><button data-page61="diagnostic">Language probes ↗</button></div>';
 const post=async(op,input)=>{
   if(op==='sensor')return browserRun('sensor',input,session);
   const r=await browserRun(op==='frame-request'?'command':'question',{text:input.text,morph:true,method:input.method,receipt:true},session);
   return {...r,scoreDigest:session.review.digest,morph:r.morphology}
 };
 const review=bindReview({holder:by('dry61'),post,notify:()=>{},leave:i=>open(i===0?'field':'inspect'),reload:start});
 function start(key){
   const id=key==='gain'?353:410,r=study.records[id];
   if(r.id!==id||r.corrected.both!==(id===353))throw Error('Unexpected case.');
   const a={...r,views:{raw:r.raw,corrected:r.corrected},positionFile:positions,
      scoreDigest:session.review.digest,tile,paired:true,partition:'comparison',motor_output:false};
   review.start(presetReview(a,key))
 }
 by('traceWeb61').onclick=()=>{const r=review.log();if(r)downloadTrace(r,'simulated-review')};
 signal.addEventListener('abort',review.clear,{once:true});
 start(String(view)==='353'?'gain':'loss')
}
export function mount({body,which,view,open}){
 const ctl=new AbortController(),signal=ctl.signal;
 const mission=which==='mission'||which==='review'||which==='failure'||which==='field'&&['410','353'].includes(String(view));
 const qa=which==='inspect'||which==='claim';
 by('caseTitle61').textContent=mission?'Can we sign this note?':qa?'What do the flags mean?':'Follow one pixel';
 body.addEventListener('click',e=>{const b=e.target.closest('[data-page61]');if(b)open(b.dataset.page61)},{signal});
 if(!mission&&!qa)photo(body,open,signal);
 else Promise.all([json('review/seminar.json',pin,signal),mission?json('app/DIP/paired/results.json',positions,signal):null]).then(([session,study])=>{
   if(signal.aborted)return;
   if(mission)operator(body,session,study,open,signal,view);
   else inspect(body,session,signal,which==='claim'||new URLSearchParams(location.search).get('try')==='claim')
 }).catch(e=>{if(!signal.aborted){body.textContent='Could not verify these records. Check your connection and reopen the lab.';console.error(e)}});
 return ()=>ctl.abort()
}
