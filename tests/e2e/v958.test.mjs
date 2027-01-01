// v9.58 — 버그 1번: 「링 위의 계절」 엔딩 0% 수정
//   세계 벨트 방어 조건(defsW)이 S.defenses(지역·전국·월간 시합 승리까지 섞인 값)를 버리고
//   v926.defenses.world(실제 세계 타이틀 방어전 승리)만 세도록 수정 · 7-5/7-6 이 같은 달에 함께 열리지 않는다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const B957 = HTML.slice(HTML.indexOf('<!-- V957S -->'), HTML.indexOf('<!-- V957E -->') + 15);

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

/* 5-5(세계 타이틀)까지 깬 인생으로 맞춘다 — v947b 기준선과 같은 상태 */
async function toCh5Done(p, extra) {
  await p.evaluate((extra) => {
    const V = V946;
    S.v946.clear = {}; S.v946.paid = {}; S.v946.pick = {}; S.v946.titles = [];
    V.stages.forEach(s => { if (s.ch < 5) { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; } });
    ['5-1', '5-2', '5-3', '5-4', '5-5'].forEach(id => { S.v946.clear[id] = 1; S.v946.paid[id] = 1; });
    S.v946.mig = 1; S.v946.v = 2;
    S.v947 = undefined;
    S.pro = true; S.worldTitle = 1; S.age = 24; S.trust = 80; S.money = 600000; S.fatigue = 30; S.injury = 0;
    S.sparCount = 5; S.wins = 10; S.fans = 30; S.defenses = 0;
    S.v926 = S.v926 || {}; S.v926.defenses = { rookie: 0, national: 0, korean: 0, orient: 0, world: 0 };
    S.v933 = S.v933 || {}; S.v933.partner = ''; S.v933.owned = {}; S.love = null; S.married = false; S.ending = ''; S.ended = false;
    S.story = {}; S.ev = {};
    if (extra) Object.assign(S, extra);
    ensureState(S); save();
  }, extra || null);
}
const tapEv = (p, id, idx) => p.evaluate(({ id, idx }) => {
  /* v9.60 월간 페이스 — 한 달에 6·7장 한 칸 */
  S.months = (+S.months || 0) + 1; save();
  const st0 = V946.state(V946.stages.find(s => s.id === id));
  const ok = V946.tap(id); if (!ok) return { ok: false, st0 };
  const n = G2.storyNode; if (!n) return { ok: false, why: 'nonode', st0 };
  const out = { ok: true, id: n.id, labels: n.choices.map(c => c.label) };
  UI.chooseV5(idx);
  out.clear = !!S.v946.clear[id]; out.paid = !!S.v946.paid[id];
  UI.closeSheet();
  return out;
}, { id, idx });
const stMap = (p, ids) => p.evaluate(ids => { const o = {}; ids.forEach(id => { const g = V946.stages.find(s => s.id === id); o[id] = g ? V946.state(g) : 'none'; }); return o; }, ids);
const sync = p => p.evaluate(() => { S.months = (+S.months || 0) + 1; V946.sync(false); S.months = (+S.months || 0) + 1; save(); });

