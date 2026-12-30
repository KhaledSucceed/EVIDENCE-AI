/* Camera-space instruments. Real values set the length of a tube, the height
   of a pin and the thickness of a strand. Curvature is for viewing only. */
import {T,v,group,geo,aqua,copper,white,ink,halos,fibres,lenses} from './optical.mjs';
import {metal} from '../../shapes.mjs';
const sea='#99f1d5',sand='#ffd18f',chalk='#f4f6e9',quiet='#bad5d6',scar='#ffad8b';
const main=0x76ddca,ore=0xea9956;
const clamp01=n=>Math.min(1,Math.max(0,n));
const fmt=(n,k=2)=>n.toFixed(k);
function color(role){return ['avoid','neg','negator'].includes(role)?sand:role==='neutral'?quiet:sea}
function lettering(g,s,x,y,px,width,col=chalk,align='left',face='DM',wt=500){
 g.save();g.fillStyle=col;g.textAlign=align;g.textBaseline='middle';
 if(/[؀-ۿ]/u.test(s)){g.direction='rtl';face='Tahoma'}
 g.font=wt+' '+px+'px '+face+', sans-serif';
 const measured=g.measureText(String(s)).width;
 if(measured>width)g.font=wt+' '+Math.max(10,Math.floor(px*width/measured))+'px '+face+', sans-serif';
 g.fillText(String(s),x,y,width);g.restore()
}
function stroke(g,pts,line,col){
 g.beginPath();g.lineWidth=line;g.strokeStyle=col;
 pts.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.stroke()
}
function grid(g,w,h){
 g.clearRect(0,0,w,h);
 const shade=g.createLinearGradient(0,0,w,0);
 shade.addColorStop(0,'#051419');shade.addColorStop(.21,'#13343a');shade.addColorStop(.73,'#0c222b');shade.addColorStop(.94,'#193336');shade.addColorStop(1,'#071318');
 g.fillStyle=shade;g.fillRect(0,0,w,h);
 stroke(g,[[0,0],[w,0]],5,'#79b8b1a3');stroke(g,[[0,h],[w,h]],4,'#94d6cd55');
 for(let side of [10,w-20]){
  for(let y=12;y<h;y+=22){g.fillStyle='#9dd4d655';g.fillRect(side,y,10,8)}
 }
}
// A ruled surface, with real depth even when seen edge-on. Re-use the canvas texture
// across camera frames. Uploaded once when a measured selection changes.
function media(parent){
 const slots=[];
 let n=0;
 const queue=(key,x,y,z,w,h,paint,{arc=.18,twist=0,clear=false,rot=0,pixels=1152}={})=>{
  let item=slots[n++];
  if(!item){
   const c=document.createElement('canvas'),map=new T.CanvasTexture(c);
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false,fog:false,transparent:true,depthWrite:true,alphaTest:.04});
   mat.forceSinglePass=true;
   const sheet=geo(parent,new T.PlaneGeometry(1,1,56,4),mat);
   slots[n-1]=item={sheet,c,map,mat,stamp:null}
  }
  const {sheet,c,map,mat}=item;
  sheet.visible=true;sheet.position.set(x,y,z);sheet.rotation.set(0,0,rot);
  if(item.stamp!==key){
   item.stamp=key;
   const H=Math.round(h/w*pixels);
   if(c.width!==pixels||c.height!==H){
    if(c.width!==300||c.height!==150)map.dispose();
    c.width=pixels;c.height=H
   }
   const ctx=c.getContext('2d');
   if(clear)ctx.clearRect(0,0,c.width,H);else grid(ctx,c.width,H);
   paint(ctx,c.width,H);map.needsUpdate=true;
   const {position,uv}=sheet.geometry.attributes;
   for(let p=0;p<position.count;p++){
    const u=uv.getX(p)-.5,v=uv.getY(p)-.5;
    const lift=arc*(.78-5.34*u*u)+twist*Math.sin(u*4)*v;
    position.setXYZ(p,u*w,v*h+Math.sin(u*4.1)*twist*.13,lift)
   }
   position.needsUpdate=true;
   sheet.geometry.computeBoundingSphere()
  }
  return item
 };
 return {one:queue,begin(){n=0},finish(){for(let i=n;i<slots.length;i++)slots[i].sheet.visible=false}}
}
export function loom61(root){
 const press=group(root),holder=group(press),output=media(holder);
 const tubes=group(holder),steel=metal(0x316061,.69,.29),copperM=metal(0xbd7032,.8,.26);
 for(const mat of [steel,copperM]){
   mat.fog=false;
   mat.emissive.copy(mat.color);mat.emissiveIntensity=.28
 }
 const railBodies=[];
 for(let i=0;i<3;i++){
  const assembly=group(tubes);
  const tube=geo(assembly,new T.CylinderGeometry(.074,.074,3.98,32),new T.MeshPhysicalMaterial({color:0x9ed9d9,fog:false,emissive:0x305056,emissiveIntensity:.42,metalness:.32,roughness:.23,transparent:true,opacity:.27,depthWrite:false}));tube.rotation.z=Math.PI/2;
  const fluid=geo(assembly,new T.CylinderGeometry(.043,.043,1,24),new T.MeshStandardMaterial({color:main,emissive:main,emissiveIntensity:.77,fog:false,metalness:.3,roughness:.24}));fluid.rotation.z=Math.PI/2;
  const head=geo(assembly,new T.SphereGeometry(.055,16,12),copperM);
  for(const x of [-2,2]){
    for(let j=0;j<3;j++){
     const end=geo(assembly,new T.CylinderGeometry(j===1?.107:.088,j===1?.106:.082,j===1?.086:.056,28),j===1?steel:copperM);
     end.rotation.z=Math.PI/2;end.position.x=x+Math.sign(x)*(j-1)*.069
    }
  }
  railBodies.push({assembly,fluid,head})
 }
 const tileGrid=group(holder),pins=new T.InstancedMesh(new T.CylinderGeometry(.105,.105,1,24),steel.clone(),64);
 const rim=new T.InstancedMesh(new T.CylinderGeometry(.107,.107,.036,24),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,fog:false}),64);
 const temp=new T.Object3D();
 pins.frustumCulled=rim.frustumCulled=false;
 // Match the colour attribute layout at shader compilation and at first use.
 // All 64 cell colours come from the selected record before a grid is shown.
 rim.setColorAt(0,new T.Color(0xffffff));
 tileGrid.add(pins,rim);
 const dots=lenses(holder,80),bands=fibres(holder,176,26),glow=halos(holder,39);
 const zero=v();
 function bead(p,col,r=.052,hot=false){
  dots.lens(p,r,col,hot?1:.8,hot?1:.4);
  if(hot)glow.halo(p,r*6.5,col,.36)
 }
 function wire(a,b,col=aqua,w=.012,alpha=.87,bow=zero,speed=.0){bands.arc(a,b,bow,col,w,alpha,speed,0)}
 let previous,emerge=0;
 const draw=(ctx,z)=>{
   press.visible=!!z;
   if(!z)return;
   const {t,settings,camera,focus,frustum,p,compact,pick}=ctx,shift=p-Math.round(p),tag=`${z.unit}/${z.choice}/${z.query??0}`;
   if(previous!==tag){previous=tag;emerge=ctx.motion?1:0}
   emerge=ctx.motion?emerge*Math.exp(-ctx.dt*9.5):0;
   press.position.copy(focus);press.quaternion.copy(camera.quaternion);
   const scale=frustum*(compact?Math.min(.89,.515*ctx.height/ctx.width):.469)/5;
   press.scale.setScalar(scale);
   // A presentation change lifts the entire instrument. No scientific value is tweened.
   holder.rotation.set(.036*Math.sin(.39*t)+.086*shift,.083*Math.cos(.41*t)-shift*.72+emerge*.17,-.014*Math.cos(.43*t+.52*z.unit));
   holder.position.set(shift*.23,.11*emerge,-.24-Math.abs(shift)*.33);
   output.begin();dots.start();bands.start();glow.start();tubes.visible=false;tileGrid.visible=false;
   const card=(k,x,y,w,h,f,opts={},depth=.0)=>output.one(tag+'/'+k,x,y,depth,w,h,f,opts);
   const note=(k,txt,y,w=4.51,col=quiet,h=.296,depth=.03)=>card(k,0,y,w,h,(g,W,H)=>{
    lettering(g,txt,W/2,H/2,H*.73,W*.985,col,'center','DM',500)
   },{arc:.03,clear:true},depth);
   if(z.form==='bands'){
    const len=z.bands.length,ar=!!z.rtl;
    if(ar){
      note('source',z.legend,1.18,4.0,chalk,.44);
      const n=z.bands.length;
      for(const [i,{a,b,tone}] of z.bands.entries()){
        const x=n===1?0:(n*.5-i-.5)*1.106;
        const h=n===1?1.42:1.24;
        card('unit'+i,x,-.15,n===1?3.65:1.032,h,(g,W,H)=>{
          lettering(g,a,W*.5,.36*H,H*.405,.81*W,color(tone),'center','Tahoma',500);
          lettering(g,b,W*.5,.779*H,.148*H,.794*W,color(tone),'center','DM',600);
        },{arc:.1,twist:.048,rot:(i-n/2+.5)*.03,pixels:n===1?960:320},.06);
        const mid=v(x,.46,.18);
        wire(v(.0,.94,.28),mid,tone==='neg'?copper:aqua,.015,.82,v(x*.12,.17,.16),.32);
        bead(mid,tone==='neg'?copper:aqua,.054)
      }
      note('result',n===1?'One vocabulary entry':'Four model inputs · one surface word',-1.12,4.25)
    }else{
      const height=len>2?.68:.794,y0=(len-1)*(height+.233)/2;
      for(let i=0;i<len;i++){
       const {a,b,tone}=z.bands[i],y=y0-i*(height+.233),shade=color(tone),sign=i%2?1:-1;
       card('unit'+i,.04*sign,y,4.15,height,(g,W,H)=>{
        g.fillStyle=shade;g.fillRect(43,H*.28,5,H*.44);
        lettering(g,b,81,H*.5,H*.237,W*.416,shade,'left','DM',550);
        lettering(g,a,W-68,H*.485,H*.445,W*.485,chalk,'right','DM',500)
       },{arc:.249,twist:.145*sign,rot:.024*sign},.024*i);
       const n1=v(-2.08+.06*sign,y,-.11),n2=v(2.08+.06*sign,y,-.11),col=tone==='neg'?copper:tone==='neutral'?white:aqua;
       for(const n of [n1,n2]){bead(n,col,.059);wire(n,v(Math.sign(n.x)*2.36,0,-.55),col,.012,.69,v(Math.sign(n.x)*.07,0,.062),.45)}
      }
      note('result',z.legend,-y0-height*.5-.33,4.36,quiet)
    }
   }else if(z.form==='rates'){
     tubes.visible=true;
     const n=z.stats.length,top=.5*(n-1)*.955;
     for(const [index,rail] of railBodies.entries()){
       rail.assembly.visible=index<n;if(index>=n)continue;
       const [name,value,total,reading]=z.stats[index],active=index===z.sel,col=active?copper:aqua;
       const frac=clamp01(value/total),y=top-index*.955-.105;
       const pos=(frac-.5)*3.93,len=frac*3.93;
       rail.assembly.position.set(0,y,.176);
       rail.fluid.material.color.setHex(active?ore:main);rail.fluid.material.emissive.setHex(active?ore:main);
       rail.fluid.scale.y=Math.max(.0001,len);rail.fluid.position.x=(pos-1.965)/2;
       rail.head.position.x=pos;
       wire(v(-1.965,y+.062,.204),v(1.965,y+.062,.204),white,.006,.57);
       wire(v(-1.965,y-.065,.204),v(1.965,y-.065,.204),white,.004,.32);
       bead(v(pos,y,.186),col,.088,active);
       for(let k=0;k<=20;k++){
        const x=(k/20-.5)*3.93;
        wire(v(x,y-.113,.026),v(x,y-(k%5?.162:.208),.026),col,.008,k%5?.62:.91)
       }
       card('scale'+index,0,y+.336,4.01,.356,(g,W,H)=>{
        lettering(g,name,0,H*.49,.72*H,W*.659,active?sand:chalk);
        lettering(g,reading,W,H*.49,.76*H,W*.32,active?sand:sea,'right','DM',550)
       },{arc:.075,clear:true});
       if(z.unit!==13)pick(holder,v(pos,y,.18),.29,'talk',index,name)
     }
     note('result',z.legend,-top-.71)
   }else if(z.form==='attention'){
      const n=z.tokens.length,src=v(0,-.82,.34);
      for(let i=0;i<n;i++){
       const frac=i/(n-1)-.5,x=3.85*frac;
       const weight=z.weights[i],col=i===z.hot?copper:aqua;
       const y=i%2===0?1.37:.708;
       const point=v(x,y-.292,.06-.09*Math.cos(5*frac));
       wire(src,point,col,.006+weight*.142,i===z.hot?.99:.51,v(frac*.81,-.26,.482),.59);
       bead(point,col,.033+.078*weight,i===z.hot);
       const active=i===z.query,hot=i===z.hot;
       // Stagger the measured terms across two levels. Each label is also
       // a real pick target. No rounding of a nonzero weight to a false zero.
       card('token'+i,x,y,.855,.508,(g,W,H)=>{
         g.fillStyle=active?'#b4f5e6':'#061b23';g.fillRect(0,0,W,H);
         if(!active){g.fillStyle=hot?sand:'#3a757b';g.fillRect(0,H*.97,W,H*.03)}
         lettering(g,z.tokens[i],.5*W,H*.285,H*.395,W*.925,active?'#052b2c':hot?sand:chalk,'center','DM',600);
         const number=weight>0&&weight<.0005?'<0.05%':fmt(weight*100,1)+'%';
         lettering(g,number,.5*W,H*.736,.323*H,W*.91,active?'#053833':hot?sand:sea,'center')
       },{arc:.087,clear:true,pixels:280},.064);
       pick(holder,v(x,y,.156),.273,'query61',i,'Query '+(i+1)+' · '+z.tokens[i])
      }
      bead(src,white,.12,true);
      note('result',z.legend,-1.57,4.575,chalk,.303);
      note('src','Query '+(z.query+1)+'   /   '+z.tokens[z.query],-1.15,2.65,sea,.327,.374)
   }
   else if(z.form==='history'){
     const n=z.series.length,top=Math.max(...z.series.flatMap(r=>r.slice(1,3)));
     const value=(i,slot)=>v(3.93*(i/(n-1)-.5),-1.1+2.21*z.series[i][slot]/top,slot===1?.115:-.055);
     for(let j=0;j<=4;j++)wire(v(-2.01,-1.1+j*.55,-.159),v(2.01,-1.1+j*.55,-.159),white,.0045,.23);
     const a=value(z.focus,1).x;
     wire(v(a,-1.18,.0),v(a,1.23,.0),white,.006,.9);
     for(const slot of [1,2]){
      const col=slot===1?aqua:copper;
      for(let m=1;m<n;m++)wire(value(m-1,slot),value(m,slot),col,.018,m<=z.focus?.98:.53);
      bead(value(z.focus,slot),col,.07,true)
     }
     card('lesson',0,1.46,4.21,.36,(g,W,H)=>{
       lettering(g,'Training · '+fmt(z.series[z.focus][1],3),0,H*.5,H*.675,W*.47,sea);
       lettering(g,'Validation · '+fmt(z.series[z.focus][2],3),W,H*.5,H*.675,W*.49,sand,'right');
     },{arc:.04,clear:true});
     card('epochs',0,-1.389,4.17,.33,(g,W,H)=>{
       lettering(g,'01',4,H*.5,H*.57,W*.15,quiet);
       lettering(g,'Epoch '+(z.focus+1)+' / '+n,W*.5,H*.5,H*.7,W*.57,chalk,'center');
       lettering(g,n,W-4,H*.5,H*.57,W*.15,quiet,'right')
     },{arc:.04,clear:true})
   }else if(z.form==='tiles'){
     tileGrid.visible=true;
     tileGrid.position.set(-.58,-.12,-.22);tileGrid.scale.setScalar(.89);
     tileGrid.rotation.set(.519,.059,-.269);
     for(let i=0;i<64;i++){
       const val=z.scores[i],high=val>=z.threshold,pos=i===z.highlight;
       const h=.045+val*.89;
       temp.position.set((i%8-3.5)*.342,(3.5-(i>>3))*.342,h/2);
       temp.rotation.set(Math.PI/2,0,0);temp.scale.set(1,h,1);temp.updateMatrix();
       pins.setMatrixAt(i,temp.matrix);
       temp.position.z=h+.018;temp.scale.y=1;temp.updateMatrix();rim.setMatrixAt(i,temp.matrix);
       rim.setColorAt(i,new T.Color(pos?0xfffffa:high?0xffbe65:0x5b9895));
     }
     pins.instanceMatrix.needsUpdate=rim.instanceMatrix.needsUpdate=rim.instanceColor.needsUpdate=true;
     card('tile',1.474,.45,1.33,1.2,(g,W,H)=>{
       const format=z.highlight<0?String(z.scores.filter(s=>s>=z.threshold).length):fmt(z.scores[z.highlight],4);
       lettering(g,format,W*.5,H*.34,H*.39,W*.97,sand,'center','Instrument',400);
       lettering(g,z.highlight<0?'FLAGGED':'SCORE',W*.5,H*.641,H*.132,W*.9,quiet,'center');
       lettering(g,z.highlight<0?'≥ '+z.threshold:'R'+(1+(z.highlight>>3))+' · C'+(z.highlight%8+1),W*.5,H*.892,H*.19,W*.93,chalk,'center')
     },{clear:true,arc:.015,pixels:450},.3);
     note('result','Amber ≥ '+z.threshold+'   /   8 × 8 scores',-1.53,3.85,quiet)
   }else if(z.form==='corpus'){
      const rows=Math.ceil(z.tokens.length/3);
      for(let i=0;i<rows;i++){
       const y=(.5*(rows-1)-i)*.91;
       card('ordered'+i,0,y,4.46,.806,(g,W,H)=>{
        z.tokens.slice(i*3,i*3+3).forEach(([word,pred,gold],j)=>{
          const left=W*(j/3),x=left+W/6;
          if(j)stroke(g,[[left,H*.18],[left,H*.82]],1,'#def8e855');
          lettering(g,word,x,H*.319,H*.358,W*.278,chalk,'center');
          lettering(g,pred===gold?pred:pred+' ≠ '+gold,x,H*.724,H*.251,W*.294,pred===gold?sea:sand,'center')
        })
       },{arc:.186,twist:.098,rot:-.018+i*.016})
      }
      note('result',z.legend,-1.608,4.358,quiet)
   }
   // One reusable pool. No growing set of geometries or textures as the presenter goes back.
   output.finish();dots.draw(t,1,settings.light);bands.draw(t,1,t*.21*settings.path+p*.9,false,settings.light);glow.show(1)
 };
 return draw
}
