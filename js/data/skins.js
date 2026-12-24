// 학과별 화면(스킨): 33개 학부(과)마다 색·그림·배경 무늬·8학기 여정 표시가 달라요.
// 버튼 위치와 메뉴 이름은 모든 학과가 같아요 (전과하거나 친구 화면을 봐도 헤매지 않게).
//  c 대표색 · art 그림(themes.js) · skin 배경과 카드 모양(css의 [data-skin]) · line 여정 길 모양 · way 여정 제목 · say 한 줄 문구 · m 학기 표시 그림(40×40)
//  m 안의 class: f = 바탕 도형, k·d = 도형 안쪽 선·무늬, o·e = 도형 바깥 선·무늬. 색은 이수·지금·예정 상태에 따라 CSS가 바꿔요.
export const SKINS = {
  /* 크리에이티브인문예술대학 */
  hum_h:{c:'#7a4bd1', art:'book', label:'펼친 책', skin:'paper', line:'flat', way:'나의 책장', say:'한 학기에 한 권씩, 내 이야기를 써 가요.',
    m:'<path class="f" d="M9 5h20a3 3 0 0 1 3 3v27H12a4 4 0 0 1-4-4V6z"/><path class="k" d="M8 31a4 4 0 0 1 4-4h20M15 12h11M15 17h7"/>'},
  hum_art:{c:'#d6336c', art:'palette', label:'팔레트', skin:'canvas', line:'wave', way:'나의 팔레트', say:'한 학기에 한 색씩, 나만의 그림을 채워요.',
    m:'<path class="f" d="M20 4c7 8 12 13 12 20a12 12 0 0 1-24 0c0-7 5-12 12-20z"/><path class="k" d="M14 24a6 6 0 0 0 6 6"/>'},
  /* 미래융합사회과학대학 */
  soc:{c:'#0b8a6b', art:'talk', label:'대화 말풍선', skin:'chart', line:'rise', way:'나의 성장 그래프', say:'숫자와 사람을 함께 읽는 힘을 키워요.',
    m:'<rect class="f" x="5" y="5" width="30" height="30" rx="4"/><path class="k" d="M12 29v-6M20 29V17M28 29V11"/>'},
  /* 디자인대학 */
  des_f:{c:'#c2410c', art:'hanger', label:'옷걸이와 드레스', skin:'stitch', line:'thread', way:'나의 바느질', say:'한 땀 한 땀, 나만의 컬렉션을 완성해요.',
    m:'<circle class="f" cx="20" cy="20" r="15"/><circle class="k" cx="20" cy="20" r="10"/><circle class="d" cx="17" cy="17" r="1.9"/><circle class="d" cx="23" cy="17" r="1.9"/><circle class="d" cx="17" cy="23" r="1.9"/><circle class="d" cx="23" cy="23" r="1.9"/>'},
  des_i:{c:'#e8590c', art:'pen', label:'펜 도구 곡선', skin:'artboard', line:'wave', way:'나의 패스', say:'점과 점을 이어 나만의 곡선을 그려요.',
    m:'<path class="o" d="M4 8h32"/><circle class="f" cx="5" cy="8" r="3"/><circle class="f" cx="35" cy="8" r="3"/><rect class="f" x="10" y="14" width="20" height="20"/><path class="o" d="M20 8v6"/><rect class="d" x="17" y="21" width="6" height="6"/>'},
  des_b:{c:'#c2255c', art:'mirror', label:'거울과 립스틱', skin:'gloss', line:'flat', way:'나의 컬러 차트', say:'나에게 어울리는 색을 하나씩 찾아가요.',
    m:'<path class="f" d="M13 20V10l12-6a2 2 0 0 1 2 2v14z"/><rect class="f" x="10" y="20" width="20" height="16" rx="2"/><path class="k" d="M10 26h20"/>'},
  /* IT공과대학 */
  cse:{c:'#2457d6', art:'code', label:'코드 창', skin:'terminal', line:'branch', way:'나의 커밋 기록', say:'작은 커밋이 모여 큰 프로젝트가 돼요.',
    m:'<circle class="f" cx="20" cy="20" r="15"/><path class="k" d="M16 14l-6 6 6 6M24 14l6 6-6 6"/>'},
  me:{c:'#0c7ea8', art:'gear', label:'톱니바퀴와 전기', skin:'circuit', line:'step', way:'나의 회로', say:'하나씩 연결해서 불을 켜요.',
    m:'<path class="o" d="M4 14h6M4 26h6M30 14h6M30 26h6"/><rect class="f" x="9" y="7" width="22" height="26" rx="2"/><path class="d" d="M22 10l-8 11h5l-2 9 9-12h-5z"/>'},
  ise:{c:'#5c7c0a', art:'flow', label:'공정 흐름도', skin:'belt', line:'belt', way:'나의 생산 라인', say:'순서를 정리하면 길이 보여요.',
    m:'<path class="f" d="M6 11l14-6 14 6v18l-14 6-14-6z"/><path class="k" d="M6 11l14 6 14-6M20 17v18"/>'},
  /* 창의융합대학 */
  cc_free:{c:'#b36b00', art:'bulb', label:'아이디어 전구', skin:'star', line:'zig', way:'나의 별자리', say:'아직 정하지 않아도 괜찮아요. 별을 이으면 길이 돼요.',
    m:'<path class="f" d="M20 4l4.8 10.2 11.2 1.4-8.3 7.6 2.2 11-9.9-5.5-9.9 5.5 2.2-11L4 15.6l11.2-1.4z"/>'},
  cc_lit:{c:'#9c36b5', art:'quill', label:'깃펜과 영상', skin:'manuscript', line:'flat', way:'나의 원고', say:'오늘 쓴 한 줄이 작품의 첫 장면이 돼요.',
    m:'<path class="f" d="M8 4h17l7 7v25H8z"/><path class="k" d="M25 4v7h7M13 18h14M13 24h14M13 30h8"/>'},
  cc_ai:{c:'#4c6ef5', art:'nodes', label:'신경망 노드', skin:'net', line:'net', way:'나의 신경망', say:'배울수록 연결이 많아져요.',
    m:'<circle class="f" cx="20" cy="20" r="14"/><path class="k" d="M20 20L11 12M20 20l9-8M20 20v10"/><circle class="d" cx="20" cy="20" r="4"/><circle class="d" cx="12" cy="13" r="2.5"/><circle class="d" cx="28" cy="13" r="2.5"/><circle class="d" cx="20" cy="29" r="2.5"/>'},
  cc_sec:{c:'#2b8a3e', art:'shield', label:'방패와 자물쇠', skin:'vault', line:'step', way:'나의 보안 레벨', say:'한 단계씩 잠금을 풀고 레벨을 올려요.',
    m:'<path class="o" d="M12 18v-5a8 8 0 0 1 16 0v5"/><rect class="f" x="7" y="17" width="26" height="19" rx="4"/><circle class="d" cx="20" cy="25" r="3"/><path class="k" d="M20 26v5"/>'},
  cc_mob:{c:'#1098ad', art:'car', label:'자동차', skin:'road', line:'road', way:'나의 드라이브 코스', say:'목적지까지 안전하게, 한 정거장씩 달려요.',
    m:'<path class="f" d="M20 37C12 27 7 22 7 16a13 13 0 0 1 26 0c0 6-5 11-13 21z"/><circle class="d" cx="20" cy="16" r="5"/>'},
  cc_robot:{c:'#3b5bdb', art:'robot', label:'로봇', skin:'blueprint', line:'arm', way:'나의 로봇 조립', say:'부품을 하나씩 조립해 움직이게 만들어요.',
    m:'<path class="o" d="M20 9V4"/><rect class="f" x="6" y="9" width="28" height="22" rx="6"/><circle class="d" cx="14" cy="19" r="2.8"/><circle class="d" cx="26" cy="19" r="2.8"/><path class="k" d="M15 26h10"/><path class="o" d="M13 31v5M27 31v5"/>'},
  /* 글로벌인재대학 */
  g_kor:{c:'#1c7c54', art:'hangul', label:'한글 말풍선', skin:'manuscript', line:'wave', way:'나의 한국어 수업', say:'한 글자씩, 말과 마음이 통해요.',
    m:'<path class="f" d="M8 5h24a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H18l-8 7v-7H8a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4z"/><path class="k" d="M12 12h8c0 5-2 8-6 11M26 10v14M26 16h4"/>'},
  g_biz:{c:'#0a6e8a', art:'ship', label:'화물선', skin:'world', line:'route', way:'나의 무역 항로', say:'K비즈니스를 싣고 세계로 나가요.',
    m:'<path class="f" d="M4 24h32l-5 11H9z"/><rect class="f" x="9" y="14" width="10" height="10"/><rect class="f" x="21" y="14" width="10" height="10"/><path class="o" d="M20 14V5h7"/>'},
  g_ent:{c:'#c92a2a', art:'clap', label:'슬레이트', skin:'film', line:'flat', way:'나의 촬영 일정', say:'한 장면씩 찍다 보면 영화가 완성돼요.',
    m:'<rect class="f" x="5" y="15" width="30" height="20" rx="2"/><path class="f" d="M5 14L33 5l2 6L7 20z"/><path class="k" d="M13 11l4 5M22 8l4 5"/><path class="d" d="M17 20l8 5-8 5z"/>'},
  g_fb:{c:'#b5297e', art:'handbag', label:'가방과 하이힐', skin:'gloss', line:'thread', way:'나의 룩북', say:'패션과 뷰티로 나만의 스타일을 만들어요.',
    m:'<path class="o" d="M13 15v-3a7 7 0 0 1 14 0v3"/><path class="f" d="M7 14h26l3 21H4z"/><circle class="d" cx="20" cy="22" r="3"/>'},
  g_sw:{c:'#3552c8', art:'stack', label:'앱 화면 묶음', skin:'terminal', line:'step', way:'나의 배포 기록', say:'새 버전으로 매 학기 업데이트해요.',
    m:'<path class="f" d="M20 5l16 8-16 8-16-8z"/><path class="o" d="M4 20l16 8 16-8M4 27l16 8 16-8"/>'},
  g_ven:{c:'#d9480f', art:'rocket', label:'로켓', skin:'star', line:'rise', way:'나의 발사 계획', say:'작은 아이디어에 연료를 채워 쏘아 올려요.',
    m:'<path class="f" d="M20 3c7 6 9 13 8 23H12C11 16 13 9 20 3z"/><path class="f" d="M12 20l-6 8 6 1M28 20l6 8-6 1"/><circle class="d" cx="20" cy="15" r="3.5"/><path class="o" d="M16 31v3M20 31v6M24 31v3"/>'},
  g_pol:{c:'#364fc7', art:'summit', label:'기둥이 있는 회의장', skin:'world', line:'flat', way:'나의 정책 로드맵', say:'세계의 문제를 함께 푸는 사람이 돼요.',
    m:'<path class="f" d="M20 4l16 10H4z"/><path class="o" d="M9 18v12M16.5 18v12M23.5 18v12M31 18v12"/><rect class="f" x="4" y="31" width="32" height="5"/>'},
  /* 미래플러스대학 */
  fp_adm:{c:'#2f5d8a', art:'stamp', label:'문서와 도장', skin:'ledger', line:'flat', way:'나의 결재 라인', say:'한 칸씩 승인받듯 차근차근 채워요.',
    m:'<circle class="f" cx="20" cy="20" r="16"/><circle class="k" cx="20" cy="20" r="12"/><path class="k" d="M14 20l4.5 4.500L27 16"/>'},
  fp_hotel:{c:'#9a6700', art:'cloche', label:'요리 덮개와 벨', skin:'menu', line:'flat', way:'나의 코스 메뉴', say:'한 접시씩, 정성껏 준비해요.',
    m:'<circle class="e" cx="20" cy="8" r="3"/><path class="f" d="M6 28a14 14 0 0 1 28 0z"/><rect class="f" x="3" y="29" width="34" height="5" rx="2.5"/><path class="k" d="M12 24a8 8 0 0 1 5-6"/>'},
  fp_beauty:{c:'#d0417e', art:'compact', label:'콤팩트와 브러시', skin:'gloss', line:'wave', way:'나의 뷰티 레시피', say:'매일 쌓는 손끝의 감각이 실력이 돼요.',
    m:'<circle class="f" cx="20" cy="20" r="16"/><circle class="k" cx="20" cy="20" r="10.5"/><path class="k" d="M15 23l8-8"/>'},
  fp_cons:{c:'#087f5b', art:'magnify', label:'돋보기와 그래프', skin:'chart', line:'step', way:'나의 컨설팅 단계', say:'문제를 찾고, 답을 설계해요.',
    m:'<path class="o" d="M27 27l9 9"/><circle class="f" cx="17" cy="17" r="13"/><path class="k" d="M10 20l5-5 3 3 6-6"/>'},
  fp_ict:{c:'#e67700', art:'tablet', label:'태블릿과 펜', skin:'artboard', line:'step', way:'나의 작업 화면', say:'기술 위에 디자인을 얹어요.',
    m:'<rect class="f" x="7" y="4" width="26" height="32" rx="4"/><path class="k" d="M12 26c4-10 8 4 16-10M17 32h6"/>'},
  fp_aisw:{c:'#5f3dc4', art:'chip', label:'AI 칩', skin:'net', line:'step', way:'나의 학습 단계', say:'현장 경험에 AI를 더해요.',
    m:'<path class="o" d="M14 4v5M20 4v5M26 4v5M14 31v5M20 31v5M26 31v5M4 14h5M4 26h5M31 14h5M31 26h5"/><rect class="f" x="9" y="9" width="22" height="22" rx="3"/><path class="d" d="M20 13l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>'},
  fp_new:{c:'#1864ab', art:'cap', label:'학사모', skin:'circuit', line:'rise', way:'나의 새 출발', say:'다시 배우는 지금이 가장 빠른 때예요.',
    m:'<path class="f" d="M9 18v10c6 5 16 5 22 0V18"/><path class="f" d="M20 7l17 8-17 8L3 15z"/><path class="o" d="M35 16v12"/>'},
  fp_c1:{c:'#a61e4d', art:'perfume', label:'향수병', skin:'menu', line:'wave', way:'나의 브랜드 노트', say:'향처럼 오래 남는 브랜드를 만들어요.',
    m:'<rect class="e" x="16" y="3" width="8" height="6" rx="1"/><path class="f" d="M12 10h16v4l5 5v13a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V19l5-5z"/><path class="k" d="M7 25h26"/>'},
  fp_c2:{c:'#7048e8', art:'monitor', label:'재생 화면', skin:'film', line:'step', way:'나의 타임라인', say:'컷을 이어 붙여 콘텐츠를 완성해요.',
    m:'<rect class="f" x="4" y="6" width="32" height="23" rx="3"/><path class="d" d="M16 12l10 5.500L16 23z"/><path class="o" d="M20 29v6M13 35h14"/>'},
  fp_c3:{c:'#8a5a2b', art:'room', label:'의자와 조명', skin:'floor', line:'step', way:'나의 평면도', say:'벽 하나, 가구 하나씩 공간을 채워요.',
    m:'<path class="f" d="M5 5h30v30H5z"/><path class="k" d="M5 20h11M22 20h13M20 5v8M16 20a8 8 0 0 0-8-8"/>'},
  fp_c4:{c:'#495057', art:'factory', label:'스마트 공장', skin:'belt', line:'belt', way:'나의 공정 개선', say:'현장의 데이터로 공장을 똑똑하게 바꿔요.',
    m:'<path class="f" d="M4 35V20l9-6v6l9-6v6l5-3V6h7v29z"/><path class="k" d="M10 28h4M18 28h4M26 28h4"/>'},
};
// 학부를 아직 고르지 않았을 때
export const BASE_SKIN = {c:'#1d5fd6', art:'code', label:'한걸음', skin:'plain', line:'rise', way:'나의 8학기', say:'한 걸음씩 가 볼까요?',
  m:'<circle class="f" cx="20" cy="20" r="14"/><path class="k" d="M13 20l5 5 9-10"/>'};

