// v9.23 — 커스텀·캐릭터 겹침 4종 회귀 테스트
//  ① 대화창·휴식 표정 패치(mouthPatch·sleep 눈 패치)가 모든 헤어·피부톤에서 원래 입·눈을 완전히 덮고 피부색이 맞는다
//  ② 시합·로비 .v99-emo 표정 기호 — 좌표가 머리와 같은 리그 박스(preserveAspectRatio none), 얼굴 위 눈썹선 제거, 상대(단일 그림) 제외
//  ③ 외형 커스텀 증명사진 — 사진 에셋 대신 V92 파츠(artOf2): 헤어 5종이 서로 다른 모습, 눈매·피부톤·의상 반영, 선수 탭 미리보기
//  ④ face5 다크 선글라스 — 머리·귀·목이 든 fp-sun 셀 대신 인라인 SVG, 눈을 덮고 머리·목은 그대로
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
const PX = {
  ref: [148, 172],                                                   // 입 위 피부(기준 피부색)
  mouth: [[135, 189], [150, 196]],                                   // 원래 입: 왼 입꼬리 · 아래 테두리
  eyes: [[100, 152], [170, 140], [186, 158], [180, 143], [160, 155]], // 원래 눈(흰자·눈동자)
  brows: [[171, 126], [163, 132]]                                    // 원래 눈썹(수면 표정에서 그대로 남아야 한다)
};
async function sampleRig(p, html, pts, clipH) {
  await p.evaluate(({ html }) => {
    let host = document.getElementById('v923host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'v923host';
      host.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:520px;z-index:99999;background:#111';
      document.body.appendChild(host);
    }
    host.innerHTML = html;
    host.querySelectorAll('.rig').forEach(r => { r.style.cssText = 'position:absolute;inset:0;width:300px;height:520px'; });
  }, { html });
  await p.waitForTimeout(110);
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

test('v9.23-1 표정 패치: 5종 헤어 모두 원래 입·눈을 피부색으로 완전히 덮는다 (입 두 개·눈 두 개 없음)', async () => {
  const { page: p } = await game();
  const pts = [PX.ref].concat(PX.mouth, PX.eyes, PX.brows);
  const ri = 0, mi = 1, ei = 3, bi = 8;   // pts 안의 위치
  for (let h = 0; h < 5; h++) {
    const rig = (expr) => p.evaluate(({ h, expr }) => P2.rig({ look: { face: 1, eyes: 1, nose: 1, hair: h, skin: 1 }, expr }), { h, expr });
    const base = await sampleRig(p, '<div style="position:relative;width:300px;height:520px">' + await rig('default') + '</div>', pts);
    const ref = base[ri];
    for (let k = mi; k < mi + 2; k++) assert.ok(dist(base[k], ref) > 60, `h${h}: 기본 표정의 원래 입(${pts[k]})이 피부가 아니다`);
    for (let k = ei; k < ei + 5; k++) assert.ok(dist(base[k], ref) > 60, `h${h}: 기본 표정의 원래 눈(${pts[k]})이 피부가 아니다`);

    for (const expr of ['smile', 'awkward', 'serious', 'sleep']) {
      const v = await sampleRig(p, '<div style="position:relative;width:300px;height:520px">' + await rig(expr) + '</div>', pts);
      for (let k = mi; k < mi + 2; k++) {
        assert.ok(dist(v[k], ref) <= 30,
          `h${h} ${expr}: 원래 입 자리(${pts[k]})에 이전 입이 남아 있다 ` + JSON.stringify(v[k]) + ' vs ' + JSON.stringify(ref));
      }
      if (expr === 'sleep') {
        for (let k = ei; k < ei + 5; k++) {
          assert.ok(dist(v[k], ref) <= 30,
            `h${h} sleep: 원래 눈 자리(${pts[k]})가 덮이지 않았다 ` + JSON.stringify(v[k]));
        }
        for (let k = bi; k < bi + 2; k++) {
          const c = v[k];
          assert.ok(c[0] + c[1] + c[2] < 200, `h${h} sleep: 눈썹(${pts[k]})은 지워지지 않고 남는다 ` + JSON.stringify(c));
        }
      }
    }
  }
  // 피부톤 3종 — 지우개 색이 실제 얼굴색(파츠 실측: 밝음 #FFE7C3 · 중간 #FED7B2 · 구릿빛 #D9A67A)과 맞는다
  const tones = [[255, 231, 196], [254, 215, 178], [217, 166, 122]];
  const tp = [PX.ref, PX.eyes[0], PX.eyes[1], PX.eyes[4], PX.eyes[2]];
  for (let t = 0; t < 3; t++) {
    const html = await p.evaluate((t) => P2.rig({ look: { face: 1, eyes: 1, nose: 1, hair: 0, skin: t }, expr: 'sleep' }), t);
    const v = await sampleRig(p, '<div style="position:relative;width:300px;height:520px">' + html + '</div>', tp);
    assert.ok(dist(v[0], tones[t]) <= 18, `톤 ${t}: 기준 피부색이 파츠 얼굴색과 다르다 ` + JSON.stringify(v[0]));
    for (let k = 1; k < tp.length; k++) assert.ok(dist(v[k], v[0]) <= 30, `톤 ${t}: 눈 자리(${tp[k]})가 피부색으로 덮여야 한다 ` + JSON.stringify(v[k]));
  }
  // 패치 타원 수: sleep = 입 1 + 눈 2, 나머지 = 입 1
  const n = await p.evaluate(() => {
    const count = (svg, hex) => (svg.match(new RegExp('fill="' + hex + '"', 'g')) || []).length;
    return {
      sleep: count(P2.exprSVG('sleep', 1), '#FED7B2'),
      smile: count(P2.exprSVG('smile', 1), '#FED7B2'),
      serious: count(P2.exprSVG('serious', 1), '#FED7B2'),
      oldGrad: P2.exprSVG('sleep', 1).indexOf('p2m') >= 0
    };
  });
  assert.equal(n.sleep, 3, 'sleep 는 입 패치 1 + 눈 패치 2');
  assert.equal(n.smile, 1, 'smile 입 패치 1');
  assert.equal(n.serious, 1, 'serious 입 패치 1');
  assert.equal(n.oldGrad, false, '반투명 그라데이션 지우개(p2m)는 더 이상 쓰지 않는다');
  await p.evaluate(() => { const h = document.getElementById('v923host'); if (h) h.remove(); });
  assert.deepEqual(G.errors, []);
});

test('v9.23-2 외형 커스텀 증명사진: V92 파츠 미리보기 — 헤어 5종이 서로 다르고 눈매·피부톤·의상을 그대로 보여 준다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes(); S.look = { face: 1, eyes: 1, nose: 1, hair: 0, skin: 1 }; S.gear.hair = 'hair0'; save(); renderHome(); });
  await p.waitForTimeout(300);

  // portraitHTML: 헤어 5종 모두 다른 파츠(V92 레이어)로 그린다 — 사진 에셋(img face-h*) 없음
  const direct = await p.evaluate(() => {
    const looks = [0, 1, 2, 3, 4].map(h => ({ face: 1, eyes: 1, nose: 1, hair: h, skin: 1 }));
    const htmls = looks.map(l => portraitHTML(l));
    const e0 = portraitHTML(Object.assign({}, looks[0], { eyes: 0 }));
    const s2 = portraitHTML(Object.assign({}, looks[0], { skin: 2 }));
    return {
      unique: new Set(htmls).size,
      parts: htmls.every(h => h.indexOf('class="v99-ph v923-ph"') >= 0 && h.indexOf('class="headg"') >= 0),
      noPhoto: htmls.every(h => h.indexOf('face-h') < 0),
      eyesDiffer: e0 !== htmls[0] && e0.indexOf('lay l8') >= 0,
      skinDiffer: s2 !== htmls[0] && s2.indexOf('base-dk') >= 0
    };
  });
  assert.equal(direct.unique, 5, '헤어 5종 증명사진이 모두 다른 모습이다 (0·2 중복 없음)');
  assert.equal(direct.parts, true, '증명사진은 V92 파츠(rig>headg)로 그린다');
  assert.equal(direct.noPhoto, true, '옛 얼굴 사진 에셋(face-h*)은 쓰지 않는다');
  assert.equal(direct.eyesDiffer, true, '눈매(동그란 눈 하이라이트)가 미리보기에 반영된다');
  assert.equal(direct.skinDiffer, true, '피부톤이 미리보기 몸통(base-dk)에 반영된다');

  // 외형 커스텀 화면: 헤어를 넘길 때마다 #lookPh 가 다른 얼굴을 그린다
  await p.evaluate(() => UI.openLook());
  await p.waitForTimeout(450);
  const snaps = [];
  for (let i = 0; i < 5; i++) {
    snaps.push(await p.evaluate(() => {
      const ph = document.querySelector('#lookPh');
      const head = ph && ph.querySelector('.v923-ph .rig.art .headg > .lay.l4');
      return { hair: G2.lookTmp.look.hair, style: head ? head.getAttribute('style').split('background-image')[0] : '' };
    }));
    if (i < 4) { await p.evaluate(() => UI.lookPart('hair', 1)); await p.waitForTimeout(280); }
  }
  assert.deepEqual(snaps.map(s => s.hair), [0, 1, 2, 3, 4]);
  assert.ok(snaps.every(s => s.style), '#lookPh 에 파츠 머리 레이어가 그려진다');
  assert.equal(new Set(snaps.map(s => s.style)).size, 5, '헤어를 넘길 때마다 머리 파츠 좌표가 실제로 바뀐다');

  // 눈매·피부톤 바꾸고 등록 → 선수 탭 미리보기도 파츠
  await p.evaluate(() => { UI.lookPart('eyes', 1); });
  await p.waitForTimeout(220);
  assert.equal(await p.evaluate(() => !!document.querySelector('#lookPh .v923-ph .lay.l8')), true, '동그란 눈 하이라이트 레이어');
  await p.evaluate(() => { UI.lookPart('skin', 1); });
  await p.waitForTimeout(220);
  assert.equal(await p.evaluate(() => !!document.querySelector('#lookPh .v923-ph .lay.l0[style*="base-dk"]')), true, '구릿빛 피부(base-dk)');
  await p.evaluate(() => UI.saveLook());
  await p.waitForTimeout(400);
  await p.evaluate(() => UI.go('player'));
  await p.waitForTimeout(450);
  const player = await p.evaluate(() => ({
    v9p: !!document.querySelector('.v9p-photo .v923-ph .rig.art .headg'),
    photoImg: document.querySelectorAll('.v9p-photo img[src*="face-h"], .pf-photo img[src*="face-h"]').length
  }));
  assert.equal(player.v9p, true, '선수 탭 미리보기(.v9p-photo)가 V92 파츠로 그려진다');
  assert.equal(player.photoImg, 0, '선수 탭에 옛 얼굴 사진이 남지 않는다');
  await p.evaluate(() => { UI.go('home'); S.flags.fast = true; });
  await p.waitForTimeout(250);
  assert.deepEqual(G.errors, []);
});

