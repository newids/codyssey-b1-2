// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { chainChanges, countNames, markRows, shortenIds } from './recorder.mjs';

describe('기록 정리', () => {
  it('같은 state의 변화를 한 줄로 잇는다', () => {
    expect(chainChanges([['a', 'idle', 'loading'], ['b', '0', '1'], ['a', 'loading', 'success']])).toEqual([
      { key: 'a', values: ['idle', 'loading', 'success'] },
      { key: 'b', values: ['0', '1'] },
    ]);
  });
  it('주소 속 긴 id를 줄인다', () => {
    expect(shortenIds('/notes/d0000000-0000-4000-8000-000000000001/edit')).toBe('/notes/d000…0001/edit');
  });
  it('컴포넌트별 렌더링 횟수를 센다', () => {
    expect(countNames(['Card', 'Quiz', 'Card'])).toEqual([['Card', 2], ['Quiz', 1]]);
  });
  it('보이는 칸이 같아도 수정 시각이 다르면 바뀐 행이다', () => {
    const row = (revision) => ({ id: 1, cells: ['제목'], revision });
    expect(markRows([row('10:00')], [row('10:01')])[0].mark).toBe('chg');
  });
  it('추가·변경·삭제된 행을 구분한다', () => {
    const row = (id, title) => ({ id, cells: [title] });
    const marks = markRows([row(1, 'a'), row(2, 'b'), row(3, 'c')], [row(1, 'a'), row(2, 'B'), row(4, 'd')]);
    expect(marks.map(({ id, mark }) => [id, mark])).toEqual([[1, undefined], [2, 'chg'], [4, 'add'], [3, 'del']]);
  });
});