/* 6-0(프로 루트) → 6-2·6-3·6-5 이벤트까지 → 6-6 입구 */
async function toChamp6_6(p) {
  let r = await tapEv(p, '6-0', 0); assert.equal(r.clear, true, '6-0 프로 루트');
  await p.evaluate(() => { S.sparCount += 5; S.wins += 10; save(); });   /* v9.60 — 6-0 이후 신규 실적(protest·away6) */
  await sync(p);                       /* 6-1 프로 테스트 */
  r = await tapEv(p, '6-2', 1); assert.equal(r.id, 'purse');
  r = await tapEv(p, '6-3', 0); assert.equal(r.id, 'cut');
  await sync(p);                       /* 6-4 동양 원정 */
  r = await tapEv(p, '6-5', 0); assert.equal(r.id, 'presser');
  await sync(p);
}
/* 7-1 이후 7-2·7-3·7-4 이벤트 → 7-5 입구 */
async function toChamp7_5(p) {
  let r = await tapEv(p, '7-2', 1); assert.equal(r.id, 'media');
  r = await tapEv(p, '7-3', 0); assert.equal(r.id, 'cutman');
  r = await tapEv(p, '7-4', 0); assert.equal(r.id, 'final-eve');
  await sync(p);
}

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.58-0 defsW: S.defenses 혼합(Math.max) 제거 · v926.defenses.world 만 사용 · embed 일치 · 새 저장 키 0', () => {
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  assert.doesNotMatch(B957, /Math\.max\(num\(s\.defenses\)/, 'S.defenses 혼합 제거');
  assert.match(B957, /function defsW\(s\) \{\ntry \{ return num\(s && s\.v926 && s\.v926\.defenses && s\.v926\.defenses\.world\); \} catch \(e\) \{ return 0; \}\n\}/);
  for (const [k, n] of [['def1', 1], ['worldrank', 2], ['unify', 3], ['defw', 4]]) {
    assert.match(B957, new RegExp(k + ': function \\(s\\) \\{ return isChamp\\(s\\) && !!s\\.worldTitle && defsW\\(s\\) >= ' + n + '; \\}'));
  }
  assert.doesNotMatch(B957, /\.v958\b|\bv958\b/, '새 저장 키(v958) 없음');
  assert.match(readFileSync('tools/v957.js', 'utf8'), /V\.defsW = defsW;/);
});

/* ---------------------------------------------------------------------- 1. 단위 */
test('v9.58-1 defsW 단위: S.defenses=26 이어도 v926.defenses.world=0 이면 0 · cond 4키가 world 1→4 에 단계적으로 참', async t => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const o = { c: {} };
    S.v947.route = 'champ'; S.worldTitle = 1; S.defenses = 26; S.v926.defenses.world = 0;
    o.d0 = V947B.defsW(S);
    o.c0 = { def1: V947.cond.def1(S), worldrank: V947.cond.worldrank(S), unify: V947.cond.unify(S), defw: V947.cond.defw(S) };
    for (const n of [1, 2, 3, 4]) {
      S.v926.defenses.world = n;
      o['d' + n] = V947B.defsW(S);
      o.c[n] = { def1: V947.cond.def1(S), worldrank: V947.cond.worldrank(S), unify: V947.cond.unify(S), defw: V947.cond.defw(S) };
    }
    o.old = V947B.defsW({ defenses: 40 });            /* v926 없는 옛 세이브 */
    o.nil = V947B.defsW(null);
    return o;
  });
  assert.equal(r.d0, 0, 'S.defenses 26 + world 0 → 0');
  assert.equal(r.old, 0, 'v926 없는 세이브의 S.defenses 40 → 0');
  assert.equal(r.nil, 0);
  assert.deepEqual(r.c0, { def1: false, worldrank: false, unify: false, defw: false });
  for (let n = 1; n <= 4; n++) {
    assert.equal(r['d' + n], n);
    assert.deepEqual(r.c[n], { def1: n >= 1, worldrank: n >= 2, unify: n >= 3, defw: n >= 4 }, 'world=' + n);
  }
  clean(g);
});

