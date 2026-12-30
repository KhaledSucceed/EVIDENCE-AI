# 🚫 What did the classifier learn about “not”?

![Course: AIE241 · NLP](https://img.shields.io/badge/Course-AIE241%20%C2%B7%20NLP-0B7A75?style=flat-square) ![Scored pairs: 36](https://img.shields.io/badge/Scored%20pairs-36-1565C0?style=flat-square) ![Checkpoints: frozen](https://img.shields.io/badge/Checkpoints-frozen-607D8B?style=flat-square)

Say these out loud.

1. The photo is not in the report. Please do restore the photo.
2. The photo is in the report. Please do not restore the photo.

Only the position of one word changes. In the first sentence the operator still wants enhancement. In the second the operator forbids it. In S01 the two models fitted on 139 examples both reject twice. The count model gives 79.73% to rejection both times. The Transformer gives 70.59% then 68.83%. A changed score does not establish correct understanding. Show the actual score first, then reveal what the independent rule did.

## 🧊 Frozen comparison

Each cell below counts **pairs with both decisions correct**. The review rule contributes zero credit. The four classifiers use the unchanged 75- and 139-example checkpoints. These new requests are evaluation only.

| Evaluation type | Counts, 75 | Transformer, 75 | Counts, 139 | Transformer, 139 |
| --- | ---: | ---: | ---: | ---: |
| Explicit negation | 2/8 | 1/8 | 8/8 | 8/8 |
| Implicit cancellation | 1/8 | 4/8 | 0/8 | 1/8 |
| Paraphrase | 8/8 | 4/8 | 8/8 | 5/8 |
| Scope of negation | 0/12 | 0/12 | 0/12 | 0/12 |
| All pairs | 11/36 | 9/36 | 16/36 | 14/36 |

The larger-set models reached 50/72 and 49/72 **individual** decisions. In the 12 scope pairs each made 12 correct decisions out of 24, yet neither solved a complete pair. The rule withheld all 24, including the 12 legitimate requests. Rejection and holding for review are different outcomes. No motion commands are sent.

## 🤔 Can we explain the gap?

The 75 training rows contain only two “not” examples, both rejections. In the 139 rows all 22 occurrences also appear in rejections. The latter set has 47 rejections and 23 examples in each other class. The larger count classifier has 545 parameters against 74,149 in the encoder. On the original 34 held-out items the original counts model led 28 to 25. Twelve of those 34 contained words unseen in the training set. The gap on those 12 was 9 versus 7, and on the other 22 it was 19 versus 18. Size, coverage, label patterns and model complexity are plausible factors. One comparison cannot assign a cause.

The new material has no unknown words and no duplicate normalized string across the checked prior material. Six scope pairs state the fact first and six start with the request. The author-created examples are short and related, and all scope pairs require longer inputs than the training maximum. Vocabulary control does not eliminate that limitation. The raw classifier accepts tokenized text. The demo separately shows any input-format checks.

The separate post-test replay removes the positional addition temporarily in memory. On these pairs the first token also stays fixed. Without position the largest difference in the paired encoder’s output vectors is below 1e-10. With position all 12 vectors change but no winning class changes. This control tests a mechanism under these inputs. It does not improve the model.

## 🧪 Show and reproduce

Press **C** in the language presentation. Try S01 first, then the other categories and an unfamiliar request in the final live cue. The 84 role-tagging requests, 120 English HuRIC examples and 48 questions are separate tasks. The 21 matched pairs in the tagging test answer a different question.

Run from the repository root. These commands read the stored checkpoints. They do not train on these examples.

```text
python -B -m unittest test_feedback.Reading
python -B app/NLP/tests/contrast.py
python -B app/NLP/tests/positions.py
```

The [protocol](protocol.json), [pairs](pairs.csv), [locked inputs](lock.json), [per-side probabilities](results.json) and [position control](positions.json) are inspectable. AIE241, NLP Full Lec..pdf pp. 62–64, 101–104, 148–153, 158, 160, 265–267. The categories and complete-pair criterion are project evaluation choices.

This public export includes only the 36 scored pairs. The CSV, all predictions and model weights are unchanged. The protocol, result and position files have new checksums because they exclude an unscored example.
