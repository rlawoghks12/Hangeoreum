// 저장 계층: 먼저 브라우저(localStorage)에 저장하고, 로그인했으면 js/cloud.js가 계정(서버)에도 저장해요.
import { cleanRoadmap } from './sanitize.js';
import { autoFill, emptySem, SEMS, statusFor } from './planner.js';
import { emptyData } from './data/catalog.js';
import { keyName, isSingle } from './data/units.js';

// 관리자 화면(/admin)은 저장 공간도 따로 써요 (학생 데이터와 섞이지 않게)
export const isConsole = typeof document !== 'undefined' && document.documentElement.dataset.app === 'admin';
const KEY = isConsole ? 'hangeoreum-admin-v3' : 'hangeoreum-v3';
const emptyDetail = () => ({like:'', good:'', exp:'', goal:'', avoid:''});

// 계정 상태 (js/cloud.js가 채워요). hooks: 저장·공유 때 cloud.js가 할 일
export const cloud = {on:false, ready:false, user:null, shared:[], etag:null, locked:false, conflict:false, sync:'', view:'login', reset:null, admin:null, local:false};
// 관리자 메뉴·링크를 보여도 되는 곳: 관리자 화면, 또는 서버 없이 파일만 연 경우
export const localAdmin = () => isConsole || (cloud.ready && !cloud.on && cloud.local);
export const hooks = {saved(){}, count(){}, unpublish(){}, save:() => save()};
function fresh(){
  return {
    v:3, seq:1,
    profile:{name:'', entry:2026, unit:'cse', cur:1, career:'', t1:null, t2:null,
      interests:[], hs:[], careers:[], riasec:[], mode:'simple', detail:emptyDetail()},
    analysis:null, analyzed:false,
    roadmaps:[], repId:null, activeId:null,
    views:{}, imports:{}, uploads:[], log:[],
    data:emptyData(),   // 관리자가 넣는 교과목·비교과·졸업요건·학사 일정 (예시 데이터 없음)
    ui:{mode:'simple', theme:'system'},
  };
}
function load(){ try{ const s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; }catch(e){ return null; } }
// 저장된 데이터를 지금 구조에 맞춰요 (빠진 칸 채우기)
function normalize(s){
  if(!s || s.v !== 3 || !s.profile) return fresh();
  const f = fresh();
  for(const k of Object.keys(f)) if(s[k] === undefined) s[k] = f[k];
  if(!s.data || typeof s.data !== 'object') s.data = emptyData();
  for(const k of Object.keys(f.data)) if(!s.data[k]) s.data[k] = f.data[k];
  if(!s.ui) s.ui = {};
  if(!s.ui.mode) s.ui.mode = 'simple';
  if(!s.ui.theme) s.ui.theme = 'system';
  s.roadmaps.forEach(r => { if(!r.after5) r.after5 = ['', '', '', '', '']; });
  return s;
}
export let st = normalize(load());
export const freshState = fresh;
export function setState(s){ st = normalize(s); }

// 간편 모드(기본) / 상세 모드
export const isSimple = () => st.ui.mode !== 'detail';
export function setMode(m){ st.ui.mode = m; save(); }

export function saveLocal(){ try{ localStorage.setItem(KEY, JSON.stringify(st)); }catch(e){} }
export function save(){ saveLocal(); hooks.saved(); }
// 학생 데이터만 지우고, 관리자가 넣은 데이터(교과목·비교과·졸업요건·일정)와 화면 설정은 남겨요.
export function resetAll(){ const keep = {data:st.data, ui:st.ui, owner:st.owner}; st.roadmaps.forEach(r => { if(r.shareId) hooks.unpublish(r.shareId); }); st = Object.assign(fresh(), keep); save(); return st; }

