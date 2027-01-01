// v9.61 — 버그 4번: 밤일 6N-1 같은 달 연타 익스플로잇 + CH.6 칭호 「프로의 문」 조기/중복 지급
//   ① 6N-1 「밤일의 한 달」 보류(hold)는 그 달을 소진 — S.v947.flags.holdM 으로 같은 달 재탭을 막고 다음 달에만 다시 연다
//      (같은 달 연타로 +₩120,000 · 피로 +14 · nights +1 을 반복 수령하던 익스플로잇 차단)
//   ② afterStageEvent 의 hold 판정을 ensure() 앞으로 옮김 — chooseV5 가 세운 S.story[src] 를 ensure 가 '완료'로 읽어
//      CH.6 칭호 「프로의 문」을 조기·중복 지급하던 문제 수정(보류 후 보상·칭호 0)
//   새 저장 키 0 — S.v947.flags.holdM 하나만 추가(S.v946 키 7개 · localStorage 3키 그대로). 버그 5번은 건드리지 않는다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const B957 = HTML.slice(HTML.indexOf('<!-- V957S -->'), HTML.indexOf('<!-- V957E -->') + 15);
const B946 = HTML.slice(HTML.indexOf('<!-- V946S -->'), HTML.indexOf('<!-- V946E -->') + 15);
const CH67 = ['프로의 문', '재활의 겨울', '체육관의 열쇠', '불패의 챔피언', '체육관을 이은 사람', '돌아온 자'];

async function boot(t) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(600);
  await g.page.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await g.page.waitForTimeout(200);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); };

/* 5-5(세계 타이틀)까지 깬 인생 — v960 기준선과 같은 상태 */
async function toCh5Done(p, extra) {
  await p.evaluate((extra) => {
    const V = V946;
    S.v946.clear = {}; S.v946.paid = {}; S.v946.pick = {}; S.v946.titles = [];
    V.stages.forEach(s => { if (s.ch < 5) { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; } });
    ['5-1', '5-2', '5-3', '5-4', '5-5'].forEach(id => { S.v946.clear[id] = 1; S.v946.paid[id] = 1; });
    S.v946.mig = 1; S.v946.v = 2;
    S.v947 = undefined;
    S.pro = true; S.worldTitle = 1; S.age = 24; S.months = 132; S.trust = 80; S.money = 600000; S.fatigue = 30; S.injury = 0;
    S.sparCount = 5; S.wins = 10; S.fans = 30; S.defenses = 0; S.house = 0; S.independent = false; S.titles = 0; S.ending = ''; S.ended = false;
    S.v926 = S.v926 || {}; S.v926.defenses = { rookie: 0, national: 0, korean: 0, orient: 0, world: 0 };
    S.v933 = S.v933 || {}; S.v933.partner = ''; S.v933.owned = {}; S.love = null; S.married = false;
    S.story = {}; S.ev = {}; S.flags = S.flags || {}; S.flags.archived = false;
    if (extra) Object.assign(S, extra);
    ensureState(S); save();
  }, extra || null);
}

/* 그 달 안에서 바로 이벤트를 탭해 선택한다(달을 넘기지 않는다 — 같은 달 재탭 차단 검증용) */
const tapInMonth = (p, id, idx) => p.evaluate(({ id, idx }) => {
  closeSheet(); v7CloseAllScenes();
  const g = V946.stages.find(s => s.id === id);
  const st0 = g ? V946.state(g) : 'none';
  const ok = V946.tap(id);
  if (!ok) return { ok: false, st0, node: !!(G2 && G2.storyNode) };
  const n = G2.storyNode;
  const out = { ok: true, st0, id: n.id, title: n.title, labels: n.choices.map(c => c.label) };
  UI.chooseV5(idx);
  out.note = (document.querySelector('[data-v946-note]') || {}).innerText || '';
  out.clear = !!S.v946.clear[id]; out.paid = !!S.v946.paid[id];
  out.titles = S.v946.titles.slice();
  UI.closeSheet(); closeSheet(); try { v7CloseAllScenes(); } catch (e) { }
  return out;
}, { id, idx });

