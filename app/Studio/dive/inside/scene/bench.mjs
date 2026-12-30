// A single travelling instrument bench. Distances in here are set-design
// coordinates. Scientific meshes and their picking still belong to the studies.
import {T,group,geo,v,TAU,ease,clamp,mix,uniforms} from './optical.mjs';
import {box,ring,disk,metal,solid,paint,join,glow} from '../../shapes.mjs';
import {rover} from '../../vehicle.mjs';
import {shots} from '../core/route.mjs';
import {stages,place} from './workrooms.mjs';

// Share every buffer with the hero body. Don't clone the review lens, light
// rig, shadow proxies or the simulation controls. Nothing here can actuate.
export function replica(parent,hero){
 const turn=group(parent),body=group(turn);turn.name='Ground rover / exhibition scale';
 const source=hero||rover(new T.Group());
 const materials=new Map();
 for(const piece of source.children){
    if(!piece.isMesh||piece.material.transparent||!piece.material.colorWrite||piece.userData.loose)continue;
    const m=piece.material;
    if(!m.isMeshStandardMaterial&&!m.isMeshBasicMaterial)continue;
    if(!materials.has(m)){
       const coat=m.clone();coat.fog=false;
       if(coat.isMeshStandardMaterial){
         // At this scale, the sub-pixel brush pattern on the hero shell would shimmer.
         coat.bumpMap=null;coat.roughnessMap=null;coat.envMapIntensity=1.25;
         if(coat.color.r>.75&&coat.color.g<.64){
           coat.emissive.setHex(0x75390a);coat.emissiveIntensity=.48
         }
       }
       materials.set(m,coat)
    }
    const obj=geo(body,piece.geometry,materials.get(m));obj.position.copy(piece.position);obj.quaternion.copy(piece.quaternion);obj.scale.copy(piece.scale)
 }
 const enamel=metal(0x11303b,.24,.68,{fog:false});
 const windowGlass=metal(0x4299b7,.12,.54,{emissive:0x113754,fog:false});
 const brass=metal(0xfb9e36,.32,.51,{fog:false}),light=solid(0x83fbff,{fog:false});
 const optic=group(body,0,.32,1.823);
 disk(optic,enamel,0,0,0,.516,.014,'z',44);
 const glass=geo(optic,new T.SphereGeometry(.387,32,16),windowGlass);
 glass.scale.z=.173;
 disk(optic,enamel,0,0,.056,.225,.029,'z',40);
 ring(optic,brass,0,0,.035,.483,.022,'z',54);
 ring(optic,light,0,0,.058,.33,.021,'z',54);
 disk(optic,light,.127,.107,.075,.065,.017,'z',24);
 const feet=group(turn,0,-1.132,0);
 const steel=metal(0x3c5054,.29,.73,{fog:false});
 const lamp=solid(0x89fcea,{fog:false});
 disk(feet,enamel,0,-.143,0,2.68,.235,'y',72,2.36);
 disk(feet,steel,0,-.027,0,2.66,.059,'y',72);
 ring(feet,lamp,0,-.079,0,2.644,.022,'y',80);
 ring(feet,brass,0,-.162,0,2.551,.037,'y',80);
 ring(feet,enamel,0,.014,0,2.43,.032,'y',80);
 for(let i=0;i<36;i++){
   const arm=group(feet);arm.rotation.y=i*TAU/36;
   box(arm,i%3?enamel:brass,0,.009,2.53,.044,.016,.15)
 }
 join(feet);
 const contact=paint(256,256,c=>{
    const g=c.createRadialGradient(128,128,42,128,128,126);
    g.addColorStop(0,'rgba(3,6,11,.97)');g.addColorStop(1,'rgba(3,6,11,0)');
    c.fillStyle=g;c.fillRect(0,0,256,256)
 });
 const shadow=geo(feet,new T.PlaneGeometry(4.72,5.28),solid(0xffffff,{map:contact,transparent:true,depthWrite:false,fog:false}),0,.015,0);shadow.rotation.x=-Math.PI/2;shadow.renderOrder=-840;
 for(const n of [-1,1])glow(body,n*1.12,.21,1.73,.94,0x87fbff,.88);
 const halo=glow(turn,0,-1.24,-.03,6.77,0x48d9ef,.24);
 return {turn,body,feet,lamp,halo}
}
// The plinth sits on a telescopic, non-motorized exhibit stand. It is
// distinct from the illustrative electronics attached to the vehicle.
function support(turn){
 const stand=group(turn,0,-1.37,0);
 const metalA=metal(0x213238,.348,.58,{fog:false}),metalB=metal(0x95602b,.262,.81,{fog:false});
 const black=metal(0x0c161c,.411,.44,{fog:false});
 const light=solid(0x61cec3,{fog:false});
 disk(stand,metalA,0,-.05,0,1.397,.29,'y',48,1.13);
 disk(stand,black,0,-.26,0,1.14,.159,'y',48);
 ring(stand,metalB,0,-.173,0,1.265,.043,'y',40);
 ring(stand,light,0,-.227,0,1.128,.026,'y',40);
 for(let i=0;i<7;i++){
   const k=1.045-i*.069;
   disk(stand,i%2?black:metalA,0,-.383-.075*i,0,k,.078,'y',32);
 }
 disk(stand,metalB,0,-.954,0,.597,.194,'y',32);
 for(let i=0;i<25;i++){
   const a=i*TAU/25;
   box(stand,black,Math.sin(a)*.611,-.92,Math.cos(a)*.611,.078,.331,.06).rotation.y=a
 }
 disk(stand,metalA,0,-2.272,0,.382,2.73,'y',24);
 ring(stand,metalB,0,-2.679,0,.525,.07,'y',25);
 disk(stand,black,0,-4.677,0,.521,4.134,'y',32);
 for(let i=0;i<9;i++)ring(stand,i===0?metalB:metalA,0,-2.835-i*.137,0,.545,.038,'y',24);
 for(let k of [-1,1]){
    disk(stand,black,k*.641,-3.78,0,.105,5.621,'y',10);
    disk(stand,metalB,k*.641,-1.26,0,.141,.449,'y',10);
    disk(stand,metalA,k*.641,-3.7,0,.164,1.63,'y',10)
 }
 join(stand);
 return stand
}

