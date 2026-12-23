// 1순위 ④ 대표 로드맵 + 최종 포트폴리오 추출 (결과확인)
import { artSvg } from '../data/themes.js';
import { st, rep, logEvent } from '../store.js';
import { REQ, rq, hasReq } from '../data/catalog.js';
import { COL, TAGS, keyName, keyTags, unitById, uname, pairName } from '../data/units.js';
import { SEMS, semLabel, semYear } from '../planner.js';
import { stats, rates } from '../metrics.js';
import { analyze } from '../analysis.js';
import { esc, act, rerender, toast, GP } from '../ui.js';
import { miniTable } from './explore.js';

let tab = 'report';
const yr = () => +st.profile.entry;

export function render(){
  const rm = rep(), p = st.profile, u = unitById(p.unit), s = stats(rm, yr()), r = rates(s);
  const today = new Date().toLocaleDateString('ko-KR');
  return `
  <div class="pagehead noprint">${artSvg(st.profile.unit)}<h1>리포트</h1><span class="phase">결과확인</span>
    <p>대표 로드맵과 이수내역을 한 장으로 정리해요. 지도교수·진로·전공설계 상담 자료나 취업 준비(자기소개서)에 활용하세요.</p></div>
  <div class="row noprint" style="margin-bottom:12px">
    <div class="semtabs"><button class="${tab === 'report' ? 'on' : ''}" data-act="rTab" data-k="report">대표 로드맵 리포트</button><button class="${tab === 'pf' ? 'on' : ''}" data-act="rTab" data-k="pf">최종 포트폴리오</button></div>
    <button class="btn ghost sm right" data-act="rCopy">텍스트로 복사</button><button class="btn sm" data-act="rPrint">인쇄 · PDF로 저장</button>
  </div>
  ${tab === 'report' ? reportHtml(rm, p, u, s, r, today) : portfolioHtml(rm, p, u, s, r, today)}`;
}

function reportHtml(rm, p, u, s, r, today){
  const done = rm.sems.flatMap((sem, i) => sem.items.filter(x => x.status === 'done').map(x => Object.assign({i}, x)));
  const dc = done.filter(x => x.row === 'course'), dx = done.filter(x => x.row !== 'course');
  return `<article class="rpt">
    <h1>진로로드맵 상담 자료 · ${esc(rm.title)}</h1>
    <div class="meta">${esc(p.name || '이름 미입력')} · ${esc(COL[u.col][yr()])} ${esc(uname(u, yr()))} · ${yr()}학번 · 현재 ${semLabel(+p.cur)} · 희망 진로 <b>${esc(rm.career || p.career || '미정')}</b> · 작성일 ${today}</div>
    <div class="kpis">
      <div class="kpi"><b>${s.total.done}${REQ.total ? `<small style="font-size:13px">/${REQ.total}</small>` : ''}</b><span>이수 학점${r.credit !== null ? ` (졸업학점의 ${r.credit}%)` : ''}</span></div>
      <div class="kpi"><b>${s.t1.done}/${s.t2.done}<small style="font-size:13px"> · 전체 ${s.total.done}${REQ.total ? '/' + REQ.total : ''}</small></b><span>1·2트랙 이수 학점${REQ.track ? ` (각 ${REQ.track})` : ''} · 전체 이수 학점</span></div>
      <div class="kpi"><b>${s.gyo.done}${REQ.gyo ? `<small style="font-size:13px">/${REQ.gyo}</small>` : ''}</b><span>교양 이수 학점</span></div>
      <div class="kpi"><b>${s.pt.done}${REQ.pt ? `<small style="font-size:13px">/${REQ.pt}</small>` : ''}</b><span>비교과 포인트${r.pt !== null ? ` (${r.pt}%)` : ''}</span></div>
      <div class="kpi"><b>${s.gpa ?? '–'}</b><span>평균 평점 · 진행률 ${r.items}%</span></div>
    </div>
    <h3>트랙 구성</h3>
    <p style="margin:0;font-size:14px">1트랙 <b>${esc(keyName(rm.t1, yr()))}</b> · 2트랙 <b>${esc(pairName(rm.t1, rm.t2, yr()))}</b> · 계획 학점 ${s.total.plan} / 계획 비교과 ${s.pt.plan}pt</p>
    <h3>학기별 진로로드맵</h3>${miniTable(rm, true)}
    <h3>이수 내역</h3>
    ${dc.length ? `<table><tr><th>학기</th><th>교과목</th><th>이수구분</th><th>학점</th><th>성적</th></tr>${dc.map(x => `<tr><td>${semLabel(x.i)}</td><td>${esc(x.name)}</td><td>${x.cat}</td><td>${x.cr}</td><td>${x.grade || '-'}</td></tr>`).join('')}</table>` : '<p class="muted">아직 이수 완료한 교과목이 없어요.</p>'}
    ${dx.length ? `<table style="margin-top:8px"><tr><th>학기</th><th>구분</th><th>비교과 · 학사제도 · 교외활동</th><th>포인트 · 메모</th></tr>${dx.map(x => `<tr><td>${semLabel(x.i)}</td><td>${{extra:'비교과', system:'학사제도', outside:'교외활동'}[x.row]}</td><td>${esc(x.name)}</td><td>${x.pt ? x.pt + 'pt' : ''} ${esc(x.note || '')}</td></tr>`).join('')}</table>` : ''}
    <h3>졸업요건 점검</h3>
    ${s.warns.length ? `<ul style="margin:0;padding-left:18px;font-size:13px">${s.warns.map(w => `<li>${esc(w.t)}</li>`).join('')}</ul>` : '<p style="font-size:14px;margin:0">✓ 계획대로라면 졸업요건을 모두 채워요.</p>'}
    <h3>졸업 후 5년 계획</h3>
    ${(rm.after5 || []).some(Boolean) ? `<ol style="margin:0;padding-left:20px;font-size:14px">${rm.after5.map(x => `<li>${esc(x || '-')}</li>`).join('')}</ol>` : '<p class="muted" style="margin:0">아직 적지 않았어요.<span class="noprint"> <a href="#roadmap" data-act="goAfter5">졸업 후 5년 계획 적기</a></span></p>'}
    <h3>상담 메모</h3>
    <div style="border:1px solid var(--line);border-radius:8px;min-height:90px;padding:8px;font-size:13px;color:var(--sub)">지도교수 · 진로지도 · 전공설계 상담 때 적어 주세요.</div>
  </article>`;
}

