// v9.35 — 애인 등급별 능력치·동기·훈련 효율 버프 (호감도 0% → 100% 비례, 최소 보장 없음)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { openGame, createCharacter, press } from './flow.mjs';
createRequire(import.meta.url)('../../platform/codec.js');
const { BoxCodec } = globalThis;

const HTML = readFileSync('index.html', 'utf8');
const BLOCK = HTML.slice(HTML.indexOf('<!-- V935S -->'), HTML.indexOf('<!-- V935E -->'));
const SAVE = 'boxing-life.save.v1';
const TABLE = {
  S: { stat: 8, motiv: 10, train: 15 }, A: { stat: 6, motiv: 8, train: 10 }, B: { stat: 4, motiv: 6, train: 7 },
  C: { stat: 3, motiv: 5, train: 5 }, D: { stat: 2, motiv: 4, train: 3 }, E: { stat: 1, motiv: 3, train: 2 }, F: { stat: 1, motiv: 2, train: 0 }
};

async function boot(t, opts = {}) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, ...opts });
  t.after(() => g.close());
  await createCharacter(g.page); await g.page.waitForTimeout(400);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []); };
const reload = async (p) => {
  await p.reload({ waitUntil: 'networkidle' });
  assert.ok(await press(p, 'UI.continueGame()')); await p.waitForTimeout(500);
};

