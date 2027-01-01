"""Bundle the live lab into one offline HTML file using only the Python standard library."""

from __future__ import annotations

import argparse
import base64
import gzip
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STUDIO = ROOT / "app/Studio"
SCENE = STUDIO / "dive/inside/scene"
RUNTIME = STUDIO / "vendor/onnxruntime"
MODELS = ROOT / "hardware/training/rgb/models"
DEMO = STUDIO / "demo"
# The two ONNX Runtime Web dist files from the onnxruntime-web@1.31.1 npm tarball.
RUNTIME_HASHES = {
    "ort.wasm.bundle.min.mjs": "51bd7168175767324ab0acfcfc4ca94a096a3826e3ebac9ccc4f195eb865f8dd",
    "ort-wasm-simd-threaded.wasm": "4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d",
}
# Optional teaching examples from EduardoLawson1/Lpipe (CC BY 4.0).
# The public checkout remains image-free. Only these exact files may be bundled.
FIELD_HASHES = {
    "img_160.jpg": "4616ed098165901a67a278f397a3c91770bfeb2441fd3028279b259efc58be84",
    "mask_160.png": "24fe403a2a35013b4d2818f67b6e7cd0c1500fb6d28641f1ba9a51316b839839",
    "img_434.jpg": "969980bedf53644443e8f7ee2a460660c42d5628082c6cc896fec5fabc06b838",
    "img_449.jpg": "e995f733265ae428e06aaa2680fe62c4cf93f9c9ed656b4dab0febd418c29be0",
}
ASSETS = (
    DEMO / "vision-worker.js",
    *(RUNTIME / name for name in RUNTIME_HASHES),
    RUNTIME / "LICENSE",
    RUNTIME / "ThirdPartyNotices.txt",
    MODELS / "LICENSE-Apache-2.0",
    MODELS / "atto.json",
    MODELS / "atto.onnx",
    MODELS / "atto-both.json",
    MODELS / "atto-both.onnx",
    SCENE / "art/seam.webp",
    SCENE / "art/rover.webp",
    DEMO / "descent-540p.mp4",
    SCENE / "browser-inference.mjs",
    ROOT / "app/NN/Attribution.txt",
    ROOT / "app/NN/record-5064.json",
    ROOT / "app/NLP/readback/frozen/split.json",
    ROOT / "review/questions59.json",
    STUDIO / "fonts/DMSans-OFL.txt",
    STUDIO / "fonts/InstrumentSerif-OFL.txt",
)


def encode(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def payload(path: Path) -> str:
    name = path.relative_to(ROOT).as_posix()
    data = path.read_bytes()
    expected = RUNTIME_HASHES.get(path.name)
    if path.suffix == ".onnx":
        meta = json.loads(path.with_suffix(".json").read_bytes())
        expected = meta["sha256"][path.name]
    if expected is not None and hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Checksum mismatch on {name}")
    # Media and modules are used synchronously as Blob URLs. Other payloads
    # are decompressed only when needed, including the second set of weights.
    compressed = path.suffix not in (".webp", ".mjs", ".js", ".mp4")
    if compressed:
        data = gzip.compress(data, compresslevel=5, mtime=0)
    flag = ' data-gzip="yes"' if compressed else ""
    return f'<script type="application/octet-stream" data-asset="{name}"{flag}>{encode(data)}</script>\n'


def field_payload(folder: Path) -> str:
    parts = []
    for name, expected in FIELD_HASHES.items():
        data = (folder / name).read_bytes()
        if hashlib.sha256(data).hexdigest() != expected:
            raise ValueError(f"Not the reviewed Lpipe sample {name}")
        parts.append(f'<script type="application/octet-stream" data-asset="Lpipe/{name}">{encode(data)}</script>\n')
    return "".join(parts)


def build(field: Path | None = None) -> str:
    html = (ROOT / "DEMO.html").read_text(encoding="utf-8")
    css = (DEMO / "demo.css").read_text(encoding="utf-8")
    for name in ["dm-sans.woff2", "instrument-italic.woff2"]:
        font = encode((STUDIO / "fonts" / name).read_bytes())
        css = css.replace("../fonts/" + name, "data:font/woff2;base64," + font)
    icon = encode((ROOT / "seal.svg").read_bytes())
    entry = (DEMO / "demo.mjs").read_text(encoding="utf-8")
    if "</script" in entry.lower() or "</style" in css.lower() or "../fonts/" in css:
        raise ValueError("Unexpected inline content. Check the live lab source.")
    digest = encode(hashlib.sha256(entry.encode()).digest())
    changes = [
        # The separate presentation is a sibling file only on the website.
        (' <a href="./NN.html#turn" class="turn-link">See the scores cross ↗</a>', ""),
        ('"seal.svg"', f'"data:image/svg+xml;base64,{icon}"'),
        ('<link rel="stylesheet" href="app/Studio/demo/demo.css?v=2">', "<style>" + css + "</style>"),
        ("connect-src 'self' blob:", "connect-src 'none'"),
        ("script-src 'self' blob:", f"script-src 'sha256-{digest}' blob:"),
        ("worker-src 'self' blob:", "worker-src blob:"),
        ("media-src 'self' blob:", "media-src blob:"),
        ("img-src 'self' data: blob:", "img-src data: blob:"),
        ("font-src 'self' data:", "font-src data:"),
        ("style-src 'self' 'unsafe-inline'", "style-src 'unsafe-inline'"),
    ]
    for old, new in changes:
        if old not in html:
            raise ValueError(f"Source page changed. Could not find {old!r}")
        html = html.replace(old, new)
    script = '<script type="module" src="app/Studio/demo/demo.mjs?v=2"></script>'
    if html.count(script) != 1:
        raise ValueError("Could not find exactly one entry script")
    bundle = "".join(map(payload, ASSETS))
    if field is not None:
        bundle += field_payload(field)
    return html.replace(script, bundle + '<script type="module">' + entry + "</script>")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Destination .html file outside the checkout")
    parser.add_argument("--lpipe", type=Path, help="Optional folder with the four published Lpipe examples")
    args = parser.parse_args()
    dest = args.output.resolve()
    if dest.is_relative_to(ROOT) or dest.suffix.lower() != ".html":
        parser.error("Use an .html path outside the checkout to avoid committing duplicate weights.")
    output = build(args.lpipe).encode()
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(output)
    print(f"{dest.name}  {len(output):,} bytes  SHA-256 {hashlib.sha256(output).hexdigest()}")


if __name__ == "__main__":
    main()
