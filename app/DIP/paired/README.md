# 📍 CSE281 · What changed the position?

![Course: CSE281 · DIP](https://img.shields.io/badge/Course-CSE281%20%C2%B7%20DIP-1565C0?style=flat-square) ![Variants: 900](https://img.shields.io/badge/Variants-900-1565C0?style=flat-square) ![Sources: 60](https://img.shields.io/badge/Sources-60-607D8B?style=flat-square) ![Motor output: disabled](https://img.shields.io/badge/Motor%20output-disabled-B71C1C?style=flat-square)

Open [the M5 experiment](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#relief). Compare the one-strip, two-strip and empty software fixtures. In [M6](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#exceptions), try **Compare cases → Team pipeline**. Frame IDs are zero-based. The charts use actual recorded coordinates. No archived photograph or mask is shown.

## 🔢 Which numbers go together?

* We take the supplied water family and use fixed presets selected on 20 source photographs. The **other 40** give 600 variants at 640 × 360. With the locator fixed, 162 inputs pass both checks before correction, 158 with only point mapping, 189 with only smoothing and 183 with both. We gained 39 positions and lost 18. The earlier 320 × 180 scores use different pixels.
* To compare fixed filters we can use **all 60 sources**, 900 variants. The raw, median, unsharp and median-then-unsharp counts are 197, 239, 148 and 222. The extra retry keeps the earlier readings. It obtains 458 positions from 523 holds. Of those 458, 285 pass both, 173 miss one or both. The other 65 remain held. The total after retry is 507 of 900.
* On the same full index we ran [the pinned team code](https://github.com/smsosa1000/Underwater-pipe-tracking/tree/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c). Its two offline Random Forest fits use different input processing. The raw and restored models returned 899 readings each. Their middle scores are 657 and 748, bottom scores 312 and 413, joint hits 281 and 387. Because the input and the model change together this comparison cannot isolate one operation. The default M5 input path returned no lines. Of 900 inputs, 886 had empty edge maps and 14 produced no segment. This is a software test on degraded frames. No hardware was active.

Count a middle hit only when the rounded middle position falls on a labelled pixel at row 180. Bottom error at row 359 must be strictly below 25 px. A hold counts as a miss in both. The joint count requires both checks on the same frame. There are 15 conditions per source. Keep these repeated measurements together and never add the experiment sizes.

## 🎤 Present the counterexample

In the fixed-locator study, PSNR and SSIM improve on 474 pairs while 14 of those lose a previously correct location. On case 410 the bottom error rises from 21.8 to 31.8 px. The team models pass that same case before and after. Case 353 goes from a hold to a 1.0 px error in the fixed-locator study and misses with both team models. Select **Team pipeline** to see why telling the audience which test you are showing matters.

The older edge code pools endpoints into one fit. The symmetric synthetic strips leave x = 319.5 in the gap. The separate region check sees two crossings. On the original 900 inputs the default M5 settings failed earlier in the processing chain. Keep the two failure modes separate.

<a id="reproduce"></a>

## 🧪 Reproduce

[Protocol](protocol.json) · [Fixed course locator](results.json) · [Team results](team.json) · [Earlier visibility scores](scores.json) · [Numerical examples and synthetic probes](fixtures.json)

From the repository root install the pinned requirements. Run `python -B -m unittest -v test_feedback.Locations` to check all saved cases, the separate repeated-measurement groups, holds and strips. Use an authorized local archive and the [pinned upstream source](https://github.com/smsosa1000/Underwater-pipe-tracking/tree/14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c) for the optional full rerun.

```sh
python -B app/DIP/tests/paired.py --sample PATH_TO_AUTHORIZED_ZIP
python -I -B app/DIP/tests/reproduce_team.py --sample PATH_TO_AUTHORIZED_ZIP --source PATH_TO_TEAM_CODE
python -B tools/public_target.py --team PATH_TO_TEAM_CODE
```

The third command verifies the public calibration images. It takes only the pinned simulator and common module. The reference is drawn programmatically, degraded by the actual M1 implementation and processed by `DIP/main.py`. The generated target and all five display variations are outside the experiments. The JPEG controls show bytes measured on 410 or 353. The LPF, HPF and decoded example use the explicitly labelled calibration chart.

**Sources.** DIP FULL Lec..pdf pp. 33–41, 65–69, 115–150, 184, 224–225, 233–241, 332–334, 419–446, 461. Lecture 10 pp. 17 and 28–29. Lab 7 slide 16. The engineering measurements and team implementation are identified separately from these course references.
