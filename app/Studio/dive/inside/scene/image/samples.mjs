/* Figures drawn directly from the inspection reply. Geometric distances in
   the intensity gauge are angular positions on the inclusive 0–255 scale.
   Neighbour pixels around the nine inputs are context, not extra filter taps. */
import {T,group,v,geo,mix,ease,ink,white,aqua,copper,halos,lenses,fibres,uniforms} from '../optical.mjs';

export function intensity(root){
 const r=group(root);
 const rail=fibres(r,191,3),node=lenses(r,3),glow=halos(r,2);
 const locate=(n,radius,z=0)=>{
   const a=(1.24-1.48*n/255)*Math.PI;
   return v(Math.cos(a)*radius,Math.sin(a)*radius,z)
 };
 return (ctx,center,hue,a,b,strength)=>{
   r.visible=strength>.01;if(!r.visible)return;
   const {p,t,mark,settings:s}=ctx;
   r.position.copy(center);
   r.rotation.set(.028,.21,.06);
   rail.start();node.start();glow.start();
   for(let j=0;j<80;j++){
     const u=255*j/80,w=255*(j+1)/80;
     rail.arc(locate(u,.571),locate(w,.571),v(),white,.0035,.57,0);
     rail.arc(locate(u,.49),locate(w,.49),v(),hue,.0027,.57,0)
   }
   for(let j=0;j<=16;j++){
     const major=j%4===0;
     rail.arc(locate(j*255/16,.581),locate(j*255/16,major?.654:.61),v(),white,major?.007:.004,major?.91:.69,0)
   }
   for(const [n,rad,color,alpha] of [[a,.57,white,.51],[b,.49,hue,1]]){
     const pt=locate(n,rad,.015);
     rail.arc(locate(n,.205,.009),pt,v(),color,alpha===1?.009:.005,alpha,0);
     node.lens(pt,alpha===1?.036:.028,color,1,1);
     glow.halo(pt,.34,color,.86*alpha)
   }
   if(Math.abs(p-4)<.39){
      for(const n of [0,255]){
       mark(r,locate(n,.716,.015),'tick'+n,String(n),'',{small:true,priority:2,dy:6})
      }
   }
   rail.draw(t,strength,0,false,s.light);
   node.draw(t,strength,s.light);glow.show(strength)
 }
}

export function locality(root){
 // Before the zoom, row and column keep their full-image coordinates.
 // Expansion respects spacing and origin. Peripheral values are clipped
 // to the real image. Boundary handling for the inner 3×3 is in DIP/main.py.
 const tiles=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(1,1);
 for(const x of Object.keys(base.attributes))tiles.setAttribute(x,base.getAttribute(x));
 tiles.index=base.index;
 const width=19,half=(width-1)/2,dxy=[],values=new Float32Array(width*width);
 for(let y=-half;y<=half;y++)for(let x=-half;x<=half;x++)dxy.push(x,y);
 tiles.setAttribute('stepXY',new T.InstancedBufferAttribute(new Float32Array(dxy),2));
 const color=new T.InstancedBufferAttribute(values,1).setUsage(T.DynamicDrawUsage);
 tiles.setAttribute('intensity',color);tiles.instanceCount=width*width;
 const u=uniforms({alpha:0,z:0,spread:0,hue:new T.Vector3()});
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
   vertexShader:`
      attribute vec2 stepXY;attribute float intensity;
      uniform float spread,z;
      varying vec2 xy;varying float face,rate,level;
      void main(){
        float edge=min(1.,length(stepXY)/10.);
        float scale=mix(.021,.633,spread);
        vec2 pos=stepXY*vec2(1.,-1.);
        vec3 pt=vec3(pos*scale,0.);
        pt.xy+=position.xy*scale*(.93-.15*edge);
        pt.z+=spread*(.226*pos.x-.36*pos.y+.25*intensity-.461*edge)+z;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
        xy=uv-.5;
        level=intensity;
        face=step(max(abs(stepXY.x),abs(stepXY.y)),1.25);
        rate=(1.-smoothstep(.05,.82,edge))*step(0.,intensity);
      }
   `,
   fragmentShader:`
     varying vec2 xy;varying float face,rate,level;uniform vec3 hue;uniform float alpha;
     void main(){
       float edge=1.-smoothstep(.001,.035,.5-max(abs(xy.x),abs(xy.y)));
       vec3 col=vec3(.04,.088,.13)+hue*(.015+level)+edge*hue*.46;
       gl_FragColor=vec4(col,rate*alpha*mix(.29,.51,face)*(.8+.19*edge));
     }
   `});
 const mosaic=geo(root,tiles,m);
 mosaic.renderOrder=-3;mosaic.frustumCulled=false;
 let saved,channel=-1;
 return (ctx,d,pt,tint,spread,alpha)=>{
   mosaic.visible=alpha>.001;
   if(!mosaic.visible)return;
   const ch=ctx.o.ch;
   if(saved!==d||channel!==ch){
      for(let j=0;j<values.length;j++){
         const x=d.trace.x+dxy[j*2],y=d.trace.y+dxy[j*2+1];
         color.array[j]=(x<0||y<0||x>=320||y>=180)?-1:d.raw[1][4*(320*y+x)+(2-ch)]/255
      }
      channel=ch;saved=d;color.needsUpdate=true
   }
   mosaic.position.copy(pt).add(v(-.59*spread,0,0));
   u.alpha.value=alpha;u.spread.value=spread;
   u.z.value=spread*1.031;u.hue.value.set(...tint)
 }
}

// Physical pair above the forty observations. Each panel remains bound to
// the selected original and the same blue level as the marked strand.
export function selectedPair(parent){
 let current,frames=[];
 for(let side of [-1,1]){
    const u=uniforms({alpha:0,image:null});
    const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:u,
      vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 q;uniform sampler2D image;uniform float alpha;
       void main(){
         vec2 rim=min(q,1.-q);vec3 col=texture2D(image,q).rgb;
         vec2 border=rim/max(fwidth(q),vec2(.0001));
         float line=1.-smoothstep(.3,1.3,min(border.x,border.y));
         float edge=max(border.x,border.y)<11.?1.:.49;
         gl_FragColor=vec4(mix(col,vec3(.62,.89,.84),line*edge),alpha);
       }`});
    const frame=geo(parent,new T.PlaneGeometry(2.462,1.385),m,side*1.29,1.11,-.89);
    frame.rotation.y=side*-.26;
    frame.rotation.x=-.16;
    frame.renderOrder=-2;
    frames.push({frame,u,side})
 }
 return (ctx,alpha)=>{
    const {p,o,api,mark}=ctx,d=api.ready('comparison');
    const visible=!!d&&d.id===o.source*15+o.blue&&alpha>.005;
    for(const {frame,u,side} of frames){
       frame.visible=visible;
       if(!frame.visible)continue;
       if(current!==d){
         if(u.image.value)u.image.value.dispose();
         const tx=new T.Texture(d.images[side===1?3:0]);
         tx.needsUpdate=true;u.image.value=tx
       }
       u.alpha.value=alpha;
       frame.rotation.y=side*(-.188-.84*(1-alpha));
       frame.position.x=side*(1.315+.84*(1-alpha));
       if(Math.abs(7-p)<.34){
          mark(frame,v(0,.682,.01),'film'+side,side===1?'Output':'Input','',{dy:-15,priority:6})
       }
    }
    // A fast reply can arrive during the lead-in. Cache the pair only after both textures bind.
    if(visible)current=d
 }
}
