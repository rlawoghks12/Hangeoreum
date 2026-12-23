// 한걸음 서버 API (Cloudflare Pages Functions)
import { HttpError, fail, json, redirect, sameOrigin, body, ipOf, sha, rand, now, one, all, run, kvGet, kvSet, cookie, setCookie,
  openSession, closeSession, userOf, requireUser, requireMember, codeReady, checkCode, openAdmin, closeAdmin, adminOf, requireAdmin, audit, limit, db } from './core.js';
import { cleanRoadmap, deepClean, text } from '../js/sanitize.js';
import { analyze } from './analyze.js';

/* ===== 구글 로그인 ===== */
const OA = '__Host-hg_o';
const google = env => ({ id: env.GOOGLE_CLIENT_ID, secret: env.GOOGLE_CLIENT_SECRET,
  auth: env.OAUTH_AUTH_URL || 'https://accounts.google.com/o/oauth2/v2/auth', token: env.OAUTH_TOKEN_URL || 'https://oauth2.googleapis.com/token' });
const authOn = env => !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET && env.DB);
const callbackUrl = req => new URL(req.url).origin + '/api/auth/callback';
const b64json = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));

async function googleStart(req, env) {
  if (!authOn(env)) return redirect('/?login=off#account');
  await limit(env, 'oauth:' + ipOf(req), 30, 60);
  const g = google(env), state = rand(16), remember = new URL(req.url).searchParams.get('remember') === '1' ? 1 : 0;
  const q = new URLSearchParams({ client_id: g.id, redirect_uri: callbackUrl(req), response_type: 'code', scope: 'openid email', state, prompt: 'select_account' });
  // state: 로그인 응답이 내가 시작한 요청의 것인지 확인하는 값 (10분 동안만)
  return redirect(`${g.auth}?${q}`, [setCookie(OA, `${state}.${remember}`, 600)]);
}
async function googleCallback(req, env) {
  const u = new URL(req.url), [state, remember] = cookie(req, OA).split('.'), clear = setCookie(OA, '', 0);
  const bad = why => redirect(`/?login=${why}#account`, [clear]);
  if (!authOn(env)) return bad('off');
  if (u.searchParams.get('error')) return bad('cancel');
  const code = u.searchParams.get('code') || '';
  if (!state || state.length !== 32 || u.searchParams.get('state') !== state || !code || code.length > 2000) return bad('fail');
  const g = google(env);
  let tok;
  try {
    const r = await fetch(g.token, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code, client_id: g.id, client_secret: g.secret, redirect_uri: callbackUrl(req), grant_type: 'authorization_code' }), signal: AbortSignal.timeout(8000) });
    tok = r.ok ? await r.json() : null;
  } catch { tok = null; }
  if (!tok || typeof tok.id_token !== 'string') return bad('fail');
  // id_token은 구글 서버에서 우리 서버로 직접(TLS, 클라이언트 비밀값 사용) 받은 것이라 내용만 확인해요
  let p; try { p = b64json(tok.id_token.split('.')[1]); } catch { return bad('fail'); }
  const okIss = ['https://accounts.google.com', 'accounts.google.com'].includes(p.iss) || !!env.OAUTH_TOKEN_URL;
  if (!okIss || p.aud !== g.id || !(p.exp * 1000 > now()) || !p.sub || !p.email || p.email_verified !== true) return bad('fail');
  const id = 'g:' + String(p.sub).slice(0, 64), email = String(p.email).slice(0, 200).toLowerCase();
  await run(env, 'INSERT INTO users (id, email, created) VALUES (?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET email = ?2', id, email, now());
  return redirect('/#home', [clear, ...(await openSession(env, id, remember === '1'))]);
}
async function removeUser(env, uid) {
  const d = await db(env);
  await d.batch(['DELETE FROM shares WHERE owner = ?', 'DELETE FROM states WHERE uid = ?', 'DELETE FROM sessions WHERE uid = ?', 'DELETE FROM users WHERE id = ?'].map(s => d.prepare(s).bind(uid)));
}
async function auth(req, env, op) {
  if (req.method === 'GET') {
    if (op === 'google') return googleStart(req, env);
    if (op === 'callback') return googleCallback(req, env);
    if (op === 'me') return json(authOn(env) ? { enabled: true, user: await userOf(env, req) } : { enabled: false });
    fail(404, 'not_found');
  }
  const b = await body(req);
  if (op === 'logout') return json({ ok: true }, 200, await closeSession(env, req));
  const u = await requireUser(env, req);
  if (op === 'consent') {
    if (b.agree !== true || b.age !== true) fail(400, 'need_agree');
    await run(env, 'UPDATE users SET consent = ? WHERE id = ?', new Date().toISOString(), u.id);
    return json({ user: { ...u, consent: true } });
  }
  if (op === 'remove') {   // 탈퇴: 계정, 로드맵, 공개한 로드맵을 모두 바로 지워요
    if (b.confirm !== '탈퇴' && u.consent) fail(400, 'need_confirm');
    await removeUser(env, u.id);
    return json({ ok: true }, 200, await closeSession(env, req));
  }
  return fail(404, 'not_found');
}

