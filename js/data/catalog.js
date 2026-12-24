// 교과목 · 비교과 · 졸업요건 · 학사 일정
// 예시 데이터는 넣지 않아요. 학교 공식 데이터(official.js)를 기본으로 쓰고, 관리자 화면에서 넣은 값이 있으면 그 값이 우선이에요.
// 지금은 브라우저(localStorage)에 저장되고, 배포 단계에서 store.js만 DB로 바꾸면 돼요.
import { st } from '../store.js';
import { selectableGroups, unitById } from './units.js';
import { OFFICIAL_COURSES, OFFICIAL_REQ, OFFICIAL_REQ_FP, OFFICIAL_SCHEDULE, normName, gyoTerm } from './official.js';

/* ===== 이수구분 ===== */
export const CATS = ['전공기초', '전공필수', '전공선택', '교양필수', '선택필수교양', '일반교양', '일반선택'];
export const CAT_CLS = {'전공기초':'c-base','전공필수':'c-req','전공선택':'c-sel','교양필수':'c-greq','선택필수교양':'c-gsel','일반교양':'c-gen','일반선택':'c-free'};
export const isMajor = cat => cat === '전공기초' || cat === '전공필수' || cat === '전공선택';
export const isGyo = cat => cat === '교양필수' || cat === '선택필수교양' || cat === '일반교양';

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
export const emptyData = () => ({courses:[], extras:[], req:{}, schedule:[], off:false});
const D = () => { if(!st.data) st.data = emptyData(); return st.data; };
// 공식 데이터 사용 여부 (관리자 화면에서 끌 수 있어요)
export const officialOn = () => !D().off;
export function setOfficial(on){ D().off = !on; }
const col = () => { const u = unitById(st.profile.unit); return u ? u.col : ''; };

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
export const REQ = new Proxy({}, { get: (_, k) => num(D().req[k]) ?? (officialOn() ? num((col() === 'fp' ? OFFICIAL_REQ_FP : OFFICIAL_REQ)[k]) : null) });
export const reqEdited = () => REQ_FIELDS.some(f => num(D().req[f.k]) !== null);
export const hasReq = () => REQ_FIELDS.some(f => REQ[f.k] !== null);
export const rq = (v, unit = '') => v === null || v === undefined ? '–' : `${v}${unit}`;   // 화면 표시용
export function setReq(obj){ const r = D().req = {}; REQ_FIELDS.forEach(f => { const v = num(+obj[f.k]); if(v && v !== REQ[f.k]) r[f.k] = v; }); }   // 공식 값과 다른 것만 저장

/* ===== 교과목 ===== */
// course = {id, name, cat, cr, y(권장 학년), terms([1]/[2]/[1,2]), owner(트랙 key · 'unit:<학부id>' · 'gyo' · 'free'), tags}
// 공식 과목 + 관리자가 넣은 과목 (같은 소속에 같은 이름이면 관리자 과목이 우선)
let memo = {key:null, list:[]};
export function allCourses(){
  const mine = D().courses;
  if(!officialOn()) return mine;
  if(!mine.length) return OFFICIAL_COURSES;
  const sig = mine.map(c => c.id).join();
  if(memo.key !== sig){ const has = new Set(mine.map(c => c.owner + '|' + normName(c.name))); memo = {key:sig, list:[...mine, ...OFFICIAL_COURSES.filter(c => !has.has(c.owner + '|' + normName(c.name)))]}; }
  return memo.list;
}
export const sameCourse = (a, b) => normName(a) === normName(b);
const byOrder = (a, b) => (a.owner === 'gyo' && b.owner === 'gyo' ? CATS.indexOf(a.cat) - CATS.indexOf(b.cat) : 0) || (a.y - b.y) || (a.terms[0] - b.terms[0]) || a.name.localeCompare(b.name, 'ko');
export function trackCourses(key){
  if(!key) return [];
  const uid = key.split(':')[0];
  return allCourses().filter(c => c.owner === key || c.owner === `unit:${uid}`).sort(byOrder);
}
// 공식 교양필수는 소속에 따라 달라요: 외국인 유학생은 별도 과목, 미래플러스대학은 기준이 달라 넣지 않아요.
// 듣는 학기도 단과대학별로 정해져 있어요. 상상력인재학부는 '한성 이마기난스' 대신 'AI+X 전공탐색'을 들어요.
const forMe = c => {
  if(!c.official || c.aud === 'all') return !c.official || ['hum', 'soc', 'des', 'it', 'cc', 'glo', ''].includes(col());
  const free = st.profile.unit === 'cc_free';
  if(c.aud === 'free') return free;
  if(c.aud === 'glo') return col() === 'glo';
  if(c.name === '한성 이마기난스' && (free || +st.profile.entry >= 2027)) return false;   // 2027학년도부터 없어질 예정 (교수 안내, 공식 발표 전)
  return !['glo', 'fp'].includes(col());
};
export const myGyoTerm = c => c && c.official && c.cat === '교양필수' && forMe(c) ? gyoTerm(c.name, col()) : null;
export const gyoCourses = () => allCourses().filter(c => c.owner === 'gyo' && forMe(c)).map(c => { const t = myGyoTerm(c); return t ? Object.assign({}, c, {terms:[t]}) : c; }).sort(byOrder);
export const freeCourses = () => allCourses().filter(c => c.owner === 'free').sort(byOrder);
export const courseById = id => id ? (allCourses().find(c => c.id === id) || null) : null;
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
  const add = (c, group) => { const k = normName(c.name); if(!seen.has(k)){ seen.add(k);   // 두 트랙에 같은 과목이 있으면 한 번만
    out.push(Object.assign({group}, c)); } };
  trackCourses(t1).forEach(c => add(c, '1트랙'));
  trackCourses(t2).forEach(c => add(c, '2트랙'));
  gyoCourses().forEach(c => add(c, '교양'));
  freeCourses().forEach(c => add(c, '일반선택'));
  return out;
}

