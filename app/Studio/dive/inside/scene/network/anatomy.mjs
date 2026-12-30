/* A single layer opens into the lecture's ReLU, Softmax and loss. The
   plotted coordinates come from the active trace or the stored data.
   The transparent surfaces add depth to the displayed functions only. */
import {T,v,group,geo,TAU,ease,mix,ink,white,copper,aqua,halos,lenses,fibres,uniforms} from '../optical.mjs';
import {fixed,pct,names,numId,clamp,plus} from '../../core/route.mjs';
import {argmax} from '../../data/measure.mjs';

export const elbow=v(-.19,.08,1.55);
export const shareCenter=v(3.51,.04,.49);
export const lossCenter=v(2.56,.072,.82);
export const focusOn=(p,n,left=.66,right=.66)=>ease(n-left,n-.13,p)*(1-ease(n+.13,n+right,p));
export const classInks=[ink.gold,ink.blue,ink.teal,ink.violet];

export function prism(root,count=91){
  // A ruled sheet highlights a graph across a second, physical dimension.
  // The two borders share the same x and y. Depth is identified per lesson.
  const shape=new T.BufferGeometry();
  const vectors=new T.BufferAttribute(new Float32Array(count*2*3),3).setUsage(T.DynamicDrawUsage);
  const colours=new T.BufferAttribute(new Float32Array(count*2*3),3).setUsage(T.DynamicDrawUsage);
  const idx=[],attrs=[];
  for(let i=0;i<count;i++){
    const k=i*2;
    if(i)idx.push(k-2,k-1,k,k,k-1,k+1);
    attrs.push(i/(count-1),0,i/(count-1),1)
  }
  shape.setIndex(idx);
  shape.setAttribute('position',vectors);
  shape.setAttribute('tint',colours);
  shape.setAttribute('uv',new T.Float32BufferAttribute(attrs,2));
  const u=uniforms({alpha:0,tick:0,focus:.5,bands:12});
  const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`attribute vec3 tint;varying vec3 col;varying vec2 q;
     void main(){col=tint;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float alpha,tick,focus,bands;varying vec3 col;varying vec2 q;
      float thread(float u){
        float width=max(fwidth(u),.0001);
        return 1.-smoothstep(.05,.99,abs(u)/width);
      }
      void main(){
        float warp=q.y*bands;
        float rib=thread(warp-floor(warp+.5));
        float edge=exp(-min(q.y,1.-q.y)*66.);
        float selected=exp(-abs(q.y-focus)*27.);
        float delta=sin(q.x*13.-tick*.43)+sin(3.*q.y+3.1*q.x)-.6;
        float arc=.8*exp(-5.*abs(delta));
        float ratio=.28+.2*arc+.26*rib+.12*selected+.28*edge;
        gl_FragColor=vec4(col*ratio+vec3(.12,.26,.26)*edge+col*.11*selected,alpha*(.61+.31*edge+.25*rib));
      }`});
  const shell=geo(root,shape,m);
  shell.renderOrder=-2;shell.frustumCulled=false;
  return (n,t,alpha,focus,bands,point,colour)=>{
     for(let j=0;j<count;j++){
        const q=j/(count-1),c=colour(q);
        for(let k=0;k<2;k++){
          const p=point(q,k);
          vectors.setXYZ(2*j+k,p.x,p.y,p.z);
          colours.setXYZ(2*j+k,c[0],c[1],c[2])
        }
     }
     vectors.needsUpdate=true;colours.needsUpdate=true;
     u.tick.value=t;u.alpha.value=alpha;u.focus.value=focus;u.bands.value=bands
  }
}

