"""Run the two ConvNeXt-Atto models on the story picture and keep what they say.

Model 1 scores an 8 x 8 grid for pipe. Model 2 labels every pixel, crack or not.
Both see merge3.webp: colour, median and sharpening, without the drawn edges.
Weights stay on the owner's computer. This repository keeps the scores, the
crack picture and the weight checksums.

  python -B tools/story_models.py --weights DIR  run both, DIR is hardware/training/rgb
  python -B tools/story_models.py --check        check the stored result, no weights needed
  python -B tools/story_models.py --check --weights DIR  also repeat the run
"""
from pathlib import Path
import hashlib, importlib.util, json, sys
import cv2 as cv, numpy as np

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT/'app/Studio/dive/inside/scene/art/filters'
SEEN = 'merge3'
sha = lambda b: hashlib.sha256(b).hexdigest()
read = lambda name: cv.imread(str(ART/f'{name}.webp'))
mask = lambda name: read(name)[:, :, 1] > 127


def overlap(a, b):
    return round(float((a & b).sum()/(a | b).sum()), 4)


def models(folder):
    import timm
    import torch
    folder = Path(folder).resolve()
    spec = importlib.util.spec_from_file_location('crack_fit', folder/'crack_fit.py')
    fit = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(fit)
    cards = [json.loads((folder/p).read_text()) for p in ('runs/final/atto.json', 'runs/crack/atto-crack-2.json')]
    files = [folder/'runs/final/atto.pt', folder/'runs/crack/atto-crack-2.pt']
    for card, path in zip(cards, files):
        if sha(path.read_bytes()) != card['sha256'][path.name]:
            raise ValueError(f'{path.name} differs from its card.')

    class Tiles(torch.nn.Module):
        def __init__(self):
            super().__init__()
            self.body = timm.create_model('convnext_atto.d2_in1k', pretrained=False, num_classes=0)
            self.head = torch.nn.Sequential(torch.nn.Dropout(.2), torch.nn.Conv2d(self.body.num_features, 1, 1))

        def forward(self, x):
            return self.head(self.body.forward_features(x))[:, 0]
    nets = [Tiles(), fit.network(False)]
    for net, path in zip(nets, files):
        net.load_state_dict(torch.load(path, weights_only=True))
        net.eval()
    norm = [torch.tensor(v).view(1, 3, 1, 1) for v in (fit.MEAN, fit.STD)]

    def run(net, rgb):
        with torch.no_grad():
            return net((torch.tensor(rgb.copy()).permute(2, 0, 1)[None].float()/255-norm[0])/norm[1]).sigmoid()[0].numpy()

    def both(name):
        rgb = read(name)[:, :, ::-1]
        # Model 1 was trained on frames squeezed to 512, then 256.
        small = cv.resize(cv.resize(rgb, (512, 512), interpolation=cv.INTER_AREA), (256, 256), interpolation=cv.INTER_AREA)
        # Model 2 was trained on photos 512 pixels wide.
        wide = run(nets[1], cv.resize(rgb, (512, 288), interpolation=cv.INTER_AREA))
        crack = cv.resize(wide, (640, 360), interpolation=cv.INTER_LINEAR) >= cards[1]['threshold']
        return run(nets[0], small).astype(float).round(4), crack
    return both, cards


def result(folder):
    both, (one, two) = models(folder)
    tiles, crack = both(SEEN)
    plain_tiles, plain = both('original')
    people = mask('people')
    pipes = json.loads((Path(folder)/'runs/crack/pipes-2.json').read_text())
    if pipes['weights'] != two['sha256']['atto-crack-2.pt']:
        raise ValueError('The pipe test belongs to other weights.')
    record = dict(
        picture=SEEN, picture_sha256=sha(read(SEEN).tobytes()),
        model1=dict(task='pipe or not, 8 x 8 tiles', threshold=one['threshold'], scores=tiles.tolist(), flagged=int((tiles >= one['threshold']).sum()),
                    flagged_unfiltered=int((plain_tiles >= one['threshold']).sum()), weights_sha256=one['sha256']['atto.pt']),
        model2=dict(task='crack or not, every pixel', threshold=two['threshold'], crack_pixels=int(crack.sum()), people_pixels=int(people.sum()),
                    overlap=overlap(crack, people), overlap_unfiltered=overlap(plain, people), photos=two['photos'], test=two['test'],
                    pipe_test={k: pipes['results'][k] for k in ('crack_512', 'crack_canny', 'hole_512', 'intact_underwater')},
                    limits=two['limits'], data=two['data'], weights_sha256=two['sha256']['atto-crack-2.pt']))
    return json.loads(json.dumps(record)), crack


def check():
    r = json.loads((ART/'scan.json').read_text('utf8'))
    one, two = r['model1'], r['model2']
    crack, people, tiles = mask('crack'), mask('people'), np.array(one['scores'])
    good = [r['picture_sha256'] == sha(read(r['picture']).tobytes()), tiles.shape == (8, 8), one['flagged'] == int((tiles >= one['threshold']).sum()),
            two['crack_pixels'] == int(crack.sum()), two['people_pixels'] == int(people.sum()), two['overlap'] == overlap(crack, people)]
    if not all(good):
        sys.exit(f'The stored result does not hold together: {good}')
    return r, crack


if __name__ == '__main__':
    folder = sys.argv[sys.argv.index('--weights')+1] if '--weights' in sys.argv else None
    if '--check' in sys.argv:
        stored, crack = check()
        if folder:
            again, marks = result(folder)
            if again != stored or not np.array_equal(marks, crack):
                sys.exit('A fresh run differs from the stored result.')
        print(f"Model 1 marks {stored['model1']['flagged']} of 64 tiles. Model 2 overlaps the people's marks by {stored['model2']['overlap']:.0%}."+(' A fresh run agrees.' if folder else ''))
    elif folder:
        record, crack = result(folder)
        picture = np.repeat((crack*255).astype(np.uint8)[:, :, None], 3, 2)
        (ART/'crack.webp').write_bytes(cv.imencode('.webp', picture, [cv.IMWRITE_WEBP_QUALITY, 101])[1].tobytes())
        (ART/'scan.json').write_text(json.dumps(record, indent=1)+'\n', 'utf8')
        print(json.dumps({k: {a: b for a, b in v.items() if a != 'scores'} if isinstance(v, dict) else v for k, v in record.items()}, indent=1))
    else:
        sys.exit(__doc__)
