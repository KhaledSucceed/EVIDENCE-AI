// A read-only adapter to the same scene contract as the local Python-backed player.
import {records} from './manifest.mjs';
import {example,forwardLayout,fromHistory,argmax} from './measure.mjs';
import {verifiedTrace,models} from './request.mjs';
import {read as verifiedBytes} from '../scene/replay-bank.mjs';


export const ids=[12,0,2,120,122,132,599];
const check=(x,v)=>{if(!x)throw Error('Check failed · '+v)};
const close=(a,b)=>Array.isArray(a)&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-8);
// Four whole-frame measurements and a reference label. Never render a photo.
function badge(k,d){
 const sheet=document.createElement('canvas');sheet.width=320;sheet.height=180;
 const g=sheet.getContext('2d');g.fillStyle='#0c2830';g.fillRect(0,0,320,180);
 g.fillStyle='#a0dfcf';g.font='500 16px monospace';
 g.fillText(k===4?'ARCHIVE · REFERENCE':'MEASURED    /    CASE  '+d.id,18,34);
 if(k<4){
   const [m,p,s]=d.metrics[k];
   g.font='500 45px sans-serif';g.fillStyle='#f6f4e8';g.fillText(p.toFixed(2)+' dB',17,98);
   g.font='500 20px monospace';g.fillStyle='#c5e1df';g.fillText('SSIM  '+s.toFixed(4),18,145);
 }else{g.fillStyle='#f1c986';g.font='500 23px sans-serif';g.fillText('Image kept private',18,99)}
 return sheet
}
export async function loadBank(status){
 const bank={},o=example(),files=Object.keys(records);let loaded=0;
 const ds={action:{state:'idle'},trial:{state:'idle'},comparison:{state:'idle'}};
 const stop=new AbortController(),sizes=new Map();
 let lastUpdate=0;
 try{
   await Promise.all(files.map(async k=>{
     const [path,hash]=records[k];
     const bytes=await verifiedBytes(path,hash,stop.signal,(size,retry)=>{
       sizes.set(k,size);
       if(performance.now()-lastUpdate<180&&(!retry||size))return;
       lastUpdate=performance.now();
       const kb=Math.floor([...sizes.values()].reduce((a,b)=>a+b,0)/1024);
       const msg=retry&&!size?'Retrying '+k+'…':'Reading evidence · '+kb.toLocaleString('en')+' KiB';
       status(msg,.26*loaded/files.length)
     });
     const obj=JSON.parse(new TextDecoder().decode(bytes));
     bank[k]=obj;ds[k]={state:'ready',value:obj};
     status('Verified '+(++loaded)+' of '+files.length+' records…',.26*loaded/files.length)
   }))
 }catch(e){stop.abort();throw e}
 const {mission:m,history:h,navigation:n,observations:ob}=bank;
 check(ob.images.rows.length===600&&ob.distance.rows.length===1092,'observations');
 check(m.rows.length===129&&m.missed.length===6&&models.every(k=>m.training[k].history.length===180),'language histories');
 for(const q of Object.values(m.traces))verifiedTrace(q,q.input,m);
 check(h.runs.length===4&&h.runs.map(r=>r.states.length).join()==='80,100,100,100','training histories');
 for(const r of h.runs)check(r.states[r.best-1].validation.loss===Math.min(...r.states.map(e=>e.validation.loss)),'selected epoch');
 const first=bank.record,second=n.second;
 for(const r of [first,second]){
    check(r.motor_output===false&&[5064,4364].includes(r.record_index),'record');
    check(close(r.weights,h.runs[1].states[h.runs[1].best-1].weights),'selected model');
    const a=forwardLayout(r.normalized,r.weights,r.hidden);
    check(close(a.probabilities,r.probabilities)&&close(a.activations,r.activations),'saved example')
 }
 const grid=bank.crossing=n.crossing;
 const sweep=grid.probabilities.map((probs,j)=>{
   const raw=first.raw.slice();raw[0]=(8900+j)/10000;
   const norm=raw.map((v,k)=>(v-first.mean[k])/first.std[k]),q=forwardLayout(norm,first.weights,first.hidden);
   check(close(q.probabilities,probs),'frozen sweep');
   return {...q,raw,probabilities:probs,classes:first.classes,predicted:first.classes[argmax(probs)],actual:null,motor_output:false}
 });
 check(sweep.length===101&&close(sweep[100].probabilities,first.probabilities),'1 cm');
 const diagrams=new Map();
 for(const id of ids){
    const r=bank['case'+id],z=ob.images.rows[id],f={...r,id,metrics:[r.metrics.before,r.intermediates.point,r.intermediates.spatial,r.metrics.after]};
    check(r.case===id&&close(z.slice(2,5),f.metrics[0])&&close(z.slice(5),f.metrics[3]),'paired metrics');
    check(f.trace.x===160&&f.trace.y===90,'coordinate');
    f.images=Array.from({length:5},(_,k)=>badge(k,f));diagrams.set(id,f);
 }
 const setFrame=id=>{
    check(diagrams.has(id),'case index');
    const f=bank.frame=diagrams.get(id);ds.frame={state:'ready',value:f};
    Object.assign(o,{source:Math.floor(id/15),water:Math.floor(id%15/5),strength:id%5,stage:3,tap:4})
 };
 const setRow=id=>{
    check([4364,5064].includes(id),'row');
    o.index=id;bank.record=id===4364?second:first;ds.record.value=bank.record;
    o.preview=null;o.metres=null;o.hotEdge=null;
 };
 const setSweep=j=>{
   check(Number.isInteger(j)&&j>=0&&j<=100,'distance');
   if(o.index!==5064)setRow(5064);
   bank.trial=j===100?null:sweep[j];o.metres=bank.trial?.raw??null;
 };
 function choose(id){
   const q=m.traces[id];check(q&&q.input,'request');
   Object.assign(o,{mKey:String(id),mToken:0,mWord:0,mClass:Math.max(0,m.classes.indexOf(q.predicted)),mSum:-1,mWithheld:null,mNoReview:false,mSerial:o.mSerial+1});
   o.mAttempts[0]={draft:q.input,answer:q,issue:'',expect:q.expected||''};o.mAttempts[1]={draft:m.traces.negated.input,answer:m.traces.negated,issue:'',expect:''};o.mSlot=0;
 }
 function reset(){
    Object.assign(o,example());o.recheck=null;setFrame(12);setRow(5064);choose('0');o.metricCase=0;o.epoch=98
 }
 reset();
  const api={ds,ready:key=>bank[key]??null,plotSample:()=>null,sweepAt:j=>sweep[j],
   active(i){return i===15||i===16?fromHistory(h,o,i):i===17&&o.metres?bank.trial:bank.record}
 };
 return {bank,o,api,choose,setFrame,setRow,setSweep,reset}
}
