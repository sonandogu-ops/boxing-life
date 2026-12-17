// v9.19 P3 화면 캡처 — 채팅 분기 · 루트 힌트/전용 장면 · 인연 만남 대화창 · 선택의 여운
// 사용: node tools/shots-v919.mjs [출력폴더]
import fs from 'node:fs';
import path from 'node:path';
import { openGame, createCharacter } from '../tests/e2e/flow.mjs';

const out = process.argv[2] || 'docs/shots/v919';
fs.mkdirSync(out, { recursive: true });

async function run(kind, viewport, prefix) {
  const g = await openGame({ viewport, deviceScaleFactor: kind === 'phone' ? 2 : 1 });
  const p = g.page;
  const shot = (n) => p.screenshot({ path: path.join(out, prefix + '-' + n + '.jpg'), type: 'jpeg', quality: 82 });
  const errs = [];
  try {
    await createCharacter(p);
    // 스크롤·시트 준비: 16세, 8개월, 톡방 메시지 한 개
    await p.evaluate(() => {
      S.age = 16; S.months = 8; S.trust = 22; S.motiv = 70;
      S.v97.tend = { study: 1, ring: 0, money: 0, show: 2, truth: 1 };
      S.v97.talk = [
        { k: 'mt', w: '동기 민수', t: '야 오늘 미트 몇 라운드 했어? 나는 세 라운드에서 팔이 안 올라갔다ㅋㅋ', n: S.months - 1 },
        { k: 'co', w: '관장님', t: '오늘 진 건 기록이고, 배운 건 네 거다. 내일 아침 로드워크 나와라.', n: S.months }
      ];
      S.v97.talkNew = 2; S.v919.chatDone = -99;
      save();
    });

    /* 1) 톡방 — 답장 갈래 */
    await p.evaluate(() => UI.v97Talk());
    await p.waitForTimeout(400);
    await shot('01-talk-branch');
    await p.evaluate(() => UI.v919Reply(0));
    await p.waitForTimeout(450);
    await shot('02-talk-result');
    await p.evaluate(() => closeSheet());

    /* 2) 후속 장면 (관장님 · 솔직한 답) */
    await p.evaluate(() => {
      S.months += 1; S.v919.chatAt = S.months - 1; S.v919.chat.co = 'honest';
      delete S.ev['v919-follow-co']; showEvent('v919-follow-co');
    });
    await p.waitForTimeout(500);
    await shot('03-follow-scene');
    await p.evaluate(() => UI.chooseV5(0));
    await p.waitForTimeout(450);
    await shot('04-follow-after');
    await p.evaluate(() => closeSheet());

    /* 3) 루트 힌트 (선수 카드) */
    await p.evaluate(() => { S.months = 16; UI.tab = 'player'; UI.go('player'); });
    await p.waitForTimeout(600);
    await p.evaluate(() => {
      const b = document.querySelector('[data-v919-route]');
      if (b) b.scrollIntoView({ block: 'center' });
    });
    await p.waitForTimeout(400);
    await shot('05-route-hint');

    /* 4) 루트 전용 장면 (링에 모든 것을 건 길) */
    await p.evaluate(() => {
      S.v97.tend = { study: 0, ring: 6, money: 0, show: 0, truth: 0 };
      S.months = 16; delete S.ev['v919-rt-allin-1']; showEvent('v919-rt-allin-1');
    });
    await p.waitForTimeout(500);
    await shot('06-route-scene');
    await p.evaluate(() => closeSheet());

    /* 5) 곁의 사람들 — 인연 화면 패널 */
    await p.evaluate(() => {
      S.v97.met = ['bora', 'seoa'];
      S.v919.bond.bora = { aff: 22, met: 1, at: -99, seen: 12 };
      S.v919.bond.seoa = { aff: 14, met: 1, at: -99, seen: 10 };
      save();
      UI.v97Love();
    });
    await p.waitForTimeout(600);
    await p.evaluate(() => {
      const b = document.querySelector('[data-v919-bonds]');
      if (b) b.scrollIntoView({ block: 'center' });
    });
    await p.waitForTimeout(400);
    await shot('07-bonds');

    /* 6) 인연 만남 대화창 */
    await p.evaluate(() => UI.v919Bond());
    await p.waitForTimeout(450);
    await shot('08-bond-list');
    await p.evaluate(() => UI.v919TalkTo('bora'));
    await p.waitForTimeout(500);
    await shot('09-bond-dialog');
    await p.evaluate(() => UI.v919TalkPick('bora', 0));
    await p.waitForTimeout(450);
    await shot('10-bond-talk-result');
    await p.evaluate(() => closeSheet());

    /* 7) 주요 기로의 여운 (시험 vs 대회) */
    await p.evaluate(() => { delete S.ev['exam']; showEvent('exam'); });
    await p.waitForTimeout(450);
    await p.evaluate(() => UI.chooseV5(1));
    await p.waitForTimeout(450);
    await shot('11-choice-after');
    await p.evaluate(() => closeSheet());
  } catch (e) {
    errs.push(String(e && e.message || e));
  }
  await g.close();
  return { prefix, errors: g.errors, bad: g.bad, fail: errs };
}

const a = await run('phone', { width: 390, height: 844 }, 'phone');
const b = await run('pc', { width: 1280, height: 800 }, 'pc');
console.log(JSON.stringify({ out, phone: a, pc: b }, null, 1));
if (a.errors.length || a.bad.length || b.errors.length || b.bad.length || a.fail.length || b.fail.length) process.exitCode = 1;
