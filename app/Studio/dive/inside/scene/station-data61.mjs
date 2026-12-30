// One observed number per mark. No network outside of this copy and no sensors.
import {read} from './replay-bank.mjs';
const file={
 samples:['app/Bridge/measured.csv','22f61d051b1b5d53d0961eeab5eacdfeddce3b5c1afb432cddcae512e1b700bf'],
 reference:['app/Bridge/measured.json','a9de33300dd3d6eb713d8362b5b87000385626a9139c270f98d8f8acefc1ed83'],
 course:['review/seminar.json','cdd018bd2798f2ab0a617b9e155bc1c72e16735d34cbd2020f3533988f95ad0f'],
 paired:['app/DIP/paired/results.json','186d7e5c2975ac3a567f9c668df7443bd72f8ff8babe298247fbc004840ae3b2']
};
const load=async(key,signal)=>{
 const data=new TextDecoder().decode(await read(...file[key],signal));
 return key==='samples'?data:JSON.parse(data);
};
const check=b=>{if(!b)throw Error('A stored measurement is inconsistent.')};
export const clocks=['atto 4T','atto 1T','atto-both 4T','atto-both 1T'];
export async function timing(signal){
 const [csv,record]=await Promise.all(['samples','reference'].map(k=>load(k,signal)));
 const [heading,...lines]=csv.trim().split(/\r?\n/);
 check(record.selection_sha256===file.samples[1]&&lines.length===1200);
 check(heading==='model,threads,round,iteration,pre_ns,inference_ns,post_ns,end_to_end_ns,flagged_tiles');
 const groups=Object.fromEntries(clocks.map(k=>[k,[]]));
 for(const line of lines){
   const [model,value,...rest]=line.split(',');
   const [round,i,prep,net,post,total,flags]=rest.map(Number);
   const place=(round-1)*75+i-1;
   const batch=groups[model+' '+value+'T'];
   check(rest.length===7&&rest.every(n=>/^\d+$/.test(n))&&i>=1&&i<=75&&round>=1&&round<=4&&batch&&!batch[place]);
   check(prep+net+post===total&&net>0&&flags===(model==='atto'?10:11));
   batch[place]={round,i,prep,net,post,total,flags}
 }
 return clocks.map(name=>{
  const rows=groups[name],proof=record.timings[name];
  check(rows.length===300&&rows.every(Boolean));
  for(const [k,recorded] of [['net',proof.inference],['total',proof.end_to_end]]){
    const sorted=rows.map(a=>a[k]).sort((a,b)=>a-b),sum=sorted.reduce((a,b)=>a+b,0);
    check(sum===recorded.sum_ns&&sorted[284]/1e6===recorded.p95_ms&&recorded.n===300);
    check(Math.abs(sum/3e8-recorded.mean_ms)<1e-8)
  }
  return {name,rows,mean:proof.inference.mean_ms,p95:proof.inference.p95_ms,total:proof.end_to_end.mean_ms}
 })
}

const step=(head,value,note,drawing={})=>[head,value,note,{headline:head,value,...drawing}];
const fmt=(x,d=1)=>x.toFixed(d);
const label=s=>s.replaceAll('-',' ');
export async function readings(signal){
 const [d,experiment]=await Promise.all(['course','paired'].map(k=>load(k,signal)));
 const row=experiment.records[410],r=d.nn.readings[0],request=d.questions.atto.counts[2];
 const tile=d.review.tile;
 check(row.id===410&&row.raw.both&&!row.corrected.both&&r.record_index===5064&&request.status==='no_record'&&!request.answer&&tile.flagged===10);
 const offset=k=>Math.abs(row[k].x-row.truth);
 const percent=x=>fmt(x*100,2)+'%';
 const readings=[
   {title:'Did clearer mean closer?',stamp:'Case 410 · green 0.2 · group 28',status:'Estimate missed',color:'#89f6df',
    cite:'DIP/main.py L1122–1129 · DIP Lec10.pdf pp. 15–17, 28–29. The 25 px limit is the project test.',
    href:'./app/DIP/main.py#L1122-L1129',steps:[
     step('Input error',fmt(offset('raw'))+' px',`The bottom label is ${fmt(row.truth)} px. The original strip gives ${fmt(row.raw.x)} px. Both the middle and bottom conditions pass.`,{bars:[offset('raw'),25],scale:40}),
     step('PSNR',fmt(row.corrected.quality[1])+' dB',`Point adjustment and smoothing increase PSNR from ${fmt(row.raw.quality[1],2)} to ${fmt(row.corrected.quality[1],2)} dB against the source. SSIM also goes up.`,{bars:[row.raw.quality[1],row.corrected.quality[1]],scale:40}),
     step('Final error',fmt(offset('corrected'))+' px',`The estimate is now ${fmt(row.corrected.x)} px. It misses the bottom limit of less than 25 px. A clearer image can still lose a location.`,{bars:[offset('corrected'),25],scale:40,refused:true})
   ]},
   {title:'Was that turn correct?',stamp:'UCI row 5064 · held out',status:'Wrong class',color:'#ffd090',
    cite:'NN/main.py L249–287 · N.N. Full Lec..pdf pp. 1122, 1159–1162, 1605–1606.',
    href:'./app/NN/main.py#L249-L287',steps:[
     step('Distances','4 inputs',`Front, left, right, back in metres. ${r.raw.map(k=>fmt(k,3)).join(' · ')}. These are UCI data, separate from the camera.`,{bars:r.raw}),
     step('Scaled','4 inputs',`Using the training means and standard deviations gives ${r.normalized.map(k=>fmt(k,3)).join(' · ')}. Coral bars below zero indicate negative values.`,{signed:true,bars:r.normalized}),
     step('Forward',percent(r.probabilities[0]),`Softmax gives the most weight to ${label(r.predicted)}. The log says ${label(r.actual)}. No wheel instruction is generated.`,{bars:r.probabilities,scale:1,refused:true})
   ]},
   {title:'Is there a crack?',stamp:'Authored question · one recorded photo',status:'No record',color:'#b9c9ff',
    cite:'NLP/main.py L2516–2536, L2589–2668 · NLP Full Lec..pdf pp. 252–255, 265–269. Lab 3 cells 18 and 25.',
    href:'./app/NLP/main.py#L2589-L2668',steps:[
     step('Question',String(request.words.length),`“${request.text}” The lookup uses the terms ${request.words.join(' · ')}.`,{words:request.words}),
     step('Top match',fmt(request.ranking[0].score,4),`Counts rank ${request.ranking[0].field} first. It describes a tile score. Similarity alone cannot establish the requested fact.`,{bars:request.ranking.slice(0,3).map(x=>x.score),scale:1}),
     step('Decision','Withhold',`The recorded Atto image has ${tile.flagged} flags at ${tile.threshold}. None is a label for damage. The reply is withheld.`,{refused:true})
   ]}
 ];
 return {readings,tile}
}
