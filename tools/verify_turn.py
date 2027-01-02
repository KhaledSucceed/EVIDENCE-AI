"""Exercise the new page or its single-file export against the reference model.

Example:
    python -B tools/verify_turn.py --executable /usr/bin/chromium
    python -B tools/verify_turn.py --browser webkit --standalone ../The-Blind-Turn.html

All requests stay local. The presentation clock is simulated with Playwright.
"""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import threading
from urllib.parse import quote

import numpy as np
from playwright.sync_api import sync_playwright

from export_turn import ROOT, SOURCE, load_inputs, source

sys.path.insert(0, str(ROOT))
from app.NN import main as nn  # noqa: E402


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def compare(page):
    data = load_inputs()
    x, y = nn.load(SOURCE / 'sensor_readings_4.csv')
    x, y = x[4364:], y[4364:]
    selected = nn.predict(x)
    model = np.asarray(page.evaluate('M.test.map(m=>m.nn.p)'))
    np.testing.assert_allclose(model, selected, rtol=1e-12, atol=1e-13)
    normalized = (x-np.array(data['mean']))/np.array(data['std'])
    baseline = nn.forward(normalized, np.array(data['linear']), 0)[1]
    np.testing.assert_allclose(page.evaluate('M.test.map(m=>m.linear.p)'), baseline, rtol=1e-12, atol=1e-13)
    for k, count in enumerate((10, 20, 0, 0)):
        perturbed = nn.predict(x-.01*np.eye(4)[k])
        changed = np.flatnonzero(perturbed.argmax(1) != selected.argmax(1))
        assert len(changed) == count
        assert page.evaluate(f'M.changes[{k}].map(row=>row.id)') == (changed+4364).tolist()
        if count:
            np.testing.assert_allclose(page.evaluate(f'M.changes[{k}].map(row=>row.edited.p)'),
                                       perturbed[changed], rtol=1e-12, atol=1e-13)
    assert page.evaluate("M.flipped") == 10
    assert page.evaluate("M.confusion") == nn.R['selected']['confusion']
    assert page.evaluate("M.groups.map(g=>g.length)") == [994, 77, 3, 18]
    assert int(sum(model.argmax(1) == y)) == 1071
    raw = np.tile(x[5064-4364], (101, 1))
    raw[:, 0] = np.arange(8900, 9001) / 10000
    curve = nn.predict(raw)
    browser = page.evaluate('Array.from({length:101},(_,i)=>M.front(89+i/100).nn.p)')
    np.testing.assert_allclose(curve, browser, rtol=1e-12, atol=1e-13)
    assert np.all(curve.argmax(1)[:12] == 2) and np.all(curve.argmax(1)[12:] == 0)
    assert 89.11 < page.evaluate('M.crossing') < 89.12
    assert page.evaluate('M.stable && M.high.h.filter(v=>v>0).length===10')
    assert abs(page.evaluate('M.delta.reduce((a,b)=>a+b,0)+M.high.gap-M.low.gap')) < 1e-12
    assert abs(page.evaluate('D.training.before[110]-.02*M.velocity-D.training.after[110]')) < 1e-12
    print('All test rows for both checkpoints, all 101 slider positions and the training step agree.', flush=True)


