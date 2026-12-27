# AIE241 · Robot language understanding

[Open the 3D Transformer study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&ground=1) · [Source](main.py#L1030-L1594) · [Course pages and line map](Academic-ledger.csv) · [Saved evaluation](steering/evaluation.json)

Use **Request → Attention → Training → Errors → Review**. Switch **Inspection** to **Ground turns** for the separate bilingual experiment. Pick **لف يمين** first. Then pick **لف يمين ووقف**. The second classifier also chooses right. The full-text check blocks the compound command. Compare training example T161 with test example T275 without treating their scores as a paired experiment. Press **Back** to return to the same story stop.

The browser replays 129 + 280 authored examples and 12 extra unscored examples. It reads losslessly compressed Python results, stored training records, five recorded sets of distances and two paired image score records. Search matches exact examples. Your text stays in the tab. The source button verifies the Python file before displaying its lines. Confirmation authorizes only a browser animation or display of recorded scores. Every outcome has `motor_output=false`.

| Separate test | Split (train / validation / test) | Transformer | Word counts | Selected encoder |
|---|---|---|---|---|
| [English inspection](commands.csv) | 75 / 20 / 34 | 25/34 | 28/34 | 4 heads, width 96, epoch 108 |
| [English and Egyptian Arabic ground turns](steering/turns.csv) | 168 / 56 / 56 | 39/56 | 51/56 | 2 heads, width 64, epoch 170 |

Both models were trained from scratch. Word counts scored higher in both small authored tests. The rules are a separate implementation check. Their success on these familiar patterns cannot establish general language understanding. [Run history and comparison](steering/validation-plan.json) · [Frozen model hashes](steering/models.json) · [Recorded CPU rerun](Reproduction.json).

[Windows measurements](Memory.json) give median peak working sets of 38.18 MiB for `--inspect-request "Follow the wall and turn left"` and 36.06 MiB for `--steer "لف يمين"`. Each uses three fresh Python processes, including imports and inference. This measurement excludes training, browser and Raspberry Pi.

## Explain it in 30 seconds

We trained a small Transformer encoder from scratch on typed inspection requests. The encoder proposes one of five labels. A separate check reads the whole request before returning the intent and target. In test row 119 the model still suggests navigation after a second instruction is added. The rule withholds the request. We count the classifier error even when the rule catches it. The simpler word-count model performed better on this small benchmark.

## Run it

Use CPython 3.11 with NumPy for the encoder demonstrations. The tested versions are in requirements.txt. Open a terminal in the repository root, one level above NLP. You can use python or the path to your local interpreter.

    python -m pip install -r NLP/requirements.txt
    python NLP/main.py --inspect-request "Follow the wall"
    python NLP/main.py --inspect-request "Follow the wall and turn left"
    python NLP/main.py --inspect-request "Enhance the image" --json
    python NLP/main.py --encoder "What is navigation accuracy?" --json
    python NLP/main.py --steer "Turn right"
    python NLP/main.py --steer "لف يمين ووقف"
    python NLP/main.py --audit-steering
    python NLP/main.py --test-encoders MyEvaluation.json

Use a new output path for each run. No download of language weights is necessary. --encoder returns the five-class Transformer trace alone. --inspect-request adds a full-request check and structured result. --steer is a separate six-class language experiment. The optional legacy --ask interface uses the previous word model and tagging study. It is not the Transformer interface.

The first command with --inspect-request yields navigate, navigation and motor_output=false. The compound command returns no request. For the third, inspect encoder.attention[0][0] and the request object. "Turn right" is a steering proposal. The last Arabic instruction is withheld despite the proposed right turn. Nothing here operates a real device.

## Find the evidence

| Question | File or lines in NLP/main.py |
|---|---|
| Where did the labels come from? | NLP/commands.csv has 129 authored English requests. NLP/steering/turns.csv has 280 separately authored examples. Neither table was extracted from HuRIC. |
| What are the splits? | NLP/protocol.json and NLP/steering/protocol.json. Keep their train, validation and test columns fixed. |
| How are indices built? | 67–82, 1051–1090 and 1142–1163. Training vocabulary only. The unknown word vector is zero. A position can still contribute. |
| Where is the model? | 1165–1200. Read the full forward pass, including padding exclusion. 1286–1326 recomputes it in NumPy and exposes intermediate tensors. |
| Where does learning happen? | 1210–1275. Only training loss enters backward. The choice uses validation loss. See NLP/steering/validation-plan.json for the design comparison. |
| Which weights? | NLP/steering/mission-encoder.json, steering-encoder.json and steering-counts.json. Each stores tensors, both run histories, vocabulary and split IDs. NLP/model.json belongs to the older mission comparisons. |
| Which results? | NLP/steering/evaluation.json contains per-row predictions, confusion matrices and errors. NLP/results.json is the earlier study and retains its earlier source hash. Reproduction.json identifies the extension and both replays. |
| How is a request formed? | 1498–1519 for the inspection result. 1406–1430 for the separate steering veto. A suggestion can be withheld. Confirmation in the web study is simulation only. |
| What if a new command contains an unknown word? | Try "Follow the painted wall". Inspect the unknown list and compare it with the rule and result. Do not use this input to tune the test scores. |

## Make a fresh training run

Use a separate environment with the optional training dependencies. CPU PyTorch 2.16.0+cpu was used for fitting. NLTK belongs to the separate word-tagging study. No pretrained language model, external API or GPU is needed for these runs.

    python -m pip install -r NLP/requirements-training.txt
    python NLP/main.py --fit-encoders MyNewFit
    python NLP/main.py --test-encoders MyNewEvaluation.json

The fit writes fresh candidates and selected files under MyNewFit. The evaluation command always reads the pinned models under NLP/steering. Compare all 11 training file hashes against NLP/Reproduction.json before calling this an exact repeat. The two runs previously checked on the project machine matched byte for byte. No held-out row selects a checkpoint. Different environments can produce different numerical results.

## Discussion checks

1. Compare an accepted single request and a compound refusal. Which layer changed the decision?
2. Hand-calculate the three weighted products for “Follow the wall” using Attention, head 1 and coordinate 1. Why do the displayed rounded numbers differ slightly from the stored sum?
3. Explain why the first word can carry information from later words and why the largest attention weight does not prove the cause of a class.
4. Trace out.weight[0,0] at epoch 108. With learning rate 0.1, the recorded weight 0.08368948 and gradient −0.00145159 take it to 0.08383464.
5. Show the reject row of the test confusion matrix. Only three of ten reject requests were classified correctly by the Transformer. What can a separate rule catch?
6. Change one word in an unseen request. Predict the unknown-token behavior and actual software decision before running it.

## Scope, sources and attribution

Course references use the one-based pages of NLP Full Lec..pdf. Token processing pp. 48–49, 62 and 68. Context and position pp. 126–130, 156, 158 and 160. Self-attention pp. 133–153. The code follows the worked unscaled dot products on pp. 148–152. Page 154 is a distinct diagram. Shared feed-forward layers p. 157. Encoder-only applications p. 169. Training concepts pp. 161 and 212–213, with the latter pages in a sequence-modeling example. Word counts and TF-IDF pp. 265–272. Evaluation pp. 101–104. These are course mechanisms. The vocabulary, dimensions, data split, text limits, first-position readout, candidate settings and veto are implementation choices. The compact encoder uses no decoder. It does not claim to implement every component in the architecture diagrams.

HuRIC files and attribution are included because the split audit checks a separate English corpus for exact overlap. See NLP/HuRIC_full_provenance.json, NLP/HuRIC-LICENSE. The associated 656 English records are separate from the inspection and steering labels. The compiled lecture PDF and personal information are excluded.

This project used AI assistance for authored examples, implementation, testing and documentation. Review each step independently and disclose actual individual work. No final approval, hardware validation or assignment of student contributions is implied.
