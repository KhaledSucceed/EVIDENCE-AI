/* Public edition · numerical case records and labelled synthetic illustrations. */
import {instrumentHere,registerSurface} from './ruler61.mjs';
import {read} from './replay-bank.mjs';
const pairedDigests={
  "results": "186d7e5c2975ac3a567f9c668df7443bd72f8ff8babe298247fbc004840ae3b2",
  "fixtures": "69dd8e96a342fefe373c2dfd7620da802056217899f38f54567f03a3463624a9",
  "team": "62e926d893da43210f49d90e2376d18b3304e648e5d08d7f0470ca9197ea1e3b",
  "target-storage": "0d58ff5f51ea9a7fb62ef94710f227da61bf2f75f7aa41df3b6c0fde1d4e302c"
};
export async function readPaired(){
  const json=async (file,sha)=>JSON.parse(new TextDecoder().decode(await read(file,sha)));
  const load=async name=>{
    const tag=document.getElementById('dip-'+name+'59');
    if(tag)return JSON.parse(tag.textContent);
    return json('app/DIP/paired/'+name+'.json',pairedDigests[name])
  };
  // Fetch independent records together. Verify each file before using any value.
  const [data,gallery,extra,storage,pass,j]=await Promise.all([
    load('results'),load('fixtures'),load('team').catch(()=>null),
    json('app/DIP/target-storage.json',pairedDigests['target-storage']).catch(()=>null),
    document.getElementById('dip-fixtures59')?null:
      json('app/Studio/dive/inside/scene/art/strip-endpoints.json','a5bd92d482842264d523f571ff956acc0ad10bf63449dc152496832056f4fa94').catch(()=>null),
    json('app/Studio/dive/inside/scene/art/jpeg-readings.json','53a6e0dbef3227322f55d25df60052432408a14ab09e9757b7e8b85546f64426').catch(()=>null)
  ]);
  if(data.records?.length!==900||data.visibility.n!==600||data.historical_disagreements==null||
    Object.keys(data.historical_disagreements).length||data.motor_output!==false||gallery.motor_output!==false||
    !gallery.photos?.[410]||!gallery.fixtures?.two||gallery.source!=='186d7e5c2975ac3a567f9c668df7443bd72f8ff8babe298247fbc004840ae3b2')
    throw Error('Unmatched localisation evidence');
  const team=extra?.motor_output===false&&extra.archive===data.archive&&extra.rows?.length===900&&
    extra.revision==='14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c'&&extra.rows[410].id===410&&extra.rows[353].id===353 ? extra : null;
  if(storage)gallery.synthetic=storage;
  if(pass?.motor_output===false&&pass.diagnostic===team?.sources?.['m5_edges_lines.py']){
    for(const [name,extra] of Object.entries(pass.scenes))gallery.fixtures[name]={...gallery.fixtures[name],...extra}
  }
  if(j)try{
    const valid=(k,i,row)=>{
      const trial=gallery.photos[k].archive.trials[i+1];
      return row.bytes===trial.bytes&&Math.abs(row.squared/j.values-trial.mse)<.00001
       &&row.bars.length===9&&row.bars.every(Number.isSafeInteger)&&row.bars.reduce((a,b)=>a+b,0)===j.values
    };
    if(j.motor_output===false&&j.source===gallery.source&&j.values===640*360*3&&
       [410,353].every(k=>j.trials[k].length===3&&j.trials[k].every((v,i)=>valid(k,i,v))))gallery.residuals=j
  }catch{/* The original file-size comparison is independent of the six histograms. */}
  return {data,gallery,team}
}
const fmt=(x,n=1)=>x==null?'Held':Number(x).toFixed(n);
const btn=(key,x,on=null,attrs='')=>`<button type="button" data-v="pr:${key}" ${on==null?'':`aria-pressed="${on}"`} ${attrs}>${x}</button>`;
const opts=(list,cur,prefix)=>list.map(([k,txt])=>btn(prefix+':'+k,txt,cur===k)).join('');
const desc=k=>({raw:'Input',point:'Point only',spatial:'Smooth only',corrected:'Point + smooth',
   unsharp:'Unsharp only',median:'Median only',filtered:'Median + unsharp',retry:'Retry on holds'})[k];
// Case labels describe the default pair only. A different selected stage
// can reverse the result, so the active option follows the actual comparison.
const cases={410:'Point + smooth · lost hit',353:'Point + smooth · new hit',398:'Point + smooth · new hold',345:'Point + smooth · pass twice',
 300:'Point + smooth · miss twice',95:'Filter gain',3:'Filter loss',0:'Filter pass twice',1:'Filter miss twice',
 75:'Wrong retry',44:'Still held'};
const reason=k=>({one_region:'One crossing',split_region:'Split region',clipped_region:'Clipped region',
 missing_region:'Missing region',multiple_regions:'Multiple crossings',disconnected:'Disconnected regions'})[k]||'No crossing';
const error=(r,v)=>v.x==null?'Held':fmt(Math.abs(v.x-r.truth))+' px';
const pairid=(x,y)=>x.both?(y.both?'Pass twice':'Lost hit'):(y.both?'New hit':'Miss twice');
const svg=(markup,desc)=>`<svg class="p59-vectors" viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${desc}">${markup}</svg>`;
const image=(k,alt)=>`<img data-src-key="${k}" draggable="false" alt="${alt}">`;
const topLine=(a,b)=>`<div class="p59-label"><span>${a}</span><span>${b}</span></div>`;
const selectCase=(m,s,label)=>`<select aria-label="Recorded image case" data-exhibit="case">${Object.keys(m.gallery.photos).sort((a,b)=>[410,353,398,345,300,95,3,0,1,75,44].indexOf(+a)-[410,353,398,345,300,95,3,0,1,75,44].indexOf(+b))
  .map(k=>`<option value="${k}" ${+k===s.case?'selected':''}>${k} · ${+k===s.case?label:cases[k]}</option>`).join('')}</select>`;
