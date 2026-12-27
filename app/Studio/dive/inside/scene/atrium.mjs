// The dry inspection bay. The photograph beyond the objective is a study
// specimen, never the location of the six-wheeled ground demonstrator.
import {T,group,geo,TAU,v,rand,mix} from './optical.mjs';
import {box,ring,disk,metal,solid,paint,join} from '../../shapes.mjs';
import {lightProbe} from '../../../reef-art.mjs';

function finish(){
 const random=rand(718),size=1024;
 return paint(size,size,g=>{
  g.fillStyle='#939d9e';g.fillRect(0,0,size,size);
  g.translate(512,512);
  for(let j=0;j<1350;j++){
   g.strokeStyle=random()>.4?'rgba(4,15,18,.085)':'rgba(210,207,172,.09)';
   const a=random()*TAU;
   g.beginPath();g.arc(0,0,random()*512,a,a+random()*TAU);g.stroke()
  }
  for(const [x,y,w,h] of [[0,0,304,317],...[-184,184].flatMap(x=>[-193,0,193].map(y=>[x,y,86,74]))]){
    g.save();g.translate(x,y);g.scale(w,h);
    const haze=g.createRadialGradient(0,0,.12,0,0,1);
    haze.addColorStop(0,'rgba(1,10,15,.96)');haze.addColorStop(.54,'rgba(2,10,15,.66)');haze.addColorStop(1,'rgba(2,8,12,0)');
    g.fillStyle=haze;g.fillRect(-1,-1,2,2);g.restore()
  }
  for(let i=0;i<180;i++){
    g.save();g.rotate(i*TAU/180);
    g.fillStyle=i%5?'#778d90':'#c8d7cc';
    g.fillRect(447,-.9,i%5?6:17,i%5?1.1:2);
    if(i%15===0){g.font='600 12px monospace';g.textAlign='center';g.rotate(Math.PI/2);g.fillText(String(i*2).padStart(3,'0'),0,-425)}
    g.restore()
  }
 })
}
function terrace(root){
 const stand=group(root,0,-1.115,0);
 const satin=metal(0x97a6a8,.38,.56,{map:finish()}),iron=metal(0x1e2d33,.32,.68),inlay=metal(0xc68e5c,.27,.75);
 const strip=solid(0xb2ffed,{toneMapped:false}),rubber=metal(0x071016,.71,.14);
 const top=disk(stand,satin,0,-.072,0,3.29,.144,'y',160);
 top.receiveShadow=true;
 disk(stand,rubber,0,-.221,0,3.318,.17,'y',144,3.05);
 disk(stand,iron,0,-.46,0,3.11,.36,'y',144,3.68);
 disk(stand,iron,0,-.72,0,18,.33,'y',148);
 for(const [r,y,w,m] of [[3.255,.001,.013,inlay],[3.315,-.06,.04,iron],[3.3,-.123,.016,strip],[2.61,.002,.008,iron],[2.659,.002,.006,inlay],[3.078,.002,.005,iron],[4.22,-.54,.039,inlay],[4.29,-.54,.018,iron],[5.8,-.54,.019,strip]]){
    ring(stand,m,0,y,0,r,w,'y',156)
 }
 for(let i=0;i<36;i++){
   const arm=group(stand);arm.rotation.y=i*TAU/36;
   disk(arm,iron,0,.002,3.167,.041,.014,'y',12);
   disk(arm,rubber,0,.011,3.167,.022,.009,'y',6);
   if(i%3===0)box(arm,iron,0,-.548,7.3,.033,.021,5.85)
 }
 join(stand);stand.traverse(o=>{if(o.material===satin)o.receiveShadow=true});
 return stand
}
// A rolled metal shell with slotted light wells behind it. The illumination
// depends on the viewing direction, so the camera orbits real parallax.
function lantern(root){
 const wall=new T.ShaderMaterial({side:T.BackSide,
   vertexShader:`varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
   varying vec3 at;
   float pow2(float a){return a*a;}
   void main(){
     float x=atan(at.x,at.z),h=at.y;
     float slot=x*9.5493, ridge=fract(slot);
     float s=sin(x*3.+.5);
     float slit=smoothstep(.0,.035,ridge)*(1.-smoothstep(.85,.98,ridge));
     float halo=exp(-.047*pow2(h-1.1))*(.43+.41*s+.16*cos(7.*x));
     vec3 warm=vec3(.85,.49,.24);
     vec3 tint=mix(vec3(.12,.54,.61),warm,.88*smoothstep(.57,.98,cos(x*2.+2.3)));
     vec3 c=vec3(.011,.024,.045)+tint*(.035+.68*halo)*(.48+.52*slit);
     c+=vec3(.26,.61,.73)*pow(max(0.,sin(60.*x-.4)),7.)*.087;
     c+=tint*.18*exp(-.56*pow2(h-4.));
     c+=vec3(.9,1.,.9)*exp(-38.*pow2(h-4.32))*.56*slit;
     c*=.26+.74*smoothstep(-1.6,.34,h);
     gl_FragColor=vec4(c,1.);
   }`});
 const hull=geo(root,new T.CylinderGeometry(11.6,11.6,30,144,1,true),wall);hull.renderOrder=130;
 const frame=group(root),rail=metal(0x28414a,.39,.62),beam=solid(0xb3ede9,{toneMapped:false}),warm=solid(0xffbe76,{toneMapped:false});
 for(const [r,h,d,m] of [[10.3,3.75,.09,rail],[10.4,-.4,.13,rail],[7.82,5.56,.088,beam],[7.9,5.4,.14,rail],[9.5,-.87,.031,warm],[9.5,-1.05,.12,rail]])ring(frame,m,0,h,0,r,d,'y',140);
 for(let j=0;j<30;j++){
   const mount=group(frame);mount.rotation.y=j*TAU/30+.056;
   box(mount,rail,0,1.35,10.57,.12,6.52,.22);
   box(mount,rail,.23,1.35,10.59,.034,6.52,.19);
   if(j%3===0){
     box(mount,rail,0,1.2,9.62,.38,5.97,.31);
     box(mount,j%2?beam:warm,0,1.16,9.445,.055,3.75,.014);
     for(let k=0;k<4;k++)box(mount,warm,.027*k-.041,-.986,9.45,.011,.18,.017)
   }
 }
 join(frame)
}
export function environment(renderer,scene,compact,insideOnly=false){
 const exterior=group(scene);exterior.name='Inspection bench / concept model';
 scene.background=new T.Color(0x071929);
 scene.fog=new T.FogExp2(0x163744,.041);lightProbe(renderer,scene);
 renderer.shadowMap.enabled=!insideOnly;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const hemi=new T.HemisphereLight(0xdfffff,0x243449,1.13);scene.add(hemi);
 for(const [colour,power,x,y,z] of [[0xffeed1,3.75,4,8,3],[0x76e6ff,3.9,-4,5,-6],[0xffb968,1.68,5,1,-2]]){
   const lamp=new T.DirectionalLight(colour,power);lamp.position.set(x,y,z);
   if(y===8&&!insideOnly){
    lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);
    Object.assign(lamp.shadow.camera,{left:-3.5,right:3.5,top:3.5,bottom:-3.5,near:4,far:16});
    lamp.shadow.camera.updateProjectionMatrix();lamp.shadow.bias=-.00019;lamp.shadow.normalBias=.009
   }
   scene.add(lamp)
 }
 let shadows=!insideOnly;
 if(!insideOnly){terrace(exterior);lantern(exterior)}
 const near=new T.Color(0x183440),deep=new T.Color(0x041723);
 return {ready:Promise.resolve(),exterior,update(camera,t,inside,covered=false){
    exterior.visible=!insideOnly&&!covered&&inside<.998;
    if(exterior.visible&&shadows){renderer.shadowMap.needsUpdate=true;shadows=false}
    scene.fog.color.copy(near).lerp(deep,inside);
    scene.fog.density=mix(.042,.258,inside)
 }}
}
