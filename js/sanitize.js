// 다른 사람이 만든 데이터(공유 로드맵, 가져온 파일)를 화면에 쓰기 전에 정해진 모양만 남겨요.
// 서버(netlify/functions/shared.mjs)와 화면이 같은 규칙을 써요.
const ROW = ['course', 'extra', 'system', 'outside'];
const CAT = ['전공기초', '전공필수', '전공선택', '교양필수', '선택필수교양', '일반교양', '일반선택'];
const STATUS = ['plan', 'apply', 'done', 'fail'];
const EV = ['출석', '태도', '과제', '시험', '팀플', '발표'];
const AREA = ['인문학적 상상력', '사회과학적 상상력', '과학기술 상상력', '예술과 스포츠 상상력', '융합적 상상력'];
const GRADE = ['A+', 'A0', 'B+', 'B0', 'C+', 'C0', 'D+', 'D0', 'F', 'P'];
// 꺾쇠와 제어 문자를 빼고 길이를 제한해요
export const text = (v, n = 80) => typeof v === 'string' ? v.replace(/[<>\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, ' ').trim().slice(0, n) : '';
const id = (v, n = 60) => typeof v === 'string' && /^[A-Za-z0-9_:.\-]+$/.test(v) ? v.slice(0, n) : null;
const num = (v, max) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0; };
export const trackKey = v => typeof v === 'string' && /^[a-z0-9_]{1,24}(:[a-z0-9_]{1,24})?$/i.test(v) ? v : null;

function item(x, i, priv){
  if(!x || typeof x !== 'object' || !ROW.includes(x.row)) return null;
  const name = text(x.name, 60); if(!name) return null;
  const o = {uid:'x' + i, row:x.row, name, status:priv && STATUS.includes(x.status) ? x.status : 'plan', note:priv ? text(x.note, 500) : ''};
  if(x.row === 'course') Object.assign(o, {cid:id(x.cid), cat:CAT.includes(x.cat) ? x.cat : '일반선택', cr:num(x.cr, 24), owner:id(x.owner), area:AREA.includes(x.area) ? x.area : '', season:x.season === true, w:Object.fromEntries(EV.map(k => [k, Math.round(+((x.w || {})[k]))]).filter(([, n]) => n > 0 && n <= 100)), ev:(Array.isArray(x.ev) ? x.ev : []).filter((v, i, a) => EV.includes(v) && a.indexOf(v) === i), grade:priv && GRADE.includes(x.grade) ? x.grade : ''});
  if(x.row === 'extra') Object.assign(o, {xid:id(x.xid), pt:num(x.pt, 2000)});
  return o;
}
// priv=false(공유용): 성적·이수 상태·메모·학기 목표는 빼요. priv=true(내 파일 가져오기): 남겨요.
export function cleanRoadmap(rm, priv = false){
  if(!rm || !Array.isArray(rm.sems) || rm.sems.length !== 8) return null;
  let n = 0;
  return {
    title:text(rm.title, 60) || '로드맵', career:text(rm.career, 40), t1:trackKey(rm.t1), t2:trackKey(rm.t2),
    sems:rm.sems.map(s => ({
      goal:priv ? text(s && s.goal, 300) : '', cap:s && s.cap ? num(s.cap, 40) : null, ptGoal:s && s.ptGoal ? num(s.ptGoal, 5000) : null,
      items:(s && Array.isArray(s.items) ? s.items : []).slice(0, 40).map(x => item(x, n++, priv)).filter(Boolean)})),
    after5:[0, 1, 2, 3, 4].map(i => text(Array.isArray(rm.after5) ? rm.after5[i] : '', 200)),
  };
}
// 관리자 데이터처럼 모양이 다양한 값: 글자만 안전하게, 크기·깊이 제한
export function deepClean(v, d = 0){
  if(typeof v === 'string') return text(v, 300);
  if(typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if(typeof v === 'boolean' || v === null) return v;
  if(d > 5 || typeof v !== 'object') return null;
  if(Array.isArray(v)) return v.slice(0, 5000).map(x => deepClean(x, d + 1));
  return Object.fromEntries(Object.entries(v).filter(([k]) => /^[A-Za-z0-9_]{1,30}$/.test(k) && k !== '__proto__').slice(0, 60).map(([k, x]) => [k, deepClean(x, d + 1)]));
}
