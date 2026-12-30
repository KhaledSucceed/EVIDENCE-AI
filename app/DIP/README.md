# 🌊 CP59 · Underwater visibility and localisation

![Course: CSE281 · DIP](https://img.shields.io/badge/Course-CSE281%20%C2%B7%20DIP-1565C0?style=flat-square) ![Python: 3.11](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white) ![OpenCV: 5.0.0](https://img.shields.io/badge/OpenCV-5.0.0-5C3EE8?style=flat-square&logo=opencv&logoColor=white) ![NumPy: 2.4.6](https://img.shields.io/badge/NumPy-2.4.6-013243?style=flat-square&logo=numpy&logoColor=white) ![Motor output: disabled](https://img.shields.io/badge/Motor%20output-disabled-B71C1C?style=flat-square)

[Seven presenters](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281) · [Slide times and code](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html#CSE281) · [M5 gap](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#relief) · [M6 measured cases](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#exceptions) · [M7 compression](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#return) · [Full comparison](paired/README.md)

The current talk connects M1–M7 to five synthetic examples and measured results. M6 and M7 are provisional speaker cues. The real archive stays with its custodians. The different resolution, sample sizes and two fitted team paths are documented in [the methods note](paired/README.md).

---

# 📷 PipeFollow and underwater visibility · CSE281

[Inspect the two-strip failure](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe#exceptions) · [Explore 900 variants](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&view=study#exceptions) · [Numerical record](pipe-study.json) · [Code](main.py#L999-L1313)

## 👥 Team source and the course demonstration

The [team pipeline](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/main.py#L20-L58) was checked at revision [14ec2a3](https://github.com/smsosa1000/Underwater-pipe-tracking/commit/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c). The seven speaking parts follow the modules. Their order differs from the order of execution. Open any first name in the [presentation menu](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281) to jump to that part.

| Module | Team source | What the website demonstrates |
| --- | --- | --- |
| M1 | [m1_simulator.py](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m1_simulator.py#L19-L59) | Recorded colour means for simulated water and noise. |
| M2 | [m2_water_type.py](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m2_water_type.py#L15-L21) | The website compares mean RGB. The [team estimator](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m2_water_type.py#L51-L59) uses additional features and has its own output. |
| M3 | [m3_contrast.py](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m3_contrast.py#L9-L26) | Synthetic edge before and after sharpening. |
| M4 | [m4_denoise_dehaze.py](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m4_denoise_dehaze.py#L6-L22) | Median filter on a synthetic neighbourhood. No isolated dehazing score. |
| M5 | [m5_edges_lines.py](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m5_edges_lines.py#L8-L48) | The separate line fit can fall between two strips. The team pipeline shows the edges as a diagnostic. |
| M6 | [m6_segmentation.py](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m6_segmentation.py#L135-L150) | In the team code, `process_image` calls `detect_pipe_ml`. It returns the position using [mask_line](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m6_segmentation.py#L50-L56) when a region passes the checks. The two-row course measurement is separate. |
| M7 | [m7_freq_compress.py](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m7_freq_compress.py#L20-L53) | A constant block before and after compression. The archive step in the team pipeline is optional. |
| M8 | [m8_steering.py](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m8_steering.py#L10-L23) | Separate steering code. No eighth presentation assignment and no motor connection. |

The 900 comparisons, the 523 prior holds and the recovery measurements describe [DIP/main.py](main.py). They do not evaluate the complete upstream application. A newer upstream revision needs a fresh comparison before attributing results to it.

<a id="the-523-holds"></a>

## 🛑 The 523 holds

[Measure both rows in case 3](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=3&focus=rows#relief) · [Inspect every measurement](pipe-recovery.json) · [Development and confirmation](recovery-development.json) · [Calculation](main.py#L1321-L1402)

Choose **Middle** or **Bottom** to see the measured endpoints and the midpoint. **All levels** compares the five simulation levels. **Measure rows** returns to the selected case.

Which is worse, a blank position or a confident mark on the background? The previous **filtered** study reported 377 positions and withheld 523. Keep every one of the 377. For each of the other frames the program tries to find a single, connected region across the lower half. No reference mask or true position is available to that calculation.

| Same 900 variants | Reading | Middle passes | Bottom passes | Both pass | No reading |
| --- | ---: | ---: | ---: | ---: | ---: |
| Filtered baseline | 377 | 361 | 230 | 222 | 523 |
| After recovery | 835 | 757 | 530 | 507 | 65 |
| Only the 523 old holds | 458 | 396 | 300 | 285 | 65 |

There are **458 new readings**. Of these, 285 pass both checks, 111 pass the middle alone, 15 pass the bottom alone and 47 miss both. The remaining 65 include 43 disconnected regions, 20 split regions and 2 clipped regions. A hold counts as a miss. The 900 variants share 60 source photographs. The earlier comparison had already exposed failures on this sample, so this is a paired regression result.

### 🧭 Follow one decision

1. Use the same [median then sharpening](main.py#L1116-L1119). Keep the existing [baseline](main.py#L1084-L1113). The Canny map is diagnostic. Its pixels do not set the reported centre.
2. Only on a hold, smooth the green channel with a 251 × 157 box average and replicated borders. Inspect rows 180 through 359. On a row split at T into values above T and values at or below T. The next threshold is half the sum of the group means. Stop at a change below 0.01. Repeat inside the darker group for three levels, including the first. If no crossing is accepted, retry the filtered image at 171 × 91 and four levels. The [code](main.py#L1016-L1081) also handles empty groups and guards against ambiguous geometry.
3. Require one region crossing both rows through four-neighbour connections. A split span, two crossing regions or a clipped crossing cannot supply a centre. A hold is still possible. In case 3, the middle span is [114, 246] and its centre is 180. The bottom span is [60, 192] and its centre is 126.
4. [Score only afterwards](main.py#L1122-L1129). The rounded middle column must lie on the reference mask. The bottom distance from the reference must be **strictly below 25 pixels**. [Case 75](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=75&focus=rows#relief) passes the middle only. [Case 334](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=334&focus=rows#relief) passes the bottom only. [Case 225](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=225&focus=rows#relief) reports a position but misses both. [Case 44](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=44&focus=region#relief) still has a split.

We compared settings on 164 training originals and one simulated version of each. On the simulated frames, the filtered baseline passed both checks on 8, the first pass alone on 43, the second alone on 40 and the sequence on 57. On the originals the second alone scored 29 and the sequence 27. We chose the sequence for simulated water. On the other 27 training sources, the number passing both checks rose from 13 to 111 out of 405 simulated variants. A separate check on the other 27 valid **test originals** outside the 900-variant index showed an increase from 7 to 13 passing both checks. Neither set of 27 is part of the main denominator.

### 🎨 Water colour is a different question

[Compare 15 references](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=colour&pick=3#exposure) · [Training sums](water-colours.json) · [All 900 means](water-study.json) · [Code](main.py#L1549-L1605)

The team [extracts channel averages](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m2_water_type.py#L15-L20) on a resized image among other features. Our course comparison takes the whole frame, reverses OpenCV’s BGR means to RGB, and uses **DIP Lec10.pdf p. 35** to compare mean colours by Euclidean distance. Each reference averages 191 training images at one fixed condition. The input never supplies the true water label. The smallest distance wins. A tie yields no choice. Level identifies the reference, and only the water type is scored.

| Simulated type ↓ / closest → | Blue | Green | Cloudy |
| --- | ---: | ---: | ---: |
| Blue | 129 | 171 | 0 |
| Green | 5 | 295 | 0 |
| Cloudy | 0 | 46 | 254 |

The type agrees in **678 of 900** cases. Case 3 is blue 0.8, nearest to blue 1.0 at distance 7.519. [Case 5](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=colour&pick=5#exposure) is green 0.2 but nearer to blue 0.2. A mean cannot retain where each colour occurs. We do not infer real water composition, measure the full team estimator or feed a true type into the pipe study.

### 🧪 Reproduce CP51

Use Python 3.11 and [the pinned packages](requirements.txt). From the repository root the first two commands use only public numerical data. The remaining commands require a local frame or authorised archive. All output paths must be new.

~~~sh
python app/DIP/main.py --water-rgb 25.093368 109.668060 153.924431
python check.py --run
python app/DIP/main.py --water-frame frame.jpg
python app/DIP/main.py --water-sample /path/to/sample
python app/DIP/main.py --recovery-frame frame.jpg --include-pixels --output trace.json
python app/DIP/main.py --recovery-sample /path/to/sample --output recovery.json
python app/DIP/main.py --recovery-sample /path/to/sample --additional --output other-originals.json
~~~

Use a 640 × 360 BGR-readable image for recovery. In a private setup with the full archive configured, substitute `--recovery-index 3` for `--recovery-frame frame.jpg`. Keep traces containing pixels local. The website replays the published measurements and can display a local trace. No public image download is provided.

To regenerate the colour references from authorised data, use [the team fixture generator](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m1_simulator.py#L19-L35) at revision 14ec2a3. Iterate the 191 valid training originals in `PipeSample.index(True)`. For each of blue, green and cloudy and levels 0.2, 0.4, 0.6, 0.8 and 1.0, use `zlib.crc32(f'{stem}{water}{level}'.encode())`. Encode each generated frame as JPEG at quality 95 and decode it in colour. Sum each channel as an integer in RGB order. Divide by 191 × 640 × 360 per reference. The published sums let others check all distances without access to images.

### 🎓 Where the course applies

| Part | Course material | Boundary |
| --- | --- | --- |
| M1 | DIP_Lec5.pdf pp. 7, 10 | Gaussian noise. The team supplies water variants as experimental inputs. |
| M2 | DIP FULL Lec..pdf p. 372 and DIP Lec10.pdf p. 35 | RGB and distance between mean colours. The reference groups are project choices. |
| M3 | DIP Lec8.pdf pp. 18–21 | Unsharp masking. |
| M4 | DIP_Lec5.pdf pp. 36–38 | The median option only. No separate dehazing score. |
| M5 | DIP Lec7.pdf pp. 12, 15–19, 33–36 and Lab 7 slide 16 | Edge responses are separate from the two image coordinates. No claim about the full line-fitting routine. |
| M6 | DIP Lec10.pdf pp. 7–9, 15–17, 28–29 and DIP FULL Lec..pdf pp. 419–431 | Thresholding, connected regions and smoothing. The channel, windows, row limits and reporting rules are implementation choices. |
| M7 | DIP Lec9 (1).pdf pp. 60–62 and DIP Lec11.pdf pp. 21–24 | The team’s [spectrum](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m7_freq_compress.py#L20-L23) and [8 × 8 DCT and quantization](https://github.com/smsosa1000/Underwater-pipe-tracking/blob/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c/m7_freq_compress.py#L38-L52) are separate. A coefficient storage ratio is not a JPEG file-size measurement. |

The M1–M7 sequence is for the discussion. M4 median precedes M3 sharpening in the evaluated branch. The M2 comparison and M7 exercise are independent. The camera, rover and steering are outside this image evaluation. AI assistance was used for code, case studies, tests, interfaces and notes. No vote, student name or ownership is encoded here.

## 📍 Can we report a position?

Imagine a frame with two bright strips, centred at x = 180 and 460. The earlier M5 path returned **319.5**. It gave the same answer on a single centred strip. In the two-strip frame the answer lands in empty space.

Choose **Image layers → Mask**. The two measured rows each have foreground at x = 137–223 and 417–503 after smoothing and thresholding. Each region extends from the middle to the bottom. The program withholds both coordinates. Change to **One in the middle** to recover a single centre at 320. Raise the threshold until the foreground vanishes. No missing position is replaced with zero.

### 🔗 What connects to the team code?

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

<a id="three-cases-to-demonstrate"></a>

### 🎬 Three cases to demonstrate

Choose **900 trials**. The case numbers below are zero-based positions in the team index. They belong to this experiment only.

| Variant | Input | After the two filters |
| --- | --- | --- |
| 95 · green 0.2 | Split region, withheld | Middle x = 209 and bottom x = 133. Both checks pass. |
| 3 · blue 0.8 | x = 207 and 143. Both pass. | The region splits. Both readings are withheld. |
| 301 · blue 0.4 | Clipped, withheld | The region looks continuous. x = 244 and 154 both miss. |

<a id="how-many-passes"></a>

### 🔢 How many passes?

The sample contains 300 paired originals. Of 210 training originals, 191 have valid references. We used those 191 for development, including a check of five mean-window pairs. The 101 and 321 pair achieved 101 middle hits and 16 bottom hits. The next pair, 91 and 241, also achieved 101 middle hits but only 14 bottom hits. Settings were fixed before evaluating the 900 variants. No classifier is trained here.

The index selects 60 of the 87 valid test originals. Three water conditions and five levels give 15 related observations per source. A withheld position counts as a miss in each check. The two checks can disagree.

| Setting | One reading | Withheld | Midpoint on reference mask | Absolute bottom error below 25 px |
| --- | ---: | ---: | ---: | ---: |
| Input | 329 | 571 | 315 / 900 | 203 / 900 |
| Median and sharpening | 377 | 523 | 361 / 900 | 230 / 900 |

These are related observations of the same 60 sources. The supplied bottom reference is a fitted position. A centre read on the visible mask can disagree with it. The measurements do not establish tracking performance on a moving rover.

### 🔁 Reproduce it

Run from the repository root after installing [the DIP packages](requirements.txt).

~~~sh
python app/DIP/main.py --pipe-case two
python app/DIP/main.py --pipe-case center --threshold 100
python app/DIP/main.py --pipe-image frame.jpg --include-pixels --output my-frame.json
python app/DIP/main.py --pipe-sample /path/to/sample --development --output train-window-checks.json
python app/DIP/main.py --pipe-sample /path/to/sample --output water-checks.json
~~~

The sample may be an authorised ZIP or an extracted directory containing images, masks, test_set, ground_truth.csv and test_set_index.csv. Each output filename must be new. For a single indexed example, set EVIDENCE_DIP_DATA to the authorised ZIP and run `python app/DIP/main.py --pipe-index 95 --include-pixels --output case95.json`.

Use **Open trace** to view a local JSON with pixels. Files with pixels must stay private. No original image, mask or individual filename is in [the published result](pipe-study.json). The five synthetic probes repeat each column vertically, so the browser can change the threshold using the exact saved per-column values.

AI assistance was used to implement and test the comparison, prepare the synthetic demonstrations and draft these notes. The team repository is linked at its original revision. This comparison makes no claim about individual contributions or physical rover performance.

## 📂 Earlier visibility study

[All courses](../../README.md) · [Data access](../../DATA.md) · [Program](main.py) · [600 recorded comparisons](stages.csv)

**Question.** Does the correction bring a controlled degradation closer to its source image? Each source is itself an underwater photograph. The experiment does not measure what a human would recognise underwater or show a rover operating there.

## 🔬 Inspect one pixel

Open [case 12](cases/case-12.json) at zero-based coordinates (160, 90). Its channels in stored BGR order start at 136, 164, 138. For green the point operation uses gain 0.6 and offset 20. The stored byte is 118. The Gaussian calculation on the nine adjusted neighbours gives 117 after rounding. Check the recorded patch, coefficients and before/after values against [the implementation](main.py#L63-L139). See the supplied DIP lecture PDF pp. 332–334 and 419–446.

## 📊 Compare a gain with a loss

At 320 × 180 the two cases move in different directions.

| Case | PSNR before → after (dB) | SSIM before → after |
| --- | --- | --- |
| [12](cases/case-12.json) | 11.44 → 22.41 | 0.7249 → 0.9159 |
| [0](cases/case-0.json) | 29.96 → 27.40 | 0.9577 → 0.9559 |

Across 600 comparisons both scores improved in 472, both declined in 45 and their directions differed in 83. Check the [stage table](stages.csv), [summary](results.json) and [evaluation loop](main.py#L359). The supplied lecture PDF p. 461 covers the reference measures. No model is trained in this study.

## 📸 Try a photograph you may use

After [setup](../../README.md), use a local colour image and an output filename that does not exist. Run from the directory containing DIP.

```sh
python -B app/DIP/main.py --image "your-image.png" --mode Mean --output "preview.png"
```

Compare the two images visually. This demonstration does not have a paired reference. The public edition has no original underwater photographs. To repeat the stored paired study with an authorised copy, point `EVIDENCE_DIP_DATA` at the original archive and run `python -B app/DIP/main.py --evaluate`. See [archive contract](main.py#L14-L53). Keep the archive, camera captures and local output outside Git.

[Speaking cues](cues.csv) · [Function ranges](functions.csv)
