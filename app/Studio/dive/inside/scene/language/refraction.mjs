/* The object between the two successive readings. The old and new benches
 * stay in their own world positions. A specimen leaves one and rotates past
 * the eye on its way to the other. Only its pose is interpolated. */
import {T,group,v,TAU,ease,mix,ink,copper,aqua,white,lenses,fibres,halos,uniforms,optical} from '../optical.mjs';
import {archiveGlass} from '../glass.mjs';
import {bezels} from '../bezel.mjs';
import {fixed as f,pct,plus,clamp} from '../../core/route.mjs';
import {models,splits,short,title} from '../../data/request.mjs';
import {handover} from '../../story/handover.mjs';

const silver=[.51,.7,.84],violet=ink.violet,red=ink.red,blue=ink.blue;
const palette=[aqua,copper,blue,violet,red],origin=v(),pi=Math.PI;
const polar=(r,a,z=0)=>v(r*Math.cos(a),r*Math.sin(a),z);
const word=(s,n=14)=>String(s).length<=n?String(s):String(s).slice(0,n-3)+'...';

// A profiled strip of optical glass between two exact anchors. Several fine
// reflections show which way it twists. They do not encode observations.
function sails(g){
 const u=uniforms({alpha:1,light:1,moment:0});
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
 vertexShader:`
  attribute vec3 baseA,baseB,curve,tint;
  attribute vec4 strip;
  varying vec3 colour,N,V;
  varying vec2 at;
  varying float strength;
  uniform float moment;
  void main(){
    float s=uv.x;
    float d=4.*s*(1.-s);
    vec3 p=mix(baseA,baseB,s)+curve*d;
    vec3 t=normalize(baseB-baseA+curve*(4.-8.*s)+vec3(.00001));
    vec3 x=normalize(cross(t,vec3(.036,.132,1.)));
    vec3 y=normalize(cross(t,x));
    float a=strip.y+strip.z*s+.11*sin(.28*moment+8.*s)*d;
    vec3 b=cos(a)*x+sin(a)*y;
    vec3 n=normalize(cross(t,b));
    float side=uv.y-.5;
    float r=strip.x*(.13+.87*sqrt(max(0.,d)));
    p+=r*(b*side+n*(.082-.33*side*side));
    vec4 pt=modelViewMatrix*vec4(p,1.);
    V=-pt.xyz;N=normalMatrix*(n+.66*side*b);at=uv;
    colour=tint;strength=strip.w;
    gl_Position=projectionMatrix*pt;
  }`,
 fragmentShader:`
   varying vec3 colour,N,V;varying vec2 at;varying float strength;
   uniform float alpha,light,moment;
   void main(){
     vec3 n=normalize(N),eye=normalize(V);
     float fres=pow(1.-clamp(abs(dot(n,eye)),0.,1.),2.);
     float edge=min(at.y,1.-at.y);
     float line=1.-smoothstep(.006,.03+fwidth(at.y)*.5,edge);
     float slit=abs(fract(at.y*12.)-.5);
     float hairs=(1.-smoothstep(.008,.061+fwidth(at.y)*1.7,slit))*.22;
     float l=abs(dot(reflect(-eye,n),normalize(vec3(.49,.61,.35))));
     float hi=pow(min(l,1.),10.);
     float trace=abs(fract(at.x-.47*moment+.5)-.5);
     float pulse=exp(-trace*16.);
     vec3 col=colour*(.087+fres*.34+line*.86+hairs+.25*pulse)+vec3(.78,.91,.97)*hi*.34;
     gl_FragColor=vec4(light*col,alpha*strength*min(1.,.41+fres*.67+.45*line+.5*pulse));
   }`
 });
 const batch=optical(g,new T.PlaneGeometry(1,1,48,6),mat,28,{baseA:3,baseB:3,curve:3,tint:3,strip:4});
 batch.obj.renderOrder=4;
 return {...batch,draw(a,t,k){u.moment.value=t;u.light.value=k;batch.show(a)}}
}

