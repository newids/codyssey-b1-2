/**
 * 기록용 가짜 Supabase. 앱이 실제로 보내는 PostgREST/Auth 요청을 메모리 표로 처리한다.
 * 운영 DB에는 아무것도 보내지 않는다. 권한 규칙은 supabase/migrations 의 RLS 정책을 그대로 옮겼다.
 */
const PARAMS_NOT_FILTERS = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns']);
const KEYS = { notes: ['id'], lesson_progress: ['user_id', 'lesson_slug'], quiz_attempts: ['id'] };
/** PostgREST는 RLS 위반을 비로그인이면 401, 로그인 상태면 403으로 알린다 */
const DENIED = (table, uid) => ({ status: uid ? 403 : 401, body: { code: '42501', message: `new row violates row-level security policy for table "${table}"` } });
const NO_ROWS = { status: 406, body: { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: 'The result contains 0 rows' } };

const canRead = (table, row, uid) => row.user_id === uid || (table === 'notes' && row.is_public);

function toPredicate(column, expression) {
  const dot = expression.indexOf('.');
  const operator = expression.slice(0, dot);
  const operand = expression.slice(dot + 1);
  if (operator === 'eq') return (row) => String(row[column]) === operand;
  if (operator === 'ilike') {
    const needle = operand.replaceAll('%', '').toLowerCase();
    return (row) => String(row[column]).toLowerCase().includes(needle);
  }
  throw new Error(`가짜 백엔드가 모르는 필터: ${column}=${expression}`);
}

const parseFilters = (params) =>
  [...params].filter(([name]) => !PARAMS_NOT_FILTERS.has(name)).map(([name, value]) => toPredicate(name, value));

function sortRows(rows, order) {
  if (!order) return rows;
  const [column, direction] = order.split('.');
  const sign = direction === 'desc' ? -1 : 1;
  return [...rows].sort((a, b) => sign * String(a[column]).localeCompare(String(b[column])));
}

export function createBackend({ users, tables, now }) {
  let db = structuredClone(tables);
  let serial = 0;
  const nextId = () => `d0000000-0000-4000-8000-${String(++serial).padStart(12, '0')}`;

  const present = (table, row, select) => {
    if (table !== 'notes' || !select?.includes('author:profiles')) return row;
    const { name = null } = users.find((u) => u.id === row.user_id) ?? {};
    return { ...row, author: { display_name: name, avatar_url: null } };
  };

  const reply = (table, rows, { status, single, select }) => {
    const shown = rows.map((row) => present(table, row, select));
    if (!single) return { status, body: shown };
    return shown.length === 1 ? { status, body: shown[0] } : NO_ROWS;
  };

  const insert = (table, input, uid, options) => {
    if (!uid || input.user_id !== uid) return DENIED(table, uid);
    const at = now();
    const defaults = {
      notes: { id: nextId(), created_at: at, updated_at: at },
      quiz_attempts: { id: nextId(), created_at: at },
      lesson_progress: { completed_at: at },
    }[table];
    const row = { ...defaults, ...input };
    const isSame = (other) => KEYS[table].every((key) => other[key] === row[key]);
    db = { ...db, [table]: [...db[table].filter((other) => !isSame(other)), row] };
    return reply(table, [row], { ...options, status: 201 });
  };

  const rest = ({ method, table, params, body, uid, single }) => {
    if (!db[table]) return { status: 404, body: { message: `relation "${table}" does not exist` } };
    const options = { single, select: params.get('select') };
    if (method === 'POST') return insert(table, body, uid, options);

    const filters = parseFilters(params);
    const matches = (row) => filters.every((test) => test(row));
    if (method === 'GET') {
      const rows = db[table].filter((row) => canRead(table, row, uid) && matches(row));
      return reply(table, sortRows(rows, params.get('order')), { ...options, status: 200 });
    }
    /* RLS: 남의 행은 오류가 아니라 "대상 0행"이 된다 */
    const isTarget = (row) => Boolean(uid) && row.user_id === uid && matches(row);
    if (method === 'PATCH') {
      const updated = db[table].filter(isTarget).map((row) => ({ ...row, ...body }));
      if (updated.some((row) => row.user_id !== uid)) return DENIED(table, uid);
      db = { ...db, [table]: db[table].map((row) => (isTarget(row) ? { ...row, ...body } : row)) };
      return reply(table, updated, { ...options, status: 200 });
    }
    if (method === 'DELETE') {
      db = { ...db, [table]: db[table].filter((row) => !isTarget(row)) };
      return { status: 204, body: null };
    }
    throw new Error(`가짜 백엔드가 모르는 메서드: ${method}`);
  };

  return { rest, snapshot: () => structuredClone(db) };
}

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

/** Supabase Auth가 돌려주는 세션 모양. 서명은 가짜다. */
export function createSession(user, seconds) {
  const lifetime = 24 * 3600;
  const expiresAt = seconds + lifetime;
  const claims = { sub: user.id, role: 'authenticated', exp: expiresAt };
  return {
    access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.${encode('demo')}`,
    refresh_token: 'demo-refresh',
    token_type: 'bearer',
    expires_in: lifetime,
    expires_at: expiresAt,
    user: { id: user.id, aud: 'authenticated', role: 'authenticated', email: user.email, user_metadata: { full_name: user.name }, app_metadata: { provider: 'google' } },
  };
}

export function userIdFrom(authorization) {
  const payload = authorization?.replace('Bearer ', '').split('.')[1];
  if (!payload) return null;
  return JSON.parse(Buffer.from(payload, 'base64url').toString()).sub ?? null;
}
