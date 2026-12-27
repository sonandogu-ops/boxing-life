// v9.46b 화면 캡처 (390×844 · @2x PNG) — node tools/shots-v946b.mjs [출력폴더]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v946b-shots';
mkdirSync(OUT, { recursive: true });
const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
async function snap(name, ms = 450) {
  await wait(ms);
  await ev(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0))));
  await p.screenshot({ path: `${OUT}/${name}.png`, type: 'png' });
  console.log(name);
}
await createCharacter(p);
await wait(700);
await ev(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
await wait(300);

/* 01 — 스토리 보드: 1-1~1-3 완료 · 1-4 진행 중(지금) 상태 */
await ev(() => {
  const v = S.v946; ['1-1', '1-2', '1-3'].forEach(id => { v.clear[id] = 1; v.paid[id] = 1; });
  S.v938.cut = { interview: 1, glove: 1 }; save();
  V946.open(); V946.tab(0);
});
await p.waitForSelector('.v946[data-v946="1"]');
await snap('01-story-map-wood-390x844', 600);

/* 02~04 — CH.1 첫 면담을 처음부터: 한 턴씩 탭 → 질문 뒤 선택지 → 선택 직후 관장님 반응 */
await ev(() => {
  S.v938.cut = {}; S.v946 = { v: 1, mig: 1, clear: {}, paid: {}, pick: {}, lost: {}, titles: [] };
  S.money = 50000; S.fans = 10; S.trust = 20; S.motiv = 40; S.fatigue = 30; save();
  closeSheet(); V946.open(); V946.tab(0);
});
await p.waitForSelector('.v946[data-v946="1"]');
await ev(() => V946.tap('1-1'));
await p.waitForSelector('.v938-cut[data-v938-cut="interview"]');
await snap('02-cutscene-turn1-390x844', 500);

let taps = 0;
while (!(await p.locator('[data-v938-opt]').count()) && taps < 12) { await p.click('.v938-cut .hd'); await wait(60); taps++; }
await snap('03-cutscene-pick-390x844', 350);

await p.click('[data-v938-opt="0"]'); await wait(120);
await p.click('.v938-cut .hd'); await wait(80);        /* 관장님 첫 반응 턴 */
await wait(4700);                                      /* 히든 특성 안내가 사라진 뒤 */
await snap('04-cutscene-reply-390x844', 200);
console.log('taps', taps, 'errors', g.errors, g.bad);
await g.close();
