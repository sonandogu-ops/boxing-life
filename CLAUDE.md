# CLAUDE.md — 링 위의 계절 (boxing-life)

이 파일은 이 저장소에서 코드를 고칠 때(Claude Code 포함) 반드시 지킬 규칙입니다.
**여기 적힌 금지선을 넘는 변경은, 기능이 좋아 보여도 하지 마세요.**

---

## ⚡ 바로 게임 실행·확인하기 (Claude Code 미리보기)

- **로컬 서버 실행**: `npm run serve` (`node tools/static-server.mjs . 8080` → `http://127.0.0.1:8080`)
- `.claude/launch.json`에 미리보기 설정이 들어 있어 Claude Code 미리보기 패널에서 **바로 게임을 띄워 플레이·확인·수정**할 수 있습니다(모바일 세로 **390×844** 기준).
- **최신 레이어(v9.33~v9.40)**: `tools/v93x.{css,js}`를 고친 뒤 `python3 tools/v93x-embed.py`로 `index.html`에 임베드합니다.
  - v9.43 코칭 스태프 4인(`tools/v943.*`, 초상 `assets/v943/`)은 따로 `python3 tools/v943-embed.py`. 급여·승급금·효과 수치는 `V943.BAL` 한 곳, 저장은 `S.v943`에만. 실제 훈련은 `applyMonth`가 아니라 `doAction`/`doActionSilent`로 돈다(셋 다 감쌌다)
  - v9.42 상대 풋워크·넉백/코너·강공격 예고·퍼펙트 카운터(`tools/v942.*`)도 따로 `python3 tools/v942-embed.py`. 수치는 `V942.FOOT/RING/TELL/PARRY` 한 곳, 엔진(`v96js`)은 `V96.hk` 로만 부른다. 저장값 없음
  - v9.41 뽑기 포털·합성·폭발 연출·글러브 착용 색(`tools/v941.*`)은 따로 `python3 tools/v941-embed.py`로 임베드합니다. 확률은 `V941.CAPS` 한 곳, 저장은 `S.v941`에만
  - v9.40 시합 화면·선수 XP·1장 가이드(`tools/v940.*`, 선수 포즈 그림은 `tools/v940-art.py` → `assets/v940/fight/`). XP·보상 수치는 `V940.XP` 한 곳, 저장은 `S.v940`에만
  - v9.38 첫인상(출생 화면·내 선수 만들기·3스텝 안내·컷신·용어 풀이·히든 특성, `tools/v938.*`) · v9.37 집안·부동산(`tools/v937.*`) · v9.36 UI 통일/아이콘/미트/출시 뼈대(`tools/v936.*`) · v9.35 애인 버프(`tools/v935.*`) · v9.34 비주얼/미트(`tools/v934.*`) · v9.33 프로필/도감(`tools/v933.*`)
- **브랜치 규칙**: `main`에 직접 푸시·머지하지 말고 PR을 열어 확인 후 머지합니다.

---

## 0. 저장소 한눈에

| 경로 | 내용 |
| --- | --- |
| `index.html` | 게임 전체(약 2.3만 줄). 빌드 없이 이 파일 하나로 돈다. 2D(SVG+CSS) |
| `assets/` | 그림·소리·파츠 시트. 체육관별 배경 `bg-gym`, `gym-rise`, `gym-school`, `gym-steel` (+ `*-in`), 코치 초상 `coach-npc`, `coach-rise`, `coach-school`, `coach-steel` |
| `platform/*.js` | 네이티브(Capacitor)·클라우드·코덱. `npm run sync` 시 `www/index.html` 에만 주입 |
| `electron/` | PC(Electron) 런처. `app://` 표준 스킴, CSP 고정 |
| `tests/` | `save/` `platform/` `electron/` `e2e/` (node:test + Playwright) |
| `docs/` | 플레이테스트·릴리스 체크리스트·화면 캡처 |

빌드 도구 없음. `index.html` 을 직접 고치고, `npm run sync` 는 모바일/PC 패키징 때만.

---

## 1. 메인 `<script>`(4200~17429행)는 쪼개지 않는다

메인 스크립트 안에는 **같은 이름의 최상위 `function` 선언이 38개 중복**되어 있고,
**뒤쪽 선언이 앞쪽 선언을 덮어씁니다.** 그래서

- 앞쪽(죽은) 사본만 고치면 **아무 일도 일어나지 않습니다.**
- 파일을 분할하거나 선언 순서를 바꾸면 어느 사본이 이기는지가 달라져 **조용히 회귀**합니다.
- 같은 이름이 두 번 나오면 **반드시 뒤쪽(더 큰 행 번호)이 실제로 도는 코드**입니다.
  단, `index.html` 뒤쪽의 v9.x 레이어(`v95js`·`v96js`·`v97js`·`v99fix`·`v913js` 등)가
  `window.foo = function () { var _o = foo; ... }` 로 한 번 더 감싸는 경우가 있으니
  **`grep -n "var _.*= <이름>" index.html` 로 래퍼가 있는지 먼저 확인**하세요.

