/* Inspection rover concept. Six wheels are illustrative. No pinout or vehicle
   dimensions in this view are fabrication instructions. The optical axis is +Z. */
import * as T from 'three';
import {TAU,v,group,box,geo,disk,ring,tube,stick,metal,solid,paint,tag,glow,join,rand} from './shapes.mjs';
export const eye=[0,.32,1.82];

function brushed(){
 const rng=rand(88),t=paint(512,512,c=>{
   c.fillStyle='#b9b9b9';c.fillRect(0,0,512,512);
   for(let j=0;j<16000;j++){const b=Math.floor(70+rng()*155);c.fillStyle='rgba('+[b,b,b,.75].join(',')+')';c.fillRect(rng()*512,rng()*512,.5+rng()*4,1)}
   for(let k=0;k<78;k++){c.strokeStyle='rgba(52,54,48,.35)';c.lineWidth=rng()*.9;const x=rng()*512,y=rng()*512;c.beginPath();c.moveTo(x,y);c.lineTo(x+rng()*54,y+rng()*15);c.stroke()}
 },false);
 t.wrapT=t.wrapS=T.RepeatWrapping;t.repeat.set(2,2);return t
}
function buildFinish(){
 const roughnessMap=brushed();
 const rubber=metal(0x151f26,.67,.11,{bumpMap:roughnessMap,bumpScale:.008});
 const tire=metal(0x303b3c,.82,.08,{bumpMap:roughnessMap,bumpScale:.017});
 const alloy=metal(0xa7b8bb,.53,.8,{roughnessMap}),graphite=metal(0x36454a,.39,.78);
 const shell=metal(0xffa112,.58,.37,{roughnessMap,bumpMap:roughnessMap,bumpScale:.003});
 const ivory=metal(0xe3e5d6,.57,.42,{roughnessMap});
 const copper=metal(0xd48747,.42,.68), black=metal(0x07151e,.26,.6);
 const led=solid(0xdffff6,{toneMapped:false}),amber=solid(0xffb74d,{toneMapped:false});
 return {rubber,tire,alloy,graphite,shell,ivory,copper,black,led,amber}
}
function axle(g,M,sign,z){
 const {alloy,shell,graphite,black,tire,rubber,copper}=M;
 const y=-.57,x=1.19*sign;
 const hub=group(g,x,y,z);hub.rotation.z=-sign*Math.PI/2;
 disk(hub,rubber,0,0,0,.524,.43,'y',36);
 for(let s of [-1,1]){
   ring(hub,tire,0,.18*s,0,.465,.062,'y',42);
   ring(hub,rubber,0,.22*s,0,.419,.026,'y',42);
 }
 for(let j=0;j<22;j++){
   let a=j*TAU/22;
   const lug=group(hub,.52*Math.sin(a),0,.52*Math.cos(a));lug.rotation.y=a;
   for(let h of [-1,1]){
      const tread=box(lug,tire,0,h*.102,0,.092,.241,.084,.009);
      tread.rotation.z=h*.33;
   }
 }
 disk(hub,graphite,0,.221,0,.362,.075,'y',48);
 ring(hub,alloy,0,.264,0,.348,.014,'y');
 disk(hub,black,0,.266,0,.299,.02,'y',36);
 for(let j=0;j<8;j++){
   const a=j*TAU/8;
   let r=box(hub,graphite,.21*Math.sin(a),.277,.21*Math.cos(a),.107,.052,.204,.012);
   r.rotation.y=a-.17;
   disk(hub,alloy,.31*Math.sin(a),.298,.31*Math.cos(a),.022,.036,'y',6)
 }
 disk(hub,shell,0,.317,0,.154,.078,'y',32);
 disk(hub,graphite,0,.37,0,.081,.038,'y',8);
 disk(hub,alloy,0,.395,0,.042,.02,'y',6);
 for(let s of [-1,1]){
   stick(g,alloy,[sign*.74,-.21,z+s*.34],[x,-.58,z],.048);
   stick(g,graphite,[sign*.88,-.16,z+s*.34],[x,-.42,z+s*.1],.07)
 }
 disk(g,copper,sign*.96,-.57,z,.109,.55,'x',12);
 return hub
}
function sensor(g,M,x,y,z,s){
  const pod=group(g,x,y,z);pod.scale.setScalar(s);
  disk(pod,M.black,0,0,0,.207,.18);
  disk(pod,M.alloy,0,0,.081,.184,.06);
  disk(pod,M.graphite,0,0,.119,.139,.04);
  ring(pod,M.led,0,0,.141,.114,.011);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(Math.abs(i*j)===0)
    disk(pod,M.led,i*.048,j*.048,.143,.024,.01,'z',10);
  glow(pod,0,.01,.184,1.27,0x8fffdc,.68)
}
function optics(g,M){
 const {black,alloy,graphite,rubber,shell,copper,ivory,led}=M;
 const optic=group(g,...eye);
 // Front element sits beyond the bumper and surrounding bodywork at z=1.82.
 disk(optic,graphite,0,0,-.325,.584,.56,'z',80,.668);
 for(let [z,r,d,mat] of [[-.245,.626,.047,shell],[-.20,.612,.041,black],[-.185,.614,.018,alloy],[-.142,.588,.065,rubber],[-.077,.617,.064,graphite],[-.032,.59,.052,black]]){
   disk(optic,mat,0,0,z,r,d,'z',80)
 }
 for(let i=0;i<70;i++){
    const a=i*TAU/70;
    const m=box(optic,graphite,Math.sin(a)*.593,Math.cos(a)*.593,-.149,.018,.033,.067);
    m.rotation.z=-a;
 }
 for(let i=0;i<12;i++){
   let a=TAU*i/12;
   disk(optic,alloy,.54*Math.cos(a),.54*Math.sin(a),.004,.017,.012,'z',6);
   disk(optic,black,.54*Math.cos(a),.54*Math.sin(a),.012,.009,.008,'z',6)
 }
 ring(optic,alloy,0,0,-.009,.586,.009);
 ring(optic,copper,0,0,.005,.476,.014);
 ring(optic,led,0,0,.004,.456,.004);
 const type=paint(768,768,c=>{
   c.translate(384,384);c.font='bold 15px monospace';c.fillStyle='#d0dad4';c.textAlign='center';
   for(let [str,start] of [['E V I D E N C E   /   O P T I C S',-.62],['I M A G E   /   0 1',Math.PI-.34]]){
     c.save();c.rotate(start);for(let l of str){c.fillText(l,0,-317);c.rotate(.037)}c.restore()
   }
 });
 geo(optic,new T.PlaneGeometry(1.2,1.2),solid(0xffffff,{map:type,transparent:true,depthWrite:false}),0,0,.02);
 const glass=new T.ShaderMaterial({
   uniforms:{time:{value:0},opening:{value:0}},
   vertexShader:'varying vec2 q; varying vec3 N,V;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);N=normalMatrix*normal;V=-p.xyz;gl_Position=projectionMatrix*p;}',
   fragmentShader:`
   varying vec2 q; varying vec3 N,V;uniform float time,opening;
   void main(){
     vec2 p=q*2.-1.;float r=length(p),a=atan(p.y,p.x);
     float f=pow(1.-max(0.,dot(normalize(V),normalize(N))),2.);
     vec2 h=p+.19*normalize(V).xy;
     float ring=exp(-pow(abs(r-.72)*17.,2.));
     float field=.48+.43*sin(47.*a+9.*r)*sin(12.*a-23.*r);
     // Nine interlocking iris blades recede behind the curved front element.
     float theta=(a+opening*.69+6.2831853)*9./6.2831853;
     float segment=fract(theta-.43*r);
     float radius=r*cos((segment-.5)*.69813);
     float cut=.18+.83*opening;
     float blade=smoothstep(cut,cut+.006,radius)*(1.-smoothstep(.575,.62,r));
     float edge=1.-smoothstep(.01,.024,abs(segment-.09));
     vec3 col=vec3(.003,.009,.018)+vec3(.01,.235,.24)*ring*
        (.48+.35*sin(123.*r+sin(a))+.32*field);
     col+=vec3(.085,.16,.29)*pow(max(0.,1.-abs(r-.56)*5.),2.)*(.49+.47*sin(58.*r));
     col+=vec3(.02,.035,.058)*pow(.5+.5*cos(130.*r),6.);
     col*=smoothstep(.31+opening*.64,.56+opening*.48,r);
     col+=vec3(.04,.12,.144)*blade*(.056+.74*segment+.36*edge)*(.41+max(0.,p.y+.37));
     col+=vec3(.22,.58,.54)*blade*exp(-abs(radius-cut)*120.);
     vec2 uv=h*vec2(1.,1.18);
     float sky=pow(max(0.,1.-abs(length(uv+vec2(.12,.24))-.99)*5.5),1.7);
     col+=vec3(.32,.63,.59)*sky*smoothstep(.16,.74,p.y)*(.5+.42*sin(9.*a+.13*time));
     col*=.91+.09*cos(11.*a+7.*r);
     col+=vec3(.31,.78,.84)*exp(-pow(abs(length(h-vec2(-.22,.39)))*6.,2.));
     col+=vec3(.14,.48,.53)*exp(-pow(abs(length(h+vec2(.32,.49)))*6.5,2.));
     col+=vec3(.96,.68,.32)*exp(-pow(abs(length(h-vec2(.33,.19)))*24.,2.));
     col+=vec3(.075,.42,.49)*smoothstep(.37,.98,r)*max(0.,p.y)+vec3(.14,.25,.26)*f;
     gl_FragColor=vec4(col*(1.-opening),1.);
     #include <colorspace_fragment>
   }`});
 const lens=geo(optic,new T.CircleGeometry(.448,96),glass,0,0,.018);
 // Draw the opaque front element first. The depth buffer can then reject hull,
 // reef and seabed fragments that would be entirely covered in the close-up.
 lens.renderOrder=-60;
 lens.userData.loose=true;
 return glass.uniforms
}
export function rover(parent,rolling=false){
 const g=group(parent);g.name='Six-wheel concept / no physical validation';
 const M=buildFinish(),{shell,ivory,graphite,alloy,black,copper,rubber,led,amber}=M;
 box(g,black,0,-.23,-.1,1.86,.57,3.18,.17);
 box(g,graphite,0,.08,-.01,2.12,.69,2.96,.21);
 box(g,rubber,0,.36,-.05,2.16,.37,2.86,.112);
 box(g,shell,0,.55,-.1,2.12,.44,2.85,.175);
 box(g,ivory,0,.75,-.354,1.68,.15,1.52,.067);
 box(g,graphite,0,.839,-.35,1.35,.058,1.07,.028);
 for(let i=0;i<11;i++){
    box(g,black,0,.872,-.8+i*.087,1.22,.025,.048)
 }
 for(let side of [-1,1]){
   for(let z of [-1.245,0,1.245]){
      const hub=axle(g,M,side,z);
      if(rolling){
        // Preserve the six local axle transforms in the simulated review only.
        join(hub);hub.traverse(m=>{if(m.isMesh)m.userData.loose=true});
        hub.name='review axle';
      }
   }
   box(g,shell,side*1.15,.077,-.028,.60,.189,3.49,.072);
   box(g,rubber,side*1.15,.026,-.028,.618,.058,3.32,.022);
   box(g,graphite,side*1.079,.354,-.05,.07,.34,2.5,.032);
   box(g,shell,side*1.11,.357,.31,.071,.315,1.485,.022);
   const decal=tag(g,'E V I D E N C E    /    0 1',side*1.15,.357,.315,1.25,.26,'#172529',null,70,'900 66px Arial');
   decal.rotation.y=side*Math.PI/2;
   for(let i=0;i<8;i++){const vent=box(g,black,side*1.127,.356,-.54-i*.087,.06,.217,.034);vent.rotation.x=.34}
   for(let z of [-1.3,-.8,.51,1.17]){
     disk(g,alloy,side*.938,.783,z,.038,.031,'y',8);
     disk(g,rubber,side*.938,.799,z,.018,.012,'y',6)
   }
   // Tubular rails are connected to the chassis at each end.
   tube(g,alloy,[[side*.88,.67,-1.35],[side*.89,.94,-1.12],[side*.89,.96,-.8],[side*.89,.96,.5],[side*.89,.916,.84],[side*.88,.64,1.1]],.038,36);
   tube(g,black,[[side*.53,.68,-1.24],[side*.57,.907,-1.15],[side*.59,.95,-.87],[side*.55,.764,-.78]],.05,18);
   tube(g,copper,[[side*.97,.743,-.67],[side*1.13,.672,-.54],[side*1.165,.58,.72],[side*1.03,.62,1.19],[side*.72,.38,1.49]],.028,30);
   sensor(g,M,side*.829,.382,1.475,1.12);
   box(g,graphite,side*1.115,.196,1.578,.44,.187,.157,.04);
   box(g,led,side*1.113,.2,1.664,.344,.054,.038,.018);
   glow(g,side*1.113,.20,1.72,.74,0x8eefff,.54);
   for(let j=0;j<4;j++)box(g,black,side*(.988+j*.079),.2,1.686,.012,.076,.012);
   for(let j=0;j<3;j++){
     const strip=box(g,ivory,side*1.447,.10,-1.43+.14*j,.023,.113,.067);
     strip.rotation.x=-.51
   }
   disk(g,black,side*.788,.82,-1.19,.105,.24,'y',24);
   disk(g,amber,side*.788,.952,-1.19,.069,.088,'y',24);
   glow(g,side*.788,1,-1.19,.58,0xff942e,.66)
 }
 // Roll cage and optical bridge. Leave the clear aperture unobstructed.
 tube(g,alloy,[[-1.4,-.05,1.43],[-1.29,-.29,1.68],[-.93,-.446,1.75],[0,-.446,1.76],[.93,-.446,1.75],[1.29,-.29,1.68],[1.4,-.05,1.43]],.046,36);
 box(g,copper,0,-.412,1.68,.68,.098,.053,.02);
 for(let a of [-1,1])box(g,black,a*.75,-.40,1.739,.31,.13,.109,.035);
 box(g,shell,0,.784,1.01,1.41,.303,.77,.115);
 const lens=optics(g,M);
 for(let n=0;n<3;n++)box(g,black,0,.945,1.04-.114*n,1.09,.05,.054,.015);
 disk(g,black,0,.826,-1.25,.274,.188,'y',42);
 disk(g,ivory,0,.98,-1.25,.223,.165,'y',42);
 disk(g,black,0,1.069,-1.25,.203,.091,'y',42);
 disk(g,shell,0,1.132,-1.25,.21,.059,'y',36);
 disk(g,led,0,1.05,-1.25,.206,.017,'y',42);
 for(let i=-3;i<=3;i++)box(g,graphite,i*.132,-.159,1.535,.072,.144,.066,.02);
 join(g);
 g.traverse(m=>{
   if(m.isMesh&&m.material.isMeshStandardMaterial){
     m.castShadow=true;m.receiveShadow=true
   }
 });
 // Only the fixed, opaque metal and rubber shells share this depth pass.
 // Each proxy uses the same buffer and pose. It has no colour or shadow pass.
 const cover=new T.MeshBasicMaterial({colorWrite:false,depthWrite:true,fog:false});
 for(const m of [...g.children]){
    if(!m.isMesh||!m.material.isMeshStandardMaterial||m.material.transparent||!m.name.startsWith('batched '))continue;
    const z=geo(g,m.geometry,cover);z.renderOrder=-40;
 }
 g.userData.optics=lens;return g
}
