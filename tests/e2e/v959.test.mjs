// v9.59 — 버그 2번: 「링 밖의 가족」 엔딩 0% 수정
//   enc-* · v950 알바 조우가 만든 S.v933.partner 가 S.love 와 끊겨 있어 UI.marry 청혼이 열리지 않던 문제.
//   S.love ↔ S.v933.partner 를 하나의 연인(loverOf)으로 묶어 UI.marry · 인연 화면 · 엔딩 판정을 일원화한다.
//   새 저장 키 0 — S.married / S.love / S.v933.partner / S.v97.dateAt 만 그대로 쓴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const B957 = HTML.slice(HTML.indexOf('<!-- V957S -->'), HTML.indexOf('<!-- V957E -->') + 15);
const B933 = HTML.slice(HTML.indexOf('<!-- V933S -->'), HTML.indexOf('<!-- V933E -->') + 15);

async function boot(t) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(600);
  await g.page.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await g.page.waitForTimeout(200);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); };

/* 5-5(세계 타이틀)까지 깬 인생 · 연애 상태 초기화 — v947b 기준선과 같은 상태 */
async function toCh5Done(p, extra) {
  await p.evaluate((extra) => {
    const V = V946;
    S.v946.clear = {}; S.v946.paid = {}; S.v946.pick = {}; S.v946.titles = [];
    V.stages.forEach(s => { if (s.ch < 5) { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; } });
    ['5-1', '5-2', '5-3', '5-4', '5-5'].forEach(id => { S.v946.clear[id] = 1; S.v946.paid[id] = 1; });
    S.v946.mig = 1; S.v946.v = 2;
    S.v947 = undefined;
    S.pro = true; S.worldTitle = 1; S.age = 24; S.months = 132; S.trust = 80; S.money = 600000; S.fatigue = 30; S.injury = 0;
    S.sparCount = 5; S.wins = 10; S.fans = 30; S.defenses = 0; S.house = 0; S.independent = false; S.titles = 0; S.ending = ''; S.ended = false;
    S.v926 = S.v926 || {}; S.v926.defenses = { rookie: 0, national: 0, korean: 0, orient: 0, world: 0 };
    S.v933 = S.v933 || {}; S.v933.partner = ''; S.v933.owned = {}; S.love = null; S.married = false;
    S.v97 = S.v97 || {}; S.v97.dateAt = -1; S.v97.snap = null;
    S.story = {}; S.ev = {}; S.flags = S.flags || {}; S.flags.archived = false; S.flags.marriage = 0;
    if (extra) Object.assign(S, extra);
    ensureState(S); save();
  }, extra || null);
}

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.59-0 정적: V959 연결부 존재 · v933 파트너 유지 조건 · embed 일치 · 새 저장 키 0', () => {
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  assert.match(B957, /function partnerOf\(s\)/);
  assert.match(B957, /function loverOf\(s\)/);
  assert.match(B957, /function canMarry\(s\)/);
  assert.match(B957, /V959\.loverOf = loverOf; V959\.partnerOf = partnerOf; V959\.canMarry = canMarry;/);
  assert.match(B957, /W\.marry = marry959;\s*\n\s*if \(W\.UI\) UI\.marry = marry959;/);
  assert.match(B957, /UI\.v97Date = function \(\) \{\s*\n\s*var s = st\(\);\s*\n\s*if \(s && !s\.love && partnerOf\(s\)\) return partnerDate\(\);/);
  /* v933 — 결혼한 배우자(partner)는 지우지 않고, 다른 S.love 가 있을 때만 정리 */
  assert.match(B933, /if \(st\.love && d\.partner\) d\.partner = '';/);
  assert.match(B933, /if \(S\.love\) \{ if \(d\.partner\) \{ d\.partner = ''; ch = true; \} \}/);
  assert.equal(B933.includes('if ((st.love || st.married) && d.partner)'), false);
  assert.equal(B933.includes('if (S.love || S.married) { if (d.partner)'), false);
  /* 새 저장 키 0 — S/s 에 v959 필드를 만들지 않는다(함수 플래그 __v959 만) */
  assert.doesNotMatch(B957, /[Ss]\.v959\b/, '새 저장 키(v959) 없음');
  assert.doesNotMatch(B957, /https?:|localStorage|sessionStorage|fetch\(|data:image/, '금지 패턴 없음');
});

