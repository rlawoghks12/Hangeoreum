// 3순위 시스템 관리자 대시보드
// 운영 현황(로드맵·사용 기록 분석) · 데이터 관리(교육과정·비교과·졸업요건·학사 일정) · 추천 로드맵 업로드
// 학교 공식 데이터를 기본으로 쓰고, 여기서 넣은 값이 있으면 그 값이 우선이에요. 예시 데이터는 없어요.
import { st, save, publicList, uploadRecommended, removeUpload, exportData, logEvent, cloud, isConsole } from '../store.js';
import { publish, unpublish, errText, loadStats } from '../cloud.js';
import { keyName, TAGS, findCand } from '../data/units.js';
import { REQ, REQ_FIELDS, setReq, hasReq, CATS, CAT_CLS, allCourses, extras, schedule, EVENT_KINDS, importCourses, importExtras,
  addEvent, removeBy, clearKind, ownerOptions, upcoming, ddLabel, officialOn, setOfficial, reqEdited } from '../data/catalog.js';
import { SOURCES, CHECKED } from '../data/official.js';
import { stats, rates } from '../metrics.js';
import { esc, act, onChange, rerender, toast, pct, openModal, closeModal } from '../ui.js';

const yr = () => +st.profile.entry;
export const TABS = [['ops', '운영 현황'], ['courses', '교육과정'], ['extras', '비교과'], ['req', '졸업요건'], ['schedule', '학사 일정'], ['upload', '추천 로드맵']];
const VIEW_L = {home:'대시보드', roadmap:'진로로드맵', explore:'로드맵 탐색', report:'리포트', recommend:'전공·트랙 추천', admin:'관리자', profile:'내 정보'};
const EV_L = {view:'화면 조회', roadmap_create:'로드맵 생성', roadmap_edit:'로드맵 편집', item_status:'이수 상태 변경', item_edit:'항목 상세 입력',
  roadmap_import:'로드맵 가져오기', roadmap_view:'공유 로드맵 조회', roadmap_public:'공개 설정', recommend:'추천 분석', report_export:'리포트 추출', report_copy:'리포트 복사',
  onboard:'시작하기', admin_upload:'추천 로드맵 업로드', admin_data:'데이터 입력', mode:'화면 모드 변경', backup:'백업', restore:'가져오기'};
