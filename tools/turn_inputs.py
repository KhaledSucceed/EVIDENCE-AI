"""Validation-only input comparison used in The Blind Turn.

Run python -B tools/turn_inputs.py --check to repeat the twenty fits. Matches
the paired-seed experiment in the AIE231 notebook. The original trained model
is never modified. Each condition keeps all 112 parameter slots and receives
the same initial values and row order within a seed.
"""
from argparse import ArgumentParser
import json
from pathlib import Path
import sys

import numpy as np

BASE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BASE))
from app.NN import main as model  # noqa: E402

CONDITIONS = {
    "front": (1, 0, 0, 0),
    "frontLeft": (1, 1, 0, 0),
    "withoutFront": (0, 1, 1, 1),
    "all": (1, 1, 1, 1),
}
SEEDS = range(42, 47)
END = 3273
PATH = BASE / "app/NN/input-comparison.json"


def fit(x, target, seed):
    """Project SGD with fixed width, step size and momentum, without L2."""
    def rand():
        nonlocal seed
        seed = (1664525 * seed + 1013904223) & 0xFFFFFFFF
        return seed / 2**32

    w = np.array([.2 * (rand() - .5) for _ in range(112)])
    v = np.zeros_like(w)
    best = None
    for epoch in range(1, 101):
        order = list(range(END))
        for i in range(END - 1, 0, -1):
            j = int(rand() * (i + 1))
            order[i], order[j] = order[j], order[i]
        for start in range(0, END, 64):
            ids = order[start:start+64]
            a = x[ids]
            hidden, dz = model.forward(a, w, 12)
            dz[np.arange(len(ids)), target[ids]] -= 1
            dh = (dz @ w[60:108].reshape(12, 4).T) * (hidden > 0)
            grad = np.concatenate(((a.T @ dh).ravel(), dh.sum(0),
                                   (hidden.T @ dz).ravel(), dz.sum(0))) / len(ids)
            v = .9*v + grad
            w -= .02*v
        validation = model.metrics(x[END:], target[END:], w, 12)
        if best is None or validation["loss"] < best["loss"]:
            best = dict(epoch=epoch, accuracy=validation["accuracy"], loss=validation["loss"])
    return {k: round(float(v), 8) if k != "epoch" else v for k, v in best.items()}


def run():
    raw, y = model.load(BASE / "app/NN/sensor_readings_4.csv")
    # Neither normalization nor fitting nor evaluation uses the final test block.
    raw, y = raw[:4364], y[:4364]
    x = (raw - raw[:END].mean(0)) / raw[:END].std(0)
    trials = {}
    for name, mask in CONDITIONS.items():
        # A zero after scaling means a constant reading at the training mean.
        trials[name] = [dict(seed=seed, **fit(x*mask, y, seed)) for seed in SEEDS]
        avg = np.mean([[r["accuracy"], r["loss"]] for r in trials[name]], axis=0)
        print(f"{name:14}  {avg[0]:.2%}   {avg[1]:.5f}", flush=True)
    return trials


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    if parser.parse_args().check:
        if run() != json.loads(PATH.read_text("utf-8")):
            raise SystemExit("Comparison changed. Inspect the seeds and checkpoint selection.")
    else:
        PATH.write_text(json.dumps(run(), indent=2, allow_nan=False) + "\n", encoding="utf-8")
