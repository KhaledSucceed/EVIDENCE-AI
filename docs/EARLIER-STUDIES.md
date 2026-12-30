# 🕰️ Earlier studies

![CP51: negation and recovery](https://img.shields.io/badge/CP51-negation%20and%20recovery-C8553D?style=flat-square) ![CP50: live challenges](https://img.shields.io/badge/CP50-live%20challenges-0B7A75?style=flat-square) ![CP47: comparisons](https://img.shields.io/badge/CP47-comparisons-5B4B8A?style=flat-square)

[🏠 Home](../README.md) · [🎤 Presenting](PRESENTING.md) · [🏗️ Architecture](ARCHITECTURE.md) · [✅ Verification](VERIFICATION.md) · [📚 Data](../DATA.md) · [🕰️ Earlier studies](EARLIER-STUDIES.md) · [🤝 Contributing](CONTRIBUTING.md)

---

## 📂 Earlier presentations and experiments

The longer [NLP study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&edition=study), [NN study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231&edition=study) and [PipeFollow](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&edition=pipe) routes share the original journey. These earlier studies have different protocols. Their totals are reported separately.

## 🛑 CP51 · When should the robot stop?

1. [Compare a photograph’s mean colour with 15 references](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=colour&pick=3#exposure). Predict the water type, then reveal the simulation. [Case 5](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=colour&pick=5#exposure) looks closer to the wrong type. Try changing one channel. Edited means never enter the scores.
2. [Find the pipe in case 3](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=3&focus=rows#relief). Where did x = 180 and x = 126 come from? Contrast [a wrong reading](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=225&focus=rows#relief) with [a withheld reading](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&trial=recovery&pick=44#relief). The new pass recovered 458 of 523 missing positions, but only 285 of the recovered positions pass both checks. [Image evidence and limitations](../app/DIP/README.md#the-523-holds)
3. [Change the words and the weights](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation#live-request). The original encoder suggests navigation for “Do not suggest a navigation action now”. The paired encoder rejects it **before** review. Now try [the counterexample](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation&pick=MC012-negative#refusal). The model misses the prohibition. A separate rule withholds the suggestion. [How the models learned](../app/NLP/Transformer.md#the-paired-experiment)
4. [Compare the independent steering simulation](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&trial=negation&view=steering#request). The new encoder rejects 11 of 12 authored Egyptian Arabic prohibitions but recognises just 3 of 12 affirmative requests. **Word counts score higher overall on both challenges.** The simulation never controls a car.

Use **Training** for two saved runs, one validation choice and actual epoch measurements. **Values & sources** shows calculations, references and failure cases. The original studies, test splits and models remain available below. The three course routes remain cuts of the same 35-stop story.

## 🤖 CP50 · Challenge the robot

**[Try a new sentence](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language#refusal)** · **[Egyptian Arabic turns](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&lab=language&view=steering#request)** · **[Inspect two possible pipes](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe#exceptions)** · **[Read the 900 measurements](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&lab=pipe&view=study#exceptions)**

1. **Ask for a navigation suggestion, then negate it.** Both classifiers make the same mistake on the opening example. Select **Try the pair** to compare the two sentences. **Omit word** removes one token and recomputes the scores without changing the original decision. The classifiers run locally from the frozen weights. [How to explain the failure](../app/NLP/Transformer.md#what-happens-when-we-remove-not).
2. **Point to the pipe.** A previous reading at x = 319.5 falls in the gap between two strips. Select **Mask** to see why the new check declines to report a centre. Then switch to **900 trials** and compare [three real test variants](../app/DIP/README.md#three-cases-to-demonstrate). The measurements come from 60 underwater originals with simulated water conditions. No original frames or masks are published.

At a DIP or NLP stop, press **B** or choose **PipeFollow** or **Try text**. Drag to orbit, step with the arrow keys and open **Values & sources** for the calculations. **Export** saves to your device. A language export contains your typed sentence. **Escape** returns to the same stop.

The model and the manual review rules have separate outputs. A hold has a cost. The inspection screen withheld all 10 expected refusals and also withheld 10 of 24 supported requests. It is a deliberately limited teaching interface. The original scores and the earlier replay are unchanged.

## 🔬 CP47 · Earlier comparisons

**[Compare the turn](https://khaledsucceed.github.io/EVIDENCE-AI/?compare=turn#return)** · **[Inspect the pixel](https://khaledsucceed.github.io/EVIDENCE-AI/?compare=image#return)** · **[Challenge a request](https://khaledsucceed.github.io/EVIDENCE-AI/?compare=request#return)**

1. Move the front distance from **89.11** to **89.12 cm**. Watch the two rings change places. Only **90.00 cm** is the original measurement for record 5064. The other positions are fixed-model evaluations with no observed label.
2. Choose **Image**, then switch between cases **12** and **0**. The split lens magnifies one measured RGB sample. The scores compare the whole image with its paired reference. Case 0 loses on both measures.
3. Choose **Request** and **Negation**. Compare the word model with the rule, then open **Transformer** on that same sentence. Close the replay to return to the lens. **Evidence → Download JSON** saves the current comparison.

**[Practice DIP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=CSE281&practice=1#exposure)** · **[Practice NN](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE231&practice=1#turn)** · **[Practice NLP](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&practice=1#refusal)**

At any of the 31 course stops, choose **Test me** or press **T**. Attempt the question, reveal the calculation, then open **Inspect the evidence → Show the code**. The player checks the exact course program against its SHA-256 before showing the numbered excerpt. The 18 speaking sections are rehearsal choices. Displayed first names are speaking cues.

## 🧠 Explore the Transformer

**[Open the interactive study](https://khaledsucceed.github.io/EVIDENCE-AI/?present=AIE241&ground=1)** or press **G** in the full journey or earlier NLP study. The same player can replay both trained encoders. For a new sentence, choose **Try text** in the NLP chapter or use [Python and the stored weights](../app/NLP/Transformer.md#run-it). No account or hardware is needed for the browser study.

1. Start with **Follow the wall**. In Attention choose **wall**. Head 1 assigns it 40.33% of this row.
2. Try **Compound**. In Errors inspect test 119. The classifier favors navigation, the request is withheld.
3. Select **Ground turns**. Compare **لف يمين** with **لف يمين ووقف**. Open Review to inspect the decision. Confirmation is simulation only.

[Training and use](../app/NLP/Transformer.md) · [All 280 ground examples](../app/NLP/steering/turns.csv) · [Results and failures](../app/NLP/steering/evaluation.json) · [Windows memory](../app/NLP/Memory.json) · [Code and lecture map](../app/NLP/Academic-ledger.csv)
