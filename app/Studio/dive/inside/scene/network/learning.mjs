/* Distinguish three data sources. The derivative view uses a labelled held-out
   row. The update uses a 64-member training batch. The crossing samples frozen
   inference on otherwise identical, deliberately edited distances. */
import {T,v,group,geo,TAU,ease,mix,ink,white,copper,aqua,dial,lenses,halos,fibres,uniforms} from '../optical.mjs';
import {gauge} from './caliper.mjs';
import {focusOn,prism,classInks} from './anatomy.mjs';
import {axes,names,numId,fixed,plus,pct,clamp} from '../../core/route.mjs';
import {parameter,updateValue,argmax} from '../../data/measure.mjs';

const zero=v(),signColour=x=>x>0?aqua:x<0?copper:ink.blue;
export const errorOrigin=v(-.12,.03,.428);
export const batchOrigin=v(.14,.08,.21);
export const thresholdOrigin=v(-.01,.09,.14);

function backwards(root){
 const g=group(root),lines=fibres(g,97,30),beads=lenses(g,58),light=halos(g,56);
 const aperture=dial(g),plate=dial(g),outline=dial(g);
 const tool=group(g);
 // The reverse direction is given a visible arrowhead even with motion off.
 const heads=Array.from({length:12},()=>{
    const cone=geo(tool,new T.ConeGeometry(.068,.2,12),new T.MeshBasicMaterial({
      transparent:true,depthWrite:false,fog:false,toneMapped:false
    }));
    cone.renderOrder=6;return cone
 });
 return (ctx,alpha)=>{
    const {o,p,t,api,mark,pick,settings:s,compact}=ctx;
    const q=api.ready('record'),j=o.unit,k=o.out,a=o.input;
    g.visible=alpha>.0001&&!!q?.hidden_gradient;
    if(!g.visible)return;
    const step=o.backStep,reached=Math.abs(p-14)<.391;
    g.position.copy(errorOrigin);
    g.rotation.set(.27*(1-alpha),-.7*(1-alpha),-.092*(1-alpha));
    lines.start();beads.start();light.start();
    let which=0;
    const draw=(x,y,bend,n,hot)=>{
      const magnitude=clamp(Math.abs(n)/2,0,1),colour=signColour(n);
      // Arcs store source to destination. Moving from y back to x is deliberate.
      lines.arc(x,y,bend,colour,.011+.019*magnitude,hot?1:.54,
        n===0?0:hot?.83:.44,0);
      if(n===0)return;
      const head=heads[which++];head.visible=true;
      const u=.265;
      head.position.copy(x).lerp(y,u).addScaledVector(bend,4*u*(1-u));
      const way=x.clone().sub(y).addScaledVector(bend,8*u-4).normalize();
      head.quaternion.setFromUnitVectors(v(0,1,0),way);
      head.material.color.setRGB(...colour);
      head.material.opacity=alpha*(hot?.95:.62);
      head.scale.setScalar(hot?1.19:.86)
    };
    const pin=(pt,n,hot,r=.118)=>{
       const c=signColour(n);
       beads.lens(pt,r*(hot?1.3:1),c,clamp(Math.abs(n),0,1),hot?1:.34);
       light.halo(pt,hot?1.29:.83,c,hot?.65:.31)
    };
    const middle=v(step===2?1.42:-1.58,.02,.17);
    const mask=q.hidden_preactivation[j]>0?1:0;
    const outgoing=q.hidden_gradient[j];
    const val=step?outgoing:q.output_gradient[k];
    const chosen=step?middle:v(-1.89,(1.5-k)*1.066,.31);
    const gate=step>0;
    const fade=step===0?.28:1;
    aperture(chosen,step===0?.346:.607,alpha*.61,.03,.14,t*.13,signColour(val));
    plate(chosen,step===0?.451:.823,alpha*.42*fade,.41,.17+t*.0,-t*.17,signColour(val));
    outline(chosen,step===0?.537:.958,alpha*.31*fade,-.36,.47,t*.085,signColour(val));
    if(gate){
      pin(middle,outgoing,true,.249);
      if(reached){
         mark(g,middle,'gate-j','h'+numId(j)+' · δ¹',fixed(outgoing,4),{active:true,dy:-2,priority:8});
         mark(g,middle,'mask-j','ReLU derivative',String(mask),{dy:compact?56:74,priority:4})
      }
    }
    for(let n=0;n<4;n++){
       const y=(1.5-n)*1.066;
       const df=q.output_gradient[n],truth=q.classes[n]===q.actual;
       const p2=v(1.91,y,.18*Math.cos(n*1.27)-.11);
       const p1=v(.02,y,.041),selected=n===k;
       const accent=truth?aqua:n===argmax(q.probabilities)?copper:ink.blue;
       if(step===0){
          const delta=v(-1.89,y,.31);
          const target=v(.01,y+.196,-.166);
          const hot=selected;
          beads.lens(p2,hot?.19:.119,accent,q.probabilities[n],hot?1:.25);
          beads.lens(p1,truth?.144:.074,truth?aqua:ink.blue,truth?1:0,truth?1:.23);
          pin(delta,df,hot,.143);
          draw(delta,p1,v(-.14,-.169,.31),df,hot);
          draw(p1,p2,v(.08,.147,-.14),q.probabilities[n],hot);
          if(reached){
             for(const where of [p2,p1,delta])pick(g,where,.22,'out',n,names[n]+' · δ² '+fixed(df,5));
             mark(g,p2,'grad-p'+n,names[n],fixed(q.probabilities[n],4),{kind:'out',value:n,active:selected,align:'end',dx:15,priority:5});
             mark(g,p1,'grad-t'+n,'− '+Number(truth),'',{kind:'out',value:n,active:truth,dy:-17,priority:4});
             mark(g,delta,'grad-d'+n,'δ²',fixed(df,4),{kind:'out',value:n,active:hot,align:'start',dx:-13,priority:6})
          }
       }else if(step===1){
          const term=df*q.W2[j][n];
          pin(p2,df,selected,.15);
          const bend=v(.112,y*.125,.4+.21*Math.cos(n));
          draw(middle,p2,bend,term,selected);
          const product=p2.clone().lerp(middle,.35).addScaledVector(bend,.91);
          pin(product,term,selected,.073);
          if(reached){
            pick(g,p2,.22,'out',n,names[n]+' · δ² '+fixed(df,5));
            mark(g,p2,'grad-p'+n,names[n],fixed(df,4),{kind:'out',value:n,active:selected,align:'end',dx:16,priority:5});
            mark(g,product,'grad-product'+n,'× '+fixed(q.W2[j][n],3),plus(term,4),{kind:'out',value:n,dy:n<2?-19:20,priority:4})
          }
       }else{
          const input=v(-1.923,y,-.29+.32*Math.sin(n*1.242));
          const gradient=q.dW1[n][j],hot=n===a;
          pin(input,gradient,hot,.162);
          const bend=v(.067,y*.17,.42);
          draw(input,middle,bend,gradient,hot);
          if(reached){
             const applied=input.clone().lerp(middle,.365).addScaledVector(bend,.927);
             pick(g,input,.23,'input',n,axes[n]+' · '+fixed(gradient,5));
             mark(g,input,'grad-input'+n,axes[n],plus(gradient,4),{kind:'input',value:n,active:hot,align:'start',dx:-16,priority:6});
             mark(g,applied,'grad-value'+n,'× '+fixed(q.normalized[n],3),'',{kind:'input',value:n,active:hot,dy:n<2?-14:15,priority:4})
          }
       }
    }
    for(let n=which;n<heads.length;n++)heads[n].visible=false;
    lines.draw(t,alpha,t*.34*s.path+p*.15,true,s.light);
    beads.draw(t,alpha,s.light);light.show(alpha)
 }
}

