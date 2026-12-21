// v9.31 모바일 세로 전용 스크린샷 — downloads/boxing-v931-portrait/
// 사용: node tools/shots-v931.mjs
import fs from 'node:fs';
import path from 'node:path';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = path.resolve('../../downloads/boxing-v931-portrait');
fs.mkdirSync(OUT, { recursive: true });
const shot = (p, name) => p.screenshot({ path: path.join(OUT, name) });

async function startLive(p) {
  await p.evaluate(() => { V926.startLive(1); });
  await p.waitForTimeout(450);
  const click = () => p.evaluate(() => { const b = document.querySelector('#mact .big-btn') || document.querySelector('#mact button'); if (b) b.click(); });
  await click();
  try { await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 5000 }); }
  catch (e) { await click(); await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 5000 }); }
  await p.evaluate(() => { V931.chanceCd = Date.now() + 1e9; });
}

const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page;
await createCharacter(p);
await p.waitForTimeout(900);

// 01 로비 (세로 390×844)
await shot(p, '01-lobby-390x844.png');
// 02 로비 말풍선 (HUD 아래·무대 안, 안 잘림)
await p.evaluate(() => UI.v7Talk());
await p.waitForTimeout(350);
await shot(p, '02-lobby-bubble.png');
await p.waitForTimeout(3900);

// 03 선수 화면
await p.evaluate(() => UI.go('player')); await p.waitForTimeout(700);
await shot(p, '03-player.png');
// 04 지도 화면
await p.evaluate(() => { v7CloseAllScenes(); UI.v930Map(); }); await p.waitForTimeout(900);
await shot(p, '04-map.png');

// 05 훈련·알바 씬 (알바 레벨 · 연타 피버)
await p.evaluate(() => { v7CloseAllScenes(); v7Open('train'); UI.v8TrainTab('job'); }); await p.waitForTimeout(700);
await p.evaluate(() => {
  S.v910 = S.v910 || {}; S.v910.jobs = 24; save();
  V931.combo = 0; V931.comboT = 0; V931.feverUntil = Date.now() + 8000;
  V931U.decorateScene('train'); v7Refresh();
});
await p.waitForTimeout(500);
await p.evaluate(() => { for (let i = 0; i < 5; i++) V931U.tapFever('job'); });
await p.waitForTimeout(120);
await shot(p, '05-job-level-fever.png');
await p.evaluate(() => { V931.feverUntil = 0; });

// 06 거처 업그레이드(방 씬) — 반지하 → 원룸
await p.evaluate(() => {
  v7CloseAllScenes(); S.money = 900000; S.v931.res = 1; S.v931.resProg = 40; save();
  v7Open('room');
}); await p.waitForTimeout(800);
await shot(p, '06-residence-room.png');
await p.evaluate(() => { v7Back(); }); await p.waitForTimeout(400);

// 07 부재중 수익 정산 모달
await p.evaluate(() => { UI.tab = 'home'; renderHome(); }); await p.waitForTimeout(400);
await p.evaluate(() => { V931U.simulateIdle(95); }); await p.waitForTimeout(400);
await shot(p, '07-idle-settlement.png');
await p.evaluate(() => { V931U.claimIdle(1); }); await p.waitForTimeout(300);

// 08 성장 카드 3택1 + 리롤 (일반/레어/에픽이 모두 보이도록 구성)
await p.evaluate(() => {
  S.v931.growth.pending = 1; S.v931.growth.autoShownFor = -1;
  S.v931.growth.offers = ['g_pow_c', 'g_tec_r', 'g_epic_all']; S.v931.growth.rerollsLeft = 2; save();
  V931U.openGrowth();
}); await p.waitForTimeout(450);
await shot(p, '08-growth-cards.png');
await p.evaluate(() => { V931U.closeGrowth(); });

