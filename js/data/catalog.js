// 교과목 · 비교과 · 졸업요건 · 학사 일정
// 예시 데이터는 넣지 않아요. 관리자 화면(#admin → 데이터 관리)에서 넣은 데이터만 써요.
// 지금은 브라우저(localStorage)에 저장되고, 배포 단계에서 store.js만 DB로 바꾸면 돼요.
import { st } from '../store.js';
import { selectableGroups } from './units.js';

/* ===== 이수구분 ===== */
export const CATS = ['전공기초', '전공필수', '전공선택', '교양필수', '일반교양', '일반선택'];
export const CAT_CLS = {'전공기초':'c-base','전공필수':'c-req','전공선택':'c-sel','교양필수':'c-greq','일반교양':'c-gen','일반선택':'c-free'};
export const isMajor = cat => cat === '전공기초' || cat === '전공필수' || cat === '전공선택';
export const isGyo = cat => cat === '교양필수' || cat === '일반교양';

/* ===== 로드맵 행 ===== */
export const ROWS = [
  {k:'course',  l:'교과목',   unit:'학점'},
  {k:'extra',   l:'비교과',   unit:'pt'},
  {k:'system',  l:'학사제도', unit:''},
  {k:'outside', l:'교외활동', unit:''},
];
// 학사제도·교외활동은 '종류' 이름만 제안해요 (데이터가 아니라 입력 도우미)
export const SYSTEMS = ['Micro Degree', '내가그린학기', '계절학기', '교환학생', '현장실습학기', '복수전공·부전공', '휴학'];
export const OUTSIDES = ['공인외국어시험', '자격증 취득', '인턴십', '외부 공모전', '대외활동·서포터즈', '어학연수', '동아리 활동', '봉사활동'];

/* ===== 저장소 ===== */
export const emptyData = () => ({courses:[], extras:[], req:{}, schedule:[]});
const D = () => { if(!st.data) st.data = emptyData(); return st.data; };

/* ===== 졸업요건: 입력하지 않은 값은 null ===== */
export const REQ_FIELDS = [
  {k:'total',  l:'졸업학점',            unit:'학점', hint:'예: 졸업에 필요한 총 이수 학점'},
  {k:'track',  l:'트랙(학과)별 전공 학점', unit:'학점', hint:'1트랙·2트랙 각각 채워야 하는 전공 학점'},
  {k:'gyo',    l:'교양 학점',            unit:'학점', hint:'교양필수 + 일반교양'},
  {k:'pt',     l:'비교과 포인트 (졸업까지)', unit:'pt'},
  {k:'cap',    l:'학기당 수강신청 상한',    unit:'학점'},
  {k:'capMax', l:'성적 우수자 최대 상한',   unit:'학점'},
  {k:'ptSem',  l:'학기별 비교과 목표',      unit:'pt'},
];
const num = v => (typeof v === 'number' && isFinite(v) && v > 0) ? v : null;
export const REQ = new Proxy({}, { get: (_, k) => num(D().req[k]) });
export const hasReq = () => REQ_FIELDS.some(f => REQ[f.k] !== null);
export const rq = (v, unit = '') => v === null || v === undefined ? '–' : `${v}${unit}`;   // 화면 표시용
export function setReq(obj){ const r = D().req = {}; REQ_FIELDS.forEach(f => { const v = num(+obj[f.k]); if(v) r[f.k] = v; }); }

/* ===== 교과목 ===== */
// course = {id, name, cat, cr, y(권장 학년), terms([1]/[2]/[1,2]), owner(트랙 key · 'unit:<학부id>' · 'gyo' · 'free'), tags}
export const allCourses = () => D().courses;
const byOrder = (a, b) => (a.y - b.y) || (a.terms[0] - b.terms[0]) || a.name.localeCompare(b.name, 'ko');
export function trackCourses(key){
  if(!key) return [];
  const uid = key.split(':')[0];
  return D().courses.filter(c => c.owner === key || c.owner === `unit:${uid}`).sort(byOrder);
}
export const gyoCourses = () => D().courses.filter(c => c.owner === 'gyo').sort(byOrder);
export const freeCourses = () => D().courses.filter(c => c.owner === 'free').sort(byOrder);
export const courseById = id => id ? (D().courses.find(c => c.id === id) || null) : null;
export const hasCourses = key => trackCourses(key).length > 0;

// 과목이 해당 트랙(학과)의 전공 학점으로 인정되는지
export function countsFor(course, key){
  if(!course || !key || !isMajor(course.cat)) return false;
  if(course.owner === key) return true;
  return course.owner === `unit:${key.split(':')[0]}`;
}
// 로드맵에서 고를 수 있는 전체 카탈로그
export function catalogFor(t1, t2){
  const seen = new Set(), out = [];
  const add = (c, group) => { if(!seen.has(c.id)){ seen.add(c.id); out.push(Object.assign({group}, c)); } };
  trackCourses(t1).forEach(c => add(c, '1트랙'));
  trackCourses(t2).forEach(c => add(c, '2트랙'));
  gyoCourses().forEach(c => add(c, '교양'));
  freeCourses().forEach(c => add(c, '일반선택'));
  return out;
}

