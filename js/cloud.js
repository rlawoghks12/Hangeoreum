// 계정 · 서버 저장 · 공유 연결. 서버가 없거나 로그인을 켜지 않았으면 예전처럼 이 브라우저에만 저장해요.
import { st, isConsole, setState, freshState, saveLocal, cloud, hooks, cloneRoadmap } from './store.js';
import { cleanRoadmap } from './sanitize.js';
import { esc, act, openModal, closeModal, rerender, toast } from './ui.js';

const MSG = {
  need_agree:'필수 항목에 동의해 주세요.', need_consent:'개인정보 수집·이용에 동의해야 계정에 저장할 수 있어요.', need_confirm:"확인 칸에 '탈퇴'라고 적어 주세요.",
  slow_down:'요청이 너무 많아요. 잠시 후 다시 해 주세요.', login:'로그인이 필요해요.', no_db:'서버 저장소가 아직 연결되지 않았어요.',
  too_many:'로드맵은 10개까지 공개할 수 있어요.', too_big:'저장할 내용이 너무 커요.', not_yours:'내가 올린 로드맵만 바꿀 수 있어요.',
  bad_code:'코드가 맞지 않아요. 5번 틀리면 15분 동안 막혀요.', locked:'여러 번 틀려서 잠겼어요. 15분 뒤에 다시 해 주세요.', no_code:'관리자 코드가 아직 설정되지 않았어요.',
  admin_only:'관리자 접속이 끝났어요. 코드를 다시 입력해 주세요.',
};
export const errText = e => MSG[e && e.code] || (e && e.status === 429 ? MSG.slow_down : '연결에 문제가 있어요. 잠시 후 다시 해 주세요.');

let meFlight = null;
async function raw(path, {method = 'GET', data, keepalive} = {}){
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 12000);
  let r;
  try{ r = await fetch('/api/' + path, {method, keepalive, credentials:'same-origin', signal:ctrl.signal, headers:data ? {'Content-Type':'application/json'} : {}, body:data ? JSON.stringify(data) : undefined}); }
  catch(e){ throw {code:'offline', status:0}; } finally{ clearTimeout(timer); }
  const out = await r.json().catch(() => null);
  if(!r.ok || !out) throw {code:(out && out.error) || 'http', status:r.status};
  return out;
}
const me = () => meFlight || (meFlight = raw('auth/me').finally(() => { meFlight = null; }));
// 로그인이 풀렸으면(401) 화면을 잠가요
export async function api(path, opt){
  try{ return await raw(path, opt); }
  catch(e){ if(e.status === 401 && e.code === 'login' && cloud.user) lock(); throw e; }
}
// 글을 쓰는 중에는 화면을 새로 그리지 않아요 (입력이 끊기지 않게). 다음에 화면이 바뀔 때 보여요
const soft = () => { const a = document.activeElement; if(a && a.matches('#app input:not([type=checkbox]),#app textarea')) return; if(location.hash === '#account' && !cloud.user) return; rerender(); };
const post = (path, data) => api(path, {method:'POST', data});

