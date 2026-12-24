// 1순위 ③ 학기 중 모니터링 대시보드 (계획실행)
import { st, localAdmin, save, rep, touch, publicList, logEvent, isSimple } from '../store.js';
import { REQ, rq, CAT_CLS, isMajor, isGyo, upcoming, ddLabel } from '../data/catalog.js';
import { keyName, findCand, pairName } from '../data/units.js';
import { SEMS, termOf, semLabel, semYear, credits, points, statusFor, capOf, ptGoalOf } from '../planner.js';
import { stats, rates, cumulative } from '../metrics.js';
import { esc, act, onInput, rerender, toast, gauge, bar, pct, STATUS, STATUS_CLS } from '../ui.js';
import { findItem, pastNote, showYear } from './roadmap.js';
import { openLater } from './explore.js';
import { artSvg, themeOf, journey } from '../data/themes.js';
import { unitById, uname } from '../data/units.js';

let sel = null;   // 보고 있는 학기

// 학과별 8학기 여정: 끝낸 학기 · 지금 · 앞으로를 학과에 맞는 그림으로 보여요
const myJourney = (rm, cur) => journey(st.profile.unit, rm.sems.map((x, i) => {
  const total = x.items.length, done = x.items.filter(k => k.status === 'done').length;
  return { label:`${(i >> 1) + 1}-${(i % 2) + 1}`, name:semLabel(i), total, done, state: i === cur ? 'cur' : total && done === total ? 'done' : i < cur ? 'past' : 'next' };
}), cur);

// 학사 일정 D-day (관리자가 넣은 일정만 보여요. 없으면 안내만)
function ddayCard(){
  const ev = upcoming(4);
  const fmt = d => d.replace(/^\d{4}-/, '').replace('-', '.');
  return `<section class="card" aria-labelledby="ddH"><div class="row"><h2 id="ddH" style="margin:0">다가오는 학사 일정</h2>
      ${isSimple() || !localAdmin() ? '' : '<a class="btn ghost sm right" href="#admin" data-act="goAdminSchedule">일정 관리</a>'}</div>
    ${ev.length ? `<div class="dday" style="margin-top:12px">${ev.map(e => `<div class="dd ${e.ongoing || e.dd <= 7 ? 'soon' : ''}">
        <b>${ddLabel(e)}</b><span class="nm">${esc(e.name)}</span><span class="dt">${fmt(e.start)}${e.end && e.end !== e.start ? ` ~ ${fmt(e.end)}` : ''} · ${esc(e.kind || '')}</span></div>`).join('')}</div>`
      : '<p class="blank" style="margin:12px 0 0">등록된 학사 일정이 없어요. 학교 일정이 올라오면 여기에 D-day로 보여요.</p>'}
  </section>`;
}
act('goAdminSchedule', () => { st.ui.adminTab = 'schedule'; save(); });
const yr = () => +st.profile.entry;

export function render(){
  if(isSimple()) return simple();
  return detail();
}

