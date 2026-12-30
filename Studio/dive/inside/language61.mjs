import {read as verified61} from './replay-bank.mjs';
/* Curate the actual AIE241 readback study for the same fifteen camera positions.
   All judgments are read from the lesson file. This module never infers a tag. */
import {fname,fmt} from './seminar-tools.mjs';
const methods=Object.keys(fname);
const title=['Move the negative','A request has parts','Whose words?','Inside an Egyptian verb','Change the units','Repeated actions','Self-attention','Validation first','Complete records','Find the missing role','Published language','Test the choice','Request or finding?','Search the evidence','Human review'];
const lines=['2443-2492','2164-2183','2184-2221','2050-2103','2135-2159','2222-2255','2341-2363','2392-2413','2374-2385','2424-2442','2105-2134','2494-2506','2443-2492','2516-2536','2589-2670'];
const allTags=x=>x.map(v=>v.join(' · ')).join('   /   ');
const actions=a=>a.map(t=>[t.polarity,t.action,t.target||'—',t.condition].filter(Boolean));
const tokenTape=(q,method)=>q.units.map((u,i)=>[u,q.passes[method].tags[i]]);
const order=['train','validation','test'],sets=['Training','Validation','Test'];
const fmtShare=s=>fmt(100*s,1)+'%';
const eq=(v,k)=>v.exact+' / '+v.n+(k?' · '+fmt(v.f1,3)+' F1':'');
const tabs=['Unigram','Bigram','Attention'];
const cmp=(stats)=>methods.map(k=>[fname[k],stats[k].exact,stats[k].n,eq(stats[k])]);
const buildRows=(items)=>items.map(t=>[t[0],t[3]]);
const mainRoot='https://github.com/KhaledSucceed/EVIDENCE-AI/blob/49d91b842e0a8cb518433be46a367ee115376895/';
const api='NLP/main.py';
const link=t=>[api+' · '+t.replace('-','–'),mainRoot+api+'#L'+t.replace('-','-L')];
export async function study61(){
 const d= JSON.parse(new TextDecoder().decode(await verified61('review/seminar.json','cdd018bd2798f2ab0a617b9e155bc1c72e16735d34cbd2020f3533988f95ad0f')));
 if(d.commands?.[3]?.passes?.context?.tags?.length!==9||!d.studies?.huric?.context||d.review?.tile?.scores?.flat().length!==64)throw Error('Unexpected language archive.');
 return d
}
export function readback61(d,j,i,position=6){
 const u=i-18,{commands:a,studies:s,partition:part,validation:v,corpus:c,questions:q,failures}=d;
 const lesson=d.sheets.AIE241[[0,0,3,1,1,2,2,3,3,3,4,4,5,5,5][u]];
 const refs=`NLP Full Lec..pdf pp. ${u===0&&j===2?'34, 48–49, 62, 68, 265–267, 290–291, 308–309':lesson.pages}. ${api} ${lines[u].replace('-','–')}.`;
 const cue=(head,copy,value,choices,visual,rows,qa,extra=[],origin='Authored study · stored reading')=>({
  chapter:'AIE241  /  '+title[u],title:head,copy,value,choices,data:{kind:'readback',unit:u,title:title[u],choice:j,...visual},
  refs,links:[link(lines[u]),...extra.map(link),['Lecture and course guide references',mainRoot+'NLP/README.md'],['Recorded tables',mainRoot+'review/seminar.json']],
  rows:[...rows,['Source',origin],['Review','No order is sent to a motor.']],qa,provenance:origin,caption:origin,currentStudy:true
 });
 const cards=(bands,legend,extra={})=>({form:'bands',bands,legend,...extra});
 const tubes=(stats,legend,sel,extra={})=>({form:'rates',stats,legend,sel,...extra});
 const show=(q,method)=>[['Wording',q.text],['Units',q.units.join(' · ')],['Tagger',fname[method]],['Tags',q.passes[method].tags.join(' · ')],['Grouped actions',allTags(actions(q.passes[method].actions))||'None']];
 const display=(a,b,tone='pos')=>({a,b,tone});
 const grouped=r=>actions(r.passes.context.actions).map(([p,t,y])=>
  display(t+' '+y,p==='avoid'?'PROHIBITED':'REQUESTED',p==='avoid'?'neg':'pos'));
 if(u===0){
  const r=a[j];
  return cue(j===2?'Which action*is refused?':'What does*“not” stop?',j===2?'Enhance the image. Do not follow the wall. In this Egyptian request the negative is part of the second verb.':'Move “do not” to the other clause. The two actions stay the same. Which one should the operator refuse?',
  '“'+r.text+'”',['First order','Reverse it','مصري'],
  cards(grouped(r),'Bigram + backoff  /  grouped roles',{words:tokenTape(r,'context')}),show(r,'context'),
  ['Why is this different from classifying a sentence?','We return an ordered list of actions, polarities and targets. A sentence can request one operation and forbid another. The old classifier supplied one label.'],j===2?['2050-2103','2164-2183']:['2164-2183'])
 }
 if(u===1){
  const r=a[[4,5,10][j]],obj=r.passes.context.actions[0];
  return cue('What did we*ask for?',j===0?'“For cracks” states what to inspect for. The language record cannot establish a crack.':j===1?'“It” has no clear target here. Ask the operator to name the object.':'One pipe, two opposing instructions. The tagger reads both. The review check asks the operator to choose.',
  '“'+r.text+'”',['Condition','Ambiguity','Conflict'],
  cards(j===2?[...grouped(r),display(r.status,'REVIEW','neutral')]:[display(obj.action,'ACTION'),display(obj.target||'Unresolved','TARGET',obj.target?'neutral':'neg'),display(obj.condition||r.status,obj.condition?'REQUESTED CONDITION':'REVIEW',obj.condition?'neutral':'neg')],'Read back what the words say'),[...show(r,'context'),['Check',r.questions.join(' · ')||r.limit]],
  ['Who asks for clarification?','The model predicts roles. Explicit checks after grouping flag missing targets, conflicting instructions and conditions.'],['2443-2492'])
 }
 if(u===2){
  const p=part.split,split=order[j],tot=order.reduce((z,k)=>z+p[k].rows,0);
  const stats=order.map((k,m)=>[sets[m],p[k].rows,tot,String(p[k].rows)]);
  return cue('Whose*words?', 'English and Egyptian Arabic commands were written for this task. The role labels were kept separate from the words. Published English comes later.',
  `${sets[j]} · ${p[split].language.en} English + ${p[split].language.arz} Egyptian Arabic`,sets,tubes(stats,'Controlled requests · '+tot+' rows',j),[...buildRows(stats),['Protocol',d.protocol.mission],['Origin',d.protocol.origin],['Selection',d.protocol.selection]],
  ['Are these field conversations?','No. They are controlled prompts with fixed roles. We report published HuRIC commands separately and state where their language differs.'],['2392-2413'],'Authored commands · three fixed partitions')
 }
 if(u===3||u===4){
  const split=j!==1,r=(split?a:d.plain)[2],at=2,parts=r.parts[at];
  if(u===3){
   const idx=r.parts.slice(0,at).flat().length;
   const focus=parts.map((word,id)=>[word,r.passes.context.tags[id+idx]]);
   return cue('Inside*one verb.',split?'The project list maps this spelling to four units. The tagger marks the negative cue and the action to avoid.':'Keep the joined spelling. The bigram model loses the prohibition in this request.',
   '“'+r.text+'”',['Split form','Whole word'],
   cards(focus.map(([word,tag])=>display(word,tag.toUpperCase(),tag==='avoid'||tag==='negator'?'neg':'neutral')),'Surface form · '+r.surface[at],{rtl:true}),[...show(r,'context'),['Surface words',r.surface.join(' · ')],['Parts',parts.join(' + ')]],
   ['Does this cover Egyptian Arabic generally?','No. A finite course-project list splits specified verb forms. The word-role projection merges the units back before scoring.'],['2135-2148'])
  }
  const stats=['plain','split'].map((k,t)=>{const z=s[k].context.overall;return [t?'Split forms':'Whole words',z.exact,z.n,eq(z)]});
  return cue('Did splitting*help?', 'Keep the same 84 held-out sentences and the same tagging method. Score at word level so making extra pieces earns no extra credit.',
  `${stats[j][0]} · ${stats[j][3]} complete readings`,['Whole words','Split forms'],
  tubes(stats,'Exact records · bigram + backoff',j),[...buildRows(stats),['Language coverage','36 English and 48 Egyptian Arabic test requests.'],['Evaluation','All scored spans must match in order, including start, end and role. Filler and explicit cues are excluded.']],
  ['Why might the same method change?','The pieces change vocabulary and context. This is a comparison of two representations fitted on the same training requests.'],['2374-2385','2424-2442'],'Controlled mission test · exact records')
 }
 if(u===5){
  const r=a[3],m=methods[j],tr=r.passes[m],positions=[0,6],tags=positions.map(k=>tr.tags[k]);
  const bands=positions.map((k,i)=>display('inspect · '+(i?'B':'A'),tags[i].toUpperCase(),tags[i]==='avoid'?'neg':'pos'));
  const rows=positions.map((k,col)=>[`Unit ${k+1} · ${r.units[k]}`,tr.steps?`Previous tag ${tr.steps[k].previous||'START'} · ${tr.steps[k].via} → ${tags[col]}`:`Encoder → ${tags[col]}`]);
  return cue('Same verb.*Two roles.', '“Inspect pipe A but do not inspect pipe B.” Compare the two occurrences. The bigram tagger can use the preceding predicted role.',
  fname[m]+' · '+tags[0]+' → '+tags[1],tabs,
  cards(bands,'Predicted roles · positions 1 and 7',{words:tokenTape(r,m)}),[...rows,...show(r,m)],
  ['What happens when a bigram is missing?','The implementation backs off to a unigram entry, then to its default role. A missing pair does not create a new training example.'],['2443-2492'])
 }
 if(u===6){
  const r=a[3],z=r.passes.attention,head=j===1?1:0,query=j===2?0:position;
  const weights=z.attention[head][query],max=weights.indexOf(Math.max(...weights)),top=z.tags[query];
  const score=z.probabilities[query][z.labels.indexOf(top)];
  const other=r.passes.context.tags[query];
  const copy=query===6?'The second “inspect” should be refused. The encoder tags it as wanted. Select a word to trace its attention, then check the separate role prediction.':
   `Each arc shows one attention weight for “${r.units[query]}”. The output layer scores its roles separately. Choose a word or switch heads.`;
  return cue('Where does*it look?',copy,
   `Role · ${top} ${fmtShare(score)}   /   Bigram · ${other}`,['Head 1','Head 2','First verb'],
   {form:'attention',tokens:r.units,weights,query,head,hot:max,role:top,roleScore:score,baseline:other,roleScores:z.probabilities[query],roles:z.labels,
    legend:`Head ${head+1}   /   strongest  ·  ${r.units[max]} (${max+1}) ${fmtShare(weights[max])}`},
   [...show(r,'attention'),...weights.map((w,n)=>[`${n+1} · ${r.units[n]}`,fmtShare(w)]),['Role probabilities',z.labels.map((l,k)=>l+' '+fmtShare(z.probabilities[query][k])).join(' · ')]],
   ['Does the largest attention weight explain the decision?','It measures how one query mixes positions in one head. It is not a final role probability or proof of the cause of a prediction.'],['2256-2340'])
 }
 if(u===7){
  const {epoch,validation,selected}=v.split,r=d.attention[[0,epoch-1,d.attention.length-1][j]];
  return cue('Stop before*the test.', 'Follow the attention encoder through training. Keep its lowest validation loss. Then compare taggers by complete validation records.',
   `Epoch ${r[0]} · training ${fmt(r[1],3)} · validation ${fmt(r[2],3)}`,['First','Minimum','Last'],
   {form:'history',series:d.attention,focus:r[0]-1,legend:'Training and validation loss · saved epochs'},
   [['Saved encoder epoch',epoch],...buildRows(cmp(validation)),['Chosen tagger',fname[selected]],['Selection rule',d.protocol.selection],['Validation token matches',r[3]+' / '+r[4]]],
   ['Did you choose the tagger by test score?','No. Encoder checkpointing uses validation loss. Tagger selection compares exact validation records and then role-span F1.'],['2256-2340'],'Split forms · encoder training history')
 }
 if(u===8||u===11){
  const key=u===8?'split':'huric',model=methods[j],test=Object.fromEntries(methods.map(k=>[k,s[key][k].overall]));
  const stats=cmp(test),pick=v[key].selected;
  return cue(u===8?'A whole*reading.':'The winner*changes.',u===8?'Every scored role span must match. An otherwise strong reading can miss the condition that matters. Compare all three taggers.':'HuRIC validation chose bigram. Unigram later matched more complete test requests. Changing our choice now would use test evidence.',
  fname[model]+' · '+eq(test[model],true),tabs,tubes(stats,u===8?'Mission test · exact readings':'HuRIC · Rockin2 · exact readings',j),
  [...methods.map(m=>[fname[m]+' · validation',eq(v[key].validation[m],true)]),...methods.map(m=>[fname[m]+' · test',eq(test[m],true)]),['Selected before testing',fname[pick]],['Protocol',d.protocol.span]],
  ['How can F1 be high when some requests fail?','F1 credits matching role spans. A complete record needs every scored span. Even one missed condition breaks that record.'],['2392-2413'],u===8?'Controlled test · 84 requests':'Published English · HuRIC 2.1')
 }

 if(u===9){
  const fail=failures[[0,2,5][j]],idx=fail.gold.findIndex((v,k)=>v!==fail.predicted[k]);
  const marks=[display(fail.raw[idx],'WORD '+(idx+1),'neutral'),display(fail.gold[idx],'EXPECTED ROLE'),display(fail.predicted[idx],'PREDICTED ROLE','neg')];
  return cue('One role*goes missing.',j===1?'The negative cue survives. The prohibited action does not. Show the expected role next to the actual output.':'The tagger missed a condition. Saying that an inspection was requested loses what the operator asked to check for.',
   '“'+fail.text+'”',['Corrosion','Never','الصدأ'],cards(marks,'Held out · '+fail.id),
   [['Record',fail.id],['Text',fail.text],...fail.raw.map((w,k)=>[`${k+1} · ${w}`,fail.gold[k]+' → '+fail.predicted[k]])],
   ['Should a later rule turn this into a correct model prediction?','No. Review can stop an inappropriate action. The role error stays in the measured model result.'],['2364-2385'],'Controlled mission test · recorded error')
 }
 if(u===10){
  const r=c[j],z=r.passes[r.selected],p=part.huric,idx=r.words.findIndex((w,k)=>z.predicted[k]!==r.gold[k]);
  const deck=r.words.map((word,k)=>[word,z.predicted[k],r.gold[k]]);
  return cue('Beyond our*wording.', 'Read one published English command. Here the task is action and argument tagging. It does not test Egyptian negation.',
   '“'+r.text+'”',['Magazine','Cabinet'],
   {form:'corpus',tokens:deck,focus:idx,legend:z.exact?'All scored spans matched':'Review the highlighted difference'},
   [['Source',r.path],['Protocol',d.protocol.huric],['Training / validation / test',order.map(k=>p[k].rows).join(' / ')],...deck.map(([w,predicted,gold],k)=>[`${k+1} · ${w}`,gold+' → '+predicted])],
   ['Why separate HuRIC?','It supplies published English requests, its own annotation and a release-based split. The task and language differ, so pooling the scores would hide what each result means.'],['2364-2385','2494-2506'],'HuRIC 2.1 · Rockin2 test · '+r.path)
 }
 if(u===12){
  const r=d.review.tile,scores=r.scores.flat(),peak=scores.indexOf(Math.max(...scores)),idx=j===2?scores.indexOf(Math.min(...scores)):peak;
  return cue('A request.*A finding?', '“Inspect the pipes for cracks.” A condition in the sentence is a request. The recorded image model scores 64 tiles and has no crack labels.',
   j===0?`${r.flagged} / 64 at or above ${r.threshold}`:`Row ${1+(idx>>3)} · column ${1+(idx%8)} · ${fmt(scores[idx],5)}`,
   ['At threshold','Highest','Lowest'],
   {form:'tiles',scores,threshold:r.threshold,highlight:j?idx:-1,legend:'Atto · original RGB · tile scores'},
   [...show(a[4],'context'),['Model',r.model],['Source','One benchmark still from the training source. Use it to check wiring only.'],['64 scores',scores.map(v=>v.toFixed(5)).join(' · ')],['Threshold',r.threshold],['Flag count',r.flagged],['Image digest',d.review.digest]],
   ['Does a high score establish the location of a crack?','No. This model gives one score per tile. The register has no verified defect field or defect mask.'],['2537-2588'],'Engineering bridge · one training-source still')
 }
 if(u===13){
  const method=j===1?'tfidf':'counts',r=q.atto[method][j===2?8:0];
  const stats=r.ranking.map(x=>[x.field,x.score,1,fmt(x.score,4)]);
  return cue('Which field*answers?', 'Rank the evidence passages by cosine similarity. Then check the scope and fetch the measured value. Similarity itself is not a tile score.',
  '“'+r.text+'”',['Counts','TF-IDF','مصري'],
  tubes(stats,'Similarity to this question  /  '+(method==='counts'?'counts':'TF-IDF'),0),
  [['Question',r.text],['Method',method],...r.ranking.map(x=>[x.field,fmt(x.score,5)+' · '+x.words.join(' · ')]),['Field',r.key||'Withheld'],['Answer',r.answer||r.reason],['Source',r.source||'No supported field']],
  ['Why separate retrieval from answering?','An overlapping word can retrieve the wrong field. The answer must come from the matching record and be withheld when the field is missing.'],['2589-2670'],'Recorded fixture · evidence retrieval')
 }
 const r=q.atto.counts[[2,0,1][j]],qa=d.qa.scores.counts;
 const bands=r.answer?[display(r.key,'VERIFIED FIELD'),display(j===1?d.review.tile.flagged+' / 64':'R'+d.review.tile.peak[0]+' · C'+d.review.tile.peak[1],j===1?'FLAGGED':'HIGHEST SCORE')]:[display('Cracks','REQUESTED CONDITION','neutral'),display('No record','ANSWER WITHHELD','neg')];
 return cue('What can*we sign?',r.answer?'This question asks for one stored measurement. Read it aloud and check its source before including it in a report.':'The operator requested a crack inspection. We can return a count of flagged tiles. We cannot report that a pipe has a crack.',
  '“'+r.text+'”',['Cracks','Flag count','Peak tile'],cards(bands,'Human review  /  motors off'),
  [['Question',r.text],['Response',r.answer||r.reason],['Reason',r.reason],['Source',r.source||'No field for the requested finding'],['Whole QA test',qa.correct+' / '+qa.total],['Correct supported fields',qa.right_key+' / '+qa.answerable],['Withheld',qa.withheld+' / '+qa.unanswerable],['Later authored challenge','Two new questions about holes incorrectly retrieved tile counts. The operator must check the field before using a live answer.']],
  ['Did all unsupported questions get blocked?','All 12 in the frozen test did. Two later authored probes about holes returned unrelated counts. The live interface asks for confirmation on unfamiliar phrasings.'],['2675-2697'],'Recorded question · operator review')
}
export const naming61=title;
