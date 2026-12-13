// v10 하이브리드 화면 촬영: 모바일 세로(390×844)로 게임을 실제로 진행하며 저장한다.
// 3D = 캐릭터(로비·집)와 링 시합, 나머지 = 2D. 사용: node tools/shots-3d.mjs [출력폴더=docs/hybrid/final]
// (SwiftShader WebGL2 — 실기기 GPU가 아님. fps 는 참고용으로 shots.json 에 남긴다)
import { openGame, createCharacter, goToLiveMatch, landPunch } from '../tests/e2e/flow.mjs';
import fs from 'node:fs';
const out = process.argv[2] || 'docs/hybrid/final';
const only = process.argv[3] ? new RegExp(process.argv[3]) : null;
fs.mkdirSync(out, { recursive: true });
const g = await openGame({ render: '3d', gl: true, deviceScaleFactor: 2 });
const p = g.page;
const log = [];
// 확인용: 내 선수(왼쪽) 얼굴 상자(CSS px). 머리 관절 기준 얼굴 중심·정수리를 화면에 투영한다.
function headRect() {
  const v = R3D.current(), T3 = R3D.T(), hd = v.me.j.head, cv = v.host.querySelector('canvas').getBoundingClientRect();
  const hp = (v.me.humanoid ? v.me.humanoid.getRawBoneNode('head') : hd).getWorldPosition(new T3.Vector3());
  const a = hp.clone().add(new T3.Vector3(0, 0.08, 0)).project(v.camera), b = hp.clone().add(new T3.Vector3(0, 0.2, 0)).project(v.camera);
  const x = cv.left + (a.x + 1) / 2 * cv.width, y = cv.top + (1 - a.y) / 2 * cv.height;
  const rr = Math.max(28, Math.abs((b.y - a.y) / 2 * cv.height) * 1.5);
  return { x: x - rr, y: y - rr, w: rr * 2 };
}
// 방금 저장한 스크린샷(같은 프레임)에서 얼굴만 잘라 3배로 키워 face/ 에 남긴다 — 두 눈이 보이는지 확인용
let cropPage = null;
async function cropFace(buf, r, path) {
  fs.mkdirSync(`${out}/face`, { recursive: true });
  cropPage = cropPage || await p.context().newPage();
  const Z = 3;
  await cropPage.setViewportSize({ width: Math.ceil(r.w * Z), height: Math.ceil(r.w * Z) });
  await cropPage.setContent(`<body style="margin:0;overflow:hidden"><img id="i" style="position:absolute;left:${-r.x * Z}px;top:${-r.y * Z}px;width:${390 * Z}px" src="data:image/jpeg;base64,${buf.toString('base64')}"></body>`);
  await cropPage.waitForFunction(() => document.getElementById('i').complete);
  await cropPage.screenshot({ path });
}
async function shot(name, wait = 2200) {
  await p.waitForTimeout(wait);
  const st = await p.evaluate(() => ({ view: R3D.stats.view, fps: R3D.stats.fps, q: R3D.q, on: R3D.on }));
  const face = st.view && st.view.indexOf('arena:') === 0 ? await p.evaluate(headRect) : null;
  if (!only || only.test(name)) {
    const buf = await p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 84 });
    if (face) await cropFace(buf, face, `${out}/face/${name}-me.png`);
  }
  log.push({ name, ...st });
  console.log(name, JSON.stringify(st));
}
await createCharacter(p);
await shot('01-lobby', 3500);
await p.evaluate(() => { S.gear = S.gear || {}; S.gear.glove = 'glove1'; S.gear.hair = 'hair2'; save(); UI.go('player'); });
await shot('02-player-card', 1500);
await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); UI.go('room'); });
await shot('03-house-t0');
await p.evaluate(() => { S.house = 3; S.wins = 4; S.titles = 1; v7Refresh(); });
await shot('04-house-t3');
await p.evaluate(() => { S.house = 5; S.titles = 3; v7Refresh(); });
await shot('05-house-t5');
await p.evaluate(() => { S.house = 2; v7CloseAllScenes && v7CloseAllScenes(); UI.go('rank'); });
await p.waitForTimeout(600);
await p.evaluate(() => UI.v7CareerTab('compare'));
const mapTop = async () => { await p.waitForSelector('.mp-map'); await p.evaluate(() => { document.querySelector('.mp-map').scrollIntoView({ block: 'end' }); }); };
await mapTop();
await shot('06-map-world', 900);
await p.click('.mp-board [data-go="country:대한민국"]'); await mapTop();
await shot('07-map-korea', 700);
await p.click('.mp-board [data-go="region:목포"]'); await mapTop();
await shot('08-map-mokpo', 700);
await p.click('.mp-search'); await p.keyboard.type('태');
await shot('09-map-search', 500);
await p.click('.mp-res [data-go="card:한태오"]');
await shot('10-map-card-peer', 600);
await p.click('[data-go="sheet:card"]');
await shot('11-map-my-card', 600);
await p.click('[data-go="close"]');
await p.evaluate(() => { v7CloseAllScenes && v7CloseAllScenes(); renderHome(); });
await p.waitForTimeout(500);
await p.evaluate(() => { S.ap = 3; S.injury = 0; S.fatigue = 0; try { doAction('road'); } catch (e) { } });
await shot('12-train-road-2d', 1800);
await p.evaluate(() => { try { v7CloseAct(); } catch (e) { } S.ap = 3; v7CloseAllScenes && v7CloseAllScenes(); renderHome(); });
await goToLiveMatch(p);
await shot('13-match-local', 3500);
await landPunch(p, 'j');
await shot('14-match-local-jab', 250);
for (const [lv, name] of [[4, '15-match-pro'], [7, '16-match-world']]) {
  await p.evaluate((lv) => { M.level = lv; V10R.scan(); }, lv);
  await shot(name, 4200);
}
await landPunch(p, 'k');
await shot('17-match-world-hook', 250);
fs.writeFileSync(`${out}/shots.json`, JSON.stringify(log, null, 1));
console.log('errors', g.errors, 'bad', g.bad);
await g.close();
