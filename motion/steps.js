/* gsap은 oklch를 보간하지 못해 play() 안의 색만 rgba로 적는다 */
/* 단계별 문구·그림(html)과 그림의 움직임(play). 근거: docs/GUIDE.md §2 */
const ICON = {
  check: '<svg width="36" height="36" viewBox="0 0 36 36" fill="none" stroke="oklch(44% .13 155)" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 19l8 8L30 9"/></svg>',
  lock: '<svg width="30" height="34" viewBox="0 0 30 34" fill="none" stroke="oklch(46% .12 65)" stroke-width="3.6" stroke-linejoin="round"><rect x="3" y="15" width="24" height="16" rx="4"/><path d="M8 15V10a7 7 0 0 1 14 0v5"/></svg>',
};
const typed = (s) => [...s].map((c) => `<span class="ch">${c}</span>`).join('');
const show = (tl, q, t, step = .012) => tl.set(q, { opacity: 0 }, 0).set(q, { opacity: 1, stagger: step }, t);
const pop = (tl, q, t, o = {}) => tl.fromTo(q, { opacity: 0, y: 34 }, { opacity: 1, y: 0, duration: .6, ease: 'expo.out', ...o }, t);
const demo = (cls, bg, ink, ink2, chip, chipInk, btn, btnInk, sw) => `
  <div class="abs demo ${cls}" style="background:${bg};color:${ink}">
    <span class="pill" style="background:${chip};color:${chipInk};font-size:24px;padding:7px 20px">useEffect와 데이터 요청</span>
    <div class="t">학습 노트</div><div class="b" style="color:${ink2}">배운 것을 내 말로 다시 쓴 기록</div>
    <div class="sw">${sw.map((c) => `<i style="background:${c}"></i>`).join('')}</div>
    <span class="pill bt" style="background:${btn};color:${btnInk};font-size:27px;padding:16px 34px">노트 작성하기</span>
  </div>`;
const LIB = [['supabase.ts', '클라이언트 생성'], ['api/notes.ts', '조회, 등록, 수정, 삭제'], ['validation.ts', '입력 검증'], ['errors.ts', '에러를 한국어 한 줄로'], ['quiz.ts', '채점']];
const ROUTES = ['/', '/login', '/lessons', '/lessons/:slug', '/notes', '/notes/:id', '/notes/new', '/notes/:id/edit', '/profile', '*'];
const LOCKED = [6, 7, 8];
const node = (x, y, w, name, cls) => `<div class="pane mono ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:96px;border-radius:48px;font-size:32px;font-weight:650;display:flex;align-items:center;justify-content:center;background-color:rgba(255,255,255,1);color:rgba(19,25,37,1)">${name}</div>`;
const NOTE = 'useEffect는 화면이 그려진 뒤에 실행된다';

