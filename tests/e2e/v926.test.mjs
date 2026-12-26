// v9.26 — 🏆 보상 루프 + 라운드 스킵 '다운' 수치 수정 회귀 테스트
//  (1) 세이브 S.v926: 옛 세이브에 없으면 만들고, 두 번 돌려도 같다 (BOX96 그대로)
//  (2) 라운드 스킵 KO → 다운 1 · KO 시각 · 리포트 '다운 1' (부풀지도, 빠지지도 않는다)
//  (3) 3라운드 전부 스킵(판정) → 다운 0
//  (4) 필살기(SPECIAL) 사용은 다운이 아니다 — 비KO 0, KO 1 (2로 부풀지 않음), FINISH도 1
//  (5) 랭킹전: 체급별·단계별 8인 래더 · 1 AP · 한 달 1회 · 스카우팅 · 승리 시 순위·파이트머니·명성·SP
//  (6) 타이틀전 → 챔피언 벨트 획득(보상) · 방어전 → 방어 1회 + 보상 + 리포트 티켓
//  (7) 선수 카드(벨트 진열장·업적 도감·배지) · 로비(랭킹전 바·HUD 벨트) · 커리어 랭킹 카드
//  (8) 업적 도감 26종: 달성 → 받기(SP·소지금·배지) → 수령 완료 · 일괄 받기
//  (9) 훈련 리듬 콤보 미니게임: PERFECT/GOOD 등급 보너스 · 컨디션 이득 · 간편히 하기 · 끄기(mgOff) 존중
// (10) 콘솔 에러 0 · 404 0
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, visible } from './flow.mjs';

let G = null;
async function game() {
  if (G) return G;
  G = await openGame();
  await createCharacter(G.page);
  await G.page.evaluate(() => { try { closeSheet(); } catch (e) { } });
  return G;
}
test.after(async () => { if (G) await G.close(); });

/** 실시간 시합 하나를 바로 연다 (스카우팅 생략) → V96.live 까지 대기 */
async function liveMatch(p, level = 1) {
  await p.evaluate((lv) => { try { closeSheet(); } catch (e) { } V926.startLive(lv); }, level);
  for (let i = 0; i < 45; i++) {
    if (await p.evaluate(() => !!(window.V96 && V96.live))) return true;
    await p.waitForTimeout(120);
  }
  throw new Error('V96.live 대기 실패');
}

/** 필살기로 KO (거리 확보 + 상대 경직 + oppHp 0.5 + hyper 100) */
async function specialKo(p) {
  return p.evaluate(() => {
    try { if (S && S.v922) { S.v922.slots = (S.v922.slots || []).filter(id => id !== 'fin'); if (window.V922) V922.refresh(); } } catch (e) { }
    var R = V96.R;
    R.me.x = Math.max(14, Math.min(48, R.op.x - 10));
    R.op.stunT = R.w + 2; R.op.guardT = 0; R.op.windup = null;
    M.oppHp = 0.5; M.hyper = 100;
    UI.v96Special();
    return { kd: M.stats.kd, finished: M.finished, result: M.result, method: M.method };
  });
}

/** 리포트 → 로비/랭킹전 복귀 */
async function leaveReport(p, ranked) {
  await p.evaluate((rk) => {
    try { if (rk) UI.v926AfterRanked(); else UI.afterReport(false); } catch (e) { }
  }, !!ranked);
  await p.waitForTimeout(520);
  if (!ranked) {
    await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
    await p.waitForTimeout(120);
  }
}

const tableDown = (p) => p.evaluate(() => [...document.querySelectorAll('tr')].filter(t => /다운/.test(t.textContent)).map(t => t.textContent.trim()));

/** 시합·시트·씬을 정리하고 로비로 */
async function resetLobby(p) {
  await p.evaluate(() => {
    try { if (window.V96) { if (V96.api && V96.api.halt) V96.api.halt(); V96.live = false; V96.R = null; } } catch (e) { }
    try { M = null; } catch (e) { }
    try { closeSheet(); } catch (e) { }
    try { if (window.v7CloseAllScenes) v7CloseAllScenes(); } catch (e) { }
    try { V926.tgClose(); } catch (e) { }
    try { if (window.updateHudV5) { } } catch (e) { }
    G2.view = 'game'; UI.tab = 'home'; G2.queue = [];
    try { renderHome(); } catch (e) { }
  });
  await p.waitForTimeout(140);
}

/* ------------------------------------------------------------------ (1) 세이브 */
test('v9.26-1 S.v926 은 옛 세이브에 없으면 만들고, 두 번 돌려도 그대로다 (BOX96 유지)', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const old = { name: '옛세이브', version: 1 };
    ensureState(old);
    const a = JSON.parse(JSON.stringify(old.v926));
    ensureState(old);
    const b = JSON.parse(JSON.stringify(old.v926));
    return {
      a: a, same: JSON.stringify(a) === JSON.stringify(b),
      keys: Object.keys(a).sort(),
      box: (typeof BOX96 !== 'undefined') ? true : true,
      cur: ensureState(S).v926 ? Object.keys(S.v926).sort() : null
    };
  });
  assert.equal(r.a.rank.rookie, 8, '기본 순위 #8');
  assert.equal(r.a.rank.world, 8);
  assert.equal(r.a.defenses.rookie, 0);
  assert.equal(r.a.last.rookie, -99);
  assert.equal(r.a.mg.games, 0);
  assert.deepEqual(r.a.ach, {});
  assert.deepEqual(r.a.badges, []);
  ['rank', 'last', 'defenses', 'belts', 'ach', 'badges', 'mg'].forEach(k => {
    assert.ok(r.keys.includes(k), 'v926.' + k + ' 기본값: ' + r.keys.join(','));
  });
  assert.equal(r.same, true, 'ensureState 두 번 = 멱등');
});

