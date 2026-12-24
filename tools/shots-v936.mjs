// v9.36 화면 캡처 (390×844 · @2x) — node tools/shots-v936.mjs [출력폴더=docs/shots/v936] [이름 일부]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || 'docs/shots/v936', ONLY = process.argv[3] || '';
mkdirSync(OUT, { recursive: true });
const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
async function snap(name, ms = 500) {
  if (ONLY && !name.includes(ONLY)) return;
  await wait(ms);
  if (ms) await ev(() => Promise.all([...document.images].filter(i => i.loading !== 'lazy').map(i => i.decode().catch(() => 0))));
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 86 });
  console.log(name);
}
const home = () => ev(() => { V933.stopGames(); UI.closeSheet(); v7CloseAllScenes(); renderHome(); });

await createCharacter(p); await wait(500);
await ev(() => {
  S.age = 22; S.wins = 14; S.koWins = 6; S.losses = 3; S.money = 2400000; S.fatigue = 22; S.motiv = 70;
  Object.assign(S.stats, { pow: 46, spd: 52, sta: 44, tec: 49, def: 41 });
  S.gymInvest = 2; S.v931.res = 2; S.v933.style = 'out';
  S.v933.owned = { 's-01': { n: 1, aff: 50, at: 0 }, 'f-01': { n: 1, aff: 100, at: 0 } };
  S.v933.partner = 's-01'; save(); renderHome();
});
await wait(4200);
await snap('01-lobby-nav6', 3000);
await ev(() => { UI.openShop('glove'); }); await snap('02-shop', 900);
await home(); await ev(() => v7Open('map')); await snap('03-map', 1000);
await home(); await ev(() => { UI.go('player'); V933.openTrial(); }); await snap('04-trial', 600);
await ev(() => V933.startTrial()); await snap('04b-trial-play', 300);
await home(); await ev(() => V933.openBond()); await snap('05-bond-roulette-ad', 700);
await p.click('[data-v936-ad]'); await snap('05b-bond-ad-toast', 400);
await wait(2600); await ev(() => V933.setBond('dex')); await snap('06-bond-dex', 700);
await ev(() => V933.showLover('s-01')); await snap('06b-bond-lover', 500);
await home(); await ev(() => UI.go('player')); await snap('07-player-gear', 800);
await ev(() => V930U.setPTab('skill')); await snap('07b-player-skill', 400);
await ev(() => V930U.setPTab('skin')); await snap('07c-player-skin', 400);

/* 정박에 치다가 원하는 박자에서 화면을 멈춘다. skip = 일부러 놓치는 앞쪽 박자 수 */
const play = (mode, stopAt, after, skip = 0) => ev(({ mode, stopAt, after, skip }) => new Promise(res => {
  V933.startRhythm(mode);
  const f = () => {
    const r = V933.games().rh; if (!r) return res();
    const e = performance.now() - r.t0;
    r.notes.forEach((n, i) => { if (!n.g && i >= skip && e >= n.at - 4 && (stopAt < 0 || i <= stopAt)) V933.rhTap(n.ln); });
    if (stopAt >= 0 && e >= r.notes[stopAt].at + after) {
      V933.rhPause(true); document.querySelector('.v934-mitt .pz').hidden = true;
      document.getAnimations().forEach(a => a.pause()); return res();
    }
    requestAnimationFrame(f);
  };
  f();
}), { mode, stopAt, after, skip });
await home(); await ev(() => V933.openRhythm()); await snap('08-mitt-pick', 500);
await play('bag', 12, 230); await snap('08b-mitt-rush', 0);
await play('rope', 9, 90, 9); await snap('08c-mitt-tired', 0);
await play('bag', -1, 0); await wait(600); await snap('08d-mitt-goal-bonus', 400);
console.log('errors', g.errors, g.bad);
await g.close();

/* 스플래시: 새로 켠 앱의 첫 0.7초 */
if (!ONLY || '00-splash'.includes(ONLY)) {
  const { chromium } = await import('../tests/e2e/flow.mjs'), { startStaticServer } = await import('./static-server.mjs');
  const srv = await startStaticServer('.', 0), br = await chromium.launch();
  const q = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
  await q.goto(srv.url + '/index.html', { waitUntil: 'commit' });
  await q.waitForSelector('#v936splash'); await q.evaluate(() => new Promise(r => { const i = new Image(); i.onload = r; i.src = 'assets/v936/splash-portrait.webp'; }));
  await q.evaluate(() => document.fonts.ready); await q.waitForTimeout(150);
  await q.screenshot({ path: `${OUT}/00-splash.jpg`, type: 'jpeg', quality: 86 }); console.log('00-splash');
  await br.close(); await srv.close();
}
