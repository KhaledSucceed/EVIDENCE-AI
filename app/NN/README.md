# 📏 CP59 · One centimetre

![Course: AIE231 · NN](https://img.shields.io/badge/Course-AIE231%20%C2%B7%20NN-5B4B8A?style=flat-square) ![Python: 3.11](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white) ![NumPy: 2.4.6](https://img.shields.io/badge/NumPy-2.4.6-013243?style=flat-square&logo=numpy&logoColor=white) ![Held-out: 1071 of 1092](https://img.shields.io/badge/Held--out-1071%20of%201092-2E7D32?style=flat-square) ![Motor output: disabled](https://img.shields.io/badge/Motor%20output-disabled-B71C1C?style=flat-square)

**[The blind turn](../../NN.html)** is a five-minute interactive presentation in English and Egyptian Arabic. Inspect a [recorded miss](../../NN.html#turn), trace the two competing scores and compare a second recorded case. [Run it offline or reproduce the figures](../../docs/PRESENTING.md#the-blind-turn).

[Present the candidate](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231) · [Six chapters](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html#AIE231) · [Inspect a held-out record or edit the distances](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#turn)

`python -B verify57.py --only nn --replay` checks all 1,092 held-out readings and 380 recorded epochs. The history in `review/history.json` records the earlier `NN/main.py` from commit `4165b9e`. The current script has a different SHA-256, so the replay reports `historical_script_matches: false`. It separately checks the per-epoch weights and validation values. Compare the source with `git diff 4165b9e HEAD -- NN/main.py`. Forest Cover is a separate assignment.

Only the original inputs have recorded labels. The physical tile model belongs to the engineering demonstration. It is independent of the four-input course network. The fifth speaking name remains pending. This is a candidate with no approval claimed.

---

# 🔗 The Blind Turn · AIE231

[All courses](../../README.md) · [Data](../../DATA.md) · [Source](main.py)

**Question.** Can four distance readings predict the recorded behaviour of a wall-following robot? This is the candidate navigation study. No input in this study comes from a camera.

## ❌ Start at the error

[Line 5065 of the CSV](sensor_readings_4.csv#L5065) records front, left, right and back in metres. The row has no header offset. The four values are 0.900, 0.692, 1.573 and 1.375. The logged class is Sharp-Right-Turn. The frozen model selects Move-Forward at 72.78%. Changing only the front value to 0.890 m gives Sharp-Right-Turn at 53.15%. This second vector has no measured target. It cannot be counted as a correction.

Run from the project root after [setup](../../README.md).

```sh
python -B app/NN/main.py --record 5064
python -B app/NN/main.py --readings 0.890 0.692 1.573 1.375
```

[Inspect the stored trace](record-5064.json). Check the input, standardised values, preactivations, activations, logits, four scores, loss and derivatives. The test-row derivative is for explanation. The program makes no update from this example.

## 🧠 How the network learned

* [Input check](main.py#L20-L29). Four columns, 5,456 observations. Fit normalization to the first 3,273 observations. Leave the next 1,091 for validation and the last 1,092 for evaluation. See the supplied NN lecture PDF, pp. 1486–1507.
* [Forward pass](main.py#L34-L60). The selected network has four inputs, 12 hidden ReLU units and four output scores. Its 96 weights and 16 biases make 112 parameters. See pp. 989–990 and 1095–1163.
* [Training](main.py#L73-L126) and [one sample](main.py#L249-L306). Discuss the loss, backpropagation and momentum separately from the edited-input comparison. See pp. 1334–1482 and 1574–1576.
* [Selection](reproduction.json). Four configurations were compared by validation loss. The saved choice was epoch 98. A repeat run is available with `python -B app/NN/main.py --train` and writes under NN/runs. Use the original split and keep the frozen parameters.

## 📉 What failed

The [full test check](R3_verification.json) recorded 1,071 matches in 1,092 trials, including 21 errors. Two sharp turns were classified as forward. Inspect the [matrix](results.json) in the stored class order and the evaluation definitions on pp. 1605–1606. Consecutive readings in the same environment can be similar. This result does not establish performance on a different robot, environment or collision-avoidance task.

[Attribution](Attribution.txt) · [Training and evaluation evidence](comparison.json) · [Speaking cues](cues.csv) · [Function ranges](functions.csv). For the full private stage the optional master launcher needs its own local assets. Use the commands here for this public edition.
