// v9.25 — 고정틀 투명 레이어(clean rig) 회귀 테스트
//  ① 고정틀 머리: 헤어 5종 · 눈 3종 · 눈썹 2종 · 입 5종 · 피부 3톤이 (0,0) 같은 상자에 겹치고
//     표정은 data-eyes/brow/expr 로 레이어만 교체된다 (옛 입·눈 지우개 타원·.headg·FP_SVG·턱 그림자 없음)
//  ② 외형 커스텀 증명사진: v925 고정틀 파츠로 헤어 5종·눈매·피부톤이 그대로 보인다
//  ③ 얼굴 아이템 face1~5(반창고·아이블랙·흉터·별·선글라스): 같은 고정틀 레이어, 얼굴 밖은 그대로
//  ④ .v99-emo 표정 기호: 고정틀 머리(.v925-head) 리그에만 붙고 표정에 맞춰 눈썹·입 레이어도 바뀐다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, goToLiveMatch } from './flow.mjs';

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

/* ── 픽셀 검사 도구: 300×520 리그를 화면 왼쪽 위에 그리고 캔버스 좌표 그대로 읽는다 ── */
async function sampleRig(p, html, pts, clipH) {
  await p.evaluate(({ html }) => {
    let host = document.getElementById('v925host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'v925host';
      host.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:520px;z-index:99999;background:#111';
      document.body.appendChild(host);
    }
    host.innerHTML = html;
    host.querySelectorAll('.rig').forEach(r => { r.style.cssText = 'position:absolute;inset:0;width:300px;height:520px'; });
  }, { html });
  await p.waitForTimeout(140);
  const buf = await p.screenshot({ clip: { x: 0, y: 0, width: 300, height: clipH || 300 } });
  const url = 'data:image/png;base64,' + buf.toString('base64');
  return p.evaluate(async ({ u, pts }) => {
    const img = new Image(); img.src = u; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, img.width, img.height).data;
    return pts.map(([x, y]) => { const i = (y * img.width + x) * 4; return [d[i], d[i + 1], d[i + 2]]; });
  }, { u: url, pts });
}
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

