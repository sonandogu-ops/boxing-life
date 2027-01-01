// v9.62 — 버그 5번: 귀인 「재활원 원장 · 한정호」(mentor-rehab) 에피소드가 정통 코치 루트에서 노출 0
//   cond 가 clearOf('6I-3') || clearOf('7-3') 뿐이었는데 6I-3 은 재기 루트(CH.6), 7-3 은 정통 챔피언 루트(CH.7) 전용이라
//   코치 루트(6C-1~6C-4 · 7C-1~7C-3)에는 둘 다 없다 → 코치 10판에서 한정호만 미노출(v9.57 봇 리포트 §6 · 버그 5번).
//   수정: 조건에 코치 루트 CH.6 제자 이야기 6C-4(「첫 스파링 지도」 · guide: 미트·스파링 지도 2회)를 더한다.
//     · 6C-4 는 코치 루트 CH.6 마지막 칸이라, 에피소드가 CH.6 목록에 있는 그 탭에서 바로 열린다
//     · 정통(7-3)·재기(6I-3) 조건과 동작은 그대로, 6C-4 는 코치 루트에서만 clear 된다
//   새 저장 키 0 — tools/v957.js cond 한 줄 + index.html embed 만 바뀐다
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter } from './flow.mjs';

const HTML = readFileSync('index.html', 'utf8');
const B957 = HTML.slice(HTML.indexOf('<!-- V957S -->'), HTML.indexOf('<!-- V957E -->') + 15);
const B946 = HTML.slice(HTML.indexOf('<!-- V946S -->'), HTML.indexOf('<!-- V946E -->') + 15);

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

/* 5-5(세계 타이틀)까지 깬 인생 — v9.60·v9.61 기준선과 같은 상태 */
async function toCh5Done(p, extra) {
  await p.evaluate((extra) => {
    const V = V946;
    S.v946.clear = {}; S.v946.paid = {}; S.v946.pick = {}; S.v946.titles = [];
    V.stages.forEach(s => { if (s.ch < 5) { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; } });
    ['5-1', '5-2', '5-3', '5-4', '5-5'].forEach(id => { S.v946.clear[id] = 1; S.v946.paid[id] = 1; });
    S.v946.mig = 1; S.v946.v = 2;
    S.v947 = undefined;
    S.pro = true; S.worldTitle = 1; S.age = 24; S.months = 300; S.trust = 80; S.money = 600000; S.fatigue = 30; S.injury = 0;
    S.sparCount = 5; S.wins = 10; S.fans = 30; S.defenses = 0; S.house = 0; S.independent = false; S.titles = 0; S.ending = ''; S.ended = false;
    S.v926 = S.v926 || {}; S.v926.defenses = { rookie: 0, national: 0, korean: 0, orient: 0, world: 0 };
    S.v933 = S.v933 || {}; S.v933.partner = ''; S.v933.owned = {}; S.love = null; S.married = false;
    S.story = {}; S.ev = {}; S.flags = S.flags || {}; S.flags.archived = false;
    if (extra) Object.assign(S, extra);
    ensureState(S); save();
  }, extra || null);
}

