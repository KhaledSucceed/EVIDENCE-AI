/* The moving keys print the exact input of the rule branch. No key can
   dispatch a request. Glyphs use the same type cache as the next stop. */
import {T,group,v,geo,uniforms,mix,ease,clamp} from '../optical.mjs';
import {paint,box,disk,tube} from '../../../shapes.mjs';

const ink=[.013,.019,.031],ivory=[.973,.833,.593],gold=[.819,.411,.129],
 steel=[.194,.279,.36],enamel=[.113,.081,.159],rubber=[.062,.054,.081];
// A single merged, tagged draw for the carriage, ribbon guides and each
// key mechanism. Move the bodies in the vertex shader. This also works
// when the same camera stop is reached in reverse.
function carriage(parent){
 const mock=new T.Group();
 const p=[],n=[],c=[],f=[],slot=[],type=[];
 let at=-1;
 function cast(m,tint,kind=0){
   m.updateMatrixWorld(true);
   const g=m.geometry,xyz=g.attributes.position,norm=g.attributes.normal,index=g.index;
   const a=v(),b=v(),offset=p.length/3;
   for(let j=0;j<xyz.count;j++){
     a.fromBufferAttribute(xyz,j).applyMatrix4(m.matrixWorld);
     b.fromBufferAttribute(norm,j).transformDirection(m.matrixWorld);
     p.push(a.x,a.y,a.z);n.push(b.x,b.y,b.z);c.push(...tint);slot.push(at);type.push(kind)
   }
   if(index)for(let j=0;j<index.count;j++)f.push(offset+index.getX(j));
   else for(let j=0;j<xyz.count;j++)f.push(offset+j);
   mock.remove(m)
 }
 const block=(x,y,z,w,h,d,r,color,kind)=>cast(box(mock,null,x,y,z,w,h,d,r),color,kind);
 const shaft=(x,y,z,r,len,col,axis='x',segments=20)=>cast(disk(mock,null,x,y,z,r,len,axis,segments),col);
 // Hinged bed, escapement, roller and paper retainers.
 block(0,-.11,-.69,5.88,3.96,.261,.126,enamel);
 block(0,-.11,-.526,5.69,3.764,.128,.063,gold);
 block(0,-.11,-.443,5.607,3.675,.122,.058,rubber);
 block(0,.151,-.344,5.39,2.847,.093,.046,ink);
 shaft(0,.811,-.214,.214,6.032,rubber);
 shaft(0,.578,-.029,.046,5.8,gold);
 shaft(0,1.69,-.394,.165,5.975,steel);
 shaft(0,1.752,-.22,.026,5.768,gold);
 for(let i=-30;i<=30;i++){
   block(i*.086,.569,.015,.019,i%5?.071:.14,.021,0,i%5?steel:ivory)
 }
 for(let s of [-1,1]){
   const x=s*2.728;
   for(let y of [.811,1.692]){
      shaft(x,y,-.225,.279,.147,steel);
      shaft(x+s*.08,y,-.225,.245,.062,gold);
      shaft(x+s*.255,y,-.225,.139,.484,steel);
      shaft(x+s*.411,y,-.225,.266,.165,enamel);
      for(let i=0;i<5;i++)shaft(x+s*(.342+.034*i),y,-.225,.273,.016,i%4?steel:gold)
   }
   block(x,-.625,-.311,.184,2.271,.237,.067,steel);
   block(s*2.649,1.17,-.113,.114,1.022,.168,.047,gold);
   for(let j=0;j<3;j++){
      const y=.05-.768*j;
      shaft(x,y,-.146,.078,.142,gold,'z',14);
      block(x,y,-.064,.09,.019,.01,0,rubber)
   }
   for(let i=0;i<17;i++){
     const y=.203-i*.101;
     block(s*2.865,y,-.238,.166,.03,.124,0,i%5?steel:gold)
   }
   cast(tube(mock,null,[[2.645*s,1.641,-.128],[s*2.19,1.62,.239],[s*2.115,.89,.224],[s*2.179,.644,.129]],.027),gold)
 }
 for(at=0;at<9;at++){
   // Kind 1 moves, 2 is the porcelain face, 3 is the scored metal rim.
   block(0,0,-.184,1.628,.679,.69,.081,steel,1);
   block(0,0,.104,1.591,.665,.179,.081,gold,3);
   block(0,0,.208,1.519,.594,.095,.047,ivory,2);
   for(const s of [-1,1]){
      block(.718*s,0,-.17,.045,.42,.661,0,rubber,1);
      block(.745*s,0,-.181,.022,.074,.592,0,gold,1);
      block(s*.674,-.277,.254,.036,.013,.012,0,ink,1)
   }
 }
 const buffer=new T.BufferGeometry();
 for(const [name,size,list] of [['position',3,p],['normal',3,n],['coating',3,c],['part',1,type],['slot',1,slot]])buffer.setAttribute(name,new T.Float32BufferAttribute(list,size));
 buffer.setIndex(f);
 const key=Array.from({length:9},()=>new T.Vector4());
 const u=uniforms({keys:key,exposure:1,angle:0,lamp:1});
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:true,
  vertexShader:`
   attribute vec3 coating;attribute float slot,part;
   uniform vec4 keys[9];
   varying vec3 pigment,n,view,local;varying float kind,lit;varying vec2 uv1a;
   void main(){
     vec3 q=position;kind=part;lit=0.;local=position;uv1a=uv;
     if(slot>=0.){
       vec4 pose=keys[int(slot+.5)];
       if(pose.w<0.){gl_Position=vec4(-2.,-2.,0.,1.);return;}
       q.xyz+=pose.xyz;lit=pose.w;
     }
     vec4 pt=modelViewMatrix*vec4(q,1.);
     pigment=coating;n=normalMatrix*normal;view=-pt.xyz;
     gl_Position=projectionMatrix*pt;
   }`,
  fragmentShader:`
   uniform float exposure,angle,lamp;
   varying vec3 pigment,n,view,local;varying float kind,lit;
   void main(){
     vec3 N=normalize(n),V=normalize(view),R=reflect(-V,N);
     vec3 L=normalize(vec3(-.51,.721,.619));
     vec3 base=pigment;
     float gloss=pow(max(0.,dot(R,L)),18.);
     float bar=pow(abs(cos(4.5*R.x+2.*R.y+.27*angle)),34.);
     float rim=pow(max(0.,1.-abs(dot(V,N))),2.);
     float scratch=.018*sin(2300.*local.x+local.y*31.);
     float paper=1.-step(.5,abs(kind-2.));
     float copper=step(2.5,kind);
     float warn=step(1.5,lit);
     float selected=mod(floor(lit+.5),2.);
     if(paper>.5){
       base=mix(vec3(.737,.695,.608),vec3(.98,.75,.38),selected);
       base=mix(base,vec3(1.,.384,.246)+.117*selected,warn);
     }
     if(copper>.5&&warn>.5)base=vec3(1.,.19,.115);
     float l=.48+.49*max(0.,dot(N,L))+.31*rim+.13*selected;
     vec3 result=base*l+scratch*base+(.49*gloss+.26*bar)*(1.-.82*paper)*(.45+.9*base);
     if(kind<.5)result*=.71+.21*sin(local.y*3.+.4*angle);
     gl_FragColor=vec4(result*lamp,exposure);
   }`});
 const mesh=geo(parent,buffer,m);mesh.name='Rule branch · type bed';mesh.frustumCulled=false;mesh.renderOrder=1;
 return {u,m,key}
}

