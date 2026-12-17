// v9.20 — 뉴비(처음 켜는 유저) 온보딩·표기 구멍 7가지 회귀 테스트 (순수 2D · BOX96 그대로)
//  (1) 터치 기기에서는 첫 스파링 안내가 키보드 키 대신 조이스틱·버튼 이름으로 나온다 (PC는 키 그대로)
//  (2) 체중 표기 '계체 간당' → '계체 여유'
//  (3) 알바 헤더 '알바 · 대한민국 대한민국' 중복 (국가명 = 알바 권역명) → 한 번만
//  (4) 톡방·인연 조사 자리표시 '동기 민수은(는)' · '동기 민수이 다시…' → 올바른 조사
//  (5) 부모님 동의 전인데 '출전 신청 · 완료'로 보이던 것 → '보호자 동의 필요' (로비 카드 포함)
//  (6) 추천 훈련이 계체 한도에 다가서면 로드워크 대신 식단·감량을 먼저 추천
//  (7) 가진 돈이 마이너스면 코치가 알바 탭을 안내
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, press, visible } from './flow.mjs';

let G = null;
async function game() {
  if (G) return G;
  G = await openGame();
  await createCharacter(G.page);
  return G;
}
test.after(async () => { if (G) await G.close(); });

/* ------------------------------------------------------------------ (1) 모바일 조작 안내 */
test('v9.20-1 터치 기기: 첫 스파링 안내가 키보드 키 대신 조이스틱·버튼 이름으로 나온다', async () => {
  const g = await openGame({ isMobile: true, hasTouch: true });
  const p = g.page;
  try {
    await createCharacter(p);
    const touch = await p.evaluate(() => ({
      coarse: matchMedia('(pointer: coarse)').matches,
      hoverNone: matchMedia('(hover: none)').matches
    }));
    assert.ok(touch.coarse || touch.hoverNone, '테스트 기기가 터치로 인식돼야 한다');

    await p.evaluate(() => V914.tutSheet());
    await p.waitForTimeout(200);
    const howto = await p.evaluate(() => (document.querySelector('.v914-rcpt') || {}).innerText || '');
    assert.match(howto, /왼쪽 조이스틱/);
    assert.match(howto, /잽 · 훅 · 어퍼 버튼/);
    assert.match(howto, /가드 버튼/);
    assert.doesNotMatch(howto, /J · K · L|SPACE/, '터치 기기 안내에 키보드 키가 없다: ' + howto.replace(/\n/g, ' / '));

    await p.evaluate(() => V914.startTutorial(true));
    await p.waitForTimeout(900);
    const card = await p.evaluate(() => ({ has: !!document.getElementById('v914tut'), txt: (document.getElementById('v914tut') || {}).innerText || '' }));
    assert.equal(card.has, true, '튜토리얼 카드가 떠야 한다');
    assert.match(card.txt, /펀치 버튼/);
    assert.match(card.txt, /가드 버튼/);
    assert.doesNotMatch(card.txt, /J K L|SPACE/, '시합 중 카드에도 키 이름이 없다: ' + card.txt.replace(/\n/g, ' / '));
    await p.evaluate(() => { try { V914.tutQuit(); } catch (e) { } try { V914.tutDone(); } catch (e) { } });
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }

  // PC(마우스·키보드)에서는 기존 키보드 안내가 그대로 남는다
  const g2 = await game();
  const pc = g2.page;
  await pc.evaluate(() => { closeSheet(); V914.tutSheet(); });
  await pc.waitForTimeout(200);
  const howtoPc = await pc.evaluate(() => (document.querySelector('.v914-rcpt') || {}).innerText || '');
  assert.match(howtoPc, /J · K · L/);
  assert.match(howtoPc, /SPACE/);
  await pc.evaluate(() => closeSheet());
});

/* ------------------------------------------------------------------ (2) '계체 간당' 오타 */
test('v9.20-2 체중 표기는 "계체 여유" — "계체 간당"이 화면에 남지 않는다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const keep = { w: S.body.weight, cls: S.body.cls };
    S.body.cls = 1; S.body.weight = 56;
    const a = weightStatus();
    UI.openWeighInfo();
    const sheet = (document.querySelector('.overlay .sheet') || {}).innerText || '';
    closeSheet();
    S.body.weight = 56.4;
    const b = weightStatus();
    S.body.weight = 57;
    const c = weightStatus();
    S.body.weight = keep.w; S.body.cls = keep.cls;
    return { a: a.text, b: b.text, c: c.text, sheet: sheet };
  });
  assert.equal(r.a, '계체 여유 0kg');
  assert.match(r.b, /^계체 여유 /);
  assert.equal(r.c, '계체 초과 1kg');
  assert.doesNotMatch(r.sheet, /간당/, '계체 상세 시트에 오타가 없다');
  assert.match(r.sheet, /계체 여유/);
});

