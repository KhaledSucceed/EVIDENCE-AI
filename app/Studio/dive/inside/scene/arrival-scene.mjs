/* One continuous illustrated shot: a box floating on dark water opens, a rover
   launches out of it, falls and sinks. Every moving part is a function of t (the
   shot) or clock (idle drift), never of the previous frame, so the shot runs
   backwards and any frame can be repeated. */
import * as T from 'three';
import {TAU,v,mix,ease,rand,group,geo,metal,solid,paint,glow} from '../../shapes.mjs';
import {lightProbe,terrain,wetLight} from '../../../reef-art.mjs';
import {rover} from '../../vehicle.mjs';
import {makeFilters,PICTURE} from './arrival-filters.mjs';
import {makeInside,dive,square} from './arrival-inside.mjs';
import {makeChip,PARK,FACING} from './arrival-chip.mjs';
import {makeNet,NET} from './arrival-net.mjs';
import {makeModel,MODEL} from './arrival-model.mjs';
import {makeWords,SPAN} from './arrival-words.mjs';
import {makePair,PAIR} from './arrival-pair.mjs';
import {makeData,DATA,LOW,LIFTED} from './arrival-data.mjs';
import {makeBuild,BUILD} from './arrival-build.mjs';

const END=7;                                  // the rover has settled
// When each stop is complete, and when its words may appear.
const STOPS=[0,END,10,13.8,16.4,19.2,22,24.8,30.2,38.8,50.2];
for(const long of [NET.end,10.2,MODEL.end,MODEL.end,SPAN.end,PAIR.end,DATA.end,BUILD.end])STOPS.push(STOPS.at(-1)+long);
const WORDS=[0,6.1,8.9,12.7,15.8,18.6,21.4,24.2,29.2,34.7,48.6,...[NET.rows,8.9,MODEL.rows,MODEL.rows,SPAN.read,PAIR.read,DATA.rows,BUILD.first].map((s,i)=>STOPS[10+i]+s-.2)];
const TURN=STOPS[2],SHOW=11.1;                // it turns towards the picture
const GO=1.35,TOP=2.62,HIT=3.95;              // launch, top of the arc, splash
const W=4.3,H=3.5,D=4.1,BASE=-.92,YAW=-.52;   // the box sits this far down in the water
const GAP=.035,LAND=[.45,6.9],PEAK=9.7,START=BASE+1.3;
const GOLD=0xffb545;
const f=n=>n.toFixed(4);

/* Shared by the dome and the water, so the reflection is the same sky. */
const SKY=`
 float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y);}
 vec3 sky(vec3 d){
  float y=max(d.y,0.);
  vec3 c=mix(vec3(.016,.092,.105),vec3(.002,.016,.024),pow(min(1.,y*1.25),.5));
  // The last of the sunset sits low behind the box.
  float west=pow(max(0.,.5+.5*dot(normalize(d.xz+1e-5),normalize(vec2(.3,-1.)))),7.);
  c+=vec3(.46,.17,.03)*west*exp(-y*17.);
  c+=vec3(.012,.1,.11)*west*exp(-y*2.6);
  float cloud=vn(vec2(d.x/(y+.16)*1.3,1./(y+.16)*1.6))*.6+vn(vec2(d.x/(y+.16)*3.1+7.,3.6/(y+.16)))*.4;
  c*=.78+.44*cloud;
  return c;
 }
 float vein(vec2 p){float a=1.-abs(2.*vn(p)-1.),b=1.-abs(2.*vn(p*1.7+9.)-1.);return pow(a*b,5.);}
 // Looking around below the surface: brighter above, nearly black below.
 vec3 deep(vec3 d,float clock){
  vec3 c=mix(vec3(.0015,.014,.019),vec3(.012,.115,.13),smoothstep(-.55,.55,d.y));
  float a=atan(d.x-.1,d.y+1.15);
  float rays=.5+.5*sin(a*31.+clock*.22+2.*sin(a*9.-clock*.13));
  return c+vec3(.012,.06,.062)*rays*rays*smoothstep(-.35,.5,d.y);
 }`;
