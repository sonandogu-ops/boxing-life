// v9.9 세계 출생 통계 · 가족 소득 분위 · 출생 시각 — 회귀 테스트
//  ① 원자료(UN WPP 2024 · 2023) 가중치와 커버리지, 실제 비율대로 뽑히는지
//  ② 새 게임 첫 화면의 출생 카드 · 다시 굴리기(환생) · 나라/도시 직접 고르기
//  ③ 소득 분위 → 가족 재력 티어(주거·초기 자금·월 용돈) 연결
//  ④ 성장 연표 첫 줄(0세 · 출생)과 지도 연동(국내 = 내 동네, 해외 = 세계 지도)
//  ⑤ BOX96 세이브 호환 (birth 없는 옛 세이브)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, completeCreate, finishGym, birthStep, press, visible } from './flow.mjs';

let G = null;
async function game() {
  if (!G) G = await openGame();
  return G;
}
test.after(async () => { if (G) await G.close(); });

test('출생 통계 원자료: 120개국 · 세계 출생의 97.7% · 인도가 가장 많고 한국은 0.2% 아래', async () => {
  const { page: p } = await game();
  const d = await p.evaluate(() => ({
    n: V99B.countries.length,
    total: V99B.total,
    world: V99B.world,
    listed: V99B.listed,
    top: V99B.countries.slice(0, 3).map(c => c.n),
    kor: V99B.countries.filter(c => c.cc === 'KOR')[0],
    jpn: V99B.countries.filter(c => c.cc === 'JPN')[0],
    src: V99B.source,
    cities: V99B.countries.every(c => c.cities.length > 0)
  }));
  assert.equal(d.n, 120, '국가 수');
  assert.equal(d.total, d.listed, '목록 합');
  assert.ok(Math.abs(d.total / d.world - 0.9772) < 0.001, '커버리지 ' + (d.total / d.world));
  assert.deepEqual(d.top, ['인도', '중국', '나이지리아']);
  assert.ok(d.kor.p < 0.002, '한국 ' + d.kor.p);
  assert.ok(d.jpn.p > d.kor.p, '일본 > 한국');
  assert.match(d.src, /World Population Prospects 2024/);
  assert.equal(d.cities, true, '모든 나라에 도시가 있다');
});

test('출생 뽑기: 2만 번 굴리면 실제 비율에 가깝게 나오고, 1~10분위·출생 시각이 모두 나온다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const cnt = {}, dec = {}, tier = {};
    let tmin = 99, tmax = -1, bad = 0;
    for (let i = 0; i < 20000; i++) {
      const b = V99B.roll();
      cnt[b.c] = (cnt[b.c] || 0) + 1;
      dec[b.dec] = (dec[b.dec] || 0) + 1;
      tier[b.tier] = (tier[b.tier] || 0) + 1;
      const m = /^([0-2][0-9]):([0-5][0-9])$/.exec(b.t);
      if (!m) bad++;
      else { const h = +m[1]; tmin = Math.min(tmin, h); tmax = Math.max(tmax, h); }
      if (V99B.timeLabel(b.t).indexOf('오전') < 0 && V99B.timeLabel(b.t).indexOf('오후') < 0) bad++;
    }
    const share = k => (cnt[k] || 0) / 20000;
    return {
      india: share('인도'), china: share('중국'), korea: share('대한민국'),
      indiaP: V99B.countries[0].p,
      decKeys: Object.keys(dec).map(Number).sort((a, b) => a - b),
      tierKeys: Object.keys(tier).map(Number).sort((a, b) => a - b),
      bad, tmin, tmax, decMax: Math.max.apply(null, Object.values(dec))
    };
  });
  assert.ok(Math.abs(r.india - r.indiaP) < 0.02, '인도 ' + r.india.toFixed(3) + ' vs ' + r.indiaP.toFixed(3));
  assert.ok(r.china > 0.05 && r.china < 0.09, '중국 ' + r.china.toFixed(3));
  assert.ok(r.korea < 0.01, '한국 ' + r.korea.toFixed(4));
  assert.deepEqual(r.decKeys, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], '1~10분위 전부');
  assert.ok(r.decMax < 20000 * 0.12, '분위는 대체로 고른 편 ' + r.decMax);
  assert.deepEqual(r.tierKeys, [0, 1, 2, 3, 4, 5], '주거 0~5단계 전부');
  assert.equal(r.bad, 0, 'HH:MM 형식');
  assert.ok(r.tmin <= 2 && r.tmax >= 21, '시각이 하루 전체 ' + r.tmin + '~' + r.tmax);
});

