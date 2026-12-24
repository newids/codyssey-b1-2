/* 화면 전체를 쓰는 장면 넷: 비스듬히 나는 페이지, 라우터 허브, 필름 스트립, 결과 목록.
 * 움직임의 원리는 video-shotcraft(Apache-2.0)의 샷 레시피를 참고해 GSAP으로 새로 썼다:
 * graze-face-tour, integration-hub-map, word-relay-filmstrip, list-stack-press, vertical-word-roll-blur-cycle
 * 상태 객체(G, FILM, ROLL)만 타임라인이 바꾸고, HOOKS가 매 프레임 그 값으로 그린다. */
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const byId = (id) => document.getElementById(id);

/* ── 세로 단어 롤: 거리로 흐림, 투명도, 색을 정한다 ── */
const WORDS = [['뼈대', 2], ['데이터', 4], ['상태', 6], ['화면', 11]];
const ROW = 124;
const ROLL = { p: 0 };
const rollEase = (u) => {
  const quint = 1 - (1 - u) ** 5, back = 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2;
  return .7 * quint + .3 * back;
};
const ROLL_HTML = `<div class="abs" id="plan">
  <svg width="0" height="0" style="position:absolute">${WORDS.map((_, i) => `<filter id="vb${i}" x="-10%" y="-40%" width="120%" height="180%"><feGaussianBlur stdDeviation="0 0"/></filter>`).join('')}</svg>
  <p class="lead">의존성이 적은 것부터, 열한 단계로</p>
  <div class="roll"><span>한 층씩 쌓는</span><div class="reel"><div id="reel">${WORDS.map(([w], i) => `<div id="w${i}">${w}</div>`).join('')}</div></div></div>
  <p class="tail">그래야 단계마다 바로 실행해 볼 수 있다.</p></div>`;
const drawRoll = () => {
  byId('reel').style.transform = `translateY(${ROW * (1 - ROLL.p)}px)`;
  WORDS.forEach((_, i) => {
    const d = Math.abs(i - ROLL.p), n = byId('w' + i), k = clamp01(1 - 2.4 * d);
    const blur = d < 1 ? 5 * d : 5 + 3 * Math.min(d - 1, 1);
    byId('vb' + i).firstChild.setAttribute('stdDeviation', `0 ${blur.toFixed(2)}`);
    n.style.filter = blur > .05 ? `url(#vb${i})` : 'none';
    n.style.opacity = d < 1 ? 1 - .65 * d : Math.max(.1, .35 - .23 * (d - 1));
    n.style.color = `color-mix(in oklch, oklch(38% .13 225) ${k * 100}%, oklch(50% .03 250))`;
  });
};

