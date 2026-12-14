# Mixamo → VRM 애니메이션 리타깃

Mixamo에서 받은 FBX를 VRM humanoid 키 이름의 애니메이션 GLB(`assets/3d/anim/<클립>.glb`)로 바꾼다.
게임(`assets/3d/r3d-vrm.js`)은 `assets/3d/anim/clips.json`에 적힌 클립만 읽고, 없는 클립은 지금까지처럼 절차 포즈로 돌린다.
FBX가 하나도 없어도 게임은 그대로 돈다.

FBX는 Mixamo 이용 약관상 재배포할 수 없다. 그래서 저장소에는 `fbx/.gitkeep`만 넣고 `fbx/*.fbx`는 `.gitignore`로 막아 두었다.
변환된 GLB(본 회전 데이터만 있고 메시·텍스처는 없음)를 커밋할지는 팀이 약관을 확인하고 정한다.

## 1. FBX 받기

1. https://www.mixamo.com 에 로그인하고 아무 캐릭터나 고른다(Y Bot 권장. 어떤 캐릭터든 같은 Mixamo 리그다).
2. 동작을 고르고, 필요하면 **In Place**를 켠다(꺼져 있어도 스크립트가 앞뒤·좌우 이동을 지운다).
3. Download 설정:
   - Format: **FBX Binary (.fbx)**
   - Skin: **Without Skin**
   - Frames per Second: **30**
   - Keyframe Reduction: none
4. 받은 파일 이름을 아래 클립 이름으로 바꿔 `tools/mixamo/fbx/`에 넣는다.

## 2. 클립 이름

| 클립 | 필수 | 게임에서 쓰는 곳 | 반복 | Mixamo 검색어 예시 |
|---|---|---|---|---|
| `idle` | ● | 로비·집 대기 | 반복 | Idle, Breathing Idle |
| `guard` | ● | 링 기본 자세·가드 | 반복 | Boxing Idle, Fight Idle |
| `step` | ● | 전진·후진 스텝 | 반복 | Boxing Step Forward, Shuffle |
| `jab` | ● | 잽 | 한 번 | Lead Jab, Jab |
| `hook` | ● | 훅 | 한 번 | Hook Punch |
| `uppercut` | ● | 어퍼 | 한 번 | Uppercut |
| `hit_light` | ● | 약타 피격 | 한 번 | Head Hit, Light Hit To Head |
| `hit_heavy` | ● | 강타 피격 | 한 번 | Big Hit To Head, Hit Reaction |
| `down` | ● | KO 다운 | 한 번(끝에서 멈춤) | Knocked Out, Falling Back Death |
| `win` | ● | 승리 | 반복 | Victory, Cheering |
| `cross` | | 크로스·스트레이트·카운터 | 한 번 | Cross Punch |
| `weave` | | 위빙·더킹 | 반복 | Dodging, Head Dodge |

파일 이름은 소문자이고 공백과 `-`는 `_`로 바뀐다(`Hit_Light.fbx`는 `hit_light`가 된다).
위 표에 없는 이름은 경고와 함께 변환만 되고 게임에서는 쓰이지 않는다.
동작은 오소독스(왼손이 앞손) 기준이다. 오른쪽 선수는 런타임에서 거울상으로 재생한다.

## 3. 실행

Blender 4.x가 필요하다(4.0.2에서 확인했다).

FBX 전부 변환:

```bash
blender -b -P tools/mixamo/retarget.py
```

하나만 변환:

```bash
blender -b -P tools/mixamo/retarget.py -- --only jab
```

FBX 없이 파이프라인만 검증(가짜 Mixamo 리그로 idle 호흡·jab을 만들어 같은 경로로 변환하고, 결과를 `assets/3d/anim/demo/`에 쓴다):

```bash
blender -b -P tools/mixamo/retarget.py -- --demo
```

출력 폴더 바꾸기:

```bash
blender -b -P tools/mixamo/retarget.py -- --out /path/to/dir
```

변환할 때마다 출력 폴더의 `clips.json`이 갱신되고(이름, 프레임 수, 길이, 반복 여부, 본 목록, 검산 오차), 아직 없는 필수 클립 목록이 출력된다.

## 4. 스크립트가 하는 일

