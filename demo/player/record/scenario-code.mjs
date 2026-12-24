/** 구조와 코드: 실제 소스를 읽어 보여 준다. 찾는 코드가 사라지면 기록이 실패한다. */
export function recordCode(r) {
  r.program('구조와 코드');

  r.chapter('b1', '컴포넌트', '페이지에서 조립하고 컴포넌트로 그린다', '화면을 어떤 기준으로 나눴는지 코드로 확인합니다.', '컴포넌트를 나눈 기준, 페이지와 UI의 분리, 재사용');
  r.code({ file: 'src/App.tsx', from: '<Routes location={background', to: '</Routes>', hot: ['<Route element={<Layout />}>', '<Route element={<ProtectedRoute />}>', 'path="*"'], cap: '라우트 10개가 한 파일에 모여 있습니다', why: 'Layout이 헤더와 푸터를 모든 페이지에 씌웁니다. ProtectedRoute 아래의 세 라우트만 로그인이 필요합니다.' });
  r.code({ file: 'src/pages/NoteListPage.tsx', from: '<AsyncBoundary', to: '</AsyncBoundary>', hot: ['<AsyncBoundary', '<NoteGrid'], cap: '페이지는 데이터를 받아 컴포넌트에 넘기기만 합니다', why: 'NoteGrid는 노트가 어디서 왔는지 모릅니다. 그래서 목록, 레슨, 프로필 세 페이지에서 그대로 씁니다.' });
  r.code({ file: 'src/components/ui/AsyncBoundary.tsx', from: 'export function AsyncBoundary', to: '</>;', hot: ["status === 'loading'", "status === 'error'", 'if (isEmpty)', 'children}</>'], cap: '로딩·실패·빈 상태·성공을 한 곳에서 나눕니다', why: '페이지마다 if를 반복하지 않아도 됩니다. 문구나 모양을 바꿀 때도 이 파일만 고칩니다.' });

  r.chapter('b2', 'props와 state', '값을 바꾸는 쪽이 state를 갖는다', '검색어와 폼 값이 어디에 있고 어떻게 흐르는지 봅니다.', 'props와 state의 차이, 상태의 위치, 단방향 데이터 흐름');
  r.code({ file: 'src/pages/NoteListPage.tsx', from: 'export function NoteListPage', to: 'search: debouncedSearch', hot: ['const [search, setSearch]', 'useDebounce(search', 'search: debouncedSearch'], cap: '검색어는 입력창과 목록의 부모가 갖습니다', why: '입력창은 값을 바꾸고 목록은 그 값으로 조회합니다. 둘 다 필요한 값이라 가장 가까운 공통 부모에 둡니다.' });
  r.code({ file: 'src/hooks/useNoteForm.ts', from: 'const [values, setValues]', to: 'const touch', hot: ['const [values, setValues]', 'const errors = useMemo', 'setValues((prev)'], cap: '객체를 고치지 않고 새로 만들어 넣습니다', why: 'React는 이전 값과 같은 객체인지 비교합니다. 원본을 고치면 바뀐 줄 모르고 다시 그리지 않습니다. errors는 계산할 수 있어서 state로 두지 않습니다.' });

  r.chapter('b3', 'useEffect', '요청은 렌더링 뒤에, 의존성이 바뀔 때만', '모든 조회가 거치는 useAsync 훅과 그 의존성을 봅니다.', 'useEffect 실행 시점, 의존성 배열, 데이터 요청과의 관계');
  r.code({ file: 'src/hooks/useAsync.ts', from: 'useEffect(() => {', to: '}, [fetcher, enabled, tick]);', hot: ["setStatus('loading')", "setStatus('success')", "setStatus('error')", 'cancelled = true', '[fetcher, enabled, tick]'], cap: '요청 하나가 거치는 상태가 모두 여기 있습니다', why: 'fetcher나 tick이 바뀌면 다시 요청합니다. 화면을 떠나면 cleanup이 cancelled를 켜서 늦게 온 응답을 버립니다.' });
  r.code({ file: 'src/hooks/useNotes.ts', from: 'export function useNotes(', to: 'export function useNote(', hot: ['useCallback', 'useAsync<Note[]>'], cap: 'useCallback이 무한 요청을 막습니다', why: '함수는 렌더링마다 새로 만들어집니다. 고정하지 않으면 요청 → 렌더링 → 새 함수 → 요청이 끝없이 이어집니다.' });

  r.chapter('b4', '권한', '화면은 안내만 하고 DB가 막는다', '로그인 확인과 데이터 권한이 각각 어디에 있는지 봅니다.', '보너스: 보호 라우트, anon 키가 보여도 안전한 이유');
  r.code({ file: 'src/components/auth/ProtectedRoute.tsx', from: 'export function ProtectedRoute', to: 'return <Outlet />', hot: ['if (!isReady)', 'if (!user)'], cap: '세션을 확인하기 전에는 판단을 미룹니다', why: 'isReady를 기다리지 않으면 로그인한 사람도 새로고침할 때마다 로그인 페이지로 튕깁니다.' });
  r.code({ file: 'supabase/migrations/20260921000000_init.sql', from: 'create policy "public notes or own notes', to: 'for delete using', hot: ['for select using (is_public', 'for insert with check', 'for update using (auth.uid() = user_id) with check', 'for delete using'], cap: '실제 권한은 DB의 RLS 정책이 정합니다', why: '브라우저에 보이는 anon 키로 직접 요청해도 이 규칙을 거쳐야 합니다. 읽기는 공개 노트와 내 노트만, 쓰기는 내 노트만 됩니다.' });

  r.chapter('b5', '최적화', '바뀌지 않은 카드는 다시 그리지 않는다', '검색할 때 카드가 매번 다시 그려지지 않는 이유입니다.', '보너스: 성능 최적화');
  r.code({ file: 'src/components/notes/NoteCard.tsx', from: 'export const NoteCard', to: 'const authorName', hot: ['memo(function NoteCard'], cap: 'memo는 props가 같으면 렌더링을 건너뜁니다', why: '조회·검색 장에서 글자를 입력해도 목록이 바뀌기 전에는 NoteCard가 다시 그려지지 않습니다.' });
}
