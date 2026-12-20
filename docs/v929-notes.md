# v9.29 — 사운드 3종 · 타이틀/지도/파츠 잔버그 수정

브랜치: `fix/v929-audio-ui-polish` (기준 `main` `146d395` = v9.28)
범위: 사운드(WebAudio) · 타이틀/지도 CSS · `eyes-round + serious` 눈썹 보정. 세이브(BOX96)·판정·경제·좌표·파츠 이미지 파일은 그대로.

## 1. [P1] BGM을 끄면 효과음까지 꺼지던 문제

- `index.html` `hitLayer(name)` 첫 줄의 `if (bgm.muted) return;` 제거. 이제 `SFX.isMuted()`(효과음 토글)만 본다.
- BGM 묵음(`boxing-life.bgm.v1`)과 효과음 묵음(`boxing-life.sound.v1`)은 별개 키다.
- 실측(헤드리스 Chromium, `Suspended` 없는 일반 경로 · `audio-probe.mjs`):
  - 전: BGM 묵음 상태에서 `SFX.play('punch')` → mp3 1회, 합성 레이어 **0**(가드브레이크도 0).
  - 후: BGM 묵음 상태에서 `SFX.play('punch')` → mp3 1회, `hitLayer('guardbreak')` 합성 피크 **0.345**.
  - 반대: SFX 묵음 상태에서 `BGM.lobby()` → BGM 피크 0.103(전 0.032), 효과음(mp3·합성·임팩트) 0.

## 2. [P1~P2] iOS·모바일 웹뷰 `AudioContext.resume()` 누락 경로 + V921 별도 컨텍스트 통합

- V921은 자체 `AudioContext`(`var AC` + `ac()`)를 만들어 `destination`에 직결하고 있었다 → **V921에서 컨텍스트를 아예 만들지 않고** V922 합성음 `V922.impactSound(kind)`로 위임. `V922.impactSound`(=`impactLayer`)는 같은 `AC`·`sfxGain`·`master`·리미터를 지나간다. `V921.impact`·`V921.audio` 계측은 헤드리스에서도 그대로 남는다.
- `acResume(c)` 헬퍼 추가 → 다음 흐름에서 `state === 'suspended'`면 `resume()` 호출:
  - `bgmUnlock()` — 이제 **이미 unlocked여도** 제스처(`pointerdown/touchstart/keydown` capture)마다 resume 한다(백그라운드 복귀 뒤 첫 터치 구제).
  - `bgmStart()` · `bgmToggle()`(켤 때) · `visibilitychange`(보일 때) · `acNow()`(hitLayer·impact 경유).
- 실측(suspended 시뮬레이션 `audio-probe.mjs ... suspend`):
  - 첫 터치가 `data-nosfx` 버튼(타이틀 소리 토글)이어도 `resume()` 호출 4회, `state: suspended → running`. (전: resumes 0, suspended 유지)
  - `AC.suspend()` → `visibilitychange` → resume 1회, running.
  - 다시 `AC.suspend()` → 터치 → resume, running.
  - 전체 실행에서 생성된 AudioContext: 전 **2개** → 후 **1개**.

## 3. [P1~P2] 효과음 이중 재생·클리핑 + BGM/SFX 음량 밸런스

### 3-1. 이중 레이어 제거
- `SFX.play(name)` → 래퍼 → `onSfxEvent` → `hitLayer(name)` 구조라 mp3가 있는 이름(punch/heavy/bell/whoosh/crowd)은 mp3 + 합성 레이어가 **동시에** 울렸다.
- `HAS_SAMPLE` 목록(mp3 12종)은 `hitLayer`가 합성을 만들지 않는다. 합성 전용(guard·guardbreak·dodge·crit·finish)만 합성 레이어가 울린다.
- 실측(전 → 후): `SFX.play('punch')` 합성 피크 0.142 → **0**(mp3 1회는 그대로), `heavy` 0.258 → **0**, `bell` 0.189 → **0**. 합성 전용은 유지: guard 0.198 · guardbreak 0.345 · dodge 0.228 · crit 0.200 · finish 0.600.

### 3-2. KO 시 heavy 중복
- `SFX` 모듈에 직전 재생 기록(`recent(name, ms)`)을 두고 ① `play()`가 **같은 이름을 40ms(같은 틱) 안에 두 번** 요청받으면 한 번만 낸다 ② `fxKO()`는 450ms 안에 `heavy`가 이미 울렸으면 다시 울리지 않는다.
- KO 실제 순서 재현(`heavy` → 같은 틱 `heavy`(ko) → 260ms `fxKO` → 160ms `crowd` + `impact('ko')`):
  - 전: `heavy.mp3` **3회** + `crowd.mp3`, osc 4 · bufSrc 6, ctx 2개
  - 후: `heavy.mp3` **1회** + `crowd.mp3`, osc 1 · bufSrc 1, ctx 1개

