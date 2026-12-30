# EVIDENCE AI · Can we trust the view?

**[Find your part →](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html)** · [35-stop journey](https://khaledsucceed.github.io/EVIDENCE-AI/) · [Data register](DATA.md) · [Raspberry Pi timings](app/Bridge/README.md) · [Edit on GitHub](https://github.dev/KhaledSucceed/EVIDENCE-AI)

## CP61 · One inspection, three independent studies

**[Open the CP61 materials](https://khaledsucceed.github.io/EVIDENCE-AI/materials/CP61/)** for the five-minute talk, individual course decks, research brief, speaker handbook and [offline pack](materials/CP61/EVIDENCE-AI-CP61.zip). The PDFs show the audience slides. PowerPoint includes speaker notes.

**Practise the discussion.** In the [presenter guide](DEFENSE.html), choose your name or keep everyone. Open **Answer & English script** for each turn, or choose **Practise questions** to test yourself. Answer aloud before revealing the evidence. Mark difficult questions for another round and try the follow-ups. The Egyptian Arabic cues and English scripts share the room timings. Practice results stay in the open dialog.

| What changed? | What can we report? | What is still unknown? |
| --- | --- | --- |
| We asked for a tile count, then for cracks. | 10 of 64 scores met 0.68. | The record has no verified crack count. |
| We added a second strip. | The pooled line stayed at x = 319.5 px, in the gap. | A single fit cannot identify the intended strip. |
| We changed the front reading from 90 to 89 cm. | The leading prediction switched from forward to sharp right. | The edited reading has no recorded action. |

**Pack a copy for offline practice.** Run `python -B tools/export_practice.py ../Practice.html` from the project root with a new output filename. Open the saved HTML in a browser. The three exercises, questions and rehearsal clocks work offline. Full presentations, reports and code links need internet.

**Use the live demos.** [Find your name and practise a chapter](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html). For the timed image discussion, open [Present 4:45](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&guided=1&reserve=15) and start with Space. This cut reserves 15 seconds for handovers. The times in the ordinary rehearsal add up to five minutes.

- [Try a picture](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&try=photo#relief). Choose an opaque JPEG or PNG. The web lab works on decoded pixels in this tab, with a maximum long side of 1,280 px. Inspect a neighbourhood, change colour channel or try a stored preset. An unpaired input has no reference grade. [Case 410](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&try=case410#exceptions) has an actual measured reference.
- [Ask about the flags](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&try=claim#evidence). Try **Count**, **Cracks** and **Request**. Inspect the matched field. The score grid belongs to one archived training-source still, independent of the paired position cases and any chosen photo. [Inspect 36 diagnostic probes](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&try=diagnostic&case=32#evidence) separately from the frozen evaluation.
- [Replay the recorded training](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231&try=learn#adjust). Compare a weight update with a held-out inference. Edited readings have no observed label.
- [Run the six-step review](https://khaledsucceed.github.io/EVIDENCE-AI/?try=mission). Compare 410 with 353. Review separate observations, then confirm or decline a simulated note. The 3D vehicle and seabed are illustrations. Motor output is disabled throughout.

The public page performs image adjustment, smoothing, sensor inference and language experiments in the browser. The private frame archive, full camera processing, phone pairing and live tile models stay off Pages. **L** opens the lab, **Q** opens oral practice in the short image and NLP talks, **U** opens pixels or the recorded grid, and **Esc** returns to the speaker. Anything exported can contain your own text.

### Speaking order

| Course | Presenters in order | Timing |
| --- | --- | --- |
| [NLP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241) | Islam · Kevin · Nader · Fatma · Khaled | Five equal minutes for rehearsal |
| [DIP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&guided=1&reserve=15) | Sama · Abdullah · Manar · Kevin · Khaled · Omar · Fatma | 4:45 room run. The last two speaking positions are provisional. |
| [NN](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231) | Fatma · Mahmoud · Omar · Noor · TBD · Khaled | Five-minute navigation candidate. The fifth name is unconfirmed. |

These are presentation cues. Keep the course teams, recorded votes and code authorship separate. [Choose a first name](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html) for the timed script, question, course sources and code.

### NLP · one minute each

[Run the guided presentation](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&guided=1) or [choose a speaker](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html#AIE241). These are rehearsal roles. They make no claim about authorship.

| Time | Speaker | Demonstration | Study stops |
| --- | --- | --- | --- |
| 0:00–1:00 | [Islam](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&solo=1#scope) | Move “not”, then inspect a joined Egyptian negative at 0:27. | 1–3 |
| 1:00–2:00 | [Kevin](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&solo=1#context) | Compare the two occurrences of “inspect” and their predicted roles. | 4–6 |
| 2:00–3:00 | [Nader](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&solo=1#test) | Explain the split, scoring and failed examples. | 7–9 |
| 3:00–4:00 | [Fatma](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&solo=1#corpus) | Compare the taggers on published English instructions. | 10–12 |
| 4:00–5:00 | [Khaled](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&solo=1#evidence) | Ask for a count, then for a finding the record cannot establish. | 13–15 |

The [longer study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&edition=study) covers earlier experiments. Its three stops per person also appear in the combined journey. The five-minute presentation retains six interactive examples. In the first minute the guided player advances from English to Egyptian Arabic automatically. In manual mode use the next arrow. The opening clock keeps running through both examples.

For developers, the frozen session retains the original six experiment records. The active schedule in `languageMinutes()` in [presenter-desk.mjs](app/Studio/dive/inside/scene/presenter-desk.mjs) groups them into five equal turns. [guided.mjs](app/Studio/dive/inside/scene/guided.mjs) contains the matching demonstration cues.

### Course presentations

| Five-minute presentation | Change one thing | Inspect the evidence |
| --- | --- | --- |
| [NLP · AIE241](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241) | [Move “not”](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&check=pairs). Which action is forbidden? | [Report](https://khaledsucceed.github.io/EVIDENCE-AI/REPORT.html) · [Executed notebook](app/NLP/Readback.ipynb) · [Code](app/NLP/main.py) |
| [Image · CSE281](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281) | [Change one strip to two](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#relief). Where does the line land? | [900 measurements](app/DIP/paired/README.md) · [Code](app/DIP/main.py) |
| [Neural Networks · AIE231](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231) | [Change 90 cm to 89 cm](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#turn). Which prediction changes? | [Sensor records](app/NN/README.md) · [Code](app/NN/main.py) |

[Choose your first name](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html) to see your sections, times, examiner questions, sources and exact code ranges. The header follows the current speaker. Use the arrows, scroll or swipe to advance. **Space** plays or pauses. **M** opens chapters, **T** shows chapter evidence, **E** opens the scientific detail and **P** opens presenter settings. Changes there stay in the tab unless you deliberately share a link. The last two image slots are provisional and one NN name is pending.

**Time one section.** In the presenter guide choose **Rehearse** beside any chapter, then press Play or Space. The countdown stops at the end of that speaker’s turn. Open **T** for the question before revealing its answer. Use **Open chapter** to continue through the remaining speakers. [Khaled](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html?speaker=Khaled) · [Kevin](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html?speaker=Kevin) · [Measurements without WebGL](https://khaledsucceed.github.io/EVIDENCE-AI/?graphics=read)

**Keep the indices separate.** The request lab answers PSNR and SSIM questions from the earlier 320 × 180 study (0–599). The localisation panel uses a 640 × 360 index (0–899). For case 3 in that panel, compare Median + unsharp with Retry on holds. The first pass withheld, the retry passed. Across the 523 holds only 285 retries passed both checks.

### Ask for an inspection, then check the result

1. In the [request lab](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241#evidence), enter “حسن الصورة بس متتبعش الحيطة”. Choose **Read** and **Inspect every word**. The bigram tagger with backoff marks the requested and forbidden actions separately. Try it again with split forms turned off. The attention encoder is a separate comparison.
2. Select [the 64 recorded scores](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&view=frame#evidence). Ask how many tiles met the threshold, then ask about cracks. Ten of 64 met 0.68. There are no defect labels. The original frame belongs to a visual training collection. It is excluded from the public site.
3. In [location case 410](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#exceptions), both image scores rise but bottom error grows from 21.8 to 31.8 pixels. Select 353, then **Compare cases → Team pipeline**. The team's two fitted models and the fixed course locator answer different questions.
4. The [NN edit](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#turn) changes the front distance. Only the original has a recorded class. No physical action is available.

The three course experiments use independent data. The navigation topic remains a candidate. Speaking cues do not document individual contributions or professor approval. This site performs the new input calculations in the browser. It cannot capture a camera frame, send instructions or operate motors. No personal photographs, original underwater frames or course PDFs are included.

## Reproduce the CP61 public edition and its preserved CP59 results

Use Python 3.11 in a fresh environment, from the repository root. Only the browser parity check needs Node.js. On Linux hosts where OpenCV returns 31.999998 for the constant-block DCT, use `export OPENCV_IPP=avx2` before the checks on an AVX2-capable CPU. Run the server from a clean copy with no personal files.

```sh
python -m pip install -r requirements.txt
python -B check.py --run
python -B -m unittest -v test_feedback
python -B verify57.py --replay
python -B app/NLP/tests/contrast.py
python -B app/NLP/tests/positions.py
python -B tools/verify_browser.py
python -B app/Bridge/verify.py
python -m http.server 8000 --bind 127.0.0.1
```

Open [the local directory](http://127.0.0.1:8000/DEFENSE.html). The checks verify the stored checkpoints, all 36 scored sentence pairs, 48 traces for the position comparison and 380 saved training epochs. The browser comparison checks 1,095 sensor responses, 368 command readings and 188 question readings against Python. These are verification calls, not sample sizes. To repeat the image studies with authorized data, use [the separate instructions](app/DIP/paired/README.md#reproduce). No fitting uses held-out cases.

The publishing source is **main**. Keep proposals on branches and review them before merging. A saved local edit or an open pull request does not change the live website. The links above stay the same on future deployments.

## Earlier presentations and experiments

The longer [NLP study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&edition=study), [NN study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231&edition=study) and [PipeFollow](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&edition=pipe) routes share the original journey. These earlier studies have different protocols. Their totals are reported separately.

## CP51 · When should the robot stop?

1. [Compare a photograph’s mean colour with 15 references](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=colour&pick=3#exposure). Predict the water type, then reveal the simulation. [Case 5](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=colour&pick=5#exposure) looks closer to the wrong type. Try changing one channel. Edited means never enter the scores.
2. [Find the pipe in case 3](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=3&focus=rows#relief). Where did x = 180 and x = 126 come from? Contrast [a wrong reading](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=225&focus=rows#relief) with [a withheld reading](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=44#relief). The new pass recovered 458 of 523 missing positions, but only 285 of the recovered positions pass both checks. [Image evidence and limitations](app/DIP/README.md#the-523-holds)
3. [Change the words and the weights](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation#live-request). The original encoder suggests navigation for “Do not suggest a navigation action now”. The paired encoder rejects it **before** review. Now try [the counterexample](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation&pick=MC012-negative#refusal). The model misses the prohibition. A separate rule withholds the suggestion. [How the models learned](app/NLP/Transformer.md#the-paired-experiment)
4. [Compare the independent steering simulation](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation&view=steering#request). The new encoder rejects 11 of 12 authored Egyptian Arabic prohibitions but recognises just 3 of 12 affirmative requests. **Word counts score higher overall on both challenges.** The simulation never controls a car.

Use **Training** for two saved runs, one validation choice and actual epoch measurements. **Values & sources** shows calculations, references and failure cases. The original studies, test splits and models remain available below. The three course routes remain cuts of the same 35-stop story.

## CP50 · Challenge the robot

**[Try a new sentence](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language#refusal)** · **[Egyptian Arabic turns](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&view=steering#request)** · **[Inspect two possible pipes](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe#exceptions)** · **[Read the 900 measurements](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&view=study#exceptions)**

1. **Ask for a navigation suggestion, then negate it.** Both classifiers make the same mistake on the opening example. Select **Try the pair** to compare the two sentences. **Omit word** removes one token and recomputes the scores without changing the original decision. The classifiers run locally from the frozen weights. [How to explain the failure](app/NLP/Transformer.md#what-happens-when-we-remove-not).
2. **Point to the pipe.** A previous reading at x = 319.5 falls in the gap between two strips. Select **Mask** to see why the new check declines to report a centre. Then switch to **900 trials** and compare [three real test variants](app/DIP/README.md#three-cases-to-demonstrate). The measurements come from 60 underwater originals with simulated water conditions. No original frames or masks are published.

At a DIP or NLP stop, press **B** or choose **PipeFollow** or **Try text**. Drag to orbit, step with the arrow keys and open **Values & sources** for the calculations. **Export** saves to your device. A language export contains your typed sentence. **Escape** returns to the same stop.

The model and the manual review rules have separate outputs. A hold has a cost. The inspection screen withheld all 10 expected refusals and also withheld 10 of 24 supported requests. It is a deliberately limited teaching interface. The original scores and the earlier replay are unchanged.

## CP47 · Earlier comparisons

**[Compare the turn](https://khaledsucceed.github.io/EVIDENCE-AI/?compare=turn#return)** · **[Inspect the pixel](https://khaledsucceed.github.io/EVIDENCE-AI/?compare=image#return)** · **[Challenge a request](https://khaledsucceed.github.io/EVIDENCE-AI/?compare=request#return)**

1. Move the front distance from **89.11** to **89.12 cm**. Watch the two rings change places. Only **90.00 cm** is the original measurement for record 5064. The other positions are fixed-model evaluations with no observed label.
2. Choose **Image**, then switch between cases **12** and **0**. The split lens magnifies one measured RGB sample. The scores compare the whole image with its paired reference. Case 0 loses on both measures.
3. Choose **Request** and **Negation**. Compare the word model with the rule, then open **Transformer** on that same sentence. Close the replay to return to the lens. **Evidence → Download JSON** saves the current comparison.

**[Practice DIP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&practice=1#exposure)** · **[Practice NN](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231&practice=1#turn)** · **[Practice NLP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&practice=1#refusal)**

At any of the 31 course stops, choose **Test me** or press **T**. Attempt the question, reveal the calculation, then open **Inspect the evidence → Show the code**. The player checks the exact course program against its SHA-256 before showing the numbered excerpt. The 18 speaking sections are rehearsal choices. Displayed first names are speaking cues.

## Explore the Transformer

**[Open the interactive study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&ground=1)** or press **G** in the full journey or earlier NLP study. The same player can replay both trained encoders. For a new sentence, choose **Try text** in the NLP chapter or use [Python and the stored weights](app/NLP/Transformer.md#run-it). No account or hardware is needed for the browser study.

1. Start with **Follow the wall**. In Attention choose **wall**. Head 1 assigns it 40.33% of this row.
2. Try **Compound**. In Errors inspect test 119. The classifier favors navigation, the request is withheld.
3. Select **Ground turns**. Compare **لف يمين** with **لف يمين ووقف**. Open Review to inspect the decision. Confirmation is simulation only.

[Training and use](app/NLP/Transformer.md) · [All 280 ground examples](app/NLP/steering/turns.csv) · [Results and failures](app/NLP/steering/evaluation.json) · [Windows memory](app/NLP/Memory.json) · [Code and lecture map](app/NLP/Academic-ledger.csv)

## Underwater pipe research

A separate study compares ways to find pipes in underwater images. It is not one of the three courses, and the website does not run its models. The [Raspberry Pi timings](app/Bridge/README.md) for models named `atto` and `atto-both` are recorded separately. Read the [results and limits](docs/Underwater-plan.md), see the [evaluation script](hardware/training/rgb/blocks_eval.py) or [run a saved model](hardware/training/rgb/models/README.md).

## Where things live

| Folder | Contents |
| --- | --- |
| [app](app) | The three course programs (`DIP`, `NN`, `NLP`), the `Bridge` timing records and the `Studio` website modules. They find each other as siblings, so keep them together. |
| [review](review) | Saved measurements that the website checks and displays. |
| [hardware/training/rgb](hardware/training/rgb) | Underwater pipe research scripts. |
| [docs](docs) | Underwater research record. |

Saved records, function indexes and speaking cues use the short names `DIP/`, `NN/`, `NLP/`, `Bridge/` and `Studio/`. Find those folders under `app/`.

## Disclosure

OpenAI Codex assisted with design, authored examples, implementation, evaluation, documentation and visual presentation. The [current report](https://khaledsucceed.github.io/EVIDENCE-AI/REPORT.html#part-12) describes the assistance. Claude assisted with the underwater research and the folder layout. Each presenter must check the evidence and accurately identify their own work. No grade, academic acceptance, enrolment or physical autonomy is claimed.

## Work together on GitHub

1. Open the [browser editor](https://github.dev/KhaledSucceed/EVIDENCE-AI). Create a branch, make the edit and choose **Commit & Push**. Open a pull request and review the changed files together.
2. Use [the launch page](index.html), [presentation text](app/Studio/dive/inside/story/reading-room.mjs), [route](app/Studio/dive/inside/core/route.mjs) and [controls](app/Studio/dive/inside/review.mjs) for presentation changes. Run Python checks in a Python environment. Review the affected files against `SHA256SUMS` before updating the matching entries. A changed scientific input requires a new evidence check.
3. Once changes reach **main**, GitHub Pages builds the published version. Check [deployment status](https://github.com/KhaledSucceed/EVIDENCE-AI/actions) before refreshing the live site. A saved browser edit needs a push. ZIPs stay at the downloaded version. Update a clean local clone with `git pull --ff-only`.

Keep original photographs, course documents, personal information and private rehearsal files out of public commits.

## How the review plays

[Camera and renderer](app/Studio/dive/inside/scene/cinema.mjs) · [Shared route](app/Studio/dive/inside/core/route.mjs) · [Read-only controls](app/Studio/dive/inside/review.mjs) · [Narrative and evidence](app/Studio/dive/inside/story/reading-room.mjs) · [Data checks](app/Studio/dive/inside/data/review-bank.mjs) · [Shared experiment controls](app/Studio/dive/inside/scene/field.mjs) · [Local browser inference](app/Studio/dive/inside/scene/field-data.mjs) · [Image optics](app/Studio/dive/inside/scene/field-optics.mjs)

To preview a clean copy, run `python -m http.server 8000 --bind 127.0.0.1` from this folder and open `http://127.0.0.1:8000/`. The page needs a secure origin or loopback to check the data. It has no camera, upload or command endpoint. A browser without WebGL can still read the measurements.

Rendering uses [Three.js](app/Studio/vendor/three/LICENSE), [DM Sans](app/Studio/fonts/DMSans-OFL.txt) and [Instrument Serif](app/Studio/fonts/InstrumentSerif-OFL.txt). Their licenses cover the named rendering resources. Dataset terms are in [DATA.md](DATA.md).
