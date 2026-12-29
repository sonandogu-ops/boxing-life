// v9.53 화면 캡처 (390×844 · @2x PNG) — node tools/shots-v953.mjs [출력폴더=/workspace/downloads/boxing-v953-shots]
//   01 알바 목록 — v9.53 시급/피로(권역 압축 · 열위 잡 정리) · 성인 로비 알바가 고르는 최고 시급 잡
//   02 시합 상대 OVR — level 4 상대가 내 OVR 을 따라온다(상대 OVR vs 내 OVR · 예상 승률)
//   03 한 달 살림(성인) — 성인 월급 + 생활비 180,000원 · 스태프 월급 Lv.2 1.5배
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v953-shots';
mkdirSync(OUT, { recursive: true });
const V = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

async function snap(p, name, ms = 300) {
  await p.waitForTimeout(ms);
  await p.evaluate(() => { const t = document.getElementById('toastbox'); if (t) t.classList.remove('on'); });
  await p.waitForTimeout(160);
  await p.evaluate(() => Promise.all([...document.images].map((i) => (i.decode ? i.decode().catch(() => 0) : 0))));
  await p.screenshot({ path: `${OUT}/${name}.png`, type: 'png' });
  console.log(name);
}

const g = await openGame(V);
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
try {
  await createCharacter(p, { birth: { dec: 6 } });
  await wait(250);

  /* ------------------------------------------------------------------ 01 알바 목록 */
  await ev(() => {
    S.age = 19; S.stage = 'adult'; S.months = 76; S.ap = 5; S.money = 128400; S.fatigue = 14; S.v910.jobs = 0;
    S.stats = { pow: 52, spd: 50, sta: 48, tec: 46, def: 44 }; save(); renderHome();
  });
  await ev(() => { UI.pickTraining(); UI.v8TrainTab('job'); });
  await wait(700);
  await ev(() => { document.querySelectorAll('.v8-pop,.v8-tip').forEach(n => n.remove()); });
  await snap(p, '01-job-list-v953-390x844', 600);
  await ev(() => { try { closeSheet(); } catch (e) { } });

  /* ------------------------------------------------------------------ 02 상대 OVR (지도 · 도전 상대 OVR/예상 승률 · level 4 상대 미리보기) */
  await ev(() => {
    S.age = 22; S.months = 108; S.stage = 'adult'; S.pro = true; S.proDebutDone = true;
    STAT_KEYS.forEach(k => { S.stats[k] = 88; }); save(); renderHome();
    const oldR = Math.random; Math.random = function () { return 0.5; };   /* v9.53 상대 OVR 이 화면에 보이도록 한 표본 고정 */
    const o = makeOpponent(4); Math.random = oldR;
    window.__v953shot = { opp: Math.round(rating(o)), me: ovrOf() };
    try { UI.v930Map(); } catch (e) { }
  });
  await snap(p, '02-opponent-ovr-map-390x844', 600);
  console.log('  shot', JSON.stringify(await ev(() => window.__v953shot)));
  await ev(() => { try { closeSheet(); } catch (e) { } try { V7 && V7.closeAll && V7.closeAll(); } catch (e) { } try { v7CloseAllScenes(); } catch (e) { } G2.view = 'game'; renderHome(); });

  /* ------------------------------------------------------------------ 03 한 달 살림 (성인) + 스태프 월급 */
  await ev(() => {
    S.age = 22; S.months = 108; S.stage = 'adult'; S.pro = true; S.korTitle = 1; S.fans = 3200;
    S.promoter = { id: 'hanbit', name: '한빛 프로모션', sign: 1, purse: 58, sponsor: 60000, signedAt: 80, patience: 3 };
    S.money = 1250000; S.v943 = S.v943 || {}; S.v943.staff = { mitt: { lv: 2, since: 100, months: 2 } };
    save(); UI.v93Money();
  });
  await snap(p, '03-adult-ledger-staff-390x844', 450);
  await ev(() => { try { closeSheet(); } catch (e) { } V943.open(); });
  await snap(p, '04-staff-pay-lv2-390x844', 450);
  console.log('errors', JSON.stringify(g.errors), JSON.stringify(g.bad));
} catch (e) { console.log('ERR', e.message); }
await g.close();
