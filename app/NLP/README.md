# 💬 AIE241 · Read it back

![Course: AIE241 · NLP](https://img.shields.io/badge/Course-AIE241%20%C2%B7%20NLP-0B7A75?style=flat-square) ![Python: 3.11](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white) ![scikit-learn: 1.8.0](https://img.shields.io/badge/scikit--learn-1.8.0-F7931E?style=flat-square&logo=scikitlearn&logoColor=white) ![NLTK: 3.10.4](https://img.shields.io/badge/NLTK-3.10.4-154F5B?style=flat-square) ![Languages: English · Egyptian Arabic](https://img.shields.io/badge/Languages-English%20%C2%B7%20Egyptian%20Arabic-C8553D?style=flat-square) ![Motor output: disabled](https://img.shields.io/badge/Motor%20output-disabled-B71C1C?style=flat-square)

[Present](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241) · [Find your section](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html#AIE241) · [Current technical report](https://khaledsucceed.github.io/EVIDENCE-AI/REPORT.html) · [Executed notebook](Readback.ipynb) · [Test a question](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&view=frame#evidence)

## 🔁 Replaying the study

Begin by [moving one “not”](contrast/README.md). Compare both models before applying the review rule. Then switch from a single label to the token roles in “Inspect pipe A but do not inspect pipe B”. The intake mode is explicit. The program predicts word roles and groups them using a written rule. Questions use a separate retrieval and validation procedure. There are no defect labels. All scientific logic is in `main.py`. The app does not interpret a request as a finding or a command to move.

From the repository root, use Python 3.11 and a fresh environment. For this course alone, install `python -m pip install -r app/NLP/requirements.txt`. For the interactive notebook install `python -m pip install -r app/NLP/requirements-notebook.txt` in your selected kernel. The [root instructions](../../README.md) cover the two command modes. Run the following in UTF-8.

```text
python app/NLP/main.py --readback "Inspect pipe A but do not inspect pipe B" --full
python app/NLP/main.py --readback "حسّن الصورة ومتتبعش الحيطة" --whole-words
python app/NLP/main.py --readback "حسّن الصورة ومتتبعش الحيطة" --full
python app/NLP/main.py --qa "How many tiles are flagged in this photo?" --fixture --full
python app/NLP/main.py --qa "Which pipes contained cracks?" --fixture --full
python app/NLP/main.py --role-audit
python app/NLP/main.py --evaluate-roles NLP/readback/frozen --output ../replayed-roles.json
python app/NLP/main.py --evaluate-qa NLP/readback/qa-freeze.json --output ../replayed-qa.json
```

The first request returns `want` for A and `avoid` for B. The joined negative is unknown in the whole-word comparison. The split reading shows the excluded action. The stored fixture gives 10 flagged tiles. A crack question is withheld. The 84-request exact counts were 29 unigram, 78 bigram with backoff and 9 attention on split forms. The 120-item published English task uses a different target definition. Never pool its numbers with the authored task.

The notebook executes the frozen comparisons. Its environment needs the live dependencies plus a Jupyter kernel. The optional `requirements-notebook.txt` records tools for notebooks, and `readback/requirements-fit.txt` describes the separate CPU training environment. Preserve the fixed split and model choice. Optional fitting is available through `python app/NLP/main.py readback --help`. Use fresh output paths, select on validation only and never report a new exploratory response as a held-out score.

## 🆕 What changed in CP59?

The 36 contrast pairs compare two training sets using frozen classifiers before applying the review policy. On the paired fit, both classifiers get 8/8 explicit negative pairs fully correct but 0/12 complete scope pairs. The paired Transformer changes its probabilities on all 12 scope pairs without changing its top class. The [position control](contrast/positions.json) repeats those inputs with the learned positions removed, without training or replacing the checkpoint.

The word-role study is separate. On split forms, the selected bigram model with backoff matched every requested role on 78 of 84 instructions. The attention model got 9 of 84. For [questions](readback/qa-evaluation.json), count retrieval and TF-IDF tied on validation. Counts came first in the locked order. It returned 45 correct decisions in 48 test questions, including 12 correct refusals. None of those facts demonstrates general-purpose language understanding or crack detection.

The accompanying browser implementation is [browser-inference.mjs](../Studio/dive/inside/scene/browser-inference.mjs). [Export the retrieval assets](../../tools/export_browser.py) and [verify Python parity](../../tools/verify_browser.py) after approved changes. The original study and the comparison use different inputs and scoring rules. Do not merge their results.

OpenAI Codex assisted with writing controlled samples, implementation, testing and analysis. See [the disclosure](https://khaledsucceed.github.io/EVIDENCE-AI/REPORT.html#part-12).

---

# 🧭 Mission Intelligence

[Open the 15 scenes](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&edition=study) · [Earlier technical report](Mission-Intelligence.pdf) · [Executed notebook](Mission-Intelligence.ipynb) · [Source](main.py) · [Data](DATA.md)

## 🚫 Can the model learn a prohibition?

[Compare raw inspection predictions](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation#live-request) · [Compare ground directions](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation&view=steering#request) · [Training, failure cases and replay](Transformer.md#the-paired-experiment)

CP51 adds supervised pairs to two separate tasks. On newly written challenges the original and paired encoders correctly reject 8 → 22 of 24 inspection prohibitions and 9 → 22 of 24 ground prohibitions. Requiring **both** sentences to be right lowers the paired counts to 14 and 12 of 24 pairs. The paired word-count models win on total correct. Read the [per-class results](negation/evaluation.json) and the [split definitions](DATA.md#paired-supervision).

~~~sh
python -X utf8 app/NLP/main.py --negation "Never restore this blurry frame" --detail
~~~

This is a failure. The raw paired encoder says **enhance**, then the separate review withholds the suggestion. Neither the review nor any later confirmation changes the model score. No vehicle moves.

## 📂 Earlier studies and controls

**[Type a new request](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language#refusal)** · **[Try an Egyptian Arabic turn](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&view=steering#request)** · [Practice pairs, held-out errors and course references](Transformer.md#what-happens-when-we-remove-not)

The **Try text** lab runs the saved classifiers in your tab. Compare the top label before review with the final decision. **Transformer** opens the recorded training study.

The report covers the word models and HuRIC on pp. 1–9. Pages 10–12 explain the paired inspection experiment. The notebook replays both studies using the same course program. Each paired model caught 22 of the 24 prohibitions. The word-count model got 21 affirmative requests right and the Transformer got 15. This accounts for the six additional correct predictions on the 48-request challenge.

Try the same words with each saved model from the NLP folder. The third command writes a new file. Choose a fresh output path on subsequent runs.

```sh
python -B main.py --negation "Do not suggest a navigation action now"
python -B main.py --negation "Never restore this blurry frame"
python -B main.py --evaluate-negation --output paired.json
```

For the first request the original Transformer favors navigation at 57.79%. The paired Transformer chooses rejection at 99.83%. In the second, the paired Transformer wrongly favors enhancement at 61.13%. The independent review withholds the request. Neither case moves the robot.

[All courses](../../README.md) / [Source register](../../DATA.md)

**[Open the Transformer](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&ground=1) · [Run a new request](Transformer.md#run-it) · [See the exact source](main.py#L1030-L1585)**

Two compact encoders were trained from scratch. They address [inspection requests](commands.csv) and [ground directions](steering/turns.csv) separately. The word-count baselines won both small tests. [Compare results and failures](steering/evaluation.json), [inspect the trained files](steering/models.json) or [check lecture pages](Academic-ledger.csv). You can try new sentences in the browser or in Python. The website and report keep the separate ground experiment outside the inspection scores.

## 🔤 Earlier word-model experiment

The original word experiment retains its source hash. The notebook uses the existing independent checker to verify that earlier source and the current extended file. The source hashes differ because the Transformer and paired experiments were added later.

Use **NLP** as the project root for the commands and notebook below. From a clone of the combined review, first run `cd NLP`.

**AIE241 · Natural Language Processing**  
Can an inspection robot distinguish “Restore the image” from “Do not restore the image”? The selected classifier favors enhancement in both cases. The grammar refuses the negation. The operator can see both decisions.

[Earlier technical report](Mission-Intelligence.pdf) · [Executed notebook](Mission-Intelligence.ipynb) · [Code](main.py) · [Protocol](protocol.json) · [Data](DATA.md) · [Checks](tests/independent.py)

## 🚀 Run the live discussion

Use Python 3.11.9 or a compatible 3.11 environment. Create a virtual environment and select its interpreter. From this repository root run the following.

```sh
python -m venv .venv
```

Select `.venv/Scripts/python.exe` on Windows or `.venv/bin/python` on Linux/macOS. With that environment active, run the following.

```sh
python -m pip install -r requirements.txt
python -B main.py --summary
python -B main.py --ask "Do not restore the image"
python -B main.py --ask "What is navigation accuracy?"
python -B main.py --demo
```

Type one new English sentence per line. A blank line ends the session. No external API, additional NLTK corpus, camera, GPU, board or motor controller is needed. With `--json`, inspect the original and canonical input, tokens, the display-only POS alternatives, active terms, weights, score contributions, five probabilities, rule reason, evidence and advisory proposal. Use `--no-pos` for an untagged trace without NLTK tagging. The classifier still needs NumPy.

| Input to try | What to explain |
| --- | --- |
| Follow the wall | A navigation proposal still awaits review. |
| Please enhnace the image | The grammar corrects a listed spelling error. The classifier receives the original spelling. |
| Do not restore the image | The chosen classifier suggests enhancement at 48.14%. Negation blocks the proposal. |
| Follow the wall and turn left | Compound instruction refused. |
| What is navigation accuracy? | The stored navigation result is returned with its evidence field. |
| Capture a photo | Image enhancement does not imply camera control. |

To save only an advisory request, use `python -B main.py --ask "Follow the wall" --save-proposal review-request.json` and type `CONFIRM` when prompted. Withholding confirmation produces no file. The program refuses to overwrite an existing output and always keeps `motor_output=false`. The standalone course program stops at the proposal. The shared presentation checks session-specific confirmation separately. The station and board are outside this course repository.

## 🧠 What learned?

[The representation](main.py#L88-L117) is fitted on 75 training rows. The three alternatives use word counts, word TF-IDF or adjacent-pair TF-IDF. [Training](main.py#L143-L199) fixes the seed at 42, the learning rate at 0.3 and the number of full-batch updates at 180. The single linear layer outputs five scores. The stored BoW model minimized validation cross-entropy at 0.471448 and got 18/20 validation requests correct.

[The grammar](main.py#L441-L636) operates independently on the full request. It decides whether the request can be supported. [Retrieval](main.py#L246-L352) filters six records by target and focus. Any matching TF-IDF terms are explanatory. [Tagging](main.py#L690-L779) is a separate seven-release experiment. The live label display is excluded from intent decisions.

| Method | Correct out of 34 | Accuracy | Macro-F1 |
| --- | ---: | ---: | ---: |
| Majority, fixed tie order | 6 | 17.65% | 0.0600 |
| Grammar | 34 | 100.00% | 1.0000 |
| BoW | 28 | 82.35% | 0.8286 |
| TF-IDF | 25 | 73.53% | 0.7138 |
| Bigram TF-IDF | 22 | 64.71% | 0.6251 |

All six BoW errors occurred on no-action cases. Inspect indices 119, 120, 122, 125, 127 and 128 in [the full results](results.json). These are zero-based data indices after the CSV header. The 129 examples are authored, and the split had been inspected previously. Four train–test wording patterns match after removing courtesy phrases for audit purposes. The rule score cannot establish generalization.

HuRIC contributes 656 English sentences and 4,905 tokens. Default, unigram and bigram with backoff got 1,329, 4,439 and 4,451 tags right. Separately, 284 selected HuRIC requests express unsupported tasks. The grammar refused 284, while BoW proposed 62 navigation and 10 enhancement labels. See [scope and licensing](DATA.md).

## 🧪 Reproduce and challenge

```sh
python -B tests/test_mission.py
python -B tests/independent.py
python -B main.py --audit
python -B main.py --evaluate review.json
```

The independent verifier uses only the standard library. It reconstructs the stored classifier decisions and checks 14,715 tag decisions and the 284-row challenge against the original annotations. Expect eleven contract tests, five reported methods and all three tagger counts above. The audit exposes split duplicates and term coverage. Keep the original snapshots unchanged.

To refit all three alternatives in a separate CPU environment, install `requirements-training.txt`, then run `python -B main.py --train fitted.json`. The recorded environment uses PyTorch 2.16.0+cpu. If this build is unavailable, the frozen demonstration and tests remain usable. Compare `fitted.json` with `model.json` before drawing conclusions. Do not choose a new configuration from the test errors.

For the companion, run `python -m pip install -r requirements-notebook.txt` in the environment selected by your Jupyter editor. Open `app/NLP/Mission-Intelligence.ipynb` with the **NLP folder** as the working directory. Run all 13 code cells in order. The last four reproduce the frozen evaluations, count both halves of the pairs, inspect one attention row and replay the failure. Change `live_request` for a new, unscored input. The notebook calls the same course implementation.

## 📖 References and disclosure

The technical report maps each method to the supplied NLP lecture PDF and the final discussion guide. The course program is [main.py](main.py). Other Python files are tests. The project does not redistribute lecture PDFs. This package provides an independent technical review of the team's intended topic. Administrative approval is not asserted.

OpenAI Codex assisted with implementation, evaluation runs, tests, verification, writing, the notebook and presentation. Model scores and histories come from executed code. Students remain responsible for reviewing their work, rerunning it and explaining their individual contributions truthfully.
