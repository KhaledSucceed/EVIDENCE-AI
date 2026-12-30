"""Build the portable CP61 practice page. The output needs no server."""
from pathlib import Path
import argparse
import ast
import base64
import html
import json
import re
from urllib.parse import urljoin

PROJECT = Path(__file__).resolve().parents[1]
WEB = 'https://khaledsucceed.github.io/EVIDENCE-AI/'
INSIDE = 'app/Studio/dive/inside/scene/'


def once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f'Check the updated source for {old[:80]!r}')
    return text.replace(old, new)


def data_url(file, kind):
    return 'data:' + kind + ';base64,' + base64.b64encode(file.read_bytes()).decode('ascii')


def text(file):
    return file.read_text(encoding='utf-8')


def inline(js):
    # A literal HTML script end tag inside a quoted JS string would close the element.
    js = re.sub(r'</script', lambda _: r'<\/script', js, flags=re.I)
    return '<script>\n' + js + '\n</script>\n'


def recall(root):
    scripts = root / INSIDE
    src = text(scripts / 'recall.mjs')
    nn = text(scripts / 'browser-inference.mjs')
    # Preserve the exact published numerical implementation. Omit model download code.
    math = nn[nn.index('const dot='):nn.index('const cache=')]
    sensor = nn[nn.index('export function sensorReference('):nn.index('function readWords(')].removeprefix('export ')
    refs = {p: json.loads((root / p).read_bytes()) for p in
            ('app/NLP/readback/fixture.json', 'app/DIP/paired/fixtures.json', 'app/NN/record-5064.json')}
    fixtures = refs['app/DIP/paired/fixtures.json']['fixtures']
    refs['app/DIP/paired/fixtures.json'] = {'fixtures': {name: {
        'image': fixtures[name]['image'], 'fitted': fixtures[name]['fitted'],
        'answer': {'size': fixtures[name]['answer']['size']}
    } for name in ('center', 'two')}}
    scores = refs['app/NLP/readback/fixture.json']
    refs['app/NLP/readback/fixture.json'] = {key: scores[key] for key in ('scores', 'threshold')}
    data = json.dumps({'./' + k: v for k, v in refs.items()}, ensure_ascii=False, separators=(',', ':'))
    src = src[src.index('function reveal('):]
    src = once(src, """const [{sensorReference}, record] = await Promise.all([
    import('./browser-inference.mjs'), read('./app/NN/record-5064.json')
  ]);""", """const record = await read('./app/NN/record-5064.json');""")
    if set(re.findall(r"read\('([^']+)'\)", src)) != {'./' + k for k in refs}:
        raise ValueError('Check exercise fixture paths')
    return math + sensor + '\nconst fixturesByPath = ' + data + ';\nasync function read(path){return fixturesByPath[path]}\n' + src


def team_links(root, page):
    # Keep the original module citations without loading the interactive source viewer.
    code = text(root / INSIDE / 'code-window.mjs')
    upstream, names, portions = (ast.literal_eval(re.search(r'^const ' + key + r'=(.+);$', code, re.M)[1])
                                 for key in ('upstream', 'names', 'portions'))
    if len(names) != 7 or len(portions) != 7:
        raise ValueError('Unexpected DIP module count')
    items = iter(enumerate(zip(names, portions), 1))

    def insert(match):
        i, (name, (lo, hi)) = next(items)
        href = html.escape(f'{upstream}{name}#L{lo}-L{hi}')
        link = f'<p><a class="lesson60" href="{href}" target="_blank" rel="noopener noreferrer">Team M{i} · {html.escape(name)} {lo}–{hi} ↗</a></p>'
        return match[1] + link + '</details>'

    page, n = re.subn(r'(<article id="CSE281-[^"]+".*?<details>.*?)</details>', insert, page, flags=re.S)
    if n != 7:
        raise ValueError('Check the seven DIP article anchors')
    return page


