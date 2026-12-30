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

CP55_NLP='d3d605d4a1203b4936c205df0a90abf3d72e619cba43caa554f7572ccacf52e9'
LIVE={'NLP':'753150b8a67048204d6183511b6e2301169acef02694f0d98444957740b2fa8a','DIP':'5118783708376a76bf90543b1576232a1ea271cd1f4dd9d7b31642b416faaa4d'}
CP50={'NLP':'f484f407e9b27dd198b86599a1d372ee9d708d6e869b70f22daf9725c37c4eea','DIP':'a56b5052f9078ccf39b93f9f711ba8ac61743259feba915204555a1b1cc1e92c'}
PREVIOUS={'NLP':'e6e3fd8e3ba3a0fbefef88be0555fae8bd21c6a289e5118c794b590f66a6fcfd','DIP':'038e27df7114d49c3fbbf92a881c73006cdfe95bc151c5a6703bd1e6b5659f0d'}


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


def check_insertion(course):
    """Verify today's live source AND recover the historical source by excluding the recorded additions."""
    buf=(ROOT/'app'/course/'main.py').read_bytes()
    require(hashlib.sha256(buf).hexdigest()==LIVE[course],course+' live source')
    if course=='NLP':
        # Verify both the full read-back source above and the archived pre-extension path.
        prefix,added,extra=buf.partition(b'# CP57 ')
        main_block,entry,rest=extra.partition(b"if __name__ == '__main__':\n")
        head,context,dispatch=rest.partition(b"        if sys.argv[1:2]==['readback']")
        _,switch,tail=dispatch.partition(b"        else:main_with_transformer()\n")
        require(added and entry and context and switch and main_block,'Read-back source boundary')
        buf=prefix+entry+head+b'        main_with_transformer()\n'+tail
        require(hashlib.sha256(buf).hexdigest()==CP55_NLP,'Pre-extension program changed')
    buf=cp50_source(buf,course)
    marker={'NLP':b'LANGUAGE','DIP':b'PIPEFOLLOW'}[course]
    start,begin,insert=buf.partition(b'# CP50 '+marker+b' BEGIN\n')
    _,end,tail=insert.partition(b'# CP50 '+marker+b' END\n\n\n')
    require(begin and end and hashlib.sha256(start+tail).hexdigest()==PREVIOUS[course],
            course+' prior implementation')


