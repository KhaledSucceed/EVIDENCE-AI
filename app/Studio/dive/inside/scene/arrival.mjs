/* Nineteen stops on one continuous shot. The shot is a function of t alone, so Next
   plays it, Back runs the same frames in reverse, and ?at=1.2 holds a frame. */
import {GROUPS,total} from './arrival-sets.mjs';
import STATS from './arrival-stats.mjs';
import FACTS from './arrival-models.mjs';
const by=id=>document.getElementById(id);
const body=document.body,scene=by('scene'),canvas=by('lens'),drawer=by('drawer');
const query=new URLSearchParams(location.search);
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const ART='./app/Studio/dive/inside/scene/art/',PICS=ART+'filters/';
const next=(to,words)=>`<button type="button" class="primary" data-go="${to}">${words} →</button>`;
/* A magnified square of the real picture: before and after, with one pixel marked.
   The numbers below come from art/filters/record.json. */
const ZOOM=[245,140,80,45];
function pixels(name,[x,y],before,after){
 const mark=`left:${(x-ZOOM[0])/ZOOM[2]*100}%;top:${(y-ZOOM[1])/ZOOM[3]*100}%`;
 const cell=(file,label,n)=>`<figure><div class="zoom" style="background-image:url(${PICS+file}.webp)"><i style="${mark}"></i></div><figcaption>${label} <b>${n}</b></figcaption></figure>`;
 return `<div class="pixels">${cell('original','Before',before)}<span aria-hidden="true">→</span>${cell(name,'After',after)}</div>`
}
/* The whole crack mask, as people drew it and as the second model drew it. */
const masks=()=>`<div class="pixels whole">${[['people','Marked by people'],['crack','Marked by Model 2']].map(([file,label])=>`<figure><img src="${PICS+file}.webp" alt="Crack area, ${label.toLowerCase()}" width="640" height="360"><figcaption>${label}</figcaption></figure>`).join('')}</div>`;
/* Old against new: one bar each, on the same scale. */
const bench=(name,...rows)=>`<table class="bench"><caption>${name}</caption><tbody>${rows.map(([who,part,says],i)=>`<tr${i===rows.length-1?' class="won"':''}><th scope="row">${who}</th><td><i style="width:${Math.round(part*100)}%"></i></td><td>${says}</td></tr>`).join('')}</tbody></table>`;
/* Share of each test that came out fully right, averaged over three training runs. */
const SETUPS=[['Current',93,14,66,63,'Tiny'],['e5-small',90,56,86,93,'121 MB'],['XLM-R',98,63,84,86,'282 MB'],['MARBERTv2',99,67,83,96,'166 MB'],
 ['XLM-R Arabic + e5-small English',98,57,86,89,'403 MB'],['MARBERTv2 Arabic + e5-small English',100,72,86,99,'286 MB'],['MARBERTv2 Arabic + XLM-R English',100,78,84,96,'447 MB']];
const scores=()=>{
 const top=[1,2,3,4].map(k=>Math.max(...SETUPS.map(r=>r[k])));
 return `<table class="scores"><thead><tr>${['Setup','Existing test','New wording','Published English','“Not” in directions','8-bit size'].map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${SETUPS.map((r,i)=>`<tr${i===5?' class="won"':''}><th scope="row">${r[0].replace(' + ','<br>+ ')}</th>${r.slice(1).map((x,k)=>`<td>${k>3?x.replace(' ','&nbsp;'):x===top[k]?`<b>${x}%</b>`:x+'%'}</td>`).join('')}</tr>`).join('')}</tbody></table>`
};
/* The size of one model, or of two side by side. The 8-bit sizes are from the table above. */
const specs=(...keys)=>{
 const size={marbert:SETUPS[3][5],e5:SETUPS[1][5]},n=x=>x.toLocaleString('en-GB'),cells=(name,of)=>`<tr><th scope="row">${name}</th>${keys.map(k=>`<td>${of(FACTS[k],k)}</td>`).join('')}</tr>`;
 return `<table class="specs">${keys.length>1?`<thead><tr><td></td>${keys.map(k=>`<th scope="col">${FACTS[k].name}</th>`).join('')}</tr></thead>`:''}<tbody>${cells('Layers',m=>m.layers)+cells('Attention heads',m=>m.heads)+cells('Numbers per word',m=>n(m.wide))+cells('Feed-forward width',m=>n(m.forward))+cells('Word pieces it knows',m=>n(m.words))+cells('8-bit size',(m,k)=>size[k])}</tbody></table>`
};
/* Accuracy, next to what it is compared with. rows: name, this one, the other one. */
const right=(heads,rows)=>`<table class="specs"><thead><tr><td></td>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([name,a,b])=>`<tr><th scope="row">${name}</th><td>${a}%</td><td>${b}%</td></tr>`).join('')}</tbody></table>`;
/* Our tagger next to the transformer pair from the language chip slide. rows: name, ours, theirs. */
const versus=(other,rows)=>`<table class="specs"><thead><tr><td></td><th scope="col">Our tagger</th><th scope="col">${other}</th></tr></thead><tbody>${rows.map(([name,a,b])=>`<tr><th scope="row">${name}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;
const TESTS={existing:'Existing test',new:'New wording',published:'Published test',turns:'“Not” in directions'};
const tested=key=>right([FACTS[key].name,'Current'],Object.entries(FACTS[key].tests).map(([k,both])=>[TESTS[k],...both.map(([n,of])=>Math.round(n/of*100))]));
/* What each word came out as, and how sure the model was. */
const NAMES={want:'Want',avoid:'Avoid',target:'Target',negator:'Not',other:'Other',condition:'If'};
const outcome=key=>`<table><thead><tr><th scope="col">Word piece</th><th scope="col">Role</th><th scope="col">How sure</th></tr></thead><tbody>${FACTS[key].pieces.map(([w,r,p])=>`<tr><td${key==='marbert'?' lang="ar" dir="rtl"':''}>${w}</td><td>${NAMES[r]}</td><td>${(Math.max(...p)*100).toFixed(1)}%</td></tr>`).join('')}</tbody></table>`;
const inside=(key,start)=>`<h2>A real model in <em>a drawn diagram.</em></h2>
 <p><b>Real:</b> the sizes, the word pieces and the roles. We ran our trained ${FACTS[key].name} on this request and saved what it returned. The brightness of the six small squares in “Our layer” is its real score for each role.</p>
 <p><b>Drawn:</b> the light, the colours and the patterns inside the other squares. The lines in “Self-attention” only mean that every word looks at every other word. They do not show how strongly.</p>
 <h3>What it returned</h3>${outcome(key)}
 ${start}
 <h3>From top to bottom</h3>
 <p><b>Word pieces.</b> The model cuts the request into pieces it knows. Two extra pieces mark the start and the end. We left those out of the drawing.</p>
 <p><b>Numbers.</b> Each piece becomes ${FACTS[key].wide} numbers that say what it is and where it sits.</p>
 <p><b>Twelve layers.</b> In self-attention, each word collects information from all the words. In the feed-forward step, each word is worked on by itself. After each step the result is added to what went in, then normalised.</p>
 <p><b>Our layer.</b> The last step turns each word’s numbers into six scores: want, avoid, target, not, if and other. The highest score wins.</p>
 <h3>What we trained</h3>
 <p>We did not build this model from nothing. We started from the published ${FACTS[key].name}, added the last layer, and trained it together with the twelve layers on our own requests. The table of word pieces stayed as it was.</p>
 <h3>How accurate it is</h3>
 <p>The numbers on the slide are only for the language this model reads. They add up three training runs, and a request counts only when every word’s role is right. For “not” in directions, both sentences of a pair must be right.</p>
 <table><thead><tr><th scope="col">Test</th><th scope="col">Requests</th><th scope="col">${FACTS[key].name}, three runs</th><th scope="col">Current</th></tr></thead><tbody>${Object.entries(FACTS[key].tests).map(([k,[a,b]])=>`<tr><td>${TESTS[k]}</td><td>${b[1]}</td><td>${a.join(' of ')}</td><td>${b.join(' of ')}</td></tr>`).join('')}</tbody></table>
 <p>The tests are small. We had seen the existing test before, and Claude wrote the requests with new wording.${key==='e5'?' The published test is HuRIC. The model was trained on HuRIC’s own training part for it.':''} In the last row, “Current” is our simple word-count model. The current tagger still runs the demo.</p>
 <h3>How big it is</h3>${specs('marbert','e5')}
 <p><a href="./app/NLP/pretrained/README.md">Read the full comparison</a></p>`;