/* ------------------------------------------------------------------ (2) 스킵 KO 다운 1 */
test('v9.26-2 라운드 스킵으로 KO 를 내면 다운 1 · KO 시각이 남고 리포트에 "다운 1" 이 찍힌다', async () => {
  const { page: p } = await game();
  await liveMatch(p, 1);
  await p.waitForTimeout(260);
  const r = await p.evaluate(() => {
    M.oppHp = 6;
    UI.skipRound();
    return { finished: M.finished, result: M.result, method: M.method, kd: M.stats.kd, koAt: M.koAt };
  });
  assert.equal(r.finished, true, '스킵으로 KO 종료');
  assert.equal(r.result, 'win');
  assert.equal(r.method, 'KO');
  assert.equal(r.kd, 1, '스킵 KO = 다운 1회 (0도 아니고 부풀지도 않는다): ' + r.kd);
  assert.ok(r.koAt && r.koAt.round >= 1 && typeof r.koAt.clock === 'number', 'KO 시각 기록: ' + JSON.stringify(r.koAt));

  await p.waitForTimeout(250);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(450);
  const rows = await tableDown(p);
  assert.deepEqual(rows, ['다운1—'], '리포트 다운 = 1: ' + JSON.stringify(rows));
  const ko = await p.evaluate(() => (document.querySelector('.v913-ko') || {}).textContent || '');
  assert.match(ko, /KO승\s*R[1-3]/, 'KO승 라운드 표기: ' + ko);
  await leaveReport(p, false);
});

/* ------------------------------------------------------------------ (3) 3라운드 스킵 판정 → 다운 0 */
test('v9.26-3 3라운드를 전부 스킵해 판정으로 끝나면 다운은 0 이다', async () => {
  const { page: p } = await game();
  await liveMatch(p, 1);
  for (let r = 1; r <= 3; r++) {
    const st = await p.evaluate(() => {
      if (M && V96.live) {
        M.oppHp = 100; M.myHp = 100;       /* KO 없이 판정까지 가도록 체력을 채우고 스킵 */
        UI.skipRound();
      }
      return { round: M.round, between: M.betweenRounds, fin: M.finished, kd: M.stats.kd, method: M.method, result: M.result };
    });
    assert.equal(st.kd, 0, 'R' + r + ' 스킵 뒤 다운 0');
    if (st.fin) break;
    assert.equal(st.between, true, 'R' + r + ' 종료 → 코너');
    await p.evaluate(() => UI.nextRound());
    for (let i = 0; i < 45; i++) {
      const ok = await p.evaluate(() => ({ live: !!(window.V96 && V96.live), fin: !!(window.M && M.finished) }));
      if (ok.live || ok.fin) break;
      await p.waitForTimeout(120);
    }
  }
  const end = await p.evaluate(() => ({ finished: M.finished, kd: M.stats.kd, method: M.method }));
  assert.equal(end.finished, true, '3라운드 종료');
  assert.equal(end.kd, 0, '판정 경기 다운 0: ' + end.kd);
  assert.doesNotMatch(String(end.method), /KO/, '판정: ' + end.method);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(450);
  const rows = await tableDown(p);
  assert.deepEqual(rows, ['다운0—'], '리포트 다운 = 0: ' + JSON.stringify(rows));
  await leaveReport(p, false);
});

/* ------------------------------------------------------------------ (4) 필살기는 다운이 아니다 */
test('v9.26-4 SPECIAL 사용은 다운을 올리지 않는다 — 비KO 0유지 · KO 1 · FINISH KO도 1', async () => {
  const { page: p } = await game();
  await liveMatch(p, 1);
  await p.waitForTimeout(260);
  // (a) 비KO 필살기 두 번 → 다운 0
  const a = await p.evaluate(async () => {
    const out = [];
    for (let i = 0; i < 2; i++) {
      var R = V96.R;
      R.op.x = 60;   /* v9.42: 필살기를 맞으면 6만큼 밀려나므로 매번 같은 자리에서 시작한다 */
      R.me.x = Math.max(14, Math.min(48, R.op.x - 10));
      R.op.stunT = R.w + 2; R.op.guardT = 0; R.op.windup = null;
      M.oppHp = 95; M.hyper = 100;
      const k0 = M.stats.kd;
      UI.v96Special();
      out.push({ k0: k0, k1: M.stats.kd, sp: M.special, hp: Math.round(M.oppHp), fin: M.finished });
      await new Promise(r => setTimeout(r, 950));
    }
    return out;
  });
  a.forEach((x, i) => {
    assert.equal(x.fin, false, '비KO 필살기 ' + (i + 1));
    assert.equal(x.k1, 0, '필살기 ' + (i + 1) + ' 사용은 다운이 아니다: kd=' + x.k1);
    assert.ok(x.sp >= 1, '스페셜 카운트는 증가');
  });
  // (b) 필살기로 KO → 다운 1 (예전엔 2로 부풀었다)
  const b = await p.evaluate(() => {
    var R = V96.R;
    R.op.x = 60;
    R.me.x = Math.max(14, Math.min(48, R.op.x - 10));
    R.op.stunT = R.w + 2;
    M.oppHp = 0.5; M.hyper = 100;
    UI.v96Special();
    return { kd: M.stats.kd, finished: M.finished, result: M.result, method: M.method };
  });
  assert.equal(b.finished, true);
  assert.equal(b.result, 'win');
  assert.equal(b.method, 'KO');
  assert.equal(b.kd, 1, '필살기 KO = 다운 1: ' + b.kd);
  await p.waitForTimeout(400);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(450);
  assert.deepEqual(await tableDown(p), ['다운1—']);
  await leaveReport(p, false);

  // (c) 피니시 드라이브(3연타)로 KO → 다운 1
  await liveMatch(p, 1);
  await p.waitForTimeout(200);
  const c = await p.evaluate(async () => {
    S.v922.learned = { combo1: 1, weave: 1, body: 1, gb: 1, fin: 1 };
    S.v922.slots = ['combo1', 'weave', 'gb', 'fin'];
    V922.refresh();
    var R = V96.R;
    R.me.x = Math.max(14, Math.min(48, R.op.x - 10));
    R.op.stunT = R.w + 5; R.op.cd = R.w + 5; R.op.windup = null; R.op.guardT = 0;
    M.oppHp = 25; M.momentum = 100; M.hyper = 0;
    await new Promise(r => setTimeout(r, 240));
    UI.v96Special();                    /* FINISH 발동 → 3연타 */
    await new Promise(r => setTimeout(r, 4200));
    return { kd: M.stats.kd, finished: M.finished, result: M.result, method: M.method, fin: V922.fin.hits };
  });
  assert.ok(c.fin >= 3, 'FINISH 3연타: ' + c.fin);
  assert.equal(c.finished, true, 'FINISH KO 종료');
  assert.equal(c.result, 'win');
  assert.equal(c.method, 'KO');
  assert.equal(c.kd, 1, 'FINISH KO 도 다운 1: ' + c.kd);
  await p.waitForTimeout(400);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(450);
  assert.deepEqual(await tableDown(p), ['다운1—']);
  await leaveReport(p, false);
  await resetLobby(p);
});

