// Magnified observations for the short presentation. Cache the most recent
// three numbered archive comparisons in RAM. No upload can enter this cache.
export const instrumentHere=()=>location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname)&&!document.documentElement.hasAttribute('data-static60');
const recent=new Map();
let queue=Promise.resolve();
const valid=(before,after)=>['x','mid','middle','bottom','both'].every(k=>before[k]===after[k]);
const num=x=>x==null?'Held':x.toFixed(1)+' px';
export async function lookup(id,stage,live){
 const key=id+':'+stage;
 if(recent.has(key))return recent.get(key);
 const work=async()=>{
   if(!live())return;
   if(recent.has(key))return recent.get(key);
   const res=await fetch('/api/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,stage}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});
   if(!res.ok)throw Error('Frame unavailable');
   const q=await res.json();
   if(q.id!==id||q.stage!==stage||q.motor_output!==false||q.width!==640||q.height!==360)throw Error('Frame mismatch');
   const imgs={};
   await Promise.all(['left','right','leftMask','rightMask'].filter(k=>q[k]).map(async k=>{
     const img=imgs[k]=new Image();
     if(!q[k].startsWith('data:image/png;base64,'))throw Error('Expected a local pixel plane');
     img.src=q[k];await img.decode();
     if(img.naturalWidth!==640||img.naturalHeight!==360)throw Error('Scale mismatch')
   }));
   const entry={imgs,before:q.before,after:q.after,metrics:q.values};
   if(recent.size>=3)recent.delete(recent.keys().next().value);
   recent.set(key,entry);
   return entry;
 };
 const result=queue.then(work);
 queue=result.catch(()=>{});
 return result
}
function rows(host,entry,view){
 const {r,a,b,first,next,row,full,mask}=view;
 if(!valid(a,entry.before)||!valid(b,entry.after))throw Error('The run changed.');
 const bottom=row==='bottom',y=bottom?359:180,m=bottom?'x':'mid';
 // Both strips use the same crop rectangle. Reference spans and exact pixel
 // centres are drawn in image coordinates, independently from the fitting code.
 const spans=bottom?[[r.truth-25,r.truth+25]]:r.middle_runs;
 const values=[...spans.flat(),a[m],b[m]].filter(Number.isFinite);
 const left=Math.min(...values),right=Math.max(...values);
 const size=full||!values.length?640:Math.min(640,Math.max(134,Math.ceil(right-left+58)));
 const start=size===640?0:Math.max(0,Math.min(640-size,Math.floor((left+right-size)/2)));
 const x=col=>(col+.5-start)*640/size;
 const height=Math.round(size*160/640),sourceY=bottom?360-height:y-Math.floor(height*.6);
 const at=bottom?159:(y+.5-sourceY)*160/height;
 const panels=[['left',a,first],['right',b,next]];
 const layer=mask?'Mask':'';
 for(const [side,z,name] of panels){
   const coordinate=z[m],fit=z[row]?'Hit':'Miss';
   const detail=document.createElement('div');
   detail.className='slit61';
   const canvas=document.createElement('canvas');
   canvas.width=640;canvas.height=160;
   canvas.setAttribute('role','img');canvas.setAttribute('aria-label',name+' · y '+y+' · '+num(coordinate)+(coordinate==null?'':' · '+fit));
   const g=canvas.getContext('2d');
   g.imageSmoothingEnabled=false;
   g.drawImage(entry.imgs[side+layer],start,sourceY,size,height,0,0,640,160);
   const line=(x1,y1,x2,y2,colour,w)=>{
     g.strokeStyle=colour;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()
   };
   line(0,at,640,at,'#fff8',1.7);
   for(const [l,h] of spans){
     const x0=x(l-(bottom?0:.5)),x1=x(h+(bottom?0:.5));
     g.fillStyle='#0a2e2e80';g.fillRect(x0,at-22,x1-x0,22);
     line(x0,at-5,x1,at-5,'#63f0c8',8);
     for(const px of [x0,x1])line(px,at-22,px,at,'#95ffdd',2)
   }
   if(bottom)line(x(r.truth),at-32,x(r.truth),at,'#fff9e9',3);
   if(coordinate!=null){
     const px=x(coordinate);
     line(px,at-68,px,at,'#081920',7);
     line(px,at-68,px,at,'#ffbe73',3);
     g.beginPath();g.moveTo(px,at);g.lineTo(px-13,at-21);g.lineTo(px+13,at-21);g.closePath();g.fillStyle='#ffc889';g.fill();
     g.strokeStyle='#201f14';g.lineWidth=2;g.stroke();
   }
   const tag=document.createElement('span');tag.textContent=name;
   const label=document.createElement('b');
   label.textContent=num(coordinate)+(coordinate==null?'':' · '+fit);
   label.classList.toggle('miss61',!z[row]);
   detail.append(canvas,tag,label);
   host.append(detail)
 }
 const axis=document.createElement('div');axis.className='axis61';
 const tick=label=>{const e=document.createElement('span');e.textContent=label;axis.append(e)};
 tick('x '+start);tick('Row '+y+' · '+(mask?'Region masks':'Image crops'));tick(start+size-1+' px');
 host.append(axis)
}
function storage(host,entry,view){
 const {metrics,imgs}=entry,{r,trial,stage,zoom}=view;
 if(!metrics||trial.bytes!==metrics.bytes||Math.abs(trial.ssim-metrics.ssim)>1e-8)throw Error('Different encoder');
 const split=document.createElement('div');
 split.className='storage61';
 const title=zoom?'6× detail':'Full view';
 const canvas=document.createElement('canvas');
 canvas.width=640;canvas.height=360;
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Case '+r.id+' · '+title+' · Corrected frame on left, decoded '+stage+' on right');
 const slider=document.createElement('input');
 slider.type='range';slider.min=0;slider.max=100;slider.value='50';slider.id='jpegSplit61';
 slider.setAttribute('aria-label','Wipe between corrected pixels and decoded JPEG');
 const g=canvas.getContext('2d');
 const width=zoom?640/6:640,height=zoom?60:360;
 const cx=Math.floor(Math.max(0,Math.min(640-width,(r.corrected.mid??320)-width/2)));
 const cy=zoom?150:0;
 const draw=()=>{
   const ratio=Number(slider.value);
   const at=ratio/100*640;
   g.imageSmoothingEnabled=false;
   g.drawImage(imgs.right,cx,cy,width,height,0,0,640,360);
   g.save();g.beginPath();g.rect(0,0,at,360);g.clip();
   g.drawImage(imgs.left,cx,cy,width,height,0,0,640,360);g.restore();
   g.fillStyle='#effff7';g.fillRect(at-1,0,2,360);
   slider.setAttribute('aria-valuetext',ratio+'% before, '+(100-ratio)+'% decoded');
   split.style.setProperty('--at61',ratio+'%')
 };
 slider.addEventListener('input',draw);
 const label=document.createElement('div');
 label.className='labels61';
 for(const text of ['Before',title,'Decoded '+stage]){
   const e=document.createElement('span');e.textContent=text;label.append(e)
 }
 const knob=document.createElement('i');knob.setAttribute('aria-hidden','true');knob.textContent='↔';
 split.append(canvas,label,knob,slider);host.append(split);draw()
}
export async function registerSurface(root,view){
 const {r,stage}=view,id=r.id;
 const mat=root.querySelector('.p59-mat,.archive59');
 if(!mat)return;
 const surface=document.createElement('div');
 surface.className='fresh61';
 surface.setAttribute('role','status');
 surface.textContent='Checking these pixels against the saved run…';
 mat.after(surface);
 const alive=()=>surface.isConnected;
 try{
   const entry=await lookup(id,stage,alive);
   if(!alive())return;
   surface.replaceChildren();
   if(view.trial)storage(surface,entry,view);else rows(surface,entry,view);
   surface.removeAttribute('role');
   surface.dataset.attested=stage;
   mat.hidden=true;
   if(!matchMedia('(prefers-reduced-motion:reduce)').matches)
     surface.animate([{opacity:.66},{opacity:1}],{duration:210});
 }catch{
   if(!alive())return;
   surface.replaceChildren('Live view unavailable. Showing the saved measurements.');
   surface.classList.add('failed61');
   const retry=document.createElement('button');retry.textContent='Retry';
   retry.onclick=()=>{surface.remove();registerSurface(root,view)};
   surface.append(retry);
 }
}
