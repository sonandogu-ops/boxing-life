// v9.21 주요 변경 스크린샷 — 모바일 390×844 + PC 1280×800 (콘솔 에러 0 · 404 0 확인)
// 사용: node tools/shots-v921.mjs   → downloads/boxing-v921-polish/
import { openGame, createCharacter, press, visible } from '../tests/e2e/flow.mjs';
import fs from 'node:fs';

const OUT = '/workspace/downloads/boxing-v921-polish';
fs.mkdirSync(OUT, { recursive: true });
const shots = [];
async function shot(p, name) {
  const f = OUT + '/' + name + '.jpg';
  await p.screenshot({ path: f, type: 'jpeg', quality: 82 });
  shots.push(f);
  console.log('shot', f);
}

/* ---------------------------------------------------------------- 모바일 */
const g = await openGame({ viewport: { width: 390, height: 844 } });
const p = g.page;
await createCharacter(p);

/* 1) 허락 전 로비 — 첫 대회 준비 / 준비 (D-90 없음) */
await p.evaluate(() => { renderHome(); });
await p.waitForTimeout(500);
await shot(p, 'phone-01-lobby-before-permission');

/* 2) 첫 스파링 안내 시트 (AUTO 3라운드 문구) */
await p.evaluate(() => { closeSheet(); V914.tutSheet(); });
await p.waitForTimeout(350);
await shot(p, 'phone-02-tutorial-sheet');
await p.evaluate(() => { closeSheet(); });

/* 3) 첫 스파링 AUTO — 라운드 목표 카드 */
await p.evaluate(() => { V914.tutSheet(); V914.startTutorial(true); });
await p.waitForFunction(() => !!(window.V96 && V96.R), null, { timeout: 8000 });
await p.waitForTimeout(1200);
await shot(p, 'phone-03-tutorial-round1-goal');

/* 4) JUST GUARD 한 방 (슬로모션·배지·파티클) */
await p.evaluate(() => {
  const st = document.getElementById('stage');
  v8Hit(st, 32, 64, 'guard', 'perfect');
});
await p.waitForTimeout(90);
await shot(p, 'phone-04-just-guard');
await p.waitForTimeout(1200);

/* 5) 스파링 리포트 — 곁의 사람 한 줄 */
await p.evaluate(() => { M.round = 2; V914.tutQuit(); });
await p.waitForTimeout(700);
await shot(p, 'phone-05-sparring-report-say');
await p.evaluate(() => { try { V914.tutDone(); } catch (e) { } });

/* 6) 훈련 결과 카드 — 곁의 사람 한 줄 */
await p.evaluate(() => { S.flags.fast = true; S.ap = 3; S.fatigue = 10; if (window.UI && UI.doAction) UI.doAction('strength'); });
await p.waitForTimeout(900);
await shot(p, 'phone-06-action-result-say');
await p.evaluate(() => { delete S.flags.fast; try { UI.afterAction(); } catch (e) { } closeSheet(); });

/* 7) 계체 상세 — '한도 −0kg' 없음 (한도와 같음) */
await p.evaluate(() => { S.body.weight = 56; S.body.cls = 1; UI.openWeighInfo(); });
await p.waitForTimeout(300);
await shot(p, 'phone-07-weigh-no-minus-zero');
await p.evaluate(() => { closeSheet(); });

/* 8) 추천 경로에 알바 1칸 — 토스트 */
await p.evaluate(() => { S.money = -30000; S.ap = 3; S.monthly.worked = -1; skipSeason(); });
await p.waitForTimeout(2600);                 /* 미션 토스트가 지나간 뒤 한 달 더 */
await p.evaluate(() => { S.money = -30000; S.ap = 3; S.monthly.worked = -1; skipSeason(); });
await p.waitForTimeout(240);
await shot(p, 'phone-08-recommend-job-toast');

const gErrM = g.errors.slice();
const gBadM = g.bad.slice();
console.log('mobile errors', gErrM.length, gBadM.length);
await g.close();

