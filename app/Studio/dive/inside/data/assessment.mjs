/* NN-05. All controls read private observations, never a re-fit. A cell
   identifies immutable (recorded, predicted) pairs from the frozen run. */
import {names,axes,pct,fixed,plus} from '../core/route.mjs';
import {act,choices,select,slider,dialog} from '../core/controls.mjs';

const variants=['ReLU','Tanh','Dropout'];
export const modelNames=['ReLU','Tanh','ReLU + dropout'];
const values=[1,11,21,31,41,51,61,70];
const seeds=[42,43,44];
const sum=a=>a.reduce((x,y)=>x+y,0);
const mean=a=>sum(a)/a.length;
const strong=x=>'<strong>'+x+'</strong>';
const cache=new WeakMap();
const check=(b)=>{if(!b)throw Error('The matched NN comparison is incomplete. Restore the course index and its observations.')};
export const defaults=()=>({evidenceView:0,seed:3,checkpoint:7,recorded:2,predicted:0,selectedRow:5064});
export const experimentTabs=o=>choices('evidenceView',['Epochs','Seeds','Matrix'],o.evidenceView);
export const topicFor=(ref,id,o)=>{
 const t=ref?.topics[id];
 return id==='epochs'&&o.evidenceView?t?.views?.[o.evidenceView-1]:t
};

export function validateRuns(ref){
 const c=ref.nnComparison;
 check(c?.rows?.length===9&&ref.topics.epochs?.views?.length===2);
 check(new Set(c.rows.map(r=>r.slice(0,2).join('/'))).size===9);
 for(const [name,seed,samples]of c.rows){
    check(variants.includes(name)&&seeds.includes(seed)&&samples.length===values.length);
    samples.forEach(([epoch,loss,acc],i)=>check(epoch===values[i]&&Number.isFinite(loss)&&loss>=0&&acc>=0&&acc<=1));
    check(samples.at(-1)[1]===c.comparison.loss_at_70[name][seeds.indexOf(seed)])
 }
 for(const k of variants)check(Math.abs(mean(c.comparison.loss_at_70[k])-c.comparison.mean_loss[k])<1e-12)
}

export function prepareMatrix(d){
 if(cache.has(d))return cache.get(d);
 check(d?.rows?.length===1092&&d.samples?.length===1092&&d.metrics.confusion.length===4);
 const cells=Array.from({length:16},()=>[]),map=new Map();
 let right=0;
 d.rows.forEach(([id,a,b],i)=>{
    const sample=d.samples[i],prob=sample.slice(4);
    check(id===4364+i&&Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<=3&&b>=0&&b<=3);
    check(sample.length===8&&sample.every(Number.isFinite)&&Math.abs(sum(prob)-1)<1e-8&&prob.indexOf(Math.max(...prob))===b);
    const r={id,a,b,raw:sample.slice(0,4),prob};
    cells[a*4+b].push(r);map.set(id,r);
    if(a===b)right++
 });
 check(cells.every((c,i)=>c.length===d.metrics.confusion[i>>2][i%4]));
 check(Math.abs(right/map.size-d.metrics.accuracy)<1e-10);
 const actual=d.metrics.confusion.map(sum),predicted=names.map((_,i)=>sum(d.metrics.confusion.map(r=>r[i])));
 const all={cells,map,right,total:map.size,actual,predicted,counts:d.metrics.confusion};
 cache.set(d,all);
 return all
}
export function selection(o,bank){
 const a=o.recorded,b=o.predicted,cell=4*a+b,group=bank.cells[cell];
 const j=group.findIndex(r=>r.id===o.selectedRow);
 const pos=Math.max(0,j),row=group[pos]??null;
 return {a,b,cell,group,pos,row}
}
export function compareRuns(o,c){
 const epoch=values[o.checkpoint],seed=seeds[o.seed]??null;
 const list=variants.map((k,i)=>{
    const records=seeds.map(s=>c.rows.find(([model,id])=>k===model&&s===id)[2][o.checkpoint]);
    const losses=records.map(r=>r[1]),acc=records.map(r=>r[2]);
    const loss=seed===null?mean(losses):losses[o.seed];
    return {name:modelNames[i],loss,acc:seed===null?mean(acc):acc[o.seed],losses,accuracy:acc}
 });
 const best=Math.min(...list.map(d=>d.loss)),winners=list.filter(r=>r.loss===best).map(r=>r.name);
 return {epoch,seed,list,winners,best}
}

