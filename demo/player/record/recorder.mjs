/** 시나리오를 실행하며 단계마다 화면·라우트·state·요청·DB를 기록한다. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ORIGIN, ROOT, VIEWPORT } from './app.mjs';

const UUID = /([0-9a-f]{4})[0-9a-f]{4}(?:-[0-9a-f]{4}){3}-[0-9a-f]{8}([0-9a-f]{4})/g;
const WEBP_QUALITY = 0.82;
const SETTLE_MS = 120;
const ROW_VIEW = {
  notes: (row, name) => [row.id, row.title, name, row.is_public ? '공개' : '비공개'],
  lesson_progress: (row, name) => [`${row.user_id}/${row.lesson_slug}`, row.lesson_slug, name, '완료'],
  quiz_attempts: (row, name) => [row.id, row.lesson_slug, name, `${row.score}/${row.total}`],
};

/** 같은 state가 여러 번 바뀌면 한 줄로 잇는다: idle → loading → success */
export function chainChanges(changes) {
  return changes.reduce((chains, [key, from, to]) => {
    const index = chains.findIndex((chain) => chain.key === key);
    if (index < 0) return [...chains, { key, values: [from, to] }];
    return chains.map((chain, i) => (i === index ? { ...chain, values: [...chain.values, to] } : chain));
  }, []);
}

export function countNames(names) {
  const counts = names.reduce((map, name) => map.set(name, (map.get(name) ?? 0) + 1), new Map());
  return [...counts];
}

/** 직전 단계와 비교해 추가·변경·삭제된 행에 표시를 붙인다 */
export function markRows(before, after) {
  const contentOf = ({ cells, revision }) => JSON.stringify([cells, revision]);
  const old = new Map(before.map((row) => [row.id, row]));
  const ids = new Set(after.map((row) => row.id));
  const current = after.map((row) => {
    if (!old.has(row.id)) return { ...row, mark: 'add' };
    return contentOf(old.get(row.id)) === contentOf(row) ? row : { ...row, mark: 'chg' };
  });
  return [...current, ...before.filter((row) => !ids.has(row.id)).map((row) => ({ ...row, mark: 'del' }))];
}

/** 긴 id를 앞뒤 네 글자로 줄인다 */
export const shortenIds = (text) => text.replace(UUID, '$1…$2');

function readableUrl(url) {
  const { pathname, searchParams } = new URL(url, ORIGIN);
  const query = [...searchParams].filter(([name]) => name !== 'select' && name !== 'columns').map(([name, value]) => `${name}=${value}`).join('&');
  return query ? `${pathname}?${query}` : pathname;
}

