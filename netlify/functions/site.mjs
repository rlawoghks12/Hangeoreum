// 관리자가 넣은 교과목·비교과·졸업요건·일정: 누구나 읽고, 관리자만 바꿔요
import { handler, json, fail, body, requireAdmin } from '../lib/session.mjs';
import { site, audit } from '../lib/data.mjs';
import { deepClean } from '../../js/sanitize.js';
export default handler(async req => {
  if (req.method === 'GET') return json({ data: ((await site().get('data', { type: 'json' })) || {}).data || null });
  if (req.method !== 'PUT') fail(405, 'method');
  const u = await requireAdmin(req);
  const d = (await body(req, 3_000_000)).data;
  if (!d || !Array.isArray(d.courses) || !Array.isArray(d.extras) || !Array.isArray(d.schedule) || typeof d.req !== 'object') fail(400, 'bad_request');
  const data = deepClean({ courses: d.courses, extras: d.extras, req: d.req || {}, schedule: d.schedule, off: !!d.off });
  await site().setJSON('data', { data, at: Date.now() });
  await audit(u.email, '학교 데이터 바꾸기 (과목·비교과·졸업요건·일정)');
  return json({ ok: true });
});
export const config = { path: '/api/site', rateLimit: { windowLimit: 200, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
