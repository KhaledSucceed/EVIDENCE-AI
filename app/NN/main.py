"""AIE231 | Learned wall-following decision support. Advisory only.
Sources: NN PDF pp. 989-990 FFNN; 1095-1163 ReLU/softmax; 1334-1482 backprop;
1486-1507 L2/input normalization; 1574-1576 momentum; 1605-1606 confusion;
1633 hyperparameters. Data: UCI DOI 10.24432/C57C8W (CC BY 4.0).
"""
import argparse, csv, hashlib, io, json
from pathlib import Path
import numpy as np
HERE = Path(__file__).resolve().parent
R = json.loads((HERE / 'results.json').read_text())
CLASSES = R['classes']
URL = 'https://raw.githubusercontent.com/bugsNburgers/wall-following-robot/main/data/sensor_readings_4.csv'


def download(path):
    raise ValueError('Offline review: dataset acquisition disabled. Use the existing verified local CSV.')


# 01 | The four-column input contract and the fixed class order.
def load(path):
    raw = path.read_bytes()
    if hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\x00' + raw).hexdigest() != R['git_blob_sha']:
        raise ValueError('Full dataset bytes must match the pinned source CSV')
    rows = list(csv.reader(raw.decode('ascii').splitlines()))
    X = np.array([r[:4] for r in rows], float)
    y = np.array([CLASSES.index(r[4]) for r in rows])
    if X.shape != (5456, 4) or not np.isfinite(X).all():
        raise ValueError('Invalid dataset shape or values')
    return (X, y)
# Forward pass: affine, ReLU, affine, softmax. No sensor actuator output.


# Flat layout for h > 0: W1 (4h), b1 (h), W2 (4h), b2 (4). A linear fit has 20 parameters.
def forward(x, w, h):
    z = np.maximum(0, x @ w[:4 * h].reshape(4, h) + w[4 * h:5 * h]) if h else x
    a = z @ w[5 * h:9 * h].reshape(h, 4) + w[9 * h:] if h else z @ w[:16].reshape(4, 4) + w[16:]
    e = np.exp(a - a.max(axis=1, keepdims=True))
    return (z, e / e.sum(axis=1, keepdims=True))


def predict(readings):
    if any((isinstance(v, (bool, np.bool_)) for v in np.asarray(readings, dtype=object).flat)):
        raise ValueError('Boolean is not a distance')
    raw = np.asarray(readings)
    if raw.dtype.kind not in 'iuf':
        raise ValueError('Distances must be numeric, not strings or booleans')
    x = np.asarray(readings, float)
    if x.ndim not in (1, 2) or x.shape[-1] != 4 or x.size == 0:
        raise ValueError('Expected exactly four distances per sample')
    x = x.reshape(-1, 4)
    if not np.isfinite(x).all() or (x <= 0).any() or (x > 5).any():
        raise ValueError('Expected four finite distances in (0,5] m; otherwise abstain')
    return forward(
        (x - R['mean']) / R['std'],
        np.array(R['selected']['weights']),
        R['selected']['hidden']
    )[1]


# Rows are ground truth. Columns are predictions. Loss uses one observed target per row.
def metrics(x, y, w, h):
    p = forward(x, w, h)[1]
    c = np.zeros((4, 4), int)
    np.add.at(c, (y, p.argmax(1)), 1)
    return {
        'accuracy': float(np.trace(c) / len(y)),
        'loss': float(-np.log(np.maximum(p[np.arange(len(y)), y], 1e-15)).mean()),
        'confusion': c.tolist()
    }
# Reproducible port of the manual training procedure. LCG seed and ordering identical.


def train(X, y, h, lr, epochs, l2=0, batch=64, initial_seed=42, on_batch=None, on_epoch=None):
    mu = X[:3273].mean(0)
    sd = X[:3273].std(0)
    x = (X - mu) / sd
    seed = initial_seed

    def rng():
        nonlocal seed
        seed = (1664525 * seed + 1013904223) & 0xFFFFFFFF
        return seed / 4294967296
    w = np.array([(rng() - 0.5) * 0.2 for _ in range(9 * h + 4 if h else 20)])
    v = np.zeros_like(w)
    best = None
    for ep in range(epochs):
        order = list(range(3273))
        for i in range(3272, 0, -1):
            j = int(rng() * (i + 1))
            order[i], order[j] = (order[j], order[i])
        for i in range(0, 3273, batch):
            ids = order[i:i + batch]
            a = x[ids]
            z, p = forward(a, w, h)
            p[np.arange(len(ids)), y[ids]] -= 1
            if h:
                dz = p @ w[5 * h:9 * h].reshape(h, 4).T * (z > 0)
                g = np.r_[(a.T @ dz).ravel(), dz.sum(0), (z.T @ p).ravel(), p.sum(0)]
            else:
                g = np.r_[(a.T @ p).ravel(), p.sum(0)]
            grad = g / len(ids) + l2 * w
            v = 0.9 * v + grad
            w -= lr * v
            if on_batch:
                j = ids[0]
                zz, pp = forward(x[j:j + 1], w, h)
                on_batch(dict(
                    epoch=ep + 1,
                    batch=i // batch + 1,
                    batches=(3273 + batch - 1) // batch,
                    sample_index=j,
                    raw=X[j].tolist(),
                    normalized=x[j].tolist(),
                    actual=CLASSES[y[j]],
                    activations=zz[0].tolist(),
                    probabilities=pp[0].tolist(),
                    weights=w.tolist(),
                    gradients=grad.tolist(),
                    hidden=h,
                    loss=float(-np.log(max(pp[0, y[j]], 1e-15))),
                    note='Post-update training-row activation; gradient is the batch gradient used for the update.'
                ))
        val = metrics(x[3273:4364], y[3273:4364], w, h)
        if on_epoch:
            on_epoch(ep + 1, val)
        if best is None or val['loss'] < best['validation']['loss']:
            best = {'epoch': ep + 1, 'validation': val, 'weights': w.copy()}
    best.update(hidden=h, lr=lr, epochs=epochs, l2=l2)
    best['weights'] = best['weights'].tolist()
    return best
