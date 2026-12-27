// A single instanced draw for the authored requests. One curved strip per
// document, with an edge cut per recorded token. All picks share its centre.
import {T,optical,uniforms} from './optical.mjs';
export function archiveGlass(g){
 const u=uniforms({alpha:1,clock:0,key:1});
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
   attribute vec3 place,colour;
   attribute vec4 shape;
   attribute vec3 info;
   varying vec2 U;varying vec3 C,V;varying float light;
   uniform float clock;
   void main(){
    U=uv; C=colour; V=info;
    vec2 x=vec2(cos(shape.z),sin(shape.z)), y=vec2(-x.y,x.x);
    float bow=shape.w*(uv.y-.5);
    vec3 pt=place+vec3(x*shape.x*(uv.x-.5)+y*shape.y*(uv.y-.5),bow*(uv.y+.5)+.065*(uv.x-.5));
    vec3 n=normalMatrix*normalize(cross(vec3(x*shape.x,.065),vec3(y*shape.y,2.*shape.w*uv.y)));
    vec4 mv=modelViewMatrix*vec4(pt,1.);
    float gleam=dot(n,normalize(vec3(-.27,.55,.9)));
    light=abs(dot(n,normalize(-mv.xyz)))+.29*abs(gleam);
    gl_Position=projectionMatrix*mv;
   }`,
  fragmentShader:`
   varying vec2 U;varying vec3 C,V;varying float light;
   uniform float alpha,clock,key;
   void main(){
    vec2 edge=min(U,1.-U);
    vec2 aa=max(vec2(.0001),fwidth(U));
    vec2 border=1.-smoothstep(vec2(.015,.004),vec2(.02,.005)+aa*.9,edge);
    float rim=max(border.x*.74,border.y);
    float stripe=exp(-pow(abs(U.y-.62-.23*sin(clock*.57+V.x*4.))*10.,2.));
    float tab=smoothstep(.80,.83,U.x);
    float cut=abs(fract((U.y-.08)*V.y/.84)-.50);
    float mark=(1.-smoothstep(.015,.042+aa.y*V.y,cut))*step(.08,U.y)*step(U.y,.92);
    float strength=V.z;
    vec3 c=C*(.117+.13*light+.128*stripe+rim*.54+.3*mark*tab);
    c+=C*(.12*strength+stripe*strength*.19)+vec3(.26,.24,.18)*rim*strength;
    float a=clamp(.47+.34*strength+rim*.18,.14,.99);
    gl_FragColor=vec4(c*key,alpha*a);
   }`
 });
 const b=optical(g,new T.PlaneGeometry(1,1,1,12),mat,129,{place:3,colour:3,shape:4,info:3});
 b.obj.renderOrder=3;
 return {...b,draw(t,alpha,key){u.key.value=key;u.clock.value=t;b.show(alpha)}}
}
