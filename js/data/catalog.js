// 교과목·비교과·학사제도·교외활동 카탈로그와 졸업요건
// ⚠ 과목명·학점·개설학기·포인트·졸업요건 숫자는 모두 "예시"예요.
//    실제 교육과정표와 HSP 비교과 목록을 받으면 이 파일만 바꾸면 돼요. (Issue #1, #5)
import { findCand, unitById, uname } from './units.js';

/* ===== 졸업요건 (예시 기준) ===== */
export const REQ = {
  total: 130,     // 졸업학점
  track: 39,      // 트랙(학과)별 전공 이수 학점
  gyo: 31,        // 교양 (교양필수 + 일반교양)
  pt: 800,        // 비교과 포인트 (졸업까지)
  cap: 18,        // 학기당 수강신청 상한
  capMax: 21,     // 성적 우수자 최대 상한
  ptSem: 200,     // 학기별 비교과 목표 포인트
};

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

/* ===== 교과목 ===== */
// course = {id, name, cat, cr, y(권장 학년), terms(개설 학기 [1]/[2]/[1,2]), owner(트랙 key / 'unit:<학부id>' / 'gyo' / 'free'), tags, sample}
const C = (id, name, cat, y, terms, owner, tags, cr = 3) => ({id, name, cat, cr, y, terms, owner, tags, sample:true});

// 컴퓨터공학부 (예시 과목명)
const CSE_COMMON = [
  C('cse#b1','C언어프로그래밍','전공기초',1,[1],'unit:cse',['programming']),
  C('cse#b2','컴퓨터개론','전공기초',1,[1],'unit:cse',['programming','security']),
  C('cse#b3','이산수학','전공기초',1,[2],'unit:cse',['math']),
  C('cse#b4','객체지향프로그래밍','전공기초',1,[2],'unit:cse',['programming','mobile']),
  C('cse#r1','자료구조','전공필수',2,[1],'unit:cse',['programming','math']),
  C('cse#r2','컴퓨터구조','전공필수',2,[1],'unit:cse',['programming']),
  C('cse#r3','알고리즘','전공필수',2,[2],'unit:cse',['programming','math']),
  C('cse#r4','데이터베이스','전공필수',2,[2],'unit:cse',['data','web']),
  C('cse#r5','운영체제','전공필수',3,[1],'unit:cse',['programming']),
  C('cse#r6','캡스톤디자인','전공필수',4,[1],'unit:cse',['programming']),
];
const CSE_TRACK = {
  web:[['웹프로그래밍',2,1],['프론트엔드개발',2,2],['서버프로그래밍',2,2],['웹프레임워크',3,1],['웹보안',3,1],['클라우드컴퓨팅',3,2],['웹서비스설계',4,1],['웹프로젝트',4,2]],
  mobile:[['UX디자인',2,1],['모바일UI구현',2,2],['모바일프로그래밍',2,2],['안드로이드프로그래밍',3,1],['iOS프로그래밍',3,2],['크로스플랫폼앱개발',3,2],['모바일서비스프로젝트',4,1],['앱서비스기획',4,2]],
  data:[['확률및통계',2,1],['선형대수',2,1],['데이터분석프로그래밍',2,2],['머신러닝',3,1],['데이터마이닝',3,1],['빅데이터처리',3,2],['데이터시각화',4,1],['빅데이터프로젝트',4,2]],
  vr:[['3D모델링',2,1],['게임엔진활용',2,2],['컴퓨터그래픽스',2,2],['게임프로그래밍',3,1],['가상현실',3,2],['증강현실',3,2],['인터랙티브콘텐츠',4,1],['실감미디어프로젝트',4,2]],
};

