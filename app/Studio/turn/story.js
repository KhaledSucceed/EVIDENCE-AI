'use strict';
const $ = id => document.getElementById(id);
const M = TurnModel, D = TURN_DATA;
const S = {
  ar:false, scene:0, guess:-1, axis:0, unit:1, learn:0, subset:0, sector:0,
  last:M.front(90), nearby:90, question:0, known:false, lab:M.front(90), filter:'all'
};
const tr = (english,arabic) => S.ar ? arabic : english;
const pct = (v,digits=2)=> (100*v).toFixed(digits)+'%';
const fmt = (v,n=3)=> v.toFixed(n).replace('-','−');
const signed = (v,n=3)=> (v>0?'+':'')+fmt(v,n);
const pad = n=>String(n).padStart(2,'0');
const clock = sec=>Math.floor(sec/60)+':'+pad(sec%60);
const isolate = text=>`<bdi dir="ltr">${text}</bdi>`;
const range = (n,fn)=>Array.from({length:n},(_,k)=>fn(k)).join('');
const turns = ()=>tr(['Forward','Slight right','Sharp right','Slight left'],['لقدّام','يمين خفيف','يمين حاد','شمال خفيف']);
const axes = ()=>tr(['Front','Left','Right','Rear'],['قدّام','شمال','يمين','ورا']);
const arrows = ['M12 21V3M4 11L12 3L20 11', 'M6 20V16Q6 12 10 9L19 3M10 3H19V12','M4 21V13Q4 9 8 9H21M15 3L21 9L15 15','M18 20V16Q18 12 14 9L5 3M14 3H5V12'];
const chapters = ()=>tr(['Opening','The readings','Scaling','The network','Learning','The test','One centimetre','Conclusion'],
                         ['البداية','القراءات','توحيد القيم','الشبكة','التعلّم','الاختبار','سنتيمتر واحد','الخلاصة']);
const route = ['opening','readings','scaling','network','training','test','turn','conclusion'];
const speakers = ['Fatma','Mahmoud','Omar','Noor','Speaker 5','Khaled'];
const starts = [0,40,80,140,195,245,300];
const intervals = i=>clock(starts[i])+'–'+clock(starts[i+1]);
const icon = key=>{
 const line = {
  go:'M4 12H20M13 5L20 12 13 19',back:'M20 12H4M11 5L4 12 11 19',
  diag:'M5 19L19 5M5 5H19V19',index:'M4 5h16M4 12h16M4 19h16',
  fullscreen:'M8 3H3V8M16 3H21V8M3 16V21H8M21 16V21H16',
  shrink:'M3 8H8V3M21 8H16V3M8 21V16H3M16 21V16H21',
  close:'M5 5L19 19M19 5L5 19',plus:'M12 4V20M4 12H20',pause:'M9 6V18M15 6V18',
  play:'M7 4.5L19 12 7 19.5Z', replay:'M4 9a8.5 8.5 0 1 1 .3 7M4 3V9H10',
  clock:'M12 8V13L15 15M9 2H15M19 5L21 7M12 5a8.1 8.1 0 1 0 .01 0',
  lab:'M2 12H6L9 4L14 20L17 12H22', info:'M12 11V17M12 7.5V7M12 2.5a9.5 9.5 0 1 0 .01 0',
  grid:'M4 4H10V10H4ZM14 4H20V10H14ZM4 14H10V20H4ZM14 14H20V20H14Z',
  check:'M4 13L9 18L20 6',book:'M3 5Q7 3 12 6Q17 3 21 5V19Q17 17 12 20Q7 17 3 19ZM12 6V20',
  sliders:'M2 7H7M11 7H22M2 17H13M17 17H22M9 5a2 2 0 1 1 -.01 0M15 15a2 2 0 1 1 -.01 0'
 };
 return `<svg class="ic i-${key}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true"><path d="${line[key]}"/></svg>`;
};
const btn = (act,text,cn='',attr='')=>`<button type="button" data-action="${act}" class="${cn}" ${attr}>${text}</button>`;
const pressed = v=>`aria-pressed="${!!v}"`;
const accessible = s=>`title="${s}" aria-label="${s}"`;
const toolbtn = (act,key,title,cn='')=>btn(act,icon(key),'icon-btn '+cn,accessible(title));
const evidenceLink = ()=>btn('evidence',icon('plus')+tr('Show the maths','ورّيني الحسابات'),'read-more');
const arrowTag = k=>`<i class="direction" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="${arrows[k]}"/></svg></i>`;
const tag = (a,b)=>`<p class="tag">${a}<i></i>${b}</p>`;
const startButton = (act,text)=>btn(act,`<span>${text}</span>${icon('go')}`,'primary');
const svg = (w,h,content,label='',cls='')=>`<svg viewBox="0 0 ${w} ${h}" dir="ltr" class="diagram ${cls}" xmlns="http://www.w3.org/2000/svg" ${label?'role="img" aria-label="'+label+'"':'aria-hidden="true"'}>${content}</svg>`;