// 09 시합 — 실시간 전투 + 궤적 아크·충격파·스파크·콤보 숫자
await p.evaluate(() => { v7CloseAllScenes(); closeSheet(); });
await startLive(p);
await p.waitForTimeout(300);
await p.evaluate(async () => {
  const R = V96.R; R.op.x = R.me.x + 12; R.me.x = Math.max(14, R.op.x - 12);
  R.op.guardT = 0; R.op.windup = null; R.me.cd = 0; R.me.punch = null; R.me.stunT = 0; R.op.cd = R.w + 5;
  V931.fxLog.length = 0; V931.lastFxAt = 0; V931.combo = 0; V931.comboDmg = 0; V931.lastHitAt = 0;
  const st = document.getElementById('stage');
  popText(st, '-7', '', 64, 58); popText(st, '-11', '', 64, 58);
  V931U.tapFever('job');
  V96.api.punch('hook');
  await new Promise(r => setTimeout(r, 205));
  V96.slow = 2.6;   /* 화면 확인용 정지에 가까운 슬로우 */
});
await p.waitForTimeout(60);
await shot(p, '09-match-fx.png');

// 10 결정적 순간 — 직접 탭 피니시 찬스
await p.evaluate(() => {
  V931.chance = null; V931.chanceCd = 0; V96.slow = 0;
  V931U.triggerChance('chin');
});
await p.waitForTimeout(250);
await shot(p, '10-decisive-chance.png');
const fin = await p.evaluate(async () => {
  const r = V931U.tapWeak('chin');
  await new Promise(res => setTimeout(res, 90));
  return { r, dmg: V931.lastFinish && V931.lastFinish.dmg };
});
await shot(p, '10b-decisive-finish.png');
console.log('finish', fin);
await p.evaluate(() => { try { V96.api.halt(); } catch (e) { } try { if (window.M) M.finished = true; } catch (e) { } });

// 11 커리어 카드 — 시합 아레나를 내리고 커리어 씬으로
await p.evaluate(() => {
  try { closeSheet(); } catch (e) { }
  try { v7CloseAllScenes(); } catch (e) { }
  document.querySelectorAll('.arena').forEach(a => a.remove());
  document.body.classList.remove('night'); document.body.classList.remove('v96-fight');
  G2.view = 'game'; UI.tab = 'rank'; try { V7.careerTab = 'card'; } catch (e) { }
  if (window.V931) V931.fxLog.length = 0;
  v7Open('career');
}); await p.waitForTimeout(700);
await p.evaluate(() => {
  S.wins = 12; S.losses = 4; S.koWins = 5; S.titles = 2; S.fans = 240; S.trust = 60;
  S.flags.cityChamp = true; S.pro = true; S.v931.maxOvr = 63;
  writeHall([
    { run: 1, name: '일타 강타', wins: 18, losses: 3, ko: 9, titles: 3, wealth: 42000000, trust: 70, best: { k: 'pow', v: 90 }, ovr: 78, kind: 'ending', at: 1 },
    { run: 2, name: '진흙 링', wins: 4, losses: 9, ko: 1, titles: 0, wealth: 500000, trust: 20, best: { k: 'sta', v: 40 }, ovr: 32, kind: 'ending', at: 2 },
    { run: 3, name: '새벽 러너', wins: 11, losses: 5, ko: 4, titles: 1, wealth: 12000000, trust: 55, best: { k: 'spd', v: 70 }, ovr: 60, kind: 'ending', at: 3 },
    { run: 4, name: '은반의 주먹', wins: 8, losses: 6, ko: 3, titles: 1, wealth: 6000000, trust: 45, best: { k: 'tec', v: 60 }, ovr: 52, kind: 'ending', at: 4 },
    { run: 5, name: '긴장한 신인', wins: 2, losses: 7, ko: 0, titles: 0, wealth: 300000, trust: 15, best: { k: 'def', v: 30 }, ovr: 26, kind: 'ending', at: 5 }
  ]);
  save();
  UI.v7CareerTab('card');
}); await p.waitForTimeout(600);
await shot(p, '11-career-card.png');

// 12 명예의 전당 포디움
await p.evaluate(() => { UI.v7CareerTab('hall'); }); await p.waitForTimeout(550);
await p.evaluate(() => { const pod = document.querySelector('.v931-podium'); if (pod) pod.scrollIntoView({ block: 'start' }); });
await p.waitForTimeout(250);
await shot(p, '12-hall-podium.png');

// 13 PC 1280×800 중앙 세로 프레임
await p.setViewportSize({ width: 1280, height: 800 }); await p.waitForTimeout(600);
await p.evaluate(() => { try { v7CloseAllScenes(); } catch (e) { } UI.tab = 'home'; renderHome(); }); await p.waitForTimeout(600);
await shot(p, '13-pc-1280x800-frame.png');

console.log('errors', g.errors, 'bad', g.bad);
await g.close();