function detail(){
  const rm = rep(), p = st.profile, cur = +p.cur;
  if(sel === null || sel >= SEMS) sel = cur;
  const s = stats(rm, yr()), r = rates(s), sem = rm.sems[sel];
  const ss = s.sems[sel];
  const courses = sem.items.filter(x => x.row === 'course');
  const majorCr = courses.filter(x => isMajor(x.cat)).reduce((a, x) => a + x.cr, 0);
  const gyoCr = courses.filter(x => isGyo(x.cat)).reduce((a, x) => a + x.cr, 0);
  const byRow = k => sem.items.filter(x => x.row === k);
  const outs = [...byRow('system'), ...byRow('outside')];
  const outRate = pct(outs.filter(x => x.status === 'done').length, outs.length);
  const todo = sem.items.filter(x => x.status === 'plan' || x.status === 'apply');
  const mentor = pickMentor(rm);
  const t1n = keyName(rm.t1, yr()), t2n = pairName(rm.t1, rm.t2, yr());
  const cap = capOf(sem), ptGoal = ptGoalOf(sem);
  // 기준(need)이 없으면 이수 학점만 보여요
  const kv = (l, a, need, unit = '학점', cls = '') => `<div class="kv"><span>${l}</span><b class="num">${a}${need ? `/${need}${unit} (${pct(a, need)}%)` : unit}</b></div>${need ? bar(a, need, cls) : ''}`;
  return `
  <div class="pagehead">${artSvg(p.unit)}<h1>${p.name ? esc(p.name) + '님의 ' : ''}대시보드</h1><span class="phase">계획실행</span>
    <p>대표 로드맵 <b>★ ${esc(rm.title)}</b> 기준이에요. 학기 중·종강 후에 이수 여부와 성적, 포인트를 체크하면 달성률이 바로 바뀌어요.</p></div>
  ${myJourney(rm, cur)}
  ${ddayCard()}
  <div class="dtop">
    <div class="tile navy"><h3>${sel === cur ? '재학 중' : sel < cur ? '지난 학기' : '계획 학기'} · ${semLabel(sel)} (${semYear(sel, yr())})</h3>
      <div class="muted">1트랙 <b>${esc(t1n)}</b></div><div class="muted">2트랙 <b>${esc(t2n)}</b></div>
      <div class="muted" style="margin-top:6px">희망 진로 <b>${esc(rm.career || p.career || '미정')}</b></div></div>
    <div class="tile"><h3>이번 학기 신청 학점</h3><div class="big ${cap && ss.cr > cap ? '' : 'hlv'}">${ss.cr}<span class="muted" style="font-size:15px"> ${cap ? `/ ${cap}학점` : '학점'}</span></div>
      <div class="muted">전공 ${majorCr}학점 · 교양 ${gyoCr}학점 · 기타 ${ss.cr - majorCr - gyoCr}학점</div>${cap ? bar(ss.cr, cap) : ''}</div>
    <div class="tile"><h3>교과 이수 내역 <span class="muted">(누적)</span></h3>
      ${kv('전공(1트랙)', s.t1.done, REQ.track)}${kv('전공(2트랙)', s.t2.done, REQ.track)}${kv('교양', s.gyo.done, REQ.gyo)}</div>
    <div class="tile"><h3>비교과 이수 내역</h3>
      ${kv('총점', s.pt.done, REQ.pt, 'pt', 'purple')}${kv('이번 학기 획득', ss.ptDone, ptGoal, 'pt', 'purple')}
      <div class="muted" style="margin-top:6px">평균 평점 <b>${s.gpa ?? '–'}</b> / 4.5</div></div>
  </div>

  <div class="card" id="rmNow">
    <div class="row"><h2 style="margin:0">나의 로드맵 현황</h2>
      <div class="semtabs right" role="tablist" aria-label="학기 선택">${[...Array(SEMS).keys()].map(i =>
        `<button class="${i === sel ? 'on' : ''} ${i === cur ? 'cur' : ''}" data-act="dSel" data-sem="${i}" title="${semLabel(i)}" aria-label="${semLabel(i)}">${(i >> 1) + 1}-${(i % 2) + 1}</button>`).join('')}</div></div>
    <div class="goal"><b>${semLabel(sel)} 목표</b><input type="text" data-in="dGoal" value="${esc(sem.goal)}" placeholder="예: ${esc(rm.career || '희망 진로')}를 위한 전공기초 다지기" aria-label="학기 목표"></div>
    ${monRow('교과 이수 목표', `${cap ? `${cap}학점 상한 · ` : ''}신청 ${ss.cr}학점`, courses, x => `<span class="cat ${CAT_CLS[x.cat] || 'c-free'}">${x.cat}</span>`)}
    ${monRow('비교과 이수 목표', ptGoal ? `${ptGoal}pt 획득` : `계획 ${ss.pt}pt`, byRow('extra'), x => `<b style="color:var(--r-extra)">${x.pt || 0}pt</b>`)}
    ${monRow('학사제도 활용 목표', '', byRow('system'))}
    ${monRow('교외 활동 목표', '', byRow('outside'))}
    <p class="muted" style="margin:6px 0 0">항목을 누를 때마다 계획 → 신청 → 이수 → 미이수 순서로 상태가 바뀌어요. 성적·포인트 상세는 <a href="#roadmap">진로로드맵</a>에서 입력해요.</p>
  </div>

  <div class="grid2">
    <div class="card"><h2>목표 달성 현황</h2><p class="desc">${semLabel(sel)} 기준 3개 · 로드맵 전체 1개</p>
      <div class="gauges">
        ${gauge(pct(courses.filter(x => x.status === 'done').length, courses.length), '수강과목 / 계획과목', `${courses.filter(x => x.status === 'done').length}/${courses.length}`)}
        ${gauge(pct(ss.ptDone, ptGoal || ss.pt), ptGoal ? '비교과 Pt 이수율' : '비교과 계획 대비', `${pct(ss.ptDone, ptGoal || ss.pt)}%`, 'var(--r-extra)')}
        ${gauge(outRate, '학사제도·교외 달성률', `${outRate}%`, 'var(--r-outside)')}
        ${gauge(r.items, '로드맵 전체 진행률', `${r.items}%`, 'var(--hl)')}
      </div>
      <div class="cmp" style="margin-top:12px">
        <div class="b"><span>졸업학점</span>${bar(s.total.done, REQ.total || s.total.plan)}<span class="muted num">${s.total.done}/${REQ.total || `계획 ${s.total.plan}`}</span></div>
        <div class="b"><span>비교과 포인트</span>${bar(s.pt.done, REQ.pt || s.pt.plan, 'purple')}<span class="muted num">${s.pt.done}/${REQ.pt || `계획 ${s.pt.plan}`}</span></div>
      </div>
    </div>
    <div class="card"><h2>${semLabel(sel)} 할 일</h2><p class="desc">아직 이수하지 않은 계획·신청 항목이에요. 체크하면 이수로 바뀌어요.</p>
      ${todo.length ? `<ul class="todo">${todo.slice(0, 10).map(x => `<li><input type="checkbox" data-act="dDone" data-uid="${x.uid}" aria-label="${esc(x.name)} 이수"> <span class="st ${STATUS_CLS[x.status]}">${STATUS[x.status]}</span> ${esc(x.name)} <span class="muted right">${x.row === 'course' ? x.cr + '학점' : x.row === 'extra' ? x.pt + 'pt' : ''}</span></li>`).join('')}</ul>${todo.length > 10 ? `<p class="muted">외 ${todo.length - 10}개</p>` : ''}`
        : `<p class="muted">${sem.items.length ? '이 학기 항목을 모두 끝냈어요.' : '이 학기에 계획한 항목이 없어요. <a href="#roadmap">로드맵에서 추가</a>해 보세요.'}</p>`}
    </div>
  </div>
  ${mentor ? mentorCard(rm, mentor, sel) : ''}`;
}

