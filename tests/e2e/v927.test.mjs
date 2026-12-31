// v9.27 — 눈매(동그란 눈/매서운 눈) 라벨·파츠·눈썹 일치 · 턱 밑·목 겹침 제거 회귀 테스트
//  ① 눈매: '동그란 눈 1/2' = eyes-round + brow-soft(부드러운 눈썹), '매서운 눈 2/2' = eyes-sharp + brow-normal
//     — 라벨·인덱스·레이어·눈썹이 증명사진/로비/대화창/휴식/시합에서 모두 같은 조합을 쓴다
//  ② 턱 밑·목 겹침: 몸통 base-*의 옛 턱·입 잔여물, 머리 skin*의 턱선 아래 목 조각,
//     의상 t1·t4·t5·s4 상단의 옛 턱 '날개'가 지워지고 턱선·목·목선은 그대로 남았다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter } from './flow.mjs';

let G = null;
async function game() {
  if (G) return G;
  G = await openGame();
  await createCharacter(G.page);
  await G.page.evaluate(() => Promise.all(['parts0', 'parts1', 'parts2'].map(s => new Promise(r => {
    const i = new Image(); i.onload = i.onerror = r; i.src = 'assets/v92/' + s + '.webp';
  }))));
  return G;
}
test.after(async () => { if (G) await G.close(); });

