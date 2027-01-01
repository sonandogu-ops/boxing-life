// v9.60 — 버그 3번: 「아쉬운 은퇴」 엔딩 0% · CH.6~7 몰림
//   ① CH.6~7 월간 페이스(S.v947.pM) — 한 달에 스토리 한 칸. 6-0 클리어 당월에 cond 보스·이벤트가 한꺼번에 통과하던 현상 완화
//   ② cond 11키 중 누적값을 읽던 protest·away6 는 6-0 클리어 시점 기준선(S.v947.base) 뒤의 '신규 실적'만 센다
//   ③ 엔딩 판정·게이트 정합성 — 엔딩 카드(7-7·7C-E·7I-E)를 루트 달성으로 세던 자기 충족 판정 제거,
//      스물일곱에 루트 엔딩 미달이면 「아쉬운 은퇴」(quiet)로 실제 도달
//   새 저장 키 0 — S.v947 안의 pM · base 만 쓴다(기존 세이브는 없으면 제한 없음)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const B957 = HTML.slice(HTML.indexOf('<!-- V957S -->'), HTML.indexOf('<!-- V957E -->') + 15);
const B946 = HTML.slice(HTML.indexOf('<!-- V946S -->'), HTML.indexOf('<!-- V946E -->') + 15);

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
    S.pro = true; S.worldTitle = 1; S.age = 24; S.months = 132; S.trust = 80; S.money = 600000; S.fatigue = 30; S.injury = 0;
    S.sparCount = 5; S.wins = 10; S.fans = 30; S.defenses = 0; S.house = 0; S.independent = false; S.titles = 0; S.ending = ''; S.ended = false;
    S.v926 = S.v926 || {}; S.v926.defenses = { rookie: 0, national: 0, korean: 0, orient: 0, world: 0 };
    S.v933 = S.v933 || {}; S.v933.partner = ''; S.v933.owned = {}; S.love = null; S.married = false;
    S.story = {}; S.ev = {}; S.flags = S.flags || {}; S.flags.archived = false;
    if (extra) Object.assign(S, extra);
    ensureState(S); save();
  }, extra || null);
}

/* 한 달 진행 도우미 — 테스트 안에서 직접 쓴다 */

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.60-0 정적: embed 일치 · 월간 페이스/기준선 코드 · 누적값 cond 제거 · 새 저장 키 0', () => {
  execFileSync('python3', ['tools/v946-embed.py', '--check']);
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  /* v946 — 월간 페이스 훅(pM) 한 곳, 새 저장 키 없음 · 규칙은 V947B */
  assert.match(B946, /function pOk\(g,s\)/);
  assert.match(B946, /function pMk\(g,s\)/);
  assert.match(B946, /if\(!pOk\(stg,st\)\)return false;\n\s*return legacyDone\(stg, st\);/);
  assert.match(B946, /\{v\.clear\[s\.id\]=1;pMk\(s,st\);\}/);
  assert.match(B946, /var ph='';try\{ph=V947B\.paceHint\(stg\)\}catch\(e\)\{\}/);
  assert.match(B957, /function paceOk\(stg, s\)/);
  assert.match(B957, /function paceMark\(stg, s\)/);
  assert.match(B957, /r\.pM = num\(s\.months\);/);
  assert.match(B957, /V\.paceOk = paceOk; V\.paceMark = paceMark; V\.paceHint = paceHint;/);
  assert.match(B957, /V946\.tap = tap960;/);
  /* v957 — protest·away6 는 6-0 이후 신규 실적(base 델타)만 센다 */
  assert.match(B957, /protest: function \(s\) \{ return isChamp\(s\) && !!s\.pro && \(num\(s\.sparCount\) - baseOf\(s\)\.spar\) >= 3 && num\(s\.trust\) >= 40; \}/);
  assert.match(B957, /away6: function \(s\) \{ return isChamp\(s\) && \(num\(s\.sparCount\) - baseOf\(s\)\.spar\) >= 5 && \(num\(s\.wins\) - baseOf\(s\)\.wins\) >= 10; \}/);
  assert.doesNotMatch(B957, /protest: function \(s\) \{ return isChamp\(s\) && !!s\.pro && num\(s\.sparCount\) >= 3/);
  assert.match(B957, /function captureBase\(s\)/);
  assert.match(B957, /V\.baseOf = baseOf; V\.captureBase = captureBase;/);
  /* endingOf — 엔딩 카드 클리어를 루트 달성으로 세지 않는다 */
  assert.match(B957, /if \(c\('7C-3'\)\) return E\.coach;\n\s*if \(num\(s\.age\) >= 27 && c\('7C-2'\)\) return E\.coach;/);
  assert.match(B957, /if \(rt === 'injury' && r2 === 'back' && c\('7I-3'\)\) return E\.comeback;/);
  assert.match(B957, /if \(c\('7-6'\)\) return E\.unbeaten;\n\s*if \(c\('7-5'\)\) return E\.season;/);
  assert.doesNotMatch(B957, /return doneOf\(s, '7-5'\) \|\| doneOf\(s, '7-7'\)/);
  /* 새 저장 키 0 — v960 필드·localStorage 키를 만들지 않는다 */
  assert.doesNotMatch(B957, /[Ss]\.v960\b|boxing-life\.v960/i, '새 저장 키(v960) 없음');
  assert.doesNotMatch(B946, /[Ss]\.v960\b/);
  assert.doesNotMatch(B957, /https?:|localStorage|sessionStorage|fetch\(|data:image/, '금지 패턴 없음');
});

