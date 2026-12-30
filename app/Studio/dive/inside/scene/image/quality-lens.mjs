/* A quality measurement is a point on a single calibrated plane. One
   recorded pair per instance. The lens housing and focus marks have depth,
   while the samples stay coplanar so perspective never invents a third score. */
import {T,group,v,TAU,ease,mix,ink,copper,aqua,white,lenses,fibres,halos} from '../optical.mjs';
import {plus,clamp} from '../../core/route.mjs';
import {pairedScores} from '../../data/pair-scores.mjs';
import {typePool,typeCache} from '../casting.mjs';
import {bezels} from '../bezel.mjs';

const x=d=>(d-4)*.155,y=d=>(d-.08)*(1.66/.24);
const zero=x(0),mid=y(0),steel=[.305,.544,.69],brass=[.617,.4,.244],warm=[.996,.414,.313];
const pigments=[aqua,copper,ink.violet,warm];
const labels=['Both rose','PSNR fell, SSIM rose','PSNR rose, SSIM fell','Both fell'];
const quadrant=[v(1.84,2.12,0),v(-1.84,2.12,0),v(1.84,-2.12,0),v(-1.84,-2.12,0)];

function beads(root){
 const shape=new T.IcosahedronGeometry(1,1);
 const mat=new T.MeshStandardMaterial({roughness:.265,metalness:.36,transparent:true,depthWrite:false,fog:false,vertexColors:false});
 const body=new T.InstancedMesh(shape,mat,600);
 root.add(body);body.frustumCulled=false;body.renderOrder=6;
 const dot=new T.Object3D(),inkwell=new T.Color(),ports=[],cursor=v(),clip=new T.Matrix4();
 let last,active;
 return (ctx,bank,choice,alpha)=>{
    if(last!==bank){
       last=bank;active=-1;
       for(const p of bank.points){
          const pt=v(x(p.x),y(p.y),0);
          dot.position.copy(pt);dot.scale.setScalar(.031);dot.updateMatrix();
          body.setMatrixAt(p.id,dot.matrix);
          ports[p.id]={pt,kind:'metricCase',value:p.id,title:'Case '+p.id+' · '+plus(p.x,2)+' dB, '+plus(p.y,4)+' SSIM'}
       }
       body.instanceMatrix.needsUpdate=true;body.count=ports.length
    }
    if(active!==choice.bucket){
       active=choice.bucket;
       for(const p of bank.points){
          inkwell.setRGB(...pigments[p.bucket]).multiplyScalar(p.bucket===active?1.84:.694);
          body.setColorAt(p.id,inkwell)
       }
       body.instanceColor.needsUpdate=true
    }
    mat.opacity=alpha;
    // One group projection for all hit locations. Re-use the original
    // record IDs even where two dots overlap. The Case menu addresses both.
    if(alpha>.91){
       root.updateWorldMatrix(true,false);
       clip.multiplyMatrices(ctx.camera.projectionMatrix,ctx.camera.matrixWorldInverse).multiply(root.matrixWorld);
       for(const a of ports){
          cursor.copy(a.pt).applyMatrix4(clip);
          const u=(cursor.x*.5+.5)*ctx.width,vv=(.5-cursor.y*.5)*ctx.height;
          ctx.projectedPick(u,vv,cursor.z,ctx.compact?8:5,a.kind,a.value,a.title)
       }
    }
    return ports[choice.id].pt
 }
}