function drum(root){
 const g=group(root),spool=group(g,0,.65,-.296);
 const wires=fibres(spool,360,9),glow=halos(spool,123),marks=lenses(spool,235);
 const tag=fibres(g,15,31),pin=lenses(g,10),spark=halos(g,9);
 const collar=dial(g),cap=dial(g);
 let saved,changes,maximum;
 return (ctx,alpha)=>{
   const {api,o,t,p,settings:s,pick,mark,compact}=ctx;
   const c=api.ready('history');
   g.visible=!!c&&alpha>.0001;
   if(!g.visible)return;
   if(saved!==c){
      saved=c;
      changes=Array.from({length:c.update.weights.length},(_,n)=>updateValue(c,n));
      maximum=Math.max(...changes.map(r=>Math.abs(r.next-r.w)));
   }
   g.position.copy(batchOrigin);
   g.rotation.set(.04+.14*(1-alpha),.86*(1-alpha),-.092*(1-alpha));
   const visible=Math.abs(p-15)<.37,idx=o.weight,active=changes[idx];
   // Signed differences share one scale. Each short bridge represents
   // the real change of a single parameter during the SAME update.
   const count=changes.length;
   wires.start();marks.start();glow.start();
   let last,lastRing,origin,target;
   for(let i=0;i<count;i++){
     const row=changes[i],hot=i===idx;
     const theta=(i-idx)/count*TAU;
     const diff=row.next-row.w,r=diff/maximum;
     const start=v(2.125*Math.sin(theta),-.27*Math.cos(theta),1.24*Math.cos(theta));
     // The whole winding rotates as one piece when a parameter is selected.
     const tip=start.clone().add(v(0,1.066*r,0));
     const tone=signColour(diff);
     const n=Math.abs(r);
     wires.arc(start,tip,zero,tone,hot?.024:.009,hot?1:.77,n>0?.61:0,theta*.018);
     if(last){
       wires.arc(last,start,zero,white,.005,.66,0);
       wires.arc(lastRing,tip,zero,tone,.004,.25,0)
     }
     last=start;lastRing=tip;
     marks.lens(tip,hot?.104:.034+.021*n,tone,.67,hot?1:.2,i*.5);
     marks.lens(start,hot?.062:.017,white,.56,.36);
     glow.halo(tip,hot?.71:.21,tone,hot?.55:.32);
     if(hot){origin=start.clone();target=tip.clone()}
     if(visible)pick(spool,tip,hot?.14:.049,'weight',i,row.name+' · '+plus(diff,7))
   }
   // Picked strand is at the front. Separate routes enter the velocity sum.
   const c0=signColour(active.next-active.w);
   const current=(o.after?target:origin).clone().add(spool.position);
   const prior=v(-1.88,-1.315,.59),gradient=v(1.88,-1.315,.59),velocity=v(0,-1.04,.94);
   tag.start();pin.start();spark.start();
   const inputs=[[prior,c.momentum*active.v,'Carry · 0.9v'],[gradient,active.g,'Gradient']];
   for(const [pt,value,label] of inputs){
      const tone=signColour(value);
      pin.lens(pt,.132,tone,.82,.77);
      spark.halo(pt,.96,tone,.66);
      tag.arc(pt,velocity,v(.13,-.26,.126),tone,.016,.93,Math.abs(value)>0?.84:0);
      if(visible)mark(g,pt,'moment'+label,label,plus(value,5),{dy:28,priority:4})
   }
   const c1=signColour(active.v2);
   tag.arc(velocity,current,v(-.164,.027,.32),c0,.0211,.91,active.v2!==0?.91:0,.43);
   pin.lens(velocity,.195,c1,.9,1);spark.halo(velocity,1.48,c1,.61);
   collar(current,.244,alpha*.9,.11,-.05,t*.18,c0);
   cap(velocity,.333,alpha*.7,-.17,-.08,-t*.108,c1);
   if(visible){
      mark(g,velocity,'velocity','Velocity',plus(active.v2,6),{priority:6,dy:compact?36:43,active:true});
      mark(g,current,'new-parameter',o.after?'After':'Before',fixed(o.after?active.next:active.w,7),{priority:8,dy:-33,active:true});
      mark(g,current,'step-change','Change',plus(active.next-active.w,7),{align:'end',dx:compact?24:41,priority:4})
   }
   wires.draw(t,alpha,t*.239*s.path,false,s.light);marks.draw(t,alpha,s.light);glow.show(alpha);
   tag.draw(t,alpha,t*.344*s.path+p*.2,false,s.light);pin.draw(t,alpha,s.light);spark.show(alpha)
 }
}

