"""Independent checks on a frozen Mission Intelligence review, using only the standard library."""
from pathlib import Path
import csv
import json
import zipfile
import hashlib
from collections import Counter, defaultdict
import re
import sys
import math
from xml.etree import ElementTree as ET

BASE = Path(__file__).resolve().parents[1]
ROOT = BASE/'NLP' if (BASE/'NLP').is_dir() else BASE
CP50={'NLP': 'f484f407e9b27dd198b86599a1d372ee9d708d6e869b70f22daf9725c37c4eea', 'DIP': 'a56b5052f9078ccf39b93f9f711ba8ac61743259feba915204555a1b1cc1e92c'}


def cp50_source(blob, course):
    """Strip only the exact CP51 additions, preserving every pre-existing byte."""
    marker = b'RECOVERY' if course == 'DIP' else b'NEGATION'
    first, begin, body = blob.partition(b'# CP51 '+marker+b' BEGIN\n')
    _, end, tail = body.partition(b'# CP51 '+marker+b' END\n\n\n')
    if not begin or not end:
        raise ValueError('Missing study boundary.')
    previous = first + tail
    if course == 'NLP':
        first, begin, body = previous.partition(b'    # CP51 SHARED BEGIN\n')
        _, end, tail = body.partition(b'    # CP51 SHARED END\n')
        if not begin or not end:
            raise ValueError('Missing fitting boundary.')
        previous = first + tail
    if hashlib.sha256(previous).hexdigest() != CP50[course]:
        raise ValueError('Unexpected change to the historical source.')
    return previous


def verify_extension(root,original):
    # Remove only the appended section and restore the preceding CLI dispatch
    # in memory. Each original byte, the extended version and its model set are pinned.
    program=(root/'main.py').read_bytes()
    if hashlib.sha256(program).hexdigest()!='753150b8a67048204d6183511b6e2301169acef02694f0d98444957740b2fa8a':
        return False
    # Verify that the original 2,039 lines and previous dispatch survive the
    # role-study extension. The earlier hashes and all checks below still apply.
    head, marker, rest=program.partition(b'# CP57 ')
    _, cli, rest=rest.partition(b"if __name__ == '__main__':\n")
    entry, start, rest=rest.partition(b"        if sys.argv[1:2]==['readback']")
    _, end, tail=rest.partition(b"        else:main_with_transformer()\n")
    if not all((marker, cli, start, end)):
        return False
    program=head+cli+entry+b'        main_with_transformer()\n'+tail
    if hashlib.sha256(program).hexdigest()!='d3d605d4a1203b4936c205df0a90abf3d72e619cba43caa554f7572ccacf52e9':
        return False
    program=cp50_source(program,'NLP')
    if hashlib.sha256(program).hexdigest()!='f484f407e9b27dd198b86599a1d372ee9d708d6e869b70f22daf9725c37c4eea':
        return False
    left,begin,body=program.partition(b'# CP50 LANGUAGE BEGIN\n')
    _,end,tail=body.partition(b'# CP50 LANGUAGE END\n\n\n')
    if not begin or not end:
        return False
    program=left+tail
    start=program.index(b'\n# 12 | AIE241')
    tail=program[program.rindex(b"if __name__ == '__main__':"):]
    prior=program[:start]+tail.replace(b'main_with_transformer()',b'main()')
    report=json.loads((root/'steering/evaluation.json').read_bytes())
    return (hashlib.sha256(prior).hexdigest()==original and
        hashlib.sha256(program).hexdigest()==report['implementation']=='e6e3fd8e3ba3a0fbefef88be0555fae8bd21c6a289e5118c794b590f66a6fcfd' and
        all(hashlib.sha256((root/'steering'/name).read_bytes()).hexdigest()==oid
            for name,oid in report['models']['files'].items()))

def data(name):
    return json.loads((ROOT/name).read_bytes())
def sha(f):
    return hashlib.sha256(Path(f).read_bytes()).hexdigest()
