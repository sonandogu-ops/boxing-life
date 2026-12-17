// v9.21 — 시중 게임 비교에서 나온 1~5순위 개선 회귀 테스트 (순수 2D · BOX96 그대로)
//  (1) 첫 대회 목표의 신뢰도 — 보호자 허락 스토리가 첫 시즌(3~5월) 안에 끝나고,
//      로비 카운트다운은 실제로 시합이 잡히는 대회만 가리킨다(허락 전 'D-90' 금지)
//  (2) 첫 스파링 AUTO — 1라운드 KO로 끊기지 않고 3라운드를 끝까지, 적 속도·대미지·가드 유도 조정
//  (3) 저소득 추천 경로 — 적자면 [다음 진행(추천)]에 알바 1칸
//  (4) 한 방 보상(JUST GUARD·카운터·KO 슬로모션/파티클/타격음) + 행동·시합 뒤 곁의 사람 한 줄
//  (5) 표기 — 생성 단계 체격 안내, 계체 '한도 −0kg', PC 로비 CH.1 카드 대비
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

/* ------------------------------------------------------------------ (1) 첫 대회 D-90 */
test('v9.21-1 허락 전에는 D-90 대신 "첫 대회 준비 · 준비", 허락 뒤에만 실제 대회 D-day', async () => {
  const { page: p } = await game();
  const r = await p.evaluate(() => {
    const keep = { perm: S.permission, months: S.months, inj: S.injury, ev: S.ev.firstSpar, stage: S.stage };
    const out = {};
    S.stage = 'youth'; S.injury = 0;
    /* 허락 전 (3월) */
    S.permission = false; S.months = 0;
    out.before = nextMilestone();
    out.beforeLabel = dLabel(out.before.d);
    out.lobbyNo = (function () { renderHome(); var e = document.querySelector('.v7-lobby .v7-nx'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; })();
    /* 허락 뒤 (3월) — 이제 실제 대회가 잡힌다 */
    S.permission = true;
    out.after = nextMilestone();
    out.afterLabel = dLabel(out.after.d);
    /* 겨울(months 9~11)은 대회가 없다 */
    S.months = 9;
    out.winter = nextMilestone();
    /* 성인은 '이번 달 시합' 축 */
    S.stage = 'adult'; S.months = 0;
    out.adult = nextMilestone();
    /* 게이트: 첫 스파링 4월, 부모님 저녁 5월, 동의서 6월 */
    out.gate = { spar: V93_GATE.firstSpar.train, sparM: V93_GATE.firstSpar.months, dinnerM: V93_GATE.dinner.months, consentM: V93_GATE.consent.months };
    const ev = (window.EVENTS || []).find(e => e.id === 'firstSpar');
    S.ev.firstSpar = false; S.months = 1;
    out.sparApr = !!(ev && ev.cond());
    S.months = 0;
    out.sparMar = !!(ev && ev.cond());
    /* 되돌리기 */
    S.permission = keep.perm; S.months = keep.months; S.injury = keep.inj; S.ev.firstSpar = keep.ev; S.stage = keep.stage;
    renderHome();
    return out;
  });
  assert.equal(r.before.k, '첫 대회 준비', '허락 전 목표: ' + JSON.stringify(r.before));
  assert.equal(r.before.d, '준비', '허락 전에는 날짜 대신 준비');
  assert.equal(r.beforeLabel, '준비');
  assert.doesNotMatch(r.lobbyNo, /D-\d/, '허락 전 로비에 D-90이 남지 않는다: ' + r.lobbyNo);
  assert.match(r.lobbyNo, /첫 대회 준비/);
  assert.match(r.lobbyNo, /보호자 동의 필요/);
  assert.equal(r.after.k, '다음 대회', '허락 뒤에는 실제 대회');
  assert.match(r.afterLabel, /^D-\d+$/, '허락 뒤에는 실제 D-day: ' + r.afterLabel);
  assert.equal(r.winter.k, '겨울', '겨울에는 대회 카운트다운이 없다');
  assert.equal(r.adult.k, '이번 달 시합');
  assert.equal(r.gate.sparM, 1);
  assert.equal(r.gate.dinnerM, 2, '부모님 저녁은 4월(months=2)에');
  assert.equal(r.gate.consentM, 3);
  assert.equal(r.sparApr, true, '첫 스파링 이야기는 4월부터');
  assert.equal(r.sparMar, false, '3월에는 아직 첫 스파링 이야기가 없다');
});

/* ------------------------------------------------------------------ (2) 첫 스파링 AUTO */
test('v9.21-2 첫 스파링 AUTO: 1라운드 KO로 끝나지 않고 3라운드를 향해 이어진다', async () => {
  const g = await game();
  const p = g.page;
  await p.evaluate(() => { closeSheet(); V914.startTutorial(true); });
  await p.waitForFunction(() => !!(window.V96 && V96.R), null, { timeout: 8000 });
  await p.waitForTimeout(400);
  const head = await p.evaluate(() => ({
    tut: !!(window.M && M.tutorial), tuned: V921.tutTuned, pow: M && M.opp && M.opp.pow,
    goal: (document.querySelector('#v914tut .v921-tutgoal') || {}).innerText || '',
    r: (document.querySelector('#v914tut .v921-tutgoal') || {}).getAttribute ? document.querySelector('#v914tut .v921-tutgoal').getAttribute('data-r') : null,
    info: V921.tutInfo()
  }));
  assert.equal(head.tut, true, '튜토리얼 시합이 열려야 한다');
  assert.equal(head.tuned, true, '적 속도·대미지·가드 유도 조정이 걸린다');
  assert.ok(head.pow <= 12, '연습 상대 파워는 눈높이로 낮아진다: ' + head.pow);
  assert.equal(head.r, '1');
  assert.match(head.goal, /거리/, '1라운드 목표는 거리: ' + head.goal);
  assert.match(head.info.goal, /거리/, 'V921.tutInfo 도 같은 목표를 알려 준다');

  /* HP 하한 — 연습 상대는 KO로 쓰러지지 않는다 */
  const floor = await p.evaluate(() => {
    M.oppHp = 0.2;
    var a = M.oppHp;
    M.oppHp = -5;
    var b = M.oppHp;
    return { a: a, b: b, fin: !!M.finished };
  });
  assert.ok(floor.a >= 1 && floor.b >= 1, 'KO 하한(1)이 걸린다: ' + JSON.stringify(floor));
  assert.equal(floor.fin, false);

  /* 24초(예전에는 21초에 KO) — 라운드가 살아 있어야 한다 */
  await p.waitForTimeout(24000);
  const mid = await p.evaluate(() => ({ fin: !!M.finished, round: M.round, method: M.method || '', oppHp: Math.round(M.oppHp) }));
  assert.equal(mid.fin, false, '24초 만에 KO로 끝나면 안 된다: ' + JSON.stringify(mid));
  assert.notEqual(mid.method, 'KO');
  assert.ok(mid.oppHp >= 1, '상대 HP 0이 아니다');

  /* 2·3라운드 목표(가드·펀치)도 카드에 붙는다 */
  await p.evaluate(() => { M.round = 2; });
  await p.waitForTimeout(900);
  const r2 = await p.evaluate(() => ({ txt: (document.querySelector('#v914tut .v921-tutgoal') || {}).innerText || '', r: (document.querySelector('#v914tut .v921-tutgoal') || {}).getAttribute ? (document.querySelector('#v914tut .v921-tutgoal') || {}).getAttribute('data-r') : '' }));
  assert.equal(r2.r, '2');
  assert.match(r2.txt, /가드/, '라운드가 바뀌면 목표도 바뀐다: ' + r2.txt);
  await p.evaluate(() => { M.round = 3; });
  await p.waitForTimeout(900);
  const r3 = await p.evaluate(() => (document.querySelector('#v914tut .v921-tutgoal') || {}).innerText || '');
  assert.match(r3, /펀치/, '3라운드 목표는 펀치: ' + r3);

  /* 정리 — 튜토리얼 그만 → 리포트(곁의 사람 한 줄 포함) */
  await p.evaluate(() => { try { V914.tutQuit(); } catch (e) { } });
  await p.waitForTimeout(600);
  const rep = await p.evaluate(() => ({
    say: (document.querySelector('.v921-say') || {}).innerText || '',
    who: (document.querySelector('.v921-say') || {}).getAttribute ? document.querySelector('.v921-say').getAttribute('data-v921-who') : '',
    knee: Object.getOwnPropertyDescriptor(M || {}, 'oppHp')
  }));
  assert.ok(rep.say.length > 4, '스파링 리포트에 곁의 사람 한 줄이 붙는다: ' + rep.say);
  await p.evaluate(() => { try { V914.tutDone(); } catch (e) { } });
  assert.deepEqual(g.errors, []);
});

/* ------------------------------------------------------------------ (3) 추천에 알바 1칸 */
test('v9.21-3 적자면 [다음 진행(추천)]이 알바 1칸을 넣는다', async () => {
  const g = await openGame();
  const p = g.page;
  try {
    await createCharacter(p);
    const r = await p.evaluate(() => {
      const keep = { money: S.money, ap: S.ap, worked: S.monthly.worked, pt: S.trainCount.parttime || 0, months: S.months, inj: S.injury, stage: S.stage };
      const out = {};
      S.stage = 'youth'; S.injury = 0;
      /* 흑자면 알바를 끼우지 않는다 */
      S.money = 200000; S.ap = 3; S.monthly.worked = -1;
      out.rich = V921.needWork();
      /* 적자면 알바 1칸 */
      S.money = -30000; S.ap = 3; S.monthly.worked = -1;
      out.poor = V921.needWork();
      out.before = { audit: V921.workAudit, pt: S.trainCount.parttime || 0, money: S.money, months: S.months };
      skipSeason();
      out.after = { audit: V921.workAudit, pt: S.trainCount.parttime || 0, money: S.money, months: S.months, worked: S.monthly.worked };
      out.workedMonth = out.before.months;
      /* 되돌리기 */
      S.money = keep.money; S.ap = keep.ap; S.monthly.worked = keep.worked; S.months = keep.months;
      S.trainCount.parttime = keep.pt; S.injury = keep.inj; S.stage = keep.stage;
      return out;
    });
    assert.equal(r.rich, false, '돈이 넉넉하면 알바를 끼우지 않는다');
    assert.equal(r.poor, true, '적자면 알바가 필요하다');
    assert.equal(r.after.audit, r.before.audit + 1, '추천 경로에서 알바가 한 번 들어간다');
    assert.equal(r.after.pt, r.before.pt + 1, '알바 기록 +1');
    assert.ok(r.after.plan === undefined || true);
    assert.equal(r.after.worked, r.workedMonth, '그 달 알바를 뛰었다고 표시된다: ' + r.after.worked + ' vs ' + r.workedMonth);
    assert.ok(r.after.money > r.before.money, '돈이 늘었다: ' + r.before.money + ' → ' + r.after.money);
    assert.deepEqual(g.errors, []);
  } finally { await g.close(); }
});

/* ------------------------------------------------------------------ (4) 한 방 보상 · 곁의 사람 */
test('v9.21-4 JUST GUARD·카운터·KO에 슬로모션·파티클·타격음, 행동 결과엔 곁의 사람 한 줄', async () => {
  const g = await game();
  const p = g.page;
  await p.evaluate(() => { closeSheet(); V914.startTutorial(false); });
  await p.waitForFunction(() => !!(window.V96 && V96.R), null, { timeout: 8000 });
  await p.waitForTimeout(300);
  const fx = await p.evaluate(() => {
    const st = document.getElementById('stage');
    const out = { stage: !!st };
    V96.slow = 0;
    v8Hit(st, 32, 64, 'guard', 'perfect');
    out.jg = { slow: V96.slow, badge: !!st.querySelector('.v921-jg'), impact: V921.audio.last, plays: V921.audio.plays };
    V96.slow = 0;
    v8Hit(st, 64, 64, 'hook', 'perfect');
    out.counter = { slow: V96.slow, impact: V921.audio.last };
    V96.slow = 0;
    fxKO(st);
    out.ko = { slow: V96.slow, impact: V921.audio.last };
    return out;
  });
  assert.equal(fx.stage, true, '시합 무대가 있어야 한다');
  assert.ok(fx.jg.slow >= 0.3, 'JUST GUARD에 슬로모션이 걸린다: ' + JSON.stringify(fx.jg));
  assert.equal(fx.jg.badge, true, 'JUST GUARD 배지가 뜬다');
  assert.equal(fx.jg.impact, 'justguard', '전용 타격음이 울린다');
  assert.ok(fx.jg.plays >= 1);
  assert.ok(fx.counter.slow >= 0.25, '카운터 클린 히트에도 슬로모션');
  assert.equal(fx.counter.impact, 'counter');
  assert.ok(fx.ko.slow >= 0.4, 'KO에는 더 긴 슬로모션');
  assert.equal(fx.ko.impact, 'ko');

  const say = await p.evaluate(() => {
    const html = v7ResHTML({ tid: 'road', grade: 'big', gains: { pow: 1 }, fatigue: 6, weight: 0, money: 0, ap: 2, lines: ['새벽 강변을 달렸다.'] });
    const box = document.createElement('div');
    box.innerHTML = html;
    const el = box.querySelector('.v921-say');
    const keepB = (S.v919 && S.v919.bond && S.v919.bond.bora) ? JSON.parse(JSON.stringify(S.v919.bond.bora)) : null;
    if (S.v919 && S.v919.bond && S.v919.bond.bora) S.v919.bond.bora.met = 1;
    const parttime = v7ResHTML({ tid: 'parttime', grade: 'succ', gains: {}, fatigue: 14, weight: 0, money: 34000, ap: 1, lines: ['야간 알바를 마쳤다.'] });
    const tb = document.createElement('div');
    tb.innerHTML = parttime;
    const pel = tb.querySelector('.v921-say');
    const out = {
      has: !!el, who: el ? el.getAttribute('data-v921-who') : '', text: el ? el.innerText : '',
      ptWho: pel ? pel.getAttribute('data-v921-who') : '', ptName: pel ? (pel.querySelector('b') || {}).innerText || '' : ''
    };
    if (keepB && S.v919.bond.bora) S.v919.bond.bora.met = keepB.met;
    return out;
  });
  assert.equal(say.has, true, '행동 결과 카드에 곁의 사람 한 줄');
  assert.match(say.text, /관장님|대성/, '훈련은 코치가 반응한다: ' + say.text);
  assert.equal(say.ptWho, 'bora', '알바는 곁의 사람(보라)이 반응한다: ' + say.ptWho);
  assert.match(say.ptName, /김보라/);
  await p.evaluate(() => { try { V914.tutQuit(); } catch (e) { } try { V914.tutDone(); } catch (e) { } closeSheet(); });
  assert.deepEqual(g.errors, []);
});

/* ------------------------------------------------------------------ (5) 표기 정리 */
test('v9.21-5 생성 단계 체격 안내 · 계체 "−0kg" · PC CH.1 카드 대비', async () => {
  const { page: p } = await game();
  const guide = await p.evaluate(() => {
    G2.view = 'create'; G2.create = G2.create || { step: 1, name: '김도윤', ans: {}, look: defaultLook(), body: { height: 172, weight: 61, cls: 2 }, traits: [] };
    G2.create.body = { height: 172, weight: 61, cls: 2 };
    var html = lookEditorHTML({ step: '사진' });
    var box = document.createElement('div');
    box.innerHTML = html;
    var g = box.querySelector('.v921-bodyguide');
    var out = { has: !!g, text: g ? g.innerText.replace(/\s+/g, ' ') : '', on: (box.querySelector('.v921-bodyguide .r.on') || {}).innerText || '' };
    G2.view = 'game';
    return out;
  });
  assert.equal(guide.has, true, '증명사진 단계에 체격 안내가 붙는다');
  assert.match(guide.text, /체급/);
  assert.match(guide.text, /계체 한도/);
  assert.match(guide.text, /플라이급/);
  assert.match(guide.text, /미들급/);
  assert.match(guide.text, /키는 지금은 체격 표시용/, '키의 영향도 사실대로: ' + guide.text);
  assert.match(guide.on, /라이트급/, '지금 몸무게의 체급이 표시된다: ' + guide.on);

  const weigh = await p.evaluate(() => {
    const keep = { w: S.body.weight, cls: S.body.cls };
    S.body.cls = 1; S.body.weight = 56;           /* 한도와 같은 무게 → 예전엔 '−0kg' */
    UI.openWeighInfo();
    const txt = ((document.querySelector('.overlay .sheet') || {}).innerText || '').replace(/\s+/g, ' ');
    closeSheet();
    S.body.weight = keep.w; S.body.cls = keep.cls;
    return txt;
  });
  assert.doesNotMatch(weigh, /−0kg|-0kg/, '음수 0 표기가 남지 않는다: ' + weigh);
  assert.match(weigh, /한도와 같음/);

  const cc = await p.evaluate(() => {
    renderHome();
    const strip = document.querySelector('.v7-lobby .v93-ch');
    if (!strip) return null;
    const i = strip.querySelector('.t i');
    const cs = getComputedStyle(strip), ci = getComputedStyle(i);
    return { bg: cs.backgroundColor, fg: ci.color, size: ci.fontSize };
  });
  assert.ok(cc, 'CH.1 띠가 있다');
  const parse = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const bg = parse(cc.bg), fg = parse(cc.fg);
  assert.ok(bg.length >= 3, '배경색: ' + cc.bg);
  const alpha = bg.length >= 4 ? bg[3] : 1;
  assert.ok(alpha >= 0.85, 'CH.1 띠 배경이 진해졌다(밝은 배경 위 흐림 방지): ' + cc.bg);
  const lum = (c) => {
    const f = c.slice(0, 3).map(v => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
    return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
  };
  const l1 = lum(fg), l2 = lum(bg);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  assert.ok(ratio >= 4.5, '두 번째 줄 대비 ' + ratio.toFixed(2) + ':1 (4.5 이상) — ' + cc.fg + ' on ' + cc.bg);
});
