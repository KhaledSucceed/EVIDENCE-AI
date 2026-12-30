import {sonar61,path61} from './sounding61.mjs';
import {safe,fmt,pct,press,choices,lead,foot,badge,shortLabel,spark,previousNext,parameter} from './seminar-tools.mjs';
const fmtP=p=>p>0&&p<.0001?'<0.01%':pct(p,2);
function bars57(r){
 return `<div class="ss-bars">${r.classes.map((t,j)=>`<div class="${t===r.predicted?'ss-win':''}"><span>${shortLabel(t)}</span><i><b style="width:${r.probabilities[j]*100}%"></b></i><strong>${safe(fmtP(r.probabilities[j]))}</strong></div>`).join('')}</div>`
}
export function lens57(r,s,interactive){
 const j=s.hid,k=s.out,a=r.hidden_activation;
 const x0=79,x1=312,x2=516,row=q=>40+q*64,node=q=>12+q*22.5;
 const wire=(x,y,X,Y,w,active)=>{
  const mid=(X+x)*.5;
  return `<path d="M${x} ${y}C${mid} ${y} ${mid} ${Y} ${X} ${Y}" stroke="${w>0?'#95eccd':'#ffc97f'}" stroke-opacity="${active?.94:.1}" stroke-width="${active?1+Math.min(4,Math.abs(w)*.91):.92}" fill="none"/>`
 };
 let paths='',points='';
 for(let h=0;h<12;h++){
   for(let t=0;t<4;t++){
     paths+=wire(x0,row(t),x1,node(h),r.W1[t][h],interactive&&h===j);
     paths+=wire(x1,node(h),x2,row(t),r.W2[h][t],interactive&&h===j&&t===k)
   }
   points+=`<circle cx="${x1}" cy="${node(h)}" r="${h===j&&interactive?9:5+Math.min(2,a[h]*.3)}" fill="${a[h]>0?'#94e4cb':'#081820'}" stroke="${h===j&&interactive?'#fff7cb':'#79b9ac'}" stroke-width="${h===j&&interactive?2:1}"/>`
 }
 const text=(x,y,anchor,title,color)=>`<text x="${x}" y="${y+6}" font-size="17" fill="${color}" text-anchor="${anchor}">${safe(title)}</text>`;
 r.raw.forEach((v,t)=>{
   points+=`<circle cx="${x0}" cy="${row(t)}" r="7" fill="#061a20" stroke="#adf1dc" stroke-width="2"/>`+
     text(x0-15,row(t),'end',fmt(v),'#e5fffa')+`<circle cx="${x2}" cy="${row(t)}" r="8" stroke="#ccefea" fill="${k===t&&interactive?'#a1efd4':'#0e3031'}"/>`+text(x2+16,row(t),'start',interactive?pct(r.probabilities[t],1):'?','#effdf4')
 });
 return `<svg class="ss-network" viewBox="0 0 610 274" role="img" aria-label="Four readings feed twelve ReLU units and four outputs. ${interactive?'Highlighted paths to unit '+(j+1):'Select a direction to reveal the label.'}">${paths}${points}</svg>`
}
// Every cell corresponds to one saved scalar from the same 64-row update.
function parameterName(n,p){
 const axis=n.readings[0].axis_order,classes=n.classes;
 if(p<48)return axis[Math.floor(p/12)]+' → H'+(p%12+1);
 if(p<60)return 'H'+(p-47)+' bias';
 if(p<108)return 'H'+(Math.floor((p-60)/4)+1)+' → '+shortLabel(classes[(p-60)%4]);
 return shortLabel(classes[p-108])+' bias'
}
function changeMap(n,p){
 const u=n.update,delta=u.weights.map((x,i)=>x-u.previous_weights[i]);
 const largest=Math.max(...delta.map(Math.abs))||1;
 function cell(k){
   const v=delta[k],shade=Math.abs(v)/largest;
   const title=parameter(k)+' · '+parameterName(n,k)+' · Δ '+fmt(v,7);
   return `<button data-do="scalar-${k}" type="button" title="${title}" aria-label="${title}" tabindex="-1" aria-pressed="${p===k}"
     style="--intensity:${v===0?.09:.26+.74*shade};--tone:${v>0?'#8aebd4':v<0?'#ffbe83':'#d4dbd9'}"></button>`
 }
 const cells=(m,start)=>Array.from({length:m},(_,i)=>cell(start+i)).join('');
 return `<div class="change61"><div class="map61" role="group" aria-label="Parameter changes. Mint for increase, amber for decrease. Use the slider below for all 112 values.">
   <div class="param61"><span>Inputs → Hidden</span><div>${cells(48,0)}</div></div>
   <div class="param61 bias61"><span>b₁</span><div>${cells(12,48)}</div></div>
   <div class="param61 trans61"><span>Hidden → Output</span><div>${Array.from({length:48},(_,k)=>cell(60+(k%12)*4+Math.floor(k/12))).join('')}</div></div>
   <div class="param61 last61"><span>b₂</span><div>${cells(4,108)}</div></div>
  </div>
  <div class="tag61"><b>${parameter(p)} · ${parameterName(n,p)}</b><span>${delta[p]>0?'Increase':delta[p]<0?'Decrease':'No change'} ${fmt(Math.abs(delta[p]),7)}</span></div></div>`
}
export function buildNetwork(d,s,i){
 const data=d.nn,base=data.readings[0],a=s.axis,j=s.hid,k=s.out;
 if(i===0){
   return {title:'Four readings.<br><em>Which turn?</em>',intro:'A robot follows a wall. Can four distances tell us which direction was logged? Make a prediction before we open the network.',controls:press('data','Where is the data?'),
      content:lead('UCI · held-out row 5064 · ultrasound · schematic')+sonar61(base)+
       choices(data.classes.map((k,i)=>[i,shortLabel(k)]),'guess',s.guess,'Guess the observed direction')+
       foot(s.guess<0?'Which direction was recorded? Choose one to find out.':`Your choice · ${shortLabel(data.classes[s.guess])}. Recorded · <b>${shortLabel(base.actual)}</b>. The four values above are the full input.`)}
 }
 if(i===1){
   const options=base.axis_order.map((n,i)=>[i,n]);
   return {title:'Before<br><em>the weights.</em>',controls:press('data','Inspect split'),
    content:lead('Use only training statistics')+choices(options,'axis',a,'Sensor axis')+
    `<div class="ss-equation"><div><span>${fmt(base.raw[a])} − ${fmt(base.mean[a],4)}</span><span>${fmt(base.std[a],4)}</span></div><i>=</i><strong>${fmt(base.normalized[a],4)}</strong></div>
    <div class="ss-values">${base.normalized.map((v,t)=>`<span class="${t===a?'ss-want':''}">${base.axis_order[t]}<b>${fmt(v,4)}</b></span>`).join('')}</div>`+foot('These four normalised readings, in this order, enter the first weighted sum. Printed numbers are rounded.')}
 }
 if(i===2){
   return {title:'A path<br><em>through 12.</em>',intro:'Select a hidden unit. Four inputs and a bias determine its activation. How much does it contribute to the next layer?',controls:press('math','Inspect the weights',null,'class="ss-main"')+press('probabilities','All classes')+press('angle61','Turn the view',s.angle61<0),
     content:lead('Normalised inputs · 12 ReLU units · Softmax')+
      path61(base,s)+`<div class="ss-choose choose61">
       <label>Input <select data-net="input">${base.axis_order.map((x,n)=>`<option value="${n}" ${a===n?'selected':''}>${safe(x)}</option>`).join('')}</select></label>
       <label>Hidden unit <select data-net="hidden">${base.activations.map((x,n)=>`<option value="${n}" ${j===n?'selected':''}>${n+1} · ${fmt(x)}</option>`).join('')}</select></label>
       <label>Output <select data-net="output">${base.classes.map((x,n)=>`<option value="${n}" ${k===n?'selected':''}>${shortLabel(x)}</option>`).join('')}</select></label>
      </div>`+foot(`<b>H${j+1}</b> · ${base.axis_order[a]} weight ${fmt(base.W1[a][j])} · Bias ${fmt(base.b1[j])} · ReLU(${fmt(base.hidden_preactivation[j])}) = <b>${fmt(base.activations[j])}</b>.<br>Into ${shortLabel(base.classes[k])} · ${fmt(base.activations[j])} × ${fmt(base.W2[j][k])} ≈ <b>${fmt(base.activations[j]*base.W2[j][k])}</b>. Mint + / amber −.`)}
 }
 if(i===3){
   const u=data.update,p=s.param,v=u.previous_velocity[p]*data.momentum+u.gradient[p],label=u.before.actual;
   return {title:'Follow<br><em>one update.</em>',intro:'Go back to training. The same batch updates all 112 parameters. Pick a cell and follow its gradient.',controls:press('grad','Where did it come from?'),
     content:lead('Training · Epoch '+u.epoch+' · Batch '+u.batch+' · '+u.examples+' rows')+changeMap(data,p)+
      `<div class="ss-weights"><span>${fmt(u.previous_weights[p],6)}</span><i>→</i><span>${fmt(u.weights[p],6)}</span></div>
      <div class="ss-values"><span>Previous velocity<b>${fmt(u.previous_velocity[p],5)}</b></span><span>Batch gradient<b>${fmt(u.gradient[p],5)}</b></span><span>Velocity<b>${fmt(v,5)}</b></span></div>`+
      foot('Parameter '+(p+1)+' of 112 · New value = old value − '+u.lr+' × velocity.')+previousNext('param','parameter',p,111)+
      foot('Training row '+u.before.index+' · '+shortLabel(data.classes[label])+' probability '+pct(u.before.probabilities[label],3)+' → '+pct(u.after.probabilities[label],3)+'.')}
 }
 if(i===4){
   const e=s.iter,r=data.states[e];
   return {title:'Which epoch<br><em>survives?</em>',controls:press('best','Best epoch',null,'class="ss-main"')+press('fits','Compare fits')+press('matrix','Test matrix'),
    content:lead('Validation loss · selected 12-unit run')+
    spark(data.states.map(r=>r.validation.loss),e,'Recorded validation loss over 100 epochs')+previousNext('iter','network epoch',e,data.states.length-1)+
    `<div class="ss-line">${badge(r.epoch,'epoch')}${badge(fmt(r.validation.loss,5),'validation loss')}${badge(pct(r.validation.accuracy,2),'validation accuracy')}</div>`+
    foot('At epoch 98 the selected model reached its lowest validation loss. On the frozen test partition, it classified 1,071 of 1,092 rows correctly.')}
 }
 const r=s.sensor||base;
 return {title:'One<br><em>centimetre.</em>',intro:'Back to the first turn. Compare 90 cm with 89 cm, then ask which prediction we can check against an actual label.',controls:press('fresh','Enter distances',null,'class="ss-main"')+press('sensortrace','See numbers'),
   content:lead(r.actual?'Held-out UCI row '+r.record_index:'Hypothetical · no recorded label')+
    choices([[0,'0.900 m'],[1,'0.890 m'],[2,'Correct example']],'sensor',s.sample,'Select test input')+
    `<div class="ss-sensor">${r.raw.map((v,n)=>`<span>${r.axis_order[n]} <b>${fmt(v)}</b></span>`).join('')}</div>`+
    bars57(r)+foot(`Predicted <b>${shortLabel(r.predicted)}</b>. ${r.actual?'Recorded <b>'+shortLabel(r.actual)+'</b>.':'No ground truth for this edit.'} No motor output.`)}
}
export function networkSheet(k,d,s){
 const n=d.nn,r=n.readings[0],j=s.hid,y=s.out;
 const table=(head,rows)=>`<table><thead><tr>${head.map(k=>'<th>'+safe(k)+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(k=>'<td>'+safe(k)+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
 if(k==='data')return `<h2 id="sheetTitle">The four <em>inputs.</em></h2><p>UCI Wall-Following Robot Navigation, DOI 10.24432/C57C8W. The four-column variant supplies ultrasound readings in metres and one of four observed navigation decisions. Each label sits outside the input.</p>
 ${table(['Use','Indices','Rows'],[['Train','0–3272','3,273'],['Validation','3273–4363','1,091'],['Test','4364–5455','1,092']])}
 <p>Validate CSV identity and finite values. Estimate one mean and standard deviation per sensor on training rows only. A live request needs exactly four positive distances at most 5 m each.</p>
 <p class="meta">NN/sensor_readings_4.csv · NN/Attribution.txt. Chronological partition. These observations do not establish safety in another environment, or transfer to another sensor type.</p>`;
 if(k==='math'){
   const terms=r.normalized.map((v,x)=>[r.axis_order[x],fmt(v,5),fmt(r.W1[x][j],5),fmt(v*r.W1[x][j],5)]);
   const output=r.activations.map((v,x)=>[x+1,fmt(v,5),fmt(r.W2[x][y],5),fmt(v*r.W2[x][y],5)]);
   return `<h2 id="sheetTitle">Unit ${j+1} <em>from the inside.</em></h2>
    ${table(['Input','Normalised','Weight','Product'],terms)}
    <p>Add bias ${fmt(r.b1[j],6)}. Weighted sum ${fmt(r.hidden_preactivation[j],6)}. ReLU keeps max(0, sum), which is ${fmt(r.activations[j],6)}.</p>
    <p>For ${shortLabel(r.classes[y])}, multiply each hidden activation by its output weight.</p>
    ${table(['Unit','Activation','Weight','Product'],output)}
    <p>Add output bias ${fmt(r.b2[y],6)}. The resulting logit is ${fmt(r.logits[y],6)}. Apply Softmax across all four logits to obtain ${safe(fmtP(r.probabilities[y]))}.</p>
    <p class="meta">Full precision is retained in the source. N.N. Full Lec..pdf pp. 1122, 1159–1162.</p>`
 }
 if(k==='probabilities'||k==='sensortrace'){
   const t=k==='probabilities'?r:s.sensor;
   return `<h2 id="sheetTitle">A <em>single</em> decision.</h2>
    <p>${safe(t.source)}. Predicted ${shortLabel(t.predicted)}. ${t.actual?'Recorded '+shortLabel(t.actual)+'.':'No assigned target.'}</p>
    ${table(['Direction','Logit','Softmax'],t.classes.map((name,i)=>[shortLabel(name),fmt(t.logits[i],5),fmtP(t.probabilities[i])]))}
    <p>Hidden activations · ${t.activations.map(v=>fmt(v,4)).join(' / ')}</p>
    ${t.actual?'<p>Cross-entropy for the observed class · '+fmt(t.cross_entropy,6)+'. A test explanation only, with no update.</p>':''}
    <p class="meta">Navigation candidate · Forest Cover is a separate assignment. No physical action. NN/main.py · trace_for and predict.</p>${press('savenn','Export trace')}`
 }
 if(k==='grad'){
   const u=n.update,p=s.param,vel=n.momentum*u.previous_velocity[p]+u.gradient[p];
   const location=p<48?'Input '+(1+Math.floor(p/12))+' → hidden '+(p%12+1):p<60?'Hidden bias '+(p-47):p<108?'Hidden '+(Math.floor((p-60)/4)+1)+' → output '+(p%4+1):'Output bias '+(p-107);
   return `<h2 id="sheetTitle">Into <em>the gradient.</em></h2>
    <p>${location}. The network minimises the negative log of the observed class probability. During training, subtract one from that class’s Softmax output. For the remaining classes use the probability unchanged. That gives the derivative at the logits.</p>
    <p>Propagate through the output weights. Zero the gradient for hidden units whose preactivation was not positive. Multiply by the inputs for weight gradients. Bias derivatives use the corresponding unit gradient. Average across the batch.</p>
    <p>${parameter(p)} · ${parameterName(n,p)}. Display indices start at one. Mint cells increased, amber cells decreased. Brighter cells moved more in this batch. The output matrix is displayed with one output per row.</p>
    <p>Velocity = ${n.momentum} × ${fmt(u.previous_velocity[p],7)} + (${fmt(u.gradient[p],7)}) = ${fmt(vel,7)}.</p>
    <p>Updated parameter = ${fmt(u.previous_weights[p],7)} − 0.02 × (${fmt(vel,7)}) = ${fmt(u.weights[p],7)}.</p>
    <p>Row ${u.before.index} alone · loss ${fmt(-Math.log(u.before.probabilities[u.before.actual]),6)} → ${fmt(-Math.log(u.after.probabilities[u.after.actual]),6)}. The update came from all 64 rows. This recorded run used L2 = 0.</p>
    <p class="meta">N.N. Full Lec..pdf pp. 1160–1162, 1334–1482, 1574–1576. NN/main.py train. review/history.json update.</p>`
 }
 if(k==='fits')return `<h2 id="sheetTitle">Four <em>validation</em> runs.</h2>
   ${table(['Hidden','Rate','L2','Epoch','Val. CE'],n.choices.map(a=>[a.hidden,a.lr,a.l2,a.epoch,fmt(a.val_loss,6)]))}
   <p>Lowest validation cross-entropy selects the 12-unit ReLU model, learning rate 0.02, L2 zero, epoch 98. The linear model is the comparison. Test records do not choose among them.</p>
   <p class="meta">NN/results.json configurations. The history records NN/main.py from 4165b9e. Its hash differs from the current script. The replay checks the weights and validation results across all 380 epochs. Their test partition has already been examined in earlier work.</p>`;
 if(k==='matrix')return `<h2 id="sheetTitle">Twenty-one <em>misses.</em></h2>
   <p>Rows give the recorded class. Columns give the predicted class, in the same order.</p>
   ${table(['Actual','Fwd','SR','HR','SL'],n.selected.confusion.map((row,i)=>[shortLabel(n.classes[i]),...row]))}
   <p>Correct = 411 + 148 + 405 + 107 = 1,071. Test accuracy ${pct(n.selected.test_accuracy,2)}. Two sharp-right rows were predicted forward. Next, meet one of them.</p>
   <p class="meta">Fwd = Forward, SR = Slight Right, HR = Sharp Right, SL = Slight Left. N.N. Full Lec..pdf pp. 1605–1606.</p>`;
 if(k==='fresh')return `<h2 id="sheetTitle">Try <em>your readings.</em></h2>
   ${s.offline?'<p>The offline edition replays the three stored inputs. Start the local host to type new values.</p>':`<form id="ss-sensors"><p>Enter four readings in metres. Edited inputs do not have a measured target.</p>
    <div>${s.sensor.axis_order.map((n,i)=>`<label>${safe(n)}<input type="number" step="any" required min="0.000001" max="5" value="${s.sensor.raw[i]}"></label>`).join('')}</div><button>Run inference</button></form>
    <form id="ss-row"><label>Or choose a held-out row, 4364–5455 <input type="number" min="4364" max="5455" required value="5064"></label><button>Load row</button></form><p role="alert" id="ss-input-error"></p>`}
   <p class="meta">All parameters stay frozen. The demonstration has no motor path.</p>`;
}
