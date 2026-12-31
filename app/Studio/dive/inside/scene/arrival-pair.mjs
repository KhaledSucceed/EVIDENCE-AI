/* One request with two actions in it. The rover throws it out as a hologram, the
   pointer visits each part, and the sentence comes apart into one thing to do and
   one thing to leave alone. Each half then lights the pipe it talks about.
   The roles are what the project's own tagger returned for this sentence. The
   pipes, the tick and the X are drawn.
   Everything is a function of t, so it also runs backwards. */
import * as T from 'three';
import {v,mix,ease,group,geo,paint,metal,disk,ring} from '../../shapes.mjs';
import {eye} from '../../vehicle.mjs';
import {PARK,FACING} from './arrival-chip.mjs';
import {PASS,makeSheet,makeLine,makeTile,makeFan,makePointer,makeStroke} from './arrival-words.mjs';

const MINT='#a5f0d6',BLUE='#bcd6ff',GREY='#d6d8cc',GOLD='#ffd08e';
const SAID='Inspect pipe A but do not inspect pipe B',FONT='DM, sans-serif';
// part, role, colour, share of the row, and which half it ends up in
const PARTS=[['Inspect','Requested',MINT,1.12,0],['pipe A','Target',BLUE,1,0],['but do','Other',GREY,.95,-1],['not','Negative cue',GOLD,1.16,1],['inspect','Forbidden',GOLD,1.12,1],['pipe B','Target',BLUE,1,1]];
const half=[2.4,.77],WIDE=4.55,TALL=.62,GAP=.045,ROW=-.35,SAY=.41;
const AT=[-1.36,1.12],LONG=1.75,THICK=.33,DEPTH=2.55,DROP=-.7;   // the two pipes
export const PAIR={fire:1.7,fall:2.6,read:3.6,each:.62,part:7.7,light:8.5,verdict:9.3,end:10.6};

