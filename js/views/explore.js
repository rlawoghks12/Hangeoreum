// 1순위 ② 진로로드맵 공유 및 추천 (계획공유)
// 성공 로드맵 · 진로 멘토 리스트: 검색, 탭 필터, 조회, 가져오기, 내 로드맵 익명 공개
import { st, cloud, save, rep, publicList, publicById, importPublic, bump, touch, logEvent, isSimple } from '../store.js';
import { REQ, ROWS } from '../data/catalog.js';
import { keyName } from '../data/units.js';
import { SEMS, semLabel, credits, points } from '../planner.js';
import { stats } from '../metrics.js';
import { togglePublic } from '../cloud.js';
import { esc, act, onChange, onInput, rerender, openModal, closeModal, toast, STATUS } from '../ui.js';

const ui = {tab:'all', q:'', sort:'views'};
let pending = null;
export const openLater = id => { pending = id; };
const yr = () => +st.profile.entry;
const TABS = [['all','전체'],['career','희망진로'],['t1','1트랙'],['t2','2트랙'],['rec','전공추천형'],['alum','졸업동문'],['stud','재학생']];
const ICON = {'졸업동문':'졸', '재학생':'재', '전공추천형':'추'};

function mine(){ const r = rep(), p = st.profile; return {career:(r && r.career) || p.career || '', t1:(r && r.t1) || p.t1, t2:(r && r.t2) || p.t2}; }
function filtered(){
  const m = mine(), q = ui.q.toLowerCase();
  const words = m.career.split(/[\s·,/]+/).filter(w => w.length >= 2);
  return publicList().filter(e => {
    const r = e.roadmap;
    if(ui.tab === 'career' && !(words.some(w => (e.career + e.keywords.join(' ')).includes(w)) || (e.career && m.career.includes(e.career)))) return false;
    if(ui.tab === 't1' && !(m.t1 && (r.t1 === m.t1 || r.t2 === m.t1))) return false;
    if(ui.tab === 't2' && !(m.t2 && (r.t1 === m.t2 || r.t2 === m.t2))) return false;
    if(ui.tab === 'rec' && e.type !== '전공추천형') return false;
    if(ui.tab === 'alum' && e.type !== '졸업동문') return false;
    if(ui.tab === 'stud' && e.type !== '재학생') return false;
    if(q){ const hay = [e.career, e.org, e.type, ...(e.keywords || []), keyName(r.t1, yr()), keyName(r.t2, yr())].join(' ').toLowerCase(); if(!hay.includes(q)) return false; }
    return true;
  }).sort((a, b) => (b.uploaded ? 1 : 0) - (a.uploaded ? 1 : 0) || (b[ui.sort] || 0) - (a[ui.sort] || 0));
}