def require(condition, failure):
    if not condition:
        raise AssertionError(failure)


def verify_scores(score, gold, decisions, labels):
    hits = sum(a==b for a,b in zip(gold, decisions, strict=True))
    require(len(gold)==score['total'] and hits == score['correct'], 'Counts')
    require(abs(hits/len(gold) - score['accuracy']) < 1e-12,'Accuracy')
    f1s = []
    for i,name in enumerate(labels):
        truth = {k for k,g in enumerate(gold) if g==name}
        guess = {k for k,d in enumerate(decisions) if d==name}
        tp = len(truth & guess)
        p = tp/len(guess) if guess else 0
        r = tp/len(truth) if truth else 0
        f = 2*p*r/(p+r) if p+r else 0
        values = score['per_class'][i]
        require((name,len(truth),len(guess),tp)==tuple(values[k]for k in ('label','support','predicted','correct')), 'Class counts')
        require(max(abs(values[k]-v) for k,v in zip(('precision','recall','f1'),(p,r,f)))<1e-12,'Class metric')
        f1s.append(f)
        require([sum(decisions[k]==label for k in truth) for label in labels]==score['confusion'][i],name)
    require(abs(score['macro_f1']-sum(f1s)/len(labels))<1e-12, 'Macro-F1')
    return hits


def pos_check(report):
    """Read the XML again. No call to nltk, the application or its taggers."""
    with zipfile.ZipFile(ROOT/'HuRIC_full.zip') as z:
        require(z.testzip() is None,'Broken annotation archive')
        parsed={}
        for path in sorted(z.namelist()):
            if not path.endswith('.hrc') or '/en/' not in path:
                continue
            command=ET.fromstring(z.read(path)).find('commands/command')
            parsed[path]=(path.split('/en/')[1].split('/')[0],tuple(
                (token.get('surface').lower(),token.get('pos'))for token in command.find('tokens')),
                tuple(t.get('name')for t in command.findall('semantics/frames/frame')),command.findtext('sentence'))
    require(len(parsed)==656 and len({v[0]for v in parsed.values()})==7, 'HuRIC counts')
    def top(values):
        return max(dict.fromkeys(values),key=Counter(values).get)
    names=['Default','Unigram','Bigram + backoff']
    source={s['path']:s for s in report['samples']}
    require(set(source)==set(parsed),'POS files')
    gold=[]
    out={k:[]for k in names}
    for fold in report['folds']:
        held=fold['held_out_release']
        test={p:s for p,(k,s,*_) in parsed.items() if k==held}
        keys={tuple(word for word,tag in row) for row in test.values()}
        train=[s for k,s,*_ in parsed.values() if k!=held and tuple(w for w,t in s)not in keys]
        one, two = defaultdict(list),defaultdict(list)
        common=top([tag for row in train for _,tag in row])
        for sentence in train:
            prev=None
            for word,tag in sentence:
                one[word].append(tag)
                two[(prev,word)].append(tag)
                prev=tag
        uni={k:top(v) for k,v in one.items()}
        bi={k:top(v) for k,v in two.items()}
        correct=Counter()
        size=0
        for path,tags in test.items():
            saved=source[path]
            prev=None
            for idx,(word,tag) in enumerate(tags):
                require(saved['tokens'][idx]==word and saved['gold'][idx]==tag,'Gold annotation')
                gold.append(tag)
                backoff=uni.get(word,common)
                prev=bi.get((prev,word),backoff)
                for k,v in zip(names,(common,backoff,prev)):
                    out[k].append(v)
                    require(v==saved['predicted'][k][idx],(path,k,idx,v,saved['predicted'][k][idx]))
                    correct[k]+=v==tag
                size+=1
        require(size==fold['tokens'] and len(train)==fold['train_sentences'],'Fold sizes')
        require(all(correct[k]==fold['models'][k]['correct'] for k in names),'Fold correct counts')
    require(len(gold)==4905, 'POS total')
    return {k: verify_scores(report['models'][k],gold,out[k],sorted(set(gold)))for k in names}, parsed