/* ---------------------------------------------------------------------- 2. S.defenses=26 + world=0 */
test('v9.58-2 정통 챔피언: S.defenses=26·world=0 → 7-5·7-6 동시 클리어 없음 · world 1→2→3 에 따라 6-6→7-1→7-5 개방(7-6 은 4회 전까지 미클리어)', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 50, wins: 12, sparCount: 5 });
  await p.evaluate(() => { S.defenses = 26; S.v926.defenses.world = 0; save(); });
  await toChamp6_6(p);
  assert.equal(await p.evaluate(() => S.v947.route), 'champ');
  /* 봇 리포트의 6-0 시점 상태 그대로(S.defenses 26 · world 0): 6-6 은 열리기만, 7-x 는 잠김 */
  assert.deepEqual(await stMap(p, ['6-6', '7-1', '7-5', '7-6', '7-7']),
    { '6-6': 'open', '7-1': 'lock', '7-5': 'lock', '7-6': 'lock', '7-7': 'lock' });
  /* S.defenses 를 아무리 올려도 세계 방어로 세지 않는다 */
  await p.evaluate(() => { S.defenses = 87; save(); }); await sync(p);
  assert.equal((await stMap(p, ['6-6']))['6-6'], 'open', 'S.defenses 87 이어도 6-6 미완료');

  await p.evaluate(() => { S.v926.defenses.world = 1; save(); }); await sync(p);
  assert.deepEqual(await stMap(p, ['6-6', '7-1']), { '6-6': 'done', '7-1': 'open' }, 'world 1 → 6-6');
  await p.evaluate(() => { S.v926.defenses.world = 2; save(); }); await sync(p);
  assert.equal((await stMap(p, ['7-1']))['7-1'], 'done', 'world 2 → 7-1');
  await toChamp7_5(p);
  assert.deepEqual(await stMap(p, ['7-5', '7-6', '7-7']), { '7-5': 'open', '7-6': 'lock', '7-7': 'lock' }, 'world 2 → 7-5 열림·미완료');

  /* world 3 → 7-5 만 클리어 · 7-6 은 열리되 클리어되지 않는다(같은 달 동시 클리어 없음) */
  await p.evaluate(() => { S.v926.defenses.world = 3; S.defenses = 200; save(); }); await sync(p);
  assert.deepEqual(await stMap(p, ['7-5', '7-6', '7-7']), { '7-5': 'done', '7-6': 'open', '7-7': 'open' });
  const s3 = await p.evaluate(() => ({ c5: !!S.v946.clear['7-5'], c6: !!S.v946.clear['7-6'], end: V947B.endingOf(S).k }));
  assert.equal(s3.c5, true); assert.equal(s3.c6, false, '7-6 동시 클리어 없음 — S.defenses 200 이어도'); assert.equal(s3.end, 'season');

  /* world 4 → 그때 7-6 클리어 → 「불패의 챔피언」 */
  await p.evaluate(() => { S.v926.defenses.world = 4; save(); }); await sync(p);
  assert.equal((await stMap(p, ['7-6']))['7-6'], 'done');
  assert.equal(await p.evaluate(() => V947B.endingOf(S).k), 'unbeaten');
  clean(g);
});

/* ---------------------------------------------------------------------- 3. 「링 위의 계절」 */
test('v9.58-3 7-5 클리어 후 방어전 0승: 7-7 엔딩 카드 「링 위의 계절」 · 27세 은퇴 ending() 「링 위의 계절」(season) · 불패 아님', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 50, wins: 12, sparCount: 5 });
  await p.evaluate(() => { S.defenses = 26; S.v926.defenses.world = 0; save(); });
  await toChamp6_6(p);
  await p.evaluate(() => { S.v926.defenses.world = 1; save(); }); await sync(p);
  await p.evaluate(() => { S.v926.defenses.world = 2; save(); }); await sync(p);
  await toChamp7_5(p);
  await p.evaluate(() => { S.v926.defenses.world = 3; S.defenses = 26; save(); }); await sync(p);
  assert.deepEqual(await stMap(p, ['7-5', '7-6', '7-7']), { '7-5': 'done', '7-6': 'open', '7-7': 'open' });
  assert.equal(await p.evaluate(() => V947B.endingOf(S).k), 'season');

  /* 7-7 엔딩 카드 = 「링 위의 계절」 */
  const card = await p.evaluate(() => {
    V946.tap('7-7'); const sh = document.querySelector('.overlay .sheet');
    const o = { h: sh.querySelector('h3').innerText, txt: sh.innerText.replace(/\s+/g, ' '), end: S.v947.ending, seasons: S.v947.endings.season === 1 };
    UI.closeSheet(); return o;
  });
  assert.equal(card.h, '링 위의 계절'); assert.equal(card.end, 'season'); assert.equal(card.seasons, true);
  assert.match(card.txt, /루트.*🏆 정통 챔피언/);
  assert.match(card.txt, /통합 타이틀을 차지했지만 방어전은 치르지 않았다/);

  /* 27세 은퇴 — 방어전을 더 치르지 않고 스물일곱이 되면 season */
  await toCh5Done(p, { trust: 50, wins: 12, sparCount: 5 });
  await p.evaluate(() => { S.defenses = 26; S.v926.defenses.world = 0; save(); });
  await toChamp6_6(p);
  await p.evaluate(() => { S.v926.defenses.world = 1; save(); }); await sync(p);
  await p.evaluate(() => { S.v926.defenses.world = 2; save(); }); await sync(p);
  await toChamp7_5(p);
  await p.evaluate(() => { S.v926.defenses.world = 3; S.defenses = 71; save(); }); await sync(p);
  assert.equal((await stMap(p, ['7-6']))['7-6'], 'open', '방어 3회 · 7-6 미클리어');
  const end = await p.evaluate(() => {
    S.age = 27; S.ended = false; S.flags = S.flags || {}; S.flags.archived = false; S.titles = 4; S.wins = 20; S.koWins = 8;
    ending();
    const rec = readHall().slice(-1)[0];
    const box = document.querySelector('.ending-in');
    return { h1: box.querySelector('h1').innerText, sEnding: S.ending, kind: rec && rec.kind, endK: S.v947.ending, seasons: S.v947.endings.season === 1, badge: box.innerText.includes('ENDING COLLECTION') };
  });
  assert.equal(end.h1, '링 위의 계절'); assert.equal(end.sEnding, '링 위의 계절');
  assert.equal(end.kind, 'season'); assert.equal(end.endK, 'season'); assert.equal(end.seasons, true);
  assert.equal(end.badge, true, 'v947 엔딩 블록 표시');
  clean(g);
});

