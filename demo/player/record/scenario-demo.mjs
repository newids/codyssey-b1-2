/** 평가 시연: 앱을 실제로 눌러 가며 이벤트 → 상태 → 요청 → 렌더링을 기록한다. */
const button = (name, exact = true) => (p) => p.getByRole('button', { name, exact });
const link = (name, exact = true) => (p) => p.getByRole('link', { name, exact });
const heading = (name) => (p) => p.getByRole('heading', { name });
const text = (value) => (p) => p.getByText(value);
const css = (selector) => (p) => p.locator(selector);
const nav = (name) => (p) => p.locator('#primary-nav').getByRole('link', { name, exact: true });
const title = (p) => p.getByLabel(/^제목 ?\*?$/);
const content = (p) => p.getByLabel(/^내용/);
const search = css('#note-search');
const toast = (value) => (p) => p.locator('[role=status]').filter({ hasText: value });

const NOTE_TITLE = '검색창에 디바운스를 건 이유';
const NOTE_BODY = '글자마다 요청하면 낭비라서 입력이 멈추고 300ms 뒤에 한 번만 요청한다.';
const NOTE_ADDED = '\n\n타이머는 useEffect의 cleanup에서 지운다.';

export async function recordDemo(r) {
  r.program('평가 시연');
  await routing(r);
  await listAndSearch(r);
  await loginGuard(r);
  await createNote(r);
  await updateNote(r);
  await deleteNote(r);
  await failure(r);
  await quizAndProgress(r);
}

async function routing(r) {
  r.chapter('a1', '이동', '버튼과 주소가 화면을 바꾼다', '홈의 버튼 데모로 상태와 렌더링의 관계를 보고, 새로고침 없이 페이지를 옮겨 다닙니다.', '라우팅 5개 이상, 상태에 따라 바뀌는 화면 3곳 이상');
  await r.goto('/', button('버튼 누르기'));
  await r.press({ click: button('버튼 누르기'), look: [[button('버튼 누르기'), '클릭']], cap: '홈에서 버튼을 누릅니다', why: '이 사이트가 설명하는 원리를 가장 작게 보여 주는 데모입니다.' });
  await r.see({ op: '상태', until: (p) => p.locator('output').filter({ hasText: '1' }), look: [[css('output'), 'count']], cap: 'count가 0에서 1로 바뀌고 숫자가 다시 그려집니다', why: '다시 그려진 것은 state를 가진 FlowDemo와 그 자식뿐입니다. 홈 페이지 전체를 다시 그리지 않습니다.' });

  await r.press({ click: nav('레슨'), look: [[nav('레슨'), 'NavLink']], cap: '상단 메뉴에서 레슨으로 이동합니다', why: 'NavLink는 페이지를 새로 받지 않고 주소만 바꿉니다.' });
  await r.see({ op: '렌더링', until: heading('8개 레슨으로 배우는 React'), look: [[heading('8개 레슨으로 배우는 React'), 'LessonListPage']], cap: '주소가 /lessons로 바뀌고 레슨 목록이 나옵니다', why: 'React Router가 주소에 맞는 페이지 컴포넌트를 골라 그립니다. 레슨은 코드에 든 정적 데이터라 요청이 없습니다.' });

  await r.press({ click: button(/^응용/), look: [[button(/^응용/), 'setLevel']], cap: '난이도 필터에서 응용을 누릅니다', why: '필터 값은 LessonListPage의 level state입니다.' });
  await r.see({ op: '렌더링', until: (p) => p.locator('button[aria-pressed=true]').filter({ hasText: '응용' }), look: [[css('main article'), '응용 레슨만']], cap: '응용 레슨만 남습니다', why: 'level이 바뀌면 useMemo가 목록을 다시 거르고 화면이 따라옵니다. DOM을 직접 숨기는 코드는 없습니다.' });

  await r.press({ click: css('main article a'), look: [[css('main article a'), 'Link']], cap: '레슨 카드를 누릅니다', why: '카드 제목의 링크가 /lessons/레슨이름 주소로 이어집니다.' });
  await r.see({ op: '렌더링', until: heading('이 레슨의 학습 노트'), look: [[css('main h1'), 'useParams의 slug']], cap: '주소의 slug로 레슨 하나를 찾아 그립니다', why: '라우트는 /lessons/:slug 하나이고 레슨 8개가 함께 씁니다. 이 레슨에 달린 노트는 이때 요청합니다.' });
}