const nextMonth = (p, n = 1) => p.evaluate((n) => { S.months = (+S.months || 0) + n; save(); return S.months; }, n);
const stOf = (p, ids) => p.evaluate(ids => { const o = {}; ids.forEach(id => { const g = V946.stages.find(s => s.id === id); o[id] = g ? V946.state(g) : 'none'; }); return o; }, ids);
const snap = p => p.evaluate(() => ({
  route: S.v947.route, route2: S.v947.route2, nights: S.v947.nights, fatigue: S.fatigue, money: S.money, injury: S.injury,
  clear: !!S.v946.clear['6N-1'], paid: !!S.v946.paid['6N-1'], story: !!(S.story && S.story['night-month']),
  hold: S.v947.flags.hold, holdM: S.v947.flags.holdM, holdNote: S.v947.flags.holdNote || '',
  titles: S.v946.titles.slice(), ch67: S.v946.titles.filter(t => ['프로의 문', '재활의 겨울', '체육관의 열쇠', '불패의 챔피언', '체육관을 이은 사람', '돌아온 자'].indexOf(t) >= 0),
}));

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.61-0 정적: embed 일치 · afterStageEvent hold 판정이 ensure() 앞 · nightHeld/holdM · 새 저장 키 0', () => {
  execFileSync('python3', ['tools/v946-embed.py', '--check']);
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  /* v946 — afterStageEvent 안에서 V947B.hold(...) 호출이 ensure(sv()) 보다 먼저다(예전엔 ensure 가 먼저라 칭호를 조기 지급) */
  const fn = B946.slice(B946.indexOf('function afterStageEvent'), B946.indexOf('function afterEpisode'));
  assert.ok(fn.indexOf('V947B.hold(stg,i)') >= 0, 'afterStageEvent 에 hold 판정');
  assert.ok(fn.indexOf('V947B.hold(stg,i)') < fn.indexOf('ensure(sv())'), 'hold 판정이 ensure() 앞');
  assert.doesNotMatch(fn, /var v = ensure\(sv\(\)\); if \(!stg \|\| !v\) return;\nif \(W\.V947B/, '예전 순서(ensure → hold) 제거');
  /* v957 — 밤일 같은 달 재탭 차단(holdM) + 안내 문구 */
  assert.match(B957, /function nightHeld\(stg, s\)/);
  assert.match(B957, /stg\.id !== '6N-1'\) return false;/);
  assert.match(B957, /if \(nightHeld\(stg, s\)\) return false;/);
  assert.match(B957, /if \(stg && stg\.src === 'night-month'\) r\.flags\.holdM = num\(st\(\) && st\(\)\.months\);/);
  assert.match(B957, /이번 달 밤일은 이미 정했다 · 다음 달에 다시 정해요/);
  /* 새 저장 키 0 — v961 전용 저장 필드·localStorage 키 없음 */
  assert.doesNotMatch(B957, /[Ss]\.v961\b|boxing-life\.v961/i);
  assert.doesNotMatch(B946, /[Ss]\.v961\b/);
  /* 버그 5번(귀인 한정호 재활)은 그대로 — mentor-rehab 조건을 건드리지 않았다 */
  const mr = B957.slice(B957.indexOf("id: 'mentor-rehab'"), B957.indexOf("id: 'mentor-pace'"));
  assert.match(mr, /clearOf\(s, '6I-3'\) \|\| clearOf\(s, '7-3'\)/);
  assert.doesNotMatch(mr, /6C-3/);
});

