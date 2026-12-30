// Optical comparison for the last shot. A single texture belongs to a single
// renderer. Labels, intervals and marks exist even on a copy without images.
import {T} from './optical.mjs';
import {lookup,instrumentHere} from './ruler61.mjs';
export function comparator(){
 let skin,key,view=null;
 function build(q){
   const {id,truth,raw,corrected}=q;
   const canvas=document.createElement('canvas');
   canvas.width=canvas.height=660;
   const ctx=canvas.getContext('2d');
   const first=160,cols=100,px=600/cols,place=x=>30+(x-first+.5)*px;
   const low=place(truth-25),high=place(truth+25),cx=place(truth);
   skin=new T.CanvasTexture(canvas);
   skin.generateMipmaps=true;
   skin.minFilter=T.LinearMipmapLinearFilter;
   skin.magFilter=T.LinearFilter;
   const paint=(imgs=null)=>{
      ctx.fillStyle='#041923';ctx.fillRect(0,0,660,660);
      for(let k=0;k<2;k++){
        const reading=k?corrected:raw,sy=k?344:130,x=place(reading.x);
        const tint=reading.bottom?'#89ffe4':'#ff9869';
        if(imgs){
          ctx.imageSmoothingEnabled=false;
          ctx.drawImage(k?imgs.right:imgs.left,first,329,cols,31,30,sy,600,186);
        }else{
          ctx.fillStyle='#113641';ctx.fillRect(30,sy,600,186)
        }
        ctx.fillStyle='rgba(1,15,24,.43)';ctx.fillRect(30,sy,600,186);
        ctx.fillStyle='rgba(49,221,172,.22)';ctx.fillRect(low,sy,high-low,186);
        ctx.fillStyle='#67eecc';
        for(const edge of [low,high])for(let i=0;i<7;i++)ctx.fillRect(edge-3,sy+2+i*26,6,15);
        ctx.fillStyle='#ecfff5';ctx.fillRect(cx-2,sy+12,4,168);
        for(let j=-3;j<=3;j++)ctx.fillRect(cx+j*60-3,sy+156,6,20);
        ctx.lineWidth=16;ctx.strokeStyle='#031824';ctx.beginPath();ctx.moveTo(x,sy+10);ctx.lineTo(x,sy+180);ctx.stroke();
        ctx.lineWidth=9;ctx.strokeStyle=tint;ctx.stroke();
        ctx.beginPath();ctx.arc(x,sy+102,20,0,2*Math.PI);ctx.fillStyle=tint;ctx.fill();
        ctx.lineWidth=7;ctx.strokeStyle='#031823';ctx.stroke();
        ctx.textAlign='center';ctx.font='bold 61px Arial, sans-serif';
        ctx.fillStyle=tint;ctx.fillText(k?'After':'Input',330,k?591:101);
      }
      skin.needsUpdate=true;
      view={id,kind:imgs?'pixels':'scale',crop:[first,329,cols,31],truth,markers:[raw.x,corrected.x]};
   };
   paint();
   if(instrumentHere())lookup(id,'corrected',()=>key===id).then(result=>{
     if(key!==id||result?.before.x!==raw.x||result.after.x!==corrected.x)return;
     if(result.before.bottom!==raw.bottom||result.after.bottom!==corrected.bottom)return;
     paint(result.imgs);
     document.dispatchEvent(new Event('registered61'))
   }).catch(()=>{}); // The ruler remains fully specified with the retained numbers.
 }
 return q=>{
   if(key!==q.id){key=q.id;skin?.dispose();build(q)}
   return {map:skin,view}
 }
}
