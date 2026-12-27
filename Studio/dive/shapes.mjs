/* Small shared geometry toolkit. Dimensions are illustrative scene units. */
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const TAU=Math.PI*2, v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const mix=(a,b,t)=>a+(b-a)*t, clamp=x=>Math.min(1,Math.max(0,x));
export function ease(a,b,x){let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function rand(seed=412){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
export function group(parent,x=0,y=0,z=0){let g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
export function geo(parent,geometry,material,x=0,y=0,z=0){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m}
export function metal(color,roughness=.43,metalness=.55,props={}){return new T.MeshStandardMaterial({color,roughness,metalness,...props})}
export function solid(color,props={}){return new T.MeshBasicMaterial({color,...props})}
// The rounded primitive expands each triangle to three independent vertices.
// Share only identical position, normal and UV tuples. Keep hard seams and the
// original index order. A tread uses one template irrespective of its pose.
const roundedForms=new Map();
function rounded(w,h,d,r){
 const key=[w,h,d,r].join('/');
 if(roundedForms.has(key))return roundedForms.get(key);
 const src=new RoundedBoxGeometry(w,h,d,2,r);
 if(src.index)return src;
 const names=Object.keys(src.attributes),seen=new Map(),out=new T.BufferGeometry();
 const data=names.map(k=>src.attributes[k]),unique=names.map(()=>[]),index=[];
 const bits=data.map(a=>new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length));
 for(let i=0;i<src.attributes.position.count;i++){
    let tuple='';
    for(let n=0;n<data.length;n++){
       const k=data[n].itemSize;
       for(let j=i*k;j<(i+1)*k;j++)tuple+=bits[n][j]+','
    }
    let dst=seen.get(tuple);
    if(dst===undefined){
       dst=seen.size;seen.set(tuple,dst);
       for(let n=0;n<data.length;n++){
          const k=data[n].itemSize;
          for(let j=i*k;j<(i+1)*k;j++)unique[n].push(data[n].array[j])
       }
    }
    index.push(dst)
 }
 names.forEach((name,n)=>out.setAttribute(name,new T.Float32BufferAttribute(unique[n],data[n].itemSize)));
 out.setIndex(index);
 roundedForms.set(key,out);return out
}
export function box(g,m,x,y,z,w,h,d,r=0){return geo(g,r?rounded(w,h,d,r):new T.BoxGeometry(w,h,d),m,x,y,z)}
export function disk(g,m,x,y,z,r,d,axis='z',n=48,r2=r,open=false){
 const t=geo(g,new T.CylinderGeometry(r,r2,d,n,1,open),m,x,y,z);
 if(axis==='z')t.rotation.x=Math.PI/2;else if(axis==='x')t.rotation.z=-Math.PI/2;return t
}
export function ring(g,m,x,y,z,r,t,axis='z',n=56,arc=TAU){
 const o=geo(g,new T.TorusGeometry(r,t,8,n,arc),m,x,y,z);
 if(axis==='x')o.rotation.y=Math.PI/2;if(axis==='y')o.rotation.x=-Math.PI/2;return o
}
export function tube(g,m,points,r=.03,n=18){
 const path=new T.CatmullRomCurve3(points.map(q=>v(...q)));
 return geo(g,new T.TubeGeometry(path,n,r,8),m)
}
export function stick(g,m,start,end,r=.025){
 let a=v(...start),b=v(...end),mid=a.clone().lerp(b,.5),o=disk(g,m,mid.x,mid.y,mid.z,r,a.distanceTo(b),'y',10);
 o.quaternion.setFromUnitVectors(v(0,1,0),b.sub(a).normalize());return o
}
export function paint(w,h,fn,srgb=true){
 let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 let t=new T.CanvasTexture(c);t.anisotropy=4;if(srgb)t.colorSpace=T.SRGBColorSpace;return t
}
export function tag(g,label,x,y,z,w,h,color='#e9faef',bg=null,size=64,font='bold 64px Arial'){
 const t=paint(1024,160,(c,W,H)=>{if(bg){c.fillStyle=bg;c.fillRect(0,0,W,H)}
   c.font=font;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(label,W/2,H/2+2,W-22)});
 return geo(g,new T.PlaneGeometry(w,h),solid(0xffffff,{map:t,transparent:true,depthWrite:false,toneMapped:false}),x,y,z)
}
export function glowTexture(){
 return paint(128,128,c=>{let a=c.createRadialGradient(64,64,0,64,64,64);
 for(const [t,v] of [[0,1],[.06,.86],[.22,.3],[.47,.085],[1,0]])a.addColorStop(t,'rgba(255,255,255,'+v+')');
 c.fillStyle=a;c.fillRect(0,0,128,128)},false)
}
let halo;
export function glow(g,x,y,z,size,color,opacity=.6){
 if(!halo)halo=glowTexture();
 const t=new T.Sprite(new T.SpriteMaterial({map:halo,transparent:true,opacity,color,blending:T.AdditiveBlending,depthWrite:false,fog:false}));
 t.position.set(x,y,z);t.scale.set(size,size,1);g.add(t);return t
}
// Merge fixed groups by finish. Keep all animation pivots and transparent optics separate.
export function join(g){
 g.updateWorldMatrix(true,true);const inv=g.matrixWorld.clone().invert(),map=new Map();
 g.traverse(m=>{if(!m.isMesh||m.material.transparent||m.userData.loose)return;
   if(!map.has(m.material))map.set(m.material,[]);map.get(m.material).push(m)});
 for(let [mat,items] of map){
   if(items.length<2)continue;
   // Concatenating indexed buffers preserves each face, seam and normal while
   // avoiding six copies of the same vertex shader work on a curved surface.
   const gs=items.map(m=>{const a=m.geometry.clone();
      if(!a.index)a.setIndex(Array.from({length:a.attributes.position.count},(_,i)=>i));
      a.applyMatrix4(inv.clone().multiply(m.matrixWorld));return a});
   let merged=mergeGeometries(gs,false);if(!merged)continue;
   items.forEach(m=>m.removeFromParent());gs.forEach(geo=>geo.dispose());
   let mesh=geo(g,merged,mat);mesh.name='batched '+mat.name;
 }
 return g
}
export function line(g,pts,color,alpha=.45,closed=false){
 const x=new (closed?T.LineLoop:T.Line)(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false}));g.add(x);return x
}
