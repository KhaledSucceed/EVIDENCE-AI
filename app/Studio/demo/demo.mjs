// A single entry point works both on Pages and in the self-contained HTML export.
const $ = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));
const element = (tag, text, className = '') => {
  const n = document.createElement(tag);
  if (text != null) n.textContent = text;
  if (className) n.className = className;
  return n;
};
function fill(input) {
  input.style.setProperty('--fill', (input.valueAsNumber - Number(input.min)) /
    (Number(input.max) - Number(input.min)) * 100 + '%');
}
function status(id, label, state = '') {
  const item = $(id);
  item.className = ('status ' + state).trim();
  if (item.textContent !== label) item.textContent = label;
}
const decoder = new TextDecoder();
const embedded = new Map(all('script[data-asset]').map(n => [n.dataset.asset, n]));
// The standalone version has no journey page on disk.
if (!embedded.size) {
  const brand = document.querySelector('.brand');
  brand.href = './';
  brand.setAttribute('aria-label', 'Return to the EVIDENCE AI journey');
}
const urls = new Map();
const scene = 'app/Studio/dive/inside/scene/';
const art = scene + 'art/';
const runtime = 'app/Studio/vendor/onnxruntime/';
const models = 'hardware/training/rgb/models/';
function unpack(path) {
  const node = embedded.get(path);
  if (!node) throw Error('The offline file is incomplete.');
  const base64 = node.textContent;
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(base64);
  const out = new Uint8Array(Math.floor(base64.length * 3 / 4));
  let offset = 0;
  for (let i = 0; i < base64.length; i += 65536) {
    const block = atob(base64.slice(i, i + 65536));
    for (let j = 0; j < block.length; j++) out[offset++] = block.charCodeAt(j);
  }
  return out.subarray(0, offset);
}
async function bytes(path) {
  if (embedded.size) {
    const data = unpack(path);
    if (embedded.get(path).dataset.gzip === 'yes') {
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    return data;
  }
  const r = await fetch(path, {credentials:'omit', mode:'same-origin', signal:AbortSignal.timeout(90000)});
  if (!r.ok) throw Error('Missing resource ' + path);
  return new Uint8Array(await r.arrayBuffer());
}
function asset(path) {
  if (!embedded.size) return new URL(path, document.baseURI).href;
  if (!urls.has(path)) {
    const type = {jpg:'image/jpeg', png:'image/png', js:'text/javascript', mjs:'text/javascript', webp:'image/webp', mp4:'video/mp4'}[path.split('.').pop()];
    urls.set(path, URL.createObjectURL(new Blob([unpack(path)], {type})));
  }
  return urls.get(path);
}
const json = async path => JSON.parse(decoder.decode(await bytes(path)));
async function sha(data) {
  if (!crypto.subtle) return null;
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
}

let tab;
const problems = new Map();
function showProblem() {
  const item = problems.get(tab);
  $('notice').hidden = !item;
  if (!item) return;
  $('notice').querySelector('span').textContent = item.message;
  $('retry').textContent = item.label;
  $('retry').onclick = () => { clearProblem(tab); item.retry(); };
}
function problem(name, message, retry, label = 'Try again') {
  problems.set(name, {message, retry, label});
  showProblem();
}
function clearProblem(name) {
  problems.delete(name);
  showProblem();
}
function dialog(title, ...children) {
  pause();
  $('info').classList.remove('wide','has-reference');
  $('info-title').textContent = title;
  $('info-body').replaceChildren(...children);
  if (!$('info').open) $('info').showModal();
  $('info').scrollTop = 0;
  $('close').focus({preventScroll:true});
}
$('close').onclick = () => $('info').close();
$('guide').onclick = () => {
  dialog('Presenter guide', $('presenter').content.cloneNode(true));
  $('field-cue').hidden = !hasPhotos;
  $('start-tour').onclick = () => {
    $('info').close();
    $('toolbar').hidden = true;
    $('tour').hidden = false;
    if (tab === 'pipe') showStep();
    else location.hash = 'pipe';
  };
};
// The guide follows the same tabs and the same live inputs. Nothing advances
// on a timer, resets a file or changes an experiment behind the presenter's back.
const walkthrough = [
  {id:'pipe', name:'Pipe scan', time:'0–45 s', cue:'Try 0.90, reset, then try 80% haze. Which change starts a new run?'},
  {id:'navigation', name:'Navigation', time:'45–65 s', cue:'Move 1 cm closer. Can we grade the new prediction?'},
  {id:'language', name:'Language', time:'65–90 s', cue:'Move “not”, then try Contradiction. What should the operator clarify?'}
];
function endTour() {
  $('tour').hidden = true;
  $('toolbar').hidden = false;
  $('guide').focus({preventScroll:true});
}
function showStep() {
  if ($('tour').hidden) return;
  const i = walkthrough.findIndex(step => step.id === tab);
  const step = walkthrough[i], next = walkthrough[i+1];
  $('tour-step').replaceChildren((i+1) + ' / ' + walkthrough.length + ' · ' + step.name + ' ', element('span',step.time));
  $('tour-cue').textContent = step.cue;
  $('previous').disabled = !i;
  $('previous').onclick = () => { if (i) location.hash = walkthrough[i-1].id; };
  $('next').querySelector('span').textContent = next?.name || 'Finish';
  $('next').querySelector('use').setAttribute('href',next ? '#i-right' : '#i-check');
  $('next').onclick = () => {
    if (next) { location.hash = next.id; return; }
    endTour();
    dialog('One question to take away',
      element('h3','What evidence would you need before acting?'),
      element('p','A flag points to a tile to inspect. A changed turn needs a measured label. A conflicting request needs a human answer.'),
      element('p','The three models work independently. A person checks each result before acting.','aside'));
  };
  $('next').focus({preventScroll:true});
}
$('exit-tour').onclick = endTour;
$('method').onclick = () => {
  dialog('How it works', $('methods').content.cloneNode(true));
  $('credits').onclick = () => {
    dialog('Sources and licenses',
      element('h3', 'EVIDENCE AI · demonstration scenes'),
      element('p', 'The two illustrations and short clip come from the project. The uploaded file, if any, stays in this tab.'),
      element('h3', 'Pipe model · ConvNeXt Atto'),
      element('p', 'The team fine-tuned timm/convnext_atto.d2_in1k (ImageNet-1k, Apache 2.0) and exported the models to ONNX. Lpipe by EduardoLawson1 on Hugging Face supplied 714 training frames. The second model adds 184 SubPipeMini frames. Both datasets are CC BY 4.0 (creativecommons.org/licenses/by/4.0/).'),
      element('p', 'SubPipe, doi.org/10.5281/zenodo.12666132, is a public dataset of a submarine outfall pipeline, property of Oceanscan-MST. Oceanscan-MST acquired it with a Light Autonomous Underwater Vehicle during Challenge Camp 1 of the H2020 REMARO project.'),
      element('h3', 'Course models'),
      element('p', 'The wall-following classifier uses UCI sensor data. The team trained the language tagger on project instructions.'),
      element('h3', 'Included software and data'));
    if (hasPhotos) $('info-body').append(element('p',credit,'source'),element('p',citation,'source'));
    const docs = [
      ['ONNX Runtime Web 1.31.1 · MIT', runtime + 'LICENSE'],
      ['ONNX Runtime · third-party notices', runtime + 'ThirdPartyNotices.txt'],
      ['Pretrained weights · Apache 2.0', models + 'LICENSE-Apache-2.0'],
      ['UCI sensor data · attribution', 'app/NN/Attribution.txt'],
      ['DM Sans · OFL', 'app/Studio/fonts/DMSans-OFL.txt'],
      ['Instrument Serif · OFL', 'app/Studio/fonts/InstrumentSerif-OFL.txt']
    ];
    for (const [title, path] of docs) {
      const details = element('details'), pre = element('pre', 'Loading…');
      details.append(element('summary', title), pre);
      details.ontoggle = async () => {
        if (!details.open || pre.dataset.loaded) return;
        try {
          pre.textContent = decoder.decode(await bytes(path));
          pre.dataset.loaded = 'yes';
        } catch { pre.textContent = 'Unable to open ' + path + '. Reopen to retry.'; }
      };
      $('info-body').append(details);
    }
  };
};
$('fullscreen').hidden = !document.fullscreenEnabled;
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { $('fullscreen').hidden = true; }
};
document.onfullscreenchange = () => {
  const label = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  $('fullscreen').title = label;
  $('fullscreen').setAttribute('aria-label', label);
};

