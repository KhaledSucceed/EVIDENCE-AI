/* Depth-resolved focus for the illustrative dive only. Never applied to the
   experimental imagery, type labels, or data-driven geometry. */
import * as T from 'three';
export function lensPass(renderer,camera){
  if(!renderer.capabilities.isWebGL2 || !renderer.extensions.has('EXT_color_buffer_float'))return null;
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true,stencilBuffer:false});
  target.samples=Math.min(4,renderer.capabilities.maxSamples);
  target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const scene=new T.Scene(),quadCam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const shader=new T.ShaderMaterial({
    uniforms:{image:{value:target.texture},depth:{value:target.depthTexture},px:{value:new T.Vector2(1,1)},
      clip:{value:new T.Vector2(camera.near,camera.far)},focus:{value:6},magnification:{value:0},axis:{value:new T.Vector2(.7,.5)},fade:{value:0}},
    depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 q;
    uniform sampler2D image,depth;
    uniform vec2 px,clip,axis;
    uniform float focus,magnification,fade;
    float rangeAt(vec2 uv){
      float d=texture2D(depth,uv).r;
      return clip.x*clip.y/(clip.y-(clip.y-clip.x)*d);
    }
    float coc(float z){
      float delta=abs(z-focus)/max(z,.0001);
      float m=mix(.21,.047,magnification);
      return smoothstep(m,m+.43,delta)*mix(4.9,8.1,magnification);
    }
    float noise(vec2 xy){return fract(52.982*fract(dot(xy,vec2(.06711,.005837))));}
    void main(){
      float d=rangeAt(q);
      float radius=coc(d);
      float grain=noise(gl_FragCoord.xy);
      vec3 col=texture2D(image,q).rgb;
      float weight=1.;
      vec3 bloom=max(vec3(0.),col-.86);
      mat2 spin=mat2(-.737369,.67549,-.67549,-.737369);
      vec2 ray=vec2(cos(grain*6.28),sin(grain*6.28));
      for(int i=0;i<14;i++){
        ray=spin*ray;float r=sqrt((float(i)+.5)/14.);
        vec2 off=r*ray*px;
        vec2 uv=q+off*(radius+.25);
        // A nearest-filter depth texture and a sub-half-pixel offset
        // resolve to the centre pixel. Keep all colour and bloom taps.
        float w=1.05;
        if(radius>=.24)w=smoothstep(-.08,.0,rangeAt(uv)-d)+.05;
        vec3 samp=texture2D(image,uv).rgb;
        col+=samp*w;weight+=w;
        bloom+=max(vec3(0.),texture2D(image,q+off*15.).rgb-.92);
      }
      // Softly compress bright steel and the lamp cores before the filmic pass.
      col=col/weight+min(bloom,vec3(14.))*.018;
      col=col/(1.+.086*col);
      float mist=smoothstep(1.45,9.5,d-focus);
      col=mix(col,vec3(.008,.131,.156),mist*.56);
      vec2 h=q-axis;
      float vignette=1.-.42*smoothstep(.09,.8,dot(h,h));
      col*=vec3(.94,1.01,1.035)*vignette;
      col+=vec3(.014,.089,.105)*smoothstep(.53,1.,q.y)*mist;
      col=mix(col,vec3(.002,.012,.019),fade);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb+=.013*(grain-.5);
    }`
  });
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  const size=new T.Vector2();
  return (source,focus,mag,cx,cy,fade)=>{
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);
    const u=shader.uniforms;u.px.value.set(1/size.x,1/size.y);u.focus.value=focus;
    u.magnification.value=mag;u.axis.value.set(cx,1-cy);u.fade.value=fade;
    renderer.setRenderTarget(target);renderer.render(source,camera);
    const count=renderer.info.render.calls,tri=renderer.info.render.triangles;
    renderer.setRenderTarget(null);renderer.render(scene,quadCam);
    return [count+1,tri+2]
  }
}
