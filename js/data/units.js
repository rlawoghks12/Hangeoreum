// 한성대학교 학사구조 데이터 (단과대학·학부·학과·트랙)
// 출처: 한성대 홈페이지 '대학전체'(hansung/6081), '2027 학사구조 개편'(hansung/7573),
//      2027학년도 정시모집요강, 미래플러스대학 학과 안내 (2026년 11월 확인)
// 학과 개편·트랙 변경이 생기면 이 파일만 고치면 돼요.
// tags는 추천 계산용으로 팀이 분류한 값이에요.

export const YEARS = [2026, 2027];
export const COL = {
  hum:{2026:'크리에이티브인문예술대학',2027:'크리에이티브인문예술대학'},
  soc:{2026:'미래융합사회과학대학',2027:'미래융합사회과학대학'},
  des:{2026:'디자인대학',2027:'AI디자인대학'},
  it:{2026:'IT공과대학',2027:'IT공과대학'},
  cc:{2026:'창의융합대학',2027:'AI융합대학'},
  glo:{2026:'글로벌인재대학',2027:'글로벌인재대학'},
  fp:{2026:'미래플러스대학',2027:'미래플러스대학'},
};
export const COL_ORDER = ['hum','soc','des','it','cc','glo','fp'];
export const POOL_COLS = ['hum','soc','des','it','cc'];
export const T = (id, name, tags, o) => Object.assign({id, name, tags}, o || {});
export const FP_CHG = '2027학년도부터 미래플러스대학이 학과제에서 AI디지털융합인재학부(4개 트랙) 체제로 바뀌어요. 2027학년도 신입생은 새 학부로 들어와요.';
export const ME_MERGE = '2027학년도부터 신설되는 AI기계로봇공학과로 통합·계승돼요. 재학생의 트랙 선택 가능 여부는 학부에 확인하세요.';

