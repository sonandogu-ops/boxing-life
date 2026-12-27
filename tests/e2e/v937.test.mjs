// v9.37 — 집안 · 부동산: 출발 집안 · 지역 배율 · 월세/보증금/전세/매매 · 실내 배경 · 외관 카드 · 투자 · 옛 세이브
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { openGame, createCharacter, press } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const MAN = JSON.parse(readFileSync('assets/v937/manifest.json', 'utf8'));
const BLOCK = HTML.slice(HTML.indexOf('<!-- V937S -->'), HTML.indexOf('<!-- V937E -->'));
const KEYS6 = ['boxing-life.save.v1', 'boxing-life.legacy.v1', 'boxing-life.hall.v1', 'boxing-life.lives', 'boxing-life.titles.v1', 'boxing-life.inherit.v1'];
const M = 10000;

async function boot(t, birth) {
  const g = await openGame({ viewport: { width: 390, height: 844 } });
  t.after(() => g.close());
  await createCharacter(g.page, { birth }); await g.page.waitForTimeout(400);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, []); assert.deepEqual(g.bad, []); };
/** 한 달을 넘기고 앞뒤 차이를 본다 */
const month = p => p.evaluate(() => {
  closeSheet(); const a = { money: S.money, fatigue: S.fatigue, motiv: S.motiv, fans: S.fans, m: S.months }, L = v93Ledger();
  S.ap = 0; S.flags.fast = false; endMonth();
  const rep = (document.querySelector('[data-v937-report]') || {}).innerText || ''; closeSheet(); G2.queue = [];
  return { d: S.money - a.money, net: L.net, expense: L.expense, income: L.income, fatigue: S.fatigue, was: a.fatigue, motiv: S.motiv - a.motiv, fans: S.fans - a.fans, step: S.months - a.m, rep, late: S.v937.late };
});

