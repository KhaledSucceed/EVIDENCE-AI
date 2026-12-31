/* Into the rover from above. Two doors open in its roof and the camera drops
   down a shaft to a chip. On the chip stand the three transformers we trained: one
   plate for each layer, as wide as the model is, with one lit cell for each
   attention head. The rover and the chip are drawn; the sizes are the real ones.
   Everything is a function of t, and only the colours turn with the clock. */
import * as T from 'three';
import {TAU,v,mix,ease,rand,group,geo,box,metal,paint} from '../../shapes.mjs';

export const MODELS=[
 {name:'XLM-R',says:'Both languages',wide:768,at:[0,-.42],hue:.55},
 {name:'MARBERTv2',says:'Arabic',wide:768,at:[-.6,.3],hue:.02,pick:true},
 {name:'e5-small',says:'English',wide:384,at:[.6,.3],hue:.33,pick:true}
];
const LAYERS=12,HEADS=[4,3];   // the same in all three
export const PARK=v(.7,-4.15,-14.2),FACING=-.5;   // where the rover waits, and which way it looks
const ROOF=.9,DOOR=[.56,.46,-.35],SHAFT=.95,DOWN=3.6;
export const LIFT=.056,UNIT=.46/768;
export const HUE=`vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
 vec3 neon(float h){vec3 c=hue(fract(h));return pow(mix(vec3(.5),c,.86),vec3(1.7));}`;
const PASS='varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';

/* A smooth path through keys, without stopping at each one. */
function path(t,keys){
 if(t<=keys[0][0])return keys[0][1];
 const n=keys.length-1;if(t>=keys[n][0])return keys[n][1];
 let i=0;while(t>keys[i+1][0])i++;
 const slope=k=>k<=0||k>=n?0:(keys[k+1][1]-keys[k-1][1])/(keys[k+1][0]-keys[k-1][0]);
 const d=keys[i+1][0]-keys[i][0],x=(t-keys[i][0])/d,x2=x*x,x3=x2*x;
 return (2*x3-3*x2+1)*keys[i][1]+(x3-2*x2+x)*d*slope(i)+(3*x2-2*x3)*keys[i+1][1]+(x3-x2)*d*slope(i+1)
}

/* Cut a square well through the rover's own bodywork, in the rover's own axes. */
export function openRoof(body){
 const u={toBody:{value:new T.Matrix4()},cut:{value:0}},done=new Set();
 body.traverse(m=>{
  const mat=m.material;if(!mat||done.has(mat)||!(mat.isMeshStandardMaterial||mat.isMeshBasicMaterial))return;
  done.add(mat);
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,u);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 toBody;varying vec3 vWell;').replace('#include <project_vertex>','#include <project_vertex>\nvWell=(toBody*modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float cut;varying vec3 vWell;').replace('void main() {',`void main() {\nif(cut>.5&&abs(vWell.x)<${DOOR[0].toFixed(2)}&&abs(vWell.z-(${DOOR[2].toFixed(2)}))<${DOOR[1].toFixed(2)}&&vWell.y<${(ROOF+.03).toFixed(2)})discard;`)
  };
  mat.customProgramCacheKey=()=>'roof-well'
 });
 return u
}

