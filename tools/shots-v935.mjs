// v9.35 화면 캡처 (390×844 · @2x) — node tools/shots-v935.mjs [출력폴더=docs/shots/v935] [이름 일부]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || 'docs/shots/v935', ONLY = process.argv[3] || '';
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
await wait(600);
await wait(4200);                              /* 새 꾸미기 UNLOCK 토스트가 사라진 뒤에 찍는다 */

/* S급 도감 상세 — 호감도 50 (절반) / 100 (최대) */
await ev(() => { S.v933.partner = 's-01'; S.v933.owned['s-01'].aff = 50; V933.showLover('s-01'); });
await snap('01-s-lover-aff50', 700);
await ev(() => { S.v933.owned['s-01'].aff = 100; V933.showLover('s-01'); });
await snap('02-s-lover-aff100', 600);

/* F급 비교 — 호감도 100 이어도 전 능력치 +1 · 매달 동기 +2 · 훈련 효율 +0% */
await ev(() => { S.v933.partner = 'f-01'; S.v933.owned['f-01'].aff = 100; V933.showLover('f-01'); });
await snap('03-f-lover-compare', 600);

/* 선수 능력치·패시브 탭 — 막대 보정·OVR·곁의 사람 카드 */
await home();
await ev(() => { S.v933.partner = 's-01'; S.v933.owned['s-01'].aff = 50; save(); UI.go('player'); });
await wait(500);
await ev(() => V933.setAbil()); await wait(300);
await ev(() => document.querySelector('.v930-ptabs').scrollIntoView({ block: 'start' }));
await snap('04-player-abil-passive', 500);
console.log('errors', g.errors, g.bad);
await g.close();