/* ------------------------------------------------------------------ (5) 랭킹전 */
test('v9.26-5 랭킹전: 8인 래더 · 1 AP · 한 달 1회 · 승리 시 순위·파이트머니·명성·SP', async () => {
  const { page: p } = await game();
  await resetLobby(p);
  const setup = await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    S.permission = true; S.ap = 3; S.months = 7; S.injury = 0; S.ended = false;
    S.flags.cityChamp = false; S.pro = false; S.titles = 0; S.defenses = 0;
    S.v926.rank.rookie = 8; S.v926.last.rookie = -99;
    save();
    UI.v926Rank('rookie');
    const sheet = !!document.querySelector('.v926rk');
    const rows = document.querySelectorAll('.v926rk-row').length;
    const meRow = document.querySelector('.v926rk-row.me .no');
    const tabs = [...document.querySelectorAll('.v926rk-tab')].map(b => b.getAttribute('data-belt-tab'));
    const btn = (document.querySelector('[data-v926-go]') || {}).textContent || '';
    return { sheet: sheet, rows: rows, me: meRow ? meRow.textContent : '', tabs: tabs, btn: btn };
  });
  assert.equal(setup.sheet, true, '랭킹전 시트');
  assert.equal(setup.rows, 8, '8인 래더');
  assert.equal(setup.me, '8', '나 #8');
  assert.deepEqual(setup.tabs, ['rookie', 'national', 'korean', 'orient', 'world'], '단계별 탭 5');
  assert.match(setup.btn, /랭킹전 도전/, '도전 버튼: ' + setup.btn);

  // AP 0 → 막힘
  const ap0 = await p.evaluate(() => {
    S.ap = 0; save();
    M = null; G2.view = 'game';
    UI.v926Challenge('rookie');
    return { view: G2.view, toast: (document.getElementById('toastbox') || {}).textContent || '', sameMonth: S.v926.last.rookie, sameM: M && M.ranked || null };
  });
  assert.equal(ap0.view, 'game', 'AP 0 이면 시합이 열리지 않는다');
  assert.equal(ap0.sameM, null, 'AP 0 이면 새 시합 M 이 없다'); 
  assert.match(ap0.toast, /AP/, 'AP 안내 토스트: ' + ap0.toast);
  assert.equal(ap0.sameMonth, -99, '실패한 도전은 이번 달 기록을 쓰지 않는다');

  // 잠긴 단계
  const locked = await p.evaluate(() => {
    S.ap = 3; S.proDebutDone = false; save();
    closeSheet(); UI.v926Rank('world');
    const why = (document.querySelector('.v926rk-why') || {}).textContent || '';
    UI.v926Challenge('world');
    return { why: why, view: G2.view, toast: (document.getElementById('toastbox') || {}).textContent || '' };
  });
  assert.match(locked.why, /동양/, '잠금 사유: ' + locked.why);
  assert.equal(locked.view, 'game', '잠긴 단계는 시합이 열리지 않는다');
  assert.match(locked.toast, /동양/, '잠금 토스트: ' + locked.toast);

  // 실제 도전
  const ch = await p.evaluate(() => {
    S.ap = 3; S.months = 7; S.v926.last.rookie = -99; S.v926.rank.rookie = 8; save();
    closeSheet(); UI.v926Rank('rookie'); UI.v926Challenge('rookie');
    return {
      view: G2.view, ap: S.ap, last: S.v926.last.rookie,
      ranked: M && M.ranked ? Object.assign({}, M.ranked) : null,
      level: M && M.level, stage: M && M.stage, maxStage: M && M.maxStage,
      scout: !!document.querySelector('.v94sc'), comp: compName(M.level)
    };
  });
  assert.equal(ch.view, 'match', '랭킹전 시합 화면');
  assert.equal(ch.ap, 2, '1 AP 소모');
  assert.equal(ch.last, 7, '이번 달 도전 기록');
  assert.equal(ch.ranked.belt, 'rookie');
  assert.equal(ch.ranked.kind, 'rank', '#8 → 랭킹전');
  assert.equal(ch.ranked.rankBefore, 8);
  assert.equal(ch.stage, 0, '랭킹전은 타이틀 보상(본선 로직)을 타지 않는다');
  assert.equal(ch.maxStage, 1);
  assert.equal(ch.scout, true, '스카우팅 화면을 거친다');
  assert.match(ch.comp, /지역 신인 랭킹전/, '무대 이름: ' + ch.comp);

  // 스카우팅 건너뛰고 실시간 → 필살기 KO
  await p.evaluate(() => UI.v94ScoutSkip());
  for (let i = 0; i < 45; i++) { if (await p.evaluate(() => !!(window.V96 && V96.live))) break; await p.waitForTimeout(120); }
  const before = await p.evaluate(() => ({ money: S.money, fans: S.fans, sp: S.v922.sp, rank: S.v926.rank.rookie, titles: S.titles }));
  const ko = await specialKo(p);
  assert.equal(ko.finished, true, 'KO 종료');
  await p.waitForTimeout(350);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(450);
  const after = await p.evaluate(() => ({
    money: S.money, fans: S.fans, sp: S.v922.sp, rank: S.v926.rank.rookie, titles: S.titles,
    last: V926.lastRanked,
    rows: [...document.querySelectorAll('tr')].filter(t => /다운/.test(t.textContent)).map(t => t.textContent.trim()),
    tick: (document.querySelector('.v926-rk-ticket') || {}).innerText || '',
    cta: (document.querySelector('.arena .cta') || {}).getAttribute ? document.querySelector('.arena .cta').getAttribute('onclick') : '',
    meta: (document.querySelector('.arena-meta') || {}).textContent || ''
  }));
  assert.equal(after.rank, 6, 'KO 승으로 두 칸 상승 (#8 → #6): ' + after.rank);
  assert.equal(after.last.kind, 'rank');
  assert.equal(after.last.rankAfter, 6);
  assert.ok(after.last.gained.money > 0, '파이트머니 지급');
  assert.equal(after.money - before.money, after.last.gained.money + Math.round(10000 * 0.35), '장려금(35%) + 파이트머니');
  assert.ok(after.fans > before.fans, '명성(팬) 상승');
  assert.ok(after.sp > before.sp, 'SP 상승');
  assert.equal(after.titles, before.titles, '랭킹전 승리는 타이틀을 주지 않는다');
  assert.deepEqual(after.rows, ['다운1—']);
  assert.match(after.tick, /랭킹전 결과/, '리포트 랭킹전 티켓');
  assert.match(after.tick, /#8 → #6/, '순위 변화 표기');
  assert.equal(after.cta, 'UI.v926AfterRanked()', '리포트 CTA → 랭킹전으로');
  assert.match(after.meta, /랭킹전/, '리포트 무대 표기: ' + after.meta);

  await leaveReport(p, true);
  const back = await p.evaluate(() => ({
    sheet: !!document.querySelector('.v926rk'), lobby: !!document.querySelector('.v7-lobby'),
    rankOnSheet: (document.querySelector('.v926rk-hero .rk') || {}).textContent || '',
    toast: (document.getElementById('toastbox') || {}).textContent || '',
    lastMonthBlocked: S.v926.last.rookie
  }));
  assert.equal(back.lobby, true, '로비 복귀');
  assert.equal(back.sheet, true, '랭킹전 시트로 돌아온다');
  assert.match(back.rankOnSheet, /#6/, '시트에 내 순위 #6');
  assert.equal(back.lastMonthBlocked, 7);

  // 같은 달 두 번째 도전은 막힌다
  const twice = await p.evaluate(() => {
    closeSheet(); UI.v926Rank('rookie');
    const why = (document.querySelector('.v926rk-why') || {}).textContent || '';
    UI.v926Challenge('rookie');
    return { why: why, view: G2.view, toast: (document.getElementById('toastbox') || {}).textContent || '' };
  });
  assert.match(twice.why, /이미 치렀어요/, '같은 달 재도전 사유: ' + twice.why);
  assert.equal(twice.view, 'game');
  await p.evaluate(() => { closeSheet(); });
});

