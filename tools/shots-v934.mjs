// v9.34 화면 캡처 (390×844 · @2x) — node tools/shots-v934.mjs [출력폴더=docs/shots/v934] [이름 일부]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || 'docs/shots/v934', ONLY = process.argv[3] || '';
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
  S.gymInvest = 2; S.v931.res = 2; S.v933.style = 'out'; save(); renderHome();
});
await wait(3600);
await snap('03-lobby-icons', 3500);
await ev(() => UI.v7Menu()); await snap('04-menu-icons'); await ev(() => v7MenuClose());
await ev(() => { V933.chat = []; V933.openTalk(); V933.setStyle('cnt'); }); await snap('01-coach-talk', 800);
await ev(() => { V933.pickDay('people'); }); await snap('01b-coach-talk-day-picked', 600);
await home(); await ev(() => v7Open('train')); await snap('05-train-entry', 900);
await ev(() => V933.openRhythm()); await snap('02a-mitt-pick', 600);
/* 정박에 치다가 원하는 순간에 화면을 멈춘다 */
const play = (mode, stopAt, after) => ev(({ mode, stopAt, after }) => new Promise(res => {
  V933.startRhythm(mode);
  const f = () => {
    const r = V933.games().rh; if (!r) return res();
    const e = performance.now() - r.t0;
    r.notes.forEach((n, i) => { if (!n.g && e >= n.at - 4 && (stopAt < 0 || i <= stopAt)) V933.rhTap(n.ln); });
    if (stopAt >= 0 && e >= r.notes[stopAt].at + after) {
      V933.rhPause(true); document.querySelector('.v934-mitt .pz').hidden = true;
      document.getAnimations().forEach(a => a.pause()); return res();
    }
    requestAnimationFrame(f);
  };
  f();
}), { mode, stopAt, after });
await play('bag', 13, 230); await snap('02-mitt-perfect', 0);
await play('bag', 7, 190); await snap('02c-mitt-one-two', 0);
await play('rope', 11, 90); await snap('02d-mitt-guard', 0);
await play('bag', 3, 20); await ev(() => { document.querySelector('.v934-mitt .pz').hidden = false; }); await snap('02e-mitt-pause', 300);
await play('bag', -1, 0); await wait(700); await snap('02f-mitt-result', 500);
await home(); await ev(() => UI.go('player')); await snap('06-player', 900);
await ev(() => V933.setAbil()); await wait(200); await ev(() => document.querySelector('.v930-ptabs').scrollIntoView({ block: 'start' })); await snap('07-passive');
await home(); await ev(() => V933.openProfile('avatar')); await snap('08-profile');
await home(); await ev(() => v7Open('map')); await snap('09-map', 900);
await home(); await ev(() => UI.openShop('glove')); await snap('10-shop', 900);
console.log('errors', g.errors, g.bad);
await g.close();