test('v9.25-1 고정틀 머리: 5헤어·눈·눈썹·입·3피부톤이 (0,0) 같은 상자에 겹치고 표정은 레이어만 바뀐다', async () => {
  const { page: p } = await game();
  const info = await p.evaluate(async () => {
    const parts = ['skin0', 'skin1', 'skin2', 'eyes-sharp', 'eyes-round', 'eyes-sleep', 'brow-normal', 'brow-serious',
      'mouth-smile', 'mouth-laugh', 'mouth-serious', 'mouth-awkward', 'mouth-sleep',
      'hair0', 'hair1', 'hair2', 'hair3', 'hair4', 'face1', 'face2', 'face3', 'face4', 'face5'];
    const loads = {};
    for (const name of parts) {
      const im = new Image(); im.src = V925.url(name);
      try { await im.decode(); } catch (e) { loads[name] = false; continue; }
      const c = document.createElement('canvas'); c.width = 512; c.height = 512;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, 512, 512).data;
      const corners = d[3] + d[(511) * 4 + 3] + d[(511 * 512) * 4 + 3] + d[(512 * 512 - 1) * 4 + 3];
      loads[name] = im.naturalWidth === 512 && im.naturalHeight === 512 && corners === 0;
    }
    /* 모든 헤어·피부·눈매 조합이 같은 머리 상자를 쓴다 */
    const host = document.createElement('div');
    host.id = 'v925m';
    host.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:520px;visibility:hidden';
    document.body.appendChild(host);
    const boxes = [];
    const mouthVis = {};
    for (const expr of ['default', 'smile', 'laugh', 'serious', 'awkward', 'sleep']) {
      host.innerHTML = P2.rig({ expr: expr, look: { face: 1, eyes: 1, nose: 1, hair: 0, skin: 1 } });
      const sr = host.querySelector('.v925-head').getBoundingClientRect();
      const visible = [...host.querySelectorAll('.v925-mouth')].filter(e => getComputedStyle(e).display !== 'none')
        .map(e => e.className.replace(/.*v925-m-/, ''));
      const brows = [...host.querySelectorAll('.v925-brow')].filter(e => getComputedStyle(e).display !== 'none')
        .map(e => e.className.replace(/.*v925-b-/, ''));
      const eyes = [...host.querySelectorAll('.v925-eyes')].filter(e => getComputedStyle(e).display !== 'none')
        .map(e => e.className.replace(/.*v925-e-/, ''));
      mouthVis[expr] = { visible, brows, eyes };
      if (expr === 'default') {
        for (const hair of [0, 1, 2, 3, 4]) for (const skin of [0, 1, 2]) {
          host.innerHTML = P2.rig({ expr: 'default', look: { face: 1, eyes: 1, nose: 1, hair, skin } });
          const hb = host.querySelector('.v925-head').getBoundingClientRect();
          const lays = [...host.querySelectorAll('.v925-head .lay')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.getBoundingClientRect());
          boxes.push({
            d: Math.abs(hb.left - sr.left) + Math.abs(hb.top - sr.top) + Math.abs(hb.width - sr.width) + Math.abs(hb.height - sr.height),
            off: Math.max(...lays.map(b => Math.abs(b.left - hb.left) + Math.abs(b.top - hb.top) + Math.abs(b.width - hb.width) + Math.abs(b.height - hb.height))),
            rel: [hb.left / 3, hb.top / 5.2, hb.width / 3, hb.height / 5.2]
          });
        }
      }
    }
    host.remove();
    const html = artOf2({ src: 'assets/hero-sd.png' });
    return {
      loads, boxes, mouthVis,
      legacy: {
        FP_SVG: typeof window.FP_SVG, HEAD_NORM: typeof window.HEAD_NORM,
        chinShadow: typeof window.chinShadowSVG, roundEyes: typeof window.roundEyesSVG,
        headg: html.indexOf('headg') >= 0, lch: html.indexOf('lch') >= 0,
        l8: html.indexOf('lay l8') >= 0, fpHack: html.indexOf('fp-sun') >= 0, svgFace: html.indexOf('<svg viewBox="0 0 300 520"') >= 0 && html.indexOf('band') < 0
      }
    };
  });
  for (const k of Object.keys(info.loads)) assert.equal(info.loads[k], true, k + ': 512×512 RGBA · 모서리 투명');
  assert.equal(info.boxes.length, 15);
  assert.ok(info.boxes.every(b => b.d < 0.6), '헤어·피부 조합이 모두 같은 머리 상자를 쓴다');
  assert.ok(info.boxes.every(b => b.off < 0.6), '모든 머리 파츠가 상자 (0,0)에 그대로 겹친다 (이동·스케일 보정 없음)');
  const rel = info.boxes[0].rel;
  assert.ok(Math.abs(rel[2] - 94.549) < 0.2 && Math.abs(rel[3] - 54.548) < 0.2, '머리 상자 = 512×512 → 300×520 리그의 0.554배: ' + rel);
  assert.deepEqual(info.mouthVis.smile.visible, ['smile']);
  assert.deepEqual(info.mouthVis.laugh.visible, ['laugh']);
  assert.deepEqual(info.mouthVis.serious.visible, ['serious']); assert.deepEqual(info.mouthVis.serious.brows, ['serious']);
  assert.deepEqual(info.mouthVis.awkward.visible, ['awkward']);
  assert.deepEqual(info.mouthVis.sleep.visible, ['sleep']); assert.deepEqual(info.mouthVis.sleep.eyes, ['sleep']);
  assert.deepEqual(info.mouthVis.default.eyes, ['sharp']); assert.deepEqual(info.mouthVis.default.brows, ['normal']);
  // 옛 우회 코드 제거 확인
  assert.equal(info.legacy.FP_SVG, 'undefined', '옛 FP_SVG 좌표 보정 제거');
  assert.equal(info.legacy.HEAD_NORM, 'undefined', '옛 .headg 좌표 밀림 보정 제거');
  assert.equal(info.legacy.chinShadow, 'undefined', '옛 턱 그림자(chinShadowSVG) 제거');
  assert.equal(info.legacy.roundEyes, 'undefined', '옛 동그란 눈 하이라이트 덧그리기 제거');
  assert.equal(info.legacy.headg, false, 'artOf2 결과에 옛 .headg 없음');
  assert.equal(info.legacy.lch, false, '옛 .lch 레이어 없음');
  assert.equal(info.legacy.l8, false, '옛 .l8 레이어 없음');
  assert.equal(info.legacy.fpHack, false, '옛 fp-sun 셀 없음');

  // 피부 3톤 실측 (파츠 팔레트: 밝음 254,229,191 · 보통 254,214,177 · 구릿빛 219,171,132)
  const tones = [[254, 229, 191], [254, 214, 177], [219, 171, 132]];
  const cheek = [[108, 183], [189, 180], [150, 205]];   // 300×520 리그 좌표(왼뺨·오른뺨·턱)
  for (let t = 0; t < 3; t++) {
    const html = await p.evaluate((t) => P2.rig({ expr: 'smile', look: { face: 1, eyes: 1, nose: 1, hair: 0, skin: t }, face: 'face0' }), t);
    const v = await sampleRig(p, '<div style="position:relative;width:300px;height:520px">' + html + '</div>', cheek, 520);
    const ok = v.some(c => dist(c, tones[t]) <= 14);
    assert.ok(ok, '톤 ' + t + ' 얼굴 피부색이 고정틀 파츠 팔레트와 맞는다: ' + JSON.stringify(v));
  }
  // 입 5종이 실제로 서로 다른 픽셀을 그린다 (입 앵커 주변 100..200 × 175..215 에서 다름 확인)
  const anchors = {};
  for (const e of ['smile', 'laugh', 'serious', 'awkward', 'sleep']) {
    const html = await p.evaluate((e) => P2.rig({ expr: e, look: { face: 1, eyes: 1, nose: 1, hair: 0, skin: 1 }, face: 'face0' }), e);
    const buf = await (async () => { await sampleRig(p, '<div style="position:relative;width:300px;height:520px">' + html + '</div>', [[0, 0]]); return p.screenshot({ clip: { x: 100, y: 175, width: 110, height: 42 } }); })();
    anchors[e] = buf.toString('base64');
  }
  assert.equal(new Set(Object.values(anchors)).size, 5, '입 5종(미소·활짝·진지·어색·잠)이 모두 다르게 그려진다');
  await p.evaluate(() => { const h = document.getElementById('v925host'); if (h) h.remove(); });
  assert.deepEqual(G.errors, []);
});

