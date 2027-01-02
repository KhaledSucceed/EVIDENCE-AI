# 🎤 Presenting EVIDENCE AI

[![Rehearse: find your part](https://img.shields.io/badge/Rehearse-find%20your%20part-0B7A75?style=flat-square&logo=googlechrome&logoColor=white)](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html) ![Courses: 3](https://img.shields.io/badge/Courses-3-5B4B8A?style=flat-square) ![Image room run: 4:45](https://img.shields.io/badge/Image%20room%20run-4:45-C8553D?style=flat-square)

[🏠 Home](../README.md) · [🎤 Presenting](PRESENTING.md) · [🏗️ Architecture](ARCHITECTURE.md) · [✅ Verification](VERIFICATION.md) · [📚 Data](../DATA.md) · [🕰️ Earlier studies](EARLIER-STUDIES.md) · [🤝 Contributing](CONTRIBUTING.md)

---

## The blind turn

Open [the five-minute AIE231 presentation](../NN.html) in a browser. All predictions use local copies of the same checkpoints. Switch between English and Egyptian Arabic at any time. For a portable version, run this from the project root and open the resulting HTML file. Use a new filename on each export.

```sh
python -B tools/export_turn.py --check --standalone ../The-Blind-Turn.html
```

**On the cover**, drag the six-wheel Evidence 01 rover to rotate it. Tap for a 30° step, or focus it and use the arrow keys. Home restores the opening angle. The views come from the [original Studio vehicle](../app/Studio/dive/vehicle.mjs) and work without WebGL.

**In the room** use the arrows or swipe outside the rover for a manual presentation. **T** runs or pauses the five-minute version. **N** shows the current speaker's notes, **E** opens the mathematics, **L** lets you change all four distances and **Q** opens the discussion questions. **M** lists the chapters. **F** toggles full screen where supported. Opening a panel or leaving the tab pauses the clock. A manual choice takes priority over the remaining automatic steps in that chapter.

**During the last 55 seconds**, start on [test row 5064](../NN.html#turn). The order of the two highest scores explains why the prediction changes. The rover illustrates the predicted class. The measurements come from the SCITOS G5 in the [UCI wall-following dataset](https://doi.org/10.24432/C57C8W). The page sends no motor commands.

| Time in the last chapter | Key | What to show |
| --- | --- | --- |
| 0 s | | At 90 cm the model predicts forward. The robot turned sharply right. |
| 20 s | 1 | Reduce only the front reading to 89 cm. The two scores cross. There is no measured action for this edit. |
| 38 s | 2 | Restore the measurement and the original error returns. |
| 42 s | 3 | Compare row 5152. The front distance is still 90 cm, the other readings differ and the predicted sharp right matches the record. |

**At the conclusion**, select **Compare all four directions**. Starting from the original rows each time, a one-centimetre decrease changed 10 front, 20 left, 0 right and 0 rear predictions out of 1,092 per direction. Select either prediction in a changed row to inspect its inputs and scores. These counts measure sensitivity on this split. A zero here leaves open what happens at a different distance or on another route.

**Check the evidence** with the commands below. The first repeats 20 validation fits across four choices of input and five paired seeds. The second compares both JavaScript models with NumPy on all 1,092 test rows, checks the 101 slider positions, and exercises the interface and presentation clock. It uses Playwright with an installed browser. Pass `--executable` for a system Chromium or `--standalone` for an exported HTML file.

```sh
python -B tools/turn_inputs.py --check
python -B tools/verify_turn.py
```

## 🎯 CP61 · One inspection, three independent studies

**[Open the CP61 materials](https://khaledsucceed.github.io/EVIDENCE-AI/materials/CP61/)** for the five-minute talk, individual course decks, research brief, speaker handbook and [offline pack](../materials/CP61/EVIDENCE-AI-CP61.zip). The PDFs show the audience slides. PowerPoint includes speaker notes.

**Practise the discussion.** In the [presenter guide](../DEFENSE.html), choose your name or keep everyone. Open **Answer & English script** for each turn, or choose **Practise questions** to test yourself. Answer aloud before revealing the evidence. Mark difficult questions for another round and try the follow-ups. The Egyptian Arabic cues and English scripts share the room timings. Practice results stay in the open dialog.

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

The [live demo](https://khaledsucceed.github.io/EVIDENCE-AI/DEMO.html) runs the saved pipe models on the device. Select **Play clip**, pause, then open **See input** to see the captured pixels and all 64 scores. The [presenter guide](LIVE-DEMO.md) explains the independent navigation and language experiments and the offline option.

The main journey performs image adjustment, smoothing, sensor inference and language experiments in the browser. The private frame archive, camera feed and phone pairing stay off Pages. **L** opens the lab, **Q** opens oral practice in the short image and NLP talks, **U** opens pixels or the recorded grid, and **Esc** returns to the speaker. Anything exported can contain your own text.

### 📣 Speaking order

| Course | Presenters in order | Timing |
| --- | --- | --- |
| [NLP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241) | Islam · Kevin · Nader · Fatma · Khaled | Five equal minutes for rehearsal |
| [DIP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&guided=1&reserve=15) | Sama · Abdullah · Manar · Kevin · Khaled · Omar · Fatma | 4:45 room run. The last two speaking positions are provisional. |
| [NN](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231) | Fatma · Mahmoud · Omar · Noor · TBD · Khaled | Five-minute navigation candidate. The fifth name is unconfirmed. |

These are presentation cues. Keep the course teams, recorded votes and code authorship separate. [Choose a first name](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html) for the timed script, question, course sources and code.

### ⏰ NLP · one minute each

[Run the guided presentation](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&guided=1) or [choose a speaker](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html#AIE241). These are rehearsal roles. They make no claim about authorship.

| Time | Speaker | Demonstration | Study stops |
| --- | --- | --- | --- |
| 0:00–1:00 | [Islam](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&solo=1#scope) | Move “not”, then inspect a joined Egyptian negative at 0:27. | 1–3 |
| 1:00–2:00 | [Kevin](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&solo=1#context) | Compare the two occurrences of “inspect” and their predicted roles. | 4–6 |
| 2:00–3:00 | [Nader](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&solo=1#test) | Explain the split, scoring and failed examples. | 7–9 |
| 3:00–4:00 | [Fatma](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&solo=1#corpus) | Compare the taggers on published English instructions. | 10–12 |
| 4:00–5:00 | [Khaled](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&solo=1#evidence) | Ask for a count, then for a finding the record cannot establish. | 13–15 |

The [longer study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&edition=study) covers earlier experiments. Its three stops per person also appear in the combined journey. The five-minute presentation retains six interactive examples. In the first minute the guided player advances from English to Egyptian Arabic automatically. In manual mode use the next arrow. The opening clock keeps running through both examples.

For developers, the frozen session retains the original six experiment records. The active schedule in `languageMinutes()` in [presenter-desk.mjs](../app/Studio/dive/inside/scene/presenter-desk.mjs) groups them into five equal turns. [guided.mjs](../app/Studio/dive/inside/scene/guided.mjs) contains the matching demonstration cues.

### 🎓 Course presentations

| Five-minute presentation | Change one thing | Inspect the evidence |
| --- | --- | --- |
| [NLP · AIE241](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241) | [Move “not”](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&check=pairs). Which action is forbidden? | [Report](https://khaledsucceed.github.io/EVIDENCE-AI/REPORT.html) · [Executed notebook](../app/NLP/Readback.ipynb) · [Code](../app/NLP/main.py) |
| [Image · CSE281](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281) | [Change one strip to two](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#relief). Where does the line land? | [900 measurements](../app/DIP/paired/README.md) · [Code](../app/DIP/main.py) |
| [Neural Networks · AIE231](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231) | [Change 90 cm to 89 cm](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#turn). Which prediction changes? | [Sensor records](../app/NN/README.md) · [Code](../app/NN/main.py) |

[Choose your first name](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html) to see your sections, times, examiner questions, sources and exact code ranges. The header follows the current speaker. Use the arrows, scroll or swipe to advance. **Space** plays or pauses. **M** opens chapters, **T** shows chapter evidence, **E** opens the scientific detail and **P** opens presenter settings. Changes there stay in the tab unless you deliberately share a link. The last two image slots are provisional and one NN name is pending.

**Time one section.** In the presenter guide choose **Rehearse** beside any chapter, then press Play or Space. The countdown stops at the end of that speaker’s turn. Open **T** for the question before revealing its answer. Use **Open chapter** to continue through the remaining speakers. [Khaled](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html?speaker=Khaled) · [Kevin](https://khaledsucceed.github.io/EVIDENCE-AI/DEFENSE.html?speaker=Kevin) · [Measurements without WebGL](https://khaledsucceed.github.io/EVIDENCE-AI/?graphics=read)

**Keep the indices separate.** The request lab answers PSNR and SSIM questions from the earlier 320 × 180 study (0–599). The localisation panel uses a 640 × 360 index (0–899). For case 3 in that panel, compare Median + unsharp with Retry on holds. The first pass withheld, the retry passed. Across the 523 holds only 285 retries passed both checks.

### 🔎 Ask for an inspection, then check the result

1. In the [request lab](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241#evidence), enter “حسن الصورة بس متتبعش الحيطة”. Choose **Read** and **Inspect every word**. The bigram tagger with backoff marks the requested and forbidden actions separately. Try it again with split forms turned off. The attention encoder is a separate comparison.
2. Select [the 64 recorded scores](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&view=frame#evidence). Ask how many tiles met the threshold, then ask about cracks. Ten of 64 met 0.68. There are no defect labels. The original frame belongs to a visual training collection. It is excluded from the public site.
3. In [location case 410](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281#exceptions), both image scores rise but bottom error grows from 21.8 to 31.8 pixels. Select 353, then **Compare cases → Team pipeline**. The team's two fitted models and the fixed course locator answer different questions.
4. The [NN edit](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231#turn) changes the front distance. Only the original has a recorded class. No physical action is available.

The three course experiments use independent data. The navigation topic remains a candidate. Speaking cues do not document individual contributions or professor approval. This site performs the new input calculations in the browser. It cannot capture a camera frame, send instructions or operate motors. No personal photographs, original underwater frames or course PDFs are included.
