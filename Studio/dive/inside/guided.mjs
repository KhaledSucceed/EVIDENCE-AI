/* An opt-in rehearsal, driven by the course's existing play clock.
   Cue times are seconds on stage. Every value on the page is read from the
   same experiment as the manual control. Never synthesize training frames. */
const beats={
 CSE281:[
  [[0,'Would you follow this line?'],[7,'Find the faint pipe'],[18,'Inspect the fine marks',{zoom:2}],[28,'Can visibility mislead us?',{zoom:1}]],
  [[0,'Hold the pixel still',{water:12}],[9,'Blue cast',{water:2}],[18,'Green cast',{water:7}],[27,'Cloudy again',{water:12}],[34,'Compare the three values']],
  [[0,'One point at a time',{channel:1}],[10,'Read the blue channel',{channel:0}],[19,'Now the red channel',{channel:2}],[28,'Back to green',{channel:1}],[37,'Drop the fraction']],
  [[0,'Find the centre value',{weights:false}],[10,'Where do the weights go?',{weights:true}],[22,'Return to the nine values',{weights:false}],[31,'Which details get softer?',{weights:true}],[38,'Can we trust the edge?',{weights:false}]],
  [[0,'One known strip',{fixture:'center',layer:'image',planes:false,predict:false,probe:null}],
   [10,'Find the fitted line',{layer:'edges'}],[18,'Add a second strip',{fixture:'two',layer:'image'}],
   [27,'Four edges · eight ends',{layer:'edges'}],[37,'Is the fit inside a band?',{layer:'mask'}],[46,'Two regions. Hold.']],
  [[0,'Case 410 · start at the bottom',{case:410,method:'corrected',row:'bottom',view:'visibility',scale:'detail',surface:'raw'}],
   [8,'Did the middle still pass?',{row:'middle',surface:'mask'}],[15,'Test the point change',{row:'bottom',method:'point',surface:'axis'}],
   [22,'Try smoothing alone',{method:'spatial'}],[29,'Both changes · same test',{method:'corrected'}],
   [35,'A clearer image can miss']],
  [[0,'After localisation · JPEG',{archiveId:410,quality:2,pixels:false,magnify61:true}],[10,'Compare Q30',{quality:1,pixels:true}],
   [20,'Compare Q90',{quality:3}],[29,'Return to Q60',{quality:2,pixels:false}],[37,'Test position separately']]
 ],
 AIE241:[
  [[0,'Which action is wanted?',{firstPair:true,pairSide:0}],[7,'Move only “not”',{pairSide:1}],
   [14,'Same words, different scope',{pairSide:0}],[21,'Did both readings work?',{pairSide:1}]],
  [[0,'Read the joined verb',{cue:false,parts:0}],[7,'Split the written form',{parts:1}],
   [14,'Which action is forbidden?'],[21,'Try a missed cue',{cue:true}],[28,'Return to the split verb',{cue:false}]],
  [[0,'Inspect A · requested',{method:'context',unit:0}],[10,'Inspect B · forbidden',{unit:6}],
   [21,'Does one word suffice?',{method:'word',unit:0}],[32,'Compare the second verb',{method:'attention',unit:6,head:0}],
   [45,'Restore the context',{method:'context',unit:6}],[54,'Test the whole sequence']],
  [[0,'Read the test denominator',{fail:3}],[12,'Find the reversal'],[24,'Inspect an English error',{fail:0}],
   [37,'Inspect another missed span',{fail:4}],[50,'What did we get wrong?',{fail:3}]],
  [[0,'A separate English test',{corpusMethod:'context',record:0}],[12,'Compare Unigram',{corpusMethod:'word'}],
   [24,'Try the other example',{record:1}],[36,'Compare the same action',{corpusMethod:'context'}],
   [49,'Let the test result stand',{corpusMethod:'word',record:0}]],
  [[0,'Is a request a finding?',{review:'request'}],[8,'Read the measured grid',{review:'grid'}],
   [18,'How many met the threshold?',{review:'count'}],[28,'Why this field?',{review:'rank'}],
   [37,'Same field with TF-IDF',{review:'tfidf'}],[44,'Which pipes had cracks?',{review:'withhold'}],
   [52,'No matching record',{review:'why'}],[57,'A request needs evidence']]
 ],
 AIE231:[
  [[0,'Four distances · one moment'],[11,'Guess the recorded turn'],[23,'Keep the row number'],[34,'How do the units compare?']],
  [[0,'Start at the front',{axis:0}],[11,'Use the left sensor',{axis:1}],[20,'Use the right sensor',{axis:2}],
   [28,'Use the rear sensor',{axis:3}],[35,'Keep the input order',{axis:0}]],
  [[0,'Follow hidden unit 7',{hid:6,out:0}],[14,'Try an inactive unit',{hid:0}],[25,'Compare unit 9',{hid:8}],
   [37,'Change the output path',{out:2}],[49,'Return to the first path',{hid:6,out:0}]],
  [[0,'A training batch',{param:0}],[13,'Select another parameter',{param:36}],[26,'Same update · new gradient',{param:68}],
   [39,'Look at an output bias',{param:110}],[49,'Compare before and after',{param:0}]],
  [[0,'Validation · first epoch',{iter:0}],[9,'Read epoch 11',{iter:10}],[17,'Halfway through',{iter:49}],
   [26,'The final epoch',{iter:99}],[35,'Return to the selected one',{iter:97}],[44,'Now read the test score']],
  [[0,'Look at row 5064',{sample:0}],[12,'Edit just one centimetre',{sample:1}],[24,'Restore the recorded row',{sample:0}],
   [34,'Try a correct example',{sample:2}],[45,'Would you let it turn?',{sample:0}]]
 ]
};
export function guided({course,chapters,apply,halt,reduced}){
 const params=new URLSearchParams(location.search);
 if(params.get('guided')!=='1'||params.has('try')||params.has('view')||params.has('check'))return null;
 const book=beats[course];
 if(!book||book.length!==chapters.length||book.some((b,i)=>b.at(-1)[0]>=chapters[i].seconds))return null;
 let last=-1,step=-1,active=false,closed=false;
 const header=document.querySelector('#scene header'),anchor=document.createElement('div');
 anchor.id='watch60';anchor.hidden=true;
 anchor.innerHTML='<span><small></small><b></b></span><i aria-hidden="true"></i>';
 header.prepend(anchor);
 const label=anchor.querySelector('b'),detail=anchor.querySelector('small'),bar=anchor.querySelector('i');
 const stage=document.getElementById('scene');
 const solo=params.get('solo')==='1';
 function ready(){
  anchor.hidden=false;stage.classList.add('watching60');
  detail.textContent='CSE281 · 15 s in reserve';label.textContent='Press play to begin';bar.textContent='4:45'
 }
 function pause(){
  active=false;anchor.hidden=true;stage.classList.remove('watching60')
 }
 function detach(){
  if(closed)return;
  closed=true;pause();halt();
  const url=new URL(location.href);url.searchParams.delete('guided');
  try{history.replaceState(null,'',url)}catch{}
 }
 function safe(e){
   if(closed)return;
   if(e.type==='keydown'&&e.key==='Escape'&&active&&!document.querySelector('dialog[open]')){e.preventDefault();detach();return}
   if(!e.target.closest?.('button,select,textarea,input,a,summary,[role=slider],form,[contenteditable=true]'))return;
   if(e.target.closest('#play'))return;
   if(e.type==='keydown'&&['Tab','Shift','Control','Alt','Meta'].includes(e.key))return;
   detach()
 }
 for(const key of ['pointerdown','input','keydown','click'])document.addEventListener(key,safe,true);
 function visit(i,ms){
  if(closed)return;
  if(i!==last||!active&&ms<500){last=i;step=-1}
  const now=Math.max(0,ms*.001),list=book[i];
  const ix=list.findLastIndex(a=>now>=a[0]);
  if(!active){anchor.hidden=false;stage.classList.add('watching60');active=true}
  if(ix!==step){
    const p=list[ix];
    if(!p)return;
    let patch={};
    for(const [j,item]of list.entries())if(j<=ix&&j>step)Object.assign(patch,item[2]||{});
    step=ix;
    if(Object.keys(patch).length)apply(i,patch);
    label.textContent=p[1];anchor.dataset.index=i+'-'+ix;
    detail.textContent=course+' · Guided '+(ix+1)+' / '+list.length;
    if(!reduced())label.animate([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'});
  }
  const extra=solo?(chapters[i+1]?.slot===chapters[i].slot?chapters[i+1]?.seconds||0:0)
                  :chapters.slice(i+1).reduce((n,x)=>n+x.seconds,0);
  const left=Math.max(0,chapters[i].seconds-Math.floor(now))+extra;
  bar.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
 }
 return {pause,visit,detach,ready,play:fn=>{if(!closed&&!document.hidden&&!document.querySelector('dialog[open]'))fn()}};
}
