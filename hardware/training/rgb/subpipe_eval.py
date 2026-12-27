"""Train Atto on Lpipe plus part of SubPipeMini and test on the rest. Research only. The station never imports this.

    python -B subpipe_eval.py frames                   read datasets/subpipemini/SubPipeMini.zip, once
    python -B subpipe_eval.py split                    show the three stretches
    python -B subpipe_eval.py fit --seed 231           train and store held-out tile scores
    python -B subpipe_eval.py report                   compare with training on Lpipe alone
    python -B subpipe_eval.py final                    train on both sets, save and export as atto-both
    python -B subpipe_eval.py empty --seed 231         also train on pipe-free frames, one site held back at a time
    python -B subpipe_eval.py empty-report             compare with training on both sets alone

Rule, set before any fit. Adding SubPipeMini passes if, averaged over seeds 231, 232 and 233:
- on held-back SubPipeMini, precision at 80% recall rises by at least 0.03 and does so in all three stretches;
- on held-back SubPipeMini, average precision is higher in all three stretches;
- on held-out Lpipe blocks, mean average precision falls by no more than 0.02.

Rule for the pipe-free frames, also set before any fit. They pass if, averaged over the same seeds and at each version's own threshold:
- the mean share of empty tiles flagged on held-back sites falls by at least half, and falls at five or more of the six sites;
- on Lpipe and on SubPipeMini, precision at 80% recall falls by no more than 0.03 and pipe tiles caught by no more than 0.05.
"""
import argparse
import time

import numpy as np

from blocks_eval import BLOCKS, EXTRA, ROOT, RUNS, SEED, export, load, macro_f1, training_frames, tuned_fit

FRAMES = ROOT / 'prepared/subpipemini-test.npz'
OUT = ROOT / 'runs/subpipe'
STRETCHES, GAP, EVERY = 3, 10., 2.     # equal parts by time, seconds left out beside the test part, seconds between training frames
SEEDS = (231, 232, 233)


# Their masks are empty but the frames may show pipe. Left out by eye before any scoring.
UNCLEAR = {'1693573980.137', '1693573980.972', '1693574350.597', '1693574351.432'}


def frames():
    """Pair each pipe mask with its camera frame, shrink both and grade the 8 x 8 tiles."""
    import zipfile
    import cv2 as cv
    from prepare import classify_tiles
    small, cover, y, names = [], [], [], []
    with zipfile.ZipFile(ROOT / 'datasets/subpipemini/SubPipeMini.zip') as z:
        held, top = set(z.namelist()), 'SubPipeMini/DATA/'
        for mask in sorted(n for n in held if n.startswith(top + 'Segmentation/') and n.endswith('_label.png')):
            key = mask.split('/')[-1][:-len('_label.png')]
            if key in UNCLEAR:
                continue
            image = next(n for n in (f'{top}Segmentation/{key}.jpg', f'{top}Cam0_images/{key}.jpg', f'{top}Segmentation/{key}.png') if n in held)
            a, m = (cv.imdecode(np.frombuffer(z.read(n), np.uint8), cv.IMREAD_COLOR) for n in (image, mask))
            assert a.shape == m.shape, key
            a = cv.resize(cv.cvtColor(a, cv.COLOR_BGR2RGB), (512, 512), interpolation=cv.INTER_AREA)
            q, t = classify_tiles(np.where(m[..., 2] > 127, 255, 0).astype(np.uint8))      # red marks pipe
            small.append(cv.resize(a, (256, 256), interpolation=cv.INTER_AREA))
            cover.append(q)
            y.append(t)
            names.append(key)
    FRAMES.parent.mkdir(exist_ok=True)
    np.savez_compressed(FRAMES, names=np.array(names), small=np.stack(small), cover=np.stack(cover), y=np.stack(y))
    print(len(names), 'frames,', int((np.stack(y) == 1).sum()), 'pipe tiles')


def combined():
    """Lpipe frames first, then SubPipeMini. 'stretch' is -1 for Lpipe."""
    d, z = load(), np.load(FRAMES)
    t = z['names'].astype(float)
    order = np.argsort(t)
    t, n = t[order], len(d['y'])
    part = np.minimum(((t - t[0]) / (t[-1] - t[0]) * STRETCHES).astype(int), STRETCHES - 1)
    thin, last = np.zeros(len(t), bool), -np.inf
    for i, now in enumerate(t):
        if now - last >= EVERY:
            thin[i], last = True, now
    return dict(small=np.concatenate([d['small'], z['small'][order]]), y=np.concatenate([d['y'], z['y'][order]]),
                block=np.concatenate([d['block'], np.full(len(t), -1)]), stretch=np.concatenate([np.full(n, -1), part]),
                time=np.concatenate([np.full(n, np.nan), t]), thin=np.concatenate([np.zeros(n, bool), thin])), d, n


