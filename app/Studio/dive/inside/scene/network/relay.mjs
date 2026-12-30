/* Mechanical sections on selected model edges. The sleeve uses precisely
   the quadratic curve used by the fibre renderer and its hit test. */
import {T,geo,group,ease,v,TAU,mix,uniforms,ink,lenses,halos,dial,clamp,optical} from '../optical.mjs';

const bend=(a,b,q)=>a.clone().lerp(b,q);
const axisZ=v(0,0,1);
function turned(profile,n=96){
 return new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),n).rotateX(Math.PI/2)
}
export function relay(root){
 const carriage=group(root),u=uniforms({tint:v(),intensity:1,elapsed:0,alpha:1,key:1,direction:1});
 const housing=new T.ShaderMaterial({transparent:true,uniforms:u,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
 vertexShader:`
 varying vec3 axis,norm,eye;
 void main(){
   vec4 loc=modelViewMatrix*vec4(position,1.);
   axis=position;norm=normalMatrix*normal;eye=-loc.xyz;
   gl_Position=projectionMatrix*loc;
 }`,
 fragmentShader:`
 uniform float elapsed,intensity,alpha,key,direction;
 uniform vec3 tint;
 varying vec3 axis,norm,eye;
 float line(float x,float d){return 1.-smoothstep(d,d+max(fwidth(x),.00001),abs(x));}
 void main(){
   float a=atan(axis.x,axis.y),z=axis.z*direction,r=length(axis.xy);
   vec3 N=normalize(norm),V=normalize(eye),re=reflect(-V,N);
   float lamp=smoothstep(.45,.99,dot(re,normalize(vec3(-.6,.7,.7))))+.61*smoothstep(.77,.998,dot(re,normalize(vec3(.8,.45,-.2))));
   float end=smoothstep(.247,.27,abs(z));
   float collar=1.-smoothstep(.165,.21,r);
   float fins=pow(.5+.5*cos(a*42.),3.);
   float join=line(abs(z)-.305,.006)+line(abs(z)-.271,.004)+line(abs(z)-.232,.002);
   float wall=1.-end;
   float march=.5+.5*cos(47.*z-abs(fract(a*1.91)-.5)*3.1-5.8*elapsed);
   float pulse=intensity*pow(march,3.)*wall;
   vec3 metal=mix(vec3(.1,.155,.2),vec3(.8,.46,.254),.54*fins+.4*join);
   vec3 c=(metal*(.34+lamp)+lamp*.41)*(.24+.76*end)*key;
   c+=tint*(.49*join+wall*(.07+.12*fins+.17*lamp)+pulse*1.1);
   c+=tint*(.1+end*.5)*pow(1.-abs(dot(N,V)),2.);
   float mesh=.22+.29*fins+.45*pulse;
   gl_FragColor=vec4(c,alpha*mix(mesh,.963,end));
 }`});
 const shape=turned([
   [.117,-.408],[.193,-.406],[.225,-.392],[.238,-.365],[.238,-.34],[.26,-.328],[.262,-.302],
   [.281,-.296],[.28,-.269],[.262,-.247],[.201,-.232],[.175,-.199],[.171,0],
   [.175,.199],[.201,.232],[.262,.247],[.28,.269],[.281,.296],[.262,.302],[.26,.328],
   [.238,.34],[.238,.365],[.225,.392],[.193,.406],[.117,.408]
 ]);
 const tube=geo(carriage,shape,housing);tube.renderOrder=7;
 const glass=lenses(carriage,1),glow=halos(carriage,3);
 const marks=[dial(carriage),dial(carriage)];
 function hide(){carriage.visible=false}
 function draw(ctx,x,y,bow,weight,value,mode,unit,edge){
    const {p,o,t,settings:s}=ctx;
    const stage=Math.floor(p),f=p-stage;
    const reverse=mode==='error';
    const amount=ease(.16,.364,f)*(1-ease(.636,.863,f));
    carriage.visible=amount>.002;
    if(!carriage.visible)return;
    const motion=!!o.signal&&value!==0;
    const travel=motion?mix(.218,.782,ease(.212,.789,f)):.5;
    const pct=reverse?1-travel:travel;
    const tangent=y.clone().sub(x).addScaledVector(bow,4.-8.*pct).normalize();
    carriage.position.copy(bend(x,y,pct)).addScaledVector(bow,4*pct*(1-pct));
    carriage.quaternion.setFromUnitVectors(axisZ,tangent);
    const length=x.distanceTo(y),scale=Math.min(1.15,length*.57)*(.36+.64*amount);
    carriage.scale.setScalar(scale);
    const col=reverse?value<0?ink.violet:ink.teal:weight<0?ink.gold:ink.teal;
    const level=value===0?0:Math.min(1,.32+.38*Math.abs(value));
    const active=motion?level:0;
    u.alpha.value=amount;u.elapsed.value=motion?t*s.path+f*3:0;u.direction.value=reverse?-1:1;
    u.tint.value.fromArray(col);u.intensity.value=active;u.key.value=s.light;
    const origin=v();
    glass.start();glow.start();
    glass.lens(origin,.079+.063*level,col,level,active);
    glow.halo(origin,.847,col,level*.31);
    for(let n=0;n<2;n++){
      const end=v(0,0,(n?1:-1)*.333);
      marks[n](end,.371,amount*.81,0,0,(n?-1:1)*(t*.143+p*.75),col);
      glow.halo(end,.641,col,level*.27)
    }
    glass.draw(t,amount,s.light);glow.show(amount);
    ctx.specimen={type:mode,unit,edge,weight,value,travel:pct,pulse:motion,input:o.input,
      origin:x.toArray(),end:y.toArray(),bow:bow.toArray(),point:carriage.position.toArray()}
 }
 return {hide,draw}
}

