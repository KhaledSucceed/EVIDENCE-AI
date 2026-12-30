# 🌊 Improving the underwater pipe profile

![Status: research record](https://img.shields.io/badge/Status-research%20record-C8553D?style=flat-square) ![Deployed station: unchanged](https://img.shields.io/badge/Deployed%20station-unchanged-607D8B?style=flat-square)

[Review index](../README.md) · [Data and source register](../DATA.md)

This research is separate from the three course programs. The [live demo](https://khaledsucceed.github.io/EVIDENCE-AI/DEMO.html) runs the saved weights on the viewer’s device. The station, its release files and its verification tools stay in the private engineering repository.

Status, 27 December 2026: features and pretrained networks compared on the restored frames. The station is unchanged. The deployed profile stays on stored images under human review.

## 📊 Results

Each model was trained on four blocks of frames and scored on the fifth, five times over. Every number is the mean of the five held-out blocks. Fine-tuned rows are also the mean of three seeds.

| Model | Average precision | Macro-F1 | Precision at 80% recall |
| --- | ---: | ---: | ---: |
| Never flag anything | n/a | 0.443 | n/a |
| Current 63 features, small network | 0.265 | 0.434 | 0.247 |
| 252 context features, small network | 0.275 | 0.441 | 0.236 |
| ConvNeXt-Atto, frozen | 0.518 | 0.646 | 0.294 |
| ConvNeXt-Pico, frozen | 0.541 | 0.652 | 0.300 |
| ConvNeXt-Nano, frozen | 0.548 | 0.625 | 0.308 |
| **ConvNeXt-Atto, fine-tuned** | **0.598** | **0.665** | **0.413** |
| ConvNeXt-Pico, fine-tuned | 0.611 | 0.675 | 0.417 |

| Average precision by block | 1 | 2 | 3 | 4 | 5 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Current features | 0.104 | 0.394 | 0.023 | 0.373 | 0.429 |
| Atto, fine-tuned | 0.680 | 0.690 | 0.206 | 0.598 | 0.815 |
| Pico, fine-tuned | 0.734 | 0.677 | 0.298 | 0.534 | 0.814 |

- **Atto and Pico both pass the bar set below.** Every seed beat the current features in every block, on average precision and macro-F1.
- **The context features fail it.** They looked strong on synthetic scenes and barely helped on real frames.
- **Pico's lead over Atto is small.** It is 0.013 in average precision, with a frame-resampled 95% range of 0.000 to 0.027. Atto's own seeds span 0.550 to 0.624.
- **False alarms remain the weakness.** Block 3 is mostly divers, fish and coral. At 80% recall there, fewer than one flag in ten is right.

Preferred candidate: Atto, for its lower cost. Choose Pico only if a measured Pi run shows time to spare.

### False alarms

What fine-tuned Atto wrongly flags at its chosen thresholds, as the mean of three seeds:

| Pipe-free tile shows | Wrongly flagged | Share of all false alarms |
| --- | ---: | ---: |
| Diver | 28.8% | 10.4% |
| Fish or other animal | 27.4% | 11.1% |
| Robot | 14.9% | 20.1% |
| Right beside a pipe | 14.2% | 11.1% |
| Seabed or water | 9.4% | 46.4% |
| Black border | 1.7% | 0.9% |

Two training changes were tried, with the same blocks and seeds. `objects` also teaches the network robot, diver and animal tiles. `hard` trains on the worst quarter of empty tiles.

| Atto version | Precision at 80% recall | Blocks better | Average precision | Pipe tiles caught | Empty tiles flagged |
| --- | ---: | ---: | ---: | ---: | ---: |
| Baseline | 0.413 | | 0.598 | 0.536 | 0.091 |
| `objects` | 0.419 | 4 of 5 | 0.608 | 0.541 | 0.075 |
| `hard` | 0.312 | 0 of 5 | 0.575 | 0.460 | 0.058 |
| `both` | 0.333 | 1 of 5 | 0.583 | 0.438 | 0.050 |

The last two columns use each version's own thresholds.

- **Neither change solves the problem.** The rule set beforehand asked for better precision at 80% recall in at least four blocks, with average precision no lower. `objects` meets it, but by 0.006, while single seeds differ by up to 0.11. The rule should have named a minimum gain.
- **`hard` and `both` flag less of everything, real pipe included.** They rank tiles worse than the baseline.
- **Divers appear only in block 3.** When it is held out, no diver is left to learn from. Its diver tiles are flagged as often with `objects` as without.
- **Deleting small groups of flags is not worth it.** Dropping single-tile flags removes 5% of false flags and 2% of true ones.
- **Averaging the three baseline models helps a little.** Precision at 80% recall is 0.447 and average precision 0.636, at about three times the running time.

### Extra pipe-free footage

Two outside datasets were added to training only. The rule, set before scoring, asked for at least 0.03 more precision at 80% recall, better in at least four blocks, with average precision no lower.

| Atto trained with | Precision at 80% recall | Blocks better | Average precision | Macro-F1 | Empty tiles flagged | Three seeds averaged* |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lpipe only | 0.413 | | 0.598 | 0.665 | 0.091 | 0.447 |
| Plus 144 diver frames | 0.441 | 3 of 5 | 0.614 | 0.683 | 0.102 | 0.487 |
| Plus 247 SeaClear frames | 0.439 | 4 of 5 | 0.609 | 0.646 | 0.133 | 0.505 |
| Plus both | 0.414 | 3 of 5 | 0.594 | 0.600 | 0.158 | 0.477 |

*Precision at 80% recall when the tile scores of three separately trained models are averaged.

- **None passes.** Each set alone falls just short, and together the gain disappears. The small gains may be chance.
- **False alarms did not fall.** Every version flags more empty tiles than Lpipe alone at its own thresholds.
- **Averaging three models helped every version,** by 0.03 to 0.07. It needs three times the running time, and thresholds for the averaged scores are untested.
- **The diver set is not pipe-free.** Divers work beside a flange and a short flanged pipe. Tiles around that equipment are ungraded, and frames where it could not be placed were dropped.
- **SeaClear came from an unofficial copy** because the official site was offline. Files match the copy's checksums, not the official one. Frames labeled with pipes, tubes, cables, wreckage or unknown objects were left out, then 50 doubtful frames were dropped by eye.
- No added frame resembles an Lpipe frame under the project's similarity rule.
- The frame lists were chosen by hand and are stored only in the ignored `prepared` folder.

### Preprocessing

Every Lpipe image is 640 × 640. The baseline only resizes to 256 × 256. The same rule applied as for extra footage.

| Atto input | Precision at 80% recall | Blocks better | Average precision | Macro-F1 | Empty tiles flagged | Three seeds averaged |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Baseline | 0.413 | | 0.598 | 0.665 | 0.091 | 0.447 |
| `color`: gray-world color correction | 0.390 | 1 of 5 | 0.554 | 0.636 | 0.097 | 0.446 |
| `contrast`: local contrast on lightness | 0.394 | 1 of 5 | 0.570 | 0.628 | 0.096 | 0.430 |
| `large`: 512 × 512 | 0.425 | 3 of 5 | 0.584 | 0.655 | 0.122 | 0.481 |
| `pipeline`: color, then contrast, plus both extra datasets | 0.421 | 3 of 5 | 0.571 | 0.622 | 0.174 | 0.463 |

- **None passes.** Every version has lower average precision and macro-F1 than the baseline.
- **`large` and `pipeline` lose on block 4,** the pipe surveys. Precision at 80% recall there falls from 0.410 to 0.341 and 0.266.
- **`pipeline` flags divers and animals less often,** 17% and 19% of their tiles against 29% and 27%, but robots more often, 44% against 15%.
- Ten training variants have now been compared on the same five blocks. A narrow win here would not be evidence. The next useful test needs new pipe footage.

### Running cost

One CPU core of an Apple M5, network only, ONNX Runtime 1.32.0, 256-pixel input, exported with untrained weights of the same shape. No Raspberry Pi has been measured.

| Network | Parameters | Process RAM | Median time |
| --- | ---: | ---: | ---: |
| Atto | 3.4M | 108 MiB | 13 ms |
| Pico | 8.5M | 143 MiB | 23 ms |
| Nano | 15.0M | 203 MiB | 44 ms |
| Tiny | 27.8M | 240 MiB | 67 ms |

Atto in PyTorch used 385 MiB. Computing the current 63 features takes about 30 ms on the same Mac.

### How far to trust this

- The original pipeline was rerun first and reproduced the recorded test matrix exactly.
- Five blocks is a small sample, and all of them have now been inspected. A final claim needs footage from another source.
- The full eight-epoch search ran once, for Atto with one seed. It chose epoch 1 for every block. All reported fine-tuning runs therefore stop at epoch 1, including Pico, which never had its own search.
- A first Atto run used a shorter learning-rate schedule in its final fits than in its selection fits. It was corrected and rerun. The superseded scores are kept in `runs/blocks-superseded`.
- The dataset page does not say who filmed the footage. Text burned into some frames names other organizations.

### Repeat it

From `hardware/training/rgb`, after `acquire.py underwater` and `lpipe.py`:

```sh
python -B blocks_eval.py cache
python -B blocks_eval.py fit mlp63
python -B blocks_eval.py fit atto --epochs 1 --seed 231
python -B blocks_eval.py fit atto --epochs 1 --seed 231 --fix objects
python -B blocks_eval.py fit atto --epochs 1 --seed 231 --input large
python -B blocks_eval.py report
```

[blocks_eval.py](../hardware/training/rgb/blocks_eval.py) needs PyTorch, timm, scikit-learn and scikit-image. It downloads ImageNet weights from the timm project on first use. Data and scores stay in ignored folders.

The commands above use only Lpipe. To compare all three seeds in `subpipe_eval.py report` or calculate the threshold for `blocks_eval.py final`, repeat the plain Atto fit with `--seed 232` and `--seed 233` as well.

**SeaClear and diver experiments.** These tables report archived results. Reproducing them requires the original frame selections, tile exclusions and preparation code, which are absent from this repository. Downloading the public datasets alone cannot recreate the selections.

| Experiment | Files required under `hardware/training/rgb/prepared/` |
| --- | --- |
| `blocks_eval.py fit atto --extra seaclear` | `underwater-extra-seaclear.npz` |
| `blocks_eval.py fit atto --extra divers` | `underwater-extra-divers.npz` |
| Both extras together, `subpipe_eval.py empty` or `subpipe_eval.py empty-report` | Both files |

You can skip both files for the Lpipe baseline and for [running the saved models](../hardware/training/rgb/models/README.md). The prepared arrays and original images stay out of version control.

## 📦 Saved candidate

One Atto was trained on all 714 Lpipe frames with the plain recipe: seed 231, one epoch, no extra footage and no preprocessing beyond resizing. It is not released and the station does not use it.

| File in `hardware/training/rgb/runs/final` | Contents |
| --- | --- |
| `atto.onnx` | 13.9 MB. Takes one 256 × 256 RGB frame as bytes, returns 8 × 8 pipe scores |
| `atto.pt` | PyTorch weights |
| `atto.json` | Threshold, checksums, versions and data source |

- **Threshold 0.68.** It gives the best mean macro-F1 on the held-out blocks over three seeds. Models of this recipe caught 52% of pipe tiles and flagged 7.7% of empty tiles there. The threshold was chosen on those same scores, so expect slightly worse.
- **It has no accuracy score on Lpipe,** because it has seen every block. Its one outside score is under Test on another pipe.
- **Unseen pipe-free frames:** it flagged 4.7% of tiles in the 247 SeaClear frames and 1.7% of graded tiles in the 144 diver frames. The murky Marseille site was worst, at 15.6%. These frames were picked by hand, and they say nothing about pipe found.
- **ONNX matches PyTorch.** All 45,696 pipe decisions agree and scores differ by at most 0.0000064.
- **Cost on one Apple M5 core:** 14 ms for the network, 16 ms with reading and resizing, 131 MiB of RAM. No Raspberry Pi has been measured.
- Repeating the training on the same Mac gives identical weights. The [models folder](../hardware/training/rgb/models/README.md) holds both ONNX files and their cards. The exporter's notes were removed from those copies, so their checksums differ from a local export. Scores are identical. The PyTorch files are not included.

`python -B blocks_eval.py final` rebuilds it. That needs the three saved baseline runs, `onnx`, `onnxscript` and `onnxruntime`.

## 🧪 Test on another pipe

The saved Atto was scored once on SubPipeMini, with nothing tuned or retrained. The frames, tile rule, threshold and measures were written down before scoring. The original network was added afterwards for comparison, at its own threshold of 0.24.

643 camera frames with pipe masks, from one vehicle pass of 7.5 minutes over a pipe half buried in sand. Brackets give 95% ranges from resampling 15-second blocks.

| Measure | Original network | Saved Atto | Same recipe on held-out Lpipe |
| --- | ---: | ---: | ---: |
| Pipe tiles caught | 0.251 | 0.119 (0.095–0.144) | 0.525 |
| Empty tiles flagged | 0.224 | 0.008 (0.005–0.010) | 0.077 |
| Precision of flags | 0.260 | 0.823 (0.756–0.877) | |
| Average precision | 0.234 | 0.527 (0.471–0.574) | 0.598 |
| Precision at 80% recall | 0.240 | 0.362 (0.311–0.412) | 0.413 |
| Pipe frames with a correct flag | 0.245 | 0.628 | |

Random flags would score 0.239 on average precision here, because 23.9% of graded tiles are pipe. That share differs from Lpipe, so the last column is a rough guide only.

- **Atto carries over in part.** Its ranking is well above chance and above the original network in every resample range. The original network is at chance.
- **It misses 88% of pipe tiles at 0.68.** The threshold chosen on Lpipe is too strict for this pipe. Lowering it now would be tuning on the test.
- **Its flags are usually right,** about four in five.
- **Pipe-free frames are too few to judge.** It flagged at least one tile in 9 of 14.
- Four frames with empty masks were left out before scoring because they may show pipe. The other 14 empty masks show bare sand.
- No frame resembles an Lpipe frame under the project's similarity rule.
- This is one pipe on one day. These frames have now been used, so they cannot serve as an untouched test again.

The dataset is [SubPipe](https://zenodo.org/records/12666132) by OceanScan-MST, CC BY 4.0. The archive matches its official MD5. The script that ran the single test is not in the repository.

### Training on both sets

Fresh Atto copies were trained on Lpipe plus part of SubPipeMini and tested on the rest. SubPipeMini was split into three stretches of about 150 seconds. Each copy trained on two, thinned to one frame every 2 seconds, and was tested on the third with a gap of at least 10 seconds. Thresholds never used the test stretch. The rule was written in [subpipe_eval.py](../hardware/training/rgb/subpipe_eval.py) before any fit. All figures are means of three seeds. To repeat it, put `SubPipeMini.zip` in `datasets/subpipemini`, then run the steps `frames`, `fit` for each seed, and `report`.

| Held-back SubPipeMini | Lpipe only | Both sets |
| --- | ---: | ---: |
| Precision at 80% recall | 0.353 | 0.872 |
| Average precision | 0.491 | 0.910 |
| Pipe tiles caught | 0.137 | 0.888 |
| Empty tiles flagged | 0.018 | 0.065 |
| Precision of flags | 0.705 | 0.816 |
| Macro-F1 | 0.549 | 0.898 |

| Held-out Lpipe blocks | Lpipe only | Both sets |
| --- | ---: | ---: |
| Precision at 80% recall | 0.413 | 0.439 |
| Average precision | 0.598 | 0.631 |

- **It passes,** in all three stretches and for every seed. Lpipe does not get worse on average. Blocks 2, 4 and 5 gain, while block 1 slips from 0.397 to 0.353 in precision at 80% recall.
- **This is the same pipe, water and vehicle pass.** It shows that a short labeled sample from a site helps a lot at that site. It does not show accuracy on another pipe.
- **Position alone does not explain it.** The pipe is usually in the same part of the frame. Guessing from position scores 0.320, 0.942 and 0.574 in average precision by stretch. On mirrored frames that guess drops to 0.156–0.228, while Atto keeps 0.859–0.927 (one seed). Swapping the frame halves costs Atto more, down to 0.715 in stretch 3.
- The first column averages three seeds and three stretches, so it differs slightly from the single test of the saved Atto above.
- The copies used for this test are not saved.

### Second saved Atto

`atto-both.onnx`, `atto-both.pt` and `atto-both.json` sit beside the first model in `runs/final`. This one was trained on all 714 Lpipe frames and 184 SubPipeMini frames, seed 231, same recipe. The first Atto is unchanged. Neither is released.

- **Threshold 0.68.** It gives the best mean macro-F1 on held-out Lpipe blocks and SubPipeMini stretches, both sets weighted equally. Models of this recipe caught 59% of pipe tiles and flagged 8.1% of empty ones on Lpipe, and 84% and 4.9% on SubPipeMini. The threshold was chosen on those same scores.
- **It raises more false alarms at sites it has not seen.** Neither model trained on these frames:

| Empty tiles flagged at 0.68 | First Atto | Second Atto |
| --- | ---: | ---: |
| 247 SeaClear frames | 0.047 | 0.205 |
| SeaClear's worst site, Marseille | 0.156 | 0.575 |
| 144 diver frames | 0.017 | 0.065 |

- **Use it only for the SubPipeMini site.** For unknown sites the first Atto is the safer candidate. SubPipeMini has almost no pipe-free frames, which may be why the second model flags murky seabed. The next test supports that. False alarms also vary a lot by seed.
- ONNX matches PyTorch: all 86,848 decisions agree. One Apple M5 core takes 16 ms per image with reading and resizing, using 130 MiB.
- `python -B subpipe_eval.py final` rebuilds it.

#### Recall and precision

Copies trained the same way, each scored only on footage held back from it. Lpipe is the mean of five blocks (714 images) and SubPipeMini the mean of three stretches (643 images), over three seeds.

| Threshold | Lpipe recall | Lpipe precision | SubPipeMini recall | SubPipeMini precision |
| --- | ---: | ---: | ---: | ---: |
| 0.30 | 0.796 | 0.438 | 0.939 | 0.751 |
| 0.50 | 0.693 | 0.512 | 0.893 | 0.813 |
| **0.68, saved** | **0.595** | **0.584** | **0.843** | **0.854** |
| 0.80 | 0.509 | 0.647 | 0.791 | 0.875 |
| 0.90 | 0.408 | 0.714 | 0.713 | 0.900 |

- At 0.68, 92% of Lpipe pipe images and 96% of SubPipeMini pipe images get at least one correct flag.
- **Lpipe varies by scene.** Precision runs from 0.124 in block 3, mostly divers, fish and coral, to 0.907 in block 5.
- **Precision depends on how much pipe is in view.** Nearly every SubPipeMini image shows pipe, so expect lower precision on mostly empty footage.
- The saved file has trained on all of this footage. On it, the file reaches 0.907 recall and 0.756 precision on Lpipe, and 0.975 and 0.742 on SubPipeMini. Those are not fair scores.

### Adding pipe-free frames to both sets

The 247 SeaClear and 144 diver frames were added to the second Atto's training data. Each of five SeaClear sites and the diver footage was held back in turn. The rule was written in `subpipe_eval.py` before any fit. Means of three seeds, each version at its own threshold: 0.68 without the frames, 0.56 with them.

| Empty tiles flagged on held-back sites | Lpipe only | Both sets | Both sets plus pipe-free |
| --- | ---: | ---: | ---: |
| Mean of six sites | 0.037 | 0.131 | 0.064 |
| Marseille, the worst site | 0.101 | 0.354 | 0.157 |
| Diver footage | 0.017 | 0.098 | 0.138 |

| Held-back pipe | Both sets | Both sets plus pipe-free |
| --- | ---: | ---: |
| Lpipe, precision at 80% recall | 0.439 | 0.462 |
| Lpipe, pipe tiles caught | 0.595 | 0.572 |
| SubPipeMini, precision at 80% recall | 0.872 | 0.825 |
| SubPipeMini, pipe tiles caught | 0.843 | 0.837 |

- **It fails the rule, on one of six conditions.** False alarms fell by half and at five of six sites. Precision at 80% recall on SubPipeMini fell by 0.047, and the limit was 0.03.
- **It still flags more than Lpipe alone,** 6.4% against 3.7%. The Lpipe column was added after scoring, for reference.
- **Diver footage got worse** when no diver frame was in training.
- **Without the frames, false alarms depend heavily on the seed:** 21.0%, 14.5% and 3.8%. With them, 6.2%, 6.0% and 7.0%. The saved second Atto is the first of those seeds, the worst of the three.
- No model from this test is saved.

## 🔎 What the saved result says

The saved test matrix, kept in the engineering repository, covers 8,671 graded tiles.

| Measure | Value |
| --- | ---: |
| Precision on flagged tiles | 0.263 (1,007 of 3,823) |
| Recall on pipe tiles | 0.611 (1,007 of 1,648) |
| False alarms on empty tiles | 0.401 (2,816 of 7,023) |
| Macro-F1 | 0.538 |
| Macro-F1 if nothing is ever flagged | 0.447 |

**Moving the threshold will probably not be enough.** One operating point cannot give a full curve. Under a standard equal-variance assumption, it implies a ranking AUC near 0.65 and a best possible macro-F1 near 0.58. The saved `scores.csv` can replace this estimate with the real curve.

## 🤔 Likely causes, from the code

1. **Each tile is judged alone.** [describe](../hardware/training/rgb/vision.py#L34) computes 63 values inside a 64-pixel tile. A pipe crosses many tiles, and the middle of a wide pipe can look like plain seabed.
2. **Color and brightness are absolute.** Water color and lighting change between scenes, so a value learned in one scene can mean something else in another.
3. **Validation and test are one block of consecutive frames each.** [prepare.py](../hardware/training/rgb/prepare.py#L20) assigns frames 134–231 to validation and 509–653 to test. The test block holds a few pipe surveys, so thousands of tiles still come from very few scenes. The 0.24 threshold came from a single block.
4. **Some tiles are not graded.** Tiles with 1–20% pipe coverage are left out, so the score skips the hardest edges.

The results fit cause 3: the current features score no better than never flagging once whole blocks are held out. Fixing causes 1 and 2 with hand-made features was not enough.

## ✅ Evaluation first

Build this before changing features, and score the current model with it.

- **Hold out whole blocks.** Rotate through the five existing visual blocks (frames 1–133, 134–231, 232–508, 509–653, 654–716). Report every block, the mean and the worst.
- **Choose settings inside the training blocks only.** For each held-out block, use the other four to pick features, model, epoch and threshold.
- **Remove near-duplicates across the held-out boundary.** Reuse `conflicts()`, but drop the training copy in each rotation. Today it follows the fixed split.
- **Report these measures.** Average precision (primary), macro-F1, precision at 80% recall, false flags per empty frame, and the share of pipe frames with at least one correct flag. Add a secondary score that includes the borderline tiles.
- **Resample blocks or frames, never single tiles,** for any uncertainty range. Five blocks support only a rough range.
- **Break down false alarms by object.** The [dataset card](https://huggingface.co/datasets/EduardoLawson1/Lpipe) lists background, pipeline, human, animal and robot classes. The audit ties `c7fc00` to pipe. In sampled frames, `8622ff` marks robots, `ff0aba` divers and `215fff` animals. The breakdown is under False alarms above.

The old test block has already been inspected. Rotation gives a fairer estimate, not an untouched test. That needs footage from a separate dive.

## 🔢 Features, in order

| Step | Change | Why | Added cost per view |
| --- | --- | --- | ---: |
| 0 | Current 63 values | Baseline under the new evaluation | none |
| 1 | Keep the 63. Add each value relative to its frame's median and spread, the average of the neighboring tiles, and the difference from them (252 total) | Targets causes 1 and 2 | 0.2 ms |
| 2 | Add 18 values from wide oriented bands on a 128-pixel view | Finds long, straight objects. No gain on real frames | about 55 ms, unoptimized |
| 3 | Smooth tile scores along a line | Removes isolated flags. Not tried | not measured |

Keep the original values in step 1. If a pipe fills most of a frame, the frame median describes the pipe instead of the seabed.

Compare logistic regression with the existing 32-unit network at every step. With step 1 the network has 8,129 parameters, up from 2,081. Add a step only if it earns its cost.

### Synthetic check

160 generated frames from 10 invented scenes, each scene held out in turn, logistic regression, threshold chosen on one other scene:

| Features | Average precision | Mean macro-F1 | Worst scene |
| --- | ---: | ---: | ---: |
| Current 63 | 0.945 | 0.793 | 0.226 |
| Step 1 (252) | 0.992 | 0.985 | 0.909 |
| Current + bands (81) | 0.997 | 0.939 | 0.805 |

This shows that the code idea works and that a threshold can fail to transfer between scenes. **It says nothing about accuracy on Lpipe.** The scenes were built with the color shifts and straight pipes that these features look for. Timings are from one Mac.

## 🎯 Decide the bar before looking

Proposed rule for replacing the current features, all measured with the rotation above:

- average precision improves in at least four of five blocks;
- mean macro-F1 rises by at least 0.05;
- the worst block does not get worse.

The context features did not pass. The pretrained networks did.

## 🧭 Next steps

1. Get the gain from averaging three models into a single Atto. Training changes, extra pipe-free frames and preprocessing did not fix the false alarms.
2. Done: the saved Atto was scored once on SubPipeMini. See Test on another pipe.
3. Done: one Atto is trained on all five blocks and exported. See Saved candidate.
4. Measure memory and time on the physical Pi before any release decision.

## 🎬 Candidate footage

Checked on 27 December 2026 from dataset records and pages. SeaClear, the diver camera images and the masked SubPipeMini frames have been used, as described above. The others have not been inspected. Sizes are compressed.

Pipe-free training frames, in suggested order:

| Dataset | Adds | Images | Size | License |
| --- | --- | ---: | ---: | --- |
| [SeaClear](https://doi.org/10.4121/4f1dff25-e157-4399-a5d4-478055461689) | Robot parts, animals, litter and seabed at five sites | 8,610 | 1.7 GB | CC BY 4.0 |
| [Diver detection, camera part](https://zenodo.org/records/10220989) | Divers in a lake and a pool, beside short pipe parts | 11,012, of which 3,391 are originals | 0.4 GB | CC BY 4.0 |
| [Brackish, mirror](https://huggingface.co/datasets/moondream/brackish_underwater) | Fish, crabs and jellyfish in murky water | 12,444 | 0.5 GB | CC BY 4.0 on the mirror. Not stated on the authors' page |
| [SmartBay survey 10](https://zenodo.org/records/23572277) | Seabed at 24 m | 206, from about one minute | 0.9 GB | CC BY 4.0 |
| [DeepFish](https://alzayats.github.io/DeepFish/) | Fish and empty scenes in 20 habitats | 39,766 | 7.1 GB | CC BY 4.0 |

Pipe footage for the final test, never for training:

| Dataset | Shows | Size | License |
| --- | --- | ---: | --- |
| [SubPipeMini](https://zenodo.org/records/12666132) | Real pipeline inspection, with pipe masks | 6.1 GB | CC BY 4.0 |
| [MarinaPipe](https://zenodo.org/records/10951363) | Pipe on a marina floor, with pipe masks | 27.8 GB | CC BY 4.0 |

Both come from the same operator and vehicle type, so they count as one source.

- SeaClear labels plastic pipes, cement tubes and cables. Leave those frames out of the pipe-free set.
- The other sets may show unlabeled pipes. Look through samples before training on them.
- Check every new set against Lpipe for near-duplicates.
- [VDD-C](https://doi.org/10.13020/6qrp-wy09) has over 100,000 diver images under CC BY-SA 3.0 US. Its share-alike term needs a decision first.
- [TrashCan](https://doi.org/10.13020/g1gx-y834) is not openly licensed: commercial use needs permission from JAMSTEC.
- [SUIM](https://github.com/xahidbuffon/SUIM) has divers, robots, fish and seabed with masks. Its MIT file names the software and does not clearly cover the images.

## 🔐 Keep the release intact

- `describe` also serves the industrial profile. Put new features in a separate underwater function and give the model a new version name.
- Work in `hardware/training/rgb` only. In the engineering repository, files in `hardware/station` are hash-pinned to the current release, and `tools/review.py` fails if they change.
- Deployment is a separate decision and needs a new release package. In the engineering repository it would add an ONNX runtime to the station and update the station manifest, the 63-value check and 12-flag count in `verify_station.py`, the count in `pi_check.py`, the saved scores and the timing records.
