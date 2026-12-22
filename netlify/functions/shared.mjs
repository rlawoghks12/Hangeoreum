// 로드맵 공유: 누구나 보기, 회원만 공개, 본인·관리자만 내리기
import { randomBytes } from 'node:crypto';
import { handler, json, fail, body, requireUser, requireAdmin } from '../lib/session.mjs';
import { shares, owners, counts, removeShare, audit } from '../lib/data.mjs';
import { cleanRoadmap, text } from '../../js/sanitize.js';
const ID = /^[a-f0-9]{24}$/, TYPES = ['전공추천형', '졸업동문', '재학생'], MAX_LIST = 300, MAX_OWN = 10;
const okId = v => typeof v === 'string' && ID.test(v) ? v : fail(400, 'bad_request');

async function list() {
  const { blobs } = await shares().list();
  const rows = await Promise.all(blobs.slice(0, MAX_LIST).map(async b => {
    const [d, c] = await Promise.all([shares().get(b.key, { type: 'json' }), counts().get(b.key, { type: 'json' })]);
    if (!d) return null;
    // 누가 올렸는지(owner)는 절대 내보내지 않아요
    return { id: b.key, type: d.type, career: d.career, org: d.org, entry: d.entry, uploaded: !!d.official, updated: d.updated, views: (c && c.views) || 0, imports: (c && c.imports) || 0, roadmap: d.roadmap };
  }));
  return json({ list: rows.filter(Boolean) });
}
export default handler(async req => {
  if (req.method === 'GET') return list();
  if (req.method !== 'POST') fail(405, 'method');
  const b = await body(req, 200_000);
  if (b.op === 'count') {
    const id = okId(b.id), k = b.kind === 'imports' ? 'imports' : 'views';
    if (!(await shares().getMetadata(id))) fail(404, 'not_found');
    const c = (await counts().get(id, { type: 'json' })) || {};
    await counts().setJSON(id, { views: c.views || 0, imports: c.imports || 0, [k]: (c[k] || 0) + 1 });
    return json({ ok: true });
  }
  // 관리자 화면에서 온 요청은 관리자 로그인으로, 나머지는 학생 로그인으로 확인해요
  const u = b.official || b.as === 'admin' ? await requireAdmin(req) : { ...(await requireUser(req)), admin: false };
  if (b.op === 'remove') {
    const id = okId(b.id), d = await shares().get(id, { type: 'json' });
    if (!d) return json({ ok: true });
    if (d.owner !== u.id && !u.admin) fail(403, 'not_yours');
    await removeShare(id);
    if (u.admin) await audit(u.email, `공유 로드맵 내리기: ${d.career}`);
    const o = await owners().get(d.owner, { type: 'json' });
    if (o) await owners().setJSON(d.owner, { ids: o.ids.filter(x => x !== id) });
    return json({ ok: true });
  }
  if (b.op !== 'publish') fail(400, 'bad_request');
  const roadmap = cleanRoadmap(b.roadmap); if (!roadmap) fail(400, 'bad_request');
  const o = (await owners().get(u.id, { type: 'json' })) || { ids: [] };
  let id = null, official = false;
  if (b.id) {
    id = okId(b.id);
    const d = await shares().get(id, { type: 'json' });
    if (d && d.owner !== u.id) fail(403, 'not_yours');
    if (!d) id = null; else official = !!d.official;
  }
  if (b.official) official = true;
  if (!id) {
    if (!u.admin && o.ids.length >= MAX_OWN) fail(400, 'too_many');
    id = randomBytes(12).toString('hex');
    await owners().setJSON(u.id, { ids: [...o.ids, id] });
  }
  const m = official ? b.official || {} : {};
  await shares().setJSON(id, { owner: u.id, official, updated: Date.now(), entry: +b.entry === 2027 ? 2027 : 2026, roadmap,
    type: official && TYPES.includes(m.type) ? m.type : official ? '전공추천형' : '재학생',
    career: (official && text(m.career, 40)) || roadmap.career || '진로 미정',
    org: official ? text(m.org, 60) || '학생성공·전공설계센터 추천' : '익명 공개' });
  if (official) await audit(u.email, `추천 로드맵 올리기: ${text(m.career, 40) || roadmap.career || '진로 미정'}`);
  return json({ id });
});
export const config = { path: '/api/shared', rateLimit: { windowLimit: 300, windowSize: 60, aggregateBy: ['ip', 'domain'] } };
