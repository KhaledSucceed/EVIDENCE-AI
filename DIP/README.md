# PipeFollow and underwater visibility · CSE281

[Inspect the two-strip failure](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe#exceptions) · [Explore 900 variants](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&view=study#exceptions) · [Numerical record](pipe-study.json) · [Code](main.py#L999-L1313)

## Can we report a position?

Imagine a frame with two bright strips, centred at x = 180 and 460. The earlier M5 path returned **319.5**. It gave the same answer on a single centred strip. In the two-strip frame the answer lands in empty space.

Choose **Image layers → Mask**. The two measured rows each have foreground at x = 137–223 and 417–503 after smoothing and thresholding. Each region extends from the middle to the bottom. The program withholds both coordinates. Change to **One in the middle** to recover a single centre at 320. Raise the threshold until the foreground vanishes. No missing position is replaced with zero.

### What connects to the team code?

The project source is pinned to revision **14ec2a3**. Its [image experiment](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/main.py#L41-L58) measures a line from segmentation. Its [rover path](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/rover.py#L66-L76) can use [M5 on the input frame](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m5_edges_lines.py#L8-L48). The strip result above is a recorded software probe of that earlier branch.

This review reads the same sample layout and applies the team's two scoring checks. The 900 indexed JPEGs matched a regeneration using [M1](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m1_simulator.py) byte for byte. We isolated the team's [M4 median filter](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m4_denoise_dehaze.py) and [M3 unsharp masking](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m3_contrast.py#L23-L25). Their output pixels matched this implementation on all 900 frames. The experiment below uses a course-based measurement rule. It does not evaluate the complete upstream detector or operate a rover.

| Step | Code | Where to find it in the supplied course |
| --- | --- | --- |
| Select a 640 × 360 test image and its reference | [PipeSample](main.py#L1132-L1197) | Project data contract. Condition names are supplied by the index. |
| Compare raw against median 3 × 3 followed by sharpening with k = 0.5 | [pipe_prefilter](main.py#L1116-L1119) | Lab 6 slide 46 and DIP FULL Lec..pdf pp. 65–69 |
| Convert to gray, apply a 5 × 5 Gaussian with σ = 1.4 and Canny with 49 and 98 | [pipe_stages](main.py#L1084-L1113) | Lab 3 slide 9, Lab 7 slide 16 and DIP Lec10.pdf p. 18 |
| Smooth, form the signed unsharp mask and choose the dark or bright side | [detail](main.py#L1100-L1107) | DIP FULL Lec..pdf pp. 65–69, 419–431. Polarity and window sizes are implementation choices. |
| Calculate T by averaging the gray-level means above T and at or below T | [pipe_threshold](main.py#L1016-L1034) | DIP Lec10.pdf p. 17. Stop when the change falls below 0.01. An empty group has no mean. |
| Grow from a bottom-row foreground seed through matching neighbours | [pipe_measure](main.py#L1045-L1081) | DIP Lec10.pdf pp. 28–29. Four neighbours and the reporting checks are our settings. |
| Score two positions independently | [pipe_score](main.py#L1122-L1129) | [Team measurement protocol](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/main.py#L71-L95) |

Canny is a separate diagnostic view. The threshold mask supplies the coordinates. A region must reach both rows, have one interval on each intervening row and avoid the side edges. If two regions cross, or the selected region branches or clips, we withhold. This conservative choice still permits some wrong readings.

### Three cases to demonstrate

Choose **900 trials**. The case numbers below are zero-based positions in the team index. They belong to this experiment only.

| Variant | Input | After the two filters |
| --- | --- | --- |
| 95 · green 0.2 | Split region, withheld | Middle x = 209 and bottom x = 133. Both checks pass. |
| 3 · blue 0.8 | x = 207 and 143. Both pass. | The region splits. Both readings are withheld. |
| 301 · blue 0.4 | Clipped, withheld | The region looks continuous. x = 244 and 154 both miss. |

### How many passes?

The sample contains 300 paired originals. Of 210 training originals, 191 have valid references. We used those 191 for development, including a check of five mean-window pairs. The 101 and 321 pair achieved 101 middle hits and 16 bottom hits. The next pair, 91 and 241, also achieved 101 middle hits but only 14 bottom hits. Settings were fixed before evaluating the 900 variants. No classifier is trained here.

The index selects 60 of the 87 valid test originals. Three water conditions and five levels give 15 related observations per source. A withheld position counts as a miss in each check. The two checks can disagree.

| Setting | One reading | Withheld | Midpoint on reference mask | Absolute bottom error below 25 px |
| --- | ---: | ---: | ---: | ---: |
| Input | 329 | 571 | 315 / 900 | 203 / 900 |
| Median and sharpening | 377 | 523 | 361 / 900 | 230 / 900 |

These are related observations of the same 60 sources. The supplied bottom reference is a fitted position. A centre read on the visible mask can disagree with it. The measurements do not establish tracking performance on a moving rover.

### Reproduce it

Run from the repository root after installing [the DIP packages](requirements.txt).

~~~sh
python DIP/main.py --pipe-case two
python DIP/main.py --pipe-case center --threshold 100
python DIP/main.py --pipe-image frame.jpg --include-pixels --output my-frame.json
python DIP/main.py --pipe-sample /path/to/sample --development --output train-window-checks.json
python DIP/main.py --pipe-sample /path/to/sample --output water-checks.json
~~~

The sample may be an authorised ZIP or an extracted directory containing images, masks, test_set, ground_truth.csv and test_set_index.csv. Each output filename must be new. For a single indexed example, set EVIDENCE_DIP_DATA to the authorised ZIP and run `python DIP/main.py --pipe-index 95 --include-pixels --output case95.json`.

Use **Open trace** to view a local JSON with pixels. Files with pixels must stay private. No original image, mask or individual filename is in [the published result](pipe-study.json). The five synthetic probes repeat each column vertically, so the browser can change the threshold using the exact saved per-column values.

AI assistance was used to implement and test the comparison, prepare the synthetic demonstrations and draft these notes. The team repository is linked at its original revision. This comparison makes no claim about individual contributions or physical rover performance.

## Earlier visibility study

[All courses](../README.md) · [Data access](../DATA.md) · [Program](main.py) · [600 recorded comparisons](stages.csv)

**Question.** Does the correction bring a controlled degradation closer to its source image? Each source is itself an underwater photograph. The experiment does not measure what a human would recognise underwater or show a rover operating there.

## Inspect one pixel

Open [case 12](cases/case-12.json) at zero-based coordinates (160, 90). Its channels in stored BGR order start at 136, 164, 138. For green the point operation uses gain 0.6 and offset 20. The stored byte is 118. The Gaussian calculation on the nine adjusted neighbours gives 117 after rounding. Check the recorded patch, coefficients and before/after values against [the implementation](main.py#L63-L139). See the supplied DIP lecture PDF pp. 332–334 and 419–446.

## Compare a gain with a loss

At 320 × 180 the two cases move in different directions.

| Case | PSNR before → after (dB) | SSIM before → after |
| --- | --- | --- |
| [12](cases/case-12.json) | 11.44 → 22.41 | 0.7249 → 0.9159 |
| [0](cases/case-0.json) | 29.96 → 27.40 | 0.9577 → 0.9559 |

Across 600 comparisons both scores improved in 472, both declined in 45 and their directions differed in 83. Check the [stage table](stages.csv), [summary](results.json) and [evaluation loop](main.py#L359). The supplied lecture PDF p. 461 covers the reference measures. No model is trained in this study.

## Try a photograph you may use

After [setup](../README.md), use a local colour image and an output filename that does not exist. Run from the directory containing DIP.

```sh
python -B DIP/main.py --image "your-image.png" --mode Mean --output "preview.png"
```

Compare the two images visually. This demonstration does not have a paired reference. The public edition has no original underwater photographs. To repeat the stored paired study with an authorised copy, point `EVIDENCE_DIP_DATA` at the original archive and run `python -B DIP/main.py --evaluate`. See [archive contract](main.py#L14-L53). Keep the archive, camera captures and local output outside Git.

[Speaking cues](cues.csv) · [Function ranges](functions.csv)
