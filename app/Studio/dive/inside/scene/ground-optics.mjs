/* The same six-wheel asset is isolated on an inspection turntable. Distances are
   input values. Angles, framing and brass marks are illustrative scene geometry. */
import * as T from 'three';
import {rover} from '../../vehicle.mjs';
import {group,v,box,geo,disk,ring,join,paint,solid,metal,glow,ease,clamp,TAU,mix,rand} from '../../shapes.mjs';
const ink=0x14282f,gold=0xe7ae65,foam=0x8cfcee;
const wheel=.562, radius=3.47;
const directions={left:1,right:-1,forward:0};
function machine(space){
 const pad=group(space,0,-1.135,0);
 const brushed=paint(1024,1024,c=>{
   const r=rand(300);
   c.fillStyle='#253d42';c.fillRect(0,0,1024,1024);c.translate(512,512);
   for(let i=0;i<1200;i++){
     c.lineWidth=.4+r()*1.5;
     c.strokeStyle=r()<.51?'#020f1717':'#7cc8c410';
     c.beginPath();c.arc(0,0,r()*510,0,TAU);c.stroke()
   }
   for(const k of [228,293,319,437,490]){
     c.lineWidth=1.4;c.strokeStyle=k===437?'#9cc4b860':'#63989126';
     c.beginPath();c.arc(0,0,k,0,TAU);c.stroke()
   }
   c.lineWidth=2;
   for(let i=0;i<180;i++){
      c.save();c.rotate(Math.PI*i/90);
      c.strokeStyle=i%5?'#8bc4c25a':'#b3eee0a4';
      c.beginPath();c.moveTo(0,433);c.lineTo(0,433-(i%5?8:23));c.stroke();
      if(i%15===0){
        c.font='500 14px Consolas';c.fillStyle='#bddcd2';c.textAlign='center';c.fillText(String(i*2).padStart(3,'0'),0,395)
      }
      c.restore()
   }
 });
 brushed.anisotropy=4;
 const steel=metal(0x273e43,.34,.74),dark=metal(0x0e1d23,.45,.42),
       copper=metal(0xbc7f47,.3,.7),rim=solid(0x73ccc0),amber=solid(0xffc588);
 disk(pad,steel,0,-.21,0,3.89,.36,'y',128);
 disk(pad,dark,0,-.11,0,3.81,.2,'y',128);
 const top=geo(pad,new T.CircleGeometry(3.74,144),metal(0xffffff,.55,.28,{map:brushed}));
 top.rotation.x=-Math.PI/2;
 for(const [r,y,d,m] of [[3.79,-.016,.052,steel],[3.57,-.012,.018,copper],[3.863,-.14,.012,rim],[3.901,-.32,.014,copper],[3.255,.003,.006,rim]])
    ring(pad,m,0,y,0,r,d,'y',128);
 for(let i=0;i<72;i++){
    const edge=group(pad);edge.rotation.y=i*TAU/72;
    box(edge,i%9?steel:copper,0,-.22,3.88,.19,.084,.025);
    if(i%3===0)disk(edge,i%9?dark:amber,0,0,3.675,.033,.017,'y',8);
 }
 const floor=geo(pad,new T.CircleGeometry(24,128),metal(0x081922,.77,.22),0,-.52,0);
 floor.rotation.x=-Math.PI/2;
 for(let j=0;j<7;j++)ring(pad,steel,0,-.522,0,4.6+j*.82,.012,'y',120);
 // A circular, dark studio sweep avoids occluding the travelling lens.
 const sweep=geo(pad,new T.CylinderGeometry(24,21,17,144,1,true),
   metal(0x08242c,.64,.19,{side:T.BackSide}),0,7.81,0);
 for(const j of [0,1,2])ring(pad,steel,0,-.507,0,11.2+j*.065,.012,'y',160);
 join(pad);
 const shadow=paint(256,256,c=>{
   c.translate(128,128);c.scale(1,.84);
   const g=c.createRadialGradient(0,0,4,0,0,128);
   g.addColorStop(0,'#000e');g.addColorStop(.56,'#000b');g.addColorStop(1,'#0000');
   c.fillStyle=g;c.fillRect(-128,-128,256,256)
 },false);
 const contact=group(space,0,-1.12,0);
 const mat=solid(0x011014,{map:shadow,transparent:true,depthWrite:false});
 function pool(x,z,w,h){const plane=geo(contact,new T.PlaneGeometry(w,h),mat,x,.002,z);plane.rotation.x=-Math.PI/2}
 pool(0,0,4.5,6.2);
 for(const x of [-1.19,1.19])for(const z of [-1.245,0,1.245])pool(x,z,1.12,1.34);
 // Four inlays are tied to the entered readings. Their filled extent is linear on [0,5] m.
 const gauges=[0,1,-1,2].map((k,i)=>{
   const arm=group(pad);arm.rotation.y=k*Math.PI*.5;
   const glowMat=solid(foam);
   const housing=box(arm,dark,0,.021,2.62,.144,.036,.98,.02);
   const strip=box(arm,glowMat,0,.043,2.13,.075,.015,1);
   ring(arm,glowMat,0,.05,3.45,.061,.013,'y',22);
   return {arm,strip,housing,glowMat}
 });
 const path=group(pad,0,.018,0),light=solid(foam);
 for(let i=0;i<3;i++)for(const side of [-1,1]){
    const bar=box(path,light,side*.125,.02,2.56+i*.235,.314,.02,.04);
    bar.rotation.y=side*.56
 }
 const corona=ring(path,light,0,-.008,0,3.3,.025,'y',64,.54);
 corona.rotation.z=Math.PI*1.5-.27;
 return {contact,path,light,gauges,pad}
}