def interact(page):
    def click(action):
        page.locator(f'button[data-action="{action}"]:visible').first.click()

    def value(expression):
        return page.evaluate(expression)

    def fill(i, v):
        page.locator('#raw'+str(i)).fill(str(v))

    assert value('S.scene') == 0
    control = page.locator('.rover-control')
    assert control.is_visible() and not page.locator('.robot img').count()
    control.click()
    page.wait_for_function('document.querySelector(".robot img")?.naturalWidth === 2880')
    assert control.get_attribute('aria-valuenow') == '30'
    control.press('Home')
    control.press('ArrowLeft')
    assert value('S.scene') == 0 and control.get_attribute('aria-valuenow') == '350'
    control.press('ArrowRight')
    assert control.get_attribute('aria-valuenow') == '0'
    assert not page.locator('.robot img').is_visible()
    value("location.hash = 'talk'")
    page.locator('dialog[data-page="talk"] .speech').wait_for()
    assert value('S.scene === 1 && $("sheet").textContent.includes(speakers[0])')
    click('close')
    click('prev')
    assert value('S.scene') == 0
    page.locator('#scene .primary').click()
    assert value('S.scene') == 1
    for i, hits in enumerate([4, 2, 0, 1]):
        click(f'guess:{i}')
        assert page.locator('.observation.hit').count() == hits
    click('next')
    for i in range(4):
        click(f'axis:{i}')
        assert value('S.axis') == i and page.locator('.sector.selected').count() == 1
    click('next')
    for unit in range(12):
        click(f'unit:{unit}')
        assert value('S.unit') == unit
        assert page.locator('#units [aria-pressed=true]').count() == 1
    click('next')
    for step in range(4):
        click('learn:'+str(step))
    assert '26.13' in page.locator('.large-value').inner_text()
    click('next')
    for group in range(5):
        click('subset:'+str(group))
        assert value('S.subset') == group
    click('evidence')
    page.locator('details:has(#epoch) summary').click()
    assert value('D.curve.length') == 100
    assert value('D.curve.indexOf(Math.min(...D.curve))') == 97
    for epoch in [1, 50, 100, 98]:
        page.locator('#epoch').fill(str(epoch))
        assert value('$("valLabel").textContent===($("epoch").value+" · "+fmt(D.curve[$("epoch").valueAsNumber-1],6))')
    page.locator('details.paired summary').click()
    means = page.locator('details.paired table').inner_text()
    for figure in ['99.14%', '98.88%', '0.04601', '0.04293']:
        assert figure in means
    click('close')
    click('next')
    assert '72.78%' in page.locator('#prediction').inner_text()
    for cm, winner in [(89.12, 0), (89.11, 2)]:
        click('cm:'+str(cm))
        assert value('S.last.nn.winner') == winner
        assert value('$("driveRover").classList.contains("sharp")') == (winner == 2)
        assert value('S.last.actual') is None
    click('editTrial')
    assert value('S.lab.actual') is None
    assert page.locator('#raw0').input_value() == '89.11'
    fill(0, 90)
    assert value('S.lab.match') is False
    for v in [0, -1, 501, '', .001]:
        fill(0, v)
        assert page.locator('#invalid').is_visible()
        assert page.locator('#labResult').is_hidden()
    click('restore')
    for i in range(4):
        fill(i, 38.25+i)
        assert value('S.lab.match') is None
    click('restore')
    click('decrease')
    assert '53.15%' in page.locator('#labResult').inner_text()
    for group, size in [('misses', 21), ('reversals', 3), ('gains', 77), ('all', 1092)]:
        page.locator('#filter').select_option(group)
        assert page.locator('#record option').count() == size
        original = value('S.lab.id')
        click('rowNext')
        assert value('S.lab.id') != original
        click('rowBack')
        assert value('S.lab.id') == original
    page.locator('#record').select_option('5152')
    assert value('S.lab.match') is True
    assert '86.64%' in page.locator('#labResult').inner_text()
    click('close')
    for key, row, truth in [('1', 5064, None), ('2', 5064, False), ('3', 5152, True)]:
        page.keyboard.press(key)
        assert value('S.last.id') == row and value('S.last.match') is truth
        assert value('$("driveRover").classList.contains("sharp")') == (key != '2')
    click('evidence')
    assert '89.114' in page.locator('#sheet').inner_text()
    page.keyboard.press('Escape')
    click('language')
    assert value("document.documentElement.dir") == 'rtl'
    page.keyboard.press('ArrowLeft')
    assert value('S.scene') == 7
    click('evidence')
    for k, count in [(1, 20), (2, 0), (3, 0), (0, 10)]:
        click('sector:'+str(k))
        assert page.locator('.switch-case').count() == count
    click('traceEdit:5064')
    assert value('S.lab.actual===null && S.lab.raw[0]===.89')
    page.locator('#sheet button.back-compare').click()
    click('traceOriginal:5064')
    assert value('S.lab.match===false && S.lab.raw[0]===.9')
    click('close')
    click('question')
    assert page.locator('#questionChoice option').count() == 21
    for i in range(21):
        page.locator('#questionChoice').select_option(str(i))
        assert not value('S.known')
        click('reveal')
        assert value('S.known && $("reply").textContent.includes(bank[S.question][4])')
    click('close')
    click('language')
    print('All six chapters, Arabic, Q&A, numerical validation, shortcuts and restoring real records passed.', flush=True)


