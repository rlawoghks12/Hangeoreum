// 회원가입 · 로그인 · 로그아웃 · 비밀번호 · 탈퇴
import { admin } from '@netlify/identity';
import { handler, json, fail, body, identity, identityEnabled, resume, requireUser, userOf, accessToken, sessionCookies, clearCookies } from '../lib/session.mjs';
import { removeAll } from '../lib/data.mjs';

const EMAIL = /^[^\s@<>"']{1,64}@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
const COMMON = /^(.)\1+$|^(password|passw0rd|qwerty|12345|abcd|hansung|hangeoreum|iloveyou|asdf)[a-z0-9!@#]*$/i;
const mail = v => { const e = String(v || '').trim().toLowerCase(); return e.length <= 200 && EMAIL.test(e) ? e : fail(400, 'bad_email'); };
export function checkPassword(p, email = '') {
  if (typeof p !== 'string' || p.length < 10) fail(400, 'weak_short');
  if (p.length > 72) fail(400, 'weak_long');
  if (COMMON.test(p) || (email && p.toLowerCase().includes(email.split('@')[0]) && email.split('@')[0].length >= 4)) fail(400, 'weak_common');
  return p;
}
const msg = r => String((r.data && (r.data.error_description || r.data.msg || r.data.message)) || '');
async function grant(email, password) {
  if (typeof password !== 'string' || !password || password.length > 200) fail(401, 'bad_login');
  const r = await identity('/token', { form: { grant_type: 'password', username: email, password } });
  if (r.ok && r.data && r.data.access_token) return r.data;
  if (r.status === 429) fail(429, 'slow_down');
  if (r.status >= 500) fail(503, 'auth_down');
  return fail(401, 'bad_login');   // 이메일·비밀번호·메일 인증 중 무엇이 문제인지 구분해 주지 않아요
}
async function signedIn(tok, remember) {
  const user = await userOf(tok.access_token); if (!user) fail(401, 'bad_login');
  return json({ user }, 200, sessionCookies(tok, remember));
}
// 비밀번호를 바꾸면 다른 기기의 로그인을 모두 풀고 새로 로그인해요
async function changePassword(token, email, password, remember) {
  const r = await identity('/user', { method: 'PUT', token, data: { password } });
  if (!r.ok) fail(r.status >= 500 ? 503 : 400, r.status >= 500 ? 'auth_down' : 'weak_common');
  await identity('/logout', { token });
  return signedIn(await grant(email, password), remember);
}

const POST = {
  async signup(req, b) {
    const email = mail(b.email), password = checkPassword(b.password, email);
    if (b.agree !== true || b.age !== true) fail(400, 'need_agree');
    const r = await identity('/signup', { data: { email, password, data: { consent: new Date().toISOString(), consent_v: 1 } } });
    if (r.status === 429) fail(429, 'slow_down');
    if (r.status >= 500) fail(503, 'auth_down');
    if (r.status === 403 || /not allowed|disabled|invite/i.test(msg(r))) fail(403, 'signup_closed');
    if (r.ok && r.data && r.data.confirmed_at) return signedIn(await grant(email, password), false);
    // 이미 가입된 이메일이어도 같은 답을 줘요 (누가 가입했는지 알아낼 수 없게)
    return json({ sent: true });
  },
  async login(req, b) { return signedIn(await grant(mail(b.email), b.password), b.remember === true); },
  async logout(req) {
    const t = accessToken(req);
    if (t) await identity('/logout', { token: t }).catch(() => {});
    return json({ ok: true }, 200, clearCookies());
  },
  async recover(req, b) {
    const r = await identity('/recover', { data: { email: mail(b.email) } });
    if (r.status >= 500) fail(503, 'auth_down');
    return json({ sent: true });
  },
  async confirm(req, b) {
    const r = await identity('/verify', { data: { type: 'signup', token: String(b.token || '').slice(0, 200) } });
    if (!r.ok || !r.data || !r.data.access_token) fail(r.status >= 500 ? 503 : 400, r.status >= 500 ? 'auth_down' : 'bad_token');
    return signedIn(r.data, false);
  },
  async reset(req, b) {
    const password = checkPassword(b.password);
    const r = await identity('/verify', { data: { type: 'recovery', token: String(b.token || '').slice(0, 200) } });
    if (!r.ok || !r.data || !r.data.access_token) fail(r.status >= 500 ? 503 : 400, r.status >= 500 ? 'auth_down' : 'bad_token');
    const u = await userOf(r.data.access_token); if (!u) fail(400, 'bad_token');
    return changePassword(r.data.access_token, u.email, password, false);
  },
  async password(req, b) {
    const u = await requireUser(req), password = checkPassword(b.password, u.email);
    const t = await grant(u.email, b.current);
    return changePassword(t.access_token, u.email, password, b.remember === true);
  },
  async remove(req, b) {
    const u = await requireUser(req);
    await grant(u.email, b.password);   // 비밀번호를 한 번 더 확인해요
    await removeAll(u.id);
    await admin.deleteUser(u.id);
    return json({ ok: true }, 200, clearCookies());
  },
};

export default handler(async req => {
  const op = new URL(req.url).pathname.split('/').pop();
  if (req.method === 'GET' && op === 'me') {
    if (!(await identityEnabled())) return json({ enabled: false });
    const { user, cookies } = await resume(req);
    return json({ enabled: true, user }, 200, cookies);
  }
  if (req.method !== 'POST' || !Object.hasOwn(POST, op)) fail(404, 'not_found');
  return POST[op](req, await body(req));
});
// 비밀번호를 마구 넣어 보는 공격을 늦춰요 (같은 IP 1분 60번. 학교 와이파이는 여럿이 같은 IP를 써요)
export const config = { path: '/api/auth/*', rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
