# 출시 전 준비물 체크리스트

코드 쪽에서 할 수 있는 건 이 브랜치에 들어 있다. 아래는 계정·돈·사람의 결정이 필요한 것들이라 직접 챙겨야 한다.

## 계정·비용

- [ ] Firebase 프로젝트 생성 (Spark 무료로 시작 가능) → `.firebaserc`의 `demo-boxing-life`를 실제 ID로 교체
- [ ] AdMob 계정 + 앱 등록 + 보상형 광고단위 ID → `platform/monetize.js`의 테스트 ID 가드를 출시 빌드에서만 풀기
- [ ] Google Play Console 개발자 등록 (1회 $25)
- [ ] Apple Developer Program (연 $99) + Mac/Xcode
- [ ] (선택) Windows/macOS 코드서명 인증서 — 없으면 설치 시 경고

## 비밀값 (저장소가 public이라 절대 커밋 금지, `.gitignore`에 패턴 등록됨)

- [ ] Android 업로드 키스토어(`*.jks`) + `key.properties` — 잃어버리면 업데이트 불가, 따로 백업
- [ ] `google-services.json` / `GoogleService-Info.plist`
- [ ] 서비스 계정 JSON (Functions/관리 스크립트용)

## 정책·심사

- [ ] 개인정보 처리방침 URL, 이용약관 URL
- [ ] 대상 연령 결정 (13세 미만 포함 여부 → AdMob 아동 설정, 가족 정책)
- [ ] 국내 게임물 등급분류 필요 여부 확인
- [ ] 톡방을 켤 경우: 신고·차단 UI, 금칙어, 운영 정책 문서, 관리자 지정(`users/{uid}.admin` 커스텀 클레임 또는 필드)
- [ ] 데이터 안전/개인정보 라벨 (광고 ID 수집 명시)

## 실기기 확인

- [ ] `npx cap add android` 후 실기기에서 첫 터치 오디오, 뒤로가기, 백그라운드 전환 시 BGM 정지
- [ ] 앱 삭제 없이 업데이트 설치 → 세이브 유지
- [ ] Electron 패키징 → 앱 재시작 → 세이브 유지
- [ ] 저가 안드로이드에서 시합 중 fps (연출 품질 자동 강등 동작)

## 하지 않은 것 (의도적으로)

- 실제 결제, 스토어 등록, 실제 배포, GitHub Pages 켜기, 실제 광고단위 ID 사용
