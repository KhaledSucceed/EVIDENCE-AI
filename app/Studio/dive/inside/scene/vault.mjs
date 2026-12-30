/* The inner gallery is a continuation of the windowed inspection room.
   Three materials sit at different radii. The eye can travel through the
   bay without adding an extra depth pass or a screen-space post effect.
   These lights have no meaning as observations or classifier outputs. */
import {v,ease,mix} from './optical.mjs';

export const vaultUniforms=()=>({gallery:0,wall:v(),wash:v(),aisle:v(),depths:v()});
const tint=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
export function gallery(u,p,s){
 const active=p!=null&&p>=1.28&&p<32.97;
 const exposure=active?(s.daylight??1)*ease(1.48,1.93,p)*(1-ease(32.33,32.846,p)):0;
 u.gallery.value=exposure;
 if(!exposure)return;
 const mind=ease(7.15,7.91,p),office=ease(17.235,17.78,p);
 const base=tint([.145,.726,.707],[.162,.48,.82],mind);
 const yellow=tint([.774,.604,.364],[.943,.439,.166],mind);
 const fire=.5+.5*Math.cos((p-12.36)*1.46);
 const hour=.5+.5*Math.sin(.969*p);
 u.wall.value.set(...tint(base,[.135,.572,.625],office));
 u.wash.value.set(...tint(yellow,[.776,.523,.313],office));
 u.aisle.value.set(mind-office,office,.5+.26*Math.sin(p*.867));
 u.depths.value.set(.238*p+.18*hour,.35+.44*fire,Math.sin(Math.PI*p)**2)
}
export const vaultLight=`
  uniform float gallery;
  uniform vec3 wall,wash,aisle,depths;
  float brassLine(float y,float w,float blur){return 1.-smoothstep(w,w+blur,abs(y));}
  float panelGap(float id,float thickness,float blur){
    return 1.-smoothstep(thickness,thickness+blur,abs(fract(id+.5)-.5));
  }
  // Intersections on an outer colonnade, a diffuser and a nearer rim.
  vec3 glazedBay(vec3 ray,vec2 screenUV,vec2 centerUV,float haze){
    float proj=length(ray.xz);
    float angle=atan(ray.x,-ray.z);
    float y=clamp(ray.y/max(.08,proj),-2.,2.);
    float turn=depths.x;
    float a=angle+turn*.756;
    float sweep=angle+turn*1.431;
    float h=y+.163+.108*cos(sweep*2.)+.096*sin(a*5.);
    float iris=sin(3.*a+.63+cos(a*2.)*.45);
    float x=angle+.041*sin(7.*a)+.052*y*iris;
    float floorY= -.265+.037*sin(2.*sweep);
    float floorPart=1.-smoothstep(floorY-.023,floorY+.019,h);
    float arch=abs(h-floorY)*.87-.137;
    float rail=arch+.026*cos(5.*a);
    // Warm and cold illumination through the outer windows.
    float pane=smoothstep(-.824,.749,sin(3.*x+2.08+turn*1.54));
    vec3 glow=mix(wall,wash,pane*(.49+.51*depths.y));
    float cone=.923+.061*cos(12.*sweep);
    float sky=exp(-4.83*(arch-.145)*(arch-.145))*cone;
    float shafts=pow(.5+.5*cos(a*9.+.29*h),4.)+pow(.5+.5*cos(sweep*11.-h*.3),5.)*.68;
    float nearLeaves=(x*.931+turn*1.235)*3.819718;
    float columns=(x+.432*turn)*11.45916;
    float vane=panelGap(columns,.072,.233);
    float pillars=panelGap(nearLeaves,.034,.039);
    float fillet=panelGap(nearLeaves-.045,.002,.017);
    float stripe=panelGap(columns+.187,.008,.095);
    float light=(.39*sky+.327*shafts*sky+.069*stripe)*(.84+.2*haze);
    vec3 glass=glow*(light*(1.-.4*vane)+.24*exp(-17.*arch*arch));
    glass+=.083*wall*sky+.073*vec3(.849,.91,.938)*stripe;
    glass*=1.-.69*pillars;
    glass+=glow*.138*fillet;
    float blades=panelGap(sweep*8.117+arch*.51,.038,.031);
    float high=brassLine(rail-.36,.012,.028);
    float sill=brassLine(rail+.074,.014,.014);
    glass*=1.-.49*max(high,sill);
    glass+=.234*glow*brassLine(rail-.332,.0015,.012);
    glass+=mix(wall,wash,.4)*.591*brassLine(rail+.102,.0012,.008)*(.5+.5*stripe);
    glass*=1.-.432*aisle.x*blades;
    glass*=1.-.25*aisle.y*panelGap(arch*21.4+.52*sin(sweep),.051,.184);
    glass*=1.-.48*floorPart;
    vec2 diff=screenUV-centerUV;
    diff.y*=min(1.115,screen.y/screen.x);
    float radius=length(diff);
    // Keep the specimen itself in the shade. Both the optical centre and
    // the surrounding architecture follow Studio's camera controls.
    float outer=smoothstep(.121,.434,radius);
    float beam=.434+.566*smoothstep(.21,.71,screenUV.y);
    float station=.467+.44*outer+.129*depths.z;
    float edge=smoothstep(.008,.167,screenUV.y)*smoothstep(.0,.18,1.-screenUV.y);
    return glass*station*(.19+.81*edge)*beam;
  }
`;