/* ---------------------------------------------------------------------- 1. 단위 — 기준선 · 델타 cond · paceOk */
test('v9.60-1 단위: 6-0 클리어 시 base(spar·wins) 캡처 · 누적 72/76 이어도 protest/away6 는 6-0 이후 델타만 · paceOk 는 그 달 한 칸', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 90, sparCount: 72, wins: 76 });
  const r = await p.evaluate(() => {
    const o = {};
    S.v947.route = 'champ';
    o.beforeBase = V947B.baseOf(S);                  /* 옛 세이브처럼 base 없음 → 현재 값이 기준선 */
    o.protest0 = V947.cond.protest(S); o.away6_0 = V947.cond.away6(S);
    V947B.captureBase(S);                            /* 6-0 클리어 시점 기준선 */
    o.base = S.v947.base;
    o.protest1 = V947.cond.protest(S); o.away6_1 = V947.cond.away6(S);
    S.sparCount += 3; o.protest2 = V947.cond.protest(S); o.away6_2 = V947.cond.away6(S);
    S.sparCount += 2; S.wins += 10; o.away6_3 = V947.cond.away6(S);
    S.trust = 39; o.protestLowTrust = V947.cond.protest(S);
    /* paceOk — pM 이 없으면(첫 칸·옛 세이브) 허용, pM 과 같은 달이면 막고 다음 달에 연다 */
    const g1 = V946.stages.find(x => x.id === '6-1');
    S.v947.pM = undefined; o.paceNoPm = V947B.paceOk(g1, S);
    S.months = 132; S.v947.pM = 132; o.paceSame = V947B.paceOk(g1, S);
    S.months = 133; o.paceNext = V947B.paceOk(g1, S);
    /* 1~5장은 페이스 대상 아님 */
    const g60 = V946.stages.find(x => x.id === '6-0'); S.v947.pM = 133; S.months = 133; o.pace60 = V947B.paceOk(g60, S);
    const g45 = V946.stages.find(x => x.id === '4-5'); o.pace45 = V947B.paceOk(g45, S);
    /* 엔딩 카드(7-7)는 페이스 대상 아님 */
    const e77 = V946.stages.find(x => x.id === '7-7'); o.paceEnd = V947B.paceOk(e77, S);
    return o;
  });
  assert.equal(r.protest0, false, 'base 없던 첫 평가는 현재 값을 기준선으로 잡아 델타 0 → protest 아님');
  assert.equal(r.away6_0, false, 'away6 첫 평가는 델타 0 → false');
  assert.deepEqual({ s: r.base.spar, w: r.base.wins }, { s: 72, w: 76 }, 'base 없으면 현재 값이 기준선');
  assert.equal(r.protest1, false, 'spar 72(누적)여도 6-0 이후 0회 → false');
  assert.equal(r.away6_1, false, '승 76(누적)여도 6-0 이후 0승 → false');
  assert.equal(r.protest2, true, '6-0 이후 스파링 3회 → protest');
  assert.equal(r.away6_2, false, '스파링 3회로는 away6(5) 미달');
  assert.equal(r.away6_3, true, '스파링 5 · 승 10 → away6');
  assert.equal(r.protestLowTrust, false, '신뢰 40 미만 → protest 아님');
  assert.deepEqual({ none: r.paceNoPm, same: r.paceSame, next: r.paceNext, g60: r.pace60, g45: r.pace45, end: r.paceEnd },
    { none: true, same: false, next: true, g60: false, g45: true, end: true }, 'paceOk 경계');
  clean(g);
});

