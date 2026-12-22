// 로그인 상태 확인 (모든 서버 함수가 함께 써요)
// - 비밀번호 저장·확인과 메일 인증은 Netlify Identity가 해요. 우리 서버에는 비밀번호를 저장하지 않아요.
// - 로그인 토큰은 HttpOnly 쿠키에만 둬서 화면의 자바스크립트가 읽을 수 없어요.
import { createHash, randomBytes } from 'node:crypto';
import { admin } from '@netlify/identity';
import { admins } from './data.mjs';
const AT = '__Host-hg_at', RT = '__Host-hg_rt';
export const REMEMBER_DAYS = 14;

export class HttpError extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } }
export const fail = (status, code) => { throw new HttpError(status, code); };

export function json(data, status = 200, cookies = []) {
  const h = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  cookies.forEach(c => h.append('set-cookie', c));
  return new Response(JSON.stringify(data), { status, headers: h });
}
// 오류를 한곳에서 처리: 내부 사정은 응답에 담지 않아요
export const handler = fn => async (req, ctx) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) sameOrigin(req);
    return await fn(req, ctx);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code }, e.status);
    console.error('unexpected', e && e.message);
    return json({ error: 'server' }, 500);
  }
};

// 다른 사이트가 몰래 요청을 보내는 것(CSRF)을 막아요
export function sameOrigin(req) {
  const o = req.headers.get('origin'), ok = [new URL(req.url).origin];
  if (process.env.URL) ok.push(new URL(process.env.URL).origin);
  if (!o || !ok.includes(o)) fail(403, 'bad_origin');
}
export async function body(req, max = 20_000) {
  if (!/^application\/json/i.test(req.headers.get('content-type') || '')) fail(415, 'bad_type');
  const t = await req.text();
  if (t.length > max) fail(413, 'too_big');
  try { const v = JSON.parse(t); if (v && typeof v === 'object' && !Array.isArray(v)) return v; } catch { /* 아래에서 처리 */ }
  return fail(400, 'bad_request');
}

/* ----- Netlify Identity 호출 ----- */
const base = () => process.env.HG_IDENTITY_URL || `${process.env.URL}/.netlify/identity`;
export async function identity(path, { method = 'POST', token, form, data } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (form) headers['content-type'] = 'application/x-www-form-urlencoded';
  if (data) headers['content-type'] = 'application/json';
  let r;
  try {
    r = await fetch(base() + path, { method, headers, body: form ? new URLSearchParams(form).toString() : data ? JSON.stringify(data) : undefined, signal: AbortSignal.timeout(8000), redirect: 'error' });
  } catch { fail(503, 'auth_down'); }
  const out = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, data: out };
}
let enabledAt = 0;
export async function identityEnabled() {
  if (Date.now() - enabledAt < 300_000) return true;
  const r = await identity('/settings', { method: 'GET' });
  if (r.ok && r.data) { enabledAt = Date.now(); return true; }
  if (r.status >= 500) fail(503, 'auth_down');
  return false;
}

/* ----- 쿠키 ----- */
function cookie(req, name) {
  const m = (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(name + '='));
  return m ? m.slice(name.length + 1) : '';
}
const make = (name, value, age) => `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict${age === null ? '' : `; Max-Age=${age}`}`;
// remember=false면 브라우저를 닫을 때 로그인이 풀려요 (공용 PC용)
export function sessionCookies(tok, remember) {
  return [make(AT, tok.access_token, remember ? Math.max(60, (tok.expires_in || 3600) - 30) : null),
    make(RT, `${remember ? 1 : 0}.${tok.refresh_token}`, remember ? REMEMBER_DAYS * 86400 : null)];
}
export const clearCookies = () => [make(AT, '', 0), make(RT, '', 0)];
export const accessToken = req => cookie(req, AT);

/* ----- 사용자 ----- */
export async function userOf(token) {
  if (!token) return null;
  const r = await identity('/user', { method: 'GET', token });   // 토큰이 진짜인지 매번 Identity에 확인해요
  if (r.ok && r.data && r.data.id && r.data.confirmed_at) {
    const roles = (r.data.app_metadata && r.data.app_metadata.roles) || [];
    return { id: r.data.id, email: r.data.email, admin: Array.isArray(roles) && roles.includes('admin') };
  }
  if (r.status >= 500) fail(503, 'auth_down');
  return null;
}
export async function requireUser(req) { return (await userOf(accessToken(req))) || fail(401, 'login'); }

/* ----- 관리자 로그인: 학생 로그인과 따로 써요 -----
   학생 화면에서 로그인한 것만으로는 관리자 기능을 쓸 수 없어요. /admin에서 따로 로그인해야 해요. */
const AD = '__Host-hg_admin';
const hash = v => createHash('sha256').update(v).digest('hex');
export const ADMIN_HOURS = 2;
export async function openAdmin(user) {
  const key = randomBytes(32).toString('hex'), exp = Date.now() + ADMIN_HOURS * 3600_000;
  await admins().setJSON(hash(key), { id: user.id, email: user.email, exp });
  return { cookies: [make(AD, key, ADMIN_HOURS * 3600)], exp };
}
export async function closeAdmin(req) {
  const key = cookie(req, AD); if (key) await admins().delete(hash(key));
  return [make(AD, '', 0)];
}
export async function adminOf(req) {
  const key = cookie(req, AD); if (!/^[a-f0-9]{64}$/.test(key)) return null;
  const s = await admins().get(hash(key), { type: 'json' });
  if (!s) return null;
  if (s.exp < Date.now()) { await admins().delete(hash(key)); return null; }
  // 권한을 뺏긴 계정은 바로 막아요 (요청마다 확인)
  let u; try { u = await admin.getUser(s.id); } catch (e) { if (e && e.status === 404) return null; fail(503, 'auth_down'); }
  return (u.roles || []).includes('admin') ? { id: s.id, email: s.email, exp: s.exp, admin: true } : null;
}
export async function requireAdmin(req) { return (await adminOf(req)) || fail(403, 'admin_only'); }
// 만료됐으면 refresh 토큰으로 다시 받아요 (/api/auth/me 에서만)
export async function resume(req) {
  const at = accessToken(req), user = await userOf(at);
  if (user) return { user, cookies: [] };
  const raw = cookie(req, RT), had = !!(at || raw);
  if (raw.length > 2) {
    const r = await identity('/token', { form: { grant_type: 'refresh_token', refresh_token: raw.slice(2) } });
    if (r.ok && r.data && r.data.access_token) {
      const u = await userOf(r.data.access_token);
      if (u) return { user: u, cookies: sessionCookies(r.data, raw[0] === '1') };
    } else if (r.status >= 500 || r.status === 429) fail(503, 'auth_down');
  }
  return { user: null, cookies: had ? clearCookies() : [] };
}

/* ----- 이메일 · 비밀번호 확인 ----- */
const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
export const mail = v => { const e = String(v || '').trim().toLowerCase(); return e.length <= 200 && EMAIL.test(e) ? e : fail(400, 'bad_email'); };
export const msg = r => String((r.data && (r.data.error_description || r.data.msg || r.data.message)) || '');
export async function grant(email, password) {
  if (typeof password !== 'string' || !password || password.length > 200) fail(401, 'bad_login');
  const r = await identity('/token', { form: { grant_type: 'password', username: email, password } });
  if (r.ok && r.data && r.data.access_token) return r.data;
  if (r.status === 429) fail(429, 'slow_down');
  if (r.status >= 500) fail(503, 'auth_down');
  return fail(401, 'bad_login');   // 이메일·비밀번호·메일 인증 중 무엇이 문제인지 구분해 주지 않아요
}