// 교양 (예시)
const GYO = [
  C('gyo#r1','사고와 표현','교양필수',1,[1,2],'gyo',['content']),
  C('gyo#r2','대학영어 1','교양필수',1,[1],'gyo',['lang'],2),
  C('gyo#r3','대학영어 2','교양필수',1,[2],'gyo',['lang'],2),
  C('gyo#r4','진로설계와 자기이해','교양필수',1,[1,2],'gyo',['edu'],2),
  ...['현대사회의 쟁점','과학기술과 사회','세계문화의 이해','심리학의 이해','경제학의 이해','통계로 보는 세상',
      '미디어 리터러시','창의적 사고와 문제해결','리더십과 소통','환경과 지속가능성','인공지능과 미래사회','글로벌 시민교육']
    .map((n, i) => C(`gyo#g${i + 1}`, n, '일반교양', 1 + (i % 3), [1, 2], 'gyo', [])),
];
const FREE = ['사회학개론','철학의 이해','외국어 회화','생활 속의 법','체육과 건강','음악의 이해']
  .map((n, i) => C(`free#${i + 1}`, n, '일반선택', 2 + (i % 3), [1, 2], 'free', []));

const roman = ['Ⅰ','Ⅱ','Ⅲ','Ⅳ'];
const short = name => name.replace(/(트랙|학과|학부|전공)$/, '');
const cache = new Map();

// 트랙(또는 학과) key에 속한 과목 목록
export function trackCourses(key, yr = 2026){
  const ck = key + '@' + yr;
  if(cache.has(ck)) return cache.get(ck);
  const c = findCand(key, yr);
  let list = [];
  if(c){
    const [uid, tid] = key.split(':');
    const tags = c.tags;
    if(uid === 'cse' && tid && CSE_TRACK[tid]){
      list = [...CSE_COMMON, ...CSE_TRACK[tid].map(([n, y, t], i) => C(`${key}#s${i + 1}`, n, '전공선택', y, [t], key, tags))];
    } else {
      const s = short(c.name);
      const unitCommon = [];
      if(c.unit && tid){
        const us = short(uname(c.unit, yr));
        unitCommon.push(C(`${uid}#b1`, `${us} 기초 Ⅰ`, '전공기초', 1, [1], `unit:${uid}`, tags.slice(0, 1)));
        unitCommon.push(C(`${uid}#b2`, `${us} 기초 Ⅱ`, '전공기초', 1, [2], `unit:${uid}`, tags.slice(0, 1)));
      } else {
        unitCommon.push(C(`${key}#b1`, `${s} 입문 Ⅰ`, '전공기초', 1, [1], key, tags.slice(0, 1)));
        unitCommon.push(C(`${key}#b2`, `${s} 입문 Ⅱ`, '전공기초', 1, [2], key, tags.slice(0, 1)));
      }
      const req = [['개론',2,1],['방법론',2,2],['실습',3,1],['캡스톤',4,1]].map(([n, y, t], i) => C(`${key}#r${i + 1}`, `${s} ${n}`, '전공필수', y, [t], key, tags));
      const sel = [[2,2],[3,1],[3,1],[3,2],[3,2],[4,1],[4,2],[4,2]].map(([y, t], i) => C(`${key}#s${i + 1}`, `${s} 심화 ${i + 1}`, '전공선택', y, [t], key, tags));
      list = [...unitCommon, ...req, ...sel];
    }
  }
  cache.set(ck, list);
  list.forEach(x => REG.set(x.id, x));
  return list;
}

// 과목이 해당 트랙(학과)의 전공 학점으로 인정되는지
export function countsFor(course, key){
  if(!course || !key || !isMajor(course.cat)) return false;
  if(course.owner === key) return true;
  return course.owner === `unit:${key.split(':')[0]}`;
}

