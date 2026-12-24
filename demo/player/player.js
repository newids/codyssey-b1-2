/* 기록(window.DEMO)을 한 단계씩 보여 준다. 화면·state·요청·DB 값은 모두 기록에서 읽고, 여기서는 그리기만 한다. */
(() => {
  const SPEEDS = [1, 1.5, 2, 0.75];
  const MS_PER_LETTER = 70;
  const BASE_MS = 1300;
  const CODE_LINE_MS = 300;
  const MAX_CHAIN = 4;
  /** 패널이 넘칠 때 차례로 더하는 단계 */
  const DENSITY = ['tight', 'tighter', 'tightest'];
  const MIN_CODE_PX = 11;
  /** 어느 화면에나 있는 작은 부품. 흐름을 읽는 데 방해되지 않게 개수만 보여 준다. */
  const SMALL_PARTS = new Set(['Icon', 'Badge', 'Avatar', 'Card', 'Button', 'FieldMessage', 'CodeBlock', 'ThemeToggle', 'Footer', 'Select', 'PageHeader', 'ProgressBar', 'Input', 'Textarea', 'App', 'ThemeProvider', 'ToastViewport']);
  const STATUS_TEXT = { 200: 'OK', 201: 'Created', 204: 'No Content' };

  const $ = (id) => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const escape = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  /** 장마다 제목 화면 하나 + 동작의 단계들로 펼친다 */
  const programs = window.DEMO.programs.map((program) => ({
    name: program.name,
    chapters: program.chapters,
    frames: program.chapters.flatMap((chapter) => [
      { chapter, isIntro: true, isFirst: true, isLast: false },
      ...chapter.actions.flatMap(({ steps }) => steps.map((step, i) => ({ chapter, steps, step, isFirst: i === 0, isLast: i === steps.length - 1 }))),
    ]),
  }));

  let state = { program: programs[0], index: 0, isPlaying: false, speed: 0, pausesPerAction: false };
  let timer = 0;
  const frameAt = (index = state.index) => state.program.frames[index];
  const firstFrameOf = (program, chapter) => program.frames.findIndex((frame) => frame.chapter === chapter);

  /* ---- 오른쪽 패널 ---- */
  const setPanel = (id, html, isActive) => {
    $(id).classList.toggle('active', isActive);
    $(id).lastElementChild.innerHTML = html;
  };
  const muted = (text) => `<p class="muted">${text}</p>`;

  function routeHtml(routes) {
    return routes.map(({ path, page, params }) => {
      const values = Object.entries(params).map(([key, value]) => `<span class="param">${escape(key)} = ${escape(value)}</span>`).join('');
      return `<p class="route"><code>${escape(path)}</code><span class="to">${escape(page)}</span>${values}</p>`;
    }).join('');
  }

  function chainHtml(values) {
    const shown = values.length > MAX_CHAIN ? [values[0], '…', ...values.slice(-2)] : values;
    return shown.map((value, i) => `<span class="${i === shown.length - 1 ? 'now' : ''}">${escape(value)}</span>`).join('<i>→</i>');
  }

  /** state를 가진 컴포넌트별로 묶는다 */
  function changesHtml(changes) {
    const owners = [...new Set(changes.map(({ key }) => key.split('.')[0]))];
    return owners.map((owner) => {
      const rows = changes.filter(({ key }) => key.split('.')[0] === owner)
        .map(({ key, values }) => `<li><b>${escape(key.slice(owner.length + 1))}</b>${chainHtml(values)}</li>`).join('');
      return `<h3>${escape(owner)}</h3><ul class="changes">${rows}</ul>`;
    }).join('');
  }

  /** 똑같은 요청이 이어지면 한 줄로 합치고 횟수를 적는다 */
  function requestsHtml(requests) {
    const sameAs = (a) => (b) => a.method === b.method && a.url === b.url && a.status === b.status;
    const unique = requests.filter((request, i) => requests.findIndex(sameAs(request)) === i);
    return unique.map((request) => {
      const { method, url, status } = request;
      const times = requests.filter(sameAs(request)).length;
      const isBad = status === 'failed' || status >= 400;
      const label = status === null ? '응답 대기' : status === 'failed' ? '연결 실패' : `${status} ${STATUS_TEXT[status] ?? ''}`;
      return `<li><b>${method}</b><code title="${escape(url)}">${escape(url)}</code><span class="status ${status === null ? 'wait' : isBad ? 'bad' : 'ok'}">${label}${times > 1 ? ` ${times}회` : ''}</span></li>`;
    }).join('');
  }

  function rendersHtml(renders) {
    const main = renders.filter(([name]) => !SMALL_PARTS.has(name));
    const rest = renders.length - main.length;
    const chips = main.map(([name, count]) => `<span>${escape(name)}${count > 1 ? `<small>${count}회</small>` : ''}</span>`).join('');
    return `<p class="chips">${chips}${rest ? `<em>${main.length ? '그 밖에 ' : ''}작은 부품 ${rest}종</em>` : ''}</p>`;
  }

  /** 이 단계에서 읽거나 바꾼 표만 행을 펼치고, 나머지는 행 수만 적는다 */
  function tablesHtml({ tables, requests }) {
    const isOpen = ([table, rows]) => rows.length > 0 && (rows.some((row) => row.mark) || requests.some(({ url }) => url.startsWith(`/rest/v1/${table}`)));
    const entries = Object.entries(tables);
    const opened = entries.filter(isOpen).map(([table, rows]) => {
      const items = rows.map(({ cells: [title, owner, note], mark }) => `<li class="${mark ?? ''}"><b>${escape(title)}</b><span>${escape(owner)}</span><em>${escape(note)}</em></li>`).join('');
      return `<h3>${table}</h3><ul class="rows">${items}</ul>`;
    }).join('');
    const closed = entries.filter((entry) => !isOpen(entry)).map(([table, rows]) => `${table} ${rows.length}행`).join(', ');
    return opened + (closed ? `<p class="muted closed">${closed}</p>` : '');
  }

  /** 내용이 많은 단계는 바뀌지 않은 행과 긴 주소를 접어 한 화면에 맞춘다 */
  function fitInside() {
    const box = $('inside');
    box.scrollTop = 0;
    box.classList.remove(...DENSITY);
    DENSITY.forEach((level) => { if (box.scrollHeight > box.clientHeight) box.classList.add(level); });
  }

  function drawInside(step) {
    setPanel('p-route', routeHtml(step.routes), step.op === '라우트');
    setPanel('p-state', step.changes.length ? changesHtml(step.changes) : muted(step.op === '이벤트' ? '누르기 직전입니다.' : '바뀐 값이 없습니다.'), step.op === '상태');
    setPanel('p-request', step.requests.length ? `<ul class="requests">${requestsHtml(step.requests)}</ul>` : muted('보낸 요청이 없습니다.'), step.op === '요청');
    setPanel('p-render', step.renders.length ? rendersHtml(step.renders) : muted('아직 다시 그리지 않았습니다.'), step.op === '렌더링');
    setPanel('p-table', tablesHtml(step), Object.values(step.tables).flat().some((row) => row.mark));
    fitInside();
  }

  /* ---- 왼쪽 화면 ---- */
  const place = (element, [x, y, w, h]) => Object.assign(element.style, { left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` });

  function drawScreen(step, isAnimated) {
    $('url').textContent = `localhost${step.url}`;
    $('shot').src = `shots/${step.shot}`;
    $('shot').alt = `앱 화면: ${step.cap}`;
    $('spots').replaceChildren(...step.spots.map(({ rect, label }) => {
      const spot = document.createElement('div');
      const tag = document.createElement('b');
      tag.textContent = label;
      const [x, y, w, h] = rect;
      spot.className = `spot${y < 0.07 ? ' below' : ''}${x + w / 2 > 0.8 ? ' right' : x + w / 2 < 0.2 ? ' left' : ''}`;
      place(spot, rect);
      if (h > 0.9) spot.classList.add('inner');
      spot.append(tag);
      return spot;
    }));
    separateTags();
    const cursor = $('cursor');
    cursor.classList.toggle('on', Boolean(step.click));
    if (!step.click) return;
    const [x, y, w, h] = step.click;
    Object.assign(cursor.style, { left: `${(x + Math.min(w / 2, 0.12)) * 100}%`, top: `${(y + h / 2) * 100}%` });
    if (isAnimated && !calm.matches) {
      cursor.animate([{ transform: 'translate(90px,80px)' }, { transform: 'none', offset: 0.7 }, { transform: 'scale(.78)', offset: 0.85 }, { transform: 'none' }], { duration: 1000 / SPEEDS[state.speed], easing: 'ease-out' });
    }
  }

  /** 이름표가 서로 겹치면 두 번째 것을 테두리 아래로 내린다 */
  function separateTags() {
    const [first, second] = [...$('spots').querySelectorAll('b')];
    if (!second) return;
    const a = first.getBoundingClientRect(), b = second.getBoundingClientRect();
    const isApart = a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top;
    if (!isApart) second.parentElement.classList.toggle('below');
  }

  /** 코드가 창보다 길면 읽을 수 있는 크기까지만 줄인다 */
  function fitCode() {
    const box = $('code');
    box.style.removeProperty('--size');
    for (let size = parseFloat(getComputedStyle(box).getPropertyValue('--size')); size > MIN_CODE_PX && box.scrollHeight > box.clientHeight; ) {
      size -= 1;
      box.style.setProperty('--size', `${size}px`);
    }
  }

  function drawCode({ file, lines }) {
    $('code').innerHTML = `<h2>${escape(file)}</h2><ol>${lines.map(({ n, text, hot }) => `<li class="${hot ? 'hot' : ''}"><i>${n}</i><span>${escape(text) || ' '}</span></li>`).join('')}</ol>`;
    $('code').scrollTop = 0;
    fitCode();
  }

  /* ---- 단계 표시 ---- */
  function drawIntro({ chapter, isIntro }) {
    $('intro').hidden = !isIntro;
    $('intro-label').textContent = `${state.program.name} ${state.program.chapters.indexOf(chapter) + 1}장`;
    $('intro-title').textContent = chapter.title;
    $('intro-desc').textContent = chapter.desc;
    $('intro-check').textContent = chapter.check;
    /* 데이터가 바뀐 마지막 장면이 그 장을 가장 잘 보여 준다. 없으면 마지막 장면. */
    const steps = chapter.actions.flatMap((action) => action.steps);
    const { shot } = steps.filter(({ tables }) => tables && Object.values(tables).flat().some((row) => row.mark)).at(-1) ?? steps.at(-1);
    $('intro-shot').hidden = !shot;
    if (shot) $('intro-shot').src = `shots/${shot}`;
  }

  function drawProgress(frame) {
    [...$('chapters').children].forEach((element, i) => {
      const chapter = state.program.chapters[i];
      const own = state.program.frames.filter((f) => f.chapter === chapter).length;
      const position = state.index - firstFrameOf(state.program, chapter) + 1;
      const isCurrent = chapter === frame.chapter;
      element.classList.toggle('done', position >= own);
      element.toggleAttribute('aria-current', isCurrent);
      element.lastElementChild.textContent = isCurrent ? ` ${position}/${own}` : '';
    });
    $('count').textContent = `${state.index + 1} / ${state.program.frames.length}`;
  }

  /** 화면이 바뀔 때 깜빡이지 않게 모두 미리 받는다 (전체 3MB 미만) */
  function preloadShots() {
    const shots = new Set(programs.flatMap(({ frames }) => frames.map(({ step }) => step?.shot).filter(Boolean)));
    shots.forEach((shot) => { new Image().src = `shots/${shot}`; });
  }

  function show(index, isAnimated = true) {
    state = { ...state, index: Math.max(0, Math.min(state.program.frames.length - 1, index)) };
    const frame = frameAt();
    drawIntro(frame);
    const isCode = Boolean(frame.step?.code);
    $('stage').classList.toggle('is-intro', Boolean(frame.isIntro));
    $('screen').hidden = $('inside').hidden = Boolean(frame.isIntro) || isCode;
    $('code').hidden = !isCode;
    if (!frame.isIntro) {
      const { step, steps } = frame;
      const position = steps.indexOf(step);
      $('flow').innerHTML = steps.map(({ op }, i) => `<li class="${i < position ? 'done' : i === position ? 'now' : ''}"${i === position ? ' aria-current="step"' : ''}>${op}</li>`).join('');
      $('cap').textContent = step.cap;
      $('why').textContent = step.why;
      if (isCode) drawCode(step.code);
      else { drawScreen(step, isAnimated); drawInside(step); }
    }
    drawProgress(frame);
    if (location.hash !== `#${frame.chapter.id}`) history.replaceState(null, '', `#${frame.chapter.id}`);
    schedule();
  }

  /* ---- 재생 ---- */
  function readingTime({ isIntro, chapter, step }) {
    if (isIntro) return BASE_MS + (chapter.title.length + chapter.desc.length) * MS_PER_LETTER;
    return BASE_MS + (step.cap.length + step.why.length) * MS_PER_LETTER + (step.code?.lines.length ?? 0) * CODE_LINE_MS;
  }
  function schedule() {
    clearTimeout(timer);
    if (!state.isPlaying) return;
    timer = setTimeout(() => {
      const isEnd = state.index === state.program.frames.length - 1;
      if (isEnd || (state.pausesPerAction && frameAt().isLast)) return setPlaying(false);
      show(state.index + 1);
    }, readingTime(frameAt()) / SPEEDS[state.speed]);
  }
  function setPlaying(isPlaying) {
    state = { ...state, isPlaying };
    $('play').textContent = isPlaying ? '일시 정지' : '재생';
    schedule();
  }
  function togglePlay() {
    if (state.isPlaying) return setPlaying(false);
    const isEnd = state.index === state.program.frames.length - 1;
    const isWaiting = state.pausesPerAction && frameAt().isLast;
    setPlaying(true);
    if (isEnd) show(0);
    else if (isWaiting) show(state.index + 1);
  }
  const move = (delta) => { setPlaying(false); show(state.index + delta); };
  function nextAction() {
    const next = state.program.frames.findIndex((frame, i) => i > state.index && frame.isFirst);
    if (next > 0) show(next);
  }

  function open(program, index) {
    state = { ...state, program };
    [...$('programs').children].forEach((element, i) => element.setAttribute('aria-pressed', programs[i] === program));
    $('chapters').replaceChildren(...program.chapters.map((chapter) => {
      const element = document.createElement('button');
      element.append(chapter.label, document.createElement('small'));
      element.title = chapter.title;
      element.onclick = () => show(firstFrameOf(program, chapter));
      return element;
    }));
    show(index, false);
  }
  function openFromHash() {
    const id = location.hash.slice(1);
    const program = programs.find(({ chapters }) => chapters.some((chapter) => chapter.id === id)) ?? programs[0];
    const chapter = program.chapters.find((c) => c.id === id) ?? program.chapters[0];
    open(program, firstFrameOf(program, chapter));
  }

  $('programs').replaceChildren(...programs.map((program) => {
    const element = document.createElement('button');
    element.textContent = program.name;
    element.onclick = () => open(program, 0);
    return element;
  }));
  $('play').onclick = togglePlay;
  $('prev').onclick = () => move(-1);
  $('next').onclick = () => move(1);
  $('next-action').onclick = nextAction;
  $('pause-mode').onclick = ({ currentTarget }) => {
    state = { ...state, pausesPerAction: !state.pausesPerAction };
    currentTarget.setAttribute('aria-pressed', state.pausesPerAction);
  };
  $('speed').onclick = ({ currentTarget }) => {
    state = { ...state, speed: (state.speed + 1) % SPEEDS.length };
    currentTarget.textContent = `속도 ${SPEEDS[state.speed]}배`;
    schedule();
  };
  /* 마우스로 누른 버튼에 포커스가 남으면 Space와 Enter가 그 버튼을 다시 누른다. 키보드로 누른 경우는 그대로 둔다. */
  addEventListener('click', (event) => { if (event.detail > 0) event.target.closest?.('button')?.blur(); });
  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const isOnControl = Boolean(event.target.closest?.('button,a'));
    const run = { ArrowRight: () => move(1), ArrowLeft: () => move(-1), ...(isOnControl ? {} : { ' ': togglePlay, Enter: nextAction }) }[event.key];
    if (!run) return;
    event.preventDefault();
    run();
  });
  addEventListener('hashchange', () => { if (location.hash.slice(1) !== frameAt().chapter.id) openFromHash(); });

  addEventListener('resize', () => { if (frameAt().isIntro) return; if (frameAt().step.code) fitCode(); else fitInside(); });

  openFromHash();
  preloadShots();
  if (!calm.matches) setPlaying(true);
})();
