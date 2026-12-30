"""Hold out each visual block of Lpipe in turn. Research only. The station never imports this.

    python -B blocks_eval.py cache            frames, tile labels and features
    python -B blocks_eval.py fit logistic63   one model through the whole rotation
    python -B blocks_eval.py report           score every saved model
    python -B blocks_eval.py compare --names mlp63 atto
    python -B blocks_eval.py final            train on every block, save and export to ONNX

Epoch, regularization and threshold come from blocks inside the training side only.
A fit without blocks {a, b} serves (test a, choose on b) and (test b, choose on a),
so the rotation needs ten selection fits and five final fits.
"""
import argparse
import itertools
import json
import time

import cv2 as cv
import numpy as np

from vision import ROOT, blocks, decode, describe, reduce_rgb

BLOCKS = [(1, 133), (134, 231), (232, 508), (509, 653), (654, 716)]
SEED = 231
EPOCHS = 8
CACHE = ROOT / 'prepared/underwater-blocks.npz'
RUNS = ROOT / 'runs/blocks'
FINAL = ROOT / 'runs/final'
EXTRA = str(ROOT / 'prepared/underwater-extra-{}.npz')
MEAN, STD = (0.485, 0.456, 0.406), (0.229, 0.224, 0.225)
TILE_MODELS = {'logistic63': 'base', 'mlp63': 'base', 'logistic252': 'context', 'mlp252': 'context',
               'logistic81': 'bands', 'atto-frozen': None, 'pico-frozen': None, 'nano-frozen': None}
# All pretrained on ImageNet-1k only, so size is the main difference between them.
BACKBONES = {'atto': 'convnext_atto.d2_in1k', 'pico': 'convnext_pico.d1_in1k', 'nano': 'convnext_nano.d1h_in1k'}

# Mask colors other than pipe, as RGB. Named by eye from sampled frames.
OBJECTS = {'robot': (0x86, 0x22, 0xff), 'diver': (0xff, 0x0a, 0xba), 'animal': (0x21, 0x5f, 0xff)}
FIXES = ('objects', 'hard', 'both')
INPUTS = ('color', 'contrast', 'large', 'pipeline')


def context(f):
    """63 values, then each relative to its frame, the neighbor mean and the difference."""
    mid = np.median(f, 0)
    spread = np.median(abs(f - mid), 0) * 1.4826 + 1e-3
    g = np.clip((f - mid) / spread, -8, 8).reshape(8, 8, -1)
    p = np.pad(g, ((1, 1), (1, 1), (0, 0)), 'edge')
    near = np.mean([p[1+i:9+i, 1+j:9+j] for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j], 0)
    return np.concatenate([f] + [a.reshape(64, -1) for a in (g, near, g - near)], 1).astype(np.float32)


def bands(a):
    """Wide oriented bands on a 128-pixel Lab view. Finds long, straight objects."""
    lab = cv.resize(cv.cvtColor(a, cv.COLOR_RGB2Lab), (128, 128), interpolation=cv.INTER_AREA).astype(np.float32)
    y, x = np.mgrid[-48:49, -48:49].astype(np.float32)
    out = []
    for c in range(3):
        v = (lab[..., c] - np.median(lab[..., c])) / (lab[..., c].std() + 1e-3)
        for width in (10, 18, 28):
            best = np.zeros((128, 128), np.float32)
            for t in np.arange(8) * np.pi / 8:
                d = abs(x*np.cos(t) + y*np.sin(t))
                along = np.exp(-(y*np.cos(t) - x*np.sin(t))**2 / (2 * 22**2))
                inner, outer = (d <= width/2) * along, ((d > width/2) & (d <= width)) * along
                k = (inner/inner.sum() - outer/outer.sum()).astype(np.float32)
                best = np.maximum(best, abs(cv.filter2D(v, cv.CV_32F, k, borderType=cv.BORDER_REFLECT)))
            z = best.reshape(8, 16, 8, 16)
            out += [z.mean((1, 3)).ravel(), z.max((1, 3)).ravel()]
    return np.stack(out, 1).astype(np.float32)


