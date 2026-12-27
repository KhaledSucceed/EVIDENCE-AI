import {T,geo,v,drop,group} from './optical.mjs';
// A glyph can have multiple disjoint outer contours with overlapping
// bounding boxes, especially %. Attach a counter to its enclosing outline.
function outerFor(contours,point){
 for(const outline of contours){
    const poly=outline.getPoints(10);
    let inside=false;
    for(let n=0,p=poly.length-1;n<poly.length;p=n++){
       const a=poly[n],b=poly[p];
       if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)inside=!inside
    }
    if(inside)return outline
 }
 return null
}
export function typeset(face,text,centered=true){
 const shapes=[],holes=[];let offset=0;
 for(let ch of text){
   const [advance,curves]=face.letters[ch]||face.letters['?'];
   const local=[],cuts=[];
   for(let [area,cmds] of curves){
     let path=area<0?new T.Shape():new T.Path();
     for(let [type,...p] of cmds){
       const q=p.map((n,i)=>(n+(i%2?0:offset))/face.units);
       path[{M:'moveTo',Q:'quadraticCurveTo',C:'bezierCurveTo',L:'lineTo'}[type]](...q)
     }
     if(area<0)local.push(path);else cuts.push(path)
   }
   for(let path of cuts){
      const candidate=path.getPoints(3)[0];
      const outer=outerFor(local,candidate);
      if(outer)outer.holes.push(path)
   }
   shapes.push(...local);offset+=advance+7
 }
 if(!shapes.length)return null;
 const g=new T.ExtrudeGeometry(shapes,{depth:.049,bevelEnabled:true,bevelThickness:.004,
   bevelSize:.003,curveSegments:7,bevelSegments:2});
 if(centered)g.center();
 g.computeBoundingBox();return g
}

// Keep the exact outline, curves and physical bevels of the original cast.
// A face owns at most the 95 printable glyphs, shared by all its instruments.
// Changing a trace then changes placement, never re-triangulates a whole label.
// The cache holds no phrases and no text from an individual request.
const faces=new WeakMap();
export function typeCache(){
 return (face,ch)=>{
   let bank=faces.get(face);
   if(!bank){bank=new Map();faces.set(face,bank)}
   if(!bank.has(ch)){
     const geometry=typeset(face,ch,false);
     if(geometry){
       // The material has no texture, so no second per-vertex copy of the UVs.
       geometry.deleteAttribute('uv');
       geometry.computeBoundingSphere()
     }
     bank.set(ch,{geometry,advance:(face.letters[ch][0]+7)/face.units})
   }
   return bank.get(ch)
 }
}
// Yield after each glyph so preparation can give the main thread back
// between slices. A viewer can also open a lab before preparation finishes.
export function* engrave(face){
 if(!face)return;
 const glyph=typeCache();
 for(const ch of Object.keys(face.letters)){
    glyph(face,ch);
    yield ch
 }
}
export function typePool(root,glyph){
 const slots=[];
 let j=0,previous=0;
 const box=new T.Box3(),move=v(),tmp=new T.Box3(),center=v();
 function place(slot,key,face){
    box.makeEmpty();
    let offset=0,index=0;
    for(const ch of key){
       const {geometry,advance}=glyph(face,ch);
       if(geometry){
          let m=slot.meshes[index];
          if(!m){
             m=geo(slot.run,geometry,slot.material);
             m.renderOrder=7;slot.meshes.push(m)
          }
          m.visible=true;m.geometry=geometry;m.position.set(offset,0,0);
          box.union(tmp.copy(geometry.boundingBox).translate(move.set(offset,0,0)));
          index++
       }
       offset+=advance
    }
    for(let n=index;n<slot.meshes.length;n++)slot.meshes[n].visible=false;
    box.getCenter(center);
    for(let n=0;n<index;n++)slot.meshes[n].position.sub(center);
    slot.width=box.getSize(move).x;
    slot.key=key;slot.face=face
 }
 return {
   begin(){previous=j;j=0},
   end(){for(let l=j;l<previous;l++){
      slots[l].run.visible=false;slots[l].key=''
   }},
   write(face,word,at,w,h,tint,fade,yaw=0,pitch=0,roll=0){
      if(!word||!face||fade<.015)return;
      const key=String(word).replaceAll('−','-').replaceAll('…','...').replace(/[^\x20-\x7e]/g,'?').slice(0,24);
      if(!key.trim())return;
      let slot=slots[j++];
      if(!slot){
         const material=new T.MeshStandardMaterial({roughness:.295,metalness:.58,transparent:true,fog:false,side:T.FrontSide});
         slot={run:group(root),material,meshes:[],key:'',face:null,width:0};
         slots.push(slot)
      }
      if(key!==slot.key||face!==slot.face)place(slot,key,face);
      const {run,material,width}=slot;
      run.visible=true;
      run.position.copy(at);run.rotation.set(pitch,yaw,roll);
      run.scale.setScalar(Math.min(w/width,h));
      material.color.setRGB(...tint);
      material.emissive.setRGB(...tint).multiplyScalar(.54);
      material.opacity=fade
   }
 }
}

export function cast(parent){
 let last='',mesh,width;
 const clear=()=>{if(mesh)drop(mesh);last='';mesh=undefined};
 return (face,word,pt,span,height,ink,shine,opacity=1,rotation=0)=>{
    if(!face||!word){clear();return}
    const text=/^[\x20-\x7E]+$/.test(word)?(word.length>20?word.slice(0,18)+'..':word):'...';
    if(text!==last){
       clear();const shape=typeset(face,text);if(!shape)return;
       const m=new T.MeshStandardMaterial({color:0xf7e9c9,emissive:0xe3a763,roughness:.236,metalness:.6,transparent:true,fog:false});
       mesh=geo(parent,shape,m);mesh.renderOrder=5;
       width=shape.boundingBox.getSize(v()).x;last=text
    }
    mesh.position.copy(pt);mesh.scale.setScalar(Math.min(height,span/width));
    mesh.rotation.set(.097,rotation,.015);mesh.material.color.setRGB(...ink);
    mesh.material.emissive.setRGB(...ink).multiplyScalar(.48);
    mesh.material.emissiveIntensity=shine;mesh.material.opacity=opacity;
    mesh.visible=opacity>.004
 }
}