function optics(space){
 const set=group(space,0,0,0);
 const shell=metal(0x35646c,.22,.74),ivory=solid(0xf8efcf);
 const casework=group(set),source=group(set,0,-1.42,0);
 for(let i=0;i<5;i++){
   const hoop=ring(casework,shell,0,-1.42,-.18-i*.09,.43+i*.096,.026,'z',58);
   hoop.scale.z=.93
 }
 const mat=solid(0xaffff1);
 ring(source,mat,0,0,.018,.39,.013,'z',64);
 geo(source,new T.SphereGeometry(.235,36,24),metal(0x114351,.14,.48));
 glow(source,0,0,.255,1.6,foam,.61);
 join(casework);
 const samples=Array.from({length:16},()=>{
   const tip=group(set);
   const color=solid(foam);
   geo(tip,new T.SphereGeometry(.087,20,14),ivory);
   ring(tip,color,0,0,0,.145,.015,'z',34);
   ring(tip,shell,0,0,-.06,.215,.018,'z',36);
   glow(tip,0,0,.015,1.3,foam,.33);
   const bead=geo(set,new T.SphereGeometry(.035,10,8),ivory);
   const line=geo(set,new T.BufferGeometry(),color);
   const glowline=geo(set,new T.BufferGeometry(),solid(foam,{opacity:.14,transparent:true,depthWrite:false}));
   return {tip,line,glowline,bead,color}
 });
 let last='';
 function fill(o){
   const {trace,head,query,word}=o,key=trace.model+'|'+trace.words.join(' ')+'|'+head+'|'+query+'|'+word;
   if(last===key)return;
   last=key;
   const a=trace.attention[head][query];
   samples.forEach((s,i)=>{
     const flag=i<a.length;
     for(const mesh of [s.tip,s.line,s.glowline,s.bead])mesh.visible=flag;
     if(!flag)return;
     const r=a[i],k=a.length===1?0:(2*i/(a.length-1)-1);
     s.tip.position.set(k*Math.min(3.55,a.length*.82),1.46-.42*k*k,-.57*k*k);
     s.tip.scale.setScalar(Math.min(1,10/a.length));
     s.curve=new T.CubicBezierCurve3(v(0,-1.4,.008),v(k*2,-.96,1.13),v(s.tip.position.x,.15,-.87),s.tip.position.clone());
     for(const mesh of [s.line,s.glowline]){
       mesh.geometry.dispose();
       mesh.geometry=new T.TubeGeometry(s.curve,48,(mesh===s.line?.009:.033)+r*(mesh===s.line?.082:.127),8,false)
     }
     s.color.color.setHex(i===word?gold:foam);
     s.glowline.material.color.copy(s.color.color);
   })
 }
 return {set,samples,paint(o){
    fill(o);
    for(const s of samples)if(s.bead.visible){
       s.bead.position.copy(s.curve.getPointAt(o.motion?(o.time*.44)%1:.48))
    }
 }}
}