const SETS=GROUPS.reduce((n,g)=>n+g.sets.length,0);
/* The development numbers, as tools/story_stats.py counted them. */
const figures=()=>`<dl class="figures">${[[STATS.commits,'commits'],[STATS.pushes,'pushes'],[STATS.pulls,'pull requests'],[STATS.merged,'merged'],[STATS.branches,'branches']].map(([n,what])=>`<div><dt>${what}</dt><dd>${n}</dd></div>`).join('')}</dl>`;
const stops=[
 {chapter:'The box',title:'We wanted to think <br>a little bit <br><em>outside the box.</em>',name:'The box',
  controls:next(1,'Open the box')},
 {chapter:'The robot',title:'Meet <em>Evidence-AI.</em>',name:'Meet Evidence-AI',
  line:'An inspection robot concept.',controls:next(2,'What is it?')},
 {chapter:'The idea',title:'What’s <br><em>Evidence-AI?</em>',name:'What’s Evidence-AI?',
  line:'A student project with one question: when should you believe a machine? We imagined an underwater inspection robot, then ran three separate experiments.',
  more:'<ul class="senses"><li><b>See</b>underwater pictures</li><li><b>Move</b>distance sensors</li><li><b>Listen</b>typed instructions</li></ul>',
  controls:next(3,'How it sees')},
 {chapter:'DIP · Digital image processing',title:'First, it has <br><em>to see.</em>',name:'First, it has to see',
  line:'Water changes colours and blurs detail. These are four of the filters we tested.',
  controls:next(4,'Start with colour')},
 {chapter:'DIP · Filter 1 of 4',title:'<em>Colour.</em>',name:'Colour',
  method:['Linear point operation','red × 1.5 − 10, green × 1.2 − 20, blue × 1.2 − 40'],
  rule:'<i>g</i> = <i>P</i> · <i>f</i> + <i>L</i>',
  line:'Brightness and contrast, set for each colour.',
  more:pixels('colour',[250,165],'red 128','red 182')+'<p class="sum">128 × 1.5 − 10 = 182</p>',
  controls:next(5,'Next: median')},
 {chapter:'DIP · Filter 2 of 4',title:'<em>Median.</em>',name:'Median',
  method:['Median filter','3 × 3 window'],
  rule:'<i>g</i> = middle of the sorted 3 × 3',
  line:'Sort nine neighbours and keep the fifth.',
  more:pixels('median',[319,164],'60','57')+'<p class="sum">56 56 56 57 <b>57</b> 58 58 58 60</p>',
  controls:next(6,'Next: sharpen')},
 {chapter:'DIP · Filter 3 of 4',title:'<em>Sharpen.</em>',name:'Sharpen',
  method:['Unsharp masking','5 × 5 Gaussian blur, k = 0.5'],
  rule:'<i>g</i> = <i>f</i> + <i>k</i> (<i>f</i> − <i class="bar">f</i>)',
  line:'Find what blurring removes, then add some of it back.',
  more:pixels('sharpen',[313,155],'104','108')+'<p class="sum">104 + 0.5 × (104 − 97) = 107.5, stored as 108</p>',
  controls:next(7,'Next: edges')},
 {chapter:'DIP · Filter 4 of 4',title:'<em>Edges.</em>',name:'Edges',
  method:['Canny edge detector','5 × 5 Gaussian blur (σ = 1.4), thresholds 49 and 98'],
  rule:'<i>G</i> = √(<i>G<sub>x</sub></i>² + <i>G<sub>y</sub></i>²) <small>≈ |<i>G<sub>x</sub></i>| + |<i>G<sub>y</sub></i>|, used here</small>',
  line:'Smooth, measure the change, thin the lines. Keep strong edges and any weak ones joined to them.',
  more:pixels('edges',[315,155],'','')+'<p class="sum">|−52| + |−78| = 130, above 98, so it is a strong edge</p>',
  controls:next(8,'Put them together')},
 {chapter:'DIP · All four filters',title:'All <em>together.</em>',name:'All together',
  line:'Point operation, median, then unsharp masking, with Canny edges drawn on top.',
  more:'<p class="ask">Does a nicer picture give a better answer? <b>Not always.</b></p>',
  controls:next(9,'Can a model find the crack?')+'<button type="button" data-sheet="evidence">See the results ↗</button>'},
 {chapter:'NN · Two ConvNeXt-Atto models',title:'Find it, then <br><em>trace it.</em>',name:'Two models look',
  line:'Model 1 scores 64 tiles for pipe. Model 2 labels every pixel: crack or not.',
  more:masks()+'<p class="ask">On this photo, they overlap by <b>80%</b>.</p><p class="sum">No pipe here, so Model 1’s 3 marked tiles are mistakes.</p>',
  controls:next(10,'Look inside')+'<button type="button" data-sheet="evidence">How well does it work? ↗</button><button type="button" data-replay>Scan again ↺</button>'},
 {chapter:'NN · Inside the pipe model',title:'Nobody drew <br><em>these filters.</em>',name:'Inside the network',
  line:'The network learned them from labelled photos. Stage by stage the squares get bigger, until the pipe stands out from the sand.',
  more:'<p class="ask">Here it marked <b>16 of 18</b> pipe tiles, and one empty tile by mistake.</p><p class="sum">It trained on this same footage, so this is not a test.</p>'+bench('In a fair test <i>average precision, out of 1</i>',['Previous neural net',.265,'0.26'],['ConvNeXt-Atto ✓',.598,'0.60']),
  controls:next(11,'See the whole network')+'<button type="button" data-sheet="evidence">What are we seeing? ↗</button><button type="button" data-replay>Fly again ↺</button>'},
 {chapter:'NN · ConvNeXt-Atto',title:'Inside <br><em>ConvNeXt-Atto.</em>',name:'Inside ConvNeXt-Atto',
  line:'Both our picture models use this design. In places like the ones they learned from, one found 84% of the pipe and the other found 91% of the crack.',
  more:right(['Similar places','New places'],[['Pipe tiles found',84,12],['Empty tiles marked',5,1],['Crack found',91,52],['Crack overlap',77,39]])+'<p class="sum">All on photos they did not train on. In new places, both miss much more.</p>',
  controls:next(12,'Now the words')+'<button type="button" data-sheet="evidence">What are we seeing? ↗</button><button type="button" data-replay>Run it again ↺</button>'},
 {chapter:'NLP · Three transformers',title:'Now it has <em>to listen.</em>',name:'The language chip',
  line:'We trained three transformers and tried them in pairs.',
  more:scores()+'<p class="sum">We picked MARBERTv2 for Arabic with e5-small for English. The current tagger still runs the demo.</p>',
  controls:next(13,'Look inside them')+'<button type="button" data-sheet="evidence">How did we test them? ↗</button><button type="button" data-replay>Go in again ↺</button>'},
 {chapter:'NLP · MARBERTv2',title:'Inside <br><em>MARBERTv2.</em>',name:'Inside MARBERTv2',
  line:'It read all 48 Arabic test requests fully right, and 80% of the ones with unfamiliar wording. This one says: “Improve the image, and don’t follow the wall.”',
  more:tested('marbert')+'<p class="sum">Arabic requests read fully right, averaged over three training runs.</p>',
  controls:next(14,'Now the English one')+'<button type="button" data-sheet="evidence">What are we seeing? ↗</button><button type="button" data-replay>Run it again ↺</button>'},
 {chapter:'NLP · e5-small',title:'Inside <br><em>e5-small.</em>',name:'Inside e5-small',
  line:'It read all 36 English test requests fully right, and 65% of the ones with unfamiliar wording. The design is the same, but half as wide.',
  more:tested('e5')+'<p class="sum">English requests read fully right, averaged over three training runs.</p>',
  controls:next(15,'Now a request')+'<button type="button" data-sheet="evidence">What are we seeing? ↗</button><button type="button" data-replay>Run it again ↺</button>'},
 {chapter:'NLP · One Arabic request',title:'Inside <br><em>one word.</em>',name:'Inside one word',
  line:'The request says: “Improve the image, and don’t follow the wall.” In Egyptian Arabic, that “don’t” hides inside one word.',
  more:bench('Requests with a hidden “not” <i>read fully right, of 18</i>',['Word left whole',0,'0'],['Word split first',1,'18'])+versus('MARBERTv2',[['All Egyptian tests','45 of 48','48 of 48']])+'<p class="sum">Our small tagger reads this slide. MARBERTv2 gives the same roles.</p>',
  controls:next(16,'Now two actions')+'<button type="button" data-sheet="evidence">How does it read this? ↗</button><button type="button" data-replay>Read it again ↺</button>'},
 {chapter:'NLP · Two actions',title:'Two actions, <br><em>one sentence.</em>',name:'Two actions, one sentence',
  line:'Read alone, each “inspect” looks forbidden. Our tagger also checks the role before it.',
  more:bench('Requests with a “do” and a “don’t” <i>read fully right, of 65</i>',['Attention model',3/65,'3'],['Each word alone',20/65,'20'],['Our tagger',1,'65'])+versus('Transformers',[['All test requests','78 of 84','84 of 84'],['Unfamiliar wording','5 of 36','26 of 36']])+'<p class="sum">The public demo keeps our tagger: the transformers take 286 MB, and MARBERTv2 has no licence to share.</p>',
  controls:next(17,'The data')+'<button type="button" data-sheet="evidence">How did we test it? ↗</button><button type="button" data-replay>Read it again ↺</button>'},
 {chapter:'Project · Datasets',title:'The data <br><em>behind it.</em>',name:'The datasets',
  line:`${SETS} datasets. Ten are public, seven we wrote ourselves, and one is the team’s own photo archive.`,
  more:`<ul class="sums">${GROUPS.map(g=>`<li><b>${total(g).toLocaleString('en-GB')}</b> ${g.unit} ${g.name==='NLP'?'for NLP':g.name==='Sensors'?'from sensors':'for '+g.name.toLowerCase()}</li>`).join('')}</ul>`,
  controls:next(18,'How it was built')+'<button type="button" data-sheet="evidence">Sources and splits ↗</button><button type="button" data-replay>Show again ↺</button>'},
 {chapter:'Project · Development',title:'How it <br><em>was built.</em>',name:'Development in numbers',
  line:'Our GitHub repository in numbers. Each block is one commit, and gold marks a merged pull request.',
  more:figures(),
  controls:'<button type="button" class="primary" data-sheet="evidence">How did we count? ↗</button><button type="button" data-replay>Build it again ↺</button>'}
];
const LAST=stops.length-1,FILTERS=['colour','median','sharpen','edges','merge4','crack','inside'];
const DWELL=[1.5,2.5,8,5,7,7,7,8,7,9,12,12,14,12,11,12,14,0];          // seconds to read each stop while Play runs
/* The sections: first slide, address, name. The first four each have a tab. */
const PARTS=[[0,'','Journey'],[3,'#dip','Digital image processing'],[9,'#nn','Neural networks'],[12,'#nlp','Natural language processing'],[17,'#project','Project']],
 SIZE=PARTS.map(([start],i)=>(PARTS[i+1]?.[0]??stops.length)-start),TABS=[...by('routes').querySelectorAll('a')].slice(0,4);
