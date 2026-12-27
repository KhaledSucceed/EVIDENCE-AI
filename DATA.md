# Data and source register

[Review index](README.md)

## CSE281 · Digital Image Processing

A team-supplied archive contains 300 original underwater files. The recorded index uses 60 of them and 15 controlled variants per original. Development used 20 originals, and the comparison used 40 different originals. The 600 comparison rows are related through their 40 sources.

[Stage measurements](app/DIP/stages.csv) use case numbers starting at zero. [Stored results](app/DIP/results.json) include the operator settings and summary. The team has not verified upstream provenance or permission to redistribute the photographs. Use an authorised local copy for the full comparison. A new input does not acquire reference scores.

## AIE231 · Neural Networks

Freire, Veloso and Barreto (2009), [Wall-Following Robot Navigation Data](https://doi.org/10.24432/C57C8W), UCI Machine Learning Repository, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We include the complete, unmodified four-reading file from the [recorded mirror](https://github.com/bugsNburgers/wall-following-robot/blob/main/data/sensor_readings_4.csv). [Attribution and checksum](app/NN/Attribution.txt).

The first 3,273 rows are training, the next 1,091 are validation and the last 1,092 are evaluation. The CSV has no header. The first row has index 0. For example, [file line 5065](app/NN/sensor_readings_4.csv#L5065) is record 5064. The historical note in [results.json](app/NN/results.json) records an earlier download failure. The full CSV was subsequently recovered and verified. The smaller example file contains only teaching examples. Keep the order fixed.

## AIE241 · Natural Language Processing

The [English command file](app/NLP/commands.csv) has 75 training, 20 validation and 34 previously examined test requests. These are examples authored for this project. Test numbers are zero-based after the header. The [six errors](app/NLP/errors.csv) are attributed to the selected classifier. The grammar is evaluated separately.

The original [HuRIC corpus and terms](app/NLP/DATA.md) cover the separate part-of-speech and language-boundary analyses. HuRIC does not supply the five intent labels in the authored file. See [provenance](app/NLP/HuRIC_full_provenance.json) and [Apache 2.0](app/NLP/HuRIC-LICENSE).

## Underwater pipe research

This work is separate from the three courses. [Results and limits](docs/Underwater-plan.md) · [Lpipe script](hardware/training/rgb/blocks_eval.py) · [SubPipeMini script](hardware/training/rgb/subpipe_eval.py). The [two saved models](hardware/training/rgb/models/README.md) are included. Images and masks are not.

- **Lpipe.** [EduardoLawson1/Lpipe](https://huggingface.co/datasets/EduardoLawson1/Lpipe), CC BY 4.0, revision `e099d1ac29efe35e63459b8131b068c3903717fd`. 714 of its 716 images are used. The dataset page does not say who filmed them.
- **Diver detection, camera part.** [Zenodo 10220989](https://zenodo.org/records/10220989), CC BY 4.0. 144 frames were tried in training.
- **SeaClear.** [4TU.ResearchData](https://doi.org/10.4121/4f1dff25-e157-4399-a5d4-478055461689), CC BY 4.0. 247 frames from an unofficial copy were tried in training.
- **SubPipeMini.** [Zenodo 12666132](https://zenodo.org/records/12666132), CC BY 4.0. 643 masked frames were used for testing, and 184 of them for training in a second experiment. SubPipe is a public dataset of a submarine outfall pipeline, property of Oceanscan-MST. This dataset was acquired with a Light Autonomous Underwater Vehicle by Oceanscan-MST, within the scope of Challenge Camp 1 of the H2020 REMARO project.

## Review boundaries

The robot joins these studies at human review. It does not derive the distance vector from image pixels or treat a predicted intent as permission. Teams can demonstrate the independent programs from this repository without hardware. The paired photograph archive, private profiles, voting records, instructor handouts and device addresses remain outside this public edition. Use the code links and the cited page numbers with the course materials you received.
