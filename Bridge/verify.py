"""Verify the numeric timing extract using the retained time observations.
Python 3.11+ standard library. No model, download, camera or hardware access.
"""
import csv
import hashlib
import json
import math
from pathlib import Path
from statistics import median

BASE = Path(__file__).resolve().parent

def check(ok, reason):
    if not ok:
        raise ValueError(reason)

def facts(file):
    with file.open(encoding='ascii', newline='') as fp:
        rows = list(csv.DictReader(fp))
    check(len(rows)==1200, 'Need 1,200 measurements excluding warmup and startup')
    by = {}
    for model in ('atto', 'atto-both'):
        for n in (1, 4):
            group = [r for r in rows if r['model']==model and int(r['threads'])==n]
            key = f'{model} {n}T'
            check(len(group)==300, key)
            expected={(t,s) for t in range(1,5) for s in range(1,76)}
            check({(int(r['round']),int(r['iteration'])) for r in group}==expected, key+' row IDs')
            check(all(int(r['pre_ns'])+int(r['inference_ns'])+int(r['post_ns'])==int(r['end_to_end_ns'])
                      for r in group),key+' clocks')
            check({int(r['flagged_tiles']) for r in group}=={10 if model=='atto' else 11},key+' flags')
            by[key] = {}
            for metric in ('inference','end_to_end'):
                values=sorted(int(r[metric+'_ns']) for r in group)
                check(min(values)>0,key+' nonpositive')
                by[key][metric]=dict(n=len(values),sum_ns=sum(values),
                    mean_ms=sum(values)/len(values)/1e6, median_ms=median(values)/1e6,
                    p95_ms=values[math.ceil(.95*len(values))-1]/1e6)
    return by

if __name__=='__main__':
    raw=BASE/'measured.csv'
    record=json.loads((BASE/'measured.json').read_bytes())
    check(hashlib.sha256(raw.read_bytes()).hexdigest()==record['selection_sha256'],'CSV checksum')
    result=facts(raw)
    check(result==record['timings'],'Measured numbers differ from the summary')
    for name,d in result.items():
        print(f"{name:13}  mean {d['inference']['mean_ms']:7.2f}  p95 {d['inference']['p95_ms']:7.2f}  BGR through flags {d['end_to_end']['mean_ms']:7.2f} ms")
    print('1,200 measured calls checked. One timing frame. These are archived data.')