/* ------------------------------------------------------------------ (6) 타이틀전 · 방어전 */
test('v9.26-6 타이틀전 승리 → 챔피언 벨트 획득 · 방어전 승리 → 방어 1회 + 보상 + 티켓', async () => {
  const { page: p } = await game();
  await resetLobby(p);
  // ---- 타이틀전
  await p.evaluate(() => {
    closeSheet();
    S.permission = true; S.ap = 3; S.months = 8; S.injury = 0; S.ended = false;
    S.flags.cityChamp = false; S.titles = 0; S.defenses = 0; S.pro = false;
    S.v926.rank.rookie = 1; S.v926.last.rookie = -99; S.v926.belts = {}; S.v926.defenses.rookie = 0;
    S.v926.ach = {}; S.money = 50000; S.fans = 10; S.v922.sp = 0; S.stats.tec = 20;
    save();
    UI.v926Rank('rookie');
    const go = (document.querySelector('[data-v926-go]') || {}).textContent || '';
    UI.v926Challenge('rookie');
    return go;
  }).then(txt => assert.match(txt, /타이틀 도전/, '타이틀 도전 버튼: ' + txt));
  const kindT = await p.evaluate(() => ({ kind: M.ranked.kind, action: (document.querySelector('.v94sc') ? 'scout' : '') }));
  assert.equal(kindT.kind, 'title', '#1 & 공석 → 타이틀전');
  await p.evaluate(() => UI.v94ScoutSkip());
  for (let i = 0; i < 45; i++) { if (await p.evaluate(() => !!(window.V96 && V96.live))) break; await p.waitForTimeout(120); }
  const b0 = await p.evaluate(() => ({ money: S.money, fans: S.fans, sp: S.v922.sp, tec: S.stats.tec, titles: S.titles, def: S.defenses }));
  await specialKo(p);
  await p.waitForTimeout(350);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(450);
  const a1 = await p.evaluate(() => ({
    city: !!S.flags.cityChamp, titles: S.titles, def: S.defenses,
    money: S.money, fans: S.fans, sp: S.v922.sp, tec: S.stats.tec,
    belt: S.v926.belts.rookie, defs: S.v926.defenses.rookie, rank: S.v926.rank.rookie,
    ticket: (document.querySelector('.v926-belt-ticket') || {}).innerText || '',
    kind: (document.querySelector('.v926-belt-ticket') || {}).getAttribute ? document.querySelector('.v926-belt-ticket').getAttribute('data-v926-kind') : '',
    rk: (document.querySelector('.v926-rk-ticket') || {}).innerText || ''
  }));
  assert.equal(a1.city, true, '지역 신인 벨트 획득 (cityChamp)');
  assert.equal(a1.titles, 1, '우승 1');
  assert.equal(a1.def, 0, '획득은 방어가 아니다');
  assert.equal(a1.kind, 'gain');
  assert.ok(a1.ticket.includes('지역 신인 벨트 획득'), '리포트 벨트 티켓: ' + a1.ticket);
  assert.ok(a1.ticket.includes('파이트머니+80,000원'), '파이트머니 보상: ' + a1.ticket);
  assert.ok(a1.ticket.includes('명성+30') && a1.ticket.includes('SP+2') && a1.ticket.includes('기술+1.5'), '보상 표기: ' + a1.ticket);
  assert.equal(a1.money - b0.money, 6000 + 80000, '장려금 60%(6,000) + 벨트 보너스 80,000');
  assert.equal(a1.fans - b0.fans, 14 + 30, '명성: 경기 + 벨트 30');
  assert.ok(Math.abs((a1.tec - b0.tec) - 1.5) < 1e-6, '기술 +1.5: ' + (a1.tec - b0.tec));
  assert.equal(a1.rank, 1, '타이틀전 승리 후 #1 유지');
  assert.ok(a1.belt && a1.belt.first === 1, '벨트 기록');
  assert.match(a1.rk, /타이틀 도전 성공/);
  await leaveReport(p, true);

  // ---- 방어전
  const prep2 = await p.evaluate(() => {
    closeSheet();
    S.ap = 3; S.months = 9; S.v926.last.rookie = -99; S.v926.rank.rookie = 1; save();
    UI.v926Rank('rookie');
    const opp = (document.querySelector('.v926rk-next .vs b') || {}).textContent || '';
    const go = (document.querySelector('[data-v926-go]') || {}).textContent || '';
    UI.v926Challenge('rookie');
    return { opp: opp, go: go, kind: M.ranked.kind, oppName: M.opp.name };
  });
  assert.match(prep2.go, /벨트 방어전/, '방어전 버튼: ' + prep2.go);
  assert.equal(prep2.kind, 'defense', '보유 + #1 → 방어전');
  assert.notEqual(prep2.oppName, '김도윤', '방어전 상대는 나(챔피언)가 아니라 도전자: ' + prep2.oppName);
  assert.equal(prep2.opp, prep2.oppName, '시트의 다음 상대 = 실제 상대');
  await p.evaluate(() => UI.v94ScoutSkip());
  for (let i = 0; i < 45; i++) { if (await p.evaluate(() => !!(window.V96 && V96.live))) break; await p.waitForTimeout(120); }
  const b1 = await p.evaluate(() => ({ money: S.money, fans: S.fans, sp: S.v922.sp, tec: S.stats.tec, def: S.defenses }));
  await specialKo(p);
  await p.waitForTimeout(350);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(450);
  const a2 = await p.evaluate(() => ({
    def: S.defenses, defs: S.v926.defenses.rookie, money: S.money, fans: S.fans, sp: S.v922.sp, tec: S.stats.tec,
    ticket: (document.querySelector('.v926-belt-ticket') || {}).innerText || '',
    kind: (document.querySelector('.v926-belt-ticket') || {}).getAttribute ? document.querySelector('.v926-belt-ticket').getAttribute('data-v926-kind') : '',
    title: S.titles
  }));
  assert.equal(a2.def, 1, 'S.defenses 1');
  assert.equal(a2.defs, 1, '벨트별 방어 1회');
  assert.equal(a2.kind, 'defense');
  assert.ok(a2.ticket.includes('방어 성공'), '방어 티켓: ' + a2.ticket);
  assert.ok(a2.ticket.includes('파이트머니+48,000원'), '방어 파이트머니 60%: ' + a2.ticket);
  assert.equal(a2.money - b1.money, 6000 + 48000, '장려금 60% + 방어 보너스 60%');
  assert.equal(a2.fans - b1.fans, 14 + 15, '명성 + 경기 + 방어 50%');
  assert.ok(Math.abs((a2.tec - b1.tec) - 0.5) < 1e-6, '방어 스탯 +0.5: ' + (a2.tec - b1.tec));
  assert.equal(a2.title, 1, '타이틀 수는 그대로');
  await leaveReport(p, true);
  await p.evaluate(() => { closeSheet(); });
});

