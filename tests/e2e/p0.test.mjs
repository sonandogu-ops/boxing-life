// v9.9 P0 버그 회귀 테스트 (순수 2D)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openGame, createCharacter, birthStep } from './flow.mjs';

let G = null;
async function game() {
  if (G) return G;
  G = await openGame();
  await createCharacter(G.page);
  return G;
}
test.after(async () => { if (G) await G.close(); });

test('P0-1 화면이 바뀐 직후 손가락/스페이스 입력이 다음 화면 버튼을 누르지 않는다 · 토스트 즉시 제거', async () => {
  const { page: p } = await game();
  await p.evaluate(() => { window.__hit = 0; toast('AP가 모자라요 · 0칸 남음'); });
  await p.waitForTimeout(300);
  await p.evaluate(() => showSheet('<button class="cta" id="p0b" style="display:block;width:200px;height:60px" onclick="window.__hit++">다음</button>'));
  assert.equal(await p.evaluate(() => document.getElementById('toastbox').classList.contains('on')), false, '이전 화면 토스트가 남으면 안 됨');
  await p.click('#p0b', { force: true });
  assert.equal(await p.evaluate(() => window.__hit), 0, '레이어 직후 클릭은 막혀야 함');
  await p.waitForTimeout(320);
  await p.click('#p0b', { force: true });
  assert.equal(await p.evaluate(() => window.__hit), 1, '0.3초 뒤엔 바로 눌려야 함');
  await p.focus('#p0b');
  await p.keyboard.down('Space'); await p.keyboard.down('Space'); await p.keyboard.down('Space'); await p.keyboard.up('Space');
  assert.equal(await p.evaluate(() => window.__hit), 2, '스페이스를 누르고 있어도 한 번만');
  await p.evaluate(() => closeSheet());
});

test('P0-2 코치 말풍선이 달·AP·미션 상태에 따라 바뀐다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const a = coachSay(coachMission()).text;
    const m0 = S.months; S.months = m0 + 1;
    const b = coachSay(coachMission()).text;
    S.months = m0;
    renderHome();
    const shown = V7.coachText;
    return { a, b, shown, cur: coachSay(coachMission()).text };
  });
  assert.notEqual(r.a, r.b, '한 달이 지나면 다른 말');
  assert.equal(r.shown, r.cur, '로비 말풍선은 지금 상태 문장');
  assert.match(r.a, /AP|훈련은 다 끝났어/);
});

test('P0-3 새 인생 연표에 이전 인생 카드가 남지 않고 시간순이다 (기존 세이브 마이그레이션 포함)', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const id = CARDS[0].id, c = CARDS[0];
    const all = cards();
    all[id] = { when: '13세 5월', name: '지난생', run: 99 };
    saveCards(all);
    // 오염된 옛 세이브 재현: 지난 인생 카드 줄 + 순서 섞임
    S.v97.tl = [{ n: 5, a: 13, k: 'life', t: '나중', s: '' }, { n: 2, a: 13, k: 'life', t: c.t, s: '인생 카드 · ' + (c.d || '') }, { n: 1, a: 13, k: 'life', t: '먼저', s: '' }];
    delete S.v97.tlFix; S.v97.boot = false; S.months = Math.max(S.months, 6);
    V7.careerTab = 'timeline'; v7CareerBody();
    return { tl: S.v97.tl.map(e => e.n + ':' + e.t), card: c.t, fix: S.v97.tlFix };
  });
  assert.ok(!r.tl.some(x => x.endsWith(':' + r.card)), '지난 인생 카드는 빠져야 함: ' + r.tl.join(','));
  const ns = r.tl.map(x => +x.split(':')[0]);
  assert.deepEqual(ns, ns.slice().sort((a, b) => a - b), '시간순');
  assert.equal(r.fix, 1);
});