/* ------------------------------------------------------------------ (3) 알바 헤더 국가명 중복 */
test('v9.20-3 알바 헤더: 국가명과 권역명이 같아도 "대한민국 대한민국"처럼 두 번 찍히지 않는다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const keep = S.birth ? JSON.parse(JSON.stringify(S.birth)) : null;
    const out = {};
    /* 기본: 대한민국(KOR) — 권역명도 '대한민국'이라 예전엔 두 번 찍혔다 */
    S.birth = { cc: 'KOR', c: '대한민국', city: '목포' };
    out.body = V910.jobsBody();
    out.scene = V910.jobScene();
    out.teaser = V910.jobsTeaser();
    /* 해외(태국 → 동남아 권역): 권역명은 남기고 국가명과 겹치지 않는다 */
    S.birth = { cc: 'THA', c: '태국', city: '방콕' };
    out.bodyTh = V910.jobsBody();
    S.birth = keep;
    return out;
  });
  assert.doesNotMatch(r.body, /대한민국 대한민국/, '알바 목록 헤더 중복 없음');
  assert.doesNotMatch(r.body, /<span>대한민국 · /, '목록의 권역 줄에서 국가명이 한 번만');
  assert.match(r.body, /알바 · 대한민국/);
  assert.match(r.body, /개 열림/);
  assert.doesNotMatch(r.scene, /<div class="s">대한민국 · /, '알바 탭 히어로 줄 중복 없음');
  assert.match(r.scene, /개 열림/);
  assert.ok(!r.teaser.includes('</b> 대한민국'), '훈련 화면 아래 알바 안내 중복 없음');
  assert.ok(r.teaser.includes('</b> · 4개 열림'), '중복을 지운 자리에 구분점은 남는다: ' + r.teaser);
  assert.match(r.teaser, /알바 탭 열기/);
  assert.match(r.bodyTh, /알바 · 태국/);
  assert.match(r.bodyTh, /동남아/, '해외 권역 이름은 그대로 남는다');
});

/* ------------------------------------------------------------------ (4) 조사 자리표시 */
test('v9.20-4 톡방 조사: "동기 민수은(는)" · "동기 민수이 다시…"가 올바른 조사로 나온다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const out = {};
    const put = (k, t) => { S.v97.talk = [{ k: k, w: '', t: t, n: S.months }]; S.v97.talkNew = 1; S.v919.chatDone = -99; };
    out.fix = [
      V920.fixText('동기 민수은(는) 링'),
      V920.fixText('동기 민수이 다시 말을 꺼냅니다'),
      V920.fixText('동기 민수이 다음에 다시 말을 꺼낼 거예요.'),
      V920.fixText('서도현이 다시 말을 꺼냅니다'),
      V920.fixText('김보라이(가) 한참 웃었다.'),
      V920.fixText('관장님은(는) 아직 만나지 못했어요')
    ];
    put('mt', '테스트 메시지');
    UI.v97Talk();
    out.talk = (document.querySelector('.overlay .sheet') || {}).innerText || '';
    UI.v919Reply(0);
    out.res = (document.querySelector('[data-v919-res] .t') || {}).textContent || '';
    out.replySheet = (document.querySelector('.overlay .sheet') || {}).innerText || '';
    closeSheet();
    return out;
  });
  assert.equal(r.fix[0], '동기 민수는 링');
  assert.equal(r.fix[1], '동기 민수가 다시 말을 꺼냅니다');
  assert.equal(r.fix[2], '동기 민수가 다음에 다시 말을 꺼낼 거예요.');
  assert.equal(r.fix[3], '서도현이 다시 말을 꺼냅니다');
  assert.equal(r.fix[4], '김보라가 한참 웃었다.');
  assert.equal(r.fix[5], '관장님은 아직 만나지 못했어요');
  assert.doesNotMatch(r.talk, /은\(는\)|이\(가\)|을\(를\)/, '톡방 시트에 자리표시가 없다');
  assert.match(r.talk, /동기 민수는/);
  assert.match(r.res, /동기 민수가 다시 말을 꺼냅니다/);
  assert.doesNotMatch(r.replySheet, /동기 민수이 다시/, '답장 뒤 안내에도 틀린 조사가 없다');
});

