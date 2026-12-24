/* 등각 판 11장. 상태 객체(P, cam)만 바꾸면 draw()가 매 프레임 SVG를 다시 계산한다. */
const NS = 'http://www.w3.org/2000/svg';
const L = 330, TH = 38, GAP = 48;
const HUE = {
  base:  { top: 'oklch(97.5% .01 245)', l: 'oklch(90% .02 245)', r: 'oklch(80% .03 250)', ink: 'oklch(21% .03 260)' },
  data:  { top: 'oklch(95% .05 162)', l: 'oklch(86% .1 162)', r: 'oklch(76% .11 164)', ink: 'oklch(24% .05 165)' },
  state: { top: 'oklch(94% .04 302)', l: 'oklch(84% .09 302)', r: 'oklch(73% .13 300)', ink: 'oklch(26% .08 300)' },
  view:  { top: 'oklch(95% .04 212)', l: 'oklch(86% .09 212)', r: 'oklch(75% .12 215)', ink: 'oklch(25% .06 225)' },
  ship:  { top: 'oklch(47% .12 225)', l: 'oklch(40% .12 225)', r: 'oklch(31% .1 228)', ink: '#fff' },
};
/* 판 윗면 그림 (로컬 좌표, 중심 0,0) */
const PLATES = [
  ['골격', 'base', '<path d="M-90-60L-25 0L-90 60M5 66H95"/>'],
  ['디자인 토큰', 'base', '<circle cx="-62" cy="28" r="56"/><circle cx="62" cy="28" r="56"/><circle cy="-52" r="56"/>'],
  ['lib', 'data', '<path d="M-45-90c-50 0-30 80-65 90c35 10 15 90 65 90M45-90c50 0 30 80 65 90c-35 10-15 90-65 90"/>'],
  ['스키마와 RLS', 'data', '<rect x="-105" y="-80" width="210" height="160" rx="16"/><path d="M-105-28H105M-105 26H105M-35-80V80"/>'],
  ['훅', 'state', '<path d="M82-42A92 92 0 1 0 92 20M92-90V-38H40"/>'],
  ['Context', 'state', '<circle r="28"/><circle r="66"/><circle r="104"/>'],
  ['UI 컴포넌트', 'view', '<rect x="-110" y="-80" width="220" height="64" rx="16"/><rect x="-110" y="16" width="120" height="64" rx="32"/><circle cx="70" cy="48" r="32"/>'],
  ['도메인 컴포넌트', 'view', '<rect x="-105" y="-90" width="210" height="180" rx="22"/><path d="M-70-45H20M-70 0H70M-70 40H45"/>'],
  ['페이지', 'view', '<rect x="-110" y="-100" width="220" height="200" rx="18"/><path d="M-110-55H110M-35-55V100"/>'],
  ['라우터', 'view', '<circle cx="-85" r="22"/><circle cx="85" cy="-75" r="22"/><circle cx="85" cy="75" r="22"/><path d="M-63 0H-20C20 0 10-75 63-75M-20 0C20 0 10 75 63 75"/>'],
  ['배포', 'ship', '<path d="M0 85V-85M-70-20L0-88L70-20M-95 95H95"/>'],
];
const lerp = (a, b, t) => a + (b - a) * t;
const P = PLATES.map(() => ({ x: 0, z: 0, o: 0, lit: 0, hot: 0, art: 0, m: 1, fw: 420, fh: 116, fr: 58, fth: 14, fx: 0, fy: 0, dark: 0, txt: 1 }));
/* 장면별 그리기 함수(scenes.js)가 여기에 등록된다 */
const HOOKS = [];
const cam = { x: 960, y: 760, s: 1, gap: GAP, ghost: 0, ghostN: 0 };