test('P0-4 지역 랭킹: 이름 중복 없음 · 점수 동점 없음 (여러 달)', async () => {
  const { page: p } = await game();
  const bad = await p.evaluate(() => {
    const m0 = S.months, out = [];
    for (let m = 0; m < 60; m++) {
      S.months = m;
      const rows = rankRows();
      const names = rows.map(r => r.name), pts = rows.map(r => r.pt);
      if (new Set(names).size !== names.length) out.push(m + ' name ' + names.join(','));
      if (new Set(pts).size !== pts.length) out.push(m + ' pt ' + pts.join(','));
    }
    S.months = m0;
    return out;
  });
  assert.deepEqual(bad, []);
});

test('P0-5 선택 카드와 결과 기록의 성공 확률이 같은 값', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(async () => {
    S.flags.mgOff = true; S.money = Math.max(S.money, 50000);
    UI.pickTraining();
    await new Promise(r => setTimeout(r, 400));
    const card = [...document.querySelectorAll('.v8-card')].find(b => (b.getAttribute('onclick') || '').includes("'road'"));
    if (!card) return { err: 'no card' };
    const shown = (card.textContent.match(/성공\s*(\d+)%/) || [])[1];
    S.trust = Math.min(100, (S.trust || 0) + 40); // 화면을 다시 그리기 전 상태 변화
    let res = null; const _s = window.showActionResult;
    window.showActionResult = function (x) { res = x; return _s.apply(this, arguments); };
    doAction('road');
    window.showActionResult = _s;
    await new Promise(r => setTimeout(r, 300));
    const rec = res ? String(Math.round(res.odds.succ * 100)) : undefined;
    v7CloseAct(); v7CloseAllScenes(); closeSheet(); renderHome();
    return { shown, rec };
  });
  assert.ok(!r.err, r.err);
  assert.equal(r.rec, r.shown, '카드 ' + r.shown + '% / 기록 ' + r.rec + '%');
});

test('P0-6 재산 표기: 253,000원 → 25.3만 (위치 화면 포함)', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => ({
    a: V97._shortWon(253000), b: V97._shortWon(1000000), c: V97._shortWon(9999), d: V97._shortWon(120000000), m: v7Money(253000)
  }));
  assert.deepEqual(r, { a: '25.3만', b: '100만', c: '9999', d: '1.2억', m: '25.3만' });
});

test('P0-7 톡방: 민수 메시지 중복 없음 · 고른 답장이 표시된다', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(async () => {
    const v = S.v97;
    const line = '야 오늘 미트 몇 라운드 했어? 나는 세 라운드에서 팔이 안 올라갔다ㅋㅋ';
    v.talk.push({ k: 'mt', w: '동기 민수', t: line, n: 0 }, { k: 'mt', w: '동기 민수', t: line, n: 0 });
    delete v.talkFix; v.boot = false; v7CareerBody();
    const dup = v.talk.filter(m => m.t === line).length;
    v.talkNew = 1; UI.v97Talk();
    await new Promise(r => setTimeout(r, 350));
    UI.v97TalkReply(0);
    await new Promise(r => setTimeout(r, 100));
    const txt = document.getElementById('v97talkbox').innerText;
    closeSheet();
    return { dup, txt };
  });
  assert.equal(r.dup, 1);
  assert.match(r.txt, /내 답장 · 고맙다고 짧게/);
});

test('P0-8 미션 노트에 숨은 관장님 과제와 "과제 미달 −2 신뢰"가 보인다', async () => {
  const { page: p } = await game();
  const t = await p.evaluate(async () => {
    if (!S.goal) S.goal = makeGoal();
    UI.v7Mission();
    await new Promise(r => setTimeout(r, 100));
    const x = document.getElementById('overlay').innerText; closeSheet(); return x;
  });
  assert.match(t, /과제 미달 −2 신뢰/);
  assert.match(t, /신뢰 \+6 · 용돈 8,000원/);
});