export const UNITS = [
  {id:'hum_h', col:'hum', kind:'학부', name:'크리에이티브인문학부', tracks:[
    T('h1','영미문화콘텐츠',['lang','content','media']), T('h2','영미언어정보',['lang','data','content']),
    T('h3','한국어교육',['edu','lang','content']), T('h4','역사문화큐레이션',['history','content','edu']),
    T('h5','역사콘텐츠',['history','content','media']), T('h6','지식정보문화',['data','content','history']),
    T('h7','디지털인문정보학',['data','programming','content'])]},
  {id:'hum_art', col:'hum', kind:'학부', name:'예술학부', word:'전공', noPool:true,
    note:'실기전형으로 전공별 모집하는 학부라, 전공 간 이동 조건은 학부에 꼭 확인하세요.', tracks:[
    T('a1','동양화',['art','history']), T('a2','서양화',['art','design']), T('a3','한국무용',['dance','history']),
    T('a4','현대무용',['dance','media']), T('a5','발레',['dance'])]},
  {id:'soc', col:'soc', kind:'학부', name:'사회과학부', tracks:[
    T('s1','국제무역',['biz','lang','econ']), T('s2','글로벌비즈니스',['biz','lang','startup']),
    T('s3','기업·경제분석',['econ','data','biz']), T('s4','경제금융투자',['econ','math','data']),
    T('s5','공공행정',['law','urban']), T('s6','법&정책',['law','content']), T('s7','부동산',['urban','econ','law']),
    T('s8','스마트도시·교통계획',['urban','mobility','data']), T('s9','기업경영',['biz','startup','econ']),
    T('s10','비즈니스애널리틱스',['data','biz','programming']), T('s11','회계·재무경영',['econ','biz','math'])]},
  {id:'des_f', col:'des', kind:'학부', name:{2026:'글로벌패션산업학부',2027:'AI패션학부'},
    change:'2027학년도부터 AI패션학부로 개편돼요.', tracks:[
    T('f1','패션마케팅',['fashion','biz','media']), T('f2','패션디자인',['fashion','art','design']),
    T('f3','패션크리에이티브디렉션',['fashion','media','content'])]},
  {id:'des_i', col:'des', kind:'학부', name:{2026:'ICT디자인학부',2027:'AI융합디자인학부'},
    change:'2027학년도부터 AI융합디자인학부로 개편돼요. ICT디자인학부(야) 모집은 2027학년도부터 폐지돼요.', tracks:[
    T('i1','미디어디자인',['design','media','web']), T('i2','시각디자인',['design','art']),
    T('i3','영상·애니메이션디자인',['media','graphics','art']), T('i4','UX/UI디자인',['design','web','mobile']),
    T('i5','인테리어디자인',['space','design']), T('i6','VMD·전시디자인',['space','fashion','design']),
    T('i7','게임그래픽디자인',['graphics','design','art'],{note:'야간에 개설되던 트랙이에요. 2027학년도부터 야간 모집이 폐지되니 운영 방식을 확인하세요.'})]},
  {id:'des_b', col:'des', kind:'학과', name:{2026:'뷰티디자인매니지먼트학과',2027:'AI뷰티디자인학과'},
    tags:['beauty','biz','design'], change:'2027학년도부터 AI뷰티디자인학과로 개편돼요.', tracks:[]},
  {id:'cse', col:'it', kind:'학부', name:'컴퓨터공학부', detailed:true,
    change:'IT공과대학(야) 모집은 2027학년도부터 폐지돼요.', tracks:[
    T('mobile','모바일소프트웨어',['mobile','programming','design']),
    T('data','빅데이터',['data','ai','math']),
    T('vr',{2026:'디지털콘텐츠·가상현실',2027:'지능형실감미디어공학'},['xr','graphics','ai'],
      {note:'2027년 11월 트랙 선택부터 지능형실감미디어공학트랙으로 이름이 바뀌어요.'}),
    T('web','웹공학',['web','programming','security'])]},
  {id:'me', col:'it', kind:'학부', name:{2026:'기계전자공학부',2027:'전기전자공학부'},
    change:'2027학년도부터 전기전자공학부로 개편돼요. 기계 계열 두 트랙은 AI기계로봇공학과로 통합·계승돼요.', tracks:[
    T('e1','전자',['elec','programming','math']), T('e2','시스템반도체',['elec','math']),
    T('e3','기계시스템디자인',['mech','design','math'],{y:[2026],note:ME_MERGE}),
    T('e4','AI로봇융합',['mech','ai','elec'],{y:[2026],note:ME_MERGE})]},
  {id:'ise', col:'it', kind:'학부', name:'산업시스템공학부', tracks:[
    T('n1','산업공학',['industrial','data','biz']), T('n2','응용산업데이터공학',['data','industrial','ai'])]},
  {id:'cc_free', col:'cc', kind:'자율전공', name:'상상력인재학부',
    note:'2학년 진학 때 단과대학·학부·트랙을 자유롭게 고르는 자율전공학부예요. 그래서 학교 전체 트랙 중에서 추천해 드려요.', tracks:[]},
  {id:'cc_lit', col:'cc', kind:'학과', name:'문학문화콘텐츠학과', tags:['content','media','history'],
    change:'2027학년도부터 AI융합대학 AI융합학부 소속이 돼요. 문학문화콘텐츠학과(야) 모집은 2027학년도부터 폐지돼요.', tracks:[]},
  {id:'cc_ai', col:'cc', kind:'학과', name:'AI응용학과', tags:['ai','programming','data'],
    change:'2027학년도부터 AI융합대학 AI학부 소속이 돼요. AI응용학과(야) 모집은 2027학년도부터 폐지돼요.', tracks:[]},
  {id:'cc_sec', col:'cc', kind:'학과', name:'융합보안학과', tags:['security','programming','web'],
    change:'2027학년도부터 AI융합대학 AI학부 소속이 돼요.', tracks:[]},
  {id:'cc_mob', col:'cc', kind:'학과', name:'미래모빌리티학과', tags:['mobility','mech','elec'],
    change:'2027학년도부터 AI융합대학 AI융합학부 소속이 돼요.', tracks:[]},
  {id:'cc_robot', col:'cc', kind:'학과', name:'AI기계로봇공학과', tags:['mech','ai','elec'], y:[2027], isNew:true,
    change:'2027학년도에 신설되는 AI융합학부 소속 학과예요. 기계시스템디자인트랙과 AI로봇융합트랙을 통합·계승해요.', tracks:[]},

  {id:'g_kor', col:'glo', kind:'학과', aud:'외국인 유학생', name:'한국언어문화교육학과', tags:['edu','lang','content'], tracks:[]},
  {id:'g_biz', col:'glo', kind:'학과', aud:'외국인 유학생', name:'글로벌K비즈니스학과', tags:['biz','lang','startup'], tracks:[]},
  {id:'g_ent', col:'glo', kind:'학과', aud:'외국인 유학생', name:{2026:'영상엔터테인먼트학과',2027:'K-영상콘텐츠학과'}, tags:['media','content'],
    change:'2027학년도부터 K-영상콘텐츠학과로 이름이 바뀌어요.', tracks:[]},
  {id:'g_fb', col:'glo', kind:'학과', aud:'외국인 유학생', name:'패션뷰티크리에이션학과', tags:['fashion','beauty','media'], tracks:[]},
  {id:'g_sw', col:'glo', kind:'학과', aud:'외국인 유학생', name:'SW융합학과', tags:['programming','web','ai'], tracks:[]},
  {id:'g_ven', col:'glo', kind:'학과', aud:'외국인 유학생', name:'글로벌벤처창업학과', tags:['startup','biz'], tracks:[]},
  {id:'g_pol', col:'glo', kind:'학과', aud:'외국인 유학생', name:'글로벌정책학과', tags:['law','lang','econ'], y:[2027], isNew:true,
    change:'2027학년도에 신설되는 학과예요.', tracks:[]},

  {id:'fp_adm', col:'fp', kind:'학과', aud:'성인학습자·재직자', name:'융합행정학과', tags:['law','data'], y:[2026], change:FP_CHG, tracks:[]},
  {id:'fp_hotel', col:'fp', kind:'학과', aud:'성인학습자·재직자', name:'호텔외식경영학과', tags:['biz','startup'], y:[2026], change:FP_CHG, tracks:[]},
  {id:'fp_beauty', col:'fp', kind:'학과', aud:'성인학습자·재직자', name:'뷰티디자인학과', tags:['beauty','design'], y:[2026], change:FP_CHG, tracks:[]},
  {id:'fp_cons', col:'fp', kind:'학과', aud:'성인학습자·재직자', name:'비즈니스컨설팅학과', tags:['biz','startup','data'], y:[2026], change:FP_CHG, tracks:[]},
  {id:'fp_ict', col:'fp', kind:'학과', aud:'성인학습자·재직자', name:'ICT융합디자인학과', tags:['design','media','web'], y:[2026], change:FP_CHG, tracks:[]},
  {id:'fp_aisw', col:'fp', kind:'학과', aud:'성인학습자·재직자', name:'AI·소프트웨어학과', tags:['ai','programming','web'], y:[2026], change:FP_CHG, tracks:[]},
  {id:'fp_new', col:'fp', kind:'학부', aud:'성인학습자·재직자', name:'AI디지털융합인재학부', y:[2027], isNew:true,
    change:'2027학년도에 미래플러스대학 학과들을 개편해 만든 학부예요.', tracks:[
    T('p1','AX디자인',['design','ai','media']), T('p2','AI법행정융합',['law','ai','data']),
    T('p3','AI경영컨설팅',['biz','ai','startup']), T('p4','AI디지털융합',['ai','programming','data'])]},
  {id:'fp_c1', col:'fp', kind:'학과', aud:'계약학과', name:'뷰티매니지먼트학과', tags:['beauty','biz'], tracks:[]},
  {id:'fp_c2', col:'fp', kind:'학과', aud:'계약학과', name:'디지털콘텐츠디자인학과', tags:['media','design','graphics'], tracks:[]},
  {id:'fp_c3', col:'fp', kind:'학과', aud:'계약학과', name:'인테리어디자인학과', tags:['space','design'], tracks:[]},
  {id:'fp_c4', col:'fp', kind:'학과', aud:'계약학과', name:'스마트제조혁신컨설팅학과', tags:['industrial','data'], y:[2026],
    change:'2027학년도 미래플러스대학 학과 안내에는 빠져 있어요. 운영 여부를 학과에 확인하세요.', tracks:[]},
];
export const EXTRA_POOL = [{key:'cc_startup', name:'창업트랙', unitLabel:{2026:'창의융합대학',2027:'AI융합대학'}, tags:['startup','biz']}];

