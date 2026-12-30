/* CSE281 · synthetic calibration target, point samples and the linked source record.
   No restoration or scoring in the browser. The enhancement comes from the
   exact Python output. The only arithmetic here explains a selected pixel. */
export const $=id=>document.getElementById(id);
export const esc=x=>String(x).replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]));
export const fmt=(v,n=2)=>Number(v).toFixed(n);
export const title=s=>s[0].toUpperCase()+s.slice(1);
export const num=i=>String(i).padStart(2,'0');
export const channels=['Blue','Green','Red'];
export const stages={input:'Input',point:'Adjusted',both:'Enhanced',ref:'Reference',spatial:'Filter alone',source:'Archive input'};
export const label=r=>title(r.family)+' '+r.severity;
const recordRoot='https://github.com/KhaledSucceed/EVIDENCE-AI/blob/';
const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
import {read as verified} from './replay-bank.mjs';
const targetHashes={
 "app/DIP/paired/scores.json": "cc13ccbad7c932e373e29a754b144e55b7e6609ef1d8738fe1f5249249799e12",
 "app/DIP/target.json": "90ce2deb248e154897117e048bd784f57d8259e8aa086a8b28df891c3292f91c",
 "app/DIP/target-images.json": "0e80b66378b9a705372089f777d84068a23ed54a2f814c97b5ab9a1ea9f74403"
};
async function loadJSON(id,path,receive){
 const node=$(id);
 if(node)return JSON.parse(node.textContent);
 const name=path.slice(2),drawing=id==='dip-frames';
 const progress=drawing?(bytes,attempt,chunk)=>{
   receive?.(bytes,chunk);
   const portion=bytes/2876090;
   $('meter').value=.85*portion;
   $('notice').textContent='Loading the calibration target · '+Math.min(100,Math.floor(portion*100))+'%';
 }:null;
 return JSON.parse(new TextDecoder().decode(await verified(name,targetHashes[name],undefined,progress)))
}
export async function readIndex(){
 const [scores,chart]=await Promise.all([loadJSON('dip-data','./app/DIP/paired/scores.json'),loadJSON('dip-chart','./app/DIP/target.json')]);
 const d={...scores,...chart};
 if(d.format!=='evidence-ai/visibility/1'||!d.caseData?.length||d.changes.length!==600||d.paired?.length!==600||
    !d.caseData.every(r=>r.trace.filter===d.presets[r.family]?.filter))throw Error('The visibility record is incomplete.');
 return d
}

async function openPicture(value,digest,expected,source){
 if(typeof value!=='string'||value.length>1200000||!digest)throw Error('A calibration image is missing.');
 const raw=atob(value),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));
 if(await hash(bytes)!==digest)throw Error('A calibration image does not match its recorded bytes.');
 const url='data:image/'+(source?'jpeg':'png')+';base64,'+value;
 const img=new Image();img.src=url;await img.decode();
 if(img.naturalWidth!==expected[0]||img.naturalHeight!==expected[1])throw Error('Mismatched image dimensions.');
 return {url,img}
}

async function decodeTarget(r,picture){
   const urls={},values={},entries={...r.png,source:r.source};
   await Promise.all(Object.entries(entries).map(async([key,digest])=>{
     const {url,img}=await openPicture(picture?.[key],digest,key==='source'?r.native:[320,180],key==='source');
     urls[key]=url;
     if(!['input','point','both'].includes(key))return;
     // Native size, unscaled. Cross-check the BGR byte order against stages.csv.
     const cv=document.createElement('canvas');cv.width=320;cv.height=180;
     const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
     const rgba=ctx.getImageData(0,0,320,180).data;
     const bytes=new Uint8Array(320*180*3);
     for(let n=0,k=0;n<rgba.length;n+=4){
       bytes[k++]=rgba[n+2];bytes[k++]=rgba[n+1];bytes[k++]=rgba[n]
     }
     if(await hash(bytes)!==r.sha[key])throw Error('This browser changed the image pixels. Use an unmodified browser profile.');
     values[key]=bytes
   }));
   const obj={...r,urls,values};
   const check=traceAt(obj,r.trace.x,r.trace.y);
   for(const k of ['before','after','adjusted','patch']){
     if(String(check[k])!==String(r.trace[k]))throw Error('Pixel readings differ from the project trace.')
   }
   return obj
}