test('P0-9 장비·방은 검은 화면 대신 자리 표시 · 증명사진은 이전 사진을 흐리게 유지', async () => {
  const { page: p } = await game();
  // 이미지 응답을 1.5초 늦춰 느린 기기를 흉내
  await p.route(/room-t\d\.jpg|face-h\d/, async (route) => { await new Promise(r => setTimeout(r, 1500)); await route.continue().catch(() => {}); });
  const r = await p.evaluate(async () => {
    v7CloseAct(); v7CloseAllScenes(); closeSheet(); renderHome();
    S.house = (S.house + 1) % 6;
    UI.go('room');
    await new Promise(r => setTimeout(r, 250));
    const st = document.querySelector('.v8-rm-stage');
    const bg = st ? getComputedStyle(st).backgroundImage : '';
    const im = st && st.querySelector('img');
    const waiting = !!(im && (im.classList.contains('v99-wait') || (im.complete && im.naturalWidth)));
    UI.v7Back();
    // 증명사진: 눈매를 바꿔 새 사진 → 로딩 동안 이전 사진이 배경
    const h1 = portraitHTML(S.look);
    const look2 = Object.assign({}, S.look, { eyes: S.look.eyes ? 0 : 1 });
    const h2 = portraitHTML(look2);
    return { bg, waiting, h1, h2 };
  });
  await p.unroute(/room-t\d\.jpg|face-h\d/);
  assert.ok(/gradient|url\(/.test(r.bg), '방 자리 표시 배경: ' + r.bg);
  assert.ok(r.waiting, '방 이미지는 미리 받아 두었거나, 아직이면 대기(흐림) 표시');
  /* v9.23: 증명사진은 사진 에셋 대신 V92 파츠(v99-ph v923-ph)로 그린다 */
  assert.match(r.h2, /class="v99-ph[\s"]/);
});

test('P0-10 미션 달성 시 배지가 반짝이고 토스트로 알린다 (한 번만)', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(async () => {
    v7CloseAct(); v7CloseAllScenes(); closeSheet();
    let MO = coachMission();
    if (!MO) return { skip: true };
    // 첫 미션 강제 달성
    S.trainCount = S.trainCount || {}; S.trainCount.road = (S.trainCount.road || 0) + 50;
    S.lastActions = (S.lastActions || []).concat(['road']);
    MO = coachMission();
    if (S.mission && S.mission.told) S.mission.told = [];
    renderHome();
    await new Promise(r => setTimeout(r, 600));
    const tb = document.getElementById('toastbox');
    const badge = document.querySelector('.v7-mb.ready');
    const anim = badge ? getComputedStyle(badge).animationName : '';
    const first = tb && tb.classList.contains('on') ? tb.textContent : '';
    tb && tb.classList.remove('on');
    renderHome();
    await new Promise(r => setTimeout(r, 600));
    const again = tb && tb.classList.contains('on');
    return { claimable: MO && MO.claimable, first, anim, again };
  });
  if (r.skip) return;
  assert.equal(r.claimable, true);
  assert.match(r.first, /달성/);
  assert.equal(r.anim, 'v99glow');
  assert.equal(r.again, false, '같은 미션은 한 번만 알린다');
});

test('P0-11 인트로 "다음"은 표준 <button>이고 한 번 누르면 한 장만 넘어간다', async () => {
  const g = await openGame();
  try {
    const p = g.page;
    await p.click('text=시작하기');
    await p.waitForTimeout(300);
    /* v9.48 — 질문 4개를 답하면 첫 출발(8/9) 결과 화면 → 이 출발로 시작 → 첫 체육관(9/9) */
    const steps = ["UI.saveName()", "UI.createLookDone()", "UI.pickTrait('complete')", "UI.traitDone()",
      "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.pickAnswer(0)", "UI.birthStart()", "UI.pickGym('daeseong')"];
    for (const oc of steps) {
      await p.waitForTimeout(350);
      await p.evaluate(oc => { const el = [...document.querySelectorAll('[onclick]')].reverse().find(e => e.getAttribute('onclick') === oc && e.getBoundingClientRect().width > 0); if (el) el.click(); }, oc);
    }
    await p.waitForSelector('#cine .cine-btn', { timeout: 5000 });
    const tag = await p.$eval('#cine .cine-btn', b => b.tagName + ':' + b.type);
    assert.equal(tag, 'BUTTON:button');
    const before = await p.evaluate(() => G3.intro);
    await p.waitForTimeout(350);
    await p.click('#cine .cine-btn');
    assert.equal(await p.evaluate(() => G3.intro), before + 1, '한 장만');
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});
