// A rolled, chamfered section, instanced around the optical axis.
// Arc length, depth, taper and lift can encode measured values. Decorative
// collars remain unlabelled and have no numerical meaning.
import {T,optical,uniforms,TAU} from './optical.mjs';
export function bezels(group,max=180,n=34){
 const p=[],index=[],uv=[],section=[
   [1, .60,1,0],[.97, .85,.72,.69],[.88,1,0,1],[-.88,1,0,1],[-.97,.85,-.72,.69],[-1,.6,-1,0],
   [-1,-.6,-1,0],[-.92,-1,0,-1],[.92,-1,0,-1],[1,-.6,1,0],[1,.6,1,0]
 ];
 const m=section.length,normal=[];
 for(let i=0;i<=n;i++){
   for(let j=0;j<m;j++){
     const [x,z,nx,nz]=section[j],k=i*m+j;
     p.push(x,z,0);normal.push(nx,nz,0);uv.push(i/n,j/(m-1));
     if(j&&i)index.push(k-m-1,k-1,k, k-m-1,k,k-m)
   }
 }
 const base=new T.BufferGeometry();
 base.setIndex(index);base.setAttribute('position',new T.Float32BufferAttribute(p,3));
 base.setAttribute('normal',new T.Float32BufferAttribute(normal,3));base.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 const u=uniforms({alpha:1,key:1,clock:0});
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
     attribute vec4 sweep,metal,profile;
     attribute vec3 offsetLocal;
     varying vec3 col,N,V,P;varying vec2 edge;varying float intensity;
     void main(){
       float a=sweep.x+uv.x*sweep.y;
       vec2 radial=vec2(cos(a),sin(a));
       float width=sweep.w*mix(1.,profile.w,uv.x);
       float r=sweep.z+position.x*width+profile.z*uv.x;
       vec3 local=vec3(radial*r,position.y*profile.x+profile.y*uv.x)+offsetLocal;
       vec4 w=modelViewMatrix*vec4(local,1.);
       vec3 tangent=vec3(vec2(-radial.y,radial.x)*sweep.y*sweep.z+radial*profile.z,profile.y);
       vec3 nb=vec3(radial*normal.x,normal.y);
       nb-=dot(nb,tangent)/max(dot(tangent,tangent),.0001)*tangent;
       N=normalMatrix*nb;V=-w.xyz;P=local;col=metal.rgb;
       edge=vec2(position.x,uv.x);intensity=metal.w;
       gl_Position=projectionMatrix*w;
     }`,
   fragmentShader:`
     varying vec3 col,N,V,P;varying vec2 edge;varying float intensity;
     uniform float alpha,key,clock;
     void main(){
       vec3 n=normalize(N),eye=normalize(V),r=reflect(-eye,n);
       float fresnel=pow(1.-min(1.,abs(dot(eye,n))),3.);
       float l=.4+.58*dot(normalize(vec3(-.4,.58,1.)),n);
       float stripe=abs((r.x-.52*r.y)+.24*sin(P.y*2.+P.x+clock*.12));
       float hot=exp(-stripe*8.)+.38*exp(-abs(r.x+.72*r.y+.42)*29.);
       float rim=smoothstep(.82,1.,abs(edge.x));
       float glint=.65+.35*cos(31.*P.x+19.*P.y-3.*P.z);
       float thread=(1.-smoothstep(.012,.048,abs(edge.x+.51)))*.55;
       float tip=1.-smoothstep(0.,.032,min(edge.y,1.-edge.y));
       vec3 body=col*(.031+.156*l+.18*hot+.172*fresnel+.082*rim*glint);
       vec3 lit=col*(.19+.84*rim+.27*thread+.16*tip)*intensity;
       vec3 spec=vec3(.78,.91,1.)*(.06+.25*rim)*hot+col*.09*thread;
       float fade=smoothstep(.055,.44,V.z)*(1.-smoothstep(12.,22.,V.z));
       gl_FragColor=vec4((body+lit+spec)*key,alpha*fade);
     }`});
 const a=optical(group,base,mat,max,{sweep:4,profile:4,metal:4,offsetLocal:3});
 a.obj.renderOrder=3;
 return {...a,band(r,w,z,beg,len,tint,heat=.1,thick=.034,rise=0,change=0,tip=1,x=0,y=0){
   if(len<.0001||w<.0001)return;
   a.add([beg,Math.min(TAU,len),r,w],[thick,rise,change,tip],[...tint,heat],[x,y,z])
 },draw(time,alpha,key=1){u.key.value=key;u.clock.value=time;a.show(alpha)}}
}
