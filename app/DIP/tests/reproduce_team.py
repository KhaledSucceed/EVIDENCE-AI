"""Optional engineering replication of the team's offline paths, outside the course models.
Run from Review using Python 3.11 and the packages in DIP/paired/README.md.
python -I -B app/DIP/tests/reproduce_team.py --source TEAM_SOURCE --sample TEAM_ZIP
Only local inputs. No downloads, saved models, rover, camera or steering modules are used.
The two separate segmentation fits are the team's existing implementation.
"""
import argparse,sys,json,os,io,re,base64,csv,hashlib,tempfile,zipfile,contextlib
from pathlib import Path
HERE=Path(__file__).resolve().parents[1]
def check(ok,description):
    if not ok:raise ValueError(description)
def digest(content):return hashlib.sha256(content).hexdigest()

def replay(source,sample,work):
    ref=json.loads((HERE/'paired/team.json').read_bytes())
    check(ref['revision']=='14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c','Unexpected revision')
    check(digest(sample.read_bytes())==ref['archive'],'Unexpected dataset')
    files={'common.py','m1_simulator.py','m2_water_type.py','m3_contrast.py','m4_denoise_dehaze.py',
           'm5_edges_lines.py','m6_segmentation.py','m7_freq_compress.py','main.py'}
    check(set(ref['sources'])==files,'Incorrect source inventory')
    for name in sorted(files):
        src=(source/name).read_bytes().replace(b'\r\n',b'\n')
        check(digest(src)==ref['sources'][name],'Wrong source revision for '+name)
        (work/name).write_bytes(src)
    os.environ.update(LOKY_MAX_CPU_COUNT='2',OMP_NUM_THREADS='1',OPENBLAS_NUM_THREADS='1',
                      MKL_NUM_THREADS='1',NUMEXPR_MAX_THREADS='1',MPLCONFIGDIR=str(work/'plot'))
    sys.path.insert(0,str(work))
    import cv2 as cv,numpy as np
    import common,main,m2_water_type as water,m5_edges_lines as edge,m6_segmentation as seg
    cv.setNumThreads(1)
    check(all(Path(m.__file__).resolve().parent==work for m in (common,main,water,edge,seg)),'Wrong import')
    check(not {'rover','m8_steering'}.intersection(sys.modules),'Unexpected module')
    root=work/'data/sample'
    for name in ['masks','images']:(root/name).mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(sample) as z:
        part=z.read('sample/ground_truth.csv')
        (root/'ground_truth.csv').write_bytes(part)
        gt=common.ground_truth()
        train=[q for q in common.read_csv('ground_truth.csv')if q['split']=='train'and q['valid']=='1']
        test=list(csv.DictReader(z.read('sample/test_set_index.csv').decode('utf-8-sig').splitlines()))
        chosen={q['stem']for k in (50,60)for q in common.pick_evenly(train,k)}
        hold={q['stem']for q in test}
        check(len(train)==191 and len(hold)==60 and len(test)==900 and not chosen.intersection(hold),'Split mismatch')
        check(all(gt[t]['split']=='test'and gt[t]['valid']=='1'for t in hold),'Invalid holdout')
        def image_bytes(stem):return z.read('sample/images/'+stem+'.jpg')
        check({digest(image_bytes(q['stem']))for q in train}.isdisjoint(digest(image_bytes(t))for t in hold),'Image overlap')
        for stem in sorted(chosen):
            check(re.fullmatch(r'[0-9]+[.][0-9]+',stem),'Bad file name')
            (root/'images'/(stem+'.jpg')).write_bytes(image_bytes(stem))
            (root/'masks'/(stem+'.png')).write_bytes(z.read('sample/masks/'+stem+'.png'))
        # Only the training photographs and masks exist under the source's data directory at fit time.
        water.train()
        seg.train_segmenter('raw')
        seg.train_segmenter('restored')
        check(seg.segmenters['raw'] is not seg.segmenters['restored'],'These must be separate fits')
        def decode(buf,mode):return cv.imdecode(np.frombuffer(buf,dtype=np.uint8),mode)
        def close(x,y):return x==y if x is None or y is None else abs(float(x)-float(y))<1.e-5
        checked=0
        for i,(q,rec)in enumerate(zip(test,ref['rows'],strict=True)):
            im=decode(z.read('sample/test_set/'+q['file']),cv.IMREAD_COLOR)
            out=main.restore(im)[0]
            check((i,im.shape)==(rec['id'],(360,640,3)),f'Geometry {i}')
            check(edge.detect_pipe(im) is None and int(np.count_nonzero(edge.edges(im)))==rec['edge_pixels'],f'M5 {i}')
            raw,ma=seg.detect_pipe_ml(im,'raw')
            restored,mb=seg.detect_pipe_ml(out,'restored')
            truth=decode(z.read('sample/masks/'+q['stem']+'.png'),cv.IMREAD_GRAYSCALE)
            bottom=float(gt[q['stem']]['x_bottom'])
            for name,pred in [('raw',raw),('restored',restored)]:
                expected=rec[name]
                for k in ('mid','x'):
                    check(close(None if pred is None else pred[k],expected[k]),f'{i}: {name} {k}')
                mid=bool(seg.on_pipe(pred,truth))
                low=bool(pred is not None and abs(pred['x']-bottom)<main.SUCCESS_PX)
                check((mid,low,mid and low)==tuple(expected[k]for k in ('middle','bottom','both')),f'Check {i}')
            checked+=1
            if checked%100==0:print(checked,'of',len(test),flush=True)
    print('Verified all team cases, both offline fits and all recorded coordinates. No motion output.')

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--source',type=Path,required=True)
    cli.add_argument('--sample',type=Path,required=True)
    args=cli.parse_args()
    with tempfile.TemporaryDirectory(prefix='cse281-replay-')as tmp:
        replay(args.source.resolve(),args.sample.resolve(),Path(tmp).resolve())