def field_records():
    for course in LIVE:
        check_insertion(course)
    pipe=json.loads((ROOT/'app/DIP/pipe-study.json').read_bytes())
    lang=json.loads((ROOT/'app/NLP/language-study.json').read_bytes())
    require(pipe['source']==CP50['DIP'] and lang['implementation']==CP50['NLP'],'Study sources')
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
    saved=json.loads((ROOT/'app/NLP/steering/evaluation.json').read_bytes())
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
        spec=importlib.util.spec_from_file_location('verified_'+course,ROOT/'app'/course/'main.py')
        module=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        return module
    n=load('NLP')
    current=n.discussion_study()
    stored=json.loads((ROOT/'app/NLP/language-study.json').read_bytes())
    require(stored.pop('policy')==n.discussion_policy(),'Shared pattern table')
    for key,row in stored.pop('examples').items():
        require(any(r['id']==key and r['text']==row['text'] and r['expected']==row['expected']
                    for r in n.transformer_rows(row['task'],row['split'])),'Example source')
    require(current.pop('implementation')==LIVE['NLP'] and stored.pop('implementation')==CP50['NLP'],
            'Active and previous field sources')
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
    replay_cp51(n,d)
    # Small worked examples on the presentation route, outside the 900 cases.
    for noise in (0,255):
        image=d.np.full((9,9,3),96,dtype=d.np.uint8)
        image[:,4:]=160
        image[4,4]=noise
        clean=d.enhance(image,'Median')
        blur=d.cv2.GaussianBlur(clean,(5,5),0)
        require(clean[4,:,0].tolist()==[96]*4+[160]*5 and
                blur[4,:,0].tolist()==[96,96,100,116,140,156,160,160,160] and
                d.pipe_prefilter(image)[4,:,0].tolist()==[96,96,94,86,170,162,160,160,160],
                'Presentation median and unsharp masking')
    # Only the first coefficient of a constant block can be nonzero.
    for gray,dc,stored,restored in [(128,0,0,128),(132,32,2,132),(133,40,2,132)]:
        coeff=d.cv2.dct(d.np.full((8,8),gray-128,dtype=d.np.float32))
        quant=d.np.round(coeff/16)
        require(coeff[0,0]==dc and d.np.count_nonzero(coeff)==int(dc!=0) and
                quant[0,0]==stored and d.np.all(d.cv2.idct(quant*16)+128==restored),
                'Constant 8 x 8 block at quality 50')
    print('Presentation   Two median inputs and three constant blocks reproduced.')
    stored=json.loads((ROOT/'app/DIP/pipe-study.json').read_bytes())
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
    root=ROOT/'app/NLP'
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
    require(Counter(t['split'] for t in csv_rows('app/NLP/steering/turns.csv'))==
            {'train':168,'validation':56,'test':56},'Ground study splits')
    bank=ROOT/'review/transformer'
    meta=json.loads((bank/'index.json').read_bytes())
    require(meta['motor_output'] is False and meta['source']==report['implementation'] and
            hash_file(bank/'index.json') in (ROOT/'app/Studio/dive/inside/scene/replay-bank.mjs').read_text('utf8'),'Replay bank')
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
        subprocess.run([sys.executable,'-I','-B','-X','utf8',ROOT/'app/NLP/main.py','--test-encoders',dest],
                       cwd=ROOT,check=True,capture_output=True,timeout=120)
        saved=json.loads((ROOT/'app/NLP/steering/evaluation.json').read_bytes())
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