test('v9.48 새 게임: 내 선수 만들기(1/9)로 시작하고, 문항 4개를 답하면 첫 출발(8/9)이 문항 답으로 정해진다', async () => {
  const { page: p } = await game();
  await p.click('text=시작하기');
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => G2.view), 'create', '첫 화면은 내 선수 만들기 — 출생 화면이 맨 앞이 아니다');
  assert.equal(await p.evaluate(() => G2.create.step), 0);
  assert.equal(await p.evaluate(() => document.querySelector('.hub-date span').textContent), '1 / 9', '9칸 중 첫째');
  /* 1/9 이름 → 2/9 증명사진 → 3/9 특성 → 4~7/9 문항(학원·친척 북적 = 넉넉한 쪽 답) → 8/9 첫 출발 */
  const steps = ["UI.saveName()", "UI.createLookDone()", "UI.pickTrait('complete')", "UI.traitDone()",
    "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)"];
  const shown = ['2 / 9', '3 / 9', '3 / 9', '4 / 9', '5 / 9', '6 / 9', '7 / 9'];
  for (let i = 0; i < steps.length; i++) {
    await p.waitForTimeout(300);
    assert.ok(await press(p, steps[i]), '생성 단계 버튼: ' + steps[i]);
    if (i < shown.length) {
      await p.waitForTimeout(120);
      assert.equal(await p.evaluate(() => document.querySelector('.hub-date span').textContent), shown[i], '진행 ' + shown[i]);
    }
  }
  await p.waitForTimeout(500);
  assert.equal(await p.evaluate(() => G2.view), 'birth', '마지막 문항 뒤 첫 출발 결과 화면');
  const card = await p.evaluate(() => {
    const more = document.querySelector('[data-v938-more]'); if (more) more.open = true;   /* v9.38 — 상세 수치는 '자세히 보기' 안에 있다 */
    const w = document.querySelector('.bp-wrap');
    return {
      text: w ? w.innerText : '',
      head: (document.querySelector('.bp-kick b') || {}).textContent || '',
      dots: document.querySelectorAll('.bp-wrap .v948-prog i').length,
      dotsOn: document.querySelectorAll('.bp-wrap .v948-prog i.on').length,
      code: (document.querySelector('.bp-code') || {}).textContent || '',
      dec: document.querySelectorAll('.bp-dec i').length,
      decOn: document.querySelectorAll('.bp-dec i.on').length,
      roll: !!document.querySelector('[onclick="UI.birthRoll()"]'),
      pick: !!document.querySelector('[onclick="UI.birthPick()"]'),
      start: !!document.querySelector('[onclick="UI.birthStart()"]'),
      first: V99B.cur,
      v948: G2.create.v948,
      orgOpen: document.querySelector('.v948-org').open
    };
  });
  assert.equal(card.head, '첫 출발'); assert.match(card.text, /8 \/ 9/);
  assert.deepEqual([card.dots, card.dotsOn], [9, 8], '진행 바 9칸 중 8칸');
  assert.equal(card.orgOpen, false, '집안 3종 고르기는 접힌 보조 동선');
  assert.equal(card.code, await p.evaluate(() => V99B.cur.code), '나라 코드 배지');
  assert.equal(card.dec, 10, '10분위 막대');
  assert.ok(card.decOn >= 1 && card.decOn <= 10, '채워진 칸 ' + card.decOn);
  assert.equal(card.decOn, card.first.dec, '막대 = 뽑힌 분위');
  assert.match(card.text, /출생 시각/);
  assert.match(card.text, /문항 답으로 정해진 출발/);
  assert.match(card.text, /네 답으로 정한 집안[\s\S]*금수저/, '학원·친척 북적 답 → 금수저');
  assert.equal(card.v948.origin, 'gold');
  assert.ok(card.first.dec >= 9 && card.first.dec <= 10, '답으로 정한 분위 ' + card.first.dec);
  assert.ok(card.roll && card.pick && card.start, '버튼 세 개');

  // 나라 다시 뽑기 — 12번 굴려 나라·도시·시각이 바뀌는지, 집안(분위)은 문항 답 그대로인지
  const seen = new Set([card.first.c + card.first.city + card.first.t]);
  for (let i = 0; i < 12; i++) {
    assert.ok(await press(p, 'UI.birthRoll()'), '나라 다시 뽑기 버튼');
    await p.waitForTimeout(120);
    const cur = await p.evaluate(() => V99B.cur.c + V99B.cur.city + V99B.cur.t);
    seen.add(cur);
  }
  assert.ok(seen.size > 3, '굴릴 때마다 값이 바뀐다 (' + seen.size + '/13)');
  const live = await p.evaluate(() => ({ view: G2.view, label: (document.querySelector('.bp-country') || {}).textContent, dec: V99B.cur.dec }));
  assert.equal(live.view, 'birth', '굴려도 화면 유지(새 인생으로 넘어가지 않음)');
  assert.equal(live.label, await p.evaluate(() => V99B.cur.c), '카드 이름 = 뽑힌 나라');
  assert.equal(live.dec, card.first.dec, '다시 뽑아도 집안 분위는 문항 답 그대로');

  // 직접 지정해도 카드가 그 자리에서 바뀐다(값과 화면이 어긋나지 않게)
  await p.evaluate(() => UI.birthDirect('JPN', '도쿄', 7));
  await p.waitForTimeout(200);
  const jp = await p.evaluate(() => ({
    c: (document.querySelector('.bp-country') || {}).textContent,
    city: (document.querySelector('.bp-city') || {}).textContent,
    tier: (document.querySelector('.bp-row .v') || {}).textContent,
    dec: V99B.cur.dec
  }));
  assert.equal(jp.c, '일본');
  assert.equal(jp.city, '도쿄');
  assert.equal(jp.dec, 7, '지정한 분위 그대로');
});

