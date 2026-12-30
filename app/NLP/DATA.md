# 🌍 Current role and evidence study

![Course: AIE241 · NLP](https://img.shields.io/badge/Course-AIE241%20%C2%B7%20NLP-0B7A75?style=flat-square) ![HuRIC: Apache 2.0](https://img.shields.io/badge/HuRIC-Apache%202.0-D22128?style=flat-square&logo=apache&logoColor=white) ![Authored requests: included](https://img.shields.io/badge/Authored%20requests-included-2E7D32?style=flat-square)

For the current discussion use [the data register](../../DATA.md), [role protocol](readback/protocol.json) and [question protocol](readback/qa-protocol.json). The 129 requests described below belong to the earlier sentence classifier only.

## 📂 Historical controls

---

# 📚 Data access and provenance

## 📝 Authored mission requests

[commands.csv](commands.csv) contains English requests authored from the EVIDENCE-AI mission specification. The fixed label order is navigate, enhance, nav_report, vision_report, reject. Row numbering is zero-based after the header. Every training class has 15 examples and every validation class has four. Test support is 6, 6, 6, 6 and 10. No microphone recording or independent operator study is claimed. See [the protocol](protocol.json) and [audit](main.py#L817-L868).

## 🧭 Ground directions

[turns.csv](steering/turns.csv) contains 280 separately authored typed examples, with English and Egyptian Arabic text, label, split, language, origin and phrase group. These are classroom instructions, independent of the 129 English inspection examples, HuRIC annotations, robot telemetry and images. Use [the fixed protocol](steering/protocol.json) and [validation plan](steering/validation-plan.json). Only 168 rows fit the models. The other 56 validation and 56 test examples have separate roles. The five-class Transformer reuses the original 129 inspection requests. [Source and evaluation instructions](Transformer.md).

<a id="paired-supervision"></a>

## 👯 Paired supervision

In CP51 the two archived sources retain all their rows and splits. The following CSV files contain **additional authored requests**, with one affirmative and one negative per pair. Work on a single task at a time. No camera, microphone, actual rider or live user supplied these rows. OpenAI Codex assisted in writing the examples and the implementation.

| Source | Inspection | Ground | Purpose |
| --- | ---: | ---: | --- |
| [train.csv](negation/train.csv) | 64 | 64 | Join only the training split for paired models |
| [validation.csv](negation/validation.csv) | 16 | 16 | Join only validation to select the new checkpoints |
| [challenge.csv](negation/challenge.csv) | 48 | 48 | Extra evaluation after fitting, kept out of vocabulary and selection |

`task` chooses the label set. `language` marks the wording, `pair` links two forms and `expected` is the target. New prohibitions have the label `reject`. The two tasks do not share a model or vocabulary. The [separation check](main.py#L1917-L1946) rejects repeated token sequences across the additions and against 421 existing task and practice inputs. Phrase patterns can still recur. The 656 HuRIC sentences remain part of the separate language study. They are not these training rows.

[Protocol](negation/protocol.json) · [Six fitted models](negation/models.json) · [Raw evaluation](negation/evaluation.json) · [Commands](Transformer.md#replay-and-reproduce-cp51)

## 🤖 HuRIC 2.1

The [Human Robot Interaction Corpus](https://github.com/crux82/huric/tree/685c87c8d650cf4f0479843153ca48caa9c7bc46) supplies the original English token, POS and frame annotations. The pinned archive is included locally under [Apache 2.0](HuRIC-LICENSE). The included file is the original archive. Any parsed records, selections and computed results are derived project work. Preserve the original authors’ attribution in the archive README. For a fresh authorized copy use the exact URL in [HuRIC_full_provenance.json](HuRIC_full_provenance.json), save as `HuRIC_full.zip` and verify SHA-256 against that file. Do not unpack or rename entries.

The experiment holds out each complete English source release. It counts 656 sentences and 4,905 tokens. The small [practice extract](robot_corpus.csv) is separate. Its wording joins the authored inputs in the prior-overlap exclusion for a distinct challenge. That challenge keeps only the declared unsupported single-frame tasks. HuRIC has no gold labels for our five mission intents. The comparison measures refusal behavior on this selected subset.

## 🔎 Evidence retrieval

[evidence.json](evidence.json) is a versioned local snapshot of the two engineering evidence sources. The NLP program reads specific fields for candidate navigation results, limitations and image-processing evidence. The snapshot includes underlying experiment metadata, including retained parameter values. It is a retrieval dependency. It contributes no language training examples and cannot control hardware.

## 🔐 File integrity and access

The implementation and input hashes are stored in [results.json](results.json). The CLI rejects inconsistent measurements. The [independent checks](tests/independent.py) examine frozen predictions and reconstruct the original tag comparisons. Keep the private team version separate from any future public submission. Before wider distribution, confirm redistribution rights for retained project data and parameters. No instructor pages, local paths, hardware identifiers or credentials are needed.

The public QA protocol omits the local filename of the visual example. The freeze and evaluation files reflect that metadata change. All predictions and scores are unchanged. See the [scored comparison set](contrast/README.md) for its publication details.
