export const labels=['navigate','enhance','nav_report','vision_report','reject'];
export const short=['Navigate','Enhance','Nav report','Image report','Reject'];
export const models=['BoW','TF-IDF','Bigram TF-IDF'];
export const methods=['Majority','Rules',...models];
export const taggers=['Default','Unigram','Bigram + backoff'];
export const splits=['train','validation','test'];
export const title=k=>short[labels.indexOf(k)]??'No prediction';
const cleanSlot=()=>({draft:'',expect:'',answer:null,issue:''});
export const defaultsForReader=()=>({mKey:'0',mWord:0,mToken:0,mClass:0,mModel:0,mPart:0,mEpoch:180,
  mTest:2,mTrue:4,mGuess:4,mError:1,mTagger:2,mSource:3,mPOS:4,mBoundary:0,mLookup:0,mRule:0,mSlot:0,mSerial:0,mNoReview:false,
  mAttempts:[cleanSlot(),cleanSlot()],mPending:false,mChallenge:3,mHint:'',mWithheld:null,mPreview:false,mSum:-1,
  mEntry:0,mHit:-1,mWitness:-1});
export const cases=[['0','Follow the wall'],['negated','Add “do not”'],['25','Enhance'],['synonym','Paraphrase'],['spelling','Misspelling'],['conflict','Two tasks'],['nav','Accuracy'],['dip','Image scores'],['unsupported','Motors'],['no-target','No target']];
export const focusKey=(o,d,i)=>{
  if(i===27)return String(d.missed[o.mError]);
  if(i===29)return ['nav','dip','50','75'][o.mLookup];
  if(i===30)return ['spelling','conflict','no-target','unsupported','negated'][o.mRule];
  if(i===31)return 'live'+o.mSlot;
  return o.mKey
};
export function chosen(o,d,i){
 const key=focusKey(o,d,i);
 if(key.startsWith('live'))return o.mAttempts[Number(key.slice(4))]?.answer??null;
 return d.traces[key]??null
}
export const posSample=(o,d)=>d.pos.samples[o.mSource]??d.pos.samples[0];
export function snapshot(o,d,i){
 const name=i===21||i===27||i===30||i===31||i===32?0:i===22?o.mModel||1:o.mModel;
 const q=chosen(o,d,i),v=q?.models?.[models[name]],parts=v?.features??[],
       column=parts[Math.min(o.mWord,parts.length-1)]??null,k=o.mClass;
 return {q,v,parts,column,k,id:focusKey(o,d,i)}
}
export function verifiedTrace(q,text,bank){
 function require(ok){if(!ok)throw Error('The returned measurements disagree with the selected text. Retry after checking the local model.')}
 require(q.input===text&&q.motor_output===false&&!q.human_confirmed&&q.rule?.motor_output===false&&
     q.decision?.classifier_permission===false&&q.selected===bank.selected&&Array.isArray(q.tokens));
 if(!q.decision.valid){require(q.decision.rule_label==='reject'&&q.predicted===null&&!q.proposal);return q}
 require(q.models[q.selected].label===q.predicted&&q.decision.rule_label===
     (q.rule.status!=='accepted'?'reject':q.rule.intent==='report'?
      (q.rule.target==='navigation'?'nav_report':'vision_report'):q.rule.intent));
 require((q.proposal?.motor_output??false)===false&&!!q.proposal===q.decision.requires_confirmation);
 for(const name of models){
   const v=q.models[name];
   require(v.width===bank.training[name].width&&v.vector.length===v.width&&v.model===name&&v.advisory_only);
   const logits=v.intercept.slice();
   for(const term of v.features){
      require(term.index>=0&&term.index<v.width&&term.value===v.vector[term.index]);
      for(let k=0;k<5;k++){
         require(Math.abs(term.value*term.weight[k]-term.contribution[k])<1e-9);
         logits[k]+=term.contribution[k]
      }
   }
   const exp=logits.map(x=>Math.exp(x-Math.max(...logits))),sum=exp.reduce((x,y)=>x+y,0);
   require(logits.length===5&&logits.every((x,k)=>Math.abs(x-v.logits[k])<1e-9&&
      Math.abs(exp[k]/sum-v.scores[labels[k]])<1e-9)&&v.label===labels[exp.indexOf(Math.max(...exp))])
 }
 return q
}
// An operator's answer is distinct from the rule decision. Bind it to this
// local selection only. It carries no ticket, input text or permission.
export const wasWithheld=o=>Number.isInteger(o.mWithheld)&&o.mWithheld===o.mSerial&&!o.mNoReview;
export function reviewState(o,api,q){
 const reply=api.ready('action'),same=q&&reply?.language?.input===q.input?reply:null;
 if(o.mPending||api.ds.action.state==='loading')return 'Checking';
 if(o.mNoReview||!q)return 'No request';
 if(same?.execution)return 'Simulated';
 if(same?.confirmation_required)return 'Review';
 if(q.proposal)return wasWithheld(o)?'Withheld':'Proposal';
 return q.passages.length?'Read only':'Refused'
}