/* 그 달의 열린 컷/이벤트를 탭해 선택하고 sync — v9.60 월간 페이스(한 달 한 칸) 그대로 */
function installTap(p) {
  return p.evaluate(() => {
    window.__v962Tap = function () {
      const V = V946;
      let guard = 0;
      while (guard++ < 8) {
        const stg = V.stages.find(x => (x.kind === 'cut' || x.kind === 'event') && V.state(x) === 'open');
        if (!stg) break;
        if (!V.tap(stg.id)) break;
        if (stg.kind === 'cut') { UI.v938Cut(0); UI.v938CutEnd(); } else { UI.chooseV5(0); }
        closeSheet(); v7CloseAllScenes();
      }
      V.sync(false);
    };
  });
}

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.62-0 정적: embed 일치 · mentor-rehab cond 에 코치 6C-4 추가(정통 7-3 · 재기 6I-3 유지) · 새 저장 키 0', () => {
  execFileSync('python3', ['tools/v946-embed.py', '--check']);
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  execFileSync('python3', ['tools/v947-embed.py', '--check']);
  const mr = B957.slice(B957.indexOf("id: 'mentor-rehab'"), B957.indexOf("id: 'mentor-pace'"));
  assert.match(mr, /clearOf\(s, '6I-3'\) \|\| clearOf\(s, '7-3'\) \|\| clearOf\(s, '6C-4'\)/, '재기 6I-3 · 정통 7-3 유지 + 코치 6C-4 추가');
  assert.match(mr, /&& !s\.story\['mentor-rehab'\]/, '한 번 본 이야기는 다시 안 뜬다');
  assert.doesNotMatch(mr, /6C-3/, 'v9.61 정적 가드 유지 — 6C-3 은 mentor-counter 몫');
  assert.match(mr, /know\('rehab', 'sta', \.9\); fat\(-10\)/, '보상(재활 루틴) 그대로');
  /* 다른 귀인 3인 조건은 손대지 않았다 */
  const other = B957.slice(B957.indexOf("id: 'mentor-foot'"), B957.indexOf("id: 'mentor-rehab'"));
  assert.match(other, /clearOf\(s, '6-0'\) && !s\.story\['mentor-foot'\]/);
  assert.match(other, /clearOf\(s, '6-2'\) \|\| clearOf\(s, '6C-3'\) \|\| clearOf\(s, '6I-3'\)/);
  const pace = B957.slice(B957.indexOf("id: 'mentor-pace'"), B957.indexOf('자연 연애 조우 6종'));
  assert.match(pace, /clearOf\(s, '7-1'\) \|\| clearOf\(s, '7C-1'\) \|\| clearOf\(s, '7I-1'\)/);
  /* CH.6 에피소드 목록에 그대로 있고, 다른 귀인과 같은 목록(5편) */
  assert.match(B957, /DAT\.episodes\[6\] = \['mentor-foot', 'mentor-counter', 'mentor-rehab', 'enc-study', 'enc-work'\]/);
  /* 새 저장 키 0 — v962 전용 저장 필드·localStorage 키 없음 */
  assert.doesNotMatch(B957, /[Ss]\.v962\b|boxing-life\.v962/i);
  assert.doesNotMatch(B946, /[Ss]\.v962\b/);
  assert.equal(HTML.split("clearOf(s, '6C-4')").length, 2, 'index.html 에 6C-4 조건 딱 한 곳(embed 1벌)');
});