test('v9.23-3 face5 다크 선글라스: 머리·목 조각 없이 선글라스만 얹고 눈을 덮는다', async () => {
  const { page: p } = await game();
  const rig = (face) => p.evaluate((face) => artOf2({
    look: { face: 1, eyes: 1, nose: 1, hair: 4, skin: 2 },
    gear: { robe: 'robe0', glove: 'glove0', shoe: 'shoe0', hair: 'hair4', face, style: 'style0' }, shadow: false
  }), face);

  const html5 = await rig('face5'), html0 = await rig('face0');
  const info = await p.evaluate(({ a, b }) => ({
    svg: /class="lay l7"[^>]*>\s*<svg/.test(a),
    oldCell: a.indexOf('fp-sun') >= 0 || /class="lay l7" style="[^"]*background-image/.test(a),
    differs: a !== b
  }), { a: html5, b: html0 });
  assert.equal(info.svg, true, '선글라스는 인라인 SVG 로 그린다');
  assert.equal(info.oldCell, false, '머리·귀·목이 든 fp-sun 시트 셀은 쓰지 않는다');
  assert.equal(info.differs, true, 'face5 와 face0 의 착용 그림이 다르다');

  const outside = [[150, 40], [170, 230], [230, 250], [80, 240]];
  const inside = [[108, 162], [176, 153], [97, 166], [100, 152]];
  const pts = outside.concat(inside);
  const v0 = await sampleRig(p, '<div style="position:relative;width:300px;height:320px">' + html0 + '</div>', pts, 320);
  const v5 = await sampleRig(p, '<div style="position:relative;width:300px;height:320px">' + html5 + '</div>', pts, 320);
  // 머리·목·귀(선글라스 영역 밖)는 face0 과 똑같이 남는다 — 예전 fp-sun 셀처럼 머리·목이 덧붙지 않는다
  for (let k = 0; k < outside.length; k++) {
    const d = dist(v0[k], v5[k]);
    assert.ok(d <= 16, `face5 가 선글라스 밖(${outside[k]})을 바꿨다: ` + JSON.stringify(v0[k]) + ' vs ' + JSON.stringify(v5[k]));
  }
  // 눈 영역은 선글라스 렌즈(어두운 남색)로 덮인다 — 흰자·눈동자 원래 색이 아니다
  for (let k = outside.length; k < pts.length; k++) {
    const c5 = v5[k], c0 = v0[k];
    assert.ok(dist(c0, c5) > 55, `face5 렌즈가 눈(${pts[k]})을 덮어야 한다: ` + JSON.stringify(c0) + ' -> ' + JSON.stringify(c5));
    assert.ok(c5[2] >= c5[0] && c5[0] + c5[1] + c5[2] < 330, `렌즈는 어두운 남색(${pts[k]}): ` + JSON.stringify(c5));
  }
  await p.evaluate(() => { const h = document.getElementById('v923host'); if (h) h.remove(); });
  assert.deepEqual(G.errors, []);
});