function label(m){
 const map=paint(640,m.name?176:84,(c,w,h)=>{
  const gold='#ffd9a0';
  c.clearRect(0,0,w,h);c.fillStyle='rgba(4,16,22,.92)';c.strokeStyle=m.pick?gold:'rgba(186,237,226,.65)';c.lineWidth=m.pick?5:3;
  c.beginPath();c.roundRect(4,4,w-8,h-8,26);c.fill();c.stroke();c.textAlign='center';
  if(!m.name){c.fillStyle=gold;c.font='700 50px DM, sans-serif';c.fillText(m.says,w/2,59);return}
  c.fillStyle='#f3fbf6';c.font='600 60px DM, sans-serif';c.fillText(m.name,w/2,76);
  c.fillStyle=m.pick?gold:'#a5ecd6';c.font='500 41px DM, sans-serif';c.fillText(`${m.says} · ${LAYERS} layers`,w/2,138)
 });
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,fog:false})
}
/* Copper lines on the board. Red says where a line is, green how far along it. */
function tracks(){
 const map=paint(1024,1024,(c,w)=>{
  c.fillStyle='#000';c.fillRect(0,0,w,w);const r=rand(19);
  for(let side=0;side<4;side++)for(let i=0;i<22;i++){
   const s=(i-10.5)/10.5,out=.5+.5*r(),a=[s*(side%2?.105:.135),side%2?.135:.105],mid=[s*(.16+.2*Math.abs(s)),.16+.1*(1-Math.abs(s))+.05*r()],end=[mid[0]*(1.2+.5*r()),.28+.22*out];
   const pts=[a,mid,end].map(([x,y])=>{let p=[x,y];for(let k=0;k<side;k++)p=[-p[1],p[0]];return [(.5+p[0])*w,(.5+p[1])*w]});
   for(let k=0;k<2;k++)for(let j=0;j<24;j++){
    const f=j/24,g=(j+1.4)/24,A=pts[k],B=pts[k+1];
    c.strokeStyle=`rgb(${i%4?190:255},${Math.round((k+f)/2*255)},${Math.round(r()*0+((side*22+i)*37%256))})`;c.lineWidth=i%5?2.4:4;
    c.beginPath();c.moveTo(mix(A[0],B[0],f),mix(A[1],B[1],f));c.lineTo(mix(A[0],B[0],g),mix(A[1],B[1],g));c.stroke()
   }
   c.fillStyle='rgb(255,255,60)';c.beginPath();c.arc(...pts[2],5,0,TAU);c.fill()
  }
 },false);
 map.colorSpace=T.NoColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;return map
}

/* at: when the slide starts. rest: when it is complete. leave: when the camera goes
   back up the shaft, after the two diagrams. */
