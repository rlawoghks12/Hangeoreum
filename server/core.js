// Cloudflare용 서버 공통 코드: 응답, 쿠키, DB(D1), 로그인 세션, 관리자 코드, 호출 제한
// - 비밀번호를 받지 않아요. 로그인은 구글이 확인하고, 우리는 구글이 알려 준 계정 번호와 이메일만 저장해요.
// - 세션 값은 HttpOnly 쿠키에만 있고, DB에는 그 해시만 저장해요 (DB가 새도 세션을 훔칠 수 없게).
export class HttpError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
export const fail = (status, code) => { throw new HttpError(status, code); };
export const now = () => Date.now();

export function json(data, status = 200, cookies = []) {
  const h = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  cookies.forEach(c => h.append('set-cookie', c));
  return new Response(JSON.stringify(data), { status, headers: h });
}
export function redirect(to, cookies = []) {
  const h = new Headers({ location: to, 'cache-control': 'no-store' });
  cookies.forEach(c => h.append('set-cookie', c));
  return new Response(null, { status: 302, headers: h });
}
// 다른 사이트가 몰래 요청을 보내는 것(CSRF)을 막아요
export function sameOrigin(req) { if (req.headers.get('origin') !== new URL(req.url).origin) fail(403, 'bad_origin'); }
export async function body(req, max = 20_000) {
  if (!/^application\/json/i.test(req.headers.get('content-type') || '')) fail(415, 'bad_type');
  const t = await req.text();
  if (t.length > max) fail(413, 'too_big');
  try { const v = JSON.parse(t); if (v && typeof v === 'object' && !Array.isArray(v)) return v; } catch { /* 아래에서 처리 */ }
  return fail(400, 'bad_request');
}
export const ipOf = req => req.headers.get('cf-connecting-ip') || 'local';

