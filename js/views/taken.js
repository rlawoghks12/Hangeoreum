// 내가 들은 과목 가져오기: 종합정보시스템·e-class에서 복사한 표를 붙여 넣으면 과목·학기·성적을 찾아 로드맵에 반영해요.
// 학교 계정으로 로그인하지 않고, 붙여 넣은 내용도 이 브라우저 안에서만 처리해요. (서버로 보내지 않아요)
import { st, save, rep, active, uid, touch, logEvent } from '../store.js';
import { allCourses, catalogFor, isMajor, courseById } from '../data/catalog.js';
import { normName } from '../data/official.js';
import { SEMS, semLabel, semYear, courseItem } from '../planner.js';
import { esc, act, openModal, closeModal, rerender, toast, GRADES } from '../ui.js';

const yr = () => +st.profile.entry, cur = () => +st.profile.cur;
const key = s => normName(s).replace(/[/()[\]:,.'"]/g, '');
let rows = [];

const TERM = {'1':0, '2':1, '여름':0, '하계':0, '겨울':1, '동계':1};
function findSem(line){
  const m = line.match(/(20\d{2})\s*(?:학년도|년도|년|[-./])?\s*[-./]?\s*(?:제\s*)?(1|2|여름|하계|겨울|동계)\s*(?:계절)?\s*(?:학기)?(?![\d])/);
  if(!m) return null;
  const i = (+m[1] - yr()) * 2 + TERM[m[2]];
  return i >= 0 && i < SEMS ? {i, season:!/^[12]$/.test(m[2])} : null;
}
const gradeOf = t => { const g = t.toUpperCase().replace(/\s/g, ''); const f = /^[ABCD]$/.test(g) ? g + '0' : g === 'PASS' ? 'P' : g; return GRADES.includes(f) ? f : ''; };
// 과목명으로 볼 수 없는 칸 (이수구분·교수·코드 등)
const NOISE = /^(전공|교양|일반|자유)?(기초|필수|선택|선택필수|교필|교선|전필|전선|전기|일교|일선|선필교|교양필수|교양선택|전공기초|전공필수|전공선택|일반교양|일반선택|선택필수교양)$|^(과목명|교과목명?|학점|성적|등급|평점|이수구분|학년도?|학기|담당교수|교수명?|합계|소계|취득학점|신청학점|평점평균|재수강|비고|주간|야간|주|야)$/;

export function parseTaken(text){
  const rm = active() || rep(), mine = catalogFor(rm && rm.t1, rm && rm.t2);
  const dict = new Map();
  [...mine, ...allCourses()].forEach(c => { const k = key(c.name); if(k.length >= 2 && !dict.has(k)) dict.set(k, c); });
  const mineIds = new Set(mine.map(c => c.id)), names = [...dict.keys()].filter(k => k.length >= 4).sort((a, b) => b.length - a.length);
  const out = [], seen = new Set(); let sem = null, season = false;
  text.split(/\r?\n/).forEach(raw => {
    const line = raw.replace(/\u00a0/g, ' ').trim(); if(!line) return;
    const f0 = findSem(line), f = f0 ? f0.i : null; if(f0){ sem = f0.i; season = f0.season; }
    const cells = (line.includes('\t') ? line.split('\t') : line.split(/\s{2,}|\s*[|,]\s*/)).map(s => s.trim()).filter(Boolean);
    const words = line.split(/\s+/);
    // 1) 칸 하나가 과목명과 똑같음 → 2) 줄 안에 과목명이 들어 있음(긴 이름 먼저)
    let c = null, name = '';
    for(const x of cells){ const hit = dict.get(key(x)); if(hit){ c = hit; break; } }
    if(!c){ const k = key(line), n = names.find(z => k.includes(z)); if(n) c = dict.get(n); }
    const grade = [...cells, ...words].map(gradeOf).find(Boolean) || '';
    const crTok = [...cells, ...words].find(t => /^[1-6](\.0)?$/.test(t));
    if(!c){
      // 목록에 없는 과목: 성적이나 학점이 같이 있는 줄만, 가장 긴 글자 칸을 이름으로 봐요
      if(!grade && !crTok) return;
      name = cells.filter(x => /[가-힣A-Za-z]{2,}/.test(x) && !NOISE.test(x.replace(/\s/g, '')) && !gradeOf(x) && !findSem(x) && !/^[A-Z]{1,4}\d{3,}/.test(x)).sort((a, b) => b.length - a.length)[0] || '';
      if(!name || name.length > 50 || /합계|소계|평균|총/.test(name)) return;
    }
    const nm = c ? c.name : name, k = key(nm);
    if(seen.has(k)){ const r = out.find(z => key(z.name) === k); if(r){ if(grade) r.grade = grade; if(f !== null){ r.sem = sem; r.season = season; } } return; }
    seen.add(k);
    out.push({name:nm, cid:c && mineIds.has(c.id) ? c.id : null, cat:c ? (mineIds.has(c.id) || !isMajor(c.cat) ? c.cat : '일반선택') : '일반선택',
      cr:c ? c.cr : Math.round(+crTok) || 3, grade, sem, season:sem !== null && season, known:!!c, on:true});
  });
  return out;
}

export function openTaken(){
  openModal(`<h3>내가 들은 과목 가져오기</h3>
    <ol style="margin:8px 0 12px;padding-left:20px;font-size:14.5px;line-height:1.7">
      <li>종합정보시스템에 로그인해서 <b>성적이나 수강 내역이 표로 나오는 화면</b>을 열어요.</li>
      <li>표를 마우스로 끌어 선택하고 복사해요. (Ctrl+C) PC에서 하면 편해요.</li>
      <li>아래에 붙여 넣으면 과목·학기·성적을 찾아 줘요.</li></ol>
    <label class="f" for="tk-text">붙여 넣기 <span class="muted">(과목명만 한 줄에 하나씩 적어도 돼요)</span></label>
    <textarea id="tk-text" class="csvbox" rows="8" placeholder="예)&#10;2026학년도 1학기&#10;사고와 표현	3	A+&#10;한성 이마기난스	3	B+"></textarea>
    <p class="muted" style="margin:8px 0 0">학교 아이디나 비밀번호는 받지 않아요. 붙여 넣은 내용은 이 브라우저 안에서만 처리해요.</p>
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="mClose">닫기</button><button class="btn sm right" data-act="tkParse">과목 찾기 →</button></div>`);
}
act('tkOpen', openTaken);
act('tkParse', () => {
  const t = document.getElementById('tk-text').value;
  if(!t.trim()){ toast('복사한 표를 붙여 넣어 주세요.', 'bad'); return; }
  rows = parseTaken(t);
  if(!rows.length){ toast('과목을 찾지 못했어요. 과목명이 보이는 표를 복사했는지 확인해 주세요.', 'bad'); return; }
  // 학기를 못 찾은 과목은 지난 학기(없으면 지금 학기)로
  rows.forEach(r => { r.guess = r.sem === null; if(r.guess) r.sem = Math.max(0, cur() - 1); });
  preview();
});
function preview(){
  const un = rows.filter(r => !r.known).length, g = rows.filter(r => r.guess).length;
  openModal(`<h3>과목 ${rows.length}개를 찾았어요</h3><div class="meta">맞는지 확인하고, 틀린 곳은 고쳐 주세요.</div>
    ${g ? `<p class="cnote">${g}개는 학기를 찾지 못해 '${semLabel(Math.max(0, cur() - 1))}'로 뒀어요. 실제 학기로 바꿔 주세요.</p>` : ''}
    ${un ? `<p class="cnote">${un}개는 학교 과목 목록에 없는 이름이에요. 과목이 아닌 줄이면 체크를 풀어 주세요.</p>` : ''}
    <div class="tklist">${rows.map((r, i) => `<div class="tk"><input type="checkbox" id="tk-on-${i}" checked aria-label="${esc(r.name)} 가져오기">
      <label for="tk-on-${i}" class="n">${esc(r.name)}<small>${r.cat} · ${r.cr}학점${r.season ? ' · 계절학기' : ''}${r.known ? '' : ' · 목록에 없음'}</small></label>
      <select id="tk-s-${i}" aria-label="${esc(r.name)} 학기">${[...Array(SEMS).keys()].map(s => `<option value="${s}" ${s === r.sem ? 'selected' : ''}>${semLabel(s)}</option>`).join('')}</select>
      <select id="tk-g-${i}" aria-label="${esc(r.name)} 성적"><option value="">성적</option>${GRADES.map(x => `<option ${x === r.grade ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`).join('')}</div>
    <label style="display:flex;gap:8px;align-items:flex-start;margin-top:12px;cursor:pointer;font-size:14.5px"><input type="checkbox" id="tk-clean" checked style="margin-top:4px"> <span>지난 학기에 자동으로 넣어 둔 과목 중 이 목록에 없는 과목은 빼기</span></label>
    <div class="row" style="margin-top:14px"><button class="btn ghost sm" data-act="tkOpen">← 다시 붙여 넣기</button><button class="btn sm right" data-act="tkApply">로드맵에 반영</button></div>`);
}
act('tkApply', () => {
  const rm = active() || rep(); if(!rm) return;
  const v = id => document.getElementById(id), c0 = cur();
  const pick = rows.map((r, i) => Object.assign({}, r, {on:v(`tk-on-${i}`).checked, sem:+v(`tk-s-${i}`).value, grade:v(`tk-g-${i}`).value})).filter(r => r.on);
  if(!pick.length){ toast('가져올 과목을 하나 이상 골라 주세요.', 'bad'); return; }
  const ks = new Set(pick.map(r => key(r.name)));
  let dropped = 0;
  if(v('tk-clean').checked) for(let i = 0; i < c0; i++) rm.sems[i].items = rm.sems[i].items.filter(x => { const keep = x.row !== 'course' || ks.has(key(x.name)) || !x.cid || x.grade || x.note; if(!keep) dropped++; return keep; });
  pick.forEach(r => {
    let it = null;
    rm.sems.forEach(s => { const j = s.items.findIndex(x => x.row === 'course' && key(x.name) === key(r.name)); if(j > -1) it = s.items.splice(j, 1)[0]; });
    if(!it){ const c = courseById(r.cid); it = c ? courseItem(c, uid()) : {uid:uid(), row:'course', name:r.name, cat:r.cat, cr:r.cr, note:''}; }
    it.grade = r.grade; it.mine = true; it.season = !!r.season; it.status = r.grade === 'F' ? 'fail' : r.sem < c0 || r.grade ? 'done' : r.sem === c0 ? 'apply' : 'plan';
    rm.sems[r.sem].items.push(it);
  });
  rm.pastOk = true;
  touch(rm); logEvent('taken_import', String(pick.length)); save(); closeModal();
  toast(`${pick.length}과목을 반영했어요.${dropped ? ` 듣지 않은 ${dropped}과목은 뺐어요.` : ''}`, 'ok'); rerender();
});