const ui = {owner:'', courseFilter:'', last:null};
const tab = () => isConsole ? (TABS.some(t => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : 'ops') : TABS.some(t => t[0] === st.ui.adminTab) ? st.ui.adminTab : 'ops';

export function render(){
  const t = tab();
  if(isConsole) return `<div class="pagehead"><h1>${TABS.find(x => x[0] === t)[1]}</h1></div>
    ${['courses', 'extras', 'req', 'schedule'].includes(t) ? `<p class="notice">여기서 바꾼 내용은 바로 모든 학생 화면에 보여요.</p>${officialCard()}` : ''}
    ${({ops:serverOps, courses:coursesTab, extras:extrasTab, req:reqTab, schedule:scheduleTab, upload:uploadTab})[t]()}`;
  return `
  <div class="pagehead"><h1>관리자</h1><span class="phase">운영</span>
    <p>학생 데이터를 분석하고, 학생 화면에 쓰일 교육과정·비교과·졸업요건·학사 일정을 넣어요. 학교 공식 데이터가 기본으로 들어 있고, 여기서 넣은 값이 우선이에요.</p></div>
  ${dataStatus()}
  ${officialCard()}
  <div class="atabs" role="tablist" aria-label="관리자 메뉴">${TABS.map(([k, l]) => `<button role="tab" aria-selected="${t === k}" class="${t === k ? 'on' : ''}" data-act="adTab" data-k="${k}">${l}</button>`).join('')}</div>
  ${({ops, courses:coursesTab, extras:extrasTab, req:reqTab, schedule:scheduleTab, upload:uploadTab})[t]()}`;
}

function dataStatus(){
  const n = [[allCourses().length, '교과목'], [extras().length, '비교과 프로그램'], [REQ_FIELDS.filter(f => REQ[f.k] !== null).length, `졸업요건 항목 (${REQ_FIELDS.length}개 중)`], [schedule().length, '학사 일정']];
  return `<div class="dstat">${n.map(([v, l]) => `<div class="${v ? '' : 'z'}"><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;
}

// 공식 데이터 출처와 켜기·끄기
function officialCard(){
  const on = officialOn();
  return `<div class="blank" style="margin:0 0 18px"><div class="row"><b>학교 공식 데이터 ${on ? '사용 중' : '꺼짐'}</b><span class="muted">${CHECKED} 확인 · 바뀔 수 있으니 학기마다 확인하세요</span>
    <button class="btn ghost sm right" data-act="adOfficial" aria-pressed="${on}">${on ? '끄기' : '켜기'}</button></div>
    <div class="muted" style="margin-top:6px">출처: ${Object.values(SOURCES).map(([l, u]) => `<a href="${u}" target="_blank" rel="noopener">${l}</a>`).join(' · ')}</div></div>`;
}
/* ---------- 운영 현황 (서버 합계) ---------- */
const UNIT_FEW = '그 밖의 소속';
function serverOps(){
  const s = cloud.stats; if(!s) return '<div class="card"><p class="loading">불러오는 중…</p></div>';
  const bars = (o, name) => { const e = Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8), m = Math.max(1, ...e.map(x => x[1]));
    return e.length ? `<div class="hbars">${e.map(([k, v]) => `<div class="b"><span>${esc(name(k))}</span><div class="pbar"><i style="width:${pct(v, m)}%"></i></div><span class="muted">${v}</span></div>`).join('')}</div>` : '<p class="blank">아직 없어요.</p>'; };
  const y = s.years || {};
  return `<div class="grid4">
    <div class="tile"><h3>회원</h3><div class="big">${s.members}</div><div class="muted">최근 7일 사용 ${s.active7}</div></div>
    <div class="tile"><h3>로드맵</h3><div class="big">${s.roadmaps}</div><div class="muted">공개 중 ${s.shared}</div></div>
    <div class="tile"><h3>평균 계획</h3><div class="big">${s.avgCredits}<small style="font-size:16px">학점</small></div><div class="muted">비교과 평균 ${s.avgPt}pt</div></div>
    <div class="tile"><h3>학번</h3><div class="big">${(y[2026] || 0) + (y[2027] || 0)}</div><div class="muted">26학번 ${y[2026] || 0} · 27학번 ${y[2027] || 0}</div></div></div>
  <div class="grid2" style="margin-top:18px">
    <div class="card"><h2>1·2트랙 선택 분포</h2><p class="desc">회원 로드맵 기준 상위 8개</p>${bars(s.tracks, k => keyName(k, yr()))}</div>
    <div class="card"><h2>소속 분포</h2><p class="desc">5명보다 적은 소속은 묶어서 보여요.</p>${bars(s.units, k => k === '_few' ? UNIT_FEW : keyName(k, yr()))}</div></div>
  <div class="card"><h2>관리자 활동 기록</h2><p class="desc">내가 하지 않은 로그인이 보이면 바로 비밀번호를 바꾸세요.</p>
    ${s.log.length ? `<div class="scroll" style="max-height:320px"><table class="tb"><tr><th>시각</th><th>관리자</th><th>한 일</th></tr>${s.log.map(l => `<tr><td class="num">${new Date(l.t).toLocaleString('ko-KR')}</td><td>${esc(l.email)}</td><td>${esc(l.what)}</td></tr>`).join('')}</table></div>` : '<p class="blank">아직 기록이 없어요.</p>'}
    <div class="row" style="margin-top:12px"><span class="muted">로그인하지 않은 학생의 로드맵은 그 학생 브라우저에만 있어서 합계에 들어가지 않아요. 이름, 이메일, 성적은 모으지 않아요.</span><button class="btn ghost sm right" data-act="adStats">새로 고침</button></div></div>`;
}
act('adStats', () => loadStats());
/* ---------- 운영 현황 ---------- */
function ops(){
  const all = publicList(), mine = st.roadmaps;
  const rms = [...all.filter(e => !e.mine).map(e => e.roadmap), ...mine];
  const ss = rms.map(r => stats(r, yr()));
  const avg = f => ss.length ? Math.round(ss.reduce((a, s) => a + f(s), 0) / ss.length) : 0;
  const cnt = {};
  rms.forEach(r => [r.t1, r.t2].filter(Boolean).forEach(k => cnt[k] = (cnt[k] || 0) + 1));
  const tops = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8), tmax = tops.length ? tops[0][1] : 1;
  const log = st.log, byEv = {}, byView = {}, hours = Array(24).fill(0), days = {};
  log.forEach(l => {
    byEv[l.ev] = (byEv[l.ev] || 0) + 1;
    if(l.ev === 'view') byView[l.d] = (byView[l.d] || 0) + 1;
    const d = new Date(l.t); hours[d.getHours()]++;
    const k = `${d.getMonth() + 1}/${d.getDate()}`; days[k] = (days[k] || 0) + 1;
  });
  const dayKeys = [...Array(14).keys()].reverse().map(n => { const d = new Date(Date.now() - n * 864e5); return `${d.getMonth() + 1}/${d.getDate()}`; });
  const dmax = Math.max(1, ...dayKeys.map(k => days[k] || 0)), hmax = Math.max(1, ...hours);
  const vmax = Math.max(1, ...Object.values(byView));
  const credit = ss.map(s => rates(s).credit).filter(v => v !== null);
  return `
  <div class="grid4">
    <div class="tile"><h3>전체 로드맵</h3><div class="big">${rms.length}</div><div class="muted">학생 ${mine.length} · 공유 ${all.filter(e => !e.mine).length}</div></div>
    <div class="tile"><h3>평균 계획 학점</h3><div class="big">${avg(s => s.total.plan)}</div><div class="muted">평균 비교과 ${avg(s => s.pt.plan)}pt</div></div>
    <div class="tile"><h3>평균 달성률</h3><div class="big">${avg(s => rates(s).items)}%</div><div class="muted">${credit.length ? `졸업학점 기준 ${Math.round(credit.reduce((a, b) => a + b, 0) / credit.length)}%` : '졸업학점 기준 미입력'}</div></div>
    <div class="tile"><h3>사용 기록</h3><div class="big">${log.length}</div><div class="muted">추천 분석 ${byEv.recommend || 0} · 가져오기 ${byEv.roadmap_import || 0}</div></div>
  </div>
  <div class="grid2" style="margin-top:18px">
    <div class="card"><h2>1·2트랙 선택 분포</h2><p class="desc">로드맵에 들어 있는 트랙 기준 상위 8개</p>
      <div class="hbars">${tops.map(([k, v]) => `<div class="b"><span>${esc(keyName(k, yr()))}</span><div class="pbar"><i style="width:${pct(v, tmax)}%"></i></div><span class="muted">${v}</span></div>`).join('') || '<p class="blank">아직 만든 로드맵이 없어요.</p>'}</div></div>
    <div class="card"><h2>화면별 사용 빈도</h2><p class="desc">어떤 기능을 많이 쓰는지</p>
      <div class="hbars">${Object.entries(byView).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="b"><span>${VIEW_L[k] || esc(k)}</span><div class="pbar lime"><i style="width:${pct(v, vmax)}%"></i></div><span class="muted">${v}</span></div>`).join('') || '<p class="blank">아직 기록이 없어요.</p>'}</div></div>
  </div>
  <div class="grid2">
    <div class="card"><h2>최근 14일 사용량</h2><div class="spark" role="img" aria-label="최근 14일 사용량 막대그래프">${dayKeys.map(k => `<i style="height:${pct(days[k] || 0, dmax)}%" title="${k}: ${days[k] || 0}건"></i>`).join('')}</div>
      <div class="spark-l"><span>${dayKeys[0]}</span><span>${dayKeys[13]}</span></div></div>
    <div class="card"><h2>사용 시점 (시간대)</h2><div class="spark" role="img" aria-label="시간대별 사용량 막대그래프">${hours.map((h, i) => `<i style="height:${pct(h, hmax)}%;background:var(--r-extra)" title="${i}시: ${h}건"></i>`).join('')}</div>
      <div class="spark-l"><span>0시</span><span>12시</span><span>23시</span></div></div>
  </div>
  <div class="card"><h2>데이터 추출</h2><p class="desc">분석 도구(엑셀 등)로 옮길 수 있게 복사해요.</p>
    <div class="row"><button class="btn ghost sm" data-act="adCsv">사용 기록 CSV 복사</button><button class="btn ghost sm" data-act="adJson">전체 데이터 JSON 복사</button></div>
    ${Object.keys(byEv).length ? `<table class="tb" style="margin-top:12px"><tr><th>기록 종류</th><th>건수</th></tr>${Object.entries(byEv).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${EV_L[k] || esc(k)}</td><td>${v}</td></tr>`).join('')}</table>` : ''}</div>`;
}

