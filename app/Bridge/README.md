# 🍓 Engineering evidence · Raspberry Pi 4

![Raspberry Pi: 4](https://img.shields.io/badge/Raspberry%20Pi-4-A22846?style=flat-square&logo=raspberrypi&logoColor=white) ![ONNX Runtime: CPU](https://img.shields.io/badge/ONNX%20Runtime-CPU-005CED?style=flat-square&logo=onnx&logoColor=white) ![Measured calls: 1200](https://img.shields.io/badge/Measured%20calls-1200-2E7D32?style=flat-square)

[Timing input for the NLP field](benchmark.json) · [64 tile scores](../NLP/readback/fixture.json) · [Question demonstration](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&view=frame#evidence)

Measured locally with ONNX Runtime on CPU. One visual training image was repeated across four runs of 75 measured calls per condition, excluding warm-up. Each row has 300 measurements. All times are milliseconds. The last column starts with an image already in memory.

| Model and CPU threads | Mean inference | p95 inference | Mean BGR to tile flags |
| --- | ---: | ---: | ---: |
| atto 1T | 307.92 | 313.66 | 319.22 |
| atto 4T | 118.10 | 120.82 | 129.24 |
| atto-both 1T | 308.54 | 312.95 | 319.73 |
| atto-both 4T | 118.27 | 121.98 | 129.42 |

These historical measurements establish timing on that configuration. They do not estimate accuracy, camera frame rate or end-to-end travel latency. The sampled memory counters measured available system memory. Peak model process RAM was not measured. No raw hardware log, device identity, photographs or model binary is required by this public review.

The 64 outputs are coarse scores. Ten meet the 0.68 threshold. The record supplies no crack labels. The model is independent of the four-sensor navigation candidate. The language system reads the record and returns no control signals.

## ⏰ Recompute the timing table

[Numeric extract](measured.csv) · [Summary](measured.json) · [Verifier](verify.py)

Run `python -B app/Bridge/verify.py` at the repository root. This uses the standard library to verify the extract and recompute the four timing groups. Only model, thread count, run and iteration numbers, elapsed times and number of flagged tiles are present. There are no device identifiers, timestamps, photographs, machine paths or network details.
