"""Make a procedural calibration pipe with no photographs.

Run tools/public_target.py --team DIR with the pinned upstream M1 source.
This illustration is never counted in any measured cohort. The recorded
score table and the two resolution settings remain independent.
"""
from pathlib import Path
from argparse import ArgumentParser
import base64, hashlib, importlib.util, json, sys

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('course', ROOT/'app/DIP/main.py')
dip = importlib.util.module_from_spec(spec)
spec.loader.exec_module(dip)
cv, np = dip.cv2, dip.np
def sha(b):
    return hashlib.sha256(b).hexdigest()
def synthetic():
    # Draw a reference with known geometry, flat colour bands and fine detail.
    y, x = np.mgrid[:360,:640].astype('f')
    z = (y+.5)/360
    noise = np.random.default_rng(59).normal(0, 1.45, z.shape)
    center = 395 - 165*z
    w = 41 + 78*z
    u = (x-center)/w
    pool = np.exp(-((x-224)**2+(y-44)**2)/59000)
    occlusion = 1 - .69*np.exp(-((u-.37)/1.46)**6)
    plate = (53+54*pool+4*np.cos(x*.14+y*.29)+noise)*occlusion
    background = plate[...,None]*[1.15,1.08,.87]
    # Grooves and a narrow specular stripe follow the curvature of the cylinder.
    sh = np.sqrt(np.maximum(0,1-u**2))
    def glow(p,t):
        return np.exp(-((u-p)/t)**2)
    light = .30+.57*sh-.26*u+.5*glow(-.48,.24)+.37*glow(-.54,.07)+.23*glow(.90,.055)
    r = 490*np.log1p(y/196)-sh*(8+z*18)
    stripes = (r+5)%130
    band = (stripes<21)
    rim = ((stripes<2)|((stripes>17)&(stripes<19)))
    seam = np.abs(u+.12)<.011
    metal = ((np.cos(3*r)+np.sin(r*.37))*2 + noise)*.8
    treatment = np.where((u<-.18) & (u>-.32),1,0)
    pigment = np.where(treatment[...,None],[47,146,205],[112,130,127])
    pigment = np.where(band[...,None],[113,116,106],pigment)
    tone = light*(1+rim*.47-.29*seam-.3*((stripes>=21)&(stripes<25))-.29*(stripes>128))
    surface = pigment*tone[...,None]+metal[...,None]
    mat = np.where((np.abs(u)<1+(band*.042))[...,None],surface,background)
    bgr = np.clip(mat,0,255).astype('uint8')
    for h in [67,151,268]:
        # Calibration marks on the reference, outside the measurement area.
        for j in range(10):
            cx = 490 + 9*j
            cv.line(bgr,(cx,h),(cx,h-5-6*(j%5==0)),(167,188,196),1,cv.LINE_AA)
    for j,col in enumerate(((65,88,187),(61,166,200),(95,145,94),(157,107,59),(79,68,56),(179,176,170))):
        cv.rectangle(bgr,(36+22*j,37),(54+22*j,54),col,-1)
    for h in range(286,323,2):
        cv.line(bgr,(40,h),(102,h),(177,172,162),1)
    return bgr