/* ------------------------------------------------------------------ 소스 (브라우저 없이) */
test('v9.35-1 소스 = 삽입 블록 / v9.34 뒤에 온다 / 외부 주소·제휴·새 저장 키·캔버스 없음', () => {
  for (const f of ['v935.css', 'v935.js']) assert.ok(HTML.includes(readFileSync('tools/' + f, 'utf8')), 'tools/' + f + ' 를 다시 삽입할 것');
  assert.ok(BLOCK.length > 1000);
  assert.ok(HTML.indexOf('<!-- V935S -->') > HTML.indexOf('<!-- V934E -->'), 'v9.34 뒤에 온다');
  assert.ok(!/https?:\/\//.test(BLOCK)); assert.ok(!/<script[^>]+src=/.test(BLOCK));
  assert.ok(!/coupang|쿠팡|파트너스|추천인|affiliate|adsbygoogle/i.test(BLOCK));
  assert.ok(!/localStorage\s*[.[]|storageSet/.test(BLOCK), '새 저장값은 없다');
  assert.ok(!/createElement\('canvas'\)|<canvas/.test(BLOCK));
  assert.ok(/V935/.test(readFileSync('tools/v933.js', 'utf8')), 'v9.33 월 마감이 v9.35 등급 동기를 쓴다');
});

/* ------------------------------------------------------------------ 등급표 · 호감도 비례 */
test('v9.35-2 등급별 최대치(S→F 단조) · 호감도 0/50/100 비례(공짜 50% 없음) · 반올림 · 새 인연 초기 호감도 10 유지', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const O = V935.ORDER, at = a => O.map(t => { const c = V935.calc(t, a); return [t, c.stat, c.motiv, c.train]; });
    return {
      O, T: V935.TABLE, zero: at(0), half: at(50), full: at(100), mid: at(37),
      clamp: [V935.calc('S', -20), V935.calc('S', 0), V935.calc('S', 120)],
      round: V935.calc('S', 33), bad: V935.calc('Z', 100)
    };
  });
  assert.deepEqual(r.O, ['S', 'A', 'B', 'C', 'D', 'E', 'F']);
  assert.deepEqual(r.T, TABLE);
  assert.deepEqual(r.zero.map(x => x.slice(1)), Array(7).fill([0, 0, 0]), '호감도 0%면 버프 0');
  assert.deepEqual(r.half, [
    ['S', 4, 5, 7.5], ['A', 3, 4, 5], ['B', 2, 3, 3.5], ['C', 1.5, 2.5, 2.5], ['D', 1, 2, 1.5], ['E', 0.5, 1.5, 1], ['F', 0.5, 1, 0]
  ], '호감도 50%는 정확히 절반');
  assert.deepEqual(r.full, [
    ['S', 8, 10, 15], ['A', 6, 8, 10], ['B', 4, 6, 7], ['C', 3, 5, 5], ['D', 2, 4, 3], ['E', 1, 3, 2], ['F', 1, 2, 0]
  ], '호감도 100%는 표 그대로');
  /* S 로 갈수록 뚜렷하게(단조 비감소 + 100%에서 S~E는 엄격히 증가) */
  for (const rows of [r.zero, r.half, r.mid, r.full]) for (let i = 1; i < rows.length; i++) {
    for (let k = 1; k <= 3; k++) assert.ok(rows[i - 1][k] >= rows[i][k], rows[i - 1][0] + '→' + rows[i][0] + ' idx' + k);
  }
  ['stat', 'motiv'].forEach((k, idx) => { for (let i = 1; i < 6; i++) assert.ok(r.full[i - 1][idx + 1] > r.full[i][idx + 1], k + ' ' + r.full[i - 1][0] + '>' + r.full[i][0]); });
  for (let i = 1; i < 7; i++) assert.ok(r.full[i - 1][3] > r.full[i][3], 'train ' + r.full[i - 1][0] + '>' + r.full[i][0]);
  assert.equal(r.full[5][1], r.full[6][1], 'E·F 전 능력치 +1 은 같다');
  assert.deepEqual(r.clamp[0], r.clamp[1], '0 아래는 0'); assert.deepEqual(r.clamp[2], { tier: 'S', aff: 100, ratio: 1, stat: 8, motiv: 10, train: 15, max: TABLE.S }, '100 위는 100');
  assert.deepEqual([r.round.stat, r.round.motiv, r.round.train], [2.6, 3.3, 4.95], '능력치 소수 첫째 자리 반올림');
  assert.equal(r.bad.tier, 'F'); assert.equal(r.bad.stat, 1);

  /* 새로 뽑은 인연의 초기 호감도 aff: 10 은 그대로 두고, 버프는 10% 만 적용 */
  const n = await p.evaluate(() => {
    S.age = 22; S.v933.owned = {}; S.v933.partner = ''; S.love = null; S.money = 1e6; S.v933.freeAt = -99;
    const q = [0.001, 0]; V933.rng = () => q.shift();
    const x = V933.pull('one')[0], o = S.v933.owned[x.id];
    S.v933.partner = x.id;
    return { id: x.id, aff: o.aff, n: o.n, calc: V935.calc('S', o.aff), act: V935.active() };
  });
  assert.equal(n.id, 's-01'); assert.deepEqual([n.aff, n.n], [10, 1], '초기 호감도는 v9.33 그대로 10');
  assert.deepEqual([n.calc.stat, n.calc.motiv, n.calc.train], [0.8, 1, 1.5]);
  assert.equal(n.act.aff, 10); assert.equal(n.act.stat, 0.8);
  clean(g);
});

