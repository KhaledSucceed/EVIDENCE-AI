/* The final lens belongs to the current discussion. The earlier label classifier
   and quality chart stay reachable through the explicitly labelled archive. */
import {read} from './replay-bank.mjs';
const origin='https://github.com/KhaledSucceed/EVIDENCE-AI/blob/49d91b842e0a8cb518433be46a367ee115376895/';
const url='DIP/paired/results.json',seal='186d7e5c2975ac3a567f9c668df7443bd72f8ff8babe298247fbc004840ae3b2';
const fmt=(v,d=1)=>v.toFixed(d);
export async function conclusion61(){
 // The common reader retries interrupted transfers and times out stalled
 // reads. Never discard a valid closing record while bytes are arriving.
 const file=await read('app/'+url,seal);
 const card=JSON.parse(new TextDecoder().decode(file)).records[410];
 if(card?.id!==410||!card.raw.both||card.corrected.both)throw Error('The closing pair is unavailable.');
 const before=Math.abs(card.raw.x-card.truth),after=Math.abs(card.corrected.x-card.truth);
 const quality=[card.raw.quality,card.corrected.quality];
 return (base,context,question,tiles)=>{
    const {api,o}=context;
    const trace=api.active(17),veto=base.i===33,selected=veto?2:o.review;
    const observed=trace.actual!=null,label=observed?'UCI row '+trace.record_index:'Edited input';
    const chance=Math.max(...trace.probabilities),correct=observed&&trace.actual===trace.predicted;
    const verified=!!question.answer;
    const choice=question.key==='frame.count'?'Tile count':question.key==='frame.peak'?'Peak tile':'Cracks';
    const field=question.key==='frame.count'?tiles.flagged+' / '+tiles.scores.flat().length:question.key==='frame.peak'?'Peak · R'+tiles.peak[0]+' C'+tiles.peak[1]:'Withheld';
    const short=label+' · '+trace.predicted+' · '+fmt(chance*100,2)+'%';
    const hand=observed?correct?'matches the recorded turn':'disagrees with the recorded turn':'has no recorded label';
    const position=fmt(before)+' → '+fmt(after)+' px';
    const signal=[
      {caption:'Bottom error',value:position,tip:'Case 410 · misses after enhancement',held:true,pair:card},
      {caption:trace.predicted.replaceAll('-',' '),value:fmt(chance*100,2)+'%',tip:label,ratio:chance},
      {caption:choice,value:field,tip:verified?'One stored field':'No defect labels',held:!verified}
    ][selected];
    const quote='“'+question.text+'”';
    const intro=verified?'The answer belongs to the benchmark photograph. Changing the question can change what we report. It cannot give the rover permission to move.':
      'The request mentioned cracks. The photograph only gave us pipe scores. If we count the highlighted squares as defects, what are we really reporting?';
    const copy=veto?intro:[
      'Both image scores went up. The lower mark moved outside the green band. On frame 410, the original estimate was closer to the pipe.',
      'The distance model '+hand+'. A steering class describes one set of distances. It cannot tell us whether the pipe is damaged.',
      verified?'We can report this one field. The photo, the sensor row and the words came from separate experiments. A person still has to review the evidence.':
        'A command tells us what to inspect. It supplies no evidence of damage. We withhold that finding and keep the rover still.'
    ][selected];
    const value=veto?quote:[position+' · bottom error, limit < 25 px',short,question.answer||quote+' · no record'][selected];
    const options=['Pipe','Turn','Words'].map((x,i)=>'<option value="'+i+'" '+(o.review===i?'selected':'')+'>'+x+'</option>').join('');
    const run='<button class="primary" data-lab61="mission">Run a review ↗</button>';
    const controls=veto?'<button data-do="gate">Change question</button><button class="primary" data-do="next">Return to the pipe →</button>':
      '<select aria-label="Review record" data-key="review">'+options+'</select>'+run+'<button data-do="compare" title="Earlier comparison records">Archive</button>';
    const rows=[
       ['Water simulation','Case 410 · group 28 · '+card.water+' '+card.level+' · 640 × 360'],
       ['Lens','Top shows the original estimate. Below is the enhanced one. The green band spans 25 pixels on either side of the reference. Equality fails. Image strips, when available, are the same 100 × 31 crop on both.'],
       ['Raw → enhanced',quality.map(x=>fmt(x[1],2)+' dB / '+fmt(x[2],4)+' SSIM').join(' → ')],
       ['Reference x',card.truth+' px'],['Estimated x',card.raw.x+' → '+card.corrected.x+' px'],
       ['Bottom error',position+' · must be below 25 px'],['Middle row','Both readings fall in the mask.'],
       [label,trace.raw.join(' / ')+' m'],['Predicted',short],['Measured label',trace.actual||'None for an edit'],
       ['Question about a different image',question.text],['Recorded response',question.answer||question.reason],
       ['Evidence',question.source||'No matching field'],['Scope','Separate experiments. Neither study operated hardware.']
    ];
    return {...base,title:veto?(verified?'What can*we keep?':'Count tiles*or cracks?'):
       ['The clearer*miss.','Trust the*turn?','Write only*what we saw.'][selected],
       chapter:veto?'Review   /   The question':'Epilogue   /   The inspection',value,copy,rows,controls,currentStudy:true,
       caption:'Separate inputs  ·  simulated review  ·  motors off',talk:true,afterword:signal,
       provenance:'Paired image 410 · UCI navigation · recorded benchmark photo',
       topic:{title:'What the three experiments establish',course:'Operator'},
       refs:'DIP Lec10.pdf pp. 7–9, 15–17, 28–29. DIP FULL Lec..pdf pp. 419–431. N.N. Full Lec..pdf pp. 1122, 1159–1162. NLP Full Lec..pdf pp. 96–104, 265–272. Lab 3, cells 2 and 25.',
       links:[['Case 410',origin+url],['Sensor model',origin+'NN/main.py'],['Recorded readings',origin+'review/seminar.json'],['Question answering',origin+'NLP/main.py#L2589-L2697']],
       qa:['Were these observations made together on the rover?', 'No. Each course has its own input and evaluation. The final review connects the evidence on a screen. A request cannot create a missing measurement.'],
       evidence:'review/seminar.json',
       data:{kind:'review',choice:selected,pair:card,distances:trace,question,separate_inputs:true,human_confirmed:false,motor_output:false}}
 }
}
