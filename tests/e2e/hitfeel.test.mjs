// v9.9 2D 타격감 — 히트스톱(잽 0.04 · 강타 0.1) · 흔들림(강타·다운만) · 번쩍임/스쿼시/밀림 · 스미어 · 의성어 · 카운터 슬로모·줌·집중선
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, goToLiveMatch, landPunch } from './flow.mjs';

let G = null, ready = false;
async function game() {
  if (!G) {
    G = await openGame();
    await createCharacter(G.page);
  }
  if (!ready) { await goToLiveMatch(G.page); ready = true; }
  return G;
}
test.after(async () => { if (G) await G.close(); });

/* v9.52 — 히트스톱을 등급표(V952.TIERS)로 다시 잡았다: 잽·가드 생략, 훅 34 · 어퍼 42 · 카운터 58 · 저스트가드 46 · KO 66ms
   (v9.9 hitfx 의 V99FX.stopFor 도 v9.52 가 같은 표로 덮는다 — V99FX.lastStop 은 실제 적용값 그대로) */
test('히트스톱 값: 잽 0(생략) · 훅 34ms · 어퍼 42ms · 가드 0 · 카운터 58ms (v9.52)', async () => {
  const { page: p } = await game();
  const v = await p.evaluate(() => ({
    jab: V99FX.stopFor('jab', 'hit'), hook: V99FX.stopFor('hook', 'hit'),
    upper: V99FX.stopFor('upper', 'hit'), guard: V99FX.stopFor('guard', 'hit'),
    counter: V99FX.stopFor('jab', 'perfect')
  }));
  assert.deepEqual(v, { jab: 0, hook: 34, upper: 42, guard: 0, counter: 58 });
});

test('잽: 의성어·흰 번쩍임·스쿼시가 뜨고, 무대는 흔들리지 않는다 (흔들림은 강타·다운만)', async () => {
  const { page: p } = await game();
  const h0 = await p.evaluate(() => V99FX._debug().stats.hits);
  await landPunch(p, 'j');
  await p.waitForFunction((n) => V99FX._debug().stats.hits > n, h0, { timeout: 3000 });
  const r = await p.evaluate(() => {
    const op = document.querySelector('#fopp .rig.art');
    return {
      word: (document.querySelector('.v99-word') || {}).textContent || '',
      flash: !!op && op.classList.contains('v99-flash'),
      squash: !!op && op.classList.contains('v99-squash'),
      kb: op ? op.style.getPropertyValue('--v99-kb') || op.style.getPropertyValue('--v99kb') : '',
      shake: document.getElementById('stage').classList.contains('shake'),
      stop: V99FX.lastStop
    };
  });
  assert.match(r.word, /퍽/, '의성어 ' + r.word);
  assert.equal(r.flash, true, '흰 번쩍임');
  assert.equal(r.squash, true, '스쿼시');
  assert.ok(r.kb && r.kb !== '0px', '뒤로 밀림 ' + r.kb);
  assert.equal(r.shake, false, '잽에는 화면 흔들림 없음');
  assert.equal(r.stop, 0, '잽 히트스톱 생략 (v9.52)');
  await p.waitForTimeout(500);
});

test('강타(훅): 히트스톱 34ms · 화면 흔들림 · 큰 피격 포즈', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { const R = V96.R; if (R) { R.op.stunT = 0; R.op.cd = R.w + 1.2; } });
  const h0 = await p.evaluate(() => V99FX._debug().stats.hits);
  await landPunch(p, 'k');
  await p.waitForFunction((n) => V99FX._debug().stats.hits > n, h0, { timeout: 3000 });
  const r = await p.evaluate(() => {
    const st = document.getElementById('stage'), op = document.querySelector('#fopp .rig.art');
    return { stop: V99FX.lastStop, shake: st.classList.contains('shake'), hard: st.classList.contains('hard'),
      heavy: !!op && op.classList.contains('v99-heavy'), word: (document.querySelector('.v99-word') || {}).textContent || '' };
  });
  assert.equal(r.stop, 34, '훅 히트스톱 34ms (v9.52)');
  assert.equal(r.shake, true, '강타는 화면 흔들림');
  assert.equal(r.hard, true, '강타는 강하게');
  assert.equal(r.heavy, true, '큰 피격 포즈');
  assert.match(r.word, /퍽/);
  await p.waitForTimeout(600);
});