test('나라·도시 직접 고르기: 검색으로 찾아 고르면 카드와 세이브에 그대로 들어간다', async () => {
  const { page: p } = await game();
  // 위 테스트에서 출생 화면에 머문 상태
  assert.equal(await p.evaluate(() => G2.view), 'birth');
  assert.ok(await press(p, 'UI.birthPick()'), '고르기 버튼');
  await p.waitForTimeout(250);
  const list = await p.evaluate(() => ({
    n: document.querySelectorAll('#bpcl .bp-co').length,
    kr: !!document.querySelector('.bp-co.kr'),
    q: !!document.getElementById('bpq')
  }));
  assert.equal(list.n, 120, '120개국 목록');
  assert.equal(list.kr, true, '대한민국은 강조');
  assert.equal(list.q, true, '검색창');

  await p.fill('#bpq', '캐나다');
  await p.waitForTimeout(200);
  const found = await p.evaluate(() => [...document.querySelectorAll('#bpcl .bp-co b')].map(b => b.textContent));
  assert.deepEqual(found, ['캐나다'], '검색 결과');

  await p.evaluate(() => UI.birthPickCountry('KOR'));
  await p.waitForTimeout(250);
  const cities = await p.evaluate(() => [...document.querySelectorAll('.bp-clist button b')].map(b => b.textContent));
  assert.ok(cities.indexOf('목포') >= 0 && cities.indexOf('부산') >= 0, '도시 목록 ' + cities.slice(0, 4));

  await p.evaluate(() => UI.birthPickCity('KOR', '목포'));
  await p.waitForTimeout(250);
  const picked = await p.evaluate(() => ({
    cur: V99B.cur, view: G2.view,
    city: (document.querySelector('.bp-city') || {}).textContent
  }));
  assert.equal(picked.cur.c, '대한민국');
  assert.equal(picked.cur.cc, 'KOR');
  assert.equal(picked.cur.city, '목포');
  assert.equal(picked.view, 'birth', '고른 뒤 카드로 돌아온다');
  assert.match(picked.city, /목포/);

  assert.ok(await press(p, 'UI.birthStart()'));
  await p.waitForTimeout(300);
  await finishGym(p);
  const st = await p.evaluate(() => ({ birth: S.birth, name: S.name, city: V97.myCityNow() }));
  assert.equal(st.birth.c, '대한민국');
  assert.equal(st.birth.city, '목포');
  assert.equal(st.city, '목포', '지도/랭킹도 같은 동네');
  assert.deepEqual(await p.evaluate(() => G2.view), 'game');
});

