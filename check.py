"""Local verification of the pre-discussion release. No network, device or training calls."""
from pathlib import Path
from collections import Counter
from tempfile import TemporaryDirectory
import argparse,csv,hashlib,json,subprocess,sys

ROOT=Path(__file__).resolve().parent

def require(test,message):
    if not test:raise ValueError(message)

def csv_rows(name):
    with (ROOT/name).open(encoding='utf-8-sig',newline='')as f:return list(csv.DictReader(f))

def encoders():
    import gzip
    root=ROOT/'NLP'
    study=root/'steering'
    report=json.loads((study/'evaluation.json').read_bytes())
    def hash_file(file):
        return hashlib.sha256(file.read_bytes()).hexdigest()
    require(report['implementation']==hash_file(root/'main.py') and report['motor_output'] is False,'Encoder source')
    pinned=json.loads((study/'models.json').read_bytes())
    require(report['models']==pinned and pinned['test_examples_used']==0,'Selection record')
    require(pinned['schedule']==hash_file(study/'validation-plan.json') and
            pinned['experiments']==hash_file(study/'protocol.json'),'Study plan')
    for f,h in pinned['files'].items():require(hash_file(study/f)==h,f)
    require(Counter(t['split'] for t in csv_rows('NLP/steering/turns.csv'))==
            {'train':168,'validation':56,'test':56},'Ground study splits')
    bank=ROOT/'review/transformer'
    meta=json.loads((bank/'index.json').read_bytes())
    require(meta['motor_output'] is False and meta['source']==report['implementation'] and
            hash_file(bank/'index.json') in (ROOT/'Studio/dive/inside/replay-bank.mjs').read_text('utf8'),'Replay bank')
    for task,total,correct,baseline,examples in [('mission',34,25,28,129),('steering',56,39,51,280)]:
        test=report[task]['test']
        for model,n in [('Transformer',correct),('BoW',baseline)]:
            require(sum(x['predictions'][model]==x['expected'] for x in test['records'])==n and
                    (test['scores'][model]['correct'],len(test['records']))==(n,total),task+' scores')
        require(len(meta['tasks'][task]['rows'])==examples,task+' catalogue')
        print('AIE241  ',task,'| Transformer',str(correct)+'/'+str(total),'| BoW',str(baseline)+'/'+str(total))
    traces={}
    for name,item in meta['archive'].items():
        require(hash_file(bank/name)==item['sha256'],'Replay file '+name)
        traces[name]=json.loads(gzip.decompress((bank/name).read_bytes()))
    for task,items in meta['links'].items():
        for text,(name,num) in items.items():
            r=traces[name][num]
            require(r['motor_output'] is False and r['encoder']['text']==text and
                    r['encoder']['model']==pinned['files'][task+'-encoder.json'],'Recorded trace')
        for split in ('validation','test'):
            for record in report[task][split]['records']:
                name,num=items[record['text']]
                trace=traces[name][num]['encoder']
                require(trace['label']==record['predictions']['Transformer'] and
                    all(abs(a-b)<1e-10 for a,b in zip(trace['probabilities'],record['probabilities'],strict=True)),
                    'Recorded scores '+task+' '+record['id'])
    print('Verified',sum(map(len,traces.values())),'saved examples including unscored probes. No inference or training.')

def replay():
    for option,text,label,proposal in [
            ('--inspect-request','Follow the wall','navigate','navigate'),
            ('--inspect-request','Follow the wall and turn left','navigate',None),
            ('--steer','لف يمين','right','right'),('--steer','لف يمين ووقف','right',None)]:
        r=run('NLP',option,text,'--json')
        require(r['encoder']['label']==label and r['proposed']==proposal and
                not r['human_confirmed'] and not r['motor_output'],'Text review '+label)
    print('AIE241   Two single requests and two withheld compounds. All motor outputs false.')
    with TemporaryDirectory() as d:
        dest=Path(d)/'replay.json'
        subprocess.run([sys.executable,'-I','-B','-X','utf8',ROOT/'NLP/main.py','--test-encoders',dest],
                       cwd=ROOT,check=True,capture_output=True,timeout=120)
        saved=json.loads((ROOT/'NLP/steering/evaluation.json').read_bytes())
        fresh=json.loads(dest.read_bytes())
        def close(x,y):
            if isinstance(x,float):return isinstance(y,float) and abs(x-y)<1e-10
            if isinstance(x,dict):return x.keys()==y.keys() and all(close(x[k],y[k]) for k in x)
            if isinstance(x,list):return len(x)==len(y) and all(close(a,b) for a,b in zip(x,y))
            return type(x) is type(y) and x==y
        require(close(saved,fresh),'Recomputed validation and test results')
        print('AIE241   Saved evaluation reproduced (floating-point tolerance 1e-10).')

