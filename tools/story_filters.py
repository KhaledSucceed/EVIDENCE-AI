"""Make the filter pictures for story.html with the project's own operations.

The input is one real underwater photo of cracked concrete: crack0240 from
Underwater_crack, Shuai Teng, Mendeley Data V1, doi 10.17632/g962rbm77b.1,
CC BY 4.0. It is cropped to 16:9 and enlarged to 640 x 360, and it is not in any
of the course's measured cohorts. Slides 5 to 8 apply one filter each to that
same input. The merge runs colour, median and sharpening in turn and draws the
edges on top. That order was never part of a scored experiment.

  python -B tools/story_filters.py --photo ZIP  cut the photo and its crack mask
  python -B tools/story_filters.py              write the pictures and record.json
  python -B tools/story_filters.py --check      compare them with a fresh run
"""
from pathlib import Path
import base64, hashlib, importlib.util, json, sys, zipfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'app/Studio/dive/inside/scene/art/filters'
spec = importlib.util.spec_from_file_location('course', ROOT/'app/DIP/main.py')
dip = importlib.util.module_from_spec(spec)
spec.loader.exec_module(dip)
cv, np = dip.cv2, dip.np
CASE = '0'
ZOOM = (245, 140, 80, 45)  # x, y, width, height of the magnified square
PHOTO, TOP = 'crack0240', 100  # rows 100 to 387 of the 512 x 512 photo
ZIP_SHA = 'bf886359239a2a036e5e3c9e461d05dfcd5fe9b5e721ec97ce324cd0dd5ecc1b'


def sha(b):
    return hashlib.sha256(b).hexdigest()


def unsharp(f):
    """f + k(f - blurred) with k = 0.5, the second half of dip.pipe_prefilter."""
    return cv.addWeighted(f, 1.5, cv.GaussianBlur(f, (5, 5), 0), -0.5, 0)


def edges(f):
    return dip.pipe_stages(f)[1]['edges']


def lossless(path, picture):
    # A quality above 100 asks OpenCV for lossless WebP.
    path.write_bytes(cv.imencode('.webp', picture, [cv.IMWRITE_WEBP_QUALITY, 101])[1].tobytes())


def cut(path):
    raw = Path(path).read_bytes()
    if sha(raw) != ZIP_SHA:
        raise ValueError('This is not the published archive.')
    with zipfile.ZipFile(path) as z:
        read = lambda name, how: cv.imdecode(np.frombuffer(z.read(name), np.uint8), how)[TOP:TOP+288]
        lossless(OUT/'original.webp', cv.resize(read(f'images/{PHOTO}.jpg', cv.IMREAD_COLOR), (640, 360), interpolation=cv.INTER_CUBIC))
        people = cv.resize(read(f'labels/{PHOTO}.png', cv.IMREAD_GRAYSCALE), (640, 360), interpolation=cv.INTER_LINEAR)
        lossless(OUT/'people.webp', cv.cvtColor(np.where(people > 127, 255, 0).astype(np.uint8), cv.COLOR_GRAY2BGR))