def timed(page):
    ev = page.evaluate
    # Hold wall time still while assertions and rendering run on slow machines.
    page.clock.install(time=1767225600)
    page.clock.pause_at(1767225610)
    page.locator('[data-action="timed"]').first.click()
    page.clock.fast_forward(13000)
    assert ev('S.guess') == 0
    page.locator('[data-action="time"]').click()
    assert not ev('running')
    remaining = ev('seconds()')
    page.clock.fast_forward(45000)
    assert ev('seconds()') == remaining
    page.locator('[data-action="time"]').click()
    page.clock.fast_forward(28000)
    assert ev('S.scene===2 && S.axis===0')
    page.locator('[data-action="axis:3"]').click()
    page.clock.fast_forward(35000)
    assert ev('S.scene===2 && S.axis===3 && running')
    for jump, chapter, cue in [(5000, 3, 'S.unit===1'), (24000, 3, 'S.unit===0'),
                               (31000, 3, 'S.unit===1'), (10000, 4, 'S.learn===0'),
                               (37000, 4, 'S.learn===3'), (30000, 5, 'S.subset===1'),
                               (12000, 5, 'S.subset===2'), (21000, 6, 'S.last.id===5064')]:
        page.clock.fast_forward(jump)
        assert ev('S.scene') == chapter and ev(cue), ev('[seconds(),S.scene,S.unit,S.learn,S.subset]')
        assert ev('$("speakerTime").textContent.length') >= 4
    assert ev('S.last.match') is False
    page.clock.fast_forward(20000)
    assert ev('S.last.match') is None
    page.clock.fast_forward(18000)
    assert ev('S.last.match') is False
    page.clock.fast_forward(4000)
    assert ev('S.last.id') == 5152
    page.clock.fast_forward(12000)
    assert ev('S.scene') == 7 and not ev('running')
    print('Five-minute run, pause, chapter boundaries and all three closing cues passed.', flush=True)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--browser', choices=('chromium', 'firefox', 'webkit'), default='chromium')
    ap.add_argument('--executable')
    ap.add_argument('--mobile', action='store_true')
    ap.add_argument('--standalone', type=Path)
    args = ap.parse_args()
    assert (ROOT/'app/Studio/turn/data.js').read_text('utf-8') == source()
    path = (args.standalone or ROOT/'NN.html').resolve()
    server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(path.parent)))
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    origin = 'http://127.0.0.1:' + str(server.server_port) + '/'
    address = origin + quote(path.name)
    if args.standalone and args.browser != 'chromium':
        address = path.as_uri()
    try:
        with sync_playwright() as pw:
            engine = getattr(pw, args.browser)
            browser = engine.launch(executable_path=args.executable)
            options = pw.devices['iPhone 13 Mini'] if args.mobile else {'viewport': {'width': 1280, 'height': 720}}
            context = browser.new_context(**options, reduced_motion='reduce')
            page = context.new_page()
            page.set_default_timeout(6500)
            errors, requests = [], []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('request', lambda r: requests.append(r.url))
            page.on('response', lambda r: errors.append(r.status) if r.status >= 400 else None)
            page.goto(address)
            page.evaluate('document.fonts.ready')
            assert not errors, errors
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            if args.standalone:
                context.set_offline(True)
            compare(page)
            interact(page)
            timed(page)
            assert not errors, errors
            for url in requests:
                assert url == address or url.startswith(('data:', 'blob:')) or (
                    not args.standalone and url.startswith(origin)), url[:128]
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


if __name__ == '__main__':
    main()