/* ---------- 교육과정 ---------- */
function ownerSelect(id, value, withAll){
  const {groups, units} = ownerOptions(yr());
  return `<select id="${id}" ${withAll ? 'data-ch="adOwnerF"' : 'data-ch="adOwner"'} aria-label="소속">
    ${withAll ? '<option value="">전체 소속</option>' : '<option value="">소속을 골라 주세요</option>'}
    <optgroup label="교양 · 일반선택"><option value="gyo" ${value === 'gyo' ? 'selected' : ''}>교양 (교양필수·일반교양)</option><option value="free" ${value === 'free' ? 'selected' : ''}>일반선택</option></optgroup>
    <optgroup label="학부 공통 (모든 트랙에 인정)">${units.map(u => `<option value="unit:${u.id}" ${value === 'unit:' + u.id ? 'selected' : ''}>${esc(keyName(u.id, yr()))} 공통</option>`).join('')}</optgroup>
    ${groups.map(g => `<optgroup label="${esc(g.label)}">${g.items.map(i => `<option value="${i.key}" ${value === i.key ? 'selected' : ''}>${esc(i.name)}</option>`).join('')}</optgroup>`).join('')}
  </select>`;
}
const ownerName = o => o === 'gyo' ? '교양' : o === 'free' ? '일반선택' : o.startsWith('unit:') ? `${keyName(o.slice(5), yr())} 공통` : keyName(o, yr());
function coursesTab(){
  const list = allCourses().filter(c => !ui.courseFilter || c.owner === ui.courseFilter);
  return `<div class="grid2">
    <div class="card"><h2>교과목 넣기</h2><p class="desc">학과 교육과정표를 엑셀에서 복사해 붙여 넣으세요. 한 줄에 과목 하나예요.</p>
      <label class="f" for="ad-owner">어느 소속의 과목인가요?</label>${ownerSelect('ad-owner', ui.owner)}
      <div class="fmt">열 순서: <code>과목명, 이수구분, 학점, 권장학년, 개설학기</code><br>
        이수구분은 ${CATS.join(' · ')} 중 하나 · 개설학기는 <code>1</code>, <code>2</code>, <code>1/2</code><br>
        첫 줄이 제목 줄(과목명…)이면 건너뛰어요. 엑셀에서 복사한 탭 구분도 돼요.</div>
      <label class="f" for="ad-csv">붙여 넣기</label>
      <textarea id="ad-csv" class="csvbox" placeholder="과목명,이수구분,학점,권장학년,개설학기"></textarea>
      <div class="row" style="margin-top:10px"><button class="btn" data-act="adCourses">교과목 넣기</button>${ui.last ? `<span class="muted">${esc(ui.last)}</span>` : ''}</div>
    </div>
    <div class="card"><div class="row"><h2 style="margin:0">등록된 교과목 <span class="muted num">${allCourses().length}</span></h2>
      <div class="right" style="width:min(260px,100%)">${ownerSelect('ad-ownerF', ui.courseFilter, true)}</div></div>
      ${list.length ? `<div class="scroll" style="max-height:520px;margin-top:10px"><table class="tb"><tr><th>과목</th><th>소속</th><th>학점</th><th>학년·학기</th><th></th></tr>
        ${list.slice(0, 300).map(c => `<tr><td><span class="cat ${CAT_CLS[c.cat]}">${c.cat}</span> ${esc(c.name)}</td><td class="muted">${esc(ownerName(c.owner))}</td><td>${c.cr}</td><td>${c.y}학년 ${c.terms.join('·')}학기</td>
          <td>${c.official ? '<span class="pill">공식</span>' : `<button class="btn danger xs" data-act="adDelC" data-id="${c.id}" aria-label="${esc(c.name)} 삭제">삭제</button>`}</td></tr>`).join('')}</table></div>
        ${list.length > 300 ? `<p class="muted">앞의 300개만 보여요. 위에서 소속을 고르면 전부 볼 수 있어요.</p>` : ''}
        ${ui.courseFilter && list.some(c => !c.official) ? `<button class="btn danger sm" style="margin-top:10px" data-act="adClearC">직접 넣은 과목 모두 삭제</button>` : ''}`
        : '<p class="blank" style="margin-top:10px">등록된 교과목이 없어요. 교과목이 없으면 학생 로드맵은 빈 칸으로 만들어지고, 학생이 직접 과목을 입력해요.</p>'}
    </div></div>`;
}

