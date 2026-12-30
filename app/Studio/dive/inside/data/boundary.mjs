/* Read both studies at a crossing. These functions are deliberately read-only.
   The recorded NN probabilities are never input to the language classifier. */
import {chosen,title,reviewState} from './request.mjs';
import {names,axes,fixed,pct} from '../core/route.mjs';

export function crossing({api,o},at){
 if(at===7){
    const q=api.ready('record');if(!q)return null;
    return {at,kind:'distances',row:q.record_index,raw:q.raw.slice(),axis:o.input,
       caption:'Row '+q.record_index+'   /   Independent distance readings',
       key:'Front, left, right and back are measurements in metres. The outer marks scale to the largest reading. The photograph supplies none of these values.',
       values:axes.map((label,j)=>[label,fixed(q.raw[j],3)+' m'])}
 }
 if(at!==17&&at!==32)return null;
 const bank=api.ready('mission');
 if(!bank)return null;
 const lang=chosen(o,bank,at===17?18:32);
 if(at===17){
    const n=api.active(17);
    if(!n||!lang)return null;
    const probs=n.probabilities,win=probs.indexOf(Math.max(...probs));
    const from=n.record_index==null?'Edited reading':'Record '+n.record_index;
    return {at,kind:'request',output:names[win],winner:win,probabilities:probs.slice(),id:n.record_index,
       sentence:lang.input,tokens:lang.tokens.length,source:lang.origin,
       caption:from+'   /   '+(lang.origin==='Authored train'?'Authored training request':lang.origin),
       key:'Read the four probabilities counterclockwise from the top. Arc length shows probability. A very small value may be invisible. The sentence below has a separate source. A preferred turn supplies no instruction.',
       values:[[from,names[win]+' · '+pct(probs[win],3)],
         ...names.map((name,i)=>[['Amber','Violet','Aqua','Blue'][i]+' · '+name,pct(probs[i],6)]),
         [lang.origin,lang.input],
         ['Language classifier',title(lang.predicted)+' · advisory only'],['Rule decision',title(lang.decision.rule_label)]]}
 }
 const q=!o.mNoReview?lang:null;
 const state=reviewState(o,api,q),checking=state==='Checking',done=state==='Simulated';
 const route=q?title(q.decision.rule_label):'None';
 const reason=checking?'Waiting for the current analysis.':
   !q?'There is no valid request for review.':
   done?'The operator confirmed this simulation. There is no physical output.':
   state==='Withheld'?'The operator withheld confirmation. The simulation did not run.':
   q.proposal?'A suggestion still needs a separate human decision. Scrolling cannot provide it.':
   q.passages.length?'This question retrieves saved evidence. There is no action to confirm.':
   'The rule check refused the request. The predicted class cannot override it.';
 return {at,kind:'review',state,route,done,proposal:!!q?.proposal,words:q?.input||null,
    motor_output:false,caption:state+'   /   Software only',
    key:reason,values:[['Selected input',q?.input??'None'],['Model suggestion',q?title(q.predicted):'None'],
        ['Rule decision',route],['Review state',state],['Motor output','false']]}
}
