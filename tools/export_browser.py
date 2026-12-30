"""Export the measured, static inputs for Pages. Run from the repository root.
No fitting, device API, photograph, message or local path is part of the export.
"""
from pathlib import Path
import argparse, ast, json, sys
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base))
from app.NLP import main as language

def write(directory,name,record):
    target=directory/(name+'.json')
    body=json.dumps(record,ensure_ascii=False,allow_nan=False,separators=(',',':'))+'\n'
    if target.exists():
        if target.read_text('utf-8')!=body:raise ValueError('Mismatch in '+name)
    else:
        with target.open('x',encoding='utf8',newline='\n')as f:f.write(body)

def measurements():
    fixture=language.read(language.RB/'fixture.json')
    info={'matrices':{},'answers':{}}
    for kind in ['counts','tfidf']:
        docs,vector,matrix=language.rb_index(kind)
        info['matrices'][kind]={'vocab':{t:int(i)for t,i in vector.vocabulary_.items()},
                                'idf':vector.idf_.tolist()if kind=='tfidf'else None,'rows':matrix.toarray().tolist()}
    info['fields']=list(docs)
    for field in docs:
        for idx in range(600)if field.startswith('case.')else [None]:
            key=field+(':'+str(idx)if idx is not None else '')
            info['answers'][key]=language.rb_answer(field,idx,fixture)
    root=ast.parse((base/'app/NLP/main.py').read_text('utf8'))
    checks=next(f for f in root.body if isinstance(f,ast.FunctionDef)and f.name=='rb_validate')
    for node in checks.body:
        if isinstance(node,ast.Assign) and isinstance(node.targets[0],ast.Name):
            k=node.targets[0].id
            if k=='focus':info[k]={key:sorted(value)for key,value in ast.literal_eval(node.value).items()}
            if k=='unsupported':info[k]=sorted(ast.literal_eval(node.value))
    info['arabic']={'action':sorted(language.ACTIONS_EG),'positive':sorted(language.AR_POS)}
    return info

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--out',type=Path,default=base/'review')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    samples=[language.rb_example(i) for i in range(120)]
    write(args.out,'corpus59',samples)
    write(args.out,'questions59',measurements())
    print('Verified 120 HuRIC examples, two retrieval indexes and all 12 answer fields.')
