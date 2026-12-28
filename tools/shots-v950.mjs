// v9.50 화면 캡처 (390×844 · @2x PNG) — node tools/shots-v950.mjs [출력폴더]
//   01 알바 목록 — 권역 배경 · 분류 배지 · 숙련도 스트립
//   02 주문·서빙 미니게임 / 03 타이밍 작업 / 04 분류·스피드
//   05 결과 영수증 / 06 알바 중 인연 조우 (선택지)
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v950-job-shots';
mkdirSync(OUT, { recursive: true });
const V = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

async function snap(p, name, ms = 450) {
  await p.waitForTimeout(ms);
  await p.evaluate(() => Promise.all([...document.images].map((i) => (i.decode ? i.decode().catch(() => 0) : 0))));
  await p.screenshot({ path: `${OUT}/${name}.png`, type: 'png' });
  console.log(name);
}

const g = await openGame(V);
const p = g.page;
try {
  await createCharacter(p, { birth: { dec: 6 } });
  await p.evaluate(() => {
    S.age = 19; S.ap = 5; S.money = 128400; S.fatigue = 14; S.v910.jobs = 0; S.stats.tec = 12;
    S.v950 = { v: 1, m: { serve: { xp: 34, runs: 2 }, timing: { xp: 18, runs: 1 }, sort: { xp: 12, runs: 1 } }, hint: {}, encPity: 0, encTotal: 0, encNext: 0 };
    save(); renderHome();
  });

  /* 01 알바 목록 */
  await p.evaluate(() => { UI.pickTraining(); UI.v8TrainTab('job'); });
  await p.waitForTimeout(700);
  await p.evaluate(() => { const b = document.querySelector('.v7-scene-body'); if (b) b.scrollTop = 318; });
  await snap(p, '01-job-list-bg-390x844', 450);

  /* 02 주문·서빙 (콤보 ×2 상태) */
  await p.evaluate(() => { closeSheet(); S.ap = 5; S.v950.hint.serve = 1; save(); V950.setRoll(0.99); UI.v910Job('kr_conv'); });
  await p.waitForTimeout(600);
  await p.evaluate(() => { V950.pick(V950.job.order); V950.pick(V950.job.order); });
  await snap(p, '02-minigame-serve-390x844', 140);
  await p.evaluate(() => { if (V950.job && !V950.job.done) V950.skipJob(); });
  await p.waitForTimeout(200);

  /* 05 결과 영수증 (주문·서빙 6/6 · Lv.2 숙련 +3%) */
  await p.evaluate(() => {
    closeSheet(); S.ap = 5; S.money = 128400; S.fatigue = 14; save(); V950.setRoll(0.99); UI.v910Job('kr_conv');
    let n = 0; while (V950.job && !V950.job.done && n++ < 20) V950.pick(V950.job.order);
  });
  await p.waitForTimeout(200);
  await snap(p, '05-job-result-receipt-390x844', 450);
  await p.evaluate(() => closeSheet());

  /* 03 타이밍 작업 (바늘이 금색 칸 안에 있을 때) */
  await p.evaluate(() => { S.ap = 5; S.money = 128400; S.fatigue = 14; S.v950.hint.timing = 1; save(); V950.setRoll(0.99); UI.v910Job('kr_flyer'); });
  await p.waitForTimeout(600);
  await p.waitForFunction(() => V950.job && !V950.job.waiting && V950.job.round === 0 && Math.abs(V950.job.pos - 0.5) < 0.055, null, { timeout: 5000 });
  await snap(p, '03-minigame-timing-390x844', 20);
  await p.evaluate(() => { if (V950.job && !V950.job.done) V950.skipJob(); });
  await p.waitForTimeout(150);
  await p.evaluate(() => closeSheet());

  /* 04 분류·스피드 (콤보 ×2 상태) */
  await p.evaluate(() => { S.ap = 5; S.money = 128400; S.fatigue = 14; S.v950.hint.sort = 1; save(); V950.setRoll(0.99); UI.v910Job('kr_mart'); });
  await p.waitForTimeout(600);
  await p.evaluate(() => { for (let i = 0; i < 2; i++) { const it = V950.job.queue[V950.job.idx]; V950.sortSide(it.s); } });
  await snap(p, '04-minigame-sort-390x844', 140);
  await p.evaluate(() => { if (V950.job && !V950.job.done) V950.skipJob(); });
  await p.waitForTimeout(150);
  await p.evaluate(() => closeSheet());

  /* 06 알바 중 인연 조우 — c-01 강미나(편의점 야간 알바생)만 미보유로 남겨 확정 조우 */
  await p.evaluate(() => {
    closeSheet();
    try { V933.data(); } catch (e) { }
    const pool = V950.eligiblePool();
    pool.forEach((l) => { if (l.id !== 'c-01') S.v933.owned[l.id] = { n: 1, aff: 10, at: 0 }; });
    S.v950.hint.serve = 1; S.v950.encTotal = 1; S.v950.encPity = 0; S.v950.encNext = 0;
    S.ap = 5; S.money = 128400; S.fatigue = 14; save();
    V950.setRoll(0.99); V950.forceEncounter(); UI.v910Job('kr_conv');
    let n = 0; while (V950.job && !V950.job.done && n++ < 20) V950.pick(V950.job.order);
  });
  await p.waitForTimeout(550);
  await p.evaluate(() => { V950.encTap(); V950.encTap(); V950.encTap(); });
  await snap(p, '06-job-lover-encounter-390x844', 450);

  console.log('errors', JSON.stringify(g.errors), 'bad', JSON.stringify(g.bad));
} finally { await g.close(); }
