"""Numerically compare the GitHub Pages calculators with the Python references.
Run python -B tools/verify_browser.py with Node installed. Reads frozen data only.
"""
from pathlib import Path
import json, os, sys, subprocess, tempfile
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from app.NN import main as NN
from app.NLP import main as NLP

def records():
    data=NN.load(NN.HERE/'sensor_readings_4.csv')
    X,y=data
    for i in range(4364,5456):
        yield ['sensor',NN.trace_for(X[i],int(y[i]),i)]
    for raw in [[.890,.692,1.573,1.375],[1,2,3,4],[.1,.1,.1,.1]]:
        yield ['sensor',NN.trace_for(raw)]
    for f in ['validation','test']:
        for row in NLP.read(NLP.RB/(f+'.json')):
            for morph in (False,True):
                expected=NLP.rb_command(row['text'],morph=morph)
                # The separate sentence classifier has its own frozen 36-pair test.
                expected.pop('legacy')
                yield ['command',expected]
    for text in ['حسّن الصورة ومتتبعش الحيطة','Inspect pipe A but do not inspect pipe B',
                 'Inspect it', 'do not inspect this pipe', 'inspect constructor','افحص الماسورة',
                 'Inspect the pipe but do not inspect the pipe', 'What if I inspect pipe B?']:
        for method in NLP.ROLE_MODELS:
            out=NLP.rb_command(text,method=method)
            out.pop('legacy')
            yield ['command',out]
    fixture=NLP.read(NLP.RB/'fixture.json')
    for f in ['questions-validation.json','questions-test.json']:
        for r in NLP.read(NLP.RB/f):
            for method in ['counts','tfidf']:
                yield ['question',NLP.rb_question(r['text'],fixture if r['frame']else None,method),r['frame']]
    for t in ['PSNR case 12','PSNR case 600','Which pipes contained cracks?', 'How many tiles are flagged in this photo?', 'ما دقة الشبكة', 'Case 1 or 2','What filter was used on this photo?', 'Case 22.7','highest tile', 'Which is the filter?']:
        for method in ['counts','tfidf']:
            for on in (False,True):
                yield ['question',NLP.rb_question(t,fixture if on else None,method),on]

if __name__=='__main__':
    with tempfile.TemporaryDirectory()as tmp:
        dest=Path(tmp)/'parity.jsonl'
        with dest.open('w',encoding='utf8')as f:
            for row in records():f.write(json.dumps(row,allow_nan=False,ensure_ascii=False,separators=(',',':'))+'\n')
        subprocess.run(['node','tools/verify_browser.mjs',str(dest)],check=True,cwd=ROOT)
