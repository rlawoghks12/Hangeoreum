// 로그인 · 회원가입 · 비밀번호 찾기 · 내 계정
import { st, cloud } from '../store.js';
import { esc, act, onInput, rerender, toast, openModal, closeModal } from '../ui.js';
import { auth, enter, errText, signOut, wipe, syncText } from '../cloud.js';

const f = {email:''};
let busy = false, sent = '';
const go = v => { cloud.view = v; sent = ''; rerender(); };
const pw = (id, label, auto, hint = '') => `<label class="f" for="${id}">${label}</label>
  <div class="pwbox"><input id="${id}" type="password" autocomplete="${auto}" maxlength="72" data-enter="acGo"><button type="button" class="btn ghost sm" data-act="acShow" data-for="${id}" aria-label="${label} 보이기">보기</button></div>${hint ? `<p class="muted" style="margin:6px 0 0">${hint}</p>` : ''}`;
const email = `<label class="f" for="ac-email">이메일</label>`;

export function render(){
  if(!cloud.ready) return '<div class="card"><p class="loading">확인하는 중…</p></div>';
  if(!cloud.on) return `<div class="card authcard"><h1>로그인은 아직 준비 중이에요</h1><p class="muted">지금은 로그인 없이 쓸 수 있고, 내용은 이 브라우저에만 저장돼요.</p><a class="btn" href="#home">홈으로</a></div>`;
  const v = cloud.view || 'login';
  if(v === 'reset') return box('새 비밀번호 정하기', `${pw('ac-pw', '새 비밀번호', 'new-password', '10자 이상. 다른 사이트와 다른 비밀번호를 쓰세요.')}
    ${btn('비밀번호 바꾸고 로그인')}`, '바꾸면 다른 기기의 로그인은 모두 풀려요.');
  if(cloud.user) return mine();
  if(sent) return `<div class="card authcard"><h1>메일을 확인해 주세요</h1>
    <p>${sent === 'signup' ? `<b>${esc(f.email)}</b>로 인증 메일을 보냈어요. 메일 안의 링크를 누르면 가입이 끝나요.` : `<b>${esc(f.email)}</b>로 가입한 계정이 있으면 비밀번호를 바꾸는 링크를 보냈어요.`}</p>
    <p class="muted">보낸 사람은 no-reply@netlify.com이고 내용은 영어예요. 몇 분 안에 안 오면 스팸함을 확인해 주세요.${sent === 'signup' ? ' 이미 가입한 이메일이면 메일이 오지 않아요. 그때는 로그인하거나 비밀번호 찾기를 해 주세요.' : ' 메일은 15분에 한 번만 보낼 수 있어요.'}</p>
    <div class="row"><button class="btn" data-act="acView" data-v="login">로그인 화면으로</button></div></div>`;
  if(v === 'forgot') return box('비밀번호 찾기', `${email}${mailInput()}${btn('메일 받기')}`, '가입한 이메일로 비밀번호를 바꾸는 링크를 보내 드려요.', '<button class="linkbtn" data-act="acView" data-v="login">← 로그인</button>');
  if(v === 'signup') return box('회원가입', `${email}${mailInput()}
    <div class="sect">${pw('ac-pw', '비밀번호', 'new-password', '10자 이상. 학교 종합정보시스템과 <b>다른</b> 비밀번호를 쓰세요.')}</div>
    <label class="agree"><input type="checkbox" id="ac-agree"> <span>[필수] 개인정보 수집·이용에 동의해요 <button type="button" class="linkbtn" data-act="acPrivacy">내용 보기</button></span></label>
    <label class="agree"><input type="checkbox" id="ac-age"> <span>[필수] 만 14세 이상이에요</span></label>
    ${btn('가입하기')}`, '어느 기기에서나 내 로드맵을 이어서 쓰고, 다른 학생에게 공유할 수 있어요.', '이미 계정이 있나요? <button class="linkbtn" data-act="acView" data-v="login">로그인</button>');
  return box(cloud.locked ? '다시 로그인해 주세요' : '로그인', `${email}${mailInput()}
    <div class="sect">${pw('ac-pw', '비밀번호', 'current-password')}</div>
    <label class="agree"><input type="checkbox" id="ac-rem"> <span>이 기기에서 14일 동안 로그인 유지 <span class="muted">(학교 PC에서는 체크하지 마세요)</span></span></label>
    ${btn('로그인')}`, cloud.locked ? '안전을 위해 로그인이 풀렸어요. 로그인하면 하던 내용이 그대로 있어요.' : '',
    `<button class="linkbtn" data-act="acView" data-v="signup">회원가입</button> · <button class="linkbtn" data-act="acView" data-v="forgot">비밀번호 찾기</button>
     ${cloud.locked ? '<br><button class="linkbtn" data-act="acForget">이 기기에서 내 데이터 지우고 새로 시작</button>' : '<br><a href="#home">로그인 없이 둘러보기</a>'}`);
}
const mailInput = () => `<input id="ac-email" type="email" autocomplete="username" inputmode="email" maxlength="200" data-in="acEmail" data-enter="acGo" value="${esc(f.email)}" placeholder="name@example.com">`;
const btn = l => `<button class="btn lime authgo" data-act="acGo" ${busy ? 'disabled' : ''}>${busy ? '잠시만요…' : l}</button><p class="autherr" id="ac-err" role="alert"></p>`;
const box = (h, inner, desc = '', foot = '') => `<div class="card authcard"><h1>${h}</h1>${desc ? `<p class="desc">${desc}</p>` : ''}${inner}${foot ? `<p class="authfoot">${foot}</p>` : ''}</div>`;