/* ---------- 비교과 ---------- */
function extrasTab(){
  const tagOpts = Object.entries(TAGS).map(([k, v]) => `<label class="chip" style="cursor:pointer"><input type="checkbox" class="sr" name="xtag" value="${k}"> ${v}</label>`).join('');
  return `<div class="grid2">
    <div class="card"><h2>비교과 프로그램 넣기</h2><p class="desc">HSP 프로그램 목록을 붙여 넣으세요. 학생 로드맵의 비교과 목록과 자동 배치에 쓰여요.</p>
      <div class="fmt">열 순서: <code>프로그램명, 포인트, 권장학년, 운영학기</code><br>권장학년을 비우거나 0이면 전 학년 대상 · 운영학기는 <code>1</code>, <code>2</code>, <code>1/2</code></div>
      <label class="f" for="ad-xcsv">붙여 넣기</label>
      <textarea id="ad-xcsv" class="csvbox" placeholder="프로그램명,포인트,권장학년,운영학기"></textarea>
      <details class="more"><summary>관련 분야 지정 (선택) — 이 분야 학생에게 먼저 추천돼요</summary><div class="chips" id="ad-xtags" style="margin-top:8px">${tagOpts}</div></details>
      <div class="row" style="margin-top:10px"><button class="btn" data-act="adExtras">프로그램 넣기</button>${ui.last ? `<span class="muted">${esc(ui.last)}</span>` : ''}</div>
    </div>
    <div class="card"><h2>등록된 프로그램 <span class="muted num">${extras().length}</span></h2>
      ${extras().length ? `<div class="scroll" style="max-height:520px"><table class="tb"><tr><th>프로그램</th><th>pt</th><th>대상</th><th></th></tr>
        ${extras().map(x => `<tr><td>${esc(x.name)}${x.tags.length ? `<div class="muted">${x.tags.map(t => TAGS[t]).join(' · ')}</div>` : ''}</td><td>${x.pt}</td><td>${x.y ? x.y + '학년' : '전 학년'} ${x.terms.join('·')}학기</td>
          <td><button class="btn danger xs" data-act="adDelX" data-id="${x.id}" aria-label="${esc(x.name)} 삭제">삭제</button></td></tr>`).join('')}</table></div>`
        : '<p class="blank">등록된 비교과 프로그램이 없어요. 없으면 학생이 비교과를 직접 입력해요.</p>'}
    </div></div>`;
}