# Course study: NN pp.1120-1141 activations, 1489-1502 L1/L2, 1535-1539 dropout,
# 1576 momentum, 1584 Adam, 1633 hyperparameter tuning. No change to frozen selected model.
STUDY = [
    ('ReLU', 'relu', 0.02, 64, 0, 0, 0, 'momentum'),
    ('Tanh', 'tanh', 0.02, 64, 0, 0, 0, 'momentum'),
    ('Sigmoid', 'sigmoid', 0.02, 64, 0, 0, 0, 'momentum'),
    ('Leaky ReLU', 'leaky', 0.02, 64, 0, 0, 0, 'momentum'),
    ('ELU', 'elu', 0.02, 64, 0, 0, 0, 'momentum'),
    ('SiLU', 'silu', 0.02, 64, 0, 0, 0, 'momentum'),
    ('Dropout', 'relu', 0.02, 64, 0.25, 0, 0, 'momentum'),
    ('L1', 'relu', 0.02, 64, 0, 0.0005, 0, 'momentum'),
    ('L2', 'relu', 0.02, 64, 0, 0, 0.001, 'momentum'),
    ('Adam', 'relu', 0.003, 64, 0, 0, 0, 'adam'),
    ('Batch 32', 'relu', 0.02, 32, 0, 0, 0, 'momentum'),
    ('Learning rate .005', 'relu', 0.005, 64, 0, 0, 0, 'momentum')
]


def activation(a, kind):
    if kind == 'tanh':
        z = np.tanh(a)
        return (z, 1 - z * z)
    if kind == 'sigmoid':
        z = 1 / (1 + np.exp(-a))
        return (z, z * (1 - z))
    if kind == 'leaky':
        return (np.maximum(0.01 * a, a), np.where(a > 0, 1, 0.01))
    if kind == 'elu':
        return (
            np.where(a > 0, a, np.expm1(np.minimum(a, 0))),
            np.where(a > 0, 1, np.exp(np.minimum(a, 0)))
        )
    if kind == 'silu':
        z = 1 / (1 + np.exp(-a))
        return (a * z, z + a * z * (1 - z))
    return (np.maximum(0, a), (a > 0).astype(float))


def study(X, y, configs=STUDY, epochs=70, initial_seed=42):
    """Validation experiments only. Augmentation cannot advance the shuffle stream."""
    x = (X - X[:3273].mean(0)) / X[:3273].std(0)
    results = []
    for name, kind, lr, batch, drop, l1, l2, opt in configs:
        seed = initial_seed
        mask_rng = np.random.default_rng(np.random.SeedSequence([initial_seed, 25]))

        def rng():
            nonlocal seed
            seed = (1664525 * seed + 1013904223) & 0xFFFFFFFF
            return seed / 4294967296
        h = 12
        w = np.array([(rng() - 0.5) * 0.2 for _ in range(112)])
        v = np.zeros_like(w)
        m = v.copy()
        step = 0
        best = None
        curve = []

        def calc(a, training=False):
            z, d = activation(a @ w[:48].reshape(4, 12) + w[48:60], kind)
            if training and drop:
                mask = (mask_rng.random(z.shape) >= drop) / (1 - drop)
                z = z * mask
                d = d * mask
            o = z @ w[60:108].reshape(12, 4) + w[108:]
            e = np.exp(o - o.max(1, keepdims=True))
            return (z, d, e / e.sum(1, keepdims=True))
        for ep in range(epochs):
            order = list(range(3273))
            for i in range(3272, 0, -1):
                j = int(rng() * (i + 1))
                order[i], order[j] = (order[j], order[i])
            norms = []
            for i in range(0, 3273, batch):
                ids = order[i:i + batch]
                a = x[ids]
                z, d, p = calc(a, True)
                p[np.arange(len(ids)), y[ids]] -= 1
                dz = p @ w[60:108].reshape(12, 4).T * d
                g = np.r_[
                    (a.T @ dz).ravel(), dz.sum(0), (z.T @ p).ravel(), p.sum(0)
                ] / len(ids) + l2 * w + l1 * np.sign(w)
                norms.append(float(np.linalg.norm(g)))
                step += 1
                if opt == 'adam':
                    m = 0.9 * m + 0.1 * g
                    v = 0.999 * v + 0.001 * g * g
                    w -= lr * (m / (1 - 0.9 ** step)) / (np.sqrt(v / (1 - 0.999 ** step)) + 1e-08)
                else:
                    v = 0.9 * v + g
                    w -= lr * v
            _, _, p = calc(x[3273:4364])
            t = y[3273:4364]
            loss = float(-np.log(np.maximum(p[np.arange(len(t)), t], 1e-15)).mean())
            acc = float((p.argmax(1) == t).mean())
            if ep % 10 == 0 or ep == epochs - 1:
                curve.append([ep + 1, loss, acc, float(np.mean(norms))])
            if best is None or loss < best['validation_loss']:
                best = dict(name=name, epoch=ep + 1, validation_loss=loss, validation_accuracy=acc)
        best.update(
            curve=curve,
            seed=initial_seed,
            activation=kind,
            lr=lr,
            batch=batch,
            dropout=drop,
            l1=l1,
            l2=l2,
            optimizer=opt,
            updates=step,
            comparison='Learning rate and optimizer differ' if opt == 'adam' else 'Update count differs' if batch != 64 else 'See full configuration. Validation result only.'
        )
        results.append(best)
    return results
AXES = ['Front', 'Left', 'Right', 'Back']


