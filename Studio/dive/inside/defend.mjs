/* Oral defense uses the existing course ledgers. Load code only on demand. */
import {escape as esc} from './route.mjs';
const tree='https://github.com/KhaledSucceed/EVIDENCE-AI/blob/main/';
function worked(r,label){
  const cited=esc(r.lecture)+' · PDF pp. '+esc(r.pages);
  return '<section class="oralCase"><p class="oralCap">'+esc(label)+'</p>'+
    '<h4>'+esc(r.concept)+'</h4><p>'+esc(r.experiment)+'</p><p class="oralPrompt">'+esc(r.question)+'</p>'+
    '<details class="oralAnswer"><summary>Inspect the evidence</summary>'+
    '<p>'+esc(r.mechanism)+'</p><p class="oralNumber">'+esc(r.observation)+'</p>'+
    '<p><b>Limit</b> · '+esc(r.limitation)+'</p><p class="oralRef">'+cited+'<br><a target="_blank" rel="noopener noreferrer" href="'+tree+esc(r.evidence)+'">'+esc(r.evidence)+' ↗</a></p>'+
    '<details class="oralPython"><summary>Show the code</summary>'+
    '<div class="oralRanges">'+esc(r.locations)+'</div><div class="oralLines" aria-live="polite"></div></details></details></section>';
}

function markExcerpt(block,text,start,end){
  const pre=document.createElement('pre');
  pre.tabIndex=0;
  pre.setAttribute('aria-label','Python lines '+start+' to '+end);
  pre.textContent=text.slice(start-1,end).map((s,i)=>String(start+i).padStart(4,' ')+'  '+s).join('\n');
  block.append(pre)
}

export async function attachDefense(speakers,el,id,topic,signal){
  if(!el||!topic)return;
  try{
    const {defense}=await import('./defense-data.mjs');
    if(signal.aborted)return;
    const record=defense.shots[id], kind=topic.course;
    if(!record||!['DIP','NN','NLP'].includes(kind)||!defense.sources[kind])throw Error();
    const members=record.slots, current=speakers.slot;
    const pick=members.includes(current)?current:members[0];
    const caseIds=[id,...(record.pair?[record.pair]:[])];
    const choices=members.length>1?'<div class="row" role="group" aria-label="Parts sharing this scene">'+
      members.map(s=>'<button type="button" class="act" data-role-case="'+esc(s)+'">'+esc(s)+'</button>').join('')+'</div>':'';
    const other=kind==='NLP'?'Compare · Transformer study':'Compare · recorded passes';
    el.innerHTML='<summary>Rehearse this part <span></span></summary><div class="oralBody">'+choices+
      '<section class="oralExercise" aria-live="polite"></section>'+
      '<p class="oralScope">Saved examples · separate from any changes you made on stage. The Evidence view keeps your current selection.</p>'+
      caseIds.map((key,i)=>worked(defense.facts[key],i?other:'From the course record')).join('')+'</div>';
    const alternate=kind==='NLP'&&speakers.alternate;
    function show(slot){
      const a=defense.slots[slot];
      if(!members.includes(slot)||a.kind!==kind)return;
      el.querySelector('summary span').textContent=alternate?'Standard six-part guide':slot;
      el.querySelectorAll('[data-role-case]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.roleCase===slot)));
      el.querySelector('.oralExercise').innerHTML='<p class="oralCap">'+esc(a.course)+' &nbsp; / &nbsp; '+esc(slot)+
        ' &nbsp; · &nbsp; Cues '+esc(a.cues)+' &nbsp; · &nbsp; '+esc(a.time)+' for the section</p>'+
        '<h4>'+esc(a.topic)+'</h4><p class="oralPrompt">'+esc(a.exercise)+'</p>'+
        '<details class="oralAnswer"><summary>Check the calculation</summary><p>'+esc(a.answer)+'</p></details>';
    }
    show(pick);
    el.querySelectorAll('[data-role-case]').forEach(btn=>btn.addEventListener('click',()=>show(btn.dataset.roleCase),{signal}));
    let pending;
    async function original(){
      const res=await fetch('./'+kind+'/main.py',{credentials:'omit',signal:AbortSignal.any([signal,AbortSignal.timeout(15000)])});
      if(!res.ok)throw Error();
      const bytes=await res.arrayBuffer();
      const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      if(signal.aborted||Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('')!==defense.sources[kind])throw Error();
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
            lineLink.href=tree+kind+'/main.py#L'+start+'-L'+end;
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