/* ------------------------------------------------------------------ (5) 보호자 동의 전 출전 신청 표기 */
test('v9.20-5 부모님 동의 전에는 "출전 신청 · 완료" 대신 "보호자 동의 필요"가 보인다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const keepPerm = S.permission;
    S.permission = false;
    renderHome();
    const lobbyNo = (document.querySelector('.v7-lobby .v7-nx .nd i') || {}).textContent || '';
    UI.openMatchDetail();
    const rowNo = [...document.querySelectorAll('.overlay .offer-kv')].filter(e => /출전 신청/.test(e.innerText)).map(e => e.innerText.replace(/\s+/g, ' ')).join(' | ');
    closeSheet();
    S.permission = true;
    renderHome();
    const lobbyYes = (document.querySelector('.v7-lobby .v7-nx .nd i') || {}).textContent || '';
    UI.openMatchDetail();
    const rowYes = [...document.querySelectorAll('.overlay .offer-kv')].filter(e => /출전 신청/.test(e.innerText)).map(e => e.innerText.replace(/\s+/g, ' ')).join(' | ');
    closeSheet();
    S.permission = keepPerm;
    renderHome();
    return { lobbyNo, rowNo, lobbyYes, rowYes };
  });
  assert.match(r.lobbyNo, /보호자 동의 필요/, '로비 다음 대회 카드: ' + r.lobbyNo);
  assert.match(r.rowNo, /보호자 동의 필요/, '대회 정보 시트: ' + r.rowNo);
  assert.doesNotMatch(r.rowNo, /완료/, '동의 전인데 완료로 보이지 않는다');
  assert.doesNotMatch(r.lobbyYes, /보호자 동의 필요/);
  assert.match(r.lobbyYes, /계체 OK|계체 초과/);
  assert.match(r.rowYes, /출전 신청 완료/);
});

/* ------------------------------------------------------------------ (6) 계체 직전 추천 훈련 */
test('v9.20-6 추천 훈련: 계체 한도에 0.4kg 넘게 다가서면 식단·감량을 먼저 고른다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const keep = { w: S.body.weight, cls: S.body.cls, money: S.money, fat: S.fatigue, inj: S.injury, last: S.flags.lastAction };
    const pick = (w, money, fat) => {
      S.body.cls = 1; S.body.weight = w; S.money = money; S.fatigue = fat; S.injury = 0; delete S.flags.lastAction;
      return recommendedTraining();
    };
    const out = {
      near: pick(56.6, 50000, 0),      /* 한도 +0.6kg → 식단 조절 */
      far: pick(58, 50000, 0),         /* 한도 +2kg → 감량 러닝 */
      poor: pick(56.6, 0, 0),          /* 식단 살 돈이 없으면 → 감량 러닝(무료) */
      safe: pick(56, 50000, 0),        /* 한도 안이면 기존 추천 그대로 */
      lowHp: pick(56.6, 50000, 65)     /* HP 35 → 오타 없이 휴식 */
    };
    S.body.weight = keep.w; S.body.cls = keep.cls; S.money = keep.money; S.fatigue = keep.fat; S.injury = keep.inj;
    if (keep.last === undefined) delete S.flags.lastAction; else S.flags.lastAction = keep.last;
    return out;
  });
  assert.equal(r.near, 'diet', '한도 +0.6kg에서 식단 조절 추천');
  assert.equal(r.far, 'cut', '한도 +2kg에서 감량 러닝 추천');
  assert.equal(r.poor, 'cut', '식단 살 돈이 없으면 무료 감량 러닝');
  assert.ok(['road', 'strength', 'mitt', 'spar', 'afternoon'].includes(r.safe), '한도 안이면 기존 능력치 추천: ' + r.safe);
  assert.equal(r.lowHp, 'rest', 'HP 50 미만이면 여전히 휴식');
});

/* ------------------------------------------------------------------ (7) 적자면 알바 안내 */
test('v9.20-7 가진 돈이 마이너스면 코치가 알바 탭을 안내한다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const keepM = S.money;
    S.money = -20000;
    const neg = coachSay(coachMission()).text;
    renderHome();
    const lobby = (document.getElementById('v7ctxt') || {}).textContent || '';
    S.money = 50000;
    const pos = coachSay(coachMission()).text;
    S.money = keepM;
    renderHome();
    return { neg, lobby, pos };
  });
  assert.match(r.neg, /알바/, '적자 코치 대사: ' + r.neg);
  assert.match(r.neg, /-20,000원/, '적자 금액을 알려 준다: ' + r.neg);
  assert.doesNotMatch(r.pos, /알바/, '흑자일 때는 알바 안내가 붙지 않는다');
  assert.match(r.lobby, /알바/);
});