# 03 | Read the same weights as predict(). Keep an edited row separate from labelled data.
def trace_for(readings, label=None, index=None):
    """One four-distance observation in metres. Label is supplied only for a known row."""
    if np.asarray(readings).shape != (4,):
        raise ValueError('Provide one flat set of four distances in metres.')
    prob = predict(readings)[0]
    x = (np.asarray(readings, float) - R['mean']) / R['std']
    h = R['selected']['hidden']
    w = np.asarray(R['selected']['weights'])
    W1, b1 = (w[:4 * h].reshape(4, h), w[4 * h:5 * h])
    W2, b2 = (w[5 * h:9 * h].reshape(h, 4), w[9 * h:])
    a = x @ W1 + b1
    z = np.maximum(a, 0)
    logits = z @ W2 + b2
    result = dict(
        source='Held-out UCI observation' if index is not None else 'Entered distances, no measured label',
        record_index=index,
        axis_order=AXES,
        units='metres',
        raw=list(map(float, readings)),
        raw_metres=list(map(float, readings)),
        normalized=x.tolist(),
        mean=R['mean'],
        std=R['std'],
        weights=w.tolist(),
        hidden=h,
        W1=W1.tolist(),
        b1=b1.tolist(),
        W2=W2.tolist(),
        b2=b2.tolist(),
        hidden_preactivation=a.tolist(),
        hidden_activation=z.tolist(),
        activations=z.tolist(),
        logits=logits.tolist(),
        probabilities=prob.tolist(),
        classes=CLASSES,
        actual=None,
        predicted=CLASSES[int(prob.argmax())],
        motor_output=False,
        note='Frozen 4–12–4 candidate. Probabilities describe the classifier. No physical driving or safety validation.'
    )
    if label is not None:
        # Categorical CE + softmax. Evaluate the derivative for explanation only.
        dout = prob.copy()
        dout[label] -= 1
        dh = W2 @ dout * (a > 0)
        result.update(
            actual=CLASSES[int(label)],
            cross_entropy=float(-np.log(prob[label])),
            output_gradient=dout.tolist(),
            hidden_gradient=dh.tolist(),
            dW1=np.outer(x, dh).tolist(),
            db1=dh.tolist(),
            dW2=np.outer(z, dout).tolist(),
            db2=dout.tolist()
        )
    return result


def scientific_trace(index=0):
    """Historical 24-row teaching sample. sample_index and CSV record index are distinct."""
    if type(index) is not int or not 0 <= index < len(R['sample']):
        raise ValueError('Teaching sample index must be 0–23.')
    row = R['sample'][index]
    return dict(trace_for(row[1:5], int(row[5]), int(row[0])), sample_index=index)


def heldout_trace(index):
    """Zero-based data index, checked against the pinned source."""
    if type(index) is not int or not 4364 <= index < 5456:
        raise ValueError('Choose a held-out row between 4364 and 5455, zero-based.')
    X, y = load(HERE / 'sensor_readings_4.csv')
    return trace_for(X[index], int(y[index]), index)


def change_neighbours():
    """Post-hoc error counts beside label changes, within the final split only.

    An adjacent pair with different recorded labels marks both rows. A short
    segment can touch two changes but is counted once. No time interval,
    physical mechanism, motor motion or ground-truth trajectory is inferred.
    """
    start = 4364
    path = HERE / 'sensor_readings_4.csv'
    X, y = load(path)
    truth = y[start:]
    scores = predict(X[start:])
    model = scores.argmax(axis=1)
    wrong = truth != model
    switches = np.flatnonzero(truth[1:] != truth[:-1]) + 1
    near = np.zeros(truth.shape, bool)
    near[switches - 1] = True
    near[switches] = True

    def count(mask):
        n = int(mask.sum())
        errors = np.flatnonzero(wrong & mask)
        return dict(n=n, errors=len(errors), rate=len(errors) / n if n else None,
                    rows_with_error=(start + errors).tolist())

    return dict(
        task='Recorded wall-following classifications',
        protocol='Post-hoc. Count each endpoint of a change in consecutive test labels once. '
                 'Test rows only, original order and nine-decimal frozen parameters.',
        limits='The rows are ordered and correlated. The groups were inspected after evaluation. '
               'These descriptive counts do not measure reaction time or establish a cause.',
        weights=hashlib.sha256((HERE / 'results.json').read_bytes()).hexdigest(),
        dataset=hashlib.sha256(path.read_bytes()).hexdigest(),
        split=[start, len(X)], classes=CLASSES, motor_output=False,
        changed_at=(start + switches).tolist(),
        rows_at_changes=(start + np.flatnonzero(near)).tolist(),
        touches_change=count(near), elsewhere=count(~near),
        detail=[dict(index=j, readings=X[j].tolist(), truth=int(y[j]),
                     predicted=int(model[j-start]), probabilities=scores[j-start].tolist())
                for j in range(5059, 5070)]
    )


def one_centimetre():
    """Study one frozen mistake with 101 model queries, keeping the other axes fixed.

    NN PDF pp. 1122, 1124–1126. ReLU is linear on each side of zero. A given
    hidden preactivation varies linearly with the front reading on this segment.
    No sign change at the endpoints means the logits are affine throughout.
    """
    high = heldout_trace(5064)
    low = trace_for([0.89, *high['raw'][1:]])
    if high['raw'][0] != 0.90 or high['actual'] != CLASSES[2]:
        raise ValueError('The stored trace for row 5064 has changed.')
    active = np.array(high['hidden_preactivation']) > 0
    if not np.array_equal(active, np.array(low['hidden_preactivation']) > 0):
        raise ValueError('The ReLU pattern changes. A single linear segment is invalid.')
    fwd, right = 0, 2
    start = np.array(low['logits'])
    change = np.array(high['logits']) - start
    left_gap = float(start[fwd] - start[right])
    slope = float(change[fwd] - change[right])
    if not (left_gap < 0 < left_gap + slope):
        raise ValueError('The two leading scores no longer reverse on this interval.')
    crossing = 89 - left_gap / slope
    at_tie = start + (crossing - 89) * change
    if max(at_tie[1], at_tie[3]) >= at_tie[fwd]:
        raise ValueError('The crossing is not the largest score.')
    samples = np.tile(high['raw'], (101, 1))
    samples[:, 0] = np.arange(8900, 9001) / 10000
    scores = predict(samples)
    winners = scores.argmax(axis=1)
    cuts = np.flatnonzero(winners[:-1] != winners[1:])
    if len(cuts) != 1 or set(winners.tolist()) != {fwd, right}:
        raise ValueError('A unique class transition was expected.')
    cut = int(cuts[0])
    return dict(
        row=5064, raw_metres=high['raw'], recorded_label=high['actual'],
        classes=CLASSES, probabilities=scores.tolist(),
        first_cm=89, step_cm=0.01, bracket_indices=[cut, cut+1],
        margin_at_89=left_gap, slope_per_cm=slope, crossing_cm=crossing,
        active_units=(np.flatnonzero(active)+1).tolist(), tied_logits=at_tie.tolist(),
        tied_scores=predict([crossing / 100, *high['raw'][1:]])[0].tolist(),
        motor_output=False,
        limit='A local sensitivity calculation on the frozen weights. Only 90 cm is recorded. '
              'The grid is a numerical choice, with no claim about a sensor or a trajectory.'
    )