/* ---------------------------------------------------------------- 비교용: main(수정 전) 로비 */
import { execSync } from 'node:child_process';
execSync('git show main:index.html > .tmp-before-v921.html', { cwd: '/workspace/work/boxing-life' });
const gb = await openGame({ viewport: { width: 1280, height: 800 }, page: '.tmp-before-v921.html' });
const pb = gb.page;
await createCharacter(pb);
await pb.evaluate(() => { renderHome(); });
await pb.waitForTimeout(600);
await shot(pb, 'pc-00-before-lobby-main');
const chB = await pb.evaluate(() => {
  const e = document.querySelector('.v7-lobby .v93-ch');
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: Math.max(0, r.left - 8), y: Math.max(0, r.top - 8), width: r.width + 16, height: r.height + 16 };
});
if (chB) {
  const f = OUT + '/pc-00b-before-ch1-closeup.jpg';
  await pb.screenshot({ path: f, type: 'jpeg', quality: 90, clip: chB });
  shots.push(f);
  console.log('shot', f);
}
console.log('before errors', gb.errors.length, gb.bad.length);
await gb.close();

/* ---------------------------------------------------------------- PC */
const gp = await openGame({ viewport: { width: 1280, height: 800 } });
const pc = gp.page;
await createCharacter(pc);
await pc.evaluate(() => { renderHome(); });
await pc.waitForTimeout(600);
await shot(pc, 'pc-01-lobby-before-permission');

/* 허락 뒤 — 실제 대회 D-day */
await pc.evaluate(() => { S.permission = true; S.months = 2; renderHome(); });
await pc.waitForTimeout(400);
await shot(pc, 'pc-02-lobby-after-permission');

/* CH.1 카드 확대 */
const ch = await pc.evaluate(() => {
  const e = document.querySelector('.v7-lobby .v93-ch');
  if (!e) return null;
  const r = e.getBoundingClientRect();
  return { x: Math.max(0, r.left - 8), y: Math.max(0, r.top - 8), width: r.width + 16, height: r.height + 16 };
});
if (ch) {
  const f = OUT + '/pc-03-ch1-card-closeup.jpg';
  await pc.screenshot({ path: f, type: 'jpeg', quality: 90, clip: ch });
  shots.push(f);
  console.log('shot', f);
}

/* JUST GUARD — PC 무대 */
await pc.evaluate(() => { closeSheet(); V914.startTutorial(false); });
await pc.waitForFunction(() => !!(window.V96 && V96.R), null, { timeout: 8000 });
await pc.waitForTimeout(900);
await pc.evaluate(() => { v8Hit(document.getElementById('stage'), 32, 64, 'guard', 'perfect'); });
await pc.waitForTimeout(90);
await shot(pc, 'pc-04-just-guard');
await pc.evaluate(() => { try { V914.tutQuit(); } catch (e) { } try { V914.tutDone(); } catch (e) { } closeSheet(); });

const gErrP = gp.errors.slice();
const gBadP = gp.bad.slice();
console.log('pc errors', gErrP.length, gBadP.length);
await gp.close();

/* ---------------------------------------------------------------- 생성 단계 (새 게임 · 증명사진) */
const gn = await openGame({ viewport: { width: 390, height: 844 } });
const pn = gn.page;
await pn.click('text=시작하기');
await pn.waitForTimeout(400);
await pn.evaluate(() => { UI.birthDirect('KOR', '목포', 6); });
await pn.waitForTimeout(200);
await press(pn, 'UI.birthStart()');
await pn.waitForTimeout(350);
await press(pn, 'UI.saveName()');
await pn.waitForTimeout(500);
await pn.evaluate(() => { window.scrollTo(0, 9999); });
await pn.waitForTimeout(300);
await shot(pn, 'phone-09-create-body-guide');
console.log('new-create errors', gn.errors.length, gn.bad.length);

await gn.close();
const summary = {
  shots: shots.length,
  files: shots,
  errors: { mobile: gErrM, pc: gErrP, create: gn.errors },
  bad: { mobile: gBadM, pc: gBadP, create: gn.bad }
};
fs.writeFileSync(OUT + '/shots.json', JSON.stringify(summary, null, 1));
console.log(JSON.stringify({ shots: shots.length, err: gErrM.length + gErrP.length + gn.errors.length, bad: gBadM.length + gBadP.length + gn.bad.length }));
