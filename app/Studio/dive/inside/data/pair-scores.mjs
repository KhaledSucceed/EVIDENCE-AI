/* The quality study has 40 originals and 15 controlled settings. This
   module indexes the recorded pairs. It cannot request a photograph,
   change the fitted preset, estimate a score or create a new reference. */
import {fixed,plus,numId} from '../core/route.mjs';
import {act,select} from '../core/controls.mjs';

const folders=new WeakMap();
const families=['blue','green','cloudy'];
const headings=['Both rose','PSNR fell · SSIM rose','PSNR rose · SSIM fell','Both fell'];
const simple=['Both rose','PSNR ↓ · SSIM ↑','PSNR ↑ · SSIM ↓','Both fell'];
const states=['PSNR rose and SSIM rose','PSNR fell and SSIM rose','PSNR rose and SSIM fell','PSNR fell and SSIM fell'];
function check(ok){
 if(!ok)throw Error('The saved CSE281 pairs do not agree with their results. Restore the verified observations.')
}
export function pairedScores(images){
 let old=folders.get(images);if(old)return old;
 const {rows,summary,order}=images;
 check(rows.length===600&&summary.n===600&&order.join(' ')==='family level mse psnr ssim output_mse output_psnr output_ssim');
 const lists=headings.map(()=>[]),seen=new Set(),sums=Array(6).fill(0);
 const points=rows.map((r,id)=>{
    const [cast,level,m,p,s,u,q,t]=r;
    const source=Math.floor(id/15),water=Math.floor(id/5)%3,strength=id%5;
    const key=[source,cast,level].join('/');
    check(!seen.has(key)&&cast===families[water]&&level===((strength+1)/5).toFixed(1));
    seen.add(key);
    check(r.length===8&&r.slice(2).every(Number.isFinite)&&m>0&&u>0);
    const x=q-p,y=t-s;
    check(x!==0&&y!==0&&Math.sign(x)===Math.sign(m-u));
    // The plotted limits are fixed, with a margin on every side. A
    // different set of measurements must never be silently clipped.
    check(x>-12&&x<20&&y>-.16&&y<.32);
    for(let j=0;j<6;j++)sums[j]+=r[j+2];
    const bucket=Number(x<0)+2*Number(y<0);
    const item={id,source,water,strength,cast,level,x,y,bucket,row:r};
    lists[bucket].push(item);
    return item
 });
 const count=lists.map(group=>group.length);
 check(count.every(Boolean)&&summary.ties.every(n=>n===0)&&count[1]+count[3]===summary.regressions[1]&&
     count[2]+count[3]===summary.regressions[2]&&summary.regressions[0]===summary.regressions[1]);
 check([...summary.before,...summary.after].every((v,i)=>Math.abs(v-sums[i]/points.length)<1e-7));
 const bank={points,lists,count,order};folders.set(images,bank);return bank
}

export function nextScore(images,bucket,available){
 const list=pairedScores(images).lists[bucket];
 if(!list)return null;
 // The comparison uses the same pair in the portable and full routes.
 // The cited frame 09 is the counterexample in the speaking notes.
 const teachingCase=[2,120,10,0][bucket];
 return (list.find(t=>t.id===teachingCase&&available(t.id))??list.find(t=>available(t.id))??list[0]).id
}

export function scoreStory(o,images,available){
 const bank=pairedScores(images),point=bank.points[o.metricCase];
 const {id,bucket:x,cast,source,level,row}=point;
 const group=bank.lists[x],viewable=available(id),amount=bank.count[x];
 const choice=select('scoreGroup','Change',simple,x);
 const cases=select('metricCase','Case',group.map(t=>[t.id,String(t.id)]),id);
 const line='PSNR <strong>'+plus(point.x,2)+' dB</strong> &nbsp; SSIM <strong>'+plus(point.y,4)+'</strong>';
 const rows=[
   ['Case '+id,'Frame '+numId(source)+' · '+cast+' '+level+' · synthetic degradation'],
   ['Change','Output minus input for the same reference. Right means higher PSNR. Up means higher SSIM.'],
   ['MSE',fixed(row[2],6)+' → '+fixed(row[5],6)],
   ['PSNR',fixed(row[3],6)+' → '+fixed(row[6],6)+' dB'],
   ['SSIM',fixed(row[4],7)+' → '+fixed(row[7],7)],
   ['Selected pair',states[x]],...states.map((s,i)=>[s,bank.count[i]+' of '+bank.points.length]),
   ['Two directions disagree',(bank.count[1]+bank.count[2])+' of '+bank.points.length],
   ['Scope','40 different originals, each with 15 synthetic versions. Human visibility was not measured.'],
   ['Scale','Horizontal −12 to +20 dB. Vertical −0.16 to +0.32. Lines cross at no change. Close values can overlap. Count each recorded pair once.'],
   ['Photograph',viewable?'Choose Open in Lab to examine the selected pixels. The presentation photo stays unchanged.':'Scores only in this copy. The full paired archive is needed to open this frame.']
 ];
 return {headline:x===1||x===2?'When scores*disagree.':x===0?'What got*better?':'Both scores*fell.',
   caption:'CSE281   /   600 synthetic pairs',line,rows,
   copy:'Right means higher PSNR. Up means higher SSIM. Select a point or count. <strong>'+amount+' of 600</strong> · '+headings[x]+'.',
   controls:choice+cases+(viewable?act('open-score','Open in Lab ↗','strong'):'')+act('close-scores','Blue pair'),
   tail:'Frame '+numId(source)+' · '+cast+' '+level+' · '+(viewable?'Recorded scores':'Scores only · needs archive'),
   question:'Did the two measures always move together?',
   answer:'No. PSNR fell while SSIM rose on '+bank.count[1]+' pairs. The reverse occurred on '+bank.count[2]+'. The measures compare different properties against a reference.',
   evidence:{scope:'Recorded CSE281 test pairs',photoAvailable:viewable,case:id,frame:source+1,order:bank.order,
     values:row,change:{psnr:point.x,ssim:point.y},directions:states,counts:bank.count,selected:states[x],cases:group.map(r=>r.id)}}
}