def one_frame(item):
    key, blob, mask = item
    img = reduce_rgb(decode(blob))
    cover = blocks(cv.resize(mask, (512, 512), interpolation=cv.INTER_AREA)).mean(1) / 255
    f = describe(img)
    return (int(key[1:]), cv.resize(img, (32, 32), interpolation=cv.INTER_AREA),
            cv.resize(img, (256, 256), interpolation=cv.INTER_AREA), cover, f, context(f),
            np.c_[f, bands(img)])


def cache():
    from concurrent.futures import ProcessPoolExecutor
    from prepare import conflicts, sources
    items = [(key, blob, mask) for key, _, _, blob, mask, _ in sources('underwater')]
    with ProcessPoolExecutor(4) as pool:
        got = list(pool.map(one_frame, items, chunksize=8))
    ids, thumbs, small, cover, base, ctx, band = (np.stack([g[i] for g in got]) for i in range(7))
    rows = [dict(id=int(i), original_split='train', split='train') for i in ids]
    edges = conflicts(rows, list(thumbs))   # same similarity rule as the recorded study
    block = np.array([next(b for b, (s, e) in enumerate(BLOCKS) if s <= i <= e) for i in ids])
    CACHE.parent.mkdir(parents=True, exist_ok=True)
    np.savez(CACHE, ids=ids, block=block, cluster=[r['cluster'] for r in rows], small=small, cover=cover,
             base=base, context=ctx, bands=band)
    print(len(ids), 'frames', len(edges), 'similar pairs')


def load():
    with np.load(CACHE) as z:
        d = dict(z)
    d['y'] = np.where(d['cover'] >= .2, 1, np.where(d['cover'] <= .01, 0, -1))
    return d


def treat(a, kind):
    """One preprocessing change on a 512-pixel RGB frame. The tile grid stays the same."""
    if kind in ('color', 'pipeline'):      # gray world: scale each channel toward the common mean, within limits
        mean = a.reshape(-1, 3).mean(0) + 1e-3
        a = np.clip(a * np.clip(mean.mean() / mean, .5, 2.5), 0, 255).astype(np.uint8)
    if kind in ('contrast', 'pipeline'):   # local contrast on lightness only, so hue is kept
        lab = cv.cvtColor(a, cv.COLOR_RGB2Lab)
        lab[..., 0] = cv.createCLAHE(clipLimit=2., tileGridSize=(8, 8)).apply(lab[..., 0])
        a = cv.cvtColor(lab, cv.COLOR_Lab2RGB)
    return a if kind == 'large' else cv.resize(a, (256, 256), interpolation=cv.INTER_AREA)


def treated(ids, kind):
    return np.stack([treat(reduce_rgb(decode((ROOT / f'datasets/dutos/images/img_{i:02d}.jpg').read_bytes())), kind) for i in ids])


def object_tiles(ids):
    """Labels per tile for each non-pipe object, with the pipe rule: 1 from 20%, 0 up to 1%, else -1."""
    out = np.zeros((len(ids), len(OBJECTS), 64), np.float32)
    for n, i in enumerate(ids):
        mask = cv.imread(str(ROOT / f'datasets/dutos/masks/mask_{i:02d}.png'))
        for m, rgb in enumerate(OBJECTS.values()):
            part = cv.resize(cv.inRange(mask, rgb[::-1], rgb[::-1]), (512, 512), interpolation=cv.INTER_AREA)
            out[n, m] = blocks(part).mean(1) / 255
    return np.where(out >= .2, 1, np.where(out <= .01, 0, -1)).astype(np.float32)


def add_empty(d, names, kind=None):
    """Append empty tiles (0) and unclear tiles (-1) from other datasets. Block -1 is never scored."""
    for name in names:
        with np.load(EXTRA.format(name)) as z:
            y = z['y']
            small = np.stack([treat(a, kind) for a in z['large']]) if kind else z['small']
        assert y.shape == (len(small), 64) and set(np.unique(y)) <= {-1, 0}
        n = len(small)
        d['small'] = np.concatenate([d['small'], small])
        d['y'] = np.concatenate([d['y'], y])
        d['block'] = np.concatenate([d['block'], np.full(n, -1)])
        # No frame here may resemble an Lpipe frame. That is checked when the file is built.
        d['cluster'] = np.concatenate([d['cluster'], d['cluster'].max() + 1 + np.arange(n)])
    return d


