/* The rover's beam as an optical bench: a picture at the far end and four glass
   filters between the lens and the picture. Each filter shows a result that
   tools/story_filters.py made with DIP/main.py. Then two model scans, drawn from
   the scores that tools/story_models.py stored. Like the rest of the shot,
   everything here is a function of t alone, plus a small idle drift. */
import * as T from 'three';
import {TAU,v,mix,ease,group,geo,metal,paint,glow} from '../../shapes.mjs';

const ART=new URL('./art/filters/',import.meta.url);
const NAMES=['original','colour','median','sharpen','edges','merge2','merge3','merge4'];
const TAGS=[['Colour','g = P · f + L'],['Median','middle of 9'],['Unsharp mask','g = f + k (f − f̄)'],['Canny','|Gx| + |Gy|']];
const TINT=[0xffb45a,0x7fd8ff,0xffffff,0x9ff0d2];
export const PICTURE=v(-.2,-1.6,4.7),LENS=v(2.3,-2.6,7.4);
const FIRST=1.3,SECOND=4.7,SWEEP=2.7;       // when each scan starts after the merge slide, and its length
const HIGH=2.52,WIDE=HIGH*16/9,TURN=.2,R=.275,SPOT=[-.36,.02],BIG=3.35;

const FRAME=`varying vec2 q;void main(){q=(uv-.5)*vec2(${WIDE.toFixed(4)},${HIGH.toFixed(4)});gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const LOOK=`
 uniform sampler2D pic[8],crack,tiles;uniform vec4 spot[4];uniform vec3 wave[4];uniform float through,show,clock,plain,one,two,done,swap;uniform sampler2D other;varying vec2 q;
 float some(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 vec2 at(vec2 p){return p/vec2(${WIDE.toFixed(4)},${HIGH.toFixed(4)})+.5;}
 void main(){
  vec2 p=q;
  // A slight bend at the rim, as thick glass would give.
  for(int i=0;i<4;i++){vec2 d=q-spot[i].xy;float r=length(d)/max(spot[i].z,.001);
   if(r<1.)p-=d*.09*pow(r,7.)*spot[i].w;}
  vec2 u=clamp(at(p),0.,1.);
  vec3 c=texture2D(pic[0],u).rgb,s;float k;
  float edge=.012;
  k=spot[0].w*smoothstep(edge,-edge,length(q-spot[0].xy)-spot[0].z);c=mix(c,texture2D(pic[1],u).rgb,k);
  k=spot[1].w*smoothstep(edge,-edge,length(q-spot[1].xy)-spot[1].z);c=mix(c,texture2D(pic[2],u).rgb,k);
  k=spot[2].w*smoothstep(edge,-edge,length(q-spot[2].xy)-spot[2].z);c=mix(c,texture2D(pic[3],u).rgb,k);
  k=spot[3].w*smoothstep(edge,-edge,length(q-spot[3].xy)-spot[3].z);c=mix(c,texture2D(pic[4],u).rgb,k);
  // The merge: each result spreads out from where its filter went in.
  float lit=0.;
  #define SPREAD(i,n) k=smoothstep(.03,-.03,length(q-wave[i].xy)-wave[i].z);c=mix(c,texture2D(pic[n],u).rgb,k*step(.001,wave[i].z));\\
   lit+=smoothstep(.16,0.,abs(length(q-wave[i].xy)-wave[i].z))*step(.001,wave[i].z)*step(wave[i].z,3.4);
  SPREAD(0,1) SPREAD(1,5) SPREAD(2,6) SPREAD(3,7)
  c+=vec3(.16,.5,.42)*min(lit,1.)*.55;
  // The models: the drawn edges fade, then each scan visits 64 tiles, row by row.
  c=mix(c,texture2D(pic[6],u).rgb,plain);
  vec2 cell=min(floor(vec2(u.x,1.-u.y)*8.),7.),in8=fract(vec2(u.x,1.-u.y)*8.);
  float turn=cell.y*8.+(mod(cell.y,2.)>.5?7.-cell.x:cell.x),wall=min(min(in8.x,1.-in8.x)*1.78,min(in8.y,1.-in8.y));
  float line=smoothstep(.035,.015,wall),seen1=clamp(one-turn,0.,1.),seen2=clamp(two-turn,0.,1.),hit=texture2D(tiles,vec2((cell.x+.5)/8.,(cell.y+.5)/8.)).r;
  vec3 mint=vec3(.42,1.,.78),gold=vec3(1.,.66,.1);
  c=mix(c,mint,line*seen1*mix(.3,.13,done));
  c=mix(c,mint,hit*seen1*(.3+.6*line)*(1.-.45*done));
  c+=mint*.22*exp(-(one-turn)*.9)*step(turn,one)*step(.001,one)*step(one,63.99);
  // Inside the tile being read, the finer grid of pixels shows.
  vec2 dots=fract(u*vec2(80.,45.));float mesh=max(step(.84,dots.x),step(.84,dots.y));
  c=mix(c,gold,mesh*.5*exp(-(two-turn)*.75)*step(turn,two)*step(.001,two)*step(two,63.99));
  float mark=smoothstep(.4,.6,texture2D(crack,u).g)*step(some(floor(u*vec2(320.,180.))),seen2*1.02-.01);
  float fresh=exp(-(two-turn)*.35)*step(two,63.99);
  c=mix(c,gold*(1.+.35*fresh+.22*done*sin(clock*2.2)),mark*.86);
  // The next slide's photo comes in from the left.
  k=smoothstep(.06,-.06,u.x-swap*1.2+.08)*step(.001,swap);c=mix(c,texture2D(other,u).rgb,k);
  c+=mint*.5*exp(-abs(u.x-swap*1.2+.08)*26.)*step(.001,swap)*step(swap,.999);
  vec2 rim=vec2(${(WIDE/2).toFixed(4)},${(HIGH/2).toFixed(4)})-abs(q);
  float border=smoothstep(.022,.012,min(rim.x,rim.y));
  c=mix(c,vec3(.42,.82,.72),border*.8);
  // It is drawn in the beam from the middle outwards.
  float grow=through*smoothstep(0.,.25,show*1.3-length(q)/${(Math.hypot(WIDE,HIGH)/2).toFixed(4)});
  gl_FragColor=vec4(c,grow);
  #include <colorspace_fragment>
 }`;

function tagFor([name,rule]){
 const map=paint(512,176,(c,w,h)=>{
  c.clearRect(0,0,w,h);c.fillStyle='rgba(4,20,25,.88)';c.strokeStyle='rgba(186,237,226,.6)';c.lineWidth=3;
  c.beginPath();c.roundRect(4,4,w-8,h-8,26);c.fill();c.stroke();
  c.textAlign='center';c.fillStyle='#eafaf3';c.font='600 66px DM, sans-serif';c.fillText(name,w/2,76);
  c.fillStyle='#a5ecd6';c.font='500 52px DM, sans-serif';c.fillText(rule,w/2,138)
 });
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false,fog:false})
}

/* a: the stop times for the first filter, each later filter, and the merge. */
export function makeFilters(scene,renderer,{show,starts,merge,scan,inside}){
 const root=group(scene),normal=v(Math.sin(TURN),0,Math.cos(TURN));
 const right=v(Math.cos(TURN),0,-Math.sin(TURN)),axis=PICTURE.clone().sub(LENS).normalize();
 const flat=new T.Quaternion().setFromUnitVectors(v(0,0,1),normal),across=new T.Quaternion().setFromUnitVectors(v(0,0,1),axis.clone().negate());
 const rest=across.clone().slerp(flat,.72);
 const blank=new T.DataTexture(new Uint8Array([10,40,46,255]),1,1);blank.needsUpdate=true;
 const u={pic:{value:NAMES.map(()=>blank)},spot:{value:NAMES.slice(0,4).map(()=>new T.Vector4(0,0,.001,0))},
  wave:{value:NAMES.slice(0,4).map(()=>v())},show:{value:0},clock:{value:0},
  crack:{value:blank},tiles:{value:blank},plain:{value:0},one:{value:0},two:{value:0},done:{value:0},swap:{value:0},through:{value:1},other:{value:blank}};
 const picture=geo(root,new T.PlaneGeometry(WIDE,HIGH),new T.ShaderMaterial({uniforms:u,vertexShader:FRAME,fragmentShader:LOOK,transparent:true}));
 picture.position.copy(PICTURE);picture.quaternion.copy(flat);picture.renderOrder=3;
 const halo=glow(root,PICTURE.x-normal.x*.3,PICTURE.y,PICTURE.z-normal.z*.3,1,0x3fb8a8,0);halo.scale.set(WIDE*2,HIGH*2.3,1);halo.renderOrder=2;

 const steel=metal(0xc9d6d4,.24,.92),dark=metal(0x1c2a2d,.5,.7);
 const discs=TAGS.map((words,i)=>{
  const g=group(root),dock=v(-1.02+.665*i,-2.58-.012*i,7.05+.07*i);
  geo(g,new T.TorusGeometry(R,.019,16,72),steel);geo(g,new T.TorusGeometry(R+.02,.009,10,72),dark,0,0,-.007);
  const glass=geo(g,new T.CircleGeometry(R,64),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
   uniforms:{tint:{value:new T.Color(TINT[i])},clear:{value:0},seen:{value:1}},
   vertexShader:'varying vec2 p;varying vec3 n,e;void main(){p=position.xy/'+R.toFixed(3)+';vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
   fragmentShader:`uniform vec3 tint;uniform float clear,seen;varying vec2 p;varying vec3 n,e;void main(){
    float r=length(p),face=abs(dot(normalize(n),normalize(e)));
    float sheen=smoothstep(.09,0.,abs(p.x+p.y*.6+.42))*.5+smoothstep(.04,0.,abs(p.x+p.y*.6+.2))*.3;
    float a=mix(.13+.16*pow(r,3.)+.2*(1.-face),.02+.1*pow(r,8.),clear)+sheen*.2*(1.-.6*clear);
    gl_FragColor=vec4(tint*.9,a*seen);
    #include <colorspace_fragment>
   }`}));
  glass.renderOrder=5;
  const plate=geo(g,new T.PlaneGeometry(.6,.206),tagFor(words),0,-R-.15,.01);plate.renderOrder=8;
  return {g,dock,glass:glass.material.uniforms,plate,at:v(),far:0}
 });
 // The pointer: a slim arrow that looks down at one filter at a time.
 const mint=new T.MeshBasicMaterial({color:0xaef5dc,transparent:true,toneMapped:false,fog:false});
 const arrow=group(root);
 const tip=geo(arrow,new T.ConeGeometry(.085,.19,4),mint,0,.095,0);tip.rotation.x=Math.PI;
 geo(arrow,new T.CylinderGeometry(.017,.017,.26,10),mint,0,.31,0);
 const shine=glow(arrow,0,.14,0,.7,0x86f5d2,.0);
 // The scanners: one square frame for each model, the size of a tile.
 const TW=WIDE/8,TH=HIGH/8;
 const scanners=[['Model 1','pipe or not?',0x8ff5d0],['Model 2','crack or not?',0xffb545]].map(([name,asks,colour],i)=>{
  const g=group(root),bar=new T.MeshBasicMaterial({color:colour,transparent:true,toneMapped:false,fog:false,depthTest:false});
  const w=TW*1.22,h=TH*1.3,b=.026;
  for(const [bw,bh,x,y] of [[w,b,0,h/2],[w,b,0,-h/2],[b,h+b,-w/2,0],[b,h+b,w/2,0]]){const m=geo(g,new T.BoxGeometry(bw,bh,.05),bar,x,y,0);m.renderOrder=9}
  const pane=geo(g,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:colour,transparent:true,opacity:.1,depthWrite:false,depthTest:false,toneMapped:false,fog:false}));pane.renderOrder=8;
  const plate=geo(g,new T.PlaneGeometry(.8,.275),tagFor([name,asks]),0,h/2+.2,.03);plate.renderOrder=10;plate.material.depthTest=false;
  const shine=glow(g,0,0,-.02,1.3,colour,0);
  return {g,bar,pane,plate,shine,from:scan.at+(i?SECOND:FIRST),to:scan.at+(i?SECOND:FIRST)+SWEEP}
 });
 const last=merge.at,side=v().crossVectors(axis,v(0,1,0)).normalize();if(side.z<0)side.negate();
 const eye=v(),spotAt=v(),q=new T.Quaternion();
 let ready=false;

 function place(i,t,clock){
  const d=discs[i],from=starts[i],back=starts[i+1]??last;
  const go=ease(from+.85,from+2.15,t)*(1-ease(back,back+1,t));
  const fly=ease(last+1.15+.62*i,last+1.9+.62*i,t),out=ease(show+.7+.22*i,show+1.9+.22*i,t);
  spotAt.copy(PICTURE).addScaledVector(right,SPOT[0]).addScaledVector(normal,.13);spotAt.y+=SPOT[1];
  // Out of the lens, along the beam, around the others and onto the picture.
  d.at.copy(LENS).lerp(d.dock,out);
  d.at.lerp(spotAt,go).addScaledVector(side,Math.sin(Math.PI*go)*.3);
  d.at.lerp(spotAt.addScaledVector(normal,-.12),fly);
  d.at.y+=.025*Math.sin(clock*.9+i*1.7)*(1-fly)*out;
  d.g.position.copy(d.at);
  const facing=Math.max(go,fly);
  d.g.quaternion.copy(rest).slerp(flat,facing);
  const scale=mix(mix(.12,1,out),BIG,facing)*(1+.25*ease(.8,1,fly));d.g.scale.setScalar(scale);
  const seen=ease(show+.7+.22*i,show+1+.22*i,t)*(1-ease(.86,1,fly));
  d.g.visible=seen>.002;d.glass.seen.value=seen;d.glass.clear.value=go;
  d.plate.material.opacity=out*(1-ease(.1,.5,fly))*(1-ease(.15,.6,go));
  d.size=scale*R;
  // What the glass covers, measured in the picture's own plane.
  const near=eye.copy(d.at).sub(PICTURE),gap=near.dot(normal);
  u.spot.value[i].set(near.dot(right),near.y,scale*R,ease(.55,.2,Math.abs(gap))*ease(.0,.5,go)*(1-ease(last+1,last+1.1,t)));
  const spread=ease(last+1.8+.62*i,last+2.75+.62*i,t);
  u.wave.value[i].set(SPOT[0],SPOT[1],spread*3.5)
 }
 /* Row by row, turning round at each end. Returns how many tiles have been read. */
 function sweep(s,t,clock){
  const read=64*Math.max(0,Math.min(1,(t-s.from)/(s.to-s.from))),row=Math.min(7,Math.floor(read/8)),f=read-8*row;
  const col=Math.max(0,Math.min(7,f-.5)),x=(row%2?7-col:col)-3.5,y=3.5-row-(row<7?ease(7.45,8,f):0);
  const on=ease(s.from-.75,s.from-.1,t)*(1-ease(s.to+.05,s.to+.5,t));
  s.g.visible=on>.002;
  if(s.g.visible){
   spotAt.copy(PICTURE).addScaledVector(right,x*TW).addScaledVector(normal,.12);spotAt.y+=y*TH;
   const out=ease(s.from-.75,s.from-.05,t);
   s.g.position.copy(LENS).lerp(spotAt,out);s.g.quaternion.copy(across).slerp(flat,out);s.g.scale.setScalar(mix(.15,1,out));
   s.bar.opacity=on;s.pane.material.opacity=.1*on;s.plate.material.opacity=on;s.shine.material.opacity=.34*on;
   // The label swaps to below the frame on the top rows, where it would leave the picture.
   s.plate.position.y=mix(TH*.65+.2,-TH*.65-.2,ease(1.6,2.6,y))
  }
  return read
 }
 function draw(t,clock,camera){
  root.visible=ready&&t>show;if(!root.visible)return;
  u.show.value=ease(show+.4,show+2.1,t);u.clock.value=clock;
  // Going inside: the photo changes, then thins out as the camera passes through it.
  u.swap.value=ease(inside.at+.1,inside.at+1.2,t);u.through.value=t>inside.at?ease(.5,4.4,camera.position.z-PICTURE.z):1;picture.visible=u.through.value>.002;
  // From here it is glass in front of the sheets, so it is drawn after them and hides nothing.
  picture.material.depthWrite=t<=inside.at;picture.renderOrder=t>inside.at?25:3;
  halo.material.opacity=(.2*u.show.value+.16*ease(last+1.8,last+4,t))*(1-ease(inside.at+1.2,inside.at+2.8,t));
  for(let i=0;i<4;i++)place(i,t,clock);
  u.plain.value=ease(scan.at+.05,scan.at+.9,t);
  u.one.value=sweep(scanners[0],t,clock);u.two.value=sweep(scanners[1],t,clock);
  u.done.value=ease(scanners[1].to,scanners[1].to+.8,t);
  // Which filter the pointer is over. Between two, it travels.
  let n=0;for(let i=1;i<4;i++)n+=ease(starts[i]+.15,starts[i]+.95,t);
  const a=discs[Math.floor(n)],b=discs[Math.min(3,Math.floor(n)+1)],m=n%1;
  const on=ease(starts[0]+.1,starts[0]+.6,t)*(1-ease(last,last+.5,t));
  arrow.visible=on>.002;
  arrow.position.set(mix(a.at.x,b.at.x,m),mix(a.at.y+a.size,b.at.y+b.size,m)+.07+.035*Math.sin(clock*2.6)+.5*(1-on)+.22*Math.sin(Math.PI*m),mix(a.at.z,b.at.z,m)+.04);
  arrow.quaternion.setFromAxisAngle(eye.set(0,1,0),Math.atan2(camera.position.x-arrow.position.x,camera.position.z-arrow.position.z)+Math.PI/4);
  mint.opacity=on;shine.material.opacity=.5*on
 }
 async function load(){
  const loader=new T.TextureLoader();
  const [maps,marks,said]=await Promise.all([Promise.all(NAMES.map(n=>loader.loadAsync(new URL(n+'.webp',ART).href))),
   loader.loadAsync(new URL('crack.webp',ART).href),fetch(new URL('scan.json',ART)).then(r=>{if(!r.ok)throw Error('no scan.json');return r.json()})]);
  marks.anisotropy=8;renderer.initTexture(marks);
  const one=said.model1,grid=new Uint8Array(one.scores.flat().flatMap(p=>[p>=one.threshold?255:0,0,0,255]));
  if(grid.length!==256)throw Error('scan.json is incomplete');
  const flags=new T.DataTexture(grid,8,8);flags.needsUpdate=true;
  u.crack.value=marks;u.tiles.value=flags;
  for(const m of maps){m.colorSpace=T.SRGBColorSpace;m.anisotropy=8;renderer.initTexture(m)}
  u.pic.value=maps;ready=true
 }
 return {draw,load,root,other:u.other,wake(){ready=true},rest(){ready=false}}
}
