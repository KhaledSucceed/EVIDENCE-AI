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



# 12 | AIE241 · Transformer experiments for human-reviewed ground simulation.
# The original five-label experiment above stays frozen. The separate steering
# data gives an explicit turn a different meaning in this optional mode.
STEERING = HERE / 'steering'
EXPERIMENT_SHA = '71434918f081ba43fa945244354006a43936581794b7976f2753927b38721de8'
CURRENT_MISSION = '012466ab402dc722ebe2c878a0894406e2a3b6b49fbd354d886e5e08f0855766'


def transformer_protocol(task):
    """Return the locked source, class order, and experiment settings."""
    if task not in ('mission', 'steering'):
        raise ValueError('Choose mission or steering.')
    p = STEERING / 'protocol.json'
    if digest(p) != EXPERIMENT_SHA:
        raise ValueError('Transformer protocol changed. Use the matching study version.')
    config = read(p)
    spec = config['experiments'][task]
    if digest(HERE / spec['input']) != spec['sha256']:
        raise ValueError('The command data does not match this experiment.')
    return spec, config['design'], config['training']


def turn_tokens(text):
    """Lecture pp. 48–49, 62 and 68. Explicit vocabulary for a typed demo.
    Arabic phrase choices are authored examples, not a claim of speech support.
    """
    if not isinstance(text, str) or not 1 <= len(text) <= 180:
        raise ValueError('Use a short, typed command.')
    t = text.lower().replace('’', "'")
    t = re.sub(r'[\u064b-\u0652]', '', t).strip(' ')
    if not re.fullmatch(r"[a-zء-غف-ي ']+[.!?؟]?", t):
        raise ValueError('Enter one short English or Arabic request without numbers or extra symbols.')
    parts = re.findall(r"[a-z]+(?:'[a-z]+)?|[ء-غف-ي]+", t)
    if not 1 <= len(parts) <= 16 or ' '.join(parts) != ' '.join(t.rstrip('.!?؟').split()):
        raise ValueError('Use 1 to 16 words, with spaces between them.')
    return parts


def text_units(task, text):
    if task == 'steering':
        return turn_tokens(text)
    if token_input(text) is None:
        raise ValueError('The original five-label study accepts typed English requests.')
    words = tokenize(text)
    if not 1 <= len(words) <= 16:
        raise ValueError('This encoder accepts 1 to 16 words.')
    return words


def transformer_rows(task, split):
    spec, _, _ = transformer_protocol(task)
    index = ('train', 'validation', 'test').index(split)
    data = []
    for i, row in enumerate(read_csv(spec['input'])):
        if row['split'] != split:
            continue
        if row['expected'] not in spec['labels']:
            raise ValueError('Unexpected class label.')
        data.append(dict(row, id=row.get('id', str(i)), words=text_units(task, row['text'])))
    if len(data) != spec['split'][index]:
        raise ValueError('Unexpected split size.')
    return data


def check_turn_splits():
    """A provenance audit only. The learner never receives test examples."""
    parts = {}
    groups = {}
    overlaps = []
    for s in ('train', 'validation', 'test'):
        rows = transformer_rows('steering', s)
        parts[s] = {tuple(r['words']) for r in rows}
        groups[s] = {r['phrase_group'] for r in rows}
        if len(parts[s]) != len(rows):
            raise ValueError('A steering phrase occurred twice.')
    previous = {tuple(tokenize(r['text'])) for r in commands()}
    huric = {tuple(tokenize(r['sentence'])) for r in huric_rows()}
    for i, name in enumerate(parts):
        for other in list(parts)[:i]:
            if parts[name] & parts[other] or groups[name] & groups[other]:
                raise ValueError('A command or left/right template crossed the split.')
        overlaps.extend(parts[name] & (previous | huric))
    if overlaps:
        raise ValueError('A steering example repeats an earlier source.')
    return dict(scope='Exact normalized phrases and declared phrase groups, not semantic independence.',
                rows={s: len(v) for s, v in parts.items()}, groups={s: len(v) for s, v in groups.items()},
                original_command_overlap=0, huric_english_overlap=0)


# 13 | Fit from scratch. The course describes word and position vectors
# (pp. 126–130, 156, 158 and 160), attention (pp. 133–154), shared feed-forward
# layers (p. 157), and encoder-only classification (p. 169). The sizes and
# first-word readout are our choices. This is a compact encoder, not BERT.
def encoder_designs():
    f = STEERING / 'validation-plan.json'
    if digest(f) != 'd3030edce3a3e52647921c41cb05c9559094da157350594dab99658e11810f5a':
        raise ValueError('Unexpected validation settings.')
    return read(f)['designs']


def fit_text_model(task, family, train, validation, configuration=0):
    import torch
    from torch import nn
    if family not in ('encoder', 'counts'):
        raise ValueError('Unknown model family.')
    spec, design, control = transformer_protocol(task)
    variant = encoder_designs()[configuration]
    if configuration:
        design = {**design, **variant}
    if train != transformer_rows(task, 'train') or validation != transformer_rows(task, 'validation'):
        raise ValueError('Only the exact training and validation rows are allowed.')
    if {r['id'] for r in train} & {r['id'] for r in validation}:
        raise ValueError('Row used by two splits.')
    # CP51 SHARED BEGIN
    return _fit_batches(task, family, train, validation, configuration, spec, design, control, variant)


