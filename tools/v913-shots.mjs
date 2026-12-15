// v9.13 P0 전후 비교용 스크린샷
// 사용: node tools/v913-shots.mjs <출력폴더>
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve(process.argv[2] || 'docs/shots/after');
fs.mkdirSync(OUT, { recursive: true });

/* ---- 폰: 로비(대성 / 라이즈) ---- */
{
  const g = await openGame();
  const p = g.page;
  try {
    await createCharacter(p);
    await p.waitForTimeout(600);
    await p.evaluate(() => { try { v7CoachClose(true); } catch (e) { } });
    await p.screenshot({ path: OUT + '/phone-lobby-daeseong.png' });
    await p.evaluate(() => { S.gym = 'rise'; save(); renderHome(); });
    await p.waitForTimeout(700);
    await p.evaluate(() => { try { v7CoachClose(true); } catch (e) { } });
    await p.screenshot({ path: OUT + '/phone-lobby-rise.png' });
    await p.evaluate(() => { S.gym = 'steel'; save(); renderHome(); });
    await p.waitForTimeout(700);
    await p.evaluate(() => { try { v7CoachClose(true); } catch (e) { } });
    await p.screenshot({ path: OUT + '/phone-lobby-steel.png' });
    // KO 리포트 (같은 상태를 화면으로만 재현)
    await p.evaluate(() => {
      M = {
        opp: { name: '오승현', rec: { w: 1, l: 0 } }, level: 1, stage: 1, maxStage: 1,
        method: 'KO', result: 'win', round: 3, koAt: { round: 3, clock: 83 },
        rounds: [{ r: 1, me: 19, opp: 19 }, { r: 2, me: 13, opp: 19 }],
        judgeSum: [[19, 19], [19, 19], [19, 19]], judge: [1, 1, 1],
        stats: { landed: 14, thrown: 19, oppLanded: 6, oppThrown: 18, kd: 1 },
        perfect: 4, good: 10, miss: 5, bestCombo: 3, readWins: 1, reads: 3, special: 0,
        hpLog: { me: [81, 63, 55], opp: [81, 68, 0] }, rival: null, alive: true
      };
      renderReportV5(true, 25000, []);
    });
    await p.waitForTimeout(700);
    await p.evaluate(() => { const h = [...document.querySelectorAll('h4')].find(x => /채점표|경기 종료/.test(x.textContent)); if (h) h.scrollIntoView({ block: 'start' }); });
    await p.waitForTimeout(300);
    await p.screenshot({ path: OUT + '/phone-report-ko.png' });
  } finally { await g.close(); }
}

/* ---- PC: 장비·방 ---- */
{
  const g = await openGame({ viewport: { width: 1280, height: 800 } });
  const p = g.page;
  try {
    await createCharacter(p);
    await p.evaluate(() => v7Open('room'));
    await p.waitForTimeout(900);
    await p.screenshot({ path: OUT + '/pc-room.png' });
    const w = await p.evaluate(() => Math.round(document.querySelector('.v8-rm').getBoundingClientRect().width));
    fs.writeFileSync(OUT + '/pc-room-width.txt', 'v8-rm width = ' + w + 'px\n');
  } finally { await g.close(); }
}

/* ---- 출생 카드 ---- */
{
  const g = await openGame();
  const p = g.page;
  try {
    await p.waitForTimeout(500);
    await p.click('text=시작하기');
    await p.waitForTimeout(500);
    await p.evaluate(() => UI.birthDirect('KOR', '목포', 4));
    await p.waitForTimeout(400);
    await p.screenshot({ path: OUT + '/birth-card.png' });
    const t = await p.evaluate(() => document.getElementById('app').innerText);
    fs.writeFileSync(OUT + '/birth-card.txt', t);
  } finally { await g.close(); }
}

console.log('shots ->', OUT);
