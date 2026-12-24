// 간편 모드: 3단계로 시작하기 (소속 → 관심사 → 추천 1·2트랙 조합 → 로드맵 생성)
// 로드맵이 이미 있으면 "트랙 다시 추천받기"로 쓰여요 (2단계부터).
import { st, save, createRoadmap, logEvent, syncStatus, cloud } from '../store.js';
import { COL, COL_ORDER, UNITS, CAR_FLAT, unitById, uname, avail, keyName, candUnitLabel } from '../data/units.js';
import { semLabel, SEMS } from '../planner.js';
import { hasCourses } from '../data/catalog.js';
import { analyze, combos, singleOf, detailAnalyze, detailLen, detailResult, MBTI_TYPES, mbtiOf } from '../analysis.js';
import { esc, act, onChange, onInput, rerender, toast } from '../ui.js';
import { trackSelect } from './profile.js';
import { themeOf, artSvg, stairsSvg } from '../data/themes.js';

// 신입생이 고르기 쉬운 대표 관심사 16개
const QUICK = ['웹사이트 만들기','앱 만들기','데이터 분석','인공지능','해킹·보안','게임·그래픽','전자·반도체','기계·로봇',
  'UX/UI·시각디자인','영상·애니메이션','패션','글쓰기·콘텐츠 기획','영어·외국어','경영·마케팅','경제·투자','법·행정·정책'];
const MAX = 3;
let step = 1, manual = false, write = false, busy = false;
const loginHint = () => cloud.on && !cloud.user && !st.roadmaps.length ? '<p class="authfoot">이미 계정이 있나요? <a href="#account">로그인</a></p>' : '';
export function enter(){ step = st.roadmaps.length ? 2 : 1; manual = false; write = st.profile.mode === 'detail'; }
const yr = () => +st.profile.entry;

function dots(){
  const n = st.roadmaps.length ? [2, 3] : [1, 2, 3];
  const label = {1:'소속', 2:'관심사', 3:'트랙 고르기'};
  return `<div class="wdots">${n.map(i => `<span class="${i === step ? 'on' : i < step ? 'done' : ''}">${i < step ? '✓' : n.indexOf(i) + 1} ${label[i]}</span>`).join('<i></i>')}</div>`;
}

export function render(){
  const again = st.roadmaps.length > 0;
  return `<section class="wiz ${again ? '' : 'first'}">
    ${again ? `<div class="pagehead"><h1>트랙 다시 추천받기</h1><p>관심사를 고르면 잘 맞는 1·2트랙 조합을 추천하고, 새 로드맵으로 만들어 드려요. 지금 로드맵은 그대로 남아요.</p></div>`
      : step > 1 ? '<h1 class="sr">한걸음 시작하기</h1>' : `<div class="wtop"><div class="hero"><h1>한 걸음씩,<br><em>졸업 후 5년</em>까지</h1><p>3가지만 알려 주면 나에게 맞는 1·2트랙 조합을 추천하고, 1~4학년 로드맵을 만들어 드려요. 약 1분 걸려요.</p></div>${stairsSvg()}</div>`}
    ${dots()}
    <div class="card wcard">${step === 1 ? step1() : step === 2 ? step2() : step3()}</div>
    ${!again && step === 1 ? '<p class="muted" style="text-align:center">모든 항목을 직접 정하고 싶다면 위쪽 <b>상세</b> 모드에서 시작할 수 있어요.</p>' : ''}
  </section>`;
}

