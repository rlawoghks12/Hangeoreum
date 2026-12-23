// 로드맵 달성률 · 졸업요건 계산
import { REQ, myGyoTerm, hasReq, courseById, countsFor, isGyo, isMajor } from './data/catalog.js';
import { isSingle } from './data/units.js';
import { st } from './store.js';
import { AREAS, SEL_RULE } from './planner.js';
import { officialOn } from './data/catalog.js';
import { unitById } from './data/units.js';
import { credits, points, termOf, semLabel, SEMS, capOf, ptGoalOf } from './planner.js';
import { GP } from './ui.js';

export function stats(rm, yr = 2026){
  const z = () => ({plan:0, done:0});
  const s = {t1:z(), t2:z(), gyo:z(), other:z(), total:z(), pt:z(), items:{all:0, done:0}, gpa:null, gpaN:0, warns:[], sems:[]};
  if(!rm) return s;
  let gpSum = 0, gpCr = 0; const off = [];
  rm.sems.forEach((sem, i) => {
    const ss = {i, cr:credits(sem), cap:capOf(sem), pt:points(sem), ptDone:points(sem, true), ptGoal:ptGoalOf(sem),
      n:sem.items.length, done:sem.items.filter(x => x.status === 'done').length,
      courses:sem.items.filter(x => x.row === 'course'), crDone:0};
    sem.items.forEach(x => {
      s.items.all++; if(x.status === 'done') s.items.done++;
      if(x.row === 'extra'){ s.pt.plan += x.pt || 0; if(x.status === 'done') s.pt.done += x.pt || 0; }
      if(x.row !== 'course' || x.status === 'fail') return;
      const c = courseById(x.cid) || {cat:x.cat, owner:x.owner};
      const cat = x.cat || c.cat;
      // 단일전공이면 앞의 39학점은 1트랙, 나머지는 2트랙 칸에 채워요 (합쳐서 78학점)
      const over = isSingle(rm.t1, rm.t2) && REQ.track && s.t1.plan >= REQ.track;
      const bucket = rm.t1 && !over && countsFor(c, rm.t1) ? s.t1 : rm.t2 && countsFor(c, rm.t2) ? s.t2 : isGyo(cat) ? s.gyo : s.other;
      const done = x.status === 'done';
      [bucket, s.total].forEach(b => { b.plan += x.cr || 0; if(done) b.done += x.cr || 0; });
      if(done) ss.crDone += x.cr || 0;
      if(done && x.grade && GP[x.grade] !== undefined){ gpSum += GP[x.grade] * x.cr; gpCr += x.cr; }
      const gt = i < 2 && i >= +st.profile.cur && !x.grade && !x.mine && !x.season && !/^영어커뮤니케이션/.test(x.name) && myGyoTerm(c); if(gt && gt !== i + 1) off.push(`${x.name} → ${gt}학기`);
      if(c.terms && !x.season && !c.terms.includes(termOf(i))) s.warns.push({lv:'w', t:`${semLabel(i)}의 '${x.name}'은 ${c.terms.map(t => t + '학기').join('·')}에만 개설돼요.`, i});
    });
    if(ss.cap && ss.cr > ss.cap) s.warns.push({lv:'x', t:`${semLabel(i)} 수강 학점 ${ss.cr}학점이 상한 ${ss.cap}학점을 넘어요.`, i});
    s.sems.push(ss);
  });
  if(gpCr){ s.gpa = Math.round(gpSum / gpCr * 100) / 100; s.gpaN = gpCr; }
  if(off.length) s.warns.push({lv:'w', fix:'gyoSem', t:`교양필수는 단과대학마다 듣는 학기가 정해져 있어요. 우리 단과대학 기준: ${off.join(', ')}`});
  // 졸업요건은 관리자가 입력한 항목만 점검해요
  const lack = (b, need, label, fix) => { if(need && b.plan < need) s.warns.push({lv:'x', fix, t:`${label} 계획 학점이 ${b.plan}학점으로 졸업요건 ${need}학점보다 ${need - b.plan}학점 부족해요.`}); };
  if(rm.t1) lack(s.t1, REQ.track, '1트랙', '1트랙'); else s.warns.push({lv:'w', t:'1트랙이 아직 정해지지 않았어요.'});
  if(rm.t2) lack(s.t2, REQ.track, '2트랙', '2트랙'); else s.warns.push({lv:'w', t:'2트랙이 아직 정해지지 않았어요.'});
  lack(s.gyo, REQ.gyo, '교양', '교양');
  // 선택필수교양: 영역 4개 이상(유학생 3개)에서 1과목 이상, 모두 15학점
  const col = (unitById(st.profile.unit) || {}).col;
  if(officialOn() && col !== 'fp'){
    const sel = rm.sems.flatMap(m => m.items).filter(x => x.row === 'course' && x.status !== 'fail' && x.cat === '선택필수교양');
    const cr = sel.reduce((a, x) => a + (x.cr || 0), 0), got = AREAS.filter(a => sel.some(x => x.area === a)), none = sel.filter(x => !AREAS.includes(x.area)).length, need = col === 'glo' ? SEL_RULE.areasGlo : SEL_RULE.areas;
    s.sel = {cr, need, areas:got, none, n:sel.length};
    if(cr < SEL_RULE.credits) s.warns.push({lv:'x', fix:'교양', t:`선택필수교양 계획이 ${cr}학점이에요. ${SEL_RULE.credits}학점이 필요해요.`});
    if(got.length < need){
      if(none) s.warns.push({lv:'w', fix:'area', t:`선택필수교양 ${none}과목의 영역을 아직 고르지 않았어요. 지금 확인된 영역은 ${got.length}개이고, ${need}개 영역 이상이 필요해요.`});
      else if(sel.length) s.warns.push({lv:'x', fix:'교양', t:`선택필수교양이 ${got.length}개 영역뿐이에요. ${need}개 영역 이상에서 1과목 이상 들어야 해요. 남은 영역: ${AREAS.filter(a => !got.includes(a)).map(a => a.replace(' 상상력', '').replace('적', '')).join(', ')}`});
    }
  }
  lack(s.total, REQ.total, '총');
  if(REQ.pt && s.pt.plan < REQ.pt) s.warns.push({lv:'w', fix:'extra', t:`비교과 계획이 ${s.pt.plan}pt로 목표 ${REQ.pt}pt보다 적어요.`});
  if(!hasReq()) s.warns.push({lv:'i', t:'졸업요건 기준이 아직 입력되지 않아 학점 점검은 하지 않았어요.'});
  s.req = hasReq();
  return s;
}

// 대시보드 3대 달성률: 졸업학점 · 비교과포인트 · 로드맵 전체 진행률
export function rates(s){
  return {
    credit: REQ.total ? Math.min(100, Math.round(s.total.done / REQ.total * 100)) : null,
    pt: REQ.pt ? Math.min(100, Math.round(s.pt.done / REQ.pt * 100)) : null,
    items: s.items.all ? Math.round(s.items.done / s.items.all * 100) : 0,
  };
}

// 특정 학기까지 누적 (멘토 비교용)
export function cumulative(rm, upto){
  let cr = 0, pt = 0, gs = 0, gc = 0;
  rm.sems.slice(0, upto + 1).forEach(sem => sem.items.forEach(x => {
    if(x.row === 'course'){ cr += x.cr || 0; if(x.grade && GP[x.grade] !== undefined){ gs += GP[x.grade] * x.cr; gc += x.cr; } }
    if(x.row === 'extra') pt += x.pt || 0;
  }));
  return {cr, pt, gpa: gc ? Math.round(gs / gc * 100) / 100 : null};
}
export { SEMS };