def _fit_batches(task, family, train, validation, configuration, spec, design, control, variant):
    import torch
    from torch import nn
    # CP51 SHARED END
    vocab = sorted({w for r in train for w in r['words']})
    ids = {w: i + 1 for i, w in enumerate(vocab)}
    labels = spec['labels']
    d, heads, hidden = design['width'], design['heads'], design['hidden']
    width = d // heads
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)

    def batch(rows):
        # Positions after the end of a sentence must not enter its attention.
        length = max(len(r['words']) for r in rows)
        numbers = torch.zeros(len(rows), length, dtype=torch.long)
        present = torch.zeros(len(rows), length, dtype=torch.bool)
        counts = torch.zeros(len(rows), len(vocab))
        for i, row in enumerate(rows):
            for j, word in enumerate(row['words']):
                index = ids.get(word, 0)
                numbers[i, j], present[i, j] = index, True
                if index:
                    counts[i, index-1] += 1
        target = torch.tensor([labels.index(r['expected']) for r in rows])
        return (numbers, present, counts), target

    class Encoder(nn.Module):
        def __init__(self):
            super().__init__()
            self.word = nn.Embedding(len(vocab)+1, d, padding_idx=0)
            self.position = nn.Embedding(design['positions'], d)
            # A position never seen in training uses a zero position vector.
            with torch.no_grad():
                self.position.weight.mul_(0.1)
                self.position.weight[max(len(r['words']) for r in train):].zero_()
            self.query = nn.Linear(d, d, bias=False)
            self.key = nn.Linear(d, d, bias=False)
            if configuration:
                # Predeclared initialization choice, applied once before fitting.
                with torch.no_grad():
                    self.query.weight.mul_(variant['query_key_start'])
                    self.key.weight.mul_(variant['query_key_start'])
            self.value = nn.Linear(d, d, bias=False)
            self.project = nn.Linear(d, d, bias=False)
            self.first = nn.Linear(d, hidden)
            self.second = nn.Linear(hidden, d)
            self.out = nn.Linear(d, len(labels))

        def forward(self, numbers, present, counts):
            n, size = numbers.shape
            x = self.word(numbers) + self.position(torch.arange(size))
            def split(layer):
                return layer(x).reshape(n, size, heads, width).transpose(1, 2)
            q, k, v = split(self.query), split(self.key), split(self.value)
            # The unscaled dot products of the worked example on pp. 148–152.
            scores = q @ k.transpose(-1, -2)
            scores = scores.masked_fill(~present[:, None, None, :], -torch.inf)
            weights = torch.softmax(scores, dim=-1)
            joined = (weights @ v).transpose(1, 2).reshape(n, size, d)
            context = self.project(joined)
            y = self.second(torch.relu(self.first(context)))
            return self.out(y[:, 0, :])

    class Counts(nn.Module):
        def __init__(self):
            super().__init__()
            self.out = nn.Linear(len(vocab), len(labels))

        def forward(self, numbers, present, counts):
            return self.out(counts)

    xt, yt = batch(train)
    xv, yv = batch(validation)
    criterion = nn.CrossEntropyLoss()
    candidate = None
    runs = []
    for run, rate in enumerate(control['rates']):
        torch.manual_seed(control['seed'])
        model = Encoder() if family == 'encoder' else Counts()
        optimiser = torch.optim.SGD(model.parameters(), lr=rate, momentum=0)
        history = []
        for epoch in range(1, control['epochs']+1):
            # Only the training loss supplies gradients (lecture p. 212).
            optimiser.zero_grad()
            loss = criterion(model(*xt), yt)
            loss.backward()
            connection = model.out.weight
            with torch.no_grad():
                before = float(connection[0, 0])
                gradient = float(connection.grad[0, 0])
            optimiser.step()
            with torch.no_grad():
                logits, valid = model(*xt), model(*xv)
                measure = dict(epoch=epoch, train_loss=float(criterion(logits, yt)),
                               validation_loss=float(criterion(valid, yv)),
                               train_correct=int((logits.argmax(1) == yt).sum()),
                               validation_correct=int((valid.argmax(1) == yv).sum()),
                               before=before, gradient=gradient, after=float(connection[0, 0]))
                if not all(math.isfinite(x) for x in measure.values()):
                    raise ValueError('Non-finite measurement. Keep the failed run for diagnosis.')
                history.append(measure)
                rank = (measure['validation_loss'], epoch, run)
                if candidate is None or rank < candidate[0]:
                    state = {k: v.detach().clone() for k, v in model.state_dict().items()}
                    candidate = rank, state
        runs.append(dict(rate=rate, history=history))
    (val, epoch, run), state = candidate
    return dict(task=task, family=family, protocol=EXPERIMENT_SHA, data=spec['sha256'],
                labels=labels, vocabulary=vocab, design=design, validation_loss=val,
                run=run, epoch=epoch, rate=runs[run]['rate'], runs=runs,
                parameter_entries=sum(t.numel() for t in state.values()),
                tensors={name: param.tolist() for name, param in state.items()},
                fitting=[r['id'] for r in train], selection=[r['id'] for r in validation],
                update_probe='out.weight[0,0] · before, full training gradient and after',
                test_rows_used_for_fitting_or_selection=0, torch=torch.__version__)


def train_transformers(destination):
    """Save selection and histories without evaluating either test split."""
    path = Path(destination)
    path.mkdir(parents=True, exist_ok=False)
    for task, family in [('steering', 'counts'), ('steering', 'encoder'), ('mission', 'encoder')]:
        trials = []
        choices = encoder_designs() if family == 'encoder' else encoder_designs()[:1]
        for i, variant in enumerate(choices):
            obj = fit_text_model(task, family, transformer_rows(task, 'train'),
                                 transformer_rows(task, 'validation'), i)
            name = task + '-' + family + '-' + variant['id'] + '.json'
            save(path / 'candidates' / name, obj)
            print(task, family, variant['id'], 'epoch', obj['epoch'], 'validation loss',
                  obj['validation_loss'], 'learning rate', obj['rate'], flush=True)
            trials.append((obj['validation_loss'], obj['epoch'], i, obj['run'], name))
        winner = min(trials)
        save(path / (task + '-' + family + '.json'), read(path / 'candidates' / winner[-1]))
    files = {f.name: digest(f) for f in sorted(path.glob('*.json'))}
    save(path/'models.json', dict(files=files, schedule=digest(STEERING/'validation-plan.json'),
                                 experiments=EXPERIMENT_SHA, test_examples_used=0))


# 14 | Inspect the same learned coefficients in the lightweight local Studio.
# This independent NumPy forward pass also exposes every attention row.
def _normalised_exp(a):
    import numpy as np
    terms = np.exp(a - np.max(a, axis=-1, keepdims=True))
    return terms / terms.sum(axis=-1, keepdims=True)


