// 로그인 상태 확인 (모든 서버 함수가 함께 써요)
// - 비밀번호 저장·확인과 메일 인증은 Netlify Identity가 해요. 우리 서버에는 비밀번호를 저장하지 않아요.
// - 로그인 토큰은 HttpOnly 쿠키에만 둬서 화면의 자바스크립트가 읽을 수 없어요.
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
export async function requireAdmin(req) { const u = await requireUser(req); return u.admin ? u : fail(403, 'admin_only'); }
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
