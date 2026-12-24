/* 전체 시간표. window.seek(초)로 어느 프레임이든 같은 그림이 나온다(render.mjs가 사용). */
const FRAME = { x: CARD.x + CARD.w / 2, y: 540, w: CARD.w, h: CARD.h };
const FLOW = [
  [8, '이벤트', '저장 버튼을 누른다'], [4, '상태', "submitStatus가 'loading'이 된다"], [2, '요청', 'createNote()가 노트를 보낸다'],
  [3, '권한', 'RLS가 본인인지 확인한다'], [4, '응답', '201, 상태가 성공으로 바뀐다'], [8, '렌더링', '상세 화면과 알림이 그려진다'],
];
/* 제목은 한 번 고쳐 쓴다: 옛 방식을 쳤다가 지우고 SPA로 바꾼다 (typewriter-moves) */
const DRAFT = '통째로 새로 뜨는', FINAL = '스르륵 바뀌는 웹사이트';
const split = (s) => [...s].map((c) => `<span>${c}</span>`).join('');

document.getElementById('scenes').innerHTML = `
  <h1 class="abs" id="title"><div>${split('버튼 누르면 화면이')}</div><div class="l2"><div class="hold">${FINAL}</div><div class="live">${split(DRAFT).replaceAll('<span>', '<span class="dr">')}${split(FINAL).replaceAll('<span>', '<span class="fn">')}<i class="caret" id="hc"></i></div></div></h1>
  <div class="abs" id="btnText" style="left:750px;top:731px;width:420px;text-align:center;font-size:42px;font-weight:700;color:#fff">버튼 누르기</div>
  <svg class="abs" id="cursor" style="left:0;top:0" width="64" height="76" viewBox="0 0 32 38"><path d="M3 2v27l7-6 5 12 6-2.500-5-11.500h9.500z" fill="oklch(21% .03 260)" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg>
  ${ROLL_HTML}${GRAZE_HTML}
  ${STEPS.map((s, i) => `<section class="step ${s.wide ? 'wide' : ''}" id="s${i}"><h2>${s.h}</h2><p class="why">${s.why}</p><div class="viz">${s.html}</div></section>`).join('')}
  <div class="abs h2" id="flowT" style="left:1010px;top:170px;font-size:72px">이제 저장 버튼을 누르면</div>
  ${FLOW.map(([, a, b], i) => `<div class="flow" id="f${i}" style="top:${304 + i * 100}px"><b>${a}</b>${b}</div>`).join('')}
  <div class="abs" id="dot" style="left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;background:oklch(48% .14 222);box-shadow:0 0 0 10px oklch(56% .13 220/.25)"></div>
  ${FILM_HTML}${END_HTML}`;

const $ = (s) => document.querySelectorAll(s);
const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
const fadeOut = (q, t) => tl.to(q, { opacity: 0, y: -26, duration: .3, ease: 'power2.in' }, t);