/* ===== 내 로드맵 저장 (항상 로그인한 본인 것만) ===== */
const KEEP = ['v', 'seq', 'profile', 'analysis', 'analyzed', 'roadmaps', 'repId', 'activeId', 'ui'];
const key = v => typeof v === 'string' && /^[a-z0-9_:]{1,50}$/i.test(v) ? v : null;
function summary(s) {   // 관리자 합계용: 개인을 알아볼 수 없는 값만
  const p = s.profile || {}, tracks = new Set(); let cr = 0, pt = 0;
  for (const r of s.roadmaps) { [key(r.t1), key(r.t2)].forEach(k => k && tracks.add(k));
    for (const m of Array.isArray(r.sems) ? r.sems : []) for (const x of Array.isArray(m && m.items) ? m.items : []) { if (x.row === 'course') cr += Number(x.cr) || 0; if (x.row === 'extra') pt += Number(x.pt) || 0; } }
  return [key(p.unit), [2026, 2027].includes(+p.entry) ? +p.entry : null, s.roadmaps.length, JSON.stringify([...tracks].slice(0, 40)), Math.round(cr), Math.round(pt)];
}
async function state(req, env) {
  const u = await requireMember(env, req);
  if (req.method === 'GET') {
    const r = await one(env, 'SELECT data, ver FROM states WHERE uid = ?', u.id);
    return json(r ? { state: JSON.parse(r.data), etag: String(r.ver) } : { state: null, etag: null });
  }
  if (req.method !== 'PUT') fail(405, 'method');
  const b = await body(req, 1_500_000), s = b.state;
  if (!s || s.v !== 3 || !s.profile || !Array.isArray(s.roadmaps) || s.roadmaps.length > 60) fail(400, 'bad_request');
  const data = JSON.stringify(Object.fromEntries(KEEP.filter(k => s[k] !== undefined).map(k => [k, s[k]]))), sum = summary(s);
  // etag: 다른 기기에서 먼저 저장했으면 덮어쓰지 않고 알려 줘요
  let n, ver;
  if (b.etag) { ver = (parseInt(b.etag, 10) || 0) + 1;
    n = await run(env, 'UPDATE states SET data = ?, ver = ?, at = ?, unit = ?, entry = ?, roadmaps = ?, tracks = ?, cr = ?, pt = ? WHERE uid = ? AND ver = ?', data, ver, now(), ...sum, u.id, ver - 1);
  } else { ver = 1;
    n = await run(env, 'INSERT INTO states (uid, data, ver, at, unit, entry, roadmaps, tracks, cr, pt) VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(uid) DO NOTHING', u.id, data, now(), ...sum); }
  if (!n) fail(409, 'conflict');
  return json({ etag: String(ver) });
}

/* ===== 로드맵 공유: 누구나 보기, 회원만 공개, 본인·관리자만 내리기 ===== */
const SHARE_ID = /^[a-f0-9]{24}$/, TYPES = ['전공추천형', '졸업동문', '재학생'], MAX_OWN = 10;
const okId = v => typeof v === 'string' && SHARE_ID.test(v) ? v : fail(400, 'bad_request');
async function shared(req, env) {
  if (req.method === 'GET') {
    const rows = await all(env, 'SELECT id, official, updated, entry, type, career, org, data, views, imports FROM shares ORDER BY updated DESC LIMIT 300');
    // 누가 올렸는지(owner)는 절대 내보내지 않아요
    return json({ list: rows.map(r => ({ id: r.id, type: r.type, career: r.career, org: r.org, entry: r.entry, uploaded: !!r.official, updated: r.updated, views: r.views, imports: r.imports, roadmap: JSON.parse(r.data) })) });
  }
  if (req.method !== 'POST') fail(405, 'method');
  const b = await body(req, 200_000);
  if (b.op === 'count') {
    await limit(env, 'count:' + ipOf(req), 120, 60);
    if (!(await run(env, `UPDATE shares SET ${b.kind === 'imports' ? 'imports = imports' : 'views = views'} + 1 WHERE id = ?`, okId(b.id)))) fail(404, 'not_found');
    return json({ ok: true });
  }
  const asAdmin = !!b.official || b.as === 'admin';
  const u = asAdmin ? await requireAdmin(env, req) : await requireMember(env, req);
  if (b.op === 'remove') {
    const id = okId(b.id), d = await one(env, 'SELECT owner, career FROM shares WHERE id = ?', id);
    if (!d) return json({ ok: true });
    if (d.owner !== u.id && !u.admin) fail(403, 'not_yours');
    await run(env, 'DELETE FROM shares WHERE id = ?', id);
    if (u.admin) await audit(env, `공유 로드맵 내리기: ${d.career}`);
    return json({ ok: true });
  }
  if (b.op !== 'publish') fail(400, 'bad_request');
  const roadmap = cleanRoadmap(b.roadmap); if (!roadmap) fail(400, 'bad_request');
  let id = null, official = !!b.official;
  if (b.id && !official) {
    const d = await one(env, 'SELECT owner FROM shares WHERE id = ?', okId(b.id));
    if (d && d.owner !== u.id) fail(403, 'not_yours');
    if (d) id = b.id;
  }
  if (!id) {
    if (!u.admin && (await one(env, 'SELECT COUNT(*) AS n FROM shares WHERE owner = ?', u.id)).n >= MAX_OWN) fail(400, 'too_many');
    id = rand(12);
  }
  const m = official ? b.official || {} : {}, career = (official && text(m.career, 40)) || roadmap.career || '진로 미정';
  await run(env, `INSERT INTO shares (id, owner, official, updated, entry, type, career, org, data) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
    ON CONFLICT(id) DO UPDATE SET updated = ?4, entry = ?5, type = ?6, career = ?7, org = ?8, data = ?9`,
    id, u.id, official ? 1 : 0, now(), +b.entry === 2027 ? 2027 : 2026, official && TYPES.includes(m.type) ? m.type : official ? '전공추천형' : '재학생',
    career, official ? text(m.org, 60) || '학생성공·전공설계센터 추천' : '익명 공개', JSON.stringify(roadmap));
  if (official) await audit(env, `추천 로드맵 올리기: ${career}`);
  return json({ id });
}