test('카운터: 슬로모션 + 줌인 + 집중선', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { const R = V96.R; if (R) { R.op.stunT = 0; R.op.cd = R.w + 1.2; } });
  const c0 = await p.evaluate(() => V99FX._debug().stats.counters);
  await landPunch(p, 'j', { setup: 'counter' });
  await p.waitForFunction((n) => V99FX._debug().stats.counters > n, c0, { timeout: 3000 });
  const r = await p.evaluate(() => ({
    stop: V99FX.lastStop,
    slow: V96.slow || 0,
    zoom: document.getElementById('stage').classList.contains('v99-zoom'),
    lines: !!document.querySelector('.v99-lines'),
    word: (document.querySelector('.v99-word') || {}).textContent || ''
  }));
  assert.equal(r.stop, 58, '카운터 히트스톱 58ms (v9.52)');
  assert.ok(r.slow > 0, '슬로모션 ' + r.slow);
  assert.equal(r.zoom, true, '줌인');
  assert.equal(r.lines, true, '집중선');
  assert.match(r.word, /쨍|퍽/, '의성어 ' + r.word);
  await p.waitForTimeout(800);
});

test('스미어·링·땀 파티클은 v9.8 파티클 캔버스 한 장을 같이 쓴다 (캔버스 중복 없음)', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { const R = V96.R; if (R) { R.op.stunT = 0; R.op.cd = R.w + 1.2; } });
  const h0 = await p.evaluate(() => V99FX._debug().stats.hits);
  await landPunch(p, 'k');
  await p.waitForFunction((n) => V99FX._debug().stats.hits > n, h0, { timeout: 3000 });
  const r = await p.evaluate(() => ({
    canvases: document.querySelectorAll('#stage canvas').length,
    fx: !!document.querySelector('#stage canvas.v98-fx'),
    smear: !!document.querySelector('#stage canvas.v99-fxcv'),
    v931: !!document.querySelector('#stage canvas.v931-fxcv'),
    dbg: V99FX._debug()
  }));
  /* v9.31: 아크·충격파·스파크용 캔버스 1장이 더해져 3장(각 1장씩, 중복 없음) */
  assert.equal(r.canvases, 3, '파티클(v98) + 스미어(v99) + v931 fx 세 장, 중복 없음');
  assert.equal(r.fx, true); assert.equal(r.smear, true); assert.equal(r.v931, true);
  assert.ok(r.dbg.stats.hits > 0, '맞은 횟수 기록');
  await p.waitForTimeout(400);
});

test('표정 4종: 상태에 따라 미소·당황·진지가 바뀌고, 파츠 구조(키·팔 길이)는 그대로다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const rig = document.querySelector('#fme .rig.art');
    const before = rig ? rig.querySelector('.art-anim').getBoundingClientRect() : null;
    V99EMO.set('smile'); const smile = rig.classList.contains('emo-smile');
    V99EMO.set('panic'); const panic = rig.classList.contains('emo-panic');
    V99EMO.set('serious'); const serious = rig.classList.contains('emo-serious');
    V99EMO.set('normal'); const normal = rig.classList.contains('emo-normal');
    const after = rig ? rig.querySelector('.art-anim').getBoundingClientRect() : null;
    return { smile, panic, serious, normal, same: before && after && Math.abs(before.width - after.width) < 1 && Math.abs(before.height - after.height) < 1 };
  });
  assert.deepEqual([r.smile, r.panic, r.serious, r.normal], [true, true, true, true]);
  assert.equal(r.same, true, '표정을 바꿔도 캐릭터 크기(키·팔 길이)가 변하지 않는다');
});