/* ----- 암호 도구 ----- */
const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
export const sha = async v => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
export const rand = (n = 32) => hex(crypto.getRandomValues(new Uint8Array(n)));
// 글자 수와 상관없이 같은 시간이 걸리게 비교해요
export async function same(a, b) { const [x, y] = await Promise.all([sha('cmp:' + a), sha('cmp:' + b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x.charCodeAt(i) ^ y.charCodeAt(i); return d === 0; }

/* ----- DB: 표가 없으면 처음 한 번 만들어요 ----- */
const SCHEMA = [
  'CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT NOT NULL, created INTEGER NOT NULL, consent TEXT)',
  'CREATE TABLE IF NOT EXISTS sessions (h TEXT PRIMARY KEY, uid TEXT NOT NULL, exp INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS sessions_uid ON sessions (uid)',
  'CREATE TABLE IF NOT EXISTS states (uid TEXT PRIMARY KEY, data TEXT NOT NULL, ver INTEGER NOT NULL, at INTEGER NOT NULL, unit TEXT, entry INTEGER, roadmaps INTEGER, tracks TEXT, cr INTEGER, pt INTEGER)',
  'CREATE TABLE IF NOT EXISTS shares (id TEXT PRIMARY KEY, owner TEXT NOT NULL, official INTEGER NOT NULL, updated INTEGER NOT NULL, entry INTEGER, type TEXT, career TEXT, org TEXT, data TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, imports INTEGER NOT NULL DEFAULT 0)',
  'CREATE INDEX IF NOT EXISTS shares_owner ON shares (owner)',
  'CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT, n INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)',
];
let ready = null;
export function db(env) {
  if (!env.DB) fail(503, 'no_db');
  ready ||= env.DB.batch(SCHEMA.map(s => env.DB.prepare(s))).catch(e => { ready = null; throw e; });
  return ready.then(() => env.DB);
}
export const one = async (env, sql, ...a) => (await db(env)).prepare(sql).bind(...a).first();
export const all = async (env, sql, ...a) => ((await (await db(env)).prepare(sql).bind(...a).all()).results) || [];
export const run = async (env, sql, ...a) => ((await (await db(env)).prepare(sql).bind(...a).run()).meta || {}).changes || 0;
export const kvGet = async (env, k) => { const r = await one(env, 'SELECT v FROM kv WHERE k = ?', k); return r ? JSON.parse(r.v) : null; };
export const kvSet = (env, k, v) => run(env, 'INSERT INTO kv (k, v, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET v = ?2, at = ?3', k, JSON.stringify(v), now());
export const kvDel = (env, k) => run(env, 'DELETE FROM kv WHERE k = ?', k);

/* ----- 쿠키 ----- */
export function cookie(req, name) {
  const m = (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(name + '='));
  return m ? m.slice(name.length + 1) : '';
}
export const setCookie = (name, value, age, site = 'Lax') => `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=${site}${age === null ? '' : `; Max-Age=${age}`}`;

/* ----- 학생 로그인 세션 ----- */
const SID = '__Host-hg_s';
export const REMEMBER_DAYS = 14, SHORT_HOURS = 12;
export async function openSession(env, uid, remember) {
  const key = rand(), life = remember ? REMEMBER_DAYS * 86400 : SHORT_HOURS * 3600;
  await run(env, 'INSERT INTO sessions (h, uid, exp) VALUES (?, ?, ?)', await sha(key), uid, now() + life * 1000);
  if (Math.random() < 0.05) await run(env, 'DELETE FROM sessions WHERE exp < ?', now());   // 가끔 지난 세션 정리
  return [setCookie(SID, key, remember ? life : null)];   // 유지하지 않으면 브라우저를 닫을 때 풀려요
}
export async function closeSession(env, req) {
  const key = cookie(req, SID); if (/^[a-f0-9]{64}$/.test(key)) await run(env, 'DELETE FROM sessions WHERE h = ?', await sha(key));
  return [setCookie(SID, '', 0)];
}
export async function userOf(env, req) {
  const key = cookie(req, SID); if (!/^[a-f0-9]{64}$/.test(key)) return null;
  const r = await one(env, 'SELECT u.id, u.email, u.consent, s.exp FROM sessions s JOIN users u ON u.id = s.uid WHERE s.h = ?', await sha(key));
  return r && r.exp > now() ? { id: r.id, email: r.email, consent: !!r.consent } : null;
}
export async function requireUser(env, req) { return (await userOf(env, req)) || fail(401, 'login'); }
// 개인정보 동의를 마친 회원만 데이터를 저장할 수 있어요
export async function requireMember(env, req) { const u = await requireUser(env, req); return u.consent ? u : fail(403, 'need_consent'); }

/* ----- 관리자 코드 (학생 로그인과 완전히 따로) ----- */
const AD = '__Host-hg_admin', TRIES = 5, LOCK_MS = 15 * 60_000;
export const ADMIN_HOURS = 2, CODE_MIN = 12;
const adminCode = env => { const c = String(env.ADMIN_CODE || '').trim(); return c.length >= CODE_MIN ? c : ''; };
export const codeReady = env => !!adminCode(env);
const codeMark = async env => (await sha('mark:' + adminCode(env))).slice(0, 16);
export async function checkCode(env, input, ip) {
  if (!codeReady(env)) fail(503, 'no_code');
  const k = 'try:' + await sha('ip:' + ip), t = await one(env, 'SELECT n, at FROM kv WHERE k = ?', k);
  const n = t && now() - t.at < LOCK_MS ? t.n : 0;
  if (n >= TRIES) fail(429, 'locked');
  await run(env, 'INSERT INTO kv (k, n, at) VALUES (?1, ?2, ?3) ON CONFLICT(k) DO UPDATE SET n = ?2, at = ?3', k, n + 1, now());   // 먼저 세고 확인해요
  if (!(await same(String(input || '').trim(), adminCode(env)))) fail(401, 'bad_code');
  await kvDel(env, k);
}
export async function openAdmin(env) {
  const key = rand(), exp = now() + ADMIN_HOURS * 3600_000;
  await kvSet(env, 'ad:' + await sha(key), { exp, mark: await codeMark(env) });
  return { cookies: [setCookie(AD, key, ADMIN_HOURS * 3600, 'Strict')], exp };
}
export async function closeAdmin(env, req) {
  const key = cookie(req, AD); if (/^[a-f0-9]{64}$/.test(key)) await kvDel(env, 'ad:' + await sha(key));
  return [setCookie(AD, '', 0, 'Strict')];
}
export async function adminOf(env, req) {
  const key = cookie(req, AD); if (!codeReady(env) || !/^[a-f0-9]{64}$/.test(key)) return null;
  const k = 'ad:' + await sha(key), s = await kvGet(env, k);
  if (!s) return null;
  if (s.exp < now() || s.mark !== await codeMark(env)) { await kvDel(env, k); return null; }   // 코드를 바꾸면 모두 나가요
  return { id: 'admin', exp: s.exp, admin: true };
}
export async function requireAdmin(env, req) { return (await adminOf(env, req)) || fail(403, 'admin_only'); }
export async function audit(env, what) {
  const old = (await kvGet(env, 'audit')) || [];
  await kvSet(env, 'audit', [{ t: now(), what }, ...old].slice(0, 100));
}

/* ----- 호출 제한: 정해진 시간 안에 max번까지 ----- */
export async function limit(env, name, max, seconds) {
  const k = `rl:${name}:${Math.floor(now() / (seconds * 1000))}`;
  const r = await one(env, 'INSERT INTO kv (k, n, at) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n', k, now());
  if (Math.random() < 0.02) await run(env, "DELETE FROM kv WHERE k LIKE 'rl:%' AND at < ?", now() - 2 * 86400_000);
  if (r && r.n > max) fail(429, 'slow_down');
}
