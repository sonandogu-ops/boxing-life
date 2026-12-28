// v9.15 Sprint 2 — 출생 특성 · 1~2분위 극빈층 루트 보호 이벤트 4종 (2D · BOX96 그대로)
//  ① Tier A 12개국 · Tier B 6권역 · 출생 시각 3구간이 120개국 전부를 덮는다
//  ② 새 게임에서 초기 스탯·신뢰가 1회만 가산된다(S._birthTraitApplied)
//  ③ 플레이 중 효율(스태미나·피로)이 실제 계산에 걸린다
//  ④ 보호 이벤트 — ① 청소 장학생 ② 톡방 구급 ③ 꿈나무 장학금 ④ 반지하 탈출
//  ⑤ 배경·가족 패널과 2D 지도 카드에 '출생 특성' 한 줄
//  ⑥ 옛 세이브(birth === null)는 조건이 모두 false 이고 아무 효과도 없다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, birthStep, completeCreate, press } from './flow.mjs';

async function newGame(birth) {
  const g = await openGame();
  const p = g.page;
  await p.click('text=시작하기');
  await p.waitForTimeout(400);
  /* v9.48 — 문항 4개 뒤 첫 출발(결과) 단계에서 출생값을 정한다 */
  await completeCreate(p, { birth });
  return g;
}

let G = null;
async function game() {
  if (!G) G = await newGame({ country: 'IND', city: '델리', dec: 1 });
  return G;
}
test.after(async () => { if (G) await G.close(); });

const noErr = (g) => {
  assert.deepEqual(g.errors, [], '콘솔·페이지 에러');
  assert.deepEqual(g.bad, [], '4xx 응답');
};
/* 달을 넘기는 공통 준비 — AP 0 · 확인 시트 통과 · 유혹 플래그 제거(배드 엔딩 방지) */
const month = (p, extra) => p.evaluate((extra) => {
  S.ap = 0; S.flags.confirmEnd = true;
  S.lastActions = ['road'];
  S.v910 = S.v910 || {};
  S.v910.low = 0; S.v910.idle = 0;
  if (extra) { /* eslint-disable no-new-func */ (new Function('S', extra))(S); }
  save();
  endMonth();
  delete S.flags.v910Pend;
  closeSheet();
  return { money: S.money, fatigue: S.fatigue, months: S.months, age: S.age, q: V915.api.queue() };
}, extra || '');

/* ------------------------------------------------------------------ ① 표 */
test('출생 특성 표: Tier A 12개국 · Tier B 6권역 · 출생 시각 3구간이 120개국을 전부 덮는다', async () => {
  const { page: p } = await game();
  const d = await p.evaluate(() => {
    const T = window.V99_TRAITS;
    const cs = V99B.countries.map(c => c.cc);
    const res = cs.map(cc => T.resolve({ cc: cc, t: '12:00' }));
    return {
      ver: T.ver,
      a: Object.keys(T.A).length, b: Object.keys(T.B).length,
      covered: res.filter(x => !!x).length, total: cs.length,
      unresolved: cs.filter((cc, i) => !res[i]),
      tierA: res.filter(x => x && x.tier === 'A').length,
      tierB: res.filter(x => x && x.tier === 'B').length,
      bands: ['00:30', '03:59', '06:00', '12:00', '17:59', '18:00', '23:59'].map(t => T.bandOf(t)),
      oldSave: T.resolve(null),
      kr: T.describe({ cc: 'KOR', t: '21:10' }),
      ind: T.describe({ cc: 'IND', t: '03:20' }),
      phl: T.describe({ cc: 'PHL', t: '12:00' }),
      jpn: T.describe({ cc: 'JPN', t: '12:00' }),
      idn: T.describe({ cc: 'IDN', t: '12:00' }),
      ken: T.describe({ cc: 'KEN', t: '12:00' })
    };
  });
  assert.equal(d.ver, '9.15.0');
  assert.equal(d.a, 12, 'Tier A 12개국');
  assert.equal(d.b, 6, 'Tier B 6권역');
  assert.equal(d.total, 120, '출생 목록');
  assert.equal(d.covered, 120, '특성 없는 나라: ' + d.unresolved.join(','));
  assert.equal(d.tierA, 12);
  assert.equal(d.tierB, 108);
  assert.deepEqual(d.bands, ['dawn', 'dawn', 'day', 'day', 'day', 'night', 'night'], '출생 시각 구간');
  assert.equal(d.oldSave, null, '옛 세이브(birth 없음)는 특성 없음');
  assert.match(d.kr, /대한민국 · 야간형/);
  assert.match(d.kr, /관장 신뢰 \+3/);
  assert.match(d.ind, /체력 \+1/);
  assert.match(d.ind, /스태미나 효율 \+2%/);
  assert.match(d.phl, /연타 소모 -2%/, '줄어드는 효과는 -로 읽힌다: ' + d.phl);
  assert.match(d.jpn, /계체 스트레스 -3%/, d.jpn);
  assert.match(d.idn, /동아시아·오세아니아 · 주간형/);
  assert.match(d.idn, /기술 효율 \+2%/);
  assert.match(d.ken, /사하라 이남 아프리카/);
  noErr(await game());
});

