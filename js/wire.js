// 학생 화면(app.js)과 관리자 화면(admin.js)이 함께 쓰는 것: 테마, 클릭·입력·키보드 이벤트
import { st, setTheme } from './store.js';
import { ACTS, CHANGES, INPUTS, act, closeModal, rerender } from './ui.js';

/* ----- 테마: system(기기 설정) · light · dark ----- */
export function applyTheme(){
  const t = st.ui.theme || 'system', root = document.documentElement;
  if(t === 'light' || t === 'dark') root.setAttribute('data-ui-theme', t); else root.removeAttribute('data-ui-theme');
}

export function drawTheme(){
  const th = st.ui.theme || 'system';
  document.getElementById('themeSw').innerHTML = [['system', '자동'], ['light', '밝게'], ['dark', '어둡게']].map(([k, l]) =>
    `<button class="${th === k ? 'on' : ''}" data-act="setTheme" data-t="${k}" aria-pressed="${th === k}">${l}</button>`).join('')
    // 좁은 화면: 눌러서 자동 → 밝게 → 어둡게 순서로 바꾸는 버튼 하나
    + `<button class="cyc on" data-act="setTheme" data-t="${{system:'light', light:'dark', dark:'system'}[th]}" aria-label="테마 바꾸기 (지금: ${{system:'자동', light:'밝게', dark:'어둡게'}[th]})">${{system:'자동', light:'밝게', dark:'어둡게'}[th]}</button>`;
}
act('setTheme', el => { setTheme(el.dataset.t); rerender(); });
act('skip', (el, e) => { e.preventDefault(); const m = document.getElementById('app'); m.focus(); m.scrollIntoView(); });
window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyTheme);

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
