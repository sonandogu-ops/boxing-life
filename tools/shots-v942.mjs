// v9.42 화면 캡처 (390×844 · @2x) — node tools/shots-v942.mjs [출력폴더=docs/shots/v942]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter, visible, press } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || 'docs/shots/v942';
mkdirSync(OUT, { recursive: true });
const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
p.setDefaultTimeout(8000);
/** 조건이 맞는 프레임에서 시합 시계를 세우고 찍는다 — 찍는 동안 장면이 지나가지 않게 */
const snap = async (name, cond, arg) => {
  if (cond) await p.waitForFunction(cond, arg, { polling: 'raf' });
  await ev(() => { document.getElementById('toastbox')?.classList.remove('on'); document.querySelector('.v938-pop')?.remove(); window.__t = V96.R.t; });
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 86 }); console.log(name, JSON.stringify(await ev(() => V942.state())));
};
await createCharacter(p);
await ev(() => { S.flags.auto = false; beginMatch(makeOpponent(1), 1); M.opp.name = '연습 상대'; G2.view = 'match'; renderMatchStart(); });
for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await wait(150); }
await ev(() => { OV.innerHTML = ''; });
await p.waitForFunction(() => V96.live);
await wait(300);
const set = (me, op, o = {}) => ev(([me, op, o]) => { const R = V96.R; R.v942 = null; R.t = 9; R.ev = []; R.me.x = me; R.op.x = op; R.me.cd = R.me.stunT = R.op.stunT = R.op.guardT = R.me.counterUntil = 0; R.op.windup = R.me.punch = null; R.op.cd = R.op.dangerAt = 1e9; V931.chanceCd = Date.now() + 1e7; M.stamina = 100; M.oppHp = 78; M.myHp = 88; M.hyper = 60; M.combo = 0; M.v922.opStam = 100; V96.slow = 0; Object.assign(M, o); V942.setStyle('in'); }, [me, op, o]);

await set(36, 70); await snap('01-ai-approach', () => V942.state().dir < 0 && V942.state().gap < 21);
await wait(300); await set(48, 60); await ev(() => { V96.R.op.stunT = V96.R.w + 2; V96.api.punch('upper'); }); await snap('02-knockback-retreat', () => V942.lastKnock?.kind === 'upper' && V96.R.op.x > 62.8);
await wait(900); await set(68, 83, { oppHp: 40 }); await ev(() => { V96.R.op.stunT = V96.R.w + 2; V96.api.punch('hook'); }); await snap('03-corner-trap', () => V942.state().cornerOp && document.querySelector('[data-v942-corner=op]'));
await wait(900); await set(42, 58); await ev(() => V942.telegraph('hook')); await snap('04-telegraph', () => V942.state().tell?.left < 0.33);
await wait(900); await set(44, 56); await ev(() => V942.telegraph('upper')); await p.waitForFunction(() => V942.state().tell?.left < 0.2, null, { polling: 'raf' });
await ev(() => { V96.api.guard(); }); await p.waitForFunction(() => V942.lastParry?.ok, null, { polling: 'raf' }); await ev(() => { V96.api.release(); V96.api.punch('hook'); });
await snap('05-perfect-counter', () => V942.lastHit?.parry);
console.log('hit', await ev(() => V942.lastHit), 'errors', g.errors, g.bad);
await g.close();
