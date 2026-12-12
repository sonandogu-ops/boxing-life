// 세계 지도 원본 → Blender 입력(tools/blender/data/geo.json)
// 데이터: Natural Earth(퍼블릭 도메인)를 TopoJSON 으로 묶은 world-atlas(ISC). 지도 모양만 쓰고 이름은 게임에서 따로 붙인다.
// 사용: node tools/geo-extract.mjs   (npm i -D world-atlas topojson-client 필요, 게임 실행에는 필요 없음)
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const topo = require('topojson-client');
const w110 = require('world-atlas/countries-110m.json');
const w50 = require('world-atlas/countries-50m.json');
const DETAIL = new Set(['410', '408', '392']);   // 대한민국·북한·일본은 50m(더 자세히)
const r1 = (n) => Math.round(n * 100) / 100;
function rings(f) {
  const g = f.geometry; if (!g) return [];
  const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  return polys.map(p => p[0])                                        // 바깥 고리만 (구멍은 이 축척에서 안 보인다)
    .filter(r => r.length >= 4)
    .map(r => { const o = []; for (const [x, y] of r) { const q = [r1(x), r1(y)]; const l = o[o.length - 1]; if (!l || l[0] !== q[0] || l[1] !== q[1]) o.push(q); } if (o.length > 1) { const a = o[0], b = o[o.length - 1]; if (a[0] === b[0] && a[1] === b[1]) o.pop(); } return o; })
    .filter(r => r.length >= 3 && Math.min(...r.map(p => p[1])) > -60); // 남극 제외
}
const out = [];
for (const f of topo.feature(w110, w110.objects.countries).features) if (!DETAIL.has(String(f.id))) { const rs = rings(f); if (rs.length) out.push({ id: String(f.id), rings: rs }); }
for (const f of topo.feature(w50, w50.objects.countries).features) if (DETAIL.has(String(f.id))) {
  // 50m 의 아주 작은 섬은 버린다
  const rs = rings(f).filter(r => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2) > 0.02; });
  out.push({ id: String(f.id), rings: rs });
}
fs.writeFileSync(new URL('./blender/data/geo.json', import.meta.url), JSON.stringify({ src: 'Natural Earth via world-atlas', countries: out }));
console.log('countries', out.length, 'rings', out.reduce((n, c) => n + c.rings.length, 0), 'pts', out.reduce((n, c) => n + c.rings.reduce((m, r) => m + r.length, 0), 0));
