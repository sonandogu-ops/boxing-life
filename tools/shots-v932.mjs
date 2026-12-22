// v9.32 스크린샷 — downloads/boxing-v932-pr23/
// 사용: node tools/shots-v932.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const OUT = path.resolve(ROOT, '../../downloads/boxing-v932-pr23');
fs.mkdirSync(OUT, { recursive: true });
const shot = (p, name) => p.screenshot({ path: path.join(OUT, name) });

async function startLive(p) {
  await p.evaluate(() => { V926.startLive(1); });
  await p.waitForTimeout(400);
  const click = () => p.evaluate(() => { const b = document.querySelector('#mact .big-btn') || document.querySelector('#mact button'); if (b) b.click(); });
  await click();
  try { await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 5000 }); }
  catch (e) { await click(); await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 5000 }); }
  await p.evaluate(() => { V931.chanceCd = Date.now() + 1e9; });
}

const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const p = g.page;
await createCharacter(p);
await p.waitForTimeout(900);

// 01 로비 (기본 착장 t1 · middot md)
await shot(p, '01-lobby-390x844.png');
// 02 말풍선 (캐릭터와 겹치지 않음)
await p.evaluate(() => UI.v7Talk()); await p.waitForTimeout(400);
await shot(p, '02-lobby-bubble.png');
await p.waitForTimeout(3500);

// 03 착장 전환 (t2 네이비 링 세트 · t5 챔피언 골드)
await p.evaluate(() => { S.gear.robe = 'robe1'; save(); renderHome(); }); await p.waitForTimeout(500);
await shot(p, '03-lobby-outfit-t2.png');
await p.evaluate(() => { S.gear.robe = 'robe4'; save(); renderHome(); }); await p.waitForTimeout(500);
await shot(p, '04-lobby-outfit-t5.png');
// 05 기본 바디(흰 나시 — 노의상 룩: base) 는 외형 미리보기에서 — 우선 로비 착장 원복 + 피부톤 dk
await p.evaluate(() => { S.gear.robe = 'robe0'; S.look.skin = 2; save(); renderHome(); }); await p.waitForTimeout(500);
await shot(p, '05-lobby-skin-dk.png');
await p.evaluate(() => { S.look.skin = 1; save(); renderHome(); }); await p.waitForTimeout(400);

// 06 외형(증명사진) 화면 — 위
await p.evaluate(() => UI.openLook()); await p.waitForTimeout(600);
await shot(p, '06-look-top.png');
// 07 외형 — 전신 미리보기 카드 (아래로 스크롤)
await p.evaluate(() => { const sc = document.querySelector('.v7-scene:not(.out) .v7-scene-body'); if (sc) sc.scrollTop = 99999; });
await p.waitForTimeout(400);
await shot(p, '07-look-fullbody-preview.png');
// 08 외형 — 피부톤 dk 미리보기
await p.evaluate(() => { UI.lookPart('skin', 1); }); await p.waitForTimeout(450);
await p.evaluate(() => { const sc = document.querySelector('.v7-scene:not(.out) .v7-scene-body'); if (sc) sc.scrollTop = 99999; });
await p.waitForTimeout(300);
await shot(p, '08-look-preview-dk.png');
await p.evaluate(() => { UI.lookPart('skin', -1); }); await p.waitForTimeout(250);
await p.evaluate(() => UI.cancelLook()); await p.waitForTimeout(500);

// 09 선수 화면
await p.evaluate(() => { v7CloseAllScenes(); UI.go('player'); }); await p.waitForTimeout(700);
await shot(p, '09-player.png');

// 10 시합 — 가드(대기) → 잽 → 크로스(훅) → 위빙(회피) → 결정적 순간(도크 COMBO)
await p.evaluate(() => { v7CloseAllScenes(); closeSheet(); });
await startLive(p);
await p.waitForTimeout(450);
await shot(p, '10-match-guard.png');
await p.evaluate(() => { const R = V96.R; R.op.x = R.me.x + 10; R.me.cd = 0; R.me.punch = null; R.op.cd = R.w + 3; V96.api.punch('jab'); });
await p.waitForTimeout(120);
await shot(p, '11-match-jab.png');
await p.waitForTimeout(750);
await p.evaluate(() => { const R = V96.R; R.op.x = R.me.x + 10; R.me.cd = 0; R.me.punch = null; R.op.cd = R.w + 3; V96.api.punch('hook'); });
await p.waitForTimeout(120);
await shot(p, '12-match-cross.png');
await p.waitForTimeout(800);
await p.evaluate(() => { V96.keys['s'] = true; });
await p.waitForTimeout(140);
await shot(p, '13-match-weave.png');
await p.evaluate(() => { V96.keys['s'] = false; });
await p.waitForTimeout(450);
// 결정적 순간 + COMBO 칩(무대 아래 도크)
await p.evaluate(() => { const st = document.getElementById('stage'); popText(st, '-7', '', 64, 60); popText(st, '-9', '', 64, 60); });
await p.waitForTimeout(120);
await p.evaluate(() => { V931.chance = null; V931.chanceCd = 0; V931U.triggerChance('chin'); });
await p.waitForTimeout(350);
await shot(p, '14-match-decide-dock.png');
await p.evaluate(() => { if (window.V931) { V931.chance = null; } const d = document.querySelector('.v931-decide'); if (d) d.remove(); });

// 15 PC 1280×800 — 430px 세로 프레임 중앙
await p.setViewportSize({ width: 1280, height: 800 });
await p.evaluate(() => { v7CloseAllScenes(); renderHome(); });
await p.waitForTimeout(700);
await shot(p, '15-pc-1280x800-frame.png');

console.log('shots saved ->', OUT, 'errors:', g.errors.length, 'bad:', g.bad.length);
if (g.errors.length) console.log(g.errors.slice(0, 5));
if (g.bad.length) console.log(g.bad.slice(0, 5));
await g.close();
