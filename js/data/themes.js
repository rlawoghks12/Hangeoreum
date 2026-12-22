// 학부별 테마: 대표색 1개 + 플랫 일러스트 1장 (화면 구조는 모든 학부가 같아요)
// 연한색·글자색은 CSS에서 대표색(--th)을 섞어 만들어서 다크 모드에서도 자동으로 맞춰져요.
import { unitById } from './units.js';

const ART = {
  book: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M70 40 Q95 30 120 42 L120 92 Q95 80 70 90Z" fill="${c}"/><path d="M170 40 Q145 30 120 42 L120 92 Q145 80 170 90Z" fill="${c}" opacity=".7"/><path d="M80 54 Q98 48 112 54 M80 64 Q98 58 112 64 M128 54 Q142 48 160 54" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  palette: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M120 22c-26 0-46 17-46 38s17 36 34 36c8 0 9-6 7-11s1-9 7-9h10c19 0 34-11 34-25 0-17-20-29-46-29z" fill="${c}"/><circle cx="100" cy="48" r="6" fill="#fff"/><circle cx="120" cy="40" r="6" fill="#ffd84a"/><circle cx="141" cy="48" r="6" fill="#fff"/><circle cx="92" cy="68" r="6" fill="#101418"/>`,
  talk: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><rect x="72" y="30" width="62" height="40" rx="10" fill="${c}"/><path d="M84 70 l-6 14 l18-14z" fill="${c}"/><rect x="116" y="50" width="56" height="36" rx="10" fill="#fff"/><path d="M160 86 l6 12 l-16-12z" fill="#fff"/><rect x="84" y="42" width="34" height="5" rx="2.5" fill="#fff"/><rect x="84" y="53" width="22" height="5" rx="2.5" fill="#fff"/><rect x="128" y="62" width="32" height="5" rx="2.5" fill="${c}"/><rect x="128" y="72" width="20" height="5" rx="2.5" fill="${c}"/>`,
  hanger: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M113 30a7 7 0 1 1 7 7c-4 0-7 2-7 6" stroke="#101418" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M113 43 L80 60 h66z" fill="none" stroke="#101418" stroke-width="3" stroke-linejoin="round"/><path d="M97 60 h32 l6 12 l14 28 h-72 l14-28z" fill="${c}"/><rect x="101" y="60" width="24" height="10" fill="#101418" opacity=".35"/>`,
  pen: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M74 86 C 96 24, 144 24, 166 86" stroke="${c}" stroke-width="5" fill="none"/><line x1="74" y1="86" x2="100" y2="34" stroke="#101418" stroke-width="2"/><line x1="166" y1="86" x2="140" y2="34" stroke="#101418" stroke-width="2"/><rect x="68" y="80" width="12" height="12" fill="#fff" stroke="#101418" stroke-width="2"/><rect x="160" y="80" width="12" height="12" fill="#fff" stroke="#101418" stroke-width="2"/><circle cx="100" cy="34" r="5" fill="#101418"/><circle cx="140" cy="34" r="5" fill="#101418"/>`,
  mirror: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><ellipse cx="104" cy="50" rx="24" ry="28" fill="#fff" stroke="${c}" stroke-width="5"/><rect x="100" y="78" width="8" height="20" rx="3" fill="${c}"/><rect x="140" y="62" width="16" height="34" rx="3" fill="#101418"/><path d="M142 62 v-16 l12-8 v24z" fill="${c}"/>`,
  code: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><rect x="72" y="26" width="96" height="68" rx="10" fill="#101418"/><path d="M72 36 a10 10 0 0 1 10-10 h76 a10 10 0 0 1 10 10 v6 h-96z" fill="${c}"/><circle cx="83" cy="34" r="2.5" fill="#fff"/><circle cx="91" cy="34" r="2.5" fill="#fff"/><path d="M94 58 l-9 9 l9 9 M146 58 l9 9 l-9 9 M127 54 l-14 28" stroke="#ffd84a" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  gear: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><circle cx="106" cy="62" r="24" fill="none" stroke="${c}" stroke-width="10" stroke-dasharray="8 6"/><circle cx="106" cy="62" r="19" fill="${c}"/><circle cx="106" cy="62" r="7" fill="#fff"/><path d="M152 24 l-14 28 h12 l-8 28 l22-34 h-12 l8-22z" fill="#ffd84a" stroke="#101418" stroke-width="2" stroke-linejoin="round"/>`,
  flow: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M104 45 h32 M151 56 v8 q0 8 -8 8 h-8 M89 56 v8 q0 8 8 8 h8" stroke="#101418" stroke-width="3" fill="none"/><rect x="74" y="34" width="30" height="22" rx="5" fill="${c}"/><rect x="136" y="34" width="30" height="22" rx="5" fill="#fff" stroke="${c}" stroke-width="3"/><rect x="105" y="72" width="30" height="22" rx="5" fill="#101418"/>`,
  bulb: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M120 22a24 24 0 0 0-14 43c3 2 4 5 4 8v4h20v-4c0-3 1-6 4-8a24 24 0 0 0-14-43z" fill="${c}"/><rect x="110" y="81" width="20" height="5" rx="2" fill="#101418"/><rect x="113" y="89" width="14" height="5" rx="2" fill="#101418"/><path d="M86 30 l-8-6 M154 30 l8-6 M80 52 h-10 M160 52 h10" stroke="#101418" stroke-width="3" stroke-linecap="round"/>`,
  quill: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><rect x="74" y="40" width="58" height="46" rx="6" fill="#101418"/><rect x="80" y="48" width="46" height="30" rx="3" fill="${c}"/><path d="M89 56 l14 7 l-14 7z" fill="#fff"/><path d="M170 22 c-26 6 -40 26 -44 54 l6 2 c10 -24 24 -40 38 -56z" fill="#fff" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`,
  nodes: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M84 38 L120 60 L84 82 M120 60 L156 34 M120 60 L156 84 M84 38 L84 82" stroke="${c}" stroke-width="3"/><circle cx="84" cy="38" r="9" fill="${c}"/><circle cx="84" cy="82" r="9" fill="${c}"/><circle cx="120" cy="60" r="13" fill="#101418"/><circle cx="156" cy="34" r="9" fill="#ffd84a" stroke="#101418" stroke-width="2"/><circle cx="156" cy="84" r="9" fill="${c}"/>`,
  shield: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M120 18 l34 12 v24 c0 22 -16 36 -34 42 c-18 -6 -34 -20 -34 -42 v-24z" fill="${c}"/><path d="M112 56 v-7 a8 8 0 0 1 16 0 v7" stroke="#fff" stroke-width="4" fill="none"/><rect x="106" y="55" width="28" height="22" rx="4" fill="#fff"/><circle cx="120" cy="65" r="3.5" fill="${c}"/>`,
  car: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M60 92 h120" stroke="#101418" stroke-width="2" stroke-dasharray="10 8"/><path d="M76 76 v-12 c0-6 4-10 10-11 l10-15 h44 l14 15 c6 1 10 5 10 11 v12z" fill="${c}"/><path d="M102 42 h14 v12 h-22z M122 42 h14 l10 12 h-24z" fill="#fff"/><circle cx="94" cy="78" r="9" fill="#101418"/><circle cx="146" cy="78" r="9" fill="#101418"/>`,
  robot: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M120 22 v10" stroke="#101418" stroke-width="3"/><circle cx="120" cy="20" r="5" fill="#ffd84a" stroke="#101418" stroke-width="2"/><rect x="88" y="32" width="64" height="44" rx="12" fill="${c}"/><circle cx="108" cy="54" r="7" fill="#fff"/><circle cx="132" cy="54" r="7" fill="#fff"/><rect x="100" y="80" width="40" height="18" rx="5" fill="#101418"/>`,
  globe: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><circle cx="120" cy="58" r="32" fill="#fff" stroke="${c}" stroke-width="4"/><ellipse cx="120" cy="58" rx="14" ry="32" fill="none" stroke="${c}" stroke-width="3"/><path d="M88 58 h64 M94 42 h52 M94 74 h52" stroke="${c}" stroke-width="3"/>`,
  bag: c => `<circle cx="120" cy="58" r="50" fill="var(--th-soft2)"/><path d="M100 44 v-8 h24 v8" stroke="#101418" stroke-width="4" fill="none"/><rect x="80" y="44" width="64" height="44" rx="8" fill="${c}"/><rect x="80" y="60" width="64" height="5" fill="#101418"/><circle cx="156" cy="40" r="16" fill="#fff" stroke="#101418" stroke-width="3"/><path d="M156 32 v8 l6 4" stroke="#101418" stroke-width="3" fill="none" stroke-linecap="round"/>`,
};

// 학부(과) id → [대표색, 그림, 그림 이름]
const BY_UNIT = {
  hum_h: ['#7a4bd1', 'book', '펼친 책'], hum_art: ['#d6336c', 'palette', '팔레트'], soc: ['#0b8a6b', 'talk', '대화 말풍선'],
  des_f: ['#c2410c', 'hanger', '옷걸이와 드레스'], des_i: ['#e8590c', 'pen', '펜 도구 곡선'], des_b: ['#c2255c', 'mirror', '거울과 립스틱'],
  cse: ['#2457d6', 'code', '코드 창'], me: ['#0c7ea8', 'gear', '톱니바퀴와 전기'], ise: ['#5c7c0a', 'flow', '공정 흐름도'],
  cc_free: ['#f59f00', 'bulb', '아이디어 전구'], cc_lit: ['#9c36b5', 'quill', '깃펜과 영상'], cc_ai: ['#4c6ef5', 'nodes', '신경망 노드'],
  cc_sec: ['#2b8a3e', 'shield', '방패와 자물쇠'], cc_mob: ['#1098ad', 'car', '자동차'], cc_robot: ['#3b5bdb', 'robot', '로봇'],
};
// 단과대 그룹 테마 (외국인 유학생 · 성인학습자·계약학과)
const BY_COL = { glo: ['#e03131', 'globe', '지구본'], fp: ['#495057', 'bag', '서류가방과 시계'] };
const BASE = ['#101418', 'code', '한걸음'];

export function themeOf(unitId){
  const u = unitById(unitId);
  const [c, art, label] = BY_UNIT[unitId] || (u && BY_COL[u.col]) || BASE;
  return { c, art, label };
}
// 장식용 그림 (스크린리더는 건너뛰어요)
export function artSvg(unitId, cls = ''){
  const t = themeOf(unitId);
  return `<svg class="uart ${cls}" viewBox="0 0 240 110" aria-hidden="true" focusable="false">${ART[t.art](t.c)}</svg>`;
}
// 시작 화면 그림: 1~4학년 계단과 졸업 후 5년 깃발
export function stairsSvg(){
  const t = (x, y, s) => `<rect x="${x - 26}" y="${y - 16}" width="52" height="23" rx="11.5" fill="#fff"/><text x="${x}" y="${y}" text-anchor="middle" font-size="14" font-weight="700" fill="#101418">${s}</text>`;
  return `<svg class="stairs" viewBox="0 0 456 360" aria-hidden="true" focusable="false">
    <circle cx="300" cy="150" r="130" fill="var(--th-soft2)"/>
    <rect x="40" y="300" width="96" height="40" rx="6" fill="var(--line2)"/><rect x="120" y="252" width="96" height="88" rx="6" fill="var(--faint)"/>
    <rect x="200" y="204" width="96" height="136" rx="6" fill="var(--th)"/><rect x="280" y="156" width="96" height="184" rx="6" fill="#ffd84a"/>
    ${t(88, 328, '1학년')}${t(168, 280, '2학년')}${t(248, 234, '3학년')}${t(328, 186, '4학년')}
    <path d="M376 156 v-92" stroke="var(--text)" stroke-width="4"/><path d="M376 64 h52 l-12 14 l12 14 h-52z" fill="var(--text)"/>
    <text x="398" y="83" text-anchor="middle" font-size="11" font-weight="900" fill="var(--bg)">+5년</text>
    <g transform="translate(0,-26)"><circle cx="232" cy="150" r="13" fill="var(--text)"/><path d="M222 166 h20 l4 38 h-28z" fill="var(--text)"/>
    <path d="M226 204 l-8 22 M238 204 l14 -6" stroke="var(--text)" stroke-width="6" stroke-linecap="round"/><path d="M240 176 l18 -10" stroke="var(--text)" stroke-width="5" stroke-linecap="round"/>
    <rect x="208" y="170" width="14" height="22" rx="4" fill="#ffd84a"/></g>
  </svg>`;
}
// 학부 바꾸면 앱 전체 대표색이 바뀌어요
export function applyUnitTheme(unitId){
  const t = themeOf(unitId), r = document.documentElement;
  r.style.setProperty('--th', t.c);
  r.dataset.unit = unitId || '';
}