// Selection state is local. Only the explicit inspect button can request a
// fresh forward trace, always with the immutable, zero-based held-out id.
export function changeView(o,key,value,d){
 if(!Number.isInteger(value))return false;
 if(['evidenceView','seed','checkpoint'].includes(key)){
    if(value<0||value>{evidenceView:2,seed:3,checkpoint:7}[key])return false;
    o[key]=value;return true
 }
 if(!d)return false;
 const bank=prepareMatrix(d);
 if(key==='cell'){
    if(value<0||value>=16)return false;
    o.recorded=value>>2;o.predicted=value%4
 }else if(key==='cellRow'){
    const r=selection(o,bank).group[value];
    if(!r)return false;
    o.selectedRow=r.id;return true
 }else if(key==='recorded'||key==='predicted'){
    if(value<0||value>=4)return false;
    o[key]=value
 }else return false;
 o.selectedRow=selection(o,bank).row?.id??null;
 return true
}

function seedsStory(o,c){
 const {epoch,seed,list,best,winners}=compareRuns(o,c),scope=seed===null?'Three-seed mean':'Seed '+seed;
 const copy=(seed===null?'Each dial shows seeds 42, 43, 44 and their mean, from inside out.':'Each model starts with the same weights and sees rows in the same order.')+
      ' A shorter arc means lower loss. '+(seed===44&&epoch===70?'Switch to Mean. Does the lead hold?':seed===44?'Try epoch 70.':'Try seed 44 at epoch 70.');
 const controls=choices('seed',[[3,'Mean'],[0,'42'],[1,'43'],[2,'44']],o.seed)+
      select('checkpoint','Epoch',values.map(String),o.checkpoint)+experimentTabs(o);
 const rows=[['Validation only · '+scope,'Epoch '+epoch+' of 70'],['Lower loss',winners.join(' / ')+' · '+fixed(best,8)]];
 for(const r of list){
    rows.push([r.name+' · '+scope,fixed(r.loss,9)+' · '+pct(r.acc,5)],
       ...seeds.map((s,i)=>[r.name+' · '+s,fixed(r.losses[i],9)+' · '+pct(r.accuracy[i],5)]));
    if(r!==list[0])rows.push(['Loss relative to ReLU · '+scope,plus(r.loss-list[0].loss,9)])
 }
 rows.push(['Two disjoint blocks','Train 0–3272 · validate 3273–4363'],['Common settings','4 → 12 → 4 · momentum · rate 0.02 · batch 64'],
       ['Full budget','70 epochs · 3,640 updates per run'],['Dropout','ReLU · 0.25 during training only'],['Saved epochs',values.join(', ')],['Inside to outside','42 · 43 · 44 · mean. The same scale applies to every dial at the selected epoch.'],
       ['Replay','NN/main.py · study() via tests/nn_controls.py'],['Original selection','Unchanged · held-out rows excluded from this comparison']);
 return {headline:'Does the lead*hold?',caption:'AIE231 / Validation only',
    copy,controls,rows,line:strong(winners.join(' / '))+' · '+fixed(best,5),
    tail:scope+' · Epoch '+epoch+' · Original fit frozen',
    question:'Can the lowest loss here replace the selected network?',
    answer:'This is a follow-up at a common update budget. The original four-run selection used the lowest validation loss over epochs. The test results had already been examined.',
    evidence:{scope:'Later validation comparison only',sampledEpochs:values,epoch,seed,observations:list,records:c}}
}

