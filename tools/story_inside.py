"""Look inside the pipe model and keep what four of its stages see for one real photo.

The model is atto-both, a ConvNeXt-Atto that scores an 8 x 8 grid for pipe. Each
stage makes many small pictures (maps). We keep the four in each stage that
follow the pipe most closely, so they show it more clearly than a typical map.
The weights stay on the owner's computer.

  python -B tools/story_inside.py --weights DIR          make the files, DIR is hardware/training/rgb
  python -B tools/story_inside.py --check                check the stored files, no weights needed
  python -B tools/story_inside.py --check --weights DIR  also repeat the run
"""
from pathlib import Path
import hashlib, json, sys
import cv2 as cv, numpy as np

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT/'app/Studio/dive/inside/scene/art/filters'
FRAME, KEPT, CELL = '1693574217.098', 4, 64
MEAN, STD = (.485, .456, .406), (.229, .224, .225)
sha = lambda b: hashlib.sha256(b).hexdigest()
COLOURS = np.array([[4, 26, 34], [16, 92, 100], [110, 235, 200], [255, 214, 130]], np.float32)   # dark water to gold


def tint(a):
    x = a.astype(np.float32)/255*(len(COLOURS)-1)
    k = np.minimum(x.astype(int), len(COLOURS)-2)
    return (COLOURS[k]+(COLOURS[k+1]-COLOURS[k])*(x-k)[..., None]).round().astype(np.uint8)


def webp(name, rgb, quality):
    (ART/name).write_bytes(cv.imencode('.webp', rgb[:, :, ::-1], [cv.IMWRITE_WEBP_QUALITY, quality])[1].tobytes())


def run(folder):
    import timm
    import torch
    folder = Path(folder).resolve()
    card = json.loads((folder/'runs/final/atto-both.json').read_text())
    weights = (folder/'runs/final/atto-both.pt').read_bytes()
    if sha(weights) != card['sha256']['atto-both.pt']:
        raise ValueError('atto-both.pt differs from its card.')
    body = timm.create_model('convnext_atto.d2_in1k', pretrained=False, num_classes=0)
    head = torch.nn.Sequential(torch.nn.Dropout(.2), torch.nn.Conv2d(body.num_features, 1, 1))
    net = torch.nn.ModuleDict(dict(body=body, head=head))
    net.load_state_dict(torch.load(folder/'runs/final/atto-both.pt', weights_only=True))
    net.eval()

    held = np.load(folder/'prepared/subpipemini-test.npz')
    row = held['names'].tolist().index(FRAME)
    raw = (folder/f'datasets/subpipemini/masked/{FRAME}.jpg').read_bytes()
    photo = cv.imdecode(np.frombuffer(raw, np.uint8), 1)[:, :, ::-1]
    pipe = cv.imread(str(folder/f'datasets/subpipemini/masked/{FRAME}_label.png'))[:, :, 2] > 127
    small, truth = held['small'][row], held['y'][row].reshape(8, 8)
    x = (torch.tensor(small).permute(2, 0, 1)[None].float()/255-torch.tensor(MEAN).view(1, 3, 1, 1))/torch.tensor(STD).view(1, 3, 1, 1)
    atlas, stages = np.zeros((4*CELL, KEPT*CELL), np.uint8), []
    with torch.no_grad():
        scores = head(body.forward_features(x))[0, 0].sigmoid().numpy()
        h = body.stem(x)
        for s, stage in enumerate(body.stages):
            h = stage(h)
            maps = h[0].numpy()
            n, side = maps.shape[:2]
            where = cv.resize(pipe.astype(np.float32), (side, side), interpolation=cv.INTER_AREA).ravel()
            follow = np.nan_to_num([np.corrcoef(m.ravel(), where)[0, 1] for m in maps])
            best = np.argsort(-follow, kind='stable')[:KEPT]
            for k, i in enumerate(best):
                lo, hi = np.percentile(maps[i], [1, 99])
                cell = ((maps[i]-lo)/(hi-lo)).clip(0, 1)*255
                atlas[s*CELL:(s+1)*CELL, k*CELL:(k+1)*CELL] = cv.resize(cell.round().astype(np.uint8), (CELL, CELL), interpolation=cv.INTER_NEAREST)
            stages.append(dict(side=side, maps=n, kept=best.tolist(), follows_pipe=follow[best].astype(float).round(3).tolist(), median_of_all=round(float(np.median(follow)), 3)))
    count = lambda path: sum(v.numel() for v in torch.load(folder/path, weights_only=True).values())
    network = dict(blocks=[len(s.blocks) for s in body.stages], filter=body.stages[0].blocks[0].conv_dw.weight.shape[-1],
                   widens=body.stages[0].blocks[0].mlp.fc1.out_channels//body.stages[0].blocks[0].mlp.fc1.in_channels,
                   cut=body.stem[0].kernel_size[0], learned_numbers=dict(pipe=count('runs/final/atto-both.pt'), crack=count('runs/crack/atto-crack-2.pt')))
    t = card['threshold']
    old = np.load(folder/'runs/final/subpipemini-scores.npz')
    first = json.loads((folder/'runs/final/atto.json').read_text())
    if old['names'].tolist() != held['names'].tolist():
        raise ValueError('The saved scores list other frames.')
    y, p = held['y'].reshape(len(held['y']), -1), old['prob'] >= first['threshold']
    record = dict(
        frame=FRAME, frame_sha256=sha(raw), weights_sha256=card['sha256']['atto-both.pt'], threshold=t,
        scores=scores.astype(float).round(4).tolist(), people=truth.tolist(), people_key='1 pipe, 0 empty, -1 only partly pipe, not counted',
        marked=int((scores >= t).sum()), caught=int(((scores >= t) & (truth == 1)).sum()), pipe_tiles=int((truth == 1).sum()),
        mistakes=int(((scores >= t) & (truth == 0)).sum()), empty_tiles=int((truth == 0).sum()),
        network=network, stages=stages, training_frames=card['training_frames'], recipe_on_held_back_footage=card['held_out_at_threshold'], note=card['accuracy_note'],
        slide_10_version=dict(weights_sha256=first['sha256']['atto.pt'], frames=len(y), pipe_tiles_caught=round(float((p & (y == 1)).sum()/(y == 1).sum()), 4),
                              empty_tiles_marked=round(float((p & (y == 0)).sum()/(y == 0).sum()), 4)),
        source='SubPipe by OceanScan-MST, doi 10.5281/zenodo.12666132, CC BY 4.0')
    return json.loads(json.dumps(record)), atlas, cv.resize(photo, (640, 360), interpolation=cv.INTER_AREA)


