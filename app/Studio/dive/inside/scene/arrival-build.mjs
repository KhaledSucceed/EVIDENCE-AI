/* The repository's history as one staircase that climbs around the rover. Every
   block is a commit on main, oldest at the bottom, and a gold block is where a
   pull request was merged. The numbers come from tools/story_stats.py.
   Everything is a function of t, so it also runs backwards. */
import * as T from 'three';
import {v,ease,group} from '../../shapes.mjs';
import {PARK,FACING} from './arrival-chip.mjs';
import {LOW} from './arrival-data.mjs';
import STATS from './arrival-stats.mjs';

export const BUILD={base:1.2,first:1.6,climb:4.4,end:6.8};
const RADIUS=2.95,TURNS=1.5,FROM=-1.05,RISE=3.75,W=.36,H=.13,DROP=1.1;
const MINT=new T.Color(.1,.76,.53),GOLD=new T.Color(1,.5,.07);

export function makeBuild(scene,{at}){
 const root=group(scene,PARK.x,PARK.y-LOW,PARK.z);root.rotation.y=FACING;
 const n=STATS.commits,gold=new Set(STATS.gold),up=v(0,1,0);
 // It starts in front of the rover, passes behind it, and ends above it.
 const steps=Array.from({length:n},(_,i)=>{
  const k=i/(n-1),a=-.62+k*TURNS*Math.PI*2;
  return {p:v(Math.sin(a)*RADIUS,FROM+RISE*k,Math.cos(a)*RADIUS),q:new T.Quaternion().setFromAxisAngle(up,a),gold:gold.has(i),from:BUILD.first+BUILD.climb*k}
 });
 const mat=new T.ShaderMaterial({transparent:true,vertexShader:`attribute float lit;varying float l;varying vec3 n,c;varying vec2 q;varying float far;void main(){
   q=uv;n=normal;c=instanceColor;l=lit;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);far=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying float l,far;varying vec3 n,c;varying vec2 q;void main(){
   float face=n.y>.5?1.:abs(n.z)>.5?.6:.34;
   vec2 e=min(q,1.-q)*(abs(n.y)>.5?vec2(1.):vec2(1.,${(H/W).toFixed(3)}));float rim=smoothstep(.05,.015,min(e.x,e.y));
   vec3 k=mix(c*face,mix(c,vec3(1.),.5),rim*.7)*(1.+1.2*l);
   // The water takes a little from the blocks at the back.
   k=mix(k,vec3(.02,.12,.135),smoothstep(6.,17.,far)*.75);
   gl_FragColor=vec4(k,1.);
   #include <colorspace_fragment>
  }`});
 const shape=new T.BoxGeometry(W,H,W*1.5),lit=new T.InstancedBufferAttribute(new Float32Array(n),1);shape.setAttribute('lit',lit);
 const stair=new T.InstancedMesh(shape,mat,n);stair.frustumCulled=false;root.add(stair);
 steps.forEach((b,i)=>stair.setColorAt(i,b.gold?GOLD:MINT));
 const turn=p=>p.applyAxisAngle(v(0,1,0),FACING).add(PARK).add(v(0,-LOW,0));
 function view(ratio){
  const back=Math.max(8.6,(RADIUS*2+.7)/(.5*2*Math.tan(25*Math.PI/180)*ratio)),aim=v(.05,.72,0);
  return {at:turn(aim.clone().add(v(-.1,.2,1).normalize().multiplyScalar(back+1.6))),look:turn(aim)}
 }
 const m4=new T.Matrix4(),place=v(),size=v();
 function draw(t,time){
  const s=t-at;root.visible=s>BUILD.base;if(!root.visible)return;
  steps.forEach((b,i)=>{
   const go=ease(b.from,b.from+.4,s);
   stair.setMatrixAt(i,m4.compose(place.copy(b.p).setY(b.p.y+DROP*(1-go)*(1-go)),b.q,size.setScalar(go<.001?0:Math.min(1,.35+go))));
   // Each block lands bright, then a slow light keeps climbing the stairs.
   const wave=Math.max(0,1-Math.abs(((time*9)%(n+30))-i)/5)*ease(BUILD.end-.6,BUILD.end,s);
   lit.array[i]=Math.max(ease(b.from,b.from+.25,s)*(1-ease(b.from+.35,b.from+1,s)),wave*.45,b.gold?.12:0)
  });
  stair.instanceMatrix.needsUpdate=lit.needsUpdate=true
 }
 return {draw,view}
}
