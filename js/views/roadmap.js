// 1순위 ① 진로로드맵 계획수립 보드
import { artSvg } from '../data/themes.js';
// 1~4학년 8학기 × (교과목 · 비교과 · 학사제도 · 교외활동) + 졸업 후 5년
import { st, save, active, rep, uid, touch, createRoadmap, cloneRoadmap, deleteRoadmap, logEvent, isSimple, cloud } from '../store.js';
import { togglePublic } from '../cloud.js';
import { REQ, rq, hasReq, isMajor, CATS, CAT_CLS, ROWS, catalogFor, courseById, extras, extraById, SYSTEMS, OUTSIDES, hasCourses, sameCourse, otherCourses, nameHas, myGyoTerm, officialOn } from '../data/catalog.js';
import { GYO_RULE_YEAR, SOURCES } from '../data/official.js';
import { uname, keyName, canSingle, pairName } from '../data/units.js';
import './taken.js';
import { SEMS, termOf, semLabel, semYear, credits, points, courseItem, extraItem, freeItem, autoFill, statusFor, capOf, ptGoalOf, EVS, cleanW, seasonName, seasonCredits, AREAS, SEL_RULE } from '../planner.js';
import { stats } from '../metrics.js';
import { esc, act, onChange, onInput, rerender, openModal, closeModal, toast, bar, pct, STATUS, GRADES } from '../ui.js';
import { trackSelect } from './profile.js';

const ui = {tab:'course', grp:'', cat:'', term:'', q:'', year:null};
export const showYear = y => { ui.year = y; };   // 홈의 8학기 여정에서 학기를 누르면 그 학년으로 열어요
const ROWCLS = {course:'c-base', extra:'r-extra', system:'r-system', outside:'r-outside'};
const yr = () => +st.profile.entry;
const cur = () => +st.profile.cur;

/* ---------- 렌더 ---------- */
export function render(){
  const rm = active();
  if(!rm) return `<div class="card empty"><h2>로드맵이 아직 없어요</h2><p class="muted">내 정보에서 소속과 트랙을 정하면 초안을 만들어 드려요.</p><a class="btn lime" href="#profile">시작하기</a></div>`;
  const s = stats(rm, yr());
  if(isSimple()) return simpleView(rm, s);
  return `
  <div class="pagehead">${artSvg(st.profile.unit)}<h1>진로로드맵</h1><span class="phase">계획수립</span>
    <p>희망 진로와 1·2트랙에 맞춰 1~4학년 계획을 세우고, 졸업 후 5년 계획까지 적어 보세요.</p></div>
  <div class="rmtabs">
    ${st.roadmaps.map(r => `<button class="rmtab ${r.id === rm.id ? 'on' : ''}" data-act="rmSel" data-id="${r.id}">${r.id === st.repId ? '<span class="star" title="대표 로드맵">★</span>' : ''}${esc(r.title)}${r.public ? ' <span class="pill new">공개</span>' : ''}</button>`).join('')}
    <button class="btn ghost sm" data-act="rmNew">+ 새 로드맵</button>
  </div>
  <div class="card">
    <div class="rmhead">
      <div><label class="f" for="rm-title">로드맵 이름</label><input id="rm-title" type="text" data-in="rmMeta" data-k="title" value="${esc(rm.title)}"></div>
      <div><label class="f">1트랙</label>${trackSelectRm('t1', rm.t1, rm.t2)}</div>
      <div><label class="f">2트랙</label>${trackSelectRm('t2', rm.t2, rm.t1)}</div>
    </div>
    <div class="row" style="margin-top:10px">
      <div style="flex:1;min-width:200px"><label class="f" for="rm-career">희망 진로</label><input id="rm-career" type="text" data-in="rmMeta" data-k="career" value="${esc(rm.career)}" placeholder="예: 소프트웨어 엔지니어"></div>
      <div class="row" style="align-self:flex-end">
        ${rm.id === st.repId ? '<span class="pill" style="padding:6px 10px">★ 대표 로드맵</span>' : '<button class="btn ghost sm" data-act="rmRep">★ 대표로 설정</button>'}
        <label class="btn ghost sm" style="cursor:pointer"><input type="checkbox" data-ch="rmPublic" ${rm.public ? 'checked' : ''}> 익명 공개</label>
        <button class="btn ghost sm" data-act="tkOpen">들은 과목 가져오기</button>
        <button class="btn ghost sm" data-act="rmRefill">자동 배치 다시 하기</button>
        <button class="btn ghost sm" data-act="rmCopy">복제</button>
        <button class="btn danger sm" data-act="rmDel">삭제</button>
      </div>
    </div>
    ${rm.source ? `<div class="cnote" style="margin-top:8px">'${esc(rm.source.career)}' ${esc(rm.source.type || '')} 로드맵을 가져와 만든 로드맵이에요.</div>` : ''}
    ${dataNote(rm)}
    ${sumbar(s)}
    ${s.warns.length ? `<details class="more" style="margin-top:8px"><summary>확인이 필요한 항목 ${s.warns.length}개</summary>
      ${warnList(s)}</details>` : '<p class="muted" style="margin:8px 0 0">✓ 졸업요건을 모두 채우는 계획이에요.</p>'}
    ${pastNote(rm)}${gyoNote(rm)}
  </div>
  <div class="boardwrap">
    ${catalog(rm)}
    <div>
      <div class="row" style="margin-bottom:8px">
        <div class="legend">${CATS.map(c => `<span class="${CAT_CLS[c]}">${c}</span>`).join('')}</div>
        <span class="muted right">체크박스 = 이수 완료 · 항목을 누르면 상세 입력</span>
      </div>
      <div class="board">${grid(rm, s)}</div>
    </div>
  </div>`;
}
// 교과목·졸업요건 데이터가 비어 있을 때 안내 (예시 데이터로 채우지 않아요)
function dataNote(rm){
  const miss = [];
  if(rm.t1 && !hasCourses(rm.t1)) miss.push('1트랙 교과목');
  if(rm.t2 && !hasCourses(rm.t2)) miss.push('2트랙 교과목');
  if(!hasReq()) miss.push('졸업요건 기준');
  if(!miss.length) return '';
  return `<div class="blank" style="margin-top:12px"><b>${miss.join(' · ')}</b> 데이터가 아직 없어요. 비어 있는 칸은 <b>+</b>로 직접 넣을 수 있어요.</div>`;
}
function trackSelectRm(k, v, other){ return trackSelect(k, v, yr(), other).replace('data-ch="pf"', 'data-ch="rmMeta"').replace('선택 안 함 (추천받기)', '선택 안 함'); }

function sumbar(s){
  // need가 null이면(졸업요건 미입력) 목표 없이 이수/계획만 보여요
  const box = (l, done, plan, need, unit = '학점', cls = '') => `<div class="s ${need ? (plan >= need ? 'ok' : 'no') : ''}"><b class="num">${done}${need ? ` / ${need}` : ''}</b>${l} <span title="계획 포함">(계획 ${plan}${need ? '' : unit})</span>${need ? bar(done, need, cls) : ''}</div>`;
  const prog = pct(s.items.done, s.items.all);
  return `<div class="sumbar">
    <div class="s key"><b class="num">${prog}%</b>로드맵 진행률 · 평점 ${s.gpa ?? '–'}${bar(s.items.done, s.items.all, 'lime')}</div>
    ${box('졸업학점', s.total.done, s.total.plan, REQ.total)}
    ${box('1트랙', s.t1.done, s.t1.plan, REQ.track)}
    ${box('2트랙', s.t2.done, s.t2.plan, REQ.track)}
    ${box('교양', s.gyo.done, s.gyo.plan, REQ.gyo)}
    ${box('비교과', s.pt.done, s.pt.plan, REQ.pt, 'pt', 'purple')}
  </div>`;
}

