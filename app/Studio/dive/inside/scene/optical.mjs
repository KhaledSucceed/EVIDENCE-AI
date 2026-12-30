/* Optical drawing primitives. Only display coordinates live here.
   Signed values, group membership and visibility are supplied by the course views. */
import * as T from 'three';
import {group,geo,v,TAU,rand,ease,clamp,mix} from '../../shapes.mjs';
export {T,group,geo,v,TAU,rand,ease,clamp,mix};
export const ink={teal:[.28,.9,.84],white:[.92,1.,.95],gold:[1.,.66,.28],red:[1.,.42,.32],blue:[.36,.68,1.],violet:[.71,.62,1.]};
export const copper=ink.gold,aqua=ink.teal,white=ink.white;
export const progression=(p,a,b,k=.35)=>ease(a-k,a+k,p)*(1-ease(b-k,b+k,p));
export function drop(node){
 node.traverse(q=>{
   if(q.geometry)q.geometry.dispose();
   if(q.material){for(let m of Array.isArray(q.material)?q.material:[q.material])m.dispose()}
 });
 node.removeFromParent()
}
export function uniforms(obj){return Object.fromEntries(Object.entries(obj).map(([a,b])=>[a,{value:b}]))}
// The moving review instrument shares 12 vertices on its rim with
// 12 illuminated tethers. Rewriting their instance buffers as the GPU
// draws the previous frame can stall the closing shot. Keep one stable
// slot index and supply the exact same small float32 arrays as uniforms.
// Larger batches retain instanced attributes and change detection.
function inputs(layout,max,asUniforms){
 const fields=Object.entries(layout);
 const vertex=fields.map(([name,len])=>asUniforms?
   `uniform vec${len} rows_${name}[${max}];`:`attribute vec${len} ${name};`).join('\n');
 return {
   layout,asUniforms,
   declare:asUniforms?'attribute float displaySlot;\n'+vertex:vertex,
   read:asUniforms?fields.map(([name,len])=>`vec${len} ${name}=rows_${name}[int(displaySlot)];`).join('\n'):''
 }
}
export function optical(parent,base,material,max,layout,asUniforms=false){
 const g=new T.InstancedBufferGeometry().copy(base);
 g.instanceCount=0;
 if(asUniforms){
   if(max>12)throw Error('Uniform display capacity exceeded.');
   const slots=Float32Array.from({length:max},(_,i)=>i);
   g.setAttribute('displaySlot',new T.InstancedBufferAttribute(slots,1))
 }
 const attributes=Object.entries(layout).map(([key,n])=>{
    const attr=new T.InstancedBufferAttribute(new Float32Array(max*n),n).setUsage(T.DynamicDrawUsage);
    if(asUniforms)material.uniforms['rows_'+key]={value:attr.array};
    else g.setAttribute(key,attr);
    return attr
 });
 const obj=geo(parent,g,material,0,0,0);obj.frustumCulled=false;obj.visible=false;
 // Skip unchanged active attributes. These are float32 comparisons
 // against the bytes WebGL actually consumed. A hidden or covered scene
 // never commits a value prematurely, even when replaying in reverse.
 const sync=asUniforms?[]:attributes.map(attr=>{
    const used=new Uint32Array(attr.array.buffer);
    let seen=null;
    attr.onUpload(()=>{
      if(!seen)seen=new Uint32Array(used.length);
      seen.set(used)
    });
    return n=>{
       if(!seen)return; // WebGL uploads the whole buffer on first use.
       const length=n*attr.itemSize;
       let first=0;
       while(first<length&&used[first]===seen[first])first++;
       if(first===length)return;
       // Each attribute is small. Upload the whole changed buffer atomically.
       attr.needsUpdate=true
    }
 });
 let count=0;
 return {obj,material,
   start(){count=0},
   add(...args){
     if(count>=max)throw Error('Display capacity exceeded.');
     for(let i=0;i<attributes.length;i++){
       const a=attributes[i],x=args[i];
       if(x?.isVector3)a.setXYZ(count,x.x,x.y,x.z);
       else if(a.itemSize===1)a.setX(count,x);
       else a.array.set(x,count*a.itemSize)
     }
     count++
   },
   show(alpha=1){
     obj.visible=count>0&&alpha>.002;g.instanceCount=count;
     material.uniforms.alpha.value=alpha;
     if(obj.visible)for(const update of sync)update(count)
   }
 }
}
// Glass lenses with a coloured inner capsule. Saturation and the open centre
// are driven by activity, while the contour stays visible at zero.
export function lenses(parent,max=48){
 const u=uniforms({tick:0,alpha:1,key:1});
 const material=new T.ShaderMaterial({transparent:true,uniforms:u,
 vertexShader:`
 attribute vec3 centre,colorIn;attribute vec4 body;
 varying vec3 normalV,tintV,posV,localV;
 varying vec4 info;
 void main(){
    normalV=normalMatrix*normal;localV=position;
    vec4 world=modelViewMatrix*vec4(centre+position*body.x,1.);
    tintV=colorIn;posV=world.xyz;info=body;
    gl_Position=projectionMatrix*world;
 }`,
 fragmentShader:`
 uniform float tick,alpha,key;
 varying vec3 normalV,tintV,posV,localV; varying vec4 info;
 float hoop(float r,float x,float w){return 1.-smoothstep(w,w+max(.002,fwidth(r)),abs(r-x));}
 void main(){
   vec3 n=normalize(normalV),v=normalize(-posV);
   vec3 refl=reflect(-v,n);
   float c=clamp(dot(n,v),0.,1.),rim=pow(1.-c,2.45),r=sqrt(max(.00001,1.-c*c));
   float glow=info.y,hot=info.z,seed=info.w;
   float t=tick*.11+seed;
   float theta=atan(n.y,n.x)+t;
   float blade=sin(theta*37.+r*13.+sin(theta*17.))*.5+.5;
   float flare=smoothstep(.84,.99,dot(refl,normalize(vec3(-.56,.68,.55))));
   float bar=smoothstep(.83,.97,dot(refl,normalize(vec3(.61,.3,-.42))))*(.6+.4*refl.y);
   float stripe=smoothstep(.97,.994,dot(refl,normalize(vec3(-.58,.46,.75))));
   float scan=pow(max(0.,cos(theta*10.+sin(r*3.)+seed)),13.);
   float border=hoop(r,.955,.008)+.34*hoop(r,.901,.004)+.19*hoop(r,.7,.002);
   float rosette=hoop(r,.34+.2*glow,.012)*(.5+.45*blade)+hoop(r,.61,.008)*(.13+.28*scan);
   float pupil=exp(-r*r/(.024+.11*glow))*(.08+.99*glow);
   vec3 layer=mix(tintV*.38,tintV,.42+.42*glow);
   vec3 a=layer*(.085+.12*(1.-r)+.14*glow+.43*rim);
   a+=layer*(.17*blade+.032*scan)*smoothstep(.3,.62,r)*(1.-smoothstep(.71,.95,r));
   a+=layer*(pupil+rosette*(.25+hot*.54)+border*(.23+.38*hot));
   a+=vec3(.52,.83,1.)*flare*.46+layer*bar*.56+vec3(.95,1.,1.)*stripe*.86;
   a+=vec3(.67,.97,.99)*rim*.6;
   a+=tintV*hot*.11+vec3(1.)*pupil*pupil*.43;
   float zfade=1.-smoothstep(11.,23.,-posV.z);
   gl_FragColor=vec4(a*key*(.44+.56*zfade),alpha*(.9+.1*hot)*smoothstep(.02,.19,-posV.z));
 }`});
 const batch=optical(parent,new T.SphereGeometry(1,36,22),material,max,{centre:3,colorIn:3,body:4});
 batch.obj.renderOrder=8;
 return {...batch,
  lens(point,radius,colour,activity,focus,phase=0){batch.add(point,colour,[radius,clamp(activity),focus,phase])},
  draw(t,alpha,key=1){u.tick.value=t;u.key.value=key;batch.show(alpha)}
 }
}
// Tube cross sections are generated along a cubic arc. No one-pixel lines or
// flat particle sprites stand in for the dense layer connections.
export function fibres(parent,max=232,segments=44,asUniforms=false){
 const feed=inputs({startP:3,endP:3,bow:3,colour:3,info:4},max,asUniforms);
 const u=uniforms({tick:0,alpha:1,phase:0,direction:1,key:1});
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   side:T.DoubleSide,forceSinglePass:true,
   vertexShader:`
    ${feed.declare} // radius, intensity, activity, phase
    uniform float tick,direction,phase;
    varying vec3 C; varying vec4 V;
    void main(){
       ${feed.read}
       float u=uv.x; float n=uv.y*6.2831853;
       vec3 d=endP-startP;
       vec3 p=startP+u*d+bow*(4.*u*(1.-u));
       vec3 t=normalize(d+bow*(4.-8.*u)+.0000001);
       vec3 ref=abs(t.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.);
       vec3 a=normalize(cross(t,ref)),b=cross(a,t);
       float side=direction>0.?u:1.-u;
       float q=(side-phase)*.99+info.w;
       float pulse=exp(-pow(abs(fract(q+.5)-.5)*13.,2.))*info.z;
       float flash=exp(-pow(abs(fract(q+.5)-.5)*4.,2.))*info.z;
       vec3 norm=a*cos(n)+b*sin(n);
       vec4 pt=modelViewMatrix*vec4(p+norm*info.x*(1.+.82*flash),1.);
       float spec=abs(dot(normalMatrix*norm,normalize(-pt.xyz)));
       V=vec4(u,info.y,pt.z,pulse);
       C=colour*(.21+.51*spec+.26*flash+.72*pulse)+vec3(.19,.23,.21)*pulse;
       gl_Position=projectionMatrix*pt;
    }`,
   fragmentShader:`
    varying vec3 C;varying vec4 V;uniform float alpha,key;
    void main(){
       float f=(1.-smoothstep(9.,23.,-V.z))*smoothstep(.02,.38,-V.z);
       gl_FragColor=vec4(C*key,alpha*V.y*f*(.68+.29*min(1.,V.w)));
    }`});
 const batch=optical(parent,new T.PlaneGeometry(1,1,segments,6),mat,max,feed.layout,feed.asUniforms);
 batch.obj.renderOrder=5;
 return {...batch,
  arc(a,b,curve,col,width=.012,intensity=.7,pulse=1,phase=0){batch.add(a,b,curve,col,[width,intensity,pulse,phase])},
  draw(t,alpha,phase,reverse=false,key=1){u.tick.value=t;u.phase.value=phase;u.direction.value=reverse?-1:1;u.key.value=key;batch.show(alpha)}
 }
}
export function halos(parent,max=90,asUniforms=false){
 const feed=inputs({centre:3,hue:3,values:2},max,asUniforms);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:uniforms({alpha:1}),
   vertexShader:`${feed.declare}
   varying vec3 C;varying vec2 v;varying float weight;
   void main(){
     ${feed.read}
     vec4 loc=modelViewMatrix*vec4(centre,1.);
     loc.xy+=position.xy*values.x;
     gl_Position=projectionMatrix*loc;
     weight=values.y*smoothstep(.04,.45,-loc.z)*(1.-smoothstep(13.,24.,-loc.z));
     v=uv*2.-1.;C=hue;
   }`,
   fragmentShader:`varying float weight;uniform float alpha;varying vec3 C;varying vec2 v;
    void main(){float r=dot(v,v);
     gl_FragColor=vec4(C,(exp(-r*6.)*.45+exp(-r*28.)*.75)*weight*alpha);}
    `});
 const batch=optical(parent,new T.PlaneGeometry(1,1),m,max,feed.layout,feed.asUniforms);
 batch.obj.renderOrder=9;
 return {...batch,halo(point,size,col,strength=.5){batch.add(point,col,[size,strength])}}
}
// An etched scale around a selected value. One draw call covers an entire instrument.
export function dial(parent,tint=aqua,segments=120){
 const root=group(parent),lines=[];
 for(let i=0;i<segments;i++){
   const a=TAU*i/segments,c=Math.cos(a),s=Math.sin(a),r=i%10?.945:.906;
   lines.push(c*r,s*r,0,c,s,0)
 }
 for(let [r,z] of [[1.018,0],[.873,.005],[.84,0],[1.036,-.104]]){
  for(let i=0;i<160;i++){
    const a=TAU*i/160,b=TAU*(i+1)/160;
    lines.push(r*Math.cos(a),r*Math.sin(a),z,r*Math.cos(b),r*Math.sin(b),z)
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(lines,3));
 const mat=new T.LineBasicMaterial({color:new T.Color(...tint),transparent:true,opacity:.6,
    toneMapped:false,depthWrite:false,blending:T.AdditiveBlending,fog:false});
 const scale=new T.LineSegments(g,mat);scale.renderOrder=4;root.add(scale);
 return (pos,r,alpha,yaw=.1,pitch=.1,turn=0,color=tint)=>{
    root.visible=alpha>.002&&r>.0001;
    if(!root.visible)return;
    root.position.copy(pos);root.rotation.set(pitch,yaw,turn,'YXZ');root.scale.setScalar(r);
    mat.opacity=alpha;mat.color.setRGB(...color)
 }
}
export function flakes(parent,size=2900){
 const rng=rand(54321),g=new T.BufferGeometry(),xyz=[];
 for(let i=0;i<size;i++)xyz.push((rng()-.5)*26,(rng()-.5)*16,-rng()*40);
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 const u=uniforms({time:0,opacity:0,px:1,tint:new T.Vector3(...aqua)});
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`uniform float time,px;varying float intensity,blur;
    void main(){
     vec3 p=position;
     p.z=mod(position.z-cameraPosition.z+6.,40.)-34.+cameraPosition.z;
     p.x+=.14*cos(position.z+time*.15);p.y+=.12*sin(position.x+time*.25);
     vec4 q=modelViewMatrix*vec4(p,1.);
     blur=(1.-smoothstep(.4,5.,-q.z))*.96;
     intensity=(.32+.68*fract(position.x*14.51))*(1.-smoothstep(6.,26.,-q.z))*smoothstep(.1,1.,-q.z);
     gl_Position=projectionMatrix*q;
     gl_PointSize=px*(1.+fract(position.x*27.)*2.5+blur*18.);
    }`,
   fragmentShader:`uniform float opacity;uniform vec3 tint;varying float intensity,blur;
    void main(){
     float r=length(gl_PointCoord*2.-1.);
     float a=mix(exp(-2.34*r*r),.065,blur)*(1.-smoothstep(.76,1.,r));
     gl_FragColor=vec4(mix(tint,vec3(1.),.38),intensity*a*opacity);
    }`});
 // This ambience is behind the image data, including during the split and peel.
 const object=new T.Points(g,m);object.frustumCulled=false;object.renderOrder=-11;parent.add(object);
 return (t,amount,px,tint)=>{object.visible=amount>.001;u.time.value=t;u.opacity.value=amount;u.px.value=px;u.tint.value.set(...tint)}
}