/* ---------------------------------------------------------------------- 1. 단위 — loverOf · canMarry */
test('v9.59-1 단위: S.love 와 S.v933.partner 를 한 연인으로 읽는다 · 청혼 조건(호감 70 · 집 2↑ · 20세↑ · 미혼)', async t => {
  const g = await boot(t), p = g.page;
  const r = await p.evaluate(() => {
    const o = {};
    /* 기존 S.love (고정 인연) 경로는 그대로 */
    S.love = { id: 'seoa', aff: 80 }; S.v933.partner = ''; S.married = false; S.house = 2; S.age = 20;
    var lv = V959.loverOf(S);
    o.love = { name: lv.name, from: lv.from, aff: lv.aff, img: lv.img, can: V959.canMarry(S) };
    /* S.love 없이 v933 파트너만 있는 세이브 */
    S.love = null; S.v933.partner = 's-01'; S.v933.owned['s-01'] = { n: 1, aff: 10, at: 0 };
    lv = V959.loverOf(S);
    o.partner = { id: lv.id, name: lv.name, from: lv.from, aff: lv.aff, img: lv.img, tier: lv.tier, can: V959.canMarry(S) };
    o.p10 = V959.canMarry(S);
    S.v933.owned['s-01'].aff = 69; o.p69 = V959.canMarry(S);
    S.v933.owned['s-01'].aff = 70; o.p70 = V959.canMarry(S);
    S.house = 1; o.house1 = V959.canMarry(S); S.house = 2;
    S.age = 19; o.age19 = V959.canMarry(S); S.age = 20;
    o.p20 = V959.canMarry(S);
    S.married = true; o.married = V959.canMarry(S); S.married = false;
    /* 자격 미달이면 UI.marry 는 결혼시키지 않는다 */
    S.v933.owned['s-01'].aff = 10; S.money = 500000;
    var m0 = UI.marry();
    o.rej = { ret: m0, married: S.married, money: S.money };
    /* v933 고정 인연은 파트너로 보지 않는다 */
    S.v933.partner = 'b-02'; o.fixed = V959.partnerOf(S);
    return o;
  });
  assert.deepEqual(r.love, { name: '윤서아', from: 'love', aff: 80, img: r.love.img, can: true });
  assert.match(r.love.img, /love-s\.jpg$/);
  assert.equal(r.partner.id, 's-01'); assert.equal(r.partner.name, '백하영'); assert.equal(r.partner.from, 'partner');
  assert.equal(r.partner.aff, 10); assert.equal(r.partner.tier, 'S'); assert.match(r.partner.img, /assets\/v933\/lovers\/s-01\.webp$/);
  assert.equal(r.p10, false); assert.equal(r.p69, false); assert.equal(r.p70, true);
  assert.equal(r.house1, false); assert.equal(r.age19, false); assert.equal(r.p20, true); assert.equal(r.married, false);
  assert.deepEqual(r.rej, { ret: false, married: false, money: 500000 });
  assert.equal(r.fixed, null);
  clean(g);
});