function ringMarks(cx,cy,r,count=120) {
 return range(count,i=>`<path transform="rotate(${i*360/count} ${cx} ${cy})" d="M${cx} ${cy-r}v${i%10===0?13:i%5===0?8:4}" />`);
}
function orbital() {
 const circles=[358,411,480,551,659].map((r,k)=>`<circle cx="500" cy="680" r="${r}" opacity="${[.38,.82,.33,.24,.19][k]}" ${k===2?'stroke-dasharray="2 10"':''}/>`).join('');
 return svg(1000,1000,`<defs>
  <linearGradient id="trails" x2="0.8" y2="0.9"><stop stop-color="#30ebbc" stop-opacity="0"/><stop offset=".7" stop-color="#89ffdc"/><stop offset="1" stop-color="#89ffdc" stop-opacity="0"/></linearGradient>
  <radialGradient id="sonar"><stop stop-color="#4cffe2" stop-opacity="0"/><stop offset=".8" stop-color="#55ffec" stop-opacity=".015"/><stop offset="1" stop-color="#75ffd6" stop-opacity=".35"/></radialGradient>
 </defs>
 <g fill="none" transform="translate(0 326.4) scale(1 .52)">
  <g stroke="#acf6db" stroke-width="1.5" opacity=".36">${circles}</g>
  <g class="orbit-rotate" stroke="#92fae2" stroke-width="1.5" opacity=".55">${ringMarks(500,680,428,144)}</g>
  <g stroke="#92fae2" stroke-width="2" opacity=".8">
   <path d="M171 920A407 407 0 0 0 503 1087" /><path d="M870 510A407 407 0 0 1 853 883" />
  </g>
  <g class="orbit-rotate" fill="url(#sonar)"><path d="M500 680L94 680A406 406 0 0 1 445 278Z"/></g>
  <g class="line-run" stroke="url(#trails)" stroke-width="4"><path d="M-70 1570L500 680 995 -100" /></g>
  <g stroke="#b6f6df" stroke-width="1.3" stroke-dasharray="8 14" opacity=".42"><path d="M-58 1577L1014 -101"/><path d="M-156 270L1250 1147"/></g>
  <circle class="ring-out" cx="500" cy="680" r="368" stroke="#82ffdf" stroke-width="2"/>
 </g>`,'','orbit');
}
function cover() {
 return `<div class="landing">
  <div class="landing-type">
   <div class="stamp"><span class="signal"></span>${tr('An interactive experiment','تجربة تفاعلية')}<i></i><bdi dir="ltr">05:00</bdi></div>
   <h1 class="display">${tr('The blind<br><em>turn<span>.</span></em>','اللفّة<br><em>العمياء<span>.</span></em>')}</h1>
   <p class="deck">${tr('A robot turned sharply right. Our network chose forward. Could one centimetre change its mind?','الروبوت لفّ يمين حاد، والشبكة توقّعت إنّه هيكمّل لقدّام. هل سنتيمتر واحد يقدر يغيّر قرارها؟')}</p>
   <div class="cover-actions">${startButton('next',tr('Begin the story','ابدأ الحكاية'))}
    ${btn('show:6',icon('lab')+tr('Try the live demo','جرّب الديمو'),'text-action')}</div>
  </div>
  <div class="instrument">
   <div class="aura"></div><div class="ground-shadow"></div>${orbital()}
   <div class="body-layer"><div class="robot" aria-hidden="true"></div></div>
   <div class="rover-control no-swipe" role="slider" tabindex="0"
    aria-label="${tr('Rotate the six-wheel Evidence 01 rover','لفّ عربية إيفيدنس ٠١ ذات الست عجلات')}"
    aria-valuemin="0" aria-valuemax="350" aria-valuenow="0" aria-valuetext="0°"></div>
   <div class="robot-callout r1" aria-hidden="true"><i></i><span>EVIDENCE &nbsp;/&nbsp; 01</span></div>
   <div class="robot-callout r2" aria-hidden="true"><i></i><span id="rotateHint">${tr('Drag to rotate','اسحب للتدوير')}</span></div>
  </div>
 </div>`;
}
function brief(title,copy,body,link=true){
 return `<div class="copy">${tag(isolate(pad(S.scene)+' / 06'),chapters()[S.scene])}<h1>${title}</h1><p class="deck">${copy}</p>${body}${link?evidenceLink():''}</div>`;
}
function lead(a,b,classes=''){
 return `<div class="spread ${classes}">${a}<div class="art">${b}</div></div>`;
}
function caption(top,body) {
 return `<div class="answer"><b>${top}</b><p>${body}</p></div>`;
}
function turnOptions() {
 return range(4,k=>btn('guess:'+k,arrowTag(k)+turns()[k],'pick',pressed(S.guess===k)));
}
function readingArt() {
 const hits=D.repeated.filter(r=>r[5]===S.guess).length;
 const reveal=S.guess>=0;
 const dirs=['M294 300L294 55m-11 11 11-11 11 11','M294 300Q294 175 464 109m-4 17 4-17-17-4','M294 300V228Q294 177 355 177H527m-11-11 11 11-11 11','M294 300Q294 175 124 109m4 17-4-17 17-4'];
 const paths=dirs.map((d,i)=>`<path d="${d}" stroke="${S.guess===i?'#ffb777':reveal&&i!==2?'#9ef9d6':'#57857b'}" stroke-width="${S.guess===i?4:2}" ${i===2&&reveal?'stroke-dasharray="5 8"':''}/>`).join('');
 const labels=[[294,33],[471,89],[528,155],[115,89]];
 const svgText=labels.map(([x,y],i)=>`<text x="${x}" y="${y}" text-anchor="middle" class="diagram-label" fill="${S.guess===i?'#ffbc86':'#d9ebe1'}">${turns()[i]}</text>`).join('');
 return `<div class="read-visual"><div class="choice-plan">${svg(588,390,`<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#89ffdf" opacity=".16"><circle cx="294" cy="284" r="98"/><circle cx="294" cy="284" r="115" stroke-dasharray="4 12"/><path d="M120 284H467M294 69V389"/></g>${paths}</g>${svgText}`)}
  <div class="plan"></div></div>
  <div class="row-track" dir="ltr">${D.repeated.map(([id,,,,,k])=>`<div class="observation ${!reveal?'':k===S.guess?'hit':'miss'}"><span>${reveal?arrowTag(k):'?'}</span><small>${id}</small></div>`).join('')}</div>
  <div class="art-legend" role="status">${reveal?tr(`${hits} of 7 recorded actions match your guess.`,`اختيارك طابق ${hits} من ٧ حركات مسجّلة.`):tr('Seven training records · Front distance held at 90.4 cm','سبع لحظات من التدريب بنفس المسافة الأمامية ٩٠٫٤ سم')}</div>
  </div>`;
}
function readings() {
 return lead(brief(tr('Same distance.<br><em>Which way?</em>','نفس المسافة.<br><em>هنلفّ فين؟</em>'),
  tr('A wall-following robot has 90.4 cm ahead. Pick one move for all seven moments with that reading.','الروبوت ماشي جنب حيطة وقدّامه ٩٠٫٤ سم. اختار حركة واحدة للسبع لحظات اللي اتسجّلت فيها نفس المسافة.'),
  `<div class="choices" id="choices">${turnOptions()}</div><div id="reason">${guessVerdict()}</div>`),readingArt(),'readings');
}
function guessVerdict() {
 return S.guess<0?`<p class="hint">${tr('Choose to reveal what the robot did.','اختار عشان تشوف الروبوت عمل إيه.')}</p>`:
  caption(tr('Even the best fixed choice misses three.','أحسن اختيار ثابت هيغلط تلات مرات.'),
   tr('Four forward, two slight right, one slight left. What changes if we also use left, right and rear?','أربع مرات لقدّام، اتنين يمين خفيف وواحدة شمال خفيف. إيه اللي يحصل لو ضفنا الشمال واليمين وورا؟'));
}


function scaling() {
 const left=brief(tr('Can a distance <br>be <em>negative?</em>','المسافة تطلع <br><em>بالسالب؟</em>'),
 tr('A new case. At 90 cm the front wall is closer than usual. Compare each reading with its own training average.','دي حالة تانية. عند ٩٠ سم، الحيطة أقرب من المعتاد قدّام. قارن كل اتجاه بمتوسطه في التدريب.'),
 `<div class="sensor-grid" id="sensors">${M.front(90).raw.map((v,k)=>btn('axis:'+k,`<span>${axes()[k]}</span>${isolate(fmt(v*100,1)+' cm')}`,'sensor',pressed(S.axis===k))).join('')}</div>
 <div id="scaleRule" aria-live="polite">${scaleRule()}</div>`);
 return lead(left,scaleArt(),'scaling');
}
function scaleRule(){
 const v=M.front(90),k=S.axis,x=v.nn.x[k];
 return `<div class="fraction" dir="ltr"><div><span>${fmt(v.raw[k])} − ${fmt(D.mean[k])}</span><span>${fmt(D.std[k])}</span></div>≈ <b>${signed(x)}</b></div>
 <p class="hint">${tr(`${axes()[k]} is ${fmt(Math.abs(x),2)} standard deviations ${x<0?'below':'above'} its own mean.`,
  `قراءة ${axes()[k]} ${x<0?'أقل':'أعلى'} من متوسطها بمقدار ${isolate(fmt(Math.abs(x),2))} من الانحراف المعياري.`)}</p>`;
}
function scaleArt() {
 const current=M.front(90), k=S.axis;
 // Clockwise sectors, with the robot's front at the top. Radii depict recorded minima.
 const angles=[0,-90,90,180];
 const wedges=current.raw.map((v,i)=>{
  const r=102+v*51, r2=102+D.mean[i]*51;
  const section=(v)=>`M ${-v*.5} ${-v*.8660254} A ${v} ${v} 0 0 1 ${v*.5} ${-v*.8660254}`;
  return `<g transform="translate(300 270) rotate(${angles[i]})" class="sector ${i===k?'selected':''}">
   <path d="${section(r)} L0 0Z" fill="url(#${i===k?'activeArc':'passiveArc'})" stroke="none"/>
   <path d="${section(r2)}" stroke="#c6e0d6" stroke-dasharray="5 6" opacity=".64"/>
   <path d="${section(r)}" stroke-width="3"/>
   <path d="M0 -87V${-r}" stroke-dasharray="3 4" stroke-width="2"/>
   <circle cy="${-r}" r="5" fill="currentColor"/>
   </g>`;
 }).join('');
 const points=[[300,35],[51,261],[551,261],[300,492]];
 const names=points.map(([x,y],i)=>`<g fill="${i===k?'#ffb477':'#d8e9dc'}" text-anchor="middle"><text class="diagram-label" x="${x}" y="${y}">${axes()[i]}</text><text class="value" x="${x}" y="${y+25}">${fmt(current.raw[i]*100,1)} cm</text></g>`).join('');
 return `<div class="sonar">${svg(600,540,`<defs>
 <radialGradient id="activeArc" cx="50%" cy="100%" r="100%"><stop offset=".35" stop-color="#ffd392" stop-opacity="0"/><stop offset="1" stop-color="#ffad68" stop-opacity=".32"/></radialGradient>
 <radialGradient id="passiveArc" cx="50%" cy="100%" r="100%"><stop offset="0" stop-color="#7ff4c3" stop-opacity="0"/><stop offset="1" stop-color="#7ff4c3" stop-opacity=".16"/></radialGradient>
 </defs><g fill="none" stroke="#a3e9db" stroke-opacity=".32"><circle cx="300" cy="270" r="109"/>${ringMarks(300,270,129,72)}</g>${wedges}${names}`)}<div class="plan"></div></div>
 <div class="art-legend legend-scale"><span>${tr('Measured','القياس')}</span><span>${tr('Training mean','متوسط التدريب')}</span><bdi>${tr('Row','صف')} 5064</bdi></div>`;
}
function updateScale() {
 setButtons($('sensors'),S.axis);
 $('scaleRule').innerHTML=scaleRule();main.querySelector('.art').innerHTML=scaleArt();
}

function networkDiagram() {
 const nn=M.high;
 const paths=[];
 for(let unit=0;unit<12;unit++){
  const y=(unit+.5)*40;
  for(let k=0;k<4;k++){
   const a=60+120*k;
   const active=unit===S.unit;
   const style=active?nn.h[unit]?'lit':'off':'faint';
   const part=M.contribution(nn,unit,k);
   paths.push(`<path d="M56 ${a} C160 ${a} 141 ${y} 243 ${y}" class="${style}"/>
    <path d="M257 ${y} C351 ${y} 343 ${a} 451 ${a}" class="${style} ${part<0?'minus':''}"/>`);
  }
 }
 const ins=axes().map((name,i)=>`<div class="net-input" style="top:${(i+.5)*25}%"><span>${name}</span><b>${signed(nn.x[i])}</b></div>`).join('');
 const buttons=nn.a.map((a,k)=>btn('unit:'+k,pad(k+1),'neuron '+(a>0?'active':'asleep'),`style="top:${(k+.5)/12*100}%" ${pressed(S.unit===k)} ${accessible(tr('Hidden unit ','وحدة رقم ')+(k+1))}`)).join('');
 const outs=turns().map((name,i)=>`<div class="net-output ${nn.winner===i?'winner':''}" style="top:${(i+.5)*25}%"><span>${name}</span><b>${nn.p[i]<.0001?'&lt;0.01%':pct(nn.p[i])}</b></div>`).join('');
 return `<div class="net-caption" dir="ltr"><span>${tr('4 inputs','٤ مدخلات')}</span><span>12 ReLU</span><span>${tr('4 actions','٤ حركات')}</span></div>
 <div class="net" dir="ltr">
  ${svg(600,480,`<g stroke="currentColor" fill="none">${paths.join('')}</g>`,'','wires').replace('<svg ','<svg preserveAspectRatio="none" ')}
  ${ins}<div id="units">${buttons}</div>${outs}
 </div><div class="art-legend">${tr('Pick a numbered unit to trace its contribution.','اختار وحدة برقمها عشان تتبّع تأثيرها.')}</div>`;
}
function unitResult() {
 const nn=M.high,j=S.unit,h=nn.h[j];
 return `<div class="unit-head"><b>${tr('Unit ','الوحدة ')}${pad(j+1)}</b> ${isolate(`ReLU(${fmt(nn.a[j])}) = ${fmt(h)}`)}</div>
  <div class="scores"><div><span>${tr('Action','الحركة')}</span><span>${tr('This unit','الوحدة دي')}</span><span>${tr('Total score','المجموع')}</span></div>
  ${[0,2].map(k=>`<div><span>${turns()[k]}</span><bdi dir="ltr" class="${M.contribution(nn,j,k)<0?'gold':'mint'}">${signed(M.contribution(nn,j,k))}</bdi><bdi dir="ltr">${fmt(nn.z[k])}</bdi></div>`).join('')}</div>
  <p class="hint">${h===0?tr('The sum was negative. ReLU sets it to zero, so this unit adds nothing.','المجموع سالب. الدالة خلّته صفر، فالوحدة دي ما أثّرتش على الدرجات.'):
   M.contribution(nn,j,0)<M.contribution(nn,j,2)?tr('This unit favours sharp right. Forward still wins after adding all contributions and biases.','الوحدة دي بترجّح اليمين الحاد. بعد جمع كل المساهمات والانحيازات، «لقدّام» كسبت.'):
   tr('This unit favours forward. Each action combines all twelve contributions and its own bias.','الوحدة دي بترجّح «لقدّام». كل حركة بتجمع مساهمات الـ١٢ وحدة وانحيازها.')}</p>`;
}
function network(){
 return lead(brief(tr('One unit.<br><em>Four scores.</em>','وحدة واحدة.<br><em>أربع درجات.</em>'),
 tr('Each hidden unit combines the four readings. Its output reaches each action through a different weight.','كل وحدة بتجمع القراءات الأربع بعد ضربها في الأوزان. خرجها بيروح لكل حركة بوزن مختلف.'),
 `<div id="unitResult" aria-live="polite">${unitResult()}</div>`),networkDiagram(),'network');
}
function updateNetwork(){
 $('unitResult').innerHTML=unitResult();
 const art=main.querySelector('.art'), wasFocused=!!document.activeElement.closest('#units');
 art.innerHTML=networkDiagram();
 if(wasFocused)art.querySelector('[aria-pressed=true]').focus({preventScroll:true});
}

function trainingSteps() {
 const u=D.training, q=M.before.p[2];
 return [
  [tr('One guess','مثال واحد'),`−ln(${fmt(q,5)}) ≈ ${fmt(-Math.log(q))}`,
    tr('Sharp right barely wins. The loss still penalizes the small probability given to the recorded action.','اليمين الحاد كسب بفارق صغير. الخسارة لسه كبيرة لأن احتمال الحركة المسجّلة قليل.')],
  [tr('Gradient','المشتقة'),`${fmt(q,5)} − 1 = ${fmt(q-1,5)}`,
    tr('This derivative is negative. Raising the sharp-right score a little would lower this example’s loss.','المشتقة سالبة. لو زوّدنا درجة اليمين الحاد شوية، خسارة المثال ده هتقلّ.')],
  [tr('Batch','الدفعة'),`${fmt(u.gradient,5)} + 0.9 × (${fmt(u.velocity,5)})`,
    tr(`Average all 64 bias gradients, then add momentum. The new velocity is ${fmt(M.velocity,5)}.`,
      `خد متوسط مشتقات الانحياز للـ٦٤ مثال وضيف أثر الخطوة اللي فاتت. الزخم الجديد ${isolate(fmt(M.velocity,5))}.`)],
  [tr('Update','التحديث'),`${fmt(u.before[110],5)} → ${fmt(u.after[110],5)}`,
    tr('Subtract 0.02 times the velocity. The bias rises. The full update nudges this probability up to 26.13%.','بنطرح ٠٫٠٢ مضروبة في الزخم. الانحياز زاد، وبعد تحديث كل المعاملات الاحتمال بقى ٢٦٫١٣٪.')]
 ];
}
function trainExample(){
 const steps=trainingSteps(),s=steps[S.learn];
 return `<div class="stage-switch">${steps.map(([name],i)=>btn('learn:'+i,name,'step',pressed(i===S.learn))).join('')}</div>
 <div class="learn-desc" aria-live="polite"><div class="formula" dir="ltr">${s[1]}</div><p class="hint">${s[2]}</p></div>`;
}
function trainingArt() {
 const next=S.learn===3,before=M.before.p,now=next?M.after.p:before;
 return `<div class="loss-plot">
 <div class="plot-label">${tr('Probability of the recorded action','احتمال الحركة المسجّلة')}<bdi dir="ltr">${tr('Row','صف')} 872</bdi></div>
 <div class="large-value" dir="ltr">${fmt(100*now[2],2)}<i>%</i></div>
 <div class="distribution" dir="ltr">${now.map((v,k)=>`<div class="portion p${k}" style="width:${v*100}%" aria-hidden="true">${arrowTag(k)}</div>`).join('')}</div>
 <div class="distribution-words" dir="ltr">${now.map((v,k)=>`<span class="${k===2?'mint':''}">${turns()[k]}<b>${pct(v)}</b></span>`).join('')}</div>
 <div class="fine-print">${tr('Epoch 1 · Batch 2 / 52','أول دورة تدريب · الدفعة ٢ من ٥٢')}<strong>${next?tr('After the update','بعد التحديث'):tr('Before the update','قبل التحديث')}</strong></div>
 </div>`;
}
function training(){
 return lead(brief(tr('Right, <em>just <br>barely.</em>','جاوبت صح،<br><em>بالعافية.</em>'),
 tr('On a training row, the network picked sharp right at just 26.04%. What can a correct answer still teach it?','في صف تدريب، الشبكة اختارت يمين حاد بنسبة ٢٦٫٠٤٪ بس. إزاي تستفيد من إجابة صح؟'),
 `<div id="learnSteps">${trainExample()}</div>`),trainingArt(),'training');
}
function updateTraining(){
 const keep=document.activeElement.closest('#learnSteps');
 $('learnSteps').innerHTML=trainExample();main.querySelector('.art').innerHTML=trainingArt();
 if(keep)$('learnSteps').querySelector('[aria-pressed=true]').focus({preventScroll:true});
}


const groups = ()=>tr(['All records','Network only','Linear only','Both wrong','Both right'],['كل الصفوف','الشبكة بس','الخطّي بس','الاتنين غلط','الاتنين صح']);
function tileGroup(m){
 return m.match?(m.linear.winner===m.actual?4:1):(m.linear.winner===m.actual?2:3);
}
function testDiagram(){
 const dots=M.test.map((m,k)=>{
   const g=tileGroup(m),x=3+k%42*12,y=3+Math.floor(k/42)*12;
   return `<rect data-outcome="${g}" class="outcome g${g}" x="${x}" y="${y}" rx="${g===4?4:1.7}" width="8" height="8"/>`;
 }).join('');
 return `<div class="test-art" data-focus="${S.subset}">
 <div class="plot-label">${tr('One mark per test record','كل علامة بتمثّل صف اختبار')}<bdi dir="ltr">1,092</bdi></div>
 ${svg(506,314,dots,tr('994 both right, 77 network only, 3 linear only and 18 both wrong.','الاتنين صح في ٩٩٤، الشبكة بس ٧٧، الخطّي بس ٣، والاتنين غلط في ١٨.'))}
 <div class="key-row" id="groups">${groups().map((g,k)=>btn('subset:'+k,`<i class="g${k}"></i>${g} <b>${[1092,77,3,18,994][k]}</b>`,'key',pressed(S.subset===k))).join('')}</div>
 </div>`;
}
function testText(){
 const k=S.subset;
 const data=[
  [tr('1,071 matches out of 1,092','١٬٠٧١ إجابة مطابقة من ١٬٠٩٢'),tr('Our network gained 77 cases and lost 3 against the linear model. That’s 74 extra matches overall.','الشبكة كسبت ٧٧ حالة وخسرت ٣ مقارنة بالنموذج الخطّي. المحصّلة ٧٤ إجابة صح زيادة.'),5064],
  [tr('77 new matches','٧٧ حالة لصالح الشبكة'),tr('On row 5063 the linear model chose sharp right. The network picked forward, as recorded.','في صف ٥٠٦٣ الخطّي اختار يمين حاد. الشبكة قالت لقدّام، زي السجل.'),5063],
  [tr('3 losses, including our turn','٣ حالات خسرتها الشبكة'),tr('On row 5064 the linear model predicted the recorded sharp right. Our network chose forward.','صف ٥٠٦٤ واحد منهم. النموذج الخطّي توقّع اليمين الحاد زي السجل. الشبكة قالت لقدّام.'),5064],
  [tr('18 misses in common','١٨ حالة الاتنين غلطوا فيها'),tr('These cases matter even though they cancel in the comparison. Check a real error.','الحالات دي ما بتغيّرش فرق الدقة، لكنها تستحق المراجعة. افتح مثال حقيقي.'),M.groups[3][0]],
  [tr('994 shared matches','٩٩٤ حالة الاتنين أصابوا فيها'),tr('Both models get the same credit here. These rows do not explain the accuracy gap.','كل نموذج بياخد نفس النقط هنا. عشان نفسّر فرق الدقة هنحتاج نبص على باقي الصفوف.'),M.groups[0][0]]
 ][k];
 return caption(data[0],data[1])+btn('inspect:'+data[2],tr('Inspect row ','افتح صف ')+data[2]+icon('diag'),'row-link');
}
function testPage(){
 const score=pct(1-M.mistakes.length/M.test.length);
 return lead(brief(tr(`<bdi>${score}</bdi><br><em>What did we miss?</em>`,`<bdi>${score}</bdi><br><em>غلطنا في إيه؟</em>`),
 tr('We chose epoch 98 by validation loss. Now compare two frozen models on the same unseen rows.','اختارنا الدورة ٩٨ بأقل خسارة على بيانات التحقّق. هنقارن النموذجين بعد التدريب على نفس صفوف الاختبار.'),
 `<div id="comparison" aria-live="polite">${testText()}</div>`),testDiagram(),'test');
}
function updateTest(){
 setButtons($('groups'),S.subset);
 document.querySelector('.test-art').dataset.focus=S.subset;
 $('comparison').innerHTML=testText();
}
function verdictText(m) {
 return m.actual===null ? tr('Edited input · No recorded action','قراءة معدّلة · مفيش حركة مسجّلة'):
    tr(`Row ${m.id} · Recorded ${turns()[m.actual].toLowerCase()}`,`صف ${m.id} · الحركة المسجّلة ${turns()[m.actual]}`);
}
function statusText(m){
 return m.match===null?tr('Unscored','بدون تقييم'):m.match?tr('Match','مطابق'):tr('Miss','خطأ');
}
function tagResult(m){
 const type=m.match===null?'custom':m.match?'hit':'miss';
 return `<div class="record-verdict ${type}"><span>${verdictText(m)}</span><strong>${statusText(m)}</strong></div>`;
}
const scoreX=v=>67+495*(v-89),scoreY=v=>32+217*(10.66-v)/1.18;
function crossingArt(cm) {
 const low=M.low,high=M.high,y=scoreY,x=scoreX;
 const sx=x(cm),tieX=x(M.crossing);
 const z=S.last.nn.z;
 const grid=[9.6,10,10.4,10.6].map(v=>`<path d="M67 ${y(v)}H562" class="grid-line"/><text x="48" y="${y(v)+6}" text-anchor="end" class="tick-label">${v.toFixed(1)}</text>`).join('');
 const lines=[0,2].map(k=>`<path class="plot-line ${k===0?'line-a':'line-b'}" d="M67 ${y(low.z[k])}L562 ${y(high.z[k])}"/>`).join('');
 const dots=[0,2].map(k=>`<circle id="dot${k}" cx="${sx}" cy="${y(z[k])}" r="7.5" class="point ${k===0?'dot-a':'dot-b'}"/>`).join('');
 return svg(600,290,`<g>${grid}</g>
 <path class="boundary" d="M${tieX} 28 V254"/>
 <text x="${tieX}" y="17" class="tie-label" text-anchor="middle"><tspan>${tr('Tie','تعادل')}</tspan><tspan direction="ltr" unicode-bidi="isolate"> ≈ ${fmt(M.crossing,3)} cm</tspan></text>
 ${lines}<path class="cursor" id="marker" d="M${sx} 31V253"/>
 ${dots}<text x="67" y="281" class="tick-label">89 cm</text>
 <text x="562" y="281" text-anchor="end" class="tick-label">90 cm</text>
 <text x="314" y="281" text-anchor="middle" class="tick-label">${tr('Front distance','المسافة الأمامية')}</text>`,
 tr('Forward and sharp-right scores cross near 89.114 centimetres.','الدرجتين بيتقاطعوا عند حوالي ٨٩٫١١٤ سم.'),'crossing');
}
function caseButtons(){
 return [[1,tr('Try 89 cm','جرّب ٨٩ سم')],[2,tr('Reset 90 cm','ارجع لـ٩٠ سم')],[3,tr('New row 5152','صف ٥١٥٢')]].map(([k,label])=>btn('trial:'+k,`<kbd>${k}</kbd>${label}`,'case-btn',
  pressed(k===3?S.last.id===5152:S.last.id===5064&&S.nearby===(k===1?89:90)))).join('');
}
function caseCopy(){
 const m=S.last;
 if(m.id===5152)return caption(tr('Same front. Different record.','نفس المسافة. لحظة تانية.'),
 tr('All three other readings changed. Now the sharp-right prediction agrees with a recorded action. This match counts.','التلات قراءات التانية اتغيّرت. المرة دي اليمين الحاد مطابق لحركة مسجّلة، فبنحسبها صح.'));
 if(m.match===false)return caption(tr('The robot turned sharply right.','الروبوت لفّ يمين حاد.'),
 tr('Forward leads by 0.984 points. Keep the other readings fixed and reduce just the front distance.','«لقدّام» متقدّمة بـ٠٫٩٨٤ نقطة. ثبّت باقي القراءات وقلّل المسافة الأمامية بس.'));
 return m.nn.winner===2?caption(tr('Did we fix the mistake?','كده صلّحنا الغلطة؟'),
 tr('The prediction flipped. Nobody recorded an action for this edit. It shows sensitivity. The test score stays the same.','الاختيار اتغيّر. مفيش حركة مسجّلة للقيم المعدّلة دي، فإحنا قسنا حساسية الشبكة. دقة الاختبار ثابتة.')):
 caption(tr('Forward still leads.','لسّه «لقدّام» أعلى.'),
 tr('Watch the gap as you cross from 89.12 to 89.11 cm. The weights stay fixed.','راقب فرق الدرجتين لما تنتقل من ٨٩٫١٢ لـ٨٩٫١١ سم. أوزان الشبكة ثابتة.'));
}
function resultLine(m){
 const k=m.nn.winner;
 return `<div class="prediction ${k===2?'sharp':''}">${arrowTag(k)} <strong>${turns()[k]}</strong><bdi dir="ltr">${pct(m.nn.p[k])}</bdi></div>${tagResult(m)}`;
}
function scoreline(nn) {
 return `<div class="score-legend">
 <span><i class="g1"></i>${turns()[0]} <bdi dir="ltr">${fmt(nn.z[0],4)}</bdi></span>
 <span><i class="g2"></i>${turns()[2]} <bdi dir="ltr">${fmt(nn.z[2],4)}</bdi></span>
 <span>${tr('Gap','الفرق')} <bdi dir="ltr">${signed(nn.gap,4)}</bdi></span></div>`;
}
function trialArt(){
 const m=S.last;
 const proof=m.id===5152;
 const comparison=()=>`<div class="contrast">
  <div><span>${tr('Reading','القياس')}</span><bdi>5064</bdi><bdi>5152</bdi></div>
  ${axes().map((name,k)=>`<div><span>${name}</span><bdi>${fmt(M.byID.get(5064)[k+1]*100,1)} cm</bdi><bdi>${fmt(m.raw[k]*100,1)} cm</bdi></div>`).join('')}
  <div><span>${tr('Prediction','التوقّع')}</span><span>${turns()[0]}</span><span>${turns()[2]}</span></div>
  </div>`;
 return `<div class="cross-art">
 <div id="prediction" aria-live="polite">${resultLine(m)}</div>
 ${proof?comparison():`<div id="curve">${crossingArt(S.nearby)}</div>
 <div id="scoreline">${scoreline(m.nn)}</div>
 <div class="front-control" dir="ltr"><label for="distance">${tr('Front','قدّام')}</label>
 <input type="range" id="distance" min="89" max="90" step=".01" value="${S.nearby}" aria-label="${tr('Front distance in centimetres','المسافة الأمامية بالسنتيمتر')}">
 <output id="currentCm" for="distance">${fmt(S.nearby,2)} cm</output></div>
 <div class="zoom-in"><span>${tr('Try the crossing','جرّب نقطة التعادل')}</span>${btn('cm:89.12','89.12 cm','micro')}${btn('cm:89.11','89.11 cm','micro')}</div>`}
 </div>`;
}
function experiment(){
 const heading=`<span>${tr('One <em>centimetre.</em>','<em>سنتيمتر</em> واحد.')}</span>
 <span id="driveRover" class="${S.last.nn.winner===2?'sharp':''}" aria-hidden="true"></span>`;
 return lead(brief(heading,
 tr('Two scores are competing. The higher one wins. Can a tiny change reverse their order?','فيه درجتين بيتنافسوا. اللي درجته أعلى بيكسب. هل تغيير بسيط يقدر يقلب الترتيب؟'),
 `<div class="case-keys" id="caseKeys">${caseButtons()}</div>
 <div id="caseCopy">${caseCopy()}</div><div class="inline-links">${evidenceLink()}${btn('editTrial',icon('sliders')+tr('Edit all four','غيّر الأربعة'),'read-more')}</div>`,false),trialArt(),'experiment');
}
// Animate a real sequence of forward passes. A drag or a second key takes over
// immediately. Never tween the class, probabilities, or recorded label.
let glide=0;
function cancelGlide(){
 if(glide)cancelAnimationFrame(glide);
 glide=0;
 $('prediction')?.removeAttribute('aria-busy');
}
function trial(n){
 cancelGlide();
 if(n===3){S.last=M.measure(5152);main.querySelector('.art').innerHTML=trialArt();updateTrial();return;}
 const end=n===1?89:90;
 if(S.last.id!==5064||reduce.matches||Math.abs(end-S.nearby)<0.06){
  moveFront(end);return;
 }
 const start=S.nearby,t0=performance.now();
 $('prediction').setAttribute('aria-busy','true');
 function step(now){
  const t=Math.min(1,Math.max(0,(now-t0)/1100));
  const cm=Math.round(100*(start+(end-start)*(.5-.5*Math.cos(Math.PI*t))))/100;
  if(cm!==S.nearby)moveFront(cm);
  if(t<1)glide=requestAnimationFrame(step);
  else cancelGlide();
 }
 glide=requestAnimationFrame(step);
}
function updateTrial(){
 $('driveRover').classList.toggle('sharp',S.last.nn.winner===2);
 setButtons($('caseKeys'),S.last.id===5152?3:S.nearby===89?1:S.nearby===90?2:null);
 $('caseCopy').innerHTML=caseCopy();
}
function moveFront(cm){
 const back=S.last.id!==5064;
 S.nearby=cm;S.last=M.front(cm);
 if(back)main.querySelector('.art').innerHTML=trialArt();
 else {
  $('prediction').innerHTML=resultLine(S.last);
  const x=scoreX(cm);
  $('marker').setAttribute('d',`M${x} 31V253`);
  for(const k of [0,2]){
   const dot=$('dot'+k);
   dot.setAttribute('cx',x);
   dot.setAttribute('cy',scoreY(S.last.nn.z[k]));
  }
  $('scoreline').innerHTML=scoreline(S.last.nn);
  $('distance').value=cm;
  setText('currentCm',fmt(cm,2)+' cm');
 }
 updateTrial();
}
function conclusion() {
 return lead(`<div class="copy">${tag(tr('Conclusion','الخلاصة'),tr('AIE231','شبكات عصبية'))}
 <h1>${tr('Would you let it <em>steer?</em>','تسيبها <em>تسوق؟</em>')}</h1>
 <p class="deck">${tr('A one-centimetre edit changed ten predictions. Before steering a real robot, test new routes, realistic sensor noise and the cost of missing a turn.','في بيانات الاختبار، سنتيمتر واحد غيّر عشر قرارات. قبل تشغيل روبوت حقيقي لازم نختبر مسارات جديدة ونشوف تأثير تشويش الحساسات وتكلفة تفويت اللفة.')}</p>
 <div class="cover-actions">${startButton('question',tr('Take questions','أسئلة المناقشة'))}${btn('show:0',icon('replay')+tr('Start over','من الأول'),'text-action')}</div>
 </div>`,`<div class="final-visual"><div class="final-records" aria-hidden="true" dir="ltr">${range(48,i=>'<i style="--n:'+i+'"></i>')}</div><div class="final-number" dir="ltr">${M.flipped}<span> / 1,092</span></div>
 <p>${tr('Predictions changed when we reduced the front distance by 1 cm on each test row.','عدد التوقّعات اللي اتغيّرت لما قلّلنا المسافة الأمامية ١ سم في كل صف اختبار.')}</p>
 ${btn('evidence',tr('Compare all four directions','قارن الأربع اتجاهات')+icon('diag'),'text-action')}</div>`,'conclusion');
}
