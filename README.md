# 이음진학 사이트

## GitHub에 올리기
1. ZIP 압축을 풉니다.
2. `index.html`, `app-backend.js`, `supabase-config.js`, `supabase-schema.sql`, `README.md`를 저장소 최상위에 업로드합니다.
3. GitHub 저장소 Settings → Pages → Build and deployment에서 `Deploy from a branch`를 선택합니다.
4. Branch `main`, Folder `/(root)`를 선택하고 Save를 누릅니다.

## Supabase 로그인 설정
이 프로젝트의 Supabase 데이터베이스는 이미 준비된 프로젝트를 사용할 수 있습니다.
1. `supabase-config.js`를 열어 `IEUM_SUPABASE_ANON_KEY` 값에 Supabase Dashboard의 Publishable key(또는 legacy anon key)를 입력합니다.
2. 절대로 service_role 또는 secret key를 브라우저 파일에 넣지 마세요.
3. Supabase Authentication의 URL Configuration에서 Site URL과 Redirect URLs에 실제 GitHub Pages 주소를 추가합니다.
4. 이메일 회원가입 후 이메일 인증 설정에 따라 인증 메일을 확인합니다.

## 포함 기능
- 학과 탐색 예시
- 단순 내신 평균 연습 계산기 (공식 고입 산출식 아님)
- 브라우저에 저장되는 진학 달력
- 기본 진학 자료실 링크
- Supabase 이메일 회원가입/로그인/로그아웃 연결 코드

## 주의
- 학과 및 과목은 예시입니다. 학교별 교육과정과 최신 모집 요강은 공식 자료를 확인하세요.
- 달력 일정은 현재 브라우저에만 저장됩니다.
- 질문 게시판, 관리자 화면, 자동 데이터 동기화, AdSense는 아직 구현/연동되지 않았습니다.
- 실제 서비스 공개 전 개인정보 처리방침, 이용약관, 보안 및 모바일 테스트가 필요합니다.
