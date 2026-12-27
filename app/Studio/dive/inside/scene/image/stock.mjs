/* A single piece of film carries the five PNGs returned by inspect().
   The little images are a contact print for navigation. Pixel readings
   always come from the source buffers in picture.mjs. */
import {T,geo,group,v,uniforms,mix,ease,clamp} from '../optical.mjs';
import {paint} from '../../../shapes.mjs';

const names=['Input','Point','Spatial','Both','Reference'];
const w=352,h=314, pitch=1/5;
const a=v();
// Film enters on a pair of brass rollers. The gate remains almost straight
// across the five images. Only the blank leader coils behind the picture.
function along(f,y=0){
 const u=Math.abs(f),s=Math.sign(f),x=Math.min(.5,u),q=Math.max(0,u-.5);
 const roll=Math.min(q, .445)*6.48, r=.156;
 const left=Math.max(0,q-.445);
 const curl=ease(.05,.48,q);
 const head=s*(x+r*Math.sin(roll)-left*.76);
 const tuck=.012*Math.cos(x*6.28)+.021*Math.sin(roll*.72)+left*.43;
 return a.set(head,tuck+y*(-.5*curl+1),-.137*x*x-r*.93*(1-Math.cos(roll))-.154*left+y*curl*.683)
}
function emulsion(){
 const g=new T.PlaneGeometry(2.36,.176,196,5),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
   const pt=along(p.getX(i),p.getY(i));
   p.setXYZ(i,pt.x,pt.y,pt.z)
 }
 g.computeVertexNormals();g.computeBoundingSphere();
 return g
}
const vertexShader=`
 varying vec3 n,v; varying vec2 st;
 void main(){
    vec4 q=modelViewMatrix*vec4(position,1.);
    st=vec2((uv.x-.5)*2.36+.5,uv.y);n=normalMatrix*normal;v=-q.xyz;
    gl_Position=projectionMatrix*q;
 }`;
const fragmentShader=`
 uniform sampler2D film;
 uniform float selected,exposure,light,tick,gate;
 varying vec3 n,v; varying vec2 st;
 void main(){
    float x=st.x, y=st.y;
    vec2 uc=vec2(fract(x*5.),y);
    vec2 d=abs(uc-.5);
    bool frame=x>=0.&&x<=1.;
    bool currentFrame=frame&&floor(x*5.)==selected;
    float edge=abs(y-.5);
    float band=step(.408,edge);
    float sprocket=step(abs(fract(x*48.)-.5),.29)*step(abs(edge-.451),.022);
    if(sprocket>.5)discard;
    vec3 N=normalize(n),V=normalize(v);
    vec3 R=reflect(-V,N);
    float lustre=pow(abs(sin(R.x*4.+R.y*3.+.3*tick)),13.);
    float joint=pow(1.-abs(dot(V,N)),2.);
    vec3 gold=vec3(.92,.52,.147),silver=vec3(.49,.718,.746);
    vec3 metal=mix(vec3(.026,.053,.068),silver,.16+.49*lustre+.4*joint);
    metal*=.9+.1*sin(x*5500.);
    vec3 col=vec3(.019,.035,.043);
    col+=.11*lustre+.064*joint;
    float alpha=.99;
    if(!frame){
       col+=.12*silver*(.53+.5*sin(157.*x));
       float leader=abs(x-.5)-.5;
       alpha*=1.-smoothstep(.17,.33+.25*(1.-gate),leader);
    }
    else{
       vec3 copy=texture2D(film,vec2(x,y)).rgb;
       if(y<.264)copy=mix(vec3(.015,.051,.054),copy,gate);
       col=copy*(currentFrame?1.:.981);
       if(edge<.392&&d.x<.465)col+=.033*lustre;
       if(currentFrame&&max(d.x/.477,edge/.403)>.92)col=gold+vec3(.2,.19,.09);
    }
    if(edge>.4)col=mix(metal,currentFrame?gold:silver,.08+.29*band);
    if(edge>.487)col=gold*(.732+.313*lustre);
    if(edge>.448&&edge<.453)col*=.23;
    gl_FragColor=vec4(col*light,alpha*exposure);
 }`;

