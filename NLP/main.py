"""Mission Intelligence · AIE241 | one course program, three separate decisions.

The classifier suggests a label. The project grammar determines what the software
supports. HuRIC tagging is a separate linguistic experiment. No actuator is used.
Run python main.py --help. The default demonstration performs no training.
"""
import argparse
from collections import Counter
import csv
from datetime import datetime, timezone
from functools import lru_cache
import hashlib
import json
import math
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

HERE = Path(__file__).resolve().parent
CLASSES = ['navigate', 'enhance', 'nav_report', 'vision_report', 'reject']
PAGES = dict(regex='48–61', tokens='62, 65–68, 295', tagging='303–311',
             vectors='265–272', classes='149, 158, 212–213, 243', answers='96–99, 252–255',
             scores='101–104 and the AIE241 final discussion guide p. 4')
SCHEMA = 1


def digest(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def read(path):
    return json.loads(Path(path).read_bytes())


def save(path, data):
    """Review runs are immutable. Use a new directory for another experiment."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('x', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, indent=2, allow_nan=False)
        f.write('\n')


def read_csv(filename):
    with (HERE / filename).open(encoding='utf-8-sig', newline='') as f:
        return list(csv.DictReader(f))


def commands(splits=('train', 'validation', 'test')):
    """The original row index is stable even when a subset is requested."""
    return [dict(r, index=i) for i, r in enumerate(read_csv('commands.csv')) if r['split'] in splits]


def corpus():
    return read_csv('robot_corpus.csv')


def protocol():
    p = read(HERE / 'protocol.json')
    if p['classes'] != CLASSES:
        raise ValueError('Class order mismatch.')
    return p


def token_input(text):
    if not isinstance(text, str) or len(text) > 500 or not text.strip():
        return None
    if any(ord(c) < 32 or ord(c) == 127 for c in text):
        return None
    text = text.replace('’', "'")
    if not re.fullmatch(r"[A-Za-z ']+[!?.]*", text.strip()):
        return None
    cleaned = ' '.join(text.lower().strip().rstrip('!?.').split())
    return cleaned if re.search('[a-z]', cleaned) else None


def tokenize(text):
    return re.findall("[a-z]+(?:'[a-z]+)?", text.lower().replace("’", "'"))

def terms(text, n):
    """A bigram is a pair of adjacent word tokens. Never join two documents."""
    words = tokenize(text)
    return [' '.join(words[i:i+n]) for i in range(len(words)-n+1)]


def fit_words(texts, n):
    df = Counter(w for text in texts for w in sorted(set(terms(text, n))))
    return dict(order=n, documents=len(texts), vocabulary=sorted(df), df=dict(sorted(df.items())))


def vectorise(spec, text, weighted):
    """NLP pp. 265–272. Keep all terms in the TF denominator, even unknown ones."""
    raw = terms(text, spec['order'])
    counts = Counter(raw)
    size = len(raw)
    features = []
    vector = []
    for i, word in enumerate(spec['vocabulary']):
        count = counts[word]
        freq = spec['df'][word]
        tf = count / size if size else 0.0
        idf = math.log10(spec['documents'] / freq)
        value = tf * idf if weighted else count
        vector.append(value)
        if count:
            features.append(dict(term=word, index=i, count=count, df=freq, tf=tf, idf=idf,
                                 tf_idf=tf*idf, value=value))
    return dict(terms=raw, unknown=[w for w in raw if w not in spec['df']],
                size=size, vector=vector, features=features)


def representation(documents, query, n=1):
    """Also used by the original field retrieval code, fitted only on passage titles."""
    spec = fit_words(documents, n)
    return spec['vocabulary'], vectorise(spec, query, False)['vector'], vectorise(spec, query, True)['vector']


def metrics(expected, predicted, labels=CLASSES):
    """Confusion matrix with actual labels in rows. Guide p. 4, lecture pp. 101–104."""
    if not len(expected) or len(expected) != len(predicted):
        raise ValueError('Both lists must have the same nonzero length.')
    pairs = Counter(zip(expected, predicted))
    if any(x not in labels or y not in labels for x, y in pairs):
        raise ValueError('Unknown label.')
    matrix = [[pairs[x, y] for y in labels] for x in labels]
    per = []
    for i, name in enumerate(labels):
        tp = matrix[i][i]
        guesses = sum(row[i] for row in matrix)
        support = sum(matrix[i])
        precision = tp/guesses if guesses else 0.0
        recall = tp/support if support else 0.0
        f1 = 2*precision*recall/(precision+recall) if precision+recall else 0.0
        per.append(dict(label=name, support=support, predicted=guesses, correct=tp, precision=precision,
                        recall=recall, f1=f1))
    correct = sum(row['correct'] for row in per)
    return dict(labels=labels, confusion=matrix, per_class=per, total=len(expected), correct=correct,
                accuracy=correct/len(expected), macro_f1=sum(row['f1'] for row in per)/len(labels))


def fit_classifier(train, validation, name, settings):
    """The three original linear comparisons. Training loss precedes the update.
    Validation loss and both accuracy counts are recorded after that update.
    """
    import torch
    if not train or not validation or any(r['split'] != 'train' for r in train) or any(
            r['split'] != 'validation' for r in validation):
        raise ValueError('Only training and validation are valid fitting inputs.')
    n, weighted = settings['factors'][name]
    cfg = settings['controls']
    spec = fit_words([r['text'] for r in train], n)

    def arrays(rows):
        x = torch.tensor([vectorise(spec, r['text'], weighted)['vector'] for r in rows], dtype=torch.float32)
        return x, torch.tensor([CLASSES.index(r['expected']) for r in rows])

    x, y = arrays(train)
    v, vy = arrays(validation)
    torch.set_num_threads(1)
    torch.manual_seed(cfg['seed'])
    net = torch.nn.Linear(x.shape[1], len(CLASSES))
    optimizer = torch.optim.SGD(net.parameters(), lr=cfg['learning_rate'])
    best = None
    history = []
    for epoch in range(1, cfg['epochs']+1):
        net.train()
        loss = torch.nn.functional.cross_entropy(net(x), y)
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()
        net.eval()
        with torch.no_grad():
            valid = net(v)
            vl = float(torch.nn.functional.cross_entropy(valid, vy))
            history.append(dict(epoch=epoch, train=float(loss.detach()), validation=vl,
                                train_correct=int((net(x).argmax(1) == y).sum()),
                                validation_correct=int((valid.argmax(1) == vy).sum())))
            if best is None or vl < best['validation_loss']:
                best = dict(epoch=epoch, validation_loss=vl, weight=net.weight.tolist(), bias=net.bias.tolist())
    return dict(name=name, spec=spec, weighted=weighted, history=history, **best)


def course_lab():
    """Select and freeze using only the two declared development splits."""
    import torch
    train = commands(('train',))
    validation = commands(('validation',))
    settings = protocol()
    counts = Counter(r['expected'] for r in train)
    winners = [k for k in CLASSES if counts[k] == max(counts.values())]
    models = {k: fit_classifier(train, validation, k, settings) for k in settings['factors']}
    pick = min(models, key=lambda k: models[k]['validation_loss'])
    return dict(schema=SCHEMA, labels=CLASSES, torch=torch.__version__, train=len(train),
                validation=len(validation), prior=dict(counts), ties=winners, majority=winners[0],
                controls=settings['controls'], selected=pick, models=models,
                fitting_rows=[r['index'] for r in train], validation_rows=[r['index'] for r in validation],
                protocol_sha256=digest(HERE/'protocol.json'))


@lru_cache(maxsize=1)
def saved():
    model = read(HERE / 'model.json')
    if model['labels'] != CLASSES or model['protocol_sha256'] != digest(HERE/'protocol.json'):
        raise ValueError('Model and protocol do not match.')
    if 'test' in {r['split'] for r in commands() if r['index'] in model['fitting_rows']+model['validation_rows']}:
        raise ValueError('A held-out row was used during development.')
    return model


def predict(model, text, details=False):
    """Actual score products, bias and five-way Softmax from the frozen coefficients."""
    import numpy as np
    result = vectorise(model['spec'], text, model['weighted'])
    x = np.asarray(result['vector'], dtype=float)
    w = np.asarray(model['weight'], dtype=float)
    b = np.asarray(model['bias'], dtype=float)
    logits = w @ x + b
    p = np.exp(logits-logits.max())
    p /= p.sum()
    answer = dict(label=CLASSES[int(p.argmax())], scores=dict(zip(CLASSES, p.tolist())),
                  model=model['name'], advisory_only=True)
    if details:
        for item in result['features']:
            col = w[:, item['index']]
            item.update(weight=col.tolist(), contribution=(col*item['value']).tolist())
        answer.update(result, width=len(x), intercept=b.tolist(), logits=logits.tolist(),
                      zero_vector=not bool(np.any(x)), selected_epoch=model['epoch'])
    return answer


def learned_intent(text):
    run = saved()
    return predict(run['models'][run['selected']], text)


def language_features(text, name=None):
    run = saved()
    return predict(run['models'][name or run['selected']], text, details=True)


# Question analysis, passage retrieval and answer extraction (pp. 96–99, 252–255).
# The application schema holds six project facts. Matched terms explain a field
# selection and never rank the answers or operate a device.
def evidence_documents():
    # Actual measurements; standalone snapshot is available if other course folders are absent.
    # Text and metadata are data records, not external scientific methods.
    snap = read(HERE / 'evidence.json')
    nr = HERE.parent / 'NN/results.json'
    dr = HERE.parent / 'DIP/results.json'
    n = json.loads(nr.read_text()) if nr.exists() else snap['NN']
    d = json.loads(dr.read_text()) if dr.exists() else snap['DIP']
    if any(n.get(k) != val for k, val in snap['NN'].items()) or any(
            d.get(k) != val for k, val in snap['DIP'].items()):
        raise ValueError('Evidence differs from the reviewed snapshot. Review the new records before retrieval.')
    s = n['selected']
    v = d['summary']['all']
    ns = 'NN/results.json' if nr.exists() else 'NLP/evidence.json:NN'
    ds = 'DIP/results.json' if dr.exists() else 'NLP/evidence.json:DIP'
    h = s['hidden']
    params = 9 * h + 4 if h else 20
    c = sum((sum(row) for row in s['confusion']))
    err = c - sum((row[i] for i, row in enumerate(s['confusion'])))
    comp = d.get('engineering_study', {}).get('compression', [])
    compression_text = 'Compression evidence is unavailable.'
    if comp:
        # A ratio is uncompressed BGR bytes divided by encoded bytes for one image.
        # Give equal weight to the recorded images, not to the size of each file.
        measurements = []
        for quality in (30, 60, 90):
            ratios = [row['ratio'] for row in comp if row['method'] == f'JPEG {quality}']
            if ratios:
                measurements.append(f"Q{quality} {sum(ratios) / len(ratios):.2f}×")
        image_count = len({row['stem'] for row in comp if row['method'].startswith('JPEG ')})
        if measurements:
            compression_text = (
                f"Mean raw / encoded size across {image_count} images. "
                + ", ".join(measurements)
                + ". JPEG is lossy. The RLE byte count is an estimate."
            )
    return [
        dict(
            id='nav_accuracy',
            target='navigation',
            focus='accuracy',
            title='Navigation accuracy test performance',
            text=f"Saved navigation test accuracy {s['test_accuracy']:.2%} on {c} held-out ultrasonic records with {err} classification errors. The rover is untested.",
            source=ns + ':selected'
        ),
        dict(
            id='nav_model',
            target='navigation',
            focus='model',
            title='Navigation network architecture training model',
            text=f"Four input distances, {h} ReLU hidden neurons, four Softmax outputs, {params} trainable parameters. Training/validation/test counts {n['counts']}. Input is ultrasonic-domain data. No motor output.",
            source=ns + ':counts,selected'
        ),
        dict(
            id='nav_limit',
            target='navigation',
            focus='safety',
            title='Navigation safety limitations LiDAR hardware',
            text='No physical rover safety validation. Ultrasound to LiDAR transfer is unverified. The suggestion is for review only. No collision prevention is provided.',
            source=ns + ':protocol'
        ),
        dict(
            id='vision_quality',
            target='visibility',
            focus='quality',
            title='Visibility restoration quality PSNR MSE SSIM',
            text=f"Mean PSNR {v['before'][1]:.2f} to {v['after'][1]:.2f} dB; MSE {v['before'][0]:.2f} to {v['after'][0]:.2f}; SSIM {v['before'][2]:.3f} to {v['after'][2]:.3f}; {v['n']} derived test images.",
            source=ds + ':summary.all'
        ),
        dict(
            id='vision_data',
            target='visibility',
            focus='dataset',
            title='Visibility dataset reference images benchmark',
            text=f"Team underwater images; {v['n']} derived test images in the saved restoration benchmark. Originals are underwater, not clear-water truth. Upstream attribution and human perception improvement are unverified.",
            source=ds + ':protocol'
        ),
        dict(
            id='vision_compression',
            target='visibility',
            focus='compression',
            title='Visibility evidence compression JPEG RLE',
            text=compression_text,
            source=ds + ':engineering_study.compression'
        )
    ]


# 05 | Match domain and focus before reporting a stored fact.
def retrieve(query, target, focus=None):
    # QA module pp.96-99/252-255: question analysis -> candidate retrieval -> answer extraction.
    # Exact field filtering is the application schema, not a claimed learned semantic algorithm.
    # If no explicit focus, return all matching target records; TF-IDF per-term weights explain
    # what query words occur in each candidate. No custom aggregate similarity formula.
    all_docs = evidence_documents()
    titles = [d['title'] for d in all_docs]
    out = []
    for d in all_docs:
        if d['target'] != target or (focus and d['focus'] != focus):
            continue
        vocab, _, tf = representation(titles, d['title'])
        query_words = set(tokenize(query))
        terms = {w: round(x, 6) for w, x in zip(vocab, tf) if w in query_words and x > 0}
        out.append(dict(d, matched_TF_IDF=terms))
    # Stable record order; per-term TF-IDF is explanatory, not a relevance score.
    out.sort(key=lambda d: d['id'])
    return out
# Full-string grammar. Keep QA field selection separate from any learned suggestion.


def _rejected(text, reason):
    return dict(
        input=text if isinstance(text, str) else None,
        tokens=tokenize(text) if isinstance(text, str) else [],
        intent=None,
        target=None,
        status='rejected',
        reason=reason,
        motor_output=False
    )
NAV_FOCUS = {
    'accuracy': set('accurate accuracy performance perform performs errors error predictions correct readings mistakes'.split()),
    'model': set('model network architecture neurons parameters training inputs counts layers'.split()),
    'safety': set('safe safety limitations limitation lidar hardware rover autonomous tested'.split())
}
VIS_FOCUS = {
    'quality': set('quality psnr mse ssim improvement improve performance'.split()),
    'dataset': set('dataset reference images samples benchmark truth'.split()),
    'compression': set('compression jpeg rle bytes size ratio'.split())
}
DOMAINS = {
    'navigation': set('navigation nn wall lidar ultrasonic rover'.split()),
    'visibility': set('visibility dip restoration underwater image images psnr mse ssim jpeg rle'.split())
}
FILLER = set('what how which is are was were did does a an the it its your our of to on for about in at from with and have has use many much following held out test data results recorded classification robot enhancement class total'.split())
NEGATED = set("not never without dont don't cannot cant can't no neither nor except avoid stop cancel halt".split())


def _question(t, answer):
    words = set(t.split())
    nav, vis = (bool(words & vocab) for vocab in DOMAINS.values())
    if nav == vis:
        answer['reason'] = 'Ask about one topic at a time, either navigation or image quality.'
        return answer
    target = 'navigation' if nav else 'visibility'
    groups = NAV_FOCUS if nav else VIS_FOCUS
    allowed = FILLER | DOMAINS[target] | set().union(*groups.values())
    # Context words expand only a read-only lookup. They never become action aliases.
    if nav and 'network' in words:
        allowed.add('neural')
    if vis and words & {'psnr', 'mse', 'ssim', 'quality'}:
        allowed.update(('processed', 'restored'))
    if vis and words & {'compression', 'jpeg', 'rle'} and words & {'size', 'bytes'}:
        allowed.update(('reduce', 'save'))
    if words - allowed:
        answer['reason'] = 'That request is not available in this evidence. Ask a single supported question.'
        return answer
    matches = [k for k, v in groups.items() if words & v]
    # Model is often the subject of an accuracy question, not a request for architecture.
    if nav and 'accuracy' in matches:
        if words & {'rover', 'hardware', 'lidar', 'training', 'autonomous', 'robot'}:
            answer['reason'] = 'Only recorded test accuracy is available. No measured rover or training accuracy is provided.'
            return answer
        if 'model' in matches and 'and' not in words and (not words & {
            'parameters',
            'neurons',
            'architecture',
            'inputs',
            'layers'
        }):
            matches.remove('model')
    if not matches or ('and' in words and (len(matches) < 2 or t.endswith(' and'))):
        answer['reason'] = 'No matching evidence. Try a question about accuracy, architecture, safety or image quality.'
        return answer
    # The documented multi-focus convention includes limitations alongside both requested fields.
    focus = matches[0] if len(matches) == 1 else None
    return _report(answer, t, target, focus)


def _report(answer, t, target, focus):
    passages = retrieve(t, target, focus)
    if not passages:
        answer['reason'] = 'Not available in this evidence.'
        return answer
    answer.update(
        intent='report',
        target=target,
        status='accepted',
        focus=focus or 'all',
        reason='Read-only lookup in the selected evidence.',
        passages=passages
    )
    return answer


def strict_mission(text):
    if token_input(text) is None:
        return _rejected('', 'Use a single English request of 1–500 characters.')
    t = ' '.join(text.lower().replace('’', "'").strip().rstrip('!?.').split())
    answer = _rejected(
        text,
        'Unsupported request. Try “Follow the wall”, “Enhance the image” or “What is navigation accuracy?”'
    )
    if not re.fullmatch("[a-z ']+", t):
        return answer
    prefix = '(?:(?:please|can you|could you|would you) )*'
    tail = '(?: (?:please|now|for me))*'
    if re.fullmatch(prefix + '(?:stop|halt|cancel|cancel (?:the )?(?:request|mission))' + tail, t):
        answer.update(
            intent='cancel',
            status='cancelled',
            reason='Cancelled in software only. No connection to physical motors.'
        )
        return answer
    if set(tokenize(t)) & NEGATED or "n't" in t:
        answer['reason'] = 'Negated or interrupted request. Nothing executed.'
        return answer
    # Only expand a leading interrogative contraction. No global apostrophe removal.
    expanded = re.sub("^(what|how|where)'s ", '\\1 is ', t)
    if expanded != t:
        answer['canonical_text'] = expanded
        answer['corrections'] = [{'from': t.split()[0], 'to': expanded.split()[0] + ' is'}]
    t = expanded
    patterns = [
        (
            'navigate',
            '(?:navigate|follow (?:the )?wall|suggest (?:a |the )?(?:direction|movement|navigation action)|recommend (?:a |the )?(?:direction|movement))',
            'navigation'
        ),
        (
            'enhance',
            '(?:enhance|restore|improve|clarify) (?:the |this |current |the current |the underwater )?(?:image|picture|photo|camera image|underwater image|visibility)',
            'image'
        )
    ]
    for intent, pat, target in patterns:
        if re.fullmatch(prefix + pat + tail, t):
            answer.update(
                intent=intent,
                target=target,
                status='accepted',
                reason='Confirm this exact software request before running it.'
            )
            return answer
    report = re.fullmatch(
        prefix + '(?:show|display|retrieve|give me) (?:the )?(navigation|nn|visibility|dip|image enhancement|restoration) (?:results|report|evidence)' + tail,
        t
    )
    if report:
        target = 'navigation' if report[1] in ('navigation', 'nn') else 'visibility'
        return _report(answer, t, target, None)
    # Keep this branch read-only. Negation has already been checked. Strip
    # only the recognised outer courtesy words, never unknown internal terms.
    query = re.sub('^(?:(?:please|can you|could you|would you) )+', '', t)
    query = re.sub('(?: (?:please|now|for me))+$', '', query)
    lookup = re.fullmatch(
        '(?:show(?: me)?|display|retrieve|give me|tell me(?: about)?|where can (?:we|i) see) ([a-z ]+)',
        query
    )
    if lookup:
        query = lookup[1]
        if set(query.split()) & {'navigate', 'restore', 'enhance', 'improve', 'follow', 'drive', 'move'}:
            return answer
        if not query.startswith(('how ', 'what ', 'which ')):
            query = 'what is ' + query
    if re.fullmatch('(?:what|how|which|is|are|was|were|does|did) [a-z ]+', query):
        return _question(query, answer)
    return answer
# Course pp.48–61: regex substitution and input validation. Explicit domain vocabulary,
# not a general spell checker, edit-distance model, or semantic similarity algorithm.
ALIASES = {
    'enhace': 'enhance',
    'enhnace': 'enhance',
    'enhanc': 'enhance',
    'restor': 'restore',
    'imgae': 'image',
    'iamge': 'image',
    'pictuer': 'picture',
    'visiblity': 'visibility',
    'navgation': 'navigation',
    'navigaton': 'navigation',
    'accurracy': 'accuracy',
    'acuracy': 'accuracy',
    'folow': 'follow',
    'follw': 'follow',
    'recomend': 'recommend',
    'direciton': 'direction',
    'shwo': 'show',
    'reslts': 'results',
    'restoraton': 'restoration',
    'underwatr': 'underwater'
}
# Whole-string rewrites only; never remove unknown tokens or negation.
PARAPHRASES = [
    ('show me how well the robot navigates', 'what is navigation accuracy'),
    ('tell me how accurate (?:your|the) steering predictions are', 'what is navigation accuracy'),
    ('(?:please )?make the murky (?:footage|frame) clearer', 'enhance the image'),
    ('(?:can|could|would) you make the underwater (?:photo|image) less cloudy', 'enhance the image'),
    (
        '(?:please )?(?:can|could|would) you (?:make|help make) (?:the|this) (?:image|picture|photo) clearer',
        'enhance the image'
    ),
    ('(?:please )?make (?:the|this) (?:image|picture|photo) clearer', 'enhance the image'),
    (
        '(?:please )?(?:clean up|clear up|improve the clarity of) (?:the|this) (?:image|picture|photo)',
        'enhance the image'
    ),
    ('(?:please )?(?:tell me|advise me) (?:which way|where) to go', 'suggest a direction'),
    ('(?:please )?(?:give me|show me) (?:a |the )?navigation recommendation', 'suggest a direction'),
    (
        'how accurate (?:is|was) (?:the )?(?:navigation model|network|nn)',
        'what is navigation accuracy'
    ),
    (
        'how well (?:did|does) (?:the )?(?:navigation model|network|nn) perform',
        'what is navigation accuracy'
    ),
    (
        '(?:show me|tell me about) (?:the )?(?:image restoration|image enhancement) results',
        'show visibility results'
    )
]


def mission(text):
    if token_input(text) is None:
        return dict(
            input=text if isinstance(text, str) and len(text) <= 500 else None, tokens=[], status='rejected', intent=None, target=None,
            reason='Invalid input.', motor_output=False
        )
    # Preserve whole-request interpretation. Retain explicit software cancellation.
    baseline = strict_mission(text)
    if baseline['status'] != 'rejected':
        return baseline
    t = re.sub('\\s+', ' ', text.lower().strip().rstrip('!?.')).strip()
    if not re.fullmatch('[a-z ]+', t):
        return baseline
    # No correction around negation, conjunctions, sequences, or unsupported action words.
    if set(t.split()) & {
        'not',
        'never',
        'no',
        'without',
        'dont',
        'cannot',
        'cant',
        'and',
        'or',
        'then',
        'but',
        'except',
        'stop',
        'cancel',
        'halt',
        'move',
        'drive',
        'forward',
        'backward',
        'crack',
        'cracks'
    }:
        return baseline
    changes = []

    def correction(m):
        w = m.group()
        v = ALIASES.get(w, w)
        if v != w:
            changes.append({'from': w, 'to': v})
        return v
    corrected = re.sub('\\b[a-z]+\\b', correction, t)
    canonical = corrected
    for pat, value in PARAPHRASES:
        if re.fullmatch(pat, corrected):
            canonical = value
            break
    if canonical == t:
        return baseline
    result = strict_mission(canonical)
    if result['status'] != 'accepted':
        return baseline
    # Corrected action remains advisory, requiring explicit confirmation at the API/CLI.
    result.update(
        input=text,
        tokens=tokenize(text),
        canonical_text=canonical,
        corrections=changes,
        interpretation='explicit regex vocabulary / full-string paraphrase',
        reason='Interpreted as: ' + canonical + '. ' + result['reason']
    )
    return result


def confirmed_request(state):
    from datetime import datetime, timezone
    if not isinstance(state, dict) or state.get('status') != 'accepted' or state.get('intent') not in ('navigate', 'enhance') or (state.get('motor_output') is not False):
        raise ValueError('Not an advisory request')
    verified = mission(state.get('input'))
    if verified != state:
        raise ValueError('The confirmed text or requested action has changed.')
    return dict(
        state,
        human_confirmed=True,
        schema_version=1,
        issued_at=datetime.now(timezone.utc).isoformat()
    )


def read_advisory_file(path, intent, target):
    """Optional desktop integration only. Validate both schema and interpreted request.
    JSON envelopes are portable, short-lived replay inputs. They do not authenticate
    a person and cannot instruct physical hardware. The browser uses single-use tickets.
    """

    def no_repeat(pairs):
        obj = {}
        for key, value in pairs:
            if key in obj:
                raise ValueError('Duplicate field in advisory request')
            obj[key] = value
        return obj
    if Path(path).stat().st_size > 32000:
        raise ValueError('Request too large')
    record = json.loads(Path(path).read_text(encoding='utf-8'), object_pairs_hook=no_repeat)
    if not isinstance(record, dict):
        raise ValueError('Expected an advisory object')
    try:
        issued = datetime.fromisoformat(record['issued_at'])
        age = (datetime.now(timezone.utc) - issued).total_seconds()
    except (KeyError, TypeError, ValueError, OverflowError) as exc:
        raise ValueError('Missing or invalid request timestamp') from exc
    if not 0 <= age <= 300:
        raise ValueError('Expired or future-dated request. Confirm again.')
    if type(record.get('schema_version')) is not int or record.get('schema_version') != 1 or record.get('human_confirmed') is not True or (record.get('motor_output') is not False) or (record.get('intent') != intent) or (record.get('target') != target):
        raise ValueError('Invalid or unconfirmed advisory request')
    expected = confirmed_request(mission(record.get('input')))
    expected['issued_at'] = record['issued_at']
    if expected != record:
        raise ValueError('Advisory contents disagree with the interpreted request')
    return record


# Independent linguistic experiment. The tags never enter the five-class model.
@lru_cache(maxsize=1)
def huric_rows():
    meta = read(HERE/'HuRIC_full_provenance.json')
    archive = HERE/'HuRIC_full.zip'
    if digest(archive) != meta['sha256'] or meta['sha256'] != '8cd74ab1e78b22f8b2edf3aba3af93acc28e67394989edb877399a07c7200f64':
        raise ValueError('HuRIC archive differs from its pinned source.')
    rows = []
    with zipfile.ZipFile(archive) as z:
        paths = sorted(p for p in z.namelist() if '/en/' in p and p.endswith('.hrc'))
        if len(paths) != meta['english_hrc_files']:
            raise ValueError('English file count mismatch.')
        for path in paths:
            sample = ET.fromstring(z.read(path))
            parts = sample.findall('./commands/command')
            for part in parts:
                tokens = part.findall('tokens/token')
                tagged = [(t.attrib['surface'].lower(), t.attrib['pos']) for t in tokens]
                if not tagged or not all(x and y for x, y in tagged):
                    raise ValueError('Incomplete source annotation in '+path)
                rows.append(dict(id=sample.get('id'), release=path.split('/en/')[1].split('/')[0],
                                 path=path, sentence=part.findtext('sentence'), parts=len(parts),
                                 frames=[x.attrib['name'] for x in part.findall('semantics/frames/frame')],
                                 tagged=tagged, key=tuple(x for x, _ in tagged)))
    return rows


def taggers(train):
    """Default, Unigram and Bigram with backoff, pp. 305 and 307–311."""
    from nltk.tag import DefaultTagger, UnigramTagger, BigramTagger
    frequency = Counter(tag for sent in train for _, tag in sent)
    default = DefaultTagger(frequency.most_common(1)[0][0])
    unigram = UnigramTagger(train, backoff=default)
    bigram = BigramTagger(train, backoff=unigram)
    return {'Default': default, 'Unigram': unigram, 'Bigram + backoff': bigram}


def pos_evaluation(rows):
    """Leave one release out. Compare aligned XML word tags, never intent labels."""
    expected = []
    actual = {}
    folds = []
    samples = []
    for name in sorted({r['release'] for r in rows}):
        test = [r for r in rows if r['release'] == name]
        excluded = {r['key'] for r in test}
        others = [r for r in rows if r['release'] != name]
        fit = [r['tagged'] for r in others if r['key'] not in excluded]
        if not fit or not test:
            raise ValueError('Empty POS split.')
        trained = taggers(fit)
        truth = [pos for row in test for _, pos in row['tagged']]
        expected.extend(truth)
        scores = {}
        local = {k: [] for k in trained}
        for row in test:
            tagged = {k: [tag for _, tag in tagger.tag(list(row['key']))] for k, tagger in trained.items()}
            for k, seq in tagged.items():
                local[k].extend(seq)
            samples.append(dict(release=name, path=row['path'], original=row['sentence'],
                                tokens=row['key'], gold=[p for _, p in row['tagged']], predicted=tagged))
        for key, guesses in local.items():
            actual.setdefault(key, []).extend(guesses)
            hits = sum(a == b for a, b in zip(truth, guesses, strict=True))
            scores[key] = dict(correct=hits, accuracy=hits/len(truth))
        folds.append(dict(held_out_release=name, train_sentences=len(fit), test_sentences=len(test),
                          removed_cross_release_exact_duplicates=len(others)-len(fit), tokens=len(truth),
                          models=scores))
    labels = sorted(set(expected))
    return dict(dataset=read(HERE/'HuRIC_full_provenance.json'), sentences=len(rows),
                unique_token_sequences=len({r['key'] for r in rows}), tokens=len(expected), folds=folds,
                models={k: metrics(expected, values, labels) for k, values in actual.items()}, samples=samples,
                measure='Gold XML tokens. Accuracy counts individual tags. Macro-F1 here averages over POS tags.')


def full_huric_pos_evaluation():
    return pos_evaluation(huric_rows())


@lru_cache(maxsize=4)
def fitted_tags(skip):
    train = [r['tagged'] for r in huric_rows() if r['key'] != skip]
    return len(train), taggers(train)


def live_tags(words):
    key = tuple(words)
    same = key if any(r['key'] == key for r in huric_rows()) else None
    count, models = fitted_tags(same)
    return dict(fitted_sentences=count, excluded=len(huric_rows())-count, used_by_classifier=False,
                source='Display fit on full HuRIC minus any identical token sequences. No gold query label.',
                alternatives={k: [tag for _, tag in t.tag(words)] for k, t in models.items()})


def class_for(result):
    if result['status'] != 'accepted':
        return 'reject'
    if result['intent'] == 'report':
        return 'nav_report' if result['target'] == 'navigation' else 'vision_report'
    return result['intent']


def challenge():
    """Measure out-of-scope refusal on unambiguous original frames only."""
    excluded = {tuple(tokenize(r['text'])) for r in commands()+corpus()}
    physical = set(protocol()['source_challenge']['unsupported_only'])
    why = Counter()
    cases = []
    for r in huric_rows():
        key = tuple(tokenize(r['sentence']))
        if r['parts'] != 1 or len(r['frames']) != 1:
            why['multiple_or_no_frames'] += 1
        elif r['frames'][0] not in physical:
            why['outside_declared_frame_set'] += 1
        elif key in excluded:
            why['prior_text_overlap'] += 1
        else:
            decision = mission(r['sentence'])
            cases.append(dict(path=r['path'], original_frame=r['frames'][0], original_text=r['sentence'],
                              rule_status=decision['status'], suggestion=learned_intent(r['sentence'])['label'],
                              refused=decision['status'] == 'rejected'))
    unique = {tuple(tokenize(r['original_text'])): r for r in cases}
    return dict(rows=len(cases), refused=sum(r['refused'] for r in cases), excluded=dict(why),
                distinct=len(unique), distinct_refused=sum(r['refused'] for r in unique.values()),
                frames=dict(Counter(r['original_frame'] for r in cases)),
                suggestions=dict(Counter(r['suggestion'] for r in cases)), cases=cases,
                limit='Policy check on selected original frames. HuRIC supplies no five-intent ground truth.')


def audit_splits():
    """Descriptive overlap checks only. Do not use this output to change the frozen system."""
    parts = ('train', 'validation', 'test')
    groups = {s: commands((s,)) for s in parts}
    def canonical(s):
        clean = token_input(s)
        if clean is None:
            return tuple(tokenize(s))
        clean = re.sub(r'^(?:(?:please|can you|could you|would you) )+', '', clean)
        clean = re.sub(r'(?: (?:please|now|for me))+$', '', clean)
        return tuple(clean.split())
    def alias(s):
        clean = canonical(s)
        phrase = ' '.join(ALIASES.get(w, w) for w in clean)
        for pattern, value in PARAPHRASES:
            if re.fullmatch(pattern, phrase):
                return tuple(value.split())
        return tuple(phrase.split())
    keys = {'literal': lambda s: s, 'tokens': lambda s: tuple(tokenize(s)),
            'same_bag': lambda s: tuple(sorted(tokenize(s))),
            'courtesy_removed': canonical, 'mapped_paraphrase': alias}
    def bucket(rows, fn):
        out = {}
        for row in rows:
            out.setdefault(fn(row['text']), []).append(row['index'])
        return out
    stats = {}
    pairs = []
    for s, rows in groups.items():
        v = Counter(w for r in rows for w in tokenize(r['text']))
        bi = Counter(w for r in rows for w in terms(r['text'], 2))
        lengths = [len(tokenize(r['text'])) for r in rows]
        stats[s] = dict(rows=len(rows), labels=dict(Counter(r['expected'] for r in rows)),
                        vocabulary=len(v), distinct_bigrams=len(bi), tokens=sum(lengths),
                        shortest=min(lengths), longest=max(lengths), mean_length=sum(lengths)/len(lengths),
                        repeated={k: [a for a in bucket(rows, f).values() if len(a)>1] for k,f in keys.items()})
    for a, b in (('train','validation'), ('train','test'), ('validation','test')):
        shared = {}
        for name, fn in keys.items():
            left, right = bucket(groups[a],fn), bucket(groups[b],fn)
            shared[name] = [{'first':left[k], 'second':right[k]} for k in sorted(left.keys() & right.keys())]
        coverage = {}
        for order in (1, 2):
            seen = {w for r in groups[a] for w in terms(r['text'], order)}
            incoming = [w for r in groups[b] for w in terms(r['text'], order)]
            coverage[str(order)] = dict(shared_terms=len(set(incoming) & seen), total_terms=len(set(incoming)),
                known_occurrences=sum(w in seen for w in incoming), occurrences=len(incoming),
                unseen=sorted(set(incoming)-seen))
        pairs.append(dict(first=a, second=b, overlaps=shared, coverage=coverage))
    return dict(stats=stats, pairs=pairs, origin=sorted({r['source'] for r in commands()}),
                caution='Courtesy stripping, identical word counts and fixed rewrites flag a subset of shared '
                        'phrasing. These checks do not establish independent users or exhaustive paraphrase detection.')


def evaluate(locked=None):
    """Score the two comparison splits only after checkpoint selection has finished."""
    lock = saved() if locked is None else locked
    if lock['selected'] != min(lock['models'], key=lambda k: lock['models'][k]['validation_loss']):
        raise ValueError('The frozen selection disagrees with validation loss.')
    output = {}
    for split in ('validation','test'):
        rows = commands((split,))
        expected = [r['expected'] for r in rows]
        answers = [mission(r['text']) for r in rows]
        predictions = {'Majority': [lock['majority']]*len(rows),
                       'Rules': [class_for(r) for r in answers]}
        for key, model in lock['models'].items():
            predictions[key] = [predict(model, r['text'])['label'] for r in rows]
        records = []
        for i, row in enumerate(rows):
            guess = {k: v[i] for k,v in predictions.items()}
            records.append(dict(row, predictions=guess, status=answers[i]['status'],
                                reason=answers[i]['reason'], correction=answers[i].get('canonical_text'),
                                disagreements=[k for k,v in guess.items() if v!=row['expected']]))
        output[split] = dict(records=records, scores={k:metrics(expected, y) for k,y in predictions.items()})
    return output


def reasons(text, cleaned, rule, predicted):
    """Expose the observed checks. A rejected sentence is never rewritten as an action."""
    words = set(tokenize(cleaned or ''))
    blocked = sorted(w for w in words if w in NEGATED or "n't" in w)
    join = sorted(words & {'and','or','then','but'})
    label = class_for(rule)
    proposed = rule['status']=='accepted' and rule['intent'] in ('navigate','enhance')
    return dict(valid=cleaned is not None, blocking_words=blocked, conjunctions=join,
                rewrites=rule.get('corrections',[]), rule_label=label,
                agrees=None if predicted is None else predicted==label,
                status=rule['status'], reason=rule['reason'], requires_confirmation=proposed,
                report_only=rule.get('intent')=='report', classifier_permission=False)


def scientific_trace(text='What is navigation accuracy?', with_pos=True):
    """Read-only analysis for the website, command line and examiner's notebook."""
    cleaned = token_input(text)
    words = tokenize(text) if cleaned else []
    # The model and grammar see the original wording independently. Corrections
    # are for the bounded parser. They do not change the input to a fitted model.
    models = {k: language_features(text,k) for k in saved()['models']} if cleaned else {}
    chosen = models.get(saved()['selected']) if models else None
    answer = mission(text)
    decision = reasons(text, cleaned, answer, chosen['label'] if chosen else None)
    proposal = None
    if decision['requires_confirmation']:
        proposal = dict(intent=answer['intent'], target=answer['target'],
                        confirmation='required', simulation_only=True, motor_output=False)
    return dict(input=text if isinstance(text,str) and len(text)<=500 else None,
                normalized=cleaned, tokens=words, canonical=answer.get('canonical_text',cleaned),
                tagged=live_tags(words) if with_pos and words else None,
                selected=saved()['selected'], models=models, predicted=chosen['label'] if chosen else None,
                decision=decision, rule=answer, passages=answer.get('passages',[]),
                proposal=proposal, human_confirmed=False, motor_output=False, evidence=PAGES)


def results():
    report = dict(implementation=digest(__file__), model=digest(HERE/'model.json'),
                  files={k: digest(HERE/k) for k in ('commands.csv','protocol.json','HuRIC_full.zip',
                         'robot_corpus.csv','evidence.json','HuRIC_full_provenance.json')},
                  selection=saved()['selected'], audit=audit_splits(), comparisons=evaluate(),
                  challenge=challenge(), pos=full_huric_pos_evaluation())
    return report


def summarise(report):
    print('Fixed comparison on previously observed test rows')
    for name, value in report['comparisons']['test']['scores'].items():
        print(f"{name:16} {value['correct']}/{value['total']}   accuracy {value['accuracy']:.4f}   macro-F1 {value['macro_f1']:.4f}")
    print('HuRIC token counts', {k:v['correct'] for k,v in report['pos']['models'].items()},
          'of', report['pos']['tokens'])
    print('Separate refusal check', report['challenge']['refused'], 'of', report['challenge']['rows'])


def print_trace(trace):
    print('Normalized input',trace['normalized'])
    print('Tokens',trace['tokens'])
    if trace['tagged']:
        print('Separate POS diagnostic', trace['tagged']['alternatives']['Bigram + backoff'])
    if trace['models']:
        chosen = trace['models'][trace['selected']]
        print('Active features', [(f['term'], f['value']) for f in chosen['features']])
        print('Unseen terms',chosen['unknown'])
        print('Advisory prediction',trace['predicted'],chosen['scores'])
    print('Interpreted as',trace['canonical'])
    print('Decision',trace['decision']['rule_label'],trace['decision']['status'],trace['decision']['reason'])
    for hit in trace['passages']:
        print(hit['id'],hit['text'],hit['source'])
    print('Software proposal',trace['proposal'])
    print('motor_output=false')


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    actions = cli.add_mutually_exclusive_group()
    actions.add_argument('--ask', metavar='TEXT', help='Analyse a new English request.')
    actions.add_argument('--demo', action='store_true', help='Prompt for new requests until a blank line.')
    actions.add_argument('--train', metavar='NEW_JSON', help='Fit the three alternatives using CPU PyTorch.')
    actions.add_argument('--evaluate', metavar='NEW_JSON', help='Write the complete review from the frozen model.')
    actions.add_argument('--audit', action='store_true', help='Read-only split and overlap diagnostics.')
    actions.add_argument('--summary', action='store_true', help='Show the saved evaluation.')
    cli.add_argument('--json', action='store_true',help='Print every intermediate in machine-readable form.')
    cli.add_argument('--no-pos', action='store_true',help='Skip the independent tagger for a lightweight trace.')
    cli.add_argument('--save-proposal', metavar='NEW_JSON', help='Confirm interactively before saving an advisory file.')
    args = cli.parse_args()
    if args.save_proposal and args.ask is None:
        cli.error('--save-proposal needs one explicit --ask input.')
    if args.train:
        result = course_lab()
        save(args.train, result)
        print('Selected by validation cross-entropy', result['selected'])
        return
    if args.evaluate:
        report = results()
        save(args.evaluate, report)
        summarise(report)
        return
    if args.audit:
        print(json.dumps(audit_splits(),ensure_ascii=False,indent=2))
        return
    if args.summary:
        report = read(HERE/'results.json')
        if report['model'] != digest(HERE/'model.json') or report['implementation'] != digest(__file__):
            raise ValueError('The report belongs to another revision. Run --evaluate with a new output path.')
        summarise(report)
        return
    while True:
        if args.demo:
            try:
                query = input('Request > ')
            except EOFError:
                break
            if not query:
                break
        else:
            query = args.ask if args.ask is not None else 'Follow the wall'
        trace = scientific_trace(query, with_pos=not args.no_pos)
        if args.json:
            print(json.dumps(trace, ensure_ascii=False, indent=2))
        else:
            print_trace(trace)
        if args.save_proposal:
            if not trace['proposal']:
                cli.error('No actionable proposal. Nothing was saved.')
            if input('Type CONFIRM to save this software proposal only > ') == 'CONFIRM':
                save(args.save_proposal, confirmed_request(trace['rule']))
                print('Advisory file saved. No operation performed.')
            else:
                print('Withheld. No file created.')
        if not args.demo:
            break


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    try:
        main()
    except (ValueError, FileNotFoundError, FileExistsError, ImportError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(2)
