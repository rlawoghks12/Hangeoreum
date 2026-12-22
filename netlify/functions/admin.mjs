// 관리자 전용: 로그인 · 로그아웃 · 운영 현황
import { handler, json, fail, body, identityEnabled, grant, mail, userOf, openAdmin, closeAdmin, adminOf, requireAdmin } from '../lib/session.mjs';
import { states, shares, site, audit } from '../lib/data.mjs';

const show = a => a && { email: a.email, exp: a.exp };
// 개인을 알아볼 수 없는 합계만 만들어요 (이메일·이름·성적·글은 내보내지 않아요)
async function stats() {
  const [{ blobs }, sh, log] = await Promise.all([states().list(), shares().list(), site().get('audit', { type: 'json' })]);
  const out = { members: blobs.length, active7: 0, roadmaps: 0, shared: sh.blobs.length, avgCredits: 0, avgPt: 0, tracks: {}, units: {}, years: {}, log: (log && log.list) || [] };
  let cr = 0, pt = 0; const week = Date.now() - 7 * 864e5, key = v => typeof v === 'string' && /^[a-z0-9_:]{1,50}$/i.test(v) ? v : null;
  const add = (m, k) => { if (k) m[k] = (m[k] || 0) + 1; };
  for (let i = 0; i < Math.min(blobs.length, 2000); i += 40) {
    await Promise.all(blobs.slice(i, i + 40).map(async b => {
      const d = await states().get(b.key, { type: 'json' }); if (!d || !d.state) return;
      const s = d.state, p = s.profile || {};
      if (d.at > week) out.active7++;
      add(out.units, key(p.unit)); add(out.years, [2026, 2027].includes(+p.entry) ? String(+p.entry) : null);
      for (const r of (Array.isArray(s.roadmaps) ? s.roadmaps : []).slice(0, 60)) {
        out.roadmaps++; new Set([key(r.t1), key(r.t2)]).forEach(k => add(out.tracks, k));
        for (const m of Array.isArray(r.sems) ? r.sems : []) for (const x of Array.isArray(m && m.items) ? m.items : []) { if (x.row === 'course') cr += Number(x.cr) || 0; if (x.row === 'extra') pt += Number(x.pt) || 0; }
      }
    }));
  }
  if (out.roadmaps) { out.avgCredits = Math.round(cr / out.roadmaps); out.avgPt = Math.round(pt / out.roadmaps); }
  // 5명보다 적은 소속은 묶어서 보여 줘요 (누구인지 짐작할 수 없게)
  let few = 0; for (const [k, n] of Object.entries(out.units)) if (n < 5) { few += n; delete out.units[k]; }
  if (few) out.units._few = few;
  return out;
}
export default handler(async req => {
  const op = new URL(req.url).pathname.split('/').pop();
  if (req.method === 'GET' && op === 'me') return json((await identityEnabled()) ? { enabled: true, admin: show(await adminOf(req)) } : { enabled: false });
  if (req.method === 'GET' && op === 'stats') { await requireAdmin(req); return json(await stats()); }
  if (req.method !== 'POST') fail(404, 'not_found');
  const b = await body(req);
  if (op === 'logout') return json({ ok: true }, 200, await closeAdmin(req));
  if (op !== 'login') fail(404, 'not_found');
  const email = mail(b.email);
  let u = null;
  try { u = await userOf((await grant(email, b.password)).access_token); } catch (e) { if (e.code !== 'bad_login') throw e; }
  // 관리자가 아닌 계정도 '비밀번호가 틀림'과 같은 답을 줘요 (어떤 계정이 관리자인지 알 수 없게)
  if (!u || !u.admin) fail(401, 'bad_admin');
  await closeAdmin(req);
  const s = await openAdmin(u); await audit(u.email, '관리자 로그인');
  return json({ admin: { email: u.email, exp: s.exp } }, 200, s.cookies);
});
// 관리자 로그인은 더 엄격하게: 같은 IP 1분 20번
export const config = { path: '/api/admin/*', rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
