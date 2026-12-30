"""Re-score CSE281/main.py on the local team archive. No alternative locator.

From Review: python -B app/DIP/tests/paired.py --sample PATH
Use --out NEWFILE to save the replay. No input or prior result is overwritten.
"""
from pathlib import Path
from collections import Counter
import argparse, hashlib, importlib.util, json, sys

HERE = Path(__file__).resolve().parents[1]
PACK = HERE / "paired"
spec = importlib.util.spec_from_file_location("image_course", HERE / "main.py")
dip = importlib.util.module_from_spec(spec)
spec.loader.exec_module(dip)
cv, np = dip.cv2, dip.np
LOCK = "3af46bd436409699228521ce10aa48c10c4474bc38f90892a54a01b58cb0c9a6"
PROGRAM = "5118783708376a76bf90543b1576232a1ea271cd1f4dd9d7b31642b416faaa4d"


def digest(p):
    with p.open("rb") as fp:
        return hashlib.file_digest(fp, "sha256").hexdigest()


def config():
    if digest(PACK / "protocol.json") != LOCK or digest(HERE / "main.py") != PROGRAM:
        raise ValueError("The protocol or original scientific source has changed.")
    return json.loads((PACK / "protocol.json").read_bytes())


def stages(a, water, presets, visibility):
    """Use the existing fixed stages at their original order and settings."""
    median = dip.enhance(a, "Median")
    # Remove only the median in pipe_prefilter. Check the complete path every time.
    def unsharp(u):
        return cv.addWeighted(u, 1.5, cv.GaussianBlur(u, (5, 5), 0), -0.5, 0)
    combined = dip.pipe_prefilter(a)
    if not np.array_equal(combined, unsharp(median)):
        raise ValueError("The removal comparison no longer matches pipe_prefilter.")
    out = dict(raw=a, median=median, unsharp=unsharp(a), filtered=combined)
    if visibility:
        preset = presets[water]
        point = dip.adjust(a, preset["gain"], preset["offset"])
        mode = preset["filter"]
        out.update(point=point, spatial=dip.enhance(a, mode),
                   corrected=dip.enhance(a, water, presets))
        if not np.array_equal(out["corrected"], dip.enhance(point, mode)):
            raise ValueError("The full visibility branch no longer matches main.py.")
    return out


def measure(result, mask, bottom):
    hits = dip.pipe_score(result, mask, bottom)
    return dict(mid=result["mid"], x=result["x"], reason=result["reason"],
                **hits, both=hits["middle"] and hits["bottom"])


def transitions(rows, before, after, field="both"):
    counts = Counter((r[before][field], r[after][field]) for r in rows)
    return dict(gain=counts[False, True], loss=counts[True, False],
                pass_twice=counts[True, True], fail_twice=counts[False, False])


def totals(rows, modes):
    return {k: dict(issued=sum(r[k]["x"] is not None for r in rows),
                    middle=sum(r[k]["middle"] for r in rows),
                    bottom=sum(r[k]["bottom"] for r in rows),
                    both=sum(r[k]["both"] for r in rows)) for k in modes}


def summarize(rows, modes):
    start, first, second, finish = modes
    versus = [(start, first), (start, second), (start, finish), (first, finish), (second, finish)]
    return dict(n=len(rows), sources=len({r["group"] for r in rows}), totals=totals(rows, modes),
                changes={a+"-"+b: {k: transitions(rows, a, b, k)
                                   for k in ("middle", "bottom", "both")} for a, b in versus},
                # JSON object keys are text. Preserve each record's numeric ID,
                # but use the serialized type for grouped keys before comparing.
                by={field: {str(v): dict(n=len(sub), counts=totals(sub, modes),
                                    changes=transitions(sub, start, finish))
                            for v in sorted({r[field] for r in rows})
                            for sub in [[r for r in rows if r[field] == v]]}
                    for field in ("water", "level", "group")})


