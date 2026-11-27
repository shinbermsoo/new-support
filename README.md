# 대한민국 AI 생활 해결센터 (Netlify)
## 배포
1. GitHub에 올리고 Netlify에서 연결 (또는 `netlify deploy --prod`)
2. 환경변수: `LAW_OC`(법제처 인증값), `DATA_GO_KR_KEY`(공공데이터포털), AI 키 불필요
## 구현 상태 (정직 보고)
구현됨(코드): 키 서버 은닉, 요청 제한(인스턴스 메모리), 입력 정제, 동일 출처 검사, CSP/HSTS 등 보안 헤더, innerHTML 미사용(XSS 방어), AI 서버 호출 없음(키·비용·프롬프트 인젝션 위험 제거), PWA, 반응형/접근성 CSS
미검증: 실제 법제처·복지로 API 응답 필드(키 발급 후 확인 필요), Core Web Vitals, 실기기 테스트, 스크린리더
미구현: 관리자 기능/MFA(회원·DB 없는 구조라 불필요), WAF/DDoS(Netlify 기본 보호 외 별도), 전역 분산 요청 제한(Upstash 등 필요), 독립 침투 테스트
PNG 아이콘(192/512) 미포함: iOS 홈 화면용 apple-touch-icon은 추가 권장