export function reviewOptics(environment){
 const space=new T.Scene(),eye=new T.PerspectiveCamera(39,1,.06,64);
 space.background=new T.Color(0x06161e);space.fog=new T.FogExp2(0x071921,.062);
 space.environment=environment;space.environmentIntensity=.82;
 const floor=machine(space),body=rover(space,true),fiber=optics(space);
 const wheels=body.children.filter(x=>x.name==='review axle').map(h=>[h,h.quaternion.clone()]);
 const axis=v(0,1,0);
 if(wheels.length!==6)throw Error('Inspect wheel grouping.');
 const ambient=new T.HemisphereLight(0xdefff3,0x77879f,1.04);space.add(ambient);
 function light(c,x,y,z,w){
   const l=new T.DirectionalLight(c,w);l.position.set(x,y,z);space.add(l);return l
 }
 const key=light(0xfff1dd,6,7,4,2.28),rim=light(0x8bffff,-6,5,-7,3.23);
 light(0xffb574,5,2,-5,.81);
 const target=v(),pos=v();
 return {draw(o,w,h){
   const {box:rect,trace,angle,zoom,brightness,move,stage,distance}=o;
   const anatomy=stage==='attention'&&!!trace;
   const k=o.focus;
   const turn=directions[o.direction]||0; // Rover front +Z, its left +X.
   const yaw=turn*ease(0,.7,move)*1.14;
   const advance=ease(turn?.64:.02,1,move)*(turn?.56:1.02);
   body.position.set(advance*Math.sin(yaw),0,advance*Math.cos(yaw));
   body.rotation.set(0,yaw,0);
   body.userData.optics.time.value=o.motion?o.time:0;
   body.userData.optics.opening.value=0;
   floor.contact.rotation.y=yaw;
   floor.contact.position.set(body.position.x,-1.12,body.position.z);
   for(const [hub,initial] of wheels){
     // Rotation about each axle. Opposite track signs for a stationary pivot.
     const roll=(advance-hub.position.x*yaw)/wheel;
     hub.quaternion.copy(initial).multiply(new T.Quaternion().setFromAxisAngle(axis,roll*Math.sign(hub.position.x)))
   }
   key.intensity=brightness*2.28;rim.intensity=brightness*3.23;
   floor.gauges.forEach((g,j)=>{
     const amount=clamp((distance?.[j]??0)/5);
     g.strip.scale.z=.98*amount;g.strip.position.z=2.13+.49*amount;
     g.glowMat.color.setHex(o.axis===j?(o.blocked?0xff8265:0xfad397):0x89e8de)
   });
   floor.path.visible=!!o.direction;
   floor.light.color.setHex(o.blocked?0xff8060:move===1?0xffde96:0x93ffee);
   floor.path.rotation.y=turn*1.14;
   if(floor.path.visible)floor.path.position.y=.042;
   // An optical insert appears in front of the rover as the camera approaches.
   if(anatomy)fiber.paint(o);
   fiber.set.visible=anatomy;
   fiber.set.scale.setScalar(.56+.44*k);
   fiber.set.position.set(0,2.6,3.8);
   const follow=ease(.06,.65,k);
   const az=mix(.66+(o.motion?.027*Math.sin(.22*o.time):0)+o.rear*2.68,0,follow)+angle*(1-.82*follow);
   const pitch=mix(.48+.28*o.rear,.015,follow)+o.pitch*(1-.75*follow);
   target.set(body.position.x*.4,mix(-.12,2.58,follow),mix(body.position.z*.4,3.82,follow));
   const d=mix(10.2,9.25,follow)/zoom;
   pos.set(Math.sin(az)*Math.cos(pitch),Math.sin(pitch),Math.cos(az)*Math.cos(pitch));
   eye.position.copy(pos).multiplyScalar(d).add(target);
   eye.lookAt(target);
   const span=Math.max(mix(7.6,trace?.words.length>4?8.68:6.86,follow)/rect.width,
                       mix(5.15,5.8,follow)/rect.height);
   eye.fov=2*Math.atan(span*h/(2*mix(10.2,9.25,follow)))*180/Math.PI;
   eye.setViewOffset(w,h,w*.5-rect.left-rect.width*.5,h*.5-rect.top-rect.height*.5,w,h);
   eye.updateProjectionMatrix();eye.updateMatrixWorld();
   const keys=[];
   if(anatomy){
     fiber.set.updateMatrixWorld();
     for(const point of fiber.samples)if(point.tip.visible){
       const v=point.tip.getWorldPosition(new T.Vector3()).project(eye);
       keys.push([(1+v.x)*w*.5-rect.x,(1-v.y)*h*.5-rect.y])
     }
   }
   const pose={keys,yaw,advance,wheels:wheels.length,azimuth:az,mode:anatomy?'attention':'simulation',
               coordinate:body.position.toArray(),head:o.head,query:o.query,key:o.word};
   return {space,eye,pose}
 }}
}