export const CHANGES = [
  ['단과대학','창의융합대학','AI융합대학','개편'],
  ['단과대학','디자인대학','AI디자인대학','개편'],
  ['학부','글로벌패션산업학부','AI패션학부','개편'],
  ['학부','ICT디자인학부','AI융합디자인학부','개편'],
  ['학과','뷰티디자인매니지먼트학과','AI뷰티디자인학과','개편'],
  ['학부','기계전자공학부','전기전자공학부','개편'],
  ['학과','–','AI기계로봇공학과','신설 (기계시스템디자인·AI로봇융합트랙 통합·계승)'],
  ['학과','영상엔터테인먼트학과','K-영상콘텐츠학과','학과명 변경'],
  ['학과','–','글로벌정책학과','신설'],
  ['미래플러스대학','학과제','AI디지털융합인재학부 (4개 트랙)','학과제 → 학부·트랙제'],
  ['트랙','디지털콘텐츠·가상현실트랙','지능형실감미디어공학트랙','트랙명 변경 (2027년 11월 트랙 선택부터)'],
  ['소속','문학문화콘텐츠학과 · 미래모빌리티학과','AI융합대학 AI융합학부','소속 변경'],
  ['소속','AI응용학과 · 융합보안학과','AI융합대학 AI학부','소속 변경'],
  ['모집 폐지','ICT디자인학부(야) · IT공과대학(야) · AI응용학과(야) · 문학문화콘텐츠학과(야)','–','2027학년도 야간 모집 폐지'],
];

