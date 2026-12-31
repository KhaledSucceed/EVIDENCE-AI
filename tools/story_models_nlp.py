"""Record what the two trained language models do with the story's two requests.

  python tools/story_models_nlp.py <folder with roles-marbert-units.pt and roles-e5-units.pt>
  python tools/story_models_nlp.py --check     compare the record with the project, without weights

The first form writes arrival-models.mjs. It needs PyTorch, Transformers and the two
published models in the Hugging Face cache. The weights are private and stay where they are.
"""
from pathlib import Path
import json, sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT/'app/Studio/dive/inside/scene/arrival-models.mjs'
HEAD = '/* Written by tools/story_models_nlp.py: real sizes, word pieces and role scores. */\nexport default '
SAID = {'marbert': ('MARBERTv2', 'حسّن الصورة ومتتبعش الحيطة'),
        'e5': ('e5-small', 'Inspect pipe A but do not inspect pipe B')}
WANTED = {'marbert': 'want target other negator avoid other target'.split(),
          'e5': 'want target target other other negator avoid target target'.split()}
# The current tagger on the same tests, from the reports: main.py's split of its 78 of 84, and the comparison README.
CURRENT = {'marbert': dict(existing=[45, 48], turns=[7, 12]), 'e5': dict(existing=[33, 36], turns=[8, 12], published=[79, 120])}
sys.dont_write_bytecode = True
sys.path[:0] = [str(ROOT/'app/NLP'), str(ROOT/'app/NLP/pretrained')]


def tests(key):
    """Requests read fully right in the model's own language, added over its three training runs."""
    r = json.loads((ROOT/'app/NLP/pretrained/results.json').read_text(encoding='utf-8'))
    lang, pairs = {'marbert': ('arz', 'pairs-ar'), 'e5': ('en', 'pairs-en')}[key]
    add = lambda rows: [sum(x[0] for x in rows), sum(x[1] for x in rows)]
    runs, now = r[f'roles-{key}-units'], CURRENT[key]
    out = dict(existing=[add([x['test']['by'][lang] for x in runs]), now['existing']],
               new=[add([x['new']['by'][lang] for x in runs]), r['current-on-new']['context']['by'][lang]])
    if key == 'e5':
        out['published'] = [add([x['test']['by']['en'] for x in r['roles-e5-huric']]), now['published']]
    out['turns'] = [add([(x[pairs]['both'], x[pairs]['of']) for x in r[f'turns-{key}']]), now['turns']]
    return out


def look(key, folder):
    import torch, compare as C
    name, text = SAID[key]
    saved = torch.load(Path(folder)/f'roles-{key}-units.pt', map_location='cpu', weights_only=False)
    model = C.Encoder(key, len(saved['labels']), True)
    lost = model.load_state_dict(saved['state'], strict=False)
    # The word pieces' own numbers were frozen, so they are not saved again.
    assert lost.missing_keys == ['body.embeddings.word_embeddings.weight'] and not lost.unexpected_keys
    model.eval(); tok = C.tokenizer(key); units = C.M.surface_units(text, True)[1]
    ids = tok(units, is_split_into_words=True); home = ids.word_ids()
    with torch.no_grad():
        p = model(torch.tensor([ids['input_ids']]), torch.tensor([ids['attention_mask']]))[0].softmax(-1)
    rows = [i for i, k in enumerate(home) if k is not None]
    assert [home[i] for i in rows] == list(range(len(units))), 'A word came apart into several pieces'
    c = model.body.config; count = lambda m: sum(q.numel() for q in m.parameters())
    pieces = [[tok.convert_ids_to_tokens(ids['input_ids'][i]).lstrip('▁'), saved['labels'][int(p[i].argmax())], [round(float(x), 4) for x in p[i]]] for i in rows]
    return dict(name=name, said=text, layers=c.num_hidden_layers, heads=c.num_attention_heads, wide=c.hidden_size, forward=c.intermediate_size,
                words=c.vocab_size, learned=count(model)-count(model.body.pooler), revision=C.NAMES[key][1][:8], seed=saved['seed'], epoch=saved['epoch'],
                labels=saved['labels'], pieces=pieces, tests=tests(key))


def check(d):
    import main as M
    readme = (ROOT/'app/NLP/pretrained/README.md').read_text(encoding='utf-8')
    for key, m in d.items():
        name, text = SAID[key]
        assert (m['name'], m['said']) == (name, text) and f"`{m['revision']}`" in readme, name
        assert [p[0] for p in m['pieces']] == M.surface_units(text, True)[1], name+': the pieces do not match the request'
        for piece, role, p in m['pieces']:
            assert abs(sum(p)-1) < .001 and m['labels'][p.index(max(p))] == role, piece
        assert [p[1] for p in m['pieces']] == WANTED[key], name+': a role is wrong'
        assert m['tests'] == tests(key), name+': the test results changed'
        sure = [max(p[2]) for p in m['pieces']]
        print(f"{name}: {len(m['pieces'])} pieces, every role right, {min(sure):.1%} to {max(sure):.1%} sure.")


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    if sys.argv[1] == '--check':
        d = json.loads(OUT.read_text(encoding='utf-8').removeprefix(HEAD).rstrip().rstrip(';'))
    else:
        d = {k: look(k, sys.argv[1]) for k in SAID}
        OUT.write_text(HEAD+json.dumps(d, ensure_ascii=False)+';\n', encoding='utf-8')
    check(d)
