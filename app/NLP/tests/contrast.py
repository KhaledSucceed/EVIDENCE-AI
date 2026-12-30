"""Paired evaluation of existing NLP/main.py models. This file contains no fitting.
Run from Review with python -B app/NLP/tests/contrast.py. The classroom cases and
weights are locked. Edits belong to a separate live exploration only.
"""
from pathlib import Path
from collections import Counter
import argparse, csv, hashlib, importlib.util, io, json, sys

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / "contrast"
spec = importlib.util.spec_from_file_location("language_course", ROOT / "main.py")
nlp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(nlp)
LOCK = "4c5aecf66cfc05a08a6d4c6fb3cb4b4542d6182b4b68bd3c7dccc5af4c72c5ca"


def read(p):
    return json.loads(p.read_bytes())


def records(path):
    return list(csv.DictReader(io.StringIO(path.read_text(encoding="utf-8-sig"))))


def normal(s):
    return " ".join(nlp.tokenize(s))


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def validate():
    """Use only data and vocabulary for preflight. No prediction."""
    plan, table = read(PACK / "protocol.json"), records(PACK / "pairs.csv")
    existing = {}
    prior_csv = ["commands.csv", "steering/turns.csv", "robot_corpus.csv",
                 "negation/train.csv", "negation/validation.csv", "negation/challenge.csv"]
    prior_json = ["readback/"+f+".json" for f in
                  ["train", "validation", "test", "questions-validation", "questions-test"]]
    for f in prior_csv+prior_json:
        for r in (records(ROOT/f) if f.endswith(".csv") else read(ROOT/f)):
            existing[normal(r["text"])] = f
    models = ["steering/mission-encoder.json", "negation/mission-paired_counts.json",
              "negation/mission-paired_encoder.json"]
    bow = read(ROOT/"model.json")["models"]["BoW"]
    vocabulary = set(bow["spec"]["vocabulary"])
    for f in models:
        vocabulary.intersection_update(read(ROOT/f)["vocabulary"])
    check(len(vocabulary) == 105, "Unexpected vocabulary intersection")
    check(Counter(r["category"] for r in table) ==
          dict(scope=12, explicit=8, implicit=8, paraphrase=8), "Missing category")
    check(len(set(r["pair"] for r in table)) == len(table), "Repeated identifier")
    prior_count = len(existing)
    factual_first = 0
    for r in table:
        name = r["pair"]
        a, b = [normal(r["text_"+k]) for k in ("a", "b")]
        for s in (a, b):
            check(s not in existing, f"{name} overlaps {existing.get(s)}: {s}")
            existing[s] = name
            check(1 <= len(s.split()) <= 16 and nlp.token_input(s) == s, "Encoder length or word error")
            check(set(s.split()) <= vocabulary, f"{name} unknown terms {set(s.split()) - vocabulary}")
        check(r["label_a"] in nlp.CLASSES[:-1], "Expected one positive request")
        check(r["label_b"] == (r["label_a"] if r["category"] == "paraphrase" else "reject"),
              "Wrong second label")
        if r["category"] == "scope":
            check(Counter(a.split()) == Counter(b.split()) and a.split().count("not") == 1,
                  "Counts differ in "+name)
            check("do not " in b and "do not " not in a, "Scope changed in "+name)
            factual_first += a.split().index("not") < a.split().index("do")
        elif r["category"] == "explicit":
            check("do not " in b and b.replace("do not ", "do ") == a, "Unexpected contrast")
        elif r["category"] == "implicit":
            check(not ({"not", "no", "never"} & set((a+" "+b).split())) and
                  {"stop", "cancel"} & set(b.split()), "Unexpected cancellation")
    check(factual_first == 6, "Clause order must be balanced")
    pins = {f: nlp.digest(ROOT/f) for f in
            ["contrast/protocol.json", "contrast/pairs.csv", "main.py", "model.json",
             *models, *prior_csv, *prior_json]}
    return plan, table, dict(hashes=pins, previous_strings=prior_count,
                             pairs=len(table), sentences=len(table)*2,
                             shared_vocabulary=len(vocabulary), scope_fact_first=factual_first,
                             normalized_overlap=0, out_of_vocabulary=0)


def sentence(text, expected, models, paired):
    """Normalize punctuation explicitly. Keep four vectors and both gates separate."""
    norm = normal(text)
    original = nlp.discussion_trace(norm, models=models, detail=False)
    later = nlp.negation_trace(norm, models=paired)
    outputs = dict(original_counts=original["counts"], original_encoder=original["encoder"],
                   paired_counts=later["raw"]["paired_counts"], paired_encoder=later["raw"]["paired_encoder"])
    for pred in outputs.values():
        check(pred["probabilities"][nlp.CLASSES.index(pred["label"])] == max(pred["probabilities"]),
              "Class order mismatch")
    return dict(text=text, input=norm, direct_format_allowed=nlp.token_input(text) is not None,
                expected=expected, unseen=sorted(set(norm.split()) - set(models[0]["vocabulary"])),
                raw={k: dict(label=v["label"], p=v["probabilities"]) for k, v in outputs.items()},
                gate={name: {k: row[k] for k in ("reason", "status", "advisory")}
                      for name, row in [("original", original["decision"]), ("paired", later["review"])]},
                motor_output=False)


