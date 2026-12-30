"""Try pretrained encoders on the existing language tasks. See README.md for the rules.
    python compare.py roles xlmr|marbert|e5 split|huric|units   (units: same Arabic splitting as the current tagger)
    python compare.py intent xlmr|e5|marbert
    python compare.py turns xlmr|e5|marbert   (ground directions, English and Egyptian Arabic)
    python compare.py zero
    python compare.py qa
Results go to runs/nlp/ (git-ignored)."""
import json,os,sys,time,copy,random
from pathlib import Path
os.environ.setdefault('HF_HUB_OFFLINE','1');os.environ.setdefault('TOKENIZERS_PARALLELISM','false')
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent));sys.dont_write_bytecode=True
import main as M, torch, numpy as np
from torch import nn
from transformers import AutoModel,AutoTokenizer,AutoModelForSequenceClassification
OUT=HERE.parent.parent.parent/'runs'/'nlp';OUT.mkdir(parents=True,exist_ok=True)
NAMES=dict(xlmr=('FacebookAI/xlm-roberta-base','e73636d4f797dec63c3081bb6ed5c7b0bb3f2089'),
  marbert=('UBC-NLP/MARBERTv2','fe88db9db8ccdb0c4e1627495f405c44a5f89066'),
  mdeberta=('MoritzLaurer/mDeBERTa-v3-base-mnli-xnli','8adb042d524ecd5c26d3e3ba0e3fbcf7e2d0864c'),
  e5=('intfloat/multilingual-e5-small','614241f622f53c4eeff9890bdc4f31cfecc418b3'))
DEV='mps' if torch.backends.mps.is_available() else 'cpu'
UNITS=False
SEEDS=(241,242,243);EPOCHS=12;RATE=3e-5;BATCH=16

def write(name,data):(OUT/name).write_text(json.dumps(data,ensure_ascii=False,indent=1))
def new_rows():
    rows=[]
    code=dict(o='other',w='want',a='avoid',t='target',n='negator',c='condition')
    for i,line in enumerate((HERE/'new_requests.txt').read_text(encoding='utf-8').splitlines()):
        words,tags=zip(*(p.rsplit('/',1) for p in line.split()))
        text=' '.join(words);raw,units,parts=M.surface_units(text,True)
        if raw!=list(words):raise ValueError('Tokens differ: '+text)
        gold=[code[t] for t in tags]
        fine=[]
        for ps,g in zip(parts,gold):fine+=[g] if len(ps)==1 else ['negator' if u=='ما' else 'other' if u in ('و','ش') else g for u in ps]
        rows.append(dict(id=f'N{i+1:02}',words=units,tags=fine,parts=parts,raw=raw,gold=gold,text=text,
                         lang='arz' if i>=18 else 'en',form='new',pair=''))
    return rows

class Encoder(nn.Module):
    def __init__(self,key,n,tokens):
        super().__init__()
        name,rev=NAMES[key]
        self.body=AutoModel.from_pretrained(name,revision=rev,dtype=torch.float32)
        self.body.get_input_embeddings().weight.requires_grad_(False)
        self.drop=nn.Dropout(.1);self.head=nn.Linear(self.body.config.hidden_size,n);self.tokens=tokens
    def forward(self,ids,mask):
        h=self.body(input_ids=ids,attention_mask=mask).last_hidden_state
        if not self.tokens:h=(h*mask[...,None]).sum(1)/mask.sum(1,keepdim=True)
        return self.head(self.drop(h))
def tokenizer(key):
    name,rev=NAMES[key];return AutoTokenizer.from_pretrained(name,revision=rev)
def encode(tok,rows,labels,tokens):
    out=[]
    for r in rows:
        if tokens:
            ws,gs=(r['words'],r['tags']) if UNITS else (r['raw'],r['gold'])
            e=tok(ws,is_split_into_words=True);w=e.word_ids();first={}
            for i,k in enumerate(w):
                if k is not None:first.setdefault(k,i)
            if len(first)!=len(ws):raise ValueError('Lost a word: '+r['text'])
            y=[-100]*len(w)
            for k,i in first.items():y[i]=labels.index(gs[k])
            out.append((e['input_ids'],y,[first[k] for k in range(len(first))]))
        else:
            out.append((tok(r['text'].lower())['input_ids'],labels.index(r['expected']),None))
    return out
