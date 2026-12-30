import {naming61} from '../scene/language61.mjs';
// Directed camera stops. The lab, drawings and keyboard use these same IDs.
// id / chapter / short title / title / anchor / seconds per guided stop / distance in scroll viewports
import {sequence} from './sequence.mjs';
const original61=typeof location!=='undefined'&&(new URLSearchParams(location.search).get('baseline')==='1'||new URLSearchParams(location.search).get('talk')==='0');
export const shots=[
 ['begin',0,'The instruction','Before it*moves.', 'left',8,1.1],
 ['eye',0,'The lens','Look closer.', 'left',7,.95],
 ['exposure',1,'The photograph','A veil of*water.', 'left',10,1.13],
 ['planes',1,'Three channels','Inside one*pixel.', 'right',10,1.12],
 ['gain',1,'Point operations','A change*in light.', 'left',12,1.1],
 ['kernel',1,'The neighbourhood','Nine become*one.', 'right',14,1.24],
 ['relief',1,'The reference','Where did it*go wrong?', 'left',12,1.16],
 ['exceptions',1,'The reversal','The same fix*can hurt.', 'right',20,1.26],
 ['range',2,'The distances','A different*kind of sight.', 'left',11,1.2],
 ['network',2,'The architecture','Follow a*signal.', 'left',11,1.12],
 ['sum',2,'The weighted sum','Inside a*hidden unit.', 'right',13,1.18],
 ['relu',2,'ReLU','What gets*through?', 'right',12,1.16],
 ['scores',2,'Softmax','Four ways*to turn.', 'left',13,1.1],
 ['loss',2,'Cross-entropy','The wrong*turn.', 'left',12,1.15],
 ['back',2,'Backpropagation','Follow the*error back.', 'right',15,1.3],
 ['step',2,'A training update','A single*update.', 'left',14,1.2],
 ['epochs',2,'Training over time','Watch it*learn.', 'left',23,1.3],
 ['turn',2,'One centimetre','How close*was the call?', 'right',13,1.35],
 ...sequence.map((s,n)=>[s.id,3,original61?s.name:naming61[n],s.title,s.side,s.seconds,s.span]),
 ['command',4,'The operator','Can it say*no?', 'left',13,1.23],
 ['return',4,'The return','Your*decision.', 'left',10,1]
].map(([id,part,name,title,side,seconds,span],i)=>({id,part,name,title,side,seconds,span,i}));
export const chapters=[
 {id:'first',title:'The request',code:'Inspection concept',alias:'Prologue',at:0},
 {id:'sight',title:'The photograph',code:'CSE281',alias:'Image processing',course:'DIP',at:2},
 {id:'mind',title:'The wrong turn',code:'AIE231',alias:'Neural networks',course:'NN',at:8},
 {id:'words',title:'Mission Intelligence',code:'AIE241',alias:'Language',course:'NLP',at:18},
 {id:'review',title:'The operator',code:'Engineering demo',alias:'Review',at:shots.findIndex(s=>s.id==='command')}
];
export const opening=shots.findIndex(s=>s.id==='request'),lastWord=shots.findIndex(s=>s.id==='permission');
export const finalStudy=shots.findIndex(s=>s.id==='command'),last=shots.length-1;
// Course views slice the same physical track. IDs, world-space keyframes,
 // saved controls and the exact scientific evidence remain global.
