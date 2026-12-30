/* Rehearsal prompts, not questions attributed to an examiner. The first prompt
   at each stop is taken directly from the existing scientific notes. */
import {safe} from './seminar-tools.mjs';
import {citations} from './code-window.mjs?v=60';
const S=(line,show,pass,source,code,questions)=>({line,show,pass,source,code,questions});
const records={
 exposure:S('لو الصورة بقت أوضح، هل العربية هتعرف تحدد مكان الماسورة أحسن؟',
 'Ask the room to pick the thin marks by the pipe. Reveal the detail. Identify this target as synthetic before referring to the photo study.',
 'نثبّت المشهد ونغيّر حالة الميّه.','DIP FULL Lec pp. 33–41, 419–425, 461','m1_simulator.py 19–37 · DIP/main.py 1200–1239',[
 ['Where did the 900 inputs come from?','We used 60 SubPipe source images, each with three simulated conditions and five levels. That gives 900 related inputs. The synthetic screen target is separate.'],
 ['Why keep the reference image?','It lets us compare the processed output with the source before simulated degradation. The reference mask and bottom coordinate score the location. We do not feed them into the locator.'],
 ['What is original about this experiment?','We ask whether a gain in image similarity survives a separate location check on the same image. Case 410 gives a counterexample. The contribution is the comparison and diagnosis.']
 ]),
 water:S('نفس البكسل بيتغيّر لما نغيّر حالة الميّه. هقارن القنوات في نفس المكان.',
 'Keep the ring still. Change Blue → Green → Cloudy and read the three channel values. Distinguish a selected preset from automatic estimation.',
 'دلوقتي نصلّح قيمة واحدة ونشوف الفرق.','DIP FULL Lec pp. 332–334, 345–349, 372','m2_water_type.py 15–27, 51 onward · DIP/main.py 1549–1581',[
 ['Can the system infer water type from a new image?','The photo lab asks the operator for a preset. The team project has a separate estimate_water step. A result obtained with a known condition cannot be presented as the accuracy of automatic estimation.'],
 ['Why compare the same position?','Changing both the scene position and the water condition confounds the comparison. Keeping the ring fixed shows the channel change at that coordinate.'],
 ['Why do 600 and 900 both appear?','The fixed correction comparison set aside 20 sources for settings and evaluated 40 × 15 variants. The separate filter study uses all 60 × 15. The denominators overlap.']
 ]),
 gain:S('نختار قناة واحدة. بنضرب القيمة في معامل ونضيف الإزاحة وبنراعي حدود الصورة.',
 'Select Green. Follow one displayed value from input to adjusted output. Move the wipe. Only that pixel enters this point operation.',
 'لو فيه تشويش، محتاجين نبص حوالين البكسل.','DIP FULL Lec pp. 332–334, 345–349, 372, 435–437','DIP/main.py 63–88, 1116–1119 · m3_contrast.py 9, 23',[
 ['Why clip the output?','A channel stored as an unsigned byte must stay in the interval 0 to 255. adjust clips the transformed values before converting back. Saturated pixels can lose distinctions.'],
 ['How does the sharpening branch work?','pipe_prefilter applies Median first. It then uses 1.5 times the clean image minus 0.5 times its Gaussian-smoothed version. This adds half the detail difference and can also amplify unwanted variation.'],
 ['Which channel comes first in the array?','The program stores BGR. Blue is index 0 and red is index 2. The website labels channels by name. Verify against the BGR readout in the lab.']
 ]),
 kernel:S('دلوقتي نفس النقطة هتتأثر بجيرانها. هنراقب لو التنعيم شال تفصيلة مهمة.',
 'Point to the centre of the 3 × 3 patch. Read the weighted sum and divisor, then drag across the same edge.',
 'هنسلّم الصورة لفحص الحواف ونشوف الخط هيروح فين.','DIP FULL Lec pp. 417, 421–425, 432–437, 461','m4_denoise_dehaze.py 6, 14 · DIP/main.py 76–110, 480–532',[
 ['What does the displayed divisor do?','It normalises the displayed weights. If a patch has the same value everywhere, the weighted mean keeps that value. Show the actual nine numbers.'],
 ['When might smoothing hurt?','An edge can be a real change in the scene. Combining its two sides can weaken it. Compare image similarity and location on the same case before drawing a conclusion.'],
 ['How is Median different from a weighted mean?','Median uses the middle of the ordered neighbourhood values. A single extreme value can shift a mean much more. The course prefilter is separate from the displayed colour adjustment.']
 ]),
 relief:S('الخط لسه عند ٣١٩ ونص. اللي اتغيّر إن دلوقتي تحته فراغ. ينفع نتحرّك على أساسه؟',
 'One strip → Two strips → Edges → Mask. At 319.5 px, point into the gap. Ask the room what the line alone can establish.',
 'فاطمة هتختبر المكان نفسه على صورة لها مرجع.','Lab 7 pp. 12–16 · DIP FULL Lec pp. 65–69, 419–431 · Lec10 pp. 17, 28–29','m5_edges_lines.py 8–48 · DIP/main.py 1045–1113',[
 ['What happens if I upload my own image?','Press U. Choose a JPEG or RGB PNG. Inspect M5 edges and the fitted line, then the independent mask. A line, a band or a refusal are all possible. Without a reference we cannot score PSNR, SSIM or position error.'],
 ['Did the synthetic failure explain all 900 misses?','No. Default M5 on the 900 degraded inputs gave no line. There were 886 empty edge maps and 14 with edges but no usable segments. The two-strip probe isolates a different failure when a fit exists.'],
 ['Show me the precise place the gap is created.','Team line 45 collects the accepted endpoints together. Line 48 fits one line to that collection. The separate course check at lines 1064–1065 refuses multiple crossings. It is not a repair to the original fit.']
 ]),
 exceptions:S('الحالة ٤١٠ بقت أحسن في جودة الصورة، بس خطأ المكان عدّى الحد. هنراجع القياسين.',
 'Open case 410. Compare the bottom and middle checks. Contrast 353. Say which input, which method and which reference are being compared.',
 'حتى لو حفظنا النتيجة، لازم نعرف الضغط هيحافظ على إيه.','DIP FULL Lec pp. 65–69, 419–446, 461 · Lec10 pp. 15–17, 28–29','DIP/main.py 1045–1113, 1122–1129, 1366–1422 · m6_segmentation.py 104–150',[
 ['What makes 410 change from pass to miss?','The reference bottom x is 209.7. The estimate moves from 231.5 to 241.5, so error rises from 21.8 to 31.8 px. The rule requires less than 25 px and a middle-row hit. Both middle checks pass.'],
 ['What happened to the 523 missing positions?','The extra attempt recovered 458 readings. Of those, 285 passed and 173 failed. Another 65 still had no reading. With 222 previous passes that gives 507 of 900 on familiar material. A returned value alone is insufficient.'],
 ['How do you select one region?','Starting at the bottom, the check follows four-connected foreground to the middle. More than one crossing, a split or a side touch leads to a hold. Team offline segmentation is a different branch.']
 ]),
 return:S('الحفظ له اختبار لوحده. بنقارن الصورة بعد فك الضغط بنفس الصورة قبل الضغط.',
 'Compare two JPEG settings for one case. Read bytes and image similarity. Return to the target and answer the opening question using 410.',
 'الخلاصة إن وضوح الصورة لوحده مش ضمان لدقة المكان.','DIP FULL Lec pp. 115–129, 136–150, 184, 224–225, 233–241, 461','m7_freq_compress.py 20, 26, 38 · DIP/main.py 111–136, 213–243',[
 ['Where in the pipeline was location checked?','The displayed location test precedes compression. Comparing decoded pixels with pre-compression pixels measures the storage change. It does not re-evaluate location.'],
 ['Name five lecture techniques and their roles.','Gaussian smoothing combines neighbours. Median reduces the influence of isolated extremes. Unsharp masking strengthens detail. Canny identifies edge pixels. Iterative thresholding separates detail groups. Region growing checks connectivity.'],
 ['What should I take away?','A more similar image can still give a worse location. Case 410 makes that concrete. We retain the independent checks and withhold a position when the geometry is ambiguous. Nothing here drives a motor.']
 ]),
 scope:S('هنحرّك كلمة not. هل اللي اتنفى إن الصورة موجودة، ولا إننا نصلّحها؟',
 'Ask whether the operator wants enhancement. Move “not” once. Contrast the new reading with the two predicted labels. Report the paired failure.',
 'بالمصري النفي ممكن يكون جوّه الكلمة نفسها.','NLP Full Lec pp. 34, 265–267, 290, 308–309','NLP/main.py · tokenize, predict, _forward_text, discussion_gate, rb_command 2443–2492',[
 ['Is this spelling correction?','Both sentences are already grammatical. We change which action is forbidden while keeping the same word counts. We also recover requested and forbidden action spans, then check whether a question has evidence.'],
 ['What is the difference between 12/24 and 0/12?','Twelve individual sentences were classified correctly. A complete pair requires both opposite readings to be correct. Neither paired classifier got a complete scope pair.'],
 ['Did the rules solve the learning problem?','The review can withhold requests. It cannot change the raw classifier score or turn a missed pair into a learned success. Show the predictions first.']
 ]),
 pieces:S('في «متتبعش» بنفصل أجزاء الكلمة وبعدين النموذج بيدي لكل جزء دوره.',
 'Switch Whole words → Split forms. Track the two negation pieces around the verb. Contrast the intended and predicted actions.',
 'بعد التقسيم لسه محتاجين نعرف كل كلمة دورها إيه.','NLP Full Lec pp. 34, 48–49, 62, 68, 290–291','NLP/main.py 2050–2103, 2135–2158',[
 ['Could the word list be doing all the work?','The list supplies a task-specific split. Compare whole and split inputs with the same task and evaluation. The contextual method recovered 59 versus 78 complete records out of 84. The split is genuine prior knowledge.'],
 ['How much Egyptian Arabic was tested?','There were 48 Egyptian and 36 English records in the held-out authored task. With splitting the selected method got 45 and 33 complete records respectively. These are controlled examples.'],
 ['What happens on unseen wording?','A form outside the finite list may remain whole. Test an unfamiliar request and inspect the units before the tags. A failed split can remove an entire action from the output.']
 ]),
 context:S('الفعل هنا اتقال مرتين. هنشوف الكلمة اللي قبله والتاج اللي النموذج رجّعه.',
 'Select each occurrence of “inspect”. Read the actual context and the fallback used. Compare with a different tagger without changing the text.',
 'هنشوف الطريقة دي نجحت في كام جملة كاملة.','NLP Full Lec pp. 126–131, 148–152, 157–158, 305–311','NLP/main.py · rb_tag_baselines, rb_tag, rb_fit_encoder, rb_encoder, rb_record',[
 ['What exactly does Bigram use?','It looks up the current unit with the previous predicted tag. If there is no matching entry, it tries the unit by itself, then a default. An earlier tag can influence the next one.'],
 ['Did the contextual table always decide the verb?','No. In the Egyptian example with متتبعش the verb تتبع uses the unigram fallback. Open the word trace. The method name alone does not identify the source of a particular tag.'],
 ['Why keep a weaker attention model?','It gives a measured comparison on the same records. Select a query token and inspect a head. Softmax normalises the scores used to combine values. The largest coefficient alone does not explain the final tag.']
 ]),
 test:S('هنقيس كل المقاطع، وبعدين نسأل هل الجملة كلها صح، خصوصًا لو قلبنا النفي.',
 'Read the exact-record column first. Open one error and show the misplaced role. Compare the exact criterion with span F1.',
 'نجرب كمان على كلام منشور من مصدر مستقل.','NLP Full Lec pp. 101–104, 212–213, 308–311 · Guide p. 4','NLP/main.py 2374–2385, 2392–2442',[
 ['How were data separated?','The authored role task used 681 training, 88 validation and 84 test records. Method selection used validation. Related forms and repeated vocabulary limit how far the test can generalise.'],
 ['How did the methods compare?','With splitting, Unigram matched 29 complete records, Bigram with backoff 78 and the attention encoder 9, out of 84. The result concerns these records and this exact scoring rule.'],
 ['If a live example fails, will you change the test score?','A live trial is separate evidence. Preserve its wording, compare the returned spans with the intended ones, and diagnose the failure. A revised system needs a fresh held-out comparison.']
 ]),
 corpus:S('التجربة دي أوامر إنجليزي منشورة. هنا بنقيس الفعل والحجج بتاعته.',
 'Read the HuRIC line. Compare prediction with the annotated row. Open a mismatch. Identify what was lost in the simplified task.',
 'بعد ما فهمنا الطلب، إيه اللي نقدر نثبته فعلًا؟','NLP Full Lec pp. 34, 101–104, 303–311 · Guide pp. 3–4','NLP/main.py 2105–2134, 2364–2385, 2494–2506',[
 ['Did the contextual method win here too?','No. On 120 test records, Unigram got 84 complete matches, Bigram with backoff 79, and the attention model 53. That reversal is useful when discussing task dependence.'],
 ['Why keep a model selected on validation?','Changing the selection after looking at test results makes the comparison depend on the test set. Report the reversal and keep the preselected method clearly identified.'],
 ['Did you combine both datasets?','No. HuRIC uses 449 training, 87 validation and 120 test examples. Its English action and argument spans have their own evaluation. They cannot validate Egyptian negation.']
 ]),
 evidence:S('الطلب مش دليل. أقدر أعدّ المربعات، لكن لو سألتني فين الشروخ، معنديش قياس يجاوب.',
 'Open the tile scores. Ask Count and then Cracks. Compare the selected field with the permission to answer. Use U only for a new image during questions.',
 'بنرجّع اللي السجل يثبته، ولو المعلومة ناقصة بنوضح ده. الحركة مقفولة.','NLP Full Lec pp. 96–99, 101–104, 252–255, 265–272 · Lab 3 cells 2, 18, 25','NLP/main.py 2443–2492, 2516–2668, 2675–2695',[
 ['What happens with my own image?','Press U and choose one photo. A separate image model supplies 64 scores. Ask Count, verify the values at or above 0.68, then ask Cracks. The language code searches the active record. It has no defect field.'],
 ['Where does the answer come from?','rb_retrieve ranks text descriptions. rb_validate checks the requested field and evidence. rb_answer reads the recorded value. For the stored count question, counts gives 0.5431 similarity. The answer itself is 10 of 64.'],
 ['Does 45/48 mean the system always understands me?','No. It produced 33 correct keys among 36 answerable questions and withheld all 12 unsupported ones. Two answerable questions reached the right first field but were blocked. One retrieved the wrong field. Try the wording about sample 7.']
 ])
};
export {records};

