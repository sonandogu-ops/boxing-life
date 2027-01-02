// v9.53 — 50판 자동 밸런스 봇 리포트(2026-12-29) 기반 전면 밸런스 개편
//   ① tools/v953.js ≡ index.html V953 블록(V952 바로 뒤 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 25KB)
//   ② 성인 경제: 성인 월급(기본+타이틀+팬) · 성인 월 생활비 180,000원 · 청소년 프로모터 스폰서 보류 ·
//      프로모터 계약금/스폰서 축소 · 월간 프로 시합(level 4) 상금 ×0.40 · 벨트 파이트머니 축소 · 스파링 장려금 8,000
//   ③ 상대 OVR: level 4~7 이 내 OVR 을 따라오고 상한이 열린다(center = b + k(myR−b), 최소 b)
//   ④ 알바: 3종 최대 보너스 30/26/26% · 권역 시급 격차 ≤2.2배 · 완전 열위 잡 0/90 · 성인 알바가 권역 최고 시급 잡 선택
//   ⑤ 스태프 월급 Lv.2~3 ×1.5 (Lv.1 유지)
//   ⑥ 스킵 피해식 배율(0.70/0.76) 로 KO 100% 완화 · 콘솔 에러 0
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openGame, createCharacter, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withGame(fn, opts) {
  const g = await openGame(Object.assign({}, phone, opts || {}));
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}
async function boot(p) {
  await createCharacter(p, { birth: { dec: 6 } });
  await p.waitForTimeout(200);
}

/* ------------------------------------------------------------------ 0. 블록 · 용량 */
test('v9.53-0 삽입: V952 바로 뒤 · 도구 파일과 같다 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 25KB', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V952E -->\s*<!-- V953S -->/);
  assert.equal(s.split('<!-- V953S -->').length, 2);
  assert.match(s, /<!-- V953E -->\s*(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  const b = s.slice(s.indexOf('<!-- V953S -->'), s.indexOf('<!-- V953E -->'));
  assert.ok(b.includes(readFileSync('tools/v953.js', 'utf8')), 'JS 임베드가 최신 (python3 tools/v953-embed.py)');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
  const added = Buffer.byteLength(b, 'utf8');
  assert.ok(added <= 25 * 1024, '추가 용량 ' + added);
});

/* ------------------------------------------------------------------ 1. 성인 경제 */
test('v9.53-1 성인 월급: 기본+타이틀+팬 수익 · 고정 45만 정액이 사라졌다', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      const o = {};
      S.stage = 'adult'; S.pro = true; S.fans = 0; S.korTitle = S.orientTitle = S.worldTitle = 0;
      o.pro = adultIncome();
      S.korTitle = 1; o.kor = adultIncome();
      S.orientTitle = 1; o.orient = adultIncome();
      S.worldTitle = 1; o.world = adultIncome();
      S.fans = 10000; o.fans = adultIncome();
      S.korTitle = S.orientTitle = S.worldTitle = 0; S.pro = false; o.nopro = adultIncome();
      return o;
    });
    assert.equal(r.pro, 55000);
    assert.equal(r.kor, 80000);
    assert.equal(r.orient, 120000);
    assert.equal(r.world, 175000);
    assert.equal(r.fans, 205000, '팬 1만 → +30,000');
    assert.equal(r.nopro, 75000);
  });
});