function rectifier(root){
 const g=group(root),surface=prism(g,85);
 const beams=fibres(g,60,5),lights=halos(g,48),beads=lenses(g,48);
 const a0=v();
 return (ctx,q,j,H,amount)=>{
   const {p,t,settings:s,mark,pick,compact}=ctx;
   g.visible=amount>.002&&q?.hidden>0;if(!g.visible)return;
   const unit=clamp(j,0,q.hidden-1),z=q.hidden_preactivation[unit];
   const h=q.activations[unit],maximum=Math.max(...q.hidden_preactivation.map(Math.abs),1);
   const first=-1.45,last=1.45,base=-.748,top=.86;
   const map=x=>mix(first,last,.5+x*.5/maximum);
   const loc=(x,depth)=>v(map(x),mix(base,top,Math.max(0,x)/maximum),depth);
   const layer=(i)=>mix(-.69,.69,i/Math.max(1,q.hidden-1));
   const depth=layer(unit),visible=Math.abs(p-11)<.398;
   g.scale.setScalar(.24+.76*amount);
   g.position.copy(H).lerp(elbow,amount);
   const tint=x=>x>0?aqua:ink.red;
   surface(0,t,amount,(unit+.5)/q.hidden,q.hidden,(u,s)=>loc((2*u-1)*maximum,s===0?-.766:.766),u=>tint(u-.5));
   beams.start();beads.start();lights.start();
   // A distinct depth for each hidden unit. All points use the same two axes.
   for(let n=0;n<q.hidden;n++){
      const a=q.hidden_preactivation[n],pt=loc(a,layer(n));
      const selected=n===unit,c=tint(a);
      beads.lens(pt,selected?.089:.042,c,.88,selected?1:.31,n);
      lights.halo(pt,selected?.872:.37,c,selected?.65:.34);
      if(visible)pick(g,pt,selected?.138:.062,'unit',n,'h'+numId(n)+' · '+fixed(a,4)+' → '+fixed(q.activations[n],4))
   }
   const here=loc(z,depth),foot=v(here.x,base,depth),zero=v(0,base,depth);
   const yAxis=v(0,top+.132,depth);
   const guide=(start,end,colour,radius=.006,light=.66)=>beams.arc(start,end,a0,colour,radius,light,0);
   guide(v(first-.075,base,depth),v(last+.114,base,depth),white,.0037,.91);
   guide(v(0,base-.081,depth),yAxis,white,.0037,.91);
   for(const line of [-.766,depth,.766]){
     const selected=line===depth;
     guide(loc(-maximum,line),loc(0,line),ink.red,selected?.013:.008,selected?1:.47);
     guide(loc(0,line),loc(maximum,line),aqua,selected?.013:.008,selected?1:.47);
   }
   guide(loc(0,-.766),loc(0,.766),white,.007,.73);
   for(const q0 of [-1,1]){
     guide(loc(maximum*q0,-.766),loc(maximum*q0,.766),tint(q0),.005,.43);
   }
   guide(here,foot,copper,.005,.88);
   guide(here,v(0,here.y,here.z),white,.004,.63);
   guide(loc(z,-.766),loc(z,.766),tint(z),.006,.72);
   beads.lens(foot,.03,copper,.99,.22);
   beads.lens(zero,.028,white,.97,.16);
   if(visible){
     mark(g,here,'activation','h'+numId(unit)+' · ReLU',fixed(h,4),{active:true,priority:8,dy:-32});
     mark(g,foot,'acquired','Input',fixed(z,4),{priority:7,dy:29});
     mark(g,yAxis,'out-axis','Output','',{small:true,priority:1,dx:-21,dy:-10});
     mark(g,loc(-maximum,depth),'zero-sector','Zero','',{dy:-16,priority:1});
     if(z<=0)mark(g,loc(maximum,depth),'pass-sector','Positive','',{dy:-19,priority:2})
   }
   beams.draw(t,amount,t*.31,false,s.light);lights.show(amount);beads.draw(t,amount,s.light)
 }
}

