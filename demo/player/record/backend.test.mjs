// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createBackend, createSession, userIdFrom } from './backend.mjs';

const ME = { id: 'me', name: '나', email: 'me@example.com' };
const OTHER = { id: 'other', name: '남', email: 'other@example.com' };
const note = (id, user_id, title, is_public = true) => ({ id, user_id, title, content: '내용', lesson_slug: null, is_public, created_at: id, updated_at: id });
const setup = () =>
  createBackend({
    users: [ME, OTHER],
    now: () => '2026-12-24T00:00:00.000Z',
    tables: { notes: [note('1', 'me', 'useEffect 정리'), note('2', 'other', 'props'), note('3', 'other', '비밀', false)], lesson_progress: [], quiz_attempts: [] },
  });
const call = (backend, method, query, extra = {}) => backend.rest({ method, table: 'notes', params: new URLSearchParams(query), uid: 'me', ...extra });

describe('가짜 백엔드', () => {
  it('남의 비공개 노트를 빼고 최신순으로 돌려준다', () => {
    const { status, body } = call(setup(), 'GET', 'select=*,author:profiles(display_name)&order=created_at.desc');
    expect(status).toBe(200);
    expect(body.map((row) => [row.id, row.author.display_name])).toEqual([['2', '남'], ['1', '나']]);
  });

  it('ilike 검색은 대소문자를 구분하지 않는다', () => {
    expect(call(setup(), 'GET', { title: 'ilike.%USEEFFECT%' }).body).toHaveLength(1);
  });

  it('로그인하지 않으면 등록을 거부한다', () => {
    const backend = setup();
    expect(call(backend, 'POST', '', { uid: null, body: { user_id: 'me' } }).status).toBe(401);
    expect(backend.snapshot().notes).toHaveLength(3);
  });

  it('남의 노트는 수정도 삭제도 되지 않는다', () => {
    const backend = setup();
    expect(call(backend, 'PATCH', 'id=eq.2', { body: { title: '바꿈' }, single: true }).status).toBe(406);
    call(backend, 'DELETE', 'id=eq.2');
    expect(backend.snapshot().notes.find((row) => row.id === '2').title).toBe('props');
  });

  it('내 노트의 주인을 남으로 바꾸는 수정은 거부한다', () => {
    const backend = setup();
    expect(call(backend, 'PATCH', 'id=eq.1', { body: { user_id: 'other' }, single: true }).status).toBe(403);
    expect(backend.snapshot().notes.find((row) => row.id === '1').user_id).toBe('me');
  });

  it('같은 레슨을 두 번 완료해도 한 행만 남는다', () => {
    const backend = setup();
    const body = { user_id: 'me', lesson_slug: 'components' };
    call(backend, 'POST', '', { table: 'lesson_progress', body });
    call(backend, 'POST', '', { table: 'lesson_progress', body });
    expect(backend.snapshot().lesson_progress).toHaveLength(1);
  });

  it('모르는 필터는 조용히 넘기지 않고 실패한다', () => {
    expect(() => call(setup(), 'GET', 'title=gt.3')).toThrow('모르는 필터');
  });

  it('세션 토큰에서 사용자 id를 되찾는다', () => {
    expect(userIdFrom(`Bearer ${createSession(ME, 0).access_token}`)).toBe('me');
    expect(userIdFrom('Bearer anon')).toBeNull();
  });
});
