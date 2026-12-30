# Live model demonstration

**Invite a prediction before touching the controls.** Ask where the pipe is, which way the robot would turn, or which inspection the operator forbids. Change one input and let the audience explain the result.

[Open the live demo](https://khaledsucceed.github.io/EVIDENCE-AI/DEMO.html) on a phone or laptop. Pipe scan downloads about 28 MB of weights and runtime files on first use. **Play clip** loads about 1 MB more. [Navigation](https://khaledsucceed.github.io/EVIDENCE-AI/DEMO.html#navigation) and [Language](https://khaledsucceed.github.io/EVIDENCE-AI/DEMO.html#language) open independently without downloading the vision model.

The browser runs saved models on your device. Only fixed site assets are requested. Your selected images, video, text and measurements stay on your device. The lab has no camera stream, robot connection or motor commands. The three experiments have independent inputs. The course journey, the recorded evidence and the private station remain separate.

## Before the talk

Use a recent Chrome, Edge or Firefox. Wait for a tile count and play the four-second clip. Try Navigation and Language. For offline use, prepare the **exported** HTML file below. Open it directly, disconnect Wi-Fi, reload and confirm the three examples still work. For a guided run, choose **Guide → Start 90-second walkthrough**. Advance when you are ready. The arrows let you revisit a step with its inputs intact. The time labels are pacing cues. Use **×** to return to the usual tabs.

To make a single offline file from this checkout, run the following in the repository root with Python 3.11 or later. No package installation is needed to export it.

~~~sh
python -B tools/export_demo.py ../EVIDENCE-AI-Live.html
~~~

If a managed browser blocks local files, serve the checkout over loopback. Open **DEMO.html** on port 8765 on that computer. The source page needs its adjacent runtime and weights. The exported file contains them.

~~~sh
python -m http.server 8765 --bind 127.0.0.1
~~~

Use a browser with WebAssembly SIMD, module imports and gzip decompression. If video decoding is unavailable, switch between the still images or open a JPEG. The two course examples load independently of the vision runtime. The local and export paths support #pipe, #navigation and #language.

## A 90-second sequence

Start on the **Pipe** illustration with the default two-set model, clear haze and a threshold of 0.68. Reset the sensors and request if you have rehearsed already. Ask the audience to predict one change at a time.

| Time | Do this | Ask the room |
| --- | --- | --- |
| 0–15 s | In **Pipe scan**, hide the flags and have someone pick a tile. Click it to reveal the score. | Which part would you check? |
| 15–30 s | Press **Try 0.90**. Watch the run number and count. Choose **Reset to 0.68**, then **Try 80%** beside the haze slider. | Which change required another model run? |
| 30–45 s | Clear the haze. Press **Play clip**, pause and open **See input**. If there is time, try a picture chosen by the audience. | Does a larger number of flags prove better detection? |
| 45–65 s | Open **Navigation**, note the recorded answer, then press **Move 1 cm closer**. | We changed only one value. Can we grade the new prediction? |
| 65–90 s | In **Language**, press **Move “not”**, then **Contradiction**. | Which target is now prohibited? What should a person clarify? |

**Close with the decision.** “A flag tells us where to look. A new turn needs a new measurement. A contradiction needs a person to clarify it.”

**Keep the two counts separate.** In a reference browser run, the opening illustration gave 28 flags at 0.68 and 21 at 0.90 on the same scores. Adding 80% haze at 0.68 gave 35 on a fresh run. Read your own screen aloud. A different image, model or decoder can change the count. The 10 flags in the [recorded CP61 example](../app/NLP/readback/fixture.json) belong to a different still. None of these counts measures cracks.

**If the connection drops**, switch to the exported file. The course tabs also work without the heavy vision download. In Language you can choose an example or type while the tagger loads. **Try again** uses the current text if a load fails.

## What is computed

- **Pipe scan** runs the [saved ConvNeXt Atto weights](../hardware/training/rgb/models/README.md) with ONNX Runtime Web on one CPU thread. The default two-set weights are intended for the SubPipeMini site. The Lpipe-only model offers a comparison. Both saw their respective training sets in full. These examples provide no estimate of accuracy on a new site.
- The browser fits each local input to a maximum long side of 2,560 pixels, preserves the display aspect ratio and treats transparent pixels as black. A haze control blends a fixed colour into the captured frame. It is a visual perturbation. The [worker](../app/Studio/demo/vision-worker.js) approximates OpenCV area resizing to 512 × 512 and then 256 × 256. The model receives unsigned RGB bytes, shaped 1 × 256 × 256 × 3. Decoders, resampling and floating-point rounding can affect borderline scores.
- **See input** displays the exact bytes returned from the worker and all 64 scores. A score at or above the threshold flags a tile. The display rounds values, while comparisons use the unrounded output. Gold marks flagged tiles. Mint identifies the selected tile. Changing the threshold pauses a playing clip so that you can compare the same displayed frame. The run number identifies a model call in this tab and can skip discarded video frames. **Scores** saves a JSON record with that number, the grid and decision, the input and model hashes where the browser supports them, and the model-call time. It omits the local filename and image. Timing excludes decoding, resizing and painting.
- During video playback the lab samples a frame when the previous result is ready. It displays the captured frame and its own matching output together. It may skip frames. This is local inference on saved media, with no claim of full-rate video or hardware control. Tap a tile or use the arrow keys to pause and inspect.
- **Navigation** uses [the saved sensor network](../app/NN/record-5064.json) and the shared [browser implementation](../app/Studio/dive/inside/scene/browser-inference.mjs). The original held-out row 5064 had a sharp right label. The network predicts forward at 90 cm and sharp right at 89 cm when the other three values stay fixed. Only the original is labelled.
- **Language** uses the [frozen context tagger](../app/NLP/readback/frozen/split.json) with Arabic word splitting. A bigram model with backoff predicts roles. Rules assemble actions and identify conflicting instructions. A readback has no authority to execute.
- The [CSE281 image-processing demonstration](../app/DIP/README.md) is a separate course exercise. The research grid does not measure a defect, provide a safe path or supply the sensor distances.

## Media and licences

The two supplied stills and the short clip are project illustrations. The demo uses a [960 × 540 copy](../app/Studio/demo/descent-540p.mp4) of the [original descent clip](../app/Studio/dive/inside/scene/art/descent.mp4) to reduce download and decoding costs on phones. Both versions run for four seconds at 24 frames per second. Resizing and compression can change individual scores. The public checkout includes no original underwater dataset frames. For a **private classroom export**, the optional sample picker accepts only three unmodified JPEGs and one comparison mask from the [pinned Lpipe release](https://huggingface.co/datasets/EduardoLawson1/Lpipe/tree/e099d1ac29efe35e63459b8131b068c3903717fd/dutos) by EduardoLawson1, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Place img_160.jpg, img_434.jpg, img_449.jpg and mask_160.png in a separate folder. The exporter checks all four hashes. Keep this folder and any generated bundle outside Git.

~~~sh
python -B tools/export_demo.py ../EVIDENCE-AI-Classroom.html --lpipe ../Lpipe-examples
~~~

Frame 160 was used in training. Its human mask is displayed only for visual comparison. The [dataset audit](../hardware/training/rgb/lpipe-audit.json) excluded frames 434 and 449 for mask dimension mismatches. They come from the same dataset. Neither frame provides a scored test of generalization. The dataset card cites E. L. Silva, T. T. Schein, S. L. Briao, G. L. Anastacio, F. G. Oliveira and P. L. J. Drews-Jr, *DualMatch: A Dual EMA Teacher for Underwater Semi-Supervised Pipeline Segmentation*.

See the [data register](../DATA.md) for UCI attribution, Lpipe, SubPipe and the course datasets. The included runtime files are the unmodified CPU WebAssembly bundle and binary from [onnxruntime-web 1.31.1](https://www.npmjs.com/package/onnxruntime-web/v/1.31.1). The export checks their digests. The [MIT licence](../app/Studio/vendor/onnxruntime/LICENSE), [upstream third-party notices](../app/Studio/vendor/onnxruntime/ThirdPartyNotices.txt), Apache 2.0 terms, UCI attribution and font licences are available under **How it works → Sources and licenses**.

## Repeat the end-to-end check

Use a disposable environment with the project’s NumPy and OpenCV versions, ONNX Runtime 1.32.0 and Playwright 1.62.0. Install the desired Playwright browser. The following commands run the source page and the offline export. They never train a model.

~~~sh
python -B tools/verify_demo.py
python -B tools/verify_demo.py --offline ../EVIDENCE-AI-Live.html
python -B tools/verify_demo.py --browser firefox --file --offline ../EVIDENCE-AI-Live.html
python -B tools/verify_demo.py --browser webkit --offline ../EVIDENCE-AI-Live.html
~~~

The check reads back the input canvas, matches its SHA-256 to the exported result and runs the same bytes through ONNX Runtime on the CPU. All 64 scores must agree within 0.00005 and produce identical flags at 0.68. It also checks sample resizing, threshold changes, haze, both training sets, local file errors, video playback and seeking, the two course models, Arabic text, licences and responsive widths. The served-page check delays model files, interrupts a module load and retries without losing a typed request. Both versions exercise the phone walkthrough, the sensor change and the cutoff on a paused frame. The offline test blocks requests beyond the exported document and its in-memory resources. Chromium and Firefox also use browser offline mode. WebKit uses request filtering because its offline simulation blocks local video and worker URLs. Use **--executable** to specify a compatible installed browser.