function crossing(root){
 const g=group(root),tape=fibres(g,456,4),beads=lenses(g,19),light=halos(g,19);
 const bars=fibres(g,110,3),ticks=dial(g);
 const sheets=[prism(g,101),prism(g,101)];
 const zero=v(),left=-2.781,right=2.781,base=-1.501,scale=3.92;
 const scaleTool=gauge(g,left,right,base);
 const point=(j,prob,z=0)=>v(mix(left,right,j/100),base+prob*scale,z);
 return (ctx,alpha)=>{
   const {o,api,p,mark,pick,t,settings:s,compact}=ctx,grid=api.ready('crossing'),q=api.active(17)??api.plotSample();
   g.visible=!!q&&!!grid&&alpha>.001&&o.index===5064;
   if(!g.visible)return;
   g.position.copy(thresholdOrigin);
   g.rotation.set(.033+(1-alpha)*.85,.13-(1-alpha)*.36,.067*(1-alpha));
   const rows=grid.probabilities;
   const z=clamp(Math.round(q.raw[0]*10000)-8900,0,100);
   const canPick=Math.abs(p-17)<.38;
   scaleTool(ctx,alpha,z,q,canPick);
   const win=argmax(q.probabilities);
   tape.start();bars.start();beads.start();light.start();
   for(let n=0;n<4;n++){
      const colour=classInks[n],top=n===0||n===2;
      const at=(i)=>point(i,rows[i][n],top?0:(n===1?-.16:.19));
      if(top){
        const surface=sheets[n===2?1:0];
        surface(0,t,.77*alpha,.5,8,(u,k)=>at(Math.round(u*100)).add(v(0,0,k?-1.09:0)),()=>colour)
      }
      for(let i=0;i<101;i++){
        const pt=at(i);
        if(i>0)tape.arc(at(i-1),pt,zero,colour,top?.019:.006,top?.97:.45,0);
        if(top&&canPick)pick(g,pt,.075,'sweep',8900+i,(89+i/100).toFixed(2)+' cm · '+names[n]+' '+pct(rows[i][n],3));
        if(!n){
          const foot=point(i,0);
          // The physical track carries the same 101 marks.
          if(canPick)pick(g,foot,.075,'sweep',8900+i,(89+i/100).toFixed(2)+' cm')
        }
      }
      if(top){
         const here=at(z),sel=n===win;
         beads.lens(here,sel?.133:.091,colour,.85,.95);
         light.halo(here,sel?1.41:.88,colour,.63);
         if(canPick){
            const tall=rows[z][n]>=rows[z][n===2?0:2];
            mark(g,here,'curve'+n,names[n],pct(q.probabilities[n],3),{priority:sel?8:7,active:sel,dy:tall?-31:29,
              align:z>45?'start':'end',dx:z>45?-10:10,ink:n===2?'mint':'gold'})
         }
      }
   }
   const foot=point(z,0);
   const best=point(z,rows[z][win]);
   bars.arc(foot,best,zero,white,.011,.84,0);
   ticks(foot,.154,alpha*.74,.18,0,t*.18);
   beads.lens(foot,.061,white,1,.37);
   const tieIndex=(grid.crossing_cm-89)*100;
   const tie=point(tieIndex,grid.tied_scores[0]);
   bars.arc(tie,point(tieIndex,0),zero,white,.008,.47,0);
   beads.lens(tie,.083,white,.92,.78);
   light.halo(tie,.75,white,.58);
   if(canPick){
      mark(g,foot,'measured-distance',(89+z/100).toFixed(2)+' cm','',{priority:8,active:true,dy:31});
      if(z>33)mark(g,tie,'leading-tie','Equal scores',fixed(grid.crossing_cm,3)+' cm',{priority:5,dy:-32});
      for(let i of [0,100])if(Math.abs(i-z)>18)mark(g,point(i,0),'distance'+i,(89+i/100)+' cm','',{priority:2,dy:31})
   }
   tape.draw(t,alpha,0,false,s.light);bars.draw(t,alpha,0,false,s.light);
   light.show(alpha);beads.draw(t,alpha,s.light)
 }
}

export function learning(root){
 // World-space studies share the network origin without inheriting the
 // reduced layer scale used while the validation chart is visible.
 const gradients=backwards(root),update=drum(root),respond=crossing(root);
 return ctx=>{
    const {p,o}=ctx;
    const a=focusOn(p,14,.66,.489),b=focusOn(p,15,.758,.476);
    const c=o.index===5064?(1-.964*ctx.instrumentLight)*(1-ctx.seam)*ease(16.284,16.758,p)*(1-ease(17.15,17.59,p)):0;
    gradients(ctx,a);update(ctx,b);respond(ctx,c);
    return (1-a)*(1-b)*(1-c)
 }
}
