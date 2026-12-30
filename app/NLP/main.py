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


# CP57 · An instruction can contain more than one request.
# The historical classifiers above remain untouched. All new role labels are
# project annotations, not POS labels or professor-provided command rules.
RB = HERE/'readback'
READBACK_VERSION = 1
ROLE_MODELS = ['word','context','attention']
POLAR = {'want','avoid'}
ACTIONS_EG = {'تفحص','تراجع','تشوف','تحسن','توضح','تظبط','تعدل','تتبع','تتابع','تمشي'}
AR_POS = {'افحص','راجع','شوف','حسن','وضح','ظبط','عدل','اتبع','تابع','امشي'}
READBACK_FORMS = r"[a-z]+(?:'[a-z]+)?|[ء-غف-ي]+|[0-9]+(?:[.][0-9]+)?"
def readback_words(text):
    """pp. 48–49, 62, 68, 290–291. Keep function words. Never eat two clauses."""
    if not isinstance(text,str) or not text.strip() or len(text)>300:
        raise ValueError('Enter one short, typed request (up to 300 characters).')
    norm=re.sub(r'[\u064b-\u0652\u0640]','',text.lower().replace('’',"'"))
    norm=norm.translate(str.maketrans('٠١٢٣٤٥٦٧٨٩','0123456789'))
    if re.search(r"[^a-zء-غف-ي0-9 '!?.،,؟:;-]",norm):
        raise ValueError('Use English or Arabic words, digits and ordinary punctuation.')
    words=re.findall(READBACK_FORMS,norm)
    if not 1<=len(words)<=48:
        raise ValueError('Use 1 to 48 words.')
    return words


def pieces(word,split=True):
    """p. 34 and pp. 48–49. Bounded author-defined morphology for this typed task.
    The same transformation applies before fitting and live prediction. It returns
    units only. It cannot assign a polarity or a target.
    """
    if split:
        bare=word[1:] if word.startswith('و') else word
        lead=['و'] if bare!=word else []
        if lead and bare in AR_POS:return lead+[bare]
        if bare.endswith('ش'):
            for prefix in ('ما','م',''):
                stem=bare[len(prefix):-1]
                if bare.startswith(prefix) and stem in ACTIONS_EG:
                    return lead+(['ما'] if prefix else [])+[stem,'ش']
    return [word]


def surface_units(text,split=True):
    words=readback_words(text)
    parts=[pieces(w,split) for w in words]
    return words,[u for row in parts for u in row],parts


def scope_rows(split,morph=True):
    """Expand only supplied author labels to the units in this representation."""
    rows=[]
    for r in read(RB/(split+'.json')):
        raw,words,parts=surface_units(r['text'],morph)
        if len(raw)!=len(r['roles']) or r['split']!=split:raise ValueError('Broken scope annotations')
        tags=[]
        for units,t in zip(parts,r['roles']):
            if len(units)>1:
                if t not in POLAR:raise ValueError('Check the affix annotation')
                tags.extend(['negator' if u=='ما' else 'other' if u in ['و','ش']else t for u in units])
            else:tags.append(t)
        rows.append(dict(id=r['id'],words=words,tags=tags,raw=raw,parts=parts,gold=r['roles'],text=r['text'],
                         split=split,lang=r['language'],pair=r['pair'],form=r['form']))
    return rows


@lru_cache(maxsize=1)
def huric_roles():
    """English HuRIC 2.1. Use the archive's own token boundaries, no POS/frame input.
    Flatten lexical units and frame-element spans. A lexical unit wins overlap.
    This is a project projection of published annotations, not full frame parsing.
    """
    rows=[]
    with zipfile.ZipFile(HERE/'HuRIC_full.zip')as z:
        for r in huric_rows():
            if r['parts']!=1:raise ValueError('Unexpected number of commands')
            cmd=ET.fromstring(z.read(r['path'])).find('commands/command')
            lu={q.get('id')for q in cmd.findall('./semantics/frames/frame/lexicalUnit/token')}
            fe={q.get('id')for q in cmd.findall('./semantics/frames/frame/frameElements/frameElement/token')}
            tokens=cmd.findall('tokens/token')
            idx=[t.get('id')for t in tokens]
            if not (lu|fe)<=set(idx):raise ValueError('Broken token alignment')
            tags=['action' if i in lu else 'argument' if i in fe else 'other' for i in idx]
            cut={'Rockin2':'test','S4R':'validation'}.get(r['release'],'train')
            words=list(r['key'])
            rows.append(dict(id=r['path'].split('/en/')[-1],text=r['sentence'],words=words,tags=tags,
                             raw=words,parts=[[u]for u in words],gold=tags,split=cut,form=r['release'],lang='en',
                             pair='',overlap=len(lu&fe)))
    return rows


def rb_rows(task,split):
    if task=='huric':return [r for r in huric_roles()if r['split']==split]
    if task not in ('plain','split'):raise ValueError('Unknown role study')
    return scope_rows(split,task=='split')


