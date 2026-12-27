# EVIDENCE AI · Inspection robot review

**[Open the interactive presentation →](https://khaledsucceed.github.io/EVIDENCE-AI-Review/)**

[Full journey · 35 stops](https://khaledsucceed.github.io/EVIDENCE-AI-Review/)   /   [DIP · 6](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281)   /   [NN · 10](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE231)   /   [NLP · 15](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE241)

Scroll or use the arrow keys. Press **E** for source lines, lecture pages, example values and a practice question. Press **M** for the stop list and camera controls. Space plays or pauses the guide. Every course uses the same scenes.

Try [a kernel term](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281#kernel), [the one-centimetre change](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE231#turn) or [a missed refusal](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE241#refusal). Compare the saved results and export your selection as JSON. The public player uses numeric pixel diagrams and recorded traces. Personal images and fresh requests run only in the local Python workflow.

**A record says turn right. A network says go forward. What can the operator trust?**

This is our pre-discussion review copy. The image, distances and language request have independent sources. A proposed action stays in software. No part of this review accesses hardware or moves a motor.

| Course | Open the input | Inspect the decision | Reproduce it |
| --- | --- | --- | --- |
| CSE281 · Underwater visibility | [600 paired observations](DIP/stages.csv) | [Centre pixel in case 12](DIP/cases/case-12.json) and [a regression in case 0](DIP/cases/case-0.json) | [Scope and commands](DIP/) · [Enhancement code](DIP/main.py#L76) |
| AIE231 · The Blind Turn | [All 5,456 lines](NN/sensor_readings_4.csv) | [Recorded error 5064](NN/record-5064.json) · [Test confusion matrix](NN/results.json) | [One-centimetre experiment](NN/) · [Forward pass](NN/main.py#L34) |
| AIE241 · Mission Intelligence | [129 authored requests](NLP/commands.csv) · [HuRIC](NLP/DATA.md) | [All six missed refusals](NLP/errors.csv) · [Classifier and independent rule](NLP/main.py#L570) | [Notebook](NLP/Mission-Intelligence.ipynb) · [Report](NLP/Mission-Intelligence.pdf) · [Reproduction guide](NLP/) |

## Review in five minutes

Install Python 3.11. Download the [current source ZIP](https://github.com/KhaledSucceed/EVIDENCE-AI-Review/archive/refs/heads/main.zip) and extract it, or clone the repository. Open a terminal at the folder containing `NN`, `NLP` and `DIP`.

```sh
python -B check.py
python -m venv .venv
```

Activate the environment with `.venv\Scripts\activate.bat` in Windows Command Prompt or `. .venv/bin/activate` on macOS or Linux. Then run the demo checks.

```sh
python -m pip install -r requirements.txt
python -B check.py --run
```

The first check needs only the standard library. The second invokes all three programs. It creates a temporary test image for the DIP file path, compares two NN predictions and checks that a negated request cannot create a proposal. Neither check trains on evaluation data. The optional training and notebook packages have separate instructions.

## Questions we would like reviewers to challenge

1. In [DIP](DIP/), does performance on simulated degradations justify claims about a new photograph? Which pairs get worse?
2. In [NN](NN/), how much evidence about a different environment can a chronological split of one run provide?
3. In [NLP](NLP/), why can a classifier prefer enhancement while a rule refuses the same sentence?

For reproducible feedback, record the [commit](https://github.com/KhaledSucceed/EVIDENCE-AI-Review/commits/main/), course, case number, observed output and the question. Keep personal details and images out of public issues. The main branch shows the latest published review. A downloaded ZIP is a snapshot. Update a clean clone with `git pull --ff-only`.

## Scope and disclosure

Each directory has one primary course program, `main.py`. This repository is for review. It does not assert acceptance of an academic topic, a grade, individual contribution or a hardware demonstration. Wall following is a candidate. Mission Intelligence uses word features and a separate rule check. Both topics still need academic confirmation. The image study uses a restricted archive. Numerical results and instructions for an authorised rerun are included. No course PDF or private image is redistributed.

See the [data and source register](DATA.md) for origins, split definitions and the limits of these results. OpenAI Codex assisted with implementation, testing, analysis, review materials and documentation. Team members must independently verify every claim and accurately identify their own work.

## How the review plays

[Camera and renderer](Studio/dive/inside/cinema.mjs) · [Shared route](Studio/dive/inside/route.mjs) · [Read-only controls](Studio/dive/inside/review.mjs) · [Narrative and evidence](Studio/dive/inside/reading-room.mjs) · [Data checks](Studio/dive/inside/review-bank.mjs)

To preview a clean copy, run `python -m http.server 8000 --bind 127.0.0.1` from this folder and open `http://127.0.0.1:8000/`. The page needs a secure origin or loopback to check the data. It has no camera, upload or command endpoint. A browser without WebGL can still read the measurements. The public deployment follows the approved public branch. The private development history stays separate.

Rendering uses [Three.js](Studio/vendor/three/LICENSE), [DM Sans](Studio/fonts/DMSans-OFL.txt) and [Instrument Serif](Studio/fonts/InstrumentSerif-OFL.txt). Their licenses cover the named rendering resources. Dataset terms are in [DATA.md](DATA.md).
