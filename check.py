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

LIVE={'NLP':'f484f407e9b27dd198b86599a1d372ee9d708d6e869b70f22daf9725c37c4eea','DIP':'a56b5052f9078ccf39b93f9f711ba8ac61743259feba915204555a1b1cc1e92c'}
PREVIOUS={'NLP':'e6e3fd8e3ba3a0fbefef88be0555fae8bd21c6a289e5118c794b590f66a6fcfd','DIP':'038e27df7114d49c3fbbf92a881c73006cdfe95bc151c5a6703bd1e6b5659f0d'}


def check_insertion(course):
    """Verify today's live source AND recover the historical source by excluding one addition."""
    buf=(ROOT/course/'main.py').read_bytes()
    require(hashlib.sha256(buf).hexdigest()==LIVE[course],course+' live source')
    marker={'NLP':b'LANGUAGE','DIP':b'PIPEFOLLOW'}[course]
    start,begin,insert=buf.partition(b'# CP50 '+marker+b' BEGIN\n')
    _,end,tail=insert.partition(b'# CP50 '+marker+b' END\n\n\n')
    require(begin and end and hashlib.sha256(start+tail).hexdigest()==PREVIOUS[course],
            course+' prior implementation')


def field_records():
    for course in LIVE:
        check_insertion(course)
    pipe=json.loads((ROOT/'DIP/pipe-study.json').read_bytes())
    lang=json.loads((ROOT/'NLP/language-study.json').read_bytes())
    require(pipe['source']==LIVE['DIP'] and lang['implementation']==LIVE['NLP'],'Study sources')
    require(pipe['motor_output'] is lang['motor_output'] is False,'No output')
    require(len(pipe['records'])==900 and pipe['sources']==60 and
            {row['id'] for row in pipe['records']}==set(range(900)),'DIP variants')
    conditions=Counter((r['water'],r['level']) for r in pipe['records'])
    require(conditions=={(water,level):60 for water in ('blue','green','cloudy')
                         for level in ('0.2','0.4','0.6','0.8','1.0')},'DIP conditions')
    for name,mid,bottom,valid in [('raw',315,203,329),('filtered',361,230,377)]:
        rows=[r[name] for r in pipe['records']]
        require((sum(r['middle'] for r in rows),sum(r['bottom'] for r in rows),
                 sum(r['x'] is not None for r in rows))==(mid,bottom,valid),name+' totals')
        require(all((r['x'] is None)==(r['mid'] is None)==(r['reason']!='one_region') and
                    (r['x'] is not None or not (r['bottom'] or r['middle'])) for r in rows),name+' holds')
        expected=Counter(r['reason'] for r in rows)
        expected.update(rows=900,middle=mid,bottom=bottom)
        require(expected==pipe['totals'][name],name+' breakdown')
    print('CSE281   900 variants, 60 source frames. Midpoint passes 315 to 361. Bottom passes 203 to 230.')
    require(all(not v['reading']['motor_output'] for v in pipe['fixtures'].values()),'Probe output')
    require(pipe['fixtures']['two']['original_x']==319.5 and
            pipe['fixtures']['two']['reading']['reason']=='multiple_regions','Earlier midpoint failure')
    saved=json.loads((ROOT/'NLP/steering/evaluation.json').read_bytes())
    for task in ('mission','steering'):
        rows=lang[task]['observations']
        for k,name in [('counts','BoW'),('encoder','Transformer')]:
            require(lang[task]['scores'][k]==saved[task]['test']['scores'][name],task+' scores')
            require(all(r['id']==original['id'] and r[k]==original['predictions'][name] and
                        r['expected']==original['expected'] for r,original in
                        zip(rows,saved[task]['test']['records'],strict=True)),task+' individual labels')
        require(all(not r['decision']['motor_output'] and not r['decision']['human_confirmed'] and
                    (r['decision']['advisory'] is None or r['decision']['matched']==r['decision']['advisory']==r['encoder'])
                    for r in rows),task+' review')
        withheld=[r for r in rows if not r['decision']['advisory']]
        require(all(r in withheld for r in rows if r['expected'] in ('reject','hold')),task+' required holds')
    require(len(lang['practice'])==4 and all(p['pair'][1]['decision']['reason']=='negation'
            and p['omit_not']['words']==['do']+p['pair'][0]['encoder']['words'] for p in lang['practice']),
            'Four practice pairs')
    print('AIE241   Both frozen classifier studies and four unscored practice pairs verified.')


