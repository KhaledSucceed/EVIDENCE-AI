/* Through the pipe model. The picture in the beam becomes a real pipe photo, then
   the camera goes in and passes four sets of glass sheets, one for each stage.
   Every square is a value that tools/story_inside.py read out of the network.
   As in the rest of the shot, everything here is a function of t alone. */
import * as T from 'three';
import {v,mix,ease,group,geo,paint} from '../../shapes.mjs';

const ART=new URL('./art/filters/',import.meta.url);
export const HIGH=2.52,WIDE=HIGH*16/9,TURN=.2;
const GAP=2.65,KEPT=4;
export const SIDES=[[64,40],[32,80],[16,160],[8,320]];
export const DEEP=19;                          // how far in the camera goes
/* a: when the slide starts. How far the camera has gone, and how squarely it looks ahead.
   It speeds up, holds one speed so each stage gets its second, then slows down. */
const LONG=8.5,RAMP=1.6;
export const dive=(a,t)=>{
 const x=Math.max(0,Math.min(LONG,t-a-1.5)),up=s=>{const u=Math.min(1,s/RAMP);return RAMP*(u*u*u-u**4/2)+Math.max(0,s-RAMP)};
 return DEEP*(x<LONG/2?up(x):LONG-RAMP-up(LONG-x))/(LONG-RAMP)
};
export const square=(a,t)=>ease(a+1,a+2.6,t)*(1-ease(a+8.9,a+10.4,t));

const SHEET=`
 uniform sampler2D maps;uniform float stage,sheet,side,read,seen,clock;varying vec2 q;
 float some(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 vec3 ramp(float x){vec3 a=vec3(.004,.022,.034),b=vec3(.006,.108,.128),c=vec3(.155,.83,.58),d=vec3(1.,.67,.22);
  x*=3.;return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):mix(c,d,x-2.);}
 void main(){
  vec2 cell=floor(q*side),in1=fract(q*side);
  float x=texture2D(maps,vec2((sheet+(cell.x+.5)/side)/4.,1.-(stage+1.-(cell.y+.5)/side)/4.)).r;
  // The squares arrive from the left, a little unevenly.
  float on=smoothstep(0.,.12,read*1.25-(cell.x/side*.8+some(cell+stage*7.)*.2));
  float line=side<40.?smoothstep(.0,.05,min(min(in1.x,1.-in1.x),min(in1.y,1.-in1.y))):1.;
  vec3 c=ramp(x)*mix(.72,1.,line);
  c+=vec3(.3,1.,.75)*.55*on*(1.-on);
  vec2 rim=min(q,1.-q)*vec2(${(16/9).toFixed(4)},1.);float border=smoothstep(.014,.008,min(rim.x,rim.y));
  float a=mix(.08,.97-.16*sheet,on)*mix(.8,1.,smoothstep(.12,.6,x));
  c=mix(c,vec3(.42,.9,.76),border*.85);a=max(a,border*.8);
  gl_FragColor=vec4(c,a*seen);
  #include <colorspace_fragment>
 }`;
const ANSWER=`
 uniform sampler2D photo,tiles;uniform float seen,read,clock;varying vec2 q;
 void main(){
  vec3 c=texture2D(photo,q).rgb;
  vec2 u=vec2(q.x,1.-q.y)*8.,cell=min(floor(u),7.),f=fract(u);
  float wall=min(min(f.x,1.-f.x)*1.78,min(f.y,1.-f.y)),line=smoothstep(.035,.015,wall);
  float hit=texture2D(tiles,(cell+.5)/8.).r,on=smoothstep(0.,1.,read*11.-(cell.x+(7.-cell.y))*.65);
  vec3 mint=vec3(.42,1.,.78),gold=vec3(1.,.66,.1);
  c=mix(c,mint,line*.16);
  c=mix(c,gold*(1.+.16*sin(clock*2.2)),hit*on*(.08+.8*line));
  vec2 rim=min(q,1.-q)*vec2(${WIDE.toFixed(4)},${HIGH.toFixed(4)});
  c=mix(c,vec3(.42,.82,.72),smoothstep(.022,.012,min(rim.x,rim.y))*.8);
  gl_FragColor=vec4(c,seen);
  #include <colorspace_fragment>
 }`;
const PLAIN='varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

function label(i){
 const [side,count]=SIDES[i];
 const map=paint(560,176,(c,w,h)=>{
  c.clearRect(0,0,w,h);c.fillStyle='rgba(4,20,25,.9)';c.strokeStyle='rgba(186,237,226,.6)';c.lineWidth=3;
  c.beginPath();c.roundRect(4,4,w-8,h-8,26);c.fill();c.stroke();
  c.textAlign='center';c.fillStyle='#eafaf3';c.font='600 64px DM, sans-serif';c.fillText(`Stage ${i+1}`,w/2,76);
  c.fillStyle='#a5ecd6';c.font='500 49px DM, sans-serif';c.fillText(`${side} × ${side} · ${count} maps`,w/2,138)
 });
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,fog:false})
}