/* ---------- 졸업요건 ---------- */
function reqTab(){
  return `<div class="card"><h2>졸업요건 기준</h2>
    <p class="desc">학사 규정의 숫자를 넣어 주세요. 기본값은 학교 공식 기준(16학번 이후, 교양은 24학번 이후)이에요. 값을 바꾸면 바꾼 값을 쓰고, 비어 있는 항목은 점검하지 않아요.</p>
    <div class="reqgrid">${REQ_FIELDS.map(f => `<div><label class="f" for="rq-${f.k}">${f.l} <span class="muted">(${f.unit})</span></label>
      <input id="rq-${f.k}" type="number" min="0" inputmode="numeric" value="${REQ[f.k] ?? ''}" placeholder="미입력">${f.hint ? `<div class="muted" style="margin-top:4px">${f.hint}</div>` : ''}</div>`).join('')}</div>
    <div class="row" style="margin-top:16px"><button class="btn" data-act="adReq">저장</button>${reqEdited() ? '<button class="btn ghost sm" data-act="adReqClear">직접 넣은 값 지우기</button>' : ''}</div></div>`;
}

/* ---------- 학사 일정 ---------- */
function scheduleTab(){
  const list = schedule(), up = new Set(upcoming(99).map(e => e.id));
  return `<div class="grid2">
    <div class="card"><h2>일정 추가</h2><p class="desc">수강신청·종강·트랙 선택 기간 같은 학사 일정을 넣으면 학생 홈에 D-day로 보여요.</p>
      <div class="sect"><label class="f" for="ev-name">일정 이름</label><input id="ev-name" type="text" maxlength="40" placeholder="일정 이름" data-enter="adEvent"></div>
      <div class="grid2"><div><label class="f" for="ev-start">시작일</label><input id="ev-start" type="date"></div><div><label class="f" for="ev-end">종료일 <span class="muted">(선택)</span></label><input id="ev-end" type="date"></div></div>
      <div class="sect"><label class="f" for="ev-kind">종류</label><select id="ev-kind">${EVENT_KINDS.map(k => `<option>${k}</option>`).join('')}</select></div>
      <button class="btn" data-act="adEvent">일정 추가</button>
    </div>
    <div class="card"><h2>등록된 일정 <span class="muted num">${list.length}</span></h2>
      ${list.length ? `<table class="tb"><tr><th>일정</th><th>기간</th><th>D-day</th><th></th></tr>${list.map(e => {
        const u = upcoming(99).find(x => x.id === e.id);
        return `<tr><td><b>${esc(e.name)}</b><div class="muted">${esc(e.kind || '')}</div></td><td class="num">${e.start}${e.end && e.end !== e.start ? `<br>~ ${e.end}` : ''}</td>
          <td>${up.has(e.id) ? `<span class="pill ${u.ongoing || u.dd <= 7 ? 'hl' : ''}">${ddLabel(u)}</span>` : '<span class="muted">지남</span>'}</td>
          <td>${e.official ? '<span class="pill">공식</span>' : `<button class="btn danger xs" data-act="adDelE" data-id="${e.id}" aria-label="${esc(e.name)} 삭제">삭제</button>`}</td></tr>`; }).join('')}</table>`
        : '<p class="blank">등록된 일정이 없어요.</p>'}
    </div></div>
  <div class="card"><h2>학사 일정 연동 활용 계획</h2><p class="desc">로드맵을 만들고 끝나지 않도록, 학사 일정에 맞춰 다시 찾아오게 해요.</p>
    <table class="tb"><tr><th>학사 일정</th><th>한걸음 활용</th></tr>
    ${[['수강신청 기간', '로드맵의 다음 학기 교과목을 수강신청 체크리스트로 안내'], ['개강', '학기 목표 작성 알림 · 이번 학기 할 일 대시보드 노출'], ['중간 · 상담 주간', '대표 로드맵 리포트를 지도교수 상담 자료로 추출'],
       ['종강', '이수 여부·최종 성적·비교과 포인트 입력 리마인드'], ['트랙 선택 기간', '1학년 대상 전공·트랙 추천과 1·2트랙 조합 비교 유도'], ['HSP 비교과 모집', '트랙·학년이 맞는 학생의 로드맵에 프로그램 추천']]
      .map(r => `<tr><td><b>${r[0]}</b></td><td class="muted">${r[1]}</td></tr>`).join('')}</table></div>`;
}