1. FBX를 임포트한다(메시가 들어 있으면 버린다). `mixamorig:` 같은 접두사는 떼고 본을 찾는다.
2. 출력 리그를 만든다. 본 이름은 VRM humanoid 키(`hips`, `spine`, `chest`, `upperChest`, `neck`, `head`, `leftShoulder`, `leftUpperArm`, `leftLowerArm`, `leftHand`, `left/rightUpperLeg`, `LowerLeg`, `Foot`, `Toes`와 그 `right…` 짝)이고, 관절 위치는 소스와 같으며 레스트는 모두 월드 정렬 T 포즈(단위 회전)다. three-vrm 정규화 본과 같은 약속이다.
3. 레스트 오프셋을 보정한다. 소스 본마다 레스트가 월드 정렬인 자식 본 `rt_<키>`를 붙이면, 그 본의 월드 회전은 `소스 월드 회전 · 소스 레스트⁻¹`(레스트 차이를 뺀 델타)이 된다.
4. 출력 본마다 `rt_<키>`를 월드 공간 **Copy Rotation**으로 따르게 하고(엉덩이는 Copy Location 추가) `nla.bake`로 굽는다(visual keying, 구속 제거).
5. 제자리로 만든다. 엉덩이 이동은 위아래만 남기고 나머지 본의 이동·스케일 키는 지운다.
6. 검산한다. 프레임마다 `q = D(부모)⁻¹ · D(본)`, `D = 월드 회전 · 월드 레스트⁻¹` 수식과 구운 값을 비교하고, 오차가 0.5°를 넘으면 실패시킨다. `--demo`는 처음 만든 정답 회전과도 비교한다.
7. 아마추어와 애니메이션만 GLB로 내보낸다(메시·스킨·재질 없음, Y-up, 30fps 샘플링).

## 5. 런타임(`assets/3d/r3d-vrm.js`)

- `R3D.animLoad()`가 `clips.json`을 읽고 GLB를 불러온다. 노드 이름이 곧 humanoid 키다.
- 내보내기 좌표 변환에 기대지 않으려고, 불러올 때 프레임마다 월드 회전 델타로 다시 계산해 정규화 국소 회전으로 굽는다. 엉덩이는 레스트 높이 대비 위아래 비율로 저장해 VRM 키에 맞춘다.
- 포즈와 클립은 이렇게 짝지어진다: `idle→idle`, `stance/guard→guard`, `step/back→step`, `weave→weave`, `jab→jab`, `cross→cross`, `hook→hook`, `upper→uppercut`, 약타 `hit→hit_light`, 강타 `hit→hit_heavy`, `down→down`, `win→win`.
- 섞기: 절차 포즈를 먼저 얹고 그 위에 클립을 slerp로 섞는다(공격·피격은 0.06초, 나머지는 0.14초 페이드). 클립이 없는 포즈가 되면 0.12초 동안 절차 포즈로 돌아간다. 손가락 주먹은 늘 절차로 쥔다.
- 오른쪽 선수는 좌우 본을 바꾸고 회전의 y·z 부호를 뒤집어 거울상으로 재생한다. 링이 얼굴을 카메라 쪽으로 돌리는 보정(`faceAdd`)은 클립 위에 다시 얹는다.
- 히트스톱 동안은 `update`가 불리지 않아 클립도 같이 멈춘다.
- 다른 폴더의 클립을 쓰려면 페이지를 열기 전에 `window.R3D_ANIM = 'assets/3d/anim/demo/'`를 넣는다(테스트가 이렇게 데모 클립을 쓴다).

## 6. 확인

```bash
node --test tests/e2e/r3d.test.mjs
```

세 번째 테스트가 데모 클립으로 링 경기에 들어가 잽 클립이 걸리는지, 가중치가 1까지 오르는지, 정규화 왼팔 회전이 클립 값과 같은지, 엉덩이 위아래 루트 모션이 있는지, 상대 선수가 거울상인지, 클립이 끝나면 절차 포즈로 돌아가는지 본다. 첫 번째 테스트는 기본 목록이 비었을 때 절차 포즈로 조용히 폴백하는지 본다.

눈으로 보려면 `tools/preview-3d.html`이나 게임(`?render=3d`)을 열기 전에 콘솔에서 `R3D_ANIM`을 지정하고, 링에서 잽을 눌러 본다.