def word_roles(tags,parts):
    """Return one prediction per original word, so both ablations have the same unit."""
    out=[]
    for words in parts:
        local,tags=tags[:len(words)],tags[len(words):]
        if len(local)!=len(words):raise ValueError('Unaligned predictions')
        if len(local)==1:out.append(local[0])
        else:
            # Rejoin the stem to its observed position. No reference label enters this path.
            out.append(local[-2] if words[-1]=='ش' else local[-1])
    if tags:raise ValueError('Extra predictions')
    return out


def role_spans(words,tags):
    """A span is one maximal run of equal role, indexed by [begin, end)."""
    spans=[]
    for i,(w,t)in enumerate(zip(words,tags,strict=True)):
        if t=='other':continue
        if spans and spans[-1][0]==t and spans[-1][2]==i and t not in POLAR|{'action'}:
            spans[-1][2]=i+1
        else:spans.append([t,i,i+1])
    return spans


def role_keys(words,tags):
    return [(k,a,b) for k,a,b in role_spans(words,tags) if k!='negator']


def ordered_actions(words,tags):
    """Output schema. Associate following predicted arguments with the nearest
    preceding predicted action. This formatting rule never adds or flips a tag.
    Non-contiguous/conflicting objects stay visible and require clarification.
    """
    items=[];errors=[]
    for label,a,b in role_keys(words,tags):
        text=' '.join(words[a:b])
        if label in POLAR:
            items.append(dict(polarity=label,action=text,target='',condition='',at=a))
        elif label in ('target','condition'):
            if not items:errors.append('unattached '+label)
            elif items[-1][label]:errors.append('multiple '+label+' spans under one action')
            else:items[-1][label]=text
    if not items:errors.append('no requested action')
    for a in items:
        if not a['target']:errors.append('missing target')
    return items,errors


def role_holdout():
    """Check surfaces, units, template identifiers and paired families before fitting.
    A release split of real sentences and a controlled construction split are distinct.
    """
    audit={}
    for task in ['huric','plain','split']:
        rows={s:rb_rows(task,s)for s in ['train','validation','test']}
        seen=set();forms=set();pairs=set();totals={}
        fit={w for r in rows['train']for w in r['words']}
        for part,rs in rows.items():
            texts={tuple(r['words'])for r in rs}
            patterns={r['form']for r in rs}
            keys={r['pair']for r in rs if r['pair']}
            if seen&texts or forms&patterns or pairs&keys:
                raise ValueError('Split overlap '+task+' '+part+' '+str(list(seen&texts)[:2]))
            if len(texts)!=len(rs):raise ValueError('Repeated sequence within '+task+' '+part)
            for p in keys:
                a,b=[q['words']for q in rs if q['pair']==p]
                if Counter(a)!=Counter(b):raise ValueError('Unmatched bag '+p)
            for r in rs:
                if word_roles(r['tags'],r['parts'])!=r['gold']:raise ValueError('Bad alignment')
                if task!='huric' and ordered_actions(r['raw'],r['gold'])[1]:raise ValueError('Incomplete gold record')
            seen|=texts;forms|=patterns;pairs|=keys
            totals[part]=dict(rows=len(rs),tokens=sum(len(x['words'])for x in rs),
                              language=dict(Counter(r['lang'] for r in rs)),labels=dict(Counter(w for r in rs for w in r['tags'])),
                              unknown=sum(w not in fit for r in rs for w in r['words']),pairs=len(keys))
        audit[task]=totals
    def norm(t):
        try:return tuple(surface_units(t)[1])
        except ValueError:return ()
    legacy={norm(r['text'])for p in [HERE/'commands.csv',HERE/'steering/turns.csv',HERE/'negation/train.csv',HERE/'negation/validation.csv',HERE/'negation/challenge.csv']for r in read_csv(p)}
    matches=[r['id']for s in ['train','validation','test']for r in rb_rows('split',s)if tuple(r['words']) in legacy]
    if matches:raise ValueError('Prior study text overlap '+str(matches))
    audit['older_command_overlaps']=0
    audit['huric_LU_FE_overlap']=sum(r['overlap']for r in huric_roles())
    return audit


def rb_tag_baselines(train,dev):
    # Reuse the existing course taggers. Save only their learned tables for replay.
    fitted=taggers([list(zip(r['words'],r['tags']))for r in train])
    initial=fitted['Default'].tag([''])[0][1]
    words=fitted['Unigram']._context_to_tag.copy()
    ctx={}
    for (past,token),label in fitted['Bigram + backoff']._context_to_tag.items():
        ctx.setdefault(past[0] if past else '',{})[token]=label
    # NLTK dictionaries can arrive in a different order in a new process.
    # Stable serialization for future fits without changing any lookup.
    spec=dict(default=initial,lexicon=dict(sorted(words.items())),
              context={p:dict(sorted(row.items())) for p,row in sorted(ctx.items())})
    for row in train+dev:
        for name,method in [('Unigram','word'),('Bigram + backoff','context')]:
            gold=[v for w,v in fitted[name].tag(row['words'])]
            if rb_tag(spec,row['words'],method)['tags']!=gold:
                raise ValueError('N-gram replay disagrees with the fitted library tagger')
    return spec