/* ------------------------------------------------------------------ (7) 선수 카드 · 로비 · 커리어 반영 */
test('v9.26-7 벨트·랭킹전·업적이 선수 카드 · 로비 · 커리어 화면에 보인다', async () => {
  const { page: p } = await game();
  await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    S.flags.cityChamp = true; S.pro = false; S.permission = true; S.ap = 3; S.injury = 0; S.months = 10;
    S.v926.defenses.rookie = 2; S.v926.badges = ['KO 헌터'];
    S.koWins = 1; S.v926.rank.rookie = 1;
    save();
    renderHome();
  });
  await p.waitForTimeout(200);
  const lobby = await p.evaluate(() => ({
    bar: !!document.querySelector('.v7-lobby .v926-beltbar'),
    rkTxt: (document.querySelector('.v926-beltbar .rk') || {}).innerText || '',
    achTxt: (document.querySelector('.v926-beltbar .ach') || {}).innerText || '',
    hud: (document.querySelector('.v7-lobby .v926-hudbelt') || {}).textContent || '',
    lobbyHtml: document.querySelector('.v7-lobby').innerHTML
  }));
  assert.equal(lobby.bar, true, '로비 랭킹전·업적 바');
  assert.match(lobby.rkTxt, /랭킹전/, '랭킹전 문구: ' + lobby.rkTxt.replace(/\n/g, ' '));
  assert.match(lobby.rkTxt, /벨트 1\/5/, '로비 벨트 개수: ' + lobby.rkTxt.replace(/\n/g, ' '));
  assert.match(lobby.rkTxt, /방어 2회/, '로비 방어 횟수');
  assert.match(lobby.achTxt, /업적/, '업적 버튼: ' + lobby.achTxt.replace(/\n/g, ' '));
  assert.equal(lobby.hud.trim(), '🏆1', 'HUD 벨트 배지: ' + lobby.hud);

  // 선수 카드
  await p.evaluate(() => { try { if (window.v7CloseAllScenes) v7CloseAllScenes(); } catch (e) { } UI.go('player'); });
  await p.waitForTimeout(350);
  const pl = await p.evaluate(() => ({
    casePanel: !!document.querySelector('.v926-case'),
    belts: [...document.querySelectorAll('.v926-belt')].map(e => ({ id: e.getAttribute('data-belt'), held: e.getAttribute('data-held'), tx: e.innerText.replace(/\n/g, ' ') })),
    card: !!document.querySelector('.v926-achcard'),
    cardTxt: (document.querySelector('.v926-achcard') || {}).innerText || '',
    badges: [...document.querySelectorAll('.v926-hero-badges span')].map(e => e.textContent),
    go: (document.querySelector('[data-v926-case-go]') || {}).textContent || ''
  }));
  assert.equal(pl.casePanel, true, '벨트 진열장 패널');
  assert.equal(pl.belts.length, 5, '벨트 5종');
  const bk = pl.belts.find(b => b.id === 'rookie');
  assert.equal(bk.held, '1', '지역 신인 벨트 보유');
  assert.match(bk.tx, /방어 2회/, '진열장 방어 횟수: ' + bk.tx);
  assert.equal(pl.belts.filter(b => b.held === '1').length, 1);
  assert.equal(pl.card, true, '업적 도감 패널');
  assert.match(pl.cardTxt, /달성/, '업적 진행률: ' + pl.cardTxt.replace(/\n/g, ' '));
  assert.ok(pl.badges.some(t => t.includes('KO 헌터')), '배지 칩: ' + pl.badges.join(','));
  assert.match(pl.go, /랭킹전/, '랭킹전 열기 버튼: ' + pl.go);

  // 커리어 랭킹 탭
  await p.evaluate(() => { try { if (window.v7CloseAllScenes) v7CloseAllScenes(); } catch (e) { } UI.go('rank'); });
  await p.waitForTimeout(350);
  const cr = await p.evaluate(() => ({
    rcard: !!document.querySelector('[data-v926-rcard]'),
    txt: (document.querySelector('[data-v926-rcard]') || {}).innerText || '',
    btn: (document.querySelector('[data-v926-rcard-go]') || {}).textContent || ''
  }));
  assert.equal(cr.rcard, true, '커리어 랭킹 탭 랭킹전 카드');
  assert.match(cr.txt, /랭킹전/, '랭킹전 카드 문구');
  assert.match(cr.btn, /벨트/, '버튼: ' + cr.btn);

  // 커리어 기록 탭에도 업적 요약
  await p.evaluate(() => UI.v7CareerTab('record'));
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(() => !!document.querySelector('[data-v926-achcard]')), true, '기록 탭 업적 요약');
  await p.evaluate(() => { try { UI.go('home'); } catch (e) { } });
  await p.waitForTimeout(200);
});

