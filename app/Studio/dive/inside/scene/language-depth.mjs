/* The overview and this inspector call the same locked browser calculation.
   Changing the selected field, head or coordinate only changes the reading. */
import {inspectHeads,inspectQuestion,downloadTrace} from './browser-inference.mjs';
import {by,safe,fmt,pct} from './seminar-tools.mjs';
import {tag} from './readback.mjs';
const number=(n,k=4)=>Math.abs(n)>0&&Math.abs(n)<10**-k?n.toExponential(2):fmt(n,k);
const text=(w)=>'<bdi dir="auto">'+safe(w)+'</bdi>';
const near=(a,b)=>Math.abs(a-b)<1e-9;
const knob=(name,key,value,current,label='')=>`<button type="button" data-${name}="${value}" aria-pressed="${value===current}" ${label?'aria-label="'+safe(label)+'"':''}>${key}</button>`;
const sum=values=>values.reduce((s,x)=>s+x,0);
const options=(words,i)=>words.map((w,j)=>`<option value="${j}" ${i===j?'selected':''}>${j+1} · ${safe(w)}</option>`).join('');
function headView(root,v,request){
 let h=request.head||0,i=request.unit||0,j=0,part=0,view=1;
 const {words,token_ids,labels}=v,n=words.length;
 const large=()=>{const row=v.matrix[h][i];j=row.indexOf(Math.max(...row))};large();
 const saved=request.command.passes.attention;
 if(saved.tags.some((t,m)=>t!==v.tags[m])||saved.attention.some((a,b)=>a.some((row,c)=>row.some((val,d)=>!near(val,v.matrix[b][c][d])))))throw Error('The active word trace does not agree with this checkpoint.');
 const local=words.length<=14;
 const baseline=request.command.passes.context.tags;
 function render(keep=true){
   const old=document.activeElement,key=old?.id;
   const wordSelect=old?.dataset.query,weightSelect=old?.dataset.key,stageSelect=old?.dataset.segment;
   const row=v.matrix[h][i],score=v.logits[h][i],size=v.v[h][0].length;
   const weight=row[j],channel=h*size+part,role=v.tags[i];
   const comp=v.v[h].map((a,k)=>a[part]*row[k]);
   const coord=v.joined[i][channel];
   if(!near(sum(comp),coord)||!near(sum(row),1))throw Error('Incomplete attention record.');
   const probs=v.probabilities[i],lane=[...probs.keys()].sort((a,b)=>probs[b]-probs[a]);
   const dot=v.q[h][i].map((q,k)=>q*v.k[h][j][k]);
   if(!near(sum(dot),score[j]))throw Error('Incomplete projection.');
   const steps=['Word + position','Query × keys','Value mix','Role output'];
   const title=['What enters the head?','Where is the weight?','What gets carried forward?','Which role wins?'][view];
   const explain=[
     'The same word can occur at two positions. Its lookup stays fixed while the position vector changes.',
     'One query meets every key. Softmax converts the dot products in this row into attention weights.',
     'Each weight multiplies a value vector. Add one coordinate across the row, then compare with the joined vector.',
     'The model joins both heads, applies the projection and the hidden layer, then uses Softmax over six role scores.'
    ][view];
   const linked=`<div class="bar60" role="group" aria-label="Attention head"><span>Head</span>${v.q.map((a,b)=>knob('head',b+1,b,h,'Attention head '+(b+1))).join('')}<span class="sum60">Σ ${fmt(sum(row),5)}</span></div>`;
   const choose=`<div class="tokenRail60" role="group" aria-label="Select a query token" dir="${/[\u0600-\u06ff]/.test(words[0])?'rtl':'ltr'}">${words.map((w,k)=>knob('query',text(w),k,i,'Query '+(k+1)+' '+w)).join('')}</div>`;
   const indexInput=`<label class="digit60">Coordinate <input id="coord60" type="range" min="0" max="${size-1}" value="${part}" step="1"><b>${part}</b></label>`;
   const controls=`<div class="bar60"><label>Query <select id="from60">${options(words,i)}</select></label><label>Key <select id="to60">${options(words,j)}</select></label></div>`;
   const selectWords=local?choose:'';
   const topTitle=`<div class="bar60"><p class="label60">Attention encoder · ${request.command.morphology?'Split forms':'Whole words'}</p>${linked}</div>`;
   const roleout=`<div class="prob60">${lane.map(k=>`<div><span>${safe(tag(labels[k]))}</span><i><b style="--v:${probs[k]}"></b></i><strong>${number(probs[k],5)}</strong></div>`).join('')}</div>`;
   let left='',right='';
   if(view===0){
      left=`<div class="bars60">${[['Word',v.word[i]],['Position',v.position[i]],['Sum',v.x[i]]].map(([name,values])=>{
        const max=Math.max(...[v.word[i],v.position[i],v.x[i]].flat().map(Math.abs),1e-10);
        return `<p>${name}</p><div class="strips60">${values.map((value,k)=>`<button type="button" data-coordinate="${k}" aria-label="${name} ${k} is ${value}" title="${k} · ${number(value)}" style="--s:${Math.abs(value)/max};--y:${value<0?'50%':'auto'};--b:${value>=0?'50%':'auto'}" aria-pressed="${k===channel}"></button>`).join('')}</div>`
      }).join('')}</div>`;
      right=`<div class="math60"><p>${text(words[i])} · ID ${token_ids[i]} · position ${i}</p><strong>${number(v.word[i][channel])} + (${number(v.position[i][channel])})</strong><p>Input coordinate ${channel} = ${number(v.x[i][channel],6)}</p></div><p>Choose a bar to inspect one of the 32 input coordinates. The input enters both head projections.</p>`
   }else if(view===1||view===2){
      const paths=local?`<svg class="rivers60" viewBox="0 0 700 122" preserveAspectRatio="none" role="img" aria-label="Attention links from the chosen query. Line width follows the recorded attention weight.">
        ${row.map((a,k)=>{
          const origin=350,dest=(k+.5)*700/n;
          const route=`M ${origin} 6 C ${origin} 58,${dest} 53,${dest} 116`;
          return `<path d="${route}" class="route60"/><path data-on="${k===j}" style="--w:${Math.max(0,a*23)}" d="${route}"/><circle cx="${dest}" cy="116" r="3.5" class="${k===j?'here60':''}"/>`
        }).join('')}
        <circle cx="350" cy="6" r="5"/></svg>`:'';
      left=`<div class="streams60"><p class="origin60">Query ${i+1} · ${text(words[i])}</p>${paths}
       <div class="dest60" style="--n:${n}">${words.map((w,k)=>knob('key',text(w)+'<b>'+(view===1?(row[k]&&row[k]<.001?'&lt;.001':fmt(row[k],3)):number(comp[k],3))+'</b>',k,j,'Key '+(k+1)+' '+w+' weight '+row[k])).join('')}</div>
       <p class="key60">${view===1?'Each number is an attention weight.':'Values below show each weighted contribution.'}<span class="based60">${local?' Solid stroke width shows the weight.':''}</span></p></div>`;
      right=view===1?`<div class="math60"><p>Query ${i+1} · ${text(words[i])} × key ${j+1} · ${text(words[j])}</p>
       <strong>${number(score[j])} → ${number(weight,6)}</strong>
       <p>Dot product → weight after row Softmax</p></div>
       <p>A weight belongs to one head and query. A separate output predicts the role.</p>`:
       `<div class="math60"><p>Weight × value · coordinate ${part}</p><strong>${number(weight)} × ${number(v.v[h][j][part])}</strong>
       <p>Contribution ${number(comp[j],6)} · Sum of all ${n} = ${number(coord,6)}</p></div>${indexInput}`;
   }else{
      left=roleout;
      right=`<div class="math60"><p>${text(words[i])} · ${safe(tag(role))}</p><strong>${pct(Math.max(...probs),2)}</strong><p>Role probabilities sum to ${fmt(sum(probs),6)}.</p></div>
       <p>Both heads feed this prediction. Switching the displayed head leaves the output fixed.</p>`
   }
   const alt=baseline[i],disagree=alt!==role;
   const comparison=`<p class="modelCheck60${disagree?' differs60':''}">${text(words[i])} · Attention <b>${safe(tag(role))}</b> · Bigram + backoff <b>${safe(tag(alt))}</b></p>`;
   const table=view===1?`<table><thead><tr><th>Coordinate</th><th>Query</th><th>Key</th><th>Product</th></tr></thead><tbody>${dot.map((a,k)=>`<tr><td>${k}</td><td>${number(v.q[h][i][k])}</td><td>${number(v.k[h][j][k])}</td><td>${number(a,6)}</td></tr>`).join('')}</tbody></table>`:
    view===2?`<table><thead><tr><th>Token</th><th>Weight</th><th>Value</th><th>Product</th></tr></thead><tbody>${words.map((a,k)=>`<tr><td>${text(a)}</td><td>${number(row[k])}</td><td>${number(v.v[h][k][part])}</td><td>${number(comp[k],6)}</td></tr>`).join('')}</tbody></table>`:'';
   root.innerHTML=`<div class="walk60">${steps.map((s,k)=>knob('segment',(k+1)+' · '+s,k,view)).join('')}</div>
    <div class="insideHead60"><div class="visual60">${topTitle}${selectWords}${left}${comparison}</div>
    <div class="explainHead60"><h3>${title}</h3><p>${explain}</p>${right}</div></div>
    <div class="end60">${controls}<button type="button" id="fullTrace60">Export values ↓</button></div>
    <details class="technical60"><summary>Exact values and course references</summary><p>Values are rounded for reading. Export the full vectors and probabilities for this request. Indices in the arrays start at zero. NLP Full Lec pp. 305–311 · <a href="./app/NLP/main.py" target="_blank" rel="noopener">NLP/main.py</a> 2341–2362.</p>${table}</details>`;
   for(const b of root.querySelectorAll('[data-query]'))b.onclick=()=>{i=+b.dataset.query;large();render()};
   for(const b of root.querySelectorAll('[data-key]'))b.onclick=()=>{j=+b.dataset.key;render()};
   for(const b of root.querySelectorAll('[data-head]'))b.onclick=()=>{h=+b.dataset.head;large();render();root.querySelector('[data-head][aria-pressed=true]').focus({preventScroll:true})};
   for(const b of root.querySelectorAll('[data-segment]'))b.onclick=()=>{view=+b.dataset.segment;render()};
   for(const b of root.querySelectorAll('[data-coordinate]'))b.onclick=()=>{const channel=+b.dataset.coordinate;h=Math.floor(channel/size);part=channel%size;large();render();root.querySelector('[data-coordinate="'+channel+'"]').focus({preventScroll:true})};
   by('from60').onchange=e=>{i=+e.target.value;large();render()};
   by('to60').onchange=e=>{j=+e.target.value;render()};
   if(by('coord60'))by('coord60').onchange=e=>{part=+e.target.value;render()};
   by('fullTrace60').onclick=()=>downloadTrace(v,'attention-replay');
   if(keep){
    if(key)by(key)?.focus({preventScroll:true});
    if(wordSelect!=null)root.querySelector('[data-query="'+wordSelect+'"]')?.focus({preventScroll:true});
    if(weightSelect!=null)root.querySelector('[data-key="'+weightSelect+'"]')?.focus({preventScroll:true});
    if(stageSelect!=null)root.querySelector('[data-segment="'+stageSelect+'"]')?.focus({preventScroll:true})
   }
 }
 render(false)
}

