// 저장 계층: 지금은 브라우저(localStorage)에 저장해요.
// 배포 단계에서 load/save/publicList/publish 부분만 DB(예: Supabase) 호출로 바꾸면
// 화면 코드는 그대로 쓸 수 있도록 여기 한곳에 모아 뒀어요. (Issue #3)
import { autoFill, emptySem, SEMS, statusFor } from './planner.js';
import { buildSamples } from './data/samples.js';
import { keyName } from './data/units.js';

const KEY = 'hangeoreum-v3';
const emptyDetail = () => ({like:'', good:'', exp:'', goal:'', avoid:''});

function fresh(){
  return {
    v:3, seq:1,
    profile:{name:'', entry:2026, unit:'cse', cur:1, career:'', t1:null, t2:null,
      interests:[], hs:[], careers:[], riasec:[], mode:'simple', detail:emptyDetail()},
    analysis:null, analyzed:false,
    roadmaps:[], repId:null, activeId:null,
    views:{}, imports:{}, uploads:[], log:[],
    ui:{mode:'simple'},
  };
}
function load(){ try{ const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; }catch(e){ return null; } }
export let st = load() || fresh();
if(!st || st.v !== 3) st = fresh();
if(!st.ui) st.ui = {mode:'simple'};

// 간편 모드(기본) / 상세 모드
export const isSimple = () => st.ui.mode !== 'detail';
export function setMode(m){ st.ui.mode = m; save(); }

export function save(){ try{ localStorage.setItem(KEY, JSON.stringify(st)); }catch(e){} }
export function resetAll(){ const mode = st.ui && st.ui.mode; st = fresh(); if(mode) st.ui.mode = mode; save(); return st; }
export const uid = () => 'u' + (st.seq++);
export const now = () => Date.now();

/* ----- 사용 기록 (관리자 대시보드용) ----- */
export function logEvent(ev, detail = ''){
  st.log.push({t:now(), ev, d:detail});
  if(st.log.length > 1500) st.log.splice(0, st.log.length - 1500);
}

/* ----- 로드맵 ----- */
export const rmById = id => st.roadmaps.find(r => r.id === id) || null;
export const rep = () => rmById(st.repId) || st.roadmaps[0] || null;
export const active = () => rmById(st.activeId) || rep();

export function createRoadmap({title, career, t1, t2, blank = false} = {}){
  const p = st.profile, yr = +p.entry;
  const sems = blank ? Array.from({length:SEMS}, emptySem) : autoFill({t1, t2, yr, cur:+p.cur, uid});
  const rm = {
    id:'r' + uid().slice(1), title: title || defaultTitle(career, t1, t2, yr),
    career: career || '', t1: t1 || null, t2: t2 || null,
    sems, after5:['', '', '', '', ''], public:false, source:null, created:now(), updated:now(),
  };
  st.roadmaps.push(rm);
  if(!st.repId) st.repId = rm.id;
  st.activeId = rm.id;
  logEvent('roadmap_create', rm.title);
  save();
  return rm;
}
export function defaultTitle(career, t1, t2, yr){
  const a = t1 ? keyName(t1, yr).replace(/트랙$/, '') : '';
  const b = t2 ? keyName(t2, yr).replace(/트랙$/, '') : '';
  const ab = [a, b].filter(Boolean).join(' + ');
  return career ? `${career} 로드맵` : ab ? `${ab} 로드맵` : '나의 로드맵';
}
const deep = o => JSON.parse(JSON.stringify(o));
export function cloneRoadmap(src, {title, keepStatus = true, source = null} = {}){
  const cur = +st.profile.cur;
  const c = deep(src);
  c.sems.forEach((s, i) => s.items.forEach(x => {
    x.uid = uid();
    if(!keepStatus){ x.status = statusFor(i, cur) === 'done' ? 'plan' : statusFor(i, cur); x.grade = ''; }
  }));
  const rm = Object.assign(c, {id:'r' + uid().slice(1), title: title || c.title, public:false, source, created:now(), updated:now()});
  if(!rm.after5) rm.after5 = ['', '', '', '', ''];
  st.roadmaps.push(rm);
  st.activeId = rm.id;
  if(!st.repId) st.repId = rm.id;
  save();
  return rm;
}
export function deleteRoadmap(id){
  st.roadmaps = st.roadmaps.filter(r => r.id !== id);
  if(st.repId === id) st.repId = st.roadmaps[0] ? st.roadmaps[0].id : null;
  if(st.activeId === id) st.activeId = st.repId;
  save();
}
export function touch(rm){ if(rm) rm.updated = now(); save(); }

/* ----- 현재 학기가 바뀌면 자동으로 정해진 상태(지난 학기=이수, 이번 학기=신청, 앞으로=계획)를 따라 바꿔요 -----
   학생이 직접 바꾼 상태(이번 학기에 이수 체크, 미이수 등)나 성적을 넣은 항목은 그대로 둬요. */
export function syncStatus(from, to){
  from = +from; to = +to;
  if(from === to) return;
  st.roadmaps.forEach(rm => {
    rm.sems.forEach((sem, i) => sem.items.forEach(x => {
      if(x.grade) return;
      if(x.status === statusFor(i, from)) x.status = statusFor(i, to);
    }));
    rm.updated = now();
  });
}

/* ----- 공유 · 추천 로드맵 ----- */
// 예시 로드맵은 학번(2026/2027)에 따라 트랙 이름·과목이 달라서 학번별로 따로 만들어 둬요.
const samples = {};
export function publicList(){
  const yr = +st.profile.entry;
  if(!samples[yr]) samples[yr] = buildSamples(yr);
  const mine = st.roadmaps.filter(r => r.public).map(r => ({
    id:'me-' + r.id, mine:true, type:'재학생', career:r.career || '진로 미정', org:'익명 공개 · 나의 로드맵',
    keywords:[], gpa:null, views:0, imports:0, roadmap:r,
  }));
  const ups = st.uploads.map(u => Object.assign({uploaded:true}, u));
  return [...ups, ...samples[yr], ...mine].map(e => Object.assign({}, e, {
    views:(e.views || 0) + (st.views[e.id] || 0),
    imports:(e.imports || 0) + (st.imports[e.id] || 0),
  }));
}
export const publicById = id => publicList().find(e => e.id === id) || null;
export function bump(id, kind){ const m = kind === 'imports' ? st.imports : st.views; m[id] = (m[id] || 0) + 1; save(); }
export function importPublic(entry){
  const rm = cloneRoadmap(entry.roadmap, {keepStatus:false, source:{id:entry.id, career:entry.career, type:entry.type},
    title:`${entry.roadmap.title} (가져옴)`});
  bump(entry.id, 'imports');
  logEvent('roadmap_import', entry.id);
  return rm;
}
// 관리자: 추천 로드맵 업로드
export function uploadRecommended(rm, {type, career, org}){
  const e = {id:'up-' + uid().slice(1), type, career: career || rm.career || '진로 미정', org: org || '학생성공·전공설계센터 추천',
    keywords:[], gpa:null, views:0, imports:0, roadmap:deep(rm)};
  e.roadmap.public = false;
  st.uploads.unshift(e);
  logEvent('admin_upload', e.id);
  save();
  return e;
}
export function removeUpload(id){ st.uploads = st.uploads.filter(u => u.id !== id); save(); }
export const exportData = () => JSON.stringify(st, null, 2);
