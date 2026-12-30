// Pages transport for CP61. The desktop and the web viewer share the course
// presets and loupe. No photograph, name or working copy leaves the tab.
import {prepare,copy} from './working-copy.mjs';
import {traceWindow,facts,gridMarkup,gridButtons} from './loupe61.mjs';
import {read} from './replay-bank.mjs';
import './code-window.mjs?v=60';
const by=id=>document.getElementById(id);
const readJSON=async(path,pin,signal)=>JSON.parse(new TextDecoder().decode(await read(path,pin,signal)));
const names=['Input','Adjusted','Filtered'];
const f=Math.fround;
const reflect=(n,N)=>n<0?1:n>=N?N-2:n;
// DIP/main.py 63–104 and 480–512. Work only on the decoded 8-bit RGB
// buffer. Clip and truncate after the float32 point operation, before blur.
export function stages(source,preset){
 const {width:w,height:h,data:src}=source;
 if(w<3||h<3||src.length!==w*h*4)throw Error('Choose a larger picture.');
 const gauss=preset.filter==='Gaussian',den=gauss?16:9;
 if(!gauss&&preset.filter!=='Mean')throw Error('Unsupported preset.');
 const kernel=gauss?[[1,2,1],[2,4,2],[1,2,1]]:[[1,1,1],[1,1,1],[1,1,1]];
 const point=new ImageData(w,h),out=new ImageData(w,h),p=point.data,d=out.data;
 const maps=preset.gain.map((g,k)=>Uint8Array.from({length:256},(_,v)=>
   Math.min(255,Math.max(0,f(f(v*f(g))+f(preset.offset[k]))))));
 for(let i=0;i<src.length;i+=4){
   if(src[i+3]!==255)throw Error('This image has transparent pixels. Use an opaque JPEG or PNG.');
   p[i]=maps[2][src[i]];p[i+1]=maps[1][src[i+1]];p[i+2]=maps[0][src[i+2]];
   p[i+3]=d[i+3]=255;
 }
 for(let y=0;y<h;y++){
   const a=4*w*reflect(y-1,h),b=4*w*y,c=4*w*reflect(y+1,h);
   for(let x=0;x<w;x++){
     const l=reflect(x-1,w)*4,m=x*4,r=reflect(x+1,w)*4;
     for(let k=0;k<3;k++){
       const edge=p[a+l+k]+p[a+r+k]+p[c+l+k]+p[c+r+k];
       const axial=p[a+m+k]+p[c+m+k]+p[b+l+k]+p[b+r+k];
       d[b+m+k]=Math.round((edge+(gauss?2:1)*axial+(gauss?4:1)*p[b+m+k])/den);
     }
   }
 }
 return {planes:[source,point,out],info:{width:w,height:h,filter:preset.filter,
   trace:{border:'reflect-101',filter:preset.filter,kernel:kernel.map(a=>a.map(t=>t/den))}}}
}
async function decode(blob,example=false){
 const img=new Image(),url=URL.createObjectURL(blob);
 try{
   img.src=url;await img.decode();
   const w=img.naturalWidth,h=img.naturalHeight;
   if(w<3||h<3||w*h>12000000)throw Error('Invalid size');
   const factor=Math.min(1,1280/Math.max(w,h));
   const canvas=document.createElement('canvas');
   canvas.width=Math.round(factor*w);canvas.height=Math.round(factor*h);
   if(Math.min(canvas.width,canvas.height)<3)throw Error('Small dimension');
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,canvas.width,canvas.height);
   return {image:ctx.getImageData(0,0,canvas.width,canvas.height),label:example?'Synthetic calibration target':factor<1?'Resized in this tab':'Your image'}
 }catch{throw Error('Could not decode that picture. Choose an opaque JPEG or PNG.')}
 finally{URL.revokeObjectURL(url)}
}
export function photo(body,open,signal){
 let input,run=0,current,mode=2,water='green',channel=1,grid=0,x=0,y=0,copyRequest,profile;
 body.innerHTML=`<div class="source61 browserbar61">
   <input type="file" id="file61" accept="image/jpeg,image/png,image/webp" hidden>
   <button type="button" id="choose61" class="primary61">Choose photo ↗</button>
   <select aria-label="Colour preset" id="water61"><option value="green">Green</option><option value="blue">Blue</option><option value="cloudy">Cloudy</option></select>
   <button type="button" id="target61">Use target</button><button id="remove61" disabled>Clear</button>
   <button type="button" data-page61="mission">Review 410 ↗</button>
   <button id="make61" hidden>Make a copy</button></div>
   <div role="status" id="alertWeb61"></div>
   <div class="websplit61" id="webStudio61" hidden>
    <section>
      <div class="switch61">${names.map((v,i)=>`<button data-plane61="${i}">${v}</button>`).join('')}</div>
      <div class="webglass61"><canvas id="fresh61" tabindex="0" aria-label="Select a pixel using touch or the arrow keys"></canvas><i aria-hidden="true"></i></div>
      <p id="captionWeb61"></p><p>Click the picture or use the arrow keys. Shift moves ten pixels.</p>
      <details><summary>What does this measure?</summary><p>Choose, paste or drop an opaque picture. This browser works on a decoded copy up to 1,280 px along the long side. Colour handling, rotation and resizing can change the input. With no reference we cannot grade quality or location. This exercise has no detector or actuator.</p>
       <p>DIP FULL Lec pp. 332–334 and 419–446. <a href="./app/DIP/main.py#L63-L104">Point and filter</a> · <a href="./app/DIP/main.py#L480-L512">Pixel trace</a></p></details>
    </section>
    <section id="pixel61"><div id="patch61"></div><div id="gridbar61"></div><div id="webfacts61"></div></section>
   </div>`;
 const choose=by('file61'),studio=by('webStudio61'),canvas=by('fresh61'),msg=by('alertWeb61'),ask=by('make61'),waterBox=by('water61'),erase=by('remove61');
 const put=(status,error=false)=>{msg.textContent=status;msg.classList.toggle('bad61',error)};
 const busy=()=>{copyRequest=null;ask.hidden=true;erase.disabled=false;put('Reading in this tab…');return ++run};
 const fresh=stamp=>stamp===run&&!signal.aborted;
 const presets=readJSON('app/DIP/paired/scores.json','cc13ccbad7c932e373e29a754b144e55b7e6609ef1d8738fe1f5249249799e12',signal)
   .then(v=>v.presets).catch(()=>null);
 function measure(){
   if(!current)return;
   const t=traceWindow(current.info,current.planes,x,y,channel);
   by('patch61').innerHTML=gridMarkup(t,grid);by('webfacts61').innerHTML=facts(t,profile);
   by('gridbar61').innerHTML=gridButtons(grid);
   const dot=canvas.nextElementSibling;
   dot.style.left=((x+.5)*100/canvas.width)+'%';dot.style.top=((y+.5)*100/canvas.height)+'%';
 }
 function paint(){
   if(!current)return;
   canvas.width=current.info.width;canvas.height=current.info.height;
   canvas.getContext('2d').putImageData(current.planes[mode],0,0);
   canvas.parentElement.style.setProperty('--ratio',canvas.width/canvas.height);
   for(const b of studio.querySelectorAll('[data-plane61]'))b.setAttribute('aria-pressed',String(Number(b.dataset.plane61)===mode));
   by('captionWeb61').textContent=input.label+' · '+canvas.width+' × '+canvas.height+' · '+water+' · '+profile.filter;
   measure()
 }
 async function apply(source,stamp){
   const all=await presets;
   if(!fresh(stamp))return;
   if(!all)throw Error('Preset record unavailable. Reconnect and reopen the lab.');
   const next=stages(source.image,all[water]);
   if(input!==source){x=source.image.width>>1;y=source.image.height>>1;mode=2}
   input=source;current=next;profile=all[water];studio.hidden=false;
   put('No upload. The calculation uses only this tab.');paint()
 }
 function fail(e,k){
   if(!fresh(k))return;
   put((e.message||'Try another picture.')+(input?' The previous result is still shown.':''),true)
 }
 async function accept(file){
   if(!file)return;
   const stamp=busy();
   try{
     const info=await prepare(file);
     if(!fresh(stamp))return;
     if(info){copyRequest={file,info};ask.hidden=false;put('This file needs a smaller PNG copy. The original will stay unchanged.');return}
     await apply(await decode(file),stamp)
   }catch(e){fail(e,stamp)}
 }
 async function target(){
   const stamp=busy();
   try{
     put('Checking the green target. You can choose your own photo now.');
     const shared=by('visibility')?(await import('./visibility-record.mjs?v=59.3')).greenInput():null;
     const png=shared?await shared:(await readJSON('app/DIP/target-images.json','0e80b66378b9a705372089f777d84068a23ed54a2f814c97b5ab9a1ea9f74403',signal)).pictures[7].input;
     if(!fresh(stamp))return;
     const bytes=Uint8Array.from(atob(png),ch=>ch.charCodeAt(0));
     await apply(await decode(new Blob([bytes],{type:'image/png'}),true),stamp)
   }catch{fail(Error('Calibration target unavailable. Choose your own photo or retry.'),stamp)}
 }
 ask.onclick=async()=>{
   if(!copyRequest)return;
   const {file,info}=copyRequest,k=busy();
   try{
     const {blob}=await copy(file,info);
     if(!fresh(k))return;
     await apply({...await decode(blob),label:'Prepared PNG copy'},k)
   }catch(e){fail(e,k)}
 };
 by('choose61').onclick=()=>choose.click();
 choose.onchange=()=>{const file=choose.files[0];choose.value='';accept(file)};
 by('target61').onclick=target;
 erase.onclick=()=>{
   ++run;input=current=copyRequest=null;choose.value='';ask.hidden=true;studio.hidden=true;erase.disabled=true;
   canvas.width=canvas.height=1;by('webfacts61').replaceChildren();by('patch61').replaceChildren();by('captionWeb61').textContent='';
   put('Cleared. Choose or drop a photo, or open the synthetic target.')
 };
 waterBox.onchange=()=>{water=waterBox.value;if(input)apply(input,busy()).catch(e=>fail(e,run))};
 studio.onclick=e=>{
   if(!current)return;
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.plane61){mode=Number(b.dataset.plane61);paint();return}
   if(b.dataset.colour61)channel=Number(b.dataset.colour61);
   if(b.dataset.grid61)grid=Number(b.dataset.grid61);
   measure();studio.querySelector(b.hasAttribute('data-grid61')?'[data-grid61="'+grid+'"]':'[data-colour61="'+channel+'"]')?.focus({preventScroll:true})
 };
 canvas.onpointerdown=e=>{
   const b=canvas.getBoundingClientRect();
   x=Math.max(0,Math.min(canvas.width-1,Math.floor((e.clientX-b.left)*canvas.width/b.width)));
   y=Math.max(0,Math.min(canvas.height-1,Math.floor((e.clientY-b.top)*canvas.height/b.height)));measure()
 };
 canvas.onkeydown=e=>{
   const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
   if(!delta)return;
   e.preventDefault();const v=e.shiftKey?10:1;
   x=Math.max(0,Math.min(canvas.width-1,x+v*delta[0]));
   y=Math.max(0,Math.min(canvas.height-1,y+v*delta[1]));measure()
 };
 window.addEventListener('dragover',e=>e.preventDefault(),{signal});
 window.addEventListener('drop',e=>{e.preventDefault();if(!by('deck61').matches(':modal'))return;accept(e.dataTransfer.files[0])},{signal});
 window.addEventListener('paste',e=>{const a=e.clipboardData.files[0];if(a){e.preventDefault();accept(a)}},{signal});
 signal.addEventListener('abort',()=>{++run;copyRequest=current=input=null;choose.value='';canvas.width=1},{once:true});
 target()
}