def subpipe_frames(d, parts, away_from):
    """Thinned training frames from the given stretches, none within GAP seconds of the held-back ones."""
    keep = d['thin'] & np.isin(d['stretch'], parts)
    for s in away_from:
        t = d['time'][d['stretch'] == s]
        keep &= ~((d['time'] > t.min() - GAP) & (d['time'] < t.max() + GAP))
    return np.flatnonzero(keep)


def fit(seed):
    d, lpipe, n = combined()
    OUT.mkdir(parents=True, exist_ok=True)
    everything, parts, out, start = np.arange(n), range(STRETCHES), {}, time.time()

    def run(name, frames):
        out[name] = tuned_fit('atto', d, np.sort(frames), [1], seed)[1].astype(np.float32)
        print(name, len(frames), 'frames', round(time.time() - start), 's', flush=True)
    run('lpipe', everything)
    for s in parts:
        others = [k for k in parts if k != s]
        run(f'test{s}', np.concatenate([everything, subpipe_frames(d, others, [s])]))
        run(f'only{s}', np.concatenate([everything, subpipe_frames(d, [s], others)]))     # chooses thresholds
    for b in range(len(BLOCKS)):
        run(f'block{b}', np.concatenate([training_frames(lpipe, [b]), subpipe_frames(d, list(parts), [])]))
    np.savez_compressed(OUT / f'atto-seed{seed}.npz', **out)


def scores(y, p, t=None):
    from sklearn.metrics import average_precision_score, precision_recall_curve
    g = y >= 0
    a, b = y[g], p[g]
    precision, recall, _ = precision_recall_curve(a, b)
    out = [precision[recall >= .8].max(), average_precision_score(a, b)]
    if t is not None:
        h = b >= t
        out += [h[a == 1].mean(), h[a == 0].mean(), (a[h] == 1).mean() if h.any() else np.nan, macro_f1(a, h.astype(int))]
    return np.array(out)


def report():
    d, lpipe, n = combined()
    y, part, grid = d['y'], d['stretch'], np.arange(4, 97, 2) / 100
    runs = {s: np.load(OUT / f'atto-seed{s}.npz') for s in SEEDS}
    names = ['P@R80', 'AP', 'caught', 'flagged', 'precision', 'macro-F1']
    before, after, picks = [], [], []
    for r in runs.values():
        for s in range(STRETCHES):
            k, (a, b) = part == s, [i for i in range(STRETCHES) if i != s]
            # Each training stretch is scored by a model that never saw it. The test stretch plays no part.
            pairs = [(y[part == b], r[f'only{a}'][part == b]), (y[part == a], r[f'only{b}'][part == a])]
            t = max(grid, key=lambda v: np.mean([macro_f1(u[u >= 0], (p[u >= 0] >= v).astype(int)) for u, p in pairs]))
            picks.append(float(t))
            before.append(scores(y[k], r['lpipe'][k], .68))
            after.append(scores(y[k], r[f'test{s}'][k], t))
    shape = (len(SEEDS), STRETCHES, len(names))
    before, after = np.array(before).reshape(shape), np.array(after).reshape(shape)
    print('SubPipeMini, held back. thresholds', np.round(picks, 2))
    for i, m in enumerate(names):
        print(f'{m:10} Lpipe only {before[..., i].mean():.3f}  both {after[..., i].mean():.3f}  by stretch',
              before[..., i].mean(0).round(3), after[..., i].mean(0).round(3), 'by seed', after[..., i].mean(1).round(3))
    print('chance AP by stretch', [round(float((y[part == s] == 1).sum() / (y[part == s] >= 0).sum()), 3) for s in range(STRETCHES)])
    old, new = [], []
    for s, r in runs.items():
        p = np.load(RUNS / ('atto.npz' if s == SEED else f'atto-seed{s}.npz'))['prob']
        for b in range(len(BLOCKS)):
            k = np.flatnonzero(d['block'] == b)
            old.append(scores(y[k], p[k]))
            new.append(scores(y[k], r[f'block{b}'][k]))
    old, new = (np.array(v).reshape(len(SEEDS), len(BLOCKS), 2) for v in (old, new))
    print('Lpipe, held-out blocks')
    for i, m in enumerate(names[:2]):
        print(f'{m:10} Lpipe only {old[..., i].mean():.3f}  both {new[..., i].mean():.3f}  by block', old[..., i].mean(0).round(3), new[..., i].mean(0).round(3))
    gain = (after - before).mean(0)
    ok = [gain[:, 0].mean() >= .03 and (gain[:, 0] > 0).all(), (gain[:, 1] > 0).all(), new[..., 1].mean() >= old[..., 1].mean() - .02]
    print('rule', ok, 'PASS' if all(ok) else 'FAIL')


