# 🏗️ Architecture

![Three.js: r160](https://img.shields.io/badge/Three.js-r160-000000?style=flat-square&logo=threedotjs&logoColor=white) ![JavaScript: ES modules](https://img.shields.io/badge/JavaScript-ES%20modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black) ![Build step: none](https://img.shields.io/badge/Build%20step-none-607D8B?style=flat-square) ![Motor output: disabled](https://img.shields.io/badge/Motor%20output-disabled-B71C1C?style=flat-square)

[🏠 Home](../README.md) · [🎤 Presenting](PRESENTING.md) · [🏗️ Architecture](ARCHITECTURE.md) · [✅ Verification](VERIFICATION.md) · [📚 Data](../DATA.md) · [🕰️ Earlier studies](EARLIER-STUDIES.md) · [🤝 Contributing](CONTRIBUTING.md)

---

## 📁 Repository layout

```text
EVIDENCE-AI
├── index.html          Interactive journey and course presentations
├── DEFENSE.html        Find your part and rehearse it
├── REPORT.html         NLP technical report
├── materials/CP61/     Slides, handbook and offline pack
├── NLP/                AIE241 · language study
├── DIP/                CSE281 · underwater images
├── NN/                 AIE231 · navigation network
├── Bridge/             Raspberry Pi timing evidence
├── review/             Recorded data loaded by the website
├── Studio/             Website source
│   ├── dive/inside/    Browser modules and their styles
│   ├── fonts/          Self-hosted typefaces
│   └── vendor/three/   Three.js
├── tools/              Export and browser parity tools
├── docs/               Guides
├── DATA.md             Data and source register
├── check.py            Main repository check
├── test_feedback.py    Counts, timings and page assets
└── verify57.py         Independent replays
```

## 🧩 Browser modules

These files are in `Studio/dive/inside/`. Start with the one that matches your change.

| Area | What it does | Start with |
| --- | --- | --- |
| 🧭 Route and data | Stops, data loading, hash checks and in-browser inference | [route.mjs](../Studio/dive/inside/route.mjs) · [replay-bank.mjs](../Studio/dive/inside/replay-bank.mjs) · [browser-inference.mjs](../Studio/dive/inside/browser-inference.mjs) |
| 🎥 3D scene | Camera, renderer and optics | [cinema.mjs](../Studio/dive/inside/cinema.mjs) · [optical.mjs](../Studio/dive/inside/optical.mjs) |
| 🚙 Journey | The 35-stop review | [review.mjs](../Studio/dive/inside/review.mjs) · [reading-room.mjs](../Studio/dive/inside/reading-room.mjs) |
| 🎤 Presenting | Course talks, speaker times and question practice | [seminar.mjs](../Studio/dive/inside/seminar.mjs) · [presenter-desk.mjs](../Studio/dive/inside/presenter-desk.mjs) · [practice.js](../Studio/dive/inside/practice.js) |
| 🧪 Labs | Hands-on labs and the Transformer player | [lab-entry.mjs](../Studio/dive/inside/lab-entry.mjs) · [ground.mjs](../Studio/dive/inside/ground.mjs) |
| 💬 Language | Language exhibits | [readback.mjs](../Studio/dive/inside/readback.mjs) · [contrast.mjs](../Studio/dive/inside/contrast.mjs) |
| 📷 Images | Image exhibits | [visibility.mjs](../Studio/dive/inside/visibility.mjs) · [pipe-cases.mjs](../Studio/dive/inside/pipe-cases.mjs) |
| 🔗 Network | Network exhibits | [neurons.mjs](../Studio/dive/inside/neurons.mjs) · [turning.mjs](../Studio/dive/inside/turning.mjs) |

## 🎬 How the review plays

[Camera and renderer](../Studio/dive/inside/cinema.mjs) · [Shared route](../Studio/dive/inside/route.mjs) · [Read-only controls](../Studio/dive/inside/review.mjs) · [Narrative and evidence](../Studio/dive/inside/reading-room.mjs) · [Data checks](../Studio/dive/inside/review-bank.mjs) · [Shared experiment controls](../Studio/dive/inside/field.mjs) · [Local browser inference](../Studio/dive/inside/field-data.mjs) · [Image optics](../Studio/dive/inside/field-optics.mjs)

To preview a clean copy, run `python -m http.server 8000 --bind 127.0.0.1` from this folder and open `http://127.0.0.1:8000/`. The page needs a secure origin or loopback to check the data. It has no camera, upload or command endpoint. A browser without WebGL can still read the measurements.

Rendering uses [Three.js](../Studio/vendor/three/LICENSE), [DM Sans](../Studio/fonts/DMSans-OFL.txt) and [Instrument Serif](../Studio/fonts/InstrumentSerif-OFL.txt). Their licenses cover the named rendering resources. Dataset terms are in [DATA.md](../DATA.md).