def rb_tag(spec,words,method):
    if method=='attention':return rb_encoder(spec['encoder'],words)
    if method not in ('word','context'):raise ValueError('Unknown method')
    result=[];trace=[]
    for w in words:
        prev=result[-1]if result else ''
        row=spec['context'].get(prev,{})if method=='context'else {}
        source='bigram' if w in row else 'unigram' if w in spec['lexicon']else 'default'
        tag=row.get(w,spec['lexicon'].get(w,spec['default']))
        trace.append(dict(token=w,previous=prev,via=source,label=tag))
        result.append(tag)
    return dict(tags=result,steps=trace)


def rb_fit_encoder(train,validation,settings):
    """Same encoder operations as the sentence study, one output per position.
    A new small student experiment. No word lookup, reference tag or rule at test time.
    """
    import torch
    from torch import nn
    if any(r['split']!='train' for r in train) or any(r['split']!='validation' for r in validation):
        raise ValueError('Only the designated training and validation examples are allowed')
    torch.set_num_threads(1)
    torch.use_deterministic_algorithms(True)
    torch.manual_seed(settings['seed'])
    vocab=sorted({w for r in train for w in r['words']})
    labels=sorted({w for r in train for w in r['tags']})
    ids={w:i+1 for i,w in enumerate(vocab)}
    heads,d,h=settings['heads'],settings['width'],settings['hidden']
    cap=max(len(r['words'])for r in train)
    def batch(rows):
        shape=(len(rows),max(len(r['words'])for r in rows))
        x=torch.zeros(shape,dtype=torch.long)
        y=torch.full(shape,-100,dtype=torch.long)
        mask=torch.zeros(shape,dtype=torch.bool)
        for i,r in enumerate(rows):
            length=len(r['words'])
            x[i,:length]=torch.tensor([ids.get(w,0)for w in r['words']])
            y[i,:length]=torch.tensor([labels.index(t)for t in r['tags']])
            mask[i,:length]=True
        return x,y,mask
    class RoleEncoder(nn.Module):
        def __init__(self):
            super().__init__()
            self.word=nn.Embedding(len(vocab)+1,d,padding_idx=0)
            self.position=nn.Embedding(cap+1,d,padding_idx=cap)
            self.query=nn.Linear(d,d,bias=False)
            self.key=nn.Linear(d,d,bias=False)
            self.value=nn.Linear(d,d,bias=False)
            self.project=nn.Linear(d,d,bias=False)
            self.first=nn.Linear(d,h)
            self.last=nn.Linear(h,len(labels))
            with torch.no_grad():
                self.position.weight.mul_(.20)
                self.query.weight.mul_(.68)
                self.key.weight.copy_(self.query.weight)
        def forward(self,words,mask):
            count,width=words.shape
            x=self.word(words)+self.position(torch.arange(width).clamp(max=cap))
            def split(layer):
                return layer(x).reshape(count,width,heads,d//heads).transpose(1,2)
            q,k,v=split(self.query),split(self.key),split(self.value)
            scores=(q@k.transpose(-1,-2)).masked_fill(~mask[:,None,None,:],-torch.inf)
            joined=(torch.softmax(scores,-1)@v).transpose(1,2).reshape(count,width,d)
            return self.last(torch.relu(self.first(self.project(joined))))
    model=RoleEncoder()
    step=torch.optim.SGD(model.parameters(),lr=settings['rate'])
    criterion=nn.CrossEntropyLoss(ignore_index=-100)
    x,y,valid=batch(train)
    u,ref,present=batch(validation)
    best=float('inf');history=[]
    for epoch in range(1,settings['epochs']+1):
        model.train()
        for r in torch.randperm(len(train)).split(settings['batch']):
            step.zero_grad()
            logits=model(x[r],valid[r])
            err=criterion(logits.transpose(1,2),y[r])
            err.backward()
            step.step()
        model.eval()
        with torch.no_grad():
            train_loss=criterion(model(x,valid).transpose(1,2),y).item()
            check=model(u,present)
            val_loss=criterion(check.transpose(1,2),ref).item()
            right=int(((check.argmax(-1)==ref)&present).sum())
            history.append([epoch,train_loss,val_loss,right,int(present.sum())])
            if val_loss<best:
                best=val_loss
                checkpoint=dict(ids=ids,labels=labels,heads=heads,cap=cap,selected_epoch=epoch,
                                weights={k:t.tolist()for k,t in model.state_dict().items()})
                valid_tags=check.argmax(-1).tolist()
    checkpoint['history']=history
    for row,pred in zip(validation,valid_tags):
        replica=rb_encoder(checkpoint,row['words'])
        if [labels[i]for i in pred[:len(row['words'])]]!=replica['tags']:
            raise ValueError('Export failed independent tag replay')
    return checkpoint


def rb_encoder(m,words):
    """Independent float64 replay. Return the actual per-token attentions and labels."""
    import numpy as np
    weights=m['weights']
    ids=[m['ids'].get(w,0)for w in words]
    def w(k):return np.asarray(weights[k],dtype=np.float64)
    n=len(ids);heads=m['heads']
    x=w('word.weight')[ids]+w('position.weight')[np.minimum(np.arange(n),m['cap'])]
    def head(layer):
        return (x@w(layer+'.weight').T).reshape(n,heads,-1).transpose(1,0,2)
    def soft(a):
        b=np.exp(a-a.max(axis=-1,keepdims=True))
        return b/b.sum(axis=-1,keepdims=True)
    q,k,v=[head(key)for key in ('query','key','value')]
    matrix=soft(q@k.transpose(0,2,1))
    joined=(matrix@v).transpose(1,0,2).reshape(n,-1)
    z=joined@w('project.weight').T
    h=np.maximum(0,z@w('first.weight').T+w('first.bias'))
    prob=soft(h@w('last.weight').T+w('last.bias'))
    return dict(tags=[m['labels'][i]for i in prob.argmax(1)],token_ids=ids,labels=m['labels'],
                probabilities=prob.tolist(),attention=matrix.tolist())


def rb_record(bundle,row,method):
    pred=rb_tag(bundle,row['words'],method)['tags']
    tags=word_roles(pred,row['parts'])
    want=role_keys(row['raw'],row['gold'])
    got=role_keys(row['raw'],tags)
    return {k:row[k]for k in ('id','lang','form','pair','text','raw','gold')}|dict(predicted=tags,
            hits=len(set(want)&set(got)),predicted_spans=len(got),gold_spans=len(want),exact=got==want,
            wrong_polarity=sum((('avoid' if t=='want' else 'want'),a,b)in got for t,a,b in want if t in POLAR))


def rb_score(records):
    tp=sum(r['hits']for r in records)
    pred=sum(r['predicted_spans']for r in records)
    true=sum(r['gold_spans']for r in records)
    pairs={r['pair']for r in records if r['pair']}
    right=sum(all(r['exact']for r in records if r['pair']==p)for p in pairs)
    return dict(exact=sum(r['exact']for r in records),n=len(records),tp=tp,predicted=pred,gold=true,
                precision=tp/pred if pred else 0,recall=tp/true if true else 0,
                f1=2*tp/(pred+true) if pred+true else 0,
                polarity_swaps=sum(r['wrong_polarity']for r in records),both=right,pairs=len(pairs))


def rb_split_hashes(stage):
    files=['protocol.json','train.json','validation.json']
    if stage=='evaluation':files+=['test.json']
    return {k:digest(RB/k) for k in files}|{'HuRIC_full.zip':digest(HERE/'HuRIC_full.zip')}


def rb_train(folder):
    folder=Path(folder)
    if folder.exists():raise ValueError('Use a fresh run directory')
    meta=read(RB/'protocol.json')
    lock={'inputs':rb_split_hashes('fit'),'studies':{}}
    for task in ['huric','plain','split']:
        train,dev=[rb_rows(task,s)for s in ('train','validation')]
        model=rb_tag_baselines(train,dev)
        model['encoder']=rb_fit_encoder(train,dev,meta['attention'])
        scores={m:rb_score([rb_record(model,r,m)for r in dev])for m in ROLE_MODELS}
        chosen=max(ROLE_MODELS,key=lambda m:(scores[m]['exact'],scores[m]['f1']))
        model['selected']=chosen
        model['vocab']=sorted({w for r in train for w in r['words']})
        out=folder/(task+'.json')
        save(out,model)
        lock['studies'][task]=dict(sha256=digest(out),selected=chosen,validation=scores,
                                  epoch=model['encoder']['selected_epoch'],vocab=len(model['vocab']))
        print(task,chosen,{m:(s['exact'],round(s['f1'],4))for m,s in scores.items()},flush=True)
    save(folder/'freeze.json',lock)


@lru_cache(maxsize=9)
def rb_bundle(folder,task):
    folder=Path(folder)
    lock=read(folder/'freeze.json')
    if task not in ('huric','split','plain')or rb_split_hashes('fit')!=lock['inputs']:
        raise ValueError('The input data differ from the locked study')
    model=folder/(task+'.json')
    if digest(model)!=lock['studies'][task]['sha256']:raise ValueError('Changed tagger')
    return read(model)


def rb_evaluate(folder,output):
    """No updates or selection. Resolve the fixed checkpoint before reading test rows."""
    frozen={k:rb_bundle(folder,k)for k in ('huric','plain','split')}
    result=dict(lock=digest(Path(folder)/'freeze.json'),partition=role_holdout(),
                eval_sources=rb_split_hashes('evaluation'),runs={},motor_output=False)
    for task,model in frozen.items():
        scored={}
        test=rb_rows(task,'test')
        for method in ROLE_MODELS:
            rows=[rb_record(model,r,method)for r in test]
            subsets=sorted({r['lang']for r in rows}|{r['form']for r in rows})
            by={s:rb_score([r for r in rows if s in (r['lang'],r['form'])])for s in subsets}
            scored[method]=dict(overall=rb_score(rows),slices=by,records=rows)
        result['runs'][task]=dict(selected=model['selected'],methods=scored)
    save(output,result)
    return result


# Read-back is a proposal for a human, never an authorization or a hardware path.
def rb_command(text,method=None,morph=True,folder=RB/'frozen'):
    raw,words,parts=surface_units(text,morph)
    model=rb_bundle(folder,'split' if morph else 'plain')
    selected=method or model['selected']
    passes={}
    for family in ROLE_MODELS:
        got=rb_tag(model,words,family)
        at_words=word_roles(got['tags'],parts)
        actions,gaps=ordered_actions(raw,at_words)
        for a in actions:
            u=parts[a['at']]
            a['surface']=a['action']
            a['action']=u[-2] if len(u)>1 and u[-1]=='ش' else u[-1]
        passes[family]=dict(got,at_words=at_words,actions=actions,gaps=gaps)
    if selected not in passes:raise ValueError('Choose one of the recorded taggers')
    reading=passes[selected]
    unknown=sorted(set(words)-set(model['vocab']))
    questions=[]
    # Display constraints. Do not replace, insert or change any predicted tag.
    if set(words)&{'it','that','this','one','either','or','them','there','ده','دي','ولا','او','أو','التاني','الاتنين'}:
        questions.append('Name each target explicitly and choose one instruction per clause.')
    if unknown:
        questions.append('Unseen words need confirmation: '+', '.join(unknown)+'.')
    if any(w in words for w in ('if','unless','without','instead','except','only','excepting','لو','إلا','غير','بدون')):
        questions.append('This reading does not resolve exceptions or conditional instructions.')
    if '?' in text or '؟' in text or words[0] in ('how','what','were','was','where','which','كام','فين','هل'):
        questions.append('If this is a question, switch to evidence and ask about one record.')
    if reading['gaps']:questions.append('Check the missing or unattached part of the request.')
    if reading['tags'].count('negator')!=sum(a['polarity']=='avoid' for a in reading['actions']):
        questions.append('The negative cues and predicted prohibitions do not agree.')
    for a in reading['actions']:
        if any(a['at']!=b['at'] and a['target']==b['target'] and a['polarity']!=b['polarity']
               for b in reading['actions']):
            questions.append('Opposite instructions mention the same target. Please clarify.')
            break
    if set(words)&{'then','وبعدين','بعدها','بعد','before','after','ثم','وبعدها'}:
        questions.append('Check the order with the operator. Text order alone is not a schedule.')
    requested_issues=[a['condition']for a in reading['actions'] if a['condition']]
    try:
        prior=negation_trace(text)
        old=dict(raw=prior['raw']['paired_encoder']['label'],review=prior['review']['reason'])
    except ValueError:old=dict(raw=None,review='outside previous English input format')
    return dict(kind='command',text=text,surface=raw,units=words,parts=parts,method=selected,selected=model['selected'],
                morphology=morph,unknown=unknown,actions=reading['actions'],passes=passes,
                questions=questions,legacy=old,requested_conditions=requested_issues,
                status='clarify' if questions else 'readback',
                limit='A requested condition is not a finding. This system has no defect labels.' if requested_issues else
                'Please check the proposed reading. No action is sent to the rover.',
                human_confirmed=False,motor_output=False)


def rb_example(index,folder=RB/'frozen'):
    rows=rb_rows('huric','test')
    if type(index)is not int or not 0<=index<len(rows):raise ValueError('Select a held-out HuRIC example.')
    r=rows[index]
    model=rb_bundle(folder,'huric')
    return dict(kind='corpus',text=r['text'],path=r['id'],index=index,words=r['raw'],gold=r['gold'],
                selected=model['selected'],passes={method:rb_record(model,r,method)for method in ROLE_MODELS},
                size=len(rows),motor_output=False)


# QA (pp. 96–99 and 252–255). Titles are bilingual project metadata. Each
# retrieved record is resolved from the files below, never from the question.
@lru_cache(maxsize=1)
def rb_sources():
    sources={}
    for path,h in read(RB/'evidence-lock.json').items():
        file=HERE.parent/path
        if digest(file)!=h:raise ValueError('Evidence mismatch. Stop and check the recorded file.')
        sources[path]=read(file)
    return sources


def rb_retrieve(text,method):
    """Lab 3, cells 2 and 25. Use the two vectorizers on exactly the same titles."""
    from sklearn.metrics.pairwise import cosine_similarity
    docs,vector,matrix=rb_index(method)
    query=vector.transform([' '.join(readback_words(text))])
    scores=cosine_similarity(query,matrix)[0]
    ranking=sorted(zip(docs,scores),key=lambda p:(-p[1],p[0]))
    return [dict(field=k,score=float(score),words=sorted(set(readback_words(text)) & set(docs[k].lower().split())))
            for k,score in ranking]


@lru_cache(maxsize=2)
def rb_index(method):
    from sklearn.feature_extraction.text import CountVectorizer,TfidfVectorizer
    docs=read(RB/'passages.json')
    if method not in ('counts','tfidf'):raise ValueError('Select counts or tfidf')
    fit=(CountVectorizer if method=='counts' else TfidfVectorizer)(token_pattern=r'(?u)\b\w+\b')
    matrix=fit.fit_transform(docs.values())
    return docs,fit,matrix


def rb_answer(field,index,receipt):
    data=rb_sources()
    p='DIP/results.json'; d=data[p]
    if field.startswith('case.'):
        entry=d['rows'][index]
        source=p+' · rows['+str(index)+']'
        if field=='case.filter':
            how=d['presets'][entry['water']]['filter']
            return f"Case {index} used {how} smoothing after channel adjustment.",source+' · presets.'+entry['water']
        i=1 if field=='case.psnr' else 2
        left,right=entry['before'][i],entry['after'][i]
        value=f"PSNR {left:.2f} → {right:.2f} dB" if i==1 else f"SSIM {left:.4f} → {right:.4f}"
        return f"Case {index} · {value}. Input and enhanced image against the same underwater reference.",source+f' · before[{i}], after[{i}]'
    if field=='study.size':
        n=len(d['rows']);m=len({v['file'].rsplit('_',2)[0]for v in d['rows']})
        return f"{m} distinct test originals, {n} pairs with simulated water conditions.",p+' · rows[].file'
    if field in ('study.both','study.loss'):
        sign=1 if field=='study.both' else -1
        n=sum(all(sign*(x['after'][a]-x['before'][a])>0 for a in (1,2))for x in d['rows'])
        verb='rose'if sign==1 else 'fell'
        return f"PSNR and SSIM both {verb} on {n} of {len(d['rows'])} test pairs.",p+' · rows[] · before/after'
    if field=='nav.performance':
        path='NN/results.json'
        s=data[path]['selected'];cm=s['confusion']
        return ('The four-sensor candidate classified %s of %s recorded test rows correctly (%.2f%%).'%(
            sum(row[i]for i,row in enumerate(cm)),sum(map(sum,cm)),100*s['test_accuracy'])),path+' · selected.confusion'
    if field=='nav.record':
        path='NN/record-5064.json'
        r=data[path]
        return f"UCI record 5064 · predicted {r['predicted']}, recorded {r['actual']}.",path+' · predicted / actual'
    if field=='pi.time':
        path='Bridge/benchmark.json'
        stats=data[path]
        return ('Pi 4 · four CPU threads. '+', '.join(f"{k} {v:.2f} ms" for k,v in stats['four'].items())+
                f" mean inference over {stats['samples']} repetitions per model on one still."),path+' · four'
    # receipt is set by the host from a verified inference, never passed through from user text.
    if field.startswith('frame.') and receipt:
        source=receipt['source']+' · '+receipt['digest'][:12]
        if field=='frame.filter':
            return f"The operator chose {receipt['water']}. The image filter was {receipt['filter']}.",source+' · DIP preset'
        tiles=receipt['scores']
        ranked=[(tiles[r][c],r+1,c+1)for r in range(8)for c in range(8)]
        score,r,c=max(ranked,key=lambda a:a[0])
        count=sum(v>=receipt['threshold']for v,_,_ in ranked)
        note='Tile flags are for review only.'
        if field=='frame.count':
            return f"{count} of 64 tiles met the {receipt['threshold']:.2f} threshold. {note}",source+' · '+receipt['model']+' · scores'
        if field=='frame.peak':
            return f"Highest score at row {r}, column {c} from the top left (1-based), {score:.4f}. {note}",source+' · '+receipt['model']+' · scores'
    raise ValueError('No verified evidence for the chosen field.')


def rb_validate(words,field,receipt):
    """Project limits applied after retrieval. Never replace a wrong ranking with a preferred answer."""
    keys=set(words)
    digits=[int(w)for w in words if w.isdigit()]
    metric=keys&{'psnr','ssim','decibels','ديسيبل','التشابه'}
    index=digits[0]if len(digits)==1 else None
    unsupported={'crack','cracks','cracked','damage','damaged','defect','defects','broken','broke','injury',
                 'leak','leaks','corrosion','rust','safe','risk','dangerous','mask','segmentation','bounding',
                 'شروخ','كسر','مكسورة','شرخ','عيوب','عيب','تسريب','خطر','صدأ','سليمة'}
    if keys&unsupported:
        return 'no_record','There is no defect, safety or segmentation record. A tile score cannot answer this.',None
    if keys&{'last','yesterday','previous','earlier','prior','قبلها','السابقة','امبارح','الليفاتت'}:
        return 'no_record','No previous field inspection is stored in this session.',None
    if set(words)&{'weather','email','emails','motor','motors','battery','turns','pii','health','wifi','person','name','fingerprint','حرارة','الشحن'}:
        return 'no_record','There is no matching inspection measurement.',None
    if len(digits)>1 or any('.'in w for w in words):
        return 'clarify','Use a single integer record identifier per question.',None
    if any(w in keys for w in ('or','either','ولا','أو','او')):
        return 'clarify','Ask for one piece of evidence at a time.',None
    if keys&{'better','worse','improved','increased','fell','rose','lower','dropped','gains','losses'} and keys&{'both','together'} and not field.startswith('study.'):
        return 'clarify','The closest passage does not give a combined result for this study.',None
    if 'ssim'in keys and 'psnr'in keys and not keys&{'both','together','الاتنين','معا'}:
        return 'clarify','Choose one measure for a case or ask about both measures across the study.',None
    if field.startswith('case.'):
        if index is None:
            if metric and (receipt or keys&{'this','live','current','upload','uploaded','دي','الحالية'}):
                return 'no_record','An uploaded frame has no paired reference. Only recorded test pairs have these scores.',None
            return 'clarify','Which recorded case? Use an index from 0 to 599.',None
        if not 0<=index<600:return 'no_record','Case outside the 0–599 test register.',None
    elif field=='nav.record':
        if index!=5064:return 'clarify','The linked sensor example is record 5064. Name it to inspect that row.',None
    elif digits and not(field=='pi.time'and digits==[4]):
        return 'no_record','The retrieved field cannot support that record number.',None
    if field.startswith('frame.')and not receipt:
        return 'no_record','No active image record. Run one photograph first.',None
    if field.startswith('frame.')and metric:
        return 'no_record','A photo without a paired reference has no PSNR or SSIM.',None
    focus={
        'case.psnr':{'psnr','decibels','ديسيبل'},'case.ssim':{'ssim','التشابه'},
        'case.filter':{'filter','smoothing','فلتر','مرشح','التنعيم','preset'},
        'study.size':{'original','originals','sources','distinct','اصلية','مصادر','مختلفة'},
        'study.both':{'improved','increased','rose','gains','اتحسن','زاد'},
        'study.loss':{'dropped','fell','lower','worse','losses','قل','ساء'},
        'frame.count':{'flagged','flags','marked','tiles','خانة','المربعات','الخانات'},
        'frame.peak':{'highest','strongest','maximum','peak','أقوى','اعلى','أعلى'},
        'frame.filter':{'filter','smoothing','preset','فلتر','مرشح','التنعيم'},
        'nav.record':{'5064'},'nav.performance':{'accuracy','correct','دقة'},
        'pi.time':{'latency','time','speed','runtime','milliseconds','inference','زمن','وقت'}}
    if field.startswith('study.') and field!='study.size'and not keys&{'both','together','الاتنين','المقياسين'}:
        return 'clarify','Specify both measures for the study, or one measure and a case number.',None
    if field=='pi.time'and not keys&{'pi','raspberry','atto','الراسبيري'}:
        return 'clarify','Which benchmark do you mean?',None
    if field=='nav.performance'and not keys&{'nn','navigation','network','wall','الشبكة','الملاحة'}:
        return 'clarify','Which classifier do you mean?',None
    if field=='frame.count'and keys&focus['frame.peak']:
        return 'clarify','Ask for a single value, a count or the maximum score.',None
    if field=='frame.filter'and not keys&{'this','frame','photo','photograph','uploaded','current','latest','active','دي','الحالية'}:
        return 'clarify','Specify the active photo or an indexed case.',None
    if field=='nav.record'and keys&{'filter','psnr','ssim','tiles','pi'}:
        return 'no_record','The navigation example only records a direction.',None
    if not keys&focus[field]:return 'clarify','The strongest passage does not establish the requested field.',None
    return 'answered','Verified field and record scope.',index


def rb_question(text,receipt=None,method=None):
    words=readback_words(text)
    if re.search(r'[-−]\s*[0-9٠-٩]',text):
        raise ValueError('A case identifier must be a nonnegative integer.')
    if method is None:method=read(RB/'qa-freeze.json')['chosen']
    ranking=rb_retrieve(text,method)
    winner=ranking[0]
    code,reason,index=rb_validate(words,winner['field'],receipt)
    if code=='answered'and (winner['score']<=0 or abs(winner['score']-ranking[1]['score'])<1e-12):
        code,reason='clarify','There is no unique matching passage.'
    if code=='answered':
        answer,source=rb_answer(winner['field'],index,receipt)
        key=winner['field']+(':'+str(index) if winner['field'].startswith('case.')else'')
    else:answer=source=key=None
    return dict(kind='question',text=text,words=words,method=method,ranking=ranking[:3],status=code,
                reason=reason,answer=answer,source=source,key=key,motor_output=False,human_confirmed=False)


def rb_qa_hashes():
    return {p:digest(RB/p) for p in read(RB/'qa-protocol.json')['bindings']}


def rb_qa_score(rows,method):
    fixture=read(RB/'fixture.json')
    output=[]
    for row in rows:
        out=rb_question(row['text'],fixture if row['frame'] else None,method)
        top=out['ranking'][0]
        hit=None if row['key'] is None else (top['score']>0 and top['field']==row['key'].split(':')[0])
        output.append(dict(row,top=top['field'],score=top['score'],ranking=out['ranking'],
                           relevant_at_one=hit,correct=row['key']==out['key'],returned=out['key'],
                           status=out['status'],answer=out['answer'],source=out['source'],reason=out['reason']))
    positives=[r for r in output if r['key']]
    negatives=[r for r in output if not r['key']]
    relevant=sum(r['relevant_at_one']for r in positives)
    return dict(total=len(rows),correct=sum(r['correct']for r in output),answerable=len(positives),
                relevant_at_one=relevant,recall_at_one=relevant/len(positives),
                right_key=sum(r['correct']for r in positives),unanswerable=len(negatives),
                withheld=sum(r['correct']for r in negatives),
                wrong_answer=sum(bool(r['returned'])and not r['correct']for r in output),
                by_language={language:[sum(r['correct']for r in output if r['lang']==language),
                                       sum(1 for r in output if r['lang']==language)] for language in ('en','ar')},
                records=output)


def rb_qa_fit(path):
    """Only the titles are vectorised. Only validation answers choose the system."""
    protocol=read(RB/'qa-protocol.json')
    inputs=rb_qa_hashes()
    rows=read(RB/'questions-validation.json')
    scores={m:rb_qa_score(rows,m)for m in protocol['systems']}
    chosen=max(scores,key=lambda m:(scores[m]['correct'],scores[m]['relevant_at_one']))
    save(path,dict(inputs=inputs,validation=scores,chosen=chosen))
    return chosen


def rb_qa_evaluate(path,output):
    lock=read(path)
    if rb_qa_hashes()!=lock['inputs']:raise ValueError('The QA configuration has changed.')
    seen=set()
    for part in ('validation','test'):
        rows=read(RB/('questions-'+part+'.json'))
        for r in rows:
            words=tuple(readback_words(r['text']))
            if words in seen:raise ValueError('Repeated question')
            seen.add(words)
    scores={m:rb_qa_score(rows,m) for m in lock['validation']}
    result=dict(choice=lock['chosen'],lock=digest(path),test=digest(RB/'questions-test.json'),scores=scores)
    save(output,result)
    return result


def readback_cli(args):
    parser=argparse.ArgumentParser(allow_abbrev=False,description='AIE241 · inspection read-back. Every run is advisory.')
    actions=parser.add_mutually_exclusive_group()
    actions.add_argument('--readback',metavar='TEXT')
    actions.add_argument('--qa',metavar='QUESTION')
    actions.add_argument('--example',type=int,metavar='HURIC_INDEX')
    actions.add_argument('--role-audit',action='store_true')
    actions.add_argument('--fit-roles',type=Path,metavar='NEW_DIRECTORY')
    actions.add_argument('--evaluate-roles',type=Path,metavar='FROZEN_DIRECTORY')
    actions.add_argument('--fit-qa',type=Path,metavar='NEW_LOCK')
    actions.add_argument('--evaluate-qa',type=Path,metavar='LOCK')
    parser.add_argument('--output',type=Path,help='Fresh JSON path for an evaluation')
    parser.add_argument('--whole-words',action='store_true',help='Replay the whole-word study')
    parser.add_argument('--tagger',choices=ROLE_MODELS)
    parser.add_argument('--retriever',choices=['counts','tfidf'])
    parser.add_argument('--fixture',action='store_true',help='Attach the stored timing photograph record')
    parser.add_argument('--full',action='store_true',help='Include traces in the JSON response')
    ns=parser.parse_args(args)
    if ns.readback is not None:
        out=rb_command(ns.readback,ns.tagger,not ns.whole_words)
        if not ns.full:out.pop('passes')
    elif ns.qa is not None:
        out=rb_question(ns.qa,read(RB/'fixture.json') if ns.fixture else None,ns.retriever)
        if not ns.full:out.pop('ranking')
    elif ns.example is not None:out=rb_example(ns.example)
    elif ns.role_audit:out=role_holdout()
    elif ns.fit_roles:
        rb_train(ns.fit_roles)
        return
    elif ns.fit_qa:out=dict(chosen=rb_qa_fit(ns.fit_qa))
    elif ns.evaluate_roles or ns.evaluate_qa:
        if not ns.output:parser.error('Use --output with a new path for evaluation.')
        if ns.evaluate_qa:rb_qa_evaluate(ns.evaluate_qa,ns.output)
        else:rb_evaluate(ns.evaluate_roles,ns.output)
        out=dict(output=str(ns.output),sha256=digest(ns.output))
    else:
        parser.print_help()
        return
    print(json.dumps(out,ensure_ascii=False,indent=2,allow_nan=False))


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
    try:
        if sys.argv[1:2]==['readback'] or len(sys.argv)>1 and sys.argv[1].split('=')[0] in (
                '--readback','--qa','--example','--role-audit','--fit-roles','--evaluate-roles','--fit-qa','--evaluate-qa'):
            readback_cli(sys.argv[2:] if sys.argv[1]=='readback' else sys.argv[1:])
        else:main_with_transformer()
    except (ValueError, FileNotFoundError, FileExistsError, ImportError) as error:
        print(str(error), file=sys.stderr)
        raise SystemExit(2)