/* ------------------------------------------------------------------ ② 새 게임 1회 가산 */
test('새 게임: 출생 특성이 초기 스탯·신뢰에 1회만 가산되고, 다시 보정해도 두 번 더해지지 않는다', async () => {
  const { page: p } = await game();
  /* 비교군: 미국(스탯 특성 없음 · 기술 효율/파이트머니만) / 대한민국(관장 신뢰 +3) */
  const gUS = await newGame({ country: 'USA', city: '뉴욕', dec: 1 });
  const gKR = await newGame({ country: 'KOR', city: '목포', dec: 1 });
  try {
    const ind = await p.evaluate(() => {
      const before = JSON.stringify(S.stats);
      ensureState(S);
      return { stats: S.stats, trust: S.trust, flag: S._birthTraitApplied, applied: S.v915 && S.v915.applied,
        before, after: JSON.stringify(S.stats), dec: S.birth.dec, cc: S.birth.cc, line: S.v915 && S.v915.traitLine };
    });
    const us = await gUS.page.evaluate(() => ({ stats: S.stats, trust: S.trust, traits: S.traits }));
    const kr = await gKR.page.evaluate(() => ({ stats: S.stats, trust: S.trust }));

    assert.equal(ind.cc, 'IND');
    assert.equal(ind.dec, 1, '1분위(주거 0단계)로 시작');
    assert.equal(ind.flag, 1, 'S._birthTraitApplied');
    assert.equal(ind.applied, 1, 'S.v915.applied');
    assert.equal(ind.before, ind.after, 'ensureState 를 다시 돌려도 가산되지 않는다');
    assert.match(ind.line, /인도/);

    /* 미국과 답·특성·분위가 같은데 인도만 체력(sta) +1 */
    assert.deepEqual(us.traits, ['complete'], '같은 입부 특성');
    ['pow', 'spd', 'tec', 'def'].forEach(k => {
      assert.ok(Math.abs(ind.stats[k] - us.stats[k]) < 1e-9, k + ' ' + ind.stats[k] + ' vs ' + us.stats[k]);
    });
    assert.ok(Math.abs(ind.stats.sta - (us.stats.sta + 1)) < 1e-9, '체력 +1 ' + ind.stats.sta + ' vs ' + us.stats.sta);
    /* 대한민국은 관장 신뢰 +3 */
    assert.equal(kr.trust - us.trust, 3, '관장 신뢰 +3 ' + kr.trust + ' vs ' + us.trust);
    assert.ok(Math.abs(kr.stats.sta - us.stats.sta) < 1e-9, '대한민국은 스탯 가산 없음');
    noErr(await game());
    noErr(gUS);
    noErr(gKR);
  } finally {
    await gUS.close();
    await gKR.close();
  }
});