### 중복 선언 38개 (v9.13 기준 행 번호, 앞 → 뒤)

```
adultIncome          5035 / 10912
applyMonth           4695 / 9717
arenaShell           7050 / 10001
armAuto              10049 / 12933
beginMatch           4802 / 11722
bodyOf               8709 / 10378
compName             5071 / 12327
ensureState          8756 / 10404
finishMatch          7258 / 12383
flashHit             4339 / 10076
hpBlock              7039 / 9983
levelForSeason       5066 / 12315
loadSave             4368 / 8790
makeOpponent         5055 / 12337
newState             4584 / 4621
nextMilestone        8876 / 10892
nextQueue            6932 / 12821
openMoney            6181 / 9855
pickAnswer           7762 / 9660
pickGym              7769 / 9673
pickTrainingSheet    6315 / 9188 / 10778
recommendedTraining  6309 / 10877
refreshFightUI       10061 / 12934
renderByTab          7693 / 10092
renderCreate         5965 / 9604 / 11588
renderHome           6057 / 9018 / 11113
renderMatchStart     7115 / 11823
renderPlayer         6231 / 9290
rivalDue             8460 / 12369
saveName             7753 / 9649
showEvent            6942 / 12831
skipRound            10070 / 12239
startComp            7008 / 12362
startCreate          7747 / 9598 / 11572
tacticsPanel         7100 / 10027
trainMulFor          4684 / 9704
v7TrainBody          13342 / 14369
wclassIndex          8720 / 10373
```

행 번호는 편집할 때마다 밀립니다. **번호를 믿지 말고 이름으로 찾으세요:**

```bash
# 이름이 나오는 모든 자리(선언 + 래퍼 + 호출) 확인
grep -n "function renderHome" index.html
grep -n "renderHome = function" index.html
grep -n "var _.*= renderHome" index.html
```

- 고칠 때는 **가장 뒤에 있는 활성 구현**을 고치고, 앞쪽 사본은 건드리지 않습니다.
- 새 이름을 만들 때 위 목록의 이름을 재사용하지 마세요(중복이 39개가 됩니다).
- `index.html` 을 여러 파일로 쪼개는 리팩터링은 **금지**. 필요하면 레이어를 하나 더 얹습니다.

---

## 2. 확장은 "래핑"으로만 (전역 함수 패턴 고정)

새 기능·버그 수정은 메인 스크립트를 다시 쓰지 않고, **맨 끝에 레이어를 하나 더** 붙입니다.
이미 `v99fix`(v9.9), `v913`(v9.13) 레이어가 같은 방식입니다.

```html
<script id="v914js">
(function () {
  'use strict';
  if (window.__v914) return;          /* 두 번 실행 금지 */
  window.__v914 = true;

  var _orig = window.foo;             /* 원본 보관 */
  window.foo = function () {          /* 전역 함수 교체 */
    var r = _orig.apply(this, arguments);
    /* ... 덧붙이기 ... */
    return r;
  };
  if (window.UI && UI.foo) UI.foo = window.foo;   /* UI.* 로도 불리면 함께 */
})();
</script>
```

규칙:

- 원본은 **반드시 `_orig` 로 잡고 `apply(this, arguments)`** 로 부릅니다. `call` 로 인자를 손으로 옮기지 마세요.
- 반환값이 있는 함수(`actionOdds`, `portraitHTML` 등)는 **원본 반환값을 그대로 돌려줘야** 합니다.
- 레이어는 `index.html` 맨 끝, `<!-- V993DE -->` 앞에 둡니다(로드 순서 = 나중이 이김).
- CSS는 `<style id="v914css">` 로 따로. 기존 규칙을 지우지 말고 **더 구체적인 선택자로 덮습니다.**
- 세이브에 새 필드를 넣을 때는 `if (!S.v914) S.v914 = {}` 처럼 **없으면 만든다**(옛 세이브 호환).
- `S.flags.*` 에 임시 값을 넣었다면 **쓴 뒤 지웁니다**(안 지우면 다음 달에도 남습니다).

---

## 3. 절대 건드리지 않는 것 (제품 규칙)

### 3-1. 세이브 `BOX96`
- 저장 포맷·체크섬(`BOX96-` 접두사 + 본문 + 체크섬)을 **바꾸지 않습니다.** 바꿔야 하면 마이그레이션을 먼저.
- `localStorage` 키 10개 구성과 `CODE_KEYS` 8개를 바꾸지 않습니다(`tests/save` 가 지킵니다).
- 마이그레이션(`tlMigrate`, `talkMigrate`, `S.birth === null`, `v910*`, `v99*`)은 **멱등**이어야 합니다.
  두 번 실행해도 데이터가 한 번 더 변형되면 안 됩니다. 새 마이그레이션은
  `if (!S.vNNN.someFlag) { ...; S.vNNN.someFlag = 1; }` 처럼 **한 번만** 표시를 남기세요.
