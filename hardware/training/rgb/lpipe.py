"""Download individually verifiable source RGB/mask pairs from the pinned Lpipe revision."""
import concurrent.futures as cf,threading,random
from acquire import URL,DATA,REV,hashlib,requests,time,json,Path,digest
local=threading.local()
def get(f):
    name=f['rfilename']
    p=DATA/name
    assert name.startswith(('dutos/images/img_','dutos/masks/mask_')) and '..' not in name
    key=f['lfs']['sha256']
    if p.is_file() and digest(p,'sha256')==key:return True
    if not hasattr(local,'s'):local.s=requests.Session()
    for i in range(6):
        try:
            q=local.s.get(f'{URL}/resolve/{REV}/{name}',timeout=(16,45))
            if q.status_code==429:
                time.sleep(max(int(q.headers.get('Retry-After',60)),30));continue
            if q.status_code==200 and hashlib.sha256(q.content).hexdigest()==key:
                p.write_bytes(q.content)
                return True
        except requests.RequestException:pass
        time.sleep(2**i+random.random())
    print('Missing',name,flush=True)
    return False
if __name__=='__main__':
    meta=DATA/'lpipe-meta.json'
    if not meta.exists():
        r=requests.get(URL.replace('.co/datasets/','.co/api/datasets/')+'/revision/'+REV+'?blobs=true',timeout=45)
        r.raise_for_status();meta.write_text(json.dumps(r.json()['siblings']))
    pairs=[]
    for sub in ('images','masks'):
        (DATA/'dutos'/sub).mkdir(exist_ok=True,parents=True)
        pairs.append(sorted([f for f in json.loads(meta.read_text()) if f['rfilename'].startswith('dutos/'+sub+'/')],key=lambda f:int(Path(f['rfilename']).stem.split('_')[1])))
    assert len(pairs[0])==len(pairs[1])==716
    with cf.ThreadPoolExecutor(6) as pool:
        flags=[]
        for i,x in enumerate(pool.map(get,[f for a in zip(*pairs) for f in a]),1):
            flags.append(x)
            if i%100==0:print(i, sum(flags), flush=True)
        print('Verified',sum(flags),'of',len(flags))
        if not all(flags):raise SystemExit(1)
