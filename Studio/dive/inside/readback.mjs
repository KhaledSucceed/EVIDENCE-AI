import {safe,fmt,pct,press,choices,lead,foot,badge,fname,spark,previousNext} from './seminar-tools.mjs';
const methodList=Object.entries(fname);
// This display-only index contains no answers. It is read after inference.
export function sourceLabel57(d,s){
 const c=s.current,table=d.known?.[c?.kind]||{},key=(c?.surface||c?.words||[]).join(' ');
 const match=Object.hasOwn(table,key)?table[key].join(' · '):'';
 const origin=s.provenance||'Operator input';
 return match?(origin==='Typed input'?'Typed · matches ':'')+match:origin
}
export const tag=t=>({want:'Requested',avoid:'Forbidden',other:'Other',negator:'Negative cue',action:'Action',target:'Target',condition:'Condition',argument:'Argument'})[t]||t;
const chip=(w,t)=>`<bdi class="ss-${t}" dir="auto">${safe(w)}</bdi>`;
export function actions57(list){
 if(!list.length)return foot('No complete action to read back. Ask for an explicit verb and target.');
 return `<div class="ss-actions">${list.map(a=>`<div class="ss-${a.polarity}">
 <small>${tag(a.polarity)}</small><bdi dir="auto">${safe(a.action)} ${a.target?safe(a.target):'…'}</bdi>
 ${a.condition?'<span>Requested condition · <bdi dir="auto">'+safe(a.condition)+'</bdi></span>':''}
 </div>`).join('')}</div>`
}
export function tokens57(words,tags,index=-1,role='unit',other=null,source=null){
 return `<div class="ss-tokens" dir="${/[\u0600-\u06ff]/.test(words[0])?'rtl':'ltr'}">${words.map((w,i)=>{
   const different=other&&other[i]!==tags[i];
   const inner=`<bdi dir="auto">${safe(w)}</bdi><small>${tag(tags[i])}</small>${other?'<small class="'+(different?'ss-avoid':'ss-ref')+'">'+tag(other[i])+'</small>':''}`;
   return index===-1?`<span class="ss-${tags[i]}"${source==='fused'&&i>=2&&i<=5?' data-fragment61':''}>${inner}</span>`:press(role+'-'+i,inner,i===index,`class="ss-${tags[i]}" ${source==='history'&&i===index-1?'data-history61 ':''}aria-label="Token ${i+1} · ${safe(w)} · ${tag(tags[i])}"`)
 }).join('')}</div>`
}
export function trace57(c,method,i,h=0,live=false){
 const r=c.passes[method],words=c.units;
 i=Math.min(words.length-1,Math.max(0,i));
 const tokens=tokens57(words,r.tags,i,live?'liveunit':'unit',null,method==='context'&&i>0?'history':null);
 if(method!=='attention'){
   const s=r.steps[i];
   const history=method==='word'?'Word only':s.previous?'Previous tag · '+tag(s.previous):'Start of sentence';
   return tokens+`<div class="ss-route"><div>${safe(history)}<strong dir="auto">${safe(s.token)}</strong></div><i>→</i>
   <div>Used here<strong>${safe(s.via)}</strong></div><i>→</i><div>Prediction<strong class="ss-${s.label}">${tag(s.label)}</strong></div></div>`+
   foot(method==='word'?'The same observed word receives the same lookup, wherever it occurs.':s.via==='bigram'?'A learned entry matched this token and the preceding predicted tag.':s.via==='unigram'?'The Bigram did not match here. The Unigram fallback supplied the role from this word alone.':'No learned entry matched. The Default tagger supplies the fallback role.')
 }
 const att=r.attention[h][i],prob=r.probabilities[i];
 return tokens+`<div class="ss-head">${choices([[0,'Head 1'],[1,'Head 2']],live?'livehead':'head',h,'Attention head')}<span>${safe(words[i])} · ID ${r.token_ids[i]} · row sum ${fmt(att.reduce((a,b)=>a+b,0),4)}</span></div>
 <div class="ss-heat">${att.map((v,j)=>`<span style="--a:${Math.min(.85,.05+v*.78)};--magnitude61:${(v*100).toFixed(5)}%"><bdi dir="auto">${safe(words[j])}</bdi><b>${fmt(v,3)}</b></span>`).join('')}</div>`+
 foot(`Predicted ${tag(r.tags[i])} · ${pct(Math.max(...prob))} after the output layer. The row above shows attention over tokens.`)+
 `<details class="ss-classprob"><summary>Output probabilities for <bdi dir="auto">${safe(words[i])}</bdi></summary>
 <div>${prob.map((p,j)=>`<label class="ss-${r.labels[j]}"><span>${tag(r.labels[j])}</span><meter min="0" max="1" value="${p}"></meter><b>${p>0&&p<.0001?'&lt;0.01%':pct(p)}</b></label>`).join('')}</div>
 <p>Softmax over ${prob.length} roles · sum ${fmt(prob.reduce((a,b)=>a+b,0),4)}. Switching heads only changes which attention row you inspect.</p></details>`
}
function dataBars(run,selected='context'){
 return `<div class="ss-tally"><div><span>Test method</span><span>Exact</span><span>Span F1</span></div>${methodList.map(([k,name])=>{
   const s=run[k].overall;return `<div class="${k===selected?'ss-picked':''}" style="--correct:${100*s.exact/s.n}%"><span>${name}</span><span>${s.exact}/${s.n}</span><span>${fmt(s.f1,3)}</span></div>`
 }).join('')}</div>`
}
export function buildLanguage(d,s,i){
 const v=d.validation.split,raw=d.studies.plain.context.slices,split=d.studies.split.context.slices;
 if(i===0){
   const cmd=d.commands[s.rev],r=cmd.passes.context;
   const one=cmd.units.map((w,j)=>`<span class="ss-${r.tags[j]}" data-word="${w}">${safe(j?w:w[0].toUpperCase()+w.slice(1))}</span>`).join(' ');
   return {
    title:'Same words.<br><em>Which order?</em>',
    controls:press('reverse','Move “do not” ⇄',null,'class="ss-main"')+press('pair','See word counts'),
    content:lead('Authored request · '+(s.rev?'B':'A'))+`<div class="ss-utterance" aria-live="polite">${one}.</div>`+
      actions57(cmd.actions)+foot(`Paired sentence classifier → <b>${safe(cmd.legacy.raw)}</b>. Its separate review stops the request at negation. The bigram tagger labels words. A separate rule groups them into actions.`)
   }
 }
 if(i===1){
   const id=s.cue?9:2,c=(s.parts?d.commands:d.plain)[id],slices=s.parts?split:raw;
   const joined=slices['arz-joined-negative'];
   return {title:'Inside<br><em>one word.</em>',controls:choices([[0,'Whole words'],[1,'Split forms']],'parts',s.parts,'Representation')+
     press('cue',s.cue?'Return to the verb':'Try an unseen cue'),
     content:lead('Controlled Egyptian Arabic · '+(s.cue?'test error I0873':'meeting example'))+
      `<div class="ss-ar" lang="ar" dir="rtl">${s.cue?safe(c.text):safe(c.text).replace('ومتتبعش','<span class="ss-tokenpair61">ومتتبعش</span>')}</div>`+
      tokens57(c.units,c.passes.context.tags,-1,'unit',null,s.parts&&!s.cue?'fused':null)+
      (s.cue?foot('The cue بلاش was unseen. The predicted role was wrong. Review asks for clarification, and the error still counts.'):
       foot(s.parts?'A fixed list splits the marked word into four units. The learned tagger assigns their roles.':'Look at the role assigned to the joined verb. Its target survives, but the prohibition is lost.'))+
      `<div class="ss-line">${badge(slices.arz.exact+'/48','Egyptian exact')}${badge(joined.exact+'/18','joined negatives')}</div>`
   }
 }
 if(i===2){
   const c=d.commands[3];
   return {title:'One verb.<br><em>Twice.</em>',intro:'The operator wants pipe A inspected and rules out pipe B. Select each “inspect”. Which tagger actually chose its role?',controls:press('inspect',s.unit===0?'Select second inspect':'Select first inspect',null,'class="ss-main"')+press('curve','Training history'),
    content:lead('Inspect pipe A but do not inspect pipe B')+choices(methodList,'method',s.method,'Role tagger')+
    trace57(c,s.method,s.unit,s.head)}
 }
 if(i===3){
   const f=d.failures[s.fail],r=d.studies.split.context.overall;
   return {title:'When the<br><em>reading fails.</em>',intro:'A sentence passes only if every scored span has the right role and boundaries. One reversed prohibition is enough to fail.',
    controls:press('miss','Next error · '+(s.fail+1)+' / '+d.failures.length,null,'class="ss-main"')+press('cases','All six errors'),
    content:lead('Held-out requests · 36 English + 48 Egyptian')+dataBars(d.studies.split)+
      `<div class="ss-miss"><small>${safe(f.id)} · ${f.wrong_polarity?'Reversed prohibition':'Missing or incorrect span'}</small>
       <p dir="auto">${safe(f.text)}</p><span>${f.gold.map((t,j)=>t!==f.predicted[j]?`<bdi>${safe(f.raw[j])}</bdi> · expected ${tag(t)} → <b>${tag(f.predicted[j])}</b>`:'').filter(Boolean).join(' · ')}</span></div>`+
       foot(`Both directions correct on ${r.both}/${r.pairs} matched pairs with Bigram + backoff. Neither alternative got a full pair right.`)}
 }
 if(i===4){
   const c=s.corpus,f=c.passes[s.corpusMethod],r=d.studies.huric[s.corpusMethod].overall;
   return {title:'Outside<br><em>our examples.</em>',intro:'HuRIC labels actions and arguments in English. Does the same method win on this separate task?',
    controls:press('corpus',c.index===43?'Show a mistake':'See the two actions',null,'class="ss-main"')+press('archive','HuRIC study'),
    content:lead(`HuRIC 2.1 · ${safe(c.path)}`)+`<div class="ss-quote">“${safe(c.text)}”</div>`+
     choices(methodList,'corpusmethod',s.corpusMethod,'HuRIC tagger')+
     tokens57(c.words,f.predicted,-1,'unit',c.gold)+foot('Top role is predicted. The lower row comes from the annotated XML. '+(f.exact?'All spans agree.':'Inspect the mismatch in amber.'))+
     `<div class="ss-line">${badge(r.exact+'/'+r.n,'full records')}${badge(fmt(r.f1),'span F1')}</div>`}
 }
 return {title:'A request. <br><em>A finding?</em>',intro:'The operator asks about cracks. What can the image actually tell us?',controls:press('frame','Inspect tile scores →',null,'class="ss-main"')+(s.brief||s.frame?press('record','Review log'):'')+press('qastudy','QA study'),content:lab57(d,s)}
}
// The frozen QA records refer to a host that could accept a photograph.
// The public lab can only attach the recorded grid. Keep the raw trace intact.
function publicReason(c){
 if(c.reason==='No active image record. Run one photograph first.')return 'No active image record. Choose “Inspect tile scores” to attach the stored grid.';
 if(c.reason.startsWith('An uploaded frame'))return 'The recorded grid has no paired reference. Only recorded test pairs have these scores.';
 return c.reason
}
export function lab57(d,s){
 const ask=s.mode==='question',c=s.current,frame=s.frame;
 const list=ask?d.questions.empty.counts:d.commands;
 const text=s.typed??c?.text??list[0].text;
 const select=`<select aria-label="Select an example" data-lab="example"><option value="">Examples…</option>${list.map((r,i)=>`<option value="${i}" dir="auto">${safe(r.text)}</option>`).join('')}</select>`;
 const config=ask?choices([['counts','Counts'],['tfidf','TF-IDF']],'retrieval',s.retrieval,'Retrieval method'):
  `<select aria-label="Tagger for this request" data-lab="tagger">${methodList.map(([k,v])=>`<option value="${k}" ${s.tagger===k?'selected':''}>${v}</option>`).join('')}</select>`+
  `<label class="ss-check"><input type="checkbox" data-lab="morph" ${s.morph?'checked':''}>Split forms</label>`;
 const form=`<div class="ss-modes">${choices([['command','Request'],['question','Question']],'mode',s.mode,'Operator choice')}${select}</div>
 <form id="ss-input"><textarea rows="2" aria-label="${ask?'Evidence question':'Inspection request'}" autocomplete="off" dir="auto" maxlength="300" placeholder="${ask?'Ask about one measurement':'Enter a request'}" ${s.offline?'readonly':''}>${safe(text)}</textarea><button type="submit" class="ss-main" ${s.busy?'disabled':''}>${s.busy?'Reading…':ask?'Ask':'Read'}</button></form>
 <div class="ss-modes ss-config">${config}${s.offline?'<small>Recorded only</small>':''}</div>`;
 let out='';
 if(s.error)out=`<p role="alert" class="ss-err">${safe(s.error)}</p>`;
 else if(s.busy)out=foot('Checking the active input…');
 else if(c&&ask){
   out=lead(c.status==='answered'?'Recorded answer':c.status==='clarify'?'Clarification needed':'No matching record')+
    `<div class="ss-answer" role="status">${safe(c.answer||publicReason(c))}</div>`+
    foot(c.key?.startsWith('case.')?'Earlier 320 × 180 study · IDs 0–599 · '+safe(c.source):c.source?safe(c.source):'No supported answer in the record.')+
    `<div class="ss-inline">${press('inspectqa','Why this answer?')}${press('askcase','PSNR · 12')}${press('askcrack','Ask about cracks')}${press('save','Trace')}</div>`;
 }else if(c){
   const unknown=c.unknown?.length&&c.questions.length>1&&!c.questions[0].includes(c.unknown.join(', '))?
    '<p class="ss-note">Unseen words · '+c.unknown.map(w=>'<bdi>'+safe(w)+'</bdi>').join(' · ')+'</p>':'';
   out=(c.questions.length?'<p class="ss-clarify" role="status"><strong>Clarify before review</strong> · '+safe(c.questions[0])+'</p>':'')+
     '<div class="ss-reading">'+(c.questions.length?'Provisional model reading · unconfirmed':'Grouped predictions · check each action')+'</div>'+
     unknown+actions57(c.actions)+(c.questions.length?'':foot(safe(c.limit)))+
     `<div class="ss-inline">${press('readtrace','Inspect every word')}${press('save','Trace')}${press('confirm',s.confirmed?'Reviewed ✓':'Mark reviewed',null,c.questions.length||s.confirmed?'disabled':'')}</div>`;
 }else out=foot(ask?'Choose an example, or ask about a single record.':'Submit this text to read back its actions.');
 return form+`<div class="ss-result">${out}</div><div class="ss-footstatus"><span>${safe(sourceLabel57(d,s))}${frame?' · Image '+frame.digest.slice(0,8):' · No record selected'}</span><b>Motors off</b></div>`
}
export function qaDetails(d,c){
 let fields=c.ranking.map(r=>`<tr><td>${safe(r.field)}</td><td>${fmt(r.score,4)}</td><td>${safe(r.words.join(', ')||'—')}</td></tr>`).join('');
 return `<h2 id="sheetTitle">What matched <em>the question?</em></h2>
  <p dir="auto">${safe(c.text)}</p><p>Question analysis → passage retrieval → answer extraction and validation.</p>
  <p>${c.method==='counts'?'Counts':'TF-IDF'} · Cosine similarity to 12 indexed field descriptions. Scores describe text overlap. They are not probabilities.</p>
  <table><thead><tr><th>Candidate field</th><th>Cosine</th><th>Shared words</th></tr></thead><tbody>${fields}</tbody></table>
  <p>${safe(publicReason(c))}</p><p>${safe(c.answer||'No answer returned.')}</p><p class="meta">${safe(c.source||'No matching record.')} · NLP Full Lec..pdf pp. 96–99, 252–255 · Lab 3 cells 2, 25</p>
  ${press('qastudy','Show the held-out study')}`
}
export function caseFile57(s){
 const f=s.frame;
 const snapshot=f?{source:f.source,digest:f.digest,model:f.tile.model,model_sha256:f.tile.sha256,
   width:f.width,height:f.height,water:f.water,filter:f.filter,pixel:f.trace,
   tile:f.tile,paired:false}:null;
 return {version:59,delivery:s.offline?'recorded examples':'browser review',
   reviewed_request:s.brief?{text:s.brief.request.text,origin:s.brief.origin,method:s.brief.request.method,
     units:s.brief.request.units,roles:s.brief.request.passes[s.brief.request.method].tags,
     actions:s.brief.request.actions,conditions:s.brief.request.requested_conditions}:null,
   frame:snapshot,questions_in_context:f?s.answers:[],
   limits:'The operator chose this frame for review. No target identity or defect has been verified. Each answer names its own evidence.',
   motor_output:false,human_confirmed:false,confirmation_scope:'A reading can be acknowledged. Movement is unavailable.'}
}
function reviewLog(s){
 const q=caseFile57(s),b=q.reviewed_request,f=q.frame;
 const frame=f?`
    <p>${safe(f.water)} · ${safe(f.filter)} · ${safe(f.model)} on original RGB<br><strong>${f.tile.flagged}/64</strong> at ${f.tile.threshold} · Peak at row ${f.tile.peak[0]}, column ${f.tile.peak[1]}.</p>
    <p class="meta">${safe(f.source)} · ${safe(f.digest.slice(0,12))} · Unpaired image</p>`:
    '<p>Choose the recorded 8 × 8 score grid to attach numeric evidence.</p>';
 const answers=q.questions_in_context.map(({question:r,origin})=>`<div class="ss-logitem"><p dir="auto">${safe(r.text)}</p><b>${safe(r.answer||publicReason(r))}</b><p class="meta">${safe(origin)} · ${safe(r.method)} · ${safe(r.source||r.status)}</p></div>`).join('');
 return `<h2 id="sheetTitle">What can we <em>verify?</em></h2>
   <p class="meta">1 / Operator reading</p>
   ${b?`<p dir="auto">${safe(b.text)}</p>${actions57(b.actions)}
   <p class="meta">${safe(b.origin)} · ${safe(fname[b.method])} · Reading reviewed</p>`:'<p>No request reviewed. Read and acknowledge a request to keep it here.</p>'}
   <p>${b?.conditions.length?'A condition in the request still needs evidence. ':''}The frame cannot establish a pipe’s identity or a defect.</p>
   ${f?'':press('frame','Inspect tile scores →',null,'class="ss-main"')}
   <p class="meta">2 / Operator-selected frame</p>${frame}
   ${f?`<p class="meta">3 / Questions with this frame open · last four</p>
     ${answers||'<p>Ask about tile counts, then ask which pipes contain cracks.</p>'}
     ${press('askframe','Open questions')}`:''}
   <p>${b?'The operator reviewed the text. ':''}Motors remain off.</p>
   <div class="tools">${press('casefile','Save review JSON')}${press('resetbrief','Clear log & reset')}</div>
   <p class="meta">The export contains your text and measurements. It omits images, transfer codes and session identifiers. Changing the request clears the reading. A new frame clears previous answers.</p>`
}
export function languageSheet(k,d,s){
 const c=s.current;
 if(k==='record')return reviewLog(s);
 if(k==='inspectqa'&&c?.kind==='question')return qaDetails(d,c);
 if(k==='readtrace'&&c?.kind==='command'){
   const m=c.method;
   return `<h2 id="sheetTitle">Read the <em>actual tags.</em></h2><p>${fname[m]} · ${c.morphology?'Split forms':'Whole words'} · press any token</p>
   <p dir="auto">${safe(c.text)}</p>${trace57(c,m,s.liveunit,s.livehead,true)}
   ${c.parts.map((a,i)=>a.length>1?`<p class="ss-parts" dir="ltr"><bdi dir="auto">${safe(c.surface[i])}</bdi> → <bdi dir="auto">${safe(a.join(' + '))}</bdi></p>`:'').join('')}
   <h3>From tags to actions</h3>
   ${actions57(c.actions)}
   ${c.questions.length?'<ul>'+c.questions.map(q=>'<li>'+safe(q)+'</li>').join('')+'</ul>':''}
   <p>${safe(c.limit)}</p>
   <p class="meta">The role predictions come first. Grouping attaches following predicted arguments to the latest action. Contradiction, unfamiliar words and missing information can request clarification. Nothing is executed.</p>${press('save','Export JSON trace')}`
 }
 if(k==='pair'){
   const a=d.commands[0],b=d.commands[1],count=(r,t)=>r.units.filter(u=>u===t).length;
   return `<h2 id="sheetTitle">Which word <em>moved?</em></h2><p>A · ${safe(a.text)}.</p><p>B · ${safe(b.text)}.</p>
    <table><thead><tr><th>Token</th><th>A</th><th>B</th></tr></thead><tbody>${[...new Set(a.units)].map(t=>`<tr><td>${safe(t)}</td><td>${count(a,t)}</td><td>${count(b,t)}</td></tr>`).join('')}</tbody></table>
    <p>The order changes while each count stays the same. A sentence model still has just one output label. Our trained token tagger supplies action, target and condition spans instead.</p><p class="meta">These prompts illustrate the representation. The separate 21 matched pairs supply the scored test. NLP Full Lec..pdf pp. 265–267, 307–311.</p>`
 }
 if(k==='curve'){
   const v=d.validation.split,e=s.epoch,rec=d.attention[e],last=d.attention.length-1;
   return `<h2 id="sheetTitle">Select on <em>validation.</em></h2>
    <p>Split forms · 2 heads · width 32 · hidden 48 · batch 32 · seed 241 · learning rate 0.14. This small attention encoder was trained for token roles without pretrained language weights.</p>
    ${spark(d.attention.map(a=>a[2]),e,'Recorded cross entropy by epoch',d.attention.map(a=>a[1]))}
    <p><b>Epoch ${rec[0]}</b> of ${last+1} · <span class="ss-want">validation loss ${fmt(rec[2],4)}</span> · <span class="ss-avoid">training loss ${fmt(rec[1],4)}</span></p>
    ${previousNext('attention', 'attention epoch',e,last)}${press('bestattention','Lowest validation loss · epoch '+v.epoch)}
    <p>Only this encoder selects an epoch. The Unigram and Bigram taggers use training counts. Validation exact scores decide which system to present by default.</p>
    <p>${methodList.map(([k,t])=>t+' '+v.validation[k].exact+'/88').join(' · ')}</p>
    <p class="meta">The plots join recorded epochs. No intermediate data are scored. NLP Full Lec..pdf pp. 148–152, 157–158, 212–213, 308.</p>`
 }
 if(k==='cases'){
   const r=d.studies.split.context.overall;
   return `<h2 id="sheetTitle">Six <em>misses.</em></h2>
    <p>${r.tp} exact matched spans among ${r.predicted} predicted and ${r.gold} reference spans. Precision ${fmt(r.precision,4)}, recall ${fmt(r.recall,4)}, F1 ${fmt(r.f1,4)}. A record requires every scored role and boundary. Negative cues and filler are excluded from those spans.</p>
    ${d.failures.map((f,i)=>`<div class="ss-row"><button type="button" data-do="error-${i}">${safe(f.id)}</button><div><p dir="auto">${safe(f.text)}</p>
      ${f.gold.map((v,j)=>f.predicted[j]!==v?`<small>${safe(f.raw[j])} · ${tag(v)} → ${tag(f.predicted[j])}</small>`:'').join(' ')}</div></div>`).join('')}
    <p class="meta">Expected → predicted. A warning in the operator view cannot repair a test error. NLP Full Lec..pdf pp. 101–104. Guide p. 4.</p>`
 }
 if(k==='archive'){
   return `<h2 id="sheetTitle">A different <em>test.</em></h2><p>HuRIC 2.1 · 656 English commands, 4,905 tokens. In this projection, lexical units become actions. Frame elements become arguments. Action takes priority on nine overlapping token memberships.</p>
   ${dataBars(d.studies.huric)}
   <p>Development on 449 training and 87 S4R validation commands. Bigram + backoff scored 79/87 on validation, one ahead of Unigram. On 120 Rockin2 test commands the order reversed. This is a retrospective use of the corpus, separate from the authored inspection task.</p>
   ${s.offline?'':`<form id="ss-huric"><label>Rockin2 index 0–119 <input type="number" min="0" max="119" required value="${s.corpus.index}"></label><button>Inspect example</button></form><p id="ss-huric-error" role="alert"></p>`}
   <p class="meta">NLP/HuRIC_full.zip · NLP/main.py · huric_roles. NLP Full Lec..pdf pp. 303–311. POS labels and our role labels are different.</p>`
 }
 if(k==='qastudy'){
   const r=d.qa.scores[d.qa.choice];
   return `<h2 id="sheetTitle">Return the <em>right record.</em></h2>
     <p>Counts and TF-IDF tied on validation, 24/26. Counts came first in the fixed tie order. Both scored ${r.correct}/${r.total} on the reserved questions. The operators choose request or question mode.</p>
     <table><tbody><tr><th>Relevant at rank one</th><td>${r.relevant_at_one}/${r.answerable}</td></tr><tr><th>Correct field and case</th><td>${r.right_key}/${r.answerable}</td></tr><tr><th>Unsupported or ambiguous withheld</th><td>${r.withheld}/${r.unanswerable}</td></tr><tr><th>Wrong answer returned</th><td>${r.wrong_answer}</td></tr></tbody></table>
     <p>The three answerable misses are shown below. A word in a filter question can trigger an overly broad guard, or retrieval can select a different record.</p>
     ${d.qa.failures.map(f=>`<p dir="auto">${safe(f.id)} · ${safe(f.text)}</p><p class="meta">${safe(f.top)} · ${safe(f.reason)}</p>`).join('')}
     <p>Try “What was PSNR for case 12?” and “PSNR case 12”. The extra words can change the winning passage. Human rephrasing is separate from measured performance.</p>
     <p class="meta">Controlled questions, one fixed image fixture, 12 fields. No evidence for previous inspections or cracks. NLP Full Lec..pdf pp. 96–99, 252–255 · Lab 3 cells 2, 25 · Guide p. 4.</p>`
 }
}