const FINISH=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>`;

/* Smooth travel through [time, value] pairs. */
function track(t,keys){
 if(t<=keys[0][0])return keys[0][1];
 for(let i=1;i<keys.length;i++)if(t<=keys[i][0])return mix(keys[i-1][1],keys[i][1],ease(keys[i-1][0],keys[i][0],t));
 return keys.at(-1)[1]
}
/* Where the rover is at time t. Free fall in the air, then drag in the water. */
const G2=(PEAK-START)/(TOP-GO)**2;
const speed=2*G2*(HIT-TOP),DRAG=4.1,SINK=speed/DRAG;
const REST=-3.05;
function flight(t){
 const across=Math.max(0,(t-1.72)/(HIT-1.72)),q=Math.min(1,across)**1.3;
 let y;
 if(t<GO)y=START-.16*ease(GO-.4,GO-.04,t);
 else if(t<HIT)y=PEAK-G2*(t-TOP)**2-.16*(1-ease(GO,GO+.12,t));
 else{const s=t-HIT;y=PEAK-G2*(HIT-TOP)**2-SINK*(1-Math.exp(-DRAG*s));y=mix(y,REST,ease(.35,2.1,s))}
 const away=ease(TURN,TURN+2.9,t);
 return {x:LAND[0]*q+3.05*away,y:y+.16*away,z:LAND[1]*q-.35*ease(HIT,HIT+1.6,t)+2.1*away,
  pitch:track(t,[[1.55,0],[2.25,-1.12],[2.7,-.7],[3.7,.98],[4.05,1],[5.6,-.02]]),
  yaw:track(t,[[1.6,YAW],[3.5,-.1],[4.1,-.15],[6.3,-.4],[TURN,-.4],[TURN+2.9,-2.28]]),
  roll:track(t,[[1.6,0],[2.5,.2],[3.5,-.12],[4.4,.16],[5.9,0]])}
}

function dome(scene){
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{clock:{value:0},under:{value:0}},
  vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
  fragmentShader:`varying vec3 d;uniform float clock,under;${SKY}
  void main(){
   vec3 n=normalize(d),c;
   if(under>.5)c=deep(n,clock);
   else{
    c=sky(n);
    vec2 s=vec2(atan(n.x,-n.z),asin(n.y))*52.,cell=floor(s);
    float k=h21(cell+3.7);
    vec2 at=fract(s)-.5-.6*(vec2(h21(cell),h21(cell+9.1))-.5);
    c+=vec3(.62,.8,.84)*step(.93,k)*exp(-dot(at,at)*190.)*smoothstep(.14,.6,n.y)*(.62+.38*sin(clock*1.3+k*900.));
   }
   gl_FragColor=vec4(c,1.);${FINISH}
  }`});
 const o=geo(scene,new T.SphereGeometry(300,48,24),m);o.renderOrder=-10;o.frustumCulled=false;
 return m.uniforms
}

/* A flat plane with rippled normals, seen from above and from below. The box is
   mirrored by following the reflected ray into it, which costs less than
   drawing the scene twice. */
function sea(scene){
 const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{clock:{value:0},open:{value:0},crack:{value:0},lift:{value:0},seam:{value:1},under:{value:0},since:{value:-1},push:{value:0}},
  vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:`varying vec3 w;uniform float clock,open,crack,lift,seam,under,since,push;${SKY}
  const float ca=${f(Math.cos(YAW))},sa=${f(Math.sin(YAW))};
  vec2 local(vec2 p){return vec2(p.x*ca-p.y*sa,p.x*sa+p.y*ca);}
  float hull(vec2 p){vec2 q=abs(local(p))-vec2(${f(W/2)},${f(D/2)});return length(max(q,0.))+min(max(q.x,q.y),0.);}
  vec2 slope(vec2 p,float far){
   vec2 g=vec2(0.);float a=.05,k=.62;vec2 dir=vec2(.8,.6);
   for(int i=0;i<7;i++){
    float ph=dot(p,dir)*k+clock*(.62+.31*float(i))+2.2*vn(p*k*.34+float(i)*5.);
    g+=dir*cos(ph)*a*exp(-far*k*.017);
    dir=mat2(.31,.951,-.951,.31)*dir;k*=1.72;a*=.86;
   }
   return g;
  }
  void main(){
   vec3 e=w-cameraPosition;float far=length(e);e/=far;
   vec2 g=slope(w.xz,far);
   // Small rings leave the bobbing box; one large ring leaves the splash.
   float edge=hull(w.xz);
   vec2 out_=normalize(w.xz+1e-4);
   g+=out_*sin(edge*5.4-clock*2.1)*(.05+.2*push)*exp(-max(edge,0.)*.75);
   vec2 hit=w.xz-vec2(${f(LAND[0])},${f(LAND[1])});float r=length(hit),q=max(since,0.);
   float front=r-4.6*q,wave=since>0.?exp(-front*front*.9)*exp(-q*.9):0.;
   g+=hit/(r+1e-3)*sin(front*4.2)*wave*.75;
   float foam=0.;
   if(since>0.){
    float mess=vn(hit*3.1+q*2.)*.6+vn(hit*8.3-q*3.)*.4;
    foam=smoothstep(.36,.74,mess)*smoothstep(2.6*pow(q,.45)+.5,.2,r)*exp(-q*1.05);
    foam+=smoothstep(.5,.8,mess)*wave*.6;
   }
   float lip=exp(-max(edge,0.)*9.)*(.4+.6*vn(w.xz*7.+clock*.6));
   vec3 c;
   if(under<.5){
    vec3 n=normalize(vec3(-g.x,1.,-g.y)),d3=reflect(e,n);d3.y=abs(d3.y);
    c=sky(d3);
    vec3 o=vec3(local(w.xz),w.y).xzy,d=vec3(local(d3.xz),d3.y).xzy;
    float top=${f(BASE+H)}+lift;
    vec3 half3=vec3(${f(W/2)},${f(H/2)},${f(D/2)}),mid=vec3(0.,top-${f(H/2)},0.);
    vec3 k=1./(abs(d)+1e-4)*sign(d+1e-6),lo=(mid-o)*k-abs(k)*half3,hi=(mid-o)*k+abs(k)*half3;
    float near=max(max(lo.x,lo.y),lo.z),last=min(min(hi.x,hi.y),hi.z);
    if(near<last&&last>0.){
     vec3 at=o+d*near;
     c=lo.x>near-1e-3?vec3(.085,.046,.02):vec3(.2,.118,.056);
     c*=.72+.28*smoothstep(-.2,2.6,at.y);
     c+=vec3(1.,.5,.1)*exp(-(top-at.y)*9.)*(.5*seam+2.*crack);
    }
    vec3 mouth=vec3(0.,top+1.5,0.)-o;
    vec3 plume=d*max(0.,dot(mouth,d))-mouth;
    c+=vec3(1.,.46,.09)*open*(1.6*exp(-dot(plume,plume)*.16)+.2*exp(-dot(plume,plume)*.022));
    vec3 lit=normalize(vec3(0.,mix(top,top+1.2,open),0.)-w),rough=normalize(vec3(-g.x*3.2,1.,-g.y*3.2));
    float glint=pow(max(0.,dot(normalize(lit-e),rough)),mix(80.,16.,open));
    float fres=.035+.965*pow(1.-max(0.,dot(-e,n)),4.2);
    c=mix(vec3(.002,.021,.026),c,clamp(fres*1.3,0.,1.));
    c+=vec3(1.,.48,.1)*glint*(.05*seam+1.5*open*(.25+1.4*vn(w.xz*vec2(1.1,3.2)+clock*.5)));
    c+=vec3(1.,.46,.09)*open*.1*exp(-max(edge,0.)*.5);
    c+=(vec3(.05,.1,.1)+vec3(.5,.26,.07)*open)*lip;
    c=mix(c,vec3(.5,.62,.6)+vec3(.3,.12,0.)*open,min(.92,foam));
    c=mix(c,sky(normalize(vec3(e.x,.004,e.z))),smoothstep(60.,240.,far));
   }else{
    // From below: mostly a moving mirror, with the gold spilling round the box.
    vec2 p=w.xz+g*2.4;
    float net=vein(p*.62+clock*.12)+.6*vein(p*1.35-clock*.16);
    c=vec3(.01,.1,.115)+vec3(.09,.42,.42)*net;
    c+=vec3(.05,.2,.2)*smoothstep(.45,.9,e.y);
    float spill=exp(-max(edge,0.)*.52);
    c=mix(c,vec3(.5,.19,.018)+vec3(1.9,.86,.17)*net,min(1.,spill*1.25)*open);
    c+=vec3(.5,.66,.62)*foam*.8;
    c=mix(deep(e,clock),c,exp(-far*.052));
   }
   gl_FragColor=vec4(c,1.);${FINISH}
  }`});
 const o=geo(scene,new T.PlaneGeometry(560,560),m);o.rotation.x=-Math.PI/2;
 return m.uniforms
}

/* Kraft board: warm brown, faint flutes, fibres. print draws ink on top. */
function board(seed,print){
 return paint(1024,1024,(c,w,h)=>{
  const r=rand(seed);
  c.fillStyle='#bd8f5e';c.fillRect(0,0,w,h);
  for(let i=0;i<46;i++){
   const x=r()*w,y=r()*h,q=90+r()*260,g=c.createRadialGradient(x,y,0,x,y,q);
   g.addColorStop(0,r()>.5?'rgba(232,190,136,.13)':'rgba(92,58,28,.11)');g.addColorStop(1,'rgba(0,0,0,0)');
   c.fillStyle=g;c.fillRect(0,0,w,h)
  }
  for(let x=0;x<w;x+=9){c.fillStyle=`rgba(74,44,18,${.045+.05*r()})`;c.fillRect(x,0,3.4,h);c.fillStyle='rgba(255,226,180,.05)';c.fillRect(x+4,0,2.5,h)}
  for(let i=0;i<5200;i++){
   c.strokeStyle=r()>.45?'rgba(83,51,24,.17)':'rgba(248,218,170,.15)';c.lineWidth=.5+r();
   const x=r()*w,y=r()*h,a=r()*TAU,l=3+r()*13;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke()
  }
  if(print){c.globalCompositeOperation='multiply';print(c,w,h)}
 })
}
const INK='#42270f';
/* One big question mark, centred on the part of the side above the water. */
function question(c,w,h){
 c.fillStyle=INK;c.textAlign='center';c.textBaseline='alphabetic';
 c.font='800 800px DM,Arial,sans-serif';
 const m=c.measureText('?'),tall=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
 c.fillText('?',w/2,h*.385+tall/2-m.actualBoundingBoxDescent)
}

function vessel(scene){
 const root=group(scene,0,BASE,0);root.rotation.y=YAW;
 const kraft=(seed,ink)=>metal(0xffffff,.93,0,{map:board(seed,ink)});
 const plain=kraft(11),marked=kraft(12,question),inside=kraft(14);
 // Cut edges show the flutes of the board.
 const flute=metal(0xffffff,.95,0,{map:paint(512,32,c=>{c.fillStyle='#7d5631';c.fillRect(0,0,512,32);
  c.strokeStyle='#d9ae7c';c.lineWidth=3.4;c.beginPath();for(let x=0;x<=512;x+=2)c.lineTo(x,16+9*Math.sin(x*.245));c.stroke();
  c.fillStyle='#cfa270';c.fillRect(0,0,512,5);c.fillRect(0,27,512,5)})});
 const lining=solid(0xffb84d,{toneMapped:false,side:T.DoubleSide}),hot=solid(0xffc667,{toneMapped:false});
 const w=W/2,d=D/2,k=.075,rise=GAP+k+.005;
 // Box faces in three.js order: +x, -x, +y, -y, +z, -z.
 const wall=(x,z,a,b,skin,up=0)=>geo(root,new T.BoxGeometry(a,H+up,b),skin,x,(H+up)/2,z);
 wall(0,d-k/2,W,k,[plain,plain,flute,plain,marked,inside],rise);
 wall(0,-d+k/2,W,k,[plain,plain,flute,plain,inside,plain],rise);
 wall(w-k/2,0,k,D-2*k,[marked,inside,flute,plain,plain,plain]);
 wall(-w+k/2,0,k,D-2*k,[inside,marked,flute,plain,plain,plain]);
 for(const s of [-1,1])geo(root,new T.BoxGeometry(W-.02,k,d-.02),plain,0,k/2,s*(d/2+.005));
 const tape=metal(0xe2c08a,.34,0,{transparent:true,opacity:.7,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 geo(root,new T.BoxGeometry(W+.02,.008,.52),tape,0,-.006,0);
 // Four flaps, each turning about the top edge of its own wall. A thin gap
 // under them is the only light we see before the box opens.
 const flaps=[],halos=[];
 for(const [x,z,ry,len,under] of [[w,0,Math.PI/2,D,1],[-w,0,-Math.PI/2,D,1],[0,-d,Math.PI,W,0],[0,d,0,W,0]]){
  const edge=group(root,x,H+(under?0:rise),z);edge.rotation.y=ry;
  geo(edge,new T.BoxGeometry(len-.03,GAP,k),hot,0,GAP/2,-k/2-.002);
  for(let i=0;i<18;i++)halos.push(glow(edge,mix(-len/2+.1,len/2-.1,i/17),GAP/2,.05,.9,0xff9a2c,.2));
  const hinge=group(edge,0,GAP,0);
  geo(hinge,new T.BoxGeometry(len-.03,k,d-.015),[flute,flute,plain,inside,flute,flute],0,k/2,-d/2);
  if(!under)geo(hinge,new T.BoxGeometry(len+.02,.008,.27),tape,0,k+.006,-d+.13);
  flaps.push({hinge,under})
 }
 for(const s of [-1,1]){
  geo(root,new T.PlaneGeometry(W-.2,H-.1),lining,0,H/2,s*(d-k-.01));
  const p=geo(root,new T.PlaneGeometry(D-.2,H-.1),lining,s*(w-k-.01),H/2,0);p.rotation.y=Math.PI/2
 }
 const lamp=new T.PointLight(GOLD,0,30,1.6);lamp.position.set(0,H+.5,0);root.add(lamp);
 return {root,flaps,lamp,halos}
}

/* Light shafts on a plane standing in the mouth of the box. */
function shafts(root){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide,
  uniforms:{clock:{value:0},open:{value:0},crack:{value:0}},
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p;uniform float clock,open,crack;
  void main(){
   float y=p.y+7.,a=atan(p.x,y+2.7),r=length(vec2(p.x,y+2.7));
   float rays=.5+.2*sin(a*23.+clock*.31)+.17*sin(a*41.-clock*.47+1.7)+.13*sin(a*77.+clock*.23);
   float spread=mix(.2,.66,open);
   float fan=smoothstep(spread,spread*.35,abs(a));
   float reach=exp(-max(0.,y)*mix(1.1,.23,open));
   float core=exp(-(p.x*p.x*.34+y*y*.3));
   float light=(fan*rays*rays*1.6*reach+core*.95)*smoothstep(-.1,.35,y);
   light*=smoothstep(14.,8.,r);
   light*=max(open,crack*.35);
   // Cover part of the sky as well as adding light, or teal turns gold to lime.
   gl_FragColor=vec4(mix(vec3(1.,.36,.03),vec3(1.,.72,.27),min(1.,light*.55))*light*1.2,min(.9,light));
   #include <colorspace_fragment>
  }`});
 const o=geo(root,new T.PlaneGeometry(22,14),m,0,H+7,0);o.renderOrder=6;
 return {mesh:o,u:m.uniforms}
}