/* ------------------------------------------------------------------ ③ 효율 */
test('플레이 중 효율: 인도(스태미나 +2%)·주간형(피로 8% 완화)이 훈련 계산에 실제로 걸린다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const _rnd = window.rnd;
    window.rnd = () => 0.5;                          /* 같은 조건에서 값만 비교하려고 고정 */
    const keep = { birth: S.birth, stats: JSON.stringify(S.stats), fatigue: S.fatigue, ap: S.ap,
      body: JSON.stringify(S.body), acts: (S.lastActions || []).slice() };
    const reset = () => {
      S.stats = { pow: 30, spd: 30, sta: 30, tec: 30, def: 30 };
      S.fatigue = 10; S.ap = 3; S.lastActions = []; S.trainCount = {}; S.injury = 0;
      S.body = { height: 170, weight: 60, cls: 1 };
    };
    const runRoad = (birth) => {
      S.birth = birth; reset();
      doAction('road');
      return { sta: Math.round((S.stats.sta - 30) * 1000) / 1000,
        fat: Math.round((S.fatigue - 10) * 1000) / 1000, ap: apLeft() };
    };
    const plain = runRoad({ c: '무특성', cc: 'ZZZ', city: 'x', t: '21:00', dec: 1, tier: 0 });
    const ind = runRoad({ c: '인도', cc: 'IND', city: '델리', t: '21:00', dec: 1, tier: 0 });
    const night = runRoad({ c: '무특성', cc: 'ZZZ', city: 'x', t: '21:00', dec: 1, tier: 0 });
    const day = runRoad({ c: '무특성', cc: 'ZZZ', city: 'x', t: '12:00', dec: 1, tier: 0 });
    window.rnd = _rnd;
    S.birth = keep.birth; S.stats = JSON.parse(keep.stats); S.fatigue = keep.fatigue;
    S.ap = keep.ap; S.body = JSON.parse(keep.body); S.lastActions = keep.acts;
    return { plain, ind, day, night, mods: { staEff: V99_TRAITS.resolve({ cc: 'IND', t: '21:00' }).m.staEff } };
  });
  assert.ok(r.plain.sta > 0, '기본 훈련은 스태미나가 오른다');
  const ratio = r.ind.sta / r.plain.sta;
  assert.ok(r.ind.sta > r.plain.sta, '인도는 스태미나가 더 오른다 ' + r.ind.sta + ' vs ' + r.plain.sta);
  assert.ok(ratio > 1.01 && ratio < 1.04, '효율 +2% 근사 ' + ratio.toFixed(4));
  assert.equal(r.mods.staEff, 0.02, '표의 값은 정확히 +2%');
  assert.equal(r.night.fat.toFixed(1), r.plain.fat.toFixed(1), '야간형은 피로에 영향 없음');
  assert.ok(r.day.fat < r.night.fat, '주간형은 피로 상승이 완화된다 ' + r.day.fat + ' vs ' + r.night.fat);
  assert.ok(Math.abs(r.day.fat / r.night.fat - 0.92) < 0.02, '완화 8% ' + (r.day.fat / r.night.fat).toFixed(3));
  noErr(await game());
});

