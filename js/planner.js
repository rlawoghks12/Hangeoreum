// 로드맵 자동 배치: 1·2트랙·교양 과목을 권장 학기·개설 학기·수강 상한·트랙별 기준 학점에 맞춰 8학기에 배치해요.
// 과목 데이터가 없으면 빈 로드맵이 돼요. (예시 과목으로 채우지 않아요)
import { REQ, trackCourses, gyoCourses, freeCourses, extras, isGyo } from './data/catalog.js';
import { keyTags, isSingle } from './data/units.js';
import { normName } from './data/official.js';

export const SEMS = 8;
export const termOf = i => (i % 2) + 1;              // 0→1학기, 1→2학기
export const semLabel = i => `${(i >> 1) + 1}학년 ${termOf(i)}학기`;
export const semYear = (i, entry) => `${+entry + (i >> 1)}-${termOf(i)}`;
// cap·ptGoal이 null이면 졸업요건(관리자 입력)의 기본값을 따라가요. 그것도 없으면 상한·목표 없음.
export const emptySem = () => ({goal:'', cap:null, ptGoal:null, items:[]});
export const capOf = sem => sem.cap || REQ.cap || null;
export const ptGoalOf = sem => sem.ptGoal || REQ.ptSem || null;
const fits = (sem, cr) => { const c = capOf(sem); return !c || credits(sem) + cr <= c; };
export const seasonName = i => termOf(i) === 1 ? '여름 계절학기' : '겨울 계절학기';   // 그 학기가 끝난 뒤의 계절학기
export const seasonCredits = sem => sem.items.filter(x => x.row === 'course' && x.season).reduce((s, x) => s + (x.cr || 0), 0);
export const credits = sem => sem.items.filter(x => x.row === 'course' && !x.season).reduce((s, x) => s + (x.cr || 0), 0);
export const points = (sem, onlyDone) => sem.items.filter(x => x.row === 'extra' && (!onlyDone || x.status === 'done')).reduce((s, x) => s + (x.pt || 0), 0);
export const statusFor = (i, cur) => i < cur ? 'done' : i === cur ? 'apply' : 'plan';

// 평가에서 중요한 요소 (학생이나 관리자가 직접 표시해요)
// 선택필수교양 배분이수 영역 (교양교육과정 이수학점, 24학번 이후)
export const AREAS = ['인문학적 상상력', '사회과학적 상상력', '과학기술 상상력', '예술과 스포츠 상상력', '융합적 상상력'];
export const SEL_RULE = {credits:15, areas:4, areasGlo:3};
export const EVS = ['출석', '태도', '과제', '시험', '팀플', '발표'];
// 수업계획서 평가 비중(%): {출석:20, 시험:50 …}
export const cleanW = w => { const o = {}; if(w && typeof w === 'object') EVS.forEach(k => { const n = Math.round(+w[k]); if(n > 0 && n <= 100) o[k] = n; }); return o; };
export const cleanEv = v => (Array.isArray(v) ? v : String(v || '').split(/[\/·,\s]+/)).filter((x, i, a) => EVS.includes(x) && a.indexOf(x) === i);
export function courseItem(c, uid, status = 'plan'){
  return {uid, row:'course', cid:c.id, name:c.name, cat:c.cat, cr:c.cr, owner:c.owner, status, grade:'', note:'', ev:cleanEv(c.ev)};
}
export function extraItem(x, uid, status = 'plan'){
  return {uid, row:'extra', xid:x.id, name:x.name, pt:x.pt, status, note:''};
}
export function freeItem(row, name, uid, status = 'plan'){
  return {uid, row, name, status, note:''};
}

// 개설 학기와 상한을 지키며 넣을 수 있는 가장 이른 학기
export function fitSem(sems, course, from){
  for(let i = Math.max(0, from); i < SEMS; i++){
    if(!course.terms.includes(termOf(i))) continue;
    if(fits(sems[i], course.cr)) return i;
  }
  return -1;
}