### 3-3. 리미터
- `acInit()` 출력 사슬: `sfxGain(0.7) / bgmGain → master(0.9) → DynamicsCompressor(threshold -6dB · knee 0 · ratio 20 · attack 0.001 · release 0.12) → WaveShaper 천장(±0.96) → destination`.
- Chromium `DynamicsCompressorNode`는 메이크업 게인(≈×1.48)이 붙고 첫 1~2ms엔 넘칠 수 있어(실측 1.16), 0.96을 넘는 순간만 누르는 WaveShaper를 뒤에 둔다(그 아래는 그대로 통과).
- 스트레스(같은 순간에 `hitLayer('guardbreak')`×12 + `impact('ko')`×3 + `hitLayer('finish')`×6):
  - 전: 피크 **3.336** → 후: **0.960** (천장), 다른 실행 0.945~0.96.
- 개별 피크 후: impact justguard 0.274 · counter 0.356 · ko 0.476 (전: 0.285·0.427·0.582, destination 직결 ctx 2개)

### 3-4. BGM 음량
- `BGM_LEVEL = { lobby: 0.29, match: 0.24 }` (전: 0.09 / 0.11). 한 루프 전체(로비 14s · 경기 9s) 최대 피크 실측:
  - 전: lobby 0.0412 · match 0.0941 (2.6s 창으로는 0.0245 · 0.0344)
  - 후: **lobby 0.1966 · match 0.2053** (목표 0.18~0.24 범위)

## 4. [P2] 타이틀·생성 화면 소리 버튼 TypeError

- `UI.sound` 래퍼(v9.3, index.html `UI.sound = function (fromSet)`)에서 `if (!S) return;` — 타이틀·캐릭터 생성 화면은 `S === null`이라 `renderHome()`이 `ensureState(null)` → `S.styleId`에서 `TypeError`가 났다. 버튼 아이콘은 원래 `UI.sound` 안의 `refreshSoundButtons()`가 이미 바꾼다.
- 실측: 타이틀 소리 버튼 탭 시 `pageerror` 1건 → **0건**. 생성 화면 `.hub-tool[data-nosfx]` 탭도 에러 0.

## 5. [P2] 모바일(390×844) 타이틀 부제가 캐릭터에 가림

- `@media (max-width: 999px){ .title-sub{max-width:calc(100% - 168px); word-break:keep-all} }` — 오른쪽 `.title-rig`(168px) 자리만큼 부제 폭을 비운다(PC 1000px+ 규칙은 그대로).
- 실측 390×844: `.title-sub` ∩ `.title-rig` **140×43.8px(6,125px²) → 0px²** (sub right 200 / rig left 228). 360×740도 0, 가로 넘침 0(docW 390 = vw 390).

## 6. [P3] 지도 '나의 카드' 3열 텍스트 짤림 + `eyes-round` + `serious` 눈썹 보정

### 6-1. `.mp-kv`
- `.mp-kv div{min-width:0}` · `.mp-kv b{line-height:1.3; word-break:keep-all}` · v915 출생 특성 값 `white-space:nowrap; overflow:hidden; text-overflow:ellipsis` → `normal/visible/clip + keep-all`.
- 실측(390×844, 나의 카드):
  - 출생 "대한민국 · 목포 · 6분위": 전 "목포"가 두 줄로 쪼개짐(2줄) → 후 1줄.
  - 출생 특성 "대한민국 · 야간형": 전 `ellipsis` scrollWidth 85 > clientWidth 78(…) → 후 78 = 78, 2줄 줄바꿈("대한민국 ·" / "야간형").

### 6-2. eyes-round + serious
- `brow-serious`는 `eyes-sharp` 기준 그림(겹침 0)이라, 키가 큰 `eyes-round`(top 286 vs 297)와 함께 쓰면 눈꺼풀 윗선을 침범(알파>40 기준 645px; 점검 보고서 621px).
- CSS 한 줄: `.rig.art.w2 .art-anim .v925-head[data-eyes="round"][data-brow="serious"] .v925-b-serious{transform:translateY(-5.4%)}` (= 27.6/512 위로). 파츠 이미지 변경 없음.
- 실측(실제 리그 DOM의 계산 transform −27.53단위): 겹침 **645 → 0**. `eyes-sharp + serious`는 transform `none`, 겹침 0 유지.

## 7. 검증

- 새 회귀 테스트 `tests/e2e/v929.test.mjs` **7건** (전부 수정 전 main에서 실패 · 수정 후 통과 확인).
- 전체 스위트 **164/164 통과** (기존 157 + 신규 7; `v914fix` 포함 이번 실행에서 flake 없음).
  - save/platform/electron + birth/custom-look/hitfeel/map2d 39 · p0/p2-scenes/sprint2/v910/v913 51 · v914/v914fix/v918/v919/v920/v921 33 · v922/v923/v926/v927/v928 29 · smoke/v929 12.
- 증빙: `/workspace/downloads/boxing-v929-fix/` (before-* · after-* 스크린샷, `before-report.json` · `after-report.json`), 계측 `/workspace/work/boxing-v929-fix/audio-probe-*.json`.

## 8. 머지 후

- 폰 미니앱은 머지 후 기존대로 `tools/boxing-miniapp-sync.py`로 동기화하면 된다(신규 파일 없음).
- 실기기(iOS Safari)의 체감 음량·음색은 헤드리스 시뮬레이션으로 검증한 상태 머신·파형 피크 기준이다.
