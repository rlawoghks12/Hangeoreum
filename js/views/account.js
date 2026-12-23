// 로그인(구글) · 내 계정
import { st, cloud } from '../store.js';
import { esc, act, onChange, rerender, toast, openModal, closeModal } from '../ui.js';
import { auth, errText, signOut, wipe, syncText, privacyHtml } from '../cloud.js';

const G = '<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z"/><path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z"/><path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"/></svg>';

export function render(){
  if(!cloud.ready) return '<div class="card"><p class="loading">확인하는 중…</p></div>';
  if(!cloud.on) return `<div class="card authcard"><h1>로그인은 아직 준비 중이에요</h1><p class="muted">지금은 로그인 없이 쓸 수 있고, 내용은 이 브라우저에만 저장돼요.</p><a class="btn" href="#home">홈으로</a></div>`;
  if(cloud.user) return mine();
  return `<div class="card authcard"><h1>${cloud.locked ? '다시 로그인해 주세요' : '로그인'}</h1>
    <p class="desc">${cloud.locked ? '안전을 위해 로그인이 풀렸어요. 로그인하면 하던 내용이 그대로 있어요.' : '어느 기기에서나 내 로드맵을 이어서 쓰고, 다른 학생에게 공유할 수 있어요.'}</p>
    <a class="btn gbtn" id="ac-google" href="/api/auth/google">${G}<span>Google 계정으로 로그인</span></a>
    <label class="agree"><input type="checkbox" id="ac-rem" data-ch="acRem"> <span>이 기기에서 14일 동안 로그인 유지 <span class="muted">(학교 PC에서는 체크하지 마세요)</span></span></label>
    <p class="muted" style="margin:12px 0 0">비밀번호는 한걸음이 받지도 저장하지도 않아요. 구글이 로그인을 확인하고, 한걸음은 이메일 주소만 받아요. 처음이면 자동으로 가입돼요.</p>
    <p class="authfoot"><button class="linkbtn" data-act="acPrivacy">개인정보 안내</button>
      ${cloud.locked ? ' · <button class="linkbtn" data-act="acForget">이 기기에서 내 데이터 지우고 새로 시작</button>' : ' · <a href="#home">로그인 없이 둘러보기</a>'}</p></div>`;
}
export function mine(){
  const pub = st.roadmaps.filter(r => r.shareId).length;
  return `<div class="pagehead"><h1>내 계정</h1></div>
  <div class="card"><h2>${esc(cloud.user.email)}</h2>
    <p class="desc"><span data-sync>${syncText()}</span> · 로드맵 ${st.roadmaps.length}개${pub ? ` · 공개 중 ${pub}개` : ''} · Google 계정으로 로그인함</p>
    <div class="row"><a class="btn ghost sm" href="#profile">내 정보</a><button class="btn sm right" data-act="acOut">로그아웃</button></div>
    <p class="muted" style="margin:10px 0 0">로그아웃하면 이 기기에서 내 데이터를 지워요. 계정에는 그대로 남아 있어요.</p></div>
  <div class="card"><h2>개인정보와 탈퇴</h2><p class="desc">탈퇴하면 계정, 저장한 로드맵, 공개한 로드맵을 모두 바로 지우고 되돌릴 수 없어요.</p>
    <div class="row"><button class="btn ghost sm" data-act="acPrivacy">개인정보 안내</button><button class="btn danger sm right" data-act="acLeave">회원 탈퇴</button></div></div>`;
}
// 로그인 유지 체크에 따라 구글 로그인 주소를 바꿔요
onChange('acRem', el => { document.getElementById('ac-google').setAttribute('href', '/api/auth/google' + (el.checked ? '?remember=1' : '')); });
act('acOut', async el => {
  el.disabled = true;
  try{ await signOut(); toast('로그아웃했어요. 이 기기에서 내 데이터를 지웠어요.', 'ok'); location.hash = '#home'; rerender(); }
  catch(e){ el.disabled = false; toast(e.code === 'unsaved' ? '아직 저장하지 못한 내용이 있어요. 인터넷 연결을 확인하고 다시 해 주세요.' : errText(e), 'bad'); }
});
act('acForget', () => { openModal(`<h3>이 기기의 내용을 지울까요?</h3><p class="muted">계정에 저장된 내용은 남아 있어요. 아직 계정에 저장하지 못한 변경은 사라져요.</p>
  <div class="row"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn danger sm right" data-act="acForgetGo">지우기</button></div>`); });
act('acForgetGo', () => { closeModal(); wipe(); location.hash = '#home'; rerender(); });
act('acLeave', () => openModal(`<h3>정말 탈퇴할까요?</h3><p>계정과 로드맵 ${st.roadmaps.length}개, 공개한 로드맵이 모두 지워지고 <b>되돌릴 수 없어요.</b> 필요하면 먼저 내 정보에서 백업 파일을 받아 두세요.</p>
  <label class="f" for="ac-del">확인을 위해 <b>탈퇴</b>라고 적어 주세요</label><input id="ac-del" type="text" autocomplete="off" maxlength="10">
  <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn danger sm right" data-act="acLeaveGo">탈퇴하고 모두 지우기</button></div>`));
act('acLeaveGo', async el => {
  const v = document.getElementById('ac-del').value.trim(); el.disabled = true;
  try{ await auth('remove', {confirm:v}); closeModal(); wipe(); toast('탈퇴했어요. 모든 데이터를 지웠어요.', 'ok'); location.hash = '#home'; rerender(); }
  catch(e){ el.disabled = false; toast(errText(e), 'bad'); }
});
act('acPrivacy', () => openModal(`<h3>개인정보 수집·이용 안내</h3>${privacyHtml()}<div class="row"><button class="btn sm right" data-act="mClose">확인</button></div>`));
