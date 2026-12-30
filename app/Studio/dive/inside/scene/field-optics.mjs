// One shared renderer. The three plates carry independently computed image stages.
// The viewing angle, brass rail and lens housing are illustration, never measurements.
import * as T from 'three';
import {group,v,box,geo,disk,solid,metal,rand} from '../../shapes.mjs';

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
  let revision=-1,latest=null,rig=null,gauge=null;
  function project(obj,rect,w,h){
    const p=obj.getWorldPosition(v()).project(eye);
    return [(1+p.x)*.5*w-rect.left,(1-p.y)*.5*h-rect.top];
  }
  return {draw(s,w,h){
    const rect=s.box,study=s.mode==='study';
    const f=s.position,spread=s.spread;
    const colour=s.trial==='colour';
    const inspect=study&&s.gauge;
    if(inspect&&!gauge)gauge=crossingGauge(space);
    if(gauge)gauge.root.visible=!!inspect;
    if(colour&&!rig)rig=colourRig(space);
    if(rig)rig.root.visible=colour;
    bench.visible=!study;chart.rail.visible=study&&!colour&&!inspect;
    if(!study&&s.revision!==revision){
      revision=s.revision;plates.forEach(x=>x.paint(s))
    }
    if(study&&!colour&&!inspect)latest=chart.show(s.points,s.level);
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
    const span=inspect?9.5:colour?6.1:study?8.9:7.97+spread*7.43;
    const d=11.6;
    const az=(inspect?-.10:colour?-.60:study?-.2:-.115+.085*spread)+s.angle+(s.motion?.017*Math.cos(s.time*.32):0);
    const pitch=(inspect?.06:colour?.28:study?.19:.068-.065*spread)+s.pitch;
    const origin=v(0,study?.05:0,0);
    eye.position.set(Math.sin(az)*Math.cos(pitch),Math.sin(pitch),Math.cos(az)*Math.cos(pitch));
    eye.position.multiplyScalar(d).add(origin);eye.lookAt(origin);
    const scale=Math.max(span/rect.width,(study?5.4:4.94+4.56*spread)/rect.height)/s.zoom;
    eye.fov=2*Math.atan(scale*h/(2*d))*180/Math.PI;
    eye.setViewOffset(w,h,w*.5-rect.left-rect.width*.5,h*.5-rect.top-rect.height*.5,w,h);
    eye.updateProjectionMatrix();eye.updateMatrixWorld();
    if(colour)rig.update(s,eye);
    if(inspect)gauge.update(s);
    const keys=inspect?gauge.points.map(x=>project(x,rect,w,h)):colour?rig.points.map(x=>project(x,rect,w,h)):study?latest.map(row=>row.map(x=>project(x.mark,rect,w,h))):plates.map(x=>project(x.screen,rect,w,h));
    const titles=!study&&spread>.82?plates.map(({mount})=>{
      const top=mount.localToWorld(v(0,1.74,.03)).project(eye);
      return [(1+top.x)*.5*w-rect.left,(1-top.y)*.5*h-rect.top];
    }):null;
    return {space,eye,pose:{keys,titles,stage:f,angle:az,mode:inspect?'rows':colour?'colour':study?'study':'image',camera:eye.position.toArray()}};
  }};
}


