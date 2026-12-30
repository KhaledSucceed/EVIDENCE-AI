// The four distances are recorded in metres. The chassis is a schematic
// showing directions only. This is not a reconstructed room or a wiring plan.
import {safe,fmt,pct,shortLabel} from './seminar-tools.mjs';
const each=(n,job)=>Array.from({length:n},(_,i)=>job(i)).join('');
const cap=(v,a,b)=>Math.max(a,Math.min(b,v));
const numeral=(x,y,t,fill,anchor='middle',size=16)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${safe(t)}</text>`;
const pale='#dbf1e9',mint='#91f5d5',gold='#ffd193';
export function sonar61(r){
 const x=290,y=150;
 const treads=each(6,i=>{
  const x=i<3?-42:42,y=-39+i%3*39;
  return `<g transform="translate(${x} ${y})">
   <rect x="-9" y="-17" width="18" height="34" rx="4" fill="#03141b" stroke="#87b8b8" stroke-width=".9"/>
   ${each(7,n=>`<path d="M-7 ${(n-3)*4.8}l6 1.8 8 -1.8" fill="none" stroke="#327170" stroke-width="1.7"/>`)}
   <path d="M${x>0?-9:9} 0h${x>0?-8:8}" stroke="#f3c990" stroke-width="4"/></g>`
 });
 const body=`<g transform="translate(${x} ${y}) scale(.65)">
   ${treads}
   <rect x="-28" y="-52" width="56" height="104" rx="12" fill="url(#navChrome)" stroke="#fcdaad" stroke-width="1.8"/>
   <path d="M-25 -24H25M-25 22H25" stroke="#fdd9a9" stroke-width="2"/>
   <rect x="-21" y="-19" width="42" height="35" rx="8" fill="#06222b" stroke="#7aafaa"/>
   <path d="M0 -14L10 10L0 5L-10 10Z" fill="#ffdc9b"/>
   <g fill="#193840" stroke="#f2ca95" stroke-width="2"><rect x="-19" y="-57" width="38" height="24" rx="6"/><circle cx="-8" cy="-45" r="6"/><circle cx="8" cy="-45" r="6"/></g>
   <g fill="#94f2d3"><circle cx="-8" cy="-45" r="2.8"/><circle cx="8" cy="-45" r="2.8"/></g>
   ${each(4,n=>`<path d="M-16 ${27+5*n}H16" stroke="#14262a" stroke-width="3"/>`)}
  </g>`;
 const scans=r.raw.map((dist,i)=>{
   const direction=[0,-90,90,180][i],length=dist*56,start=[40,36,36,38][i],end=start+length;
   const label=r.axis_order[i]+'  '+fmt(dist)+' m';
   return `<g transform="translate(${x} ${y}) rotate(${direction})">
      <path d="M-3 -${start}L-${length*.4} -${end}Q0 -${end+length*.15} ${length*.4} -${end}L3 -${start}Z" fill="url(#pulse61)"/>
      ${each(3,k=>{const l=length*(k+1)/3;return `<path d="M-${l*.4} -${start+l}Q0 -${start+l*1.14} ${l*.4} -${start+l}" fill="none" stroke="${mint}" stroke-opacity="${k===2?1:.24}" stroke-width="${k===2?2:1}"/>`})}
      <path class="sonic61" d="M0 -${start}V-${end}" fill="none" stroke="#d9fbef" stroke-dasharray="2.6 4" stroke-width="1.3"/>
      <circle r="2.6" cy="-${end}" fill="${gold}"/></g>${numeral([290,139,439,290][i],[34,155,155,298][i],label,pale,['middle','end','start','middle'][i],17)}`
 }).join('');
 return `<div class="ss-range sonar61" role="img" aria-label="Logged UCI sensor values. ${r.raw.map((v,i)=>r.axis_order[i]+' '+fmt(v)+' m').join(', ')}. Schematic directions.">
  <svg viewBox="0 0 580 308" aria-hidden="true"><defs>
    <linearGradient id="navChrome"><stop stop-color="#714638"/><stop offset=".4" stop-color="#efac69"/><stop offset=".74" stop-color="#9d5f34"/><stop offset="1" stop-color="#482512"/></linearGradient>
    <linearGradient id="pulse61" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#78ffe1" stop-opacity=".38"/><stop offset="1" stop-color="#73f9d5" stop-opacity=".07"/></linearGradient></defs>
    <g transform="translate(${x} ${y})">
    ${[63,94,127].map(k=>`<circle r="${k}" fill="none" stroke="#88c9be" stroke-opacity=".28" stroke-dasharray="${k===127?'114 85.49':'1 4'}" transform="rotate(19)"/>`).join('')}
    ${each(144,n=>n%36<5||n%36>31?'':`<path d="M0 -120v${n%6===0?8:2.9}" transform="rotate(${n*2.5})" stroke="#89d1c6" stroke-opacity=".5"/>`)}</g>
    ${scans}${body}</svg></div>`
}
// Perspective projection in a small fixed camera. One connector for every
// learned weight. The SVG fallback and the rendered curves read the same arrays.
export function path61(r,s){
 const j=s.hid,k=s.out,n=s.axis,view=s.angle61??.38;
 const camera=(x,y,z)=>{
   const depth=580-(z*Math.cos(view)-x*Math.sin(view))*.77;
   const q=580/depth;
   return {x:308+(x*Math.cos(view)+z*Math.sin(view)) *q,y:154+y*q,z:depth,r:q}
 };
 const plain=(x,y)=>({x,y,z:555,r:1});
 const terminals=[0,1,2,3].map(i=>plain(106,44+74*i)),sinks=terminals.map(a=>plain(501,a.y));
 const neurons=r.activations.map((value,index)=>{
    const t=index*Math.PI/6-Math.PI*.5;
    return {...camera(98*Math.cos(t),116*Math.sin(t),24*Math.sin(2*t+.24)),index,value}
 });

 const diagram=[],high=[];
 function link(a,b,val,active,line){
    const c=val>=0?mint:gold,dx=(b.x-a.x)*.42;
    const path=`M${a.x} ${a.y} C${a.x+dx} ${a.y} ${b.x-dx} ${b.y} ${b.x} ${b.y}`;
    const w=active?1.4+Math.min(3,Math.abs(val)*.8):.72;
    const curve=`<path d="${path}" fill="none" stroke="${c}" stroke-opacity="${active?(line?1:.65):.128}" stroke-width="${w}"/>`;
    if(active)high.push(curve+(line?`<path class="flow61" d="${path}" pathLength="100" stroke="#fffcea" stroke-width="2.4" stroke-dasharray="1.3 99" stroke-linecap="round" fill="none"/>`:''));
    else diagram.push(curve)
 }
 neurons.forEach((h,index)=>{
   terminals.forEach((a,i)=>link(a,h,r.W1[i][index],index===j,i===n));
   sinks.forEach((a,i)=>link(h,a,r.W2[index][i],index===j&&i===k,true));
 });
 const bead=(a,attr,label,on,c,rad)=>`<g ${attr} class="bead61" transform="translate(${a.x} ${a.y})">
   <title>${safe(label)}</title>
   <circle r="17" fill="#000" fill-opacity="0"/>
   ${on?`<circle r="${rad+4}" stroke="${gold}" stroke-width="1.25" fill="none"/>`:''}
   <circle r="${rad}" fill="${c}" stroke="${on?'#ffe4bf':'#a2dacd'}" stroke-opacity="${on?1:.71}" stroke-width="1.35"/>
   <circle r="${rad*.23}" cx="-${rad*.34}" cy="-${rad*.33}" fill="#d9fffd" fill-opacity=".62"/></g>`;
 const lamps=neurons.slice().sort((a,b)=>b.z-a.z).map(a=>bead(a,'data-node61="'+a.index+'"','Unit '+(a.index+1)+' · '+fmt(a.value),j===a.index,a.value>0?'url(#glass61)':'#0a2028',cap(a.r*(7+Math.min(4,1.65*a.value)),6.5,12.3))).join('');
 const ports=terminals.map((a,i)=>bead(a,'data-wire61="'+i+'"',r.axis_order[i]+' · '+fmt(r.normalized[i]),n===i,'url(#glass61)',7)+
   numeral(80,a.y-3,r.axis_order[i],n===i?gold:'#afcccd','end',16)+numeral(80,a.y+17,fmt(r.normalized[i]),pale,'end',18)).join('');
 const out=sinks.map((a,i)=>bead(a,'data-port61="'+i+'"',shortLabel(r.classes[i]),k===i,k===i?'url(#glass61)':'#16363e',8)+
  numeral(522,a.y-3,shortLabel(r.classes[i]),k===i?gold:'#afcccd','start',15.5)+numeral(522,a.y+17,r.probabilities[i]<.0001?'<0.01%':pct(r.probabilities[i],2),pale,'start',18)).join('');
 return `<svg class="ss-network path61" viewBox="0 0 622 310" role="img" aria-label="Selected hidden unit ${j+1}. Input ${r.axis_order[n]}. Weight ${fmt(r.W1[n][j])}. Bias ${fmt(r.b1[j])}. Output ${shortLabel(r.classes[k])}.">
   <defs><radialGradient id="glass61" cx=".32" cy=".26" r=".8"><stop stop-color="#efffff"/><stop offset=".25" stop-color="#84f1d3"/><stop offset=".68" stop-color="#219685"/><stop offset="1" stop-color="#062b34"/></radialGradient></defs>
   ${diagram.join('')}${high.join('')}${lamps}${ports}${out}
   <g pointer-events="none"><rect x="276" y="131" width="70" height="43" rx="15" fill="#062027"/><text x="311" y="159" fill="${gold}" text-anchor="middle" font-size="21">H${j+1}</text></g>
 </svg>`
}
