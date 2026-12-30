import {study61,readback61} from './language61.mjs';
// Speaker cues for the existing course camera. Numbers are retrieved by the
// same verified readers used by PipeFollow and Try text. No roster is needed.
import {escape as esc} from '../core/route.mjs';
import {recoveryStudy,colourStudy,compareRGB,pairedStudy,evaluatePair} from './field-data.mjs?v=51';
import {makeInstrument} from './talk-optics.mjs';
const project='https://github.com/KhaledSucceed/EVIDENCE-AI/blob/49d91b842e0a8cb518433be46a367ee115376895/';
const source='https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/';
const py=(path,range)=>[path+' · '+range.replace('-L','–'),project+path+'#L'+range];
const original=(path,range)=>[path+' · '+range.replace('-L','–'),source+path+'#L'+range];
const score=q=>q.label+' '+(Math.max(...q.probabilities)*100).toFixed(2)+'%';
const cue=(chapter,title,copy,value,choices,data,refs,links,rows,qa)=>({chapter,title,copy,value,choices,data,refs,links,rows,qa});
const talkTitles=['Water & noise','Water colour','Sharpening','Denoising','Edges & lines','Segmentation','Compression'];
const exam=[
 ['Why only 60 sources?','Fifteen versions share each photograph. A new water setting does not create an independent scene. The simulator makes test inputs. This course demonstration uses measured image operations. The separate team implementation also includes trained components.'],
 ['Why can the type be wrong?','An RGB mean loses spatial layout. It includes background as well as pipe. Of 300 blue variants, 171 were closer to a green reference. This comparison scores only the water type.'],
 ['Why is the blur subtracted?','Subtracting a blurred copy leaves the local difference. Adding half that difference changes the two sides of the edge in opposite directions. The measured branch applies the median first.'],
 ['Does filtering always help?','Case 3 passes both checks before filtering. The combined median and sharpening branch splits that region. That comparison cannot isolate a dehazing effect.'],
 ['Can we follow every strong edge?','The two-strip example puts the original fit in the gap. The course measurement uses a connected band and keeps Canny as a diagnostic. The two methods have separate outputs.'],
 ['When is a reading correct?','The rounded middle position must be on the held-out mask. The absolute bottom error must be strictly below 25 pixels. Both checks are applied after measurement. A hold misses both.'],
 ['What did we compress?','The team example quantizes 8 × 8 DCT coefficients and reconstructs a gray block. Its storage ratio concerns compressed coefficient bytes. It cannot measure pipe detection or the size of a JPEG file.']
];
const reference=[
 'DIP_Lec5.pdf pp. 7, 10 · Gaussian noise. The simulator settings are team choices.',
 'DIP FULL Lec..pdf p. 372 · DIP Lec10.pdf p. 35 · RGB and colour distance.',
 'DIP Lec8.pdf pp. 18–21 · Unsharp masking.',
 'DIP_Lec5.pdf pp. 36–38 · Median filtering.',
 'DIP Lec7.pdf pp. 12, 15–19, 33–36 · Lab 7 slide 16 · DIP Lec10.pdf pp. 15–17, 28–29.',
 'DIP Lec10.pdf pp. 7–9, 15–17, 28–29 · DIP FULL Lec..pdf pp. 419–431.',
 'DIP Lec9 (1).pdf pp. 60–62 · DIP Lec11.pdf pp. 21–24 · Spectrum, DCT and quantization.'
];
function imageStep(s,n,j,i){
 const {study,colour}=s;
 const rows=study.records,r=study.recovery;
 const make=(title,copy,value,choices,draw,links,details)=>cue('M'+n+' / '+talkTitles[n-1],title,copy,value,choices,draw,reference[n-1],links,details,exam[n-1]);
 if(n===1){
    const items=rows.slice(0,15).map(row=>({water:row.water,level:row.level,rgb:colour.water.records[row.id].rgb}));
    const id=3+5*j,f=items[id];
    return make('One photo.*Fifteen tests.','Can a rover still locate the pipe when the water changes? Each dot is a measured mean colour. Select a water type to view the same source at level 0.8.',
      r.sources+' sources × 3 types × 5 levels = '+rows.length+' variants',['Blue','Green','Cloudy'],
      {kind:'water',id,items},[original('m1_simulator.py','19-L35'),['Water measurements',project+'DIP/water-study.json']],
      [['Source','First source · 15 variants · quality development group'],['Selected type',f.water],['Level',f.level],['Mean RGB',f.rgb.map(x=>x.toFixed(2)).join(' · ')],['Added noise','Gaussian · simulator input'],['Split','Keep the variants of each photograph together.']])
 }
 if(n===2){
    const id=[3,5][j],row=rows[id],z=colour.water.records[id];
    const {comparisons,closest}=compareRGB(z.rgb,colour.refs),best=comparisons[0];
    return make('Which water*looks closest?',z.match?'The whole frame is reduced to three means. Case 3 is blue at 0.8. The closest training colour is blue at 1.0. We score type alone.':'Case 5 was generated as green. The closest mean is blue. Where the colours occurred has been lost.',
      'Case '+id+' · '+row.water+' → '+closest+'   /   '+colour.water.matches+' of '+rows.length+' agree',['Case 3','Case 5'],
      {kind:'colour',id,rgb:z.rgb,closest,best,water:row.water},[original('m2_water_type.py','15-L20'),original('m2_water_type.py','51-L59'),py('DIP/main.py','1549-L1605')],
      [['RGB',z.rgb.map(x=>x.toFixed(2)).join(' · ')],['Nearest group',closest+' '+best.level],['Distance',best.distance.toFixed(3)],['References','191 training originals per condition'],['Scope','Mean-colour comparison only. The full team estimator has separate features.']])
 }
 // The 9 × 9 synthetic step below is reproduced in check.py on the actual
 // median + unsharp branch. Channels have identical values.
 if(n===3){
    const clean=[96,96,96,96,160,160,160,160,160],blur=[96,96,100,116,140,156,160,160,160];
    const sharp=clean.map((x,k)=>x+.5*(x-blur[k]));
    const k=j?3:4;
    return make(i===3?'Find the*change.':'Sharpen the*boundary.',
      i===3?'Take a row through a synthetic edge. Compare the cleaned signal with a blurred copy. On which side is the difference negative?':'Add half the difference back. The bright side gets brighter and the dark side gets darker. This alone cannot identify the pipe.',
      i===3?clean[k]+' − '+blur[k]+' = '+(clean[k]-blur[k])+'   /   before sharpening':clean[k]+' + 0.5 × ('+clean[k]+' − '+blur[k]+') = '+sharp[k],
      ['Bright side','Dark side'],{kind:'edge',k,clean,blur,sharp,compare:i===4},[original('m3_contrast.py','23-L25'),py('DIP/main.py','1116-L1119')],
      [['Example','Synthetic 9 × 9 frame · left four columns 96, right five 160. M4 median precedes M3.'],['Column',k],['After median',clean.join(' ')],['5 × 5 Gaussian blur',blur.join(' ')],['Sharpened',sharp.join(' ')],['Limit','This calculation is separate from the 900 image outcomes.']])
 }
 if(n===4){
    const patch=[96,160,160,96,j?0:255,160,96,160,160],sorted=[...patch].sort((a,b)=>a-b);
    return make('One noisy*pixel.','Before sharpening, the median filter orders nine values. Switch the centre from a bright spot to a dark one. Check the fifth value both times.',
      patch[4]+' → '+sorted[4]+'   /   3 × 3 median',['Bright spot','Dark spot'],
      {kind:'patch',patch,sorted},[original('m4_denoise_dehaze.py','6-L8'),py('DIP/main.py','1116-L1119')],
      [['Source','Centre of the synthetic step used for M3'],['Input',patch.join(' · ')],['Ordered',sorted.join(' · ')],['Median',sorted[4]],['Processing order','M4 median → M3 unsharp mask. No separate dehazing score.']])
 }
 if(n===5&&j<2){
    const f=study.fixtures[j?'center':'two'],d=f.reading;
    return make(j?'One visible*band.':'A line in*empty water.',
      j?'A synthetic strip crosses both rows once. Its centre is reported at the same column on both rows. Compare the two-strip case.':'Two synthetic strips produced a single line in the gap. The edge map shows contrast. A separate region check withholds a position when a row crosses both strips.',
      'Original fit '+f.original_x+'   /   Region check '+(d.x??'hold'),['Two strips','One strip','Case 3'],
      {kind:'strips',spans:d.rows[0].spans,fit:f.original_x,x:d.x},[original('m5_edges_lines.py','8-L20'),original('m5_edges_lines.py','23-L48'),original('main.py','41-L50'),py('DIP/main.py','1045-L1113')],
      [['Input','Synthetic fixture, outside the 900 variants'],['Canny pixels',d.canny_pixels],['Intervals',d.rows[0].spans.map(x=>x.join('–')).join(' and ')],['Centre from mask',d.x??'Withheld'],['Boundary','In the team pipeline, M5 displays the edges. M6 finds the position. This separate M5 example tests the line fit.']])
 }
 if(n===5||n===6){
    const id=n===5?3:[44,225,3][j],z=r.records[id],bounds=z.attempts.at(-1).bounds;
    const status=id===44?'No reading':id===225?'Both checks fail':'Both checks pass';
    const summary={kind:'cross',id,bounds,mid:z.mid,x:z.x,middle:z.middle,bottom:z.bottom,attempts:z.attempts.map(a=>a.reason)};
    return make(id===44?'When to*withhold.':id===225?'A plausible*mistake.':'Measure*two rows.',
      id===44?'Case 44 failed twice. The first region touched an edge. The next split into separate spans. We keep both coordinates empty.':'Case '+id+' · '+(id===225?'One connected region gave us two positions, yet both missed their references. A reading can be wrong.':'The centre of each measured span is halfway between its ends. The held-out mask only enters later, when we score the result.'),
      n===5?'y 180 → x '+z.mid+'   /   y 359 → x '+z.x:r.prior_holds.readings+' restored · '+r.prior_holds.both+' pass both · '+r.after.held+' held',
      n===5?['Two strips','One strip','Case 3']:['44 · Hold','225 · Miss','3 · Pass'],summary,
      [py('DIP/main.py','1045-L1081'),py('DIP/main.py','1321-L1402'),py('DIP/main.py','1122-L1129'),original(n===5?'m5_edges_lines.py':'m6_segmentation.py',n===5?'8-L20':'135-L150')],
      [['Variant',id+' · '+status],['Recovery',summary.attempts.join(' → ')],['Four neighbours','One spanning component, one interval per measured row, no clipped crossing.'],
       ['Middle',bounds?bounds[0].join(' to ')+' → '+z.mid:'Withheld'],['Bottom',bounds?bounds[1].join(' to ')+' → '+z.x:'Withheld'],['Before',r.before.readings+' readings · '+r.before.both+' passed both'],['After',r.after.readings+' readings · '+r.after.both+' passed both'],['Scope','Same 900 variants of 60 source photos. This is a regression check.']])
 }
 // Constant grayscale block, Q[0,0] = 16 at quality 50. The two recorded
 // controls have distinct losses. No implementation of a new codec here.
 const [level,dc,stored,decoded]=[[133,40,2,132],[128,0,0,128],[132,32,2,132]][j];
 return make('What gets*lost?','A uniform 8 × 8 gray block leaves only its first DCT coefficient available to change. After quantization, two different inputs can reconstruct to the same gray.',
    'Input '+level+'   /   DCT '+dc+'   /   Decoded '+decoded,['133','128','132'],{kind:'block',level,dc,stored,decoded},
    [original('m7_freq_compress.py','20-L23'),original('m7_freq_compress.py','38-L53')],
    [['Synthetic block','8 × 8 pixels · all '+level],['Subtract 128',level-128],['First coefficient',dc],['Divisor at quality 50',16],['Rounded coefficient',stored],['Reconstruction',decoded],['Conclusion','Separate compression exercise. Of the 900 pipe variants, 507 pass both position checks. No motor is controlled.']])
}
function languageStep(source,j,i){
 const id=['P0-negative','P0-affirmative','MC012-negative'][j];
 const ex=source.study.examples[id],tr=evaluatePair(ex.text,source),old=tr.raw.archived,z=tr.raw.paired_encoder;
 const choices=['Negative','Positive','Error'];
 const refs='NLP Full Lec..pdf pp. 48–62, 101–104, 126–130, 143–161, 169, 212–213, 265–272. Discussion guide pp. 3–4.';
 const links=[py('NLP/main.py','1294-L1334'),py('NLP/main.py','1906-L1914'),py('NLP/main.py','1633-L1661'),['Paired evaluation',project+'NLP/negation/evaluation.json']];
 const details=[['Input',ex.text],['Source',ex.split+' · '+id],['Target',ex.expected],['Training word IDs',z.indices.join(' · ')],['Original',score(old)],['Refit control',score(tr.raw.original_training)],['Paired',score(z)],['Paired counts',score(tr.counts)],['Review',tr.decision.status+' · '+tr.decision.reason],['Physical output','None']];
 if(i===24){
    const weights=z.attention[0][0],hot=weights.indexOf(Math.max(...weights));
    return cue('AIE241 / Attention','Where does*it look?','“'+ex.text+'” The first word queries every position. Select a different request and compare the first head before the output layer.',
      z.words[0]+' → '+z.words[hot]+'   /   '+(100*weights[hot]).toFixed(2)+'% attention',choices,
      {kind:'attention',id,words:z.words,weights,hot},refs,links,
      [['Head 1',weights.map(x=>x.toFixed(4)).join(' · ')],['Model','One encoder layer, four heads, width 96. The first contextual word supplies five class scores.'],...details],
      ['Is this the chance of rejection?','No. This row distributes attention over the input positions. The output probabilities are a separate distribution over five labels.'])
 }
 const raw=[old,z,tr.counts].map(q=>({label:q.label,p:Math.max(...q.probabilities)}));
 return cue('AIE241 / Before rules',j===2?'A real*mistake.':'Did it learn*“not”?','“'+ex.text+'” '+(j===2?'The paired model suggests enhancement. Review catches “never”. The prediction still counts as an error.':j===1?'All three choose navigation. The operator still has to review a suggestion. No physical action follows.':'Keep the words fixed. The original predicts navigation. The paired model rejects the request before review.'),
    'Paired · '+score(z)+'   /   '+tr.decision.status,choices,
    {kind:'verdict',id,raw,expected:ex.expected,review:tr.decision.status},refs,links,
    [...details,['Extra challenge','24 authored inspection pairs, 48 sentences. Raw correct totals are 21 original, 37 paired, 43 paired counts.'],['Limit','Paired encoder rejected 22 of 24 negatives. It got both sides right in 14 pairs. No claim about unseen speakers.']],
    ['Why is this more than a refusal rule?','The two raw predictions are computed before discussion_gate. Both the training examples and the training vocabulary change. The counts baseline wins overall on this challenge.'])
}
export async function loadTalk(course){
 // The full camera uses the same inputs, instrument builders and case selection as each course.
 if(!course){
   const closing=new URLSearchParams(location.search).get('baseline')==='1'?null:
     import('./afterword61.mjs').then(m=>m.conclusion61()).catch(()=>null);
   const [image,language,finale]=await Promise.all([loadTalk('CSE281'),loadTalk('AIE241'),closing]);
   return {primer:language.primer,adapt(base,slot,context){
       if(base.i>=2&&base.i<=7)return {...image.adapt(base,slot),number:base.number};
       if(base.i>=18&&base.i<=32)return language.adapt(base,slot);
       if(base.i>=33&&!base.bands&&language.last){
         if(finale)return finale(base,context,...language.last());
         return {...base,chapter:'Earlier study · current image record unavailable',
           copy:'The paired record did not load. The earlier study below uses different inputs. Retry to close with the current question.'}
       }
       if(base.bands&&language.last)return {...base,chapter:'Earlier study  /  '+base.chapter};
       return base
   },reset(){image.reset();language.reset()}}
 }
 const dip=course==='CSE281';
 let inputs;
 const earlier=new URLSearchParams(location.search).get('baseline')==='1';
 if(dip){
   const [study,colour]=await Promise.all([recoveryStudy(),colourStudy()]);
   inputs={study,colour}
 }else inputs=earlier?await pairedStudy('mission'):await study61();
 const options=new Map();
 function adapt(base,slot){
   if(!dip&&earlier&&![24,31].includes(base.i))return base;
   if(dip&&!slot.startsWith('DIP-'))return base;
   const part=dip?Number(slot.slice(-2)):0,key=dip?slot:base.i;
   const j=options.get(key)??(!dip&&!earlier&&[22,23,25,26,29].includes(base.i)?1:0);
   const item=dip?imageStep(inputs,part,j,base.i):earlier?languageStep(inputs,j,base.i):readback61(inputs,j,base.i,options.get('query'));
   let controls=item.choices.map((x,k)=>'<button data-do="talk'+k+'" aria-pressed="'+(k===j)+'">'+esc(x)+'</button>').join('');
   if(dip){
     if([5,6].includes(part))item.rows.push(['Team pipeline','In process_image, M5 shows the edges. M6 uses detect_pipe_ml to return the position and mask. Our 900 variants test a separate two-row measurement.']);
     if(!item.links.some(([,url])=>url.includes('/main.py#L41-L50')))item.links.push(original('main.py','20-L58'));
     if(part===6)item.links.push(original('m6_segmentation.py','50-L56'));
     if(part===7)item.links.push(original('m8_steering.py','10-L23'))
   }
   if(item.currentStudy){
      if(item.data.form==='attention'){
       const {tokens,query}=item.data;
       controls+='<select aria-label="Query word in the attention head" data-key="query61">'+tokens.map((x,k)=>'<option value="'+k+'"'+(k===query?' selected':'')+'>Query '+(k+1)+' · '+esc(x)+'</option>').join('')+'</select>';
      }
      if(base.i===32||base.i===30)controls+='<button data-lab61="inspect">Test a claim ↗</button>';
     if(base.i===27)controls+='<button data-lab61="diagnostic">Test probes ↗</button>';
     return {...base,...item,controls,number:base.number,evidence:'review/seminar.json',notes:[],talk:true,
       topic:{title:item.title.replace('*',' '),course:'NLP'},data:{...item.data,motor_output:false},
       instrument:{build:makeInstrument,data:item.data},
       selectQuery(k){
         if(item.data.form!=='attention'||!Number.isInteger(k)||!item.data.tokens[k])return;
         options.set('query',k);if(j===2)options.set(key,0)
       },
       choose(k){
         if(!item.choices[k])return;
         if(item.data.form==='attention'&&k===2)options.set('query',0);
         options.set(key,k)
       }}
   }
   const {kind}=item.data;
   const synthetic=['edge','patch','strips','block'].includes(kind);
   const evidence=dip?(synthetic?'DIP/README.md':(part<=2?'DIP/water-study.json':'DIP/pipe-recovery.json')):'NLP/negation/evaluation.json';
   const provenance=dip?(synthetic?'Synthetic course example':'SubPipe · simulated water · quality development group · separate locator replay'):'Authored English · inspection · '+(j===2?'challenge':'practice');
   if(dip&&!synthetic&&!document.documentElement.hasAttribute('data-static60')&&location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)){
      controls+='<button data-lab61="field" data-archive61="'+item.data.id+'">Inspect '+item.data.id+' ↗</button>';
    }
    const caption=dip?(part===7?'Separate compression example · no motor output':synthetic?'Synthetic demonstration · outside the 900 variants':part<=2?'Simulated water · source 1 of 60':'Selected region · bottom error must be under 25 px'):'Raw class scores · separate review · no motor output';
   return {...base,...item,controls,number:dip?'M'+part+' / 07':base.number,evidence,caption,provenance,notes:[],talk:true,
       topic:{title:item.title.replace('*',' '),course:dip?'DIP':'NLP'},data:{...item.data,motor_output:false},
       instrument:{build:makeInstrument,data:item.data},choose(k){if(item.choices[k])options.set(key,k)}}
 }
 // Compile the same materials used in the talk. No additional inference,
 // network traffic, saved selection changes or artificial observations.
 const primer=dip||earlier?null:{
   build:makeInstrument,
   at(i){return {build:makeInstrument,data:readback61(inputs,0,i).data}}
 };
 return {adapt,primer,reset(){options.clear()},last:dip||earlier?null:()=>{
    const at=options.get(32)??0;
    return [inputs.questions.atto.counts[[2,0,1][at]],inputs.review.tile]
 }}
}
export function talkPaper(f,practice){
 const [question,answer]=f.qa;
 return '<h2 id="sheetTitle">'+esc(f.topic.title)+'</h2><div class="eyebrow">'+esc(f.provenance)+'</div>'+
   '<details id="practice"'+(practice?' open':'')+'><summary>'+esc(question)+'</summary><p>'+esc(answer)+'</p></details>'+
   '<p class="reading">'+esc(f.copy)+'</p><p>'+esc(f.refs)+'</p><dl>'+
   f.rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+
   '</dl><h3>Trace the calculation</h3><div class="tools">'+f.links.map(([label,url])=>'<a href="'+esc(url)+'" rel="noopener noreferrer" target="_blank">'+esc(label)+' ↗</a>').join('')+
   '</div><h3>Inspect this selection</h3><div class="tools"><button data-do="export">Download JSON</button><button data-do="reset">Restore baseline</button></div>'+
   '<details id="raw"><summary>Show the underlying values</summary><pre></pre></details><p class="meta">Software demonstration only. The screen credit indicates a speaking part.</p>'
}
