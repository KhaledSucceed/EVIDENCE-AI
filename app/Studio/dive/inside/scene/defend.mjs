/* Oral defense uses the existing course ledgers. Load code only on demand. */
import {escape as esc} from '../core/route.mjs';
import {read} from './replay-bank.mjs';
const tree='https://github.com/KhaledSucceed/EVIDENCE-AI/blob/main/';
function worked(r,label){
  const cited=esc(r.lecture)+' · PDF pp. '+esc(r.pages);
  return '<section class="oralCase"><p class="oralCap">'+esc(label)+'</p>'+
    '<h4>'+esc(r.concept)+'</h4><p>'+esc(r.experiment)+'</p><p class="oralPrompt">'+esc(r.question)+'</p>'+
    '<details class="oralAnswer"><summary>Inspect the evidence</summary>'+
    '<p>'+esc(r.mechanism)+'</p><p class="oralNumber">'+esc(r.observation)+'</p>'+
    '<p><b>Limit</b> · '+esc(r.limitation)+'</p><p class="oralRef">'+cited+'<br><a target="_blank" rel="noopener noreferrer" href="'+tree+(/^(DIP|NN|NLP)\//.test(r.evidence)?'app/':'')+esc(r.evidence)+'">'+esc(r.evidence)+' ↗</a></p>'+
    '<details class="oralPython"><summary>Show the code</summary>'+
    '<div class="oralRanges">'+esc(r.locations)+'</div><div class="oralLines" aria-live="polite"></div></details></details></section>';
}

// Read the same chapter, prompt, citation and default five-minute time window
// used in the team guide. Do not copy its names over a local speaker selection.
// The longer study and its archived worked examples keep their own numbering.
let guideIndex;
async function chapters(){
 if(guideIndex)return guideIndex;
 const res=await fetch('./DEFENSE.html',{signal:AbortSignal.timeout(45000),credentials:'omit'});
 if(!res.ok)throw Error();
 const dom=new DOMParser().parseFromString(await res.text(),'text/html'),index={};
 for(const [course,k,count] of [['CSE281','DIP',7],['AIE231','NN',6],['AIE241','NLP',5]]){
   const parts=dom.querySelectorAll('article[id^="'+course+'-"]');
   if(parts.length!==count)throw Error();
   parts.forEach((card,i)=>{
     const [q,a]=card.querySelectorAll('details > p');
     const time=card.querySelector('.time').textContent,topic=card.querySelector('h3+p').textContent;
     const link=card.querySelector('a.launch').getAttribute('href');
     if(!link.startsWith('./?present='+course+'#')||!/^\d:\d\d–\d:\d\d$/.test(time))throw Error();
     const key=k==='NLP'?['MI-A','MI-B','MI-C','MI-D','MI-E'][i]:k+'-0'+(i+1);
     index[key]={time,topic,link,question:q.textContent,answer:a.textContent,citation:card.querySelector('details small').textContent};
     const example=card.querySelector('.openingExample');
     if(example){
       const heading=example.parentElement,second=heading.nextElementSibling;
       index.pieces={time,topic:'Egyptian word forms',link:example.getAttribute('href'),
         question:second.textContent,answer:second.nextElementSibling.textContent,
         citation:second.nextElementSibling.nextElementSibling.textContent}
     }
   })
 }
 guideIndex=index;return index
}

export function markExcerpt(block,text,start,end){
  const pre=document.createElement('pre');
  pre.tabIndex=0;
  pre.setAttribute('aria-label','Python lines '+start+' to '+end);
  pre.textContent=text.slice(start-1,end).map((s,i)=>String(start+i).padStart(4,' ')+'  '+s).join('\n');
  block.append(pre);
  return pre
}

export async function attachDefense(speakers,el,id,topic,signal){
  if(!el||!topic)return;
  try{
    const [{defense},guide]=await Promise.all([import('./defense-data.mjs'),chapters().catch(()=>null)]);
    if(signal.aborted)return;
    const record=defense.shots[id], kind=topic.course;
    if(!record||!['DIP','NN','NLP'].includes(kind)||!defense.sources[kind])throw Error();
    const members=record.slots, current=speakers.slot;
    const pick=members.includes(current)?current:members[0];
    const presenter=s=>speakers.lookup(s)||defense.slots[s]?.topic||'Course section';
    const caseIds=[id,...(record.pair?[record.pair]:[])];
    const choices=members.length>1?'<div class="row" role="group" aria-label="Parts sharing this scene">'+
      members.map(s=>'<button type="button" class="act" data-role-case="'+esc(s)+'">'+esc(presenter(s))+'</button>').join('')+'</div>':'';
    const other=kind==='NLP'?'Compare · Transformer study':'Compare · recorded passes';
    el.innerHTML='<summary>Rehearse this part <span></span></summary><div class="oralBody">'+choices+
      '<section class="oralExercise" aria-live="polite"></section>'+
      '<p class="oralScope">Saved examples · separate from any changes you made on stage. The Evidence view keeps your current selection.</p>'+
      caseIds.map((key,i)=>worked(defense.facts[key],i?other:'From the course record')).join('')+'</div>';
    const turn=kind==='NLP'&&speakers.alternate?current:null;
    function show(slot){
      const a=defense.slots[slot];
      if(!members.includes(slot)||a.kind!==kind)return;
      el.querySelector('summary span').textContent=presenter(turn||slot);
      el.querySelectorAll('[data-role-case]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.roleCase===slot)));
      const part=guide?.[turn==='MI-A'&&id==='parse'?'pieces':turn||slot];
      const core=part?
        '<p class="oralCap">'+esc(a.course)+' · '+esc(presenter(turn||slot))+
        ' · Five-minute rehearsal · '+esc(part.time)+'</p><h4>'+esc(part.topic)+'</h4>'+
        '<p class="oralPrompt">'+esc(part.question)+'</p>'+
        '<details class="oralAnswer" data-core61><summary>Answer and course source</summary>'+
        '<p>'+esc(part.answer)+'</p><p class="oralRef">'+esc(part.citation)+'</p>'+
        '<a href="'+esc(part.link)+'" rel="noopener" target="_blank">Open the matching chapter ↗</a></details>':
        '<p class="oralScope">The five-minute guide did not load. The longer study is available below.</p>';
      el.querySelector('.oralExercise').innerHTML=core+
        '<details class="oralAnswer" data-extension61><summary>Longer study · cues '+esc(a.cues)+'</summary>'+
        '<h4>'+esc(a.topic)+'</h4><p class="oralPrompt">'+esc(a.exercise)+'</p>'+
        '<details class="oralAnswer"><summary>Check the calculation</summary><p>'+esc(a.answer)+'</p></details></details>';
    }
    show(pick);
    el.querySelectorAll('[data-role-case]').forEach(btn=>btn.addEventListener('click',()=>show(btn.dataset.roleCase),{signal}));
    let pending;
    async function original(){
      const bytes=await read('app/'+kind+'/main.py',defense.sources[kind],signal);
      return new TextDecoder().decode(bytes).split(/\r?\n/)
    }
    el.querySelectorAll('.oralPython').forEach((box,ix)=>{
      const lines=box.querySelector('.oralLines'),r=defense.facts[caseIds[ix]];
      box.addEventListener('toggle',async()=>{
        if(!box.open||lines.dataset.state||signal.aborted)return;
        lines.dataset.state='loading';lines.textContent='Checking '+kind+'/main.py…';
        try{
          const code=await (pending??=original());
          if(signal.aborted)return;
          const fragment=document.createDocumentFragment();
          const ranges=[...r.locations.matchAll(/\bL(\d+)(?:[–-](\d+))?/g)];
          if(!ranges.length)throw Error();
          for(const [,a,b] of ranges){
            const start=Number(a),end=Number(b||a);
            if(start<1||end<start||end>code.length)throw Error();
            const lineLink=document.createElement('a');
            lineLink.textContent=kind+'/main.py · L'+start+'–'+end+' ↗';
            lineLink.href=tree+'app/'+kind+'/main.py#L'+start+'-L'+end;
            lineLink.target='_blank';lineLink.rel='noopener noreferrer';
            fragment.append(lineLink);
            markExcerpt(fragment,code,start,end)
          }
          lines.replaceChildren(fragment);
          const receipt=document.createElement('small');
          receipt.textContent=kind+'/main.py · SHA-256 verified · '+defense.sources[kind].slice(0,12);
          lines.append(receipt);lines.dataset.state='verified'
        }catch{
          if(signal.aborted)return;
          pending=null;delete lines.dataset.state;
          lines.textContent='Could not verify this source. Check your connection, then close and reopen Show the code.'
        }
      },{signal})
    });
  }catch{
    if(!signal.aborted)el.innerHTML='<summary>Practice unavailable</summary><p>Reload to get the matching rehearsal files. The ordinary question and speaking notes still work.</p>'
  }
}
