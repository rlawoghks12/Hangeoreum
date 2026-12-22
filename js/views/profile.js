// 내 정보 · 처음 시작 화면
import { st, cloud, save, createRoadmap, resetAll, logEvent, syncStatus, backupText, restoreFrom, roadmapText, rep } from '../store.js';
import { COL, COL_ORDER, UNITS, CHANGES as CHG, CAR_FLAT, unitById, uname, tname, avail, renamed, selectableGroups, keyName, canSingle, firstAllowed } from '../data/units.js';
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
export function trackSelect(name, value, yr, other){
  // 1트랙: 소속 안에서만 (이미 고른 값은 유지) · 2트랙: 자유. 학과·전공은 같은 것을 골라 단일전공으로
  const ok = i => i.key === value || ((name !== 't1' || firstAllowed(i.key, st.profile.unit)) && (i.key !== other || canSingle(i.key)));
  return `<select data-ch="pf" data-k="${name}"><option value="">선택 안 함 (추천받기)</option>${selectableGroups(yr).map(g => [g, g.items.filter(ok)]).filter(x => x[1].length).map(([g, items]) =>
    `<optgroup label="${esc(g.label)}">${items.map(i =>
      `<option value="${i.key}" ${i.key === value ? 'selected' : ''}>${esc(i.name)}${name === 't2' && i.key === other && canSingle(i.key) ? ' · 단일전공 (78학점)' : i.unit && i.unit.tracks.length ? ` · ${esc(uname(i.unit, yr))}` : ''}</option>`).join('')}</optgroup>`).join('')}</select>`;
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
      <div><b>계획수립</b>학기별 교과·비교과·학사제도·교외활동을 드래그로 배치</div>
      <div><b>계획실행</b>학기 중 이수 여부·학점·포인트를 체크하며 달성률 확인</div>
      <div><b>공유·결과확인</b>성공 로드맵 가져오기, 상담용 리포트·포트폴리오 추출</div>
    </div></section>` : `<div class="pagehead"><h1>내 정보</h1><p>바뀐 내용은 자동으로 저장돼요.</p></div>`}
  <div class="card">
    <h2>기본 정보</h2><p class="desc">${cloud.user ? '입력한 내용은 내 계정에 저장돼요.' : '입력한 내용은 이 브라우저에만 저장돼요.' + (cloud.on ? ' <a href="#account">로그인</a>하면 다른 기기에서도 이어서 쓸 수 있어요.' : '')}</p>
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
  ${backupCard(first)}
  <div class="row">
    ${first ? `<button class="btn ghost" data-act="pfStart" data-blank="1">빈 로드맵으로 시작</button>
      <button class="btn lime right" data-act="pfStart">로드맵 초안 만들고 시작하기 →</button>`
    : `<button class="btn danger sm" data-act="pfReset">모든 데이터 초기화</button>
       <button class="btn ghost right" data-act="pfNewRm">이 설정으로 새 로드맵 만들기</button>
       <a class="btn" href="#roadmap">내 로드맵 보기 →</a>`}
  </div>`;
}

/* ----- 백업 · 가져오기 ----- */
function backupCard(first){
  return `<section class="card backup" aria-labelledby="bkH"><h2 id="bkH">백업 · 가져오기</h2>
    <p class="desc">${cloud.user ? '로드맵은 내 계정에 자동으로 저장돼요. 파일로도 따로 보관할 수 있어요.' : '데이터는 이 브라우저에만 저장돼요. 다른 기기로 옮기거나 지워지기 전에 백업 파일로 보관하세요.'} 친구에게 받은 로드맵 파일도 여기서 가져올 수 있어요.</p>
    <div class="row">
      ${first ? '' : `<button class="btn sm" data-act="bkAll">전체 백업 파일 받기</button><button class="btn ghost sm" data-act="bkRm">대표 로드맵만 파일로 받기</button>`}
      <label class="btn ghost sm" style="cursor:pointer">파일에서 가져오기<input type="file" accept="application/json,.json" data-ch="bkFile" class="sr"></label>
      <button class="btn ghost sm" data-act="bkPaste">붙여 넣어 가져오기</button>
      ${first ? '' : '<button class="btn ghost sm" data-act="tkOpen">내가 들은 과목 가져오기</button>'}
    </div>
    <p class="muted" style="margin:10px 0 0">전체 백업을 가져오면 지금 데이터가 백업 내용으로 바뀌어요. 로드맵 파일은 새 로드맵으로 추가돼요.</p>
  </section>`;
}
function fileName(kind){ const d = new Date(); const pad = n => String(n).padStart(2, '0'); return `hangeoreum_${kind}_${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.json`; }
// 다운로드가 막힌 환경(미리보기 등)에서는 복사할 수 있게 내용을 보여 줘요
function offer(text, kind){
  let ok = false;
  try{
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], {type:'application/json'})); a.download = fileName(kind);
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 0); ok = true;
  }catch(e){}
  openModal(`<h3>${kind === 'backup' ? '전체 백업' : '로드맵 파일'}</h3><div class="meta">${ok ? '파일 다운로드를 시작했어요. 받아지지 않았다면 아래 내용을 복사해 메모장에 .json으로 저장하세요.' : '아래 내용을 복사해 .json 파일로 저장하세요.'}</div>
    <textarea readonly rows="8" class="csvbox" aria-label="백업 내용">${esc(text)}</textarea>
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="bkCopy">내용 복사</button><button class="btn sm right" data-act="mClose">닫기</button></div>`);
}
function afterRestore(r){
  if(!r.ok){ toast(r.msg, 'bad'); return; }
  closeModal(); logEvent('restore', r.kind); toast(r.msg, 'ok');
  if(r.kind === 'roadmap') location.hash = '#roadmap'; else rerender();
}
act('bkAll', () => { logEvent('backup', 'all'); offer(backupText(), 'backup'); });
act('bkRm', () => { const r = rep(); if(r){ logEvent('backup', 'roadmap'); offer(roadmapText(r), 'roadmap'); } });
act('bkCopy', async () => { const t = document.querySelector('#modal textarea'); try{ await navigator.clipboard.writeText(t.value); toast('복사했어요.', 'ok'); }catch(e){ t.select(); toast('복사가 막혀 있어요. 선택된 내용을 직접 복사해 주세요.', 'bad'); } });
onChange('bkFile', el => { const f = el.files && el.files[0]; if(!f) return; const fr = new FileReader(); fr.onload = () => afterRestore(restoreFrom(String(fr.result))); fr.readAsText(f); el.value = ''; });
act('bkPaste', () => openModal(`<h3>붙여 넣어 가져오기</h3><div class="meta">백업 파일이나 로드맵 파일의 내용을 그대로 붙여 넣어 주세요.</div>
  <textarea id="bk-text" rows="8" class="csvbox" aria-label="가져올 내용"></textarea>
  <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn sm right" data-act="bkPasteGo">가져오기</button></div>`));
act('bkPasteGo', () => afterRestore(restoreFrom(document.getElementById('bk-text').value)));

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
act('pfReset', () => openModal(`<h3>내 데이터를 모두 지울까요?</h3><p>내 정보, 로드맵, 분석 결과가 모두 지워져요. 되돌릴 수 없으니 먼저 백업해 두세요. (관리자가 넣은 교육과정·일정 데이터는 남아요)</p>
  <div class="row"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn danger sm right" data-act="pfResetGo">모두 지우기</button></div>`));
act('pfResetGo', () => { resetAll(); closeModal(); location.hash = '#profile'; rerender(); toast('초기화했어요.'); });
act('mClose', () => closeModal());
