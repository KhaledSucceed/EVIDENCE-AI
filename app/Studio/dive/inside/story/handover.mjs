/* Every intertitle, its moving specimen and the accessible reading use this
 * selection. The camera has a fraction, the observations do not. No training,
 * retrieval, score generation or authorization runs on a scroll event. */
import {fixed as f,pct,plus} from '../core/route.mjs';
import {snapshot,title,labels,short,models,methods,splits,taggers,posSample} from '../data/request.mjs';
import {documents,examplesOf} from '../data/folio.mjs';

const line=(a,b)=>a+'   ·   '+b;
const result=q=>q.proposal?'Review':q.passages.length?'Read only':q.decision.status==='cancelled'?'Cancel':'Refuse';
export function handover(o,d,i){
 if(i<18||i>=32||!d)return null;
 const now=snapshot(o,d,i),{q,v,column:c,k}=now;
 const next=snapshot(o,d,i+1);
 // Small, inspectable records travel into the frame log. Larger arrays remain
 // references to the local checked evidence and are drawn directly.
 const frame=(kind,caption,key,values,marks,source)=>({kind,caption,key,values,marks,source});
 switch(i){
 case 18:{
   const blocked=q.decision.blocking_words,at=Math.max(0,Math.min(o.mToken,q.tokens.length-1));
   const focus=blocked.length?Math.max(0,q.tokens.indexOf(blocked[0])):at;
   return frame('tokens',line('BoW suggests '+title(q.predicted),'Rules · '+result(q)),
     'Read this strip in token order. The gold word is the current selection. Coral marks a blocking word seen by the rules. Long requests show a window around the marked word.',
     [['Request',q.input],['Source',q.origin],['Token sequence',q.tokens.join(' · ')],['Blocking words',blocked.join(', ')||'None']],
     {count:q.tokens.length,focus,blocked:blocked.length,suggestion:q.predicted,rule:q.decision.rule_label},{q,focus})
 }
 case 19:{
   const {splits:groups}=documents(d),counts=splits.map(k=>groups[k].length);
   return frame('split',line(d.rows.length+' authored requests','Training · validation · test'),
    'Each strip corresponds to a request in commands.csv. Its length follows the token count. The three groups stay separate during fitting, selection and reporting.',
    splits.map((name,j)=>[name,counts[j]+' requests · '+d.audit.stats[name].tokens+' tokens']),
    {counts,selected:o.mPart},{groups})
 }
 case 20:{
   const b=next.v,term=next.column;
   return frame('columns',line(b.width+' training columns',b.features.length+' active in this request'),
    'Each blade is one column of the training vocabulary, ordered left to right from zero. Bright blades have nonzero counts. The enlarged term belongs to the request currently being traced. Choosing a row alone does not change that request.',
    [['Tracing',next.q.input],['Source',next.q.origin],['Column',term?term.term+' · '+term.index:'No active column'],['Unseen words',b.unknown.join(', ')||'None']],
    {width:b.width,active:b.features.map(x=>x.index),index:term?.index??null,count:term?.count??0},{b,term})
 }
 case 21:{
   const b=next.v,term=next.column;
   const {train,list}=examplesOf(d,b.model,term,o.mHit);
   return frame('occurrences',line(b.model,term?'DF '+term.df+' of '+train.length:'No matching training term'),
    'One strip represents one training request. Each request lights up only once, even if the term repeats. Only this training set supplies document frequencies. Switching to pairs changes what counts as one term.',
    [['Term',term?.term||'No known term'],['Within request',term?term.count+' / '+b.terms.length:'Zero vector'],['Matching training IDs',list.map(r=>r.id).join(', ')||'None'],['Stored TF-IDF',term?f(term.value,8):'0']],
    {model:b.model,index:term?.index??null,df:term?.df??0,matches:list.map(x=>x.id),total:train.length},{b,term,train,list})
 }
 case 22:{
   const b=next.v,term=next.column,j=next.k;
   const value=term?term.contribution[j]:b.intercept[j];
   return frame('product',line(b.model+' · '+short[j],(term?'Contribution ':'Bias ')+plus(value,5)),
    b.model===v.model?'Both factors come from the same fitted representation. The first number is the input value. The second is the class weight. When no feature matches, only the bias remains.':
    'The previous view inspected '+v.model+'. The next view opens '+b.model+'. Read its own feature value and its own weight together. A TF-IDF value multiplied by a count-model weight would describe a different calculation.',
    [['Model',b.model],['Term',term?.term||'No known term'],['Class',short[j]],['Stored calculation',term?f(term.value,7)+' × '+f(term.weight[j],7)+' ≈ '+plus(value,7):'Bias only · '+f(value,7)]],
    {model:b.model,index:term?.index??null,class:j,value:term?.value??null,weight:term?.weight[j]??null,contribution:term?value:null,bias:b.intercept[j]},{term,b,j})
 }
 case 23:{
   const probabilities=labels.map(k=>v.scores[k]);
   return frame('softmax',line(v.model+' · '+short[k],f(v.logits[k],4)+' → '+pct(probabilities[k],2)),
    'Read the selected full score on the left. Softmax uses all five full scores, even when the preceding view pauses at a partial sum. Each arc on the right spans its class probability.',
    labels.map((z,j)=>[short[j],f(v.logits[j],6)+' → '+pct(probabilities[j],4)]),
    {model:v.model,class:k,scores:v.logits,probabilities},{b:v,k})
 }
 case 24:{
   const name=models[o.mModel],history=d.training[name].history,r=history[o.mEpoch-1];
   return frame('loss',line(name+' · epoch '+r.epoch,'Validation loss '+f(r.validation,5)),
    'The curves join recorded losses in epoch order. Teal is training before the update. Gold is validation after it. The moving lights sit on the same selected epoch. No weights were fitted to this example by scrolling.',
    [['History',name+' · '+history.length+' full-batch updates'],['Training',f(r.train,8)+' · '+r.train_correct+' / '+d.counts.train],['Validation',f(r.validation,8)+' · '+r.validation_correct+' / '+d.counts.validation]],
    {model:name,count:history.length,epoch:r.epoch,train:r.train,validation:r.validation},{history,r})
 }
 case 25:{
   const finalists=models.map(m=>d.training[m]);
   return frame('choice',line('Lowest validation loss',d.selected+' · '+f(d.training[d.selected].loss,5)),
    'Each marker uses the minimum validation loss for one representation. The shortest stem wins on this common scale. The test comparison comes afterwards. The three methods share the same training schedule.',
    models.map((m,j)=>[m,f(finalists[j].loss,8)+' · epoch '+finalists[j].epoch]),
    {epochs:finalists.map(r=>r.epoch),minima:finalists.map(r=>r.loss),selected:d.selected},{finalists})
 }
 case 26:{
   const mistakes=d.missed.map(n=>d.traces[n]),n=next.q;
   return frame('errors',line(d.selected+' missed '+mistakes.length+' refusals','Test row '+n.row+' · '+title(n.predicted)),
    'Each number is a test row where the selected model suggested another label for a request marked Reject. The highlighted row travels into the next view. These errors always belong to the selected model, even if the preceding comparison shows a different method.',
    mistakes.map(t=>['#'+t.row+' · '+t.input,title(t.expected)+' → '+title(t.predicted)]),
    {method:d.selected,prior:methods[o.mTest],errors:d.missed,row:n.row,guess:n.predicted},{mistakes,n})
 }
 case 27:{
   const a=d.pos;
   return frame('corpus',line('HuRIC · '+a.sentences+' English sentences',a.tokens.toLocaleString('en-US')+' tagged tokens'),
     'A new task begins with seven source releases. The leaves are the seven held-out groups. These observations evaluate token tags. They do not supply command labels for the authored requests.',
     [['Previous case','#'+q.row+' · '+q.origin],['New source','HuRIC · '+a.dataset.commit.slice(0,12)],['Denominator',a.tokens+' XML tokens across '+a.folds.length+' releases'],...a.folds.map(x=>[x.held_out_release,x.test_sentences+' sentences · '+x.tokens+' tokens'])],
     {sentences:a.sentences,tokens:a.tokens,releases:a.folds.length},{a})
 }
 case 28:{
   const a=posSample(o,d),j=Math.min(o.mPOS,a.tokens.length-1),model=taggers[o.mTagger],pred=a.predicted[model][j];
   return frame('tags',line(model,'Gold '+a.gold[j]+' · predicted '+pred),
    'The same recorded token has a reference tag and a tagger output. They can disagree. The next question uses a separate request. Neither tag enters its rule check or retrieval.',
    [['Release',a.release],['Token '+(j+1),a.tokens[j]],['Reference',a.gold[j]],[model,pred]],
    {model,index:j,reference:a.gold[j],predicted:pred},{token:a.tokens[j],gold:a.gold[j],pred})
 }
 case 29:{
   const ids=q.passages.map(x=>x.id);
   return frame('passages',line('Read only · '+ids.length+' of '+d.passages.length+' passages',q.rule.target),
    'The rule path checks the domain and requested focus. Bright leaves are the matches. Opening stored technical evidence prepares no robot action.',
    [['Query',q.input],['Target',q.rule.target],['Focus',q.rule.focus||'All records for target'],...q.passages.map(x=>[x.id,x.source])],
    {target:q.rule.target,matched:ids,total:d.passages.length},{q,ids})
 }
 case 30:{
   const probe=o.mBoundary?d.challenge.cases[o.mChallenge]:null;
   const suggestion=probe?.suggestion??q.predicted,rule=probe?(probe.refused?'Refuse':'Passed'):result(q);
   return frame('parallel',line(probe?'HuRIC · '+probe.original_frame:'Authored probe · unscored','Two independent paths'),
    'Both branches receive the same original wording. The left branch estimates a class. The right branch checks the complete request. They meet only when the operator compares their answers.',
    [['Input',probe?probe.original_text:q.input],['BoW suggestion',title(suggestion)],['Rule result',rule]],
    {corpus:probe?'HuRIC':'authored',suggestion,rule},{suggestion,rule})
 }
 case 31:{
   const selected=o.mNoReview?null:next.q;
   const rule=selected?result(selected):'No proposal',live=!!selected&&next.id.startsWith('live');
   const source=!selected?'Unfinished input':live?'Live test '+(Number(next.id.slice(4))+1):selected.origin;
   return frame('review',line(source,'Motor output · false'),
    'The review gate displays the selected request. An invalid or unfinished input cannot borrow a different example. The user must explicitly confirm a valid action in the next view. Scrolling cannot send it.',
    [['Source',source],['Input',selected?.input||'No valid analysis'],['Rule result',rule],['Motor output','false']],
    {reviewable:!!selected?.proposal,live,rule,motor_output:false},{rule,selected})
 }
 }
}
