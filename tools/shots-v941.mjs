// v9.41 화면 캡처 (390×844 · @2x) — node tools/shots-v941.mjs [출력폴더=docs/shots/v941]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter, visible, press } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || 'docs/shots/v941';
mkdirSync(OUT, { recursive: true });
const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
p.setDefaultTimeout(8000);
const snap = async (name, ms = 450) => { await wait(ms); await ev(() => document.getElementById('toastbox')?.classList.remove('on')); await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 86 }); console.log(name); };
/** 연출을 n 단계의 ms 지점에 세워 놓고 찍는다 */
const freeze = async (n, ms, name) => {
  await p.waitForFunction(n => V941_REVEAL.step === n, n, { polling: 'raf' });
  await ev(ms => { window.__st = window.setTimeout; document.querySelector('.v941-rv').getAnimations({ subtree: true }).forEach(a => { if (a.animationName === 'v941in') return a.finish(); a.pause(); a.currentTime = ms; }); }, ms);
  await snap(name, 250);
};
const slow = on => ev(on => { V941_REVEAL.STEP.splice(0, 3, ...(on ? [250, 9000, 9000] : [350, 550, 350])); }, on);

await createCharacter(p);
await ev(() => { S.money = 420000; S.age = 22; V933.openBond(); });
await snap('01-portal-normal', 700);
await ev(() => V941.pickCap('champion')); await snap('02-portal-gold', 500);
const S1 = () => { const q = [0.001, 0.05]; V933.rng = () => q.length ? q.shift() : 0.5; V941.draw(1); };
await slow(true); await ev(S1); await freeze(2, 420, '03-reveal-step2-crack-S');
await ev(() => V941_REVEAL.skip()); await wait(500); await p.click('[data-v941-ok]'); await wait(400);
await ev(() => { delete S.v933.owned['s-01']; V941_REVEAL.STEP.splice(0, 3, 50, 50, 9000); }); await ev(S1); await freeze(3, 190, '04-reveal-step3-burst-S');
await ev(() => V941_REVEAL.skip()); await slow(false); await snap('05-reveal-step4-card-S', 900);
await p.click('[data-v941-ok]'); await wait(500);
await ev(() => { const L = V933.DATA.lovers.items, o = S.v933.owned; for (const [t, n] of [['F', 6], ['E', 4], ['D', 2], ['C', 4], ['B', 5]]) { const l = L.filter(x => x.tier === t); o[l[0].id] = { n, aff: 40, at: 1 }; o[l[1].id] = { n: 1, aff: 10, at: 1 }; } S.v933.shards = 46; V933.setBond('fuse'); });
await snap('06-fusion-tab', 600);
await ev(() => { V933.setBond('wheel'); V941.info(); }); await snap('07-probability-popup', 500);
await ev(() => { UI.closeSheet(); V933.setBond('fuse'); V933.rng = () => 0.35; }); await p.click('[data-v941-fuse="B"]'); await p.waitForFunction(() => V941_REVEAL.step === 4); await snap('08-fusion-result', 900);
await p.click('[data-v941-ok]'); await wait(500);
/* 착용 글러브 색: 로비 */
await ev(() => { closeSheet(); v7CloseAllScenes(); S.gear.robe = 'robe0'; S.gear.glove = 'glove1'; renderHome(); }); await snap('09-equipped-glove-blue', 900);
await ev(() => { S.gear.glove = 'glove4'; beginMatch(makeOpponent(1), 1); M.opp.name = '연습 상대'; G2.view = 'match'; renderMatchStart(); });
for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await wait(150); }
await ev(() => { OV.innerHTML = ''; }); await p.waitForSelector('#fme .v940-rig .lay[data-p="guard"] .v941-gl'); await p.waitForFunction(() => V96.live);
await ev(() => { V96.R.op.cd = V96.R.op.dangerAt = 1e9; }); await snap('10-equipped-glove-gold-match', 300);
console.log('errors', g.errors, g.bad);
await g.close();
