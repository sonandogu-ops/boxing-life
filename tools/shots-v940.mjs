// v9.40 화면 캡처 (390×844 · @2x) — node tools/shots-v940.mjs [출력폴더=docs/shots/v940]
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openGame, createCharacter, visible, press } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || 'docs/shots/v940';
mkdirSync(OUT, { recursive: true });
const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
p.setDefaultTimeout(8000);
const snap = async (name, ms = 450) => { await wait(ms); await ev(() => document.getElementById('toastbox')?.classList.remove('on')); await wait(250 * !/match-/.test(name)); await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 86 }); console.log(name); };
/** 방금 찍은 캡처에서 얼굴만 3배로 */
const face = async (from, name, id, dir = OUT) => {
  const r = await ev(id => { const l = [...document.querySelectorAll(`#${id} .v940-rig .lay`)].find(l => getComputedStyle(l).visibility === 'visible'), b = l.querySelector('img').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height * .25, w: b.width * .56 }; }, id);
  const q = await p.context().newPage(), src = 'data:image/jpeg;base64,' + readFileSync(`${dir}/${from}.jpg`).toString('base64'), w = Math.round(r.w);
  await q.setViewportSize({ width: w * 3, height: w * 3 });
  await q.setContent(`<meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;overflow:hidden"><img src="${src}" style="position:absolute;width:1170px;left:${-(r.x - w / 2) * 3}px;top:${-(r.y - w / 2) * 3}px">`);
  await q.screenshot({ path: `${OUT}/${name}.png`, scale: 'css' }); await q.close(); console.log(name);
};
const shut = async () => { for (let i = 0; i < 8 && await p.$('.v940-g'); i++) { await p.click('[data-v940-close="start"]'); await wait(300); } };
const home = () => ev(() => { try { v7CloseAct(); } catch (e) { } closeSheet(); document.querySelector('.v940-lvup')?.remove(); S.ap = 3; S.hp = 100; S.injury = 0; G2.view = 'game'; renderHome(); });

await createCharacter(p, { onStep: async s => { if (s === 'create') { await p.waitForSelector('[data-v938-custom]'); await snap('00-onboarding-profile-custom', 700); await p.click('[data-v938-custom]'); await snap('00b-onboarding-custom-open', 700); await ev(() => V938.closeLook(false)); await wait(700); } } });
await ev(() => { S.money = 180000; S.v940.guides = {}; S.v940.xp = V940.xpForLevel(4) + 105; S.v940.lv = S.v940.paid = 4; });
await home(); await wait(2600); await home(); await snap('01-lobby-xp', 900);
await ev(() => { UI.v910Job(V910.route().jobs.find(j => V910.jobOpen(j)).id); }); await snap('02-guide-job'); await shut();
await ev(() => { V914.skipJob(); }); await wait(2600); await home();
await ev(() => UI.v7Run('strength')); await snap('03-guide-mini'); await shut(); await snap('04-mini-help-button', 100);
await ev(() => V926.tgClose()); await home();
await ev(() => V933.startRhythm('bag')); await snap('05-guide-mitt'); await shut(); await ev(() => V933.quitGame());
await ev(() => V933.startTrial()); await snap('06-guide-trial'); await shut(); await ev(() => V933.quitGame()); await wait(700); await home();
await ev(() => { S.v940.xp = V940.xpForLevel(5) - 5; V940.addXp(30, '훈련'); }); await p.waitForSelector('.v940-lvup'); await snap('07-level-up', 900);
await home(); await ev(() => V933.openProfile()); await snap('08-profile-title', 800); await home();

/* 시합 */
await ev(() => { beginMatch(makeOpponent(1), 1); M.opp.name = '연습 상대'; G2.view = 'match'; renderMatchStart(); });
for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await wait(150); }
await ev(() => { OV.innerHTML = ''; }); await snap('09-guide-match', 700); await shut();
await p.waitForFunction(() => V96.live);
const near = (me, op) => ev(([me, op]) => { const R = V96.R; R.me.x = me; R.op.x = op; R.me.cd = R.me.stunT = R.op.stunT = R.op.guardT = 0; R.op.cd = R.op.dangerAt = 1e9; M.stamina = 100; M.oppHp = 78; M.myHp = 88; M.hyper = 60; S.v938 && document.querySelector('.v938-pop')?.remove(); }, [me, op]);
await near(34, 72); await snap('10-match-idle');
await near(40, 62); await ev(() => V96.api.punch('jab')); await p.waitForFunction(() => { const x = V96.R.me.punch; return !x || x.done; }, null, { polling: 'raf' }); await snap('11-match-my-jab', 25); await face('11-match-my-jab', '11b-opp-face-zoom', 'fopp');
await wait(700); await near(42, 54); await ev(() => V96.api.punch('upper')); await p.waitForFunction(() => { const x = V96.R.me.punch; return !x || x.done; }, null, { polling: 'raf' }); await snap('12-match-my-upper', 45);
await wait(800); await near(40, 58);
await ev(() => new Promise(ok => { M.pat = { id: 's', pool: ['잽'] }; let seen = 0; (function go() { const R = V96.R; if (R.op.windup) { seen = 1; R.op.cd = 1e9; } else if (seen) return ok(); else { R.op.aggr = 1; R.op.cd = 0; } requestAnimationFrame(go); })(); })); await snap('13-match-opponent-jab', 25); await face('13-match-opponent-jab', '13b-my-face-zoom', 'fme');
await wait(700); await near(34, 70); await ev(() => { M.hyper = 100; }); await snap('14-match-special-ready');
/* 라이벌 두 명도 피격 얼굴을 확대해 남긴다 */
for (const [i, r] of [['c', 'rival-a'], ['d', 'rival-b']]) {
  const tmp = mkdtempSync(join(tmpdir(), 'v940-'));
  await ev(r => { M.rival = { img: `assets/${r}.png`, tag: '라이벌', name: '강' }; M.hyper = 0; renderMatchStart(); }, r);
  for (let k = 0; k < 25 && !(await p.$(`#fopp img[src*="${r}-guard"]`)); k++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await wait(150); }
  await ev(() => { OV.innerHTML = ''; }); await p.waitForFunction(() => V96.live);
  await near(40, 62); await ev(() => V96.api.punch('jab')); await p.waitForFunction(() => { const x = V96.R.me.punch; return !x || x.done; }, null, { polling: 'raf' });
  await wait(25); await p.screenshot({ path: `${tmp}/hit.jpg`, type: 'jpeg', quality: 92 });
  await face('hit', `11${i}-${r}-face-zoom`, 'fopp', tmp); rmSync(tmp, { recursive: true });
}
console.log('errors', g.errors, g.bad);
await g.close();