/* ------------------------------------------------------------------ ④-① 청소 장학생 */
test('보호 ①: 가난한 중학생 + 관장 신뢰 40 이상이면 청소 장학생을 제안하고, 수락하면 회비가 면제된다', async () => {
  const { page: p } = await game();
  const cond = await p.evaluate(() => {
    S.money = 3000; S.trust = 45; S.age = 14; S.injury = 0; S.v915.scholar = null; S.v915.scholarAsked = 0;
    const yes = V915.cond.scholar();
    S.money = 8000;
    const rich = V915.cond.scholar();
    S.money = 3000; S.trust = 20;
    const lowTrust = V915.cond.scholar();
    S.trust = 45; S.age = 17;
    const grown = V915.cond.scholar();
    return { yes, rich, lowTrust, grown };
  });
  assert.equal(cond.yes, true, '가난 · 신뢰 45 · 14세');
  assert.equal(cond.rich, false, '돈이 5,000원을 넘으면 제안하지 않는다');
  assert.equal(cond.lowTrust, false, '관장 신뢰가 40 미만이면 제안하지 않는다');
  assert.equal(cond.grown, false, '중학생 시기를 지나면 제안하지 않는다');

  await p.evaluate(() => { S.age = 14; S.trust = 45; S.money = 3000; S.injury = 0; S.months = 3; save(); });
  const q = await month(p);
  assert.ok(q.q.indexOf('v915:scholar') >= 0, '달이 넘어가면 큐에 실린다: ' + q.q.join(','));

  await p.evaluate(() => { G2.queue = G2.queue.filter(x => x.type === 'v915'); closeSheet(); nextQueue(); });
  await p.waitForTimeout(400);
  const card = await p.evaluate(() => (document.querySelector('.overlay') || {}).innerText || '');
  assert.match(card, /체육관 청소 장학생/);
  assert.match(card, /청소를 맡는다/);
  assert.match(card, /지금은 아니다/);

  const before = await p.evaluate(() => ({ money: S.money, trust: S.trust, fatigue: S.fatigue }));
  await p.evaluate(() => { document.querySelector('[onclick*="chooseV5(0)"]').click(); });
  await p.waitForTimeout(400);
  const after = await p.evaluate(() => ({ v915: S.v915, trust: S.trust, money: S.money, fatigue: S.fatigue,
    gear: S.gear, owned: Object.keys(S.gearOwned || {}) }));
  assert.ok(after.v915.scholar, 'S.v915.scholar 기록');
  assert.equal(after.trust, before.trust + 3, '관장 신뢰 +3');
  assert.equal(after.fatigue, Math.max(0, before.fatigue - 8), '무상 수선으로 피로 -8 (0 아래로는 안 내려간다)');
  assert.equal(after.money, before.money, '현금은 그대로(회비 면제는 매달 적용)');
  assert.equal(after.gear.glove, 'glove1', '낡은 글러브 수선 → 기본 글러브 교체');
  assert.ok(after.owned.indexOf('shoe1') >= 0, '복싱화 수선');

  /* 다음 달: 회비 20,000원 면제 + 청소 뒤 피로 +5 */
  const m0 = await p.evaluate(() => { closeSheet(); return { money: S.money, fatigue: S.fatigue, fee: GYMS[S.gym].fee, ind: S.independent, stage: S.stage }; });
  assert.equal(m0.fee, 20000);
  const m1 = await month(p);
  assert.equal(m1.money - m0.money, m0.fee - (16000 + m0.fee), '회비가 면제된 한 달 살림 (' + (m1.money - m0.money) + ')');
  assert.equal(m1.fatigue, Math.min(100, Math.max(0, m0.fatigue - 4) + 5), '달 넘김(-4) 뒤 청소 +5 — 장학생인 달은 그만큼 더 지친다');
  noErr(await game());
});

