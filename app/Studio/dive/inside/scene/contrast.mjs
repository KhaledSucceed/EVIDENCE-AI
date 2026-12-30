/* AIE241. All scores come from the frozen, paired Python replay. */
import {safe,press,lead,foot} from './seminar-tools.mjs';

import {read as loadRecord} from './replay-bank.mjs';
const hashes={
  "positions": "008fb9d2087dd1b01676c70262ef1da0db24f84136aa00905d59d7c053434d06",
  "results": "88da242b15e40f7ab45a17047fdec0e42dbdd9289585b4ed574c815cc420521e"
};
export async function loadContrast(record){
  if(!record.contrast){
    const load=async name=>JSON.parse(new TextDecoder().decode(
      await loadRecord('app/NLP/contrast/'+name+'.json',hashes[name])));
    [record.contrast,record.positions]=await Promise.all([load('results'),load('positions')]);
  }
  if(record.contrast?.pairs?.length!==36 || record.contrast?.groups?.scope?.n!==24 ||
       !record.contrast.lock || record.positions?.lock!==record.contrast.lock ||
       record.contrast.motor_output!==false || record.positions.motor_output!==false)
    throw Error('The language evidence did not match this edition.');
}

const label=k=>({navigate:'Navigate',enhance:'Enhance',vision_report:'DIP report',nav_report:'NN report',reject:'Reject'})[k]||safe(k);
const cat=k=>({explicit:'Explicit negation',implicit:'Implicit cancellation',paraphrase:'Paraphrase',scope:'Scope of negation',all:'All four groups'})[k];
const pc=x=>(100*x).toFixed(2)+'%';
const word=(txt,model)=>safe(txt).replace(/\b(not)\b/gi,'<mark data-lift="not">$1</mark>');
const verdict=(expect,have)=>have===expect?'<b class="ok59">Match</b>':'<b class="miss59">Miss</b>';
const titleFor=k=>({original_counts:'Original counts',original_encoder:'Original Transformer',paired_counts:'Paired counts',paired_encoder:'Paired Transformer'})[k];

export function contrastOpening(d,s){
  const {groups}=d.contrast,scope=groups.scope.models.paired_encoder;
  const c=d.contrast.pairs[0],r=c.sides[s.pairSide],other=c.sides[1-s.pairSide];
  const sentences=r.text.match(/^(.+?\.)\s+(.+)$/);
  const pairLine=sentences?sentences.slice(1).map((part,index)=>
    `<span class="phrase61" data-scope="${index===s.pairSide}"><small>${index?'Request':'Report'}</small><span>${word(part)}</span></span>`).join(' '):word(r.text);
  const chart=(m,caption)=>{
    const x=r.raw[m],z=other.raw[m],p=x.p[4];
    return `<div class="c59-reading" data-fit61="${x.label===r.expected}"><div>${caption}<b>${label(x.label)} <span class="match61">${r.expected===x.label?'· Match':'· Miss'}</span></b></div>
      <div class="c59-band"><i style="width:${100*p}%"></i><i class="c59-ghost" style="left:${100*z.p[4]}%"></i></div>
      <strong>${pc(p)}</strong></div>`
  };
  return {title:'What does<br><em>“not” stop?</em>',
    intro:'Would you restore this photo?',
    controls:press('shiftword','Move “not” ⇄',null,'class="ss-main"')+
       press('contrast','Test 36 pairs')+press('twoparts','Two actions →'),
    content:`<div class="c59-main">${lead('S01 · Authored '+(s.pairSide?'B':'A')+' · Same word counts')}
      <p class="c59-sentence" aria-live="polite">${pairLine}</p>
      <div class="c59-intent">Intended reading <b>${label(r.expected)}</b><span>${s.pairSide?'The command is prohibited.':'The description is negative.'}</span></div>
      <div class="c59-labels"><span>Models trained with pairs</span><span>P(reject)</span></div>
      ${chart('paired_counts','Word counts')}${chart('paired_encoder','Transformer')}
      <p class="scope-result">Paired Transformer · <strong>${scope.pairs}/${groups.scope.n_pairs} complete scope pairs</strong> · ${scope.correct}/${groups.scope.n} individual readings</p>
      ${foot('Tick = other score. Review withholds both.')}
    </div>`}
}

function matrix(c,mode){
 const stat=c.groups.scope.models[mode];
 return `<table><thead><tr><th>Group</th><th>Rows right</th><th>Pairs right</th></tr></thead><tbody>
  ${['explicit','implicit','paraphrase','scope','all'].map(k=>{
    const g=c.groups[k],x=g.models[mode];
    return `<tr><td>${cat(k)}</td><td>${x.correct} / ${g.n}</td><td>${x.pairs} / ${g.n_pairs}</td></tr>`
  }).join('')}</tbody></table>
  <p>On scope, ${stat.a}/12 allowed requests and ${stat.b}/12 prohibitions were correct. Both answers must be right to earn a pair.</p>`
}

