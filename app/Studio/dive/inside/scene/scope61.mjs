/* Human check for field scope. Does not change retrieval scores, labels or the frozen test.
   Only reviewed prompts that explicitly ask for that field may skip the check. */
const labels={
 'frame.count':'how many tiles reached the score threshold',
 'frame.peak':'the location of the highest tile score',
 'frame.filter':'the selected image filter',
 'case.psnr':'the PSNR of the numbered pair in the 600-case quality register',
 'case.ssim':'the SSIM of the numbered pair in the 600-case quality register',
 'case.filter':'the filter for that numbered pair',
 'study.both':'the number of test pairs with both quality scores higher',
 'study.size':'the number of original photographs in the test set',
 'study.loss':'the number of pairs with both image scores lower',
 'pi.time':'the measured inference time on the Pi',
 'nav.record':'the recorded and predicted direction of row 5064',
 'nav.performance':'the navigation test accuracy'
};
const canonical={'frame.count':['How many tiles are flagged in this photo?','How many tiles were flagged in this photo?','How many tiles are flagged?'],
 'frame.peak':['Which tile has the highest score in this photo?','Which tile has the highest score?'],
 'frame.filter':['Which filter was used on this photo?','Which filter did you apply to this photo?']};
export const fieldName=key=>labels[key?.split(':')[0]]||'the retrieved field';
export const explicit=(key,text)=>canonical[key]?.includes(text?.trim())||false;
export function bindField(el,{key,text,reveal,decline,automatic=false}){
 if(automatic||explicit(key,text)){reveal();return}
 const p=document.createElement('p');
 p.textContent='The closest record only gives '+fieldName(key)+'. '+(key?.startsWith('frame.')?'It contains no defect count. ':'')+'Is that the field you want?';
 const yes=document.createElement('button'),no=document.createElement('button');
 yes.type=no.type='button';yes.textContent='Show that field';no.textContent='No, withhold';
 yes.dataset.review61='show';no.dataset.review61='hold';
 el.replaceChildren(p,yes,no);
 yes.onclick=()=>{if(yes.isConnected)reveal()};
 no.onclick=()=>{if(!no.isConnected)return;el.textContent='Withheld. Please ask for one recorded measurement.';decline?.()}
}

/* A user can explicitly edit an opening courtesy phrase, then all checks run again.
   Never strip an internal condition. This function cannot change a label or clear a hold. */
export function offerEdit(holder,text,rerun){
 const remainder=/^لو\s+سمحت\s+(.+)$/u.exec(text.trim())?.[1];
 if(!remainder||!holder)return;
 const note=document.createElement('p'),b=document.createElement('button');
 note.className='edit61';note.textContent='“لو” can introduce a condition. If “لو سمحت” only means “please”, try the shorter wording.';
 b.type='button';b.dataset.rephrase61='leading';b.textContent='Reread without “لو سمحت”';
 b.onclick=()=>{if(b.isConnected)rerun(remainder)};
 holder.append(note,b)
}
export function showEdit(holder,prior){
 if(!prior)return;
 const note=document.createElement('details'),explain=document.createElement('summary'),p=document.createElement('p');
 explain.textContent='Review the previous wording';p.dir='auto';p.textContent=prior;
 note.append(explain,p);holder.append(note)
}