def check():
    r, atlas = json.loads((ART/'inside.json').read_text('utf8')), cv.imread(str(ART/'layers.webp'))
    s, y = np.array(r['scores']), np.array(r['people'])
    m = s >= r['threshold']
    good = [atlas.shape == (4*CELL, KEPT*CELL, 3), s.shape == (8, 8), r['marked'] == m.sum(), r['caught'] == (m & (y == 1)).sum(), r['pipe_tiles'] == (y == 1).sum(),
            r['mistakes'] == (m & (y == 0)).sum(), sha(atlas.tobytes()) == r['layers_sha256'], cv.imread(str(ART/'pipe.webp')).shape == (360, 640, 3)]
    if not all(good):
        sys.exit(f'The stored result does not hold together: {good}')
    return r, atlas[:, :, 0]


if __name__ == '__main__':
    folder = sys.argv[sys.argv.index('--weights')+1] if '--weights' in sys.argv else None
    if '--check' in sys.argv:
        stored, atlas = check()
        if folder:
            again, maps, _ = run(folder)
            again['layers_sha256'] = stored['layers_sha256']
            if again != stored or np.abs(maps.astype(int)-atlas).max() > 1:
                sys.exit('A fresh run differs from the stored result.')
        print(f"The pipe model catches {stored['caught']} of {stored['pipe_tiles']} pipe tiles and marks {stored['mistakes']} empty one by mistake."+(' A fresh run agrees.' if folder else ''))
    elif folder:
        record, atlas, photo = run(folder)
        webp('layers.webp', np.repeat(atlas[:, :, None], 3, 2), 101)
        webp('pipe.webp', photo, 90)
        # One picture for the reading view: the closest map of each stage, in reading order.
        one = [cv.resize(tint(atlas[s*CELL:(s+1)*CELL, :CELL]), (316, 176), interpolation=cv.INTER_NEAREST) for s in range(4)]
        sheet = np.full((360, 640, 3), (6, 17, 21), np.uint8)
        for s, a in enumerate(one):
            sheet[(s//2)*184:(s//2)*184+176, (s % 2)*324:(s % 2)*324+316] = a
        webp('inside.webp', sheet, 101)
        record['layers_sha256'] = sha(cv.imread(str(ART/'layers.webp')).tobytes())
        (ART/'inside.json').write_text(json.dumps(record, indent=1)+'\n', 'utf8')
        print(json.dumps({k: v for k, v in record.items() if k not in ('scores', 'people')}, indent=1))
    else:
        sys.exit(__doc__)