/* ------------------------------------------------------------------ 실제 반영 ① 능력치 */
test('v9.35-3 effStats·OVR: 곁에 두기 파트너 등급×호감도 합산 · 0~100 클램프 · 스타일/장비 위에 더해진다 · S.love 고정 인연 매핑', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const o = {};
    S.age = 22; S.v933.style = ''; S.love = null; S.married = false; S.injury = 0;
    for (const k of STAT_KEYS) S.stats[k] = 40;
    S.v933.partner = ''; S.v933.owned = { 's-01': { n: 1, aff: 0, at: 0 } };
    o.base = effStats(); o.baseOvr = ovrOf(); o.raw = { ...S.stats };
    S.v933.partner = 's-01';
    o.aff0 = { eff: effStats(), ovr: ovrOf(), act: V935.active() };
    S.v933.owned['s-01'].aff = 50;
    o.aff50 = { eff: effStats(), ovr: ovrOf(), act: V935.active() };
    S.v933.owned['s-01'].aff = 100;
    o.aff100 = { eff: effStats(), ovr: ovrOf(), act: V935.active() };
    o.statsKept = S.stats;
    /* 100 클램프 */
    for (const k of STAT_KEYS) S.stats[k] = 99;
    o.clamp = effStats();
    for (const k of STAT_KEYS) S.stats[k] = 40;
    /* F급 · A급 */
    S.v933.owned['f-01'] = { n: 1, aff: 100, at: 0 }; S.v933.partner = 'f-01';
    o.f100 = { eff: effStats(), act: V935.active() };
    S.v933.owned['a-01'] = { n: 1, aff: 50, at: 0 }; S.v933.partner = 'a-01';
    o.a50 = { eff: effStats(), act: V935.active() };
    /* 스타일 보정 위에 더해진다 */
    S.v933.partner = ''; S.v933.style = 'inf';
    const st0 = effStats();
    S.v933.partner = 's-01'; S.v933.owned['s-01'].aff = 50;
    const st1 = effStats();
    o.style = { fx: V933.STY.inf.fx, d: Object.fromEntries(STAT_KEYS.map(k => [k, Math.round((st1[k] - st0[k]) * 10) / 10])),
      vsBase: Object.fromEntries(STAT_KEYS.map(k => [k, Math.round((st1[k] - o.base[k]) * 10) / 10])) };
    /* 미성년: 비정상적으로 남은 곁에 두기 파트너에게는 버프 없음 */
    S.v933.style = ''; S.age = 17;
    o.minor = { act: V935.active(), eff: effStats() };
    S.age = 22;
    /* 기존 고정 인연 S.love 매핑: 윤서아 B · 김보라 D */
    S.v933.partner = ''; S.v933.owned = {}; S.v933.style = '';
    S.love = { id: 'seoa', aff: 50 }; o.seoa = V935.active();
    S.love = { id: 'bora', aff: 100 }; o.bora = V935.active();
    S.love = { id: 'c05', aff: 100 }; o.other = V935.active();
    /* 로비 OVR 표기 */
    S.v933.owned = { 's-01': { n: 1, aff: 100, at: 0 } }; S.v933.partner = 's-01'; S.love = null;
    save(); renderHome();
    const el = document.querySelector('.v7-me-t i'); o.lobby = el ? el.textContent : null; o.ovr = ovrOf();
    return o;
  });
  assert.deepEqual(r.aff0.eff, r.base, '호감도 0%면 effStats 변화 없음');
  assert.deepEqual(r.aff0.act === null ? { stat: 0 } : { stat: r.aff0.act.stat }, { stat: 0 });
  for (const k of Object.keys(r.base)) {
    assert.ok(Math.abs(r.aff50.eff[k] - Math.min(100, r.base[k] + 4)) < 1e-9, 'S 50% ' + k);
    assert.ok(Math.abs(r.aff100.eff[k] - Math.min(100, r.base[k] + 8)) < 1e-9, 'S 100% ' + k);
  }
  assert.equal(r.aff50.ovr - r.baseOvr, 4); assert.equal(r.aff100.ovr - r.baseOvr, 8);
  assert.deepEqual(r.aff50.act.max, TABLE.S);
  assert.deepEqual(r.statsKept, r.raw, '기본 능력치는 건드리지 않는다');
  for (const k of ['pow', 'spd', 'sta', 'tec', 'def']) assert.equal(r.clamp[k], 100, '100 클램프 ' + k);
  for (const k of Object.keys(r.base)) assert.equal(r.f100.eff[k], Math.min(100, r.base[k] + 1), 'F 100% ' + k);
  assert.equal(r.f100.act.tier, 'F'); assert.equal(r.f100.act.train, 0);
  for (const k of Object.keys(r.base)) assert.equal(r.a50.eff[k], Math.min(100, r.base[k] + 3), 'A 50% ' + k);
  assert.deepEqual(r.style.d, { pow: 4, spd: 4, sta: 4, tec: 4, def: 4 }, '스타일 위에 버프만큼 더해진다');
  assert.deepEqual(r.style.vsBase, { pow: 8, spd: 2, sta: 6, tec: 4, def: 4 }, '스타일 보정 + 버프가 함께 반영');
  assert.equal(r.minor.act, null); assert.deepEqual(r.minor.eff, r.base, '17세 비정상 파트너는 버프 없음');
  assert.equal(r.seoa.id, 'b-02'); assert.equal(r.seoa.tier, 'B'); assert.deepEqual([r.seoa.aff, r.seoa.stat, r.seoa.motiv, r.seoa.train], [50, 2, 3, 3.5]);
  assert.equal(r.seoa.via, 'love');
  assert.deepEqual([r.bora.id, r.bora.tier, r.bora.stat, r.bora.motiv, r.bora.train], ['d-01', 'D', 2, 4, 3]);
  assert.equal(r.other, null, '기존 고정 인연(보라·서아) 외 v9.7 인연은 이 등급 버프 대상이 아니다');
  assert.ok(r.lobby && r.lobby.includes(r.ovr + 'OVR'), '로비 OVR 반영: ' + r.lobby);
  clean(g);
});