/* ---------- 추천 로드맵 업로드 ---------- */
function uploadTab(){
  const all = publicList(), mine = st.roadmaps;
  return `<div class="card"><h2>우수 · 추천 진로로드맵 업로드</h2><p class="desc">전공 트랙별 추천 로드맵이나 우수 졸업생·취업자 로드맵을 올리면 학생들의 로드맵 탐색 목록 맨 위에 보여요.</p>
    ${mine.length ? `<div class="grid4">
      <div><label class="f" for="ad-rm">올릴 로드맵</label><select id="ad-rm">${mine.map(r => `<option value="${r.id}">${esc(r.title)}</option>`).join('')}</select></div>
      <div><label class="f" for="ad-type">유형</label><select id="ad-type"><option>전공추천형</option><option>졸업동문</option><option>재학생</option></select></div>
      <div><label class="f" for="ad-career">진로</label><input id="ad-career" type="text" placeholder="진로"></div>
      <div><label class="f" for="ad-org">소속·이력</label><input id="ad-org" type="text" placeholder="소속·이력"></div></div>
      <div class="row" style="margin-top:12px"><span class="muted">실제 서비스에서는 졸업생 동의를 받은 로드맵만 올려요.</span><button class="btn right" data-act="adUp">업로드</button></div>`
      : '<p class="blank">올릴 로드맵이 없어요. ' + (isConsole ? '<a href="#roadmap">로드맵 만들기</a>에서' : '진로로드맵 화면에서') + ' 추천 로드맵을 먼저 만들어 주세요.</p>'}
    ${isConsole ? modList(all) : all.some(e => e.uploaded) ? `<table class="tb" style="margin-top:14px"><tr><th>유형</th><th>진로</th><th>트랙</th><th>조회</th><th></th></tr>${all.filter(e => e.uploaded).map(e =>
      `<tr><td>${esc(e.type)}</td><td>${esc(e.career)}</td><td>${esc(keyName(e.roadmap.t1, yr()))} + ${esc(keyName(e.roadmap.t2, yr()))}</td><td>${e.views}</td><td><button class="btn danger xs" data-act="adDel" data-id="${e.id}">내리기</button></td></tr>`).join('')}</table>` : ''}
  </div>`;
}

