/* One language model as a diagram of squares, from its input at the top to its
   output at the bottom. The model's tower on the chip comes apart and its twelve
   layers become the block in the middle. Two slides use it: MARBERTv2 and e5-small.
   The word pieces, sizes and role scores are in arrival-models.mjs. The light
   inside the squares is drawn. Everything is a function of t, so it also runs backwards. */
import * as T from 'three';
import {v,mix,ease,group,geo,paint} from '../../shapes.mjs';
import {PASS,makeSheet,makeLine} from './arrival-words.mjs';
import {MODELS,HUE,LIFT,UNIT} from './arrival-chip.mjs';
import FACTS from './arrival-models.mjs';

export const MODEL={open:.7,rows:2.3,words:2.7,numbers:3.7,loop:4.5,each:.3,head:8.4,roles:9,end:10.4};
const ROLE={want:['Want','#a5f0d6'],target:['Target','#bcd6ff'],other:['Other','#d6d8cc'],negator:['Not','#ffd08e'],avoid:['Avoid','#ffb27a'],condition:['If','#d6d8cc']};
const ARABIC='"Geeza Pro","Noto Naskh Arabic","Segoe UI",Tahoma,Arial,sans-serif',LATIN='DM, sans-serif';
const half=[1.56,1.1],LEFT=-.9,RIGHT=1.36,GUTTER=.58,FINE=800,LAYERS=12;
// Where each row sits, and how tall it is.
const ROW={say:[.97,.17],word:[.755,.2],number:[.485,.2],look:[.155,.28],add1:[-.045,.05],feed:[-.205,.17],add2:[-.365,.05],own:[-.6,.1],role:[-.845,.2]};
const BLOCK=[-.045,.77];

/* One glass square, or a grid of small ones. */
export function square(panel,clock,w,h,x,y,grid,tint,order){
 const m=geo(panel,new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,
  uniforms:{clock,seen:{value:0},lit:{value:0},tint:{value:new T.Color(tint)},grid:{value:new T.Vector2(...grid)},size:{value:new T.Vector2(w,h)},seed:{value:x*7.3+y*3.1}},vertexShader:PASS,
  fragmentShader:`uniform float clock,seen,lit,seed;uniform vec2 grid,size;uniform vec3 tint;varying vec2 q;void main(){
   vec2 e=min(q,1.-q)*size;float rim=smoothstep(.009,.003,min(e.x,e.y));
   vec2 f=fract(q*grid),g=min(f,1.-f)*size/grid;float cell=smoothstep(.0015,.004,min(g.x,g.y));
   vec2 id=floor(q*grid);float n=fract(sin(dot(id,vec2(12.99,78.23))+seed)*43758.5);
   float glow=.13+.3*n*(.75+.25*sin(clock*1.3+n*40.))+lit*(.35+.75*n);
   vec3 c=vec3(.002,.016,.02)+tint*(cell*glow+rim*(.35+.65*lit));
   gl_FragColor=vec4(c,seen*(.9+.1*rim));
   #include <colorspace_fragment>
  }`}),x,y,0);m.renderOrder=order;return m
}
/* The largest letters that fit every word of a row. */
function fit(words,w,h,font,rtl){
 let size=h*FINE*(rtl?.56:.42);
 paint(8,8,c=>{do c.font=`600 ${size}px ${font}`;while(words.some(word=>c.measureText(word).width>w*FINE-34)&&(size-=1)>20)});return size
}
/* A square with a word in it. */
function card(panel,w,h,x,y,word,colour,font,rtl,size){
 const map=paint(Math.round(w*FINE),Math.round(h*FINE),(c,W,H)=>{
  c.clearRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';if(rtl)c.direction='rtl';
  c.font=`600 ${size}px ${font}`;c.fillText(word,W/2,H*(rtl?.5:.53))
 });
 const m=geo(panel,new T.PlaneGeometry(w,h),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,
  uniforms:{map:{value:map},seen:{value:0},lit:{value:0},tinted:{value:0},tint:{value:new T.Color(colour)},size:{value:new T.Vector2(w,h)}},vertexShader:PASS,
  fragmentShader:`uniform sampler2D map;uniform float seen,lit,tinted;uniform vec3 tint;uniform vec2 size;varying vec2 q;void main(){
   float a=texture2D(map,q).a;vec2 e=min(q,1.-q)*size;float rim=smoothstep(.009,.003,min(e.x,e.y));
   vec3 k=mix(vec3(.72,.9,.85),tint,tinted);
   vec3 c=vec3(.002,.016,.02)+k*(.035+.12*lit)+k*rim*(.4+.6*lit);
   gl_FragColor=vec4(mix(c,k,a),seen*max(.92,a));
   #include <colorspace_fragment>
  }`}),x,y,0);m.renderOrder=80;return m
}