const asked=()=>PARTS.find(([,hash])=>hash===location.hash)?.[0]??0;
const two=n=>String(n).padStart(2,'0');
let film=null,reading=false,shown=-1;
let t=0,want=asked(),clock=0,last=0,raf=0,dirty=true,swap=0,auto=false,rest=0,pace=1;
const held=query.has('at')?Math.max(0,Number(query.get('at'))||0):null;
const when=i=>film?film.stops[i]:i;

function put(id,html){by(id).innerHTML=html||'';by(id).hidden=!html}
function write(i){
 if(shown===i)return;
 const first=shown<0;shown=i;
 const s=stops[i],focused=by('interaction').contains(document.activeElement);
 scene.dataset.stop=i;scene.toggleAttribute('data-filter',i>3&&i!==8&&i<11);
 if(!first||i){
  by('chapter').textContent=s.chapter;by('title').innerHTML=s.title;
  put('method',s.method&&`<b>${s.method[0]}</b> ${s.method[1]}`);put('rule',s.rule);put('storyline',s.line);put('more',s.more);
  by('interaction').innerHTML=s.controls;
  if(focused)by('interaction').firstElementChild.focus({preventScroll:true})
 }
 if(reading)still(i)
}
function still(i){
 const pic=by('still'),raw=by('raw'),k=i>10?-1:i-4;
 pic.src=i===18?ART+'build.webp':i===17?ART+'data.webp':i===16?ART+'pair.webp':i===15?ART+'words.webp':i===14?ART+'e5.webp':i===13?ART+'marbert.webp':i===12?ART+'chip.webp':i===11?ART+'net.webp':i<3?ART+'rover.webp':PICS+(k<0?'original':FILTERS[k])+'.webp';
 pic.alt=i===18?'A staircase of blocks climbs around the rover, one block for each commit, with gold blocks where a pull request was merged':i===17?'Three glass sheets list the datasets for image processing, NLP and sensors':i===16?'The rover throws a hologram of the request. Its first half lights pipe A, which has a tick. Its second half lights pipe B, which has a red X':i===15?'The rover throws a hologram of an Arabic request. Seven parts each have a role, and a red X covers the part that means not':i===13||i===14?'A diagram of '+FACTS[i===13?'marbert':'e5'].name+' in glass squares: word pieces at the top, then numbers, twelve layers and our own layer, and one role for each word at the bottom':i===12?'A glowing chip with three stacks of glass plates, one stack for each language model':i===11?'A diagram of ConvNeXt-Atto in glass squares: an underwater photo goes through four stages, then our layer scores 64 tiles and the pipe tiles turn gold':i<3?'Six-wheeled concept inspection rover':i===9?'The crack as Model 2 marked it':i===10?'One map from each of the four stages. The squares get bigger and the pipe gets clearer':'Cracked concrete under water'+(k<0?', before any filter':', after: '+stops[i].name);
 raw.src=PICS+(i===10?'pipe':i===9?'merge3':'original')+'.webp';raw.alt=i===10?'A pipe on the sand under water':'Cracked concrete under water, '+(i===9?'filtered':'before any filter');
 pic.hidden=!i;raw.hidden=k<0
}
function mark(){
 // The words come in while the picture is still settling.
 const moving=!!film&&!reading&&(t>when(want)||t<film.words[want]),state=moving?'moving':'ready';
 if(!moving)write(want);
 if(scene.dataset.state!==state)scene.dataset.state=state;
 by('count').textContent=two(want+1)+' / '+two(stops.length);
 const part=PARTS.findLastIndex(([start])=>want>=start);
 by('readout').textContent=`${PARTS[part][2]} · ${want-PARTS[part][0]+1} of ${SIZE[part]}`;
 [...by('tape').children].forEach((piece,i)=>{piece.firstElementChild.style.transform=`scaleX(${Math.max(0,Math.min(1,(want+1-PARTS[i][0])/SIZE[i]))})`});
 TABS.forEach((a,i)=>i===part?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 by('play').textContent=auto?'❚❚':'▶';by('play').setAttribute('aria-label',auto?'Pause the story':'Play the story');
 // Disabling the button that has focus would drop the keyboard user's place.
 for(const [b,off] of [[by('back'),!want],[by('next'),want===LAST&&!moving]]){
  if(off&&document.activeElement===b)by('play').focus({preventScroll:true});
  b.disabled=off
 }
}
function jump(){
 // No travelling: fade the picture out, change the frame, fade it back.
 clearTimeout(swap);rest=0;
 const cut=()=>{t=when(want);mark();dirty=true;wake()};
 if(film&&!reading&&calm.matches){
  body.classList.add('swap');swap=setTimeout(()=>{cut();body.classList.remove('swap')},290)
 }else cut()
}
function go(to){
 to=Math.max(0,Math.min(LAST,to));
 const far=Math.abs(to-want)>1;want=to;rest=0;
 if(reading||calm.matches||far||!film){jump();return}
 // Backwards a stop takes about two seconds, however long it took forwards.
 pace=Math.max(1.4,(t-when(want))/2);
 mark();wake()
}
/* Run the last shot again from the slide before it. */
function replay(){
 stopAuto();if(!film||reading||calm.matches)return;
 by('play').focus({preventScroll:true});t=when(want-1);mark();wake()
}
const moving=()=>scene.dataset.state==='moving';
/* A second press in the same direction cuts the shot short. */
function step(d){
 stopAuto();
 if(moving()&&(d>0?t<when(want):t>when(want))){jump();return}
 go(want+d)
}
function stopAuto(){if(auto){auto=false;mark()}}
function play(){
 if(auto){stopAuto();return}
 auto=true;rest=DWELL[want];
 if(want===LAST&&!moving()){want=0;jump();rest=DWELL[0]}
 mark();wake();
 if(reading||calm.matches)turn()
}
let page=0;
function turn(){
 // Without the running shot, Play turns the stops like pages.
 clearTimeout(page);
 page=setTimeout(()=>{if(!auto||!(reading||calm.matches))return;if(want===LAST){stopAuto();return}go(want+1);turn()},DWELL[want]*1000)
}
function tick(now){
 raf=0;
 if(document.hidden||reading||!film)return;
 const dt=last?Math.min(.05,(now-last)/1000):1/60;last=now;
 if(!calm.matches){
  clock+=dt;
  const goal=when(want),before=t;
  if(t<goal)t=Math.min(goal,t+dt);
  else if(t>goal)t=Math.max(goal,t-dt*pace);
  if(before!==t)mark();
  if(auto&&t===goal&&!drawer.open){
   rest+=dt;
   if(want===LAST)stopAuto();
   else if(rest>=DWELL[want])go(want+1)
  }
 }
 if(held!==null){
  t=Math.min(when(LAST),held);clock=4;want=0;
  while(want<LAST&&t>=film.words[want+1])want++;
  if(t>when(want))want++;
  mark()
 }
 if(!calm.matches||dirty){film.draw(t,clock);dirty=false;body.classList.add('drawn')}
 // go() may already have asked for the next frame. A second request would start a second loop.
 if(!raf&&!calm.matches&&held===null)raf=requestAnimationFrame(tick)
}
function wake(){if(!raf){last=0;raf=requestAnimationFrame(tick)}}
function read(){
 reading=true;cancelAnimationFrame(raf);raf=0;
 body.classList.add('reading');body.classList.remove('drawn','swap');
 mark();still(want)
}
function open(tag,html){
 by('sheetTag').textContent=tag;by('paper').innerHTML=html;
 if(!drawer.open)drawer.showModal();drawer.scrollTop=0
}
const contents=()=>open('Contents',`<h2>Where <em>to?</em></h2>
 ${PARTS.map(([start,,name],p)=>`<h3>${name}</h3><div class="routegrid">${stops.slice(start,start+SIZE[p]).map((s,k)=>`<button type="button" data-go="${start+k}"${start+k===want?' aria-current="true"':''}><b>${two(start+k+1)}</b>${s.name}</button>`).join('')}</div>`).join('')}
 <h3>Neural networks · AIE231</h3><p><a href="./NN.html">The blind turn · Five-minute interactive presentation</a></p>
 <h3>The detailed review</h3><p><a href="./?edition=full">Full journey</a></p><p><a href="./?present=CSE281">DIP: underwater images</a></p>
 <p><a href="./?present=AIE231">NN: the wrong turn</a></p><p><a href="./?present=AIE241">NLP: the instruction</a></p>`);
/* Old network against the new one, on parts of the footage each was not trained on. */
const PIPES=`<h3>ConvNeXt against our previous neural net</h3>
 <p><b>We picked ConvNeXt-Atto.</b> A larger version, Pico, scored slightly higher, but it is two and a half times the size.</p>
 <p>Both looked for pipe tiles in five blocks of footage. Each block was scored by a model that had not trained on it. A perfect score is 1.</p>
 <table><thead><tr><th scope="col">Finding pipes</th><th scope="col">Average precision</th><th scope="col">Macro-F1</th></tr></thead><tbody>
 <tr><td>Previous neural net</td><td>0.265</td><td>0.434</td></tr><tr><td><b>ConvNeXt-Atto</b></td><td>0.598</td><td>0.665</td></tr><tr><td>ConvNeXt-Pico, larger</td><td>0.611</td><td>0.675</td></tr></tbody></table>
 <p>The ConvNeXt scores are averages of three training runs. We then tried a pipe neither model had seen. Average precision was 0.234 for the old net and 0.527 for Atto. Atto wrongly marked fewer than 1% of the empty tiles, against 22%, but it caught only 12% of the pipe tiles, against 25%.</p>`;
function evidence(){
 if(want<3)open('What is real here',`<h2>This part is <em>drawn.</em></h2>
 <p>The box, the water and the rover are a 3D illustration. The rover is a concept, and it has not been tested underwater.</p>
 <p>The measurements come later, from three separate course experiments.</p><p><a href="./REPORT.html">Read the report</a></p>`);
 else if(want===18)open('What is real here',`<h2>Counted from <em>GitHub.</em></h2>
 <p>The staircase holds all ${STATS.commits} commits, oldest at the bottom. The ${STATS.merged} gold blocks are where a pull request was merged. We counted before these two project slides were merged, so the numbers have grown since.</p>
 <h3>What each number means</h3>
 <p><b>Pushes</b> are the push entries in GitHub’s activity log, on every branch. A merge or a new branch has its own entry and is not counted as a push. <b>Commits</b> are those on the main branch, with merge commits included.</p>
 <p>Work from before the public repository was created is not in these numbers.</p>
 <p><a href="https://github.com/KhaledSucceed/EVIDENCE-AI/pulls?q=is%3Apr">See the pull requests</a></p>`);
 else if(want===17)open('What is real here',`<h2>${SETS} datasets, <em>three subjects.</em></h2>
 <p>The numbers say how much of each dataset we used, which can be less than what was published.</p>
 ${GROUPS.map(g=>`<h3>${g.name}</h3><table><thead><tr><th scope="col">Dataset</th><th scope="col">Used</th><th scope="col">How it was split</th><th scope="col">Source</th></tr></thead><tbody>${g.sets.map(([name,n,each,,split,from,link,terms])=>`<tr><td><b>${name}</b></td><td>${n.toLocaleString('en-GB')} ${each}</td><td>${split}</td><td>${link?`<a href="${link}">${from}</a>`:from}${terms?`<br>${terms}`:''}</td></tr>`).join('')}</tbody></table>`).join('')}
 <p>The project’s own language examples were written with help from AI tools, so they are not real operator speech. The two ConvNeXt-Atto models and the three language models also started from weights that other people had trained on much larger data.</p>
 <p><a href="./DATA.md">Read the data register</a></p>`);
 else if(want===16)open('What is real here',`<h2>One to do, <em>one to leave.</em></h2>
 <p>The rover, the hologram, the pipes, the tick and the X are drawn. The parts and their roles are what our current tagger returned for “Inspect pipe A but do not inspect pipe B”. This exact sentence is not one of the test requests. Nothing was sent to a rover.</p>
 <table><thead><tr><th scope="col">Word</th><th scope="col">Each word alone</th><th scope="col">Our tagger</th></tr></thead><tbody>
 <tr><td>Inspect</td><td>Forbidden (wrong)</td><td>Requested</td></tr><tr><td>pipe A</td><td>Target</td><td>Target</td></tr><tr><td>but do</td><td>Other</td><td>Other</td></tr><tr><td>not</td><td>Negative cue</td><td>Negative cue</td></tr><tr><td>inspect</td><td>Forbidden</td><td>Forbidden</td></tr><tr><td>pipe B</td><td>Target</td><td>Target</td></tr></tbody></table>
 <h3>How it works</h3>
 <p>“Inspect” appears twice and means something different each time. The tagger looks at a word together with the role it gave the word before. After “not”, “inspect” becomes forbidden. If it never saw that combination in training, it falls back to the word alone. A written rule then joins each action to its target.</p>
 <h3>The results</h3>
 <table><thead><tr><th scope="col">Requests read fully right</th><th scope="col">Small attention model</th><th scope="col">Each word alone</th><th scope="col">Our tagger</th><th scope="col">Transformers</th></tr></thead><tbody>
 <tr><td>With a “do” and a “don’t”</td><td>3 of 65</td><td>20 of 65</td><td>65 of 65</td><td>65 of 65</td></tr><tr><td>English part of those</td><td>2 of 26</td><td>0 of 26</td><td>26 of 26</td><td>26 of 26</td></tr><tr><td>Egyptian Arabic part</td><td>1 of 39</td><td>20 of 39</td><td>39 of 39</td><td>39 of 39</td></tr><tr><td>All test requests</td><td>9 of 84</td><td>29 of 84</td><td>78 of 84</td><td>84 of 84</td></tr></tbody></table>
 <p>A request counts only when every action, target and condition is right. We counted the 65 from the saved test results after the test was run. The attention model is a small one trained from scratch, not one of the three transformers on the language chip slide.</p>
 <h3>Why not use the transformers?</h3>
 <p>“Transformers” means MARBERTv2 for Arabic and e5-small for English. They got the same result on the existing test in all three training runs. On the 36 requests with unfamiliar wording they read 26, 24 and 28, so 26 on average, and our tagger read 5. We chose this pair after seeing these tests.</p>
 <p>The public demo still runs our tagger. The pair takes 286 MB even when compressed, and MARBERTv2 lists no licence, so we cannot share its weights. We have not measured the pair on a Raspberry Pi. Our tagger is also small enough to explain step by step, as on this slide.</p>
 <h3>What it does not show</h3>
 <p>The project wrote these test requests, and they share words and some phrases with the training ones. On 36 new requests with unfamiliar wording, the tagger read only 5 fully right. That is why a person must confirm what it understood.</p><p><a href="./app/NLP/README.md">Read the language notes</a></p>`);
 else if(want===14)open('What is real here',inside('e5','<p>Every role is right, but e5-small is much less sure than MARBERTv2, which was over 99% sure of every word. We kept the training run that did best on our validation requests, and that was its second pass through the data. The request is typed in small letters because our own code does that first.</p>'));
 else if(want===13)open('What is real here',inside('marbert','<p>Every role is right. Our own rules split the joined word <span lang="ar" dir="rtl">ومتتبعش</span> into four parts before the model sees it.</p>'));
 else if(want===15)open('What is real here',`<h2>One word, <em>four parts.</em></h2>
 <p>The rover and the hologram are drawn. The parts and their roles are what our current tagger returned for this sentence. This exact sentence is not one of the test requests, but its long word does appear in some of them.</p>
 <table><thead><tr><th scope="col">Part</th><th scope="col">In English</th><th scope="col">Role</th></tr></thead><tbody>
 <tr><td lang="ar">حسن</td><td>improve</td><td>Requested</td></tr><tr><td lang="ar">الصورة</td><td>the image</td><td>Target</td></tr><tr><td lang="ar">و</td><td>and</td><td>Other</td></tr><tr><td lang="ar">ما</td><td>not</td><td>Negative cue</td></tr><tr><td lang="ar">تتبع</td><td>follow</td><td>Forbidden</td></tr><tr><td lang="ar">ش</td><td>second half of “not”</td><td>Other</td></tr><tr><td lang="ar">الحيطة</td><td>the wall</td><td>Target</td></tr></tbody></table>
 <h3>What the X means</h3>
 <p>The X marks the part that means “not”. Because of it, “follow the wall” becomes something to avoid. The X is ours. The tagger only gives the roles.</p>
 <h3>How it works</h3>
 <p>First, a fixed list written by us splits the word <span lang="ar">ومتتبعش</span> into four parts. It also puts back the full <span lang="ar">ما</span>, which is shortened in the written word. Then the tagger, which learned from labelled requests, gives each part a role. It looks at the part and at the role before it.</p>
 <h3>Why we split words</h3>
 <table><thead><tr><th scope="col">Requests read fully right</th><th scope="col">Word left whole</th><th scope="col">Word split first</th></tr></thead><tbody>
 <tr><td>With a hidden “not”</td><td>0 of 18</td><td>18 of 18</td></tr><tr><td>All Egyptian Arabic</td><td>26 of 48</td><td>45 of 48</td></tr></tbody></table>
 <h3>Next to MARBERTv2</h3>
 <p>With the same splitting, MARBERTv2 read all 18 and all 48 in each of its three training runs. For the request on this slide it gave the same roles as our tagger.</p>
 <h3>What it does not show</h3>
 <p>The project wrote these test requests, so they are not real operator speech. A joined word that is not on our list stays whole, and the tagger then asks a person to confirm it. This is the current tagger, not the new pair of models from the last slide. No request moves the rover.</p><p><a href="./app/NLP/README.md">Read the language notes</a></p>`);
 else if(want===12)open('What is real here',`<h2>Three real models on <em>a drawn chip.</em></h2>
 <p>The rover, the doors, the chip and its colours are drawn. The models are real. Each has 12 layers and 12 attention heads. MARBERTv2 and XLM-R are 768 wide, and e5-small is 384 wide.</p>
 <h3>What we picked</h3>
 <p><b>MARBERTv2 for Arabic with e5-small for English.</b> It had the best or joint-best score on three of the four tests. MARBERTv2 with XLM-R did better on new wording, but it takes 447 MB instead of 286 MB.</p>
 <p>The current models still run the language demo. We chose the pair after seeing these scores, so it needs a new test first. Requests that mix both languages are untested.</p>
 <h3>What we tested</h3>
 <table><thead><tr><th scope="col">Test</th><th scope="col">Size</th><th scope="col">A point means</th></tr></thead><tbody>
 <tr><td>Existing test</td><td>84 requests</td><td>Every word role is right</td></tr><tr><td>New wording</td><td>36 requests</td><td>Every word role is right</td></tr><tr><td>Published English</td><td>120 requests</td><td>Every word role is right</td></tr><tr><td>“Not” in directions</td><td>24 pairs</td><td>Both sentences are right</td></tr></tbody></table>
 <p>Word roles say what is wanted, what to avoid, the target and so on. A “not” pair is a direction and the same direction forbidden. Half of those pairs, and half of the new requests, are in Egyptian Arabic. Published English is a public set called HuRIC.</p>
 <p>We trained each new model three times and averaged the scores. “Current” is our word-pair tagger for the first three tests and our word-count model for “not”. The sizes are for a compressed 8-bit copy, and the scores are for the full models.</p>
 <h3>What it does not show</h3>
 <p>The tests are small. Claude wrote and labelled the 36 new requests, so they are not real operator speech. Joined Arabic words were split first with our own rules, a step we added for the new models after seeing a test result.</p>
 <p>None of these models runs on a rover, and none is safe without written checks and a person confirming. We have not timed them on a Raspberry Pi.</p>
 <h3>Where the models come from</h3>
 <p>We did not build them from nothing. We started from <a href="https://huggingface.co/UBC-NLP/MARBERTv2">MARBERTv2</a>, <a href="https://huggingface.co/FacebookAI/xlm-roberta-base">XLM-R base</a> and <a href="https://huggingface.co/intfloat/multilingual-e5-small">multilingual e5-small</a>, then trained them on our requests, and on HuRIC for the published test. MARBERTv2 lists no licence, so its weights are not shared here.</p><p><a href="./app/NLP/pretrained/README.md">Read the full comparison</a></p>`);
 else if(want===11)open('What is real here',`<h2>A real model in <em>a drawn diagram.</em></h2>
 <p><b>Real:</b> the photo, the sizes, the map shown in each stage, the 64 scores and the tiles marked in gold. They come from our saved pipe model reading this photo.</p>
 <p><b>Drawn:</b> the light, the colours and the patterns inside the opened block.</p>
 <h3>From input to output</h3>
 <p><b>Input.</b> The photo is squeezed to 256 × 256 pixels, then cut into squares of 4 × 4 pixels. That leaves 64 × 64 squares.</p>
 <table><thead><tr><th scope="col">Stage</th><th scope="col">Blocks</th><th scope="col">Squares</th><th scope="col">Maps</th></tr></thead><tbody>
 <tr><td>1</td><td>2</td><td>64 × 64</td><td>40</td></tr><tr><td>2</td><td>2</td><td>32 × 32</td><td>80</td></tr><tr><td>3</td><td>6</td><td>16 × 16</td><td>160</td></tr><tr><td>4</td><td>2</td><td>8 × 8</td><td>320</td></tr></tbody></table>
 <p><b>One block.</b> A 7 × 7 filter looks at each square and its neighbours, one map at a time. The result is normalised. Then the block mixes the maps: it widens to four times as many, applies a curve called GELU, and narrows back. Last, it adds what came in.</p>
 <p><b>Between stages.</b> Every 2 × 2 squares become one, and the number of maps doubles.</p>
 <p><b>Our layer.</b> It turns the 320 maps into one score for each of the 64 tiles. A tile turns gold at 0.68 or more.</p>
 <h3>How accurate they are</h3>
 <table><thead><tr><th scope="col">Test</th><th scope="col">Similar places</th><th scope="col">New places</th></tr></thead><tbody>
 <tr><td>Pipe tiles found</td><td>84%</td><td>12%</td></tr><tr><td>Empty tiles marked by mistake</td><td>5%</td><td>under 1%</td></tr>
 <tr><td>Crack area found</td><td>91%</td><td>52%</td></tr><tr><td>Marked area that is crack</td><td>83%</td><td>60%</td></tr><tr><td>Overlap with people’s marks</td><td>77%</td><td>39%</td></tr></tbody></table>
 <p><b>Pipe, similar places:</b> the same recipe with part of this footage held back. On held-back parts of our other pipe footage, it found 59% and wrongly marked 8%. <b>New places:</b> an earlier version that had never seen this pipe. The saved model has seen both sets, so its own accuracy is not measured.</p>
 <p><b>Crack, similar places:</b> 156 photos of concrete under water, from the same collection it learned from. <b>New places:</b> 36 small photos of cracked pipes on land.</p>
 <h3>The model that traces cracks</h3>
 <p>It uses the same four stages, but not this last layer. It joins the maps from all four stages with the fine detail of the photo, and labels every pixel as crack or not. The diagram does not show that part. It has 3.59 million learned numbers, and the pipe model has 3.37 million.</p>
 <h3>What we trained</h3>
 <p>We did not build this design. We started from the published <a href="https://huggingface.co/timm/convnext_atto.d2_in1k">ConvNeXt-Atto</a>, which had learned from everyday photos, added our own last layers, and trained everything together on our photos.</p>
 <p>This is one photo, not a test. Others from the same footage were used in training.</p>
 <h3>The photo</h3><p>SubPipe by OceanScan-MST, <a href="https://doi.org/10.5281/zenodo.12666132">Zenodo</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We made it smaller.</p>`);
 else if(want===10)open('What is real here',`<h2>Real values from <em>inside the model.</em></h2>
 <p>This is our own pipe model, a ConvNeXt-Atto, reading one real underwater photo. Every square you flew past is a value the network worked out. The colours are ours: dark is low, gold is high.</p>
 <table><thead><tr><th scope="col">Stage</th><th scope="col">Squares</th><th scope="col">Maps it makes</th></tr></thead><tbody>
 <tr><td>1</td><td>64 × 64</td><td>40</td></tr><tr><td>2</td><td>32 × 32</td><td>80</td></tr><tr><td>3</td><td>16 × 16</td><td>160</td></tr><tr><td>4</td><td>8 × 8</td><td>320</td></tr></tbody></table>
 <p>We show four maps from each stage and picked the ones that follow the pipe most closely. Most of the others look much less like a pipe. The model reads a square picture, so we stretched the maps back to the photo’s shape.</p>
 <h3>The answer</h3>
 <p>The model marked 20 of the 64 tiles in gold. People had outlined the pipe: 16 of those tiles are pipe, 1 is empty and 3 are only partly pipe, so we did not count them. It missed 2 pipe tiles.</p>
 <h3>Is it a test?</h3>
 <p>No. This exact photo was not used in training, but others from the same footage were, some taken about a second apart. For a fairer check we trained the same recipe with part of the footage held back. On the held-back parts it caught 84% of the pipe tiles and wrongly marked 5% of the empty ones. No third pipe has been tried.</p>
 ${PIPES}
 <h3>Not the same version as the last slide</h3>
 <p>Model 1 on the last slide learned from one set of footage and never saw this one. On 643 photos from here it caught only 12% of the pipe tiles. This version learned from both sets.</p>
 <h3>The photo</h3><p>SubPipe by OceanScan-MST, <a href="https://doi.org/10.5281/zenodo.12666132">Zenodo</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We made it smaller. The model also trained on <a href="https://huggingface.co/datasets/EduardoLawson1/Lpipe">Lpipe</a>, CC BY 4.0.</p>`);
 else if(want===9)open('What is real here',`<h2>Tested on concrete, <em>then on pipes.</em></h2>
 <p>We scored Model 2 on photos it was not trained on. Overlap is the area that the model and people both marked, divided by the area that either marked.</p>
 <table><thead><tr><th scope="col">156 photos of concrete under water</th><th scope="col">Overlap</th><th scope="col">Precision</th><th scope="col">Recall</th></tr></thead><tbody>
 <tr><td>Model 2</td><td>77%</td><td>83%</td><td>91%</td></tr><tr><td>Canny, gaps filled</td><td>5%</td><td>19%</td><td>6%</td></tr></tbody></table>
 <table><thead><tr><th scope="col">36 photos of cracked pipes on land</th><th scope="col">Overlap</th><th scope="col">Precision</th><th scope="col">Recall</th></tr></thead><tbody>
 <tr><td>Model 2</td><td>39%</td><td>60%</td><td>52%</td></tr><tr><td>Canny, gaps filled</td><td>4%</td><td>4%</td><td>46%</td></tr></tbody></table>
 <p>Precision is how much of the marked area is really crack. Recall is how much of the crack was marked. Canny only draws outlines, so we filled the small gaps between its lines to give it a fairer chance.</p>
 <h3>Why there was a second round</h3>
 <p>Our first version learned from concrete only. On the same pipes it overlapped by just 8%, because it marked shadows and soil. We retrained it with cracked walls, intact pipes, seabed and cracks blended onto pipe photos. The pipe test photos were never used for training, but seeing that failure shaped the second round, so this is a second look at them. The first version was scored on the same concrete photos too, with 76% overlap.</p>
 <h3>What it does not show</h3>
 <p>We found no labelled photos of a cracked pipe under water, so that is untested. So is this robot. The pipe photos are few and small. The model finds cracks, not holes: it found 1 of 10 pipes that only had holes. The concrete photos come from one collection, so the same block may appear in training from another side.</p>
 <h3>The two models</h3>
 <p>They share a ConvNeXt-Atto body. Model 1 learned pipe from an earlier set of seabed footage and marks a tile at 0.68 or above. This photo has no pipe, but it still marked 3 of the 64 tiles. On the unfiltered photo it marked 6. Model 2 gives each pixel a score and marks it at 0.40 or above.</p>
 <p>Each network reads the whole picture at once. The moving scan is there so you can follow it. The models saw the filtered picture without the drawn edges. On the unfiltered photo, Model 2’s overlap was 78%.</p>
 <p>Model 2’s training photos: Underwater_crack, <a href="https://doi.org/10.5281/zenodo.23735697">AfriCrack</a>, <a href="https://doi.org/10.5281/zenodo.15792142">Cooperamos UJI pipes</a>, <a href="https://huggingface.co/datasets/EduardoLawson1/Lpipe">Lpipe</a> and <a href="https://doi.org/10.4121/4f1dff25-e157-4399-a5d4-478055461689">SeaClear</a>, all CC BY 4.0. The <a href="https://universe.roboflow.com/manjari/image-segmentation-pipe-crack">pipe test photos</a> are not shown here because their rights are unclear.</p>
 <h3>The photo</h3><p>Shuai Teng, <a href="https://doi.org/10.17632/g962rbm77b.1">Underwater_crack</a>, Mendeley Data, 2025, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We cropped, enlarged and filtered it. It was one of the test photos, chosen by eye before any model saw it.</p>`);
 else open('What is real here',`<h2>Nicer is not always <em>better.</em></h2>
 <p>We filtered 900 test pictures, then asked the same program to find the pipe. This is how often it passed both position checks.</p>
 <table><thead><tr><th scope="col">Filter</th><th scope="col">Passed, out of 900</th></tr></thead><tbody>
 <tr><td>None</td><td>197</td></tr><tr><td>Median</td><td>239</td></tr><tr><td>Sharpen</td><td>148</td></tr><tr><td>Median, then sharpen</td><td>222</td></tr></tbody></table>
 <p>The 900 pictures are 15 simulated water conditions of the same 60 photographs. Colour was tested in a separate study, and Edges was only used for checking.</p>
 <h3>The photo in the beam</h3>
 <p>It is a real underwater photo of cracked concrete, and it is not one of the 900. The project’s own code made every filtered version. The four-filter mix was made for this demonstration and was never scored.</p>
 <p>Photo: Shuai Teng, <a href="https://doi.org/10.17632/g962rbm77b.1">Underwater_crack</a>, Mendeley Data, 2025, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. We cropped, enlarged and filtered it.</p>
 <p><a href="./app/DIP/paired/README.md">How the test worked</a></p><p><a href="./?present=CSE281">Open the full image study</a></p>`)
}

by('next').onclick=()=>step(1);by('back').onclick=()=>step(-1);by('play').onclick=play;
by('list').onclick=by('count').onclick=contents;by('proof').onclick=evidence;
by('close').onclick=()=>drawer.close();
drawer.addEventListener('click',e=>{if(e.target===drawer)drawer.close()});
document.addEventListener('click',e=>{
 if(e.target.closest('[data-sheet]')){evidence();return}
 if(e.target.closest('[data-replay]')){replay();return}
 const b=e.target.closest('[data-go]');if(!b)return;
 if(drawer.open)drawer.close();
 stopAuto();if(Number(b.dataset.go)!==want||moving())go(Number(b.dataset.go))
});
addEventListener('keydown',e=>{
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||drawer.open)return;
 const onControl=e.target.closest?.('button,a'),k=e.key;
 if(['ArrowRight','ArrowDown','PageDown'].includes(k)){e.preventDefault();step(1)}
 else if(['ArrowLeft','ArrowUp','PageUp'].includes(k)){e.preventDefault();step(-1)}
 else if(k===' '&&!onControl){e.preventDefault();play()}
 else if(k==='m'||k==='M')contents();
 else if(k==='e'||k==='E')evidence()
});
/* One flick of a trackpad sends many events for up to a second. It counts once. */
let flick=0;
addEventListener('wheel',e=>{
 const fresh=e.timeStamp-flick>260;flick=e.timeStamp;
 if(fresh&&!drawer.open&&!e.ctrlKey&&!moving()&&Math.abs(e.deltaY)>3)step(e.deltaY>0?1:-1)
},{passive:true});
let from=null;
canvas.parentElement.addEventListener('pointerdown',e=>{from=e.pointerType==='mouse'||!e.isPrimary||e.target.closest('button,a')?null:[e.clientX,e.clientY]});
addEventListener('pointerup',e=>{
 if(!from)return;
 const dx=e.clientX-from[0],dy=e.clientY-from[1],most=Math.abs(dx)>Math.abs(dy)?dx:dy;from=null;
 if(Math.abs(most)>36)step(most<0?1:-1)
});
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')film?.look(e.clientX/innerWidth-.5,e.clientY/innerHeight-.5)},{passive:true});
addEventListener('resize',()=>{dirty=true;wake()});
TABS.forEach((a,i)=>{a.onclick=e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey)return;
 e.preventDefault();stopAuto();history.replaceState(null,'',location.pathname+location.search+PARTS[i][1]);
 if(PARTS[i][0]!==want||moving())go(PARTS[i][0])
}});
addEventListener('hashchange',()=>{stopAuto();go(asked())});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){dirty=true;wake()}});
calm.addEventListener('change',()=>{t=when(want);mark();dirty=true;wake()});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();read()});

by('tape').innerHTML=SIZE.map(n=>`<i style="flex:${n}"><span></span></i>`).join('');
mark();
if(query.get('graphics')==='read')read();
else import('./arrival-scene.mjs').then(async m=>{
 const made=await m.makeArrival(canvas);
 if(reading)return;
 film=made;t=calm.matches||want?when(want):0;
 mark();dirty=true;wake();
 // The filtered pictures are not needed for the first stops, so they come last.
 film.load().then(()=>{dirty=true;wake()}).catch(e=>console.warn('Filter pictures:',e.message||'could not be loaded'))
}).catch(e=>{console.warn('Opening in reading view:',e.message);read()});
