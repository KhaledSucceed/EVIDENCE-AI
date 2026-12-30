// Three indexed reading glasses on a common race. The scene occupies the
// same dry gallery as the original rover and never changes the story track.
// Repositioning moves a whole observed state, never interpolated readings.
import {T,group,TAU,v,geo,mix,clamp} from './optical.mjs';
import {box,disk,ring,metal,solid,join,paint,stick} from '../../shapes.mjs';
const stops=['Source','Process','Result'];
const names=['Image','Distances','Words'];
const muted='#e5fff8';
function text(g,str,x,y,size,color,width=376,font='Arial'){
 g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
 g.font='500 '+size+'px '+font;
 g.fillText(str,x,y,width)
}
function imprint(g,dye,step){
 const grad=g.createRadialGradient(180,100,18,263,241,274);
 grad.addColorStop(0,'#204756');grad.addColorStop(1,'#03131c');
 g.fillStyle=grad;g.fillRect(0,0,512,512);
 if(!step){text(g,'No result',256,247,48,muted);return}
 const spec=step[3];
 const print=spec.refused?'#ffa489':dye;
 if(spec.picture){
   g.drawImage(spec.picture,34,116,444,250);
   text(g,spec.headline,256,76,42,muted,241)
 }else if(spec.words){
   const words=spec.words;
   const size=words.length>2?54:65;
   const block=words.length<=3?words:words.slice(0,2).concat('+'+(words.length-2)+' more');
   text(g,'TOKENS   /   '+spec.value,256,81,28,print,243);
   block.forEach((s,i)=>text(g,s,256,246+(i-(block.length-1)*.5)*66,size,i===0?print:'#f9f3da',339,'Georgia'))
 }else{
   text(g,spec.headline,256,112,45,muted,308);
   text(g,spec.value,256,189,62,print,364,'Georgia');
   g.fillStyle='#4b636b';
   g.fillRect(81,spec.signed?339:404,350,3)
 }
}
// Mill the rim and retaining lugs once. Each printed disc reuses its texture.
function eyepiece(root,m){
 const base=group(root),holder=group(base);
 disk(holder,m.deep,0,0,-.036,.975,.224,'z',72,1.029);
 ring(holder,m.titanium,0,0,.063,.996,.032,'z',85);
 ring(holder,m.brass,0,0,-.118,1.003,.021,'z',85);
 ring(holder,m.deep,0,0,.085,.941,.042,'z',96);
 ring(holder,m.brass,0,0,.11,.913,.012,'z',72);
 for(let i=0;i<72;i++){
    const a=TAU*i/72,c=Math.cos(a),s=Math.sin(a),long=i%6===0;
    const nib=box(holder,long?m.brass:m.titanium,.964*c,.964*s,.107,long?.057:.019,long?.012:.006,.009);
    nib.rotation.z=a
 }
 for(let n of [-1,1]){
    disk(holder,m.deep,1.021*n,0,-.018,.109,.113,'x',16);
    disk(holder,m.brass,1.091*n,0,-.018,.085,.029,'x',16);
    ring(holder,m.titanium,1.082*n,0,-.018,.092,.008,'x',24);
    const a=1.234*n;
    for(let f of [-1,1])disk(holder,m.brass,.995*Math.cos(a)*f,.995*Math.sin(a),.103,.017,.011,'z',12)
 }
 join(holder);
 const screen=paint(512,512,()=>{});
 const glass=solid(0xffffff,{map:screen,toneMapped:false});
 geo(base,new T.CircleGeometry(.906,96),glass,0,0,.09);
 const pulse=solid(0xffffff,{toneMapped:false});
 ring(base,pulse,0,0,.105,.909,.007,'z',90);
 const rods=Array.from({length:16},()=>box(base,pulse,0,0,.157,1,1,.089,.004));
 const spindle=group(root);
 disk(spindle,m.titanium,0,0,0,.063,1,'y',18);
 for(const n of [-1,1])disk(spindle,m.brass,0,n*.448,0,.094,.06,'y',22);
 join(spindle);
 function set(step,dye){
   const ctx=screen.image.getContext('2d');
   ctx.clearRect(0,0,512,512);
   imprint(ctx,dye,step);
   screen.needsUpdate=true;
   const spec=step?.[3],list=spec?.bars||[],shown=Math.min(list.length,rods.length);
   pulse.color.set(spec?.refused?'#ffa489':dye);
   const extent=spec?.scale||Math.max(...list.map(Math.abs))||1;
   const pitch=(spec?.picture ? .663:1.107)/Math.max(1,shown);
   rods.forEach((r,i)=>{
     const n=list[i];
     r.visible=i<shown&&n!==0;
     if(!r.visible)return;
     const d=clamp(Math.abs(n)/extent),signed=spec.signed;
     const h=(signed?.322:spec.picture?.218:.544)*d;
     const y=spec.picture?-.63:signed?-.295:-.528;
     r.scale.set(pitch*.66,h,1);
     r.position.x=(i-(shown-1)/2)*pitch;
     r.position.y=y+Math.sign(n)*h*.5;
     r.material=spec.picture?m.rgb[i]:n<0?m.negative:pulse
   })
 }
 return {base,screen,spindle,set}
}
export function signalRail(parent){
 const root=group(parent);root.visible=false;
 const cols={deep:metal(0x0d212c,.26,.71),titanium:metal(0xabc4ce,.26,.81),brass:metal(0xf8bc6c,.28,.73),
   wire:solid(0xbee3dc),negative:solid(0xff7e64,{toneMapped:false}),
   rgb:['#569fff','#70e8ac','#ff8880'].map(c=>solid(c,{toneMapped:false}))};
 const rail=group(root);
 for(const [y,mat,w] of [[1.52,cols.titanium,.021],[1.579,cols.deep,.034],[1.631,cols.brass,.016]]){
    const r=ring(rail,mat,0,y,-.141,2.235,w,'y',103);
    r.scale.y=.321
 }
 for(let i=0;i<72;i++){
   const theta=i/72*TAU,x=2.235*Math.sin(theta),z=.717*Math.cos(theta)-.141;
   const a=i%6===0;
   disk(rail,a?cols.brass:cols.titanium,x,1.609,z,a?.023:.009,a?.197:.101,'y',7)
 }
 for(const n of [-1,1]){
    const point=[2.237*n,1.543,-.141];
    stick(rail,cols.titanium,[2.694*n,-.943,-.141],point,.029);
    stick(rail,cols.brass,[2.714*n,-.94,-.111],[2.262*n,1.54,-.111],.009);
    disk(rail,cols.deep,...point,.127,.123,'z',28);
    disk(rail,cols.brass,...point.slice(0,2),-.071,.063,.024,'z',18)
 }
 join(rail);
 const lenses=stops.map(()=>eyepiece(root,cols));
 let prev=null,phase=0;
 function close(){
   if(!prev)return;
   root.visible=false;prev=null;
   // A typed request is visible only while the visitor inspects this view.
   for(const lens of lenses)lens.set(null,'#142632')
 }
 function draw(ctl,yaw,elevation,dt,pin){
   const trace=ctl.trace;
   if(!trace){close();return {done:true}}
   const {k,level,reading,color,status}=trace;
   if(prev!==trace){
     if(!prev||prev.k!==k||!ctl.motion)phase=level;
     for(let n=0;n<3;n++)lenses[n].set(reading?.steps[n],color);
     prev=trace
   }
   root.visible=true;root.rotation.y=yaw;
   const difference=((level-phase+4.5)%3+3)%3-1.5;
   const next=ctl.motion&&Math.abs(difference)>.0004;
   phase=next?(phase+3+difference*(1-Math.exp(-dt*9)))%3:level;
   const alpha=ctl.lift/100;
   for(let n=0;n<3;n++){
     const {base,spindle}=lenses[n],theta=(n-phase)*TAU/3;
     const face=Math.cos(theta),x=2.235*Math.sin(theta),z=.717*face-.141;
     const focus=Math.pow((1+face)*.5,2.3);
     const size=mix(.525,1.104,focus)*(.89+.122*alpha);
     const extent=.286+alpha*.191+size;
     base.scale.setScalar(size);
     base.position.set(x,1.6+extent-.227,z);
     base.rotation.set(-elevation*.39-.025,-Math.sin(theta)*.226,0);
     spindle.position.set(x,1.6+extent*.5,z-.152);spindle.scale.y=extent;
   }
   root.updateWorldMatrix(true,true);
   // Pressing an outboard wheel advances to that stage. The same keys are
   // available as DOM controls for a keyboard and for the reading view.
   for(const n of [(level+2)%3,(level+1)%3]){
     const p=lenses[n].base.position.clone();
     p.y-=.85;
     pin(stops[n],root.localToWorld(p))
   }
   return {done:!next,path:{branch:names[k],step:stops[level],source:trace.stamp||null,status,phase,
     samples:reading?.steps.map(t=>t[3].bars?.length??t[3].words?.length??0)??[]}}
 }
 return {draw,close}
}