test('v9.23-4 .v99-emo 표정 기호: 머리 좌표계에 맞고, 얼굴 위 눈썹선은 없고, 상대에게는 붙지 않는다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { closeSheet(); if (window.v7CloseAllScenes) v7CloseAllScenes(); S.look = { face: 1, eyes: 0, nose: 1, hair: 4, skin: 2 }; S.gear.hair = 'hair4'; save(); renderHome(); });
  await p.waitForTimeout(450);

  const lobby = await p.evaluate(() => {
    const rig = document.querySelector('.v7-hero .rig.art');
    const emo = rig && rig.querySelector('.v99-emo');
    V99EMO.set('serious');
    const ser = emo && emo.querySelector('.e-serious path');
    const d = ser ? ser.getAttribute('d') : '';
    const xs = (d.match(/M-?\d+/g) || []).map(s => Math.abs(Number(s.slice(1))));
    const er = emo ? emo.getBoundingClientRect() : null;
    const ar = rig ? rig.querySelector('.art-anim').getBoundingClientRect() : null;
    return {
      emo: !!emo, inAnim: !!(rig && rig.querySelector('.art-anim > .v99-emo')),
      par: emo ? emo.querySelector('svg').getAttribute('preserveAspectRatio') : '',
      fills: !!(er && ar && Math.abs(er.width - ar.width) < 1.5 && Math.abs(er.height - ar.height) < 1.5),
      d, xs, oldBars: d.indexOf('M116 112h34') >= 0 || d.indexOf('M154 112h34') >= 0
    };
  });
  assert.equal(lobby.emo, true, '로비 캐릭터에 표정 기호 레이어');
  assert.equal(lobby.inAnim, true, '몸(.art-anim)과 함께 움직이도록 .art-anim 안에 붙는다');
  assert.equal(lobby.par, 'none', '리그 박스를 꽉 채워 늘어난다 (시합 박스에서도 어긋나지 않음)');
  assert.equal(lobby.fills, true, '기호 SVG 가 리그 박스 전체(같은 좌표계)를 쓴다');
  assert.equal(lobby.oldBars, false, '얼굴 위 가로 눈썹선(M116 112h34 …)은 제거됐다');
  assert.ok(lobby.xs.length >= 4 && lobby.xs.every(x => x < 75 || x > 225), '집중선은 머리 옆에만 있다: ' + lobby.d);

  // 시합: fme 에는 붙고, 단일 그림 상대(fopp)에는 붙지 않는다
  await goToLiveMatch(p);
  await p.waitForTimeout(500);
  const match = await p.evaluate(() => {
    const me = document.querySelector('#fme .rig.art');
    const op = document.querySelector('#fopp .rig.art');
    const emo = me && me.querySelector('.v99-emo');
    const er = emo ? emo.getBoundingClientRect() : null;
    const ar = me ? me.querySelector('.art-anim').getBoundingClientRect() : null;
    return {
      fmeEmo: !!emo, fmeCls: me ? me.className : '',
      inAnim: !!(me && me.querySelector('.art-anim > .v99-emo')),
      fills: !!(er && ar && Math.abs(er.width - ar.width) < 1.5 && Math.abs(er.height - ar.height) < 1.5),
      par: emo ? emo.querySelector('svg').getAttribute('preserveAspectRatio') : '',
      foppHead: !!(op && op.querySelector('.headg')), foppEmo: !!(op && op.querySelector('.v99-emo'))
    };
  });
  assert.equal(match.fmeEmo, true, '시합 내 캐릭터(fme)에 표정 기호');
  assert.match(match.fmeCls, /emo-serious/, '시합 중 진지 표정');
  assert.equal(match.inAnim, true);
  assert.equal(match.fills, true, '시합 박스(가로로 긴 비율)에서도 기호 레이어가 리그 박스와 일치');
  assert.equal(match.par, 'none');
  assert.equal(match.foppHead, false, '상대(opp-a/rival)는 단일 그림');
  assert.equal(match.foppEmo, false, '상대에게는 엉뚱한 좌표로 기호를 붙이지 않는다');
  assert.deepEqual(G.errors, []);
});
