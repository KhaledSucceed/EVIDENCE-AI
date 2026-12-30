import {readTeamLink,makeTeamLink} from './team-link.mjs';
const $=id=>document.getElementById(id);
const upstream='https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/';
// Use the same cue sheet and single-course file format as the desktop studio.
// The active list stays in this tab. Sharing it is a separate, explicit action.
// Presentation timing is separate from the frozen scientific session.
// Both opening scenes, their program links and their individual tests survive.
export function languageMinutes(experiments){
 const schedule=[
   ['scope','MI-A',27],['pieces','MI-A',33],
   ['context','MI-B',60],['test','MI-C',60],
   ['corpus','MI-D',60],['evidence','MI-E',60]
 ];
 return experiments.map((entry,i)=>{
   const [id,slot,seconds]=schedule[i];
   if(id!==entry.id)throw Error('The NLP scene order has changed.');
   const turn=Math.max(0,i-1);
   return {...entry,sourceSlot:entry.slot,turn,slot,seconds,turnSeconds:60,turnStart:i===1?0:i}
 })
}
export function speakerDesk({shots,course,first,last,speakingRoute,esc,outline=null,portable=false}){
 // A first name is a speaking cue, never an authorship or enrolment record.
 // The seven image modules share six camera stops. Two positions have a handoff.
 // Keep the actual upstream filenames here so menu and source can be checked together.
const sections={
 "CSE281": [
  [
   "DIP-01",
   "Water simulation and noise",
   "M1",
   "Sama",
   2,
   "m1_simulator.py#L19-L59"
  ],
  [
   "DIP-02",
   "Colour and water type estimation",
   "M2",
   "Abdullah",
   2,
   "m2_water_type.py#L15-L21"
  ],
  [
   "DIP-03",
   "Contrast and sharpening",
   "M3",
   "Manar",
   3,
   "m3_contrast.py#L9-L26"
  ],
  [
   "DIP-04",
   "Denoising and dehazing",
   "M4",
   "Kevin",
   5,
   "m4_denoise_dehaze.py#L6-L22"
  ],
  [
   "DIP-05",
   "Edges and line finding for the rover",
   "M5",
   "Khaled",
   6,
   "m5_edges_lines.py#L8-L48"
  ],
  [
   "DIP-06",
   "Segmentation for the rover",
   "M6",
   "Omar",
   6,
   "m6_segmentation.py#L135-L150"
  ],
  [
   "DIP-07",
   "Frequency and compression",
   "M7",
   "Fatma",
   7,
   "m7_freq_compress.py#L20-L53"
  ]
 ],
 "AIE231": [
  [
   "NN-01",
   "Problem, dataset and split",
   "1–3",
   "Fatma"
  ],
  [
   "NN-02",
   "Input checks and normalisation",
   "4",
   "Mahmoud"
  ],
  [
   "NN-03",
   "Architecture and forward propagation",
   "5",
   "Omar"
  ],
  [
   "NN-04",
   "Loss, backpropagation and updates",
   "6–7",
   "Noor"
  ],
  [
   "NN-05",
   "Training, selection and evaluation",
   "8–10",
   "TBD"
  ],
  [
   "NN-06",
   "Failure analysis and operator review",
   "11–13",
   "Khaled"
  ]
 ],
 "Host": [
  [
   "Prologue",
   "Opening and lens",
   "",
   "Khaled"
  ],
  [
   "Review",
   "Operator and conclusion",
   "",
   "Khaled"
  ]
 ]
};

// Five people share the short talk and the 15-stop study. Keep the six
// historical chapter identifiers available to read previously shared links.
const five='AIE241-5';
sections[five]=[
 ['MI-A','Request, words and dataset split','1–3','Islam'],
 ['MI-B','Features and learned weights','4–6','Kevin'],
 ['MI-C','Predictions, training and evaluation','7–9','Nader'],
 ['MI-D','Missed refusals, tagging and evidence','10–12','Fatma'],
 ['MI-E','Boundaries, live requests and confirmation','13–15','Khaled']
];
sections.AIE241=Array.from({length:6},(_,i)=>['NLP-0'+(i+1)]);
function migrateNlp(raw){
 const old=validate('AIE241',raw);
 // The second experiment now continues the opening minute. Never shift the
 // four later presenters forward into a different scientific responsibility.
 const migrated=validate(five,Object.fromEntries(sections[five].map(([key],i)=>[key,old['NLP-0'+(i===0?1:i+2)]])));
 return currentPreset(five,migrated)
}
function currentPreset(code,data){
 const changes={[five]:[0,3],CSE281:[5,6],AIE231:[0,2]};
 const order=changes[code];
 if(!order)return data;
 const original=sections[code].map(([slot,,,name])=>[slot,name]);
 const prior=original.map(([,name])=>name),[a,b]=order;
 [prior[a],prior[b]]=[prior[b],prior[a]];
 return original.every(([slot],i)=>data[slot]===prior[i])?Object.fromEntries(original):data
}
// Shorthand for the optional, name-free run-through. These are headings,
// never student labels or a second cue order.
const topics={
  Prologue:'Opening lens',Review:'Operator review',
  'DIP-01':'M1 · Simulation','DIP-02':'M2 · Water colour','DIP-03':'M3 · Sharpening',
  'DIP-04':'M4 · Denoising','DIP-05':'M5 · Edges & lines','DIP-06':'M6 · Segmentation','DIP-07':'M7 · Compression',
  'NN-01':'Data & split','NN-02':'Normalisation','NN-03':'Forward pass',
  'NN-04':'Backpropagation','NN-05':'Model selection','NN-06':'The wrong turn',
  'NLP-01':'The request','NLP-02':'Word features','NLP-03':'Weights & intent',
  'NLP-04':'Training & errors','NLP-05':'HuRIC & records','NLP-06':'Live requests',
  'MI-A':'Words & split','MI-B':'Feature weights','MI-C':'Fit & evaluate',
  'MI-D':'Errors & tags','MI-E':'Human review'
};
// A dedicated CSE281 talk has one stop per speaker. Keep its titles separate
// from the upstream pipe modules while using the same roster and editor.
if(outline&&course==='AIE241'){
 for(const [i,section]of sections[five].entries()){
   const frames=outline.filter(row=>row.slot===section[0]);
   if(frames.reduce((n,x)=>n+x.seconds,0)!==60)throw Error('Check the one-minute sections.');
   section[1]=frames.map(x=>x.short).join(' + ');
   section[2]=i+':00–'+(i+1)+':00';
   topics[section[0]]=frames[0].short
 }
}else if(outline){
 for(const [i,section] of sections[course].entries()){
   if(section[0]!==outline[i]?.slot)throw Error('Check this course’s speaking order.');
   section[1]=outline[i].name;
   section[2]='';
   topics[section[0]]=outline[i].short;
 }
}
function readingFor(q){
 if(q?.guide!=='NLP')return q;
 const id=Math.floor((q.cue-1)/3);
 return {...q,slot:sections[five][id][0]}
}
// The only transferable presenter data is an explicit, single-course list.
// Preferences, reviewer names, project results and student IDs stay outside it.
const format='evidence-ai/presenters/1';
function cleanName(value){
 if(typeof value!=='string'||/[\n\r\t]/.test(value))throw Error('Use one display name per section.');
 const s=value.normalize('NFC').trim().replace(/ +/g,' ');
 if(!s)return '';
 if([...s].length>40||!/\p{L}/u.test(s)||!/^[\p{L}\p{M} .’'·-]+$/u.test(s))
   throw Error('Use a name of up to 40 letters. Leave out student numbers, links and symbols.');
 return s
}
function validate(code,data){
 if(!Object.hasOwn(sections,code)||!data||Array.isArray(data)||typeof data!=='object')
    throw Error('Choose one course and its list.');
 const slots=sections[code].map(x=>x[0]),result={},seen=new Map();
 if(Object.keys(data).length!==slots.length||slots.some(slot=>!Object.hasOwn(data,slot)))
    throw Error('The section codes do not match '+code+'. Import only this team’s list.');
 for(const slot of slots){
   let name;
   try{name=cleanName(data[slot])}catch(e){throw Error(slot+' · '+e.message)}
   const k=name.toLowerCase().replace(/[ .’'·-]/g,'');
   if(name&&code!=='Host'&&seen.has(k))
     throw Error(slot+' and '+seen.get(k)+' share a display name. Check your first-name choices.');
   if(name)seen.set(k,slot);
   result[slot]=name
 }
 return result
}
function serialize(code,names){
 return JSON.stringify({format,course:code,names:validate(code,names)},null,2)+'\n'
}
function rows(text){
 // RFC-style double quotes, embedded delimiters and quoted multiline cells
 // occur in the project’s actual Allocation.csv. Reject ambiguous unclosed cells.
 const records=[];let row=[],word='',inside=false,closed=false;
 for(let i=0;i<=text.length;i++){
   const c=text[i]??'\n';
   if(inside){
     if(c!=='"')word+=c;
     else if(text[i+1]==='"'){word+='"';i++}
     else {inside=false;closed=true}
   }else if(c===','||c==='\r'||c==='\n'){
     row.push(word);word='';closed=false;
     if(c!==','){
       if(row.some(s=>s.trim()))records.push(row);
       row=[];
       if(c==='\r'&&text[i+1]==='\n')i++
     }
   }else if(c==='"'&&!word&&!closed)inside=true;
   else if(c==='"'||closed)throw Error('Check the CSV quotation marks.');
   else word+=c
 }
 if(inside||!records.length)throw Error('The CSV is empty or has an unfinished cell.');
 return records
}
function fromFile(text,code){
 const raw=text.replace(/^\uFEFF/,'').trim();
 if(raw.startsWith('{')){
   let pack;
   try{pack=JSON.parse(raw)}catch{throw Error('The presenter JSON is incomplete.')}
   if(code===five&&pack.course==='AIE241'&&pack.format===format&&Object.keys(pack).length===3)
     return migrateNlp(pack.names);
   if(Object.keys(pack).length!==3||pack.format!==format||pack.course!==code)
     throw Error('Choose a Presenters file exported for '+code+'.');
   return validate(code,pack.names)
 }
 const [head,...values]=rows(raw);
 const column=k=>head.filter(h=>h===k).length===1?head.indexOf(k):-1;
 const slot=column('Section code'),presenter=column('Presenter after vote');
 if(slot<0||presenter<0)
    throw Error('Choose Allocation.csv with “Presenter after vote” filled in. A preference is not an assignment.');
 const names=Object.create(null);
 for(const r of values){
   const key=r[slot]?.trim();
   if(!key||r.length!==head.length||Object.hasOwn(names,key))throw Error('Check for incomplete or repeated sections.');
   names[key]=r[presenter]
 }
 const checked=code===five&&Object.hasOwn(names,'NLP-01')?migrateNlp(names):validate(code,names);
 if(!Object.values(checked).some(Boolean))throw Error('No presenters entered in this allocation yet. Your draft is unchanged.');
 return checked
}
function fromPaste(text,code){
 const list=text.replace(/\r\n?/g,'\n').trim().split('\n');
 if(list.length!==sections[code].length)throw Error('Paste '+sections[code].length+' lines in section order. Use a dash for an open part.');
 return validate(code,Object.fromEntries(sections[code].map(([k],i)=>[k,list[i].trim()==='-'?'':list[i]])))
}
 const previousSpace='evidence.stage.v2.'+location.pathname,space='evidence.stage.v3.'+location.pathname,packet='evidence-ai/stage/1';
 const roster={},codes=Object.keys(sections).filter(c=>c!=='AIE241');
 const defaultsFor=c=>Object.fromEntries(sections[c].map(([s,,,name])=>[s,name||'']));
 const baseCast=()=>Object.fromEntries(codes.map(c=>[c,defaultsFor(c)]));
 const roleFor=slot=>codes.find(c=>Object.hasOwn(roster[c],slot));
 const layout=five;
 let concealed=false,volatile=false;
 function load(o,previous=false){
   if(!o||o.format!==packet||!o.profiles||!['AIE241',five].includes(o.layout))throw Error('Check the rehearsal file.');
   const next=baseCast();
   for(const [c,n]of Object.entries(o.profiles)){
     if(c!=='AIE241'){const valid=validate(c,n);next[c]=previous?currentPreset(c,valid):valid}
   }
   if(o.layout==='AIE241'&&o.profiles.AIE241)next[five]=migrateNlp(o.profiles.AIE241);
   Object.assign(roster,next);concealed=o.hidden===true
 }
 function remember(){
   try{sessionStorage.setItem(space,JSON.stringify({format:packet,profiles:roster,layout,hidden:concealed}))}
   catch{volatile=true}
 }
 Object.assign(roster,baseCast());
 try{
   const local=sessionStorage.getItem(space);
   if(local)load(JSON.parse(local));
   else{
     const prior=sessionStorage.getItem(previousSpace);
     if(prior){load(JSON.parse(prior),true);remember()}
   }
 }catch{volatile=true}
 let tracks,selected='',current=-1,manual='',held=null,lastPrint='';
 let badLink=false;
 function receive(){
   try{
     const invite=readTeamLink(course,sections,validate);
     if(!invite)return;
     if(invite.code==='AIE241')roster[five]=migrateNlp(invite.names);
     else roster[invite.code]=invite.names;
     concealed=false;badLink=false;remember();
   }catch{
     // Do not silently credit people left in the tab by a previous talk.
     concealed=true;badLink=true;
   }
   manual='';held=null;lastPrint='';
   if(tracks){prepare(tracks);paint()}
 }
 receive();
 const target=location.hash.match(/~stage-([a-f0-9]{32})$/);
 const openerWindow=window.opener;
 if(target){
   const ticket=target[1];
   const bare=location.hash.slice(0,-target[0].length);
   history.replaceState(null,'',location.pathname+location.search+(bare.length>1?bare:''));
   // Only a local rehearsal sheet can supply a team on a launch it initiated.
   // The invitation is random, one use, and contains no contact details.
   if(openerWindow&&window.self===window.top){
     let timer;
     const exit=()=>{clearTimeout(timer);removeEventListener('message',take);try{window.opener=null}catch{}};
     function take(e){
       if(e.source!==openerWindow||e.origin!=='null'||e.data?.ticket!==ticket||e.data?.type!=='stage-profile')return;
       try{
         load(e.data.pack);remember();
         if(tracks){prepare(tracks);paint()}
         openerWindow.postMessage({type:'stage-loaded',ticket},'*')
       }catch{openerWindow.postMessage({type:'stage-error',ticket},'*')}
       exit()
     }
     addEventListener('message',take);
     timer=setTimeout(exit,30000);
     openerWindow.postMessage({type:'stage-ready',ticket},'*')
   }
 }
 const btn=document.createElement('button'),swap=document.createElement('button');
 btn.id='speaker';btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-keyshortcuts','P');
 btn.innerHTML='<span></span><bdi dir="auto" aria-live="polite"></bdi>';
 swap.id='handoff';swap.hidden=true;swap.textContent='⇄';swap.setAttribute('aria-keyshortcuts','H');
 const side=$('list').parentElement;
 side.insertBefore(btn,$('list'));side.insertBefore(swap,$('list'));
 let seats={},lessons={};
 const readbackStops=[
   'What does “not” stop?','What did we ask for?','Whose words?',
   'Inside one verb','Did splitting help?','Same verb, two roles',
   'Where does it look?','Stop before the test','A whole reading',
   'One role goes missing','Beyond our wording','The winner changes',
   'A request or a finding?','Which field answers?','What can we sign?'
 ];
 const readbackParts=[
   ['Negation, requests and data sources','Negation'],
   ['Egyptian word forms and context','Word forms'],
   ['Attention, validation and evaluation','Evaluation'],
   ['Missed roles and the English study','Errors & HuRIC'],
   ['Questions, evidence and review','Evidence']
 ];
 const previousParts=sections[five].map(([key,title])=>[title,topics[key]]);
 let readbackMenu=false;
 function prepare(source,currentEdition=discussion){
   readbackMenu=!outline&&currentEdition&&new URLSearchParams(location.search).get('baseline')!=='1';
   if(!outline)sections[five].forEach((section,n)=>{
     const [heading,short]=(readbackMenu?readbackParts:previousParts)[n];
     section[1]=heading;topics[section[0]]=short;
   });
   discussion=currentEdition;
   tracks=source;seats={};lessons={};
   for(const t of shots){
     const items=(source[t.id]||[{slot:t.i<2?'Prologue':'Review'}]).map(q=>readingFor(q));
     seats[t.i]=[...new Set(items.map(q=>q.slot))];
     // Segmentation finishes at relief. The last chapter belongs only to compression.
     if(!outline&&discussion&&t.i===7)seats[t.i]=['DIP-07'];
     lessons[t.i]=items
   }
   if(current>=0&&!seats[current].includes(selected)){
     manual='';held=null;selected=seats[current][0]
   }
 }
 const lookup=s=>concealed?'':roster[roleFor(s)]?.[s]||'';
 const byline=s=>lookup(s)||topics[s]||'Section';
 const roleTitle=s=>sections[roleFor(s)]?.find(v=>v[0]===s)?.[1]||topics[s];
 let discussion=false,manualAt=0,lastPosition=0;
 function paint(){
   if(!selected)return;
   const other=seats[current].find(s=>s!==selected);
   const name=lookup(selected),hint=badLink?'Check team link':name||topics[selected]||'Presenter';
   const key=JSON.stringify([selected,hint,other,concealed]);
   if(lastPrint===key)return;
   lastPrint=key;
   btn.dataset.slot=selected;btn.dataset.assigned=name?'yes':'no';
   btn.firstChild.textContent=name?'Presenting':badLink?'Rehearsal':'Chapter';
   btn.lastChild.textContent=hint;
   btn.title=hint+' · '+(roleTitle(selected)||'')+' · Edit presenters (P)';
   btn.setAttribute('aria-label',btn.title);
   if(name&&!matchMedia('(prefers-reduced-motion:reduce)').matches)
     btn.lastChild.animate?.([{opacity:.62,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:250});
   swap.hidden=!other;
   if(other){swap.title='Hand over to '+byline(other)+' (H)';swap.setAttribute('aria-label',swap.title)}
   if(course==='CSE281'){
     $('back').disabled=current===first&&!within(-1);
     $('next').disabled=current===last&&!within(1);
   }
 }
 function sync(i,p,play){
   lastPosition=p;
   if(!tracks)return;
   if(current!==i){manual='';held=null;current=i}
   const slots=seats[i],notes=lessons[i];
   if(held&&(play||Math.abs(held.p-p)>.002))held=null;
   let next=slots[0];
   if(manual&&discussion&&slots.length===2){
     // Passing the floor holds while the presenter speaks. A subsequent scroll
     // through the handoff must still reach the adjacent speaker.
     const nextHalf=p-i>=.18;
     if(manual===slots[0]&&nextHalf&&p-manualAt>.035||
        manual===slots[1]&&!nextHalf&&manualAt-p>.035)manual=''
   }
   if(manual)next=manual;
   else if(held)next=held.slot;
   else if(slots.length===2){
     const part=notes.findIndex(q=>q.slot===slots[1])/notes.length;
     if(play?play.index===i&&play.ratio>=.69*part:p-i>=(shots[i].id==='exceptions'?-.16:.18))next=slots[1]
   }
   if(selected!==next){selected=next;paint()}
 }
 function set(s,anchor=lastPosition){if(seats[current]?.includes(s)){selected=manual=s;manualAt=anchor;held=null;paint()}}
 function hand(){const alt=seats[current]?.find(s=>s!==selected);if(alt)set(alt)}
 // Seven speaking parts use six image scenes. A discrete step at a shared
 // scene must reach the second person before the camera leaves the scene.
 function within(direction){
   if(!course&&(current<2||current>7))return '';
   if(!(course==='CSE281'||!course&&discussion)||!speakingRoute&&(concealed||!Object.values(roster.CSE281).some(Boolean)))return '';
   const here=seats[current]||[],other=here[here.indexOf(selected)+direction];
   if(!other)return '';
   // The segmentation speaker already has a stop at the end of Relief.
   if(direction<0&&seats[current-1]?.includes(other))return '';
   return other;
 }
 function arrival(j,direction){
   if(!course&&(j<2||j>7))return '';
   if(!(course==='CSE281'||!course&&discussion)||!speakingRoute&&(concealed||!Object.values(roster.CSE281).some(Boolean)))return '';
   return direction<0&&seats[j]?.length>1?seats[j].at(-1):'';
 }
 function hold(p){if(seats[current]?.length===2)held={p,slot:selected}}
 function annotate(node){
   const grid=node.querySelector('.routegrid');
   if(!grid)return;
   // Build addresses from the actual slot, not the camera index alone.
   function cell(index,slot,title,code){
     const b=document.createElement('button'),name=lookup(slot);
     b.type='button';b.dataset.jump=index;b.dataset.role=slot;
     if(selected===slot&&(course==='CSE281'||Number(index)===current))b.setAttribute('aria-current','step');
     const heading=document.createElement('bdi');heading.dir='auto';
     heading.textContent=name||title;
     b.append(heading);
     if(name||code){
       const detail=document.createElement('small');
       detail.textContent=name?[code,title].filter(Boolean).join('  ·  '):code;
       b.append(detail)
     }
     return b
   }
   // Names and topics come before navigation settings on a short projector screen.
   const namedRoute=course==='AIE241'||discussion&&course==='CSE281'||course==='AIE231';
   if(namedRoute){
      node.querySelector('#sheetTitle').innerHTML='Speaking <em>order.</em>';
      grid.after(node.querySelector('.tools'),node.querySelector('.meta'))
   }
   if(discussion&&course==='CSE281'){
     grid.classList.add('module-list');
     grid.replaceChildren();
     for(const [slot,title,code,,index,path]of sections.CSE281){
       const row=document.createElement('div');
       row.append(cell(index,slot,title,code));
       const file=document.createElement('a');
       file.textContent='Code ↗';file.href=upstream+path;
       file.title=path.split('#')[0];file.setAttribute('aria-label',code+' source · '+file.title);
       file.target='_blank';file.rel='noopener noreferrer';row.append(file);grid.append(row)
     }
     const info=document.createElement('p');info.className='meta module-note';
     info.innerHTML='M6 and M7 are proposed for rehearsal. '+
       '<a href="'+upstream+'main.py#L20-L58" target="_blank" rel="noopener noreferrer">Team pipeline ↗</a> '+
       'M5 displays the edges. M6 supplies the position. <a href="'+upstream+'m8_steering.py#L10-L23" target="_blank" rel="noopener noreferrer">M8 steering ↗</a> is separate. No motor commands.';
     grid.after(info);
     return
   }
   const titles={2:'Water simulation and colour',3:'Contrast at an edge',4:'Sharpening',5:'Median filtering',6:'Edges and segmentation',7:'Frequency and compression',
     18:'The inspection request',19:'Tokenization',20:'The request dataset',21:'Word counts',22:'TF-IDF',23:'Learned weights',24:'Transformer attention',25:'Model selection',26:'Six missed refusals',27:'A false suggestion',28:'Part-of-speech tags',29:'Report questions',30:'The review step',31:'Negation and new examples',32:'Human confirmation'};
   if(namedRoute){
      const turns=grid.cloneNode(false),more=document.createElement('details'),toggle=document.createElement('summary');
      turns.id='spokenTurns';more.id='allStops';
      for(const [slot,title,cues]of sections[course==='AIE241'?layout:course]){
        const start=shots.find(t=>seats[t.i]?.includes(slot));
        if(!start)continue;
        const b=cell(start.i,slot,title,course==='AIE241'?cues:'');
        if(selected===slot)b.setAttribute('aria-current','step');
        turns.append(b)
      }
      toggle.textContent='All '+(last-first+1)+' scenes';
      grid.before(turns,more);more.append(toggle,grid);
   }
   for(const row of grid.querySelectorAll('[data-jump]')){
     const index=Number(row.dataset.jump),slots=seats[index];
     const title=(readbackMenu&&readbackStops[index-18])||(discussion?titles[index]:null);
     if(course==='AIE241'){
       const b=cell(index,slots[0],title||shots[index].name,String(index-first+1).padStart(2,'0'));
       row.replaceWith(b);continue
     }
     if(title){
        const number=row.querySelector('b');
        row.replaceChildren(number,document.createTextNode(' '+title))
     }
     const names=slots.map(lookup).filter(Boolean);
     if(names.length){
        const note=document.createElement('small');note.dir='auto';note.textContent=names.join('  →  ');row.append(note)
     }
   }
 }
 function editor(host,jump,courseCode=roleFor(selected)){
   const chosen=courseCode,roles=sections[chosen],all=course?[course==='AIE241'?five:course]:codes;
   const label=c=>c===five?'NLP · 5':c==='AIE231'?'NN · 6':c==='CSE281'?'DIP · 7':'Host';
   host.innerHTML='<h2 id="sheetTitle">Who speaks <em>next?</em></h2>'+
     (outline?'<p class="meta">Speaking order for '+esc(course)+'. These are rehearsal cues. Edit them here for this tab. They do not establish authorship.</p>':'<p class="meta">Rehearsal order only. Leave open parts blank. Press H at a shared stop to pass the floor.</p>')+
     '<div class="tools" id="casts">'+all.map(c=>'<button data-team="'+c+'" '+(c===chosen?'aria-current="true"':'')+'>'+label(c)+'</button>').join('')+'</div>'+
     '<p class="meta" id="castStatus" role="status"></p>'+
     '<form id="castForm" autocomplete="off">'+roles.map(([s,title,cues])=>'<label class="role"><span><strong>'+esc(lookup(s)||'Name')+(cues?' &nbsp; / &nbsp; '+cues:'')+'</strong>'+esc(title)+'</span><input dir="auto" aria-label="'+(outline?esc(title):s)+'" data-part="'+s+'" autocomplete="off" spellcheck="false" placeholder="Open" maxlength="100"></label>').join('')+
     '<div class="tools"><button id="useCast" type="submit">Apply '+label(chosen)+'</button><button id="hideCast" type="button">'+(concealed?'Show names':'Hide names')+'</button><button id="restoreCast" type="button">Restore defaults</button><button id="clearCast" type="button">Clear fields</button></div></form>'+
     '<div class="tools"><button id="importCast">Import a list</button><input hidden id="fileCast" type="file" accept=".json,.csv"><button id="exportCast">Save list</button></div>'+
     '<p class="meta">Use a single course’s Presenters JSON or completed Allocation.csv. Keep downloaded lists with the team.</p>'+
     (portable||chosen==='Host'?'':'<div class="tools"><button type="button" id="copyTeam">Copy team link</button></div>'+
     '<p class="meta">Anyone with this link can read the display names in these fields. Share only with your team. The normal address uses the default speakers. Edits stay in this tab unless you copy a team link.</p>'+
     '<input type="text" hidden readonly id="teamLink" aria-label="Team link to copy">')+
     '<h3>Start a part</h3><div class="routegrid" id="jumpCast"></div>';
   const feedback=s=>{$('castStatus').textContent=s};
   const fields=Array.from(host.querySelectorAll('[data-part]'));
   const fill=obj=>{for(const el of fields)el.value=obj[el.dataset.part]||''};
   const values=()=>validate(chosen,Object.fromEntries(fields.map(el=>[el.dataset.part,el.value])));
   fill(roster[chosen]);
   let edited=false;
   const warn=e=>{feedback(e.message);$('castStatus').scrollIntoView({block:'nearest'});fields.find(f=>e.message.includes(f.dataset.part))?.focus({preventScroll:true})};
   const note=()=>volatile?'Storage unavailable. Save a copy before changing route.':chosen.startsWith('AIE241')?'Active layout · '+label(layout)+'. Apply to change the layout.':'Only your active tab changes.';
   feedback(badLink?'Unable to use this team link. Review the list and apply the correct names.':note());
   const copy=$('copyTeam'),link=$('teamLink');
   if(copy)copy.onclick=async()=>{
     try{
       const target=new URL(makeTeamLink(chosen,values()));
       if(chosen==='CSE281'&&!outline)target.searchParams.set('edition','pipe');
       const address=target.href;
       link.hidden=true;link.value=address;
       try{
         await navigator.clipboard.writeText(address);
         feedback('Team link copied. It includes the names shown here.');
       }catch{
         link.hidden=false;link.focus();link.select();
         feedback('Copy the selected team link. It includes these names.');
       }
     }catch(err){warn(err)}
   };
   if(link)$('castForm').addEventListener('input',()=>{link.hidden=true;link.value=''});
   $('castForm').oninput=()=>{edited=true;feedback('Apply your changes before leaving this list.')};
   for(const b of host.querySelectorAll('[data-team]'))b.onclick=()=>{
      if(edited){warn(Error('Apply the edited list first, or close and reopen to discard it.'));return}
      editor(host,jump,b.dataset.team);$('drawer').scrollTop=0
   };
   $('restoreCast').onclick=()=>{fill(defaultsFor(chosen));edited=true;feedback('Apply to restore the original list in this tab.')};
   $('clearCast').onclick=()=>{fill({});edited=true;feedback('Apply to remove names for '+label(chosen)+'.')};
   $('hideCast').onclick=()=>{concealed=!concealed;remember();paint();$('hideCast').textContent=concealed?'Show names':'Hide names';feedback(concealed?'Names hidden in the story.':'Names visible in the story.');links()};
   $('castForm').onsubmit=e=>{
     e.preventDefault();
     try{
       roster[chosen]=values();
       if(badLink){concealed=false;badLink=false}
       prepare(tracks);remember();paint();links();edited=false;fill(roster[chosen]);
       feedback('Applied '+label(chosen)+'. '+note());
       $('drawer').close()
     }catch(err){warn(err)}
   };
   $('importCast').onclick=()=>$('fileCast').click();
   $('fileCast').onchange=async e=>{
     const file=e.target.files[0];e.target.value='';if(!file)return;
     try{
       if(file.size>131072)throw Error('Choose a single small course file.');
       const data=fromFile(await file.text(),chosen);
       if(!host.contains(e.target))return;
       fill(data);edited=true;feedback('Check the names, then apply to the story.')
     }catch(err){if(host.contains(e.target))warn(err)}
   };
   $('exportCast').onclick=()=>{
     try{
       const a=document.createElement('a'),v=serialize(chosen,values());
       a.href=URL.createObjectURL(new Blob([v],{type:'application/json'}));a.download='Presenters-'+chosen+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500)
     }catch(err){warn(err)}
   };
   function links(){
     const list=$('jumpCast');list.replaceChildren();
     for(const [s,title]of roles){
       const t=shots.find(t=>t.i>=first&&t.i<=last&&(tracks[t.id]||[{slot:t.i<2?'Prologue':'Review'}]).some(q=>readingFor(q).slot===s));
       if(!t)continue;
       const b=document.createElement('button');b.dataset.go=s;b.textContent=byline(s);
       const desc=document.createElement('small');desc.textContent=title;b.append(desc);
       b.onclick=()=>{
         if(edited){warn(Error('Apply this list before jumping.'));return}
         jump(t.i,s)
       };list.append(b)
     }
   }
   links()
 }
 function note(q){
   const item=readingFor(q);
   return {...q,slot:byline(item.slot)+' · Cue '+item.cue+' · L'+item.line}
 }
 return {lookup,prepare,sync,hand,hold,set,editor,annotate,note,within,arrival,receive,button:btn,swap,reset(){held=null;manual=''},get shared(){return !!seats[current]?.[1]},get reading(){return byline(selected)},get slot(){return selected},get alternate(){return true}}
}