test('v9.25-2 (v9.49) 외형 커스텀 증명사진: v9.32 스프라이트 + v9.32 전용 헤드 파츠로 그린다 — 헤어 5종·눈매·피부톤·의상이 그대로 보인다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes(); S.look = { face: 1, eyes: 1, nose: 1, hair: 0, skin: 1 }; S.gear.hair = 'hair0'; save(); renderHome(); });
  await p.waitForTimeout(300);

  const direct = await p.evaluate(() => {
    const looks = [0, 1, 2, 3, 4].map(h => ({ face: 1, eyes: 1, nose: 1, hair: h, skin: 1 }));
    const htmls = looks.map(l => portraitHTML(l));
    const e0 = portraitHTML(Object.assign({}, looks[0], { eyes: 0 }));
    const s2 = portraitHTML(Object.assign({}, looks[0], { skin: 2 }));
    return {
      unique: new Set(htmls).size,
      parts: htmls.every(h => h.indexOf('class="v99-ph v923-ph v949-ph"') >= 0 && h.indexOf('class="v949-head"') >= 0 && h.indexOf('class="v932-fig"') >= 0),
      hairOk: htmls.every((h, i) => h.indexOf('assets/v932-parts/head-md-h' + i + '-e1.webp') >= 0),
      noPhoto: htmls.every(h => h.indexOf('face-h') < 0),
      eyesDiffer: e0 !== htmls[0] && e0.indexOf('assets/v932-parts/head-md-h0-e0.webp') >= 0 && htmls[0].indexOf('assets/v932-parts/head-md-h0-e1.webp') >= 0,
      skinDiffer: s2 !== htmls[0] && s2.indexOf('assets/v932-parts/head-dk-h0-e1.webp') >= 0 && s2.indexOf('assets/v932/idle-t1-dk.webp') >= 0
    };
  });
  assert.equal(direct.unique, 5, '헤어 5종 증명사진이 모두 다른 모습이다 (0·2 중복 없음)');
  assert.equal(direct.parts, true, '증명사진은 v9.32 스프라이트 + v9.49 헤드 파츠(v949-head)로 그린다');
  assert.equal(direct.hairOk, true, '증명사진에 고른 헤어 파츠(head-md-h0~4)가 하나씩 들어간다');
  assert.equal(direct.noPhoto, true, '옛 얼굴 사진 에셋(face-h*)은 쓰지 않는다');
  assert.equal(direct.eyesDiffer, true, '눈매(동그란 눈 e0 / 매서운 눈 e1)가 미리보기에 반영된다');
  assert.equal(direct.skinDiffer, true, '피부톤(dk)이 미리보기 헤드·스프라이트에 반영된다');

  await p.evaluate(() => UI.openLook());
  await p.waitForTimeout(450);
  const snaps = [];
  for (let i = 0; i < 5; i++) {
    snaps.push(await p.evaluate(() => {
      const head = document.querySelector('#lookPh .v949-ph .v949-head');
      return { hair: G2.lookTmp.look.hair, src: head ? head.getAttribute('src') : '' };
    }));
    if (i < 4) { await p.evaluate(() => UI.lookPart('hair', 1)); await p.waitForTimeout(280); }
  }
  assert.deepEqual(snaps.map(s => s.hair), [0, 1, 2, 3, 4]);
  assert.ok(snaps.every(s => /assets\/v932-parts\/head-md-h\d-e1\.webp/.test(s.src)), '#lookPh 에 헤드 파츠가 그려진다');
  assert.equal(new Set(snaps.map(s => s.src)).size, 5, '헤어를 넘길 때마다 머리 파츠가 실제로 바뀐다');

  await p.evaluate(() => { UI.lookPart('eyes', 1); });
  await p.waitForTimeout(220);
  assert.equal(await p.evaluate(() => document.querySelector('#lookPh .v949-ph').getAttribute('data-v949-eyes')), '0', '눈매를 바꾸면 헤드 파츠가 동그란 눈(e0)으로 바뀐다');
  assert.match(await p.evaluate(() => document.querySelector('#lookPh .v949-ph .v949-head').getAttribute('src')), /head-md-h4-e0\.webp/);
  await p.evaluate(() => { UI.lookPart('skin', 1); });
  await p.waitForTimeout(220);
  assert.match(await p.evaluate(() => document.querySelector('#lookPh .v949-ph .v949-head').getAttribute('src')), /head-dk-h4-e0\.webp/, '구릿빛 피부(dk)');
  await p.evaluate(() => UI.saveLook());
  await p.waitForTimeout(400);
  await p.evaluate(() => UI.go('player'));
  await p.waitForTimeout(450);
  const player = await p.evaluate(() => ({
    v9p: !!document.querySelector('.v9p-photo .v949-ph .v932-rig .v949-head'),
    pf: !!document.querySelector('.pf-photo .v949-ph .v932-rig .v949-head'),
    photoImg: document.querySelectorAll('.v9p-photo img[src*="face-h"], .pf-photo img[src*="face-h"]').length
  }));
  assert.equal(player.v9p || player.pf, true, '선수 탭 사진이 v9.32 스프라이트 + v9.49 헤드 파츠로 그려진다');
  assert.equal(player.photoImg, 0, '선수 탭에 옛 얼굴 사진이 남지 않는다');
  await p.evaluate(() => { UI.go('home'); S.flags.fast = true; });
  await p.waitForTimeout(250);
  assert.deepEqual(G.errors, []);
});

