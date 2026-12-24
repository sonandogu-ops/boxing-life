// v9.33 화면 캡처 (390×844 · @2x) — node tools/shots-v933.mjs [출력폴더=docs/shots/v933]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || 'docs/shots/v933';
const ONLY = process.argv[3] || '';
mkdirSync(OUT, { recursive: true });
const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page;
const wait = ms => p.waitForTimeout(ms);
async function snap(name, ms = 500) {
  if (ONLY && !name.includes(ONLY)) return;
  await wait(ms);
  await p.evaluate(() => Promise.all([...document.images].filter(i => i.loading !== 'lazy').map(i => i.decode().catch(() => 0))));
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 84 });
  console.log(name);
}
const ev = (f, a) => p.evaluate(f, a);
const home = () => ev(() => { V933.stopGames(); UI.closeSheet(); v7CloseAllScenes(); renderHome(); });

await createCharacter(p); await wait(500);
/* 중반 세이브: 22세 · 14승(5연승) · 원룸 · 시설 2 */
await ev(() => {
  S.age = 22; S.wins = 14; S.koWins = 6; S.losses = 3; S.money = 2400000; S.fatigue = 22; S.motiv = 70; S.flags.cityChamp = 1;
  Object.assign(S.stats, { pow: 46, spd: 52, sta: 44, tec: 49, def: 41 });
  S.fights = Array.from({ length: 17 }, (_, i) => ({ result: [2, 6, 11].includes(i) ? '패' : '승', method: 'KO', level: 1 }));
  S.gymInvest = 2; S.v931.res = 2;
  S.v933.purse = 620000; S.v933.style = 'out';
  for (const id of ['s-01', 'a-02', 'a-06', 'b-02', 'b-05', 'c-01', 'c-07', 'd-01', 'd-04', 'd-09', 'e-02', 'e-05', 'e-08', 'f-01', 'f-03', 'f-06', 'f-10'])
    S.v933.owned[id] = { n: 1, aff: 24, at: 3 };
  S.v933.pulls = 31; S.v933.pity = 31; S.v933.shards = 34;
  S.v933.staff = { mitt: { lv: 2 }, road: { lv: 1 } }; S.v933.staffAt = Date.now() - 5 * 3600e3;
  save(); renderHome();
});
await wait(3600);
await ev(() => { V933.equip('lock-02-flame-ace'); V933.equip('f03-silver'); });
await snap('01-lobby-hud', 3500);
await ev(() => V933.openProfile('avatar')); await snap('02-profile-avatar');
await ev(() => V933.pick('lock-04-lightning-footwork')); await snap('03-profile-avatar-locked');
await ev(() => V933.setTab('frame')); await snap('04-profile-frame');
await ev(() => V933.pick('f07-sapphire')); await wait(200);
await ev(() => document.querySelector('[data-v933-item="f07-sapphire"]').scrollIntoView({ block: 'center' }));
await snap('05-profile-frame-locked');
await ev(() => V933.openBond()); await snap('06-roulette');
await ev(() => { const q = [0.001, 0.41]; V933.rng = () => q.shift() ?? 0.5; V933.spin('free'); }); await snap('07-roulette-result-S', 3500);
await ev(() => { V933.closeResult(); const q = [0.3, 0.2]; V933.rng = () => q.shift() ?? 0.5; V933.spin('one'); V933.spinEnd(); }); await snap('08-roulette-result', 800);
await ev(() => { V933.closeResult(); let s = 7; V933.rng = () => (s = s * 16807 % 2147483647) / 2147483647; V933.spin('ten'); V933.spinEnd(); }); await snap('09-roulette-ten', 800);
await ev(() => { V933.closeResult('dex'); }); await snap('10-codex', 900);
await ev(() => { V933.showLover('a-06'); }); await snap('11-codex-profile', 700);
await ev(() => { UI.closeSheet(); V933.chat = []; V933.openTalk(); V933.setStyle('cnt'); }); await snap('12-coach-talk');
await ev(() => { V933.pickDay('people'); }); await wait(200);
await ev(() => { const b = document.querySelector('.v7-scene:last-child .v7-scene-body'); b.scrollTop = b.scrollHeight; }); await snap('13-today-card');
await home(); await ev(() => UI.go('player')); await snap('14-player-entry', 900);
await ev(() => V933.setAbil()); await wait(300);
await ev(() => document.querySelector('.v930-ptabs').scrollIntoView({ block: 'start' })); await snap('15-ability-passive');
await home(); await ev(() => v7Open('train')); await snap('16-train-entry', 900);
await ev(() => V933.openStaff()); await snap('17-staff', 3600);
await home(); await ev(() => v7Open('train')); await wait(300);
await ev(() => {
  V933.startRhythm('bag');
  const auto = () => { const r = V933.games().rh; if (!r) return; const e = performance.now() - r.t0;
    r.notes.forEach((n, i) => { if (!n.g && e >= n.at - (i % 5 === 4 ? 110 : 20)) V933.rhTap(n.ln); }); requestAnimationFrame(auto); };
  auto();
});
await snap('18-rhythm', 7000);
await p.waitForSelector('.v933-fin', { timeout: 20000 }); await snap('19-rhythm-result', 400);
await ev(() => { V933.closeResult(); S.wins = 14; V933.openTrial(); }); await snap('20-trial-info');
await ev(() => {
  if (!tierReady()) window.tierReady = () => true;
  V933.startTrial(); });
await wait(1400);
for (let i = 0; i < 17; i++) { await ev(() => V933.trTap()); await wait(60); }
await snap('21-trial', 0);
await p.waitForSelector('[data-v933-fail]', { timeout: 15000 }); await snap('22-trial-fail', 500);
await home(); await ev(() => v7Open('map')); await wait(800);
await ev(() => document.querySelector('.v933-region').scrollIntoView({ block: 'start' })); await snap('23-map-panel');
console.log('errors', g.errors, g.bad);
await g.close();