/* ---------------------------------------------------------------------- 1. 정통 코치 루트 — 이번에 열리게 된 루트 */
test('v9.62-1 정통 코치 루트: 6-0→6C-1→6C-2→6C-3→6C-4(첫 스파링 지도)→7C-1→7C-2→7C-3 매달 한 칸 · 한정호(재활)는 6C-4 클리어 달에 열림 · 보드 CH.6 탭에서 보기·진행', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 80, age: 24, fatigue: 60 });
  await installTap(p);

  const sim = await p.evaluate(() => {
    const V = V946, out = [];
    const st = id => V.state(V.stages.find(x => x.id === id));
    const ep = id => V.epAvail(id);
    const snap = (tag) => out.push({ tag, m: S.months, route: S.v947.route,
      s6c1: st('6C-1'), s6c2: st('6C-2'), s6c3: st('6C-3'), s6c4: st('6C-4'), s7c1: st('7C-1'), s7c2: st('7C-2'), s7c3: st('7C-3'), s7cE: st('7C-E'),
      c64: !!(S.v946.clear && S.v946.clear['6C-4']), c63: !!(S.v946.clear && S.v946.clear['6C-3']), lead: S.v947.lead,
      ep: { foot: ep('mentor-foot'), counter: ep('mentor-counter'), rehab: ep('mentor-rehab'), pace: ep('mentor-pace') } });
    /* 6-0 → ② 글러브를 벗고 관장님 곁에(coach · 신뢰 70·20세↑) */
    S.months = 300; save();
    const ok0 = V.tap('6-0'); UI.chooseV5(1); UI.closeSheet(); v7CloseAllScenes(); V.sync(false);
    snap('6-0');
    for (let k = 0; k < 10; k++) {
      S.months += 1;
      if (k === 0) S.v947.lead = 2;   /* 6C-4 guide — 자유 육성 미트·스파링 2회(제자 지도) */
      if (k === 3) S.v947.lead = 6;   /* 7C-3 pupil — 제자 지도 6회 */
      __v962Tap();
      snap('k=' + k);
    }
    save();
    return { ok0, out, route: S.v947.route, pM: S.v947.pM, months: S.months };
  });

  assert.equal(sim.ok0, true); assert.equal(sim.route, 'coach');
  const rows = sim.out;
  /* 6-0 당월: 코치 루트 시작 · 배재훈(6-0)만 열림 · 한정호(재활)는 아직 */
  assert.equal(rows[0].tag, '6-0');
  assert.deepEqual(rows[0].ep, { foot: true, counter: false, rehab: false, pace: false }, '6-0 당월 에피소드 노출');
  assert.equal(rows[0].c64, false);

  /* 매달 정확히 한 칸: 6C-1 → 6C-2 → 6C-3 → 6C-4 → 7C-1 → 7C-2 → 7C-3 (7개월) */
  const ids = ['s6c1', 's6c2', 's6c3', 's6c4', 's7c1', 's7c2', 's7c3'];
  const cleared = [];   /* [{ k, id }] */
  let prev = {}; ids.forEach(id => prev[id] = false);
  rows.forEach((r, i) => {
    let n = 0;
    ids.forEach(id => { const now = r[id] === 'done'; if (now && !prev[id]) { cleared.push({ row: i, k: i - 1, id }); n++; } prev[id] = now; });
    assert.ok(n <= 1, '한 달에 한 칸만: ' + JSON.stringify(r));
  });
  assert.deepEqual(cleared.map(x => x.id), ids, '코치 CH.6~7 진행 순서: ' + JSON.stringify(cleared));
  for (let i = 1; i < cleared.length; i++) assert.equal(cleared[i].row - cleared[i - 1].row, 1, '매달 한 칸(빠진 달 없음): ' + JSON.stringify(cleared));

  /* 🔴 버그 5번 핵심 — 한정호(재활) 노출 타임라인 */
  const clear64Row = cleared.find(x => x.id === 's6c4').row;      /* 6C-4 가 done 으로 바뀐 스냅샷 줄 */
  const c64FirstTrue = rows.findIndex(r => r.c64);                 /* S.v946.clear['6C-4'] 가 true 인 첫 줄 */
  const rehabFirstTrue = rows.findIndex(r => r.ep.rehab);          /* mentor-rehab 이 열린 첫 줄 */
  assert.ok(c64FirstTrue > 0, '6C-4 클리어 기록 있음');
  assert.equal(c64FirstTrue, clear64Row, '6C-4 done 과 S.v946.clear[\'6C-4\'] 같은 달');
  assert.equal(rehabFirstTrue, c64FirstTrue, '한정호(재활)는 6C-4 클리어 달에 열린다');
  rows.forEach((r, i) => assert.equal(r.ep.rehab, i >= c64FirstTrue, '6C-4 전엔 잠김 · 후엔 열림 (줄 ' + i + ' ' + r.tag + ')'));
  /* 6C-3(첫 제자 민준이) 까지만 깬 줄에서는 아직 잠김 — 6C-3 이 아니라 6C-4 가 문이라는 증거 */
  const c63Row = rows.findIndex(r => r.c63 && !r.c64);
  assert.ok(c63Row > 0, '6C-3 만 깬 달이 있다');
  assert.equal(rows[c63Row].ep.rehab, false, '6C-3 클리어만으로는 6C-4 전이라 한정호는 아직 잠김');
  assert.equal(rows[c63Row].ep.counter, true, '문성식(카운터)은 6C-3 에서 열린다(기존 그대로)');
  /* 루트 끝: 세 귀인 + 한정호 = 4인 모두 노출 (예전엔 이 루트에서 한정호만 0) */
  assert.equal(rows[rows.length - 1].s7cE, 'open', '코치 엔딩 카드 열림');
  assert.deepEqual(rows[rows.length - 1].ep, { foot: true, counter: true, rehab: true, pace: true }, '코치 루트 귀인 4인 모두 노출');

  /* 보드 UI — CH.6 탭 에피소드 목록에서 「몸을 다시 읽는 법」 이 열림으로 보이고 보기 버튼이 있다 */
  await p.evaluate(() => { closeSheet(); v7CloseAllScenes(); V946.curCh = 5; V946.epOpen = true; V946.open(); });
  await p.waitForSelector('.v946[data-v946="1"]', { timeout: 5000 });
  await p.waitForTimeout(200);
  const ui = await p.evaluate(() => {
    const el = document.querySelector('.v946-ep[data-v946-ep="mentor-rehab"]');
    return {
      ids: [...document.querySelectorAll('.v946-ep')].map(e => e.getAttribute('data-v946-ep')),
      cls: el ? el.className : '', txt: el ? el.innerText.replace(/\s+/g, ' ') : '', btn: el ? ((el.querySelector('.go') || {}).innerText || '') : '',
    };
  });
  assert.deepEqual(ui.ids, ['mentor-foot', 'mentor-counter', 'mentor-rehab', 'enc-study', 'enc-work'], 'CH.6 에피소드 5편');
  assert.match(ui.cls, /\bopen\b/, '보드에서 「몸을 다시 읽는 법」 열림');
  assert.match(ui.txt, /몸을 다시 읽는 법.*지금 볼 수 있어요/, '열림 문구: ' + ui.txt);
  assert.equal(ui.btn, '보기');

  /* 실제 진행 — 재활 루틴 선택: know/mentor.rehab · sta 상승 · 피로 −10 · 본 뒤 다시 안 뜸 */
  const play = await p.evaluate(() => {
    closeSheet(); v7CloseAllScenes();
    const sta0 = S.stats.sta, fat0 = S.fatigue;
    const ok = V946.ep('mentor-rehab');
    const n = G2.storyNode;
    const o = { ok, id: n && n.id, labels: n ? n.choices.map(c => c.label) : [], fat0 };
    UI.chooseV5(0); UI.closeSheet();
    o.know = !!S.v947.know.rehab; o.mentor = !!S.v947.mentor.rehab; o.seen = !!(S.story && S.story['mentor-rehab']);
    o.staUp = S.stats.sta > sta0; o.fat = [fat0, S.fatigue];
    o.after = V946.epAvail('mentor-rehab');
    o.again = V946.ep('mentor-rehab');
    save();
    return o;
  });
  assert.equal(play.ok, true); assert.equal(play.id, 'mentor-rehab');
  assert.deepEqual(play.labels, ['재활 루틴을 배운다', '부상 예방을 배운다', '선수 시절 이야기를 듣는다']);
  assert.equal(play.know, true); assert.equal(play.mentor, true); assert.equal(play.seen, true);
  assert.equal(play.staUp, true, '노하우 「재활」 능력치 반영');
  assert.equal(play.fat[1], play.fat0 - 10, '피로 −10');
  assert.equal(play.after, false, '본 이야기는 다시 안 뜬다'); assert.equal(play.again, false);
  clean(g);
});

