// v9.43 화면 캡처 (390×844 · @2x) — node tools/shots-v943.mjs [출력폴더=docs/shots/v943]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter, visible, press } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || 'docs/shots/v943';
mkdirSync(OUT, { recursive: true });
const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
p.setDefaultTimeout(8000);
const snap = async name => {
  await ev(() => { document.getElementById('toastbox')?.classList.remove('on'); document.querySelectorAll('.v938-pop,.v938-hid').forEach(e => e.remove()); }); await wait(350);
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 86 }); console.log(name);
};
await createCharacter(p); await wait(2200);

await p.tap('.v7-lobby [data-v943-open]'); await wait(700); await snap('01-staff-sheet');
await ev(() => { S.money = 260000; V943.open(); }); await wait(600); await p.tap('[data-v943-hire=mitt]'); await wait(600); await p.tap('[data-v943-hire=manager]');
await ev(() => { S.v943.staff.mitt.months = 1; V943.open(); }); await wait(600); await snap('02-hired-mitt-manager');

/* 미트치기 결과: 실제 판정 → 점수 → 결과 화면을 그대로 지난다 */
await ev(() => { V943.close(); S.ap = 3; V934.store().mitt = {}; V933.startRhythm('rope'); if (V940.paused()) V940.closeGuide(); const rh = V933.games().rh; rh.combo = 0; cancelAnimationFrame(rh.raf);
  rh.notes.forEach((n, i) => { n.g = i % 9 === 8 ? 'good' : 'perfect'; rh.combo++; rh.best = Math.max(rh.best, rh.combo); V933.mittView.judge(rh, n, n.g, i + 1); });
  const good = rh.notes.filter(n => n.g === 'good').length; rh.done = true; V933.mittView.close(rh); V933.finishRhythm('rope', rh.notes.length - good, good, rh.best, true); });
await wait(1200); await snap('03-mitt-result-staff');

await ev(() => { V933.stopGames(); closeSheet(); V943.state().staff.cutman = { lv: 2, since: -9, months: 5 }; S.flags.auto = false; beginMatch(makeOpponent(1), 1); G2.view = 'match'; renderMatchStart(); });
for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await wait(150); }
await ev(() => { OV.innerHTML = ''; }); await p.waitForFunction(() => V96.live);
await ev(() => { M.myHp = 62; M.oppHp = 54; V96.R.op.cd = V96.R.op.dangerAt = 1e9; V96.R.op.windup = null; V96.R.t = V96.R.dur; }); await p.waitForFunction(() => M.betweenRounds);
await wait(900); await snap('04-corner-cutman');

await ev(() => { V943.state().staff.manager = { lv: 2, since: -9, months: 5 }; M.alive = false; M.result = 'win'; M.method = 'KO'; M.finished = true; UI.finishMatch(); });
await p.waitForSelector('[data-v943-cue=settle]'); await wait(1500); await snap('05-settlement-manager');
console.log('settle', await ev(() => V943.lastSettle), 'errors', g.errors, g.bad);
await g.close();
