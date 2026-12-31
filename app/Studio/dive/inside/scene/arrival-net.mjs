/* The pipe model, ConvNeXt-Atto, as a diagram of squares. The photo at the top left
   goes through four stages, then turns the corner into our layer and the 64 tiles.
   One block is opened at the top right. The photo, the four maps, the 64 scores and
   the marked tiles are real (tools/story_inside.py). The light and the patterns in
   the opened block are drawn. Everything is a function of t, so it runs backwards. */
import * as T from 'three';
import {v,mix,ease,group,geo,paint} from '../../shapes.mjs';
import {PASS,makeSheet} from './arrival-words.mjs';
import {square} from './arrival-model.mjs';
import {DEEP,WIDE,HIGH,TURN,SIDES} from './arrival-inside.mjs';

export const NET={open:.7,rows:2.1,loop:3.3,each:.4,head:8.1,tiles:9,end:10.6};
const BLOCKS=[2,2,6,2],TOTAL=12,FINE=800,FONT='DM, sans-serif',half=[1.56,1.1];
const COL=[-1.13,-.4,.33,1.06],SIDE=.46,ROW=.08,BACK=[.018,.011];     // the four stages, and the step between two blocks
const PHOTO=[-1.1,.745,.72,.405],OPEN=[.49,.755,1.98,.56],OWN=[1.06,-.665,.42],OUT=[.07,-.69,1.13,.63];
const STEPS=['7 × 7 filter','Normalise','Widen × 4','Narrow','Add'];
const RAMP=`vec3 ramp(float x){vec3 a=vec3(.004,.022,.034),b=vec3(.006,.108,.128),c=vec3(.155,.83,.58),d=vec3(1.,.67,.22);
 x*=3.;return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):mix(c,d,x-2.);}`;
const glass=(uniforms,fragmentShader)=>new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,vertexShader:PASS,uniforms,fragmentShader:fragmentShader+`
  #include <colorspace_fragment>
 }`});