def _forward_text(model, words, inspect=False):
    import numpy as np
    vocab = model['vocabulary']
    lookup = {w: i+1 for i, w in enumerate(vocab)}
    indices = [lookup.get(w, 0) for w in words]
    a = {k: np.asarray(v, dtype=np.float64) for k, v in model['tensors'].items()}
    data = dict(words=list(words), indices=indices, unknown=[w for w, i in zip(words, indices) if i == 0])
    if model['family'] == 'counts':
        features = np.bincount(indices, minlength=len(vocab)+1)[1:]
    else:
        heads = model['design']['heads']
        emb = a['word.weight'][indices]
        pos = a['position.weight'][:len(words)]
        x = emb + pos
        def separate(name):
            y = x @ a[name+'.weight'].T
            return y.reshape(len(words), heads, -1).transpose(1, 0, 2)
        q, k, v = separate('query'), separate('key'), separate('value')
        scores = q @ k.transpose(0, 2, 1)
        weights = _normalised_exp(scores)
        weighted = weights @ v
        joined = weighted.transpose(1, 0, 2).reshape(len(words), -1)
        context = joined @ a['project.weight'].T
        pre = context @ a['first.weight'].T + a['first.bias']
        activated = np.maximum(pre, 0)
        result = activated @ a['second.weight'].T + a['second.bias']
        features = result[0]
        if inspect:
            data.update({k: v.tolist() for k, v in dict(
                embeddings=emb, positions=pos, combined=x, query=q, key=k, value=v,
                dot=scores, attention=weights, weighted=weighted, joined=joined,
                projected=context, preactivation=pre, relu=activated, encoded=result,
                output_weights=a['out.weight'], output_bias=a['out.bias']).items()})
    logits = features @ a['out.weight'].T + a['out.bias']
    probs = _normalised_exp(logits)
    if not np.isfinite(probs).all():
        raise ValueError('Non-finite text model result.')
    pick = int(np.argmax(probs))
    data.update(label=model['labels'][pick], labels=model['labels'], probabilities=probs.tolist(),
                logits=logits.tolist(), task=model['task'], estimator=model['family'])
    return data


def selected_text_model(path, task, family):
    """Verify the protocol, training vocabulary and validation-only choice."""
    obj = read(path)
    spec, design, cfg = transformer_protocol(task)
    allowed = encoder_designs()
    if 'id' in obj['design']:
        variants = [v for v in allowed if v['id'] == obj['design']['id']]
        if not variants or family != 'encoder':
            raise ValueError('Unknown encoder variant.')
        design = {**design, **variants[0]}
    train = transformer_rows(task, 'train')
    valid = transformer_rows(task, 'validation')
    if (obj['family'] != family or obj['task'] != task or obj['protocol'] != EXPERIMENT_SHA
            or obj['data'] != spec['sha256'] or obj['labels'] != spec['labels']
            or obj['design'] != design or obj['test_rows_used_for_fitting_or_selection'] != 0
            or obj['fitting'] != [r['id'] for r in train] or obj['selection'] != [r['id'] for r in valid]
            or obj['vocabulary'] != sorted({w for r in train for w in r['words']})):
        raise ValueError('This checkpoint belongs to another experiment.')
    if [r['rate'] for r in obj['runs']] != cfg['rates']:
        raise ValueError('Unexpected rate comparison.')
    candidates = []
    for i, run in enumerate(obj['runs']):
        if [s['epoch'] for s in run['history']] != list(range(1, cfg['epochs']+1)):
            raise ValueError('Incomplete training history.')
        candidates.extend((r['validation_loss'], r['epoch'], i) for r in run['history'])
    if min(candidates) != (obj['validation_loss'], obj['epoch'], obj['run']):
        raise ValueError('The selected epoch is not the validation minimum.')
    return obj


@lru_cache(maxsize=3)
def text_checkpoint(task='steering', family='encoder'):
    file = task + '-' + family + '.json'
    registry = read(STEERING/'models.json')
    path = STEERING / file
    if digest(path) != registry['files'].get(file):
        raise ValueError('Text checkpoint mismatch. Restore the reviewed archive.')
    return selected_text_model(path, task, family)


def transformer_trace(text, task='steering'):
    model = text_checkpoint(task)
    reply = _forward_text(model, text_units(task, text), True)
    reply.update(text=text, epoch=model['epoch'], rate=model['rate'], selected_by='validation loss',
                 model=read(STEERING/'models.json')['files'][task+'-encoder.json'],
                 requires_confirmation=True, motor_output=False)
    return reply


# 15 | A conservative language boundary, independent of the learned scores.
# Only exact positive command shapes can pass. A mismatch vetoes the model.
# These are simulation interface rules, not movement labels in commands.csv.
_DIRECTION_EN = (
    r"(?:(?:please|can you|could you) )?(?:(?:turn|steer|go|head|move)"
    r"(?: a little)?(?: to the)?|take(?: a| the)?|make a) {side}(?: turn)?"
    r"(?: please| now)?"
)
_DIRECTION_AR = (
    r"(?:(?:لو سمحت|ممكن|عايزك) )?(?:لف|تلف|خد|تاخد|روح|اتجه|خليك)"
    r"(?: ناحية| على)? (?:ال)?{side}(?: دلوقتي| لو سمحت)?"
)
_FORWARD = (
    r"(?:(?:please|can you) )?(?:(?:go|move|drive|continue|keep going|keep moving)"
    r"(?: directly)? )?(?:forward|straight|straight ahead|ahead)(?: please| now)?"
    r"|(?:(?:لو سمحت|ممكن) )?(?:(?:امشي|تمشي|كمل|اتحرك|روح) )?"
    r"(?:قدام|على طول|للأمام|اتقدم)(?: بس| دلوقتي| لو سمحت)?"
)
_FOLLOW = (
    r"(?:(?:please|can you) )?(?:follow (?:along )?the wall|track the wall|drive along the wall"
    r"|use wall following|follow the sensor (?:advice|readings)|use the (?:measured )?(?:sensors|distances)"
    r"|(?:choose|navigate) (?:using|by) (?:the )?(?:distance|distances|sensors)"
    r"|drive by the sensors|let the sensors (?:guide you|choose))(?: now| please| for me)?"
    r"|(?:لو سمحت )?(?:اتبع (?:الحيطة|الحائط|قراءة الحساسات)|(?:امشي|خليك|خليك ماشي) جنب (?:الحيطة|الحائط)"
    r"|(?:امشي|حدد الاتجاه|اختار) حسب (?:المسافة|المسافات|الحساسات)|استخدم الحساسات|سيب الحساسات تختار)(?: دلوقتي)?"
)


