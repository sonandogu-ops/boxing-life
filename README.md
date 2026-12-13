# 링 위의 계절 · 복싱 인생

한국어 복싱 육성 + 실시간 액션 게임. **v9.7 (build v9.7) + v9.8 연출 레이어**

중학생 복서로 시작해 졸업·성인·은퇴까지 한 사람의 인생을 한 달 한 걸음씩 굴리는 싱글 플레이 게임입니다.
PC(키보드)와 모바일(터치)을 한 코드로 지원하고, 그림·사운드·코드가 전부 이 저장소 안에 들어 있습니다.
외부 CDN·폰트·라이브러리 없이 `index.html` 하나만 열면 바로 동작합니다.

> ### ⚠️ 메인 스크립트 분할 금지
> `index.html`의 메인 `<script>`(4200–17262행)에는 **같은 이름으로 두 번 이상 선언된 최상위 `function`이 38개** 있습니다. 호이스팅 때문에 *뒤에 나온 선언이 이깁니다*(예: `loadSave` 4368행 → 8760행이 실제로 쓰임). 부트는 15452행 `boot()`입니다.
> 이 블록을 쪼개거나 순서를 바꾸면 세이브 로드·경기 엔진이 조용히 망가집니다. 새 코드는 **새 `<script>` 블록이나 `platform/*.js`에서 기존 전역 함수를 감싸는 방식으로만** 붙이세요. 자세한 내용은 5절 "메인 스크립트를 쪼개지 마세요"와 "손대면 위험한 곳"을 보세요.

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

### 1-1. 하이브리드 3D (v10): 캐릭터와 링 시합만 3D

로비 체육관·집 6단계·훈련/일상·지도는 v9.8의 2D 일러스트와 UI 그대로입니다. 3D는 그 위에 얹히는 캐릭터(로비·집, 장비 상점 미리보기)와 링 위 시합에만 씁니다. 증명사진·선수 카드 초상은 기존 2D SD 그림입니다.

- 3D는 `http(s)://`로 열었을 때만 켜집니다. `index.html`을 파일로 바로 열면 VRM을 읽을 수 없어 2D로 돌아갑니다.
- `?render=2d`를 붙이면 3D를 아예 띄우지 않습니다(로비·시합도 2D 캐릭터). `?render=3d`는 저장된 2D 설정이나 자동 폴백을 무시하고 3D를 강제합니다.
- 설정 화면의 「3D 캐릭터 · 링」 카드에서 자동/3D/2D와 품질(자동·낮음·중간·높음)을 고를 수 있습니다. 이 값은 세이브의 선택 필드 `S.v10 = { render, q, fb }`에만 들어가고, 없는 세이브는 기본값(자동)으로 읽습니다.
- fps가 계속 낮으면 품질을 높음→중간→낮음으로 내리고, 그래도 안 되면 2D로 바꾼 뒤 `S.v10.fb = 1`을 남깁니다. WebGL이 없는 기기는 처음부터 2D입니다.
- 런타임 파일: `assets/3d/lib/three.min.js`(three r171 + GLTFLoader + `@pixiv/three-vrm` 3.6.1 번들, `node tools/build-three.mjs`), `assets/3d/r3d.js`(엔진), `r3d-vrm.js`(VRM 캐릭터·포즈·표정), `r3d-scenes.js`(로비·집·상점 캐릭터), `r3d-ring.js`(코드로 만드는 사각 링 + 시합 연출), `assets/arena-*.webp`(시합 2D 배경 3종).
- 캐릭터 모델: `assets/characters/main.vrm`이 있으면 그것을, 없으면 `assets/characters/sample.opt.vrm`(VRoid 공식 남자 샘플 Sakurada Fumiriya, CC0, `docs/vrm/LICENSE-SAMPLE.md`)을 씁니다. 자기 VRM을 `main.vrm`으로 넣기만 하면 바뀝니다. 구조·예산·fps는 `docs/vrm/README.md`. 시합 배경은 `python3 tools/art/arena_bg.py`.
- 위치·재력 지도(커리어 → 위치)는 2D 일러스트입니다. 위는 지도, 좌하단은 돋보기 검색(도전자·지역·나라), 우하단은 나라(랭크) → 지역(랭크) → 나의 카드입니다. 세계(아시아·태평양, 먼 나라는 가장자리 칩) → 대한민국 → 도시(동네 그림, 집 모양 = 주거 단계) 순서로 눌러 들어가고, ‹ 버튼으로 한 단계씩 올라옵니다. 데이터는 동세대 9명(`V97.peerSet()`)을 그대로 쓰고 세이브에는 아무것도 쓰지 않습니다. 3D/2D 설정과 상관없이 같은 화면입니다.
- 지도 윤곽은 Natural Earth(퍼블릭 도메인)를 묶은 `world-atlas`에서 `node tools/geo-extract.mjs`로 `tools/data/geo.json`을 뽑고, `python3 tools/map2d.py`가 SVG path로 줄여 `assets/map2d.js`에 씁니다.
- 장면만 따로 보기: 로컬 서버에서 `tools/preview-3d.html?scene=arena:world`, `?scene=fig`, `?scene=turn:stance`처럼 엽니다(개발용).
- 스크린샷: `node tools/shots-3d.mjs docs/hybrid/final`. 품질 반복 기록은 `docs/hybrid/README.md`.

