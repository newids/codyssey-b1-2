/** 시연용 가상 사용자와 노트 */
export const USERS = [
  { id: 'a0000000-0000-4000-8000-000000000001', name: '김하늘', email: 'haneul@example.com' },
  { id: 'a0000000-0000-4000-8000-000000000002', name: '이도윤', email: 'doyun@example.com' },
];
const [ME, OTHER] = USERS;
const note = (serial, user, lesson_slug, title, content, date, is_public = true) => ({
  id: `b0000000-0000-4000-8000-00000000000${serial}`, user_id: user.id, lesson_slug, title, content, is_public, created_at: date, updated_at: date,
});

export const SEED = {
  notes: [
    note(1, OTHER, 'components', '컴포넌트를 나누는 세 가지 기준', '반복되는가, 혼자서 이해되는가, 자기 상태가 있는가. 하나라도 해당하면 컴포넌트로 뺀다.', '2026-12-20T02:10:00.000Z'),
    note(2, ME, 'props-vs-state', 'props는 받고 state는 기억한다', 'props는 부모가 주는 읽기 전용 값이고, state는 컴포넌트가 스스로 바꾸는 값이다.', '2026-12-21T05:30:00.000Z'),
    note(3, OTHER, 'use-effect', 'useEffect 의존성 배열 정리', '배열 안의 값이 바뀔 때만 다시 실행된다. 빈 배열이면 처음 한 번만 실행된다.', '2026-12-22T08:00:00.000Z'),
    note(4, OTHER, null, '아직 다듬는 중인 메모', '비공개 노트라서 작성자 본인에게만 보인다.', '2026-12-23T03:00:00.000Z', false),
  ],
  lesson_progress: [],
  quiz_attempts: [],
};