/* ---------------------------------------------------------------------- 4. 「불패의 챔피언」 */
test('v9.58-4 v926.defenses.world 4회(실제 세계 방어) 로 7-6 클리어 → 7-7 엔딩 카드·endingOf 「불패의 챔피언」 · world>=1 + 7-6 클리어 판정', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 50, wins: 12, sparCount: 5 });
  await p.evaluate(() => { S.defenses = 0; S.v926.defenses.world = 0; save(); });
  await toChamp6_6(p);
  await p.evaluate(() => { S.v926.defenses.world = 1; save(); }); await sync(p);
  await p.evaluate(() => { S.v926.defenses.world = 2; save(); }); await sync(p);
  await toChamp7_5(p);
  await p.evaluate(() => { S.v926.defenses.world = 3; save(); }); await sync(p);
  await p.evaluate(() => { S.v926.defenses.world = 4; save(); }); await sync(p);
  assert.equal((await stMap(p, ['7-6', '7-7']))['7-6'], 'done', 'world 4 → 7-6');
  assert.equal((await stMap(p, ['7-7']))['7-7'], 'open');
  assert.equal(await p.evaluate(() => V947B.endingOf(S).k), 'unbeaten');
  const card = await p.evaluate(() => {
    V946.tap('7-7'); const sh = document.querySelector('.overlay .sheet');
    const o = { h: sh.querySelector('h3').innerText, txt: sh.innerText.replace(/\s+/g, ' '), end: S.v947.ending, man: S.v947.endings.unbeaten === 1 };
    UI.closeSheet(); return o;
  });
  assert.equal(card.h, '불패의 챔피언'); assert.equal(card.end, 'unbeaten'); assert.equal(card.man, true);
  assert.match(card.txt, /칭호.*불패의 챔피언.*루트.*🏆 정통 챔피언/);

  /* world 가 1 이상이면(실제 방어 1회+) 이미 클리어된 7-6 은 불패 — season 으로 새지 않는다 */
  const guard = await p.evaluate(() => {
    S.v947.route = 'champ'; S.v947.route2 = ''; S.v947.endings = {}; S.v947.ending = '';
    S.v946.clear['7-5'] = 1; S.v946.clear['7-6'] = 1;
    S.v926.defenses.world = 1;
    return V947B.endingOf(S).k;
  });
  assert.equal(guard, 'unbeaten');
  clean(g);
});