// Each value reserves negative space around a specific measured subject.
// An anchored side follows edits made in Studio as well as the director's shot.
const cradles={
  2:[.887,.794,.181],3:[.125,.778,.181],4:[.896,.772,.195],
  5:[.147,.789,.176],6:[.856,.794,.153],7:[.124,.772,.196],
  8:[.84,.748,.232],9:[.845,.786,.181],10:[.087,.791,.158],
  11:[.15,.761,.217],12:[.592,.796,.151],13:[.51,.784,.173],
  14:[.304,.811,.153],15:[.756,.819,.137],16:[.87,.804,.143],17:[.407,.789,.181],
  18:[.868,.752,.222],19:[.844,.804,.163],20:[.383,.804,.139],
  21:[.094,.794,.166],22:[.884,.785,.183],23:[.334,.793,.176],24:[.15,.77,.2],
  25:[.843,.78,.18],26:[.506,.81,.142],27:[.853,.762,.188],
  28:[.463,.803,.158],29:[.153,.775,.17],30:[.863,.765,.18],
  31:[.14,.78,.174],32:[.862,.749,.22]
};
const fallbackSeat=[.85,.77,.18];
const stopSide=(n,edits)=>(edits?.[shots[n].id]?.side||shots[n].side)==='left'?1:-1;
export function bench(root,hero){
 const mount=group(root),mobile=replica(mount,hero),rooms=stages(root);
 const stand=support(mobile.turn);
 const c0=new T.Color(0x72fced),c1=new T.Color(0xffbc62),c2=new T.Color(0xcdabfc);
 const point=v(),upright=new T.Quaternion();
 return (ctx,center,d,inside,angles)=>{
   const {p,settings:s,camera,width,height,frustum,projectedPick,t,motion,compact,edits}=ctx;
   const ratio=width/height,depth=ease(1.53,1.97,p)*Math.max(ctx.seam??0,1-ease(32.56,32.75,p));
   const turn=mobile.turn;
   mount.visible=depth>.001&&s.rover>0;
   const scene=rooms(ctx,center,d,depth,angles);
   if(!mount.visible)return null;
   const a=Math.floor(p),u=p-a,j=Math.min(a+1,34),l=stopSide(a,edits),r=stopSide(j,edits);
   const part=ease(.13,.868,u),side=mix(l,r,part);
   const passing=Math.sin(Math.PI*part)**2;
   const node=clamp(Math.abs(side));
   const az=mix(.77,1.26,.5+.5*Math.sin(p*.87))+.18*angles[0];
   // Keep a clear line to the specimen and the subtitles. When the speaker
   // changes sides, the plinth swings through an arc under the projection.
   const layout=n=>{let [sx,sy,sw]=cradles[n]??fallbackSeat;
     if((sx<.5)!==(stopSide(n,edits)<0))sx=1-sx;
     // Keep the rover clear of the language readouts on landscape phones.
     if(n>=18&&n<=32&&height<490&&ratio>1.5){
        sx=sx<.5?.067:.933;sy=.742;sw=.154
     }
     return [sx,sy,sw]};
   const start=layout(a),end=layout(j);
   let x=mix(start[0],end[0],part),y=mix(start[1],end[1],part)-.213*passing*(1-node);
   let span=Math.min(.151,mix(start[2],end[2],part)/ratio)*(1-.36*passing);
   if(compact){
      x=.159+.023*Math.sin(p*.85);y=Math.max(.125,79/height);
      span=Math.min(.21,.11/ratio)*(1-.14*passing)
   }
   // While the question occupies the lower third, frame the rover at
   // the upper side of the bench. Use the same path in reverse. No new
   // selection is made and neither branch can issue a request.
   const lift=compact||a<2||a>31||a===7||a===17?0:
     ease(.153,.402,u)*(1-ease(.598,.847,u));
   const landing=a===8?r:l;
   if(lift>0){
      x=mix(x,.5+landing*.37,lift);
      y=mix(y,.463+.044*Math.sin(p*1.73),lift);
      span=mix(span,Math.min(.165,.249/ratio),lift)
   }
   // At a change of input the camera brings the rover alongside the reading.
   const rail=ctx.survey?.presence||0,approach=Math.max(ctx.seam??0,a===7?ease(.36,.595,u)*(1-ease(.899,1,u)):0)*(1-rail);
   if(approach>0){
      x=mix(x,compact?.197:.451,approach);
      y=mix(y,compact?.515:.654,approach);
      span=mix(span,compact?Math.min(.265,.136/ratio):Math.min(.163,.292/ratio),approach)
   }
   const scale=(.85+.15*depth)*s.rover;
   span*=scale;
   y+=compact?-.19*(1-depth):.46*(1-depth);
   const dock=1.18+.47*passing-.419*ease(18.628,18.844,p)*(1-ease(19.078,19.282,p));
   const z=mix(mix(dock,.541,lift),.495,approach);
   place(mount,camera,center,frustum,ratio,d,x,y,z);
   turn.scale.setScalar(span/4.36);
   turn.rotation.set((compact?.62:.14)+.065*Math.sin(.93*p)+.06*angles[1]+.14*approach,0,.012*side,'ZXY');
   const anchored=compact?az-.33:-side*(az-.06);
   // At the first change of source the rover turns towards the ruler.
   // Use the same branch of the yaw angle while leaving that vertical shot.
   const gateYaw=(a===7?.76:a===17?1.15:.52)+(u-.5)*1.43;
   const yaw=mix(mix(anchored,-landing*(.754+.495*(u-.5)),lift),gateYaw,approach);
   mobile.body.rotation.y=yaw;
   if(rail>0){
      // Seat the display model inside the four rulers and align its nose
      // with the front axis. The mount never supplies a measured reading.
      point.fromArray(ctx.survey.centre).y=.079;
      mount.position.lerp(point,rail);
      const size=mix(turn.scale.x*mount.scale.x,.311*s.rover,rail);
      turn.scale.setScalar(size/mount.scale.x);
      turn.quaternion.slerp(upright.copy(camera.quaternion).invert(),rail);
      const current=mobile.body.rotation.y;
      mobile.body.rotation.y=mix(current,Math.PI*(a===7||compact?1:-1),rail);
      span=mix(span,4.36*.311*s.rover/frustum,rail);
      point.copy(mount.position).project(camera);
      x=.5+.5*point.x;y=.5-.5*point.y
   }
   // The turntable travels with a brass fork. The support folds away as
   // the four rulers take over. Keep it outboard on narrow projections.
   const phase=1-ease(.037,.677,rail);
   stand.visible=phase>.015&&s.fittings>0;
   if(stand.visible){
      stand.scale.y=phase*mix(compact?.935:.898,.548,approach);
      stand.scale.x=stand.scale.z=phase;
      stand.rotation.z=compact?-1.541+.125*approach:landing*lift*1.394
   }
   mobile.feet.rotation.y=.9*p;
   mobile.lamp.color.copy(c0).lerp(c1,ease(7.09,7.94,p)).lerp(c2,ease(17.17,17.94,p));
   if(mobile.halo?.material)mobile.halo.material.color.copy(mobile.lamp.color);
   mount.updateWorldMatrix(true,false);point.setFromMatrixPosition(mount.matrixWorld).project(camera);
   const radius=Math.max(21,span*width*.33);
   if(Math.abs(Math.round(p)-p)<.237&&depth>.87)projectedPick(x*width,y*height,point.z,radius,'rover',1,'Ground rover · inspect the inputs');
   return {room:scene,replay:rail>.999,gate:approach,centre:[x*width,y*height],diameter:span*width,depth,rotation:mobile.body.rotation.y,source:'Ground rover concept',motor_output:false}
 }
}