/* ---------------------------------------------------------------------- 1. 같은 달 연타 익스플로잇 차단 */
test('v9.61-1 밤일 6N-1 같은 달 연타 차단: 보류 후 그 달은 잠김(재탭 무보상) · 다음 달에만 재도전 · 보류 달엔 칭호 0', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 30, fatigue: 60, money: 500000 });
  /* 6-0 → ③ 생활비 때문에 밤일을 더 뛴다(night) */
  let r = await tapInMonth(p, '6-0', 2);
  assert.equal(r.ok, true); assert.equal(r.clear, true);
  let s = await snap(p);
  assert.equal(s.route, 'night');
  assert.deepEqual((await stOf(p, ['6N-1', '6-1', '6C-1', '6I-1'])), { '6N-1': 'lock', '6-1': 'skip', '6C-1': 'skip', '6I-1': 'skip' }, '6-0 당월 6N-1 은 다음 달(월간 페이스)');
  const m0 = s.lastM = await p.evaluate(() => S.months);
  await nextMonth(p, 1);
  assert.equal((await stOf(p, ['6N-1']))['6N-1'], 'open', '다음 달 6N-1 열림');

  /* 위험 1종(자금<40만)만 있는 달 — ① 한 달 더, 무리해서 뛴다 → 아슬아슬하게 넘김(보류) */
  await p.evaluate(() => { S.fatigue = 60; S.money = 100000; S.injury = 0; save(); });
  const heldMonth = await p.evaluate(() => S.months);
  r = await tapInMonth(p, '6N-1', 0);
  assert.equal(r.ok, true); assert.equal(r.id, 'night-month');
  assert.equal(r.clear, false, '보류 — 클리어되지 않는다'); assert.equal(r.paid, false, '보류 — 보상 없음');
  assert.match(r.note, /아슬아슬하게 넘겼다/);
  s = await snap(p);
  assert.equal(s.nights, 1, '한 달 1회만 적립'); assert.equal(s.fatigue, 74, '피로 +14 한 번만'); assert.equal(s.money, 220000, '자금 +₩120,000 한 번만(보상 ₩30,000 없음)');
  assert.equal(s.story, false, '보류한 달은 본 것으로 남지 않는다');
  assert.equal(s.hold, 0, 'hold 플래그 소비'); assert.equal(s.holdM, heldMonth, 'S.v947.flags.holdM = 결정한 달');
  assert.equal(s.clear, false); assert.equal(s.paid, false);
  /* ② 칭호 「프로의 문」 이 보류 시점에 지급되지 않는다(ensure 가 S.story['night-month'] 를 완료로 읽던 버그) */
  assert.equal(s.titles.includes('프로의 문'), false, '보류 후 CH.6 칭호 조기 지급 0: ' + JSON.stringify(s.titles));
  assert.deepEqual(s.ch67, [], 'CH.6~7 칭호 0');
  assert.equal(s.holdNote.length > 0, true);

  /* 같은 달 — 잠김 + 안내 + 재탭 무보상 */
  assert.equal(await p.evaluate(() => V947B.paceOk(V946.stages.find(x => x.id === '6N-1'), S)), false, 'holdM 같은 달 paceOk=false');
  assert.equal((await stOf(p, ['6N-1']))['6N-1'], 'lock', '같은 달 6N-1 잠김');
  await p.evaluate(() => { closeSheet(); v7CloseAllScenes(); V946.open(); });
  await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
  await p.waitForTimeout(150);
  const hint = await p.evaluate(() => {
    const el = document.querySelector('[data-v946-st="6N-1"]');
    return { cls: el ? el.className : '', sub: el ? ((el.querySelector('.v946-sub') || {}).innerText || '') : '', btn: el ? ((el.querySelector('.v946-btn') || {}).innerText || '') : '' };
  });
  assert.match(hint.cls, /\block\b/, '보드에서 6N-1 잠김');
  assert.match(hint.sub, /이번 달 밤일은 이미 정했다 · 다음 달에 다시 정해요/, '잠긴 이유 안내: ' + hint.sub);
  assert.match(hint.btn, /잠김/);
  await p.evaluate(() => { closeSheet(); v7CloseAllScenes(); });
  /* 같은 달에 한 번 더 탭해도 열리지 않고 돈·피로·nights 가 그대로 */
  const before = await snap(p);
  const again = await tapInMonth(p, '6N-1', 0);
  assert.equal(again.ok, false, '같은 달 재탭 거부'); assert.equal(again.node, false, '이벤트 시트가 열리지 않는다');
  const after = await snap(p);
  assert.deepEqual({ n: after.nights, f: after.fatigue, m: after.money, t: after.titles.length }, { n: before.nights, f: before.fatigue, m: before.money, t: before.titles.length }, '재탭 무보상');
  assert.equal(after.titles.includes('프로의 문'), false);

  /* 다음 달 — 다시 열리고, 강행하면 사고(route=injury) · 이때 CH.6 칭호는 「재활의 겨울」 하나만 */
  await nextMonth(p, 1);
  assert.equal(await p.evaluate(() => V947B.paceOk(V946.stages.find(x => x.id === '6N-1'), S)), true, '다음 달 paceOk=true');
  assert.equal((await stOf(p, ['6N-1']))['6N-1'], 'open', '다음 달 6N-1 열림');
  await p.evaluate(() => { S.fatigue = 70; S.money = 100000; save(); });
  r = await tapInMonth(p, '6N-1', 0);
  assert.equal(r.clear, true, '사고 — 이번 달은 클리어'); assert.equal(r.paid, true);
  s = await snap(p);
  assert.equal(s.route, 'injury'); assert.equal(s.injury, 3); assert.equal(s.nights, 2);
  assert.equal(s.fatigue, 84); assert.equal(s.money, 250000, '이번 달 +₩120,000 + 6N-1 보상 ₩30,000');
  assert.equal(s.titles.includes('프로의 문'), false, '사고 달에도 「프로의 문」 없음');
  assert.deepEqual(s.ch67, [], 'CH.6(6I-1~6I-4)을 아직 다 안 깼으니 CH.6 칭호는 아직');
  /* 재기 CH.6 완주 — 6I-1~6I-3(매달 한 칸) → 6I-4(부상 0·피로 40↓) → CH.6 칭호는 「재활의 겨울」 하나만 */
  const fin = await p.evaluate(() => {
    const V = V946;
    const states = [];
    for (let k = 0; k < 4; k++) {
      S.months += 1;
      for (const id of ['6I-1', '6I-2', '6I-3']) {
        const g = V.stages.find(x => x.id === id);
        if (V.state(g) === 'open') { V.tap(id); UI.chooseV5(0); UI.closeSheet(); try { v7CloseAllScenes(); } catch (e) { } states.push(id); }
      }
      V.sync(false);
    }
    S.injury = 0; S.fatigue = 30; S.months += 1; V.sync(false);
    save();
    return { states, titles: S.v946.titles.slice(), clear64: !!S.v946.clear['6I-4'], ch67: S.v946.titles.filter(t => ['프로의 문', '재활의 겨울', '체육관의 열쇠', '불패의 챔피언', '체육관을 이은 사람', '돌아온 자'].indexOf(t) >= 0) };
  });
  assert.deepEqual(fin.states, ['6I-1', '6I-2', '6I-3'], '재기 CH.6 이벤트 3칸 진행');
  assert.equal(fin.clear64, true, '6I-4 줄넘기 100개');
  assert.deepEqual(fin.ch67, ['재활의 겨울'], '밤일 루트 CH.6 칭호는 「재활의 겨울」 하나만 — 「프로의 문」 중복 없음');
  assert.equal(new Set(fin.titles).size, fin.titles.length, '칭호 중복 없음: ' + JSON.stringify(fin.titles));
  assert.equal(fin.titles.includes('프로의 문'), false);
  clean(g);
});

