/* The datasets, thrown out by the rover as three sheets of glass: pictures on the
   left, language and sensor readings on the right. The rows fill in from the top.
   Everything is a function of t, so it also runs backwards. */
import * as T from 'three';
import {v,ease,group,geo,paint} from '../../shapes.mjs';
import {eye} from '../../vehicle.mjs';
import {PARK,FACING} from './arrival-chip.mjs';
import {PASS,HOLO,makeFan} from './arrival-words.mjs';
import {GROUPS,total} from './arrival-sets.mjs';

export const LOW=1.2,LIFTED=.36;                         // how far the rover sinks, less a little while it hides behind the sheets
export const DATA={fire:1.3,rows:2.2,fill:3.6,end:6.4};
const COLOUR=['#a5f0d6','#ffd08e','#bcd6ff'],FONT='DM, sans-serif',PX=200;
const WIDE=3.16,TALL=4.3,GAP=.16,HEAD=.92;    // HEAD is measured in rows
const comma=n=>n.toLocaleString('en-GB');

/* One sheet: a heading, then a row for each dataset. */
function sheet(panel,clock,{name,unit,sets},colour,x,top,row){
 const rows=sets.length+HEAD,h=rows*row,w=Math.round(WIDE*PX*1.6),H=Math.round(h*PX*1.6),r=row*PX*1.6,pad=34;
 const map=paint(w,H,c=>{
  c.clearRect(0,0,w,H);c.textBaseline='alphabetic';
  c.fillStyle=colour;c.font=`700 46px ${FONT}`;c.fillText(name,pad,r*.6);
  c.textAlign='right';c.font=`500 31px ${FONT}`;c.fillText(`${sets.length} ${sets.length>1?'datasets':'dataset'} · ${comma(total({sets}))} ${unit}`,w-pad,r*.6);
  sets.forEach(([title,n,each,use],i)=>{
   const y=(HEAD+i)*r;
   c.fillStyle='rgba(186,237,226,.2)';c.fillRect(pad,y,w-pad*2,2);
   c.textAlign='left';c.fillStyle='#f6fcf8';c.font=`600 40px ${FONT}`;c.fillText(title,pad,y+r*.46);
   c.fillStyle='#b4ccc5';c.font=`500 28px ${FONT}`;c.fillText(use,pad,y+r*.8);
   c.textAlign='right';c.fillStyle=colour;c.font=`700 40px ${FONT}`;c.fillText(comma(n),w-pad,y+r*.46);
   c.fillStyle='#b4ccc5';c.font=`500 28px ${FONT}`;c.fillText(each,w-pad,y+r*.8)
  })
 });
 map.anisotropy=8;
 const m=geo(panel,new T.PlaneGeometry(WIDE,h),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,
  uniforms:{map:{value:map},seen:{value:0},fill:{value:0},clock,tint:{value:new T.Color(colour)}},vertexShader:PASS,
  fragmentShader:`uniform sampler2D map;uniform float seen,fill,clock;uniform vec3 tint;varying vec2 q;${HOLO}
  void main(){
   // Whole rows arrive one after the other, under a bright line.
   float down=(1.-q.y)*${rows.toFixed(3)},row=max(0.,floor(down-${HEAD.toFixed(2)})+1.),at=fill*${(sets.length+1).toFixed(1)};
   float on=smoothstep(row,row+.7,at),edge=smoothstep(0.,.5,at-row)*(1.-smoothstep(.5,1.6,at-row));
   vec4 m=texture2D(map,q);
   vec2 e=min(q,1.-q)*vec2(${WIDE.toFixed(3)},${h.toFixed(3)});float d=min(e.x,e.y),rim=smoothstep(.02,.008,d);
   vec3 back=vec3(.001,.012,.016)+tint*(.012+.05*edge+.1*exp(-d*13.));
   vec3 c=mix(back,tint,rim*.55);c=mix(c,m.rgb,m.a*on)*mix(1.,beam(q,clock,110.),.45);
   gl_FragColor=vec4(c,max(.92,rim)*seen);
   #include <colorspace_fragment>
  }`}),x,top-h/2,0);
 m.renderOrder=72;return m
}

export function makeData(scene,{at}){
 const root=group(scene,PARK.x,PARK.y-LOW,PARK.z);root.rotation.y=FACING;
 const middle=v(0,1.52,2.5),panel=group(root,...middle),lens=v(...eye).add(v(0,LIFTED,.05)),clock={value:0};
 const [pictures,words,sensors]=GROUPS,side=(WIDE+GAP)/2,right=(TALL-GAP)/(words.sets.length+sensors.sets.length+HEAD*2);
 const sheets=[
  sheet(panel,clock,pictures,COLOUR[0],-side,TALL/2,TALL/(pictures.sets.length+HEAD)),
  sheet(panel,clock,words,COLOUR[1],side,TALL/2,right),
  sheet(panel,clock,sensors,COLOUR[2],side,-TALL/2+right*(sensors.sets.length+HEAD),right)];
 const {fan,spark,reach}=makeFan(root,clock,lens);
 const flat=new T.Quaternion(),spinY=new T.Quaternion().setFromAxisAngle(v(0,1,0),-FACING);
 const turn=p=>p.applyAxisAngle(v(0,1,0),FACING).add(PARK).add(v(0,-LOW,0));
 function view(ratio){
  const back=Math.max(8,(WIDE*2+GAP)/(.5*2*Math.tan(25*Math.PI/180)*ratio)),aim=v(.08,middle.y-.08*back,middle.z);
  return {at:turn(aim.clone().add(v(-.04,.05,1).normalize().multiplyScalar(back))),look:turn(aim)}
 }
 let shape=0;
 function face(ratio){
  if(shape===ratio)return;shape=ratio;
  const a=view(ratio);flat.setFromRotationMatrix(new T.Matrix4().lookAt(a.at,a.look,v(0,1,0)));
  panel.quaternion.copy(spinY).multiply(flat);panel.updateMatrix();reach(panel,[WIDE+GAP/2,TALL/2])
 }
 function draw(t,time,ratio){
  const s=t-at;root.visible=s>DATA.fire-.4&&s<DATA.end+.8;if(!root.visible)return;
  clock.value=time;face(ratio);
  const stay=1-ease(DATA.end+.05,DATA.end+.75,s);
  fan.material.uniforms.seen.value=ease(DATA.fire,DATA.fire+.8,s)*stay;
  spark.material.opacity=.7*stay*ease(DATA.fire-.35,DATA.fire+.1,s)*(.9+.1*Math.sin(time*9));
  sheets.forEach((m,i)=>{
   const u=m.material.uniforms,late=.18*i;
   u.seen.value=stay*ease(DATA.fire+.35+late,DATA.fire+1+late,s);
   u.fill.value=Math.max(0,Math.min(1,(s-DATA.rows-late-(i===2?DATA.fill*.75:0))/(i===2?.6:DATA.fill)))
  })
 }
 return {draw,view}
}
