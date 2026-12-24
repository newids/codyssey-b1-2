// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const PLAYER = path.resolve(__dirname, '..');
const ROOT = path.resolve(PLAYER, '../..');
const json = readFileSync(path.join(PLAYER, 'data.js'), 'utf8').match(/window\.DEMO = (.*);/)[1];
const steps = JSON.parse(json).programs.flatMap((p) => p.chapters).flatMap((c) => c.actions).flatMap((a) => a.steps);

describe('기록된 데이터', () => {
  it('쓰는 화면과 shots 폴더의 파일이 정확히 일치한다', () => {
    const used = new Set(steps.map((step) => step.shot).filter(Boolean));
    expect([...used].sort()).toEqual(readdirSync(path.join(PLAYER, 'shots')).sort());
  });

  /* 실패하면 소스가 바뀐 것이다. node demo/player/record/index.mjs 로 다시 기록한다. */
  it.each(steps.filter((step) => step.code).map((step) => [step.code.file, step.cap, step.code]))('%s 코드가 지금 소스와 같다 (%s)', (file, _cap, code) => {
    const source = readFileSync(path.join(ROOT, file), 'utf8').split('\n');
    expect(code.lines.map((line) => line.text)).toEqual(code.lines.map((line) => source[line.n - 1]));
  });

  it('로그인 토큰이나 실제 Supabase 주소가 들어 있지 않다', () => {
    expect(json).not.toMatch(/supabase\.co|eyJ[\w-]{10}|access_token/);
  });
});
