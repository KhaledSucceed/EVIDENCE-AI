"""Fetch only the two research archives. Never execute content from a dataset."""
import hashlib,json,time,sys,zipfile,requests,os
from pathlib import Path
ROOT=Path(__file__).resolve().parent
DATA=ROOT/"datasets"
DATA.mkdir(exist_ok=True)
REV='e099d1ac29efe35e63459b8131b068c3903717fd'
URL='https://huggingface.co/datasets/EduardoLawson1/Lpipe'
def digest(path,alg):
    with path.open('rb') as f:return hashlib.file_digest(f,alg).hexdigest()
def obtain(name,urls,alg,expected,size):
    dest=DATA/name
    part=dest.with_suffix('.part')
    if not dest.exists():
        for i in range(6):
            start=part.stat().st_size if part.exists() else 0
            if start==size:break
            try:
                with requests.get(urls[i%len(urls)],headers={'Range':f'bytes={start}-'} if start else {},stream=True,timeout=(18,65)) as r:
                    r.raise_for_status()
                    if r.status_code==206 and not r.headers.get('Content-Range','').startswith(f'bytes {start}-'):raise ValueError('offset')
                    with part.open('ab' if r.status_code==206 else 'wb') as f:
                        for item in r.iter_content(262144):
                            f.write(item)
                            if f.tell()%(32*1024*1024)==0:print(name,f.tell(),size,flush=True)
            except Exception as e:
                print(type(e).__name__,str(e).split('?')[0][:120],flush=True);time.sleep(2+i)
        if not part.exists() or part.stat().st_size!=size or digest(part,alg)!=expected:raise ValueError('Archive size or checksum failure. Partial download kept.')
        part.rename(dest)
    if digest(dest,alg)!=expected:raise ValueError('Existing file differs')
    with zipfile.ZipFile(dest) as z:
        print(name,len(z.namelist()),z.namelist()[:7],z.namelist()[-3:],digest(dest,'sha256'),flush=True)
def fetch(target):
    if target=='industrial':
        filename='corrosion-in-industrial-complexes-in-ostrava.zip'
        obtain('industrial.zip',['https://zenodo.org/records/11235637/files/'+filename+'?download=1','https://zenodo.org/api/records/11235637/files/'+filename+'/content'],'md5','e30f1f62eb85018c2faee44909e69a06',384363293)
    elif target=='underwater':
        m=requests.get(URL.replace('.co/datasets/','.co/api/datasets/')+'/tree/'+REV,timeout=45)
        m.raise_for_status()
        spec=next(f for f in m.json() if f['path']=='dataset_full_splits.zip')
        print(spec,flush=True)
        (DATA/'hf-file.json').write_text(json.dumps(spec,indent=2))
        if spec['size']>3000000000:raise ValueError('Review disk budget')
        obtain('underwater.zip',[URL+'/resolve/'+REV+'/'+spec['path']+suffix for suffix in ['?download=true','']],'sha256',spec['lfs']['oid'],spec['size'])
if __name__=='__main__':
    for target in sys.argv[1:] or ['industrial','underwater']:fetch(target)
