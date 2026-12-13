#!/usr/bin/env bash
# 3D 에셋 빌드(하이브리드: 캐릭터 hero.glb 하나. 링은 r3d-ring.js 가 코드로 만든다): Blender(헤드리스)로 .cache/3d-raw/*.glb → tools/optimize-glb.mjs 로 assets/3d/*.glb
# 필요: blender 4.x (apt: blender, python3-numpy), node
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=.cache/3d-raw; mkdir -p "$OUT"
B="blender --background --python"
run() { echo "· $*"; $B "$@" > "$OUT/$(basename "${@: -1}" .glb).log" 2>&1 || { echo "실패: $*"; tail -20 "$OUT/$(basename "${@: -1}" .glb).log"; exit 1; }; }
python3 tools/blender/face_tex.py "$OUT/face.png"   # 표정 아틀라스(hero.glb에 임베드)
run tools/blender/hero.py -- "$OUT/hero.glb"
# hero.glb 만 최적화한다(캐시 폴더에 예전 배경 glb가 남아 있어도 assets/3d 로 다시 나가지 않게)
mkdir -p "$OUT/only" && cp "$OUT/hero.glb" "$OUT/only/hero.glb"
node tools/optimize-glb.mjs "$OUT/only" assets/3d