/* ------------------------------------------------------------------ 실제 반영 ② 훈련 효율 */
test('v9.35-4 훈련 효율: trainMulFor·estimateGain·실제 doAction 상승량이 (1 + trainPct/100) 배율 · 호감도 비례 · F 는 0%', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const o = {};
    S.age = 22; S.v933.style = ''; S.love = null; S.married = false; S.injury = 0;
    for (const k of STAT_KEYS) S.stats[k] = 40;
    S.fatigue = 10; S.ap = 3; S.money = 500000; S.motiv = 70; S.trust = 40;
    S.v933.partner = ''; S.v933.owned = {};
    const m0 = trainMulFor(S), e0 = estimateGain('road', 'sta');
    const clone = Object.assign({}, S);
    S.v933.owned['s-01'] = { n: 1, aff: 0, at: 0 }; S.v933.partner = 's-01';
    o.r0 = trainMulFor(S) / m0;
    S.v933.owned['s-01'].aff = 50;
    o.r50 = trainMulFor(S) / m0; o.e50 = estimateGain('road', 'sta') / e0;
    S.v933.owned['s-01'].aff = 100;
    o.r100 = trainMulFor(S) / m0; o.e100 = estimateGain('road', 'sta') / e0;
    o.clone = trainMulFor(clone) / m0;
    S.v933.owned['f-01'] = { n: 1, aff: 100, at: 0 }; S.v933.partner = 'f-01'; o.rF = trainMulFor(S) / m0;
    S.v933.owned['b-01'] = { n: 1, aff: 100, at: 0 }; S.v933.partner = 'b-01'; o.rB = trainMulFor(S) / m0;
    S.v933.owned['c-01'] = { n: 1, aff: 37, at: 0 }; S.v933.partner = 'c-01'; o.rC37 = trainMulFor(S) / m0;

    /* 실제 doAction: 같은 조건에서 상승량 비율 = 배율 */
    S.v933.partner = ''; S.v933.owned = {};
    S.v933.owned['s-01'] = { n: 1, aff: 100, at: 0 };
    for (const k of STAT_KEYS) S.stats[k] = 40;
    const snap = JSON.stringify(S), oldR = Math.random; Math.random = () => 0.5;
    let g0, g1;
    try {
      doAction('road'); g0 = [S.stats.spd - 40, S.stats.sta - 40]; closeSheet();
      S = JSON.parse(snap); S.v933.partner = 's-01';
      doAction('road'); g1 = [S.stats.spd - 40, S.stats.sta - 40]; closeSheet();
    } finally { Math.random = oldR; }
    o.doAction = [g1[0] / g0[0], g1[1] / g0[1]];
    return o;
  });
  assert.equal(r.r0, 1, '호감도 0%면 훈련 배율 그대로');
  assert.equal(r.clone, 1, '다른 상태 객체에는 버프 배율을 얹지 않는다');
  assert.ok(Math.abs(r.r50 - 1.075) < 1e-9, 'S 50% ×1.075: ' + r.r50);
  assert.ok(Math.abs(r.r100 - 1.15) < 1e-9, 'S 100% ×1.15: ' + r.r100);
  assert.ok(Math.abs(r.e50 - 1.075) < 1e-9); assert.ok(Math.abs(r.e100 - 1.15) < 1e-9);
  assert.equal(r.rF, 1, 'F급 훈련 효율 +0%'); assert.ok(Math.abs(r.rB - 1.07) < 1e-9);
  assert.ok(Math.abs(r.rC37 - 1.0185) < 1e-9, 'C 37% ×1.0185: ' + r.rC37);
  assert.ok(Math.abs(r.doAction[0] - 1.15) < 1e-6 && Math.abs(r.doAction[1] - 1.15) < 1e-6, '실제 훈련 상승량: ' + r.doAction);
  clean(g);
});

