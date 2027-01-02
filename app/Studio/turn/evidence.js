'use strict';
// The drawers pause presentation time. The independent lab never edits the story's row.
const ext=(url,label)=>`<a class="extern" href="${url}" target="_blank" rel="noopener noreferrer">${label}${icon('diag')}</a>`;
const over=(txt)=>`<p class="micro-title">${txt}</p>`;
const prose=(title,body)=>`<h3>${title}</h3><p>${body}</p>`;
const calc=(math)=>`<div class="equation" dir="ltr">${math}</div>`;
const table=(head,rows)=>`<div class="numeric"><table><thead><tr>${head.map(n=>`<th scope="col">${n}</th>`).join('')}</tr></thead>
 <tbody>${rows.map(row=>`<tr><th scope="row">${row[0]}</th>${row.slice(1).map(val=>`<td dir="ltr">${val}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

const teamEdition=document.documentElement.dataset.version==='team';
const aboutLabel=()=>teamEdition?tr('Study & files','المذاكرة والملفات'):tr('About','عن التجربة');
function libraryLinks(){
 if(!teamEdition)return '';
 const resources=[
  ['Study-Room.html#understand',tr('Learn it in Egyptian Arabic · 8 lessons','افهم المشروع بالمصري · ٨ دروس')],
  ['Study-Room.html#practice',tr('Rehearse a specific role','اتدرّب على دورك')],
  ['01-Present/AIE231-The-Blind-Turn.pptx',tr('Slides with speaker notes · PPTX','شرائح ونص العرض · PPTX')],
  ['01-Present/The-Blind-Turn-5min.mp4',tr('Full silent presentation · 5 minutes','العرض كله من غير صوت · ٥ دقايق')],
  ['01-Present/AIE231-Backup-55s.mp4',tr('Silent demonstration · 55 seconds','فيديو احتياطي من غير صوت · ٥٥ ثانية')],
  ['03-Rehearse/Khaled-55s.pdf',tr('Closing cue sheet · PDF','ورقة خالد لختام العرض · PDF')],
  ['AIE231-Study.pdf',tr('Report and executed notebook · PDF','التقرير والنوتبوك بالنتائج · PDF')],
  ['AIE231-Submission.zip',tr('Submission only · ZIP','ملفات التسليم بس · ZIP')],
  ['Study-Room.html',tr('Browse all materials','كل الملفات')]
 ];
 return over(tr('Team edition','نسخة التيم'))+`<div class="references">${resources.map(([file,title])=>ext('./'+file,title)).join('')}</div>`;
}
function menuSheet(){
 const entries=chapters().map((name,i)=>btn('show:'+i,`<bdi>${pad(i)}</bdi><strong>${name}</strong>${i>0&&i<7?`<span dir="ltr">${intervals(i-1)}</span>`:''}${icon('go')}`,
    'menu-item',i===S.scene?'aria-current="step"':'')).join('');
 return `<div class="menu-links">${entries}</div><div class="sheet-tools">${btn('timed',icon('clock')+tr('Timed run','تدريب موقّت'),'small-btn')}
 ${btn('lab',icon('lab')+tr('Live model','جرّب النموذج'),'small-btn')}
 ${btn('question',icon('book')+tr('Questions','المناقشة'),'small-btn')}
 ${btn('sources',icon('info')+aboutLabel(),'small-btn')}</div>
 <p class="fine">${tr('Use the arrow keys or swipe to move. M opens chapters, E shows evidence, L opens the model and F toggles full screen.','استخدم الأسهم أو اسحب بإصبعك للتنقّل. افتح أي فصل من هنا، أو اعرض الأرقام من زر الدليل.')}</p>
 <p class="fine">${tr('The five-minute timer advances chapters automatically. It pauses when you open a drawer or leave this tab.','مؤقّت الخمس دقايق بينقلك من فصل للتاني تلقائيًا. هيقف لو فتحت شرح جانبي أو خرجت من التبويب.')}</p>`;
}
function about(){
 return libraryLinks()+over(tr('AIE231 · Neural networks','الشبكات العصبية · AIE231'))+
 prose(tr('What exactly is predicted?','إحنا بنتوقّع إيه؟'),tr(
 'A SCITOS G5 robot followed a wall. Its 24 ultrasonic sensors supplied the UCI readings. We hide each logged action and predict it from the nearest distance in each of four 60° sectors. Our six-wheel Evidence 01 rover illustrates the prediction.',
 'روبوت SCITOS G5 كان ماشي جنب حيطة. الـ٢٤ حسّاس بالموجات فوق الصوتية اللي عليه سجّلوا قراءات بيانات UCI. بنخفي الحركة اللي اتسجّلت ونحاول نتوقّعها من أقرب مسافة في كل واحد من أربع قطاعات، زاوية كل قطاع ٦٠ درجة. بنستخدم عربية المشروع الأصلية Evidence 01 بست عجلات عشان نوضّح التوقّع.'))+
 prose(tr('What runs here?','إيه اللي بيشتغل هنا؟'),tr(
 'Your browser calculates all four scores with fixed weights. The data and calculations are local. Editing a distance creates a hypothetical case with no recorded outcome. This page sends no motor commands.',
 'المتصفح بيحسب درجات الحركات الأربع بأوزان ثابتة على جهازك. أي تعديل بيعمل حالة افتراضية من غير حركة نقيّمها بيها. الصفحة ما بتبعتش أي أوامر للموتور.'))+
 prose(tr('Where the numbers come from','مصدر الأرقام'),tr(
 'Freire, Veloso and Barreto (2009). Wall-Following Robot Navigation Data, UCI. The exhibit includes the test split, seven training examples at 90.4 cm and training row 872. We added zero-based IDs and encoded the four labels as integers.',
 'بيانات تتبّع الحائط من جامعة كاليفورنيا في إرفاين. بنستخدم صفوف الاختبار، وسبع حالات تدريب عند ٩٠٫٤ سم، وصف التدريب ٨٧٢. رقّمنا الصفوف من الصفر وحوّلنا أسماء الحركات لأرقام.'))+
 `<div class="references">
 ${ext('https://doi.org/10.24432/C57C8W','UCI · Freire, Veloso & Barreto (2009)')}
 ${ext('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}
 ${ext('https://github.com/KhaledSucceed/EVIDENCE-AI/tree/59e00076d8bc61c7a2b122801dc839239dadd607/app/NN',tr('Project code, CSV & checkpoint','الكود والبيانات والأوزان'))}
 ${ext('https://github.com/KhaledSucceed/EVIDENCE-AI/blob/59e00076d8bc61c7a2b122801dc839239dadd607/review/history.json',tr('Training history','سجل التدريب'))}
 ${document.documentElement.dataset.version!=='site'?'':`<a class="extern" href="./story.html">${tr('See the original rover journey','رحلة العربية الأصلية')}${icon('go')}</a>
 <a class="extern" href="./story.html#nn">${tr('Explore the team’s other studies','باقي تجارب التيم')}${icon('go')}</a>`}
 </div><p class="fine">${tr('DM Sans, Instrument Serif and Noto Sans Arabic are distributed under the SIL Open Font License. The page, illustration and explanations were developed with OpenAI Codex. External sources require internet.','الخطوط مستخدمة برخصة الخطوط المفتوحة. تصميم الصفحة والرسم والشرح بمساعدة OpenAI Codex. روابط المصادر الخارجية محتاجة إنترنت.')}</p>`;
}
function inputStudy(){
 const options=tr(['Front','Front + left','Without front','All four'],['الأمامي','الأمامي والشمال','بدون الأمامي','الأربعة']);
 return `<details class="paired"><summary>${tr('Could two inputs be enough?','ممكن نكتفي باتجاهين؟')}</summary>
 <p>${tr('We repeated training with different directions available. Replacing a reading by its training mean makes its scaled value zero for both training and validation. We kept the same 12 units, 100 epochs and five paired seeds (42–46). The final test block was excluded.',
 'أعدنا التدريب بمدخلات مختلفة. أي اتجاه استبعدناه ثبّتنا قراءته على متوسط التدريب، يعني صفر بعد التوحيد، في التدريب والتحقّق. استخدمنا ١٢ وحدة و١٠٠ دورة ونفس الخمس بدايات لكل اختيار. التجربة دي ما استخدمتش الاختبار النهائي.')}</p>
 ${table([tr('Inputs','المدخلات'),tr('Val. accuracy','دقّة التحقّق'),tr('Val. loss','الخسارة')],
  ['front','frontLeft','withoutFront','all'].map((label,i)=>{
    const rows=D.study[label];
    const avg=key=>rows.reduce((total,r)=>total+r[key],0)/rows.length;
    return [options[i],pct(avg('accuracy')),fmt(avg('loss'),5)];
  }))}
 <p>${tr('Front and left had higher mean validation accuracy. All four had lower mean cross-entropy. A recorded action can win at 51% or 99%. Both count once, yet the first incurs a much higher loss. Choose the objective before testing on a fresh route.',
 'الأمامي والشمال حقّقوا متوسط دقّة تحقّق أعلى. متوسط الخسارة كان أقل لما استخدمنا الأربعة. لو الحركة الصح كسبت بـ٥١٪ أو ٩٩٪، الاتنين نقطة واحدة في الدقّة، لكن العقوبة أكبر عند ٥١٪. نحدّد الأهم عندنا قبل تجربة مسار جديد.')}</p>

 ${calc('−ln(0.51) ≈ 0.673 &nbsp; · &nbsp; −ln(0.99) ≈ 0.010')}
 </details>`;
}
function validationTrace(){
 const vals=D.curve;
 const peak=Math.max(...vals);
 const valley=Math.min(...vals);
 const x=i=>38+(i-1)*510/99,y=v=>19+(peak-v)*134/(peak-valley);
 const path=vals.map((v,i)=>(i?'L':'M')+x(i+1)+' '+y(v)).join(' ');
 return `<details><summary>${tr('Inspect all 100 epochs','راجع الـ١٠٠ دورة')}</summary>
 <div dir="ltr" class="val-plot">${svg(570,198,`<g fill="none">
 <path stroke="#97c3b876" d="M38 14V165H548"/>
 <path d="${path}" stroke="#95f0c9" stroke-width="2.3" />
 <path id="epochLine" d="M${x(98)} 15V165" stroke="#fcbd8e" stroke-dasharray="5 4"/></g>
 <circle id="epochDot" cx="${x(98)}" cy="${y(valley)}" r="5" fill="#ffb678"/>
 <g class="tick-label"><text x="32" y="190">1</text><text x="284" y="190">50</text><text x="548" y="190" text-anchor="end">100</text><text x="80" y="28">${tr('Validation loss','خسارة التحقّق')}</text></g>`,tr('Validation loss over 100 epochs','الخسارة في كل دورة تحقّق'))}
 <label for="epoch">${tr('Epoch','دورة')} <output id="valLabel" for="epoch">98 · ${fmt(vals[97],6)}</output></label>
 <input id="epoch" type="range" min="1" max="100" value="98" step="1">
 </div>
 <p>${tr('The checkpoint is a copy of the weights at the lowest validation loss. Compare epoch 98 with 100. Moving the marker reviews history without training the model.',
 'احتفظنا بنسخة من الأوزان عند أقل خسارة على التحقّق. قارن الدورة ٩٨ بآخر دورة. المؤشّر بيعرض سجل التدريب من غير ما يغيّر الأوزان.')}</p></details>`;
}
function moveEpoch(n){
 const v=D.curve[n-1],peak=Math.max(...D.curve),x=38+(n-1)*510/99;
 $('epochDot').setAttribute('cx',x);
 $('epochDot').setAttribute('cy',19+(peak-v)*134/(peak-Math.min(...D.curve)));
 $('epochLine').setAttribute('d','M'+x+' 15V165');
 setText('valLabel',n+' · '+fmt(v,6));
}


// The same edit on every held-out row. Use the original labels only for the
// unedited readings. The edited rows do not change the reported test score.
function sensitivity(){
 const bars=M.changes.map((cases,k)=>btn('sector:'+k,`<span>${axes()[k]}</span>
 <span class="range-line" aria-hidden="true"><i style="width:${100*cases.length/Math.max(...M.changes.map(c=>c.length))}%"></i></span>
 <strong>${cases.length}</strong>`,'sector-row',pressed(k===S.sector))).join('');
 return over(tr('One change per row · 1,092 rows','تغيير واحد في كل صف · ١٠٩٢ صف'))+
 prose(tr('Which distance moves the decision most?','أنهي اتجاه غيّر قرارات أكتر؟'),tr(
 'Start with the original test set each time. Subtract one centimetre from a single direction, keep the other three fixed and count changes of winner. Select a direction to inspect its cases.',
 'كل مرة بنبدأ بصفوف الاختبار الأصلية. بنقلّل مسافة واحدة سنتيمتر ونثبّت التلاتة التانيين، وبنعدّ المرّات اللي الحركة الأعلى اتغيّرت فيها. اختار اتجاه وشوف الحالات.'))+
 `<div class="sector-list" id="sectors">${bars}</div>
 <div id="sensitivityRows">${changedExamples()}</div>`+
 `<p class="fine">${tr('This fixed shift tests sensitivity on these records. It cannot tell us whether the edited decisions are correct, whether another direction is dispensable, or how the robot would react on a new route.',
 'دي تجربة حساسية على السجل ده. مافيش إجابة حقيقية للقراءات المعدّلة، والتجربة ما تحسمش نقدر نستغنى عن حسّاس ولا إيه اللي هيحصل على طريق جديد.')}</p>
 <div class="sheet-tools">${btn('question',tr('Take questions','المناقشة'),'small-btn')}${btn('sources',tr('Data & methods','مصدر البيانات')+icon('diag'),'read-more')}</div>`;
}
function changedExamples(){
 const k=S.sector,rows=M.changes[k];
 const n=rows.length;
 const matched=rows.filter(row=>row.match).length;
 const message=n?tr(`${n} predictions changed (${pct(n/M.test.length)}). Before the edit, ${matched} of those ${n} predictions matched the log. Tap either prediction to inspect its four inputs.`,
 `عدد التوقّعات اللي اتغيّرت ${n} من ١٠٩٢ (${pct(n/M.test.length)}). قبل التعديل، ${matched} من الـ${n} طابقوا السجل. دوس على أي توقّع عشان تشوف قراءاته الأربعة.`):
 tr('No winners changed here. The scores can still move. A larger change or a different route could give a different result.',
 'مفيش حركة فائزة اتغيّرت هنا. ده ما يمنعش إن الدرجات تتحرّك. فرق أكبر أو طريق تاني ممكن يغيّر النتيجة.');
 return `<p role="status">${message}</p>`+(n?`<div class="switch-list">
 <div class="switch-head"><span>${tr('Row','صف')}</span><span>${tr('Original prediction','التوقّع الأصلي')}</span><span>${tr('After −1 cm','بعد التعديل')}</span></div>
 ${rows.map(({id,original,edited})=>{
  const label=(m,isEdit)=>btn((isEdit?'traceEdit:':'traceOriginal:')+id,`<span>${turns()[m.winner]}</span><bdi dir="ltr">${pct(m.p[m.winner])}</bdi>`,'trace-case',accessible(tr(`Inspect ${isEdit?'edited':'original'} row ${id} · ${turns()[m.winner]} ${pct(m.p[m.winner])}`,
  `افتح ${isEdit?'تعديل':'أصل'} الصف ${id} · ${turns()[m.winner]} ${pct(m.p[m.winner])}`)));
  return `<div class="switch-case"><strong>${id}</strong>${label(original,false)}${label(edited,true)}</div>`;
 }).join('')}</div>`:'');
}

function insight(){
 const t=S.scene;
 if(t===0)return about();
 if(t===7)return sensitivity();
 const {weights:w,mean,std}=D;
 const x=M.high.x;
 let body='';
 if(t===1){
  body=prose(tr('One number can hide three actions','رقم واحد وراه تلات حركات'),tr(
  'Cover every column except the front. A rule that sees only the current front reading must give an identical answer for all seven records. The most common answer, forward, appears four times.',
  'غطّي كل الأعمدة إلا المسافة اللي قدّام. أي قاعدة بتشوف الرقم ده بس لازم ترد نفس الرد في السبع حالات. أكتر إجابة اتكرّرت كانت «لقدّام» أربع مرات.'))+
  table([tr('Row','صف'),...axes(),tr('Action','الحركة')],D.repeated.map(row=>[row[0],...row.slice(1,5).map(v=>fmt(100*v,1)),turns()[row[5]]]))+
  `<p class="fine">${tr('Distances in centimetres. Each row is a different observation from training.','الأرقام بالسنتيمتر. كل صف لحظة مختلفة من التدريب.')}</p>`+
  calc('7 − 4 = 3')+prose(tr('What would settle it?','نعرف إزاي لو محتاجين الأربعة؟'),tr(
  'Compare retrained models on the same validation rows. These seven observations rule out a perfect front-only rule here. They cannot establish that every other direction is necessary.',
  'ندرب تاني بمدخلات مختلفة ونقارن على نفس بيانات التحقق. السبع صفوف بتثبت إن الأمامي لوحده مش كفاية للكمال هنا. محتاجين تجربة تانية عشان نعرف أثر كل اتجاه.'));
 }else if(t===2){
  body=prose(tr('A negative value means closer than average','القيمة السالبة معناها أقرب من المتوسط'),tr(
   'Convert centimetres to metres. Subtract that direction’s training mean (μ), then divide by its training standard deviation (σ). The new unit is a standard deviation. Zero is an ordinary reading at the training mean.',
   'حوّل السنتيمتر لمتر. اطرح متوسط التدريب للاتجاه ده واقسم على انحرافه المعياري. الصفر بعد التوحيد معناه إن المسافة قدّ المتوسط.'))+
   calc('x = (distance − μ) / σ')+
   table([tr('Axis','الاتجاه'),tr('Metres','متر'),'μ','σ','x'],axes().map((ax,i)=>[ax,fmt(M.front(90).raw[i]),fmt(mean[i],4),fmt(std[i],4),signed(x[i],4)]))+
   prose(tr('Why fit on training rows only?','ليه بنحسبهم من التدريب بس؟'),tr(
    'Using the full dataset lets later readings influence training, even with the labels hidden. The first 3,273 rows set the scale for every future input.',
    'لو حسبنا المتوسط من كل البيانات، هنكون استخدمنا معلومات من الاختبار قبل وقته حتى لو خبّينا الإجابات. أول ٣٢٧٣ صف هما اللي بيحدّدوا المقياس.'))+
   calc('Δx = −0.010 / '+fmt(std[0],6)+' ≈ '+fmt(-.01/std[0],6))+
   `<p>${tr('This is the change the first layer receives when we move the front reading by one centimetre.','ده التغيير اللي بيوصل لأول طبقة لما نقلّل المسافة الأمامية سنتيمتر.')}</p>`;
 }else if(t===3){
  const j=S.unit;
  body=prose(tr('Follow unit ','نتتبّع الوحدة ')+pad(j+1),tr('Multiply each scaled input by its own learned weight. Add the bias and keep only a positive sum.','اضرب كل قيمة موحّدة في الوزن اللي الوحدة اتعلّمته ليها. ضيف الانحياز واحتفظ بالموجب بس.'))+
  table([tr('Input','القراءة'),'x','w','x × w'],axes().map((a,i)=>[a,signed(x[i],4),signed(w[12*i+j],4),signed(x[i]*w[12*i+j],4)]))+
  calc(`b = ${signed(w[48+j],4)}    ReLU(${fmt(M.high.a[j],4)}) = ${fmt(M.high.h[j],4)}`)+
  prose(tr('How much reaches each action?','كل حركة وصلها قدّ إيه؟'),tr('The output layer multiplies this activation by four different weights. Each final score includes all twelve contributions plus that action’s bias.','خرج الوحدة بيتضرب في أربع أوزان مختلفة. درجة كل حركة بتضم مساهمات كل الوحدات وانحياز الحركة.'))+
  table([tr('Action','الحركة'),'w',tr('Unit','المساهمة'),tr('Score','الدرجة')],turns().map((v,k)=>[v,signed(w[60+4*j+k],4),signed(M.contribution(M.high,j,k),4),fmt(M.high.z[k],4)]))+
  calc('pᵢ = exp(zᵢ − max z) / Σⱼ exp(zⱼ − max z)')+
  `<p>${tr('Softmax preserves score order. Forward leads sharp right by 0.984, so its probability is about 2.68 times as large. The model learns 48 + 12 + 48 + 4 = 112 weights and biases.',
  'ترتيب الدرجات ما بيتغيّرش بعد التحويل لاحتمالات. فرق ٠٫٩٨٤ معناه إن احتمال «لقدّام» حوالي ٢٫٦٨ ضعف احتمال اليمين الحاد. الشبكة فيها ١١٢ وزن وانحياز.')}</p>`;
 }else if(t===4){
  const u=D.training;
  body=prose(tr('Why does the gradient have a sign?','ليه إشارة المشتقّة مهمة؟'),tr('Row 872 is from training. Sharp right was recorded, so its target is one. A negative derivative tells us that increasing its raw score locally reduces cross-entropy.','الصف ٨٧٢ من التدريب. الحركة المسجّلة يمين حاد، فالهدف ليها واحد. الإشارة السالبة معناها إن رفع درجتها شوية يقلّل الخسارة.'))+
   calc('L = −ln(p)    ∂L/∂zᵢ = pᵢ − yᵢ')+
   table([tr('Action','الحركة'),'p','y','p − y'],turns().map((v,i)=>[v,fmt(M.before.p[i],5),+(i===2),signed(M.before.p[i]-(i===2?1:0),5)]))+
   prose(tr('From one example to one update','من مثال واحد لتحديث الدفعة'),tr('For the sharp-right bias we average the 64 derivatives. Momentum carries part of the previous velocity. The updated weights affect every output.','بناخد متوسط مشتقّات انحياز اليمين الحاد لـ٦٤ مثال، ونضيف جزء من الزخم السابق. كل المخرجات بتتأثّر بتحديث الأوزان.'))+
   calc(`v = 0.9 × (${fmt(u.velocity,6)}) + (${fmt(u.gradient,6)}) ≈ ${fmt(M.velocity,6)}<br>b ← ${fmt(u.before[110],6)} − 0.02 × (${fmt(M.velocity,6)}) ≈ ${fmt(u.after[110],6)}`)+
   prose(tr('How does learning reach the first layer?','التعلّم بيوصل لأول طبقة إزاي؟'),tr('Backpropagation passes each output derivative through its weight, sums these terms at the hidden unit and applies the ReLU derivative. A negative preactivation blocks the gradient on that path.','الانتشار العكسي بيضرب مشتقّة كل مخرج في وزنه ويجمعهم عند الوحدة. لو المجموع قبل دالة التنشيط سالب، المشتقّة بتقف في المسار ده.'))+
   calc('δₕ = ((p − y) W₂ᵀ) ⊙ 1[a > 0]');
 }else if(t===5){
  body=prose(tr('Why epoch 98?','ليه الدورة ٩٨؟'),tr(
    'We kept file order. The first 3,273 rows train the models, the next 1,091 select by cross-entropy and the last 1,092 measure agreement. Each candidate kept its own best epoch.','حافظنا على ترتيب الملف. أول ٣٢٧٣ صف للتدريب، وبعدهم ١٠٩١ للاختيار بأقل خسارة، وآخر ١٠٩٢ للاختبار. احتفظنا بأحسن دورة لكل تجربة.'))+
   validationTrace()+table([tr('Units','الوحدات'),'LR','L2',tr('Epoch','الدورة'),tr('Val. loss','الخسارة')],D.configurations.map(c=>[c.hidden||tr('Linear','خطّي'),fmt(c.lr),fmt(c.l2),c.epoch,fmt(c.val_loss,6)]))+
   `<p>${tr('The 24-unit run gained two test matches. Switching after seeing that would tune on the test set. The linear model trained for 80 epochs, the others for 100. This comparison covers those fitted models.','تجربة الـ٢٤ وحدة كسبت حالتين في الاختبار. لو غيّرنا الاختيار بعد ما شوفناهم، الاختبار هيبقى جزء من التدريب على الاختيار. الخطّي اتدرّب ٨٠ دورة والباقي ١٠٠.')}</p>`+
   prose(tr('Which mistakes might matter?','أنهي غلطة أخطر؟'),tr('Rows are recorded actions. Columns are predictions. Two recorded sharp turns became forward, including our demonstration.','الصفوف حركات مسجّلة والأعمدة توقّعات. مرتين الروبوت لفّ يمين حاد والشبكة قالت لقدّام، منهم حالة العرض.'))+
   table([tr('Log ↓','السجل ↓'),...turns()],turns().map((v,k)=>[v,...M.confusion[k]]))+
   calc('997 + 77 − 3 = 1,071')+btn('inspect:5064',tr('Compare the two models','قارن النموذجين')+icon('diag'),'row-link');
 }else{
  body=prose(tr('Two scores cross','الدرجتين اتقابلوا فين؟'),tr(
    'Return to row 5064 and hold the other readings fixed. Subtract the sharp-right score from the forward score. A change of sign reverses their order. They are the two leaders throughout this interval.',
    'ارجع للصف ٥٠٦٤ وثبّت باقي القراءات. اطرح درجة اليمين الحاد من درجة «لقدّام». الإشارة بتحدد الترتيب بين الاتنين، وهما أعلى درجتين في الفترة دي.'))+
   table([tr('Front','قدّام'),turns()[0],turns()[2],tr('Gap','الفرق')],[90,89.12,89.11,89].map(v=>{const q=M.front(v).nn;return [v+' cm',fmt(q.z[0],4),fmt(q.z[2],4),signed(q.gap,5)];}))+
   prose(tr('Is unit 2 enough?','الوحدة التانية كفاية؟'),tr('Its front weight is negative. A smaller input lifts the activation by 0.07319 and shrinks the lead by 0.40327. That leaves forward ahead. The remaining paths supply the rest.','وزن الأمامي سالب. لما المدخل بيقلّ، خرج الوحدة بيزيد ٠٫٠٧٣١٩ والفرق بيقلّ ٠٫٤٠٣٢٧. «لقدّام» لسه أعلى. باقي الوحدات بتكمّل الفرق.'))+
   calc(`Δgap₂ = ${fmt(M.delta[1],5)}    Σ Δgap = ${fmt(M.low.gap-M.high.gap,5)}<br>${signed(M.high.gap,5)} − ${fmt(M.high.gap-M.low.gap,5)} ≈ ${fmt(M.low.gap,5)}`)+
   prose(tr('Why is the line straight?','ليه نقدر نرسم خط مستقيم؟'),tr(
    'Each preactivation is affine in this one input. All twelve signs agree at both endpoints, leaving the same ten units active. The two score lines meet near 89.114 cm. This threshold applies to these fixed readings only. Sensor resolution is a separate question.',
    'كل مجموع قبل التنشيط خط مستقيم في المدخل ده. مفيش وحدة غيّرت إشارة مجموعها بين الطرفين، فالعشرة اللي شغّالين فضلوا شغّالين. التعادل قرب ٨٩٫١١٤ سم خاص بالحالة دي، ودقّة الحسّاس الفعلية محتاجة قياس منفصل.'))+
    `<details><summary>${tr('All twelve contributions to the change','تأثير كل وحدة على التغيير')}</summary>${table([tr('Unit','الوحدة'),'h 90','h 89','Δ gap'],M.delta.map((v,i)=>[pad(i+1),fmt(M.high.h[i],4),fmt(M.low.h[i],4),signed(v,5)]))}</details>`;
 }
 return over(chapters()[S.scene])+body+([1,5].includes(t)?inputStudy():'')+`<div class="sheet-tools">${btn('talk',icon('book')+tr('Speaker notes','نص العرض'),'small-btn')}${btn('sources',tr('Data & methods','المصادر')+icon('diag'),'small-btn')}</div>`;
}


function filterList() {
 if(S.filter==='misses')return M.mistakes;
 if(S.filter==='reversals')return M.groups[2];
 if(S.filter==='gains')return M.groups[1];
 return M.test.map(item=>item.id);
}
function rowChoices(){
 const ids=filterList();
 return ids.map(id=>`<option value="${id}"${id===S.lab.id?' selected':''}>${id}</option>`).join('');
}

function labFields() {
 return axes().map((name,k)=>`<div class="field">
  <label for="raw${k}">${name}</label>
  <span class="num" dir="ltr"><input type="number" inputmode="decimal" id="raw${k}" data-input="${k}" min="0.1" max="500" step="0.01" aria-label="${name} (cm)" required value="${fmt(S.lab.raw[k]*100,2)}"><span>cm</span></span>
  <input type="range" data-input="${k}" id="slider${k}" min="0.1" max="500" step=".01" aria-label="${name} (cm)" value="${fmt(S.lab.raw[k]*100,2)}" dir="ltr">
 </div>`).join('');
}
function labResults(m){
 const {nn,linear}=m;
 const paths=nn.h.map((v,i)=>`<div class="stem"><div style="--a:${Math.round(v/Math.max(1,...nn.h)*100)}%"></div><b>${pad(i+1)}</b></div>`).join('');
 return `<div aria-live="polite">${resultLine(m)}</div>
 <div class="bar-set">
 ${turns().map((turn,k)=>`<div class="result-bar ${k===nn.winner?'leads':''}"><span>${turn}</span><div><i style="width:${pct(nn.p[k],6)}"></i></div><bdi>${nn.p[k]<.0001?'&lt;0.01%':pct(nn.p[k])}</bdi></div>`).join('')}
 </div>
 <p class="versus">${tr('Linear baseline','النموذج الخطّي')} <b>${turns()[linear.winner]} · ${isolate(pct(linear.p[linear.winner]))}</b></p>
 <div class="activity" aria-hidden="true" dir="ltr">${paths}</div>
 <p class="fine">${tr(`${nn.h.filter(v=>v>0).length} of 12 units have a positive activation. The bars are scaled to the largest activation in this row.`,
 `${nn.h.filter(v=>v>0).length} من ١٢ وحدة شغّالة. الأعمدة مقارنة بأكبر خرج في الحالة دي.`)}</p>`;
}
function traceTable(){
 const nn=S.lab.nn;
 return table([tr('Unit','الوحدة'),tr('Sum','المجموع'),'ReLU',turns()[0],turns()[2]],
  nn.a.map((a,i)=>[pad(i+1),fmt(a,3),fmt(nn.h[i],3),fmt(M.contribution(nn,i,0),3),fmt(M.contribution(nn,i,2),3)]))+
  table([tr('Action','الحركة'),'z','Softmax'],turns().map((name,k)=>[name,fmt(nn.z[k],4),nn.p[k]<.000001?nn.p[k].toExponential(3):pct(nn.p[k],4)]));
}
function labSheet(){
 return `${S.scene===7?btn('evidence',icon('back')+tr('Compare directions','قارن الاتجاهات'),'read-more back-compare'):''}<div class="lab-select">
 <label>${tr('Test group','مجموعة الاختبار')}
 <select id="filter">${[['all',tr('All 1,092','الكل · ١٠٩٢')],['misses',tr('21 network errors','أخطاء الشبكة · ٢١')],['reversals',tr('3 linear wins','الخطّي فقط · ٣')],['gains',tr('77 network wins','الشبكة فقط · ٧٧')]].map(([k,name])=>`<option value="${k}" ${k===S.filter?'selected':''}>${name}</option>`).join('')}</select></label>
 <label>${tr('Row','الصف')}<select id="record" dir="ltr">${rowChoices()}</select></label>
 <div>${toolbtn('rowBack','back',tr('Previous test row','الصف اللي فات'))}${toolbtn('rowNext','go',tr('Next test row','الصف اللي بعده'))}</div></div>
 <div class="lab-two">
 <div>
  ${over(tr('Four distances','أربع مسافات'))}
  <div id="readings">${labFields()}</div>
  <div class="sheet-tools">
   ${btn('restore',icon('replay')+tr('Restore row','رجّع القياس'),'small-btn')}
   ${btn('decrease',tr('Front −1 cm','قلّل الأمامي ١ سم'),'small-btn')}
  </div>
  <p class="fine" id="inputHelp">${tr('Use 0.1 to 500 cm. Changes are hypothetical. Predictions outside the training range can be unreliable.','اكتب من ٠٫١ لـ٥٠٠ سم. التعديلات افتراضية. توقّعات المسافات خارج نطاق التدريب ممكن تكون غير موثوقة.')}</p>
 </div>
 <div>
  ${over(tr('Network output','نتيجة الشبكة'))}
  <div id="labResult">${labResults(S.lab)}</div>
  <p id="invalid" role="alert" hidden>${tr('Enter each distance in centimetres, from 0.1 to 500 in steps of 0.01.','اكتب كل مسافة بالسنتيمتر من ٠٫١ لـ٥٠٠ بخطوات ٠٫٠١ سم.')}</p>
 </div>
 </div>
 <details id="details"><summary>${tr('Trace this prediction through all 12 units','تتبّع الحسابات جوّه الـ١٢ وحدة')}</summary>
 <p>${tr('The last two columns are contributions to the forward and sharp-right scores. Each total below includes the output bias.','آخر عمودين بيوضّحوا تأثير كل وحدة على «لقدّام» و«يمين حاد». الدرجة النهائية بتشمل انحياز كل مخرج.')}</p>
 <div id="traceTable">${traceTable()}</div></details>
 <div class="sheet-tools">${btn('trialHome',tr('Run the one-centimetre experiment','تجربة السنتيمتر')+icon('go'),'small-btn')}${btn('sources',tr('Data & methods','مصدر البيانات'),'read-more')}</div>`;
}
function refreshLab(valid){
 $('invalid').hidden=valid;
 $('labResult').hidden=!valid;
 $('details').hidden=!valid;
 const less=panel.querySelector('[data-action="decrease"]');
 less.disabled=!valid||S.lab.raw[0]<.011;
 if(!valid)return;
 $('labResult').innerHTML=labResults(S.lab);
 $('traceTable').innerHTML=traceTable();
 for (let i=0;i<4;i++)$('slider'+i).setAttribute('aria-valuetext',fmt(S.lab.raw[i]*100,2)+' cm');
}
function editReading(field) {
 const k=field.dataset.input;
 const target=$(field.type==='range'?'raw'+k:'slider'+k);
 if(field.validity.valid)target.value=field.value;
 const inputs=axes().map((a,i)=>$('raw'+i));
 const valid=inputs.every(f=>f.validity.valid && M.isDistance(f.valueAsNumber/100));
 if(valid)S.lab=M.measure(S.lab.id,inputs.map(f=>Math.round(f.valueAsNumber*100)/10000));
 refreshLab(valid);
}
function loadRecord(id){
 S.lab=M.measure(id);
 $('record').value=String(id);
 $('readings').innerHTML=labFields();refreshLab(true);
}
function filterRows(filter){
 S.filter=filter;
 const rows=filterList();
 $('record').innerHTML=rowChoices();loadRecord(rows.includes(S.lab.id)?S.lab.id:rows[0]);
}
function sheetAction(action,k) {
 if(action==='sector'){
  S.sector=Number(k);setButtons($('sectors'),k);
  $('sensitivityRows').innerHTML=changedExamples();
  return;
 }
 if(action==='traceOriginal'||action==='traceEdit'){
  const row=M.changes[S.sector].find(item=>item.id===Number(k));
  S.lab=M.measure(row.id,action==='traceEdit'?row.raw:null);
  S.filter='all';openPanel('lab');return;
 }
 if(action==='restore')loadRecord(S.lab.id);
 else if(action==='rowNext'||action==='rowBack'){
  const ids=filterList();loadRecord(ids[(ids.indexOf(S.lab.id)+(action==='rowNext'?1:-1)+ids.length)%ids.length]);
 }else if(action==='decrease'){
  const input=$('raw0');
  if(input.valueAsNumber>=1.1){input.value=fmt(input.valueAsNumber-1,2);editReading(input);}
 }else if(action==='trialHome'){S.last=M.front(90);S.nearby=90;show(6);}
 else if(action==='reveal'){S.known=!S.known;paintQ();}
 else if(action==='qnext'||action==='qprev'||action==='q'){
  S.known=false;
  S.question=action==='q'?Number(k):(S.question+(action==='qnext'?1:-1)+bank.length)%bank.length;
  paintQ();
 }
}


// Public stage cues. The full private rehearsal and individual submissions stay separate.
function talks() {
 return [
 [tr('Ask for a guess. Reveal seven real records.','اطلب توقّع واكشف السبع حركات.'),tr(
 'You are following a wall. There are 90.4 centimetres ahead. Which way do you move? Let’s try the same answer seven times. Four times the robot moved forward, twice it turned slightly right, once slightly left. Our best fixed answer still misses three. Now give the network the nearest distance in four directions. How should it compare them?',
 'تخيّل إنك ماشي جنب حيطة وقدّامك ٩٠٫٤ سم. تعمل إيه؟ خلّينا نجرّب نفس الإجابة على سبع لحظات حقيقية. الروبوت كمّل لقدّام أربع مرات، ولفّ يمين خفيف مرّتين وشمال خفيف مرّة. حتى أحسن اختيار ثابت هيغلط تلات مرات. عشان كده ادّينا الشبكة أقرب مسافة في أربع اتجاهات. نقارن بينهم إزاي؟')],
 [tr('Front → Right → Left → Front','الأمامي، اليمين، الشمال، وبعدين الأمامي'),tr(
 'Here is a different moment. We have 90 centimetres ahead. The training average was about one metre twenty-eight. We subtract that average and divide by the standard deviation. Minus 0.61 means closer than usual. The right wall is farther away than the left, yet its scaled value is lower. Each direction has its own average. How do these numbers turn into a decision?',
 'هنشوف لحظة تانية. المسافة قدّام ٩٠ سم. المتوسط في التدريب حوالي متر و٢٨ سم. بنطرح المتوسط ونقسم على الانحراف المعياري. سالب ٠٫٦١ يعني أقرب من المعتاد. اليمين أبعد من الشمال، ومع كده قيمته الموحّدة أقل. كل اتجاه اتقارن بمتوسطه. إزاي الأرقام دي تبقى قرار؟')],
 [tr('Start with 02. Compare 01, then return to 02.','ابدأ بالوحدة ٢، قارنها بواحد وارجع لاتنين.'),tr(
 'Watch unit two. The front reading is below average, and the weight attached to it is negative. Two negatives give a positive contribution. Add the other three products and a bias. The sum is 2.18. ReLU keeps it. Now look at unit one. The sum is negative, so ReLU returns zero. Back to unit two. It adds almost nine to sharp right and subtracts about three from forward. Yet forward wins when we add every unit and the output biases. Softmax gives it nearly 73 percent. Where did these weights come from?',
 'ركّز مع الوحدة التانية. القيمة الأمامية سالبة ووزنها سالب، فحاصل ضربهم موجب. بنجمع مع التلاتة الباقيين ونضيف الانحياز. المجموع ٢٫١٨، ودالة التنشيط بتسيبه. الوحدة الأولى مجموعها سالب فخرجها صفر. نرجع للتانية، بتضيف حوالي تسع درجات لليمين الحاد وبتخصم تلاتة من «لقدّام». لكن بعد جمع كل المساهمات وانحيازات المخرجات، «لقدّام» كسبت بحوالي ٧٣٪. الأوزان دي اتعلّمت إزاي؟')],
 [tr('Guess → Gradient → Batch → Update','الإجابة، المشتقّة، الدفعة، التحديث'),tr(
 'Can a correct answer still teach the network? In training row 872, sharp right barely wins at 26 percent. The loss still sees uncertainty. The derivative for the recorded action is its probability minus one, about minus 0.74. Raising this score would lower the loss here. We average over 64 examples, then add momentum from the previous step. The bias rises. After the entire update, this example’s probability rises slightly. Which version should we keep?',
 'لو الشبكة جاوبت صح، لسه فيه حاجة تتعلمها؟ في صف التدريب ٨٧٢، اليمين الحاد كسب بـ٢٦٪ بس. عشان كده لسه فيه خسارة. مشتقّة درجة الإجابة المسجّلة هي الاحتمال ناقص واحد، حوالي سالب ٠٫٧٤. لو رفعنا الدرجة شوية الخسارة هتقل. بناخد متوسط ٦٤ مثال، ونضيف أثر الخطوة اللي فاتت. الانحياز زاد، وبعد التحديث الكامل الاحتمال زاد شوية. نحتفظ بأنهي نسخة؟')],
 [tr('Highlight 77 wins. Leave the three reversals on screen.','ورّي الـ٧٧ مكسب وسيب التلات خسارات على الشاشة.'),tr(
 'We kept the weights from epoch 98 because validation loss was lowest. Then we tested two models on the same 1,092 rows. The network got 77 cases right that the linear model missed. The reverse happened three times. That gives us 74 extra matches. The network matched 1,071 records, or 98.08 percent. Averages hide individual mistakes. Khaled will show you one that the simpler model got right.',
 'أقل خسارة على بيانات التحقّق كانت في الدورة ٩٨ فاحتفظنا بأوزانها. جرّبنا نموذجين على نفس الـ١٠٩٢ صف. الشبكة أصابت في ٧٧ حالة الخطّي غلط فيها. العكس حصل تلات مرات. ده مكسب صافي ٧٤ حالة. الشبكة طابقت ١٠٧١ صف بدقّة ٩٨٫٠٨٪. المتوسط يخبي تفاصيل. خالد هيورّيكم حالة النموذج الأبسط أصاب فيها.')],
 [tr('Watch the gap → edit → question → reset → new record','فرق الدرجتين، غيّر، اسأل، ارجع، وافتح صف حقيقي'),tr(
 'The record says sharp right. We picked forward at nearly 73 percent. Watch the gap. Before softmax, forward leads by about one point. I’ll reduce only the front distance by one centimetre. Forward drops. Sharp right rises. Their scores cross, and sharp right wins. Did we fix it? We have no recorded answer for this edit. We only know the prediction changed. Reset. The error returns. Different row, same front distance. Now both say sharp right. That match counts. Before deployment, I’d test fresh routes and realistic sensor noise.',
 'السجل بيقول يمين حاد. الشبكة قالت لقدّام بحوالي ٧٣٪. ركّزوا في فرق الدرجتين قبل تحويلهم لاحتمالات. «لقدّام» متقدّمة بنقطة تقريبًا. هنقلّل الأمامي بس سنتيمتر واحد. درجة «لقدّام» نزلت واليمين الحاد زادت لحد ما اليمين كسبت. كده صلّحنا الغلط؟ مفيش حركة مسجّلة للتعديل ده. رجّع الأصل، الغلطة رجعت. دلوقتي صف حقيقي تاني بنفس المسافة الأمامية. الاتنين قالوا يمين حاد. دي تتحسب صح. قبل التشغيل، لازم نختبر مسارات جديدة وتشويش واقعي للحسّاسات.')]
 ];
}
function talkSheet(){
 const k=S.scene-1,[cue,words]=talks()[k];
 return over(`<bdi dir="ltr">${speakers[k]} · ${intervals(k)}</bdi>`)+
 `<h3>${cue}</h3><p class="speech">${words}</p>`+
 (k===5?table([tr('In your turn','وقت دورك'),tr('Manual controls','التشغيل اليدوي')],
   [['00–19 s',tr('Row 5064 · Show the gap','صف ٥٠٦٤ · وضّح الفرق')],['20 s',tr('1 · Try 89 cm','١ · جرّب ٨٩ سم')],['29 s',tr('Pause after the question','اسكت لحظة بعد السؤال')],['38 s',tr('2 · Restore 90 cm','٢ · ارجع لـ٩٠ سم')],['42 s',tr('3 · Load row 5152','٣ · افتح ٥١٥٢')],['46–55 s',tr('End on safe testing','اختم باختبارات الأمان')]]):'')+
 `<p class="fine">${tr('A timed run handles the on-screen steps for you. Using a control takes over that chapter. The next speaker starts on time.','في العرض الموقّت، الخطوات بتحصل تلقائيًا. أي ضغطة في المشهد تديك التحكّم فيه. المتحدّث اللي بعدك بيبدأ في ميعاده.')}</p>
 <div class="sheet-tools">${startButton('runHere',tr('Run from here','ابدأ من هنا'))}${btn('question',tr('Practise questions','اتدرّب على الأسئلة')+icon('diag'),'read-more')}</div>`;
}

const bank=[
 [1,'What does a correct prediction mean?','It matches the action logged at the same instant. Whether that action was safe needs a separate test.','يعني إيه توقّع صح؟','مطابق للحركة اللي اتسجّلت في نفس اللحظة. أمان الحركة نفسها محتاج اختبار منفصل.'],
 [1,'Is this a four-sensor robot?','The robot carried 24 ultrasound sensors. Each of our four inputs is the minimum distance in a 60° sector.','الروبوت فيه أربع حسّاسات؟','فيه ٢٤ حسّاس. كل مدخل من الأربعة هو أقل مسافة في قطاع زاويته ٦٠ درجة.'],
 [1,'Can a front-only threshold solve all seven cases?','It must give one answer to the same front reading. Even the most frequent answer matches only four of seven.','ينفع نحط حدّ للأمامي يحل السبع حالات؟','نفس الرقم هياخد نفس القرار. أكتر حركة اتكررت أربع مرات بس من سبعة.'],
 [2,'Why is the normalized right distance negative?','It is 1.573 m. The average on the right was 1.922 m. A longer raw distance can still fall below its own mean.','ليه قيمة اليمين سالبة؟','المسافة ١٫٥٧٣ متر، ومتوسط اليمين ١٫٩٢٢ متر. بنقارن كل اتجاه بنفسه.'],
 [2,'What is wrong with fitting the scale on all rows?','It lets the test distribution influence training. Fit each mean and deviation on training rows, then reuse both unchanged.','ليه ما نحسبش المتوسط من كل الصفوف؟','ساعتها الاختبار هيأثّر على تجهيز التدريب. بنحسب المتوسط والانحراف من التدريب ونثبّتهم لباقي الصفوف.'],
 [3,'How do you get 112 trainable parameters?','Four times twelve weights and twelve biases, then twelve times four weights and four biases. The frozen input statistics are separate.','حسبتوا الـ١١٢ معامل إزاي؟','٤٨ وزن و١٢ انحياز، وبعدهم ٤٨ وزن و٤ انحيازات. إحصائيات توحيد القياسات منفصلة.'],
 [3,'Why use ReLU?','Two affine layers alone collapse to a single affine map. ReLU changes the active units with the input, letting the decision boundary bend.','ليه استخدمتوا ReLU؟','من غير دالة تنشيط، نقدر ندمج الطبقتين في عملية خطية واحدة مع انحياز. الدالة بتغيّر الوحدات النشطة حسب المدخل فحدود القرار ممكن تتغيّر.'],
 [3,'Does Softmax choose a different winner?','No. Exponentiation preserves order and all scores share a positive denominator. We compare the raw scores to explain the switch.','هل Softmax بتقلب النتيجة؟','لأ. دالة الأس بتحافظ على الترتيب وبنقسم الكل على نفس المقام الموجب. التغيير حصل في الدرجات نفسها.'],
 [4,'Why does a correct prediction produce a gradient?','Accuracy uses the winner. Cross-entropy also rewards probability on the recorded class. Winning at 26% leaves a large loss.','إزاي الإجابة الصح لسه ليها مشتقّة؟','الدقة بتشوف مين كسب. الخسارة بتشوف احتمال الحركة الحقيقية. لما تكسب بـ٢٦٪، لسه الخسارة كبيرة.'],
 [4,'Why probability minus one?','With Softmax and cross-entropy the derivative for each logit is its probability minus its one-hot target. The recorded class has target one.','ليه الاحتمال ناقص واحد؟','مع خسارة التصنيف دي، مشتقة كل درجة هي الاحتمال ناقص الهدف. الحركة المسجّلة هدفها واحد، والباقي صفر.'],
 [4,'Which number actually moved the bias?','The single derivative was −0.73962. The batch average was −0.06622. Adding momentum gave −0.16869. Subtracting 0.02 times this raised the bias.','أنهي رقم حرّك الانحياز؟','مشتقّة المثال سالب ٠٫٧٣٩٦٢. متوسط الدفعة سالب ٠٫٠٦٦٢٢. بعد الزخم سالب ٠٫١٦٨٦٩. طرحنا ٠٫٠٢ مضروبة في الرقم السالب فالانحياز زاد.'],
 [4,'Did the example in the demo train the network?','No. Row 5064 belongs to the test set. The displayed weight update comes from training batch two in the first epoch, including row 872.','هل الشبكة اتدرّبت على حالة الديمو؟','لأ. صف ٥٠٦٤ للاختبار. التحديث من الدفعة التانية في أول دورة تدريب، ومن ضمنها الصف ٨٧٢.'],
 [5,'Why keep epoch 98 instead of the last one?','Validation loss was 0.04255 at epoch 98 and rose by epoch 100. Training continued while a copy preserved the best weights.','ليه محتفظناش بآخر دورة؟','أقل خسارة تحقق كانت ٠٫٠٤٢٥٥ في الدورة ٩٨. التدريب كمّل لحد ١٠٠ بس احتفظنا بنسخة من أحسن أوزان.'],
 [5,'Why not choose the 24-unit model?','It matched two additional test rows, but had worse validation loss. Choosing by the test result would compromise the evaluation.','ليه مش شبكة الـ٢٤ وحدة؟','جابت حالتين زيادة على الاختبار لكن خسارتها في التحقق أعلى. لو اخترنا بالاختبار بنضيّع حياد التقييم.'],
 [5,'Why show a case the linear model won?','It tests what the average hides. Our network recovered 77 cases but lost 3 that the simpler model got right. The net gain is 74.','ليه بتعرضوا حالة الخطّي كسبها؟','عشان نوضح حدود المتوسط. الشبكة كسبت ٧٧ حالة وخسرت ٣ كان الخطّي صح فيهم. الفرق الصافي ٧٤.'],
 [5,'Do all 21 errors matter equally?','We have no safety cost for each error. Two recorded sharp rights became forward. We would assign costs with an operator before choosing a deployment rule.','كل الـ٢١ غلطة بنفس الخطورة؟','مفيش تكلفة أمان محددة لكل نوع. مرتين الروبوت لفّ يمين حاد والشبكة اختارت لقدّام. لازم نحدد تكلفة الأخطاء مع المشغّل قبل التشغيل.'],
 [6,'What exactly crossed?','Forward minus sharp right fell from +0.984 at 90 cm to −0.127 at 89 cm. Those two scores lead throughout this interval.','إيه اللي اتقاطع؟','فرق درجة «لقدّام» واليمين الحاد نزل من موجب ٠٫٩٨٤ لسالب ٠٫١٢٧. دول أعلى حركتين طول المسافة دي.'],
 [6,'Is 89.114 cm a general turning rule?','No. It is the local tie for row 5064 with three readings fixed. Neither sensor resolution nor a global navigation rule follows from it.','مسافة ٨٩٫١١٤ سم قاعدة عامة؟','لأ. ده تعادل خاص بباقي قراءات صف ٥٠٦٤. دقّة الحسّاس وقاعدة اللفّ العامة ما نقدرش نستنتجهم من الحالة دي.'],
 [6,'Does the edited answer count as a correction?','The edit has no measured action. The original stays a miss. The test result stays at 1,071 out of 1,092.','ينفع نعد التعديل إجابة صح؟','مفيش حركة مسجّلة للتعديل. الأصل لسه غلط والنتيجة ثابتة عند ١٠٧١ من ١٠٩٢.'],
 [6,'Why show row 5152?','It is a real, scorable example with the same front distance. All three other readings differ, so we cannot isolate one of them as the cause.','إيه فائدة الصف ٥١٥٢؟','قياس حقيقي ينفع نحاسبه. الأمامي ثابت وباقي التلاتة مختلفين، فمينفعش ننسب القرار لاتجاه واحد منهم.'],
 [6,'Would you let it steer?','A one-centimetre reduction changed 10 of 1,092 predictions. We would test unseen routes, realistic correlated noise and costly errors before controlling a robot.','تسيبها تسوق؟','نقص سنتيمتر غيّر ١٠ توقّعات من ١٠٩٢. الأول نختبر مسارات جديدة وتشويش واقعي وأخطاء مكلفة قبل التحكم في أي روبوت.']
];


function questionBody(){
 const [chapter,en,reply,ar,egyptian]=bank[S.question];
 return `<div class="quiz-title">${tag(isolate(pad(S.question+1)+' / '+bank.length),chapters()[chapter])}
 <label>${tr('Jump to a question','اختار سؤال')}<select id="questionChoice" aria-label="${tr('Question number','رقم السؤال')}">${bank.map((q,i)=>`<option value="${i}" ${i===S.question?'selected':''}>${pad(i+1)} · ${tr(q[1],q[3])}</option>`).join('')}</select></label></div>
 <h3 class="ask">${tr(en,ar)}</h3>
 <div id="reply" aria-live="polite">${S.known?`<p>${tr(reply,egyptian)}</p><details><summary>${tr('بالمصري','In English')}</summary><p dir="${tr('rtl','ltr')}" lang="${tr('ar','en')}">${tr(egyptian,reply)}</p></details>`:`<p class="fine">${tr('Say the answer aloud before revealing it.','جاوب بصوتك الأول وجرب تفتكر الدليل.')}</p>`}</div>
 <div class="quiz-nav">${btn('qprev',icon('back'),'ring-btn',accessible(tr('Previous question','السؤال السابق')))}
 ${btn('reveal',S.known?tr('Hide answer','اخفي الإجابة'):tr('Reveal answer','اظهر الإجابة'),'small-btn main-btn',pressed(S.known))}
 ${btn('qnext',icon('go'),'ring-btn',accessible(tr('Next question','السؤال التالي')))}</div>
 <div class="sheet-tools">${btn('show:'+chapter,tr('Go to this chapter','افتح الجزء ده')+icon('go'),'read-more')}</div>`;
}
function paintQ(){
 const button=document.activeElement.dataset.action;
 const select=document.activeElement.id==='questionChoice';
 $('sheet').innerHTML=questionBody();
 const keep=select?$('questionChoice'):panel.querySelector('[data-action="'+button+'"]');
 if(keep)keep.focus({preventScroll:true});
 panel.scrollTop=0;
}
function sheetFor(id){
 switch(id){
  case 'menu':return [tr('Chapters','الفصول'),menuSheet()];
  case 'talk':return [tr('Speaker notes','نص العرض'),talkSheet()];
  case 'evidence':return [S.scene===7?tr('The sensitivity test','اختبار الحساسية'):canTime()?tr('Show the maths','نفهم الحسابات'):tr('About the study','عن التجربة'),insight()];
  case 'lab':return [tr('Live model','جرّب النموذج'),labSheet()];
  case 'question':return [tr('Questions','المناقشة'),questionBody()];
  default:return [teamEdition?aboutLabel():tr('About the study','عن التجربة'),about()];
 }
}
