/* The same optics as the forward pass. Every comparison arc comes from a
   saved loss. Every observation in the traffic has a fixed record number.
   Time affects incident light only. */
import {T,group,v,TAU,ease,ink,copper,aqua,white,lenses,fibres,halos} from '../optical.mjs';
import {names,fixed} from '../../core/route.mjs';
import {typePool,typeCache} from '../casting.mjs';
import {bezels} from '../bezel.mjs';
import {prepareMatrix,selection,compareRuns} from '../../data/assessment.mjs';

const blue=[.358,.62,.87],steel=[.311,.587,.689],rim=[.697,.545,.335];
const seat=(r,a,c,z=0)=>v(c.x+r*Math.cos(a),c.y+r*Math.sin(a),c.z+z);
const track=(a,b,c,u)=>a.clone().lerp(b,u).addScaledVector(c,4*u*(1-u));
const ends=side=>Array.from({length:4},(_,i)=>v(side*(2.19+.11*(1-(i-1.5)**2)),(1.5-i)*1.23,-.091*(i-1.5)**2));
const left=ends(-1),right=ends(1);
const lift=(i,j)=>i===j?v(0,.082*(1.5-i),-.373):
  v((i-j)*.28,(j-i)*.29+.21, .63+.116*(j-i));

// A single draw for the held-out sample. The position along a particular
// link orders records within that cell. Radial separation is for legibility.
function records(parent){
 const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});
 const mesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),material,1092);
 parent.add(mesh);mesh.renderOrder=7;mesh.frustumCulled=false;
 const point=new T.Object3D(),colour=new T.Color(),positions=new Map();
 let previous,prior=-1;
 function place(bank){
    positions.clear();
    let at=0;
    bank.cells.forEach((group,k)=>{
       const a=k>>2,b=k%4,dir=lift(a,b),matched=a===b;
       for(let n=0;n<group.length;n++){
          const id=group[n].id,raw=(n+1)/(group.length+1),u=matched?.117+.766*raw:raw;
          const pos=track(left[a],right[b],dir,u),spin=n*2.39996;
          const spread=matched?.183*Math.sin(Math.PI*u)*Math.sqrt(((n*53)%91+1)/91):0;
          pos.y+=spread*Math.cos(spin);pos.z+=spread*Math.sin(spin);
          positions.set(id,pos);
          point.position.copy(pos);
          point.rotation.set(n*.188,n*.837,n*.21);
          point.scale.setScalar(matched?.021:.061);point.updateMatrix();
          mesh.setMatrixAt(at++,point.matrix)
       }
    });
    mesh.count=at;mesh.instanceMatrix.needsUpdate=true;previous=bank;prior=-1
 }
 return (bank,k,id,amount,light)=>{
    mesh.visible=!!bank;
    if(!bank)return;
    if(previous!==bank)place(bank);
    if(prior!==k){
       let n=0;
       bank.cells.forEach((g,j)=>{
          const equal=(j>>2)===j%4;
          colour.setRGB(...(equal?aqua:copper)).multiplyScalar(k===j?1.31:equal?.429:.925);
          for(const _ of g)mesh.setColorAt(n++,colour)
       });
       mesh.instanceColor.needsUpdate=true;prior=k
    }
    material.opacity=amount*Math.min(1,light);
    return positions.get(id)
 }
}

