// 내 로드맵 저장 · 불러오기. 항상 로그인한 본인 것만 다뤄요 (회원 id를 화면에서 받지 않아요)
import { handler, json, fail, body, requireUser } from '../lib/session.mjs';
import { states } from '../lib/data.mjs';
const KEEP = ['v', 'seq', 'profile', 'analysis', 'analyzed', 'roadmaps', 'repId', 'activeId', 'ui'];
export default handler(async req => {
  const u = await requireUser(req);
  if (req.method === 'GET') {
    const r = await states().getWithMetadata(u.id, { type: 'json' });
    return json(r ? { state: r.data.state, etag: r.etag } : { state: null, etag: null });
  }
  if (req.method !== 'PUT') fail(405, 'method');
  const b = await body(req, 1_500_000), s = b.state;
  if (!s || s.v !== 3 || !s.profile || !Array.isArray(s.roadmaps) || s.roadmaps.length > 60) fail(400, 'bad_request');
  const state = Object.fromEntries(KEEP.filter(k => s[k] !== undefined).map(k => [k, s[k]]));
  // etag: 다른 기기에서 먼저 저장했으면 덮어쓰지 않고 알려 줘요
  const r = await states().setJSON(u.id, { state, at: Date.now() }, b.etag ? { onlyIfMatch: String(b.etag) } : { onlyIfNew: true });
  if (!r.modified) fail(409, 'conflict');
  return json({ etag: r.etag });
});
export const config = { path: '/api/state', rateLimit: { windowLimit: 300, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
