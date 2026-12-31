// v9.47b 화면 캡처 (390×844 · @2x PNG) — node tools/shots-v947b.mjs [출력폴더=/workspace/downloads/boxing-v947b-shots]
//   01 CH.6 보드 — 7장 탭 · 루트별 칸(정통 챔피언) · 다른 인생의 길 11개
//   02 6-0 루트 게이트 「챔피언의 갈림길」 — 3대 루트 선택지(코치 조건 hint 포함)
//   03 엔딩 6종 도감 — 달성/미달성 · 귀인 4인 블록
//   04 7-7 엔딩 카드 — 「불패의 챔피언」
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v947b-shots';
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

  const base = (route) => ev((route) => {
    const V = V946;
    S.v946.clear = {}; S.v946.paid = {}; S.v946.titles = [];
    V.stages.forEach(s => { if (s.ch < 5) { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; } });
    ['5-1', '5-2', '5-3', '5-4', '5-5'].forEach(id => { S.v946.clear[id] = 1; S.v946.paid[id] = 1; });
    S.v947 = undefined;
    S.name = '한태오'; S.age = 24; S.months = 132; S.ended = false;
    S.pro = true; S.proDebutDone = true; S.korTitle = 1; S.orientTitle = 1; S.worldTitle = 1;
    S.wins = 18; S.losses = 3; S.titles = 3; S.fans = 240; S.trust = 80; S.money = 640000; S.fatigue = 32; S.injury = 0;
    S.sparCount = 5; S.defenses = 1; S.v926 = S.v926 || {}; S.v926.defenses = { world: 1 };
    S.v933 = S.v933 || {}; S.v933.partner = ''; S.v933.owned = {}; S.love = null; S.married = false;
    S.story = {}; S.ev = {}; ensureState(S);
    if (route) S.v947.route = route;
    save();
    V946.epToggle(false); V946.open(); V946.tab(5);
  }, route);

  /* ---------------------------------------------------------------- 02 게이트 선택지 (루트 전 상태) */
  await base('');
  await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
  await wait(350);
  await ev(() => { V946.tap('6-0'); });
  await p.waitForSelector('.overlay .sheet', { timeout: 5000 });
  await wait(250);
  await ev(() => { const sh = document.querySelector('.overlay .sheet'); if (sh) { const chs = sh.querySelectorAll('.choice'); if (chs.length) chs[chs.length - 1].scrollIntoView({ block: 'end' }); } });
  await wait(400);
  await ev(() => { const t = document.getElementById('toastbox'); if (t) t.classList.remove('on'); });
  await wait(150);
  await p.screenshot({ path: `${OUT}/02-route-gate-choices-390x844.png`, type: 'png' });
  console.log('02-route-gate-choices-390x844');
  await ev(() => { closeSheet(); V946.open(); });
  await wait(200);

  /* ---------------------------------------------------------------- 01 CH.6 보드 (정통 챔피언 루트) */
  await base('champ');
  await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
  await ev(() => {
    S.v946.clear['6-0'] = 1; S.v946.paid['6-0'] = 1;
    S.v946.clear['6-1'] = 1; S.v946.paid['6-1'] = 1;
    S.v946.clear['6-2'] = 1; S.v946.paid['6-2'] = 1;
    S.v946.pick['6-2'] = { i: 0, l: '관장님 몫은 제대로 챙긴다' };
    S.v946.clear['6-3'] = 1; S.v946.paid['6-3'] = 1;
    S.v946.pick['6-3'] = { i: 0, l: '사우나에서 땀을 뺀다' };
    S.v947.endings = { season: 1 };
    save(); V946.tab(5);
  });
  await wait(300);
  await snap(p, '01-ch6-board-champ-route-390x844');

  /* ---------------------------------------------------------------- 03 엔딩 6종 도감 (펼침) */
  await ev(() => {
    S.v946.clear['7-5'] = 1; S.v946.paid['7-5'] = 1;
    S.v946.clear['7-6'] = 1; S.v946.paid['7-6'] = 1;
    S.v946.clear['7C-3'] = 1; S.v946.paid['7C-3'] = 1;
    S.v946.clear['7I-3'] = 1; S.v946.paid['7I-3'] = 1;
    S.v947.endings = { coach: 1, comeback: 1, unbeaten: 1, season: 1, family: 1 };
    S.v947.know = { foot: 1, counter: 1, pace: 1 }; S.v947.mentor = { foot: 1, counter: 1, pace: 1 };
    S.v947.nights = 0; S.v947.lead = 0; S.v947.cwins = 0;
    save(); v7Refresh();
  });
  await wait(250);
  await ev(() => {
    document.querySelectorAll('.v947-dex').forEach(d => { d.open = true; });
    const d = document.querySelector('[data-v947-dex]');
    if (d) d.scrollIntoView({ block: 'start' });
  });
  await wait(350);
  await snap(p, '03-ending-dex-6-390x844');

  /* ---------------------------------------------------------------- 04 7-7 엔딩 카드 「불패의 챔피언」 */
  await ev(() => {
    const d = document.querySelector('.v947-dex'); if (d) d.open = false;
    document.querySelector('.v7-scene-body').scrollTop = 0;
    V946.tap('7-7');
  });
  await p.waitForSelector('.overlay .sheet', { timeout: 5000 });
  await snap(p, '04-ending-card-unbeaten-390x844');
  await ev(() => closeSheet());

  if (g.errors.length || g.bad.length) console.log('ERRORS', g.errors, g.bad);
} finally {
  await g.close();
}
