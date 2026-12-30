/*
 * The public edition never sees a photograph. Three moving needles indicate
 * exact centre-sample byte values. Four depth-separated traces compare the
 * measured whole-frame PSNR values. The private neighbourhood and colour
 * equations are still drawn by picture.mjs.
 */
import {T,group,v,geo,mix,ease,white,ink,copper,aqua,halos,lenses,fibres,dial} from '../optical.mjs';
import {fixed,colours} from '../../core/route.mjs';
const hues=[ink.blue,[.31,.97,.53],ink.red],dark=0x061821;
function instrument(parent,n){
 const root=group(parent),material=new T.MeshStandardMaterial({metalness:.55,roughness:.27,color:dark,transparent:true,opacity:.8,depthWrite:false});
 const bezel=geo(root,new T.TorusGeometry(1,.04,10,96),material);
 const marker=geo(root,new T.TorusGeometry(.82,.006,4,110),new T.MeshBasicMaterial({color:new T.Color(...hues[n]),transparent:true,depthWrite:false}));
 const ticks=dial(root,hues[n],100);
 return (pos,r,opacity,angle,t)=>{
   root.visible=opacity>.005;if(!root.visible)return;
   root.position.copy(pos);root.scale.setScalar(r);root.rotation.set(.13,-.17+.16*n,0);
   bezel.rotation.x=.01;material.opacity=opacity*.93;marker.material.opacity=opacity*.65;
   ticks(v(0,0,.031),.99,.4*opacity,0,0,.025*t)
 }
}
export function pixelInstrument(parent){
 const dials=hues.map((_,i)=>instrument(parent,i)),scale=dial(parent,white,160),ring=dial(parent,copper,80);
 const wires=fibres(parent,104,36),light=halos(parent,28),tips=lenses(parent,24);
 let spread=0;
 const atChannel=(n,pt)=>pt.clone().add(v((n-1)*1.26,(1-n)*.67,spread*(n-1)*1.53));
 function draw(ctx,d){
  const {o,p,pick,mark,settings:s,t}=ctx,r=d.trace,i=Math.round(p),a=ease(1.48,1.969,p)*(1-ease(3.23,3.81,p));
  const b=ease(5.36,5.834,p)*(1-ease(6.14,6.49,p)),z=v(.0105,-.0105,0);
  wires.start();light.start();tips.start();
  const shift=ease(2.08,2.93,p);spread=shift;
  const pt=z.clone();
  const detail=ease(3.36,3.96,p)*(1-ease(5.11,5.53,p));
  ring(v(-.05,.02,.62),1.73,detail*.31,.33,.22,t*-.02);
  scale(v(0,0,-.57),3.18,(a+b)*.32,-.38,.22,t*.053);
  for(let n=0;n<3;n++){
    const sel=n===o.ch,pre=v((n-1)*1.83,n===1?-.66:.48,(1-n)*.49),post=atChannel(n,z);
    const center=pre.lerp(post,shift),radius=sel?.954:.766,value=r.before[n],fraction=value/255;
    const dir=Math.PI*(1.24-fraction*1.52),color=hues[n],strength=a*(sel?1:.77);
    dials[n](center,radius,strength,dir,t);
    if(a<.001)continue;
    const destination=center.clone().add(v(Math.cos(dir)*radius*.81,Math.sin(dir)*radius*.81,.15));
    tips.lens(center,.28*a,color,fraction,sel?1:.5,n);
    wires.arc(center,destination,v(.01,0,.1),color,.025*a,strength,.7,n);
    light.halo(center,1.72,color,.54*strength);
    light.halo(destination,.52,color,.8*strength);
    tips.lens(destination,.075*a,color,1,.96,n);
    if(i===2||i===3){
      pick(parent,center,radius,'channel',n,colours[n]);
      if(i===2)mark(parent,center,'byte'+n,colours[n],value+' / 255',{active:sel,dy:n===1?42:-42,priority:sel?10:7});
    }
    let last=null;
    for(let m=0;m<=22;m++){
      const angle=Math.PI*(1.24-fraction*1.52*m/22);
      const node=center.clone().add(v(Math.cos(angle)*radius*.81,Math.sin(angle)*radius*.81,.15));
      if(last)wires.arc(last,node,v(),color,.018*a,strength,.2,m/11);
      last=node;
    }
  }
  if(b>.001){
    const heights=d.metrics.map(row=>row[1]),extent=Math.max(1,...heights);
    const labels=['Input','Point only','Spatial only','Both'];
    for(let k=0;k<4;k++){
      const h=heights[k],foot=v((k-1.5)*1.13,-1.17,-.55+.25*k),top=foot.clone().add(v(0,.31+2.7*h/extent,0));
      const hue=k===3?aqua:k===0?copper:ink.blue,hot=o.stage===k;
      wires.arc(foot,top,v(),hue,.059*b,b*(hot?1:.56),.28,k*.111);
      tips.lens(foot,.098*b,hue,.52,.78,k);
      tips.lens(top,(hot?.238:.142)*b,hue,1,hot?1:.52,k);
      light.halo(top,1.8,hue,(hot?.81:.39)*b);
      if(k){
        const prev=v((k-2.5)*1.13,-.86+2.7*heights[k-1]/extent,-.55+.25*(k-1));
        wires.arc(prev,top,v(0,.14,-.23),white,.009,.58*b,0)
      }
      if(i===6){
        mark(parent,top,'metric'+k,labels[k],fixed(h,2)+' dB',{dy:-32,priority:hot?10:5,active:hot});
        pick(parent,top,.36,'stage',k,labels[k]+' · '+fixed(h,2)+' dB');
      }
    }
  }
  tips.draw(t,1,s.light);light.show(1);wires.draw(t,1,t*.25*s.path+p,false,s.light)
 }
 return {draw,atChannel}
}