/* A short pipe on two stands, with its letter on a plate. */
function pipe(root,letter,x){
 const g=group(root,x,DROP,DEPTH),steel=metal(0x71888a,.52,.62),dark=metal(0x33474b,.6,.5);
 disk(g,steel,0,0,0,THICK,LONG,'x',56);
 for(const e of [-1,1]){
  disk(g,dark,e*LONG/2,0,0,THICK*1.24,.1,'x',56);
  disk(g,metal(0x0b1619,.9,.1),e*(LONG/2+.052),0,0,THICK*.8,.006,'x',40);
  for(let k=0;k<8;k++){const a=k*Math.PI/4+.2;disk(g,steel,e*(LONG/2-.07),Math.sin(a)*THICK*1.08,Math.cos(a)*THICK*1.08,.028,.05,'x',10)}
  // The stands reach down into the sand, however high it is here.
  disk(g,dark,e*LONG*.3,-2.6,0,.055,5,'y',14);ring(g,dark,e*LONG*.3,0,0,THICK+.012,.03,'x')
 }
 const plate=paint(256,256,(c,w)=>{c.clearRect(0,0,w,w);c.fillStyle='#07191d';c.beginPath();c.arc(128,128,118,0,7);c.fill();c.lineWidth=9;c.strokeStyle='#d9efe6';c.stroke();
  c.fillStyle='#f4fbf6';c.font='700 150px DM, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(letter,128,138)});
 geo(g,new T.PlaneGeometry(.44,.44),new T.MeshBasicMaterial({map:plate,transparent:true,toneMapped:false,fog:false}),-.4,0,THICK+.03).renderOrder=60;
 return {g,steel}
}

export function makePair(scene,{at}){
 const root=group(scene,...PARK);root.rotation.y=FACING;
 const middle=v(0,2.36,2.45),panel=group(root,...middle),lens=v(...eye).add(v(0,0,.05)),clock={value:0};
 const unit=(WIDE-GAP*(PARTS.length-1))/PARTS.reduce((s,p)=>s+p[3],0);
 const widths=PARTS.map(p=>p[3]*unit),slots=[];
 {let x=-WIDE/2;for(const w of widths){slots.push(x+w/2);x+=w+GAP}}
 // Where each part goes once the sentence is in two halves.
 const homes=slots.slice();
 for(const side of [0,1]){
  const mine=PARTS.map((p,i)=>i).filter(i=>PARTS[i][4]===side),wide=mine.reduce((s,i)=>s+widths[i],0)+GAP*(mine.length-1);
  let x=AT[side]-wide/2;for(const i of mine){homes[i]=x+widths[i]/2;x+=widths[i]+GAP}
 }
 // The sentence as typed. Each part starts from its own place in it.
 const from=[],line=paint(2048,260,(c,w,h)=>{
  c.clearRect(0,0,w,h);c.textAlign='left';c.textBaseline='alphabetic';c.font='600 98px '+FONT;
  let x=w/2-c.measureText(SAID).width/2;
  PARTS.forEach(([word,,colour,,side],i)=>{
   const wide=c.measureText(word).width;
   c.fillStyle=side<0?GREY:side?GOLD:MINT;c.fillText(word,x,158);
   from.push(((x+wide/2)/w-.5)*WIDE);x+=wide+c.measureText(' ').width
  })
 });
 const sheet=makeSheet(panel,clock,half,.91),say=makeLine(panel,clock,line,WIDE,WIDE*260/2048,SAY,true);
 const tiles=PARTS.map(([word,role,colour,,side],i)=>makeTile(panel,clock,{w:widths[i],tall:TALL,word,role,colour,split:side===1?1:0,font:FONT,rtl:false,y:ROW,order:74+i*.1}));
 const {fan,spark,reach}=makeFan(root,clock,lens),{arrow,show}=makePointer(panel);

 const pipes=['A','B'].map((letter,i)=>pipe(root,letter,AT[i]));
 // Light falls from each half of the sentence onto its pipe.
 const top=middle.y+ROW-TALL/2-.06,foot=DROP+THICK*.5;
 const falls=AT.map((x,i)=>{
  const m=geo(root,new T.PlaneGeometry(1.9,top-foot),new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{seen:{value:0},tint:{value:new T.Color(i?0xff8a2c:0x3fd9a0)},clock},vertexShader:PASS,
   fragmentShader:`uniform float seen,clock;uniform vec3 tint;varying vec2 q;void main(){
    float side=abs(q.x-.5)*2.,down=1.-q.y;
    float a=smoothstep(1.,.55,side)*smoothstep(0.,.12,seen*1.12-down)*smoothstep(0.,.05,q.y)*(.05+.1*down);
    a*=.86+.14*sin(q.y*34.+clock*3.4);
    gl_FragColor=vec4(tint*a,1.);
    #include <colorspace_fragment>
   }`}),x,(top+foot)/2,DEPTH+THICK+.02);m.renderOrder=66;return m
 });
 // A hoop of light looks along pipe A. Pipe B gets none.
 const hoop=ring(root,new T.MeshBasicMaterial({color:0x9dffd8,transparent:true,opacity:0,toneMapped:false,fog:false}),AT[0],DROP,DEPTH,THICK+.075,.02,'x',64);
 // A tick and an X, turned to the camera.
 const signs=AT.map(x=>group(root,x,DROP-.02,DEPTH+THICK+.12)),GREEN=['.02,.8,.4','.2,1.,.55'];
 const tick=[makeStroke(signs[0],.3,.13,.25,-.08,-.8,GREEN),makeStroke(signs[0],.6,.13,.505,.055,.95,GREEN)];
 const cross=[-1,1].map(s=>makeStroke(signs[1],.7,.15,.42,0,s*.72+(s>0?Math.PI:0),['1.,.06,.04','1.,.17,.11']));

 const flat=new T.Quaternion(),spinY=new T.Quaternion().setFromAxisAngle(v(0,1,0),-FACING),lit=new T.Color(0x2be39a),turn=p=>p.applyAxisAngle(v(0,1,0),FACING).add(PARK);
 /* Further back than the last slide, so the pipes fit under the hologram. */
 function view(ratio){
  const back=Math.max(6.7,5.1/(.44*2*Math.tan(25*Math.PI/180)*ratio)),aim=v(-.02,.72,DEPTH);
  return {at:turn(aim.clone().add(v(-.05,.1,1).normalize().multiplyScalar(back))),look:turn(aim)}
 }
 let shape=0;
 function face(ratio){
  if(shape===ratio)return;shape=ratio;
  const a=view(ratio);flat.setFromRotationMatrix(new T.Matrix4().lookAt(a.at,a.look,v(0,1,0)));
  panel.quaternion.copy(spinY).multiply(flat);panel.updateMatrix();signs.forEach(g=>g.quaternion.copy(panel.quaternion));reach(panel,half)
 }
 function draw(t,time,ratio){
  const s=t-at;root.visible=s>.3&&s<PAIR.end+2;if(!root.visible)return;
  clock.value=time;face(ratio);
  // On the next slide the hologram goes out and the pipes sink back.
  const stay=1-ease(PAIR.end+.05,PAIR.end+.75,s);
  const fire=stay*ease(PAIR.fire,PAIR.fire+.8,s);
  fan.material.uniforms.seen.value=fire;spark.material.opacity=.85*stay*ease(PAIR.fire-.35,PAIR.fire+.1,s)*(.9+.1*Math.sin(time*9));
  sheet.material.uniforms.seen.value=stay*ease(PAIR.fire+.3,PAIR.fire+.9,s);
  say.material.uniforms.seen.value=stay*ease(PAIR.fire+.4,PAIR.fire+1.3,s);
  let n=0;for(let i=1;i<PARTS.length;i++){const q=PAIR.read+PAIR.each*i;n+=ease(q-.2,q+.1,s)}
  const spot=Math.min(PARTS.length-1,Math.floor(n)),px=mix(slots[spot],slots[Math.min(PARTS.length-1,spot+1)],n-spot);
  const shown=ease(PAIR.read-.35,PAIR.read,s)*(1-ease(PAIR.part-.5,PAIR.part-.2,s)),apart=ease(PAIR.part,PAIR.part+.8,s);
  tiles.forEach((m,i)=>{
   const u=m.material.uniforms,go=ease(PAIR.fall+.05*i,PAIR.fall+.6+.05*i,s),q=PAIR.read+PAIR.each*i,side=PARTS[i][4];
   m.position.set(mix(mix(from[i],slots[i],go),homes[i],apart),mix(SAY-.12,ROW,go),0);m.scale.setScalar(mix(.35,1,go));
   // "but do" joins the halves and belongs to neither.
   u.seen.value=stay*ease(.05,.7,go)*(side<0?1-ease(0,.6,apart):1);u.said.value=ease(q-.05,q+.2,s);
   u.lit.value=Math.max(Math.max(0,1-Math.abs(px-slots[i])/(widths[i]*.6))*shown,side<0?0:.6*ease(PAIR.light+.3*side,PAIR.light+.5+.3*side,s))
  });
  show(shown);arrow.position.set(px,ROW+TALL/2+.03+.022*Math.sin(time*2.6)+.2*(1-shown),.02);
  // The pipes come up out of the sand while the camera moves back.
  const up=ease(.4,2.2,s),sink=ease(PAIR.end+.1,PAIR.end+1.7,s);
  pipes.forEach(({g,steel},i)=>{
   g.position.y=DROP-3.6*(1-ease(.4+.2*i,2.2+.2*i,s)*(1-sink));
   const on=stay*ease(PAIR.light+.35,PAIR.light+1,s);
   steel.emissive.copy(lit);steel.emissiveIntensity=i?0:on*(.2+.04*Math.sin(time*2.4))
  });
  falls.forEach((m,i)=>{m.material.uniforms.seen.value=stay*ease(PAIR.light+.3*i,PAIR.light+.8+.3*i,s)});
  const look=stay*ease(PAIR.light+.6,PAIR.light+.9,s)*up;
  hoop.visible=look>.002;hoop.material.opacity=.9*look;hoop.position.x=AT[0]+Math.sin(time*1.1)*LONG*.42;
  tick[0].material.uniforms.drawn.value=stay*ease(PAIR.verdict,PAIR.verdict+.2,s);tick[1].material.uniforms.drawn.value=stay*ease(PAIR.verdict+.2,PAIR.verdict+.5,s);
  cross[0].material.uniforms.drawn.value=stay*ease(PAIR.verdict+.45,PAIR.verdict+.75,s);cross[1].material.uniforms.drawn.value=stay*ease(PAIR.verdict+.8,PAIR.verdict+1.1,s)
 }
 return {draw,view}
}
