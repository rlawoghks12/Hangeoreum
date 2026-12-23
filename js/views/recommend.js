// 2순위 학과·전공·트랙 추천 + 1·2트랙 조합 비교
import { artSvg } from '../data/themes.js';
import { st, save, rep, publicList, createRoadmap, logEvent } from '../store.js';
import { TAGS, INTERESTS, HS, CAREERS, CAR_FLAT, keyName, findCand, unitById, uname, candUnitLabel, canSingle } from '../data/units.js';
import { REQ, rq, trackCourses } from '../data/catalog.js';
import { analyze, combos, detailResult, detailAnalyze, detailLen, DETAIL_Q, DETAIL_DEMO, RIASEC, MBTI_TYPES, mbtiOf } from '../analysis.js';
import { esc, josa, act, onInput, onChange, rerender, toast } from '../ui.js';

const ui = {busy:false, err:'', cmp:[null, null]};
const yr = () => +st.profile.entry;

const chipBtn = (group, l, label = l) => `<button class="chip ${st.profile[group].includes(l) ? 'on' : ''}" data-act="rcChip" data-group="${group}" data-val="${esc(l)}">${esc(label)}</button>`;
const chipGroups = (group, groups) => groups.map(g => `${g.g ? `<div class="chgrp">${g.g}</div>` : '<div style="height:6px"></div>'}<div class="chips">${g.items.map(([l]) => chipBtn(group, l)).join('')}</div>`).join('');

export function render(){
  const p = st.profile;
  const gradedN = (rep() ? rep().sems.flatMap(s => s.items).filter(x => x.row === 'course' && x.status === 'done' && x.grade).length : 0);
  return `
  <div class="pagehead">${artSvg(st.profile.unit)}<h1>전공·트랙 추천</h1><span class="phase">추천</span>
    <p>나를 이해하는 질문에 답하면 한성대에서 운영 중인 학과·트랙과 매칭하고, 1·2트랙 조합을 비교해 로드맵으로 바로 만들어요.</p></div>
  <div class="card">
    <h2>분석 방식</h2><p class="desc">대표 로드맵에 성적을 입력한 이수 과목 ${gradedN}개도 함께 반영돼요.</p>
    <div class="modes">
      <button class="mode ${p.mode === 'simple' ? 'on' : ''}" data-act="rcMode" data-m="simple"><b>간편 분석</b><span>보기에서 고르기 · 약 1분</span><small>관심 분야, 흥미유형, 좋아했던 과목, 희망 진로를 골라요.</small></button>
      <button class="mode ${p.mode === 'detail' ? 'on' : ''}" data-act="rcMode" data-m="detail"><b>상세 분석</b><span>직접 작성하기 · 약 5분</span><small>내 이야기를 글로 쓰면 AI가 읽고 근거와 함께 추천해요.</small></button>
    </div>
  </div>
  ${p.mode === 'detail' ? detailBlocks(p) : simpleBlocks(p)}
  <div class="row" style="margin-bottom:18px"><span class="err">${esc(ui.err)}</span>
    <button class="btn lime right" data-act="rcRun" ${ui.busy ? 'disabled' : ''}>${ui.busy ? 'AI가 글을 읽고 있어요…' : p.mode === 'detail' ? '상세 분석하고 추천받기 →' : '간편 분석하고 추천받기 →'}</button></div>
  <div id="rcResult">${st.analyzed ? results() : ''}</div>`;
}