/* ------------------------------------------------------------------ ④-② 톡방 긴급 구제 */
test('보호 ②: 부상·피로가 심하고 치료비가 없으면 톡방 구제가 오고, 12개월 쿨다운이 걸린다', async () => {
  const { page: p } = await game();
  const cond = await p.evaluate(() => {
    S.v915.helpAt = null; S.money = 1000; S.injury = 2; S.fatigue = 40;
    const hurt = V915.cond.help();
    S.injury = 0; S.fatigue = 82;
    const tired = V915.cond.help();
    S.fatigue = 40; S.money = 25000;
    const rich = V915.cond.help();
    S.money = 1000; S.injury = 1;
    return { hurt, tired, rich };
  });
  assert.equal(cond.hurt, true, '부상 2개월 · 돈 1,000원');
  assert.equal(cond.tired, true, '피로 82');
  assert.equal(cond.rich, false, '치료비(20,000원)가 있으면 오지 않는다');

  await p.evaluate(() => { S.money = 1000; S.injury = 2; S.fatigue = 40; save(); });
  const q = await month(p);
  assert.ok(q.q.indexOf('v915:help') >= 0, '큐에 실린다: ' + q.q.join(','));

  await p.evaluate(() => { G2.queue = G2.queue.filter(x => x.type === 'v915'); closeSheet(); nextQueue(); });
  await p.waitForTimeout(400);
  const card = await p.evaluate(() => (document.querySelector('.overlay') || {}).innerText || '');
  assert.match(card, /급하다는 말/);
  assert.match(card, /고맙게 받는다/);
  assert.match(card, /사양한다/);

  const before = await p.evaluate(() => ({ money: S.money, injury: S.injury, m: S.months }));
  await p.evaluate(() => { document.querySelector('[onclick*="chooseV5(0)"]').click(); });
  await p.waitForTimeout(400);
  const after = await p.evaluate(() => ({ money: S.money, injury: S.injury, helpAt: S.v915.helpAt, m: S.months }));
  assert.equal(after.injury, before.injury - 1, '부상 1단계 완화');
  assert.equal(after.money, before.money + 5000, '+5,000원');
  assert.equal(after.helpAt, after.m, 'S.v915.helpAt 기록');

  const cd = await p.evaluate(() => { closeSheet(); S.injury = 2; S.money = 1000; save(); return 1; });
  const next = await month(p);
  assert.equal(next.q.filter(x => x === 'v915:help').length, 0, '한 달 뒤에는 다시 오지 않는다: ' + next.q.join(','));
  const again = await p.evaluate(() => {
    const now = V915.cond.help();
    S.v915.helpAt = (S.months || 0) - 12;
    return { now, later: V915.cond.help() };
  });
  assert.equal(again.now, false, '12개월 쿨다운');
  assert.equal(again.later, true, '12개월이 지나면 다시 온다');
  noErr(await game());
});

/* ------------------------------------------------------------------ ④-③ 꿈나무 장학금 */
test('보호 ③: 시·도 대회 성적이 있으면 지역 체육 꿈나무 장학금 35,000원이 분기마다 자동 지급된다', async () => {
  const { page: p } = await game();
  const exact = await p.evaluate(() => {
    S.money = 10000; S.v915.grants = 0; S.v915.grantAt = null;
    const before = S.money;
    V915.grant();
    return { up: S.money - before, grants: S.v915.grants, tl: (S.v97.tl || []).filter(e => e.k === 'grant').length };
  });
  assert.equal(exact.up, 35000, '지급액 35,000원');
  assert.equal(exact.grants, 1, 'S.v915.grants');
  assert.ok(exact.tl >= 1, '연표 기록');

  const r = await p.evaluate(() => {
    S.fights = [{ opp: '한태오', comp: '시·도 대회', result: '승', method: '판정', when: '', level: 1, m: S.months }];
    S.v915.grants = 0; S.v915.grantAt = null;
    S.injury = 0; S.fatigue = 30;
    return 1;
  });
  const first = await month(p);
  assert.equal(await p.evaluate(() => S.v915.grants), 1, '달이 넘어가면 자동 지급');
  const second = await month(p);
  assert.equal(await p.evaluate(() => S.v915.grants), 1, '두 달 연속 지급은 없다(분기 간격)');
  await p.evaluate(() => {
    for (let i = 0; i < 6; i++) {
      S.v915.grantAt = (S.months || 0) - 3;
      if (S.fights[0]) S.fights[0].m = S.months;      /* 그 분기에도 시·도 대회에 나갔다 */
      S.ap = 0; S.flags.confirmEnd = true; S.lastActions = ['road'];
      S.v910.low = 0; S.v910.idle = 0; save(); endMonth(); delete S.flags.v910Pend;
    }
    closeSheet();
  });
  assert.equal(await p.evaluate(() => S.v915.grants), 4, '분기 지급 최대 4회');
  const capped = await p.evaluate(() => { S.v915.grantAt = (S.months || 0) - 3; return V915.cond.grant(); });
  assert.equal(capped, false, '4회를 채우면 더 지급하지 않는다');
  noErr(await game());
});

