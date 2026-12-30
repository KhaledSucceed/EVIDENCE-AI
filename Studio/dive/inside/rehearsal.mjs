// Use the published slot and cue times, including the shorter DIP room cut.
let active = null;

function seconds(stamp) {
  const [minutes, rest] = stamp.split(':').map(Number);
  return minutes * 60 + rest;
}

function addClock(script) {
  const slot = script.querySelector('summary bdi').textContent.split('·').pop();
  const [from, to] = slot.split('–').map(seconds);
  const length = to - from;
  const lines = [...script.querySelectorAll('ol li')];
  const marks = lines.map(line => seconds(line.querySelector('time').textContent));
  if (!(length > 0) || marks[0] !== 0 ||
      marks.some((n, i) => !(n < length) || (i && n <= marks[i - 1]))) return;

  const bar = document.createElement('div');
  bar.className = 'cue-clock';
  bar.lang = 'ar';
  bar.dir = 'rtl';
  bar.innerHTML = `
    <button type="button">ابدأ بالوقت</button>
    <button type="button" hidden>كل السطور</button>
    <span role="status"></span><bdi dir="ltr" role="timer"></bdi>
    <progress value="0" max="${length}" aria-label="الوقت اللي عدّى" hidden></progress>`;
  const [toggle, reset] = bar.querySelectorAll('button');
  const status = bar.querySelector('span');
  const counter = bar.querySelector('bdi');
  const progress = bar.querySelector('progress');
  const list = script.querySelector('ol');
  const handoff = script.querySelector('.pass60');
  list.before(bar);
  let elapsed = 0, began, interval = null, previous = -1;
  const clock = {script, stop, pause};

  function cancel() {
    clearInterval(interval);
    interval = null;
  }

  function stop() {
    cancel();
    if (active === clock) active = null;
    elapsed = 0;
    previous = -1;
    script.classList.remove('practising', 'finished');
    reset.hidden = progress.hidden = true;
    status.textContent = counter.textContent = '';
    toggle.textContent = 'ابدأ بالوقت';
    list.removeAttribute('aria-live');
    handoff.removeAttribute('role');
    for (const line of lines) line.removeAttribute('aria-current');
  }

  function paint() {
    const second = Math.min(length, Math.floor(elapsed / 1000));
    if (second === previous) return;
    previous = second;
    const left = length - second;
    counter.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
    progress.value = second;
    if (!left) {
      cancel();
      script.classList.add('finished');
      handoff.setAttribute('role', 'status');
      status.textContent = 'انتهى دورك';
      toggle.textContent = 'جرّب تاني';
      return;
    }
    const next = lines[marks.findLastIndex(t => t <= second)];
    if (next.hasAttribute('aria-current')) return;
    for (const line of lines) line.removeAttribute('aria-current');
    next.setAttribute('aria-current', 'step');
  }

  function tick() {
    elapsed = performance.now() - began;
    paint();
  }

  function pause() {
    if (interval === null) return;
    cancel();
    tick();
    if (elapsed < length * 1000) {
      toggle.textContent = 'كمّل';
      status.textContent = 'متوقّف، فاضل';
    }
  }

  toggle.addEventListener('click', () => {
    if (interval !== null) return pause();
    if (active && active !== clock) active.stop();
    if (elapsed >= length * 1000) stop();
    active = clock;
    script.classList.add('practising');
    reset.hidden = progress.hidden = false;
    toggle.textContent = 'وقّف مؤقتًا';
    status.textContent = 'فاضل';
    list.setAttribute('aria-live', 'polite');
    began = performance.now() - elapsed;
    interval = setInterval(tick, 100);
    tick();
    bar.scrollIntoView({block: 'start'});
  });
  reset.addEventListener('click', () => {
    stop();
    toggle.focus({preventScroll: true});
  });
  script.addEventListener('toggle', () => { if (!script.open) stop(); });
}

for (const script of document.querySelectorAll('.speak60')) addClock(script);
document.addEventListener('visibilitychange', () => { if (document.hidden) active?.pause(); });
window.addEventListener('pagehide', () => active?.stop());
window.addEventListener('beforeprint', () => active?.pause());
window.addEventListener('hashchange', () => active?.stop());
new MutationObserver(() => {
  if (active?.script.closest('[hidden]')) active.stop();
}).observe(document.querySelector('main'), {subtree: true, attributes: true, attributeFilter: ['hidden']});