def scalar_lesson():
    """NN computational graph notebook, cells 1 and 3. The 0.1 step is our teaching choice."""
    import math
    x, w, b, y = (1.1, 2.2, 0.0, 1.0)

    def loss(w, b):
        return math.log1p(math.exp(-(x * w + b)))
    z = x * w + b
    p = 1 / (1 + math.exp(-z))
    dw, db = ((p - y) * x, p - y)
    return dict(
        x=x,
        w=w,
        b=b,
        y=y,
        z=z,
        a=p,
        cross_entropy=loss(w, b),
        dw=dw,
        db=db,
        eta=0.1,
        new_w=w - 0.1 * dw,
        new_b=b - 0.1 * db,
        updated_loss=loss(w - 0.1 * dw, b - 0.1 * db),
        purpose='Separate binary teaching example. No update to the navigation candidate.'
    )


def sensitivity():
    """Controlled coordinate change, not a sensor calibration or additional dataset."""
    X, y = load(HERE / 'sensor_readings_4.csv')
    X, y = (X[4364:], y[4364:])
    p = predict(X)
    base = p.argmax(1)
    rows = []
    for axis, name in enumerate(AXES):
        for delta in (-0.01, 0.01):
            trial = X.copy()
            trial[:, axis] += delta
            valid = (trial[:, axis] > 0) & (trial[:, axis] <= 5)
            changed = predict(trial[valid]).argmax(1) != base[valid]
            ids = (np.where(valid)[0][changed] + 4364).tolist()
            rows.append(dict(
                axis=name,
                delta_metres=delta,
                eligible=int(valid.sum()),
                excluded=int((~valid).sum()),
                changed=len(ids),
                changed_zero_based_indices=ids
            ))
    return dict(
        protocol='One fixed ±1 cm perturbation per axis per eligible held-out row. Exclude out-of-range pairs. No fitting, tuning or estimate of physical noise.',
        axes=AXES,
        conditions=rows,
        errors=(np.where(base != y)[0] + 4364).tolist()
    )


# 04 | Optional framework comparison. The independent scalar check lives in tests/nn_bench.py.
def gradient_check():
    # NN pp.1334-1482: chain rule; verify manual gradient against Autograd.
    try:
        import torch
        if not hasattr(torch, 'tensor'):
            raise ImportError('Incomplete PyTorch distribution')
    except ImportError as exc:
        raise RuntimeError('PyTorch autograd unavailable. The independent finite-difference test is in tests/nn_bench.py.') from exc
    a = np.array([[0.2, -0.7, 1.2, 0.4], [-0.1, 0.5, 0.3, -0.4]], float)
    y = np.array([0, 2])
    w = np.array(R['selected']['weights'], float)
    z, p = forward(a, w, 12)
    p[np.arange(len(y)), y] -= 1
    dz = p @ w[60:108].reshape(12, 4).T * (z > 0)
    g = np.r_[(a.T @ dz).ravel(), dz.sum(0), (z.T @ p).ravel(), p.sum(0)] / len(y)
    t = torch.tensor(w, dtype=torch.float64, requires_grad=True)
    xx = torch.tensor(a)
    logits = torch.relu(xx @ t[:48].reshape(4, 12) + t[48:60]) @ t[60:108].reshape(12, 4) + t[108:]
    loss = torch.nn.functional.cross_entropy(logits, torch.tensor(y))
    loss.backward()
    return float(np.max(np.abs(g - t.grad.numpy())))


def lidar_sectors(scan):
    """Minimum per 60-degree arc. 0 front, +90 left, -90 right, 180 back.
    This exercise checks a format, not transfer between LiDAR and UCI ultrasonics.
    """
    if not isinstance(scan, (tuple, list)) or not scan:
        raise ValueError('Provide [angle in degrees, distance in metres] pairs.')
    buckets = [[] for _ in AXES]
    for point in scan:
        if not isinstance(point, (tuple, list)) or len(point) != 2 or any((type(n) not in (int, float) for n in point)):
            raise ValueError('Each scan reading must contain exactly two numbers.')
        angle, distance = point
        if not np.isfinite(float(angle)) or not 0 < distance <= 5:
            raise ValueError('Non-finite angle or distance outside (0,5] metres.')
        for j, center in enumerate((0, 90, -90, 180)):
            if abs((angle - center + 180) % 360 - 180) <= 30:
                buckets[j].append(float(distance))
    if not all(buckets):
        raise ValueError('Missing reading in a required sector.')
    return list(map(min, buckets))


def read_request(path, intent, target):
    """Optional integration. Standalone inference does not require the NLP project."""
    import importlib.util
    module = HERE.parent / 'NLP' / 'main.py'
    if not module.is_file():
        raise ValueError('Reviewing an advisory file requires the local mission interface.')
    spec = importlib.util.spec_from_file_location('evidence_request', module)
    interface = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(interface)
    return interface.read_advisory_file(path, intent, target)


