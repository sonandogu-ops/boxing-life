# 링 위의 계절 · 복싱 인생

한국어 복싱 육성 + 실시간 액션 게임. **v9.7 (build v9.7)**

중학생 복서로 시작해 졸업·성인·은퇴까지 한 사람의 인생을 한 달 한 걸음씩 굴리는 싱글 플레이 게임입니다.
PC(키보드)와 모바일(터치)을 한 코드로 지원하고, 그림·사운드·코드가 전부 이 저장소 안에 들어 있습니다.
외부 CDN·폰트·라이브러리 없이 `index.html` 하나만 열면 바로 동작합니다.

---

## 1. 바로 실행

```bash
# 가장 간단한 방법 — 파일을 브라우저로 열기
open index.html            # macOS
start index.html           # Windows

# 로컬 서버로 확인 (권장: 모바일 실기기 테스트, 캐시 회피)
python3 -m http.server 8080
# → http://localhost:8080
```

- 빌드 과정이 없습니다. 번들러·npm·컴파일 단계 없음.
- `http://` 또는 `https://`로 열어야 하는 API는 쓰지 않았지만, GitHub Pages 배포와 모바일 래핑을 전제로 **상대 경로**(`assets/...`)만 사용합니다.

---

## 2. 파일 구조

```
boxing-life/
├── index.html                 # 앱 전체 (HTML + CSS + JS 단일 파일, 약 20,700줄 / 1.2MB)
└── assets/                    # 정적 리소스 77개 (이미지·사운드)
    ├── title.jpg, stage.jpg, sky.jpg, bg-gym.jpg, bg-river.jpg, gym-interior.jpg
    ├── intro-*.jpg            # 인트로(괴롭힘·글러브·체육관)
    ├── art-*.jpg              # 코너·집·리포트·튜토리얼 아트
    ├── char-bust.jpg, char-sd.png, coach-npc.jpg
    ├── hero-*.png             # 주인공 포즈(잽·훅·가드·SD·라이벌)
    ├── opp-a.png, rival-a.png, rival-b.png
    ├── room-t0.jpg … room-t5.jpg   # 사는 집 단계별 방
    ├── love-s.jpg, love-d.jpg      # 인연 등급 아트
    ├── face-h0…h3-{light,mid,dark}-e{1,2}.jpg  # 4헤어 × 3톤 × 2표정 = 24장 (합성용 얼굴 파츠)
    ├── v92/                   # 부위별 착장 아틀라스 (v9.2)
    │   ├── base-lt/md/dk.webp # 피부 톤별 베이스 바디
    │   ├── parts0/1/2.webp    # 복싱복·글러브·신발·헤어·얼굴·헤드웨어 스프라이트
    │   └── icons.webp         # 상점 아이콘 (5열 티어 × 4행 슬롯 스프라이트)
    └── *.mp3                  # BGM 2종(lobby, match) + 효과음 12종 (총 14개)
```

구성: JPG 47 / PNG 9 / WEBP 7 / MP3 14 = **에셋 77개**

**총 78개 파일 / 약 7.4MB.** (index.html 1 + assets 77)

> 주의: 이 앱은 원래 파일 수 **80개 제한**이 있는 환경(미니앱)에서 만들어졌습니다. `assets/v92/icons.webp`처럼 여러 아이콘을 한 장의 스프라이트로 묶은 이유가 그것입니다. GitHub/Electron/Capacitor로 옮기면 제한이 사라지므로 파일을 쪼개도 되지만, **에셋 이름과 경로를 바꾸면 `index.html` 안의 하드코딩된 경로를 전부 같이 고쳐야 합니다.**

---

## 3. 주요 기능 (버전별 누적)

