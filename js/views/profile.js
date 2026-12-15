// 내 정보 · 처음 시작 화면
import { st, save, createRoadmap, resetAll, logEvent, syncStatus } from '../store.js';
import { COL, COL_ORDER, UNITS, CHANGES as CHG, CAR_FLAT, unitById, uname, tname, avail, renamed, selectableGroups, keyName } from '../data/units.js';
import { semLabel, SEMS } from '../planner.js';
import { esc, act, onChange, onInput, rerender, toast, openModal, closeModal } from '../ui.js';

function unitOptionLabel(u, yr){
  let s = uname(u, yr);
  if(yr === 2026 && renamed(u.name)) s += ` (2027~ ${u.name[2027]})`;
  if(yr === 2027 && renamed(u.name)) s += ` (구 ${u.name[2026]})`;
  if(yr === 2027 && u.isNew) s += ' · 신설';
  if(u.aud) s += ` · ${u.aud}`;
  return s;
}
function unitInfo(u, yr){
  const pills = [`<span class="pill">${u.kind}</span>`];
  if(u.aud) pills.push(`<span class="pill aud">${u.aud}</span>`);
  if(u.isNew) pills.push('<span class="pill new">2027 신설</span>');
  if(renamed(u.name)) pills.push('<span class="pill chg">2027 명칭 변경</span>');
  if(u.y && u.y.length === 1 && u.y[0] === 2026) pills.push('<span class="pill end">2027 개편 대상</span>');
  const colChg = COL[u.col][2026] !== COL[u.col][2027] ? `<div class="cnote">단과대학이 2027학년도부터 ${COL[u.col][2027]}로 바뀌어요.</div>` : '';
  const tnotes = [...new Set(u.tracks.filter(t => avail(t, yr) && t.note).map(t => `<div class="cnote">${esc(tname(u, t, yr))}: ${esc(t.note)}</div>`))].join('');
  return `<div class="uinfo"><div class="uh"><b>${esc(COL[u.col][yr])} · ${esc(uname(u, yr))}</b>${pills.join('')}</div>
    ${u.change ? `<div class="cnote">${esc(u.change)}</div>` : ''}${colChg}${u.note ? `<div class="muted">${esc(u.note)}</div>` : ''}${tnotes}</div>`;
}
export function trackSelect(name, value, yr, exclude){
  return `<select data-ch="pf" data-k="${name}"><option value="">선택 안 함 (추천받기)</option>${selectableGroups(yr).map(g =>
    `<optgroup label="${esc(g.label)}">${g.items.filter(i => i.key !== exclude).map(i =>
      `<option value="${i.key}" ${i.key === value ? 'selected' : ''}>${esc(i.name)}${i.unit && i.unit.tracks.length ? ` · ${esc(uname(i.unit, yr))}` : ''}</option>`).join('')}</optgroup>`).join('')}</select>`;
}

