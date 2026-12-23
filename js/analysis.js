// 학과·전공·트랙 추천 (2순위 기능)
// 간편 분석(선택형) · 상세 분석(직접 작성 → AI) · 흥미유형(직업선호도검사) · 이수내역 성적을 합쳐 점수를 계산해요.
import { TAGS, INT_FLAT, HS, CAR_FLAT, COL, unitById, uname, ownCands, poolCands, candUnitLabel, canSingle } from './data/units.js';
import { courseById } from './data/catalog.js';
import { semLabel } from './planner.js';
import { st, rep } from './store.js';
import { josa, GP } from './ui.js';

// 직업선호도검사(고용24 등)의 흥미유형 → 분야
export const RIASEC = [
  {k:'R', l:'현실형 (R)', t:['mech','elec','mobility','industrial']},
  {k:'I', l:'탐구형 (I)', t:['data','ai','math','programming']},
  {k:'A', l:'예술형 (A)', t:['design','art','media','content','fashion']},
  {k:'S', l:'사회형 (S)', t:['edu','law','lang']},
  {k:'E', l:'진취형 (E)', t:['biz','startup','econ']},
  {k:'C', l:'관습형 (C)', t:['econ','data','industrial']},
];
export const DETAIL_Q = [
  {k:'like', q:'요즘 관심 있거나 재미있게 하는 것', hint:'유튜브에서 자주 보는 것, 시간 가는 줄 모르고 하는 일 등 편하게 적어 주세요.', ph:'예: 요즘 간단한 홈페이지를 만들어 보면서 예쁜 웹사이트 디자인을 구경하는 게 재밌어요.'},
  {k:'good', q:'잘한다고 생각하는 것 · 자신 있는 과목', hint:'칭찬을 들었던 일이나 남들보다 빨리 했던 일도 좋아요.', ph:'예: 고등학교 때 정보 과목이 제일 재밌었고, 코딩 과제는 빨리 끝내는 편이었어요.'},
  {k:'exp', q:'해 본 경험', hint:'동아리, 프로젝트, 대회, 봉사, 아르바이트 등 무엇이든 괜찮아요.', ph:'예: 학교 축제 홍보 페이지를 친구들과 만들었고, 동아리 포스터 디자인을 맡았어요.'},
  {k:'goal', q:'되고 싶은 모습 · 희망 진로', hint:'구체적인 직업이 없어도 괜찮아요. 어떤 일을 하며 살고 싶은지 적어 주세요.', ph:'예: 사람들이 매일 쓰는 서비스를 직접 만드는 개발자가 되고 싶어요.'},
  {k:'avoid', q:'나와 잘 안 맞는 것 · 피하고 싶은 것', hint:'이 내용은 추천에서 점수를 낮추는 데 쓰여요.', ph:'예: 회로나 하드웨어 쪽은 잘 안 맞는 것 같아요.', neg:true},
];
export const DETAIL_DEMO = {
  like:'요즘 유튜브를 보면서 간단한 홈페이지를 직접 만들어 보고 있어요. 예쁜 웹사이트나 앱 화면 디자인을 구경하는 것도 좋아해요.',
  good:'고등학교 때 정보 과목이 제일 재밌었고, C언어 과제는 남들보다 빨리 끝내는 편이었어요. 친구들이 발표 자료 디자인을 자주 부탁해요.',
  exp:'고등학교 축제 때 친구들과 홍보 페이지를 만들어 봤고, 동아리에서는 포스터 디자인을 맡았어요.',
  goal:'사람들이 매일 쓰는 서비스를 직접 만드는 개발자가 되고 싶어요. 디자인 감각도 같이 살릴 수 있으면 좋겠어요.',
  avoid:'회로나 하드웨어 쪽은 잘 안 맞는 것 같아요. 복잡한 통계 계산도 자신이 없어요.',
};