const svg = document.getElementById('stack');
const el = (tag, parent, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
  parent.appendChild(n);
  return n;
};
const defs = el('defs', svg);
Object.entries(HUE).forEach(([k, c]) => {
  const g = el('linearGradient', defs, { id: 'side-' + k });
  [[0, c.l], [.44, c.l], [.56, c.r], [1, c.r]].forEach(([o, col]) => { el('stop', g, { offset: o }).style.stopColor = col; });
});
const sh = el('radialGradient', defs, { id: 'shadow' });
[[0, .34], [.5, .2], [1, 0]].forEach(([o, a]) => { el('stop', sh, { offset: o }).style.cssText = `stop-color:oklch(35% .08 255);stop-opacity:${a}`; });
const world = el('g', svg);
const shadow = el('ellipse', world, { fill: 'url(#shadow)', rx: L * 1.12, ry: L * .58 });
const ghosts = PLATES.map(() => el('path', world, { fill: 'none', 'stroke-width': 2, 'stroke-dasharray': '9 8' }));
ghosts.forEach((g, i) => { g.style.stroke = 'oklch(38% .13 225 / .6)'; g.style.fill = HUE[PLATES[i][1]].l; });
const nodes = PLATES.map(([name, hue, art], i) => {
  const c = HUE[hue], g = el('g', world);
  const side = el('path', g, { fill: `url(#side-${hue})` });
  const top = el('path', g, { 'stroke-width': 2.5 });
  top.style.cssText = `fill:${c.top};stroke:${hue === 'ship' ? 'oklch(62% .11 220)' : '#fff'}`;
  const dSide = el('path', g), dTop = el('path', g);
  dSide.style.fill = 'oklch(27% .1 228)'; dTop.style.fill = 'oklch(38% .13 225)';
  const lit = el('path', g, { 'stroke-width': 5, 'stroke-linejoin': 'round' });
  lit.style.cssText = 'fill:oklch(56% .13 220/.16);stroke:oklch(48% .14 222)';
  const pic = el('g', g, { fill: 'none', 'stroke-width': 13, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  pic.style.stroke = hue === 'ship' ? '#fff' : c.ink;
  pic.innerHTML = art;
  [...pic.children].forEach((s) => s.setAttribute('pathLength', 1));
  const text = el('text', g, { 'font-size': 25 });
  text.style.fill = c.ink;
  text.innerHTML = `<tspan>${i}</tspan><tspan dx="13">${name}</tspan>`;
  return { g, side, top, dSide, dTop, lit, pic, text };
});

const roundRect = (w, h, r) => {
  const pts = [], n = 10;
  [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].forEach(([sx, sy, a0]) => {
    for (let k = 0; k <= n; k++) {
      const a = (a0 + 90 * k / n) * Math.PI / 180;
      pts.push([sx * (w / 2 - r) + r * Math.cos(a), sy * (h / 2 - r) + r * Math.sin(a)]);
    }
  });
  return pts;
};
const hull = (pts) => {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (arr) => arr.reduce((acc, p) => {
    while (acc.length > 1 && cross(acc[acc.length - 2], acc[acc.length - 1], p) <= 0) acc.pop();
    acc.push(p); return acc;
  }, []);
  return [...half(s).slice(0, -1), ...half([...s].reverse()).slice(0, -1)];
};
const toPath = (pts) => 'M' + pts.map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z';

function draw() {
  world.setAttribute('transform', `translate(${cam.x} ${cam.y}) scale(${cam.s})`);
  shadow.setAttribute('cy', TH + 34);
  shadow.style.opacity = P[0].o * P[0].m;
  P.forEach((p, i) => {
    const n = nodes[i], m = p.m;
    const gk = Math.max(0, Math.min(1, cam.ghostN - i)) * cam.ghost;
    const isoY = -i * cam.gap;
    if (gk > 0) {
      const pts = roundRect(L, L, 26).map(([u, v]) => [(u - v) * .866, isoY + (u + v) * .45]);
      ghosts[i].setAttribute('d', toPath(pts));
    }
    ghosts[i].style.opacity = gk;
    ghosts[i].style.fillOpacity = p.hot;
    n.g.style.display = p.o > .001 ? '' : 'none';
    if (p.o <= .001) return;
    n.g.style.opacity = p.o;
    const w = lerp(p.fw, L, m), h = lerp(p.fh, L, m), r = lerp(p.fr, 26, m), th = lerp(p.fth, TH, m);
    const cx = lerp(p.fx, p.x, m), cy = lerp(p.fy, isoY - p.z, m);
    const ex = [lerp(1, .866, m), lerp(0, .45, m)], ey = [lerp(0, -.866, m), lerp(1, .45, m)];
    const at = (u, v) => [cx + u * ex[0] + v * ey[0], cy + u * ex[1] + v * ey[1]];
    const top = roundRect(w, h, r).map(([u, v]) => at(u, v));
    const dTop = toPath(top), dSide = toPath(hull([...top, ...top.map(([x, y]) => [x, y + th])]));
    n.top.setAttribute('d', dTop); n.side.setAttribute('d', dSide);
    n.dSide.style.opacity = n.dTop.style.opacity = p.dark;
    if (p.dark > 0) { n.dTop.setAttribute('d', dTop); n.dSide.setAttribute('d', dSide); }
    n.lit.style.opacity = p.lit; if (p.lit > 0) n.lit.setAttribute('d', dSide);
    n.pic.setAttribute('transform', `matrix(${ex[0]} ${ex[1]} ${ey[0]} ${ey[1]} ${cx} ${cy})`);
    n.pic.style.opacity = p.art > .01 ? m : 0;
    n.pic.style.strokeDasharray = '1 1.2'; n.pic.style.strokeDashoffset = 1 - p.art;
    const [tx, ty] = at(-w / 2 + 28, h / 2);
    n.text.setAttribute('transform', `matrix(${ex[0]} ${ex[1]} 0 1 ${tx} ${ty + th / 2 + 9})`);
    n.text.style.opacity = p.txt * Math.max(0, m * 3 - 2);
  });
  HOOKS.forEach((f) => f());
}