def summarize(pairs, model_keys):
    def score(m):
        sides = [[s["raw"][m]["label"] == s["expected"] for s in p["sides"]] for p in pairs]
        same = sum(p["sides"][0]["raw"][m]["label"] ==
                   p["sides"][1]["raw"][m]["label"] for p in pairs)
        invariant = sum(p["sides"][0]["raw"][m]["p"] ==
                        p["sides"][1]["raw"][m]["p"] for p in pairs)
        reject = [sum(p["sides"][i]["raw"][m]["label"] == "reject" for p in pairs) for i in (0, 1)]
        scores = nlp.metrics([s["expected"] for s in rows],
                             [s["raw"][m]["label"] for s in rows], nlp.CLASSES)
        return dict(correct=scores["correct"], pairs=sum(all(x) for x in sides),
                    a=sum(x[0] for x in sides), b=sum(x[1] for x in sides),
                    same_decision=same, same_distribution=invariant, rejected=reject,
                    confusion=scores["confusion"])
    rows = [s for p in pairs for s in p["sides"]]
    def gate(k):
        return dict(review=sum(s["gate"][k]["status"] == "review" for s in rows),
                    withheld=Counter(s["gate"][k]["reason"] for s in rows
                                     if s["gate"][k]["status"] == "withhold"),
                    positive_withheld=sum(s["gate"][k]["status"] == "withhold" and
                                          s["expected"] != "reject" for s in rows))
    return dict(n=len(rows), n_pairs=len(pairs), models={key: score(key) for key in model_keys},
                gates={name: gate(name) for name in ("original", "paired")})


def training(records, vocab):
    not_rows = [r for r in records if "not" in normal(r["text"]).split()]
    return dict(n=len(records), labels=Counter(r["expected"] for r in records),
                with_not=len(not_rows), not_labels=Counter(r["expected"] for r in not_rows),
                min_tokens=min(len(normal(r["text"]).split()) for r in records),
                max_tokens=max(len(normal(r["text"]).split()) for r in records),
                vocabulary=len(vocab),
                unseen_rows=sum(bool(set(normal(r["text"]).split())-set(vocab)) for r in records))


def run():
    check(nlp.digest(PACK/"lock.json") == LOCK, "Lock changed")
    plan, table, pins = validate()
    check(pins == read(PACK/"lock.json"), "The original data or weights changed")
    models = nlp.discussion_models("mission")
    paired = nlp.negation_models("mission")
    def evaluate(text, label):
        return sentence(text, label, models, paired)
    cases = []
    for r in table:
        a, b = [evaluate(r["text_"+k], r["label_"+k]) for k in ("a", "b")]
        if r["category"] == "scope":
            for k in ("original_counts", "paired_counts"):
                check(a["raw"][k]["p"] == b["raw"][k]["p"], "Order-free probabilities changed")
        cases.append(dict(id=r["pair"], category=r["category"], sides=[a, b]))
    summaries = {name: summarize([p for p in cases if p["category"] == name], plan["compare"])
                 for name in ("explicit", "implicit", "paraphrase", "scope")}
    summaries["all"] = summarize(cases, plan["compare"])
    earlier = records(ROOT/"commands.csv")
    new_train = [r for r in records(ROOT/"negation/train.csv") if r["task"] == "mission"]
    train = [r for r in earlier if r["split"] == "train"]
    original_test = [evaluate(r["text"], r["expected"]) for r in earlier if r["split"] == "test"]
    splits = {k: training([r for r in earlier if r["split"] == k], models[0]["vocabulary"])
              for k in ("train", "validation", "test")}
    splits["expanded"] = training(train + new_train, paired["paired_encoder"]["vocabulary"])
    check(splits["expanded"]["n"] == len(paired["paired_encoder"]["fitting"]), "Training accounting")
    bow = models[1]
    params = {"original_counts": sum(len(a) for a in bow["weight"]) + len(bow["bias"]),
              "original_encoder": models[0]["parameter_entries"],
              **{k: paired[k]["parameter_entries"] for k in ("paired_counts", "paired_encoder")}}
    base = {}
    for k in plan["compare"]:
        base[k] = nlp.metrics([r["expected"] for r in original_test],
                              [r["raw"][k]["label"] for r in original_test], nlp.CLASSES)
    published = read(ROOT/"language-study.json")["mission"]["scores"]
    for tag in ("counts", "encoder"):
        check(base["original_"+tag]["confusion"] == published[tag]["confusion"],
              "Original held-out comparison changed")
    return dict(lock=LOCK, labels=nlp.CLASSES, splits=splits, parameters=params,
                baseline=base, original_test=original_test, groups=summaries,
                pairs=cases, motor_output=False)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    try:
        result = run()
        print("Model order", *result["parameters"])
        for key, section in result["groups"].items():
            print(key, "  ".join(f"{m['correct']}/{section['n']} rows, {m['pairs']}/{section['n_pairs']} pairs"
                                 for m in section["models"].values()))
        if args.out:
            with args.out.open("x", encoding="utf-8") as fp:
                json.dump(result, fp, allow_nan=False, ensure_ascii=False, indent=2)
        else:
            old = read(PACK/"results.json")
            def compare(a, b):
                if isinstance(a, float):
                    return isinstance(b, (float, int)) and abs(a-b) < 1e-10
                if isinstance(a, dict):
                    return a.keys() == b.keys() and all(compare(v, b[k]) for k, v in a.items())
                if isinstance(a, list):
                    return len(a) == len(b) and all(compare(x, y) for x, y in zip(a, b))
                return a == b
            check(compare(old, result), "Saved result does not match the replay")
            print("All labels, gates, scores and distributions reproduced.")
    except (ValueError, OSError, KeyError) as exc:
        sys.exit(str(exc))