/* ===== 추천용 분류 ===== */
export const TAGS = {web:'웹',mobile:'모바일 앱',data:'데이터',ai:'인공지능',programming:'프로그래밍',security:'정보보안',graphics:'게임·그래픽',
  xr:'실감미디어(XR)',elec:'전자·반도체',mech:'기계·로봇',mobility:'모빌리티',industrial:'산업·생산 시스템',math:'수학적 사고',
  design:'시각·UX디자인',space:'공간디자인',media:'영상·미디어',fashion:'패션',beauty:'뷰티',art:'순수미술',dance:'무용·공연',
  content:'콘텐츠 기획',lang:'외국어·언어',history:'역사·문화',edu:'교육',biz:'경영·마케팅',econ:'경제·금융',law:'법·행정·정책',
  urban:'도시·부동산',startup:'창업'};
export const INTERESTS = [
  {g:'IT·공학', items:[['웹사이트 만들기',['web']],['앱 만들기',['mobile']],['데이터 분석',['data']],['인공지능',['ai']],['해킹·보안',['security']],
    ['게임·그래픽',['graphics']],['VR·AR',['xr']],['전자·반도체',['elec']],['기계·로봇',['mech']],['자동차·모빌리티',['mobility']],
    ['일하는 방식 효율화',['industrial']],['수학·논리 문제',['math']]]},
  {g:'디자인·예술', items:[['UX/UI·시각디자인',['design']],['인테리어·공간',['space']],['영상·애니메이션',['media']],['패션',['fashion']],
    ['뷰티·메이크업',['beauty']],['그림 그리기',['art']],['무용·공연',['dance']]]},
  {g:'인문·사회', items:[['글쓰기·콘텐츠 기획',['content']],['영어·외국어',['lang']],['역사·문화유산',['history']],['가르치기',['edu']],
    ['경영·마케팅',['biz']],['경제·투자',['econ']],['법·행정·정책',['law']],['도시·부동산',['urban']],['창업',['startup']]]},
];
export const INT_FLAT = INTERESTS.flatMap(g => g.items.map(([l,t]) => ({l, t})));
export const HS = [['국어',['content','history']],['영어',['lang']],['수학',['math','data']],['과학',['elec','mech','ai']],['사회',['law','econ','urban']],
  ['역사',['history']],['정보',['programming','web']],['미술',['design','art']],['음악·체육',['dance','media']]].map(([l,t]) => ({l, t}));
export const CAREERS = [
  {g:'IT·공학', items:[['웹 개발자',['web']],['앱 개발자',['mobile']],['데이터 분석가',['data']],['AI 엔지니어',['ai']],['보안 전문가',['security']],
    ['게임 개발자',['graphics']],['XR 콘텐츠 개발자',['xr']],['반도체·전자 엔지니어',['elec']],['로봇·기계 엔지니어',['mech']],['모빌리티 엔지니어',['mobility']]]},
  {g:'디자인·예술', items:[['UX/UI 디자이너',['design']],['공간·전시 디자이너',['space']],['영상 PD·크리에이터',['media']],['패션 디자이너·MD',['fashion']],
    ['뷰티 전문가',['beauty']],['작가·화가',['art']],['무용가',['dance']]]},
  {g:'인문·사회', items:[['콘텐츠 기획자',['content']],['통번역·해외영업',['lang']],['큐레이터·학예사',['history']],['한국어 교사',['edu']],
    ['마케터',['biz']],['금융·회계 전문가',['econ']],['공무원·공공기관',['law']],['도시계획가',['urban']],['창업가',['startup']]]},
  {g:'', items:[['아직 모르겠어요',[]]]},
];
export const CAR_FLAT = CAREERS.flatMap(g => g.items.map(([l,t]) => ({l, t})));


export const nm = (v, yr) => (v && typeof v === 'object') ? (v[yr] || null) : v;
export const avail = (o, yr) => !o.y || o.y.includes(+yr);
export const unitById = id => UNITS.find(u => u.id === id);
export const uname = (u, yr) => nm(u.name, yr) || nm(u.name, 2026) || nm(u.name, 2027);
export const word = u => u.word || '트랙';
export const tname = (u, t, yr) => `${nm(t.name, yr) || nm(t.name, 2026)}${word(u)}`;
export const renamed = v => v && typeof v === 'object' && v[2026] && v[2027] && v[2026] !== v[2027];