---

## 2. 파일 구조

```
boxing-life/
├── index.html                 # 앱 전체 (HTML + CSS + JS 단일 파일, v9.7 20,734줄 + v9.8 연출 블록 ≈ 21,080줄)
└── assets/                    # 정적 리소스 77개 (이미지·사운드)
    ├── title.jpg, stage.jpg, sky.jpg, bg-gym.jpg, bg-river.jpg, gym-interior.jpg
    ├── intro-*.jpg            # 인트로(괴롭힘·글러브·체육관)
    ├── art-*.jpg              # 코너·집·리포트·튜토리얼 아트
    ├── char-bust.jpg, char-sd.png, coach-npc.jpg
    ├── hero-*.png             # 주인공 포즈(잽·훅·가드·SD) + hero-rival.png(현재 미사용)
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

v9.8에서 추가된 폴더(게임 본체는 여전히 `index.html` + `assets/`만으로 돌아갑니다):

```
├── platform/        # 네이티브(Capacitor)에서만 켜지는 래퍼. 웹에선 아무것도 안 함
│   ├── codec.js       # BOX96- 세이브 코드 인코더/디코더 (게임과 같은 알고리즘)
│   ├── sync-core.js   # 로컬↔클라우드 세이브 판정표(순수 함수)
│   ├── bridge.js      # window.Platform — Capacitor 없으면 즉시 return
│   ├── native.js      # 뒤로가기·일시정지·클립보드·진동·Preferences 미러
│   ├── monetize.js    # 테스트 광고 ID 전용 AdMob (UI.v97Store 래핑) · 현금 결제 없음
│   └── cloud.js       # Firestore 업로드 골격 (설정·어댑터가 없으면 꺼짐)
├── tools/           # sync-web.mjs(www/ 생성), shots.mjs(스크린샷), static-server.mjs
├── electron/        # main.cjs(app:// 고정 스킴) + preload.cjs
├── firebase/        # firestore.rules 초안 + 인덱스
├── tests/           # save / platform / electron / e2e / firestore
└── docs/            # PLAYTEST.md, RELEASE-CHECKLIST.md, shots/before·after
```

구성: JPG 47 / PNG 9 / WEBP 7 / MP3 14 = **에셋 77개**

**총 78개 파일 / 약 7.56MB.** (index.html 1.23MB + assets 6.33MB)

- 이전 README의 7.4MB는 MiB와 MB가 섞인 값이었습니다(위 수치는 v9.7 기준, 10진 MB).
- `assets/hero-rival.png`는 현재 코드 어디에서도 참조하지 않지만 **지우지 마세요** — 에셋 파일명은 건드리지 않는 것이 원칙입니다.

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
- 실제 50명 구성: **S 1 / A 4 / B 10 / C 15 / D 12 / F 8** (`v97BuildPool`의 `plan`, 약 19374행).
- `GRADE_W`(약 19350행)는 등급별 **만남 확률 가중치**이고 인원수가 아닙니다. 헷갈리기 쉬운 지점.
- 시드는 `mulberry32(20261212)`(19373행). 바꾸면 모든 유저의 50명이 다른 사람이 되므로 절대 바꾸지 마세요.
- 만남은 확률적이며 장소(학교·체육관·알바·대회·일상)에 따라 직업·대사가 달라집니다.
- "이번 생엔 혼자 지낸다" 토글로 연애 시스템을 끌 수 있습니다(`v97.solo`).

### 수익화 슬롯 (지금은 **무료 체험**으로 동작)

`index.html`의 **"9. 수익화 슬롯 (지금은 무료 체험)"** 블록(`STORE_DEF`)이 정식 과금이 들어갈 자리입니다.

| id | 상품 | 현재 동작 | 출시 시 교체안 |
| --- | --- | --- | --- |
| `pack` | 스페셜 팩 | 능력치 전부 +0.8, 동기 +5 / 인생당 1회 | 게임 머니 60,000원 (현금 결제 금지) |
| `heal` | 보상형 회복 | 피로 -18 / 시즌당 1회 | **AdMob 보상형 광고** |
| `season` | 시즌 이벤트 응모 | 팬 +10, 동기 +6 / 시즌당 1회 | 무료 참가 유지 + 시즌패스 |

`storeUsed()`가 1회 제한을 판정하고, 상태는 `S.v97.store`에 저장됩니다(`S.v97.store[id]`가 `true`면 인생당 1회 사용, 숫자면 사용한 시즌 번호).

> 중요: `STORE_DEF`·`storeUsed()`·`storeBody()`는 **v97 IIFE 클로저 안에 있어 바깥에서 감쌀 수 없습니다.** 밖에서 가로챌 수 있는 지점은 **`UI.v97Store`(약 20710행)** 하나입니다. 웹은 그대로 두고 네이티브에서만 광고/결제를 앞에 끼우는 방식으로 붙이세요.
> v9.8: `platform/monetize.js`가 바로 이 방식으로 `UI.v97Store`를 감쌉니다(heal = 테스트 보상형 광고, season = 무료). v10부터 pack은 게임 머니로만 사므로 감싸지 않습니다. Capacitor가 없는 웹에서는 감싸지 않습니다.

---

## 4. 저장 데이터 (localStorage)

`index.html`에서 실제로 쓰는 키 전체입니다. (모두 `boxing-life.` 접두사)

| 키 | 내용 | 읽기/쓰기 위치 |
| --- | --- | --- |
| `boxing-life.save.v1` | **메인 세이브**. `version: 1`, 선수 상태 전체(`S`) | `loadSave()` (4368행·**8760행 두 번 선언, 뒤쪽이 실제 사용**) / `save()` (4382행) |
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

- 형식: `BOX96-XXXX-<base64 본문>` (`hex4(sum16(body))` 체크섬 포함, `sum16` = `(h*31+c) mod 65521`).
- 대상 키: `CODE_KEYS` 배열(약 17812행) = 위 10개 중 `save`, `cards`, `lives`, `hall`, `guide`, `titles`, `legacy`, `inherit` (사운드·BGM 2개는 기기 설정이라 제외).
- export/import 함수가 같은 블록에 있으므로, **클라우드 세이브는 이 코드 페이로드를 그대로 Firestore 문서로 올리는 방식**이 가장 안전합니다(포맷을 새로 만들 필요 없음).
- 주의: 체크섬은 **치팅 방지가 아닙니다.** `sum16`은 누구나 다시 계산할 수 있고, `readCode`(17835행)는 `BOX96-` 접두사 없이 base64 본문만 들어와도 검사를 건너뛰고 받아 줍니다. `applyCode`(17858행)는 `storageSet`을 거치지 않고 `localStorage.setItem`을 직접 부릅니다 — 동기화 훅을 설계할 때 알고 있어야 할 지점.
- `exportCode`/`readCode`/`applyCode`(17828–17935행)는 v9.6 IIFE 안의 비공개 함수입니다. `platform/codec.js`가 같은 알고리즘을 바깥에 복제했고, 테스트로 게임 출력과 바이트 단위 일치를 확인합니다. 서버 쪽 검증은 `BoxCodec.decode(raw, {strict:true})`처럼 접두사를 강제하세요.

---

## 5. 코드 구조 (index.html 읽는 순서)

단일 파일이지만 상단 주석에 섹션 번호가 붙어 있습니다.

| 섹션 | 내용 |
| --- | --- |
| `1) 기본값 / 유틸` (약 4203행) | 상수, 저장 키 정의, 유틸 |
| `2) 사운드` (약 4227행) | iOS 안전 `<audio>` + 첫 터치 언락 |
| `3) FX` (약 4298행) | 토스트·흔들림·데미지 팝 |
| `4) 저장·기록·명예의 전당` (약 4360행) | `SAVE_KEY` 등, `storageGet/Set`, `save()`(4382행), `loadSave()`(4368행 — 8760행에 한 번 더 선언되며 뒤쪽이 이긴다), 카드 |
| `5) 프로필 도출 / 상태 생성` (약 4446행) | 캐릭터 생성, `S` 스키마 |
| `6) 상태·시즌·과제·경기 엔진` (약 4596행) | 성장·경기 시뮬레이션 |
| `7) 그래픽` (약 5529행) | SVG 아이콘, 2등신 복서 리그, 방, 레이더 |
| `8) 화면 — 타이틀·생성·훈련·선수` (약 5866행) | 화면 렌더 |
| `9) 화면 — 랭킹·전당·기록·설정·방·갤러리` (약 6318행) | |
| `10) 진행 — 시즌·몽타주·갈림길·대회·경기 연출·리포트` (약 6755행) | |
| `11) 졸업·성인·엔딩·시트·글루·부트` (약 7446행) | 섹션 제목 위치. **실제 `boot()` 실행은 약 15452행**(v9.2 블록 끝) |
| 7930~15267행 | v3 · v4(A~D) · v5/5-B/5-C · v7 · v7.1 · v8 · v9 레이어 (약 7,300줄 — 메인 스크립트의 절반 이상) |
| v9.2~v9.5 확장 | CSS는 12~4165행에 섞여 있고, v9.3/v9.4 JS는 약 15482·16097행, v9.5 JS는 17263~17568행 |
| v9.6 실시간 시합 (약 17594행~) | 조이스틱·판정·세이브 코드 |
| v9.7 레이어 (약 19018~20733행) | 인연 50명·연표·위치 비교·톡방·상점 슬롯 |
| **v9.8 연출 레이어 (`<!-- V98S -->`~`<!-- V98E -->`, 20735행~)** | 타격 파티클·가드브레이크·KO·링 조명/오라. `v8Hit`(13964행)·`v8Hitstop`·`fxCombo`·`fxKO`·`popText`를 감싸기만 함 |

설계 원칙: **기존 버전 함수는 감싸기(wrap)만 하고 지우지 않습니다.** v9.7도 v9.6 화면 위에 얹는 레이어로 작성되어 있어서, 새 기능은 같은 방식(모듈 추가 + 기존 함수 래핑)으로 붙이는 것이 안전합니다.

### ⚠️ 메인 스크립트(4200~17262행)를 쪼개지 마세요

- 같은 이름의 `function` 선언이 **38개 중복**되어 있습니다(`renderHome`·`startCreate`·`renderCreate`·`pickTrainingSheet` 각 3번, `loadSave`·`ensureState`·`newState`·`finishMatch` 등 각 2번). 지금은 한 `<script>` 안이라 호이스팅 규칙으로 **마지막 선언**이 이깁니다.
- `<script src>` 여러 개로 나누는 순간 규칙이 "로드 순서"로 바뀌어, 15452행의 `boot()`가 뒤쪽 최신 정의 대신 앞쪽 옛 정의를 부르게 됩니다. **에러 없이 조용히 동작만 달라집니다.**
- 그 위에 래핑 체인(`ensureState` 3중, `v7Lobby` 4회 재할당, `var _x = x` 패턴 40곳)이 겹쳐 있습니다.
- 인라인 `onclick`이 **365개**라서 Electron/Capacitor CSP에 `script-src 'self' 'unsafe-inline'`이 필요합니다.
- 클라우드 동기화 훅은 `save()`가 아니라 **`storageGet`/`storageSet`(4365–4366행)** 을 감싸야 합니다. 카드·전당·레거시·칭호는 `save()`를 거치지 않습니다.
- 분리한다면: 새 플랫폼 코드는 `platform/*.js`로 밖에 추가하고, CSS를 `css/*.css`로 외부화하고, 이미 독립 `<script>`+IIFE인 `v95js`·`v96js`·`v97js`만 같은 순서로 빼는 것이 안전합니다.

### 손대면 위험한 곳 (바꾸면 세이브·인연이 틀어짐)

| 대상 | 이유 |
| --- | --- |
| `mulberry32(20261212)` (약 19373행) | 시드를 바꾸면 기존 세이브의 인연 c01~c50이 전부 다른 사람이 됨 |
| 세이브 코드 블록(17811~17935행) | 포맷 변경 = 기존 유저 코드 무효 |
| 저장 키 문자열 10개 · 에셋 파일명 | 하드코딩 30여 곳 + 동적 조합(`face-h*`, `room-t*`, `v92/base-*`, SFX 매핑) |
| `loadSave`/`ensureState` 체인(8760행, 19283행) | 옛 세이브 호환이 여기 걸려 있음. 빠진 필드는 `ensureState`가 *늦게* 채움(S.v97은 타이틀 화면 시점엔 비어 있음) |
| `storageGet`/`storageSet` (4365–4366행) | 모든 저장이 지나가는 길목. 시그니처·반환값을 바꾸면 래퍼 전부가 흔들림 |
| `boot()` (15452행) | v9.3+ 래퍼 설치 전에 동기 실행. 위치를 옮기면 세이브 로드 경로가 바뀜 |
| `appId` `com.sonandogu.boxinglife` · Electron `app://game` | 스토어·Preferences·WebView/Electron 저장 위치(origin)가 이 값에 묶임 |

---

## 6. 다음 작업 가이드 (Claude Code)

### 6-0. npm 스크립트 (v9.8, 게임 실행에는 필요 없음)

```bash
npm install            # 개발 도구만. 게임 자체는 여전히 빌드 없음
npm test               # 세이브·플랫폼·Electron·헤드리스 E2E (Chromium 필요)
npm run test:rules     # Firestore 규칙 — 에뮬레이터(demo- 프로젝트, Java 필요)
npm run sync           # www/ 생성: index.html + assets + platform 스크립트 주입
npm run shots -- docs/shots/after   # 폰/PC 스크린샷
```

`www/`는 생성물이라 커밋하지 않습니다. 루트 `index.html`에는 platform 스크립트가 들어가지 않으므로 웹 버전 동작은 v9.7과 같습니다(v9.8 연출 블록만 추가).

### 6-1. GitHub Pages 정적 배포 — 바로 가능

1. 저장소 **Settings → Pages → Source: Deploy from a branch → `main` / `/ (root)`** 선택.
2. `index.html`이 루트에 있으므로 그대로 서빙됩니다. 별도 빌드 없음.
3. 주의: 파일명 대소문자, 한글 파일명 없음(모두 영문) → 문제 없음. `.nojekyll`은 v9.8에서 루트에 추가했습니다.
4. 배포 후 확인: 게임이 뜨는지, BGM이 첫 터치 후 재생되는지, 모바일에서 조이스틱이 동작하는지.
5. Pages를 켜는 순간 공개 URL이 생깁니다. 켜는 시점은 직접 결정하세요.

### 6-2. 모바일 앱 (Capacitor + AdMob)

v9.8부터 `package.json`·`capacitor.config.json`(webDir `www`)이 들어 있어 아래 수동 절차 대신 이렇게 하면 됩니다:

`android/` 프로젝트는 이미 생성돼 커밋돼 있습니다(`npx cap add android` 완료). 웹 코드를 바꾼 뒤에는 이것만 하면 됩니다:

```bash
npm install
npm run cap:sync       # = npm run sync && npx cap sync
```

- **Capacitor CLI 9는 Node.js 24 이상**이 필요합니다(Node 22에선 `The Capacitor CLI requires NodeJS >=24.0.0`로 멈춤). 테스트(`npm test`)는 Node 22에서도 돕니다.
- `android/app/src/main/assets/public` 등 웹 복사본은 `android/.gitignore`에 들어 있어 커밋되지 않습니다. 클론 직후엔 `npm run cap:sync`를 한 번 돌려야 Android Studio에서 빌드됩니다.
- minSdk 26 / compile·targetSdk 37. 빌드는 Android Studio 또는 `cd android && ./gradlew assembleDebug`(Android SDK 필요).
- `AndroidManifest.xml`의 AdMob `APPLICATION_ID`는 **Google 공개 테스트 App ID**(`ca-app-pub-3940256099942544~3347511713`)입니다. 이 값이 없으면 AdMob SDK가 시작 시 앱을 종료시킵니다. 실제 App ID로 바꾸는 건 AdMob 계정 준비 후.
- 릴리스 서명(키스토어)은 아직 없습니다. `*.jks`·`key.properties`는 `.gitignore`에 있으니 저장소에 넣지 마세요.

`ios/` 프로젝트도 생성돼 있습니다(`npx cap add ios` 완료). 빌드는 **Mac + Xcode**에서만 됩니다.

- Capacitor 9 기본값인 **Swift Package Manager** 방식이라 CocoaPods(`pod install`)는 필요 없습니다. 플러그인 5개는 `ios/App/CapApp-SPM/Package.swift`가 `node_modules`를 상대 경로로 참조하므로, Mac에서 `npm install` → `npm run cap:sync` 후 `ios/App/App.xcodeproj`를 여세요.
- Bundle ID `com.sonandogu.boxinglife`, 표시 이름 "링 위의 계절", 최소 iOS 16.
- `Info.plist`의 `GADApplicationIdentifier`는 **Google 공개 테스트 App ID**(`ca-app-pub-3940256099942544~1458002511`)이고, Google SKAdNetwork ID 1개만 넣었습니다. 실제 출시 땐 AdMob이 안내하는 SKAdNetwork 목록 전체와 ATT 문구(`NSUserTrackingUsageDescription`)를 추가해야 합니다.
- 서명 팀(`DEVELOPMENT_TEAM`)은 비어 있습니다. Apple Developer 가입 후 Xcode에서 지정하세요.

- `platform/monetize.js`는 **테스트 광고 ID만** 허용하고, 다른 ID가 들어오면 예외를 던집니다. 현금 결제 상품은 없습니다. 스페셜 팩도 게임 머니(인게임 60,000원)로만 삽니다.
- `platform/native.js`가 `CODE_KEYS` 8개를 Capacitor Preferences에 미러링하고, WebView 저장소가 비었을 때 한 번 복원합니다.

처음부터 손으로 구성할 때의 절차(참고):

```bash
npm init -y
npm i @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init "링 위의 계절" "com.sonandogu.boxinglife" --web-dir=www   # webDir은 처음부터 www
mkdir -p www && cp -r index.html assets www/                          # 그 다음 복사
npx cap add android && npx cap add ios
npx cap sync
```

- **webDir 주의**: Capacitor는 `webDir` 폴더만 앱에 넣습니다. `--web-dir=.`로 init한 뒤 나중에 www로 바꾸면 설정이 엇갈리므로, **처음부터 `www`**로 잡으세요. 루트를 webDir로 쓰면 `node_modules`까지 딸려 들어갑니다. `www/`는 생성물이므로 `.gitignore`에 넣고 복사 스크립트(`tools/sync-web.mjs`)로 만드세요.
- **출시 후 바꾸면 안 되는 값**: `appId`, `server.androidScheme`, `hostname`, `iosScheme`. 이 값이 바뀌면 WebView origin이 바뀌어 `localStorage` 세이브가 통째로 사라집니다.
- **AdMob**: `@capacitor-community/admob` 사용. 붙일 지점은 `STORE_DEF`의 `heal`(보상형). `pack`은 게임 머니 상품이라 결제 연동 대상이 아님. 광고는 **실제 광고단위 ID와 계정이 있어야** 동작하므로, 계정 준비 전에는 테스트 광고 ID(`ca-app-pub-3940256099942544/...`)로만 검증.
- **필수 수정**: iOS는 `Info.plist`의 `GADApplicationIdentifier`, Android는 `AndroidManifest.xml`의 `com.google.android.gms.ads.APPLICATION_ID` 메타데이터.
- 세이브는 WebView `localStorage`에 남습니다. 앱 삭제 시 사라지므로 **출시 전에 클라우드 세이브(6-4)를 붙이는 것을 권장**.
- 6.33MB 에셋은 앱 번들에 그대로 들어가도 무리 없는 크기입니다. 다만 앱스토어 스크린샷·아이콘은 따로 만들어야 합니다.

### 6-3. PC 앱 (Electron 또는 Tauri)

- v9.8: `electron/main.cjs`가 이미 `app://game/` 고정 스킴으로 `www/`를 서빙합니다. `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, CSP `script-src 'self' 'unsafe-inline'`. 실행 `npm run sync && npm run electron:dev`, 패키징 `npm run electron:pack`.
- **세이브 폴더(userData)는 `<appData>/boxing-life`로 고정**했습니다(Linux `~/.config/boxing-life`, Windows `%APPDATA%\boxing-life`, macOS `~/Library/Application Support/boxing-life`). productName이 한글이면 Linux의 Electron 45가 userData를 `~/.config` 자체로 잡아 다른 앱 데이터와 섞이는 것을 실제 실행으로 확인했기 때문입니다. **출시 후 이 이름을 바꾸면 PC 세이브가 사라집니다.**
- 패키징 `npm run electron:pack`(= `electron-builder --dir`)은 `dist-electron/linux-unpacked/`(OS별 폴더)에 설치 전 앱을 만듭니다. 앱 묶음(`app.asar`)에는 `electron/`·`www/`·`package.json`만 들어갑니다(약 7.6MB). `node_modules`는 `build.files`에서 뺐습니다 — 데스크톱 앱은 Capacitor·TypeScript 패키지를 쓰지 않는데 기본값으론 74MB가 딸려 들어갑니다. `build.publish: null`이라 GitHub 자동 배포 설정도 생기지 않습니다.
- 설치 파일(NSIS/dmg/AppImage)은 `npx electron-builder`(`--dir` 없이)로 만들며, 각 OS에서 빌드하고 코드서명 인증서가 있어야 경고 없이 설치됩니다. Linux 패키지에는 `author`(관리자 정보) 필드도 필요합니다.
- 패키징 결과 실행 확인: `BL_ELECTRON_EXE=dist-electron/linux-unpacked/boxing-life node tools/electron-check.mjs` (Windows는 `dist-electron/win-unpacked/` 안의 `.exe`).
- 실제 실행 확인: `npm run electron:check` (Linux 서버에선 `xvfb-run -a npm run electron:check`). 임시 HOME에서 창을 띄워 app:// 로드·보안 설정·한 판 플레이·재시작 후 세이브 유지를 검사하고 `docs/shots/electron/`에 스크린샷을 남깁니다.

- **Electron**: `main.js`에서 `new BrowserWindow({ width: 1280, height: 800, webPreferences: { contextIsolation: true } })` + `loadFile('index.html')`. 빌드는 `electron-builder`로 `win nsis` / `dmg`.
- **Tauri**(권장, 용량 작음): `tauri.conf.json`의 `build.frontendDist`를 `index.html`이 있는 폴더로. Rust 툴체인 필요.
- 주의: `file://` 로드의 origin이 실행마다 바뀌지는 않습니다. 진짜 위험은 **출시 후 로드 방식(file→커스텀 프로토콜)이나 앱 이름(`productName`/`userData` 경로)을 바꿀 때** origin이 달라져 세이브가 "사라진 것처럼" 보이는 것입니다. 그래서 처음부터 `app://` 커스텀 스킴을 고정하고(`protocol.registerSchemesAsPrivileged` + `protocol.handle` + `loadURL('app://game/index.html')`), `productName`·`appId`·`app.setName`은 출시 후 건드리지 마세요.
- 전체화면/리사이즈: 이 게임은 `data-wide` 와이드 레이아웃(v9.5)이 있으므로 1280×800 이상 권장.

### 6-4. 실시간 랭킹 · 유저 톡방 · 클라우드 세이브 (Firebase)

- v9.8 규칙 초안 `firebase/firestore.rules` (에뮬레이터 테스트는 계정 없이 `demo-boxing-life`로 돌아감):
  - `users/{uid}/saves/{saveId}` — 본인만, `BOX96-` 형식 강제, `rev`는 1부터 +1씩만, `updatedAt == request.time`
  - `seasons/{sid}/entries` — 누구나 읽기, **클라이언트 쓰기 금지**(Functions만)
  - `rooms/{rid}/messages` — 로그인·미차단, 1~200자, 3초 간격, 숨김/신고 필드는 관리자만
  - `reports` 생성만, `blocks/{uid}/list` 본인만
- 클라우드 세이브 골격은 `platform/cloud.js` + `platform/sync-core.js`(storageSet 래핑, 8초 디바운스, 백그라운드 시 즉시 업로드, rev 충돌 시 자동 덮어쓰기 대신 사용자에게 물음, 빈 세이브는 자동 업로드 안 함).

- **Auth**: 익명 로그인 또는 Google 로그인. `localStorage` 세이브와 충돌하지 않게 "기기 세이브 = 진실, 클라우드 = 백업"으로 시작하는 것이 안전.
- **Firestore 구조 제안**:
  - `users/{uid}` — 닉네임, 생성 시각, 최신 세이브 코드(`BOX96-...`), 시즌 번호
  - `rankings/{seasonNo}/entries/{uid}` — OVR·전적·재력 등 정렬용 숫자 필드만
  - `rooms/{roomId}/messages/{msgId}` — 톡방. 보안 규칙으로 `request.auth != null`, 길이 제한, rate limit 필수
- **외부 CDN 없음 원칙과의 충돌**: Firebase SDK는 어떻게든 필요합니다. ESM 파일을 `vendor/firebase/`에 복사해 자체 호스팅하면 빌드 없는 구조를 유지할 수 있습니다(REST 직접 호출은 실시간 리스너가 없어 톡방에 부적합). 클라우드 기능은 지연 로드해 오프라인 플레이에 영향이 없게 하세요.
- **업로드 훅 위치**: `save()`가 아니라 `storageSet`을 감싸세요(위 4절 참고). 5~10초 디바운스 + 앱이 백그라운드로 갈 때 즉시 업로드.
- **주의**: `UI.newLife`는 `storageSet(SAVE_KEY, '')`로 빈 세이브를 씁니다. 그대로 올리면 클라우드 백업이 날아가니, 빈 세이브는 히스토리 보존 후에만 반영하세요.
- **랭킹 치팅**: 클라이언트 계산값을 그대로 믿으면 안 됩니다. 다만 이 코드에서 쓸 수 있는 방어는 제한적입니다 — `sum16` 체크섬은 누구나 다시 계산할 수 있고, 엔진이 `Math.random` 기반(`rnd()` 82곳, `pick()` 54곳)이라 **서버에서 결과를 재현할 수 없습니다.** 현실적인 방법은 ① `entries` 직접 쓰기를 규칙으로 막고 Cloud Function만 허용, ② 함수가 세이브 코드를 풀어 OVR·전적을 **서버에서 직접 계산**, ③ 정합성 검사(능력치 1~99, `fights` 길이 = 승+패, `fights[].m` 단조 증가, 개월당 경기 수·성장 상한, 같은 run에서 수치 감소 시 되돌림으로 판정), ④ App Check(Play Integrity/App Attest/reCAPTCHA), ⑤ 제출 1분 1회 제한 + 상위 랭커 검토 큐. Cloud Functions는 Blaze 요금제(카드 등록)가 필요합니다.
- **톡방은 별도 기능으로 새로 만들어야 합니다.** 지금 인게임 "복싱 톡방"(`S.v97.talk`, 약 20091행)은 NPC 메시지 로그입니다. 실제 유저 채팅은 이름도 탭도 분리하고, 신고·차단·금칙어·약관 동의가 없으면 스토어 심사에서 반려됩니다(Google Play UGC 정책, App Store 1.2). 주인공이 중학생이라 미성년 이용자를 전제로 설계하는 게 맞습니다.

### 6-5. 출시 전 체크리스트

- [x] 세이브 마이그레이션(구버전 `version: 1` 세이브 로드) 회귀 테스트 — `tests/save` (8키 왕복, 빈 세이브, v9.6 형태 세이브)
- [ ] iOS/Android WebView에서 오디오 언락(첫 터치) 확인
- [ ] 모바일 세이프에어리어(`viewport-fit=cover`) 확인 — 이미 meta에 있음
- [ ] 광고는 **실계정 준비 후** 연결. 능력치를 현금으로 파는 상품은 만들지 않음
- [ ] 청소년 대상 게임 등급분류(국내는 게임물관리위원회 등급분류 필요 여부 확인)
- [ ] 개인정보 처리방침·이용약관 링크(스토어 필수)

계정·서명·정책 준비물 전체는 `docs/RELEASE-CHECKLIST.md`에 있습니다.

---

## 7. 라이선스 · 저작권

그림·사운드·코드 모두 이 프로젝트를 위해 제작된 자체 리소스입니다. 외부 라이브러리·폰트 파일을 포함하지 않습니다.
(폰트는 `Pretendard`, `Jua`, `Black Han Sans` 등을 `font-family` 이름으로만 지정합니다. **번들된 웹폰트가 아니므로** 그 폰트가 설치된 기기에서만 적용되고, 대부분의 기기에서는 `Apple SD Gothic Neo`·`Malgun Gothic` 등 시스템 폰트로 대체됩니다. 통일된 글꼴이 필요하면 폰트 파일을 `assets/`에 넣고 `@font-face`를 추가해야 합니다.)
(`package.json`의 npm 의존성은 개발·패키징 도구일 뿐, 게임 실행에는 쓰이지 않습니다.)

---

_빌드 표기: 게임 내 `v9.7`, 연출 레이어 `window.V98.ver = '9.8.0'`. 저장 포맷 버전: `save.version = 1` (변경 없음)._