test('v9.25-3 얼굴 아이템 face1~5: 같은 고정틀 레이어로 얹히고 얼굴 밖은 바꾸지 않는다', async () => {
  const { page: p } = await game();
  const rig = (face) => p.evaluate((face) => artOf2({
    look: { face: 1, eyes: 1, nose: 1, hair: 4, skin: 1 },
    gear: { robe: 'robe0', glove: 'glove0', shoe: 'shoe0', hair: 'hair4', face, style: 'style0' }, shadow: false
  }), face);

  const htmls = {};
  for (const f of ['face0', 'face1', 'face2', 'face3', 'face4', 'face5']) htmls[f] = await rig(f);
  for (let i = 1; i <= 5; i++) {
    assert.ok(htmls['face' + i].indexOf('assets/v925/face' + i + '.png') >= 0, 'face' + i + ' 고정틀 레이어');
    assert.ok(htmls['face' + i].indexOf('fp-sun') < 0, 'face' + i + ': 옛 fp-sun 셀·SVG 보정 없음');
  }
  assert.equal(htmls.face0.indexOf('assets/v925/face'), -1, 'face0 은 얼굴 아이템 없음');

  /* 각 아이템 영역(300×520 캔버스, 512 파츠 → 0.554배)과 얼굴 밖 기준점 */
  const outside = [[150, 40], [170, 230], [230, 250], [80, 240], [250, 120]];
  const probe = {
    face1: [140, 170],   // 콧등 반창고
    face2: [113, 182],   // 왼쪽 눈 아래 아이블랙 테이프
    face3: [186, 172],   // 오른뺨 흉터
    face4: [107, 180],   // 왼뺨 별 타투
    face5: [110, 161]    // 왼눈 위 선글라스 렌즈
  };
  const pts = outside.concat(Object.values(probe));
  const v0 = await sampleRig(p, '<div style="position:relative;width:300px;height:320px">' + htmls.face0 + '</div>', pts, 320);
  const keys = Object.keys(probe);
  for (let i = 0; i < keys.length; i++) {
    const f = keys[i];
    const v = await sampleRig(p, '<div style="position:relative;width:300px;height:320px">' + htmls[f] + '</div>', pts, 320);
    for (let k = 0; k < outside.length; k++) {
      assert.ok(dist(v[k], v0[k]) <= 16, f + ' 가 얼굴 밖(' + outside[k] + ')을 바꿨다: ' + JSON.stringify(v0[k]) + ' vs ' + JSON.stringify(v[k]));
    }
    const c0 = v0[outside.length + i], c1 = v[outside.length + i];
    if (f === 'face5') {
      assert.ok(dist(c0, c1) > 55, 'face5 선글라스가 눈을 덮는다: ' + JSON.stringify(c0) + ' -> ' + JSON.stringify(c1));
      assert.ok(c1[2] >= c1[0] && c1[0] + c1[1] + c1[2] < 360, '선글라스 렌즈는 어두운 남색: ' + JSON.stringify(c1));
    } else {
      assert.ok(dist(c0, c1) > 40, f + ' 아이템이 제자리(' + probe[f] + ')에 그려진다: ' + JSON.stringify(c0) + ' -> ' + JSON.stringify(c1));
    }
  }
  await p.evaluate(() => { const h = document.getElementById('v925host'); if (h) h.remove(); });
  assert.deepEqual(G.errors, []);
});

