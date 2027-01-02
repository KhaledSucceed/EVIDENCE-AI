// Two frozen classifiers, evaluated directly from the project's recorded parameters.
// A row is [zero-based ID, front, left, right, rear, observed class]. Distances use metres.
'use strict';
const TurnModel = (() => {
  const {mean, std, weights, linear, rows, training} = TURN_DATA;
  const byID = new Map(rows.map(r => [r[0],r]));
  const inputs = row => row.slice(1,5);
  const sum = a => a.reduce((v,x) => v+x,0);
  const range = (n, fn) => Array.from({length:n},(_,k)=>fn(k));
  const isDistance = v => Number.isFinite(v) && v>0 && v<=5;
  function forward(raw, w=weights) {
    if (raw.length!==4 || !raw.every(isDistance)) throw new RangeError('Expected four distances in (0,5] metres.');
    const x = raw.map((v,k) => (v-mean[k])/std[k]);
    const n = w.length===20 ? 0 : 12;
    const a = range(n, j => sum(x.map((v,i)=>v*w[n*i+j]))+w[4*n+j]);
    const h = a.map(v=>Math.max(0,v));
    const z = range(4,k=>sum((n?h:x).map((v,i)=>v*w[n*5+i*4+k]))+w[w.length-4+k]);
    const shift = Math.max(...z);
    const e = z.map(v=>Math.exp(v-shift));
    const denominator = sum(e);
    const p = e.map(v=>v/denominator);
    return {x,a,h,z,p, winner:z.indexOf(shift), gap:z[0]-z[2]};
  }
  function measure(id, raw) {
    const row = byID.get(id);
    if (!row) throw new RangeError('Record outside the test set.');
    const original = inputs(row);
    const distances = raw ? raw.slice() : original;
    const actual = original.every((v,i)=>distances[i]===v) ? row[5] : null;
    const nn = forward(distances);
    return {id,raw:distances,nn,linear:forward(distances,linear),actual,
            match:actual===null?null:nn.winner===actual};
  }
  function front(cm) {
    return measure(5064,[cm/100,...inputs(byID.get(5064)).slice(1)]);
  }
  const test = rows.map(r=>measure(r[0]));
  const groups = [[],[],[],[]]; // both correct, NN only, linear only, both wrong
  const confusion = range(4,()=>[0,0,0,0]);
  const changes=range(4,()=>[]);
  for (const item of test) {
    const {nn,actual,match,raw} = item;
    const other = item.linear.winner===actual;
    groups[match ? (other?0:1) : (other?2:3)].push(item.id);
    confusion[actual][nn.winner]++;
    for(let k=0;k<4;k++){
      const distances=raw.slice();
      distances[k]-=.01;
      const shifted=forward(distances);
      if(nn.winner!==shifted.winner) {
        changes[k].push({id:item.id, original:nn, edited:shifted, raw:distances, match});
      }
    }
  }
  const mistakes = test.filter(m=>!m.match).map(m=>m.id);
  const low = front(89).nn, high = front(90).nn;
  // Between these two inputs, all preactivations keep their sign. Consequently every
  // logit is affine on this interval. No claim is made outside it.
  const stable = high.a.every((v,i)=>v*low.a[i]>0);
  const crossing = stable ? 89-low.gap/(high.gap-low.gap) : null;
  const contribution = (nn,unit,k)=>nn.h[unit]*weights[60+4*unit+k];
  const delta = high.h.map((v,i)=>(low.h[i]-v)*(weights[60+4*i]-weights[62+4*i]));
  const before = forward(inputs(training.row),training.before);
  const after = forward(inputs(training.row),training.after);
  const velocity = training.momentum*training.velocity+training.gradient;
  return {byID, test, isDistance, inputs, measure, front, forward, groups, confusion, changes, flipped:changes[0].length, mistakes,
          stable, crossing, low, high, contribution, delta, before, after, velocity};
})();