/* ------------------------------------------------------------------ 실제 반영 ③ 매달 동기 */
test('v9.35-5 매달 동기: 곁에 두기 파트너 등급×호감도로 기존 +3 대체 · 0%면 +0 · S.love(윤서아 B·김보라 D)도 반영', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const o = {};
    S.age = 22; S.v933.style = ''; S.love = null; S.married = false; S.injury = 0; S.ended = false; S.v933.partner = ''; S.v933.owned = {};
    S.v937.home = { tier: 1, region: 'local', kind: '월세', own: 0, rent: 0, paid: 0, at: 0 };   /* v9.37: 집의 월 동기(원룸 +2)를 빼고 파트너 몫만 잰다 */
    const run = fn => { S.motiv = 50; S.fatigue = 10; S.ap = 0; fn(); const m = S.months; endMonth(); return { dm: S.months - m, motiv: S.motiv }; };
    o.base = run(() => { });
    S.v933.owned['s-01'] = { n: 1, aff: 0, at: 0 }; S.v933.partner = 's-01'; o.s0 = run(() => { });
    S.v933.owned['s-01'].aff = 50; o.s50 = run(() => { }); o.s50aff = S.v933.owned['s-01'].aff;
    S.v933.owned['s-01'].aff = 100; o.s100 = run(() => { });
    S.v933.owned['f-01'] = { n: 1, aff: 100, at: 0 }; S.v933.partner = 'f-01'; o.f100 = run(() => { });
    S.v933.owned['b-01'] = { n: 1, aff: 100, at: 0 }; S.v933.partner = 'b-01'; o.b100 = run(() => { });
    S.v933.partner = ''; S.love = { id: 'seoa', aff: 0 };
    o.seoa0 = run(() => { }); S.love.aff = 50; o.seoa50 = run(() => { }); o.seoaAff = S.love.aff;
    S.love = { id: 'bora', aff: 0 }; o.bora0 = run(() => { });
    S.love.aff = 100; o.bora100 = run(() => { });
    return o;
  });
  for (const k of ['base', 's0', 's50', 's100', 'f100', 'b100', 'seoa0', 'seoa50', 'bora0', 'bora100']) assert.equal(r[k].dm, 1, k + ' 한 달 경과');
  assert.equal(r.base.motiv, 51, '파트너 없이 기본 월 동기');
  assert.equal(r.s0.motiv, 51, 'S 0% → +0 (기존 +3 대체)');
  assert.equal(r.s50.motiv, 56, 'S 50% → +5'); assert.equal(r.s100.motiv, 61, 'S 100% → +10');
  assert.equal(r.s50aff, 55, '곁에 두기 월 호감도 +5 는 그대로');
  assert.equal(r.f100.motiv, 53, 'F 100% → +2'); assert.equal(r.b100.motiv, 57, 'B 100% → +6');
  assert.equal(r.seoa50.motiv - r.seoa0.motiv, 3, '윤서아 B 50% → +3'); assert.equal(r.seoaAff, 50, 'S.love 호감도는 건드리지 않는다');
  assert.equal(r.bora100.motiv - r.bora0.motiv, 4, '김보라 D 100% → +4');
  clean(g);
});