export const KW = {
  web:['웹','홈페이지','사이트','html','css','자바스크립트','javascript','프론트','백엔드'],
  mobile:['앱','어플','안드로이드','ios','아이폰','모바일'],
  data:['데이터','통계','엑셀','분석','그래프','빅데이터'],
  ai:['인공지능','ai','챗gpt','gpt','머신러닝','딥러닝','챗봇'],
  programming:['코딩','프로그래밍','파이썬','python','c언어','자바','java','알고리즘','개발'],
  security:['보안','해킹','해커','암호','개인정보'],
  graphics:['게임','그래픽','3d','캐릭터','유니티','언리얼'],
  xr:['vr','ar','메타버스','가상현실','증강현실','실감'],
  elec:['반도체','회로','전자','전기','납땜','아두이노'],
  mech:['로봇','기계','드론','설계','cad','자동화'],
  mobility:['자동차','모빌리티','자율주행','전기차','교통수단'],
  industrial:['공정','효율','물류','생산','품질','최적화'],
  math:['수학','논리','퍼즐','계산','증명'],
  design:['디자인','ui','ux','포스터','로고','타이포','시각적','시각 디자인'],
  space:['인테리어','공간','건축','전시','매장','팝업'],
  media:['영상','유튜브','편집','애니메이션','영화','촬영','브이로그','방송'],
  fashion:['패션','옷','코디','스타일링','의류'],
  beauty:['뷰티','메이크업','화장','헤어','네일','피부'],
  art:['그림','미술','드로잉','회화','일러스트','수채화'],
  dance:['춤','무용','발레','공연','안무','댄스'],
  content:['글쓰기','작가','기획','콘텐츠','독서','책 읽','책을 읽','소설','블로그','웹툰'],
  lang:['영어','외국어','일본어','중국어','번역','통역','회화'],
  history:['역사','문화재','박물관','전통','유적'],
  edu:['가르치','교육','멘토','과외','선생님','교사','튜터'],
  biz:['경영','마케팅','브랜드','광고','홍보','판매','장사'],
  econ:['경제','주식','투자','금융','회계','재테크','은행'],
  law:['법학','법률','변호사','법조','행정','정책','공무원','사회문제','토론'],
  urban:['도시','부동산','지리','교통'],
  startup:['창업','사업','스타트업','ceo','사장'],
};