| 버전 | 추가된 것 |
| --- | --- |
| v9.1 | 티어별 착장 아트, 상점 아이콘 스프라이트 |
| v9.2 | 부위별 독립 레이어 착장(베이스 / 복싱복 / 글러브 / 복싱화 / 헤어 / 얼굴 / 헤드웨어), 스페셜 의상, 커스텀 헤어·얼굴 |
| v9.3 | 한 달 한 걸음 진행, 미니훈련 손맛(판정), 챕터로 읽는 이야기 5장 |
| v9.4 | 빌드 시너지, 스카우팅 카드·패턴 전조, JUST GUARD 카운터, 하드코어 칭호, 2회차 계승 보너스 |
| v9.5 | PC·모바일 겸용: 키보드 조작, 와이드 레이아웃, 키 힌트 |
| v9.6 | 실시간 조이스틱 액션 시합(가상 스틱), 타격감 연출, 세이브 코드 5종 |
| **v9.7** | **성장서사 분기**(갈림길 선택이 이후 서사에 누적), **배경/가족 재력 패널**, **성장 연표**(연도별 사건 기록), **조건부 50명 인연**(S~F 등급, 장소별 조우: 학교·체육관·알바·대회·일상), **위치·랭킹 비교**(또래 6명+라이벌과 OVR/전적/재력/집 비교), **복싱 톡방**(인연·라이벌 메시지) |

### 인연(연애) 시스템 요약

- 50명이 시드 고정 난수(`mulberry32`)로 결정 생성됩니다 → **모든 기기에서 같은 50명**.
- 등급 분포: S 1명 / A 3명 / B 6명 / C 8명 / D 6명 / F 4명 … (`GRADE_W` 가중치).
- 만남은 확률적이며 장소(학교·체육관·알바·대회·일상)에 따라 직업·대사가 달라집니다.
- "이번 생엔 혼자 지낸다" 토글로 연애 시스템을 끌 수 있습니다(`v97.solo`).

### 수익화 슬롯 (지금은 **무료 체험**으로 동작)

`index.html`의 **"9. 수익화 슬롯 (지금은 무료 체험)"** 블록(`STORE_DEF`)이 정식 과금이 들어갈 자리입니다.

| id | 상품 | 현재 동작 | 출시 시 교체안 |
| --- | --- | --- | --- |
| `pack` | 스페셜 팩 | 능력치 전부 +0.8, 동기 +5 / 인생당 1회 | 인앱결제(소모품 또는 1회성) |
| `heal` | 보상형 회복 | 피로 -18 / 시즌당 1회 | **AdMob 보상형 광고** |
| `season` | 시즌 이벤트 응모 | 팬 +10, 동기 +6 / 시즌당 1회 | 무료 참가 유지 + 시즌패스 |

`storeUsed()`가 1회 제한을 판정하고, 상태는 `S.v97.store`에 저장됩니다. 광고·결제를 붙일 때는 이 `do:` 함수 실행 전후에 성공 콜백을 끼우면 됩니다.

---

## 4. 저장 데이터 (localStorage)

`index.html`에서 실제로 쓰는 키 전체입니다. (모두 `boxing-life.` 접두사)

| 키 | 내용 | 읽기/쓰기 위치 |
| --- | --- | --- |
| `boxing-life.save.v1` | **메인 세이브**. `version: 1`, 선수 상태 전체(`S`) | `loadSave()` / `save()` (약 4370행) |
| `boxing-life.cards.v1` | 스카우팅 카드 도감 수집 기록 | `cards()` / `saveCards()` |
| `boxing-life.lives` | 하드코어 목숨 개수(문자열 숫자) | `livesCount()` |
| `boxing-life.hall.v1` | 명예의 전당(역대 기록) | `readHall()` 계열 |
| `boxing-life.sound.v1` | 효과음 on/off | 사운드 모듈 |
| `boxing-life.bgm.v1` | BGM on/off (`'0'`이면 음소거) | BGM 모듈(약 14686행) |
| `boxing-life.guide.v1` | 튜토리얼/가이드 진행 상태 | 가이드 모듈(약 10976행) |
| `boxing-life.legacy.v1` | 계승 유산(2회차 이월 데이터) | 약 8602행 |
| `boxing-life.titles.v1` | 하드코어 칭호 획득 목록 | `V94_KEY_TITLES` (약 16289행) |
| `boxing-life.inherit.v1` | 계승 보너스 상태 | `V94_KEY_INHERIT` (약 16290행) |

### 세이브 코드

- 형식: `BOX96-XXXX-<base64 본문>` (`hex4(sum16(body))` 체크섬 포함).
- 대상 키: `CODE_KEYS` 배열(약 17812행) = 위 10개 중 `save`, `cards`, `lives`, `hall`, `guide`, `titles`, `legacy`, `inherit`.
- export/import 함수가 같은 블록에 있으므로, **클라우드 세이브는 이 코드 페이로드를 그대로 Firestore 문서로 올리는 방식**이 가장 안전합니다(포맷을 새로 만들 필요 없음).