def prepare(team):
    for name, expected in [('m1_simulator.py','76b88d151fca1111fa91fb9c3120eef9ccacb71599c822191c0b5b8e3b15fb17'),
                           ('common.py','d373dcef3f5f7e43c5101b46a9392f182c45d79f00c9c61f70484c68024f06f8')]:
        if sha((team/name).read_bytes().replace(b'\r\n',b'\n'))!=expected and sha((team/name).read_bytes())!=expected:
            raise ValueError('Use the upstream sources at revision 14ec2a3.')
    sys.path.insert(0,str(team.resolve()))
    from m1_simulator import simulate_water
    cfg = json.loads((ROOT/'app/DIP/paired/scores.json').read_bytes())
    raw = synthetic()
    reduce = lambda b: cv.resize(b,(320,180),interpolation=cv.INTER_AREA)
    ref = reduce(raw)
    res = dict(cases=[],caseData=[],target='Synthetic calibration target. Outside the scored experiments.')
    layers = dict(version=cfg['format'],pictures={})
    for i,f,a in [(12,'cloudy',.6),(2,'blue',.6),(7,'green',.6),(0,'blue',.2),(14,'cloudy',1.)]:
        settings = cfg['presets'][f]
        chart = simulate_water(raw,f,a,seed=5900+i)
        jpg = cv.imencode('.jpg',chart,[cv.IMWRITE_JPEG_QUALITY,95])[1]
        b = reduce(cv.imdecode(jpg,cv.IMREAD_COLOR))
        frames, clip = dip.stage_outputs(b,settings)
        scores = {k:dip.quality(ref,val) for k,val in frames.items()}
        trace = dip.pixel_trace(b,frames['point'],frames['both'],settings['filter'],160,90,settings['gain'],settings['offset'])
        frames['ref'] = ref
        files = {k:cv.imencode('.png',v,[cv.IMWRITE_PNG_COMPRESSION,8])[1].tobytes() for k,v in frames.items()}
        res['cases'].append(i)
        res['caseData'].append(dict(id=i,sourceID=0,family=f,severity=str(a),native=[640,360],trace=trace,
            scores=scores,clip=clip,sha={k:sha(v.tobytes()) for k,v in frames.items()},
            png={k:sha(v) for k,v in files.items()},source=sha(jpg.tobytes())))
        files['source']=jpg.tobytes()
        layers['pictures'][str(i)]={k:base64.b64encode(v).decode() for k,v in files.items()}
        print(f, a, scores['input'][1:],scores['both'][1:])
    return (res,layers)

def frequency_and_storage(layers):
    """Use only the displayed cloudy illustration, never an archive photograph."""
    b = base64.b64decode(layers['pictures']['12']['both'])
    frame = cv.imdecode(np.frombuffer(b,np.uint8),cv.IMREAD_COLOR)
    gray = cv.cvtColor(frame,cv.COLOR_BGR2GRAY)
    def show(mat):
        content=cv.imencode('.png',mat,[cv.IMWRITE_PNG_COMPRESSION,7])[1]
        return 'data:image/png;base64,'+base64.b64encode(content).decode()
    views={'Before':show(gray)}
    for mode in ['Ideal LPF','Ideal HPF']:
        views[mode]=show(dip.frequency(gray,mode,cut=.15)[:,:,0])
    trials=dip.compression(frame)
    for trial in trials[1:]:
        q=int(trial['method'].split()[1])
        jpg=cv.imencode('.jpg',frame,[cv.IMWRITE_JPEG_QUALITY,q])[1]
        obs=cv.imdecode(jpg,cv.IMREAD_COLOR)
        if trial['bytes']!=len(jpg) or trial['mse']!=dip.quality(frame,obs)[0]:
            raise ValueError('JPEG check failed')
        trial['img']=show(obs)
    return dict(label='Synthetic cloudy target',frequency=views,original=show(frame),trials=trials)

if __name__=='__main__':
    ap=ArgumentParser(description=__doc__)
    ap.add_argument('--team',type=Path,required=True)
    ap.add_argument('--out',type=Path,help='New folder. By default just check the frozen charts.')
    args=ap.parse_args()
    res, layers=prepare(args.team)
    if args.out:
        args.out.mkdir(parents=True,exist_ok=False)
    for name,item in [('target',res),('target-images',layers),('target-storage',frequency_and_storage(layers))]:
        buf=(json.dumps(item,separators=(',',':'),allow_nan=False)+'\n').encode()
        file=(args.out or ROOT/'app/DIP')/(name+'.json')
        if args.out:
            file.write_bytes(buf)
        elif file.read_bytes()!=buf:
            raise ValueError('Target differs. Check the Python environment.')
        print(name,len(buf),sha(buf))