export function render(){
  const list = filtered(), m = mine();
  const tabHint = {career: m.career ? `희망 진로 '${m.career}'와 비슷한 로드맵` : '내 정보에서 희망 진로를 입력하면 비슷한 로드맵을 보여 줘요.',
    t1: m.t1 ? `${keyName(m.t1, yr())}을 이수한 로드맵` : '1트랙을 정하면 같은 트랙 로드맵을 보여 줘요.',
    t2: m.t2 ? `${keyName(m.t2, yr())}을 이수한 로드맵` : '2트랙을 정하면 같은 트랙 로드맵을 보여 줘요.'}[ui.tab];
  return `
  <div class="pagehead"><h1>로드맵 탐색</h1><span class="phase">계획공유</span>
    <p>졸업 동문·선배의 성공 로드맵과 센터 추천 로드맵을 보고, 마음에 들면 내 로드맵으로 가져와 고쳐 쓰세요.</p></div>
  <div class="card">
    <div class="xhead"><h2 style="margin:0">성공 로드맵 · 진로 멘토 리스트</h2>
      <div class="xsearch right"><input type="search" data-in="xQ" value="${esc(ui.q)}" placeholder="키워드, 전공, 희망진로, 취업처 등" aria-label="로드맵 검색"></div></div>
    <div class="xtabs" role="tablist">${TABS.map(([k, l]) => `<button class="${ui.tab === k ? 'on' : ''}" data-act="xTab" data-k="${k}" role="tab">${l}</button>`).join('')}
      <select data-ch="xSort" style="width:auto;margin-left:auto;align-self:center" aria-label="정렬"><option value="views" ${ui.sort === 'views' ? 'selected' : ''}>조회수순</option><option value="imports" ${ui.sort === 'imports' ? 'selected' : ''}>가져오기순</option></select></div>
    ${tabHint ? `<p class="muted">${esc(tabHint)}</p>` : ''}
    ${list.length ? `<div class="xhd" aria-hidden="true"><span></span><span>유형</span><span>진로</span><span class="hide">소속·이력</span><span>1트랙</span><span class="hide2">2트랙</span><span class="hide">조회·가져오기</span></div>` : ''}
    <div class="xlist">${list.length ? list.map(row).join('')
      : publicList().length ? '<p class="muted" style="padding:20px;text-align:center">조건에 맞는 로드맵이 없어요.</p>'
      : `<div class="empty" style="margin-top:6px"><h2>아직 공유된 로드맵이 없어요</h2>
          <p>학생성공·전공설계센터가 올린 추천·우수 졸업생 로드맵과, 학생들이 익명으로 공개한 로드맵이 여기에 모여요.</p>
          <div class="row"><a class="btn sm" href="#roadmap">내 로드맵 공개하기</a>${isSimple() || (cloud.on && !(cloud.user && cloud.user.admin)) ? '' : '<a class="btn ghost sm" href="#admin">관리자: 추천 로드맵 올리기</a>'}</div></div>`}</div>
  </div>
  <div class="card"><h2>내 로드맵 공개 관리</h2><p class="desc">공개하면 이름 없이 진로·트랙·계획만 다른 학생에게 보여요. ${cloud.on ? (cloud.user ? '성적·이수 여부·메모는 공개되지 않아요.' : '<a href="#account">로그인</a>하면 공개할 수 있어요.') : '지금은 이 브라우저 안에서만 공유돼요.'}</p>
    ${st.roadmaps.length ? st.roadmaps.map(r => `<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)">
      <b>${r.id === st.repId ? '★ ' : ''}${esc(r.title)}</b><span class="muted">${esc(keyName(r.t1, yr()))} + ${esc(keyName(r.t2, yr()))}</span>
      ${r.shareId && r.updated > (r.sharedAt || 0) + 5000 ? `<button class="btn ghost xs right" data-act="pubUpdate" data-id="${r.id}">바뀐 내용 다시 공개</button>` : ''}
      <label class="right" style="cursor:pointer"><input type="checkbox" data-ch="xPub" data-id="${r.id}" ${r.public ? 'checked' : ''}> 익명 공개</label></div>`).join('') : '<p class="muted">아직 만든 로드맵이 없어요.</p>'}
  </div>`;
}
function row(e){
  const r = e.roadmap, cls = e.type === '졸업동문' ? 'alum' : e.type === '전공추천형' ? 'rec' : '';
  return `<div class="xrow"><div class="av ${cls}" aria-hidden="true">${e.mine ? '나' : ICON[e.type] || '·'}</div>
    <a href="#" class="ty" data-act="xOpen" data-id="${e.id}">${e.mine ? '나 (공개 중)' : e.type}${e.uploaded ? ' <span class="pill new">추천</span>' : ''}</a>
    <div class="car">${esc(e.career)}</div><div class="org">${esc(e.org)}</div>
    <div class="tk"><span class="pill t1">1트랙</span><span>${esc(keyName(r.t1, yr()))}</span></div>
    <div class="tk t2"><span class="pill t2">2트랙</span><span>${esc(keyName(r.t2, yr()))}</span></div>
    <div class="cnt">👁 ${e.views}<br>⤓ ${e.imports}</div></div>`;
}

export function mount(){ if(pending){ const id = pending; pending = null; openDetail(id); } }

