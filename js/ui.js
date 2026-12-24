// 화면 공통 도구: 이스케이프, 조사, 모달, 토스트, 게이지, 액션 등록
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function josa(word, a, b){ const w = String(word); const ch = w.charCodeAt(w.length - 1) - 0xAC00; if(ch < 0 || ch > 11171) return b; return ch % 28 ? a : b; }
export const pct = (a, b) => b > 0 ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 0;

/* ----- 액션 등록: data-act="이름" 클릭을 처리 ----- */
export const ACTS = {};
export const act = (name, fn) => { ACTS[name] = fn; };
export const CHANGES = {};
export const onChange = (name, fn) => { CHANGES[name] = fn; };
export const INPUTS = {};
export const onInput = (name, fn) => { INPUTS[name] = fn; };

/* ----- 다시 그리기 (app.js가 연결) ----- */
let _render = () => {};
export const setRender = fn => { _render = fn; };
export const rerender = () => _render();

/* ----- 모달 ----- */
let lastFocus = null;
let sticky = false;   // true면 버튼으로만 닫혀요 (꼭 골라야 하는 질문)
export function openModal(html, wide, must = false){
  sticky = must;
  const m = document.getElementById('modal'), bg = document.getElementById('mbg');
  if(!bg.classList.contains('on')) lastFocus = document.activeElement;
  m.className = 'modal' + (wide ? ' wide' : '');
  m.innerHTML = html;
  const h = m.querySelector('h3'); if(h) h.id = 'mTitle';   // 스크린리더가 모달 제목을 읽어요
  bg.classList.add('on');
  const f = m.querySelector('[autofocus]') || m.querySelector('input,select,textarea,button');
  if(f) setTimeout(() => { if(!m.contains(document.activeElement)) f.focus(); }, 30);   // 벌써 다른 칸에 입력 중이면 옮기지 않아요
}
export function closeModal(force){
  if(sticky && force !== true) return;
  sticky = false;
  const bg = document.getElementById('mbg'); if(!bg.classList.contains('on')) return;
  bg.classList.remove('on');
  if(lastFocus && document.contains(lastFocus)) try{ lastFocus.focus({preventScroll:true}); }catch(e){}
  lastFocus = null;
}

/* ----- 토스트 ----- */
let tt = null;
export function toast(msg, kind = ''){
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'toast on ' + kind;
  clearTimeout(tt); tt = setTimeout(() => { t.className = 'toast'; }, 2600);
}

/* ----- 반원 게이지 (SVG) ----- */
export function gauge(value, label, sub, color = 'var(--text)'){
  const v = Math.max(0, Math.min(100, value)), r = 44, len = Math.PI * r;
  return `<div class="gauge"><svg viewBox="0 0 110 66" aria-hidden="true">
    <path d="M11 58 A44 44 0 0 1 99 58" fill="none" stroke="var(--track)" stroke-width="11" stroke-linecap="round"/>
    <path d="M11 58 A44 44 0 0 1 99 58" fill="none" stroke="${color}" stroke-width="11" stroke-linecap="round"
      stroke-dasharray="${len}" stroke-dashoffset="${len * (1 - v / 100)}"/></svg>
    <b>${esc(sub)}</b><span>${esc(label)}</span></div>`;
}
export function bar(value, max, cls = ''){
  return `<div class="pbar ${cls}" role="img" aria-label="${max ? pct(value, max) + '%' : '기준 없음'}"><i style="width:${pct(value, max)}%"></i></div>`;
}
export const STATUS = {plan:'계획', apply:'신청', done:'이수', fail:'미이수'};
export const STATUS_CLS = {plan:'s-plan', apply:'s-apply', done:'s-done', fail:'s-fail'};
export const GRADES = ['A+','A0','B+','B0','C+','C0','D+','D0','F','P'];
export const GP = {'A+':4.5,'A0':4,'B+':3.5,'B0':3,'C+':2.5,'C0':2,'D+':1.5,'D0':1,'F':0};
