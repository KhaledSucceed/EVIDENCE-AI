// A request travels through the same optical path in both presentations.
// The stage has two reusable optical benches. A transition draws only its two
// neighbours. Training coordinates always address stored epochs, never blends.
import {T,group,geo,v,TAU,ease,mix,ink,copper,aqua,white,dial,lenses,fibres,halos} from '../optical.mjs';
import {documents,pageOf,examplesOf,reasonWord} from '../../data/folio.mjs';
import {press} from './letterpress.mjs';
import {archiveGlass} from '../glass.mjs';
import {refraction} from './refraction.mjs';
import {typePool,typeCache} from '../casting.mjs';
import {bezels} from '../bezel.mjs';
import {pct,plus,fixed as f,clamp} from '../../core/route.mjs';
import {snapshot,title,short,labels,models,methods,splits,taggers,posSample,reviewState} from '../../data/request.mjs';
const brass=[.88,.64,.38],steel=[.47,.68,.83],fog=[.49,.56,.68],rose=ink.red,blue=ink.blue,iris=ink.violet;
const tone=[aqua,copper,blue,iris,rose],Z=[-60.2,-62,-70,-80,-88,-97,-106,-115,-124,-132,-140,-148,-156,-164,-172];
const polar=(r,a,z=0)=>v(r*Math.cos(a),r*Math.sin(a),z),pi=Math.PI,zero=v();
const abbr=(t,n=16)=>t.length>n?t.slice(0,n-1)+'…':t;
const range=(total,at,max=7)=>{
 const count=Math.min(total,max),start=clamp(at-Math.floor(count/2),0,total-count);
 return Array.from({length:count},(_,k)=>k+start)
};
const degree=n=>n*TAU;
const stroke=(x=0,y=0,z=0)=>v(x,y,z);
function bench(scene,cache,odd=false){
 const g=group(scene),rim=bezels(g,182,30),arc=bezels(g,48,108);
 const nodes=lenses(g,52),mist=halos(g,54),wire=fibres(g,128,26),curves=fibres(g,370,2);
 const glass=archiveGlass(g),type=typePool(g,cache),scale=dial(g,brass,150),inner=dial(g,steel,80);
 const band=rim.band,ring=arc.band;
 const printer=odd?press(g):null;
 const beam=(a,b,bow,col,w=.016,power=1,lit=.7,phase=0)=>wire.arc(a,b,bow,col,w,power,lit,phase);
 function lens(pt,r,col,hot=.5,focus=false){
    nodes.lens(pt,r,col,hot,focus?1:0,pt.x+pt.z);
    if(hot>0)mist.halo(pt,4.5*r,col,(focus?.54:.27)*hot)
 }
 // The perimeter is an instrument housing. Only the illuminated, labelled
 // portions are measurements. Labels and mesh picking share one point.
 // Only the physical drawing of the iris moves between positions. The
 // review label and the controls change as soon as the real decision does.
 let blade=null;
 function valveOpening(ctx,label,target){
   const still=!ctx.motion||Math.abs(ctx.p-32)>.06;
   if(!blade||still){
     blade={label,from:target,open:target,target,phase:1}
   }else{
     if(blade.label!==label){
       blade={label,from:blade.open,open:blade.open,target,phase:0}
     }
     blade.phase=Math.min(1,blade.phase+Math.max(0,ctx.dt||0)/.46);
     blade.open=mix(blade.from,target,ease(0,1,blade.phase))
   }
   ctx.reviewGate={label,aperture:blade.open,target,settled:blade.phase>=1,motor_output:false};
   return blade.open
 }
 function frame(ctx,i,alpha){
   g.visible=alpha>.002;
   if(i!==32||!g.visible)blade=null;
   printer?.hide();
   if(!g.visible)return;
   const {o,api,t,compact,p,settings:s,mark,pick}=ctx,d=api.ready('mission'),face=api.ready('lettering');
   if(!d){g.visible=false;return}
   const {q,v:vector,parts,column:c,k}=snapshot(o,d,i),delta=p-i;
   const interactive=Math.abs(delta)<.29;
   // A fading housing must not write an invisible silhouette across the
   // next measurement. Keep self-occlusion for the instrument at rest.
   for(const unit of [rim,arc,nodes])unit.material.depthWrite=Math.abs(delta)<.23;
   const tilt=delta*(i%2===0?1:-1),key=s.light;
   g.position.set(0,0,Z[i-18]);
   g.rotation.set(-.052*delta,tilt*.37,-.035*delta);
   g.scale.setScalar((i===18?.646:i===21?.94:i===32?.94:1)*mix(.8,1,alpha));
   for(const b of [nodes,wire,curves,mist,rim,arc,glass])b.start();
   scale(zero,0,0);inner(zero,0,0);type.begin();
   function glyph(word,at,w,h,col=white,yaw=0,pitch=0,turn=0){
      const leave=i===18&&delta<0?0:ease(.155,.256,Math.abs(delta));
       type.write(face,word,at,w,h,col,alpha*(1-leave),yaw,pitch,turn)
   }
   function tag(id,point,label,value='',options={}){
     if(interactive)mark(g,point,'mi-'+i+'-'+id,label,String(value),options)
   }
   function hit(point,r,kind,val,caption,face){
     if(interactive)pick(g,point,r,kind,val,caption,face)
   }
   function lab(id,point,cap,val,kind,idx,selected,opts={}){
     tag(id,point,cap,val,{kind,value:idx,active:selected,small:!selected,ink:selected?'gold':'mint',priority:selected?6:2,...opts})
   }
   const fade=alpha*key;
   const etch=(r,z,angle,tint=brass,power=.46)=>scale(v(0,0,z),r,fade*power,0,0,angle,tint);
   const watch=(at,r,tint=brass)=>inner(at,r,fade*.62,0,0,-.22*t,tint);
   const phase=t*.14*s.path;
   function valve(radius,open,color,spin=0){
      etch(radius*1.095,-.35,spin*.43,color,.59);
      ring(radius,.12,-.438,0,TAU,steel,.055,.105);
      ring(radius*.92,.028,-.297,0,TAU,color,.58,.032);
      ring(radius*.84,.076,-.338,0,TAU,brass,.1,.063);
      const aperture=radius*(.184+.555*open);
      for(let i=0;i<18;i++){
        const a=spin+TAU*i/18;
        band(radius*1.005,.041,-.222,a,.269,i%3?steel:brass,i%3?.062:.44,.066);
        band(radius*.822,.108,-.265,a,.754-.206*open,steel,.036,.041,.178,aperture-radius*.822,.42);
        band(radius*.835,.009,-.217,a,.761-.206*open,color,.625,.008,.178,aperture-radius*.827,.6);
        band(radius*1.07,i%3?.026:.058,-.28,a,.027,color,i%3?.28:.87,.044);
      }
      ring(aperture,.012,-.062,0,TAU,color,.52,.023);
      mist.halo(v(0,0,-.13),radius*2.1,color,.17)
   }

   switch(i){
   case 18:{
     const denied=q.decision.rule_label==='reject',word=denied?(q.decision.blocking_words[0]||'Refuse'):q.tokens[0];
     valve(2.08,denied?.34:.958,denied?rose:aqua,.042*t+delta*1.69);
     const color=denied?copper:white;
     glyph(abbr(word,12),v(0,.022,.309),2.64,1.06,color,-.074,.03);
     ring(2.455,.014,-.421,.19,TAU-.61,brass,.43,.018);
     for(let j=0;j<2;j++){
       const neg=!!j,angle=1.37+pi*j,pt=polar(2.435,angle,.13);
       lens(pt,.104,j?rose:aqua,j===Number(denied)?1:.12,true);
       hit(pt,.25,'mKey',neg?'negated':'0',neg?'Do not follow the wall':'Follow the wall');
       lab('toggle'+j,pt,neg?'Do not follow':'Follow',neg?'Refused':'Review','mKey',neg?'negated':'0',o.mKey===(neg?'negated':'0'),{dx:neg?-34:38,dy:neg?20:-14,small:false})
     }
     break
   }
   case 19:{
     const index=Math.min(o.mToken,q.tokens.length-1);
     printer.draw(ctx,q,index,alpha,glyph,hit);
     const word=q.tokens[index],blocked=q.decision.blocking_words.includes(word);
     lab('token',v(0,-2.082,.093),blocked?'Blocking word':'Token '+(index+1)+' / '+q.tokens.length,
          abbr(word),'mToken',index,true);
     break
   }
   case 20:{
     const chosen=pageOf(d,splits[o.mPart],o.mEntry).current;
     // The three arcs follow the row order in commands.csv, including the reject rows.
     for(let a=0;a<3;a++){
       const list=documents(d).splits[splits[a]],n=list.length,hot=o.mPart===a;
       const tint=[aqua,iris,copper][a],y=1.43*(1-a);
       const origin=v(-2.168,y+.077,.458),label=String(n);
       glyph(label,origin,.922,.629,hot?white:tint,-.07);
       lab('split'+a,v(-2.228,y-.404,.344),['Training','Validation','Test'][a],'','mPart',a,hot,{small:false});
       hit(origin,.456,'mPart',a,splits[a]+' · '+n);
       let prev;
       for(let j=0;j<n;j++){
         const item=list[j],u=j/(n-1),on=item===chosen;
         const theta=1.92*(u-.5),rhythm=.092*Math.sin(8*u+a);
         const tilt=theta*.27+.13*delta;
         const center=v(-1.36+4.13*u,y+.216*Math.sin(5*u+a*.7)+rhythm,-.842+1.3*theta*theta);
         center.y+=on?.125:0;center.z+=on?.502:hot?.056:0;
         const h=.35+.078*item.tokens;
         const point=v(center.x-h*.5*Math.sin(tilt),center.y+h*.5*Math.cos(tilt),center.z+.274);
         glass.add(center,on?white:tint,[3.69/n,h,tilt,.291],[u,item.tokens,on?1.3:hot?.496:.086]);
         if(prev)curves.arc(prev,center,zero,tint,hot?.012:.008,hot?.78:.36,.018);
         prev=center;
         if(hot||on)hit(center,.09,'mEntry',item.id,'Row '+item.id+' · '+item.text);
         else hit(center,.117,'mPart',a,splits[a]+' · '+n);
         if(on){
           lens(point,.088,tint,1,true);
           tag('row',point,'Row '+item.id,'',{active:true,dy:-19,ink:'mint',priority:7});
         }
       }
     }
     break
    }
   case 21:{
     const r=2.116,total=vector.width;
     const at=c?.index||0;
     etch(2.693,-.62,-.025*t,steel,.54);
     const angle=j=>pi*.5-TAU*(j-at)/total;
     const pace=TAU/total;
     const occupied=new Map(parts.map((x,j)=>[x.index,j]));
     for(let j=0;j<total;j++){
       const filled=occupied.has(j),selected=c?.index===j;
       const color=filled?(selected?copper:aqua):steel,amount=vector.vector[j];
       const size=filled?.15+.197*Math.min(amount,3):.061;
       const angleJ=angle(j);
       band(r-size*.55,size,-.47+(filled?.26:0),angleJ-.345*pace,pace*.712,color,filled?.91:.1,filled?.128:.038,0,0,.919);
       if(filled){
         const center=polar(r-.195,angleJ,.054);
         lens(center,.107,color,1,selected);hit(center,.219,'mWord',occupied.get(j),d.vocab[j]+' · '+amount);
         beam(center,polar(.866,angleJ+.17,.033),v(.172,0,.26),color,.012,1,.72);
         if(selected||parts.length<5)lab('word'+j,polar(2.481,angleJ,.22),abbr(d.vocab[j],12),'#'+j,'mWord',occupied.get(j),selected)
       }
     }
     const size=1.31;
     ring(size,.044,-.57,0,TAU,brass,.21,.037);
     ring(size+.12,.013,-.43,0,TAU,aqua,.36,.02);
     glyph(c?c.term:'0',v(0,.115,.244),2.355,.79,c?white:copper);
     tag('value',v(0,-.62,.23),'Count',c?c.count:'No match',{active:true});
     break
   }
    case 22:{
     const {train,list,current}=examplesOf(d,vector.model,c,o.mHit);
     const focus=v(-.184,1.065,.371),source=v(-.12,.586,.05);
     const incoming=c?c.term:'Unknown';
     glyph(abbr(incoming,16),focus,3.77,.794,white,.02);
     tag('value',v(-.095,1.89,.347),'Training requests',list.length+' / '+train.length,{active:true,ink:'mint'});
     let prev=null;
     for(let j=0;j<train.length;j++){
       const u=j/(train.length-1),theta=(u-.5)*2.27;
       const item=train[j],matched=list.includes(item),hot=item===current;
       const tint=hot?copper:matched?aqua:steel;
       const z=-1.62+1.7*theta*theta+.276*Math.sin(theta*3.17)+.14*(matched?1:0);
       const center=v(3.137*Math.sin(theta),-1.826+1.484*(1-Math.cos(theta)),z);
       const l=hot?1.52:matched?1.27:.978;
       const wt=theta*.915;
       const top=v(center.x-.5*l*Math.sin(wt),center.y+.5*l*Math.cos(wt),center.z+.243);
       glass.add(center,tint,[.089,l,wt,.245],[u,item.tokens,hot?1.9:matched?1:.21]);
       if(prev)curves.arc(prev,center,zero,matched?aqua:steel,.009,.33,0);
       prev=center;
       if(matched){
          const bow=v(.124*Math.cos(theta),.12,-.193+u*.17);
          beam(top,source,bow,tint,hot?.022:.012,hot?.982:.754,hot?1:.74,u*.29);
          lens(top,hot?.092:.047,tint,hot?1:.65,hot);
          hit(center,.122,'mHit',item.id,'Training row '+item.id+' · '+item.text);
          hit(top,.107,'mHit',item.id,'Training row '+item.id+' · '+item.text);
          if(hot)tag('doc',center,'Row '+item.id,item.tokens+' tokens',{active:true,dy:31,ink:'gold',priority:7})
       }
     }
     if(c)lens(source,.081,aqua,.851);
     break
    }
   case 23:{
     const n=o.mSum<0?parts.length:Math.min(o.mSum,parts.length);
     const view=range(parts.length,Math.min(parts.length-1,o.mWord),9),left=[],right=[];
     const sp=(j,l,h)=>l===1?0:h*(.5-j/(l-1));
     for(let j=0;j<5;j++){
        const a=v(2.056,sp(j,5,3.815),.36*Math.cos(j*1.51));
        right.push(a);
        const val=parts.slice(0,n).reduce((b,t)=>b+t.contribution[j],vector.intercept[j]);
        lens(a,j===k?.222:.133,tone[j],j===k?1:.32,j===k);
        if(j===k)watch(a,.317,tone[j]);
        hit(a,.299,'mClass',j,short[j]+' · '+f(val,6));
        lab('class'+j,a,short[j],f(val,3),'mClass',j,j===k,{dx:compact?38:51});
     }
     for(let z=-1;z<view.length;z++){
        const bias=z===-1,feature=parts[view[z]],selected=feature===c,lit=bias||view[z]<n;
        const a=v(-2.111,sp(z+1,1+view.length,3.461),-.19+.37*Math.cos(z));
        if(!bias)left.push(a);
        lens(a,selected?.202:.128,bias?iris:lit?aqua:steel,lit?.8:.12,selected);
        if(!bias)hit(a,.27,'mWord',view[z],feature.term+' · '+f(feature.value,5));
        if(selected||view.length<5||bias){
           if(bias)tag('bias',a,'Bias',f(vector.intercept[k]),{small:true,dy:-25});
           else lab('word'+z,a,abbr(feature.term,12),f(feature.value),'mWord',view[z],selected,{dx:-34,dy:12})
        }
        for(let j=0;j<5;j++){
          const w=bias?vector.intercept[j]:feature.contribution[j],color=bias?iris:w<0?copper:aqua;
          const hero=j===k&&(selected||bias);
          const bend=v(.042*(j-2),.106*(z-1),(.63*Math.sin(z+1.79*j)-.451)*s.filament);
          const power=(hero?1.05:j===k?.72:.309*s.links)*(lit?1:.34);
          beam(a,right[j],bend,color,(hero?.023:.008)+.011*Math.min(2,Math.abs(w)),power,lit&&j===k?.854:0,j*.14);
          if(hero&&!bias){
             const mid=a.clone().lerp(right[j],.5).add(bend);
             lens(mid,.085,color,1,true);
             tag('product',mid,lit?'Product':'Waiting',plus(w,4),{dy:-25,active:true});
          }
        }
     }
     break
   }
   case 24:{
     let head=pi*.54;
     const winner=labels.indexOf(vector.label);
     etch(2.495,-.46,.021*t,steel,.38);
     for(let j=0;j<5;j++){
        const value=vector.scores[labels[j]],length=TAU*value,hot=j===k;
        const start=head-length,center=start+length*.5,edge=polar(2.157,center,.314),col=tone[j];
        const z=hot?.129:-.27;
        // Adjacent arcs touch at exactly their cumulative probability.
        ring(1.784,hot?.272:.196,z,start,length,col,hot?.8:.34,.115);
        ring(2.106,.016,z+.086,start,length,col,.79,.026);
        const mt=polar(1.774,center,z+.23);
        lens(mt,hot?.129:.076,col,.9,hot);
        hit(mt,.327,'mClass',j,short[j]+' · '+pct(value,3));
        if(hot||j===winner||!compact)lab('score'+j,polar(2.379,center,.4),short[j],pct(value,1),'mClass',j,hot);
        const beamStart=polar(.835,center-.929,-.557);
        for(let w=-2;w<=2;w++){
           beam(beamStart,mt,polar(.297+w*.088,center-.159,.33+w*.09),col,.01,.54,j===winner?.681:.27,w*.045)
        }
        head=start
     }
     glyph(pct(vector.scores[labels[k]],1),v(0,.043,.404),2.36,.739,white);
     tag('chosen',v(0,-.651,.178),short[k],k===winner?'Highest score':'Selected class',{small:true,active:true});
     break
   }
   case 25:{
     const name=models[o.mModel],r=d.training[name],h=r.history;
     const active=o.mEpoch-1,step=h[active],z=s.trialDepth;
     const ceiling=Math.max(...models.map(x=>Math.max(...d.training[x].history.flatMap(h=>[h.train,h.validation]))));
     const coordinate=(j,k)=>v(-2.536+5.072*j/(h.length-1),-1.478+3.44*h[j][k]/ceiling,(k==='train'?-.611:.617)*z+.166*Math.cos(j/33));
     for(let lane of ['train','validation']){
       const color=lane==='train'?aqua:copper;
       let prev=coordinate(0,lane);
       for(let j=1;j<h.length;j++){
          const next=coordinate(j,lane);
          curves.arc(prev,next,zero,color,j<=active?.026:.014,j<=active?1.34:.45,0);
          if(j%20===0)beam(v(next.x,-1.51,next.z),next,zero,color,.004,.25,0);
          if(j%8===0||j===active)hit(next,.097,'mEpoch',j+1,lane+' · '+(j+1)+' · '+f(h[j][lane],5));
          prev=next
       }
       const a=coordinate(active,lane);
       lens(a,.134,color,.92,true);
       lab(lane,a,lane==='train'?'Train':'Validation',f(step[lane],5),'mEpoch',active+1,true,{dy:lane==='train'?32:-35,ink:lane==='train'?'mint':'gold'});
       beam(v(-2.667,-1.52,a.z),v(2.66,-1.52,a.z),zero,color,.013,.669,0);
     }
     const test=coordinate(active,'validation'),train=coordinate(active,'train');
     beam(train,test,v(.011,0,.08),steel,.014,.69,0);
     for(let j=0;j<h.length;j+=3){
       const x=-2.536+5.072*j/(h.length-1);
       beam(v(x,-1.611,.748),v(x,-1.611,j%15===0?.474:.64),zero,j%15===0?white:steel,.007,.82,0)
     }
     for(let j=0;j<3;j++){
       const item=polar(1,0);item.set(-1.716+j*1.817,1.829,-.26);
       lens(item,.081,j===o.mModel?copper:steel,j===o.mModel?.81:.36);hit(item,.232,'mModel',j,models[j]);
       lab('model'+j,item,models[j],f(d.training[models[j]].loss,3),'mModel',j,j===o.mModel,{dy:-24});
     }
     tag('steps',v(0,-2.048,.15),'Epoch',(active+1)+' / '+h.length,{active:true});
     break
   }
   case 26:{
     const score=d.test.scores[methods[o.mTest]],a=o.mTrue,b=o.mGuess;
     const left=[],right=[];
     for(let j=0;j<5;j++){
       for(let side=0;side<2;side++){
          const g=side?1:-1,point=v(g*(1.89+.26*Math.cos((j-2)*.791)),1.91-j*.966,.32*Math.cos(1.13*j+side));
          const hot=side?j===b:j===a,kind=side?'mGuess':'mTrue';
          (side?right:left).push(point);
          const n=side?score.per_class[j].predicted:score.per_class[j].support;
          lens(point,n?.158:.084,tone[j],hot?.942:.21,hot);
          hit(point,.286,kind,j,short[j]+' · '+n);
          if(hot||!compact)lab('class'+side+'-'+j,point,short[j],n,kind,j,hot,{dx:g*(compact?32:45),dy:hot?-17:0})
       }
     }
     for(let j=0;j<5;j++)for(let l=0;l<5;l++){
        const n=score.confusion[j][l];if(!n)continue;
        const hot=j===a&&l===b;
        for(let y=0;y<n;y++)beam(left[j],right[l],v(.16*(j-l),(y-(n-1)/2)*.107,(j===l?-.48:.54)+y*.049),j===l?aqua:rose,hot?.022:.013,hot?1.26:j===a?.97:.47,hot?1:.19,y*.073)
     }
     tag('from',v(-1.998,2.537,.03),'True','',{ink:'mint',priority:4});
     tag('to',v(1.995,2.537,.03),'Predicted','',{ink:'mint',priority:4});
     tag('observed',v(0,-2.271,.154),methods[o.mTest],score.confusion[a][b]+' of '+score.per_class[a].support+' on this path',{active:true});
     break
   }
    case 27:{
     const {n}=reasonWord(q,o.mWitness),w=q.tokens.length;
     const scheme=v(0,-1.433,.03);
     const index=labels.indexOf(q.predicted);
     // Each test error is a real selectable record. The light below a word is
     // its signed BoW contribution to the suggested class, never a rule weight.
     for(let j=0;j<6;j++){
       const x=(j-2.5)*.828,hot=j===o.mError,pt=v(x,1.789-.067*x*x,-.172*x*x);
       const item=d.traces[d.missed[j]];
       lens(pt,hot?.151:.081,hot?copper:steel,hot?1:.68,hot);
       hit(pt,.27,'mError',j,'Test '+item.row+' · '+item.input);
       lab('err'+j,pt,'#'+item.row,'','mError',j,hot,{dy:compact&&j%2===1?-41:-21});
       if(j)beam(v(x-.828,1.789-.067*(x-.828)**2,-.172*(x-.828)**2),pt,v(0,.034,0),steel,.006,.57,0)
     }
     for(let j=0;j<w;j++){
       const token=q.tokens[j],a=q.models.BoW.features.find(t=>t.term===token);
       const val=a?.contribution[index],selected=j===n;
       const x=(j-(w-1)*.5)*Math.min(1.31,4.91/(w-1)),pt=v(x,.471-.072*x*x,selected?.464:-.119*x*x);
       const tip=v(x,pt.y-.35,pt.z-.051);
       const tint=!a?fog:val>=0?aqua:rose;
       glyph(token,pt,Math.min(1.19,4.965/w),selected?.52:.369,selected?copper:white,-x*.067);
       const status=!a?'Unknown':plus(val,4);
       hit(pt,.479,'mWitness',j,token+' · '+status);
       lens(tip,selected?.094:.064,tint,selected?.98:.49,selected);
       const end=v(x*.71,-1.233,pt.z*.15);
       if(a){
         beam(tip,end,v(x*.171,.04,.18),tint,.008+.036*Math.min(1.2,Math.abs(val)),selected?1:.69,selected?1:.28,j*.08);
         beam(end,scheme,v(0,-.098,.12),tint,.009,selected?.74:.31,.14)
       }
       if(selected)lab('effect',tip,'',status,'mWitness',j,true,{dy:23,ink:'gold',priority:9})
     }
     lens(v(0,-1.433,.03),.157,iris,.94,true);
     tag('suggestion',v(0,-1.929,.02),'BoW · '+title(q.predicted),pct(q.models.BoW.scores[q.predicted]),{active:true,ink:'mint'});
     break
    }
   case 28:{
     const a=posSample(o,d),name=taggers[o.mTagger],pos=Math.min(o.mPOS,a.tokens.length-1);
     const subset=range(a.tokens.length,pos,5);
     for(let j=0;j<subset.length;j++){
        const index=subset[j],word=a.tokens[index],hot=index===pos;
        const x=(j-(subset.length-1)*.5)*1.116,z=.34*Math.cos(x)+.28*(hot?1:0);
        const match=a.gold[index]===a.predicted[name][index],col=match?aqua:rose;
        const w=v(x,.012,z),gold=v(x,1.409,z-.265),pred=v(x,-1.472,z+.078);
        lens(gold,.091,white,.686);lens(pred,.114,col,hot?1:.54,hot);
        beam(gold,pred,v(.069*Math.cos(j),0,-.52),col,hot?.021:.01,hot?.94:.42,.32);
        glyph(word,w,.975,hot?.515:.341,hot?copper:white);
        hit(w,.53,'mPOS',index,word+' · '+a.gold[index]+' → '+a.predicted[name][index]);
        if(hot||!compact){
          lab('g'+index,gold,'Gold',a.gold[index],'mPOS',index,hot,{dy:-25});
          lab('p'+index,pred,match?'Match':'Miss',a.predicted[name][index],'mPOS',index,hot,{dy:25})
        }
        if(hot)watch(w,.628,col)
     }
     break
   }
   case 29:{
     const center=v(0,0,.148),which=q.rule.target;
     glyph(which==='navigation'?'NN':'DIP',center,1.56,.845,white);
     watch(v(0,0,.092),.874);
     for(let j=0;j<d.passages.length;j++){
        const a=pi/6-TAU*j/6,book=d.passages[j],matched=q.passages.some(t=>t.id===book.id);
        const color=book.target==='navigation'?copper:aqua;
        const pt=polar(1.697,a,matched?.53:-.127);
        for(let l=0;l<5;l++)band(1.689,.427,pt.z-.54+l*.091,a-.362,.727,matched?color:steel,matched?.4:.074,.022,.106,.108);
        
        const selector=book.target==='navigation'?(book.id==='nav_accuracy'?0:2):(book.id==='vision_quality'?1:3);
        hit(pt,.541,'mLookup',selector,book.title);
        lens(pt,.097,color,matched?.94:.35,matched);
        if(matched)for(let h=-3;h<=3;h++)beam(polar(.855,a-.115,.127),pt,polar(.08+h*.06,a+.63,.12+h*.04),color,.008,.83,.761,h*.09);
        lab('passage'+j,polar(2.532,a,pt.z),book.focus,matched?'Match':book.target==='navigation'?'NN':'DIP','mLookup',selector,matched)
     }
     break
   }
    case 30:{
     const challenge=d.challenge.cases[o.mChallenge],probe=!o.mBoundary;
     const name=probe?q.predicted:challenge.suggestion;
     const good=probe?!!q.proposal:!challenge.refused;
     const tint=good?aqua:rose,source=v(0,1.369,.161);
     const left=v(-1.436,-.871,.272),right=v(1.436,-.871,.272);
     // Both branches see the same request. The suggestion never enters
     // the rule branch. Only the rule result may expose a proposal.
     lens(source,.163,white,1,true);
     tag('source',source,probe?'Authored probe':'HuRIC',probe?'Unscored':challenge.original_frame,{dy:-27,ink:'mint',priority:5});
     for(let j=-8;j<=8;j++){
       const r=j/8;
       beam(source,v(left.x,left.y+.81,-.185),v(-.38+.28*r,.206+.125*r,.37*Math.sin(3*r+t*.13)),iris,.008,.76,.626,r*.096);
       beam(source,v(right.x,right.y+.81,-.185),v(.38+.28*r,.206-.124*r,.37*Math.sin(3*r+t*.13)),tint,.008,.742,.55,r*.096)
     }
     for(const sign of [-1,1]){
       const a=sign<0?left:right,color=sign<0?iris:tint;
       const z=-.324,open=sign<0||good;
       lens(v(a.x,a.y+.81,-.185),.076,color,.84);
       ring(.883,.034,z,0,TAU,color,.62,.013,.012,0,1,a.x,a.y);
       ring(.728,.09,z-.183,0,TAU,steel,.124,.078,0,0,.89,a.x,a.y);
       for(let j=0;j<24;j++){
          const angle=TAU*j/24+.084*t*sign+1.46*delta;
          const span=j%3?.112:.175;
          band(.817,.111,z+.062,angle,span,j%3?color:brass,j%3?.192:.713,.029,.126,0,.812,a.x,a.y);
          if(sign>0)band(.774,.105,z-.103,angle,.471,color,.186,.037,.11,open?-.107:-.331,.223,a.x,a.y)
       }
       glyph(sign<0?title(name):good?'Review':'Refused',a,1.576,.485,sign<0?white:good?aqua:copper,-.088*sign);
       tag('route'+sign,v(a.x,-2.213,.18),sign<0?'BoW':'Rules',sign<0?'Suggestion':good?'Proposal':'No proposal',{active:true,ink:sign<0?'mint':'gold'});
     }
     break
    }
   case 31:{
     const ok=!!q?.decision.valid;
     for(let j=0;j<2;j++){
        const a=o.mAttempts[j],selected=j===o.mSlot,x=j?1.405:-1.405;
        const z=selected?.494:-.369,pt=v(x,0,z),answer=a.answer;
        const col=!answer?steel:answer.decision.rule_label==='reject'?rose:aqua;
        for(let t=0;t<22;t++)band(.992,.081,z-.103,t*TAU/22+phase*.25,.211,col,selected?.417:.18,.038,.086,0,.32,x,0);
        ring(1.196,.019,z-.12,.27,TAU-.53,col,selected?.69:.33,.016,.165,0,1,x,0);
        glyph(answer?String(answer.tokens.length):String(j+1),pt,1.361,.953,selected?white:steel);
        hit(pt,.96,'mSlot',j,'Recorded example '+(j+1));
        lab('trial'+j,v(x,-1.529,z),'Test '+(j+1),answer?briefStatus(answer):'Empty','mSlot',j,selected)
     }
     if(ok)tag('tokens',v(0,1.944,.15),'Words retained',q.tokens.length,{active:true});
     else tag('input',v(0,1.944,.15),'Your input',o.mPending?'Reading…':'Local only',{ink:'mint'});
     break
   }
   case 32:{
     if(o.mNoReview){
       valve(2.087,valveOpening(ctx,'No proposal',.018),rose,.335*t*.107-delta*1.538);
       glyph('No proposal',v(0,.074,.283),2.59,.752,white);
       tag('motor',v(0,-1.025,.425),'Motor output','false',{active:true});
       break
     }
     const state=reviewState(o,api,q),confirmed=state==='Simulated',wait=state==='Review';
     const col=confirmed?aqua:wait?copper:state==='Withheld'?rose:q.proposal?iris:q.passages.length?aqua:rose;
     const target=confirmed ? .92 : wait ? .38 : (state==='Withheld'||state==='Refused') ? .018 : .086;
     const open=valveOpening(ctx,state,target);
     valve(2.087,open,col,.335*t*.107-delta*1.538-(open-.086)*.24);
     glyph(state,v(0,.074,.283),2.513,.831,white);
     tag('motor',v(0,-1.025,.425),'Motor output','false',{active:true});
     tag('mode',v(0,2.474,.185),'Request',title(q.decision.rule_label),{ink:'mint'});
     break
   }
   }
   type.end();glass.draw(t,alpha,key);
   rim.draw(t,alpha,key);arc.draw(t,alpha,key);
   nodes.draw(t,alpha,key);mist.show(alpha*key);
   wire.draw(t,alpha,t*.337*s.path+p*.274,false,key);
   curves.draw(t,alpha,0,false,key)
 }
 return {frame,hide(){g.visible=false}}
}
const briefStatus=q=>q.proposal?'Proposal':q.passages.length?'Read only':'Refused';
export function language(scene){
 const root=group(scene);
 const cache=typeCache();
 const bank=[bench(root,cache),bench(root,cache,true)],rail=fibres(root,84,39);
  const transfer=refraction(root,node=>typePool(node,cache));
 return ctx=>{
   const {p,t,api,settings:s}=ctx;
   root.visible=p>17.17&&p<32.81&&!!api.ready('mission');
   if(!root.visible)return;
   const a=clamp(Math.floor(p),18,31),u=clamp(p-a);
   const inside=(1-ctx.seam)*ease(17.18,17.68,p)*(1-ease(32.43,32.79,p));
   // A physical bundle carries the question between the optical stations.
   // It carries no measured class, sensor or linguistic value.
   const progress=ease(.004,.59,u)*(1-ease(.59,.996,u))*inside;
   const span=clamp(.235+(1-s.cut)*.062,.184,.28);
   const natural=ease(span,.405,u)*(1-ease(.595,1-span,u));
   // Settling or reducing motion must choose the same specimen as the
   // caption. It never moves the camera to another scroll coordinate.
   const through=ctx.layer?mix(natural,ctx.layer.join,ctx.layer.settled):natural;
   const clear=1-.897*through;
   const alpha0=inside*(1-ease(.261,.629,u))*clear;
   const alpha1=inside*ease(.358,.734,u)*clear;
   bank[a%2].frame(ctx,a,alpha0);bank[(a+1)%2].frame(ctx,a+1,alpha1);
   rail.start();
   if(progress>.002){
      const z=Z[a-18],dz=Z[a-17]-z;
      const count=24+6*(a%3);
      for(let h=0;h<count;h++){
        const q=TAU*h/count,ang=q+.052*t+u*1.1;
        const r=1.842+.247*Math.cos(q*3+u*5.1);
        const start=polar(r,ang,z-.37),end=polar(r*1.107,ang+2.183,z+dz+.215);
        const bend=polar(.92+.53*Math.sin(3*q),ang+.626,-.33);
        rail.arc(start,end,bend,h%7?steel:h%3?aqua:copper,h%7?.004:.011,h%7?.199:.584,h%7?.21:.66,h*.073)
      }
   }
   rail.draw(t,progress*(1-.747*through),u*1.212+t*.125*s.path,false,s.light);
   transfer(ctx,a,u,through)
 }
}
