# EVIDENCE AI · Before it moves

**[Open the live presentation](https://khaledsucceed.github.io/EVIDENCE-AI-Review/)** &nbsp; · &nbsp; [Find the datasets](DATA.md) &nbsp; · &nbsp; [Edit on GitHub](https://github.dev/KhaledSucceed/EVIDENCE-AI-Review)

A robot approaches a turn. Its log says **sharp right**. The network says **forward**. Which evidence would make you stop?

The image, the four distance readings and the request come from independent sources. The operator reviews a simulated response. No motors or cameras are connected to this website.

## Choose a route

| Presentation | Show the audience | Open the evidence |
| --- | --- | --- |
| [All 35 stops](https://khaledsucceed.github.io/EVIDENCE-AI-Review/) | Follow one inspection from the lens to human review. | [Sources, splits and limits](DATA.md) |
| [CSE281 · DIP](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281) | [Rebuild a pixel](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281#kernel). Compare a success and a regression. | [600 pairs](app/DIP/stages.csv) · [Case 12](app/DIP/cases/case-12.json) · [Case 0](app/DIP/cases/case-0.json) · [Code](app/DIP/main.py#L76) |
| [AIE231 · NN](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE231) | [Move the front reading by one centimetre](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE231#turn). Only 90 cm has a recorded label. | [5,456 rows](app/NN/sensor_readings_4.csv#L5065) · [Error 5064](app/NN/record-5064.json) · [Results](app/NN/results.json) · [Code](app/NN/main.py#L34) |
| [AIE241 · NLP](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE241) | [Investigate a missed refusal](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE241#refusal). Compare the classifier with the rule. | [129 requests](app/NLP/commands.csv) · [Six misses](app/NLP/errors.csv) · [HuRIC](app/NLP/DATA.md) · [Code](app/NLP/main.py#L570) |

Scroll or use the arrows. **M** opens the menu, **E** opens the calculation, lecture pages and source lines. **Space** pauses or resumes the guide. Use the controls on screen to try a change, reset it or export the selected record.

The site presents recorded results and numeric image diagrams. Run the [image program](app/DIP/), [navigation experiment](app/NN/) or [language interface](app/NLP/) in Python for new inputs. The [NLP report](app/NLP/Mission-Intelligence.pdf) and [executed notebook](app/NLP/Mission-Intelligence.ipynb) are in the NLP folder.

## Find your part

Expand your course. Choose two sections in order of preference and reply privately. Open a topic to rehearse its first scene. Use the line links to show the code, then explain one input, one result and one limitation. A cue is a speaking point. Several cues may share a scene. Each route has a 12-minute rehearsal budget.

<details>
<summary><strong>CSE281 · DIP</strong> · 7 sections · 12 cues · 6 stops</summary>

| Part | Open your first scene | Cues | Time | Start in main.py |
| --- | --- | --- | --- | --- |
| DIP-01 | [The inspection question](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281#exposure) | 1–2 | 1:35 | [48](app/DIP/main.py#L48) · [621](app/DIP/main.py#L621) |
| DIP-02 | [Source identity and split](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281#exposure) | 3 | 1:35 | [361](app/DIP/main.py#L361) |
| DIP-03 | [One pixel in three channels](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281#planes) | 4 | 1:45 | [72](app/DIP/main.py#L72) |
| DIP-04 | [The nine-pixel calculation](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281#kernel) | 5 | 1:45 | [508](app/DIP/main.py#L508) |
| DIP-05 | [Preset choice and reference scores](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281#relief) | 6–7 | 1:50 | [391](app/DIP/main.py#L391) · [325](app/DIP/main.py#L325) |
| DIP-06 | [Failures behind the average](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281#relief) | 8–9 | 1:45 | [407](app/DIP/main.py#L407) · [569](app/DIP/main.py#L569) |
| DIP-07 | [Stage comparison and operator review](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=CSE281#exceptions) | 10–12 | 1:45 | [630](app/DIP/main.py#L630) · [559](app/DIP/main.py#L559) · [673](app/DIP/main.py#L673) |

[All cue actions, course references and handoffs](app/DIP/cues.csv) · [Function index](app/DIP/functions.csv) · [Run this course](app/DIP/)

</details>

<details>
<summary><strong>AIE231 · NN</strong> · 6 sections · 13 cues · 10 stops</summary>

| Part | Open your first scene | Cues | Time | Start in main.py |
| --- | --- | --- | --- | --- |
| NN-01 | [Problem, dataset and split](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE231#range) | 1–3 | 1:55 | [20](app/NN/main.py#L20) · [315](app/NN/main.py#L315) · [74](app/NN/main.py#L74) |
| NN-02 | [Input checks and normalisation](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE231#network) | 4 | 1:50 | [41](app/NN/main.py#L41) |
| NN-03 | [Architecture and forward propagation](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE231#sum) | 5 | 2:00 | [34](app/NN/main.py#L34) |
| NN-04 | [Loss, backpropagation and updates](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE231#loss) | 6–7 | 2:10 | [290](app/NN/main.py#L290) · [101](app/NN/main.py#L101) |
| NN-05 | [Training, selection and evaluation](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE231#epochs) | 8–10 | 2:05 | [126](app/NN/main.py#L126) · [175](app/NN/main.py#L175) · [61](app/NN/main.py#L61) |
| NN-06 | [Failure analysis and operator review](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE231#turn) | 11–13 | 2:00 | [366](app/NN/main.py#L366) · [323](app/NN/main.py#L323) · [286](app/NN/main.py#L286) |

[All cue actions, course references and handoffs](app/NN/cues.csv) · [Function index](app/NN/functions.csv) · [Run this course](app/NN/)

</details>

<details>
<summary><strong>AIE241 · NLP</strong> · 6 sections · 15 cues · 15 stops</summary>

| Part | Open your first scene | Cues | Time | Start in main.py |
| --- | --- | --- | --- | --- |
| NLP-01 | [The request, the words and the split](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE241#request) | 1–3 | 1:55 | [909](app/NLP/main.py#L909) · [73](app/NLP/main.py#L73) · [817](app/NLP/main.py#L817) |
| NLP-02 | [From words to feature values](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE241#counts) | 4–5 | 1:55 | [88](app/NLP/main.py#L88) · [104](app/NLP/main.py#L104) |
| NLP-03 | [Learned weights and the suggested intent](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE241#product) | 6–7 | 2:00 | [219](app/NLP/main.py#L219) · [222](app/NLP/main.py#L222) |
| NLP-04 | [Training, validation and the six errors](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE241#validation) | 8–10 | 2:10 | [185](app/NLP/main.py#L185) · [871](app/NLP/main.py#L871) · [895](app/NLP/main.py#L895) |
| NLP-05 | [HuRIC tagging and evidence questions](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE241#tags) | 11–12 | 2:00 | [725](app/NLP/main.py#L725) · [335](app/NLP/main.py#L335) |
| NLP-06 | [Live requests, refusals and confirmation](https://khaledsucceed.github.io/EVIDENCE-AI-Review/?present=AIE241#boundary) | 13–15 | 2:00 | [790](app/NLP/main.py#L790) · [918](app/NLP/main.py#L918) · [639](app/NLP/main.py#L639) |

[All cue actions, course references and handoffs](app/NLP/cues.csv) · [Function index](app/NLP/functions.csv) · [Run this course](app/NLP/)

</details>

The sections are rehearsal options. Confirm the roster and speaking order with the team. Keep personal details and votes private. Each person should be able to locate the input, explain an error and demonstrate the whole course.

## Review in five minutes

Install Python 3.11. Download the [current source ZIP](https://github.com/KhaledSucceed/EVIDENCE-AI-Review/archive/refs/heads/main.zip) and extract it, or clone the repository. Open a terminal at the folder containing `check.py`.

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

1. In [DIP](app/DIP/), does performance on simulated degradations justify claims about a new photograph? Which pairs get worse?
2. In [NN](app/NN/), how much evidence about a different environment can a chronological split of one run provide?
3. In [NLP](app/NLP/), why can a classifier prefer enhancement while a rule refuses the same sentence?

For reproducible feedback, record the [commit](https://github.com/KhaledSucceed/EVIDENCE-AI-Review/commits/main/), course, case number, observed output and the question. Keep personal details and images out of public issues.

## Underwater pipe research

A separate study compares ways to find pipes in underwater images. It is not one of the three courses, the website does not use it, and no Raspberry Pi has run it. Read the [results and limits](docs/Underwater-plan.md), see the [evaluation script](hardware/training/rgb/blocks_eval.py) or [run a saved model](hardware/training/rgb/models/README.md).

## Where things live

| Folder | Contents |
| --- | --- |
| [app](app) | The three course programs (`DIP`, `NN`, `NLP`) and the `Studio` website modules. They find each other as siblings, so keep them together. |
| [review](review) | Saved measurements that the website checks and displays. |
| [hardware/training/rgb](hardware/training/rgb) | Underwater pipe research scripts. |
| [docs](docs) | Underwater research record. |

Saved records, function indexes and speaking cues use the short names `DIP/`, `NN/`, `NLP/` and `Studio/`. Find those folders under `app/`.

## Scope and disclosure

Each directory has one primary course program, `main.py`. This repository is for review. It does not assert acceptance of an academic topic, a grade, individual contribution or a hardware demonstration. Wall following is a candidate. Mission Intelligence uses word features and a separate rule check. Both topics still need academic confirmation. The image study uses a restricted archive. Numerical results and instructions for an authorised rerun are included. No course PDF or private image is redistributed.

See the [data and source register](DATA.md) for origins, split definitions and the limits of these results. OpenAI Codex assisted with implementation, testing, analysis, review materials and documentation. Claude assisted with the underwater research and the folder layout. Team members must independently verify every claim and accurately identify their own work.

## Work together on GitHub

1. Open the [browser editor](https://github.dev/KhaledSucceed/EVIDENCE-AI-Review). Create a branch, make the edit and choose **Commit & Push**. Open a pull request and review the changed files together.
2. Use [the launch page](index.html), [presentation text](app/Studio/dive/inside/story/reading-room.mjs), [route](app/Studio/dive/inside/core/route.mjs) and [controls](app/Studio/dive/inside/review.mjs) for presentation changes. Run Python checks in a Python environment. Review the affected files against `SHA256SUMS` before updating the matching entries. A changed scientific input requires a new evidence check.
3. Once changes reach **main**, GitHub Pages builds the published version. Check [deployment status](https://github.com/KhaledSucceed/EVIDENCE-AI-Review/actions) before refreshing the live site. A saved browser edit needs a push. ZIPs stay at the downloaded version. Update a clean local clone with `git pull --ff-only`.

Keep original photographs, course documents, personal information and private rehearsal files out of public commits.

## How the review plays

[Camera and renderer](app/Studio/dive/inside/scene/cinema.mjs) · [Shared route](app/Studio/dive/inside/core/route.mjs) · [Read-only controls](app/Studio/dive/inside/review.mjs) · [Narrative and evidence](app/Studio/dive/inside/story/reading-room.mjs) · [Data checks](app/Studio/dive/inside/data/review-bank.mjs)

To preview a clean copy, run `python -m http.server 8000 --bind 127.0.0.1` from this folder and open `http://127.0.0.1:8000/`. The page needs a secure origin or loopback to check the data. It has no camera, upload or command endpoint. A browser without WebGL can still read the measurements.

Rendering uses [Three.js](app/Studio/vendor/three/LICENSE), [DM Sans](app/Studio/fonts/DMSans-OFL.txt) and [Instrument Serif](app/Studio/fonts/InstrumentSerif-OFL.txt). Their licenses cover the named rendering resources. Dataset terms are in [DATA.md](DATA.md).