// 다른 학과의 전공 과목: 내 트랙은 아니지만 들을 수 있는 과목이에요. 같은 이름은 한 번만, 여는 학과를 모아 보여요.
// 유학생·미래플러스대학 과목은 그 대학 학생에게만 보여요.
export function otherCourses(t1, t2){
  const mine = new Set(catalogFor(t1, t2).map(c => normName(c.name))), map = new Map();
  allCourses().forEach(c => {
    if(!isMajor(c.cat) || c.owner === 'gyo' || c.owner === 'free') return;
    const u = unitById(c.owner.replace(/^unit:/, '').split(':')[0]), k = normName(c.name);
    if(!u || mine.has(k) || (['glo', 'fp'].includes(u.col) && u.col !== col())) return;
    const hit = map.get(k);
    if(hit){ if(!hit.units.includes(u)) hit.units.push(u); return; }
    map.set(k, Object.assign({group:'다른 학과', units:[u]}, c));
  });
  return [...map.values()].sort(byOrder);
}
// 띄어쓰기·가운뎃점(·)을 빼먹어도 찾아요: '안전신뢰' → '안전·신뢰 AI 구현'
export const nameHas = (name, q) => normName(name).includes(normName(q));

/* ===== 비교과 프로그램 ===== */
// extra = {id, name, pt, y(권장 학년, 없으면 0), terms, tags}
export const extras = () => D().extras;
export const extraById = id => D().extras.find(x => x.id === id) || null;

/* ===== 학사 일정 ===== */
// event = {id, name, start:'YYYY-MM-DD', end:'YYYY-MM-DD'|'' , kind, note}
export const EVENT_KINDS = ['수강신청', '개강·종강', '트랙 선택', '비교과', '상담', '기타'];
export const schedule = () => [...D().schedule, ...(officialOn() ? OFFICIAL_SCHEDULE : [])].sort((a, b) => a.start.localeCompare(b.start));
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
const EV_SET = ['출석', '태도', '과제', '시험', '팀플', '발표'];
const cleanEv = v => String(v || '').split(/[\/·,\s]+/).filter((x, i, a) => EV_SET.includes(x) && a.indexOf(x) === i);
const parseTerms = v => { const s = String(v || ''); const t = [1, 2].filter(n => s.includes(String(n))); return t.length ? t : [1, 2]; };
const isHeader = row => /과목|프로그램|이름|name/i.test(row[0] || '');
let seq = 0;
const newId = p => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

// 교과목: 과목명, 이수구분, 학점, 권장학년, 개설학기  (owner와 tags는 화면에서 고른 소속으로 정해요)
export function importCourses(text, owner, tags = []){
  const rows = parseTable(text), added = [], errors = [];
  rows.forEach((r, i) => {
    if(i === 0 && isHeader(r)) return;
    const [name, cat, cr, y, terms, ev] = r;
    if(!name){ errors.push(`${i + 1}번째 줄: 과목명이 비어 있어요.`); return; }
    if(!CATS.includes(cat)){ errors.push(`${i + 1}번째 줄 '${name}': 이수구분은 ${CATS.join('·')} 중 하나여야 해요.`); return; }
    const c = {id:newId('c'), name:name.slice(0, 60), cat, cr:Math.max(1, Math.min(6, Math.round(+cr) || 3)), y:Math.max(1, Math.min(4, Math.round(+y) || 1)),
      terms:parseTerms(terms), owner, tags:tags.slice(0, 4), ev:cleanEv(ev)};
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