def verify():
    count=0
    for line in (ROOT/'SHA256SUMS').read_text('utf8').splitlines():
        expected,sep,name=line.partition('  ')
        path=ROOT/name
        require(sep and path.resolve().is_relative_to(ROOT) and not path.is_symlink(),name)
        with path.open('rb')as f:require(hashlib.file_digest(f,'sha256').hexdigest()==expected,name+' is missing or changed')
        count+=1
    require(count>=30,'Incomplete list')
    print(count,'published files match SHA256SUMS.')
    with (ROOT/'NN/sensor_readings_4.csv').open(encoding='ascii',newline='')as f:obs=list(csv.reader(f))
    require(len(obs)==5456 and obs[5064]==['0.900','0.692','1.573','1.375','Sharp-Right-Turn'],'Sensor example')
    result=json.loads((ROOT/'NN/results.json').read_bytes())['selected']
    matrix=result['confusion']
    require(sum(map(sum,matrix))==1092 and sum(row[i] for i,row in enumerate(matrix))==1071,'Test predictions')
    print('AIE231   5,456 readings. Matrix has 1,071 matches and 21 errors.')
    requests=csv_rows('NLP/commands.csv')
    require(Counter(x['split']for x in requests)=={'train':75,'validation':20,'test':34},'Request counts')
    errors=csv_rows('NLP/errors.csv')
    require(len(errors)==6 and all(x['Text']==requests[int(x['Authored row'])]['text'] and
        x['Expected']==x['Rules']=='reject' and x['BoW']!='reject'for x in errors),'Misses')
    print('AIE241   129 authored requests, six held-out classifier misses, all refused by the rule.')
    stages=csv_rows('DIP/stages.csv')
    directions=Counter()
    for i,row in enumerate(stages):
        require(int(row['case'])==i,'Study order')
        directions[tuple(float(row['both '+k])>float(row['input '+k]) for k in ('PSNR dB','SSIM'))]+=1
    require(len(stages)==600 and directions[True,True]==472 and directions[False,False]==45,'Stage results')
    print('CSE281   600 stored comparisons, 472 joint gains and 45 joint losses. No paired images opened.')

    encoders()

def run(course,*args):
    p=subprocess.run([sys.executable,'-I','-B','-X','utf8',ROOT/course/'main.py',*args],cwd=ROOT,
                     check=True,capture_output=True,encoding='utf8',timeout=120)
    return p.stdout if course=='DIP'else json.loads(p.stdout)

def demos():
    replay()
    baseline=run('NN','--record','5064')
    changed=run('NN','--readings','0.890','0.692','1.573','1.375')
    require(baseline['actual']=='Sharp-Right-Turn'and baseline['predicted']=='Move-Forward' and
        round(baseline['probabilities'][0]*100,2)==72.78 and not baseline['motor_output']and
        max(changed,key=changed.get)=='Sharp-Right-Turn' and round(changed['Sharp-Right-Turn']*100,2)==53.15,'NN demo')
    print('AIE231   90 cm -> Forward 72.78%. 89 cm -> Sharp right 53.15%. Only the first input has a recorded label.')
    for text,label,state,offer in [('Follow the wall','navigate','accepted',True),('Do not restore the image','enhance','rejected',False)]:
        q=run('NLP','--ask',text,'--json')
        require(q['predicted']==label and q['rule']['status']==state and bool(q['proposal'])==offer and
                not q['human_confirmed'] and not q['motor_output'],'NLP demo')
        print('AIE241  ',text,'|',label,'|',state,'| motor_output=false')
    import cv2
    import numpy as np
    with TemporaryDirectory()as tmp:
        src=Path(tmp)/'test.png'
        dest=Path(tmp)/'result.png'
        image=np.zeros((64,96,3),np.uint8)
        image[16:48,24:72]=[36,126,216]
        require(cv2.imwrite(str(src),image),'fixture')
        run('DIP','--image',str(src),'--mode','Mean','--output',str(dest))
        after=cv2.imread(str(dest))
        require(np.array_equal(cv2.imread(str(src)),image) and image.shape==after.shape and
                np.array_equal(after[16,24],[16,56,96]) and not np.array_equal(image,after),'Mean processing')
    print('CSE281   Mean filter on a synthetic software fixture. No PSNR or SSIM claim for this example.')

if __name__=='__main__':
    opt=argparse.ArgumentParser(description=__doc__)
    opt.add_argument('--run',action='store_true',help='Also run each of the three course programs')
    args=opt.parse_args()
    try:
        verify()
        if args.run:demos()
        print('Checks passed.')
    except (ValueError,OSError,subprocess.SubprocessError,ImportError)as e:
        print('Stopped:',e,file=sys.stderr)
        if isinstance(e,subprocess.CalledProcessError):print((e.stderr or '')[-600:],file=sys.stderr)
        raise SystemExit(1)