def turn_guard(trace):
    """A grammar can withhold permission but never insert a direction."""
    candidate = trace['label']
    phrase = ' '.join(trace['words'])
    if trace['unknown']:
        return dict(eligible=False, reason='Unknown words in this request. No simulated route is available.')
    if candidate in ('hold', 'reject'):
        return dict(eligible=False, reason='The model proposed a stop or refused the instruction.')
    if candidate in ('left', 'right'):
        ar = 'شمال' if candidate == 'left' else 'يمين'
        agrees = (re.fullmatch(_DIRECTION_EN.format(side=candidate), phrase)
                  or re.fullmatch(_DIRECTION_AR.format(side=ar), phrase))
    else:
        agrees = candidate in ('forward', 'follow') and re.fullmatch(
            _FORWARD if candidate == 'forward' else _FOLLOW, phrase)
    if not agrees:
        return dict(eligible=False, reason='The full request does not support this one model choice.')
    return dict(eligible=True, reason='One supported instruction agrees with the encoder.')


def ground_language(text):
    data = transformer_trace(text)
    result = turn_guard(data)
    return dict(encoder=data, language=result, proposed=data['label'] if result['eligible'] else None,
                human_confirmed=False, motor_output=False)

# 16 | Read-only evaluation. Never update a parameter or choose a run here.
def compare_transformers():
    manifest = read(STEERING/'models.json')
    if manifest['experiments'] != EXPERIMENT_SHA or manifest['schedule'] != digest(STEERING/'validation-plan.json'):
        raise ValueError('A different training comparison supplied the models.')
    report = dict(implementation=digest(__file__), models=manifest, data_audit=check_turn_splits(),
                  original_mission_model=digest(HERE/'model.json'), motor_output=False,
                  scope='Authored text only. The steering language check is a project constraint, not an independent learned result.')
    for task in ('steering', 'mission'):
        encoder = text_checkpoint(task)
        train = transformer_rows(task, 'train')
        labels = encoder['labels']
        frequencies = Counter(r['expected'] for r in train)
        majority = max(labels, key=frequencies.get)
        comparison = dict(counts=dict(frequencies), majority=majority)
        if task == 'steering':
            baseline = text_checkpoint(task, 'counts')
        else:
            original = saved()['models']
        for split in ('validation', 'test'):
            records = []
            for r in transformer_rows(task, split):
                trace = _forward_text(encoder, r['words'])
                predictions = {'Majority': majority, 'Transformer': trace['label']}
                row = dict(id=r['id'], text=r['text'], expected=r['expected'],
                           predictions=predictions, probabilities=trace['probabilities'],
                           unknown=trace['unknown'])
                if task == 'steering':
                    predictions['BoW'] = _forward_text(baseline, r['words'])['label']
                    row['language'] = r['language']
                    row['eligible'] = turn_guard(trace)['eligible']
                else:
                    predictions.update({k: predict(v, r['text'])['label'] for k, v in original.items()})
                    predictions['Rules'] = class_for(mission(r['text']))
                records.append(row)
            def score(rows, model):
                return metrics([r['expected'] for r in rows],
                               [r['predictions'][model] for r in rows], labels)
            scores = {k: score(records, k) for k in records[0]['predictions']}
            detail = dict(records=records, scores=scores,
                          mistakes=[r['id'] for r in records if r['predictions']['Transformer'] != r['expected']])
            if task == 'mission':
                historical = read(HERE/'results.json')['comparisons'][split]['scores']
                if not all(scores[name] == original_score for name, original_score in historical.items()):
                    raise ValueError('Existing mission scores no longer match the retained results.')
            else:
                detail['by_language'] = {
                    language: score([r for r in records if r['language'] == language], 'Transformer')
                    for language in ('ar', 'en')}
                supported = [r for r in records if r['expected'] not in ('hold', 'reject')]
                withheld = [r for r in records if r['expected'] in ('hold', 'reject')]
                allowed = [r for r in records if r['eligible']]
                detail['language_check'] = dict(
                    may_reach_review=len(allowed), movement_requests=len(supported),
                    correct_eligible=sum(r['eligible'] and r['predictions']['Transformer'] == r['expected'] for r in supported),
                    wrong_eligible=[r['id'] for r in allowed if r['predictions']['Transformer'] != r['expected']],
                    withheld_requests=len(withheld), incorrectly_admitted=sum(r['eligible'] for r in withheld),
                    note='Before any range check. This is not classifier accuracy, a driving test or a safety guarantee.')
            comparison[split] = detail
        report[task] = comparison
    return report


# 17 | Structured inspection. The Transformer suggests a class. The existing
# whole-request rules can withhold that suggestion or supply the exact target.
# These interface checks are separate from the classifier scores above.
def inspection_language(text):
    trace = transformer_trace(text, 'mission')
    rule = mission(text)
    proposed = trace['label']
    interpreted = class_for(rule)
    request = None
    if rule['status'] != 'accepted' or interpreted == 'reject':
        reason = 'The full request was refused or cancelled.'
    elif proposed != interpreted:
        reason = 'The Transformer and full request disagree. Withhold this suggestion.'
    elif trace['unknown'] and proposed in ('navigate', 'enhance'):
        reason = 'A word is outside the training vocabulary. Withhold the action.'
    else:
        # Only fields already obtained from this exact input are presented.
        request = dict(label=proposed, intent=rule['intent'], target=rule['target'],
                       mode='read_only' if rule['intent'] == 'report' else 'advisory',
                       motor_output=False)
        reason = 'Model and bounded interpretation agree.'
    return dict(encoder=trace, language=dict(eligible=request is not None, reason=reason),
                rule=rule, rule_label=interpreted, request=request,
                proposed=request['label'] if request else None,
                human_confirmed=False, motor_output=False)


