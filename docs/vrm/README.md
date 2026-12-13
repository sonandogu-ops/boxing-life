# VRM 캐릭터 파이프라인 (1단계: VRM 캐릭터)

로비, 집, 링 시합의 3D 캐릭터는 VRM 모델 하나를 복제해서 쓴다. 예전 `hero.glb`(Blender 절차 모델)와 표정 아틀라스는 지웠다(git 이력에는 남아 있다).

## 구성
- `assets/3d/lib/three.min.js`: three r171 + GLTFLoader + SkeletonUtils + `@pixiv/three-vrm` 3.6.1 을 클래식 스크립트 하나로 묶은 것. `window.THREE.VRM` 에 three-vrm 이 붙는다. three 는 한 벌만 들어간다(`tools/build-three.mjs` 가 빌드 때 확인).
  - 다시 빌드: `npm install` 후 `node tools/build-three.mjs`.
- `assets/3d/r3d-vrm.js`: `R3D.heroProto()` / `R3D.Hero(proto, opt)`. 예전과 같은 계약(root, body, j.*, rest, cur, setPose, expr, flash, mouth, downK, aura, shadow, set, update)을 유지하고 내부만 VRM humanoid 로 바꿨다.
  - 모델 고르기: `assets/characters/main.vrm` 이 있으면(HEAD 로 확인) 그것, 없으면 `sample.vrm`. main.vrm 을 넣기만 하면 코드 수정 없이 바뀐다. 없을 때 생기는 main.vrm 404 한 건은 의도된 확인이다(e2e 하네스는 이 한 건만 실패로 세지 않는다).
  - 인스턴스: 원본 VRM 을 한 번만 읽고, 나/상대/심판은 `SkeletonUtils.clone` 한 뒤 humanoid(정규화 본)·lookAt(눈 본)·표정(모프 바인드)을 복제본 위에 다시 만든다. 15MB 파일·텍스처를 한 번만 디코드한다.
  - 포즈: 아직 애니메이션 클립이 없어서 `R3D.POSES`(예전 관절 오일러 표: stance/guard/jab/cross/hook/upper/weave/hit/stun/down/win/step/back/idle/ref/count 등)를 humanoid 본으로 옮겨 절차적으로 재생한다. 팔은 T 포즈 기준이라 "팔 내림" 기준 회전 B 를 곱하고, 아래 관절은 B 로 켤레(B⁻¹·q·B)를 취한다. 척추·목은 두 본에 반씩 나눈다. 손가락은 주먹을 쥔다. 링 연출(r3d-ring.js)이 관절을 덧씌운 뒤 렌더 직전에 `commit()` 으로 본에 반영한다.
  - 발 접지: 매 프레임 실제 발 본 높이를 재서 몸을 캔버스(0)에 붙인다.
  - 표정: expressionManager 의 모프 바인드로 게임 표정을 옮겼다. neutral(+깜빡임 blink), attack = angry, hurt = sad+angry+aa, ko = blink+sad, happy = happy, 입 = aa. 시선은 lookAt 으로 지금 카메라를 본다.
  - 외형: 헤드기어·글러브·트렁크 메시는 VRM 에 없어서 look/gear 는 시그니처만 유지한다(2D·저장 호환). 옷(CLOTH 재질) 색조 = 장비 색 + 장비 티어 색(T1 회색 → T5 금색), 머리색 = look.hair 조, 상대 선수 = 파란 글러브 색으로 옷을 갈라 놓는다.
  - MToon: VRM 기본 재질을 그대로 쓰고 shadingToony 0.92, shadingShift −0.05(피부 −0.12), 그늘색 = 기본색 × 따뜻한 갈색(#b07a62), 외곽선은 어두운 갈색(#3a2418)이다.
    - 외곽선 두께는 월드 0.005(모델 축척 보정, 얼굴 0.4배)로 잡았다. 요청한 0.02~0.04 는 worldCoordinates 기준으로 넣어 보니 몸 둘레에 두꺼운 갈색 띠가 생겨 줄였다. `window.R3D_OUTLINE_W` 로 바꿔 볼 수 있다.
    - `charToonify/charMat` 은 링·소품 전용으로만 남았다.
- 키: 머리 꼭대기 1.45(월드). 링(로프 안쪽 4.3)에 사람 비율로 선다. 링·로비 카메라는 `R3D.HERO_H` 를 읽어 구도를 맞춘다.

## 예산 (sample.vrm, 실측)
| 항목 | 값 |
|---|---|
| 삼각형 | 24,854 (3만 이하 → `sample.opt.vrm` 안 만듦) |
| 메시(프리미티브) | 90 |
| 재질 | 26 (외곽선 재질 포함) |
| 텍스처 | 28장(PNG, 파일 기준) / 재질 슬롯 기준 72 |
| 드로콜 | 캐릭터 1명당 약 99 (재질 그룹 기준) |
| 파일 크기 | 15.1MB |
| 모프 타깃 | 얼굴 최대 56개 → 쓰는 표정(blink·aa·happy·angry·sad)만 남겨 로드 때 줄인다 |

## fps (컨테이너 SwiftShader 소프트웨어 WebGL, 390×844 @2x, 참고치)
- 로비 캐릭터 21, 집 25~34, 지역 시합(VRM 3명) 31~39, 프로 시합 32.
- 예전 hero.glb 때는 로비 58~93, 시합 37~38 이었다. 소프트웨어 렌더에선 스키닝이 대부분의 비용이다(캐릭터를 숨기면 60). 실기기 GPU에선 문제되지 않을 것으로 보지만 3단계에서 실측·최적화한다(low 품질에서 심판 줄이기 등).
- 테스트·촬영(`openGame({ gl: true })`)에선 fps 자동 2D 전환을 끈다(`window.R3D_NOAUTO`). 실기기 자동 전환은 그대로다.

## 스크린샷
`docs/vrm/stage1/`: 01 로비, 03·05 집, 13·14 지역 시합, 15 프로 시합, `face/` 는 시합 프레임에서 내 선수 얼굴만 자른 것.