export function createRecorder({ app, backend, users, shotsDir, advanceClock }) {
  const { page, context, network, errors } = app;
  const programs = [];
  let tablesBefore = null;
  let encoder = null;

  const steps = () => programs.at(-1).chapters.at(-1).actions.at(-1).steps;

  async function saveShot() {
    encoder ??= await context.newPage();
    const png = (await page.screenshot({ animations: 'disabled', caret: 'hide' })).toString('base64');
    const webp = await encoder.evaluate(async ([data, quality]) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height);
      canvas.getContext('2d').drawImage(image, 0, 0);
      const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: 'image/webp', quality })).arrayBuffer());
      return btoa(bytes.reduce((text, byte) => text + String.fromCharCode(byte), ''));
    }, [png, WEBP_QUALITY]);
    const bytes = Buffer.from(webp, 'base64');
    const name = `${createHash('sha1').update(bytes).digest('hex').slice(0, 10)}.webp`;
    writeFileSync(path.join(shotsDir, name), bytes);
    return name;
  }

  /** 화면 비율(0~1)로 바꾼 위치. 창 밖이면 시나리오가 잘못된 것이므로 실패시킨다. */
  async function rectOf(find, label) {
    const box = await find(page).first().boundingBox();
    if (!box) throw new Error(`화면에 없는 대상: ${label}`);
    const left = Math.max(0, box.x), top = Math.max(0, box.y);
    const right = Math.min(VIEWPORT.width, box.x + box.width), bottom = Math.min(VIEWPORT.height, box.y + box.height);
    if (right - left < 4 || bottom - top < 4) throw new Error(`창 밖에 있는 대상: ${label}`);
    return [left / VIEWPORT.width, top / VIEWPORT.height, (right - left) / VIEWPORT.width, (bottom - top) / VIEWPORT.height].map((n) => +n.toFixed(4));
  }

  function readTables() {
    const db = backend.snapshot();
    const nameOf = (id) => users.find((user) => user.id === id).name;
    const view = Object.fromEntries(Object.entries(ROW_VIEW).map(([table, toCells]) => [table, db[table].map((row) => {
      const [id, ...cells] = toCells(row, nameOf(row.user_id));
      return { id, cells, revision: row.updated_at };
    })]));
    const marked = tablesBefore ? Object.fromEntries(Object.entries(view).map(([table, rows]) => [table, markRows(tablesBefore[table], rows)])) : view;
    tablesBefore = view;
    return marked;
  }

  function readRequests() {
    const fresh = network.requests.filter((entry) => entry.isNew);
    fresh.forEach((entry) => { entry.isNew = false; });
    return fresh.map(({ method, url, status }) => ({ method, url: shortenIds(readableUrl(url)), status }));
  }

  async function capture({ op, cap, why, look = [], click, scrollTo }) {
    await page.waitForTimeout(SETTLE_MS);
    if (errors.length) throw new Error(errors.join('\n'));
    const target = scrollTo ?? click;
    if (target) await target(page).first().evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const { renders, changes, problems, routes } = await page.evaluate(() => window.__probe.drain());
    /* 누르기 직전 화면에는 앞 동작에서 남은 변화를 싣지 않는다 */
    const isBefore = op === '이벤트';
    if (problems.length) throw new Error(`state 이름표가 소스와 다릅니다: ${problems.join(', ')}`);
    const spots = [];
    for (const [find, label] of look) spots.push({ rect: await rectOf(find, label), label });
    const { pathname, search } = new URL(page.url());
    steps().push({
      op, cap, why, spots,
      click: click ? await rectOf(click, cap) : null,
      shot: await saveShot(), url: shortenIds(decodeURIComponent((pathname + search).replaceAll('+', ' '))),
      routes: routes.map((route) => ({ ...route, params: Object.fromEntries(Object.entries(route.params).map(([key, value]) => [key, shortenIds(value)])) })),
      changes: isBefore ? [] : chainChanges(changes), renders: isBefore ? [] : countNames(renders), requests: readRequests(), tables: readTables(),
    });
  }

  return {
    page, network,
    program(name) { programs.push({ name, chapters: [] }); },
    chapter(id, label, title, desc, check) { programs.at(-1).chapters.push({ id, label, title, desc, check, actions: [] }); },
    action() { programs.at(-1).chapters.at(-1).actions.push({ steps: [] }); },

    /** 사용자가 누르기 직전 화면을 찍고, 그다음 실제로 누른다 */
    async press({ click, act, ...step }) {
      this.action();
      await page.evaluate(() => window.__probe.dismissToasts());
      await page.waitForTimeout(SETTLE_MS);
      await page.evaluate(() => window.__probe.drain());
      readRequests();
      await capture({ op: '이벤트', click, ...step });
      await page.clock.setFixedTime(advanceClock());
      if (act) await act(page);
      else await click(page).first().click();
    },
    async see({ until, ...step }) {
      if (until) await until(page).first().waitFor();
      await capture(step);
    },
    /** 준비 이동. 기록에는 남기지 않는다. */
    async goto(url, until) {
      await page.goto(ORIGIN + url);
      await until(page).first().waitFor();
    },
    code({ file, from, to, hot, cap, why }) {
      this.action();
      const lines = readFileSync(path.join(ROOT, file), 'utf8').split('\n');
      const find = (text, start = 0) => {
        const index = lines.findIndex((line, i) => i >= start && line.includes(text));
        if (index < 0) throw new Error(`${file}에서 찾지 못한 코드: ${text}`);
        return index;
      };
      const first = find(from), last = find(to, first);
      const marked = hot.map((text) => find(text, first));
      if (marked.some((index) => index > last)) throw new Error(`${file}: 강조할 줄이 범위 밖입니다`);
      steps().push({ op: '코드', cap, why, code: { file, lines: lines.slice(first, last + 1).map((text, i) => ({ n: first + i + 1, text, hot: marked.includes(first + i) })) } });
    },
    result: () => programs,
  };
}
