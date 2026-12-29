// Public, read-only entry for the common 35-stop camera. No network transport to Python.
import {shots,course,firstView as first,finalView as last,itinerary,clamp,defaults,escape as esc} from './route.mjs';
import {loadBank} from './review-bank.mjs?v=47';
import {read,directory,evidencePage} from './reading-room.mjs?v=47';
import {studies,begin,finish,changeLook,inLens} from './recheck.mjs';
import {attachDefense} from './defend.mjs';
import {address} from './topology.mjs';
import {chosen} from './request.mjs';
import {readTeamLink,makeTeamLink} from './team-link.mjs';
const $=id=>document.getElementById(id);
const speakingRoute=(!course||course==='CSE281'||course==='AIE241')&&new URLSearchParams(location.search).get('talk')!=='0';
const upstream='https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/';
function lettering(){
 const host=$('markers'),cache=[];
 return (items,opacity,frame)=>{
   if(opacity<.15){host.hidden=true;return}
   host.hidden=false;host.style.opacity=opacity;
   const w=innerWidth,h=innerHeight,mobile=w<=700;
   const rects=[],a=frame.top,b=frame.bottom,x0=frame.left,x1=frame.right;
   const max=mobile?5:8,top=mobile&&h>724?92:63,bottom=h-(mobile?70:90);let n=0;
   for(const v of items.slice().sort((a,b)=>((b.active?15:0)+(b.priority||0))-((a.active?15:0)+(a.priority||0)))){
     if(n>=max)break;
     const caption=String(v.caption??''),reading=String(v.reading??'');
     if((!caption&&!reading)||caption.length+reading.length>(mobile?42:58))continue;
     let d=cache[n];
     if(!d){
       d=document.createElement('div');d.append(document.createElement('span'),document.createElement('strong'));host.append(d);cache.push(d)
     }
     d.hidden=false;
     if(d.firstChild.textContent!==caption)d.firstChild.textContent=caption;
     if(d.lastChild.textContent!==reading)d.lastChild.textContent=reading;
     d.className=v.active?'hot':'';
     const width=d.offsetWidth,height=d.offsetHeight;
     let x=clamp(v.x+(v.dx||0)-width*.5,10,w-width-10),y=v.y+(v.dy??-23)-height*.5;
     const collision=y=>y<top||y+height>bottom||x<x1+8&&x+width>x0-8&&y<b+9&&y+height>a-9||
        rects.some(([l,t,r,u])=>x<r+3&&x+width>l-3&&y<u+3&&y+height>t-3);
     if(collision(y)){
       y=v.y-(v.dy??-23)-height*.5;
       if(collision(y))continue
     }
     rects.push([x,y,x+width,y+height]);n++;
     d.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)'
   }
   for(;n<cache.length;n++)cache[n].hidden=true
 }
}

