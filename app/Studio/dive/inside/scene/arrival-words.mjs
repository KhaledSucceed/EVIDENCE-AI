/* One Arabic request, thrown out of the rover's camera as a hologram. A word
   that hides its "not" comes apart, a pointer visits each part and its role
   appears, and an X lands on the part that means "not". The parts and roles
   are what the project's own tagger returned for this sentence.
   Everything is a function of t, so it also runs backwards. */
import * as T from 'three';
import {v,mix,ease,group,geo,paint,glow} from '../../shapes.mjs';
import {eye} from '../../vehicle.mjs';
import {PARK,FACING} from './arrival-chip.mjs';

const MINT='#a5f0d6',BLUE='#bcd6ff',GREY='#d6d8cc',GOLD='#ffd08e';
const SAID=['حسّن','الصورة','ومتتبعش','الحيطة'],JOINED=2;
// part, role, colour, the written word it came from, share of the row
const PARTS=[['حسن','Requested',MINT,0,1.02],['الصورة','Target',BLUE,1,.98],['و','Other',GREY,2,.8],['ما','Negative cue',GOLD,2,1.16],['تتبع','Forbidden',GOLD,2,1.02],['ش','Other',GREY,2,.8],['الحيطة','Target',BLUE,3,1.02]];
const half=[2.05,.98],NOT=3,WIDE=3.9,TALL=.62,GAP=.045,ROW=-.5,SAY=.52;
const ARABIC='"Geeza Pro","Noto Naskh Arabic","Segoe UI",Tahoma,Arial,sans-serif';
export const PASS='varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export const HOLO=`float beam(vec2 q,float clock,float n){return .86+.14*sin(q.y*n-clock*5.)+.05*sin(clock*23.);}`;
export const SPAN={out:2.7,fire:4.2,fall:5.1,read:6.1,each:.6,cross:10.75,end:12};

