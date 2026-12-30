/* Exact excerpts from the published Python file. Reject changes to either the
   study revision or the text we are about to show. No code runs here. */
import {request,checksum} from './replay-bank.mjs';

export function sourceReading(owner,panel,button,pause){
 const sheet=document.createElement('dialog');
 sheet.id='gLines';sheet.setAttribute('aria-labelledby','gLinesTitle');
 sheet.innerHTML='<div><header><b id="gLinesTitle">NLP/main.py</b><button type="button" autofocus>Back ×</button></header>'+
   '<p id="gCitation"></p><section aria-live="polite"></section><small></small></div>';
 panel.append(sheet);
 const box=sheet.querySelector('section'),footer=sheet.querySelector('small'),caption=sheet.querySelector('p');
 const back=sheet.querySelector('button');
 let live=0,abort;
 function hide(){
   live++;abort?.abort();sheet.close();if(panel.open)button.focus({preventScroll:true})
 }
 back.onclick=hide;
 sheet.oncancel=e=>{e.preventDefault();hide()};
 sheet.onkeydown=e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();hide()}
 };
 sheet.addEventListener('click',e=>e.stopPropagation());
 button.onclick=async()=>{
   if(sheet.open||!button.dataset.lines)return;
   const token=++live;
   pause();abort=new AbortController();
   const ranges=button.dataset.lines.split(', ').map(r=>r.split('–').map(Number));
   caption.textContent=button.textContent.replace(/ +↗$/,'');
   footer.textContent='';box.textContent='Matching the Python file…';
   sheet.showModal();
   const timeout=setTimeout(()=>{if(live===token)abort.abort()},11000);
   try{
     const file=await request('source',{course:'NLP'},abort.signal);
     const expected='753150b8a67048204d6183511b6e2301169acef02694f0d98444957740b2fa8a';
     if(file.sha256!==expected||await checksum(new TextEncoder().encode(file.source))!==expected)
        throw Error('This file has changed. Review the matching revision before using line numbers.');
     if(token!==live||!sheet.open)return;
     const src=file.source.split('\n'),frag=document.createDocumentFragment();
     for(const [first,last] of ranges){
       if(!(Number.isInteger(first)&&Number.isInteger(last)&&first>0&&last>=first&&last<=src.length))throw Error('Unavailable range.');
       const h=document.createElement('h3'),pre=document.createElement('pre');
       const fn=file.symbols.filter(f=>f.start<=last&&f.end>=first).map(f=>f.name);
       h.textContent=fn.join(' · ')+'  /  L'+first+'–'+last;
       pre.tabIndex=0;pre.setAttribute('aria-label',h.textContent);
       for(let n=first;n<=last;n++){
          const line=document.createElement('span'),number=document.createElement('b');
          number.textContent=n;line.append(number,document.createTextNode(src[n-1]+'\n'));
          if([1202,1307,1312,1313,1314,1514,1414,1507,1519,1435].includes(n))line.className='gFocus';
          pre.append(line)
       }
       frag.append(h,pre)
     }
     box.replaceChildren(frag);box.scrollTop=0;
     footer.textContent='Verified source · SHA-256 '+expected;
   }catch(e){if(live===token)box.textContent=e.name==='AbortError'?'The source file timed out. Close and retry.':e.message}
   finally{clearTimeout(timeout)}
 };
 return ()=>{if(sheet.open)hide()}
}