// Show the actual bytes returned from the worker, before painting any output.
// A reference annotation is optional. It is never sent to the inference worker.
const fieldFrames = {
  160: ['Pipe and inspection robot','Included in both training sets. Compare with the human annotation in See input.'],
  434: ['Reef close-up','Excluded from training. See which textures the model flags.'],
  449: ['Open water and reef','Excluded from training. Will the model flag any tiles?']
};
const fieldPath = id => 'Lpipe/img_' + id + '.jpg';
const hasPhotos = embedded.has(fieldPath(160));
const credit = 'Lpipe dataset · EduardoLawson1 · CC BY 4.0 · unmodified source files. ' +
  'huggingface.co/datasets/EduardoLawson1/Lpipe/tree/e099d1ac29efe35e63459b8131b068c3903717fd/dutos · ' +
  'creativecommons.org/licenses/by/4.0/';
const citation = 'Related publication · E. L. Silva, T. T. Schein, S. L. Briao, G. L. Anastacio, F. G. Oliveira and P. L. J. Drews-Jr. ' +
  'DualMatch: A Dual EMA Teacher for Underwater Semi-Supervised Pipeline Segmentation.';
const defaultNote = $('vision-note').cloneNode(true);
function setupPhotos() {
  if (!hasPhotos) return;
  $('photos').hidden = false;
  $('photos').parentElement.classList.add('with-photos');
  $('photo-thumb').style.backgroundImage = 'url("' + asset(fieldPath(160)) + '")';
  $('photos').onclick = () => {
    const list = element('div',null,'photos');
    for (const [id,[title,note]] of Object.entries(fieldFrames)) {
      const item = element('button'), img = new Image(), content = element('span');
      img.src = asset(fieldPath(id));
      img.alt = '';
      content.append(element('strong',id+' · '+title),element('small',note));
      item.append(img,content);
      item.onclick = () => { $('info').close(); choose(id); };
      list.append(item);
    }
    dialog('Choose a real frame',element('p','All three are Lpipe photographs. Frames 434 and 449 have mismatched mask dimensions. We use them for visual review only.'),
      list,element('p',credit,'source'),element('p',citation,'source'));
  };
}
function modelInput() {
  if (!last) return;
  pause();
  const preview = element('div',null,'raw-input');
  const left = element('section'), right = element('section');
  const canvas = element('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(256,256);
  for (let i=0,j=0; i<last.rgb.length; i+=3,j+=4) {
    image.data[j]=last.rgb[i];
    image.data[j+1]=last.rgb[i+1];
    image.data[j+2]=last.rgb[i+2];
    image.data[j+3]=255;
  }
  ctx.putImageData(image,0,0);
  canvas.setAttribute('aria-label','Exact 256 by 256 RGB tensor input, without flags');
  left.append(element('h3','Input · 256 × 256 RGB'),canvas,element('p','One frame · '+last.haze+'% added haze'));
  const scores = element('div',null,'score-grid');
  last.scores.forEach((s,i) => {
    const cell = element('span',s.toFixed(2));
    if (s >= cutoff()) cell.classList.add('flag');
    if (i === focused) cell.classList.add('picked');
    cell.title = tileName(i) + ' · ' + s;
    cell.setAttribute('aria-label',cell.title);
    scores.append(cell);
  });
  right.append(element('h3','Output · 8 × 8 scores'),scores,element('p','Gold marks scores ≥ ' + cutoff().toFixed(2) +
    '. Numbers are rounded for display. The decision uses full precision.'));
  preview.append(left,right);
  const children = [preview,element('p','The model receives these RGB values. The input fills a square, and the output grid maps back to the original frame. A high score only suggests that pipe may be visible.')];
  if (active.kind === '160') {
    const ref = element('section',null,'reference'), img = new Image();
    img.src = asset('Lpipe/mask_160.png');
    img.alt = 'The human annotation marks the pipe in green across the bottom of the image and the robot in purple.';
    ref.append(element('h3','Human mask · Lpipe 160'),img,
      element('p','Green marks pipe. Purple marks the robot. Both models trained on this frame.'));
    preview.append(ref);
    children.push(element('p','This original mask is for comparison only. The model does not receive it during inference.'),element('p',credit,'source'));
  }
  dialog('From pixels to scores', ...children);
  $('info').classList.add('wide');
  $('info').classList.toggle('has-reference',active.kind === '160');
}
$('inspect').onclick = modelInput;

// Vision. An immutable displayed frame and one pending capture keep results aligned
// when decoding a video, pausing, switching models, seeking or dragging a slider.
const frame = $('frame'), overlay = $('overlay');
frame.width = overlay.width = 1600;
frame.height = overlay.height = 900;
const base = frame.getContext('2d', {alpha:false});
const grid = overlay.getContext('2d');
const sampled = element('canvas');
const input = sampled.getContext('2d', {willReadFrequently:true, alpha:false});
const thumbPaths = {pipe:art + 'seam.webp', rover:art + 'rover.webp'};
const cutoff = () => $('threshold').valueAsNumber / 100;
const fog = () => $('haze').valueAsNumber;
let active, player, last, pending, ready = false, dirty = false, playing = false;
let worker, digest, workerEpoch = 0, mediaEpoch = 0, revision = 0, serial = 0;
let focused = null, flagsVisible = true, loading = false, seekPending = false;
let spare = element('canvas');
let timeout;
function fit(source) {
  const scale = Math.min(frame.width / source.width, frame.height / source.height);
  const w = source.width * scale, h = source.height * scale;
  return {x:(frame.width-w)/2, y:(frame.height-h)/2, w, h};
}
function paint(source) {
  const {x,y,w,h} = fit(source);
  base.fillStyle = '#030d12';
  base.fillRect(0,0,frame.width,frame.height);
  base.drawImage(source,x,y,w,h);
  $('splash').hidden = true;
}
function compose(capture, haze) {
  const {width:w,height:h} = capture;
  if (sampled.width !== w || sampled.height !== h) {
    sampled.width = w;
    sampled.height = h;
  }
  input.drawImage(capture,0,0);
  if (haze) {
    input.fillStyle = 'rgba(120,177,177,' + (haze / 100) + ')';
    input.fillRect(0,0,w,h);
  }
}
function outline() {
  grid.clearRect(0,0,overlay.width,overlay.height);
  if (!last || !flagsVisible) return;
  const {x,y,w,h} = fit(last.raw);
  const dx = w/8, dy = h/8;
  const scale = Math.max(1, overlay.width / Math.max(1, overlay.clientWidth));
  for (let i = 0; i < 64; i++) {
    const left = x + (i%8)*dx, top = y + Math.floor(i/8)*dy;
    const flagged = last.scores[i] >= cutoff();
    if (flagged) {
      grid.fillStyle = 'rgba(255,186,79,' + (0.095 + last.scores[i]*.15) + ')';
      grid.fillRect(left,top,dx,dy);
    }
    grid.lineWidth = flagged ? 1.1*scale : .65*scale;
    grid.strokeStyle = flagged ? '#ffda90e0' : '#c7edf94d';
    grid.strokeRect(left,top,dx,dy);
  }
  if (focused == null) return;
  const left = x + focused%8*dx, top = y + Math.floor(focused/8)*dy;
  grid.lineWidth = scale*4.2;
  grid.strokeStyle = '#062626b0';
  grid.strokeRect(left+2*scale,top+2*scale,dx-4*scale,dy-4*scale);
  grid.lineWidth = scale*2.4;
  grid.strokeStyle = '#baffed';
  grid.strokeRect(left+2*scale,top+2*scale,dx-4*scale,dy-4*scale);
}
const tileName = i => String.fromCharCode(65 + Math.floor(i/8)) + (i%8+1);
function readScores() {
  const n = last ? last.scores.filter(v => v >= cutoff()).length : 0;
  $('count').textContent = last ? n : '—';
  $('compact-count').textContent = last ? 'Run ' + last.id + ' · ' + n + '/64 flagged' : '';
  $('run').textContent = last ? 'Run ' + last.id + ' · ' : '';
  $('fraction').style.width = n / 64 * 100 + '%';
  $('latency').textContent = last ? Math.round(last.latency) + ' ms' : '— ms';
  $('inspect').disabled = $('export').disabled = !last || !ready || loading;
  $('instant').hidden = !last || !flagsVisible || focused == null;
  $('tile-state').classList.remove('warm');
  if (last && focused != null) {
    const score = last.scores[focused], flagged = score >= cutoff();
    const rounded = score.toFixed(4);
    const precise = (Number(rounded) >= cutoff()) === flagged ? rounded : String(score);
    $('instant').textContent = tileName(focused) + ' · ' + precise;
    $('instant').classList.toggle('bottom',focused < 16);
    $('tile-name').textContent = 'Tile ' + tileName(focused);
    $('tile-state').textContent = flagged ? 'Flagged' : 'Below threshold';
    $('tile-state').classList.toggle('warm', flagged);
    $('tile-score').textContent = precise + (flagged ? ' ≥ ' : ' < ') + cutoff().toFixed(2);
    $('tile-note').textContent = flagsVisible ? 'Choose another tile to compare scores.' : 'Show flags to see the selected tile.';
  } else {
    $('tile-name').textContent = 'Selected tile';
    $('tile-state').textContent = 'Pending';
    $('tile-score').textContent = 'Awaiting scores';
    $('tile-note').textContent = 'Pick a tile on the image to see its score.';
  }
  outline();
}
function setFlags(on) {
  flagsVisible = on;
  $('overlay-toggle').setAttribute('aria-pressed', String(on));
  $('overlay-toggle').querySelector('span').textContent = on ? 'Hide flags' : 'Show flags';
  readScores();
}
function pick(i) {
  if (!last || loading) return;
  pause();
  focused = i;
  setFlags(true);
}
$('stage').onclick = event => {
  if (!last) return;
  const rect = frame.getBoundingClientRect(), {x,y,w,h} = fit(last.raw);
  const col = Math.floor(((event.clientX - rect.left) / rect.width * frame.width - x) / w * 8);
  const row = Math.floor(((event.clientY - rect.top) / rect.height * frame.height - y) / h * 8);
  if (col >= 0 && row >= 0 && col < 8 && row < 8) pick(row*8 + col);
};
$('stage').onkeydown = event => {
  const k = event.key;
  if (!last || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)) return;
  event.preventDefault();
  const row = Math.floor(focused/8), col = focused%8;
  const clamp = x => Math.max(0,Math.min(7,x));
  pick(8*clamp(row+(k==='ArrowDown')-(k==='ArrowUp')) + clamp(col+(k==='ArrowRight')-(k==='ArrowLeft')));
};
$('overlay-toggle').onclick = () => setFlags(!flagsVisible);
window.addEventListener('resize', outline);
function threshold() {
  // Hold the displayed frame still so a cutoff comparison uses one score grid.
  pause();
  fill($('threshold'));
  $('cutoff').textContent = cutoff().toFixed(2);
  readScores();
}
$('threshold').oninput = threshold;
$('default').onclick = () => { $('threshold').value = 68; threshold(); };
$('high').onclick = () => { $('threshold').value = 90; threshold(); };
$('haze').oninput = () => {
  pause();
  fill($('haze'));
  $('fog').textContent = fog() + '%';
  rerun();
};
$('clear').onclick = () => { $('haze').value = 0; $('haze').oninput(); };
$('mist').onclick = () => { $('haze').value = 80; $('haze').oninput(); };
function watch(epoch) {
  clearTimeout(timeout);
  timeout = setTimeout(() => failed(epoch), 90000);
}
function failed(epoch) {
  if (workerEpoch !== epoch) return;
  clearTimeout(timeout);
  workerEpoch++;
  worker?.terminate();
  worker = pending = last = null;
  ready = false;
  $('play').disabled = true;
  pause();
  readScores();
  status('vision-status','Model unavailable','is-error');
  const reason = location.protocol === 'file:' && !embedded.size
    ? 'Open the standalone export, or serve this checkout over HTTP.'
    : 'Could not run the pipe model. Use a recent Chrome or Edge with WebAssembly, or try Navigation and Language.';
  problem('pipe', reason, loadModel);
}
async function loadModel() {
  const epoch = ++workerEpoch;
  clearProblem('pipe');
  pause();
  worker?.terminate();
  worker = pending = last = null;
  ready = false;
  $('play').disabled = true;
  readScores();
  status('vision-status',embedded.size ? 'Opening model…' : 'Loading model · 28 MB');
  const name = $('model').value, file = name + '.onnx';
  watch(epoch);
  try {
    const [meta, weights, wasm] = await Promise.all([
      json(models + name + '.json'), bytes(models + file), bytes(runtime + 'ort-wasm-simd-threaded.wasm')
    ]);
    const actual = await sha(weights);
    if (epoch !== workerEpoch) return;
    if (meta.threshold !== .68 || !meta.sha256[file] || (actual && actual !== meta.sha256[file])) {
      throw Error('Unexpected weights or model settings.');
    }
    digest = actual;
    status('vision-status','Starting runtime…');
    // Classic workers can load a blob URL even when this document has an opaque origin.
    worker = new Worker(asset('app/Studio/demo/vision-worker.js'));
    worker.onmessage = ({data}) => {
      if (epoch !== workerEpoch) return;
      clearTimeout(timeout);
      if (data.type === 'ready') {
        ready = true;
        $('play').disabled = loading;
        rerun();
      } else if (data.type === 'result' && pending && data.id === pending.id) {
        const job = pending;
        pending = null;
        if (job.revision === revision && !loading) {
          if (active.raw !== job.raw) {
            spare = active.raw;
            active.raw = job.raw;
            active.time = job.time;
          }
          last = {...job, ...data};
          paint(sampled);
          if (focused == null) {
            // Initially select the highest scoring tile. Keep it fixed for comparisons.
            focused = data.scores.indexOf(Math.max(...data.scores));
          }
          if (player) {
            $('clock').textContent = job.time.toFixed(2) + ' s';
            $('timeline').value = job.time;
            fill($('timeline'));
          }
          readScores();
          status('vision-status', playing ? 'Live video inference' : 'Model ran locally','is-ready');
        }
        if (dirty || playing) requestAnimationFrame(run);
      } else failed(epoch);
    };
    worker.onerror = worker.onmessageerror = () => failed(epoch);
    worker.postMessage({type:'load', runtime:asset(runtime + 'ort.wasm.bundle.min.mjs'), weights, wasm},
      [weights.buffer, wasm.buffer]);
  } catch { failed(epoch); }
}
$('model').onchange = loadModel;