def training_frames(d, held):
    """Frames outside the held blocks, minus any near-duplicate of a held frame."""
    out = np.isin(d['block'], held)
    return np.flatnonzero(~out & ~np.isin(d['cluster'], d['cluster'][out]))


def tile_fit(name, x, y, frames, wanted):
    """Return {setting: probabilities} for every requested setting on all frames."""
    import torch
    keep = y[frames] >= 0
    a, t = x[frames][keep].astype(np.float64), y[frames][keep]
    mu, sd = a.mean(0), a.std(0) + 1e-6
    scale = lambda v: ((v - mu) / sd).astype(np.float32)
    flat, shape = scale(x.reshape(-1, x.shape[-1])), y.shape
    if name.startswith('mlp'):
        # The recorded study's first configuration: 32 ReLU units, Adam 0.003, decay 0.0001.
        torch.manual_seed(SEED)
        net = torch.nn.Sequential(torch.nn.Linear(x.shape[-1], 32), torch.nn.ReLU(), torch.nn.Linear(32, 1))
        opt = torch.optim.Adam(net.parameters(), lr=.003, weight_decay=1e-4)
        q, u = torch.tensor(scale(a)), torch.tensor(t, dtype=torch.float32)
        loss = torch.nn.BCEWithLogitsLoss(pos_weight=(1-u).sum()/u.sum())
        out = {}
        for epoch in range(1, max(wanted) + 1):
            for k in torch.randperm(len(u)).split(256):
                opt.zero_grad()
                loss(net(q[k]).flatten(), u[k]).backward()
                opt.step()
            if epoch in wanted:
                with torch.no_grad():
                    out[epoch] = net(torch.tensor(flat)).sigmoid().numpy().reshape(shape)
        return out
    from sklearn.linear_model import LogisticRegression
    return {c: LogisticRegression(C=c, class_weight='balanced', max_iter=1000).fit(scale(a), t)
            .predict_proba(flat)[:, 1].reshape(shape) for c in wanted}