/* ----- 백업 · 복원 ----- */
export function backupText(){ return JSON.stringify({app:'hangeoreum', kind:'backup', exported:new Date().toISOString(), state:Object.assign({}, st, {owner:undefined, dirty:undefined})}, null, 2); }
export function roadmapText(rm){ return JSON.stringify({app:'hangeoreum', kind:'roadmap', exported:new Date().toISOString(), entry:+st.profile.entry, roadmap:rm}, null, 2); }
// 붙여 넣거나 고른 파일을 읽어요: 전체 백업이면 바꿔치기, 로드맵 하나면 새 로드맵으로 추가
export function restoreFrom(text){
  let d; try{ d = JSON.parse(text); }catch(e){ return {ok:false, msg:'JSON 형식이 아니에요. 한걸음에서 내보낸 파일인지 확인해 주세요.'}; }
  if(!d || d.app !== 'hangeoreum') return {ok:false, msg:'한걸음에서 내보낸 파일이 아니에요.'};
  if(d.kind === 'backup' && d.state && d.state.v === 3 && d.state.profile){
    // 파일은 다른 사람이 만든 것일 수 있어서 정해진 모양만 가져와요. 계정 정보는 바꾸지 않아요.
    const s = normalize(d.state), keep = {owner:st.owner, data:st.data, ui:st.ui, uploads:st.uploads};
    s.roadmaps = s.roadmaps.map(r => { const c = cleanRoadmap(r, true); return c && Object.assign(c, {id:/^r\w+$/.test(r.id) ? r.id : 'r' + (s.seq++), public:false, shareId:null, source:null, created:+r.created || now(), updated:now()}); }).filter(Boolean);
    s.roadmaps.forEach(r => r.sems.forEach(x => x.items.forEach(it => { it.uid = 'u' + (s.seq++); })));
    if(!s.roadmaps.some(r => r.id === s.repId)) s.repId = s.roadmaps[0] ? s.roadmaps[0].id : null;
    if(!s.roadmaps.some(r => r.id === s.activeId)) s.activeId = s.repId;
    st = Object.assign(s, keep); save(); return {ok:true, kind:'backup', msg:'백업을 불러왔어요.'};
  }
  if(d.kind === 'roadmap' && d.roadmap && Array.isArray(d.roadmap.sems) && d.roadmap.sems.length === SEMS){
    const src = cleanRoadmap(d.roadmap, true); if(!src) return {ok:false, msg:'로드맵 파일의 내용이 올바르지 않아요.'};
    const rm = cloneRoadmap(src, {keepStatus:true, title:`${src.title} (가져옴)`});
    return {ok:true, kind:'roadmap', msg:`'${rm.title}'을 추가했어요.`, rm};
  }
  return {ok:false, msg:'백업 파일이나 로드맵 파일의 내용이 올바르지 않아요.'};
}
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
  // 지난 학기에 들은 과목은 사실이라서, 이미 로드맵이 있으면 그 기록을 그대로 가져와요 (새로 만들 때마다 위치가 바뀌지 않게)
  const base = rep(), keep = base && +p.cur > 0 ? base.sems.slice(0, +p.cur).map(s => s.items.filter(x => x.row === 'course' || x.status === 'done').map(x => Object.assign({}, x, {uid:uid()}))) : null;
  const sems = blank ? Array.from({length:SEMS}, emptySem) : autoFill({t1, t2, yr, cur:+p.cur, uid, keep});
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
  const b = isSingle(t1, t2) ? '단일전공' : t2 ? keyName(t2, yr).replace(/트랙$/, '') : '';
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
  const rm = Object.assign(c, {id:'r' + uid().slice(1), title: title || c.title, public:false, shareId:null, sharedAt:null, source, created:now(), updated:now()});
  if(!rm.after5) rm.after5 = ['', '', '', '', ''];
  st.roadmaps.push(rm);
  st.activeId = rm.id;
  if(!st.repId) st.repId = rm.id;
  save();
  return rm;
}
export function deleteRoadmap(id){
  const gone = rmById(id); if(gone && gone.shareId) hooks.unpublish(gone.shareId);   // 지우면 공개도 함께 내려요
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
// 공유 로드맵 목록: 관리자가 올린 추천 로드맵 + 학생이 익명 공개한 로드맵 (예시 데이터 없음)
export function publicList(){
  if(cloud.on) return cloud.shared.map(e => Object.assign({}, e, {mine:st.roadmaps.some(r => r.shareId === e.id)}));
  const mine = st.roadmaps.filter(r => r.public).map(r => ({
    id:'me-' + r.id, mine:true, type:'재학생', career:r.career || '진로 미정', org:'익명 공개 · 나의 로드맵',
    keywords:[], gpa:null, views:0, imports:0, roadmap:r,
  }));
  const ups = st.uploads.map(u => Object.assign({uploaded:true}, u));
  return [...ups, ...mine].map(e => Object.assign({}, e, {
    views:(e.views || 0) + (st.views[e.id] || 0),
    imports:(e.imports || 0) + (st.imports[e.id] || 0),
  }));
}
export const publicById = id => publicList().find(e => e.id === id) || null;
export function bump(id, kind){
  if(cloud.on){ const e = cloud.shared.find(x => x.id === id); if(e){ e[kind] = (e[kind] || 0) + 1; hooks.count(id, kind); } return; }
  const m = kind === 'imports' ? st.imports : st.views; m[id] = (m[id] || 0) + 1; save(); }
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
export const exportData = () => JSON.stringify(Object.assign({}, st, {owner:undefined, dirty:undefined}), null, 2);
export function setTheme(t){ st.ui.theme = t; save(); }