/* ---------------------------------------------------------------------- 2. afterStageEvent — hold 는 보상·칭호 0 (6-0 코치 게이트 거절 포함) */
test('v9.61-2 afterStageEvent hold 선판정: 6-0 코치 게이트 거절(hold)도 칭호 「프로의 문」 을 지급하지 않는다 · 통과 후에만 진행', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 30, age: 24 });
  /* 6-0 → ② 글러브를 벗고 관장님 곁에(신뢰 70·스무 살↑) — 신뢰 30 이라 거절(hold) */
  let r = await tapInMonth(p, '6-0', 1);
  assert.equal(r.ok, true); assert.equal(r.clear, false, '거절 — 클리어되지 않는다'); assert.equal(r.paid, false);
  assert.match(r.note, /지금은 아니다/);
  let o = await p.evaluate(() => ({
    route: S.v947.route, hold: S.v947.flags.hold, holdM: S.v947.flags.holdM,
    fork: !!(S.story && S.story.fork), clear: !!S.v946.clear['6-0'], paid: !!S.v946.paid['6-0'],
    titles: S.v946.titles.slice(),
  }));
  assert.equal(o.route, '', '거절 — 루트 미결정'); assert.equal(o.hold, 0);
  assert.equal(o.holdM, undefined, '6-0 거절은 밤일 holdM 대상이 아니다'); assert.equal(o.fork, false, '보류한 선택은 story 에 남지 않는다');
  assert.equal(o.clear, false); assert.equal(o.paid, false);
  assert.equal(o.titles.includes('프로의 문'), false, '거절 직후 CH.6 칭호 조기 지급 0: ' + JSON.stringify(o.titles));
  assert.equal(o.titles.some(t => CH67.includes(t)), false, 'CH.6~7 칭호 0');
  /* 같은 달에 신뢰를 올려 다시 고르면 통과(밤일 holdM 과 무관) → 이때도 CH.6 은 아직 진행 중이라 칭호 없음 */
  await p.evaluate(() => { S.trust = 80; save(); });
  r = await tapInMonth(p, '6-0', 1);
  assert.equal(r.clear, true); assert.equal(r.paid, true);
  o = await p.evaluate(() => ({ route: S.v947.route, titles: S.v946.titles.slice(), s6c1: V946.state(V946.stages.find(x => x.id === '6C-1')), pM: S.v947.pM, months: S.months, fork: !!S.story.fork }));
  assert.equal(o.route, 'coach'); assert.equal(o.s6c1, 'lock', 'v9.60 월간 페이스 유지 — 6C-1 은 다음 달'); assert.equal(o.pM, o.months);
  assert.equal(o.titles.includes('체육관의 열쇠'), false, 'CH.6 진행 중 — 칭호는 아직');
  assert.equal(o.titles.includes('프로의 문'), false, '다른 루트 칭호가 섞이지 않는다');
  clean(g);
});