/* ---------------------------------------------------------------------- 2. 월간 페이스 시뮬레이션 */
test('v9.60-2 정통 루트 월간 페이스: 6-0 당월 1칸뿐 · 이후 매달 정확히 1칸씩 6-0→6-5(6개월) → 6-6→7-6(6개월) · 6-0 당월엔 6-1 lock(다음 달)', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 50, sparCount: 5, wins: 12 });
  /* 같은 달: 6-0 만 깨고 6-1 은 잠김(다음 달) — 예전엔 6-1·6-4 가 같은 달에 자동 통과 */
  const same = await p.evaluate(() => {
    S.months = 300; save();
    const ok = V946.tap('6-0'); UI.chooseV5(0); UI.closeSheet(); v7CloseAllScenes();
    V946.sync(false);
    const g = id => V946.stages.find(x => x.id === id);
    const o = {
      ok, route: S.v947.route, base: S.v947.base, pM: S.v947.pM,
      s61: V946.state(g('6-1')), s62: V946.state(g('6-2')), s64: V946.state(g('6-4')),
      c61: !!S.v946.clear['6-1'], c64: !!S.v946.clear['6-4'], nClear: Object.keys(S.v946.clear).filter(id => /^[67]/.test(id) && id !== '6-0').length,
      hint: (function () { try { return V946.titleOf(g('6-1')); } catch (e) { return ''; } })()
    };
    return o;
  });
  assert.equal(same.ok, true); assert.equal(same.route, 'champ');
  assert.deepEqual({ s: same.base.spar, w: same.base.wins, at: same.base.at }, { s: 5, w: 12, at: 300 });
  assert.equal(same.pM, 300, '6-0 클리어 달이 pM');
  assert.equal(same.s61, 'lock', '같은 달 6-1 잠김(월간 페이스)');
  assert.equal(same.c61, false); assert.equal(same.c64, false);
  assert.equal(same.nClear, 0, '6-0 당월에 함께 깨지는 6·7장 칸 0');
  /* 보드에서 잠긴 이유가 "다음 달"로 보인다 */
  await p.evaluate(() => V946.open());
  await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
  await p.waitForTimeout(150);
  const hint = await p.evaluate(() => {
    const b = document.querySelector('.v946-boss[data-v946-st="6-1"]');
    return { cls: b ? b.className : '', note: b ? (b.querySelector('.bnote') || {}).innerText || '' : '' };
  });
  assert.match(hint.cls, /lock/, '같은 달 6-1 보스 카드는 잠김');
  assert.match(hint.note, /다음 달에 이어가요/, '잠긴 이유 안내: ' + hint.note);
  await p.evaluate(() => { closeSheet(); v7CloseAllScenes(); });

  /* 40개월 시뮬레이션 — 매달 [달+1 · 열린 컷/이벤트 탭 · sync]. 처음엔 실적 부족, 1·2개월차에 스파링·승을 채운다 */
  const sim = await p.evaluate(() => {
    const V = V946, ids = V.stages.filter(s => s.ch >= 6).map(s => s.id);
    const prev = {}; ids.forEach(id => prev[id] = !!S.v946.clear[id]);
    const log = [];
    const plan = [
      {},                                  /* k=0: 6-1 실적 없음 → 다음 달 6-1 */
      { spar: 3 },                         /* k=1: 6-1 protest */
      { spar: 4, wins: 12 },               /* k=2: away6 (스파링 7 · 승 12) */
      {}, {}, {}, {}, {}, {}, {}, {}, {}, {}
    ];
    for (let k = 0; k < 22; k++) {
      S.months = (+S.months || 0) + 1;
      const o = plan[k] || {};
      if (o.spar) S.sparCount += o.spar; if (o.wins) S.wins += o.wins;
      let guard = 0;
      while (guard++ < 12) {
        const stg = V.stages.find(x => (x.kind === 'cut' || x.kind === 'event') && V.state(x) === 'open');
        if (!stg) break;
        if (!V.tap(stg.id)) break;
        if (stg.kind === 'cut') { UI.v938Cut(0); UI.v938CutEnd(); } else { UI.chooseV5(0); }
        closeSheet(); v7CloseAllScenes();
      }
      V.sync(false);
      const now = {}; ids.forEach(id => now[id] = !!S.v946.clear[id]);
      const newly = ids.filter(id => now[id] && !prev[id]);
      if (newly.length) log.push({ m: S.months, ids: newly });
      ids.forEach(id => prev[id] = now[id]);
      if (k === 10) S.v926.defenses.world = 1;   /* 6-6 1차 방어 */
      if (k === 12) S.v926.defenses.world = 2;   /* 7-1 2차 */
      if (k === 16) S.v926.defenses.world = 3;   /* 7-5 통합 */
      if (k === 18) S.v926.defenses.world = 4;   /* 7-6 1차 방어 */
    }
    save();
    return {
      log, world: S.v926.defenses.world,
      states: Object.fromEntries(['6-1','6-2','6-3','6-4','6-5','6-6','7-1','7-5','7-6','7-7'].map(id => [id, V.state(V.stages.find(x => x.id === id))])),
      end: V947B.endingOf(S).k, m: S.months,
    };
  });
  /* 매달 정확히 1칸 — 같은 달에 두 칸 이상 통과한 달 0 */
  assert.ok(sim.log.length >= 12, '클리어 로그 ' + sim.log.length);
  for (const row of sim.log) assert.equal(row.ids.length, 1, '한 달에 한 칸만: ' + JSON.stringify(row));
  for (let i = 1; i < sim.log.length; i++) assert.ok(sim.log[i].m - sim.log[i - 1].m >= 1, '한 달에 한 칸(달이 겹치지 않음): ' + JSON.stringify(sim.log));
  assert.equal(sim.log.length, 12, '정통 루트 6·7장 12칸이 12개의 다른 달에: ' + JSON.stringify(sim.log));
  assert.ok(sim.log[sim.log.length - 1].m - sim.log[0].m >= 11, '6-1 부터 7-6 까지 최소 11개월: ' + (sim.log[sim.log.length - 1].m - sim.log[0].m));
  const order = sim.log.map(x => x.ids[0]);
  const first6 = order.filter(id => /^6-/.test(id)), last6 = order.filter(id => /^7-/.test(id));
  assert.deepEqual(first6.slice(0, 6), ['6-1', '6-2', '6-3', '6-4', '6-5', '6-6'], 'CH.6 정통 6칸 매달 하나씩(6-0 은 시뮬레이션 직전 달): ' + JSON.stringify(sim.log));
  assert.deepEqual(last6.slice(0, 6), ['7-1', '7-2', '7-3', '7-4', '7-5', '7-6'], 'CH.7 정통 6칸도 매달 하나씩: ' + JSON.stringify(sim.log));
  assert.equal(sim.end, 'unbeaten');
  clean(g);
});