- 옛 세이브(birth 없음 / v9.6 / v9.7 필드 없음)가 그대로 열려야 합니다. `tests/e2e/birth.test.mjs`,
  `tests/save/save.test.mjs` 가 이걸 검사합니다.

### 3-2. 돈
- **게임 머니만** 씁니다. 현금 결제로 능력치·인연·승리를 파는 상품 금지(스페셜 팩도 게임 머니).
- 광고 보상은 테스트 ID로만(실서비스 ID 하드코딩 금지).

### 3-3. 에셋
- **넥슨·메이플스토리 에셋 금지.** 외부 게임/작가 그림을 가져오지 않습니다.
- 새 그림은 이 저장소용으로 만든 것만(`assets/` 규칙: 1200×675 내외 JPEG q82).

### 3-4. 2D
- `ENABLE_3D: false` 를 유지합니다. 3D 자산·로더는 로딩만 늘립니다(`v99load3d` 는 꺼진 상태 전제).
- 시합 연출은 v9.8 파티클 캔버스 1장 + SVG 리그로만. 새 캔버스를 추가하지 마세요.

### 3-5. 미성년 서사
- 학생 시기(13~18세) 인연은 **절대 선정적으로 그리지 않습니다.**

---

## 4. 고친 뒤 반드시 돌리는 테스트

Chromium 의존 라이브러리가 저장소 밖(`/workspace/.libs`)에 있습니다. **아래 두 줄을 먼저 실행**하세요.

```bash
export PATH=/workspace/.libs/node-v26.15.0-linux-x64/bin:$PATH
export LD_LIBRARY_PATH=/workspace/.libs/lib/lib/x86_64-linux-gnu:/workspace/.libs/lib/usr/lib/x86_64-linux-gnu:/workspace/.libs/gfx/lib/x86_64-linux-gnu:/workspace/.libs/extra/lib/x86_64-linux-gnu:/workspace/.libs/gfx/usr/lib/x86_64-linux-gnu
```

### 최소 (P0 를 고쳤을 때)

```bash
node --test --test-concurrency=1 tests/e2e/p0.test.mjs tests/e2e/birth.test.mjs tests/e2e/v913.test.mjs
```

### 전체 (`npm test` 와 같은 구성)

```bash
npm test
# = node --test --test-concurrency=1 "tests/save/*.test.mjs" "tests/platform/*.test.mjs" \
#   "tests/electron/*.test.mjs" "tests/e2e/*.test.mjs"
```

- 전체는 **5~6분** 걸립니다. 한 번에 300초를 넘기면 파일 묶음으로 나눠 돌리세요.
- 기준선(v9.13): **76 tests / 76 pass**. 하나라도 줄면 회귀입니다.
- 새 버그를 고칠 때는 **그 버그를 재현하는 테스트를 먼저** `tests/e2e/` 에 추가하세요(파일명 `v9NN.test.mjs`).
- 스크린샷이 필요하면 `node tools/shots.mjs <출력폴더>` 또는 Playwright 로 직접.

### 시합·연출을 건드렸다면

```bash
node --test --test-concurrency=1 tests/e2e/hitfeel.test.mjs tests/e2e/smoke.test.mjs
```

---

## 5. v9.13 에서 고친 P0 (참고)

| 버그 | 고친 자리 |
| --- | --- |
| KO 경기 채점표가 19:19 세 장 + 빈 패널 | `v96 ko()` 가 `M.koAt`(라운드·경기 시계) 기록, `renderReportV5` 가 "KO승 R3 1:23" 표시 |
| 라이즈를 골라도 대성 체육관 배경·대사 | `GYM_ART`/`gymBG`/`gymScene`/`gymCoachImg`, 로비·오프닝·훈련 장면, 코치 호칭 `gymTitle()` |
| PC에서 장비·방 화면 90~190px | `v913css` — 세로 flex 안 `margin:auto` 가 폭 늘어남을 막던 것 |
| HP 35에서 자동 훈련 → 허리 부상 | `recommendedTraining`/`skipSeason`/`quickFillRemaining` — HP<50 이면 휴식 + 경고 |
| 출생 도시 변경 시 소득 재굴림, `/10`, 분위 문구 | `UI.birthPickCity` 가 분위 유지, `decRange`, 카드 표기 |
| 보상 후 코치 말풍선이 한 달 남음 | `v913js` `coachRefresh()` (보상 직후 문장 교체) |
| 결과 카드가 연타로 즉시 닫힘 | `v913js` 결과 카드 0.6초 입력 잠금 |
| 출생 첫 돈 극단값 | `TIERS` 3~4분위 40,000 / 10분위 400,000 |
