# 🤗 Pretrained models on the language tasks

![Course: AIE241 · NLP](https://img.shields.io/badge/Course-AIE241%20%C2%B7%20NLP-0B7A75?style=flat-square) ![PyTorch: 2.14](https://img.shields.io/badge/PyTorch-2.14-EE4C2C?style=flat-square&logo=pytorch&logoColor=white) ![Transformers: 5.23](https://img.shields.io/badge/Transformers-5.23-FFD21E?style=flat-square&logo=huggingface&logoColor=black) ![Status: experiment](https://img.shields.io/badge/Status-experiment-C8553D?style=flat-square)

These are experiments. Nothing here changes `main.py`, the browser demo or the station, and the current models stay in use.

Set before any of these models was run, except where a later addition is noted below:

- **Data.** Word roles use the project's own 681 training, 88 validation and 84 test requests, and the published HuRIC split (449/87/120). `new_requests.txt` holds 36 extra requests, 18 English and 18 Egyptian Arabic, written with unfamiliar words and phrasings. Claude wrote and labeled them, so they are a stress test, not real operator speech.
- **Input.** Pretrained models read the original words. They do not get the hand-written Arabic splitting that the current tagger uses.
- **Training.** Three seeds each. At most 12 epochs, learning rate 3e-5, word embeddings frozen. The epoch is chosen on validation only: most exact requests, then span F1, then lowest loss.
- **Scoring.** `main.py` scores every model. A request counts only when every role span is right.
- **Pass rule.** A model beats the current one on a test only if all three seeds score higher than it.
- **Negation.** XLM-R and e5-small are also trained on the same 139 mission requests as the CP51 classifiers. mDeBERTa gets no training; its wording is chosen on the 36 validation requests. A pair counts only when both sentences are right.
- **Questions.** e5-small replaces only the search step. The written checks stay the same.
- **Raspberry Pi.** Size and speed are measured on a Mac after 8-bit conversion. Mac times do not transfer to the Pi, so Pi speed is unknown until someone runs them there.

**Added after the first e5-small run:** `units` gives the models the same Arabic splitting as the current tagger. The first run missed all 18 joined Arabic negatives in the test, so this variant was chosen after seeing a test result. Report it separately.

**Other later additions:** MARBERTv2 on HuRIC and on the negation requests, the ground-directions test, one model per language, and the finer 8-bit conversion.

## 🚀 Models and how to run

| Name here | Model | Revision | License on its page |
| --- | --- | --- | --- |
| `e5` | [intfloat/multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small) | `614241f6` | MIT |
| `xlmr` | [FacebookAI/xlm-roberta-base](https://huggingface.co/FacebookAI/xlm-roberta-base) | `e73636d4` | MIT |
| `marbert` | [UBC-NLP/MARBERTv2](https://huggingface.co/UBC-NLP/MARBERTv2) | `fe88db9d` | none listed |
| `mdeberta` | [MoritzLaurer/mDeBERTa-v3-base-mnli-xnli](https://huggingface.co/MoritzLaurer/mDeBERTa-v3-base-mnli-xnli) | `8adb042d` | MIT |

No weights are included. The runs used Python 3.14, PyTorch 2.14 and Transformers 5.23 on an Apple M5. The scripts also need the packages in `app/NLP/requirements.txt` and scikit-learn. They work offline by default, so set `HF_HUB_OFFLINE=0` the first time to download a model. From the `app/NLP` folder:

```sh
HF_HUB_OFFLINE=0 python pretrained/compare.py roles e5 units
python pretrained/pi.py e5
```

Output and trained models go to `runs/nlp/`, which Git ignores.

## 📊 Results

Three seeds each, in seed order. The current model is one fixed fit. All numbers are in `results.json`.

| Test | Current | e5-small | XLM-R base | MARBERTv2 |
| --- | ---: | ---: | ---: | ---: |
| Existing test, words left whole (84) | 59 | 61, 60, 60 | 64, 62, 63 | 64, 66, 66 |
| Existing test, Arabic splitting (84) | 78 | 79, 78, 69 | 82, 82, 83 | 83, 83, 83 |
| New wording, Arabic splitting (36) | 5 | 20, 19, 22 | 23, 19, 26 | 23, 24, 25 |
| Want/avoid mix-ups on new wording (49 actions) | 9 | 9, 8, 8 | 8, 12, 5 | 8, 5, 5 |
| HuRIC, English (120) | 79 | 103, 102, 103 | 101, 95, 105 | 101, 97, 101 |
| 8-bit size, MB | | 121 | 282 | 166 |
| 8-bit, existing / new, one seed | | 71 / 21 | 83 / 26 | 83 / 25 |

MARBERTv2 and XLM-R pass the rule on the existing test with splitting and on new wording. e5-small passes on new wording and HuRIC, not on the existing test. XLM-R and MARBERTv2 also pass on HuRIC.

8-bit uses one scale per output channel. A single scale per layer cost e5-small accuracy (18 of 36 on new wording), so it was replaced.

**Negation pairs (36).** Word counts 16, XLM-R 18/18/17, e5-small 22/20/20, MARBERTv2 24/21/20, mDeBERTa without training 19. On the 12 pairs about what "not" applies to, word counts, XLM-R and e5-small get 0, MARBERTv2 gets 5/0/3 and mDeBERTa gets 8. On the 24 ordinary pairs mDeBERTa gets 11, against 19 for word counts.

**Ground directions, added when both languages were requested.** Same 232 training rows as the CP51 paired classifiers.

| Test | Word counts | e5-small | XLM-R base | MARBERTv2 |
| --- | ---: | ---: | ---: | ---: |
| "Not" pairs, English (12) | 8 | 11, 12, 12 | 11, 12, 10 | 12, 10, 11 |
| "Not" pairs, Egyptian Arabic (12) | 7 | 11, 11, 10 | 10, 10, 9 | 12, 12, 12 |
| Older test, English (28) | 26 | 26, 26, 24 | 26, 26, 25 | 22, 22, 25 |
| Older test, Egyptian Arabic (28) | 23 | 24, 25, 22 | 24, 26, 24 | 24, 23, 26 |

**One model per language, word roles with splitting.** MARBERTv2 for Arabic and e5-small for English: 84/84/84 of 84 and 26/24/28 of 36. With XLM-R for English: 84/84/84 and 28/25/31. This pairing was chosen after seeing these same tests, and mixed-language requests are untested.

**Questions (48).** Word-count search 45, e5-small 43.

**Limits.** The test sets are small and written by the project team or by Claude. The existing test had been seen before. No model here is safe without the written checks and a person confirming. MARBERTv2 has no license on its model page or in its [GitHub repository](https://github.com/UBC-NLP/marbert), which asks commercial users to contact the authors. Do not redistribute its weights, original or fine-tuned, until that is settled.