function step1(){
  const p = st.profile, y = yr();
  const groups = COL_ORDER.map(col => {
    const us = UNITS.filter(x => x.col === col && avail(x, y));
    return us.length ? `<optgroup label="${COL[col][y]}">${us.map(x => `<option value="${x.id}" ${x.id === p.unit ? 'selected' : ''}>${esc(uname(x, y))}${x.aud ? ` · ${x.aud}` : ''}</option>`).join('')}</optgroup>` : '';
  }).join('');
  const tiles = UNITS.filter(x => !x.aud && avail(x, y)).map(x => { const t = themeOf(x.id), on = x.id === p.unit;
    return `<button class="utile" style="--c:${t.c}" data-act="wUnit" data-id="${x.id}" aria-pressed="${on}"><span class="ud" style="--th:${t.c}" aria-hidden="true"><svg viewBox="0 0 40 40">${t.m}</svg></span>${esc(uname(x, y))}</button>`; }).join('');
  const cu = unitById(p.unit);
  return `<h2>어느 학부(과)에 다니고 있나요?</h2><p class="desc">학과마다 색, 그림, 화면 모양이 달라요. 골라서 바로 확인해 보세요.</p>
    <div class="utiles" role="group" aria-label="학부(과) 고르기">${tiles}</div>
    <div class="wform">
      <label class="f" for="w-unit">목록에서 찾기 <span class="muted">(외국인 유학생·성인학습자·계약학과 포함)</span></label><select id="w-unit" data-ch="w1" data-k="unit">${groups}</select>
      <div class="grid2">
        <div><label class="f" for="w-entry">학번</label><select id="w-entry" data-ch="w1" data-k="entry"><option value="2026" ${y === 2026 ? 'selected' : ''}>2026학번</option><option value="2027" ${y === 2027 ? 'selected' : ''}>2027학번 (신입생)</option></select></div>
        <div><label class="f" for="w-cur">지금 학기</label><select id="w-cur" data-ch="w1" data-k="cur">${[...Array(SEMS).keys()].map(i => `<option value="${i}" ${+p.cur === i ? 'selected' : ''}>${semLabel(i)}</option>`).join('')}</select></div>
      </div>
      <label class="f" for="w-name">이름 또는 닉네임 <span class="muted">(선택)</span></label><input id="w-name" type="text" data-in="w1" data-k="name" value="${esc(p.name)}" placeholder="예: 한성이">
    </div>
    ${cu ? `<div class="uchosen uhero">${artSvg(p.unit)}<span><b>${esc(uname(cu, y))} · ${y}학번 · ${semLabel(+p.cur)}</b>로 시작해요<br><span class="say">${themeOf(p.unit).say}</span></span></div>` : ''}
    <div class="row wnav"><button class="btn lime right" data-act="wGo" data-to="2">다음 →</button></div>${loginHint()}`;
}

function step2(){
  const p = st.profile, picked = p.interests.filter(l => QUICK.includes(l));
  const way = `<div class="ways" role="group" aria-label="추천받는 방법"><button class="way ${write ? '' : 'on'}" data-act="wWay" data-w="" aria-pressed="${!write}"><b>관심사 고르기</b><span>빠르게, 약 30초</span></button>
    <button class="way ${write ? 'on' : ''}" data-act="wWay" data-w="1" aria-pressed="${write}"><b><i class="aib">AI</i> 글로 쓰기</b><span>내 이야기를 AI가 읽고 추천</span></button></div>`;
  const back = st.roadmaps.length ? '<a class="btn ghost" href="#roadmap">취소</a>' : '<button class="btn ghost" data-act="wGo" data-to="1">← 이전</button>';
  if(write) return `<h2>나에 대해 편하게 적어 주세요</h2>${way}
    <label class="f" for="w-like">좋아하는 것, 잘하는 것, 해 본 경험, 되고 싶은 모습</label>
    <textarea id="w-like" rows="6" maxlength="600" data-in="wText" data-k="like" ${busy ? 'disabled' : ''} placeholder="예: 유튜브를 보면서 홈페이지를 만들어 보고 있어요. 정보 과목이 제일 재밌었고, 축제 때 홍보 페이지를 만들었어요. 많은 사람이 쓰는 서비스를 만들고 싶어요.">${esc(p.detail.like)}</textarea>
    <label class="f" for="w-avoid" style="margin-top:12px">피하고 싶은 것 <span class="muted">(선택)</span></label>
    <input id="w-avoid" type="text" maxlength="200" data-in="wText" data-k="avoid" value="${esc(p.detail.avoid)}" ${busy ? 'disabled' : ''} placeholder="예: 회로나 하드웨어는 잘 안 맞아요">
    <p class="muted" style="margin:8px 0 0"><b id="w-len">${detailLen(p.detail)}</b>자 · 30자 이상 써 주세요. 쓴 글은 추천을 위해 AI(Claude)로 보내져요. 이름·연락처 같은 개인정보는 쓰지 마세요.</p>
    <div class="row wnav">${back}<button class="btn lime right" id="w-ai" data-act="wAI" ${busy || detailLen(p.detail) < 30 ? 'disabled' : ''}>${busy ? 'AI가 글을 읽고 있어요…' : 'AI 추천 받기 →'}</button></div>`;
  return `<h2>요즘 관심 있는 걸 골라 주세요</h2>${way}<p class="desc">최대 ${MAX}개까지 고를 수 있어요. (${picked.length}/${MAX})</p>
    <div class="chips wchips">${QUICK.map(l => `<button class="chip ${picked.includes(l) ? 'on' : ''}" data-act="wChip" data-val="${esc(l)}">${esc(l)}</button>`).join('')}</div>
    <label class="f" for="w-mbti" style="margin-top:18px">MBTI <span class="muted">(선택 · MBTI만 골라도 추천받을 수 있어요)</span></label>
    <select id="w-mbti" data-ch="wMbti" style="max-width:220px"><option value="">선택 안 함</option>${MBTI_TYPES.map(m => `<option ${mbtiOf(p) === m ? 'selected' : ''}>${m}</option>`).join('')}</select>
    <p class="muted" style="margin:6px 0 0">MBTI는 재미로 보는 참고용이에요. 관심사를 함께 고르면 더 잘 맞아요.</p>
    <label class="f" for="w-career" style="margin-top:18px">되고 싶은 직업이 있나요? <span class="muted">(선택)</span></label>
    <input id="w-career" type="text" list="wCareers" data-in="w2" value="${esc(p.career)}" placeholder="예: 웹 개발자 · 아직 몰라도 괜찮아요">
    <datalist id="wCareers">${CAR_FLAT.filter(c => c.t.length).map(c => `<option value="${esc(c.l)}">`).join('')}</datalist>
    <div class="row wnav">${st.roadmaps.length ? '<a class="btn ghost" href="#roadmap">취소</a>' : '<button class="btn ghost" data-act="wGo" data-to="1">← 이전</button>'}
      <button class="btn ghost sm right" data-act="wManual">트랙을 이미 정했어요</button>
      <button class="btn lime" data-act="wGo" data-to="3" ${picked.length || mbtiOf(p) ? '' : 'disabled'}>추천 받기 →</button></div>`;
}

