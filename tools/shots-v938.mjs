// v9.38 화면 캡처 (390×844 · @2x) — node tools/shots-v938.mjs [출력폴더=docs/shots/v938] [이름 일부]
import { mkdirSync } from 'node:fs';
import { openGame, createCharacter, press } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || 'docs/shots/v938', ONLY = process.argv[3] || '';
mkdirSync(OUT, { recursive: true });
const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page, wait = ms => p.waitForTimeout(ms), ev = (f, a) => p.evaluate(f, a);
async function snap(name, ms = 500, fullPage = false) {
  if (ONLY && !name.includes(ONLY)) return;
  await wait(ms);
  await ev(() => Promise.all([...document.images].filter(i => i.loading !== 'lazy').map(i => i.decode().catch(() => 0))));
  await p.screenshot({ path: `${OUT}/${name}.jpg`, type: 'jpeg', quality: 86, fullPage });
  console.log(name);
}
await p.click('text=시작하기'); await wait(400);
await ev(() => { UI.birthDirect('KOR', '목포', 2); }); await snap('01-birth');
await p.click('[data-v938-more] summary'); await snap('02-birth-details', 300, true);
await p.reload({ waitUntil: 'networkidle' });
await createCharacter(p, { birth: { city: '부산', dec: 4 }, keepIntro: true, onStep: async s => { if (s === 'create') await snap('03-onboarding'); } });
await p.waitForSelector('[data-v938-tut="1"]'); await snap('04-tutorial-1', 900);
await press(p, 'UI.v938TutNext()'); await snap('05-tutorial-2'); await press(p, 'UI.v938TutNext()'); await snap('06-tutorial-3');
await press(p, 'UI.v938TutNext()'); await p.waitForSelector('[data-v938-cut]'); await snap('07-ch1-interview', 900);
await press(p, 'UI.v938Cut(2)'); await press(p, 'UI.v938CutEnd()'); await wait(400);
await ev(() => { V938.openCut('permit', 'lobby'); }); await snap('08-ch2-permit', 900);
await press(p, 'UI.v938Cut(1)'); await snap('09-ch2-permit-result'); await press(p, 'UI.v938CutEnd()');
await wait(800); await p.click('[data-v938-tip="ap"]'); await snap('10-term-tooltip', 300);
await p.click('[data-v938-tip="ap"]'); await ev(() => UI.v93Chapters()); await snap('11-chapter-replay');
await ev(() => { closeSheet(); V938.unlock('mitt'); }); await snap('12-hidden-popup', 1100);
await wait(4000); await ev(() => V933.openAbil()); await wait(500); await ev(() => document.querySelector('[data-v938-badge]').scrollIntoView({ block: 'center' })); await snap('13-hidden-badge');
console.log('errors', g.errors, g.bad);
await g.close();
