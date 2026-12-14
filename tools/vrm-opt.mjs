// VRM(GLB)을 예산에 맞춘다 — VRM 확장(메타·표정·스프링본·MToon 속성)은 JSON 그대로 둔다.
//   node tools/vrm-opt.mjs <입력.vrm> <출력.vrm> [--target 28500] [--tex 1024]
// gltf-transform 으로 읽고 쓰면 VRM0 의 루트 확장 "VRM" 이 모르는 확장이라 사라진다. 그래서 GLB 를 직접 열어
//   1) 얼굴(Face 메시, _FACE/_EYE 재질)은 그대로 두고, 몸·옷·머리 프리미티브의 인덱스만 meshoptimizer simplify 로 줄인다
//      (정점·모프·스킨 속성은 그대로 → 표정 바인드·본 가중치 참조가 깨지지 않는다. 안 쓰게 된 정점은 three-vrm 이 로드 때 지운다)
//   2) 2048 이상 텍스처를 1024 로 줄인다(sharp, 같은 형식)
// 그리고 bin 을 다시 묶는다.
import fs from 'node:fs';
import sharp from 'sharp';
import { MeshoptSimplifier } from 'meshoptimizer';

const [, , inp, outp, ...rest] = process.argv;
if (!inp || !outp) { console.error('usage: node tools/vrm-opt.mjs in.vrm out.vrm [--target N] [--tex 1024]'); process.exit(1); }
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? +rest[i + 1] : d; };
const TARGET = opt('--target', 28500), TEX = opt('--tex', 1024);

const glb = fs.readFileSync(inp);
if (glb.readUInt32LE(0) !== 0x46546c67) throw new Error('GLB 아님');
const jl = glb.readUInt32LE(12);
const json = JSON.parse(glb.slice(20, 20 + jl).toString('utf8'));
const bo = 20 + jl;
const bin = glb.slice(bo + 8, bo + 8 + glb.readUInt32LE(bo));
const metaBefore = JSON.stringify(json.extensions && json.extensions.VRM && json.extensions.VRM.meta);

// bufferView → 바이트 조각(나중에 다시 묶는다)
const views = json.bufferViews.map((v) => Buffer.from(bin.slice(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)));
const CT = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
function readAcc(i) {
  const a = json.accessors[i], v = json.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type];
  const buf = views[a.bufferView], es = T.BYTES_PER_ELEMENT, stride = v.byteStride || es * n, out = new T(a.count * n);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) {
    const o = (a.byteOffset || 0) + k * stride + c * es;
    out[k * n + c] = T === Float32Array ? buf.readFloatLE(o) : T === Uint32Array ? buf.readUInt32LE(o) : T === Uint16Array ? buf.readUInt16LE(o) : buf.readUInt8(o);
  }
  return out;
}
const triCount = () => json.meshes.reduce((s, m) => s + m.primitives.reduce((t, p) => t + json.accessors[p.indices].count / 3, 0), 0);

// ---- 1) simplify
await MeshoptSimplifier.ready;
const keepFace = (mesh, mat) => /face/i.test(mesh.name || '') || /_(FACE|EYE)\b|_FACE|_EYE/.test(mat.name || '');
const jobs = [];
json.meshes.forEach((m) => m.primitives.forEach((p) => {
  const mat = json.materials[p.material] || {};
  if (keepFace(m, mat) || p.mode != null && p.mode !== 4) return;
  jobs.push({ p, mesh: m.name, mat: mat.name, idx: readAcc(p.indices), pos: readAcc(p.attributes.POSITION) });
}));
const before = triCount();
const fixed = before - jobs.reduce((s, j) => s + j.idx.length / 3, 0);
let ratio = (TARGET - fixed) / (before - fixed), results = null;
for (let it = 0; it < 12; it++) {
  results = jobs.map((j) => {
    const want = Math.max(3, Math.floor(j.idx.length / 3 * ratio) * 3);
    const idx32 = j.idx instanceof Uint32Array ? j.idx : new Uint32Array(j.idx);
    const [r] = MeshoptSimplifier.simplify(idx32, j.pos, 3, want, 0.05, []);
    return r.length >= 3 ? r : idx32;
  });
  const tot = fixed + results.reduce((s, r) => s + r.length / 3, 0);
  if (tot <= TARGET + 400) break;
  ratio *= TARGET / tot * 0.98;                    // 오차 한계에 막혀 덜 줄었으면 목표를 더 낮춰 다시
}
results.forEach((r, k) => {
  const j = jobs[k], old = json.accessors[j.p.indices];
  const big = old.componentType === 5125;
  const arr = big ? new Uint32Array(r) : new Uint16Array(r);
  views.push(Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength));
  json.bufferViews.push({ buffer: 0, byteOffset: 0, byteLength: arr.byteLength, target: 34963 });
  json.accessors.push({ bufferView: json.bufferViews.length - 1, componentType: big ? 5125 : 5123, count: arr.length, type: 'SCALAR' });
  j.p.indices = json.accessors.length - 1;          // 원래 인덱스 접근자는 남겨 둔다(다른 데서 안 쓰면 그냥 무시된다)
});
const after = triCount();

// ---- 2) 텍스처
const texLog = [];
for (const [i, im] of json.images.entries()) {
  if (im.bufferView == null) continue;
  const b = views[im.bufferView], md = await sharp(b).metadata();
  if (Math.max(md.width, md.height) <= TEX) continue;
  const fmt = /jpeg/.test(im.mimeType || '') ? 'jpeg' : 'png';
  const nb = await sharp(b).resize(Math.round(md.width * TEX / Math.max(md.width, md.height)), Math.round(md.height * TEX / Math.max(md.width, md.height)))[fmt](fmt === 'png' ? { compressionLevel: 9 } : { quality: 90 }).toBuffer();
  views[im.bufferView] = nb;
  json.bufferViews[im.bufferView].byteLength = nb.length;
  texLog.push(`${im.name} ${md.width}×${md.height}→${TEX}`);
}

// ---- 다시 묶기
let off = 0;
const parts = [];
views.forEach((b, i) => {
  const pad = (4 - (off % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); off += pad; }
  json.bufferViews[i].byteOffset = off; json.bufferViews[i].byteLength = b.length;
  parts.push(b); off += b.length;
});
const pad = (4 - (off % 4)) % 4; if (pad) { parts.push(Buffer.alloc(pad)); off += pad; }
json.buffers = [{ byteLength: off }];
if (JSON.stringify(json.extensions.VRM.meta) !== metaBefore) throw new Error('VRM 메타가 바뀌었다');
let js = Buffer.from(JSON.stringify(json), 'utf8');
js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
const binAll = Buffer.concat(parts);
const head = Buffer.alloc(12); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(12 + 8 + js.length + 8 + binAll.length, 8);
const ch = (len, type) => { const b = Buffer.alloc(8); b.writeUInt32LE(len, 0); b.writeUInt32LE(type, 4); return b; };
fs.writeFileSync(outp, Buffer.concat([head, ch(js.length, 0x4e4f534a), js, ch(binAll.length, 0x004e4942), binAll]));
const per = {};
jobs.forEach((j, k) => { const g = /HAIR/.test(j.mat) ? 'hair' : /CLOTH/.test(j.mat) ? 'cloth' : 'body'; per[g] = per[g] || [0, 0]; per[g][0] += j.idx.length / 3; per[g][1] += results[k].length / 3; });
console.log(JSON.stringify({ in: inp, out: outp, bytes: [glb.length, fs.statSync(outp).size], tris: [before, after], face: fixed, groups: per, textures: texLog, metaKept: true }, null, 1));