function sectors(root){
 const frame=group(root),paths=fibres(frame,64,28),orbs=lenses(frame,12),halo=halos(frame,12);
 const wheel=group(frame),arcs=[];
 for(let i=0;i<4;i++){
    const u=uniforms({colour:v(...classInks[i]),start:0,sweep:0,alpha:0,picked:0,light:1,tick:0});
    const shape=new T.PlaneGeometry(1,1,172,12);
    const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
       vertexShader:`uniform float start,sweep,picked;varying vec2 at;varying float az;
       void main(){
          at=uv;
          float theta=(start+sweep*uv.x)*6.2831853; az=theta;
          float a=sin(theta),b=cos(theta);
          float r=1.49-.35*uv.y+.035*picked;
          vec3 p=vec3(r*a,r*b,.172*sin(uv.y*3.141593)+.08*picked);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }`,
       fragmentShader:`uniform vec3 colour;uniform float picked,alpha,light,tick;
        varying vec2 at;varying float az;
        void main(){
          float edge=pow(abs(at.y-.5)*2.,9.);
          float fres=pow(max(0.,cos(az*4.+.08*tick)),8.);
          float split=1.-smoothstep(.0,.014,min(at.x,1.-at.x));
          float track=1.-smoothstep(.008,.039,abs(at.y-.37));
          float ridge=pow(max(0.,cos(az*100.)),22.);
          vec3 c=colour*(.32+.32*picked+.36*edge+.2*track+.26*fres+.25*ridge*smoothstep(.67,1.,at.y));
          c+=vec3(.44,.56,.57)*(fres*.41+.63*edge+.67*split);
          gl_FragColor=vec4(c*light,alpha*(.76+.21*picked));
        }`});
    const mesh=geo(wheel,shape,m);mesh.frustumCulled=false;
    arcs.push({u,mesh});
 }
 return (ctx,q,sites,alpha)=>{
   const {o,mark,pick,settings:s,p,t}=ctx;
   frame.visible=alpha>.003&&q?.hidden>0;
   if(!frame.visible)return;
   paths.start();orbs.start();halo.start();
   wheel.position.copy(shareCenter);
   wheel.rotation.set(-.18+.24*(1-alpha),-.153+(1-alpha)*.673,.127,'YXZ');
   wheel.scale.setScalar(.64+.36*alpha);
   wheel.updateMatrix();
   const at=(fraction,r=1.29,z=.21)=>v(r*Math.sin(fraction*TAU),r*Math.cos(fraction*TAU),z).applyMatrix4(wheel.matrix);
   const zeros=v(),k=o.out;
   let start=0;
   for(let b=0;b<4;b++){
     const prob=q.probabilities[b],selected=b===k,c=classInks[b];
     const {u,mesh}=arcs[b];
     u.start.value=start;u.sweep.value=prob;u.alpha.value=alpha;
     u.light.value=s.light;u.picked.value=selected?1:0;u.tick.value=t;
     mesh.visible=prob>1e-9;
     const mid=start+prob*.5,pt=at(mid);
     if(prob>.008){
       orbs.lens(pt,selected?.093:.062,c,1,.8);
       halo.halo(pt,.83,c,selected?.57:.34);
       if(Math.abs(12-p)<.365){
         const n=Math.max(1,Math.round(prob*78));
         for(let i=0;i<n;i++)pick(frame,at(start+prob*(i+.5)/n),.183,'out',b,names[b]+' · '+pct(prob,3))
       }
     }
     // The full circle represents one. There is no minimum visible share.
     if(selected){
       paths.arc(sites[b],pt,v(-.156,pt.y>.05?.977:-1.16,.406),c,.022,.95,prob>0?.9:0);
       const p=at(start,1.558),r=at(start+prob,1.558);
       paths.arc(p,at(start,1.066),zeros,white,.006,.77,0);
       paths.arc(r,at(start+prob,1.066),zeros,white,.006,.77,0)
     }
     start+=prob
   }
   if(Math.abs(12-p)<.372){
     mark(frame,at(0,0,.07),'share',names[k],pct(q.probabilities[k],3),{active:true,priority:9});
     mark(frame,at(.5,1.63,.07),'one','All four · 100%','',{dy:13,priority:2,small:true})
   }
   paths.draw(t,alpha,.38*t*s.path+p,false,s.light);orbs.draw(t,alpha,s.light);halo.show(alpha)
 }
}

