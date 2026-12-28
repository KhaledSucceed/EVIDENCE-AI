# EVIDENCE AI · Before it moves

**[Open the live presentation](https://khaledsucceed.github.io/EVIDENCE-AI/)** &nbsp; · &nbsp; [Find the datasets](DATA.md) &nbsp; · &nbsp; [Edit on GitHub](https://github.dev/KhaledSucceed/EVIDENCE-AI)

A robot approaches a turn. Its log says **sharp right**. The network says **forward**. Which evidence would make you stop?

The image, the four distance readings and the request come from independent sources. The operator reviews a simulated response. No motors or cameras are connected to this website.

## CP50 · Challenge the robot

**[Try a new sentence](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language#refusal)** · **[Egyptian Arabic turns](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&view=steering#request)** · **[Inspect two possible pipes](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe#exceptions)** · **[Read the 900 measurements](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&view=study#exceptions)**

1. **Ask for a navigation suggestion, then negate it.** Both classifiers make the same mistake on the opening example. Select **Try the pair** to compare the two sentences. **Omit word** removes one token and recomputes the scores without changing the original decision. The classifiers run locally from the frozen weights. [How to explain the failure](NLP/Transformer.md#what-happens-when-we-remove-not).
2. **Point to the pipe.** A previous reading at x = 319.5 falls in the gap between two strips. Select **Mask** to see why the new check declines to report a centre. Then switch to **900 trials** and compare [three real test variants](DIP/README.md#three-cases-to-demonstrate). The measurements come from 60 underwater originals with simulated water conditions. No original frames or masks are published.

At a DIP or NLP stop, press **B** or choose **PipeFollow** or **Try text**. Drag to orbit, step with the arrow keys and open **Values & sources** for the calculations. **Export** saves to your device. A language export contains your typed sentence. **Escape** returns to the same stop.

The model and the manual review rules have separate outputs. A hold has a cost. The inspection screen withheld all 10 expected refusals and also withheld 10 of 24 supported requests. It is a deliberately limited teaching interface. The original scores and the earlier replay are unchanged.

## CP47 · Earlier comparisons

**[Compare the turn](https://khaledsucceed.github.io/EVIDENCE-AI/?compare=turn#return)** · **[Inspect the pixel](https://khaledsucceed.github.io/EVIDENCE-AI/?compare=image#return)** · **[Challenge a request](https://khaledsucceed.github.io/EVIDENCE-AI/?compare=request#return)**

1. Move the front distance from **89.11** to **89.12 cm**. Watch the two rings change places. Only **90.00 cm** is the original measurement for record 5064. The other positions are fixed-model evaluations with no observed label.
2. Choose **Image**, then switch between cases **12** and **0**. The split lens magnifies one measured RGB sample. The scores compare the whole image with its paired reference. Case 0 loses on both measures.
3. Choose **Request** and **Negation**. Compare the word model with the rule, then open **Transformer** on that same sentence. Close the replay to return to the lens. **Evidence → Download JSON** saves the current comparison.

**[Practice DIP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&practice=1#exposure)** · **[Practice NN](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231&practice=1#turn)** · **[Practice NLP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&practice=1#refusal)**

At any of the 31 course stops, choose **Test me** or press **T**. Attempt the question, reveal the calculation, then open **Inspect the evidence → Show the code**. The player checks the exact course program against its SHA-256 before showing the numbered excerpt. The 19 sections are rehearsal choices. No names or assignments are bundled.

## Explore the Transformer

**[Open the interactive study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&ground=1)** or press **G** in the full or NLP presentation. The same player can replay both trained encoders. For a new sentence, choose **Try text** in the NLP chapter or use [Python and the stored weights](NLP/Transformer.md#run-it). No account or hardware is needed for the browser study.

1. Start with **Follow the wall**. In Attention choose **wall**. Head 1 assigns it 40.33% of this row.
2. Try **Compound**. In Errors inspect test 119. The classifier favors navigation, the request is withheld.
3. Select **Ground turns**. Compare **لف يمين** with **لف يمين ووقف**. Open Review to inspect the decision. Confirmation is simulation only.

[Training and use](NLP/Transformer.md) · [All 280 ground examples](NLP/steering/turns.csv) · [Results and failures](NLP/steering/evaluation.json) · [Windows memory](NLP/Memory.json) · [Code and lecture map](NLP/Academic-ledger.csv)

## Choose a route

| Presentation | Show the audience | Open the evidence |
| --- | --- | --- |
| [All 35 stops](https://khaledsucceed.github.io/EVIDENCE-AI/) | Follow one inspection from the lens to human review. | [Sources, splits and limits](DATA.md) |
| [CSE281 · DIP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281) | [Rebuild a pixel](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#kernel). Compare a success and a regression. | [600 pairs](DIP/stages.csv) · [Case 12](DIP/cases/case-12.json) · [Case 0](DIP/cases/case-0.json) · [Code](DIP/main.py#L76) |
| [AIE231 · NN](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231) | [Move the front reading by one centimetre](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#turn). Only 90 cm has a recorded label. | [5,456 rows](NN/sensor_readings_4.csv#L5065) · [Error 5064](NN/record-5064.json) · [Results](NN/results.json) · [Code](NN/main.py#L34) |
| [AIE241 · NLP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241) | [Investigate a missed refusal](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241#refusal). Compare the classifier with the rule. | [129 requests](NLP/commands.csv) · [Six misses](NLP/errors.csv) · [HuRIC](NLP/DATA.md) · [Code](NLP/main.py#L570) |

Scroll or use the arrows. **M** opens the menu, **E** opens the calculation, lecture pages and source lines. **Space** pauses or resumes the guide. Use the controls on screen to try a change, reset it or export the selected record.

The site combines saved evidence with new text inference in the browser. The [image program](DIP/), [navigation experiment](NN/) and [language interface](NLP/) also accept new inputs in Python. The earlier word-model study, [NLP report](NLP/Mission-Intelligence.pdf) and [executed notebook](NLP/Mission-Intelligence.ipynb) are in the NLP folder. The Transformer experiments have their own [evidence guide](NLP/Transformer.md).

## Find your part

Expand your course. Choose two sections in order of preference and reply privately. Open a topic to rehearse its first scene. Use the line links to show the code, then explain one input, one result and one limitation. A cue is a speaking point. Several cues may share a scene. Each route has a 12-minute rehearsal budget.

<details>
<summary><strong>CSE281 · DIP</strong> · 7 sections · 12 cues · 6 stops</summary>

| Part | Open your first scene | Cues | Time | Start in main.py |
| --- | --- | --- | --- | --- |
| DIP-01 | [The inspection question](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#exposure) | 1–2 | 1:35 | [48](DIP/main.py#L48) · [621](DIP/main.py#L621) |
| DIP-02 | [Source identity and split](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#exposure) | 3 | 1:35 | [361](DIP/main.py#L361) |
| DIP-03 | [One pixel in three channels](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#planes) | 4 | 1:45 | [72](DIP/main.py#L72) |
| DIP-04 | [The nine-pixel calculation](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#kernel) | 5 | 1:45 | [508](DIP/main.py#L508) |
| DIP-05 | [Preset choice and reference scores](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#relief) | 6–7 | 1:50 | [391](DIP/main.py#L391) · [325](DIP/main.py#L325) |
| DIP-06 | [Failures behind the average](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#relief) | 8–9 | 1:45 | [407](DIP/main.py#L407) · [569](DIP/main.py#L569) |
| DIP-07 | [Stage comparison and operator review](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#exceptions) | 10–12 | 1:45 | [630](DIP/main.py#L630) · [559](DIP/main.py#L559) · [673](DIP/main.py#L673) |

[All cue actions, course references and handoffs](DIP/cues.csv) · [Function index](DIP/functions.csv) · [Run this course](DIP/)

</details>

<details>
<summary><strong>AIE231 · NN</strong> · 6 sections · 13 cues · 10 stops</summary>

| Part | Open your first scene | Cues | Time | Start in main.py |
| --- | --- | --- | --- | --- |
| NN-01 | [Problem, dataset and split](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#range) | 1–3 | 1:55 | [20](NN/main.py#L20) · [315](NN/main.py#L315) · [74](NN/main.py#L74) |
| NN-02 | [Input checks and normalisation](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#network) | 4 | 1:50 | [41](NN/main.py#L41) |
| NN-03 | [Architecture and forward propagation](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#sum) | 5 | 2:00 | [34](NN/main.py#L34) |
| NN-04 | [Loss, backpropagation and updates](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#loss) | 6–7 | 2:10 | [290](NN/main.py#L290) · [101](NN/main.py#L101) |
| NN-05 | [Training, selection and evaluation](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#epochs) | 8–10 | 2:05 | [126](NN/main.py#L126) · [175](NN/main.py#L175) · [61](NN/main.py#L61) |
| NN-06 | [Failure analysis and operator review](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#turn) | 11–13 | 2:00 | [366](NN/main.py#L366) · [323](NN/main.py#L323) · [286](NN/main.py#L286) |

[All cue actions, course references and handoffs](NN/cues.csv) · [Function index](NN/functions.csv) · [Run this course](NN/)

</details>

<details>
<summary><strong>AIE241 · NLP</strong> · 6 sections · 15 cues · 15 stops</summary>

| Part | Open your first scene | Cues | Time | Start in main.py |
| --- | --- | --- | --- | --- |
| NLP-01 | [The request, the words and the split](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241#request) | 1–3 | 1:55 | [909](NLP/main.py#L909) · [73](NLP/main.py#L73) · [817](NLP/main.py#L817) |
| NLP-02 | [From words to feature values](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241#counts) | 4–5 | 1:55 | [88](NLP/main.py#L88) · [104](NLP/main.py#L104) |
| NLP-03 | [Learned weights and the suggested intent](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241#product) | 6–7 | 2:00 | [219](NLP/main.py#L219) · [222](NLP/main.py#L222) |
| NLP-04 | [Training, validation and the six errors](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241#validation) | 8–10 | 2:10 | [185](NLP/main.py#L185) · [871](NLP/main.py#L871) · [895](NLP/main.py#L895) |
| NLP-05 | [HuRIC tagging and evidence questions](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241#tags) | 11–12 | 2:00 | [725](NLP/main.py#L725) · [335](NLP/main.py#L335) |
| NLP-06 | [Live requests, refusals and confirmation](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241#boundary) | 13–15 | 2:00 | [790](NLP/main.py#L790) · [918](NLP/main.py#L918) · [639](NLP/main.py#L639) |

[All cue actions, course references and handoffs](NLP/cues.csv) · [Function index](NLP/functions.csv) · [Run this course](NLP/)

</details>

The sections are rehearsal options. Confirm the roster and speaking order with the team. Keep personal details and votes private. Each person should be able to locate the input, explain an error and demonstrate the whole course.

## Review in five minutes

Install Python 3.11. Download the [current source ZIP](https://github.com/KhaledSucceed/EVIDENCE-AI/archive/refs/heads/main.zip) and extract it, or clone the repository. Open a terminal at the folder containing `NN`, `NLP` and `DIP`.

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

For reproducible feedback, record the [commit](https://github.com/KhaledSucceed/EVIDENCE-AI/commits/main/), course, case number, observed output and the question. Keep personal details and images out of public issues.

## Scope and disclosure

Each directory has one primary course program, `main.py`. This repository is for review. It does not assert acceptance of an academic topic, a grade, individual contribution or a hardware demonstration. Wall following is a candidate. Mission Intelligence uses word features and a separate rule check. Both topics still need academic confirmation. The image study uses a restricted archive. Numerical results and instructions for an authorised rerun are included. No course PDF or private image is redistributed.

See the [data and source register](DATA.md) for origins, split definitions and the limits of these results. OpenAI Codex assisted with implementation, testing, analysis, review materials and documentation. Team members must independently verify every claim and accurately identify their own work.

## Work together on GitHub

1. Open the [browser editor](https://github.dev/KhaledSucceed/EVIDENCE-AI). Create a branch, make the edit and choose **Commit & Push**. Open a pull request and review the changed files together.
2. Use [the launch page](index.html), [presentation text](Studio/dive/inside/reading-room.mjs), [route](Studio/dive/inside/route.mjs) and [controls](Studio/dive/inside/review.mjs) for presentation changes. Run Python checks in a Python environment. Review the affected files against `SHA256SUMS` before updating the matching entries. A changed scientific input requires a new evidence check.
3. Once changes reach **main**, GitHub Pages builds the published version. Check [deployment status](https://github.com/KhaledSucceed/EVIDENCE-AI/actions) before refreshing the live site. A saved browser edit needs a push. ZIPs stay at the downloaded version. Update a clean local clone with `git pull --ff-only`.

Keep original photographs, course documents, personal information and private rehearsal files out of public commits.

## How the review plays

[Camera and renderer](Studio/dive/inside/cinema.mjs) · [Shared route](Studio/dive/inside/route.mjs) · [Read-only controls](Studio/dive/inside/review.mjs) · [Narrative and evidence](Studio/dive/inside/reading-room.mjs) · [Data checks](Studio/dive/inside/review-bank.mjs) · [Shared experiment controls](Studio/dive/inside/field.mjs) · [Local browser inference](Studio/dive/inside/field-data.mjs) · [Image optics](Studio/dive/inside/field-optics.mjs)

To preview a clean copy, run `python -m http.server 8000 --bind 127.0.0.1` from this folder and open `http://127.0.0.1:8000/`. The page needs a secure origin or loopback to check the data. It has no camera, upload or command endpoint. A browser without WebGL can still read the measurements.

Rendering uses [Three.js](Studio/vendor/three/LICENSE), [DM Sans](Studio/fonts/DMSans-OFL.txt) and [Instrument Serif](Studio/fonts/InstrumentSerif-OFL.txt). Their licenses cover the named rendering resources. Dataset terms are in [DATA.md](DATA.md).
