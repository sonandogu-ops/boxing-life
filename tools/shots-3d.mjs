// v10 3D 화면 촬영: 모바일 세로(390×844)로 게임을 실제로 진행하며 3D 화면을 docs/3d/ 에 저장한다.
// 사용: node tools/shots-3d.mjs [출력폴더=docs/3d]   (SwiftShader WebGL2 — 실기기 GPU가 아님)
import { openGame, createCharacter, goToLiveMatch, landPunch } from '../tests/e2e/flow.mjs';
import fs from 'node:fs';
const out = process.argv[2] || 'docs/3d';
fs.mkdirSync(out, { recursive: true });
const g = await openGame({ render: '3d', gl: true, deviceScaleFactor: 2 });
const p = g.page;
const log = [];
async function shot(name, wait = 2200) {
  await p.waitForTimeout(wait);
  const st = await p.evaluate(() => ({ view: R3D.stats.view, fps: R3D.stats.fps, q: R3D.q, on: R3D.on }));
  await p.screenshot({ path: `${out}/${name}.jpg`, type: "jpeg", quality: 82 });
  log.push({ name, ...st });
  console.log(name, JSON.stringify(st));
}
await createCharacter(p);
await shot('01-lobby-gym-coach', 3500);
// 커스텀 바꿔 보기: 선글라스 · 불꽃 오라 · 블루 글러브
await p.evaluate(() => { S.gear = S.gear || {}; S.owned = S.owned || {}; S.gear.glove = 'glove1'; S.gear.face = 'face2'; S.gear.style = 'style3'; S.gear.hair = 'hair2'; save(); UI.go('player'); });
await shot('02-player-card-custom');
await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('room'); });
await shot('03-house-t0');
await p.evaluate(() => { S.house = 3; S.wins = 4; S.titles = 1; S.koWins = 2; v7Refresh(); });
await shot('04-house-t3');
await p.evaluate(() => { S.house = 5; S.titles = 3; v7Refresh(); });
await shot('05-house-t5');
await p.evaluate(() => { S.house = 2; v7CloseAllScenes && v7CloseAllScenes(); UI.go('rank'); });
await p.waitForTimeout(600);
await p.evaluate(() => UI.v7CareerTab('compare'));
// 위치·재력 지도: 세계 → 대한민국 → 목포(동네), 밤, 검색, 랭크, 카드 — 지도 칸이 화면 가운데 오게 스크롤
const mapTop = () => p.evaluate(() => { const m = document.querySelector('.r3d-map'); m.scrollIntoView({ block: 'end' }); });
await mapTop();
await shot('06-map-world', 3500);
await p.click('[data-go="country:대한민국"]'); await mapTop();
await shot('06b-map-korea', 2800);
await p.click('[data-go="region:목포"]'); await mapTop();
await shot('06c-map-mokpo-day', 3200);
await p.click('.r3d-dn');
await shot('07-map-mokpo-night', 2200);
await p.click('.mp-search'); await p.keyboard.type('태');
await shot('07b-map-search', 600);
await p.click('.mp-res [data-go="card:한태오"]');
await shot('07c-map-card-peer', 700);
await p.click('[data-go="sheet:rrank"]');
await shot('07d-map-region-rank', 500);
await p.click('[data-go="sheet:card"]');
await shot('07e-map-my-card', 700);
await p.click('[data-go="close"]'); await p.click('.r3d-dn');
await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); renderHome(); });
await p.waitForTimeout(500);
// 훈련·일상: 실제 행동(doAction)을 돌려 결과 화면까지 그대로 띄운다
for (const [tid, name, mon] of [['road', '08-train-river-dawn', 3], ['mitt', '09-train-mitt', 4], ['strength', '10-train-bag', 4], ['parttime', '11-daily-street-rainnight', 5], ['diet', '12-daily-track-morning', 1], ['friend', '12b-daily-street-evening', 9]]) {
  await p.evaluate(([tid, mon]) => { S.ap = 3; S.injury = 0; S.money = Math.max(S.money || 0, 500000); S.fatigue = 0; window.__m0 = S.months; if (mon != null) S.months = mon; try { doAction(tid); } catch (e) { console.log('act', e.message); } }, [tid, mon]);
  await shot(name, 3200);
  await p.evaluate(() => { S.months = window.__m0; try { v7CloseAct(); } catch (e) { } });
  await p.waitForTimeout(400);
}
await p.evaluate(() => { S.ap = 3; v7CloseAllScenes && v7CloseAllScenes(); renderHome(); });
await goToLiveMatch(p);
await shot('13-match-local-stance', 3500);
await landPunch(p, 'j');
await shot('14-match-local-jab', 250);
// 같은 시합을 프로·세계 무대로 바꿔 찍는다 (배경·관중·오피셜 차이 확인용)
for (const [lv, name] of [[4, '15-match-pro'], [7, '16-match-world']]) {
  await p.evaluate((lv) => { M.level = lv; V10R.scan(); }, lv);
  await shot(name, 4200);
}
await landPunch(p, 'k');
await shot('17-match-world-hook', 250);
fs.writeFileSync(`${out}/shots.json`, JSON.stringify(log, null, 1));
console.log('errors', g.errors, 'bad', g.bad);
await g.close();