export function mine(){
  const pub = st.roadmaps.filter(r => r.shareId).length;
  return `<div class="pagehead"><h1>내 계정</h1></div>
  <div class="card"><h2>${esc(cloud.user.email)}${cloud.user.admin ? ' <span class="pill new">관리자</span>' : ''}</h2>
    <p class="desc"><span data-sync>${syncText()}</span> · 로드맵 ${st.roadmaps.length}개${pub ? ` · 공개 중 ${pub}개` : ''}</p>
    <div class="row"><a class="btn ghost sm" href="#profile">내 정보</a><button class="btn sm right" data-act="acOut">로그아웃</button></div>
    <p class="muted" style="margin:10px 0 0">로그아웃하면 이 기기에서 내 데이터를 지워요. 계정에는 그대로 남아 있어요. 다른 기기에서도 다시 로그인해야 할 수 있어요.</p></div>
  <div class="card authwide"><h2>비밀번호 바꾸기</h2>${pw('ac-cur', '지금 비밀번호', 'current-password')}<div class="sect">${pw('ac-new', '새 비밀번호', 'new-password', '10자 이상')}</div>
    <div class="row" style="margin-top:12px"><button class="btn sm" data-act="acPass">바꾸기</button></div></div>
  <div class="card"><h2>개인정보와 탈퇴</h2><p class="desc">탈퇴하면 계정, 저장한 로드맵, 공개한 로드맵을 모두 바로 지우고 되돌릴 수 없어요.</p>
    <div class="row"><button class="btn ghost sm" data-act="acPrivacy">개인정보 안내</button><button class="btn danger sm right" data-act="acLeave">회원 탈퇴</button></div></div>`;
}

const val = id => { const e = document.getElementById(id); return e ? e.value : ''; };
const on = id => { const e = document.getElementById(id); return !!(e && e.checked); };
const err = m => { const e = document.getElementById('ac-err'); if(e) e.textContent = m; else toast(m, 'bad'); };
const lockBtn = b => { busy = b; const e = document.querySelector('.authgo'); if(e){ e.disabled = b; } };
act('acView', el => go(el.dataset.v));
act('acShow', el => { const i = document.getElementById(el.dataset.for), show = i.type === 'password'; i.type = show ? 'text' : 'password'; el.textContent = show ? '숨기기' : '보기'; });
onInput('acEmail', el => { f.email = el.value.trim(); });
act('acGo', async () => {
  if(busy) return;
  const v = cloud.view || 'login', p = val('ac-pw');
  if(v !== 'reset' && !/^\S+@\S+\.\S+$/.test(f.email = val('ac-email').trim())) return err('이메일 주소를 확인해 주세요.');
  if(['signup', 'reset'].includes(v) && p.length < 10) return err('비밀번호는 10자 이상이어야 해요.');
  if(v === 'login' && !p) return err('비밀번호를 입력해 주세요.');
  if(v === 'signup' && (!on('ac-agree') || !on('ac-age'))) return err('필수 항목 두 가지에 체크해 주세요.');
  err(''); lockBtn(true);
  try{
    let r;
    if(v === 'login') r = await auth('login', {email:f.email, password:p, remember:on('ac-rem')});
    else if(v === 'signup') r = await auth('signup', {email:f.email, password:p, agree:true, age:true});
    else if(v === 'forgot') r = await auth('recover', {email:f.email});
    else r = await auth('reset', {token:cloud.reset, password:p});
    busy = false; cloud.reset = null;
    if(!r.user){ sent = v; rerender(); return; }
    if(st.owner && st.owner !== r.user.id) wipe();   // 다른 사람이 쓰던 내용은 섞지 않아요
    cloud.view = 'login'; toast('로그인했어요.', 'ok');
    await enter(r.user); location.hash = '#home'; rerender();
  }catch(e){ lockBtn(false); if(e.code === 'bad_token'){ cloud.view = 'forgot'; rerender(); toast(errText(e), 'bad'); } else err(errText(e)); }
});
act('acOut', async el => {
  el.disabled = true;
  try{ await signOut(); toast('로그아웃했어요. 이 기기에서 내 데이터를 지웠어요.', 'ok'); location.hash = '#home'; rerender(); }
  catch(e){ el.disabled = false; toast(e.code === 'unsaved' ? '아직 저장하지 못한 내용이 있어요. 인터넷 연결을 확인하고 다시 해 주세요.' : errText(e), 'bad'); }
});
act('acForget', () => { openModal(`<h3>이 기기의 내용을 지울까요?</h3><p class="muted">계정에 저장된 내용은 남아 있어요. 아직 계정에 저장하지 못한 변경은 사라져요.</p>
  <div class="row"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn danger sm right" data-act="acForgetGo">지우기</button></div>`); });