/* ---------------------------------------------------------------------- 3. 루트 선택지·직접 사고 경로 회귀 */
test('v9.61-3 회귀: 직접 사고 경로(보류 없음)는 그대로 「재활의 겨울」 · 밤일 ② 재도전(밤일 줄이고 링으로) 경로 정상 · holdM 다음 달엔 무관', async t => {
  const g = await boot(t), p = g.page;
  /* (a) 바로 사고 — 위험 3종(피로 85↑ · 자금<40만 · nights 아직 0 이지만 피로+자금 2종, 사고 후 nights=1 → risk 재계산 시 3) */
  await toCh5Done(p, { trust: 30, fatigue: 85, money: 100000 });
  let r = await tapInMonth(p, '6-0', 2); assert.equal(r.clear, true);
  await nextMonth(p, 1);
  r = await tapInMonth(p, '6N-1', 0);
  assert.equal(r.clear, true, '보류 없이 바로 사고'); assert.equal(r.paid, true);
  let s = await snap(p);
  assert.equal(s.route, 'injury'); assert.equal(s.injury, 3); assert.equal(s.nights, 1);
  assert.equal(s.money, 280000, '6-0 보상 ₩30,000 + ₩120,000 + 6N-1 보상 ₩30,000'); assert.equal(s.fatigue, 100);
  assert.equal(s.titles.includes('프로의 문'), false, '직접 사고 경로 — 「프로의 문」 없음');
  assert.deepEqual(s.ch67, [], 'CH.6 재기 칸(6I-1~6I-4)을 아직 안 깼으니 CH.6 칭호 전');

  /* (b) 보류 다음 달 ② 「밤일을 줄이고, 다시 링으로 돌아간다」 → route=champ · rechallenge · 6N-1 클리어 */
  await toCh5Done(p, { trust: 30, fatigue: 60, money: 100000 });
  r = await tapInMonth(p, '6-0', 2); assert.equal(r.clear, true);
  await nextMonth(p, 1);
  await p.evaluate(() => { S.fatigue = 40; S.money = 100000; save(); });
  r = await tapInMonth(p, '6N-1', 0);
  assert.equal(r.clear, false, '첫 달은 보류'); assert.equal(await p.evaluate(() => V947B.paceOk(V946.stages.find(x => x.id === '6N-1'), S)), false);
  await nextMonth(p, 1);
  r = await tapInMonth(p, '6N-1', 1);
  assert.equal(r.clear, true); assert.equal(r.id, 'night-month');
  s = await snap(p);
  assert.equal(s.route, 'champ');
  assert.equal(await p.evaluate(() => S.v947.flags.rechallenge), 1);
  assert.equal(s.titles.includes('프로의 문'), false, '정통 CH.6(6-1~6-6)을 아직 안 깼으니 「프로의 문」 아님');
  assert.equal(await p.evaluate(() => V946.state(V946.stages.find(x => x.id === '6-1'))), 'lock', '같은 달 6-1 은 월간 페이스로 잠김');
  await nextMonth(p, 1);
  assert.equal(await p.evaluate(() => V946.state(V946.stages.find(x => x.id === '6-1'))), 'open', '다음 달 6-1 열림');
  clean(g);
});

