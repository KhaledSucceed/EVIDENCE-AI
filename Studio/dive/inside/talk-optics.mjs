import {plates61} from './plates61.mjs';
import {loom61} from './loom61.mjs';
// One optical bench on the existing camera. The geometry is in display units.
// Only measured rows are drawn for photographs. A strip is a synthetic fixture.
import {T,v,group,TAU,ink,aqua,copper,white,halos,lenses,fibres,dial} from './optical.mjs';
export function makeInstrument(parent){
 const reader=loom61(parent);
 const pivot=group(parent),g=group(pivot),dots=lenses(g,142),tails=fibres(g,186,20),fog=halos(g,70);
 const dialA=dial(g),dialB=dial(g,copper,72),zero=v();
 const plates=plates61(g);
 const x=col=>4.1*(col/639-.5);
 const colRGB=rgb=>rgb.map(x=>Math.max(.025,x/255));
 const colours=[ink.red,[.29,.92,.49],ink.blue];
 const bar=(a,b,c=aqua,w=.012,f=.75,bow=zero,flow=0)=>tails.arc(a,b,bow,c,w,f,flow,0);
 function point(a,colour=aqua,rad=.08,lit=false){
   dots.lens(a,rad,colour,lit?1:.65,lit?1:.35);
   if(lit)fog.halo(a,rad*7,colour,.55);
 }
 return (ctx,z)=>{
   const text=z.kind==='readback';
   reader(ctx,text?z:null);pivot.visible=!text;
   if(text)return;
   const {camera,frustum,focus,t,settings:s,p,compact,mark,pick}=ctx;
   pivot.position.copy(focus);pivot.quaternion.copy(camera.quaternion);
   pivot.scale.setScalar(frustum*(compact?.9:.464)/5);
   const sway=Math.sin(t*.44)*.066,travel=p-Math.round(p);
   g.rotation.set(-.08+.12*Math.sin(p*.81)+.18*travel,.13*Math.sin(p*.68)+sway-.37*travel,.023*Math.sin(p+t*.2),'YXZ');
   const label=(a,heading,text,active=false,dy=-22)=>mark(g,a,heading,heading,String(text),{priority:active?10:8,active,dy});
   const touch=(a,j,txt)=>pick(g,a,.24,'talk',j,txt);
   dots.start();tails.start();fog.start();
   dialA(v(0,0,-.32),1.86,.275,.04,.04,t*.012);
   dialB(v(0,0,-.36),1.69,.18,-.07,.04,-t*.019);
   if(plates(ctx,z,{label,bar,point,colours,colRGB})){
     dots.draw(t,1,s.light);tails.draw(t,1,t*.25*s.path+p*.91,false,s.light);fog.show(1);return
   }
   if(z.kind==='water'){
     // One ring per water type, one lens per level.
     for(let a=0;a<3;a++){
       const c=colRGB(z.items[a*5+3].rgb),h=(1-a)*1.02;
       let last;
       for(let j=0;j<=32;j++){
         const theta=TAU*j/32+Math.PI*.12,f=v(1.62*Math.cos(theta),h+.25*Math.sin(theta),.86*Math.sin(theta));
         if(last)bar(last,f,c,.011,.4);
         last=f;
       }
       for(let b=0;b<5;b++){
          const j=5*a+b,item=z.items[j],angle=TAU*b/5-2.14;
          const pt=v(1.62*Math.cos(angle),h+.25*Math.sin(angle),.86*Math.sin(angle));
          const lit=j===z.id;
          point(pt,colRGB(item.rgb),lit?.23:.146,lit);touch(pt,a,item.water);
          if(b===3)label(pt,item.water,item.level,lit,a===2?24:-22);
       }
     }
   }else if(z.kind==='colour'){
     const initial=v(0,-1.1,.48),other=v(0,1.18,-.32);
     point(initial,colRGB(z.rgb),.29,true);point(other,colRGB(z.best.rgb),.26,true);
     label(initial,'Case '+z.id,z.water,true,34);label(other,'Closest',z.closest,false,-30);
     for(const [i,a]of z.rgb.entries()){
       const pt=v((i-1)*1.38,-.08+(a/255)*.57,.14),c=colours[i];
       bar(initial,pt,c,.008+a*.00018,.84,v((i-1)*.24,-.13,.18),.66);
       bar(pt,other,c,.008+z.best.rgb[i]*.00018,.84,v((i-1)*.24,.12,-.15),.52);
       point(pt,c,.10+.137*(a/255),true);
       label(pt,'RGB'[i],a.toFixed(1),false,i===1?26:-22)
     }
   }else if(z.kind==='edge'){
     const signals=[z.clean,z.compare?z.sharp:z.blur],names=z.compare?['Clean','Sharp']:['Clean','Blur'];
     for(let a=0;a<2;a++){
       let prev;
       for(const [i,b]of signals[a].entries()){
         const sel=i===z.k,c=a?copper:aqua;
         const at=v((i-4)*.425,(b-128)*.022+(a?.42:-.42),a?.21:-.22);
         if(prev)bar(prev,at,c,.025,.88);
         point(at,c,sel?.14:.058,sel);
         if(sel)label(at,names[a],b,true,a?-28:29);
         if(i===3||i===4)touch(at,4-i,'Inspect column '+i);
         prev=at
       }
     }
   }else if(z.kind==='patch'){
     const end=v(1.44,0,.08);
     for(let i=0;i<9;i++){
       const pt=v(-.95+((i%3)-1)*.686,(1-Math.floor(i/3))*.715,.11+z.patch[i]/590);
       const active=i===4,c=active?copper:aqua;
       point(pt,c,.093+.076*z.patch[i]/255,active);
       bar(pt,end,c,.011,active?.65:.32,v(.02,.14*(i-4),-.41),.45);
       if(active)label(pt,'Input',z.patch[i],true,29)
     }
     point(end,aqua,.22,true);label(end,'Median',z.sorted[4],true,-34);
   }else if(z.kind==='strips'){
     for(const [lo,hi]of z.spans){
       for(let k=0;k<=18;k++){
         const u=lo+(hi-lo)*k/18;
         bar(v(x(u),-1.21,.04),v(x(u),1.21,.04),aqua,k%18?.016:.027,k%18?.18:.82)
       }
       const spot=v(x((lo+hi)/2),1.21,.04);
       point(spot,aqua,.069);label(spot,'Centre',(lo+hi)/2)
     }
     const c=z.x==null?ink.red:copper,top=v(x(z.fit),1.4,.18),foot=v(x(z.fit),-1.45,.18);
     bar(top,foot,c,.023,.95,zero,.35);point(foot,c,.11,true);point(top,c,.07);
     label(foot,'Fit',z.fit,true,27)
   }else if(z.kind==='cross'){
     if(!z.bounds){
        for(const [a,why]of z.attempts.entries()){
          const at=v((a-.5)*2.05,0,0);
          point(at,ink.red,.13,true);label(at,'Attempt '+(a+1),why==='clipped_region'?'clipped':'split',true,31);
          for(let k=0;k<28;k++){
            const pos=k=>v(at.x+.65*Math.cos(k*TAU/32),.65*Math.sin(k*TAU/32),0);
            bar(pos(k),pos(k+1),ink.red,.017,.67)
          }
        }
     }else for(const [i,[lo,hi]]of z.bounds.entries()){
        const c=(i?z.bottom:z.middle)?aqua:ink.red,h=i?-.63:.63;
        const l=v(x(lo),h,.07),r=v(x(hi),h,.07),m=v(x(i?z.x:z.mid),h,.07);
        bar(v(x(0),h,0),v(x(639),h,0),white,.011,.35);
        for(let k=0;k<=32;k++)bar(v(x(k*639/32),h-.06,0),v(x(k*639/32),h+(k%4?.01:.095),0),white,.006,.44);
        bar(l,r,c,.048,.76);point(l,c,.072);point(r,c,.072);point(m,copper,.137,true);
        label(m,'y '+(i?359:180),'x '+(i?z.x:z.mid),true,i?27:-25)
     }
   }else if(z.kind==='block'){
     for(let k=0;k<64;k++){
       const pt=v((k%8-3.5)*.29-1.06,(3.5-Math.floor(k/8))*.29,-.11);
       point(pt,aqua,.066*z.level/128);
       const a=v(1.37+(k%8-3.5)*.17,(3.5-Math.floor(k/8))*.17,.28);
       point(a,k===0?copper:white,k===0&&z.dc?.115:.021,!k&&!!z.dc);
       if(k%8===7)bar(pt,v(.775,.595,.28),copper,.008,.32,v(.12,.25,-.2),.52)
     }
     label(v(-1.04,-1.15,0),'8 × 8',z.level,false,23);label(v(.775,.595,.28),'DCT',z.dc,true,-29);
   }else if(z.kind==='attention'){
     const eye=v(0,-1.09,.3);
     for(const [i,w] of z.weights.entries()){
       const m=i/(z.weights.length-1)-.5,pt=v(m*3.79,.47+.58*Math.cos(4*m),-.45*Math.cos(m*3));
       const c=i===z.hot?copper:aqua;
       point(pt,c,.068+.26*w,i===z.hot);
       bar(eye,pt,c,.008+.119*w,.79,v(m*.86,-.27,.125),.61);
       label(pt,z.words[i],(w*100).toFixed(1)+'%',i===z.hot,i%2?-35:24);
     }
     point(eye,white,.215,true);label(eye,'Query',z.words[0],true,36)
   }else if(z.kind==='verdict'){
     for(const [i,{label:word,p:prob}] of z.raw.entries()){
       const left=v(-1.62,1.01-i*.98,0),right=v(1.62,left.y,0);
       const m=left.clone().lerp(right,prob),c=z.expected===word?aqua:ink.red;
       bar(left,right,white,.014,.28);bar(left,m,c,.048,.81,zero,.52);
       point(left,c,.058);point(m,c,.121,true);
       label(left,['Original','Paired','Counts'][i],word,false,-23);
       label(m,'',(prob*100).toFixed(2)+'%',i===1,compact?-23:24)
     }
   }
   dots.draw(t,1,s.light);tails.draw(t,1,t*.25*s.path+p*.91,false,s.light);fog.show(1)
 }
}