def held_out_groups(d):
    """Scores from models that never saw the group: five Lpipe blocks and three SubPipeMini stretches, three seeds."""
    for s in SEEDS:
        r = np.load(OUT / f'atto-seed{s}.npz')
        for name, key, count in (('Lpipe', 'block', len(BLOCKS)), ('SubPipeMini', 'stretch', STRETCHES)):
            for i in range(count):
                k = d[key] == i
                yield name, d['y'][k], r[f"{'block' if key == 'block' else 'test'}{i}"][k]


def final(seed=SEED):
    """One Atto on all of Lpipe and the thinned SubPipeMini frames. The two sets count equally for the threshold."""
    d, _, n = combined()
    groups, sets = list(held_out_groups(d)), ('Lpipe', 'SubPipeMini')

    def at(t, name):
        return np.mean([[(p[y == 1] >= t).mean(), (p[y == 0] >= t).mean(), macro_f1(y[y >= 0], (p[y >= 0] >= t).astype(int))]
                        for g, y, p in groups if g == name], 0)
    t = float(max(np.arange(4, 97, 2) / 100, key=lambda v: sum(at(v, g)[2] for g in sets)))
    frames, kept, start = np.concatenate([np.arange(n), np.flatnonzero(d['thin'])]), [], time.time()
    tuned_fit('atto', d, frames, [1], seed, keep=kept)
    export(kept[0], 'atto-both', d['small'], t, start, seed=seed, training_frames=dict(Lpipe=n, SubPipeMini=int(d['thin'].sum())),
           threshold_source='best mean macro-F1 on held-out Lpipe blocks and SubPipeMini stretches, both sets weighted equally, three seeds',
           held_out_at_threshold={g: dict(zip(('caught', 'flagged', 'macro_f1'), at(t, g).round(4).tolist())) for g in sets},
           accuracy_note='This model has seen both sets in full. Its own accuracy is unmeasured, and no third pipe has been tried.',
           data='Lpipe, EduardoLawson1/Lpipe on Hugging Face, CC BY 4.0; SubPipe by OceanScan-MST, doi 10.5281/zenodo.12666132, CC BY 4.0')


SITES = ('BIS', 'JA', 'LO', 'MS', 'SL', 'divers')     # five SeaClear sites, then the diver footage


def with_empty():
    """Both pipe sets, then the pipe-free frames. 'site' is '' for frames from the pipe sets."""
    d, lpipe, n = combined()
    s, v = np.load(EXTRA.format('seaclear')), np.load(EXTRA.format('divers'))
    site = np.concatenate([[x.split('-')[0] for x in s['domain']], ['divers'] * len(v['y'])])
    assert set(site) == set(SITES)
    m = len(site)
    pad = dict(block=-1, stretch=-1, time=np.nan, thin=False)
    out = {k: np.concatenate([d[k], np.full(m, pad[k])]) for k in pad}
    out.update(small=np.concatenate([d['small'], s['small'], v['small']]), y=np.concatenate([d['y'], s['y'], v['y']]),
               site=np.concatenate([np.full(len(d['y']), '', dtype=site.dtype), site]))
    return out, lpipe, n


