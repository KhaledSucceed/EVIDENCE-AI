"""CSE281 | Underwater visibility for human inspection.
DIP FULL Lec..pdf: pp.332-334 intensity/channel operations; 419-446 smoothing;
65-69 unsharp; 136-150 FFT; 233-241 JPEG; 461 MSE/PSNR/SSIM.
"""
import argparse, csv, io, json, base64, math
from pathlib import Path
from zipfile import ZipFile
import cv2, numpy as np
HERE = Path(__file__).resolve().parent
cv2.setNumThreads(1)
# Data contract. Work on the existing private archive, never on presentation images.


def dataset_path():
    import os
    if os.environ.get('EVIDENCE_DIP_DATA'):
        return Path(os.environ['EVIDENCE_DIP_DATA'])
    local = HERE / 'dataset.zip'
    if local.is_file():
        return local
    paths = HERE.parent / 'paths.local.json'
    if paths.exists():
        return Path(json.loads(paths.read_text('utf8'))['DIP'])
    raise FileNotFoundError('Set EVIDENCE_DIP_DATA to the authorized local sample archive.')


class Dataset:

    def __init__(self):
        self.z = ZipFile(dataset_path())
        self.rows = list(csv.DictReader(io.StringIO(self.z.read('sample/test_set_index.csv').decode())))
        if len(self.rows) != 900 or len(set((r['file'] for r in self.rows))) != 900:
            raise ValueError('The sample archive must contain 900 distinct indexed pairs.')

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.z.close()

    def image(self, name, folder):
        image = cv2.imdecode(
            np.frombuffer(self.z.read('sample/' + folder + '/' + name), np.uint8),
            cv2.IMREAD_COLOR
        )
        return require_image(image)

    def pair(self, r):
        image = self.image(r['file'], 'test_set')
        ref = self.image(r['stem'] + '.jpg', 'images')
        if image.shape != ref.shape:
            raise ValueError('Input and reference geometry differ before resizing.')
        return (image, ref)


def require_image(a):
    if not isinstance(a, np.ndarray) or a.dtype != np.uint8 or a.ndim != 3 or (a.shape[2] != 3) or (not a.size):
        raise ValueError('Expected a nonempty uint8 image with three BGR channels.')
    return a


# 01 | Point mappings in BGR channel order. Truncate only after mapping and clipping.
def adjust(a, gain, offset):
    """Point operation. Parameters are scalars or exactly three values in B,G,R order."""
    require_image(a)

    def channel_parameter(v):
        values = np.asarray(v)
        if values.shape not in ((), (3,)) or values.dtype.kind not in 'iuf' or (not np.isfinite(values).all()) or (abs(values.astype(float)) > 1000000.0).any():
            raise ValueError('Use a finite scalar or one finite number per BGR channel, magnitude at most 1e6.')
        return values.astype(np.float32)
    mapped = a.astype(np.float32) * channel_parameter(gain) + channel_parameter(offset)
    return np.clip(mapped, 0, 255).astype(np.uint8)


def enhance(a, mode='Neutral', presets=None):
    require_image(a)
    if not isinstance(mode, str):
        raise ValueError('Expected a named restoration method')
    if mode == 'Original':
        return a.copy()
    if mode == 'Neutral':
        lo, hi = (float(a.min()), float(a.max()))
        return a.copy() if hi == lo else adjust(a, 255 / (hi - lo), -lo * 255 / (hi - lo))
    if mode == 'Mean':
        return cv2.blur(a, (3, 3))
    if mode == 'Gaussian':
        return cv2.GaussianBlur(a, (3, 3), 0)
    if mode == 'Median':
        return cv2.medianBlur(a, 3)
    if mode == 'Sharpen':
        return cv2.addWeighted(a, 2.0, cv2.GaussianBlur(a, (5, 5), 0), -1.0, 0)
    if mode == 'FFT low-pass':
        raise ValueError('Use grayscale frequency diagnostics; color FFT is historical exploratory work only')
    if presets is None:
        presets = json.loads((HERE / 'results.json').read_text())['presets']
    if mode not in presets:
        raise ValueError('Unsupported restoration mode')
    q = presets[mode]
    if not isinstance(q, dict) or q.get('filter') not in (
        'Original', 'Mean', 'Gaussian', 'Median', 'Sharpen'
    ) or (not {'gain', 'offset'} <= set(q)):
        raise ValueError('Invalid preset or recursive filter')
    return enhance(adjust(a, q['gain'], q['offset']), q['filter'])
# Course methods for inspecting and preserving visual evidence; not all are restoration stages.
# DIP PDF pp.335-352 histogram, 15-45 edges, 115-129 frequency, 184 threshold,
# 205-206 K-means, 224-228 lossless, 230-241 bit planes / JPEG.


# 02 | Separate grayscale diagnostics, excluded from the calibrated colour presets.
def frequency(a, kind, cut=0.15):
    if kind not in (
        'Ideal LPF', 'Ideal HPF', 'Butterworth LPF', 'Butterworth HPF', 'Gaussian LPF',
        'Gaussian HPF', 'High boost'
    ):
        raise ValueError('Unknown grayscale frequency filter')
    if type(cut) not in (int, float) or not 0 < cut <= 1:
        raise ValueError('Normalized cutoff must be in (0,1].')
    if not isinstance(a, np.ndarray) or a.dtype != np.uint8 or (not a.size) or (a.ndim != 2):
        require_image(a)
    h, w = a.shape[:2]
    y, x = np.ogrid[:h, :w]
    d2 = (x - w // 2) ** 2 + (y - h // 2) ** 2
    d0 = max(1, min(h, w) * cut)
    low = (d2 <= d0 * d0).astype(float) if 'Ideal' in kind else 1 / (1 + (d2 / (d0 * d0)) ** 2) if 'Butterworth' in kind else np.exp(-d2 / (2 * d0 * d0))
    H = 1 - low if 'HPF' in kind else low
    if 'High boost' in kind:
        H = 1 + 1.5 * (1 - low)
        # DIP p.71: f+k(f-blurred), k>1
    gray = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY) if a.ndim == 3 else a
    result = np.clip(
        np.fft.ifft2(np.fft.ifftshift(np.fft.fftshift(np.fft.fft2(gray)) * H)).real,
        0,
        255
    ).astype(np.uint8)
    return cv2.cvtColor(result, cv2.COLOR_GRAY2BGR)