export function buildPrompt(x){
  return `너는 한성대학교 신입생의 전공·진로 어드바이저야. 학생이 직접 쓴 글을 읽고, 아래 형식의 JSON 하나만 출력해. 다른 말은 쓰지 마.

[분야 목록] (키: 이름)
${Object.entries(x.tags).map(([k,v]) => `${k}: ${v}`).join('\n')}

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

export function sanitizeAI(out, cands, kw){
  const tags = {};
  if(out && out.tags) for(const k in out.tags){ if(TAGS[k]){ const v = Math.max(0, Math.min(10, Math.round(+out.tags[k] || 0))); if(v) tags[k] = v; } }
  const reasons = {}, keys = new Set(cands.map(c => c.key));
  if(out && out.reasons) for(const k in out.reasons) if(keys.has(k) && typeof out.reasons[k] === 'string') reasons[k] = out.reasons[k].slice(0, 160);
  return {
    mode:'detail', source:'ai',
    tags: Object.keys(tags).length ? tags : kw.tags,
    avoid: Array.isArray(out && out.avoid) ? out.avoid.filter(k => TAGS[k]) : kw.avoid,
    summary: typeof (out && out.summary) === 'string' ? out.summary.slice(0, 400) : kw.summary,
    evidence: Array.isArray(out && out.evidence) ? out.evidence.filter(x => typeof x === 'string').slice(0, 4).map(x => x.slice(0, 40)) : kw.evidence,
    reasons,
  };
}

export const API_URL = '/api/analyze';
export async function callServer(payload){
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 30000);
  try{
    const r = await fetch(API_URL, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload), signal:ctrl.signal});
    const data = await r.json().catch(() => null);
    if(!r.ok || !data || data.error) throw {code: (data && data.error) || ('http_' + r.status)};
    return data;
  } finally { clearTimeout(timer); }
}

function weights(tags){ const w = {}; tags.forEach((t, i) => w[t] = [3, 2, 1][i] || 1); return w; }
export function detailResult(p){ return p.mode === 'detail' && st.analysis && st.analysis.mode === 'detail' ? st.analysis : null; }

// 대표 로드맵에서 성적이 입력된 이수 과목
function gradedCourses(yr){
  const r = rep(); if(!r) return [];
  return r.sems.flatMap(s => s.items).filter(x => x.row === 'course' && x.status === 'done' && GP[x.grade] !== undefined)
    .map(x => { const c = courseById(x.cid, yr); return {name:x.name, grade:x.grade, tags: c ? c.tags : []}; }).filter(x => x.tags.length);
}

// MBTI는 적성을 정확히 알려 주는 검사가 아니라서, 가볍게 참고만 해요 (관심사보다 훨씬 낮은 비중)
export const MBTI_TYPES = ['ISTJ','ISFJ','INFJ','INTJ','ISTP','ISFP','INFP','INTP','ESTP','ESFP','ENFP','ENTP','ESTJ','ESFJ','ENFJ','ENTJ'];
const MBTI_TAGS = {E:['biz','media','edu','startup'], I:['programming','data','math','security'], S:['mech','elec','industrial','mobility'], N:['ai','design','content','xr'],
  T:['programming','data','security','econ','law'], F:['edu','lang','design','beauty','content'], J:['law','industrial','biz','security'], P:['media','graphics','startup','art']};
export const mbtiOf = p => MBTI_TYPES.includes(p.mbti) ? p.mbti : '';
export function analyze(p){
  const yr = +p.entry, u = unitById(p.unit);
  const tag = {}; Object.keys(TAGS).forEach(k => tag[k] = 0);
  const det = detailResult(p);
  if(det){
    for(const k in det.tags) tag[k] += det.tags[k] * 0.6;
    det.avoid.forEach(k => tag[k] -= 4);
  } else {
    p.interests.forEach(l => { const it = INT_FLAT.find(x => x.l === l); it && it.t.forEach(t => tag[t] += 3); });
    p.hs.forEach(l => { const it = HS.find(x => x.l === l); it && it.t.forEach(t => tag[t] += 1.5); });
  }
  const mb = mbtiOf(p), mbTags = new Set([...mb].flatMap(ch => MBTI_TAGS[ch] || []).filter(t => t in tag));
  [...mb].forEach(ch => (MBTI_TAGS[ch] || []).forEach(t => { if(t in tag) tag[t] += 1.2; }));
  (p.riasec || []).forEach(k => { const r = RIASEC.find(x => x.k === k); r && r.t.forEach(t => tag[t] += 2.5); });
  const graded = gradedCourses(yr);
  graded.forEach(g => g.tags.forEach(t => tag[t] += (GP[g.grade] - 2.5) * 0.8));

  const score = c => {
    const w = weights(c.tags); let sc = 0; for(const t in w) sc += w[t] * tag[t];
    const r = [];
    if(det){
      if(det.reasons[c.key]) r.push(det.reasons[c.key]);
      else { const hit = c.tags.filter(t => (det.tags[t] || 0) >= 5); if(hit.length) r.push(`작성한 글에서 ${hit.map(t => TAGS[t]).join('·')} 쪽 관심이 뚜렷하게 보여요.`); }
      const bad = c.tags.filter(t => det.avoid.includes(t));
      if(bad.length && !det.reasons[c.key]) r.push(`다만 잘 안 맞는다고 쓴 ${bad.map(t => TAGS[t]).join('·')} 분야가 섞여 있어요.`);
    } else {
      const careerHit = p.careers.filter(l => { const x = CAR_FLAT.find(y => y.l === l); return x && x.t.some(t => w[t]); });
      careerHit.forEach(l => { const x = CAR_FLAT.find(y => y.l === l); sc += x.t.includes(c.tags[0]) ? 8 : 4; });
      if(careerHit.length) r.push(`희망 진로로 고른 '${careerHit.join("', '")}'${josa(careerHit[careerHit.length - 1], '과', '와')} 가까운 분야예요.`);
      const ints = p.interests.filter(l => INT_FLAT.find(x => x.l === l).t.some(t => w[t]));
      if(ints.length) r.push(`관심 분야 '${ints.join("', '")}'${josa(ints[ints.length - 1], '과', '와')} 직접 연결돼요.`);
    }
    const ria = (p.riasec || []).map(k => RIASEC.find(x => x.k === k)).filter(x => x && x.t.some(t => w[t]));
    const mh = c.tags.filter(t => mbTags.has(t)).slice(0, 2);
    if(mh.length) r.push(`MBTI ${mb} 성향에서 흔히 이야기하는 ${mh.map(t => TAGS[t]).join('·')} 쪽과 겹쳐요. (참고용)`);
    if(ria.length) r.push(`흥미유형 ${ria.map(x => x.l.split(' ')[0]).join('·')} 성향과 맞아요.`);
    const best = graded.filter(g => GP[g.grade] >= 3.5 && g.tags.some(t => w[t])).sort((a, b) => GP[b.grade] - GP[a.grade])[0];
    if(best){ const t = best.tags.find(t => w[t]); r.push(`이수한 '${best.name}' ${best.grade} 성적을 보면 ${TAGS[t]} 쪽 기초가 탄탄한 편이에요.`); }
    const hsHit = det ? [] : p.hs.filter(l => HS.find(x => x.l === l).t.some(t => w[t]));
    if(hsHit.length) r.push(`고등학교 때 좋아한 ${hsHit.join('·')} 과목의 성향과도 잘 맞아요.`);
    if(!r.length) r.push('직접 연결되는 입력은 적지만, 기초 과목으로 충분히 준비할 수 있어요.');
    return Object.assign({}, c, {sc, r});
  };
  const own = ownCands(u, yr).map(score).sort((a, b) => b.sc - a.sc);
  const ownKeys = new Set(own.map(x => x.key));
  const pool = [...own, ...poolCands(yr).filter(c => !ownKeys.has(c.key)).map(score)].sort((a, b) => b.sc - a.sc);
  const max = Math.max(0, ...pool.map(x => x.sc));
  pool.forEach(x => x.fit = max > 0 ? Math.round(52 + 43 * Math.max(0, x.sc) / max) : 50);
  return {tag, own, pool, graded, det};
}

// 1·2트랙 조합 추천
export function combos(res, n = 3){
  const firsts = res.own.slice(0, 3), out = [];
  for(const a of firsts) for(const b of res.pool.filter(x => x.key !== a.key).slice(0, 6)){
    const overlap = a.tags.filter(t => b.tags.includes(t)).length;
    out.push({a, b, score: a.fit * 0.6 + b.fit * 0.4 + (overlap ? 2 : 0) + (a.unit !== b.unit ? 1 : 0)});
  }
  const seen = new Set();
  return out.sort((x, y) => y.score - x.score).filter(c => { const k = [c.a.key, c.b.key].sort().join('|'); if(seen.has(k)) return false; seen.add(k); return true; }).slice(0, n);
}
// 학과·전공 소속: 단일전공(78학점) 선택지
export const singleOf = res => res.own.find(x => canSingle(x.key)) || null;

export function keywordAnalyze(d){
  const pos = [d.like, d.good, d.exp, d.goal].join(' '), neg = d.avoid || '';
  const tags = {}, avoid = [], ev = [];
  for(const k in KW){
    const h = hitWords(pos, KW[k]); if(h.length){ tags[k] = Math.min(10, 4 + h.length * 3); ev.push(...h); }
    if(hitWords(neg, KW[k]).length) avoid.push(k);
  }
  avoid.forEach(k => { if(tags[k]) tags[k] = Math.max(0, tags[k] - 6); });
  const top = Object.entries(tags).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k]) => TAGS[k]);
  return {mode:'detail', source:'keyword', tags, avoid, reasons:{}, evidence:[...new Set(ev)].slice(0, 6),
    summary: top.length ? `작성한 글에서 ${top.join(', ')} 관련 표현이 가장 많이 보였어요. 경험을 조금 더 구체적으로 적어 주면 더 정확해져요.`
                        : '작성한 글에서 뚜렷한 분야 키워드를 찾지 못했어요. 좋아하는 활동이나 경험을 조금 더 구체적으로 적어 주세요.'};
}
// 영어 키워드(ai, ui, ar 등)는 단어 단위로만 찾아요. 'chart'의 ar, 'build'의 ui처럼 단어 일부가 잡히지 않게 해요.
function hitWords(text, words){
  const t = text.toLowerCase();
  return words.filter(w => /^[a-z0-9]+$/.test(w) ? new RegExp(`(^|[^a-z0-9])${w}([^a-z0-9]|$)`).test(t) : t.includes(w));
}
export const detailLen = d => Object.values(d).join('').replace(/\s/g, '').length;

let samplerP = null;
function getSampler(){
  if(!samplerP) samplerP = (window.claude && typeof window.claude.use === 'function') ? window.claude.use('sample').catch(() => null) : Promise.resolve(null);
  return samplerP;
}
export async function detailAnalyze(){
  const p = st.profile, yr = +p.entry, u = unitById(p.unit), d = p.detail;
  const kw = keywordAnalyze(d);
  const cands = ownCands(u, yr).slice(0, 60);
  const graded = gradedCourses(yr);
  const payload = {
    tags: TAGS,
    cands: cands.map(c => ({key:c.key, name:c.name, unit:candUnitLabel(c, yr), tags:c.tags})),
    student: {unit:`${COL[u.col][yr]} ${uname(u, yr)}`, entry:yr, sem:semLabel(+p.cur),
      grades: graded.map(g => `${g.name}: ${g.grade}`).join(', ') || '없음'},
    detail: d,
  };
  const sample = await getSampler();
  if(sample){
    try{ return sanitizeAI(await sample.json(buildPrompt(payload), {modelTier:'default'}), cands, kw); }
    catch(e){ if(e && e.code === 'rate_limited') return Object.assign(kw, {why:'AI 요청이 많아 잠시 키워드로 분석했어요. 조금 뒤 다시 시도해 보세요.'}); }
  }
  try{ return sanitizeAI(await callServer(payload), cands, kw); }
  catch(e){
    const c = e && e.code;
    const why = c === 'no_key' ? '서버에 AI API 키가 설정되지 않아 키워드로 분석했어요.'
      : c === 'rate_limited' || c === 'http_429' ? 'AI 요청이 많아 잠시 키워드로 분석했어요. 조금 뒤 다시 시도해 보세요.'
      : location.protocol === 'file:' ? '파일로 직접 열면 AI 서버가 없어 키워드로 분석했어요.'
      : 'AI 서버에 연결하지 못해 키워드로 분석했어요.';
    return Object.assign(kw, {why});
  }
}
