import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as readline from 'node:readline/promises';
import {command,question,sensorReference} from '../app/Studio/dive/inside/scene/browser-inference.mjs';

const json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const book=json('review/questions59.json'),seed=json('review/seminar.json').nn.readings[0];
const models=['plain','split'].map(x=>json('app/NLP/readback/frozen/'+x+'.json'));
const scores={sensor:0,command:0,question:0};
let max=0,failed=0;
function same(a,b,path=''){
 if(typeof a==='number'&&typeof b==='number'){
    const gap=Math.abs(a-b);max=Math.max(max,gap);
    if(gap<=1e-10)return
 }
 if(a===b)return;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))
    throw Error(path+' '+JSON.stringify([a,b]).slice(0,172));
 const keys=Object.keys(a);
 if(keys.length!==Object.keys(b).length)throw Error(path+' keys '+keys+' / '+Object.keys(b));
 keys.forEach(k=>same(a[k],b[k],path+'.'+k))
}
const reader=readline.createInterface({input:fs.createReadStream(process.argv[2]),crlfDelay:Infinity});
for await(const line of reader){
 const [kind,t,flag]=JSON.parse(line);
 try{
  const result=kind==='sensor'?sensorReference(seed,t.raw,t.record_index,t.actual):
   kind==='question'?question(book,t.text,t.method,flag):
   command(models[+t.morphology],book.arabic,t.text,t.morphology,t.method);
  same(result,t);
  scores[kind]++
 }catch(e){if(failed++<10)console.error(t.text||t.record_index,t.method,e.message)}
}
for(const t of ['','--','💡','<img>','a'.repeat(301)])assert.throws(()=>command(models[1],book.arabic,t));
for(const t of [[],[0,1,1,1],[1,1,1,100],[1,1,NaN,1]])assert.throws(()=>sensorReference(seed,t));
assert.throws(()=>question(book,'Case -12','counts'));
console.log(JSON.stringify({scores,invalid:10,max_abs_error:max,failed}));
assert.equal(failed,0);
assert.deepEqual(scores,{sensor:1095,command:368,question:188});