test('v9.37-1 삽입: V936 바로 뒤 블록 1개 · 소스와 같음 · 에셋 10장 · 외부 주소/저장 키 없음', () => {
  for (const m of ['V937S', 'V937E']) assert.equal(HTML.split('<!-- ' + m + ' -->').length, 2, m);
  assert.match(HTML, /<!-- V936E -->\s*<!-- V937S -->/);
  for (const f of ['v937.css', 'v937.js']) assert.ok(BLOCK.includes(readFileSync('tools/' + f, 'utf8').trim()), 'python3 tools/v937-embed.py 를 다시 돌릴 것: ' + f);
  assert.deepEqual(JSON.parse(BLOCK.match(/window\.V937DATA=(\{.*\});<\/script>/)[1]), MAN);
  assert.equal(MAN.interiors.length, 5); assert.equal(MAN.exteriors.length, 5);
  for (const f of [...MAN.interiors, ...MAN.exteriors]) assert.equal(statSync('assets/v937/' + f.file).size, f.bytes, f.file);
  assert.ok(!/https?:\/\//.test(BLOCK)); assert.ok(!/localStorage|sessionStorage|fetch\(|<canvas/.test(BLOCK));
});

test('v9.37-2 출발 집안 3종: 카드에서 고르기 · 랜덤 · 자금과 보너스 차이 · 부모님 명의', async (t) => {
  const out = {};
  await Promise.all([['dirt', 1], ['normal', 2], ['gold', 3]].map(async ([id, tier]) => {
    const g = await openGame({ viewport: { width: 390, height: 844 } }), p = g.page; t.after(() => g.close());
    await p.click('text=시작하기'); await p.waitForTimeout(400);
    /* v9.48 — 문항 4개 뒤 첫 출발(결과) 화면에서, 접힌 '집안 직접 바꾸기'를 열어 집안 3종을 고른다 */
    for (const oc of ["UI.saveName()", "UI.createLookDone()", "UI.pickTrait('complete')", "UI.traitDone()",
      "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)"]) {
      await p.waitForTimeout(250); assert.ok(await press(p, oc), '생성 단계 버튼: ' + oc);
    }
    await p.waitForTimeout(350);
    assert.equal(await p.locator('[data-v937-origin]').count(), 3);
    assert.equal(await p.evaluate(() => document.querySelector('.v948-org').open), false, '집안 3종은 접힌 보조 동선');
    await p.click('.v948-org summary'); await p.waitForTimeout(150);
    await p.click(`[data-v937-origin="${id}"]`); await p.waitForTimeout(100);
    const c = await p.evaluate(() => ({ on: document.querySelector('[data-v937-origin].on').dataset.v937Origin, dec: V99B.cur.dec, txt: document.querySelector('.bp-card').innerText }));
    assert.equal(c.on, id); assert.match(c.txt, [, /반지하 월세/, /원룸 보증금 \+ 월세/, /오피스텔 전세/][tier]);
    if (id === 'dirt') {
      const rolled = await p.evaluate(() => { const s = new Set(); for (let i = 0; i < 60; i++) { V937.rollOrigin(); s.add(V937.originOf(V99B.cur.dec)); } return [...s].sort(); });
      assert.deepEqual(rolled, ['dirt', 'gold', 'normal'], '랜덤은 셋 다 나온다');
    }
    await p.reload({ waitUntil: 'networkidle' });
    await createCharacter(p, { birth: { dec: { dirt: 1, normal: 6, gold: 10 }[id] } });
    out[id] = await p.evaluate(() => ({ o: S.v937.origin, h: S.v937.home, money: S.money, sta: S.stats.sta, motiv: S.motiv, fatigue: S.fatigue, house: S.house, ind: S.independent, back: V937.refund(), saved: JSON.parse(localStorage.getItem('boxing-life.save.v1')).v937 }));
    assert.equal(out[id].o, id); assert.equal(out[id].h.tier, tier); assert.equal(out[id].h.own, 0); assert.equal(out[id].h.region, 'local');
    assert.equal(out[id].house, 0); assert.equal(out[id].ind, false); assert.equal(out[id].back, 0, '부모님 보증금은 내 돈이 아니다');
    assert.equal(out[id].saved.origin, id, '저장된다');
    clean(g);
  }));
  assert.ok(out.dirt.money < out.normal.money && out.normal.money < out.gold.money, '초기 자금');
  assert.ok(out.dirt.motiv > out.normal.motiv, '흙수저 동기'); assert.ok(out.gold.fatigue < out.normal.fatigue, '금수저 피로');
});

test('v9.37-3 지역 배율 1.0/1.6/2.4/4.0 이 월세 · 보증금 · 전세 · 매매 · 투자에 모두 곱해진다', async (t) => {
  const g = await boot(t), p = g.page;
  const q = await p.evaluate(() => Object.fromEntries(V937.REGIONS.map(r => [r.id, { mul: r.mul, t: [1, 2, 3, 4, 5].map(i => { const x = V937.quote(i, r.id); return [x.kind, x.up, x.rent]; }), inv: V937.investQuote('villa', r.id) }])));
  assert.deepEqual(q.local.t, [['월세', 0, 25 * M], ['보증금', 100 * M, 40 * M], ['전세', 500 * M, 0], ['매매', 3000 * M, 0], ['매매', 10000 * M, 0]]);
  for (const [id, mul] of [['local', 1], ['metro', 1.6], ['capital', 2.4], ['seoul', 4]]) {
    assert.equal(q[id].mul, mul);
    q[id].t.forEach((x, i) => { assert.equal(x[1], Math.round(q.local.t[i][1] * mul)); assert.equal(x[2], Math.round(q.local.t[i][2] * mul)); });
    assert.equal(q[id].inv.paid, q.local.inv.paid * mul); assert.equal(q[id].inv.income, q.local.inv.income * mul);
  }
  await p.evaluate(() => V937.open()); await p.waitForTimeout(300);
  await p.click('[data-v937-region="seoul"]'); await p.waitForTimeout(150);
  const cards = await p.$$eval('[data-v937-card]', es => es.map(e => ({ t: e.innerText.replace(/\s+/g, ' '), img: e.querySelector('img').getAttribute('src'), ok: e.scrollWidth <= e.clientWidth + 1 })));
  assert.equal(cards.length, 5);
  ['월세.*×4\\.0.*₩100만', '보증금.*₩400만.*₩160만', '전세.*₩2,000만', '매매.*₩1억 2,000만', '매매.*₩4억'].forEach((re, i) => { assert.match(cards[i].t, new RegExp(re)); assert.equal(cards[i].img, 'assets/v937/' + MAN.exteriors[i].file); assert.ok(cards[i].ok); });
  clean(g);
});

test('v9.37-4 월세: 살림표와 같은 금액이 한 번만 빠진다 · 체납하면 HP와 동기가 깎인다', async (t) => {
  const g = await boot(t), p = g.page;
  const r0 = await p.evaluate(() => { closeSheet(); S.money = 3e6; S.fatigue = 50; return v93Ledger().expense; });
  const free = await month(p); assert.equal(free.step, 1); assert.equal(free.d, free.net); assert.equal(free.expense, r0, '부모님 집은 월세가 없다');
  await p.evaluate(() => { S.money = 3e6; V937.open(); V937.ask(1, 'local'); });
  await p.waitForTimeout(700);                          /* 화면이 열린 직후의 연타 방지 잠금(0.28초)이 풀린 뒤 누른다 */
  await p.click('[data-v937-sign="1"]'); await p.waitForTimeout(900);
  const s = await p.evaluate(() => { closeSheet(); G2.queue = []; return { house: S.house, k: S.contract, ind: S.independent, money: S.money, rent: HOUSES[1].rentMoney, h: S.v937.home }; });
  assert.deepEqual([s.house, s.k, s.ind, s.money, s.rent, s.h.own], [1, '월세', true, 3e6, 25 * M, 1]);
  await p.evaluate(() => { S.fatigue = 50; });
  const m = await month(p);
  assert.equal(m.d, m.net, '월세가 두 번 빠지지 않는다'); assert.equal(m.expense, r0 + 25 * M + 6 * M); assert.equal(m.fatigue, 50 - 4 - 5, 'HP +5'); assert.match(m.rep, /월세 −₩25만/);
  await p.evaluate(() => { S.money = 0; S.fatigue = 40; S.motiv = 70; S.months = 12; });
  const l = await month(p);
  assert.equal(l.late, 1); assert.equal(l.fatigue, 40 - 4 + 12, '밀린 달은 회복 없이 HP −12'); assert.equal(l.motiv, -6); assert.match(l.rep, /1달 밀림/);
  await p.evaluate(() => { S.money = 3e6; }); assert.equal((await month(p)).late, 0, '갚으면 풀린다');
  clean(g);
});

test('v9.37-5 보증금 · 전세 · 매매: 돈 부족 안내 · 이사 때 환급 · 퇴거/매도 100% 환급 · 버프', async (t) => {
  const g = await boot(t), p = g.page;
  const sign = (a, b) => p.evaluate(([a, b]) => { const r = V937.sign(a, b); closeSheet(); G2.queue = []; return { r, money: S.money, dep: S.deposit, back: V937.refund(), rent: v93Ledger().expense, k: S.contract, w: wealthOf(S) }; }, [a, b]);
  const base = await p.evaluate(() => { closeSheet(); S.money = 50 * 1e4; STAT_KEYS.forEach(k => { S.stats[k] = 40; }); return { e: v93Ledger().expense, st: effStats().pow, tm: trainMulFor(S), w: wealthOf(S) }; });
  const no = await sign(2, 'local'); assert.equal(no.r, false); assert.equal(no.money, 50 * M);
  assert.match(await p.evaluate(() => document.body.innerText), /₩50만 모자라요/);
  await p.evaluate(() => { V937.ask(2, 'local'); }); assert.equal(await p.locator('[data-v937-sign]').isDisabled(), true); assert.equal(await p.evaluate(() => S.house), 0);
  await p.evaluate(() => { S.money = 700 * 1e4; });
  const a = await sign(2, 'local'); assert.deepEqual([a.r, a.money, a.dep, a.back, a.rent - base.e, a.k], [true, 600 * M, 100 * M, 100 * M, 46 * M, '보증금']);
  const b = await sign(3, 'local'); assert.deepEqual([b.money, b.dep, b.back, b.rent - base.e, b.w], [200 * M, 500 * M, 500 * M, 6 * M, 700 * M], '원룸 보증금을 돌려받고 전세 월세 0');
  assert.equal(await p.evaluate(() => effStats().pow), base.st + 2, '오피스텔 능력치 +2');
  await p.evaluate(() => { S.money += 2600 * 1e4; });
  const c = await sign(4, 'local'); assert.deepEqual([c.money, c.dep, c.back, c.k, c.w], [300 * M, 0, 3000 * M, '매매', 3300 * M]);
  const fx = await p.evaluate(b => ({ st: effStats().pow - b.st, tm: trainMulFor(S) / b.tm }), base); assert.equal(fx.st, 5); assert.ok(Math.abs(fx.tm - 1.05) < 1e-9, '훈련 +5%: ' + fx.tm);
  await p.evaluate(() => { S.fatigue = 60; }); assert.equal((await month(p)).fatigue, 60 - 4 - 22);
  await p.evaluate(() => { S.money = 5e8; });
  const d = await sign(5, 'seoul'); assert.equal(d.money, 5e8 + 3e7 - 4e8);
  const top = await p.evaluate(b => ({ st: effStats().pow - b.st, tm: trainMulFor(S) / b.tm, fans: S.fans, fame: fameOf() }), base); assert.equal(top.st, 13); assert.ok(Math.abs(top.tm - 1.15) < 1e-9); assert.ok(top.fame >= 10);
  await p.evaluate(() => { S.fatigue = 60; }); const mm = await month(p); assert.equal(mm.fatigue, 60 - 4 - 30); assert.equal(mm.fans, 5);
  /* 매도: 산 값 그대로, 부모님 집으로 */
  const m0 = await p.evaluate(() => { const m = S.money; V937.open(); V937.askLeave(); return m; });
  await p.waitForTimeout(700);      /* 월간 보고 카드의 0.6초 입력 잠금(v9.13)이 풀린 뒤 */
  await p.click('[data-v937-leaveok]'); await p.waitForTimeout(200);
  const e = await p.evaluate(() => ({ money: S.money, house: S.house, ind: S.independent, dep: S.deposit, h: S.v937.home, exp: v93Ledger().expense }));
  assert.deepEqual([e.money - m0, e.house, e.ind, e.dep, e.h.own, e.h.tier, e.exp], [4e8, 0, false, 0, 0, 2, base.e]);
  clean(g);
});

test('v9.37-6 로비: 집 단계에 맞는 실내 배경 5장 · 발이 바닥 위 · 칩을 누르면 부동산', async (t) => {
  const g = await boot(t), p = g.page;
  for (const tier of [1, 2, 3, 4, 5]) {
    const r = await p.evaluate(async tier => {
      closeSheet(); S.money = 2e8; S.age = tier > 3 ? 23 : 15; S.stage = tier > 3 ? 'adult' : 'youth'; V937.sign(tier, 'local'); closeSheet(); v7CloseAllScenes(); G2.queue = []; renderHome(); V937.floor();
      const im = document.querySelector('.v7-lobby .v937-in img'); await im.decode();
      const b = im.getBoundingClientRect(), f = document.querySelector('.v7-hero').getBoundingClientRect(), n = document.querySelector('.v7-dock').getBoundingClientRect();
      return { src: im.getAttribute('src'), foot: (f.bottom - b.top) / b.height, cover: b.bottom >= n.top, gym: document.querySelector('.v7-bg img').getAttribute('src'), chip: document.querySelector('.v931-resbar').innerText.replace(/\s+/g, ' '), w: document.documentElement.scrollWidth };
    }, tier);
    assert.equal(r.src, 'assets/v937/' + MAN.interiors[tier - 1].file); assert.ok(r.foot >= 0.66 && r.foot < 0.95, tier + ' 발 위치 ' + r.foot); assert.ok(r.cover, '그림이 독 위까지 찬다');
    assert.match(r.gym, /bg-gym/); assert.match(r.chip, new RegExp(MAN.interiors[tier - 1].name)); assert.ok(r.w <= 390);
  }
  await p.waitForTimeout(900); await p.evaluate(() => { closeSheet(); });
  await p.click('.v931-resbar'); await p.waitForTimeout(350);
  const s = await p.evaluate(() => ({ t: document.querySelector('.v7-scene-t b').textContent, now: document.querySelector('[data-v937-now]').dataset.v937Now, src: document.querySelector('.v937-now img').getAttribute('src'), over: document.querySelector('.v7-scene').scrollWidth }));
  assert.deepEqual(s, { t: '부동산', now: '5', src: 'assets/v937/exterior-5-penthouse.webp', over: 390 });
  const nav = await p.evaluate(() => {
    const k = () => V7.stack.map(x => x.kind), o = []; v7CloseAllScenes(); renderHome();
    const btn = () => [...document.querySelectorAll('[data-v937-room]')].pop().click();
    V937.open(); btn(); o.push(k()); UI.v7Back(); o.push(k()); v7CloseAllScenes(); renderHome();
    v7Open('room'); V937.open(); o.push(k()); btn(); o.push(k()); return o;
  });
  assert.deepEqual(nav, [['v937home', 'room'], ['v937home'], ['room', 'v937home'], ['room']], '부동산 ↔ 내 방 왕복');
  clean(g);
});

test('v9.37-7 지도 카드: 외관 5종 · 이름과 계약 방식 · 부동산으로 이동 · 예전 입구도 같은 화면', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => v7Open('map')); await p.waitForTimeout(500);
  const c = await p.$$eval('[data-v937-ext]', es => es.map(e => [e.querySelector('img').getAttribute('src').split('/').pop(), e.innerText.replace(/\s+/g, ' ')]));
  assert.deepEqual(c.map(x => x[0]), MAN.exteriors.map(x => x.file)); ['월세', '보증금', '전세', '매매', '매매'].forEach((k, i) => assert.ok(c[i][1].includes(k)));
  assert.equal(await p.locator('.v937-map').count(), 1);
  await p.evaluate(() => document.querySelector('[data-v937-mapgo]').click()); await p.waitForTimeout(300); assert.equal(await p.locator('[data-v937-market]').count(), 1);
  await p.evaluate(() => { v7CloseAllScenes(); renderHome(); UI.openHouse(); }); await p.waitForTimeout(300); assert.equal(await p.locator('[data-v937-card]').count(), 5);
  await p.evaluate(() => { v7CloseAllScenes(); UI.go('room'); }); await p.waitForTimeout(300); assert.equal(await p.locator('.v937-to').count(), 1); assert.match(await p.innerText('.v931-rescard'), /살림 1단계/);
  clean(g);
});

