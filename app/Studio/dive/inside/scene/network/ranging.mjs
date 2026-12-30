// Four independent rulers on the dry replay bench. The empty centre is the
// mount. Measure from each zero mark. One unit is the same on all four arms.
import {T,geo,group,uniforms,clamp,mix,ease,v} from '../optical.mjs';

export function rulers(parent){
 const axes=group(parent);axes.name='Four readings · replay of a different robot log';
 const power=uniforms({range:0,number:0,lit:0,exposure:0});
 const vertexShader=`
   varying vec2 st;varying vec3 n,eye;
   void main(){
     vec4 wp=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*wp;
     st=uv; n=normalMatrix*normal;eye=-wp.xyz;
   }`;
 const fragmentShader=`
   varying vec2 st;varying vec3 n,eye;
   uniform float range,number,lit,exposure;
   float ruled(float x,float w){
      float d=abs(fract(x+.5)-.5);
      return 1.-smoothstep(w,w+max(fwidth(x)*.76,.004),d);
   }
   void main(){
      float d=st.y*range,t=abs(st.x-.5)*2.;
      float fine=ruled(d*10.,.035);
      float halfMetre=ruled(d*2.,.011);
      float unit=ruled(d,.008);
      float side=step(.955,t)+step(.75,t)*.14+step(.88,t)*.21;
      float scale=step(.712,t)*fine*.67+step(.49,t)*halfMetre*.69+step(.237,t)*unit*.86;
      float indicate=1.-smoothstep(.0,1.25*fwidth(d),abs(d-number));
      float fill=1.-smoothstep(-.006,.006,d-number);
      float sat=mix(.36,1.,fill);
      vec3 a=mix(vec3(.23,.83,.924),vec3(1.,.625,.21),lit);
      vec3 view=normalize(eye);
      float gloss=pow(1.-abs(dot(normalize(n),view)),2.3);
      float groove=step(.912,sin(450.*t));
      vec3 metal=vec3(.034,.061,.089)+gloss*vec3(.27,.34,.51)+groove*.022;
      vec3 ink=metal+(.165*fill+.59*scale+.347*side+.65*indicate)*a*sat;
      gl_FragColor=vec4(ink,exposure*(.73+.25*sat));
   }`;
 const bars=[];
 const g=new T.PlaneGeometry(.431,1);g.rotateX(-Math.PI/2);g.translate(0,-.023,-.5);
 for(let i=0;i<4;i++){
    const u=T.UniformsUtils.clone(power);
    const mat=new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,transparent:true,side:T.DoubleSide,depthWrite:false});
    const mesh=geo(axes,g,mat);mesh.renderOrder=-475;
    mesh.rotation.y=[0,Math.PI/2,-Math.PI/2,Math.PI][i];
    bars.push({u,mesh})
 }
 return (q,p,alpha,sel,settings)=>{
    const available=Math.max(1.58,...q.raw);
    const displayed=Math.ceil(available*2)/2;
    const base=settings.rover?Math.max(.5,.886*settings.rover):.3;
    const factor=(2.67-base)/available;
    const presence=ease(7.58,7.895,p)*(1-ease(8.036,8.347,p));
    const zero=mix(.31,base,presence),rate=mix(2.646/available,factor,presence);
    axes.visible=alpha*presence>.002;
    if(axes.visible){
       for(let i=0;i<4;i++){
          const {mesh,u}=bars[i];
          mesh.position.set(0,0,-base).applyQuaternion(mesh.quaternion);
          mesh.scale.z=displayed*factor;
          u.range.value=displayed;u.lit.value=Number(sel===i);
          u.number.value=q.raw[i];u.exposure.value=alpha*presence
       }
    }
    return {zero,rate,presence,displayed}
 }
}