/* ---------------------------------------------------------------------- 2. enc-* 자연 연애 조우 → 청혼 → 「링 밖의 가족」 */
test('v9.59-2 enc-study 수락 → S.v933.partner(호감 10) → 안부·데이트로 호감 70↑ → UI.marry 결혼 → 27세 「링 밖의 가족」 엔딩·도감', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p);

  /* 자연 연애 조우(enc-study) 수락 — S.love 는 여전히 null, S.v933.partner 만 생긴다 */
  const enc = await p.evaluate(() => {
    const ok = V946.ep('enc-study'); const n = G2.storyNode;
    if (!ok || !n) return { ok };
    UI.chooseV5(0);
    const sh = document.querySelector('.overlay .sheet'); const txt = sh ? sh.innerText.replace(/\s+/g, ' ') : '';
    UI.closeSheet();
    const d = S.v933, id = d.partner;
    return { ok: true, id: n.id, txt, partner: id, aff: d.owned[id] && d.owned[id].aff, love: S.love, married: S.married };
  });
  assert.equal(enc.ok, true); assert.equal(enc.id, 'enc-study');
  assert.match(enc.txt, /연인 카드/);
  assert.ok(enc.partner, 'S.v933.partner 설정'); assert.equal(enc.aff, 10);
  assert.equal(enc.love, null); assert.equal(enc.married, false);

  /* 24세·부모님 집 · 호감 10 — 아직 청혼 조건 아님 → 인연 화면/선수 패널은 조건 안내를 보여 준다 */
  const before = await p.evaluate(() => {
    S.age = 24; S.house = 0; S.independent = false; S.money = 900000; save();
    UI.v97Love();
    const sh = document.querySelector('.overlay .sheet');
    const card = document.querySelector('[data-v959-partner]');
    const o = {
      loveSolo: !!(sh && sh.innerText.indexOf('지금은 혼자예요') >= 0),
      card: !!card, need: !!(card && card.querySelector('[data-v959-need]')), propose: !!(card && card.querySelector('[data-v959-propose]')),
      needTxt: (card && card.querySelector('[data-v959-need]') || {}).innerText || '', dateBtn: !!(card && card.querySelector('[data-v959-date]')),
      body: v9PlayerBody(), marry: UI.marry(), married: S.married
    };
    UI.closeSheet();
    o.bodyCard = o.body.indexOf('data-v959-partner="1"') >= 0; o.bodyStale = o.body.indexOf('아직 곁에 사람이 없어요') >= 0;
    return o;
  });
  assert.equal(before.loveSolo, false, '인연 화면이 "지금은 혼자예요"로 보이지 않는다');
  assert.equal(before.card, true, '인연 화면에 파트너 카드');
  assert.equal(before.need, true); assert.equal(before.propose, false);
  assert.match(before.needTxt, /호감도 70\(지금 10\)/);
  assert.equal(before.dateBtn, true);
  assert.equal(before.bodyCard, true, '선수 화면 인연 패널이 파트너 카드로 바뀐다');
  assert.equal(before.bodyStale, false, '곁에 사람이 없어요 문구가 남지 않는다');
  assert.equal(before.marry, false); assert.equal(before.married, false);

  /* 실제 호감도 올리기 — 데이트(UI.v97Date · +14 · 한 달 1회) · 안부(V933.visit · +12 · 한 달 1회) */
  const grow = await p.evaluate(() => {
    const id = S.v933.partner, log = [];
    S.months = 140; S.v97.dateAt = -1; S.v933.visitAt = -99;
    for (let i = 0; i < 6 && (S.v933.owned[id].aff || 0) < 70; i++) {
      const d1 = UI.v97Date();                        /* 데이트 +14 */
      document.querySelector('.overlay') && closeSheet();
      const d2 = UI.v97Date();                        /* 같은 달 두 번째는 거절 */
      closeSheet();
      const v1 = V933.visit(id);                      /* 안부 +12 (showLover 시트) */
      closeSheet();
      log.push({ i, d1, d2, v1, aff: S.v933.owned[id].aff });
      S.months += 1; S.v97.dateAt = -1; S.v933.visitAt = -99; save();
    }
    return { log, aff: S.v933.owned[id].aff, money: S.money };
  });
  assert.equal(grow.log[0].d1, true, '첫 데이트 성공'); assert.equal(grow.log[0].d2, false, '같은 달 두 번째 데이트 거절');
  assert.equal(grow.log[0].v1, true, '안부 성공'); assert.equal(grow.log[0].aff, 10 + 14 + 12);
  assert.ok(grow.aff >= 70, '호감 70 이상: ' + grow.aff);

  /* 20세 · 독립한 집(house 2) · 호감 70↑ → 청혼 버튼 표시 · UI.marry 실행 */
  const marry = await p.evaluate(() => {
    S.age = 20; S.house = 2; S.independent = true; S.money = 900000; save();
    const id = S.v933.partner, nm = V959.loverOf(S).name;
    UI.v97Love();
    const btn = document.querySelector('[data-v959-propose]');
    const hasBtn = !!btn;
    UI.closeSheet();
    V933.showLover(id);
    const dbtn = document.querySelector('.v933-sheet [data-v959-propose]');
    const dhas = !!dbtn; closeSheet();
    const body = v9PlayerBody(); const bhas = body.indexOf('data-v959-propose="1"') >= 0;
    const m0 = S.money;
    const ok = UI.marry();
    const sh = document.querySelector('.overlay .sheet');
    const out = {
      hasBtn, dhas, bhas, ok, nm, married: S.married, moneyDelta: S.money - m0,
      card: !!(cards()['marriage']), h3: sh ? sh.querySelector('h3').innerText : '',
      bodyTxt: sh ? sh.innerText : '', partner: S.v933.partner, love: S.love
    };
    closeSheet();
    return out;
  });
  assert.equal(marry.hasBtn, true, '인연 화면 청혼 버튼');
  assert.equal(marry.dhas, true, 'v933 도감 상세 청혼 버튼');
  assert.equal(marry.bhas, true, '선수 화면 인연 패널 청혼 버튼');
  assert.equal(marry.ok, true, 'UI.marry 실행');
  assert.equal(marry.married, true, 'S.married');
  assert.equal(marry.moneyDelta, -300000, '결혼 비용 300,000원');
  assert.equal(marry.card, true, '결혼 인생 카드');
  assert.equal(marry.h3, marry.nm + '와');
  assert.match(marry.bodyTxt, /작은 예식장에서 서약/);
  assert.equal(marry.partner, await p.evaluate(() => S.v933.partner), '결혼 후에도 배우자(partner) 유지');

  /* 결혼 후 — ensureState(부팅) · 월 마감에도 배우자가 지워지지 않고 v935 버프 유지 */
  const keep = await p.evaluate(() => {
    const id = S.v933.partner;
    ensureState(S);
    const afterEns = S.v933.partner;
    const act = V935.active();
    /* 월 마감 한 번(달이 넘어가는 경우)에도 유지 */
    S.ap = 0; S.flags.confirmEnd = false; S.ended = false; save();
    endMonth();
    closeSheet();
    const afterMonth = S.v933.partner;
    save();
    var ls = null; try { ls = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { }
    return { id, afterEns, afterMonth, active: act && { id: act.id, stat: act.stat }, savedPartner: (ls && ls.v933 && ls.v933.partner) || '', savedMarried: !!(ls && ls.married) };
  });
  assert.equal(keep.afterEns, keep.id, 'ensureState 후 배우자 유지');
  assert.equal(keep.afterMonth, keep.id, '월 마감 후 배우자 유지');
  assert.ok(keep.active && keep.active.id === keep.id && keep.active.stat > 0, '결혼 후에도 v935 등급 버프 유지');
  assert.equal(keep.savedPartner, keep.id); assert.equal(keep.savedMarried, true);
  await p.evaluate(() => { closeSheet(); S.months = 168; S.age = 27; S.ended = false; S.flags = S.flags || {}; S.flags.archived = false; S.titles = 0; S.wins = 10; S.koWins = 4; save(); });

  /* 27세 은퇴 — 루트 엔딩(7-5/7-6 등) 미달 · 결혼 → 「링 밖의 가족」 · 도감 반영 */
  const end = await p.evaluate(() => {
    const nm = V959.loverOf(S).name;
    const pre = { endK: V947B.endingOf(S).k, got: !!V947B.E.family.got(S) };
    ending();
    const box = document.querySelector('.ending-in');
    const rec = readHall().slice(-1)[0];
    const dex = V947B.dexHTML();
    return {
      nm, pre, h1: box ? box.querySelector('h1').innerText : '', sEnding: S.ending, endK: S.v947.ending,
      family: S.v947.endings.family === 1, kind: rec && rec.kind, recLove: rec && rec.love, recMarried: rec && rec.married,
      block: (document.querySelector('[data-v947-end]') || {}).innerText || '',
      dexFamilyOn: /class="v947-ende on" data-v947-end="family"/.test(dex), dexGot: !!V947B.E.family.got(S)
    };
  });
  assert.equal(end.pre.endK, 'family', 'endingOf = family'); assert.equal(end.pre.got, true);
  assert.equal(end.h1, '링 밖의 가족'); assert.equal(end.sEnding, '링 밖의 가족'); assert.equal(end.endK, 'family');
  assert.equal(end.family, true, '도감 endings.family = 1');
  assert.equal(end.kind, 'family', '명예의 전당 kind');
  assert.equal(end.recMarried, true); assert.equal(end.recLove, end.nm, '전당 기록에 배우자 이름');
  assert.match(end.block, /♥/); assert.match(end.block, new RegExp(end.nm + '와 결혼'));
  assert.equal(end.dexFamilyOn, true, '엔딩 도감 「링 밖의 가족」 달성 표시'); assert.equal(end.dexGot, true);
  clean(g);
});

