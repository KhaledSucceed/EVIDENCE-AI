// The same comparison lens as the studio, driven by the public numeric archive.
import {escape as esc,fixed,pct,names,axes} from '../core/route.mjs';
import {title,labels} from '../data/request.mjs';
import {ids} from '../data/review-bank.mjs?v=47';

export const studies=['image','turn','request'];
const requests=['0','120','119'];
export function begin(o,n){
  if(!o.recheck)o.recheck={prior:o.review,wipe:50,point:0,phrase:1,classIndex:2};
  o.review=n
}
export function finish(o){
  if(o.recheck)o.review=o.recheck.prior;
  o.recheck=null
}
export function changeLook(o,k,n){
  if(!o.recheck||!Number.isInteger(n))return false;
  const key=({glassWipe:'wipe',glassSample:'point',glassPhrase:'phrase',glassClass:'classIndex'})[k];
  const max=({wipe:100,point:100,phrase:2,classIndex:3})[key];
  if(max===undefined||n<0||n>max)return false;
  o.recheck[key]=n;return true
}
export function inLens({o,api}){
  const x=o.recheck;
  if(!x)return null;
  if(o.review===0)return {kind:'pair',frame:api.ready('frame'),divide:x.wipe/100};
  if(o.review===1){
    const original=api.ready('record'),step=original.record_index===5064;
    const active=step?api.sweepAt(x.point):api.active(17),p=active.probabilities;
    const winner=p.indexOf(Math.max(...p));
    return {kind:'turn',original,step,active,winner,answer:step&&x.point<100?null:original.actual,
        outer:step?p[0]:original.probabilities[x.classIndex],inner:step?p[2]:p[x.classIndex]}
  }
  const id=requests[x.phrase],message=api.ready('mission').traces[id];
  return {kind:'language',message,id,blocked:!message.proposal,
    outer:message.models.BoW.scores[message.predicted],inner:message.models.BoW.scores.reject}
}
const button=(action,text,current)=>'<button type="button" data-do="'+action+'"'+(current===undefined?'':' aria-pressed="'+current+'"')+'>'+text+'</button>';
const select=(key,label,items,value)=>'<select data-key="'+key+'" aria-label="'+label+'">'+items.map(([k,v])=>'<option value="'+k+'"'+(value===k?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
const slide=(k,name,n,value)=>'<label class="range">'+name+'<input type="range" data-key="'+k+'" min="0" max="100" step="1" value="'+n+'" aria-label="'+name+'" aria-valuetext="'+value+'"><output>'+value+'</output></label>';
const diff=(a,b,n)=>fixed(a,n)+' → '+fixed(b,n);
const bands=(a,b,c)=>'<b>'+esc(a)+' '+pct(c.outer)+'</b> <b>'+esc(b)+' '+pct(c.inner)+'</b>';
export function compare(ctx,base){
  const x=ctx.o.recheck,c=inLens(ctx),rows=[];
  const data={study:studies[ctx.o.review],human_confirmed:false,motor_output:false};
  let chapter,titleText,copy,value,caption,work,source;
  if(c.kind==='pair'){
    const f=c.frame,[a,,,b]=f.metrics,r=f.trace,rgb=k=>[...r[k]].reverse();
    chapter='CSE281 · Case '+f.id+' · Pixel '+r.x+', '+r.y;
    titleText=b[1]>a[1]?'Closer to the*reference?':'Did it get*worse?';
    copy='Drag across one enlarged pixel. Left is the input, right is the output. Both scores below measure the whole image.';
    value='<b>PSNR '+diff(a[1],b[1],2)+' dB</b> <b>SSIM '+diff(a[2],b[2],3)+'</b>';
    caption='Measured RGB · '+rgb('before').join(' / ')+' → '+rgb('after').join(' / ');
    work=slide('glassWipe','Input',x.wipe,x.wipe+'%')+select('case','Measured case',ids.map(n=>[n,'Case '+n]),f.id);
    source='DIP/cases/case-'+f.id+'.json';
    Object.assign(data,{id:f.id,pixel:{x:r.x,y:r.y,inputRGB:rgb('before'),outputRGB:rgb('after')},inputFraction:c.divide,metrics:f.metrics});
    rows.push(['Image study',f.family+' '+f.severity+' · synthetic degradation'],['Sample','Column '+r.x+', row '+r.y],
      ['Input RGB',rgb('before').join(', ')],['Adjusted RGB',rgb('adjusted').join(', ')],['Output RGB',rgb('after').join(', ')],
      ['Display',x.wipe+'% input. Moving the divider leaves the scores unchanged.'],
      ['PSNR · dB',diff(a[1],b[1],5)],['SSIM',diff(a[2],b[2],6)],['Course','DIP FULL Lec..pdf · p. 461'])
  }else if(c.kind==='turn'){
    const r=c.original,a=c.active;
    chapter='AIE231 · Candidate · Record '+r.record_index;
    const expected=c.answer?names[r.classes.indexOf(c.answer)]:null;
    titleText=c.step?'One centimetre.*Which turn?':'Read the*prediction.';
    copy=c.step?'Outer ring, forward. Inner ring, sharp right. Drag the front reading. Only 90 cm has a recorded answer for this case.':'Choose an output. Both rings show the same recorded input. The front distance experiment uses record 5064.';
    value=bands(c.step?'Forward':'Saved',c.step?'Sharp right':'Current',c);
    caption=names[c.winner]+(expected?' · Recorded '+expected:' · Edited, no recorded label');
    work=c.step?slide('glassSample','Front',x.point,fixed(a.raw[0]*100,2)+' cm'):
      select('glassClass','Output',names.map((s,i)=>[i,s]),x.classIndex)+button('row5064','Try 5064');
    source='review/navigation.json';
    Object.assign(data,{record:r.record_index,raw:a.raw,classes:r.classes,probabilities:a.probabilities,
      predicted:r.classes[c.winner],recordedLabel:c.answer,originalLabel:r.actual,edited:!c.answer});
    rows.push(['Source','UCI record '+r.record_index+' · held out'],['Shown input',expected?'Recorded':'Edited · no label'],
      ...axes.map((s,j)=>[s+' · m',diff(r.raw[j],a.raw[j],4)]),
      ...names.map((s,j)=>[s+' · saved → shown',pct(r.probabilities[j],5)+' → '+pct(a.probabilities[j],5)]),
      ['Recorded label for this input',expected??'Unavailable'],['Original label',r.actual],
      ['Prediction',names[c.winner]],['Course','N.N. Full Lec..pdf · pp. 997, 1041, 1122, 1126'])
  }else{
    const q=c.message,d=q.decision;
    chapter='AIE241 · BoW · '+q.origin+' · Row '+c.id;
    titleText=c.blocked?'Why did it*refuse?':'Who says*yes?';
    copy='“'+q.input+'.” '+(d.blocking_words.length?'The word “'+d.blocking_words.join(', ')+'” blocks this request.':
      d.conjunctions.length?'Two operations in one sentence. The rule refuses the whole request.':'One supported request goes to human review.');
    value=bands(title(q.predicted),'Reject',c);
    caption=c.blocked?'Rule · Refused · No action':'Rule · Proposal only · No action';
    work=select('glassPhrase','Request',[[0,'Follow'],[1,'Negation'],[2,'Two tasks']],x.phrase)+button('encode','Transformer ↗');
    source='review/mission.json';
    Object.assign(data,{row:q.row,origin:q.origin,input:q.input,tokens:q.tokens,prediction:q.predicted,
       scores:q.models.BoW.scores,rule:d.rule_label,status:d.status,proposal:!!q.proposal});
    rows.push(['Request',q.input],['Tokens',q.tokens.join(' · ')],['Outer / inner','Highest BoW score / reject score'],
      ...labels.map(k=>[title(k)+' · BoW',pct(q.models.BoW.scores[k],5)]),
      ['Complete request',d.status],['Reason',d.reason],['Blocking words',d.blocking_words.join(', ')||'None'],
      ['Conjunctions',d.conjunctions.join(', ')||'None'],['Course','NLP Full Lec..pdf · pp. 48–49, 62, 101, 265–266'])
  }
  if(c.kind!=='pair')rows.push(['Scale','One full ring = probability 1. Both start at 12 o’clock.']);
  rows.push(['Review','Saved evidence only · no confirmation'],['Motor output','false']);
  const controls='<div class="lensMode" role="group" aria-label="Compare evidence">'+['Image','Turn','Request'].map((s,i)=>button('lens'+i,s,i===ctx.o.review)).join('')+button('exitLens','Back')+'</div><div class="lensWork">'+work+'</div>';
  return {...base,chapter,title:titleText,copy,value:rows.map(([k,v])=>k+' '+v).join(' · '),bands:value,caption,controls,rows,data,
     provenance:chapter,evidence:source}
}