async function listAndSearch(r) {
  r.chapter('a2', '조회·검색', '로딩에서 성공, 그리고 빈 상태까지', '학습 노트 목록을 불러오고 제목으로 검색합니다. 응답을 잠시 붙잡아 로딩 화면도 확인합니다.', '로딩·성공·빈 상태 표현, useEffect와 데이터 요청, 상태의 위치');
  await r.goto('/lessons', heading('8개 레슨으로 배우는 React'));
  r.network.hold();
  await r.press({ click: nav('학습 노트'), look: [[nav('학습 노트'), 'NavLink']], cap: '학습 노트로 이동합니다', why: '이번 페이지는 서버에서 데이터를 받아야 합니다.' });
  await r.see({ op: '요청', until: css('main [role=status]'), look: [[css('main [role=status]'), 'loading']], cap: '화면이 먼저 그려지고, 그다음 요청이 나갑니다', why: 'useEffect는 첫 렌더링이 끝난 뒤 실행됩니다. 응답을 기다리는 동안 AsyncBoundary가 스켈레톤을 보여 줍니다.' });
  r.network.release();
  await r.see({ op: '렌더링', until: text('3개의 노트'), look: [[css('main article'), 'NoteCard']], cap: '응답이 오면 success로 바뀌고 카드가 나옵니다', why: '표에는 노트가 4개지만 화면에는 3개입니다. 비공개 노트는 RLS가 걸러서 응답에 들어 있지 않습니다.' });

  await r.press({ click: search, act: (p) => search(p).pressSequentially('state', { delay: 40 }), look: [[search, '5글자 입력']], cap: '검색창에 state를 입력합니다', why: '글자마다 search state와 주소의 q가 바뀝니다. 검색어를 주소에 두어서 새로고침해도 같은 화면이 나옵니다.' });
  await r.see({ op: '요청', until: text('1개의 노트'), look: [[css('main article'), '검색 결과']], cap: '다섯 글자를 쳤지만 요청은 한 번입니다', why: 'useDebounce가 입력이 멈추고 300ms 뒤에야 debouncedSearch를 바꿉니다. 이 값이 useNotes의 의존성입니다.' });

  await r.press({ click: search, act: (p) => search(p).fill('없는 제목'), look: [[search, '검색어 변경']], cap: '결과가 없을 검색어로 바꿉니다', why: '요청은 성공하지만 0건인 경우입니다.' });
  await r.see({ op: '렌더링', until: text('조건에 맞는 노트가 없습니다'), look: [[text('조건에 맞는 노트가 없습니다'), 'EmptyState']], cap: '빈 화면 대신 안내가 나옵니다', why: 'status는 success이고 데이터만 0건입니다. 페이지가 isEmpty를 넘기면 AsyncBoundary가 EmptyState를 고릅니다.' });
}

