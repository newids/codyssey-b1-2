import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');
const lines = JSON.parse(read('./narration.json'));
const cues = read('./cues.js');
const synth = read('./synth.py');
const plates = [...read('./stack.js').matchAll(/^ {2}\['([^']+)', '(?:base|data|state|view|ship)'/gm)].map((m) => m[1]);
const scenes = ['제목', '계획', ...plates, '저장 흐름', '실제 기록', '마무리'];

describe('영상 소리', () => {
  it('모든 장면에 나레이션이 있고 장면 순서대로 이어진다', () => {
    const order = lines.map(({ scene }) => scenes.indexOf(scene));
    expect(order).not.toContain(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(scenes.length);
  });

  it('원고는 합성 음성이 잘못 읽을 숫자와 영문을 쓰지 않는다', () => {
    expect(lines.filter(({ text }) => /[0-9A-Za-z]/.test(text))).toEqual([]);
  });

  it('쌓는 단계마다 효과음이 있다', () => {
    const missing = plates.filter((name) => !new RegExp(`^  '?${name}'?: \\[`, 'm').test(cues));
    expect(plates).toHaveLength(11);
    expect(missing).toEqual([]);
  });

  it('시간표의 효과음은 모두 합성할 수 있는 이름이다', () => {
    const used = new Set([...cues.matchAll(/'(key|[a-z]{3,8})'(?=[,\s:])/g)].map((m) => m[1]).filter((name) => name !== 'lib'));
    const known = new Set([...synth.matchAll(/kind == "(\w+)"|"(\w+)": \(lambda/g)].map((m) => m[1] ?? m[2]));
    expect(used.size).toBeGreaterThan(5);
    expect([...used].filter((name) => !known.has(name))).toEqual([]);
  });
});
