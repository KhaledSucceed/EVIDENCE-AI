// The same 129 authored rows are used in both paths. Re-index only their
// recorded term arrays. No fitted values or test labels are recomputed here.
const editions=new WeakMap();
export function documents(d){
 let book=editions.get(d);
 if(book)return book;
 const splits={train:[],validation:[],test:[]},matches=new Map();
 for(const row of d.rows){
   const t=d.traces[row.id];
   if(t?.input!==row.text||t.row!==row.id||t.expected!==row.expected)throw Error('An authored row does not match its trace.');
   const item={id:row.id,text:row.text,split:row.split,label:row.expected,tokens:t.tokens.length};
   splits[row.split].push(item);
   if(row.split!=='train')continue;
   for(const model of ['TF-IDF','Bigram TF-IDF']){
     for(const term of new Set(t.models[model].terms)){
       const key=model+'|'+term;
       if(!matches.has(key))matches.set(key,[]);
       matches.get(key).push(item)
     }
   }
 }
 book={splits,matches};
 editions.set(d,book);
 return book
}
export function pageOf(d,part,id){
 const list=documents(d).splits[part];
 return {list,current:list.find(s=>s.id===id)??list[0]}
}
export function examplesOf(d,model,column,id){
 const {splits:{train},matches}=documents(d);
 const list=column?matches.get(model+'|'+column.term)||[]:[];
 if(column&&list.length!==column.df)throw Error('Training document count differs from the fitted feature.');
 return {train,list,current:list.find(s=>s.id===id)??list[0]??null}
}
export function reasonWord(q,at){
 const b=q.models.BoW;
 // The first view highlights a word worth discussing. Only the rule response
 // identifies negation. Other examples fail for the whole request.
 const cue=q.decision.blocking_words[0]||q.decision.conjunctions[0]||b.unknown[0]||q.tokens.at(-1);
 const n=Number.isInteger(at)&&at>=0&&at<q.tokens.length?at:Math.max(0,q.tokens.indexOf(cue));
 const word=q.tokens[n],term=b.features.find(x=>x.term===word);
 const value=term?term.contribution[['navigate','enhance','nav_report','vision_report','reject'].indexOf(b.label)]:null;
 return {word,n,term,value,blocked:q.decision.blocking_words.includes(word)}
}
