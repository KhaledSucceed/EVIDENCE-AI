"""Define splits, remove duplicate conflicts and extract fixed 8 x 8 tile features."""
from vision import *
import zipfile,sys,csv,collections,time
from scipy.spatial.distance import cdist
from skimage.metrics import structural_similarity
DATA=ROOT/'datasets'
def table(file,rows):
    with file.open('w',newline='',encoding='utf8') as f:
        w=csv.DictWriter(f,list(rows[0]));w.writeheader();w.writerows(rows)
def sources(profile):
    if profile=='underwater':
        from audit_lpipe import audit
        evidence=audit()
        assert len(evidence['dimension_exclusions'])==2
        # Scene boundaries from thumbnail review before model fitting. No official session IDs.
        for i in range(1,717):
            a=DATA/f'dutos/images/img_{i:02d}.jpg'
            b=DATA/f'dutos/masks/mask_{i:02d}.png'
            if a.relative_to(DATA).as_posix() in evidence['dimension_exclusions']:continue
            split,block=next((s,k) for k,(end,s) in enumerate([(133,'train'),(231,'val'),(508,'train'),(653,'test'),(716,'train')]) if i<=end)
            m=cv.imread(str(b))
            mask=cv.inRange(m,(0,252,199),(0,252,199))
            yield f'L{i:03}',split,f'visual-block-{block+1}',a.read_bytes(),mask,sha(b.read_bytes())
    elif profile=='industrial':
        with (DATA/'industrial.zip').open('rb') as f:assert hashlib.file_digest(f,'md5').hexdigest()=='e30f1f62eb85018c2faee44909e69a06'
        with zipfile.ZipFile(DATA/'industrial.zip') as z:
            for name in sorted(n for n in z.namelist() if '/images/' in n and n.lower().endswith('.jpg')):
                part=Path(name).parts[-3]
                split={'validation':'val','valid':'val'}.get(part,part)
                assert split in ('train','val','test')
                raw=z.read(name.replace('/images/','/masks/').replace('.jpg','.png'))
                color=cv.imdecode(np.frombuffer(raw,np.uint8),1)
                m=cv.inRange(color,(61,245,61),(61,245,61))
                assert m.shape==(2048,2048) and cv.countNonZero(m)+cv.countNonZero(cv.inRange(color,(0,0,0),(0,0,0)))==m.size,name
                num='O-'+split+'-'+Path(name).stem
                yield num,split,num,z.read(name),m,sha(raw)
    else:raise ValueError(profile)
def classify_tiles(mask):
    q=blocks(cv.resize(mask,(512,512),interpolation=cv.INTER_AREA)).mean(1)/255
    return q,np.where(q>=.2,1,np.where(q<=.01,0,-1))
def conflicts(rows,thumbs):
    a=np.array(thumbs,np.float32)
    ph=np.array([cv.dct(cv.cvtColor(x,cv.COLOR_RGB2GRAY))[:8,:8].ravel()[1:] for x in a])
    ph=ph>np.median(ph,axis=1,keepdims=True)
    d=cdist(ph,ph,'hamming')*63
    flat=a[:,::2,::2].reshape(len(a),-1)
    mae=cdist(flat,flat,'cityblock')/flat.shape[1]
    groups=list(range(len(rows)))
    def find(i):
        while groups[i]!=i:i=groups[i]
        return i
    edges=[]
    for i,j in zip(*np.where(np.triu((d<=6)|(mae<6),1))):
        groups[find(i)]=find(j)
        edges.append(dict(a=rows[i]['id'],b=rows[j]['id'],hamming=round(d[i,j]),mae=round(mae[i,j],3)))
    for i,r in enumerate(rows):
        r['cluster']=int(find(i))
    # Keep the earliest partition in test, validation, training priority. Never shift evaluation data into training.
    priority=['test','val','train']
    for r in rows:
        rank=min(priority.index(b['original_split']) for b in rows if b['cluster']==r['cluster'])
        if priority[rank]!=r['original_split']:r['split']='excluded'
    return edges
def prepare(profile):
    start=time.monotonic()
    d=ROOT/'prepared'/profile;d.mkdir(exist_ok=True,parents=True)
    rows=[];images=[];thumbs=[];truths=[];fractions=[]
    for key,part,group,blob,mask,mask_sha in sources(profile):
        a=decode(blob);assert a.shape[:2]==mask.shape
        img=reduce_rgb(a);images.append(img);thumbs.append(cv.resize(img,(32,32),interpolation=cv.INTER_AREA))
        q,t=classify_tiles(mask)
        rows.append(dict(id=key,original_split=part,split=part,group=group,source_sha256=sha(blob),mask_sha256=mask_sha,
                         negative=int((t==0).sum()),positive=int((t==1).sum()),borderline=int((t==-1).sum())))
        truths.append(t);fractions.append(q)
    assert len(rows)=={'industrial':105,'underwater':714}[profile]
    edges=conflicts(rows,thumbs)
    (d/'duplicates.json').write_text(json.dumps(edges))
    for key in ('group','source_sha256','cluster'):
        by=collections.defaultdict(set)
        for r in rows:
            if r['split']!='excluded':by[r[key]].add(r['split'])
        assert all(len(s)==1 for s in by.values())
    table(d/'manifest.csv',rows)
    print(profile,collections.Counter(r['split'] for r in rows),len(edges),'similarity edges',flush=True)
    features=[];test=[];paired=[]
    for i,(row,img) in enumerate(zip(rows,images)):
        if i%100==0:print(i,round(time.monotonic()-start,1),flush=True)
        features.append(describe(img))
        if row['split']!='test':continue
        test.append(np.stack([describe(planes(img,m)) for m in MODES[1:]]))
        # Use the source as a reference only for controlled, synthetic degradation.
        g=cv.cvtColor(img,cv.COLOR_RGB2GRAY)
        damaged=np.rint(img.astype(float)*.38+73).astype(np.uint8)
        for mode in MODES:
            t=time.perf_counter();after=planes(damaged,mode);ms=(time.perf_counter()-t)*1000
            other=cv.cvtColor(after,cv.COLOR_RGB2GRAY)
            mse=np.mean((g.astype(float)-other)**2)
            paired.append(dict(id=row['id'],mode=mode,mse=mse,psnr=10*np.log10(255**2/mse),ssim=structural_similarity(g,other,data_range=255),processing_ms=ms))
    table(d/'restoration.csv',paired)
    np.savez_compressed(d/'features.npz',raw=features,test=test,y=truths,fraction=fractions)
    print('Prepared',profile,round(time.monotonic()-start,1),flush=True)
if __name__=='__main__':
    for profile in sys.argv[1:]:prepare(profile)