function loss(root){
 const graph=group(root);graph.position.copy(lossCenter);
 const shell=prism(graph,151),lines=fibres(graph,193,4),dots=lenses(graph,29),lights=halos(graph,27);
 const fixedAxis=v();
 const shape=new T.BufferGeometry(),u=uniforms({size:2,alpha:0});
 const cloud=new T.Points(shape,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
     vertexShader:`uniform float size;void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*8./max(.1,-p.z),1.,16.);
     }`,
     fragmentShader:`uniform float alpha;void main(){
       float q=length(gl_PointCoord-.5);
       gl_FragColor=vec4(.31,.86,.84,alpha*(1.-smoothstep(.09,.49,q)));
     }`}));
 cloud.frustumCulled=false;cloud.renderOrder=3;graph.add(cloud);
 let saved,errors=[],coords=[];
 const span=4.81,min=.114,max=-Math.log(min),depth=1.39;
 const at=(prob,d)=>v((prob-.5)*span,-1.4-2.94*Math.log(prob)/max,d);
 const zIndex=i=>mix(-depth,depth,i/1091);
 const surface=(q,k)=>at(Math.exp(-max*(1-q)),k===1?depth:-depth);
 return (ctx,record,amount)=>{
   const {mark,pick,t,api,p,px,settings:s,compact}=ctx;
   const data=api.ready('observations')?.distance;
   graph.visible=!!record&&!!data&&amount>.001;
   if(!graph.visible)return;
   if(data!==saved){
      saved=data;errors=[];coords=[];
      for(let j=0;j<data.rows.length;j++){
         const [id,truth,winner]=data.rows[j];
         const probability=data.samples[j][4+truth];
         if(probability<min||probability>1)throw Error('Loss plot bounds no longer cover the held-out observations.');
         const pt=at(probability,zIndex(j));
         coords.push(pt);
         if(winner!==truth)errors.push({pt,id,probability})
      }
      shape.setFromPoints(coords)
   }
   graph.scale.setScalar(.61+.39*amount);
   graph.rotation.set(.2*(1-amount),.97*(1-amount),.09*(1-amount));
   u.size.value=(compact?4:5.5)*px;u.alpha.value=amount*.81;
   const pickable=Math.abs(p-13)<.365;
   lines.start();dots.start();lights.start();
   const idx=record.record_index-data.rows[0][0],label=record.classes.indexOf(record.actual);
   const probability=record.probabilities[label],here=coords[idx],z=here.z;
   const color=record.actual===record.predicted?aqua:copper;
   shell(0,t,.74*amount,idx/1091,30,surface,u=>[.19+.19*(1-u),.65+.15*u,.86]);
   for(let j=0;j<errors.length;j++){
      const {pt,id,probability}=errors[j],sel=id===record.record_index;
      dots.lens(pt,sel?.091:.051,copper,.85,sel?1:.17,j*1.71);
      lights.halo(pt,.51,copper,sel?.57:.25);
      if(pickable)pick(graph,pt,.085,'record',id,'Row '+id+' · Loss '+fixed(-Math.log(probability),4))
   }
   for(let a of [0,1]){
      let prev=surface(0,a);
      for(let j=1;j<=54;j++){
         const b=surface(j/54,a);
         lines.arc(prev,b,fixedAxis,ink.blue,.009,.71,0);prev=b
      }
   }
   let prev=at(min,z);
   for(let j=1;j<=60;j++){
     const a=surface(j/60,idx/1091);
     lines.arc(prev,a,fixedAxis,white,.008,.83,0);prev=a
   }
   const axisX=v(-.5*span,-1.4,z),bottom=at(1,z),left=v(axisX.x,here.y,z);
   const foot=v(here.x,-1.4,z);
   lines.arc(axisX,bottom,fixedAxis,white,.006,.83,0);
   lines.arc(axisX,v(axisX.x,1.78,z),fixedAxis,white,.006,.86,0);
   lines.arc(here,left,fixedAxis,color,.012,.79,0);
   lines.arc(here,foot,fixedAxis,color,.012,.92,0);
   lines.arc(at(probability,-depth),at(probability,depth),fixedAxis,color,.008,.54,0);
   for(let i=0;i<=4;i++){
      const x=v((i/4-.5)*span,-1.4,z);
      lines.arc(x,x.clone().add(v(0,-.082)),fixedAxis,white,.006,.76,0)
   }
   dots.lens(here,.122,color,.95,1);lights.halo(here,1.1,color,.81);
   if(pickable){
      mark(graph,here,'loss-point','Row '+record.record_index,'Loss '+fixed(record.cross_entropy,4),{priority:8,active:true,dy:-30});
      mark(graph,foot,'prob-target','Recorded class',pct(probability,3),{priority:7,dy:32});
      mark(graph,v(-span*.5,1.86,z),'loss-end','Loss','',{dy:-12,priority:2});
      mark(graph,bottom,'loss-right','1','',{dy:17,priority:1});
      mark(graph,axisX,'loss-left','0','',{dy:17,priority:1})
   }
   lines.draw(t,amount,0,false,s.light);dots.draw(t,amount,s.light);lights.show(amount)
 }
}

export function anatomy(root){
 const relu=rectifier(root),share=sectors(root),mistake=loss(root);
 return (ctx,q,j,H,sites)=>{
   const {p,api}=ctx;
   const a=focusOn(p,11,.728,.635),b=focusOn(p,12,.631,.927),c=focusOn(p,13,.562,.741);
   relu(ctx,q,j,H,a);share(ctx,q,sites,b);
   mistake(ctx,api.ready('record'),c);
   return {a,b,c}
 }
}