---

## 5. 코드 구조 (index.html 읽는 순서)

단일 파일이지만 상단 주석에 섹션 번호가 붙어 있습니다.

| 섹션 | 내용 |
| --- | --- |
| `1) 기본값 / 유틸` (약 4203행) | 상수, 저장 키 정의, 유틸 |
| `2) 사운드` (약 4227행) | iOS 안전 `<audio>` + 첫 터치 언락 |
| `3) FX` (약 4298행) | 토스트·흔들림·데미지 팝 |
| `4) 저장·기록·명예의 전당` (약 4360행) | `SAVE_KEY` 등, `save()/loadSave()`, 카드 |
| `5) 프로필 도출 / 상태 생성` (약 4446행) | 캐릭터 생성, `S` 스키마 |
| `6) 상태·시즌·과제·경기 엔진` (약 4596행) | 성장·경기 시뮬레이션 |
| `7) 그래픽` (약 5529행) | SVG 아이콘, 2등신 복서 리그, 방, 레이더 |
| `8) 화면 — 타이틀·생성·훈련·선수` (약 5866행) | 화면 렌더 |
| `9) 화면 — 랭킹·전당·기록·설정·방·갤러리` (약 6318행) | |
| `10) 진행 — 시즌·몽타주·갈림길·대회·경기 연출·리포트` (약 6755행) | |
| `11) 졸업·성인·엔딩·시트·글루·부트` (약 7446행) | 부트스트랩 |
| v9.2~v9.5 확장 블록 (약 3488~3940행, 15283행~) | CSS·착장 레이어·챕터·크로스플랫폼 |
| v9.6 실시간 시합 (약 17594행~) | 조이스틱·판정·세이브 코드 |
| v9.7 레이어 (약 19020행~) | 인연 50명·연표·위치 비교·톡방·상점 슬롯 |

설계 원칙: **기존 버전 함수는 감싸기(wrap)만 하고 지우지 않습니다.** v9.7도 v9.6 화면 위에 얹는 레이어로 작성되어 있어서, 새 기능은 같은 방식(모듈 추가 + 기존 함수 래핑)으로 붙이는 것이 안전합니다.

---

## 6. 다음 작업 가이드 (Claude Code)

### 6-1. GitHub Pages 정적 배포 — 바로 가능

1. 저장소 **Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)`** 선택.
2. `index.html`이 루트에 있으므로 그대로 서빙됩니다. 별도 빌드 없음.
3. 주의: 파일명 대소문자, 한글 파일명 없음(모두 영문) → 문제 없음. `.nojekyll`은 굳이 필요 없지만 넣어도 무해.
4. 배포 후 확인: 게임이 뜨는지, BGM이 첫 터치 후 재생되는지, 모바일에서 조이스틱이 동작하는지.

### 6-2. 모바일 앱 (Capacitor + AdMob)

```bash
npm init -y
npm i @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init "링 위의 계절" "com.sonandogu.boxinglife" --web-dir=.
mkdir www && cp -r index.html assets www/     # web-dir을 www로 두는 편이 안전
npx cap add android && npx cap add ios
npx cap sync
```

- **webDir 주의**: Capacitor는 `webDir` 폴더만 앱에 넣습니다. `index.html`과 `assets/`를 한 폴더(예: `www/`)에 두고 `capacitor.config.json`의 `webDir`을 거기로 지정하세요. 루트를 webDir로 쓰면 `node_modules`까지 딸려 들어갑니다.
- **AdMob**: `@capacitor-community/admob` 사용. 붙일 지점은 `STORE_DEF`의 `heal`(보상형)과 `pack`(인앱결제는 Google Play Billing / StoreKit 필요). 광고는 **실제 광고단위 ID와 계정이 있어야** 동작하므로, 계정 준비 전에는 테스트 광고 ID(`ca-app-pub-3940256099942544/...`)로만 검증.
- **필수 수정**: iOS는 `Info.plist`의 `GADApplicationIdentifier`, Android는 `AndroidManifest.xml`의 `com.google.android.gms.ads.APPLICATION_ID` 메타데이터.
- 세이브는 WebView `localStorage`에 남습니다. 앱 삭제 시 사라지므로 **출시 전에 클라우드 세이브(6-4)를 붙이는 것을 권장**.
- 7.4MB 에셋은 앱 번들에 그대로 들어가도 무리 없는 크기입니다. 다만 앱스토어 스크린샷·아이콘은 따로 만들어야 합니다.

### 6-3. PC 앱 (Electron 또는 Tauri)

- **Electron**: `main.js`에서 `new BrowserWindow({ width: 1280, height: 800, webPreferences: { contextIsolation: true } })` + `loadFile('index.html')`. 빌드는 `electron-builder`로 `win nsis` / `dmg`.
- **Tauri**(권장, 용량 작음): `tauri.conf.json`의 `build.frontendDist`를 `index.html`이 있는 폴더로. Rust 툴체인 필요.
- 주의: `file://`로 로드하면 `localStorage` origin이 매번 달라질 수 있습니다(Electron은 `app://` 커스텀 프로토콜 권장). **세이브가 사라지는 버그의 대표 원인**이니, 패키징 후 반드시 "앱 재시작 → 세이브 유지"를 검증하세요.
- 전체화면/리사이즈: 이 게임은 `data-wide` 와이드 레이아웃(v9.5)이 있으므로 1280×800 이상 권장.

