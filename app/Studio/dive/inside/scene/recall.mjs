// Load only the selected course's existing public fixture.
async function read(path) {
  const response = await fetch(path, {credentials: 'omit', mode: 'same-origin'});
  if (!response.ok) throw Error('Missing exercise data');
  return response.json();
}

function reveal(panel, action, answer) {
  const button = document.createElement('button');
  button.type = 'button';
  const text = document.createElement('p');
  text.textContent = answer;
  function show(open) {
    text.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
    button.textContent = open ? 'حاول تاني' : action;
    panel.classList.toggle('revealed', open);
  }
  show(false);
  button.onclick = () => show(text.hidden);
  panel.append(button, text);
}

async function flags(panel) {
  const {scores, threshold} = await read('./app/NLP/readback/fixture.json');
  panel.innerHTML = `<p>عدّ المربعات اللي درجتها ${threshold} أو أكتر. هل العدد ده يثبت وجود شروخ؟</p>
    <small class="grid-hint" hidden>الجدول فيه ٨ أعمدة. مرّر الجدول بالعرض عشان تشوفها كلها.</small>
    <div class="score-grid" dir="ltr" role="region" tabindex="0" aria-label="جدول الدرجات، مرّر أفقياً عند الحاجة">
      <table aria-label="درجات المربعات"></table>
    </div>`;
  const table = panel.querySelector('table');
  let count = 0;
  for (const row of scores) {
    const tr = table.insertRow();
    for (const score of row) {
      const cell = tr.insertCell();
      cell.textContent = score.toFixed(3);
      if (score >= threshold) {
        cell.className = 'flagged';
        count++;
      }
    }
  }
  const grid = table.parentElement;
  const hint = panel.querySelector('.grid-hint');
  const resize = new ResizeObserver(() => {
    hint.hidden = grid.scrollWidth <= grid.clientWidth;
  });
  resize.observe(grid);
  resize.observe(table);
  reveal(panel, 'لوّن المربعات', `عدّى الحد ${count} من ${scores.flat().length}. دي أماكن محتاجة مراجعة. مفيش تأكيد لوجود شرخ في السجل.`);
}

async function strips(panel) {
  const {fixtures} = await read('./app/DIP/paired/fixtures.json');
  panel.innerHTML = '<p>لو رسمنا خط واحد من الحواف شبه الرأسية، هينزل فين في كل صورة؟</p><div class="strips"></div>';
  for (const [key, caption] of [['center', 'شريط واحد'], ['two', 'شريطين']]) {
    const sample = fixtures[key];
    const frame = document.createElement('figure');
    const image = new Image();
    image.alt = caption;
    image.src = sample.image;
    frame.style.setProperty('--fit', 100 * sample.fitted / sample.answer.size[0] + '%');
    frame.append(image);
    panel.querySelector('.strips').append(frame);
  }
  reveal(panel, 'اظهر الخط في الصورتين',
    `الخط عند x = ${fixtures.center.fitted} في الصورتين. في الأولى جوّه الشريط، وفي التانية وقع في الفراغ. اختبار المناطق لقى منطقتين منفصلتين فامتنع عن تحديد مركز. الصورتين للتجربة.`);
}

async function sweep(panel) {
  const [{sensorReference}, record] = await Promise.all([
    import('./browser-inference.mjs'), read('./app/NN/record-5064.json')
  ]);
  const samples = Array.from({length: 101}, (_, i) => {
    const raw = [...record.raw];
    raw[0] = (8900 + i) / 10000;
    return sensorReference(record, raw);
  });
  panel.innerHTML = `
    <p>غيّر المسافة الأمامية بس. جرّب 89.11 و89.12 سم وشوف القرار بيتغيّر فين.</p>
    <div dir="ltr">
      <svg viewBox="-4 0 408 142" role="img" aria-label="احتمال التقدم والانعطاف الحاد لليمين بين ٨٩ و٩٠ سم">
        <path d="M0 10H400M0 71H400M0 132H400" stroke="#43686a"/>
        <polyline stroke="#95eed6"/><polyline stroke="#ffd394"/>
        <line y1="4" y2="138" stroke="white"/>
      </svg>
      <input type="range" min="0" max="100" value="100" aria-label="المسافة الأمامية بالسنتيمتر">
      <div class="distances"></div>
    </div>
    <p role="status"></p><small></small>`;
  const slider = panel.querySelector('input');
  const classes = [0, 2];
  panel.querySelectorAll('polyline').forEach((line, j) => {
    line.setAttribute('points', samples.map((s, i) =>
      4 * i + ',' + (132 - 122 * s.probabilities[classes[j]])).join(' '));
  });
  for (const i of [0, 11, 12, 100]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = (89 + i / 100).toFixed(2);
    button.onclick = () => select(i);
    panel.querySelector('.distances').append(button);
  }
  function select(i) {
    const sample = samples[i];
    const cm = (89 + i / 100).toFixed(2) + ' cm';
    slider.value = i;
    slider.setAttribute('aria-valuetext', cm);
    const cursor = panel.querySelector('line');
    cursor.setAttribute('x1', 4 * i);
    cursor.setAttribute('x2', 4 * i);
    panel.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(Number(b.textContent) === 89 + i / 100)));
    const [forward, right] = classes.map(k => (100 * sample.probabilities[k]).toFixed(2) + '%');
    panel.querySelector('[role=status]').innerHTML = `<bdi>${cm}</bdi> · <span>قدّام ${forward}</span> · <span>يمين حاد ${right}</span> · التوقّع ${sample.predicted === record.classes[0] ? 'قدّام' : 'يمين حاد'}`;
    panel.querySelector('small').textContent = i === 100
      ? 'دي القراءة الأصلية في الصف 5064. السجل بيقول يمين حاد، والشبكة غلطت.'
      : 'دي تجربة من غير تصنيف مرصود. باقي القراءات ثابتة زي الصف 5064.';
  }
  slider.oninput = () => select(Number(slider.value));
  select(100);
}

for (const [course, title, build] of [
  ['AIE241', 'عدّ المربعات', flags],
  ['CSE281', 'اختبر مكان الخط', strips],
  ['AIE231', 'جرّب المسافة', sweep]
]) {
  const box = document.createElement('details');
  box.className = 'recall';
  box.lang = 'ar';
  box.dir = 'rtl';
  box.innerHTML = '<summary></summary><div></div>';
  box.querySelector('summary').textContent = title;
  const panel = box.querySelector('div');
  let loaded = false;
  box.addEventListener('toggle', async () => {
    if (!box.open || loaded) return;
    loaded = true;
    panel.textContent = 'بنحمّل المثال…';
    try {
      await build(panel);
    } catch {
      loaded = false;
      panel.textContent = 'المثال مش متاح دلوقتي. اقفل التمرين وافتحه تاني للمحاولة.';
    }
  });
  document.querySelector('#' + course + ' > .tools').after(box);
}