/* The pieces both holograms are made of. */
// A dark sheet, so the words read against the sea.
export function makeSheet(panel,clock,[w,h],dark=.8){
 const m=geo(panel,new T.PlaneGeometry(w*2,h*2),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{seen:{value:0},clock},vertexShader:PASS,
  fragmentShader:`uniform float seen,clock;varying vec2 q;void main(){
   vec2 e=min(q,1.-q)*vec2(2.,1.);float d=min(e.x,e.y),rim=smoothstep(.014,.004,d),glow=exp(-d*16.)*.22;
   float line=smoothstep(.02,0.,abs(q.y-fract(clock*.11)))*.12;
   gl_FragColor=vec4(vec3(.001,.012,.016)+vec3(.35,1.,.82)*(rim*.4+glow*.4+line),(${dark.toFixed(2)}+${(.96-dark).toFixed(2)}*rim)*seen);
   #include <colorspace_fragment>
  }`}),0,0,-.02);m.renderOrder=70;return m
}
// The written sentence, wiped in from the side it is read from.
export function makeLine(panel,clock,map,w,h,y,ltr){
 const m=geo(panel,new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{map:{value:map},seen:{value:0},clock},vertexShader:PASS,
  fragmentShader:`uniform sampler2D map;uniform float seen,clock;varying vec2 q;${HOLO}
  void main(){vec4 m=texture2D(map,q);float wipe=smoothstep(0.,.12,seen*1.12-(${ltr?'q.x':'1.-q.x'}));
   gl_FragColor=vec4(m.rgb*beam(q,clock,150.),m.a*wipe);
   #include <colorspace_fragment>
  }`}),0,y,0);m.renderOrder=72;return m
}
// One part of the sentence with its role under it.
export function makeTile(panel,clock,{w,tall,word,role,colour,split=0,font=ARABIC,rtl=true,y=0,order=74}){
 const px=Math.round(520*w/tall);
 const map=paint(px,520,(c,W,H)=>{
  c.clearRect(0,0,W,H);c.textAlign='center';c.fillStyle=colour;c.textBaseline='alphabetic';
  c.save();if(rtl)c.direction='rtl';let size=190;do c.font=`600 ${size}px ${font}`;while(c.measureText(word).width>W-70&&(size-=6)>90);c.fillText(word,W/2,232);c.restore();
  c.font='600 80px DM, sans-serif';c.fillText(role,W/2,418,W-30)
 });
 const m=geo(panel,new T.PlaneGeometry(w,tall),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,
  uniforms:{map:{value:map},seen:{value:0},said:{value:0},lit:{value:0},clock,tint:{value:new T.Color(colour)},split:{value:split}},vertexShader:PASS,
  fragmentShader:`uniform sampler2D map;uniform float seen,said,lit,clock,split;uniform vec3 tint;varying vec2 q;${HOLO}
  void main(){vec4 m=texture2D(map,q);m.a*=q.y<.4?said:1.;
   vec2 e=min(q,1.-q)*vec2(${(w/tall).toFixed(3)},1.);float rim=smoothstep(.022,.0,min(e.x,e.y)),foot=smoothstep(.035,.028,q.y);
   vec3 back=mix(vec3(.001,.016,.02),vec3(.02,.013,.004),split)+tint*(.01+.075*lit);
   vec3 c=mix(back,tint,max(rim*(.3+.7*lit),foot*mix(.45,1.,max(split,lit))));
   c=mix(c,m.rgb,m.a)*beam(q,clock,95.);
   gl_FragColor=vec4(c,max(.84,m.a)*seen);
   #include <colorspace_fragment>
  }`}),0,y,0);
 m.renderOrder=order;return m
}
// Light from the lens to the corners of the hologram.
export function makeFan(root,clock,lens){
 const cone=new T.BufferGeometry(),corner=v();
 cone.setAttribute('position',new T.BufferAttribute(new Float32Array(36),3));
 cone.setAttribute('uv',new T.BufferAttribute(new Float32Array(Array(4).fill([.5,0,0,1,1,1]).flat()),2));
 const fan=geo(root,cone,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{seen:{value:0},clock},vertexShader:PASS,
  fragmentShader:`uniform float seen,clock;varying vec2 q;void main(){
   float far=q.y,ray=.6+.4*sin((q.x-.5)/max(q.y,.03)*46.+clock*.8);
   float a=(.3*pow(1.-far,2.)+.034)*ray*smoothstep(0.,.08,seen*1.1-far);
   gl_FragColor=vec4(vec3(.36,1.,.82)*a,1.);
   #include <colorspace_fragment>
  }`}));fan.frustumCulled=false;fan.renderOrder=68;
 const spark=glow(root,lens.x,lens.y,lens.z+.06,1.5,0x9dffe0,0);spark.renderOrder=69;
 function reach(panel,half){
  const c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>corner.set(i*half[0],j*half[1],-.02).applyMatrix4(panel.matrix).clone()),p=cone.attributes.position;
  for(let i=0;i<4;i++){p.setXYZ(i*3,lens.x,lens.y,lens.z);p.setXYZ(i*3+1,...c[i]);p.setXYZ(i*3+2,...c[(i+1)%4])}
  p.needsUpdate=true
 }
 return {fan,spark,reach}
}
// The pointer, the same one that chose the filters.
export function makePointer(panel){
 const mint=new T.MeshBasicMaterial({color:0xaef5dc,transparent:true,depthTest:false,toneMapped:false,fog:false}),arrow=group(panel);
 const tip=geo(arrow,new T.ConeGeometry(.075,.15,4),mint,0,.075,0);tip.rotation.x=Math.PI;tip.renderOrder=78;
 geo(arrow,new T.CylinderGeometry(.015,.015,.17,10),mint,0,.22,0).renderOrder=78;
 const shine=glow(arrow,0,.1,0,.55,0x86f5d2,0);shine.renderOrder=77;shine.material.depthTest=false;
 return {arrow,show(on){arrow.visible=on>.002;mint.opacity=on;shine.material.opacity=.45*on}}
}
// One drawn stroke of light, red unless told otherwise.
export function makeStroke(panel,w,h,x,y,angle,colours=['1.,.1,.07','1.,.3,.22']){
 const m=geo(panel,new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{drawn:{value:0}},vertexShader:PASS,
  fragmentShader:`uniform float drawn;varying vec2 q;void main(){
   float side=abs(q.y-.5)*2.,ends=smoothstep(0.,.05,q.x)*smoothstep(1.,.95,q.x),on=smoothstep(0.,.03,drawn*1.04-q.x)*ends;
   float core=smoothstep(.42,.3,side),halo=pow(max(0.,1.-side),2.)*.5;
   gl_FragColor=vec4(mix(vec3(${colours[0]}),vec3(${colours[1]}),core),max(core,halo)*on);
   #include <colorspace_fragment>
  }`}),x,y,.01);
 m.rotation.z=angle;m.renderOrder=80;return m
}

