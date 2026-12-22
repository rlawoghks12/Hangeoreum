// 앱 진입점: 화면 전환(라우터), 테마, 클릭·입력 이벤트 연결
import { st, cloud, save, logEvent, isSimple, setMode, setTheme } from './store.js';
import { ACTS, CHANGES, INPUTS, act, setRender, closeModal, toast, esc } from './ui.js';
import * as home from './views/home.js';
import * as roadmap from './views/roadmap.js';
import * as explore from './views/explore.js';
import * as report from './views/report.js';
import * as recommend from './views/recommend.js';
import * as admin from './views/admin.js';
import * as profile from './views/profile.js';
import * as start from './views/start.js';
import * as account from './views/account.js';
import { initCloud } from './cloud.js';
import { applyUnitTheme } from './data/themes.js';

// 메뉴 아이콘 (선 아이콘, 장식용)
const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  home: I('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
  roadmap: I('<path d="M4 18h4v-4h4v-4h4V6h4"/>'),
  explore: I('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>'),
  report: I('<path d="M6 3h9l3 3v15H6z"/><path d="M9 12h6M9 16h6"/>'),
  recommend: I('<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.8 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>'),
  admin: I('<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 0 0-2-1.2L14.3 3h-4l-.4 2.5a7 7 0 0 0-2 1.2l-2.3-1-2 3.4 2 1.5a7 7 0 0 0 0 2.4l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 2 1.2l.4 2.5h4l.4-2.5a7 7 0 0 0 2-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"/>'),
};

// s: 간편 모드 메뉴 이름 (없으면 간편 모드에서 메뉴에 안 보임)
const ROUTES = [
  {k:'home', l:'대시보드', s:'홈', tag:'계획실행', v:home},
  {k:'roadmap', l:'진로로드맵', s:'내 로드맵', tag:'계획수립', v:roadmap},
  {k:'explore', l:'로드맵 탐색', s:'선배 로드맵', tag:'계획공유', v:explore},
  {k:'report', l:'리포트', s:'리포트', tag:'결과확인', v:report},
  {k:'recommend', l:'전공·트랙 추천', tag:'추천', v:recommend},
  {k:'admin', l:'관리자', tag:'운영', v:admin, cls:'admin'},
  {k:'profile', l:'내 정보', v:profile, hidden:true},
  {k:'account', l:'로그인', v:account, hidden:true},
];
const route = () => { const h = location.hash.slice(1); return ROUTES.find(r => r.k === h) || ROUTES[0]; };

// 로그인을 켠 사이트에서는 관리자 화면을 관리자 계정에만 보여 줘요 (서버에서도 따로 막아요)
const canSee = x => x.k !== 'admin' || !cloud.on || (cloud.user && cloud.user.admin);
function pickView(r){
  if(cloud.locked || (st.owner && !cloud.ready)) return account;   // 로그인을 확인하기 전에는 내용을 보여 주지 않아요
  if(!canSee(r)) return account;
  const simple = isSimple();
  if(!st.roadmaps.length && ['home', 'roadmap', 'report'].includes(r.k)) return simple ? start : profile;
  if(simple && r.k === 'recommend') return start;
  return r.v;
}

/* ----- 테마: system(기기 설정) · light · dark ----- */
function applyTheme(){
  const t = st.ui.theme || 'system', root = document.documentElement;
  if(t === 'light' || t === 'dark') root.setAttribute('data-ui-theme', t); else root.removeAttribute('data-ui-theme');
}