def demo():
    import tkinter as tk
    from tkinter import ttk
    root = tk.Tk()
    root.title('EVIDENCE-AI | NN navigation advisor')
    root.geometry('650x460')
    root.configure(bg='#111827')
    tk.Label(
        root,
        text='Navigation intelligence',
        font=('Arial', 24, 'bold'),
        fg='white',
        bg='#111827'
    ).pack(pady=16)
    f = ttk.Frame(root)
    f.pack()
    e = []
    for j, name in enumerate(['Front', 'Left', 'Right', 'Back']):
        ttk.Label(f, text=name + ' (m)').grid(row=0, column=j, padx=5)
        a = ttk.Entry(f, width=12)
        a.grid(row=1, column=j, padx=5)
        e.append(a)
    out = tk.Label(root, fg='white', bg='#111827', font=('Arial', 16), wraplength=600)
    out.pack(pady=18)
    idx = [0]

    def run(expected=None):
        try:
            p = predict([float(a.get()) for a in e])[0]
            out.config(text=f'Advisory: {CLASSES[p.argmax()]}\n' + ' | '.join((
                f'{n}: {v:.1%}' for n,
                v in zip(CLASSES, p)
            )) + (f'\nRecorded action: {expected}' if expected else '') + '\nNo motor commands.')
        except Exception as ex:
            out.config(text=str(ex))

    def sample():
        row = R['sample'][idx[0] % len(R['sample'])]
        idx[0] += 1
        for a, v in zip(e, row[1:5]):
            a.delete(0, 'end')
            a.insert(0, str(v))
        run(CLASSES[row[5]])
    ttk.Button(root, text='Predict', command=run).pack(pady=4)
    ttk.Button(root, text='Next real held-out sample', command=sample).pack(pady=4)

    def experiments():
        win = tk.Toplevel(root)
        win.title('Historical exploratory configurations — not fully course-certified')
        win.geometry('780x560')
        t = tk.Text(win, font=('Consolas', 11), wrap='word')
        t.pack(fill='both', expand=True)
        t.insert('end', json.dumps(R.get('navigation_study', {}), indent=2))
        t.configure(state='disabled')
    # Historical study remains in results.json and explicit --study mode.
    ttk.Label(
        root,
        text=f"Saved historical UCI test: {R['selected']['test_accuracy']:.2%}\nUltrasound domain; LiDAR transfer not tested."
    ).pack(pady=12)
    sample()
    root.mainloop()