/* ------------------------------------------------------------------ UI */
test('v9.35-6 도감 상세: 현재·최대 버프 표시, 곁에 두기 문구 교체 / 패시브·능력치 탭 반영 / aff=0이면 0', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const o = {};
    S.age = 22; S.v933.style = ''; S.love = null; S.married = false;
    for (const k of STAT_KEYS) S.stats[k] = 40;
    S.v933.owned = { 's-01': { n: 1, aff: 50, at: 0 }, 's-02': { n: 1, aff: 50, at: 0 }, 'f-01': { n: 1, aff: 100, at: 0 } };
    S.v933.partner = 's-01';
    const read = () => {
      const sh = document.querySelector('.v933-sheet'), b = sh.querySelector('[data-v935-buff]');
      const btn = sh.querySelector('[data-v933-partner]');
      return {
        has: !!b, id: b.dataset.v935Buff, on: b.dataset.v935Active, state: b.querySelector('[data-v935-state]').textContent,
        aff: b.querySelector('[data-v935-aff]').dataset.v935Aff, label: b.querySelector('[data-v935-aff]').textContent,
        now: [...b.querySelectorAll('[data-v935-now] b')].map(e => e.textContent),
        max: b.querySelector('[data-v935-max]').textContent, tip: b.querySelector('.tip').textContent,
        btn: btn ? btn.querySelector('small').textContent : null,
        zero: [...b.querySelectorAll('[data-v935-now] div.zero')].length,
        over: document.documentElement.scrollWidth
      };
    };
    V933.showLover('s-01'); o.s50 = read(); UI.closeSheet();
    S.v933.owned['s-01'].aff = 0; V933.showLover('s-01'); o.s0 = read(); UI.closeSheet();
    S.v933.owned['s-01'].aff = 100; V933.showLover('s-01'); o.s100 = read(); UI.closeSheet();
    S.v933.partner = 'f-01'; V933.showLover('f-01'); o.f100 = read(); UI.closeSheet();
    S.v933.partner = 's-01'; S.v933.owned['s-01'].aff = 50; S.v933.owned['s-02'].aff = 50;
    V933.showLover('s-02'); o.other = read(); UI.closeSheet();
    /* 패시브 카드 */
    o.pass = V933.passives().filter(x => x.nm === '곁의 사람')[0];
    S.v933.partner = ''; o.passOff = V933.passives().filter(x => x.nm === '곁의 사람')[0];
    S.v933.partner = 's-01';
    return o;
  });
  assert.ok(r.s50.has); assert.equal(r.s50.id, 's-01'); assert.equal(r.s50.on, '1'); assert.equal(r.s50.state, '지금 적용 중');
  assert.equal(r.s50.aff, '50'); assert.ok(r.s50.label.includes('호감도 50%'));
  assert.deepEqual(r.s50.now, ['+4', '+5', '+7.5%']);
  for (const x of ['호감도 100 최대', '전 능력치 +8', '매달 동기 +10', '훈련 효율 +15%']) assert.ok(r.s50.max.includes(x), x);
  assert.ok(r.s50.tip.includes('호감도 0%면 버프도 0'));
  assert.ok(r.s50.btn.includes('능력치 +4') && r.s50.btn.includes('동기 +5') && r.s50.btn.includes('훈련 +7.5%'), r.s50.btn);
  assert.ok(!r.s50.btn.includes('매달 동기 +3'), '기존 고정 +3 문구가 남지 않는다');
  assert.equal(r.s50.zero, 0); assert.ok(r.s50.over <= 390, '가로 넘침 ' + r.s50.over);
  assert.deepEqual(r.s0.now, ['+0', '+0', '+0%']); assert.equal(r.s0.zero, 3);
  for (const x of ['전 능력치 +8', '매달 동기 +10', '훈련 효율 +15%']) assert.ok(r.s0.max.includes(x), '호감도 0일 때도 최대치가 보인다: ' + x);
  assert.deepEqual(r.s100.now, ['+8', '+10', '+15%']);
  assert.deepEqual(r.f100.now, ['+1', '+2', '+0%']); assert.equal(r.f100.on, '1');
  for (const x of ['전 능력치 +1', '매달 동기 +2', '훈련 효율 +0%']) assert.ok(r.f100.max.includes(x), x);
  assert.equal(r.other.on, '0'); assert.equal(r.other.state, '곁에 두면 적용'); assert.deepEqual(r.other.now, ['+4', '+5', '+7.5%']);
  assert.equal(r.pass.on, true); assert.equal(r.pass.nm, '곁의 사람');
  assert.ok(r.pass.d.includes('S급 백하영') && r.pass.d.includes('호감도 50') && r.pass.d.includes('전 능력치 +4') && r.pass.d.includes('매달 동기 +5') && r.pass.d.includes('훈련 효율 +7.5%'), r.pass.d);
  assert.equal(r.passOff.on, false); assert.ok(r.passOff.d.includes('곁에 두면'));

  /* 선수 화면 능력치·패시브 탭: 막대·OVR·패시브 카드에 실제 수치 */
  await p.evaluate(() => { S.v933.partner = ''; UI.go('player'); }); await p.waitForTimeout(350);
  const baseEff = await p.evaluate(() => effStats());
  await p.evaluate(() => { S.v933.partner = 's-01'; S.v933.owned['s-01'].aff = 50; v7Refresh(); }); await p.waitForTimeout(200);
  await p.click('[data-v933-ptab="abil"]'); await p.waitForTimeout(300);
  const ui = await p.evaluate(() => ({
    eff: effStats(), ovr: ovrOf(), stats: { ...S.stats },
    bars: [...document.querySelectorAll('[data-v933-bar]')].map(e => [e.dataset.v933Bar, e.querySelector('b').textContent, e.querySelector('em').textContent]),
    sec: document.querySelector('.v933-abil .v933-sec strong').textContent,
    ps: [...document.querySelectorAll('.v933-ps.on')].map(e => e.innerText),
    note: document.querySelector('.v933-abil .v933-note').textContent
  }));
  const r1 = v => Math.round(v * 10) / 10;
  assert.equal(ui.sec, String(ui.ovr));
  for (const [k, v, em] of ui.bars) {
    assert.ok(Math.abs(Number(v) - r1(ui.eff[k])) < 0.06, k + ' ' + v);
    const exp = r1(ui.eff[k] - baseEff[k]);
    assert.equal(exp, 4, k + ' 보정 +4');
    assert.equal(em, '+' + r1(ui.eff[k] - ui.stats[k]), k + ' 막대 보정 표기');
  }
  assert.ok(ui.ps.some(s => s.includes('곁의 사람') && s.includes('S급 백하영 · 호감도 50 · 전 능력치 +4 · 매달 동기 +5 · 훈련 효율 +7.5%')), ui.ps.join('|'));
  assert.ok(ui.note.includes('장비·스타일·인연 보정'));
  clean(g);
});

