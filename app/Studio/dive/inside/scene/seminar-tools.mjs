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
 const last=series.length-1;
 const p=(x,n)=>[56+n*449/Math.max(1,last),89-76*(x-minimum)/delta];
 const dots=list=>list.map((x,i)=>{const [cx,cy]=p(x,i);return `<circle cx="${cx}" cy="${cy}" r="1.65"/>`}).join('');
 const trace=(list,color)=>`<g fill="${color}"><polyline points="${list.map((x,i)=>p(x,i).join(',')).join(' ')}" stroke="${color}" stroke-opacity=".75" stroke-width="1.6" fill="none"/>${dots(list)}</g>`;
 const [x,y]=p(series[at],at),select=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="5" fill="#001e24" stroke="${c}" stroke-width="2.2"/>`;
 const marks=[0,.5,1].map((k,n)=>`<g><path d="M56 ${13+76*k}H505" stroke="#b9eceb" stroke-opacity=".28" stroke-dasharray="${n===2?'none':'2 5'}"/><text x="42" y="${18+76*k}" text-anchor="end">${fmt(minimum+(1-k)*delta,2)}</text></g>`).join('');
 return `<svg class="ss-spark" role="img" aria-label="${safe(desc)}. Epoch ${at+1}. Validation loss ${fmt(series[at],5)}." viewBox="0 0 520 121">
  <g fill="#c9dedd" font-family="DM,Arial" font-size="13.8">${marks}
   <text x="55" y="116">1</text><text x="280" y="116" text-anchor="middle">Epoch</text>
   <text x="508" y="116" text-anchor="end">${last+1}</text></g>
  ${extra?trace(extra,'#ffd398'):''}${trace(series,'#99edd0')}
  <path d="M${x} 3V96" stroke="#fff9" stroke-dasharray="3 4"/>
  ${extra?select(...p(extra[at],at),'#ffd398'):''}${select(x,y,'#bcffe6')}
 </svg>`
}
export function previousNext(id,txt,index,max){
 return `<div class="ss-scrub">${press(id+'-back','−',null,`aria-label="Previous ${txt}" ${index===0?'disabled':''}`)}<input type="range" aria-label="${txt}" min="0" max="${max}" value="${index}" data-range="${id}">${press(id+'-next','+',null,`aria-label="Next ${txt}" ${index===max?'disabled':''}`)}</div>`
}

// Display indices start at one. The recorded flat arrays start at zero.
export const parameter=i=>i<48?`W₁ [${Math.floor(i/12)+1}, ${i%12+1}]`:i<60?`b₁ [${i-47}]`:i<108?`W₂ [${Math.floor((i-60)/4)+1}, ${i%4+1}]`:`b₂ [${i-107}]`;
