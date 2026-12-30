/* Optional, visible file preparation only. The reviewed Python decoder keeps its
   original byte and pixel limits. No URL, metadata or filename leaves the browser. */
const size=(kind,w,h)=>{
 if(!(w>0&&h>0))throw Error('This image has no readable dimensions.');
 return {kind,w,h}
};
export async function prepare(file){
 if(!file.size||file.size>24000000)throw Error('Choose a complete photo. Direct input supports 3 MB, preparation supports files up to 24 MB.');
 const data=new DataView(await file.arrayBuffer());
 const length=data.byteLength,word=i=>data.getUint32(i),ascii=i=>String.fromCharCode(...new Uint8Array(data.buffer,i,4));
 let header;
 if(length>=33&&word(0)===0x89504e47&&word(4)===0x0d0a1a0a&&ascii(12)==='IHDR'){
   header=size('PNG',word(16),word(20));
   for(let at=8;at+12<=length;){
     const type=ascii(at+4);
     if(type==='acTL')throw Error('Choose a single still. Animated PNG is unsupported.');
     if(type==='IDAT')break;
     at+=word(at)+12
   }
 }else if(length>=30&&ascii(0)==='RIFF'&&ascii(8)==='WEBP'){
   const type=ascii(12);
   if(type==='VP8X'){
     if(data.getUint8(20)&2)throw Error('Save one still from the animated WebP first.');
     header=size('WebP',1+(data.getUint32(24,true)&0xffffff),1+(data.getUint32(26,true)>>>8))
   }else if(type==='VP8 ')header=size('WebP',data.getUint16(26,true)&0x3fff,data.getUint16(28,true)&0x3fff);
   else if(type==='VP8L'){
     const v=data.getUint32(21,true);header=size('WebP',1+(v&0x3fff),1+((v>>>14)&0x3fff))
   }
 }else if(length>8&&data.getUint16(0)===0xffd8){
   let i=2;
   while(i+9<length&&data.getUint8(i)===255){
     const m=data.getUint8(i+1);
     if(m===255){i++;continue}
     if(m===0xda||m===0xd9)break;
     if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(m)){
       header=size('JPEG',data.getUint16(i+7),data.getUint16(i+5));break
     }
     const n=data.getUint16(i+2);if(n<2)break;
     i+=2+n
   }
 }
 if(!header)throw Error('Use one complete JPEG or PNG up to 3 MB, or choose a valid image to make a copy.');
 const {kind,w,h}=header;
 if(kind!=='WebP'&&file.size<=3000000&&w*h<=12000000&&Math.max(w,h)<=8192)return null;
 if(w*h>40000000||Math.max(w,h)>10000)throw Error('Save a smaller copy first. Preparation accepts up to 40 megapixels and 10,000 pixels per side.');
 if(!window.createImageBitmap)throw Error('Use a JPEG or PNG up to 3 MB and 12 megapixels in this browser.');
 return {kind,w,h}
}
export async function copy(file,source){
 let bitmap;
 try{bitmap=await createImageBitmap(file,{imageOrientation:'from-image'})}
 catch{throw Error('Cannot open this image. Export an opaque JPEG or PNG and try again.')}
 try{
   const w=bitmap.width,h=bitmap.height;
   if(w*h!==source.w*source.h)throw Error('Image dimensions changed during decoding. Choose a different source.');
   const f=Math.min(1,1280/Math.max(w,h),Math.sqrt(840000/(w*h)));
   const canvas=document.createElement('canvas');
   canvas.width=Math.floor(w*f);canvas.height=Math.floor(h*f);
   if(Math.min(canvas.width,canvas.height)<16)throw Error('The smaller copy would be too narrow. Crop it first.');
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
   const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
   for(let i=3;i<pixels.length;i+=4)if(pixels[i]!==255)throw Error('The prepared copy has transparent pixels. Use an opaque photograph.');
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob||blob.size>3000000)throw Error('Unable to prepare a copy below 3 MB. Export a smaller photograph.');
   return {blob,receipt:{input:source.kind,input_pixels:[w,h],analysed:'PNG copy',copy_pixels:[canvas.width,canvas.height],copy_bytes:blob.size}}
 }finally{bitmap.close()}
}
