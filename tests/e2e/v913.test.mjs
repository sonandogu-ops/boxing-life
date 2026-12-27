// v9.13 P0 버그 8건 회귀 테스트 (2D · 세이브 포맷 BOX96 그대로)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, goToLiveMatch, landPunch } from './flow.mjs';

let G = null;
async function game() {
  if (G) return G;
  G = await openGame();
  await createCharacter(G.page);
  return G;
}
test.after(async () => { if (G) await G.close(); });

/* ------------------------------------------------------------------ P0-1 */
test('P0-1 KO로 끝난 경기: 채점표 대신 "KO승 R3 1:23" · 판정 경기는 채점표 그대로', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const keep = M;
    M = {
      opp: { name: '오승현', rec: { w: 1, l: 0 } }, level: 1, stage: 1, maxStage: 1,
      method: 'KO', result: 'win', round: 3, koAt: { round: 3, clock: 83 },
      rounds: [{ r: 1, me: 19, opp: 19 }, { r: 2, me: 13, opp: 19 }],
      judgeSum: [[19, 19], [19, 19], [19, 19]], judge: [1, 1, 1],
      stats: { landed: 14, thrown: 19, oppLanded: 0, oppThrown: 0, kd: 1 },
      perfect: 4, good: 10, miss: 5, bestCombo: 1, readWins: 0, reads: 0, special: 0,
      hpLog: { me: [81, 63, 55], opp: [81, 68, 0] }, rival: null, alive: true
    };
    renderReportV5(true, 25000, []);
    const koTxt = document.getElementById('app').innerText;
    const koHTML = document.getElementById('app').innerHTML;
    M.method = '만장일치 판정'; M.koAt = null;
    M.judgeSum = [[30, 27], [29, 28], [30, 27]];
    renderReportV5(true, 25000, []);
    const decTxt = document.getElementById('app').innerText;
    M = keep;
    return { koTxt, koHTML, decTxt };
  });
  assert.match(r.koTxt, /KO승/, 'KO 결말 표시');
  assert.match(r.koTxt, /R3 1:23/, '라운드 + 경기 시계');
  assert.ok(!/19:19/.test(r.koTxt), '무승부처럼 보이던 19:19 세 장이 없어야 함: ' + r.koTxt.slice(0, 300));
  assert.ok(!/SCORECARD/.test(r.koHTML) || !/19:19/.test(r.koHTML));
  assert.match(r.koTxt, /심판 판정 전에 끝난 경기/);
  assert.match(r.koTxt, /2라운드까지 유효타 32 : 38/);
  assert.match(r.decTxt, /심판 채점표/, '판정 경기는 채점표 유지');
  assert.match(r.decTxt, /유효타형 30:27/);
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } renderHome(); });
});

test('P0-1 실제 시합: KO 순간 라운드·경기 시계가 M.koAt 에 남는다', async () => {
  const { page: p } = await game();
  await goToLiveMatch(p);
  await p.waitForTimeout(400);
  await landPunch(p, 'j', { setup: 'ko' });
  await p.waitForTimeout(1200);
  const r = await p.evaluate(() => ({ method: M.method, koAt: M.koAt || null, round: M.round, hp: M.hpLog && M.hpLog.me.length }));
  assert.equal(r.method, 'KO');
  assert.ok(r.koAt && r.koAt.round >= 1, 'KO 라운드 기록: ' + JSON.stringify(r.koAt));
  assert.ok(r.koAt.clock > 0, '경기 시계(초) 기록: ' + JSON.stringify(r.koAt));
  const t = await p.evaluate(() => { renderReportV5(true, 25000, []); return document.getElementById('app').innerText; });
  assert.match(t, /KO승/, 'KO승 표시: ' + t.slice(0, 200));
  assert.match(t, /R\d 0:\d\d/, '라운드와 경기 시계: ' + t.slice(0, 200));
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
});