// RGB components are lengths, not cumulative colours. Endpoint discs show mean RGB.
// The axes and white diagonal share a single scale per comparison.
function colourRig(space){
  const root=group(space),up=v(0,1,0);
  const alloy=metal(0xc3c8bb,.23,.94),wire=solid(0x75b3c0,{transparent:true,opacity:.29,depthWrite:false});
  const tube=new T.CylinderGeometry(1,1,1,16),ball=new T.SphereGeometry(1,28,18);
  const paint=[0xff816b,0x62e8ac,0x69b7ff,0xfff5d8];
  const bars=paint.map((colour,i)=>{
    const m=solid(colour,{toneMapped:false}),line=geo(root,tube,m);
    const caps=[geo(root,ball,m),geo(root,ball,m)];
    return {line,caps};
  });
  const ribs=Array.from({length:9},()=>geo(root,tube,wire));
  const samples=[0,1].map(k=>{
    const node=group(root),ring=group(node);
    const skin=solid(0xffffff,{toneMapped:false});
    geo(node,ball,skin).scale.setScalar(.166);
    geo(ring,new T.TorusGeometry(.21,.018,10,56),alloy);
    geo(ring,new T.TorusGeometry(.238,.004,6,56),solid(k?0xf9cf85:0x88f3db));
    const ticks=[];
    for(let j=0;j<32;j++){
      const a=2*Math.PI*j/32,sa=Math.sin(a),ca=Math.cos(a),l=j%8===0?.315:.267;
      ticks.push(.247*ca,.247*sa,0,l*ca,l*sa,0);
    }
    const points=new T.BufferGeometry();
    points.setAttribute('position',new T.Float32BufferAttribute(ticks,3));
    ring.add(new T.LineSegments(points,new T.LineBasicMaterial({color:k?0xf9cf85:0x88f3db})));
    return {node,ring,skin};
  });
  function join(obj,a,b,r){
    const dir=b.clone().sub(a),len=dir.length();
    obj.visible=len>.000001;
    if(!obj.visible)return;
    obj.position.copy(a).lerp(b,.5);
    obj.quaternion.setFromUnitVectors(up,dir.normalize());obj.scale.set(r,len,r);
  }
  let shown,rank;
  function update(s,eye){
    if(shown!==s.rgbTest||rank!==s.rank){
      shown=s.rgbTest;rank=s.rank;
      const rgb=shown.rgb,ref=shown.comparisons[rank].rgb;
      const delta=ref.map((v,i)=>v-rgb[i]);
      const scale=3.96/Math.max(1,Math.hypot(...delta));
      const h=delta.map(n=>n*scale*.5);
      const positions=Array.from({length:8},(_,n)=>v(n&1?h[0]:-h[0],n&2?h[1]:-h[1],n&4?h[2]:-h[2]));
      let j=0;
      for(let n=0;n<8;n++)for(const bit of [1,2,4]){
        if(n&bit||(!n&&bit===1)||(n===1&&bit===2)||(n===3&&bit===4))continue;
        join(ribs[j++],positions[n],positions[n|bit],.005);
      }
      [[0,1],[1,3],[3,7],[0,7]].forEach(([a,b],i)=>{
        const part=bars[i];
        join(part.line,positions[a],positions[b],i===3?.017:.026);
        for(const [k,n]of [a,b].entries()){
          part.caps[k].position.copy(positions[n]);part.caps[k].scale.setScalar(.045);
          part.caps[k].visible=part.line.visible;
        }
      });
      samples.forEach(({node,skin},k)=>{
        node.position.copy(positions[k?7:0]);
        const c=k?ref:rgb;
        skin.color.setRGB(c[0]/255,c[1]/255,c[2]/255,T.SRGBColorSpace);
        node.visible=!k||shown.comparisons[rank].distance>0;
      });
    }
    samples.forEach(({ring},i)=>{
      ring.quaternion.copy(eye.quaternion);
      if(s.motion)ring.rotateZ((i?-1:1)*s.time*.11);
    });
  }
  return {root,update,points:samples.map(m=>m.node)};
}