/* ===== 비교과 프로그램 ===== */
// extra = {id, name, pt, y(권장 학년, 없으면 0), terms, tags}
export const extras = () => D().extras;
export const extraById = id => D().extras.find(x => x.id === id) || null;

/* ===== 학사 일정 ===== */
// event = {id, name, start:'YYYY-MM-DD', end:'YYYY-MM-DD'|'' , kind, note}
export const EVENT_KINDS = ['수강신청', '개강·종강', '트랙 선택', '비교과', '상담', '기타'];
export const schedule = () => D().schedule.slice().sort((a, b) => a.start.localeCompare(b.start));
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
// 다가오는(또는 진행 중인) 일정과 D-day
export function upcoming(n = 4){
  const t = today0();
  return schedule().map(e => {
    const s = parse(e.start), en = e.end ? parse(e.end) : s;
    const dd = Math.round((s - t) / 864e5);
    return Object.assign({}, e, {dd, ongoing: s <= t && t <= en, past: en < t});
  }).filter(e => !e.past).slice(0, n);
}
export const ddLabel = e => e.ongoing ? '진행 중' : e.dd === 0 ? 'D-DAY' : `D-${e.dd}`;

/* ===== CSV 가져오기 (관리자) ===== */
// 엑셀에서 복사한 표(탭 구분)나 CSV(쉼표 구분)를 그대로 붙여 넣을 수 있어요.
function splitLine(line){
  if(line.includes('\t')) return line.split('\t').map(s => s.trim());
  const out = []; let cur = '', q = false;
  for(const ch of line){
    if(ch === '"'){ q = !q; continue; }
    if(ch === ',' && !q){ out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}
export function parseTable(text){
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(splitLine);
}
const parseTerms = v => { const s = String(v || ''); const t = [1, 2].filter(n => s.includes(String(n))); return t.length ? t : [1, 2]; };
const isHeader = row => /과목|프로그램|이름|name/i.test(row[0] || '');
let seq = 0;
const newId = p => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

// 교과목: 과목명, 이수구분, 학점, 권장학년, 개설학기  (owner와 tags는 화면에서 고른 소속으로 정해요)
export function importCourses(text, owner, tags = []){
  const rows = parseTable(text), added = [], errors = [];
  rows.forEach((r, i) => {
    if(i === 0 && isHeader(r)) return;
    const [name, cat, cr, y, terms] = r;
    if(!name){ errors.push(`${i + 1}번째 줄: 과목명이 비어 있어요.`); return; }
    if(!CATS.includes(cat)){ errors.push(`${i + 1}번째 줄 '${name}': 이수구분은 ${CATS.join('·')} 중 하나여야 해요.`); return; }
    const c = {id:newId('c'), name:name.slice(0, 60), cat, cr:Math.max(1, Math.min(6, Math.round(+cr) || 3)), y:Math.max(1, Math.min(4, Math.round(+y) || 1)),
      terms:parseTerms(terms), owner, tags:tags.slice(0, 4)};
    if(D().courses.some(x => x.owner === owner && x.name === c.name)){ errors.push(`${i + 1}번째 줄 '${name}': 이미 등록된 과목이에요.`); return; }
    D().courses.push(c); added.push(c);
  });
  return {added, errors};
}
// 비교과: 프로그램명, 포인트, 권장학년, 운영학기
export function importExtras(text, tags = []){
  const rows = parseTable(text), added = [], errors = [];
  rows.forEach((r, i) => {
    if(i === 0 && isHeader(r)) return;
    const [name, pt, y, terms] = r;
    if(!name){ errors.push(`${i + 1}번째 줄: 프로그램명이 비어 있어요.`); return; }
    if(D().extras.some(x => x.name === name)){ errors.push(`${i + 1}번째 줄 '${name}': 이미 등록된 프로그램이에요.`); return; }
    const x = {id:newId('x'), name:name.slice(0, 60), pt:Math.max(0, Math.round(+pt) || 0), y:Math.max(0, Math.min(4, Math.round(+y) || 0)), terms:parseTerms(terms), tags:tags.slice(0, 6)};
    D().extras.push(x); added.push(x);
  });
  return {added, errors};
}
export function addEvent(e){ const x = Object.assign({id:newId('e')}, e); D().schedule.push(x); return x; }
export function removeBy(kind, id){ const d = D(); d[kind] = d[kind].filter(x => x.id !== id); }
export function clearKind(kind, pred = () => true){ const d = D(); d[kind] = d[kind].filter(x => !pred(x)); }

// 소속 선택지: 트랙·학과 + 학부 공통 + 교양 + 일반선택
export function ownerOptions(yr){
  const groups = selectableGroups(yr).filter(g => g.col !== 'extra' || g.items.length);
  const units = new Map();
  groups.forEach(g => g.items.forEach(i => { if(i.unit && i.unit.tracks.length) units.set(i.unit.id, i.unit); }));
  return {groups, units:[...units.values()]};
}