export function makeChip(scene,body,{at,rest,leave}){
 const well=openRoof(body),clock={value:0},on={value:0};
 // The doors ride on the rover. Everything below the roof stays put, in the world.
 const doors=[-1,1].map(s=>{
  const hinge=group(body,s*(DOOR[0]+.015),ROOF+.012,DOOR[2]);
  box(hinge,metal(0xe3e5d6,.5,.45),-s*DOOR[0]/2,0,0,DOOR[0],.035,DOOR[1]*2+.03,.012);
  for(let i=0;i<5;i++)box(hinge,metal(0x07151e,.3,.6),-s*DOOR[0]/2,.02,-.34+.17*i,DOOR[0]*.74,.012,.05,.004);
  return {hinge,s}
 });
 const root=group(scene);root.rotation.y=FACING;
 const hole=v(DOOR[0]*0,ROOF,DOOR[2]).applyAxisAngle(v(0,1,0),FACING).add(PARK);root.position.copy(hole);
 // The shaft: four walls with rings of light running down them.
 const wall=new T.ShaderMaterial({side:T.BackSide,uniforms:{clock,on},vertexShader:PASS,
  fragmentShader:`uniform float clock,on;varying vec2 q;${HUE}
  void main(){float y=1.-q.y,ring=pow(max(0.,cos((y*5.-clock*.55)*6.2832)),24.);
   vec3 c=vec3(.008,.02,.026)+neon(q.x*.5+clock*.07+y*.3)*(ring*.9+.25*y*y)*on;
   c*=.7+.3*step(.03,fract(q.x*8.));gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`});
 const shaft=geo(root,new T.BoxGeometry(DOOR[0]*2,SHAFT,DOOR[1]*2),[wall,wall,new T.MeshBasicMaterial({visible:false}),new T.MeshBasicMaterial({visible:false}),wall,wall],0,-SHAFT/2-.01,0);
 // Light at the bottom of the shaft. It hides the room until the camera is inside.
 const pool=geo(root,new T.PlaneGeometry(DOOR[0]*2,DOOR[1]*2),new T.ShaderMaterial({transparent:true,uniforms:{clock,on,seen:{value:1}},vertexShader:PASS,
  fragmentShader:`uniform float clock,on,seen;varying vec2 q;${HUE}
  void main(){vec2 p=q-.5;float r=length(p)*2.;
   vec3 c=neon(atan(p.y,p.x)/6.2832+clock*.12-r*.25)*(1.3-.6*r)+vec3(1.)*exp(-r*r*7.)*.8;
   gl_FragColor=vec4(c*on+vec3(.004,.012,.016),seen);
   #include <colorspace_fragment>
  }`}),0,-SHAFT,0);pool.rotation.x=-Math.PI/2;pool.renderOrder=40;
 const beam=geo(root,new T.CylinderGeometry(1.25,.5,2.6,40,1,true),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{clock,on,seen:{value:0}},
  vertexShader:'varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:`uniform float clock,on,seen;varying vec2 q;varying vec3 n,e;${HUE}
  void main(){float s=pow(abs(dot(normalize(n),normalize(e))),1.6);gl_FragColor=vec4(neon(q.x+clock*.12)*s*pow(1.-q.y,2.)*smoothstep(0.,.3,q.y)*.75*seen,1.);
   #include <colorspace_fragment>
  }`}),0,1.3,0);beam.renderOrder=41;

 // The room around the chip, much bigger than the rover. Seen only from inside.
 const room=group(root,0,-DOWN,0);
 const dark=geo(room,new T.SphereGeometry(9,32,20),new T.ShaderMaterial({side:T.BackSide,uniforms:{clock},
  vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float clock;varying vec3 d;${HUE}
  void main(){float low=exp(-abs(d.y)*5.);gl_FragColor=vec4(vec3(.0025,.009,.013)+neon(atan(d.z,d.x)/6.2832+clock*.05)*low*.035,1.);
   #include <colorspace_fragment>
  }`}));
 dark.renderOrder=-5;
 const board=geo(room,new T.PlaneGeometry(9,9),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock,on,map:{value:tracks()}},vertexShader:PASS,
  fragmentShader:`uniform sampler2D map;uniform float clock,on;varying vec2 q;${HUE}
  void main(){vec3 m=texture2D(map,q).rgb;vec2 p=q-.5;float r=length(p),a=atan(p.y,p.x)/6.2832;
   // Words come in along the lines, one short pulse at a time.
   float run=pow(max(0.,cos((m.g+clock*.33+m.b*4.)*6.2832)),18.);
   vec3 tint=neon(a+clock*.09);
   vec3 c=vec3(.004,.016,.019)*(1.+.5*step(.96,max(fract(q.x*60.),fract(q.y*60.))));
   c+=m.r*(vec3(.012,.05,.05)+tint*(.1+1.5*run)*on);
   c+=tint*exp(-max(0.,r-.12)*17.)*.16*on;
   gl_FragColor=vec4(c,smoothstep(.5,.2,r));
   #include <colorspace_fragment>
  }`}));
 board.rotation.x=-Math.PI/2;board.renderOrder=-4;
 const W=2.05,D=1.62,gold=metal(0xe0b060,.3,.95),black=metal(0x0b1216,.36,.55);
 box(room,black,0,.045,0,W,.09,D,.03);
 const pins=new T.InstancedMesh(new T.BoxGeometry(.028,.03,.12),gold,104),mat=new T.Matrix4(),turn=new T.Matrix4().makeRotationY(Math.PI/2);
 let n=0;
 for(let i=0;i<30;i++)for(const s of [-1,1]){mat.makeTranslation((i-14.5)*.063,.022,s*(D/2+.045));pins.setMatrixAt(n++,mat)}
 for(let i=0;i<22;i++)for(const s of [-1,1]){mat.copy(turn).setPosition(s*(W/2+.045),.022,(i-10.5)*.066);pins.setMatrixAt(n++,mat)}
 room.add(pins);
 // The face of the chip. Its colours turn around the middle.
 const face=geo(room,new T.PlaneGeometry(W*.965,D*.955),new T.ShaderMaterial({transparent:true,uniforms:{clock,on},vertexShader:PASS,
  fragmentShader:`uniform float clock,on;varying vec2 q;${HUE}
  void main(){vec2 p=(q-.5)*vec2(${W.toFixed(2)},${D.toFixed(2)});float a=atan(p.y,p.x)/6.2832,r=length(p);
   vec2 e=vec2(${(W*.965/2).toFixed(3)},${(D*.955/2).toFixed(3)})-abs(p);float rim=min(e.x,e.y);
   vec3 tint=neon(a+clock*.12);
   vec2 g=fract(p*22.);float grid=max(step(.93,g.x),step(.93,g.y));
   vec2 cell=floor(p*22.);float bit=fract(sin(dot(cell,vec2(12.99,78.23)))*43758.5);
   float sweep=pow(max(0.,cos((a+clock*.12)*6.2832*1.)),10.);
   vec3 c=vec3(.006,.012,.018)+tint*(.05+.1*grid+.16*step(.8,bit)*(.5+.5*sin(clock*2.+bit*40.)))*on;
   c+=tint*(exp(-abs(rim-.03)*70.)*1.5+exp(-rim*9.)*.3)*on+tint*sweep*.2*on;
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`}),0,.0925,0);face.rotation.x=-Math.PI/2;
 const layer=(m,i)=>new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock,seen:{value:0},level:{value:i/(LAYERS-1)},base:{value:m.hue},grid:{value:new T.Vector2(...HEADS)}},vertexShader:PASS,
  fragmentShader:`uniform float clock,seen,level,base;uniform vec2 grid;varying vec2 q;${HUE}
  void main(){vec2 f=fract(q*grid),e=min(q,1.-q);float rim=smoothstep(.045,.0,min(e.x,e.y));
   float cell=smoothstep(.14,.22,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
   float id=dot(floor(q*grid),vec2(1.,4.));
   // A pulse climbs from the first layer to the last.
   float up=exp(-pow((fract(clock*.28+base)*1.5-.25-level)*7.,2.));
   vec3 c=neon(base+clock*.07+level*.16);
   float lit=.32+.3*sin(clock*1.7+id*1.9+level*9.)+1.1*up;
   gl_FragColor=vec4(c*(cell*lit+rim*(1.+up))+vec3(1.)*rim*.12,(.1+.42*cell*clamp(lit,0.,1.)+.75*rim)*seen);
   #include <colorspace_fragment>
  }`});
 const towers=MODELS.map((m,k)=>{
  const g=group(room,m.at[0],.1,m.at[1]),w=m.wide*UNIT;
  const plates=Array.from({length:LAYERS},(_,i)=>{const p=geo(g,new T.PlaneGeometry(w,w),layer(m,i));p.rotation.x=-Math.PI/2;p.renderOrder=20+i*.1;return p});
  const plate=geo(room,new T.PlaneGeometry(.74,.2035),label(m));plate.renderOrder=60;
  return {m,g,plates,plate,w,k}
 });
 // A band of gold joins the two that work as a pair.
 const [left,right]=MODELS.filter(m=>m.pick),from=left.at[0]+left.wide*UNIT/2,to=right.at[0]-right.wide*UNIT/2;
 const band=geo(room,new T.PlaneGeometry(to-from,.13),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock,seen:{value:0}},vertexShader:PASS,
  fragmentShader:`uniform float clock,seen;varying vec2 q;void main(){
   float edge=smoothstep(0.,.1,min(q.y,1.-q.y)),line=exp(-abs(min(q.y,1.-q.y)-.1)*22.),out2=abs(q.x-.5)*2.;
   float run=pow(.5+.5*cos((out2*3.-clock*.8)*6.2832),6.);
   gl_FragColor=vec4(vec3(1.,.46,.1)*edge*(.2+.6*run+.8*line)*seen,1.);
   #include <colorspace_fragment>
  }`}),(from+to)/2,.106,left.at[1]);band.rotation.x=-Math.PI/2;band.renderOrder=19;
 const pick=geo(room,new T.PlaneGeometry(.66,.0866),label({says:'Our pick, as a pair',pick:true}),(from+to)/2,.3,left.at[1]);pick.renderOrder=61;
 const quat=new T.Quaternion(),back=new T.Quaternion().setFromAxisAngle(v(0,1,0),-FACING),local=v(),aim=v();

 /* The way out is the way in, run backwards and faster. Then the doors close. */
 const REST=rest-at,ROOFTOP=4.3;
 const when=t=>t<=leave?Math.min(t-at,REST):REST-(REST-ROOFTOP)*ease(leave,leave+2.7,t)-1.05*ease(leave+3,leave+3.9,t);
 /* Where the camera is and what it looks at, once the slide has started. */
 function camera(t,cam,ratio,sway){
  if(t-at<=1.5)return 0;
  const s=t>leave?Math.max(ROOFTOP,when(t)):t-at,k=ease(1.5,3.3,s);
  const far=Math.max(1,1.62/ratio),K=-DOWN;
  local.set(path(s,[[1.5,-.2],[4.2,0],[9.6,0]]),path(s,[[1.5,1.7],[4.3,2.45],[5.6,1.0],[6.3,0],[7.15,-1.2],[9.6,K+.2+2.05*far]]),path(s,[[1.5,6.2],[4.3,1.35],[5.6,.42],[6.3,.16],[7.15,.4],[9.6,3.0*far]]));
  aim.set(0,path(s,[[1.5,-.5],[4.3,-.35],[5.6,-1.6],[7.15,K],[9.6,K+.12]]),path(s,[[1.5,0],[4.3,-.05],[5.6,-.16],[7.15,-.12],[9.6,-.02]]));
  local.y+=sway*.3*ease(7,9,s);
  return {k,at:local.add(hole),look:aim.add(hole),flat:ease(2.4,4.4,s)*(1-ease(7.3,9.4,s)),
   // The room looks the same way as the world, not the way the rover is parked.
   within:local.y<hole.y-.05}
 }
 // While a diagram is open the chip goes quiet, and that model's tower is part of the diagram.
 const quiet=t=>ease(rest+.1,rest+1.1,t)*(1-ease(leave+.3,leave+1.2,t));
 function draw(t,time,cam,taken=-1){
  const s=when(t);root.visible=s>0;doors.forEach(d=>{d.hinge.visible=s>0});
  if(s<=0){well.cut.value=0;return}
  clock.value=time;
  const open=ease(3.3,4.7,s),below=open>.001&&cam.position.y<hole.y-.02,depth=hole.y-cam.position.y;
  doors.forEach(d=>{d.hinge.rotation.z=-d.s*open*1.95});
  body.updateWorldMatrix(true,false);well.toBody.value.copy(body.matrixWorld).invert();well.cut.value=open>.001?1:0;
  on.value=ease(3.3,4.5,s);
  shaft.visible=pool.visible=open>.001&&s<8&&depth<SHAFT+.25;
  pool.material.uniforms.seen.value=1-ease(.05,.7,depth);
  beam.visible=!below&&open>.001;beam.material.uniforms.seen.value=open*ease(.1,1.2,-depth);
  room.visible=below;room.rotation.y=-FACING;
  if(!below)return;
  quat.copy(back).multiply(cam.quaternion);
  const hush=quiet(t);
  towers.forEach(({m,plates,plate,w,k})=>{
   const rise=ease(6.9+.22*k,8.9+.22*k,s);
   plates.forEach((p,i)=>{p.position.y=.012+i*LIFT*rise;p.visible=k!==taken;p.material.uniforms.seen.value=ease(6.4+.22*k+.07*i,7+.22*k+.07*i,s)*(1-.85*hush)});
   const tall=.1+(LAYERS-1)*LIFT*rise,front=m.at[1]>0;
   plate.position.set(m.at[0],front?.1:tall+.17,m.at[1]+(front?.62:0));
   plate.scale.setScalar(front?.82:.95);
   plate.quaternion.copy(cam.quaternion);
   plate.material.opacity=ease(8.2+.16*k,8.8+.16*k,s)*(1-hush)
  });
  band.material.uniforms.seen.value=ease(8,9,s)*(1-hush);pick.material.opacity=ease(8.6,9.3,s)*(1-hush)
 }
 return {draw,camera,when,hole,room,floor:hole.clone().add(v(0,-DOWN,0))}
}