// An optical bench for the two recorded rows. Empty space between rows is intentionally blank.
// No reference position, missing endpoint or intermediate mask is inferred by the renderer.
function crossingGauge(space){
  const root=group(space),metalwork=metal(0x34565e,.24,.84),brass=metal(0xdaac77,.25,.76);
  const glass=metal(0x7bbbc7,.19,.25,{transparent:true,opacity:.13,depthWrite:false});
  const slot=solid(0x051218),ink=solid(0x86a5a6),bright=solid(0xffce91),mintPin=solid(0x8ef3da);
  const outer=group(root),width=7.5;
  const x=px=>width*((px+.5)/640-.5);
  for(const k of [-1,1]){
    const u=4.05*k;
    box(outer,metalwork,u,0,-.13,.084,3.2,.08);
    for(const m of [-1,1]){
      box(outer,brass,u,1.47*m,-.13,.112,.31,.119);
      disk(outer,slot,u,1.38*m,-.046,.036,.018,'z',14);
    }
  }
  // One texture holds the same calibrated column scale on each rail.
  const marks=paintTexture(1792,120),c=marks.ctx;
  c.fillStyle='#071c23';c.fillRect(0,0,1792,120);c.textAlign='center';
  c.font='500 38px Arial, sans-serif';
  for(let i=0;i<=64;i++){
    const a=64+(Math.min(63.9,i)+.05)*26,main=i%8===0;
    c.fillStyle=main?'#d2ede2':'#819c9e';
    c.fillRect(a,0,main?4:2,main?44:i%4===0?33:16);
    if(main)c.fillText(String(Math.min(i*10,639)),a,92);
  }
  marks.texture.needsUpdate=true;
  const face=solid(0xffffff,{map:marks.texture,toneMapped:false});
  const tracks=[0,1].map(i=>{
    const row=group(root);row.position.y=i?-1:1;
    box(row,metalwork,0,-.09,-.19,8.2,1,.23);
    box(row,slot,0,.105,-.054,7.7,.38,.061);
    geo(row,new T.PlaneGeometry(8.076923,.54),face,0,-.365,-.06);
    for(const j of [-1,1]){
      box(row,brass,0,.09+j*.202,.009,7.72,.021,.034);
      disk(row,brass,j*3.965,.135,.003,.065,.041,'z',24);
      box(row,slot,j*3.965,.135,.032,.072,.013,.013);
    }
    box(row,glass,0,.1,.118,7.701,.371,.036);
    const detected=box(row,mintPin,0,.1,.04,1,.119,.045);
    const ends=[-1,1].map(()=>box(row,bright,0,.1,.093,.025,.31,.031));
    const needle=group(row);
    box(needle,bright,0,0,0,.029,.43,.026);
    const ring=geo(needle,new T.TorusGeometry(.142,.037,10,36),brass,0,.003,.055);
    const lens=geo(needle,new T.SphereGeometry(.078,24,16),mintPin,0,0,.076);
    const collar=box(row,mintPin,0,-.69,-.07,7.97,.019,.03);
    const label=group(row);
    return {label,ring,lens,needle,ends,detected,collar};
  });
  let last,focus;
  function update(s){
    const r=s.study.recovery.records[s.record];
    if(last!==r||focus!==s.scan){
      last=r;focus=s.scan;
      const bounds=r.attempts.at(-1)?.bounds;
      for(const [i,t] of tracks.entries()){
        const val=i?r.x:r.mid,span=bounds?.[i];
        const verdict=(i?r.bottom:r.middle)?mintPin:bright;
        t.label.position.set(val===null?0:x(val),.77,.18);
        t.collar.material=i===s.scan?mintPin:ink;
        t.needle.visible=val!==null;
        if(val!==null)t.needle.position.set(x(val),.1,.197);
        t.lens.material=verdict;t.detected.visible=!!span;
        t.ends.forEach((e,j)=>{
          e.visible=!!span;
          if(span)e.position.x=x(span[j]);
        });
        if(span){
          t.detected.position.x=x(val);
          t.detected.scale.x=width*(span[1]-span[0]+1)/640;
          t.detected.material=verdict;
        }
      }
    }
    tracks.forEach((t,i)=>{
      const scale=i===s.scan?(s.motion?1.24+.1*Math.sin(s.time*2.2):1.24):.91;
      t.ring.scale.setScalar(scale);
    });
  }
  return {root,update,points:tracks.map(t=>t.label)};
}