test('소득 분위가 가족 재력 티어(주거·초기 자금·월 용돈)로 이어진다 — 1~2분위는 용돈 0원, 6분위는 기존 기본값', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const mk = dec => { const st = { allowance: 38000, home: '보통', money: 50000, house: 0 }; V99B.applyTo(st, V99B.direct('IND', '델리', dec)); return { money: st.money, allow: st.allowance, tier: st.birth.tier, dec: st.birth.dec }; };
    return { d1: mk(1), d5: mk(5), d6: mk(6), d7: mk(7), d10: mk(10), tiers: V99B.tiers.map(t => t.house) };
  });
  /* v9.10: 1~2분위는 용돈 0원(자립 루트). 나머지 분위는 그대로.
     v9.13 P0-8: 초기 자금 극단값만 완만하게 — 3~4분위 22,000 → 40,000 / 10분위 900,000 → 400,000.
     (5~6분위 중간값은 그대로 둔다: 기존 기본값) */
  assert.deepEqual(r.d1, { money: 8000, allow: 0, tier: 0, dec: 1 });
  assert.deepEqual(r.d5, { money: 50000, allow: 38000, tier: 2, dec: 5 });
  assert.deepEqual(r.d6, { money: 50000, allow: 38000, tier: 2, dec: 6 }, '기존 기본값과 같다');
  assert.deepEqual(r.d7, { money: 120000, allow: 60000, tier: 3, dec: 7 });
  assert.deepEqual(r.d10, { money: 400000, allow: 180000, tier: 5, dec: 10 });
  assert.equal(r.tiers.length, 6, '주거 0~5단계');
});

test('성장 연표 첫 줄: 0세 · 출생 — 나라·도시·시각·소득 분위가 남고 국내 출생은 내 동네가 지도에 찍힌다', async () => {
  const { page: p } = await game();
  const b = await p.evaluate(() => S.birth);
  assert.ok(b && b.c === '대한민국', '세이브에 출생 기록');
  const tl = await p.evaluate(() => {
    const v = S.v97;
    return { first: v.tl[0], hasBirth: v.tl.some(e => e.k === 'birth'), n: v.tl.length };
  });
  assert.equal(tl.hasBirth, true, '연표에 출생 줄');
  assert.equal(tl.first.k, 'birth', '맨 앞');
  assert.match(tl.first.t, /출생 · 대한민국 목포/);
  assert.match(tl.first.s, /오전|오후/);
  assert.match(tl.first.s, /가구 소득 \d+분위/);
  assert.match(tl.first.s, /가족 주거 \d단계/);

  // 연표 화면에 그대로 보인다
  await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('rank'); });
  await p.waitForTimeout(300);
  await p.evaluate(() => UI.v7CareerTab('timeline'));
  await p.waitForTimeout(400);
  const text = await p.evaluate(() => (document.querySelector('.v97tl') || {}).innerText || '');
  assert.match(text, /0세/);
  assert.match(text, /출생 · 대한민국 목포/);
  assert.match(text, /가족 주거/);

  // 지도: 국내 출생이면 내 카드의 출생 줄과 동네가 맞는다
  await p.evaluate(() => UI.v7CareerTab('compare'));
  await p.waitForSelector('.mp-map', { timeout: 8000 });
  await p.waitForTimeout(300);
  await p.click('[data-go="sheet:card"]');
  await p.waitForTimeout(250);
  const card = await p.evaluate(() => (document.querySelector('.mp-sheet') || {}).innerText || '');
  assert.match(card, /출생/);
  assert.match(card, /대한민국/);
  assert.match(card, /분위/);
  await p.click('[data-go="close"]');
  assert.deepEqual(G.errors, []);
  assert.deepEqual(G.bad, []);
});

