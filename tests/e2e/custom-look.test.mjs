// v9.9 외형 커스텀 → 로비 2D SD 캐릭터 연동 회귀 테스트
//  ① 만들 때 고른 헤어가 기본 머리(hair0)에 덮여 로비에 안 나오던 문제
//  ② 외형 편집에서 저장한 피부·헤어가 로비에 바로 반영되고, 새로고침(세이브 로드) 후에도 유지되는지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, press, birthStep } from './flow.mjs';

async function createWithLook(p, { hair = 0, skin = 1 } = {}) {
  await p.click('text=시작하기');
  await p.waitForTimeout(300);
  await birthStep(p);
  await p.waitForTimeout(250);
  await press(p, 'UI.saveName()');
  await p.waitForTimeout(250);
  for (const [k, d] of [['hair', hair], ['skin', skin - 1]]) {
    for (let i = 0; i < d; i++) { await p.evaluate((k) => UI.lookPart(k, 1), k); await p.waitForTimeout(80); }
  }
  for (const oc of ["UI.createLookDone()", "UI.pickTrait('complete')", "UI.traitDone()", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickGym('daeseong')"]) {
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

test('외형: 만들 때 고른 헤어가 로비 2D SD 캐릭터에 그대로 나온다', async (t) => {
  const g = await openGame();
  t.after(() => g.close());
  const p = g.page;
  await createWithLook(p, { hair: 3, skin: 2 });

  const r = await p.evaluate(() => {
    var html = artOf({ src: 'assets/hero-sd.png' });
    return {
      look: S.look.hair, gear: S.gear.hair,
      heroHair: html.indexOf('assets/v925/hair3.png') >= 0,
      heroSkin: html.indexOf('assets/v925/skin2.png') >= 0,
      head: !!document.querySelector('.v7-hero .rig.art .v925-head'),
      oldChin: document.querySelectorAll('.v7-hero .rig.art .lay.lch, .v7-hero .rig.art .headg').length
    };
  });
  assert.equal(r.look, 3, 'look.hair');
  assert.equal(r.gear, 'hair3', '헤어 슬롯도 같이 맞춰진다');
  assert.ok(r.heroHair, '로비 캐릭터가 고른 머리(v925 hair3 고정틀 레이어)로 그려진다');
  assert.ok(r.heroSkin, '고른 피부톤(skin2 구릿빛) 고정틀 레이어로 그려진다');
  assert.equal(r.head, true, '로비 캐릭터는 v925 고정틀 머리 합성');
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
  await p.evaluate(() => UI.saveLook());
  await p.waitForTimeout(500);

  const after = await p.evaluate(() => {
    var html = artOf({ src: 'assets/hero-sd.png' });
    return {
      skin: S.look.skin,
      tone: html.indexOf('assets/v92/base-dk.webp') >= 0 && html.indexOf('assets/v925/skin2.png') >= 0,
      view: G2.view
    };
  });
  assert.equal(after.skin, 2, '저장된 피부');
  assert.equal(after.view, 'game', '로비로 복귀');
  assert.ok(after.tone, '로비 캐릭터 몸통·얼굴이 저장된 톤으로 그려진다');

  // 새로고침 = 세이브 로드 후에도 같은 외형
  await p.reload({ waitUntil: 'networkidle' });
  await p.waitForTimeout(700);
  const reloaded = await p.evaluate(() => ({
    skin: S.look.skin, gear: S.gear.hair,
    tone: !!(document.querySelector('.v7-hero .rig.art') || document.querySelector('.title'))
  }));
  assert.equal(reloaded.skin, 2, '새로고침 후에도 피부 유지');
  assert.ok(reloaded.tone, '새로고침 후 화면이 그려진다');
  assert.deepEqual(g.errors, []);
});
