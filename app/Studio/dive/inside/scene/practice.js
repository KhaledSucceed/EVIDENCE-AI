// The guide remains usable without scripting. Keep technical notes and timed cues intact.
(() => {
  const dialog = document.getElementById('practice');
  const stage = document.getElementById('stage');
  const launcher = document.getElementById('drill');
  const who = document.getElementById('who');
  const prompt = 'Answer aloud first. Give one example and say where the evidence stops.';
  const rows = [...document.querySelectorAll('article[data-speaker]')];
  const label = {AIE241: 'Language', CSE281: 'Images', AIE231: 'Networks'};
  const format = card => label[card.course] + '  /  ' + (card.who === 'TBD' ? 'Speaker pending' : card.who);
  const byId = id => defenseCards.filter(c => c.id === id);
  let queue, missed, current, total, origin, practiceFollow;
  const element = (type, text, cls) => {
    const el = document.createElement(type);
    el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };

  function button(text, action, cls = '') {
    const node = element('button', text, cls);
    node.type = 'button';
    node.onclick = action;
    return node;
  }

  function solution(card, follow = false) {
    const block = element('div', '', 'answer');
    if (follow) {
      block.append(element('p', card.reply, 'lead-answer'));
      return block;
    }
    const line = element('p', card.ar, 'arabic');
    line.lang = 'ar';
    line.dir = 'rtl';
    const next = element('details', '', 'follow');
    next.append(element('summary', card.follow), element('p', card.reply));
    block.append(element('p', card.answer, 'lead-answer'), element('p', card.proof),
      element('p', card.limit, 'limit'), line, element('small', 'Follow-up', 'eyebrow'), next);
    return block;
  }

  // Native disclosure lets students read a question without seeing the response.
  for (const row of rows) {
    const cards = byId(row.id);
    if (!cards.length) continue;
    const study = element('details', '', 'study');
    const sheet = element('div', '', 'sheet');
    study.append(element('summary', 'Answer & English script'), sheet);
    for (const card of cards) {
      const script = element('details', '', 'script');
      script.append(element('summary', 'Say it in English  ·  ' + card.when), element('p', card.speech));
      const answer = element('details', '', 'unfold');
      answer.append(element('summary', 'Check my answer'), solution(card));
      sheet.append(element('small', card.cue, 'cue'), element('h4', card.question), answer, script);
    }
    row.querySelector('.speak60').after(study);
  }

  function start(cards, follow, trigger) {
    if (!cards.length) return;
    origin = trigger;
    queue = [...cards];
    total = cards.length;
    practiceFollow = follow;
    missed = [];
    if (!dialog.open) dialog.showModal();
    advance();
  }

  function advance() {
    current = queue.shift();
    const round = document.getElementById('round');
    round.max = total;
    round.value = current ? total - queue.length - 1 : total;
    document.getElementById('place').textContent = current
      ? (practiceFollow ? 'Follow-up' : 'Question') + ' ' + (round.value + 1) + ' / ' + total
      : 'Round complete';
    const title = element('h2', '', 'ask');
    title.id = 'prompt';
    title.tabIndex = -1;
    const actions = element('div', '', 'actions');
    if (!current) {
      title.textContent = (total - missed.length) + ' of ' + total + ' recalled';
      const detail = missed.length ? 'One more pass through the questions you marked for practice.'
        : practiceFollow ? 'Try explaining the examples in your own words.' : 'Ready for a harder question on each example?';
      const next = missed.length ? missed : filtered();
      const follow = missed.length ? practiceFollow : !practiceFollow;
      actions.append(button(missed.length ? 'Retry missed' : follow ? 'Try follow-ups' : 'Main questions',
        () => start(next, follow, origin), 'primary'), button('Finish', () => dialog.close()));
      stage.replaceChildren(title, element('p', detail), actions);
    } else {
      title.textContent = practiceFollow ? current.follow : current.question;
      const hint = element('details', '', 'tip');
      hint.append(element('summary', 'Give me a cue'), element('p', current.cue));
      const show = button('Reveal answer', () => {
        const text = solution(current, practiceFollow);
        const grade = retry => {
          if (retry) missed.push(current);
          advance();
        };
        actions.replaceChildren(button('Try again later', () => grade(true)), button('Got it', () => grade(false), 'primary'));
        hint.replaceWith(text);
        text.tabIndex = -1;
        text.focus({preventScroll: true});
      }, 'primary');
      actions.append(show);
      stage.replaceChildren(element('small', format(current) + '  ·  ' + current.when, 'eyebrow'), title,
        element('p', practiceFollow ? 'Answer the follow-up in one or two sentences.' : prompt, 'instruction'), hint, actions);
    }
    dialog.scrollTop = 0;
    title.focus({preventScroll: true});
  }

  function filtered() {
    return defenseCards.filter(c => !who.value || who.value === c.who);
  }
  function update() {
    launcher.textContent = 'Practise ' + filtered().length + (filtered().length === 1 ? ' question' : ' questions');
  }
  launcher.hidden = false;
  launcher.onclick = () => start(filtered(), false, launcher);
  document.getElementById('exit').onclick = () => dialog.close();
  dialog.addEventListener('close', () => origin?.focus({preventScroll: true}));
  // The original guide updates its count on name changes, deep links and history navigation.
  new MutationObserver(update).observe(document.getElementById('count'), {childList: true});
  update();
})();