/* ----- 시작 ----- */
const LOGIN_MSG = {cancel:'로그인을 취소했어요.', fail:'로그인하지 못했어요. 다시 시도해 주세요.', off:'로그인이 아직 준비되지 않았어요.'};
export async function initCloud(){
  // 구글 로그인에서 돌아왔을 때의 결과 표시 (주소는 바로 정리해요)
  const why = new URLSearchParams(location.search).get('login');
  if(why){ history.replaceState(null, '', location.pathname + location.hash); toast(LOGIN_MSG[why] || LOGIN_MSG.fail, 'bad'); }
  let m;
  try{ m = await me(); }catch(e){ cloud.ready = true; cloud.local = [404, 405, 501].includes(e.status); return; }
  cloud.on = !!m.enabled; cloud.ready = true;
  if(!cloud.on){ cloud.local = true; return; }
  loadSite(); loadShared();
  if(m.user && !m.user.consent){ cloud.pending = m.user; askConsent(); }
  else if(m.user) await enter(m.user).catch(() => {});
  else if(st.owner) lock();   // 로그인이 풀린 기기에서는 내용을 가려요
}
// 처음 로그인한 사람: 개인정보 동의를 받은 뒤에만 계정에 저장해요
export function askConsent(){
  openModal(`<h3>처음 오셨네요. 동의가 필요해요</h3><div class="meta">${esc(cloud.pending.email)}</div>
    ${privacyHtml()}
    <label class="agree"><input type="checkbox" id="cs-agree"> <span>[필수] 개인정보 수집·이용에 동의해요</span></label>
    <label class="agree"><input type="checkbox" id="cs-age"> <span>[필수] 만 14세 이상이에요</span></label>
    <div class="row" style="margin-top:14px"><button class="btn ghost sm" data-act="csNo">동의하지 않고 나가기</button><button class="btn sm right" data-act="csYes">동의하고 시작</button></div>`, false, true);
}
export const privacyHtml = () => `<div class="privacy"><table class="tb"><tr><th>무엇을</th><td>구글 계정의 이메일과 계정 번호, 닉네임, 소속·학번 연도·학기, 관심사, 로드맵, 직접 넣은 성적과 메모</td></tr>
  <tr><th>왜</th><td>로그인, 여러 기기에서 이어 쓰기, 트랙 추천과 졸업요건 점검, 로드맵 공유</td></tr>
  <tr><th>언제까지</th><td>회원 탈퇴할 때까지. 탈퇴하면 바로 지워요.</td></tr>
  <tr><th>어디에</th><td>Cloudflare(미국 회사)의 서버. 비밀번호는 받지도 저장하지도 않아요. 로그인은 구글이 확인해요.</td></tr>
  <tr><th>AI 추천</th><td>'글로 쓰기'로 추천받을 때만 쓴 글, 소속·학기, 입력한 성적이 Anthropic(미국 회사)의 AI로 보내져요. 이메일과 이름은 보내지 않아요.</td></tr>
  <tr><th>공유</th><td>직접 공개한 로드맵만 익명으로 보여요. 성적·메모는 빼요.</td></tr></table>
  <p class="muted">동의하지 않아도 로그인 없이 쓸 수 있어요. 그때는 내용이 이 브라우저에만 저장돼요.</p></div>`;
act('csYes', async el => {
  if(!document.getElementById('cs-agree').checked || !document.getElementById('cs-age').checked){ toast('필수 항목 두 가지에 체크해 주세요.', 'bad'); return; }
  el.disabled = true;
  try{ const r = await auth('consent', {agree:true, age:true}); cloud.pending = null; closeModal(true); if(st.owner && st.owner !== r.user.id) wipe(); await enter(r.user); toast('환영해요! 이제 계정에 저장돼요.', 'ok'); rerender(); }
  catch(e){ el.disabled = false; toast(errText(e), 'bad'); }
});
act('csNo', async () => { try{ await auth('remove', {}); }catch(e){} cloud.pending = null; closeModal(true); toast('동의하지 않아 계정을 만들지 않았어요.'); rerender(); });
export function lock(){ cloud.user = null; cloud.locked = !!st.owner; if(cloud.locked && location.hash !== '#account') location.hash = '#account'; rerender(); }