def encoder_command():
    """An explicit, disjoint classroom mode. It never confirms any movement."""
    cli = argparse.ArgumentParser(description='AIE241 · Transformer classification and ground mode. No hardware.')
    sub = cli.add_mutually_exclusive_group(required=True)
    sub.add_argument('--inspect-request', metavar='TEXT', help='Interpret a mission request using both checks.')
    sub.add_argument('--steer', metavar='TEXT', help='Inspect a typed ground request. No vehicle output.')
    sub.add_argument('--encoder', metavar='TEXT', help='Replay the separate five-label mission classifier.')
    sub.add_argument('--fit-encoders', metavar='NEW_DIR', help='Run the fixed training and validation comparisons.')
    sub.add_argument('--test-encoders', metavar='NEW_JSON', help='Score the retained models without training.')
    sub.add_argument('--audit-steering', action='store_true', help='Check split identities and exact overlap.')
    cli.add_argument('--json', action='store_true', help='Include actual tensor values for a typed request.')
    args = cli.parse_args()
    if args.fit_encoders:
        train_transformers(args.fit_encoders)
        return
    if args.test_encoders:
        payload = compare_transformers()
        save(args.test_encoders, payload)
        for t in ('steering', 'mission'):
            print(t, {k: (v['correct'], v['total']) for k, v in payload[t]['test']['scores'].items()})
        return
    if args.audit_steering:
        print(json.dumps(check_turn_splits(), indent=2))
        return
    if args.inspect_request is not None:
        data = inspection_language(args.inspect_request)
        summary = data['encoder']
    elif args.steer is not None:
        data = ground_language(args.steer)
        summary = data['encoder']
    else:
        data = summary = transformer_trace(args.encoder, 'mission')
    if args.json:
        print(json.dumps(data, ensure_ascii=False, indent=2, allow_nan=False))
    else:
        print('Words', summary['words'])
        print('Transformer', summary['label'], dict(zip(summary['labels'], summary['probabilities'])))
        if args.steer is not None or args.inspect_request is not None:
            print('Language review', data['language'])
        if args.inspect_request is not None:
            print('Structured request', data['request'])
        print('No confirmation or movement. motor_output=false')


def main_with_transformer():
    if '--summary' in sys.argv[1:] and set(sys.argv[1:]) <= {'--summary', '--json', '--no-pos'}:
        legacy = read(HERE/'results.json')
        if (legacy['model'] != digest(HERE/'model.json') or legacy['implementation'] != CURRENT_MISSION
                or digest(HERE/'results.json') != '887f92a29f77e5a0d50434c9eb4dc29bf1a34cb8f875576ccd738ebb8a3a4a6d'):
            raise ValueError('Check the original Mission Intelligence evidence.')
        if '--json' in sys.argv[1:]:
            print(json.dumps(legacy, ensure_ascii=False, allow_nan=False))
            return
        print('Retained five-label study. Source version', CURRENT_MISSION[:12])
        summarise(legacy)
    elif sys.argv[1:2] in (['--help'], ['-h']):
        print('Typed experiments: --inspect-request TEXT | --steer TEXT | --encoder TEXT [--json]')
        print('Reproduction: --audit-steering | --fit-encoders NEW_DIR | --test-encoders NEW_JSON')
        main()
    elif any(k.split('=')[0] in ('--inspect-request', '--steer', '--encoder', '--fit-encoders', '--test-encoders', '--audit-steering')
             for k in sys.argv[1:]):
        encoder_command()
    else:
        main()

# CP50 LANGUAGE BEGIN
# New-input discussion lab. The saved training, rule study and test predictions stay intact.
# NLP Full Lec pp.48–62, 68, 101–104, 143–160, 169, 265–272. Final guide pp.3–4.
PRACTICE_PAIRS = (
    ('Suggest a navigation action now', 'navigate'),
    ('Improve the picture', 'enhance'),
    ('Display the navigation report now', 'nav_report'),
    ('Show the restoration results for me', 'vision_report'),
)


def discussion_policy():
    """The live lab admits a narrow subset of the existing full requests for review.
    It never autocorrects, chooses a target from a score, or submits a command.
    This table also supplies the browser's full-string regular expressions.
    """
    start = r'(?:(?:please|can you|could you|would you) )*'
    end = r'(?: (?:please|now|for me))*'
    report = r'(?:show|display|retrieve|give me) (?:the )?'
    inspection = {
        'navigate': r'(?:navigate|follow (?:the )?wall|suggest (?:a |the )?(?:direction|movement|navigation action)|recommend (?:a |the )?(?:direction|movement))',
        'enhance': r'(?:enhance|restore|improve|clarify) (?:the |this |current |the current |the underwater )?(?:image|picture|photo|camera image|underwater image|visibility)',
        'nav_report': report + r'(?:navigation|nn) (?:results|report|evidence)',
        'vision_report': report + r'(?:visibility|dip|image enhancement|restoration) (?:results|report|evidence)',
    }
    steering = {'forward': _FORWARD, 'follow': _FOLLOW}
    for side, ar in (('left', 'شمال'), ('right', 'يمين')):
        steering[side] = _DIRECTION_EN.format(side=side)+'|'+_DIRECTION_AR.format(side=ar)
    return dict(mission={k: start+v+end for k, v in inspection.items()}, steering=steering,
                stop=['stop', 'cancel', 'halt', 'قف', 'اوقف', 'وقف', 'استنى'],
                negative=sorted((NEGATED-{'stop', 'cancel', 'halt'}) |
                                {'لا', 'متلفش', 'ماتلفش', 'مش', 'ممنوع', 'بلاش', 'متتحركش'}),
                compound=['and', 'or', 'then', 'but', 'ثم', 'او', 'أو', 'وبعدين',
                          'ووقف', 'و', 'ولف', 'وشمال', 'ويمين'],
                clarify=['navigation', 'visibility', 'image', 'picture', 'report', 'results',
                         'enhance', 'restore', 'direction', 'left', 'right', 'شمال', 'يمين'])