function receipt(parent){
 const W=1024,H=256,texture=paint(W,H,()=>{},false);
 const g=texture.image.getContext('2d');
 const sheet=new T.PlaneGeometry(5.14,1.174,10,36);
 const pos=sheet.attributes.position;
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),a=pos.getY(i)/1.174+.5,y=.647+a*1.121;
   const z=.043+.078*Math.sin(a*3.71)-.261*ease(.712,1,a);
   pos.setXYZ(i,x,y,z)
 }
 sheet.computeVertexNormals();
 const mat=new T.MeshBasicMaterial({transparent:true,map:texture,fog:false,toneMapped:false,depthWrite:false});
 const roll=geo(parent,sheet,mat);
 roll.renderOrder=3;
 let last='';
 return (text,opacity)=>{
   roll.visible=opacity>.01;mat.opacity=opacity;
   if(text===last)return;
   last=text;
   const light=g.createLinearGradient(0,0,0,H);
   for(const [u,k]of [[0,'#6f634e'],[.14,'#c5b8a5'],[.39,'#fcf1da'],[.74,'#f6e5c8'],[1,'#b3a087']])light.addColorStop(u,k);
   g.fillStyle=light;g.fillRect(0,0,W,H);
   g.fillStyle='#3d3023';
   for(let y=10;y<252;y+=25)for(let x of [14,997])g.fillRect(x,y,13,11);
   g.fillStyle='#583512';
   g.textAlign='center';g.textBaseline='middle';
   g.font='600 42px "Segoe UI",sans-serif';g.fillText('Rule input',W/2,74);
   g.fillStyle='#251c29';
   const words=text.split(' ');
   const cut=text.length>34?Math.floor(words.length/2):-1;
   const lines=cut>0?[words.slice(0,cut).join(' '),words.slice(cut).join(' ')]:[text];
   g.font=lines.length>1?'bold 49px Georgia,serif':'bold 64px Georgia,serif';
   for(let i=0;i<lines.length;i++){
     const row=lines[i];
     g.fillText(row.length>34?row.slice(0,32)+'…':row,512,lines.length>1?136+i*55:162,782)
   }
   texture.needsUpdate=true
 }
}