test('세이브 호환: birth 가 없는 옛 BOX96 세이브도 이어하기·연표·지도가 그대로 돈다', async () => {
  const { page: p } = await game();
  const old = await p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('boxing-life.save.v1'));
    delete s.birth;                                            /* v9.9 이전 세이브처럼 */
    if (s.v97 && Array.isArray(s.v97.tl)) s.v97.tl = s.v97.tl.filter(e => e.k !== 'birth');
    localStorage.setItem('boxing-life.save.v1', JSON.stringify(s));
    return s.name;
  });
  await p.reload({ waitUntil: 'networkidle' });
  assert.ok(await press(p, 'UI.continueGame()'));
  await p.waitForTimeout(700);
  for (let i = 0; i < 6; i++) {
    const v = await visible(p);
    if (v.includes('UI.cineEnd()')) { await press(p, 'UI.cineEnd()'); break; }
    if (v.includes('UI.cineNext()')) await press(p, 'UI.cineNext()'); else break;
    await p.waitForTimeout(250);
  }
  const st = await p.evaluate(() => ({ view: G2.view, name: S.name, birth: S.birth, city: V97.myCityNow(), country: V99M.birthCountry() }));
  assert.equal(st.view, 'game');
  assert.equal(st.name, old);
  assert.equal(st.birth, null, '없으면 null');
  assert.equal(st.city, '목포', '기본 거점');
  assert.equal(st.country, '대한민국');
  // 지도·연표 화면이 깨지지 않고, 출생 기록이 없다고 표시된다
  await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('rank'); });
  await p.waitForTimeout(300);
  await p.evaluate(() => UI.v7CareerTab('timeline'));
  await p.waitForTimeout(400);
  const tl = await p.evaluate(() => (document.querySelector('.v97tl') || {}).innerText || '');
  assert.doesNotMatch(tl, /출생 · /, '옛 세이브에는 출생 줄을 지어내지 않는다');
  await p.evaluate(() => UI.v7CareerTab('compare'));
  await p.waitForSelector('.mp-map', { timeout: 8000 });
  await p.click('[data-go="sheet:card"]');
  await p.waitForTimeout(250);
  assert.match(await p.evaluate(() => (document.querySelector('.mp-sheet') || {}).innerText || ''), /기록 없음/);
  assert.deepEqual(G.errors, []);
  assert.deepEqual(G.bad, []);
});

test('해외 출생: 세계 지도에 출생국이 찍히고, 지도에 없는 나라는 "출생 ○○" 이름표로 남는다', async () => {
  const g2 = await openGame();
  const p = g2.page;
  try {
    await p.click('text=시작하기');
    await p.waitForTimeout(400);
    await completeCreate(p, { birth: { country: 'IND', city: '델리', dec: 3 } });
    const st = await p.evaluate(() => ({ birth: S.birth, city: V97.myCityNow(), country: V99M.birthCountry() }));
    assert.equal(st.birth.c, '인도');
    assert.equal(st.city, '목포', '해외 출생이어도 한국 랭킹·거점은 그대로');
    assert.equal(st.country, '인도');

    await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('rank'); });
    await p.waitForTimeout(300);
    await p.evaluate(() => UI.v7CareerTab('compare'));
    await p.waitForSelector('.mp-map .mp-board svg', { timeout: 8000 });
    await p.waitForTimeout(300);
    const board = await p.evaluate(() => (document.querySelector('.mp-board') || {}).textContent || '');
    assert.match(board, /출생 인도/, '지도에 없는 나라는 이름표로');
    assert.match(board, /델리/);

    // 나의 카드에도 출생이 남는다
    await p.click('[data-go="sheet:card"]');
    await p.waitForTimeout(250);
    const card = await p.evaluate(() => (document.querySelector('.mp-sheet') || {}).innerText || '');
    assert.match(card, /인도 · 델리/);
    assert.match(card, /3분위/);
    assert.deepEqual(g2.errors, []);
    assert.deepEqual(g2.bad, []);
  } finally {
    await g2.close();
  }
});