def build(root=PROJECT):
    page = text(root / 'DEFENSE.html')
    scripts = root / INSIDE
    # Reading all files here is intentional. A partial build must never appear complete.
    sources = {name: text(scripts / name) for name in (
        'answer-cards.js', 'practice.js', 'practice.css', 'rehearsal.css', 'rehearsal.mjs')}
    for name in ('rehearsal.css', 'practice.css'):
        pattern = r'<link rel="stylesheet" href="\./' + re.escape(INSIDE + name) + r'(?:\?[^"]*)?">'
        page, n = re.subn(pattern, lambda _: '<style>\n' + sources[name] + '\n</style>', page)
        if n != 1:
            raise ValueError('Stylesheet reference changed for ' + name)
    for name in ('answer-cards.js', 'practice.js', 'rehearsal.mjs', 'recall.mjs', 'code-window.mjs'):
        pattern = r'<script\b[^>]*\bsrc="\./' + re.escape(INSIDE + name) + r'(?:\?[^"]*)?"[^>]*></script>'
        page, n = re.subn(pattern, '', page)
        if n != 1:
            raise ValueError('Script reference changed for ' + name)
    page = once(page, 'href="./seal.svg"', 'href="' + data_url(root / 'seal.svg', 'image/svg+xml') + '"')
    for font in (root / 'app/Studio/fonts').glob('*.woff2'):
        page = page.replace('./app/Studio/fonts/' + font.name, data_url(font, 'font/woff2'))
    styles = '\n'.join(re.findall(r'<style>(.*?)</style>', page, re.S))
    if re.search(r'url\((?![\x22\x27]?(?:data:|#))', styles, re.I):
        raise ValueError('Unexpected CSS resource URL')
    page = re.sub(r'(<a\b[^>]*?\bhref=")(\./[^"]*)"', lambda m: m[1] + urljoin(WEB, m[2]) + '"', page)
    page = team_links(root, page)
    # The shipped fonts lack a north-east arrow on some platforms.
    page = re.sub(r'↗(?=</(?:a|b)>)', '<span class="out-arrow" aria-hidden="true">→</span>', page)
    page = once(page, '</header>', '''</header>
<aside class="offline-info"><strong>Offline edition</strong>
Questions, timers and exercises work here. Presentations, reports and source links need internet.</aside>''')
    page = once(page, '<nav>', '''<style>
.out-arrow{display:inline-block;transform:rotate(-45deg);line-height:1}
.offline-info{color:#b6cfcc;font:500 .9rem/1.6 DM,Arial,sans-serif;margin:0 auto 1.15rem;overflow-wrap:anywhere}
.offline-info strong{display:inline-block;font-weight:650;color:#9af5df;margin-right:.65rem}
.font-notes{margin-top:1.1rem;border-top:1px solid #345153;padding-top:.85rem}
.font-notes pre{white-space:pre-wrap;overflow-wrap:anywhere;font: .82rem/1.55 ui-monospace,monospace}
@media print{.offline-info,.font-notes{display:none}}
</style>
<nav>''')
    licenses = '<details class="font-notes"><summary>Font licences</summary>'
    for face, filename in [('DM Sans', 'DMSans-OFL.txt'), ('Instrument Serif', 'InstrumentSerif-OFL.txt')]:
        notice = html.escape(text(root / 'app/Studio/fonts' / filename))
        # Keep literal licence whitespace in the rendered text and clean line endings in Git.
        notice = re.sub(r' +$', lambda m: '&#32;' * len(m[0]), notice, flags=re.M)
        licenses += '<h4>' + face + '</h4><pre>' + notice + '</pre>'
    page = once(page, '</footer>', licenses + '</details></footer>')
    # Local file origins cannot reliably replace a query string. Use a fragment for the filter.
    page = once(page, "const wanted=new URL(location.href).searchParams.get('speaker');",
                """const wanted=location.hash.startsWith('#speaker=') ? new URLSearchParams(location.hash.slice(1)).get('speaker') :
  location.hash ? '' : new URL(location.href).searchParams.get('speaker');""")
    page = once(page, """ if(who.value)path.searchParams.set('speaker',who.value);else path.searchParams.delete('speaker');
 path.hash='';
 history.replaceState(null,'',path);filter()""", """ path.hash=who.value ? 'speaker='+encodeURIComponent(who.value) : '';
 try{history.replaceState(null,'',path.href)}catch(e){if(e.name!=='SecurityError')throw e}
 filter()""")
    # Original Watch and Rehearse links derive from the absolute launch URLs.
    cards = sources['answer-cards.js'].replace('"demo": "./?', '"demo": "' + WEB + '?')
    javascript = inline(cards) + inline(sources['practice.js'])
    for js in (sources['rehearsal.mjs'], recall(root)):
        javascript += inline("(()=>{\n'use strict';\n" + js + '\n})();')
    page = once(page, '</html>', javascript + '</html>')
    if re.search(r'<script\b[^>]*\bsrc=|<link\b[^>]*rel="stylesheet"|\b(?:fetch|import)\s*\(', page):
        raise ValueError('A runtime dependency needs inlining')
    return page


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, help='New HTML file for offline practice')
    dest = parser.parse_args().output
    if dest.suffix.lower() != '.html':
        parser.error('Choose an HTML filename.')
    output = build()
    dest.parent.mkdir(parents=True, exist_ok=True)
    with dest.open('x', encoding='utf-8', newline='\n') as stream:
        stream.write(output)
    print(dest, dest.stat().st_size, 'bytes')
