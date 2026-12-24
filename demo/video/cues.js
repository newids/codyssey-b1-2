/* 효과음 시간표. 화면을 움직이는 상수를 그대로 읽어, 장면 길이가 바뀌어도 소리가 따라간다.
 * [시각(초), 소리 이름, 값]. 소리 이름은 synth.py의 effect()가 안다. sound.py가 window.SOUND를 읽는다. */
const series = (n, at, gap, kind, value = (i) => i) => Array.from({ length: n }, (_, i) => [at + i * gap, kind, value(i)]);

/** 판이 내려앉는 시각: 넓은 장면이 이어지면 그 장면 끝에 떨어진다 (timeline.js 3번과 같은 식) */
const landings = STEPS.map((s, i) => (s.wide && STEPS[i - 1].wide ? MARKS.steps[i] + s.d - .85 : MARKS.steps[i]) + .64);

/** 단계별 소리. 시각은 그 단계의 시작부터 센다. */
const STEP_CUES = {
  골격: [...series(12, .5, .065, 'key'), ...series(7, 1.35, .065, 'key'), [1.9, 'pop', 1], [2.4, 'tick', 2], [2.5, 'pop', 2], [3.1, 'lock', 0]],
  '디자인 토큰': [[.45, 'pop', 1], ...series(4, .85, .07, 'tick', (i) => i + 2), [1.9, 'whoosh', 1]],
  lib: [...series(5, .45, .09, 'pop'), ...series(5, 1.65, .12, 'tick', (i) => i + 2)],
  '스키마와 RLS': [[.4, 'pop', 1], [.85, 'lock', 0], [1.35, 'whoosh', .8], [2.1, 'chime', 2], [2.95, 'error', 0]],
  훅: [...series(4, .4, .07, 'pop'), [1.3, 'tick', 1], [1.8, 'tick', 3], [2.6, 'error', 0], [3.1, 'whoosh', .55], [3.6, 'tick', 3], [4.3, 'chime', 3]],
  Context: [[.4, 'pop', 0], ...[1.35, 2.75, 4.15].flatMap((at, i) => [[at, 'pop', i + 2], ...series(3, at + .22, .06, 'tick', (k) => i + k + 1)])],
  'UI 컴포넌트': [[.4, 'pop', 1], [1.65, 'error', 0], [2.6, 'tick', 3], [3.45, 'chime', 3]],
  '도메인 컴포넌트': [[.65, 'pop', 1], ...series(NOTE.length, 1.35, .067, 'key').filter((_, i) => NOTE[i] !== ' '), [2.05 + NOTE.length * .067, 'tap', 0], [2.2 + NOTE.length * .067, 'chime', 2]],
  페이지: [[.95, 'whoosh', 1.1], ...series(PARTS.length, 2.42, .235, 'tick', (i) => i % 7), [4.85, 'whoosh', 1.1]],
  라우터: [[.15, 'whoosh', .9], [1.35, 'pop', 3], [1.71, 'tick', 4], [2.46, 'lock', 0], [4.85, 'whoosh', .6]],
  배포: [[.4, 'pop', 1], [.9, 'whoosh', .5], [1.4, 'error', 0], [2.2, 'pop', 2], [2.9, 'whoosh', .5], [3.4, 'chime', 3]],
};

const typing = (text, at, gap) => [...text].flatMap((c, i) => (c === ' ' ? [] : [[at + i * gap, 'key', i]]));
const opening = [...typing(DRAFT, D0, TYPE), ...typing(DRAFT, DEL, FAST), ...typing(FINAL, RE, FAST), [1.9, 'pop', 1], [PRESS, 'tap', 0], [PRESS + .15, 'whoosh', .75], [MORPH + .7, 'land', 0]];
const planning = WORDS.map((_, i) => [PLAN + .3 + i * .95, 'tick', i + 1]);
const building = STEPS.flatMap((_, i) => [[landings[i], 'land', 0], ...STEP_CUES[PLATES[i][0]].map(([at, ...rest]) => [MARKS.steps[i] + at, ...rest])]);
const saving = [[F + 1.2, 'pop', 0], ...FLOW.map((_, i) => [F + 2.02 + i * 1.02, i === FLOW.length - 1 ? 'chime' : 'tick', i === FLOW.length - 1 ? 3 : i + 1])];
const proving = [[R, 'whoosh', 1], ...VERBS.flatMap((_, i) => [...(i ? [[R0 + i * VERB - .2, 'whoosh', .6]] : []), [R0 + i * VERB + 1.45, 'tap', 0], [R0 + i * VERB + 1.85, 'chime', i + 1]])];
const closing = [[E - .3, 'whoosh', .7], [E + .85, 'land', 0], ...series(CHECKS.length, C0 + FLY * .8 - .12, BEAT, 'pop'), [DONE + .15, 'shimmer', .7], [DONE + .35, 'chime', 4]];

const scenes = [['제목', 0], ['계획', PLAN], ...STEPS.map((_, i) => [PLATES[i][0], MARKS.steps[i]]), ['저장 흐름', F], ['실제 기록', R0], ['마무리', E]];
window.SOUND = {
  total: DURATION,
  scenes: scenes.map(([name, start], i) => ({ name, start, end: scenes[i + 1]?.[1] ?? DURATION })),
  cues: [...opening, ...planning, ...building, ...saving, ...proving, ...closing].sort((a, b) => a[0] - b[0]),
};
