# VRM 캐릭터 파이프라인 (1단계: VRM 캐릭터)

로비, 집, 링 시합의 3D 캐릭터는 VRM 모델 하나를 복제해서 쓴다. 예전 `hero.glb`(Blender 절차 모델)와 표정 아틀라스는 지웠다(git 이력에는 남아 있다).

## 구성
- `assets/3d/lib/three.min.js`: three r171 + GLTFLoader + SkeletonUtils + `@pixiv/three-vrm` 3.6.1 을 클래식 스크립트 하나로 묶은 것. `window.THREE.VRM` 에 three-vrm 이 붙는다. three 는 한 벌만 들어간다(`tools/build-three.mjs` 가 빌드 때 확인).
  - 다시 빌드: `npm install` 후 `node tools/build-three.mjs`.
- `assets/3d/r3d-vrm.js`: `R3D.heroProto()` / `R3D.Hero(proto, opt)`. 예전과 같은 계약(root, body, j.*, rest, cur, setPose, expr, flash, mouth, downK, aura, shadow, set, update)을 유지하고 내부만 VRM humanoid 로 바꿨다.
  - 모델 고르기: `assets/characters/main.vrm` 이 있으면(HEAD 로 확인) 그것, 없으면 `sample.opt.vrm`(남자 샘플 Sakurada Fumiriya를 예산에 맞춘 것, `LICENSE-SAMPLE.md`). main.vrm 을 넣기만 하면 코드 수정 없이 바뀐다. 없을 때 생기는 main.vrm 404 한 건은 의도된 확인이다(e2e 하네스는 이 한 건만 실패로 세지 않는다).
  - 인스턴스: 원본 VRM 을 한 번만 읽고, 나/상대/심판은 `SkeletonUtils.clone` 한 뒤 humanoid(정규화 본)·lookAt(눈 본)·표정(모프 바인드)을 복제본 위에 다시 만든다. 15MB 파일·텍스처를 한 번만 디코드한다.
  - 포즈: 아직 애니메이션 클립이 없어서 `R3D.POSES`(예전 관절 오일러 표: stance/guard/jab/cross/hook/upper/weave/hit/stun/down/win/step/back/idle/ref/count 등)를 humanoid 본으로 옮겨 절차적으로 재생한다. 팔은 T 포즈 기준이라 "팔 내림" 기준 회전 B 를 곱하고, 아래 관절은 B 로 켤레(B⁻¹·q·B)를 취한다. 척추·목은 두 본에 반씩 나눈다. 손가락은 주먹을 쥔다. 링 연출(r3d-ring.js)이 관절을 덧씌운 뒤 렌더 직전에 `commit()` 으로 본에 반영한다.
  - 발 접지: 매 프레임 실제 발 본 높이를 재서 몸을 캔버스(0)에 붙인다.
  - 표정: expressionManager 의 모프 바인드로 게임 표정을 옮겼다. neutral(+깜빡임 blink), attack = angry, hurt = sad+angry+aa, ko = blink+sad, happy = happy, 입 = aa. 시선은 lookAt 으로 지금 카메라를 본다.
  - 외형: 헤드기어·글러브·트렁크 메시는 VRM 에 없어서 look/gear 는 시그니처만 유지한다(2D·저장 호환). 옷(CLOTH 재질) 색조 = 장비 색 + 장비 티어 색(T1 회색 → T5 금색), 머리색 = look.hair 조, 상대 선수 = 파란 글러브 색으로 옷을 갈라 놓는다.
  - MToon: VRM 기본 재질을 그대로 쓰고 shadingToony 0.92, shadingShift −0.05(피부 −0.12), 그늘색 = 기본색 × 따뜻한 갈색(#b07a62), 외곽선은 어두운 갈색(#3a2418)이다.
    - 외곽선 두께는 월드 0.005(모델 축척 보정, 얼굴 0.4배)로 잡았다. 요청한 0.02~0.04 는 worldCoordinates 기준으로 넣어 보니 몸 둘레에 두꺼운 갈색 띠가 생겨 줄였다. `window.R3D_OUTLINE_W` 로 바꿔 볼 수 있다.
    - `charToonify/charMat` 은 링·소품 전용으로만 남았다.
- 키: 머리 꼭대기 1.45(월드). 링(로프 안쪽 4.3)에 사람 비율로 선다. 링·로비 카메라는 `R3D.HERO_H` 를 읽어 구도를 맞춘다.

## 예산 (sample.opt.vrm, 런타임 실측)

| 항목 | 값 |
|---|---|
| 삼각형 | 28,404 (원본 39,548 → `tools/vrm-opt.mjs`, 얼굴 3,160은 그대로) |
| 메시(프리미티브) | 102 |
| 재질(MToon + 외곽선 패스) | 27 |
| 텍스처 슬롯 | 73 (이미지 30장, 2048 네 장 → 1024) |
| 드로콜 | 캐릭터 한 명당 약 112 |
| 파일 크기 | 12.3MB (원본 18.4MB) |

## fps (컨테이너 SwiftShader 소프트웨어 WebGL, 390×844 @2x, 참고치)
- 로비 캐릭터 21, 집 25~34, 지역 시합(VRM 3명) 31~39, 프로 시합 32.
- 예전 hero.glb 때는 로비 58~93, 시합 37~38 이었다. 소프트웨어 렌더에선 스키닝이 대부분의 비용이다(캐릭터를 숨기면 60). 실기기 GPU에선 문제되지 않을 것으로 보지만 3단계에서 실측·최적화한다(low 품질에서 심판 줄이기 등).
- 테스트·촬영(`openGame({ gl: true })`)에선 fps 자동 2D 전환을 끈다(`window.R3D_NOAUTO`). 실기기 자동 전환은 그대로다.

## 스크린샷
`docs/vrm/stage1/`: 01 로비, 03·05 집, 13·14 지역 시합, 15 프로 시합, `face/` 는 시합 프레임에서 내 선수 얼굴만 자른 것.

## 3단계 · 타격감과 성능

| 항목 | 값 |
|---|---|
| 히트스톱 | 약타 0.06초 · 강타 0.09초(선수 자세·이동만 멈추고 카메라·이펙트는 계속) |
| 셰이크 | 트라우마 방식: 약타 +0.34, 강타 +0.62, KO 1.0. 진폭 = 트라우마², 사인 합 흔들림과 카메라 기울기, 초당 1.5씩 줄어든다 |
| 섬광 | MToon emissive. 맞는 첫 순간은 흰색, 이어서 붉게 식는다(약타 0.24초 · 강타 0.36초). 히트스톱 중에도 켜진다 |
| 파티클 | 사방으로 튀는 불꽃 + 주먹 방향으로 튀는 불꽃·땀방울 + 충격파 링(강타 1.5배) + 섬광 스프라이트 |
| 강타 | 히트스톱 뒤 0.32초 동안 0.42배속 슬로모션, 맞은 자리 쪽으로 줌 |
| KO | 1.4초 0.3배속, 그 뒤 리플레이: KO 1.5초 전부터 KO 0.5초 뒤까지(2초)를 0.5배속으로, 맞은 선수 앞쪽의 낮은 카메라에서 다시 튼다. 녹화된 타격 순간마다 이펙트도 다시 터진다. 끝나면 실시간으로 이어지고, 경기당 한 번만 돈다 |
| 녹화 | 링 버퍼 240프레임(3초). 세 사람의 루트·몸통·정규화 본 쿼터니언을 담는다 |

성능은 SwiftShader 소프트웨어 렌더(4코어 컨테이너)에서, 같은 실행 안에서 비교한 상대값이다.

| 링 구성 | fps |
|---|---|
| VRM 3명(선수 2 + 심판) | 7 |
| VRM 2명(저품질: 심판 생략) | 13 |
| 3단계 이전 커밋(같은 환경) | 8 |

1단계 때 같은 측정은 31~39fps였다. 이번에는 컨테이너가 재시작되면서 기기 자체가 느려졌고, 3단계 코드 전후 차이는 측정 오차 안이다.
VRM 한 명이 소프트웨어 렌더 프레임 시간의 상당 부분(스키닝 + 아웃라인 패스)을 차지하므로, 저품질(`R3D.q === 'low'`, fps 자동 강등 포함)에서는 심판을 숨기고 업데이트와 커밋도 건너뛴다.
실기기 GPU에서 60fps를 확인하려면 `?render=3d`로 링에 들어가 `R3D.stats.fps`를 보면 된다. 이 컨테이너에는 GPU가 없어 직접 재지는 못했다.

스크린샷(`docs/vrm/stage3/`): `hit-light.png`(약타 히트스톱 순간), `hit-strong.png`(강타 섬광·줌), `ko-slow.png`(KO 슬로모션), `ko-replay.png`(리플레이, 다른 각도 + 배지), `ko-after.png`(리플레이 뒤 실시간: 다운·만세·카운트).
