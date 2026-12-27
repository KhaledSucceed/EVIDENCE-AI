"""Cross-check semantic color against content-matched detection boxes. Never match by ID alone."""
from pathlib import Path
import zipfile,cv2 as cv,numpy as np,json,collections,hashlib
from scipy.spatial.distance import cdist
from acquire import DATA,ROOT,digest
cv.setNumThreads(1)
def vector(a):return cv.resize(a,(24,24),interpolation=cv.INTER_AREA).ravel()
def iou(x,y):
    lx,ly,rx,ry=x;ax,ay,bx,by=y
    i=max(0,min(rx,bx)-max(lx,ax))*max(0,min(ry,by)-max(ly,ay))
    return i/max(1,(rx-lx)*(ry-ly)+(bx-ax)*(by-ay)-i)
def audit():
    spec=json.loads((DATA/'lpipe-meta.json').read_text())
    files=[r for r in spec if r['rfilename'].startswith('dutos/images/')]
    files.sort(key=lambda x:int(Path(x['rfilename']).stem[4:]))
    good={f['rfilename']:f['lfs']['sha256'] for f in spec if 'lfs' in f}
    q=DATA/'underwater.zip'
    assert digest(q,'sha256')==good['dataset_full_splits.zip']
    images=[];boxes=[];nums=[];colors=collections.Counter();omit=[]
    for info in files:
        name=info['rfilename'];mask=name.replace('images/img','masks/mask').replace('.jpg','.png')
        for n in (name,mask):assert digest(DATA/n,'sha256')==good[n]
        a=cv.imread(str(DATA/name));m=cv.imread(str(DATA/mask))
        if a.shape!=m.shape:
            omit.append(name)
            continue
        images.append(vector(a));nums.append(int(Path(name).stem[4:]))
        current={}
        for c in np.unique(m[::5,::5].reshape(-1,3),axis=0):
            if not c.any():continue
            color=bytes(c[::-1]).hex()
            x,y,w,h=cv.boundingRect(cv.inRange(m,c,c))
            current[color]=(x,y,x+w,y+h);colors[color]+=1
        boxes.append(current)
    labels=[];vectors=[]
    with zipfile.ZipFile(q) as z:
        assert b'0: pipe' in z.read('dataset_full/data.yaml')
        for n in sorted(z.namelist()):
            if not n.endswith('.jpg'):continue
            vectors.append(vector(cv.imdecode(np.frombuffer(z.read(n),np.uint8),1)))
            objects=[]
            for l in z.read(n.replace('images','labels').replace('.jpg','.txt')).splitlines():
                k,x,y,w,h=map(float,l.split())
                assert k==0
                objects.append([(x-w/2)*640,(y-h/2)*640,(x+w/2)*640,(y+h/2)*640])
            labels.append(objects)
    dist=cdist(vectors,images,'cityblock')/len(images[0])
    best=np.argmin(dist,axis=1)
    pairs=[(i,j) for i,j in enumerate(best) if dist[i,j]<3 and np.argmin(dist[:,j])==i]
    support={c:sum(max([iou(boxes[j][c],b) for b in labels[i]] or [0])>.8 for i,j in pairs if c in boxes[j]) for c in colors}
    report=dict(images=len(images),unique_files=len({good[f['rfilename']] for f in files}),box_frames=len(labels),
        matching_rule='Mutual nearest 24x24 RGB thumbnail with mean absolute channel error < 3. Compare union bounds of each color to a class 0 pipe box, IoU > 0.8.',
        pairs=len(pairs),dimension_exclusions=omit,rgb_counts=colors,matching_boxes=support,verified_files=2*len(files)+1)
    print(report,flush=True)
    assert max(support,key=support.get)=='c7fc00' and support['c7fc00']>40
    return report
if __name__=='__main__':
    r=audit()
    (ROOT/'lpipe-audit.json').write_text(json.dumps(r,indent=2))