function monRow(title, sub, items, extra = () => ''){
  return `<div class="mon"><div class="lab"><b>${title}</b>${sub}</div>
    <div class="lst">${items.length ? items.map(x => `<button class="mitem ${x.row === 'course' ? CAT_CLS[x.cat] || 'c-free' : 'r-' + x.row}" data-act="dCycle" data-uid="${x.uid}">
      <span class="st ${STATUS_CLS[x.status]}">${STATUS[x.status]}</span>${extra(x)} ${esc(x.name)}${x.grade ? ` <b>${x.grade}</b>` : ''}</button>`).join('')
      : `<span class="muted">계획한 항목이 없어요. <a href="#roadmap">로드맵에서 추가</a></span>`}</div></div>`;
}

// 같은 1트랙(또는 진로)의 성공 로드맵을 비교 대상으로
function pickMentor(rm){
  const list = publicList().filter(e => !e.mine);
  if(rm.source){ const m = list.find(e => e.id === rm.source.id); if(m) return m; }
  return list.find(e => e.roadmap.t1 === rm.t1) || list.find(e => e.roadmap.t2 === rm.t1 || e.roadmap.t1 === rm.t2) || null;
}
function mentorCard(rm, m, i){
  const me = cumulative(rm, i), mt = cumulative(m.roadmap, i);
  const row = (l, a, b, max, unit) => `<div class="b"><span>${l}</span><div class="two">
    <i style="width:${pct(a, max)}%;background:var(--text)"></i><i style="width:${pct(b, max)}%;background:var(--hl)"></i></div><span class="muted">${a ?? '–'} / ${b ?? '–'}${unit}</span></div>`;
  return `<div class="card"><div class="row"><h2 style="margin:0">진로 멘토와 비교</h2>
    <span class="muted">${semLabel(i)}까지 누적 · <b>■ 나</b> <b style="color:var(--hl-ink)">■ ${esc(m.type)} '${esc(m.career)}'</b></span>
    <a class="btn ghost sm right" href="#explore" data-act="dMentor" data-id="${m.id}">멘토 로드맵 보기</a></div>
    <div class="cmp" style="margin-top:10px">
      ${row('계획 학점', me.cr, mt.cr, REQ.total || Math.max(me.cr, mt.cr, 1), '학점')}
      ${row('비교과 pt', me.pt, mt.pt, REQ.pt || Math.max(me.pt, mt.pt, 1), 'pt')}
      ${row('평균 평점', me.gpa, mt.gpa, 4.5, '')}
    </div></div>`;
}