let lastView = null;
function render(){
  const r = route(), simple = isSimple(), view = pickView(r);
  if(view !== lastView && view.enter) view.enter();
  lastView = view;
  applyTheme();
  applyUnitTheme(st.profile.unit);
  document.getElementById('nav').innerHTML = ROUTES.filter(x => !x.hidden && (!simple || x.s) && canSee(x) && !cloud.locked).map(x =>
    `<a href="#${x.k}" class="${x.k === r.k ? 'on' : ''} ${x.cls || ''}" ${x.k === r.k ? 'aria-current="page"' : ''}>${ICON[x.k] || ''}<span>${simple ? x.s : x.l}</span>${!simple && x.tag ? `<small>${x.tag}</small>` : ''}</a>`).join('');
  document.getElementById('modeSw').innerHTML =
    `<button class="${simple ? 'on' : ''}" data-act="setMode" data-m="simple" aria-pressed="${simple}">간편</button><button class="${simple ? '' : 'on'}" data-act="setMode" data-m="detail" aria-pressed="${!simple}">상세</button>`;
  const th = st.ui.theme || 'system';
  document.getElementById('themeSw').innerHTML = [['system', '자동'], ['light', '밝게'], ['dark', '어둡게']].map(([k, l]) =>
    `<button class="${th === k ? 'on' : ''}" data-act="setTheme" data-t="${k}" aria-pressed="${th === k}">${l}</button>`).join('')
    // 좁은 화면: 눌러서 자동 → 밝게 → 어둡게 순서로 바꾸는 버튼 하나
    + `<button class="cyc on" data-act="setTheme" data-t="${{system:'light', light:'dark', dark:'system'}[th]}" aria-label="테마 바꾸기 (지금: ${{system:'자동', light:'밝게', dark:'어둡게'}[th]})">${{system:'자동', light:'밝게', dark:'어둡게'}[th]}</button>`;
  const hide = cloud.locked || (st.owner && !cloud.ready);
  document.getElementById('authLink').hidden = !(cloud.on && !cloud.user);
  document.getElementById('meLink').hidden = hide;
  document.getElementById('meLink').setAttribute('href', cloud.user ? '#account' : '#profile');
  const name = hide ? '' : st.profile.name || (cloud.user ? '내 계정' : '내 정보');
  document.getElementById('meLink').innerHTML = `<span class="av" aria-hidden="true">${esc(name.slice(0, 1))}</span><span>${esc(name)}</span>`;
  document.getElementById('meLink').setAttribute('aria-label', `내 정보: ${name}`);
  const app = document.getElementById('app');
  const y = window.scrollY;
  app.innerHTML = view.render();
  if(view.mount) view.mount(app);
  window.scrollTo(0, y);
  const on = document.querySelector('#nav a.on'); if(on && window.innerWidth <= 900) on.scrollIntoView({inline:'nearest', block:'nearest'});
  const h1 = app.querySelector('h1');
  document.title = `${h1 ? h1.textContent.trim().slice(0, 30) + ' · ' : ''}한걸음`;
}
setRender(render);

act('setMode', el => {
  const m = el.dataset.m; if(st.ui.mode === m) return;
  setMode(m); logEvent('mode', m);
  toast(m === 'simple' ? '간편 모드: 꼭 필요한 것만 보여요.' : '상세 모드: 모든 기능과 전체 표를 보여요.');
  if(m === 'simple' && ['admin'].includes(route().k)) location.hash = '#home'; else render();
});
act('setTheme', el => { setTheme(el.dataset.t); render(); });
act('skip', (el, e) => { e.preventDefault(); const m = document.getElementById('app'); m.focus(); m.scrollIntoView(); });

window.addEventListener('hashchange', () => {
  closeModal(); logEvent('view', route().k); save(); render(); window.scrollTo(0, 0);
  document.getElementById('app').focus({preventScroll:true});   // 화면이 바뀌면 본문으로 초점을 옮겨요 (스크린리더)
});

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
  if(e.key === 'Enter' && !e.isComposing && e.target.dataset && e.target.dataset.enter){ const b = document.querySelector(`[data-act="${e.target.dataset.enter}"]`); if(b){ e.preventDefault(); b.click(); } }
  // 버튼처럼 쓰는 요소(role=button)도 키보드로 누를 수 있게
  if((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role=button][data-act]')){ e.preventDefault(); e.target.click(); }
  // 모달 안에서 Tab이 밖으로 나가지 않게
  if(e.key === 'Tab' && document.getElementById('mbg').classList.contains('on')){
    const f = [...document.querySelectorAll('#modal button:not([disabled]),#modal input,#modal select,#modal textarea,#modal a[href]')].filter(x => x.offsetParent);
    if(f.length){ const a = f[0], z = f[f.length - 1];
      if(e.shiftKey && document.activeElement === a){ e.preventDefault(); z.focus(); }
      else if(!e.shiftKey && document.activeElement === z){ e.preventDefault(); a.focus(); } }
  }
});
window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

logEvent('view', route().k); save();
render();
initCloud().catch(() => {}).finally(() => { cloud.ready = true; render(); });
