// The native archive is optional. Keep six small views in this tab only.
// Nothing but a numeric case index leaves the browser for the loopback host.
import {T,v,group,ink,aqua,copper,white} from './optical.mjs';
const local=!document.documentElement.hasAttribute('data-static60')&&location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
const bank=new Map();
const ids=[3,5,8,13,44,225];
function texture(source){
 const im=new Image();
 im.decoding='async';im.src=source;
 return im.decode().then(()=>{
   if(im.naturalWidth!==640||im.naturalHeight!==360)throw Error('This frame is not registered.');
   const t=new T.Texture(im);
   t.colorSpace=T.SRGBColorSpace;t.minFilter=T.LinearMipmapLinearFilter;
   t.needsUpdate=true;
   return t;
 })
}
async function retrieve(id,cross){
 const res=await fetch(cross?'/api/plate':'/api/porthole',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id}),
  signal:AbortSignal.timeout(30000),cache:'no-store',credentials:'omit'
 });
 if(!res.ok)throw Error('No local image.');
 if(!cross){
   const url=URL.createObjectURL(await res.blob());
   try{return {image:await texture(url)}}finally{URL.revokeObjectURL(url)}
 }
 const item=await res.json();
 if(item.id!==id||!item.paired||item.ticket||item.motor_output!==false)throw Error('No verified reading.');
 const [image,mask]=await Promise.all([texture(item.image),texture(item.mask)]);
 return {image,mask,result:item.outcome};
}
function request(id,cross){
 if(!ids.includes(id))return;
 const last=bank.get(id);
 if(last?.busy||last?.retry>performance.now())return last?.value;
 if(last?.value&&(!cross||last.value.mask))return last.value;
 const task={value:last?.value,busy:true};
 bank.set(id,task);
 retrieve(id,cross).then(value=>{
   task.value?.image.dispose();task.value=value;
 }).catch(()=>{task.retry=performance.now()+45000}).finally(()=>{
   task.busy=false;
   document.dispatchEvent(new Event('registered61'))
 });
 return task.value
}
export function plates61(g){
 const box=group(g),plane=new T.PlaneGeometry(1,1),faces=[];
 function face(i,map,x,y,z,w,turn=0,kind='image'){
   let m=faces[i];
   if(!m){
     const mat=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,fog:false,side:T.DoubleSide});
     if(kind==='mask'){
       mat.color.set('#5bf9d7');mat.transparent=true;mat.depthWrite=false;
       mat.opacity=.45;mat.alphaTest=.02;
     }
     m=new T.Mesh(plane,mat);box.add(m);faces[i]=m;
   }
   if(kind==='mask')m.material.alphaMap=map;else m.material.map=map;
   m.position.set(x,y,z);m.rotation.y=turn;
   m.scale.set(w,w*360/640,1);m.visible=true;
   return m
 }
 function show(ctx,z,draw){
   box.visible=false;
   if(!local||!['colour','water','cross'].includes(z.kind))return false;
   const cross=z.kind==='cross',water=z.kind==='water';
   const record=request(z.id,cross);
   if(water)for(const i of [3,8,13])request(i,false);
   if(!record||(cross&&(!record.mask||record.result.mid!==z.mid||record.result.x!==z.x)))return false;
   ctx.registered61={id:z.id,mask:cross,width:640,height:360};
   box.visible=true;faces.forEach(a=>a.visible=false);
   const {label,bar,point,colours,colRGB}=draw;
   const {pick,compact}=ctx;
   if(water){
     const sel=(z.id-3)/5;
     for(let a=0;a<3;a++){
       const id=3+5*a,pic=bank.get(id)?.value;
       if(!pic)continue;
       const dir=[0,-1,1][(a+3-sel)%3],on=a===sel;
       const card=face(a,pic.image,dir*1.12,on?-.33:1.01,on?.29:-.34,on?3.19:1.66,-dir*.22);
       pick(card,v(),.55,'talk',a,z.items[id].water,[v(-.5,.5,0),v(.5,.5,0),v(.5,-.5,0),v(-.5,-.5,0)]);
       const plate=v(card.position.x,card.position.y+card.scale.y/2,card.position.z);
       label(plate,z.items[id].water,'0.8',on,compact?-13:-16);
       for(let b=0;b<5;b++){
          const item=z.items[a*5+b],at=v(card.position.x+card.scale.x*(b-2)/6,card.position.y-card.scale.y*.5-.115,card.position.z+.05);
          point(at,colRGB(item.rgb),on?(b===3?.102:.065):.037,on&&b===3);
       }
     }
   }else if(!cross){
     face(0,record.image,0,.6,-.07,2.94);
     label(v(0,1.42,0),'Case '+z.id,z.water,true,-17);
     const out=v(0,-1.32,.14);
     for(const [i,a] of z.rgb.entries()){
       const origin=v((i-1)*1.23,-.24,.02),p=v((i-1)*1.3,-.69,.04);
       bar(origin,p,colours[i],.015,.83);
       point(p,colours[i],.05+.16*a/255,true);label(p,'RGB'[i],a.toFixed(1),false,20);
       bar(p,out,colours[i],.013,.66,v(0,-.18,0),.43);
     }
     point(out,colRGB(z.best.rgb),.12,true);label(out,'Nearest',z.closest,true,22);
   }else{
     const w=3.71,h=w*360/640;
     face(0,record.image,0,.07,0,w);
     face(3,record.mask,0,.07,.003,w,0,'mask');
     // One transform for both original pixel centres and the selected region.
     // Reference labels never enter the locator or the displayed green layer.
     const uv=(x,y,depth=.014)=>v(w*((x+.5)/640-.5),.07+h*(.5-(y+.5)/360),depth);
     label(uv(319.5,0),'Case '+z.id,'region',false,-19);
     for(const [i,y] of [180,359].entries()){
       const pos=i?z.x:z.mid,pass=i?z.bottom:z.middle;
       bar(uv(-21,y),uv(660,y),white,.009,.7);
       if(!z.bounds||pos==null){
         const why=z.attempts[i]==='clipped_region'?'clipped':'split';
         label(uv(319.5,y),'Attempt '+(i+1),why,true,i?25:-23);
         continue;
       }
       const [a,b]=z.bounds[i],c=pass?aqua:ink.red;
       bar(uv(a,y,.018),uv(b,y,.018),c,.029,.97);
       const mid=uv(pos,y,.038);
       point(mid,copper,.07,true);
       label(mid,'y '+y,'x '+pos,true,i?23:-25);
     }
   }
   return true
 }
 return show
}