/* at: when the slide starts. from: the picture slide 11 flew into. given: its textures. */
export function makeNet(scene,{at,from,given}){
 const root=group(scene),panel=group(root),clock={value:0},mint=new T.Color(0x5fe8c0);
 const sheet=makeSheet(panel,clock,half,.9);sheet.position.set(0,0,-.02);
 const text=(c,words,x,y,size,colour,align='center')=>{c.font=`600 ${size}px ${FONT}`;c.fillStyle=colour;c.textAlign=align;c.textBaseline='middle';c.fillText(words,(x+half[0])*FINE,(half[1]-y)*FINE)};
 const white='#eaf5ef',soft='#9fd0c4';
 const ink=geo(panel,new T.PlaneGeometry(half[0]*2,half[1]*2),glass({seen:{value:0},stay:{value:1},map:{value:paint(half[0]*2*FINE,half[1]*2*FINE,(c,w,h)=>{
  c.clearRect(0,0,w,h);
  text(c,'Input photo',PHOTO[0],1.005,52,white);
  text(c,'Cut into 4 × 4',PHOTO[0]+.1,.482,46,soft,'left');
  SIDES.forEach(([side,maps],i)=>{text(c,`${side} × ${side}`,COL[i],-.215,50,white);text(c,`${maps} maps`,COL[i],-.295,46,soft)});
  STEPS.forEach((s,i)=>text(c,s,step(i),.535,44,i?white:'#ffd08e'));
  text(c,'Our layer',OWN[0],-.93,50,white);text(c,'1 score per tile',OWN[0],-1.0,42,soft);
  const x=OUT[0]-OUT[2]/2-.07;text(c,'Output',x,-.6,56,white,'right');text(c,'64 tiles',x,-.7,48,soft,'right');text(c,'Gold means pipe',x,-.79,48,'#ffd08e','right')
 })}},`uniform sampler2D map;uniform float seen,stay;varying vec2 q;void main(){vec4 m=texture2D(map,q);gl_FragColor=vec4(m.rgb,m.a*stay*smoothstep(0.,.12,seen*1.12-(1.-q.y)));`),0,0,.01);ink.renderOrder=82;

 // The photo leaves the answer of the last slide and becomes the input.
 const photo=geo(root,new T.PlaneGeometry(1,1),glass({photo:given.photo,seen:{value:0},lit:{value:0},size:{value:new T.Vector2()}},`uniform sampler2D photo;uniform float seen,lit;uniform vec2 size;varying vec2 q;void main(){
  vec2 e=min(q,1.-q)*size;float rim=smoothstep(.011,.004,min(e.x,e.y));
  gl_FragColor=vec4(mix(texture2D(photo,q).rgb*(1.+.35*lit),vec3(.42,.82,.72),rim*.85),seen);`));photo.renderOrder=81;

 // One plate for each block. The front one shows a real map of that stage.
 const plate=(w,h,x,y,order,tint=mint)=>{const m=geo(panel,new T.PlaneGeometry(w,h),glass({seen:{value:0},lit:{value:0},tint:{value:new T.Color(tint)},size:{value:new T.Vector2(w,h)}},`uniform float seen,lit;uniform vec3 tint;uniform vec2 size;varying vec2 q;void main(){
  vec2 e=min(q,1.-q)*size;float rim=smoothstep(.009,.003,min(e.x,e.y));
  gl_FragColor=vec4(vec3(.002,.018,.022)+tint*(.05*lit+rim*(.4+.9*lit)),seen*(.86+.14*rim));`),x,y,0);m.renderOrder=order;return m};
 const stages=BLOCKS.map((n,i)=>{
  const plates=Array.from({length:n},(_,k)=>plate(SIDE,SIDE,COL[i]+(n-1-k)*BACK[0],ROW+(n-1-k)*BACK[1],74+k*.1));
  const face=geo(panel,new T.PlaneGeometry(SIDE-.02,SIDE-.02),glass({maps:given.maps,seen:{value:0},read:{value:0},lit:{value:0}},`uniform sampler2D maps;uniform float seen,read,lit;varying vec2 q;${RAMP}
   float some(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   void main(){
    float side=${SIDES[i][0]}.;vec2 cell=floor(q*side),f=fract(q*side);
    float x=texture2D(maps,vec2((cell.x+.5)/side/4.,1.-(${i}.+1.-(cell.y+.5)/side)/4.)).r;
    float on=smoothstep(0.,.12,read*1.25-((side-cell.y)/side*.8+some(cell+${i*7}.)*.2));
    float line=side<40.?smoothstep(0.,.07,min(min(f.x,1.-f.x),min(f.y,1.-f.y))):1.;
    vec3 c=ramp(x)*mix(.62,1.,line)*(1.+.25*lit)+vec3(.3,1.,.75)*.5*on*(1.-on);
    gl_FragColor=vec4(c,seen*on);`),COL[i],ROW,.002);face.renderOrder=75;
  const name=geo(panel,new T.PlaneGeometry(.4,.1),new T.MeshBasicMaterial({map:paint(320,80,(c,w,h)=>{c.clearRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.font='600 54px '+FONT;c.fillText(`Stage ${i+1}`,w/2,h/2)}),transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false,fog:false}),COL[i],ROW+SIDE/2+(i===2?.105:.075),.01);name.renderOrder=82;
  const start=BLOCKS.slice(0,i).reduce((a,b)=>a+b,0);
  return {plates,face,name,start,n}
 });

 // One block, opened.
 const box=plate(OPEN[2],OPEN[3],OPEN[0],OPEN[1],74,0xffc36a),steps=STEPS.map((_,i)=>square(panel,clock,[.21,.29,.33,.15,.29][i],[.21,.06,.21,.21,.06][i],step(i),.71,[[7,7],[10,1],[16,10],[7,10],[10,1]][i],[0xffc36a,0x56d9ff,0x8dff7a,0x8dff7a,0x56d9ff][i],78));
 function step(i){return OPEN[0]-.78+.39*i}
 const strip=paint(960,TOTAL*96,(c,w,h)=>{c.clearRect(0,0,w,h);c.textAlign='left';c.textBaseline='middle';c.fillStyle='#ffd08e';c.font='700 58px '+FONT;
  for(let b=0,i=0;i<4;i++)for(let k=0;k<BLOCKS[i];k++,b++)c.fillText(`Block ${b+1} of ${TOTAL} · in stage ${i+1}`,6,b*96+48)});
 strip.repeat.set(1,1/TOTAL);
 const count=geo(panel,new T.PlaneGeometry(1.2,.12),new T.MeshBasicMaterial({map:strip,transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false,fog:false}),OPEN[0]-OPEN[2]/2+.65,.965,.01);count.renderOrder=82;

 // Arrows: where the squares go next. The last of the six points left.
 const arrow=(x,y,long,angle)=>{const m=geo(panel,new T.PlaneGeometry(long,.09),glass({seen:{value:0},lit:{value:0},reach:{value:long/.09}},`uniform float seen,lit,reach;varying vec2 q;void main(){
   vec2 p=vec2((q.x-1.)*reach,abs(q.y-.5));float shaft=smoothstep(.07,.03,p.y)*step(p.x,-.3),head=smoothstep(.06,.0,abs(p.y+p.x*.62+.05)-.045)*step(-.62,p.x)*step(p.y,.45);
   float a=max(shaft,head);gl_FragColor=vec4(mix(vec3(.45,.86,.75),vec3(1.,.82,.5),lit)*(.75+.6*lit),a*seen);`),x,y,.005);m.rotation.z=angle;m.renderOrder=83;return m};
 const gap=i=>{const left=COL[i]+SIDE/2+(BLOCKS[i]-1)*BACK[0]+.015,right=COL[i+1]-SIDE/2-.015;return arrow((left+right)/2,ROW,right-left,0)};
 const down=-Math.PI/2,arrows=[arrow(PHOTO[0],.482,.1,down),gap(0),gap(1),gap(2),arrow(OWN[0],-.39,.1,down),arrow((OWN[0]-OWN[2]/2+OUT[0]+OUT[2]/2)/2,OUT[1],OWN[0]-OWN[2]/2-OUT[0]-OUT[2]/2-.04,Math.PI)];
 // When each arrow lights up.
 const fires=[NET.loop-.35,...[2,4,10].map(b=>NET.loop+b*NET.each),NET.head+.15,NET.tiles-.05];

 const own=geo(panel,new T.PlaneGeometry(OWN[2],OWN[2]),glass({tiles:given.tiles,seen:{value:0},read:{value:0}},`uniform sampler2D tiles;uniform float seen,read;varying vec2 q;${RAMP}
  void main(){vec2 u=q*8.,cell=min(floor(u),7.),f=fract(u);float line=smoothstep(.02,.09,min(min(f.x,1.-f.x),min(f.y,1.-f.y)));
   float s=texture2D(tiles,vec2(cell.x+.5,7.5-cell.y)/8.).g,on=smoothstep(0.,1.,read*9.-(7.-cell.y));
   vec2 e=min(q,1.-q);float rim=smoothstep(.02,.008,min(e.x,e.y));
   gl_FragColor=vec4(mix(ramp(mix(.12,.2+.8*s,on))*line,vec3(.42,.82,.72),rim*.7),seen);`),OWN[0],OWN[1],0);own.renderOrder=78;
 const out=geo(panel,new T.PlaneGeometry(OUT[2],OUT[3]),glass({photo:given.photo,tiles:given.tiles,seen:{value:0},read:{value:0},clock},`uniform sampler2D photo,tiles;uniform float seen,read,clock;varying vec2 q;void main(){
   vec2 u=vec2(q.x,1.-q.y)*8.,cell=min(floor(u),7.),f=fract(u);
   float wall=min(min(f.x,1.-f.x)*1.78,min(f.y,1.-f.y)),line=smoothstep(.07,.03,wall);
   float hit=texture2D(tiles,(cell+.5)/8.).r,on=smoothstep(0.,1.,read*11.-(cell.x+(7.-cell.y))*.65);
   vec3 c=mix(texture2D(photo,q).rgb,vec3(.42,1.,.78),line*.16);
   c=mix(c,vec3(1.,.66,.1)*(1.+.16*sin(clock*2.2)),hit*on*(.1+.8*line));
   vec2 e=min(q,1.-q)*vec2(1.78,1.);c=mix(c,vec3(.42,.82,.72),smoothstep(.018,.008,min(e.x,e.y))*.8);
   gl_FragColor=vec4(c,seen);`),OUT[0],OUT[1],0);out.renderOrder=78;

 const aim=v(.5,-1.97,-11.3),middle=aim.clone().add(v(0,.1,0)),flat=new T.Quaternion(),there=v(),here=v(from.x+.1,from.y+.4,from.z-DEEP),was=new T.Quaternion().setFromAxisAngle(v(0,1,0),TURN);
 function view(ratio){
  const back=Math.max(3.42,(half[0]*2+.05)/(.515*2*Math.tan(25*Math.PI/180)*ratio));
  return {at:aim.clone().add(v(-.02,.05,1).normalize().multiplyScalar(back)),look:aim.clone()}
 }
 let shape=0;
 function draw(t,time,ratio){
  const s=t-at,E=NET.end;root.visible=s>0&&s<E+1;if(!root.visible)return;
  clock.value=time;
  if(shape!==ratio){shape=ratio;const a=view(ratio);flat.setFromRotationMatrix(new T.Matrix4().lookAt(a.at,a.look,v(0,1,0)));panel.position.copy(middle);panel.quaternion.copy(flat);panel.updateMatrix()}
  const stay=1-ease(E+.05,E+.9,s),show=(a,b)=>ease(a,b,s)*stay,set=(m,seen,lit=0)=>{const u=m.material.uniforms;u.seen.value=seen;if(u.lit)u.lit.value=lit};
  const raw=(s-NET.loop)/NET.each,block=Math.max(0,Math.min(TOTAL-1,Math.floor(raw))),running=raw>0&&raw<TOTAL,after=ease(NET.head,NET.head+.4,s);
  set(sheet,show(NET.open,NET.open+.9));
  ink.material.uniforms.seen.value=ease(NET.rows,NET.rows+1.2,s);ink.material.uniforms.stay.value=stay;
  const go=ease(.35,2,s);there.set(PHOTO[0],PHOTO[1],.01).applyMatrix4(panel.matrix);
  photo.position.lerpVectors(here,there,go);photo.quaternion.slerpQuaternions(was,flat,go);
  const u=photo.material.uniforms;u.size.value.set(mix(WIDE*.95,PHOTO[2],go),mix(HIGH*.95,PHOTO[3],go));photo.scale.set(u.size.value.x,u.size.value.y,1);
  set(photo,ease(.02,.5,s)*stay,Math.exp(-Math.pow((s-NET.loop+.5)/.35,2)));
  stages.forEach(({plates,face,name,start,n},i)=>{
   const on=show(NET.rows-.4+.12*i,NET.rows+.3+.12*i),here=running&&block>=start&&block<start+n;
   plates.forEach((m,k)=>set(m,on,Math.exp(-Math.pow((raw-start-k-.5)*1.2,2))*(running?1:0)));
   set(face,on,here?1:0);face.material.uniforms.read.value=Math.max(0,Math.min(1,(raw-start)/n));
   name.material.opacity=on;name.material.color.set(here?0xffd08e:0xeaf5ef)
  });
  const opened=show(NET.rows,NET.rows+.7);set(box,opened,running?.5:.15);count.material.opacity=opened;strip.offset.y=1-(block+1)/TOTAL;
  // The light takes the five steps in order, once for each block.
  const beat=running?raw%1*5:(time*1.1)%5;
  steps.forEach((m,i)=>set(m,opened,(running?1:.55)*Math.exp(-Math.pow((beat-i-.5)*1.3,2))));
  arrows.forEach((m,i)=>set(m,show(NET.rows+.2,NET.rows+.9),Math.max(Math.exp(-Math.pow((s-fires[i])/.22,2)),0)));
  set(own,show(NET.rows+.4,NET.rows+1.1));own.material.uniforms.read.value=ease(NET.head+.25,NET.head+1,s);
  set(out,show(NET.rows+.6,NET.rows+1.3));out.material.uniforms.read.value=ease(NET.tiles+.05,NET.tiles+1.3,s)*after
 }
 return {draw,view}
}