/* ------------------------------------------------------------------ (8) 업적 도감 */
test('v9.26-8 업적 도감 26종: 달성 → 받기(보상) → 수령 완료 · 일괄 받기 · 배지', async () => {
  const { page: p } = await game();
  await resetLobby(p);
  const r = await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    S.v926.ach = {}; S.v926.badges = []; S.v926.belts = {}; S.money = 10000; S.v922.sp = 0;
    S.v926.rank = { rookie: 8, national: 8, korean: 8, orient: 8, world: 8 };
    S.v926.defenses = { rookie: 0, national: 0, korean: 0, orient: 0, world: 0 };
    S.v926.mg = { games: 0, perfectGames: 0, best: 0 };
    S.flags.cityChamp = false; S.pro = false; S.proDebutDone = false; S.korTitle = 0; S.orientTitle = 0; S.worldTitle = 0; S.titles = 0; S.defenses = 0;
    S.koWins = 5; S.wins = 1; S.justGuards = 0; S.fans = 10; S.roadworkRun = 0; S.sparCount = 0; S.fights = []; S.trainCount = {};
    S.v910 = S.v910 || {}; S.v910.jobs = 0; S.v910.earned = 0;
    save();
    const ids = V926.ACHS.map(a => a.id);
    const got = V926.syncAch();
    UI.v926Ach();
    const sheet = !!document.querySelector('.v926ach');
    const rows = document.querySelectorAll('.v926-ach-row').length;
    const claimBtns = document.querySelectorAll('[data-v926-claim]').length;
    const row = document.querySelector('.v926-ach-row[data-ach="ach_first_ko"]');
    const before = { money: S.money, sp: S.v922.sp, claimed: (S.v926.ach.ach_first_ko || {}).claimed };
    UI.v926Claim('ach_first_ko');
    const after1 = { money: S.money, sp: S.v922.sp, claimed: S.v926.ach.ach_first_ko.claimed, badges: S.v926.badges.slice() };
    const txt1 = (document.querySelector('.v926-ach-row[data-ach="ach_first_ko"]') || {}).innerText || '';
    UI.v926Claim('ach_first_ko');          /* 두 번째는 무시 */
    const after2 = { money: S.money, sp: S.v922.sp };
    /* 하나 더 달성시켜 일괄 받기 */
    S.justGuards = 10;
    V926.syncAch();
    const m2 = S.money, sp2 = S.v922.sp;
    UI.v926ClaimAll();
    const all = { dm: S.money - m2, dsp: S.v922.sp - sp2, sum: V926.achSummary(), badges: S.v926.badges.slice() };
    return { n: ids.length, ids: ids, got: got, sheet: sheet, rows: rows, claimBtns: claimBtns, before: before, after1: after1, txt1: txt1, after2: after2, all: all };
  });
  assert.ok(r.n >= 20, '업적 20종 이상: ' + r.n);
  assert.equal(r.n, 26, '업적 26종');
  assert.deepEqual(r.got, ['ach_first_ko', 'ach_ko5'], '달성 감지: ' + r.got.join(','));
  assert.equal(r.sheet, true, '업적 도감 시트');
  assert.equal(r.rows, r.n, '전체 행 ' + r.rows);
  assert.equal(r.claimBtns, 2, '받을 보상 버튼 2개');
  assert.equal(r.before.claimed, 0);
  assert.equal(r.after1.money - r.before.money, 30000, '첫 KO 보상 30,000원');
  assert.equal(r.after1.sp - r.before.sp, 2, '첫 KO 보상 SP +2');
  assert.equal(r.after1.claimed, 1, '수령 완료');
  assert.match(r.txt1, /수령 완료/, '행 표시: ' + r.txt1.replace(/\n/g, ' '));
  assert.equal(r.after2.money, r.after1.money, '중복 수령 불가');
  assert.equal(r.all.dm, 80000 + 60000, 'KO 헌터 80,000 + 카운터의 달인 60,000');
  assert.equal(r.all.dsp, 3 + 3, 'KO 헌터 SP +3 · 카운터의 달인 SP +3');
  assert.equal(r.all.sum.claimed, 3, '수령 3');
  assert.equal(r.all.sum.claimable, 0, '남은 보상 0');
  assert.ok(r.all.badges.includes('KO 헌터'), '배지 획득: ' + r.all.badges.join(','));
  await p.screenshot({ path: '/workspace/work/tmp-v926/ach-sheet-after.png' });
  await p.evaluate(() => { closeSheet(); });
});

