/* A line number is only useful on the same revision. Load verified files on
   demand, from this copy. A modified click retains the original GitHub link. */
import {read} from './replay-bank.mjs';
import {markExcerpt} from './defend.mjs';
const local=!document.documentElement.hasAttribute('data-static60')&&location.protocol==='http:'&&['127.0.0.1','localhost'].includes(location.hostname);
const tree='https://github.com/KhaledSucceed/EVIDENCE-AI/blob/main/';
const edition=tree.replace(/main\/$/,'49d91b842e0a8cb518433be46a367ee115376895/');
const upstream='https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/';
const teamManifest='62e926d893da43210f49d90e2376d18b3304e648e5d08d7f0470ca9197ea1e3b';
const names=['m1_simulator.py','m2_water_type.py','m3_contrast.py','m4_denoise_dehaze.py','m5_edges_lines.py','m6_segmentation.py','m7_freq_compress.py'];
const teamSources=new Set([...names,'main.py','common.py']);
const portions=[[19,35],[15,27],[9,25],[6,22],[37,48],[104,150],[20,54]];
const places={DIP:[[1200,1237],[1549,1579],[63,104],[76,104],[1045,1081],[1366,1402],[111,136]],NLP:[[2443,2491],[2064,2078],[2341,2361],[2374,2383],[2105,2126],[2537,2586]]};
const cache=new Map();
let team=null,box,origin,ticket,controller;
const localPath=(key,a,b)=>'./app/'+key+'/main.py#L'+a+'-L'+b;
const makeLink=(el,url,label)=>{
 const a=document.createElement('a');a.href=url;a.textContent=label;a.className='lesson60';el.append(a);
 return a
};
function teamLink(el,i){
 if(!names[i])return;
 const [a,b]=portions[i],url=(local?'./api/lesson/':upstream)+names[i]+'#L'+a+'-L'+b;
 return makeLink(el,url,'Team M'+(i+1)+' · '+names[i]+' '+a+'–'+b)
}
export function citations(el,key,index){
 const [a,b]=places[key][index];
 const link=makeLink(el,localPath(key,a,b),key+'/main.py · '+a+'–'+b);
 if(key==='DIP'){el.append('   ');teamLink(el,index)}
 return link
}
async function fetchText(key,signal){
 if(cache.has(key))return cache.get(key);
 let file,hash,teamFile=teamSources.has(key);
 if(teamFile){
  if(!local)throw Error('The original module is in the local team edition.');
  team??=JSON.parse(new TextDecoder().decode(await read('app/DIP/paired/team.json',teamManifest,signal))).sources;
  hash=team[key];file='api/lesson/'+key
 }else{
  const {defense}=await import('./defense-data.mjs');
  hash=defense.sources[key];file='app/'+key+'/main.py'
 }
 if(!hash)throw Error('Unknown program.');
 const bytes=await read(file,hash,signal);
 const lines=new TextDecoder().decode(bytes).split('\n');if(lines.at(-1)==='')lines.pop();
 const functions=lines.flatMap((s,i)=>{
   const m=/^(?:async )?(?:class|def) ([a-zA-Z_]\w*)/.exec(s);return m?[{name:m[1],n:i+1}]:[]
 });
 const result={lines,functions,hash,title:teamFile?'Team / '+key:file};cache.set(key,result);return result
}
function setup(){
 if(box)return;
 const style=document.createElement('link');style.rel='stylesheet';style.href=new URL('./code-window.css',import.meta.url);
 document.head.append(style);
 box=document.createElement('dialog');box.id='code60';box.setAttribute('aria-labelledby','sourceFile60');
 box.innerHTML=`<div class="codeShell60"><div class="codeHead60"><div><div class="codeCap60">Scientific source</div>
   <h3 id="sourceFile60">Loading…</h3></div><button id="leaveCode60" aria-label="Close source" title="Return (Esc)">Close ×</button></div>
   <form class="codeNav60"><select id="fn60" aria-label="Go to a function"></select>
    <input type="text" placeholder="Line or function" id="goLine60" maxlength="110" aria-label="Find a line, range or text">
    <button type="submit">Find ↓</button><button type="button" id="resetCode60">Original lines</button>
    <button type="button" id="moreCode60">Context ±15</button></form>
   <div id="codeSignal60" role="status"></div><div id="text60"></div>
   <div class="codeFoot60"><span id="seal60"></span><span>Esc to return</span></div></div>`;
 document.body.append(box);
 box.querySelector('#leaveCode60').onclick=()=>box.close();
 for(const k of ['keydown','keyup','click','pointerdown','wheel','touchstart','touchend'])box.addEventListener(k,e=>e.stopPropagation());
 box.addEventListener('close',()=>{
  if(box.open)return;
  controller?.abort();ticket=null;
  if(origin?.isConnected)origin.focus({preventScroll:true})
 })
}
async function show(key,first,last,anchor){
 setup();
 const q=id=>box.querySelector('#'+id),now=Symbol();
 ticket=now;controller?.abort();controller=new AbortController();
 origin=anchor;
 const list=q('fn60'),field=q('goLine60'),form=box.querySelector('form'),output=q('text60'),note=q('codeSignal60');
 form.hidden=true;field.value='';q('sourceFile60').textContent=key;note.textContent='Verifying file…';
 output.replaceChildren();q('seal60').textContent='';list.replaceChildren();
 box.showModal();
 try{
  const {lines,functions,hash,title}=await fetchText(key,controller.signal);
  if(ticket!==now||!box.open)return;
  if(first<1||last>lines.length||last<first)throw Error('The requested lines are outside this revision.');
  const fnAt=i=>functions.filter(f=>f.n<=i).at(-1);
  let low=first,high=last,margin=0,search='',hit=0;
  q('sourceFile60').textContent=title;
  q('seal60').textContent='SHA-256 verified · '+hash.slice(0,12)+' · '+lines.length+' lines';
  q('seal60').title=hash;
  list.add(new Option('Jump to function',''));for(const f of functions)list.add(new Option(f.name+' · '+f.n,String(f.n)));
  function draw(a,b,span=0){
   low=a;high=b;margin=span;
   const l=Math.max(1,a-margin),r=Math.min(lines.length,b+margin);
   note.textContent='Lines '+a+(b!==a?'–'+b:'')+(margin?'   /   showing '+l+'–'+r:'');
   list.value=String(fnAt(a)?.n||'');output.replaceChildren();
   for(const [start,end,focus] of [[l,a-1,false],[a,b,true],[b+1,r,false]]){
    if(start<=end){
     const pre=markExcerpt(output,lines,start,end);pre.className=focus?'exact60':'muted60';
     pre.removeAttribute('tabindex')
    }
   }
   output.tabIndex=0;output.setAttribute('aria-label',title+', lines '+l+' to '+r);
   output.scrollTop=Math.max(0,(a-l-4)*22);output.scrollLeft=0;
   q('moreCode60').textContent=span?'Excerpt only':'Context ±15';
  }
  list.onchange=()=>{const a=Number(list.value);if(a)draw(a,(functions.find(f=>f.n>a)?.n||lines.length+1)-1)};
  q('resetCode60').onclick=()=>{field.value='';search='';draw(first,last)};
  q('moreCode60').onclick=()=>draw(low,high,margin?0:15);
  form.onsubmit=e=>{
    e.preventDefault();const key=field.value.trim().toLowerCase();
    if(!key){draw(first,last);return}
    const range=/^l?(\d+)(?:\s*[-–:]\s*l?(\d+))?$/.exec(key);
    if(range){
      const a=Number(range[1]),b=Number(range[2]||range[1]);
      if(a<1||a>b||b>lines.length){note.textContent='Choose a line or range from 1 to '+lines.length+'.';return}
      draw(a,b,a===b?15:0);return
    }
    const hits=lines.flatMap((l,n)=>l.toLowerCase().includes(key)?[n+1]:[]);
    if(!hits.length){note.textContent='No match in this file. The last excerpt is still visible.';return}
    if(search===key)hit=(hit+1)%hits.length;
    else{hit=Math.max(0,hits.indexOf(functions.find(f=>f.name.toLowerCase()===key)?.n));search=key}
    const n=hits[hit];draw(n,n,15);note.textContent='Line '+n+'  /  match '+(hit+1)+' of '+hits.length+' · Find again to continue'
  };
  form.hidden=false;draw(first,last)
 }catch(e){
   if(now!==ticket||controller.signal.aborted)return;
   note.textContent='Source unavailable. Check the connection and try again. '+e.message
 }
}
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const a=e.target.closest('a[href]');if(!a)return;
 const link=a.href,root=new URL('../../../../../',import.meta.url).href;
 const prefix=[root,edition,tree].find(u=>link.startsWith(u));
 const part=prefix?link.slice(prefix.length):local&&link.startsWith(upstream)?'api/lesson/'+link.slice(upstream.length):'';
 const file=/^(?:(?:app\/)?(DIP|NLP|NN)\/main\.py|api\/lesson\/(\w+\.py))#L(\d+)(?:-L(\d+))?$/.exec(part);
 if(!file||file[2]&&(!local||!teamSources.has(file[2])))return;
 e.preventDefault();show(file[1]||file[2],Number(file[3]),Number(file[4]||file[3]),a)
},true);
if(document.getElementById('who')){
 document.querySelectorAll('#CSE281 article').forEach((row,i)=>{
  const section=row.querySelector('details');
  if(section){const p=document.createElement('p');teamLink(p,i);section.append(p)}
 });
 for(const a of document.querySelectorAll('article details a'))a.title=a.href.startsWith(upstream)?'Open the team module on GitHub':'Inspect the verified source · Ctrl+click for the original link'
}
