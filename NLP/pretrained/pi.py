"""8-bit size, accuracy and CPU speed on this computer. Run alone: python pi.py e5|xlmr|marbert
Needs the model saved by: python compare.py roles <model> units
These times do not transfer to the Raspberry Pi. Measure there before quoting a Pi speed."""
import sys,time,io,json,warnings;warnings.filterwarnings('ignore')
import compare as C,torch,numpy as np
from torch.ao.quantization import quantize_dynamic,float_qparams_weight_only_qconfig,per_channel_dynamic_qconfig
torch.backends.quantized.engine='qnnpack'
def size(m):
    b=io.BytesIO();torch.save(m.state_dict(),b);return b.tell()/1e6
def clock(f,n=60):
    for _ in range(8):f()
    t=[]
    for _ in range(n):
        a=time.perf_counter();f();t.append((time.perf_counter()-a)*1000)
    return float(np.median(t)),float(np.percentile(t,95))
def main(key):
    s=torch.load(C.OUT/f'roles-{key}-units.pt',weights_only=True);C.UNITS=True;lab=s['labels']
    model=C.Encoder(key,len(lab),True);model.load_state_dict(s['state'],strict=False);model.eval()
    tok=C.tokenizer(key);pad=tok.pad_token_id
    sets=dict(test=C.M.rb_rows('split','test'),new=C.new_rows())
    q=quantize_dynamic(model,{torch.nn.Linear:per_channel_dynamic_qconfig,torch.nn.Embedding:float_qparams_weight_only_qconfig},dtype=torch.qint8)
    out=dict(model=key,seed=s['seed'],parameters=sum(p.numel() for p in model.parameters()))
    texts=[r['text'] for r in sets['test']+sets['new']]
    with torch.inference_mode():
        for name,m in (('32-bit',model),('8-bit',q)):
            r=dict(megabytes=round(size(m),1))
            for n,rows in sets.items():
                # one request at a time, as in live use
                pred=[C.infer(m,[x],pad,lab,True,'cpu')[0][0] for x in C.encode(tok,rows,lab,True)];z=C.score_tags(rows,pred);r[n]=z['exact'];r[n+'_by']={l:z['by'][l][0] for l in ('en','arz')}
            for th in (4,1):
                torch.set_num_threads(th);i=[0]
                def one():
                    e=tok(texts[i[0]%len(texts)],return_tensors='pt');i[0]+=1;m(e['input_ids'],e['attention_mask'])
                r[f'mac_ms_{th}_threads']=[round(v,1) for v in clock(one,120)]
            torch.set_num_threads(4);out[name]=r
    C.write(f'pi-{key}.json',out);print(json.dumps(out,indent=1))
main(sys.argv[1])