// 공유된 로드맵 전체 관리: 부적절한 내용이 있으면 내려요
const modList = all => `</div><div class="card"><h2>공유된 로드맵 <span class="muted num">${all.length}</span></h2><p class="desc">학생이 익명으로 공개한 것도 포함돼요. 개인정보나 부적절한 내용이 있으면 내려 주세요.</p>
  ${all.length ? `<div class="scroll" style="max-height:520px"><table class="tb"><tr><th>유형</th><th>진로</th><th>트랙</th><th>조회·가져오기</th><th></th></tr>${all.map(e => `<tr><td>${esc(e.type)}${e.uploaded ? ' <span class="pill new">추천</span>' : ''}</td><td>${esc(e.career)}</td><td>${esc(keyName(e.roadmap.t1, yr()))} + ${esc(keyName(e.roadmap.t2, yr()))}</td><td>${e.views}·${e.imports}</td>
    <td><button class="btn ghost xs" data-act="xOpen" data-id="${e.id}">보기</button> <button class="btn danger xs" data-act="adTake" data-id="${e.id}">내리기</button></td></tr>`).join('')}</table></div>` : '<p class="blank">아직 공유된 로드맵이 없어요.</p>'}`;
act('adTake', el => openModal(`<h3>이 로드맵을 내릴까요?</h3><p class="muted">학생들에게 더 이상 보이지 않아요. 올린 사람의 로드맵은 그대로 있어요.</p>
  <div class="row"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn danger sm right" data-act="adTakeGo" data-id="${el.dataset.id}">내리기</button></div>`));
act('adTakeGo', el => { unpublish(el.dataset.id).then(() => { closeModal(); toast('내렸어요.', 'ok'); rerender(); }).catch(e => { closeModal(); toast(errText(e), 'bad'); }); });

/* ---------- 액션 ---------- */
act('adOfficial', () => { setOfficial(!officialOn()); logEvent('admin_data', 'official'); save(); toast(officialOn() ? '학교 공식 데이터를 켰어요.' : '학교 공식 데이터를 껐어요. 직접 넣은 데이터만 써요.', 'ok'); rerender(); });
act('adTab', el => { st.ui.adminTab = el.dataset.k; ui.last = null; save(); rerender(); });
onChange('adOwner', el => { ui.owner = el.value; });
onChange('adOwnerF', el => { ui.courseFilter = el.value; rerender(); });
function report(r, what){
  const msg = `${what} ${r.added.length}개를 넣었어요.` + (r.errors.length ? ` 건너뛴 줄 ${r.errors.length}개` : '');
  ui.last = msg;
  if(r.errors.length) openModal(`<h3>일부 줄을 건너뛰었어요</h3><div class="meta">${esc(msg)}</div><ul class="warnlist">${r.errors.slice(0, 30).map(e => `<li class="w-w">${esc(e)}</li>`).join('')}</ul>
    <div class="row"><button class="btn sm right" data-act="mClose">확인</button></div>`);
  else toast(msg, 'ok');
}
act('adCourses', () => {
  const owner = document.getElementById('ad-owner').value, text = document.getElementById('ad-csv').value;
  if(!owner){ toast('어느 소속의 과목인지 골라 주세요.', 'bad'); document.getElementById('ad-owner').focus(); return; }
  if(!text.trim()){ toast('교육과정 표를 붙여 넣어 주세요.', 'bad'); document.getElementById('ad-csv').focus(); return; }
  ui.owner = owner;
  const c = owner.startsWith('unit:') || owner === 'gyo' || owner === 'free' ? null : findCand(owner, yr());
  const r = importCourses(text, owner, c ? c.tags : []);
  logEvent('admin_data', 'courses'); save(); report(r, '교과목'); rerender();
});
act('adExtras', () => {
  const text = document.getElementById('ad-xcsv').value;
  if(!text.trim()){ toast('비교과 목록을 붙여 넣어 주세요.', 'bad'); document.getElementById('ad-xcsv').focus(); return; }
  const tags = [...document.querySelectorAll('#ad-xtags input:checked')].map(i => i.value);
  const r = importExtras(text, tags);
  logEvent('admin_data', 'extras'); save(); report(r, '프로그램'); rerender();
});
act('adDelC', el => { removeBy('courses', el.dataset.id); save(); rerender(); });
act('adDelX', el => { removeBy('extras', el.dataset.id); save(); rerender(); });
act('adClearC', () => openModal(`<h3>'${esc(ownerName(ui.courseFilter))}' 과목을 모두 지울까요?</h3><p class="muted">이미 학생 로드맵에 들어간 과목은 남아요.</p>
  <div class="row"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn danger sm right" data-act="adClearCGo">모두 삭제</button></div>`));
