/* A travelling exhibit around each measured specimen. All tolerances and
   changes of scale here describe the instrument, never an experiment. */
import {T,geo,group,v,rand,uniforms,mix,clamp,ease,TAU} from './optical.mjs';
import {paint} from '../../shapes.mjs';
import {stock} from './image/stock.mjs';
import {chosen} from '../data/request.mjs';
import {course} from '../core/route.mjs';

const quartz=[.15,.69,.72],bronze=[.94,.48,.21],ink=[.13,.23,.32],nickel=[.55,.75,.78],plum=[.62,.42,.87];
// Static fixtures are concatenated once. One draw for the entire engraved
// housing, including facets, ribs, holes, contacts, fins and polished edges.
function metalwork(parent){
 const pts=[],normals=[],colour=[],faces=[],finish=[];
 const add=(g,m,c,shine=0)=>{
   const s=g.attributes.position.count,b=pts.length/3;
   g.applyMatrix4(m);
   const p=g.attributes.position.array,n=g.attributes.normal.array,f=g.index?.array;
   for(let i=0;i<s;i++){
     const j=i*3;
     pts.push(p[j],p[j+1],p[j+2]);normals.push(n[j],n[j+1],n[j+2]);colour.push(...c);finish.push(shine)
   }
   if(f)for(let k=0;k<f.length;k++)faces.push(f[k]+b);else for(let i=0;i<s;i++)faces.push(i+b);
   g.dispose()
 };
 const temp=new T.Object3D();
 const matrix=(x,y,z,a,b,c)=>{temp.position.set(x,y,z);temp.rotation.set(a,b,c,'ZYX');temp.updateMatrix();return temp.matrix};
 const band=(r,w,z,h,c,shine=0,count=112,a=0,theta=TAU)=>{
   const shape=new T.LatheGeometry([new T.Vector2(r-w/2,-h/2),new T.Vector2(r+w/2,-h/2),
    new T.Vector2(r+w/2,h/2-.002),new T.Vector2(r+w/2-.002,h/2),
    new T.Vector2(r-w/2+.002,h/2),new T.Vector2(r-w/2,h/2-.002),new T.Vector2(r-w/2,-h/2)],count,a,theta);
   add(shape,matrix(0,0,z,Math.PI/2,0,0),c,shine)
 };
 const block=(a,r,z,w,h,d,c,shine=0,lean=0,skew=0,offset=0)=>{
   add(new T.BoxGeometry(w,h,d),matrix(-Math.sin(a)*r+Math.cos(a)*offset,Math.cos(a)*r+Math.sin(a)*offset,z,lean,0,a+skew),c,shine)
 };
 const stud=(a,r,z,w,c,shine=0,offset=0)=>{
    add(new T.CylinderGeometry(w,w*1.18,.005,8),matrix(-Math.sin(a)*r+Math.cos(a)*offset,Math.cos(a)*r+Math.sin(a)*offset,z,Math.PI/2,0,a),c,shine)
 };
 const cable=(seq,thick,c,shine=0)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(seq),16,thick,5,false),new T.Matrix4(),c,shine);
 function build(){
   const g=new T.BufferGeometry();g.setIndex(faces);
   for(const [name,count,data] of [['position',3,pts],['normal',3,normals],['pigment',3,colour],['emit',1,finish]])g.setAttribute(name,new T.Float32BufferAttribute(data,count));
   const u=uniforms({tick:0,power:1,hue:v(1,1,1),aim:new T.Vector2(),screen:new T.Vector2(1,1),quiet:.9});
   const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.FrontSide,
     vertexShader:`
      attribute vec3 pigment;attribute float emit;varying vec3 n,ray,c,local;varying float led;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p; n=normalMatrix*normal;ray=-p.xyz;
        c=pigment;led=emit;local=position;
      }`,
     fragmentShader:`
      varying vec3 n,ray,c,local;varying float led;
      uniform float tick,power,quiet;uniform vec3 hue;uniform vec2 screen,aim;
      void main(){
        vec3 N=normalize(n),V=normalize(ray);
        vec3 L=normalize(vec3(.45*sin(tick),.83,.46));
        float rake=max(0.,dot(N,L));
        vec3 R=reflect(-V,N);
        float beam=pow(max(0.,dot(R,L)),35.);
        float fresnel=pow(clamp(1.-abs(dot(N,V)),0.,1.),3.);
        float strip=pow(1.-abs(sin(R.x*4.+R.y*1.5+.51*tick)),9.);
        float a=atan(local.x,local.y);
        float wash=.14+.86*pow(abs(cos(2.*a-tick*.32)),8.);
        float glint=step(.992,cos(5000.*length(local.xy)));
        float radial=smoothstep(.16,.41,length(local.xy));
        float metal=.09+.19*rake+.39*fresnel+strip*.3+beam*.54+glint*.027;
        vec3 base=mix(vec3(.012,.025,.048),c*(.46+.31*hue)*metal,.65+.34*wash);
        vec3 outColour=base*1.72+led*c*(.66+.58*wash)+.16*beam+.32*strip*c*fresnel;
        vec2 q=gl_FragCoord.xy/screen;
        float dark=.51+.49*exp(-3.*dot(q-aim,q-aim));
        float fade=smoothstep(0.,.188,q.y)*smoothstep(0.,.16,1.-q.y);
        gl_FragColor=vec4(outColour,dark*(.51+.49*fade)*power*(.24+.76*radial)*quiet);
      }`});
   const mesh=geo(parent,g,m);mesh.name='Instrument housing';mesh.renderOrder=-944;
   return {mesh,u}
 }
 return {block,band,stud,cable,build}
}
function opticalGate(b){
 const {band,block,stud}=b;
 band(.442,.11,-.044,.14,ink);band(.398,.017,.029,.014,nickel);
 band(.387,.007,.031,.012,bronze,.17);
 for(let n=0;n<6;n++)band(.416+n*.012,.009,.037,.02,n%2?ink:quartz);
 for(let i=0;i<72;i++){
   const a=TAU*i/72;
   block(a,.405,.046,.011,.027,.005,nickel,i%6===0?.42:.04);
   block(a,.489,.066,.029,.118,.043,i%6?ink:nickel,.01,.22,.085);
   if(i%4===0)stud(a,.465,.094,.006,bronze,.18)
 }
 for(let i=0;i<9;i++){
   const a=i*TAU/9;
   band(.355,.045,-.032,.019,ink,.02,16,a,.649);
   band(.332,.006,-.029,.014,i%3===0?bronze:quartz,.56,16,a,.628);
   block(a,.356,-.022,.017,.044,.015,nickel,.05,.1,.14)
 }
}
function induction(b){
 const {block,band,cable,stud}=b;
 // A cutaway of the test fixture around the graph. Only the separate
 // core draws neurons, edges and weights. No decoration encodes a weight.
 band(.426,.194,-.053,.081,ink);
 for(let i=0;i<6;i++)band(.331+i*.009,.003,-.004,.016,i%3?bronze:nickel,i%3?.14:.32);
 for(let s=0;s<8;s++){
   const a=s*TAU/8;
   band(.472,.14,.01,.064,ink,.01,19,a,.74);
   band(.408,.009,.038,.014,nickel,.12,19,a,.74);
   band(.48,.11,.048,.02,[.1,.16,.23],0,19,a+.03,.68);
   for(let k=0;k<12;k++){
      const phi=a+.079+.052*k;
      const point=(r,z,off=0)=>v(Math.sin(phi+off)*r,-Math.cos(phi+off)*r,z);
      cable([point(.413,.035),point(.422,.081),point(.448,.094),point(.537,.087),point(.552,.046),point(.563,-.054)],.0062,k%4?[.62,.253,.112]:bronze,k%4?.048:.145);
   }
   for(let k=0;k<4;k++)block(a+.412+k*.049,.393,.019,.007,.024,.027,k===0?quartz:nickel,k===0?.65:.13);
   for(let k=0;k<3;k++)stud(a+k*.052,.386,.029,.0042,bronze,.06)
 }
}
function typewheel(b){
 const {block,band,stud}=b;
 band(.461,.15,-.108,.11,[.15,.105,.22]);band(.4,.021,-.048,.072,plum,.11);
 for(let i=0;i<4;i++)band(.369+i*.006,.0032,-.004,.008,i%2?nickel:bronze,.11);
 // Fan of individual metal type bars held in a violet drum.
 for(let i=0;i<83;i++){
    const a=i*TAU/83,bend=.014*Math.sin(13*a);
    const key=i%7===1;
    block(a,.459,.02+bend,.023,.185,.033,key?plum:[.23,.24,.36],.05,-.41,.107);
    block(a,.426,.038+bend,.009,.081,.006,key?bronze:nickel,.046,-.41,.107);
    block(a,.516,.064+bend,.032,.049,.056,key?bronze:[.33,.28,.42],.03,-.41,.107);
    block(a,.514,.093+bend,.025,.039,.005,ink,.02,-.41,.107);
    stud(a,.39,.019+bend,.005,bronze,.26)
 }
 for(let i=0;i<6;i++)band(.349,.007,.014,.016,i%2?plum:bronze,.32,18,i*TAU/6,.875)
}
function carrier(g){
 const x=metalwork(g);
 x.band(.594,.05,-.107,.219,ink);
 for(let i=0;i<4;i++)x.band(.556,.009,-.068+i*.019,.007,i%2?ink:nickel,.04);
 for(let i=0;i<66;i++)x.block(i*TAU/66,.589,.012,.022,.099,.023,i%3?ink:nickel,.06,.29,.09);
 return x.build()
}
// The rule branch and the feature explanation may carry the selected
// request on an ink ribbon. A corpus or aggregate never inherits it.
function ribbon(parent){
 const root=group(parent),w=1536,h=160;
 const map=paint(w,h,()=>{},true),g=map.image.getContext('2d');
 const path=new T.PlaneGeometry(1,.099,92,1),at=path.attributes.position;
 for(let i=0;i<at.count;i++){
   const u=at.getX(i),a=u*2.39;
   at.setXYZ(i,.458*Math.sin(a),.379*Math.cos(a)+at.getY(i),.068-.18*Math.cos(a))
 }
 path.computeBoundingSphere();
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide});
 const mesh=geo(root,path,mat);mesh.renderOrder=-940;
 let stamp='';
 return (ctx,amount)=>{
   const {api,o,p}=ctx,book=api.ready('mission');
   const fg=ease(20.59,21,p)*(1-ease(24.05,24.52,p));
   const join=ease(29.59,30,p)*(1-ease(32.04,32.42,p));
   const current=Math.round(p);
   const q=book&&current>=18&&current<=32&&fg+join>.02?chosen(o,book,current):null;
   const terms=ctx.instrument?ctx.instrument.data.words:q?.tokens;
   root.visible=!!terms?.length;
   if(!root.visible)return;
   const key=terms.join(' ');
   if(stamp!==key){
      stamp=key;
      g.fillStyle='#382430';g.fillRect(0,0,w,h);
      const n=Math.min(9,terms.length);
      g.textAlign='center';g.textBaseline='middle';g.font='80px Georgia,serif';
      for(let i=0;i<n;i++){
        const x=w*i/n,l=w/n;
        g.fillStyle='#f1d3b6';g.fillRect(x+1,4,l-2,h-8);
        g.fillStyle='#250f20';g.fillText(terms[i],x+l/2,h/2,l-22)
      }
      map.needsUpdate=true
   }
   root.rotation.z=.5*Math.cos(p*.684)+.48-.75*parent.rotation.z;
   root.rotation.x=.57;
   mat.opacity=amount*(fg+join)*.203
 }
}
// A few views retain the complete circular instrument. Others look past
// it to the windows, with the housing seen in profile at the edge.
const rimLight=[0,0,.214,.13,.396,.133,.16,.482, .93,.262,.535,.161,.344,.092,.58,.288,.089,.54,
                 .773,.096,.24,.811,.204,.132,.475,.097,.118,.478,.181,.606,.263,.113,.942,.02,.02];
