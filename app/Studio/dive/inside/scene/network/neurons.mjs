import {rulers} from './ranging.mjs';
import {topology} from '../../data/topology.mjs';
import {T,group,v,TAU,ease,clamp,mix,ink,copper,aqua,white,dial,lenses,fibres,halos} from '../optical.mjs';
import {numId,names,axes,fixed,pct,plus} from '../../core/route.mjs';
import {relay,histories} from './relay.mjs';
import {observatory} from './observatory.mjs';
import {calibration} from './calibration.mjs';
import {learning} from './learning.mjs';
import {anatomy,focusOn,classInks} from './anatomy.mjs';
import {argmax,parameter} from '../../data/measure.mjs';

export const origin=-46;
export function hiddenPosition(j,h,spacing=1){
 // All units in a single plane of depth. Oblique view keeps the layer
 // singular rather than suggesting extra hidden layers in a 2-column layout.
 const u=TAU*j/h;
 return v(-Math.sin(u)*1.262*spacing,Math.cos(u)*2.055,Math.sin(u)*1.12)
}
const endpoint=(i,s,spacing)=>v(s*(2.89+.43*Math.sin(i/3*Math.PI))*spacing,(1.5-i)*1.105,
      -s*.31+.41*Math.cos(i*1.56));

export function signals(scene){
 const root=group(scene,0,0,origin),outposts=group(scene,0,0,-32);
 const spool=group(scene,0,0,origin);
 const compare=observatory(scene),transfer=calibration(scene),training=learning(spool),epochs=histories(spool),sleeve=relay(root);
 const instruments=lenses(root,44),light=halos(root,88),wires=fibres(root,256,43);
 const rulersFor=rulers(outposts);
 const trim=Array.from({length:4},()=>dial(root)),radial=dial(outposts);
 const survey=lenses(outposts,9),sGlow=halos(outposts,12),beams=fibres(outposts,18,25);
 const clock=Array.from({length:4},()=>dial(outposts));
 const tape=fibres(root,124,12),dots=lenses(root,106);
 const gate=dial(root),gate2=dial(root);
 const sections=group(root),analyze=anatomy(root);
 const hinge=Array.from({length:4},(_,i)=>dial(sections,i%2?ink.gold:ink.teal,80));
 const limits=fibres(sections,6,35);
 const zeros=v(),front=[v(0,0,-1),v(-1,0,0),v(1,0,0),v(0,0,1)];
 function distances(ctx){
   const {p,t,o,mark,api,lens,pick,settings:s}=ctx;
   const q=api.ready('record');
   const alpha=(1-ctx.seam)*ease(7.27,7.73,p)*(1-ease(8.47,8.94,p))*(1-.968*ctx.instrumentLight);
   outposts.visible=alpha>0&&!!q;
   if(!outposts.visible)return;
   survey.start();sGlow.start();beams.start();
   const {zero,rate,presence,displayed}=rulersFor(q,p,alpha,o.input,s);
   const stationed=s.rover>0?presence:0;
   ctx.survey={centre:[0,0,-32],presence:stationed,zero,scale:rate,limit:displayed,
     row:q.record_index,metres:q.raw.slice(),ends:q.raw.map(m=>zero+m*rate),receiver:'archived measurements',motor_output:false};
   radial(v(0,-.23,0),.71+.22*stationed,alpha*.54,.04,-Math.PI/2,t*.012);
   if(stationed<.996){
      survey.lens(zeros,.31*(1-stationed),ink.white,.8,1-stationed);
      sGlow.halo(zeros,2.3,ink.blue,.37*(1-stationed))
   }
   for(let i=0;i<4;i++){
     const h=front[i],sel=o.input===i,c=sel?copper:aqua;
     const dist=q.raw[i],end=h.clone().multiplyScalar(zero+dist*rate),focus=ease(8.04,8.91,p);
     end.lerp(endpoint(i,-1,s.spread).add(v(0,0,-14)),focus);
     const near=h.clone().multiplyScalar(zero);
     survey.lens(near,.091,c,1,sel?1:.7,i);
     survey.lens(end,.118,c,.87,sel?1:.72,i);
     sGlow.halo(end,1.4,c,.54);
     beams.arc(near,end,v(0,0,0),c,sel?.024:.014,.92,1);
     for(let n of [-1,1]){
       const nearEdge=near.clone().add(v(h.z*.12*n,0,-h.x*.12*n));
       const farEdge=end.clone().add(v(h.z*.29*n,0,-h.x*.29*n));
       beams.arc(nearEdge,farEdge,zeros,c,.006,.32,.2)
     }
     clock[i](end,.31,alpha*.62,h.x*Math.PI/2,0,t*.04,c);
     if(Math.abs(p-8)<.42)pick(outposts,end,.204,'input',i,axes[i]+' · '+fixed(dist,3)+' m');
     if(Math.abs(p-8)<.42)mark(outposts,end,'sensor'+i,axes[i],fixed(dist,3)+' m',
         {kind:'input',value:i,active:sel,dy:i===3?24:-21});
   }
   beams.draw(t,alpha,t*.28*s.path+p,true,s.light);sGlow.show(alpha);survey.draw(t,alpha,s.light)
 }
 function evolution(ctx,c){
   const {p,sample,o,api,mark,t,settings:s,pick}=ctx;
   const a=ease(15.37,15.82,p)*(1-ease(16.16,16.65,p))*(1-ctx.results);
   dots.start();tape.start();
   if(a>0&&c){
      const trial=c.runs[o.architecture],high=Math.max(...c.runs.flatMap(run=>run.states.map(r=>r.validation.loss)));
       const baseline=-3.143,front=.432;
       tape.arc(v(-3.343,baseline,front),v(3.343,baseline,front),zeros,white,.0046,.48,0);
       tape.arc(v(-3.343,baseline,front),v(-3.343,baseline+1.35,front),zeros,white,.0046,.44,0);
      let prev=null,at=null;
      for(const row of trial.states){
        const u=(row.epoch-1)/(trial.states.length-1),chosen=row.epoch===o.epoch;
        const pt=v((u-.5)*6.65,baseline+1.28*row.validation.loss/high,front);
        const col=chosen?copper:row.epoch===trial.best?white:aqua;
        dots.lens(pt,chosen?.082:row.epoch===trial.best?.062:.022,col,chosen?1:.65,chosen?1:0);
        if(prev)tape.arc(prev,pt,zeros,col,.007,.7,.07);
        if(chosen){
           at=pt;tape.arc(pt,v(pt.x,baseline,pt.z),zeros,copper,.014,.82,0)
         }
         if(row.epoch===trial.best&&a>.67&&Math.abs(o.epoch-trial.best)>16){
           mark(root,pt,'minimum','Best · '+row.epoch,'',{dy:-15,priority:2,small:true})
         }
          if(Math.abs(16-p)<.35)pick(root,pt,.061,'epoch',row.epoch,'Epoch '+row.epoch+' · '+fixed(row.validation.loss,6));
        prev=pt
      }
      if(a>.6&&at)mark(root,at,'epoch', 'Epoch '+o.epoch, fixed(trial.states[o.epoch-1].validation.loss,4)+' loss',{active:true,dy:19});
   }
   tape.draw(t,a,p,false,s.light);dots.draw(t,a,s.light)
 }
 function neurons(ctx){
    const {p,t,o,mark,api,settings:s,pick,edge,compact}=ctx;
    const index=Math.round(p),q=api.active(index);
    epochs(ctx);sleeve.hide();
    // Reveal a fresh record between the test gradient, the training update
    // and the validation replay. Do not morph parameters between models.
    const clear=(a,b)=>1-ease(a-.231,a,p)*(1-ease(b,b+.21,p));
    const levelOfDetail=training(ctx)*(1-ctx.results)*(1-ctx.seam)*(1-.986*ctx.instrumentLight)*clear(14.456,14.554)*clear(15.4,15.627)*(o.index===5064?clear(16.462,16.532):1);
    const alpha=ease(8.08,8.69,p)*(1-ease(o.index===5064?17.06:17.26,o.index===5064?17.314:17.77,p))*levelOfDetail;
    root.visible=alpha>0&&!!q;
    if(!root.visible)return;
    const h=q.hidden,j=Math.min(index===16?o.replayUnit??o.unit:o.unit,h-1),i=o.input,k=o.out,win=argmax(q.probabilities);
    const back=ease(13.35,13.77,p)*(1-ease(14.23,14.87,p));
    const close=ease(9.2,9.95,p)*(1-ease(11.11,11.93,p));
    const forward=ease(11.2,11.94,p)*(1-ease(13.19,13.97,p));
    const whole=o.networkMode==='all';
    const awake=h>0&&q.activations[j]>0;
    const input=Array.from({length:4},(_,a)=>endpoint(a,-1,s.spread));
    const hidden=Array.from({length:h},(_,b)=>hiddenPosition(b,h,s.spread));
    const entering=focusOn(p,12,.631,.661);
    const output=Array.from({length:4},(_,b)=>endpoint(b,1,s.spread).lerp(v(.686,.997*(1.5-b),.40),entering));
    for(let k=0;k<hidden.length;k++)hidden[k].x-=entering*1.43;
    const H=h?hidden[j]:zeros;
    const stage=o.backStep,pass=index===9?o.pass:null;
    const frozen=pass!==null;
    const arrived=frozen?ease(.82,1,pass):1,relayed=frozen?ease(1.82,2,pass):1;
    const scored=frozen?ease(2.92,3.01,pass):1,normalized=frozen?ease(3.93,4,pass):1;
    const stepOne=frozen?Math.min(1,pass):0,stepTwo=frozen?clamp(pass-2):0;
    const phase=t*.24*s.path+p*.6;
    const offset=(p-8.12)*.8;
    const activity=(x)=>Math.min(1,Math.abs(x)*.4);
    const visible=Math.abs(p-index)<.391&&index>=9&&index<18&&index!==11&&index!==13&&levelOfDetail>.55;
    const weightCol=x=>x<0?copper:aqua;
    const hlight=awake?aqua:ink.red;
    const dataScale=1-.19*ease(15.41,15.8,p)*(1-ease(16.18,16.73,p));
    root.scale.setScalar(dataScale);
    root.position.y=(1-dataScale)*1.43;
    const chart=analyze(ctx,q,j,H,output);
    const ghost=(1-.974*chart.a)*(1-.99*chart.c);
    const level=alpha*ghost;
    instruments.start();wires.start();light.start();
    evolution(ctx,api.ready('history'));
    // Each index maps to an actual weight in row-major order. A zero signal
    // leaves its drawn connection intact. No moving pulse is sent along it.
    for(let a=0;a<4;a++){
       const active=i===a;
       const x=input[a],col=active?ink.white:ink.blue;
       instruments.lens(x,(active?.175:.137)*(1-.42*forward),col,activity(q.normalized[a]),active?1:.28,a);
       light.halo(x,active?1.15:.64,col,active?.55:.23);
       if(visible){
         if(index!==10&&index!==12)pick(root,x,.22,'input',a,axes[a]);
         if([9,17].includes(index)||(!compact&&index===16&&active)){
           mark(root,x,'in'+a,axes[a],index===9||index===14||index===16?fixed(q.normalized[a]):fixed(q.raw[a])+' m',
               {kind:'input',value:a,active,align:'start',dx:-12,dy:0,priority:active?4:1})
         }
       }
       for(let b=0;b<h;b++){
         const w=q.W1[a][b],product=w*q.normalized[a];
         const grad=q.dW1?.[a]?.[b]??0;
         const flowing=back>.5?grad:product,selected=b===j,hot=selected&&active;
         const bright=selected?(hot?1:.54):s.links*(whole?.58:.19)*(1-.64*close);
         let amount=bright*(1-.71*forward);
         if(index===14&&stage<2)amount*=.28;
         const tint=weightCol(w);
         const bend=v(.24+.19*Math.sin(a+2.7*b),.2*Math.sin(a*.78+b*2),-.29+.2*Math.sin(b*.94));
         const rel=activity(flowing),id=a*h+b;
          if(hot&&p>=9&&p<10)sleeve.draw(ctx,x,hidden[b],bend,w,product,'input',b,id);
         if(visible&&index===16&&hot){
            const at=x.clone().lerp(hidden[b],.49).addScaledVector(bend,.9996);
            mark(root,at,'selected-weight','W¹',plus(w,4),{dy:20,priority:3})
         }
         if(visible&&index===9){
            edge(root,x,hidden[b],bend,id,parameter(id,q).name+' · '+plus(w,5),hot)
         }
         if(frozen&&selected&&stepOne>0&&stepOne<1){
            const pt=x.clone().lerp(hidden[b],stepOne).addScaledVector(bend,4*stepOne*(1-stepOne));
            light.halo(pt,hot?1:.62,tint,hot?1:.67)
         }
         wires.arc(x,hidden[b],bend,tint,(hot?.024:selected?.014:.006)+Math.min(.016,Math.abs(w)*.0025),
             amount,!frozen&&Math.abs(flowing)>0&&o.signal?(hot||whole?.52+rel:.16+rel*.55):0,offset*.08)
       }
    }
    for(let b=0;b<h;b++){
       const row=q.activations[b],selected=b===j,quiet=row===0;
       const col=selected?hlight:quiet?[.34,.44,.53]:[.52,.78,.98];
       const ratio=selected?1:1-.45*close;
       let radius=(selected?.197:(h>12?.098:.13))*ratio;
       if(selected)radius+=close*.174;
       instruments.lens(hidden[b],radius,col,activity(row)*relayed,selected?1:.09,b*.53);
       light.halo(hidden[b],radius*(selected?9:6.25),col,quiet?.035:selected?.51:.21);
       if(visible){
         if(index!==10&&index!==12)pick(root,hidden[b],radius*1.5,'unit',b,'h'+numId(b)+' · '+fixed(row,4));
         if(index===9||index===14||index===15||index===16||index===17){
           if(selected)mark(root,hidden[b],'unit','h'+numId(b),index===14?'δ '+fixed(q.hidden_gradient[b]):arrived===0?'':relayed===0?'Sum '+fixed(q.hidden_preactivation[b]):fixed(row),{
             kind:'unit',value:b,active:true,dy:-28,priority:6});
           else if(index===9&&(!compact||h<=12))mark(root,hidden[b],'unit'+b,numId(b),'',
             {kind:'unit',value:b,dy:0,dx:b>=h/2?15:-15,small:true,priority:1});
         }
       }
    }
    for(let b=0;b<4;b++){
       const pt=output[b],chosen=b===k,leading=b===win,correct=q.classes[b]===q.actual;
       const col=index===12?classInks[b]:leading&&normalized?copper:correct&&normalized?aqua:[.54,.67,.86];
       const size=mix(.14+.092*clamp(q.probabilities[b])*normalized+.025*Number(chosen)+.114*forward,.129+.043*Number(chosen),entering);
       instruments.lens(pt,size,col,Math.sqrt(q.probabilities[b])*normalized,chosen||leading&&normalized?1:.3,1+b);
       light.halo(pt,1.1+Number(leading)*.84,col,leading&&normalized?.64:.22);
       if(visible){
         if(index!==10)pick(root,pt,size*1.36,'out',b,names[b]+' · '+pct(q.probabilities[b],4));
         if(index===12){
            const values=[fixed(q.logits[b],3),fixed(Math.exp(q.logits[b]-Math.max(...q.logits)),4),pct(q.probabilities[b],3)];
            mark(root,pt,'out'+b,names[b],values[o.score],{kind:'out',value:b,active:chosen,align:'start',dx:-18,dy:0,
                 priority:chosen?7:leading?5:4})
          }else if([9,14,15,16,17].includes(index))mark(root,pt,'out'+b,names[b],index===14?'δ '+fixed(q.output_gradient[b]):scored===0?'':normalized===0?fixed(q.logits[b]):pct(q.probabilities[b],1),
             {kind:'out',value:b,active:chosen||leading&&!!normalized,align:'end',dx:index===12||index===13?24:16,dy:0,
               priority:chosen?7:leading?6:correct?5:3,ink:leading&&normalized?'gold':correct&&normalized?'mint':''})
       }
       const n=h||4;
       for(let a=0;a<n;a++){
         const pt0=h?hidden[a]:input[a],w=q.W2[a][b],product=w*(h?q.activations[a]:q.normalized[a]);
         const traced=a===(h?j:i),hot=chosen&&traced;
         const connection=traced||chosen&&forward>.3;
         const flowing=back>.5?(q.output_gradient?.[b]??0)*w:product;
         let bright=(hot?1:connection?.5:s.links*(whole?.63:.17))*(1-.91*close)*(1-.65*entering);
         if(!h)bright=Math.max(.3,bright);
         const bend=v(-.18,.22*Math.sin(a*1.63+b),.31*Math.cos(.41*b+a));
          const id=topology(q).output(a,b);
          if(hot&&p>=11&&p<12)sleeve.draw(ctx,pt0,pt,bend,w,product,'output',j,id);
          if(p>=13&&p<14&&traced&&correct&&q.output_gradient){
            sleeve.draw(ctx,pt0,pt,bend,w,q.output_gradient[b]*w,'error',j,id)
          }
          if(visible&&index===9)edge(root,pt0,pt,bend,id,parameter(id,q).name+' · '+plus(w,5),hot);
          if(frozen){
             bright*=.13+.87*relayed;
             if(traced&&awake&&stepTwo>0&&stepTwo<1){
               const pt2=pt0.clone().lerp(pt,stepTwo).addScaledVector(bend,4*stepTwo*(1-stepTwo));
               light.halo(pt2,hot?1.2:.74,weightCol(w),hot?1:.67)
             }
          }
          wires.arc(pt0,pt,bend,weightCol(w),
           (hot?.025:connection?.013:.006)+Math.min(.014,Math.abs(w)*.0028),bright,
           !frozen&&Math.abs(flowing)>0&&o.signal?(hot||whole?.54+activity(flowing):.22+.48*activity(flowing)):0,.29)
       }
       const target=correct&&index===13;
       trim[b](pt,size*(1.45+.31*forward),level*(target||chosen?.74:.09),.15,.13,t*.09,col)
    }
    // Air-gap cutaway. Four products approach the SAME hidden unit from
    // different physical positions. The bias has its own fifth, axial route.
    const zoom=ease(9.39,9.91,p)*(1-ease(10.21,10.82,p));
    sections.visible=zoom>0&&h>0;
    if(sections.visible){
       const portion=ease(10.12,10.91,p);
       const settled=visible&&[10,11].includes(index);
       limits.start();
       for(let a=0;a<4;a++){
          const weight=q.W1[a][j],product=weight*q.normalized[a];
          const angle=.785+a*Math.PI/2;
          const pt=H.clone().add(v(Math.cos(angle)*1.42,Math.sin(angle)*1.15,.37*Math.sin(a+.5)));
          const col=weightCol(weight);
          const strength=zoom*(1-portion);
          instruments.lens(pt,.123*strength,col,activity(product),i===a?1:.2,a*.67);
          limits.arc(pt,H,v(.15*Math.cos(angle),.15*Math.sin(angle),.27),col,.012*strength,.8,Number(o.signal&&product!==0));
          if(settled&&index===10){
            mark(root,pt,'product'+a,axes[a],plus(product,3),{kind:'input',value:a,active:i===a,dy:pt.y>H.y?-26:25,priority:4});
            pick(root,pt,.18,'input',a,axes[a])
          }
          hinge[a](H,.55+.142*a+portion*.16,zoom*(.14+.12*Number(i===a)),.35+.36*Math.sin(a*1.7+t*.12)+.36*portion,
                 -.46+.25*Math.cos(a*.25+t*.19),t*(a%2?.26:-.14),hlight)
       }
       const biasArm=H.clone().add(v(.039,.976,.414));
       const biasTint=weightCol(q.b1[j]);
       instruments.lens(biasArm,.091*zoom,biasTint,activity(q.b1[j]),.81);
       limits.arc(biasArm,H,v(.018,.025,.341),biasTint,.009,.91,Number(q.b1[j]!==0));
       if(settled&&index===10)mark(root,biasArm,'bias','Bias',plus(q.b1[j],4),{dy:-28,priority:5,ink:'gold'});
       if(settled&&index===11){
         const a=q.hidden_preactivation[j];
         mark(root,H,'passing',a>0?'Pass':'Zero',fixed(q.activations[j],4),{active:true,dy:56,priority:5});
         mark(root,H,'arrival','Input',fixed(a,4),{dy:-57,priority:4})
       }
       limits.draw(t,zoom,phase,false,s.light)
    }
    if(h){
       gate(H,.341+close*.18,.68*level,.12,.13,t*.15,hlight);
       gate2(H,.422+close*.21,.37*level,-.23,.26,-t*.08,hlight)
    }else{gate(H,0,0);gate2(H,0,0)}
    if(index===14&&visible){
       const a=H.clone().lerp(input[i],.56);
       const b=H.clone().lerp(output[k],.57);
       if(stage>=2)mark(root,a,'dw','∂L / ∂W¹',fixed(q.dW1[i][j],4),{dy:19,active:true,priority:5});
       if(stage>=1)mark(root,b,'grad','∂L / ∂W²',fixed(q.dW2[j][k],4),{dy:-19,priority:4})
    }
    wires.draw(t,level*(1-.67*close),phase,back>.5,s.light);light.show(level);instruments.draw(t,level,s.light)
 }
 return ctx=>{ctx.results=compare(ctx);ctx.instrumentLight=transfer(ctx);distances(ctx);neurons(ctx)}
}