// Use the same cue sheet and single-course file format as the desktop studio.
// The active list stays in this tab. Sharing it is a separate, explicit action.
function speakerDesk(){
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
   "Fatma",
   6,
   "m6_segmentation.py#L135-L150"
  ],
  [
   "DIP-07",
   "Frequency and compression",
   "M7",
   "Omar",
   7,
   "m7_freq_compress.py#L20-L53"
  ]
 ],
 "AIE231": [
  [
   "NN-01",
   "Problem, dataset and split",
   "1–3",
   "Omar"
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
   "Fatma"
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
   "8–10"
  ],
  [
   "NN-06",
   "Failure analysis and operator review",
   "11–13",
   "Khaled"
  ]
 ],
 "AIE241": [
  [
   "NLP-01",
   "The request, the words and the split",
   "1–3",
   "Fatma"
  ],
  [
   "NLP-02",
   "From words to feature values",
   "4–5",
   "Abdullah"
  ],
  [
   "NLP-03",
   "Learned weights and Transformer attention",
   "6–7",
   "Kevin"
  ],
  [
   "NLP-04",
   "Training, validation and the six errors",
   "8–10",
   "Nader"
  ],
  [
   "NLP-05",
   "HuRIC tagging and evidence questions",
   "11–12",
   "Islam"
  ],
  [
   "NLP-06",
   "Negation, live requests and human review",
   "13–15",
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

// Alternate delivery only. Original NLP evidence, line links and cue numbers
// stay fixed. Never infer a speaking order from the registered names.
const five='AIE241-5';
sections[five]=[
 ['MI-A','Request, words and dataset split','1–3'],
 ['MI-B','Features and learned weights','4–6'],
 ['MI-C','Predictions, training and evaluation','7–9'],
 ['MI-D','Missed refusals, tagging and evidence','10–12'],
 ['MI-E','Boundaries, live requests and confirmation','13–15']
];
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
function readingFor(q,alternate){
 if(!alternate||q?.guide!=='NLP')return q;
 const id=Math.floor((q.cue-1)/3);
 return {...q,slot:sections[five][id][0],seconds:144}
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
     throw Error(slot+' and '+seen.get(k)+' share a display name. Check the choice or add a surname.');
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
 const checked=validate(code,names);
 if(!Object.values(checked).some(Boolean))throw Error('No presenters entered in this allocation yet. Your draft is unchanged.');
 return checked
}
function fromPaste(text,code){
 const list=text.replace(/\r\n?/g,'\n').trim().split('\n');
 if(list.length!==sections[code].length)throw Error('Paste '+sections[code].length+' lines in section order. Use a dash for an open part.');
 return validate(code,Object.fromEntries(sections[code].map(([k],i)=>[k,list[i].trim()==='-'?'':list[i]])))
}
 const space='evidence.stage.v2.'+location.pathname,packet='evidence-ai/stage/1';
 const roster={},codes=Object.keys(sections);
 const placeholders=c=>Object.fromEntries(sections[c].map(([s])=>[s,'']));
 const empty=()=>Object.fromEntries(codes.map(c=>[c,placeholders(c)]));
 const defaultsFor=c=>Object.fromEntries(sections[c].map(([s,,,name])=>[s,name||'']));
 const baseCast=()=>Object.fromEntries(codes.map(c=>[c,defaultsFor(c)]));
 const roleFor=slot=>codes.find(c=>Object.hasOwn(roster[c],slot));
 let layout='AIE241',concealed=false,volatile=false;
 function load(o){
   if(!o||o.format!==packet||!o.profiles||!['AIE241',five].includes(o.layout))throw Error('Check the rehearsal file.');
   const next=empty();
   for(const [c,n] of Object.entries(o.profiles))next[c]=validate(c,n);
   Object.assign(roster,next);layout=o.layout;concealed=o.hidden===true
 }
 function remember(){
   try{sessionStorage.setItem(space,JSON.stringify({format:packet,profiles:roster,layout,hidden:concealed}))}
   catch{volatile=true}
 }
 Object.assign(roster,baseCast());
 try{const s=sessionStorage.getItem(space);if(s)load(JSON.parse(s))}catch{volatile=true}
 let tracks,selected='',current=-1,manual='',held=null,lastPrint='';
 let badLink=false;
 function receive(){
   try{
     const invite=readTeamLink(course,sections,validate);
     if(!invite)return;
     roster[invite.code]=invite.names;
     if(course==='AIE241')layout=invite.code;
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
 function prepare(source,currentEdition=discussion){
   discussion=currentEdition;
   tracks=source;seats={};lessons={};
   for(const t of shots){
     const items=(source[t.id]||[{slot:t.i<2?'Prologue':'Review'}]).map(q=>readingFor(q,layout===five));
     seats[t.i]=[...new Set(items.map(q=>q.slot))];
     // Segmentation finishes at relief. The last chapter belongs only to compression.
     if(discussion&&t.i===7)seats[t.i]=['DIP-07'];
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
 function set(s){if(seats[current]?.includes(s)){selected=manual=s;manualAt=lastPosition;held=null;paint()}}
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
   const namedRoute=discussion&&(course==='CSE281'||course==='AIE241')||course==='AIE231';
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
     const index=Number(row.dataset.jump),slots=seats[index],title=discussion?titles[index]:null;
     if(course==='AIE241'&&discussion){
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
   const chosen=courseCode,roles=sections[chosen],all=course?(course==='AIE241'?[course,five]:[course]):codes;
   const label=c=>c===five?'NLP · 5':c==='AIE241'?'NLP · 6':c==='AIE231'?'NN · 6':c==='CSE281'?'DIP · 7':'Host';
   host.innerHTML='<h2 id="sheetTitle">Who speaks <em>next?</em></h2>'+
     '<p class="meta">Rehearsal order only. Leave open parts blank. Press H at a shared stop to pass the floor.</p>'+
     '<div class="tools" id="casts">'+all.map(c=>'<button data-team="'+c+'" '+(c===chosen?'aria-current="true"':'')+'>'+label(c)+'</button>').join('')+'</div>'+
     '<p class="meta" id="castStatus" role="status"></p>'+
     '<form id="castForm" autocomplete="off">'+roles.map(([s,title,cues])=>'<label class="role"><span><strong>'+esc(lookup(s)||'Name')+(cues?' &nbsp; / &nbsp; '+cues:'')+'</strong>'+esc(title)+'</span><input dir="auto" aria-label="'+s+'" data-part="'+s+'" autocomplete="off" spellcheck="false" placeholder="Open" maxlength="100"></label>').join('')+
     '<div class="tools"><button id="useCast" type="submit">Apply '+label(chosen)+'</button><button id="hideCast" type="button">'+(concealed?'Show names':'Hide names')+'</button><button id="restoreCast" type="button">Restore defaults</button><button id="clearCast" type="button">Clear fields</button></div></form>'+
     '<div class="tools"><button id="importCast">Import a list</button><input hidden id="fileCast" type="file" accept=".json,.csv"><button id="exportCast">Save list</button></div>'+
     '<p class="meta">Use a single course’s Presenters JSON or completed Allocation.csv. Keep downloaded lists with the team.</p>'+
     (chosen==='Host'?'':'<div class="tools"><button type="button" id="copyTeam">Copy team link</button></div>'+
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
       const address=makeTeamLink(chosen,values());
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
       if(chosen.startsWith('AIE241'))layout=chosen;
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
       const t=shots.find(t=>t.i>=first&&t.i<=last&&(tracks[t.id]||[{slot:t.i<2?'Prologue':'Review'}]).some(q=>readingFor(q,chosen===five).slot===s));
       if(!t)continue;
       const b=document.createElement('button');b.dataset.go=s;b.textContent=byline(s);
       const desc=document.createElement('small');desc.textContent=title;b.append(desc);
       b.onclick=()=>{
         if(edited||chosen.startsWith('AIE241')&&chosen!==layout){warn(Error('Apply this list before jumping.'));return}
         jump(t.i,s)
       };list.append(b)
     }
   }
   links()
 }
 function note(q){
   const item=readingFor(q,layout===five);
   return {...q,slot:byline(item.slot)+' · Cue '+item.cue+' · L'+item.line}
 }
 return {lookup,prepare,sync,hand,hold,set,editor,annotate,note,within,arrival,receive,button:btn,swap,reset(){held=null;manual=''},get shared(){return !!seats[current]?.[1]},get reading(){return byline(selected)},get slot(){return selected},get alternate(){return layout===five}}
}

const ease=x=>x*x*(3-2*x);
const fromAddress=()=>clamp(shots.findIndex(t=>t.id===location.hash.slice(1)),first,last);
export async function start(){
 const scene=$('scene'),lens=$('lens'),sheet=$('drawer'),paper=$('paper'),tape=$('tape').firstElementChild,markers=lettering();
 const status=(label,t)=>{$('notice').textContent=label;$('meter').value=t};
 const stage=speakerDesk();
 const prefs=matchMedia('(prefers-reduced-motion:reduce)');
 let motion=!prefs.matches,settings=defaults(),courseTrack=itinerary(settings),i=fromAddress(),p=i,playing=false,fly=null,clock=0,frame=null,proof,mode='',tip='',dirty=true;
 let previous=performance.now(),committed=0,elapsed=0,cinema=null,dead=false,pending=0;
 let currentHash=location.hash,landing=null,addressed=null;
 const cinemaImport=import('./cinema.mjs?v=52').then(lib=>({lib}),error=>({error}));
 const talkImport=speakingRoute?import('./talk.mjs?v=55').then(async lib=>({...await lib.loadTalk(course),paper:lib.talkPaper})).catch(()=>null):null;
 const ctx=await loadBank(status),{o,api,bank}=ctx;
 const talk=await talkImport;
 if(speakingRoute&&!talk)tip='Discussion data unavailable · showing the earlier study. Reload to retry.';
 let credited='';
 let lesson=null,returnTo=null;
 const params=new URLSearchParams(location.search);
 const initialStudy=studies.indexOf(params.get('compare'));
 if(!course&&initialStudy>=0&&(!location.hash||i===34)){
   i=p=34;begin(o,initialStudy)
 }
 function syncStudy(){
   const url=new URL(location.href),v=o.recheck?studies[o.review]:null;
   if(url.searchParams.get('compare')===v)return;
   if(v)url.searchParams.set('compare',v);
   else url.searchParams.delete('compare');
   history.replaceState(null,'',url.pathname+url.search+url.hash)
 }
 stage.prepare(bank.lessons,!!talk);
 const drawCtx={o,api,settings,edits:{}};
 // Attach the existing CP44 Studio to this public route. Keep one renderer
 // and one animation clock. Only the selected text crosses the view boundary.
 const groundButton=$('transformer'),enabled=!course||course==='AIE241';
 let ground=null,opening=false;
 let field=null,entering=false;
 const fieldButton=$('fieldStart');
 const fieldKind=()=>i>=2&&i<=7?'pipe':i>=18&&i<=32?'language':null;
 function markField(){
   const kind=fieldKind();
   fieldButton.hidden=!kind;
   if(!kind)return;
    const title=kind==='pipe'?(proof?.data?.kind==='strips'?'Case 3':stage.slot==='DIP-07'&&proof?.talk?'900 trials':'PipeFollow'):'Try text';
   if(fieldButton.textContent!==title)fieldButton.textContent=title;
   fieldButton.title=(kind==='pipe'?'Inspect the pipe and compare 900 measurements':'Try a new sentence on the saved classifiers')+' · B';
 }
 async function openField(kind=fieldKind(),view,part=''){
    if(!kind||entering||sheet.open||opening||ground?.active||field?.active)return;
    if(course&&(kind==='pipe'?course!=='CSE281':course!=='AIE241'))return;
    entering=true;playback(false);fieldButton.setAttribute('aria-busy','true');
    try{
      if(!field){
        const {fieldLab}=await import('./field.mjs?v=53');
        field=fieldLab({settings,speakers:stage,alignPart:stage.set,get motion(){return motion},get cinema(){return cinema},get reading(){return dead||!cinema}},()=>{
          previous=performance.now();frame=null;dirty=true;
          (fieldButton.hidden?$('proof'):fieldButton).focus({preventScroll:true})
        })
      }
      if(!sheet.open&&!ground?.active)field.open(kind,view,part,proof?.talk?proof.data.id:null);
    }catch(error){fieldButton.textContent='Retry lab';console.warn('Study unavailable',error)}
    finally{entering=false;fieldButton.removeAttribute('aria-busy')}
 }
 function presenterLab(){
   const part=speakingRoute||stage.lookup(stage.slot)?stage.slot:'';
   openField(fieldKind(),undefined,part)
 }
 fieldButton.onclick=presenterLab;

 groundButton.hidden=!enabled;
 function closeReview(){
   previous=performance.now();frame=null;dirty=true;
   const link=new URL(location.href);
   if(link.searchParams.has('ground')){
      link.searchParams.delete('ground');
      history.replaceState(null,'',link.pathname+link.search+link.hash)
   }
   (returnTo?.isConnected?returnTo:groundButton).focus({preventScroll:true});
   returnTo=null
 }
 async function openReview(){
   if(!enabled||sheet.open||opening||ground?.active||field?.active||entering)return;
   returnTo=document.activeElement?.matches('[data-do="encode"]')?document.activeElement:groundButton;
   opening=true;playback(false);groundButton.setAttribute('aria-busy','true');
   try{
     if(!ground){
       const lib=await import('./ground.mjs?v=47');
       const host={api,settings,get motion(){return motion},get cinema(){return cinema},
           get reading(){return dead||!cinema},speaker(){return stage.button.dataset.assigned==='yes'?stage.button.lastChild.textContent:''}};
       ground=lib.groundLesson(host,closeReview)
     }
     if(sheet.open)return;
     const plate=i===34&&o.recheck&&o.review===2?inLens(ctx):null;
     const message=plate?plate.message.input:i>=18&&i<=32&&i!==28?chosen(o,bank.mission,i)?.input:null;
     const section=({21:'attention',22:'attention',23:'attention',24:'attention',25:'learn',26:'evidence',27:'evidence',32:'review'})[i]||'request';
     ground.open(i,message?{text:message,stage:section,inspection:!!plate}:null)
   }catch(error){
     groundButton.textContent='Retry model';
     groundButton.title='Loading failed. Check your connection and try again.';
     console.warn('Review unavailable',error)
   }finally{opening=false;groundButton.removeAttribute('aria-busy')}
 }
 groundButton.onclick=openReview;

 const nav=$('routes').querySelectorAll('a');
 nav[['', 'CSE281','AIE231','AIE241'].indexOf(course||'')].setAttribute('aria-current','page');
 if('scrollRestoration'in history)history.scrollRestoration='manual';
 function layout(){
   courseTrack=itinerary(settings,talk&&(!course||course==='CSE281')?{exposure:{span:2.2},relief:{span:2.2}}:{});
   $('track').style.height=Math.ceil(courseTrack.end+innerHeight)+'px';
   window.scrollTo(0,courseTrack.offset(p));
   dirty=true;frame=null
 }
 layout();
 function addressBar(){
   // An external fragment can reach the address bar before hashchange fires.
   // Never let a pending animation frame overwrite a speaker's new link.
   if(location.hash!==currentHash)return;
   const hash='#'+shots[i].id;
   if(currentHash!==hash){
     history.replaceState(null,'',location.pathname+location.search+hash);
     currentHash=hash
   }
 }
 function acceptAddress(){
   if(location.hash===currentHash)return;
   stage.receive();
   if(field?.active)field.close();
   if(ground?.active)ground.close();
   currentHash=location.hash;
   if(sheet.open)sheet.close();
   const n=fromAddress();
   seek(n,true);
   // Let mobile history restoration and a just-closed dialog settle. The
   // first wheel, touch, key or pointer interaction releases this immediately.
   landing={n,frames:3}
 }
 function playback(on){
   if(on&&i===last&&p>=last-.001){seek(first,true)}
   if(!on&&playing)stage.hold(p);if(on)stage.reset();
   playing=on;elapsed=0;fly=null;
   $('play').textContent=playing?'Ⅱ':'▶';
   $('play').setAttribute('aria-label',playing?'Pause guided journey':'Play guided journey');
   dirty=true
 }
 let arriving=null;
 function switchStop(next){
    if(next!==34&&o.recheck)finish(o);
    i=next;stage.sync(i,p,null);
    if(arriving?.i===i){stage.set(arriving.slot);arriving=null}
    if(i===17&&o.index!==5064){ctx.setRow(5064)}
    if(i===18&&!['0','negated'].includes(o.mKey))ctx.choose('0');
    if(i===22)o.mModel=1;
    if(i===23)o.mModel=0;
    if(i===31){pair(false)}
    if(i===32&&!['0','negated'].includes(o.mKey))ctx.choose('0');
    refresh()
 }
 function pair(other){
   for(const [n,key] of (other?['25','conflict']:['0','negated']).entries()){
     const q=bank.mission.traces[key];
     o.mAttempts[n]={draft:q.input,answer:q,issue:'',expect:q.expected||''}
   }
   o.mSlot=0
 }
 function refresh(keep=false){
    const t=shots[i];proof=read(ctx,i);
    credited=stage.slot;
    if(talk)proof=talk.adapt(proof,credited);
    drawCtx.instrument=proof.instrument;
    syncStudy();
    const comparing=!!proof.bands;
    scene.classList.toggle('comparing',comparing);
    $('testMe').hidden=!proof.topic;markField();
    const [one,two]=proof.title.split('*');
    scene.dataset.i=i;scene.dataset.side=t.side;
    const heading=esc(one)+'<br><em>'+esc(two)+'</em>';
    if($('title').innerHTML!==heading)$('title').innerHTML=heading;
    $('chapter').textContent=proof.chapter;
    $('storyline').textContent=proof.copy;
    if(comparing)$('value').innerHTML=proof.bands;
    else $('value').textContent=proof.value;
    $('outcome').hidden=!comparing;
    $('outcome').textContent=comparing?proof.caption:'';
    const focused=document.activeElement,hasFocus=$('interaction').contains(focused),key=focused?.dataset?.key,what=focused?.dataset?.do;
    if(keep){
       if(comparing){
         const slider=$('interaction').querySelector('input[type=range]');
         const next=document.createElement('template');next.innerHTML=proof.controls;
         const label=next.content.querySelector('input[type=range]')?.getAttribute('aria-valuetext');
         if(slider&&label){slider.setAttribute('aria-valuetext',label);slider.nextElementSibling.textContent=label}
       }
       // Retain the focused slider and its pointer capture throughout a drag.
       const flip=$('interaction').querySelector('[data-do="flip"]');
       if(flip)flip.textContent=o.metres?'90 cm':'89 cm'
    }else{
       $('interaction').innerHTML=proof.controls;
       if(hasFocus){
         const next=$('interaction').querySelector(key?'[data-key="'+key+'"]':'[data-do="'+what+'"]')||$('interaction').querySelector('button,select,input');
         next?.focus({preventScroll:true})
       }
    }
    $('count').textContent=proof.number;$('readout').textContent=course||'Inspection robot';
    $('caption').textContent=tip||(comparing?'Select the lens to change study · No motor output':proof.caption);
    $('back').disabled=i===first&&!stage.within(-1);$('next').disabled=i===last&&!stage.within(1);
    if(i===last&&!comparing&&!$('interaction').querySelector('[data-do="restart"]')){
       const b=document.createElement('button');b.textContent='Replay ↺';b.dataset.do='restart';$('interaction').appendChild(b)
    }
    frame=null;dirty=true
 }
 function seek(j,immediate=false,slot=''){
   landing=null;playback(false);stage.reset();j=clamp(j,first,last);
   arriving=slot?{i:j,slot}:null;
   if(!motion||immediate||Math.abs(p-j)>1.85){
     p=j;scrollTo(0,courseTrack.offset(p));switchStop(j);addressBar();return
   }
   fly={from:p,to:j,at:performance.now(),duration:(605+195*Math.abs(p-j))/settings.speed};dirty=true
 }
 function advance(n){
   const part=stage.within(n);
   if(part&&!fly){playback(false);stage.set(part);dirty=true;return}
   const next=(fly?fly.to:i)+n;
   seek(next,false,stage.arrival(next,n))
 }
 function fallback(reason){
   if(dead)return;
   dead=true;cinema=null;tip='3D unavailable · measured values remain active';
   document.body.classList.add('reading');$('caption').textContent=tip;dirty=true;
   $('lens').setAttribute('data-fallback',String(reason?.message||reason))
 }
 function paperView(next,practice=false){
   lesson?.abort();lesson=null;
   playback(false);mode=next;
   $('sheetTag').textContent=next==='evidence'?proof.number+'   /   Evidence · '+stage.reading:next==='cast'?'Presenter settings':'Presentation director';
   if(next==='cast')stage.editor(paper,(dest,role)=>{sheet.close();seek(dest,true);stage.set(role)});
   else {
     paper.innerHTML=next==='evidence'?
       (proof.talk?talk.paper(proof,practice):evidencePage({...proof,notes:proof.notes.map(stage.note)}).replace('Speaking slots are open.','The names below are rehearsal labels.')):
       directory(i,settings,motion);
     if(next==='menu'){
       stage.annotate(paper);
       const b=document.createElement('button');b.id='castMenu';b.textContent='Edit names · P';b.onclick=()=>paperView('cast');
       paper.querySelector('h2').after(b)
     }
   }
   if(next==='evidence'&&proof.topic&&!proof.talk){
      const el=$('practice');lesson=new AbortController();
      if(practice)el.open=true;
      attachDefense(stage,el,shots[i].id,proof.topic,lesson.signal)
   }
   if(next==='evidence'&&proof.data)$('raw').addEventListener('toggle',()=>{
      if($('raw').open)$('raw').querySelector('pre').textContent=JSON.stringify(proof.data,null,2)
   });
   if(!sheet.open)sheet.showModal();
   sheet.scrollTop=0;dirty=true
 }
 const openMenu=()=>paperView('menu');
 const openProof=()=>paperView('evidence');
 const testMe=()=>{if(proof.topic)paperView('evidence',true)};
 function save(){
   const out={stop:shots[i].id,source:proof.provenance,measurement:proof.value,selection:proof.data,course_reference:proof.topic,software_review:true,motor_output:false};
   const link=document.createElement('a'),u=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}));
   link.href=u;link.download='Evidence-'+shots[i].id+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(u),2500)
 }
 function run(k){
   if(/^talk[0-2]$/.test(k)&&proof.talk){playback(false);proof.choose(Number(k.at(-1)));refresh();return}
   if(k==='compare'&&!course){
     if(sheet.open)sheet.close();
     if(i!==34)seek(34,true);
     playback(false);begin(o,o.review);refresh();$('interaction').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});return
   }
   if(k==='exitLens'){finish(o);refresh();$('interaction').querySelector('[data-do=compare]')?.focus({preventScroll:true});return}
   if(k==='encode'){openReview();return}
   if(k==='row5064'){ctx.setRow(5064);refresh();return}
   if(/^lens[012]$/.test(k)){change('review',Number(k.at(-1)));return}
   if(k==='export'){save();return}
   if(k==='proof'){openProof();return}
   if(k==='motion'){motion=!motion;openMenu();return}
   if(k==='reset'){
     ctx.reset();talk?.reset();Object.assign(settings,defaults());layout();switchStop(i);sheet.close();return
   }
   if(k==='next'){advance(1);return}
   if(k==='restart'){ctx.reset();seek(first,true);return}
   if(k==='gate'){seek(32);return}
   if(k==='miss'){seek(27);return}
   playback(false);
   if(k==='blue')o.blue=o.blue?0:2;
   if(k==='cloud')o.metricCase=o.source*15+o.blue;
   if(k==='forty'){o.source=Math.floor(o.metricCase/15);o.metricCase=null;o.blue=0}
   if(k==='after')o.after=1-o.after;
   if(k==='reverse')o.backStep=(o.backStep+1)%3;
   if(k==='flip')ctx.setSweep(o.metres?100:0);
   if(k==='negate')ctx.choose(o.mKey==='0'?'negated':'0');
   if(k==='original')ctx.choose('0');
   if(k==='pair')pair(o.mAttempts[0].answer.input===bank.mission.traces['0'].input);
   if(k==='withhold')o.mWithheld=o.mSerial===o.mWithheld?null:o.mSerial;
   refresh()
 }
 function change(k,v,keep=false){
   if(k==='talk'&&proof.talk){run('talk'+v);return}
   if(typeof k!=='string')return;
   playback(false);
   const n=Number(v);
    if(k==='jump'&&Number.isInteger(n)){seek(n,true);return}
    if(changeLook(o,k,n)){refresh(keep);return}
   switch(k){
    case 'case':ctx.setFrame(n);break;
    case 'row':ctx.setRow(n);break;
    case 'channel':o.ch=n;break;
    case 'sweep':ctx.setSweep(n-8900);break;
    case 'distance':ctx.setSweep(n);break;
    case 'mKey':case 'request':ctx.choose(String(v));break;
    case 'mPart':o.mPart=n;o.mEntry=bank.mission.rows.find(row=>row.split===['train','validation','test'][n]).id;break;
    case 'architecture':o.architecture=n;o.epoch=bank.history.runs[n].best;o.replayUnit=null;break;
    case 'pair':o.source=n;break;
    case 'edge':{
       const h=address(n,bank.record);o.hotEdge=n;
       for(const t of ['unit','input','out'])if(Number.isInteger(h[t]))o[t]=h[t];break
    }
    case 'mWord':o.mWord=n;o.mHit=-1;break;
    case 'mLookup':o.mLookup=n;break;
    case 'mModel':o.mModel=n;o.mWord=0;o.mHit=-1;break;
    case 'mError':o.mError=n;o.mWitness=-1;break;
    case 'unit':if(i===16)o.replayUnit=n;else o.unit=n;break;
    case 'mTest':case 'mEntry':case 'mEpoch':case 'mTrue':case 'mGuess':case 'mClass':case 'mSum':case 'mRule':
    case 'mWitness':case 'mPOS':case 'mHit':case 'mSlot':case 'mTagger':case 'mToken':
    case 'input':case 'out':case 'stage':case 'tap':case 'epoch':case 'weight':case 'metricCase':case 'ch':case 'review':
       if(Number.isInteger(n))o[k]=n;break;
    default:return
   }
   refresh(keep)
 }
 function move(t){
    const dt=Math.min(.09,Math.max(0,(t-previous)*.001));previous=t;
    if(document.hidden)return;
    if(location.hash!==currentHash)acceptAddress();
    if(!sheet.open){
      if(landing){
         const y=courseTrack.offset(landing.n);
         if(Math.abs(scrollY-y)>.6)scrollTo(0,y);
         if(--landing.frames===0)landing=null
      }else if(fly){
         const frac=clamp((t-fly.at)/fly.duration);
         p=fly.from+(fly.to-fly.from)*ease(frac);scrollTo(0,courseTrack.offset(p));
         if(frac===1){p=fly.to;fly=null}
         dirty=true
      }else if(playing){
         elapsed+=dt*settings.speed;
         const duration=shots[playAt].seconds,ratio=clamp(elapsed/duration);
         const q=motion?ease(clamp((ratio-.69)/.31)):(ratio===1?1:0);
         p=Math.min(last,playAt+q);scrollTo(0,courseTrack.offset(p));
         if(ratio>=1){elapsed=0;if(playAt>=last)playback(false);else playAt++}
         dirty=true
      }else{
         const next=courseTrack.position(scrollY);
         if(Math.abs(next-p)>.00052){
            const delta=next-p,amount=motion&&settings.damping>.001?1-Math.exp(-dt/settings.damping):1;
            p=Math.abs(delta)<.004?next:p+delta*amount;dirty=true
         }
      }
    }
    if(dirty||(!sheet.open&&motion&&cinema)){
      const stop=clamp(Math.round(p),first,last);
      if(i!==stop)switchStop(stop);
      stage.sync(i,p,playing?{index:playAt,ratio:elapsed/shots[playAt].seconds}:null);
      if(talk&&credited!==stage.slot)refresh();
      // Two speakers can share a camera. Copying or refreshing their address
      // keeps the same part without putting any name in the URL.
      if(talk&&addressed!==stage.slot&&location.hash===currentHash){
        const u=new URL(location.href);
        if(stage.slot==='DIP-02'||stage.slot==='DIP-06')u.searchParams.set('part',stage.slot);
        else u.searchParams.delete('part');
        if(u.search!==location.search)history.replaceState(null,'',u.pathname+u.search+u.hash);
        addressed=stage.slot
      }
      // The second speaker at each shared stop gets time at the settled lens.
      // Progress remains continuous and reversible at the camera cut.
      const local=p-i;
      const linger=proof.talk&&(i===2||i===6)&&local>0;
      const eyeAt=linger?i+.5*ease(clamp((local-.34)/.16)):p;
      const fraction=Math.abs(i-eyeAt),transit=motion&&!!cinema?ease(clamp((fraction-.152)/.334)):0;
      const alpha=1-transit*.95;
      $('story').style.opacity=alpha;$('shade').style.opacity=1-transit*.78;
      $('story').style.pointerEvents='none';
      $('interaction').style.pointerEvents=alpha>.5?'auto':'none';
       $('testMe').style.pointerEvents=alpha>.5?'auto':'none';
      tape.style.transform='scaleX('+clamp((1+p-first)/(last-first+1))+')';
      if(location.hash.slice(1)!==shots[i].id&&(!fly||fraction<.02)&&t-committed>180){addressBar();committed=t}
      if(!frame)frame=$('story').getBoundingClientRect();
      if(cinema){
        if(motion&&!sheet.open)clock+=dt;
        try{
           const tags=cinema.render({...drawCtx,p:eyeAt,t:clock,dt:motion?dt:0,motion:motion&&!sheet.open,layer:null});
           markers(tags,alpha,frame)
        }catch(err){console.error(err);fallback(err)}
      }
      dirty=false
    }
 }
 let playAt=first;
 function toggle(){
    if(!playing){playAt=i>=last?first:i;p=playAt;scrollTo(0,courseTrack.offset(p))}
    playback(!playing)
 }
 function animate(t){if(field?.active)field.frame(t);else if(ground?.active)ground.frame(t);else move(t);requestAnimationFrame(animate)}
 switchStop(i);
 const result=await cinemaImport;
 try{
    if(result.error)throw result.error;
    cinema=result.lib.makeCinema(lens,fallback);
    await cinema.ready;
    await cinema.prepare({...drawCtx,p},(m,q)=>status(m,.26+.74*q));
 }catch(err){fallback(err)}
 lens.addEventListener('webglcontextlost',ev=>{ev.preventDefault();fallback('Graphics context lost')});
 $('loading').hidden=true;
 $('back').onclick=()=>advance(-1);$('next').onclick=()=>advance(1);$('play').onclick=toggle;
 $('list').onclick=$('count').onclick=openMenu;$('proof').onclick=openProof;
 $('testMe').onclick=testMe;
 const pass=()=>{if(stage.shared){playback(false);stage.hand();dirty=true}};
 stage.button.onclick=()=>paperView('cast');
 stage.swap.onclick=pass;
 $('close').onclick=()=>sheet.close();
 sheet.addEventListener('close',()=>{if(!sheet.open){lesson?.abort();lesson=null;dirty=true;mode='';frame=null}});
 sheet.addEventListener('click',e=>{if(e.target===sheet&&e.clientX<sheet.getBoundingClientRect().left)sheet.close()});
 document.addEventListener('click',e=>{
   const el=e.target.closest('[data-do],[data-jump]');if(!el)return;
   if(el.hasAttribute('data-jump')){sheet.close();seek(Number(el.dataset.jump),true,el.dataset.role||'')}
   else run(el.dataset.do)
 });
 document.addEventListener('input',e=>{
   const el=e.target,k=el.dataset.setting;
   if(k){
      const v=el.valueAsNumber;settings[k]=v;
      el.nextElementSibling.textContent=v;if(k==='pace')layout();
      dirty=true;return
   }
   if(el.dataset.key){
     const keep=el.type==='range';
     if(keep)el.nextElementSibling.textContent=el.value;
     change(el.dataset.key,el.value,keep)
   }
 });
 document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||field?.active||entering||ground?.active||sheet.open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable]'))return;
    const key=e.key.toLowerCase();
    if(['arrowdown','arrowright','pagedown'].includes(key))advance(1);
    else if(['arrowup','arrowleft','pageup'].includes(key))advance(-1);
    else if(key==='home')seek(first,true);
    else if(key==='end')seek(last,true);
    else if(key===' '&&!e.target.closest('button,a'))toggle();
    else if(key==='e')openProof();
    else if(key==='t'&&proof.topic)testMe();
    else if(key==='g'&&enabled)openReview();
    else if(key==='b'&&fieldKind())presenterLab();
    else if(key==='p')paperView('cast');
    else if(key==='h')pass();
    else if(key==='m')openMenu();
    else if(key==='escape'&&o.recheck)run('exitLens');
    else if(key==='escape')playback(false);
    else return;
    e.preventDefault()
 });
 const interrupt=()=>{landing=null;arriving=null;if(!sheet.open&&(playing||fly))playback(false)};
 addEventListener('wheel',interrupt,{passive:true});addEventListener('touchstart',e=>{if(!e.target.closest('#play'))interrupt()},{passive:true});
 addEventListener('hashchange',acceptAddress);
 for(const event of ['pointerdown','keydown'])addEventListener(event,()=>{landing=null},{capture:true,passive:true});
 addEventListener('resize',()=>{clearTimeout(pending);pending=setTimeout(layout,90)});
 document.fonts.ready.then(()=>{frame=null;dirty=true});
 prefs.addEventListener('change',()=>{motion=!prefs.matches;dirty=true});
 lens.addEventListener('pointermove',e=>{
    if(!cinema||e.pointerType==='touch')return;
    const {clientX:x,clientY:y}=e;
    if(motion){cinema.hover.x=2*x/innerWidth-1;cinema.hover.y=2*y/innerHeight-1}
    const hit=cinema.pickAt(x,y);
    lens.style.cursor=hit?'pointer':'';lens.title=hit?.title||''
 });
 lens.addEventListener('click',e=>{
    const hit=cinema?.pickAt(e.clientX,e.clientY);
    if(hit)change(hit.kind,hit.value)
 });
 // Read-only inspection for the presenter and acceptance tests.
 Object.defineProperty(window,'reviewState',{get:()=>({
   edition:'CP51',presentationEdition:'CP53',baseEdition:'CP47',field:field?.inspect()??null,compare:o.recheck?studies[o.review]:null,lens:o.recheck?cinema?.view.returnLens??null:null,
   review:ground?.inspect()??null,
   id:shots[i].id,i,p,course,first,last,playing,motion,markerCount:[...$('markers').children].filter(x=>!x.hidden).length,
   graphics:cinema?{at:cinema.view.at,camera:cinema.view.camera?.slice(),calls:cinema.view.calls,triangles:cinema.view.triangles,renderer:cinema.view.renderer,
      picks:cinema.picks.map(({kind,value,x,y})=>({kind,value,x,y}))}:null,
   input:o.index,case:bank.frame.id,request:o.mKey,epoch:o.epoch,settings:{...settings},motor_output:false
 })});
 addressBar();layout();move(performance.now());requestAnimationFrame(animate);
 if(params.get('part')){
   const u=new URL(location.href);u.searchParams.delete('part');
   history.replaceState(null,'',u.pathname+u.search+u.hash);
   stage.set(params.get('part'));dirty=true
 }
 if(params.get('lab')==='pipe'&&params.get('trial')==='colour')stage.set('DIP-02');
 const labKind=params.get('lab');
 if(['language','pipe'].includes(labKind))openField(labKind,params.get('view'));
 else if(enabled&&params.get('ground')==='1')openReview();
 else if(params.get('practice')==='1'&&proof.topic)testMe();
}