test('v9.53-2 성인 월 생활비 180,000원 · 청소년 프로모터 스폰서는 성인 전까지 안 들어온다', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      const roll = () => { S.flags.confirmEnd = true; S.ap = 0; const m0 = S.money; endMonth(); try { closeSheet(); } catch (e) { } return Math.round(S.money - m0); };
      S.gym = 'school'; S.personal = S.therapy = S.independent = false;
      S.promoter = { id: 'jungle', name: '정글', sign: 1, purse: 48, sponsor: 90000, signedAt: 0, patience: 3 };
      S.months = 48; S.age = 17; S.stage = 'youth'; S.pro = true; S.korTitle = S.orientTitle = S.worldTitle = 0; S.fans = 0;
      const a0 = S.allowance || 0;
      const youth = roll();                       /* 청소년 스폰서 보류 → 용돈 − 16,000 */
      S.stage = 'adult'; S.months = 100; S.age = 21; S.pro = true;
      const a1 = S.allowance || 0;
      const adult = roll();                       /* 용돈 + 55,000 + 스폰서 90,000 − 16,000 − 180,000 */
      const a2 = S.allowance || 0;
      S.promoter = null; S.months = 103;
      const adultNoSp = roll();                   /* 용돈 + 55,000 − 16,000 − 180,000 */
      /* v9.68 — 104→105 는 시즌 경계(3의 배수)라 seasonEndFlow 의 관장님 과제 보상(+8,000, 랜덤)이
         같이 들어와 기대값이 흔들렸다. 생활비 식만 보도록 경계를 건너지 않는 달(103→104)로 고정. */
      const L = v93Ledger();
      return { youth, adult, adultNoSp, a0, a1, a2, liv: V953.living(), ledgerNet: Math.round(L.net), ledgerExp: L.expense };
    });
    assert.equal(r.youth, r.a0 - 16000, '청소년기엔 프로모터 스폰서가 들어오지 않는다');
    assert.equal(r.adult, r.a1 + 55000 + 90000 - 16000 - 180000, '성인: 월급 55,000 + 스폰서 90,000 − 16,000 − 180,000');
    assert.equal(r.adultNoSp, r.a2 + 55000 - 16000 - 180000);
    assert.equal(r.liv, 180000);
    assert.equal(r.ledgerNet, r.a2 + 55000 - 16000 - 180000, '살림표도 같은 식');
    assert.ok(r.ledgerExp >= 196000, '살림표 지출에 성인 생활비가 포함: ' + r.ledgerExp);
  });
});

test('v9.53-3 상금·벨트·계약·스파링: 프로 월간 시합 ×0.40 · 벨트 파이트머니 축소 · 장려금 8,000', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      S.stage = 'adult'; S.pro = true; S.promoter = null; S.money = 0;
      const o = {};
      o.l4w = prizeFor(4, true); o.l4l = prizeFor(4, false);
      o.l5w = prizeFor(5, true); o.l7w = prizeFor(7, true);
      o.belts = Object.fromEntries(V926.BELTS.map(b => [b.id, b.money]));
      o.spar = TRAININGS.spar.earn;
      /* 프로모터 제안: 계약금·스폰서 배율이 줄었다 */
      G2.offers = null; Math.random = function () { return 0.5; };
      const offers = makePromoterOffers();
      o.offers = offers.map(x => [x.id, x.sign, x.sponsor]);
      const fame = fameOf() + (S.titles || 0) * 8 + (S.wins || 0) * 2;
      o.baseSign = Math.round((600000 + fame * 30000) / 10000) * 10000;
      return o;
    });
    assert.equal(r.l4w, 38000, '95000 × 0.40');
    assert.equal(r.l4l, 10000, '25000 × 0.40');
    assert.equal(r.l5w, 160000, '타이틀전 상금은 그대로');
    assert.equal(r.l7w, 400000);
    assert.equal(r.belts.national, 60000);
    assert.equal(r.belts.world, 1000000);
    assert.equal(r.spar, 8000);
    for (const [id, sign, sponsor] of r.offers) {
      assert.ok(sign > 0 && sign <= Math.round(r.baseSign * 1.25 * 1.13 * 0.35 / 10000) * 10000 + 10000, id + ' sign ' + sign);
      assert.ok(sponsor % 10000 === 0, id + ' sponsor ' + sponsor);
    }
  });
});

