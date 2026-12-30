// A mechanical reading aid for the 101 queries returned by one_centimetre.
// Each notch addresses one actual inference. It is not a sensor-resolution claim.
import {group,v,TAU,clamp} from '../optical.mjs';
import {metal,solid,box,disk,join,ring} from '../../../shapes.mjs';
const tag=z=>((8900+z)/100).toFixed(2)+' cm';

export function gauge(parent,left,right,base){
 const tool=group(parent,0,base,0),beam=group(tool),jaw=group(tool),crown=group(jaw);
 const brushed=metal(0xb5d2da,.327,.74,{fog:false,emissive:0x10181d});
 const iron=metal(0x112c3d,.25,.68,{fog:false,emissive:0x05121a});
 const brass=metal(0xf49d44,.321,.68,{fog:false,emissive:0x3b1c02});
 const milk=solid(0xc2eaf0,{fog:false}),lemon=solid(0xffc262,{fog:false});
 const length=right-left,position=i=>left+length*i/100;
 // Fixed track. Its top edge lies just below the probability zero line.
 box(beam,iron,0,-.147,-.048,length+.29,.195,.146,.023);
 for(const n of [-1,1]){
    disk(beam,n>0?brass:brushed,0,-.147+.101*n,.011,.012,length+.38,'x',10);
    box(beam,brushed,(right+.115)*n,-.147,.003,.102,.24,.16,.019);
    disk(beam,iron,(right+.115)*n,-.147,.097,.036,.023,'z',18);
    box(beam,brass,(right+.115)*n,-.147,.11,.041,.01,.005).rotation.z=1.36*n
 }
 for(let j=0;j<=100;j++){
   const height=j%10===0?.131:j%5===0?.088:.045;
   box(beam,j%10?milk:lemon,position(j),-.074-height*.5,.033,j%10?.0057:.014,height,.01)
 }
 // A sliding carriage follows the exact selected point. The faceted adjuster
 // rotates with its position. No model value depends on any of this geometry.
 box(jaw,brass,0,-.145,.037,.31,.264,.153,.036);
 box(jaw,iron,0,-.147,.099,.228,.207,.097,.026);
 box(jaw,lemon,0,-.138,.152,.021,.165,.01);
 for(const n of [-1,1]){
   disk(jaw,brushed,.13*n,-.147,.122,.011,.076,'z',12);
   disk(jaw,brass,.181*n,-.142,-.093,.037,.12,'x',20)
 }
 crown.position.set(0,0,.011);
 ring(crown,brass,0,0,.045,.126,.018,'z',32);
 ring(crown,brushed,0,0,.021,.143,.008,'z',32);
 for(let i=0;i<16;i++){
    const a=TAU*i/16;
    box(crown,i%4?brushed:lemon,.136*Math.cos(a),.136*Math.sin(a),.053,i%4?.019:.035,.011,.013).rotation.z=a
 }
 join(beam);join(crown);
 const finishes=[brushed,iron,brass,milk,lemon];
 let alpha;
 return function show(ctx,amount,z,reply,canPick){
   const t=clamp((amount-.22)/.77);
   tool.visible=t>.001;
   if(!tool.visible)return;
   if(alpha!==t){
     for(const m of finishes){
       m.transparent=true;m.opacity=t;m.depthWrite=t>.99;
     }
     alpha=t
   }
   tool.position.y=base-.262*(1-t);
   jaw.position.x=position(z);crown.rotation.z=TAU*z/50;
   if(!canPick||t<.5)return;
   const points=[];
   for(let i=0;i<=100;i++){
      const p=v(position(i),-.145,.142);
      const target=ctx.pick(tool,p,.099,'sweep',8900+i,tag(i)+' · drag the ruler');
      const [x,y]=target?[target.x,target.y]:ctx.project(tool,p);
      points.push([x,y])
   }
   ctx.caliper={positions:points,index:z,centimetres:(8900+z)/100,fromGrid:!!reply.sampleOnly,reading:reply.probabilities,
     sourceRow:5064,otherAxes:reply.raw.slice(1),target:reply.actual??null,motor_output:false}
 }
}
