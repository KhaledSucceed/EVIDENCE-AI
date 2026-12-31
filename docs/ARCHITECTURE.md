# 🏗️ Architecture

![Three.js: r160](https://img.shields.io/badge/Three.js-r160-000000?style=flat-square&logo=threedotjs&logoColor=white) ![JavaScript: ES modules](https://img.shields.io/badge/JavaScript-ES%20modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black) ![Build step: none](https://img.shields.io/badge/Build%20step-none-607D8B?style=flat-square) ![Motor output: disabled](https://img.shields.io/badge/Motor%20output-disabled-B71C1C?style=flat-square)

[🏠 Home](../README.md) · [🎤 Presenting](PRESENTING.md) · [🏗️ Architecture](ARCHITECTURE.md) · [✅ Verification](VERIFICATION.md) · [📚 Data](../DATA.md) · [🕰️ Earlier studies](EARLIER-STUDIES.md) · [🤝 Contributing](CONTRIBUTING.md)

---

## 📁 Where things live

| Folder | Contents |
| --- | --- |
| [app](../app) | The three course programs (`DIP`, `NN`, `NLP`), the `Bridge` timing records and the `Studio` website modules. They find each other as siblings, so keep them together. |
| [review](../review) | Saved measurements that the website checks and displays. |
| [hardware/training/rgb](../hardware/training/rgb) | Underwater pipe research scripts. |
| [docs](../docs) | Guides and the underwater research record. |

Saved records, function indexes and speaking cues use the short names `DIP/`, `NN/`, `NLP/`, `Bridge/` and `Studio/`. Find those folders under `app/`.

## 🌳 Repository tree

```text
EVIDENCE-AI
├── index.html              Opens the story, or the full journey and course presentations
├── story.html              The 14-slide story behind the four tabs
├── DEFENSE.html            Find your part and rehearse it
├── REPORT.html             NLP technical report
├── app/
│   ├── NLP/                AIE241 · language study
│   ├── DIP/                CSE281 · underwater images
│   ├── NN/                 AIE231 · navigation network
│   ├── Bridge/             Raspberry Pi timing evidence
│   └── Studio/             Website modules, fonts and Three.js
├── materials/CP61/         Slides, handbook and offline pack
├── review/                 Recorded data loaded by the website
├── hardware/training/rgb/  Underwater pipe research
├── tools/                  Export and browser parity tools
├── docs/                   Guides and the research record
├── DATA.md                 Data and source register
├── check.py                Main repository check
├── test_feedback.py        Counts, timings and page assets
└── verify57.py             Independent replays
```

## 🧩 Browser modules

These files are in `app/Studio/dive/inside/`. Start with the one that matches your change.

| Area | What it does | Start with |
| --- | --- | --- |
| 🧭 Route and data | Stops, data loading, hash checks and in-browser inference | [route.mjs](../app/Studio/dive/inside/core/route.mjs) · [replay-bank.mjs](../app/Studio/dive/inside/scene/replay-bank.mjs) · [browser-inference.mjs](../app/Studio/dive/inside/scene/browser-inference.mjs) |
| 🎥 3D scene | Camera, renderer and optics | [cinema.mjs](../app/Studio/dive/inside/scene/cinema.mjs) · [optical.mjs](../app/Studio/dive/inside/scene/optical.mjs) |
| 📦 Story | The 14 slides | [arrival.mjs](../app/Studio/dive/inside/scene/arrival.mjs) · [arrival-scene.mjs](../app/Studio/dive/inside/scene/arrival-scene.mjs) |
| 🚙 Journey | The 35-stop review | [review.mjs](../app/Studio/dive/inside/review.mjs) · [reading-room.mjs](../app/Studio/dive/inside/story/reading-room.mjs) |
| 🎤 Presenting | Course talks, speaker times and question practice | [seminar.mjs](../app/Studio/dive/inside/scene/seminar.mjs) · [presenter-desk.mjs](../app/Studio/dive/inside/scene/presenter-desk.mjs) · [practice.js](../app/Studio/dive/inside/scene/practice.js) |
| 🧪 Labs | Hands-on labs and the Transformer player | [lab-entry.mjs](../app/Studio/dive/inside/scene/lab-entry.mjs) · [ground.mjs](../app/Studio/dive/inside/scene/ground.mjs) |
| 💬 Language | Language exhibits | [readback.mjs](../app/Studio/dive/inside/scene/readback.mjs) · [contrast.mjs](../app/Studio/dive/inside/scene/contrast.mjs) |
| 📷 Images | Image exhibits | [visibility.mjs](../app/Studio/dive/inside/scene/visibility.mjs) · [pipe-cases.mjs](../app/Studio/dive/inside/scene/pipe-cases.mjs) |
| 🔗 Network | Network exhibits | [neurons.mjs](../app/Studio/dive/inside/scene/network/neurons.mjs) · [turning.mjs](../app/Studio/dive/inside/scene/turning.mjs) |

## 🎬 How the review plays

[Camera and renderer](../app/Studio/dive/inside/scene/cinema.mjs) · [Shared route](../app/Studio/dive/inside/core/route.mjs) · [Read-only controls](../app/Studio/dive/inside/review.mjs) · [Narrative and evidence](../app/Studio/dive/inside/story/reading-room.mjs) · [Data checks](../app/Studio/dive/inside/data/review-bank.mjs) · [Shared experiment controls](../app/Studio/dive/inside/scene/field.mjs) · [Local browser inference](../app/Studio/dive/inside/scene/field-data.mjs) · [Image optics](../app/Studio/dive/inside/scene/field-optics.mjs)

To preview a clean copy, run `python -m http.server 8000 --bind 127.0.0.1` from this folder and open `http://127.0.0.1:8000/`. The page needs a secure origin or loopback to check the data. It has no camera, upload or command endpoint. A browser without WebGL can still read the measurements.

Rendering uses [Three.js](../app/Studio/vendor/three/LICENSE), [DM Sans](../app/Studio/fonts/DMSans-OFL.txt) and [Instrument Serif](../app/Studio/fonts/InstrumentSerif-OFL.txt). Their licenses cover the named rendering resources. Dataset terms are in [DATA.md](../DATA.md).
