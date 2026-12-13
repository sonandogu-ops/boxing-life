# 임시 캐릭터 모델 라이선스: VRoid 공식 남자 모델 `Sakurada Fumiriya`

| 항목 | 값 |
|---|---|
| 모델 | Sakurada Fumiriya (VRoid Studio v0.5.0 공개 남자 샘플, 파일 안 exporterVersion VRoidStudio-0.8.1, VRM 0.x) |
| 받은 곳 | https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/beta/Sakurada_Fumiriya.vrm |
| 원본 파일 | `assets/characters/sample.vrm` — 받은 그대로, 19,342,280바이트(18.4MiB), SHA-256 `d8fb05f33e377df028cb6b9d58c441ce68326c41fa23f6c735d40c65ae3dc710` |
| 게임이 읽는 파일 | `assets/characters/sample.opt.vrm` — 아래 "가공"을 거친 것, 12,264,240바이트, SHA-256 `2dec56696662c32a1a8455a0bddb774536c785537443954f2c9184ffbf6de054` |
| 라이선스 | **CC0** (pixiv가 저작권을 포기한다고 명시) |
| 원문 | https://vroid.pixiv.help/hc/en-us/articles/360014788554 |

## 파일 안 VRM 메타 (원본·가공본 같음, 손대지 않음)

`title` Sakurada Fumiriya · `licenseName` CC0 · `commercialUssageName` Allow · `allowedUserName` Everyone · `violentUssageName` Allow · `sexualUssageName` Allow · `author` 빈칸 · `texture` 29(썸네일).

메타가 성적 표현을 허용(Allow)하더라도, 이 게임은 학생 시기 캐릭터가 미성년이라 성적 표현을 일절 쓰지 않는다. 이 원칙은 게임 쪽 규칙이며 메타와는 무관하다.

## 가공 (`tools/vrm-opt.mjs`)

```bash
node tools/vrm-opt.mjs assets/characters/sample.vrm assets/characters/sample.opt.vrm
```

gltf-transform으로 그냥 읽고 쓰면 VRM 0.x의 루트 확장 `VRM`(메타·표정·스프링본·MToon 속성)이 사라진다. 그래서 GLB를 직접 열어 인덱스 버퍼와 이미지 바이트만 바꾸고 JSON의 VRM 확장은 그대로 둔다. 스크립트는 메타가 바뀌면 실패하게 짜여 있다.

| | 원본 | 가공본 |
|---|---|---|
| 삼각형 | 39,548 | **28,404** |
| 얼굴(Face 메시: 눈·눈썹·입·속눈썹 등) | 3,160 | 3,160 (그대로) |
| 몸(_SKIN) | 7,340 | 5,106 |
| 옷(_CLOTH) | 4,260 | 2,964 |
| 머리(_HAIR, 뒷머리 포함) | 24,788 | 17,174 |
| 프리미티브 · 재질 · 이미지 | 102 · 17 · 30 | 102 · 17 · 30 |
| 2048×2048 텍스처 | Body, Body 노멀, Tops, Thumbnail | 넷 다 1024×1024 |

- 단순화는 meshoptimizer `MeshoptSimplifier.simplify`(gltf-transform simplify와 같은 엔진)로 했다. 얼굴을 뺀 프리미티브마다 같은 비율로 인덱스만 줄였다(오차 한계 0.05). 정점·모프·스킨 가중치는 그대로라 표정 바인드와 본 참조가 깨지지 않는다. 안 쓰게 된 정점은 three-vrm `removeUnnecessaryVertices`가 로드할 때 지운다.
- 텍스처는 sharp로 1024로 줄였다(PNG 그대로).
- 런타임(파일에는 쓰지 않음)에서는 MToon 톤·외곽선을 조정하고, 옷·머리 텍스처를 회색조로 바꿔 장비 티어 색·머리색을 곱한다.

## 정식 캐릭터

`assets/characters/main.vrm`을 넣으면 코드 수정 없이 그 모델로 바뀐다(없으면 `sample.opt.vrm`). 이전 임시 모델(여자 샘플)은 저장소에서 지웠다.
