// v9.54 화면 캡처 (390×844 · @2x PNG) — node tools/shots-v954.mjs [출력폴더=/workspace/downloads/boxing-v954-shots]
//   01 CH.5 칭호 「링 위의 계절」 해금 — 5-5 세계 타이틀 클리어만으로 칭호 배지 on · 44/44 · 5장 완료
//   02 에피소드 복구(수업 0 · 알바 2회 · 시험 2회) — partTime · scholarship 열림
//   03 에피소드 복구(오후 훈련 5회) — teacher · call 열림
//   04 5-6 엔딩 카드 — 조건 달성 뒤에도 그대로 볼 수 있다
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v954-shots';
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

  /* ------------------------------------------------------------------ 01 CH.5 칭호 해금 */
  await ev(() => {
    V946.stages.forEach(s => { if (s.ch < 5) S.v946.clear[s.id] = 1; });
    ['5-1', '5-2', '5-3', '5-4', '5-5'].forEach(id => { S.v946.clear[id] = 1; S.v946.paid[id] = 1; });
    S.name = '한태오'; S.age = 23; S.months = 120; S.ended = false;
    S.pro = true; S.proDebutDone = true; S.korTitle = 1; S.orientTitle = 1; S.worldTitle = 1;
    S.wins = 42; S.losses = 3; S.titles = 3; S.fans = 860;
    S.v946.titles = []; save();
    V946.epToggle(false);
    V946.open(); V946.tab(4);
  });
  await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
  await wait(350);
  await snap(p, '01-ch5-title-unlocked-390x844');
  /* 5-6 엔딩 행(보기 버튼 · 칭호 문구) 확인용 스크롤 컷 */
  await ev(() => { const d = document.querySelector('.v946-st[data-v946-st="5-6"]'); if (d) d.scrollIntoView({ block: 'center' }); });
  await snap(p, '01b-ch5-endcard-row-390x844');

  /* ------------------------------------------------------------------ 04 5-6 엔딩 카드 (같은 상태에서 보기) */
  await ev(() => { V946.tap('5-6'); });
  await p.waitForSelector('.overlay .sheet', { timeout: 5000 });
  await snap(p, '04-endcard-390x844');
  await ev(() => { closeSheet(); V946.open(); V946.tab(1); });

  /* ------------------------------------------------------------------ 02 에피소드 — partTime · scholarship */
  await ev(() => {
    closeSheet();
    S.age = 16; S.months = 15; S.injury = 0; S.fatigue = 78; S.job = false; S.school = 0;
    S.ev = {}; S.story = {}; S.trainCount.parttime = 2; S.flags.examKept = 2;
    S.wins = 1; S.losses = 0; S.titles = 0; S.fans = 3; S.pro = false; S.proDebutDone = false;
    S.korTitle = S.orientTitle = S.worldTitle = 0;
    S.v946 = { v: 2, mig: 1, clear: { '1-1': 1, '2-1': 1 }, paid: { '1-1': 1, '2-1': 1 }, pick: {}, lost: {}, titles: [] };
    save();
    V946.epToggle(true); V946.open(); V946.tab(1);
  });
  await wait(350);
  await ev(() => { const d = document.querySelector('.v946-eps'); if (d) d.scrollIntoView({ block: 'start' }); });
  await wait(200);
  await ev(() => { try { closeSheet(); V946.open(); V946.tab(1); const d = document.querySelector('.v946-eps'); if (d) d.scrollIntoView({ block: 'start' }); } catch (e) { } });
  await snap(p, '02-episodes-unlocked-390x844');

  /* ------------------------------------------------------------------ 03 에피소드 — teacher · call (오후 훈련 5회) */
  await ev(() => {
    S.school = 5; S.flags.examKept = 2; save();
    closeSheet(); V946.epToggle(true); V946.open(); V946.tab(1);
  });
  await wait(350);
  await ev(() => { const d = document.querySelector('.v946-eps'); if (d) d.scrollIntoView({ block: 'start' }); });
  await snap(p, '03-episodes-school-390x844');
} finally { await g.close(); }