const request=typeof location==='undefined'?null:new URLSearchParams(location.search).get('present');
export const course=chapters.find(c=>c.course&&c.code===request)?.code||null;
export const presented=course==='AIE241';
export const focusLab=({AIE241:'mission',AIE231:'nn',CSE281:'dip'})[course];
export const limits=course==='CSE281'?[2,7]:course==='AIE231'?[8,17]:presented?[opening,lastWord]:[0,last];
export const [firstView,finalView]=limits;
export const progress=p=>clamp((p-firstView)/(finalView-firstView));
export const onStage=n=>n>=firstView&&n<=finalView;
export const displayed=()=>shots.slice(firstView,finalView+1);
export const navigation=course==='CSE281'?[
 {at:2,alias:'Frame'},{at:3,alias:'Pixel'},{at:5,alias:'Filter'},{at:6,alias:'Evidence'}
]:course==='AIE231'?[
 {at:8,alias:'Sensors'},{at:9,alias:'Network'},{at:13,alias:'Loss'},{at:15,alias:'Training'},{at:17,alias:'Test'}
]:presented?[
 {at:opening,alias:'Request'},{at:opening+3,alias:'Features'},
 {at:opening+7,alias:'Results'},{at:opening+13,alias:'Live test'}
]:chapters.slice(1);
export const companionNumber=n=>n>=opening&&n<=lastWord?n-opening+1:null;
export const names=['Forward','Slight right','Sharp right','Slight left'];
export const axes=['Front','Left','Right','Back'];
export const colours=['Blue','Green','Red'];
export {labels as categories} from '../data/request.mjs';
export const shotIndex=id=>shots.findIndex(s=>s.id===id);
export const stepName=i=>String(i+1).padStart(2,'0');
export const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x));
export const lerp=(a,b,q)=>a+(b-a)*q;
export function smooth(a,b,t){const p=clamp((t-a)/(b-a));return p*p*(3-2*p)}
export function fixed(x,n=3){
 if(!Number.isFinite(x))return '—';
 if(x!==0&&Math.abs(x)<.5*Math.pow(10,-n))return x.toExponential(2).replaceAll('-','−');
 return (x===0?'0':x.toFixed(n)).replace('-','−')
}
// A small nonzero share must not round to zero, or its complement to certainty.
export const pct=(x,n=2)=>{
 const last=Math.pow(10,-n);
 if(x>0&&x<1&&100*x<.5*last)return '<'+(.5*last).toFixed(n+1)+'%';
 if(x>0&&x<1&&100*(1-x)<.5*last)return '>'+(100-last).toFixed(n)+'%';
 return fixed(100*x,n)+'%'
};
export const plus=(x,n=3)=>(x>0?'+':'')+fixed(x,n);
export const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const numId=n=>String(n+1).padStart(2,'0');
export const screenOptions={
 glide:[0,.98,.74,.01,'Ease into each stop'],hold:[.32,.78,.586,.002,'Guided hold fraction'],
 lessons:[0,1,1,1,'Guided demonstrations'],
 pace:[.52,2.2,1,.02,'Scroll distance'],speed:[.4,2.2,1,.05,'Guided speed'],
 damping:[0,.4,.105,.005,'Camera lag · seconds'],zoom:[.7,1.4,1,.01,'Camera distance'],
 optic:[.18,1.23,1,.01,'Lens separation'],
 yaw:[-45,45,0,1,'Orbit · degrees'],tilt:[-22,22,0,1,'Pitch · degrees'],
 shift:[-.18,.18,0,.005,'Horizontal framing'],rise:[-.14,.14,0,.005,'Vertical framing'],
 light:[.45,1.7,1,.01,'Key light'],mist:[.12,1.7,1,.02,'Depth haze'],
 rover:[0,1.32,1,.02,'Rover scale'],fittings:[0,1.5,1,.02,'Instrument housing'],daylight:[0,1.54,1,.02,'Gallery windows'],
 particles:[0,1.5,.75,.05,'Suspended particles'],path:[.25,2.2,1,.05,'Pulse speed'],
 links:[.05,1.5,.78,.01,'Unselected connections'],spread:[.68,1.35,1,.01,'Layer spacing'],
 fold:[.38,1.55,1,.01,'Word spacing'],filament:[.4,1.8,1,.02,'Feature paths'],trialDepth:[.4,1.7,1,.02,'Loss separation'],
 terrain:[.15,1.85,1,.01,'Error height scale'],cut:[.55,1.5,1,.05,'Transition overlap'],
 res:[.6,1.45,1,.05,'Render scale']
};
export const defaults=()=>Object.fromEntries(Object.entries(screenOptions).map(([key,a])=>[key,a[2]]));
// Magnetism applies only in the dim space BETWEEN two readable poses.
// Sparse wheel notches must accumulate. Never return a slow gesture to its origin.
// The second speaker at the shared camera is fully visible from .18 through .34.
export function readableStop(q,direction,shared){
 const lo=Math.floor(q),part=q-lo;
 if(part<=.152||part>=.848)return q;
 const handoff=shared&&(lo===2||lo===6);
 if(handoff&&part<=.34){
   if(part<.18&&direction>0)return lo+.252;
   return q
 }
 const forward=direction>0||!direction&&part>=.5;
 return forward?lo+1:lo+(handoff ? .252 : 0)
}
export function itinerary(settings,edits={}){
 const amount=settings.glide;
 const drift=x=>lerp(x,x*x*(3-2*x),amount);
 function reverse(amount){
   if(amount<=0||amount>=1)return clamp(amount);
   let a=0,b=1;
   for(let n=0;n<26;n++){const m=.5*(a+b);if(drift(m)<amount)a=m;else b=m}
   return (a+b)*.5
 }
 const marks=[0],height=Math.max(570,innerHeight);
 for(let j=0;j<shots.length-1;j++)
   marks.push(marks[j]+Math.round(height*settings.pace*(edits[shots[j].id]?.span??shots[j].span)));
 const top=marks[firstView];
 for(let j=0;j<marks.length;j++)marks[j]-=top;
 function position(scroll){
   let i=firstView;while(i<finalView-1&&scroll>=marks[i+1])i++;
   return i+drift(clamp((scroll-marks[i])/(marks[i+1]-marks[i])))
 }
 function offset(t){
   t=clamp(t,firstView,finalView);const a=Math.min(Math.floor(t),finalView-1);
   return lerp(marks[a],marks[a+1],reverse(t-a))
 }
 return {marks,position,offset,end:marks[finalView]}
}
