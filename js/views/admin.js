// 3순위 시스템 관리자 대시보드
// 사용자 로드맵 데이터·사용 기록 분석, 추천 로드맵 업로드, 데이터 추출, 학사 일정 연동 계획
import { st, save, publicList, uploadRecommended, removeUpload, exportData, logEvent } from '../store.js';
import { keyName } from '../data/units.js';
import { stats, rates } from '../metrics.js';
import { esc, act, rerender, toast, pct } from '../ui.js';

const yr = () => +st.profile.entry;
const VIEW_L = {home:'대시보드', roadmap:'진로로드맵', explore:'로드맵 탐색', report:'리포트', recommend:'전공·트랙 추천', admin:'관리자', profile:'내 정보'};
const EV_L = {view:'화면 조회', roadmap_create:'로드맵 생성', roadmap_edit:'로드맵 편집', item_status:'이수 상태 변경', item_edit:'항목 상세 입력',
  roadmap_import:'로드맵 가져오기', roadmap_view:'공유 로드맵 조회', roadmap_public:'공개 설정', recommend:'추천 분석', report_export:'리포트 추출', report_copy:'리포트 복사', onboard:'시작하기', admin_upload:'추천 로드맵 업로드'};
const SCHEDULE = [
  ['2월', '수강신청 기간', '로드맵의 다음 학기 교과목을 수강신청 체크리스트로 안내'],
  ['3·9월', '개강', '학기 목표 작성 알림 · 이번 학기 할 일 대시보드 노출'],
  ['4·10월', '중간 · 상담 주간', '대표 로드맵 리포트를 지도교수 상담 자료로 추출'],
  ['6·12월', '종강', '이수 여부·최종 성적·비교과 포인트 입력 리마인드'],
  ['11월', '트랙 선택 기간', '1학년 대상 전공·트랙 추천과 1·2트랙 조합 비교 유도'],
  ['수시', 'HSP 비교과 모집', '트랙·학년이 맞는 학생의 로드맵에 프로그램 추천'],
];

