"""Exploratory replay after scoring the locked set, not a new trained model.

Use the course forward pass to test the position addition (AIE241 pp. 158,160).
Only these scope pairs keep token 1 fixed: the stored model reads position 1.
No gradient, fitting, selector, gate or parameter file is touched.
"""
from pathlib import Path
import argparse
import json
import sys
import numpy as np
import contrast as c


def test_order(model, sentences):
    weights = model["tensors"]
    isolated = dict(model, tensors={**weights,
                    "position.weight": np.zeros_like(weights["position.weight"], dtype=float)})
    results = []
    for text in sentences:
        words = text.split()
        j = words.index("not")
        base = c.nlp._forward_text(model, words, True)
        zero = c.nlp._forward_text(isolated, words)
        # 1-based word and head numbering in the presentation.
        results.append(dict(first=words[0], position=j+1,
            first_word_head_rows=[head[0] for head in base["attention"]],
            not_dimension_1=[base[q][j][0] for q in ("embeddings", "positions", "combined")],
            word_index=base["indices"][j], original=base["probabilities"],
            without_position=zero["probabilities"], predicted=base["label"],
            without_label=zero["label"]))
    a, b = results
    c.check(a["first"] == b["first"], "The readout word must stay fixed")
    difference = lambda v: max(abs(x-y) for x, y in zip(a[v], b[v]))
    return dict(sides=results, delta=difference("original"), ablated_delta=difference("without_position"))


def run():
    _, table, lock = c.validate()
    c.check(c.nlp.digest(c.PACK/"lock.json") == c.LOCK and lock == c.read(c.PACK/"lock.json"),
            "Locked cases or parameters have changed")
    scored = c.read(c.PACK/"results.json")
    models = c.nlp.negation_models("mission")
    pairs = {}
    for r, row in zip(table, scored["pairs"], strict=True):
        if r["category"] != "scope":
            continue
        texts = [c.normal(r["text_"+side]) for side in ("a", "b")]
        entries = {}
        for key, m in (("original_encoder", "archived"), ("paired_encoder", "paired_encoder")):
            trial = test_order(models[m], texts)
            for ref, side in zip(row["sides"], trial["sides"]):
                c.check(max(abs(a-b) for a, b in zip(ref["raw"][key]["p"], side["original"])) < 1e-10,
                        "Unexpected change to the original forward pass")
            entries[key] = trial
        pairs[r["pair"]] = entries
    c.check(len(pairs) == 12, "All scope pairs are required")
    summary = {key: dict(changed_distribution=sum(o[key]["delta"] > 1e-10 for o in pairs.values()),
                         changed_label=sum(o[key]["sides"][0]["predicted"] !=
                                           o[key]["sides"][1]["predicted"] for o in pairs.values()),
                         largest_gap_without_position=max(o[key]["ablated_delta"] for o in pairs.values()))
               for key in ("original_encoder", "paired_encoder")}
    return dict(phase="Post-test diagnostic. In-memory intervention only. No operation permitted.",
                lock=c.LOCK, source=c.nlp.digest(c.PACK/"results.json"), tolerance=1e-10,
                labels=c.nlp.CLASSES, summary=summary, pairs=pairs, motor_output=False)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    try:
        report = run()
        print(report["summary"])
        if args.out:
            with args.out.open("x", encoding="utf-8") as f:
                json.dump(report, f, indent=2, allow_nan=False)
        else:
            def close(a, b):
                if isinstance(a, float):
                    return abs(a-b) < report["tolerance"]
                if isinstance(a, dict):
                    return a.keys() == b.keys() and all(close(v, b[k]) for k, v in a.items())
                if isinstance(a, list):
                    return len(a) == len(b) and all(close(x, y) for x, y in zip(a, b))
                return a == b
            c.check(close(c.read(c.PACK/"positions.json"), report), "Position replay changed")
            print("All 48 sentence traces matched.")
    except (ValueError, OSError, KeyError) as exc:
        sys.exit(str(exc))