function capture(media, canvas) {
  const w = media.videoWidth || media.naturalWidth, h = media.videoHeight || media.naturalHeight;
  if (!w || !h) throw Error('Empty frame.');
  const scale = Math.min(1,2560/Math.max(w,h));
  const width = Math.max(1, Math.round(w*scale)), height = Math.max(1, Math.round(h*scale));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const ctx = canvas.getContext('2d', {alpha:false});
  ctx.fillStyle = '#000';
  ctx.fillRect(0,0,width,height);
  ctx.drawImage(media,0,0,width,height);
  return canvas;
}
function rerun() {
  revision++;
  dirty = true;
  last = null;
  readScores();
  if (ready) status('vision-status',loading ? 'Opening frame…' : 'Running model…');
  requestAnimationFrame(run);
}
function run() {
  if (!ready || !active || pending || loading || seekPending || !(dirty || playing)) return;
  // A browser may report playback while the decoder is stuck. Never keep
  // running inference on the same timestamp and calling that live video.
  if (playing && (player.readyState < 2 || player.seeking || (!dirty && player.currentTime === active.time))) {
    active.waitingSince ??= performance.now();
    if (performance.now() - active.waitingSince > 4000) {
      pause();
      problem('pipe','Video stalled. Press Play to retry or choose another file.',play,'Play');
    } else requestAnimationFrame(run);
    return;
  }
  active.waitingSince = null;
  try {
    const raw = playing ? capture(player, spare) : active.raw;
    const time = playing ? player.currentTime : active.time;
    compose(raw,fog());
    if (!last) paint(sampled);
    const {width,height} = raw;
    const rgba = input.getImageData(0,0,width,height).data;
    pending = {id:++serial, revision, raw, time, haze:fog()};
    dirty = false;
    watch(workerEpoch);
    worker.postMessage({type:'frame', id:pending.id, width, height, rgba}, [rgba.buffer]);
  } catch { failed(workerEpoch); }
}
function playLabel() {
  $('play').querySelector('use').setAttribute('href',playing ? '#i-pause' : '#i-play');
  $('play').querySelector('span').textContent = playing ? 'Pause' : player ? 'Play' : 'Play clip';
}
function pause() {
  if (player) player.pause();
  if (!playing) return;
  playing = false;
  active.waitingSince = null;
  if (last) {
    revision++; // Drop the outstanding video job. The audience keeps the displayed frame.
    status('vision-status','Frame paused','is-ready');
  }
  playLabel();
}
async function play() {
  if (playing || !player || tab !== 'pipe' || $('info').open || document.hidden) return;
  const video = player;
  try {
    playing = true;
    playLabel();
    clearProblem('pipe');
    // On short screens the controls can remain visible below an offscreen
    // decoder. WebKit can resolve play() without advancing that video.
    frame.scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'});
    await video.play();
    if (video !== player || !playing) return;
    status('vision-status','Sampling video…');
    requestAnimationFrame(run);
  } catch {
    if (video !== player || !playing) return;
    pause();
    problem('pipe','Playback was blocked. Press Play or try another clip.',play,'Play');
  }
}
function release(source) {
  if (!source) return;
  if (source.video) {
    source.video.onseeked = source.video.onerror = source.video.onpause = null;
    source.video.pause();
    source.video.removeAttribute('src');
    source.video.load();
    source.video.remove();
  }
  if (source.localURL) URL.revokeObjectURL(source.localURL);
}
function decode(media, url) {
  return new Promise((resolve,reject) => {
    const timer = setTimeout(() => finish(false), 45000);
    function finish(ok) {
      clearTimeout(timer);
      media.onerror = media.onload = media.onloadeddata = null;
      if (ok) resolve();
      else reject(Error('Cannot decode media.'));
    }
    media.onerror = () => finish(false);
    if (media instanceof HTMLVideoElement) media.onloadeddata = () => finish(true);
    else media.onload = () => finish(true);
    media.src = url;
  });
}
function fileProblem() {
  problem('pipe','This file could not be read. Try a JPEG, PNG, WebP or a browser-supported MP4 or WebM.',
    () => $('file').click(),'Choose file');
}
async function choose(kind, file = null) {
  const epoch = ++mediaEpoch;
  const isVideo = kind === 'clip' || file?.type.startsWith('video/');
  pause();
  revision++;
  loading = true;
  $('play').disabled = $('inspect').disabled = $('export').disabled = true;
  $('splash').textContent = 'Opening ' + (isVideo ? 'video' : 'image') + '…';
  $('splash').hidden = false;
  if (ready) clearProblem('pipe');
  const next = {kind, time:0};
  try {
    if (file && !/^(image\/(png|jpeg|webp)|video\/(mp4|quicktime|webm))$/.test(file.type)) throw Error();
    if (file) next.localURL = URL.createObjectURL(file);
    const media = isVideo ? element('video') : new Image();
    if (isVideo) {
      next.video = media;
      media.playsInline = media.muted = media.loop = true;
      media.preload = 'auto';
    }
    const path = isVideo ? 'app/Studio/demo/descent-540p.mp4' : thumbPaths[kind] || fieldPath(kind);
    // A small local server may not implement byte ranges. A complete clip
    // keeps the seek bar accurate on that server and in the offline export.
    if (kind === 'clip' && !embedded.size && !urls.has(path)) {
      const content = await bytes(path);
      if (epoch !== mediaEpoch) return release(next);
      urls.set(path,URL.createObjectURL(new Blob([content],{type:'video/mp4'})));
    }
    if (isVideo) {
      // WebKit needs a rendered video before playback starts. Place the decoder
      // behind the opaque canvas so only a scored frame reaches the audience.
      media.setAttribute('aria-hidden','true');
      media.tabIndex = -1;
      frame.before(media);
    }
    await decode(media, next.localURL || urls.get(path) || asset(path));
    if (epoch !== mediaEpoch) return release(next);
    if (isVideo && (!Number.isFinite(media.duration) || media.duration <= 0)) throw Error();
    next.raw = capture(media,element('canvas'));
    next.time = isVideo ? media.currentTime : 0;
  } catch {
    release(next);
    if (epoch !== mediaEpoch) return;
    loading = false;
    $('play').disabled = !ready;
    $('splash').hidden = !!active;
    $('splash').textContent = 'Choose an image to start.';
    if (file) fileProblem();
    else problem('pipe','Unable to open this scene. Choose another sample or open a local file.',() => choose(kind));
    if (active && !last) rerun();
    else readScores();
    return;
  }
  release(active);
  active = next;
  player = next.video;
  seekPending = loading = false;
  focused = null;
  $('play').disabled = !ready;
  $('video-controls').hidden = $('clock').hidden = !player;
  const photo = Object.hasOwn(fieldFrames,kind);
  $('photos').setAttribute('aria-pressed',String(photo));
  $('vision-note').replaceChildren(...defaultNote.cloneNode(true).childNodes);
  if (photo) {
    const note = kind === '160' ? 'Both models trained on this frame. Use See input to compare the pipe with its human annotation.' :
      'This frame was excluded because its mask dimensions differ. Review the flags visually. No accuracy is measured here.';
    $('vision-note').replaceChildren(element('b','Lpipe '+kind+' · '),note);
  }
  $('scene-label').textContent = photo ? 'Lpipe '+kind+(kind==='160' ? ' · training frame' : ' · excluded frame') : ({pipe:'Pipe · illustration',rover:'Rover · illustration',
    clip:'Descent · illustration',local:isVideo ? 'Local video' : 'Local image'})[kind];
  for (const button of all('[data-sample]')) button.setAttribute('aria-pressed',String(button.dataset.sample === kind));
  $('open').setAttribute('aria-pressed',String(!!file));
  if (player) {
    player.onpause = () => {
      if (player === next.video && player.paused && playing) pause();
    };
    $('timeline').max = player.duration;
    $('timeline').value = 0;
    fill($('timeline'));
    $('duration').textContent = player.duration.toFixed(2) + ' s';
    $('clock').textContent = '0.00 s';
    player.onseeked = () => {
      if (!seekPending || player !== next.video || player.seeking) return;
      seekPending = false;
      try {
        active.raw = capture(player, element('canvas'));
        active.time = player.currentTime;
        rerun();
      } catch { fileProblem(); }
    };
    player.onerror = () => { pause(); fileProblem(); };
  }
  playLabel();
  compose(next.raw,fog());
  paint(sampled);
  rerun();
  if (player && ready && kind === 'clip') play();
}
$('timeline').oninput = () => {
  if (!player || loading) return;
  pause();
  seekPending = true;
  fill($('timeline'));
  rerun();
  player.currentTime = $('timeline').valueAsNumber;
};
$('play').onclick = () => {
  if (playing) pause();
  else if (player) play();
  else choose('clip');
};
for (const button of all('[data-sample]')) button.onclick = () => choose(button.dataset.sample);
$('open').onclick = () => { pause(); $('file').click(); };
$('file').onchange = () => {
  const file = $('file').files[0];
  $('file').value = '';
  if (file) choose('local',file);
};
document.onvisibilitychange = () => { if (document.hidden) pause(); };
$('export').onclick = async () => {
  if (!last) return;
  pause();
  const job = last, threshold = cutoff(), scores = Array.from(job.scores);
  const record = {
    run_id:job.id,
    model:$('model').value + '.onnx', model_sha256:digest, runtime:'onnxruntime-web 1.31.1 / wasm',
    source:active.kind === 'local' ? (player ? 'local video' : 'local image') : Object.hasOwn(fieldFrames,active.kind) ? 'Lpipe '+active.kind : active.kind + ' illustration',
    video_seconds:player ? job.time : null, haze_percent:job.haze,
    input_shape:[1,256,256,3], input_type:'uint8 RGB', score_layout:'Row-major from top left, A1 to H8',
    scores:Array.from({length:8}, (_,r) => scores.slice(r*8,r*8+8)), threshold,
    flags:scores.flatMap((v,i) => v >= threshold ? [tileName(i)] : []),
    selected:tileName(focused), inference_ms:job.latency, input_sha256:await sha(job.rgb)
  };
  const link = element('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(record,null,2)+'\n'],{type:'application/json'}));
  link.download = 'evidence-pipe-scores.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),30000);
};

// Reuse the project's independent course-model computations without changing the
// assessed pages, the stored example or the trained parameters.
const titles = {'Move-Forward':'Move forward', 'Slight-Right-Turn':'Slight right',
  'Sharp-Right-Turn':'Sharp right', 'Slight-Left-Turn':'Slight left'};
const degrees = {'Move-Forward':0, 'Slight-Right-Turn':35, 'Sharp-Right-Turn':80, 'Slight-Left-Turn':-35};
// Browsers can cache a rejected module import for the entire document. Share
// successful imports and give only a failed network load a fresh URL on retry.
let courseModule, importFailures = 0;
function courseInference() {
  if (!courseModule) {
    const url = new URL(asset(scene + 'browser-inference.mjs'));
    if (importFailures && !embedded.size) url.searchParams.set('retry', importFailures);
    courseModule = import(url.href).catch(error => {
      courseModule = null;
      importFailures++;
      throw error;
    });
  }
  return courseModule;
}
async function navigation() {
  status('nav-status','Loading weights…');
  $('glance-turn').textContent = 'Waiting for weights…';
  const [{sensorReference}, record] = await Promise.all([
    courseInference(), json('app/NN/record-5064.json')
  ]);
  let trace;
  const bars = record.classes.map(c => {
    const row = element('div'), pair = element('div',null,'pair'), track = element('div',null,'track');
    pair.append(element('span',titles[c]),element('output'));
    track.append(element('i'));
    row.append(pair,track);
    return row;
  });
  $('bars').replaceChildren(...bars);
  function update() {
    const raw = sliders.map(input => {
      fill(input);
      const cm = input.valueAsNumber;
      input.setAttribute('aria-valuetext',cm.toFixed(1) + ' centimetres');
      input.nextSibling.querySelector('output').textContent = cm.toFixed(1) + ' cm';
      return Math.round(cm*10)/1000;
    });
    const original = raw.every((v,i) => v === record.raw[i]);
    trace = original ? sensorReference(record,raw,record.record_index,record.actual) : sensorReference(record,raw);
    $('turn').textContent = titles[trace.predicted];
    $('move-dir').style.transform = 'rotate(' + degrees[trace.predicted] + 'deg)';
    trace.probabilities.forEach((p,i) => {
      const percent = 100*p;
      bars[i].querySelector('output').textContent = percent < .05 ? '< 0.1%' : percent.toFixed(1) + '%';
      bars[i].querySelector('i').style.width = percent + '%';
      bars[i].classList.toggle('high',trace.classes[i] === trace.predicted);
    });
    $('record-type').textContent = original ? 'UCI · row 5064' : 'Edited readings';
    const confidence = bars[trace.classes.indexOf(trace.predicted)].querySelector('output').textContent;
    $('glance-turn').textContent = titles[trace.predicted] + ' · ' + confidence;
    $('glance-label').textContent = original ? 'Recorded turn was ' + titles[record.actual].toLowerCase() + '.' :
      'No label for this input.';
    $('known-label').replaceChildren(original ? element('strong','Recorded turn was ' + titles[record.actual].toLowerCase() + '. ') :
      element('strong','No label for this input. '), original ? 'The model got this one wrong.' :
      'This is a new prediction. We cannot score it without a measured turn.');
    $('cm').disabled = raw[0] <= .01;
    status('nav-status','Network ran locally','is-ready');
  }
  const sliders = record.axis_order.map((name,i) => {
    const row = element('div',null,'sensor'), label = element('label',name), slide = element('input');
    Object.assign(slide,{type:'range',id:'sensor-'+i,min:'0.1',max:'500',step:'0.1',value:(record.raw[i]*100).toFixed(1)});
    label.htmlFor = slide.id;
    slide.oninput = update;
    const measure = element('div',null,'measure');
    function step(delta) {
      const b = element('button',delta>0 ? '+' : '−');
      b.setAttribute('aria-label',(delta>0 ? 'Increase ' : 'Decrease ') + name.toLowerCase() + ' by one centimetre');
      b.onclick = () => { slide.value = (slide.valueAsNumber + delta).toFixed(1); update(); };
      return b;
    }
    const out = element('output');
    out.setAttribute('for', slide.id);
    measure.append(step(-1),out,step(1));
    row.append(label,slide,measure);
    $('sensors').append(row);
    return slide;
  });
  $('cm').onclick = () => { sliders[0].stepDown(10); update(); };
  $('reset-sensors').onclick = () => {
    sliders.forEach((s,i) => { s.value = (record.raw[i]*100).toFixed(1); });
    update();
  };
  const details = document.querySelector('[data-info="nav-details"]');
  details.onclick = () => {
    const cells = element('div',null,'hidden-grid');
    trace.hidden_activation.forEach((v,i) => {
      const unit = element('span','Unit ' + (i+1));
      unit.append(element('b',v.toFixed(4)));
      cells.append(unit);
    });
    dialog('Inside the network',
      element('p','We standardize each distance using its training mean and standard deviation. A weighted sum and bias feed each hidden unit. ReLU sets negative values to zero.'),
      cells,element('p','These twelve values feed four output scores. Softmax turns the scores into the distribution shown on screen. The largest value selects the predicted turn.'),
      element('p','The arrow is a symbol for the class. The model does not predict an angle.','aside'));
  };
  update();
  $('reset-sensors').disabled = details.disabled = false;
}

// Allow typing and example selection even while the first model request is in
// flight. On a slow connection or after a retry, interpret the current text.
const original = $('words').defaultValue, moved = 'Do not inspect pipe A but inspect pipe B';
let refreshLanguage;
function setRequest(text) {
  $('words').value = text;
  refreshLanguage?.();
}
$('words').oninput = () => refreshLanguage?.();
$('swap').onclick = () => setRequest($('words').value === moved ? original : moved);
$('reset-text').onclick = () => setRequest(original);
$('arabic').onclick = () => setRequest('حسّن الصورة ومتتبعش الحيطة');
$('conflict').onclick = () => setRequest('Inspect pipe A but do not inspect pipe A');

async function language() {
  status('lang-status','Loading tagger…');
  $('readback').setAttribute('aria-busy','true');
  $('review-text').textContent = 'Loading the tagger. You can edit the request now.';
  const [{command}, model, lex] = await Promise.all([
    courseInference(),
    json('app/NLP/readback/frozen/split.json'), json('review/questions59.json')
  ]);
  const tokens = $('tokens'), readback = $('readback'), review = $('review-text');
  function update() {
    const request = $('words').value.trim().replace(/\s+/g,' ');
    tokens.replaceChildren();
    readback.replaceChildren();
    review.replaceChildren();
    review.classList.remove('caution');
    let result;
    try { result = command(model,lex.arabic,request); }
    catch (error) {
      status('lang-status','Waiting for input');
      $('token-foot').textContent = 'Enter up to 48 words in English or Arabic.';
      review.append(element('h3','Check your request'),element('p',error.message));
      return;
    }
    const tags = result.passes[result.method].tags;
    result.units.forEach((unit,i) => {
      const token = element('span',unit,'token ' + tags[i]);
      token.append(element('small',tags[i]));
      tokens.append(token);
    });
    $('token-foot').textContent = 'The tagger uses context. It can split an Arabic word into several units.';
    for (const action of result.actions) {
      const block = element('div',null,'action ' + action.polarity);
      const phrase = element('strong',[action.action,action.target,action.condition].filter(Boolean).join(' '));
      phrase.dir = 'auto';
      block.append(element('small',action.polarity === 'avoid' ? 'Prohibited' : 'Requested'),phrase);
      readback.append(block);
    }
    const issues = result.questions.slice();
    if (!result.actions.length) issues.unshift('No complete action and target were recognized.');
    if (issues.length) {
      review.classList.add('caution');
      review.append(element('h3','Clarification needed'));
      issues.forEach(s => review.append(element('p',s)));
    } else {
      review.append(element('h3','Check the reading'),element('p',result.requested_conditions.length ?
        result.limit : 'Confirm the action and target in each clause.'));
    }
    status('lang-status','Tagger ran locally','is-ready');
  }
  refreshLanguage = update;
  update();
  readback.setAttribute('aria-busy','false');
}

const labs = {
  pipe:() => {
    setupPhotos();
    for (const [key,path] of Object.entries(thumbPaths)) $(key+'-thumb').style.backgroundImage = 'url("' + asset(path) + '")';
    threshold();
    choose('pipe');
    loadModel();
  },
  navigation, language
};
const started = new Set();
async function switchTab() {
  const name = location.hash.slice(1);
  tab = Object.hasOwn(labs,name) ? name : 'pipe';
  if (tab !== 'pipe') pause();
  for (const s of all('main>section')) s.hidden = s.id !== tab;
  for (const link of all('nav a')) {
    if (link.hash === '#' + tab) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  window.scrollTo(0,0);
  showStep();
  showProblem();
  if (started.has(tab)) return;
  const key = tab;
  clearProblem(key);
  started.add(key);
  try {
    await labs[key]();
  } catch {
    started.delete(key);
    if (key === 'language') {
      $('readback').setAttribute('aria-busy','false');
      $('review-text').textContent = 'Your request is still here. Retry to interpret it.';
    }
    if (key === 'navigation') $('glance-turn').textContent = 'Weights unavailable';
    const id = {pipe:'vision-status',navigation:'nav-status',language:'lang-status'}[key];
    status(id,'Could not load model','is-error');
    problem(key,'Could not open the saved model. Check the connection or use the standalone export.', switchTab);
  }
}
window.addEventListener('hashchange',switchTab);
window.addEventListener('load',() => window.scrollTo(0,0),{once:true});
switchTab();
