/*
 * The instrument is a lens overlay in the same coordinate system as the rover.
 * The two colour samples come only from the published numeric pixel trace.
 * The fine coloured arc spans exactly the reported probability of the most
 * likely class. It is never a steering angle, a direction or a motor signal.
 */
import {T,group,geo,TAU,v,ease,mix,dial,halos,fibres,ink,copper,aqua,uniforms} from './optical.mjs';
import {eye} from '../../vehicle.mjs';
import {evidence,returnAt} from '../story/recap.mjs';
import {fixed,plus,names} from '../core/route.mjs';
import {inLens} from './recheck.mjs';
import {comparator} from './closing-optic61.mjs';

function glass(holder){
 const u=uniforms({beforeRGB:new T.Vector3(),afterRGB:new T.Vector3(),view:0,alpha:0,progress:0,hue:new T.Color(),tick:0,divide:.5,key:1,
   second:0,restriction:0,registered:null});
 // Slightly curved, bevelled interface. The public version paints the two measured swatches directly.
 const shape=new T.CircleGeometry(1,156);
 const m=new T.ShaderMaterial({transparent:true,uniforms:u,toneMapped:false,fog:false,depthWrite:false,
   vertexShader:`varying vec2 V;
      void main(){
        V=position.xy;
        vec3 p=position;
        p.z+=.06*(1.-dot(p.xy,p.xy));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
   fragmentShader:`uniform vec3 beforeRGB,afterRGB;
     uniform float alpha,view,progress,tick,divide,key;uniform vec3 hue;varying vec2 V;
     uniform float second,restriction;
     uniform sampler2D registered;
     const float tau=6.28318530718;
     float band(float x,float dx){return 1.-smoothstep(dx,dx+max(.002,fwidth(x)*.85),abs(x));}
     void main(){
       float r=length(V),theta=atan(V.x,V.y);
       float turn=fract(theta/tau+1.);
       float fade=1.-smoothstep(.985,1.,r);
       vec3 sea=vec3(.019,.065,.098);
       vec3 C=mix(sea*.44,sea*1.4,r);
       float ticks=pow(max(0.,cos(theta*100.)),5.)*.35*band(r-.934,.019);
       ticks+=pow(max(0.,cos(theta*10.)),112.)*band(r-.9,.047);
       float ring=band(r-.842,.008);
       float rim=band(r-.983,.005)*.7;
       float shade=1.;
       if(view==1.){
          // One sampled pixel, deliberately magnified. No image texture.
          float plate=1.-smoothstep(.797,.806,r);
          float x=V.x/1.6+.5;
          vec3 sampleRGB=mix(beforeRGB,afterRGB,step(divide,x));
          C=mix(C,sampleRGB,plate);
          C+=plate*band(x-divide,.0025)*vec3(.89,.99,.96);
          C+=hue*(band(r-.841,.005)+ticks)*.85;
       }else if(view==5.){
          vec3 bars=texture2D(registered,V/1.62+.5).rgb;
          C=mix(C,bars,1.-smoothstep(.803,.811,r));
          C+=hue*(ring*.5+ticks*.76);
       }else if(view==2.){
          float captured=1.-step(progress,turn);
          float trace=band(r-.762,.041);
          float head=length(V-vec2(sin(tau*progress),cos(tau*progress))*.762);
          C+=hue*(ring*.37+band(r-.688,.003)*.27+ticks*.78);
          C+=trace*mix(vec3(.092,.18,.234),hue,captured)*key;
          C+=exp(-head*head*350.)*vec3(.56,.7,.98);
          C+=.108*pow(abs(cos(theta*5.-tick*.07)),4.)*smoothstep(.36,.88,r)*hue;
       }else if(view==4.){
          // Both lengths come directly from the selected row. The iris moves
          // independently of the numbers. The two bands need not sum to one.
          float outside=band(r-.806,.046);
          float inside=band(r-.641,.041);
          vec3 amber=vec3(1.,.73,.335),mint=vec3(.33,.976,.86);
          vec3 low=vec3(.067,.134,.173);
          float hairline=band(r-.727,.003)+band(r-.536,.004);
          C+=hue*(hairline*.24+ticks*.87+rim*.26);
          C+=outside*mix(low,amber,1.-step(progress,turn));
          C+=inside*mix(low,mint,1.-step(second,turn));
          float cut=exp(-abs(V.x)*135.)*smoothstep(.6,.9,V.y);
          C+=vec3(.88,.96,1.)*cut;
          if(restriction>0.){
            float blade=fract((theta+2.*(1.-r))/tau*10.);
            float safe=restriction>1.5?0.:.29;
            float iris=smoothstep(safe,.48,r)*(1.-smoothstep(.50,.54,r));
            vec3 tint=restriction>1.5?vec3(1.,.24,.11):mint;
            C+=tint*iris*(.063+.115*blade+.18*band(blade-.1,.006));
            C+=tint*band(r-.521,.006)*.83;
          }
       }else if(view==3.){
          // A closed iris represents a rejected or cancelled request.
          float blade=fract((theta+1.65*(1.-r))/tau*9.);
          C+=mix(vec3(.025,.044,.07),vec3(.108,.139,.171),blade);
          C+=hue*(band(blade-.1,.015)*.13+ring*.94+ticks*.79);
          C*=smoothstep(.12,.61,r)*.94+.16;
       }else{
          float trace=fract(turn-tick*.122);
          C+=hue*(ring*(.15+.85*trace)+ticks*.77+band(r-.66,.002)*.24);
          C+=hue*pow(trace,9.)*smoothstep(.12,.895,r)*.19;
          shade=.722;
       }
       C+=hue*rim;
       if(view!=1.)C+=vec3(.17,.29,.33)*smoothstep(.58,1.19,dot(V,vec2(-.65,.83)));
       gl_FragColor=vec4(C,fade*alpha*shade);
     }`});
 const disk=geo(holder,shape,m);disk.renderOrder=13;
 return (mode,alpha,f,share,hue,t,s,div,reading,plate)=>{
   if(plate)u.registered.value=plate.map;
    if(mode===1){
      const {before,after}=f.trace;
      u.beforeRGB.value.set(before[2]/255,before[1]/255,before[0]/255);
      u.afterRGB.value.set(after[2]/255,after[1]/255,after[0]/255)
    }
   u.view.value=mode;u.alpha.value=alpha;u.hue.value.setRGB(...hue);
   u.tick.value=t;u.progress.value=share;u.key.value=s.light;u.divide.value=div
    u.second.value=reading?.inner??0;
    u.restriction.value=reading?.kind==='language'?(reading.blocked?2:1):0;
 }
}
export function operator(parent){
 const rig=group(parent),overlay=new T.Scene(),holder=group(overlay);
 const opticalPair=comparator(),pane=glass(holder),guide=dial(holder,aqua,120),pin=halos(rig,12,true),wire=fibres(rig,12,25,true);
 const mount=v(...eye);mount.z+=.044;
 const pt=v(),power=v(),z=v();
 // Separate the experimental score display from the chassis during the pullback.
 const top=v(-.32,1.973,-.41),letter=v(-.52,2.055,-.411);
 // Composite the optical readout after depth of field. Processing the readout
 // as if it were seawater would blur the measured sample and distort the colours.
 let appearance=0,stamp='',zoom=0;
 const target=v(),depth=v();
 function composite(renderer,camera){
   if(!rig.visible)return;
   const auto=renderer.autoClear;
   try{
     renderer.autoClear=false;renderer.clearDepth();renderer.render(overlay,camera);
     return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
   }finally{renderer.autoClear=auto}
 }
 function draw(ctx){
   const {p,api,o,t,mark,pick,settings:s,camera,compact,motion,dt}=ctx;
   rig.visible=p>22.77;
   if(!rig.visible){appearance=0;stamp='';zoom=0;return}
   const {f,r,s:message,a,outcome,pic,start,end,next,confidence,answer,winner,withheld}=evidence(ctx);
   const ending=ctx.afterword;
   const review=p>=23.52,which=review?o.review:ending?2:outcome==='image'?0:outcome==='advisory'?1:-1;
   const reading=review&&o.recheck?inLens(ctx):null;
   const item=reading??[f,r,message][which];
   const goal=reading?1:0;
   zoom=motion?Math.min(1,Math.max(0,zoom+Math.sign(goal-zoom)*Math.min(Math.abs(goal-zoom),dt*1.98))):goal;
   const focus=ease(0,1,zoom)*ease(23.51,23.98,p);
   const id=(review?'review'+which:[a?.language.status,a?.language.intent,outcome,withheld].join('/'));
   if(stamp!==id){stamp=id;if(!reading)appearance=0}
   appearance=motion?Math.min(1,appearance+dt*2.32):1;
   const show=ease(0,1,appearance);
   const lift=review?ease(23.51,23.98,p):0;
   const gate=review?ease(23.53,23.82,p):(1-ease(23.18,23.51,p));
   const available=!!ending||(review?!!item:!!a||withheld);
   const alpha=available?gate*show:0;
   if(alpha<.002){rig.visible=false;return}
   let style=0,progress=0,hue=aqua,caption='',value='',tip='';
   if(ending&&!reading){
     style=ending.pair?5:ending.held?3:ending.ratio!=null?2:0;
     progress=ending.ratio??0;
     hue=ending.held?ink.red:ending.ratio!=null?copper:aqua;
     ({caption,value,tip}=ending)
   }else if(reading?.kind==='turn'){
     style=4;hue=copper;progress=reading.outer;
     caption=reading.step?fixed(reading.active.raw[0]*100,2)+' cm':names[o.recheck.classIndex];
     value=names[reading.winner];tip=reading.answer?'Recorded input':'Edited input'
   }else if(reading?.kind==='language'){
     style=4;hue=reading.blocked?ink.red:aqua;progress=reading.outer;
     caption='Rule';value=reading.blocked?'Refused':'Review only';tip='Row '+reading.id
   }else if(which===0){
     style=1;caption=pic;value=compact?plus(end-start,2)+' dB':fixed(start,2)+' → '+fixed(end,2)+' dB';tip='Pixel  ·  In  /  Out'
   }else if(which===1){
     style=2;caption=next;value=confidence;progress=r.probabilities[winner];
     tip=r.actual?'Record '+o.index:'Edited input';hue=copper
   }else if(which===2){
     style=message.decision.rule_label==='reject'?3:2;
     caption='BoW · '+message.predicted.replace('_',' ');value=answer;
     progress=message.models.BoW.scores[message.predicted];
     tip='Rule · '+message.decision.status;hue=style===3?ink.red:ink.violet
   }else if(withheld&&!a){
     style=3;hue=ink.red;caption='Withheld';value='No action'
   }else if(a?.confirmation_required){
     hue=copper;caption='Waiting';value='Confirm first'
   }else if(a?.language.status==='accepted'){
     caption='Read only';value='See result'
   }else{
     style=3;hue=ink.red;caption=a?.language.status==='cancelled'?'Cancelled':'Refused';value='No action'
   }
   pt.copy(mount);
   power.copy(camera.position).sub(mount).normalize();
   pt.addScaledVector(power,.14+show*.323);
   pt.lerp(which===2?letter:top,lift);
   // On the review only, raise the plate just enough to keep glass and rover separate.
   if(review&&which===0){pt.y+=.085*lift;pt.x-=.04*lift}
   let radius=mix(which===0?.793:.663,which===0?1.108:.938,lift)*(.76+.24*show);
   if(focus>0){
     // Travel from the rover's own optical mount into a readable viewing plane.
     // Solve for a diameter in screen pixels, retaining the true projection.
     const {width:w,height:h}=ctx;
     const rpx=Math.min(w*(compact?.263:.154),h*(compact?.119:.206));
     const ypx=rpx+Math.max(compact?(h>724?103:63):69,h*(compact?.115:.116));
     depth.copy(pt).applyMatrix4(camera.matrixWorldInverse);
     target.copy(pt).project(camera);
     target.x=compact?0:Math.min(.48,Math.max(.24,target.x));
     target.y=1-2*ypx/h;
     target.unproject(camera);
     pt.lerp(target,focus);
     radius=mix(radius,2*depth.z*-1*rpx/(camera.projectionMatrix.elements[5]*h),focus);
   }
   if(style===5&&compact&&ctx.height>710){
     // Use the headroom above the optical mount on a portrait display.
     // Leave the rover's silhouette and the navigation bar clear.
     pt.addScaledVector(v(0,1,0).applyQuaternion(camera.quaternion),.25*radius*lift);
     radius*=1+.24*lift
   }
   holder.position.copy(pt);
   holder.quaternion.copy(camera.quaternion);
   holder.rotateY((-.138+.062*Math.sin(t*.51)+.25*(1-show))*(1-focus));
   holder.rotateX(.066*(1-focus));
   holder.scale.setScalar(radius);
   guide(z,1.052,alpha*.79,0,0,t*.063,hue);
   const plate=style===5?opticalPair(ending.pair):null;
   ctx.resultPlate=plate?.view??null;
   pane(style,alpha,f,progress,hue,t,s,reading?.divide??.5,reading,plate);
   if(reading)ctx.returnLens={kind:reading.kind,outer:reading.outer,inner:reading.inner,
     probe:reading.kind==='pair'?[f.trace.x,f.trace.y]:undefined,wipe:reading.divide,
     front:reading.active?.raw[0],row:reading.id??reading.original?.record_index??f?.id,
     eligible:reading.kind==='language'?!reading.blocked:undefined,scale:focus,motor_output:false};
   pin.start();wire.start();
   if(which!==2){
     const endFrom=which===0?mount:v(0,1.15,-1.25);
     const startRing=v().copy(mount).lerp(endFrom,lift);
     const span=mix(.45,which===0?.458:.198,lift);
     for(let i=0;i<12;i++){
        const a=TAU*i/12,c=Math.cos(a),d=Math.sin(a);
        const from=v(span*c,span*d,0).applyAxisAngle(v(1,0,0),-lift*.5*Math.PI*(which===0?0:1)).add(startRing);
        const into=v(c,d,-.012).multiplyScalar(radius).applyQuaternion(holder.quaternion).add(pt);
        wire.arc(from,into,v(c*.055,lift*.147+.057*d,0),hue,.0034,.53,.35,.775*i);
        pin.halo(from,.236,hue,.34)
     }
     wire.draw(t,alpha,t*.3*s.path,false,s.light);pin.show(alpha)
   }else{wire.show(0);pin.show(0)}
   if(alpha>.72){
     const cycle=reading||(review&&ending);
     const tap=cycle?{kind:'review',value:(which+1)%3}:which>=0?{kind:'jump',value:returnAt[which]}:{};
     const gold=which===1||style===3||!item;
     if(cycle)pick(holder,z,.93,'review',(which+1)%3,'Compare the next study');
     else if(which>=0)pick(holder,z,.83,'jump',returnAt[which],'Revisit '+(which===0?'image':which===1?'prediction':'request'));
     if(style===5){
       // The two strips carry their own labels. Keep the comparison unobstructed.
     }else if(style===1){
       mark(holder,v(0,.694,.15),'image-name',tip,'',{priority:9,small:true,...tap});
       mark(holder,v(0,-.68,.15),'operator',value,'',{priority:9,...tap})
     }else{
       mark(holder,v(0,0,.17),'operator',caption,value,{priority:10,active:gold,...tap});
       if(tip&&!compact&&!reading)mark(holder,v(0,1.12,0),'subtitle',tip,'',{priority:3,small:true,dy:-9,...tap});
     }
   }
 }
 return {draw,composite}
}
