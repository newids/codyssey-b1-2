/* 전체 시간표. window.seek(초)로 어느 프레임이든 같은 그림이 나온다(render.mjs가 사용). */
const FRAME = { x: 690, y: 540, w: 1240, h: 706 };
const SHOTS = ['crud-2-form-preview', 'crud-3-created', 'crud-4-edit-form', 'crud-5-updated', 'crud-6-delete-confirm', 'crud-7-deleted'];
/* 실제 캡처 안의 버튼 위치(%) — 누른 뒤 다음 캡처로 넘어간다 */
const CLICKS = [[53.2, 87.3], [29, 60.7], [53, 75], [34.1, 71.6], [54.6, 72.3]];
const FLOW = [
  [8, '이벤트', '저장 버튼을 누른다'], [4, '상태', "submitStatus가 'loading'이 된다"], [2, '요청', 'createNote()가 노트를 보낸다'],
  [3, '권한', 'RLS가 본인인지 확인한다'], [4, '응답', '201, 상태가 성공으로 바뀐다'], [8, '렌더링', '상세 화면과 알림이 그려진다'],
];
const RESULTS = [
  ['등록', 'POST 201', '상세 화면으로 이동'], ['수정', 'PATCH 200', '79ms 뒤 다시 조회 (GET 200)'], ['삭제', 'DELETE 204', '65ms 뒤 다시 조회 (GET 200)'],
];
const CHECKS = ['라우트 10개', '원격 CRUD', '폼 검증과 실패 표시', '재사용 UI 16개', '커스텀 훅 분리', '전역 Context 3개', '로그인, 보호 라우트', '테스트 61개 통과'];
const split = (s) => [...s].map((c) => `<span>${c}</span>`).join('');

document.getElementById('scenes').innerHTML = `
  <h1 class="abs" id="title"><div>${split('버튼 누르면 화면이')}</div><div>${split('스르륵 바뀌는 웹사이트')}</div></h1>
  <div class="abs" id="btnText" style="left:750px;top:731px;width:420px;text-align:center;font-size:42px;font-weight:700;color:#fff">버튼 누르기</div>
  <svg class="abs" id="cursor" style="left:0;top:0" width="64" height="76" viewBox="0 0 32 38"><path d="M3 2v27l7-6 5 12 6-2.500-5-11.500h9.500z" fill="oklch(21% .03 260)" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/></svg>
  <div class="abs" id="plan" style="left:1010px;top:372px"><div class="h2" style="font-size:88px">의존성이 적은 것부터<br>열한 단계로 쌓는다</div><p style="font-size:35px;line-height:1.5;margin-top:28px;color:var(--ink2);font-weight:500">그래야 단계마다 바로 실행해 볼 수 있다.</p></div>
  ${STEPS.map((s, i) => `<section class="step" id="s${i}"><h2>${s.h}</h2><p class="why">${s.why}</p><div class="viz">${s.html}</div></section>`).join('')}
  <div class="abs h2" id="flowT" style="left:1010px;top:170px;font-size:72px">이제 저장 버튼을 누르면</div>
  ${FLOW.map(([, a, b], i) => `<div class="flow" id="f${i}" style="top:${304 + i * 100}px"><b>${a}</b>${b}</div>`).join('')}
  <div class="abs" id="dot" style="left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;background:oklch(48% .14 222);box-shadow:0 0 0 10px oklch(56% .13 220/.25)"></div>
  <div class="abs" id="screen">${SHOTS.map((s, i) => `<img id="im${i}" src="assets/screenshots/${s}.jpg" alt="">`).join('')}${CLICKS.map(([x, y], i) => `<div class="ring" id="rg${i}" style="left:${x}%;top:${y}%"></div>`).join('')}</div>
  <div class="abs" id="resT" style="left:70px;top:70px;font-size:50px;font-weight:800;letter-spacing:-.03em">배포된 사이트에서 실제로 확인한 기록</div>
  ${RESULTS.map(([a, b, c], i) => `<div class="res" id="r${i}" style="top:${214 + i * 232}px"><div class="n">${a}</div><div class="r"><span class="ok">${b}</span></div><div class="g">${c}</div></div>`).join('')}
  <div class="abs" id="end" style="left:940px;top:196px;width:920px"><div class="h2 e" style="font-size:78px">React Playground<br>미션 수행 결과</div></div>
  ${CHECKS.map((c, i) => `<div class="chk" style="left:${940 + i % 2 * 430}px;top:${462 + Math.floor(i / 2) * 76}px">${ICON.check}${c}</div>`).join('')}
  <div class="abs pill mono" id="url" style="left:940px;top:812px;background:var(--accent);color:#fff;font-size:32px;padding:22px 40px;font-weight:600">codyssey-b1-2-react.vercel.app</div>`;