/* ── 비스듬히 나는 페이지와 라우터 허브: 같은 판의 앞면과 뒷면 ── */
const PW = 2400, PH = 1600, HUB = { x: 960, y: 610, s: .26 };
const G = { o: 0, rx: 57, rz: -17, s: 1.1, x: 0, y: 0, px: 0, py: 0, flip: 0, fog: 1, tag: 1 };
const NOTES = ['useEffect는 언제 실행될까', 'props와 state 고르기', '커스텀 훅으로 옮기기', '리스트에 key가 필요한 이유', 'Context를 쓰는 기준', '폼 검증을 나눈 방법'];
const noteCard = (title, i) => `<div class="nc"><span class="pill nb">학습 노트</span><div class="nt">${title}</div><div class="nl" style="width:88%"></div><div class="nl" style="width:${70 - i * 6}%"></div></div>`;
const PARTS = [
  ['PageHeader', 110, 110, 1500, 250, '<div class="ph">학습 노트</div><div class="pd">배운 것을 내 말로 다시 쓴 기록</div>'],
  ['Button', 1830, 150, 460, 150, '<div class="pb">+ 새 노트</div>'],
  ['Input', 110, 470, 1220, 140, '<div class="pi">제목으로 검색…</div>'],
  ['Select', 1380, 470, 910, 140, '<div class="pi">모든 레슨<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></div>'],
  ...NOTES.map((t, i) => ['NoteCard', 110 + i % 3 * 740, 730 + Math.floor(i / 3) * 420, 700, 380, noteCard(t, i)]),
];
const LIFT = PARTS.map(() => ({ h: 1 }));
const PAGE_ROUTES = [
  ['/', '/login', '/lessons', '/lessons/:slug', '*'],
  ['/notes', '/notes/:id', '/notes/new', '/notes/:id/edit', '/profile'],
];
const NEEDS_LOGIN = ['/notes/new', '/notes/:id/edit', '/profile'];
const PIPE = ['oklch(70% .14 215)', 'oklch(66% .16 280)', 'oklch(70% .14 162)', 'oklch(68% .15 245)', 'oklch(66% .17 310)'];
const AMBER = 'oklch(74% .14 75)';
const PILL = { w: 370, h: 84, pitch: 106 };
const pillY = (k) => HUB.y + (k - 2) * PILL.pitch;
const pipePath = (side, k) => {
  const x0 = side ? 1820 - PILL.w : 100 + PILL.w, x1 = HUB.x + (side ? 1 : -1) * (PW * HUB.s / 2 - 4), y1 = HUB.y + (k - 2) * 62, m = (x0 + x1) / 2;
  return `M${x0} ${pillY(k)}C${m} ${pillY(k)} ${m} ${y1} ${x1} ${y1}`;
};
const pipes = PAGE_ROUTES.flatMap((col, side) => col.map((r, k) => ({ d: pipePath(side, k), c: NEEDS_LOGIN.includes(r) ? AMBER : PIPE[k], phase: (side * 5 + k) * .37 % 1 })));
const GRAZE_HTML = `<div class="abs" id="graze"><div id="page3d">
    <div id="front">${PARTS.map(([name, x, y, w, h, html], i) => `<div class="part3" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><i class="sh wide" id="sw${i}"></i><i class="sh" id="sh${i}"></i><div class="bd" id="bd${i}">${html}<span class="tag mono">${name}</span></div></div>`).join('')}</div>
    <div id="back"><svg width="520" height="420" viewBox="-130 -105 260 210" fill="none" stroke="oklch(38% .13 225)" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">${PLATES[9][2]}</svg><div class="mono">React Router</div><p>주소 10개</p></div>
  </div><div id="dof"></div></div>
  <div class="abs" id="edge" style="left:${HUB.x - 5}px;top:${HUB.y - PH * HUB.s / 2 - 20}px;height:${PH * HUB.s + 40}px"></div>
  <svg class="abs" id="pipes" width="1920" height="1080" fill="none" stroke-linecap="round">${pipes.map((p) => `<g style="stroke:${p.c}"><path class="pg" pathLength="1" stroke-width="26" opacity=".22" d="${p.d}"/><path class="pg" pathLength="1" stroke-width="11" d="${p.d}"/><path class="fl" pathLength="1" stroke-width="5" style="stroke:#fff" stroke-dasharray=".14 .36" d="${p.d}"/></g>`).join('')}</svg>
  ${PAGE_ROUTES.map((col, side) => col.map((r, k) => `<div class="pane rt3 ${NEEDS_LOGIN.includes(r) ? 'lk3' : ''}" style="left:${side ? 1820 - PILL.w : 100}px;top:${pillY(k) - PILL.h / 2}px;width:${PILL.w}px;height:${PILL.h}px;background-color:rgba(255,255,255,.92)">${r}${NEEDS_LOGIN.includes(r) ? ICON.lock : ''}</div>`).join('')).join('')}`;
const FLOAT_H = 170;
const drawGraze = () => {
  const box = byId('graze');
  box.style.display = G.o > .001 ? '' : 'none';
  if (G.o <= .001) return;
  box.style.opacity = G.o;
  /* 정면으로 설 때 소실점을 허브 중심으로 옮겨야 뒤집힘이 위아래로 고르다 */
  box.style.perspectiveOrigin = `50% ${28 + (HUB.y / 10.8 - 28) * (1 - G.fog)}%`;
  const fog = G.fog > .001 ? `linear-gradient(rgba(0,0,0,${1 - G.fog}) 23%, #000 ${23 + 17 * G.fog}%)` : 'none';
  box.style.maskImage = fog; byId('dof').style.opacity = G.fog;
  byId('page3d').style.transform = `translate(${G.x}px,${G.y}px) rotateX(${G.rx}deg) rotateZ(${G.rz}deg) scale3d(${G.s},${G.s},${G.s}) translate(${G.px}px,${G.py}px) rotateY(${G.flip}deg)`;
  byId('front').style.visibility = G.flip < 90 ? 'visible' : 'hidden';
  byId('back').style.visibility = G.flip < 90 ? 'hidden' : 'visible';
  if (G.flip >= 90) return;
  LIFT.forEach(({ h }, i) => {
    /* 흐림은 고정해 두고 두 겹의 투명도만 바꾼다. 매 프레임 흐림을 다시 계산하면 재생이 끊긴다 */
    const near = byId('sh' + i).style, far = byId('sw' + i).style;
    byId('bd' + i).style.transform = `translateZ(${2 + h * FLOAT_H}px)`;
    near.transform = far.transform = `translate3d(${h * 60}px,${h * 80}px,1px) scale(${1 + h * .06})`;
    near.opacity = .12 + .3 * Math.max(0, 1 - Math.abs(h - .25) * 4); far.opacity = .3 * Math.min(1, h * 2);
  });
  document.querySelectorAll('#front .tag').forEach((n) => { n.style.opacity = G.tag; });
};