def fit_empty(seed):
    d, lpipe, n = with_empty()
    OUT.mkdir(parents=True, exist_ok=True)
    pipes = np.concatenate([np.arange(n), np.flatnonzero(d['thin'])])
    free, parts, out, start = np.flatnonzero(d['site'] != ''), range(STRETCHES), {}, time.time()

    def run(name, *frames):
        k = np.sort(np.concatenate(frames))
        out[name] = tuned_fit('atto', d, k, [1], seed)[1].astype(np.float32)
        print(name, len(k), 'frames', round(time.time() - start), 's', flush=True)
    run('none', pipes)
    for s in SITES:
        run(s, pipes, free[d['site'][free] != s])
    for s in parts:
        run(f'test{s}', np.arange(n), subpipe_frames(d, [k for k in parts if k != s], [s]), free)
    for b in range(len(BLOCKS)):
        run(f'block{b}', training_frames(lpipe, [b]), subpipe_frames(d, list(parts), []), free)
    np.savez_compressed(OUT / f'empty-seed{seed}.npz', **out)


def report_empty():
    d, _, _ = with_empty()
    sets = {'Lpipe': ('block', len(BLOCKS)), 'SubPipeMini': ('stretch', STRETCHES)}
    new = {s: np.load(OUT / f'empty-seed{s}.npz') for s in SEEDS}
    old = {s: np.load(OUT / f'atto-seed{s}.npz') for s in SEEDS}

    def table(runs, name, t):
        """Seed x group x (precision at 80% recall, average precision, caught, flagged, precision, macro-F1)."""
        key, count = sets[name]
        rows = []
        for r in runs.values():
            for i in range(count):
                k = np.flatnonzero(d[key] == i)
                rows.append(scores(d['y'][k], r[f"{'block' if key == 'block' else 'test'}{i}"][k], t))
        return np.array(rows).reshape(len(SEEDS), count, 6)
    pick = {}
    for v, runs in (('both', old), ('plus', new)):
        # Same threshold rule for both versions: pipe sets only, so held-back sites never choose it.
        pick[v] = float(max(np.arange(4, 97, 2) / 100, key=lambda t: sum(table(runs, g, t)[..., 5].mean() for g in sets)))
    print('thresholds', pick)
    ok = []
    for g in sets:
        a, b = table(old, g, pick['both']), table(new, g, pick['plus'])
        for i, m in enumerate(['P@R80', 'AP', 'caught', 'flagged', 'precision', 'macro-F1']):
            print(f'{g:12}{m:10} both {a[..., i].mean():.3f}  plus pipe-free {b[..., i].mean():.3f}  by group', b[..., i].mean(0).round(3), 'by seed', b[..., i].mean(1).round(3))
        ok += [b[..., 0].mean() >= a[..., 0].mean() - .03, b[..., 2].mean() >= a[..., 2].mean() - .05]
    rate = {}
    for v in pick:
        rate[v] = np.array([[(new[s]['none' if v == 'both' else site][k] >= pick[v])[d['y'][k] == 0].mean()
                             for site in SITES for k in [np.flatnonzero(d['site'] == site)]] for s in SEEDS])
        print(f'held-back sites, empty tiles flagged, {v}: mean {rate[v].mean():.3f}', dict(zip(SITES, rate[v].mean(0).round(3).tolist())), 'by seed', rate[v].mean(1).round(3))
    a, b = rate['both'].mean(0), rate['plus'].mean(0)
    ok = [b.mean() <= a.mean() / 2, (b < a).sum() >= 5] + ok
    print('rule', [bool(x) for x in ok], 'PASS' if all(ok) else 'FAIL')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    cli.add_argument('step', choices=['frames', 'split', 'fit', 'report', 'final', 'empty', 'empty-report'])
    cli.add_argument('--seed', type=int, default=SEED)
    args = cli.parse_args()
    if args.step == 'frames':
        frames()
    elif args.step == 'fit':
        fit(args.seed)
    elif args.step == 'report':
        report()
    elif args.step == 'final':
        final(args.seed)
    elif args.step == 'empty':
        fit_empty(args.seed)
    elif args.step == 'empty-report':
        report_empty()
    else:
        d, _, n = combined()
        for s in range(STRETCHES):
            t, train = d['time'][d['stretch'] == s], subpipe_frames(d, [k for k in range(STRETCHES) if k != s], [s])
            near = np.abs(d['time'][train][:, None] - t).min()
            print(f'stretch {s}: {len(t)} test frames, {t.max() - t.min():.0f} s, {(d["y"][d["stretch"] == s] == 1).sum()} pipe tiles;',
                  f'trains on {n} Lpipe + {len(train)} SubPipeMini, nearest {near:.1f} s away')
