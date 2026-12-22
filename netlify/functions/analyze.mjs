// [e-Advisor] 한걸음 · 상세 분석 AI 서버 함수 (Netlify Functions)
// 브라우저는 이 함수(/api/analyze)만 부르고, AI API 키는 서버 환경변수에만 보관해요.
// 필요한 환경변수: ANTHROPIC_API_KEY  (선택: ANTHROPIC_MODEL)

import { sameOrigin } from '../lib/session.mjs';
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
const LIMIT = { field: 600, cands: 60, text: 80, tags: 40 };

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const isKey = k => typeof k === 'string' && /^[a-z]{2,15}$/.test(k);

// 요청 내용을 검사하고 길이를 제한해요. (API 키가 다른 용도로 쓰이지 않도록)
function validate(b) {
  if (!b || typeof b !== 'object') return null;
  const tags = {};
  for (const [k, v] of Object.entries(b.tags || {}).slice(0, LIMIT.tags)) if (isKey(k)) tags[k] = str(v, 20);
  if (!Object.keys(tags).length) return null;
  const cands = (Array.isArray(b.cands) ? b.cands : []).slice(0, LIMIT.cands).map(c => ({
    key: str(c && c.key, 40).replace(/[^a-z0-9_:]/gi, ''),
    name: str(c && c.name, LIMIT.text),
    unit: str(c && c.unit, LIMIT.text),
    tags: (Array.isArray(c && c.tags) ? c.tags : []).filter(t => tags[t]).slice(0, 3),
  })).filter(c => c.key && c.name);
  if (!cands.length) return null;
  const s = b.student || {}, d = b.detail || {};
  const detail = {};
  for (const k of ['like', 'good', 'exp', 'goal', 'avoid']) detail[k] = str(d[k], LIMIT.field);
  if (Object.values(detail).join('').replace(/\s/g, '').length < 30) return null;
  return {
    tags, cands, detail,
    student: { unit: str(s.unit, LIMIT.text), entry: String(s.entry ?? '').slice(0, 4), sem: str(s.sem, 20), grades: str(s.grades, 300) },
  };
}

// 프론트엔드(index.html)의 buildPrompt와 같은 내용이에요.
function buildPrompt(x) {
  return `너는 한성대학교 신입생의 전공·진로 어드바이저야. 학생이 직접 쓴 글을 읽고, 아래 형식의 JSON 하나만 출력해. 다른 말은 쓰지 마.

[분야 목록] (키: 이름)
${Object.entries(x.tags).map(([k, v]) => `${k}: ${v}`).join('\n')}

[추천 후보] (key | 이름 | 소속 | 관련 분야 키)
${x.cands.map(c => `${c.key} | ${c.name} | ${c.unit} | ${c.tags.join(',')}`).join('\n')}

[학생 정보]
소속: ${x.student.unit} (${x.student.entry}학번, ${x.student.sem})
1학년 과목 성적: ${x.student.grades}

[학생이 쓴 글]
1) 관심 있거나 재미있게 하는 것: ${x.detail.like || '(비어 있음)'}
2) 잘하는 것·자신 있는 과목: ${x.detail.good || '(비어 있음)'}
3) 해 본 경험: ${x.detail.exp || '(비어 있음)'}
4) 되고 싶은 모습·희망 진로: ${x.detail.goal || '(비어 있음)'}
5) 잘 안 맞거나 피하고 싶은 것: ${x.detail.avoid || '(비어 있음)'}

[출력 형식]
{"tags":{"분야키":0~10 정수},"avoid":["분야키"],"summary":"학생에게 직접 말하듯 해요체로 2~3문장. 글에서 드러난 강점과 추천 방향","evidence":["학생 글에서 근거가 된 짧은 구절(20자 이내)"],"reasons":{"후보key":"이 후보가 학생에게 맞는(또는 덜 맞는) 이유 한 문장, 해요체, 학생 글의 구체적 내용을 근거로"}}

규칙: tags에는 글과 관련 있는 분야만 넣어. avoid에는 5번에 쓴 분야만 넣어. evidence는 최대 4개. reasons는 위 후보 key를 모두 다뤄. 학생 글에 없는 사실을 지어내지 마.`;
}

function extractJson(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch { return null; }
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  try { sameOrigin(req); } catch { return json({ error: 'bad_origin' }, 403); }   // 다른 사이트에서 우리 AI 크레딧을 쓰지 못하게
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return json({ error: 'no_key' }, 500);

  let body;
  try { const t = await req.text(); if (t.length > 60000) return json({ error: 'too_big' }, 413); body = JSON.parse(t); } catch { return json({ error: 'bad_request' }, 400); }
  const data = validate(body);
  if (!data) return json({ error: 'bad_request' }, 400);

  let r;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: MODEL, max_tokens: 2000, messages: [{ role: 'user', content: buildPrompt(data) }] }),
    });
  } catch {
    return json({ error: 'upstream' }, 502);
  }
  if (r.status === 429) return json({ error: 'rate_limited' }, 429);
  if (!r.ok) return json({ error: 'upstream', status: r.status }, 502);

  const res = await r.json().catch(() => null);
  const text = (res && Array.isArray(res.content) ? res.content : []).filter(c => c.type === 'text').map(c => c.text).join('');
  const out = extractJson(text);
  if (!out) return json({ error: 'parse' }, 502);
  return json(out);
};

// 같은 IP에서 너무 자주 부르지 못하게 막아요 (1분에 30번, 학교 와이파이처럼 여럿이 같은 IP를 쓰는 경우 고려) — API 크레딧 보호
export const config = { path: '/api/analyze', rateLimit: { windowLimit: 30, windowSize: 60, aggregateBy: ['ip', 'domain'] } };

// 테스트용으로 내보내요.
export { validate, buildPrompt, extractJson };
