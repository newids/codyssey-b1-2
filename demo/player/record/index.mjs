// 사용법: PLAYWRIGHT=<playwright-core 경로> node demo/player/record/index.mjs
import { mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openApp } from './app.mjs';
import { createBackend } from './backend.mjs';
import { createRecorder } from './recorder.mjs';
import { recordCode } from './scenario-code.mjs';
import { recordDemo } from './scenario-demo.mjs';
import { SEED, USERS } from './seed.mjs';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shotsDir = path.join(OUT, 'shots');
/* 끝까지 성공했을 때만 기존 기록과 바꾼다 */
const stagingDir = path.join(OUT, '.shots-new');
const MINUTE = 60_000;
let time = new Date('2026-12-24T01:00:00.000Z').getTime();
const clock = () => new Date(time);
const advanceClock = () => { time += MINUTE; return clock(); };

const backend = createBackend({ users: USERS, tables: SEED, now: () => clock().toISOString() });
const app = await openApp({ backend, user: USERS[0], clock });
try {
  rmSync(stagingDir, { recursive: true, force: true });
  mkdirSync(stagingDir);
  await app.page.clock.setFixedTime(clock());
  const recorder = createRecorder({ app, backend, users: USERS, shotsDir: stagingDir, advanceClock });
  await recordDemo(recorder);
  recordCode(recorder);
  const json = JSON.stringify({ programs: recorder.result() });
  rmSync(shotsDir, { recursive: true, force: true });
  renameSync(stagingDir, shotsDir);
  writeFileSync(path.join(OUT, 'data.js'), `/* record/index.mjs 가 만든 파일. 직접 고치지 않는다. */\nwindow.DEMO = ${json};\n`);
  const count = recorder.result().flatMap((p) => p.chapters).flatMap((c) => c.actions).flatMap((a) => a.steps).length;
  console.log(`${count}단계, 화면 ${readdirSync(shotsDir).length}장`);
} catch (error) {
  rmSync(stagingDir, { recursive: true, force: true });
  await app.page.screenshot({ path: path.join(process.env.TMPDIR ?? '/tmp', 'player-record-failed.png') });
  throw error;
} finally {
  await app.close();
}
