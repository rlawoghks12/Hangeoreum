# [e-Advisor] 한걸음

한성대 신입생을 위한 전공·진로 로드맵 웹앱 · 팀 영원환
(HSU 진로로드맵 e-Advisor 웹앱 개발 공모전 출품작)

## 기능 (학생성공·전공설계센터 OT 요청사항 우선순위 기준)

| 순위 | 기능 | 화면 |
|---|---|---|
| 1순위 ① 계획수립 | 1~4학년 8학기 × 교과·비교과·학사제도·교외활동 보드, 드래그&드롭·체크박스, 개설학기·수강상한 필터링, 졸업 후 5년 계획, 복수 로드맵·대표 설정 | 진로로드맵 |
| 1순위 ② 계획공유 | 성공 로드맵·진로 멘토 리스트(탭·검색·조회수), 가져오기, 익명 공개 | 로드맵 탐색 |
| 1순위 ③ 계획실행 | 학기 중 모니터링 대시보드: 신청 학점, 1·2트랙·교양 이수율, 비교과 pt, 학기 목표, 달성률 게이지, 할 일, 멘토 비교 | 대시보드 |
| 1순위 ④ 결과확인 | 대표 로드맵 + 이수내역 상담 리포트, 인포그래픽 포트폴리오, 인쇄·PDF 저장 | 리포트 |
| 2순위 | 간편 분석·상세 분석(AI)·흥미유형(RIASEC)·이수 성적 기반 학과·트랙 추천, 1·2트랙 조합 추천과 비교 | 전공·트랙 추천 |
| 3순위 | 로드맵 데이터·사용 기록 분석, 추천 로드맵 업로드, 데이터 추출, 학사 일정 연동 계획 | 관리자 |

## 간편 모드 / 상세 모드

- **간편 모드(기본)**: 메뉴 4개(홈·내 로드맵·선배 로드맵·리포트), 3단계 시작하기(소속 → 관심사 3개 → 추천 1·2트랙 조합), 이번 학기 할 일 중심 홈, 한 학년씩 보는 로드맵
- **상세 모드**: 위 표의 모든 기능 (8학기 전체 표, 드래그&드롭 카탈로그, 게이지 대시보드, 상세 추천, 관리자)
- 오른쪽 위 `간편 | 상세` 버튼으로 언제든 바꿀 수 있고, 데이터는 두 모드가 함께 써요.

## 폴더 구성

```
index.html                     화면 틀
css/style.css                  스타일
js/app.js                      라우터 · 이벤트 연결
js/store.js                    저장 계층 (지금은 localStorage → 배포 때 DB로 교체할 지점)
js/planner.js                  로드맵 자동 배치 · 학기 계산
js/metrics.js                  졸업요건 · 달성률 계산
js/analysis.js                 추천 분석 (간편 / 상세 AI / 흥미유형)
js/ui.js                       공통 UI 도구
js/data/units.js               한성대 단과대학·학부·학과·트랙 (2027 개편 반영)
js/data/catalog.js             교과목·비교과·학사제도·교외활동·졸업요건 (⚠ 예시 데이터)
js/data/samples.js             예시 성공 로드맵 (⚠ 시연용 가상 데이터)
js/views/*.js                  화면별 코드 (home, roadmap, explore, report, recommend, admin, profile, start=간편 시작하기)
netlify/functions/analyze.mjs  상세 분석용 AI 서버 함수 (API 키를 숨겨 줌)
netlify.toml                   Netlify 배포 설정
```

데이터를 바꿀 때는 `js/data/` 폴더만 고치면 돼요. 화면 코드는 건드리지 않아도 돼요.

## 동작 방식

- 로드맵·대시보드·추천(간편 분석)·리포트는 모두 브라우저 안에서 계산해요.
- 상세 분석만 서버 함수 `/api/analyze`를 거쳐 Claude API를 불러요. 키는 Netlify 환경변수에만 저장하고, 실패하면 키워드 분석으로 바뀌어요.
- 지금은 데이터가 각자 브라우저에만 저장돼요. 로드맵 공유·관리자 집계를 학생 전체로 넓히려면 `js/store.js`를 DB와 연결해야 해요. (Issue #3)

## 로컬에서 실행하기

ES 모듈을 쓰기 때문에 파일을 더블클릭해서 열면 동작하지 않아요. 간단한 서버로 열어 주세요.

```
python -m http.server 8000      # http://localhost:8000
# 또는 AI 서버 함수까지: netlify dev
```

## 배포 방법 (Netlify)

> GitHub Pages나 Netlify Drop(끌어다 놓기)은 서버 함수를 실행하지 못해요. 꼭 아래처럼 GitHub 저장소를 연결해서 배포해 주세요.

1. **Claude API 키 발급**
   Claude Console(console.anthropic.com)에 가입하고 결제 수단(크레딧)을 등록한 뒤 API 키를 만들어요.
   Console의 사용 한도(spend limit)를 낮게 걸어 두면 요금이 예상보다 많이 나오는 걸 막을 수 있어요.
2. **GitHub에 올리기**
   이 폴더 전체를 GitHub 저장소에 올려요. API 키는 절대 코드나 저장소에 넣지 마세요.
3. **Netlify 연결**
   Netlify 가입 → Add new site → Import an existing project → GitHub 저장소 선택.
   빌드 명령은 비워 두고, 배포 폴더는 `netlify.toml`에 적힌 대로 자동 설정돼요.
4. **환경변수 등록**
   Site configuration → Environment variables에 추가해요.
   - `ANTHROPIC_API_KEY` = 발급받은 키
   - (선택) `ANTHROPIC_MODEL` = 쓸 모델 이름. 비워 두면 `claude-haiku-5-5`를 써요.
5. **다시 배포**
   환경변수를 넣은 뒤 Deploys → Trigger deploy를 한 번 눌러요.
6. **확인**
   배포된 주소에서 상세 분석을 해 보고, AI 코멘트 옆에 "AI가 글을 읽고 작성"이라고 나오면 성공이에요.
   "서버에 AI API 키가 설정되지 않아…"라고 나오면 4~5번을 다시 확인하세요.

## 데이터 출처

학부·학과·트랙 구성과 2027학년도 개편 내용은 한성대 공식 홈페이지(2026년 11월 확인)를 반영했어요.
- 2027 학사구조 개편 안내: https://www.hansung.ac.kr/hansung/7573/subview.do
- 대학전체 학부·트랙 목록: https://www.hansung.ac.kr/hansung/6081/subview.do

과목명과 졸업요건 숫자는 아직 예시예요. 실제 교육과정으로 바꿔 넣어야 해요.