function simpleBlocks(p){
  return `<div class="grid2">
    <div class="card"><h2>관심 분야</h2><p class="desc">끌리는 걸 모두 골라 주세요. 추천에 가장 크게 반영돼요.</p>${chipGroups('interests', INTERESTS)}</div>
    <div class="card">
      <h2>흥미유형 <span class="muted">(선택)</span></h2><p class="desc">고용24 직업선호도검사 등에서 받은 흥미유형(RIASEC)이 있다면 최대 2개 골라 주세요.</p>
      <div class="chips">${RIASEC.map(r => chipBtn('riasec', r.k, r.l)).join('')}</div>
      <h2 style="margin-top:18px">MBTI <span class="muted">(선택)</span></h2><p class="desc">재미로 보는 참고용이라 추천에는 아주 조금만 반영해요.</p>
      <select data-ch="rcMbti" aria-label="MBTI" style="max-width:220px"><option value="">선택 안 함</option>${MBTI_TYPES.map(m => `<option ${mbtiOf(p) === m ? 'selected' : ''}>${m}</option>`).join('')}</select>
      <h2 style="margin-top:18px">고등학교 때 좋아했던 과목</h2><p class="desc">이수 과목이 적은 신입생을 위한 보조 정보예요.</p>
      <div class="chips">${HS.map(o => chipBtn('hs', o.l)).join('')}</div>
    </div></div>
  <div class="card"><h2>희망 진로</h2><p class="desc">아직 정하지 않았다면 '아직 모르겠어요'를 골라도 괜찮아요.</p>${chipGroups('careers', CAREERS)}</div>`;
}
function detailBlocks(p){
  return `<div class="card"><div class="row"><h2 style="margin:0">나에 대해 직접 써 보기</h2>
      <span class="muted">지금까지 <b id="dlen">${detailLen(p.detail)}</b>자 · 30자 이상이면 분석해요</span>
      <button class="btn ghost sm right" data-act="rcDemo">예시 글 넣어 보기</button></div>
    <p class="desc" style="margin-top:6px">구체적인 장면을 적을수록 정확해요. 5번에 쓴 분야는 추천 점수를 낮춰요.</p>
    ${DETAIL_Q.map((q, i) => `<div class="q ${q.neg ? 'neg' : ''}"><label for="dq-${q.k}">${i + 1}. ${q.q}</label><div class="hint">${q.hint}</div>
      <textarea id="dq-${q.k}" data-in="rcDetail" data-k="${q.k}" maxlength="600" placeholder="${esc(q.ph)}">${esc(p.detail[q.k])}</textarea>
      <div class="cnt"><span data-cnt="${q.k}">${p.detail[q.k].length}</span>/600</div></div>`).join('')}
  </div>`;
}

const careersOf = c => CAR_FLAT.filter(x => x.t.length && x.t.includes(c.tags[0])).map(x => x.l);
const coreOf = key => { const own = trackCourses(key).filter(c => c.owner === key); const req = own.filter(c => c.cat === '전공필수'); return (req.length ? req : own).slice(0, 5).map(c => c.name); };
const successN = (a, b) => publicList().filter(e => !e.mine && [e.roadmap.t1, e.roadmap.t2].includes(a) && (!b || [e.roadmap.t1, e.roadmap.t2].includes(b))).length;

