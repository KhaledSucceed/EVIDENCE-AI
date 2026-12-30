/* The same dry inspection rover, machined optics and lights as the long journey.
   Locations are illustration coordinates. No frames are camera measurements. */
import * as T from 'three';
import {rover} from '../../vehicle.mjs';
import {environment} from './atrium.mjs';
import {mechanism} from './iris.mjs';
const v=(...p)=>new T.Vector3(...p);
const bound=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
// An arc across the chassis, an approach to the objective, then an exploded lens.
const rail=[
 [-5.76,2.68,5.12, 0,.08,.12, 30,0],
 [-3.84,2.16,6.20, 0,.08,.26, 30,0],
 [-1.28,1.38,6.93, 0,.1,.48, 30,0],
 [.01,.62,5.78, 0,.29,1.48, 30,0],
 [1.06,.91,5.10, 0,.32,1.78, 30,.21],
 [2.64,1.15,4.43, 0,.32,2.31, 30,.74],
 [2.78,.92,3.89, 0,.32,2.49, 32,.99],
 [1.68,.59,4.45, 0,.32,2.64, 31,.96],
 [0,.32,5.09, 0,.32,2.55, 30,.94],
 [0,.32,3.34, 0,.32,2.52, 31,.16],
];
const eye=new T.CatmullRomCurve3(rail.map(a=>v(...a.slice(0,3))));
const target=new T.CatmullRomCurve3(rail.map(a=>v(...a.slice(3,6))));
export function housing(canvas,{archive=false}={}){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:archive,alpha:false,powerPreference:'high-performance'});
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=.88;renderer.setPixelRatio(1);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.012,100);
 const world=environment(renderer,scene,false),car=rover(scene),glass=car.userData.optics,aperture=mechanism(car);
 // Relight the original geometry for the dry bench. Preserve all its markings.
 scene.environmentIntensity=.39;
 const finishes=new Set();
 world.exterior.traverse(o=>{
   if(o.isMesh&&o.material.isShaderMaterial){
     o.material.fragmentShader=o.material.fragmentShader.replace('gl_FragColor=vec4(c,1.)','gl_FragColor=vec4(c*.23,1.)')
   }else if(o.isMesh&&o.material.color&&!finishes.has(o.material)){
     finishes.add(o.material);o.material.color.multiplyScalar(.16)
   }
 });
 car.traverse(o=>{
   if(o.material?.color?.getHex()===0xffa112){
     o.material.color.setHex(0xbb6724);o.material.metalness=.71;o.material.roughness=.34
   }
 });
 const lamps=scene.children.filter(o=>o.isDirectionalLight);
 lamps[0].intensity=2.42;lamps[1].intensity=5.9;lamps[2].intensity=2.9;
 scene.children.find(o=>o.isHemisphereLight).intensity=.55;
 const fill=new T.DirectionalLight(0xa9fff5,1.28);fill.position.set(-3,3,3);scene.add(fill);
 const lift=new T.PointLight(0xffca8b,3.5,5,2);lift.position.set(0,2,2.9);scene.add(lift);
 const point=new T.Vector3(),gaze=new T.Vector3();
 let width=0,height=0;
 function resize(w,h){
    if(w===width&&h===height)return;
    width=w;height=h;renderer.setSize(w,h,false);camera.aspect=w/h
 }
 function draw(f,x=0,y=0){
   const q=bound(f,0,rail.length-1),i=Math.min(Math.floor(q),rail.length-2),u=q-i,fraction=q/(rail.length-1);
   const blend=k=>T.MathUtils.lerp(rail[i][k],rail[i+1][k],u*u*(3-2*u));
   eye.getPoint(fraction,point);target.getPoint(fraction,gaze);
   point.x+=x;point.y+=y;
   camera.position.copy(point);camera.lookAt(gaze);
   camera.fov=blend(6)+Math.max(0,1.55-camera.aspect)*17;
   camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
   const t=3+q*.25;
   aperture({p:0,t,settings:{optic:blend(7),light:1}});
   glass.time.value=t;glass.opening.value=0;
   world.update(camera,t,0,false);
   renderer.render(scene,camera)
 }
 function close(){
   const assets=new Set();
   scene.traverse(item=>{if(item.geometry)assets.add(item.geometry);if(item.material){for(const m of [].concat(item.material)){
      assets.add(m);for(const v of Object.values(m))if(v?.isTexture)assets.add(v)
   }}});
   for(const a of assets)a.dispose();scene.environment?.dispose();renderer.dispose()
 }
 return {resize,draw,close,renderer,world}
}
