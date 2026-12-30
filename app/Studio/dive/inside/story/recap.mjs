/* Human review. Each mode reads a different local object. No API call or
   command dispatch happens on scene entry, changing modes or clicking a pin. */
import {escape as text, fixed, pct, names, numId} from '../core/route.mjs';
import {chosen,title,wasWithheld} from '../data/request.mjs';
import {argmax} from '../data/measure.mjs';
export function evidence({api,o}){
 const f=api.ready('frame'),r=api.active(17),d=api.ready('mission'),a=api.ready('action');
 const s=d&&!o.mNoReview?chosen(o,d,32):null;
 const pic='Frame '+numId(o.source),start=f?.metrics[0][1],end=f?.metrics[3][1];
 const winner=r?argmax(r.probabilities):-1;
 const label=r?.actual?r.classes.indexOf(r.actual):-1;
 const next=names[winner]||'',expected=names[label]||'';
 const confidence=r?pct(r.probabilities[winner]):'';
 const answer=s?pct(s.models.BoW.scores[s.predicted]):'';
 const outcome=a?.execution?.type;
 return {f,r,s,a,outcome,pic,start,end,label,next,expected,winner,confidence,answer,withheld:wasWithheld(o)}
}
export const studies=['Image','Turn','Request'];
export const returnAt=[6,17,32];
