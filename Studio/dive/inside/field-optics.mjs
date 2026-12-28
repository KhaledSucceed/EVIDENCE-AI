// One shared renderer. The three plates carry independently computed image stages.
// The viewing angle, brass rail and lens housing are illustration, never measurements.
import * as T from 'three';
import {group,v,box,geo,disk,solid,metal,rand} from '../shapes.mjs';

const mint=0x7efbe1,amber=0xffbc73;
const ink='#06151d',tint='#82f8da',fire='#ffba70';
function paintTexture(w,h){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return {texture,ctx:canvas.getContext('2d'),canvas};
}
function angularMarks(ctx,w,h){
  const inset=11;
  ctx.strokeStyle='#cdfae4cc';ctx.lineWidth=2;
  for(const x of [inset,w-inset])for(const y of [inset,h-inset]){
    ctx.beginPath();ctx.moveTo(x,y+(y<h/2?20:-20));ctx.lineTo(x,y);
    ctx.lineTo(x+(x<w/2?20:-20),y);ctx.stroke();
  }
}
function rowLine(ctx,w,h,y){
  ctx.beginPath();ctx.setLineDash([8,7]);ctx.lineWidth=1.6;ctx.strokeStyle='#ffefcecb';
  ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();ctx.setLineDash([]);
}
// This canvas is also the reduced hardware / no-WebGL reading view.
export function profile(ctx,state,layer){
  const {fixture,reading,pictures}=state;
  const {width:w,height:h}=ctx.canvas;
  const sx=w/reading.size[0];
  ctx.clearRect(0,0,w,h);ctx.fillStyle=ink;ctx.fillRect(0,0,w,h);
  if(pictures){
    const key=['frame','edges','mask'][layer];
    ctx.drawImage(state.truth&&layer===2?state.reference:pictures[key],0,0,w,h);
  }else if(layer===0){
    const color=i=>'rgb('+fixture.bgr[i].slice().reverse().join(',')+')';
    ctx.fillStyle=color(0);ctx.fillRect(0,0,w,h);ctx.fillStyle=color(1);
    for(const [lo,hi] of fixture.spans)ctx.fillRect(sx*lo,0,sx*(hi-lo+1),h);
  }else if(layer===1){
    ctx.fillStyle='#071a22';ctx.fillRect(0,0,w,h);
    for(const x of fixture.edges){
      ctx.fillStyle='#8aedff35';ctx.fillRect(sx*(x-2),0,sx*5,h);
      ctx.fillStyle='#c9ffff';ctx.fillRect(sx*x,0,sx,h);
    }
  }else{
    ctx.fillStyle='#08272b';ctx.fillRect(0,0,w,h);
    for(const [lo,hi] of reading.rows[0].spans){
      ctx.fillStyle='#69e4c2';ctx.fillRect(sx*lo,0,sx*(hi-lo+1),h);
    }
  }
  if(layer===2){
    rowLine(ctx,w,h,h/2);rowLine(ctx,w,h,h-3);
    if(reading.crossing){
      for(const [i,[lo,hi]] of reading.crossing.entries()){
        const y=i===0?h/2:h-4;
        ctx.fillStyle=fire;ctx.fillRect(sx*lo,y-3,sx*(hi-lo+1),6);
        ctx.fillStyle=ink;ctx.beginPath();ctx.arc((lo+hi+1)*sx/2,y,10,0,Math.PI*2);ctx.fill();
        ctx.fillStyle=fire;ctx.beginPath();ctx.arc((lo+hi+1)*sx/2,y,6,0,Math.PI*2);ctx.fill();
      }
    }
  }
  if(layer===0&&fixture?.original_x!=null){
    const x=(fixture.original_x+.5)*sx;
    ctx.strokeStyle=fire;ctx.lineWidth=3.6;ctx.setLineDash([14,9]);ctx.beginPath();
    ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();ctx.setLineDash([]);
    ctx.beginPath();ctx.arc(x,h*.5,17,0,Math.PI*2);ctx.fillStyle=ink;ctx.fill();ctx.stroke();
    ctx.fillStyle=fire;ctx.beginPath();ctx.arc(x,h*.5,4,0,Math.PI*2);ctx.fill();
  }
  angularMarks(ctx,w,h);
}

