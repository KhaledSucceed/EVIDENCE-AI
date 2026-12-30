# CP59 evidence map

| Source | What belongs in the denominator | Records |
| --- | --- | --- |
| AIE241 controlled word roles | 681 training, 88 validation, 84 held-out authored English and Egyptian Arabic requests. | [Protocol](NLP/readback/protocol.json) · [Per-item results](NLP/readback/evaluation.json) |
| AIE241 HuRIC | Separate published English study. The 120 test items have their own roles. | [Access](NLP/DATA.md) · [Public browser replay](review/corpus59.json) |
| Word order | 36 authored pairs, 72 class decisions. No unscored example contributes to the study. | [Protocol and per-model outcomes](NLP/contrast/README.md) |
| Answering | 26 validation and 48 test questions over 12 fields. A withheld answer can be correct. | [Protocol](NLP/readback/qa-protocol.json) · [Evidence hashes](NLP/readback/evidence-lock.json) |
| CSE281 | 60 distinct sources × 15 simulations. Only 40 sources are held out for the visibility experiment. Numerical results only. | [Course and team analyses](DIP/paired/README.md) |
| AIE231 | Published UCI four-distance data, 5,456 records. The hypothetical 89 cm edit has no label. | [Method](NN/README.md) · [History](review/history.json) |
| Engineering | One recorded visual training example, 64 tile scores. Timings are repeated inferences. | [Stored numeric fixture](NLP/readback/fixture.json) · [Timings](Bridge/README.md) |

The [synthetic target](tools/public_target.py) and synthetic strips illustrate operations and are excluded from measured scene counts. The laboratory runs on fixed software examples with no motor output. The older studies below retain their original scoring units.

# Data and source register

[Review index](README.md)

## CSE281 · Digital Image Processing

A team-supplied archive contains 300 original underwater files. The recorded index uses 60 of them and 15 controlled variants per original. Development used 20 originals, and the comparison used 40 different originals. The 600 comparison rows are related through their 40 sources.

[Stage measurements](DIP/stages.csv) use case numbers starting at zero. [Stored results](DIP/results.json) include the operator settings and summary. The team has not verified upstream provenance or permission to redistribute the photographs. Use an authorised local copy for the full comparison. A new input does not acquire reference scores.

**PipeFollow.** The separate [900-variant table](DIP/pipe-study.json) contains numeric records and five synthetic strip probes. The 900 simulated-water variants use 60 test sources and compare two settings under the [team scoring convention](DIP/README.md#how-many-passes). No new test data was collected. The earlier 600 image-quality pairs draw on the same archive. Do not combine their denominators or treat repeated conditions as independent photographs. The archive and the masks stay private.

**CP51 paired recovery and colour.** [Source groups, methods and commands](DIP/README.md#the-523-holds) · [Positions](DIP/pipe-recovery.json) · [Development](DIP/recovery-development.json) · [Colour references](DIP/water-colours.json) · [Means](DIP/water-study.json). The same numeric IDs join the 900 rows. These are alternative observations on the same photographs. References for colour use training originals only. All originals, masks and personal filenames stay private.

**Story photographs.** The [story page](story.html) shows two published photographs. The first is `crack0240`, with its crack mask: Shuai Teng (2025), [Underwater_crack](https://doi.org/10.17632/g962rbm77b.1), Mendeley Data, V1, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). It is cropped, enlarged and filtered by [story_filters.py](tools/story_filters.py). It is not one of the course photographs and belongs to no denominator above. [story_models.py](tools/story_models.py) records what two models marked on it in [scan.json](Studio/dive/inside/art/filters/scan.json). A second photograph, frame `1693574217.098`, comes from [SubPipe](https://doi.org/10.5281/zenodo.12666132) by OceanScan-MST, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), made smaller. [story_inside.py](tools/story_inside.py) records what the pipe model's stages computed for it in [inside.json](Studio/dive/inside/art/filters/inside.json). The other photographs and the model weights are not included.

## AIE231 · Neural Networks

Freire, Veloso and Barreto (2009), [Wall-Following Robot Navigation Data](https://doi.org/10.24432/C57C8W), UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We include the complete, unmodified four-reading file from the [recorded mirror](https://github.com/bugsNburgers/wall-following-robot/blob/main/data/sensor_readings_4.csv). [Attribution and checksum](NN/Attribution.txt).

The first 3,273 rows are training, the next 1,091 are validation and the last 1,092 are evaluation. The CSV has no header. The first row has index 0. For example, [file line 5065](NN/sensor_readings_4.csv#L5065) is record 5064. The historical note in [results.json](NN/results.json) records an earlier download failure. The full CSV was subsequently recovered and verified. The smaller example file contains only teaching examples. Keep the order fixed.

## AIE241 · Natural Language Processing

The [English command file](NLP/commands.csv) has 75 training, 20 validation and 34 previously examined test requests. These are examples authored for this project. Test numbers are zero-based after the header. The [six errors](NLP/errors.csv) are attributed to the selected classifier. The grammar is evaluated separately.

The original [HuRIC corpus and terms](NLP/DATA.md) cover the separate part-of-speech and language-boundary analyses. HuRIC does not supply the five intent labels in the authored file. See [provenance](NLP/HuRIC_full_provenance.json) and [Apache 2.0](NLP/HuRIC-LICENSE).

The separate [280 ground requests](NLP/steering/turns.csv) are authored English and Egyptian Arabic text. [The two Transformer studies](NLP/Transformer.md) compare recorded baselines and use their own fixed splits. [Their measured results](NLP/steering/evaluation.json) include the mistakes. The 12 extra replay examples have no test score. The [new discussion lab](NLP/language-study.json) also includes four separate, unscored inspection pairs. Its language checks were evaluated on previously examined inputs. Live typed sentences are processed in browser memory and have no reference label.

**CP51 negation experiment.** The [paired additions](NLP/DATA.md#paired-supervision) and their [fitted weights](NLP/negation/models.json) are separate from the archived checkpoints. The [results](NLP/negation/evaluation.json) compare raw top labels before any rule. The 96 new challenge requests were excluded from training and selection.

## Review boundaries

The robot joins these studies at human review. It does not derive the distance vector from image pixels or treat a predicted intent as permission. Teams can demonstrate the independent programs from this repository without hardware. The paired photograph archive, private profiles, voting records, instructor handouts and device addresses remain outside this public edition. Use the code links and the cited page numbers with the course materials you received.