/* ===== 관리자가 넣은 학교 데이터: 누구나 읽고, 관리자만 바꿔요 ===== */
async function site(req, env) {
  if (req.method === 'GET') return json({ data: await kvGet(env, 'site') });
  if (req.method !== 'PUT') fail(405, 'method');
  await requireAdmin(env, req);
  const d = (await body(req, 3_000_000)).data;
  if (!d || !Array.isArray(d.courses) || !Array.isArray(d.extras) || !Array.isArray(d.schedule) || typeof d.req !== 'object') fail(400, 'bad_request');
  await kvSet(env, 'site', deepClean({ courses: d.courses, extras: d.extras, req: d.req || {}, schedule: d.schedule, off: !!d.off }));
  await audit(env, '학교 데이터 바꾸기 (과목·비교과·졸업요건·일정)');
  return json({ ok: true });
}

/* ===== 관리자: 코드로 들어가기 · 운영 현황 ===== */
async function stats(env) {
  const [rows, sh, log] = await Promise.all([all(env, 'SELECT at, unit, entry, roadmaps, tracks, cr, pt FROM states LIMIT 5000'), one(env, 'SELECT COUNT(*) AS n FROM shares'), kvGet(env, 'audit')]);
  const out = { members: rows.length, active7: 0, roadmaps: 0, shared: sh.n, avgCredits: 0, avgPt: 0, tracks: {}, units: {}, years: {}, log: log || [] };
  let cr = 0, pt = 0; const week = now() - 7 * 864e5, add = (m, k) => { if (k) m[k] = (m[k] || 0) + 1; };
  for (const r of rows) { if (r.at > week) out.active7++; out.roadmaps += r.roadmaps || 0; cr += r.cr || 0; pt += r.pt || 0; add(out.units, r.unit); add(out.years, r.entry && String(r.entry));
    try { JSON.parse(r.tracks || '[]').forEach(k => add(out.tracks, k)); } catch { /* 건너뛰기 */ } }
  if (out.roadmaps) { out.avgCredits = Math.round(cr / out.roadmaps); out.avgPt = Math.round(pt / out.roadmaps); }
  // 5명보다 적은 소속은 묶어서 보여 줘요 (누구인지 짐작할 수 없게)
  let few = 0; for (const [k, n] of Object.entries(out.units)) if (n < 5) { few += n; delete out.units[k]; }
  if (few) out.units._few = few;
  return out;
}
async function admin(req, env, op) {
  if (req.method === 'GET' && op === 'me') { const a = env.DB && await adminOf(env, req); return json({ enabled: codeReady(env) && !!env.DB, admin: a ? { exp: a.exp } : null }); }
  if (req.method === 'GET' && op === 'stats') { await requireAdmin(env, req); return json(await stats(env)); }
  if (req.method !== 'POST') fail(404, 'not_found');
  const b = await body(req);
  if (op === 'logout') return json({ ok: true }, 200, await closeAdmin(env, req));
  if (op !== 'login') fail(404, 'not_found');
  await checkCode(env, b.code, ipOf(req));
  await closeAdmin(env, req);
  const s = await openAdmin(env); await audit(env, '관리자 로그인');
  return json({ admin: { exp: s.exp } }, 200, s.cookies);
}

export async function handle(req, env) {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) sameOrigin(req);
    const [, , name, op = ''] = new URL(req.url).pathname.split('/');
    if (name === 'auth') return await auth(req, env, op);
    if (name === 'state') return await state(req, env);
    if (name === 'shared') return await shared(req, env);
    if (name === 'site') return await site(req, env);
    if (name === 'admin') return await admin(req, env, op);
    if (name === 'analyze') return await analyze(req, env);
    return json({ error: 'not_found' }, 404);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code }, e.status);
    console.error('unexpected', e && e.message);   // 내부 사정은 응답에 담지 않아요
    return json({ error: 'server' }, 500);
  }
}