def cp51_records():
    """Check each pair, each image outcome and every selected epoch from public data."""
    def data(p):
        return json.loads((ROOT/p).read_bytes())
    def sha(p):
        return hashlib.sha256((ROOT/p).read_bytes()).hexdigest()
    report=data('app/NLP/negation/evaluation.json')
    require(report['challenge']==sha('app/NLP/negation/challenge.csv') and
            report['lock']==sha('app/NLP/negation/protocol.json'),'Negation data pins')
    plan=data('app/NLP/negation/protocol.json')
    require(all(sha('app/NLP/negation/'+k+'.csv')==v for k,v in plan['files'].items()),'Development data')
    require(report['models']==data('app/NLP/negation/models.json')['sha256'] and
            len(report['models'])==6 and not report['motor_output'],'Experiment registry')
    for name,h in report['models'].items():
        require(h==sha('app/NLP/negation/'+name),name)
        m=data('app/NLP/negation/'+name)
        ranked=[(r['validation_loss'],r['epoch'],i)
                for i,run in enumerate(m['runs']) for r in run['history']]
        require(min(ranked)==(m['validation_loss'],m['epoch'],m['run']) and
                len(ranked)==600 and m['test_rows_used_for_fitting_or_selection']==0 and
                not set(m['fitting']).intersection(m['selection']),name+' selection')
        require(not any('-' in k and k[:2] in ('MC','SC') for k in m['fitting']+m['selection']),
                name+' challenge isolation')
    for task,expected in [('mission',(8,22,14,26)),('steering',(9,22,12,42))]:
        study=report[task]
        seen=study['challenge']['cases']
        require(len(seen)==48 and len({r['pair'] for r in seen})==24,'Challenge size')
        for arm,score in study['challenge']['scores'].items():
            hits=[r['raw'][arm]==r['expected'] for r in seen]
            counts=score['pairs']['all']
            require((counts['affirmative'],counts['negative'],counts['both'])==
                    (sum(hits[::2]),sum(hits[1::2]),sum(l and r for l,r in zip(hits[::2],hits[1::2]))),
                    task+' '+arm+' counts')
        challenge=study['challenge']['scores']
        require((challenge['archived']['pairs']['all']['negative'],
                 challenge['paired_encoder']['pairs']['all']['negative'],
                 challenge['paired_encoder']['pairs']['all']['both'],
                 study['regression']['scores']['paired_encoder']['correct'])==expected,task+' raw labels')
    study=data('app/DIP/pipe-recovery.json')
    base=data('app/DIP/pipe-study.json')['records']
    require(sha('app/DIP/pipe-study.json')==study['parent'] and not study['motor_output'],'Image study source')
    require(Counter(r['group'] for r in study['records'])=={g:15 for g in range(1,61)},'60 groups')
    hold_counts=Counter()
    def check_measurement(r):
        return ('held' if r['x'] is None else 'both' if r['middle'] and r['bottom'] else
                'middle_only' if r['middle'] else 'bottom_only' if r['bottom'] else 'neither')
    for i,(old,r) in enumerate(zip(base,study['records'],strict=True)):
        before=old['filtered']
        require(r['id']==i==old['id'] and r['prior']==before['reason'],'Row alignment')
        require((r['x'] is None)==(r['mid'] is None)==(r['source']=='held') and
                (r['x'] is not None or not (r['bottom'] or r['middle'])),'No invented position')
        if before['x'] is not None:
            require(r['source']=='original' and not r['attempts'] and
                    all(r[k]==before[k] for k in ('x','mid','reason','middle','bottom')),'Original reading')
            continue
        hold_counts[check_measurement(r)]+=1
        require(1<=len(r['attempts'])<=2 and r['attempts'][-1]['reason']==r['reason'],'Pass provenance')
        for step,a in enumerate(r['attempts']):
            for levels in a['rows']:
                require(len(levels)<=study['steps'][step][-1],'Level count')
                for start,iterations,t,n1,n2,u1,u2,next_t in levels:
                    require(1<=iterations<=256 and n1>0 and n2>0 and n1+n2<=640 and
                            abs((u1+u2)/2-next_t)<0.000012 and abs(t-next_t)<0.01002,'Threshold update')
        if r['x'] is not None:
            bounds=r['attempts'][-1]['bounds']
            require(r['source']=='pass'+str(len(r['attempts'])) and
                    all(0<lo<=hi<639 for lo,hi in bounds) and
                    [sum(a)/2 for a in bounds]==[r['mid'],r['x']],'Unclipped crossing')
    require(hold_counts==dict(both=285,middle_only=111,bottom_only=15,neither=47,held=65),'523 outcomes')
    for key,rows in [('before',[v['filtered'] for v in base]),('after',study['records']),
                     ('prior_holds',[v for v in study['records'] if v['source']!='original'])]:
        totals=Counter(check_measurement(r) for r in rows)
        totals.update(total=len(rows),readings=len(rows)-totals['held'],
                      middle=sum(r['middle'] for r in rows),bottom=sum(r['bottom'] for r in rows))
        require(totals==study[key],key+' counts')
    colours=data('app/DIP/water-study.json')
    require(colours['parent']==study['parent'] and colours['references']==sha('app/DIP/water-colours.json') and
            len(colours['records'])==900 and not colours['motor_output'],'Colour reference data')
    require(all(r['id']==i and r['match']==(r['closest']==base[i]['water'])
                for i,r in enumerate(colours['records'])) and
            sum(r['match'] for r in colours['records'])==colours['matches']==678,'Water comparisons')
    print('CP51     96 challenge texts, six fitted models, 377 unchanged readings and 523 reviewed holds.')