def collate(items,pad,tokens,dev):
    n=max(len(i[0]) for i in items)
    ids=torch.tensor([i[0]+[pad]*(n-len(i[0])) for i in items])
    mask=torch.tensor([[1]*len(i[0])+[0]*(n-len(i[0])) for i in items])
    y=torch.tensor([i[1]+[-100]*(n-len(i[1])) for i in items] if tokens else [i[1] for i in items])
    return ids.to(dev),mask.to(dev),y.to(dev)
@torch.no_grad()
def infer(model,data,pad,labels,tokens,dev=DEV):
    model.eval();out=[];loss=n=0
    for a in range(0,len(data),64):
        part=data[a:a+64];ids,mask,y=collate(part,pad,tokens,dev);z=model(ids,mask).float()
        c=int((y!=-100).sum());loss+=float(nn.functional.cross_entropy(z.reshape(-1,z.shape[-1]),y.reshape(-1),ignore_index=-100))*c;n+=c
        best=z.argmax(-1).cpu().tolist()
        out+=[[labels[b[i]] for i in it[2]] for b,it in zip(best,part)] if tokens else [labels[b] for b in best]
    return out,loss/n
def score_tags(rows,preds):
    rec=[]
    for r,tags in zip(rows,preds,strict=True):
        if len(tags)!=len(r['raw']) or (UNITS and tags is not None and len(r['words'])!=len(r['raw'])):tags=M.word_roles(tags,r['parts'])
        want=M.role_keys(r['raw'],r['gold']);got=M.role_keys(r['raw'],tags)
        rec.append(dict(id=r['id'],lang=r['lang'],form=r['form'],pair=r['pair'],text=r['text'],raw=r['raw'],gold=r['gold'],predicted=tags,
          hits=len(set(want)&set(got)),predicted_spans=len(got),gold_spans=len(want),exact=got==want,
          wrong_polarity=sum((('avoid' if t=='want' else 'want'),a,b) in got for t,a,b in want if t in M.POLAR)))
    s=M.rb_score(rec);s['by']={k:[sum(q['exact'] for q in rec if k in (q['lang'],q['form'])),sum(k in (q['lang'],q['form']) for q in rec)] for k in sorted({q['lang'] for q in rec}|{q['form'] for q in rec})}
    s['misses']=[dict(text=q['text'],gold=q['gold'],predicted=q['predicted']) for q in rec if not q['exact']]
    return s
