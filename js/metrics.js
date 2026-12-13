// 로드맵 달성률 · 졸업요건 계산
import { REQ, courseById, countsFor, isGyo, isMajor } from './data/catalog.js';
import { credits, points, termOf, semLabel, SEMS } from './planner.js';
import { GP } from './ui.js';

export function stats(rm, yr = 2026){
  const z = () => ({plan:0, done:0});
  const s = {t1:z(), t2:z(), gyo:z(), other:z(), total:z(), pt:z(), items:{all:0, done:0}, gpa:null, gpaN:0, warns:[], sems:[]};
  if(!rm) return s;
  let gpSum = 0, gpCr = 0;
  rm.sems.forEach((sem, i) => {
    const ss = {i, cr:credits(sem), cap:sem.cap, pt:points(sem), ptDone:points(sem, true), ptGoal:sem.ptGoal,
      n:sem.items.length, done:sem.items.filter(x => x.status === 'done').length,
      courses:sem.items.filter(x => x.row === 'course'), crDone:0};
    sem.items.forEach(x => {
      s.items.all++; if(x.status === 'done') s.items.done++;
      if(x.row === 'extra'){ s.pt.plan += x.pt || 0; if(x.status === 'done') s.pt.done += x.pt || 0; }
      if(x.row !== 'course' || x.status === 'fail') return;
      const c = courseById(x.cid, yr) || {cat:x.cat};
      const cat = x.cat || c.cat;
      const bucket = rm.t1 && countsFor(c, rm.t1) ? s.t1 : rm.t2 && countsFor(c, rm.t2) ? s.t2 : isGyo(cat) ? s.gyo : s.other;
      const done = x.status === 'done';
      [bucket, s.total].forEach(b => { b.plan += x.cr || 0; if(done) b.done += x.cr || 0; });
      if(done) ss.crDone += x.cr || 0;
      if(done && x.grade && GP[x.grade] !== undefined){ gpSum += GP[x.grade] * x.cr; gpCr += x.cr; }
      if(c.terms && !c.terms.includes(termOf(i))) s.warns.push({lv:'w', t:`${semLabel(i)}의 '${x.name}'은 ${c.terms.map(t => t + '학기').join('·')}에만 개설돼요.`, i});
    });
    if(ss.cr > sem.cap) s.warns.push({lv:'x', t:`${semLabel(i)} 수강 학점 ${ss.cr}학점이 상한 ${sem.cap}학점을 넘어요.`, i});
    s.sems.push(ss);
  });
  if(gpCr){ s.gpa = Math.round(gpSum / gpCr * 100) / 100; s.gpaN = gpCr; }
  const lack = (b, need, label) => { if(b.plan < need) s.warns.push({lv:'x', t:`${label} 계획 학점이 ${b.plan}학점으로 졸업요건 ${need}학점보다 ${need - b.plan}학점 부족해요.`}); };
  if(rm.t1) lack(s.t1, REQ.track, '1트랙'); else s.warns.push({lv:'w', t:'1트랙이 아직 정해지지 않았어요.'});
  if(rm.t2) lack(s.t2, REQ.track, '2트랙'); else s.warns.push({lv:'w', t:'2트랙이 아직 정해지지 않았어요.'});
  lack(s.gyo, REQ.gyo, '교양');
  lack(s.total, REQ.total, '총');
  if(s.pt.plan < REQ.pt) s.warns.push({lv:'w', t:`비교과 계획이 ${s.pt.plan}pt로 목표 ${REQ.pt}pt보다 적어요.`});
  return s;
}

// 대시보드 3대 달성률: 졸업학점 · 비교과포인트 · 로드맵 전체 진행률
export function rates(s){
  return {
    credit: Math.min(100, Math.round(s.total.done / REQ.total * 100)),
    pt: Math.min(100, Math.round(s.pt.done / REQ.pt * 100)),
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
