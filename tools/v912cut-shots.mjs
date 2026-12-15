// v9.12 검증 캡처 — 복장 내장 글러브·신발 도려내기(겹침 0) 확인용
// 사용: node tools/v912cut-shots.mjs [out=/workspace/downloads/boxing-v910-cutout]
import fs from 'node:fs';
import path from 'node:path';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const out = process.argv[2] || '/workspace/downloads/boxing-v910-cutout';
fs.mkdirSync(out, { recursive: true });
const shot = (p, name) => p.screenshot({ path: path.join(out, name + '.png') });

async function boot() {
  const g = await openGame({ deviceScaleFactor: 2 });
  const p = g.page;
  await p.waitForTimeout(450);
  await createCharacter(p);
  await p.waitForTimeout(600);
  return { g, p };
}

/* A. 기본 로비 */
{
  const { g, p } = await boot();
  await shot(p, '01-lobby-default');
  const info = await p.evaluate(() => ({ gear: S.gear, look: S.look }));
  console.log('lobby', JSON.stringify(info));
  await g.close();
}

/* B. 네 조합 — 전신(1.35배) · 얼굴 · 글러브 확대 · 발 확대 */
const combos = [
  { n: 'default', gear: { robe: 'robe0', glove: 'glove0', shoe: 'shoe0', hair: 'hair0' } },
  { n: 'uniform-white', gear: { robe: 'robe2', glove: 'glove5', shoe: 'shoe5', hair: 'hair2' } },
  { n: 'coat-black', gear: { robe: 'robe3', glove: 'glove8', shoe: 'shoe8', hair: 'hair4' } },
  { n: 'gold-champ', gear: { robe: 'robe4', glove: 'glove4', shoe: 'shoe4', hair: 'hair1' } }
];
{
  const { g, p } = await boot();
  for (const c of combos) {
    await p.evaluate((c) => {
      S.gear = Object.assign({}, S.gear, c.gear);
      S.gearOwned = S.gearOwned || {};
      Object.keys(c.gear).forEach(k => { S.gearOwned[c.gear[k]] = 1; });
      if (c.gear.hair) S.look.hair = parseInt(c.gear.hair.replace('hair', ''), 10) || 0;
      save();
      document.querySelectorAll('#dbg910').forEach(n => n.remove());
      const host = document.createElement('div');
      host.id = 'dbg910';
      host.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;width:300px;height:520px;background:#20242a';
      host.style.transform = 'scale(1.35)';
      host.style.transformOrigin = 'top left';
      host.innerHTML = artOf2({});
      document.body.appendChild(host);
    }, c);
    const el = await p.$('#dbg910');
    await el.screenshot({ path: path.join(out, '10-rig-' + c.n + '.png') });
    const clip = await p.evaluate(() => {
      const a = document.querySelector('#dbg910 .art-anim').getBoundingClientRect();
      return { x: a.x, y: a.y, w: a.width, h: a.height };
    });
    await p.screenshot({ path: path.join(out, '11-face-' + c.n + '.png'), clip: { x: clip.x + clip.w * 0.12, y: clip.y + clip.h * 0.10, width: clip.w * 0.76, height: clip.h * 0.26 } });
    await p.screenshot({ path: path.join(out, '12-gloves-' + c.n + '.png'), clip: { x: clip.x + clip.w * 0.02, y: clip.y + clip.h * 0.33, width: clip.w * 0.96, height: clip.h * 0.24 } });
    await p.screenshot({ path: path.join(out, '13-feet-' + c.n + '.png'), clip: { x: clip.x + clip.w * 0.02, y: clip.y + clip.h * 0.74, width: clip.w * 0.96, height: clip.h * 0.26 } });
  }
  console.log('combos', JSON.stringify(g.errors || []));
  await g.close();
}

/* C. 교차 조합(다른 복장 + 다른 글러브·신발) — 겹침이 생기는지 눈으로 확인 */
{
  const { g, p } = await boot();
  const cross = [
    { n: 't1-gold-blackboot', gear: { robe: 'robe0', glove: 'glove4', shoe: 'shoe3', hair: 'hair0' } },
    { n: 't5-whitesneak', gear: { robe: 'robe4', glove: 'glove2', shoe: 'shoe0', hair: 'hair4' } },
    { n: 's4-bluehightop', gear: { robe: 'robe8', glove: 'glove1', shoe: 'shoe1', hair: 'hair3' } }
  ];
  for (const c of cross) {
    await p.evaluate((c) => {
      S.gear = Object.assign({}, S.gear, c.gear);
      S.gearOwned = S.gearOwned || {};
      Object.keys(c.gear).forEach(k => { S.gearOwned[c.gear[k]] = 1; });
      save();
      document.querySelectorAll('#dbg910').forEach(n => n.remove());
      const host = document.createElement('div');
      host.id = 'dbg910';
      host.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;width:300px;height:520px;background:#20242a';
      host.style.transform = 'scale(1.35)';
      host.style.transformOrigin = 'top left';
      host.innerHTML = artOf2({});
      document.body.appendChild(host);
    }, c);
    const el = await p.$('#dbg910');
    await el.screenshot({ path: path.join(out, '20-cross-' + c.n + '.png') });
  }
  console.log('cross ok');
  await g.close();
}
console.log('shots →', out);
