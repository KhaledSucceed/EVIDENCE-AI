# Mission Intelligence

## Can the model learn a prohibition?

[Compare raw inspection predictions](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation#live-request) · [Compare ground directions](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation&view=steering#request) · [Training, failure cases and replay](Transformer.md#the-paired-experiment)

CP51 adds supervised pairs to two separate tasks. On newly written challenges the original and paired encoders correctly reject 8 → 22 of 24 inspection prohibitions and 9 → 22 of 24 ground prohibitions. Requiring **both** sentences to be right lowers the paired counts to 14 and 12 of 24 pairs. The paired word-count models win on total correct. Read the [per-class results](negation/evaluation.json) and the [split definitions](DATA.md#paired-supervision).

~~~sh
python -X utf8 NLP/main.py --negation "Never restore this blurry frame" --detail
~~~

This is a failure. The raw paired encoder says **enhance**, then the separate review withholds the suggestion. Neither the review nor any later confirmation changes the model score. No vehicle moves.

## Earlier studies and controls

**[Type a new request](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language#refusal)** · **[Try an Egyptian Arabic turn](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&view=steering#request)** · [Practice pairs, held-out errors and course references](Transformer.md#what-happens-when-we-remove-not)

The **Try text** lab runs both classifiers in your tab. Inspect the proposed label and the separate decision. **Transformer** opens the recorded training study. The report and notebook below cover the earlier word-model comparison. The lab, its rehearsal inputs and its decisions are a separate extension.

[All courses](../README.md) / [Source register](../DATA.md)

**[Open the Transformer](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&ground=1) · [Run a new request](Transformer.md#run-it) · [See the exact source](main.py#L1030-L1585)**

Two compact encoders were trained from scratch. They address [inspection requests](commands.csv) and [ground directions](steering/turns.csv) separately. The word-count baselines won both small tests. [Compare results and failures](steering/evaluation.json), [inspect the trained files](steering/models.json) or [check lecture pages](Academic-ledger.csv). The website offers recorded examples. New sentences run locally with Python.

## Earlier word-model experiment

The following report, completed notebook and CLI describe the preserved comparison before the encoder extension. The new CLI above uses the same Python file. Old results keep the original implementation hash.

Use **NLP** as the project root for the commands and notebook below. From a clone of the combined review, first run `cd NLP`.

**AIE241 · Natural Language Processing**  
Can an inspection robot distinguish “Restore the image” from “Do not restore the image”? The selected classifier favors enhancement in both cases. The grammar refuses the negation. The operator can see both decisions.

[Technical report](Mission-Intelligence.pdf) · [Executed notebook](Mission-Intelligence.ipynb) · [Code](main.py) · [Protocol](protocol.json) · [Data](DATA.md) · [Checks](tests/independent.py)

## Run the live discussion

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

## What learned?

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

## Reproduce and challenge

```sh
python -B tests/test_mission.py
python -B tests/independent.py
python -B main.py --audit
python -B main.py --evaluate review.json
```

The independent verifier uses only the standard library. It reconstructs the stored classifier decisions and checks 14,715 tag decisions and the 284-row challenge against the original annotations. Expect eleven contract tests, five reported methods and all three tagger counts above. The audit exposes split duplicates and term coverage. Keep the original snapshots unchanged.

To refit all three alternatives in a separate CPU environment, install `requirements-training.txt`, then run `python -B main.py --train fitted.json`. The recorded environment uses PyTorch 2.16.0+cpu. If this build is unavailable, the frozen demonstration and tests remain usable. Compare `fitted.json` with `model.json` before drawing conclusions. Do not choose a new configuration from the test errors.

For the companion, install `requirements-notebook.txt` into a Jupyter-compatible kernel. Open the notebook at the repository root. Run all cells in order. Change `request` only for the unscored section. The notebook calls the same course implementation.

## References and disclosure

The technical report maps each method to the supplied NLP lecture PDF and the final discussion guide. The course program is [main.py](main.py). Other Python files are tests. The project does not redistribute lecture PDFs. This package provides an independent technical review of the team's intended topic. Administrative approval is not asserted.

OpenAI Codex assisted with implementation, evaluation runs, tests, verification, writing, the notebook and presentation. Model scores and histories come from executed code. Students remain responsible for reviewing their work, rerunning it and explaining their individual contributions truthfully.
