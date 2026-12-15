# v9.13 — P0 버그 8건 + CLAUDE.md 작업 노트

브랜치: `fix/v913-claude-md-and-p0`
기준: `main` 75f07dc (v9.12)
범위: **P0 8건만**. P1(첫 세션 몰입·타격감)·P2(그림체)·Sprint 2(1~2분위 후원 이벤트, 9~10분위 홈짐 효율, 해외 출생국 플레이버)는 손대지 않았다.

## 한 일

| # | 버그 | 원인 | 고친 곳 |
| --- | --- | --- | --- |
| P0-1 | KO로 끝난 경기 채점표가 `19:19` 세 장 + 큰 빈 패널 | 채점은 라운드가 끝날 때만 쌓이는데 KO 리포트가 그 합계를 "판정표"처럼 보여 줬다. 라운드 2개만 끝나고 KO가 나면 세 심판 모두 19:19가 흔했고, 1라운드 KO면 `0:0` + 빈 "라운드 체력" 줄이 남았다 | `v96 ko()` 가 `M.koAt{round, clock}` 을 남기고 KO 순간 HP를 `hpLog` 에 넣는다. `renderReportV5` 는 KO/TKO면 채점표 대신 **`KO승 R3 1:23`** + "심판 판정 전에 끝난 경기 · 2라운드까지 유효타 32 : 38" 을 쓴다. 판정 경기는 기존 채점표 그대로 |
| P0-2 | 라이즈를 골라도 대성 체육관 배경·관장 대사 | 로비 `<img src="assets/bg-gym.jpg">` 하드코딩, 오프닝 마지막 컷도 `intro-gym.jpg` 고정, 코치 이름이 `최 코치님` 하드코딩, 미션 노트 제목이 "코치님의…" 고정 | `GYM_ART` + `gymBG()/gymScene()/gymTitle()` 추가. 로비·`body.v7` 배경, 오프닝 마지막 컷, 훈련/이야기 장면(`actScene`), 코치 이름·호칭, 미션 노트·배지 문구가 **고른 체육관**을 따른다. 새 그림 8장 — 배경 5(`gym-rise`, `gym-school`, `gym-steel`, `gym-rise-in`, `gym-steel-in` · 1200×675 JPEG q82) + 코치 초상 3(`coach-rise`, `coach-school`, `coach-steel` · 320×320 JPEG q84). 코치 초상은 로비 패널·미션 배지·훈련 화면에 함께 쓰인다 |
| P0-3 | PC에서 장비·방 화면이 90~190px로 쪼그라들고 제목 잘림 | `.v8-rm{max-width:960px; margin:0 auto}` 의 **가로 auto 마진**이 세로 flex 안에서 cross축 stretch를 막아 내용 폭(≈182px)으로 줄었다 | `v913css` — 1000px 이상에서 `.v8-rm{width:100%}` + `.page{align-items:stretch}`, 방 정보 줄도 넓은 화면용 2열로 |
| P0-4 | HP 35에서 "다음 진행" 자동 훈련 → 허리 부상 | `recommendedTraining()` 이 피로 68 초과에서만 휴식 → HP 35(피로 65)에서 근력(허리 부상 계열)을 추천 | HP<50이면 추천은 휴식. `skipSeason()`·`quickFillRemaining()` 은 HP<50 구간의 AP를 휴식으로 채우고 `AUTO REST` 토스트 + 월간 결산서에 "자동 휴식" 줄 |
| P0-5 | 출생 화면: 도시를 바꾸면 소득 재굴림, `/10` 분자 누락, 분위 문구 | `B.direct(cc, city)` 가 dec 없이 호출돼 `mk()` 가 새로 굴렸다. 표기는 `<span class="x">/10</span>` | `UI.birthPickCity` 가 현재 분위를 넘긴다(시각만 새로 뽑음). `"4/10"`, `decRange(10)="소득 상위 10%"`, `decRange(1)="소득 하위 10%"`, 안내 문구 수정 |
| P0-6 | 보상 후 코치 말풍선이 한 달 남음 | 시트를 닫을 때 로비가 다시 그려지지 않으면 `#v7ctxt` 가 옛 문장 그대로 | `v913js` `coachRefresh()` — 보상 직후 말풍선 문장·배지 점·진행도를 그 자리에서 갱신 |
| P0-7 | 결과 카드가 스페이스·엔터 연타로 즉시 닫힘 | 결과 카드(`#v7res.on`)는 "레이어 추가"가 아니라 클래스 변경이라 0.28초 범용 잠금이 걸리지 않았다 | `v913js` — 카드가 뜬 순간부터 **0.6초** 클릭·스페이스·엔터 잠금(범용 잠금과 별개 시계) |
| P0-8 | 출생 첫 돈 극단값 | 4분위 22,000원 / 10분위 900,000원(41배) | `TIERS` 3~4분위 40,000원 / 10분위 400,000원(10.9배). 5~6분위 중간값은 그대로 |

## 검증

- 새 회귀 테스트 `tests/e2e/v913.test.mjs` 9개 (P0-1은 실제 시합 KO까지 포함)
- 기존 테스트: 67개 → **76개 전부 통과**
  ```
  export LD_LIBRARY_PATH=/workspace/.libs/lib/lib/x86_64-linux-gnu:/workspace/.libs/lib/usr/lib/x86_64-linux-gnu:/workspace/.libs/gfx/lib/x86_64-linux-gnu:/workspace/.libs/extra/lib/x86_64-linux-gnu:/workspace/.libs/gfx/usr/lib/x86_64-linux-gnu
  npm test
  ```
- 전후 스크린샷: `downloads/boxing-v913-p0/before` · `after` (로비 대성/라이즈/강철, PC 방, KO 리포트, 출생 카드)

## 남긴 것 (다음 단계)

- P1: 튜토리얼 스파링·첫 대회 시점, 타격감(히트스톱·스미어·밀림), 경기 후 관장 대사, AUTO 밸런스, 감량 러닝 미니게임
- P2: 가족·휴식 장면 그림, 표정/흉상, 로비 외형 진입 버튼
- Sprint 2: 1~2분위 후원·장학 이벤트, 9~10분위 홈짐 효율(현재 초기 자금만 완화), 해외 출생국 플레이버, 은퇴 결산 카드
- Sprint 3: `save-migration`, `economy-edge`, `mobile-viewport` 테스트
- P0-2에서 이벤트 본문의 "관장님" 호칭(수십 군데)은 그대로 뒀다. 체육관별 호칭으로 바꾸려면 카드/이벤트 텍스트를 한 번에 치환하는 작업이 따로 필요하다
