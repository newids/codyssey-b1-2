/** 앱을 가짜 백엔드에 연결해 띄우고, Playwright 페이지 하나를 준비한다. */
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { createSession, userIdFrom } from './backend.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '../../..');
export const VIEWPORT = { width: 1080, height: 760 };
const PORT = 5199;
export const ORIGIN = `http://localhost:${PORT}`;
const FONT_HOSTS = new Set(['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com']);

const ASYNC = (prefix) => ['status', 'data', 'error', 'tick'].map((key) => `${prefix}.${key}`);
const PROGRESS = [...ASYNC('progress'), 'progress.optimistic', 'progress.pendingSlug'];
/** useState 선언 순서대로 붙인 이름. 소스와 개수가 어긋나면 기록이 실패한다. */
const STATE_LABELS = {
  ThemeProvider: ['theme'],
  ToastProvider: ['toasts'],
  AuthProvider: ['session', 'isReady'],
  Header: ['isMenuOpen', 'isSigningOut'],
  FlowDemo: ['count', 'litStage'],
  LoginPage: ['mode', 'email', 'emailTouched', 'isEmailSent', 'error'],
  GoogleSignInButton: ['status', 'isFallbackBusy'],
  LessonListPage: [...PROGRESS, ...ASYNC('quiz'), 'level'],
  LessonDetailPage: [...PROGRESS, ...ASYNC('quiz'), ...ASYNC('notes')],
  ProfilePage: [...PROGRESS, ...ASYNC('quiz'), ...ASYNC('notes')],
  NoteListPage: ['search', 'debouncedSearch', ...ASYNC('notes')],
  NoteDetailPage: [...ASYNC('note'), 'isConfirming', 'isDeleting'],
  NoteEditPage: ASYNC('note'),
  NoteForm: ['values', 'touched', 'submitStatus', 'submitError'],
  Quiz: ['answers', 'isGraded', 'isSaving', 'saveError'],
};

/** Google 로그인 스크립트의 대역. 누르면 정해진 토큰을 앱의 callback에 넘긴다. */
const GOOGLE_STUB = `(() => { let options; window.google = { accounts: { id: {
  initialize: (o) => { options = o; },
  renderButton: (slot) => { slot.innerHTML = '<button type="button" id="google-stub" style="width:100%;height:44px;border-radius:22px;border:1px solid #747775;background:#fff;color:#1f1f1f;font:500 15px Pretendard,sans-serif;cursor:pointer">Google 계정으로 계속하기</button>';
    slot.firstChild.onclick = () => options.callback({ credential: 'demo-id-token' }); } } } }; })()`;

function componentNames() {
  const files = readdirSync(path.join(ROOT, 'src'), { recursive: true }).filter((file) => file.endsWith('.tsx') && !file.includes('__tests__'));
  return files.flatMap((file) =>
    [...readFileSync(path.join(ROOT, 'src', file), 'utf8').matchAll(/^(?:export )?(?:default )?(?:function|const) ([A-Z][a-z]\w*)(?: = (?:memo|forwardRef))?[\s(<{]/gm)].map((m) => m[1]),
  );
}

async function startServer() {
  Object.assign(process.env, { VITE_SUPABASE_URL: ORIGIN, VITE_SUPABASE_ANON_KEY: 'demo-anon-key', VITE_GOOGLE_CLIENT_ID: 'demo-client' });
  const server = await createServer({
    root: ROOT,
    logLevel: 'error',
    server: { port: PORT, strictPort: true, hmr: false },
    /* StrictMode는 개발 모드에서 effect를 두 번 돌린다. 배포본처럼 요청이 한 번만 나가게 뺀다. */
    plugins: [{ name: 'without-strict-mode', enforce: 'pre', transform: (code, id) => (id.endsWith('/src/main.tsx') ? code.replace(/<\/?StrictMode>/g, (tag) => tag.replace('StrictMode', '')) : null) }],
  });
  await server.listen();
  return server;
}

/** 네트워크를 가로챈다. gate로 응답을 붙잡아 두면 로딩 화면을 찍을 수 있다. */
function createNetwork({ backend, user, clock }) {
  const requests = [];
  let gate = null;
  let isOffline = false;

  const respond = (request, url) => {
    const uid = userIdFrom(request.headers().authorization);
    if (url.pathname === '/auth/v1/token') return { status: 200, body: createSession(user, Math.floor(clock().getTime() / 1000)) };
    if (url.pathname === '/auth/v1/logout') return { status: 204, body: null };
    if (!url.pathname.startsWith('/rest/v1/')) throw new Error(`가짜 백엔드가 모르는 주소: ${url.pathname}`);
    return backend.rest({
      method: request.method(), table: url.pathname.split('/').pop(), params: url.searchParams, body: request.postDataJSON(), uid,
      single: request.headers().accept?.includes('vnd.pgrst.object') ?? false,
    });
  };

  const handleApi = async (route, url) => {
    const request = route.request();
    const entry = { method: request.method(), url: url.pathname + url.search, status: null, isNew: true };
    requests.push(entry);
    const isFailing = isOffline;
    await gate?.promise;
    entry.isNew = true;
    if (isFailing) {
      entry.status = 'failed';
      return route.abort('failed');
    }
    const { status, body } = respond(request, url);
    entry.status = status;
    return route.fulfill({ status, contentType: 'application/json', body: body === null ? '' : JSON.stringify(body) });
  };

  return {
    requests,
    hold() { let open; const promise = new Promise((resolve) => { open = resolve; }); gate = { promise, open }; },
    release() { gate?.open(); gate = null; },
    disconnect() { isOffline = true; },
    reconnect() { isOffline = false; },
    handle(route) {
      const url = new URL(route.request().url());
      if (url.origin === ORIGIN) return /^\/(rest|auth)\/v1\//.test(url.pathname) ? handleApi(route, url) : route.continue();
      if (url.hostname === 'accounts.google.com') return route.fulfill({ contentType: 'text/javascript', body: GOOGLE_STUB });
      return FONT_HOSTS.has(url.hostname) ? route.continue() : route.abort();
    },
  };
}

export async function openApp({ backend, user, clock }) {
  const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright-core');
  const server = await startServer();
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1.5, reducedMotion: 'reduce', colorScheme: 'light', locale: 'ko-KR', timezoneId: 'Asia/Seoul' });
  const network = createNetwork({ backend, user, clock });
  const errors = [];
  await context.route('**/*', (route) => network.handle(route).catch((error) => errors.push(error.message)));
  const settings = JSON.stringify({ components: componentNames(), labels: STATE_LABELS });
  await context.addInitScript(`(${readFileSync(path.join(HERE, 'probe.js'), 'utf8').replace(/^\/\*\*[\s\S]*?\*\//, '').trim()})(${settings})`);
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  page.on('pageerror', (error) => errors.push(error.message));
  const close = async () => { await browser.close(); await server.close(); };
  return { page, context, network, errors, close };
}
