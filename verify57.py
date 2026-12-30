"""Independent replays of CP59 public data. No network, no actuator and no writes to checkpoints."""
from pathlib import Path
import tempfile, argparse, json, math, hashlib
import numpy as np
from app.NN import main as nn
from app.NLP import main as lang
ROOT=Path(__file__).resolve().parent
read=lang.read
def examine_nn(replay=False):
    history=read(ROOT/'review/history.json')
    old=history['sources']
    for source in ['NN/results.json','NN/sensor_readings_4.csv']:
        assert lang.digest(ROOT/'app'/source)==old[source]
    X,y=nn.load(nn.HERE/'sensor_readings_4.csv')
    p=nn.predict(X[4364:])
    match=int(sum(p.argmax(axis=1)==y[4364:]))
    assert match==1071 and np.allclose(p.sum(1),1)
    cm=np.zeros((4,4),int)
    np.add.at(cm,(y[4364:],p.argmax(1)),1)
    assert cm.tolist()==nn.R['selected']['confusion']
    np.testing.assert_allclose(X[:3273].mean(0),nn.R['mean'],rtol=1e-8)
    np.testing.assert_allclose(X[:3273].std(0),nn.R['std'],rtol=1e-8)
    case=nn.heldout_trace(5064)
    saved=read(nn.HERE/'record-5064.json')
    for key in ['raw','probabilities','normalized','hidden_activation','output_gradient','dW1','dW2']:
        np.testing.assert_allclose(case[key],saved[key],atol=1e-10)
    assert case['actual']!=case['predicted'] and not case['motor_output']
    assert nn.heldout_trace(4364)['predicted']==nn.heldout_trace(4364)['actual']
    u=history['update']
    new=np.array(u['previous_weights'])-u['lr']*(history['momentum']*np.array(u['previous_velocity'])+u['gradient'])
    assert 0<=u['before']['index']==u['after']['index']<3273
    np.testing.assert_allclose(new,u['weights'],atol=1e-12)
    stats=dict(correct=match,n=len(p),failure=case['predicted'],actual=case['actual'],
              historical_script_matches=old['NN/main.py']==lang.digest(nn.HERE/'main.py'),epochs_rechecked=0)
    if replay:
        # No test rows are passed to fitting. Check every saved end-of-epoch state.
        for rid,run in enumerate(history['runs']):
            batch={}
            def last(s):
                if rid==1 and s['epoch']==1 and s['batch'] in [1,2]:batch[s['batch']]=s
                if s['batch']==s['batches']:
                    snap=run['states'][s['epoch']-1]
                    np.testing.assert_allclose(snap['weights'],s['weights'],atol=2e-12,rtol=1e-11)
            def state(epoch,validation):
                snap=run['states'][epoch-1]
                assert snap['epoch']==epoch and np.isclose(snap['validation']['loss'],validation['loss'],atol=1e-10)
                assert snap['validation']['accuracy']==validation['accuracy']
                stats['epochs_rechecked']+=1
            cfg=nn.train(X[:4364],y[:4364],run['hidden'],run['lr'],len(run['states']),run['l2'],on_batch=last,on_epoch=state)
            assert cfg['epoch']==run['best']
            if rid==1:
                for k,j,h in [('previous_weights',1,'weights'),('weights',2,'weights'),('previous_velocity',1,'gradients'),('gradient',2,'gradients')]:
                    np.testing.assert_allclose(u[k],batch[j][h],atol=2e-12)
                np.testing.assert_allclose(cfg['weights'],nn.R['selected']['weights'],atol=1e-9)
    return stats


