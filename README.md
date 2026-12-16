# 이음진학 v3 — 정적 사이트 + 선택형 Supabase 회원 기능

## 파일 구성 (7개)
- `index.html` — 전체 화면·계산기·분석·코치·회원 UI
- `calc.js` — 2027학년도 17개 시·도 계산 엔진 원본
- `supabase-config.js` — Supabase URL 및 공개 anon/publishable key 설정
- `app-backend.js` — 이메일 인증, 아이디 로그인, 클라우드 저장/불러오기
- `supabase-schema.sql` — profiles, username RPC, student_data 및 RLS
- `privacy.html` — 개인정보 안내
- `README.md` — 설치 안내

## GitHub 업로드 순서
1. ZIP을 압축 해제합니다.
2. 저장소 `naegao14-sudo/ieum-jinhak`의 최상위(root)에서 `Add file → Upload files`를 선택합니다.
3. 위 7개 파일을 업로드하고 기존 동명 파일은 새 파일로 교체합니다.
4. `Commit changes`를 누릅니다.
5. `Settings → Pages → Build and deployment`에서 `Deploy from a branch`, `main`, `/(root)`를 선택하고 저장합니다.
6. 배포 주소는 `https://naegao14-sudo.github.io/ieum-jinhak/`입니다.

## Supabase 회원 기능 설정
1. Supabase 프로젝트 SQL Editor에서 `supabase-schema.sql` 전체를 실행합니다. (표 생성·RLS 정책·함수·API 역할 grant까지 포함)
2. `supabase-config.js`의 URL은 `https://wfibemdgfeefpcozifqs.supabase.co`로 설정되어 있습니다. `IEUM_SUPABASE_ANON_KEY`에 프로젝트의 공개용 anon 또는 publishable key를 입력합니다.
3. `service_role` 또는 secret key는 절대 브라우저 파일에 넣지 마세요.
4. Supabase Authentication의 Email provider에서 이메일 인증을 켜고, URL Configuration의 Site URL 및 Redirect URLs에 `https://naegao14-sudo.github.io/ieum-jinhak/`를 등록합니다.
5. 회원가입 시 영문 소문자·숫자·밑줄 아이디, Gmail, 비밀번호를 입력하고 아이디 중복 확인 후 인증 메일을 받습니다. 이메일 인증 링크로 돌아온 뒤 아이디와 비밀번호로 로그인합니다.
6. 로그인 후 회원 탭에서 현재 입력 데이터를 클라우드에 저장하거나 불러올 수 있습니다. RLS는 `student_data.user_id = auth.uid()`로 본인 행만 허용합니다.

### 보안 주의
아이디 로그인 구현을 위해 `ieum_email_for_username` RPC가 아이디에 해당하는 이메일을 반환합니다. 공개 서비스에서는 아이디 열거·이메일 노출 위험이 있으므로 CAPTCHA, 요청 제한, Supabase Auth 보안 설정을 적용하고 별도 보안 검토를 해야 합니다. anon/publishable key는 공개 가능하지만 RLS를 반드시 유지하세요.

## v3 수정 내용
- `restoreGoip()` 구현: `ieum_goip_v1`의 지역, 부산 옵션, 중첩 입력값을 복원하고 저장된 값이 있으면 재계산합니다.
- 내신 분석 저장 rows에 수행·중간·기말 비율과 수행·중간 점수를 포함해 코치 계산에 사용합니다.
- 충남 group 모드에 석차백분율 입력 및 엔진의 `result.naesin` 표시를 추가했습니다.
- 목표 역산은 남은 반영 학기에서 Σa, Σ(r×100), Σ(aa×5)를 반영하고 원점수 만점 가정을 명시합니다. 부산은 선택된 자유학기 옵션별 결과를 비교합니다.
- 봉사 만점 기준은 배열형·학년별 객체형 시간표를 모두 읽으며, `vol.add` 최대 가산점을 안내합니다.
- `ieum_report_v1`, `ieum_goip_v1`은 브라우저 localStorage에 자동 저장하고 진학 달력 `ieum_events`는 유지합니다.

## 작동 범위와 주의
정적 페이지 자체에는 서버가 없습니다. 인증과 계정 클라우드 저장에만 Supabase를 사용합니다. 결제, 전화번호 인증, 소셜 로그인, AI 연결, 공개 게시판, 대학별 권장과목 DB는 제공하지 않습니다. 모든 계산은 참고용이며 실제 산출은 해당 교육청의 공식 계획과 학교생활기록부가 우선합니다. 목표 시뮬레이터는 원점수 만점 가정이며 합격·불합격이나 커트라인을 판정하지 않습니다.
