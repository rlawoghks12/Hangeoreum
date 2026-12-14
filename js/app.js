// 앱 진입점: 화면 전환(라우터)과 클릭·입력 이벤트 연결
import { st, save, logEvent, isSimple, setMode } from './store.js';
import { ACTS, CHANGES, INPUTS, act, setRender, closeModal, toast } from './ui.js';
import * as home from './views/home.js';
import * as roadmap from './views/roadmap.js';
import * as explore from './views/explore.js';
import * as report from './views/report.js';
import * as recommend from './views/recommend.js';
import * as admin from './views/admin.js';
import * as profile from './views/profile.js';
import * as start from './views/start.js';

// simple: 간편 모드 메뉴 이름 (없으면 간편 모드에서 메뉴에 안 보임)
const ROUTES = [
  {k:'home', l:'대시보드', s:'홈', tag:'계획실행', v:home},
  {k:'roadmap', l:'진로로드맵', s:'내 로드맵', tag:'계획수립', v:roadmap},
  {k:'explore', l:'로드맵 탐색', s:'선배 로드맵', tag:'계획공유', v:explore},
  {k:'report', l:'리포트', s:'리포트', tag:'결과확인', v:report},
  {k:'recommend', l:'전공·트랙 추천', tag:'추천', v:recommend},
  {k:'admin', l:'관리자', tag:'운영', v:admin, cls:'admin'},
  {k:'profile', l:'내 정보', v:profile, hidden:true},
];
const route = () => { const h = location.hash.slice(1); return ROUTES.find(r => r.k === h) || ROUTES[0]; };

function pickView(r){
  const simple = isSimple();
  if(!st.roadmaps.length && ['home', 'roadmap', 'report'].includes(r.k)) return simple ? start : profile;
  if(simple && r.k === 'recommend') return start;
  return r.v;
}
let lastView = null;
function render(){
  const r = route(), simple = isSimple(), view = pickView(r);
  if(view !== lastView && view.enter) view.enter();
  lastView = view;
  document.getElementById('nav').innerHTML = ROUTES.filter(x => !x.hidden && (!simple || x.s)).map(x =>
    `<a href="#${x.k}" class="${x.k === r.k ? 'on' : ''} ${x.cls || ''}">${simple ? x.s : x.l}${!simple && x.tag ? `<small>${x.tag}</small>` : ''}</a>`).join('');
  document.getElementById('modeSw').innerHTML =
    `<button class="${simple ? 'on' : ''}" data-act="setMode" data-m="simple" aria-pressed="${simple}">간편</button><button class="${simple ? '' : 'on'}" data-act="setMode" data-m="detail" aria-pressed="${!simple}">상세</button>`;
  const app = document.getElementById('app');
  const y = window.scrollY;
  app.innerHTML = view.render();
  if(view.mount) view.mount(app);
  window.scrollTo(0, y);
}
setRender(render);

act('setMode', el => {
  const m = el.dataset.m; if(st.ui.mode === m) return;
  setMode(m); logEvent('mode', m);
  toast(m === 'simple' ? '간편 모드: 꼭 필요한 것만 보여요.' : '상세 모드: 모든 기능과 전체 표를 보여요.');
  if(m === 'simple' && ['admin'].includes(route().k)) location.hash = '#home'; else render();
});

window.addEventListener('hashchange', () => { closeModal(); logEvent('view', route().k); save(); render(); window.scrollTo(0, 0); });

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if(!el) return;
  const fn = ACTS[el.dataset.act]; if(!fn) return;
  if(el.tagName === 'A' && el.getAttribute('href') === '#') e.preventDefault();
  fn(el, e);
});
document.addEventListener('change', e => { const n = e.target.dataset && e.target.dataset.ch; if(n && CHANGES[n]) CHANGES[n](e.target, e); });
document.addEventListener('input', e => { const n = e.target.dataset && e.target.dataset.in; if(n && INPUTS[n]) INPUTS[n](e.target, e); });
document.getElementById('mbg').addEventListener('click', e => { if(e.target.id === 'mbg') closeModal(); });
document.addEventListener('keydown', e => {
  if(e.key === 'Escape') closeModal();
  if(e.key === 'Enter' && e.target.dataset && e.target.dataset.enter){ const b = document.querySelector(`[data-act="${e.target.dataset.enter}"]`); if(b){ e.preventDefault(); b.click(); } }
});

logEvent('view', route().k); save();
render();
