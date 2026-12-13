// 앱 진입점: 화면 전환(라우터)과 클릭·입력 이벤트 연결
import { st, save, logEvent } from './store.js';
import { ACTS, CHANGES, INPUTS, setRender, closeModal } from './ui.js';
import * as home from './views/home.js';
import * as roadmap from './views/roadmap.js';
import * as explore from './views/explore.js';
import * as report from './views/report.js';
import * as recommend from './views/recommend.js';
import * as admin from './views/admin.js';
import * as profile from './views/profile.js';

const ROUTES = [
  {k:'home', l:'대시보드', tag:'계획실행', v:home},
  {k:'roadmap', l:'진로로드맵', tag:'계획수립', v:roadmap},
  {k:'explore', l:'로드맵 탐색', tag:'계획공유', v:explore},
  {k:'report', l:'리포트', tag:'결과확인', v:report},
  {k:'recommend', l:'전공·트랙 추천', tag:'추천', v:recommend},
  {k:'admin', l:'관리자', tag:'운영', v:admin, cls:'admin'},
  {k:'profile', l:'내 정보', v:profile, hidden:true},
];
const route = () => { const h = location.hash.slice(1); return ROUTES.find(r => r.k === h) || ROUTES[0]; };

function render(){
  const r = route();
  // 처음 쓰는 사람은 내 정보(설정)부터
  const view = (!st.roadmaps.length && ['home', 'roadmap', 'report'].includes(r.k)) ? profile : r.v;
  document.getElementById('nav').innerHTML = ROUTES.filter(x => !x.hidden).map(x =>
    `<a href="#${x.k}" class="${x.k === r.k ? 'on' : ''} ${x.cls || ''}">${x.l}${x.tag ? `<small>${x.tag}</small>` : ''}</a>`).join('');
  const app = document.getElementById('app');
  const y = window.scrollY;
  app.innerHTML = view.render();
  if(view.mount) view.mount(app);
  window.scrollTo(0, y);
}
setRender(render);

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
