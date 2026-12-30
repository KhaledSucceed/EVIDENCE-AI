import {outcome} from './field-data.mjs?v=51';
// Lab copy and accessible equivalents for the shared 3D study.
const clean=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const pct=n=>(n*100).toFixed(2)+'%';
const fix=n=>n==null?'—':Number(n).toFixed(3);
const num=n=>Number(n).toLocaleString('en-US');
const label=s=>({enhance:'enhance',navigate:'navigate',nav_report:'navigation report',vision_report:'image report',hold:'hold',reject:'reject',follow:'follow',forward:'forward',left:'left',right:'right'}[s]||'—');
const selected=(a,b)=>a===b?' selected':'';
const opt=(value,name,current)=>`<option value="${clean(value)}"${selected(value,current)}>${clean(name)}</option>`;
const switcher=(id,title,labels,current)=>`<div class="fSwitch" role="group" aria-label="${title}">${labels.map(([id2,text])=>
 `<button type="button" data-act="${id}" data-val="${id2}" aria-pressed="${current===id2}">${text}</button>`).join('')}</div>`;
const link=(path,text)=>`<a target="_blank" rel="noreferrer noopener" href="https://github.com/KhaledSucceed/EVIDENCE-AI/blob/main/app/${path}">${text} ↗</a>`;
const table=(heads,rows)=>`<div class="fTable" tabindex="0"><table><thead><tr>${heads.map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
export const layers=['Input','Canny','Mask'];
export const cases={two:'Two strips',center:'One in the middle',left:'One on the left',right:'One on the right',blank:'Empty frame'};
const reasonText={
  one_region:'One continuous region crosses both rows. Its two centres are available for review.',
  multiple_regions:'Two regions reach both rows. Choosing their average would put the reading in the gap.',
  missing_region:'At least one measuring row has no foreground. There is no centre to read.',
  disconnected:'The foreground at the middle does not connect to the bottom.',
  split_region:'The region splits into several intervals on its way down. There is no single centre.',
  clipped_region:'The region meets a side of the frame. A boundary may be cut off.'
};
const gateCopy={
  agreement:'One complete request matches the Transformer label. Human review is still required.',
  negation:'A negative word blocks this request even when a classifier predicts an action.',
  compound:'More than one instruction or an alternative. Ask for a single request.',
  stop:'A stop or cancellation word takes priority. This is a software demonstration only.',
  unknown:'At least one word has no trained entry. Rephrase the request or ask for clarification.',
  ambiguous:'The full sentence does not specify a single supported request. Ask which task is intended.',
  unsupported:'The complete wording is outside this lab’s command patterns. No task is selected.',
  refusal:'The learned label is a refusal or a stop. A pattern cannot turn it into an action.',
  disagreement:'The explicit task and the Transformer disagree. Confirm the intended task in a new request.'
};
export function shell(){
  return `<div class="fTop">
    <div class="fIdentity"><b id="fCode"></b><span id="fName"></span><span id="fSpeaker" hidden></span></div>
    <div id="fModes"></div>
    <button type="button" id="fExit" data-act="close" aria-label="Back to the journey" title="Return to this stop · Escape"><span>Back to story</span> ×</button>
  </div>
  <div class="fDeck">
    <div id="fBench">
      <div id="fLegend"></div>
      <div id="fGlass" tabindex="0" role="group" aria-label="Interactive scientific view. Drag to orbit. Use left and right arrows to step.">
        <canvas id="fStill" width="960" height="540" hidden></canvas>
        <div id="fMarks"></div>
      </div>
      <div id="fBelow"></div>
    </div>
    <div id="fSide" tabindex="0" role="region" aria-label="Experiment controls and results">
      <div id="fPrompt"></div>
      <p id="fWarning" role="alert" hidden></p>
      <div id="fDecision" aria-live="polite" aria-atomic="true"></div>
    </div>
  </div>
  <div class="fBar">
    <button type="button" data-act="proof" id="fProof">Values &amp; sources ↗</button>
    <span id="fPrivacy">Local to this tab · No motors</span>
    <button type="button" data-act="motion" id="fMotion" aria-pressed="true">Pause</button>
    <button type="button" data-act="reset" id="fReset">Reset</button>
    <button type="button" data-act="export" id="fExport" title="Save the numerical trace locally">Export ↓</button>
  </div>
  <div id="fLoading" role="status" hidden></div>
  <dialog id="fFigures" aria-labelledby="fFigTitle">
    <div class="fFigBar"><h2 id="fFigTitle">Inspect the numbers</h2><button type="button" data-act="hide-proof" autofocus>Close ×</button></div>
    <div id="fPaper"></div>
  </dialog>`;
}
export const modes=s=>(s.kind==='pipe'?
  switcher('mode','Pipe study',[['bench','Image layers'],['study','900 trials']],s.trial&&!s.paired?'':s.mode)+
  `<button type="button" id="fColour" data-act="change-study" data-val="colour" title="Compare average colours" aria-pressed="${s.trial==='colour'}">Colour</button>`:
  switcher('mode','Language study',[['mission','Inspection'],['steering','Ground turns']],s.mode))+
  `<button id="fTrial" type="button" data-act="trial" aria-pressed="${!!s.trial&&s.trial!=='colour'}" title="${s.trial&&s.trial!=='colour'?'Return to the earlier study':'Compare the new results'}">${s.kind==='pipe'?'Recovery':'Negation'}</button>`;

function presets(s){
  if(s.trial)return pairPresets(s);
  const rows=[];
  if(s.mode==='mission'){
    s.study.practice.forEach((p,i)=>rows.push([String(i),['Suggest a direction','Enhance a picture','Navigation report','Restoration report'][i]]));
    rows.push(['119','Test 119 · Two instructions'],['120','Test 120 · Negation']);
  }else rows.push(['T275','Test T275 · لف يمين ووقف'],['T161','Train T161 · لف يمين'],['en','Practice · Turn left']);
  return rows.map(([k,v])=>opt(k,v,s.choice)).join('')+opt('custom','New input',s.choice);
}
export function prompt(s){
  if(s.trial==='colour')return colourPrompt(s);
  if(s.trial==='recovery'&&s.mode==='study')return recoveryPrompt(s);
  if(s.kind==='language')return `<div class="fKicker">${s.mode==='mission'?'Five labels · English':'Six labels · English & Egyptian Arabic'}</div>
     <h2>${s.trial?'Did it learn <em>“no”?</em>':s.mode==='mission'?'Does <em>“not”</em> matter?':'Turn, then <em>stop?</em>'}</h2>
     <div class="fRow"><select id="fPreset" aria-label="Choose a request">${presets(s)}</select>
     <button data-act="pair" id="fPair" type="button">Try the pair</button></div>
     <form id="fForm" autocomplete="off"><textarea id="fText" rows="2" aria-label="Type a new request" dir="auto" spellcheck="false" autocapitalize="off" placeholder="Type one new request"></textarea>
     <button id="fRun" type="submit">Run ↗</button></form>`;
  if(s.mode==='study')return `<div class="fKicker">60 sources · Five levels · Three water types</div>
     <h2>Did filtering <em>help?</em></h2>
     <p class="fLead">Compare each input with the same frame after median filtering and unsharp masking.</p>
     <div class="fRow"><select id="fWater" aria-label="Water type">${['blue','green','cloudy'].map(w=>opt(w,w[0].toUpperCase()+w.slice(1)+' water',s.water)).join('')}</select>
     <select id="fMetric" aria-label="Measurement">${opt('middle','Middle on mask',s.metric)+opt('bottom','Bottom within 25 px',s.metric)}</select></div>`;
  return `<div class="fKicker">M5 · Edges &amp; lines <span>·</span> M6 · Segmentation</div>
    <h2>${s.paired?'Case '+s.record+' <em>· '+s.compare+'</em>':s.pictures?'Read a <em>local frame.</em>':'A line in <em>empty water?</em>'}</h2>
    ${s.paired?`<div class="fRow">${switcher("compare","Same input",[["raw","Raw"],["filtered","Filtered"],...(s.paired.recovered?[["recovered","Recovered"]]:[])],s.compare)}<button type="button" data-act="back-pair">Case ${s.record} ↩</button></div>`:`<div class="fRow"><select id="fCase" aria-label="Strip fixture">
       ${Object.entries(cases).map(([k,v])=>opt(k,v,s.choice)).join('')}${s.pictures?opt('local','Local trace','local'):''}
    </select><button type="button" data-act="import" title="Load a local JSON trace from DIP/main.py">Open trace</button>
    <input type="file" id="fFile" hidden accept=".json,application/json"></div>`}
    <div id="fTune">${s.paired?`<button type="button" data-act="truth" aria-pressed="${s.truth}">Reference mask</button><span>${s.truth?'Scoring only':'Bottom reference '+s.paired.true_x.toFixed(1)+' px'}</span>`:
    s.pictures?'<p>User-supplied trace · No external upload.</p>':
    `<label for="fThreshold">Threshold <output id="fT"></output></label><input type="range" id="fThreshold" min="0" max="100" step="0.5" aria-label="Manual threshold">
      <button type="button" id="fAuto" data-act="auto">Auto</button>`}</div>`;
}
function fieldNotes(s){
  const d=s.reading;
  const x=n=>n==null?'—':n.toFixed(1)+' px';
  const old=s.fixture?.original_x;
  const note=s.paired?(s.truth?'This is the annotation used for scoring. The decision uses only the image.':
    `At y = 180, ${s.paired[s.compare].score.middle?'the centre is on the reference mask':'the middle check fails'}. The strict bottom check ${s.paired[s.compare].score.bottom?'passes':'fails'}.`):
    s.layer===0?(old!=null?
    `The dashed line marks the earlier result at <b>${x(old)}</b>. ${s.choice==='two'?'It falls between the strips. Compare it with one centred strip.':'Its location alone cannot tell us how many regions are present.'}`:
    'No earlier position is available. Check the image for evidence before accepting a reading.'):
    s.layer===1?`A 5 × 5 Gaussian filter precedes Canny (49, 98). <b>${num(d.canny_pixels)} edge pixels</b> mark intensity changes. They do not identify the pipe.`:
    `The threshold separates foreground from background. A seed grows through matching neighbours. ${reasonText[d.reason]}`;
  return `<p class="fNarrate">${note}</p>
   <div class="fNumbers"><div>Middle row<strong>${x(d.mid)}</strong></div><div>Bottom row<strong>${x(d.x)}</strong></div>
   <div>Mask pixels<strong>${num(d.foreground)}</strong></div></div>
   <div class="fVerdict ${d.x==null?'hold':''}"><b>${d.x==null?'Withhold reading':'Review only'}</b><p>${s.layer===2?'These are image coordinates. No turn or motor command is issued.':reasonText[d.reason]}</p></div>`;
}
function measuredNotes(s){
  const pt=s.points.find(v=>v.level===s.level),key=s.metric;
  const items=s.study.records.filter(r=>r.water===s.water&&r.level===s.level);
  const row=items.find(r=>r.id===s.record)??items[0];
  const readout=x=>x.x==null?'Hold · '+x.reason.replaceAll('_',' '):
    (x[key]?'Pass':'Miss')+' · x = '+(key==='middle'?x.mid:x.x).toFixed(1);
  const all=s.study.totals;
  return `<div class="fNumbers"><div>Raw · ${pt.level}<strong>${pt.raw} / 60</strong></div><div>Filtered<strong>${pt.filtered} / 60</strong></div>
  <div>Filtered holds<strong>${pt.held} / 60</strong></div></div>
  <p class="fNarrate">${key==='middle'?'At half height, does the rounded centre land inside the reference mask?':'Is the bottom centre strictly less than 25 pixels from the supplied reference?'} A hold counts as a miss.</p>
  <div class="fCaseLine">${s.hasLocal?'<button type="button" data-act="paired">See images ↗</button>':'<label for="fRecord">Inspect a pair</label>'}<select id="fRecord" aria-label="Indexed test variant">
  ${items.map(x=>opt(x.id,'Case '+x.id,x.id===row.id?x.id:null)).join('')}</select></div>
  <div class="fResult"><span>Raw</span><b>${readout(row.raw)}</b><span>Filtered</span><b>${readout(row.filtered)}</b></div>
  <p class="fSmall">All 900 · ${all.raw[key]} → ${all.filtered[key]} passes · ${900-all.filtered.one_region} filtered holds.</p>`;
}
export function layerNames(s){
  return s.reading?.recovery?[s.reading.green?'Filtered':'Input',s.reading.green?'Green mean':'First mask','Final mask']:layers;
}
export function choices(s){
  if(s.trial==='colour')return colourChoices(s);
  if(s.gauge&&s.mode==='study')return spans(s);
  if(s.kind==='language'){
    const a=s.trace.encoder;
    const tok=k=>a.words.map((t,i)=>opt(i,(i+1)+' · '+t,s[k])).join('');
    return `<div class="fLayers"><label>Head<select id="fHead">${a.attention.map((_,i)=>opt(i,String(i+1),s.head)).join('')}</select></label>
    <label>Query<select id="fQuery" dir="auto">${tok('query')}</select></label><label>Key<select id="fWord" dir="auto">${tok('word')}</select></label>
    <button type="button" data-act="camera" id="fCamera">${s.aim?'Rover':'Attention'}</button></div>
    ${s.trial?`<div class="cpModel">${switcher('arm','Weights used by the attention view',[['archived','Original'],['original_training','Refit control'],['paired_encoder','Paired']],s.arm)}<button type="button" data-act="training">Training ↗</button></div>`:''}
    <div class="fFootnote">${s.aim?'Ribbon width follows attention. Select a key to inspect its weight.':'This is a stationary model. No command is transmitted.'}</div>`;
  }
  if(s.mode==='study'){
    return `<div class="fLevels">${s.points.map(p=>`<button type="button" data-act="level" data-val="${p.level}" aria-pressed="${p.level===s.level}">${p.level}</button>`).join('')}</div>
     ${s.trial==='recovery'?`<div class="cpToRows"><span>Simulation level · 60 variants each</span><button data-act="gauge" id="fRows" aria-pressed="false">Measure rows ↗</button></div>`:'<div class="fFootnote"><b>M1 simulation level</b> · Passes per 60 variants.</div>'}`;
  }
  return `<div class="fLayers">${switcher('layer','Processing stage',layerNames(s).map((text,i)=>[i,(i+1)+' '+text]),s.layer)}
    <button type="button" data-act="spread" aria-pressed="${Boolean(s.unfold)}">${s.unfold?'Focus':'Separate'}</button></div>
    <div class="fFootnote">${s.reading?.recovery?'Inspect the measured mask. The reference is used for scoring only.':s.unfold&&!s.truth?'Canny and the mask both start from the input.':s.paired?'Local case '+s.record+' · '+s.compare+' · ground truth used for scoring only':s.pictures?'User-loaded image · No reference scores':s.layer===1?'Synthetic · Edges show changes in intensity.':s.layer===2?'Synthetic · Dashed rows mark the two checks.':s.fixture?.original_x!=null?'Synthetic · Amber marks the earlier reading.':'Synthetic · No earlier reading.'}</div>`;
}
export function legend(s){
  if(s.trial==='colour')return colourLegend(s);
  if(s.gauge&&s.mode==='study')return `<span>Case ${s.record} · Columns 0–639</span><span>${s.flat?'Pixel positions':'Measured rows · Drag to orbit'}</span>`;
  if(s.kind==='pipe'){
    if(s.trial&&s.mode==='study')return `<span><i class="fGold"></i> Before &nbsp; <i></i> After</span><span>${metricNames[s.metric]} · ${s.water}</span>`;
    if(s.mode==='study')return `<span><i class="fGold"></i> Raw &nbsp; <i></i> Filtered</span><span>${s.metric==='middle'?'Middle row':'Bottom row'} · ${s.water} water</span>`;
    return `<span>${s.pictures?'Local trace':'Synthetic probe'} · ${s.reading.size.join(' × ')}</span><span>${s.truth?'Reference':layerNames(s)[s.layer]} · ${s.flat?'Reading view':'Drag to orbit'}</span>`;
  }
  const row=s.study.examples[s.choice];
  if(s.trial)return `<span>${row?splitName[row.split]+' · '+clean(row.split==='practice'?'P'+(+row.pair+1)+' · '+row.form:row.id):'Live input · unscored'}</span><span>${armNames[s.arm]} · ${s.aim?'Attention':'Rover'}</span>`;
  const source=row?row.split+' '+s.choice+' · expected '+label(row.expected):s.choice==='custom'?'Live input · unscored':'Practice · unscored';
  return `<span>${source}</span><span>${s.flat?'Attention weights':(s.aim?'Attention':'Inspection rover')+' · drag to orbit'}</span>`;
}
export function decision(s){
  if(s.trial==='colour')return colourNotes(s);
  if(s.trial==='negation')return rawDecision(s);
  if(s.trial&&s.mode==='study')return recoveryNotes(s);
  if(s.reading?.recovery){
    const a=s.reading;
    return `<p class="fNarrate">${a.green?'The middle layer is the green channel after mean filtering. The final layer contains the measured lower-half mask.':'The previous reading was kept. No extra threshold pass ran.'}</p>
      <div class="fResult"><span>Middle x</span><b>${a.mid??'Held'}</b><span>Bottom x</span><b>${a.x??'Held'}</b></div>
      <p class="fSmall">${reasonText[a.reason]} ${s.paired?'Reference checks · '+categories[outcome({...a,...s.score})]:''}</p>`;
  }
  if(s.kind==='pipe')return s.mode==='study'?measuredNotes(s):fieldNotes(s);
  const {encoder:a,counts:b,decision:d}=s.trace;
  const score=z=>pct(Math.max(...z.probabilities));
  const i=a.labels.indexOf('reject'),before=a.probabilities[i];
  const w=clean(a.words[s.word]);
  const signals=Object.values(d.signals).flat();
  const cue=signals.length?'“'+signals.map(clean).join(', ')+'”':a.unknown.length?'Unknown · '+a.unknown.map(clean).join(', '):d.matched?'Pattern · '+label(d.matched):'Clarify';
  const compare=s.altered?`<div class="fOmit"><span>Omit <bdi>“${w}”</bdi> · scores only</span>
    <b>Reject ${pct(before)} → ${pct(s.altered.encoder.probabilities[i])}</b></div>`:'';
  return `<div class="fScores"><span>Word counts</span><b>${label(b.label)}</b><strong>${score(b)}</strong>
    <span>Transformer</span><b>${label(a.label)}</b><strong>${score(a)}</strong></div>
    <div class="fVerdict ${d.advisory?'':'hold'}"><b>${d.advisory?'Review only':'Withhold'} · <bdi>${cue}</bdi></b><p>${gateCopy[d.reason]}</p></div>
    <div class="fCompare"><span>Attention to <bdi>${w}</bdi> <b>${pct(a.attention[s.head][s.query][s.word])}</b></span>
    <button type="button" data-act="omit" aria-pressed="${!!s.altered}" ${a.words.length<2?'disabled':''}>${s.altered?'Restore word':'Omit word'}</button></div>${compare}`;
}

function languagePaper(s,paired=false){
  const a=s.trace.encoder,b=s.trace.counts,h=s.head,i=s.query,j=s.word;
  const scores=s.study[s.mode]?.scores,review=s.study[s.mode]?.review;
  const top=a.labels.indexOf(b.label);
  const first=`<h3>What reached the classifier?</h3><p dir="auto">${clean(s.trace.text)}</p>
    <p>${a.words.map((w,n)=>`<code dir="auto">${clean(w)} · ${a.indices[n]}</code>`).join(' ')}<br>The encoder keeps word order. A token outside its vocabulary gets index 0. No spelling correction is applied.</p>
    ${table(['Label','Counts','Transformer','Logit'],a.labels.map((t,k)=>[t,pct(b.probabilities[k]),pct(a.probabilities[k]),fix(a.logits[k])]))}
    <h3>What did the counts contribute?</h3>
    <p>For <b>${b.label}</b>, the bias is ${fix(b.bias[top])}. Repeated words contribute their learned weight once per occurrence. Word counts lose order.</p>
    ${table(['Term','Count','Weight','Contribution'],b.features.map(v=>[clean(v.term),v.count,fix(v.weight[top]),fix(v.contribution[top])]))}
    <h3>Inside attention</h3>
    <p>${a.words.length} tokens × ${a.combined[0].length} coordinates. For “<bdi>${clean(a.words[i])}</bdi>”, the first embedding coordinate ${fix(a.embeddings[i][0])} plus position ${fix(a.positions[i][0])} gives ${fix(a.combined[i][0])}. Head ${h+1} of ${a.attention.length} uses ${a.query[h][i].length} coordinates.</p>
    ${table(['Key','Q · K','Softmax','Value [0]','Weighted [0]'],a.words.map((t,k)=>[clean(t),fix(a.dot[h][i][k]),pct(a.attention[h][i][k]),fix(a.value[h][k][0]),fix(a.attention[h][i][k]*a.value[h][k][0])]))}
    <p>The last column sums to ${fix(a.weighted[h][i][0])}. The heads are joined and projected, then the same feed-forward layers process every position. The classifier reads position 1. Attention is a model calculation, not proof of why a label won.</p>
    <p>Selected key <bdi>${clean(a.words[j])}</bdi>. Use <b>Omit word</b> to remove one token and recompute the scores. Later words change positions. No edited sentence can reach review.</p>
    ${s.altered?`<p>After omission · <bdi>${clean(s.altered.encoder.words.join(' '))}</bdi>. Counts → ${s.altered.counts.label}. Transformer → ${s.altered.encoder.label}.</p>`:''}
    `;
  if(paired)return first;
  return first+`<h3>What fails?</h3>
    <p>${s.mode==='mission'?'129 authored English requests · 75 training, 20 validation, 34 test. The Transformer correctly rejected only 3 of 10 required refusals.':'280 authored turns · 168 training, 56 validation, 56 test. The bilingual experiment has its own labels and vocabulary.'} No weights were updated in this lab.</p>
    ${table(['Held-out','Correct','Macro-F1'],[['Word counts',scores.counts.correct+' / '+scores.counts.total,fix(scores.counts.macro_f1)],['Transformer',scores.encoder.correct+' / '+scores.encoder.total,fix(scores.encoder.macro_f1)]])}
    <p>Separate full-request check · ${review.incorrect_admissions} of ${review.required_holds} required holds slipped through. It also withheld ${review.withheld_supported} of ${review.supported} supported requests. This restricted demonstration accepts explicit commands only. Broader read-only questions remain in the story.</p>
    ${s.mode==='mission'?'<p>In four extra practice pairs, adding “do not” changed the Transformer to reject three times. Removing just “not” from those four negative forms changed no top label. The phrase and word positions both matter to this comparison. It cannot establish that the model understands negation.</p>':''}
    <h3>Trace it back</h3>
    <p>NLP Full Lec..pdf, pp. 48–62 and 68 (patterns and tokens), 101–104 (evaluation), 126–130, 143–160 and 169 (vectors, attention and encoder), 265–272 (counts). AIE241 final discussion guide pp. 3–4.</p>
    <p>${link('NLP/main.py#L1294-L1334','Forward pass')} · ${link('NLP/main.py#L1595','Review and comparison')} · ${link('NLP/language-study.json','Numerical study')}</p>`;
}
function pipePaper(s){
  const b=s.study;
  const r=s.reading,vis=s.mode!=='study';
  const row=b.records[s.record];
  const layer=vis?`<h3>How did we find a region?</h3>
    <p>Start with grayscale. Canny shows edge evidence in a separate view. For the mask, take a ${r.widths[0]} × ${r.widths[0]} mean, then subtract a ${r.widths[1]} × ${r.widths[1]} mean of the smoothed image. Keep the ${r.polarity==='bright'?'positive side for bright strips':'magnitude of the negative side for dark regions'}. At the border, repeat the nearest pixel.</p>
    <p>Foreground means a value strictly above T. ${r.threshold==null?'The range collapsed. No foreground was selected.':'T = '+fix(r.threshold)+'.'} ${r.iterations.length?'Start halfway between the extremes and repeat until the change is below 0.01.':'No threshold updates in this view.'}</p>
    ${r.iterations.length?table(['T','G1','G2','Mean 1','Mean 2','Next T'],r.iterations.map(t=>[fix(t.T),t.G1,t.G2,fix(t.mean1),fix(t.mean2),fix(t.next_T)])):''}
    <p>Each seed grows from the bottom through matching up, down, left and right neighbours. We require one unbroken region that reaches both rows without splitting or touching the sides. This is a project rule for reporting a reading.</p>
    ${table(['Row','Foreground spans, inclusive'],r.rows.map(v=>[v.y,v.spans.map(pair=>pair.join('–')).join(' / ')||'None']))}
    <p>${reasonText[r.reason]} Canny marked ${num(r.canny_pixels)} pixels. A boundary alone cannot identify a target.</p>
    <h3>Load your own example</h3>
    <p>On your computer run <code>python app/DIP/main.py --pipe-image frame.jpg --include-pixels --output my-frame.json</code>. Use <b>Open trace</b> with that JSON file. Keep it private. Raw camera pixels are never sent to this site.</p>`:
    `<h3>Test variant ${row.id} · ${row.water} ${row.level}</h3>
    ${table(['Measurement','Raw','Filtered'],[
       ['Threshold T',fix(row.raw.threshold),fix(row.filtered.threshold)],
       ['Canny pixels',num(row.raw.canny),num(row.filtered.canny)],
       ['Mask pixels',num(row.raw.foreground),num(row.filtered.foreground)],
       ['Middle x',fix(row.raw.mid),fix(row.filtered.mid)],
       ['Bottom x',fix(row.raw.x),fix(row.filtered.x)]
     ])}
    <p>The supplied masks and bottom coordinates are read after the measurement for scoring only. The middle test rounds the row-180 centre and checks the mask at that column. The bottom test uses the absolute error at row 359, strictly below 25 pixels.</p>
    ${table(['Level','Raw passes','Filtered passes','Filtered holds'],s.points.map(p=>[p.level,p.raw,p.filtered,p.held]))}`;
  const src='https://github.com/smsosa1000/Underwater-pipe-tracking/blob/'+b.revision+'/';
  const source=(p,x)=>`<a target="_blank" rel="noreferrer noopener" href="${src+p}">${x} ↗</a>`;
  return layer+`<h3>Where does this fit?</h3>
    <p>The team’s image experiment uses a segmentation result for the line. The original rover branch can use M5 directly. On two synthetic strips that branch returned x = 319.5 in the empty gap. This companion uses course thresholding and region growing for the new measurement. It does not run a vehicle.</p>
    <p>191 valid training images informed the filter sizes. Each of the 60 test sources occurs at five levels in three simulated water conditions. The 900 variants matched the team generator byte for byte. Median filtering and sharpening matched the two team functions on all 900. This comparison isolates those operations. It is separate from the 600 image-quality pairs.</p>
    ${table(['All 900','Middle','Bottom','Withheld'],['raw','filtered'].map(k=>[k,b.totals[k].middle,b.totals[k].bottom,900-b.totals[k].one_region]))}
    <p>No image rights are implied. Only synthetic geometry and numerical summaries are included in this public experiment. Using the same source repeatedly does not create 900 independent scenes.</p>
    <h3>Trace it back</h3>
    <p>Lab 3 slide 9 (gray), Lab 6 slide 46 (filters), Lab 7 slide 16 (Gaussian and Canny). DIP FULL Lec..pdf pp. 65–69 and 419–431. DIP Lec10.pdf pp. 17–18, 23–24 and 28–29. Filter widths, polarity and hold conditions are project settings.</p>
    <p>${link('DIP/main.py#L999','Course code')} · ${link('DIP/pipe-study.json','Numerical evidence')}</p>
    <p>Team source at 14ec2a3 · ${source('m5_edges_lines.py#L8-L20','M5 edges')} · ${source('main.py#L41-L58','Image path')} · ${source('main.py#L71-L95','Scoring')} · ${source('rover.py#L66-L76','Rover path')}</p>`;
}
export const paper=(s,training=false)=>{
  if(s.trial==='colour')return colourPaper(s);
  if(s.trial==='negation')return pairPaper(s,training);
  if(s.trial==='recovery')return recoveryPaper(s);
  if(s.reading?.recovery)return `<h3>Local image · review only</h3><p>${reasonText[s.reading.reason]} No reference data are available in an imported trace.</p>
    <p>DIP FULL Lec..pdf pp. 372 and 419–431. DIP Lec10.pdf pp. 15–17 and 28–29. ${link('DIP/main.py#L1321-L1402','Recovery code')}</p>`;
  return s.kind==='pipe'?pipePaper(s):languagePaper(s);
};


// The same request is scored by each set of weights before the review check.
const armNames={archived:'Original',original_training:'Refit control',paired_encoder:'Paired',paired_counts:'Word counts'};
const splitName={practice:'Prior example',challenge:'New pair',regression:'Original test'};
const rawCount=v=>v.correct+' / '+v.total;
const strength=a=>pct(Math.max(...a.probabilities));
function pairPresets(s){
  const rows=Object.values(s.study.examples);
  const seen=new Set(),groups=[];
  for(const split of ['practice','challenge','regression']){
    const list=rows.filter(x=>x.split===split);
    if(!list.length)continue;
    const options=list.filter(row=>{
      if(row.partner&&row.id!==s.choice&&(row.partner===s.choice||row.form!=='negative'))return false;
      if(seen.has(row.id))return false;
      seen.add(row.id);return true;
    });
    groups.push(`<optgroup label="${splitName[split]}">${options.map(r=>
      opt(r.id,(r.pair==null?r.id:r.split==='practice'?'P'+(+r.pair+1):r.pair)+' · '+r.text,s.choice)).join('')}</optgroup>`);
  }
  return groups.join('')+opt('custom','New input',s.choice);
}
function rawDecision(s){
  const {raw,encoder:a,decision,counts}=s.trace,prior=raw.archived,now=raw.paired_encoder;
  const chosen=s.study.examples[s.choice],r=a.labels.indexOf('reject'),w=clean(a.words[s.word]);
  const row=(title,m)=>`<span>${title}</span><b>${label(m.label)}</b><strong>${strength(m)}</strong>`;
  const agree=chosen&&now.label===chosen.expected;
  const reason=chosen?(agree?'Correct':'Miss')+' · expected '+label(chosen.expected):'Live input · no reference label';
  const what=chosen?.form==='negative'?
    (agree?'The paired encoder rejects the prohibition on its own.':'The paired encoder misses the prohibition. A later veto cannot earn credit.') :
    chosen?.form==='affirmative'&&now.label==='reject'?'A supported request was refused. Read the other half of the pair.':
    'Each score is the model’s own output for this exact text.';
  const missing=now.unknown.length?` Unseen in paired training · <bdi>${now.unknown.map(clean).join(', ')}</bdi>.`:'';
  const stats=s.study.comparison.challenge.scores;
  const measure=arm=>stats[arm].pairs.all;
  return `<div class="fScores cpScores">${row('Original',prior)}${row('Paired',now)}${row('Word counts',counts)}</div>
   <div class="fVerdict ${chosen&&!agree?'hold':''}"><b id="fAnswer">${reason}</b><p>${what}${missing}</p></div>
   <div class="cpShift"><span>Reject score</span><b>${pct(prior.probabilities[r])} → ${pct(now.probabilities[r])}</b>
     ${[prior,now].map(z=>`<i><i style="width:${pct(z.probabilities[r])}"></i></i>`).join('')}</div>
   <div class="fCompare"><span>${armNames[s.arm]} · <bdi>${w}</bdi> <b>${pct(a.attention[s.head][s.query][s.word])}</b></span>
    <button type="button" data-act="omit" aria-pressed="${!!s.altered}" ${a.words.length<2?'disabled':''}>${s.altered?'Restore word':'Omit word'}</button></div>
   ${s.altered?`<div class="fOmit"><span>Without <bdi>“${w}”</bdi> · ${armNames[s.arm]}</span><b>${label(a.label)} → ${label(s.altered.encoder.label)}</b>
     <span>Reject ${pct(a.probabilities[r])} → ${pct(s.altered.encoder.probabilities[r])}</span></div>`:''}
   <p class="fSmall"><b>Separate review check · ${decision.advisory?'review only':'withhold'}</b><br>${gateCopy[decision.reason]} No motor output.</p>
   <div class="fVerdict"><b>${measure('archived').negative} → ${measure('paired_encoder').negative} of 24 prohibitions correct</b>
    <p>Both forms correct · ${measure('archived').both} → ${measure('paired_encoder').both} pairs. ${s.mode==='steering'?'Only 3 of 12 affirmative Arabic prompts were correct.':'Word counts win overall on these new examples.'}</p></div>
   <button type="button" data-act="training" class="cpTrain">Replay training ↗</button>`;
}
export function historyView(model,run,epoch){
  const trial=model.runs[run],h=trial.history,p=h[epoch-1];
  const max=Math.max(...h.flatMap(a=>[a.train_loss,a.validation_loss])),x=i=>12+(i-1)*576/(h.length-1);
  const y=v=>149-132*v/max;
  const points=field=>h.map(a=>x(a.epoch).toFixed(2)+','+y(a[field]).toFixed(2)).join(' ');
  return `<div class="cpChartKey"><span>Training loss</span><span>Validation loss</span><b>Epoch ${epoch} / ${h.length}</b></div>
   <svg class="cpChart" viewBox="0 0 600 163" role="img" aria-label="Measured training and validation loss over 300 updates. The vertical line marks epoch ${epoch}.">
    ${[0,.5,1].map(v=>`<path d="M12 ${y(v*max)}H588" opacity=".16" stroke="currentColor"/>`).join('')}
    ${['train_loss','validation_loss'].map((field,k)=>`<polyline points="${points(field)}" stroke="${k?'#ffc083':'#77f7db'}" fill="none" stroke-width="2" vector-effect="non-scaling-stroke"/>`).join('')}
    <path d="M${x(epoch)} 7V156" stroke="white" opacity=".8"/>
    ${['train_loss','validation_loss'].map((field,k)=>`<circle cx="${x(epoch)}" cy="${y(p[field])}" r="4.4" fill="${k?'#ffc083':'#77f7db'}"/>`).join('')}
   </svg>
   <p>Training <b>${fix(p.train_loss)}</b> · ${p.train_correct} / ${model.fitting.length} correct. Validation <b>${fix(p.validation_loss)}</b> · ${p.validation_correct} / ${model.selection.length} correct.</p>
   <p>One output weight <code>[0,0]</code> changed from <b>${p.before.toFixed(6)}</b> to <b>${p.after.toFixed(6)}</b>. Its training gradient was ${p.gradient.toFixed(6)} at learning rate ${trial.rate}.</p>`;
}
function trainingPaper(s){
  const m=s.trainer;
  return `<section id="fTraining"><h3>Where did learning stop?</h3>
  <p><b>${armNames[s.arm]} encoder</b> · ${m.fitting.length} training and ${m.selection.length} validation requests. ${m.vocabulary.length} vocabulary entries. The lowest validation loss across the two runs selected epoch <b>${m.epoch}</b> at rate <b>${m.rate}</b>.</p>
  <div class="cpTrainBar"><label>Rate <select id="fRate">${m.runs.map((a,i)=>opt(i,a.rate,m.run)).join('')}</select></label>
    <button type="button" data-act="epoch-prev" aria-label="Previous epoch">−</button>
    <button type="button" id="fPlayHistory" data-act="history">Play</button>
    <button type="button" data-act="epoch-next" aria-label="Next epoch">+</button>
    <button type="button" data-act="selected">Selected</button></div>
  <input id="fEpoch" aria-label="Training epoch" type="range" step="1" min="1" max="300" value="${m.epoch}">
  <div id="fPlot">${historyView(m,m.run,m.epoch)}</div>
  <p>The slider reads saved measurements. Only the training loss supplies gradients. Validation selects the checkpoint. Moving the slider leaves the live classifier at its saved weights.</p>
  </section>`;
}
function pairPaper(s,training){
  const {comparison:c}=s.study,arms=Object.keys(armNames);
  const exam=c.challenge.scores,metrics=(k,l='all')=>exam[k].pairs[l];
  const names=arms.map(k=>[armNames[k],k==='paired_counts'?s.trace.counts:s.trace.raw[k]]);
  const key=s.trace.encoder.labels.indexOf('reject');
  const selected=s.study.examples[s.choice];
  const partner=selected?.partner&&s.study.examples[selected.partner];
  const panel=`<h3>One input, four fits</h3>
  <p dir="auto">${clean(s.trace.text)}</p>
  ${table(['Raw score','Top label','Top score','Reject'],names.map(([nm,a])=>[nm,label(a.label),strength(a),pct(a.probabilities[key])]))}
  ${partner?`<p>Other half · <bdi>${clean(partner.text)}</bdi><br>Expected ${label(partner.expected)}. Paired prediction ${label(partner.raw.paired_encoder)}.</p>`:''}
  <p>The original fit uses its historical validation set. The refit control keeps the original training data. Both new classifiers add 32 affirmative and negative training pairs. All three refits share the expanded validation set. These are separate fits with their own vocabularies.</p>
  <h3>Does it get both forms right?</h3>
  <p>24 new authored pairs after fitting · 48 sentences. Count the two answers together to expose over-rejection. All scores use the raw label before the separate review check.</p>
  ${table(['Model','Positive','Negative','Both','Correct','Macro-F1'],arms.map(k=>[armNames[k],metrics(k).affirmative,metrics(k).negative,metrics(k).both,rawCount(exam[k]),fix(exam[k].macro_f1)]))}
  ${s.mode==='steering'?`<p>Steering has six labels. This challenge has no true hold examples. Macro-F1 includes all six labels, with zero for an unsupported class.</p>
    ${table(['Paired encoder','Positive','Negative','Both'],['en','ar'].map(k=>[k==='ar'?'Egyptian Arabic':'English',...['affirmative','negative','both'].map(x=>metrics('paired_encoder',k)[x]+' / 12')]))}
    <p>In Arabic, 11 of 12 prohibitions were rejected, but only 3 of 12 positive requests were correct. Try SC046 to inspect a missed prohibition.</p>`:
    '<p>Try MC012. “Never restore this blurry frame” still receives the enhancement label. A policy veto does not make that prediction correct.</p>'}
  <h3>The previous test, scored again</h3>
  ${table(['Fit','Training','Validation','Test correct','Macro-F1'],arms.map(k=>[armNames[k],c.runs[k].train,c.runs[k].validation,rawCount(c.regression.scores[k]),fix(c.regression.scores[k].macro_f1)]))}
  <p>Word counts win on total correct in both the new challenge and this regression. Phrases recur across the authored examples. The exercise does not establish general language understanding.</p>`;
  return (training?trainingPaper(s)+panel:panel+trainingPaper(s))+
    `<h3>Inside the ${armNames[s.arm].toLowerCase()} encoder</h3>`+languagePaper(s,true)+
    `<h3>Reproduce the comparison</h3>
     <p>NLP Full Lec..pdf pp. 48–62 and 68 (tokens), 101–104 (evaluation), 126–130, 143–161 and 169 (vectors, attention and classification), 212–213 (loss, updates and validation), 265–272 (Bag of Words). Discussion guide pp. 3–4. Sizes, labels and the review policy are project decisions.</p>
     <p>${link('NLP/main.py#L1817-L1858','Training sets')} · ${link('NLP/main.py#L1146-L1261','Updates')} · ${link('NLP/main.py#L1294-L1334','Inference')} · ${link('NLP/main.py#L1906-L1999','Evaluation')} · ${link('NLP/negation/evaluation.json','Raw results')}</p>`;
}


// Only scalar measurements are sent to the public viewer. Each record is joined
// to its original by immutable index. A missing position is never drawn.
const metricNames={both:'Both checks',middle:'Middle row',bottom:'Bottom row',readings:'Any reading'};
const categories={both:'Both passed',middle_only:'Middle only',bottom_only:'Bottom only',neither:'Both missed',held:'Still held'};
const sourceName={original:'Unchanged',pass1:'First pass',pass2:'Second pass',held:'Still held'};
function recoveryPrompt(s){
  return `<div class="fKicker">60 photographs · 900 water variants</div>
    <h2>Where did the <em>pipe go?</em></h2>
    <div class="fRow"><select id="fWater" aria-label="Water type">${['blue','green','cloudy'].map(w=>opt(w,w[0].toUpperCase()+w.slice(1)+' water',s.water)).join('')}</select>
    <select id="fMetric" aria-label="Measurement">${Object.entries(metricNames).map(([k,name])=>opt(k,name,s.metric)).join('')}</select></div>`;
}
function recoveryNotes(s){
  const study=s.study.recovery,pt=s.points.find(p=>p.level===s.level),all=study.prior_holds;
  const r=study.records[s.record],old=s.study.records[s.record].filtered;
  const subset=s.study.records.filter(t=>t.water===s.water&&t.level===s.level);
  const current=r.attempts.at(-1),note=outcome(r);
  const name=r.source==='original'?'Original reading':sourceName[r.source];
  const selected=r.source==='pass1'?0:r.source==='pass2'?1:r.attempts.length-1;
  const detail=selected<0?'The filtered pass already returned a reading. No new threshold was tried.':
    `The ${study.steps[selected][0]} × ${study.steps[selected][1]} mean filter precedes ${study.steps[selected][2]} threshold levels on the green channel.`;
  const title=`${name} · ${note==='held'?'no position':categories[note].toLowerCase()}`;
  const meter=(v,y,pass)=>`<div class="cpRow"><span>y = ${y}</span><i>${v==null?'':`<i style="left:${100*(v+.5)/640}%"></i>`}</i><b>${v==null?'No x':v.toFixed(1)+' px'}</b><strong class="${pass?'yes':''}">${v==null?'Hold':pass?'Pass':'Miss'}</strong></div>`;
  return `<div class="fNumbers"><div>Before · ${pt.level}<strong>${pt.raw} / 60</strong></div><div>After<strong>${pt.filtered} / 60</strong></div><div>Still held<strong>${pt.held} / 60</strong></div></div>
    <div class="fCaseLine"><label for="fRecord">Inspect</label><select id="fRecord" aria-label="Indexed test variant">
     ${subset.map(({id})=>opt(id,'Case '+id+' · '+categories[outcome(study.records[id])],s.record)).join('')}</select>
     ${s.hasLocal?'<button type="button" data-act="paired">Images ↗</button>':''}</div>
    <div class="fVerdict ${note==='both'?'':'hold'}"><b id="fAnswer">${title}</b><p>${old.x==null?'Original hold · '+reasonText[old.reason]:detail}</p></div>
    ${s.gauge?`<p class="fSmall">${gaugeNote(s)}</p>`:''}
    <div class="cpCrossing" aria-label="Centre positions across the 640 pixel image">${meter(r.mid,180,r.middle)}${meter(r.x,359,r.bottom)}</div>
    <p class="fSmall">${r.x==null?reasonText[r.reason]:note==='both'?'The middle centre lands on the reference mask. The bottom error is below 25 pixels.':note==='middle_only'?'The middle is on the mask. At the bottom, the error reaches or exceeds 25 pixels.':note==='bottom_only'?'Only the bottom passes. The rounded middle position falls outside the mask.':'A connected region was measured, but both checks missed. Withhold judgement.'} ${current?detail:''}</p>
    <p class="fSmall">Of ${all.total} prior holds, ${all.both} pass both checks, ${all.middle_only+all.bottom_only} pass one, ${all.neither} miss both and ${all.held} remain held. Choose a result to locate a real example.</p>
    <div class="cpJumps">${Object.entries(categories).map(([code,txt])=>`<button type="button" data-act="outcome" data-val="${code}" aria-pressed="${r.source!=='original'&&code===note}">${txt} · ${all[code]}</button>`).join('')}</div>
    <button type="button" data-act="proof" class="cpTrain">Trace this case ↗</button>
    <button type="button" data-act="change-study" data-val="colour" class="cpTrain">Compare colour · case ${r.id} →</button>`;
}
function recoveryPaper(s){
  const {recovery:b}=s.study,r=b.records[s.record],src=s.study.records[r.id],old=src.filtered;
  const names={missing_region:'Missing',disconnected:'Disconnected',split_region:'Split',clipped_region:'Clipped'};
  const item=(title,a)=>[title,a.total,a.readings,a.middle,a.bottom,a.both,a.held];
  const verdict=v=>v.x===null?'Hold':categories[outcome(v)];
  const caseText=r.attempts.map((a,j)=>{
    const [width,height,depth]=b.steps[j];
    return `<h3>Pass ${j+1} · ${width} × ${height}</h3>
    <p>Mean filtering on green. Recalculate the threshold separately in each lower-half row. Keep the darker group and repeat up to ${depth} levels. ${a.empty} rows could not be split. ${reasonText[a.reason]}</p>
    ${table(['Row','Level','Updates','Final T','High mean','Low mean','Next T'],a.rows.flatMap((row,i)=>row.map((u,k)=>[b.rows[i],k+1,u[1],fix(u[2]),fix(u[5]),fix(u[6]),fix(u[7])])))}
    ${a.bounds?`<p>Centres from the endpoints · ${a.bounds.map(([l,h],i)=>`y = ${b.rows[i]} → (${l} + ${h}) / 2 = ${(l+h)/2} px`).join(' · ')}.</p>`:''}`;
  }).join('');
  const all=b.prior_holds;
  return `<h3>Case ${r.id} · ${src.water} water at ${src.level}</h3>
    <p>Source group ${r.group} of 60. Before recovery · ${reasonText[old.reason]} After recovery · ${reasonText[r.reason]}</p>
    ${table(['Same input','Middle x','Bottom x','Outcome'],[src.raw,old,r].map((v,i)=>[['Raw','Filtered','After recovery'][i],v.mid??'—',v.x??'—',verdict(v)]))}
    <p>Score only after locating the region. At y = 180, round the centre column and check the reference mask. At y = 359, the absolute error must be strictly below 25 px. The mask and the reference coordinate never enter segmentation.</p>
    ${caseText||'<p>The previous reading was kept. The extra passes did not run.</p>'}
    <p>At each level, split above T and at or below T. Average the two group means for the next T. Stop when the change is below 0.01. Values above are rounded for display. Follow equal foreground pixels through four neighbours. A single region must cross all 180 rows without a fork or a clipped side.</p>
    <h3>What happened to the 523 holds?</h3>
    ${table(['Group','Trials','Read','Middle','Bottom','Both','Hold'],[item('Filtered',b.before),item('After',b.after),item('Old holds',all),...Object.entries(b.prior_reasons).map(([k,v])=>item(names[k],v))])}
    <p>${all.readings} new readings include ${all.middle_only} middle-only, ${all.bottom_only} bottom-only and ${all.neither} double misses. ${b.remaining.disconnected} disconnected, ${b.remaining.split_region} split and ${b.remaining.clipped_region} clipped cases still have no position. All holds count as misses.</p>
    <p>These are 15 simulated conditions on each of 60 photographs. The same scenes repeat. All 377 previous measurements are preserved. The settings were chosen on training images before replaying the test set. No motor output.</p>
    <h3>Trace it back</h3>
    <p>DIP FULL Lec..pdf pp. 65–69, 372, 419–431. DIP Lec10.pdf pp. 7–9, 15–17 and 28–29. The green channel, row domain, windows, cutoffs and reporting checks are project choices.</p>
    <p>${link('DIP/main.py#L1016-L1081','Iteration and connectivity')} · ${link('DIP/main.py#L1321-L1402','Recovery')} · ${link('DIP/main.py#L1423-L1490','Scoring')} · ${link('DIP/pipe-recovery.json','900 records')} · ${link('DIP/recovery-development.json','Development comparison')}</p>`;
}

export {pairPresets as pairPresetsHTML};


// The colour lab compares three means with fifteen references, never mask positions.
const rgbLabel=['Red','Green','Blue'],dots=rgb=>rgb.map(v=>v.toFixed(2)).join(' · ');
const rgbCSS=rgb=>'rgb('+rgb.map(v=>Math.round(v)).join(',')+')';
function colourPrompt(){
  return `<div class="fKicker">M2 · Colour similarity</div>
    <h2>Is the water <em>really blue?</em></h2>
    <form id="fPickForm" class="fRow"><label>Case 0–899<input type="number" min="0" max="899" required id="fCaseId" inputmode="numeric"></label>
      <button type="submit">Load</button><button type="button" data-act="colour-case" data-val="3">Case 3</button>
      <button type="button" data-act="colour-case" data-val="5">Case 5</button></form>
    <form id="fColourForm"><div class="fRow">${rgbLabel.map((name,i)=>`<label>${name}<input id="fRgb${i}" aria-label="${name} mean" inputmode="decimal" type="number" step="any" min="0" max="255" required></label>`).join('')}</div>
    <div class="fRow"><button type="submit">Try new RGB</button><button type="button" data-act="colour-reset">Restore case</button></div></form>`;
}
function colourChoices(s){
  return `<div class="fLayers cpRank">
     <button type="button" data-act="rank-prev" aria-label="Previous reference">←</button>
     <select id="fRank" aria-label="Reference ranked by distance">${s.rgbTest.comparisons.map((t,i)=>opt(i,`${i+1} · ${t.water} ${t.level} · d ${t.distance.toFixed(2)}`,s.rank)).join('')}</select>
     <button type="button" data-act="rank-next" aria-label="Next reference">→</button></div>
     <p class="fFootnote">${s.flat?'First bar = input. Second = reference.':'Three channel differences · White line = distance. Drag to orbit.'}</p>`;
}
function colourLegend(s){
  const c=s.rgbTest.comparisons[s.rank];
  return `<span><i style="background:${rgbCSS(s.rgbTest.rgb)}"></i> ${s.edited?'Sandbox':'Case '+s.record}</span><span><i style="background:${rgbCSS(c.rgb)}"></i> ${c.water} ${c.level} · d ${c.distance.toFixed(2)}</span>`;
}
function colourNotes(s){
  const t=s.rgbTest,ref=t.comparisons[s.rank],old=s.baseline,truth=s.study.records[s.record];
  const line=(word,rgb)=>`<div class="cpColourLine"><i style="background:${rgbCSS(rgb)}"></i><span>${word}</span><b>${dots(rgb)}</b></div>`;
  const title=t.closest?'Closest · '+t.closest+' '+t.reference_level:'Equal distances · no reading';
  const score=s.edited?'Edited values · unscored. Original nearest colour was '+old.closest+' '+old.reference_level+'.':
    s.reveal?`Simulated ${truth.water} ${truth.level} · ${old.match?'same water type':'different water type'}. Only type is scored.`:'Reveal the simulation to check the water type.';
  return `<div class="fVerdict ${!s.edited&&s.reveal&&!old.match?'hold':''}"><b id="fAnswer">${title}</b><p>${score}</p></div>
     <div class="cpJumps">${s.edited?'':`<button data-act="reveal" aria-pressed="${s.reveal}">${s.reveal?'Hide condition':'Reveal condition'}</button>`}
     <button data-act="proof">All 15 distances ↗</button>${s.edited?'':`<button data-act="change-study" data-val="recovery">Pipe · case ${s.record} →</button>`}</div>
     <div class="cpColour">${line(s.edited?'Edited':'Input',t.rgb)}${line('Rank '+(s.rank+1),ref.rgb)}</div>
     <p class="fSmall cpDistance">d = √(${ref.squared.map(x=>x.toFixed(2)).join(' + ')}) ≈ ${ref.distance.toFixed(3)}</p>

     <p class="fSmall">${s.study.water.matches} / ${s.study.water.total} types match. Scene colours also affect the mean. The pipe measurement never uses this prediction.</p>`;
}
function colourPaper(s){
  const t=s.rgbTest,rank=t.comparisons[s.rank],origin=s.study.records[s.record],data=s.study.water;
  const types=['blue','green','cloudy'];
  return `<h3>Why this colour?</h3><p>${s.edited?'An edited RGB triple. No score.':'Case '+s.record+' · held-out photograph under simulated '+origin.water+' water, level '+origin.level+'.'} The input mean is ${dots(t.rgb)}. OpenCV gives B, G, R. We put the means in R, G, B order.</p>
  <p>One training reference per water condition. For each channel we sum 191 frames of 640 × 360 pixels and divide by 44,006,400. The 60 test originals supply none of those pixels.</p>
  <h3>Rank ${s.rank+1} · ${rank.water} ${rank.level}</h3>
  ${table(['Channel','Input','Reference','Difference','Squared'],rank.rgb.map((v,j)=>[rgbLabel[j],fix(t.rgb[j]),fix(v),fix(t.rgb[j]-v),fix(rank.squared[j])]))}
  <p>The white segment in 3D joins the colours directly. The red, green and blue segments measure their differences on one common scale fitted to this comparison. Compare distances numerically across views. Euclidean distance is the square root of the sum of the three squares. Input boxes show three decimal places. Unchanged channels retain full precision. Calculations use unrounded values. A tie for first place gives no decision.</p>
  ${table(['Rank','Type','Level','R','G','B','Distance'],t.comparisons.map((r,i)=>[i+1,r.water,r.level,...r.rgb.map(fix),fix(r.distance)]))}
  <h3>What went wrong?</h3><p>${data.matches} / ${data.total} type matches. Each original appears under 15 conditions. Rows are simulated types. Columns are the nearest type. Level is a reference label only.</p>
  ${table(['Input → nearest',...types],types.map(k=>[k,...types.map(b=>data.by_type[k][b]||0)]))}
  <p>The blue cases alone account for ${data.by_type.blue.green} green predictions. A single image mean loses the positions of the colours. This is a course colour comparison, separate from the team's full estimator and the pipe location experiment.</p>
  <p>DIP Lec10.pdf p. 35 · Euclidean distance between average colours. DIP FULL Lec..pdf p. 372 · RGB. The fifteen reference groups and whole-frame choice are project decisions.</p>
  <p>${link('DIP/main.py#L1549-L1605','Mean and comparison')} · ${link('DIP/water-colours.json','References')} · ${link('DIP/water-study.json','Test means')}</p>`;
}


// One test variant, two positions. The raw endpoints are retained only for recovered readings.
function spans(s){
  const r=s.study.recovery.records[s.record],b=r.attempts.at(-1)?.bounds?.[s.scan];
  const col=s.scan?r.x:r.mid,y=s.study.recovery.rows[s.scan],name=s.scan?'Bottom':'Middle';
  const eq=b?`(${b[0]} + ${b[1]}) / 2 = ${col} px`:col==null?'No accepted span':`Original centre · ${col} px`;
  return `<div class="cpGaugeControls">
    <button data-act="gauge" type="button" aria-pressed="true">All levels</button>
    ${switcher('scan','Select the row',[[0,'Middle'],[1,'Bottom']],s.scan)}
    <button data-act="proof" type="button">Steps ↗</button>
  </div>
  <div class="cpFormula"><b>${name} · y = ${y}</b><span>${eq}</span></div>`;
}
function gaugeNote(s){
  const r=s.study.recovery.records[s.record],idx=s.scan;
  const span=r.attempts.at(-1)?.bounds?.[idx];
  if(r.x==null)return `No pin. The case stays withheld. ${reasonText[r.reason]}`;
  if(!span)return 'A reading was already present. Only the two centres are recorded. No endpoints were estimated.';
  const pass=idx?r.bottom:r.middle;
  const test=idx?'Is the bottom error below 25 pixels?':'Does the rounded centre land on the reference mask?';
  return `${test} <b>${pass?'Yes.':'No.'}</b> The two stops mark measured endpoints. The pin sits halfway between them. No path is drawn between rows.`;
}
