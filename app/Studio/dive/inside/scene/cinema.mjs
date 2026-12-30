import {T,v,geo,group,rand,TAU,ease,mix,clamp,aqua,copper,ink,flakes,dial,fibres,lenses,halos,uniforms} from './optical.mjs';
import {environment} from './atrium.mjs';
import {station} from './cutaway.mjs';
import {vaultLight,vaultUniforms,gallery} from './vault.mjs';
import {bench} from './bench.mjs';
import {rover,eye as frontElement} from '../../vehicle.mjs';
import {lensPass} from '../../optics.mjs';
import {shots,course} from '../core/route.mjs';
import {atPosition} from '../core/direction.mjs';
import {mechanism,passage,shutterAmount} from './iris.mjs';
import {picture} from './image/picture.mjs';
import {signals,hiddenPosition} from './network/neurons.mjs';
import {elbow,lossCenter} from './network/anatomy.mjs';
import {language} from './language/language.mjs';
import {operator} from './operator.mjs?v=47';
import {checkpoints} from './crossings.mjs';
import {engrave} from './casting.mjs';

// Position, focal target, subject span and sensor shift are one track.
// In particular 9–17 share a physical network. We fly through it twice.
// The start and end share one dry inspection bay and the original rover.
export const still=(n)=>n<1.61||n>32.85;
function openingRing(craft,camera){
 const matrix=new T.Matrix4(),point=v(),shape=[];
 const rim=Array.from({length:80},(_,i)=>{
   const theta=2*Math.PI*i/80;
   return v(frontElement[0]+.444*Math.cos(theta),frontElement[1]+.444*Math.sin(theta),frontElement[2]+.037)
 });
 return (p,width,height)=>{
    if(p<=.173||p>=.726)return '';
    craft.updateWorldMatrix(true,false);
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(craft.matrixWorld);
    const closing=ease(.173,.432,p);
    for(let i=0;i<rim.length;i++){
       point.copy(rim[i]).applyMatrix4(matrix);
       if(!(point.z>0&&point.z<1))return '';
       const a=2*Math.PI*i/rim.length;
       const radius=Math.hypot(width,height)*.53*(1-closing);
       const x=width*(.5+point.x*.5*closing)+Math.cos(a)*radius;
       const y=height*(.5-point.y*.5*closing)-Math.sin(a)*radius;
       shape[i]=x.toFixed(1)+'px '+y.toFixed(1)+'px'
    }
    return 'polygon('+shape.join(',')+')'
 }
}
function tangent(a,b,c,k){
 const h=b[0]-a[0],g=c[0]-b[0];
 if(!h||!g)return 0;
 const up=(b[k]-a[k])/h,down=(c[k]-b[k])/g;
 if(up*down<=0)return 0;
 return 3*(g+h)/((2*g+h)/up+(g+2*h)/down)
}
function cameraScore(){
 // A path depends on the inspected sample, geometry and lens setting.
 // Preserve the real anchors. Calculate the two sides of the return just
 // once for each selection, even when traversing a join backwards.
 let signature='',entry,exit;
 return function travel(p,o,s,compact,width){
 const key=[width,o.x,o.y,o.unit,o.input,o.out,o.blue,s.spread,s.optic,o.index].join('/');
 if(signature!==key){
   signature=key;
 const x=(o.x-159.5)*.021,y=(89.5-o.y)*.021;
 const h=width?hiddenPosition(Math.min(o.unit,width-1),width,s.spread):v(),z=-46+h.z;
 const sx=2.89*s.spread;
 const places=[
  // pos  target x/y/z      azimuth, elevation, radius, full width, optical centre x/y, roll
  // Approach the lens across the dry inspection bench.
  [0,0,.32,1.853+.72*s.optic,.874,.231,3.882,3.442,.702,.464,-.102],
  [.294,0,.32,2.18,.062,.011,1.57,1.83,.531,.492,.003],
  [.461,0,.32,2.06,.014,.005,2.02,2.36,.501,.50,.007],
  [.608,.072,.293,1.472,.265,.136,3.89,4.41,.558,.458,-.061],
  [.781,.094,.16,.65,.591,.283,6.64,7.35,.623,.409,-.041],
  [1,0,.024,.28,.666,.327,7.18,8.51,.697,.446,-.019],
  [1.13,0,.184,.862,.17,.16,5.174,5.31,.677,.451,.019],
  [1.219,0,.312,1.713,.023,.028,2.54,2.824,.675,.472,.009],
  [1.29,0,.32,1.82,.002,0,1.12,1.29,.641,.49,0],
  [1.5,0,.32,1.82,0,0,.343,.465,.695,.5,0],
  [1.64,0,.29,-1.14,0,0,2.94,3.61,.515,.49,0],
  // Orbit a single selected location before separating the measured channels.
  [2,0,0,-11,-.037,.014,10.97,13.54,.687,.445,.004],
  [2.284,x*.63,y*.67,-10.957,-.17,.125,7.11,8.51,.538,.428,-.058],
  [2.515,x,y,-10.922,-.691,.279,4.19,5.36,.499,.392,.012],
  [2.714,x*.612,y*.612,-10.921,-.947,.381,6.52,8.87,.472,.398,.106],
  [3,0,0,-11,-.782,.312,13.03,14.74,.309,.458,.048],
  [3.331,x*.76,y*.76,-10.985,-.523,.286,6.119,7.62,.43,.391,.12],
  [3.542,x-.475,y-.066,-10.59,-.62,.296,3.428,4.72,.513,.391,.058],
  [4,x,y,-9.97,.18,.095,4.11,5.58,.68,.464,.033],
  [4.483,x-.127,y,-9.96,-.49,.34,3.078,4.08,.532,.384,-.104],
  [5,x,y,-9.74,-.38,.28,5.58,7.22,.322,.438,-.063],
  [5.322,x+.394,y,-10.127,-.25,.188,4.614,5.85,.427,.387,-.12],
  [5.536,x+.59,y,-10.076,.028,.206,3.73,4.97,.517,.399,.054],
  [5.766,x*.61,y*.51,-10.73,.29,.514,6.99,8.34,.596,.428,.083],
  [6,0,.414,-10.57,.46,.056,12.34,14.28,.69,.499,-.037],
  [6.284,0,.261,-11.144,.336,.009,9.42,10.96,.564,.42,.034],
  [6.379,0,.197,-13.326,.02,.089,8.44,10.77,.52,.392,.081],
  [6.523,0,(o.blue===0?-.58:.11),-21.57,-.305,.32,7.67,9.776,.493,.392,.103],
  [6.739,0,.112,-21.902,-.408,.271,9.927,12.839,.414,.432,.009],
  [7,0,0,-22,-.19,.24,11.1,13.15,.329,.469,-.011],
  [7.289,0,.015,-25.1,.32,.259,10.3,13.29,.505,.514,.073],
  [7.538,0,0,-31.86,.477,.837,7.11,9.324,.712,.466,.143],
  // Cross the four readings, the chosen wire and the actual hidden unit.
  [8,0,0,-32,.25,1.09,8.39,10.96,.66,.44,0],
  [8.33,-.779,.41,-35.6,.426,.738,9.49,11.92,.546,.419,-.118],
  [8.547,-1.378,.667,-40.88,.408,.474,7.924,10.85,.509,.358,-.104],
  [8.76,-.389,.382,-44.579,.24,.287,10.412,13.424,.57,.395,.024],
  [9,-.06,.10,-46,.21,.16,12.58,16.48,.656,.464,-.027],
  [9.45,(h.x-2.89*s.spread)*.5,(h.y+(1.5-(o.input??0))*1.105)*.52,-45.83,-.441,.235,5.19,6.748,.478,.382,-.127],
  [9.716,h.x-.19,h.y-.062,z,.103,.181,3.47,4.248,.465,.429,-.019],
  [10,h.x,h.y,z,-.176,.1,5.67,7.4,.317,.46,.01],
  [10.487,mix(h.x,elbow.x,.24),mix(h.y,elbow.y,.24),mix(z,-46+elbow.z,.24),.49,.218,3.686,4.818,.476,.367,.116],
  [11,elbow.x,elbow.y,-46+elbow.z,-.43,.244,5.02,6.849,.316,.455,-.031],
  [11.491,(h.x+sx)*.483,(h.y+(1.5-o.out)*1.1)*.49,-45.829,.218,.148,5.374,6.822,.488,.372,-.104],
  [12,2.24,0,-45.72,.198,.173,9.91,11.63,.68,.459,-.035],
  [12.478,3.389,.017,-45.413,.185,.264,5.89,7.992,.517,.391,.079],
  [12.748,3.13,.081,-45.238,-.213,.346,7.918,8.9,.617,.413,.02],
  [13,lossCenter.x,lossCenter.y,-46+lossCenter.z,.43,.27,10.27,11.279,.682,.443,-.068],
  [13.482,(h.x+sx)*.52,h.y*.349,-45.674,-.292,.256,6.67,8.706,.523,.38,.112],
  [14,-.12,.03,-45.572,-.173,.17,10.19,11.74,.314,.452,.034],
  [14.482,.373,.437,-45.18,.793,.231,6.62,8.559,.491,.403,-.096],
  [15,.141,.063,-45.79,.244,.378,9.1,11.097,.678,.449,-.059],
  [15.516,.062,.282,-45.913,-.417,.436,8.892,10.98,.497,.384,.047],
  [16,0,-.08,-46,-.11,.123,10.81,14.39,.673,.459,-.047],
  [16.526,0,-.113,-45.743,-.558,.417,7.17,9.464,.497,.367,-.118],
  [17,0,0,-45.86,-.199,.21,11.84,o.index===5064?11.51:16.27,.311,.471,-.034],
  [17.251,.44,.27,-49.78,-.366,.108,9.417,12.218,.495,.455,-.104],
  [17.524,.059,-.178,-59.86,.281,.094,5.72,7.927,.71,.45,.123],
  [17.781,-.027,-.166,-60.124,-.58,.124,5.86,7.95,.735,.478,.027],
  // Return to the order, its scores and the decision to refuse.
  [18,-.056,-.033,-60.20,-.172,.114,6.925,8.316,.697,.463,.083],
  [18.184,-.392,-.071,-59.87,-.473,.132,3.13,4.048,.637,.461,.176],
  [18.335,-.734,.525,-59.669,-.487,.739,1.38,1.754,.547,.42,.169],
  [18.44,-.743,1.219,-59.88,-.328,.825,1.743,2.18,.523,.421,.146],
  [18.544,-.486,1.564,-60.389,-.066,.576,3.26,4.379,.53,.381,.121],
  [18.684,-.067,.51,-61.317,.116,.333,6.19,8.33,.608,.446,.065],
  [18.86,-.081,.128,-61.79,.194,.104,8.91,11.44,.658,.482,.031],
  [19,0,-.044,-62,.093,.273,10.038,12.33,.673,.441,.015],
  [19.298,-.009,.154,-62.127,.315,.057,9.969,12.384,.525,.352,.085],
  [19.513,0,.144,-63.893,.052,.041,9.53,12.922,.494,.339,.039],
  [19.762,-.18,.07,-68.45,-.227,.308,7.06,9.805,.403,.437,.128],
  [20,0,.07,-70,-.176,.154,10.61,13.08,.316,.467,.019],
  [20.308,.19,-.076,-71.614,-.35,-.129,6.49,8.97,.416,.416,-.092],
  [20.533,.06,-.044,-76.143,-.145,-.037,6.67,8.58,.515,.395,-.136],
  [20.78,.508,-.079,-79.63,-.469,.092,8.24,10.54,.44,.458,-.01],
  [21,0,0,-80,-.36,.23,9.13,11.9,.323,.461,.054],
  [21.5,0,.073,-84.85,-.32,.177,7.65,9.95,.501,.389,.128],
  [22,0,-.03,-88,-.116,-.177,10.77,14.09,.678,.465,-.027],
  [22.459,.062,.227,-92.764,.243,.167,7.46,10.032,.48,.386,-.068],
  [22.73,-.408,.263,-95.04,-.326,.017,8.784,11.12,.395,.435,-.094],
  [23,-.06,.041,-97,-.216,.122,10.58,13.07,.318,.455,.025],
  [23.509,.091,.276,-101.439,.234,.133,7.12,10.435,.506,.387,.13],
  [24,0,.01,-106,.11,.14,10.51,13.53,.671,.453,.024],
  [24.475,1.068,.184,-108.10,-.231,.035,7.57,10.17,.498,.354,-.064],
  [24.724,-.66,.27,-113.01,-.469,.213,8.634,11.355,.598,.418,.08],
  [25,0,.11,-115,-.122,.087,11.1,13.47,.677,.46,.013],
  [25.482,.531,.272,-117.882,.294,-.183,6.959,9.078,.502,.389,.076],
  [26,0,0,-124,.127,.102,11.31,13.31,.674,.47,-.024],
  [26.51,.023,-.108,-131.186,-.157,.148,6.94,9.226,.503,.377,-.098],
  [27,0,0,-132,-.21,.207,10.86,13.12,.324,.476,.032],
  [27.309,.017,-1.191,-132.46,.17,.178,5.64,7.21,.493,.389,.084],
  [27.5,0,-.916,-135.081,.234,-.052,5.684,7.485,.498,.375,.101],
  [28,0,0,-140,.064,.071,10.78,13.096,.678,.459,.023],
  [28.504,-.28,.36,-143.89,-.25,.07,7.426,9.773,.515,.371,.091],
  [29,0,0,-148,-.106,.096,10.84,12.88,.318,.46,-.042],
  [29.514,.017,.163,-155.327,.32,.38,8.38,10.724,.491,.39,-.049],
  [30,.112,.092,-156,.159,.145,10.751,13.83,.685,.464,.03],
  [30.51,.034,.194,-160.68,-.246,.203,8.52,11.48,.496,.389,.097],
  [31,0,0,-164,-.118,.105,10.877,13.44,.324,.455,.019],
  [31.49,.052,-.082,-169.413,.285,.151,6.017,7.897,.521,.376,-.086],
  [32,0,0,-172,.084,.179,9.56,11.63,.688,.457,-.061],
  [32.42,0,.04,-173,.14,.13,7.38,9.97,.705,.456,.058],
  [32.75,0,.03,-179,0,.05,4.06,4.74,.53,.47,-.03],
  // The operator reviews the original instrument.
  [33,.12,.285,1.43,-.57,.18,4.5,5.8,.68,.47,-.054],
  [33.53,0,.214,.124,-1.207,.262,7.651,9.48,.542,.389,.052],
  [34,0,.74,0,-.84,.224,9.52,11.8,.67,.489,.012]
 ];
   entry=places;
   exit=places.slice();
   exit[exit.length-4]=[32.75,0,.32,1.82,0,0,.27,.38,.5,.47,0]
 }
 const places=p>=32.75?exit:entry;
 let j=0;
 while(j<places.length-2&&places[j+1][0]<p)j++;
 const a=places[j],b=places[j+1],length=b[0]-a[0],u=clamp((p-a[0])/length);
 const prev=places[Math.max(j-1,0)],next=places[Math.min(j+2,places.length-1)];
 const vals=[];
 for(let k=1;k<a.length;k++){
    const start=a[k],end=b[k],delta=end-start;
    // A single physical velocity on both sides of each key avoids the
    // one-sided stops caused by separately clipping the incoming slopes.
    // At a direction reversal the common tangent is zero.
    const m0=tangent(prev,a,b,k)*length,m1=tangent(a,b,next,k)*length;
    vals.push(start+delta*u*u*(3-2*u)+u*(1-u)*((1-u)*m0-u*m1))
 }
 return vals
 }
}
// Coherent, suspended layers of refracted light between the actual measurements.
function twilight(scene){
 const u=uniforms({...vaultUniforms(),colour:v(...aqua),tick:0,strength:0,focus:new T.Vector2(.5,.5),mist:1,screen:new T.Vector2(1,1)});
 const m=new T.ShaderMaterial({side:T.BackSide,transparent:true,depthWrite:false,depthTest:true,uniforms:u,
   vertexShader:`varying vec3 world;void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
    uniform float tick,strength,mist;uniform vec2 focus,screen;uniform vec3 colour;
    varying vec3 world;
    ${vaultLight}
    float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
    float water(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    void main(){
     vec3 n=normalize(world);
     vec2 q=gl_FragCoord.xy/screen,axis=q-focus;
     axis.x*=min(1.78,screen.x/screen.y);
     vec2 w=n.xy*3.1+cameraPosition.xz*.031;
     float a=water(w+.036*tick),b=water(2.4*w+a-.018*tick),c=water(w*5.+b);
     float wave=pow(clamp(.53*a+.37*b+.24*c,0.,1.),2.);
     float plume=.1+.9*water(vec2(10.*n.x+3.5*n.y+tick*.014,n.y*2.5)+b*.85);
     float wing=exp(-dot(axis,axis)*2.5);
     float beam=pow(max(.0,q.y),2.7)*(.12+.6*plume);
     vec3 col=vec3(.012,.027,.052)+colour*((.036+.19*wave+.15*beam)*wing+.064*beam)*mist;
     col+=vec3(.04,.01,.016)*max(0.,.55-q.y)*plume;
     if(gallery>.001)col+=glazedBay(n,q,focus,wave)*gallery;
     col+=.012*(hash(gl_FragCoord.xy)-.5);
     gl_FragColor=vec4(col,strength);
    }`});
 const ball=geo(scene,new T.SphereGeometry(61,32,24),m);ball.renderOrder=-999;ball.frustumCulled=false;
 return (camera,c,s,weight,t,dimensions,focus,p=null)=>{
    gallery(u,p,s);
    ball.visible=weight>.001;ball.position.copy(camera.position);
    u.tick.value=t;u.strength.value=weight;u.colour.value.set(...c);u.mist.value=s.mist;
    u.screen.value.copy(dimensions);u.focus.value.set(focus[0],1-focus[1])
 }
}
function palette(p){
 const stop=[[0,[.17,.82,.81]],[4.5,[.13,.71,.79]],[7,[.12,.59,.77]],[9,[.31,.6,1]],
   [13,[.78,.34,.27]],[14,[.59,.48,.97]],[16,[.24,.62,.94]],[18,[.16,.68,.69]],[19,[.14,.55,.74]],[20,[.13,.49,.72]],
    [21,[.21,.65,.74]],[22,[.212,.55,.71]],[23,[.18,.7,.69]],[24,[.16,.56,.77]],
    [25,[.11,.58,.64]],[26,[.14,.54,.68]],[27,[.65,.325,.176]],[28,[.18,.51,.65]],
    [29,[.18,.57,.65]],[30,[.17,.69,.63]],[31,[.15,.55,.73]],[32,[.17,.65,.62]],[34,[.18,.91,.72]]];
 let i=0;while(i<stop.length-2&&p>stop[i+1][0])i++;
 return stop[i][1].map((n,j)=>mix(n,stop[i+1][1][j],ease(stop[i][0],stop[i+1][0],p)))
}
export function makeCinema(canvas,onProblem){
 // Check with three.js's actual canvas options first. If the browser has
 // disabled WebGL we can switch to the values without a renderer exception.
 const attributes={alpha:true,depth:true,stencil:true,antialias:true,premultipliedAlpha:true,
   preserveDrawingBuffer:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false};
 if(!canvas.getContext('webgl2',attributes)&&!canvas.getContext('webgl',attributes))
   throw Error('This browser does not offer WebGL.');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
 // Software WebGL can spend tens of seconds drawing invisible warm-up
 // frames. Keep the same scene and camera, but render only requested views.
 const context=renderer.getContext(),info=context.getExtension('WEBGL_debug_renderer_info');
 const software=!!info&&/swiftshader|llvmpipe|software rasterizer/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.07;
 renderer.debug.onShaderError=(gl,prg,vs,fs)=>{
   const info=[gl.getProgramInfoLog(prg),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join(' ');
   console.error(info);onProblem('A graphics program could not start.')
 };
 const travel=cameraScore();
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.013,147);
 const ocean=environment(renderer,scene,innerWidth<700,false);
 const body=rover(scene),craft=course?null:body,optic=body.userData.optics,model=station(scene);
 body.visible=!course;
 // The same copper casing and light balance as the dry-bench camera study.
 scene.environmentIntensity=.56;
 const treated=new Set();
 ocean.exterior.traverse(m=>{
   if(!m.isMesh||!m.material||treated.has(m.material))return;
   treated.add(m.material);
   if(m.material.isShaderMaterial)m.material.fragmentShader=m.material.fragmentShader.replace('gl_FragColor=vec4(c,1.)','gl_FragColor=vec4(c*.37,1.)');
   else if(m.material.color)m.material.color.multiplyScalar(.38)
 });
 body.traverse(m=>{
   if(m.material?.color?.getHex()===0xffa112){
     m.material.color.setHex(0xbc681d);m.material.metalness=.72;m.material.roughness=.34
   }
 });
 const beams=scene.children.filter(m=>m.isDirectionalLight);
 beams[0].intensity=2.35;beams[1].intensity=5.02;beams[2].intensity=1.52;
 scene.children.find(m=>m.isHemisphereLight).intensity=.61;
 const lens=craft&&lensPass(renderer,camera),cutaway=mechanism(body),aperture=craft&&passage(renderer);
 const drawing=new T.Vector2(),cloud=twilight(scene),snow=flakes(scene);
 const insideSpace=group(scene);
 const mobileBench=bench(insideSpace,body);
 const boundary=!course?checkpoints(insideSpace):null;
 const photoSpace=group(insideSpace),wordSpace=group(insideSpace);
 const scans=(!course||course==='CSE281')?picture(photoSpace):null;
 // The opening cut passes the rendered illustration through the actual radius of
 // the rover model's front optic. Project points with the same camera and offsets
 // so reversing, resizing and changing a saved viewpoint keep both images aligned.
 const opening=craft?openingRing(craft,camera):null;
 const instrumentSpace=group(insideSpace);
 let showInstrument;
 const network=(!course||course==='AIE231')?signals(insideSpace):null;
 const words=(!course||course==='AIE241')?language(wordSpace):null,review=craft&&operator(craft);
 const lamps=scene.children.filter(a=>a.isLight).map(o=>[o,o.intensity]);
 let width=0,height=0,lastScale=0,ratio=1,compact=false,px=1,frustum=1,stats={};
 // Resize only on a viewport, pixel ratio or director change. Reading
 // canvas dimensions on every draw forces pending CSS changes to commit.
 let fit=true,device=0;
 const watch=new ResizeObserver(()=>{fit=true});
 watch.observe(canvas);
 addEventListener('resize',()=>{fit=true});
 // Three normally walks invisible children as well. All roots are attached
 // to the same identity scene. Re-entering a root refreshes its full tree.
 scene.matrixWorldAutoUpdate=false;
 function updateVisible(){
   for(const child of scene.children)if(child.visible)child.updateMatrixWorld()
 }
 const ray=new T.Raycaster(),picks=[],edgeTracks=[],notes=[],point2=v(),eye=v(),focus=v();
 const hover={x:0,y:0,tilt:0,pan:0},view={};
 function resize(s){
   const dpr=devicePixelRatio||1;
   if(!fit&&device===dpr&&s.res===lastScale)return;
   const w=canvas.clientWidth,h=canvas.clientHeight;
   if(!w||!h)return;
   fit=false;
   if(w===width&&h===height&&lastScale===s.res&&device===dpr)return;
   device=dpr;
   width=w;height=h;ratio=w/h;compact=ratio<=1.08||w<500||w<670&&h>500;lastScale=s.res;
   px=Math.min(Math.sqrt((compact?1200000:2150000)/(w*h)),(devicePixelRatio||1)*s.res,compact?2:1.65);
   if(software)px=Math.min(px,Math.sqrt(230400/(w*h)));
   renderer.setPixelRatio(px);renderer.setSize(w,h,false);renderer.getDrawingBufferSize(drawing);
 }
 function project(group,point){
   point2.copy(point);group.updateWorldMatrix(true,false);
   point2.applyMatrix4(group.matrixWorld).project(camera);
   return [(point2.x*.5+.5)*width,(.5-point2.y*.5)*height,point2.z]
 }
 function mark(g,pt,id,caption,value='',options={}){
   const [x,y,z]=project(g,pt);
   if(z<=0||z>=1||x<0||x>width||y<0||y>height)return;
   notes.push({id,x,y,z,caption,reading:value,...options})
 }
 const projectionPool=[];
 function projectedPick(x,y,z,r,kind,value,title){
   if(z<=0||z>=1)return;
   const o=projectionPool[picks.length]??={};
   o.x=x;o.y=y;o.z=z;o.r=r;o.kind=kind;o.value=value;o.title=title;
   picks.push(o)
 }
 function pick(g,pt,r,kind,value,title,face){
   const [x,y,z]=project(g,pt);
   if(z<0||z>1)return;
   const radius=Math.max(10,Math.abs(r*width/frustum));
   // Plane-mounted controls can be deeply foreshortened. Project the four
   // actual corners, so a touch on either edge still selects that face.
   const quad=face?.map(corner=>project(g,corner));
   const target={x,y,z,r:radius,kind,value,title,quad};
   picks.push(target);return target
 }
 // Project the exact quadratic centreline used by fibres(). Keep these
 // separate from the node hit targets. The nearest stroke only wins in
 // the gaps between nodes, even in a dense layer viewed obliquely.
 const edgePool=[],density=10,clipMatrix=new T.Matrix4();
 function edge(g,a,b,bow,id,title,hot){
    const index=edgeTracks.length;
    const track=edgePool[index]??={points:Array.from({length:density+1},()=>[0,0,0])};
    // No transform changes along a single tube. Project the eleven samples
    // with one camera/group product, reusing their hit locations.
    g.updateWorldMatrix(true,false);
    clipMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(g.matrixWorld);
    for(let n=0;n<=density;n++){
       const u=n/density,pt=track.points[n];
       point2.copy(a).lerp(b,u).addScaledVector(bow,4*u*(1-u)).applyMatrix4(clipMatrix);
       pt[0]=(point2.x*.5+.5)*width;pt[1]=(.5-point2.y*.5)*height;pt[2]=point2.z
    }
    track.id=id;track.title=title;track.hot=hot;
    edgeTracks.push(track)
 }
 function pickEdge(x,y){
    let best=compact?10:6,hit=null;
    for(const {points,id,title,hot} of edgeTracks){
       for(let j=1;j<points.length;j++){
          const [a,b,c]=points[j-1],[e,f,g]=points[j];
          if(c<0||g<0||c>=1||g>=1)continue;
          const dx=e-a,dy=f-b,den=dx*dx+dy*dy;
          if(den<.0001)continue;
          const u=clamp(((x-a)*dx+(y-b)*dy)/den);
          const dist=Math.hypot(x-a-dx*u,y-b-dy*u)-(hot?.32:0);
          if(dist<best){best=dist;hit={kind:'edge',value:id,title,dist}}
       }
    }
    return hit
 }
 function onFace(corners,x,y){
   let sign=0;
   for(let i=0;i<4;i++){
     const a=corners[i],b=corners[(i+1)&3];
     const c=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
     if(c*sign<0)return false;
     if(Math.abs(c)>.0001)sign=Math.sign(c)
   }
   return sign!==0
 }
 function pickAt(x,y){
   let best=Infinity,nearest=null;
   for(const q of picks){
     const dx=x-q.x,dy=y-q.y,square=dx*dx+dy*dy;
     if(square<best&&(q.quad?onFace(q.quad,x,y):square<=(q.r+4)**2)){nearest=q;best=square}
   }
   if(nearest)return {...nearest,dist:Math.sqrt(best)};
   if(edgeTracks.length){
      const link=pickEdge(x,y);
      if(link)return inStudy?{...link,kind:'lab:edge'}:link
   }
   if(inStudy){
      const value=studyPick(x,y);
      return value?{kind:'lab:pixel',value,title:'Pixel '+value.join(', ')}:null
   }
   if(edgeTracks.length)return null;
   ray.setFromCamera({x:2*x/width-1,y:1-2*y/height},camera);
   return scans?.pickImage(ray)??null
 }
 let previousView=null;
 function drawFrame(ctx){
   const {o,api,p,t,dt,motion}=ctx;
   const s=atPosition(ctx.settings,ctx.edits,p);
   if(s!==ctx.settings)ctx={...ctx,settings:s};
   resize(s);if(!width||!height)return [];

   picks.length=edgeTracks.length=notes.length=0;
   let [x,y,z,az,el,d,span,cx,cy,roll]=travel(p,o,s,compact,api.ready('record')?.hidden);
   const inside=ease(1.313,1.604,p)*(1-ease(32.678,32.921,p));
   const openLens=1-ease(.09,.458,p);
   const drift=motion?1:0,macro=1-ease(1.2,1.51,p)+ease(1.62,1.98,p)-ease(32.42,32.73,p)+ease(32.79,33.19,p);
   const personal=clamp(macro);
   const amount=1-Math.exp(-dt*5.9);
   hover.pan=mix(hover.pan,hover.x,amount);hover.tilt=mix(hover.tilt,hover.y,amount);
   const driftX=drift*(hover.pan*.055+.019*Math.sin(t*.34));
   az+=personal*(Math.PI*s.yaw/180+driftX);
   el+=personal*(Math.PI*s.tilt/180+drift*(hover.tilt*.039+.011*Math.sin(t*.55)));
   roll+=personal*(s.roll||0)*Math.PI/180;
   d*=1+personal*(s.zoom-1);
   span*=1+personal*(s.zoom-1);
   if(compact){
     const size=clamp(.62+(ratio-.46)*.18);
     const band=Math.max(1,ratio/.59);
     const wideScene=inside*(1-.08*ease(7.15,7.96,p)*(1-ease(17.05,17.85,p)));
     span*=mix(.694,size*wideScene*band+.7*(1-wideScene),inside);
     span*=1+.16*ease(6.14,6.453,p)*(1-ease(6.531,6.957,p));
     span*=1+.19*openLens+.084*ease(1.7,1.93,p)*(1-ease(3.12,3.78,p));
     cx=.5;cy=.312+.018*ease(.8,1.2,p);
     if(height<701)cy-=.016;
     if(height<=640)cy-=.032;
     if(p>=8&&p<=17.8)span*=1+.087*ease(8,9,p)*(1-ease(17.2,17.8,p))
   }else{
     span*=Math.max(1,ratio/1.94);
     if(ratio<1.5)span*=1.04;
     const offset=(n)=>{
       const a=shots[n],side=ctx.edits?.[a.id]?.side;
       if(!side||side===a.side)return 0;
       return side==='right'?-.366:.366
     };
     const n=Math.floor(p);
     const rest=Math.min(shots.length-1,n+1),u=ease(n+.08,n+.92,p);
     cx+=mix(offset(n),offset(rest),u);
     if(width<=625&&height<=440){
       const side=k=>(ctx.edits?.[shots[k].id]?.side||shots[k].side)==='left'?1:-1;
       cx+=.043*mix(side(n),side(rest),u);
       span*=1.11
     }
   }
   cx+=s.shift*personal;cy+=s.rise*personal;
   // Ease a changed neuron focus without lagging behind the native scroll.
   const at=previousView;
   const settle=at&&motion&&p===at.p&&p>9.36&&p<11.65?1-Math.exp(-dt*13):1;
   if(at&&settle<1){x=mix(at.x,x,settle);y=mix(at.y,y,settle);z=mix(at.z,z,settle)}
   previousView={p,x,y,z};focus.set(x,y,z);
   eye.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(d).add(focus);
   camera.position.copy(eye);camera.lookAt(focus);camera.rotateZ(roll);
   frustum=span;
   camera.fov=2*Math.atan(span/(2*d*ratio))*180/Math.PI;
   camera.aspect=ratio;
   camera.setViewOffset(width,height,(.5-cx)*width,(.5-cy)*height,width,height);
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   if(craft){
      craft.visible=inside<.999;
      if(craft.visible)cutaway(ctx);
      optic.time.value=t;optic.opening.value=inside
   }
   ocean.update(camera,t,inside,inside===1);
   lamps.forEach(([lamp,power])=>lamp.intensity=power*s.light);
   const tint=palette(p);
   cloud(camera,tint,s,inside,t,drawing,[cx,cy],p);
   snow(t,s.particles*inside,px,tint);
   const data={...ctx,mark,pick,projectedPick,edge,compact,camera,width,height,px,frustum,focus,project};
   data.seam=boundary?.(data)??0;
   const instrument=ctx.instrument;
   instrumentSpace.visible=!!instrument;
   photoSpace.visible=wordSpace.visible=!instrument;
   if(instrument){
     showInstrument??=instrument.build(instrumentSpace);
     showInstrument(data,instrument.data)
   }else{
     scans?.draw(data);network?.(data);words?.(data)
   }
   data.bench=mobileBench(data,[cx,cy],d,inside,[az,el,roll]);
   const outer=p<18?data:{...data,p:p>32?p-10:18};
   review?.draw(outer);
   view.returnLens=outer.returnLens??null;
   // Keep the camera, scientific state and picking in sync. When the
   // full-screen iris is opaque, only its surface can reach the viewer.
   const hiddenScene=aperture&&!outer.path?.exterior&&shutterAmount(outer.p,outer.seam)===1;
   if(!hiddenScene)updateVisible();
   if(hiddenScene){
      stats={calls:0,triangles:0}
   }else if(lens&&!software&&craft.visible&&s.res>.67){
      const [calls,triangles]=lens(scene,Math.max(.04,d-mix(.025,1.16,ease(3.3,7.8,d))-.214*openLens),ease(4.8,2,d)*(.95-openLens*.48),cx,cy,inside*.97);
      stats={calls,triangles}
   }else{
      renderer.render(scene,camera);
      stats={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
   }
   const plate=!hiddenScene&&review?.composite(renderer,camera);
   if(plate){stats.calls+=plate.calls;stats.triangles+=plate.triangles}
   const tunnel=aperture?.(outer,drawing,cx,cy);
   if(tunnel){stats.calls+=tunnel.calls;stats.triangles+=tunnel.triangles}
   view.window61=motion&&opening?opening(p,width,height):'';
   Object.assign(view,stats,{resultPlate:outer.resultPlate??null,registered61:data.registered61??null,bench:data.bench,typeBed:data.typeBed??null,caliper:data.caliper??null,stock:data.stock??null,survey:data.survey??null,quality:data.quality??null,reviewGate:data.reviewGate??null,boundary:data.boundary??null,fixture:data.fixture??null,specimen:data.specimen??null,experiment:data.experiment??null,transfer:data.transfer??null,pose:{yaw:s.yaw,tilt:s.tilt,roll:s.roll||0,zoom:s.zoom,shift:s.shift,rise:s.rise,light:s.light},center:[cx,cy],at:p,camera:camera.position.toArray(),look:focus.toArray(),fov:camera.fov,px,
     triangles:stats.triangles,renderer:renderer.capabilities.isWebGL2?'WebGL2':'WebGL',compact,
     width,height,count:picks.length,links:edgeTracks.length,geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures});
   return notes
 }
 // Compile the actual materials with the lighting and colour space they
 // will see. Poll shader completion outside the animation callback. The
 // exterior uses a linear render target, the interior the display buffer.
 const breathe=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
 async function prepare(ctx,progress){
   const {api}=ctx;
   if(software){
     progress('Opening the selected 3D view…',.95);
     await breathe();
     return
   }
   const jobs=[];
   const compile=root=>{
     if(renderer.compileAsync){
       jobs.push(renderer.compileAsync(root,camera,scene))
     }else renderer.compile(root,camera,scene)
   };
   progress('Focusing the optics…',0);
   await breathe();
   // Prime the actual lab apparatus before the first camera pass. This includes
   // the metal tube and instanced flag shaders that only appear at 20 and 30.
   if(ctx.primer)showInstrument??=ctx.primer.build(instrumentSpace);
   compile(insideSpace);compile(model.root);compile(body);compile(ocean.exterior);
   if(craft){
     const active=renderer.getRenderTarget();
     const probe=lens&&ctx.settings.res>.67?new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}):null;
     try{
       if(probe)renderer.setRenderTarget(probe);
       compile(craft);compile(ocean.exterior)
     }finally{
       if(probe){renderer.setRenderTarget(active);probe.dispose()}
     }
   }
   // A stalled driver must not make the reading fallback unreachable.
   if(jobs.length){
     let timeout;
     try{
       await Promise.race([Promise.all(jobs),new Promise(resolve=>{timeout=setTimeout(resolve,5200)})])
     }finally{clearTimeout(timeout)}
   }
   // Triangulate the engraved letters once. The stroke width, bevels and
   // lighting stay the same even when scrolling through a new selection.
   const face=api.ready('lettering');
   if((words||network||scans)&&face){
     progress('Engraving the measurements…',.07);
     let pause=performance.now();
     for(const _ch of engrave(face)){
       if(performance.now()-pause>=7){await breathe();pause=performance.now()}
     }
   }
   const work=[];
   // The inspection bay first becomes visible just before the craft.
   // At 32.68 they render to the display. By 32.69 the same materials
   // share the half-float lens with the engraved labels. Both targets
   // need their own programs even on a fast reverse scroll.
   if(craft)work.push(['Lighting the inspection camera…',[0,1.44,32.68,32.69,33,34]]);
   if(scans&&api.ready('frame'))work.push(['Focusing on measured pixel values…',[2,2.49,3.78,4.53,5.54,6.38]]);
   if(scans&&face&&api.ready('observations'))work.push(['Plotting the saved image pairs…',[[7,'quality']]]);
   if(network&&api.ready('record'))work.push(['Tracing the saved network…',[8,8.5,9.48,10.6,11.65,12.64,13.51,14.52,15.485,15.72,16.5]]);
   if(boundary&&api.ready('record')&&api.ready('mission'))work.push(['Linking the three studies…',[7.5,17.5,32.5]]);
   if(network&&api.ready('observations')&&api.ready('history'))work.push(['Verifying the comparison…',[[16,1],[16,2]]]);
   if(ctx.primer){
     work.push(['Focusing on language and evidence…',[18,20,24,25,28,30]]);
   }else if(words&&api.ready('mission')){
     work.push(['Aligning the request with the model…',[18,19,20,21,22,23,24,25]],
       ['Preparing the recorded decisions…',[26,27,28,29,30,31,32]],
        ['Following the evidence…',[18.5,19.5,20.5,21.5,22.5,23.5,24.5,25.5,26.5,27.5,28.5,29.5,30.5,31.5]])

   }
   // Upload each new geometry once. Warm the real first appearances of
   // both error words as well as the ribbons. No requests, clock changes
   // or simulation actions. Yield between expensive groups, also offscreen.
   const box=renderer.getScissor(new T.Vector4()),test=renderer.getScissorTest();
   let n=0,cut=performance.now();
   try{
     renderer.setScissorTest(true);
     renderer.setScissor(0,0,1,1);
     for(const [note,positions] of work){
       progress(note,++n/(work.length+1));
       await breathe();
       for(const p of positions){
         const [where,mode]=Array.isArray(p)?p:[p,0];
         const o=mode==='quality'?{...ctx.o,metricCase:120}:mode?{...ctx.o,evidenceView:mode}:ctx.o;
         const instrument=ctx.primer&&where>=18&&where<=32&&Number.isInteger(where)?ctx.primer.at(where):null;
         drawFrame({...ctx,instrument,o,p:where,t:0,dt:0,motion:false});
         if(performance.now()-cut>=9){await breathe();cut=performance.now()}
       }
     }
   }finally{
     previousView=null;
     renderer.setScissor(box);renderer.setScissorTest(test)
   }
   // Compilation alone does not finish texture uploads or the lens target.
   // Submit the first real frame at its actual resolution. Poll for its GPU
   // acknowledgement without blocking either the browser or the renderer.
   // The timeout leaves the existing context-loss and reading paths intact.
   progress('Setting the opening view…',.974);
   drawFrame({...ctx,p:ctx.p,t:0,dt:0,motion:false});
   const gl=renderer.getContext();
   if(gl.fenceSync&&!gl.isContextLost()){
     const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
     if(fence){
       const until=performance.now()+1450;
       gl.flush();
       try{
         while(performance.now()<until&&!gl.isContextLost()&&gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
           await new Promise(resolve=>setTimeout(resolve,13))
         }
       }finally{if(!gl.isContextLost())gl.deleteSync(fence)}
     }
   }
   previousView=null
 }
 // On a software driver allow at most one in-flight camera draw. The
 // next render takes the latest scroll position, even after a direction change.
 let pendingFrame=null;
 function render(ctx){
   if(!software||!context.fenceSync)return drawFrame(ctx);
   if(pendingFrame){
     const state=context.clientWaitSync(pendingFrame,0,0);
     if(state===context.TIMEOUT_EXPIRED)return null;
     context.deleteSync(pendingFrame);pendingFrame=null
   }
   const tags=drawFrame(ctx);
   pendingFrame=context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE,0);
   context.flush();
   return tags
 }
 function displayStation(ctl,s,dt,t){
   resize(s);
   if(!ctl.box||!width||!height)return false;
   const state=model.pose(ctl,camera,width,height,dt);
   body.visible=true;insideSpace.visible=false;review?.draw({p:8});
   const optical=state.mode===1;
   cutaway({p:optical?0:34,t,settings:{...s,optic:ctl.lift/100}});
   optic.time.value=t;optic.opening.value=0;
   cloud(camera,palette(0),s,0,t,drawing,[.5,.5]);snow(t,0,px,palette(0));
   ocean.update(camera,t,0,false);
   lamps.forEach(([lamp,power])=>lamp.intensity=power*s.light);
   updateVisible();renderer.render(scene,camera);
   view.station={...state,orbit:ctl.orbit,lift:ctl.lift,illustration:true,motor_output:false};
   ctl.annotate(state);
   return state.settled
 }
 function endStation(){
   model.reset();body.visible=!course;insideSpace.visible=true;
   view.station=null;previousView=null
 }
 // Study mode borrows the same bay, eye, light calibration, hit buffers and lens.
 // No second canvas or render loop. Hide the story only while an instrument has focus.
 let microscope=null,inStudy=false;
 function endStudy(){
   if(microscope){microscope.root.visible=false;microscope.suspend()}
   inStudy=false;insideSpace.visible=true;previousView=null;
   view.instrument=null;view.reviewGate=null;picks.length=edgeTracks.length=notes.length=0
 }
 function studyPick(x,y){
   if(!inStudy||view.instrument?.travel<.89)return null;
   ray.setFromCamera({x:2*x/width-1,y:1-2*y/height},camera);
   return microscope.pickImage(ray)
 }
 function drawStudy(build,ctx){
   if(!microscope)microscope=build(scene);
   const {lab,t,motion,p}=ctx,config=lab.optics;
   const s={...atPosition(ctx.settings,ctx.edits,p)};
   s.light*=config.brightness;s.particles*=config.dust;
   resize(s);if(!width||!height)return [];
   const glass=lab.viewport.glass;
   if(glass.width<5||glass.height<5)return [];
   picks.length=edgeTracks.length=notes.length=0;
   insideSpace.visible=false;inStudy=true;
   microscope.root.visible=true;
   const path=microscope.composition(ctx);
   const {yaw,pitch,distance,span:scale,high,tint,target,open,opening:orbit}=path;
   const c=path.study.c,inside=open?0:1;
   const cx=(glass.left+glass.width*.5)/width,cy=(glass.top+glass.height*.486)/height;
   const drift=motion?.016*Math.sin(.36*t):0;
   const roll=(s.roll||0)*Math.PI/180+(path.roll||0);
   const az=yaw+c.angle+s.yaw*Math.PI/180+orbit*.32+drift;
   const el=clamp(.5+(pitch+c.lift+s.tilt*Math.PI/180+orbit*.09)/2.94)*2.94-1.47;
   const zoom=c.zoom*s.zoom*(1+.15*orbit);
   const span=Math.max(scale*width/glass.width,high*width/glass.height)*zoom;
   focus.copy(target);
   focus.x+=s.shift*scale;focus.y+=s.rise*high;
   const d=distance*(1+.12*orbit);
   eye.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)).multiplyScalar(d).add(focus);
   camera.position.copy(eye);camera.lookAt(focus);camera.rotateZ(roll);frustum=span;
   camera.fov=2*Math.atan(span/(2*d*ratio))*180/Math.PI;camera.aspect=ratio;
   camera.setViewOffset(width,height,(.5-cx)*width,(.5-cy)*height,width,height);
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   if(craft){
     craft.visible=!!open;
     if(craft.visible)cutaway({...ctx,p:34,settings:s});
     review.draw({p:8});optic.time.value=t;optic.opening.value=0
   }
   ocean.update(camera,t,inside,inside===1);
   lamps.forEach(([lamp,power])=>lamp.intensity=power*s.light);
   cloud(camera,tint,s,inside,t,drawing,[cx,cy]);
   // Keep suspended particles out of measured photographs and magnified pixels.
   const exact=['print','wings','chart','emulsion','photo','wipe','channels','loupe','terrain'].includes(path.study.item.shape);
   snow(t,exact?0:s.particles*inside,px,tint);
   const data={...ctx,lab:path.study,path,settings:s,mark,pick,edge,compact,camera,width,height,px,frustum,focus,project};
   const details=microscope.draw(data);
   updateVisible();
   renderer.render(scene,camera);
   const cost={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
   if(aperture&&path.exterior){
      const goal=lab.item.shape;
      const inward=goal!=='vehicle'&&goal!=='response',amount=path.phase;
      const flight=aperture({...data,api:{ready:key=>key==='frame'&&goal==='wipe'?lab.d.dip:null},
         p:inward?mix(1.145,1.938,amount):mix(22.37,22.96,amount)},drawing,cx,cy);
      if(flight){cost.calls+=flight.calls;cost.triangles+=flight.triangles}
   }
   if(path.outgoing||path.phase<.89)picks.length=edgeTracks.length=notes.length=0;
   if(!config.labels)notes.length=0;
   Object.assign(view,{instrument:details,reviewGate:null,pose:{yaw:az,tilt:el,roll,zoom,shift:s.shift,rise:s.rise,light:s.light},
     center:[cx,cy],at:p,camera:camera.position.toArray(),look:focus.toArray(),fov:camera.fov,px,compact,
     width,height,...cost,count:picks.length,
     links:edgeTracks.length,geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures});
   return notes
 }
 const boards=new Map();
 function drawReview(build,state){
   resize(state.settings);
   if(!width||!height)return;
   if(!boards.has(build))boards.set(build,build(scene.environment));
   const board=boards.get(build);
   const {space,eye,pose}=board.draw(state,width,height);
   renderer.render(space,eye);
   return {...pose,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
 }
 return {software,drawReview,render,displayStation,endStation,prepare,pickAt,view,hover,picks,edgeTracks,drawStudy,studyPick,endStudy,ready:ocean.ready}
}