test('v9.27-1 눈매 라벨↔파츠↔눈썹: 동그란 눈=eyes-round+부드러운 눈썹, 매서운 눈=eyes-sharp+매서운 눈썹', async () => {
  const { page: p } = await game();

  /* 파츠 자체: brow-soft 512×512 RGBA · 모서리 투명 · brow-normal과 다른 그림 · 눈 2종도 서로 다름 */
  const parts = await p.evaluate(async () => {
    async function load(src) {
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = 512; c.height = 512;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      return { im, d: g.getImageData(0, 0, 512, 512).data };
    }
    const soft = await load(V925.url('brow-soft'));
    const normal = await load(V925.url('brow-normal'));
    const round = await load(V925.url('eyes-round'));
    const sharp = await load(V925.url('eyes-sharp'));
    const diff = (a, b) => { let n = 0; for (let i = 0; i < a.d.length; i += 4) if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) + Math.abs(a.d[i + 3] - b.d[i + 3]) > 40) n++; return n; };
    const corners = (x) => x.d[3] + x.d[511 * 4 + 3] + x.d[511 * 512 * 4 + 3] + x.d[(512 * 512 - 1) * 4 + 3];
    return {
      softSize: [soft.im.naturalWidth, soft.im.naturalHeight], softCorners: corners(soft),
      diffSoftNormal: diff(soft, normal), diffRoundSharp: diff(round, sharp),
      softArea: (() => { let n = 0; for (let i = 3; i < soft.d.length; i += 4) if (soft.d[i] > 128) n++; return n; })()
    };
  });
  assert.deepEqual(parts.softSize, [512, 512], 'brow-soft 는 512×512 고정틀 파츠');
  assert.equal(parts.softCorners, 0, 'brow-soft 모서리 투명');
  assert.ok(parts.softArea > 300, 'brow-soft 에 눈썹 획이 그려져 있다: ' + parts.softArea);
  assert.ok(parts.diffSoftNormal > 300, 'brow-soft 는 brow-normal(매서운 눈썹)과 다른 그림: ' + parts.diffSoftNormal);
  assert.ok(parts.diffRoundSharp > 800, 'eyes-round 와 eyes-sharp 는 서로 다른 그림: ' + parts.diffRoundSharp);

  /* v925Face: 눈매 라벨 인덱스와 (눈·눈썹·입) 조합 */
  const combos = await p.evaluate(() => {
    const out = {};
    for (const expr of ['default', 'smile', 'laugh', 'serious', 'awkward', 'sleep']) {
      out['r_' + expr] = v925Face(expr, 0);
      out['s_' + expr] = v925Face(expr, 1);
    }
    return { out, labels: LOOK_LABEL.eyes };
  });
  assert.deepEqual(combos.labels, ['동그란 눈', '매서운 눈']);
  assert.deepEqual(combos.out.r_default, { eyes: 'round', brow: 'soft', mouth: 'smile' }, '동그란 눈 기본 = eyes-round + brow-soft');
  assert.deepEqual(combos.out.r_smile, { eyes: 'round', brow: 'soft', mouth: 'smile' });
  assert.deepEqual(combos.out.r_laugh, { eyes: 'round', brow: 'soft', mouth: 'laugh' });
  assert.deepEqual(combos.out.r_awkward, { eyes: 'round', brow: 'soft', mouth: 'awkward' });
  assert.deepEqual(combos.out.r_serious, { eyes: 'round', brow: 'serious', mouth: 'serious' }, '진지 표정은 눈매와 무관하게 brow-serious');
  assert.deepEqual(combos.out.r_sleep, { eyes: 'sleep', brow: 'soft', mouth: 'sleep' }, '잠 표정도 동그란 눈은 부드러운 눈썹');
  assert.deepEqual(combos.out.s_default, { eyes: 'sharp', brow: 'normal', mouth: 'smile' }, '매서운 눈 기본 = eyes-sharp + brow-normal');
  assert.deepEqual(combos.out.s_serious, { eyes: 'sharp', brow: 'serious', mouth: 'serious' });
  assert.deepEqual(combos.out.s_sleep, { eyes: 'sleep', brow: 'normal', mouth: 'sleep' });

  /* 증명사진 화면: 라벨과 실제 표시 레이어가 정확히 일치한다 */
  await p.evaluate(() => { closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes(); });
  await p.evaluate(() => { S.look = { face: 1, eyes: 0, nose: 1, hair: 2, skin: 0 }; S.gear.hair = 'hair2'; save(); UI.openLook(); });
  await p.waitForTimeout(450);
  const readLook = () => p.evaluate(() => {
    const root = document.querySelector('#lookPh .v949-ph');
    const head = root && root.querySelector('.v949-head');
    return {
      label: document.querySelectorAll('.look-row .lv')[1].textContent.trim(),
      eyes: root ? root.getAttribute('data-v949-eyes') : '',
      hair: root ? root.getAttribute('data-v949-hair') : '',
      tone: root ? root.getAttribute('data-v949-tone') : '',
      src: head ? head.getAttribute('src') : '',
      v925: document.querySelectorAll('#lookPh .v925-head').length
    };
  });
  const l0 = await readLook();
  assert.equal(l0.label, '동그란 눈 1/2');
  assert.equal(l0.eyes, '0', '증명사진 헤드 = 동그란 눈(e0)');
  assert.equal(l0.hair, '2'); assert.equal(l0.tone, 'lt');
  assert.match(l0.src, /assets\/v932-parts\/head-lt-h2-e0\.webp/, '증명사진이 v9.32 전용 헤드 파츠(v9.49)로 그려진다');
  assert.equal(l0.v925, 0, '옛 v925 고정틀 머리는 걷어 냈다');

  await p.evaluate(() => UI.lookPart('eyes', 1));
  await p.waitForTimeout(320);
  const l1 = await readLook();
  assert.equal(l1.label, '매서운 눈 2/2');
  assert.equal(l1.eyes, '1');
  assert.match(l1.src, /assets\/v932-parts\/head-lt-h2-e1\.webp/, '매서운 눈이면 e1 헤드 파츠');

  await p.evaluate(() => UI.lookPart('eyes', -1));
  await p.waitForTimeout(250);
  await p.evaluate(() => UI.saveLook());
  await p.waitForTimeout(450);
  await p.evaluate(() => { closeSheet(); S.ap = 3; S.injury = 0; save(); renderHome(); });
  await p.waitForTimeout(500);

  /* 로비: v9.32 전신은 완성 일러스트(.v932-rig) · 동그란 눈 설정은 아바타(v925-head)에 반영 */
  const lobby = await p.evaluate(() => {
    const rig = document.querySelector('.v7-hero .rig.art');
    const av = document.querySelector('.v7-av .v949-av');
    const fig = rig && rig.querySelector('.v932-fig');
    const hd = rig && rig.querySelector('.v949-head');
    const r0 = { v932: !!(rig && rig.classList.contains('v932-rig')), fig: fig ? fig.getAttribute('src') : '',
      headSrc: hd ? hd.getAttribute('src') : '', headEyes: hd ? hd.getAttribute('data-v949-eyes') : '',
      avSrc: av ? av.getAttribute('src') : '', eyes: S.look.eyes };
    V99EMO.set('panic');
    const clsPanic = !!(rig && rig.classList.contains('emo-panic'));
    V99EMO.set('normal');
    return { r0, clsPanic };
  });
  assert.equal(lobby.r0.v932, true, '로비 전신은 v9.32 완성 일러스트(.v932-rig)');
  assert.match(lobby.r0.fig, /assets\/v932\/idle-t1-(lt|md|dk)\.webp/, '로비 스프라이트 src');
  assert.equal(lobby.r0.eyes, 0, '저장된 눈매 = 동그란 눈');
  assert.equal(lobby.r0.headEyes, '0', '로비 전신 헤드 파츠도 동그란 눈(e0)');
  assert.match(lobby.r0.headSrc, /head-lt-h2-e0\.webp/);
  assert.equal(lobby.r0.avSrc, lobby.r0.headSrc, '좌상단 작은 아바타도 같은 헤드 파츠(동그란 눈)');
  assert.equal(lobby.clsPanic, true, 'V99EMO 표정 기호는 v932 리그에도 붙는다');

  /* v9.56 — 대화창 흉상(P2.bust)은 v9.33 프로필 아바타 크롭이다(옛 v925 눈매 레이어 없음).
     동그란 눈/매서운 눈 레이어는 P2.rig(SD 흉상 리그)에서 그대로 쓰인다 */
  const bust = await p.evaluate(() => {
    const html = P2.bust({ expr: 'smile', look: { face: 1, eyes: 0, nose: 1, hair: 2, skin: 0 } });
    const rig = P2.rig({ expr: 'smile', look: { face: 1, eyes: 0, nose: 1, hair: 2, skin: 0 } });
    const rig2 = P2.rig({ expr: 'smile', look: { face: 1, eyes: 1, nose: 1, hair: 2, skin: 0 } });
    return { av: html.indexOf('v956-av') >= 0 && html.indexOf('v925') < 0,
      round: rig.indexOf('data-eyelook="round" data-brow="soft"') >= 0 && rig.indexOf('assets/v925/brow-soft.png') >= 0,
      sharp: rig2.indexOf('data-eyelook="sharp" data-brow="normal"') >= 0 };
  });
  assert.equal(bust.av, true, '대화창 흉상: v9.56 v9.33 아바타 크롭');
  assert.equal(bust.round, true, 'P2.rig: 동그란 눈 = round + soft + brow-soft 레이어');
  assert.equal(bust.sharp, true, 'P2.rig: 매서운 눈 = sharp + normal');

  await p.evaluate(() => { UI.go('home'); S.flags.fast = true; });
  await p.waitForTimeout(250);
  assert.deepEqual(G.errors, []);
});