export function unitTags(u){ if(u.tags) return u.tags; const s = new Set(); u.tracks.forEach(t => t.tags.forEach(x => s.add(x))); return [...s]; }

/* 추천 후보: 같은 학부 트랙 / 학교 전체 풀 */
export function poolCands(yr){
  const out = [];
  UNITS.forEach(u => {
    if(!POOL_COLS.includes(u.col) || u.noPool || u.kind === '자율전공' || !avail(u, yr)) return;
    if(u.tracks.length) u.tracks.filter(t => avail(t, yr)).forEach(t => out.push({key:`${u.id}:${t.id}`, name:tname(u, t, yr), unit:u, track:t, tags:t.tags}));
    else out.push({key:u.id, name:uname(u, yr), unit:u, track:null, tags:u.tags});
  });
  EXTRA_POOL.forEach(e => out.push({key:e.key, name:e.name, unit:null, unitLabel:e.unitLabel[yr], track:null, tags:e.tags}));
  return out;
}
export function ownCands(u, yr){
  if(u.kind === '자율전공') return poolCands(yr);
  if(u.tracks.length) return u.tracks.filter(t => avail(t, yr)).map(t => ({key:`${u.id}:${t.id}`, name:tname(u, t, yr), unit:u, track:t, tags:t.tags}));
  return [{key:u.id, name:uname(u, yr), unit:u, track:null, tags:unitTags(u)}];
}
export function findCand(key, yr){
  const [uid, tid] = key.split(':'); const u = unitById(uid);
  if(!u){ const e = EXTRA_POOL.find(x => x.key === key); return e ? {key, name:e.name, unit:null, unitLabel:e.unitLabel[yr], track:null, tags:e.tags} : null; }
  if(tid){ const t = u.tracks.find(x => x.id === tid); return t ? {key, name:tname(u, t, yr), unit:u, track:t, tags:t.tags} : null; }
  return {key, name:uname(u, yr), unit:u, track:null, tags:unitTags(u)};
}
export const candUnitLabel = (c, yr) => c.unit ? `${COL[c.unit.col][yr]} · ${uname(c.unit, yr)}` : `${c.unitLabel} · 융합트랙`;


/* ----- 1·2트랙 선택용 전체 목록 ----- */
// 트랙이 있는 학부는 트랙 단위로, 트랙 없는 학과는 학과 단위로 고를 수 있어요.
export function selectableGroups(yr){
  return COL_ORDER.map(col => ({
    col, label: COL[col][yr],
    items: UNITS.filter(u => u.col === col && avail(u, yr) && u.kind !== '자율전공').flatMap(u =>
      u.tracks.length
        ? u.tracks.filter(t => avail(t, yr)).map(t => ({key:`${u.id}:${t.id}`, name:tname(u, t, yr), unit:u}))
        : [{key:u.id, name:uname(u, yr), unit:u}])
  })).filter(g => g.items.length).concat([{col:'extra', label:'융합트랙', items:EXTRA_POOL.map(e => ({key:e.key, name:e.name, unit:null}))}]);
}
export const keyName = (key, yr) => { const c = key && findCand(key, yr); return c ? c.name : '미정'; };
export const keyTags = (key, yr) => { const c = key && findCand(key, yr); return c ? c.tags : []; };

/* ===== 1·2트랙 규정 (전공트랙제도, 학교 홈페이지) =====
   1트랙은 소속 모집단위에서 골라야 하고(상상력인재학부는 자유), 2트랙은 자유예요.
   학과·예술학부 전공 소속은 같은 학과(전공)만 78학점 듣는 '단일전공'도 고를 수 있어요. 트랙은 서로 다른 두 개를 골라요. */
export function canSingle(key){
  if(!key) return false;
  const [uid, t] = key.split(':'), u = unitById(uid);
  return !!u && (u.id === 'hum_art' ? !!t : u.kind === '학과' && !u.tracks.length);
}
export const isSingle = (t1, t2) => !!t1 && t1 === t2 && canSingle(t1);
export const pairName = (t1, t2, yr) => isSingle(t1, t2) ? '단일전공 (같은 학과·전공)' : keyName(t2, yr);
export function firstAllowed(key, unitId){ return unitId === 'cc_free' || !unitById(unitId) || key.split(':')[0] === unitId; }
