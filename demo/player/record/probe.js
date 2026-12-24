/**
 * 앱보다 먼저 실행되어 React 커밋을 엿듣는다(React DevTools와 같은 연결점).
 * 커밋마다 어떤 컴포넌트가 다시 그려졌고 어떤 state가 바뀌었는지 window.__probe 에 쌓는다.
 */
(({ components, labels }) => {
  const HOOKLESS = new Set(['useContext', 'useDebugValue', 'use']);
  const PERFORMED_WORK = 1;
  const known = new Set(components);
  const log = { renders: [], changes: [], problems: [] };
  let previous = {};
  let root = null;

  const nameOf = (fiber) => {
    const type = fiber.type?.type ?? fiber.type;
    if (typeof type !== 'function') return '';
    const name = type.displayName || type.name;
    /* esbuild는 memo(function NoteCard…)의 안쪽 이름을 NoteCard2로 바꾼다 */
    const original = name.replace(/\d+$/, '');
    return known.has(original) ? original : name;
  };
  const cut = (text, max = 34) => (text.length > max ? `${text.slice(0, max)}…` : text);
  const show = (value) => {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'string') return value.length > 34 ? `'${cut(value.replace(/\s+/g, ' '), 28)}' ${value.length}자` : `'${value}'`;
    if (value instanceof Set) return `{${[...value].join(', ')}}`;
    if (Array.isArray(value)) return `[${value.length}개]`;
    if (typeof value !== 'object') return String(value);
    if (value.user) return `${value.user.user_metadata.full_name}의 세션`;
    if (value.message) return cut(String(value.message));
    if (value.title) return `노트 '${cut(value.title, 24)}'`;
    return cut(JSON.stringify(value).replaceAll('"', ''));
  };

  function readState(fiber, name) {
    const names = labels[name] ?? [];
    const out = {};
    let hook = fiber.memoizedState;
    let index = 0;
    for (const type of fiber._debugHookTypes ?? []) {
      if (HOOKLESS.has(type)) continue;
      if (type === 'useState') {
        const label = names[index++];
        if (label === 'values') Object.entries(hook.memoizedState).forEach(([key, value]) => (out[`${name}.values.${key}`] = show(value)));
        else if (label) out[`${name}.${label}`] = show(hook.memoizedState);
      }
      hook = hook.next;
    }
    if (index !== names.length) log.problems.push(`${name}: useState ${index}개, 이름표 ${names.length}개`);
    return out;
  }

  function visitAll(fiber, visit) {
    for (let node = fiber; node; node = node.sibling) {
      visit(node);
      visitAll(node.child, visit);
    }
  }
  const markRendered = (fiber) => {
    const name = nameOf(fiber);
    if (known.has(name) && fiber.flags & PERFORMED_WORK) log.renders.push(name);
  };
  /* 자식 포인터가 이전 트리와 같으면 그 아래는 이번 커밋에서 건너뛴 것이다 */
  function visitRendered(next, before) {
    markRendered(next);
    if (before && next.child === before.child) return;
    for (let child = next.child; child; child = child.sibling) visitRendered(child, child.alternate);
  }

  function onCommit(_id, fiberRoot) {
    root = fiberRoot;
    visitRendered(fiberRoot.current, fiberRoot.current.alternate);
    const state = {};
    visitAll(fiberRoot.current, (fiber) => {
      const name = nameOf(fiber);
      if (known.has(name) && fiber._debugHookTypes?.includes('useState')) Object.assign(state, readState(fiber, name));
    });
    Object.entries(state).forEach(([key, value]) => {
      if (key in previous && previous[key] !== value) log.changes.push([key, previous[key], value]);
    });
    previous = state;
  }

  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    renderers: new Map(), supportsFiber: true, checkDCE() {}, inject: () => { takeOverToastTimers(); return 1; },
    onScheduleFiberRoot() {}, onCommitFiberRoot: onCommit, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {},
  };

  function routes() {
    const found = [];
    if (root) visitAll(root.current, (fiber) => {
      const match = nameOf(fiber) === 'RenderedRoute' && fiber.memoizedProps.match;
      if (match && match.route.path) found.push({ path: match.route.path, page: match.route.element.type.name, params: { ...match.params } });
    });
    return found;
  }

  /*
   * 알림이 사라지는 시점을 기록기가 정한다. 안 그러면 만들 때마다 기록이 달라진다.
   * Playwright 시계가 setTimeout을 바꾼 다음이어야 해서 react-dom이 로드될 때 감싼다.
   */
  const TOAST_MS = 3200;
  let toastTimers = [];
  function takeOverToastTimers() {
    const realTimeout = window.setTimeout.bind(window);
    window.setTimeout = (run, ms, ...rest) => {
      if (ms !== TOAST_MS) return realTimeout(run, ms, ...rest);
      toastTimers.push(run);
      return 0;
    };
  }

  window.__probe = {
    drain: () => ({ renders: log.renders.splice(0), changes: log.changes.splice(0), problems: log.problems.splice(0), routes: routes() }),
    dismissToasts: () => { toastTimers.forEach((run) => run()); toastTimers = []; },
  };
})
