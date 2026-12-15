# [e-Advisor] 한걸음

한성대 신입생을 위한 전공·진로 로드맵 웹앱 · 팀 영원환
(HSU 진로로드맵 e-Advisor 웹앱 개발 공모전 출품작)

## 폴더 구성

```
index.html                     웹앱 화면 (HTML/CSS/JS 한 파일)
netlify/functions/analyze.mjs  상세 분석용 AI 서버 함수 (API 키를 숨겨 줌)
netlify.toml                   Netlify 배포 설정
```

## 주요 기능 (공모전 1순위: 진로로드맵 구축 및 관리)

- **계획수립**: 1~4학년 8학기 × 교과·비교과(포인트)·학사제도·교외활동 로드맵, 1·2트랙, 졸업 후 5년 계획, 드래그로 학기 이동, 학기당 학점·선수과목·졸업요건 점검
- **한눈에 보기(표)**: OT 예시처럼 영역 × 학기 + 졸업 후 5년을 한 표로 보여 줘요
- **계획공유**: 트랙 조합별로 로드맵 최대 5개 → 대표 로드맵 지정, 복제해서 비교, 로드맵 파일 내보내기·가져오기
- **계획실행 (이번 학기)**: 과목 이수 체크·최종 학점, 활동 상태(계획/신청/이수), 학기 목표, 달성률 게이지, 학기별 평점
- **결과확인 (포트폴리오)**: 대표 로드맵 + 이수 내역 + 활동 실적 + 5년 계획을 인포그래픽으로 정리, PDF 저장(인쇄)

## 동작 방식

- 간편 분석, 트랙 추천, 로드맵, 졸업요건 확인은 모두 브라우저 안에서 계산해요.
- 상세 분석만 서버 함수 `/api/analyze`를 거쳐 Claude API를 불러요.
  - 브라우저에는 API 키가 절대 들어가지 않아요. 키는 Netlify 환경변수에만 저장해요.
  - 서버 함수는 정해진 형식(학생 글 5칸, 추천 후보 목록)만 받아서 프롬프트를 직접 만들어요. 다른 용도로 키를 쓸 수 없게 막아 둔 거예요.
  - AI 호출이 실패하면 화면은 자동으로 키워드 분석으로 바뀌어요.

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

## 로컬에서 테스트하기

```
npm install -g netlify-cli
netlify dev          # http://localhost:8888 에서 서버 함수까지 같이 실행돼요
```

로컬에서는 프로젝트 폴더에 `.env` 파일을 만들고 `ANTHROPIC_API_KEY=키`를 적어 두면 돼요. `.env`는 GitHub에 올리지 않도록 `.gitignore`에 꼭 추가하세요.

## 데이터 출처

학부·학과·트랙 구성과 2027학년도 개편 내용은 한성대 공식 홈페이지(2026년 11월 확인)를 반영했어요.
- 2027 학사구조 개편 안내: https://www.hansung.ac.kr/hansung/7573/subview.do
- 대학전체 학부·트랙 목록: https://www.hansung.ac.kr/hansung/6081/subview.do

과목명과 졸업요건 숫자는 아직 예시예요. 실제 교육과정으로 바꿔 넣어야 해요.