function motes(scene,count){
 const r=rand(61),a=new Float32Array(count*3),b=new Float32Array(count);
 for(let i=0;i<count;i++){a.set([(r()-.5)*11,r()*8,(r()-.5)*7],i*3);b[i]=r()}
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('seed',new T.BufferAttribute(b,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{clock:{value:0},open:{value:0},px:{value:1}},
  vertexShader:`attribute float seed;uniform float clock,open,px;varying float a;
  void main(){
   vec3 p=position;p.y=mod(p.y+clock*(.09+.2*seed)*(1.+open),8.);
   p.x+=.4*sin(clock*.3+seed*40.);p.z+=.3*cos(clock*.24+seed*70.);
   a=smoothstep(0.,1.2,p.y)*smoothstep(8.,5.6,p.y)*(.45+.55*sin(clock*(.6+seed)+seed*90.))*exp(-.055*p.x*p.x);
   p.y+=${(BASE+H-2.6).toFixed(2)};if(p.y<.1)a=0.;
   vec4 q=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(12.+24.*seed)/-q.z;gl_Position=projectionMatrix*q;
  }`,
  fragmentShader:`uniform float open;varying float a;void main(){
   float d=length(gl_PointCoord-.5);
   gl_FragColor=vec4(vec3(1.,.6,.2)*smoothstep(.5,.0,d)*max(0.,a)*mix(.1,1.,open),1.);
   #include <colorspace_fragment>
  }`});
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=7;scene.add(o);return m.uniforms
}