export function makeModel(chip,{key,at,left=1,last=false}){
 const fact=FACTS[key],k=MODELS.findIndex(m=>m.name===fact.name),home=MODELS[k],rtl=key==='marbert',n=fact.pieces.length;
 const panel=group(chip.room),clock={value:0},stack=group(chip.room);
 const pitch=(RIGHT-LEFT)/n,wide=pitch-.018,col=i=>rtl?RIGHT-pitch*(i+.5):LEFT+pitch*(i+.5);
 // A square for 768 numbers is twice as wide as a square for 384.
 const cell=.2*home.wide/768,hue=new T.Color(rtl?0x56d9ff:0x8dff7a);
 const sheet=makeSheet(panel,clock,half,.9);sheet.position.set(0,.02,-.02);
 const say=makeLine(panel,clock,paint(2048,160,(c,w,h)=>{
  c.clearRect(0,0,w,h);if(rtl)c.direction='rtl';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f4fbf6';c.font=`600 ${rtl?92:82}px ${rtl?ARABIC:LATIN}`;c.fillText(fact.said,w/2,h/2+4)
 }),RIGHT-LEFT,(RIGHT-LEFT)*160/2048,ROW.say[0],!rtl);say.position.x=(LEFT+RIGHT)/2;
 // The names of the rows, down the left side.
 const names=[[ROW.say[0],['Input']],[ROW.word[0],['Word pieces']],[ROW.number[0],['Numbers',home.wide+' per word']],[ROW.look[0]-.03,['Self-attention',fact.heads+' heads']],[ROW.add1[0],['Add, normalise']],
  [ROW.feed[0],['Feed-forward',fact.forward.toLocaleString('en-GB')+' wide']],[ROW.add2[0],['Add, normalise']],[ROW.own[0],['Our layer','6 roles']],[ROW.role[0],['Output']]];
 const tall=2.16,side=geo(panel,new T.PlaneGeometry(GUTTER,tall),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{seen:{value:0},map:{value:paint(GUTTER*FINE,tall*FINE,(c,W,H)=>{
  c.clearRect(0,0,W,H);c.textAlign='right';c.textBaseline='middle';
  for(const [y,[a,b]] of names){const Y=(tall/2-y)*FINE;c.fillStyle='#eaf5ef';c.font='600 52px '+LATIN;c.fillText(a,W-14,b?Y-27:Y,W-16);if(b){c.fillStyle='#9fd0c4';c.font='500 46px '+LATIN;c.fillText(b,W-14,Y+29,W-16)}}
 })}},vertexShader:PASS,fragmentShader:`uniform sampler2D map;uniform float seen;varying vec2 q;void main(){vec4 m=texture2D(map,q);gl_FragColor=vec4(m.rgb,m.a*smoothstep(0.,.1,seen*1.1-(1.-q.y)));
   #include <colorspace_fragment>
  }`}),LEFT-.03-GUTTER/2,0,.01);side.renderOrder=82;
 // Which layer the light is in.
 const strip=paint(480,LAYERS*96,(c,W)=>{c.clearRect(0,0,W,LAYERS*96);c.textAlign='right';c.textBaseline='middle';c.fillStyle='#ffd08e';c.font='700 58px '+LATIN;for(let i=0;i<LAYERS;i++)c.fillText(`Layer ${i+1} of ${LAYERS}`,W-14,i*96+48,W-16)});
 strip.repeat.set(1,1/LAYERS);
 const count=geo(panel,new T.PlaneGeometry(.6,.12),new T.MeshBasicMaterial({map:strip,transparent:true,opacity:0,depthTest:false,depthWrite:false,toneMapped:false,fog:false}),LEFT-.03-.3,.285,.01);count.renderOrder=82;

 // The twelve layers. They start as the tower on the chip.
 const plates=Array.from({length:LAYERS},(_,i)=>{
  const m=geo(stack,new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,uniforms:{clock,seen:{value:0},open:{value:0},lit:{value:0},level:{value:i/(LAYERS-1)},base:{value:home.hue},size:{value:new T.Vector2()}},vertexShader:PASS,
   fragmentShader:`uniform float clock,seen,open,lit,level,base;uniform vec2 size;varying vec2 q;${HUE}
   void main(){vec2 f=fract(q*vec2(4.,3.)),e=min(q,1.-q)*size;float rim=smoothstep(mix(.02,.012,open),.002,min(e.x,e.y));
    float cell=smoothstep(.14,.22,min(min(f.x,1.-f.x),min(f.y,1.-f.y)))*(1.-open),id=dot(floor(q*vec2(4.,3.)),vec2(1.,4.));
    vec3 c=neon(base+clock*.07*(1.-open)+level*.16);
    float glow=.32+.3*sin(clock*1.7+id*1.9+level*9.);
    vec3 k=c*(cell*glow+rim*(.55+1.3*lit+.45*(1.-open)))+vec3(1.)*rim*(.12+.5*lit)+c*open*(.002+.03*lit);
    gl_FragColor=vec4(k,(.1+.42*cell*glow+.75*rim+.72*open*(1.-rim))*seen);
    #include <colorspace_fragment>
   }`}));m.renderOrder=71+i*.1;return m
 });

 // Straight down each column: the path one word takes.
 const rails=fact.pieces.map((_,i)=>{
  const top=ROW.word[0],low=ROW.role[0],m=geo(panel,new T.PlaneGeometry(.09,top-low),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,uniforms:{seen:{value:0},spot:{value:0}},vertexShader:PASS,
   fragmentShader:`uniform float seen,spot;varying vec2 q;void main(){
    float side=abs(q.x-.5)*2.,line=smoothstep(.16,.06,side)*.3,d=(1.-q.y)-spot;
    float head=exp(-d*d*900.)*pow(max(0.,1.-side),2.)*1.4+line*step(d,0.)*1.2;
    gl_FragColor=vec4(vec3(.42,1.,.84)*(line*.35*step(d,.0)+head)*seen,1.);
    #include <colorspace_fragment>
   }`}),col(i),(top+low)/2,0);m.renderOrder=74;return m
 });
 // Every word looks at every other: one thin line for each pair.
 const [ly,lh]=ROW.look,pairs=n*n,spots=new Float32Array(pairs*18),along=new Float32Array(pairs*12),into=new Float32Array(pairs*6);
 {let a=0,b=0,c=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const x0=col(i),x1=col(j),d=.0036,top=ly+lh/2-.03,low=ly-lh/2+.03;
   for(const [x,y,u,w] of [[x0-d,top,0,1],[x1-d,low,0,0],[x1+d,low,1,0],[x0-d,top,0,1],[x1+d,low,1,0],[x0+d,top,1,1]]){spots.set([x,y,.004],a);a+=3;along.set([u,w],b);b+=2;into[c++]=j}
 }}
 const web=new T.BufferGeometry();web.setAttribute('position',new T.BufferAttribute(spots,3));web.setAttribute('uv',new T.BufferAttribute(along,2));web.setAttribute('into',new T.BufferAttribute(into,1));
 const lines=geo(panel,web,new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{clock,seen:{value:0},lit:{value:0},one:{value:0}},
  vertexShader:'attribute float into;varying float j;varying vec2 q;void main(){j=into;q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float clock,seen,lit,one;varying float j;varying vec2 q;void main(){
   float mine=smoothstep(.6,.2,abs(j-one)),run=.6+.4*sin(q.y*9.+clock*5.);
   gl_FragColor=vec4(mix(vec3(.2,.75,.66),vec3(1.,.72,.34),mine)*(.13+.2*lit+mine*run*.95)*seen,1.);
   #include <colorspace_fragment>
  }`}));lines.renderOrder=76;lines.frustumCulled=false;
 const ends=[1,-1].flatMap(s=>fact.pieces.map((_,i)=>square(panel,clock,.05,.05,col(i),ly+s*(lh/2-.025),[1,1],hue,77)));

 const big=fit(fact.pieces.map(p=>p[0]),wide,ROW.word[1],rtl?ARABIC:LATIN,rtl),small=fit(fact.pieces.map(p=>ROLE[p[1]][0]),wide,ROW.role[1],LATIN,false);
 const words=fact.pieces.map(([word],i)=>card(panel,wide,ROW.word[1],col(i),ROW.word[0],word,ROLE[fact.pieces[i][1]][1],rtl?ARABIC:LATIN,rtl,big));
 const numbers=fact.pieces.map((_,i)=>square(panel,clock,cell,ROW.number[1],col(i),ROW.number[0],[home.wide/96,8],hue,78));
 const adds=['add1','add2'].map(r=>square(panel,clock,RIGHT-LEFT-.03,ROW[r][1],(LEFT+RIGHT)/2,ROW[r][0],[home.wide/12,1],hue,78));
 const feeds=fact.pieces.map((_,i)=>square(panel,clock,Math.min(wide,cell*1.35),ROW.feed[1],col(i),ROW.feed[0],[home.wide/64,6],hue,78));
 // Our own layer: six scores for each word, as bright as the model was sure.
 const own=fact.pieces.map(([,role,p],i)=>{
  const m=geo(panel,new T.PlaneGeometry(wide,ROW.own[1]),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{seen:{value:0},lit:{value:0},p:{value:p},tint:{value:new T.Color(ROLE[role][1])},size:{value:new T.Vector2(wide,ROW.own[1])}},vertexShader:PASS,
   fragmentShader:`uniform float seen,lit,p[6];uniform vec3 tint;uniform vec2 size;varying vec2 q;void main(){
    float at=floor(q.x*6.),f=fract(q.x*6.),score=0.;for(int i=0;i<6;i++)if(float(i)==at)score=p[i];
    float gap=min(min(f,1.-f)*size.x/6.,min(q.y,1.-q.y)*size.y),inside=smoothstep(.002,.005,gap),rim=smoothstep(.009,.005,gap)*inside;
    vec3 c=vec3(.002,.016,.02)+inside*tint*(.05+score*lit)+rim*tint*.35;
    gl_FragColor=vec4(c,seen*.95);
    #include <colorspace_fragment>
   }`}),col(i),ROW.own[0],0);m.renderOrder=78;return m
 });
 const roles=fact.pieces.map(([,role],i)=>card(panel,wide,ROW.role[1],col(i),ROW.role[0],...ROLE[role],LATIN,false,small));

 const middle=v(1.95*left,1.86,.1),flat=new T.Quaternion(),lying=new T.Quaternion().setFromAxisAngle(v(1,0,0),-Math.PI/2),there=v(),here=v();
 /* Where the camera rests, in the world. The room has the world's own axes. */
 function view(ratio){
  const back=Math.max(3.42,(half[0]*2+.05)/(.515*2*Math.tan(25*Math.PI/180)*ratio)),aim=middle.clone().add(v(.02,-.1,0)).add(chip.floor);
  return {at:aim.clone().add(v(-.06*left,.2,1).normalize().multiplyScalar(back)),look:aim}
 }
 let shape=0;
 function face(ratio){
  if(shape===ratio)return;shape=ratio;const a=view(ratio);
  flat.setFromRotationMatrix(new T.Matrix4().lookAt(a.at,a.look,v(0,1,0)));panel.position.copy(middle);panel.quaternion.copy(flat);panel.updateMatrix()
 }
 // The tower is this slide's from its first moment until it has folded up again.
 const span=[.15,MODEL.end+1.35],owns=t=>t-at>span[0]&&t-at<span[1];
 function draw(t,time,ratio){
  const s=t-at,mine=owns(t);panel.visible=stack.visible=mine;if(!mine)return;
  clock.value=time;face(ratio);
  const E=MODEL.end,shut=ease(E+.15,E+1.25,s),stay=1-ease(E+.02,E+.4,s),show=(a,b)=>ease(a,b,s)*stay;
  // The tower lifts off, turns to the camera and spreads out.
  const dim=mix(k===1?1:.15,1,ease(.15,.9,s))*mix(1,last?1:.15,ease(E+.6,E+1.3,s));
  const loop=(s-MODEL.loop)/MODEL.each,layer=Math.max(0,Math.min(LAYERS-1,Math.floor(loop))),running=s>MODEL.loop&&s<MODEL.head-.3;
  plates.forEach((m,i)=>{
   const go=ease(MODEL.open+.05*(LAYERS-1-i),MODEL.open+1.15+.05*(LAYERS-1-i),s)*(1-shut),back=LAYERS-1-i,u=m.material.uniforms,w=home.wide*UNIT;
   here.set(home.at[0],.112+i*LIFT,home.at[1]);there.set((LEFT+RIGHT)/2+back*.0095,BLOCK[0]+back*.0055,-.004-back*.001).applyMatrix4(panel.matrix);
   m.position.lerpVectors(here,there,go);m.position.y+=.35*Math.sin(Math.PI*go);
   m.quaternion.slerpQuaternions(lying,flat,go);
   u.size.value.set(mix(w,RIGHT-LEFT+.02,go),mix(w,BLOCK[1],go));m.scale.set(u.size.value.x,u.size.value.y,1);
   u.open.value=go;u.seen.value=dim;
   u.lit.value=(running?Math.exp(-Math.pow(loop-i-.5,2)*1.6):0)+.3*ease(MODEL.head-.4,MODEL.head,s)*stay*(i===LAYERS-1?1:0)
  });
  sheet.material.uniforms.seen.value=show(MODEL.open+.7,MODEL.open+1.5);
  say.material.uniforms.seen.value=show(MODEL.rows,MODEL.rows+.7);
  side.material.uniforms.seen.value=ease(MODEL.rows,MODEL.rows+1.6,s)*stay;
  count.material.opacity=show(MODEL.loop-.3,MODEL.loop);strip.offset.y=1-(layer+1)/LAYERS;
  // One light goes down the page, and round the block twelve times on its way.
  const top=BLOCK[0]+BLOCK[1]/2,low=BLOCK[0]-BLOCK[1]/2;
  const y=s<MODEL.loop?mix(ROW.word[0]+.12,top,ease(MODEL.numbers-.35,MODEL.loop,s)):running||s<MODEL.head-.3?mix(top,low,(loop%1+1)%1):mix(low,ROW.role[0],ease(MODEL.head-.3,MODEL.roles+.3,s));
  const calm=ease(MODEL.roles+.3,MODEL.end-.2,s),near=(row,wide=.11)=>Math.exp(-Math.pow((y-ROW[row][0])/wide,2))*(1-calm);
  const from=ROW.word[0],long=from-ROW.role[0],inside=ease(MODEL.rows+.2,MODEL.rows+1.1,s)*stay;
  rails.forEach(m=>{const u=m.material.uniforms;u.seen.value=ease(MODEL.numbers-.4,MODEL.numbers-.1,s)*stay;u.spot.value=calm>0?mix((from-y)/long,1.2,calm):Math.max((from-y)/long,0)});
  lines.material.uniforms.seen.value=inside;lines.material.uniforms.lit.value=near('look',.16);
  // Take the words one at a time, so it is clear whose lines are lit.
  lines.material.uniforms.one.value=running?layer%n:Math.floor(time*.9)%n;
  ends.forEach(m=>{const u=m.material.uniforms;u.seen.value=inside;u.lit.value=.25+near('look',.16)});
  adds.forEach((m,i)=>{const u=m.material.uniforms;u.seen.value=inside;u.lit.value=.8*near(i?'add2':'add1',.07)});
  fact.pieces.forEach((_,i)=>{
   const late=.05*i,set=(m,a,row,rest)=>{const u=m.material.uniforms;u.seen.value=show(a+late,a+.35+late);u.lit.value=Math.max(near(row),rest)};
   const land=ease(MODEL.roles+.07*i,MODEL.roles+.45+.07*i,s);
   set(words[i],MODEL.words,'word',.5*land);words[i].material.uniforms.tinted.value=land;
   words[i].position.y=ROW.word[0]+.16*(1-ease(MODEL.words+late,MODEL.words+.45+late,s));
   set(numbers[i],MODEL.numbers-.2,'number',.15);
   set(feeds[i],MODEL.rows+.6,'feed',.1);
   set(own[i],MODEL.rows+1.2,'own',0);own[i].material.uniforms.lit.value=ease(MODEL.head+.05*i,MODEL.head+.4+.05*i,s);
   const r=roles[i].material.uniforms;r.seen.value=land*stay;r.tinted.value=1;r.lit.value=.5+.5*(1-calm);
   roles[i].position.y=ROW.role[0]+.14*(1-land)
  })
 }
 return {k,owns,draw,view}
}