test('v9.37-8 수익형 투자: 매매해야 열림 · 펜트하우스 2칸 · 매달 임대 수입 · 되팔기', async (t) => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    closeSheet(); S.money = 3e8; const o = { s0: V937.slots(), b0: V937.invest('villa', 'local') };
    V937.sign(3, 'local'); o.s1 = V937.slots(); V937.sign(4, 'local'); o.s2 = V937.slots(); const m = S.money; o.b1 = V937.invest('villa', 'local'); o.paid = m - S.money; o.full = V937.invest('shop', 'local');
    V937.sign(5, 'local'); o.s3 = V937.slots(); o.b2 = V937.invest('shop', 'local'); o.n = S.v937.inv.length; o.inc = V937.investIncome(); closeSheet(); G2.queue = []; return o;
  });
  assert.deepEqual(r, { s0: 0, b0: false, s1: 0, s2: 1, b1: true, paid: 1200 * M, full: false, s3: 2, b2: true, n: 2, inc: 25 * M });
  const m = await month(p); assert.equal(m.d, m.net, '살림표에 적힌 만큼 들어온다'); assert.ok(m.income >= 25 * M);
  const s = await p.evaluate(() => { const w = wealthOf(S), m = S.money; V937.sellInvest(0); return { d: S.money - m, w: wealthOf(S) - w, n: S.v937.inv.length }; });
  assert.deepEqual(s, { d: 1200 * M, w: 0, n: 1 });
  clean(g);
});

