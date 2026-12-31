import {fixed,pct,plus,escape as esc,shots,chapters,names,axes,colours,course,firstView,finalView,screenOptions} from '../core/route.mjs';
import {models,methods,short,title as intent,taggers,snapshot,splits,posSample,chosen} from '../data/request.mjs';
import {argmax,updateValue} from '../data/measure.mjs';
import {ids} from '../data/review-bank.mjs?v=47';
import {compare} from '../scene/recheck.mjs';
const root='https://github.com/KhaledSucceed/EVIDENCE-AI';
const link=(s,t)=>'<a rel="noopener" target="_blank" href="'+root+(s?'/blob/main/'+(/^(DIP|NN|NLP)\//.test(s)?'app/':'')+s:'')+'">'+esc(t)+' ↗</a>';
const btn=(k,t,c='')=>'<button type="button" class="'+c+'" data-do="'+k+'">'+esc(t)+'</button>';
const pick=(key,label,items,value)=>'<select aria-label="'+esc(label)+'" data-key="'+key+'">'+items.map((x,j)=>{
 const [v,t]=Array.isArray(x)?x:[j,x];
 return '<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(t)+'</option>'
}).join('')+'</select>';
const range=(k,label,value,min,max,unit='')=>'<label class="range">'+esc(label)+'<input type="range" data-key="'+k+'" value="'+value+'" min="'+min+'" max="'+max+'" step="1" aria-label="'+esc(label)+'"><output>'+value+unit+'</output></label>';
const dn=(x,n=4)=>Array.isArray(x)?x.map(t=>dn(t,n)).join(' · '):Number.isFinite(x)?fixed(x,n):String(x);
const num=i=>String(i).padStart(2,'0');
const stage=['Input','Point only','Spatial only','Both'];
const heading={0:'Can we trust*the view?',1:'Back on*dry land.',2:'One pixel,*three clues.',3:'Pull it*apart.',4:'A change*in light.',5:'Nine become*one.',6:'What got*better?',7:'When a fix*hurts.',8:'A blind*turn.',9:'Follow the*signal.',10:'Inside a*hidden unit.',11:'What gets*through?',12:'Four ways*to turn.',13:'The wrong*turn.',14:'Follow the*error back.',15:'One real*update.',16:'What did*it learn?',17:'One*centimetre.',18:'Two words*change it.',19:'Every word*matters.',20:'Who wrote*the orders?',21:'Count each*word.',22:'How rare*is it?',23:'One word,*five weights.',24:'Who can*decide?',25:'When do we*stop?',26:'What did*we miss?',27:'Six missed*refusals.',28:'Can we trust*the tag?',29:'Show me*the record.',30:'Where does*it stop?',31:'Put two*to the test.',32:'The human*decision.',33:'Hold that*order.',34:'We hold*the turn.'};
export function read(state,i){
 const {o,bank:b,api}=state,d=b.mission,history=b.history,f=b.frame,r=f.trace,ch=o.ch,a=o.input,j=o.unit,k=o.out;
 const x=api.active(i),record=b.record,t=shots[i],nav=b.navigation,src=b.refs.topics[t.id];
 const rows=[],e=(name,value)=>rows.push([name,value]),action=btn('next','Enter the lens  →','primary');
 let copy='',value='',controls='',data=null,caption='',evidence='',provenance='';
 const channel=pick('ch','Channel',colours,ch),selectCase=pick('case','Measured case',ids.map(n=>[n,'Case '+n+' · '+b['case'+n].family]),f.id);
 const input=pick('input','Sensor',axes,a),unit=pick('unit','Hidden unit',Array.from({length:12},(_,j)=>'h'+num(j+1)),j),output=pick('out','Output class',names,k);
 const phrase=pick('request','Saved request',[['0','Follow the wall'],['negated','Do not follow'],['25','Enhance'],['conflict','Two tasks'],['nav','Accuracy'],['unsupported','Motors']],o.mKey);
 const courses=chapters[t.part],reference=i>=2&&i<=32;
 if(i<2){
   provenance='3D setting · separate recorded examples · no hardware control';
   copy=i===0?'A pipe fades into the seabed. Can we trust a clearer image to guide a robot? Try the frame where a better picture gave us a worse position.':'Our rover stays on dry land. Its lens takes us into a study of real pipe images, four distance readings and an operator’s words.';
   value=i?'Independent experiments  /  One inspection review':'Case 410  ·  Two measurements disagree';
   const bench=!document.documentElement.hasAttribute('data-static60')&&location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
   controls=i?btn('next','Look through the lens →','primary')+btn('rover','Explore the rover'):btn('next','Meet the rover →','primary')+(bench?'<button data-lab61="field">Try case 410</button>':btn('compare','Compare the records'));
   caption=i?'Concept vehicle · no underwater operation':'A 3D setting · scroll to the dry bench'
 }
 if(i>=2&&i<=7){
   const z=colours[ch],pos=r.patch.flat()[o.tap],w=r.kernel.flat()[o.tap],m=f.metrics[o.stage];
   provenance='Controlled evaluation · archived numeric sample';
   caption='CSE281  /  Numeric diagrams · photographs withheld';
   evidence='DIP/cases/case-'+f.id+'.json';
   data=b['case'+f.id];
   e('Case',f.id+' · '+f.family+' · '+f.severity);
   e('Column, row','160, 90 · zero-based');e('Input BGR',r.before.join(' · '));e('Gain',r.gain.join(' · '));e('Offset',r.offset.join(' · '));
   e('After point step',r.adjusted.join(' · '));e('Filter',r.filter+' · 3 × 3');e(z+' neighbours',r.patch.map(row=>row.map(p=>p[ch]).join('  ')).join(' / '));
   e('Selected term',pos[ch]+' × '+dn(w,6));e('Computed BGR',dn(r.exact));e('Output BGR',r.after.join(' · '));
   stage.forEach((s,k)=>e(s+' · whole frame','MSE '+dn(f.metrics[k][0],2)+' · PSNR '+dn(f.metrics[k][1],3)+' dB · SSIM '+dn(f.metrics[k][2])));
   if(i===2){
    copy='Each dial is one measured channel at column 160, row 90. The reference and its degraded input form a pair. No training is involved.';
    value='Case '+f.id+'  /  BGR  '+r.before.join(' · ');controls=selectCase+channel
   }else if(i===3){
    copy='The three channels share the same coordinate. Follow '+z.toLowerCase()+' from the input to the point operation before a neighbour contributes.';
    value=z+'  '+r.before[ch]+'  →  '+r.adjusted[ch]+'  /  255';controls=channel+btn('next','See the calculation →')
   }else if(i===4){
    copy='Multiply by the preset gain and add the offset. Clip the result to 0–255, then convert it to an 8-bit value.';
    value=r.before[ch]+' × '+r.gain[ch]+(r.offset[ch]<0?' − ':' + ')+Math.abs(r.offset[ch])+' → '+r.adjusted[ch];controls=channel+selectCase
   }else if(i===5){
    copy='Select a neighbour. Each strand carries its measured value and kernel weight. The sum for '+z.toLowerCase()+' is '+fixed(r.exact[ch],3)+'.';
    value=r.filter+'  /  '+pos[ch]+' × '+Math.round(w*(r.filter==='Mean'?9:16))+'/'+(r.filter==='Mean'?9:16)+'  ·  output '+r.after[ch];
    controls=pick('tap','Kernel position',Array.from({length:9},(_,n)=>'Cell '+(n+1)),o.tap)+channel
   }else if(i===6){
    copy='Compare all four processing paths against the same reference. The height of each column shows whole-frame PSNR. The centre pixel alone cannot tell us this.';
    value=stage[o.stage]+'  /  '+fixed(m[1],2)+' dB  ·  SSIM '+fixed(m[2],4);
    controls=pick('stage','Processing path',stage,o.stage)+selectCase
   }else{
    const id=o.metricCase??(o.source*15+o.blue),row=b.observations.images.rows[id],gain=row[6]-row[3],ss=row[7]-row[4];
    copy=o.metricCase==null?'Each trace shows one original at the same blue severity. Compare the direction of change before choosing a single example.':'Among 600 comparisons, both scores improve in 472 and both fall in 45. Pick a point. The change is output minus input on the same pair.';
    value='Case '+id+'  /  '+plus(gain,2)+' dB  ·  '+plus(ss,4)+' SSIM';
    controls=o.metricCase==null?btn('cloud','All pairs')+btn('blue',o.blue===0?'Try 0.6':'Try 0.2'):range('metricCase','Case',id,0,599)+btn('forty','40 blue');
    evidence='DIP/stages.csv#L'+(id+2);data={case:id,columns:b.observations.images.order,values:row};
    rows.length=0;e('Case',id+' · '+row[0]+' · '+row[1]);e('Input',fixed(row[3],4)+' dB · SSIM '+fixed(row[4],6));e('Output',fixed(row[6],4)+' dB · SSIM '+fixed(row[7],6));e('Difference',value);e('Source','40 originals × 15 controlled degradations');
   }
 }
 if(i>=8&&i<=17){
   provenance='UCI · held-out row '+record.record_index+' (zero-based)';
   caption='AIE231  /  Navigation candidate · software only';
   evidence='NN/sensor_readings_4.csv#L'+(record.record_index+1);data=record;
   const win=argmax(record.probabilities),right=record.classes.indexOf(record.actual),agree=win===right;
   const rowSwitch=pick('row','Held-out example',[[5064,'5064 · miss'],[4364,'4364 · match']],record.record_index);
   if(i<=14){
     e('CSV line',record.record_index+1);e('Distances · m',dn(record.raw,3));e('Training mean',dn(record.mean,6));e('Training SD',dn(record.std,6));
     e('Normalized',dn(record.normalized,6));e('Weights into h'+(j+1),dn(record.W1.map(row=>row[j]),6));e('Bias',dn(record.b1[j],6));
     e('Weighted sum + bias',dn(record.hidden_preactivation[j],6));e('ReLU',dn(record.activations[j],6));
     e('Logits',dn(record.logits));e('Probabilities',record.probabilities.map(x=>pct(x,3)).join(' · '));
     e('Predicted',record.predicted);e('Recorded',record.actual);e('Cross-entropy',dn(record.cross_entropy,6));
     e('Output gradient',dn(record.output_gradient));e('Hidden gradient',dn(record.hidden_gradient[j],7));e('∂L / ∂W¹',dn(record.dW1[a][j],7))
   }
   if(i===8){
     copy='A separate robot recorded four distances in metres. The candidate network tries to predict its logged action. The photograph never supplies these inputs.';
     value=axes[a]+'  /  '+fixed(record.raw[a],3)+' m  ·  '+(agree?'Matched':'Missed')+' '+names[right];controls=input+rowSwitch
   }else if(i===9){
     copy='The training rows supply the mean and standard deviation. Follow this scaled input into 12 hidden units, then on to four output classes.';
     value=axes[a]+'  /  '+fixed(x.raw[a],3)+' m → '+fixed(x.normalized[a],5);controls=input+unit
   }else if(i===10){
     copy='Each incoming weight multiplies one scaled reading. Add the four products and the bias. Change the input to inspect its contribution to h'+num(j+1)+'.';
     value='w '+dn(x.W1[a][j])+'  ·  bias '+dn(x.b1[j])+'  ·  sum '+dn(x.hidden_preactivation[j]);controls=input+unit
   }else if(i===11){
     copy='ReLU passes a positive sum and returns zero otherwise. Choose a different hidden unit to see which signals reach the output layer.';
     value='h'+num(j+1)+'  /  '+fixed(x.hidden_preactivation[j],5)+'  →  '+fixed(x.activations[j],5);controls=unit+rowSwitch
   }else if(i===12){
     copy='The output layer produces four scores. Softmax turns them into probabilities. The largest points to '+names[win].toLowerCase()+'.';
     value=names[k]+'  /  '+dn(x.logits[k])+' → '+pct(x.probabilities[k],3);controls=output+rowSwitch
   }else if(i===13){
     copy='The log says '+names[right].toLowerCase()+'. The model '+(agree?'agrees':'instead favours '+names[win].toLowerCase())+'. Cross-entropy uses the probability assigned to the recorded class.';
     value='p(recorded) '+pct(x.probabilities[right],3)+'  ·  loss '+dn(x.cross_entropy,6);controls=rowSwitch+btn('next','Follow the error →')
   }else if(i===14){
     copy='Trace one derivative from the output through ReLU to the incoming weight. This held-out calculation is for inspection. It updates no parameter.';
     value='h'+num(j+1)+'  /  δ '+dn(x.hidden_gradient[j],5)+'  ·  ∂L/∂w '+dn(x.dW1[a][j],6);
     controls=unit+input+btn('reverse',['Hidden δ','Weight δ','Output δ'][o.backStep])
   }else if(i===15){
     const u=history.update,w=updateValue(history,o.weight);
     copy='Switch to batch '+u.batch+' of epoch '+u.epoch+'. Its '+u.examples+' training examples supply a different gradient. Follow one parameter through the recorded momentum update.';
     value=w.name+'  /  '+dn(w.w,5)+' → '+dn(w.next,5);
     controls=range('weight','Parameter',o.weight,0,u.weights.length-1)+btn('after',o.after?'Before':'After');
     provenance='Recorded training batch · no test examples';evidence='review/history.json';data={index:o.weight,parameter:w,update:u};
     e('Parameter',w.name);e('Batch derivative',dn(w.g,9));e('Previous velocity',dn(w.v,9));e('Momentum',history.momentum);e('Velocity',dn(w.v2,9));e('Learning rate',u.lr);e('Before',dn(w.w,10));e('After',dn(w.next,10));e('Shown',o.after?'After update':'Before update')
   }else if(i===16){
     const run=history.runs[o.architecture],st=run.states[o.epoch-1];
     copy='Watch validation row '+st.example.index+' across saved epochs. The graph tracks loss on all 1,091 validation rows. This run did best at epoch '+run.best+'.';
     value='Epoch '+o.epoch+'  /  loss '+dn(st.validation.loss,5)+'  ·  '+pct(st.validation.accuracy,2);
     controls=pick('architecture','Recorded run',history.runs.map((r,k)=>'Run '+(k+1)+' · '+r.hidden+' hidden'),o.architecture)+range('epoch','Epoch',o.epoch,1,run.states.length);
     provenance='Validation replay · '+run.states.length+' saved epochs';data=st;evidence='review/history.json';
     e('Run',o.architecture+1);e('Best epoch in run',run.best);e('Current epoch',o.epoch);e('Validation loss',dn(st.validation.loss,8));e('Accuracy',pct(st.validation.accuracy,4));e('Example',st.example.index);e('Classes',dn(st.example.probabilities,6))
   }else{
     const cm=100*x.raw[0],base=nav.crossing,j=Math.round(cm*100)-8900;
     copy='Start from row 5064. Move the front distance from 90 to 89 cm and watch the winning class change. Only 90 cm has a recorded answer.';
     value=cm.toFixed(2)+' cm  /  '+names[argmax(x.probabilities)]+'  ·  '+pct(Math.max(...x.probabilities));
     controls=range('distance','Step',j,0,100)+btn('flip',j===100?'89 cm':'90 cm');
     provenance=j===100?'Held-out row 5064':'Sensitivity study · no ground truth';evidence='review/navigation.json';data={reading:x,study:base};
     e('Reference',base.recorded_label+' at 90 cm');e('Front',cm.toFixed(2)+' cm');e('Other axes · m',dn(x.raw.slice(1),3));e('Scores',dn(x.probabilities,6));e('Predicted',x.predicted);e('Target',x.actual??'None for an edited distance');e('Equal leading scores',dn(base.crossing_cm,6)+' cm')
   }
 }
 if(i>=18&&i<=32){
   const {q,v,parts,column,k}=snapshot(o,d,i),terms=parts.map(f=>f.term);
   const token=parts.length?pick('mWord','Feature',terms,Math.min(o.mWord,terms.length-1)):'';
   const target=pick('mClass','Class',short,k);
   const model=pick('mModel','Representation',models,o.mModel),count=d.counts;
   const detail=()=>btn('proof','Read the trace ↗');
   evidence='review/mission.json';provenance=q?.origin||'Saved request';
   data=q;caption='AIE241  /  Mission Intelligence · recorded traces';
   if(q){
     e('Text',q.input);e('Tokens',q.tokens.join(' · '));e('Representation',v.model);e('Nonzero features',v.features.length);
     if(column){e('Selected term',column.term+' · column '+column.index);e('Document frequency',column.df+' / '+count.train);e('TF · IDF · TF-IDF',dn([column.tf,column.idf,column.tf_idf],6));
       e('Value · weight',dn(column.value,5)+' × '+dn(column.weight[k],5));e('Contribution',dn(column.contribution[k],6)+' → '+short[k])}
     e('Bias',dn(v.intercept[k],6));e('Logits',dn(v.logits,5));e(v.model+' prediction',v.label+' · '+pct(v.scores[v.label],3));
     e('Selected model · BoW',q.predicted);e('Rule',q.decision.rule_label+' · '+q.decision.status);e('Reason',q.decision.reason);
     e('Permission','Classifier permission = false · motor_output = false')
   }
   if(i===18){
     copy='“'+q.input+'.” The count model suggests '+intent(q.predicted)+'. '+(q.proposal?'A matching rule can offer the request for review. What happens if we add “do not”?':'The rule reads the negation and refuses. The winning class alone cannot authorise an action.');
     value='BoW  '+pct(q.models.BoW.scores[q.predicted])+'  /  '+(q.proposal?'Needs review':'Refused');
     controls=btn('negate',o.mKey==='0'?'Add “do not”':'Remove “do not”','primary')
   }else if(i===19){
     copy='Read the words after tokenization. The rule checks the whole request. A blocking word can prevent a proposal even when the classifier is confident.';
     value=q.tokens.join('  ·  ');controls=phrase+detail()
   }else if(i===20){
     const a=d.rows[o.mEntry];rows.length=0;data=a;
     copy='We authored 129 requests and split them before fitting. HuRIC supplies its own annotations for separate tasks. It supplies none of these intent labels.';
     value='75 train   /   20 validation   /   34 test';controls=pick('mPart','Split',splits,o.mPart)+pick('mEntry','Request number',d.rows.filter(s=>s.split===splits[o.mPart]).map(s=>[s.id,'Row '+s.id]),o.mEntry);
     e('Stored row',a.id);e('Input',a.text);e('Intent',a.expected);e('Split',a.split);e('Vocabulary','Fitted on training examples only');
     evidence='NLP/commands.csv#L'+(a.id+2);provenance='Team-authored · '+a.split
   }else if(i===21||i===22){
     copy=i===21?'A bag of words counts occurrences in a fixed training vocabulary. Pick a term to see its column. Words outside the vocabulary have no column.':'TF follows the current request. IDF uses the training documents. Select a term and compare its count with the TF-IDF feature.';
     value=column?(i===21?'“'+column.term+'”  /  column '+column.index+'  ·  count '+column.count:'“'+column.term+'”  /  '+dn(column.tf)+' × '+dn(column.idf)+' = '+dn(column.tf_idf)):'No fitted feature for this input';
     controls=token+phrase
   }else if(i===23){
     copy='Each feature contributes its value times one learned weight. For '+short[k]+', combine these contributions and add a single bias.';
     value=column?'“'+column.term+'”  /  '+dn(column.value,3)+' × '+dn(column.weight[k])+' = '+dn(column.contribution[k]):'Bias only  /  '+dn(v.intercept[k]);
     controls=token+target
   }else if(i===24){
     copy='“'+q.input+'” Each representation has its own fitted scores. Switching the comparison leaves the selected BoW model and the independent rule unchanged.';
     value=v.model+'  /  '+intent(v.label)+' '+pct(v.scores[v.label])+'  ·  rule '+intent(q.decision.rule_label);controls=model+phrase
   }else if(i===25){
     const h=d.training[models[o.mModel]],st=h.history[o.mEpoch-1];data=st;rows.length=0;
     copy='Follow the recorded losses over 180 epochs per model. The lowest validation loss selected BoW. No held-out test score was used to select an epoch.';
     value='Train '+dn(st.train)+'  /  validation '+dn(st.validation);controls=model+range('mEpoch','Epoch',o.mEpoch,1,h.history.length);
     e('Representation',models[o.mModel]);e('Epoch',st.epoch);e('Train loss',dn(st.train,7));e('Validation loss',dn(st.validation,7));e('Validation correct',st.validation_correct+' / '+count.validation);
     models.forEach(n=>e(n+' · selected','Epoch '+d.training[n].epoch+' · '+dn(d.training[n].loss,7)));
     provenance='Training and validation history'
   }else if(i===26){
     const met=d.test.scores[methods[o.mTest]];data=met;rows.length=0;
     copy='Trace true labels on the left to predictions on the right. BoW matched 28 of 34 authored test requests. The task-specific rules matched all 34 on this split.';
     value=methods[o.mTest]+'  /  '+met.correct+' of '+met.total+'  ·  macro-F1 '+dn(met.macro_f1);
     controls=pick('mTest','Method',methods,o.mTest)+btn('miss','Inspect a miss →');
     methods.forEach(name=>e(name,d.test.scores[name].correct+' / '+met.total+' · macro-F1 '+dn(d.test.scores[name].macro_f1)));
     e('True → predicted',short[o.mTrue]+' → '+short[o.mGuess]+' · '+met.confusion[o.mTrue][o.mGuess]);
     met.confusion.forEach((line,n)=>e(short[n],line.join(' · ')));provenance='Authored held-out test set'
   }else if(i===27){
     copy='“'+q.input+'” The classifier missed a refusal. The independent check blocked the request. Look at the other five failures before trusting the overall score.';
     value='Suggested '+intent(q.predicted)+'  /  rule '+intent(q.decision.rule_label);
     controls=pick('mError','Held-out error',d.missed.map(a=>'Row '+a),o.mError)+detail();evidence='NLP/errors.csv'
   }else if(i===28){
     const a=posSample(o,d),method=taggers[o.mTagger],idx=o.mPOS,score=d.pos.models[method];rows.length=0;data=a;
     copy='Compare a reference tag with a predicted one on HuRIC. These part-of-speech tags have their own evaluation. The intent classifier never uses them.';
     value=a.tokens[idx]+'  /  gold '+a.gold[idx]+'  ·  '+method+' '+a.predicted[method][idx];
     controls=pick('mTagger','Tagger',taggers,o.mTagger)+pick('mPOS','Token',a.tokens,idx);
     e('Sentence',a.original);e('Gold',a.gold.join(' · '));e(method,a.predicted[method].join(' · '));e('Correct tokens',score.correct+' / '+score.total);e('Release',a.release);
     evidence='NLP/DATA.md';provenance='Published HuRIC · held-out release'
   }else if(i===29){
     copy='“'+q.input+'” A report request can retrieve existing evidence. Changing the question changes the eligible passage. It grants no permission to move.';
     value=q.passages[0]?.title||'No passage selected';controls=pick('mLookup','Question',['Accuracy','Image scores','Navigation report','Vision report'],o.mLookup)+detail();
     q.passages.forEach(a=>e(a.title,a.text))
   }else if(i===30){
     copy='“'+q.input+'” Watch the classifier and the rule evaluate the same input independently. A plausible suggestion can still be refused.';
     value='BoW '+intent(q.predicted)+'  /  rule '+intent(q.decision.rule_label);
     controls=pick('mRule','Boundary case',['Spelling','Ambiguous','Missing target','Unsupported motor','Negation'],o.mRule)+detail()
   }else if(i===31){
     copy='Compare two saved requests, then predict which reaches review. Open Try text to run new requests in this tab. No text is sent from this page.';
     value='“'+q.input+'”  /  '+(q.proposal?'Review':q.passages.length?'Read only':'Refused');
     controls=pick('mSlot','Recorded example',['Example A','Example B'],o.mSlot)+btn('pair','Other pair')
   }else{
     const held=o.mWithheld===o.mSerial;
     copy=q.proposal?'A proposal still needs a person. Withhold it here to see the review close. The local simulator handles confirmation. This public replay has no device connection.':'This request cannot enter the confirmation stage. A report is read-only and a refusal produces no proposal.';
     value=(held?'Withheld':q.proposal?'Awaiting review':q.passages.length?'Read only':'Refused')+'  /  motor_output = false';
     controls=q.proposal?btn('withhold',held?'Review again':'Withhold')+btn('negate','Try refusal'):btn('original','Try a proposal')
   }
 }
 if(i>32){
   const q=chosen(o,d,32),point=api.active(17);
   const review=[['DIP','Case '+f.id+' · '+fixed(f.metrics[3][1],2)+' dB'],['NN',point.predicted+' · '+(point.actual?'row '+o.index:'edited distance')],['NLP',q.input+' · '+q.decision.rule_label]];
   provenance='Engineering review · separate saved inputs';
   copy=i===33?'The image, distances and words came from different records. A language rule may offer a proposal. The measurements cannot give it permission.':'A clearer pipe can move off target. One centimetre can flip a turn. A request can name a defect we never measured. The operator sees why we stopped.';
   value=i===33?'No device connected  /  motor_output = false':review[o.review].join('  /  ');
   controls=i===33?btn('gate','Review the rule')+btn('next','Return to the robot →'):pick('review','Review record',['DIP','NN','NLP'],o.review)+btn('compare','Compare','primary')+btn('restart','Restart');
   review.forEach(([name,v])=>e(name,v));e('Execution','None · motor_output = false');
   data={case:f.id,input:point.raw,request:q.input,suggestion:q.predicted,rule:q.decision.rule_label,human_confirmed:false,motor_output:false}
 }
 const title=(i===13&&record.actual===record.predicted?'A matching*turn.':heading[i]);
 const number=num(i-firstView+1)+' / '+num(finalView-firstView+1);
 const base={i,title,copy,value,controls,caption,rows,data,evidence,provenance,topic:src,notes:b.lessons[t.id]??[],number,chapter:reference?courses.code+'   /   '+(i===31?'Saved requests':t.name):i===0?'01   /   The inspection':courses.alias+'  /  '+t.name};
 return i===34&&o.recheck?compare(state,base):base
}
const menuLinks='<div class="tools"><a href="./?edition=full">Full journey</a><a href="?present=CSE281">DIP</a><a href="?present=AIE231">NN</a><a href="?present=AIE241">NLP</a><a href="?present=AIE241#evidence">Live lab</a></div>';
export function evidencePage(f){
 const t=f.topic,source=t?.course+'/main.py',shot=shots[f.i];
 let h='<h2 id="sheetTitle">'+esc(f.i===31?'Two saved requests':t?.title||'The inspection record')+'</h2><div class="eyebrow">'+esc(f.provenance)+'</div>';
 if(t)h+='<details id="practice"><summary>Rehearse this part</summary></details>';
 h+='<p class="reading">'+esc(f.copy)+'</p>';
 if(f.bands)h+='<div class="tools">'+link(f.evidence,'View the recorded values')+'</div>';
 if(t)h+='<p>'+esc(t.lecture)+'</p><p class="meta">'+esc(t.pdf)+' · pp. '+t.pages.join(', ')+(t.lab?' · '+esc(t.lab.book)+' · cell '+t.lab.cell:'')+'</p>';
 if(f.rows.length)h+='<dl>'+f.rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>';
 if(t){
   h+='<h3>Go to the calculation</h3><div class="tools">'+Object.entries(t.code).map(([fn,lines])=>link(source+'#L'+lines[0]+'-L'+lines[1],fn+' · '+lines.join('–'))).join('')+'</div>';
   h+='<div class="tools">'+link(f.evidence,'Evidence file')+link(t.course+'/README.md','Run the program')+link(t.course+'/functions.csv','Function index')+'</div>';
   if(f.notes.length){
     h+='<h3>Rehearse this stop</h3><p class="meta">Speaking slots are open. Each example below refers to the baseline, even after you change a selection.</p>';
     for(const n of f.notes)h+='<details><summary>'+esc(n.slot+' · '+n.question)+'</summary><p>'+esc(n.answer)+'</p><p class="meta">'+esc(n.record)+'</p></details>'
   }
 }else h+='<p>The navigation and Mission Intelligence projects are under review. The three courses use separate inputs and evaluation procedures. The public presentation plays back evidence. Live files, new text, course handouts and device controls stay local.</p>'+menuLinks;
 if(f.data){
   h+='<h3>Inspect this selection</h3><div class="tools">'+btn('export','Download JSON')+btn('reset','Restore baseline')+'</div><details id="raw"><summary>Show the underlying values</summary><pre></pre></details>'
 }
 h+='<div class="tools">'+link('DATA.md','Data register')+link('SHA256SUMS','Checksums')+link('','Source on GitHub')+'</div>';
 h+='<p class="meta">Recorded examples only. Local controls do not retrain any model. No hardware access or motor output.</p>';
 return h
}
export function directory(i,s,motion){
 let h='<h2 id="sheetTitle">Choose a <em>stop.</em></h2>'+menuLinks+
   '<p class="meta">The full journey links PipeFollow, the navigation study and action readback. The 15 language stops are shared with AIE241. Open the earlier classifier for comparison.</p>'+
   (!course||course==='AIE241'?'<div class="tools"><a href="?present=AIE241&edition=study">Readback · 15 stops</a><a href="?present=AIE241&edition=study&baseline=1">Earlier classifier · 15 stops</a></div>':'')+
   '<p class="meta">Scroll or use the arrows. Space plays the journey. L opens the lab. E opens Evidence. Press T at a course stop to rehearse or G to explore the Transformer in the NLP or full route. Esc returns to the scene.</p>'+
   (!course?'<div class="tools">'+btn('compare','Compare at the turn')+'</div>':'')+'<div class="routegrid">';
 for(const t of shots.slice(firstView,finalView+1))h+='<button data-jump="'+t.i+'" '+(i===t.i?'aria-current="step"':'')+'><b>'+num(t.i-firstView+1)+'</b> '+esc(t.i===31?'Saved requests':t.name)+'</button>';
 h+='</div><h3>Presentation controls</h3><div class="tools">'+btn('motion',motion?'Reduce motion':'Allow motion')+btn('reset','Restore baseline')+'</div>';
 for(const k of ['speed','pace','damping','zoom','yaw','tilt','light','res','spread','links','fold','filament']){
    const [min,max,def,step,title]=screenOptions[k];
    h+='<label class="setting">'+esc(title)+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+s[k]+'" data-setting="'+k+'"><output>'+Number(s[k].toFixed(3))+'</output></label>'
 }
 return h+'<p class="meta">Camera and lighting change the view only. Your selections last until you refresh.</p><div class="tools">'+link('','Source')+link('DATA.md','Data register')+link('check.py','Checks')+'</div>'
}