// Four concentric records. One spindle per archived epoch, all measured
// against the same zero and the same vertical scale. The empty arc in the
// 80-epoch run is intentionally empty. No interpolated scientific samples.
export function histories(root){
 const g=group(root);
 const u=uniforms({alpha:1,light:1,config:1,epoch:1});
 const m=new T.ShaderMaterial({transparent:true,uniforms:u,depthWrite:true,
 vertexShader:`
 attribute vec3 base;
 attribute vec4 reading;
 uniform float config,epoch;
 varying vec4 info;
 varying vec3 eye,facet;
 void main(){
    float selected=1.-step(.1,abs(config-reading.y));
    float isCurrent=selected*(1.-step(.1,abs(epoch-reading.z)));
    vec3 pt=base+vec3(position.x*(.67+.33*selected),reading.x*(position.y+.5)*2.39,position.z);
    vec4 pos=modelViewMatrix*vec4(pt,1.);
    info=vec4(selected,isCurrent,reading.w,position.y+.5);
    facet=normalMatrix*normal;eye=-pos.xyz;
    gl_Position=projectionMatrix*pos;
 }`,fragmentShader:`
 uniform float alpha,light;
 varying vec4 info;
 varying vec3 eye,facet;
 void main(){
   vec3 n=normalize(facet),v=normalize(eye);
   float ray=abs(dot(n,v)),rim=pow(1.-ray,2.);
   float spot=smoothstep(.69,.99,dot(reflect(-v,n),normalize(vec3(.4,.6,.5))));
   vec3 base=mix(vec3(.279,.56,.87),vec3(.18,.96,.739),info.x);
   base=mix(base,vec3(.955,.97,1.),.76*info.z);
   base=mix(base,vec3(1.,.62,.22),info.y);
   vec3 colour=base*(.132+ray*.44+rim*.21+smoothstep(.92,.999,info.w)*.412)+vec3(.66,.74,.88)*spot*.52;
   gl_FragColor=vec4(colour*light,alpha*(.65+.33*info.x));
 }`});
 const array=optical(g,new T.CylinderGeometry(.032,.037,1,12),m,400,{base:3,reading:4});
 const circles=Array.from({length:4},()=>dial(g));
 const glass=lenses(g,6),glow=halos(g,6);
 const schedule=[1.45,2.02,2.57,3.12];
 let seen,rows,markers,tallest=1;
 return ctx=>{
   const {api,t,p,o,settings:s}=ctx;
   const alpha=ease(15.181,15.424,p)*(1-ease(15.674,15.91,p));
   const capture=api.ready('history');
   g.visible=!!capture&&alpha>.001;
   if(!g.visible)return;
   if(seen!==capture){
      seen=capture;
      tallest=Math.max(...capture.runs.flatMap(r=>r.states.map(s=>s.validation.loss)));
      array.start();
      rows=capture.runs.map((run,k)=>run.states.map(r=>{
        const phi=(r.epoch-1)*TAU/100-.318;
        const x=v(Math.sin(phi)*schedule[k],0,Math.cos(phi)*schedule[k]);
        array.add(x,[r.validation.loss/tallest,k,r.epoch,Number(r.epoch===run.best)]);
        return x.clone().add(v(0,r.validation.loss/tallest*2.39,0))
      }));
      markers=rows.map((pts,k)=>pts[capture.runs[k].best-1])
   }
   g.position.set(0,-.335,-.078);
   g.rotation.set(.033,.72+(p-15.5)*1.73,.019);
   g.scale.setScalar(.756+.169*alpha);
   u.light.value=s.light;u.epoch.value=o.epoch;u.config.value=o.architecture;
   array.show(alpha);glass.start();glow.start();
   for(let k=0;k<4;k++){
     const hot=k===o.architecture,tip=markers[k],tint=hot?ink.teal:ink.blue;
     circles[k](v(0,-.061,0),schedule[k],alpha*(hot?.68:.312),0,-Math.PI*.5,.318,tint);
     glass.lens(tip,.057,ink.white,.83,.92,k);
     glow.halo(tip,.61,ink.white,hot?.56:.163)
   }
   const pos=rows[o.architecture][o.epoch-1];
   glass.lens(pos,.093,ink.gold,1,1);glow.halo(pos,.99,ink.gold,.76);
   glass.draw(t,alpha,s.light);glow.show(alpha);
   const selected=capture.runs[o.architecture];
   ctx.specimen={type:'epochs',lengths:rows.map(k=>k.length),best:capture.runs.map(r=>r.best),
      config:o.architecture,epoch:o.epoch,loss:selected.states[o.epoch-1].validation.loss,tallest}
 }
}