/* ---------------------------------------------------------------------- 3. 「아쉬운 은퇴」 실제 도달 */
test('v9.60-3 「아쉬운 은퇴」: 6-0→6-5 까지 갔지만 6-6(세계 방어 1회)을 못 채운 정통 루트가 27세에 quiet 로 은퇴 · ending()·도감·전당', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 50, sparCount: 5, wins: 12, titles: 1, koWins: 12, losses: 0 });
  /* 6-0 → 6-5 까지 월간 페이스만큼만 진행(방어전 0회) — 이후 27세까지 아무 방어도 하지 않는다 */
  const run = await p.evaluate(() => {
    const V = V946, ids = V.stages.filter(s => s.ch >= 6).map(s => s.id);
    let prev = {}; ids.forEach(id => prev[id] = !!S.v946.clear[id]);
    const clears = [];
    for (let k = 0; k < 14; k++) {
      S.months = (+S.months || 0) + 1;
      if (k === 1) S.sparCount += 3;
      if (k === 2) { S.sparCount += 4; S.wins += 12; }
      let guard = 0;
      while (guard++ < 12) {
        const stg = V.stages.find(x => (x.kind === 'cut' || x.kind === 'event') && V.state(x) === 'open');
        if (!stg) break;
        if (!V.tap(stg.id)) break;
        if (stg.kind === 'cut') { UI.v938Cut(0); UI.v938CutEnd(); } else { UI.chooseV5(0); }
        closeSheet(); v7CloseAllScenes();
      }
      V.sync(false);
      const now = {}; ids.forEach(id => now[id] = !!S.v946.clear[id]);
      ids.forEach(id => { if (now[id] && !prev[id]) clears.push({ m: S.months, id }); });
      prev = now;
    }
    save();
    const st = Object.fromEntries(['6-5','6-6','7-1','7-5','7-6'].map(id => [id, V.state(V.stages.find(x => x.id === id))]));
    const before = { m: S.months, st, k: V947B.endingOf(S).k, gotQuiet: !!V947B.E.quiet.got(S), gotSeason: !!V947B.E.season.got(S) };
    /* 스물일곱 — 7-5(방어 3회)·7-6(방어 4회) 미달 · 미혼 */
    S.months = 168; S.age = 27; S.ended = false; S.married = false; S.love = null;
    S.flags = S.flags || {}; S.flags.archived = false; S.ending = '';
    V946.ensure(S); save();
    const preEnd = { k: V947B.endingOf(S).k, s77: V.state(V.stages.find(x => x.id === '7-7')), s75: V.state(V.stages.find(x => x.id === '7-5')) };
    ending();
    const box = document.querySelector('.ending-in');
    const rec = readHall().slice(-1)[0];
    const dex = V947B.dexHTML();
    return {
      clears, before, preEnd,
      h1: box ? box.querySelector('h1').innerText : '', sEnding: S.ending,
      endK: S.v947.ending, quietFlag: S.v947.endings.quiet === 1, seasonFlag: !!S.v947.endings.season,
      legacyBlock: !!document.querySelector('[data-v947-end]'),
      recKind: rec && rec.kind, recEndingTitle: rec && rec.ending,
      dexQuietOn: /class="v947-ende on" data-v947-end="quiet"/.test(dex),
      dexSeasonOn: /class="v947-ende on" data-v947-end="season"/.test(dex),
      quietTxt: V947B.E.quiet.body(S).slice(0, 40),
    };
  });
  /* 6-0→6-5: 매달 한 칸(6개월) · 6-6 은 open(조건 미달) */
  const c6 = run.clears.filter(x => /^6-/.test(x.id)).map(x => x.id);
  assert.deepEqual(c6, ['6-0', '6-1', '6-2', '6-3', '6-4', '6-5'], 'CH.6 진행: ' + JSON.stringify(run.clears));
  for (let i = 1; i < run.clears.length; i++) assert.ok(run.clears[i].m > run.clears[i - 1].m, '같은 달 몰림 없음');
  assert.deepEqual(run.before.st, { '6-5': 'done', '6-6': 'open', '7-1': 'lock', '7-5': 'lock', '7-6': 'lock' });
  assert.equal(run.before.k, 'quiet', '27세 전 이미 endingOf = quiet');
  assert.equal(run.before.gotQuiet, false, '은퇴 전에는 도감 미달성');
  assert.equal(run.before.gotSeason, false);
  assert.deepEqual(run.preEnd, { k: 'quiet', s77: 'lock', s75: 'lock' }, '7-7 엔딩 카드는 7-5/7-6 없이 열리지 않는다(27세여도)');
  /* ending() — quiet 는 기존 엔딩 화면(정상급 선수) 그대로 + S.v947 · 도감 · 전당 기록 */
  assert.equal(run.endK, 'quiet'); assert.equal(run.quietFlag, true);
  assert.equal(run.seasonFlag, false);
  assert.equal(run.h1, '정상급 선수', 'quiet 화면은 기존 은퇴 화면 그대로');
  assert.equal(run.sEnding, '정상급 선수');
  assert.equal(run.legacyBlock, false, 'quiet 는 v947 블록을 덮지 않는다');
  assert.equal(run.dexQuietOn, true, '엔딩 도감 「아쉬운 은퇴」 달성'); assert.equal(run.dexSeasonOn, false);
  assert.match(run.quietTxt, /스물일곱, 글러브를 벗었다/);
  assert.ok(run.recKind, '명예의 전당 기록 있음');
  clean(g);
});