export function press(parent){
 const rack=group(parent),{u,key,m}=carriage(rack),print=receipt(rack);
 rack.visible=false;
 let code='';
 const rise=new Float32Array(key.length);
 function draw(ctx,q,index,alpha,drawWord,hit){
   rack.visible=true;
   const {p,t,settings:s,dt,motion}=ctx;
   const list=q.tokens,count=Math.min(list.length,9);
   const start=Math.min(list.length-count,Math.max(index-4,0));
   const lines=Math.ceil(count/3);
   const activeId=list.join(' ')+start;
   const still=!motion||Math.abs(p-19)>.161||activeId!==code;
   code=activeId;
   const fade=alpha*(1-ease(.16,.322,Math.abs(p-19)));
   print(q.canonical??'',fade);
   m.depthWrite=fade>.84;
   u.exposure.value=fade;u.angle.value=t*.319+p;
   u.lamp.value=.82+.18*s.light;
   const selected=[];
   for(let i=0;i<key.length;i++){
     if(i>=count){key[i].set(0,0,0,-1);continue}
     const idx=start+i,word=list[idx],picked=idx===index;
     const blocked=q.decision.blocking_words.includes(word);
     const row=Math.floor(i/3),width=Math.min(count-3*row,3);
     const x=(i%3-(width-1)/2)*1.754;
     const y=-.493+(lines-1)*.374-row*.748;
     const target=picked?1:0;
     rise[i]=still?target:mix(rise[i],target,1-Math.exp(-Math.min(.15,Math.max(0,dt||0))*27));
     const z=.156*rise[i]-.111-.113*(1-fade);
     key[i].set(x,y,z,Number(picked)+2*Number(blocked));
     const anchor=v(x,y,z+.275);
     const show=word.length<12?word:word.slice(0,10)+'…';
     drawWord(show,anchor,1.336,.419,ink);
     const face=[v(x-.845,y-.363,z+.255),v(x+.845,y-.363,z+.255),
                  v(x+.845,y+.363,z+.255),v(x-.845,y+.363,z+.255)];
      hit(anchor,.382,'mToken',idx,'Token '+(idx+1)+' · '+word,face);
     selected.push({index:idx,word,blocked,selected:picked})
   }
   ctx.typeBed={start,count,total:list.length,keys:selected,canonical:q.canonical,
     rule:q.decision.rule_label,motor_output:q.motor_output};
 }
 return {draw,hide(){rack.visible=false}}
}