/* ----- 로그인한 다음: 서버의 내 데이터 불러오기 ----- */
export async function enter(user){
  let r;
  if(st.owner && st.owner !== user.id) wipe();   // 다른 사람이 쓰던 내용은 섞지 않아요
  cloud.user = user; cloud.locked = false;
  try{ r = await api('state'); }
  catch(e){ if(st.owner !== user.id){ cloud.user = null; cloud.locked = !!st.owner; throw e; } cloud.sync = 'error'; return; }
  cloud.etag = r.etag;
  const local = st.owner === null || st.owner === undefined ? st : null;
  if(st.owner === user.id && st.dirty){ await push(); rerender(); return; }   // 못 올린 변경이 남아 있으면 먼저 올려요 (충돌이면 물어봐요)
  if(r.state){
    const guest = local && local.roadmaps.length ? local.roadmaps : [];
    adopt(r.state, user.id);
    if(guest.length) askMerge(guest);
  } else {
    if(!local) setState(freshState());
    st.owner = user.id; await push();
  }
  rerender();
}
function adopt(state, owner){
  const keep = {data:st.data, log:st.owner === owner ? st.log : []};
  setState(Object.assign(state, keep)); st.owner = owner; st.dirty = false; saveLocal(); mark();
}
function askMerge(guest){
  openModal(`<h3>이 기기에서 만든 로드맵이 있어요</h3><div class="meta">로그인하기 전에 만든 로드맵 ${guest.length}개예요. 내 계정에 추가할까요?</div>
    <ul class="warnlist">${guest.map(g => `<li class="w-i">${esc(g.title)}</li>`).join('')}</ul>
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="mgNo">추가하지 않고 지우기</button><button class="btn sm right" data-act="mgYes">내 계정에 추가</button></div>`, false, true);
  act('mgNo', () => closeModal(true));
  act('mgYes', () => { const a = st.activeId; guest.forEach(g => cloneRoadmap(g, {keepStatus:true})); if(a) st.activeId = a; hooks.saved(); closeModal(true); toast('내 계정에 추가했어요.', 'ok'); rerender(); });
}

/* ----- 자동 저장 ----- */
const LEAVE = ['data', 'log', 'uploads', 'views', 'imports', 'owner', 'dirty'];
const pack = () => Object.fromEntries(Object.entries(st).filter(([k]) => !LEAVE.includes(k)));
let last = '', timer = null, busy = false, again = false, lastSite = null;
const mark = () => { last = JSON.stringify(pack()); };
hooks.saved = () => {
  if(isConsole){ saveSite(); return; }
  if(!cloud.on || !cloud.user || cloud.locked) return;
  if(JSON.stringify(pack()) === last) return;
  if(!st.dirty){ st.dirty = true; saveLocal(); }
  cloud.sync = 'wait'; clearTimeout(timer); timer = setTimeout(push, 1200); label();
};
export async function push(keepalive){
  clearTimeout(timer);
  if(!cloud.user || cloud.conflict) return;
  if(busy){ again = true; return; }
  const body = JSON.stringify(pack()), owner = st.owner;
  if(body === last){ st.dirty = false; saveLocal(); return; }
  busy = true; cloud.sync = 'saving'; label();
  try{
    const r = await api('state', {method:'PUT', data:{state:JSON.parse(body), etag:cloud.etag}, keepalive:keepalive === true && body.length < 20000});
    if(st.owner === owner){ cloud.etag = r.etag; last = body; st.dirty = JSON.stringify(pack()) !== last; saveLocal(); cloud.sync = 'ok'; }
  }catch(e){
    if(e.code === 'conflict') askConflict();
    else { if(cloud.sync !== 'error') toast('서버에 저장하지 못했어요. 이 기기에는 저장돼 있고, 다시 시도할게요.', 'bad'); cloud.sync = 'error'; clearTimeout(timer); timer = setTimeout(push, 20000); }
  }finally{ busy = false; label(); }
  if(again){ again = false; push(); }
}
function askConflict(){
  cloud.conflict = true; cloud.sync = 'error';
  openModal(`<h3>다른 기기에서 먼저 저장했어요</h3><div class="meta">두 기기에서 로드맵을 함께 고친 것 같아요. 어느 쪽을 남길까요? 고르지 않은 쪽의 변경은 사라져요.</div>
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="cfMine">이 기기 것으로 저장</button><button class="btn sm right" data-act="cfServer">다른 기기에서 저장한 것 쓰기</button></div>`, false, true);
}
async function solve(mine){
  try{ const r = await api('state'); cloud.etag = r.etag; cloud.conflict = false; closeModal(true); if(mine || !r.state){ last = ''; await push(); } else adopt(r.state, cloud.user.id); toast('정리했어요.', 'ok'); rerender(); }
  catch(e){ toast(errText(e), 'bad'); }
}
act('cfMine', () => solve(true));
act('cfServer', () => solve(false));
export const syncText = () => ({ok:'계정에 저장됨', wait:'저장 중…', saving:'저장 중…', error:'서버에 저장 못 함 · 다시 시도 중'}[cloud.sync] || '계정에 저장됨');
// 다른 탭에서 로그아웃하거나 계정이 바뀌면 이 탭도 새로 열어요
window.addEventListener('storage', e => { if(isConsole || e.key !== 'hangeoreum-v3' || !e.newValue) return; try{ if((JSON.parse(e.newValue).owner || null) !== (st.owner || null)) location.reload(); }catch(x){} });
function label(){ document.querySelectorAll('[data-sync]').forEach(x => { x.textContent = syncText(); }); }
document.addEventListener('visibilitychange', async () => {
  if(!cloud.user || cloud.conflict) return;
  if(document.visibilityState === 'hidden'){ if(st.dirty) push(true); return; }
  if(cloud.conflict || st.dirty || busy) return;
  // 돌아왔을 때 다른 기기에서 바뀐 내용이 있으면 새로 불러와요
  try{ const r = await api('state'); if(r.etag !== cloud.etag && r.state && !st.dirty && !document.getElementById('mbg').classList.contains('on')){ cloud.etag = r.etag; adopt(r.state, cloud.user.id); rerender(); } }catch(e){}
});