/* ---------------------------------------------------------------------- 3. v950 알바 조우 → 청혼 → 결혼 */
test('v9.59-3 v950 알바 조우 수락 → partner(호감 10) → 호감 70↑ · 20세 · 집 → UI.marry 결혼 · v935 버프 유지', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { age: 22, house: 2, independent: true, money: 700000 });

  /* v9.50 알바 조우(강제) → 수락(encChoose 1) */
  await p.evaluate(() => {
    S.ap = 5; S.money = 700000; S.fatigue = 0; S.v910.jobs = 0; S.v950.hint.serve = 1; S.love = null; S.married = false;
    S.v950.encTotal = 0; S.v950.encPity = 0; S.v950.encNext = 0; save();
    V950.setRoll(0.99); V950.forceEncounter(); UI.v910Job('kr_conv'); V950.skipJob();
  });
  await p.waitForTimeout(150);
  const enc = await p.evaluate(() => ({
    id: V950.enc && V950.enc.partner.id, name: V950.enc && V950.enc.partner.name,
    dom: !!document.querySelector('.v950-enc'), accepted: V950.encChoose(1), partner: S.v933.partner,
    aff: S.v933.owned[V950.enc.partner.id] && S.v933.owned[V950.enc.partner.id].aff, love: S.love, married: S.married,
    active: (function () { const a = V935.active(); return a && { id: a.id, aff: a.aff, stat: a.stat }; })()
  }));
  assert.ok(enc.id); assert.equal(enc.dom, true);
  assert.equal(enc.accepted, true);
  assert.equal(enc.partner, enc.id, '알바 조우 수락 → S.v933.partner');
  assert.equal(enc.aff, 10, '호감도 10');
  assert.equal(enc.love, null); assert.equal(enc.married, false);
  assert.ok(enc.active && enc.active.id === enc.id && enc.active.aff === 10 && enc.active.stat > 0, 'v935 버프 활성');

  /* 호감 10 → 68 → 안부(+12) 80 · 청혼 */
  const r = await p.evaluate(() => {
    closeSheet(); V950.encDone(); closeSheet();
    const id = S.v933.partner;
    S.v933.owned[id].aff = 68; S.age = 20; S.house = 2; S.independent = true; S.money = 700000;
    S.months = 150; S.v933.visitAt = -99; save();
    const can0 = V959.canMarry(S);
    V933.visit(id); closeSheet();
    const aff = S.v933.owned[id].aff, can1 = V959.canMarry(S);
    const ok = UI.marry();
    const nm = V959.loverOf(S).name;
    const act = V935.active();
    closeSheet(); ensureState(S);
    return { can0, aff, can1, ok, married: S.married, nm, active: act && act.id, partnerAfter: S.v933.partner, id };
  });
  assert.equal(r.can0, false); assert.equal(r.aff, 80, '안부 +12 → 80');
  assert.equal(r.can1, true); assert.equal(r.ok, true, 'UI.marry 실행');
  assert.equal(r.married, true); assert.equal(r.partnerAfter, r.id, '결혼 후 배우자 유지');
  assert.equal(r.active, r.id, '결혼 후 v935 버프 유지');

  /* 결혼 뒤에는 27세에 루트 엔딩이 없으면 가족 엔딩이 우선 후보 (endingOf) */
  const endK = await p.evaluate(() => {
    S.age = 27; ensureState(S);
    return { k: V947B.endingOf(S).k, got: !!V947B.E.family.got(S) };
  });
  assert.equal(endK.k, 'family'); assert.equal(endK.got, true);
  clean(g);
});