const STEPS = [
  { d: 4.6, h: '뼈대를 세우고 .env부터 막는다', why: '나중에 넣으면 이미 커밋된 뒤다.',
    html: `<div class="pane term" style="left:0;top:0;width:880px;height:226px"><div class="l1">${typed('$ pnpm add react react-dom')}\n${typed('    react-router-dom @supabase/supabase-js')}</div><div class="l2">${typed('$ pnpm add -D vite typescript vitest')}</div></div>
      <div class="pane gi" style="left:0;top:252px;width:430px;height:212px;padding:26px 34px"><div class="lab">.gitignore</div><div class="mono" style="font-size:31px;line-height:1.65;font-weight:600;margin-top:8px"><span class="envl" style="background:linear-gradient(var(--accent-soft),var(--accent-soft)) 0 0/0% 100% no-repeat;border-radius:8px;padding:2px 8px;margin-left:-8px">.env</span><br>.env.*</div></div>
      <div class="pane term ck" style="left:454px;top:252px;width:426px;height:212px;font-size:26px">$ git check-ignore .env\n<span class="ans" style="color:oklch(82% .13 155)">.env</span></div>`,
    play(tl, q, t) { show(tl, q('.l1 .ch'), t + .5); show(tl, q('.l2 .ch'), t + 1.35); pop(tl, q('.gi'), t + 1.9); tl.to(q('.envl'), { backgroundSize: '100% 100%', duration: .5, ease: 'power2.inOut' }, t + 2.35); pop(tl, q('.ck'), t + 2.5); show(tl, q('.ans'), t + 3.1); } },
  { d: 4, h: '색과 간격을 토큰으로 묶는다', why: '컴포넌트 CSS는 전부 var(--…)만 쓴다.',
    html: `<div class="pane box" style="left:0;top:0;width:880px;height:440px">${demo('lt', 'oklch(99% .006 245)', 'oklch(21% .03 260)', 'oklch(34% .03 260)', 'oklch(88% .06 215)', 'oklch(38% .13 225)', 'oklch(38% .13 225)', '#fff', ['oklch(82% .13 212)', 'oklch(80% .13 302)', 'oklch(86% .12 162)', 'oklch(38% .13 225)'])}${demo('dk', 'oklch(17% .03 262)', 'oklch(95% .012 90)', 'oklch(84% .015 90)', 'oklch(36% .07 220)', 'oklch(86% .08 210)', 'oklch(86% .08 210)', 'oklch(16% .03 260)', ['oklch(38% .13 215)', 'oklch(33% .15 300)', 'oklch(35% .11 165)', 'oklch(86% .08 210)'])}</div>`,
    play(tl, q, t) { pop(tl, q('.box'), t + .45); tl.fromTo(q('.lt .sw i'), { scale: 0 }, { scale: 1, duration: .5, stagger: .07, ease: 'back.out(1.6)' }, t + .8); tl.fromTo(q('.dk'), { clipPath: 'circle(0px at 780px 380px)' }, { clipPath: 'circle(980px at 780px 380px)', duration: 1, ease: 'power2.inOut' }, t + 1.9); } },
  { d: 3.9, h: 'React를 모르는 데이터 계층', why: 'React import가 없어서 DOM 없이 테스트한다.',
    html: LIB.map(([f, r], i) => `<div class="pane row" style="top:${i * 94}px"><b>${f}</b><span>${r}</span><em>${ICON.check}</em></div>`).join(''),
    play(tl, q, t) { pop(tl, q('.row'), t + .45, { stagger: .09 }); tl.fromTo(q('.row em'), { scale: 0 }, { scale: 1, duration: .4, stagger: .12, ease: 'back.out(2)' }, t + 1.6); } },
  { d: 5, h: '쓰기는 본인만, DB가 막는다', why: 'anon 키는 공개된다. RLS가 유일한 보안 경계다.',
    html: `<svg class="ov" width="880" height="460" fill="none" stroke="oklch(60% .03 250/.4)" stroke-width="3" stroke-dasharray="4 10" stroke-linecap="round"><path d="M250 95H600M250 325H425"/></svg>
      <div class="pane me" style="left:0;top:40px;width:250px;height:110px;font-size:30px;font-weight:700;display:grid;place-items:center">로그인한 본인</div>
      <div class="pane an" style="left:0;top:270px;width:250px;height:110px;font-size:30px;font-weight:700;display:grid;place-items:center">로그인 없이</div>
      <div class="abs gate" style="left:425px;top:0;width:18px;height:420px;border-radius:9px;background-color:rgba(101,197,154,1)"></div>
      <div class="abs mono glab" style="left:264px;top:432px;width:340px;text-align:center;font-size:25px;font-weight:600">auth.uid() = user_id</div>
      <div class="pane tb" style="left:600px;top:20px;width:280px;height:380px;overflow:hidden"><div class="mono" style="font-size:30px;font-weight:700;padding:22px 28px">notes</div>${[0, 1, 2].map((i) => `<div class="abs ${i ? '' : 'new'}" style="left:20px;right:20px;top:${88 + i * 92}px;height:76px;border-radius:14px;background:${i ? 'oklch(60% .03 250/.12)' : 'var(--ok-soft)'}">${i ? `<div class="bar" style="left:20px;top:27px;width:${170 - i * 30}px"></div>` : '<div class="ok" style="font-size:27px;font-weight:700;line-height:76px;padding-left:22px">새 노트</div>'}</div>`).join('')}</div>
      <div class="abs p1" style="left:262px;top:77px;width:36px;height:36px;border-radius:50%;background:var(--ok)"></div>
      <div class="abs p2" style="left:262px;top:307px;width:36px;height:36px;border-radius:50%;background:var(--bad)"></div>
      <span class="abs pill okp c1 mono" style="left:462px;top:116px;font-size:28px;padding:6px 18px">201</span>
      <span class="abs pill badp c2 mono" style="left:282px;top:346px;font-size:28px;padding:6px 18px">401</span>`,
    play(tl, q, t) { pop(tl, q('.me,.an,.tb'), t + .4, { stagger: .08 }); tl.fromTo(q('.gate'), { scaleY: 0 }, { scaleY: 1, duration: .6, ease: 'expo.out' }, t + .8); pop(tl, q('.glab'), t + .95);
      tl.set(q('.p1,.p2,.new,.c1,.c2'), { opacity: 0 }, 0).set(q('.p1'), { opacity: 1 }, t + 1.3).to(q('.p1'), { x: 300, duration: .8, ease: 'power2.inOut' }, t + 1.35).set(q('.p1'), { opacity: 0 }, t + 2.13);
      tl.fromTo(q('.new'), { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .45, ease: 'back.out(1.7)', immediateRender: false }, t + 2.1); pop(tl, q('.c1'), t + 2.1);
      tl.set(q('.p2'), { opacity: 1 }, t + 2.5).to(q('.p2'), { x: 125, duration: .4, ease: 'power2.in' }, t + 2.55).to(q('.gate'), { backgroundColor: 'rgba(226,73,66,1)', x: 5, duration: .08, yoyo: true, repeat: 1 }, t + 2.95).to(q('.p2'), { x: 24, duration: .7, ease: 'expo.out' }, t + 2.95); pop(tl, q('.c2'), t + 3); } },
  { d: 5.8, h: '상태 전이를 한 곳에 모은다', why: 'useAsync가 요청의 시작과 끝을 모두 맡는다.',
    html: `<svg class="ov" width="880" height="460" fill="none" stroke="oklch(34% .03 260)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path class="e" pathLength="1" d="M170 228H290"/><path class="e" pathLength="1" d="M520 206C575 190 560 98 628 98"/><path class="e" pathLength="1" d="M520 250C575 266 560 358 628 358"/><path class="rf" pathLength="1" stroke="oklch(48% .19 27)" d="M754 410C754 480 405 480 405 284"/><path class="rfh" stroke="oklch(48% .19 27)" d="M390 302L405 282L420 302"/></svg>
      ${node(0, 180, 170, 'idle', 'n0')}${node(290, 180, 230, 'loading', 'n1')}${node(630, 50, 250, 'success', 'n2')}${node(630, 310, 250, 'error', 'n3')}
      <div class="abs mono bad rl" style="left:490px;top:476px;font-size:29px;font-weight:650">refetch()</div>`,
    play(tl, q, t) { const hot = (n, at, c) => tl.to(q(n), { backgroundColor: c, color: '#fff', scale: 1.06, duration: .22, ease: 'power2.out' }, at); const cool = (n, at) => tl.to(q(n), { backgroundColor: 'rgba(255,255,255,1)', color: 'rgba(16,24,38,1)', scale: 1, duration: .3 }, at);
      const V = 'rgba(102,53,163,1)'; pop(tl, q('.n0,.n1,.n2,.n3'), t + .4, { stagger: .07 }); tl.fromTo(q('.e'), { strokeDasharray: '1 1.1', strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .5, stagger: .1, ease: 'power2.inOut' }, t + .75);
      tl.set(q('.rf,.rfh,.rl'), { opacity: 0 }, 0); hot('.n0', t + 1.3, V); cool('.n0', t + 1.8); hot('.n1', t + 1.8, V); cool('.n1', t + 2.6); hot('.n3', t + 2.6, 'rgba(176,12,21,1)');
      tl.set(q('.rf'), { opacity: 1 }, t + 3.1).fromTo(q('.rf'), { strokeDasharray: '1 1.1', strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .55, ease: 'power2.inOut' }, t + 3.1).set(q('.rfh'), { opacity: 1 }, t + 3.6); pop(tl, q('.rl'), t + 3.2);
      cool('.n3', t + 3.5); hot('.n1', t + 3.6, V); cool('.n1', t + 4.3); hot('.n2', t + 4.3, 'rgba(0,102,48,1)'); } },
  { d: 4.5, h: '전역 상태는 셋만 둔다', why: '모든 화면이 함께 쓰는 것만 Context로 올린다.',
    html: [0, 1, 2, 3, 4].map((i) => `<div class="pane mini" style="left:${i * 180}px;top:20px"><div class="dark"></div><div class="bar" style="left:16px;top:22px;width:70px"></div><div class="bar" style="left:16px;top:74px;width:${120 - i * 9}px"></div><div class="bar" style="left:16px;top:112px;width:${74 + i * 8}px"></div><div class="av">나</div><div class="tst">저장됨</div></div>`).join('')
      + [['AuthContext', '로그인한 사용자'], ['ThemeContext', '밝고 어두운 화면'], ['ToastContext', '저장 알림']].map(([a, b], i) => `<div class="ctx c${i}" style="left:${i * 300}px"><b>${a}</b>${b}</div>`).join(''),
    play(tl, q, t) { pop(tl, q('.mini'), t + .4, { stagger: .06 }); const s = { stagger: .06 };
      pop(tl, q('.c0'), t + 1); tl.fromTo(q('.av'), { scale: 0 }, { scale: 1, duration: .4, ease: 'back.out(1.8)', ...s }, t + 1.05);
      pop(tl, q('.c1'), t + 1.95); tl.fromTo(q('.dark'), { scaleY: 0 }, { scaleY: 1, duration: .5, ease: 'power2.inOut', ...s }, t + 1.95).to(q('.mini .bar'), { backgroundColor: 'rgba(196,207,219,.35)', duration: .4 }, t + 2.1);
      pop(tl, q('.c2'), t + 2.9); tl.fromTo(q('.tst'), { y: 70 }, { y: 0, duration: .5, ease: 'expo.out', ...s }, t + 2.95); } },
  { d: 5, h: '네 가지 상태를 한 컴포넌트로', why: '모든 핵심 화면이 AsyncBoundary를 지난다.',
    html: `<div class="abs mono" style="left:4px;top:0;font-size:31px;font-weight:600">&lt;AsyncBoundary</div>${['loading', 'error', 'success', 'success'].map((s, i) => `<div class="abs mono pr p${i}" style="left:276px;top:0;font-size:31px;font-weight:600;color:var(--accent);white-space:pre">status="${s}"${i === 2 ? ' isEmpty' : ''}<span style="color:var(--ink)">&gt;</span></div>`).join('')}
      <div class="pane fr" style="left:0;top:66px;width:880px;height:380px;overflow:hidden">
        <div class="state s0">${[620, 700, 480].map((w) => `<div class="bar" style="width:${w}px;height:40px;border-radius:20px"></div>`).join('')}</div>
        <div class="state s1"><span class="bad" style="white-space:nowrap">네트워크 연결을 확인해 주세요.</span><span class="pill btn">다시 시도</span></div>
        <div class="state s2"><span>표시할 노트가 없습니다</span><span class="pill btn">노트 작성하기</span></div>
        <div class="state s3" style="flex-direction:row">${['컴포넌트', 'useEffect', '커스텀 훅'].map((n) => `<div style="width:240px;height:280px;border-radius:22px;background:#fff;border:1px solid var(--line);padding:30px 26px;font-size:31px;position:relative">${n}<div class="bar" style="position:absolute;left:26px;top:104px;width:180px"></div><div class="bar" style="position:absolute;left:26px;top:144px;width:130px"></div></div>`).join('')}</div>
      </div>`,
    play(tl, q, t) { pop(tl, q('.fr'), t + .4); tl.set(q('.state,.pr'), { opacity: 0 }, 0); [.55, 1.65, 2.6, 3.45].forEach((a, i) => { tl.set(q('.pr.p' + i), { opacity: 1 }, t + a); tl.fromTo(q('.s' + i), { opacity: 0, x: i ? 60 : 0 }, { opacity: 1, x: 0, duration: .45, ease: 'expo.out', immediateRender: false }, t + a); if (i < 3) { const n = [1.65, 2.6, 3.45][i]; tl.set(q('.pr.p' + i), { opacity: 0 }, t + n).to(q('.s' + i), { opacity: 0, x: -60, duration: .16, ease: 'power2.in' }, t + n - .1); } }); tl.fromTo(q('.s0 .bar'), { opacity: .5 }, { opacity: 1, duration: .28, repeat: 3, yoyo: true, stagger: .08 }, t + .6); } },
  { d: 4.2, h: '부품을 모아 기능을 만든다', why: 'NoteForm은 입력하는 즉시 미리보기를 다시 그린다.',
    html: `<div class="pane f" style="left:0;top:0;width:424px;height:400px"><div class="abs lab" style="left:30px;top:26px">내용</div><div class="inp" style="left:28px;top:70px;width:368px;height:200px">${typed(NOTE)}</div><span class="abs pill btn" style="right:28px;bottom:32px">저장</span></div>
      <div class="pane v" style="left:456px;top:0;width:424px;height:400px"><div class="abs lab" style="left:30px;top:26px">미리보기</div><div class="abs" style="left:30px;top:76px;width:364px;font-size:38px;line-height:1.4;font-weight:800;letter-spacing:-.02em">${typed(NOTE)}</div></div>`,
    play(tl, q, t) { pop(tl, q('.f,.v'), t + .4, { stagger: .1 }); show(tl, q('.f .ch'), t + 1.1, .06); show(tl, q('.v .ch'), t + 1.14, .06); } },
  { d: 4, h: '페이지는 조립만 한다', why: 'NoteListPage에는 Supabase 호출이 한 줄도 없다.',
    html: `<div class="pane pg" style="left:0;top:0;width:880px;height:450px"></div><div class="part" style="left:30px;top:30px;width:820px;height:84px">PageHeader</div><div class="part" style="left:30px;top:132px;width:500px;height:70px">Input</div><div class="part" style="left:548px;top:132px;width:302px;height:70px">Select</div><div class="part" style="left:30px;top:220px;width:820px;height:200px;background:oklch(94% .04 302);color:oklch(35% .12 300);border-color:oklch(75% .1 302/.6);align-items:flex-start;padding-top:14px">AsyncBoundary</div><div class="part" style="left:56px;top:278px;width:768px;height:116px">NoteGrid</div>`,
    play(tl, q, t) { pop(tl, q('.pg'), t + .35); [[0, -150], [-260, 0], [260, 0], [0, 200], [0, 260]].forEach(([x, y], i) => tl.fromTo(q('.part')[i], { x, y, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: .7, ease: 'expo.out' }, t + .8 + i * .22)); } },
  { d: 4.3, h: '주소 열 개를 화면에 잇는다', why: '세 곳은 로그인해야 열린다.',
    html: ROUTES.map((r, i) => `<div class="pane rt ${LOCKED.includes(i) ? 'lk' : ''}" style="background-color:rgba(255,255,255,.8);left:${i % 2 * 448}px;top:${Math.floor(i / 2) * 92}px">${r}${LOCKED.includes(i) ? ICON.lock : ''}</div>`).join(''),
    play(tl, q, t) { pop(tl, q('.rt'), t + .45, { stagger: .07 }); tl.to(q('.lk'), { backgroundColor: 'rgba(254,233,190,1)', duration: .35, stagger: .1 }, t + 1.9).fromTo(q('.lk svg'), { scale: 0 }, { scale: 1, duration: .45, stagger: .1, ease: 'back.out(2)' }, t + 1.9); } },
  { d: 5.2, h: '배포하고 직접 눌러 본다', why: 'rewrite 한 줄이 새로고침 404를 막는다.',
    html: `<div class="pane br" style="left:0;top:0;width:880px;height:290px;overflow:hidden"><div class="abs mono" style="left:26px;top:22px;right:26px;height:62px;border-radius:31px;background:oklch(60% .03 250/.13);font-size:27px;line-height:62px;padding-left:76px;font-weight:600">/notes/abc</div><svg class="abs rel" style="left:46px;top:37px" width="32" height="32" viewBox="-16 -16 32 32" fill="none" stroke="oklch(34% .03 260)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9-7A11.5 11.5 0 1 0 11.5 3M10.500-14V-6H3"/></svg>
      <div class="state x0 bad mono" style="top:84px;font-size:76px">404</div><div class="state x1" style="top:84px;font-size:46px"><span class="ok" style="font-weight:800">노트 상세 화면</span></div></div>
      <div class="pane term rw" style="left:0;top:316px;width:880px;height:134px;line-height:1.55;font-size:26px;padding:24px 34px"><span style="color:oklch(80% .02 250)">vercel.json rewrites</span>\n"/(.*)"  →  "/index.html"</div>`,
    play(tl, q, t) { pop(tl, q('.br'), t + .4); tl.set(q('.x0,.x1'), { opacity: 0 }, 0).to(q('.rel'), { rotation: 360, duration: .6, ease: 'power2.inOut' }, t + .9).fromTo(q('.x0'), { opacity: 0, scale: .8 }, { opacity: 1, scale: 1, duration: .4, ease: 'back.out(2)', immediateRender: false }, t + 1.4); pop(tl, q('.rw'), t + 2.2);
      tl.to(q('.rel'), { rotation: 720, duration: .6, ease: 'power2.inOut' }, t + 2.9).to(q('.x0'), { opacity: 0, duration: .15 }, t + 3.2).fromTo(q('.x1'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .5, ease: 'expo.out', immediateRender: false }, t + 3.4); } },
];
