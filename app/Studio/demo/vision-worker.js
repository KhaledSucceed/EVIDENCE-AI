"use strict";
// The saved networks take NHWC bytes. Both resize stages are intentional.
// Area sampling follows OpenCV's INTER_AREA convention for the 512 x 512 pass.
// No cropping, manual color normalization, thresholding or display overlays enter the model.
const SIDE = 512;
const plans = new Map();

function bins(size, grow) {
  const scale = size / SIDE;
  return Array.from({length: SIDE}, (_, i) => {
    const start = i * scale, end = (i + 1) * scale;
    const first = Math.floor(start);
    const weights = [];
    // OpenCV uses its linear emulation if either dimension is enlarged.
    if (grow) {
      const f = (i + 1) - (first + 1) / scale;
      const w = first === size - 1 || f <= 0 ? 0 : f - Math.floor(f);
      weights.push([first, 1 - w]);
      if (w > 0) weights.push([first + 1, w]);
    } else {
      for (let n = first; n < Math.ceil(end); n++) {
        const width = Math.min(end, n + 1) - Math.max(start, n);
        if (width > 1e-3) weights.push([n, Math.fround(width / scale)]);
      }
    }
    return weights;
  });
}

function plan(width, height) {
  const key = width + 'x' + height;
  if (!plans.has(key)) {
    if (plans.size > 3) plans.clear();
    const grow = width < SIDE || height < SIDE;
    plans.set(key, {x: bins(width, grow), y: bins(height, grow), grow});
  }
  return plans.get(key);
}

// Caller supplies one captured frame, never a canvas with the output painted on it.
function preprocess(rgba, width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 ||
      width * height > 12582912 || rgba.length !== width * height * 4) {
    throw new Error('Invalid input frame.');
  }
  const {x, y, grow} = plan(width, height);
  const pitch = SIDE * 3;
  const horizontal = new Float32Array(pitch);
  const row = new Float32Array(pitch);
  const down = new Uint8ClampedArray(SIDE * pitch);
  const halfUp = (width === SIDE * 2 && height === SIDE * 2) || grow;
  for (let j = 0; j < SIDE; j++) {
    row.fill(0);
    for (const [sy, wy] of y[j]) {
      const start = sy * width * 4;
      horizontal.fill(0);
      for (let i = 0; i < SIDE; i++) {
        const k = i * 3;
        for (const [sx, wx] of x[i]) {
          const at = start + sx * 4;
          horizontal[k]     += Math.fround(rgba[at] * wx);
          horizontal[k + 1] += Math.fround(rgba[at + 1] * wx);
          horizontal[k + 2] += Math.fround(rgba[at + 2] * wx);
        }
      }
      for (let c = 0; c < pitch; c++) row[c] += Math.fround(horizontal[c] * wy);
    }
    if (halfUp) {
      for (let c = 0; c < pitch; c++) down[j * pitch + c] = Math.round(row[c]);
    } else down.set(row, j * pitch);
  }
  // The second resize is always a 2 x 2 area average with integer rounding.
  const rgb = new Uint8Array(256 * 256 * 3);
  for (let k = 0, src = 0; src < down.length; src += 2 * pitch) {
    for (let i = src; i < src + pitch; i += 6) {
      for (let c = i; c < i + 3; c++) {
        rgb[k++] = (down[c] + down[c+3] + down[c+pitch] + down[c+pitch+3] + 2) >> 2;
      }
    }
  }
  return rgb;
}

let ort, session;
if (typeof self !== 'undefined') self.onmessage = async ({data}) => {
  try {
    if (data.type === 'load') {
      ort = await import(data.runtime);
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.proxy = false;
      ort.env.wasm.wasmBinary = data.wasm;
      session = await ort.InferenceSession.create(data.weights, {executionProviders: ['wasm']});
      if (session.inputNames.join() !== 'rgb' || session.outputNames.join() !== 'pipe') {
        throw new Error('Unexpected model signature.');
      }
      self.postMessage({type: 'ready'});
      return;
    }
    if (!session || data.type !== 'frame') throw new Error('Model is not ready.');
    const rgb = preprocess(data.rgba, data.width, data.height);
    const tensor = new ort.Tensor('uint8', rgb, [1, 256, 256, 3]);
    const start = performance.now();
    const {pipe} = await session.run({rgb: tensor});
    const latency = performance.now() - start;
    const scores = Float32Array.from(pipe.data);
    if (pipe.dims.join() !== '1,8,8' || !scores.every(v => Number.isFinite(v) && v >= 0 && v <= 1)) {
      throw new Error('Unexpected output. Expected 64 tile scores.');
    }
    pipe.dispose();
    tensor.dispose();
    self.postMessage({type: 'result', id: data.id, latency, scores, rgb}, [scores.buffer, rgb.buffer]);
  } catch (error) {
    self.postMessage({type: 'error', message: String(error.message || error)});
  }
};