/* ---------------------------------------------------------------------- 4. 기존 S.love 결혼 경로 그대로 (회귀) */
test('v9.59-4 기존 S.love(윤서아) 결혼 경로 회귀 — loverOf · UI.marry · 인연 화면 그대로', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p);
  const r = await p.evaluate(() => {
    S.love = { id: 'seoa', aff: 75 }; S.v933.partner = ''; S.age = 22; S.house = 2; S.independent = true; S.money = 800000; save();
    const lv = V959.loverOf(S);
    UI.v97Love();
    const sh = document.querySelector('.overlay .sheet');
    const hasPropose = !!sh.querySelector('.v97-goldbtn[data-v959-propose]') || /청혼하기/.test(sh.innerText);
    const oldCard = !!sh.querySelector('[data-v959-partner]');
    closeSheet();
    const m0 = S.money, ok = UI.marry(); const sh2 = document.querySelector('.overlay .sheet');
    const h3 = sh2 ? sh2.querySelector('h3').innerText : '';
    const body = sh2 ? sh2.innerText : '';
    closeSheet();
    return { name: lv.name, from: lv.from, img: lv.img, ok, married: S.married, delta: S.money - m0, h3, body, hasPropose, oldCard };
  });
  assert.equal(r.name, '윤서아'); assert.equal(r.from, 'love'); assert.match(r.img, /love-s\.jpg$/);
  assert.equal(r.ok, true); assert.equal(r.married, true); assert.equal(r.delta, -300000);
  assert.equal(r.h3, '윤서아와'); assert.match(r.body, /작은 예식장에서 서약/);
  assert.equal(r.hasPropose, true); assert.equal(r.oldCard, false, '기존 인연 화면에는 v959 파트너 카드가 끼지 않는다');
  clean(g);
});