/* ------------------------------------------------------------------ ④-④ 반지하 탈출 */
test('보호 ④: 1~2분위가 부모님 집(반지하)에서 나와 첫 계약을 하면 헝그리 정신이 해금된다', async () => {
  const { page: p } = await game();
  const before = await p.evaluate(() => ({ house: S.house, hungry: !!S.v915.hungry, cut: V915.cutStress() }));
  assert.equal(before.house, 0, '주거 0단계에서 시작');
  assert.equal(before.hungry, false);
  assert.ok(before.cut < 0.25, '해금 전 계체 완화 ' + before.cut);

  await p.evaluate(() => { closeSheet(); S.money = 1000000; S.savings = 0; save(); UI.moveIn(1, '월세'); });
  await p.waitForTimeout(800);
  const card = await p.evaluate(() => (document.querySelector('.overlay') || {}).innerText || '');
  assert.match(card, /내 이름으로 된 방/);
  assert.match(card, /헝그리 정신/);
  await p.evaluate(() => { document.querySelector('[onclick*="chooseV5(0)"]').click(); });
  await p.waitForTimeout(400);
  const after = await p.evaluate(() => ({
    house: S.house, hungry: !!S.v915.hungry, traits: (S.traits || []).slice(),
    traitName: (window.TRAITS.hungry || {}).name, cut: V915.cutStress(),
    tl: (S.v97 && S.v97.tl || []).filter(e => e.k === 'home').length
  }));
  assert.equal(after.house, 1, '주거 1단계');
  assert.equal(after.hungry, true, 'S.v915.hungry');
  assert.ok(after.traits.indexOf('hungry') >= 0, '특성 목록에 헝그리 정신');
  assert.equal(after.traitName, '헝그리 정신', 'TRAITS 등록');
  assert.ok(after.cut >= 0.25, '계체 스트레스 완화 ' + after.cut);
  assert.ok(after.tl >= 1, '연표 기록');

  /* 한 번만 — 다시 이사해도 두 번 열리지 않는다 */
  await p.evaluate(() => { closeSheet(); S.money = 5000000; save(); UI.moveIn(2, '월세'); });
  await p.waitForTimeout(700);
  assert.doesNotMatch(await p.evaluate(() => (document.querySelector('.overlay') || {}).innerText || ''), /내 이름으로 된 방/);
  await p.evaluate(() => { closeSheet(); });
  noErr(await game());
});

/* ------------------------------------------------------------------ ⑤ 화면 한 줄 */
test('출생 특성 한 줄: 배경·가족 패널과 2D 지도 나의 카드에 그대로 보인다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.tab = 'player'; renderByTab(); });
  await p.waitForTimeout(600);
  const panel = await p.evaluate(() => {
    const rows = document.querySelector('.v97bg-rows');
    const row = document.querySelector('.v915-row');
    return { text: rows ? rows.innerText : '', row: row ? row.innerText : '' };
  });
  assert.match(panel.text, /출생 특성/, '배경·가족 패널');
  assert.match(panel.row, /인도/, panel.row);
  assert.match(panel.row, /새벽형|주간형|야간형/, panel.row);
  assert.match(panel.row, /헝그리 정신/, '해금한 패시브도 한 줄에');

  await p.evaluate(() => { v7CloseAct && v7CloseAct(); v7CloseAllScenes && v7CloseAllScenes(); closeSheet(); UI.go('rank'); });
  await p.waitForTimeout(450);
  await p.evaluate(() => { v7CloseAct && v7CloseAct(); UI.v7CareerTab('compare'); });
  await p.waitForSelector('.mp-map', { timeout: 8000 });
  await p.waitForTimeout(400);
  await p.click('[data-go="sheet:card"]');
  await p.waitForTimeout(450);
  const card = await p.evaluate(() => (document.querySelector('.mp-sheet') || {}).innerText || '');
  assert.match(card, /출생 특성/);
  assert.match(card, /인도/);
  await p.click('[data-go="close"]');
  noErr(await game());
});

