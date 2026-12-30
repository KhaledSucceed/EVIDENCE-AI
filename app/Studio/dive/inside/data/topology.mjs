// One source of addresses for the flat arrays in NN/main.py. Dimensions
// come from the chosen trace or run, including the direct baseline.
// The public name of each class follows the original class order.
import {axes,names} from '../core/route.mjs';
const cache=new Map();
const valid=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
const check=(x,msg='Invalid network dimensions.')=>{if(!x)throw new RangeError(msg)};
export function topology(model){
 const sample=model?.example??model?.before??model?.states?.[0]?.example??model;
 const I=sample?.normalized?.length??sample?.raw?.length??axes.length;
 const H=model?.hidden;
 const O=sample?.probabilities?.length??model?.classes?.length??names.length;
 const key=[I,H,O].join('/');
 let g=cache.get(key);
 if(!g){
   check(Number.isSafeInteger(H)&&H>=0&&I===axes.length&&O===names.length);
   const B1=I*H,W2=B1+H,B2=W2+(H||I)*O,total=B2+O;
   const checkIndex=(x,n)=>{check(valid(x,n),'The selected neuron is outside this run.');return x};
   const units=H?[I,H,O]:[I,O];
   g=Object.freeze({I,H,O,B1,W2,B2,total,layers:Object.freeze(units),links:total-H-O,biases:H+O,
     input:(x,j)=>checkIndex(x,I)*H+checkIndex(j,H),
     hiddenBias:j=>B1+checkIndex(j,H),
     output:(j,y)=>W2+checkIndex(j,H||I)*O+checkIndex(y,O),
     outputBias:y=>B2+checkIndex(y,O)
   });
   cache.set(key,g)
 }
 if(model?.weights)check(g.total===model.weights.length,'This parameter vector does not belong to the selected model.');
 return g
}
export function address(id,model){
 const gt=topology(model),{I,H,O,B1,W2,B2,total}=gt;
 check(valid(id,total),'The parameter index is outside this model.');
 if(id<B1){
    const input=Math.floor(id/H),unit=id%H;
    return {kind:'W1',input,unit,name:'W¹ · '+axes[input]+' → h'+(unit+1)}
 }
 if(id<W2)return {kind:'b1',unit:id-B1,name:'b¹ · h'+(id-B1+1)};
 if(id<B2){
    const src=Math.floor((id-W2)/O),out=(id-W2)%O;
    return H?{kind:'W2',unit:src,out,name:'W² · h'+(src+1)+' → '+names[out]}:
      {kind:'W2',input:src,out,name:'W · '+axes[src]+' → '+names[out]}
 }
 return {kind:'b2',out:id-B2,name:(H?'b²':'b')+' · '+names[id-B2]}
}
export function pointTo(c,id,model){
 const ref=address(id,model);
 if(ref.input!=null)c.axis=ref.input;
 if(ref.unit!=null)c.unit=ref.unit;
 if(ref.out!=null)c.out=ref.out;
 c.unitView=ref.kind.endsWith('1')?'input':'output';
 return ref
}
export function connections(model){
 return Array.from({length:topology(model).total},(_,i)=>address(i,model).name)
}
export function selectAddress(kind,n,ref,model,c){
 const layout=topology(model),hidden=ref.unit??Math.min(layout.H-1,c.unit),input=ref.input??c.axis;
 if(kind==='unit')return ref.kind==='b1'?layout.hiddenBias(n):
      ref.kind==='W2'?layout.output(n,ref.out):layout.input(input,n);
 if(kind==='out')return ref.kind==='b2'?layout.outputBias(n):layout.output(layout.H?hidden:input,n);
 return layout.H?layout.input(n,hidden):layout.output(n,ref.out??c.out)
}
