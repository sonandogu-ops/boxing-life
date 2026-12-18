# v9.25 — 고정틀 투명 레이어(clean rig) 전체 파츠 양산 · 적용 · 배포

브랜치: `feat/v925-clean-rig-parts`
기준: `main` c03981f (v9.23.0, PR #16 머지 후) · 사용자가 승인한 v0.2 고정틀 투영 파츠 시안(`downloads/boxing-clean-rig-preview/`) 계승
범위: 캐릭터가 나오는 **모든 화면을 512×512 고정틀 RGBA 투명 레이어 합성 하나로 통일**하고, 옛 우회(입·눈 지우개 타원,
`.headg` 좌표 밀림 보정, `FP_SVG` 얼굴 포인트, 턱 그림자 `.lch`, 동그란 눈 `.l8` 덧그리기)를 제거했다.
세이브(BOX96)·판정·경제 로직은 그대로(표시 전용).

## 1. 고정틀 표준 (v0.2 계승)

- 모든 파츠 **512×512 px · RGBA · 원점 (0,0) 공통** — 이동·스케일 보정 없이 그대로 겹치면 100% 맞물린다.
- 300×520 리그 위 배치: `.v925-head` = `left 1.897% · top -5.935% · width 94.549% · height 54.548%`
  (= 512 캔버스를 0.554배 → 283.65 px 상자, 좌상단 (5.69, −30.86)). 옛 코 기준점 (133,177)과 정확히 같은 자리.
- 앵커·bbox·면적은 `assets/v925/rig.json` 참고 (512 좌표).

| 분류 | 파츠 (assets/v925/*.png) | 비고 |
| --- | --- | --- |
| 피부 3톤 민낯 두상 | `skin0` 밝음 · `skin1` 보통 · `skin2` 구릿빛 | `base-head-clean`을 옛 v92 톤 팔레트로 채색(외곽선은 그대로) · 초록 화면 테두리 제거 |
| 눈 3종 | `eyes-sharp` · `eyes-round` · `eyes-sleep` | `eyes-sharp`·`brow-normal`의 1~2px 베이지 AA 테두리를 매팅(피부색 역혼합)으로 제거 → 3톤 모두 깨끗 |
| 눈썹 2종 | `brow-normal` · `brow-serious` | |
| 입 5종 | `mouth-smile` · `mouth-laugh` · `mouth-serious` · `mouth-awkward` · `mouth-sleep` | 모두 같은 입 앵커(512 기준 중심 257.8,392.5 부근). awkward·sleep 신규 생성 |
| 헤어 5종 | `hair0` 기본 흑발 · `hair1` 은발 언더컷 · `hair2` 레드 브라운 스파이키 · `hair3` 블루 블랙 쉼표 · `hair4` 골드 블론드 올백 | 기존 게임 헤어 5종 스타일. `hair1`~`hair3` 신규 생성(민낯 두상 편집 → 차분 마스크 추출). `--p2-hair` 필터(권역 NPC 머리색)는 `.v925-hair` 레이어에 그대로 연결 |
| 얼굴 아이템 5종 | `face1` 콧등 반창고 · `face2` 아이블랙 테이프 · `face3` 뺨 흉터 · `face4` 별 타투 · `face5` 다크 선글라스 | `face2`~`face4` 신규 생성. `face5`는 옛 `fp-sun` 셀·SVG 대신 고정틀 파츠 |

전 파츠 모서리 알파 0 · 512×512 확인, 파일당 1.6~120KB(총 ≈ 1.0MB).

## 2. 게임 코드 적용 (`index.html`)

- **`V925` / `v925HeadHTML()`**: 머리 파츠 묶음(피부·눈 3·눈썹 2·입 5·헤어·아이템)을 모두 `(0,0)`에 겹쳐 두고
  `.v925-head[data-eyes|data-brow|data-expr]` 로 표시 레이어만 고른다(JS 로 얼굴을 덧그리지 않는다).
- **`artOf2`**: 몸통(v92 `base-*`·`out-*`·`glv-*`·`shoe-*`) + `v925HeadHTML()` + 왕관(v92 `crown`) + 헤드밴드(`bandSVG`).
  로비·선수 카드·증명사진(`lookPortraitHTML`)·미니 아바타·시합(`fme`)·상점 미리보기 등 전부 이 함수 하나를 쓴다.
- **`p2Rig` (v916)**: 같은 `v925HeadHTML()` 로 합성하고 `expr`(default/smile/laugh/serious/awkward/sleep)을
  레이어 교체로 표현한다. 대화창 흉상(`P2.bust`), 스토리 카드 흉상, 가족·친구·휴식·식사 장면이 모두 여기를 쓴다.
  표정 기호는 볼 홍조·식은땀·반짝임 같은 **얼굴을 가리지 않는 기호만** 남겼다(`p2ExprGlyphSVG`).
- **`.v99-emo`(`assets/v99/expressions.js`)**: `.headg` → `.v925-head`. 표정(smile/panic/serious)에 맞춰
  머리 레이어의 눈썹·입(data-brow·data-expr)도 함께 바꾼다. 집중선·식은땀 기호 좌표를 새 얼굴에 맞춤.
- **제거한 옛 우회**: `FP_SVG`·`FP_OF_ITEM`·`HEAD_NORM`·`hairCell`·`chinShadowSVG`/`CHIN_TONE`·`roundEyesSVG`/`EYE_SPOT`·
  `mouthPatch`/`facePatch`/`mouthMove`/옛 `exprSVG`(입 덧그리기) · `.headg`·`.lch`·`.l8`·`.lf` 레이어.
- 헤드밴드(`bandSVG`)는 v9.24에서 좁힌 좌표(폭 96px·이마 위)를 그대로 유지했다.

### 옛 v92 아틀라스 목선 정리 (`assets/v92/parts*.webp` · `base-*.webp`)

- 새 두상이 옛 얼굴보다 턱 부분이 좁아 드러나던 **옛 턱 밑 경계 띠(base-* 179px)** 를 바로 아래 목 피부색으로 채웠다.
- 의상 9종(`out-t1~t5`, `out-s1~s4`) 상단 목선에 떠 있던 **옛 턱·머리카락 잔선**(고립 성분 < 120px)을 지웠다
  (t1 33px · t2 112~138px · t4 79px · s1 17px · s3 6px).
- `base-*`·`parts0~2.webp` 는 lossless WebP 로 다시 저장했다.
- 전 의상 × 새 두상 합성 확인: 목과 턱이 자연스럽게 이어지고 잔선 없음.

## 3. 검증

- **단위·e2e 테스트**: `npm test` 전 파일 — 138건 중 137건 통과.
  유일한 실패 `smoke.test.mjs` "프레임 시간 CPU×4" 는 **변경 전 main(c03981f)에서도 같은 값(33.3/16.8)으로 실패**하는
  환경(헤드리스 소프트웨어 렌더) 문제로 이번 변경과 무관함을 baseline worktree 로 확인했다.
- 새 회귀 테스트 `tests/e2e/v923.test.mjs` (v9.25):
  ① 파츠 23종 512×512·모서리 투명·모든 머리 레이어가 상자 (0,0) 합성(15조합)·표정 data-* 교체·옛 우회 제거·피부 3톤 실측·입 5종 픽셀 차이
  ② 외형 커스텀 증명사진(v925 파츠·헤어 5종·눈매·피부톤)
  ③ 얼굴 아이템 face1~5(제자리·얼굴 밖 불변)
  ④ `.v99-emo` 기호 · 표정 연동(로비·시합 fme만, 상대 제외)
- 수정 테스트: `custom-look`(v925 헤어·피부 레이어) · `p2-scenes`(v925-head·표정 레이어·감은 눈) · `v910`(미니 아바타 v925).
- **스크린샷** `/workspace/downloads/boxing-v925-clean-rig/` (모바일 390×844 · PC 1280×800):
  `mobile|pc-01-lobby`, `02~04-look-*`(피부 3톤×헤어·눈매), `05-combos-skin_hair`(3×5), `05-combos-eyes_items`(눈 2×아이템 6),
  `06-player-card`, `07-dialogue-busts`(미소/진지/활짝), `08-dialogue-scene`, `09-bed-rest`(감은 눈), `10-match`.
  다시 뽑기: `node tools/shots-v925.mjs <출력폴더>`.

## 4. 폰 미니앱

- `tools/boxing-miniapp-sync.py`: `assets/v925/*.png` 23장을 전부 data URI 로 `index.html` 안에 싣고
  `V925.url` 을 `mbImg()` 경유로 바꾼다. 새 파일은 미니앱 폴더에 복사하지 않아 **79파일 유지(≤80)**.
- 바뀐 `assets/v92/parts*.webp`·`base-*.webp`·`assets/v99/expressions.js` 는 미니앱 폴더에도 복사한다.