function step3(){
  const p = st.profile;
  if(manual) return `<h2>1·2트랙을 직접 골라 주세요</h2><p class="desc">2트랙은 나중에 정해도 괜찮아요.</p>
    <div class="grid2"><div><label class="f">1트랙</label>${trackSelect('t1', p.t1, yr(), p.t2).replace('data-ch="pf"', 'data-ch="w3"')}</div>
      <div><label class="f">2트랙</label>${trackSelect('t2', p.t2, yr(), p.t1).replace('data-ch="pf"', 'data-ch="w3"')}</div></div>
    <div class="row wnav"><button class="btn ghost" data-act="wGo" data-to="2">← 관심사로 추천받기</button>
      <button class="btn lime right" data-act="wStart" data-a="${p.t1 || ''}" data-b="${p.t2 || ''}" ${p.t1 ? '' : 'disabled'}>이 트랙으로 시작 →</button></div>`;
  const res = analyze(p), cb = combos(res, 3), det = detailResult(p), one = singleOf(res);
  const ai = det ? `<div class="aisum"><span class="aib">${det.source === 'ai' ? 'AI' : '키워드'}</span><div><p>${esc(det.summary)}</p>${det.evidence.length ? `<p class="muted">참고한 표현: ${det.evidence.map(e => `“${esc(e)}”`).join(', ')}</p>` : ''}${det.why ? `<p class="muted">${esc(det.why)}</p>` : ''}</div></div>` : '';
  return `<h2>이런 조합은 어때요?</h2>${ai}<p class="desc">${det ? '쓴 글' : '고른 관심사'}${p.career ? `와 희망 직업 '${esc(p.career)}'` : ''}에 맞춰 추천했어요. 하나를 고르면 로드맵 초안이 만들어져요.</p>
    <div class="wcombo">${cb.map((c, i) => `<button class="wpick ${i === 0 ? 'best' : ''}" data-act="wStart" data-a="${c.a.key}" data-b="${c.b.key}">
      ${i === 0 ? '<span class="rank">가장 잘 맞아요</span>' : ''}
      <div><span class="pill t1">1트랙</span> <b>${esc(c.a.name)}</b> <span class="muted">적합도 ${c.a.fit}%</span></div>
      <div><span class="pill t2">2트랙</span> <b>${esc(c.b.name)}</b> <span class="muted">적합도 ${c.b.fit}%</span></div>
      <small>${esc(c.a.r[0])}</small><small class="muted">${esc(candUnitLabel(c.b, yr()))}</small>
      <span class="go">이 조합으로 시작 →</span></button>`).join('')}
      ${one ? `<button class="wpick" data-act="wStart" data-a="${one.key}" data-b="${one.key}"><div><span class="pill t1">단일전공</span> <b>${esc(one.name)}</b></div>
        <small>2트랙 없이 우리 ${one.key.startsWith('hum_art') ? '전공' : '학과'}만 깊게 배워요 (전공 78학점).</small><span class="go">단일전공으로 시작 →</span></button>` : ''}</div>
    <div class="row wnav"><button class="btn ghost" data-act="wGo" data-to="2">← 관심사 바꾸기</button>
      <button class="btn ghost sm right" data-act="wManual">직접 고를게요</button>
      ${st.roadmaps.length ? '' : '<button class="btn ghost sm" data-act="wStart" data-a="" data-b="">아직 모르겠어요 (나중에 정하기)</button>'}</div>`;
}