def verify():
    report=data('results.json')
    run=data('model.json')
    require(verify_extension(ROOT,report['implementation']) and sha(ROOT/'model.json')==report['model'],'Model or code changed')
    require(all(sha(ROOT/k)==v for k,v in report['files'].items()),'Inputs changed')
    with (ROOT/'commands.csv').open(encoding='utf-8-sig',newline='') as f:
        rows=list(csv.DictReader(f))
    labels=run['labels']
    train=[i for i,row in enumerate(rows) if row['split']=='train']
    val=[i for i,row in enumerate(rows) if row['split']=='validation']
    test=[i for i,row in enumerate(rows) if row['split']=='test']
    require((len(train),len(val),len(test))==(75,20,34),'Split')
    require(run['fitting_rows']==train and run['validation_rows']==val,'Development indices')
    freq=Counter(rows[i]['expected'] for i in train)
    winner=max(labels,key=freq.get)
    require(winner==run['majority'] and all(freq[k]==15 for k in labels), 'Baseline tie')
    def tokens(text):
        return re.findall(r"[a-z]+(?:'[a-z]+)?",text.lower().replace('’',"'"))
    def terms(text,n):
        words=tokens(text)
        return words if n==1 else [' '.join(pair)for pair in zip(words,words[1:])]
    scores={}
    for name,d in report['comparisons'].items():
        ids=val if name=='validation' else test
        actual=[rows[i]['expected'] for i in ids]
        require([(v['index'],v['text'],v['expected'])for v in d['records']]==[(i,rows[i]['text'],rows[i]['expected'])for i in ids], 'Case order')
        for model,summary in d['scores'].items():
            if model=='Majority':
                pred=[winner]*len(ids)
            elif model=='Rules':
                pred=[v['predictions'][model] for v in d['records']]
            else:
                params=run['models'][model]
                require(len(params['history'])==180 and min(params['history'],key=lambda h:h['validation'])['epoch']==params['epoch'],model+' checkpoint')
                n,use_idf=data('protocol.json')['factors'][model]
                df=Counter(term for i in train for term in set(terms(rows[i]['text'],n)))
                vocab=sorted(df)
                require(vocab==params['spec']['vocabulary'] and dict(df)==params['spec']['df'],model+' training vocabulary')
                pred=[]
                for i in ids:
                    raw=terms(rows[i]['text'],n)
                    components=[params['bias'].copy()]
                    for term in raw:
                        if term not in df:
                            continue
                        col=vocab.index(term)
                        value=math.log10(len(train)/df[term])/len(raw) if use_idf else 1
                        components.append([weights[col]*value for weights in params['weight']])
                    totals=[math.fsum(group)for group in zip(*components)]
                    pred.append(labels[totals.index(max(totals))])
            require([r['predictions'][model]for r in d['records']]==pred, 'Prediction '+model)
            scores[name+' '+model]=verify_scores(summary,actual,pred,labels)
    require(run['selected']==min(run['models'],key=lambda key:run['models'][key]['validation_loss']),'Selection')
    pos,xml=pos_check(report['pos'])
    challenge=report['challenge']
    with (ROOT/'robot_corpus.csv').open(encoding='utf-8-sig',newline='')as f:
        seen={tuple(tokens(x['text']))for x in rows+list(csv.DictReader(f))}
    permitted=set(data('protocol.json')['source_challenge']['unsupported_only'])
    picked={p:f[0]for p,(_,_,f,s) in xml.items()if len(f)==1 and f[0]in permitted and tuple(tokens(s))not in seen}
    require(picked=={r['path']:r['original_frame']for r in challenge['cases']},'Frame-set selection')
    return dict(scored=scores, pos=pos, token_decisions=3*report['pos']['tokens'],
                independent_frame_rows=len(picked), model_sha256=sha(ROOT/'model.json'),
                source_sha256=sha(ROOT/'main.py'), status='pass')


if __name__=='__main__':
    print(json.dumps(verify(),indent=2))
