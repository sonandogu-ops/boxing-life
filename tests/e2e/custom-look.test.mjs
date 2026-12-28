// v9.9 외형 커스텀 → 로비 2D SD 캐릭터 연동 회귀 테스트
//  ① 만들 때 고른 헤어가 기본 머리(hair0)에 덮여 로비에 안 나오던 문제
//  ② 외형 편집에서 저장한 피부·헤어가 로비에 바로 반영되고, 새로고침(세이브 로드) 후에도 유지되는지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, press, birthStep } from './flow.mjs';

async function createWithLook(p, { hair = 0, skin = 1 } = {}) {
  await p.click('text=시작하기');
  await p.waitForTimeout(300);
  await press(p, 'UI.saveName()');
  await p.waitForTimeout(250);
  for (const [k, d] of [['hair', hair], ['skin', skin - 1]]) {
    for (let i = 0; i < d; i++) { await p.evaluate((k) => UI.lookPart(k, 1), k); await p.waitForTimeout(80); }
  }
  /* v9.48 — 타고난 특성 → 문항 4개 → 첫 출발(문항 답으로 정해진 결과) → 첫 체육관 */
  for (const oc of ["UI.createLookDone()", "UI.pickTrait('complete')", "UI.traitDone()", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)"]) {
    await p.waitForTimeout(220);
    assert.ok(await press(p, oc), '생성 단계 버튼: ' + oc);
  }
  await birthStep(p);
  for (const oc of ["UI.pickGym('daeseong')"]) {
    await p.waitForTimeout(220);
    assert.ok(await press(p, oc), '생성 단계 버튼: ' + oc);
  }
  for (let i = 0; i < 16; i++) {
    await p.waitForTimeout(220);
    if (await press(p, 'UI.cineEnd()')) break;
    await press(p, 'UI.cineNext()');
  }
  await p.waitForTimeout(500);
}

test('외형: 만들 때 고른 피부톤과 헤어가 로비 전신(v9.32 일러스트)·아바타·증명사진에 그대로 나온다', async (t) => {
  const g = await openGame();
  t.after(() => g.close());
  const p = g.page;
  await createWithLook(p, { hair: 3, skin: 2 });

  const r = await p.evaluate(() => {
    var html = artOf({ src: 'assets/hero-sd.png' });
    var fig = document.querySelector('.v7-hero .rig.art .v932-fig');
    var av = document.querySelector('.v7-av');
    var hd = document.querySelector('.v7-hero .rig.art .v949-head');
    return {
      look: S.look.hair, gear: S.gear.hair,
      heroTone: html.indexOf('assets/v932/idle-t1-dk.webp') >= 0,
      heroV932: !!document.querySelector('.v7-hero .rig.art.v932-rig'),
      figTone: fig ? fig.getAttribute('src') : '',
      heroHead: hd ? hd.getAttribute('src') : '',
      avHair: av ? av.innerHTML.indexOf('assets/v932-parts/head-dk-h3-e1.webp') >= 0 : false,
      photoHair: portraitHTML(S.look).indexOf('assets/v932-parts/head-dk-h3-e1.webp') >= 0 && portraitHTML(S.look).indexOf('assets/v932/idle-t1-dk.webp') >= 0,
      head: !!document.querySelector('.v7-hero .rig.art .v925-head'),
      oldChin: document.querySelectorAll('.v7-hero .rig.art .lay.lch, .v7-hero .rig.art .headg').length
    };
  });
  assert.equal(r.look, 3, 'look.hair');
  assert.equal(r.gear, 'hair3', '헤어 슬롯도 같이 맞춰진다');
  assert.ok(r.heroTone && r.heroV932, '로비 전신은 고른 피부톤(dk)의 v9.32 완성 일러스트로 그려진다');
  assert.match(r.figTone, /assets\/v932\/idle-t1-dk\.webp/, '로비 스프라이트 src = idle-t1-dk');
  assert.equal(r.heroHead, 'assets/v932-parts/head-dk-h3-e1.webp', '로비 전신에 고른 헤어(hair3)·피부톤(dk) 헤드 파츠가 덮인다');
  assert.ok(r.avHair, '좌상단 아바타는 같은 v9.32 헤드 파츠(head-dk-h3-e1)로 그려진다');
  assert.ok(r.photoHair, '증명사진도 고른 머리(hair3)·피부톤(dk) v9.32 스프라이트 + 헤드 파츠로 그려진다');
  assert.equal(r.head, false, 'v9.32 전신 일러스트에는 옛 고정틀 머리(.v925-head)가 없다');
  assert.equal(r.oldChin, 0, '옛 .headg 좌표 보정·턱 그림자(.lch) 레이어는 없다');
  assert.deepEqual(g.errors, []);
});

test('외형: 편집에서 저장한 피부·헤어가 로비에 반영되고 새로고침 후에도 유지된다', async (t) => {
  const g = await openGame();
  t.after(() => g.close());
  const p = g.page;
  await createWithLook(p, { hair: 0, skin: 1 });

  // 외형 편집: 피부 한 단계 밝게(1 → 2)
  await p.evaluate(() => UI.openLook());
  await p.waitForTimeout(300);
  await p.evaluate(() => UI.lookPart('skin', 1));
  await p.waitForTimeout(200);
  const prev = await p.evaluate(() => (document.querySelector('#lookPh .v949-head') || {}).getAttribute ? document.querySelector('#lookPh .v949-head').getAttribute('src') : '');
  assert.match(prev, /assets\/v932-parts\/head-dk-h0-e1\.webp/, '증명사진 미리보기도 dk 헤드 파츠로 바뀐다');
  await p.evaluate(() => UI.saveLook());
  await p.waitForTimeout(500);

  const after = await p.evaluate(() => {
    var html = artOf({ src: 'assets/hero-sd.png' });
    var fig = document.querySelector('.v7-hero .rig.art .v932-fig');
    var hd = document.querySelector('.v7-hero .rig.art .v949-head');
    return {
      skin: S.look.skin,
      tone: html.indexOf('assets/v932/idle-t1-dk.webp') >= 0,
      fig: fig ? fig.getAttribute('src') : '',
      headSrc: hd ? hd.getAttribute('src') : '',
      view: G2.view
    };
  });
  assert.equal(after.skin, 2, '저장된 피부');
  assert.equal(after.view, 'game', '로비로 복귀');
  assert.ok(after.tone, '로비 전신이 저장된 톤(dk) v9.32 일러스트로 그려진다');
  assert.match(after.fig, /assets\/v932\/idle-t1-dk\.webp/, '로비 스프라이트가 dk 톤으로 바뀐다');
  assert.equal(after.headSrc, 'assets/v932-parts/head-dk-h0-e1.webp', '로비 헤드 파츠도 dk');

  // 새로고침 = 세이브 로드 후에도 같은 외형
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForTimeout(700);
  const reloaded = await p.evaluate(() => ({
    skin: S.look.skin, gear: S.gear.hair,
    tone: artOf({ src: 'assets/hero-sd.png' }).indexOf('assets/v932/idle-t1-dk.webp') >= 0,
    drawn: !!(document.querySelector('.rig.art') || document.querySelector('.title'))
  }));
  assert.equal(reloaded.skin, 2, '새로고침 후에도 피부 유지');
  assert.ok(reloaded.tone, '새로고침 후에도 저장된 톤으로 전신 일러스트가 그려진다');
  assert.ok(reloaded.drawn, '새로고침 후 화면이 그려진다');
  assert.deepEqual(g.errors, []);
});
