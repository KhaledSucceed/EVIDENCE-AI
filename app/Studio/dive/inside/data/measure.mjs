import {topology,address} from './topology.mjs';
import {verifiedTrace,defaultsForReader,models,labels} from './request.mjs';
import {defaults,validateRuns,prepareMatrix} from './assessment.mjs';
import {names,axes,clamp,course} from '../core/route.mjs';
const sum = a=>a.reduce((x,y)=>x+y,0);
export const argmax=v=>v.indexOf(Math.max(...v));
const near=(a,b,e=1e-10)=>Math.abs(a-b)<=e;
const match=(a,b)=>a.length===b.length&&a.every((v,i)=>near(v,b[i]));
export function requireData(ok,why='Unexpected data in this response.'){
 if(!ok)throw Error(why)
}
export const lossFor=t=>t?.cross_entropy;
// Match the float32 multiply and add used before clipping and byte storage.
export const pointAt=(value,p,l)=>Math.fround(Math.fround(value*Math.fround(p))+Math.fround(l));
export const caseId=o=>o.source*15+o.water*5+o.strength;
// Case 12, zero-based centre and green channel from the CSE281 speaking notes.
// The same source's blue comparisons are cases 0 and 2. Frame 09 remains selectable.
export const speakingFrame=Object.freeze({source:0,water:2,strength:2,x:160,y:90,ch:1,stage:0,compare:3,tap:4,blue:0,wipe:.61,metricCase:null});
export const speakingNetwork=Object.freeze({...defaults(),
   index:5064,unit:1,input:0,out:0,score:2,select:'hidden',direction:0,phase:0,after:1,weight:0,
   architecture:1,epoch:4,backStep:0,metres:null,replayUnit:null,networkMode:'path',hotEdge:null,preview:null,pass:null});
export const example=()=>({...speakingFrame,...speakingNetwork,...defaultsForReader(),
   command:'Follow the wall',review:1,joined:false,mask:1,signal:1,receipt:[]});

export function forwardLayout(I,w,h){
 const rows=(d,b,r,c)=>Array.from({length:r},(_,i)=>d.slice(b+i*c,b+(i+1)*c));
 const d=topology({hidden:h,normalized:I,weights:w});
 const W1=h?rows(w,0,d.I,h):[],b1=w.slice(d.B1,d.W2);
 const W2=rows(w,d.W2,h||d.I,d.O),b2=w.slice(d.B2);
 const add=(layer,B,W)=>B.map((bias,j)=>sum(layer.map((x,i)=>x*W[i][j]))+bias);
 const a=add(I,b1,W1),z=a.map(v=>Math.max(0,v)),logits=add(h?z:I,b2,W2);
 const E=logits.map(q=>Math.exp(q-Math.max(...logits))),probabilities=E.map(q=>q/sum(E));
 requireData(w.length===d.total&&probabilities.every(Number.isFinite));
 return {hidden:h,normalized:I,hidden_preactivation:a,activations:z,W1,b1,W2,b2,weights:w,
    logits,probabilities}
}
export function unpack(e,w,h,classes){
 const q=forwardLayout(e.normalized,w,h);
 requireData(match(q.activations,e.activations)&&match(q.probabilities,e.probabilities),
    'The replay lost alignment with the recorded predictions.');
 return {...q,raw:e.raw,classes,actual:classes[e.actual],predicted:classes[argmax(e.probabilities)],
    record_index:e.index,activations:e.activations,probabilities:e.probabilities}
}
export function tryValue(record,preview){
 if(!record||!preview)return record;
 const w=record.weights.slice(),{id,delta}=preview;
 requireData(Number.isInteger(id)&&id>=0&&id<topology(record).total&&Number.isFinite(delta)&&Math.abs(delta)<=6,
    'Select one parameter and a change from −6 to +6.');
 w[id]+=delta;
 const q=forwardLayout(record.normalized,w,record.hidden);
 // No label, loss, gradients or test score are attached to a temporary trace.
 return {...q,preview:true,raw:record.raw,classes:record.classes,record_index:record.record_index,
       actual:null,predicted:record.classes[argmax(q.probabilities)],motor_output:false}
}
export function fromHistory(c,o,step){
 if(step===15){
   const u=c.update;
   return unpack(o.after?u.after:u.before,o.after?u.weights:u.previous_weights,u.hidden,c.classes)
 }
 const run=c.runs[o.architecture],s=run.states[clamp(o.epoch,1,run.states.length)-1];
 return unpack(s.example,s.weights,run.hidden,c.classes)
}
export const parameter=address;
export function updateValue(c,k){
 const u=c.update;
 return {w:u.previous_weights[k],v:u.previous_velocity[k],g:u.gradient[k],
   next:u.weights[k],v2:c.momentum*u.previous_velocity[k]+u.gradient[k],...parameter(k,u)}
}
export function rgb(v){return 'rgb('+[...v].reverse().join(',')+')'}


