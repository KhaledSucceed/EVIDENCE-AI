"""Build the AIE231 exhibit with the standard library.

    python -B tools/export_turn.py --check
    python -B tools/export_turn.py --standalone ../The-Blind-Turn.html

The online page and the single-file version share code, data and artwork.
Only include a subset of the CC BY 4.0 sensor records, plus the two frozen
models and an actual training update. Keep instructor files out of this build.
"""
from argparse import ArgumentParser
from base64 import b64encode
import csv
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "app/NN"
TARGET = ROOT / "app/Studio/turn"
CSV_HASH = "1160f2fe37393298a359e82fdc3375601ef3022281f7bb2205ff7d27671c7b22"


def load_inputs():
    raw = (SOURCE / "sensor_readings_4.csv").read_bytes()
    if hashlib.sha256(raw).hexdigest() != CSV_HASH:
        raise ValueError("The training set changed. Recheck the class order and splits.")
    results = json.loads((SOURCE / "results.json").read_text("utf-8"))
    history = json.loads((ROOT / "review/history.json").read_text("utf-8"))
    classes = results["classes"]
    if classes != history["classes"] or results["counts"] != [3273, 1091, 1092]:
        raise ValueError("Model metadata and history disagree.")
    rows = [[i, *map(float, row[:4]), classes.index(row[-1])]
            for i, row in enumerate(csv.reader(raw.decode("ascii").splitlines()))]
    runs = history["runs"]
    winner = min(range(len(runs)), key=lambda k: results["configurations"][k]["val_loss"])
    chosen = results["selected"]
    if (winner != 1 or chosen["hidden"] != 12 or runs[winner]["best"] != chosen["epoch"]
            or len(rows) != 5456 or len(chosen["weights"]) != 112):
        raise ValueError("Review the exhibit before changing its checkpoint.")
    states = runs[winner]["states"]
    trained = states[chosen["epoch"] - 1]["weights"]
    if max(abs(a - b) for a, b in zip(trained, chosen["weights"], strict=True)) > 5.1e-10:
        raise ValueError("The stored weights no longer match the selected epoch.")
    linear = runs[0]
    update = history["update"]
    before, after = update["before"], update["after"]
    if (before["index"], after["index"], update["examples"], before["actual"]) != (872, 872, 64, 2):
        raise ValueError("The example is from batch two of epoch one.")
    training = dict(row=rows[872], gradient=update["gradient"][110],
                    velocity=update["previous_velocity"][110],
                    before=update["previous_weights"], after=update["weights"],
                    lr=update["lr"], momentum=history["momentum"], batch=update["examples"])
    repeated = [r for r in rows[:3273] if r[1] == 0.904]
    return dict(mean=results["mean"], std=results["std"], weights=chosen["weights"],
                study=json.loads((SOURCE / "input-comparison.json").read_text("utf-8")),
                linear=linear["states"][linear["best"] - 1]["weights"],
                repeated=repeated, rows=rows[4364:], configurations=results["configurations"],
                curve=[s["validation"]["loss"] for s in states], training=training)


def source():
    return ("// Generated with tools/export_turn.py. UCI Wall-Following Robot Navigation Data.\n"
            "// Freire, Veloso and Barreto (2009). CC BY 4.0. doi:10.24432/C57C8W\n"
            "// Class names encoded as indices. Column zero is the original zero-based row ID.\n"
            "const TURN_DATA = " + json.dumps(load_inputs(), separators=(",", ":"), allow_nan=False)
            + ";\n")


def uri(path):
    kind = {".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml",
            ".webp": "image/webp"}[path.suffix]
    return "data:" + kind + ";base64," + b64encode(path.read_bytes()).decode("ascii")


def build_offline(team=False):
    page = (ROOT / "NN.html").read_text("utf-8")
    css = (TARGET / "turn.css").read_text("utf-8")
    css = re.sub(r'url\("([^"]+)"\)', lambda m: 'url("' + uri(TARGET / m[1]) + '")', css)
    page = re.sub(r'<link rel="preload"[^>]+>', '', page)
    page = re.sub(r'<link rel="stylesheet"[^>]+>', lambda _: "<style>" + css + "</style>", page)
    page = re.sub(r'"\./([^"]+\.(?:webp|svg))"', lambda m: '"' + uri(ROOT / m[1]) + '"', page)

    def script(m):
        js = (ROOT / m[1]).read_text("utf-8")
        return "<script>" + js.replace("</script", r"<\/script") + "</script>"

    page = re.sub(r'<script defer src="\./([^"?]+)(?:\?[^"]*)?"></script>', script, page)
    edition = "team" if team else "offline"
    page = page.replace('data-version="site"', f'data-version="{edition}"')
    page = page.replace('href="./story.html#nn"', 'href="https://khaledsucceed.github.io/EVIDENCE-AI/story.html#nn"')
    fonts = TARGET.parent / "fonts"
    licences = "\n\n".join(f.read_text("utf-8") for f in sorted(fonts.glob("*-OFL.txt")))
    return page.replace("</body>", "<!--\n" + licences.replace("--", "–") + "\n-->\n</body>")


def main():
    ap = ArgumentParser(description=__doc__)
    ap.add_argument("--standalone", type=Path, help="Write a portable HTML presentation.")
    ap.add_argument("--check", action="store_true", help="Check that data.js matches the project.")
    ap.add_argument("--team", action="store_true", help="Link rehearsal files in a prepared team folder.")
    args = ap.parse_args()
    if args.team and not args.standalone:
        ap.error("--team needs a --standalone output.")
    path = TARGET / "data.js"
    payload = source()
    if args.check:
        if path.read_bytes() != payload.encode("utf-8"):
            raise SystemExit("Stale exhibit. Run tools/export_turn.py and verify the page.")
    else:
        path.write_bytes(payload.encode("utf-8"))
    if args.standalone:
        if args.standalone.exists() or args.standalone.suffix.lower() != ".html":
            ap.error("Choose a new .html path for the presentation.")
        args.standalone.write_bytes(build_offline(args.team).encode("utf-8"))
    print("AIE231 · 1,092 test rows, seven training cases, one batch update.")


if __name__ == "__main__":
    main()