const deptOf = c => uname(c.units[0], yr()) + (c.units.length > 1 ? ` 외 ${c.units.length - 1}곳` : '');

function catalog(rm){
  const used = new Set(rm.sems.flatMap(s => s.items).map(x => x.cid || x.xid).filter(Boolean));
  let list = '';
  if(ui.tab === 'course'){
    // 다른 학과 과목은 많아서, 검색하거나 '다른 학과'를 골랐을 때만 보여요
    const others = ui.q.trim() || ui.grp === '다른 학과' ? otherCourses(rm.t1, rm.t2) : [];
    const all = [...catalogFor(rm.t1, rm.t2, yr()), ...others].filter(c =>
      (!ui.grp || c.group === ui.grp) && (!ui.cat || c.cat === ui.cat) && (!ui.term || c.terms.includes(+ui.term)) && (!ui.q || nameHas(c.name, ui.q))).slice(0, 200);
    const none = !catalogFor(rm.t1, rm.t2).length;
    list = all.map(c => `<button class="cc ${CAT_CLS[c.cat]} ${used.has(c.id) ? 'used' : ''}" draggable="true" data-drag="c:${c.id}" data-act="pick" data-k="c:${c.id}" title="${esc(c.name)}">
      <span class="cat">${c.cat}</span><span class="n">${esc(c.name)}</span><span class="m">${c.units ? esc(deptOf(c)) + ' · ' : ''}${c.cr}학점 · ${c.terms.join('·')}학기${c.ev && c.ev.length ? ' · ' + c.ev.join('·') + ' 중요' : ''}</span></button>`).join('')
      || (none ? '<p class="blank">등록된 교과목이 없어요. 학기 칸의 <b>+</b>로 직접 넣어 주세요.</p>' : '<p class="muted">조건에 맞는 과목이 없어요.</p>');
  } else if(ui.tab === 'extra'){
    list = extras().filter(x => !ui.q || x.name.includes(ui.q)).map(x => `<button class="cc r-extra ${used.has(x.id) ? 'used' : ''}" draggable="true" data-drag="x:${x.id}" data-act="pick" data-k="x:${x.id}">
      <span class="n">${esc(x.name)}</span><span class="m">${x.pt}pt${x.y ? ` · ${x.y}학년` : ''}</span></button>`).join('')
      || '<p class="blank">등록된 비교과 프로그램이 없어요. 학기 칸의 <b>+</b>로 직접 넣어 주세요.</p>';
  } else {
    const arr = ui.tab === 'system' ? SYSTEMS : OUTSIDES, p = ui.tab === 'system' ? 's' : 'o';
    list = arr.filter(n => !ui.q || n.includes(ui.q)).map(n => `<button class="cc ${ROWCLS[ui.tab]}" draggable="true" data-drag="${p}:${esc(n)}" data-act="pick" data-k="${p}:${esc(n)}"><span class="n">${esc(n)}</span></button>`).join('');
  }
  return `<aside class="card catalog" aria-label="항목 목록">
    <div class="tabs">${ROWS.map(r => `<button class="${ui.tab === r.k ? 'on' : ''}" data-act="catTab" data-k="${r.k}">${r.l}</button>`).join('')}</div>
    <div class="flt">
      ${ui.tab === 'course' ? `<select data-ch="catF" data-k="grp" aria-label="구분"><option value="">전체 구분</option>${['1트랙','2트랙','교양','일반선택','다른 학과'].map(g => `<option ${ui.grp === g ? 'selected' : ''}>${g}</option>`).join('')}</select>
      <select data-ch="catF" data-k="cat" aria-label="이수구분"><option value="">전체 이수구분</option>${CATS.map(c => `<option ${ui.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
      <select data-ch="catF" data-k="term" aria-label="개설학기"><option value="">전체 개설학기</option><option value="1" ${ui.term === '1' ? 'selected' : ''}>1학기 개설</option><option value="2" ${ui.term === '2' ? 'selected' : ''}>2학기 개설</option></select>` : ''}
      <input type="search" data-in="catQ" value="${esc(ui.q)}" placeholder="검색" aria-label="검색">
    </div>
    <div class="catlist">${list}</div>
    <div class="catfoot">학기 칸으로 끌어다 놓거나, 눌러서 학기를 골라요. 개설 학기와 수강 상한을 자동으로 확인해요.</div>
  </aside>`;
}

function grid(rm, s){
  const c = cur();
  let h = '<div class="bgrid"><div class="corner"></div>';
  for(let y = 0; y < 4; y++) h += `<div class="yh">${y + 1}학년</div>`;
  h += '<div class="yh after">졸업 후 5년</div>';
  for(let i = 0; i < SEMS; i++){
    const sem = rm.sems[i];
    h += `<div class="sh ${i === c ? 'cur' : i < c ? 'past' : ''}"><b>${termOf(i)}학기</b><span class="muted">${semYear(i, yr())}</span>
      ${i === c ? '<span class="badge">현재</span>' : ''}
      <button class="set" data-act="semSet" data-sem="${i}" title="${semLabel(i)} 목표·상한 설정" aria-label="${semLabel(i)} 설정">⚙</button></div>`;
  }
  ROWS.forEach((r, ri) => {
    h += `<div class="rl ${ROWCLS[r.k]}">${r.l}${r.k === 'course' ? '<small>학점/상한</small>' : r.k === 'extra' ? '<small>pt/목표</small>' : ''}</div>`;
    for(let i = 0; i < SEMS; i++){
      const sem = rm.sems[i], items = sem.items.filter(x => x.row === r.k);
      let foot = '';
      if(r.k === 'course'){ const cr = credits(sem), cap = capOf(sem); const sc = seasonCredits(sem); foot = `<span class="${cap && cr > cap ? 'w-x' : ''}">${cr}${cap ? ` / ${cap}` : ''}학점${sc ? ` + 계절 ${sc}` : ''}</span>`; }
      if(r.k === 'extra'){ const g = ptGoalOf(sem); foot = `<span>${points(sem)}${g ? ` / ${g}` : ''}pt</span>`; }
      h += `<div class="cell ${i === c ? 'cur' : ''}" data-cell="${i}:${r.k}">
        ${items.map(x => itemHtml(x)).join('')}
        <div class="foot">${foot}<button class="add" data-act="cellAdd" data-sem="${i}" data-row="${r.k}" aria-label="${semLabel(i)} ${r.l} 추가" title="추가">+</button></div></div>`;
    }
    if(ri === 0) h += `<div class="after5">${[0,1,2,3,4].map(k => `<label for="a5-${k}">졸업 ${k + 1}년차</label>
      <textarea id="a5-${k}" data-in="a5" data-i="${k}" placeholder="${['예: 웹 서비스 기업 입사','예: 클라우드 자격증 취득','예: 대학원 진학 준비','예: 이직·직무 전환 준비','예: 팀 리드로 성장'][k]}">${esc(rm.after5[k] || '')}</textarea>`).join('')}</div>`;
  });
  return h + '</div>';
}
const evTags = x => { const w = Object.entries(x.w || {}), t = [...(x.season ? ['<i class="ss">계절학기</i>'] : []), ...(x.cat === '선택필수교양' && x.area ? [`<i class="ar">${x.area.replace(' 상상력', '')}</i>`] : []), ...(w.length ? w.sort((a, b) => b[1] - a[1]).map(([k, n]) => `<i>${k} ${n}%</i>`) : (x.ev || []).map(e => `<i>${e} 중요</i>`))]; return t.length ? `<span class="evs">${t.join('')}</span>` : ''; };
function itemHtml(x){
  const cls = x.row === 'course' ? CAT_CLS[x.cat] || 'c-free' : ROWCLS[x.row];
  const meta = x.row === 'course' ? `${x.cat} · ${x.cr}학점${x.status === 'done' && x.grade ? ' · ' + x.grade : ''}` : x.row === 'extra' ? `${x.pt || 0}pt` : (x.note || '');
  return `<div class="bi ${cls} ${x.status}" draggable="true" data-drag="i:${x.uid}" data-act="itemEdit" data-uid="${x.uid}">
    <input type="checkbox" ${x.status === 'done' ? 'checked' : ''} data-act="toggleDone" data-uid="${x.uid}" aria-label="${esc(x.name)} 이수 완료" title="이수 완료">
    <span class="t" role="button" tabindex="0" data-act="itemEdit" data-uid="${x.uid}">${esc(x.name)}${meta ? `<small>${esc(meta)}${x.status === 'apply' ? ' · 신청' : x.status === 'fail' ? ' · 미이수' : ''}</small>` : ''}${evTags(x)}</span></div>`;
}

// 확인할 것 목록 + 바로 해결하는 버튼
const FIX = {'1트랙':'1트랙 과목 고르기', '2트랙':'2트랙 과목 고르기', '교양':'교양 과목 고르기', extra:'비교과 추가하기', gyoSem:'맞는 학기로 옮기기', area:'영역 고르기'};
function warnList(s){
  return `<ul class="warnlist">${s.warns.map(w => `<li class="w-${w.lv}"><span>${esc(w.t)}</span>${w.fix ? ` <button class="btn ghost xs" data-act="warnFix" data-k="${w.fix}">${FIX[w.fix]}</button>` : ''}</li>`).join('')}</ul>
    ${s.sel && s.sel.n ? `<p class="muted">선택필수교양 ${s.sel.cr}/${SEL_RULE.credits}학점 · 영역 ${s.sel.areas.length}/${s.sel.need}개 (${s.sel.areas.map(a => a.replace(' 상상력', '')).join(', ') || '아직 없음'}). 과목의 영역은 수강신청 책자에서 확인해 과목을 눌러 골라 주세요.</p>` : ''}`;
}
// 1학년 교양필수를 우리 단과대학이 듣는 학기로 옮겨요 (성적을 넣었거나 직접 가져온 과목은 그대로)
function fixGyo(){
  const rm = active(), mv = [];
  [0, 1].filter(i => i >= cur()).forEach(i => { rm.sems[i].items = rm.sems[i].items.filter(x => { const t = x.row === 'course' && x.status !== 'fail' && !x.grade && !x.mine && myGyoTerm(courseById(x.cid)); if(t && t !== i + 1){ mv.push([t - 1, x]); return false; } return true; }); });
  mv.forEach(([i, x]) => { x.status = statusFor(i, cur()); rm.sems[i].items.push(x); });
  touch(rm); save(); closeModal(); toast(`${mv.length}과목을 맞는 학기로 옮겼어요.`, 'ok'); rerender();
}
// 선택필수교양 영역을 한 화면에서 골라요 (과목별 영역은 학교가 공개한 목록이 없어서 학생이 직접 골라요)
const areaSel = (x, id) => `<select ${id ? `id="${id}"` : `data-ch="areaSet" data-uid="${x.uid}"`} aria-label="${esc(x.name)} 영역"><option value="">영역 선택</option>${AREAS.map(a => `<option ${x.area === a ? 'selected' : ''}>${a}</option>`).join('')}</select>`;
function openAreas(){
  const rm = active(), sel = rm.sems.flatMap(m => m.items).filter(x => x.row === 'course' && x.cat === '선택필수교양');
  openModal(`<h3>선택필수교양 영역 고르기</h3><div class="meta">5개 영역 중 ${stats(rm, yr()).sel.need}개 영역 이상에서 1과목 이상, 모두 ${SEL_RULE.credits}학점을 들어야 해요. 과목의 영역은 수강신청 책자나 종합정보시스템에서 확인하세요.</div>
    <div class="tklist">${sel.map(x => `<div class="tk" style="grid-template-columns:minmax(0,1fr) 190px"><span class="n">${esc(x.name)}<small>${x.cr}학점</small></span>${areaSel(x)}</div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn sm right" data-act="mClose">완료</button></div>`);
}
onChange('areaSet', el => { const rm = active(), f = findItem(rm, el.dataset.uid); if(f){ f.it.area = el.value; touch(rm); rerender(); } });
// 27학번: 새 교양 기준이 나오기 전이라는 안내
const gyoNote = rm => yr() > GYO_RULE_YEAR && officialOn() && rm.sems.some(m => m.items.some(x => x.cat === '교양필수')) ? `<p class="muted" id="gyoNote" style="margin:8px 0 0">${yr()}학년도 교양필수 기준은 아직 발표 전이에요. '한성 이마기난스'는 없어질 예정이라고 해서 넣지 않았고, 나머지는 ${GYO_RULE_YEAR}학년도 기준이에요. 공식 발표가 나오면 다시 확인하세요.</p>` : '';
act('warnFix', el => {
  if(el.dataset.k === 'gyoSem') return fixGyo();
  if(el.dataset.k === 'area') return openAreas();
  const rm = active(), k = el.dataset.k, from = cur() + 1 < SEMS ? cur() + 1 : cur();
  // 다음 학기부터 과목을 하나 더 넣을 수 있는 가장 가까운 학기를 골라 줘요
  const list = [...Array(SEMS).keys()].slice(from);
  const i = list.find(j => { const cap = capOf(rm.sems[j]); return !cap || credits(rm.sems[j]) + 3 <= cap; }) ?? from;
  openAdd(i, k === 'extra' ? 'extra' : 'course', k);
});
// 지난 학기는 자동으로 '이수'로 표시되니, 실제와 맞는지 한 번 확인하게 해요
export function pastNote(rm){
  if(rm.pastOk || !cur() || !rm.sems.slice(0, cur()).some(m => m.items.some(x => x.row === 'course' && x.status === 'done'))) return '';
  return `<div class="notice row"><span style="flex:1;min-width:220px">지난 학기 과목은 우선 <b>이수</b>로 표시해 뒀어요. 실제로 듣지 않은 과목은 내 로드맵에서 지우거나 바꿔 주세요.</span>
    <button class="btn sm" data-act="tkOpen">내가 들은 과목 가져오기</button><button class="btn ghost sm" data-act="pastOk">확인했어요</button></div>`;
}
act('pastOk', () => { const rm = active(); rm.pastOk = true; const r = rep(); if(r) r.pastOk = true; save(); rerender(); });
act('goAfter5', () => { ui.year = 4; });

/* ---------- 간편 모드: 한 학년씩 보기 ---------- */
function simpleView(rm, s){
  const c = cur();
  if(ui.year === null) ui.year = Math.min(3, c >> 1);
  const xs = s.warns.filter(w => w.lv === 'x').length;
  const line = (l, a, b, cls = '') => `<div class="gl"><span>${l}</span>${b ? bar(a, b, cls) : '<span class="muted">기준 미입력</span>'}<b class="num">${a}${b ? `<small>/${b}</small>` : ''}</b></div>`;
  return `
  <div class="card rmsimple">
    <div class="row">
      ${st.roadmaps.length > 1 ? `<select data-ch="rmPick" aria-label="로드맵 고르기" style="width:auto;font-weight:700">${st.roadmaps.map(r => `<option value="${r.id}" ${r.id === rm.id ? 'selected' : ''}>${r.id === st.repId ? '★ ' : ''}${esc(r.title)}</option>`).join('')}</select>`
        : `<h1 style="margin:0;font-size:21px">${rm.id === st.repId ? '<span class="star">★</span> ' : ''}${esc(rm.title)}</h1>`}
      <button class="btn ghost sm right" data-act="rmMenu">⋯ 로드맵 관리</button>
    </div>
    <p class="muted" style="margin:6px 0 10px"><span class="pill t1">1트랙</span> ${esc(keyName(rm.t1, yr()))} · <span class="pill t2">2트랙</span> ${esc(pairName(rm.t1, rm.t2, yr()))} · <a href="#recommend">트랙 다시 추천받기</a></p>
    ${dataNote(rm)}
    <div class="grid3" style="margin-top:10px">${line('졸업학점', s.total.plan, REQ.total)}${line('비교과 pt', s.pt.plan, REQ.pt, 'purple')}
      <div class="gl"><span>확인할 것</span>${xs ? `<a href="#" data-act="rmWarns" class="w-x"><b>${xs}개 보기</b></a>` : '<b class="ok">없어요 ✓</b>'}</div></div>
    <p class="muted" style="margin:6px 0 0">계획 기준 학점이에요. 이수 완료는 체크박스로 표시해요.</p>
  </div>
  ${pastNote(rm)}${gyoNote(rm)}
  <div class="row" style="margin-bottom:10px">
    <div class="semtabs yeartabs">${[0, 1, 2, 3].map(y => `<button class="${ui.year === y ? 'on' : ''} ${(c >> 1) === y ? 'cur' : ''}" data-act="rmYear" data-y="${y}">${y + 1}학년</button>`).join('')}
      <button class="${ui.year === 4 ? 'on' : ''}" data-act="rmYear" data-y="4">졸업 후 5년</button></div>
    <span class="muted right tip-mouse">항목을 끌어 옆 학기로 옮기거나, 눌러서 성적·메모를 입력해요.</span>
    <span class="muted right tip-touch">항목을 누르면 학기 이동·성적·메모를 바꿀 수 있어요.</span>
  </div>
  ${ui.year === 4 ? `<div class="card"><h2>졸업 후 5년 계획</h2><p class="desc">취업, 자격증, 대학원 등 졸업 후 하고 싶은 일을 해마다 한 줄씩 적어 보세요.</p>
    <div class="a5s">${[0,1,2,3,4].map(k => `<div><label class="f" for="a5-${k}">졸업 ${k + 1}년차</label><textarea id="a5-${k}" data-in="a5" data-i="${k}" rows="2" placeholder="${['예: 웹 서비스 기업 입사','예: 클라우드 자격증 취득','예: 대학원 진학 준비','예: 이직·직무 전환 준비','예: 팀 리드로 성장'][k]}">${esc(rm.after5[k] || '')}</textarea></div>`).join('')}</div></div>`
  : `<div class="grid2">${[ui.year * 2, ui.year * 2 + 1].map(i => semCard(rm, i, c)).join('')}</div>`}
  <p class="muted" style="text-align:center">8학기를 한 표로 보고 드래그로 배치하려면 위쪽 <b>상세</b> 모드를 켜세요.</p>`;
}
function semCard(rm, i, c){
  const sem = rm.sems[i], cr = credits(sem), pt = points(sem);
  const sc = seasonCredits(sem);
  // 지금 학년의 지난 학기는 접어서, 이번 학기가 먼저 보이게
  const fold = i < c && (i >> 1) === (c >> 1), open = !fold || ui.past;
  if(!open) return `<div class="card scard past"><div class="row"><h2 style="margin:0">${termOf(i)}학기</h2><span class="muted">${semYear(i, yr())}</span><span class="pill new">지난 학기</span></div>
    <p class="muted" style="margin:6px 0 10px">항목 ${sem.items.length}개 · ${cr}학점 · 이수 ${sem.items.filter(x => x.status === 'done').length}개</p>
    <button class="btn ghost sm" data-act="pastOpen" aria-expanded="false">지난 학기 펼치기</button></div>`;
  const part = (row, label, sub) => {
    const items = sem.items.filter(x => x.row === row);
    return `<div class="sp-l">${label}${sub ? `<span class="muted">${sub}</span>` : ''}</div>
      <div class="cell scell" data-cell="${i}:${row}">${items.map(x => itemHtml(x)).join('')}
        <button class="add2" data-act="cellAdd" data-sem="${i}" data-row="${row}">+ ${label} 추가</button></div>`;
  };
  return `<div class="card scard ${i === c ? 'cur' : i < c ? 'past' : ''}">
    <div class="row"><h2 style="margin:0">${termOf(i)}학기</h2><span class="muted">${semYear(i, yr())}</span>
      ${i === c ? '<span class="pill" style="background:var(--navy);color:#fff">지금</span>' : i < c ? '<span class="pill new">지난 학기</span>' : ''}
      <button class="set right" data-act="semSet" data-sem="${i}" title="목표·상한 설정" aria-label="${semLabel(i)} 설정">⚙</button></div>
    ${sem.goal ? `<p class="muted" style="margin:4px 0 0">목표 · ${esc(sem.goal)}</p>` : ''}
    ${part('course', '과목', `${cr}${capOf(sem) ? '/' + capOf(sem) : ''}학점${sc ? ` + 계절 ${sc}학점` : ''}`)}
    ${part('extra', '비교과', `${pt}${ptGoalOf(sem) ? '/' + ptGoalOf(sem) : ''}pt`)}
    ${part('system', '학사제도', '')}
    ${part('outside', '교외활동', '')}
  </div>`;
}
act('pastOpen', () => { ui.past = true; rerender(); });
act('rmYear', el => { ui.year = +el.dataset.y; rerender(); });
onChange('rmPick', el => { st.activeId = el.value; save(); rerender(); });
act('rmWarns', () => {
  const s = stats(active(), yr());
  openModal(`<h3>확인할 것</h3>${warnList(s)}
    <div class="row"><button class="btn ghost sm right" data-act="mClose">닫기</button></div>`);
});
act('rmMenu', () => {
  const rm = active();
  openModal(`<h3>로드맵 관리</h3><div class="meta">${esc(rm.title)}</div>
    <div class="sect"><label class="f" for="mm-title">이름</label><input id="mm-title" type="text" data-in="rmMeta" data-k="title" value="${esc(rm.title)}"></div>
    <div class="sect"><label class="f" for="mm-career">희망 진로</label><input id="mm-career" type="text" data-in="rmMeta" data-k="career" value="${esc(rm.career)}"></div>
    <div class="sect grid2"><div><label class="f">1트랙</label>${trackSelectRm('t1', rm.t1, rm.t2)}</div><div><label class="f">2트랙</label>${trackSelectRm('t2', rm.t2, rm.t1)}</div></div>
    <div class="sect"><label style="cursor:pointer"><input type="checkbox" data-ch="rmPublic" ${rm.public ? 'checked' : ''}> 선배·친구들에게 익명으로 공개</label></div>
    <div class="mlist">
      ${rm.id === st.repId ? '<span class="muted">★ 대표 로드맵이에요 (홈·리포트에 쓰여요)</span>' : '<button class="btn ghost sm" data-act="rmRep">★ 대표로 설정</button>'}
      <button class="btn ghost sm" data-act="tkOpen">내가 들은 과목 가져오기</button>
      <button class="btn ghost sm" data-act="rmNew">+ 새 로드맵</button>
      <button class="btn ghost sm" data-act="rmCopy">복제</button>
      <button class="btn ghost sm" data-act="rmRefill">과목 자동 배치 다시 하기</button>
      <button class="btn danger sm" data-act="rmDel">삭제</button>
    </div>
    <div class="row" style="margin-top:14px"><button class="btn sm right" data-act="mCloseR">완료</button></div>`);
});
act('mCloseR', () => { closeModal(); rerender(); });

/* ---------- 데이터 조작 ---------- */
export function findItem(rm, uidv){
  for(let i = 0; i < SEMS; i++){ const j = rm.sems[i].items.findIndex(x => x.uid === uidv); if(j > -1) return {i, j, it:rm.sems[i].items[j]}; }
  return null;
}
// 놓을 수 있는지 검사: 이유 문자열(불가) 또는 ''(가능)
function check(rm, key, sem, row){
  const [kind, ...rest] = key.split(':'); const id = rest.join(':');
  const s = rm.sems[sem];
  const cap = (cr, self) => { const c = capOf(s); return c && credits(s) - (self || 0) + cr > c ? `${semLabel(sem)}은 수강 상한 ${c}학점을 넘어요. (⚙에서 상한 조정)` : ''; };
  if(kind === 'c'){
    if(row !== 'course') return '교과목은 교과목 줄에만 넣을 수 있어요.';
    const c = courseById(id, yr()); if(!c) return '과목 정보를 찾을 수 없어요.';
    if(!c.terms.includes(termOf(sem))) return `'${c.name}'은 ${c.terms.join('·')}학기에만 개설돼요.`;
    if(rm.sems.some(x => x.items.some(y => y.cid === id || (y.row === 'course' && sameCourse(y.name, c.name))))) return `'${c.name}'은 이미 로드맵에 있어요.`;
    return cap(c.cr);
  }
  if(kind === 'x') return row === 'extra' ? '' : '비교과 프로그램은 비교과 줄에 넣어요.';
  if(kind === 's') return row === 'system' ? '' : '학사제도는 학사제도 줄에 넣어요.';
  if(kind === 'o') return row === 'outside' ? '' : '교외활동은 교외활동 줄에 넣어요.';
  if(kind === 'i'){
    const f = findItem(rm, id); if(!f) return '항목을 찾을 수 없어요.';
    if(f.it.row !== row) return `${ROWS.find(r => r.k === f.it.row).l} 항목은 같은 줄 안에서만 옮길 수 있어요.`;
    if(f.it.row === 'course'){
      const c = courseById(f.it.cid, yr());
      if(c && !c.terms.includes(termOf(sem))) return `'${c.name}'은 ${c.terms.join('·')}학기에만 개설돼요.`;
      if(f.i !== sem) return cap(f.it.cr || 0);
    }
    return '';
  }
  return '알 수 없는 항목이에요.';
}
function place(rm, key, sem){
  const [kind, ...rest] = key.split(':'); const id = rest.join(':');
  const st0 = statusFor(sem, cur());
  const s = rm.sems[sem];
  if(kind === 'c'){
    const it = courseItem(courseById(id, yr()), uid(), st0);
    // 다른 학과 전공은 내 전공 학점이 아니라 일반선택으로 넣어요 (항목을 눌러 이수구분을 바꿀 수 있어요)
    if(isMajor(it.cat) && !catalogFor(rm.t1, rm.t2).some(c => c.id === id)) it.cat = '일반선택';
    s.items.push(it);
  }
  else if(kind === 'x') s.items.push(extraItem(extraById(id), uid(), st0));
  else if(kind === 's') s.items.push(freeItem('system', id, uid(), 'plan'));
  else if(kind === 'o') s.items.push(freeItem('outside', id, uid(), 'plan'));
  else if(kind === 'i'){ const f = findItem(rm, id); if(f && f.i !== sem){ rm.sems[f.i].items.splice(f.j, 1); f.it.mine = true; s.items.push(f.it); } }   // 직접 옮긴 항목은 그대로 존중해요
  touch(rm); logEvent('roadmap_edit', kind);
}

/* ---------- 드래그 & 드롭 ---------- */
let drag = null, reason = '';
document.addEventListener('dragstart', e => {
  const el = e.target.closest && e.target.closest('[data-drag]'); if(!el) return;
  drag = el.dataset.drag; reason = '';
  try{ e.dataTransfer.setData('text/plain', drag); e.dataTransfer.effectAllowed = 'copyMove'; }catch(err){}
});
document.addEventListener('dragover', e => {
  const cell = e.target.closest && e.target.closest('.cell[data-cell]'); if(!cell || !drag) return;
  const [sem, row] = cell.dataset.cell.split(':');
  const why = check(active(), drag, +sem, row);
  document.querySelectorAll('.cell.over,.cell.bad').forEach(c => c !== cell && c.classList.remove('over', 'bad'));
  if(why){ cell.classList.add('bad'); cell.classList.remove('over'); reason = why; }
  else { e.preventDefault(); cell.classList.add('over'); cell.classList.remove('bad'); reason = ''; }
});
document.addEventListener('drop', e => {
  const cell = e.target.closest && e.target.closest('.cell[data-cell]'); if(!cell || !drag) return;
  e.preventDefault();
  const [sem, row] = cell.dataset.cell.split(':'), rm = active();
  const why = check(rm, drag, +sem, row);
  if(why) toast(why, 'bad'); else place(rm, drag, +sem);
  drag = null; reason = ''; rerender();
});
document.addEventListener('dragend', () => {
  if(drag && reason) toast(reason, 'bad');
  drag = null; reason = '';
  document.querySelectorAll('.cell.over,.cell.bad').forEach(c => c.classList.remove('over', 'bad'));
});

/* ---------- 액션 ---------- */
act('rmSel', el => { st.activeId = el.dataset.id; save(); rerender(); });
act('catTab', el => { ui.tab = el.dataset.k; ui.q = ''; rerender(); });
onChange('catF', el => { ui[el.dataset.k] = el.value; rerender(); });
onInput('catQ', el => {
  ui.q = el.value.trim();
  const pos = el.selectionStart; rerender();
  const n = document.querySelector('[data-in="catQ"]'); if(n){ n.focus(); try{ n.setSelectionRange(pos, pos); }catch(e){} }
});
onInput('rmMeta', el => { const rm = active(); rm[el.dataset.k] = el.value; touch(rm); });
onChange('rmMeta', el => {
  const rm = active(), k = el.dataset.k;
  if(k === 't1' || k === 't2'){ rm[k] = el.value || null; touch(rm); toast('트랙을 바꿨어요. 과목까지 새로 배치하려면 "자동 배치 다시 하기"를 누르세요.'); rerender(); }
});
onChange('rmPublic', el => { const rm = active(); if(cloud.on){ closeModal(); togglePublic(rm, el.checked); rerender(); return; } rm.public = el.checked; touch(rm); logEvent('roadmap_public', String(el.checked)); toast(el.checked ? '익명으로 공개했어요. 로드맵 탐색에 보여요.' : '공개를 껐어요.'); rerender(); });
onInput('a5', el => { const rm = active(); rm.after5[+el.dataset.i] = el.value; touch(rm); });
act('rmRep', () => { st.repId = active().id; save(); closeModal(); toast('대표 로드맵으로 설정했어요. 대시보드와 리포트에 쓰여요.', 'ok'); rerender(); });
act('rmCopy', () => { closeModal(); const rm = cloneRoadmap(active(), {title: active().title + ' (복제)'}); toast(`'${rm.title}'을 만들었어요.`); rerender(); });
act('rmDel', () => openModal(`<h3>'${esc(active().title)}'을 삭제할까요?</h3><p class="muted">삭제하면 되돌릴 수 없어요.</p>
  <div class="row"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn danger sm right" data-act="rmDelGo">삭제</button></div>`));
act('rmDelGo', () => { deleteRoadmap(active().id); closeModal(); toast('삭제했어요.'); if(!st.roadmaps.length) location.hash = '#profile'; rerender(); });
act('rmRefill', () => openModal(`<h3>자동 배치를 다시 할까요?</h3><p class="muted">지금 1·2트랙 기준으로, 등록된 교과목·비교과 데이터를 새로 배치해요. <b>지난 학기는 그대로 두고</b> 이번 학기부터만 바꿔요. 이번 학기 이후에 직접 넣은 항목은 사라지고, 학기 목표·수강 상한과 졸업 후 5년 계획은 그대로 남아요.</p>
  <div class="row"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn lime sm right" data-act="rmRefillGo">다시 배치</button></div>`));
act('rmRefillGo', () => {
  const rm = active(), old = rm.sems;
  rm.sems = autoFill({t1:rm.t1, t2:rm.t2, yr:yr(), cur:cur(), uid, keep:old.slice(0, cur()).map(m => m.items)});
  rm.sems.forEach((s, i) => { if(old[i]) Object.assign(s, {goal:old[i].goal, cap:old[i].cap, ptGoal:old[i].ptGoal}); });   // 학기 설정은 남겨요
  touch(rm); closeModal(); toast('새로 배치했어요.', 'ok'); rerender();
});

act('rmNew', () => {
  const p = st.profile;
  openModal(`<h3>새 로드맵 만들기</h3><div class="meta">희망 전공 조합별로 여러 로드맵을 만들어 비교하고, 하나를 대표로 정할 수 있어요.</div>
    <div class="sect"><label class="f" for="nr-career">희망 진로</label><input id="nr-career" type="text" value="${esc(p.career)}" placeholder="예: 데이터 분석가"></div>
    <div class="sect grid2"><div><label class="f">1트랙</label>${trackSelect('t1', p.t1, yr()).replace('data-ch="pf"', 'id="nr-t1"')}</div>
      <div><label class="f">2트랙</label>${trackSelect('t2', p.t2, yr()).replace('data-ch="pf"', 'id="nr-t2"')}</div></div>
    <div class="sect"><label class="f">만드는 방식</label><div class="seg" id="nr-mode">
      <button class="on" data-act="segPick" data-v="auto">자동 배치 초안</button><button data-act="segPick" data-v="blank">빈 로드맵</button><button data-act="segPick" data-v="copy">현재 로드맵 복제</button></div></div>
    <div class="row"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn lime sm right" data-act="rmNewGo">만들기</button></div>`);
});
act('segPick', el => { el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); });
act('rmNewGo', () => {
  const mode = document.querySelector('#nr-mode .on').dataset.v;
  const career = document.getElementById('nr-career').value.trim(), t1 = document.getElementById('nr-t1').value || null, t2 = document.getElementById('nr-t2').value || null;
  if(t1 && t1 === t2 && !canSingle(t1)){ toast('트랙은 서로 다른 두 개를 골라야 해요. 같은 것을 고르는 단일전공은 학과·예술학부 전공만 돼요.', 'bad'); return; }
  if(mode === 'copy'){ const rm = cloneRoadmap(active(), {}); Object.assign(rm, {career, t1, t2, title:`${career || '복제'} 로드맵`}); touch(rm); }
  else createRoadmap({career, t1, t2, blank: mode === 'blank'});
  closeModal(); toast('새 로드맵을 만들었어요.', 'ok'); rerender();
});

act('toggleDone', (el, e) => {
  e.stopPropagation();
  const rm = active(), f = findItem(rm, el.dataset.uid); if(!f) return;
  if(el.checked){ f.it.status = 'done'; if(f.it.row === 'course' && !f.it.grade) toast('이수 완료! 항목을 눌러 성적도 입력해 보세요.'); }
  else f.it.status = statusFor(f.i, cur()) === 'done' ? 'fail' : statusFor(f.i, cur());
  touch(rm); logEvent('item_status', f.it.status); rerender();
});

act('semSet', el => {
  const i = +el.dataset.sem, s = active().sems[i];
  openModal(`<h3>${semLabel(i)} 설정</h3><div class="meta">${semYear(i, yr())}</div>
    <div class="sect"><label class="f" for="ss-goal">이번 학기 목표</label><input id="ss-goal" type="text" value="${esc(s.goal)}" placeholder="예: 전공기초 과목 모두 B+ 이상"></div>
    <div class="sect grid2"><div><label class="f" for="ss-cap">수강신청 상한 (학점)</label><input id="ss-cap" type="number" min="1" max="30" value="${s.cap || ''}" placeholder="${REQ.cap ? `기본 ${REQ.cap}` : '상한 없음'}">
      <div class="muted">${REQ.cap ? `비워 두면 학교 기준 ${REQ.cap}학점${REQ.capMax ? `, 성적 우수 시 최대 ${REQ.capMax}학점` : ''}` : '학교 기준이 아직 입력되지 않았어요. 비워 두면 상한 없이 계획해요.'}</div></div>
      <div><label class="f" for="ss-pt">비교과 목표 pt</label><input id="ss-pt" type="number" min="0" step="10" value="${s.ptGoal || ''}" placeholder="${REQ.ptSem ? `기본 ${REQ.ptSem}` : '목표 없음'}"></div></div>
    <div class="row"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn sm right" data-act="semSetGo" data-sem="${i}">저장</button></div>`);
});
act('semSetGo', el => {
  const rm = active(), s = rm.sems[+el.dataset.sem];
  s.goal = document.getElementById('ss-goal').value.trim();
  s.cap = Math.max(0, Math.round(+document.getElementById('ss-cap').value || 0)) || null;     // 비우면 학교 기준(또는 없음)
  s.ptGoal = Math.max(0, Math.round(+document.getElementById('ss-pt').value || 0)) || null;
  touch(rm); closeModal(); rerender();
});

// 카탈로그 항목 클릭 → 학기 고르기 (모바일에서도 쓸 수 있게)
act('pick', el => {
  const key = el.dataset.k, rm = active(), row = {c:'course', x:'extra', s:'system', o:'outside'}[key[0]];
  const name = el.querySelector('.n').textContent;
  openModal(`<h3>${esc(name)}</h3><div class="meta">넣을 학기를 골라 주세요.</div>
    <div class="semgrid">${[...Array(SEMS).keys()].map(i => { const why = check(rm, key, i, row);
      return `<button data-act="pickGo" data-k="${esc(key)}" data-sem="${i}" ${why ? 'disabled' : ''} title="${esc(why)}">${semLabel(i)}<small>${why ? esc(why.length > 26 ? why.slice(0, 26) + '…' : why) : row === 'course' ? `${credits(rm.sems[i])}${capOf(rm.sems[i]) ? '/' + capOf(rm.sems[i]) : ''}학점` : semYear(i, yr())}</small></button>`; }).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="btn ghost sm right" data-act="mClose">닫기</button></div>`);
});
act('pickGo', el => { place(active(), el.dataset.k, +el.dataset.sem); closeModal(); toast(`${semLabel(+el.dataset.sem)}에 넣었어요.`, 'ok'); rerender(); });

// 여러 개 고르기: 누르면 선택, 다시 누르면 해제. 아래 버튼으로 한 번에 넣어요
act('pickSel', el => {
  const on = el.classList.toggle('sel'); el.setAttribute('aria-pressed', on);
  const sel = [...document.querySelectorAll('#modal .cc.sel')], b = document.getElementById('ca-add'), cr = sel.reduce((a, x) => a + (+x.dataset.cr || 0), 0);
  b.disabled = !sel.length; b.textContent = sel.length ? `선택한 ${sel.length}개 추가${cr ? ` (${cr}학점)` : ''}` : '여러 개를 골라 한 번에 추가';
});
act('pickAdd', el => {
  const rm = active(), i = +el.dataset.sem, row = el.dataset.row, skip = []; let n = 0;
  [...document.querySelectorAll('#modal .cc.sel')].forEach(b => { const why = check(rm, b.dataset.k, i, row); if(why) skip.push(b.querySelector('.n').textContent); else { place(rm, b.dataset.k, i); n++; } });
  closeModal(); toast(skip.length ? `${n}개를 넣었어요. 수강 상한을 넘거나 이미 있는 ${skip.length}개(${skip.slice(0, 2).join(', ')}${skip.length > 2 ? ' 등' : ''})는 넣지 못했어요.` : `${semLabel(i)}에 ${n}개를 넣었어요.`, skip.length ? 'bad' : 'ok'); rerender();
});
// 칸의 + 추가
act('cellAdd', el => openAdd(+el.dataset.sem, el.dataset.row));
// 고르기 창: 과목이 많아서 묶음(1트랙·2트랙·교양)과 검색으로 좁혀요
function openAdd(i, row, grp = ''){
  const rm = active();
  let opts = '';
  if(row === 'course'){
    const used = new Set(rm.sems.flatMap(s => s.items).map(x => x.cid));
    pool = {rm, i, all:[...catalogFor(rm.t1, rm.t2, yr()), ...otherCourses(rm.t1, rm.t2)]};
    const list = catalogFor(rm.t1, rm.t2, yr()).filter(c => !used.has(c.id) && c.terms.includes(termOf(i)));
    const gs = [...new Set(list.map(c => c.group)), '다른 학과'];
    if(!gs.includes(grp)) grp = '';
    opts = `<label class="f" for="ca-q">${termOf(i)}학기 개설 과목</label>
      ${pool.all.length ? `<input id="ca-q" type="search" data-in="caF" placeholder="과목명 검색 (다른 학과 과목도 찾아요)"><div class="chips" id="ca-g" style="margin:8px 0">${['', ...gs].map(g => `<button class="chip ${g === grp ? 'on' : ''}" data-act="caG" data-g="${g}" aria-pressed="${g === grp}">${g || '전체'}</button>`).join('')}</div>` : ''}<div class="catlist" id="ca-list" style="max-height:240px">${list.length ? '' : '<p class="blank">이 학기에 넣을 수 있는 등록 과목이 없어요. 아래에 직접 입력해 주세요.</p>'}${list.map(c =>
      ccBtn(rm, c, i, grp)).join('')}</div>
      <div class="sect"><label class="f">직접 입력</label><div class="row"><input id="ca-name" type="text" placeholder="과목명" style="flex:2" data-enter="cellAddGo">
        <select id="ca-cat" style="flex:1">${CATS.map(c => `<option>${c}</option>`).join('')}</select>
        <input id="ca-cr" type="number" min="1" max="6" value="3" style="width:70px" aria-label="학점"></div></div>`;
  } else if(row === 'extra'){
    const xs = extras().filter(x => x.terms.includes(termOf(i)));
    opts = `<label class="f">비교과 프로그램</label><div class="catlist" style="max-height:240px">${xs.length ? '' : '<p class="blank">등록된 비교과 프로그램이 없어요. 아래에 직접 입력해 주세요.</p>'}${xs.map(x =>
      `<button class="cc r-extra" data-act="pickSel" aria-pressed="false" data-k="x:${x.id}" data-sem="${i}"><span class="n">${esc(x.name)}</span><span class="m">${x.pt}pt</span></button>`).join('')}</div>
      <div class="sect"><label class="f">직접 입력</label><div class="row"><input id="ca-name" type="text" placeholder="프로그램명" style="flex:2" data-enter="cellAddGo"><input id="ca-pt" type="number" min="0" step="10" value="" placeholder="pt" style="width:90px" aria-label="포인트"></div></div>`;
  } else {
    const arr = row === 'system' ? SYSTEMS : OUTSIDES, p = row === 'system' ? 's' : 'o';
    opts = `<div class="chips">${arr.map(n => `<button class="chip" data-act="pickGo" data-k="${p}:${esc(n)}" data-sem="${i}">${esc(n)}</button>`).join('')}</div>
      <div class="sect"><label class="f">직접 입력</label><input id="ca-name" type="text" placeholder="${row === 'system' ? '예: 교환학생 (미국)' : '예: 토익 800점 목표'}" data-enter="cellAddGo"></div>`;
  }
  openModal(`<h3>${semLabel(i)} · ${ROWS.find(r => r.k === row).l} 추가</h3><div class="meta">${semYear(i, yr())}${row === 'course' ? ` · 현재 ${credits(rm.sems[i])}${capOf(rm.sems[i]) ? '/' + capOf(rm.sems[i]) : ''}학점` : ''}</div>${opts}
    <div class="row"><button class="btn ghost sm" data-act="mClose">닫기</button><button class="btn ghost sm right" data-act="cellAddGo" data-sem="${i}" data-row="${row}">직접 입력한 항목 추가</button>${row === 'course' || row === 'extra' ? `<button class="btn sm" id="ca-add" data-act="pickAdd" data-sem="${i}" data-row="${row}" disabled>여러 개를 골라 한 번에 추가</button>` : ''}</div>`);
}
// 추가 창의 과목 버튼. 넣을 수 없으면 이유를 같이 보여요
let pool = null;   // 지금 열린 추가 창에서 찾을 수 있는 모든 과목
function ccBtn(rm, c, i, grp = ''){
  const key = 'c:' + c.id, why = check(rm, key, i, 'course');
  const at = why ? rm.sems.findIndex(s => s.items.some(y => y.cid === c.id || (y.row === 'course' && sameCourse(y.name, c.name)))) : -1;
  const no = !why ? '' : at > -1 ? `${semLabel(at)}에 이미 있어요` : !c.terms.includes(termOf(i)) ? `${c.terms.join('·')}학기에 열려요` : '수강 상한을 넘어요';
  const cat = c.units ? '일반선택' : c.cat;
  return `<button class="cc ${CAT_CLS[cat]}" data-g="${c.group}" ${grp && c.group !== grp ? 'hidden' : ''} data-act="pickSel" aria-pressed="false" data-cr="${c.cr}" data-k="${key}" data-sem="${i}" ${why ? 'disabled' : ''}><span class="cat">${cat}</span><span class="n">${esc(c.name)}</span><span class="m">${no ? `<b>${no}</b>` : `${c.units ? esc(deptOf(c)) : c.group} · ${c.cr}학점`}</span></button>`;
}
const MORE = 40;
// 처음 목록에 없는 과목(다른 학과 · 다른 학기 · 이미 넣은 과목)은 찾을 때만 붙여요. 이미 고른 건 남겨요
function caMore(g, q){
  const box = document.getElementById('ca-list'); if(!box || !pool) return;
  box.querySelectorAll('.caxt').forEach(n => { if(!n.classList.contains('sel')) n.remove(); });
  const has = new Set([...box.querySelectorAll('.cc')].map(b => b.dataset.k)), {rm, i} = pool;
  let hits = q ? pool.all.filter(c => nameHas(c.name, q) && (!g || c.group === g)) : g === '다른 학과' ? pool.all.filter(c => c.units && c.terms.includes(termOf(i))) : [];
  hits = hits.filter(c => !has.has('c:' + c.id));
  const t = document.createElement('template');
  t.innerHTML = hits.slice(0, MORE).map(c => ccBtn(rm, c, i)).join('') + (hits.length > MORE ? `<p class="muted caxt">외 ${hits.length - MORE}개가 더 있어요. 과목명을 검색해 보세요.</p>` : '')
    + (q && !hits.length && ![...box.querySelectorAll('.cc')].some(b => nameHas(b.querySelector('.n').textContent, q)) ? '<p class="blank caxt">찾는 과목이 없어요. 아래 직접 입력으로 넣을 수 있어요.</p>' : '');
  t.content.querySelectorAll('.cc').forEach(b => b.classList.add('caxt'));
  box.append(t.content);
}
function caFilter(){
  const g = document.querySelector('#ca-g .on')?.dataset.g || '', q = (document.getElementById('ca-q')?.value || '').trim();
  caMore(g, q);
  document.querySelectorAll('#ca-list .cc').forEach(b => { b.hidden = !((!g || b.dataset.g === g) && (!q || nameHas(b.querySelector('.n').textContent, q))); });
}
onInput('caF', caFilter);
act('caG', el => { document.querySelectorAll('#ca-g .chip').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); caFilter(); });
act('cellAddGo', el => {
  const b = el.dataset.sem !== undefined ? el : document.querySelector('[data-act="cellAddGo"][data-sem]');
  const i = +b.dataset.sem, row = b.dataset.row, rm = active();
  const name = (document.getElementById('ca-name') || {}).value?.trim();
  if(!name){ toast('이름을 입력해 주세요.', 'bad'); return; }
  const status = statusFor(i, cur());
  if(row === 'course'){
    const cr = Math.max(1, Math.min(6, +document.getElementById('ca-cr').value || 3));
    const cap = capOf(rm.sems[i]);
    if(cap && credits(rm.sems[i]) + cr > cap){ toast(`수강 상한 ${cap}학점을 넘어요.`, 'bad'); return; }
    rm.sems[i].items.push({uid:uid(), row, name, cat:document.getElementById('ca-cat').value, cr, status, grade:'', note:''});
  } else if(row === 'extra') rm.sems[i].items.push({uid:uid(), row, name, pt:Math.max(0, +document.getElementById('ca-pt').value || 0), status, note:''});
  else rm.sems[i].items.push(freeItem(row, name, uid(), 'plan'));
  touch(rm); closeModal(); rerender();
});

