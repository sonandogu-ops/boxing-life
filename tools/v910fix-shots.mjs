// v9.11 검증 캡처 — 파츠 정렬(얼굴/눈/턱) · 글러브/신발 덮기
// 사용: node tools/v910fix-shots.mjs [out=/workspace/downloads/boxing-v910-fix]
import fs from 'node:fs';
import path from 'node:path';
import { openGame, createCharacter, press } from '../tests/e2e/flow.mjs';

const out = process.argv[2] || '/workspace/downloads/boxing-v910-fix';
fs.mkdirSync(out, { recursive: true });
const shot = (p, name) => p.screenshot({ path: path.join(out, name + '.png') });
const report = [];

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
  const info = await p.evaluate(() => ({ look: S.look, gear: S.gear, view: G2.view }));
  report.push({ step: 'lobby', info });
  await g.close();
}

/* B. 커스텀 외형(골드 머리·구릿빛·동그란 눈) 로비 + 얼굴 */
{
  const { g, p } = await boot();
  await p.evaluate(() => UI.openLook());
  await p.waitForTimeout(450);
  await p.evaluate(() => { G2.lookTmp.look.hair = 4; G2.lookTmp.look.skin = 2; G2.lookTmp.look.eyes = 0; });
  await p.evaluate(() => { try { renderLook(); } catch (e) {} });
  await p.waitForTimeout(400);
  await p.evaluate(() => UI.saveLook());
  await p.waitForTimeout(900);
  await shot(p, '02-lobby-custom');
  const info = await p.evaluate(() => ({
    look: S.look, gear: S.gear,
    eyes: !!document.querySelector('.rig.art .l8'),
    headOff: (document.querySelector('.rig.art .headg') || {}).style?.transform || ''
  }));
  report.push({ step: 'custom', info });
  // 얼굴 확대
  const clip = await p.evaluate(() => {
    const a = document.querySelector('.v7-hero .rig.art .art-anim').getBoundingClientRect();
    return { x: a.x, y: a.y, w: a.width, h: a.height };
  });
  await p.screenshot({ path: path.join(out, '03-face-custom.png'), clip: { x: clip.x + clip.w * 0.10, y: clip.y + clip.h * 0.12, width: clip.w * 0.80, height: clip.h * 0.30 } });
  await p.screenshot({ path: path.join(out, '04-face-sharp.png') }); // sharp 눈으로 바꾸기 전 상태 저장용
  await p.evaluate(() => { S.look.eyes = 1; S.gear.face = 'face0'; save(); renderHome(); });
  await p.waitForTimeout(700);
  await p.screenshot({ path: path.join(out, '05-face-sharp.png'), clip: { x: clip.x + clip.w * 0.10, y: clip.y + clip.h * 0.12, width: clip.w * 0.80, height: clip.h * 0.30 } });
  await g.close();
}

/* C. 장비 조합 — 300x520 무대에서 1.35배 확대 컷 */
{
  const { g, p } = await boot();
  const combos = [
    { n: 'default', gear: { robe: 'robe0', glove: 'glove0', shoe: 'shoe0', hair: 'hair0' } },
    { n: 'uniform-white', gear: { robe: 'robe2', glove: 'glove5', shoe: 'shoe5', hair: 'hair2' } },
    { n: 'coat-black', gear: { robe: 'robe3', glove: 'glove8', shoe: 'shoe8', hair: 'hair4' } },
    { n: 'gold-champ', gear: { robe: 'robe4', glove: 'glove4', shoe: 'shoe4', hair: 'hair1' } }
  ];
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
    await p.screenshot({ path: path.join(out, '11-face-' + c.n + '.png'), clip: { x: clip.x + clip.w * 0.08, y: clip.y + clip.h * 0.10, width: clip.w * 0.84, height: clip.h * 0.32 } });
    await p.screenshot({ path: path.join(out, '12-feet-' + c.n + '.png'), clip: { x: clip.x + clip.w * 0.02, y: clip.y + clip.h * 0.75, width: clip.w * 0.96, height: clip.h * 0.25 } });
    await p.screenshot({ path: path.join(out, '13-gloves-' + c.n + '.png'), clip: { x: clip.x + clip.w * 0.05, y: clip.y + clip.h * 0.28, width: clip.w * 0.90, height: clip.h * 0.30 } });
  }
  report.push({ step: 'combos', errors: g.errors });
  await g.close();
}

/* D. 헤어 5종 × 눈매 2종 얼굴 */
{
  const { g, p } = await boot();
  for (let h = 0; h < 5; h++) {
    for (const eyes of [1, 0]) {
      await p.evaluate(({ h, eyes }) => {
        S.look.hair = h; S.look.eyes = eyes; S.gear.hair = 'hair' + h;
        S.gearOwned['hair' + h] = 1; save();
        document.querySelectorAll('#dbg910').forEach(n => n.remove());
        const host = document.createElement('div');
        host.id = 'dbg910';
        host.style.cssText = 'position:fixed;left:8px;top:8px;z-index:9999;width:300px;height:520px;background:#20242a';
        host.style.transform = 'scale(2.0)'; host.style.transformOrigin = 'top left';
        host.innerHTML = artOf2({});
        document.body.appendChild(host);
      }, { h, eyes });
      const clip = await p.evaluate(() => {
        const host = document.querySelector('#dbg910').getBoundingClientRect();
        return { x: host.x + 60 * 2, y: host.y + 100 * 2, width: 160 * 2, height: 120 * 2 };
      });
      await p.screenshot({ path: path.join(out, '20-face-h' + h + '-e' + eyes + '.png'), clip });
    }
  }
  report.push({ step: 'faces', errors: g.errors });
  await g.close();
}

fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
console.log('shots →', out);