export function observatory(scene){
 const mount=group(scene,0,-.08,-46),tube=fibres(mount,63,39),body=bezels(mount,70,90);
 const cuts=bezels(mount,255,8),glass=lenses(mount,49),light=halos(mount,35),script=typePool(mount,typeCache());
 const traffic=records(mount);
 let a,t,face,mode=0,settle=0;
 function band(c,r,w,start,len,tint,heat,z=0,depth=.045){
    body.band(r,w,c.z+z,start,len,tint,heat,depth,0,0,1,c.x,c.y)
 }
 function ticks(c,r,count,begin,length,tint){
    for(let i=0;i<count;i++){
       const big=i%5===0;
       cuts.band(r,big?.064:.035,c.z+.11,begin+i*length/count,big?.021:.012,tint,big?.71:.26,.034,0,0,1,c.x,c.y)
    }
 }
 function read(ctx,pt,id,main,sub,opt){
    if(a>.63)ctx.mark(mount,pt,id,main,sub,opt)
 }
 function hit(ctx,pt,r,key,n,title){
    if(a>.625)ctx.pick(mount,pt,r,key,n,title)
 }
 function scriptAt(c,s,w,h,tint){
    script.write(face,s,c,w,h,tint,a)
 }
 function compare(ctx,source){
    traffic(null);
    const {o,compact}=ctx,q=compareRuns(o,source);
    const top=Math.max(...q.list.flatMap(x=>x.losses));
    const cap=Math.ceil(top*100)/100,theta=TAU*5/6,base=-Math.PI*4/3;
    const port=[v(-1.786,-.745,.044),v(0,1.169,-.31),v(1.786,-.745,.044)];
    const inks=[blue,aqua,copper,white],hub=v(0,-.425,.048);
    q.list.forEach((row,i)=>{
       const best=row.loss===q.best,c=port[i],tint=best?copper:steel;
       tube.arc(hub,c,v(0,0,-.455),tint,.013,.71,.62,i/3);
       band(c,1.131,.091,0,TAU,rim,.148,-.088,.163);
       band(c,1.196,.022,0,TAU,blue,.365,.037,.054);
       ticks(c,1.126,60,base,theta,tint);
       for(const [j,val]of [...row.losses,row.losses.reduce((x,y)=>x+y,0)/3].entries()){
          const r=.635+.129*j,arc=theta*val/cap,sel=o.seed===j;
          const ink=inks[j],z=.031*j;
          band(c,r,.055,base,theta,steel,.024,z-.074);
          band(c,r,sel?.092:.046,base,arc,ink,sel?1:.47,z);
          const end=seat(r,base+arc,c,z+.044);
          glass.lens(end,sel?.088:.049,ink,sel?1:.77,sel?1:.12,j);
          if(sel)light.halo(end,.68,ink,.66);
          hit(ctx,end,.111,'seed',j,(j===3?'Mean':'Seed '+(42+j))+' · '+fixed(val,6))
       }
       const pin=c.clone();pin.z+=.161;
       read(ctx,pin,'config'+i,i===2?'Dropout':row.name,fixed(row.loss,5),
         {active:best,priority:8,ink:best?'gold':''});
       light.halo(c,.96,tint,best?.3:.14)
    });
    const line=v(0,-2.289,.082);
    // Mean and each seed use the same scale, including earlier checkpoints.
    read(ctx,line,'cap','Loss 0 – '+fixed(cap,2),'',{small:true,priority:4});
    for(let j=0;j<4;j++){
       const at=v([-2.41,-1.49,1.49,2.41][j],-2.29,.186);
       const live=o.seed===j;
       const caption=j===3?'Mean':String(42+j);
       if(compact)read(ctx,at,'seed'+j,caption,'',{priority:7,kind:'seed',value:j,active:live});
       else scriptAt(at.clone().add(v(0,0,.135)),caption,.734,.314,inks[j]);
       tube.arc(at.clone().add(v(-.303,-.195,.01)),at.clone().add(v(.303,-.195,.01)),v(),inks[j],live?.023:.011,live?1:.4,0);
       hit(ctx,at,.333,'seed',j,j===3?'Three-seed mean':'Seed '+(42+j))
    }
    ctx.experiment={type:'seeds',epoch:q.epoch,seed:q.seed,cap,best:q.best,entries:q.list};
 }
 function confusion(ctx,d){
    const bank=prepareMatrix(d),{a:i,b:j,row,cell,group}=selection(ctx.o,bank);
    const {compact}=ctx,selected=traffic(bank,cell,row?.id,a,ctx.settings.light);
    const port=(c,n,l)=>{
       const current=l?i===n:j===n;
       const value=(l?bank.actual:bank.predicted)[n],tone=current?(i===j?aqua:copper):blue;
       const title=names[n],key=l?'recorded':'predicted',id=key+n;
       band(c,.288,.068,0,TAU,steel,current?.61:.29,-.06,.134);
       ticks(c,.329,26,.047,TAU,tone);
       band(c,.384,.024,0,TAU,tone,current?.92:.334,.017);
       glass.lens(c,.194,tone,current?.965:.33,current?1:.33,n);
       light.halo(c,current?1.19:.61,tone,current?.64:.24);
       const scroll=compact?17:26;
       const opt={align:l?'start':'end',dx:l?-scroll:scroll,active:current,priority:current?9:5,kind:key,value:n,ink:current?'gold':''};
       read(ctx,c,id,title,String(value),opt);
       hit(ctx,c,.346,key,n,(l?'Log ':'Prediction ')+title+' · '+value)
    };
    for(let n=0;n<4;n++){port(left[n],n,true);port(right[n],n,false)}
    for(let k=0;k<16;k++){
       const g=bank.cells[k],m=k>>2,n=k%4;
       if(!g.length)continue;
       const u=left[m],w=right[n],bow=lift(m,n),hot=k===cell;
       const colour=m===n?aqua:copper;
       tube.arc(u,w,bow,colour,hot?.024:m===n?.009:.015,hot?.92:m===n?.337:.52,hot?.747:.041);
       // Three taps along each ribbon. Empty cells produce no paths.
       for(const step of [.24,.5,.76])hit(ctx,track(u,w,bow,step),.155,'cell',k,names[m]+' to '+names[n]+' · '+g.length)
    }
    if(selected){
       const col=i===j?aqua:copper;
       band(selected,.177,.03,0,TAU,col,.85,.046);
       light.halo(selected,1.2,col,.82);
       glass.lens(selected,.116,white,.97,1,0);
       read(ctx,selected,'chosen-id','Row '+row.id,'',{dy:-23,priority:10,active:true})
    }
    // The two totals include both matches and mistakes.
    if(compact){
       read(ctx,v(-1.785,2.691,-.22),'log-side','LOG','',{priority:3,small:true});
       read(ctx,v(1.785,2.691,-.22),'model-side','MODEL','',{priority:3,small:true})
    }else{
       scriptAt(v(-1.735,2.329,-.27),'LOG',1.176,.244,blue);
       scriptAt(v(1.735,2.329,-.27),'MODEL',1.367,.244,blue)
    }
    ctx.experiment={type:'matrix',recorded:i,predicted:j,record:row?.id??null,count:group.length,
       drawn:bank.total,matches:bank.right,matrix:bank.counts}
 }
 return ctx=>{
    const {o,api,p,settings:s}=ctx,view=o.evidenceView;
    a=view?1-ease(.075,.294,Math.abs(p-16)):0;
    const c=api.ready('refs')?.nnComparison,d=api.ready('observations')?.distance;
    mount.visible=a>.001&&!!c&&(view!==2||!!d)&&!!api.ready('history');
    if(!mount.visible){mode=0;return 0}
    if(mode!==view){mode=view;settle=ctx.motion?.11:1}
    // On a direct switch, seat the reader without morphing recorded values.
    settle=ctx.motion?Math.min(1,settle+ctx.dt*2.42):1;
    const slip=1-ease(0,1,settle),u=16-p;
    mount.position.y=ctx.compact?.269:-.08;
    mount.rotation.set(.053+.46*u,.15*slip-u*.64,-.106*slip);
    mount.scale.setScalar((1-.113*slip)*(ctx.compact?(view===1?1.155:1.063):1)*(1+Math.abs(u)*.39));
    t=ctx.t;face=api.ready('lettering');
    for(const q of [tube,body,cuts,glass,light])q.start();
    script.begin();
    if(view===1)compare(ctx,c);else confusion(ctx,d);
    script.end();
    body.draw(t,a,s.light);cuts.draw(t,a,s.light);glass.draw(t,a,s.light);
    tube.draw(t,a,t*.228*s.path,false,s.light);light.show(a);
    return a
 }
}