function questionView(root,both,payload){
 const current=payload.question;
 let pick=current.method,idx=0,term=null;
 const initial=both[pick].result;
 if(initial.status!==current.status||initial.ranking[0].field!==current.ranking[0].field||!near(initial.ranking[0].score,current.ranking[0].score)){
   throw Error('The current question does not match this record.')
 }
 function render(){
  const calc=both[pick],{result,fields}=calc,raw=fields[idx],peak=fields[0];
  if(!near(sum(raw.terms.map(t=>t.part)),raw.score))throw Error('Cannot reconstruct the passage score.');
  let active=raw.terms.find(t=>t.word===term);
  if(!active)active=raw.terms.reduce((a,b)=>a.part>=b.part?a:b);
  term=active.word;
  const label=result.status==='answered'?'Verified field':result.status==='clarify'?'Clarification':'Answer withheld';
  const rows=raw.terms.map((a,k)=>`<button type="button" data-term="${k}" data-present="${a.part>0}" aria-pressed="${term===a.word}">${text(a.word)}</button>`).join('');
  const options=fields.map((f,i)=>`<option value="${i}" ${i===idx?'selected':''}>${i+1}. ${safe(f.field)} · ${fmt(f.score,4)}</option>`).join('');
  const compare=['counts','tfidf'].map(key=>knob('rank',(key==='counts'?'Counts':'TF-IDF')+' · '+number(both[key].fields[0].score),key,pick)).join('');
  const terminal=result.answer||result.reason;
  root.innerHTML=`<div class="bar60 queryTitle60"><p dir="auto">${safe(result.text)}</p><div class="choices60">${compare}</div></div>
   <div class="insideHead60">
    <div class="visual60">
     <div class="bar60"><p class="label60">Passage ${idx+1} of ${fields.length}</p><select aria-label="Inspect ranked field" id="fieldRank60">${options}</select></div>
     <div class="words60" aria-label="Terms in the question" role="group">${rows}</div>
     <p class="key60">Green terms appear in both vectors. Select one to trace its contribution.</p>
     <div class="term60" aria-live="polite">
      <div><small>Query</small><strong>${number(active.query)}</strong></div>
      <i>×</i><div><small>Passage</small><strong>${number(active.weight)}</strong></div>
      <i>=</i><div><small>${text(active.word)}</small><strong>${number(active.part)}</strong></div>
     </div>
     <div class="contrib60" role="img" aria-label="Sum of term contributions is ${raw.score}">${raw.terms.map(t=>t.part>0?`<span style="width:${100*t.part}%" data-pick="${t.word===active.word}"></span>`:'').join('')}</div>
     <p class="key60">${safe(raw.field)} · Sum of contributions ${number(raw.score,6)}. ${active.col<0?'Selected term outside the vocabulary.':active.part===0?'The selected term adds zero.':''}</p>
    </div>
    <div class="explainHead60">
      <p class="label60">${label}</p><h3>${safe(peak.field)} <em>${fmt(peak.score,4)}</em></h3>
      <p>${safe(terminal)}</p>
      <div class="math60"><p>${idx?'You are inspecting a lower-ranked field. The winner remains '+safe(peak.field)+'.':result.status==='answered'?'The answer comes from the verified value. The similarity only ranks descriptions.':'Matching words alone cannot supply a missing measurement.'}</p>
      <p>${safe(result.source||'No field returned.')} ${payload.receipt?'Stored photo record selected.':'No photo selected.'}</p></div>
    </div>
   </div>
   <div class="end60"><span>${fields.length} descriptions · ${pick==='counts'?'Counts':'TF-IDF'} · Cosine similarity</span><button type="button" id="fullTrace60">Export both rankings ↓</button></div>
   <details class="technical60"><summary>All term contributions and references</summary>
    <table><thead><tr><th>Term</th><th>Query</th><th>Passage</th><th>Product</th></tr></thead>
    <tbody>${raw.terms.map(t=>`<tr><td>${text(t.word)}</td><td>${number(t.query,6)}</td><td>${number(t.weight,6)}</td><td>${number(t.part,6)}</td></tr>`).join('')}</tbody></table>
    <p>Vectors are normalised for the cosine calculation. Each word appears once in the decomposition. Repeated occurrences are reflected in the vector. NLP Full Lec pp. 96–99, 252–255, 265–272 · Lab 3 cells 2, 18, 25 · <a href="./app/NLP/main.py" target="_blank" rel="noopener">NLP/main.py</a> 2516–2668.</p></details>`;
  for(const b of root.querySelectorAll('[data-rank]'))b.onclick=()=>{pick=b.dataset.rank;idx=0;term=null;render();root.querySelector('[data-rank][aria-pressed=true]').focus({preventScroll:true})};
  for(const b of root.querySelectorAll('[data-term]'))b.onclick=()=>{term=raw.terms[+b.dataset.term].word;render();root.querySelector('[data-term][aria-pressed=true]').focus({preventScroll:true})};
  by('fieldRank60').onchange=e=>{idx=+e.target.value;term=null;render();by('fieldRank60').focus({preventScroll:true})};
  by('fullTrace60').onclick=()=>downloadTrace(both,'passage-rankings')
 }
 render()
}
export function mount({body,payload}){
 const c=payload.command;
 let active=true;
 body.innerHTML='<div class="ready60">Replaying the selected calculation…</div>';
 const run=async()=>{
   if(c){
    const pass=await inspectHeads(c.units,c.morphology);
    if(active)headView(body,pass,payload)
   }else{
    const [counts,tfidf]=await Promise.all(['counts','tfidf'].map(m=>inspectQuestion(payload.question.text,m,payload.receipt)));
    if(active)questionView(body,{counts,tfidf},payload)
   }
 };
 run().catch(e=>{if(active)body.innerHTML=`<div class="explain60"><h3>Replay unavailable</h3><p>${safe(e.message)} The current presentation is intact.</p></div>`});
 return ()=>{active=false}
}