/* ---------------------------------------------------------------------- 2. 재기 루트 — 기존 동작 보존 */
test('v9.62-2 재기 루트(밤일→사고→injury): 한정호(재활)는 그대로 6I-3 클리어에 열리고 6C-4 는 clear 되지 않는다', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 30, fatigue: 85, money: 100000, age: 24 });
  await installTap(p);

  const sim = await p.evaluate(() => {
    const V = V946, out = [];
    const st = id => V.state(V.stages.find(x => x.id === id));
    const ep = id => V946.epAvail(id);
    const snap = (tag) => out.push({ tag, m: S.months, route: S.v947.route, route2: S.v947.route2, injury: S.injury,
      s6i1: st('6I-1'), s6i2: st('6I-2'), s6i3: st('6I-3'), s6i4: st('6I-4'), s6c4: st('6C-4'), c6c4: !!(S.v946.clear && S.v946.clear['6C-4']),
      ep: { foot: ep('mentor-foot'), counter: ep('mentor-counter'), rehab: ep('mentor-rehab'), pace: ep('mentor-pace') } });
    S.months = 300; save();
    /* 6-0 → ③ 생활비 때문에 밤일을 더 뛴다(night) → 다음 달 6N-1 강행 → 사고(injury) */
    V.tap('6-0'); UI.chooseV5(2); UI.closeSheet(); v7CloseAllScenes(); V.sync(false);
    S.months += 1; save();
    V.tap('6N-1'); UI.chooseV5(0); UI.closeSheet(); v7CloseAllScenes(); V.sync(false);
    snap('accident');
    for (let k = 0; k < 6; k++) {
      S.months += 1; S.injury = Math.max(0, S.injury - 1); S.fatigue = 30;   /* 재활: 부상 0 · 피로 40 이하 */
      __v962Tap();
      snap('k=' + k);
    }
    save();
    return out;
  });

  const rows = sim;
  assert.equal(rows[0].tag, 'accident'); assert.equal(rows[0].route, 'injury', '사고 → 재기 루트');
  assert.deepEqual(rows[0].ep, { foot: true, counter: false, rehab: false, pace: false }, '사고 달 — 한정호 아직');
  const first63 = rows.findIndex(r => r.s6i3 === 'done');
  const firstRehab = rows.findIndex(r => r.ep.rehab);
  assert.ok(first63 > 0, '6I-3(재활실) 클리어 달 있음');
  assert.equal(firstRehab, first63, '재기 루트 한정호는 6I-3 클리어 달에 열린다(기존 그대로)');
  rows.forEach((r, i) => assert.equal(r.ep.rehab, i >= first63, '노출 타임라인 (줄 ' + i + ' ' + r.tag + ')'));
  assert.equal(rows[rows.length - 1].ep.foot, true);
  /* 코치 전용 6C-4 는 재기 루트에서 done 도 clear 도 아니다 */
  rows.forEach(r => { assert.notEqual(r.s6c4, 'done', '재기 루트에서 6C-4 는 done 아님'); assert.equal(r.c6c4, false, '6C-4 clear 안 됨'); });
  clean(g);
});