/* ------------------------------------------------------------------ ⑥ 옛 세이브 */
test('옛 세이브(birth 없음): 보호 이벤트 조건이 모두 false 이고, 화면은 기록 없음으로 남는다', async () => {
  const g = await newGame({ country: 'KOR', city: '목포', dec: 1 });
  const p = g.page;
  try {
    await p.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('boxing-life.save.v1'));
      delete s.birth;
      delete s._birthTraitApplied;
      delete s.v915;
      localStorage.setItem('boxing-life.save.v1', JSON.stringify(s));
    });
    await p.reload({ waitUntil: 'networkidle' });
    assert.ok(await press(p, 'UI.continueGame()'));
    await p.waitForTimeout(700);
    for (let i = 0; i < 6; i++) {
      const v = await p.evaluate(() => [...document.querySelectorAll('[onclick]')].map(e => e.getAttribute('onclick')));
      if (v.includes('UI.cineEnd()')) { await press(p, 'UI.cineEnd()'); break; }
      if (v.includes('UI.cineNext()')) await press(p, 'UI.cineNext()'); else break;
      await p.waitForTimeout(250);
    }
    const st = await p.evaluate(() => {
      S.money = 0; S.trust = 60; S.age = 14; S.injury = 2; S.fatigue = 90;
      return {
        birth: S.birth, scholar: V915.cond.scholar(), help: V915.cond.help(), grant: V915.cond.grant(),
        mods: V915.api.mods(), desc: V915.api.describe(), short: V915.api.short(), row: V915.api.row(),
        stamp: S._birthTraitApplied || 0
      };
    });
    assert.equal(st.birth, null, '출생 기록 없음');
    assert.equal(st.scholar, false);
    assert.equal(st.help, false);
    assert.equal(st.grant, false);
    assert.equal(st.desc, '');
    assert.equal(st.short, '');
    assert.match(st.row, /기록 없음/);
    assert.equal(st.stamp, 0, '특성 가산 플래그도 없다');
    assert.deepEqual(st.mods.stats, { pow: 0, spd: 0, sta: 0, tec: 0, def: 0 }, '옛 세이브는 보너스 0');
    assert.equal(st.mods.trust, 0);

    const m = await p.evaluate(() => {
      S.ap = 0; S.flags.confirmEnd = true; S.lastActions = ['road'];
      S.v910.low = 0; S.v910.idle = 0; save();
      endMonth();
      const q = V915.api.queue();
      const out = { grants: (S.v915 && S.v915.grants) || 0, helpAt: (S.v915 && S.v915.helpAt) || 0, q };
      delete S.flags.v910Pend; closeSheet();
      return out;
    });
    assert.equal(m.grants, 0, '장학금 없음');
    assert.equal(m.helpAt, 0, '구제 기록 없음');
    assert.equal(m.q.filter(x => x.indexOf('v915:') === 0).length, 0, '큐에 보호 이벤트 없음: ' + m.q.join(','));

    await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.tab = 'player'; renderByTab(); });
    await p.waitForTimeout(500);
    assert.match(await p.evaluate(() => (document.querySelector('.v915-row') || {}).innerText || ''), /기록 없음/);
    assert.deepEqual(g.errors, [], '콘솔·페이지 에러');
    assert.deepEqual(g.bad, [], '4xx 응답');
  } finally {
    await g.close();
  }
});