test('v9.25-4 (v9.32) .v99-emo 표정 기호: 완성 일러스트 리그(.v932-rig)에도 .art-anim 안에 붙고 원화 얼굴 좌표(viewBox)로 맞춘다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes(); S.look = { face: 1, eyes: 0, nose: 1, hair: 4, skin: 2 }; S.gear.hair = 'hair4'; save(); renderHome(); });
  await p.waitForTimeout(450);

  const lobby = await p.evaluate(() => {
    const rig = document.querySelector('.v7-hero .rig.art');
    const emo = rig && rig.querySelector('.v99-emo');
    V99EMO.set('serious');
    const head = rig && rig.querySelector('.v925-head');
    const vis = sel => { const e = rig && rig.querySelector(sel); return !!(e && getComputedStyle(e).display !== 'none'); };
    const ser = emo && emo.querySelector('.e-serious path');
    const d = ser ? ser.getAttribute('d') : '';
    const xs = (d.match(/M-?\d+/g) || []).map(s => Math.abs(Number(s.slice(1))));
    const er = emo ? emo.getBoundingClientRect() : null;
    const ar = rig ? rig.querySelector('.art-anim').getBoundingClientRect() : null;
    return {
      emo: !!emo, inAnim: !!(rig && rig.querySelector('.art-anim > .v99-emo')),
      par: emo ? emo.querySelector('svg').getAttribute('preserveAspectRatio') : '',
      viewBox: emo && emo.querySelector('svg') ? emo.querySelector('svg').getAttribute('viewBox') : '',
      v932: !!(rig && rig.classList.contains('v932-rig')),
      fills: !!(er && ar && Math.abs(er.width - ar.width) < 1.5 && Math.abs(er.height - ar.height) < 1.5),
      d, xs, oldBars: d.indexOf('M116 112h34') >= 0 || d.indexOf('M154 112h34') >= 0,
      head: !!head, emoSerious: !!(rig && rig.classList.contains('emo-serious')),
      seriousOn: vis('.e-serious')
    };
  });
  assert.equal(lobby.emo, true, '로비 캐릭터에 표정 기호 레이어');
  assert.equal(lobby.inAnim, true, '몸(.art-anim)과 함께 움직이도록 .art-anim 안에 붙는다');
  assert.equal(lobby.par, 'none', '리그 박스를 꽉 채워 늘어난다 (시합 박스에서도 어긋나지 않음)');
  assert.equal(lobby.fills, true, '기호 SVG 가 리그 박스 전체(같은 좌표계)를 쓴다');
  assert.equal(lobby.oldBars, false, '얼굴 위 가로 눈썹선(M116 112h34 …)은 제거됐다');
  assert.ok(lobby.xs.length >= 4 && lobby.xs.every(x => x < 75 || x > 225), '집중선은 머리 옆에만 있다: ' + lobby.d);
  assert.equal(lobby.v932, true, 'v9.32 완성 일러스트 리그');
  assert.equal(lobby.viewBox, '-92 -48 484 839', 'v9.32 얼굴 중심(150,132)·0.62배로 맞춘 viewBox');
  assert.equal(lobby.head, false, 'v9.32 전신에는 옛 고정틀 머리(.v925-head) 없음');
  assert.equal(lobby.emoSerious, true, '진지 표정이면 리그에 emo-serious 클래스');
  assert.equal(lobby.seriousOn, true, '진지 집중선 표시');

  await goToLiveMatch(p);
  await p.waitForTimeout(500);
  const match = await p.evaluate(() => {
    const me = document.querySelector('#fme .rig.art');
    const op = document.querySelector('#fopp .rig.art');
    const emo = me && me.querySelector('.v99-emo');
    const er = emo ? emo.getBoundingClientRect() : null;
    const ar = me ? me.querySelector('.art-anim').getBoundingClientRect() : null;
    const head = me && me.querySelector('.v925-head');
    return {
      fmeEmo: !!emo, fmeCls: me ? me.className : '',
      inAnim: !!(me && me.querySelector('.art-anim > .v99-emo')),
      fills: !!(er && ar && Math.abs(er.width - ar.width) < 1.5 && Math.abs(er.height - ar.height) < 1.5),
      par: emo ? emo.querySelector('svg').getAttribute('preserveAspectRatio') : '',
      fmeHead: !!head, fmeV932: !!(me && me.classList.contains('v932-rig')),
      foppHead: !!(op && op.querySelector('.v925-head')), foppEmo: !!(op && op.querySelector('.v99-emo'))
    };
  });
  assert.equal(match.fmeEmo, true, '시합 내 캐릭터(fme)에 표정 기호');
  assert.match(match.fmeCls, /emo-serious/, '시합 중 진지 표정');
  assert.equal(match.inAnim, true);
  assert.equal(match.fills, true, '시합 박스(가로로 긴 비율)에서도 기호 레이어가 리그 박스와 일치');
  assert.equal(match.par, 'none');
  assert.equal(match.fmeHead, false, 'v9.32 시합 캐릭터는 완성 일러스트(.v932-rig) — 옛 .v925-head 없음');
  assert.equal(match.fmeV932, true, '시합 fme 도 v9.32 완성 일러스트 리그');
  assert.equal(match.foppHead, false, '상대(opp-a/rival)는 단일 그림');
  assert.equal(match.foppEmo, false, '상대에게는 엉뚱한 좌표로 기호를 붙이지 않는다');
  assert.deepEqual(G.errors, []);
});