const aside=(start,h,body,content)=>`<div class="p59-left"><p class="p59-chapter">${start}</p><h1 id="p59-title" aria-live="polite">${h.replace('<br>',' <br>')}</h1><p class="p59-question">${body}</p>${content}</div>`;
const tabs=(text,buttons)=>`<div role="group" class="p59-tabs" aria-label="${text}">${buttons}</div>`;
function connectProbe(root,s,record,quiet){
 const slider=root.querySelector('#testColumn60'),target=slider.parentElement;
 const out=root.querySelector('#probeResult60'),pin=target.querySelector('.probe60');
 const x=record.fitted,initial=out.textContent;
 if(s.planes){
   const list=[['image','Input'],['edges','M5 edges'],['mask','Separate mask']];
   target.classList.add('deck60');
   target.innerHTML=`<div class="deckSteps60">${list.map(([key,name],i)=>btn('layer:'+key,'<img alt=""><b>'+name+'</b>',null,'style="--d:'+(i-1)+'"')).join('')}</div>`;
   for(const [j,p]of [...target.querySelectorAll('img')].entries())p.src=record[list[j][0]];
   if(!quiet)for(const el of target.querySelectorAll('button'))el.animate([{transform:'translate(0,0) rotateY(0deg)',opacity:.2},{}],{duration:720,easing:'cubic-bezier(.21,.75,.15,1)'});
   return
 }
 const mark=v=>{
   const col=Math.round(v);
   s.probe=col;
   const test=bands=>bands.some(([a,b])=>col>=a&&col<=b);
   const inside=test(record.input_runs),masked=test(record.answer.rows[0].spans);
   const delta=x==null?'No line returned.':fmt(Math.abs(x-col))+' px from the M5 fit.';
   const facts=`Column ${col} · ${inside?'on a strip':'outside the strips'} · mask ${masked?255:0}.`;
   out.textContent=facts+' '+(s.predict?'Reveal the fit to compare.':delta);
   slider.value=col;slider.setAttribute('aria-valuetext',facts);
   pin.style.left=((col+.5)/640*100)+'%';pin.hidden=false;
   pin.querySelector('b').textContent=String(col);
   pin.classList.toggle('west60',col<70);pin.classList.toggle('east60',col>570)
 };
 const fromEvent=e=>{
    const box=target.getBoundingClientRect();
    mark(Math.max(0,Math.min(639,Math.floor(640*(e.clientX-box.x)/box.width))))
 };
 slider.oninput=()=>mark(slider.valueAsNumber);
 slider.onpointerdown=e=>{if(e.isPrimary){e.preventDefault();slider.focus({preventScroll:true});slider.setPointerCapture(e.pointerId);fromEvent(e)}};
 slider.onpointermove=e=>{if(slider.hasPointerCapture(e.pointerId))fromEvent(e)};
 slider.onkeydown=e=>{
   if(e.key==='Escape'){pin.hidden=true;out.textContent=initial;s.probe=null;slider.value=320;slider.removeAttribute('aria-valuetext');slider.blur()}
 };
 if(s.probe!=null)mark(s.probe);
 if(!quiet){
  const path=target.querySelector('.p59-fit');
  const ends=target.querySelectorAll('.ends60');
  ends.forEach((p,i)=>p.animate([{opacity:0},{opacity:1}],{delay:85*i,duration:350,fill:'backwards'}));
  path?.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)'}],{duration:540,delay:ends.length?460:0,fill:'backwards',easing:'cubic-bezier(.21,.7,.16,1)'});
  target.querySelectorAll('.edge60').forEach((p,i)=>p.animate([{opacity:0},{opacity:1}],{delay:i*85,duration:460,fill:'backwards'}))
 }
}
function region(s,m){
 const item=m.gallery.fixtures[s.fixture],r=item.answer,grid=s.layer==='mask',x=item.fitted;
 const coords=grid?r.rows[0].spans:item.input_runs,edges=s.layer==='edges',peek=s.predict;
 const half=s.fixture==='left'||s.fixture==='right';
 const points=edges&&!peek&&item.accepted?item.accepted.map(([a,y,b,z])=>`<g class="ends60">
  <path d="M${a+.5} ${y}L${b+.5} ${z}" stroke="#91ffe2" stroke-width="2.4"/>
  <circle cx="${a+.5}" cy="${y}" r="7" fill="#8affd9"/><circle cx="${b+.5}" cy="${z}" r="7" fill="#8affd9"/></g>`).join(''):'';
 const overlayBoxes=coords.map(([a,b])=>`<rect x="${a}" y="0" height="360" width="${b-a+1}" fill="none" stroke="#7bf7c8" stroke-width="1.5"/>`).join('');
 const lane=peek||x==null?'':`<path class="p59-fit" d="M${x} 0V360"/><circle cx="${x}" cy="180" r="5" class="p59-dot"/>
    <g transform="translate(${x},94)"><rect x="-52" y="-15" width="104" height="29" fill="#071714" rx="4"/><text y="5" text-anchor="middle" fill="#ffdfa0" font-size="17" font-family="DM,Arial">x ${fmt(x)}</text></g>`;
 const word=s.planes?'One input.<br><em>Two checks.</em>':peek?'Where would<br> <em>you look?</em>':half?(s.fixture==='left'?'Left strip.':'Right strip.')+'<br><em>One fit.</em>':s.fixture==='two'?'Two strips.<br><em>One wrong fit.</em>':s.fixture==='blank'?'No strip.<br><em>No position.</em>':'One strip.<br><em>One reading.</em>';
 const question=s.planes?'Edges support the team fit. The course mask starts independently from the grey image. Select a layer to examine it.':peek?'Choose a column on the image. Is your mark inside a strip? Reveal where the single line fit lands.':half?'Keep one of the two strips. Compare the two edges with the line fitted from all four endpoints.':edges&&item.accepted?.length?'The team fit takes '+(item.accepted.length*2)+' endpoints from '+item.accepted.length+' accepted segments. '+(s.fixture==='two'?'Keep one side. Does the line move?':'Does the line cross a strip?'):s.fixture==='two'?'The fit pools points on both sides. Their shared centre lies in the gap. Is there a strip under the line?':
   s.fixture==='blank'?'With no contrasting object, both paths return no location.':'If a line runs down the centre, is there a pipe beneath it? Add a second strip. Watch where the fitted line lands.';
 const text=s.planes?(item.threshold==null?'No valid split on this constant image.':'Bright detail threshold '+fmt(item.threshold,4)+' · '+r.foreground.toLocaleString('en-US')+' pixels in the mask.'):peek?'Select a position before revealing the fit.':s.fixture==='two'?'Two complete crossings. The course measurement withholds a position.':
   x==null?'No fit and no complete crossing.':'The course measurement returns x = '+fmt(r.x)+' px.';
 return {
   side:aside('M5  /  Edges and lines',word,question,
     tabs('Synthetic geometry',opts([['center','One strip'],['two','Two strips'],...(m.gallery.fixtures.left&&m.gallery.fixtures.right?[['left','Left'],['right','Right']]:[]),['blank','Empty']],s.fixture,'fixture'))+
     `<p class="p59-result" id="probeResult60" role="status">${text}</p>`),
   images:{example:item[s.layer]},
   visual:`<div class="p59-mat p60-inspect">${image('example','Controlled '+s.fixture+' fixture at 640 by 360')+
      svg((edges?item.edge_columns.map(c=>`<path class="edge60" d="M${c+.5} 0V360"/>`).join(''):overlayBoxes)+points+lane,peek?'Select an image column.':edges?'Mint lines highlight the measured edge columns.':'Amber is the recorded M5 fit. Outlines mark the visible spans.')+
      topLine('Synthetic · 640 × 360',grid?'Course mask':edges?'Canny edges':'Input')}
      <span class="probe60" hidden><b></b></span>
      <input id="testColumn60" type="range" aria-label="Inspect a column of the synthetic input" min="0" max="639" step="1" value="${s.probe??320}"></div>
      <p class="p59-legend" role="status">${edges?'Edges · '+(item.edge_columns.join(', ')||'none'):(grid?'Mask':'Strip')+' spans · '+(coords.length?coords.map(a=>a.join('–')).join(' and ')+' px':'none')} <span>${peek?'Fit hidden':x==null?'No fit':'M5 fit · '+fmt(x)}</span></p>
      ${tabs('Compare image layers',opts([['image','Input'],['edges','Edges'],['mask','Mask']],s.layer,'layer')+btn('predict',peek?'Reveal fit':'Predict',peek)+btn('planes',s.planes?'Exit layers':'Layers ↗',!!s.planes))}`,
   footer:'Default M5 gave 886 empty edge maps and 14 with no accepted line. M6 measures the position separately.'
 }
}
// Real horizontal positions on rows 180 and 359. The axis is schematic.
// No mask interpolation, projected contours or simulated predictions.
const describe=(x,k)=>x[k]==null?'Held':fmt(x[k])+' px';
const outcome=x=>x.x==null?'Held':x.both?'Pass':'Miss';
function ruler(r,a,b,after='After',key='bottom',full=false,first='Input'){
 const bottom=key==='bottom',p=bottom?'x':'mid';
 const bands=bottom?[[r.truth-25,r.truth+25]]:r.middle_runs;
 const points=[...bands.flat(),a[p],b[p]].filter(q=>q!=null);
 const least=Math.min(...points),most=Math.max(...points);
 const lo=full||!points.length?0:Math.max(0,Math.floor((least-22)/10)*10);
 const hi=full||!points.length?639:Math.min(639,Math.ceil((most+22)/10)*10);
 const pos=x=>51+(x-lo)*538/(hi-lo);
 const scale=Array.from({length:6},(_,j)=>{
   const v=Math.round(lo+(hi-lo)*j/5),x=pos(v);
   return `<path d="M${x} 76V299" stroke="#75b6ae" stroke-opacity=".2" stroke-dasharray="3 6"/>
    <text x="${x}" y="322" text-anchor="middle" fill="#b0cbc5">${v}</text>`
 }).join('');
 const track=(v,level,name)=>{
  const hit=v[key],c=hit?'#90f6ce':'#ffbd7d',value=v[p];
  return `<g transform="translate(0 ${level})">
    <text x="39" y="-34" fill="#f3f5eb" font-weight="600">${name}</text>
    <text x="600" y="-34" fill="${c}" text-anchor="end">${value==null?'Held':fmt(value)+' px   ·   '+(hit?'Hit':'Miss')}</text>
    <path d="M51 0H589" stroke="#8aa8a5" stroke-width="2"/>
    ${bands.map(([x,y])=>`<path d="M${pos(x)} 0H${pos(y)}" stroke="#47b691" stroke-linecap="butt" stroke-width="13"/>`).join('')}
    ${bottom?`<path d="M${pos(r.truth)} -18v36" stroke="#bcf6de" stroke-width="2"/>`:''}
    ${value==null?'':`<circle cx="${pos(value)}" r="18" fill="${c}" fill-opacity=".16"/>
       <circle cx="${pos(value)}" r="9" fill="${c}" stroke="#07191a" stroke-width="3"/>`}</g>`
 };
 return `<svg viewBox="0 0 640 360" class="axis59" role="img" aria-label="${bottom?'Bottom':'Middle'} row. ${first} ${describe(a,p)}, ${after} ${describe(b,p)}">
  <rect width="640" height="360" fill="#0a2226" rx="12"/>
  <text x="39" y="43" fill="#83e5ce">${bottom?'Bottom row · 359':'Middle row · 180'}</text><text x="600" y="43" text-anchor="end" fill="#bdd2c8">Case ${r.id}</text>
  ${scale}${track(a,144,first)}${track(b,262,after)}
 </svg>`
}
function delta(r,a,b){
 const change=(u,v,n)=>fmt(u,n)+' → '+fmt(v,n);
 return `<div class="values59" aria-live="polite">
   <div>Both checks <strong>${outcome(a)} → ${outcome(b)}</strong></div>
   <div>Bottom error <strong>${error(r,a)} → ${error(r,b)}</strong></div>
   ${b.quality&&a.quality?`<div>PSNR, dB <strong>${change(a.quality[1],b.quality[1],2)}</strong></div><div>SSIM <strong>${change(a.quality[2],b.quality[2],3)}</strong></div>`:''}
 </div>`
}
function stagePair(s,m){
 const r=m.data.records[s.case],k=s.method,retry=k==='retry';
 const a=retry?r.filtered:r.raw,b=r[k],first=retry?desc('filtered'):'Input';
 const retained=retry&&a.x!=null;
 const label=retained?'Earlier reading kept':b.x==null?(a.x==null?'Still held':'New hold'):
    a.x==null?(b.both?'New hit':'Returned miss'):pairid(a,b);
 return {r,k,a,b,first,label,retained}
}
function comparison(s,m){
 const {r,k,a,b,first,label,retained}=stagePair(s,m),mid=s.row==='middle';
 const title=pairid(a,b)==='Lost hit'?'A hit<br><em>slips away.</em>':b.x==null?'Why<br><em>withhold?</em>':!a.both&&b.both?'A new<br><em>hit.</em>':'Check<br><em>both rows.</em>';
 const scope=mid?(r.middle_runs.length?'Labelled spans · '+r.middle_runs.map(q=>q.join('–')).join(', '):'No labelled span on this row'):'Target '+fmt(r.truth)+' px · error < 25 px';
 const before=a.quality&&b.quality&&r.quality_change==='higher'?'Both image scores rise. ':'';
 const intro=retained?'The first pass already returned a position. The retry keeps it unchanged, even if it missed.':
   k==='retry'?'Median + unsharp withheld this position. Of 523 holds, 285 became hits, 173 became misses and 65 stayed held.':
   b.x==null?reason(b.reason)+'. No position was issued. A hold fails both checks.':before+'Compare the same locator on the input and the selected processing step.';
 return {
  side:aside('M6  /  Localisation',title,intro,selectCase(m,s,label)+delta(r,a,b)),
  images:{},
  visual:`<div class="p59-mat">${ruler(r,a,b,desc(k),s.row,s.scale==='full',first)}</div>
   <div class="p59-legend"><span class="detail61">${scope}</span>${instrumentHere()?btn('surface',s.surface==='raw'?'Regions':s.surface==='mask'?'Axis':'Photos',null,'title="Cycle between photos, region masks and the coordinate chart"'):'<span>'+r.water+' · '+r.level+'</span>'}</div>
   <label class="p59-method"><select data-exhibit="method" aria-label="Processing stage">${['corrected','point','spatial','median','unsharp','filtered','retry'].filter(x=>r[x]).map(v=>`<option value="${v}" ${k===v?'selected':''}>${desc(v)}</option>`).join('')}</select>${opts([['bottom','Bottom'],['middle','Middle']],s.row,'row')}${btn('scale',s.scale==='full'?'Detail':'Full axis')}</label>`,
  footer:instrumentHere()&&s.surface!=='axis'?'Two crops at the same scale. Green marks the target interval. Amber points to the measured centre.':'Recorded · 640 × 360. Green marks the reference. Points show readings.'}
}
// All 640 × 360 × 3 channel values enter the histogram. Sorting by error
// deliberately discards position. There is no representation of the source photo.
const lossLabels=['≤−4','−3','−2','−1','0','+1','+2','+3','≥+4'];
const lossMessage=(n,count,total)=>{
  const label=n===4?'unchanged':'at '+lossLabels[n];
  return `${count.toLocaleString('en-US')} ${label} · ${(100*count/total).toFixed(2)}%`
};
function differences(id,selection,book){
 const v=book?.trials?.[id]?.[selection-1];
 if(!v)return '';
 const count=book.values;
 const bars=v.bars.map((n,k)=>{
   const msg=lossMessage(k,n,count);
   return `<button type="button" data-delta61="${k}" style="--fraction:${200*n/count}%" aria-pressed="${k===4}" aria-label="${msg}"><i></i><span>${lossLabels[k]}</span></button>`
 }).join('');
 return `<div class="changes61"><div class="p59-legend"><span>Decoded − corrected</span><output>${lossMessage(4,v.bars[4],count)}</output></div>
   <div role="group" aria-label="Change in each of 691,200 channel values. Pick a column. The same height means the same count across qualities.">${bars}</div></div>`
}
function useDistribution(root){
 const plot=root.querySelector('.changes61');
 if(!plot)return;
 const buttons=[...plot.querySelectorAll('button')];
 const choose=button=>{
   for(const b of buttons)b.setAttribute('aria-pressed',String(b===button));
   plot.querySelector('output').textContent=button.getAttribute('aria-label')
 };
 for(const b of buttons){
   b.onclick=()=>choose(b);
   b.onfocus=()=>choose(b);
   b.onpointerenter=e=>{if(e.pointerType==='mouse')choose(b)};
   b.onkeydown=e=>{
     const step={ArrowRight:1,ArrowLeft:-1}[e.key];
     if(step){e.preventDefault();e.stopPropagation();buttons[(+b.dataset.delta61+9+step)%9].focus({preventScroll:true})}
   }
 }
}
function compression(s,m){
 const id=s.archiveId,arc=m.gallery.photos[id].archive.trials,j=arc[s.quality],max=arc[3].bytes;
 const rows=arc.slice(1).map((q,i)=>`<button class="bar59" data-v="pr:q:${i+1}" aria-pressed="${s.quality===i+1}">
   <span>${q.method}</span><span class="amount59"><i style="width:${100*q.bytes/max}%"></i></span><b>${q.bytes.toLocaleString('en-US')} B</b></button>`).join('');
 return {side:aside('M7  /  Frequency and compression','What survives<br><em>the file?</em>',
   'We measured the position first. Now save the corrected frame as JPEG. After decoding, how many colour values stay the same?',
   tabs('JPEG quality',opts([[1,'Q30'],[2,'Q60'],[3,'Q90']],s.quality,'q'))+
   `<div class="values59"><div>PSNR <strong>${fmt(j.psnr,2)} dB</strong></div><div>SSIM <strong>${fmt(j.ssim,4)}</strong></div></div>`),
   images:{},
   visual:`<div class="archive59"><div class="p59-legend">Case ${id} · JPEG bytes <span>640 × 360 × 3</span></div>${rows}
    <div class="p59-legend" aria-live="polite">${j.method} · ${fmt(j.ratio)} to 1<span>691,200 B before encoding</span></div>${differences(id,s.quality,m.gallery.residuals)}</div>`+
    tabs('Stored trials',btn('another',id===410?'Case 353':'Case 410')+btn('results','Frequency & JPEG')+(instrumentHere()?btn('pixels',s.pixels?'File sizes':'Compare pixels',s.pixels)+(s.pixels?btn('magnify61',s.magnify61?'Full':'6×',s.magnify61):''):'')),
   footer:'A smaller file cannot improve an earlier location. In 14 cases both similarity scores rose while a previously correct position was lost.'}
}