/* ── 필름 스트립: 단어가 바뀔 때만 한 칸 움직인다 ── */
const FILM = { p: -1 };
const CARD = { x: 80, w: 1000, h: 570, gap: 96 };
const VERBS = [
  ['등록한다', 'POST 201', '상세 화면으로 이동', 'crud-2-form-preview', 'crud-3-created', [53.2, 87.3]],
  ['수정한다', 'PATCH 200', '79ms 뒤 다시 조회 (GET 200)', 'crud-4-edit-form', 'crud-5-updated', [53, 75]],
  ['삭제한다', 'DELETE 204', '65ms 뒤 다시 조회 (GET 200)', 'crud-6-delete-confirm', 'crud-7-deleted', [54.6, 72.3]],
];
const FILM_HTML = `<div class="abs" id="film">${VERBS.map(([, , , a, b, [x, y]], i) => `<div class="fc ${i % 2 ? 'fd' : ''}" id="fc${i}"><div class="fi"><img src="assets/screenshots/${a}.jpg" alt=""><img id="after${i}" src="assets/screenshots/${b}.jpg" alt=""><div class="ring" id="rg${i}" style="left:${x}%;top:${y}%"></div></div></div>`).join('')}</div>
  <svg class="abs" id="leader" style="left:0;top:0" width="1920" height="1080"><path pathLength="1" d="M${CARD.x + CARD.w + 14} 540H1178" fill="none" stroke="oklch(38% .13 225)" stroke-width="5" stroke-linecap="round"/></svg>
  <div class="abs" id="resT">배포된 사이트에서<br>실제로 확인한 기록</div>
  <div class="abs relay" style="top:386px"><div id="noun">노트를</div></div>
  <div class="abs relay" style="top:540px">${VERBS.map(([v], i) => `<div class="verb" id="vb-${i}">${[...v].map((c) => `<span>${c}</span>`).join('')}</div>`).join('')}</div>
  ${VERBS.map(([, code, note], i) => `<div class="abs proof" id="pf${i}"><b class="mono">${code}</b>${note}</div>`).join('')}`;
const drawFilm = () => VERBS.forEach((_, i) => {
  const d = i - FILM.p, k = Math.min(1, Math.abs(d)), n = byId('fc' + i).style;
  n.transform = `translateY(${d * (CARD.h + CARD.gap)}px) scale(${1 - .06 * k})`;
  n.opacity = 1 - .5 * k;
  n.filter = k > .01 ? `blur(${3 * k}px)` : 'none';
});

/* ── 결과 목록: 한 장 내려앉을 때마다 더미가 눌리고 숫자가 오른다 ── */
const CHECKS = [['라우트', '10개'], ['원격 CRUD', '등록, 수정, 삭제'], ['폼 검증', '실패 표시까지'], ['재사용 UI', '16개'], ['커스텀 훅', '화면에서 분리'], ['전역 Context', '3개'], ['로그인', '보호 라우트 3곳'], ['테스트', '61개 통과']];
const DIGIT_H = 124;
const END_HTML = `<div class="abs h2" id="end">React Playground<br>미션 수행 결과</div>
  <div class="abs" id="count"><div class="dg"><div id="digits">${CHECKS.concat([0]).map((_, i) => `<div>${i}</div>`).join('')}</div></div><span>/ ${CHECKS.length}</span></div>
  <div class="abs" id="pile">${CHECKS.map(([a, b], i) => `<div class="chk" style="top:${i * 67}px"><i class="gz"></i>${ICON.check}<b>${a}</b><span>${b}</span></div>`).join('')}</div>
  <div class="abs pill mono" id="url">codyssey-b1-2-react.vercel.app</div>`;

HOOKS.push(drawRoll, drawGraze, drawFilm);