// Each complete record in the public JSON can be checked independently.
// The index pins every encoded picture, the native pixel arrays and a trace.
// Show only verified records, keeping the full archive check on the same request.
// The pixel lab uses the green input from this same public archive. Access is
// read-only and scoped to the open presentation. User files never enter it.
let sample;
export function greenInput(){return sample?.()}
export function gallery(index,waitForWater){
 const cards=new Map(),jobs=new Map();
 let signalFirst,signalWater;
 const opening=new Promise(resolve=>{signalFirst=resolve});
 const water=new Promise(resolve=>{signalWater=resolve});
 const changes=new EventTarget();
 function accept(id,picture){
   if(jobs.has(id))return jobs.get(id);
   const job=index.then(async d=>{
     const row=d.caseData.find(r=>r.id===id);
     if(!row)throw Error('Unknown target.');
     const valid=await decodeTarget(row,picture);
     cards.set(id,valid);
     if(id===12)signalFirst();
     if([12,2,7].every(n=>cards.has(n)))signalWater();
     changes.dispatchEvent(new Event('update'))
   });
   jobs.set(id,job);return job
 }
 // These byte ranges are generated from the existing, unmodified archive.
 // Verify the raw JSON record before parsing it. No second image download.
 const offsets=[
   [12, 55, 539406, "4e19b56a781e87b09ca73c1f949a1e7f3f6643bf819db88a95b67a7f4b0877b9"],
   [2, 539411, 1140690, "13c74b8bc2f156c372b8a5fa38b56033d2e92600aaaca135cac4c55ebe5bf7c8"],
   [7, 1140695, 1727218, "8a6d1613f319a0d8e261f131cff39431925cc95d543b9cdef57f30cfc80e36d8"],
   [0, 1727223, 2274754, "3edb13ce951917372fdc56f34f724f1ab87ed63eddd0e8b80f4c35fb8c499559"],
   [14, 2274760, 2876087, "67a6935b8dd6c27c324d0246dedf07b3d747aaaec0a1b8290ad83e7ef432540e"]
 ];
 let current=0,record,progress=0;
 function receive(total,chunk){
   if(!chunk){current=0;record=null;progress=0;return}
   const start=total-chunk.length;
   while(current<offsets.length){
     const [id,left,right,digest]=offsets[current];
     if(total<=left)return;
     if(!record)record=new Uint8Array(right-left);
     const a=Math.max(left,start),b=Math.min(total,right);
     if(a<b){record.set(chunk.subarray(a-start,b-start),a-left);progress+=b-a}
     if(total<right)return;
     const part=record;record=null;current++;
     if(progress===part.length&&!jobs.has(id)){
       hash(part).then(actual=>{
         if(actual===digest)return accept(id,JSON.parse(new TextDecoder().decode(part)))
       }).catch(()=>{}); // The final, whole-file check below reports any integrity failure.
     }
     progress=0
   }
 }
 const complete=Promise.all([index,loadJSON('dip-frames','./app/DIP/target-images.json',receive)]).then(async ([d,payload])=>{
   if(payload?.version!==d.format||!payload.pictures)throw Error('Reload to retrieve the matching calibration images.');
   await Promise.all(d.caseData.map(row=>accept(row.id,payload.pictures[row.id])));
   $('meter').value=1;
   if(cards.size!==d.caseData.length)throw Error('Missing target.')
 });
 sample=async()=>{
   await Promise.race([water,complete]);
   return cards.get(7).urls.input.split(',')[1]
 };
 // Fallback for embedded editions and browsers without a streaming response.
 return {cards,changes,complete,ready:Promise.race([waitForWater?water:opening,complete])}
}

// Reuse the kernel recorded by pixel_trace(). Read the actual output byte,
// including its rounding. At the edge of the array OpenCV uses REFLECT_101.
function reflect(n,limit){return n<0?-n:n>=limit?2*limit-n-2:n}
export function traceAt(row,x,y){
 const p=(stage,x,y)=>{
   const pos=3*(reflect(y,180)*320+reflect(x,320));
   return Array.from(row.values[stage].subarray(pos,pos+3))
 };
 const patch=[-1,0,1].map(j=>[-1,0,1].map(i=>p('point',x+i,y+j)));
 const div=row.trace.filter==='Gaussian'?16:9;
 const mask=row.trace.kernel.flat().map(w=>Math.round(div*w));
 const totals=[0,1,2].map(c=>patch.flat().reduce((sum,cell,i)=>sum+cell[c]*mask[i],0));
 return {...row.trace,x,y,patch,mask,totals,div,before:p('input',x,y),adjusted:p('point',x,y),after:p('both',x,y)}
}

