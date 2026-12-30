// Course exercises. Source fingerprints refer to the three public main.py files.
export const defense={
 "slots": {
  "DIP-01": {
   "course": "CSE281",
   "kind": "DIP",
   "topic": "The inspection question",
   "views": [
    "exposure"
   ],
   "cues": "1–2",
   "time": "1:35",
   "exercise": "At 320 by 180 with three 8-bit channels, how many values does one image have?",
   "answer": "320 × 180 × 3 = 172,800 values, one byte each before any file encoding. This says nothing about the JPEG file size."
  },
  "DIP-02": {
   "course": "CSE281",
   "kind": "DIP",
   "topic": "Source identity and split",
   "views": [
    "exposure"
   ],
   "cues": "3",
   "time": "1:35",
   "exercise": "How many examples from each family enter each stage?",
   "answer": "20 sources × 5 levels = 100 development pairs per family. The remaining 40 × 5 = 200 per family. Three families give 300 and 600 pairs."
  },
  "DIP-03": {
   "course": "CSE281",
   "kind": "DIP",
   "topic": "One pixel in three channels",
   "views": [
    "planes",
    "gain"
   ],
   "cues": "4",
   "time": "1:45",
   "exercise": "Process BGR [136, 164, 138] with gains [0.8, 0.6, 0.6] and offsets [−20, 20, −40].",
   "answer": "The calculations give 88.8, 118.4 and 42.8. All lie in range. Conversion after clipping gives [88, 118, 42]."
  },
  "DIP-04": {
   "course": "CSE281",
   "kind": "DIP",
   "topic": "The nine-pixel calculation",
   "views": [
    "kernel"
   ],
   "cues": "5",
   "time": "1:45",
   "exercise": "Compute the weighted sum with corner total 462, side total 469 and centre 118.",
   "answer": "462 + 2 × 469 + 4 × 118 = 1,872. The weights sum to 16, so the stored green output here is exactly 117."
  },
  "DIP-05": {
   "course": "CSE281",
   "kind": "DIP",
   "topic": "Preset choice and reference scores",
   "views": [
    "relief"
   ],
   "cues": "6–7",
   "time": "1:50",
   "exercise": "How many gain and offset pairs does a single channel try? What is PSNR if MSE = 372.961?",
   "answer": "Seven gains × 26 offsets = 182 choices. For 8-bit values, 10 log₁₀(255²/372.961) is about 22.41 dB."
  },
  "DIP-06": {
   "course": "CSE281",
   "kind": "DIP",
   "topic": "Failures behind the average",
   "views": [
    "relief",
    "exceptions"
   ],
   "cues": "8–9",
   "time": "1:45",
   "exercise": "PSNR falls on 96 of 600 pairs. How many of those losses are mild blue?",
   "answer": "96 / 600 = 16%. All 40 mild blue pairs lose PSNR, accounting for 40 / 96 ≈ 41.7% of those losses. There are 56 other losses."
  },
  "DIP-07": {
   "course": "CSE281",
   "kind": "DIP",
   "topic": "Stage comparison and operator review",
   "views": [
    "exceptions"
   ],
   "cues": "10–12",
   "time": "1:45",
   "exercise": "Case 0 gives 29.96, 27.32, 30.02 and 27.40 dB for input, point, spatial and both. What did smoothing recover?",
   "answer": "After the point operation, smoothing recovered about 0.08 dB. The combined result still trails the input by about 2.56 dB. Smoothing alone reached 30.02 dB."
  },
  "NN-01": {
   "course": "AIE231",
   "kind": "NN",
   "topic": "Problem, dataset and split",
   "views": [
    "range"
   ],
   "cues": "1–3",
   "time": "1:55",
   "exercise": "The file starts at index 0. Which split owns rows 3272, 3273, 4363, 4364 and 5455? How many test examples remain?",
   "answer": "3272 ends training. Rows 3273 and 4363 start and end validation. Rows 4364 and 5455 start and end test. The inclusive length is 5455 − 4364 + 1 = 1,092."
  },
  "NN-02": {
   "course": "AIE231",
   "kind": "NN",
   "topic": "Input checks and normalisation",
   "views": [
    "network"
   ],
   "cues": "4",
   "time": "1:50",
   "exercise": "Use μ = 1.275165 and σ = 0.612597 for front. Calculate the scaled value at 0.900 m, then the change for a one-centimetre reduction.",
   "answer": "(0.900 − 1.275165) / 0.612597 ≈ −0.61242. Subtract 0.010 / 0.612597 ≈ 0.01632 more, giving about −0.62874. The distance is positive throughout."
  },
  "NN-03": {
   "course": "AIE231",
   "kind": "NN",
   "topic": "Architecture and forward propagation",
   "views": [
    "sum",
    "relu",
    "scores"
   ],
   "cues": "5",
   "time": "2:00",
   "exercise": "How many trainable values does 4–12–4 use? What if the hidden layer is removed in the baseline?",
   "answer": "4 × 12 + 12 + 12 × 4 + 4 = 112. Sixteen are biases. The direct model uses 4 × 4 + 4 = 20. It follows the h = 0 branch at lines 35–36."
  },
  "NN-04": {
   "course": "AIE231",
   "kind": "NN",
   "topic": "Loss, backpropagation and updates",
   "views": [
    "loss",
    "back",
    "step"
   ],
   "cues": "6–7",
   "time": "2:10",
   "exercise": "At epoch 1, batch 2, flat weight 0 is −0.04912724. Use v = −0.02018614, g = −0.01692549 and η = 0.02. Calculate the next velocity and weight.",
   "answer": "v′ = 0.9v + g ≈ −0.03509302. w′ = w − ηv′ ≈ −0.04842538. The batch has 64 training rows. Row 872 illustrates the before and after prediction. The gradient belongs to the batch."
  },
  "NN-05": {
   "course": "AIE231",
   "kind": "NN",
   "topic": "Training, selection and evaluation",
   "views": [
    "epochs"
   ],
   "cues": "8–10",
   "time": "2:05",
   "exercise": "The sharp-right row contains 2, 0, 405, 1. Its prediction column contains 11, 0, 405, 0. Calculate recall and precision.",
   "answer": "Recall uses the 408 actual sharp rights, 405 / 408 ≈ 99.26%. Precision uses the 416 predicted sharp rights, 405 / 416 ≈ 97.36%. The diagonal overall is 1,071 / 1,092 ≈ 98.08%."
  },
  "NN-06": {
   "course": "AIE231",
   "kind": "NN",
   "topic": "Failure analysis and operator review",
   "views": [
    "turn"
   ],
   "cues": "11–13",
   "time": "2:00",
   "exercise": "Count the differences beside and away from a recorded change. Why do 78 changes mark only 141 rows?",
   "answer": "15 / 141 ≈ 10.64% and 6 / 951 ≈ 0.63%. Two endpoints per change would give 156 appearances, but some rows touch two changes. A Boolean mask counts each row once. 141 + 951 = 1,092."
  },
  "NLP-01": {
   "course": "AIE241",
   "kind": "NLP",
   "topic": "The request, the words and the split",
   "views": [
    "request",
    "parse",
    "authors"
   ],
   "cues": "1–3",
   "time": "1:55",
   "exercise": "Training has 15 requests per class. Validation has four per class. Test has six in each supported class plus ten rejections. Rebuild the counts.",
   "answer": "5 × 15 = 75, 5 × 4 = 20, 4 × 6 + 10 = 34. Together these give 129. Every row has one split."
  },
  "NLP-02": {
   "course": "AIE241",
   "kind": "NLP",
   "topic": "From words to feature values",
   "views": [
    "counts",
    "rarity"
   ],
   "cues": "4–5",
   "time": "1:55",
   "exercise": "Use “Follow the wall”. The word follow appears in four training documents. What is its count and TF-IDF value?",
   "answer": "The count is 1. TF is 1/3. IDF is log10(75/4) = 1.273001. Their product is about 0.424334. Both statistics come from the training vocabulary."
  },
  "NLP-03": {
   "course": "AIE241",
   "kind": "NLP",
   "topic": "Learned weights and the suggested intent",
   "views": [
    "product",
    "intent-score"
   ],
   "cues": "6–7",
   "time": "2:00",
   "exercise": "Reconstruct navigate on the BoW training example “Follow the wall”.",
   "answer": "1.097413 − 0.252405 + 0.973796 + 0.098944 ≈ 1.917748. The first three terms are feature products. The last is the bias. The five-way Softmax gives navigate about 0.711295."
  },
  "NLP-04": {
   "course": "AIE241",
   "kind": "NLP",
   "topic": "Training, validation and the six errors",
   "views": [
    "validation",
    "matrix",
    "refusal"
   ],
   "cues": "8–10",
   "time": "2:10",
   "exercise": "Read the BoW reject row 2, 2, 2, 0, 4. What are rejection recall and overall accuracy?",
   "answer": "Ten requests should be rejected. Four were recognised, so recall is 4/10 = 40%. All 24 supported requests were labelled correctly. Accuracy is 28/34 = 82.35%. The five-class macro-F1 is about 0.8286."
  },
  "NLP-05": {
   "course": "AIE241",
   "kind": "NLP",
   "topic": "HuRIC tagging and evidence questions",
   "views": [
    "tags",
    "lookup"
   ],
   "cues": "11–12",
   "time": "2:00",
   "exercise": "How much did the Bigram Tagger with backoff change the number of correct tags compared with the Unigram Tagger?",
   "answer": "4,451 − 4,439 = 12 extra correct tags in aggregate across 4,905 tokens. Bigram accuracy is 4,451/4,905 ≈ 90.74%. The difference is about 0.245 percentage points."
  },
  "NLP-06": {
   "course": "AIE241",
   "kind": "NLP",
   "topic": "Live requests, refusals and confirmation",
   "views": [
    "boundary",
    "live-request",
    "permission"
   ],
   "cues": "13–15",
   "time": "2:00",
   "exercise": "The challenge has 284 eligible unsupported requests. The model suggested reject on 212. How many did it label with a supported action?",
   "answer": "284 − 212 = 72, comprising 62 navigate and 10 enhance. The separate grammar refused all 284. These frames cannot establish performance on supported commands."
  }
 },
 "shots": {
  "exposure": {
   "slots": [
    "DIP-01",
    "DIP-02"
   ],
   "pair": null
  },
  "planes": {
   "slots": [
    "DIP-03"
   ],
   "pair": null
  },
  "gain": {
   "slots": [
    "DIP-03"
   ],
   "pair": null
  },
  "kernel": {
   "slots": [
    "DIP-04"
   ],
   "pair": null
  },
  "relief": {
   "slots": [
    "DIP-05",
    "DIP-06"
   ],
   "pair": null
  },
  "exceptions": {
   "slots": [
    "DIP-06",
    "DIP-07"
   ],
   "pair": "variants"
  },
  "range": {
   "slots": [
    "NN-01"
   ],
   "pair": null
  },
  "network": {
   "slots": [
    "NN-02"
   ],
   "pair": null
  },
  "sum": {
   "slots": [
    "NN-03"
   ],
   "pair": null
  },
  "relu": {
   "slots": [
    "NN-03"
   ],
   "pair": null
  },
  "scores": {
   "slots": [
    "NN-03"
   ],
   "pair": null
  },
  "loss": {
   "slots": [
    "NN-04"
   ],
   "pair": null
  },
  "back": {
   "slots": [
    "NN-04"
   ],
   "pair": null
  },
  "step": {
   "slots": [
    "NN-04"
   ],
   "pair": null
  },
  "epochs": {
   "slots": [
    "NN-05"
   ],
   "pair": null
  },
  "turn": {
   "slots": [
    "NN-06"
   ],
   "pair": null
  },
  "request": {
   "slots": [
    "NLP-01"
   ],
   "pair": "contrast"
  },
  "parse": {
   "slots": [
    "NLP-01"
   ],
   "pair": "position"
  },
  "authors": {
   "slots": [
    "NLP-01"
   ],
   "pair": "turns"
  },
  "counts": {
   "slots": [
    "NLP-02"
   ],
   "pair": "attention"
  },
  "rarity": {
   "slots": [
    "NLP-02"
   ],
   "pair": "heads"
  },
  "product": {
   "slots": [
    "NLP-03"
   ],
   "pair": "feed"
  },
  "intent-score": {
   "slots": [
    "NLP-03"
   ],
   "pair": "predict"
  },
  "validation": {
   "slots": [
    "NLP-04"
   ],
   "pair": "update"
  },
  "matrix": {
   "slots": [
    "NLP-04"
   ],
   "pair": "assessment"
  },
  "refusal": {
   "slots": [
    "NLP-04"
   ],
   "pair": "contrast"
  },
  "tags": {
   "slots": [
    "NLP-05"
   ],
   "pair": null
  },
  "lookup": {
   "slots": [
    "NLP-05"
   ],
   "pair": null
  },
  "boundary": {
   "slots": [
    "NLP-06"
   ],
   "pair": "withhold"
  },
  "live-request": {
   "slots": [
    "NLP-06"
   ],
   "pair": "turns"
  },
  "permission": {
   "slots": [
    "NLP-06"
   ],
   "pair": "withhold"
  }
 },
 "facts": {
  "exposure": {
   "concept": "Image representation",
   "lecture": "DIP FULL Lec..pdf",
   "pages": "334, 372, 332",
   "experiment": "Case 12 · cloudy · (x, y) = (160, 90)",
   "observation": "Read row 90, column 160, in a 320 × 180 input. Each location contains three channel values.",
   "limitation": "20 sources × 15 variants for development and 40 × 15 for evaluation. Variants of the same photo share their source.",
   "locations": "inspect_image L600–689 | pixel_trace L480–512",
   "evidence": "DIP/cases/case-12.json",
   "question": "How many independent source photos contributed the 600 evaluated pairs?",
   "mechanism": "An image can be addressed by row and column. RGB stores three channel intensities at each location."
  },
  "planes": {
   "concept": "RGB Color Space",
   "lecture": "DIP FULL Lec..pdf",
   "pages": "372, 334",
   "experiment": "Case 12 · cloudy · (x, y) = (160, 90)",
   "observation": "Stored BGR [136, 164, 138] corresponds to RGB [138, 164, 136]. The middle channel is green in both orders.",
   "limitation": "Gains and offsets must follow the order of the array. Swapping the channel names changes the meaning.",
   "locations": "pixel_trace L480–512 | inspect_image L600–689",
   "evidence": "DIP/cases/case-12.json",
   "question": "If the display is RGB, which value should appear in its red channel?",
   "mechanism": "Each channel can take values from 0 to 255. Read the three values at the same location before comparing pixels."
  },
  "gain": {
   "concept": "Point operations",
   "lecture": "DIP FULL Lec..pdf",
   "pages": "349, 345, 347, 332",
   "experiment": "Case 12 · cloudy · (x, y) = (160, 90)",
   "observation": "Green gives 0.6 × 164 + 20 = 118.4. Clip to [0, 255] and convert to an unsigned byte, yielding 118.",
   "limitation": "The known water family determines this development preset. The image alone does not supply a predicted water label.",
   "locations": "adjust L63–73 | enhance L76–104 | stage_outputs L515–530",
   "evidence": "DIP/cases/case-12.json",
   "question": "For P = 1.5, L = −30 and an input of 250, what is the clipped output?",
   "mechanism": "Multiplicative Image Scaling multiplies each intensity by P. Additive Image Offset adds L. Saturation clips values outside the range."
  },
  "kernel": {
   "concept": "Spatial filters · smoothing",
   "lecture": "DIP FULL Lec..pdf",
   "pages": "433, 425, 432",
   "experiment": "Case 12 · cloudy · (x, y) = (160, 90)",
   "observation": "Green rows [117, 117, 115], [117, 118, 118], [111, 117, 119]. Multiply by [1,2,1], [2,4,2], [1,2,1] and divide the sum by 16. The output is 117.",
   "limitation": "This cloudy preset uses Gaussian smoothing. Blue and green use the mean. The centre weight is 4/16 versus 1/9.",
   "locations": "pixel_trace L480–512 | enhance L76–104",
   "evidence": "DIP/cases/case-12.json",
   "question": "How does a +4 change to only the central mapped value affect this weighted output?",
   "mechanism": "A mean filter gives all nine values the same weight. The 3 × 3 Gaussian kernel weights the centre four times as much as one corner."
  },
  "relief": {
   "concept": "MSE, PSNR and SSIM",
   "lecture": "DIP FULL Lec..pdf",
   "pages": "461, 433, 425",
   "experiment": "Case 12 · cloudy · (x, y) = (160, 90) · full image",
   "observation": "MSE 4669.85 → 372.96. PSNR 11.44 → 22.41 dB. SSIM 0.7249 → 0.9159. Compare each full frame against the same underwater reference.",
   "limitation": "The program averages MSE over the three channels. The library evaluates SSIM using its local window. Live images without a reference receive no paired score.",
   "locations": "quality L319–330 | stage_outputs L515–530 | inspect_image L600–689",
   "evidence": "DIP/cases/case-12.json",
   "question": "Which two arrays must have identical dimensions? What happens to PSNR when MSE is zero?",
   "mechanism": "Mean squared error averages squared differences from a reference. A smaller MSE gives a higher PSNR for the same intensity range. SSIM also uses contrast and structure."
  },
  "exceptions": {
   "concept": "Measuring quality",
   "lecture": "DIP FULL Lec..pdf",
   "pages": "461, 332, 421",
   "experiment": "600 paired variants · average the scores",
   "observation": "Mean PSNR 21.794 → 26.482 dB. Mean SSIM 0.7820 → 0.8790. PSNR went down on 96 cases and SSIM on 77. Blue case 0 fell from 29.96 to 27.40 dB.",
   "limitation": "The sets of failures overlap. Mean PSNR is the average of the individual dB values. The benchmark had been examined previously.",
   "locations": "quality L319–330 | locked_stages L533–597 | evaluate L359–429",
   "evidence": "DIP/stages.csv",
   "question": "Could another severity of this same photograph improve? Compare case 2 (22.38 → 28.21 dB).",
   "mechanism": "PSNR and SSIM use the reference image and can rank a pair differently."
  },
  "variants": {
   "concept": "Point and spatial comparisons",
   "lecture": "DIP FULL Lec..pdf",
   "pages": "345, 349, 421, 425, 432, 433, 461",
   "experiment": "600 variants · four passes",
   "observation": "Mean PSNR is 21.794, 26.221, 21.901, 26.482 dB in that order. For this set the point stage accounts for most of the average gain.",
   "limitation": "The selected combination does not win on every source. No training or new optimizer is involved.",
   "locations": "stage_outputs L515–530 | locked_stages L533–597 | quality L319–330",
   "evidence": "DIP/stages.csv",
   "question": "Does a larger mean improvement establish visibility under every water condition?",
   "mechanism": "Hold the paired references and preset constant. Compute each stage without fitting on the evaluated images."
  },
  "range": {
   "concept": "Input normalization",
   "lecture": "N.N. Full Lec..pdf",
   "pages": "1507, 998",
   "experiment": "UCI 5064 · held-out · front, left, right, back",
   "observation": "0.900, 0.692, 1.573, 1.375 m. Front gives (0.900 − 1.275165) / 0.612597 = -0.612418.",
   "limitation": "The lab normalizes image channels. Our four training-only sensor statistics are a project choice. No hidden-layer normalization.",
   "locations": "train L73–130 | predict L41–57 | trace_for L249–304",
   "evidence": "NN/sensor_readings_4.csv",
   "question": "What changes if the front reading equals its training mean?",
   "mechanism": "The lecture discusses data normalization. The supplied notebook uses a mean and a standard deviation for each input channel."
  },
  "network": {
   "concept": "Feedforward Neural Networks",
   "lecture": "N.N. Full Lec..pdf",
   "pages": "997, 998, 990, 1122, 1124, 1126, 1159",
   "experiment": "UCI 5064 · held-out · read array shapes",
   "observation": "4 × 12 + 12 + 12 × 4 + 4 = 112 learned entries. The two bias vectors contain 12 and 4 values.",
   "limitation": "One hidden layer was a candidate. A sensor label is a recorded action, not a command to the motors.",
   "locations": "forward L34–38 | trace_for L249–304",
   "evidence": "NN/results.json",
   "question": "Which 16 entries disappear if biases are removed?",
   "mechanism": "In a fully connected layer, each unit receives an input from every unit in the previous layer. A bias is added before the activation function."
  },
  "sum": {
   "concept": "Multi-layer notation",
   "lecture": "N.N. Full Lec..pdf",
   "pages": "998, 1002, 1122, 1124, 1126",
   "experiment": "UCI 5064 · held-out · units 1 and 2",
   "observation": "Four products plus one bias give -0.131641 and 2.176441.",
   "limitation": "The lecture uses column vectors. A row in the script multiplies a matrix with incoming weights in one column.",
   "locations": "trace_for L249–304 | forward L34–38",
   "evidence": "NN/results.json",
   "question": "Which dimension changes if a fifth input is added?",
   "mechanism": "A weighted sum and a bias form the input to the activation function. The bias is added once per unit."
  },
  "relu": {
   "concept": "ReLU",
   "lecture": "N.N. Full Lec..pdf",
   "pages": "1122, 998, 1124, 1126",
   "experiment": "UCI 5064 · held-out · apply the activation",
   "observation": "Unit 1 gives zero. Unit 2 passes 2.176441. The implementation gates the derivative with z > 0.",
   "limitation": "Zero activation for one example does not imply this unit is always inactive.",
   "locations": "forward L34–38 | trace_for L249–304 | train L73–130",
   "evidence": "NN/results.json",
   "question": "What happens to the gradient of unit 1 for this example?",
   "mechanism": "ReLU passes a positive value through and returns zero for a negative value. Its derivative is one on the positive side and zero on the negative side."
  },
  "scores": {
   "concept": "Softmax",
   "lecture": "N.N. Full Lec..pdf",
   "pages": "1041, 1124, 1126, 1159, 998, 1122",
   "experiment": "UCI 5064 · held-out · compare the largest outputs",
   "observation": "Forward 0.727767, sharp right 0.272011. The probabilities sum to 1.000000.",
   "limitation": "Subtracting the same maximum from every score preserves the ratios. These numbers do not measure collision risk.",
   "locations": "trace_for L249–304 | forward L34–38",
   "evidence": "NN/results.json",
   "question": "How can the highest probability correspond to an incorrect answer?",
   "mechanism": "Softmax divides each exponential by the sum of all class exponentials. The class probabilities add up to one."
  },
  "loss": {
   "concept": "Categorical cross-entropy",
   "lecture": "N.N. Full Lec..pdf",
   "pages": "1160, 1042, 1045",
   "experiment": "UCI 5064 · held-out · true class is sharp right",
   "observation": "−ln(0.272011) = 1.301914.",
   "limitation": "This is one row. Average loss and accuracy measure different things.",
   "locations": "trace_for L249–304 | metrics L61–69",
   "evidence": "NN/results.json",
   "question": "Which probability must enter the logarithm if the prediction is wrong?",
   "mechanism": "For one labelled example the loss is the negative natural logarithm of the probability assigned to the correct class."
  },
  "back": {
   "concept": "Backpropagation algorithm",
   "lecture": "N.N. Full Lec..pdf",
   "pages": "1342, 1340, 1122, 1014",
   "experiment": "UCI 5064 · held-out · derivative only",
   "observation": "Unit 2 error -4.010916 times the normalized front input gives dW1[0,1] = 2.456356. Unit 1 gives zero.",
   "limitation": "This held-out explanation never updates parameters. Use a training batch on the next page.",
   "locations": "trace_for L249–304 | train L73–130",
   "evidence": "NN/results.json",
   "question": "Why does the bias gradient omit multiplication by the incoming activation?",
   "mechanism": "Subtract the target from the output. Carry all output errors through their weights and multiply by the activation derivative. Each weight gradient also uses the activation entering it."
  },
  "step": {
   "concept": "SGD with Momentum",
   "lecture": "N.N. Full Lec..pdf",
   "pages": "1576, 1574, 1342, 1011",
   "experiment": "Isolated training replay · epoch 1 · batches 1 and 2 · W1[0,0]",
   "observation": "Batch 1 ends at -0.04912724, gradient -0.02018614. Batch 2 gradient -0.01692549 gives -0.04842538.",
   "limitation": "Project settings include 64 per batch and zero penalty in this run. The last batch contains 9 of 3,273 training rows.",
   "locations": "train L73–130",
   "evidence": "NN/main.py",
   "question": "Which earlier quantity do you need to reconstruct the second update?",
   "mechanism": "Multiply the previous velocity by the momentum coefficient, add the gradient and subtract the learning rate times the new velocity from the parameter."
  },
  "epochs": {
   "concept": "Model selection",
   "lecture": "N.N. Full Lec..pdf",
   "pages": "1629, 1492, 997, 1160, 1576",
   "experiment": "Read the four archived configurations",
   "observation": "Minimum validation loss 0.04254969, hidden width 12, rate 0.02, L2 = 0, epoch 98.",
   "limitation": "The historical comparison also exposes test scores. Use validation for selection and describe the benchmark as previously seen.",
   "locations": "train L73–130 | metrics L61–69 | forward L34–38",
   "evidence": "NN/results.json",
   "question": "Would a higher test score justify changing the selected epoch?",
   "mechanism": "A finite set of hyperparameters can be compared. Cross-entropy measures the loss. L2 regularization adds a penalty during training."
  },
  "turn": {
   "concept": "Classification",
   "lecture": "N.N. Full Lec..pdf",
   "pages": "997, 1122, 1126, 1606",
   "experiment": "Sum the test diagonal and locate record 5064",
   "observation": "411 + 148 + 405 + 107 = 1071/1,092 (98.08%). Two recorded sharp-right rows were predicted forward. Record 5064 is one.",
   "limitation": "Changing a sensor value creates an unlabelled counterfactual. This experiment does not validate the actual rover.",
   "locations": "heldout_trace L315–320 | predict L41–57 | trace_for L249–304 | one_centimetre L366–409",
   "evidence": "NN/results.json",
   "question": "Where in the matrix does the error go if the predicted and true labels are reversed?",
   "mechanism": "The class with the largest Softmax output is selected. A confusion matrix compares predictions with recorded classes."
  },
  "authors": {
   "concept": "Evaluation data",
   "lecture": "NLP Full Lec..pdf",
   "pages": "308, 101",
   "experiment": "commands.csv · authored inspection set",
   "observation": "129 English requests across navigate, enhance, nav_report, vision_report and reject. 75 fit the parameters, 20 guide selection and 34 are evaluated.",
   "limitation": "These authored, previously examined examples are limited evidence about new speakers. AI assistance is disclosed. Retain those limits with every score.",
   "locations": "commands L51–53 | audit_splits L817–868 | protocol L60–64",
   "evidence": "NLP/commands.csv",
   "question": "Why must a new request stay outside the recorded test denominator?",
   "mechanism": "Evaluation uses examples separate from fitting. A memorized training sentence cannot demonstrate performance on unseen language."
  },
  "parse": {
   "concept": "Word tokenization",
   "lecture": "NLP Full Lec..pdf",
   "pages": "62, 68, 295, 48, 49",
   "experiment": "Do not restore the image · test 120",
   "observation": "The five tokens include “not”. The classifier and the complete-pattern branch inspect the wording independently.",
   "limitation": "The inspection task accepts a bounded English input format. Ground turns have separate English and Arabic handling.",
   "locations": "token_input L67–76 | tokenize L79–80 | terms L82–85 | strict_mission L441–513",
   "evidence": "NLP/commands.csv",
   "question": "What information would be lost if “not” disappeared?",
   "mechanism": "Word tokenization separates a sentence into units. Stop word removal is a preprocessing option."
  },
  "position": {
   "concept": "Word embeddings and positional encoding",
   "lecture": "NLP Full Lec..pdf",
   "pages": "126, 127, 128, 129, 130, 156, 158, 160",
   "experiment": "Inspection · training row 0 · “Follow the wall”",
   "observation": "IDs 34, 91, 99. First coordinate of “follow” gives 0.105848 + (−0.141824) = −0.035976. Each of the three words has 96 coordinates.",
   "limitation": "The learned position table, 16-token limit, zero unknown slot and dimensions are implementation choices. We trained from scratch.",
   "locations": "transformer_rows L1078–1090 | fit_text_model L1129–1143 | _fit_batches L1146–1261 | _forward_text L1294–1334 | transformer_trace L1377–1383",
   "evidence": "NLP/steering/mission-encoder.json",
   "question": "What can change when the same word moves one position?",
   "mechanism": "Fetch one learned word vector at each position. Add the position vector coordinate by coordinate."
  },
  "attention": {
   "concept": "Self-Attention",
   "lecture": "NLP Full Lec..pdf",
   "pages": "143, 144, 145, 146, 147, 148, 149, 150, 151, 152",
   "experiment": "Inspection · training row 0 · “Follow the wall” · first query, first head",
   "observation": "Scores −0.023984, −0.320924 and 0.139934 give weights 0.342324, 0.254377 and 0.403298. The first weighted output coordinate is 0.078674.",
   "limitation": "The worked calculation on pp. 148–152 is unscaled. Page 154 separately labels a scaled variant. A token weight is not a class probability.",
   "locations": "fit_text_model L1129–1143 | _fit_batches L1146–1261 | _normalised_exp L1288–1291 | _forward_text L1294–1334",
   "evidence": "NLP/steering/mission-encoder.json",
   "question": "Which value vector has weight 0.403298? Why are there three weights?",
   "mechanism": "Each query is compared with every key in that head. Multiply the corresponding values by these normalized weights and sum them."
  },
  "heads": {
   "concept": "Multi-head attention",
   "lecture": "NLP Full Lec..pdf",
   "pages": "153, 157, 158, 160",
   "experiment": "Inspection · training row 0 · “Follow the wall”",
   "observation": "Four heads, each 24 coordinates wide. Per head there are three queries by three keys. Concatenation restores 96 entries per word.",
   "limitation": "Width and head count are project choices. The separate turns model uses two heads. Inspect each matrix separately.",
   "locations": "encoder_designs L1122–1126 | fit_text_model L1129–1143 | _fit_batches L1146–1261 | _forward_text L1294–1334",
   "evidence": "NLP/steering/mission-encoder.json",
   "question": "How many attention weights does the complete three-word example have across all four heads?",
   "mechanism": "Apply separate query, key and value projections to the input. Combine the head outputs in order."
  },
  "feed": {
   "concept": "Position-wise feed-forward network",
   "lecture": "NLP Full Lec..pdf",
   "pages": "157, 158, 160, 169",
   "experiment": "Inspection · training row 0 · “Follow the wall”",
   "observation": "96 → 128 → 96. The first intermediate coordinate −0.050662 becomes zero. The output of the second linear layer begins at 0.404448.",
   "limitation": "This is a compact one-block classifier. The first-word readout is a project choice. No text decoder or pretrained language model is used.",
   "locations": "fit_text_model L1129–1143 | _fit_batches L1146–1261 | _forward_text L1294–1334",
   "evidence": "NLP/steering/mission-encoder.json",
   "question": "Why can a first-word representation include information from “wall”?",
   "mechanism": "Use the same transformations for each word. The contextual representation for the first word goes to the output layer."
  },
  "predict": {
   "concept": "Encoder-only classification",
   "lecture": "NLP Full Lec..pdf",
   "pages": "149, 158, 160, 169",
   "experiment": "Inspection · training row 0 · “Follow the wall”",
   "observation": "The model proposes navigate with probability 0.983056. The independent complete request check agrees. The request names navigation as the target.",
   "limitation": "This is training row 0. A strong prediction does not authorize an action or establish test performance.",
   "locations": "_forward_text L1294–1334 | selected_text_model L1337–1364 | transformer_trace L1377–1383",
   "evidence": "NLP/steering/mission-encoder.json",
   "question": "Which SoftMax is over labels, and which is over words?",
   "mechanism": "Map the first contextual word to five class scores and normalize over labels."
  },
  "update": {
   "concept": "Cross-entropy loss and training",
   "lecture": "NLP Full Lec..pdf",
   "pages": "161, 212, 213",
   "experiment": "Inspection · rate 0.1 · epoch 108 · out.weight[0,0]",
   "observation": "0.08368948 − 0.1 × (−0.00145159) ≈ 0.08383464. Train loss 0.124760, 74/75 correct. Validation loss 0.876688, 16/20 correct.",
   "limitation": "The loss and validation workflow are lecture concepts. The schedule, 73,861 parameter entries and checkpoint are experiment choices. Two runs each have 300 measured updates.",
   "locations": "fit_text_model L1129–1143 | _fit_batches L1146–1261 | train_transformers L1264–1283",
   "evidence": "NLP/steering/mission-encoder.json",
   "question": "Why does the negative gradient increase this entry? Which rows are excluded from the gradient?",
   "mechanism": "Use gradients from the training loss only. Evaluate the updated parameters separately on the validation rows."
  },
  "assessment": {
   "concept": "Confusion matrix and F1",
   "lecture": "NLP Full Lec..pdf",
   "pages": "101, 102, 103, 104, 212, 213",
   "experiment": "Inspection · 34 previously examined held-out rows",
   "observation": "Transformer 25/34, macro F1 0.7336. BoW 28/34, TF-IDF 25/34, bigram TF-IDF 22/34, majority 6/34 and rules 34/34. The encoder recalled 3 of 10 rejects.",
   "limitation": "The simple fitted count baseline scored higher. Rules are a deterministic comparison on an authored set. No general superiority or unseen-speaker claim follows.",
   "locations": "metrics L120–140 | compare_transformers L1441–1500",
   "evidence": "NLP/steering/evaluation.json",
   "question": "How can two approaches have 25 correct labels but different macro F1?",
   "mechanism": "Select using validation loss before scoring. Macro F1 here is the arithmetic mean of the five class F1 values."
  },
  "contrast": {
   "concept": "Negation and the complete request",
   "lecture": "NLP Full Lec..pdf",
   "pages": "48, 49, 62, 101, 265, 266",
   "experiment": "Test rows 119 and 120",
   "observation": "119 “Follow the wall and turn left” → navigate 45.25%, expected reject. No request issued. 120 “Do not restore the image” → Transformer reject 89.33%, BoW enhance. Both are labelled reject.",
   "limitation": "These examples show two different outcomes. The rule is a project safeguard. No single attention value proves the reason for a prediction.",
   "locations": "strict_mission L441–513 | mission L570–636 | inspection_language L1506–1527",
   "evidence": "NLP/steering/evaluation.json",
   "question": "Why would counting the rule decision as a model hit inflate performance?",
   "mechanism": "An action needs agreement and known words. An invalid compound request is withheld. A correctly withheld mistake stays a classification error."
  },
  "turns": {
   "concept": "Command classification in two languages",
   "lecture": "NLP Full Lec..pdf",
   "pages": "48, 49, 62, 68, 148, 149, 150, 151, 152, 153, 157, 158, 169, 212, 213",
   "experiment": "turns.csv · 280 authored examples · 168 / 56 / 56",
   "observation": "Two heads, width 64, hidden width 96. Validation 48/56 at epoch 170. Test 39/56, macro F1 0.7130. BoW 51/56. Majority 16/56.",
   "limitation": "The turns set is an additional software experiment. Its accuracy cannot be merged with the inspection benchmark. No acoustic or real driving evaluation.",
   "locations": "turn_tokens L1051–1064 | text_units L1067–1075 | check_turn_splits L1093–1115 | encoder_designs L1122–1126 | fit_text_model L1129–1143 | _fit_batches L1146–1261 | ground_language L1434–1438",
   "evidence": "NLP/steering/evaluation.json",
   "question": "Why is comparing 39/56 to 25/34 as if these were the same test misleading?",
   "mechanism": "Use separate tokenization, vocabulary, embeddings, fitted weights and test data for this typed steering experiment."
  },
  "withhold": {
   "concept": "Review before simulation",
   "lecture": "NLP Full Lec..pdf",
   "pages": "48, 49, 62, 101",
   "experiment": "T161 training and T275 test",
   "observation": "“لف يمين” → right 98.54%. “لف يمين ووقف” → right 89.02%, expected reject. The second was withheld. Language review admitted 24/32 movement requests and withheld all 24 stop/refusal examples.",
   "limitation": "Distance checks are separate engineering constraints. One false-positive prediction remains a model error. All motor outputs are false.",
   "locations": "turn_guard L1414–1431 | ground_language L1434–1438",
   "evidence": "NLP/steering/evaluation.json",
   "question": "Can a high probability bypass the whole-request check?",
   "mechanism": "Check an explicit positive form independently. Stop, refusal, ambiguity, unknown words and conflicts withhold the suggestion. The simulation also checks distances and requires confirmation."
  },
  "request": {
   "concept": "An inspection order",
   "lecture": "NLP Full Lec..pdf",
   "pages": "48, 62, 265",
   "experiment": "Compare “Follow the wall” and “Do not follow the wall”",
   "observation": "The word model proposes navigation for both. The complete negated request is refused. Score and permission answer separate questions.",
   "limitation": "This comparison uses the original linear word model. State the model first.",
   "locations": "scientific_trace L909–928 | class_for L782–787 | mission L570–636",
   "evidence": "NLP/model.json",
   "question": "Why does keeping the word “not” not guarantee a correct decision?",
   "mechanism": "Regular expressions can match a complete request. A bag of words records occurrences."
  },
  "counts": {
   "concept": "Bag of Words",
   "lecture": "NLP Full Lec..pdf",
   "pages": "265, 266, 267, 62",
   "experiment": "Inspection · training row 0 · “Follow the wall”",
   "observation": "105 columns from the training data. Three words contribute one count each. The vector alone loses their order.",
   "limitation": "An unseen term has no fitted column. The bigram comparison fits its own vocabulary within each document.",
   "locations": "fit_words L88–90 | terms L82–85 | vectorise L93–111",
   "evidence": "NLP/model.json",
   "question": "Which counts change if you reverse the three words?",
   "mechanism": "Bag of Words uses vocabulary columns and word counts. It discards word order."
  },
  "rarity": {
   "concept": "TF-IDF",
   "lecture": "NLP Full Lec..pdf",
   "pages": "268, 269, 271, 272",
   "experiment": "Inspection · training row 0 · “Follow the wall”",
   "observation": "“follow” has count 1 and document frequency 4. (1/3) × log₁₀(75/4) = 0.424334.",
   "limitation": "Both vocabulary and document frequency use only the 75 training rows. Consecutive word pairs come from one document at a time.",
   "locations": "terms L82–85 | fit_words L88–90 | vectorise L93–111 | representation L114–117",
   "evidence": "NLP/model.json",
   "question": "What would the IDF be if all 75 documents contained this term?",
   "mechanism": "Term frequency divides the term count by the number of terms in this document. Inverse document frequency uses the log of the document count divided by the document frequency."
  },
  "product": {
   "concept": "Linear classification",
   "lecture": "NLP Full Lec..pdf",
   "pages": "158, 212, 243",
   "experiment": "Inspection · training row 0 · “Follow the wall”",
   "observation": "For navigate, “follow” contributes 1 × 1.097413 in BoW. TF-IDF uses a different fitted weight, 0.770612, on the value 0.424334.",
   "limitation": "A single signed contribution is not the complete score. Do not transport a fitted weight to another representation.",
   "locations": "language_features L238–240 | predict L212–230 | fit_classifier L143–182",
   "evidence": "NLP/model.json",
   "question": "Which other two words and constant remain?",
   "mechanism": "A classification output uses learned parameters to score the candidate labels. The NLP course covers the output layer and parameter updates in separate examples."
  },
  "intent-score": {
   "concept": "Softmax",
   "lecture": "NLP Full Lec..pdf",
   "pages": "149, 158, 243",
   "experiment": "Inspection · training row 0 · “Follow the wall”",
   "observation": "BoW gives navigate 0.711295, TF-IDF gives 0.323464 and the encoder gives 0.983056. These results come from three separate fits.",
   "limitation": "The training example cannot establish which model performs best.",
   "locations": "predict L212–230 | learned_intent L233–235 | class_for L782–787",
   "evidence": "NLP/model.json",
   "question": "Does the lower top probability necessarily imply a different top label?",
   "mechanism": "Softmax maps the output scores into probabilities that sum to one."
  },
  "validation": {
   "concept": "Model selection",
   "lecture": "NLP Full Lec..pdf",
   "pages": "212, 213, 308",
   "experiment": "Archived word comparisons · 180 updates apiece",
   "observation": "At the selected checkpoint BoW validation loss is 0.4714, TF-IDF 1.2640 and bigram TF-IDF 1.3488. BoW is the selected linear comparison.",
   "limitation": "Here training loss precedes the update and validation follows it. Encoder histories measure both after the update.",
   "locations": "course_lab L185–199 | fit_classifier L143–182 | saved L203–209",
   "evidence": "NLP/model.json",
   "question": "Why should curves recorded at different points of an update be labelled separately?",
   "mechanism": "Training computes a loss and updates model parameters. Validation loss can guide model selection."
  },
  "matrix": {
   "concept": "Confusion and F1",
   "lecture": "NLP Full Lec..pdf",
   "pages": "101, 102, 103, 104",
   "experiment": "34 inspection test rows",
   "observation": "Original BoW 28 correct with six errors. Transformer 25 correct with nine errors. The rule check cannot change either numerator.",
   "limitation": "A tiny authored benchmark makes broad claims about real language unjustified.",
   "locations": "evaluate L871–892 | metrics L120–140 | class_for L782–787",
   "evidence": "NLP/steering/evaluation.json",
   "question": "Can a rule reject an input after a classifier error? How do you score that row?",
   "mechanism": "The confusion matrix counts reference labels against predictions. Accuracy, precision, recall and F1 use different denominators."
  },
  "refusal": {
   "concept": "Error analysis",
   "lecture": "NLP Full Lec..pdf",
   "pages": "48, 62, 265, 266, 101",
   "experiment": "Original BoW test errors",
   "observation": "Rows 119, 120, 122, 125, 127 and 128 all required rejection. Transformer mistakes differ. In particular the encoder gets row 120 right.",
   "limitation": "These are the six word-model errors, not a list of all Transformer errors.",
   "locations": "evaluate L871–892 | strict_mission L441–513 | mission L570–636 | reasons L895–906",
   "evidence": "NLP/steering/evaluation.json",
   "question": "Show the input, expected label and each model on 120.",
   "mechanism": "A count representation loses word order. A full regular-expression match can restrict which request forms are supported."
  },
  "tags": {
   "concept": "Part-of-speech tagging",
   "lecture": "NLP Full Lec..pdf",
   "pages": "305, 307, 308, 309, 310, 311",
   "experiment": "HuRIC · hold out each release in turn",
   "observation": "656 sentences across seven releases. Correct tags out of 4,905 tokens are 1,329, 4,439 and 4,451 respectively.",
   "limitation": "POS tags are evaluated separately. They do not enter either trained encoder.",
   "locations": "huric_rows L690–712 | taggers L715–722 | pos_evaluation L725–760 | full_huric_pos_evaluation L763–764 | live_tags L773–779",
   "evidence": "NLP/results.json",
   "question": "Which tagger handles a word unseen by the unigram model?",
   "mechanism": "A Default Tagger assigns one tag. Unigram uses the word. Bigram uses the word and the preceding tag with backoff to Unigram and Default."
  },
  "lookup": {
   "concept": "Question answering",
   "lecture": "NLP Full Lec..pdf",
   "pages": "96, 97, 98, 99, 252, 254, 255",
   "experiment": "What is navigation accuracy?",
   "observation": "The matched record is nav_accuracy. A target and focus select stored passages. TF-IDF shows overlapping words for inspection.",
   "limitation": "This is bounded, read-only retrieval. No new navigation experiment is run and no independent ranking formula is claimed.",
   "locations": "evidence_documents L246–331 | _question L384–422 | _report L425–438 | retrieve L335–352",
   "evidence": "NLP/evidence.json",
   "question": "What would happen if the question asked about an unsupported domain?",
   "mechanism": "Question answering separates question analysis, passage retrieval and answer extraction."
  },
  "boundary": {
   "concept": "Requests outside the interface",
   "lecture": "NLP Full Lec..pdf",
   "pages": "48, 49, 62, 101",
   "experiment": "284 distinct out-of-scope HuRIC requests",
   "observation": "The earlier word classifier suggested navigate 62 times and enhance 10 times. The pattern boundary refused all 284.",
   "limitation": "These are separate challenge inputs. Do not report them as 284 extra successful Transformer test predictions.",
   "locations": "strict_mission L441–513 | mission L570–636 | challenge L790–814 | reasons L895–906",
   "evidence": "NLP/results.json",
   "question": "How many non-reject suggestions were withheld?",
   "mechanism": "Regular expressions describe patterns. The application chooses which complete patterns it will support."
  },
  "live-request": {
   "concept": "New inputs",
   "lecture": "NLP Full Lec..pdf",
   "pages": "62, 265, 101, 96",
   "experiment": "Use a known row to establish the interface before typing a fresh request",
   "observation": "The stored control “Follow the wall” yields navigate. A live example must be labelled live and inspected separately.",
   "limitation": "If text exactly matches a saved row, record its split. Never create a new measured accuracy from an unlabelled example.",
   "locations": "scientific_trace L909–928 | predict L212–230 | mission L570–636 | retrieve L335–352",
   "evidence": "NLP/commands.csv",
   "question": "Ask a peer for a new negation. Predict the rule response before running it.",
   "mechanism": "Tokenization, representation, classification and question analysis expose different intermediate results."
  },
  "permission": {
   "concept": "Human confirmation",
   "lecture": "NLP Full Lec..pdf",
   "pages": "48, 96, 101",
   "experiment": "Unchanged inspection request versus compound row 119",
   "observation": "The simple control produces a navigation suggestion. The compound command produces no request. No motor is enabled by either.",
   "limitation": "Confirmation, expiry and range review are engineering policies. They are not learned NLP methods or measures of physical safety.",
   "locations": "scientific_trace L909–928 | confirmed_request L639–651 | read_advisory_file L654–685 | mission L570–636",
   "evidence": "NLP/steering/evaluation.json",
   "question": "Which fields need rechecking when the user edits a request?",
   "mechanism": "Question answering returns information. Pattern matching checks the supported request form."
  }
 },
 "sources": {
  "DIP": "5118783708376a76bf90543b1576232a1ea271cd1f4dd9d7b31642b416faaa4d",
  "NN": "ab23821c12f0d09a16baab65d762311650ca8ddbd4630ddf1ea7065cdfe0696c",
  "NLP": "753150b8a67048204d6183511b6e2301169acef02694f0d98444957740b2fa8a"
 }
};