def discussion_gate(trace):
    """Separate veto reasons from the unaltered probability distribution."""
    policy = discussion_policy()
    words = trace['words']
    sentence = ' '.join(words)
    signals = {k: [w for w in words if w in policy[k] or (k == 'negative' and w.endswith("n't"))]
               for k in ('stop', 'negative', 'compound')}
    matches = [label for label, pattern in policy[trace['task']].items() if re.fullmatch(pattern, sentence)]
    if signals['negative']:
        reason = 'negation'
    elif signals['compound']:
        reason = 'compound'
    elif signals['stop']:
        reason = 'stop'
    elif trace['unknown']:
        reason = 'unknown'
    elif len(matches) != 1:
        reason = 'ambiguous' if any(w in policy['clarify'] for w in words) else 'unsupported'
    elif trace['label'] in ('reject', 'hold'):
        reason = 'refusal'
    elif matches[0] != trace['label']:
        reason = 'disagreement'
    else:
        reason = 'agreement'
    eligible = reason == 'agreement'
    return dict(reason=reason, status='review' if eligible else 'withhold', signals=signals,
                matched=matches[0] if len(matches) == 1 else None,
                advisory=trace['label'] if eligible else None, motor_output=False,
                human_confirmed=False)


def discussion_models(task):
    if task not in ('mission', 'steering'):
        raise ValueError('Choose mission or steering.')
    if task == 'mission':
        if digest(HERE/'model.json') != read(HERE/'results.json')['model']:
            raise ValueError('Unexpected inspection baseline.')
        baseline = saved()['models']['BoW']
    else:
        baseline = text_checkpoint('steering', 'counts')
    return text_checkpoint(task), baseline


def discussion_trace(text, task='mission', models=None, detail=True):
    """One complete forward pass per frozen classifier. Do not infer on corrected text."""
    words = text_units(task, text)
    if task == 'mission' and token_input(text) != ' '.join(words):
        raise ValueError('Separate words with spaces. Check the apostrophes.')
    encoder, baseline = models if models is not None else discussion_models(task)
    raw = _forward_text(encoder, words, detail)
    if task == 'mission':
        bow = predict(baseline, text, detail)
        count = dict(label=bow['label'], probabilities=[bow['scores'][label] for label in CLASSES])
        if detail:
            count.update(features=bow['features'], logits=bow['logits'], bias=bow['intercept'])
    else:
        count = _forward_text(baseline, words)
        if detail:
            count['bias'] = baseline['tensors']['out.bias']
            count['features'] = []
            for rank, word in enumerate(baseline['vocabulary']):
                if word in words:
                    weight = [row[rank] for row in baseline['tensors']['out.weight']]
                    count['features'].append(dict(term=word, index=rank, count=words.count(word),
                                                  weight=weight, contribution=[x*words.count(word) for x in weight]))
    return dict(text=text, normalized=' '.join(words), task=task, counts=count,
                encoder=raw, decision=discussion_gate(raw), human_confirmed=False, motor_output=False)


def discussion_study():
    """Recompute held-out scores separately from eight extra unscored practice inputs."""
    report = dict(implementation=digest(Path(__file__)), models=read(STEERING/'models.json')['files'],
                  bow=digest(HERE/'model.json'), motor_output=False, practice=[])
    for task in ('mission', 'steering'):
        pair = discussion_models(task)
        labels = pair[0]['labels']
        rows = transformer_rows(task, 'test')
        observations = []
        for row in rows:
            result = discussion_trace(row['text'], task, pair, False)
            observations.append(dict(id=row['id'], expected=row['expected'], counts=result['counts']['label'],
                                     encoder=result['encoder']['label'], decision=result['decision']))
        scores = {k: metrics([r['expected'] for r in observations], [r[k] for r in observations], labels)
                  for k in ('counts', 'encoder')}
        supported = [r for r in observations if r['expected'] not in ('reject', 'hold')]
        blocked = [r for r in observations if r['expected'] in ('reject', 'hold')]
        reviewed = [r for r in observations if r['decision']['status'] == 'review']
        report[task] = dict(scores=scores, observations=observations,
                            review=dict(eligible=len(reviewed), supported=len(supported),
                                        withheld_supported=sum(r not in reviewed for r in supported),
                                        required_holds=len(blocked),
                                        incorrect_admissions=sum(r in reviewed for r in blocked),
                                        incorrect_suggestions=sum(r['expected'] != r['decision']['advisory']
                                                                  for r in reviewed)))
    models = discussion_models('mission')
    seen = {tuple(tokenize(r['text'])) for r in commands()}
    for sentence, intended in PRACTICE_PAIRS:
        records = []
        for prompt, target in ((sentence, intended), ('Do not '+sentence.lower(), 'reject')):
            if tuple(tokenize(prompt)) in seen:
                raise ValueError('A practice input duplicates a study sentence.')
            seen.add(tuple(tokenize(prompt)))
            row = discussion_trace(prompt, models=models, detail=False)
            records.append(dict(expected=target, **row))
        # Guide pp.3–4. Remove one token for a controlled inference comparison.
        # Never forward the modified sentence to the request interpreter.
        words = records[1]['encoder']['words']
        assert words[1] == 'not'
        altered = words[:1]+words[2:]
        drop = _forward_text(models[0], altered)
        other = predict(models[1], ' '.join(altered))
        report['practice'].append(dict(pair=records, omit_not=dict(
            words=altered, encoder=drop['label'], probabilities=drop['probabilities'],
            counts=other['label'], scores=other['scores'], motor_output=False)))
    return report


def discussion_command(args):
    p = argparse.ArgumentParser(description='Frozen classifiers, language checks and a private discussion trace.')
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument('--language', metavar='TEXT')
    mode.add_argument('--language-study', action='store_true')
    p.add_argument('--task', choices=('mission', 'steering'), default='mission')
    p.add_argument('--detail', action='store_true', help='Include every activation of the supplied example')
    p.add_argument('--output', type=Path, help='New local JSON file only')
    a = p.parse_args(args)
    try:
        if a.language_study and (a.detail or a.task != 'mission'):
            raise ValueError('The comparison includes both tasks and uses a fixed output format.')
        result = discussion_study() if a.language_study else discussion_trace(a.language, a.task, detail=a.detail)
        payload = json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(',', ':'))
        if a.output:
            if a.output.suffix.lower() != '.json':
                raise ValueError('Choose a new .json file.')
            with a.output.open('x', encoding='utf-8') as f:
                f.write(payload+'\n')
            print('Saved local language trace.')
        else:
            print(payload)
    except (ValueError, OSError) as exc:
        p.error(str(exc))