// 로드맵에서 고를 수 있는 전체 카탈로그
export function catalogFor(t1, t2, yr){
  const seen = new Set(), out = [];
  const add = (c, group) => { if(!seen.has(c.id)){ seen.add(c.id); out.push(Object.assign({group}, c)); } };
  if(t1) trackCourses(t1, yr).forEach(c => add(c, '1트랙'));
  if(t2) trackCourses(t2, yr).forEach(c => add(c, '2트랙'));
  GYO.forEach(c => add(c, '교양'));
  FREE.forEach(c => add(c, '일반선택'));
  return out;
}
const REG = new Map([...CSE_COMMON, ...GYO, ...FREE].map(c => [c.id, c]));
export function courseById(id, yr = 2026){
  if(!id) return null;
  if(REG.has(id)) return REG.get(id);
  const key = id.split('#')[0], u = unitById(key);
  if(u && u.tracks.length) trackCourses(`${key}:${u.tracks[0].id}`, yr);  // 학부 공통 과목
  else trackCourses(key, yr);
  return REG.get(id) || null;
}
export const gyoCourses = () => GYO;
export const freeCourses = () => FREE;

/* ===== 비교과 (HSP 예시 프로그램) ===== */
// y: 권장 학년, tags: 관련 분야(비어 있으면 모두에게)
export const EXTRAS = [
  {id:'x1', name:'신입생 진로설계 캠프', pt:40, y:1, terms:[1], tags:[]},
  {id:'x2', name:'전공트랙 탐색 설명회', pt:20, y:1, terms:[2], tags:[]},
  {id:'x3', name:'학습컨설팅', pt:30, y:1, terms:[1,2], tags:[]},
  {id:'x4', name:'트라이앵글 전공트랙팀상담', pt:30, y:2, terms:[1,2], tags:[]},
  {id:'x5', name:'트랙홍보대사 소규모 멘토링', pt:40, y:2, terms:[1,2], tags:[]},
  {id:'x6', name:'독서 토론 프로그램', pt:30, y:1, terms:[1,2], tags:['content','history','lang']},
  {id:'x7', name:'코딩 부트캠프', pt:60, y:2, terms:[1,2], tags:['programming','web','mobile','data','ai','security']},
  {id:'x8', name:'교내 해커톤', pt:60, y:3, terms:[2], tags:['programming','web','mobile','data','ai','security','xr']},
  {id:'x9', name:'디자인 포트폴리오 워크숍', pt:50, y:2, terms:[1,2], tags:['design','space','media','fashion','art','graphics']},
  {id:'x10', name:'공모전 준비 스터디', pt:50, y:3, terms:[1,2], tags:[]},
  {id:'x11', name:'창업 아이디어 경진대회', pt:60, y:3, terms:[1], tags:['startup','biz']},
  {id:'x12', name:'데이터 분석 스터디', pt:40, y:2, terms:[1,2], tags:['data','econ','industrial','ai']},
  {id:'x13', name:'글로벌 문화 교류 프로그램', pt:40, y:2, terms:[1,2], tags:['lang','biz','history']},
  {id:'x14', name:'봉사활동 프로그램', pt:30, y:1, terms:[1,2], tags:[]},
  {id:'x15', name:'현장실습 사전교육', pt:20, y:3, terms:[1,2], tags:[]},
  {id:'x16', name:'자기소개서 클리닉', pt:30, y:4, terms:[1,2], tags:[]},
  {id:'x17', name:'모의면접 프로그램', pt:30, y:4, terms:[1,2], tags:[]},
  {id:'x18', name:'취업 역량 특강', pt:20, y:4, terms:[1,2], tags:[]},
  {id:'x19', name:'정책·법 토론대회', pt:50, y:3, terms:[2], tags:['law','urban','econ']},
  {id:'x20', name:'작품 전시회 참여', pt:50, y:3, terms:[2], tags:['art','dance','design','media','fashion']},
];
export const extraById = id => EXTRAS.find(x => x.id === id) || null;

/* ===== 학사제도 · 교외활동 (예시) ===== */
export const SYSTEMS = ['Micro Degree', '내가그린학기', 'AI전문과정', '계절학기', '교환학생', '현장실습학기', '복수전공·부전공', '휴학'];
export const OUTSIDES = ['공인외국어시험', '자격증 취득', '산학인턴', '외부 공모전', '대외활동·서포터즈', '어학연수', '동아리 활동', '봉사활동'];
