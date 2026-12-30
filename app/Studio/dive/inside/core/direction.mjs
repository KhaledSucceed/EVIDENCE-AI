/* Authoring stays separate from the evidence. There is no path from this
   file into an experiment, a data request, HTML rendering or a user session.
   Only these seven values can be added to an individual camera pose. */
import {shots,smooth,lerp,clamp,screenOptions,defaults} from './route.mjs';

export const framing={
 yaw:[-34,34,0,1,'Orbit · degrees'],
 tilt:[-18,18,0,1,'Pitch · degrees'],
 roll:[-20,20,0,.5,'Roll · degrees'],
 zoom:[.76,1.32,1,.01,'Camera distance'],
 shift:[-.14,.14,0,.005,'Horizontal framing'],
 rise:[-.12,.12,0,.005,'Vertical framing'],
 light:[.55,1.55,1,.01,'Key light']
};
export const preference='evidence.before-it-moves.1';
const memory=Object.freeze(Object.fromEntries(Object.entries(framing).map(([id,v])=>[id,v[2]])));
const keys=Object.keys(framing);
const valid=(item)=>!!item&&typeof item==='object'&&!Array.isArray(item);
const owns=(x,k)=>Object.hasOwn(x,k);
export const baseFor=s=>({heading:'',copy:'',bridge:'',side:s.side,span:s.span,seconds:s.seconds});
export const localView=(edits,s)=>({...memory,...edits[s.id]?.rig});
export const activeText=v=>Boolean(v?.heading||v?.copy||v?.bridge);
export function tuneHere(edits,s,changes){
 const prev=edits[s.id]||baseFor(s),next={...prev};
 if(!changes||!keys.some(k=>changes[k]!==memory[k]))delete next.rig;
 else next.rig={...changes};
 if(!next.rig&&!activeText(next)&&next.span===s.span&&next.seconds===s.seconds&&next.side===s.side)delete edits[s.id];
 else edits[s.id]=next
}
// The derivative of every local correction is zero at both surrounding
// stops. Dragging backwards evaluates the same function at the same point.
export function atPosition(s,edits,p){
 const from=Math.floor(p),to=Math.min(from+1,shots.length-1);
 const a=edits?.[shots[from].id]?.rig,b=edits?.[shots[to].id]?.rig;
 if(!a&&!b)return s;
 const q=smooth(0,1,p-from),v={...s};
 for(const id of keys){
   const change=lerp((a||memory)[id],(b||memory)[id],q);
   if(id==='roll'){v.roll=change;continue}
   const [lo,hi]=screenOptions[id];
   v[id]=clamp((id==='light'||id==='zoom')?s[id]*change:s[id]+change,lo,hi)
 }
 return v
}
export const snapshot=(view,edits)=>({version:2,view,edits});
export function readConfig(config,settings,edits){
 if(!valid(config)||![1,2].includes(config.version)||!valid(config.edits)||!valid(config.view))
   throw Error('Choose a Studio settings file, version 1 or 2.');
 const updated=defaults(),newEdits={};
 // Stage every change before committing. A malformed last entry must leave
 // earlier scenes, the camera, and the stored session completely untouched.
 for(const id of Object.keys(config.view))if(!owns(screenOptions,id))throw Error('Unrecognised Studio setting.');
 for(const [id,[min,max]] of Object.entries(screenOptions)){
   const legacy=['rover','fittings','daylight'].includes(id)||config.version===1&&['hold','glide','lessons','fold','filament','trialDepth'].includes(id);
   const n=owns(config.view,id)?config.view[id]:legacy?updated[id]:undefined;
   if(!Number.isFinite(n)||n<min||n>max||(id==='lessons'&&!Number.isInteger(n)))throw Error('Out of range · '+id);
   updated[id]=n
 }
 for(const [id,row] of Object.entries(config.edits)){
   const s=shots.find(v=>v.id===id);
   if(!s)throw Error('A scene in this file is unavailable.');
   if(!valid(row)||typeof row.heading!=='string'||row.heading.length>52||typeof row.copy!=='string'||row.copy.length>190||
      (owns(row,'bridge')&&(typeof row.bridge!=='string'||row.bridge.length>78))||
      !['left','right'].includes(row.side)||!Number.isFinite(row.seconds)||row.seconds<3||row.seconds>90||
      !Number.isFinite(row.span)||row.span<.5||row.span>2.8)
       throw Error('Check the wording and timing for '+s.name+'.');
   const {heading,copy,bridge='',seconds,span,side}=row;
   newEdits[id]={heading,copy,bridge,seconds,span,side};
   if(owns(row,'rig')){
     if(!valid(row.rig)||Object.keys(row.rig).some(k=>!owns(framing,k)))throw Error('Invalid camera field in '+s.name+'.');
     const rig={...memory};
     for(const [k,n] of Object.entries(row.rig)){
       const [lo,hi]=framing[k];
       if(!Number.isFinite(n)||n<lo||n>hi)throw Error(s.name+' · '+k+' is out of range.');
       rig[k]=n
     }
     newEdits[id].rig=rig
   }
 }
 Object.assign(settings,updated);
 for(const id of Object.keys(edits))delete edits[id];
 Object.assign(edits,newEdits)
}
export function restore(settings,edits){
 try{
   const stored=localStorage.getItem(preference);
   if(stored)readConfig(JSON.parse(stored),settings,edits)
 }catch{/* A missing or invalid preference cannot prevent an evidence run. */}
}
