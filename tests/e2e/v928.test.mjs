// v9.28 — 턱 밑 '가로로 삐죽한 목 경계선' 완전 제거 회귀 테스트
//  v9.27에서 옛 턱 '날개'를 지운 뒤에도 남아 있던 세 가지를 고쳤다.
//   ① skin0~2: 턱 외곽선 아래에 남은 크림색 잔여물(끝이 톱니처럼 삐죽한 밝은 띠)
//   ② base-*: 목 위쪽을 수평으로 잘라 놓아 새 턱 밑과의 사이에 생긴 배경 틈
//   ③ 의상 9종: 목/가슴 살색 상단이 계단처럼 잘려 아래 목 색과 만나며 만든 가로 줄
//  → 턱 → 목 → 옷깃이 한 색 흐름으로 이어지고, 의상 9종 어디에도 가로선·틈이 없다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter } from './flow.mjs';

let G = null;
async function game() {
  if (G) return G;
  G = await openGame();
  await createCharacter(G.page);
  return G;
}
test.after(async () => { if (G) await G.close(); });

test('v9.28-1 턱 밑 잔여물 제거: 턱 외곽선 아래는 투명, 턱선·얼굴은 그대로', async () => {
  const { page: p } = await game();
  const px = await p.evaluate(async () => {
    const cache = {};
    async function img(src) {
      if (cache[src]) return cache[src];
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      return (cache[src] = { im, d: g.getImageData(0, 0, c.width, c.height).data });
    }
    const at = async (src, x, y) => {
      const i = await img(src);
      const o = (y * i.im.naturalWidth + x) * 4;
      return [i.d[o], i.d[o + 1], i.d[o + 2], i.d[o + 3]];
    };
    const out = {};
    for (const s of [0, 1, 2]) {
      const src = 'assets/v925/skin' + s + '.png';
      /* 턱 외곽선 아래로 뻗던 크림색 잔여물(끝이 삐죽한 밝은 띠) 자리 */
      /* (dxk 톤은 턱 실루엣이 1~2px 달라 개별 확인) */
      const stubPts = (s === 2 ? [[327, 400], [320, 405], [300, 428], [320, 420], [340, 412], [280, 434]]
                               : [[329, 398], [327, 400], [324, 402], [320, 405], [300, 428], [320, 420], [340, 412], [280, 434]]);
      out['stub' + s] = await Promise.all(stubPts.map(([x, y]) => at(src, x, y)));
      /* 턱 외곽선(진한 갈색)과 얼굴은 그대로 */
      out['keep' + s] = await Promise.all([[250, 430], [245, 417], [200, 415], [160, 380]].map(([x, y]) => at(src, x, y)));
    }
    return out;
  });
  for (const s of [0, 1, 2]) {
    assert.ok(px['stub' + s].every(a => a[3] === 0), `skin${s}: 턱 밑 크림 잔여물 제거(알파 0): ` + JSON.stringify(px['stub' + s].map(a => a[3])));
    assert.ok(px['keep' + s].every(a => a[3] > 200), `skin${s}: 턱 외곽선·얼굴은 그대로: ` + JSON.stringify(px['keep' + s].map(a => a[3])));
  }
  /* 외곽선 바로 아래 한 픽셀도 밝은 살색으로 남지 않는다 */
  const rim = await p.evaluate(async () => {
    const im = new Image(); im.src = 'assets/v925/skin0.png'; await im.decode();
    const c = document.createElement('canvas'); c.width = 512; c.height = 512;
    const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, 512, 512).data;
    let stray = 0;
    for (let x = 210; x < 330; x++) {
      let lastOpaque = -1;
      for (let y = 380; y < 442; y++) if (d[(y * 512 + x) * 4 + 3] > 16) lastOpaque = y;
      if (lastOpaque < 0) continue;
      const o = (lastOpaque * 512 + x) * 4;
      const r = d[o], gg = d[o + 1], b = d[o + 2];
      if (r + gg + b > 480) stray++;            // 맨 아래 픽셀이 밝은 살색이면 잔여물
    }
    return stray;
  });
  assert.equal(rim, 0, '턱 밑 맨 아래 픽셀이 전부 턱 외곽선(어두운 색)으로 끝난다');
  assert.deepEqual(G.errors, []);
});

