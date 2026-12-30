"""CPU-only feature and inference code. Inputs are RGB arrays. No device I/O."""
import numpy as np,cv2 as cv,hashlib,io,json
from pathlib import Path
from PIL import Image,ImageOps
ROOT=Path(__file__).resolve().parent
TASKS={'industrial':'visible corrosion','underwater':'visible pipe','pavement':'visible crack'}
MODES=('raw','fixed','adaptive')
cv.setNumThreads(1)
def sha(blob):return hashlib.sha256(blob).hexdigest()
def decode(blob):
    if not isinstance(blob,bytes) or not 0<len(blob)<=20000000:raise ValueError('Expected an image of at most 20 MB')
    with Image.open(io.BytesIO(blob)) as im:
        if im.format not in ('JPEG','PNG') or min(im.size)<80 or im.width*im.height>12000000 or getattr(im,'n_frames',1)!=1:
            raise ValueError('Use one JPEG or PNG of at least 80 pixels per side, up to 12 MP')
        return np.array(ImageOps.exif_transpose(im).convert('RGB'))
def reduce_rgb(a):
    return cv.resize(a,(512,512),interpolation=cv.INTER_AREA)
def planes(a,mode):
    if mode=='raw':return a.copy()
    ycc=cv.cvtColor(a,cv.COLOR_RGB2YCrCb)
    y=ycc[:,:,0]
    if mode=='fixed':ycc[:,:,0]=cv.equalizeHist(y)
    elif mode=='adaptive':
        lo,hi=np.percentile(y,[2,98])
        if hi-lo<2 or hi-lo>=150:return a.copy()
        # Bound the change in luminance. Smooth the enhanced layer to reduce isolated noise.
        t=cv.GaussianBlur(y,(3,3),.65)
        change=np.clip((t.astype(float)-lo)*255/(hi-lo)-y,-32,32)
        ycc[:,:,0]=np.rint(y+change).clip(0,255).astype(np.uint8)
    else:raise ValueError('Unknown transform')
    return cv.cvtColor(ycc,cv.COLOR_YCrCb2RGB)
def blocks(a):
    return a.reshape(8,64,8,64).transpose(0,2,1,3).reshape(64,-1)
def describe(a):
    if a.shape!=(512,512,3) or a.dtype!=np.uint8:raise ValueError('Expected 512 square RGB')
    g=cv.cvtColor(a,cv.COLOR_RGB2GRAY)
    r,bg,b=cv.split(a.astype(np.float32))
    lab=cv.cvtColor(a,cv.COLOR_RGB2Lab)
    hsv=cv.cvtColor(a,cv.COLOR_RGB2HSV)
    dx=cv.Sobel(g,cv.CV_32F,1,0);dy=cv.Sobel(g,cv.CV_32F,0,1)
    mag=cv.magnitude(dx,dy)
    smooth=cv.GaussianBlur(g,(5,5),1.2)
    cols=[]
    for v in (r,bg,b,r-bg,bg-b,*cv.split(lab),hsv[:,:,1],hsv[:,:,2],mag,cv.absdiff(g,smooth),cv.Laplacian(g,cv.CV_32F),dx*dx-dy*dy,2*dx*dy):
        q=blocks(v).astype(np.float32)
        cols.extend((q.mean(1),q.std(1)))
    for v in (g,lab[:,:,1],lab[:,:,2],mag):
        cols.extend(np.percentile(blocks(v),[10,50,90],axis=1))
    ang=(cv.phase(dx,dy,angleInDegrees=True)%180//22.5).astype(int)%8
    total=blocks(mag).sum(1)+1e-4
    for i in range(8):cols.append(blocks(mag*(ang==i)).sum(1)/total)
    for d in [3,9,19]:
        k=cv.getStructuringElement(cv.MORPH_ELLIPSE,(d,d))
        for op in (cv.MORPH_BLACKHAT,cv.MORPH_TOPHAT):
            v=blocks(cv.morphologyEx(g,op,k))
            cols.extend([v.mean(1),v.std(1)])
    cols.append(blocks(cv.Canny(smooth,45,105)).mean(1)/255)
    return np.column_stack(cols).astype(np.float32)
def sigmoid(z):return 1/(1+np.exp(-np.clip(z,-60,60)))
def forward(m,x,linear=False):
    z=(x.astype(float)-m['mu'])/m['sigma']
    if linear:return sigmoid(z@m['coef']+m['intercept'])
    h=z@m['w1'].T+m['b1']
    h=np.tanh(h) if int(m['tanh']) else np.maximum(h,0)
    return sigmoid((h@m['w2'].T+m['b2']).ravel())
def weights(name):
    folder=ROOT/'models'/name
    meta=json.loads((folder/'results.json').read_text('utf8'))
    blob=(folder/'weights.npz').read_bytes()
    if name!=meta['profile'] or sha(blob)!=meta['sha256']:raise ValueError('Profile or model digest mismatch')
    with np.load(io.BytesIO(blob),allow_pickle=False) as src:m=dict(src)
    if np.any(m['sigma']<=0) or not all(np.isfinite(v).all() for v in m.values()):raise ValueError('Invalid parameters')
    return meta,m
