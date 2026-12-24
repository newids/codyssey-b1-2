// 사용법: PLAYWRIGHT=<playwright-core 경로> PYTHON=<numpy·supertonic이 있는 파이썬> node render.mjs [출력.mp4]
//        node render.mjs --sound [영상.mp4]      화면은 두고 소리만 다시 입힌다
//        node render.mjs --still 3,10.5 <폴더>   정지 화면만 찍는다 (PYTHON 필요 없음)
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FPS = 30, WORKERS = 7;
const here = path.dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core');
const browsers = [];
/* 브라우저를 따로 띄워야 캡처가 GPU 프로세스 하나에 몰리지 않는다 */
const open = async () => {
  const browser = await chromium.launch();
  browsers.push(browser);
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', (e) => { console.error(e); process.exitCode = 1; });
  await page.goto('file://' + path.join(here, 'index.html') + '?render');
  await page.evaluate(async () => { await Promise.all([...document.fonts].map((f) => f.load())); await Promise.all([...document.images].map((i) => i.decode())); });
  return page;
};
/* 나레이션·효과음·음악을 섞은 WAV. 원고가 장면보다 길면 여기서 멈추므로 화면을 찍기 전에 부른다. */
const makeSound = async (page, dir) => {
  const [film, wav] = [path.join(dir, 'sound.json'), path.join(dir, 'sound.wav')];
  writeFileSync(film, JSON.stringify(await page.evaluate(() => window.SOUND)));
  execFileSync(process.env.PYTHON ?? 'python3', [path.join(here, 'sound.py'), film, wav], { stdio: 'inherit' });
  return wav;
};
const AUDIO = ['-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart'];
const args = process.argv.slice(2);
if (args[0] === '--still') {
  mkdirSync(args[2], { recursive: true });
  const times = args[1].split(',');
  const pages = await Promise.all(Array.from({ length: Math.min(4, times.length) }, open));
  console.log(await pages[0].evaluate(() => JSON.stringify({ d: DURATION, ...MARKS })));
  await Promise.all(pages.map(async (page) => {
    for (let s = times.shift(); s; s = times.shift()) { await page.evaluate((v) => seek(v), +s); await page.screenshot({ path: path.join(args[2], `${s}.png`) }); }
  }));
} else if (args[0] === '--sound') {
  const out = path.resolve(args[1] ?? path.join(here, 'guide-motion.mp4'));
  const dir = mkdtempSync(path.join(tmpdir(), 'motion-'));
  const wav = await makeSound(await open(), dir), next = `${out}.new.mp4`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', ...AUDIO, next]);
  renameSync(next, out);
  rmSync(dir, { recursive: true });
  console.log(`소리를 입혔습니다 → ${out}`);
} else {
  const out = path.resolve(args[0] ?? path.join(here, 'guide-motion.mp4'));
  const dir = mkdtempSync(path.join(tmpdir(), 'motion-'));
  const pages = await Promise.all(Array.from({ length: WORKERS }, open));
  const wav = await makeSound(pages[0], dir);
  const total = Math.round((await pages[0].evaluate(() => DURATION)) * FPS);
  let next = 0;
  await Promise.all(pages.map(async (page) => {
    while (next < total) {
      const f = next++;
      await page.evaluate((v) => seek(v), f / FPS);
      await page.screenshot({ path: path.join(dir, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 96 });
    }
  }));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, '%05d.jpg'), '-i', wav, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', ...AUDIO, out]);
  rmSync(dir, { recursive: true });
  console.log(`${total} frames → ${out}`);
}
await Promise.all(browsers.map((b) => b.close()));
