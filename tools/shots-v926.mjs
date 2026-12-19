// v9.26 — 🏆 보상 루프(랭킹전·벨트·업적·훈련 리듬 콤보) + 라운드 스킵 다운 수치 수정 스크린샷
// 사용: node tools/shots-v926.mjs [출력폴더]
// 모바일 390×844 에서 실제로 랭킹전을 도전·클리어하고, 훈련 미니게임을 플레이하며 화면을 촬영한다.
import fs from 'node:fs';
import path from 'node:path';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v926-reward-loop';
fs.mkdirSync(OUT, { recursive: true });

const g = await openGame({ root: '.', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page;
const log = { errors: g.errors, bad: g.bad, shots: [] };
let n = 0;
async function shot(name) {
  n += 1;
  const file = path.join(OUT, String(n).padStart(2, '0') + '-' + name + '.png');
  await p.screenshot({ path: file });
  log.shots.push(path.basename(file));
}
async function waitLive() {
  for (let i = 0; i < 50; i++) {
    if (await p.evaluate(() => !!(window.V96 && V96.live))) return true;
    await p.waitForTimeout(120);
  }
  throw new Error('V96.live 타임아웃');
}
async function specialKo() {
  await p.evaluate(() => {
    try { if (S && S.v922) { S.v922.slots = (S.v922.slots || []).filter(id => id !== 'fin'); if (window.V922) V922.refresh(); } } catch (e) { }
    var R = V96.R;
    R.me.x = Math.max(14, Math.min(48, R.op.x - 10));
    R.op.stunT = R.w + 2; R.op.guardT = 0; R.op.windup = null;
    M.oppHp = 0.5; M.hyper = 100;
    UI.v96Special();
  });
}
async function leaveRanked() {
  await p.evaluate(() => { try { UI.v926AfterRanked(); } catch (e) { } });
  await p.waitForTimeout(560);
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
  await p.waitForTimeout(150);
}

try {
  await createCharacter(p);
  await p.waitForTimeout(3600);                    /* 출생 특성 토스트가 사라진 뒤 */

  /* 01 — 로비: 랭킹전·업적 바 (새 게임) */
  await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    S.permission = true; S.ap = 3; S.months = 4; S.injury = 0;
    S.v926.last.rookie = -99; S.v926.rank.rookie = 8;
    save(); renderHome();
  });
  await p.waitForTimeout(400);
  await shot('lobby-rank-ach-bar');

  /* 02 — 랭킹전 래더 (지역 신인, #8) */
  await p.evaluate(() => UI.v926Rank('rookie'));
  await p.waitForTimeout(350);
  await shot('ranked-ladder-rookie');

  /* 03 — 랭킹전 도전 → 스카우팅 → 실시간 시합 */
  await p.evaluate(() => UI.v926Challenge('rookie'));
  await p.waitForTimeout(400);
  await shot('ranked-scouting');
  await p.evaluate(() => UI.v94ScoutSkip());
  await waitLive();
  await p.waitForTimeout(350);
  await shot('ranked-live-fight');

  /* 04 — 필살기 KO → 랭킹전 리포트 (다운 1 · #8→#6) */
  await specialKo();
  await p.waitForTimeout(420);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(3900);
  await shot('ranked-report-win-down1');
  await leaveRanked();

  /* 05 — 타이틀전(#1) 준비 화면 */
  await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    S.ap = 3; S.months = 5; S.v926.last.rookie = -99; S.v926.rank.rookie = 1;
    S.flags.cityChamp = false; S.titles = 0; S.defenses = 0;
    S.v926.belts = {}; S.v926.defenses.rookie = 0;
    save(); UI.v926Rank('rookie');
  });
  await p.waitForTimeout(350);
  await shot('ranked-title-challenge-ready');

  /* 06 — 타이틀전 승리 → 새 챔피언 벨트 리포트 */
  await p.evaluate(() => { closeSheet(); UI.v926Challenge('rookie'); UI.v94ScoutSkip(); });
  await waitLive();
  await specialKo();
  await p.waitForTimeout(420);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(3900);
  await shot('belt-new-champion-report');
  await leaveRanked();

  /* 07 — 벨트 방어전 리포트 */
  await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    S.ap = 3; S.months = 6; S.v926.last.rookie = -99; S.v926.rank.rookie = 1; save();
    UI.v926Rank('rookie');
  });
  await p.waitForTimeout(300);
  await shot('ranked-defense-ready');
  await p.evaluate(() => { closeSheet(); UI.v926Challenge('rookie'); UI.v94ScoutSkip(); });
  await waitLive();
  await specialKo();
  await p.waitForTimeout(420);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(3900);
  await shot('belt-defense-report');
  await leaveRanked();
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });

  /* 08 — 선수 카드: 벨트 진열장 · 업적 도감 */
  await p.evaluate(() => { try { if (window.v7CloseAllScenes) v7CloseAllScenes(); } catch (e) { } UI.go('player'); });
  await p.waitForTimeout(450);
  await p.evaluate(() => { var el = document.querySelector('.v926-case'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); });
  await p.waitForTimeout(250);
  await shot('player-belt-cabinet');
  await p.evaluate(() => { var el = document.querySelector('.v926-achcard'); if (el) el.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(200);
  await shot('player-achievement-card');

  /* 09 — 업적 도감: 몇 가지 달성 상태 → 받기 → 일괄 받기 */
  await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    S.koWins = 5; S.wins = 10; S.justGuards = 10; S.fans = 120; S.money = 1200000;
    S.v926.mg.perfectGames = 10; S.v910 = S.v910 || {}; S.v910.jobs = 20; S.v910.earned = 600000;
    S.roadworkRun = 20; S.fights = S.fights || [];
    save(); V926.syncAch(); UI.v926Ach('all');
  });
  await p.waitForTimeout(350);
  await shot('achievements-unlocked');
  await p.evaluate(() => { UI.v926Claim('ach_first_ko'); });
  await p.waitForTimeout(300);
  await shot('achievements-claim-one');
  await p.evaluate(() => { UI.v926ClaimAll(); });
  await p.waitForTimeout(350);
  await shot('achievements-claimed-all');
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });

  /* 10 — 커리어 랭킹 탭 랭킹전 카드 */
  await p.evaluate(() => { try { if (window.v7CloseAllScenes) v7CloseAllScenes(); } catch (e) { } UI.go('rank'); });
  await p.waitForTimeout(400);
  await shot('career-ranked-card');
  await p.evaluate(() => { try { if (window.v7CloseAllScenes) v7CloseAllScenes(); } catch (e) { } try { UI.go('home'); } catch (e) { } });
  await p.waitForTimeout(400);

  /* 11 — 로비: 벨트·방어·업적 반영 */
  await shot('lobby-after-belt-and-ach');

  /* 12 — 훈련 리듬 콤보: 플레이 → PERFECT 요약 → 결과 카드 */
  await p.evaluate(() => {
    try { closeSheet(); } catch (e) { }
    S.ap = 3; S.injury = 0; S.ended = false; S.months = 12; S.fatigue = 20; S.trust = 12;
    S.flags.mgOff = false; S.flags.mgRest = -99; S.lastActions = [];
    S.v926.mg = { games: 0, perfectGames: 0, best: 0 };
    save(); UI.pickTraining();
  });
  await p.waitForTimeout(350);
  await p.evaluate(() => UI.v7Run('mitt'));
  await p.waitForTimeout(350);
  await p.evaluate(() => {
    /* 첫 두 노트는 화면에 보이게 두고, 시간만 앞당겨 위치를 보여 준다 */
    var st = V926.tgState();
    var next = st.notes.find(x => !x.res);
    V926.tgAdvance(next.at - 300 - st.el);        /* 노트가 금색 선 직전에 오도록 */
  });
  await p.waitForTimeout(240);
  await shot('train-rhythm-combo-play');
  await p.evaluate(() => {
    for (var i = 0; i < 8; i++) {
      var st = V926.tgState();
      var next = st.notes.find(n => !n.res);
      if (!next) break;
      V926.tgAdvance(next.at - st.el);
      V926.tgTap();
    }
  });
  await p.waitForTimeout(260);
  await shot('train-rhythm-perfect-summary');
  await p.evaluate(() => V926.tgDone());
  await p.waitForTimeout(3200);
  await shot('train-result-card-bonus');
  await p.evaluate(() => { try { UI.afterAction(); } catch (e) { } });
  await p.waitForTimeout(500);
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });

  /* 13 — 라운드 스킵 KO: 다운 1 · KO승 리포트 */
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } V926.startLive(1); });
  await waitLive();
  await p.waitForTimeout(1400);                   /* 라운드가 조금 흐른 뒤 스킵 */
  await p.evaluate(() => { M.oppHp = 6; UI.skipRound(); });
  await p.waitForTimeout(500);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(3900);
  await shot('round-skip-ko-report-down1');
  await p.evaluate(() => { try { UI.afterReport(false); } catch (e) { } });
  await p.waitForTimeout(500);

  log.errors = g.errors.slice();
  log.bad = g.bad.slice();
  fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify(log, null, 2));
  console.log('shots:', log.shots.length, '→', OUT);
  console.log('console errors:', log.errors.length, JSON.stringify(log.errors));
  console.log('bad responses:', log.bad.length, JSON.stringify(log.bad));
} catch (e) {
  console.error('FAILED', e);
  console.error('errors', g.errors, 'bad', g.bad);
  process.exitCode = 1;
} finally {
  await g.close();
}
