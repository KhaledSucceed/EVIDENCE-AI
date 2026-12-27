/* Two scale changes in the navigation story. Formula terms and saved
 * validation minima come from the current trace, never a time interpolation.
 * Coordinates, optical depth and illumination are presentation choices. */
import {T,group,v,TAU,ease,mix,ink,copper,aqua,white,lenses,fibres,halos} from '../optical.mjs';
import {axes,clamp,fixed as f} from '../../core/route.mjs';
import {typePool,typeCache} from '../casting.mjs';
import {bezels} from '../bezel.mjs';
const blue=[.415,.657,.85],bronze=[.58,.414,.294],pi=Math.PI;
const radial=(r,a,z=0,x=0,y=0)=>v(x+r*Math.cos(a),y+r*Math.sin(a),z);
export function calibration(scene){
 const group3=group(scene),script=typePool(group3,typeCache());
 const wire=fibres(group3,144,23),glass=lenses(group3,127),light=halos(group3,25);
 const body=bezels(group3,42,114),segments=bezels(group3,168,10);
 const center=v(),e=new T.Euler(),rot=new T.Quaternion(),aim=v();
 let face,alpha,phase;
 function label(a,w,h,text,col=white,turn=0){
    script.write(face,text,a,w,h,col,alpha,turn)
 }
 function node(a,r,col,on){
    glass.lens(a,r,col,on?.94:.42,on?1:.21,a.x+a.z);
    if(on)light.halo(a,r*6,col,.53)
 }
 function link(a,b,bow,col,w=.008,heat=.83,speed=.38,n=0){
    wire.arc(a,b,bow,col,w,heat,speed,n)
 }
 function edge(a,r,w,beg,len,col,hot=.44,thickness=.048,rise=0){
    body.band(r,w,a.z,beg,len,col,hot,thickness,rise,0,.995,a.x,a.y)
 }
 function bezel(a,r,c){
    const u=phase*.45;
    edge(a,r,.057,0,TAU,bronze,.19,.079);
    edge(a,r+.067,.018,u,TAU*.66,blue,.55,.036,.055);
    edge(a,r-.076,.056,u+.48,1.175,c,.72,.085,.062);
    edge(a,r-.076,.056,u+3.67,.841,c,.54,.075,-.041);
    edge(a,r-.193,.017,-u,TAU,c,.38,.018);
    for(let i=0;i<36;i++){
       const hot=i%3===0;
       segments.band(r-.119,hot?.086:.041,a.z+.07,TAU*i/36,hot?.023:.013,hot?c:blue,hot?.75:.23,.033,0,0,1,a.x,a.y)
    }
 }
 function standard(ctx,q){
    const j=ctx.o.input,raw=q.raw[j],mean=q.mean[j],sd=q.std[j],value=q.normalized[j];
    const scale=2.219/Math.max(1.07,...q.normalized.map(Math.abs));
    ctx.transfer={position:8,kind:'standardization',row:q.record_index,raw,mean,sd,value,axis:j,readings:q.normalized};
    // The four markers have one common zero and signed standardized scale.
    // Their sequence is the same as the columns provided to the model.
    const vertical=ctx.compact,offset=vertical?-1.941:0,up=vertical?2.038:0;
    const left=v(vertical?0:-2.096,.071+up,-.25),right=v(vertical?-.363:1.569,.07,.037),ink=value<0?copper:aqua;
    bezel(left,1.341,ink);
    label(v(left.x,up+.953,-.032),1.61,.294,axes[j],blue);
    label(v(left.x,up+.336,.262),2.104,.443,f(raw,3)+' - '+f(mean,3),white);
    link(v(left.x-1.022,up+.044,.259),v(left.x+1.022,up+.044,.259),v(),white,.013,.83,0);
    label(v(left.x,up-.35,.292),1.797,.397,f(sd,4),blue);
    const focus=v(right.x+value*scale*.692,offset+1.059-.648*j,.165);
    for(let h=0;h<4;h++){
       const y=offset+1.059-.648*h,sel=h===j,tone=q.normalized[h]<0?copper:aqua;
       const zero=v(right.x,y,.128);
       const x=v(zero.x+q.normalized[h]*scale*.692,y,.165);
       const s=v(right.x-1.658,y,-.067),end=v(right.x+1.658,y,-.067);
       link(s,end,v(0,0,.216),blue,.006,.419,0);
       link(zero,x,v(0,0,.049),tone,sel?.041:.018,sel?1:.78,0);
       node(zero,.046,white,false);node(x,sel?.155:.093,tone,sel);
       label(v(right.x+2.245,y,.085),1.009,.299,axes[h],sel?white:blue,-.123);
       if(sel){
          edge(x,.249,.038,0,TAU,tone,.78);
          const a=vertical?v(-.735,.966,-.346):v(left.x+1.336,left.y,-.181);
          for(let k=0;k<9;k++){
             const ang=k*TAU/9+phase;
             link(a,x,v(.052,.323*Math.sin(ang),-.458+.246*Math.cos(ang)),tone,k?.007:.023,k?.36:1,1,k/9)
          }
       }
    }
    label(v(right.x,offset+1.755,.089),1.97,.342,'0',white);
    link(v(right.x,offset+1.475,.123),v(right.x,offset-1.237,.123),v(),white,.009,.597,0);
    label(v(right.x,offset-1.725,.164),2.12,.41,f(value,5),ink);
    link(focus,v(right.x,offset-1.39,-.073),v(.49,0,-.424),ink,.008,.41)
 }
 function checkpoint(ctx,q,h){
    const runs=h.runs.map(r=>({epoch:r.best,loss:r.states[r.best-1].validation.loss,hidden:r.hidden,l2:r.l2}));
    const chosen=runs.reduce((a,b)=>a.loss<b.loss?a:b),index=runs.indexOf(chosen);
    const a=ctx.o.weight,weight=q.weights[a];
    ctx.transfer={position:16,kind:'validation',row:q.record_index,minima:runs,selected:index,epoch:chosen.epoch,parameter:a,weight,weights:q.weights};
    const cx=ctx.compact?0:1.556,cy=ctx.compact?1.916:0,lx=ctx.compact?2.193:0,ly=ctx.compact?-2.32:0;
    const peak=Math.max(...q.weights.map(Math.abs));
    const input=ctx.compact?v(-1.412,cy-.768,-.093):v(cx-1.537,.081,-.068);
    const lossMax=Math.max(...runs.map(r=>r.loss));
    const baseline=-3.54+lx;
    for(let i=0;i<4;i++){
       const r=runs[i],y=ly+1.078-i*.695,active=i===index,col=active?aqua:blue;
       const l=v(baseline,y,-.136),p=v(baseline+1.541*r.loss/lossMax,y,.055);
       const end=v(baseline+1.541,y,-.157);
       link(l,end,v(),blue,.005,.36,0);
       link(l,p,v(0,0,.096),col,active?.042:.028,active?1:.78,0);
       node(p,.093,col,active);
       label(v(lx-1.065,y,.21),1.529,.316,f(r.loss,5),active?aqua:white,.064);
       label(v(lx-3.919,y,.106),.504,.298,String(i+1),col);
       if(active){
          edge(p,.178,.025,0,TAU,aqua,.71);
          link(p,input,v(.484,.601,-.765),aqua,.023,.971,1);
          link(p,input,v(.147,-.194,-.816),aqua,.011,.527,.56)
       }
    }
    label(v(lx-2.093+(ctx.compact?.483:0),ly+1.774,.19),3.364,.324,'Validation loss',white);
    const core=v(cx,cy,-.35);
    bezel(core,1.541,blue);
    const diameter=q.weights.length;
    // One signed, saved parameter per radial spoke, in W1, b1, W2, b2 order.
    const spin=phase*.131;
    for(let j=0;j<diameter;j++){
       const w=q.weights[j],hot=j===a,col=w<0?copper:aqua;
       const angle=TAU*j/diameter+spin,home=radial(1.546,angle,-.037,cx,cy);
       const tip=radial(1.59+.688*Math.abs(w)/peak,angle,.28*w/peak,cx,cy);
       link(home,tip,v(.026*Math.cos(angle),.027*Math.sin(angle),.175),col,hot?.038:.014,hot?1:.75,.08,j/diameter);
       node(tip,hot?.126:.034,col,hot)
    }
    label(v(cx,cy+.414,.135),1.966,.32,'Epoch '+chosen.epoch,aqua);
    label(v(cx,cy-.077,.112),2.079,.388,'4 - '+chosen.hidden+' - 4',white);
    label(v(cx,cy-.552,.102),1.953,.237,diameter+' saved values',blue);
    if(!ctx.compact)label(v(-2.137,-1.784,.153),2.747,.306,'Row '+q.record_index,copper)
 }
 return ctx=>{
    const {p,api,settings:s,layer,frustum,compact,camera,width,height,t}=ctx;
    const station=Math.floor(p),u=p-station;
    group3.visible=false;
    if(station!==8&&station!==16)return 0;
    const d=clamp(.232+(1-s.cut)*.062,.184,.284);
    const a=ease(d,.408,u)*(1-ease(.59,1-d,u));
    alpha=layer?mix(a,layer.join,layer.settled):a;
    const record=api.ready('record'),history=api.ready('history');face=api.ready('lettering');
    if(!record||alpha<.002||!face||station===16&&!history)return 0;
    group3.visible=true;
    const swing=(u-.5)*(1-.8*(layer?.settled??0));
    phase=t*.283*s.path+swing*3.14;
    const radius=.713-.342*swing;
    aim.copy(ctx.focus).project(camera);
    const depth=compact?Math.min(.15*width,.0619*height):Math.min(.082*width,.132*height);
    center.set(.104*swing,1-2*(compact?.379:.392)+.081*swing,aim.z).unproject(camera);
    group3.position.copy(camera.position).lerp(center,radius);
    e.set(-.064-.349*swing,(station===8?1:-1)*(.139+1.44*swing),.216*swing,'YXZ');
    group3.quaternion.copy(camera.quaternion).multiply(rot.setFromEuler(e));
    group3.scale.setScalar(frustum*radius*depth/width*mix(.776,1,alpha));
    for(const b of [wire,glass,light,body,segments])b.start();
    for(const b of [glass,body,segments])b.material.depthWrite=alpha>.575;
    script.begin();
    if(station===8)standard(ctx,record);else checkpoint(ctx,record,history);
    script.end();body.draw(t,alpha,s.light);segments.draw(t,alpha,s.light);
    glass.draw(t,alpha,s.light);light.show(alpha);wire.draw(t,alpha,phase*.57,false,s.light);
    return alpha
 }
}