/* 1. 오프닝: 버튼이 첫 번째 판이 된다 */
Object.assign(P[0], { o: 1, m: 0, dark: 1, art: 0 });
tl.fromTo('#title > div:first-child span', { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: .8, stagger: .028, ease: 'expo.out' }, .15);
const TYPE = 2 / 30, FAST = .05, D0 = .85, DEL = D0 + DRAFT.length * TYPE + .54, RE = DEL + DRAFT.length * FAST + .06, TYPED = RE + FINAL.length * FAST;
tl.set('.dr,.fn', { display: 'none' }, 0).set('.dr', { display: 'inline-block', stagger: TYPE }, D0).set('.dr', { display: 'none', stagger: { each: FAST, from: 'end' } }, DEL).set('.fn', { display: 'inline-block', stagger: FAST }, RE);
const blink = (at, n) => { for (let i = 0; i < n; i++) tl.set('#hc', { opacity: 0 }, at + i * .27).set('#hc', { opacity: 1 }, at + i * .27 + .135); };
tl.set('#hc', { opacity: 0 }, 0).set('#hc', { opacity: 1 }, D0 - .2); blink(DEL - .5, 2); blink(TYPED + .13, 2); tl.set('#hc', { opacity: 0 }, TYPED + .67);
tl.fromTo(P[0], { o: 0, fy: 60 }, { o: 1, fy: 0, duration: .7, ease: 'expo.out' }, 1.9).fromTo('#btnText', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' }, 1.9);
tl.fromTo('#cursor', { x: 1500, y: 1100 }, { x: 1040, y: 775, duration: 1.1, ease: 'power3.inOut' }, 2.75);
const PRESS = 4;
tl.to(P[0], { fth: 3, fy: 11, duration: .1 }, PRESS).to('#btnText,#cursor', { y: '+=11', duration: .1 }, PRESS).to(P[0], { fth: 14, fy: 0, duration: .3 }, PRESS + .14).to('#btnText', { y: 0, duration: .3 }, PRESS + .14);
tl.to('#title > div:first-child span,.fn', { x: -520, opacity: 0, duration: .75, stagger: .014, ease: 'power3.in' }, PRESS + .15).to('#cursor', { opacity: 0, duration: .25 }, PRESS + .35).to('#btnText', { opacity: 0, duration: .2 }, PRESS + .5);
const MORPH = PRESS + .7;
tl.to(P[0], { m: 1, dark: 0, duration: 1.1, ease: 'power3.inOut' }, MORPH).to(cam, { x: 520, y: 800, duration: 1.1, ease: 'power3.inOut' }, MORPH);

/* 2. 계획: 단어가 구를 때마다 그 층의 청사진이 그려진다 */
const PLAN = MORPH + .95;
tl.fromTo('#plan', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out' }, PLAN).set(cam, { ghost: 1 }, PLAN - .05);
WORDS.forEach(([, upto], i) => {
  const at = PLAN + .2 + i * .95, from = i ? WORDS[i - 1][1] : 0;
  if (i) tl.to(ROLL, { p: i, duration: .55, ease: rollEase }, at);
  tl.to(cam, { ghostN: upto, duration: .5, ease: 'power1.inOut' }, at + .05).to(P.slice(from, upto), { hot: .6, duration: .3 }, at + .15);
  if (i < WORDS.length - 1) tl.to(P.slice(from, upto), { hot: .12, duration: .3 }, at + .95);
});
const BUILD = PLAN + 4.6;
fadeOut('#plan', BUILD - .25);
tl.to(cam, { ghost: 0, duration: .6 }, BUILD);

/* 3. 열한 단계 */
let t = BUILD;
STEPS.forEach((s, i) => {
  const root = document.getElementById('s' + i), q = (sel) => root.querySelectorAll(sel);
  const S = 1.22, wide = !!s.wide, back = i && STEPS[i - 1].wide && !wide;
  const pose = { s: S, y: 520 + S * i * GAP };
  /* 넓은 장면 동안 쌓은 층은 왼쪽 밖에서 기다렸다가 돌아온다 */
  if (back) tl.to(cam, { x: 490, duration: .8, ease: 'power3.out' }, t - .6);
  tl.to(cam, { ...pose, ...(wide || back ? {} : { x: 490 }), duration: 1, ease: 'power3.inOut' }, t - .15);
  if (wide && !STEPS[i - 1].wide) tl.to(cam, { x: -620, duration: .9, ease: 'power3.in' }, t + .75);
  const land = wide && STEPS[i - 1].wide ? t + s.d - .85 : t;
  if (i) tl.fromTo(P[i], { z: 420, o: 0 }, { z: 0, duration: .75, ease: 'power3.in', immediateRender: false }, land - .1).to(P[i], { o: 1, duration: .25 }, land - .1).to(P[i - 1], { art: 0, duration: .3 }, land + .3);
  tl.fromTo(P[i], { art: 0 }, { art: 1, duration: land > t ? .48 : .8, ease: 'power2.inOut', immediateRender: false }, land + .65);
  /* 새 판의 무게가 아래 층 전체를 눌렀다 놓는다 */
  if (i) tl.to(cam, { gap: GAP - 12 / Math.sqrt(i), duration: .08, ease: 'power2.out' }, land + .64).to(cam, { gap: GAP, duration: .34, ease: 'back.out(2.5)' }, land + .72);
  tl.set(root, { visibility: 'visible' }, t);
  /* 제목이 층 위에 놓이는 장면은 판이 내려앉은 뒤에 띄운다 */
  const say = wide && land === t ? t + .7 : t + .12;
  tl.fromTo(q('h2'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' }, say).fromTo(q('.why'), { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' }, say + .12);
  s.play(tl, q, t);
  fadeOut(root, land > t ? land - .35 : t + s.d - .25);
  tl.set(root, { visibility: 'hidden' }, t + s.d + .06);
  t += s.d;
});

/* 4. 완성된 층을 클릭 하나가 지나간다 */
const F = t, FG = 60, FS = .94, FY = 860, railX = 500 + FS * (L * .866 + 46);
const plateY = (i) => FY - FS * (i * FG - 18);
tl.to(P[10], { art: 1, duration: .1 }, F).to(cam, { x: 500, y: FY, s: FS, gap: FG, duration: 1.3, ease: 'power3.inOut' }, F - .1);
tl.fromTo('#flowT', { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' }, F + .5);
tl.set('#dot', { x: railX, y: plateY(10), scale: 0 }, 0).to('#dot', { scale: 1, duration: .35, ease: 'back.out(2)' }, F + 1.2);
FLOW.forEach(([p], i) => {
  const at = F + 1.6 + i * 1.02;
  tl.to('#dot', { y: plateY(p), duration: .5, ease: 'power2.inOut' }, at);
  tl.to(P[p], { lit: 1, x: 24, duration: .25 }, at + .42).to(P[p], { lit: 0, x: 0, duration: .35 }, at + 1.05);
  tl.fromTo('#f' + i, { opacity: 0, x: -40 }, { opacity: 1, x: 0, duration: .55, ease: 'expo.out' }, at + .42);
});

/* 5. 맨 위 판이 화면이 된다: 실제 배포 검증 캡처 */
const R = F + 9.4;
fadeOut('#flowT,.flow', R - .3); tl.to('#dot', { scale: 0, duration: .3 }, R - .3);
const flat = { fw: FRAME.w, fh: FRAME.h, fr: 26, fth: 0, fx: (FRAME.x - 500) / FS, fy: (FRAME.y - FY) / FS };
tl.set(P[10], { ...flat, fw: FRAME.w / FS, fh: FRAME.h / FS }, R - .4);
tl.to(P[10], { m: 0, art: 0, duration: 1.1, ease: 'power3.inOut' }, R);
tl.to(P.slice(0, 10), { o: 0, duration: .45, stagger: { each: .03, from: 'end' } }, R + .1);
const VERB = 3.35, R0 = R + 1.2;
tl.set('#film', { opacity: 0 }, 0).set(FILM, { p: 0 }, R0 - .25).to('#film', { opacity: 1, duration: .3, ease: 'none' }, R0 - .25).set(P[10], { o: 0 }, R0 + .1);
tl.fromTo('#resT', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .6, ease: 'expo.out' }, R0).fromTo('#noun', { y: 160 }, { y: 0, duration: .55, ease: 'expo.out' }, R0);
VERBS.forEach((_, i) => {
  const at = R0 + i * VERB, next = at + VERB, last = i === VERBS.length - 1;
  if (i) tl.to(FILM, { p: i, duration: .6, ease: 'power3.inOut' }, at - .2);
  tl.fromTo(`#vb-${i} span`, { y: 165 }, { y: 0, duration: .53, stagger: .04, ease: 'expo.out' }, at + .23);
  tl.fromTo('#leader path', { strokeDasharray: '1 1.2', strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .5, ease: 'power2.inOut', immediateRender: !i }, at + .4);
  tl.fromTo('#rg' + i, { opacity: 1, scale: 1.5 }, { opacity: 1, scale: .75, duration: .35, ease: 'power2.in', immediateRender: false }, at + 1.15).to('#rg' + i, { opacity: 0, scale: 1.7, duration: .4 }, at + 1.52);
  tl.set('#after' + i, { opacity: 0 }, 0).to('#after' + i, { opacity: 1, duration: .2, ease: 'power1.inOut' }, at + 1.75);
  tl.fromTo('#pf' + i, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .5, ease: 'expo.out' }, at + 1.85);
  if (last) return;
  /* 먼저 나가고 나중에 들어온다: 두 단어가 겹치지 않는다 */
  tl.to('#vb-' + i, { opacity: .4, duration: .2 }, next - .3).to('#vb-' + i, { y: -165, duration: .27, ease: 'power2.in' }, next - .1).to('#pf' + i, { opacity: 0, y: -20, duration: .25 }, next - .3).to('#leader path', { strokeDashoffset: 1, duration: .2, ease: 'power2.in' }, next - .3);
});

/* 6. 층이 다시 올라오고, 결과가 한 장씩 쌓이며 끝난다 */
const E = R0 + VERBS.length * VERB + .4;
fadeOut('#resT,.relay,#leader,#pf2', E - .3);
tl.to('#film', { y: -900, duration: .7, ease: 'power3.in' }, E - .3);
tl.set(P[10], { m: 1, art: 1, o: 1 }, E).set(P.slice(0, 10), { o: 1 }, E).set(cam, { gap: GAP + 26, y: 2300, s: 1.02, x: 480 }, E);
tl.to(cam, { y: 800, duration: 1.2, ease: 'expo.out' }, E + .25).to(cam, { gap: GAP, duration: .9, ease: 'back.out(1.6)' }, E + .55);
tl.fromTo('#end', { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out' }, E + .7);
const C0 = E + 1.35, BEAT = .3, FLY = .62;
tl.fromTo('#count', { opacity: 0, scale: .9 }, { opacity: 1, scale: 1, duration: .3 }, C0 - .25);
document.querySelectorAll('.chk').forEach((n, i) => {
  const at = C0 + i * BEAT, hit = at + FLY * .8;
  tl.fromTo(n, { opacity: 0 }, { opacity: 1, duration: .1, ease: 'none' }, at).fromTo(n, { y: 640, rotation: i % 2 ? -2 : 2, scale: 1.06 }, { y: 0, rotation: 0, scale: 1, duration: FLY, ease: 'expo.out' }, at);
  tl.to('#pile', { y: 7, duration: .08, ease: 'power2.out' }, hit - .2).to('#pile', { y: 0, duration: .18, ease: 'sine.out' }, hit - .12);
  tl.to('#digits', { y: -(i + 1) * DIGIT_H, duration: .24, ease: 'power3.out' }, hit - .2);
  tl.fromTo(n.querySelector('svg'), { scale: 0 }, { scale: 1, duration: .35, ease: 'back.out(2.5)' }, hit);
});
const DONE = C0 + (CHECKS.length - 1) * BEAT + FLY;
tl.fromTo('.gz', { x: -320, skewX: -14 }, { x: 960, duration: .7, stagger: .035, ease: 'power1.inOut' }, DONE + .15);
tl.fromTo('#url', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' }, DONE + .3);
const END = DONE + 3.4;
/* 오로라는 처음부터 끝까지 천천히 흐른다 */
tl.to('#aurora i:nth-child(1)', { x: 260, y: 160, duration: END, ease: 'none' }, 0).to('#aurora i:nth-child(2)', { x: -240, y: 200, duration: END, ease: 'none' }, 0).to('#aurora i:nth-child(3)', { x: 300, y: -140, duration: END, ease: 'none' }, 0);

window.DURATION = END;
window.MARKS = { PLAN, BUILD, steps: STEPS.map((_, i) => BUILD + STEPS.slice(0, i).reduce((a, s) => a + s.d, 0)), F, R0, E, DONE };
window.seek = (s) => { tl.time(s); draw(); };
/* 처음 상태를 확정하기 위해 끝까지 한 번 훑는다 */
seek(END); seek(0);

/* 브라우저 재생 (?render 면 끔) */
if (!location.search.includes('render')) {
  const stage = document.getElementById('stage');
  const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`; };
  addEventListener('resize', fit); fit();
  document.body.insertAdjacentHTML('beforeend', '<div id="ctl"><button type="button">재생</button><input type="range" min="0" max="1000" value="0" aria-label="재생 위치"><nav aria-label="관련 링크"><a href="https://newids.github.io/codyssey-b1-2/">시연 재생기</a><a class="repo" href="https://github.com/newids/codyssey-b1-2" aria-label="GitHub 저장소" title="GitHub 저장소"><svg viewBox="0 0 16 16" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"/></svg></a></nav></div>');
  const [ctl, btn, range] = ['#ctl', '#ctl button', '#ctl input'].map((q) => document.querySelector(q));
  const sync = () => { const idle = tl.paused() || tl.progress() === 1; btn.textContent = idle ? '재생' : '멈춤'; ctl.classList.toggle('on', idle); };
  const toggle = () => { if (tl.progress() === 1) tl.restart(); else tl.paused(!tl.paused()); sync(); };
  tl.eventCallback('onUpdate', () => { draw(); range.value = tl.progress() * 1000; }).eventCallback('onComplete', sync);
  btn.onclick = toggle;
  range.oninput = () => { tl.pause(); seek(range.value / 1000 * END); sync(); };
  addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target !== btn) { e.preventDefault(); toggle(); } });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.fonts.ready.then(() => { tl.play(); sync(); });
  else { seek(END); sync(); }
}