/* ------------------------------------------------------------------ 2. 상대 OVR */
test('v9.53-4 상대 OVR: level 4~7 이 내 OVR 을 따라오고 상한이 열린다(후반에도 강한 상대)', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      const o = {};
      o.c4_88 = V953.center(4, 88);          /* 58 + 1.28×30 = 96.4 */
      o.c4_75 = V953.center(4, 75);          /* 58 + 1.28×17 */
      o.c7_80 = V953.center(7, 80);          /* 88 (바닥) */
      o.c7_96 = V953.center(7, 96);          /* 88 + 1.28×8 */
      o.c1_20 = V953.center(1, 20);
      o.cap4 = V953.center(4, 99);           /* 58×1.75 = 101.5 상한 */
      /* 실제 makeOpponent: 내 OVR 88 일 때 level 4 상대 기대 OVR */
      STAT_KEYS.forEach(k => { S.stats[k] = 88; });
      const old = Math.random; let sum = 0, mx = 0;
      for (let i = 0; i < 60; i++) { const m = makeOpponent(4); const v = rating(m); sum += v; mx = Math.max(mx, ...STAT_KEYS.map(k => m[k])); }
      Math.random = old;
      o.oppMean = Math.round(sum / 60 * 10) / 10; o.oppMax = Math.round(mx);
      return o;
    });
    assert.ok(Math.abs(r.c4_88 - 96.4) < 0.05, 'level 4 @ 내 OVR 88 → ' + r.c4_88);
    assert.ok(Math.abs(r.c4_75 - 79.76) < 0.05, 'level 4 @ 내 OVR 75 → ' + r.c4_75);
    assert.ok(Math.abs(r.c7_80 - 88) < 0.05, '챔피언은 내려오지 않는다 → ' + r.c7_80);
    assert.ok(Math.abs(r.c7_96 - 98.24) < 0.05, 'level 7 @ 내 OVR 96 → ' + r.c7_96);
    assert.ok(Math.abs(r.c1_20 - 20.3) < 0.05, 'level 1 @ 내 OVR 20 → ' + r.c1_20);
    assert.ok(Math.abs(r.cap4 - 101.5) < 0.05, 'level 4 상한 58×1.75 → ' + r.cap4);
    assert.ok(r.oppMean > 90, 'level 4 상대 기대 OVR ' + r.oppMean);
    assert.ok(r.oppMax > 98, '상단 클램프가 열려 100 을 넘는 상대도 나온다: ' + r.oppMax);
  });
});

/* ------------------------------------------------------------------ 3. 알바 표 · 성인 알바 */
test('v9.53-5 알바 표: 권역 시급 격차 ≤2.2배 · 완전 열위 잡 0/90 · 90개 알바 그대로', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      const AVG = V953.BAL.jobAvg;
      const rows = [];
      Object.keys(V910.routes).forEach(rk => (V910.routes[rk].jobs || []).forEach(j => rows.push({ rk, id: j.id, pay: j.pay, ap: j.ap || 2, fat: j.fat, age: j.minAge, kind: V950.kindOf(j) })));
      const eff = j => j.pay * (1 + AVG[j.kind] / 100) * 1.12 / j.ap;
      const by = {};
      rows.forEach(j => { (by[j.rk] = by[j.rk] || []).push(j); });
      const routeEff = Object.keys(by).map(rk => [rk, Math.round(by[rk].reduce((a, j) => a + eff(j), 0) / by[rk].length)]);
      const dominated = [];
      Object.keys(by).forEach(rk => {
        const js = by[rk];
        js.forEach(a => {
          if (js.some(b => b !== a && b.pay / b.ap >= a.pay / a.ap && b.fat / b.ap <= a.fat / a.ap && b.age <= a.age && eff(b) >= eff(a) &&
            (b.pay / b.ap > a.pay / a.ap || b.fat / b.ap < a.fat / a.ap || eff(b) > eff(a)))) dominated.push(a.id);
        });
      });
      const hi = Math.max(...routeEff.map(x => x[1])), lo = Math.min(...routeEff.map(x => x[1]));
      return { n: rows.length, routes: Object.keys(V910.routes).length, ratio: hi / lo, hi, lo, dominated, routeEff };
    });
    assert.equal(r.n, 90, '90개 알바');
    assert.equal(r.routes, 16, '16개 권역');
    assert.ok(r.ratio <= 2.2, '권역 유효 시급 격차 ' + r.ratio.toFixed(2));
    assert.deepEqual(r.dominated, [], '완전 열위 잡');
  });
});

