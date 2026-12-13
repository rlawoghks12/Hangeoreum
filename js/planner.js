// 로드맵 자동 배치: 1·2트랙과 교양 과목을 권장 학기·개설 학기·수강 상한에 맞춰 8학기에 배치해요.
import { REQ, trackCourses, gyoCourses, freeCourses, EXTRAS, isGyo } from './data/catalog.js';
import { keyTags } from './data/units.js';

export const SEMS = 8;
export const termOf = i => (i % 2) + 1;              // 0→1학기, 1→2학기
export const semLabel = i => `${(i >> 1) + 1}학년 ${termOf(i)}학기`;
export const semYear = (i, entry) => `${+entry + (i >> 1)}-${termOf(i)}`;
export const emptySem = () => ({goal:'', cap:REQ.cap, ptGoal:REQ.ptSem, items:[]});
export const credits = sem => sem.items.filter(x => x.row === 'course').reduce((s, x) => s + (x.cr || 0), 0);
export const points = (sem, onlyDone) => sem.items.filter(x => x.row === 'extra' && (!onlyDone || x.status === 'done')).reduce((s, x) => s + (x.pt || 0), 0);
export const statusFor = (i, cur) => i < cur ? 'done' : i === cur ? 'apply' : 'plan';

export function courseItem(c, uid, status = 'plan'){
  return {uid, row:'course', cid:c.id, name:c.name, cat:c.cat, cr:c.cr, status, grade:'', note:''};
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
    if(credits(sems[i]) + course.cr <= sems[i].cap) return i;
  }
  return -1;
}

export function autoFill({t1, t2, yr, cur = 0, uid}){
  const sems = Array.from({length:SEMS}, emptySem);
  const placed = new Set();
  const put = (c, from) => {
    if(placed.has(c.id)) return;
    let i = fitSem(sems, c, from);
    if(i < 0) i = fitSem(sems, Object.assign({}, c, {terms:[1, 2]}), from);
    if(i < 0) return;
    placed.add(c.id);
    sems[i].items.push(courseItem(c, uid(), statusFor(i, cur)));
  };
  const at = c => (c.y - 1) * 2 + (c.terms[0] - 1);
  const t1c = t1 ? trackCourses(t1, yr) : [], t2c = t2 ? trackCourses(t2, yr) : [];
  const gy = gyoCourses();

  // 1) 교양필수 → 2) 1트랙 → 3) 2트랙 (권장 학기 순)
  [...gy.filter(c => c.cat === '교양필수'), ...t1c, ...t2c].sort((a, b) => at(a) - at(b)).forEach(c => put(c, at(c)));

  // 4) 일반교양으로 교양 학점 채우기 (학점이 적은 1~3학년 학기부터)
  const lowest = (pred) => [...Array(SEMS).keys()].filter(pred).sort((a, b) => credits(sems[a]) - credits(sems[b]) || a - b);
  const addTo = (c, idxs) => { for(const i of idxs){ if(credits(sems[i]) + c.cr <= sems[i].cap && c.terms.includes(termOf(i))){ placed.add(c.id); sems[i].items.push(courseItem(c, uid(), statusFor(i, cur))); return true; } } return false; };
  const gyoNow = () => sems.flatMap(s => s.items).filter(x => isGyo(x.cat)).reduce((s, x) => s + x.cr, 0);
  for(const c of gy.filter(c => c.cat === '일반교양')){ if(gyoNow() >= REQ.gyo) break; addTo(c, lowest(i => i < 6)); }

  // 5) 일반선택으로 졸업학점 채우기 (가장 여유 있는 학기부터)
  const total = () => sems.reduce((s, x) => s + credits(x), 0);
  const frees = [...freeCourses(), ...gy.filter(c => c.cat === '일반교양' && !placed.has(c.id))];
  let k = 0;
  while(total() < REQ.total && k < 40){
    const c = frees[k] || {id:`free#x${k}`, name:'일반선택 (자유 선택)', cat:'일반선택', cr:3, terms:[1, 2], y:3};
    k++;
    if(placed.has(c.id)) continue;
    if(!addTo(c, lowest(() => true))) break;
  }

  // 6) 비교과: 학년에 맞는 프로그램을 학기당 100pt 안팎 (관심 분야 우선)
  const tags = new Set([...keyTags(t1, yr), ...keyTags(t2, yr)]);
  const usable = EXTRAS.filter(x => !x.tags.length || x.tags.some(t => tags.has(t)));
  const usedX = new Set();
  for(let i = 0; i < SEMS; i++){
    const y = (i >> 1) + 1;
    const pick = usable.filter(x => !usedX.has(`${x.id}@${y}`) && x.terms.includes(termOf(i)) && Math.abs(x.y - y) <= 1)
      .sort((a, b) => (b.tags.length - a.tags.length) || (Math.abs(a.y - y) - Math.abs(b.y - y)));
    let pt = 0;
    for(const x of pick){ if(pt >= 100) break; usedX.add(`${x.id}@${y}`); pt += x.pt; sems[i].items.push(extraItem(x, uid(), statusFor(i, cur))); }
  }

  // 7) 교외활동 추천 (예시)
  sems[2].items.push(Object.assign(freeItem('outside', '공인외국어시험', uid(), statusFor(2, cur)), {auto:true}));
  sems[5].items.push(Object.assign(freeItem('outside', '산학인턴', uid(), statusFor(5, cur)), {auto:true}));
  return sems;
}