def build():
    target = json.loads((ROOT/'app/DIP/target.json').read_bytes())
    saved = json.loads((ROOT/'app/DIP/target-images.json').read_bytes())['pictures'][CASE]
    preset = json.loads((ROOT/'app/DIP/paired/scores.json').read_bytes())['presets']['blue']
    read = lambda b: cv.imdecode(np.frombuffer(base64.b64decode(b), np.uint8), cv.IMREAD_COLOR)
    f = cv.imread(str(OUT/'original.webp'))

    # The same colour step on the saved small input has to give the saved output.
    case = next(c for c in target['caseData'] if str(c['id']) == CASE)
    small = dip.adjust(read(saved['input']), preset['gain'], preset['offset'])
    if sha(small.tobytes()) != case['sha']['point']:
        raise ValueError('The colour step does not reproduce the saved picture.')
    if not np.array_equal(unsharp(dip.enhance(f, 'Median')), dip.pipe_prefilter(f)):
        raise ValueError('The sharpening step does not match pipe_prefilter.')

    colour = dip.adjust(f, preset['gain'], preset['offset'])
    median = dip.enhance(f, 'Median')
    sharp = unsharp(f)
    edge = edges(f)
    two = dip.enhance(colour, 'Median')
    three = dip.pipe_prefilter(colour)
    four = three.copy()
    four[edges(three) > 0] = (214, 240, 150)
    pictures = dict(original=f, colour=colour, median=median, sharpen=sharp,
                    edges=cv.cvtColor(edge, cv.COLOR_GRAY2BGR), merge2=two, merge3=three, merge4=four)

    # Example pixels, all inside the magnified square and away from its rim.
    x0, y0, w, h = ZOOM
    ys, xs = np.mgrid[y0+4:y0+h-4, x0+4:x0+w-4]
    pick = lambda score: tuple(int(a.ravel()[int(np.argmax(score))]) for a in (xs, ys))
    G = f[:, :, 1].astype(int)
    spots = {}
    # Stay clear of 255, where clipping would hide the rule.
    x, y = pick(((colour[ys, xs, 2].astype(int)-f[ys, xs, 2])*(colour[ys, xs].max(-1) < 235)).ravel())
    spots['colour'] = dict(x=x, y=y, before=f[y, x, ::-1].tolist(), after=colour[y, x, ::-1].tolist())
    # One pixel that stands out in an otherwise quiet window.
    quiet = np.array([np.ptp(np.delete(G[b-1:b+2, a-1:a+2].ravel(), 4)) for a, b in zip(xs.ravel(), ys.ravel())])
    x, y = pick(np.abs(median[ys, xs, 1].astype(int)-G[ys, xs]).ravel()-.6*quiet)
    window = G[y-1:y+2, x-1:x+2]
    spots['median'] = dict(x=x, y=y, window=window.tolist(), order=sorted(window.ravel().tolist()), after=int(median[y, x, 1]))
    blur = cv.GaussianBlur(f, (5, 5), 0)
    x, y = pick(np.abs(sharp[ys, xs, 1].astype(int)-G[ys, xs]).ravel())
    spots['sharpen'] = dict(x=x, y=y, before=int(G[y, x]), blurred=int(blur[y, x, 1]), after=int(sharp[y, x, 1]))
    smooth = cv.GaussianBlur(cv.cvtColor(f, cv.COLOR_BGR2GRAY), (5, 5), 1.4)
    gx, gy = (cv.Sobel(smooth, cv.CV_16S, *d, borderType=cv.BORDER_REPLICATE).astype(int) for d in ((1, 0), (0, 1)))
    x, y = pick(((abs(gx)+abs(gy))*(edge > 0))[ys, xs].ravel())
    spots['edges'] = dict(x=x, y=y, gx=int(gx[y, x]), gy=int(gy[y, x]), sum=int(abs(gx[y, x])+abs(gy[y, x])), low=49, high=98)
    record = dict(source='crack0240, Underwater_crack, Shuai Teng, doi 10.17632/g962rbm77b.1, CC BY 4.0. Rows 100 to 387, enlarged to 640 x 360.',
                  role='Demonstration. Outside every scored course experiment.', preset='blue',
                  zoom=ZOOM, gain=preset['gain'], offset=preset['offset'], order='gain and offset are B, G, R. Pixels are R, G, B.',
                  examples=spots, pixels={k: sha(p.tobytes()) for k, p in pictures.items()})
    return pictures, json.loads(json.dumps(record))


if __name__ == '__main__':
    if '--photo' in sys.argv:
        cut(sys.argv[sys.argv.index('--photo')+1])
    pictures, record = build()
    if '--check' in sys.argv:
        bad = [k for k, p in pictures.items() if not np.array_equal(p, cv.imread(str(OUT/f'{k}.webp')))]
        if bad or record != json.loads((OUT/'record.json').read_text('utf8')):
            sys.exit(f'Different: {bad or "record.json"}')
        print('Eight pictures and four worked examples match.')
    else:
        OUT.mkdir(parents=True, exist_ok=True)
        for k, p in pictures.items():
            lossless(OUT/f'{k}.webp', p)
        (OUT/'record.json').write_text(json.dumps(record, indent=1)+'\n', 'utf8')
        print(json.dumps(record['examples'], indent=1))
