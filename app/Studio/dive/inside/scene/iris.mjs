/* Art direction for the prologue and return. A concept lens, not a schematic
   of a particular camera. The preview inside it uses the current experiment.
   None of the machining, illumination or motion is a scientific measurement. */
import {T,TAU,v,group,geo,ease,mix,uniforms} from './optical.mjs';
import {box,solid,disk,ring,join,metal,paint,glow,rand} from '../../shapes.mjs';

function turned(holder,material,row,segments=112){
 // Profiles in (radius, axial position) give the metal pieces bevelled shoulders.
 const points=row.map(a=>new T.Vector2(...a));
 const m=geo(holder,new T.LatheGeometry(points,segments),material);
 m.rotation.x=Math.PI/2;
 return m
}
function finishes(){
 const coat=(hex,rough=.37,metalness=.78)=>metal(hex,rough,metalness,{side:T.DoubleSide});
 return {
   blue:coat(0x183941),black:coat(0x081618,.36,.64),brass:coat(0xd99147,.32,.74),
   steel:coat(0x92b0ad,.23,.89),indigo:coat(0x245b66,.29,.65),
   jade:solid(0xa0ffe6,{fog:false}),honey:solid(0xffd38e,{fog:false})
 }
}
function scratches(g,m,r,z,div,amplitude,depth,thick=.005){
 for(let j=0;j<div;j++){
    const theta=TAU*j/div;
    const b=box(g,m,Math.cos(theta)*r,Math.sin(theta)*r,z,amplitude,thick,depth);
    b.rotation.z=theta
 }
}
function bezel(g,m,r,d,trim=false,n=152){
 const narrow=.008;
 const thickness=trim?.052:.041;
 const inside=r-thickness;
 turned(g,m.black,[[inside,-d],[r-.012,-d],[r,-d+.013],[r,d-.014],[r-.011,d],
          [inside+.011,d],[inside,d-.008],[inside,-d]]);
 turned(g,m.blue,[[r-.005,-d+.015],[r+.002,-d+.022],[r+.002,d-.02],[r-.008,d-.012]]);
 ring(g,trim?m.brass:m.steel,0,0,d-.008,r-.003,.006,'z',112);
 ring(g,m.steel,0,0,-d+.004,r-.008,.004,'z',112);
 ring(g,trim?m.jade:m.brass,0,0,d+.001,inside+.006,.003,'z',112);
 scratches(g,trim?m.indigo:m.blue,r+.004,.002,n,.011,Math.max(narrow,2*d-.058),.009);
 for(let j=0;j<8;j++){
   const a=TAU*j/8;
   const fast=disk(g,m.steel,(r-.024)*Math.cos(a),(r-.024)*Math.sin(a),d+.002,.009,.005,'z',6);
   fast.rotation.y=a;
   disk(g,m.black,fast.position.x,fast.position.y,d+.005,.005,.002,'z',6);
 }
}
function type(g,m,r,z){
 const tex=paint(1024,1024,(c,w,h)=>{
   c.translate(w/2,h/2);c.textAlign='center';c.textBaseline='middle';
   c.font='600 19px monospace';c.fillStyle='#ddeaddee';
   for(const [words,start] of [['E V I D E N C E   A I',-.39],['I N S P E C T I O N',Math.PI-.37]]){
     c.save();c.rotate(start);
     for(let letter of words){c.fillText(letter,0,-470);c.rotate(.039)}
     c.restore()
   }
   for(let j=0;j<180;j++){
     c.rotate(TAU/180);
     if(Math.abs(Math.sin(TAU*(j+1)/180))<.48)continue;
     c.fillStyle=j%5?'#b8c7c4a1':'#ddaa6a';
     c.fillRect(-1.4,-482,j%5?1.8:3.2,j%5?10:22)
   }
 });
 geo(g,new T.PlaneGeometry(2*r,2*r),solid(0xffffff,{map:tex,transparent:true,depthWrite:false}),0,0,z)
}
function meniscus(g,r,d,z,seed){
 const u=uniforms({time:0,seed,light:1,r});
 const glass=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`varying vec3 n,e,pt;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      n=normalize(normalMatrix*normal);e=-(modelViewMatrix*vec4(position,1.)).xyz;
      pt=position;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
  fragmentShader:`uniform float time,seed,light,r;varying vec3 n,e,pt;
   float stripe(float q,float s){return exp(-pow(abs(q)*s,2.));}
   void main(){
      vec3 V=normalize(e),N=normalize(n);
      float fres=pow(1.-abs(dot(V,N)),2.7);
      vec3 ray=reflect(-V,N);
      vec2 q=pt.xy/r;float radius=length(q);
      float angle=atan(q.y,q.x);
      float arc=length(q+vec2(.04,.29+.02*seed)+.088*V.xy);
      float lamp=stripe(arc-1.02,8.)*smoothstep(.05,.6,q.y)*(.52+.34*sin(angle*9.+.16*time+seed));
      float softbox=stripe(ray.y-.53,4.)*stripe(ray.x+.23,1.)*smoothstep(.29,.66,radius);
      float sun=stripe(length(ray-vec3(-.36,.79,-.42)),10.);
      float line=stripe(abs(ray.y)-.67,52.)*smoothstep(.25,.98,radius);
      float shell=stripe(radius-.93,14.);
      vec3 spectrum=.46+.43*cos(vec3(0.,2.15,4.23)+11.*radius+seed*.8+1.15*sin(4.*angle+.12*time));
      vec3 colour=vec3(.005,.085,.091)+spectrum*vec3(.064,.15,.29)*(.23+.67*radius);
      colour+=vec3(.41,.84,.89)*(softbox*.28+shell*.29+lamp*.37+sun+line*.57);
      colour+=vec3(.15,.66,.57)*fres;
      float flare=stripe(radius-.81,39.)*(.5+.5*sin(angle*7.6-.35*time));
      float arc2=stripe(length(q-vec2(.02,.135))-.96,29.);
      colour+=vec3(.92,.66,.28)*(flare*.26+arc2*.31);
      colour+=vec3(.51,.8,1.)*stripe(length(q-vec2(-.29,.42)),10.);
      float a=clamp( .19+.24*radius+.4*shell+.23*flare+.84*fres+.5*softbox+.79*sun+.27*line+.31*lamp,.1,.98);
      gl_FragColor=vec4(colour*light,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
   }`});
 const ball=geo(g,new T.SphereGeometry(r,72,42),glass,0,0,z);
 ball.scale.z=d/r;
 return u
}
function diaphragm(g,M){
 const blades=group(g);
 // Overlapping swept segments, each on its own pivot.
 const shape=new T.Shape();
 shape.moveTo(.46,-.065);shape.quadraticCurveTo(.02,-.254,-.133,-.083);
 shape.quadraticCurveTo(.208,-.078,.362,.179);shape.lineTo(.46,-.065);
 const q=new T.ExtrudeGeometry(shape,{steps:1,depth:.003,bevelEnabled:true,bevelSegments:2,bevelSize:.0009,bevelThickness:.001});
 const leaves=[];
 for(let i=0;i<9;i++){
    const a=i*TAU/9,b=group(blades);b.rotation.z=a;
    const pivot=group(b,.38,0,.0018*i);
    geo(pivot,q,i%2?M.indigo:M.blue,-.38);
    disk(pivot,M.brass,0,0,.006,.014,.009,'z',16);
    leaves.push(pivot)
 }
 return n=>leaves.forEach(pivot=>pivot.rotation.z=-.06-.77*n)
}
export function mechanism(parent){
 const M=finishes(),axis=group(parent,0,.32,1.853);
 const lenses=[],rows=[];
 function part(distance){
    const g=group(axis);
    rows.push({g,distance});
    return g
 }
 let back=part(.17);
 bezel(back,M,.512,.068,false,144);
 ring(back,M.brass,0,0,.067,.594-.117,.008,'z',112);
 lenses.push(meniscus(back,.47,.111,0,2));
 join(back);
 let centre=part(.518);
 bezel(centre,M,.481,.049,true);
 const shutter=group(centre,0,0,0);
 for(let i=0;i<3;i++)ring(centre,i===1?M.brass:M.steel,0,0,.042-i*.028,.431-i*.007,.004,'z',96);
 join(centre);
 const iris=diaphragm(shutter,M);
 let focus=part(.824);
 ring(focus,M.steel,0,0,0,.413,.014,'z',128);
 ring(focus,M.jade,0,0,.011,.402,.004,'z',108);
 lenses.push(meniscus(focus,.411,.129,0,5));
 join(focus);
 let middle=part(1.109);
 turned(middle,M.brass,[[.404,-.016],[.43,-.016],[.44,-.011],[.44,.012],[.429,.019],[.404,.019],[.404,-.016]]);
 ring(middle,M.black,0,0,.019,.423,.006,'z',112);
 ring(middle,M.jade,0,0,.019,.414,.0016,'z',112);
 scratches(middle,M.steel,.446,.007,54,.018,.018,.007);
 join(middle);
 let front=part(1.392);
 bezel(front,M,.512,.071,true,144);
 turned(front,M.black,[[.46,.042],[.437,.088],[.411,.088],[.394,.068],[.394,.022],[.451,.014]]);
 ring(front,M.brass,0,0,.076,.46,.004,'z',128);
 ring(front,M.steel,0,0,.084,.414,.004,'z',108);
 type(front,M,.485,.091);
 lenses.push(meniscus(front,.406,.113,.036,8));
 join(front);
 // Narrow shafts connect the optical axis as the cutaway closes.
 const guide=group(axis);
 for(let j=0;j<6;j++){
    const a=(j+.13)*TAU/6,r=j%3?.411:.45;
    disk(guide,j%3?M.jade:M.honey,r*Math.cos(a),r*Math.sin(a),.695,.0009,1.39,'z',4)
 }
 join(guide);
 return (ctx)=>{
   const {p,t,settings:s}=ctx;
   const q=(1-ease(.052,.446,p))*s.optic;
   axis.visible=q>.018;
   if(!axis.visible)return;
   axis.rotation.z=.061*Math.sin(t*.39)+.58*(1-q);
   guide.scale.z=q;
   for(let {g,distance} of rows){
      g.position.z=q*distance;
      g.scale.setScalar(ease(.006,.25,q));
      g.rotation.z=(q-.28)*distance*.6
   }
   for(let g of lenses){g.time.value=t;g.light.value=s.light}
   iris((1-ease(.002,.34,p))*.24+ease(0,.34,p)+.036*Math.sin(t*.82))
 }
}

// The camera enters a separate, watertight length of the same lens barrel.
// Its depth buffer stays independent of the two distant world spaces.
// The moving rear element hands the viewer to the measured plane only
// after both projected images meet. No effect is applied at any data stop.
// Only the story shutter is opaque. The lab can deliberately cut a
// transparent hole through the same material to show a measured image.
export const shutterAmount=(p,seam=0)=>p>22?
   ease(22.488,22.655,p)*(1-ease(22.822,22.943,p))*(1-seam*(1-ease(22.691,22.748,p))):
   ease(1.172,1.446,p)*(1-ease(1.674,1.923,p));
export function passage(renderer){
 const root=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.018,28);
 const tube=group(root),M=finishes(),rnd=rand(612);
 const light=new T.PointLight(0x99e9ff,1.63,5,1.5);
 root.add(light,new T.HemisphereLight(0x89c9f8,0x253659,.55));
 const back=new T.PointLight(0xffbe7d,1.3,4,1.5);root.add(back);
 const u=uniforms({clock:0,step0:0,level:1});
 const groove=new T.ShaderMaterial({side:T.BackSide,uniforms:u,
   vertexShader:`varying vec3 at;void main(){
      vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;
      gl_Position=projectionMatrix*viewMatrix*w;
   }`,
   fragmentShader:`varying vec3 at;uniform float clock,step0,level;
    void main(){
       float a=atan(at.y,at.x),d=cameraPosition.z-at.z;
       float turn=a*.95492965+.03*cos(at.z*6.)-.27*step0;
       float k=.05+pow(.5+.5*cos(6.28318*turn),7.);
       float r=.5+.5*cos(at.z*90.);
       float row=pow(.5+.5*cos(a*127.),6.);
       float face=abs(sin(at.z*5.));
       float seam=pow(1.-face,5.);
       float shine=exp(-abs(d-.83)*1.36);
       vec3 metalTone=mix(vec3(.28,.58,.61),vec3(.89,.48,.23),smoothstep(.16,.97,cos(a*3.+clock*.25)));
       vec3 colour=vec3(.005,.018,.03)+metalTone*k*(.07+.23*row+.51*pow(r,3.))*shine;
       colour+=vec3(.14,.24,.26)*seam;
       colour+=vec3(.036,.14,.18)*pow(.5+.5*cos(at.z*261.),6.)*shine;
       gl_FragColor=vec4(colour*level,1.);
    }`
 });
 const wall=disk(tube,groove,0,0,.04,1.05,8,'z',112,1.05,true);
 // The inner knurled rings occlude much of the procedural barrel.
 wall.userData.loose=true;wall.renderOrder=40;
 for(let j=0;j<10;j++){
   const z=1.62-.534*j;
   const inside=j===0?.685:j===8?.847:.89+.053*Math.cos(j*1.6);
   turned(tube,j%2?M.black:M.blue,[[1.08,z-.125],[inside+.046,z-.027],[inside,z-.008],[inside,z+.035],
                      [inside+.019,z+.045],[1.074,z+.077]]);
   ring(tube,j%2?M.indigo:M.brass,0,0,z+.026,inside+.004,.012,'z',124);
   ring(tube,M.steel,0,0,z+.046,inside+.027,.004,'z',124);
   ring(tube,j%3?M.jade:M.honey,0,0,z+.052,inside+.036,.0034,'z',132);
   for(let k=0;k<5;k++){
      const len=(.042+.018*rnd())*TAU;
      const b=ring(tube,j%3?M.honey:M.jade,0,0,z+.044,inside+.083,.011,'z',23,len);
      b.rotation.z=TAU*(k/5+.19*j);
   }
   if(j%2===0)scratches(tube,M.steel,inside+.067,z+.069,128,.044,.012,.0065);
 }
 join(tube);
 const plane=group(root,0,0,-3.05);
 const projector=uniforms({image:null,imageOn:0,opening:0,level:1,tick:0,windowOn:0});
 const film=geo(plane,new T.PlaneGeometry(3.2,1.8),new T.ShaderMaterial({
     uniforms:projector,
     vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`uniform sampler2D image;uniform float opening,level,tick,imageOn,windowOn;varying vec2 q;
     void main(){
       vec2 p=(q-.5)*vec2(1.7777778,1.)*2.;
       float r=length(p),stop=.14+2.04*opening;
       // For r <= stop the blade test is identically zero, since r0 <= r.
       // Avoid evaluating the sky and iris over a fully exposed photograph.
       vec3 col=texture2D(image,q).rgb;
       if(imageOn>.5&&r<=stop){
         gl_FragColor=vec4(col*level,1.-windowOn);return;
       }
       float a=atan(p.y,p.x);
       float angle=fract((a-.37*opening)*1.43239449-.28*r);
       float r0=r*cos((angle-.5)*.69813);
       float iris=smoothstep(stop,stop+.012,r0);
       float edge=exp(-abs(angle-.051)*92.);
       vec3 blade=vec3(.044,.155,.168)*(.29+.98*angle+.51*edge)*(.66+.42*cos(a+.9));
       blade+=vec3(.72,.47,.26)*exp(-abs(r0-stop)*85.);
       blade+=vec3(.28,.59,.62)*exp(-abs(r-.84)*41.);
       if(imageOn<.5){
       vec3 sky=vec3(.018,.197,.233)+vec3(.059,.38,.35)*pow(.5+.5*sin(a*13.+r+tick*.31),4.)*(1.13-r*.5);
       sky*=.35+.5*smoothstep(.03,.83,r);
       sky+=vec3(.056,.132,.179)*exp(-6.*length(p-vec2(-.22,.163)));
       sky+=vec3(.46,.74,.73)*exp(-abs(r-.223)*106.)*.73;
       sky+=vec3(.49,.347,.234)*exp(-abs(r-.487)*94.)*.44;
       sky+=vec3(.134,.38,.48)*pow(clamp(.5+.5*cos(19.*r+7.*a+.18*tick),0.,1.),24.)*.22;
       col=sky;
       }
       col=mix(col,blade,iris);
       gl_FragColor=vec4(col*level,mix(1.,iris,windowOn));
     }`
 }));
 const seeds=group(root);
 for(let j=0;j<29;j++){
   const a=TAU*j/29;
   const x=.836*Math.cos(a),y=.836*Math.sin(a);
   glow(seeds,x,y,1.49-rnd()*4.78,.41+rnd()*.22,j%4?0x26bfa9:0xff9348,.35)
 }
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:true,stencilBuffer:false});
 const final=new T.Scene(),cam2=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const finalU=uniforms({from:target.texture,amount:0,flare:0,reveal:0,mid:new T.Vector2(),ratio:1});
 const lift=geo(final,new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,
    depthTest:false,uniforms:finalU,
    vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D from;uniform float amount,flare,ratio,reveal;uniform vec2 mid;varying vec2 q;
     void main(){
       vec2 p=q-mid;p.x*=ratio;
       float r=length(p);
       vec4 sample0=texture2D(from,q);
       vec3 colour=sample0.rgb;
       colour+=vec3(.33,.71,.62)*flare*exp(-2.7*r);
       float mask=1.-smoothstep(amount*1.91-.22,amount*1.91+.06,r);
       float alpha=amount*mix(1.,mask,1.-smoothstep(.5,.94,amount));
       gl_FragColor=vec4(colour,alpha*mix(1.,sample0.a,reveal));
     }`
 }));
 let current=null,tex=null;
 return (ctx,dim,cx,cy)=>{
   const {api,p,t,settings:s,compact}=ctx;
   const out=p>22;
   const q=out?1-ease(22.37,22.96,p):ease(1.145,1.938,p);
   const amount=shutterAmount(p,ctx.seam);
   if(amount<.001)return null;
   const image=api.ready('frame')?.images[0]||null;
   if(!out&&image&&current!==image){
     if(tex)tex.dispose();current=image;
     tex=new T.Texture(image);tex.needsUpdate=true;projector.image.value=tex
   }
   projector.imageOn.value=out||!image?0:1;
   projector.level.value=mix(.72,1,ease(.39,.87,q));
   projector.tick.value=t;
   // In the mounted lab the main camera already sees the actual comparison.
   // Cut a hole in the shutter instead of fading a second photograph over it.
   const portal=!!ctx.path?.exterior;
   projector.opening.value=out?.055+.255*ease(.04,.972,q):portal?ease(.47,.865,q):ease(.19,.89,q);
   projector.windowOn.value=portal?ease(.526,.605,q):0;
   finalU.reveal.value=portal?1:0;
   u.clock.value=t;u.step0.value=q;u.level.value=s.light;
   const w=dim.x,h=dim.y,aspect=w/h;
   const maxSize=Math.min(1,1470/w,1210/h);
   const ww=Math.max(1,Math.floor(w*maxSize)),hh=Math.max(1,Math.floor(h*maxSize));
   target.setSize(ww,hh);
   const axisX=mix(cx,(compact||out||portal) ? .5 : .692,ease(.23,.45,q)*(1-ease(.61,.91,q)));
   const radius=.092*Math.sin(q*Math.PI);
   camera.position.set(radius*Math.cos(q*7),radius*Math.sin(q*7),mix(3.37,-2.249,q));
   camera.lookAt(0,0,-3.05);
   camera.rotateZ(Math.sin(Math.PI*q)*.2);
   tube.rotation.z=-q*.49;
   camera.fov=compact?77:49;
   camera.setViewOffset(w,h,(.5-axisX)*w,(.5-cy)*h,w,h);
   camera.updateProjectionMatrix();
   // On the way back this is the circular rear face of the camera.
   // Cover the whole barrel so a rectangular stand-in never flashes.
   film.scale.setScalar(out?1.219:mix(1,.285,ease(.47,1,q)));
   light.position.set(.41*Math.cos(q*9.6),.38*Math.sin(q*9.6),camera.position.z-.79);
   back.position.set(-.31,.3,camera.position.z-1.872);
   light.intensity=s.light*1.84;back.intensity=s.light*1.9;
   finalU.mid.value.set(axisX,1-cy);finalU.ratio.value=aspect;
   finalU.amount.value=amount;finalU.flare.value=.143*Math.sin(Math.PI*q);
   const ac=renderer.autoClear;
   renderer.setRenderTarget(target);
   renderer.render(root,camera);
   const calls=renderer.info.render.calls,triangles=renderer.info.render.triangles;
   renderer.setRenderTarget(null);renderer.autoClear=false;
   renderer.render(final,cam2);renderer.autoClear=ac;
   return {calls:calls+1,triangles:triangles+2}
 }
}
