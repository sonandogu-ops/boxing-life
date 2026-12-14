// Blender가 뽑은 glb(.cache/3d-raw)를 폰용으로 줄여 assets/3d 에 쓴다.
// dedup(같은 재질·버퍼 합치기) → weld(같은 정점 합치기) → quantize(KHR_mesh_quantization: 위치 int16·법선 int8·색 uint8)
// three.js GLTFLoader는 KHR_mesh_quantization을 기본 지원한다. 오프라인 그대로(외부 디코더 불필요).
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, weld, quantize, prune } from '@gltf-transform/functions';
import fs from 'node:fs';
import path from 'node:path';

const src = process.argv[2] || '.cache/3d-raw';
const dst = process.argv[3] || 'assets/3d';
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
fs.mkdirSync(dst, { recursive: true });
for (const f of fs.readdirSync(src).filter((f) => f.endsWith('.glb')).sort()) {
  const doc = await io.read(path.join(src, f));
  await doc.transform(dedup({ propertyTypes: ['Accessor', 'Mesh', 'Texture'] }), weld(), prune({ keepExtras: true, keepLeaves: true }),
    quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 12 }));
  const out = path.join(dst, f);
  await io.write(out, doc);
  const a = fs.statSync(path.join(src, f)).size, b = fs.statSync(out).size;
  console.log(f.padEnd(20), String(a).padStart(9), '→', String(b).padStart(9), Math.round((b / a) * 100) + '%');
}