const $ = (s) => document.querySelectorAll(s);
const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } });
const fadeOut = (q, t) => tl.to(q, { opacity: 0, y: -26, duration: .3, ease: 'power2.in' }, t);

/* 1. 오프닝: 버튼이 첫 번째 판이 된다 */
Object.assign(P[0], { o: 1, m: 0, dark: 1, art: 0 });
tl.fromTo('#title span', { opacity: 0, y: 70 }, { opacity: 1, y: 0, duration: .8, stagger: .028, ease: 'expo.out' }, .15);
tl.fromTo(P[0], { o: 0, fy: 60 }, { o: 1, fy: 0, duration: .7, ease: 'expo.out' }, 1).fromTo('#btnText', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' }, 1);
tl.fromTo('#cursor', { x: 1500, y: 1100 }, { x: 1040, y: 775, duration: 1.1, ease: 'power3.inOut' }, 1.5);
const PRESS = 2.85;
tl.to(P[0], { fth: 3, fy: 11, duration: .1 }, PRESS).to('#btnText,#cursor', { y: '+=11', duration: .1 }, PRESS).to(P[0], { fth: 14, fy: 0, duration: .3 }, PRESS + .14).to('#btnText', { y: 0, duration: .3 }, PRESS + .14);
tl.to('#title span', { x: -520, opacity: 0, duration: .75, stagger: .014, ease: 'power3.in' }, PRESS + .15).to('#cursor', { opacity: 0, duration: .25 }, PRESS + .35).to('#btnText', { opacity: 0, duration: .2 }, PRESS + .5);
const MORPH = PRESS + .7;
tl.to(P[0], { m: 1, dark: 0, duration: 1.1, ease: 'power3.inOut' }, MORPH).to(cam, { x: 520, y: 800, duration: 1.1, ease: 'power3.inOut' }, MORPH);

/* 2. 계획: 점선 청사진 */
tl.to(cam, { ghost: 1, duration: .1 }, MORPH + .9).to(cam, { ghostN: 11, duration: 1.1, ease: 'power1.inOut' }, MORPH + .9);
tl.fromTo('#plan', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out' }, MORPH + 1);
const BUILD = MORPH + 4.1;
fadeOut('#plan', BUILD - .25);
tl.to(cam, { ghost: 0, duration: .6 }, BUILD);

/* 3. 열한 단계 */
let t = BUILD;
STEPS.forEach((s, i) => {
  const root = document.getElementById('s' + i), q = (sel) => root.querySelectorAll(sel);
  const S = 1.22;
  tl.to(cam, { x: 490, s: S, y: 520 + S * i * GAP, duration: 1, ease: 'power3.inOut' }, t - .15);
  if (i) tl.fromTo(P[i], { z: 420, o: 0 }, { z: 0, duration: .75, ease: 'power3.in', immediateRender: false }, t - .1).to(P[i], { o: 1, duration: .25 }, t - .1).to(P[i - 1], { art: 0, duration: .3 }, t + .3);
  tl.fromTo(P[i], { art: 0 }, { art: 1, duration: .8, ease: 'power2.inOut', immediateRender: false }, t + .65);
  if (i) tl.to(cam, { y: '+=9', duration: .07 }, t + .86).to(cam, { y: '-=9', duration: .3 }, t + .93);
  tl.set(root, { visibility: 'visible' }, t);
  tl.fromTo(q('h2'), { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' }, t + .12).fromTo(q('.why'), { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' }, t + .24);
  s.play(tl, q, t);
  fadeOut(root, t + s.d - .25);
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
tl.fromTo('#screen', { opacity: 0 }, { opacity: 1, duration: .4 }, R + 1).fromTo('#resT', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .6, ease: 'expo.out' }, R + 1.1);
tl.set(P[10], { o: 0 }, R + 1.45);
SHOTS.forEach((_, i) => { if (i) tl.set('#im' + i, { opacity: 0 }, 0); });
const SHOT = 2.05, R0 = R + 1.3;
CLICKS.forEach((_, i) => {
  const at = R0 + (i + 1) * SHOT;
  tl.fromTo('#rg' + i, { opacity: 1, scale: 1.5 }, { opacity: 1, scale: .75, duration: .35, ease: 'power2.in', immediateRender: false }, at - .75).to('#rg' + i, { opacity: 0, scale: 1.7, duration: .4 }, at - .38);
  tl.fromTo('#im' + (i + 1), { opacity: 0 }, { opacity: 1, duration: .2, ease: 'power1.inOut', immediateRender: false }, at - .1);
  if (i % 2 === 0) tl.fromTo('#r' + i / 2, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .6, ease: 'expo.out' }, at);
});

/* 6. 다시 층으로, 체크리스트로 끝 */
const E = R0 + SHOTS.length * SHOT + .5;
fadeOut('.res,#resT', E - .3);
tl.set(P[10], { o: 1 }, E - .1).to('#screen', { opacity: 0, duration: .3 }, E);
tl.to(P[10], { m: 1, art: 1, duration: 1.1, ease: 'power3.inOut' }, E + .15).to(cam, { gap: GAP, y: 800, s: 1.02, x: 480, duration: 1.2, ease: 'power3.inOut' }, E + .15);
tl.to(P.slice(0, 10), { o: 1, duration: .4, stagger: .05 }, E + .5);
tl.fromTo('#end', { opacity: 0, y: 44 }, { opacity: 1, y: 0, duration: .8, ease: 'expo.out' }, E + .9);
tl.fromTo('.chk', { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: .5, stagger: .11, ease: 'expo.out' }, E + 1.4);
tl.fromTo('#url', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .7, ease: 'expo.out' }, E + 2.6);
const END = E + 6.2;
/* 오로라는 처음부터 끝까지 천천히 흐른다 */
tl.to('#aurora i:nth-child(1)', { x: 260, y: 160, duration: END, ease: 'none' }, 0).to('#aurora i:nth-child(2)', { x: -240, y: 200, duration: END, ease: 'none' }, 0).to('#aurora i:nth-child(3)', { x: 300, y: -140, duration: END, ease: 'none' }, 0);

window.DURATION = END;
window.MARKS = { BUILD, steps: STEPS.map((_, i) => BUILD + STEPS.slice(0, i).reduce((a, s) => a + s.d, 0)), F, R, E };
window.seek = (s) => { tl.time(s); draw(); };
/* 처음 상태를 확정하기 위해 끝까지 한 번 훑는다 */
seek(END); seek(0);

/* 브라우저 재생 (?render 면 끔) */
if (!location.search.includes('render')) {
  const stage = document.getElementById('stage');
  const fit = () => { const k = Math.min(innerWidth / 1920, innerHeight / 1080); stage.style.transform = `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})`; };
  addEventListener('resize', fit); fit();
  document.body.insertAdjacentHTML('beforeend', '<div id="ctl"><button type="button">재생</button><input type="range" min="0" max="1000" value="0" aria-label="재생 위치"></div>');
  const [btn, range] = [document.querySelector('#ctl button'), document.querySelector('#ctl input')];
  const sync = () => { btn.textContent = tl.paused() || tl.progress() === 1 ? '재생' : '멈춤'; };
  const toggle = () => { if (tl.progress() === 1) tl.restart(); else tl.paused(!tl.paused()); sync(); };
  tl.eventCallback('onUpdate', () => { draw(); range.value = tl.progress() * 1000; }).eventCallback('onComplete', sync);
  btn.onclick = toggle;
  range.oninput = () => { tl.pause(); seek(range.value / 1000 * END); sync(); };
  addEventListener('keydown', (e) => { if (e.code === 'Space' && e.target !== btn) { e.preventDefault(); toggle(); } });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) document.fonts.ready.then(() => { tl.play(); sync(); });
  else seek(END);
}
