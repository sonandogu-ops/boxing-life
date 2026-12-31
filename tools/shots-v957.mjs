// v9.57 검증 캡처 — node tools/shots-v957.mjs [출력폴더=/workspace/downloads/boxing-v957-pr-shots]
//   raw/fight-md-jab.png · raw/fight-md-cross.png (390×844 · @3x 실제 시합 화면)
//   raw/fight-lt-guard.png · raw/fight-dk-guard.png (lt·dk 반바지 확인용)
// 이어서 python3 tools/v957-sheet.py <출력폴더> 가 3장의 시트를 만든다.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { openGame, createCharacter, visible, press } from '../tests/e2e/flow.mjs';

const OUT = process.argv[2] || '/workspace/downloads/boxing-v957-pr-shots';
const RAW = join(OUT, 'raw');
mkdirSync(RAW, { recursive: true });
const decodeAll = (p) => p.evaluate(() => Promise.all([...document.images].map(i => (i.decode ? i.decode().catch(() => 0) : 0))));

async function startFight(p, look, robe) {
  await p.evaluate(({ look, robe }) => {
    if (look) S.look = Object.assign({}, S.look, look);
    if (robe) S.gear = Object.assign({}, S.gear, { robe: robe });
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

/* ① 잽 vs 크로스 — t1·md (390×844 @3x) */
{
  const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = g.page;
  try {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin: 1, hair: 4, eyes: 0 }, 'robe0');
    for (const pose of ['jab', 'cross']) {
      await setPose(p, pose);
      await decodeAll(p); await p.waitForTimeout(220);
      await p.screenshot({ path: join(RAW, 'fight-md-' + pose + '.png') });
      const st = await p.evaluate(() => {
        const rig = document.querySelector('#fme .v940-rig'), l = rig.querySelector('.lay[data-p="cross"]');
        return { pose: rig.dataset.pose, act: rig.dataset.act, crossFlip: l.classList.contains('f'), crossTransform: getComputedStyle(l).transform };
      });
      console.log(pose, JSON.stringify(st));
    }
    console.log('errors', JSON.stringify(g.errors), JSON.stringify(g.bad));
  } finally { await g.close(); }
}

/* ③ lt·dk 가드 — 반바지 3× 확인용 실화면 */
for (const [skin, tone] of [[0, 'lt'], [2, 'dk']]) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = g.page;
  try {
    await createCharacter(p, { birth: { dec: 6 } });
    await startFight(p, { skin, hair: 0, eyes: 1 }, 'robe0');
    await setPose(p, 'guard');
    await decodeAll(p); await p.waitForTimeout(220);
    await p.screenshot({ path: join(RAW, 'fight-' + tone + '-guard.png') });
    const meta = await p.evaluate(() => {
      const r = e => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(v => Math.round(v * 10) / 10); };
      return { fighter: r(document.querySelector('#fme')), img: r(document.querySelector('#fme .v940-rig .lay[data-p="guard"] img.bs')) };
    });
    writeFileSync(join(RAW, 'meta-' + tone + '.json'), JSON.stringify(meta));
    console.log('guard', tone, JSON.stringify(meta), JSON.stringify(g.errors), JSON.stringify(g.bad));
  } finally { await g.close(); }
}
