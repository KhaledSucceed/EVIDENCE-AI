# ❓ CP59 · Which model is being discussed?

![Course: AIE241 · NLP](https://img.shields.io/badge/Course-AIE241%20%C2%B7%20NLP-0B7A75?style=flat-square) ![Studies: inspection · ground](https://img.shields.io/badge/Studies-inspection%20%C2%B7%20ground-5B4B8A?style=flat-square) ![Runs in: browser and Python](https://img.shields.io/badge/Runs%20in-browser%20and%20Python-0B7A75?style=flat-square) ![Motor output: disabled](https://img.shields.io/badge/Motor%20output-disabled-B71C1C?style=flat-square)

[Move “not”](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&check=pairs) to examine the [frozen contrast study](contrast/README.md). For word roles, open [the separate encoder comparison](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241#context). For questions see [the passage index](readback/passages.json). The command classifier, role tagger and question retrieval system have different targets.

## 📂 Earlier controls

# 🤖 AIE241 · Robot language understanding

<a id="the-paired-experiment"></a>

## 👯 The paired experiment

[Try an inspection request](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation#live-request) · [Try a ground direction](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation&view=steering#request) · [Open a known error](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation&pick=MC012-negative#refusal) · [All raw results](negation/evaluation.json)

Ask the audience to predict what happens **before review**. A decision to withhold on its own tells us little about the classifier.

| Authored example | Inspection encoder with paired training | What to check |
| --- | --- | --- |
| Suggest a navigation action now | navigate 95.91% | Affirmative demonstration |
| Do not suggest a navigation action now | reject 99.83% | The archived encoder had preferred navigate at 57.79%. Its reject probability was 25.18%. Only the fitted model changes between the two predictions on this row. |
| Do suggest a navigation action now | nav_report 98.66% | Omit just “not”. This leaves “Do” in the text and changes token positions. The result differs from the first sentence. |
| Never restore this blurry frame | enhance 61.13% | The new challenge expects reject. The independent review catches this mistake. It still counts as an error. |

**Original**, **Refit control** and **Paired** select the weights behind the attention view and the training replay. Choose a head, query and key. Use **Omit word** to recompute a different input. An attention weight alone does not establish why the label changed. The main score comparison stays visible, and the separate review always reads the paired encoder. **Try positive** switches to the authored partner. **Restore word** clears the omission. A new request has no reference answer. It is never added to training.

### 💪 What changed in training

We kept the architecture previously selected for each task, used the existing supervised training code and fitted fresh parameters. We added **32 affirmative/negative pairs for training and eight for validation per task**. These are separate labelled examples, with no new loss or inference-time negation feature. We fit the vocabulary solely on each arm’s training inputs. The expanded vocabulary and additional training examples can both affect predictions. This exercise cannot isolate the influence of a single token.

| Task | Paired training | Validation | Original test | Vocabulary | Selected rate and epoch | Validation loss |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| Inspection · English | 139 | 36 | 34 | 108 | 0.3 at 51 | 0.501902 |
| Ground simulation · English and Egyptian Arabic | 232 | 72 | 56 | 157 | 0.3 at 62 | 0.784513 |

For each new arm, seed 42 and two learning rates (0.1 and 0.3) give 300 recorded epochs per rate. Choose the lowest validation loss. The original checkpoints retain their original validation splits. The refit control uses only the old training rows with the expanded validation set. The paired word-count model sees the same additional rows as the paired encoder. [Protocol](negation/protocol.json) · [Batches and fitting](main.py#L1817-L1864) · [Training loop](main.py#L1146-L1261) · [Forward pass](main.py#L1294-L1334)

### 🔄 Does the change transfer to another wording?

The extra challenge contains 24 newly written pairs per task. Every pair includes a supported request and a prohibition. Count the raw top label, before any rule. “Both” requires the two labels of **one pair** to be correct together. Accuracy is shown as a count over all 48 challenge sentences. The last column uses the earlier test set as a regression check. It was already examined, and was excluded from fitting and checkpoint selection.

| Task | Model | Affirmative /24 | Negative /24 | Both /24 | Challenge /48 | Macro F1 | Earlier test |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Inspection | Original | 13 | 8 | 1 | 21 | 0.442 | 25/34 |
| Inspection | Refit control | 13 | 8 | 1 | 21 | 0.442 | 25/34 |
| Inspection | Paired encoder | 15 | 22 | 14 | 37 | 0.681 | 26/34 |
| Inspection | Paired word counts | 21 | 22 | 19 | 43 | 0.883 | 29/34 |
| Ground | Original | 12 | 9 | 2 | 21 | 0.418 | 39/56 |
| Ground | Refit control | 12 | 11 | 3 | 23 | 0.445 | 40/56 |
| Ground | Paired encoder | 13 | 22 | 12 | 35 | 0.560 | 42/56 |
| Ground | Paired word counts | 19 | 19 | 15 | 38 | 0.669 | 49/56 |

The paired encoders reject more prohibitions. Word counts have more correct answers overall on each task. The ground encoder gets **3 of 12** Egyptian Arabic affirmatives right, compared with 10 of 12 English affirmatives. It gets 11 of 12 prohibitions right in each language. The ground challenge contains no example labelled `hold`. Its fixed six-class macro average retains that class with F1 of zero. Read [per-class counts and confusion matrices](negation/evaluation.json) before drawing conclusions.

These are small authored exercises with repeated vocabulary. Every challenge sentence is separate from fitting, vocabulary construction and selection. Similar phrasings and familiar tasks remain. Neither result establishes general language understanding or a safe controller. [Inference before review](main.py#L1906-L1915) · [Review rules](main.py#L1633-L1661) · [Checks, pairs and evaluation](main.py#L1917-L1999)

<a id="replay-and-reproduce-cp51"></a>

### 🔁 Replay and reproduce CP51

Run from the repository root in UTF-8 with the [inference packages](requirements.txt). The evaluation command recomputes predictions from all saved models. Give each output a new path. The final three lines are optional CPU refitting steps for the training environment. They leave the published checkpoints unchanged.

~~~sh
python -X utf8 app/NLP/main.py --negation "Do not suggest a navigation action now" --detail
python -X utf8 app/NLP/main.py --task steering --negation "متلفش يمين"
python -X utf8 app/NLP/main.py --evaluate-negation --output replay-pairs.json
python -m pip install -r NLP/requirements-training.txt
python -X utf8 app/NLP/main.py --fit-negation new-models
python -X utf8 app/NLP/main.py --models new-models --evaluate-negation --output new-results.json
~~~

Two CPU fits in the recorded environment yielded identical files for each of the six fitted models. [Model hashes](negation/models.json) · [Training examples](negation/train.csv) · [Validation examples](negation/validation.csv) · [Challenge](negation/challenge.csv). On the website, **Training** steps through losses and the recorded **out.weight[0,0]** update. It never fabricates intermediate epochs. The live prediction uses the selected checkpoint throughout.

**Course trace.** NLP Full Lec..pdf pp. 48–62 and 68 cover tokens, pp. 126–130, 143–161 and 169 cover vectors, attention and classification, pp. 212–213 cover training and validation, pp. 265–272 cover word features, and pp. 101–104 cover evaluation. The AIE241 discussion guide pp. 2–4 motivate the baseline, error analysis and live input. The phrases, pair counts, split sizes, rates, grouping and review decisions are project choices. AI assistance contributed to authored data, implementation, evaluation, the interface, testing and writing. No student contributions or approval are inferred.

<a id="what-happens-when-we-remove-not"></a>

## 🚫 What happens when we remove *not*?

This section reproduces CP50 with the original checkpoints. Its scores describe the earlier models. Use **Negation** in the shared lab to switch to CP51.

[Try a new English request](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language#refusal) · [Try English or Egyptian Arabic turns](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&view=steering#request) · [Inspect the saved numbers](language-study.json)

**What the robot needs to know.** Is the operator asking for a navigation suggestion, an image enhancement, one of two reports, or something outside those tasks? A single word can reverse the instruction. The lab sends the original token sequence to both classifiers. It does not correct spelling or call an online model.

1. **Predict first.** Start with “Do not suggest a navigation action now”. The intended class is reject. The word-count model chooses navigate at 81.54%. The Transformer chooses navigate at 57.79%. An independent full-request check finds the negation and withholds the suggestion. Both classification mistakes remain visible.
2. **Change the input.** Choose **Try the pair** to remove “do not” together. Then restore the negative version, select **not** as the key and press **Omit word**. Only this occurrence is removed and later positions move left. The altered sequence receives scores only. It never enters the decision step.
3. **Inspect a single calculation.** Select a head, query and key. Each ribbon uses the attention value for that query and key. **Values & sources** shows the query–key dot products, row Softmax and weighted contributions to the first value coordinate. The heads are concatenated and projected. Shared feed-forward layers process each position. A linear layer reads position one and produces label scores. Attention alone does not establish a reason for a prediction.
4. **Test unfamiliar wording.** Type your own request and press **Run**. Try a second input that changes a single condition. A refusal, an unfamiliar word, a compound request or a disagreement cannot produce an action. The lab accepts a deliberately narrow set of explicit commands. The earlier question-and-evidence interface remains available separately.

### 📊 Controlled inference comparison

These are four extra rehearsal pairs. We checked all eight token sequences against the original 129 requests. They were neither used to train the models nor added to the test score. The inputs share vocabulary with the study. The last column removes only **not**, keeping **do**. The entries are the frozen Transformer’s Softmax percentages for **reject**.

| Affirmative input | Original | With “do not” | After omitting “not” |
| --- | ---: | ---: | ---: |
| Suggest a navigation action now | 1.14% | 25.18% | 15.35% |
| Improve the picture | 2.77% | 88.67% | 91.69% |
| Display the navigation report now | 7.66% | 73.09% | 77.20% |
| Show the restoration results for me | 10.51% | 49.37% | 49.91% |

The Transformer predicted reject on three of the four negative requests. The word counts predicted reject on none. **Removing “not” alone changed zero of the four Transformer top labels.** This comparison cannot establish general understanding of negation. The altered phrases may also be unnatural. On the fourth affirmative input the Transformer predicts a navigation report instead of an image report. The separate screen withholds the conflicting suggestion.

### 🔀 Two studies, three decisions

| Existing held-out study | Word counts | Transformer | Expected holds admitted by the lab | Supported requests also withheld |
| --- | ---: | ---: | ---: | ---: |
| English inspection | 28/34 | 25/34 | 0/10 | 10/24 |
| English and Egyptian Arabic ground turns | 51/56 | 39/56 | 0/24 | 8/32 |

The first two columns measure classification. The last two describe the new interface on already examined examples. We designed this check after inspecting errors, so these counts are regression observations. They do not provide an independent estimate for new users. Raw rejection recall in the inspection test is 3/10 for the Transformer and 4/10 for word counts. We did not retrain, relabel, tune a threshold or change a split.

In ground mode, **لف يمين** is a training example (T161). **لف يمين ووقف** is a test example (T275). The Transformer predicts right at 89.02% for T275. The extra instruction blocks review. These examples come from different splits and are not a controlled test pair.

### 🧪 Reproduce the new lab

From the repository root with [the inference packages](requirements.txt) installed, use an output path that does not already exist.

~~~sh
python app/NLP/main.py --language "Do not suggest a navigation action now"
python app/NLP/main.py --language "Improve the picture" --detail --output inspection.json
python app/NLP/main.py --language "لف يمين ووقف" --task steering
python app/NLP/main.py --language-study --output contrast.json
~~~

The browser computes the same forward pass using verified local copies of the published tensors. Only static study assets are fetched. Words stay in your tab unless you choose **Export**, which writes a local file containing the typed request. The comparison file includes the two studies and practice records. The published JSON also includes the shared pattern table and the four labelled teaching examples.

| What to defend | Source | Course material |
| --- | --- | --- |
| Typed input and token limits | [Tokenizers](main.py#L1051-L1075) | NLP Full Lec..pdf pp. 48–62, 68 |
| Count vector, weights, bias and scores | [Vector](main.py#L93-L111) · [Prediction](main.py#L212-L230) | pp. 265–272, 149, 212–213 |
| Position vectors, attention, heads and classification | [Forward pass](main.py#L1294-L1334) | pp. 126–130, 143–160, 169 |
| Wording, refusal and agreement | [Full patterns and decisions](main.py#L1606-L1661) | pp. 48–61. The patterns and the review policy are project choices. |
| Identical models and comparison | [Traces](main.py#L1664-L1699) · [Results](main.py#L1702-L1747) | pp. 101–104 and final discussion guide pp. 3–4 |
| Test a new request | [CLI](main.py#L1750-L1783) · [Browser calculation](../Studio/dive/inside/scene/field-data.mjs) | Final discussion guide p. 4 |

AI assistance was used to implement and test this discussion lab, prepare the extra demonstrations and draft these notes. No individual contribution or project approval is inferred.

## 📼 Replay the recorded Transformer study

[Open the 3D Transformer study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&ground=1) · [Source](main.py#L1030-L1585) · [Course pages and line map](Academic-ledger.csv) · [Saved evaluation](steering/evaluation.json)

Use **Request → Attention → Training → Errors → Review**. Switch **Inspection** to **Ground turns** for the separate bilingual experiment. Pick **لف يمين** first. Then pick **لف يمين ووقف**. The second classifier also chooses right. The full-text check blocks the compound command. Compare training example T161 with test example T275 without treating their scores as a paired experiment. Press **Back** to return to the same story stop.

The **Transformer** replay panel shows 129 + 280 authored examples and 12 extra unscored examples. It reads losslessly compressed Python results, stored training records, five recorded sets of distances and two paired image score records. Search matches exact examples. Your text stays in the tab. The source button verifies the Python file before displaying its lines. Confirmation authorizes only a browser animation or display of recorded scores. Every outcome has `motor_output=false`.

| Separate test | Split (train / validation / test) | Transformer | Word counts | Selected encoder |
|---|---|---|---|---|
| [English inspection](commands.csv) | 75 / 20 / 34 | 25/34 | 28/34 | 4 heads, width 96, epoch 108 |
| [English and Egyptian Arabic ground turns](steering/turns.csv) | 168 / 56 / 56 | 39/56 | 51/56 | 2 heads, width 64, epoch 170 |

Both models were trained from scratch. Word counts scored higher in both small authored tests. The rules are a separate implementation check. Their success on these familiar patterns cannot establish general language understanding. [Run history and comparison](steering/validation-plan.json) · [Frozen model hashes](steering/models.json) · [Recorded CPU rerun](Reproduction.json).

[Windows measurements](Memory.json) give median peak working sets of 38.18 MiB for `--inspect-request "Follow the wall and turn left"` and 36.06 MiB for `--steer "لف يمين"`. Each uses three fresh Python processes, including imports and inference. This measurement excludes training, browser and Raspberry Pi.

## ⏰ Explain it in 30 seconds

We trained a small Transformer encoder from scratch on typed inspection requests. The encoder proposes one of five labels. A separate check reads the whole request before returning the intent and target. In test row 119 the model still suggests navigation after a second instruction is added. The rule withholds the request. We count the classifier error even when the rule catches it. The simpler word-count model performed better on this small benchmark.

<a id="run-it"></a>

## 🚀 Run it

Use CPython 3.11 with NumPy for the encoder demonstrations. The tested versions are in requirements.txt. Open a terminal in the repository root, one level above NLP. You can use python or the path to your local interpreter.

    python -m pip install -r NLP/requirements.txt
    python app/NLP/main.py --inspect-request "Follow the wall"
    python app/NLP/main.py --inspect-request "Follow the wall and turn left"
    python app/NLP/main.py --inspect-request "Enhance the image" --json
    python app/NLP/main.py --encoder "What is navigation accuracy?" --json
    python app/NLP/main.py --steer "Turn right"
    python app/NLP/main.py --steer "لف يمين ووقف"
    python app/NLP/main.py --audit-steering
    python app/NLP/main.py --test-encoders MyEvaluation.json

Use a new output path for each run. No download of language weights is necessary. --encoder returns the five-class Transformer trace alone. --inspect-request adds a full-request check and structured result. --steer is a separate six-class language experiment. The optional legacy --ask interface uses the previous word model and tagging study. It is not the Transformer interface.

The first command with --inspect-request yields navigate, navigation and motor_output=false. The compound command returns no request. For the third, inspect encoder.attention[0][0] and the request object. "Turn right" is a steering proposal. The last Arabic instruction is withheld despite the proposed right turn. Nothing here operates a real device.

## 🔎 Find the evidence

| Question | File or lines in NLP/main.py |
|---|---|
| Where did the labels come from? | NLP/commands.csv has 129 authored English requests. NLP/steering/turns.csv has 280 separately authored examples. Neither table was extracted from HuRIC. |
| What are the splits? | NLP/protocol.json and NLP/steering/protocol.json. Keep their train, validation and test columns fixed. |
| How are indices built? | 67–82, 1051–1090 and 1150–1171. Training vocabulary only. The unknown word vector is zero. A position can still contribute. |
| Where is the model? | 1173–1208. Read the full forward pass, including padding exclusion. 1294–1334 recomputes it in NumPy and exposes intermediate tensors. |
| Where does learning happen? | 1218–1283. Only training loss enters backward. The choice uses validation loss. See NLP/steering/validation-plan.json for the design comparison. |
| Which weights? | NLP/steering/mission-encoder.json, steering-encoder.json and steering-counts.json. Each stores tensors, both run histories, vocabulary and split IDs. NLP/model.json belongs to the older mission comparisons. |
| Which results? | NLP/steering/evaluation.json contains per-row predictions, confusion matrices and errors. NLP/results.json is the earlier study and retains its earlier source hash. Reproduction.json identifies the extension and both replays. |
| How is a request formed? | 1506–1527 for the inspection result. 1414–1438 for the separate steering veto. A suggestion can be withheld. Confirmation in the web study is simulation only. |
| What if a new command contains an unknown word? | Try "Follow the painted wall". Inspect the unknown list and compare it with the rule and result. Do not use this input to tune the test scores. |

## 💪 Make a fresh training run

Use a separate environment with the optional training dependencies. CPU PyTorch 2.16.0+cpu was used for fitting. NLTK belongs to the separate word-tagging study. No pretrained language model, external API or GPU is needed for these runs.

    python -m pip install -r NLP/requirements-training.txt
    python app/NLP/main.py --fit-encoders MyNewFit
    python app/NLP/main.py --test-encoders MyNewEvaluation.json

The fit writes fresh candidates and selected files under MyNewFit. The evaluation command always reads the pinned models under NLP/steering. Compare all 11 training file hashes against NLP/Reproduction.json before calling this an exact repeat. The two runs previously checked on the project machine matched byte for byte. No held-out row selects a checkpoint. Different environments can produce different numerical results.

## ✅ Discussion checks

1. Compare an accepted single request and a compound refusal. Which layer changed the decision?
2. Hand-calculate the three weighted products for “Follow the wall” using Attention, head 1 and coordinate 1. Why do the displayed rounded numbers differ slightly from the stored sum?
3. Explain why the first word can carry information from later words and why the largest attention weight does not prove the cause of a class.
4. Trace out.weight[0,0] at epoch 108. With learning rate 0.1, the recorded weight 0.08368948 and gradient −0.00145159 take it to 0.08383464.
5. Show the reject row of the test confusion matrix. Only three of ten reject requests were classified correctly by the Transformer. What can a separate rule catch?
6. Change one word in an unseen request. Predict the unknown-token behavior and actual software decision before running it.

## 📖 Scope, sources and attribution

Course references use the one-based pages of NLP Full Lec..pdf. Token processing pp. 48–49, 62 and 68. Context and position pp. 126–130, 156, 158 and 160. Self-attention pp. 133–153. The code follows the worked unscaled dot products on pp. 148–152. Page 154 is a distinct diagram. Shared feed-forward layers p. 157. Encoder-only applications p. 169. Training concepts pp. 161 and 212–213, with the latter pages in a sequence-modeling example. Word counts and TF-IDF pp. 265–272. Evaluation pp. 101–104. These are course mechanisms. The vocabulary, dimensions, data split, text limits, first-position readout, candidate settings and veto are implementation choices. The compact encoder uses no decoder. It does not claim to implement every component in the architecture diagrams.

HuRIC files and attribution are included because the split audit checks a separate English corpus for exact overlap. See NLP/HuRIC_full_provenance.json, NLP/HuRIC-LICENSE. The associated 656 English records are separate from the inspection and steering labels. The compiled lecture PDF and personal information are excluded.

This project used AI assistance for authored examples, implementation, testing and documentation. Review each step independently and disclose actual individual work. No final approval, hardware validation or assignment of student contributions is implied.