test('v9.28-2 목 이음: base-* 목이 턱선까지 닿아 틈이 없고, 의상 상단 살색은 목 색으로 페이드', async () => {
  const { page: p } = await game();
  const data = await p.evaluate(async () => {
    const cache = {};
    async function img(src) {
      if (cache[src]) return cache[src];
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      return (cache[src] = { im, d: g.getImageData(0, 0, c.width, c.height).data });
    }
    const A = async (src, x, y) => { const i = await img(src); return i.d[(y * i.im.naturalWidth + x) * 4 + 3]; };
    /* 리그 기하: .v925-head 상자 */
    const HL = 0.01897 * 300, HT = -0.05935 * 520, SC = 0.94549 * 300 / 512;
    const sk = await img('assets/v925/skin0.png');
    const chinBottom = (rx) => {
      const px = Math.max(0, Math.min(511, Math.round((rx - HL) / SC)));
      let last = -1;
      for (let y = 0; y < 512; y++) if (sk.d[(y * 512 + px) * 4 + 3] > 16) last = y;
      return last < 0 ? null : HT + last * SC;
    };
    const out = { gap: {}, feather: {}, collar: {} };
    for (const t of ['lt', 'md', 'dk']) {
      const src = 'assets/v92/base-' + t + '.webp';
      const gaps = [];
      for (let rx = 132; rx <= 184; rx++) {
        const cx = rx - 57;
        let top = -1;
        for (let y = 0; y < 89; y++) if ((await A(src, cx, y)) > 16) { top = 185 + y; break; }
        const cb = chinBottom(rx);
        if (cb === null) continue;
        if (top < 0 || top > cb - 1) gaps.push([rx, top, Math.round(cb * 10) / 10]);
      }
      out.gap[t] = gaps;
    }
    /* 의상 t1 3톤: 목 구멍 위쪽 살색 열은 위 5행 알파가 0.12→1.0 으로 페이드, 옷깃 열은 그대로 */
    const cells = V92.cells;
    for (const t of ['lt', 'md', 'dk']) {
      const key = 'out-t1-' + t;
      const c = cells[key];
      const src = 'assets/v92/' + c[0] + '.webp';
      const colTop = async (rx) => {
        const cx = rx - c[5];
        for (let y = 0; y < c[4]; y++) if ((await A(src, c[1] + cx, c[2] + y)) > 0) return y;
        return -1;
      };
      const readCol = async (rx) => {
        const cx = rx - c[5], t0 = await colTop(rx);
        const arr = [];
        for (let k = 0; k < 6; k++) arr.push(await A(src, c[1] + cx, c[2] + t0 + k));
        return arr;
      };
      out.feather[key] = await readCol(160);
      out.collar[key] = await readCol(130);
    }
    return out;
  });

  for (const t of ['lt', 'md', 'dk']) {
    assert.deepEqual(data.gap[t], [], `base-${t}: 목 상단이 턱선까지 닿는다(배경 틈 0): ` + JSON.stringify(data.gap[t]));
  }
  for (const key of Object.keys(data.feather)) {
    assert.deepEqual(data.feather[key], [30, 76, 140, 198, 255, 255], key + ': 목 구멍 살색 상단이 0.12→1.0 으로 부드럽게 이어진다');
    assert.deepEqual(data.collar[key], [255, 255, 255, 255, 255, 255], key + ': 옷깃(비살색) 열은 알파를 건드리지 않는다');
  }
  assert.deepEqual(G.errors, []);
});