async function loginGuard(r) {
  r.chapter('a3', '로그인', '로그인이 필요한 페이지는 돌아올 주소를 기억한다', '비로그인 상태로 내 진도에 들어가면 로그인 페이지로 갔다가, 로그인한 뒤 원래 가려던 곳으로 돌아옵니다.', '보너스: 전역 상태, 인증과 보호 라우트');
  await r.goto('/notes', text('3개의 노트'));
  await r.press({ click: nav('내 진도'), look: [[nav('내 진도'), '/profile']], cap: '로그인하지 않고 내 진도를 누릅니다', why: '/profile은 ProtectedRoute 아래에 있는 라우트입니다.' });
  await r.see({ op: '라우트', until: css('#google-stub'), look: [[css('main h1'), 'LoginPage']], cap: '로그인 페이지로 바뀝니다', why: 'user가 없으면 ProtectedRoute가 /login으로 보냅니다. 원래 주소 /profile은 location.state.from에 담아 둡니다.' });

  r.network.hold();
  await r.press({ click: css('#google-stub'), look: [[css('#google-stub'), 'ID 토큰 받기']], cap: 'Google 계정으로 로그인합니다', why: '기록용으로 Google 버튼은 대역을 썼습니다. 토큰을 받은 다음부터는 앱의 실제 코드가 실행됩니다.' });
  await r.see({ op: '요청', until: text('Google 계정 확인 완료. 로그인 중…'), look: [[text('Google 계정 확인 완료. 로그인 중…'), 'exchanging']], cap: 'ID 토큰을 Supabase 세션으로 바꿉니다', why: '버튼 컴포넌트의 status가 exchanging이 되고, 기다리는 동안 안내 문구가 나옵니다.' });
  r.network.release();
  await r.see({ op: '렌더링', until: text('아직 푼 퀴즈가 없습니다'), look: [[css('main h2'), '김하늘'], [css('#primary-nav a[href="/profile"]:has(span)'), '같은 user']], cap: '세션이 생기자 원래 가려던 내 진도로 돌아옵니다', why: 'AuthContext의 session이 바뀌면 LoginPage의 useEffect가 from으로 이동시킵니다. 헤더와 프로필은 같은 Context를 읽습니다.' });
}

async function createNote(r) {
  r.chapter('a4', '등록', '폼 검증부터 저장까지', '빈 폼을 저장해 검증을 확인한 뒤, 내용을 채워 실제로 등록합니다.', 'CRUD 중 등록, 폼 검증, 제출 중 상태, 이벤트 → 상태 → 렌더링');
  await r.goto('/notes', button('+ 새 노트'));
  await r.press({ click: button('+ 새 노트'), look: [[button('+ 새 노트'), '클릭']], cap: '새 노트를 누릅니다', why: '이동하면서 현재 화면의 위치를 backgroundLocation으로 함께 넘깁니다.' });
  await r.see({ op: '라우트', until: css('dialog[open]'), look: [[css('dialog h2'), '팝업']], cap: '주소는 /notes/new인데 목록 위에 팝업으로 뜹니다', why: 'backgroundLocation이 있으면 목록 라우트와 팝업 라우트를 함께 그립니다. 주소를 직접 치고 들어오면 전체 페이지로 나옵니다.' });

  await r.press({ click: button('저장'), look: [[button('저장'), 'submit']], cap: '빈 채로 저장을 누릅니다', why: '필수 항목 검증을 확인합니다.' });
  await r.see({ op: '상태', until: text('제목을 입력해 주세요.'), scrollTo: title, look: [[text('제목을 입력해 주세요.'), 'errors.title'], [text('내용을 입력해 주세요.'), 'errors.content']], cap: '필드마다 이유가 나오고 요청은 나가지 않습니다', why: 'submit이 모든 필드를 touched로 바꾸면 숨어 있던 에러가 보입니다. 검증 규칙은 순수 함수 validateNote에 있습니다.' });

  await r.press({
    click: title, look: [[title, '제목과 내용']], cap: '제목과 내용을 입력합니다', why: '입력창의 값은 useNoteForm의 values가 정합니다. 입력할 때마다 onChange가 values를 새 객체로 바꿉니다.',
    act: async (p) => { await title(p).fill(NOTE_TITLE); await content(p).fill(NOTE_BODY); },
  });
  await r.see({ op: '렌더링', until: (p) => p.getByLabel('미리보기').getByText(NOTE_TITLE), look: [[(p) => p.getByLabel('미리보기'), '같은 values']], cap: '미리보기가 바로 따라오고 에러가 사라집니다', why: '입력창과 미리보기는 같은 values를 읽습니다. 에러도 values에서 다시 계산한 값이라 따로 지울 필요가 없습니다.' });

  r.network.hold();
  await r.press({ click: button('저장'), look: [[button('저장'), 'submit']], cap: '저장을 누릅니다', why: '이번에는 검증을 통과합니다.' });
  await r.see({ op: '요청', until: button('저장 중…', false), scrollTo: button('저장 중…', false), look: [[button('저장 중…', false), 'loading']], cap: 'submitStatus가 loading이 되고 등록 요청이 나갑니다', why: '응답이 올 때까지 버튼과 입력창을 잠가서 두 번 저장되지 않게 합니다.' });
  r.network.release();
  await r.see({ op: '렌더링', until: (p) => p.locator('main h1').filter({ hasText: NOTE_TITLE }), look: [[css('main h1'), 'NoteDetailPage'], [toast('노트를 저장했습니다.'), 'Toast']], cap: '행이 하나 생기고 상세 화면으로 이동합니다', why: '201 응답에 담긴 id로 이동하면 useNote가 새 노트를 다시 조회합니다. 알림은 ToastContext의 toasts가 바뀌어 나타납니다.' });
}

