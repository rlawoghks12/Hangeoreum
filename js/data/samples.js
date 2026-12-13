// 예시 "성공 로드맵" (졸업동문 · 재학생 · 전공추천형)
// ⚠ 모두 시연용 가상 데이터예요. 실제 서비스에서는 관리자 대시보드에서 업로드한 로드맵으로 바뀌어요.
import { autoFill, freeItem, SEMS } from '../planner.js';

const GR = ['A+', 'A+', 'A0', 'A0', 'A0', 'B+', 'B+', 'B0'];
function seeded(seed){ let x = seed; return () => (x = (x * 9301 + 49297) % 233280) / 233280; }

const META = [
  {id:'s1', type:'졸업동문', career:'소프트웨어 엔지니어', org:'IT 서비스 기업 재직', t1:'cse:web', t2:'cse:data', views:412, imports:58, gpa:3.9,
   keywords:['웹','백엔드','데이터'], extra:[[3,'system','Micro Degree'],[5,'outside','산학인턴'],[6,'outside','자격증 취득 (정보처리기사)']],
   after5:['웹 서비스 백엔드 개발자로 입사','클라우드 자격증 취득','사내 데이터 플랫폼 프로젝트 참여','팀 리드 역할 도전','대학원(야간) 진학 검토']},
  {id:'s2', type:'졸업동문', career:'VMD 디자이너', org:'뷰티 브랜드 재직', t1:'des_i:i6', t2:'des_i:i5', views:301, imports:41, gpa:4.0,
   keywords:['VMD','전시','공간'], extra:[[3,'outside','외부 공모전'],[5,'system','내가그린학기'],[6,'outside','산학인턴']],
   after5:['브랜드 매장 VMD 디자이너 입사','팝업스토어 기획 참여','공간디자인 자격증 취득','시즌 캠페인 VMD 리드','브랜드 경험 디자인으로 확장']},
  {id:'s3', type:'재학생', career:'SAP 컨설턴트', org:'트랙홍보대사', t1:'ise:n1', t2:'ise:n2', views:188, imports:22, gpa:3.8,
   keywords:['ERP','데이터','컨설팅'], extra:[[2,'outside','공인외국어시험'],[4,'system','Micro Degree']],
   after5:['ERP 컨설팅 기업 입사','SAP 모듈 자격 취득','제조 고객사 프로젝트 수행','PM 역할 수행','해외 프로젝트 도전']},
  {id:'s4', type:'전공추천형', career:'사회·환경정책 전문가', org:'법&정책 트랙 추천', t1:'soc:s6', t2:'soc:s5', views:256, imports:37, gpa:null,
   keywords:['정책','행정','공공'], extra:[[3,'outside','대외활동·서포터즈'],[5,'system','현장실습학기']],
   after5:['공공기관·연구소 입사 준비','정책 관련 대학원 진학','행정직 공무원 시험','정책 연구 보조','정책 전문가로 성장']},
  {id:'s5', type:'재학생', career:'공연기획자', org:'우수비교과 수상자', t1:'cc_lit', t2:'hum_h:h1', views:143, imports:15, gpa:3.7,
   keywords:['공연','기획','콘텐츠'], extra:[[2,'outside','동아리 활동'],[4,'outside','외부 공모전']],
   after5:['공연기획사 입사','축제·페스티벌 기획 참여','문화예술 기획 자격 취득','해외 공연 교류 기획','독립 기획자로 활동']},
  {id:'s6', type:'졸업동문', career:'앱 개발자', org:'스타트업 재직', t1:'cse:mobile', t2:'des_i:i4', views:233, imports:29, gpa:3.6,
   keywords:['앱','UX','스타트업'], extra:[[4,'outside','외부 공모전'],[5,'outside','산학인턴']],
   after5:['모바일 앱 개발자 입사','사이드 프로젝트 앱 출시','UX 리서치 역량 강화','시니어 개발자 성장','창업 도전']},
  {id:'s7', type:'전공추천형', career:'AI 엔지니어', org:'AI응용학과 추천', t1:'cc_ai', t2:'cse:data', views:274, imports:44, gpa:null,
   keywords:['AI','머신러닝','데이터'], extra:[[3,'system','AI전문과정'],[5,'outside','산학인턴']],
   after5:['AI 엔지니어 입사 또는 대학원 진학','모델 서빙 경험 쌓기','논문·대회 참여','AI 서비스 기획 참여','전문 분야 확립']},
  {id:'s8', type:'졸업동문', career:'패션 MD', org:'패션 기업 재직', t1:'des_f:f1', t2:'soc:s9', views:167, imports:19, gpa:3.8,
   keywords:['패션','MD','마케팅'], extra:[[3,'outside','대외활동·서포터즈'],[6,'outside','산학인턴']],
   after5:['패션 기업 MD 입사','브랜드 단독 바잉 담당','데이터 기반 상품 기획','해외 소싱 담당','브랜드 매니저로 성장']},
  {id:'s9', type:'재학생', career:'금융 데이터 분석가', org:'데이터 분석 동아리', t1:'soc:s4', t2:'soc:s10', views:121, imports:11, gpa:3.9,
   keywords:['금융','데이터','투자'], extra:[[2,'outside','자격증 취득 (ADsP)'],[4,'outside','외부 공모전']],
   after5:['금융권 데이터 직무 입사','투자 자격증 취득','리스크 모델링 업무','대학원(금융공학) 검토','데이터 리드']},
  {id:'s10', type:'졸업동문', career:'보안 엔지니어', org:'보안 기업 재직', t1:'cc_sec', t2:'cse:web', views:205, imports:26, gpa:3.7,
   keywords:['보안','해킹','웹'], extra:[[3,'outside','외부 공모전 (해킹대회)'],[5,'outside','자격증 취득 (정보보안기사)']],
   after5:['보안 관제·컨설팅 입사','보안 자격증 추가 취득','모의해킹 업무','클라우드 보안 전문화','보안 리드']},
  {id:'s11', type:'재학생', career:'영상 디자이너', org:'트랙홍보대사', t1:'des_i:i1', t2:'des_i:i3', views:98, imports:8, gpa:3.6,
   keywords:['영상','모션그래픽','미디어'], extra:[[3,'outside','외부 공모전'],[4,'system','내가그린학기']],
   after5:['영상 제작사 입사','모션그래픽 포트폴리오 확장','브랜드 필름 연출','프리랜서 병행','스튜디오 창업']},
  {id:'s12', type:'전공추천형', career:'반도체 엔지니어', org:'전자·시스템반도체 추천', t1:'me:e1', t2:'me:e2', views:189, imports:24, gpa:null,
   keywords:['반도체','회로','전자'], extra:[[4,'outside','산학인턴'],[5,'outside','자격증 취득 (전자기사)']],
   after5:['반도체 기업 공정·설계 직무 입사','사내 교육 이수','공정 개선 프로젝트','대학원 진학 검토','설계 전문가로 성장']},
];

// 로드맵 본문은 예시 자동 배치 + 이력 반영으로 만들어요.
export function buildSamples(yr = 2026){
  return META.map((m, n) => {
    let k = 0; const uid = () => `${m.id}-${++k}`;
    const cur = m.type === '졸업동문' ? SEMS : m.type === '재학생' ? 4 + (n % 3) : 0;
    const sems = autoFill({t1:m.t1, t2:m.t2, yr, cur, uid});
    const rnd = seeded(n + 7);
    sems.forEach((s, i) => s.items.forEach(x => { if(x.row === 'course' && x.status === 'done') x.grade = GR[Math.floor(rnd() * GR.length)]; }));
    m.extra.forEach(([i, row, name]) => sems[i].items.push(freeItem(row, name, uid(), i < cur ? 'done' : 'plan')));
    return {
      id:m.id, sample:true, type:m.type, career:m.career, org:m.org, keywords:m.keywords, gpa:m.gpa,
      views:m.views, imports:m.imports,
      roadmap:{title:`${m.career} 로드맵`, career:m.career, t1:m.t1, t2:m.t2, sems, after5:m.after5.slice()},
    };
  });
}
