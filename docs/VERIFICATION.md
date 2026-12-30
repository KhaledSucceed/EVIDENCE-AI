# ✅ Verification

![Python: 3.11](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white) ![Node.js: browser parity only](https://img.shields.io/badge/Node.js-browser%20parity%20only-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white) ![Integrity: SHA-256](https://img.shields.io/badge/Integrity-SHA--256-2E7D32?style=flat-square) ![GPU: not required](https://img.shields.io/badge/GPU-not%20required-607D8B?style=flat-square)

[🏠 Home](../README.md) · [🎤 Presenting](PRESENTING.md) · [🏗️ Architecture](ARCHITECTURE.md) · [✅ Verification](VERIFICATION.md) · [📚 Data](../DATA.md) · [🕰️ Earlier studies](EARLIER-STUDIES.md) · [🤝 Contributing](CONTRIBUTING.md)

---

## 🧪 Reproduce the CP61 public edition and its preserved CP59 results

Use Python 3.11 in a fresh environment, from the repository root. Only the browser parity check needs Node.js. On Linux hosts where OpenCV returns 31.999998 for the constant-block DCT, use `export OPENCV_IPP=avx2` before the checks on an AVX2-capable CPU. Run the server from a clean copy with no personal files.

```sh
python -m pip install -r requirements.txt
python -B check.py --run
python -B -m unittest -v test_feedback
python -B verify57.py --replay
python -B app/NLP/tests/contrast.py
python -B app/NLP/tests/positions.py
python -B tools/verify_browser.py
python -B app/Bridge/verify.py
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local directory](http://127.0.0.1:8000/DEFENSE.html). The checks verify the stored checkpoints, all 36 scored sentence pairs, 48 traces for the position comparison and 380 saved training epochs. The browser comparison checks 1,095 sensor responses, 368 command readings and 188 question readings against Python. These are verification calls, not sample sizes. To repeat the image studies with authorized data, use [the separate instructions](../app/DIP/paired/README.md#reproduce). No fitting uses held-out cases.

## 📋 What each check covers

| Command | Checks |
| --- | --- |
| `python -B check.py` | Every file against `SHA256SUMS`, then the stored records of all three studies |
| `python -B check.py --run` | The above, plus a run of each course program |
| `python -B -m unittest -v test_feedback` | Per-item counts, talk timings, page assets and the CP61 downloads |
| `python -B verify57.py --replay` | Independent replays, including the saved training epochs |
| `python -B tools/verify_browser.py` | Browser calculations against Python |
| `python -B app/Bridge/verify.py` | The Raspberry Pi timing table |

## 🚨 Use the pinned versions

`check.py --run` and `verify57.py --replay` compare results with saved values. Both stopped early on Python 3.14.7 with NumPy 2.5.3 and scikit-learn 1.9.1. Newer library versions are the likely cause, but this has not been confirmed. Install `requirements.txt` in a Python 3.11 environment before treating a mismatch as a real change.
