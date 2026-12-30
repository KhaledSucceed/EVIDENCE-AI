// Engineering exhibit, no device access. Illustrative mounting and scale.
// The production firmware, camera adapter and interlock live outside this view.
import {signalRail} from './signal-rail.mjs';
import {T,group,v,mix,clamp,ease,geo} from './optical.mjs';
import {box,disk,ring,metal,solid,join,tag,tube} from '../../shapes.mjs';


function boards(root){
 const silver=metal(0xacbbbf,.32,.77),dark=metal(0x0d1b24,.35,.51),ceramic=metal(0x272c35,.62,.26);
 const green=metal(0x096951,.52,.46),blue=metal(0x1663ad,.52,.3),gold=metal(0xffb457,.37,.74),white=metal(0xe2ece1,.6,.27);
 const pi=group(root),esp=group(root);
 function chip(parent,x,z,w,d,h=.065,finish=ceramic){
   box(parent,finish,x,.037+h/2,z,w,h,d,.007)
 }
 function pin(parent,x,z){
   box(parent,gold,x,.155,z,.015,.249,.015)
 }
 function print(p,text,x,y,z,w,h){
   const word=tag(p,text,x,y,z,w,h,'#defaef',null,56,'600 66px monospace');word.rotation.x=-Math.PI/2;
 }
 function socket(p,x,z,w,h,d,plastic){
   box(p,silver,x,h/2+.04,z,w,h,d,.016);
   box(p,dark,x+w/2+.001,h/2+.04,z,.004,h-.042,d-.028);
   for(let i of [1,3])box(p,plastic,x+w/2+.005,.04+i*h/4,z,.006,.044,d-.052)
 }
 function mount(p,x,z){
   disk(p,gold,x,.04,z,.051,.008,'y',24);
   disk(p,dark,x,.047,z,.031,.008,'y',24)
 }
 box(pi,green,0,0,0,1.97,.078,1.29,.028);
 for(let x of [-.88,.48])for(let z of [-.549,.554])mount(pi,x,z);
 // Gold header and empty sockets, never a wiring diagram.
 chip(pi,-.2,-.527,1.18,.126,.075,dark);
 for(let n=0;n<20;n++)for(let z of [-.557,-.497])pin(pi,-.758+.059*n,z);
 chip(pi,-.472,-.121,.353,.367,.061,silver);
 chip(pi,-.482,-.115,.328,.338,.072);
 chip(pi,-.031,.144,.29,.297);chip(pi,.32,-.254,.18,.188);
 chip(pi,-.787,-.27,.203,.227,.062,silver);
 for(const [x,w] of [[-.8,.171],[-.477,.166],[-.167,.166]]){
   chip(pi,x,.602,w,.156,.115,silver);chip(pi,x,.672,w-.042,.032,.085,dark)
 }
 for(let i=0;i<7;i++)for(const z of [-.358,.099]){
   chip(pi,-.38+.061*i,z,.036,.022,.022,i%2?white:silver)
 }
 for(let i=0;i<7;i++){
   const x=-.241+i*.041;
   box(pi,gold,x,.04,-.27,.004,.002,.17);
   box(pi,gold,.24+i*.035,.041,.22,.003,.003,.24)
 }
 for(const [x,z] of [[-.12,-.152],[-.696,.193],[-.322,.211],[.374,.344],[.29,.456]])chip(pi,x,z,.104,.102,.07);
 socket(pi,.865,-.416,.38,.377,.324,dark);socket(pi,.865,-.01,.38,.377,.324,blue);
 socket(pi,.85,.424,.482,.315,.38,dark);
 chip(pi,.176,.441,.099,.32,.137,white);chip(pi,.177,.472,.105,.241,.152,dark);
 print(pi,'HOST   /   Pi 4',-.549,.046,.374,.56,.105);
 print(pi,'CPU',-.486,.114,-.126,.201,.066);
 box(esp,dark,0,0,0,1.34,.076,.681,.026);
 for(let i=0;i<15;i++)for(const z of [-.278,.278]){
    mount(esp,-.565+i*.081,z);box(esp,gold,-.565+i*.081,-.096,z,.018,.267,.018)
 }
 chip(esp,-.237,.01,.551,.434,.068,silver);
 chip(esp,.217,.01,.147,.15);chip(esp,.575,0,.259,.191,.111,silver);
 chip(esp,.675,0,.061,.146,.071,dark);
 for(const z of [-.162,.162]){chip(esp,.463,z,.127,.092,.043,silver);chip(esp,.462,z,.055,.05,.065)}
 for(let n=0;n<7;n++){
    box(esp,gold,-.597,.047,-.191+n*.056,.103,.012,.011);
    if(n<6)box(esp,gold,-.597+(n%2?-.047:.047),.048,-.163+n*.056,.011,.012,.066)
 }
 print(esp,'ESP32',-.24,.113,0,.383,.11);
 join(pi);join(esp);
 const guides=group(root);
 for(const side of [-1,1])for(const sign of [-1,1]){
   const m=solid(side===1?0xeeb56c:0x8bf5dd,{transparent:true,depthWrite:false,opacity:.59});
   disk(guides,m,side*.518,.48,sign*.281,.003,.981,'y',6);
   ring(guides,m,side*.518,.982,sign*.281,.033,.005,'y',18)
 }
 return {pi,esp,guides}
}
// Render in the existing canvas. The story track is frozen and resumes at
// exactly the same p after the native dialog returns focus to the visitor.
export function station(parent){
 const root=group(parent);root.visible=false;

 const parts=boards(root);
 let last=null,rail=null;
 return {root,reset(){last=null;rail?.close();root.visible=false},pose(ctl,camera,width,height,dt){
   const {w,h,x,y}=ctl.box;
   const now=ctl.mode,board=now===2,lens=now===1,track=now===3;
   const poses=[[.07,.12,0,7.95,6.36,-.77,.326],[0,.296,2.1,4.27,3.71,1,.193],[-.04,1.68,.025,6.61,5.19,-.42,.454],[0,1.24,0,9.7,6.56,-.688,.171]];
   const aim=poses[now],blend=last&&ctl.motion?1-Math.exp(-dt*9.7):1;
   const value=aim.map((v,i)=>mix(last?.[i]??v,v,blend));last=value;
   let [a,b,c,d,span,yaw,el]=value;
   const target=v(a,b,c);
   yaw+=ctl.orbit*Math.PI/180;el+=ctl.height*Math.PI/180;
   camera.position.set(Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el)).multiplyScalar(d).add(target);
   camera.lookAt(target);
   span*=Math.max(1,w/h*(lens?.694:board?.904:track?.968:.83))*width/w;
   camera.fov=2*Math.atan(span*height/(2*d*width))*180/Math.PI;
   camera.aspect=width/height;
   camera.setViewOffset(width,height,width/2-x-w/2,height/2-y-h/2,width,height);
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   const k=ctl.lift/100;
   const pod=parts.pi;
   const ext=parts.esp;
   pod.visible=ext.visible=parts.guides.visible=board;
   pod.position.set(.198*k,1.318+.55*k,-.40*k);
   ext.position.set(-.29*k,1.58+1.29*k,.215*k);
   pod.rotation.set(.24+.129*k,.08+.14*k,.026);
   ext.rotation.set(.49+.176*k,-.23,.02);
   parts.guides.position.set(0,.957,0);
   parts.guides.scale.y=.34+.51*k;
   root.visible=true;

   const pins=[];
   const marker=(id,pt)=>{
     const screen=pt.project(camera);pins.push([id,Math.round((screen.x*.5+.5)*width-x),Math.round((.5-screen.y*.5)*height-y)])
   };
   let reading;
   if(track){rail??=signalRail(root);reading=rail.draw(ctl,yaw,el,dt,marker)}
   else rail?.close();
   if(board){marker('Host',pod.position.clone().add(v(.9,.175,.37)));marker('ESP32',ext.position.clone().add(v(.554,.103,.026)))}
   else if(lens)marker('Objective',v(0,.75,1.85+1.38*k));
   else if(!track){marker('Optics',v(0,.37,1.89));marker('Electronics',v(-.18,.986,-.4))}
   return {mode:now,pins,path:reading?.path,settled:(reading?.done??true)&&aim.every((v,i)=>Math.abs(v-value[i])<.0001)}
 }}
}