test('v9.53-6 알바 3종 최대 보너스 30/26/26% · 성인 알바는 권역 최고 시급 잡을 고른다', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      const job = V910.routes.KOR.jobs.find(j => j.id === 'kr_logi');
      const o = {};
      o.save = V950.computeResult(V910.routes.KOR.jobs.find(j => j.id === 'kr_conv'), { hits: 6, n: 6, comboMax: 5, usedMs: 100, limitMs: 7000 }).bonusPct;
      o.timing = V950.computeResult(job, { greats: 3, goods: 0, maxStreak: 3 }).bonusPct;
      o.sort = V950.computeResult(V910.routes.KOR.jobs.find(j => j.id === 'kr_mart'), { hits: 8, n: 8, comboMax: 8, usedMs: 3800, limitMs: 7000 }).bonusPct;
      o.desc = V950.KIND.serve.desc;
      /* 성인 로비 알바 */
      S.stage = 'adult'; S.age = 22; S.months = 110; S.ap = 5; S.money = 100000; S.injury = 0; S.monthly = { fought: -1, worked: -1, dated: -1 };
      o.best = (V953.bestAdultJob() || {}).id;
      UI.v93Work();
      o.picked = V950.job && V950.job.job && V950.job.job.id; o.mode = V950.job && V950.job.mode;
      return o;
    });
    assert.equal(r.save, 30, '서빙 최대 30%');
    assert.equal(r.timing, 26, '타이밍 최대 26%');
    assert.equal(r.sort, 26, '분류 최대 26%');
    assert.match(r.desc, /최대 \+30%/);
    assert.equal(r.best, 'kr_logi');
    assert.equal(r.picked, 'kr_logi', 'kr_mart 고정이 아니라 권역 최고 시급 잡');
    assert.equal(r.mode, 'adult');
  });
});

/* ------------------------------------------------------------------ 4. 스태프 월급 */
test('v9.53-7 스태프 월급: Lv.1 유지 · Lv.2~3 ×1.5', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      const o = {};
      V943.hire('mitt'); V943.hire('manager');
      o.lv1 = [V943.salary('mitt'), V943.salary('manager')];
      S.money = 1e6; S.v943.staff.mitt.months = 1; V943.promote('mitt');
      S.v943.staff.manager.months = 1; V943.promote('manager');
      o.lv2 = [V943.salary('mitt'), V943.salary('manager')];
      S.v943.staff.mitt.months = 3; V943.promote('mitt');
      o.lv3 = V943.salary('mitt');
      return o;
    });
    assert.deepEqual(r.lv1, [12000, 18000], 'Lv.1 유지');
    assert.deepEqual(r.lv2, [39000, 57000], 'Lv.2 = 1.5배');
    assert.equal(r.lv3, 72000, 'Lv.3 = 1.5배');
  });
});

/* ------------------------------------------------------------------ 5. 스킵 피해식 배율 */
test('v9.53-8 간편 진행(스킵) 피해식 배율 — KO 100% 완화 · 다운·KO 시각 기록은 유지', async () => {
  await withGame(async p => {
    await boot(p);
    const r = await p.evaluate(() => {
      S.stage = 'youth'; S.ap = 5;
      beginMatch(makeOpponent(1), 1);
      M.opp.pow = 40; M.opp.tec = 40; M.opp.def = 40; M.oppHp = 100; M.myHp = 100;
      const st = effStats();
      resolveSilent('jab', 'good');
      const expectOpp = 100 - (2.5 + st.pow * 0.058 + st.tec * 0.016) * 0.82 * (1 - 40 / 330) * 0.70;
      const expectMe = 100 - (2.1 + 40 * 0.05) * (1 - st.def / 420) * 0.76;
      const o = { oppHp: M.oppHp, myHp: M.myHp, expectOpp, expectMe };
      resolveSilent('jab', 'good'); resolveSilent('jab', 'good');
      o.dmgTimes3 = M.oppHp;
      M.finished = false; M.oppHp = 0.5; M.myHp = 80;
      resolveSilent('jab', 'good');
      o.ko = { res: M.result, method: M.method, kd: M.stats.kd, koAt: !!M.koAt };
      return o;
    });
    assert.ok(Math.abs(r.oppHp - r.expectOpp) < 1e-6, '상대 피해 = 원식 × 0.70');
    assert.ok(Math.abs(r.myHp - r.expectMe) < 1e-6, '내 피해 = 원식 × 0.76');
    assert.ok(r.dmgTimes3 < 95, '3대(3라운드 분량)로도 KO 가 안 나는 구간이 생긴다: ' + r.dmgTimes3);
    assert.deepEqual(r.ko, { res: 'win', method: 'KO', kd: 1, koAt: true });
  });
});