export function render(){
  const p = st.profile, yr = +p.entry, u = unitById(p.unit), first = !st.roadmaps.length;
  const groups = COL_ORDER.map(col => {
    const us = UNITS.filter(x => x.col === col && avail(x, yr));
    return us.length ? `<optgroup label="${COL[col][yr]}">${us.map(x => `<option value="${x.id}" ${x.id === p.unit ? 'selected' : ''}>${esc(unitOptionLabel(x, yr))}</option>`).join('')}</optgroup>` : '';
  }).join('');
  return `
  ${first ? `<section class="onb">
    <h1>한 걸음씩, 졸업 후 5년까지 내 진로를 설계해요</h1>
    <p>소속과 희망 진로, 1·2트랙만 정하면 1~4학년 교과·비교과 로드맵 초안을 바로 만들어 드려요.</p>
    <div class="steps3">
      <div><b>① 계획수립</b>학기별 교과·비교과·학사제도·교외활동을 드래그로 배치</div>
      <div><b>② 계획실행</b>학기 중 이수 여부·학점·포인트를 체크하며 달성률 확인</div>
      <div><b>③ 공유·결과확인</b>성공 로드맵 가져오기, 상담용 리포트·포트폴리오 추출</div>
    </div></section>` : `<div class="pagehead"><h1>내 정보</h1><p>바뀐 내용은 자동으로 저장돼요.</p></div>`}
  <div class="card">
    <h2>기본 정보</h2><p class="desc">입력한 내용은 이 브라우저에만 저장돼요.</p>
    <div class="grid4">
      <div><label class="f" for="pf-name">이름(닉네임)</label><input id="pf-name" type="text" data-in="pf" data-k="name" value="${esc(p.name)}" placeholder="예: 한성이"></div>
      <div><label class="f">입학년도</label><select data-ch="pf" data-k="entry">
        <option value="2026" ${yr === 2026 ? 'selected' : ''}>2026학번</option>
        <option value="2027" ${yr === 2027 ? 'selected' : ''}>2027학번 (신입생)</option></select></div>
      <div><label class="f">현재 학기</label><select data-ch="pf" data-k="cur">${[...Array(SEMS).keys()].map(i =>
        `<option value="${i}" ${+p.cur === i ? 'selected' : ''}>${semLabel(i)} (${yr + (i >> 1)}-${i % 2 + 1})</option>`).join('')}</select></div>
      <div><label class="f">소속 학부(과)</label><select data-ch="pf" data-k="unit">${groups}</select></div>
    </div>
    ${unitInfo(u, yr)}
    <details class="more" style="margin-top:10px"><summary>2027학년도 학사구조 개편 한눈에 보기</summary>
      <table class="chg"><tr><th>구분</th><th>2026학년도</th><th>2027학년도</th><th>내용</th></tr>
      ${CHG.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>
      <p class="muted">출처: <a href="https://www.hansung.ac.kr/hansung/7573/subview.do">한성대 2027 학사구조 개편 안내</a>,
        <a href="https://www.hansung.ac.kr/hansung/6081/subview.do">대학전체 학부·트랙 목록</a></p>
    </details>
  </div>
  <div class="card">
    <h2>진로 목표와 1·2트랙</h2><p class="desc">아직 정하지 못했다면 비워 두고 <a href="#recommend">전공·트랙 추천</a>을 먼저 받아 보세요.</p>
    <div class="grid3">
      <div><label class="f" for="pf-career">희망 진로</label>
        <input id="pf-career" type="text" list="careerList" data-in="pf" data-k="career" value="${esc(p.career)}" placeholder="예: 웹 개발자">
        <datalist id="careerList">${CAR_FLAT.filter(c => c.t.length).map(c => `<option value="${esc(c.l)}">`).join('')}</datalist></div>
      <div><label class="f">1트랙 (주전공)</label>${trackSelect('t1', p.t1, yr, p.t2)}</div>
      <div><label class="f">2트랙</label>${trackSelect('t2', p.t2, yr, p.t1)}</div>
    </div>
  </div>
  <div class="row">
    ${first ? `<button class="btn ghost" data-act="pfStart" data-blank="1">빈 로드맵으로 시작</button>
      <button class="btn lime right" data-act="pfStart">로드맵 초안 만들고 시작하기 →</button>`
    : `<button class="btn danger sm" data-act="pfReset">모든 데이터 초기화</button>
       <button class="btn ghost right" data-act="pfNewRm">이 설정으로 새 로드맵 만들기</button>
       <a class="btn" href="#roadmap">내 로드맵 보기 →</a>`}
  </div>`;
}

onChange('pf', el => {
  const p = st.profile, k = el.dataset.k, v = el.value;
  if(k === 'entry'){ p.entry = +v; if(!avail(unitById(p.unit), p.entry)) p.unit = 'cse'; }
  else if(k === 'cur'){ syncStatus(p.cur, +v); p.cur = +v; }
  else if(k === 'unit'){ p.unit = v; st.analyzed = false; st.analysis = null; }
  else if(k === 't1' || k === 't2') p[k] = v || null;
  save(); rerender();
});
onInput('pf', el => { st.profile[el.dataset.k] = el.value; save(); });

act('pfStart', el => {
  const p = st.profile;
  createRoadmap({career:p.career, t1:p.t1, t2:p.t2, blank:!!el.dataset.blank});
  logEvent('onboard', el.dataset.blank ? 'blank' : 'auto');
  toast(el.dataset.blank ? '빈 로드맵을 만들었어요.' : '로드맵 초안을 만들었어요. 학기별로 고쳐 보세요!', 'ok');
  location.hash = '#roadmap';
});
act('pfNewRm', () => {
  const p = st.profile;
  createRoadmap({career:p.career, t1:p.t1, t2:p.t2});
  toast(`'${keyName(p.t1, +p.entry)}' 기준 새 로드맵을 만들었어요.`, 'ok');
  location.hash = '#roadmap';
});
act('pfReset', () => openModal(`<h3>모든 데이터를 지울까요?</h3><p>내 정보, 로드맵, 분석 결과가 모두 지워져요. 되돌릴 수 없어요.</p>
  <div class="row"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn danger sm right" data-act="pfResetGo">모두 지우기</button></div>`));
act('pfResetGo', () => { resetAll(); closeModal(); location.hash = '#profile'; rerender(); toast('초기화했어요.'); });
act('mClose', () => closeModal());