/* ------------------------------------------------------------------ P0-2 */
test('P0-2 고른 체육관의 배경·호칭을 쓴다 (라이즈 ≠ 대성)', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const g0 = S.gym;
    S.gym = 'rise'; save(); renderHome();
    const rise = {
      bg: (document.querySelector('.v7-bg img') || {}).getAttribute ? document.querySelector('.v7-bg img').getAttribute('src') : '',
      body: document.body.getAttribute('data-gym'),
      name: (document.querySelector('.v7-coach-nm') || {}).textContent || '',
      title: (document.querySelector('.v7-coach-k') || {}).textContent || '',
      face: (document.querySelector('.v7-coach-av img') || {}).getAttribute ? document.querySelector('.v7-coach-av img').getAttribute('src') : '',
      badgeFace: (document.querySelector('.v7-mb-av img') || {}).getAttribute ? document.querySelector('.v7-mb-av img').getAttribute('src') : ''
    };
    UI.v7Mission();
    const note = (document.querySelector('.sheet') || {}).innerText || '';
    closeSheet();
    const scene = actScene('mitt');
    S.gym = 'daeseong'; save(); renderHome();
    const ds = {
      bg: document.querySelector('.v7-bg img').getAttribute('src'),
      name: (document.querySelector('.v7-coach-nm') || {}).textContent || '',
      face: document.querySelector('.v7-coach-av img').getAttribute('src')
    };
    UI.v7Mission();
    const note2 = (document.querySelector('.sheet') || {}).innerText || '';
    closeSheet();
    S.gym = g0; save(); renderHome();
    return { rise, ds, note, note2, scene };
  });
  assert.match(r.rise.bg, /gym-rise\.jpg/, '로비 배경이 라이즈 것: ' + r.rise.bg);
  assert.equal(r.rise.body, 'rise');
  assert.equal(r.rise.name, '최 코치님');
  assert.match(r.rise.title, /라이즈 복싱 클럽/);
  assert.match(r.rise.face, /coach-rise\.webp/, '코치 초상도 라이즈 것: ' + r.rise.face);
  assert.match(r.rise.badgeFace, /coach-rise\.webp/);
  assert.match(r.note, /코치님의 미션 노트/);
  assert.match(r.scene, /gym-rise-in\.jpg/, '훈련 장면도 라이즈 안쪽 그림');
  assert.match(r.ds.bg, /bg-gym\.jpg/);
  assert.equal(r.ds.name, '박 관장님');
  assert.match(r.ds.face, /coach-npc\.webp/);
  assert.match(r.note2, /관장님의 미션 노트/);
});

