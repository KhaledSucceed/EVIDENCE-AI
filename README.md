<div align="center">

<img src="seal.svg" alt="" width="84" height="84">

# EVIDENCE AI

### Can we trust the view?

One underwater inspection, three independent course studies, and the measurements behind them.

[![Live: journey](https://img.shields.io/badge/Live-journey-0B7A75?style=for-the-badge&logo=googlechrome&logoColor=white)](https://khaledsucceed.github.io/EVIDENCE-AI/) [![Rehearse: find your part](https://img.shields.io/badge/Rehearse-find%20your%20part-C8553D?style=for-the-badge&logo=googlechrome&logoColor=white)](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html) [![Read: NLP report](https://img.shields.io/badge/Read-NLP%20report-5B4B8A?style=for-the-badge&logo=readthedocs&logoColor=white)](https://khaledsucceed.github.io/EVIDENCE-AI/REPORT.html)

![Python: 3.11](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white) ![NumPy: 2.4.6](https://img.shields.io/badge/NumPy-2.4.6-013243?style=flat-square&logo=numpy&logoColor=white) ![OpenCV: 5.0.0](https://img.shields.io/badge/OpenCV-5.0.0-5C3EE8?style=flat-square&logo=opencv&logoColor=white) ![scikit-learn: 1.8.0](https://img.shields.io/badge/scikit--learn-1.8.0-F7931E?style=flat-square&logo=scikitlearn&logoColor=white)

![Three.js: r160](https://img.shields.io/badge/Three.js-r160-000000?style=flat-square&logo=threedotjs&logoColor=white) ![JavaScript: ES modules](https://img.shields.io/badge/JavaScript-ES%20modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black) ![GitHub Pages: no build step](https://img.shields.io/badge/GitHub%20Pages-no%20build%20step-222222?style=flat-square&logo=githubpages&logoColor=white) ![Integrity: SHA-256](https://img.shields.io/badge/Integrity-SHA--256-2E7D32?style=flat-square) ![Motor output: disabled](https://img.shields.io/badge/Motor%20output-disabled-B71C1C?style=flat-square)

</div>

---

[🎓 Three studies](#-three-studies) · [🌊 Underwater research](#-underwater-pipe-research) · [✨ Try it](#-try-it) · [🚀 Quick start](#-quick-start) · [📁 Project structure](#-project-structure) · [📚 Documentation](#-documentation) · [🔒 Privacy and safety](#-privacy-and-safety)

## 🎓 Three studies

| | Course | Question | Explore |
| :---: | --- | --- | --- |
| 💬 | **AIE241** · Natural Language Processing | Which action does the operator forbid? | [Present](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241) · [Docs](app/NLP/README.md) · [Code](app/NLP/main.py) |
| 📷 | **CSE281** · Digital Image Processing | Does a clearer picture put the line in the right place? | [Present](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281) · [Docs](app/DIP/README.md) · [Code](app/DIP/main.py) |
| 🔗 | **AIE231** · Neural Networks | Can one centimetre change the predicted turn? | [Present](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231) · [Docs](app/NN/README.md) · [Code](app/NN/main.py) |

The three experiments use independent data. The navigation topic remains a candidate.

## 🌊 Underwater pipe research

A separate study compares ways to find pipes in underwater images. The three course presentations use their own evidence. The [live demo](https://khaledsucceed.github.io/EVIDENCE-AI/DEMO.html) runs the saved pipe models on a still image or video and shows all 64 scores. The [Raspberry Pi timings](app/Bridge/README.md) for models named `atto` and `atto-both` are recorded separately. Read the [results and limits](docs/Underwater-plan.md), see the [evaluation script](hardware/training/rgb/blocks_eval.py) or [run a saved model](hardware/training/rgb/models/README.md).

## ✨ Try it

- 🔬 **[Open the live demo](https://khaledsucceed.github.io/EVIDENCE-AI/DEMO.html).** Try a [pipe scan](https://khaledsucceed.github.io/EVIDENCE-AI/DEMO.html#pipe), [sensor reading](https://khaledsucceed.github.io/EVIDENCE-AI/DEMO.html#navigation) or [command](https://khaledsucceed.github.io/EVIDENCE-AI/DEMO.html#language). See the [90-second guide and offline export](docs/LIVE-DEMO.md).
- 📦 **[Open the CP61 materials](https://khaledsucceed.github.io/EVIDENCE-AI/materials/CP61/).** Slides, course decks, the speaker handbook and an [offline pack](materials/CP61/EVIDENCE-AI-CP61.zip).
- 🎤 **[Practise the discussion](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html).** Choose your name, answer aloud, then reveal the evidence.
- 📷 **[Try a picture](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&try=photo#relief).** Change a colour channel or apply a stored preset. The work happens in your browser tab.
- 🚩 **[Ask about the flags](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&try=claim#evidence).** See which questions the record can and cannot answer.
- 📈 **[Replay the training](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231&try=learn#adjust).** Compare a weight update with a held-out inference.
- 🧭 **[Run the six-step review](https://khaledsucceed.github.io/EVIDENCE-AI/?try=mission).** Confirm or decline a simulated note.

## 🚀 Quick start

Use Python 3.11 in a fresh environment, from the repository root.

```sh
python -m pip install -r requirements.txt
python -B check.py
python -m http.server 8000 --bind 127.0.0.1
```

Then open <http://127.0.0.1:8000/>. `check.py` confirms that your copy is complete and unchanged. The [verification guide](docs/VERIFICATION.md) has the full set of checks.

## 📁 Project structure

```text
EVIDENCE-AI
├── index.html     🌐 Interactive journey
├── DEFENSE.html   🎤 Find your part
├── REPORT.html    📄 NLP technical report
├── app/           🧩 Course programs (NLP, DIP, NN), Bridge and Studio
├── materials/     📦 CP61 slides, handbook and offline pack
├── review/        🧾 Recorded data for the website
├── hardware/      🌊 Underwater pipe research
├── tools/         🔧 Export and parity tools
├── docs/          📚 Guides and the research record
├── DATA.md        🌍 Data and source register
└── check.py       ✅ Repository check, with test_feedback.py and verify57.py
```

## 📚 Documentation

| Guide | Use it to |
| --- | --- |
| 🎤 [Presenting](docs/PRESENTING.md) | Find speaking orders, timings and demonstrations |
| 🏗️ [Architecture](docs/ARCHITECTURE.md) | See how the website is organised |
| ✅ [Verification](docs/VERIFICATION.md) | Reproduce the recorded results |
| 📚 [Data register](DATA.md) | Check sources, sample sizes and licences |
| 🍓 [Raspberry Pi timings](app/Bridge/README.md) | Read the engineering measurements |
| 🌊 [Underwater research](docs/Underwater-plan.md) | Read the pipe detection results and limits |
| 🕰️ [Earlier studies](docs/EARLIER-STUDIES.md) | Explore CP47, CP50, CP51 and the Transformer |
| 🤝 [Contributing](docs/CONTRIBUTING.md) | Propose a change |

## 🔒 Privacy and safety

- Motor output is disabled throughout. The site cannot capture a camera frame, send instructions or operate motors.
- No personal photographs, original underwater frames or course PDFs are included.
- Anything exported can contain your own text.
