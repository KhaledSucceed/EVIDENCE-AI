# 🔬 Saved Atto pipe models

![Format: ONNX](https://img.shields.io/badge/Format-ONNX-005CED?style=flat-square&logo=onnx&logoColor=white) ![Status: research](https://img.shields.io/badge/Status-research-C8553D?style=flat-square) ![Review: a person checks every flag](https://img.shields.io/badge/Review-a%20person%20checks%20every%20flag-B71C1C?style=flat-square)

[Results and limits](../../../../docs/Underwater-plan.md) · [Data sources](../../../../DATA.md)

Each model looks at one underwater color image and scores an 8 × 8 grid of tiles for visible pipe. These are research models. A person must review every flag. They are not part of the station, and nothing has been measured on a Raspberry Pi.

| Model | Trained on | Use it for |
| --- | --- | --- |
| `atto.onnx` | Lpipe | Sites it has not seen. Fewer false alarms, but it misses a lot of pipe |
| `atto-both.onnx` | Lpipe and SubPipeMini | The SubPipeMini site only |

- **On a pipe it had never seen, `atto.onnx` caught 12% of pipe tiles.** 82% of its flags were right.
- **`atto-both.onnx` raises more false alarms elsewhere.** On pipe-free SeaClear frames it flagged 20.5% of tiles, against 4.7% for `atto.onnx`.
- Neither has been tested on a third pipe.

## 📊 Recall and precision of `atto-both`

The saved file has trained on all the labeled footage, so these scores come from copies trained the same way and tested on parts held back from them. Means of three seeds.

| Threshold | Lpipe recall | Lpipe precision | SubPipeMini recall | SubPipeMini precision |
| --- | ---: | ---: | ---: | ---: |
| 0.50 | 69% | 51% | 89% | 81% |
| **0.68, saved** | **59%** | **58%** | **84%** | **85%** |
| 0.80 | 51% | 65% | 79% | 88% |

A lower threshold finds more pipe and raises more false alarms. Expect lower precision where little pipe is in view.

The `.json` file beside each model holds its threshold, checksum, training details and versions.

## 🚀 Run one

```sh
python -m pip install numpy opencv-python onnxruntime
```

From this folder:

```python
import json
import cv2
import onnxruntime

name = 'atto'
card = json.load(open(name + '.json'))
model = onnxruntime.InferenceSession(name + '.onnx', providers=['CPUExecutionProvider'])

image = cv2.cvtColor(cv2.imread('your-image.jpg'), cv2.COLOR_BGR2RGB)
image = cv2.resize(image, (512, 512), interpolation=cv2.INTER_AREA)
image = cv2.resize(image, (256, 256), interpolation=cv2.INTER_AREA)

scores = model.run(None, {'rgb': image[None]})[0][0]    # 8 rows from the top, 8 columns from the left
print((scores >= card['threshold']).astype(int))        # 1 marks a tile flagged as pipe
```

Give it the plain RGB image as shown. Scaling is built into the model, and both resizing steps match training.

## 🙏 Credits

- Starting weights: [timm/convnext_atto.d2_in1k](https://huggingface.co/timm/convnext_atto.d2_in1k), trained on ImageNet-1k, [Apache 2.0](LICENSE-Apache-2.0). They were changed here by further training, with a new output layer.
- Training images: [Lpipe](https://huggingface.co/datasets/EduardoLawson1/Lpipe), CC BY 4.0. `atto-both` also used [SubPipe](https://zenodo.org/records/12666132) by OceanScan-MST, CC BY 4.0.