def replay_field():
    import importlib.util,math
    def agree(x,y):
        if type(x)!=type(y):return False
        if type(x) is float:return math.isclose(x,y,rel_tol=0,abs_tol=1e-10)
        if type(x) is dict:return x.keys()==y.keys() and all(agree(x[k],y[k]) for k in y)
        if type(x) is list:return len(x)==len(y) and all(agree(a,b) for a,b in zip(x,y))
        return x==y
    def load(course):
        spec=importlib.util.spec_from_file_location('verified_'+course,ROOT/course/'main.py')
        module=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module
    n=load('NLP')
    current=n.discussion_study()
    stored=json.loads((ROOT/'NLP/language-study.json').read_bytes())
    require(stored.pop('policy')==n.discussion_policy(),'Shared pattern table')
    for key,row in stored.pop('examples').items():
        require(any(r['id']==key and r['text']==row['text'] and r['expected']==row['expected']
                    for r in n.transformer_rows(row['task'],row['split'])),'Example source')
    require(agree(current,stored),'Replayed language study')
    for text,task,reason in [('Improve the picture','mission','agreement'),
        ('Do not suggest a navigation action now','mission','negation'),
        ('Show the restoration results for me','mission','disagreement'),
        ('لف يمين ووقف','steering','compound'),('لف يمين','steering','agreement'),
        ('Go to Mars','mission','unknown'),('Stop','mission','stop')]:
        result=n.discussion_trace(text,task,detail=False)
        require(result['decision']['reason']==reason and not result['motor_output'],'Language example '+text)
    print('AIE241   Reproduced all 90 held-out decisions plus the unscored comparisons.')
    d=load('DIP')
    stored=json.loads((ROOT/'DIP/pipe-study.json').read_bytes())
    for key,fixture in stored['fixtures'].items():
        result,stages=d.pipe_stages(d.pipe_fixture(key),'bright')
        require(agree(result,fixture['reading']) and stages['signed'][0].tolist()==fixture['signed'] and
                d.np.flatnonzero(stages['edges'][0]).tolist()==fixture['edges'],'Synthetic fixture '+key)
    m=d.np.zeros((360,640),d.np.uint8)
    m[180:230,50:80]=255
    m[280:,50:80]=255
    require(d.pipe_measure(m)['reason']=='disconnected','Disconnected region')
    m[180:,0:80]=255
    require(d.pipe_measure(m)['reason']=='clipped_region','Clipped region')
    m[:]=0
    m[:,200:300]=255
    m[225:245,240:255]=0
    require(d.pipe_measure(m)['reason']=='split_region','Split region')
    require(not d.pipe_score(dict(x=100,mid=100),m,125)['bottom'] and
            d.pipe_score(dict(x=100,mid=100),m,124.9)['bottom'],'Strict bottom boundary')
    print('CSE281   Replayed all five synthetic images and checked four measurement boundaries.')


def encoders():
    import gzip
    root=ROOT/'NLP'
    study=root/'steering'
    report=json.loads((study/'evaluation.json').read_bytes())
    def hash_file(file):
        return hashlib.sha256(file.read_bytes()).hexdigest()
    require(report['implementation']==PREVIOUS['NLP'] and report['motor_output'] is False,'Encoder source')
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
        require(fresh['implementation']==LIVE['NLP'] and saved['implementation']==PREVIOUS['NLP'],
                'Current and historical encoder implementations')
        require(close({k:v for k,v in saved.items() if k!='implementation'},
                      {k:v for k,v in fresh.items() if k!='implementation'}),'Recomputed validation and test results')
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
    field_records()

def run(course,*args):
    p=subprocess.run([sys.executable,'-I','-B','-X','utf8',ROOT/course/'main.py',*args],cwd=ROOT,
                     check=True,capture_output=True,encoding='utf8',timeout=120)
    return p.stdout if course=='DIP'else json.loads(p.stdout)

def demos():
    replay()
    replay_field()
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
