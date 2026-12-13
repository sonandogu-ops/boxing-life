#!/usr/bin/env bash
# 3D 에셋 전체 빌드: Blender(헤드리스)로 .cache/3d-raw/*.glb → tools/optimize-glb.mjs 로 assets/3d/*.glb
# 필요: blender 4.x (apt: blender, python3-numpy), node
set -euo pipefail
cd "$(dirname "$0")/../.."
OUT=.cache/3d-raw; mkdir -p "$OUT"
B="blender --background --python"
run() { echo "· $*"; $B "$@" > "$OUT/$(basename "${@: -1}" .glb).log" 2>&1 || { echo "실패: $*"; tail -20 "$OUT/$(basename "${@: -1}" .glb).log"; exit 1; }; }
python3 tools/blender/face_tex.py "$OUT/face.png"   # 표정 아틀라스(hero.glb에 임베드)
run tools/blender/hero.py -- "$OUT/hero.glb" &
for t in local pro world; do run tools/blender/arena.py -- "$t" "$OUT/arena_$t.glb" & done
for k in old pro; do run tools/blender/gym.py -- "$k" "$OUT/gym_$k.glb" & done
wait
for k in river street track; do run tools/blender/outdoor.py -- "$k" "$OUT/out_$k.glb" & done
run tools/blender/rooms.py -- "$OUT/rooms.glb" &
run tools/blender/town.py -- "$OUT/town.glb" &
run tools/blender/atlas.py -- "$OUT/atlas.glb" &
wait
node tools/optimize-glb.mjs "$OUT" assets/3d
