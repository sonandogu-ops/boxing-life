// E2E 스모크 — 첫 화면 → 캐릭터 생성 → 로비 → 첫 대회 시합 한 판 끝까지 (폰·PC 두 화면)
// + v9.8 연출 레이어 점검: 파티클 상한, 루프 정지, reduced-motion, 프레임 시간(4배 CPU 감속)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, goToLiveMatch, landPunch, finishMatch, visible, press } from './flow.mjs';

async function playOneMatch(viewport) {
  const g = await openGame({ viewport });
  try {
  const p = g.page;
  assert.match(await p.evaluate(() => document.body.innerText), /시작하기/);
  await createCharacter(p);
  const steps = await goToLiveMatch(p);
  const r = await finishMatch(p);
  assert.equal(r.finished, true, '시합이 끝나야 함');
  // 결과 화면 → 진행 버튼 → 로비로 복귀
  for (let i = 0; i < 40; i++) {
    const view = await p.evaluate(() => G2.view);
    if (view === 'game' && !(await p.evaluate(() => !!(window.M && M.finished && document.getElementById('stage'))))) break;
    const v = await visible(p);
    const oc = v.find(o => /finishMatch|decision|closeSheet|finishSummary|cineNext|cineEnd|chooseV5\(0\)|pickAnswer\(0\)|report|Report|next|Next|done|Done/.test(o));
    if (oc) await press(p, oc);
    await p.waitForTimeout(400);
  }
  const fights = await p.evaluate(() => (S.fights || []).length);
  return { g, r, steps, fights };
  } finally { await g.close(); }
}

test('폰(390×844): 첫 화면 → 생성 → 시합 한 판 → 기록, 콘솔 에러 0 · 404 0', { timeout: 240000 }, async () => {
  const { g, r, fights } = await playOneMatch({ width: 390, height: 844 });
  console.log('  phone match:', JSON.stringify(r), 'fights=' + fights);
  assert.ok(fights >= 1, '전적에 기록');
  assert.deepEqual(g.errors, []);
  assert.deepEqual(g.bad, []);
});

test('PC(1280×800): 같은 흐름, 콘솔 에러 0 · 404 0', { timeout: 240000 }, async () => {
  const { g, r, fights } = await playOneMatch({ width: 1280, height: 800 });
  console.log('  pc match:', JSON.stringify(r), 'fights=' + fights);
  assert.ok(fights >= 1);
  assert.deepEqual(g.errors, []);
  assert.deepEqual(g.bad, []);
});

test('v9.8 연출: 맞은 자리에서 터지고, 상한을 넘지 않고, 끝나면 루프가 멈춘다', { timeout: 120000 }, async (t) => {
  const g = await openGame();
  t.after(() => g.close());
  const p = g.page;
  await createCharacter(p);
  await goToLiveMatch(p);
  await p.waitForTimeout(600);
  const attached = await p.evaluate(() => ({ on: !!document.querySelector('.arena.v98-on'), cv: !!document.querySelector('#stage .v98-fx'), spot: !!document.querySelector('#stage .v98-spot') }));
  assert.deepEqual(attached, { on: true, cv: true, spot: true });
  await landPunch(p, 'j', { setup: 'counter' });
  await p.waitForTimeout(160);
  const d1 = await p.evaluate(() => V98._debug());
  assert.ok(d1.parts > 0 && d1.loop, '타격 직후 파티클이 돈다');
  // 폭주: 한 프레임에 40번 맞아도 상한(high 72) 안
  const d2 = await p.evaluate(() => { const st = document.getElementById('stage'); for (let i = 0; i < 40; i++) v8Hit(st, i % 2 ? 64 : 32, 64, 'hook', i % 3 ? 'hit' : 'perfect'); return V98._debug(); });
  assert.ok(d2.parts <= d2.cap, `상한: ${d2.parts} ≤ ${d2.cap}`);
  await p.waitForTimeout(900);
  // 가드 브레이크·KO 도 원본 연출과 함께 동작
  await landPunch(p, 'h', { setup: 'guardbreak' });
  await p.waitForTimeout(250);
  assert.ok(await p.evaluate(() => /GUARD BREAK/.test(document.getElementById('stage').innerText)));
  await p.waitForTimeout(800);
  await landPunch(p, 'u', { setup: 'ko' });
  await p.waitForTimeout(700);
  const ko = await p.evaluate(() => ({ slam: !!document.querySelector('#stage .ko-slam'), leftover: document.querySelectorAll('#stage .combo-call').length, cls: document.getElementById('stage').className }));
  assert.equal(ko.slam, true);
  assert.equal(ko.leftover, 0, 'K.O. 위에 직전 콤보 글자가 남지 않음');
  assert.match(ko.cls, /v98-ko-(win|loss)/);
  // KO 뒤엔 시합 시간이 멈춘다 → 새 타격이 없으니, 남은 파티클이 다 사라지면 rAF 루프도 멈춰야 한다
  await p.waitForTimeout(1600);
  const d3 = await p.evaluate(() => V98._debug());
  assert.deepEqual([d3.parts, d3.rings, d3.loop], [0, 0, false], '아무것도 없으면 rAF 루프 정지');
  assert.deepEqual(g.errors, []);
});