/* ----- 관리자 데이터 ----- */
// 관리자 로그인이 끝났으면 로그인 화면으로 돌려요
function adminOut(e){ if(isConsole && e && e.code === 'admin_only'){ cloud.admin = null; rerender(); } }
export async function initConsole(){
  try{ const m = await raw('admin/me'); cloud.on = true; cloud.noCode = !m.enabled; cloud.admin = m.admin || null; cloud.ready = true; }
  catch(e){ cloud.ready = true; cloud.down = true; return; }
  if(cloud.admin) await enterConsole();
}
export async function enterConsole(){ await Promise.all([loadSite(), loadShared(), loadStats()]); }
export async function adminLogin(code){ cloud.admin = (await raw('admin/login', {method:'POST', data:{code}})).admin; await enterConsole(); }
export async function adminLogout(){ clearTimeout(siteTimer); await raw('admin/logout', {method:'POST', data:{}}); cloud.admin = null; cloud.stats = null; }
export async function loadStats(){ try{ cloud.stats = await raw('admin/stats'); soft(); }catch(e){ adminOut(e); } }
async function loadSite(){
  try{ const r = await raw('site'); if(r.data){ st.data = r.data; saveLocal(); lastSite = JSON.stringify(st.data); soft(); } else lastSite = ''; }catch(e){}
}
let siteTimer = null;
function saveSite(){
  if(!cloud.admin || lastSite === null || JSON.stringify(st.data) === lastSite) return;
  clearTimeout(siteTimer);
  siteTimer = setTimeout(async () => {
    const s = JSON.stringify(st.data); if(s === lastSite) return;
    try{ await api('site', {method:'PUT', data:{data:JSON.parse(s)}}); lastSite = s; toast('모든 학생 화면에 반영했어요.', 'ok'); }catch(e){ adminOut(e); toast(errText(e), 'bad'); }
  }, 800);
}