def replay_cp51(n,d):
    require(n.negation_evaluation()==json.loads((ROOT/'app/NLP/negation/evaluation.json').read_bytes()),
            'Recompute all raw comparisons, confusion matrices and unseen pairs')
    for task in ('mission','steering'):
        examples=n.challenge_sets()[task]
        models=n.negation_models(task)
        for row in examples:
            r=n.negation_trace(row['text'],task,models)
            require(not r['motor_output'] and not r['human_confirmed'] and
                    (row['form']!='negative' or not r['review']['advisory']),'Simulation safety')
    r=n.negation_trace('Do not suggest a navigation action now')
    require(r['raw']['archived']['label']=='navigate' and r['raw']['paired_encoder']['label']=='reject',
            'Known negation probe before policy')
    for centers,reason in [((), 'held'),((0,), 'held'),((639,), 'held'),
                           ((190,450),'held'),((320,),'original')]:
        im=d.np.full((360,640,3),175,d.np.uint8)
        for c in centers:im[:,max(0,c-25):min(640,c+26)]=6
        r=d.pipe_recovery(im)
        require(r['recovery']['source']==reason and not r['motor_output'],'Synthetic dark strips')
    require(d.darker_levels(d.np.ones(640),3)[0] is None,'Flat row')
    study=json.loads((ROOT/'app/DIP/water-study.json').read_bytes())
    refs=d.water_colours()
    for record in study['records']:
        answer=d.compare_colours(record['rgb'],refs)
        require(all(record[k]==answer[k] for k in ['closest','reference_level']),'RGB comparison')
    require(d.average_rgb(d.np.array([[[1,2,3]]],dtype=d.np.uint8))==[3,2,1],'BGR to RGB order')
    print('CSE281   900 colour comparisons reproduced from anonymous mean RGB values.')
    print('CP51     Raw scores reproduced, veto isolated, synthetic holds and centre tested.')


def verify():
    count=0
    for line in (ROOT/'SHA256SUMS').read_text('utf8').splitlines():
        expected,sep,name=line.partition('  ')
        path=ROOT/name
        require(sep and path.resolve().is_relative_to(ROOT) and not path.is_symlink(),name)
        with path.open('rb')as f:require(hashlib.file_digest(f,'sha256').hexdigest()==expected,name+' is missing or changed')
        count+=1
    require(count>=30,'Incomplete list')
    print(count,'local review files match SHA256SUMS.')
    with (ROOT/'app/NN/sensor_readings_4.csv').open(encoding='ascii',newline='')as f:obs=list(csv.reader(f))
    require(len(obs)==5456 and obs[5064]==['0.900','0.692','1.573','1.375','Sharp-Right-Turn'],'Sensor example')
    result=json.loads((ROOT/'app/NN/results.json').read_bytes())['selected']
    matrix=result['confusion']
    require(sum(map(sum,matrix))==1092 and sum(row[i] for i,row in enumerate(matrix))==1071,'Test predictions')
    print('AIE231   5,456 readings. Matrix has 1,071 matches and 21 errors.')
    requests=csv_rows('app/NLP/commands.csv')
    require(Counter(x['split']for x in requests)=={'train':75,'validation':20,'test':34},'Request counts')
    errors=csv_rows('app/NLP/errors.csv')
    require(len(errors)==6 and all(x['Text']==requests[int(x['Authored row'])]['text'] and
        x['Expected']==x['Rules']=='reject' and x['BoW']!='reject'for x in errors),'Misses')
    print('AIE241   129 authored requests, six held-out classifier misses, all refused by the rule.')
    stages=csv_rows('app/DIP/stages.csv')
    directions=Counter()
    for i,row in enumerate(stages):
        require(int(row['case'])==i,'Study order')
        directions[tuple(float(row['both '+k])>float(row['input '+k]) for k in ('PSNR dB','SSIM'))]+=1
    require(len(stages)==600 and directions[True,True]==472 and directions[False,False]==45,'Stage results')
    print('CSE281   600 stored comparisons, 472 joint gains and 45 joint losses. No paired images opened.')

    encoders()
    field_records()
    cp51_records()

def run(course,*args):
    p=subprocess.run([sys.executable,'-I','-B','-X','utf8',ROOT/'app'/course/'main.py',*args],cwd=ROOT,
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
