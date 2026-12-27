# Underwater visibility · CSE281

[All courses](../../README.md) · [Data access](../../DATA.md) · [Program](main.py) · [600 recorded comparisons](stages.csv)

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

After [setup](../../README.md), use a local colour image and an output filename that does not exist. Run from the directory containing DIP.

```sh
python -B app/DIP/main.py --image "your-image.png" --mode Mean --output "preview.png"
```

Compare the two images visually. This demonstration does not have a paired reference. The public edition has no original underwater photographs. To repeat the stored paired study with an authorised copy, point `EVIDENCE_DIP_DATA` at the original archive and run `python -B app/DIP/main.py --evaluate`. See [archive contract](main.py#L14-L53). Keep the archive, camera captures and local output outside Git.

[Speaking cues](cues.csv) · [Function ranges](functions.csv)