export function makeWords(scene,{at}){
 const root=group(scene,...PARK);root.rotation.y=FACING;
 // The panel floats over the rover and is tipped to face the camera.
 const middle=v(0,2.02,2.75);
 const panel=group(root,...middle),lens=v(...eye).add(v(0,0,.05));
 const clock={value:0};
 const slots=[];let x=WIDE/2;const room=WIDE-GAP*(PARTS.length-1),sum=PARTS.reduce((s,p)=>s+p[4],0);
 for(const p of PARTS){const w=room*p[4]/sum;slots.push({x:x-w/2,w});x-=w+GAP}

 // The sentence as it was written, right to left.
 const from=[],line=paint(2048,340,(c,w,h)=>{
  c.clearRect(0,0,w,h);c.direction='rtl';c.textAlign='right';c.textBaseline='alphabetic';c.font='600 160px '+ARABIC;
  const space=52,wide=SAID.map(s=>c.measureText(s).width),all=wide.reduce((a,b)=>a+b,0)+space*(SAID.length-1);
  let right=w/2+all/2;
  SAID.forEach((s,i)=>{
   c.fillStyle=i===JOINED?GOLD:'#f4fbf6';c.fillText(s,right,212);
   if(i===JOINED)c.fillRect(right-wide[i],286,wide[i],9);
   from.push(((right-wide[i]/2)/w-.5)*WIDE);right-=wide[i]+space
  })
 });
 const sheet=makeSheet(panel,clock,half),say=makeLine(panel,clock,line,WIDE,WIDE*340/2048,SAY);

 const tiles=PARTS.map(([word,role,colour,home],i)=>makeTile(panel,clock,{w:slots[i].w,tall:TALL,word,role,colour,split:home===JOINED?1:0,y:ROW,order:74+i*.1}));
 const {fan,spark,reach}=makeFan(root,clock,lens),{arrow,show}=makePointer(panel);
 // The X, one stroke after the other.
 const strokes=[-1,1].map(s=>makeStroke(panel,.52,.1,slots[NOT].x,ROW+TALL*.17,s*.68+(s>0?Math.PI:0)));

 const flat=new T.Quaternion(),spinY=new T.Quaternion().setFromAxisAngle(v(0,1,0),-FACING);
 /* Where the camera ends up, in the world, for this shape of screen. */
 function view(ratio){
  const back=Math.max(4.5,WIDE/(.43*2*Math.tan(25*Math.PI/180)*ratio));
  const aim=v(middle.x,middle.y-.78,middle.z-.2),from=aim.clone().add(v(-.06,.2,1).normalize().multiplyScalar(back));
  const turn=p=>p.applyAxisAngle(v(0,1,0),FACING).add(PARK);
  return {at:turn(from),look:turn(aim)}
 }
 let shape=0;
 function face(ratio){
  if(shape===ratio)return;shape=ratio;
  // Turn the panel to the camera's resting place, then stretch the light to its corners.
  const a=view(ratio);flat.setFromRotationMatrix(new T.Matrix4().lookAt(a.at,a.look,v(0,1,0)));
  panel.quaternion.copy(spinY).multiply(flat);panel.updateMatrix();
  reach(panel,half)
 }
 function draw(t,time,ratio){
  const s=t-at;root.visible=s>SPAN.fire-.4&&s<SPAN.end+.8;if(!root.visible)return;
  clock.value=time;face(ratio);
  // The next slide's hologram takes its place.
  const stay=1-ease(SPAN.end+.05,SPAN.end+.75,s);
  const fire=ease(SPAN.fire,SPAN.fire+.8,s);
  fan.material.uniforms.seen.value=fire*stay;spark.material.opacity=.85*stay*ease(SPAN.fire-.35,SPAN.fire+.1,s)*(.9+.1*Math.sin(time*9));
  sheet.material.uniforms.seen.value=stay*ease(SPAN.fire+.3,SPAN.fire+1,s);
  say.material.uniforms.seen.value=stay*ease(SPAN.fire+.45,SPAN.fire+1.25,s);
  // Which part the pointer is on: along the row, then back to the "not".
  let n=0;for(let i=1;i<PARTS.length;i++){const q=SPAN.read+SPAN.each*i;n+=ease(q-.2,q+.1,s)}
  const home=ease(SPAN.cross-.55,SPAN.cross-.05,s),spot=Math.min(PARTS.length-1,Math.floor(n)),next=Math.min(PARTS.length-1,spot+1);
  const px=mix(mix(slots[spot].x,slots[next].x,n-spot),slots[NOT].x,home);
  const shown=ease(SPAN.read-.35,SPAN.read,s)*(1-ease(SPAN.cross-.05,SPAN.cross+.25,s));
  const crossed=ease(SPAN.cross+.05,SPAN.cross+.7,s);
  tiles.forEach((m,i)=>{
   const u=m.material.uniforms,go=ease(SPAN.fall+.05*i,SPAN.fall+.6+.05*i,s),q=SPAN.read+SPAN.each*i;
   m.position.set(mix(from[PARTS[i][3]],slots[i].x,go),mix(SAY-.12,ROW,go),0);m.scale.setScalar(mix(.35,1,go));
   u.seen.value=stay*ease(.05,.7,go);u.said.value=ease(q-.05,q+.2,s);
   const under=Math.max(0,1-Math.abs(px-slots[i].x)/(slots[i].w*.6))*shown;
   // Once the "not" is crossed, the verb it forbids stays lit.
   u.lit.value=Math.max(under,i===NOT+1?crossed*.75:0,i===NOT?crossed*.5:0)
  });
  show(shown);arrow.position.set(px,ROW+TALL/2+.03+.022*Math.sin(time*2.6)+.2*(1-shown),.02);
  strokes[0].material.uniforms.drawn.value=stay*ease(SPAN.cross+.05,SPAN.cross+.35,s);
  strokes[1].material.uniforms.drawn.value=stay*ease(SPAN.cross+.4,SPAN.cross+.7,s)
 }
 return {draw,view}
}
