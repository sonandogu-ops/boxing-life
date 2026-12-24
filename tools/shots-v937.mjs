// v9.37 화면 캡처 (390×844 · @2x) — node tools/shots-v937.mjs [출력폴더=docs/shots/v937] [이름 일부]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || 'docs/shots/v937', ONLY = process.argv[3] || '';
mkdirSync(OUT, { recursive: true });
const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
async function snap(name, ms = 500) {
  if (ONLY && !name.includes(ONLY)) return;
  await wait(ms);
  await ev(() => Promise.all([...document.images].filter(i => i.loading !== 'lazy').map(i => i.decode().catch(() => 0))));
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 86 });
  console.log(name);
}
const lobby = () => ev(() => { V933.stopGames(); closeSheet(); v7CloseAllScenes(); UI.tab = 'home'; renderHome(); });
const scroll = y => ev(y => { document.querySelector('.v7-scene-body').scrollTop = y; }, y);

await p.click('text=시작하기'); await wait(400);
await ev(() => { UI.birthDirect('KOR', '목포', 1); }); await snap('01-origin-select');
await p.reload({ waitUntil: 'networkidle' });
await createCharacter(p, { birth: { dec: 1 } }); await wait(4200);
await ev(() => { S.v931.idle.pending = 0; closeSheet(); renderHome(); }); await snap('02-lobby-banjiha', 3000);
await ev(() => { S.age = 23; S.months = 120; S.stage = 'adult'; S.wins = 14; S.koWins = 6; S.losses = 3; S.money = 12000000; S.fatigue = 12; S.motiv = 82; S.flags.graduated = true; save(); });
await lobby(); await ev(() => V937.open()); await ev(() => V937.setRegion('capital')); await snap('03-market-capital', 4500);
await scroll(9999); await snap('03b-market-lower', 300);
await ev(() => { V937.setRegion('local'); V937.ask(3); }); await snap('04-contract-jeonse', 600);
await ev(() => { closeSheet(); S.money = 460000000; V937.sign(3, 'local'); }); await wait(2600); await ev(() => { closeSheet(); V937.ask(5, 'seoul'); }); await snap('05-contract-buy', 600);
await ev(() => { closeSheet(); V937.sign(5, 'seoul'); }); await wait(2600); await ev(() => { closeSheet(); V937.invest('villa', 'local'); }); await scroll(9999); await snap('06-invest-slots', 500);
await lobby(); await snap('07-lobby-penthouse', 4200);
await ev(() => { v7Open('map'); }); await wait(700); await scroll(560); await snap('08-map-card', 500);
await lobby(); await ev(() => UI.go('room')); await snap('09-room-living', 700);
console.log('errors', g.errors, g.bad);
await g.close();