function plate(root,n){
  const mount=group(root),{texture,ctx}=paintTexture(1280,720);
  const shell=metal(0x1f3940,.27,.81),bevel=metal(0xbba27c,.24,.88);
  box(mount,shell,0,0,-.057,6.61,3.82,.113,.075);
  const screen=geo(mount,new T.PlaneGeometry(6.4,3.6),solid(0xffffff,{map:texture,toneMapped:false}),0,0,.014);
  const light=solid([amber,0xb6edff,mint][n]);
  for(const sign of [-1,1]){
    box(mount,bevel,sign*3.252,0,.001,.024,3.46,.026);
    box(mount,light,sign*3.25,.74,.025,.028,1.15,.028);
    for(const y of [-1.85,1.85])disk(mount,bevel,3.23*sign,y,.02,.033,.018,'z',12);
  }
  const legend=paintTexture(768,72),c=legend.ctx;
  const colour=[fire,'#bbefff',tint][n];
  c.fillStyle='#031317f2';c.fillRect(0,0,768,72);
  c.fillStyle=colour;c.font='600 37px DM, Arial';c.fillText(['01    INPUT','02    CANNY','03    MASK'][n],24,50);
  const caption=geo(mount,new T.PlaneGeometry(3.84,.36),solid(0xffffff,{map:legend.texture,transparent:true,toneMapped:false}),-1.28,1.61,.021);
  return {mount,screen,caption,paint(s){profile(ctx,s,n);texture.needsUpdate=true}};
}

function plot(root){
  const rail=group(root),rows=[[],[]];
  // Every thin division represents one frame out of the 60 at this setting.
  // The inside shaft ends at its measured count. Nothing moves between scores.
  const floor=metal(0x163039,.28,.78);
  const steel=metal(0x87a0a2,.31,.82),brass=metal(0xaf8b60,.2,.81);
  const tickPoints=[];
  const glass=metal(0x8dd8e6,.19,.19,{transparent:true,opacity:.15,depthWrite:false});
  box(rail,floor,0,-1.56,0,7.9,.14,1.84,.067);
  box(rail,brass,0,-1.66,0,7.62,.08,1.65,.035);
  box(rail,floor,0,-1.76,0,7.74,.13,1.73,.063);
  for(const x of [-3.66,3.66])for(const z of [-.68,.68]){
    disk(rail,steel,x,-1.48,z,.079,.027,'y',16);
    box(rail,floor,x,-1.458,z,.083,.015,.018);
  }
  for(let i=0;i<5;i++){
    const x=(i-2)*1.62;
    for(let series=0;series<2;series++){
      const color=series?mint:amber;
      const stem=group(rail,x+(series?.22:-.22),-1.49,series?.26:-.26);
      const shaft=geo(stem,new T.CylinderGeometry(.103,.103,1,24),metal(color,.25,.2,{emissive:color,emissiveIntensity:.26}));
      disk(stem,glass,0,2.09,0,.134,4.18,'y',36);
      disk(stem,steel,0,4.175,0,.138,.026,'y',24);
      for(let tick=0;tick<=60;tick++){
        const y=-1.49+.12+3.96*tick/60;
        const dx=tick%10===0?.111:.045;
        tickPoints.push(stem.position.x-dx,y,stem.position.z+.135,stem.position.x+dx,y,stem.position.z+.135);
      }
      disk(stem,metal(0xd4bd88,.28,.86),0,.037,0,.132,.071,'y',24);
      const mark=group(stem);
      geo(mark,new T.SphereGeometry(.106,28,18),solid(color));
      disk(mark,brass,0,-.06,0,.127,.036,'y',28);
      const halo=geo(mark,new T.TorusGeometry(.187,.014,8,42),solid(color));
      rows[series].push({mark,halo,shaft});
    }
  }
  const ticks=new T.BufferGeometry();
  ticks.setAttribute('position',new T.Float32BufferAttribute(tickPoints,3));
  rail.add(new T.LineSegments(ticks,new T.LineBasicMaterial({color:0xe2f8ec,transparent:true,opacity:.34})));
  return {rail,show(data,level){
    rows.forEach((row,series)=>row.forEach(({mark,halo,shaft},i)=>{
      const point=data[i],n=point[series?'filtered':'raw'];
      const y=.12+3.96*n/point.total;
      mark.position.y=y;halo.visible=point.level===level;
      shaft.scale.y=y;shaft.position.y=y/2;
    }));
    return rows;
  }};
}