/* ------------------------------------------------------------------ P0-3 */
test('P0-3 PC(1280×800)에서도 v9.31 모바일 세로 프레임(≤430) 안에서 장비·방 화면이 같은 폭으로 그려진다', async () => {
  const g = await openGame({ viewport: { width: 1280, height: 800 } });
  try {
    const p = g.page;
    await createCharacter(p);
    await p.evaluate(() => v7Open('room'));
    await p.waitForTimeout(900);
    const r = await p.evaluate(() => {
      const rm = document.querySelector('.v8-rm');
      const page = rm.parentElement;
      const scene = document.querySelector('.v7-scene');
      const card = document.querySelector('.v931-rescard');
      const title = document.querySelector('.v7-scene-t b');
      const sb = scene.getBoundingClientRect();
      return {
        rm: Math.round(rm.getBoundingClientRect().width),
        page: Math.round(page.getBoundingClientRect().width),
        card: card ? Math.round(card.getBoundingClientRect().width) : 0,
        sceneW: Math.round(sb.width), sceneLeft: Math.round(sb.left), sceneRight: Math.round(sb.right),
        iw: innerWidth,
        titleClip: title ? title.scrollWidth > title.clientWidth + 1 : true,
        titleTxt: title ? title.textContent : ''
      };
    });
    /* v9.31 — PC·가로 출시 철수: 모바일 세로 전용(390×844) 프레임을 PC 에서는 430px 이내로 중앙 표시 */
    assert.ok(r.sceneW <= 430, 'PC 에서도 세로 프레임 ≤430px: ' + r.sceneW);
    assert.ok(Math.abs(r.sceneLeft - (r.iw - r.sceneRight)) <= 2, '세로 프레임이 가운데 정렬: ' + r.sceneLeft + ' / ' + r.sceneRight);
    assert.ok(r.rm >= 340, '방 화면 폭이 프레임 안에서 충분해야 함: ' + r.rm);
    assert.ok(Math.abs(r.rm - r.page) <= 2, '다른 화면(.page)과 같은 폭: ' + r.rm + ' vs ' + r.page);
    assert.ok(r.card >= 340 && r.card <= 430, '새 거처 카드도 같은 폭: ' + r.card);
    assert.equal(r.titleClip, false, '제목이 잘리지 않는다: ' + r.titleTxt);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

/* ------------------------------------------------------------------ P0-4 */
test('P0-4 HP 50 미만: 추천은 휴식, "다음 진행" 자동 훈련도 휴식 + 경고', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const keep = { fatigue: S.fatigue, ap: S.ap, injury: S.injury, acts: (S.lastActions || []).slice(), endMonth: window.endMonth };
    const toasts = [];
    const _toast = window.toast;
    window.toast = function (a, b) { toasts.push(String(a)); return _toast.apply(this, arguments); };
    // HP 35 = fatigue 65
    S.fatigue = 65; S.injury = 0;
    const rec = recommendedTraining();
    S.lastActions = []; S.plan = [];
    S.ap = 3;                       // apLeft() 3칸
    let ended = 0;
    window.endMonth = function () { ended++; };
    skipSeason();
    const out = {
      rec,
      acts: (S.lastActions || []).slice(),
      injury: S.injury,
      flag: S.flags.v913AutoRest || null,
      ended,
      toasts
    };
    window.endMonth = keep.endMonth;
    window.toast = _toast;
    S.fatigue = keep.fatigue; S.ap = keep.ap; S.injury = keep.injury; S.lastActions = keep.acts;
    delete S.flags.v913AutoRest;
    return out;
  });
  assert.equal(r.rec, 'rest', 'HP 35에서 추천은 휴식');
  assert.ok(r.acts.length > 0, '자동으로 채워짐');
  assert.equal(r.acts[0], 'rest', 'HP 35에서는 휴식이 먼저 온다: ' + r.acts.join(','));
  assert.ok(r.acts.filter(a => a === 'rest').length >= 1);
  assert.equal(r.injury, 0, '허리 부상이 나지 않는다');
  assert.equal(r.ended, 1);
  assert.ok(r.flag && r.flag.n >= 1, '자동 휴식 기록: ' + JSON.stringify(r.flag));
});

/* ------------------------------------------------------------------ P0-5 */
test('P0-5 출생: 도시를 바꿔도 소득 분위 유지 · "/10" 분자 · 분위 문구', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const prev = window.G2 && G2.view;
    const { decRange } = (() => ({ decRange: V99B.decRange }))();
    UI.birthDirect('KOR', '목포', 4);
    const before = { dec: V99B.cur.dec, tier: V99B.cur.tier };
    const cities = (V99B.find('KOR') || { cities: ['부산'] }).cities;
    const other = cities.find(c => c !== V99B.cur.city) || cities[0];
    UI.birthPickCity('KOR', other);
    const after = { dec: V99B.cur.dec, tier: V99B.cur.tier, city: V99B.cur.city };
    V99B.renderBirth();
    const html = document.getElementById('app').innerText;
    return { before, after, html, other, r10: decRange(10), r1: decRange(1), r4: decRange(4), view: prev };
  });
  assert.equal(r.after.dec, r.before.dec, '도시를 바꿔도 소득 분위는 그대로');
  assert.equal(r.after.tier, r.before.tier);
  assert.notEqual(r.after.city, '목포');
  assert.match(r.html, /4\/10/, '분위 표기에 분자가 보인다');
  assert.equal(r.r10, '소득 상위 10%');
  assert.equal(r.r1, '소득 하위 10%');
  assert.equal(r.r4, '하위 30~40%');
});