function position(d,s,item){
 const probe=d.positions.pairs[item.id][s.fit+'_encoder'],zero=s.zero;
 const run=j=>{
    const r=probe.sides[j],w=item.sides[j].input.split(' '),vec=zero?r.without_position:r.original;
    const row=r.first_word_head_rows[s.pHead];
    const col=r.not_dimension_1;
    const q=vec.indexOf(Math.max(...vec));
    return `<section><h4>${j?'B':'A'} · “not” is word ${r.position}</h4>
     <div class="c59-value"><span>${label(d.contrast.labels[q])}</span><b>P(reject) ${pc(vec[4])}</b></div>
     <p class="meta">First component at “not”<br>${col[0].toFixed(5)} + (${zero?'0':col[1].toFixed(5)}) = ${col[zero?0:2].toFixed(5)}</p>
     ${zero?'':`<div class="c59-heat" aria-label="Head ${s.pHead+1}, from the first word">${w.map((t,j)=>`<span class="${t==='not'?'c59-not':''}" style="--w:${row[j]}"><b>${safe(t)}</b><small>${(100*row[j]).toFixed(1)}%</small></span>`).join('')}</div>`}
    </section>`
 };
 return `<section class="c59-order"><h3>Did position matter?</h3>
   <p>Both requests begin with the same word. The classifier reads that first position after attention. Remove only the added position vectors in a replay.</p>
   <div class="tools">${press('pos-1','Learned positions',!zero)}${press('pos-0','Zero positions',zero)}</div>
   ${zero?'<p class="meta">Diagnostic only. The saved checkpoint and the scored results are unchanged.</p>':
     `<label>Attention from word 1 <select aria-label="Attention head" data-review="head">${[1,2,3,4].map(i=>`<option value="${i-1}" ${i-1===s.pHead?'selected':''}>Head ${i}</option>`).join('')}</select></label>`}
   ${run(0)}${run(1)}
   <p>Largest gap across five probabilities <strong>${zero?probe.ablated_delta.toExponential(2):probe.delta.toFixed(6)}</strong>.</p>
   <p>With learned positions the paired Transformer changes its probability distribution on all 12 pairs. It changes its winning label on none. Without positions every gap is below 10⁻¹⁰. The colours show attention weights, which cannot establish understanding.</p>
   <p class="meta">Attention on the saved forward pass only. Components shown to five decimals. AIE241 pp. 148–153, 158, 160 · NLP/tests/positions.py · test_order</p></section>`
}

export function contrastSheet(d,s){
 const c=d.contrast,index=s.pairIndex,all=c.pairs;
 const pair=all[index], count=s.fit+'_counts', enc=s.fit+'_encoder', flag=pair.category==='scope';
 const note={scope:'The words, including repetitions, are identical. Only the instruction in B is prohibited.',
   explicit:'One added word reverses the request. Other words stay fixed.',
   implicit:'A stop or cancellation changes the intent without “not”. These are narrow lexical cues.',
   paraphrase:'Both phrasings request the same thing. Two identical errors still fail.'}[pair.category];
 const display=(q,i)=>`<div class="c59-side"><span>${i?'B':'A'} · Expected ${label(q.expected)}</span>
   <p>${word(q.text)}</p>${[count,enc].map(m=>{
      const r=q.raw[m];
      return `<div class="c59-grid"><span>${m===count?'Counts':'Transformer'}</span><strong>${label(r.label)}</strong><span>${pc(Math.max(...r.p))}</span>${verdict(q.expected,r.label)}</div>`
   }).join('')}
   <div class="c59-rule">Separate review · ${safe(q.gate[s.fit].status)} · ${safe(q.gate[s.fit].reason)}</div>
   <details><summary>Input and five probabilities</summary><p class="meta">${safe(q.input)}</p>
   <p>Internal punctuation is outside the original command format. This probe uses the existing tokenizer, then joins the words with spaces. No words are replaced.</p>
   <table><thead><tr><th>Label</th><th>Counts</th><th>Transformer</th></tr></thead><tbody>${c.labels.map((k,i)=>`<tr><td>${label(k)}</td><td>${pc(q.raw[count].p[i])}</td><td>${pc(q.raw[enc].p[i])}</td></tr>`).join('')}</tbody></table></details></div>`;
 return `<div class="c59-panel"><h2 id="sheetTitle">Same words.<br><em>Different orders.</em></h2>
  <div class="tools">${press('fit-original','75 training rows',s.fit==='original')}${press('fit-paired','139 training rows',s.fit==='paired')}</div>
  <label class="c59-nav"><span>Held-out pair</span><select data-review="pair" aria-label="Select comparison pair">${all.map((x,j)=>`<option value="${j}" ${j===index?'selected':''}>${x.id} · ${cat(x.category)} · ${label(x.sides[0].expected)}</option>`).join('')}</select></label>
  <div class="tools">${press('pairback','← Previous pair')}${press('pairnext','Next pair →')}${press('firstpair','Reset')}</div>
  <p>${note}</p>${pair.sides.map(display).join('')}
  ${flag?position(d,s,pair):''}
  <h3>${titleFor(count)}</h3>${matrix(c,count)}
  <h3>${titleFor(enc)}</h3>${matrix(c,enc)}
  <h3>What did the word counts miss?</h3>
  <p>On the original 34 held-out requests, counts got 28 right and the original Transformer got 25. Counts got all 24 positive requests right but only 4 of 10 refusals. The Transformer got 22 positives and 3 refusals.</p>
  <p>The original training data had 15 examples per class. Counts use 530 fitted values and the Transformer uses 73,861. With 75 short training rows and 105 different words, evidence about word order was limited. Twelve test rows contained new words. Counts got 9 of these right and the Transformer got 7. These differences do not isolate a cause.</p>
  <p>After expansion there were 47 refusals and 23 of each other intent. All 22 training rows containing “not” were refusals. The 24 scope sentences use only known words. They have 9 to 13 words, longer than any training row. Each “do not” remains a clue. A high score here would still need independent confirmation.</p>
  <p>Both gates withheld all 24, including 12 valid intentions. A blocked action is a policy outcome. No gate earns model credit. All examples are authored. No new training took place.</p>
  <p class="meta">AIE241 pp. 62–64, 101–104, 148–153, 158, 160, 265–266. Code · NLP/main.py · vectorise, _forward_text, discussion_gate. Reproduce with NLP/tests/contrast.py. The token tagging and evidence tasks have separate test sets.</p>
  ${press('exportcomparison','Export this pair')} ${press('twoparts','Try the two-action task →')}</div>`
}