async function updateNote(r) {
  r.chapter('a5', '수정', '같은 폼을 기존 값으로 채운다', '방금 만든 노트에 한 문단을 더합니다. 등록과 수정이 NoteForm 하나를 함께 씁니다.', 'CRUD 중 수정, 컴포넌트 재사용, 권한 없는 수정 막기');
  r.network.hold();
  await r.press({ click: button('수정'), look: [[button('수정'), '클릭']], cap: '수정을 누릅니다', why: '이 버튼은 note.user_id가 내 id와 같을 때만 그려집니다.' });
  await r.see({ op: '요청', until: css('main [role=status]'), look: [[css('main [role=status]'), 'loading']], cap: '수정할 노트를 먼저 불러옵니다', why: '상세 화면과 같은 useNote(id) 훅을 씁니다.' });
  r.network.release();
  await r.see({ op: '렌더링', until: button('수정 저장'), look: [[title, 'initialValues']], cap: '기존 값이 채워진 폼이 나옵니다', why: '등록과 같은 NoteForm입니다. initialValues와 submitLabel, onSubmit만 다르게 넘깁니다.' });
  await r.press({ click: button('수정 저장'), act: async (p) => { await content(p).fill(NOTE_BODY + NOTE_ADDED); await button('수정 저장')(p).click(); }, look: [[content, '문단 추가'], [button('수정 저장'), 'submit']], cap: '내용에 한 문단을 더하고 저장합니다', why: '검증과 제출 흐름은 등록과 똑같습니다.' });
  await r.see({ op: '렌더링', until: text('(수정됨'), look: [[text('(수정됨'), 'updated_at'], [toast('노트를 수정했습니다.'), 'Toast']], cap: '수정한 뒤 서버의 값을 다시 읽어 보여 줍니다', why: 'PATCH 다음에 GET이 이어집니다. 화면에서 값을 고쳐 쓰지 않고 서버에 저장된 내용을 기준으로 삼습니다.' });

  await r.press({ click: css('main h1'), act: (p) => r.goto('/notes/b0000000-0000-4000-8000-000000000003/edit', () => p.getByRole('heading', { name: '권한이 없습니다' })), look: [[css('main h1'), '내 노트']], cap: '이번에는 다른 사람 노트의 수정 주소로 직접 들어갑니다', why: '버튼이 없어도 주소를 치면 들어올 수 있습니다.' });
  await r.see({ op: '렌더링', until: heading('권한이 없습니다'), look: [[css('main [role=alert]'), 'ErrorState']], cap: '폼 대신 권한 안내가 나옵니다', why: '화면의 안내는 편의 장치입니다. 요청을 직접 보내도 DB의 RLS 정책이 본인 노트만 고치게 막습니다.' });
}