def diagnostics(a, mode):
    require_image(a)
    gray = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY)

    def bgr(g):
        return cv2.cvtColor(g, cv2.COLOR_GRAY2BGR)
    if mode == 'Histogram':
        h = np.bincount(gray.ravel(), minlength=256)
        canvas = np.zeros((256, 512, 3), np.uint8)
        for i, n in enumerate(h):
            cv2.line(
                canvas,
                (2 * i, 255),
                (2 * i, 255 - int(n / max(h.max(), 1) * 245)),
                (235, 210, 80),
                2
            )
        return canvas
    if mode == 'Spectrum':
        z = np.log1p(np.abs(np.fft.fftshift(np.fft.fft2(gray))))
        return bgr(cv2.normalize(z, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8))
    if mode == 'Sobel':
        x = cv2.Sobel(gray, cv2.CV_32F, 1, 0)
        y = cv2.Sobel(gray, cv2.CV_32F, 0, 1)
        return bgr(np.clip(np.hypot(x, y), 0, 255).astype(np.uint8))
    if mode == 'Prewitt':
        k = np.array([[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], np.float32)
        x = cv2.filter2D(gray, cv2.CV_32F, k)
        y = cv2.filter2D(gray, cv2.CV_32F, k.T)
        return bgr(np.clip(np.hypot(x, y), 0, 255).astype(np.uint8))
    if mode == 'Laplacian':
        return bgr(cv2.convertScaleAbs(cv2.Laplacian(gray, cv2.CV_32F)))
    if mode == 'Canny':
        return bgr(cv2.Canny(gray, 50, 150))
    if mode == 'Iterative threshold':
        t = float(gray.mean())
        for _ in range(100):
            a1 = gray[gray > t]
            a2 = gray[gray <= t]
            if not a1.size or not a2.size:
                break
            new = (float(a1.mean()) + float(a2.mean())) / 2
            if abs(new - t) < 0.5:
                t = new
                break
            t = new
        return bgr((gray > t).astype(np.uint8) * 255)
    if mode == 'K-means regions':
        # Deterministic intensity clustering (not a defect detector).
        c = np.array([0.0, 127.0, 255.0])
        v = gray.astype(float)
        for _ in range(30):
            ids = np.argmin(abs(v[..., None] - c), axis=2)
            new = np.array([v[ids == i].mean() if np.any(ids == i) else c[i] for i in range(3)])
            if np.max(abs(new - c)) < 0.5:
                c = new
                break
            c = new
        return bgr(c[np.argmin(abs(v[..., None] - c), axis=2)].astype(np.uint8))
    if mode == 'Bit plane MSB':
        return bgr((gray >> 7) * 255)
    if mode == 'DCT spectrum':
        co = cv2.dct(gray.astype(np.float32))
        return bgr(cv2.normalize(np.log1p(abs(co)), None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8))
    if mode not in DIAGNOSTICS:
        raise ValueError('Unknown diagnostic')
    return frequency(a, mode)
DIAGNOSTICS = [
    'Histogram', 'Spectrum', 'Sobel', 'Prewitt', 'Laplacian', 'Canny', 'Iterative threshold',
    'K-means regions', 'Bit plane MSB', 'DCT spectrum', 'Ideal LPF', 'Butterworth LPF',
    'Gaussian LPF', 'Ideal HPF', 'Butterworth HPF', 'Gaussian HPF', 'High boost'
]


def compression(a):
    # RLE round-trip, pp.224-225; JPEG rate/quality, pp.233-241. RLE stores uint8 value+uint32 count.
    require_image(a)
    flat = a.ravel()
    bound = np.r_[0, np.flatnonzero(flat[1:] != flat[:-1]) + 1, len(flat)]
    counts = np.diff(bound)
    values = flat[bound[:-1]]
    if not np.array_equal(np.repeat(values, counts), flat):
        raise ValueError('RLE round-trip mismatch')
    rows = [dict(
        method='RLE',
        bytes=int(5 * len(values)),
        ratio=float(a.nbytes / (5 * len(values))),
        exact=True
    )]
    for q in (30, 60, 90):
        ok, buf = cv2.imencode('.jpg', a, [cv2.IMWRITE_JPEG_QUALITY, q])
        if not ok:
            raise ValueError('JPEG encode failed')
        b = cv2.imdecode(buf, 1)
        rows.append(dict(
            method=f'JPEG {q}',
            bytes=int(buf.nbytes),
            ratio=float(a.nbytes / buf.nbytes),
            mse=quality(a, b)[0],
            psnr=quality(a, b)[1],
            ssim=quality(a, b)[2]
        ))
    return rows


def engineering_study():
    # Ten development source images, 3 degradations each at one severity: evaluate restoration and transmission tradeoffs.
    d = Dataset()
    ids = sorted({r['stem'] for r in d.rows})[:20]
    ids = ids[::2]
    presets = json.loads((HERE / 'results.json').read_text())['presets']
    rows = []
    compress = []
    edge = []
    freq_rows = []
    for stem in ids:
        for kind in ('blue', 'green', 'cloudy'):
            candidates = [r for r in d.rows if r['stem'] == stem and r['water'] == kind]
            r = candidates[len(candidates) // 2]
            x, y = d.pair(r)
            a = cv2.resize(x, (320, 180))
            b = cv2.resize(y, (320, 180))
            cal = adjust(a, presets[kind]['gain'], presets[kind]['offset'])
            out = enhance(a, kind, presets)
            methods = {
                'Raw': a,
                'Intensity only': cal,
                'Selected preset': out,
                'Mean': enhance(cal, 'Mean'),
                'Gaussian': enhance(cal, 'Gaussian'),
                'Median': enhance(cal, 'Median'),
                'Unsharp': enhance(cal, 'Sharpen')
            }
            for name, im in methods.items():
                rows.append(dict(stem=stem, kind=kind, method=name, quality=quality(b, im)))
            gray_ref = cv2.cvtColor(cv2.cvtColor(b, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR)
            for name in ('Ideal LPF', 'Butterworth LPF', 'Gaussian LPF', 'High boost'):
                freq_rows.append(dict(
                    stem=stem,
                    kind=kind,
                    method=name,
                    quality=quality(gray_ref, frequency(cal, name))
                ))
            # Edge-map MSE is taught MSE on taught Sobel outputs, not a new perceptual metric.
            ref = diagnostics(b, 'Sobel')
            edge.append(dict(
                stem=stem,
                kind=kind,
                raw_mse=quality(ref, diagnostics(a, 'Sobel'))[0],
                restored_mse=quality(ref, diagnostics(out, 'Sobel'))[0]
            ))
            if kind == 'cloudy':
                compress.extend((dict(stem=stem, **row) for row in compression(out)))
    summary = {n: np.mean(
        [r['quality'] for r in rows if r['method'] == n],
        axis=0
    ).tolist() for n in methods}
    return dict(
        protocol='10 development source images (20 available, every second ID), 3 variant families, middle severity; controlled comparison at 320x180. No new independent test or water clarity claim. Diagnostics are optional inspection views, not defects. Compression ratios relative to raw pixel bytes.',
        measurements=len(rows),
        summary=summary,
        rows=rows,
        edge_mse={
            'raw': float(np.mean([r['raw_mse'] for r in edge])),
            'restored': float(np.mean([r['restored_mse'] for r in edge]))
        },
        compression=compress,
        grayscale_frequency={
            'protocol': 'All references converted to grayscale; separate from color restoration comparisons.',
            'measurements': len(freq_rows),
            'rows': freq_rows,
            'summary': {n: np.mean(
                [r['quality'] for r in freq_rows if r['method'] == n],
                axis=0
            ).tolist() for n in ('Ideal LPF', 'Butterworth LPF', 'Gaussian LPF', 'High boost')}
        }
    )


# 03 | Measure only corresponding image pairs. Preserve the geometry and channel range.
def quality(a, b):
    """CSE281 p.461, matched 8-bit BGR arrays. None denotes +infinity for exact PSNR
    and unavailable local-window SSIM if a dimension is smaller than seven pixels."""
    from skimage.metrics import structural_similarity
    if require_image(a).shape != require_image(b).shape:
        raise ValueError('A reference must have the same geometry as the comparison image.')
    mse = float(np.mean((a.astype(np.float32) - b.astype(np.float32)) ** 2))
    psnr = 10 * math.log10(255 ** 2 / mse) if mse else None
    ssim = float(structural_similarity(
        a, b, channel_axis=2, data_range=255
    )) if min(a.shape[:2]) >= 7 else None
    return (mse, psnr, ssim)


def new_run():
    """Allocate an independent output directory for the selected experiment."""
    from datetime import datetime, timezone
    path = HERE / 'runs' / datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S.%fZ')
    path.mkdir(exist_ok=False, parents=True)
    return path


def write_image(path, image, settings=()):
    """Encode in memory, then save exclusively so an earlier result cannot be replaced."""
    path = Path(path)
    encoded, data = cv2.imencode(path.suffix, require_image(image), list(settings))
    if not encoded:
        raise OSError('Could not encode the selected format.')
    with path.open('xb') as stream:
        stream.write(data.tobytes())


def save_result(filename, payload):
    # Keep every run. Never overwrite calibration, reference results or the private dataset.
    path = new_run() / filename
    path.write_text(json.dumps(payload, indent=2, allow_nan=False), 'utf8')
    return path


# 04 | Fit on development sources. Keep all variants of a given source together.
def evaluate(output=None):
    d = Dataset()
    ids = sorted({r['stem'] for r in d.rows})
    dev = set(ids[:20])
    fit = [r for r in d.rows if r['stem'] in dev]
    test = [r for r in d.rows if r['stem'] not in dev]
    presets = {}
    summary = {}
    for kind in ('blue', 'green', 'cloudy'):
        pairs = [d.pair(r) for r in fit if r['water'] == kind]
        a = np.concatenate([x[::8, ::8].reshape(-1, 3) for x, y in pairs]).astype(np.float32)
        b = np.concatenate([y[::8, ::8].reshape(-1, 3) for x, y in pairs]).astype(np.float32)
        gs = []
        bs = []
        for j in range(3):
            best = (float('inf'), 1, 0)
            for g in (0.6, 0.8, 1, 1.2, 1.5, 2, 2.5):
                for off in range(-150, 101, 10):
                    loss = np.mean((np.clip(a[:, j] * g + off, 0, 255) - b[:, j]) ** 2)
                    if loss < best[0]:
                        best = (loss, g, off)
            gs.append(best[1])
            bs.append(best[2])
        errors = {k: [] for k in ['Original', 'Mean', 'Gaussian', 'Median', 'Sharpen']}
        for x, y in pairs:
            a = adjust(cv2.resize(x, (320, 180)), gs, bs)
            b = cv2.resize(y, (320, 180))
            for k in errors:
                errors[k].append(float(np.mean((enhance(a, k).astype(np.float32) - b.astype(np.float32)) ** 2)))
        presets[kind] = {
            'gain': gs,
            'offset': bs,
            'filter': min(errors, key=lambda k: np.mean(errors[k])),
            'dev_filter_mse': {k: float(np.mean(v)) for k, v in errors.items()}
        }
    rows = []
    for r in test:
        x, y = d.pair(r)
        a = cv2.resize(x, (320, 180))
        b = cv2.resize(y, (320, 180))
        q = enhance(a, r['water'], presets)
        rows.append({
            'file': r['file'],
            'water': r['water'],
            'level': r['level'],
            'before': quality(b, a),
            'after': quality(b, q)
        })
    for kind in ('blue', 'green', 'cloudy', 'all'):
        s = [r for r in rows if r['water'] == kind or kind == 'all']
        summary[kind] = {
            'n': len(s),
            'before': np.mean([r['before'] for r in s], 0).tolist(),
            'after': np.mean([r['after'] for r in s], 0).tolist()
        }
    result = {
        'presets': presets,
        'summary': summary,
        'rows': rows,
        'protocol': f'{len(fit)} development variants of 20 originals, {len(test)} held-out variants of 40 originals; previously exposed team benchmark, not independent field data. 320x180 metrics. Known degradation family for evaluation; operator selects preset on live image. Original underwater images are reference, not clear-water truth. No human study.',
        'source': 'Team sample.zip, upstream SubPipe lineage not verified.',
        'metric_order': ['MSE', 'PSNR dB', 'SSIM']
    }
    old = json.loads((HERE / 'results.json').read_text()) if (HERE / 'results.json').exists() else {}
    result.update({k: v for k, v in old.items() if k == 'engineering_study'})
    save_result('paired.json', result) if output is None else Path(output).write_text(
        json.dumps(result, indent=2, allow_nan=False),
        'utf8'
    )
    d.z.close()
    return summary


def scientific_trace():
    """Trace one actual development image with the taught 3x3 mean kernel.
    DIP PDF pp.419-446. This is a diagnostic example, not new quality evidence."""
    d = Dataset()
    r = d.rows[0]
    a, b = d.pair(r)
    g = cv2.cvtColor(a, cv2.COLOR_BGR2GRAY)
    y, x = (g.shape[0] // 2, g.shape[1] // 2)
    pixels = g[y - 1:y + 2, x - 1:x + 2].astype(float)
    kernel = np.ones((3, 3)) / 9
    out = cv2.blur(g, (3, 3))
    return dict(
        source='Team image ' + r['file'],
        course='DIP PDF pp.419-446',
        center_xy=[x, y],
        pixels=pixels.tolist(),
        kernel=kernel.tolist(),
        products=(pixels * kernel).tolist(),
        exact_sum=float((pixels * kernel).sum()),
        opencv_uint8_output=int(out[y, x]),
        note='Actual source pixels. Integer output uses OpenCV rounding. Grayscale teaching example; deployed color restoration is separate.'
    )


def png_uri(image):
    ok, buf = cv2.imencode('.png', require_image(image))
    if not ok:
        raise ValueError('Unable to encode the processed image.')
    return 'data:image/png;base64,' + base64.b64encode(buf.tobytes()).decode('ascii')


# 05 | Local application inputs. Without a matched reference, omit all paired metrics.
def read_upload(payload):
    """Accept an explicit local JPEG or PNG only. Do not store the upload."""
    if not isinstance(payload, str) or not payload or len(payload) > 4000000:
        raise ValueError('Choose a PNG or JPEG under 3 MB.')
    try:
        raw = base64.b64decode(payload, validate=True)
        if not raw.startswith((b'\x89PNG\r\n\x1a\n', b'\xff\xd8\xff')):
            raise ValueError('Expected a PNG or JPEG.')
        image = cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
    except (ValueError, cv2.error) as exc:
        raise ValueError('Cannot read that local PNG or JPEG.') from exc
    if image is None or image.shape[0] * image.shape[1] > 12000000:
        raise ValueError('Invalid image or more than 12 megapixels.')
    return image


def pixel_trace(a, calibrated, out, mode, x, y, gain, offset):
    """Live BGR point and spatial operation on the actual selected source."""
    h, w = a.shape[:2]
    if type(x) is not int or type(y) is not int or (not 0 <= x < w) or (not 0 <= y < h):
        raise ValueError('Select a pixel inside the input.')
    trace = dict(
        x=x,
        y=y,
        order='BGR',
        before=a[y, x].tolist(),
        adjusted=calibrated[y, x].tolist(),
        after=out[y, x].tolist(),
        gain=gain,
        offset=offset,
        filter=mode
    )
    if mode in ('Mean', 'Gaussian', 'Median'):
        padded = cv2.copyMakeBorder(
            calibrated,
            1,
            1,
            1,
            1,
            cv2.BORDER_REPLICATE if mode == 'Median' else cv2.BORDER_REFLECT_101
        )
        tile = padded[y:y + 3, x:x + 3]
        trace.update(patch=tile.tolist(), border='replicate' if mode == 'Median' else 'reflect-101')
        if mode in ('Mean', 'Gaussian'):
            k = np.full((3, 3), 1 / 9) if mode == 'Mean' else np.outer([1, 2, 1], [1, 2, 1]) / 16
            trace.update(kernel=k.tolist(), exact=(tile * k[:, :, None]).sum((0, 1)).tolist())
        else:
            trace.update(exact=np.median(tile, axis=(0, 1)).tolist())
    return trace


def stage_outputs(image, cfg):
    """Hold the input constant and include or omit each fixed correction.
    Count values outside the byte range before clipping. A channel at 0 or
    255 is not, by itself, evidence that an out-of-range value was clipped.
    """
    require_image(image)
    mapped = (image.astype(np.float32) * np.asarray(cfg['gain'], dtype=np.float32)
              + np.asarray(cfg['offset'], dtype=np.float32))
    point = adjust(image, cfg['gain'], cfg['offset'])
    space = enhance(image, cfg['filter'])
    both = enhance(point, cfg['filter'])
    low = (mapped < 0).sum((0, 1)).tolist()
    high = (mapped > 255).sum((0, 1)).tolist()
    return dict(input=image, point=point, spatial=space, both=both), dict(
        below=low, above=high, channels=int(image.size), order='BGR'
    )


def locked_stages():
    """CSE281, pp. 332–334, 419–446 and 461. Post-hoc. No preset selection."""
    import hashlib, platform, sys, skimage
    from datetime import datetime, timezone
    start = datetime.now(timezone.utc)
    def sha(path):
        with path.open('rb') as stream:
            return hashlib.file_digest(stream, 'sha256').hexdigest()

    archive = dataset_path()
    baseline_path = HERE / 'results.json'
    base = json.loads(baseline_path.read_bytes())
    versions = {str(path.name):sha(path) for path in (archive, baseline_path, Path(__file__))}
    if len(base['rows']) != 600:
        raise ValueError('The pinned test manifest has changed.')
    rows = []
    with Dataset() as dataset:
        lookup = {entry['file']:entry for entry in dataset.rows}
        for i, case in enumerate(base['rows']):
            name = case['file']
            water = case['water']
            original = lookup[name]
            if original['water'] != water or case['level'] != original['level']:
                raise ValueError('The pair no longer matches the original manifest.')
            source, ref = (cv2.resize(im, (320, 180)) for im in dataset.pair(original))
            stages, clipped = stage_outputs(source, base['presets'][water])
            if not np.array_equal(stages['both'], enhance(source, water, base['presets'])):
                raise ValueError('Two-stage output changed.')
            scores = {key:quality(ref, value) for key, value in stages.items()}
            for key, baseline in [('input','before'),('both','after')]:
                if not np.allclose(scores[key], case[baseline], rtol=0, atol=1e-10):
                    raise ValueError('Baseline mismatch on case '+str(i))
            rows.append(dict(index=i, source=name, stem=original['stem'], water=water,
                level=case['level'], clipped=clipped, scores=scores,
                value_sha256={k:hashlib.sha256(v.tobytes()).hexdigest() for k,v in stages.items()}))

    def group(observed):
        names = ['input','point','spatial','both']
        array = np.array([[r['scores'][k] for k in names] for r in observed])
        if not np.isfinite(array).all():
            raise ValueError('An exact or unavailable measurement needs a separate comparison policy.')
        counts = {}
        for s,t in ((0,1),(0,2),(0,3),(1,3),(2,3)):
            delta = array[:,t,:] - array[:,s,:]
            counts[names[s]+'_to_'+names[t]] = dict(
                mean_change=delta.mean(0).tolist(), psnr_lower=int((delta[:,1] < 0).sum()),
                psnr_equal=int((delta[:,1] == 0).sum()), ssim_lower=int((delta[:,2] < 0).sum())
            )
        return dict(n=len(observed), sources=len({r['stem'] for r in observed}),
                    means=dict(zip(names,array.mean(0).tolist())), comparisons=counts,
                    clipped_values=sum(sum(r['clipped']['below'])+sum(r['clipped']['above']) for r in observed),
                    total_values=sum(r['clipped']['channels'] for r in observed))

    groups = {water+'-'+level:group([r for r in rows if r['water']==water and r['level']==level])
              for water in base['presets'] for level in ('0.2','0.4','0.6','0.8','1.0')}
    if any(g['n'] != 40 or g['sources'] != 40 for g in groups.values()):
        raise ValueError('Expected 40 sources at each setting.')
    return dict(start=start.isoformat(), end=datetime.now(timezone.utc).isoformat(),
        command=[sys.executable,'-B','DIP/main.py','--stages'],
        runtime=[platform.platform(),platform.python_version(),np.__version__,cv2.__version__,skimage.__version__],
        source_sha256=versions, protocol='Post-hoc comparison. Existing, fixed development presets. '
        'Same 320 by 180 paired BGR references. Input, channel adjustment only, spatial filter only, '
        'then adjustment followed by filtering. No settings selected from held-out results.',
        limits='The 600 variants share 40 underwater sources. Neither fidelity nor clipping measures human recognition.',
        order=['MSE','PSNR dB','SSIM'],presets=base['presets'],all=group(rows),groups=groups,rows=rows)


def inspect_image(q):
    """Live, same-geometry comparison. Reference scores exist only for archive pairs."""
    if 'stages' in q and (q['stages'] is not True or 'case' not in q or 'mode' in q):
        raise ValueError('Stage comparison requires a test pair and its locked preset.')
    r = json.loads((HERE / 'results.json').read_text('utf8'))
    presets = r['presets']
    ref = None
    index = None
    details = None
    if 'image_base64' in q:
        if 'case' in q:
            raise ValueError('Choose an upload or an archive case, not both.')
        a = read_upload(q['image_base64'])
        source = 'Local upload · no reference available'
        if max(a.shape[:2]) > 1280:
            scale = 1280 / max(a.shape[:2])
            a = cv2.resize(
                a,
                (max(1, round(a.shape[1] * scale)), max(1, round(a.shape[0] * scale))),
                interpolation=cv2.INTER_AREA
            )
    elif 'case' in q:
        index = q['case']
        if type(index) is not int or not 0 <= index < len(r['rows']):
            raise ValueError('Select a zero-based test image between 0 and 599.')
        details = r['rows'][index]
        with Dataset() as data:
            record = next((row for row in data.rows if row['file'] == details['file']), None)
            if record is None:
                raise ValueError('Image missing from the verified index.')
            u, v = data.pair(record)
        a, ref = (cv2.resize(im, (320, 180)) for im in (u, v))
        source = record['file']
    else:
        a = cv2.imread(str(HERE.parent / 'Evidence_R2' / 'input.png'))
        if a is None:
            raise FileNotFoundError('The original demonstration image is unavailable.')
        source = 'R2 recorded input · unpaired display'
    mode = q.get('mode', details['water'] if details else 'Neutral')
    if not isinstance(mode, str) or mode not in [
        'Original', 'Neutral', 'Mean', 'Gaussian', 'Median', 'Sharpen', *presets
    ]:
        raise ValueError('Unsupported visibility method.')
    cfg = presets.get(mode, dict(gain=[1] * 3, offset=[0] * 3, filter=mode))
    if mode == 'Neutral':
        lo, hi = (int(a.min()), int(a.max()))
        if hi != lo:
            cfg = dict(
                gain=[255 / (hi - lo)] * 3,
                offset=[-lo * 255 / (hi - lo)] * 3,
                filter='Original'
            )
    calibrated = adjust(a, cfg['gain'], cfg['offset'])
    after = enhance(a, mode, presets)
    h, w = a.shape[:2]
    trace = pixel_trace(
        a, calibrated, after, cfg['filter'], q.get('x', w // 2), q.get('y', h // 2), cfg['gain'],
        cfg['offset']
    )
    response = dict(
        type='image',
        source=source,
        case=index,
        mode=mode,
        width=w,
        height=h,
        channel_order='BGR in Python, RGB in the browser',
        before=png_uri(a),
        after=png_uri(after),
        trace=trace,
        paired=ref is not None,
        note='Human inspection only. No object detection or field visibility claim.'
    )
    if ref is not None:
        response.update(
            reference=png_uri(ref),
            family=details['water'],
            severity=details['level'],
            metric_names=['MSE', 'PSNR dB', 'SSIM'],
            metrics=dict(before=quality(ref, a), after=quality(ref, after)),
            reference_note='Original underwater frame. The paired input was synthetically degraded.'
        )
        if q.get('stages') is True:
            views, clipped = stage_outputs(a, cfg)
            response['stages'] = dict(
                point=png_uri(views['point']), spatial=png_uri(views['spatial']),
                scores={key:quality(ref, views[key]) for key in ('point','spatial')},
                clipped=clipped
            )
    return response


def read_request(path, intent, target):
    """Optional integration. Standalone inference does not require the NLP project."""
    import importlib.util
    module = HERE.parent / 'NLP' / 'main.py'
    if not module.is_file():
        raise ValueError('Reviewing an advisory file requires the local mission interface.')
    spec = importlib.util.spec_from_file_location('evidence_request', module)
    interface = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(interface)
    return interface.read_advisory_file(path, intent, target)


def demo():
    import tkinter as tk
    from tkinter import ttk, filedialog
    root = tk.Tk()
    root.title('EVIDENCE-AI | Underwater visibility')
    root.geometry('1100x720')
    root.configure(bg='#111827')
    d = Dataset()
    state = {'i': 0, 'input': None, 'ref': None, 'out': None}
    stats = json.loads((HERE / 'results.json').read_text())
    mode = tk.StringVar(value='cloudy')
    tk.Label(
        root,
        text='Underwater Vision | Human inspection',
        font=('Arial', 24, 'bold'),
        fg='white',
        bg='#111827'
    ).pack(pady=15)
    bar = ttk.Frame(root)
    bar.pack()
    ttk.Label(bar, text='Operator-selected preset:').pack(side='left')
    c = ttk.Combobox(
        bar,
        textvariable=mode,
        values=[
            'blue', 'green', 'cloudy', 'Neutral', 'Original', 'Mean', 'Gaussian', 'Median', 'Sharpen'
        ],
        state='readonly',
        width=18
    )
    c.pack(side='left', padx=8)
    panel = ttk.Frame(root)
    panel.pack(pady=10)
    views = []
    for j, title in enumerate(['Raw camera image', 'Restored view']):
        ttk.Label(panel, text=title, font=('Arial', 14, 'bold')).grid(row=0, column=j)
        v = ttk.Label(panel)
        v.grid(row=1, column=j, padx=5)
        views.append(v)
    label = tk.Label(root, fg='white', bg='#111827', wraplength=1000, font=('Arial', 12))
    label.pack(pady=8)

    def show():
        a = state['input']
        b = enhance(a, mode.get(), stats['presets'])
        state['out'] = b
        for v, x in zip(views, [a, b]):
            x = cv2.resize(x, (520, 293))
            im = tk.PhotoImage(data=base64.b64encode(cv2.imencode('.png', x)[1]).decode())
            v.configure(image=im)
            v.image = im
        msg = 'No reference: human visual review only.'
        if state['ref'] is not None:
            a_small = cv2.resize(a, (320, 180))
            ref_small = cv2.resize(state['ref'], (320, 180))
            q = quality(ref_small, a_small)
            z = quality(ref_small, enhance(a_small, mode.get(), stats['presets']))
            msg = f'Paired reference PSNR: {q[1]:.2f} → {z[1]:.2f} dB | SSIM: {q[2]:.3f} → {z[2]:.3f}. Reference is itself underwater.'
        label.config(text=msg)

    def next_image():
        r = d.rows[state['i'] % len(d.rows)]
        state['i'] += 17
        state['input'], state['ref'] = d.pair(r)
        mode.set(r['water'])
        show()

    def upload():
        p = filedialog.askopenfilename()
        a = cv2.imread(p) if p else None
        if a is not None:
            state.update(input=a, ref=None)
            show()

    def camera():
        cap = cv2.VideoCapture(0)
        ok, a = cap.read()
        cap.release()
        if ok:
            state.update(input=a, ref=None)
            show()
        else:
            label.config(text='Camera unavailable. Upload a file or use the real sample.')

    def save():
        p = filedialog.asksaveasfilename(defaultextension='.jpg')
        if p:
            from tkinter import messagebox
            try:
                write_image(p, state['out'], [cv2.IMWRITE_JPEG_QUALITY, 90])
            except (OSError, ValueError, cv2.error) as error:
                messagebox.showwarning('Unable to save', str(error))
    for name, fn in [
        ('Next sample', next_image),
        ('Open image', upload),
        ('Capture camera', camera),
        ('Save evidence', save)
    ]:
        ttk.Button(bar, text=name, command=fn).pack(side='left', padx=3)
    tools = ttk.Frame(root)
    tools.pack(pady=6)
    diag = tk.StringVar(value='Histogram')
    ttk.Label(tools, text='Inspection diagnostics:').pack(side='left')
    ttk.Combobox(
        tools, textvariable=diag, values=DIAGNOSTICS, state='readonly', width=23
    ).pack(side='left', padx=5)

    def inspect():
        w = tk.Toplevel(root)
        w.title(diag.get() + ' — restored image')
        im = diagnostics(state['out'], diag.get())
        im = cv2.resize(im, (640, 360))
        photo = tk.PhotoImage(data=base64.b64encode(cv2.imencode('.png', im)[1]).decode())
        v = ttk.Label(w, image=photo)
        v.image = photo
        v.pack()
        ttk.Label(w, text='Diagnostic view; not an automatic defect diagnosis.').pack(pady=6)

    def evidence():
        w = tk.Toplevel(root)
        w.title('Evidence compression')
        t = tk.Text(w, width=85, height=24)
        t.pack()
        t.insert('end', json.dumps(compression(state['out']), indent=2))
        t.configure(state='disabled')
    ttk.Button(tools, text='Inspect restored image', command=inspect).pack(side='left', padx=4)
    ttk.Button(tools, text='Compression comparison', command=evidence).pack(side='left', padx=4)
    c.bind('<<ComboboxSelected>>', lambda _: show())
    next_image()
    root.mainloop()


# 06 | Teaching experiments on development images. Write all outputs in fresh folders.
def academic_study():
    """Independent development diagnostics; DIP PDF pp.194-196, 225-228, 461."""
    import heapq, time
    from collections import deque, Counter
    study = engineering_study()
    directory = new_run()
    d = Dataset()
    stem = sorted({r['stem'] for r in d.rows})[0]
    row = next((r for r in d.rows if r['stem'] == stem and r['water'] == 'cloudy'))
    src, ref = d.pair(row)
    src = cv2.resize(src, (320, 180))
    out = enhance(src, 'cloudy')
    gray = cv2.cvtColor(out, cv2.COLOR_BGR2GRAY)

    def grow(im, seed, t):
        h, w = im.shape
        mask = np.zeros((h, w), bool)
        q = deque([seed])
        mask[seed] = True
        value = int(im[seed])
        while q:
            i, j = q.popleft()
            for u, v in [(i - 1, j), (i + 1, j), (i, j - 1), (i, j + 1)]:
                if 0 <= u < h and 0 <= v < w and (not mask[u, v]) and (abs(int(im[u, v]) - value) <= t):
                    mask[u, v] = True
                    q.append((u, v))
        return mask
    toy = np.array([[10, 11, 100], [11, 12, 100], [90, 90, 90]], np.uint8)
    if grow(toy, (0, 0), 3).sum() != 4:
        raise ArithmeticError('Region example must contain four pixels.')
    masks = {}
    seed = (gray.shape[0] // 2, gray.shape[1] // 2)
    for t in (5, 15, 30):
        m = grow(gray, seed, t)
        masks[str(t)] = int(m.sum())
        vis = out.copy()
        vis[m] = (vis[m].astype(float) * 0.4 + np.array([40, 200, 120]) * 0.6).astype(np.uint8)
        write_image(directory / f'region_{t}.png', vis)
    if not masks['5'] <= masks['15'] <= masks['30']:
        raise ArithmeticError('The regions must be monotone in the threshold.')

    def huffman(a):
        counts = Counter(map(int, a.ravel()))
        heap = []
        uid = 0
        for symbol, n in sorted(counts.items()):
            heapq.heappush(heap, (n, uid, symbol))
            uid += 1
        while len(heap) > 1:
            n, _, a1 = heapq.heappop(heap)
            m, _, a2 = heapq.heappop(heap)
            heapq.heappush(heap, (n + m, uid, (a1, a2)))
            uid += 1
        tree = heap[0][2]
        codes = {}

        def visit(t, p):
            if isinstance(t, int):
                codes[t] = p or '0'
            else:
                visit(t[0], p + '0')
                visit(t[1], p + '1')
        visit(tree, '')
        bits = ''.join((codes[int(v)] for v in a.ravel()))
        rev = {v: k for k, v in codes.items()}
        buf = ''
        dec = []
        for b in bits:
            buf += b
            if buf in rev:
                dec.append(rev[buf])
                buf = ''
        if buf or not np.array_equal(np.array(dec, np.uint8), a.ravel()):
            raise ArithmeticError('The prefix-code reconstruction did not match the input.')
        return {
            'symbols': len(codes),
            'raw_bits': a.size * 8,
            'encoded_payload_bits': len(bits),
            'payload_ratio': a.size * 8 / len(bits),
            'exact': True,
            'note': 'Payload only; codebook and container overhead excluded.'
        }
    hf = huffman(gray)
    huffman(np.full((3, 3), 7, np.uint8))
    write_image(directory / 'development_restored.png', out)
    return {
        'artifacts': directory.relative_to(HERE).as_posix(),
        'source': 'DIP FULL Lec..pdf pp.194-196,225-228,461; filtering and Fourier pp.115-150,419-446',
        'development_comparisons': study,
        'region_growing': {
            'source_image': row['file'],
            'seed': seed,
            'pixels': gray.size,
            'region_pixels': masks,
            'toy_expected_4': True,
            'limitation': 'Seed-relative 4-neighbor intensity only; no segmentation ground truth or defect claim.'
        },
        'huffman': hf
    }


def academic_extra():
    """DIP pp.455-461 and 469-501: isolated noise/filter tradeoffs."""
    rng = np.random.default_rng(42)
    d = Dataset()
    stems = sorted({r['stem'] for r in d.rows})[:5]
    rows = []
    for stem in stems:
        row = next((r for r in d.rows if r['stem'] == stem))
        _, ref = d.pair(row)
        ref = cv2.resize(ref, (320, 180))
        a = ref.astype(float)
        mask = rng.random(a.shape[:2])
        salt = ref.copy()
        salt[mask < 0.05] = 0
        salt[mask > 0.95] = 255
        noises = {
            'salt_pepper': salt,
            'gaussian': np.clip(a + rng.normal(0, 25, a.shape), 0, 255).astype(np.uint8),
            'speckle': np.clip(a * (1 + rng.normal(0, 0.12, a.shape)), 0, 255).astype(np.uint8)
        }
        for noise, im in noises.items():
            methods = {
                'Noisy': im,
                'Mean': cv2.blur(im, (3, 3)),
                'Gaussian': cv2.GaussianBlur(im, (3, 3), 0),
                'Median': cv2.medianBlur(im, 3),
                'Min': cv2.erode(im, np.ones((3, 3), np.uint8)),
                'Max': cv2.dilate(im, np.ones((3, 3), np.uint8))
            }
            for m, res in methods.items():
                rows.append({'stem': stem, 'noise': noise, 'method': m, 'metrics': quality(ref, res)})
    summary = {n: {m: np.mean(
        [r['metrics'] for r in rows if r['noise'] == n and r['method'] == m],
        0
    ).tolist() for m in methods} for n in noises}
    return {
        'protocol': 'Five development references, synthetic 10% impulse, Gaussian sigma 25 and multiplicative speckle sigma .12; deterministic seed 42. Not new underwater field evidence or a model-selection change.',
        'rows': rows,
        'summary': summary,
        'metrics': ['MSE', 'PSNR', 'SSIM']
    }
import sys as _academic_sys


if __name__ == '__main__' and _academic_sys.argv[1:] == ['--academic-extra']:
    print(json.dumps(academic_extra(), indent=2, allow_nan=False))
    raise SystemExit(0)


if __name__ == '__main__' and _academic_sys.argv[1:] == ['--stages']:
    result = locked_stages()
    print(save_result('stages.json', result))
    print(json.dumps(result['all'], indent=2, allow_nan=False))
    raise SystemExit(0)


if __name__ == '__main__' and _academic_sys.argv[1:] == ['--academic-study']:
    print(json.dumps(academic_study(), indent=2, allow_nan=False))
    raise SystemExit(0)


# CP50 PIPEFOLLOW BEGIN
# Companion to the team's two measurements. This block has no hardware interface.
PIPE_REVISION = '14ec2a38fd2aa0ab5ef948c9c8b6b0ab165d1b9c'
PIPE_CASES = {'two': (180, 460), 'center': (320,), 'blank': (), 'left': (180,), 'right': (460,)}
PIPE_WINDOWS = (101, 321)


def pipe_fixture(name):
    """Controlled geometry only. These images contain no course or field photographs."""
    if name not in PIPE_CASES:
        raise ValueError('Unknown strip fixture.')
    frame = np.full((360, 640, 3), (56, 39, 27), np.uint8)
    for x in PIPE_CASES[name]:
        frame[:, x-24:x+25] = (208, 220, 225)
    return frame


def pipe_threshold(detail):
    """DIP Lec10 p.17. Keep the two groups and every measured update."""
    lo, hi = float(detail.min()), float(detail.max())
    threshold = (lo + hi) / 2
    steps = []
    for _ in range(256):
        upper = detail > threshold
        count = int(upper.sum())
        if not count or count == detail.size:
            return None, steps
        above = float(detail[upper].mean(dtype=np.float64))
        below = float(detail[~upper].mean(dtype=np.float64))
        new = (above + below) / 2
        steps.append(dict(T=threshold, G1=count, G2=detail.size-count,
                          mean1=above, mean2=below, next_T=new))
        if abs(new - threshold) < 0.01:
            return new, steps
        threshold = new
    raise ValueError('The iterative threshold did not settle.')


def pipe_runs(row):
    """Inclusive boundaries of each separate foreground interval in one binary row."""
    padded = np.pad((row != 0).astype(np.int8), 1)
    changes = np.diff(padded)
    return [[int(l), int(r)] for l, r in zip(np.flatnonzero(changes == 1),
                                           np.flatnonzero(changes == -1) - 1)]


def pipe_measure(mask):
    """Project reporting rule. Never average different bands or extrapolate off screen."""
    h, w = mask.shape
    mid, bottom = h // 2, h - 1
    rows = [dict(y=y, spans=pipe_runs(mask[y])) for y in (mid, bottom)]
    # Lec10 pp.28–29. Grow through equal foreground neighbours only, once per
    # region touching the bottom row. Multiple complete crossings veto a reading.
    area = mask[mid:].copy()
    candidates = []
    for start, _ in rows[1]['spans']:
        if area[-1, start] != 255:
            continue
        cv2.floodFill(area, None, (start, h-mid-1), 127, flags=4)
        if 127 in area[0]:
            candidates.append(area == 127)
            if len(candidates) > 1:
                break
        area[area == 127] = 0
    chosen = None
    if len(candidates) > 1:
        reason = 'multiple_regions'
    elif not candidates:
        reason = 'disconnected' if all(r['spans'] for r in rows) else 'missing_region'
    else:
        region = candidates[0]
        changes = np.count_nonzero(region[:, 1:] & ~region[:, :-1], axis=1)
        if np.any(changes + region[:, 0] != 1):
            reason = 'split_region'
        elif region[:, 0].any() or region[:, -1].any():
            reason = 'clipped_region'
        else:
            chosen = [pipe_runs(row)[0] for row in (region[0], region[-1])]
            reason = 'one_region'
    return dict(rows=rows, reason=reason, crossing=chosen, status='review' if chosen else 'hold',
                mid=sum(chosen[0])/2 if chosen else None,
                x=sum(chosen[1])/2 if chosen else None,
                human_confirmed=False, motor_output=False)


def pipe_stages(frame, polarity='dark', threshold=None, windows=PIPE_WINDOWS):
    """Return a numeric trace and separate local-only images, never a steering command."""
    require_image(frame)
    h, w = frame.shape[:2]
    if min(h, w) < 16 or max(h, w) > 4096:
        raise ValueError('Each image dimension must be between 16 and 4096 pixels.')
    if polarity not in ('dark', 'bright'):
        raise ValueError('Select dark or bright.')
    narrow, broad = windows
    if not all(type(k) is int and 0 < k <= 511 and k % 2 for k in windows) or narrow >= broad:
        raise ValueError('Choose two increasing odd filter widths between 1 and 511.')
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    # Lab 7 slide 16. Canny reveals changes in the input. It does not name a pipe.
    blurred = cv2.GaussianBlur(gray, (5, 5), 1.4)
    edges = cv2.Canny(blurred, 49, 98)
    # FULL Lec pp.419–431, 65–69. Mean smoothing and the signed unsharp mask.
    smooth = cv2.blur(gray.astype(np.float32), (narrow, narrow), borderType=cv2.BORDER_REPLICATE)
    background = cv2.blur(smooth, (broad, broad), borderType=cv2.BORDER_REPLICATE)
    signed = smooth - background
    detail = np.maximum(signed if polarity == 'bright' else -signed, 0)
    steps = []
    if threshold is None:
        threshold, steps = pipe_threshold(detail)
    elif not np.isfinite(threshold) or not 0 <= threshold <= 255:
        raise ValueError('Threshold must be between 0 and 255.')
    mask = (detail > threshold).astype(np.uint8)*255 if threshold is not None else np.zeros_like(gray)
    result = dict(size=[w, h], polarity=polarity, widths=list(windows), threshold=threshold,
                  iterations=steps, canny_pixels=int(np.count_nonzero(edges)),
                  foreground=int(np.count_nonzero(mask)), **pipe_measure(mask))
    return result, dict(frame=frame, gray=gray, edges=edges, smooth=smooth, signed=signed, mask=mask)


def pipe_prefilter(image):
    """Team M4 median, then M3 sharpening with k=0.5, isolated from the other branches."""
    clean = enhance(image, 'Median')
    return cv2.addWeighted(clean, 1.5, cv2.GaussianBlur(clean, (5, 5), 0), -0.5, 0)


def pipe_score(reading, truth, true_x):
    """Mirror the team's two separate checks. No read counts as a miss in both."""
    mid, bottom = reading['mid'], reading['x']
    if mid is None or bottom is None:
        return dict(bottom=False, middle=False)
    col = round(mid)
    return dict(bottom=abs(bottom-true_x) < 25,
                middle=bool(0 <= col < truth.shape[1] and truth[truth.shape[0]//2, col] > 0))


class PipeSample:
    """Read the team sample directory or its zip in place. Never extract or execute files."""
    def __init__(self, path):
        self.path = Path(path)
        self.z = None
        if self.path.is_dir():
            self.root = self.path.resolve()
        else:
            self.z = ZipFile(self.path)
            names = self.z.namelist()
            matches = [n for n in names if n.split('/')[-1] == 'ground_truth.csv']
            if len(matches) != 1 or len(set(names)) != len(names):
                self.close()
                raise ValueError('Expected exactly one team sample without duplicate paths.')
            self.prefix = matches[0][:-len('ground_truth.csv')]

    def close(self):
        if self.z:
            self.z.close()

    def read(self, name):
        import re
        if not re.fullmatch(r'(?:images/|test_set/|masks/)?[A-Za-z0-9_-][A-Za-z0-9_.-]*', name):
            raise ValueError('Invalid sample filename.')
        if self.z:
            key = self.prefix+name
            if self.z.getinfo(key).file_size > 8_000_000:
                raise ValueError('Oversized input in the sample.')
            return self.z.read(key)
        src = (self.root/name).resolve()
        if not src.is_relative_to(self.root) or src.stat().st_size > 8_000_000:
            raise ValueError('Invalid input in the sample.')
        return src.read_bytes()

    def rows(self, name):
        return list(csv.DictReader(io.StringIO(self.read(name).decode('utf-8-sig'))))

    def picture(self, name, mask=False):
        a = cv2.imdecode(np.frombuffer(self.read(name), np.uint8), 0 if mask else 1)
        if a is None or a.shape[:2] != (360, 640):
            raise ValueError('This comparison expects aligned 640 × 360 frames and masks.')
        return a

    def index(self, development=False):
        source = self.rows('ground_truth.csv')
        gt = {r['stem']: r for r in source}
        if len(gt) != len(source):
            raise ValueError('Duplicate reference in the sample.')
        if development:
            return [r for r in source if r['split'] == 'train' and r['valid'] == '1']
        index = self.rows('test_set_index.csv')
        ids = [r['stem'] for r in source if r['split'] == 'test' and r['valid'] == '1']
        selected = [ids[i] for i in np.linspace(0, len(ids)-1, min(60, len(ids))).astype(int)]
        conditions = [(w, level) for w in ('blue', 'green', 'cloudy')
                      for level in ('0.2', '0.4', '0.6', '0.8', '1.0')]
        expected = {(s, w, level) for s in selected for w, level in conditions}
        if (len(ids) < 60 or len(index) != 900 or len({r['file'] for r in index}) != 900 or
                {(r['stem'], r['water'], r['level']) for r in index} != expected):
            raise ValueError('Expected 60 distinct valid test sources and 15 variants each.')
        for r in index:
            if r['file'] != f"{r['stem']}_{r['water']}_{r['level']}.jpg":
                raise ValueError('The file and condition do not match.')
            r['x_bottom'] = float(gt[r['stem']]['x_bottom'])
            if not math.isfinite(r['x_bottom']):
                raise ValueError('Missing bottom reference.')
        return index


def pipe_evaluation(sample, development=False):
    """Return anonymous measurements only. Never use reference pixels to propose a location."""
    from collections import Counter
    import hashlib
    reader = PipeSample(sample)
    modes = ([(str(n)+'/'+str(b), (n, b)) for n, b in
              [(31, 181), (61, 181), (91, 181), (91, 241), (101, 321)]]
             if development else [('raw', PIPE_WINDOWS), ('filtered', PIPE_WINDOWS)])
    totals = {name: Counter() for name, _ in modes}
    records = []
    try:
        rows = reader.index(development)
        if not rows:
            raise ValueError('No eligible sample rows.')
        for index, r in enumerate(rows):
            src = reader.picture('images/'+r['stem']+'.jpg' if development else 'test_set/'+r['file'])
            truth = reader.picture('masks/'+r['stem']+'.png', True)
            record = dict(id=index, water=r.get('water'), level=r.get('level'))
            for mode, window in modes:
                frame = pipe_prefilter(src) if mode == 'filtered' else src
                reading, _ = pipe_stages(frame, 'dark', windows=window)
                score = pipe_score(reading, truth, float(r['x_bottom']))
                totals[mode].update(dict(rows=1, **score))
                totals[mode][reading['reason']] += 1
                if not development:
                    record[mode] = dict(reason=reading['reason'], x=reading['x'], mid=reading['mid'],
                                        threshold=reading['threshold'], canny=reading['canny_pixels'],
                                        foreground=reading['foreground'], **score)
            if not development:
                records.append(record)
        return dict(revision=PIPE_REVISION, opencv=cv2.__version__, numpy=np.__version__,
                    source=hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                    scope='training originals' if development else 'indexed water variants',
                    sources=len({r['stem'] for r in rows}), measurements=len(rows),
                    windows=None if development else list(PIPE_WINDOWS),
                    totals=totals, records=records, motor_output=False)
    finally:
        reader.close()


def pipe_picture(frame, polarity, threshold=None, include_images=False):
    """Private file interchange. Opt in to including pixels only on your own computer."""
    reading, stages = pipe_stages(frame, polarity, threshold)
    out = dict(format='pipefollow-1', origin='local', reading=reading, motor_output=False)
    if include_images:
        out['pictures'] = {
            name: png_uri(im if im.ndim == 3 else cv2.cvtColor(im, cv2.COLOR_GRAY2BGR))
            for name, im in stages.items() if name in ('frame', 'gray', 'edges', 'mask')
        }
    return out


def pipe_command(args):
    from zipfile import BadZipFile
    p = argparse.ArgumentParser(description='PipeFollow · read-only image analysis. No hardware commands.')
    choice = p.add_mutually_exclusive_group(required=True)
    choice.add_argument('--pipe-sample', type=Path, help='Sample directory or zip')
    choice.add_argument('--pipe-image', type=Path)
    choice.add_argument('--pipe-case', choices=PIPE_CASES)
    choice.add_argument('--pipe-index', type=int, help='Private local example 0–899 from EVIDENCE_DIP_DATA')
    p.add_argument('--development', action='store_true', help='Training originals only')
    p.add_argument('--polarity', choices=['bright', 'dark'])
    p.add_argument('--threshold', type=float)
    p.add_argument('--include-pixels', action='store_true', help='Embed images for local viewing only')
    p.add_argument('--output', type=Path, help='Must be a new local .json file')
    a = p.parse_args(args)
    try:
        if a.include_pixels and not a.output:
            raise ValueError('Use a new local output file for pictures.')
        if a.pipe_sample:
            if a.include_pixels or a.polarity or a.threshold is not None:
                raise ValueError('The sample comparison uses locked settings and exports no images.')
            out = pipe_evaluation(a.pipe_sample, a.development)
        else:
            if a.development:
                raise ValueError('Use --development only with --pipe-sample.')
            if a.pipe_case:
                frame = pipe_fixture(a.pipe_case)
            elif a.pipe_image:
                frame = cv2.imread(str(a.pipe_image), cv2.IMREAD_COLOR)
            else:
                if not 0 <= a.pipe_index < 900:
                    raise ValueError('Use a case number from 0 to 899.')
                sample = PipeSample(dataset_path())
                try:
                    row = sample.index()[a.pipe_index]
                    frame = sample.picture('test_set/'+row['file'])
                finally:
                    sample.close()
            out = pipe_picture(frame, a.polarity or ('bright' if a.pipe_case else 'dark'),
                               a.threshold, a.include_pixels)
            if a.pipe_case:
                out.update(origin='synthetic', case=a.pipe_case)
        payload = json.dumps(out, allow_nan=False, separators=(',', ':'))
        if a.output:
            if a.output.suffix.lower() != '.json':
                raise ValueError('Choose a new .json output file.')
            with a.output.open('x', encoding='utf8') as f:
                f.write(payload+'\n')
            print('Saved local trace.' if not a.pipe_sample else json.dumps(out['totals']))
        else:
            print(payload)
    except (ValueError, OSError, KeyError, BadZipFile, cv2.error) as exc:
        p.error(str(exc))


if __name__ == '__main__' and any(arg.split('=')[0] in
                                  ('--pipe-case', '--pipe-image', '--pipe-sample', '--pipe-index')
                                  for arg in _academic_sys.argv[1:]):
    pipe_command(_academic_sys.argv[1:])
    raise SystemExit(0)
# CP50 PIPEFOLLOW END


# CP51 RECOVERY BEGIN
# Use the team input after M4 and M3. The CP50 result is always evaluated first.
# The two window sizes, row domain and number of levels are project choices.
RECOVERY_STEPS = ((251, 157, 3), (171, 91, 4))
RECOVERY_PARENT = '4f528339fcfa0abdd53eb97dbc6500d08bb06bd6991ad2b58f7bb19f1ccd30d4'


def darker_levels(row, levels):
    """Lec10 pp.15–17. Repeat the existing two-group calculation inside G2."""
    keep = row
    updates = []
    # Review guard. Less than one intensity level of range after smoothing.
    if float(row.max()-row.min()) < 1:
        return None, updates
    for _ in range(levels):
        cutoff, steps = pipe_threshold(keep)
        if cutoff is None:
            return None, updates
        last = steps[-1]
        updates.append(dict(start=round(steps[0]['T'], 5), iterations=len(steps),
                            T=round(last['T'], 5), high=last['G1'], low=last['G2'],
                            mean1=round(last['mean1'], 5), mean2=round(last['mean2'], 5),
                            next_T=round(cutoff, 5)))
        keep = keep[keep <= cutoff]
        if not keep.size:
            return None, updates
    return cutoff, updates


def pipe_band(frame, window):
    """FULL Lec pp.372, 419–431. Box average on G, with replicated borders."""
    width, height, levels = window
    green = cv2.blur(frame[:, :, 1].astype(np.float32), (width, height),
                     borderType=cv2.BORDER_REPLICATE)
    mask = np.zeros(green.shape, np.uint8)
    mid, bottom = len(green)//2, len(green)-1
    traces = []
    empty = 0
    for y in range(mid, bottom+1):
        cutoff, steps = darker_levels(green[y], levels)
        if cutoff is not None:
            mask[y] = (green[y] <= cutoff).astype(np.uint8)*255
        else:
            empty += 1
        if y in (mid, bottom):
            traces.append(dict(y=y, levels=steps, complete=cutoff is not None))
    # The same connected, unsplit, unclipped crossing must still be present.
    measurement = pipe_measure(mask)
    return dict(window=list(window), thresholds=traces, empty_rows=empty,
                **measurement), dict(green=green, mask=mask)


def recover_filtered(frame, original, windows=RECOVERY_STEPS):
    """Never override an existing reading or choose between two crossings."""
    passes = []
    pixels = {}
    chosen = original
    for window in windows:
        if chosen['x'] is not None or chosen['reason'] == 'multiple_regions':
            break
        chosen, pixels = pipe_band(frame, window)
        passes.append(chosen)
    source = ('held' if chosen['x'] is None else
              'original' if not passes else 'pass'+str(len(passes)))
    return dict(source=source, reason=chosen['reason'], mid=chosen['mid'], x=chosen['x'],
                status=chosen['status'], attempts=passes, motor_output=False,
                human_confirmed=False), pixels


def pipe_recovery(frame, include_images=False):
    """Return the two readings for one local 640 × 360 input. No mask required."""
    require_image(frame)
    if frame.shape != (360, 640, 3):
        raise ValueError('Use a 640 × 360 colour frame. This experiment does not resize inputs.')
    filtered = pipe_prefilter(frame)
    original, views = pipe_stages(filtered)
    new, pixels = recover_filtered(filtered, original)
    result = dict(format='pipe-recovery-1', origin='local', original=original,
                  recovery=new, motor_output=False, human_confirmed=False)
    if include_images:
        merged = dict(frame=frame, filtered=filtered, previous=views['mask'],
                      final=pixels.get('mask', views['mask']))
        if 'green' in pixels:
            merged['green'] = np.rint(pixels['green']).clip(0, 255).astype(np.uint8)
        result['pictures'] = {
            k: png_uri(im if im.ndim == 3 else cv2.cvtColor(im, cv2.COLOR_GRAY2BGR))
            for k, im in merged.items()
        }
    return result


def pipe_outcome(row):
    if row['x'] is None:
        return 'held'
    if row['middle'] and row['bottom']:
        return 'both'
    return 'middle_only' if row['middle'] else 'bottom_only' if row['bottom'] else 'neither'


def recovery_totals(rows):
    """Report the two reference checks separately, including misses and holds."""
    from collections import Counter
    counts = Counter(pipe_outcome(r) for r in rows)
    return dict(total=len(rows), readings=len(rows)-counts['held'],
                middle=counts['middle_only']+counts['both'],
                bottom=counts['bottom_only']+counts['both'],
                **{k: counts[k] for k in ('both', 'middle_only', 'bottom_only', 'neither', 'held')})


def recovery_evaluation(sample, extra=False):
    """Pair by the locked numeric index. Read reference pixels only after localization."""
    import hashlib
    from collections import Counter
    baseline = (HERE/'pipe-study.json').read_bytes()
    if hashlib.sha256(baseline).hexdigest() != RECOVERY_PARENT:
        raise ValueError('The reference CP50 table changed.')
    prior = json.loads(baseline)['records']
    reader = PipeSample(sample)
    before, records = [], []
    ids = {}
    try:
        rows = reader.index()
        if extra:
            indexed = {r['stem'] for r in rows}
            rows = [
                r for r in reader.rows('ground_truth.csv') if r['split'] == 'test'
                and r['valid'] == '1' and r['stem'] not in indexed]
            if len(rows) != 27:
                raise ValueError('Expected 27 additional valid test originals.')
        for i, row in enumerate(rows):
            name = row['stem']
            key = ids.setdefault(name, len(ids)+1)
            src = reader.picture('images/'+name+'.jpg' if extra else 'test_set/'+row['file'])
            trace = pipe_recovery(src)
            first, next_read = trace['original'], trace['recovery']
            truth = reader.picture('masks/'+name+'.png', True)
            x = float(row['x_bottom'])
            if not math.isfinite(x):
                raise ValueError('Non-finite reference value.')
            old = dict(x=first['x'], mid=first['mid'], reason=first['reason'],
                       threshold=first['threshold'], canny=first['canny_pixels'],
                       foreground=first['foreground'], **pipe_score(first, truth, x))
            if not extra and (prior[i]['id'] != i or prior[i]['filtered'] != old or
                              any(prior[i][k] != row[k] for k in ('level', 'water'))):
                raise ValueError('Previous measurement does not match row '+str(i)+'.')
            before.append(old)
            attempts = []
            for a in next_read['attempts']:
                # Only two rows of scalar evidence. Neither images nor masks are exported.
                attempts.append(dict(reason=a['reason'], empty=a['empty_rows'],
                                     bounds=a['crossing'],
                                     rows=[[list(u.values()) for u in r['levels']]
                                           for r in a['thresholds']]))
            current = dict(id=i, group=key, source=next_read['source'], prior=first['reason'],
                           mid=next_read['mid'], x=next_read['x'], reason=next_read['reason'],
                           **pipe_score(next_read, truth, x))
            if not extra:
                current['attempts'] = attempts
            if old['x'] is not None and any(current[k] != old[k] for k in
                                            ('x', 'mid', 'middle', 'bottom', 'reason')):
                raise ValueError('A previous reading changed.')
            records.append(current)
    finally:
        reader.close()
    recovered = [v for v in records if v['prior'] != 'one_region']
    return dict(edition='CP51', parent=RECOVERY_PARENT, revision=PIPE_REVISION,
                input='additional test originals' if extra else 'indexed water variants',
                sources=len(ids), opencv=cv2.__version__, numpy=np.__version__,
                steps=[list(v) for v in RECOVERY_STEPS], motor_output=False,
                columns=['start', 'iterations', 'T', 'high', 'low', 'mean1', 'mean2', 'next_T'],
                rows=[180, 359], before=recovery_totals(before), after=recovery_totals(records),
                prior_holds=recovery_totals(recovered),
                prior_reasons={k: recovery_totals([r for r in recovered if r['prior'] == k])
                               for k in sorted({r['prior'] for r in recovered})},
                remaining=Counter(r['reason'] for r in recovered if r['x'] is None),
                by_pass=Counter(r['source'] for r in recovered),
                records=records if not extra else [])


def recovery_command(args):
    from zipfile import BadZipFile
    parser = argparse.ArgumentParser(description='Paired recovery study. No steering actions.')
    choice = parser.add_mutually_exclusive_group(required=True)
    choice.add_argument('--recovery-sample', type=Path)
    choice.add_argument('--recovery-frame', type=Path)
    choice.add_argument('--recovery-index', type=int)
    parser.add_argument('--additional', action='store_true')
    parser.add_argument('--include-pixels', action='store_true')
    parser.add_argument('--output', type=Path)
    a = parser.parse_args(args)
    try:
        if a.include_pixels and (a.recovery_sample or not a.output):
            raise ValueError('Only a local single-frame JSON file may include pixels.')
        if a.additional and not a.recovery_sample:
            raise ValueError('Use --additional with --recovery-sample.')
        if a.output and (a.output.suffix.lower() != '.json' or a.output.exists()):
            raise ValueError('Choose a new local JSON path.')
        if a.recovery_sample:
            result = recovery_evaluation(a.recovery_sample, a.additional)
        else:
            if a.recovery_frame:
                frame = cv2.imread(str(a.recovery_frame), cv2.IMREAD_COLOR)
            else:
                if not 0 <= a.recovery_index < 900:
                    raise ValueError('Use a case number from 0 to 899.')
                sample = PipeSample(dataset_path())
                try:
                    row = sample.index()[a.recovery_index]
                    frame = sample.picture('test_set/'+row['file'])
                finally:
                    sample.close()
            result = pipe_recovery(frame, a.include_pixels)
        data = json.dumps(result, separators=(',', ':'), allow_nan=False)
        if a.output:
            with a.output.open('x', encoding='utf8', newline='\n') as stream:
                stream.write(data+'\n')
            print(json.dumps(result['prior_holds']) if a.recovery_sample else 'Saved local trace.')
        else:
            print(data)
    except (ValueError, OSError, KeyError, BadZipFile, cv2.error) as exc:
        parser.error(str(exc))


if __name__ == '__main__' and any(arg.split('=')[0] in
                                  ('--recovery-sample', '--recovery-frame', '--recovery-index')
                                  for arg in _academic_sys.argv[1:]):
    recovery_command(_academic_sys.argv[1:])
    raise SystemExit(0)


# M2 | Is the average colour closer to one of the team's simulated references?
# DIP Lec10 p.35. The full frame is our region. This experiment never changes M5.
COLOUR_PIN = '57816ce07818536ce378fdbb5bc5f8a5f8538ec41f7eb705318c786026705a71'


def water_colours():
    import hashlib
    data = (HERE/'water-colours.json').read_bytes()
    if hashlib.sha256(data).hexdigest() != COLOUR_PIN:
        raise ValueError('Unexpected training colour references.')
    source = json.loads(data)
    if source['n'] != 191*640*360 or len(source['conditions']) != 15:
        raise ValueError('Incomplete training colour references.')
    return [dict(water=r['water'], level=r['level'], rgb=[v/source['n'] for v in r['sums']])
            for r in source['conditions']]


def average_rgb(frame):
    """OpenCV stores B, G, R. Reverse the means to match the lecture's RGB order."""
    require_image(frame)
    blue, green, red, _ = cv2.mean(frame)
    return [red, green, blue]


def compare_colours(rgb, references=None):
    """Lec10 p.35. Return colour distances, with no motion or image correction."""
    if len(rgb) != 3 or not all(math.isfinite(x) and 0 <= x <= 255 for x in rgb):
        raise ValueError('Three finite means in the range 0 to 255 are required.')
    rows = []
    for item in water_colours() if references is None else references:
        terms = [(x-y)**2 for x, y in zip(rgb, item['rgb'], strict=True)]
        rows.append(dict(**item, squared=terms, distance=math.sqrt(sum(terms))))
    rows.sort(key=lambda x: x['distance'])
    tie = rows[0]['distance'] == rows[1]['distance']
    return dict(rgb=list(rgb), comparisons=rows, closest=None if tie else rows[0]['water'],
                reference_level=None if tie else rows[0]['level'], motor_output=False)


def colour_evaluation(sample):
    """Use only colour to compare. Reveal the condition label afterwards."""
    from collections import Counter
    reader = PipeSample(sample)
    references = water_colours()
    study = json.loads((HERE/'pipe-study.json').read_bytes())
    cases = []
    try:
        for i, row in enumerate(reader.index()):
            image = reader.picture('test_set/'+row['file'])
            result = compare_colours(average_rgb(image), references)
            if any(study['records'][i][k] != row[k] for k in ('water', 'level')):
                raise ValueError('Inconsistent index.')
            cases.append(dict(id=i, rgb=result['rgb'], closest=result['closest'],
                              reference_level=result['reference_level'],
                              match=row['water'] == result['closest']))
    finally:
        reader.close()
    by_type = {kind: Counter(c['closest'] for c in cases if study['records'][c['id']]['water'] == kind)
               for kind in ('blue', 'green', 'cloudy')}
    return dict(edition='CP51', course='CSE281', program='M2 colour similarity',
                references=COLOUR_PIN, parent=RECOVERY_PARENT, motor_output=False,
                total=len(cases), matches=sum(r['match'] for r in cases),
                by_type=by_type, records=cases)


def colour_command(args):
    from zipfile import BadZipFile
    parser = argparse.ArgumentParser(description='Compare one mean colour with the training references.')
    choice = parser.add_mutually_exclusive_group(required=True)
    choice.add_argument('--water-rgb', type=float, nargs=3, metavar=('R', 'G', 'B'))
    choice.add_argument('--water-frame', type=Path)
    choice.add_argument('--water-sample', type=Path)
    a = parser.parse_args(args)
    try:
        if a.water_sample:
            result = colour_evaluation(a.water_sample)
        elif a.water_frame:
            result = compare_colours(average_rgb(cv2.imread(str(a.water_frame))))
        else:
            result = compare_colours(a.water_rgb)
        print(json.dumps(result, separators=(',', ':'), allow_nan=False))
    except (ValueError, OSError, KeyError, BadZipFile, cv2.error) as exc:
        parser.error(str(exc))


if __name__ == '__main__' and any(arg.split('=')[0] in
                                  ('--water-rgb', '--water-frame', '--water-sample')
                                  for arg in _academic_sys.argv[1:]):
    colour_command(_academic_sys.argv[1:])
    raise SystemExit(0)
# CP51 RECOVERY END


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--evaluate', action='store_true')
    p.add_argument('--study', action='store_true')
    p.add_argument('--trace', action='store_true')
    p.add_argument('--image')
    p.add_argument('--request', type=Path)
    p.add_argument('--mode', default='Neutral')
    p.add_argument('--output', default='restored.jpg')
    a = p.parse_args()
    if a.request:
        read_request(a.request, 'enhance', 'image')
        if not a.image or a.study or a.evaluate or a.trace:
            raise ValueError('Request requires an input image in inference mode only')
    if a.trace:
        print(json.dumps(scientific_trace(), indent=2))
    elif a.study:
        study = engineering_study()
        r = json.loads((HERE / 'results.json').read_text())
        r['engineering_study'] = study
        save_result('engineering.json', r)
        print(json.dumps(
            {k: v for k, v in study.items() if k not in ('rows', 'compression')},
            indent=2
        ))
    elif a.evaluate:
        print(json.dumps(evaluate(), indent=2))
    elif a.image:
        im = cv2.imread(a.image)
        if im is None:
            raise ValueError('Cannot decode input image')
        if Path(a.output).exists():
            raise ValueError('Choose a new output filename to preserve existing files.')
        write_image(a.output, enhance(im, a.mode))
        print(a.output)
    else:
        demo()