/* ----- 공유 ----- */
export async function loadShared(){
  try{
    const r = await raw('shared');
    cloud.shared = r.list.map(e => { const rm = cleanRoadmap(e.roadmap); return rm && Object.assign(e, {keywords:[], gpa:null, roadmap:Object.assign(rm, {id:e.id})}); }).filter(Boolean);
    soft();
  }catch(e){}
}
export async function publish(rm, official){
  const r = await post('shared', {op:'publish', as:official ? 'admin' : undefined, id:official ? undefined : rm.shareId || undefined, roadmap:cleanRoadmap(rm), entry:+st.profile.entry, official});
  if(!official){ rm.shareId = r.id; rm.public = true; rm.sharedAt = Date.now(); hooks.save(); }
  await loadShared(); return r.id;
}
export async function unpublish(id){
  await post('shared', {op:'remove', id, as:isConsole ? 'admin' : undefined}).catch(e => { adminOut(e); throw e; });
  cloud.shared = cloud.shared.filter(e => e.id !== id);
  st.roadmaps.forEach(r => { if(r.shareId === id){ r.shareId = null; r.public = false; } }); hooks.save();
}
hooks.count = (id, kind) => { raw('shared', {method:'POST', data:{op:'count', id, kind}}).catch(() => {}); };
hooks.unpublish = id => { post('shared', {op:'remove', id}).then(loadShared).catch(() => {}); };
// 공개 스위치: 무엇이 보이는지 먼저 보여 주고 확인받아요
export function togglePublic(rm, on){
  if(isConsole){ toast('추천 로드맵 메뉴에서 올려 주세요.'); rerender(); return; }
  if(!cloud.user){ toast('로그인하면 다른 학생에게 공개할 수 있어요.'); location.hash = '#account'; return; }
  if(!on){ unpublish(rm.shareId).then(() => { toast('공개를 껐어요. 이제 다른 학생에게 보이지 않아요.'); rerender(); }).catch(e => { toast(errText(e), 'bad'); rerender(); }); return; }
  askPublish(rm);
}
export function askPublish(rm){
  const c = cleanRoadmap(rm), a5 = c.after5.filter(Boolean);
  openModal(`<h3>${rm.shareId ? '공개한 내용을 새로 고칠까요?' : '이 로드맵을 익명으로 공개할까요?'}</h3>
    <p style="margin:6px 0"><b>보이는 것</b>: 로드맵 이름, 희망 진로, 트랙, 학기별 과목·활동 이름, 과목에 표시한 평가요소${a5.length ? ', 졸업 후 5년 계획' : ''}</p>
    <p style="margin:6px 0"><b>보이지 않는 것</b>: 이름, 이메일, 성적, 이수 여부, 메모, 학기 목표</p>
    <div class="blank" style="margin:10px 0"><b>${esc(c.title)}</b>${c.career ? ` · ${esc(c.career)}` : ''}${a5.length ? `<br>${a5.map(esc).join('<br>')}` : ''}</div>
    <p class="muted">직접 쓴 글에 이름이나 연락처가 들어 있지 않은지 확인해 주세요. 나중에 고친 내용은 자동으로 공개되지 않아요.</p>
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn sm right" data-act="pubGo" data-id="${rm.id}">${rm.shareId ? '새로 고치기' : '공개하기'}</button></div>`);
  rerender();   // 확인 전에는 스위치를 꺼진 상태로 되돌려요
}
act('pubGo', async el => {
  const rm = st.roadmaps.find(r => r.id === el.dataset.id); if(!rm) return; el.disabled = true;
  try{ await publish(rm); closeModal(); toast('공개했어요. 선배 로드맵에서 다른 학생이 볼 수 있어요.', 'ok'); rerender(); }catch(e){ el.disabled = false; toast(errText(e), 'bad'); }
});
act('pubUpdate', el => { const rm = st.roadmaps.find(r => r.id === el.dataset.id); if(rm) askPublish(rm); });
act('pubTake', async el => { try{ await unpublish(el.dataset.id); closeModal(); toast('목록에서 내렸어요.', 'ok'); rerender(); }catch(e){ toast(errText(e), 'bad'); } });

/* ----- 계정 ----- */
export const auth = (op, data) => raw('auth/' + op, {method:'POST', data});
export async function signOut(){
  if(st.dirty) await push();
  if(st.dirty) throw {code:'unsaved'};
  await auth('logout', {}); wipe();
}
// 이 기기에 남은 내 데이터를 지워요 (공용 PC에서 다음 사람이 볼 수 없게)
export function wipe(){
  const ui = st.ui, data = st.data; clearTimeout(timer); clearTimeout(siteTimer);
  Object.assign(cloud, {user:null, etag:null, locked:false, conflict:false, sync:''}); last = '';
  setState(Object.assign(freshState(), {ui, data})); saveLocal();
}