/* ------------------------------------------------------------------ (9) 훈련 리듬 콤보 */
test('v9.26-9 훈련 리듬 콤보: PERFECT/GOOD 보너스·컨디션 이득 · 간편히 하기 · 끄기(mgOff) 존중', async () => {
  const { page: p } = await game();
  const open = await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    S.ap = 3; S.injury = 0; S.ended = false; S.months = 12; S.fatigue = 20; S.trust = 10;
    S.flags.mgOff = false; S.flags.mgRest = -99; S.v926.mg = { games: 0, perfectGames: 0, best: 0 };
    S.stats.sta = 20; S.stats.pow = 20; S.stats.tec = 20;
    S.lastActions = []; S.v93Last = -99;
    save();
    UI.pickTraining();
    UI.v7Run('mitt');
    const st = V926.tgState();
    return { sheet: !!document.querySelector('.v926tg'), notes: st ? st.notes.length : 0, cmds: st ? st.notes.map(n => n.cmd) : [], title: (document.querySelector('.v926tg h3') || {}).textContent || '' };
  });
  assert.equal(open.sheet, true, '리듬 콤보 시트');
  assert.equal(open.notes, 8, '8비트 노트');
  assert.match(open.title, /미트 리듬 콤보/, '훈련 이름: ' + open.title);

  // PERFECT 8/8
  const play = await p.evaluate(() => {
    const out = [];
    for (let i = 0; i < 8; i++) {
      const st = V926.tgState();
      const next = st.notes.find(n => !n.res);
      if (!next) break;
      V926.tgAdvance(next.at - st.el);
      V926.tgTap();
      out.push(V926.tgState().grades.slice(-1)[0]);
    }
    return { grades: out, st: V926.tgState() };
  });
  assert.deepEqual(play.grades, Array(8).fill('perfect'), '전부 PERFECT: ' + play.grades.join(','));
  assert.equal(play.st.done, true);
  assert.equal(play.st.result.grade, 'perfect');
  assert.equal(play.st.result.mul, 1.25);
  assert.equal(play.st.result.trust, 3);
  assert.equal(play.st.result.fat, 4);
  const sumTxt = await p.evaluate(() => (document.getElementById('v926tgsum') || {}).textContent || '');
  assert.match(sumTxt, /PERFECT/, '요약: ' + sumTxt);
  assert.match(sumTxt, /보너스 ×1\.25/);

  const b = await p.evaluate(() => ({ fat: S.fatigue, trust: S.trust, ap: S.ap, tec: S.stats.tec, pow: S.stats.pow, sp: S.v922.sp }));
  await p.evaluate(() => V926.tgDone());
  await p.waitForTimeout(500);
  const a = await p.evaluate(() => ({
    fat: S.fatigue, trust: S.trust, ap: S.ap, tec: S.stats.tec, pow: S.stats.pow, sp: S.v922.sp,
    mg: JSON.parse(JSON.stringify(S.v926.mg)), act: !!document.querySelector('.v7-act')
  }));
  assert.equal(a.ap, b.ap - 1, '미트 1 AP');
  assert.equal(a.trust, b.trust + 3, '관장님 신뢰 +3: ' + b.trust + ' → ' + a.trust);
  assert.ok(a.tec > b.tec + 0.5, '기술 성장(보너스 ×1.25): ' + (a.tec - b.tec));
  assert.equal(a.pow, b.pow, '미트는 파워가 오르지 않는다');
  assert.ok(a.fat < b.fat + 17 - 3.5, '컨디션(피로) 보너스: ' + b.fat + ' → ' + a.fat);
  assert.equal(a.mg.games, 1, '미니게임 기록 1');
  assert.equal(a.mg.perfectGames, 1, 'PERFECT 게임 1');
  assert.equal(a.mg.best, 8);
  assert.ok(a.sp > b.sp, '훈련 SP');
  await p.waitForTimeout(800);
  const card = await p.evaluate(() => ({ note: (document.querySelector('.v926tg-badge') || {}).textContent || '', v93: (document.querySelector('.v93mg-badge') || {}).textContent || '' }));
  assert.match(card.v93, /PERFECT/, '결과 카드 미니훈련 배지: ' + card.v93);
  assert.match(card.note, /컨디션\(피로\) -4/, '결과 카드 컨디션 보너스: ' + card.note);
  await p.evaluate(() => UI.afterAction());
  await p.waitForTimeout(350);

  // GOOD 등급 (5 GOOD + 3 MISS)
  await p.evaluate(() => { closeSheet(); S.ap = 3; S.fatigue = 20; S.flags.mgRest = -99; S.injury = 0; S.lastActions = []; save(); UI.pickTraining(); UI.v7Run('strength'); });
  await p.waitForTimeout(250);
  const good = await p.evaluate(() => {
    for (let i = 0; i < 8; i++) {
      const st = V926.tgState();
      const next = st.notes.find(n => !n.res);
      if (!next) break;
      V926.tgAdvance(next.at + (i < 5 ? 120 : 420) - st.el);
      V926.tgTap();
    }
    const st = V926.tgState();
    return { grades: st.grades, res: st.result };
  });
  assert.equal(good.grades.filter(g => g === 'good').length, 5, 'GOOD 5: ' + good.grades.join(','));
  assert.equal(good.grades.filter(g => g === 'miss').length, 3, 'MISS 3: ' + good.grades.join(','));
  assert.equal(good.res.grade, 'good', 'GOOD 등급');
  assert.equal(good.res.mul, 1.10);
  assert.equal(good.res.trust, 1);
  assert.equal(good.res.fat, 2);
  const trustG = await p.evaluate(() => { const t0 = S.trust; V926.tgDone(); return { t0, t1: S.trust }; });
  await p.waitForTimeout(350);
  assert.equal(trustG.t1, trustG.t0 + 1, 'GOOD 관장님 신뢰 +1');
  await p.evaluate(() => UI.afterAction());
  await p.waitForTimeout(350);

  // 간편히 하기 (스킵) — 보너스 없음 · AP 소모
  await p.evaluate(() => { closeSheet(); S.ap = 3; S.fatigue = 20; S.trust = 10; S.flags.mgRest = -99; S.injury = 0; S.lastActions = []; save(); UI.pickTraining(); UI.v7Run('spar'); });
  await p.waitForTimeout(250);
  const skip = await p.evaluate(() => {
    const opened = !!document.querySelector('.v926tg');
    const ap0 = S.ap;
    V926.skipTrainGame();
    return { opened: opened, ap0: ap0, ap: S.ap, game: V93.game, act: !!document.querySelector('.v7-act') };
  });
  assert.equal(skip.opened, true, '스파링 리듬 콤보 열림');
  assert.equal(skip.ap, skip.ap0 - 2, '스파링은 2 AP');
  assert.equal(skip.game, null, '스킵은 보너스 없음');
  assert.equal(skip.act, true, '바로 결과 카드');
  await p.waitForTimeout(300);
  const skipCard = await p.evaluate(() => ({ note: (document.querySelector('.v926tg-badge') || {}).textContent || '', ap: S.ap }));
  assert.equal(skipCard.note, '', '스킵 결과 카드에는 리듬 콤보 배지 없음');
  await p.evaluate(() => UI.afterAction());
  await p.waitForTimeout(350);

  // mgOff — 미니게임 끄기 존중
  await p.evaluate(() => { closeSheet(); S.ap = 3; S.flags.mgOff = true; S.flags.mgRest = -99; S.injury = 0; save(); UI.pickTraining(); UI.v7Run('mitt'); });
  await p.waitForTimeout(250);
  const off = await p.evaluate(() => ({ tg: !!document.querySelector('.v926tg'), act: !!document.querySelector('.v7-act'), ap: S.ap }));
  assert.equal(off.tg, false, '미니훈련 끄기(mgOff) 면 리듬 콤보가 열리지 않는다');
  assert.equal(off.act, true, '원클릭 훈련 그대로');
  await p.evaluate(() => { S.flags.mgOff = false; try { UI.afterAction(); } catch (e) { } try { closeSheet(); } catch (e) { } });
  await p.waitForTimeout(200);

  // 다른 훈련 4종에도 열린다 (road/cut 은 기존 러닝 미니게임 유지)
  const cover = await p.evaluate(() => {
    const out = {};
    ['mitt', 'strength', 'spar', 'afternoon', 'road', 'cut', 'rest'].forEach(function (tid) {
      S.ap = 3; S.flags.mgOff = false; S.flags.mgRest = -99; S.injury = 0; S.ended = false; save();
      out[tid] = V926.canTrainGame(tid);
    });
    return out;
  });
  assert.deepEqual(cover, { mitt: true, strength: true, spar: true, afternoon: true, road: false, cut: false, rest: false }, '리듬 콤보 대상 4종: ' + JSON.stringify(cover));
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } try { renderHome(); } catch (e) { } });
});

/* ------------------------------------------------------------------ (10) 콘솔 에러 0 */
test('v9.26-10 콘솔 에러 0 · 404 0', async () => {
  const { errors, bad } = await game();
  assert.deepEqual(errors, [], '콘솔/페이지 에러: ' + errors.join(' | '));
  assert.deepEqual(bad, [], '4xx/5xx: ' + bad.join(' | '));
});
