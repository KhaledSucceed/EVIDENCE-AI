/* The three removable instruments are scenery at the ends of chapters.
   Their springs, marks and screws have no connection to any device. This
   module can only display a crossing handed to it by the reading layer. */
import {group,TAU,clamp,ease} from './optical.mjs';
import {box,disk,ring,metal,solid,join} from '../../shapes.mjs';

const half=Math.PI/2;
const angles=[half,Math.PI,0,-half];
export const paperType=[.058,.03,.017];
export const imprint=s=>/^[ -~]{1,24}$/.test(s.sentence)?s.sentence:
   s.tokens+(s.tokens===1?' token':' tokens');

export function cases(parent){
 const tools=group(parent),stage=[0,1,2].map(()=>group(tools));
 const alloy=(color,rough,shine,tone)=>metal(color,rough,shine,{fog:false,emissive:tone});
 const brass=alloy(0xc88345,.31,.76,0x351602),
    iron=alloy(0x395061,.326,.65,0x06121d),
    graphite=alloy(0x102232,.38,.71,0x020913),
    gold=alloy(0xe6b060,.285,.76,0x401f09),
    blue=alloy(0x137288,.246,.46,0x042534),
    paper=alloy(0xf1ddba,.85,.017,0x674a20),
    type=solid(0x784725,{fog:false}),
    midnight=solid(0x081625,{fog:false,toneMapped:false});
 const finishes=[brass,iron,graphite,gold,blue,paper,type,midnight];
 function bolt(g,x,y,z,d=.044,a=0){
    disk(g,gold,x,y,z,d,.024,'z',10);
    box(g,graphite,x,y,z+.013,d*1.25,.013,.006).rotation.z=a
 }
 // Distances are expressed by the four separate collars only. Their
 // travel outside the hub uses the same units as the illuminated points.
 const compass=stage[0],bed=group(compass);
 disk(bed,graphite,0,0,-.374,.865,.38,'z',70);
 disk(bed,iron,0,0,-.158,.821,.05,'z',70);
 disk(bed,midnight,0,0,-.109,.68,.046,'z',64);
 ring(bed,brass,0,0,-.05,.565,.019,'z',64);
 for(let j=0;j<4;j++){
    const a=TAU*(j+.5)/4;
    bolt(bed,.792*Math.cos(a),.792*Math.sin(a),.047,.051,a);
 }
 join(bed);
 const guides=[],shoes=[];
 for(const theta of angles){
    const holder=group(compass);holder.rotation.z=theta;
    const base=group(holder);
    box(base,graphite,1.496,0,-.28,1.376,.386,.19,.031);
    for(const side of [-1,1]){
       disk(base,brass,1.473,side*.165,-.039,.029,1.218,'x',10);
       disk(base,iron,1.488,side*.109,-.083,.039,1.301,'x',10);
       for(let n=0;n<16;n++){
         const t=.954+.068*n;
         box(base,n%5===0?gold:iron,t,side*.195,-.221,.013,.098,.091)
       }
    }
    box(base,iron,2.197,0,-.099,.202,.472,.322,.035);
    box(base,blue,2.194,0,.06,.076,.432,.047);
    for(let sign of [-1,1])bolt(base,2.196,sign*.15,.094,.045,theta+.441);
    disk(base,brass,2.322,0,-.125,.132,.109,'x',16);
    disk(base,graphite,2.398,0,-.125,.104,.077,'x',16);
    join(base);guides.push(base);
    const shoe=group(holder);
    disk(shoe,brass,0,0,.032,.231,.155,'z',30,.265);
    disk(shoe,graphite,0,0,.117,.196,.021,'z',30);
    for(const side of [-1,1])disk(shoe,gold,0,.222*side,-.012,.056,.142,'y',12);
    join(shoe);shoes.push(shoe)
 }

 // A proof is pulled between two spools under the dial. It bears the
 // actual, separately sourced text. No prediction is typed into the press.
 const press=stage[1],barrel=group(press),slip=group(press);
 barrel.position.set(0,.755,-.147);
 disk(barrel,graphite,0,0,-.273,1.589,.282,'z',84);
 disk(barrel,iron,0,0,-.094,1.419,.063,'z',84);
 disk(barrel,midnight,0,0,-.042,1.142,.033,'z',84);
 ring(barrel,brass,0,0,-.004,1.077,.018,'z',84);
 for(let n=0;n<16;n++){
    const arm=group(barrel);arm.rotation.z=TAU*(n+.5)/16;
    box(arm,iron,0,1.569,-.175,.193,.25,.294,.026);
    bolt(arm,0,1.645,.001,.041,.8*n)
 }
 join(barrel);
 slip.position.y=-1.515;
 box(slip,graphite,0,0,-.236,4.39,1.337,.325,.124);
 box(slip,brass,0,0,-.097,4.278,1.231,.098,.044);
 box(slip,paper,0,0,.003,4.171,1.153,.028,.013);
 for(const side of [-1,1]){
    for(const x of [-1,1])disk(slip,gold,2.103*x,.54*side,-.013,.099,.143,'y',14);
    box(slip,type,0,.495*side,.023,3.676,.008,.006);
    for(let j=0;j<9;j++){
       disk(slip,graphite,1.941*side,-.46+.115*j,.028,.026,.012,'z',9)
    }
    disk(slip,iron,2.09*side,0,-.041,.079,1.064,'y',24);
    disk(slip,brass,2.092*side,0,.043,.014,1.08,'y',8)
 }
 join(slip);

 // Even when the camera moves, a refused or undecided request keeps the
 // two safety dogs seated against the rim. Only a software reply releases.
 const lock=stage[2],drum=group(lock);
 disk(drum,graphite,0,0,-.411,2.314,.431,'z',104);
 disk(drum,iron,0,0,-.19,2.236,.024,'z',104);
 disk(drum,midnight,0,0,-.102,1.94,.079,'z',104);
 for(const r of [1.21,1.263,2.293])ring(drum,r<1.23?brass:iron,0,0,-.028,r,.018,'z',92);
 for(let i=0;i<24;i++){
    const arm=group(drum);arm.rotation.z=(i+.5)*TAU/24;
    box(arm,i%3?iron:brass,0,2.319,-.238,.145,.341,.258,.044);
    bolt(arm,0,2.376,-.064,.043,i*1.731)
 }
 join(drum);
 const dogs=[-1,1].map(side=>{
    const dog=group(lock);
    dog.rotation.z=side<0?Math.PI:0;
    box(dog,iron,1.904,0,.067,.993,.371,.208,.053);
    box(dog,graphite,1.972,0,.162,.771,.218,.046,.017);
    disk(dog,brass,1.438,0,.104,.302,.138,'z',28);
    disk(dog,graphite,1.438,0,.18,.216,.022,'z',28);
    for(const sign of [-1,1])disk(dog,gold,2.005,.157*sign,.18,.021,.743,'x',8);
    for(const x of [2.126,2.259])bolt(dog,x,0,.193,.049,x*2.2);
    join(dog);return dog
 });
 for(const material of finishes)material.transparent=true;
 tools.traverse(o=>{if(o.isMesh)o.renderOrder=1});
 return function set(ctx,s,alpha,swing){
    const which=s.at===7?0:s.at===17?1:2;
    const k=clamp(ctx.settings.fittings,0,1);
    const opening=ease(.036,.966,alpha);
    tools.visible=k>.001;
    for(let j=0;j<3;j++)stage[j].visible=j===which;
    for(const mat of finishes){
       mat.opacity=alpha*k;mat.depthWrite=alpha*k>.82
    }
    const phase=(1-opening)*(Math.sign(swing)||1);
    const visible=tools.visible;
    const pose={name:s.kind,visible,motor_output:false};
    if(!which){
       const high=Math.max(...s.raw);
       pose.lengths=s.raw.map(n=>+(n/high).toFixed(7));
       bed.rotation.z=swing*.806;
       for(let i=0;i<4;i++){
          guides[i].rotation.x=(i%2?1:-1)*phase*.961;
          shoes[i].position.set(.892+1.062*s.raw[i]/high,0,0)
       }
    }else if(which===1){
       // The impression and brass retainers share this exact paper plane.
       barrel.rotation.z=-swing*1.32;
       slip.rotation.x=.783*phase;
       slip.position.z=.038-.42*Math.abs(phase);
       pose.imprint=imprint(s);
       pose.y=slip.position.y;pose.z=slip.position.z;pose.tip=slip.rotation.x;
       pose.ink=visible&&k>.62?paperType:null
    }else{
       drum.rotation.z=swing*.863;
       pose.released=s.done===true;
       for(let j=0;j<2;j++)dogs[j].position.x=pose.released?(2*j-1)*.198:0
    }
    ctx.fixture=pose;
    return pose
 }
}
