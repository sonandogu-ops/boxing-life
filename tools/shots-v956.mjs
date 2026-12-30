// v9.56 화면 캡처 — node tools/shots-v956.mjs [출력폴더=/workspace/downloads/boxing-v956-shots]
//   01 대화창 「나」 흉상 = v9.33 프로필 아바타 (390×844 · @2x)
//   02 시합 4포즈(guard·jab·cross·weave · md·h4·e0) 시트 + cross/weave 3× 확대 (원본은 @3x)
//   03 lt/dk 머리카락 점박이 노이즈 가림 3× 확대 전/후 (원본은 @3x)
//   04 로비 좌상단 아바타 · 프로필 탭 v9.33 그대로 (390×844 · @2x)
// 원본 조각은 [출력폴더]/raw 에 저장하고, 시트 합성은 tools/v956-sheet.py 가 한다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { openGame, createCharacter, visible, press } from '../tests/e2e/flow.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || '/workspace/downloads/boxing-v956-shots';
const RAW = join(OUT, 'raw');
mkdirSync(RAW, { recursive: true });

const decodeAll = (p) => p.evaluate(() => Promise.all([...document.images].map(i => (i.decode ? i.decode().catch(() => 0) : 0))));

async function startFight(p, look, robe) {
  await p.evaluate(({ look, robe }) => {
    if (look) S.look = Object.assign({}, S.look, look);
    if (robe) S.gear = Object.assign({}, S.gear, { robe });
    S.v940.paid = 1; S.injury = 0; save();
  }, { look: look || null, robe: robe || null });
  await p.evaluate(() => { beginMatch(makeOpponent(1), 1); OV.innerHTML = ''; if (window.CINE) try { cineEnd(); } catch (e) { } G2.view = 'match'; renderMatchStart(); });
  for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) {
    const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x));
    if (o) await press(p, o);
    await p.waitForTimeout(150);
  }
  await p.waitForSelector('.arena.v940');
  await p.evaluate(() => { OV.innerHTML = ''; });
  await p.waitForFunction(() => document.querySelectorAll('.v940-on').length === 2);
  await p.waitForFunction(() => window.V96 && V96.live, null, { timeout: 9000 }).catch(() => { });
  await p.evaluate(() => { const o = V96.R.op; if (o) { o.cd = o.dangerAt = 1e9; } M.pat = { id: 't', pool: ['잽'] }; });
  await p.evaluate(() => { const R = V96.R; if (!R) return; R.me.x = 40; R.op.x = 62; R.me.cd = R.me.stunT = R.op.stunT = R.op.guardT = 0; R.op.windup = null; M.stamina = 100; M.oppHp = M.myHp = 90; });
  await p.waitForTimeout(450);
}
async function setPose(p, pose) {
  await p.evaluate(pose => {
    const R = V96.R, me = R.me;
    me.punch = null; me.weaveT = 0;
    if (pose === 'guard') me.guard = true;
    else if (pose === 'jab') { me.guard = false; me.punch = { cmd: 'jab', at: R.w + 99 }; }
    else if (pose === 'cross') { me.guard = false; me.punch = { cmd: 'hook', at: R.w + 99 }; }
    else if (pose === 'weave') { me.guard = false; me.weaveT = R.w + 99999; V96.duckOn = true; }
  }, pose);
  await p.waitForTimeout(360);
}
const rects = (p, pose) => p.evaluate((pose) => {
  const f = document.querySelector('#fme'), rig = document.querySelector('#fme .v940-rig');
  const hd = rig.querySelector('.lay[data-p="' + pose + '"] img.v956-head'), bs = rig.querySelector('.lay[data-p="' + pose + '"] img.bs');
  const R = e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
  return { fighter: R(f), head: hd ? R(hd) : null, bs: bs ? R(bs) : null, pose: rig.dataset.pose, act: rig.dataset.act };
}, pose);

/* ====================================================================== ① 시합 4포즈 (md·h4·e0) @3x */
const meta = {};
{
  const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = g.page;
  try {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe0');
    for (const pose of ['guard', 'jab', 'cross', 'weave']) {
      await setPose(p, pose);
      await decodeAll(p); await p.waitForTimeout(200);
      await p.screenshot({ path: join(RAW, 'fight-md-' + pose + '.png') });
      meta[pose] = await rects(p, pose);
      console.log('fight', pose, JSON.stringify(meta[pose]));
    }
    console.log('errors', g.errors, g.bad);
  } finally { await g.close(); }
}

