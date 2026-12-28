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
const link=(path,text)=>`<a target="_blank" rel="noreferrer noopener" href="https://github.com/KhaledSucceed/EVIDENCE-AI/blob/main/${path}">${text} ↗</a>`;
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
    <div class="fIdentity"><b id="fCode"></b><span id="fName"></span></div>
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
export const modes=s=>s.kind==='pipe'?
  switcher('mode','Pipe study',[['bench','Image layers'],['study','900 trials']],s.mode):
  switcher('mode','Language study',[['mission','Inspection'],['steering','Ground turns']],s.mode);

function presets(s){
  const rows=[];
  if(s.mode==='mission'){
    s.study.practice.forEach((p,i)=>rows.push([String(i),['Suggest a direction','Enhance a picture','Navigation report','Restoration report'][i]]));
    rows.push(['119','Test 119 · Two instructions'],['120','Test 120 · Negation']);
  }else rows.push(['T275','Test T275 · لف يمين ووقف'],['T161','Train T161 · لف يمين'],['en','Practice · Turn left']);
  return rows.map(([k,v])=>opt(k,v,s.choice)).join('')+opt('custom','New input',s.choice);
}
export function prompt(s){
  if(s.kind==='language')return `<div class="fKicker">${s.mode==='mission'?'Five labels · English':'Six labels · English & Egyptian Arabic'}</div>
     <h2>${s.mode==='mission'?'Does <em>“not”</em> matter?':'Turn, then <em>stop?</em>'}</h2>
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
    ${s.paired?`<div class="fRow">${switcher("compare","Same input",[["raw","Raw"],["filtered","Filtered"]],s.compare)}<button type="button" data-act="back-pair">Case ${s.record} ↩</button></div>`:`<div class="fRow"><select id="fCase" aria-label="Strip fixture">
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
export function choices(s){
  if(s.kind==='language'){
    const a=s.trace.encoder;
    const tok=k=>a.words.map((t,i)=>opt(i,(i+1)+' · '+t,s[k])).join('');
    return `<div class="fLayers"><label>Head<select id="fHead">${a.attention.map((_,i)=>opt(i,String(i+1),s.head)).join('')}</select></label>
    <label>Query<select id="fQuery" dir="auto">${tok('query')}</select></label><label>Key<select id="fWord" dir="auto">${tok('word')}</select></label>
    <button type="button" data-act="camera" id="fCamera">${s.aim?'Rover':'Attention'}</button></div>
    <div class="fFootnote">${s.aim?'Ribbon width follows attention. Select a key to inspect its weight.':'This is a stationary model. No command is transmitted.'}</div>`;
  }
  if(s.mode==='study'){
    return `<div class="fLevels">${s.points.map(p=>`<button type="button" data-act="level" data-val="${p.level}" aria-pressed="${p.level===s.level}">${p.level}</button>`).join('')}</div>
     <div class="fFootnote"><b>M1 simulation level</b> · Passes per 60 variants.</div>`;
  }
  return `<div class="fLayers">${switcher('layer','Processing stage',layers.map((text,i)=>[i,(i+1)+' '+text]),s.layer)}
    <button type="button" data-act="spread" aria-pressed="${Boolean(s.unfold)}">${s.unfold?'Focus':'Separate'}</button></div>
    <div class="fFootnote">${s.unfold&&!s.truth?'Canny and the mask both start from the input.':s.paired?'Local case '+s.record+' · '+s.compare+' · ground truth used for scoring only':s.pictures?'User-loaded image · No reference scores':s.layer===1?'Synthetic · Edges show changes in intensity.':s.layer===2?'Synthetic · Dashed rows mark the two checks.':s.fixture?.original_x!=null?'Synthetic · Amber marks the earlier reading.':'Synthetic · No earlier reading.'}</div>`;
}
export function legend(s){
  if(s.kind==='pipe'){
    if(s.mode==='study')return `<span><i class="fGold"></i> Raw &nbsp; <i></i> Filtered</span><span>${s.metric==='middle'?'Middle row':'Bottom row'} · ${s.water} water</span>`;
    return `<span>${s.pictures?'Local trace':'Synthetic probe'} · ${s.reading.size.join(' × ')}</span><span>${s.truth?'Reference':layers[s.layer]} · ${s.flat?'Reading view':'Drag to orbit'}</span>`;
  }
  const row=s.study.examples[s.choice];
  const source=row?row.split+' '+s.choice+' · expected '+label(row.expected):s.choice==='custom'?'Live input · unscored':'Practice · unscored';
  return `<span>${source}</span><span>${s.flat?'Attention weights':(s.aim?'Attention':'Inspection rover')+' · drag to orbit'}</span>`;
}
export function decision(s){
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

function languagePaper(s){
  const a=s.trace.encoder,b=s.trace.counts,h=s.head,i=s.query,j=s.word;
  const scores=s.study[s.mode].scores,review=s.study[s.mode].review;
  const top=a.labels.indexOf(b.label);
  return `<h3>What reached the classifier?</h3><p dir="auto">${clean(s.trace.text)}</p>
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
    <h3>What fails?</h3>
    <p>${s.mode==='mission'?'129 authored English requests · 75 training, 20 validation, 34 test. The Transformer correctly rejected only 3 of 10 required refusals.':'280 authored turns · 168 training, 56 validation, 56 test. The bilingual experiment has its own labels and vocabulary.'} No weights were updated in this lab.</p>
    ${table(['Held-out','Correct','Macro-F1'],[['Word counts',scores.counts.correct+' / '+scores.counts.total,fix(scores.counts.macro_f1)],['Transformer',scores.encoder.correct+' / '+scores.encoder.total,fix(scores.encoder.macro_f1)]])}
    <p>Separate full-request check · ${review.incorrect_admissions} of ${review.required_holds} required holds slipped through. It also withheld ${review.withheld_supported} of ${review.supported} supported requests. This restricted demonstration accepts explicit commands only. Broader read-only questions remain in the story.</p>
    ${s.mode==='mission'?'<p>In four extra practice pairs, adding “do not” changed the Transformer to reject three times. Removing just “not” from those four negative forms changed no top label. The phrase and word positions both matter to this comparison. It cannot establish that the model understands negation.</p>':''}
    <h3>Trace it back</h3>
    <p>NLP Full Lec..pdf, pp. 48–62 and 68 (patterns and tokens), 101–104 (evaluation), 126–130, 143–160 and 169 (vectors, attention and encoder), 265–272 (counts). AIE241 final discussion guide pp. 3–4.</p>
    <p>${link('NLP/main.py#L1286-L1326','Forward pass')} · ${link('NLP/main.py#L1587','Review and comparison')} · ${link('NLP/language-study.json','Numerical study')}</p>`;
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
    <p>On your computer run <code>python DIP/main.py --pipe-image frame.jpg --include-pixels --output my-frame.json</code>. Use <b>Open trace</b> with that JSON file. Keep it private. Raw camera pixels are never sent to this site.</p>`:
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
export const paper=s=>s.kind==='pipe'?pipePaper(s):languagePaper(s);
