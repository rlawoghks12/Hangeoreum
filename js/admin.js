// 관리자 화면(/admin) 진입점. 학생 화면(app.js)과 로그인·저장 공간·메뉴를 모두 나눠요.
import { st, save, cloud } from './store.js';
import { act, setRender, closeModal, toast } from './ui.js';
import * as admin from './views/admin.js';
import * as roadmap from './views/roadmap.js';
import * as profile from './views/profile.js';
import './views/explore.js';
import { applyTheme, drawTheme } from './wire.js';
import { initConsole, adminLogin, adminLogout, errText } from './cloud.js';

const key = () => location.hash.slice(1);
const MENU = [...admin.TABS, ['roadmap', '추천 로드맵 만들기']];
let busy = false;

function login(){
  if(!cloud.ready) return '<div class="card"><p class="loading">확인하는 중…</p></div>';
  if(cloud.down) return '<div class="card authcard"><h1>서버에 연결하지 못했어요</h1><p class="muted">잠시 후 새로 고침 해 주세요.</p></div>';
  if(cloud.noCode) return '<div class="card authcard"><h1>관리자 코드가 아직 없어요</h1><p>Netlify의 환경변수에 <b>ADMIN_CODE</b>를 12자 이상으로 넣고 다시 배포하면 들어올 수 있어요.</p><p class="authfoot"><a href="/">학생 화면으로</a></p></div>';
  return `<div class="card authcard"><h1>관리자</h1><p class="desc">관리자 코드를 입력하세요. 2시간이 지나면 자동으로 닫혀요.</p>
    <label class="f" for="ad-code">관리자 코드</label><input id="ad-code" type="password" autocomplete="off" maxlength="200" data-enter="adLogin">
    <button class="btn authgo" data-act="adLogin">들어가기</button><p class="autherr" id="ad-err" role="alert"></p>
    <p class="authfoot"><a href="/">학생이라면 여기로</a></p></div>`;
}
let last = null;
function render(){
  applyTheme(); drawTheme();
  const inside = !!cloud.admin, k = MENU.some(m => m[0] === key()) || key() === 'profile' ? key() : 'ops';
  document.getElementById('nav').innerHTML = inside ? MENU.map(([m, l]) => `<a href="#${m}" class="${m === k ? 'on' : ''}" ${m === k ? 'aria-current="page"' : ''}><span>${l}</span></a>`).join('') : '';
  document.getElementById('adminBox').innerHTML = inside ? `<span>${new Date(cloud.admin.exp).toLocaleTimeString('ko-KR', {hour:'2-digit', minute:'2-digit'})}에 자동으로 닫혀요</span><button class="btn sm" data-act="adLogout">나가기</button>` : '';
  const app = document.getElementById('app'), y = window.scrollY;
  const v = !inside ? {render:login} : k === 'roadmap' ? (st.roadmaps.length ? roadmap : profile) : k === 'profile' ? profile : admin;
  if(v !== last && v.enter) v.enter(); last = v;
  app.innerHTML = v.render(); if(v.mount) v.mount(app);
  window.scrollTo(0, y);
  document.title = '한걸음 관리자';
}
setRender(render);
act('adLogin', async el => {
  if(busy) return;
  const code = document.getElementById('ad-code').value.trim(), err = m => { const x = document.getElementById('ad-err'); if(x) x.textContent = m; };
  if(!code) return err('관리자 코드를 입력해 주세요.');
  busy = true; el.disabled = true; err('');
  try{ await adminLogin(code); render(); }catch(x){ el.disabled = false; err(errText(x)); }finally{ busy = false; }
});
act('adLogout', async () => { try{ await adminLogout(); toast('관리자 화면을 닫았어요.', 'ok'); }catch(e){ toast(errText(e), 'bad'); } render(); });
window.addEventListener('hashchange', () => { closeModal(); render(); window.scrollTo(0, 0); document.getElementById('app').focus({preventScroll:true}); });
// 시간이 지나면 화면을 바로 가려요
setInterval(() => { if(cloud.admin && cloud.admin.exp < Date.now()){ cloud.admin = null; closeModal(true); render(); } }, 15000);

if(st.ui.mode !== 'detail'){ st.ui.mode = 'detail'; save(); }
render();
initConsole().finally(render);
