// DIP/main.py 480–512 is authoritative. Read BGR triplets from the actual
// 8-bit lossless stage images. Only the mask coefficients come from the
// centre probe. Choosing another position never re-filters the image.
const channel=['Blue','Green','Red'];
const number=x=>String(Number(x.toFixed(5)));
const bgr=(image,x,y)=>{
 const i=4*(y*image.width+x),d=image.data;
 return [d[i+2],d[i+1],d[i]]
};
// A one-pixel halo is enough for the recorded 3 by 3 mask. Precisely the
// BORDER_REFLECT_101 implementation in pixel_trace. The border flag is exported.
const inside=(i,n)=>i<0?1:i>=n?n-2:i;

export function traceWindow(a,planes,x,y,c=1){
 const t=a.trace,kind=a.filter,divisor=kind==='Mean'?9:kind==='Gaussian'?16:0;
 if(!divisor||!t?.kernel||t.border!=='reflect-101'||t.filter!==kind||
    !Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=a.width||y>=a.height||
    !channel[c]||planes.length!==3||planes.some(im=>im.width!==a.width||im.height!==a.height))
   throw Error('The requested neighbourhood cannot be checked.');
 const weights=t.kernel.flat().map(v=>v*divisor);
 if(weights.length!==9||!weights.every(n=>Number.isInteger(n)&&n>0)||weights.reduce((n,k)=>n+k,0)!==divisor)
   throw Error('The filter trace is incomplete.');
 const values=planes.map(p=>bgr(p,x,y)),tally=[0,0,0],patch=[],coordinates=[];
 let border=false;
 for(let j=0;j<9;j++){
    const col=x+j%3-1,row=y+Math.floor(j/3)-1;
    const u=inside(col,a.width),v=inside(row,a.height);
    const p=bgr(planes[1],u,v);
    if(col!==u||row!==v)border=true;
    coordinates.push([u,v]);patch.push(p);
    for(let k=0;k<3;k++)tally[k]+=weights[j]*p[k]
 }
 const exact=tally.map(v=>v/divisor);
 // Never silently substitute a computed byte for anything returned by OpenCV.
 if(exact.some((v,i)=>Math.round(v)!==values[2][i]))
    throw Error('The measured output and the displayed neighbourhood disagree.');
 if(x===t.x&&y===t.y){
   if([t.before,t.adjusted,t.after].some((p,k)=>p.some((v,i)=>v!==values[k][i]))||
      t.exact.some((v,i)=>Math.abs(v-exact[i])>1e-8))throw Error('The original centre reading does not match.')
 }
 return {x,y,order:'BGR',values,channel:channel[c],filter:kind,input:'point',patch,weights,divisor,
   border_used:border,padding:t.border,coordinates,tally,exact}
}
export function gridMarkup(q,view){
 const c=channel.indexOf(q.channel);
 const title=['Adjusted pixels','Weights ÷ '+q.divisor,'Products'][view];
 return `<div class="nine61" aria-hidden="true"><b>${title}</b><div>${q.patch.map(([b,g,r],i)=>{
    const p=q.patch[i][c],k=q.weights[i];
    return `<i style="background:rgb(${r} ${g} ${b})"><span>${view===0?p:view===1?'×'+k:p*k}</span></i>`
  }).join('')}</div><small>${q.channel} · ${view===2?'divide by '+q.divisor:q.filter}</small></div>`
}
export function facts(q,preset){
 const c=channel.indexOf(q.channel),g=preset.gain[c],offset=preset.offset[c];
 const formula=`${q.values[0][c]} × ${g} ${offset<0?'−':'+'} ${Math.abs(offset)}`;
 const rows=['Input','Adjusted',q.filter];
 return `<div class="inspect61"><b>x ${q.x} &nbsp; y ${q.y}</b><span>${q.border_used?'Edge · reflected':'Adjusted neighbours'}</span></div>
 <table aria-label="BGR values at this position"><thead><tr><th scope="col">Stage</th>${channel.map((h,i)=>`<th scope="col"><button data-colour61="${i}" aria-pressed="${i===c}" title="Trace ${h.toLowerCase()} values">${h}</button></th>`).join('')}</tr></thead><tbody>${q.values.map((v,k)=>`<tr><th scope="row">${rows[k]}</th>${v.map((n,i)=>`<td${i===c?' class="chosen61"':''}>${n}</td>`).join('')}</tr>`).join('')}</tbody></table>
 <div class="calculation61"><p>${formula} → <strong>${q.values[1][c]}</strong><small>Clip to 0–255, then store as 8-bit.</small></p>
 <p>${q.tally[c]} ÷ ${q.divisor} → <strong>${q.values[2][c]}</strong><small>${q.filter} · ${number(q.exact[c])} before rounding.</small></p></div>
 <details class="working61"><summary>See all nine terms</summary><p>(${q.patch.map((p,i)=>p[c]+' × '+q.weights[i]).join(' + ')}) ÷ ${q.divisor} = ${number(q.exact[c])}.</p>
 <p>${q.border_used?'This position touches an edge. The code reflects the next interior sample into the missing slot.':'All nine samples are inside this image.'} Each term uses the selected channel after point adjustment. The last row is the byte read from the filtered image.</p></details>`
}

export function gridButtons(view){return `<div class="switch61" role="group" aria-label="Magnifier content">${['Pixels','Weights','Products'].map((s,i)=>`<button data-grid61="${i}" aria-pressed="${view===i}">${s}</button>`).join('')}</div>`}