const pad=n=>String(n).padStart(2,'0');
const clock=n=>pad(Math.floor(n/60))+':'+pad(n%60);
const by=id=>document.getElementById(id);
export function mount({body,course,nip,close,chapters,index,speaker,desk,go,jump}){
 const seats=chapters.map((q,i)=>{
   const row=records[q.id],first=chapters.slice(0,i).reduce((a,b)=>a+b.seconds,0);
   return {...row,slot:q.slot,label:desk.lookup(q.slot)||q.short,chapter:q.short,first,time:q.seconds,
     all:[[q.ask||q.question,q.answer],...row.questions]}
 });
 let step=0,selected=index,flipped=false,timer=0,until=0,left=900,elapsed=0;
 const seen=new Set();
 const take=()=>seats[selected];
 body.innerHTML=`<nav id="lineup60" aria-label="Presentation sections">${seats.map((s,i)=>`<button type="button" data-seat="${i}"><span>${clock(s.first)}</span>${safe(s.label)}${nip&&s.slot==='MI-A'?' · '+(i+1)+'/2':''}</button>`).join('')}</nav>
 <div class="talk60">
   <section id="cues60"></section>
   <section id="questionBank60">
    <div class="unit60"><span id="num60"></span><button id="random60" type="button">Another topic ↗</button></div>
    <h3 id="prompt60" aria-live="polite"></h3>
    <div class="choices60"><button class="primary60" id="flip60" type="button" aria-controls="script60">Reveal answer</button>
      <button id="nextQ60" type="button">Next question →</button></div>
    <div id="script60" hidden><p id="spoken60"></p><p id="source60"></p></div>
   </section>
 </div>
 <div class="end60"><span id="seen60"></span>
  <div class="compact60">${nip?'':`<button type="button" id="practice60" title="Optional 15 minute discussion practice. The five-minute talk stays paused.">Practise 15:00</button>
    <button type="button" id="rewind60" hidden>Reset</button>`}
   <button type="button" id="new60">${nip?"Test a claim ↗":"Try a photo ↑"}</button></div></div>`;
 const timerButton=by('practice60');
 function stop(){clearInterval(timer);timer=0}
 function tick(){
   if(timer)left=Math.max(0,Math.ceil((until-performance.now())/1000));
   timerButton.textContent=!left?'Time up':(timer?'Pause ':left===900?'Practise ':'Resume ')+clock(left);
   if(!left){stop();timerButton.disabled=true}
 }
 if(timerButton){
  timerButton.onclick=()=>{
   if(timer){tick();stop()}else{until=performance.now()+left*1000;timer=setInterval(tick,250);by('rewind60').hidden=false}
   tick()
  };
  by('rewind60').onclick=()=>{stop();left=900;timerButton.disabled=false;tick();by('rewind60').hidden=true};
 }
 const flip=by('flip60'),cue=by('cues60'),seenLabel=by('seen60');
 function reveal(open){
   flipped=open;
   flip.setAttribute('aria-expanded',String(open));by('script60').hidden=!open;
   flip.textContent=open?'Hide answer':'Reveal answer';
   if(open)seen.add(selected+'-'+step);
   seenLabel.textContent=`${seen.size} / ${seats.length*4} practice answers opened · Slides paused`;
   if(open&&by('script60').getBoundingClientRect().bottom>innerHeight-8)by('script60').scrollIntoView({block:'nearest'})
 }
 function draw(refresh=true){
  const s=take(),[q,a]=s.all[step],next=seats[selected+1];
  if(refresh){
   for(const el of body.querySelectorAll('[data-seat]'))el.setAttribute('aria-pressed',String(Number(el.dataset.seat)===selected));
   cue.innerHTML=`<p class="label60">${safe(s.label)} · ${clock(s.first)}–${clock(s.first+s.time)} / 05:00</p>
    <h3>${safe(s.chapter)}</h3><p class="arabic60" lang="ar-EG" dir="rtl">${safe(s.line)}</p><p class="read60">${safe(s.show)}</p>
    <div class="handoff60"><span>${!next?'Close the talk':next.slot===s.slot?'Continue · Egyptian example':'Pass to '+safe(next.label)}</span>
     <p lang="ar-EG" dir="rtl">${safe(s.pass)}</p></div><button type="button" id="return60">Go to this section →</button>`;
   by('return60').onclick=()=>{const dest=selected;close();go(dest)}
  }
  by('num60').textContent=`Practice question ${step+1} / 4`;
  by('prompt60').textContent=q;by('spoken60').textContent=a;
  by('source60').innerHTML=`${safe(s.source)}<br>${safe(s.code)}<br>`;
  citations(by('source60'),nip?'NLP':'DIP',selected);
  reveal(false)
 }
 for(const b of body.querySelectorAll('[data-seat]'))b.onclick=()=>{step=0;selected=Number(b.dataset.seat);draw()};
 flip.onclick=()=>reveal(!flipped);
 by('nextQ60').onclick=()=>{step=(step+1)%4;draw(false);by('prompt60').scrollIntoView({block:'nearest'})};
 by('random60').onclick=()=>{
    let pool=seats.flatMap((_,i)=>i===selected?[]:[0,1,2,3].map(j=>[i,j]));
    const fresh=pool.filter(([i,j])=>!seen.has(i+'-'+j));if(fresh.length)pool=fresh;
    [selected,step]=pool[Math.floor(Math.random()*pool.length)];draw();
    by('prompt60').scrollIntoView({block:'nearest'})
 };
 by('new60').onclick=jump;
 draw();
 return stop
}