/* ---------------------------------------------------------------------- 4. 엔딩 게이트 정합성 */
test('v9.60-4 엔딩 판정·게이트: 엔딩 카드를 루트 달성으로 세지 않는다 · 7-7/7I-E 는 루트 미달이면 27세에도 잠김 · 코치 7C-2 만 / 7C-1 만 구분', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, {});
  const r = await p.evaluate(() => {
    const B = V947B, V = V946, o = {};
    const g = id => V.stages.find(x => x.id === id);
    const setClear = (ids) => { ['7-5','7-6','7-7','7C-1','7C-2','7C-3','7C-E','7I-1','7I-2','7I-3','7I-E'].forEach(id => { delete S.v946.clear[id]; }); (ids || []).forEach(id => { S.v946.clear[id] = 1; }); };
    S.age = 27; S.married = false;
    /* 정통 — 방어 0회(7-5 없음)인데 7-7 카드를 임의로 clear 해도 season 이 아니다 */
    S.v947.route = 'champ'; S.v947.route2 = ''; S.v947.endings = {};
    setClear(['7-7']); o.champ77 = B.endingOf(S).k; o.seasonGot77 = !!B.E.season.got(S);
    setClear([]); o.champNone = B.endingOf(S).k;
    o.s77No75 = V.state(g('7-7'));
    setClear(['7-5']); o.champ75 = B.endingOf(S).k; o.s77Yes75 = V.state(g('7-7')); o.seasonGot75 = !!B.E.season.got(S);
    setClear(['7-6']); o.champ76 = B.endingOf(S).k;
    /* 재기 back — 7I-2 만 하고 7I-3(2승) 미달: 7I-E 잠김 · clear 해도 comeback 아님 */
    S.v947.route = 'injury'; S.v947.route2 = 'back'; S.v947.endings = {};
    setClear(['7I-1', '7I-2']); o.backNo3 = B.endingOf(S).k; o.sIENo3 = V.state(g('7I-E'));
    setClear(['7I-1', '7I-2', '7I-E']); o.backEI = B.endingOf(S).k;
    setClear(['7I-1', '7I-2', '7I-3']); o.back3 = B.endingOf(S).k; o.sIEYes3 = V.state(g('7I-E'));
    /* 코치 — 7C-1 만으로는 27세여도 코치 엔딩 아님(quiet) · 7C-2 면 코치 */
    S.v947.route = 'coach'; S.v947.route2 = ''; S.v947.endings = {};
    setClear(['7C-1']); o.coach1 = B.endingOf(S).k; o.sCE1 = V.state(g('7C-E'));
    setClear(['7C-1', '7C-2']); o.coach2 = B.endingOf(S).k; o.sCE2 = V.state(g('7C-E'));
    setClear(['7C-3']); o.coach3 = B.endingOf(S).k; o.sCE3 = V.state(g('7C-E'));
    /* 결혼했으면 루트 미달 → 가족 */
    S.v947.route = 'champ'; S.married = true; setClear([]); o.married = B.endingOf(S).k;
    return o;
  });
  assert.equal(r.champ77, 'quiet', '7-7 카드 클리어만으로 season 이 되지 않는다');
  assert.equal(r.seasonGot77, false, '7-7 만으로 「링 위의 계절」 도감 달성 아님');
  assert.equal(r.champNone, 'quiet');
  assert.equal(r.s77No75, 'lock', '7-5/7-6 없으면 27세에도 7-7 카드 잠김');
  assert.equal(r.champ75, 'season'); assert.equal(r.s77Yes75, 'open'); assert.equal(r.seasonGot75, true);
  assert.equal(r.champ76, 'unbeaten');
  assert.equal(r.backNo3, 'quiet'); assert.equal(r.sIENo3, 'lock', '7I-3 없으면 27세에도 7I-E 잠김');
  assert.equal(r.backEI, 'quiet', '7I-E 클리어만으로 comeback 이 되지 않는다');
  assert.equal(r.back3, 'comeback'); assert.equal(r.sIEYes3, 'open');
  assert.equal(r.coach1, 'quiet', '7C-1 만으로는 코치 엔딩 아님');
  assert.equal(r.sCE1, 'lock');
  assert.equal(r.coach2, 'coach'); assert.equal(r.sCE2, 'open', '스물일곱 + 7C-2 → 코치 엔딩 카드 열림');
  assert.equal(r.coach3, 'coach'); assert.equal(r.sCE3, 'open');
  assert.equal(r.married, 'family');
  clean(g);
});