async function deleteNote(r) {
  r.chapter('a6', '삭제', '한 번 더 묻고 지운다', '삭제 버튼을 누르면 확인을 받고, 지운 뒤 목록으로 돌아갑니다.', 'CRUD 중 삭제, 라우팅 → 컴포넌트 → 상태 → 이벤트 → 렌더링의 연결');
  await r.goto('/notes', link(NOTE_TITLE));
  await r.press({ click: link(NOTE_TITLE), look: [[link(NOTE_TITLE), '/notes/:id']], cap: '목록에서 노트를 엽니다', why: '카드의 링크가 노트 id를 주소에 담습니다.' });
  await r.see({ op: '렌더링', until: button('삭제'), look: [[css('main h1'), 'useParams의 id']], cap: '주소의 id로 노트를 불러옵니다', why: 'id가 바뀌면 fetcher가 새로 만들어지고 useEffect가 다시 요청합니다.' });
  await r.press({ click: button('삭제'), look: [[button('삭제'), '클릭']], cap: '삭제를 누릅니다', why: '아직 요청하지 않습니다.' });
  await r.see({ op: '상태', until: button('삭제 확인'), look: [[css('[role=alertdialog]'), 'isConfirming']], cap: 'isConfirming이 true가 되어 확인 문구가 나옵니다', why: '이 값은 상세 페이지에서만 쓰므로 전역이 아니라 지역 state에 둡니다.' });
  r.network.hold();
  await r.press({ click: button('삭제 확인'), look: [[button('삭제 확인'), '클릭']], cap: '삭제 확인을 누릅니다', why: '이제 DELETE 요청을 보냅니다.' });
  await r.see({ op: '요청', until: css('[role=alertdialog] button[disabled]'), look: [[css('[role=alertdialog]'), 'isDeleting']], cap: '응답을 기다리는 동안 두 버튼이 잠깁니다', why: 'isDeleting state가 true인 동안입니다.' });
  r.network.release();
  await r.see({ op: '렌더링', until: text('3개의 노트'), look: [[text('3개의 노트'), '다시 조회'], [toast('노트를 삭제했습니다.'), 'Toast']], cap: '행이 사라지고 목록을 새로 받아 옵니다', why: 'navigate로 목록 페이지가 다시 마운트되면서 useNotes가 최신 목록을 요청합니다.' });
}

async function failure(r) {
  r.chapter('a7', '실패·재시도', '네트워크가 끊겨도 빈 화면이 되지 않는다', '네트워크를 끊은 채 목록에 들어갔다가, 다시 연결하고 재시도합니다.', '에러 상태 표현, 사용자가 다시 시도할 방법');
  await r.goto('/lessons', heading('8개 레슨으로 배우는 React'));
  await r.press({ click: nav('학습 노트'), act: async (p) => { r.network.disconnect(); await nav('학습 노트')(p).click(); }, look: [[nav('학습 노트'), '연결 끊김']], cap: '네트워크가 끊긴 상태로 학습 노트에 들어갑니다', why: '기록기가 요청을 모두 끊어서 만든 상황입니다.' });
  await r.see({ op: '렌더링', until: heading('요청에 실패했습니다'), look: [[css('main [role=alert]'), 'ErrorState']], cap: '실패 이유와 다시 시도 버튼이 나옵니다', why: 'Supabase 클라이언트가 조회를 몇 번 더 시도하고도 안 되면 useAsync가 status를 error로 바꿉니다. 영어 오류는 toUserMessage가 읽을 수 있는 문장으로 옮깁니다.' });
  r.network.reconnect();
  await r.press({ click: button('다시 시도'), look: [[button('다시 시도'), 'refetch']], cap: '연결된 뒤 다시 시도를 누릅니다', why: 'refetch는 tick state를 1 올리기만 합니다.' });
  await r.see({ op: '렌더링', until: text('3개의 노트'), look: [[css('main article'), 'success']], cap: 'tick이 바뀌어 useEffect가 다시 실행되고 목록이 나옵니다', why: 'error → loading → success. 화면은 status만 보고 정해집니다.' });
}