test('v9.37-9 옛 세이브: S.v937 없음 → 평범 · 지방 · 원룸, 예전 계약은 조건 그대로 · 저장 키와 다른 칸 보존', async (t) => {
  const g = await boot(t, { dec: 10 }), p = g.page;
  const load = edit => p.evaluate(async src => {
    const o = JSON.parse(localStorage.getItem('boxing-life.save.v1')); delete o.v937; (0, eval)('(' + src + ')')(o);
    localStorage.setItem('boxing-life.save.v1', JSON.stringify(o));
  }, edit.toString()).then(() => p.reload({ waitUntil: 'networkidle' })).then(() => p.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('boxing-life.save.v1')); S = loadSave(); G2.view = 'game'; renderHome(); closeSheet(); save();
    const now = JSON.parse(localStorage.getItem('boxing-life.save.v1'));
    return { v: S.v937, back: V937.refund(), rent: S.independent ? HOUSES[S.house].rentMoney : 0, tm: (HOUSES[S.house] || {}).trainMul, same: ['v933', 'v934', 'v936', 'house', 'money', 'deposit', 'contract'].filter(k => k in raw && JSON.stringify(raw[k]) !== JSON.stringify(now[k])), bg: document.querySelector('.v937-in').dataset.v937In, keys: Object.keys(localStorage) };
  }));
  const a = await load(o => { });
  assert.equal(a.v.origin, 'normal', '10분위여도 옛 세이브는 평범'); assert.deepEqual([a.v.home.tier, a.v.home.region, a.v.home.own, a.bg], [2, 'local', 0, '2']); assert.deepEqual(a.same, []);
  const b = await load(o => { o.house = 3; o.independent = true; o.contract = '월세'; o.deposit = 3000000; });
  assert.deepEqual([b.v.home.tier, b.v.home.own, b.rent, b.back, b.v.home.old], [3, 1, 240000, 3000000, 1]); assert.equal(b.tm, 1.04); assert.deepEqual(b.same, []);
  const c = await load(o => { o.house = 5; o.independent = true; o.contract = '매매'; o.deposit = 0; });
  assert.deepEqual([c.v.home.kind, c.rent, c.back], ['매매', 0, 26000000]); assert.equal(c.tm, 1.18);
  for (const bad of [o => { o.house = 0; o.independent = false; o.v937 = 'x'; }, o => { o.v937 = { home: { tier: 9 }, inv: 3, origin: 'zz' }; }]) { const d = await load(bad); assert.deepEqual([d.v.origin, d.v.home.tier, d.v.inv], ['normal', 2, []]); }
  assert.deepEqual(a.keys.filter(k => k.startsWith('boxing-life.') && /v937|house/.test(k)), []);
  const code = await p.evaluate(() => { S.money = 2e7; V937.sign(3, 'metro'); closeSheet(); return { keys: Object.keys(localStorage), h: JSON.parse(localStorage.getItem('boxing-life.save.v1')).v937.home }; });
  assert.deepEqual([code.h.region, code.h.kind], ['metro', '전세']); for (const k of ['boxing-life.save.v1', 'boxing-life.lives']) assert.ok(code.keys.includes(k)); for (const k of KEYS6) assert.ok(HTML.includes("'" + k + "'"), k);
  clean(g);
});

test('v9.37-10 달이 넘어가도 이사비가 저절로 빠지지 않는다', async (t) => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { closeSheet(); S.money = 9e6; S.v931.res = 1; S.v931.resProg = 99; });
  const m = await month(p); assert.equal(m.d, m.net); assert.equal(await p.evaluate(() => S.v931.res), 1, '이미 올린 단계는 그대로');
  clean(g);
});