/* ---------------------------------------------------------------------- 5. 기존 세이브·저장 키 호환 */
test('v9.60-5 기존 v9.59 세이브 호환: pM·base 없는 세이브도 그대로 · S.v946 키 7개 유지 · localStorage 3키 · 불러온 뒤 첫 달에 한 칸만', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 60, sparCount: 40, wins: 50 });
  /* v9.59 모양 세이브 — S.v947 에 pM·base 없음 · 6-0·6-1·6-2·6-3 clear 완료 상태 */
  await p.evaluate(() => {
    S.v947 = { v: 1, route: 'champ', route2: '', why: '', nights: 0, lead: 0, cwins: 0, inj: 0, know: {}, mentor: {}, flags: {}, carry: {}, endings: {}, ending: '' };
    S.v946.clear['6-0'] = 1; S.v946.clear['6-1'] = 1; S.v946.clear['6-2'] = 1; S.v946.clear['6-3'] = 1;
    ['6-0','6-1','6-2','6-3'].forEach(id => { S.v946.paid[id] = 1; });
    S.months = 150; S.age = 20;
    save();
  });
  const keys = await p.evaluate(() => Object.keys(localStorage).sort());
  assert.deepEqual(keys, ['boxing-life.cards.v1', 'boxing-life.lives', 'boxing-life.save.v1'], '저장 키 그대로 3개');
  const r = await p.evaluate(() => {
    const V = V946, o = {};
    o.v946Keys = Object.keys(S.v946).sort().join(',');           /* 7개 그대로 */
    o.noPm = typeof S.v947.pM === 'undefined';
    o.stateBefore = ['6-4', '6-5'].map(id => id + ':' + V.state(V.stages.find(x => x.id === id)));
    /* base 가 없던 세이브 — 첫 평가에서 현재 스파링·승이 기준선이 된다 */
    o.base = V947B.baseOf(S);
    o.away = V947.cond.away6(S);
    /* 달이 바뀌어 sync — away6(6-4) 와 6-5 중 그 달엔 한 칸만 */
    S.months = 151; V.sync(false);
    o.cleared151 = Object.keys(S.v946.clear).filter(id => /^[67]/.test(id)).sort();
    o.pm151 = S.v947.pM;
    /* 같은 달에 한 번 더 sync 해도 6-5 는 아직 안 깬다 */
    V.sync(false);
    o.cleared151b = Object.keys(S.v946.clear).filter(id => /^[67]/.test(id)).sort();
    S.months = 152; V.sync(false);
    o.cleared152 = Object.keys(S.v946.clear).filter(id => /^[67]/.test(id)).sort();
    o.pm152 = S.v947.pM;
    save();
    return o;
  });
  assert.equal(r.v946Keys, 'clear,lost,mig,paid,pick,titles,v', 'S.v946 키 7개 유지(새 필드 없음)');
  assert.equal(r.noPm, true, '옛 세이브 pM 없음');
  assert.deepEqual(r.stateBefore, ['6-4:open', '6-5:lock'], '옛 세이브: 6-4 open (6-6 조건은 방어)');
  assert.deepEqual(r.base, { spar: 40, wins: 50 }, 'base 없으면 현재 값이 기준선');
  assert.equal(r.away, false, '델타 0 → 아직 away6 아님');
  assert.deepEqual(r.cleared151, ['6-0', '6-1', '6-2', '6-3'], '151개월: 6-4 조건 미달');
  /* 스파링·승을 채우면 다음 달 한 칸씩 */
  await p.evaluate(() => { S.sparCount += 5; S.wins += 10; S.months = 153; V946.sync(false); save(); });
  const r2 = await p.evaluate(() => {
    const V = V946, g = id => V.stages.find(x => x.id === id);
    const cl = () => Object.keys(S.v946.clear).filter(id => /^[67]/.test(id)).sort();
    const o = { a: cl(), pm: S.v947.pM, s65Same: V.state(g('6-5')) };
    S.months = 154; o.s65Next = V.state(g('6-5'));
    const ok = V.tap('6-5'); if (ok) { UI.chooseV5(0); } UI.closeSheet(); v7CloseAllScenes();
    V.sync(false); save(); o.ok = ok; o.c = cl();
    return o;
  });
  assert.deepEqual(r2.a, ['6-0', '6-1', '6-2', '6-3', '6-4'], '153개월: 6-4 한 칸');
  assert.equal(r2.pm, 153);
  assert.equal(r2.s65Same, 'lock', '같은 달 6-5 잠김');
  assert.equal(r2.s65Next, 'open', '다음 달 6-5 열림');
  assert.equal(r2.ok, true);
  assert.deepEqual(r2.c, ['6-0', '6-1', '6-2', '6-3', '6-4', '6-5'], '다음 달 6-5');
  clean(g);
});