export function mountEvidence(root,ctx,index,reveal){
  const s=ctx.exhibit,m=ctx.measured,old=root.contains(document.activeElement)?document.activeElement:null;
  const focus=old&&[old.dataset.v,old.dataset.exhibit],top=root.scrollTop;
  const o=index===4?region(s,m):index===5?comparison(s,m):compression(s,m);
  root.innerHTML=o.side+`<figure class="p59-right">${o.visual}</figure>
    <div class="p59-foot"><span>${o.footer}</span><div>${index===5&&s.case===410&&!document.getElementById('dip-results59')?btn('trace410','Replay 410 ↗',null,'title="Find the first miss (V)"'):''}${btn('results',index===5?'Compare cases':index===6?'Final comparison':'Results & code')+btn('previous',index===4?'Visibility replay':index===5?'Quality trade-off':'Return to target')}</div></div>`;
  for(const img of root.querySelectorAll('img[data-src-key]'))img.src=o.images[img.dataset.srcKey];
  const here=instrumentHere(),scene=document.getElementById('scene');
  if(here){
    scene.dataset.archive61=index===5?s.case:index===6?s.archiveId:410;
    if(index===4){
       const btn=document.createElement('button');
       btn.type='button';btn.dataset.lab61='edges';btn.dataset.archive61='410';btn.textContent='Real frame ↗';
       btn.title='Check the team edge map on case 410';
       root.querySelector('.p59-foot>div').prepend(btn);
    }
    if(index===5&&s.surface!=='axis'){
      const {r,k,a,b,first}=stagePair(s,m);
      registerSurface(root,{r,stage:k,a,b,first,next:desc(k),row:s.row,full:s.scale==='full',mask:s.surface==='mask'})
    }
    if(index===6&&s.pixels){
      const r=m.data.records[s.archiveId],trial=m.gallery.photos[s.archiveId].archive.trials[s.quality];
      registerSurface(root,{r,trial,stage:'Q'+s.quality*30,zoom:s.magnify61})
    }
  }
  if(index===6)useDistribution(root);
  if(index===4)connectProbe(root,s,m.gallery.fixtures[s.fixture],ctx.reduced);
  if(root.querySelector('[data-exhibit="wipe"]')){
    const caps=root.querySelectorAll('.p59-label span');
    caps[0].hidden=s.cut<16;caps[1].hidden=s.cut>84;
    root.querySelector('.p59-divider').hidden=s.cut===0||s.cut===100;
  }
  if(!ctx.reduced&&reveal)for(const el of root.querySelectorAll('.p59-left,.p59-mat'))el.animate([{opacity:.15,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
  if(focus)root.querySelector(focus[0]?'[data-v="'+focus[0]+'"]':'[data-exhibit="'+focus[1]+'"]')?.focus({preventScroll:true});
  root.scrollTop=reveal?0:top
}

export function exhibition(){
 return {surface:'raw',pixels:false,magnify61:true,layer:'image',fixture:'center',probe:null,predict:false,case:410,method:'corrected',mode:'image',cut:50,zoom:false,markers:true,
   row:'bottom',archiveId:410,enlarge:true,quality:2,numeric:410,view:'visibility',teamId:410,teamMasks:true,teamView:false}
}
// CP59 drawer. All 900 numeric records are independent of the illustrative gallery.
function aligned(s,m){
 const {r,a,b,first}=stagePair(s,m);
 return `<h3>Case ${r.id} · ${desc(s.method)}</h3>${delta(r,a,b)}
  ${ruler(r,a,b,desc(s.method),s.row,s.scale==='full',first)}
  <p>Locations are stored values from the 640 × 360 experiment. The reference is used only for scoring.</p>`
}
function spectra(s,m){
 const item=m.gallery.synthetic;
 if(!item)return '<p>The calibration chart could not be loaded.</p>';
 const j=item.trials[s.quality];
 return `<h3>Independent illustration · Synthetic target</h3>
 <p>Here only, the reference is a generated cloudy target after correction at 320 × 180. This is separate from the case above. Quality ${j.method.split(' ')[1]} produces ${j.bytes} bytes, ${fmt(j.psnr,2)} dB and SSIM ${fmt(j.ssim,4)}.</p>
 <div class="p59-two"><figure><figcaption>Before encoding</figcaption><div><img alt="Synthetic pipe" src="${item.original}"></div></figure>
 <figure><figcaption>Decoded · ${j.method}</figcaption><div><img alt="Decoded synthetic pipe" src="${j.img}"></div></figure></div>
 <h3>Low and high frequencies</h3>
 <p>The grayscale target is filtered at a common cutoff. The inverse outputs are clipped to the display range. JPEG does not receive these filtered views.</p>
 <div class="p59-two p59-spectrum">${Object.entries(item.frequency).map(([label,src])=>`<figure><figcaption>${label}</figcaption><div><img alt="Target · ${label}" src="${src}"></div></figure>`).join('')}</div>
 <p class="meta">Ideal filters · Radius 27 = 0.15 × 180. DIP/main.py 111–136. DIP FULL Lec..pdf pp. 115–129 and 136–150.</p>`
}
function statTable(s,g){
 const last=s.view==='filters'?'filtered':'corrected',v=g.changes['raw-'+last];
 return `<div class="p59-gridtable"><table><thead><tr><th>Stage</th><th>Issued</th><th>Middle</th><th>Bottom</th><th>Both</th></tr></thead><tbody>${Object.entries(g.totals).map(([k,t])=>`<tr><td>${desc(k)}</td><td>${t.issued}</td><td>${t.middle}</td><td>${t.bottom}</td><td>${t.both}</td></tr>`).join('')}</tbody></table></div>
   <p>Use all ${g.n} frames as the denominator. Issued means a coordinate exists. A hold fails both checks.</p>
   <h3>Same image, before and after</h3>
   <div class="p59-gridtable"><table><thead><tr><th>Check</th><th>Gained</th><th>Lost</th><th>Kept hit</th><th>Kept miss</th></tr></thead><tbody>${['middle','bottom','both'].map(key=>`<tr><td>${key}</td>${['gain','loss','pass_twice','fail_twice'].map(m=>'<td>'+v[key][m]+'</td>').join('')}</tr>`).join('')}</tbody></table></div>
   <details><summary>Break down by water family or severity</summary>
   <div class="p59-gridtable"><table><thead><tr><th>Group</th><th>N</th><th>Raw</th><th>After</th><th>Gain</th><th>Loss</th></tr></thead><tbody>
    ${['water','level'].flatMap(group=>Object.entries(g.by[group]).map(([k,t])=>`<tr><td>${k}</td><td>${t.n}</td><td>${t.counts.raw.both}</td><td>${t.counts[last].both}</td><td>${t.changes.gain}</td><td>${t.changes.loss}</td></tr>`)).join('')}
   </tbody></table></div><p>Each grouping counts the same views. All rows use the joint pass criterion. Do not add the two groupings together.</p></details>`
}

function branches(ctx){
 const s=ctx.exhibit,{team,gallery,data}=ctx.measured,id=s.teamId,row=data.records[id],
   rec=team.rows[id],
   a=team.totals.raw,b=team.totals.restored,c=team.both_change;
 const stat=(name,x)=>`<tr><td>${name}</td><td>${x.issued}</td><td>${x.middle}</td><td>${x.bottom}</td><td>${x.both}</td></tr>`;
 const course=id===410?'The fixed course locator lost its hit. Both offline models pass.':'The fixed course locator gained a hit. Both offline models miss.';
 return `<div class="p59-sheet"><h2 id="sheetTitle">One frame.<br><em>Two paths.</em></h2>
  ${tabs('Offline pipeline',btn('teamcase:410','410',id===410)+btn('teamcase:353','353',id===353)+btn('lab','Course locator'))}
  <h3>Sama’s team · segmentation · ${id} · ${row.water} ${row.level}</h3>
  ${ruler(row,rec.raw,rec.restored,'Restored model','bottom')}
  ${delta(row,rec.raw,rec.restored)}
  <p>Middle · ${describe(rec.raw,'mid')} → ${describe(rec.restored,'mid')}. The models were fitted separately.</p>
  <p>${course} The bottom reference is ${fmt(row.truth)} px. The green marks belong to the reference and the dots to the model.</p>
  <h3>What changed across 900 simulated frames?</h3>
  <div class="p59-gridtable"><table><thead><tr><th>Software path</th><th>Returned</th><th>Middle</th><th>Bottom</th><th>Both</th></tr></thead><tbody>
    ${stat('Raw segmentation',a)}${stat('Restored segmentation',b)}
    <tr><td>Default M5 on input</td><td>0</td><td>0</td><td>0</td><td>0</td></tr></tbody></table></div>
  <p>${c.gain} positions gained, ${c.loss} lost, ${c.kept} stayed correct and ${c.miss} missed both times. The two Random Forest models were trained separately using the same 60 training sources. The input and model change together. The course comparison holds the locator fixed.</p>
  <h3>Why is the edge row empty?</h3>
  <p>The rover’s default M5 code ran on the stored inputs only. On ${team.edge.no_pixels} images the edge map was empty. On the other ${team.edge.no_segment}, the line stage found no segment. In contrast, the synthetic strips have strong boundaries and can give a line in the gap.</p>
  <p>The edge image displayed in the course experiment uses its own settings. It cannot stand in for a team prediction. This software check never started a rover, camera or motor.</p>
  <p class="meta">Engineering comparison · team revision 14ec2a3 · main.py 40–46, 83–91 · m5_edges_lines.py 8–48 · m6_segmentation.py 104–150 · rover.py 71–72. DIP/paired/team.json and DIP/tests/reproduce_team.py. Lab 7 slide 16 covers the edge diagnostic.</p>
  ${btn('lab','Return to the course comparison')}</div>`
}

export function pairedSheet(ctx){
 if(ctx.exhibit.teamView&&ctx.measured.team)return branches(ctx);
 const s=ctx.exhibit,{data:m,gallery}=ctx.measured,g=m[s.view],r=m.records[s.numeric],vis=s.view==='visibility';
 const explain=vis?'The known water family selects a channel map and a 3 × 3 smoother. We reused the earlier presets at the original 640 × 360 size. The 20 development originals are excluded. Smoothing alone passed both checks on 189 frames. Adding the channel map gained 6 and lost 12.':
 'Median filtering alone passed both checks on 239 frames. Sharpening alone passed on 148. Adding the unsharp step after the median gained 6 and lost 23. The comparison is retrospective. No filter was selected from these scores.';
 const description=s.view==='visibility'?'Point mapping and smoothing':'Median and unsharp masking';
 const inArchive=gallery.photos[s.numeric];
 const selectable=btn('pick:410','Worse position')+btn('pick:353','New hit')+btn('pick:398','New hold')+
      btn('pick:95','Median + sharpen')+btn('pick:3','Case 3 · filter loss')+btn('pick:75','Incorrect retry')+btn('pick:44','Still held');
 const summary=`<h3>Could a better match lead us astray?</h3>
    <p>At native size, PSNR and SSIM both rose on ${m.quality.higher.n}/600 frames. Of these, ${m.quality.higher.gain} gained a correct location, ${m.quality.higher.loss} lost one, ${m.quality.higher.pass_twice} passed twice and ${m.quality.higher.fail_twice} failed twice. Of the 14 losses, 9 positions were withheld and 5 were returned but failed a check.</p>
    <p>At 320 × 180 the earlier visibility study recorded 472 double improvements, 45 double declines and 83 mixed results. Keep these resized scores separate. Neither study measured what a human observer could recognise.</p>`;
 const scores=`<h3>Inspect every record</h3><p>IDs 0–899 refer to the full index. IDs 0–299 have no scored preset result because they helped choose those settings. The numbers are recorded for every eligible row. Photographs and masks are omitted.</p>
     <div class="p59-choose">${btn('prevcase','←',null,'aria-label="Previous measurement"')}<select data-exhibit="numeric" aria-label="Measurement ID">${m.records.map(o=>`<option value="${o.id}" ${o.id===s.numeric?'selected':''}>${o.id} · ${o.water} ${o.level}</option>`).join('')}</select>${btn('nextcase','→',null,'aria-label="Next measurement"')}</div>
     <div role="status"><p>Source ${r.group} · Middle mask ${r.middle_runs.length?r.middle_runs.map(q=>q.join('–')).join(', '):'empty'} · Bottom reference ${fmt(r.truth)} px</p>
     <div class="p59-gridtable"><table><thead><tr><th>Stage</th><th>Mid x</th><th>Bottom x</th><th>Error</th><th>Both</th></tr></thead><tbody>${['raw','point','spatial','corrected','median','unsharp','filtered','retry'].filter(k=>r[k]).map(k=>`<tr><td>${desc(k)}</td><td>${fmt(r[k].mid)}</td><td>${fmt(r[k].x)}</td><td>${error(r,r[k])}</td><td>${r[k].both?'Pass':'Miss'}</td></tr>`).join('')}</tbody></table></div></div>
     ${inArchive?btn('pick:'+r.id,'Plot these coordinates'):''} ${btn('save','Export numbers')}
     ${inArchive?`<details><summary>Threshold and row spans</summary>
      ${Object.entries(inArchive.modes).map(([k,z])=>`<p><b>${desc(k)}</b> · ${reason(z.trace.reason)}${k==='retry'?' · '+z.trace.source:' · T '+fmt(z.trace.threshold,4)+' · y = 180 and 359 · '+z.trace.rows.map(y=>y.spans.length?y.spans.map(p=>p.join('–')).join(', '):'empty').join(' / ')}</p>`).join('')}</details>`:''}`;
 const focus=ctx.index===4?`<h3>Why did the fit go through the gap?</h3>
    <p>The diagnostic fits one line to accepted edge endpoints from both strips together. Each side contributes points. No check in the fit requires its centre to touch foreground. The symmetric test returned x = 319.5 on both the single strip and the gap. That value is a measurement on this fixture, not a general formula.</p>
    <p>The input strips span 156–204 and 436–484 px. The separately thresholded bands span 137–223 and 417–503 px. Each touches both measured rows. The course check sees two complete crossings and withholds a position. A blank image also gives no position, for a different reason.</p>${btn('example','Return to the strips')}`:
   ctx.index===6?`<h3>What the file keeps</h3><p>JPEG represents blocks using frequency coefficients. Quantization can discard detail. We compress after the measurement, then decode and compare against the corrected frame. A file-size reduction cannot earn a better location score here.</p>
     ${gallery.residuals?`<p>Each column counts changes in individual colour values, pooled across all three channels. Zero means unchanged. The end columns include larger changes. Signed differences keep the direction. For the MSE we square before folding the tails.</p>
     <p>Case ${s.archiveId}, Q${30*s.quality}. Sum of squared differences ${gallery.residuals.trials[s.archiveId][s.quality-1].squared.toLocaleString('en-US')} ÷ 691,200 = ${fmt(gallery.photos[s.archiveId].archive.trials[s.quality].mse,5)}. The original here is the corrected image immediately before encoding.</p>`:''}
     <div class="p59-gridtable"><table><thead><tr><th>Method</th><th>Bytes</th><th>Size ratio</th><th>PSNR</th><th>SSIM</th></tr></thead><tbody>${gallery.photos[s.archiveId].archive.trials.map(q=>`<tr><td>${q.method}</td><td>${q.bytes.toLocaleString('en-US')}</td><td>${fmt(q.ratio,2)}</td><td>${q.exact?'Exact':fmt(q.psnr,2)}</td><td>${q.exact?'Exact':fmt(q.ssim,3)}</td></tr>`).join('')}</tbody></table></div>
     <p>Case ${s.archiveId}. Raw bytes divided by encoded bytes. RLE can grow because each run stores a value and its length.</p>${spectra(s,ctx.measured)}`:ctx.index===5&& !ctx.previous?aligned(s,ctx.measured):'';
 return `<div class="p59-sheet"><h2 id="sheetTitle">The image and<br><em>the location.</em></h2>
    ${focus}${tabs('Study selection',btn('group:visibility','600 · Visibility',vis)+btn('group:filters','900 · Filters',!vis)+(ctx.measured.team?btn('team','Team pipeline'):''))}
    ${ctx.measured.team?'':'<p>Team comparison unavailable. The fixed-locator records below are independent.</p>'}
    <h3>${description}</h3><p>${g.sources} source photographs × 15 simulations each. Rows from one original are related. ${explain}</p>
    ${statTable(s,g)}
    <div class="tools">${selectable}</div>
    ${summary}${scores}
    <h3>Which position are we measuring?</h3>
    <p>The same course locator runs before and after each operation. It smooths a grayscale image, measures dark detail against a broader neighbourhood and thresholds the response. It requires a single continuous, unsplit crossing clear of the side borders. Canny edges are a diagnostic here.</p>
    <p>A middle hit requires a labelled pixel at the rounded position on row 180. The bottom error on row 359 must be strictly below 25 px. One source has an empty middle mask across all 15 variants. It stays in the denominator.</p>
    <h3>What happened to the 523 holds?</h3>
    <p>This is a separate second pass, after median and unsharp filtering. We retained every earlier reading and obtained 458 new ones. Only 285 new positions passed both checks. 173 missed at least one and 65 remained withheld. The retry uses a green-channel measurement and stops if more than one crossing qualifies.</p>
    <h3>Three paths, three claims</h3>
    ${ctx.measured.team?btn('team','Compare team positions'):''}
    <p>The figures above belong to the course measurement. In the team repository, offline processing takes its line from a segmented region. The raw and restored Random Forest models were trained separately. Comparing their scores changes the model and the input together. We keep them outside this fixed-locator experiment.</p>
    <p>The physical rover program follows a separate edge path. The two-strip fit is a controlled software check. The course experiment has no motor output. The physical rover has not been tested here.</p>
    <p class="meta">DIP FULL Lec..pdf pp. 33–41, 65–69, 184, 224–225, 233–241, 332–334, 419–446, 461. Lecture 10 pp. 17, 28–29. Lab 7 slide 16. Geometry and pass checks are project decisions.</p>
    <p class="meta">DIP/main.py lines 63–106, 213–242, 319–330 and 1006–1129. Replay with DIP/tests/paired.py. Team revision 14ec2a3 · main.py lines 40–46 and 83–91, m5_edges_lines.py lines 23–48, m6_segmentation.py lines 104–150 and rover.py lines 71–72.</p></div>`
}