def fit(key,train,dev,labels,tokens,seed,judge):
    random.seed(seed);np.random.seed(seed);torch.manual_seed(seed)
    tok=tokenizer(key);model=Encoder(key,len(labels),tokens).to(DEV);pad=tok.pad_token_id
    a,b=encode(tok,train,labels,tokens),encode(tok,dev,labels,tokens)
    params=[p for p in model.parameters() if p.requires_grad]
    opt=torch.optim.AdamW(params,lr=RATE,weight_decay=.01);steps=EPOCHS*-(-len(a)//BATCH);warm=steps//10
    sched=torch.optim.lr_scheduler.LambdaLR(opt,lambda s:min((s+1)/warm,(steps-s)/(steps-warm)))
    best=None;history=[];t=time.time()
    for ep in range(1,EPOCHS+1):
        model.train()
        for idx in torch.randperm(len(a)).split(BATCH):
            ids,mask,y=collate([a[i] for i in idx],pad,tokens,DEV);z=model(ids,mask)
            loss=nn.functional.cross_entropy(z.reshape(-1,z.shape[-1]),y.reshape(-1),ignore_index=-100)
            opt.zero_grad();loss.backward();nn.utils.clip_grad_norm_(params,1.);opt.step();sched.step()
        pred,vl=infer(model,b,pad,labels,tokens);rank=(*judge(dev,pred),-vl);history.append([ep,*rank])
        if best is None or rank>best[0]:
            best=(rank,ep,{k:v.detach().cpu().clone() for k,v in model.state_dict().items() if 'word_embeddings' not in k})
    model.load_state_dict(best[2],strict=False)
    print(key,seed,'epoch',best[1],'validation',[round(x,3) for x in best[0]],round(time.time()-t),'s',flush=True)
    return model,tok,pad,best,history
def roles(key,task):
    global UNITS
    study=task
    if task=='units':UNITS,task=True,'split'
    train,dev,test=[M.rb_rows(task,s) for s in ('train','validation','test')]
    labels=sorted({t for r in train for t in r['gold']});sets={'test':test}
    if task=='split':sets['new']=new_rows()
    judge=lambda rows,p:(lambda s:(s['exact'],s['f1']))(score_tags(rows,p))
    runs=[];top=None
    for seed in SEEDS:
        model,tok,pad,best,h=fit(key,train,dev,labels,True,seed,judge)
        run=dict(seed=seed,epoch=best[1],validation=best[0],history=h)
        for n,rows in sets.items():
            run[n]=score_tags(rows,infer(model,encode(tok,rows,labels,True),pad,labels,True)[0])
            print('  ',n,run[n]['exact'],'/',run[n]['n'],round(run[n]['f1'],3),run[n]['by'],flush=True)
        runs.append(run)
        if task=='split' and (top is None or best[0]>top):
            top=best[0];torch.save(dict(model=key,source=NAMES[key],labels=labels,seed=seed,epoch=best[1],state=best[2]),OUT/f'roles-{key}-{study}.pt')
        del model;torch.mps.empty_cache() if DEV=='mps' else None
    write(f'roles-{key}-{study}.json',runs)
def pair_rows():
    rows=[]
    for r in M.read_csv(HERE.parent/'contrast'/'pairs.csv'):
        for s in 'ab':rows.append(dict(pair=r['pair'],cat=r['category'],text=r['text_'+s],expected=r['label_'+s]))
    return rows
def score_pairs(rows,pred):
    ok=[p==r['expected'] for p,r in zip(pred,rows,strict=True)];out={}
    for c in sorted({r['cat'] for r in rows})+['all']:
        k=[i for i in range(0,len(rows),2) if c in (rows[i]['cat'],'all')]
        out[c]=dict(pairs=sum(ok[i] and ok[i+1] for i in k),of=len(k),single=sum(ok[i]+ok[i+1] for i in k))
    return out
def intent(key):
    train,dev=M.paired_batches('mission','paired_encoder');labels=sorted({r['expected'] for r in train})
    rows=pair_rows();ch=M.challenge_sets()['mission'];ch=[dict(r,cat='challenge') for r in ch];runs=[]
    judge=lambda rs,p:(sum(a==r['expected'] for a,r in zip(p,rs)),)
    for seed in SEEDS:
        model,tok,pad,best,h=fit(key,train,dev,labels,False,seed,judge)
        go=lambda rs:infer(model,encode(tok,rs,labels,False),pad,labels,False)[0]
        p,q=go(rows),go(ch)
        runs.append(dict(seed=seed,epoch=best[1],validation=best[0],pairs=score_pairs(rows,p),challenge=score_pairs(ch,q)['all'],predictions=p))
        print('  ',{k:(v['pairs'],v['of']) for k,v in runs[-1]['pairs'].items()},'challenge',runs[-1]['challenge'],flush=True)
        del model
    write(f'intent-{key}.json',runs)
def turns(key):
    """Same training rows as the CP51 paired classifiers. Scores are split by language."""
    train,dev=M.paired_batches('steering','paired_encoder');labels=sorted({r['expected'] for r in train});runs=[]
    sets=dict(challenge=M.challenge_sets()['steering'],regression=M.transformer_rows('steering','test'))
    judge=lambda rs,p:(sum(a==r['expected'] for a,r in zip(p,rs)),)
    for seed in SEEDS:
        model,tok,pad,best,h=fit(key,train,dev,labels,False,seed,judge);run=dict(seed=seed,epoch=best[1],validation=best[0])
        for n,rs in sets.items():
            ok=[a==r['expected'] for a,r in zip(infer(model,encode(tok,rs,labels,False),pad,labels,False)[0],rs)]
            for l in ('en','ar'):
                k=[i for i,r in enumerate(rs) if r['language']==l];run[n+'-'+l]=dict(correct=sum(ok[i] for i in k),of=len(k))
                if n=='challenge':
                    ids=sorted({rs[i]['pair'] for i in k});run['pairs-'+l]=dict(both=sum(all(ok[i] for i in k if rs[i]['pair']==q) for q in ids),of=len(ids))
        runs.append(run);print('  ',{a:b for a,b in run.items() if a not in('validation',)},flush=True);del model
    write(f'turns-{key}.json',runs)
def zero():
    name,rev=NAMES['mdeberta'];tok=AutoTokenizer.from_pretrained(name,revision=rev)
    model=AutoModelForSequenceClassification.from_pretrained(name,revision=rev,dtype=torch.float32).to(DEV).eval()
    ids={v.lower():k for k,v in model.config.id2label.items()};e,c=ids['entailment'],ids['contradiction']
    H={'wants':dict(enhance='The speaker wants the image to be enhanced.',navigate='The speaker wants a movement or a direction to be suggested.',
         nav_report='The speaker wants to see the navigation results.',vision_report='The speaker wants to see the image restoration results.'),
       'asks':dict(enhance='The assistant should improve the image.',navigate='The assistant should suggest where to move.',
         nav_report='The assistant should show the navigation model results.',vision_report='The assistant should show the image quality results.')}
    @torch.no_grad()
    def probs(rows,h):
        out=[]
        for r in rows:
            z=tok([r['text']]*len(h),list(h.values()),return_tensors='pt',padding=True).to(DEV)
            out.append(model(**z).logits.float().softmax(-1).cpu().numpy())
        return out
    def decide(p,h,rule):
        k=list(h);i=int(p[:,e].argmax())
        return 'reject' if (p[i,c]>p[i,e] if rule=='contradiction' else p[i,e]<.5) else k[i]
    dev=M.paired_batches('mission','paired_encoder')[1];rows=pair_rows();ch=[dict(r,cat='challenge') for r in M.challenge_sets()['mission']]
    table={}
    for w,h in H.items():
        p=probs(dev,h)
        for rule in ('contradiction','half'):table[w,rule]=sum(decide(x,h,rule)==r['expected'] for x,r in zip(p,dev))
    w,rule=max(table,key=table.get);h=H[w]
    go=lambda rs:[decide(x,h,rule) for x in probs(rs,h)]
    p,q=go(rows),go(ch)
    res=dict(validation={'/'.join(k):v for k,v in table.items()},chosen=[w,rule],pairs=score_pairs(rows,p),challenge=score_pairs(ch,q)['all'],predictions=p)
    write('zero.json',res);print({k:v for k,v in res.items() if k!='predictions'})
def qa():
    name,rev=NAMES['e5'];tok=AutoTokenizer.from_pretrained(name,revision=rev);model=AutoModel.from_pretrained(name,revision=rev,dtype=torch.float32).eval()
    @torch.no_grad()
    def emb(texts):
        z=tok(texts,return_tensors='pt',padding=True);h=model(**z).last_hidden_state;m=z['attention_mask'][...,None]
        return nn.functional.normalize((h*m).sum(1)/m.sum(1),dim=-1).numpy()
    docs=M.read(M.RB/'passages.json');D=emb(['passage: '+t for t in docs.values()]);old=M.rb_retrieve
    def search(text,method):
        if method!='e5':return old(text,method)
        s=D@emb(['query: '+text])[0]
        return [dict(field=k,score=float(v),words=[]) for k,v in sorted(zip(docs,s),key=lambda p:(-p[1],p[0]))]
    M.rb_retrieve=search;res={}
    for part in ('validation','test'):
        rows=M.read(M.RB/f'questions-{part}.json')
        for m in ('counts','tfidf','e5'):
            s=M.rb_qa_score(rows,m);s['misses']=[dict(text=r['text'],key=r['key'],top=r['top'],returned=r['returned']) for r in s.pop('records') if not r['correct']]
            res[part+'/'+m]=s;print(part,m,{k:v for k,v in s.items() if k!='misses'})
    write('qa.json',res)
def baseline():
    b=M.rb_bundle(M.RB/'frozen','split');rows=new_rows();out={}
    for m in M.ROLE_MODELS:
        out[m]=score_tags(rows,[M.word_roles(M.rb_tag(b,r['words'],m)['tags'],r['parts']) for r in rows])
        t=M.rb_rows('split','test');chk=score_tags(t,[M.word_roles(M.rb_tag(b,r['words'],m)['tags'],r['parts']) for r in t])
        print(m,'new',out[m]['exact'],'/',out[m]['n'],round(out[m]['f1'],3),out[m]['by'],'swaps',out[m]['polarity_swaps'],'| test check',chk['exact'])
    write('baseline-new.json',out)
if __name__=='__main__':
    a=sys.argv[1:];globals()[a[0]](*a[1:])