export function qualityLens(scene){
 const root=group(scene),edge=bezels(root,61,80),focus=lenses(root,14),light=halos(root,12);
 const lines=fibres(root,126,16),engraving=typePool(root,typeCache()),points=beads(root);
 const pivot=v(),aim=v(),turn=new T.Euler(),rotation=new T.Quaternion(),clear=v();
 const plate=new T.Mesh(new T.BoxGeometry(5.22,3.62,.147),
   new T.MeshStandardMaterial({color:0x084357,emissive:0x012232,roughness:.23,metalness:.56,transparent:true,depthWrite:false}));
 plate.position.z=-.254;plate.renderOrder=1;root.add(plate);
 let face,alpha,entry,shown=false;
 const type=(str,pt,w,h,c)=>engraving.write(face,str,pt,w,h,c,alpha);
 const line=(a,b,col,r=.011,energy=.39,glare=0,bow=clear)=>lines.arc(a,b,bow,col,r,energy,glare);
 const ring=(c,r,w,col,start=0,span=TAU,strength=.57,depth=.05)=>
   edge.band(r,w,c.z,start,span,col,strength,depth,0,0,1,c.x,c.y);
 function frame(time,choice){
    // The lower-left crossing is measured zero in each direction.
    line(v(-2.48,mid,-.053),v(2.48,mid,-.053),white,.009,.69);
    line(v(zero,-1.66,-.053),v(zero,1.66,-.053),white,.009,.69);
    for(let k=-12;k<=20;k+=2)line(v(x(k),mid-.057,0),v(x(k),mid+.057,0),steel,.009,.66);
    for(let j=-4;j<=8;j++)line(v(zero-.058,y(j*.04),0),v(zero+.059,y(j*.04),0),steel,.009,.66);
    type('0',v(zero-.13,mid-.193,0),.173,.173,white);
    for(const n of [-10,10]){
       line(v(x(n),mid-.102,0),v(x(n),mid+.102,0),white,.011,.69);
       type((n>0?'+':'')+n,v(x(n),mid-.253,0),.436,.196,white)
    }
    for(const n of [-.08,.24]){
       line(v(zero-.095,y(n),0),v(zero+.095,y(n),0),white,.011,.69);
       type((n>0?'+':'')+n.toFixed(2),v(zero-.503,y(n),0),.664,.186,white)
    }
    type('SSIM',v(0,2.125,.055),1.18,.262,white);
    type('PSNR (dB)',v(0,-2.131,.055),1.64,.258,[1.43,1.51,1.4]);
    for(let side of [-1,1]){
       for(let k=0;k<3;k++){
          const a=k===0?brass:steel,r=k===0?.037:.011,z=-.26+.092*k;
          line(v(-2.49,(1.812+.038*k)*side,z),v(2.49,(1.812+.038*k)*side,z),a,r,.54,.23,v(0,0,-.068));
          line(v(side*(2.63+.025*k),-1.69,z),v(side*(2.63+.025*k),1.69,z),a,r,.44,.26,v(0,0,.049))
       }
       for(let up of [-1,1]){
          const center=v(side*2.488,up*1.667,-.186);
          const start=side===1?(up>0?0:-Math.PI/2):(up>0?Math.PI/2:Math.PI);
          ring(center,.164,.094,brass,start,Math.PI/2,.39,.27);
          ring(center,.221,.022,steel,start,Math.PI/2,.51,.124)
       }
    }
    const glow=v(0,0,-.522);
    for(let i=0;i<4;i++){
       const a=i*Math.PI/2;
       ring(glow,2.812,.082,i%2?brass:steel,a-.24,.48,.28,.162);
       ring(glow,2.909,.018,steel,a-.174,.348,.33,.083);
       ring(glow,2.873,.03,pigments[choice.bucket],a+.12*Math.sin(time*.426)-.063,.126,.52,.062)
    }
 }
 return ctx=>{
    const {o,p,api,t,settings:s,camera,width,height,frustum,compact}=ctx;
    const images=api.ready('observations')?.images;
    alpha=o.metricCase!=null?(1-ctx.seam)*(1-ease(.118,.379,Math.abs(p-7))):0;
    root.visible=alpha>.001&&!!images;
    if(!root.visible){shown=false;return 0}
    if(!shown){shown=true;entry=0}
    entry=ctx.motion?Math.min(1,entry+ctx.dt*2.39):1;
    const slip=1-ease(0,1,entry),u=p-7;
    const bank=pairedScores(images),choice=bank.points[o.metricCase],tone=pigments[choice.bucket];
    const sx=compact?.5:clamp(.291+s.shift*.83,.18,.43),sy=(compact?.327:.477)+s.rise*.76;
    aim.copy(ctx.focus).project(camera);
    pivot.set(sx*2-1,1-2*sy,aim.z).unproject(camera);
    const radius=.669-.18*u;
    root.position.copy(camera.position).lerp(pivot,radius);
    turn.set(.194*slip+.69*u,-.446*slip+.52*u,.071*slip,'YXZ');
    root.quaternion.copy(camera.quaternion).multiply(rotation.setFromEuler(turn));
    const scale=compact?Math.min(.153*width,.074*height):Math.min(.084*width,.131*height);
    root.scale.setScalar(frustum*radius*scale/width*mix(.847,1,alpha)*(1-.113*slip)/Math.max(.5,s.zoom));
    plate.material.opacity=.26*alpha;
    face=api.ready('lettering');
    for(const b of [edge,focus,light,lines])b.start();
    engraving.begin();
    const spot=points(ctx,bank,choice,alpha);
    frame(t*s.path,choice);
    quadrant.forEach((q,j)=>{
       const active=j===choice.bucket,r=active?.331:.294,c=active?pigments[j]:steel;
       type(String(bank.count[j]),q,.57,.284,active?white:pigments[j].map(n=>n*1.57));
       ring(q,r,.029,c,-.089,.827*Math.PI,.612);
       ring(q,r,.029,c,Math.PI-.089,.827*Math.PI,.612);
       ring(q,r+.055,.018,brass,0,TAU,.381);
       if(active)light.halo(q,1.55,c,.25);
       if(alpha>.91)ctx.pick(root,q,.34,'scoreGroup',j,labels[j]+' · '+bank.count[j]+' pairs')
    });
    const center=spot.clone().add(v(0,0,.061));
    line(v(zero,spot.y,.021),spot,tone,.012,.66,.23);
    line(v(spot.x,mid,.021),spot,tone,.012,.66,.23);
    ring(center,.136,.025,white);
    ring(center,.192,.022,tone,t*.58*s.path,Math.PI*1.53,.7);
    focus.lens(spot,.068,tone,1,1);
    light.halo(spot,.82,tone,.658);
    engraving.end();
    lines.draw(t,alpha,t*.146*s.path,false,s.light);
    edge.draw(t,alpha,s.light);focus.draw(t,alpha,s.light);light.show(alpha);
    ctx.quality={id:choice.id,bucket:choice.bucket,count:bank.count,delta:[choice.x,choice.y],
       plotted:bank.points.length,zero:[zero,mid],point:[spot.x,spot.y]};
    return alpha
 }
}