// 항목 상세 입력
act('itemEdit', (el, e) => {
  if(e.target.closest('input')) return;
  const rm = active(), f = findItem(rm, el.dataset.uid); if(!f) return;
  const x = f.it, isC = x.row === 'course';
  openModal(`<h3>${esc(x.name)}</h3><div class="meta">${semLabel(f.i)} · ${ROWS.find(r => r.k === x.row).l}${x.cid ? ' · 카탈로그 과목' : ''}</div>
    <div class="sect"><label class="f" for="ie-name">이름</label><input id="ie-name" type="text" value="${esc(x.name)}"></div>
    ${isC ? `<div class="sect grid2"><div><label class="f" for="ie-cat">이수구분</label><select id="ie-cat">${CATS.map(c => `<option ${x.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
      <div><label class="f" for="ie-cr">학점</label><input id="ie-cr" type="number" min="1" max="6" value="${x.cr}"></div></div>` : ''}
    ${x.row === 'extra' ? `<div class="sect"><label class="f" for="ie-pt">비교과 포인트</label><input id="ie-pt" type="number" min="0" step="10" value="${x.pt || 0}"></div>` : ''}
    <div class="sect"><label class="f">진행 상태</label><div class="seg" id="ie-st">${Object.entries(STATUS).map(([k, l]) => `<button class="${x.status === k ? 'on' : ''}" data-act="segPick" data-v="${k}">${l}</button>`).join('')}</div></div>
    ${isC ? `<div class="sect"><label class="f" for="ie-gr">최종 성적 (이수 후)</label><select id="ie-gr"><option value="">미입력</option>${GRADES.map(g => `<option ${x.grade === g ? 'selected' : ''}>${g}</option>`).join('')}</select></div>` : ''}
    ${isC && x.cat === '선택필수교양' ? `<div class="sect"><label class="f" for="ie-area">선택필수교양 영역</label>${areaSel(x, 'ie-area')}</div>` : ''}
    ${isC ? `<div class="sect"><label class="f" id="ie-evl">평가에서 중요한 것 <span class="muted">(여러 개 고를 수 있어요)</span></label><div class="evpick" id="ie-ev" role="group" aria-labelledby="ie-evl">${EVS.map(v => `<button type="button" class="${(x.ev || []).includes(v) ? 'on' : ''}" aria-pressed="${(x.ev || []).includes(v)}" data-act="evPick" data-v="${v}">${v}</button>`).join('')}</div></div>` : ''}
    ${isC ? `<div class="sect"><label class="f" id="ie-wl">수업계획서 평가 비중 <span class="muted">(%, 아는 것만)</span></label><div class="wgrid" role="group" aria-labelledby="ie-wl">${EVS.map(v => `<label>${v}<input type="number" min="0" max="100" step="5" inputmode="numeric" data-w="${v}" value="${(x.w || {})[v] || ''}"></label>`).join('')}</div>
      <p class="muted" style="margin:6px 0 0">수업계획서는 <a href="${SOURCES.syllabus[1]}" target="_blank" rel="noopener noreferrer">${SOURCES.syllabus[0]} ↗</a>에 로그인하면 볼 수 있어요.</p></div>
    <div class="sect"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="ie-season" ${x.season ? 'checked' : ''}> <span>계절학기로 듣기 <span class="muted">(${seasonName(f.i)} · 학기 수강 상한에 넣지 않아요)</span></span></label></div>` : ''}
    <div class="sect"><label class="f" for="ie-note">메모</label><textarea id="ie-note" rows="2" placeholder="${x.row === 'outside' ? '예: 토익 850 목표' : '예: 팀플 많음, 미리 선배에게 질문'}">${esc(x.note || '')}</textarea></div>
    <div class="sect"><label class="f" for="ie-sem">학기 이동</label><select id="ie-sem">${[...Array(SEMS).keys()].map(i => `<option value="${i}" ${i === f.i ? 'selected' : ''}>${semLabel(i)} (${semYear(i, yr())})</option>`).join('')}</select></div>
    <div class="row"><button class="btn danger sm" data-act="itemDel" data-uid="${x.uid}">삭제</button><button class="btn ghost sm right" data-act="mClose">취소</button><button class="btn sm" data-act="itemSave" data-uid="${x.uid}">저장</button></div>`);
});
act('evPick', el => { const on = el.classList.toggle('on'); el.setAttribute('aria-pressed', on); });
act('itemSave', el => {
  const rm = active(), f = findItem(rm, el.dataset.uid); if(!f) return;
  const x = f.it, to = +document.getElementById('ie-sem').value;
  if(to !== f.i){
    const why = check(rm, 'i:' + x.uid, to, x.row);
    if(why){ toast(why, 'bad'); return; }
  }
  // 거절될 입력은 아무것도 바꾸기 전에 먼저 확인해요
  const w = cleanW(Object.fromEntries([...document.querySelectorAll('.wgrid input')].map(n => [n.dataset.w, n.value])));
  const sum = Object.values(w).reduce((a, b) => a + b, 0); if(sum > 100){ toast(`평가 비중 합계가 ${sum}%예요. 100%를 넘지 않게 고쳐 주세요.`, 'bad'); return; }
  x.name = document.getElementById('ie-name').value.trim() || x.name;
  if(x.row === 'course'){ x.cat = document.getElementById('ie-cat').value; x.cr = Math.max(1, Math.min(6, +document.getElementById('ie-cr').value || x.cr)); x.grade = document.getElementById('ie-gr').value; }
  if(x.row === 'extra') x.pt = Math.max(0, +document.getElementById('ie-pt').value || 0);
  x.status = document.querySelector('#ie-st .on').dataset.v;
  x.note = document.getElementById('ie-note').value.trim();
  if(x.row === 'course'){
    x.ev = [...document.querySelectorAll('#ie-ev .on')].map(b => b.dataset.v);
    x.w = w;
    x.season = document.getElementById('ie-season').checked;
    const ar = document.getElementById('ie-area'); if(ar) x.area = ar.value;
  }
  if(to !== f.i){ rm.sems[f.i].items.splice(f.j, 1); x.mine = true; rm.sems[to].items.push(x); }
  touch(rm); logEvent('item_edit', x.status); closeModal(); rerender();
});
act('itemDel', el => { const rm = active(), f = findItem(rm, el.dataset.uid); if(f){ rm.sems[f.i].items.splice(f.j, 1); touch(rm); } closeModal(); rerender(); });