def run(src):
    plan = config()
    if not src.is_file() or digest(src) != plan["archive"]:
        raise ValueError("Expected the pinned team archive. No measurements taken.")
    sample = dip.PipeSample(src)
    baseline = json.loads((HERE / "pipe-study.json").read_bytes())["records"]
    history = json.loads((HERE / "pipe-recovery.json").read_bytes())["records"]
    settings = json.loads((HERE / "results.json").read_bytes())["presets"]
    output, differences = [], Counter()
    try:
        index = sample.index()
        origins = sorted({r["stem"] for r in index})
        reserved = set(origins[:20])
        if len(origins) != 60 or len(index) != 900:
            raise ValueError("Unexpected source groups.")
        for i, (r, previous, cp51) in enumerate(zip(index, baseline, history, strict=True)):
            if i != previous["id"] or i != cp51["id"] or any(previous[k] != r[k] for k in ["water", "level"]):
                raise ValueError("Case order mismatch")
            stem = r["stem"]
            visibility = stem not in reserved
            raw = sample.picture("test_set/" + r["file"])
            views = stages(raw, r["water"], settings, visibility)
            # No source picture or label reaches the locator. Only score afterwards.
            traces = {k: dip.pipe_stages(img)[0] for k, img in views.items()}
            retry = dip.recover_filtered(views["filtered"], traces["filtered"])[0]
            mask = sample.picture("masks/" + stem + ".png", True)
            row = dict(id=i, group=origins.index(stem)+1, water=r["water"], level=r["level"],
                       truth=r["x_bottom"], middle_runs=dip.pipe_runs(mask[180]),
                       **{k: measure(t, mask, r["x_bottom"]) for k, t in traces.items()})
            row["retry"] = measure(retry, mask, r["x_bottom"])
            for k, old in (("raw", previous["raw"]), ("filtered", previous["filtered"]), ("retry", cp51)):
                if any(row[k][name] != old[name] for name in ("mid", "x", "middle", "bottom", "reason")):
                    differences[k] += 1
            if visibility:
                ref = sample.picture("images/" + stem + ".jpg")
                for k in ("raw", "corrected"):
                    row[k]["quality"] = [round(float(v), 7) for v in dip.quality(ref, views[k])]
                qa, qb = [row[k]["quality"][1:] for k in ("raw", "corrected")]
                row["quality_change"] = ("higher" if all(b > a for a, b in zip(qa, qb)) else
                                         "lower" if all(b < a for a, b in zip(qa, qb)) else "other")
            output.append(row)
            if (i+1) % 100 == 0:
                print(f"{i+1}/900 aligned comparisons", flush=True)
    finally:
        sample.close()
    held = [r for r in output if "corrected" in r]
    if len(held) != 600:
        raise ValueError("A development original entered the evaluation.")
    groups = {k: [r for r in held if r["quality_change"] == k] for k in ("higher", "lower", "other")}
    return dict(protocol=LOCK, program=PROGRAM, archive=plan["archive"], motor_output=False,
                numpy=np.__version__, opencv=cv.__version__, historical_disagreements=dict(differences),
                presets=settings, filters=summarize(output, plan["filters"]),
                visibility=summarize(held, plan["visibility"]),
                quality={k: dict(n=len(rows), **transitions(rows, "raw", "corrected"))
                         for k, rows in groups.items()},
                recovery=dict(counts=totals(output, ["filtered", "retry"]),
                              changes=transitions(output, "filtered", "retry")),
                records=output)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--sample", type=Path)
    ap.add_argument("--out", type=Path)
    args = ap.parse_args()
    try:
        if args.out and args.out.exists():
            raise ValueError("Choose a new output file.")
        result = run(args.sample or dip.dataset_path())
        for key in ("filters", "visibility"):
            print(key, result[key]["totals"])
        print("Native quality", result["quality"])
        print("Historical mismatches", result["historical_disagreements"])
        if args.out:
            with args.out.open("x", encoding="utf-8") as fp:
                json.dump(result, fp, allow_nan=False, separators=(",", ":"))
        elif json.loads((PACK / "results.json").read_bytes()) != result:
            raise ValueError("Replay differs from the recorded results. Check the pinned packages.")
        else:
            print("All per-case scores reproduced.")
    except (ValueError, OSError, KeyError) as exc:
        sys.exit(str(exc))