function portfolioHtml(rm, p, u, s, r, today){
  let tags = [];
  if(st.analyzed){ try{ tags = Object.entries(analyze(p).tag).filter(([k, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => TAGS[k]); }catch(e){} }
  if(!tags.length) tags = [...new Set([...keyTags(rm.t1, yr()), ...keyTags(rm.t2, yr())])].map(k => TAGS[k]);
  const acts = rm.sems.flatMap(sem => sem.items).filter(x => x.row !== 'course' && x.status === 'done').length;
  const best = rm.sems.flatMap(sem => sem.items).filter(x => x.row === 'course' && x.status === 'done' && GP[x.grade] >= 4).slice(0, 8);
  return `<article class="pf">
    <div class="row"><div><h1>${esc(p.name || '한성인')}의 진로 포트폴리오</h1>
      <div class="sub">${esc(uname(u, yr()))} · 1트랙 ${esc(keyName(rm.t1, yr()))} · 2트랙 ${esc(pairName(rm.t1, rm.t2, yr()))}</div></div>
      <div class="right" style="text-align:right"><div class="sub">희망 진로</div><b style="font-size:20px;color:var(--hl)">${esc(rm.career || p.career || '탐색 중')}</b></div></div>
    <div class="kpis" style="margin-top:18px">
      <div class="kpi"><b>${s.total.done}</b><span>이수 학점</span></div><div class="kpi"><b>${s.gpa ?? '-'}</b><span>평균 평점 / 4.5</span></div>
      <div class="kpi"><b>${s.pt.done}</b><span>비교과 포인트</span></div><div class="kpi"><b>${acts}</b><span>완료한 활동</span></div>
      <div class="kpi"><b>${r.items}%</b><span>로드맵 달성률</span></div></div>
    <div class="sec"><h3>STRENGTHS</h3><div class="tags">${tags.map(t => `<span>${esc(t)}</span>`).join('')}</div></div>
    <div class="sec"><h3>TIMELINE</h3><div class="tl">${rm.sems.map((sem, i) => `<div class="c"><b>${semLabel(i)}</b>${
      sem.items.filter(x => x.status === 'done' && x.row !== 'course').map(x => `<span>• ${esc(x.name)}</span>`).join('') ||
      sem.items.filter(x => x.row !== 'course').slice(0, 2).map(x => `<span style="opacity:.55">○ ${esc(x.name)}</span>`).join('') || '<span style="opacity:.5">-</span>'}</div>`).join('')}</div></div>
    ${best.length ? `<div class="sec"><h3>TOP COURSES</h3><div class="tags">${best.map(x => `<span>${esc(x.name)} ${x.grade}</span>`).join('')}</div></div>` : ''}
    <div class="sec"><h3>NEXT 5 YEARS</h3><div class="five">${(rm.after5 || []).map((x, k) => `<div><b>${k + 1}년차</b>${esc(x || '계획을 적어 보세요')}</div>`).join('')}</div></div>
    <div class="sub" style="margin-top:18px;font-size:12px">[e-Advisor] 한걸음에서 ${today}에 추출 · 동그라미(○)는 계획 중인 활동</div>
  </article>`;
}

function plain(){
  const rm = rep(), p = st.profile, s = stats(rm, yr());
  const lines = [`# ${p.name || ''} 진로로드맵 (${rm.title})`, `희망 진로: ${rm.career || p.career || '미정'}`,
    `1트랙: ${keyName(rm.t1, yr())} / 2트랙: ${pairName(rm.t1, rm.t2, yr())}`,
    `이수 ${s.total.done}${REQ.total ? '/' + REQ.total : ''}학점, 비교과 ${s.pt.done}${REQ.pt ? '/' + REQ.pt : ''}pt, 평점 ${s.gpa ?? '-'}`, ''];
  rm.sems.forEach((sem, i) => lines.push(`## ${semLabel(i)} (${semYear(i, yr())})${sem.goal ? ' - ' + sem.goal : ''}`,
    ...sem.items.map(x => `- [${x.status === 'done' ? 'x' : ' '}] ${x.name}${x.cr ? ` (${x.cr}학점${x.grade ? ', ' + x.grade : ''})` : ''}${x.pt ? ` (${x.pt}pt)` : ''}`), ''));
  lines.push('## 졸업 후 5년', ...(rm.after5 || []).map((x, k) => `${k + 1}년차: ${x || '-'}`));
  return lines.join('\n');
}

act('rTab', el => { tab = el.dataset.k; rerender(); });
act('rPrint', () => {
  logEvent('report_export', tab);
  try{ window.print(); }catch(e){ toast('이 화면에서는 인쇄가 막혀 있어요. 배포된 사이트에서 이용해 주세요.', 'bad'); }
});
act('rCopy', async () => {
  logEvent('report_copy', tab);
  try{ await navigator.clipboard.writeText(plain()); toast('로드맵을 텍스트로 복사했어요.', 'ok'); }
  catch(e){ toast('복사가 막혀 있어요. 리포트를 직접 선택해 복사해 주세요.', 'bad'); }
});