// 자동 배치에서 빼는 과목: 선발·신청이 필요한 현장실습 과목
// 선택필수교양·일반교양은 취향이 중요해서 자동으로 넣지 않고 학생이 골라요. '디자인공예 …'는 교직 과목이에요.
const SELECTIVE = /IPP|인턴십|^디자인공예/;
const CAPSTONE = /캡스톤|종합설계/;
// keep: 지난 학기(cur 이전)에 이미 들은 항목. 주면 그 학기들은 그대로 두고 지금 학기부터만 새로 배치해요.
export function autoFill({t1, t2, yr, cur = 0, uid, keep = null}){
  const sems = Array.from({length:SEMS}, emptySem), lock = keep ? Math.min(cur, SEMS) : 0;
  const placed = new Set();   // 과목 id와 이름 (두 트랙에 같은 과목이 있어도 한 번만)
  const has = c => placed.has(c.id) || placed.has(normName(c.name));
  const mark = c => { placed.add(c.id); placed.add(normName(c.name)); };
  for(let i = 0; i < lock; i++) (keep[i] || []).forEach(x => { sems[i].items.push(x); if(x.row === 'course'){ if(x.cid) placed.add(x.cid); placed.add(normName(x.name)); } });
  // 권장 학년의 개설 학기 중 학점이 적은 쪽부터
  const slots = c => c.terms.map(t => (c.y - 1) * 2 + t - 1).sort((a, b) => credits(sems[a]) - credits(sems[b]) || a - b);
  const put = c => {
    if(has(c)) return false;
    const from = slots(c).filter(k => k >= lock), start = Math.max(lock, Math.min(...slots(c)));
    let i = from.find(k => fits(sems[k], c.cr)) ?? -1;
    if(i < 0) i = fitSem(sems, c, start);
    if(i < 0) i = fitSem(sems, Object.assign({}, c, {terms:[1, 2]}), start);
    if(i < 0) return false;
    mark(c);
    sems[i].items.push(courseItem(c, uid(), statusFor(i, cur)));
    return true;
  };
  const at = c => (c.y - 1) * 2 + (c.terms[0] - 1);
  const gy = gyoCourses();

  // 1) 교양필수
  gy.filter(c => c.cat === '교양필수').sort((a, b) => at(a) - at(b)).forEach(put);

  // 2) 두 트랙의 전공기초·전공필수(캡스톤 먼저 확보) → 3) 트랙별 기준 학점까지 전공선택으로 채워요
  //    기준 학점이 없으면 등록된 과목을 모두 넣어요
  const single = isSingle(t1, t2);   // 단일전공: 한 학과에서 78학점
  const need = REQ.track && REQ.track * (single ? 2 : 1), sum = {};
  const add = (key, c) => { const n = sum[key] || 0; if(n < need && n + c.cr <= need + 2 && put(c)) sum[key] = n + c.cr; };
  const rank = c => c.cat === '전공기초' ? 0 : CAPSTONE.test(c.name) ? 1 : 2;
  const keys = [...new Set([t1, t2].filter(Boolean))];
  if(!need) keys.forEach(k => trackCourses(k).forEach(put));
  else {
    keys.forEach(k => trackCourses(k).filter(c => (c.cat === '전공기초' || c.cat === '전공필수') && !SELECTIVE.test(c.name))
      .sort((a, b) => rank(a) - rank(b) || at(a) - at(b)).forEach(c => add(k, c)));
    keys.forEach(k => {
      let pool = trackCourses(k).filter(c => c.cat === '전공선택' && !SELECTIVE.test(c.name));
      const load = c => Math.min(...slots(c).filter(i => i >= lock).map(i => credits(sems[i])), 99);
      // 2학년 이후 과목 중 학점이 가장 적은 학기의 것부터 골라 학기별로 고르게 (1학년 선택과목은 모자랄 때만)
      while((sum[k] || 0) < need && (pool = pool.filter(c => !has(c))).length){
        const next = pool.sort((a, b) => (a.y === 1) - (b.y === 1) || load(a) - load(b) || at(a) - at(b))[0];
        pool = pool.filter(c => c !== next);
        add(k, next);
      }
    });
  }

  // 4) 일반교양으로 교양 학점 채우기 (학점이 적은 1~3학년 학기부터)
  const lowest = (pred) => [...Array(SEMS).keys()].filter(i => i >= lock && pred(i)).sort((a, b) => credits(sems[a]) - credits(sems[b]) || a - b);
  const addTo = (c, idxs) => { for(const i of idxs){ if(fits(sems[i], c.cr) && c.terms.includes(termOf(i))){ mark(c); sems[i].items.push(courseItem(c, uid(), statusFor(i, cur))); return true; } } return false; };
  const gyoNow = () => sems.flatMap(s => s.items).filter(x => isGyo(x.cat)).reduce((s, x) => s + x.cr, 0);
  if(REQ.gyo) for(const c of gy.filter(c => c.cat === '일반교양' && !c.official)){ if(gyoNow() >= REQ.gyo) break; addTo(c, lowest(i => i < 6)); }

  // 5) 일반선택으로 졸업학점 채우기 (가장 여유 있는 학기부터)
  const total = () => sems.reduce((s, x) => s + credits(x), 0);
  // (졸업학점이 입력돼 있고, 등록된 일반선택·일반교양 과목이 있을 때만. 빈 '자유 선택' 칸은 만들지 않아요)
  const frees = [...freeCourses(), ...gy.filter(c => c.cat === '일반교양' && !c.official && !has(c))];
  if(REQ.total) for(const c of frees){
    if(total() >= REQ.total) break;
    if(has(c)) continue;
    addTo(c, lowest(() => true));
  }

  // 6) 비교과: 등록된 프로그램 중 학년·학기에 맞는 것을 학기 목표 pt만큼 (없으면 학기당 2개, 관심 분야 우선)
  const tags = new Set([...keyTags(t1, yr), ...keyTags(t2, yr)]);
  const usable = extras().filter(x => !x.tags.length || x.tags.some(t => tags.has(t)));
  const usedX = new Set();
  for(let i = lock; i < SEMS; i++){
    const y = (i >> 1) + 1;
    const pick = usable.filter(x => !usedX.has(`${x.id}@${y}`) && x.terms.includes(termOf(i)) && (!x.y || Math.abs(x.y - y) <= 1))
      .sort((a, b) => (b.tags.length - a.tags.length) || (Math.abs(a.y - y) - Math.abs(b.y - y)));
    const goal = REQ.ptSem; let pt = 0, n = 0;
    for(const x of pick){ if(goal ? pt >= goal : n >= 2) break; usedX.add(`${x.id}@${y}`); pt += x.pt; n++; sems[i].items.push(extraItem(x, uid(), statusFor(i, cur))); }
  }
  return sems;
}
