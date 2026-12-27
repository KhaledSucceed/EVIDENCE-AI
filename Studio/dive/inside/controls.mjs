import {escape} from './route.mjs';
export const moves=(index,caption,style='')=>' <button type="button" class="act '+style+'" data-move="'+index+'">'+caption+'</button>';
export const dialog=(mode,caption,style='')=>' <button type="button" class="act '+style+'" data-sheet="'+mode+'">'+caption+'</button>';
export const choose=(key,value,caption,selected=false,title='')=>' <button type="button" class="choose" data-choose="'+key+'" data-value="'+escape(value)+'" aria-pressed="'+selected+'"'+(title?' title="'+escape(title)+'"':'')+'>'+escape(caption)+'</button>';
export const act=(name,caption,style='')=>' <button type="button" class="act '+style+'" data-do="'+name+'">'+caption+'</button>';
export const choices=(key,opts,value)=>'<span class="optionset">'+opts.map((q,i)=>{
 const [val,label]=Array.isArray(q)?q:[i,q];return choose(key,val,label,val===value)
}).join('')+'</span>';
export const select=(key,label,options,value)=>'<label class="select"><span>'+escape(label)+'</span><select aria-label="'+escape(label)+'" data-set="'+key+'">'+options.map((q,i)=>{
 const [val,title]=Array.isArray(q)?q:[i,q];return '<option value="'+escape(val)+'"'+(val===value?' selected':'')+'>'+escape(title)+'</option>'
}).join('')+'</select></label>';
export const slider=(key,label,value,min,max,step=1,display='')=>'<label class="axis"><span>'+escape(label)+'</span><input data-range="'+key+'" aria-label="'+escape(label)+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"><output>'+escape(display||value)+'</output></label>';