test('reduced-motion: 파티클·플래시는 끄고 원래 스파크는 그대로 둔다', { timeout: 120000 }, async (t) => {
  const g = await openGame({ reducedMotion: 'reduce' });
  t.after(() => g.close());
  const p = g.page;
  await createCharacter(p);
  await goToLiveMatch(p);
  await p.waitForTimeout(600);
  await landPunch(p, 'j', { setup: 'counter' });
  await p.waitForTimeout(160);
  const r = await p.evaluate(() => ({ q: V98.quality, parts: V98._debug().parts, on: !!document.querySelector('.arena.v98-on'), star: !!document.querySelector('#stage .v8-hit svg') }));
  assert.deepEqual(r, { q: 'off', parts: 0, on: false, star: true });
  assert.deepEqual(g.errors, []);
});

test('프레임 시간: CPU 4배 감속에서 연출 켬/끔 비교 (기록용 + 큰 회귀만 실패)', { timeout: 180000 }, async (t) => {
  const g = await openGame();
  t.after(() => g.close());
  const p = g.page;
  await createCharacter(p);
  await goToLiveMatch(p);
  await p.waitForTimeout(600);
  // 측정 잡음을 줄이려고 상대 AI 를 멈춘다 (연출 비용만 비교)
  await p.evaluate(() => { const R = V96.R; R.op.cd = 1e9; R.op.windup = null; });
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const measure = (quality) => p.evaluate(async (quality) => {
    V98.setQuality(quality);
    const st = document.getElementById('stage');
    const times = []; let last = 0, stop = false;
    const loop = (t) => { if (last) times.push(t - last); last = t; if (!stop) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    const iv = setInterval(() => { v8Hit(st, 64, 64, 'hook', 'perfect'); v8Hitstop(st, 110); }, 160);
    await new Promise(r => setTimeout(r, 3000));
    clearInterval(iv); stop = true;
    times.sort((a, b) => a - b);
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    return { frames: times.length, avgMs: +avg.toFixed(1), p95Ms: +times[Math.floor(times.length * 0.95)].toFixed(1), fps: +(1000 / avg).toFixed(1), slow: times.filter(t => t > 20).length };
  }, quality);
  const off = await measure('off');
  const on = await measure('high');
  const stats = await p.evaluate(() => V98.stats);
  console.log('  CPU×4 off:', JSON.stringify(off));
  console.log('  CPU×4 on :', JSON.stringify(on), 'stats', JSON.stringify(stats));
  // 0.16초마다 카운터(실전보다 훨씬 잦음)를 3초 동안 넣어도: p95 는 +4ms 안, 20ms 넘는 프레임은 끔 대비 +8개 안
  assert.ok(on.p95Ms <= off.p95Ms + 4, `p95: on ${on.p95Ms} / off ${off.p95Ms}`);
  assert.ok(on.slow <= off.slow + 8, `느린 프레임: on ${on.slow} / off ${off.slow}`);
  assert.deepEqual(g.errors, []);
});