export function confusionTable(bank,hot){
 const labels=['F','SR','R','L'];
 const body=names.map((n,a)=>'<tr><th scope="row">'+n+'</th>'+names.map((m,b)=>{
    const i=4*a+b,k=bank.cells[i].length;
    return '<td><button data-matrix-cell="'+i+'" aria-pressed="'+(i===hot)+'" aria-label="Recorded '+n+', predicted '+m+', '+k+' records">'+k+'</button></td>'
 }).join('')+'<td>'+bank.actual[a]+'</td></tr>').join('');
 return '<div class="held"><table><caption>Recorded ↓ &nbsp; Predicted →</caption><thead><tr><th scope="col">Class</th>'+
    labels.map((v,i)=>'<th scope="col" title="'+names[i]+'">'+v+'</th>').join('')+'<th scope="col">All</th></tr></thead><tbody>'+body+
    '</tbody><tfoot><tr><th scope="row">Total</th>'+bank.predicted.map(t=>'<td>'+t+'</td>').join('')+'<td>'+bank.total+'</td></tr></tfoot></table>'+
    '<p>F · Forward &nbsp; SR · Slight right &nbsp; R · Sharp right &nbsp; L · Slight left</p>'+
    '<p>Select any count to examine that pair. Each amber crossing is a disagreement.</p></div>'
}

function testStory(o,d){
 const bank=prepareMatrix(d),{a,b,cell,group,row,pos}=selection(o,bank);
 const target=bank.counts[a][a],r=bank.actual[a],p=bank.predicted[a];
 const head=group.length===0?'An empty*cell.':a===b?'A matching*decision.':'Follow a*mistake.';
 const controls=select('recorded','Log',names,a)+select('predicted','Model',names,b)+
    (row?select('cellRow','Row',group.map(r=>String(r.id)),pos)+act('trace-record','Inspect '+row.id+' →','strong'):'')+
    experimentTabs(o)+dialog('trace','Counts');
 const copy='Each dot is one test row, from log to prediction. '+(row?
    (a===b?'This path joins matching decisions. Inspect a row to see its loss.':'Amber paths show errors. Inspect a row to see its loss.'):
    'No test row made this crossing. Choose a different pair.');
 const rows=[['Held-out rows · 4364–5455',bank.right+' / '+bank.total+' · '+pct(bank.right/bank.total,4)],
    ['Disagreements',bank.total-bank.right],['Log → model',names[a]+' → '+names[b]],['Selected cell',group.length+' records'],
    [names[a]+' recall',target+' / '+r+' = '+pct(target/r,5)],[names[a]+' precision',target+' / '+p+' = '+pct(target/p,5)]];
 if(row)rows.push(['Record '+row.id,(pos+1)+' of '+group.length],...axes.map((n,j)=>[n,fixed(row.raw[j],3)+' m']),
    ...names.map((n,j)=>[n,pct(row.prob[j],6)]));
 const tail=row?'Row '+row.id+' · '+names[b]+' '+pct(row.prob[b],2):'No observation · no prediction to inspect';
 return {headline:head,caption:'AIE231 / Test · Confusion matrix',copy,controls,rows,
    line:strong(String(group.length))+' of '+r+' &nbsp; · &nbsp; '+names[a]+' → '+names[b],tail,
    question:'Which total belongs in the denominator for '+names[a].toLowerCase()+' recall?',
    answer:'There were '+r+' recorded '+names[a].toLowerCase()+' decisions. The model matched '+target+'. Use the '+p+' predictions of that class for precision.',
    table:confusionTable(bank,cell),
    evidence:{scope:'Frozen held-out predictions',classOrder:d.classes,counts:bank.counts,correct:bank.right,recorded:a,predicted:b,
      rowIds:group.map(r=>r.id),row,recall:target/r,precision:target/p}}
}
export function experimentStory(o,ref,d){
 return o.evidenceView===1?seedsStory(o,ref.nnComparison):testStory(o,d)
}