if __name__ == '__main__' and any(arg.split('=')[0] in ('--language', '--language-study')
                                  for arg in sys.argv[1:]):
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    discussion_command(sys.argv[1:])
    raise SystemExit(0)
# CP50 LANGUAGE END


# CP51 NEGATION BEGIN
# 19 | Supervised examples in pairs (discussion guide pp. 2–4). The labels
# are in the CSV. No token, cue list or veto is consulted when scoring.
PAIRS = HERE / 'negation'
PAIR_LOCK = '4b4ae319d9025e40b69162157cf34a74829a3456aea249543423b1876c2fd241'


def pair_plan():
    path = PAIRS / 'protocol.json'
    if digest(path) != PAIR_LOCK:
        raise ValueError('The supervised comparison plan changed.')
    return read(path)


def pair_rows(task, split):
    plan = pair_plan()
    spec, _, _ = transformer_protocol(task)
    filename = 'negation/' + split + '.csv'
    if split not in plan['files'] or digest(HERE / filename) != plan['files'][split]:
        raise ValueError('Expected the locked training or validation pairs.')
    rows = []
    for r in read_csv(filename):
        if r['task'] != task:
            continue
        if r['split'] != split or r['expected'] not in spec['labels']:
            raise ValueError('Unexpected split or class.')
        rows.append(dict(r, id=r['pair'] + '-' + r['form'], words=text_units(task, r['text'])))
    if len(rows) != {'train': 64, 'validation': 16}[split]:
        raise ValueError('Incomplete paired set.')
    return rows


def paired_batches(task, experiment):
    plan = pair_plan()
    if experiment not in plan['experiments']:
        raise ValueError('Unknown experiment.')
    train = transformer_rows(task, 'train')
    if experiment != 'original_training':
        train += pair_rows(task, 'train')
    val = transformer_rows(task, 'validation') + pair_rows(task, 'validation')
    if {r['id'] for r in train} & {r['id'] for r in val}:
        raise ValueError('Row used twice.')
    if {tuple(r['words']) for r in train} & {tuple(r['words']) for r in val}:
        raise ValueError('Training and validation text overlap.')
    return train, val


def fit_negation(out):
    """Replay the locked comparison. This path never opens the new challenge."""
    plan = pair_plan()
    folder = Path(out)
    folder.mkdir(parents=True, exist_ok=False)
    records = {}
    designs = encoder_designs()
    for task, setting in plan['designs'].items():
        spec, design, control = transformer_protocol(task)
        i = next(j for j, v in enumerate(designs) if v['id'] == setting)
        for experiment in plan['experiments']:
            train, val = paired_batches(task, experiment)
            family = 'counts' if experiment == 'paired_counts' else 'encoder'
            model = _fit_batches(task, family, train, val, i, spec,
                                 {**design, **designs[i]}, control, designs[i])
            model.update(extension=PAIR_LOCK, experiment=experiment,
                         extensions_used=['validation'] if experiment == 'original_training'
                         else ['train', 'validation'])
            name = task + '-' + experiment + '.json'
            path = folder / name
            with path.open('x', encoding='utf-8', newline='\n') as f:
                json.dump(model, f, ensure_ascii=False, separators=(',', ':'), allow_nan=False)
                f.write('\n')
            records[name] = digest(path)
            print(name, 'rate', model['rate'], 'epoch', model['epoch'],
                  'validation loss', model['validation_loss'], flush=True)
    save(folder / 'models.json', dict(lock=PAIR_LOCK, sha256=records))


# 20 | Evaluate the raw top label. The optional review decision is a separate
# operation and never changes a prediction or an experimental score.
PAIR_MODELS = 'fe2d54ba915c5f78ad38fd76dcb52c2892ee65380da83303fad307fb0c186a47'
PAIR_CHALLENGE = '580a00badaa97c9cd07fdb257ded12629dc37f73b600ef3f3e3e62a668afa6cf'


def paired_model(task, experiment='paired_encoder', folder=None):
    """Validate the development data and the selected run, including controls."""
    plan = pair_plan()
    train, val = paired_batches(task, experiment)
    spec, design, cfg = transformer_protocol(task)
    chosen = next(v for v in encoder_designs() if v['id'] == plan['designs'][task])
    root = PAIRS if folder is None else Path(folder)
    registry = root / 'models.json'
    if folder is None and digest(registry) != PAIR_MODELS:
        raise ValueError('Changed model registry.')
    files = read(registry)
    name = task + '-' + experiment + '.json'
    if files['lock'] != PAIR_LOCK or files['sha256'].get(name) != digest(root / name):
        raise ValueError('Changed model or experiment plan.')
    model = read(root / name)
    expected = dict(task=task, family='counts' if experiment == 'paired_counts' else 'encoder',
                    protocol=EXPERIMENT_SHA, data=spec['sha256'], labels=spec['labels'],
                    design={**design, **chosen}, test_rows_used_for_fitting_or_selection=0,
                    experiment=experiment, extension=PAIR_LOCK,
                    fitting=[r['id'] for r in train], selection=[r['id'] for r in val],
                    vocabulary=sorted({w for r in train for w in r['words']}))
    if any(model.get(k) != v for k, v in expected.items()):
        raise ValueError('Unexpected checkpoint metadata, split or vocabulary.')
    order = [(s['validation_loss'], s['epoch'], i) for i, run in enumerate(model['runs'])
             for s in run['history']]
    if ([r['rate'] for r in model['runs']] != cfg['rates'] or
            any([s['epoch'] for s in run['history']] != list(range(1, cfg['epochs']+1))
                for run in model['runs']) or
            min(order) != (model['validation_loss'], model['epoch'], model['run']) or
            cfg['rates'][model['run']] != model['rate']):
        raise ValueError('Checkpoint does not match the minimum validation loss.')
    return model


def negation_models(task, folder=None):
    return dict(archived=text_checkpoint(task),
                **{arm: paired_model(task, arm, folder) for arm in pair_plan()['experiments']})