/* ====================================================================== ③ lt/dk 노이즈 전/후 @3x */
for (const [skin, tone] of [[0, 'lt'], [2, 'dk']]) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = g.page;
  try {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin, hair: 0, eyes: 1 }, 'robe0');
    await setPose(p, 'guard');
    await decodeAll(p); await p.waitForTimeout(200);
    await p.screenshot({ path: join(RAW, 'noise-' + tone + '-after.png') });
    meta['noise-' + tone] = await rects(p, 'guard');
    /* 전(前): v956 장식을 떼면 예전처럼 구워진 머리(점박이 노이즈)가 그대로 보인다 */
    await p.evaluate(() => {
      document.querySelectorAll('#fme .v940-rig img.v956-head').forEach(e => e.remove());
      document.querySelectorAll('#fme .v940-rig img.bs').forEach(bs => { ['mask-image', '-webkit-mask-image'].forEach(k => bs.style.removeProperty(k)); });
      const rig = document.querySelector('#fme .v940-rig'); rig.setAttribute('data-v956-key', ''); rig.removeAttribute('data-v956-base');
    });
    await p.waitForTimeout(260);
    await p.screenshot({ path: join(RAW, 'noise-' + tone + '-before.png') });
    console.log('noise', tone, 'ok');
    console.log('errors', g.errors, g.bad);
  } finally { await g.close(); }
}

/* ====================================================================== ⑤ 턱선 교차 검증 — 4포즈 × (md h4e0 · lt h4e0 · dk h4e0 · md h0e1) @3x
   결과: raw/chin-{md|lt|dk}-h{4|0}e{0|1}-{pose}.png · v956-sheet.py 가 06 시트로 합친다 */
{
  const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = g.page;
  try {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe0');
    const combos = [['md', 1, 4, 0], ['lt', 0, 4, 0], ['dk', 2, 4, 0], ['md', 1, 0, 1]];
    for (const [tone, skin, hair, eyes] of combos) {
      const tag = tone + '-h' + hair + 'e' + eyes;
      await p.evaluate(({ skin, hair, eyes }) => {
        S.look = Object.assign({}, S.look, { skin, hair, eyes });
        document.querySelectorAll('#fme .v940-rig').forEach(r => r.setAttribute('data-v956-key', ''));
        V956.decorateFight();
      }, { skin, hair, eyes });
      await p.waitForTimeout(260);
      for (const pose of ['guard', 'jab', 'cross', 'weave']) {
        await setPose(p, pose);
        await p.waitForTimeout(120);                       /* 스윙 애니메이션 끝까지 */
        await decodeAll(p); await p.waitForTimeout(140);
        await p.screenshot({ path: join(RAW, 'chin-' + tag + '-' + pose + '.png') });
        meta['chin|' + tag + '|' + pose] = await rects(p, pose);
      }
      console.log('chin', tag, 'ok');
    }
    console.log('errors', g.errors, g.bad);
  } finally { await g.close(); }
}

/* ====================================================================== ① 대화창 · ④ 로비/프로필 @2x */
{
  const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = g.page;
  try {
    await createCharacter(p, { birth: { dec: 5 } });
    await p.waitForTimeout(350);
    await decodeAll(p); await p.waitForTimeout(200);
    await p.screenshot({ path: join(RAW, 'lobby.png') });
    await p.evaluate(() => { V933.openProfile(); });
    await p.waitForTimeout(650);
    await decodeAll(p); await p.waitForTimeout(150);
    await p.screenshot({ path: join(RAW, 'profile.png') });
    await p.evaluate(() => { try { v7CloseAllScenes && v7CloseAllScenes(); } catch (e) { } closeSheet(); renderHome(); });
    await p.waitForTimeout(350);
    await p.evaluate(() => { S.ap = 3; S.injury = 0; S.flags.fast = false; UI.doAction('family'); });
    await p.waitForTimeout(650);
    for (let i = 0; i < 4; i++) {
      const who = await p.evaluate(() => (document.querySelector('.v917-pf') || {}).getAttribute && document.querySelector('.v917-pf').getAttribute('data-who'));
      if (who === 'me') break;
      await p.locator('.v917-box').click({ position: { x: 210, y: 34 } });
      await p.waitForTimeout(320);
    }
    await decodeAll(p); await p.waitForTimeout(250);
    await p.screenshot({ path: join(RAW, 'dlg.png') });
    const av = await p.evaluate(() => { const b = document.querySelector('.v917-pf-me .p2-bust'); return { av: b && b.getAttribute('data-v956-avatar'), label: (document.querySelector('#v917ex') || {}).textContent }; });
    console.log('dialogue', JSON.stringify(av));
    console.log('errors', g.errors, g.bad);
  } finally { await g.close(); }
}

writeFileSync(join(RAW, 'meta.json'), JSON.stringify({ meta, dpr: { fight: 3, shots: 2 } }, null, 1));
execFileSync('python3', [join(HERE, 'v956-sheet.py'), OUT], { stdio: 'inherit' });
console.log('done →', OUT);
