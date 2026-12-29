// A link is an explicit, single-course alternative to passing a local file.
// The fragment is reversible. Treat the entire link like a copy of the list.
// Never put a name in the path, query string, logs or scientific trace.
const marker='~team1-';
const offset=code=>code==='AIE241-5'?'AIE241':code;
export function makeTeamLink(code,names){
  if(!['AIE241','AIE241-5','AIE231','CSE281'].includes(code)||!Object.values(names).some(Boolean))
    throw Error('Enter a presenter before sharing this course.');
  const bytes=new TextEncoder().encode([code,...Object.values(names)].join('|'));
  const data=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  const url=new URL(location.pathname,location.origin);
  url.searchParams.set('present',offset(code));
  if(['CSE281','AIE241'].includes(offset(code)))url.searchParams.set('talk','1');
  url.hash=marker+data;
  return url.href
}
export function readTeamLink(course,sections,validate){
  const pos=location.hash.indexOf(marker);
  if(pos<0)return null;
  const fragment=location.hash.slice(pos+marker.length),scene=location.hash.slice(1,pos);
  // Clean the visible address even when an invitation is malformed.
  history.replaceState(null,'',location.pathname+location.search+(scene?'#'+scene:''));
  if(!course||fragment.length>2048||!/^[a-zA-Z0-9_-]+$/.test(fragment))throw Error('Invalid team link');
  const data=atob(fragment.replaceAll('-','+').replaceAll('_','/'));
  const [code,...list]=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(data,c=>c.charCodeAt(0))).split('|');
  if(offset(code)!==course||!Object.hasOwn(sections,code)||list.length!==sections[code].length)
    throw Error('Wrong course or number of presenters');
  const names=validate(code,Object.fromEntries(sections[code].map(([key],i)=>[key,list[i]])));
  if(!Object.values(names).some(Boolean))throw Error('Empty team');
  return {code,names}
}
