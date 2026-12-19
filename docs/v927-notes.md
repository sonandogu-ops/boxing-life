# v9.27 — 턱 밑·목 겹침 / 눈매 라벨·눈썹 불일치 전수 수정

브랜치: `fix/v927-rig-eye-chin-fix`
기준: `main` 27941cf (v9.26.0, PR #18 머지 후)
범위: 캐릭터 표시 전용(파츠 이미지·레이어 선택 로직). 세이브(BOX96)·판정·경제 로직은 그대로.

## 1. 원인 (폰 미니앱 v9.26 실측)

증명사진 화면에서 `눈매: 동그란 눈 1/2`인데 실제 얼굴은 매서워 보이고, 턱 밑·목에 흰 띠가 겹쳐 보였다.

1. **눈매**: 라벨·인덱스·파츠 매핑은 뒤바뀌지 않았다 (0→`eyes-round.png` = 크고 밝은 갈색 눈, 1→`eyes-sharp.png` = 가늘고 어두운 눈).
   문제는 **기본 눈썹**이었다. v9.25의 `brow-normal.png`은 옛 매서운 얼굴(base-face)에서 그대로 떼어낸 **안쪽으로 치켜내린 굵은 검은 눈썹**인데,
   `v925Face()`가 눈매와 무관하게 기본값으로 `brow-normal`을 씌웠다. 그래서 `동그란 눈`을 골라도 눈썹이 매서워 얼굴 전체가 '매서운 눈'으로 보였다.
   (`brow-serious`는 더 굵은 진지/찡그린 눈썹이라 대안이 될 수 없었다.)
2. **턱 밑·목 겹침** — 세 겹이 겹쳐 있었다.
   - `base-lt/md/dk.webp`(몸통 피부) 위쪽에 **옛 두상의 턱·입 잔여물**(크림빛 턱 조각 + 입술 + 옛 턱선)이 남아 새 두상 턱 밑으로 흰 띠처럼 비쳤다.
   - `skin0/1/2.png`(머리 피부) 아래쪽에 **옛 목 조각**이 턱선 밖으로 계단처럼 뻗어 있어, 몸통 목과 두 겹으로 겹치고 턱 밑이 톱니처럼 보였다.
   - 의상 9종 중 `out-t1`(후드)·`out-t4`(블랙 로브)·`out-t5`(골드 로브)·`out-s4`(다크 레전드) 상단에 **옛 턱 '날개'** 조각이 남아 새 턱 왼쪽으로 삐져나왔다
     (v9.25에서 '고립 성분 <120px'만 지우느라 큰 날개와 잔여물은 남았다).

## 2. 수정

### 2-1. 눈매 ↔ 눈썹 매칭 (`assets/v925/brow-soft.png` 신규)
- **`brow-soft.png`**: v0.2 클린 리그의 `base-head-clean-raw.png`(1024 그린스크린)에 `images --edit`로 부드럽게 올라간 얇은 눈썹을 그려,
  v0.2 `brow-serious` 추출 방식 그대로 512×512 RGBA 투명 레이어로 분리(차분 마스크 → 크로마 매트 → 0.554 상자 그대로).
  bbox 153,257–329,300 · 모서리 알파 0 · `assets/v925/rig.json`에 `brow-soft` 추가.
- **`v925Face(expr, lookEyes)`**: 기본 눈썹을 눈매에 맞춘다 — 동그란 눈(0)→`soft`, 매서운 눈(1)→`normal`.
  진지(`serious`) 표정은 눈매와 무관하게 `serious`, 잠(`sleep`) 표정은 고른 눈매의 기본 눈썹을 유지.
- **`v925HeadHTML`**: `brow-soft` 레이어 추가 + `.v925-head`에 `data-eyelook="round|sharp"`(고른 눈매, 잠 표정에서도 유지) 속성 추가.
  CSS에 `.v925-head[data-brow="soft"] .v925-b-soft{display:block}` 추가.
- **`assets/v99/expressions.js` faceSync**: 표정 기호(smile/panic/serious)가 눈썹을 바꿀 때도 눈매를 따른다
  (`data-eyelook="round"`면 `soft`, `serious`는 그대로 `serious`).
- 결과: `동그란 눈 1/2` = 크고 동그란 갈색 눈 + 부드러운 눈썹, `매서운 눈 2/2` = 가늘고 어두운 눈 + 매서운 눈썹.
  증명사진·로비·선수 카드·대화창 흉상·침대 휴식·시합이 모두 같은 `v925Face`/`faceSync`를 쓴다.

### 2-2. 턱 밑·목 정리 (이미지 레이어)
- **`assets/v925/skin0/1/2.png`**: 턱 외곽선 아래로 뻗던 옛 목 조각을 제거. 턱선의 갈색 외곽선과 그 안티에일리어싱은 유지하고, 턱선이 꺾이는 오른쪽 끝의 목 그림자 덩어리와 고립 잔점(<18px)도 정리.
- **`assets/v92/base-lt/md/dk.webp`** (lossless): 위쪽 옛 턱·입·옛 턱선 잔여물을 폴리곤(195×89 좌표)으로 제거. 목·어깨 피부는 그대로.
- **`assets/v92/parts0.webp`·`parts1.webp`** (lossless): 의상 `out-t1·t4·t5·s4`의 lt/md/dk 셀에서 옛 턱 날개(피부색 flood + 2px 외곽선)만 제거. 목·옷깃·옷감은 유지.
  (`t2·t3·s1·s2·s3`는 v9.25에서 이미 정리되어 날개가 없어 건드리지 않았다.)
- 좌표(`rig.json`·`.v925-head` 상자)·부품 규격은 변경 없음.

## 3. 검증

- 새 회귀 테스트 `tests/e2e/v927.test.mjs` (2건)
  - `v9.27-1`: `brow-soft` 512×512·모서리 투명·`brow-normal`과 다른 그림 / `eyes-round`·`eyes-sharp` 서로 다름 /
    `v925Face` 6표정 × 눈매 2종 조합 / 증명사진 라벨 `동그란 눈 1/2`→`e-round`+`b-soft`, `매서운 눈 2/2`→`e-sharp`+`b-normal` /
    로비 `V99EMO` normal·panic→soft, serious→serious / `P2.bust` 흉상.
  - `v9.27-2`: base-*·skin0~2·의상 t1/t4/t5/s4(tone 3종) 픽셀 실측 — 옛 턱·목·날개 자리는 알파 0, 턱선·목·옷깃은 그대로.
- 기존 테스트: `v923`(4) · `custom-look` · `p2-scenes` · `v910` · `v926` · 나머지 `npm test` 전 파일 실행 결과는 PR 본문에 적는다.
- 스크린샷 `/workspace/downloads/boxing-v927-rig-fix/` (모바일 390×844 · dpr2 · `tools/shots-v927.mjs`로 재현)
  - `compare-01-eyes-before-after.png` (동그란 눈 1/2 vs 매서운 눈 2/2, 전/후)
  - `compare-02-chin-neck-zoom.png` (증명사진 턱·목 확대, 전/후)
  - `compare-03-outfits-neck-before-after.png` (의상 9종 목 비교, 전/후)
  - `before-*`/`after-01..08` (증명사진·로비·선수 카드·대화창 흉상·의상 격자·침대 휴식·시합)
  - 콘솔 에러 0 · 4xx 응답 0 (`shots-v927.mjs` 로그).

## 4. 폰 미니앱

- 이 PR은 `sonandogu-ops/boxing-life`만 바꾼다. 머지 후 폰 미니앱에 반영하려면
  `tools/boxing-miniapp-sync.py`로 `assets/v925/brow-soft.png`를 data URI 로 인라인하고 바뀐 `base-*`·`parts*`·`skin*`·`expressions.js`를 복사해야 한다.