# 05 | Local demonstration host. No motors, device control, or additional scientific model.
def studio(port=8765, data=None):
    """Optional localhost developer UI. No extra scientific Python source."""
    from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
    import threading, time, functools
    root = HERE.parent / 'Studio'
    data = Path(data or HERE / 'sensor_readings_4.csv')
    if not (root / 'index.html').is_file():
        raise ValueError('Studio folder not found beside NN folder')
    state = {'status': 'idle', 'snapshot': None, 'curve': [], 'error': None, 'config': None}
    lock = threading.RLock()
    gate = threading.Event()
    gate.set()
    stop = threading.Event()

    def set_state(**kw):
        with lock:
            state.update(kw)

    def training(cfg):
        try:
            X, y = load(data)
            import uuid
            history = HERE / 'training_history' / ('run-' + uuid.uuid4().hex + '.jsonl')
            history.parent.mkdir(exist_ok=True)
            set_state(history_file=history.name)

            def batch_hook(record):
                if stop.is_set():
                    raise InterruptedError('Stopped by developer')
                gate.wait()
                if stop.is_set():
                    raise InterruptedError('Stopped by developer')
                with lock:
                    state['snapshot'] = record
                with history.open('a', encoding='utf-8') as f:
                    f.write(json.dumps(record, allow_nan=False) + '\n')
                time.sleep(cfg['delay_ms'] / 1000)

            def epoch_hook(ep, val):
                with lock:
                    state['curve'].append({
                        'epoch': ep,
                        'accuracy': val['accuracy'],
                        'loss': val['loss']
                    })
            best = train(
                X, y, cfg['hidden'], cfg['lr'], cfg['epochs'], 0, batch=cfg['batch'],
                initial_seed=cfg['seed'], on_batch=batch_hook, on_epoch=epoch_hook
            )
            set_state(status='completed', best=best)
        except InterruptedError as exc:
            set_state(status='stopped', error=str(exc))
        except Exception as exc:
            set_state(status='error', error=str(exc))

    def data_status():
        if not data.is_file():
            return (False, 'Pinned full UCI CSV not found.')
        try:
            load(data)
            return (True, 'Pinned 5,456-row UCI dataset verified.')
        except Exception as exc:
            return (False, str(exc))
    # Use the existing independent course modules; no duplicate scientific implementation.
    import importlib.util, base64, os
    modules = {}
    module_lock = threading.Lock()

    def course_module(name):
        with module_lock:
            if name not in modules:
                spec = importlib.util.spec_from_file_location(
                    'evidence_' + name,
                    HERE.parent / name / 'main.py'
                )
                module = importlib.util.module_from_spec(spec)
                spec.loader.exec_module(module)
                modules[name] = module
            return modules[name]
    # Local evidence routes. CPU demonstrations only. Tokens are short-lived and
    # single-use, bound to every field of the interpreted request, including uploads.
    import secrets, uuid, hmac, ast
    pending = {}
    owner_lock = threading.Lock()

    def mission_api(q):
        text = q.get('text')
        if not isinstance(text, str) or not text.strip() or len(text) > 500:
            raise ValueError('Provide a request of 1–500 characters.')
        keys = {'text', 'readings', 'mode', 'image_base64', 'case', 'confirmed', 'ticket', 'session'}
        if set(q) - keys or type(q.get('confirmed', False)) is not bool:
            raise ValueError('Unsupported field or confirmation value.')
        session = q.get('session', '')
        if not isinstance(session, str) or len(session) > 96:
            raise ValueError('Invalid review session.')
        nlp = course_module('NLP')
        m = nlp.mission(text)
        result = {
            'language': m,
            'suggestion': nlp.learned_intent(text) if nlp.token_input(text) else None,
            'execution': None,
            'motor_output': False,
            'confirmation_required': False
        }
        # A learned suggestion can never authorize action. A new query in the same
        # browser session cancels that tab's earlier pending ticket.
        supplied = q.get('ticket')
        payload = {k: v for k, v in q.items() if k not in ('confirmed', 'ticket')}
        signature = hashlib.sha256(json.dumps(
            payload, sort_keys=True, allow_nan=False, separators=(',', ':')
        ).encode()).hexdigest()
        actionable = m.get('status') == 'accepted' and m.get('intent') in ('enhance', 'navigate')
        with owner_lock:
            now = time.monotonic()
            for k, (until, _, owner) in list(pending.items()):
                if until < now or (session and session == owner and (not q.get('confirmed'))):
                    pending.pop(k, None)
            if q.get('confirmed'):
                if not isinstance(supplied, str):
                    raise ValueError('Analyze the request first, then confirm the unchanged proposal.')
                record = pending.pop(supplied, None)
                if not actionable or not record or (not hmac.compare_digest(signature, record[1])):
                    raise ValueError('That proposal expired, changed, or was already used. Analyze it again.')
            elif actionable:
                if len(pending) >= 128:
                    pending.pop(next(iter(pending)))
                ticket = secrets.token_urlsafe(28)
                pending[ticket] = (now + 120, signature, session)
                result.update(confirmation_required=True, ticket=ticket, expires_in_seconds=120)
                return result
            else:
                return result
        if m['intent'] == 'navigate':
            raw = q.get('readings')
            if not isinstance(raw, list) or len(raw) != 4:
                raise ValueError('Four distance readings required.')
            prediction = trace_for(raw)
            result['execution'] = dict(
                type='advisory',
                readings=raw,
                predicted=prediction['predicted'],
                probabilities=dict(zip(CLASSES, prediction['probabilities'])),
                note='Frozen model only. No motor commands.'
            )
        else:
            result['execution'] = course_module('DIP').inspect_image({k: q[k] for k in (
                'case',
                'image_base64',
                'mode'
            ) if k in q})
        return result

    def source_view(course):
        if course not in ('NN', 'NLP', 'DIP'):
            raise ValueError('Select an existing course.')
        path = HERE.parent / course / 'main.py'
        content = path.read_text('utf8')
        symbols = [dict(
            name=n.name,
            start=n.lineno,
            end=n.end_lineno
        ) for n in ast.parse(content).body if isinstance(n, (ast.ClassDef, ast.FunctionDef))]
        return dict(
            path=course + '/main.py',
            sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
            symbols=symbols,
            source=content
        )

    def studio_call(path, q):
        if path == '/api/mission':
            return mission_api(q)
        if path == '/api/infer':
            if set(q) == {'index'}:
                return heldout_trace(q['index'])
            if set(q) != {'readings'} or not isinstance(q.get('readings'), list):
                raise ValueError('Choose exactly one recorded index or four entered distances.')
            return trace_for(q['readings'])
        if path == '/api/inspect':
            if set(q) - {'case', 'image_base64', 'mode', 'x', 'y', 'stages'}:
                raise ValueError('Unsupported image setting.')
            return course_module('DIP').inspect_image(q)
        if path == '/api/withdraw':
            sid = q.get('session')
            if set(q) != {'session'} or not isinstance(sid, str) or not 1 <= len(sid) <= 96:
                raise ValueError('Specify a review session.')
            # Cancel through the same session-bound path. No output is produced.
            return mission_api({'text': 'Cancel', 'session': sid})
        if path == '/api/source':
            return source_view(q.get('course'))
        if path == '/api/concept':
            kind = q.get('example')
            if set(q) - {'example', 'text'}:
                raise ValueError('Unsupported teaching input.')
            if kind == 'crossing':
                return one_centimetre()
            if kind == 'scalar':
                return scalar_lesson()
            if kind == 'patch':
                return course_module('DIP').scientific_trace()
            # Text analysis is read-only. Only /api/mission can create
            # a review ticket and it must be confirmed in a separate request.
            if kind == 'tokens':
                t = q.get('text')
                if not isinstance(t, str) or len(t) > 500:
                    raise ValueError('Use a short question.')
                return course_module('NLP').scientific_trace(t)
            raise ValueError('Choose a supported teaching example.')
        raise ValueError('Unknown route.')

    # Bound simultaneously active scientific requests on the local desktop.
    # This controls request work, not listening threads or the separate training job.
    active_limit = 4
    slots = threading.BoundedSemaphore(active_limit)

    class Handler(SimpleHTTPRequestHandler):

        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(root), **kw)

        def log_message(self, *args):
            pass

        def json_reply(self, obj, status=200):
            payload = json.dumps(obj, allow_nan=False).encode()
            self.send_response(status)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Request-ID', uuid.uuid4().hex)
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def list_directory(self, path):
            return self.send_error(404)

        def do_GET(self):
            if self.path == '/api/status':
                ready, detail = data_status()
                return self.json_reply({
                    'python': True,
                    'dataset_ready': ready,
                    'dataset_detail': detail,
                    'max_active_requests': active_limit,
                    'classes': CLASSES,
                    'frozen_hidden': R['selected']['hidden']
                })
            if self.path == '/api/train/state':
                with lock:
                    return self.json_reply(state)
            if self.path == '/api/train/history':
                with lock:
                    name = state.get('history_file')
                if not name:
                    return self.json_reply({'error': 'No history yet'}, 404)
                p = HERE / 'training_history' / name
                if not p.exists():
                    return self.json_reply({'error': 'No batches yet'}, 404)
                payload = p.read_bytes()
                self.send_response(200)
                self.send_header('Content-Type', 'application/x-ndjson')
                self.send_header('Content-Disposition', 'attachment; filename=' + name)
                self.send_header('Content-Length', str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)
                return
            if self.path.startswith('/api/'):
                return self.json_reply({'error': 'Unknown API'}, 404)
            return super().do_GET()

        def do_POST(self):
            # Wait in the request thread for a free slot. A failed computation
            # always releases its slot. GET requests can still read run status.
            with slots:
                return self.handle_operation()

        def handle_operation(self):
            try:
                # Same-origin local developer session only; no remote control or motor output.
                origin = self.headers.get('Origin')
                if origin not in (None, f'http://127.0.0.1:{port}', f'http://localhost:{port}'):
                    return self.json_reply({'error': 'Cross-origin request refused'}, 403)
                if self.headers.get_content_type() != 'application/json':
                    return self.json_reply({'error': 'Use JSON for this local request.'}, 415)
                size = int(self.headers.get('Content-Length', '0'))
                limit = 4200000 if self.path in ('/api/mission', '/api/inspect') else 32000
                if size > limit:
                    raise ValueError('Request too large')
                if size < 0:
                    raise ValueError('Invalid content length')

                def invalid(value):
                    raise ValueError('Use finite JSON numbers.')
                q = json.loads(self.rfile.read(size), parse_constant=invalid)
                if not isinstance(q, dict):
                    raise ValueError('Expected a JSON object')
                if self.path in (
                    '/api/mission', '/api/infer', '/api/inspect', '/api/withdraw', '/api/source',
                    '/api/concept'
                ):
                    return self.json_reply(studio_call(self.path, q))
                if self.path == '/api/train/start':
                    ready, detail = data_status()
                    if not ready:
                        raise ValueError(detail + ' Place sensor_readings_4.csv in NN/ before training.')
                    if any((type(q.get(k)) is not int for k in ('hidden', 'epochs', 'batch', 'seed'))) or type(q.get('delay_ms', 0)) is not int or type(q.get('lr')) not in (int, float):
                        raise ValueError('Use integer training settings and a finite numeric learning rate.')
                    cfg = {
                        'hidden': int(q['hidden']),
                        'lr': float(q['lr']),
                        'epochs': int(q['epochs']),
                        'batch': int(q['batch']),
                        'seed': int(q['seed']),
                        'delay_ms': int(q.get('delay_ms', 0))
                    }
                    if not (1 <= cfg['hidden'] <= 64 and 0.0001 <= cfg['lr'] <= 0.1 and (1 <= cfg['epochs'] <= 200) and (8 <= cfg['batch'] <= 256) and (0 <= cfg['seed'] <= 4294967295) and (0 <= cfg['delay_ms'] <= 1000)):
                        raise ValueError('Parameters outside supported studio bounds')
                    with lock:
                        if state['status'] in ('running', 'paused'):
                            raise ValueError('Training already active')
                        stop.clear()
                        gate.set()
                        state.clear()
                        state.update(status='running', snapshot=None, curve=[], config=cfg, error=None)
                        threading.Thread(target=training, args=(cfg,), daemon=True).start()
                    return self.json_reply({'status': 'running'})
                if self.path == '/api/train/control':
                    action = q.get('action')
                    with lock:
                        if state['status'] not in ('running', 'paused'):
                            raise ValueError('No active training')
                        if action == 'pause':
                            gate.clear()
                            state['status'] = 'paused'
                        elif action == 'resume':
                            gate.set()
                            state['status'] = 'running'
                        elif action == 'stop':
                            stop.set()
                            gate.set()
                        else:
                            raise ValueError('Unknown control')
                    return self.json_reply({'status': state['status']})
                if self.path == '/api/dataset/download':
                    if not data.exists():
                        raise ValueError('Offline review: downloads disabled by user instruction.')
                    if data.exists():
                        ready, detail = data_status()
                        if not ready:
                            raise ValueError('Existing CSV is not the pinned version. Move it aside manually; no overwrite.')
                    else:
                        download(data)
                    ready, detail = data_status()
                    return self.json_reply({'dataset_ready': ready, 'dataset_detail': detail})
                return self.json_reply({'error': 'Unknown API'}, 404)
            except (ValueError, TypeError, KeyError, IndexError, OverflowError) as exc:
                return self.json_reply({'error': str(exc)}, 400)
            except ImportError as exc:
                package = (exc.name or '').split('.')[0]
                label = package if package in {'cv2','numpy','skimage','scipy','nltk'} else 'A Python dependency'
                return self.json_reply({'error': label + ' is unavailable. Check the selected Python environment and retry.'}, 503)
            except FileNotFoundError as exc:
                missing = Path(exc.filename or '')
                label = {
                    'sensor_readings_4.csv': 'Recorded observations are missing. Restore the pinned NN CSV.',
                    'dataset.zip': 'The image archive is missing. Check the DIP data path.',
                    'model.json': 'The fitted Mission model is missing. Restore the reviewed checkpoint.',
                    'evidence.json': 'The saved engineering evidence is missing.',
                }.get(missing.name, 'A local file is unavailable. Check the project resource map.')
                if missing.name == 'main.py' and missing.parent.name in ('DIP', 'NLP'):
                    label = 'The ' + missing.parent.name + ' course module is missing. Restore its main.py file.'
                return self.json_reply({'error': label}, 503)
            except OSError:
                return self.json_reply({'error': 'Unable to read a local resource. Check file access and retry.'},503)
            except Exception as exc:
                return self.json_reply({'error': str(exc)}, 500)
    server = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    port = server.server_port
    print(f'EVIDENCE AI   http://127.0.0.1:{port}/', flush=True)
    if os.environ.get('EVIDENCE_OPEN_BROWSER') == '1':
        import webbrowser
        threading.Timer(0.5, lambda: webbrowser.open(f'http://127.0.0.1:{port}/')).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        stop.set()
        gate.set()
        server.server_close()