def network(size='atto', outputs=1):
    import timm
    import torch

    class Tiles(torch.nn.Module):
        """ConvNeXt at 256 pixels has stride 32: one output cell per 8 x 8 tile."""
        def __init__(self):
            super().__init__()
            self.body = timm.create_model(BACKBONES[size], pretrained=True, num_classes=0, drop_path_rate=.1)
            self.head = torch.nn.Sequential(torch.nn.Dropout(.2), torch.nn.Conv2d(self.body.num_features, outputs, 1))

        def forward(self, x):
            z = self.head(self.body.forward_features(x))
            if z.shape[-1] != 8:     # 512 pixels give 16 x 16 cells, so average each 2 x 2 group
                z = torch.nn.functional.avg_pool2d(z, z.shape[-1] // 8)
            return z.flatten(1)
    return Tiles()


def tuned_fit(size_name, d, frames, wanted, seed=SEED, fix=None, keep=None):
    """fix 'objects' also learns robot, diver and animal tiles. 'hard' keeps the worst quarter of empty tiles.
    A list passed as keep receives the trained network."""
    import torch
    named, hard = fix in ('objects', 'both'), fix in ('hard', 'both')
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    torch.manual_seed(seed)
    rng = np.random.default_rng(seed)
    net = network(size_name, 1 + len(OBJECTS) if named else 1).to(dev)
    if named:
        extra = torch.tensor(d['objects'])
        seen = extra[frames]
        extra_weight = ((seen == 0).sum((0, 2)) / (seen == 1).sum((0, 2)).clamp(min=1)).clamp(max=20).view(1, -1, 1).to(dev)
    mean, std = (torch.tensor(v, device=dev).view(1, 3, 1, 1) for v in (MEAN, STD))
    rest = np.setdiff1d(np.arange(len(d['y'])), frames)
    px = torch.tensor(d['small']).permute(0, 3, 1, 2)
    y = torch.tensor(d['y'], dtype=torch.float32)
    g = d['y'][frames]
    weight = torch.tensor((g == 0).sum() / (g == 1).sum(), dtype=torch.float32, device=dev)
    opt = torch.optim.AdamW([dict(params=net.body.parameters(), lr=2e-4),
                             dict(params=net.head.parameters(), lr=1e-3)], weight_decay=.05)
    # The schedule always spans EPOCHS. Stopping early must not change the recipe that was selected.
    size, total = 16, EPOCHS * int(np.ceil(len(frames) / 16))
    plan = torch.optim.lr_scheduler.OneCycleLR(opt, [2e-4, 1e-3], total_steps=total, pct_start=.2)
    out = {}
    for epoch in range(1, max(wanted) + 1):
        net.train()
        for k in np.array_split(rng.permutation(frames), int(np.ceil(len(frames) / size))):
            a, t = px[k].to(dev).float() / 255, y[k].to(dev).view(-1, 8, 8)
            o = extra[k].to(dev).view(len(k), -1, 8, 8) if named else None
            if rng.random() < .5:
                a, t = a.flip(3), t.flip(2)
                o = o.flip(3) if named else None
            # Water color and lighting differ between blocks, so vary them during training.
            gain = torch.tensor(rng.uniform(.7, 1.3, (len(k), 3, 1, 1)), dtype=torch.float32, device=dev)
            shift = torch.tensor(rng.uniform(-.12, .12, (len(k), 1, 1, 1)), dtype=torch.float32, device=dev)
            z_all = net(((a * gain + shift).clamp(0, 1) - mean) / std).view(len(k), -1, 64)
            z, t = z_all[:, 0], t.flatten(1)
            each = torch.nn.functional.binary_cross_entropy_with_logits(z, t.clamp(min=0), pos_weight=weight, reduction='none')
            if hard:
                empty = each[t == 0]
                pipe = each[t == 1].sum() / (weight * (t == 1).sum()).clamp(min=1)
                loss = (pipe + empty.topk(max(1, len(empty) // 4)).values.mean()) / 2
            else:
                loss = (each * (t >= 0)).sum() / (t >= 0).sum().clamp(min=1)
            if named:
                o = o.flatten(2)
                side = torch.nn.functional.binary_cross_entropy_with_logits(
                    z_all[:, 1:], o.clamp(min=0), pos_weight=extra_weight, reduction='none')
                loss = loss + .5 * (side * (o >= 0)).sum() / (o >= 0).sum().clamp(min=1)
            opt.zero_grad()
            loss.backward()
            opt.step()
            plan.step()
        if epoch in wanted:
            net.eval()
            with torch.no_grad():
                # Only frames outside the training set are ever scored. The rest stay NaN.
                out[epoch] = np.full(d['y'].shape, np.nan)
                for k in np.array_split(rest, max(1, int(np.ceil(len(rest) / 64)))) if len(rest) else []:
                    out[epoch][k] = net((px[k].to(dev).float()/255 - mean) / std).view(len(k), -1, 64)[:, 0].sigmoid().cpu().numpy()
    if keep is not None:
        keep.append(net.cpu().eval())
    return out


def frozen(d, size):
    import torch
    dev = 'mps' if torch.backends.mps.is_available() else 'cpu'
    net = network(size).eval().to(dev)
    mean, std = (torch.tensor(v, device=dev).view(1, 3, 1, 1) for v in (MEAN, STD))
    px = torch.tensor(d['small']).permute(0, 3, 1, 2).float() / 255
    with torch.no_grad():
        z = torch.cat([net.body.forward_features((px[i:i+32].to(dev) - mean) / std).cpu() for i in range(0, len(px), 32)])
    return z.flatten(2).transpose(1, 2).numpy()


def log_loss(y, p):
    p = np.clip(p, 1e-6, 1 - 1e-6)
    return float(-np.mean([np.log(p[y == 1]).mean(), np.log(1 - p[y == 0]).mean()]))


def macro_f1(y, flag):
    c = np.bincount(2*y + flag, minlength=4).reshape(2, 2)
    return float((2*c.diagonal() / np.maximum(1, c.sum(0) + c.sum(1))).mean())


def rotate(name, seed=SEED, epochs=EPOCHS, fix=None, extra=(), kind=None):
    d = load()
    if kind:
        d['small'] = treated(d['ids'], kind)
    if fix in ('objects', 'both'):
        d['objects'] = object_tiles(d['ids'])
    d = add_empty(d, extra, kind)
    y, block, n = d['y'], d['block'], len(BLOCKS)
    if name in BACKBONES:
        wanted = list(range(1, epochs + 1))
        fit = lambda frames, w: tuned_fit(name, d, frames, w, seed, fix)
    else:
        x = frozen(d, name.split('-')[0]) if name.endswith('-frozen') else d[TILE_MODELS[name]]
        wanted = list(range(1, 26)) if name.startswith('mlp') else [1e-6, 1e-5, 1e-4, .001, .01, .1, 1.]
        fit = lambda frames, w: tile_fit(name, x, y, frames, w)
    start, pairs = time.time(), {}
    for a, b in itertools.combinations(range(n), 2):
        pairs[a, b] = fit(training_frames(d, [a, b]), wanted)
        print(name, 'without', a+1, b+1, round(time.time()-start), 's', flush=True)
    prob, chosen = np.zeros(y.shape), []
    for held in range(n):
        inner = [b for b in range(n) if b != held]
        view = lambda s: {b: pairs[tuple(sorted((held, b)))][s][block == b] for b in inner}
        # Equal weight per block, so a large block cannot decide alone.
        def risk(s):
            return np.mean([log_loss(y[block == b][y[block == b] >= 0], p[y[block == b] >= 0]) for b, p in view(s).items()])
        setting = min(wanted, key=risk)
        oof = view(setting)
        def score(t):
            return np.mean([macro_f1(y[block == b][y[block == b] >= 0], (p[y[block == b] >= 0] >= t).astype(int)) for b, p in oof.items()])
        threshold = max(np.arange(4, 97, 2)/100, key=score)
        frames = training_frames(d, [held])
        prob[block == held] = fit(frames, [setting])[setting][block == held]
        chosen.append(dict(block=held+1, setting=setting, threshold=float(threshold), training_frames=len(frames)))
        print(name, chosen[-1], round(time.time()-start), 's', flush=True)
    RUNS.mkdir(parents=True, exist_ok=True)
    label = name + (f'-{fix}' if fix else '') + ''.join(f'-{e}' for e in extra) + (f'-{kind}' if kind else '') + ('' if seed == SEED else f'-seed{seed}')
    np.savez(RUNS / f'{label}.npz', prob=prob[block >= 0], chosen=json.dumps(chosen), seconds=time.time()-start)


def held_out_threshold(d, seeds=(231, 232, 233)):
    """The threshold with the best mean macro-F1 over blocks, from scores of models that never saw the block."""
    y, block = d['y'], d['block']
    runs = [np.load(RUNS / ('atto.npz' if s == SEED else f'atto-seed{s}.npz'))['prob'] for s in seeds]
    def score(t):
        return np.mean([macro_f1(y[k], (p[k] >= t).astype(int)) for p in runs for b in range(len(BLOCKS)) for k in [(block == b)[:, None] & (y >= 0)]])
    grid = np.arange(4, 97, 2) / 100
    best = max(grid, key=score)
    return float(best), float(score(best))


def final(seed=SEED):
    """One Atto on all of Lpipe with the plain recipe. No held-out score exists for this model."""
    d, kept = load(), []
    threshold, macro = held_out_threshold(d)
    start = time.time()
    tuned_fit('atto', d, np.arange(len(d['y'])), [1], seed, keep=kept)
    export(kept[0], 'atto', d['small'], threshold, start, seed=seed, training_frames=len(d['y']),
           threshold_source='best mean macro-F1 on held-out blocks, three seeds of the same recipe', held_out_macro_f1_at_threshold=macro,
           accuracy_note='This model has seen every Lpipe block. Its own accuracy is unmeasured.',
           data='Lpipe, EduardoLawson1/Lpipe on Hugging Face, CC BY 4.0')


def strip_notes(path):
    """Remove the exporter's debugging notes. They hold file paths from the machine that ran it."""
    import onnx
    m = onnx.load(str(path))
    g = m.graph
    for part in (m, g, *g.node, *g.input, *g.output, *g.value_info, *g.initializer, *m.functions, *(n for f in m.functions for n in f.node)):
        part.ClearField('metadata_props')
        part.ClearField('doc_string')
    onnx.checker.check_model(m)
    onnx.save(m, str(path))


def export(net, name, small, threshold, start, **about):
    """Save weights, an ONNX file and a card under runs/final, then compare the saved files on the given frames."""
    import hashlib
    import onnxruntime
    import timm
    import torch

    class Station(torch.nn.Module):
        """Takes one 256-pixel RGB frame as bytes, so scaling cannot be done wrongly outside."""
        def __init__(self):
            super().__init__()
            self.net = net
            self.register_buffer('mean', torch.tensor(MEAN).view(1, 3, 1, 1))
            self.register_buffer('std', torch.tensor(STD).view(1, 3, 1, 1))

        def forward(self, rgb):
            return self.net((rgb.permute(0, 3, 1, 2).float() / 255 - self.mean) / self.std).sigmoid().view(1, 8, 8)
    whole = Station().eval()
    FINAL.mkdir(parents=True, exist_ok=True)
    torch.save(net.state_dict(), FINAL / f'{name}.pt')
    torch.onnx.export(whole, (torch.tensor(small[:1]),), str(FINAL / f'{name}.onnx'), input_names=['rgb'], output_names=['pipe'],
                      dynamo=True, external_data=False, verbose=False)
    strip_notes(FINAL / f'{name}.onnx')
    # Compare the saved files, not the objects in memory.
    again = network('atto')
    again.load_state_dict(torch.load(FINAL / f'{name}.pt', weights_only=True))
    whole.net = again.eval()
    session = onnxruntime.InferenceSession(str(FINAL / f'{name}.onnx'), providers=['CPUExecutionProvider'])
    with torch.no_grad():
        a = np.concatenate([whole(torch.tensor(x[None])).numpy() for x in small])
    b = np.concatenate([session.run(None, {'rgb': x[None]})[0] for x in small])
    sha = lambda f: hashlib.sha256((FINAL / f).read_bytes()).hexdigest()
    card = dict(model=BACKBONES['atto'], parameters=sum(p.numel() for p in net.parameters()), epochs=1,
                input='uint8 RGB, 1 x 256 x 256 x 3, resized to 512 then 256 with INTER_AREA',
                output='pipe score per tile, 1 x 8 x 8, rows from the top', threshold=threshold, **about,
                onnx_max_difference=float(abs(a - b).max()), onnx_changed_flags=int(((a >= threshold) != (b >= threshold)).sum()), tiles_compared=int(a.size),
                sha256={f: sha(f) for f in (f'{name}.pt', f'{name}.onnx')}, versions=dict(torch=torch.__version__, timm=timm.__version__, onnxruntime=onnxruntime.__version__), seconds=round(time.time() - start, 1))
    (FINAL / f'{name}.json').write_text(json.dumps(card, indent=2))
    print(json.dumps(card, indent=2))


def report():
    from sklearn.metrics import average_precision_score, roc_auc_score
    d = load()
    y, cover, block = d['y'], d['cover'], d['block']
    out = {}
    for path in sorted(RUNS.glob('*.npz')):
        with np.load(path) as z:
            p, chosen = z['prob'], json.loads(str(z['chosen']))
        rows = []
        for b, c in enumerate(chosen):
            k = block == b
            g = y[k] >= 0
            t, q = y[k][g], p[k][g]
            flag = p[k] >= c['threshold']
            order = np.argsort(-q)
            hits = np.cumsum(t[order])
            r80 = np.searchsorted(hits, .8 * hits[-1])
            has, empty = (y[k] == 1).any(1), (cover[k] == 0).all(1)
            rows.append(dict(block=b+1, frames=int(k.sum()), positive=float(t.mean()), ap=float(average_precision_score(t, q)),
                             auc=float(roc_auc_score(t, q)), macro_f1=macro_f1(t, (q >= c['threshold']).astype(int)),
                             precision_at_recall80=float(hits[r80] / (r80+1)),
                             macro_f1_all_tiles=macro_f1((cover[k] >= .1).astype(int).ravel(), flag.astype(int).ravel()),
                             pipe_frames_hit=float((flag & (y[k] == 1)).any(1)[has].mean()),
                             false_flags_per_empty_frame=float(flag[empty].sum(1).mean()) if empty.any() else None, **{
                                 a: c[a] for a in ('setting', 'threshold')}))
        out[path.stem] = rows
        f = lambda key: ' '.join(f'{r[key]:.3f}' for r in rows)
        m = lambda key: np.mean([r[key] for r in rows])
        print(f"{path.stem:18} AP {m('ap'):.3f} [{f('ap')}]  mF1 {m('macro_f1'):.3f} [{f('macro_f1')}]  "
              f"P@R80 {m('precision_at_recall80'):.3f}  frames hit {m('pipe_frames_hit'):.3f}")
    never = [macro_f1(y[block == b][y[block == b] >= 0], np.zeros((y[block == b] >= 0).sum(), int)) for b in range(len(BLOCKS))]
    print(f"{'never flag':18} mF1 {np.mean(never):.3f} [{' '.join(f'{v:.3f}' for v in never)}]")
    (RUNS / 'report.json').write_text(json.dumps(out, indent=2, allow_nan=False))


def compare(first, second, repeats=400):
    """Paired gain in mean AP. Whole frames are resampled inside each block, never tiles.
    This range ignores how few blocks there are, so it is narrower than the real uncertainty."""
    from sklearn.metrics import average_precision_score
    d = load()
    y, block, rng = d['y'], d['block'], np.random.default_rng(SEED)
    p, q = (np.load(RUNS / f'{n}.npz')['prob'] for n in (first, second))
    def gain(pick):
        out = []
        for k in pick:
            g = y[k] >= 0
            out.append(average_precision_score(y[k][g], q[k][g]) - average_precision_score(y[k][g], p[k][g]))
        return np.mean(out)
    frames = [np.flatnonzero(block == b) for b in range(len(BLOCKS))]
    draws = [gain([rng.choice(f, len(f)) for f in frames]) for _ in range(repeats)]
    print(f'{second} minus {first}: mean AP {gain(frames):+.3f}, 95% frame range '
          f'{np.quantile(draws, .025):+.3f} to {np.quantile(draws, .975):+.3f}')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    cli.add_argument('step', choices=['cache', 'fit', 'report', 'compare', 'final'])
    cli.add_argument('model', nargs='?', choices=[*TILE_MODELS, *BACKBONES])
    cli.add_argument('--names', nargs=2, metavar=('FIRST', 'SECOND'), help='Two saved runs for compare')
    cli.add_argument('--epochs', type=int, default=EPOCHS, choices=range(1, EPOCHS + 1),
                     help='Latest fine-tuning epoch to consider. The learning-rate schedule keeps its full length')
    cli.add_argument('--seed', type=int, default=SEED)
    cli.add_argument('--fix', choices=FIXES, help='Training change aimed at false alarms, fine-tuned models only')
    cli.add_argument('--extra', nargs='+', default=[], help='Pipe-free frame files to add to training, by name')
    cli.add_argument('--input', choices=INPUTS, help='Preprocessing change, fine-tuned models only')
    args = cli.parse_args()
    if (args.step == 'fit') != bool(args.model):
        cli.error('fit needs one model name')
    if (args.fix or args.extra or args.input) and args.model not in BACKBONES:
        cli.error('--fix, --extra and --input need a fine-tuned model')
    if args.fix in ('objects', 'both') and args.extra:
        cli.error('Extra frames have no object labels')
    if args.step == 'fit':
        rotate(args.model, args.seed, args.epochs, args.fix, args.extra, args.input)
    elif args.step == 'final':
        final(args.seed)
    elif args.step == 'compare':
        compare(*(args.names or cli.error('compare needs --names FIRST SECOND')))
    else:
        {'cache': cache, 'report': report}[args.step]()
