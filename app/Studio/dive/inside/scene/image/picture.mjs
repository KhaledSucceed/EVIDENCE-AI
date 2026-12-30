import {T,group,geo,v,TAU,ease,mix,ink,copper,aqua,white,dial,lenses,fibres,halos,uniforms} from '../optical.mjs';
import {qualityLens} from './quality-lens.mjs';
import {colours,fixed,numId,plus,clamp} from '../../core/route.mjs';

const pitch=.021,dim=[320,180],hues=[ink.blue,[.31,.97,.53],ink.red];
const marker=(x,y)=>v((x-159.5)*pitch,(89.5-y)*pitch,0);
import {intensity} from './samples.mjs';
import {pixelInstrument} from './public-pixel.mjs';
export function picture(scene){
 const quality=qualityLens(scene),sample=group(scene,0,0,-11),plate=group(sample),image=pixelInstrument(plate);
 const balls=lenses(sample,18),lines=fibres(sample,38,24),glow=halos(sample,23);
 const scale=intensity(sample),filter=dial(sample),halo=dial(plate);
 const paths=group(scene,0,0,-22),wire=fibres(paths,140,25),ends=lenses(paths,90),bloom=halos(paths,50);
 const orbit=dial(paths,copper),lens=dial(paths);
 function sampleImage(ctx,d){
   const {o,p,t,mark,settings:s,pick}=ctx;
   const i=Math.round(p),r=d.trace,ch=o.ch,c=hues[ch],pt=marker(r.x,r.y);
   image.draw(ctx,d);
   const alpha=ease(1.73,1.94,p)*(1-ease(2.31,2.71,p));
   const from=ease(2.19,2.99,p),opening=ease(3.11,3.88,p),patch=ease(4.11,4.93,p);
   const out=1-ease(5.16,5.71,p),close=ease(3.02,3.65,p);
   const detail=ease(2.13,2.72,p)*out;
   const interest=pt.clone().add(v(0,0,.018));
   glow.start();balls.start();lines.start();
   const lift=alpha+ease(5.45,5.96,p)*(1-ease(6.17,6.43,p));
   halo(interest,.176,lift*.91,0,0,-t*.045,copper);
   // Each independent colour layer is anchored to the same source coordinate.
   for(let b=0;b<3;b++){
     const dz=1-b;
     const edge=image.atChannel(b,pt);
     const pre=pt.clone().add(v(-.91+(b===ch?0:-.156),(1-b)*.66,1.13+.227*(b-1)));
     const spot=edge.clone().lerp(pre,ease(3.58,3.883,p));
     const next=pt.clone().add(v(.652,.05,.96)),f=detail*(1-patch);
     const big=ch===b;
     const size=.088+opening*(big?.104:.058);
     if(b<2&&f>.01){
       lines.arc(edge,image.atChannel(b+1,pt),v(0,0,0),white,.0081,detail*(1-opening)*.81,.34,b*.52)
     }
     if(f>.015){
       balls.lens(spot,size*f,hues[b],r.before[b]/255,big?1:.29,b);
       glow.halo(spot,1.17,hues[b],f*(big?.63:.32));
       pick(sample,spot,.19,'channel',b,colours[b]);
       if(i===3)mark(sample,spot,'channel'+b,colours[b],r.before[b]+' / 255',{kind:'channel',value:b,
          active:big,dy:b===0?21:-28,priority:big?6:4});
       if(i===4)mark(sample,spot,'channel'+b,colours[b],String(r.before[b]),{kind:'channel',value:b,active:big,
          align:'start',dx:-24,dy:0,priority:big?6:4});
       if(big&&opening>0)lines.arc(spot,next,v(.074,.11*(1-b),.18),hues[b],.015,f*opening,.91,b*.12)
     }
   }
   const result=pt.clone().add(v(.652,.05,.96)),pass=opening*(1-patch);
   if(pass>.005){
      balls.lens(result,.24*pass,c,r.adjusted[ch]/255,1);
      glow.halo(result,1.61,c,.54*pass);
      if(i===4)mark(sample,result,'corrected','Adjusted',String(r.adjusted[ch]),{dy:0,active:true,priority:6})
   }
   scale(ctx,result,c,r.before[ch],r.adjusted[ch],pass);

   const finish=pt.clone().add(v(1.46,-.07,1.02));
   const strength=patch*out;
   if(strength>.001){
     const tiles=r.patch.flat(),weights=r.kernel.flat(),den=r.filter==='Gaussian'?16:9;
     for(let k=0;k<9;k++){
        const val=tiles[k][ch],w=weights[k];
        const xy=k%3-1,yy=1-Math.floor(k/3);
        const site=pt.clone().add(v(xy*pitch,yy*pitch,.06));
        site.lerp(pt.clone().add(v(.677*xy-.59,.734*yy,1.31+.224*xy-.37*yy+.17*(val/255))),strength);
        const radius=(.087+.24*w)*strength,active=o.tap===k;
        balls.lens(site,radius*(active?1.18:1),active?copper:c,val/255,active?1:.23,k*.74);
        glow.halo(site,radius*6,c,active?.62:.28);
        lines.arc(site,finish,v(.269,.151*yy,.11-.42*xy),active?copper:c,.005+.048*w,strength*(active?1:.44),val===0?0:1,k*.12);
        if(i===5){
          pick(sample,site,.19,'tap',k,'Neighbour '+(k+1));
          mark(sample,site,'cell'+k,String(val),'× '+Math.round(w*den)+'/'+den,{
            kind:'tap',value:k,active,cell:true,priority:active?9:k===4?8:5,dy:0})
        }
     }
     balls.lens(finish,.21*strength,aqua,r.after[ch]/255,1);
     glow.halo(finish,1.48,aqua,.62*strength);
     if(i===5)mark(sample,finish,'answer','Output',String(r.after[ch]),{dy:38,priority:9,active:true})
   }
   filter(finish,.36,strength*.73,-.091,.33,t*.088,ink.teal);
   balls.draw(t,1,s.light);glow.show(1);lines.draw(t,1,t*.34*s.path+p*.73,false,s.light)
 }
 function exceptions(ctx,r){
   const {o,p,t,mark,pick,settings:s}=ctx;
   const alpha=(1-quality(ctx))*(1-ctx.seam)*ease(6.133,6.489,p)*(1-ease(7.24,7.91,p));
   paths.visible=alpha>0&&!!r;
   if(!paths.visible)return;
   ends.start();wire.start();bloom.start();
   const results=r.images.rows;
   const rows=Array.from({length:40},(_,i)=>results[15*i+o.blue]);
   const deltas=rows.map(x=>x[6]-x[3]);
   const max=Math.max(...results.filter((row,i)=>i%15===0||i%15===2).map(row=>Math.abs(row[6]-row[3])),1);

   let prev,end0;
   for(let i=0;i<40;i++){
      const delta=deltas[i],y=delta/max*1.81;
      const a=(i-19.5)/39*2.04;
      const p0=v(Math.sin(a)*3.85,o.blue===0?-.27:-1.94,1.89-2.92*Math.cos(a));
      const p1=p0.clone().add(v(0,y,0));
      const sel=i===o.source;
      const c=delta>=0?aqua:copper;
      wire.arc(p0,p1,v(),c,sel?.039:.012,sel?.98:.67,.6,-i*.007);
      if(prev)wire.arc(prev,p0,v(),white,.008,.67,0);
      if(end0)wire.arc(end0,p1,v(),c,.005,.27,0);
      ends.lens(p1,sel?.117:.054,c,sel?1:.53,sel?1:.27,i*.37);
      bloom.halo(p1,sel?.89:.46,c,sel?.69:.35);
      ends.lens(p0,.023,white,.56,0);
      if(Math.abs(p-7)<.39){
         pick(paths,p1,.092,'pair',i,'Source '+numId(i));
         if(sel)mark(paths,p1,'pair','Frame '+numId(i),plus(delta,2)+' dB',{priority:9,active:true,dy:y<0?25:-23});
         if(i===0||i===39)mark(paths,p0,'pair'+i,numId(i),'',{small:true,dy:y>0?17:-17})
      }
      prev=p0;end0=p1
   }
   const gate=(1-ease(6.53,7,p))+ease(7.05,7.66,p);
   orbit(v(0,0,-1),2.9,gate*alpha*.35,.62,.39,t*.02);
   lens(v(0,0,-1),2.47,gate*alpha*.39,.28,-.16,-t*.037);
   ends.draw(t,alpha,s.light);wire.draw(t,alpha,t*.23*s.path+p,false,s.light);bloom.show(alpha)
 }
 return {pickImage:()=>null,draw(ctx){
   const {p,api}=ctx,data=api.ready('frame'),d=api.ready('observations');
   sample.visible=p>=1.38&&p<6.91&&!!data;

   if(sample.visible)sampleImage(ctx,data);
   exceptions(ctx,d)
 }}
}