async function quizAndProgress(r) {
  const choice = (label) => (p) => p.locator('label').filter({ hasText: label });
  const answers = ['props를 받아 JSX를 돌려주는 함수', 'UI 컴포넌트를 데이터 출처와 무관하게 재사용하기 위해', '한 번만 쓰이는 3줄짜리 문단', '정상 동작한다'];
  r.chapter('a8', '퀴즈·진도', '답을 고르면 점수와 진도가 쌓인다', '연습 문제를 풀고 레슨을 완료로 표시합니다. 진도만 응답을 기다리지 않고 먼저 바꿉니다.', '상태에 따라 바뀌는 화면, 낙관적 업데이트, 로그인 사용자 데이터 저장');
  await r.goto('/lessons/components', heading('연습 문제'));
  await r.press({ click: choice(answers[0]), act: async (p) => { for (const answer of answers) await choice(answer)(p).click(); }, look: [[choice(answers[0]), '보기 선택']], cap: '네 문제의 답을 차례로 고릅니다', why: '답안은 Quiz 안에서만 쓰므로 Quiz의 지역 state입니다.' });
  await r.see({ op: '상태', until: text('4 / 4 답함'), scrollTo: button('채점하기'), look: [[button('채점하기'), 'isComplete']], cap: '모두 답하자 채점 버튼이 켜집니다', why: '버튼의 활성 여부는 따로 저장하지 않고 answers에서 계산합니다.' });
  await r.press({ click: button('채점하기'), look: [[button('채점하기'), '클릭']], cap: '채점합니다', why: 'Quiz는 점수만 계산하고, 저장은 부모가 넘긴 onSubmit에 맡깁니다.' });
  await r.see({ op: '렌더링', until: text('점수가 저장되었습니다.'), scrollTo: text('점수가 저장되었습니다.'), look: [[text('점수가 저장되었습니다.'), '3 / 4']], cap: '정답과 해설이 나오고 점수가 저장됩니다', why: 'isGraded가 true가 되면 보기의 색과 해설이 바뀝니다. 점수는 quiz_attempts에 한 행으로 남습니다.' });

  r.network.hold();
  await r.press({ click: button('이 레슨 완료로 표시'), look: [[button('이 레슨 완료로 표시'), 'toggle']], cap: '이 레슨을 완료로 표시합니다', why: '진도는 바로 반응하는 것이 중요해서 다르게 처리합니다.' });
  await r.see({ op: '상태', until: css('main header :text-is("완료")'), scrollTo: css('main h1'), look: [[css('main header :text-is("완료")'), '응답 전']], cap: '아직 응답이 없는데 완료 표시가 먼저 붙습니다', why: 'optimistic state를 먼저 바꾸는 낙관적 업데이트입니다. 요청이 실패하면 이전 값으로 되돌립니다.' });
  r.network.release();
  await r.see({ op: '렌더링', until: toast('레슨 1 완료'), look: [[toast('레슨 1 완료'), '201 응답']], cap: '저장이 끝나면 서버의 진도를 다시 읽습니다', why: '먼저 바꾼 화면과 서버의 값이 같아집니다.' });

  await r.press({ click: nav('내 진도'), look: [[nav('내 진도'), '/profile']], cap: '내 진도에서 결과를 확인합니다', why: '이번에는 로그인되어 있어서 ProtectedRoute를 통과합니다.' });
  await r.see({ op: '렌더링', until: text('3 / 4'), look: [[css('main dl'), '1 / 8 레슨']], cap: '완료한 레슨과 퀴즈 점수, 내 노트가 한 화면에 모입니다', why: '진도·퀴즈·노트 훅 세 개가 각자 요청하고 각자의 상태를 가집니다. 하나가 늦어도 나머지는 먼저 나옵니다.' });
}