/* ---------------------------------------------------------------------- 4. 저장 키 호환 */
test('v9.61-4 저장 키 호환: holdM 은 S.v947.flags 안에만 · S.v946 키 7개 · localStorage 3키 · holdM 없는 옛 세이브는 제한 없음', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 30, fatigue: 60, money: 100000 });
  await tapInMonth(p, '6-0', 2);
  await nextMonth(p, 1);
  await p.evaluate(() => { S.fatigue = 40; S.money = 100000; save(); });
  const r = await p.evaluate(() => {
    const before = Object.keys(S.v947).sort().join(',');
    V946.tap('6N-1'); UI.chooseV5(0); UI.closeSheet(); try { v7CloseAllScenes(); } catch (e) { }
    const raw = JSON.parse(localStorage.getItem('boxing-life.save.v1'));
    const o = {
      keys3: Object.keys(localStorage).sort(),
      v946Keys: Object.keys(S.v946).sort().join(','),
      v947KeysBefore: before, v947KeysAfter: Object.keys(S.v947).sort().join(','),
      holdM: S.v947.flags.holdM, savedHoldM: raw && raw.v947 && raw.v947.flags ? raw.v947.flags.holdM : null,
      topHasHoldM: Object.prototype.hasOwnProperty.call(S.v947, 'holdM'),
    };
    /* holdM 없는 옛 세이브(이 필드를 모르던 v9.60) — 같은 달에도 잠그지 않는다 */
    delete S.v947.flags.holdM;
    const g = V946.stages.find(x => x.id === '6N-1');
    S.months = 400;
    o.oldNoBlock = V947B.paceOk(g, S);
    S.v947.flags.holdM = 400;
    o.blockSame = V947B.paceOk(g, S);
    S.months = 401;
    o.openNext = V947B.paceOk(g, S);
    save();
    return o;
  });
  assert.deepEqual(r.keys3, ['boxing-life.cards.v1', 'boxing-life.lives', 'boxing-life.save.v1'], 'localStorage 3키 그대로');
  assert.equal(r.v946Keys, 'clear,lost,mig,paid,pick,titles,v', 'S.v946 키 7개 유지');
  assert.equal(r.v947KeysBefore, r.v947KeysAfter, 'S.v947 최상위 키 변화 없음');
  assert.equal(r.topHasHoldM, false, 'holdM 은 최상위 키가 아니라 flags 안');
  assert.equal(typeof r.holdM, 'number'); assert.equal(r.savedHoldM, r.holdM, '저장 파일에 holdM 남음');
  assert.equal(r.oldNoBlock, true, 'holdM 없는 옛 세이브는 그대로 동작');
  assert.equal(r.blockSame, false, 'holdM 과 같은 달은 막음'); assert.equal(r.openNext, true, '다음 달 열림');
  clean(g);
});