/* ------------------------------------------------------------------ P0-6 */
test('P0-6 미션 보상을 받으면 코치 말풍선이 그 자리에서 다음 미션으로 바뀐다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(async () => {
    // 첫 미션을 달성 상태로
    S.trainCount = {}; S.sparCount = 0; S.wins = 0; S.koWins = 0;   /* 앞선 테스트의 진행을 지운다 */
    const MO0 = coachMission();
    S.trainCount[MO0.def.id] = MO0.target + 2;
    if (MO0.def.id === 'spar' || MO0.def.id === 'fight') S.sparCount = 6;
    save(); renderHome();
    const MO = coachMission();
    if (!MO || !MO.claimable) return { skip: true, cur: MO && MO.cur };
    const cleared = MO.def.id, clearedTitle = MO.def.title;
    const badgeReadyBefore = !!document.querySelector('.v7-mb.ready');
    UI.v7Claim(MO.def.id);
    const after = (document.getElementById('v7ctxt') || {}).textContent || '';
    const cur = coachMission();
    const want = coachSay(cur).text;
    const badgeReadyAfter = !!document.querySelector('.v7-mb.ready');
    closeSheet();
    return { cleared, clearedTitle, after, want, badgeReadyBefore, badgeReadyAfter, curId: cur && cur.def.id, curClaimable: !!(cur && cur.claimable) };
  });
  if (r.skip) return;
  assert.equal(r.badgeReadyBefore, true);
  assert.ok(r.after.length > 0, '말풍선이 새 문장으로 채워진다');
  assert.notEqual(r.curId, r.cleared, '받은 미션은 목록에서 빠진다');
  assert.equal(r.after, r.want, '말풍선이 지금 미션 문장으로 갈아 끼워진다');
  if (!r.curClaimable) assert.ok(!/보상 받자|보상을 받자/.test(r.after), '보상 받자는 문장이 남지 않는다: ' + r.after);
  assert.equal(r.badgeReadyAfter, r.curClaimable, '배지 표시도 지금 미션 상태와 같다');
});

/* ------------------------------------------------------------------ P0-7 */
test('P0-7 결과 카드는 뜬 뒤 0.6초 동안 스페이스·클릭을 받지 않는다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const prevFast = S.flags.fast;
    S.flags.fast = true;                       // 연출 생략 → 카드가 바로 뜬다
    const _after = UI.afterAction;
    window.__after = 0;
    UI.afterAction = function () { window.__after++; };
    v7PlayAction({ tid: 'mitt', grade: 'succ', gains: { tec: 0.1 }, fatigue: 0, weight: 0.1, ap: 2, money: 0, lines: ['테스트'] });
    const res = document.getElementById('v7res');
    return { on: !!res && res.classList.contains('on'), fast: prevFast };
  });
  assert.equal(r.on, true, '결과 카드가 떠 있어야 함');
  await p.waitForTimeout(60);
  const lockLeft = await p.evaluate(() => V913.resLeft());
  assert.ok(lockLeft > 450, '0.6초 잠금이 걸려야 함: ' + lockLeft + 'ms');
  await p.click('.v7-cta', { force: true });
  assert.equal(await p.evaluate(() => window.__after), 0, '잠금 중 클릭은 막힌다');
  await p.keyboard.press('Space');
  assert.equal(await p.evaluate(() => window.__after), 0, '잠금 중 스페이스도 막힌다');
  await p.waitForTimeout(700);
  await p.click('.v7-cta', { force: true });
  assert.equal(await p.evaluate(() => window.__after), 1, '0.6초 뒤엔 눌린다');
  await p.evaluate(() => { UI.afterAction = function () { }; });
});

/* ------------------------------------------------------------------ P0-8 */
test('P0-8 출생 첫 돈: 극단값을 다듬어 분위 사이 격차가 완만하다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const t = V99B.tiers.map(x => ({ t: x.t, cash: x.cash, allow: x.allow }));
    const mk = dec => { const st = { allowance: 38000, home: '보통', money: 0, house: 0 }; V99B.applyTo(st, V99B.direct('KOR', '목포', dec)); return st.money; };
    return { t, d1: mk(1), d4: mk(4), d6: mk(6), d10: mk(10) };
  });
  assert.equal(r.d1, 8000);
  assert.equal(r.d4, 40000, '3~4분위는 22,000 → 40,000');
  assert.equal(r.d6, 50000, '중간값은 그대로');
  assert.equal(r.d10, 400000, '10분위는 900,000 → 400,000');
  assert.ok(r.d10 / r.d4 <= 12, '4분위 대비 10분위 격차: ' + (r.d10 / r.d4).toFixed(1) + '배');
  assert.ok(r.d10 / r.d1 <= 60, '최저 대비 최고 격차: ' + (r.d10 / r.d1).toFixed(1) + '배');
  for (let i = 1; i < r.t.length; i++) assert.ok(r.t[i].cash >= r.t[i - 1].cash, '초기 자금은 단계가 오를수록 늘어난다');
});