function results(){
  const p = st.profile, res = analyze(p), det = detailResult(p);
  const tags = Object.entries(res.tag).filter(([k, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const tmax = tags.length ? tags[0][1] : 1;
  const top = res.own[0], u = unitById(p.unit);
  const tA = tags[0] ? TAGS[tags[0][0]] : '', tB = tags[1] ? TAGS[tags[1][0]] : '';
  const intro = p.name ? `${esc(p.name)}님이 입력한 내용을 보면` : '입력한 내용을 보면';
  let aiText = !tags.length ? `${intro} 아직 뚜렷한 방향이 보이지 않아요. 관심 분야를 몇 개 더 골라 주세요.`
    : `${intro} <b>${tA}</b>${tB ? `${josa(tA, '과', '와')} <b>${tB}</b>` : ''} 쪽에 관심과 강점이 모여 있어요. <b>${esc(top.name)}</b>${josa(top.name, '을', '를')} 1트랙 후보로 두고, 아래 조합 비교로 2트랙까지 정해 보세요.`;
  if(det && tags.length) aiText = esc(det.summary);
  const aiLabel = det ? (det.source === 'ai' ? '상세 분석 · AI가 글을 읽고 작성' : `상세 분석 · 키워드 분석${det.why ? ` (${esc(det.why)})` : ''}`) : '간편 분석 · 규칙 기반 문구';
  const cb = combos(res);
  if(!ui.cmp[0] && !ui.cmp[1]){ ui.cmp = [p.t1 ? {a:p.t1, b:p.t2} : null, cb[0] ? {a:cb[0].a.key, b:cb[0].b.key} : null]; }
  const t1List = res.own.slice(0, u.kind === '자율전공' ? 6 : 3);
  const t2List = res.pool.filter(x => x.key !== p.t1 || canSingle(x.key)).slice(0, 6);
  return `
  ${det && det.stale ? `<div class="notice">작성한 글이 바뀌었어요. 다시 분석하면 추천이 새로 계산돼요.</div>` : ''}
  <div class="grid2">
    <div class="card"><h2>내 강점 분석</h2><p class="desc">${det ? '작성한 글' : '선택한 항목'}${res.graded.length ? `과 이수 과목 성적 ${res.graded.length}개` : ''}를 합쳐 계산했어요.</p>
      <div class="bars">${tags.length ? tags.map(([k, v]) => `<div class="b"><span>${TAGS[k]}</span><div class="pbar"><i style="width:${Math.round(v / tmax * 100)}%"></i></div><span class="muted">${Math.round(v / tmax * 100)}</span></div>`).join('') : '<p class="muted">입력한 정보가 부족해요.</p>'}</div>
      ${det && det.evidence && det.evidence.length ? `<div class="ev">${det.evidence.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}</div>
    <div class="card ai"><div class="who"><span class="dot">AI</span>어드바이저 코멘트 <small>· ${aiLabel}</small></div><p style="margin:0">${aiText}</p></div>
  </div>
  <h2 style="margin:18px 0 10px">${u.kind === '자율전공' ? '학교 전체에서 추천하는 트랙·학과' : u.kind === '학과' ? '내 전공 적합도' : `${esc(uname(u, yr()))} 안에서 1트랙 추천`}</h2>
  <div class="grid3">${t1List.map((x, i) => tcard(x, i)).join('')}</div>
  <div class="card"><h2>2트랙 후보</h2><p class="desc">학교 전체 학과·트랙 중 잘 맞는 곳이에요. 이수 조건은 학사 규정을 확인하세요.</p>
    <div class="scroll"><table class="tb"><tr><th>트랙·학과</th><th>소속</th><th>적합도</th><th>이유</th><th></th></tr>
    ${t2List.map(x => `<tr><td><b>${esc(x.name)}</b></td><td class="muted">${esc(candUnitLabel(x, yr()))}</td><td><b>${x.fit}%</b></td><td class="muted">${esc(x.r[0])}</td>
      <td style="white-space:nowrap"><button class="btn ghost xs" data-act="rcSet" data-k="t2" data-key="${x.key}">2트랙으로</button></td></tr>`).join('')}</table></div></div>
  <div class="card"><h2>추천 1·2트랙 조합</h2><p class="desc">1트랙 적합도 60% + 2트랙 40%에, 관련 분야가 이어지는지와 학부 간 융합 여부를 더해 골랐어요.</p>
    <div class="grid3">${cb.map((c, i) => `<div class="tile"><span class="rank">${i + 1}순위 조합</span>
      <div style="margin:4px 0"><span class="pill t1">1트랙</span> <b>${esc(c.a.name)}</b></div><div><span class="pill t2">2트랙</span> <b>${esc(c.b.name)}</b></div>
      <div class="muted" style="margin:6px 0">같은 조합 성공 로드맵 ${successN(c.a.key, c.b.key)}개</div>
      <div class="row"><button class="btn ghost sm" data-act="rcCmp" data-a="${c.a.key}" data-b="${c.b.key}">비교에 담기</button>
        <button class="btn sm" data-act="rcBuild" data-a="${c.a.key}" data-b="${c.b.key}">로드맵 만들기</button></div></div>`).join('')}</div></div>
  ${compareCard(res)}`;
}
function tcard(x, i){
  return `<div class="card tcard ${i === 0 ? 'first' : ''}"><span class="rank">${i + 1}순위 추천</span><h2>${esc(x.name)}</h2>
    <div class="muted">${esc(candUnitLabel(x, yr()))}</div><div class="fit">${x.fit}%<small>적합도</small></div>
    <ul>${x.r.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
    ${x.track && x.track.note ? `<div class="cnote">${esc(x.track.note)}</div>` : ''}
    <div class="tags">${x.tags.map(t => `<span>${TAGS[t]}</span>`).join('')}</div>
    <div class="acts"><button class="btn ${i === 0 ? 'lime' : 'ghost'} sm" data-act="rcSet" data-k="t1" data-key="${x.key}">1트랙으로</button>
      <button class="btn ghost sm" data-act="rcSet" data-k="t2" data-key="${x.key}">2트랙으로</button></div></div>`;
}
function compareCard(res){
  const fitOf = key => { const x = res.pool.find(c => c.key === key); return x ? x.fit + '%' : '-'; };
  const cols = ui.cmp.map((c, i) => c ? c : null);
  const cell = (c, f) => c ? f(c) : '<span class="muted">조합을 담아 주세요</span>';
  const rowsDef = [
    ['1트랙', c => `<b>${esc(keyName(c.a, yr()))}</b> <span class="muted">${fitOf(c.a)}</span>`],
    ['2트랙', c => c.b ? `<b>${esc(keyName(c.b, yr()))}</b> <span class="muted">${fitOf(c.b)}</span>` : '<span class="muted">미정</span>'],
    ['관련 분야', c => `<div class="tags">${[...new Set([...(findCand(c.a, yr())?.tags || []), ...(c.b ? findCand(c.b, yr())?.tags || [] : [])])].map(t => `<span>${TAGS[t]}</span>`).join('')}</div>`],
    ['졸업 후 진로', c => esc([...new Set([...careersOf(findCand(c.a, yr())), ...(c.b ? careersOf(findCand(c.b, yr())) : [])])].slice(0, 5).join(', ') || '-')],
    ['1트랙 핵심 과목', c => esc(coreOf(c.a).join(', ')) || '<span class="muted">교과목 데이터 없음</span>'],
    ['2트랙 핵심 과목', c => c.b ? esc(coreOf(c.b).join(', ')) || '<span class="muted">교과목 데이터 없음</span>' : '–'],
    ['졸업요건', () => REQ.total || REQ.track || REQ.gyo ? `트랙별 전공 ${rq(REQ.track, '학점')} · 교양 ${rq(REQ.gyo, '학점')} · 총 ${rq(REQ.total, '학점')}` : '<span class="muted">기준 미입력</span>'],
    ['성공 로드맵', c => `${successN(c.a, c.b)}개 <a href="#explore">탐색에서 보기</a>`],
  ];
  return `<div class="card"><h2>1·2트랙 조합 비교</h2><p class="desc">교육 분야, 졸업 후 진로, 핵심 커리큘럼, 졸업요건을 나란히 비교해요. 왼쪽은 내 정보의 현재 조합이에요.</p>
    <div class="scroll"><table class="cmp2" style="min-width:520px"><tr><th></th>${cols.map((c, i) => `<th style="width:auto">${i === 0 ? '현재 조합' : '비교 조합'}</th>`).join('')}</tr>
    ${rowsDef.map(([l, f]) => `<tr><th>${l}</th>${cols.map(c => `<td>${cell(c, f)}</td>`).join('')}</tr>`).join('')}
    <tr><th></th>${cols.map((c, i) => `<td>${c ? `<button class="btn sm" data-act="rcBuild" data-a="${c.a}" data-b="${c.b || ''}">이 조합으로 로드맵 만들기</button>` : ''}</td>`).join('')}</tr></table></div></div>`;
}

/* ---------- 액션 ---------- */
act('rcMode', el => { st.profile.mode = el.dataset.m; ui.err = ''; save(); rerender(); });
act('rcChip', el => {
  const arr = st.profile[el.dataset.group], v = el.dataset.val, k = arr.indexOf(v);
  if(k > -1) arr.splice(k, 1);
  else { if(el.dataset.group === 'riasec' && arr.length >= 2) arr.shift(); arr.push(v); }
  ui.err = ''; save(); rerender();
});
act('rcDemo', () => { st.profile.detail = Object.assign({}, DETAIL_DEMO); save(); rerender(); });
onInput('rcDetail', el => {
  const k = el.dataset.k; st.profile.detail[k] = el.value;
  if(st.analysis && st.analysis.mode === 'detail') st.analysis.stale = true;
  const c = document.querySelector(`[data-cnt="${k}"]`); if(c) c.textContent = el.value.length;
  const t = document.getElementById('dlen'); if(t) t.textContent = detailLen(st.profile.detail);
  save();
});
act('rcRun', async () => {
  const p = st.profile;
  if(ui.busy) return;
  if(p.mode === 'simple'){
    if(!p.interests.length && !p.careers.length && !p.riasec.length && !mbtiOf(p)){ ui.err = '관심 분야, 흥미유형, MBTI, 희망 진로 중 하나 이상 골라 주세요.'; rerender(); return; }
    st.analysis = {mode:'simple'};
  } else {
    if(detailLen(p.detail) < 30){ ui.err = '상세 분석은 전체 30자 이상 써야 해요.'; rerender(); return; }
    ui.busy = true; ui.err = ''; rerender();
    try{ st.analysis = await detailAnalyze(); } finally { ui.busy = false; }
  }
  st.analyzed = true; ui.err = ''; ui.cmp = [null, null]; logEvent('recommend', p.mode); save(); rerender();
  const r = document.getElementById('rcResult'); if(r) r.scrollIntoView({behavior:'smooth', block:'start'});
});
act('rcSet', el => {
  const p = st.profile, k = el.dataset.k, key = el.dataset.key;
  p[k] = key; if(!canSingle(key)){ if(k === 't1' && p.t2 === key) p.t2 = null; if(k === 't2' && p.t1 === key) p.t1 = null; }
  ui.cmp[0] = p.t1 ? {a:p.t1, b:p.t2} : null;
  save(); toast(`${k === 't1' ? '1트랙' : '2트랙'}을 '${keyName(key, yr())}'(으)로 정했어요.`, 'ok'); rerender();
});
act('rcCmp', el => { ui.cmp[1] = {a:el.dataset.a, b:el.dataset.b}; rerender(); toast('비교 표에 담았어요.'); });
act('rcBuild', el => {
  const p = st.profile, a = el.dataset.a, b = el.dataset.b || null;
  p.t1 = a; p.t2 = b;
  if(!p.career){ const c = p.careers.find(x => x !== '아직 모르겠어요'); if(c) p.career = c; }
  save();
  createRoadmap({career:p.career, t1:a, t2:b});
  toast('이 조합으로 로드맵 초안을 만들었어요.', 'ok');
  location.hash = '#roadmap';
});

onChange('rcMbti', el => { st.profile.mbti = el.value; save(); });