export function render(){
  const all = publicList();
  const mine = st.roadmaps;
  const rms = [...all.filter(e => !e.mine).map(e => e.roadmap), ...mine];
  const ss = rms.map(r => stats(r, yr()));
  const avg = f => ss.length ? Math.round(ss.reduce((a, s) => a + f(s), 0) / ss.length) : 0;
  // 트랙 분포
  const cnt = {};
  rms.forEach(r => [r.t1, r.t2].filter(Boolean).forEach(k => cnt[k] = (cnt[k] || 0) + 1));
  const tops = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8), tmax = tops.length ? tops[0][1] : 1;
  // 사용 기록
  const log = st.log, byEv = {}, byView = {}, hours = Array(24).fill(0), days = {};
  log.forEach(l => {
    byEv[l.ev] = (byEv[l.ev] || 0) + 1;
    if(l.ev === 'view') byView[l.d] = (byView[l.d] || 0) + 1;
    const d = new Date(l.t); hours[d.getHours()]++;
    const k = `${d.getMonth() + 1}/${d.getDate()}`; days[k] = (days[k] || 0) + 1;
  });
  const dayKeys = [...Array(14).keys()].reverse().map(n => { const d = new Date(Date.now() - n * 864e5); return `${d.getMonth() + 1}/${d.getDate()}`; });
  const dmax = Math.max(1, ...dayKeys.map(k => days[k] || 0)), hmax = Math.max(1, ...hours);
  const vmax = Math.max(1, ...Object.values(byView));
  return `
  <div class="pagehead"><h1>관리자 대시보드</h1><span class="phase">운영</span>
    <p>학생 로드맵 데이터와 사용 기록을 분석하고, 우수·추천 로드맵을 올려요. <span class="pill sample">프로토타입</span> 지금은 이 브라우저의 데이터만 집계해요.</p></div>
  <div class="grid4">
    <div class="tile"><h3>전체 로드맵</h3><div class="big">${rms.length}</div><div class="muted">학생 ${mine.length} · 공유 ${all.filter(e => !e.mine).length}</div></div>
    <div class="tile"><h3>평균 계획 학점</h3><div class="big">${avg(s => s.total.plan)}</div><div class="muted">평균 비교과 ${avg(s => s.pt.plan)}pt</div></div>
    <div class="tile"><h3>평균 달성률</h3><div class="big">${avg(s => rates(s).items)}%</div><div class="muted">졸업학점 기준 ${avg(s => rates(s).credit)}%</div></div>
    <div class="tile"><h3>사용 기록</h3><div class="big">${log.length}</div><div class="muted">추천 분석 ${byEv.recommend || 0} · 가져오기 ${byEv.roadmap_import || 0}</div></div>
  </div>
  <div class="grid2" style="margin-top:14px">
    <div class="card"><h2>1·2트랙 선택 분포</h2><p class="desc">로드맵에 들어 있는 트랙 기준 상위 8개</p>
      <div class="hbars">${tops.map(([k, v]) => `<div class="b"><span>${esc(keyName(k, yr()))}</span><div class="pbar"><i style="width:${pct(v, tmax)}%"></i></div><span class="muted">${v}</span></div>`).join('') || '<p class="muted">데이터가 없어요.</p>'}</div></div>
    <div class="card"><h2>화면별 사용 빈도</h2><p class="desc">어떤 기능을 많이 쓰는지</p>
      <div class="hbars">${Object.entries(byView).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="b"><span>${VIEW_L[k] || k}</span><div class="pbar lime"><i style="width:${pct(v, vmax)}%"></i></div><span class="muted">${v}</span></div>`).join('') || '<p class="muted">아직 기록이 없어요.</p>'}</div></div>
  </div>
  <div class="grid2">
    <div class="card"><h2>최근 14일 사용량</h2><div class="spark">${dayKeys.map(k => `<i style="height:${pct(days[k] || 0, dmax)}%" title="${k}: ${days[k] || 0}건"></i>`).join('')}</div>
      <div class="spark-l"><span>${dayKeys[0]}</span><span>${dayKeys[13]}</span></div></div>
    <div class="card"><h2>사용 시점 (시간대)</h2><div class="spark">${hours.map((h, i) => `<i style="height:${pct(h, hmax)}%;background:var(--r-extra)" title="${i}시: ${h}건"></i>`).join('')}</div>
      <div class="spark-l"><span>0시</span><span>12시</span><span>23시</span></div></div>
  </div>
  <div class="card"><h2>우수 · 추천 진로로드맵 업로드</h2><p class="desc">전공 트랙별 추천 로드맵이나 우수 졸업생·취업자 로드맵을 올리면 학생들의 로드맵 탐색 목록 맨 위에 보여요.</p>
    ${mine.length ? `<div class="grid4">
      <div><label class="f" for="ad-rm">올릴 로드맵</label><select id="ad-rm">${mine.map(r => `<option value="${r.id}">${esc(r.title)}</option>`).join('')}</select></div>
      <div><label class="f" for="ad-type">유형</label><select id="ad-type"><option>전공추천형</option><option>졸업동문</option></select></div>
      <div><label class="f" for="ad-career">진로</label><input id="ad-career" type="text" placeholder="예: 데이터 엔지니어"></div>
      <div><label class="f" for="ad-org">소속·이력</label><input id="ad-org" type="text" placeholder="예: 빅데이터 트랙 추천"></div></div>
      <div class="row" style="margin-top:10px"><span class="muted">실제 서비스에서는 졸업생 동의를 받은 로드맵만 올려요.</span><button class="btn right" data-act="adUp">업로드</button></div>`
      : '<p class="muted">먼저 진로로드맵 화면에서 로드맵을 만들어 주세요.</p>'}
    ${st.uploads.length ? `<table class="tb" style="margin-top:12px"><tr><th>유형</th><th>진로</th><th>트랙</th><th>조회</th><th></th></tr>${all.filter(e => e.uploaded).map(e =>
      `<tr><td>${esc(e.type)}</td><td>${esc(e.career)}</td><td>${esc(keyName(e.roadmap.t1, yr()))} + ${esc(keyName(e.roadmap.t2, yr()))}</td><td>${e.views}</td><td><button class="btn danger xs" data-act="adDel" data-id="${e.id}">내리기</button></td></tr>`).join('')}</table>` : ''}
  </div>
  <div class="grid2">
    <div class="card"><h2>데이터 추출</h2><p class="desc">분석 도구(엑셀 등)로 옮길 수 있게 복사해요.</p>
      <div class="row"><button class="btn ghost sm" data-act="adCsv">사용 기록 CSV 복사</button><button class="btn ghost sm" data-act="adJson">전체 데이터 JSON 복사</button></div>
      <table class="tb" style="margin-top:12px"><tr><th>기록 종류</th><th>건수</th></tr>${Object.entries(byEv).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${EV_L[k] || k}</td><td>${v}</td></tr>`).join('')}</table></div>
    <div class="card"><h2>학사 일정 연동 활용 계획</h2><p class="desc">로드맵을 만들고 끝나지 않도록, 학사 일정에 맞춰 다시 찾아오게 해요.</p>
      <table class="tb"><tr><th>시기</th><th>학사 일정</th><th>한걸음 활용</th></tr>${SCHEDULE.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td class="muted">${r[2]}</td></tr>`).join('')}</table></div>
  </div>`;
}

act('adUp', () => {
  const rm = st.roadmaps.find(r => r.id === document.getElementById('ad-rm').value); if(!rm) return;
  uploadRecommended(rm, {type:document.getElementById('ad-type').value, career:document.getElementById('ad-career').value.trim(), org:document.getElementById('ad-org').value.trim()});
  toast('추천 로드맵을 올렸어요. 로드맵 탐색 맨 위에 보여요.', 'ok'); rerender();
});
act('adDel', el => { removeUpload(el.dataset.id); toast('내렸어요.'); rerender(); });
async function copy(text, msg){ try{ await navigator.clipboard.writeText(text); toast(msg, 'ok'); }catch(e){ toast('복사가 막혀 있어요.', 'bad'); } }
act('adCsv', () => { logEvent('admin_export', 'csv'); copy(['time,event,detail', ...st.log.map(l => `${new Date(l.t).toISOString()},${l.ev},${String(l.d).replace(/,/g, ' ')}`)].join('\n'), '사용 기록을 CSV로 복사했어요.'); });
act('adJson', () => { logEvent('admin_export', 'json'); copy(exportData(), '전체 데이터를 JSON으로 복사했어요.'); });