export function stages(parent){
 const root=group(parent),shell=carrier(root),reel=!course||course==='CSE281'?stock(parent,place):null;
 const rooms=[opticalGate,induction,typewheel].map((form,i)=>{
   if(course&&course!==['CSE281','AIE231','AIE241'][i])return null;
   const g=group(root),b=metalwork(g);form(b);
   return {g,...b.build(),band:i===2?ribbon(g):null}
 });
 return (ctx,center,d,depth,angles)=>{
   const {camera,width,height,frustum,settings:s,p,compact,t,px}=ctx;
   const q=s.fittings??1;
   reel?.(ctx,center,d,ctx.instrument?0:depth,angles);
   root.visible=depth>.001&&q>0;
   if(!root.visible)return null;
   const u=ease(7.17,7.86,p),l=ease(17.19,17.88,p),weights=[1-u,u-l,l],ratio=width/height;
   const middle=Math.sin(p*Math.PI)**2;
   const [cx,cy]=center;
   place(root,camera,center,frustum,ratio,d,cx,cy,Math.min(2.35,Math.max(1.41,39/d)));
   const roll=.5+.5*Math.sin(1.48*p+.6);
   const h=compact?1.16+.183*roll:Math.max(.57,(1.175+.26*roll)/ratio);
   const n=Math.floor(p),rim=mix(rimLight[n]??0,rimLight[n+1]??0,ease(.03,.97,p-n));
   const size=h*(1+.315*middle+.383*(1-rim));
   root.scale.multiplyScalar(size);
   root.rotateY(-angles[0]*.545+.33*Math.sin(p*.82));root.rotateX(.29-angles[1]*.61+.192*Math.cos(p*1.41));
   root.rotateZ(angles[2]*-.91+.11*Math.sin(p*.72));
   root.rotateY(.51*(1-rim)*Math.cos(p));
   const light=(u,alpha,quiet)=>{
     u.tick.value=t*.096+p*.46;u.power.value=Math.min(1,alpha*q*s.light);
     u.hue.value.set(...quartz).lerp(copper,uAngle).lerp(pearl,l);
     u.screen.value.set(px*width,px*height);u.aim.value.set(cx,1-cy);u.quiet.value=quiet
   };
   const uAngle=u;
   light(shell.u,depth,.64*rim);shell.mesh.rotation.z=.129*p;
   rooms.forEach((room,k)=>{
      if(!room)return;
      const a=depth*weights[k];
      room.g.visible=a>.001;
      if(!room.g.visible)return;
      room.g.rotation.z=[-.107,.176,-.089][k]*p+.026*t;
      room.g.position.z=-(1-a)*.19;
      room.g.scale.setScalar(1+.21*(1-a));
      light(room.u,a,.16+.826*rim);
      room.band?.(ctx,a*q)
   });
   return ['Photographic gate','Winding bench','Type wheel'][weights.indexOf(Math.max(...weights))]
 }
}
const copper=v(...bronze),pearl=v(...plum);

const scratch=v();
// Position in the same frustum as the active object and its hit targets.
// The width, angle and distance all vary continuously with the camera rail.
export function place(obj,camera,center,width,ratio,range,x,y,z){
 scratch.set((x-center[0])*width,(center[1]-y)*width/ratio,-range).multiplyScalar(z);
 obj.position.copy(scratch).applyQuaternion(camera.quaternion).add(camera.position);
 obj.quaternion.copy(camera.quaternion);
 obj.scale.setScalar(width*z)
}