export function pipeOptics(environment){
  const space=new T.Scene(),eye=new T.PerspectiveCamera(38,1,.05,80);
  space.background=new T.Color(0x06151c);space.environment=environment;
  space.fog=new T.FogExp2(0x06151c,.018);
  space.add(new T.HemisphereLight(0xd5fff2,0x7897a5,1.22));
  for(const [hex,x,y,z,amt] of [[0xffdfaa,3,5,3,2.6],[0x76fff0,-2,4,-6,3.9]]){
    const light=new T.DirectionalLight(hex,amt);light.position.set(x,y,z);space.add(light);
  }
  const dust=[],random=rand(61);
  for(let i=0;i<450;i++)dust.push(24*(random()-.5),17*(random()-.5),-4-random()*12);
  const field=new T.BufferGeometry();field.setAttribute('position',new T.Float32BufferAttribute(dust,3));
  const motes=new T.Points(field,new T.PointsMaterial({color:0x96f7e5,size:.025,transparent:true,opacity:.47}));space.add(motes);
  const bench=group(space),plates=[0,1,2].map(n=>plate(bench,n)),chart=plot(space);
  const beam=box(bench,solid(0xd8fffa,{transparent:true,opacity:.37}),0,0,.06,6.36,.015,.01);
  const fork=group(bench),guide=solid(0x70bab0);
  // One input feeds both views. A scoring reference is never wired into either one.
  box(fork,guide,0,0,-.21,7.24,.046,.046);
  box(fork,guide,0,.4,-.21,.046,.8,.046);
  for(const side of [-1,1])box(fork,guide,side*3.62,-.43,-.21,.046,.86,.046);
  const layout=[[0,2.39,-.46],[-3.62,-2.32,-.14],[3.62,-2.32,-.14]];
  let revision=-1,latest=null;
  function project(obj,rect,w,h){
    const p=obj.getWorldPosition(v()).project(eye);
    return [(1+p.x)*.5*w-rect.left,(1-p.y)*.5*h-rect.top];
  }
  return {draw(s,w,h){
    const rect=s.box,study=s.mode==='study';
    const f=s.position,spread=s.spread;
    bench.visible=!study;chart.rail.visible=study;
    if(!study&&s.revision!==revision){
      revision=s.revision;plates.forEach(x=>x.paint(s))
    }
    if(study)latest=chart.show(s.points,s.level);
    plates.forEach(({mount},i)=>{
      const q=i-f,a=Math.min(1,Math.abs(q));
      const [x,y,z]=layout[i],k=1-spread;
      mount.position.set(k*q*5.24+spread*x,k*q*.12+spread*y,
        k*(-a*1.84-Math.abs(q)*.58)+spread*(z-.25*a));
      mount.rotation.set((-.047-.12*a)*k-spread*.03*y,-.396*q*k-.036*x*spread,-.016*q*k);
      plates[i].caption.visible=spread<.76&&(i!==2||!s.truth);
    });
    fork.visible=spread>.93&&!s.truth;
    beam.visible=s.motion&&!study&&spread<.04&&Math.abs(f-Math.round(f))<.12;
    beam.position.y=1.34-((s.time*.87)%3.08);
    const span=study?8.9:7.97+spread*7.43;
    const d=11.6;
    const az=(study?-.2:-.115+.085*spread)+s.angle+(s.motion?.017*Math.cos(s.time*.32):0);
    const pitch=(study?.19:.068-.065*spread)+s.pitch;
    const origin=v(0,study?.05:0,0);
    eye.position.set(Math.sin(az)*Math.cos(pitch),Math.sin(pitch),Math.cos(az)*Math.cos(pitch));
    eye.position.multiplyScalar(d).add(origin);eye.lookAt(origin);
    const scale=Math.max(span/rect.width,(study?5.4:4.94+4.56*spread)/rect.height)/s.zoom;
    eye.fov=2*Math.atan(scale*h/(2*d))*180/Math.PI;
    eye.setViewOffset(w,h,w*.5-rect.left-rect.width*.5,h*.5-rect.top-rect.height*.5,w,h);
    eye.updateProjectionMatrix();eye.updateMatrixWorld();
    const keys=study?latest.map(row=>row.map(x=>project(x.mark,rect,w,h))):plates.map(x=>project(x.screen,rect,w,h));
    const titles=!study&&spread>.82?plates.map(({mount})=>{
      const top=mount.localToWorld(v(0,1.74,.03)).project(eye);
      return [(1+top.x)*.5*w-rect.left,(1-top.y)*.5*h-rect.top];
    }):null;
    return {space,eye,pose:{keys,titles,stage:f,angle:az,mode:study?'study':'image',camera:eye.position.toArray()}};
  }};
}