def language():
    saved=read(lang.RB/'evaluation.json')
    qa=read(lang.RB/'qa-evaluation.json')
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)
        assert lang.rb_evaluate(lang.RB/'frozen',path/'roles.json')==saved
        assert lang.rb_qa_fit(path/'qa-lock.json')==qa['choice']
        assert lang.rb_qa_evaluate(path/'qa-lock.json',path/'qa.json')==qa
    def interpret(text):
        r=lang.rb_command(text)
        assert not r['motor_output'] and not r['human_confirmed']
        for head in r['passes']['attention']['attention']:
            np.testing.assert_allclose(np.array(head).sum(1),1)
        assert r['passes']['context']['tags']==[x['label'] for x in r['passes']['context']['steps']]
        return r
    one=interpret('Enhance the image but do not follow the wall')
    two=interpret('Do not enhance the image but follow the wall')
    assert sorted(one['units'])==sorted(two['units'])
    for row,expected in [(one,['want','avoid']),(two,['avoid','want'])]:
        assert [a['polarity'] for a in row['actions']]==expected
    eg=interpret('حسّن الصورة ومتتبعش الحيطة')
    assert [a['polarity']for a in eg['actions']]==['want','avoid']
    assert eg['actions'][-1]['action']=='تتبع'
    assert interpret('Inspect pipe A but do not inspect pipe B')['actions'][1]['target']=='pipe b'
    for s in ('Inspect it','Inspect','Inspect pipe A or pipe B','بلاش تحسن اللقطة','Fly to Saturn','Inspect the pipe but do not inspect the pipe'):
        assert interpret(s)['status']=='clarify',s
    for s in ('Which pipes contained cracks?','Were any defects detected during the previous inspection?',
              'What was the SSIM for case 600?','Which tile has the highest score?','What is the battery health?'):
        assert lang.rb_question(s)['answer'] is None,s
    # Independent out-of-study regression. One changed function word matters.
    # Retain this known miss. The interface lets a person narrow the question.
    missed=lang.rb_question('What was PSNR for case 12?')
    assert missed['ranking'][0]['field']=='frame.filter' and missed['answer'] is None
    assert lang.rb_question('PSNR case 12')['key']=='case.psnr:12'
    assert lang.rb_example(43)['passes']['context']['exact']
    assert not lang.rb_example(5)['passes']['context']['exact']
    return dict(roles=saved['runs']['split']['methods']['context']['overall'],qa=qa['choice'],
                decisions=qa['scores'][qa['choice']]['correct'],replay=True)


def review_check():
    """Retrospective diagnostic. Keep the frozen task and its errors untouched.
    Compare exact span records with the UI's later clarification requests.
    This is not a test of operational safety or correct attachment.
    """
    study=read(lang.RB/'evaluation.json')
    rows=study['runs']['split']['methods']['context']['records']
    checked=[]
    for row in rows:
        result=lang.rb_command(row['text'])
        assert result['method']=='context'
        assert result['passes']['context']['at_words']==row['predicted']
        assert result['motor_output'] is False
        checked.append(dict(id=row['id'],exact=row['exact'],form=row['form'],
                            unknown=result['unknown'],clarify=bool(result['questions']),
                            reasons=result['questions']))
    assert sum(x['exact']for x in checked)==78 and len(checked)==84
    def group(exact):
        selected=[c for c in checked if c['exact']==exact]
        return dict(n=len(selected),clarify=sum(x['clarify']for x in selected),
                    unknown=sum(bool(x['unknown'])for x in selected))
    return dict(source=lang.digest(lang.RB/'evaluation.json'),method='split/context',
                scope='Post-test audit of requests for clarification. No reference decision labels.',
                matched=group(True),missed=group(False),records=checked)

def image():
    """Verify the shared score grid. No access to any camera or archive is needed."""
    f=read(lang.RB/'fixture.json')
    r=read(ROOT/'review/seminar.json')['review']
    assert f['digest']==r['digest'] and f['scores']==r['tile']['scores']
    a=np.asarray(f['scores'])
    assert a.shape==(8,8) and np.isfinite(a).all()
    count=int((a>=r['tile']['threshold']).sum())
    y,x=np.unravel_index(a.argmax(),a.shape)
    peak=[int(y+1),int(x+1),float(a.max())]
    assert r['tile']['peak']==peak and r['tile']['flagged']==count==10
    assert 'stages' not in r and r['motor_output'] is False
    return dict(flagged=count,peak=peak,mode='numeric fixture')

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--replay',action='store_true',help='Independently repeat all 380 historical navigation epochs')
    p.add_argument('--only',choices=['nn','language','image'])
    p.add_argument('--readback-audit',type=Path,help='Save a retrospective check of the 84 decisions to a new file')
    ns=p.parse_args()
    if ns.readback_audit:
        log=review_check()
        with ns.readback_audit.open('x',encoding='utf8')as out:json.dump(log,out,ensure_ascii=False,indent=2)
        print({k:v for k,v in log.items()if k!='records'})
        raise SystemExit
    for k,f in [('nn',lambda:examine_nn(ns.replay)),('language',language),('image',image)]:
        if not ns.only or ns.only==k:print(k,json.dumps(f(),ensure_ascii=False),flush=True)