/* Points born at a known moment, so any t can be drawn without a simulation.
   born: xyz + time. fly: velocity + life. */
const FLY=`attribute vec4 born,fly;attribute float seed;uniform float t,px;varying float a,s;`;
function burst(scene,list,{gravity,drag,size,colour,look,add=true,floor='',order=8}){
 const n=list.length,at=new Float32Array(n*4),go=new Float32Array(n*4),sd=new Float32Array(n),r=rand(n+5);
 list.forEach(([x,y,z,when,vx,vy,vz,life],i)=>{at.set([x,y,z,when],i*4);go.set([vx,vy,vz,life],i*4);sd[i]=r()});
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));
 g.setAttribute('born',new T.BufferAttribute(at,4));g.setAttribute('fly',new T.BufferAttribute(go,4));g.setAttribute('seed',new T.BufferAttribute(sd,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,
  uniforms:{t:{value:0},px:{value:1}},
  vertexShader:FLY+`void main(){
   float q=t-born.w,life=q/fly.w;s=seed;
   vec3 p=born.xyz+fly.xyz*(1.-exp(-${f(drag)}*q))/${f(drag)}+vec3(0.,${f(-gravity/2)}*q*q,0.);
   a=q>0.&&life<1.?smoothstep(0.,.06,life)*pow(1.-life,1.3):0.;${floor}
   vec4 e=modelViewMatrix*vec4(p,1.);gl_Position=a>0.?projectionMatrix*e:vec4(2.,2.,2.,1.);
   gl_PointSize=clamp(px*${f(size)}*(.4+1.2*seed)/max(.2,-e.z),1.,90.);
  }`,
  fragmentShader:`varying float a,s;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);${look}
   gl_FragColor=vec4(${colour},k*a);
   #include <colorspace_fragment>
  }`});
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=order;scene.add(o);
 return {u:m.uniforms,o}
}
function effects(scene,few){
 const r=rand(904),n=few?.45:1,many=(k,fn)=>Array.from({length:Math.round(k*n)},(_,i)=>fn(i)),out={};
 // Gold sparks thrown off the rover while it climbs.
 out.sparks=burst(scene,many(1000,()=>{
  const when=GO+.02+1.15*r()**1.3,p=flight(when),a=r()*TAU,q=.15+r()*1.15;
  return [p.x+Math.cos(a)*q,p.y-.8-r()*.9,p.z+Math.sin(a)*q,when,Math.cos(a)*(.5+r()*1.7),1+r()*4.4,Math.sin(a)*(.5+r()*1.7),.5+r()*1.1]
 }),{gravity:5.5,drag:1.1,size:88,colour:'mix(vec3(1.,.42,.06),vec3(1.,.86,.5),k)',look:'float k=smoothstep(.5,0.,d);k*=k*k;'});
 // A crown of water: a fast ring, then a slower column in the middle.
 out.spray=burst(scene,many(1700,i=>{
  const a=r()*TAU,core=i%4===0,q=core?r()*.7:.8+r()*.9,o=core?.3+r()*1.2:1.6+r()*3.8,up=core?5+r()*7.5:3.2+r()*6.6;
  return [LAND[0]+Math.cos(a)*q,.05,LAND[1]+Math.sin(a)*q,HIT+(core?.1+r()*.16:r()*.09),Math.cos(a)*o,up,Math.sin(a)*o,.75+r()*.8]
 }),{gravity:13,drag:.55,size:27,add:false,colour:'mix(vec3(.3,.56,.58),vec3(.95,.93,.82),s)',look:'float k=smoothstep(.5,.12,d)*.85;',
  floor:'if(p.y<-.05)a=0.;',order:9});
 // Air dragged under. Every bubble is gone before the words appear.
 out.bubbles=burst(scene,many(1150,()=>{
  const when=HIT+.03+.95*r()**1.4,p=flight(when),a=r()*TAU,q=r()**.6*1.7;
  return [p.x+Math.cos(a)*q,Math.min(-.15,p.y+(r()-.3)*1.6),p.z+Math.sin(a)*q,when,Math.cos(a)*(.4+r()*1.4),-1.2*r()+.2,Math.sin(a)*(.4+r()*1.4),.8+r()*1.15]
 }),{gravity:-2.6,drag:1.9,size:62,colour:'mix(vec3(.16,.5,.52),vec3(.9,1.,.95),k)',look:'float k=smoothstep(.5,.44,d)*(.16+.84*smoothstep(.26,.47,d))+.8*smoothstep(.13,0.,length(p+vec2(.15,.16)));k*=.62;',
  floor:'p.x+=.1*sin(q*7.+seed*50.);if(p.y>-.04)a=0.;'});
 // The thin sheet of the crown itself.
 const sheet=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{q:{value:-1}},
  vertexShader:`uniform float q;varying vec2 u;varying float tip;${SKY}
  void main(){
   u=uv;float s=max(q,0.),n=vn(vec2(uv.x*26.,1.))*.6+vn(vec2(uv.x*63.,4.))*.4;
   n=mix(n,vn(vec2(0.,1.))*.6+vn(vec2(0.,4.))*.4,smoothstep(.96,1.,uv.x));tip=n;
   float high=(9.4*s-8.6*s*s)*(.45+.9*n),wide=.9+2.7*(1.-exp(-2.6*s));
   float a=uv.x*6.2831853,r=wide+uv.y*uv.y*(.35+1.1*s);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(cos(a)*r,max(-.05,uv.y*high),sin(a)*r,1.);
  }`,
  fragmentShader:`uniform float q;varying vec2 u;varying float tip;${SKY}
  void main(){
   float s=max(q,0.),n=vn(vec2(u.x*90.,u.y*5.-s*7.))*.6+vn(vec2(u.x*210.,u.y*9.-s*9.))*.4;
   float a=smoothstep(.18+.5*u.y,.78,n+.25*(1.-u.y))*step(0.,q)*smoothstep(.95,.5,s);
   gl_FragColor=vec4(mix(vec3(.16,.4,.42),vec3(.92,.93,.86),n*n+.3*u.y),a*.8);
   #include <colorspace_fragment>
  }`});
 const crown=geo(scene,new T.PlaneGeometry(1,1,few?110:200,8),sheet,LAND[0],0,LAND[1]);crown.frustumCulled=false;crown.renderOrder=8;
 out.crown={o:crown,u:sheet.uniforms};
 // White water over the lens hides the moment the camera itself goes under.
 const wash=new T.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{amount:{value:0},q:{value:0},ratio:{value:1}},
  vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform float amount,q,ratio;varying vec2 p;${SKY}
  void main(){
   // Torn, rising streaks. Each octave is turned so no grid shows.
   vec2 u=vec2(p.x*ratio,p.y);float n=0.,k=.5;mat2 turn=mat2(.8,.6,-.6,.8);
   u.x+=.22*sin(u.y*2.3+q*5.);
   for(int i=0;i<5;i++){n+=k*vn(u*vec2(2.6,1.)+vec2(float(i)*7.3,-q*(5.+2.*float(i))));u=turn*u*1.93;k*=.52;}
   float body=smoothstep(.22,.8,n+.25*p.y);
   float a=clamp(amount*1.9-(1.-amount)*1.5*(1.-body),0.,1.);
   gl_FragColor=vec4(mix(vec3(.04,.24,.27),vec3(.5,.7,.69),body),a);
   #include <colorspace_fragment>
  }`});
 const film=geo(scene,new T.PlaneGeometry(2,2),wash);film.frustumCulled=false;film.renderOrder=50;
 out.wash={o:film,u:wash.uniforms};
 return out
}
/* Seabed, drifting specks and the rover's lamp cones. Shown only below. */
function reef(scene,few){
 const root=group(scene);
 const g=new T.PlaneGeometry(70,60,few?70:120,few?60:100);g.rotateX(-Math.PI/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++)p.setY(i,terrain(p.getX(i)*.7,p.getZ(i)*.7)*1.25);
 g.computeVertexNormals();
 const sand=paint(512,512,c=>{const r=rand(77);c.fillStyle='#7d8a78';c.fillRect(0,0,512,512);
  for(let i=0;i<9000;i++){const k=r();c.fillStyle=k>.5?'rgba(196,198,164,.2)':'rgba(28,46,44,.24)';c.fillRect(r()*512,r()*512,1+r()*4,1+r()*3)}});
 sand.wrapS=sand.wrapT=T.RepeatWrapping;sand.repeat.set(12,10);
 geo(root,g,wetLight(new T.MeshStandardMaterial({map:sand,bumpMap:sand,bumpScale:.8,roughness:1}),1.6),0,-3.5,-4);
 return root
}
function specks(scene,count){
 const r=rand(33),a=new Float32Array(count*3),b=new Float32Array(count);
 for(let i=0;i<count;i++){a.set([(r()-.5)*20,-r()*6,r()*16-3],i*3);b[i]=r()}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));g.setAttribute('seed',new T.BufferAttribute(b,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{clock:{value:0},px:{value:1},show:{value:0}},
  vertexShader:`attribute float seed;uniform float clock,px,show;varying float a;void main(){
   vec3 p=position;p.y=-6.+mod(p.y+6.+clock*(.05+.13*seed),5.9);p.x+=.5*sin(clock*.17+seed*50.);
   a=show*(.25+.75*seed)*smoothstep(-6.,-5.,p.y)*smoothstep(-.1,-1.,p.y);
   vec4 q=modelViewMatrix*vec4(p,1.);a*=smoothstep(.4,2.,-q.z)*exp(q.z*.07);gl_PointSize=clamp(px*(9.+22.*seed*seed)/max(.3,-q.z),1.,40.);gl_Position=projectionMatrix*q;}`,
  fragmentShader:`varying float a;void main(){gl_FragColor=vec4(vec3(.5,.86,.8)*smoothstep(.5,.05,length(gl_PointCoord-.5))*a*.55,1.);
   #include <colorspace_fragment>
  }`});
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=7;scene.add(o);return {o,u:m.uniforms}
}
function lamps(body){
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{on:{value:0}},
  vertexShader:'varying float z;varying vec3 n,e;void main(){z=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:`uniform float on;varying float z;varying vec3 n,e;void main(){
   float side=pow(abs(dot(normalize(n),normalize(e))),2.2);
   gl_FragColor=vec4(vec3(.1,.62,.56)*side*z*z*z*on*.42,1.);
   #include <colorspace_fragment>
  }`});
 for(const x of [-1.113,1.113]){
  const c=geo(body,new T.CylinderGeometry(.16,1.35,5.4,40,1,true),m,x*1.12,.05,4.35);c.rotation.x=-Math.PI/2+.05;c.renderOrder=6
 }
 return m.uniforms
}

export async function makeArrival(canvas){
 if(!canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'}))
  throw Error('This browser does not offer WebGL 2.');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const gl=renderer.getContext(),card=gl.getExtension('WEBGL_debug_renderer_info');
 const software=!!card&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(card.UNMASKED_RENDERER_WEBGL));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 let broken='';
 renderer.debug.onShaderError=(g,p,vs,fs)=>{broken=[g.getProgramInfoLog(p),g.getShaderInfoLog(vs),g.getShaderInfoLog(fs)].join(' ')};
 // The question mark is painted once, so its font has to be here first.
 await Promise.race([document.fonts.load('800 80px DM','?'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.05,700);
 scene.fog=new T.FogExp2(0,0);
 lightProbe(renderer,scene);scene.environmentIntensity=.42;
 const fill=new T.HemisphereLight(0xa9d3d6,0x4a3d2c,.55);scene.add(fill);
 const suns=[[0xffe3c4,2.6,-6,5,10],[0xffcb9a,1.25,10,3,-1],[0xe0b58c,.7,1,-9,4],[0x49c3c6,.55,-8,1,-4]].map(([c,p,x,y,z])=>{
  const l=new T.DirectionalLight(c,p);l.position.set(x,y,z);scene.add(l);return {l,warm:new T.Color(c),power:p}
 });
 const small=Math.min(innerWidth,innerHeight)<600;
 const air=dome(scene),water=sea(scene),craft=vessel(scene),beam=shafts(craft.root),dust=motes(scene,small?60:130);
 const fx=effects(scene,small),bed=reef(scene,small),drifting=specks(scene,small?90:220);
 const pose=group(scene),body=rover(pose,true);pose.rotation.order='YXZ';
 // The same copper casing as the rover in the main journey.
 body.traverse(m=>{if(m.material?.color?.getHex()===0xffa112){m.material.color.setHex(0xbc681d);m.material.metalness=.72;m.material.roughness=.34}});
 const wheels=body.children.filter(x=>x.name==='review axle').map(h=>[h,h.quaternion.clone()]);
 // The three parts slide 3 talks about: it sees, it moves, it listens.
 const parts=[[[0,.3,1.95]],[[1.62,-.3,1.245],[1.62,-.3,0],[1.62,-.3,-1.245],[-1.62,-.3,1.245]],[[0,1.2,-1.25]]]
  .map((at,i)=>at.map(p=>glow(body,...p,[2.7,1.5,1.9][i],0x9ff5d8,0)));
 const bench=makeFilters(scene,renderer,{show:SHOW,starts:STOPS.slice(3,7),merge:{at:STOPS[7]},scan:{at:STOPS[8]},inside:{at:STOPS[9]}});
 const inside=makeInside(scene,renderer,{at:STOPS[9],from:PICTURE});
 const net=makeNet(scene,{at:STOPS[10],from:PICTURE,given:inside.given});
 const chip=makeChip(scene,body,{at:STOPS[11],rest:STOPS[12],leave:STOPS[14]}),models=[makeModel(chip,{key:'marbert',at:STOPS[12],left:-1}),makeModel(chip,{key:'e5',at:STOPS[13],last:true})],words=makeWords(scene,{at:STOPS[14]}),pair=makePair(scene,{at:STOPS[15]}),data=makeData(scene,{at:STOPS[16]}),build=makeBuild(scene,{at:STOPS[17]}),ahead3=v();
 const cones=lamps(body),spin=new T.Quaternion(),up=v(0,1,0);
 const bloom=glow(craft.root,0,H+.7,0,1,0xffa433,0),trail=glow(scene,0,0,0,1,0xff9a2e,0);
 const cool=new T.Color(0x9fe6e2),drift={x:0,y:0,gx:0,gy:0};
 let wide=0,high=0;
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return false;
  if(w===wide&&h===high)return true;
  wide=w;high=h;
  const phone=w<h;
  let px=Math.min(devicePixelRatio||1,phone?2:1.75,Math.sqrt((phone?1200000:2300000)/(w*h)));
  if(software)px=Math.min(px,Math.sqrt(230400/(w*h)));
  renderer.setPixelRatio(px);renderer.setSize(w,h,false);
  const unit=h*px/200;
  dust.px.value=drifting.u.px.value=unit;
  for(const k of ['sparks','spray','bubbles'])fx[k].u.px.value=unit*.27;
  return true
 }
 function draw(t,clock){
  if(!size())return;
  // The tape strains, gives way, and the flaps are thrown past level.
  const crack=ease(0,.4,t),open=ease(.42,1.12,t);
  const fling=(from,far)=>{
   const q=Math.max(0,t-from),rise=ease(0,.5,q);
   return rise*far+Math.sin(Math.max(0,q-.32)*11.5)*Math.exp(-Math.max(0,q-.32)*4.2)*.24*ease(.3,.42,q)*(1-ease(.75,.98,q))
  };
  craft.flaps.forEach(({hinge,under},i)=>{
   const shiver=Math.sin(t*70+i)*.012*crack*(1-open);
   hinge.rotation.x=under?fling(.52+.03*i,3.45):.085*crack+shiver+fling(.42+.025*(i-2),3.0)
  });
  // The box rides the water, kicks down at the launch and rocks after the splash.
  const kick=Math.max(0,t-GO),rock=Math.max(0,t-HIT-.35);
  const heave=-.42*Math.sin(kick*5.2)*Math.exp(-kick*2.1)+.2*Math.sin(rock*4.4)*Math.exp(-rock*1.3);
  const lift=.07*Math.sin(clock*1.05)+.03*Math.sin(clock*1.73+1)+heave;
  // Once the picture appears, the empty box drifts out of its way.
  const gone=ease(TURN+.2,TURN+4,t);
  craft.root.position.set(5*gone+16*ease(STOPS[9]+.5,STOPS[9]+4,t),BASE+lift,-13*gone);
  craft.root.rotation.set(.035*Math.sin(clock*.87)+.1*Math.sin(rock*4.1)*Math.exp(-rock*1.2),YAW+.02*Math.sin(clock*.41),.04*Math.sin(clock*.71+2)+.05*Math.sin(kick*6)*Math.exp(-kick*2));
  const breath=.86+.14*Math.sin(clock*1.9);
  craft.halos.forEach(s=>{s.material.opacity=(.17+.28*crack)*breath*(1-.75*open)});
  // Rover.
  const p=flight(t),afloat=1-ease(GO,GO+.3,t),sunk=ease(HIT+1,END,t);
  pose.visible=t>.45;
  pose.position.set(p.x+.06*Math.sin(clock*.6)*sunk,p.y+lift*afloat+.09*Math.sin(clock*.85)*sunk,p.z);
  pose.rotation.set(p.pitch+.025*Math.sin(clock*.7+1)*sunk,p.yaw+.03*Math.sin(clock*.37)*sunk,p.roll+.02*Math.sin(clock*.53)*sunk);
  const roll=26*ease(GO-.25,GO+.9,t)+22*Math.max(0,Math.min(t,HIT)-GO-.5)+9*(1-Math.exp(-2*Math.max(0,t-HIT)))+7*ease(TURN,TURN+2.9,t);
  for(const [h,q] of wheels)h.quaternion.copy(q).multiply(spin.setFromAxisAngle(up,-roll*Math.sign(h.position.x)));
  body.userData.optics.time.value=clock;
  const rush=ease(GO,GO+.12,t)*(1-ease(TOP-.5,TOP+.15,t));
  trail.position.set(p.x,p.y-1.5,p.z);trail.material.opacity=.75*rush;trail.scale.set(3.2,5.4,1);
  // While the camera is inside the pipe model the rover moves round to wait for it.
  const late=t-STOPS[11],still=ease(0,2.2,late),came=ease(-.1,2.5,late);
  if(t>STOPS[9]+7){
   pose.visible=late>0;
   pose.position.set(PARK.x+12*(1-came),PARK.y+.09*Math.sin(clock*.85)*(1-still),PARK.z-1.5*(1-came));
   pose.rotation.set(0,mix(-1.25,FACING,ease(.9,2.5,late)),.05*Math.sin(late*3)*(1-still))
  }
  // Then it settles towards the sand.
  const settle=ease(STOPS[16]+.3,STOPS[16]+2.2,t);pose.position.y-=settle*(LOW-LIFTED*(1-ease(STOPS[17]+.2,STOPS[17]+2.2,t)));
  // Camera: low on the water, up with the launch, back down, and under.
  const ratio=wide/high,tall=ratio<1,view=Math.tan(camera.fov*Math.PI/360);
  drift.x+=(drift.gx-drift.x)*.05;drift.y+=(drift.gy-drift.y)*.05;
  const need=track(t,[[0,3.25],[1.25,4.7],[2.4,3.6],[4,3],[5.6,3.15]]),at=track(t,[[0,1.6],[3,3],[4.1,6.5]]);
  let back=Math.max(track(t,[[0,9.5],[1.25,9.3],[2.55,13.6],[3.9,14.4],[4.9,14.4],[END,13.7],[TURN-.4,13.3],[TURN+3.2,12.4],[STOPS[7]+1,12.4],[STOPS[8],11.4]]),at+need/(view*ratio));
  // On a squarer screen, stand further back so the picture clears the words.
  back=4.7+(back-4.7)*mix(1,Math.max(1,1.68/ratio),ease(TURN,TURN+3,t));
  const sway=.045*Math.sin(clock*.5),deep=dive(STOPS[9],t),ahead=square(STOPS[9],t);
  camera.position.set(track(t,[[HIT+.5,.3],[END,3.1],[TURN-.4,-.9],[TURN+3.2,1.35],[STOPS[7]+1,1.35],[STOPS[8],.75],[STOPS[8]+1.4,.45]])+drift.x*1.1,track(t,[[0,.8],[1.25,.92],[2.6,1.15],[HIT-.05,.95],[HIT+.24,.9],[HIT+.92,-2.3],[END,-2.95],[TURN-.4,-1.75],[TURN+3.2,-1.75]])+sway-drift.y*.25*(t<GO?1:.4),back);
  // Inside the model it flies straight down the middle of the sheets.
  camera.position.x=mix(camera.position.x,PICTURE.x+drift.x*.3,ahead);camera.position.y=mix(camera.position.y,PICTURE.y+.1+sway-drift.y*.2,ahead);camera.position.z-=deep;
  const knock=Math.exp(-Math.max(0,t-HIT)*7)*(t>HIT?1:0)*.12;
  camera.position.x+=Math.sin(t*71)*knock;camera.position.y+=Math.sin(t*59)*knock*.5;
  camera.lookAt(mix(track(t,[[TURN,0],[TURN+3.2,.55]]),PICTURE.x,ahead),mix(track(t,[[0,1.5],[1.2,1.95],[2.5,7],[3,6.3],[3.85,1],[HIT+.24,.75],[HIT+.95,-2.35],[END,-2.7],[TURN-.4,-2.55],[TURN+3.2,-2.05]]),PICTURE.y,ahead),track(t,[[0,0],[3,1],[4.2,6.5]])-deep);
  // A few steps to where the whole diagram fits.
  const seat=ease(STOPS[10]+.2,STOPS[10]+2.1,t);
  if(seat>0){const a=net.view(ratio),gaze=camera.getWorldDirection(ahead3).multiplyScalar(a.at.distanceTo(a.look)).add(camera.position).lerp(a.look,seat);camera.position.lerp(a.at,seat);camera.position.x+=drift.x*.12*seat;camera.position.y+=sway*.25*seat;camera.lookAt(gaze)}
  const into=chip.camera(t,camera,ratio,sway),round=ease(STOPS[14]+2.3,STOPS[14]+4.7,t);
  if(into){
   // From the chip to one diagram, on to the next, and back to the way out.
   const near=ease(STOPS[12]+.2,STOPS[12]+2.3,t)*(1-ease(STOPS[14]+.05,STOPS[14]+1.3,t));
   if(near>0){const a=models[0].view(ratio),b=models[1].view(ratio),on=ease(STOPS[13]+.3,STOPS[13]+2.3,t);into.at.lerp(a.at.lerp(b.at,on),near);into.look.lerp(a.look.lerp(b.look,on),near);into.at.x+=drift.x*.12*near;into.at.y+=sway*.25*near}
   const look=camera.getWorldDirection(ahead3).multiplyScalar(into.at.distanceTo(into.look)).add(camera.position).lerp(into.look,into.k);
   camera.position.lerp(into.at,into.k);
   // Out of the roof, and round to the front of the rover.
   if(round>0){const to=words.view(ratio);for(const [i,part] of [[15,pair],[16,data],[17,build]]){const then=ease(STOPS[i]+.4,STOPS[i]+2.6,t);if(then>0){const b=part.view(ratio);to.at.lerp(b.at,then);to.look.lerp(b.look,then)}}camera.position.lerp(to.at,round);camera.position.x+=drift.x*.25*round;camera.position.y+=(sway*.5+1.1*Math.sin(Math.PI*round))*round*(2-round)*.5;look.lerp(to.look,round)}
   camera.lookAt(look)
  }
  camera.updateMatrixWorld();
  // Once the camera is down the shaft, the rover's shell would only be in the way.
  if(into&&round<=0&&(chip.when(t)>7||camera.position.y<chip.hole.y-.25))pose.visible=false;
  camera.aspect=ratio;
  if(tall)camera.setViewOffset(wide,high,0,high*track(t,[[0,.14],[2.4,.05],[4,.05],[5.4,.16]]),wide,high);
  else camera.setViewOffset(wide,high,-wide*track(t,[[0,.18],[2.2,.1],[4,.1],[5.4,.17],[STOPS[7]+1,.17],[STOPS[8],.225]])*(1-.8*ahead)*(1-(into?into.flat*(1-round):0)),0,wide,high);
  camera.updateProjectionMatrix();
  // Above or below is decided by the camera alone.
  const under=camera.position.y<0,cold=under?1:0;
  air.under.value=water.under.value=cold;
  scene.fog.color.setRGB(.035,.235,.262);scene.fog.density=under?.058:0;
  fill.intensity=under?1.15:.55;fill.color.set(under?0x8fe0dc:0xa9d3d6);fill.groundColor.set(under?0x0b2b30:0x4a3d2c);
  suns.forEach(({l,warm,power},i)=>{l.color.copy(warm).lerp(cool,cold*(i===0?.3:i===1?.45:.9));l.intensity=power*(under?[1.05,1.5,.4,2.4][i]:1)});
  craft.lamp.intensity=(18*crack*(1-open)+120*open)*(under?1.5:1);
  bloom.material.opacity=.2*crack+.55*open;bloom.scale.setScalar(3+7*open);
  parts.forEach((set,i)=>set.forEach(s=>{s.material.opacity=.62*ease(END+1.1+.55*i,END+1.6+.55*i,t)*(1-ease(TURN,TURN+.8,t))*(.85+.15*Math.sin(clock*2.2-i*1.4))}));
  bench.draw(t,clock,camera);inside.draw(t,clock,camera);net.draw(t,clock,ratio);chip.draw(t,clock,camera,models.find(m=>m.owns(t))?.k);models.forEach(m=>m.draw(t,clock,ratio));words.draw(t,clock,ratio);pair.draw(t,clock,ratio);data.draw(t,clock,ratio);build.draw(t,clock);
  // Inside the chip there is no sea.
  const sea=under&&!(t>STOPS[11]&&chip.room.visible);
  bed.visible=sea;drifting.o.visible=sea;drifting.u.show.value=ease(HIT+.2,HIT+1.3,t)*(1-.6*ease(SHOW,SHOW+1,t))*(1-ease(STOPS[11]+5,STOPS[11]+6,t)+ease(STOPS[14]+2.5,STOPS[14]+4,t));
  cones.on.value=under?ease(HIT+.7,HIT+1.9,t)*(1+.2*ease(SHOW,SHOW+1,t))*(1-.85*ease(STOPS[14]+2,STOPS[14]+3.5,t)):0;
  beam.mesh.rotation.y=-YAW;
  for(const u of [air,water,beam.u,dust,drifting.u])u.clock.value=clock;
  water.open.value=beam.u.open.value=dust.open.value=open;
  beam.u.crack.value=water.crack.value=crack;water.lift.value=lift;water.seam.value=breath*(1-open);
  water.since.value=t-HIT;water.push.value=Math.exp(-kick*1.3)*ease(GO,GO+.1,t)+.5*Math.exp(-rock)*ease(HIT+.35,HIT+.6,t);
  for(const k of ['sparks','spray','bubbles'])fx[k].u.t.value=t;
  fx.sparks.o.visible=t>GO&&t<GO+3&&!under;fx.spray.o.visible=t>HIT&&t<HIT+2&&!under;fx.bubbles.o.visible=t>HIT&&t<END&&under;
  fx.crown.u.q.value=t-HIT;fx.crown.o.visible=t>HIT&&t<HIT+1&&!under;
  const over=ease(HIT+.3,HIT+.47,t)*(1-ease(HIT+.52,HIT+.98,t));
  fx.wash.u.amount.value=over;fx.wash.u.q.value=t-HIT;fx.wash.u.ratio.value=ratio;fx.wash.o.visible=over>.003;
  renderer.render(scene,camera)
 }
 if(size()){
  await renderer.compileAsync(scene,camera);
  // Send every set to the graphics card now, so the first press does not stutter.
  bench.wake();inside.wake();
  for(const t of [1.6,HIT+.12,HIT+.9,END,STOPS[4],STOPS[8]-.6,STOPS[8]+3,STOPS[8]+6,STOPS[9]+5,STOPS[10],STOPS[10]+4,STOPS[11],STOPS[11]+4.4,STOPS[11]+6.5,STOPS[12]+4,STOPS[13],STOPS[13]+4,STOPS[14],STOPS[14]+3,STOPS[15],STOPS[16],STOPS[17],STOPS[18],0])draw(t,0);
  bench.rest();inside.rest()
 }
 if(broken)throw Error(broken);
 return {stops:STOPS,words:WORDS,draw,load:async()=>{const [photo]=await Promise.all([inside.load(),bench.load()]);bench.other.value=photo},look(x,y){drift.gx=x;drift.gy=y},info:renderer.info}
}