/* ------------------------------------------------------------------ 세이브 호환 · 미성년 */
test('v9.35-7 세이브 호환: v9.32·v9.33·v9.34 그대로 · 새 저장값/키 없음 · BOX96 왕복 · 옛 v9.7 인연은 기존 문구', async (t) => {
  const g = await boot(t), p = g.page;
  const keys0 = await p.evaluate(() => Object.keys(localStorage).sort());
  /* v9.34 세이브 */
  await p.evaluate(() => {
    S.name = '이어하기'; S.age = 22; S.wins = 7; S.money = 345000; S.stats.pow = 44;
    S.v933.owned = { 's-01': { n: 1, aff: 50, at: 0 } }; S.v933.partner = 's-01'; S.v933.style = 'out';
    save();
  });
  const before = await p.evaluate(() => JSON.parse(JSON.stringify(S)));
  await reload(p);
  const a = await p.evaluate(() => ({ s: JSON.parse(JSON.stringify(S)), act: V935.active(), eff: effStats() }));
  assert.deepEqual(a.s.v933.owned, before.v933.owned); assert.equal(a.s.v933.partner, 's-01'); assert.equal(a.s.v933.style, 'out');
  assert.equal(a.act.id, 's-01'); assert.equal(a.act.stat, 4);
  assert.deepEqual(Object.keys(a.s).sort(), Object.keys(before).sort(), '새 최상위 세이브 값이 생기지 않는다');
  assert.ok(!('v935' in a.s));
  /* v9.33 세이브: v934 만 없다 */
  await p.evaluate(() => { delete S.v934; save(); });
  await reload(p);
  const b = await p.evaluate(() => ({ ok: !!S.v933 && !!S.v934 && V935.active().id === 's-01' && V935.active().aff === 50 }));
  assert.ok(b.ok);
  /* v9.32 세이브: v933·v934 둘 다 없다 */
  await p.evaluate(() => { delete S.v933; delete S.v934; save(); });
  await reload(p);
  const c = await p.evaluate(() => ({ keys: Object.keys(localStorage).sort(), s: [S.name, S.wins, S.money, !!S.v933, !!S.v934], act: V935.active(), v: !!window.V935 }));
  assert.deepEqual(c.s, ['이어하기', 7, 345000, true, true]);
  assert.equal(c.act, null); assert.ok(c.v); assert.deepEqual(c.keys, keys0, '저장 키는 그대로');
  /* BOX96 왕복: 값이 그대로 돌아오고 v935 필드는 없다 */
  await p.evaluate(() => { S.v933.owned = { 's-01': { n: 1, aff: 50, at: 0 } }; S.v933.partner = 's-01'; S.v933.pity = 33; save(); });
  const code = await p.evaluate(() => { UI.v96CodeSheet(); const el = document.getElementById('v96out'); const v = el.value; UI.closeSheet(); return v; });
  assert.match(code, /^BOX96-[0-9A-F]{4}-[A-Za-z0-9+/=]+$/); assert.equal(BoxCodec.CODE_KEYS.length, 8);
  const dec = JSON.parse(BoxCodec.decode(code, { strict: true }).data[SAVE]);
  assert.equal(dec.v933.partner, 's-01'); assert.equal(dec.v933.owned['s-01'].aff, 50); assert.equal(dec.v933.pity, 33);
  assert.ok(!('v935' in dec)); assert.equal(BoxCodec.CODE_KEYS.length, 8);
  /* 옛 v9.7 인연(고정 인연이 아닌 id)은 이 등급 버프 대상이 아니고 패시브 문구도 기존 그대로 */
  const old = await p.evaluate(() => {
    S.v933.partner = ''; S.love = { id: 'c05', aff: 100 };
    const p1 = V933.passives().filter(x => x.nm === '곁의 사람')[0];
    return { act: V935.active(), d: p1.d, on: p1.on };
  });
  assert.equal(old.act, null); assert.equal(old.on, true); assert.ok(old.d.includes('연인 버프'), old.d);
  clean(g);
});