def negation_trace(text, task='mission', models=None, detail=False):
    words = text_units(task, text)
    if task == 'mission' and token_input(text) != ' '.join(words):
        raise ValueError('Enter a short English request with spaces between words.')
    chosen = models if models is not None else negation_models(task)
    raw = {arm: _forward_text(m, words, detail) for arm, m in chosen.items()}
    return dict(text=text, task=task, words=words, raw=raw,
                review=discussion_gate(raw['paired_encoder']),
                human_confirmed=False, motor_output=False)


def challenge_sets():
    """Audit data separation *after* fitting. Similar phrases can share words."""
    if digest(PAIRS/'challenge.csv') != PAIR_CHALLENGE:
        raise ValueError('Unexpected challenge file.')
    known = {tuple(r['words']) for task in ('mission', 'steering')
             for split in ('train', 'validation', 'test')
             for r in transformer_rows(task, split)}
    for sentence, _ in PRACTICE_PAIRS:
        for prefix in ('', 'Do not ', 'Do '):
            known.add(tuple(text_units('mission', prefix + sentence.lower())))
    if len(known) != 421:
        raise ValueError('The reference set changed.')
    sets = {'mission': [], 'steering': []}
    for split in ('train', 'validation', 'challenge'):
        for r in read_csv('negation/' + split + '.csv'):
            task = r['task']
            words = tuple(text_units(task, r['text']))
            if words in known or split != r['split']:
                raise ValueError('Repeated text or unexpected split.')
            known.add(words)
            if split == 'challenge':
                sets[task].append(dict(r, id=r['pair']+'-'+r['form']))
    for rows in sets.values():
        if len(rows) != 48 or len({r['pair'] for r in rows}) != 24:
            raise ValueError('Incomplete challenge.')
        for a, b in zip(rows[::2], rows[1::2]):
            if (a['pair'] != b['pair'] or (a['form'], b['form']) != ('affirmative', 'negative')
                    or b['expected'] != 'reject' or a['expected'] in ('reject', 'hold')):
                raise ValueError('Unmatched examples.')
    return sets


def negation_scores(rows, models, paired=False):
    """Return labels, not gate decisions. A pair succeeds only with two correct answers."""
    cases = []
    task = models['paired_encoder']['task']
    labels = models['paired_encoder']['labels']
    for r in rows:
        words = text_units(task, r['text'])
        raw = {name: _forward_text(model, words)['label'] for name, model in models.items()}
        cases.append(dict(id=r['id'], text=r['text'], expected=r['expected'], raw=raw,
                          language=r.get('language', 'en'), pair=r.get('pair'), form=r.get('form')))
    scores = {}
    for arm in models:
        score = metrics([r['expected'] for r in cases], [r['raw'][arm] for r in cases], labels)
        if paired:
            score['pairs'] = {}
            for lang in ['all'] + sorted({r['language'] for r in cases}):
                part = [r for r in cases if lang == 'all' or r['language'] == lang]
                ok = [r['raw'][arm] == r['expected'] for r in part]
                score['pairs'][lang] = dict(total=len(ok)//2, affirmative=sum(ok[::2]),
                                             negative=sum(ok[1::2]),
                                             both=sum(a and b for a, b in zip(ok[::2], ok[1::2])))
        scores[arm] = score
    return dict(scores=scores, cases=cases)


def negation_evaluation(folder=None):
    """All four arms see the same regression, development and new challenge rows."""
    fresh = challenge_sets()
    report = dict(edition='CP51', lock=PAIR_LOCK, challenge=PAIR_CHALLENGE,
                  models=read((PAIRS if folder is None else Path(folder))/'models.json')['sha256'],
                  archived=read(STEERING/'models.json')['files'], motor_output=False,
                  scope='Authored pairs. No field or speech data. Raw classifier scores before rules.')
    for task in ('mission', 'steering'):
        models = negation_models(task, folder)
        runs = {}
        for key, obj in models.items():
            runs[key] = dict(train=len(obj['fitting']), validation=len(obj['selection']),
                             words=len(obj['vocabulary']), entries=obj['parameter_entries'],
                             rate=obj['rate'], epoch=obj['epoch'], validation_loss=obj['validation_loss'])
        report[task] = dict(runs=runs,
                            validation=negation_scores(pair_rows(task, 'validation'), models, True),
                            regression=negation_scores(transformer_rows(task, 'test'), models),
                            challenge=negation_scores(fresh[task], models, True))
        if task == 'mission':
            practice = []
            for i, (text, label) in enumerate(PRACTICE_PAIRS):
                for form, prefix, target in [('affirmative', '', label), ('negative', 'Do not ', 'reject')]:
                    practice.append(dict(pair=str(i), id=str(i)+'-'+form, form=form,
                                         text=prefix+text.lower() if prefix else text, expected=target))
            report[task]['practice'] = negation_scores(practice, models, True)
    return report


def negation_command(args):
    parser = argparse.ArgumentParser(description='Supervised negation comparison. Text only.')
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--fit-negation', type=Path, metavar='NEW_DIRECTORY')
    mode.add_argument('--evaluate-negation', action='store_true')
    mode.add_argument('--negation', metavar='TEXT')
    parser.add_argument('--task', choices=['mission', 'steering'], default='mission')
    parser.add_argument('--detail', action='store_true')
    parser.add_argument('--models', type=Path, help='Read a separate fitted directory')
    parser.add_argument('--output', type=Path, help='New local JSON file')
    a = parser.parse_args(args)
    try:
        if a.fit_negation:
            if a.models or a.output:
                raise ValueError('Use only --fit-negation with a new destination.')
            fit_negation(a.fit_negation)
            return
        if a.evaluate_negation:
            result = negation_evaluation(a.models)
        else:
            result = negation_trace(a.negation, a.task, negation_models(a.task, a.models), a.detail)
        if a.output:
            save(a.output, result)
        else:
            print(json.dumps(result, ensure_ascii=False, allow_nan=False))
    except (ValueError, OSError, KeyError, ImportError) as error:
        parser.error(str(error))


if __name__ == '__main__' and any(arg.split('=')[0] in ('--fit-negation', '--evaluate-negation', '--negation')
                                  for arg in sys.argv[1:]):
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    negation_command(sys.argv[1:])
    raise SystemExit(0)
# CP51 NEGATION END


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    try:
        main_with_transformer()
    except (ValueError, FileNotFoundError, FileExistsError, ImportError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(2)
