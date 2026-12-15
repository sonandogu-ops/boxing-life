// 아바타 머리색 레이어 블렌드 방식 비교
import fs from 'node:fs';
import path from 'node:path';
import { openGame, completeCreate, birthStep, press } from '../tests/e2e/flow.mjs';
const out = '/workspace/work/avtest';
fs.mkdirSync(out, { recursive: true });
const g = await openGame({ deviceScaleFactor: 3 });
const p = g.page;
await p.waitForTimeout(450);
await p.click('text=시작하기');
await p.waitForTimeout(500);
await birthStep(p, { country: 'KOR', city: '목포', dec: 6 });
await completeCreate(p);
await p.waitForTimeout(600);
const variants = [
  { n: 'A-color-66', css: 'mix-blend-mode:color;opacity:.66' },
  { n: 'B-color-95', css: 'mix-blend-mode:color;opacity:.95' },
  { n: 'C-hue-90', css: 'mix-blend-mode:hue;opacity:.9' },
  { n: 'D-overlay-60', css: 'mix-blend-mode:overlay;opacity:.6;filter:saturate(1.6) brightness(1.15)' },
  { n: 'E-soft-70', css: 'mix-blend-mode:soft-light;opacity:.7;filter:saturate(2) brightness(1.5)' },
  { n: 'F-color+screen', css: 'mix-blend-mode:color;opacity:.8;box-shadow:inset 0 0 30px rgba(217,166,58,.55)' }
];
for (const hair of [4, 2, 1]) {
  await p.evaluate((hair) => { S.look.hair = hair; S.look.skin = 1; save(); renderHome(); }, hair);
  await p.waitForTimeout(300);
  for (const v of variants) {
    await p.evaluate(({ css, hair }) => {
      const av = document.querySelector('.v7-av');
      av.querySelectorAll('.test-hv').forEach(e => e.remove());
      const sp = document.createElement('span');
      sp.className = 'test-hv';
      sp.style.cssText = 'position:absolute;left:4%;right:4%;top:-3%;height:56%;pointer-events:none;border-radius:46% 46% 40% 40%/52% 52% 34% 34%;' +
        'background:radial-gradient(58% 64% at 50% 26%,' + (hair === 4 ? '#d9a63a' : hair === 2 ? '#8a3b27' : '#d8dbe3') + ' 0%,' + (hair === 4 ? '#d9a63a' : hair === 2 ? '#8a3b27' : '#d8dbe3') + ' 62%,transparent 100%);' + css;
      av.appendChild(sp);
    }, { css: v.css, hair });
    await p.waitForTimeout(120);
    const el = await p.$('.v7-av');
    await el.screenshot({ path: path.join(out, 'h' + hair + '-' + v.n + '.png') });
  }
  // 원본(레이어 없음)
  await p.evaluate(() => document.querySelector('.v7-av').querySelectorAll('.test-hv').forEach(e => e.remove()));
  const el = await p.$('.v7-av');
  await el.screenshot({ path: path.join(out, 'h' + hair + '-orig.png') });
}
await g.close();
console.log('done');