onChange('w1', el => {
  const p = st.profile, k = el.dataset.k;
  if(k === 'entry'){ p.entry = +el.value; if(p.entry === 2027 && +p.cur){ syncStatus(+p.cur, 0); p.cur = 0; }   // 신입생은 1학년 1학기부터
    if(!avail(unitById(p.unit), p.entry)) p.unit = 'cse'; }
  else if(k === 'cur'){ syncStatus(p.cur, +el.value); p.cur = +el.value; }
  else if(k === 'unit'){ p.unit = el.value; p.t1 = null; p.t2 = null; }
  save(); rerender();
});
onInput('w1', el => { st.profile[el.dataset.k] = el.value; save(); });
onInput('w2', el => { st.profile.career = el.value; save(); });
onChange('w3', el => { st.profile[el.dataset.k] = el.value || null; save(); rerender(); });
act('wUnit', el => { const p = st.profile; if(p.unit === el.dataset.id) return; p.unit = el.dataset.id; p.t1 = null; p.t2 = null; save(); rerender(); document.querySelector(`[data-act=wUnit][data-id="${p.unit}"]`)?.focus(); });
act('wGo', el => { step = +el.dataset.to; if(step === 3) manual = false; rerender(); window.scrollTo(0, 0); });
act('wWay', el => { write = !!el.dataset.w; st.profile.mode = write ? 'detail' : 'simple'; save(); rerender(); });
onInput('wText', el => {
  const d = st.profile.detail; d[el.dataset.k] = el.value; save();
  const n = detailLen(d); document.getElementById('w-len').textContent = n; document.getElementById('w-ai').disabled = n < 30;
});
act('wAI', async () => {
  if(busy || detailLen(st.profile.detail) < 30) return;
  busy = true; st.profile.mode = 'detail'; rerender();
  try{ st.analysis = await detailAnalyze(); st.analyzed = true; logEvent('recommend', 'start_ai'); } finally { busy = false; }
  save(); step = 3; manual = false; rerender(); window.scrollTo(0, 0);
});
act('wManual', () => { manual = true; step = 3; rerender(); });
onChange('wMbti', el => { const p = st.profile; p.mbti = el.value; p.mode = 'simple'; st.analysis = {mode:'simple'}; st.analyzed = true; save(); rerender(); });
act('wChip', el => {
  const p = st.profile, v = el.dataset.val;
  p.interests = p.interests.filter(l => QUICK.includes(l));
  const k = p.interests.indexOf(v);
  if(k > -1) p.interests.splice(k, 1);
  else { if(p.interests.length >= MAX){ toast(`최대 ${MAX}개까지 고를 수 있어요.`, 'bad'); return; } p.interests.push(v); }
  p.mode = 'simple'; st.analysis = {mode:'simple'}; st.analyzed = true;
  save(); rerender();
});
act('wStart', el => {
  const p = st.profile, a = el.dataset.a || null, b = el.dataset.b || null, again = st.roadmaps.length > 0;
  p.t1 = a; p.t2 = b;
  const rm = createRoadmap({career:p.career, t1:a, t2:b});
  if(again) st.repId = rm.id;
  save(); logEvent('onboard', again ? 'again' : 'wizard');
  const empty = a && !hasCourses(a) ? ' 교과목 데이터가 아직 없어 빈 칸에서 시작해요.' : '';
  toast((again ? `새 로드맵을 만들어 대표로 정했어요.` : `${a ? keyName(a, yr()) : '트랙 미정'} 로드맵을 만들었어요!`) + empty, 'ok');
  if(location.hash === '#home') rerender(); else location.hash = '#home';
});