export const measured=(r,key='both',base='input')=>{
 const [m,p,s]=r.scores[base],[v,a,b]=r.scores[key];
 return {m,p,s,v,a,b,outcome:a>p&&b>s?'Both scores rose':a<p&&b<s?'Both scores fell':a<p?'PSNR fell and SSIM rose':'PSNR rose and SSIM fell'}
};
function snippet(d,i){
 const lines=d.code[i],end=i+lines.length-1;
 return `<details class="v-code"><summary>DIP/main.py · lines ${i}–${end}</summary>
 <pre tabindex="0" aria-label="Python lines ${i} to ${end}"><code>${lines.map((line,j)=>'<span><i>'+String(i+j)+'</i>'+esc(line)+'</span>').join('')}</code></pre>
 <a target="_blank" rel="noreferrer" href="${recordRoot}${d.version}/DIP/main.py#L${i}-L${end}">Open these lines on GitHub ↗</a></details>`
}
const paper=(n,text)=>`<p class="v-cite">DIP FULL Lec..pdf · ${n}<br>${text}</p>`;
const sign=n=>n>=0?' + '+n:' − '+Math.abs(n);
export const pointText=(a,c)=>a.before[c]+' × '+a.gain[c]+sign(a.offset[c]);
export const pointFloat=(a,c)=>Math.fround(Math.fround(a.before[c]*Math.fround(a.gain[c]))+a.offset[c]);
const vec=a=>a.join(' / ');
function tab(head,rows){
 return '<div class="v-table"><table><thead><tr>'+head.map(t=>'<th scope="col">'+t+'</th>').join('')+
 '</tr></thead><tbody>'+rows.map(row=>'<tr><th scope="row">'+row[0]+'</th>'+row.slice(1).map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function selection(d,r){
 const p=d.presets[r.family];
 const rows=Object.entries(p.dev_filter_mse).sort((a,b)=>a[1]-b[1]);
 const gap=rows[1][1]-rows[0][1];
 return `<h3 id="v-why">Why ${p.filter} here?</h3>
 <p>We tried five choices on the same 100 adjusted development images in the ${r.family} group. The lowest mean squared error (MSE) won. “None” keeps the point adjustment and skips the filter.</p>
 ${tab(['After adjustment','Mean MSE'],rows.map(([k,v])=>[k==='Original'?'None':k,fmt(v,4)]))}
 <p>${p.filter} led by ${fmt(gap,4)}. That small difference decided this preset. It does not establish that one filter is generally better.</p>
 ${paper('pp. 417, 421, 425, 432–433, 435, 437, 461','Spatial filters, smoothing and sharpening, Mean, Gaussian, Median and quality measures. Candidate values come from results.json.')}
 ${snippet(d,382)}`
}
function scoring(d,r){
 return `<h3>Same input, same reference</h3>
 <p>Every score compares two aligned 320 × 180 images. A lower MSE, a higher PSNR in dB and a higher SSIM mean a closer match by those measures.</p>
 ${tab(['View','MSE','PSNR','SSIM'],['input','point','both','spatial'].map(k=>[stages[k],...r.scores[k].map((v,i)=>fmt(v,i===2?4:2))]))}
 <p>“Filter alone” is a separate check on the input. The enhanced image uses the point operation followed by ${r.trace.filter} smoothing. The reference stays out of that computation.</p>
 <p>PSNR uses 10 × log₁₀(255² / MSE). The code computes MSE over the three channels and calls structural_similarity with a range of 255 and channel_axis = 2.</p>
 ${paper('p. 461','Measuring quality · MSE, PSNR and SSIM.')}
 ${snippet(d,319)}${snippet(d,515)}`
}

export function rehearsal(scene,desk,scenes){
 const next=scenes[scene.i+1],name=s=>esc(desk.lookup(s.slot)||s.short);
 return `<h2 id="sheetTitle">${name(scene)} <em>· ${esc(scene.short)}</em></h2>
   ${scene.i>=5?'<p class="meta">Provisional speaking cue · no vote recorded</p>':''}
   <details><summary>${esc(scene.question)}</summary><p>${esc(scene.answer)}</p></details>
   <p>${scene.i<4?'Illustration only. The five calibration views are separate from the recorded experiment.':
   scene.i===4?'Synthetic probes and the original M5 fit. No motor output.':
   scene.i===5?'Use the two x coordinates and the recorded pass flags to explain the outcome.':
   'Separate file size and reconstruction accuracy from localisation.'}</p>
   <p class="meta">${scene.seconds} s ${next?' · Next · '+name(next)+' / '+esc(next.short):' · End of discussion'}</p>
   <a href="./DEFENSE.html#CSE281">All presenters ↗</a>`
}
function comparisonMap(d){
 const legend={'+':'up','-':'down','~':'split'};
 return `<section class="v-map" aria-labelledby="v-map-title">
  <h3 id="v-map-title">Where does the preset fail?</h3>
  <p>Pick a row, then move across the 40 original photographs. Every mark is one test pair. The same column always uses the same source.</p>
  <div class="v-map-key"><span><i class="up"></i>Both rose</span><span><i class="split"></i>Mixed</span><span><i class="down"></i>Both fell</span></div>
  <div class="v-matrix" role="group" aria-label="Water setting">
  ${d.levels.map((g,j)=>{
   const cells=Array.from({length:40},(_,i)=>'<i class="'+legend[d.changes[i*15+j]]+'"></i>').join('');
   return `<button type="button" data-level="${j}" aria-label="${label(g)} · ${g.plus} rose on both measures, ${g.minus} fell on both"><b>${label(g)}</b><span aria-hidden="true">${cells}</span></button>`
  }).join('')}
  </div>
  <label for="v-original">Test original <b></b> of 40</label>
  <input type="range" min="1" max="40" step="1" id="v-original" aria-label="Test original">
  <div id="v-measurement" aria-live="polite"></div>
 </section>`
}
export function watchMatrix(d,r){
 const container=$('v-measurement');
 if(!container)return;
 const range=$('v-original'),rows=Array.from(container.parentNode.querySelectorAll('[data-level]'));
 let setting=r.id%15;
 range.value=1;
 function refresh(){
   const source=Number(range.value),id=(source-1)*15+setting;
   const [p,s,p2,s2]=d.paired[id];
   const group=d.levels[setting];
   range.previousElementSibling.querySelector('b').textContent=num(source);
   range.setAttribute('aria-valuetext','Test original '+source+' of 40');
   rows.forEach((row,j)=>{
     row.setAttribute('aria-pressed',j===setting);
     row.querySelector('.chosen')?.classList.remove('chosen');
     row.querySelector('span').children[source-1].classList.add('chosen')
   });
   container.innerHTML=`<strong>${label(group)} · Case ${id}</strong>
    <p>PSNR ${fmt(p)} → ${fmt(p2)} dB<br>SSIM ${fmt(s,4)} → ${fmt(s2,4)}</p>
    <p>At this level, ${group.psnrLower} of 40 lost PSNR and ${group.ssimLower} of 40 lost SSIM.</p>
    <small>Recorded test pair · numerical results only.</small>`
 }
 rows.forEach((row,j)=>{row.onclick=e=>{
   setting=j;
   const values=row.querySelector('span').getBoundingClientRect();
   if(e.detail&&e.clientX>=values.left&&e.clientX<=values.right)
     range.value=1+Math.min(39,Math.floor(40*(e.clientX-values.left)/values.width));
   refresh()
 }});
 range.oninput=refresh;
 refresh()
}
function record(d){
 const a=d.means.all;
 const ps=d.levels.reduce((n,t)=>n+t.psnrLower,0);
 const ss=d.levels.reduce((n,t)=>n+t.ssimLower,0);
 return `<h3>What happened across 600 pairs?</h3>
 <p>${d.totals.plus} rose on both PSNR and SSIM, ${d.totals.minus} fell on both, and ${d.totals.mixed} went in opposite directions. PSNR fell on ${ps} pairs. SSIM fell on ${ss}.</p>
 ${tab(['Pair average','Input','Enhanced'],['MSE','PSNR (dB)','SSIM'].map((k,i)=>[k,fmt(a.before[i],i===2?4:2),fmt(a.after[i],i===2?4:2)]))}
 <p>Each mean averages the 600 individual scores. Fifteen variants share each of 40 originals. They are related views of the same scenes.</p>
 ${comparisonMap(d)}
 <details><summary>All water settings · 40 pairs per row</summary>
 ${tab(['Setting','PSNR fell','SSIM fell','Both fell'],d.levels.map(g=>[label(g),g.psnrLower,g.ssimLower,g.minus]))}</details>
 ${paper('p. 461','Measuring quality. Counts come from the paired experimental results.')}
 ${snippet(d,394)}`
}
function dataset(d,r){
 return `<h3>One scene, fifteen inputs</h3><p>The team archive contains 300 original underwater images. The index uses 60 of them. For each, three simulated water conditions at five levels give 15 inputs with the same reference. The archive supplies the condition label.</p>
 <p>We kept each original together with all its variants. The first 20 originals in sorted order supplied 300 development pairs. The other 40 supplied 600 test pairs. We kept the presets fixed when comparing them.</p>
 <p>The public illustration uses a procedurally drawn pipe. The ${r.family} simulation at level ${r.severity} uses the original team M1 function. Both sides are resized from 640 × 360 to 320 × 180. These five examples are excluded from all study totals.</p>
 <p>In the measured study, the reference is itself an underwater photograph. We do not know the exact colour of the scene in clear water. The original provider and permission for redistribution remain unverified. Keep the photographs with the team.</p>
 ${snippet(d,41)}${snippet(d,621)}${snippet(d,359)}`
}
function point(d,r,t){
 const clip=r.clip;
 return `<h3 id="v-point">One location · x ${t.x}, y ${t.y}</h3>
 <p>Colour differs across the three channels. A separate scale and offset for each lets us change that balance. OpenCV stores the channels in blue, green, red order.</p>
 ${tab(['Channel','Scale and offset','Stored'],channels.map((c,i)=>[c,pointText(t,i)+' = '+fmt(pointFloat(t,i),1),t.adjusted[i]]))}
 <p>The implementation clips to 0–255 before converting to an unsigned byte, dropping the fractional part. Across this input the counts below zero were ${vec(clip.below)} and above 255 were ${vec(clip.above)} in B / G / R order.</p>
 <p>We sampled every eighth row and column of the full-size development pairs. For each channel we chose the scale and offset with the lowest squared error on that sample after clipping. The point operation only uses the input and the fixed settings at test time.</p>
 ${paper('pp. 332, 334, 345, 347, 349, 372','Point Operations, Image Notation, Additive Image Offset, Saturation (Clipping), Multiplicative Image Scaling and RGB Color Space.')}
 ${snippet(d,63)}${snippet(d,359)}${snippet(d,99)}`
}
function neighbourhood(d,r,t,c){
 const values=t.patch.flat().map(a=>a[c]);
 return `<h3>Inside the ${t.filter} filter</h3>
 <p>The ${channels[c].toLowerCase()} channel starts at ${t.adjusted[c]} after adjustment. ${t.filter==='Gaussian'?'The centre gets four times the weight of each corner and twice that of each side.':'The Mean filter gives equal weight to all nine values.'} This smooths variations and can also soften real detail.</p>
 <p class="v-sum">[ ${values.map((n,i)=>n+' × '+t.mask[i]).join(' + ')} ] ÷ ${t.div} = ${fmt(t.totals[c]/t.div,4)}</p>
 <p>The saved image contains ${t.after[c]} here. OpenCV writes the result back as a byte. At an image border, the code reflects neighbouring positions using BORDER_REFLECT_101.</p>
 ${paper('pp. 421, 425, 432–433','Spatial filters · smoothing with the Mean and Gaussian filters.')}
 ${snippet(d,85)}${snippet(d,480)}${selection(d,r)}`
}
export function evidence(d,r,t,c,scene){
 const parts=[['data','score'],['data','point'],['point','window'],['window','score'],['score','choice','record'],['record','score','choice'],['score','record','data']][scene.i];
 const content={data:()=>dataset(d,r),point:()=>point(d,r,t),window:()=>neighbourhood(d,r,t,c),choice:()=>selection(d,r),score:()=>scoring(d,r),record:()=>record(d)};
 return `<h2 id="sheetTitle">${scene.name}</h2>
 <p class="v-cite">Synthetic target · ${label(r)} · Outside the measured cohort</p>
 <p class="reading">${scene.question}</p><p>${scene.answer}</p>
 ${parts.map(k=>content[k]()).join('')}
 <h3>Where to check this</h3>
 <p>The images and numbers are saved outputs. At any selected pixel we read the actual input, adjusted and enhanced bytes. The filter calculation uses the recorded kernel. Magnification changes only the display.</p>
 ${snippet(d,652)}
 <p>Code excerpts are included above. With an internet connection, open <a target="_blank" rel="noreferrer" href="${recordRoot}${d.version}/DIP/results.json">results.json ↗</a> or <a target="_blank" rel="noreferrer" href="${recordRoot}${d.version}/DIP/stages.csv">stages.csv ↗</a>.</p>
 <div class="tools"><button data-v="rehearse-${scene.i}">Chapter evidence</button></div>
 <details><summary>Verification · SHA-256</summary><p class="v-hash">DIP/main.py<br>${d.program}<br><br>results.json<br>${d.results}<br><br>stages.csv<br>${d.stageFile}</p>${['input','point','both','spatial','ref'].map(k=>'<p class="v-hash">'+stages[k]+' · BGR bytes<br>'+r.sha[k]+'</p>').join('')}</details>`
}