/* ---------------------------------------------------------------------- 5. 실제 v926 세계 벨트 방어전 승리 → def1 */
test('v9.58-5 실제 v926 세계 벨트 방어전(랭킹전 #1·벨트 보유) 승리 → v926.defenses.world 1 · 6-6 클리어(S.defenses·다른 벨트 방어는 무관)', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 50, wins: 12, sparCount: 5 });
  await p.evaluate(() => { S.defenses = 26; S.v926.defenses.world = 0; save(); });
  await toChamp6_6(p);
  assert.equal((await stMap(p, ['6-6']))['6-6'], 'open');
  /* 세계 랭킹 #1 · 이번 달 미도전 · AP 있음 · 실시간 시합에서 이길 수 있게 능력치만 올려 둔다 */
  await p.evaluate(() => {
    closeSheet();
    S.ap = 5; S.months = 40; S.injury = 0; S.ended = false;
    S.korTitle = 1; S.orientTitle = 1;                /* 세계 벨트 해금 조건(동양 벨트 보유) */
    S.v926.rank.world = 1; S.v926.last.world = -99;
    ['pow', 'spd', 'sta', 'tec', 'def'].forEach(k => { S.stats[k] = 99; });
    save();
    UI.v926Rank('world');
  });
  await p.waitForTimeout(120);
  const go = await p.evaluate(() => {
    const btn = document.querySelector('[data-v926-go]');
    const txt = btn ? btn.textContent : '';
    UI.v926Challenge('world');
    return { txt, kind: M && M.ranked && M.ranked.kind, belt: M && M.ranked && M.ranked.belt, level: M && M.level };
  });
  assert.match(go.txt, /벨트 방어전/, '세계 벨트 방어전 버튼: ' + go.txt);
  assert.equal(go.kind, 'defense'); assert.equal(go.belt, 'world'); assert.equal(go.level, 7, '세계 무대(레벨 7)');
  await p.evaluate(() => UI.v94ScoutSkip());
  for (let i = 0; i < 60; i++) { if (await p.evaluate(() => !!(window.V96 && V96.live))) break; await p.waitForTimeout(120); }
  const ko = await p.evaluate(() => {
    try { if (S && S.v922) { S.v922.slots = (S.v922.slots || []).filter(id => id !== 'fin'); if (window.V922) V922.refresh(); } } catch (e) { }
    const R = V96.R;
    R.me.x = Math.max(14, Math.min(48, R.op.x - 10));
    R.op.stunT = R.w + 2; R.op.guardT = 0; R.op.windup = null;
    M.oppHp = 0.5; M.hyper = 100;
    UI.v96Special();
    return { kd: M.stats.kd, finished: M.finished, result: M.result, method: M.method };
  });
  assert.equal(ko.result, 'win', '필살기 KO 승리: ' + JSON.stringify(ko));
  await p.waitForTimeout(350);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(450);
  const after = await p.evaluate(() => ({
    w: S.v926.defenses.world, def: S.defenses, ticket: ((document.querySelector('.v926-belt-ticket') || {}).innerText || '').replace(/\s+/g, ' '),
    kind: document.querySelector('.v926-belt-ticket') ? document.querySelector('.v926-belt-ticket').getAttribute('data-v926-kind') : '',
  }));
  assert.equal(after.w, 1, '실제 세계 벨트 방어전 승리 → v926.defenses.world 1');
  assert.equal(after.kind, 'defense'); assert.match(after.ticket, /세계 챔피언 벨트 방어 성공/);
  await p.evaluate(() => { try { UI.v926AfterRanked(); } catch (e) { } closeSheet(); save(); });
  await p.waitForTimeout(450);
  await p.evaluate(() => { closeSheet(); save(); });
  await sync(p);
  assert.equal((await stMap(p, ['6-6']))['6-6'], 'done', '세계 방어 1회 → 6-6 완료');
  assert.equal(await p.evaluate(() => V947B.defsW(S)), 1);
  clean(g);
});