/* ---------- 액션 ---------- */
act('jSem', el => {
  const i = +el.dataset.sem;
  if(isSimple()){ showYear(i >> 1); location.hash = '#roadmap'; return; }
  sel = i; rerender(); document.getElementById('rmNow').scrollIntoView({behavior:'smooth', block:'start'});
});
act('dSel', el => { sel = +el.dataset.sem; rerender(); });
onInput('dGoal', el => { const rm = rep(), i = isSimple() || sel === null ? +st.profile.cur : sel; rm.sems[i].goal = el.value; touch(rm); });
const ORDER = ['plan', 'apply', 'done', 'fail'];
act('dCycle', el => {
  const rm = rep(), f = findItem(rm, el.dataset.uid); if(!f) return;
  f.it.status = ORDER[(ORDER.indexOf(f.it.status) + 1) % ORDER.length];
  touch(rm); logEvent('item_status', f.it.status); rerender();
});
act('dDone', el => {
  const rm = rep(), f = findItem(rm, el.dataset.uid); if(!f) return;
  f.it.status = 'done'; touch(rm); logEvent('item_status', 'done');
  toast(`'${f.it.name}' 이수 완료!`, 'ok'); rerender();
});
act('dMentor', el => { openLater(el.dataset.id); });

/* ---------- 간편 모드 홈: 이번 학기 할 일 중심 ---------- */
const unitLabel = () => { const u = unitById(st.profile.unit); return u ? uname(u, yr()) : '소속 미정'; };
function ring(v, label){
  const r = 52, c = 2 * Math.PI * r;
  return `<div class="ring" role="img" aria-label="${label} ${v}%"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--track)" stroke-width="12"/>
    <circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--hl)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - v / 100)}" transform="rotate(-90 60 60)"/></svg>
    <div><b>${v}%</b><span>${label}</span></div></div>`;
}
function simple(){
  const rm = rep(), p = st.profile, cur = +p.cur, s = stats(rm, yr()), sem = rm.sems[cur], ss = s.sems[cur];
  const items = sem.items, done = items.filter(x => x.status === 'done').length;
  const list = items;  // 체크해도 순서가 바뀌지 않게 (잘못 누르는 것 방지)
  const next = cur + 1 < SEMS ? rm.sems[cur + 1].items.filter(x => x.row === 'course').map(x => x.name) : [];
  const line = (l, a, b, cls = '') => `<div class="gl"><span>${l}</span>${b ? bar(a, b, cls) : '<span class="muted">기준 미입력</span>'}<b class="num">${a}${b ? `<small>/${b}</small>` : ''}</b></div>`;
  const cap = capOf(sem), ptGoal = ptGoalOf(sem);
  return `
  <section class="hello uhero"><div>
    <span class="who">${esc(unitLabel())} · ${yr()}학번 · ${semLabel(cur)}</span>
    <h1>${p.name ? esc(p.name) + '님, ' : ''}${semLabel(cur)}도<br>한 걸음씩 가 볼까요?</h1>
    <p class="say">${themeOf(p.unit).say}</p>
    <p>★ ${esc(rm.title)} · ${items.length ? (items.length - done ? `할 일 ${items.length - done}개 남았어요` : '이번 학기 할 일을 모두 끝냈어요') : '이번 학기 계획을 채워 볼까요?'}</p>
    <div class="tags2"><span><b>1트랙</b>${esc(keyName(rm.t1, yr()))}</span><span><b>2트랙</b>${esc(pairName(rm.t1, rm.t2, yr()))}</span></div></div>
    ${artSvg(p.unit)}</section>
  ${pastNote(rm)}
  ${myJourney(rm, cur)}
  <div class="grid2">
    <div class="card nowc">
      ${ring(pct(done, items.length), '이번 학기 완료')}
      <div class="nowtxt"><h2>${semLabel(cur)} <span class="muted">${semYear(cur, yr())}</span></h2>
        <p>할 일 ${items.length}개 중 <b>${done}개</b>를 끝냈어요.</p>
        <p class="muted">신청 ${ss.cr}${cap ? `/${cap}` : ''}학점 · 비교과 ${ss.ptDone}${ptGoal ? `/${ptGoal}` : ''}pt</p>
        <input type="text" data-in="dGoal" value="${esc(sem.goal)}" placeholder="이번 학기 목표를 한 줄로 적어 보세요" aria-label="이번 학기 목표"></div>
    </div>
    <div class="card"><h2>졸업까지</h2><p class="desc">이수 완료 기준이에요.${REQ.total ? '' : ' 졸업요건 기준이 입력되면 목표와 함께 보여요.'}</p>
      ${line('졸업학점', s.total.done, REQ.total)}${line('1트랙', s.t1.done, REQ.track)}${line('2트랙', s.t2.done, REQ.track)}${line('비교과 pt', s.pt.done, REQ.pt, 'purple')}
      ${s.warns.filter(w => w.lv === 'x').length ? `<p class="cnote" style="margin-top:8px">계획에서 확인할 것이 ${s.warns.filter(w => w.lv === 'x').length}개 있어요. <a href="#" data-act="rmWarns">보고 해결하기</a></p>` : ''}</div>
  </div>
  ${ddayCard()}
  <div class="card"><div class="row"><h2 style="margin:0">이번 학기 할 일</h2><span class="muted">끝낸 항목을 체크하세요</span><a class="btn ghost sm right" href="#roadmap">+ 추가 · 수정</a></div>
    ${list.length ? `<ul class="todo big">${list.map(x => `<li class="${x.status === 'done' ? 'dn' : ''}"><input type="checkbox" data-act="hToggle" data-uid="${x.uid}" ${x.status === 'done' ? 'checked' : ''} aria-label="${esc(x.name)} 완료">
      <span class="kind k-${x.row}">${{course:'과목', extra:'비교과', system:'학사제도', outside:'교외'}[x.row]}</span> ${esc(x.name)}
      <span class="muted right">${x.row === 'course' ? x.cr + '학점' : x.row === 'extra' ? x.pt + 'pt' : ''}</span></li>`).join('')}</ul>`
      : '<p class="blank">이번 학기 계획이 비어 있어요. <a href="#roadmap">내 로드맵</a>에서 과목·비교과·활동을 넣어 보세요.</p>'}
  </div>
  ${next.length ? `<div class="card"><h2>다음 학기 미리보기 <span class="muted">${semLabel(cur + 1)}</span></h2><div class="tags">${next.map(n => `<span>${esc(n)}</span>`).join('')}</div></div>` : ''}
  <div class="row quick"><a class="btn" href="#roadmap">내 로드맵 열기</a><a class="btn ghost" href="#explore">선배 로드맵 둘러보기</a><a class="btn ghost" href="#report">상담용 리포트 만들기</a></div>`;
}
act('hToggle', el => {
  const rm = rep(), f = findItem(rm, el.dataset.uid); if(!f) return;
  f.it.status = el.checked ? 'done' : (statusFor(f.i, +st.profile.cur) === 'done' ? 'fail' : statusFor(f.i, +st.profile.cur));
  touch(rm); logEvent('item_status', f.it.status);
  if(el.checked) toast(`'${f.it.name}' 완료!`, 'ok');
  rerender();
});