/* at: when the slide starts. from: where the picture in the beam hangs. */
export function makeInside(scene,renderer,{at,from}){
 const root=group(scene),flat=new T.Quaternion().setFromAxisAngle(v(0,1,0),TURN),face=new T.Quaternion();
 const blank=new T.DataTexture(new Uint8Array([10,40,46,255]),1,1);blank.needsUpdate=true;
 const maps={value:blank},photo={value:blank},tiles={value:blank},clock={value:0};
 const glass=o=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:PLAIN,...o});
 const layers=SIDES.map(([side],i)=>{
  const g=group(root),seen={value:0},read={value:0};
  const sheets=Array.from({length:KEPT},(_,k)=>{
   const m=geo(g,new T.PlaneGeometry(WIDE,HIGH),glass({fragmentShader:SHEET,uniforms:{maps,clock,seen,read,stage:{value:i},sheet:{value:k},side:{value:side}}}));
   return m
  });
  const plate=geo(g,new T.PlaneGeometry(1.5,.4714),label(i));
  return {g,sheets,plate,seen,read,home:v(from.x,from.y,from.z-GAP*(i+1))}
 });
 // Four thin lines join the corners of each sheet to the next, like the sides of a tunnel.
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>v(x*WIDE/2,y*HIGH/2).applyQuaternion(flat));
 const ends=[];for(const c of corners)for(let i=0;i<5;i++)for(const k of [i,i+1])ends.push(from.x+c.x,from.y+c.y,from.z+c.z-GAP*k);
 const lines=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(ends,3)),
  new T.LineBasicMaterial({color:0x7fe6c8,transparent:true,opacity:0,toneMapped:false,fog:false,depthWrite:false}));
 lines.renderOrder=4;root.add(lines);
 const said={seen:{value:0},read:{value:0}};
 const answer=geo(root,new T.PlaneGeometry(WIDE,HIGH),glass({fragmentShader:ANSWER,uniforms:{photo,tiles,clock,...said}}));
 answer.position.set(from.x+.1,from.y+.4,from.z-DEEP);answer.scale.setScalar(.95);answer.quaternion.copy(flat);answer.renderOrder=3;
 let ready=false;

 function draw(t,time,camera){
  root.visible=ready&&t>at;if(!root.visible)return;
  clock.value=time;
  // Everything here makes way for the next slide.
  const near=camera.position.z,stay=1-ease(at+11.5,at+12.6,t);if(stay<=0){root.visible=false;return}
  layers.forEach((l,i)=>{
   const gap=near-l.home.z,passed=gap<.35;
   // In the tunnel each set fills with squares as the camera comes up to it.
   // Once it is behind, it joins the row under the answer.
   const small=passed?1:0,back=ease(at+9.3+.18*i,at+10.1+.18*i,t);
   l.seen.value=passed?back:ease(at+1.1,at+2.4,t)*ease(.35,1.5,gap)*ease(GAP*4.6,GAP*2.2,gap);
   l.seen.value*=stay;
   l.read.value=passed?1:ease(7.4,3.1,gap);
   l.g.visible=l.seen.value>.002;if(!l.g.visible)return;
   const scale=small?.25:1;
   if(small)l.g.position.set(from.x-1.4+1.2*i,from.y-1.41-.5*(1-back),from.z-DEEP+.9);
   else l.g.position.copy(l.home);
   l.g.quaternion.copy(small?face.identity():flat);l.g.scale.setScalar(scale);
   l.sheets.forEach((m,k)=>{
    const d=small?.13:.17;m.position.set(k*d,k*d*.72,-k*(small?.2:.3));m.renderOrder=(small?30:14-3*i)-k*.1
   });
   l.plate.scale.setScalar(small?2.5:1);l.plate.renderOrder=small?32:15-3*i;
   l.plate.position.set(small?.12:0,small?-HIGH/2-.86:-HIGH/2+.42,.05);
   l.plate.material.opacity=l.seen.value*(small?1:ease(1.6,3,gap))
  });
  lines.material.opacity=.34*ease(at+1.3,at+2.3,t)*(1-ease(at+7.8,at+9,t));
  said.seen.value=ease(at+7.4,at+8.8,t)*stay;said.read.value=ease(at+9.6,at+11.1,t)
 }
 async function load(){
  const loader=new T.TextureLoader();
  const [a,b,said]=await Promise.all([loader.loadAsync(new URL('layers.webp',ART).href),loader.loadAsync(new URL('pipe.webp',ART).href),
   fetch(new URL('inside.json',ART)).then(r=>{if(!r.ok)throw Error('no inside.json');return r.json()})]);
  a.minFilter=a.magFilter=T.NearestFilter;a.generateMipmaps=false;
  b.colorSpace=T.SRGBColorSpace;b.anisotropy=8;
  const grid=new Uint8Array(said.scores.flat().flatMap(p=>[p>=said.threshold?255:0,Math.round(p*255),0,255]));
  if(grid.length!==256)throw Error('inside.json is incomplete');
  const flags=new T.DataTexture(grid,8,8);flags.needsUpdate=true;
  renderer.initTexture(a);renderer.initTexture(b);
  maps.value=a;photo.value=b;tiles.value=flags;ready=true;
  return b
 }
 return {draw,load,given:{maps,photo,tiles},wake(){ready=true},rest(){ready=false}}
}