act('acForgetGo', () => { closeModal(); wipe(); location.hash = '#home'; rerender(); });
act('acPass', async el => {
  const a = val('ac-cur'), b = val('ac-new');
  if(!a || b.length < 10) return toast(a ? '새 비밀번호는 10자 이상이어야 해요.' : '지금 비밀번호를 입력해 주세요.', 'bad');
  el.disabled = true;
  try{ await auth('password', {current:a, password:b}); toast('비밀번호를 바꿨어요. 다른 기기는 다시 로그인해야 해요.', 'ok'); rerender(); }
  catch(e){ el.disabled = false; toast(e.code === 'bad_login' ? '지금 비밀번호가 맞지 않아요.' : errText(e), 'bad'); }
});
act('acLeave', () => openModal(`<h3>정말 탈퇴할까요?</h3><p>계정과 로드맵 ${st.roadmaps.length}개, 공개한 로드맵이 모두 지워지고 <b>되돌릴 수 없어요.</b> 필요하면 먼저 내 정보에서 백업 파일을 받아 두세요.</p>
  ${pw('ac-del', '비밀번호 확인', 'current-password').replace(' data-enter="acGo"', '')}
  <div class="row" style="margin-top:12px"><button class="btn ghost sm" data-act="mClose">취소</button><button class="btn danger sm right" data-act="acLeaveGo">탈퇴하고 모두 지우기</button></div>`));
act('acLeaveGo', async el => {
  const p = val('ac-del'); if(!p) return toast('비밀번호를 입력해 주세요.', 'bad'); el.disabled = true;
  try{ await auth('remove', {password:p}); closeModal(); wipe(); toast('탈퇴했어요. 모든 데이터를 지웠어요.', 'ok'); location.hash = '#home'; rerender(); }
  catch(e){ el.disabled = false; toast(e.code === 'bad_login' ? '비밀번호가 맞지 않아요.' : errText(e), 'bad'); }
});
act('acPrivacy', () => {
  openModal(`<h3>개인정보 수집·이용 안내</h3><div class="privacy">
  <table class="tb"><tr><th>무엇을</th><td>이메일, 비밀번호(알아볼 수 없게 바꿔 저장), 닉네임, 소속·학번 연도·학기, 관심사, 로드맵, 직접 넣은 성적과 메모</td></tr>
  <tr><th>왜</th><td>로그인, 여러 기기에서 이어 쓰기, 트랙 추천과 졸업요건 점검, 로드맵 공유</td></tr>
  <tr><th>언제까지</th><td>회원 탈퇴할 때까지. 탈퇴하면 바로 지워요.</td></tr>
  <tr><th>어디에</th><td>웹 서비스 업체 Netlify(미국 회사)의 서버. 로그인과 데이터 저장을 맡아요.</td></tr>
  <tr><th>AI 추천</th><td>'글로 쓰기'로 추천받을 때만 쓴 글, 소속·학기, 입력한 성적이 Anthropic(미국 회사)의 AI로 보내져요. 이메일과 이름은 보내지 않아요.</td></tr>
  <tr><th>공유</th><td>직접 공개한 로드맵만 익명으로 보여요. 성적·메모는 빼요.</td></tr></table>
  <p class="muted">동의하지 않아도 로그인 없이 쓸 수 있어요. 그때는 내용이 이 브라우저에만 저장돼요. 학번·주민등록번호·학교 비밀번호는 받지 않아요.</p></div>
  <div class="row"><button class="btn sm right" data-act="mClose">확인</button></div>`);
});