### 6-4. 실시간 랭킹 · 유저 톡방 · 클라우드 세이브 (Firebase)

- **Auth**: 익명 로그인 또는 Google 로그인. `localStorage` 세이브와 충돌하지 않게 "기기 세이브 = 진실, 클라우드 = 백업"으로 시작하는 것이 안전.
- **Firestore 구조 제안**:
  - `users/{uid}` — 닉네임, 생성 시각, 최신 세이브 코드(`BOX96-...`), 시즌 번호
  - `rankings/{seasonNo}/entries/{uid}` — OVR·전적·재력 등 정렬용 숫자 필드만
  - `rooms/{roomId}/messages/{msgId}` — 톡방. 보안 규칙으로 `request.auth != null`, 길이 제한, rate limit 필수
- **localStorage → 클라우드 마이그레이션**: `CODE_KEYS`의 각 키를 읽어 `{key, value}` 문서로 올리고, 복원 시 그대로 `setItem`. `save()`(약 4370행)에 디바운스(예: 3초) 후 업로드 훅을 넣으면 변경 지점을 한 곳으로 유지할 수 있습니다.
- **랭킹 치팅**: 클라이언트 계산값을 그대로 믿으면 안 됩니다. 최소한 세이브 코드 체크섬(`hex4(sum16(...))`)을 서버(Cloud Functions)에서 재검증하고, 상위 랭커는 재계산 검증하는 구조를 권장.
- **톡방은 신고·차단·금칙어가 없으면 스토어 심사에서 반려**됩니다. 출시 전에 최소 신고 기능과 운영 정책 문서가 필요합니다.

### 6-5. 출시 전 체크리스트

- [ ] 세이브 마이그레이션(구버전 `version: 1` 세이브 로드) 회귀 테스트
- [ ] iOS/Android WebView에서 오디오 언락(첫 터치) 확인
- [ ] 모바일 세이프에어리어(`viewport-fit=cover`) 확인 — 이미 meta에 있음
- [ ] 광고·결제는 **실계정/실상품 준비 후** 연결 (지금은 무료 체험 슬롯 그대로 두기)
- [ ] 청소년 대상 게임 등급분류(국내는 게임물관리위원회 등급분류 필요 여부 확인)
- [ ] 개인정보 처리방침·이용약관 링크(스토어 필수)

---

## 7. 라이선스 · 저작권

그림·사운드·코드 모두 이 프로젝트를 위해 제작된 자체 리소스입니다. 외부 라이브러리·폰트 파일을 포함하지 않습니다.
(폰트는 시스템 폰트 fallback 목록만 사용: `Pretendard`, `Jua`, `Black Han Sans`, `Apple SD Gothic Neo`, `Malgun Gothic`)

---

_빌드 표기: `v9.7`. 저장 포맷 버전: `save.version = 1`._
