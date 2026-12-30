/* Optics for the three integrated chapter boundaries. Each volume belongs
   to the same light rig. The engraved values are the actual endpoint records.
   These display instruments cannot start inference or submit a command. */
import {T,group,v,TAU,ease,clamp,mix,aqua,copper,white,ink,fibres,halos,lenses} from './optical.mjs';
import {fixed,pct,axes} from '../core/route.mjs';
import {typePool,typeCache} from './casting.mjs';
import {bezels} from './bezel.mjs';
import {crossing} from '../data/boundary.mjs';
import {cases} from './instrument-case.mjs';

const pi=Math.PI,blue=[.386,.637,.912],iris=[.736,.569,.978],bronze=[.561,.334,.163],steel=[.361,.515,.65],rose=[1,.445,.374];
const radial=(r,a,z=0)=>v(r*Math.cos(a),r*Math.sin(a),z);
const origin=v();
export function checkpoints(scene){
 const root=group(scene),etched=typePool(root,typeCache()),fixture=cases(root);
 const barrel=bezels(root,78,110),teeth=bezels(root,248,8);
 const chamber=lenses(root,44),haze=halos(root,31),strands=fibres(root,106,29);
 const aim=v(),center=v(),rot=new T.Quaternion(),e=new T.Euler();
 let face,alpha,tick,swivel;
 const band=(pt,r,w,start,sweep,col,hot,z=0,deep=.046,rise=0,tip=1)=>
   barrel.band(r,w,z+pt.z,start,sweep,col,hot,deep,rise,0,tip,pt.x,pt.y);
 function node(pt,size,col,hot=1){
    chamber.lens(pt,size,col,hot,hot,pt.x);
    haze.halo(pt,size*5.67,col,.59*hot)
 }
 function ticks(c,n,r,col,z,phase=0){
    for(let i=0;i<n;i++){
       const main=i%5===0;
       teeth.band(r,main?.103:.041,z+c.z,TAU*i/n+phase,main?.021:.013,col,main?.64:.35,.047,0,0,1,c.x,c.y)
    }
 }
 function cast(str,pt,w,h,ink=white,turn=0,lean=0,rock=0){
    etched.write(face,str,pt,w,h,ink,alpha,turn,lean,rock)
 }
 function carrier(c,r,tint,seam){
    band(c,r,.12,0,TAU,bronze,.15,-.174,.132);
    band(c,r+.082,.029,0,TAU,steel,.31,-.063);
    band(c,r-.075,.039,0,TAU,tint,.26,.033);
    for(let k=0;k<3;k++){
       const phi=k*TAU/3+seam;
       band(c,r+.046,.057,phi,.883,tint,.47,.073,.058,.02,.56);
       band(c,r-.036,.032,phi+.828,.86,steel,.37,.099)
    }
 }
 function distances(s){
    const c=v(0,0,-.093),top=Math.max(...s.raw);
    carrier(c,.854,blue,tick);
    ticks(c,45,.703,blue,.22,-tick*.37);
    cast('Row',v(0,.209,.121),.765,.262,blue);
    cast(String(s.row),v(0,-.173,.143),1.029,.364);
    // All four distances use the same linear scale outside the housing.
    for(let i=0;i<4;i++){
       const theta=[pi*.5,pi,0,-pi*.5][i];
       const marked=i===s.axis,col=marked?copper:aqua,amount=s.raw[i]/top;
       const d=.892+1.062*amount,focus=radial(d,theta,.19),start=radial(.882,theta,.19);
       const guide=radial(1.954,theta,.18);
       strands.arc(start,guide,origin,steel,.016,.61,0);
       strands.arc(start,focus,origin,col,.033,.77,.83);
       for(const sign of [-1,1]){
          const offset=radial(.165,theta+sign*pi/2,0);
          const other=guide.clone().add(offset);
          strands.arc(start.clone().addScaledVector(offset,.33),other,v(0,0,-.168),col,.008,.49,.143,.071*i)
       }
       const cap=radial(1.953,theta,.167);
       band(origin,1.962,.044,theta-.128,.256,steel,.61,.026,.198);
       for(let j=0;j<=10;j++){
          teeth.band(.892+.1062*j,.018,cap.z,theta-.109,j%5?.043:.086,steel,.47,.041,0,0,1,0,0)
       }
       node(focus,marked?.146:.106,col);
       band(focus,.202,.024,0,TAU,col,.43,.094);
       const side=i===1||i===2;
       const pos=side?v(i===1?-1.529:1.529,.788,.143):v(.881*(i===0?1:-1),i===0?1.691:-1.691,.161);
       cast(axes[i],pos.clone().add(v(0,.171,0)),1.27,.281,marked?copper:blue);
       cast(fixed(s.raw[i],3)+' m',pos.clone().add(v(0,-.193,0)),1.426,.314,white);
    }
    for(let m=0;m<4;m++){
       const theta=pi/2*m+.253;
       const arc=[.08,.761,.839,.381][m];
       band(c,2.47,.052,theta,arc,m%2?steel:bronze,.29,-.21,.062,.166);
       band(c,2.587,.018,theta-.031,arc+.054,blue,.392,-.091,.065);
    }
 }
 function order(s,detail){
    // A cutaway of the four-way decision, physically separate from the quoted request.
    const c=v(0,.755,-.147);
    carrier(c,1.586,blue,-tick);
    ticks(c,80,1.413,blue,.107,tick*.37);
    let theta=pi*.5;
    const colours=[copper,ink.violet,aqua,blue];
    for(let j=0;j<4;j++){
       const length=s.probabilities[j]*TAU;
       if(length>.0001)band(c,1.214,.143,theta,length,colours[j],j===s.winner?.86:.61,.097,.176);
       const point=radial(1.214,theta+length,.266).add(c);
       if(length>.034)node(point,.076,colours[j]);
       theta+=length
    }
    cast('Prediction',v(0,1.348,.11),1.683,.286,blue);
    cast(s.output,v(0,.801,.19),1.809,.465,white);
    cast(pct(s.probabilities[s.winner],2),v(0,.186,.14),1.531,.38,colours[s.winner]);
    // Two etched arcs below the lens hold the request. Only display the
    // complete string when the engraving can represent every character.
    // Long or non-ASCII input remains intact in the accessible passage.
    const {y,z,tip,imprint,ink:tint}=detail;
    const lower=v(0,y,z),onPaper=dy=>lower.clone().add(v(0,dy*Math.cos(tip)-.046*Math.sin(tip),dy*Math.sin(tip)+.046*Math.cos(tip)));
    cast('Request',onPaper(.288),1.395,.215,tint||iris,0,tip);
    cast(imprint,onPaper(-.143),3.581,.389,tint||white,0,tip);
    for(let side of [-1,1]){
       const knot=v(side*2.146,lower.y-.492,-.194);
       node(knot,.074,iris);
       for(let n=0;n<4;n++){
          const head=knot.clone().add(v(0,-.068*n,0)),foot=v(side*.042,-2.467,.049);
          strands.arc(head,foot,v(0,-.112-.036*n,n*.145),n===0?white:iris,n===0?.012:.006,n===0?.71:.36,.441,n*.057)
       }
    }
 }
 function decision(s){
    const colour=s.done?aqua:s.state==='Refused'||s.state==='Withheld'||!s.words?rose:s.proposal?copper:blue;
    const c=v(0,0,0);
    carrier(c,2.127,colour,tick);
    ticks(c,100,2.294,steel,.016);
    // A software receipt is the only condition which opens the inner lock.
    // Scroll rotates the whole housing but never changes this condition.
    const gap=s.done?.198:0;
    for(let i=0;i<12;i++){
       const theta=TAU*i/12+.134;
       const inner=1.563+gap;
       band(c,inner,.258,theta,.476,steel,.163,.044,.182,-.114,.42);
       band(c,inner+.077,.042,theta,.426,colour,.537,.186,.071,-.168,.19);
       band(c,1.921,.052,theta+.023,.177,bronze,.384,.212,.081,.122);
       const point=radial(1.955,theta+.324,.205);
       node(point,.044,i%3?blue:colour,i%3?.39:1)
    }
    band(c,1.354,.027,0,TAU,colour,.41,.109);
    cast(s.route,v(0,.627,.238),1.951,.323,blue);
    cast(s.state,v(0,.028,.264),2.473,.537,white);
    cast('Motors off',v(0,-.623,.236),1.762,.295,colour);
    for(let side of [-1,1]){
       const p=v(side*(1.438+gap),0,.228);
       node(p,.122,colour);
       band(p,.194,.036,0,TAU,bronze,.571,.144,.098);
       strands.arc(p,v(2.32*side,0,-.012),v(0,.022,.062),colour,.031,.64,.499)
    }
 }
 return ctx=>{
    root.visible=false;
    const {p,api,camera,frustum,width,height,t,compact,settings:s,layer}=ctx;
    const j=Math.floor(p);
    if(j!==7&&j!==17&&j!==32)return 0;
    const u=p-j,cut=clamp(.22+(1-s.cut)*.062,.16,.28);
    const roll=ease(cut,.402,u)*(1-ease(.598,1-cut,u));
    alpha=layer?mix(roll,layer.join,layer.settled):roll;
    if(alpha<.002)return 0;
    const value=crossing(ctx,j);face=api.ready('lettering');
    if(!value||!face)return 0;
    root.visible=true;ctx.boundary=value;
    const swing=(u-.5)*(1-.83*(layer?.settled??0));
    tick=t*.133*s.path+swing*2.71;swivel=swing*2.158;
    aim.copy(ctx.focus).project(camera);
    const x=compact?.5:clamp(.747+s.shift*.8,.54,.868),y=(compact?.303:.472)+s.rise*.77;
    center.set(2*x-1,1-2*y,aim.z).unproject(camera);
    const radius=.654-.373*swing;
    root.position.copy(camera.position).lerp(center,radius);
    e.set(-.068-swivel*.179,.067+swivel,.189*swing,'YXZ');
    root.quaternion.copy(camera.quaternion).multiply(rot.setFromEuler(e));
    const scale=compact?Math.min(.158*width,.073*height):Math.min(.076*width,.131*height);
    root.scale.setScalar(frustum*radius*scale/width*mix(.837,1,alpha)/Math.max(.5,s.zoom));
    for(const b of [barrel,teeth,chamber,haze,strands])b.start();
    etched.begin();
    const pos=fixture(ctx,value,alpha,swing);
    // The instrument can only open an explanation. The shared passage button
    // keeps the same action available through Tab, Enter and T without WebGL.
    if(alpha>.72){
       const point=(c,r,label)=>{
          const [x,y,z]=ctx.project(root,c);
          ctx.projectedPick(x,y,z,Math.max(21,scale*r),'fixture',j,label+' · inspect')
       };
       if(j===7){
          point(v(0,0,.19),.98,value.caption);
          for(let n=0;n<4;n++){
             const pos=radial(.892+1.062*value.raw[n]/Math.max(...value.raw),[pi*.5,pi,0,-pi*.5][n],.19);
             point(pos,.516,value.values[n].join(' · '))
          }
       }else if(j===17){
          point(v(0,.755,.18),1.595,value.output+' · '+pct(value.probabilities[value.winner],2));
          ctx.pick(root,v(0,pos.y,pos.z),.1,'fixture',j,value.source+' · inspect the request',
             [[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>v(2.21*x,pos.y+.634*y,pos.z+.049)));
       }else point(v(0,0,.15),2.371,value.state+' · motors off');
    }
    if(j===7)distances(value);else if(j===17)order(value,pos);else decision(value);
    etched.end();barrel.draw(t,alpha,s.light);teeth.draw(t,alpha,s.light);
    chamber.draw(t,alpha,s.light);haze.show(alpha);strands.draw(t,alpha,t*.3*s.path+u*.562,false,s.light);
    return alpha
 }
}
