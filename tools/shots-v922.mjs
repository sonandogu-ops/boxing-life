// v9.22 스크린샷 — 스킬 트리 · 경기 손맛 · BGM (모바일 390×844 · PC 1280×800)
// 사용: node tools/shots-v922.mjs [출력폴더]
import fs from 'node:fs';
import path from 'node:path';
import { openGame, createCharacter, goToLiveMatch, landPunch } from '../tests/e2e/flow.mjs';

const out = process.argv[2] || 'downloads/boxing-v922-combat';
fs.mkdirSync(out, { recursive: true });

const log = [];
function note(name, extra) { log.push({ name, ...extra }); }

async function unlockAll(p, sp = 24) {
  await p.evaluate((sp) => {
    S.v922.sp = sp;
    ['weave', 'body', 'gb', 'fin'].forEach(id => V922.api.learn(id));
    /* 슬롯 4칸: 원투 + 위빙 + 가드 브레이커 + 피니시 (바디는 벤치) */
    S.v922.slots = ['combo1', 'weave', 'gb', 'fin'];
    try { save(); } catch (e) { }
  }, sp);
}

async function phone() {
  const g = await openGame({ root: '.', deviceScaleFactor: 2 });
  const p = g.page;
  const shot = (n) => p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 82 });
  await p.waitForTimeout(500);
  await createCharacter(p);
  await p.waitForTimeout(400);
  await shot('phone-01-lobby-skill-button');

  /* 스킬 트리 — 처음 상태(원투만 습득, SP 12) */
  await p.evaluate(() => { S.v922.sp = 12; });
  await p.evaluate(() => UI.v922Skills());
  await p.waitForTimeout(500);
  await shot('phone-02-skill-tree');
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });

  await unlockAll(p);
  await p.evaluate(() => UI.go('player'));
  await p.waitForTimeout(500);
  await p.evaluate(() => { const c = document.querySelector('.v922-card'); if (c) c.scrollIntoView({ block: 'center' }); });
  await p.waitForTimeout(350);
  await shot('phone-03-player-skill-card');
  await p.evaluate(() => UI.go('home'));
  await p.waitForTimeout(400);

  await goToLiveMatch(p);
  await p.waitForTimeout(900);
  await shot('phone-04-match-hud');

  /* DODGE — 상대 예비동작에 맞춰 회피 */
  await p.evaluate(() => {
    const R = V96.R;
    R.op.windup = { cmd: 'hook', at: R.w + 0.2, fin: false, danger: false };
    V96.keys['s'] = true;
  });
  await p.waitForTimeout(120);
  await shot('phone-05-dodge');
  await p.evaluate(() => { V96.keys['s'] = false; });
  await p.waitForTimeout(300);

  /* 위빙 카운터 */
  await p.evaluate(() => {
    const R = V96.R;
    R.me.counterUntil = R.w + 3; R.v922.dodgeUntil = R.w + 3;
    R.op.x = Math.min(84, Math.max(54, R.me.x + 12)); R.me.x = Math.max(14, Math.min(48, R.op.x - 12));
    R.me.cd = 0; R.me.punch = null; R.me.stunT = 0; R.op.stunT = 0; R.op.cd = R.w + 2;
  });
  await landPunch(p, 'k');
  await p.waitForTimeout(260);
  await shot('phone-06-weave-counter-crit');
  await p.waitForTimeout(1000);

  /* 가드 브레이크 */
  await p.evaluate(() => {
    const R = V96.R;
    R.op.x = Math.min(84, Math.max(54, R.me.x + 11)); R.me.x = Math.max(14, Math.min(48, R.op.x - 11));
    R.me.cd = 0; R.me.punch = null; R.me.stunT = 0; R.op.stunT = 0;
    R.op.guardT = R.w + 5; R.op.cd = R.w + 2; V922.api.mv().opGdu = 30;
    R.me.counterUntil = -1; R.v922.dodgeUntil = -9;   /* 앞 단계의 카운터 창은 닫고 순수 가드 브레이크만 */
  });
  await landPunch(p, 'k');
  await p.waitForTimeout(330);
  await shot('phone-07-guard-break');
  await p.waitForTimeout(500);

  /* FLOW 100 → FINISH */
  await p.evaluate(() => { M.momentum = 100; M.hyper = 100; M.oppHp = 34; const R = V96.R; R.op.stunT = R.w + 3; R.op.cd = R.w + 3; });
  await p.waitForTimeout(300);
  await shot('phone-08-finish-ready');
  await p.evaluate(() => { UI.v96Special(); });
  await p.waitForTimeout(420);
  await shot('phone-09-finisher');
  await p.waitForTimeout(2600);
  await shot('phone-10-finish-result');
  note('phone', { errors: g.errors.slice(), bad: g.bad.slice() });
  const res = await p.evaluate(() => ({ finished: M.finished, result: M.result, method: M.method, oppHp: Math.round(M.oppHp) }));
  await g.close();
  return { errors: g.errors, bad: g.bad, res };
}

async function pc() {
  const g = await openGame({ root: '.', viewport: { width: 1280, height: 800 } });
  const p = g.page;
  const shot = (n) => p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 82 });
  await p.waitForTimeout(500);
  await createCharacter(p);
  await p.waitForTimeout(400);
  await shot('pc-01-lobby-skill-button');
  await p.evaluate(() => { S.v922.sp = 12; });
  await p.evaluate(() => UI.v922Skills());
  await p.waitForTimeout(500);
  await shot('pc-02-skill-tree');
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
  await unlockAll(p);
  await goToLiveMatch(p);
  await p.waitForTimeout(900);
  await shot('pc-03-match-hud');
  await p.evaluate(() => {
    const R = V96.R;
    R.op.windup = { cmd: 'upper', at: R.w + 0.2, fin: false, danger: false };
    V96.keys['s'] = true;
  });
  await p.waitForTimeout(120);
  await shot('pc-04-dodge');
  await p.evaluate(() => { V96.keys['s'] = false; });
  await p.waitForTimeout(400);
  await p.evaluate(() => { M.momentum = 100; M.hyper = 100; M.oppHp = 34; const R = V96.R; R.op.stunT = R.w + 3; R.op.cd = R.w + 3; });
  await p.waitForTimeout(300);
  await shot('pc-05-finish-ready');
  await p.evaluate(() => { UI.v96Special(); });
  await p.waitForTimeout(420);
  await shot('pc-06-finisher');
  await p.waitForTimeout(2400);
  await shot('pc-07-finish-result');
  const res = await p.evaluate(() => ({ finished: M.finished, result: M.result, method: M.method, oppHp: Math.round(M.oppHp) }));
  await g.close();
  return { errors: g.errors, bad: g.bad, res };
}

const a = await phone();
const b = await pc();
const report = { phone: a, pc: b, files: fs.readdirSync(out).sort() };
fs.writeFileSync(path.join(out, '_report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 1));