// skipEmpty: 한 줄이 통째로 비어 있으면 빼요 (상담용 리포트)
export function miniTable(rm, skipEmpty){
  return `<div class="mini"><table><tr><th></th>${[...Array(SEMS).keys()].map(i => `<th>${semLabel(i)}</th>`).join('')}</tr>
    ${ROWS.filter(r => !skipEmpty || r.k === 'course' || rm.sems.some(s => s.items.some(x => x.row === r.k))).map(r => `<tr><th>${r.l}</th>${rm.sems.map(s => `<td>${s.items.filter(x => x.row === r.k).map(x =>
      `<span>${x.status === 'done' ? '✓ ' : ''}${esc(x.name)}${x.grade ? ` (${x.grade})` : ''}</span>`).join('') || '<span class="muted">-</span>'}
      ${r.k === 'course' ? `<span class="muted">${credits(s)}학점</span>` : r.k === 'extra' ? `<span class="muted">${points(s)}pt</span>` : ''}</td>`).join('')}</tr>`).join('')}
  </table></div>`;
}
function openDetail(id){
  const e = publicById(id); if(!e) return;
  if(!e.mine){ bump(id, 'views'); logEvent('roadmap_view', id); }
  const s = stats(e.roadmap, yr()), r = e.roadmap;
  openModal(`<div class="row"><span class="pill">${e.mine ? '나의 공개 로드맵' : e.type}</span><h3 style="margin:0">${esc(e.career)}</h3><span class="muted">${esc(e.org)}</span>
      <button class="btn ghost sm right" data-act="mClose">닫기</button></div>
    <div class="meta" style="margin-top:6px"><span class="pill t1">1트랙</span> ${esc(keyName(r.t1, yr()))} · <span class="pill t2">2트랙</span> ${esc(keyName(r.t2, yr()))}
      ${e.gpa ? ` · 평점 ${e.gpa}` : ''} · 👁 ${e.views + (e.mine ? 0 : 1)} · ⤓ ${e.imports}</div>
    <div class="kpis" style="margin-bottom:12px">
      <div class="kpi"><b>${s.total.plan}</b><span>계획 학점</span></div><div class="kpi"><b>${s.t1.plan}/${s.t2.plan}</b><span>1·2트랙 학점</span></div>
      <div class="kpi"><b>${s.pt.plan}</b><span>비교과 pt</span></div><div class="kpi"><b>${r.sems.flatMap(x => x.items).filter(x => x.row === 'system' || x.row === 'outside').length}</b><span>학사제도·교외활동</span></div>
      ${cloud.on ? `<div class="kpi"><b>${s.items.all}</b><span>전체 항목</span></div>` : `<div class="kpi"><b>${s.items.all ? Math.round(s.items.done / s.items.all * 100) : 0}%</b><span>이수 진행률</span></div>`}</div>
    ${miniTable(r)}
    ${(r.after5 || []).some(Boolean) ? `<h3 style="margin-top:14px">졸업 후 5년 계획</h3><ol style="margin:0;padding-left:20px;font-size:14px">${r.after5.map(x => `<li>${esc(x || '-')}</li>`).join('')}</ol>` : ''}
    <div class="row" style="margin-top:14px">${e.mine ? '<span class="muted">내 로드맵이에요. 진로로드맵 화면에서 고칠 수 있어요.</span>'
      : `<span class="muted">가져오면 내 로드맵으로 복사돼요. 이수 체크·성적은 비워진 상태로 시작해요.</span>${cloud.user && cloud.user.admin ? `<button class="btn danger sm" data-act="pubTake" data-id="${e.id}">목록에서 내리기</button>` : ''}<button class="btn lime right" data-act="xImport" data-id="${e.id}">내 로드맵으로 가져오기</button>`}</div>`, true);
}

act('xTab', el => { ui.tab = el.dataset.k; rerender(); });
onChange('xSort', el => { ui.sort = el.value; rerender(); });
onInput('xQ', el => {
  ui.q = el.value.trim(); const pos = el.selectionStart; rerender();
  const n = document.querySelector('[data-in="xQ"]'); if(n){ n.focus(); try{ n.setSelectionRange(pos, pos); }catch(err){} }
});
act('xOpen', el => openDetail(el.dataset.id));
act('xImport', el => {
  const e = publicById(el.dataset.id); if(!e) return;
  const rm = importPublic(e); closeModal();
  toast(`'${rm.title}'을 만들었어요. 내 상황에 맞게 고쳐 보세요.`, 'ok');
  location.hash = '#roadmap';
});
onChange('xPub', el => { const r = st.roadmaps.find(x => x.id === el.dataset.id);
  if(cloud.on && r){ togglePublic(r, el.checked); rerender(); return; }
  if(r){ r.public = el.checked; touch(r); logEvent('roadmap_public', String(el.checked)); } rerender(); });