# 06 | Supplemental diagnostics and CLI. These never replace the selected weights.
def academic_study():
    """NN PDF pp.1120-1131,1489-1502,1535-1539,1574-1585,1660-1669."""
    import time
    X, y = load(HERE / 'sensor_readings_4.csv')
    errors = {}
    a = np.array([-2.0, -0.4, 0.5, 2.0])
    eps = 1e-05
    for k in ('relu', 'tanh', 'sigmoid', 'leaky', 'elu', 'silu'):
        v, g = activation(a, k)
        fd = (activation(a + eps, k)[0] - activation(a - eps, k)[0]) / (2 * eps)
        errors[k] = float(np.max(abs(g - fd)))
        if not errors[k] < 1e-06:
            raise ArithmeticError(f'{k} did not pass the derivative comparison.')
    # L2 convention: lambda/2 * sum(w^2), including biases in historical study;
    # keep it explicit rather than silently equating it to every library convention.
    configs = STUDY
    result = study(X, y, configs, epochs=70)
    if not all((np.isfinite(r['validation_loss']) for r in result)):
        raise ArithmeticError('A validation run returned a non-finite loss.')
    R2 = json.loads((HERE / 'reproduction.json').read_text())
    x = (X - X[:3273].mean(0)) / X[:3273].std(0)
    efficiency = []
    for c in R2['configurations']:
        w = np.array(c['weights'])
        h = c['hidden']
        for _ in range(20):
            forward(x[3273:3274], w, h)
        timings = []
        for _ in range(500):
            t = time.perf_counter_ns()
            forward(x[3273:3274], w, h)
            timings.append(time.perf_counter_ns() - t)
        efficiency.append({
            'hidden': h,
            'l2': c['l2'],
            'parameters': len(w),
            'float32_parameter_bytes': len(w) * 4,
            'median_desktop_forward_microseconds': float(np.median(timings) / 1000),
            'validation_accuracy': c['validation']['accuracy'],
            'validation_loss': c['validation']['loss']
        })
    return {
        'protocol': 'Same ordered split, 70 epochs and same initial seed. Dropout uses a separate random stream so the shuffle order stays aligned. Validation only. Batch size changes the update count. Adam uses a different learning rate. Penalties include biases. Timings are desktop Python only.',
        'activation_finite_difference_max_error': errors,
        'study': result,
        'efficiency': efficiency,
        'frozen_model_unchanged': True
    }