export function refraction(scene,textBank){
 const g=group(scene),type=textBank(g);
 const ring=bezels(g,54,64),glow=halos(g,66),light=lenses(g,64);
 const paths=fibres(g,74,22),plots=fibres(g,368,2),leaves=archiveGlass(g),silk=sails(g);
 const batches=[ring,glow,light,paths,plots,leaves,silk];
 const tilt=new T.Euler(),pivot=v(),center=v(),roll=new T.Quaternion();
 let lettering,opacity,flow,size;
 function label(str,x,y,z,w,h,col=white,angle=0,rotation=0){
    const s=word(String(str).replaceAll('−','-'),24);
    type.write(lettering,s,v(x,y,z),w,h*size,col,opacity,angle,0,rotation)
 }
 function point(a,r,col,hot=1,active=false){
   light.lens(a,r,col,hot,active?1:0,a.x+a.z);
   if(hot>.28)glow.halo(a,r*(active?6:4),col,(active?.53:.28)*hot)
 }
 function ribbon(a,b,bow,col,width,spin,power=.76,turn=0){
   silk.add(a,b,bow,col,[width,turn+flow*.413,spin,power])
 }
 function thread(a,b,bow,col,width=.009,power=.77,phase=0){
   paths.arc(a,b,bow,col,width,power,.63,phase)
 }
 function strip(p,col,w,h,theta,z,u,n,hot){
   leaves.add(p,col,[w,h,theta,z],[u,n,hot])
 }
 function halo(x,y,r,c,twist=0,level=.83){
   const rot=twist+.34*flow;
   ring.band(r,.029,-.14,rot,TAU-.165,c,.57*level,.031,.045,.023,.58,x,y);
   ring.band(r*1.104,.068,-.268,rot+1.4,TAU*.547,silver,.16*level,.051,.181,-.021,.36,x,y);
   ring.band(r*1.141,.014,-.165,rot+2.88,TAU*.247,c,.98*level,.021,-.092,.043,.57,x,y)
 }
 function pass(ctx,i,u,a){
   const {p,t,settings:s,o,api,compact,camera,focus,frustum}=ctx;
   const d=api.ready('mission');
   g.visible=a>.004&&i>=18&&i<32&&p>18&&p<32&&!!d;
   if(!g.visible)return;
   const item=handover(o,d,i);
   ctx.transfer={position:i,kind:item.kind,...item.marks};
   const q=item.source,k=s.light,sign=i%2===0?1:-1;
   const through=(u-.5)*2*(1-.71*(ctx.layer?.settled??0));
   flow=(u-.5)*5.48+t*.18*s.path;
   lettering=api.ready('lettering');opacity=a;size=compact?1.29:1;
   // The frame is off-axis. Place the transfer *in depth*, leaving the lower
   // portion of the lens for its caption. At either end its centre tends
   // to the original path. The same projection works in the filtered course.
   const weight=Math.max(a,ease(.17,.427,u)*(1-ease(.587,.84,u)));
   const axis=compact?.391:ctx.width/ctx.height>2?.354:.357;
   center.copy(focus).project(camera);
   center.x=mix(center.x,sign*.021*Math.sin(through*5),weight);
   center.y=mix(center.y,1-2*axis+.049*Math.sin(through*5.5),weight);
   center.unproject(camera);
   const reach=.807-.13*Math.sin(through*3.8);
   pivot.copy(camera.position).lerp(center,reach);
   g.position.copy(pivot);
   tilt.set(.071*Math.sin(through*4.3),sign*(-.114+through*.78),sign*(.014-.17*through),'YXZ');
   g.quaternion.copy(camera.quaternion).multiply(roll.setFromEuler(tilt));
   g.scale.setScalar(frustum*reach*(compact?.132:.096)*Math.min(1,1.91*ctx.height/ctx.width)*mix(.735,1,weight));
   for(const b of batches)b.start();
   type.begin();
   switch(item.kind){
    case 'tokens':{
       const {tokens,decision}=q.q,lim=Math.min(tokens.length,5);
       const start=clamp(q.focus-Math.floor(lim/2),0,tokens.length-lim);
       const stride=Math.min(2.23,6.53/lim)*s.fold**.165;
       let prev;
       for(let j=0;j<lim;j++){
          const n=start+j,isKey=q.focus===n,blocked=decision.blocking_words.includes(tokens[n]);
          const x=stride*(j-(lim-1)*.5),ang=x*.855+through*2.34;
          const col=blocked?red:isKey?copper:aqua;
          const y=.377*Math.sin(ang),z=.34*Math.cos(ang);
          const dot=v(x,y-.367,z);
          if(prev)ribbon(prev,dot,v(0,.155*Math.cos(ang),-.452),col,.233,1.723,.812);
          point(dot,isKey?.121:.071,col,.89,isKey);
          label(tokens[n],x,y+.112,z+.041,stride*.865,isKey?.796:.553,isKey||blocked?col:white,-x*.088);
          thread(dot,v(x*1.171,-.922,z-.617),v(.19*Math.sin(ang),.09,-.136),col,.006,.36,.136*j);
          prev=dot
       }
       break
    }
    case 'split':{
       for(let j=0;j<3;j++){
          const list=q.groups[splits[j]],col=[aqua,violet,copper][j],x=2.259*(j-1),on=o.mPart===j;
          for(let n=0;n<list.length;n++){
             const r=n/(list.length-1)-.5,th=r*2.19+.42*through;
             const pt=v(x+.994*Math.sin(th),.348+.281*Math.cos(th),-.63+.398*th*th);
             strip(pt,col,1.647/list.length,.396+.071*list[n].tokens,-th*.446,.396,r+.5,list[n].tokens,on?.81:.38)
          }
          label(list.length,x,-.139,.363,1.62,.807,white,-x*.056);
          label(['Train','Validation','Test'][j],x,-.84,.171,1.97,.405,col,-x*.056)
       }
       break
    }
    case 'columns':{
       const {b,term}=q;
       for(let n=0;n<b.width;n++){
         const index=n/(b.width-1),x=(index-.5)*6.72;
         const pos=.418+.14*Math.cos(x*1.45+through*3);
         const hot=n===term?.index,val=b.vector[n],r=.304+Math.min(3,val)*.337;
         const col=hot?copper:val?aqua:silver;
         const p=v(x,pos+r*.5-.217,-.981+.137*x*x*.49);
         strip(p,col,4.97/b.width,r,-.054*x,.128,index,1,hot?2:val?1.147:.032);
         if(hot){
           const dot=v(x,pos-.304,p.z+.21);
           point(dot,.086,copper,1,true);
           ribbon(dot,v(0,-.099,.074),v(x*.12,-.143,.317),copper,.19,2.716,.905)
         }
       }
       label(term?.term??'No match',0,-.449,.226,3.86,.9);
       if(term)label('Column '+term.index,0,compact?-1.32:-1.169,.103,2.48,.386,copper);
       break
    }
    case 'occurrences':{
       const {train,list,term}=q;
       const end=v(0,.147,.068);
       for(let j=0;j<train.length;j++){
          const u=j/(train.length-1),a=(u-.5)*2.46;
          const lit=list.includes(train[j]),col=lit?aqua:silver;
          const x=Math.sin(a)*3.43,z=-1.337+1.11*a*a,y=.43+.462*Math.cos(a*1.73);
          const height=.392+.046*train[j].tokens;
          strip(v(x,y,z),col,.085,height,-a*.522,.222,u,train[j].tokens,lit?1.91:.126);
          if(lit){
             const m=v(x-.29*Math.sin(a*.522),y-height*.465,z+.073);
             point(m,.057,aqua,.97);
             thread(m,end,v(x*.112,-.223,.167),aqua,.013,.92,u);
          }
       }
       label(term?.term??'Unknown',0,compact?-.402:-.356,.312,4.5,.734);
       label(String(list.length)+' / '+train.length,0,compact?-1.225:-1.032,.16,2.81,.45,aqua);
       break
    }
    case 'product':{
       const {b,term,j}=q;
       if(!term){
          halo(0,0,1.08,violet);
          label('Bias',0,.427,.08,1.777,.496,violet);
          label(plus(b.intercept[j],4),0,-.218,.13,2.58,.713);
          break
       }
       const value=term.contribution[j],colour=value<0?red:aqua;
       const x=1.668,aa=v(-x,.012,.017),bb=v(x,.012,.017),tip=v(0,-.431,-.06);
       for(const pt of [aa,bb]){
          point(pt,.071,pt===aa?copper:violet,.8);
          ribbon(pt,tip,v(-.17*pt.x,-.084,-.488*s.filament),pt===aa?copper:violet,.218,.772);
          thread(pt,tip,v(.059*pt.x,-.293,.082),colour,.011,.74,pt===aa?.298:0);
       }
       label(term.term,-x,compact?1.227:1.093,.037,2.19,.4,copper);
       label('Weight',x,compact?1.227:1.093,.037,1.88,.397,violet);
       label(f(term.value,4),-x,.491,.181,2.429,.633);
       label(plus(term.weight[j],4),x,.491,.181,2.62,.633);
       label('x',0,.501,.115,.41,.505,silver);
       point(tip,.091,colour,.96,true);
       label(plus(value,5),0,-.905,.204,2.902,.617,colour);
       break
    }
    case 'softmax':{
       const {b,k}=q,list=item.marks.probabilities;
       const a=v(-1.842,.003,-.179),z=v(1.746,.035,-.234);
       let at=pi*.617;
       for(let j=0;j<5;j++){
         const len=TAU*list[j],mid=at-len*.5,hot=k===j;
         const start=v(-.544,.993-.491*j,-.15+.186*Math.sin(j));
         const end=polar(.946,mid,hot?.125:-.056).add(z);
         ring.band(.979,hot?.201:.112,hot?.247:-.031,at-len,len,palette[j],hot?1:.61,.091,0,0,1,z.x,z.y);
         const bend=v(.036*j,.255*(j-2),-.95+.282*j);
         ribbon(start,end,bend,palette[j],hot?.2:.111,2.614,hot?1:.57);
         point(start,hot?.097:.049,palette[j],hot?1:.48,hot);
         at-=len
       }
       label(short[k],a.x,.42,.419,1.948,.368,palette[k]);
       label(f(b.logits[k],3),a.x,-.154,.427,2.029,.724);
       label(pct(list[k],1),z.x,z.y,.529,1.485,.582,white);
       break
    }
    case 'loss':{
       const {history,r}=q,n=history.length;
       let max=0;
       for(const step of history)max=Math.max(max,step.train,step.validation);
       for(const lane of ['train','validation']){
          const isTrain=lane==='train',col=isTrain?aqua:copper;
          let prev;
          for(let j=0;j<n;j++){
             const u=j/(n-1),x=-3.074+6.148*u;
             const a=v(x,-.69+1.541*history[j][lane]/max,(isTrain?-.47:.34)*s.trialDepth+.24*Math.sin(4*u+through));
             if(prev)plots.arc(prev,a,origin,col,.018,j<r.epoch?1.274:.39,0);
             if(j===0||j===n-1||history[j].epoch===r.epoch)point(a,history[j].epoch===r.epoch?.117:.064,col,.926,true);
             prev=a
          }
       }
       const x=-3.074+6.148*(r.epoch-1)/(n-1);
       thread(v(x,-.962,-.83),v(x,1.09,-.83),origin,silver,.006,.493);
       label('Epoch '+r.epoch,.194,1.013,.085,3.13,.482);
       label('Train '+f(r.train,4),-1.591,compact?-1.115:-.968,.087,2.91,.399,aqua);
       label('Validation '+f(r.validation,4),1.591,compact?-1.115:-.968,.087,2.91,.399,copper);
       break
    }
    case 'choice':{
       const ceiling=Math.max(...item.marks.minima);
       const y=-.438;
       for(let j=0;j<models.length;j++){
          const x=(j-1)*2.291,r=q.finalists[j],hot=models[j]===d.selected;
          const c=hot?aqua:silver;
          const foot=v(x,y,.05),top=v(x,y+r.loss/ceiling*1.215,.05);
          if(j<2)thread(foot,v(x+2.291,y,.05),origin,silver,.005,.29);
          for(let d=-2;d<=2;d++)thread(foot,top,v(d*.114,.024,.17*Math.cos(d*1.52)),c,.011,hot?1:.714,.068*d);
          ribbon(foot,top,v(0,0,.121),c,.405,3.21,.87);
          point(top,.079,c,.96,hot);
          label(f(r.loss,4),x,top.y+.347,.16,1.624,.404,hot?aqua:white,-x*.05);
          label(models[j],x,-.904,.097,2.061,.395,c,-x*.061)
       }
       break
    }
    case 'errors':{
       const list=q.mistakes,n=list.length;
       const centre=v(0,-.309,.183);
       for(let j=0;j<n;j++){
          const x=(j-(n-1)*.5)*Math.min(1.113,5.51/(n-1)),r=list[j],hot=r===q.n;
          const y=.82-.042*x*x;
          const at=v(x,y-.348,-.15*x*x+.17);
          const col=hot?copper:red;
          point(at,hot?.103:.057,col,hot?1:.447,hot);
          label(r.row,x,y+.088,at.z+.157,.914,hot?.584:.41,hot?copper:white,-x*.104);
          if(hot)ribbon(at,centre,v(.24*at.x,-.119,.158),col,.356,2.086);
          else thread(at,v(.476*x,-.021,-1.33),v(x*.131,-.09,.1),col,.007,.491,j*.083)
       }
       label(title(q.n.predicted),0,-.79,.339,3.73,.781);
       break
    }
    case 'corpus':{
       const folds=q.a.folds;
       const n=folds.length,total=Math.max(...folds.map(x=>x.tokens));
       for(let j=0;j<n;j++){
          const x=(j-(n-1)*.5)*.94,ratio=folds[j].tokens/total;
          const theta=x*.413+through*.52;
          const at=v(.666*x,-.982,-.297);
          const tip=v(x+.18*Math.sin(theta),.014+1.174*ratio,-.411-.113*x*x);
          const col=[aqua,blue,violet,copper][j%4];
          const bend=v(-x*.055,.151,.157*Math.cos(j));
          ribbon(at,tip,bend,col,.687,1.565,.693,theta);
          thread(at,tip,bend,col,.009,.624,j*.156);
          point(tip,.047,col,.892)
       }
       label('HuRIC',0,-.108,.612,3.003,1.17);
       label(n+' releases',0,compact?-1.178:-.993,.48,2.431,.373,copper);
       break
    }
    case 'tags':{
       const okay=q.gold===q.pred;
       const anchor=v(0,.386,.053);
       label(q.token,0,.782,.278,2.953,.75,white);
       for(const sign of [-1,1]){
          const x=sign*1.92,pt=v(x,.113,-.319);
          const c=sign<0?violet:okay?aqua:red;
          ribbon(anchor,pt,v(0,.182,.163),c,.263,1.95*sign);
          point(pt,.072,c);
          label(sign<0?q.gold:q.pred,x,-.367,.07,1.84,.617,white,-.037*x);
          label(sign<0?'Gold':'Predicted',x,-.977,.07,2.268,.385,c,-.044*x)
       }
       break
    }
    case 'passages':{
       const book=d.passages;
       for(let j=0;j<book.length;j++){
          const x=(j-(book.length-1)*.5)*.995,r=book[j],hot=q.ids.includes(r.id);
          const clr=r.target==='navigation'?copper:aqua,ang=.341*x+.351*through;
          const y=.452-.05*x*x,z=hot?.277:-.45-.114*x*x;
          strip(v(x,y,z),hot?clr:silver,.57,hot?1.293:1.082,-ang*.374,.522,.15*j,1,hot?1.3:.099);
          if(hot){
             const p=v(x,y-.718,z);
             point(p,.069,clr,.89,true);
             thread(p,v(0,-.536,.136),v(-.124*x,-.057,.031),clr,.011,.816)
          }
       }
       label('Read only',0,-.916,.293,3.06,.683);
       break
    }
    case 'parallel':{
       const target=q.rule==='Review'||q.rule==='Passed'?aqua:red;
       const source=v(0,1.114,.056);
       point(source,.113,white,1,true);
       for(const sign of [-1,1]){
          const c=sign<0?violet:target,x=sign*1.72;
          const end=v(x,.323,.041);
          for(let k=-1;k<=1;k++)
            ribbon(source,end,v((.293+.127*k)*sign,.208+.11*k,.33*k),c,.164,sign*1.759,.671+.109*k,k*.37);
          point(end,.07,c,.997);
          label(sign<0?'BoW':'Rules',x,-.072,.082,1.681,.397,c);
          label(sign<0?title(q.suggestion):q.rule,x,-.723,.177,2.834,.711,white,-.058*x)
       }
       break
    }
    case 'review':{
       const colour=q.selected?.proposal?copper:q.selected?.passages.length?aqua:red;
       const r=1.287;
       halo(0,0,r,colour);
       for(let j=0;j<21;j++){
          const a=j*TAU/21+.536*flow;
          const h=.349+.234*(1-ease(.31,.58,u));
          ring.band(r+.007,.178,-.365,a,.443,j%3?colour:silver,.214,.09,.176,-h,.36)
       }
       label(q.rule,0,.06,.437,2.019,.736);
       for(const sign of [-1,1]){
          const p=v(sign*r,.015,-.037);
          for(let n=0;n<3;n++){
             const bend=v(.06*sign,Math.sin(through*7+n+sign)*.585,n*.27-.2);
             ribbon(v(sign*3.369,sign*(.161+.173*n),-.85),p,bend,colour,.207,1.78*sign,.772,n*.451)
          }
          point(p,.104,colour,.972)
       }
       break
    }
   }
   type.end();
   light.draw(t,a,k);glow.show(a*k);leaves.draw(t,a,k);silk.draw(a,flow,k);
   ring.draw(t,a,k);plots.draw(t,a,0,false,k);
   paths.draw(t,a,u*1.453+t*.118*s.path,false,k)
 }
 return pass
}