act('adClearCGo', () => { const o = ui.courseFilter; clearKind('courses', c => c.owner === o); save(); closeModal(); toast('삭제했어요.'); rerender(); });
act('adReq', () => {
  const v = {}; REQ_FIELDS.forEach(f => { v[f.k] = document.getElementById('rq-' + f.k).value; });
  setReq(v); logEvent('admin_data', 'req'); save(); toast(hasReq() ? '졸업요건 기준을 저장했어요.' : '졸업요건 기준을 비웠어요.', 'ok'); rerender();
});
act('adReqClear', () => { setReq({}); save(); toast('직접 넣은 값을 지웠어요.'); rerender(); });
act('adEvent', () => {
  const name = document.getElementById('ev-name').value.trim(), start = document.getElementById('ev-start').value, end = document.getElementById('ev-end').value;
  if(!name){ toast('일정 이름을 적어 주세요.', 'bad'); document.getElementById('ev-name').focus(); return; }
  if(!start){ toast('시작일을 골라 주세요.', 'bad'); document.getElementById('ev-start').focus(); return; }
  if(end && end < start){ toast('종료일이 시작일보다 빨라요.', 'bad'); return; }
  addEvent({name:name.slice(0, 40), start, end:end || '', kind:document.getElementById('ev-kind').value});
  logEvent('admin_data', 'schedule'); save(); toast('일정을 추가했어요.', 'ok'); rerender();
});
act('adDelE', el => { removeBy('schedule', el.dataset.id); save(); rerender(); });
act('adUp', () => {
  const rm = st.roadmaps.find(r => r.id === document.getElementById('ad-rm').value); if(!rm) return;
  const meta = {type:document.getElementById('ad-type').value, career:document.getElementById('ad-career').value.trim(), org:document.getElementById('ad-org').value.trim()};
  if(cloud.on){ publish(rm, meta).then(() => { toast('추천 로드맵을 올렸어요. 모든 학생에게 보여요.', 'ok'); rerender(); }).catch(e => toast(errText(e), 'bad')); return; }
  uploadRecommended(rm, {type:document.getElementById('ad-type').value, career:document.getElementById('ad-career').value.trim(), org:document.getElementById('ad-org').value.trim()});
  toast('추천 로드맵을 올렸어요. 로드맵 탐색 맨 위에 보여요.', 'ok'); rerender();
});
act('adDel', el => { if(cloud.on){ unpublish(el.dataset.id).then(() => { toast('내렸어요.'); rerender(); }).catch(e => toast(errText(e), 'bad')); return; } removeUpload(el.dataset.id); toast('내렸어요.'); rerender(); });
async function copy(text, msg){ try{ await navigator.clipboard.writeText(text); toast(msg, 'ok'); }catch(e){ toast('복사가 막혀 있어요.', 'bad'); } }
act('adCsv', () => { logEvent('admin_export', 'csv'); copy(['time,event,detail', ...st.log.map(l => `${new Date(l.t).toISOString()},${l.ev},${String(l.d).replace(/,/g, ' ')}`)].join('\n'), '사용 기록을 CSV로 복사했어요.'); });
act('adJson', () => { logEvent('admin_export', 'json'); copy(exportData(), '전체 데이터를 JSON으로 복사했어요.'); });