def academic_extra():
    """NN pp.1164-1484 computation graph; 1597-1614 classification metrics."""
    a = np.array([[0.2, -0.7, 1.2, 0.4], [-0.1, 0.5, 0.3, -0.4]], float)
    y = np.array([0, 2])
    w = np.array(R['selected']['weights'], float)
    z, p = forward(a, w, 12)
    p[np.arange(len(y)), y] -= 1
    dz = p @ w[60:108].reshape(12, 4).T * (z > 0)
    g = np.r_[(a.T @ dz).ravel(), dz.sum(0), (z.T @ p).ravel(), p.sum(0)] / len(y)

    def loss(v):
        p = forward(a, v, 12)[1]
        return float(-np.log(p[np.arange(len(y)), y]).mean())
    fd = []
    for i in range(len(w)):
        d = np.zeros_like(w)
        d[i] = 1e-05
        fd.append((loss(w + d) - loss(w - d)) / 2e-05)
    err = float(np.max(abs(g - fd)))
    if not err < 1e-06:
        raise ArithmeticError('The full gradient comparison failed.')
    cm = np.array(json.loads((HERE / 'reproduction.json').read_text())['selected_test']['confusion'])
    classes = []
    for i, n in enumerate(CLASSES):
        pre = cm[i, i] / max(1, cm[:, i].sum())
        rec = cm[i, i] / max(1, cm[i].sum())
        f = 2 * pre * rec / max(1e-12, pre + rec)
        classes.append({
            'class': n,
            'precision': float(pre),
            'recall': float(rec),
            'f1': float(f),
            'support': int(cm[i].sum())
        })
    return {
        'full_gradient_check': {
            'parameters': len(w),
            'max_absolute_error': err,
            'pass': True,
            'note': 'Finite differences on two numerical examples, no PyTorch claim.'
        },
        'per_class': classes,
        'macro_f1': float(np.mean([r['f1'] for r in classes])),
        'note': 'Metrics recomputed from preserved test confusion matrix; no retuning.'
    }
import sys as _academic_sys


if __name__ == '__main__' and _academic_sys.argv[1:] == ['--academic-extra']:
    print(json.dumps(academic_extra(), indent=2, allow_nan=False))
    raise SystemExit(0)


if __name__ == '__main__' and _academic_sys.argv[1:] == ['--academic-study']:
    print(json.dumps(academic_study(), indent=2, allow_nan=False))
    raise SystemExit(0)


if __name__ == '__main__' and _academic_sys.argv[1:] == ['--transitions']:
    print(json.dumps(change_neighbours(), indent=2, allow_nan=False))
    raise SystemExit(0)


if __name__ == '__main__' and _academic_sys.argv[1:] == ['--sensitivity']:
    print(json.dumps(sensitivity(), indent=2))
    raise SystemExit(0)


if __name__ == '__main__' and _academic_sys.argv[1:] == ['--scalar']:
    print(json.dumps(scalar_lesson(), indent=2))
    raise SystemExit(0)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--record', type=int)
    p.add_argument('--studio', action='store_true')
    p.add_argument('--port', type=int, default=8765)
    p.add_argument('--readings', nargs=4, type=float)
    p.add_argument('--verify', action='store_true')
    p.add_argument('--train', action='store_true')
    p.add_argument('--study', action='store_true')
    p.add_argument('--gradcheck', action='store_true')
    p.add_argument('--trace', type=int)
    p.add_argument(
        '--scan',
        type=Path,
        help='JSON list of [angle_degrees,distance_metres] for advisory replay'
    )
    p.add_argument('--request', type=Path)
    p.add_argument('--data', type=Path, default=HERE / 'sensor_readings_4.csv')
    a = p.parse_args()
    if a.studio:
        studio(a.port, a.data)
        raise SystemExit(0)
    elif a.request:
        read_request(a.request, 'navigate', 'navigation')
        if not (a.readings or a.scan) or a.gradcheck or a.study or a.train or a.verify or (a.trace is not None) or (a.record is not None):
            raise ValueError('Request requires readings or scan in inference mode only')
    if a.record is not None:
        print(json.dumps(heldout_trace(a.record), indent=2))
    elif a.trace is not None:
        print(json.dumps(scientific_trace(a.trace), indent=2))
    elif a.gradcheck:
        print('Manual vs Autograd max absolute error:', gradient_check())
    elif a.scan:
        print(json.dumps(dict(zip(
            CLASSES,
            predict(lidar_sectors(json.loads(a.scan.read_text())))[0].tolist()
        ))))
    elif a.study:
        if not a.data.exists():
            download(a.data)
        X, y = load(a.data)
        print(json.dumps(study(X, y), indent=2))
    elif a.train:
        if not a.data.exists():
            download(a.data)
        X, y = load(a.data)
        configs = [
            train(X, y, h, lr, ep, l2) for h,
            lr,
            ep,
            l2 in [(0, 0.02, 80, 0), (12, 0.02, 100, 0), (12, 0.02, 100, 0.001), (24, 0.015, 100, 0)]
        ]
        selected = min(configs, key=lambda c: c['validation']['loss'])
        x = (X - X[:3273].mean(0)) / X[:3273].std(0)
        result = {
            'configurations': configs,
            'selected_test': metrics(
                x[4364:],
                y[4364:],
                np.array(selected['weights']),
                selected['hidden']
            ),
            'selected': selected,
            'protocol': 'Selection by validation loss; one selected test evaluation; frozen historical weights unchanged.'
        }
        from datetime import datetime, timezone
        path = HERE / 'runs' / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S.%fZ') / 'reproduction.json'
        path.parent.mkdir(parents=True)
        path.write_text(json.dumps(result, indent=2))
        print(json.dumps(result, indent=2))
    elif a.verify:
        x = np.array(R['sample'])
        p = predict(x[:, 1:5])
        print('Replay:', int((p.argmax(1) == x[:, 5]).sum()), '/', len(x))
        if p.shape != (24, 4) or not np.allclose(p.sum(1), 1):
            raise ValueError('Replay verification failed')
    elif a.readings:
        print(json.dumps(dict(zip(CLASSES, predict(a.readings)[0].tolist()))))
    else:
        demo()
