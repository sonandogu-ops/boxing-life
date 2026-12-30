// v9.55 화면 캡처 (390×844 · @2x PNG) — node tools/shots-v955.mjs [출력폴더=/workspace/downloads/boxing-v955-shots]
//   01 알바 목록 카드의 복싱 감각 배지 (⚡ 순발력 / 💥 파워 / 👁️ 회피)
//   02 미니게임 진행 화면 배너의 훈련 태그 (🥊 순발력 훈련 겸용)
//   03 결과 영수증의 복싱 감각 보너스 줄 + 등급별 복싱 멘트 1줄
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v955-shots';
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
  await ev(() => { try { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); } catch (e) { } });
  await wait(250);

  /* ------------------------------------------------------------------ 01 알바 목록 배지 */
  await ev(() => {
    closeSheet();
    S.age = 19; S.ap = 5; S.injury = 0; S.fatigue = 0; S.v910.jobs = 0; save();
    UI.pickTraining(); UI.v8TrainTab('job');
  });
  await p.waitForSelector('.v8-card.v950-jc [data-v955-badge]', { timeout: 5000 });
  await wait(500);
  /* 카드 목록(복싱 감각 배지)이 한눈에 보이도록 그리드를 화면 위쪽으로 */
  await ev(() => { const gr = document.querySelector('.v8-grid'); if (gr) gr.scrollIntoView({ block: 'start' }); const ov = document.getElementById('overlay'); if (ov) ov.scrollTop = Math.max(0, ov.scrollTop - 54); });
  await wait(200);
  await snap(p, '01-job-list-badges-390x844');

  /* ------------------------------------------------------------------ 02 미니게임 훈련 태그 */
  await ev(() => {
    closeSheet();
    S.age = 16; S.ap = 5; S.injury = 0; S.fatigue = 0; S.money = 30000; S.stats.spd = 18.4;
    S.v910.jobs = 0; S.v950.hint.serve = 1; save();
    V950.setRoll(0.99); UI.v910Job('kr_conv');
  });
  await p.waitForSelector('#v950sheet .v950-ban [data-v955-mtag]', { timeout: 5000 });
  await wait(180);
  await ev(() => { V950.pick(V950.job.order); V950.pick(V950.job.order); });
  await wait(80);
  await snap(p, '02-minigame-boxing-tag-390x844', 120);

  /* ------------------------------------------------------------------ 03 영수증 복싱 보너스 + 멘트 */
  await ev(() => {
    let guard = 0;
    while (V950.job && !V950.job.done && guard++ < 20) V950.pick(V950.job.order);
  });
  await p.waitForSelector('.v950-rc-rows [data-v955-boxrow]', { timeout: 5000 });
  await snap(p, '03-job-receipt-boxing-bonus-390x844', 250);
} finally { await g.close(); }