// 여정 길: 학기 8개의 높이(0~100, 클수록 아래)와 선 모양
const YS = { flat:[50,50,50,50,50,50,50,50], belt:[50,50,50,50,50,50,50,50], thread:[38,62,38,62,38,62,38,62], wave:[36,64,36,64,36,64,36,64],
  rise:[84,76,66,58,46,38,26,16], branch:[50,50,24,24,50,50,24,50], step:[78,78,58,58,38,38,18,18], zig:[66,30,54,22,70,40,60,24],
  net:[28,72,28,72,28,72,28,72], road:[72,58,30,34,64,70,40,26], arm:[78,50,30,46,70,46,26,40], route:[70,38,24,30,44,58,46,24] };
export const yOf = (line, i) => (YS[line] || YS.flat)[i];
const X = i => 50 + i * 100;
export function linePath(line, to){
  const y = YS[line] || YS.flat, p = [...Array(to + 1).keys()].map(i => [X(i), y[i]]);
  if(['step', 'branch'].includes(line)) return p.map(([a, b], i) => i ? `H${(X(i - 1) + a) / 2} V${b} H${a}` : `M${a} ${b}`).join(' ');
  if(['wave', 'thread', 'road', 'route'].includes(line)) return p.map(([a, b], i) => i ? `C${a - 50} ${p[i - 1][1]} ${a - 50} ${b} ${a} ${b}` : `M${a} ${b}`).join(' ');
  return p.map(([a, b], i) => `${i ? 'L' : 'M'}${a} ${b}`).join(' ');
}