/* ---------------------------------------------------------------------- 3. 정통 챔피언 루트 — 기존 동작 보존 */
test('v9.62-3 정통 챔피언 루트: 한정호(재활)는 그대로 7-3(컷맨) 클리어에 열리고 6C-4 는 clear 되지 않는다', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 50, sparCount: 5, wins: 12, age: 24 });
  await installTap(p);

  const sim = await p.evaluate(() => {
    const V = V946, out = [];
    const st = id => V.state(V.stages.find(x => x.id === id));
    const ep = id => V946.epAvail(id);
    const snap = (tag) => out.push({ tag, m: S.months, route: S.v947.route,
      s61: st('6-1'), s62: st('6-2'), s63: st('6-3'), s64: st('6-4'), s65: st('6-5'), s66: st('6-6'), s71: st('7-1'), s72: st('7-2'), s73: st('7-3'), s74: st('7-4'),
      s6c4: st('6C-4'), c6c4: !!(S.v946.clear && S.v946.clear['6C-4']),
      ep: { foot: ep('mentor-foot'), counter: ep('mentor-counter'), rehab: ep('mentor-rehab'), pace: ep('mentor-pace') } });
    S.months = 300; save();
    V.tap('6-0'); UI.chooseV5(0); UI.closeSheet(); v7CloseAllScenes(); V.sync(false);
    snap('6-0');
    const plan = [{}, { spar: 3 }, { spar: 4, wins: 12 }, {}, {}, {}, { defw: 1 }, {}, { defw: 2 }, {}, {}, {}, { defw: 3 }, {}];
    for (let k = 0; k < plan.length; k++) {
      S.months += 1;
      const o = plan[k];
      if (o.spar) S.sparCount += o.spar; if (o.wins) S.wins += o.wins; if (o.defw) S.v926.defenses.world = o.defw;
      __v962Tap();
      snap('k=' + k);
    }
    save();
    return { out, month: S.months, year: S.age };
  });

  const rows = sim.out;
  assert.equal(rows[0].tag, '6-0'); assert.equal(rows[0].route, 'champ');
  assert.deepEqual(rows[0].ep, { foot: true, counter: false, rehab: false, pace: false });
  const first73 = rows.findIndex(r => r.s73 === 'done');
  const firstRehab = rows.findIndex(r => r.ep.rehab);
  assert.ok(first73 > 0, '7-3(컷맨) 클리어 달 있음');
  assert.equal(firstRehab, first73, '정통 루트 한정호는 7-3 클리어 달에 열린다(기존 그대로)');
  rows.forEach((r, i) => assert.equal(r.ep.rehab, i >= first73, '노출 타임라인 (줄 ' + i + ' ' + r.tag + ')'));
  const end = rows[rows.length - 1];
  assert.deepEqual(end.ep, { foot: true, counter: true, rehab: true, pace: true }, '정통 루트 귀인 4인 노출 유지');
  rows.forEach(r => { assert.notEqual(r.s6c4, 'done', '정통 루트에서 6C-4 는 done 아님'); assert.equal(r.c6c4, false, '6C-4 clear 안 됨'); });
  clean(g);
});

