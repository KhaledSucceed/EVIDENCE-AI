// Drawing helpers. Geometry and formatting only. The Python records supply the numbers.
export const by=id=>document.getElementById(id);
export const safe=x=>String(x).replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]));
export const fmt=(x,n=3)=>Number(x).toFixed(n).replace('-','−');
export const pct=(x,n=1)=>fmt(x*100,n)+'%';
export const two=n=>String(n).padStart(2,'0');
export const press=(op,txt,pressed=null,more='')=>`<button type="button" data-do="${op}" ${pressed==null?'':'aria-pressed="'+pressed+'"'} ${more}>${txt}</button>`;
export const choices=(pairs,k,now,caption)=>`<div class="ss-options" role="group" aria-label="${safe(caption)}">${pairs.map(([id,title])=>press(k+'-'+id,title,String(id)===String(now))).join('')}</div>`;
export const lead=txt=>`<div class="ss-label">${txt}</div>`;
export const foot=txt=>`<p class="ss-note">${txt}</p>`;
export const badge=(txt,label)=>`<span class="ss-badge"><b>${txt}</b> ${label}</span>`;
export const fname={word:'Unigram',context:'Bigram + backoff',attention:'Attention encoder'};
export const shortLabel=s=>s.replaceAll('-',' ').replace('Move Forward','Forward').replace(' Turn','');
export function spark(series,at,desc,extra=null){
 const all=series.concat(extra||[]),minimum=Math.min(...all),delta=Math.max(...all)-minimum||1;
 const p=(x,n)=>[8+n*504/Math.max(1,series.length-1),104-92*(x-minimum)/delta];
 const dots=list=>list.map((x,i)=>{const [cx,cy]=p(x,i);return `<circle cx="${cx}" cy="${cy}" r="1.6"/>`}).join('');
 const trace=(list,color)=>`<g fill="${color}"><polyline points="${list.map((x,i)=>p(x,i).join(',')).join(' ')}" stroke="${color}" stroke-width="1.7" fill="none"/>${dots(list)}</g>`;
 const [x,y]=p(series[at],at);
 return `<svg class="ss-spark" role="img" aria-label="${safe(desc)}" viewBox="0 0 520 118">
  <line x1="8" y1="104" x2="512" y2="104" stroke="#cbece955"/>
  ${extra?trace(extra,'#ffd398'):''}${trace(series,'#99edd0')}
  <path d="M${x} 4V109" stroke="#fff9" stroke-dasharray="3 4"/><circle cx="${x}" cy="${y}" r="5" fill="#001e24" stroke="#fff9e9" stroke-width="2"/>
 </svg>`
}
export function previousNext(id,txt,index,max){
 return `<div class="ss-scrub">${press(id+'-back','−',null,`aria-label="Previous ${txt}" ${index===0?'disabled':''}`)}<input type="range" aria-label="${txt}" min="0" max="${max}" value="${index}" data-range="${id}">${press(id+'-next','+',null,`aria-label="Next ${txt}" ${index===max?'disabled':''}`)}</div>`
}