test('v9.27-2 턱 밑·목 겹침: 옛 턱·목 조각을 지우고 턱선·목·목선은 남긴다', async () => {
  const { page: p } = await game();

  /* 이미지 파일 픽셀 실측 — base-*는 195×89, skin*·파츠는 512×512, 의상은 parts 시트 셀 좌표 */
  const px = await p.evaluate(async () => {
    const cells = V92.cells;
    const cache = {};
    async function img(src) {
      if (cache[src]) return cache[src];
      const im = new Image(); im.src = src; await im.decode();
      const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      return (cache[src] = { im, d: g.getImageData(0, 0, c.width, c.height).data });
    }
    const alphaAt = async (src, x, y) => { const i = await img(src); return i.d[(y * i.im.naturalWidth + x) * 4 + 3]; };
    const cellAlpha = async (key, rx, ry) => {
      const c = cells[key]; // [sheet, x, y, w, h, ox, oy]
      return alphaAt('assets/v92/' + c[0] + '.webp', c[1] + rx - c[5], c[2] + ry - c[6]);
    };
    const out = { base: {}, skin: {}, outfit: {} };
    for (const t of ['lt', 'md', 'dk']) {
      const src = 'assets/v92/base-' + t + '.webp';
      /* 옛 턱·입 잔여물 (base 좌표) → 투명, 목·어깨는 그대로 */
      out.base[t] = {
        old: await Promise.all([[50, 6], [70, 10], [90, 15], [60, 2]].map(([x, y]) => alphaAt(src, x, y))),
        keep: await Promise.all([[100, 30], [150, 30], [100, 60]].map(([x, y]) => alphaAt(src, x, y)))
      };
    }
    for (const s of [0, 1, 2]) {
      const src = 'assets/v925/skin' + s + '.png';
      /* 턱선 아래로 튀어나온 옛 목 조각(512 좌표) → 투명, 턱 외곽선·얼굴은 그대로 */
      out.skin[s] = {
        stub: await Promise.all([[300, 428], [320, 420], [340, 412], [280, 434]].map(([x, y]) => alphaAt(src, x, y))),
        keep: await Promise.all([[250, 430], [200, 415], [160, 380]].map(([x, y]) => alphaAt(src, x, y)))
      };
    }
    /* 의상 9종 톤별: 옛 턱 날개가 있던 자리 → 투명, 목·옷깃은 그대로 */
    const wing = { t1: [[110, 198], [125, 205], [120, 210]], t4: [[100, 192], [120, 204], [130, 208]], t5: [[100, 196], [110, 204]], s4: [[90, 188], [95, 192]] };
    const keepPts = { t1: [[150, 220], [155, 225], [170, 214]], t4: [[140, 218], [160, 218], [180, 216], [130, 235]], t5: [[140, 222], [160, 220], [180, 218], [130, 238]], s4: [[150, 220], [155, 225], [170, 214]] };
    for (const tone of ['lt', 'md', 'dk']) {
      for (const base of ['t1', 't4', 't5', 's4']) {
        const key = 'out-' + base + '-' + tone;
        out.outfit[key] = {
          wing: await Promise.all(wing[base].map(([x, y]) => cellAlpha(key, x, y))),
          keep: await Promise.all(keepPts[base].map(([x, y]) => cellAlpha(key, x, y)))
        };
      }
    }
    return out;
  });

  for (const t of ['lt', 'md', 'dk']) {
    assert.ok(px.base[t].old.every(a => a === 0), 'base-' + t + ': 옛 턱·입 잔여물 제거: ' + px.base[t].old);
    assert.ok(px.base[t].keep.every(a => a > 200), 'base-' + t + ': 목·어깨 피부는 그대로: ' + px.base[t].keep);
  }
  for (const s of [0, 1, 2]) {
    assert.ok(px.skin[s].stub.every(a => a === 0), 'skin' + s + ': 턱선 아래 목 조각 제거: ' + px.skin[s].stub);
    assert.ok(px.skin[s].keep.every(a => a > 200), 'skin' + s + ': 턱 외곽선·얼굴은 그대로: ' + px.skin[s].keep);
  }
  for (const key of Object.keys(px.outfit)) {
    const o = px.outfit[key];
    assert.ok(o.wing.every(a => a === 0), key + ': 옛 턱 날개 제거: ' + o.wing);
    /* v9.28에서 목 구멍 위쪽 살색 상단 5행은 목 색으로 페이드한다(0.12→1.0) — 옷깃은 그대로 */
    assert.ok(o.keep.every(a => a > 120), key + ': 목·옷깃은 그대로(상단 페이드 포함): ' + o.keep);
  }

  /* 고정틀 합성: 동그란 눈 캐릭터에 brow-soft 레이어가 함께 조립된다 */
  const html = await p.evaluate(() => P2.rig({ look: { face: 1, eyes: 0, nose: 1, hair: 2, skin: 0 }, robe: 'robe0', gloves: false, shoes: false, expr: 'smile', shadow: false }));
  assert.ok(html.indexOf('assets/v925/brow-soft.png') >= 0, '합성 리그에 brow-soft 레이어');
  assert.ok(html.indexOf('data-brow="soft"') >= 0 && html.indexOf('data-eyes="round"') >= 0, '동그란 눈 머리의 data 속성');
  assert.deepEqual(G.errors, []);
});