/* ---------------------------------------------------------------------- 4. 저장 키 호환 */
test('v9.62-4 저장 키 호환: 새 저장 키 0 — S.v947 최상위 16키 · S.v946 7키 · localStorage 3키 그대로 · 코치 루트 6C-4 는 v946.clear 안에만', async t => {
  const g = await boot(t), p = g.page;
  await toCh5Done(p, { trust: 80, age: 24 });
  await installTap(p);
  const r = await p.evaluate(() => {
    const V = V946;
    S.months = 300; save();
    V.tap('6-0'); UI.chooseV5(1); UI.closeSheet(); v7CloseAllScenes(); V.sync(false);
    for (let k = 0; k < 6; k++) { S.months += 1; if (k === 0) S.v947.lead = 2; __v962Tap(); }
    const raw = JSON.parse(localStorage.getItem('boxing-life.save.v1'));
    return {
      ls: Object.keys(localStorage).sort(),
      v947Keys: Object.keys(S.v947).sort().join(','),
      v946Keys: Object.keys(S.v946).sort().join(','),
      c64: S.v946.clear['6C-4'], c64Saved: !!(raw && raw.v946 && raw.v946.clear && raw.v946.clear['6C-4']),
      savedKeys: Object.keys(raw).sort().join(','),
      topV962: Object.keys(S).filter(k => /v962/i.test(k)),
      topKeys: Object.keys(S).sort().join(','),
      route: S.v947.route, rehab: V.epAvail('mentor-rehab'),
    };
  });
  assert.deepEqual(r.ls, ['boxing-life.cards.v1', 'boxing-life.lives', 'boxing-life.save.v1'], 'localStorage 3키 그대로');
  assert.equal(r.v946Keys, 'clear,lost,mig,paid,pick,titles,v', 'S.v946 키 7개 유지');
  assert.equal(r.v947Keys, 'base,carry,cwins,ending,endings,flags,inj,know,lead,mentor,nights,pM,route,route2,v,why', 'S.v947 최상위 키 그대로(새 키 0)');
  assert.deepEqual(r.topV962, [], 'S.v962 같은 새 최상위 키 없음');
  assert.equal(r.c64, 1, '6C-4 clear 는 기존 S.v946.clear 안');
  assert.equal(r.c64Saved, true, '저장 파일에도 v946.clear 안에');
  assert.equal(r.route, 'coach'); assert.equal(r.rehab, true);
  clean(g);
});