function print(g,images){
 g.fillStyle='#07111b';g.fillRect(0,0,5*w,h);
 g.textAlign='center';g.textBaseline='middle';g.font='600 53px "Segoe UI", sans-serif';
 images.forEach((im,i)=>{
   const x=i*w;
   // Keep the 16:9 aspect ratio of the 320 x 180 plates exactly.
   g.drawImage(im,x+16,35,320,180);
   g.fillStyle='#eff4ee';g.fillText(names[i],x+w*.5,248,w-41)
 })
}

export function stock(parent,place){
 const root=group(parent),material=paint(w*5,h,()=>{},false);
 const g=material.image.getContext('2d');
 const u=uniforms({selected:3,film:material,light:1,tick:0,gate:1,exposure:1});
 const m=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,transparent:true,
   side:T.DoubleSide,forceSinglePass:true,depthWrite:false});
 const mesh=geo(root,emulsion(),m);mesh.renderOrder=-912;
 mesh.name='The five paired archive plates';
 const sites=names.map((_,i)=>along((i+.5)*pitch-.5).clone());
 const q=new T.Quaternion(),spin=new T.Euler();
 let stamp=null;
 return (ctx,center,d,depth,angles)=>{
   const {api,o,p,settings:s,camera,width,height,frustum,compact,project,projectedPick}=ctx;
   const f=api.ready('frame'),amount=depth*clamp(s.fittings)*(1-ease(6.08,6.488,p));
   root.visible=amount>.002&&!!f?.images&&f.images.length===5;
   if(!root.visible)return;
   if(stamp!==f.id){stamp=f.id;print(g,f.images);material.needsUpdate=true}
   const away=ease(2.095,2.706,p),a=width/height,turn=p-2,rise=Math.cos(turn*1.742);
   const atGate=1-away;
   const size=compact?Math.min(.877,.375/a):Math.min(.378,.68/a);
   const x=compact?.5:.609;
   const y=compact?Math.min(.489,.33+size*a*.385):Math.min(.806,.445+.96*size*a*.55);
   const far=compact?1.04:Math.min(1.05,1.686/a);
   const sx=mix(x,center[0]-.076*Math.sin(turn*1.36),away);
   const sy=mix(y,center[1]-(compact?.199:.382)*rise,away);
   const z=mix(1.116,Math.min(2.93,Math.max(1.84,24/d)),away);
   place(root,camera,center,frustum,a,d,sx,sy,z);
   const span=mix(size,far,away)*(1+.263*Math.sin(Math.PI*away));
   root.scale.multiplyScalar(span);
   spin.set(-.073+away*(-.29-angles[1]*.53),away*(.115-.67*angles[0]+.335*Math.sin(turn*1.93)),
      away*(-.27+.51*Math.cos(turn-.26)-angles[2]),'ZXY');
   root.quaternion.multiply(q.setFromEuler(spin));
   u.selected.value=p<2.5?(o.wipe===1?0:o.compare):p<3.5?0:p<4.5?1:p<5.5?3:o.stage;
   const easeOut=1-.7*Math.cos(p*Math.PI)**4;
   u.gate.value=atGate;
   u.exposure.value=amount*mix(1,.562*easeOut,away);
   u.light.value=mix(1,Math.min(.903,s.light*.82),away);
   u.tick.value=ctx.t*.19+.6*p;
   if(atGate>.93&&Math.abs(p-2)<.185){
     for(let i=0;i<sites.length;i++){
        const [x,y,ndc]=project(root,sites[i]);
        const radius=size*width*.079;
        projectedPick(x,y,ndc,radius,i?'compare':'wipe',i||100,'Archive · '+names[i])
     }
   }
   ctx.stock={id:f.id,count:f.images.length,selected:u.selected.value,open:atGate>.93}
 }
}
