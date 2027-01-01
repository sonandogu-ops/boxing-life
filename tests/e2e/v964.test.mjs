// v9.64 — 설계 개선 2번: 「다음 목표 1줄 예고 (One More Turn)」
//   로비 무대 위에 1줄 목표 배너(.v964-next) 하나만 얹는다 — 기존 상태만 읽기 전용.
//   우선순위: ① 월간 페이스로 다음 달에 열리는 CH.6~7 스토리 칸 → ② 청혼 호감도(70)까지 남은 만큼
//             ③ CH.6~7 조건 보스(세계 방어 등)·엔딩 직전 → ④ 다음 스토리 칸 → 다음 레벨 XP
//   · 새 저장 키 0 · 새 이미지 0 · 외부 주소 0 · 배너 탭 → 스토리 보드/인연/시합/선수
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter } from './flow.mjs';

const A957 = '<!-- V957S -->', B957E = '<!-- V957E -->';
const HTML = readFileSync('index.html', 'utf8');
const B957 = HTML.slice(HTML.indexOf(A957), HTML.indexOf(B957E) + 15);
const PRE957 = HTML.slice(0, HTML.indexOf(A957));
const V957JS = readFileSync('tools/v957.js', 'utf8');
const V957CSS = readFileSync('tools/v957.css', 'utf8');

async function boot(t) {
  const g = await openGame({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(600);
  await g.page.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await g.page.waitForTimeout(250);
  return g;
}
const clean = g => { assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); };
/* 배너 탭 — 저장소 기존 테스트(flow.mjs press)처럼 DOM .click() 으로 누른다(헤드리스 마우스 왕복의 드문 미스 회피) */
const tapBanner = p => p.evaluate(() => { const b = document.querySelector('.v964-next'); if (!b) throw new Error('배너 없음'); b.click(); return b.getAttribute('data-v964-next'); });

/* ---------------------------------------------------------------- 페이지 안 도우미 */
const INSTALL = () => {
  window.__v964read = function () {
    const list = document.querySelectorAll('.v964-next');
    const b = list[0] || null;
    const tx = b && b.querySelector('.v964-tx');
    const em = tx && tx.querySelector('em');
    return {
      n: list.length,
      has: !!b,
      kind: b ? b.getAttribute('data-v964-next') : null,
      go: b ? b.getAttribute('data-v964-go') : null,
      stage: b ? b.getAttribute('data-v964-stage') : null,
      lover: b ? b.getAttribute('data-v964-lover') : null,
      lab: b ? b.querySelector('.v964-lab').textContent : null,
      tx: tx ? tx.textContent : null,
      em: em ? em.textContent : null,
      inner: b ? b.innerText.replace(/\s+/g, ' ') : null,
      tag: b ? b.tagName : null,
      onclick: b ? b.getAttribute('onclick') : null,
      inStage: !!(b && b.parentNode && b.parentNode.classList.contains('v7-stage')),
      goal: (function () { try { const g = V964.goal(S); return g ? { kind: g.kind, go: g.go, stage: g.stage || null, text: g.text, rem: g.rem == null ? null : g.rem, need: g.need == null ? null : g.need } : null; } catch (e) { return 'ERR:' + e.message; } })(),
      state61: (function () { try { return V946.state(V946.stages.find(x => x.id === '6-1'), S); } catch (e) { return null; } })()
    };
  };
  /* 로비 공통: 5장까지 끝낸 인생 */ 
  window.__v964Ch5 = function (extra) {
    const V = V946;
    S.v946.clear = {}; S.v946.paid = {}; S.v946.pick = {}; S.v946.titles = [];
    V.stages.forEach(s => { if (s.ch < 5) { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; } });
    ['5-1', '5-2', '5-3', '5-4', '5-5', '5-6'].forEach(id => { S.v946.clear[id] = 1; S.v946.paid[id] = 1; });
    S.v946.mig = 1; S.v946.v = 2;
    S.v947 = { v: 1, route: '', route2: '', why: '', nights: 0, lead: 0, cwins: 0, inj: 0, know: {}, mentor: {}, flags: {}, carry: {}, endings: {}, ending: '' };
    S.pro = true; S.worldTitle = 1; S.age = 24; S.months = 132; S.trust = 80; S.money = 600000; S.fatigue = 30; S.injury = 0;
    S.sparCount = 5; S.wins = 10; S.fans = 30; S.defenses = 0; S.house = 0; S.independent = false; S.titles = 0; S.ending = ''; S.ended = false; S.married = true;
    S.v926 = S.v926 || {}; S.v926.defenses = { rookie: 0, national: 0, korean: 0, orient: 0, world: 0 };
    S.v933 = S.v933 || {}; S.v933.partner = ''; S.v933.owned = {}; S.love = null;
    S.story = {}; S.ev = {}; S.flags = S.flags || {}; S.flags.archived = false;
    S.v940 = S.v940 || {}; S.v940.xp = 0;
    if (extra) Object.assign(S, extra);
    ensureState(S);
  };
  /* 지정 id 스테이지까지(그 루트에 해당하는 것만) 클리어한 상태 */ 
  window.__v964ClearTo = function (upto) {
    const V = V946, ids = V.stages.map(s => s.id), idx = ids.indexOf(upto);
    for (let i = 0; i <= idx; i++) {
      const s = V.stages[i];
      let ok = true; try { ok = s.when ? !!s.when(S) : true; } catch (e) { ok = false; }
      if (ok) { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; }
    }
  };
  window.__v964Champ = function (defsW, upto) {
    __v964Ch5({ house: 0 });
    S.v947.route = 'champ'; S.v947.pM = 0;
    S.v926.defenses.world = defsW;
    S.v947.base = { spar: S.sparCount, wins: S.wins, at: 100 };
    __v964ClearTo(upto);
    ensureState(S); save(); v7CloseAllScenes(); renderHome();
  };
  window.__v964Coach = function (lead, upto) {
    __v964Ch5({ house: 0 });
    S.v947.route = 'coach'; S.v947.lead = lead; S.v947.pM = 0;
    __v964ClearTo(upto);
    ensureState(S); save(); v7CloseAllScenes(); renderHome();
  };
  /* 390×844 레이아웃 측정: 겹침 0 · 한 줄 · 넘침 0 · 기존 요소 자리 그대로 */ 
  window.__v964lay = function () {
    const b = document.querySelector('.v964-next'); if (!b) return null;
    const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
    const sel = { hud: '.v7-hud', resbar: '.v931-resbar', bubble: '.v7-bubble', hero: '.v7-hero', float: '.v932-float', gauges: '.v7-gauges', dock: '.v7-dock', nav: '.v930-nav' };
    const snap = () => { const o = {}; Object.keys(sel).forEach(k => { const e = document.querySelector(sel[k]); o[k] = e ? R(e) : null; }); return o; };
    const ov = (a, c) => !!(a && c && a.l < c.r - 0.5 && a.r > c.l + 0.5 && a.t < c.b - 0.5 && a.b > c.t + 0.5);
    const br = R(b), tx = b.querySelector('.v964-tx'), tr = R(tx);
    const topHit = document.elementFromPoint(br.l + br.w / 2, br.t + br.h / 2);
    const topInside = !!(topHit && topHit.closest && topHit.closest('.v964-next') === b);
    const shown = snap();
    const hits = Object.keys(shown).filter(k => ov(br, shown[k]));
    b.style.display = 'none';
    const hidden = snap();
    b.style.display = '';
    const moved = Object.keys(shown).filter(k => JSON.stringify(shown[k]) !== JSON.stringify(hidden[k]));
    return {
      iw: innerWidth, ih: innerHeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
      b: br, tx: { w: tr.w, h: tr.h, sw: tx.scrollWidth, cw: tx.clientWidth, ws: getComputedStyle(tx).whiteSpace },
      hits, moved, shown, topInside,
      text: tx.textContent, kind: b.getAttribute('data-v964-next')
    };
  };
};

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.64-0 정적: v957 embed 일치 · v964 는 v957 레이어에만 · 새 저장 키/이미지/외부 주소/저장 호출 0', () => {
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  execFileSync('python3', ['tools/v946-embed.py', '--check']);
  execFileSync('python3', ['tools/v947-embed.py', '--check']);
  assert.ok(B957.includes('function v964Goal'), 'v957 블록에 v964Goal');
  assert.ok(B957.includes('v964-next'), 'v957 블록에 배너 클래스');
  assert.ok(B957.includes('W.V964'), 'V964 공개');
  assert.ok(V957CSS.includes('.v964-next'), 'v957.css 에 배너 스타일');
  assert.ok(V957JS.includes('v9.64'), 'v957.js 에 v9.64 표식');
  assert.ok(!PRE957.includes('v964-next'), '메인 스크립트에는 손대지 않았다');
  /* v9.64 구간만 잘라 — 새 저장 키·저장 호출·이미지·외부 주소·네트워크 없음 */ 
  const seg = V957JS.slice(V957JS.indexOf('v9.64\n     설계 개선 2번'));
  assert.ok(seg.length > 2000, 'v9.64 구간 존재');
  assert.doesNotMatch(seg, /[Ss]\.v964\b/, '새 저장 키 S.v964 없음');
  assert.doesNotMatch(seg, /localStorage|sessionStorage|fetch\(|XMLHttpRequest/, '저장소·네트워크 없음');
  assert.doesNotMatch(seg, /https?:|<img|assets\/|data:image|createElement\(['"]canvas/, '새 이미지·외부 주소 없음');
  assert.doesNotMatch(seg, /\bsave\w*\(/, '저장 호출 없음');
  assert.doesNotMatch(seg, /S\.[A-Za-z0-9_]+\s*=[^=]/, '게임 상태에 쓰지 않는다');
  /* CSS: 배너 규칙 한 벌 + 한 줄 말줄임 */ 
  assert.equal((V957CSS.match(/\.v7-lobby \.v7-stage > \.v964-next\{/g) || []).length, 1, '배너 규칙 한 벌');
  const txRule = V957CSS.slice(V957CSS.indexOf('.v964-next .v964-tx{'), V957CSS.indexOf('.v964-next .v964-tx{') + 400);
  assert.ok(txRule.includes('white-space:nowrap'), '한 줄 고정');
  assert.ok(txRule.includes('text-overflow:ellipsis'), '자연스러운 말줄임');
  assert.ok(txRule.includes('overflow:hidden'), '넘침 숨김');
});

/* ---------------------------------------------------------------------- 1. ① 월간 페이스 스토리 예고 */
test('v9.64-1 월간 페이스: 이번 달 막힌 6-1 은 「다음 달 「6-1」 열림!」 · 청혼 직전 연인보다 우선 · 탭 → 6장 스토리 보드', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);
  const s = await p.evaluate(() => {
    __v964Ch5({ months: 300, married: false });
    S.v947.route = 'champ';
    S.v946.clear['6-0'] = 1; S.v946.paid['6-0'] = 1;
    S.v947.base = { spar: S.sparCount, wins: S.wins, at: 300 };
    S.v947.pM = 300;                                     /* 이번 달 6-0 확정 → 6-1 은 다음 달 */
    S.v933.partner = 'c-04'; S.v933.owned['c-04'] = { aff: 62 }; S.house = 2; S.married = false; S.love = null;  /* ② 청혼 직전 연인도 있지만 */
    ensureState(S); save(); v7CloseAllScenes(); renderHome();
    return { st61: V946.state(V946.stages.find(x => x.id === '6-1'), S), pace: V947B.paceOk(V946.stages.find(x => x.id === '6-1'), S), lover: V959.loverOf(S) && V959.loverOf(S).aff };
  });
  assert.equal(s.st61, 'lock', '이번 달 6-1 잠김');
  assert.equal(s.pace, false, '월간 페이스가 막은 것');
  assert.equal(s.lover, 62, '청혼 직전 연인 상태(호감 62)도 함께');
  await p.waitForTimeout(250);

  const r = await p.evaluate(() => __v964read());
  assert.equal(r.n, 1, '배너는 한 장만');
  assert.equal(r.has, true);
  assert.equal(r.kind, 'story_pace');
  assert.equal(r.go, 'story');
  assert.equal(r.stage, '6-1');
  assert.equal(r.tag, 'BUTTON', '탭 가능한 버튼');
  assert.equal(r.lab, '다음 목표');
  assert.equal(r.tx, '다음 달 「6-1」 열림!');
  assert.equal(r.em, '열림!');
  assert.equal(r.onclick, 'V964.tap(event)');
  assert.equal(r.inStage, true, '로비 무대(.v7-stage) 안에 붙는다');
  assert.equal(r.goal.kind, 'story_pace', '① 이 ② 청혼보다 먼저');
  assert.match(r.inner, /^다음 목표 다음 달 「6-1」 열림! ›$/);

  /* 탭 → 6장 스토리 보드로 바로 */ 
  await tapBanner(p);
  await p.waitForSelector('.v946', { timeout: 4000 });
  await p.waitForTimeout(150);
  const nav = await p.evaluate(() => ({
    scene: document.querySelector('.v7-scene') ? document.querySelector('.v7-scene').getAttribute('data-v930') : null,
    hasStory: !!document.querySelector('.v946'),
    curCh: V946.curCh,
    on6: !!document.querySelector('.v946-chp[data-v946-ch="5"][aria-selected="true"]'),
    row: !!document.querySelector('.v946 [data-v946-st="6-1"]'),
    txt: (document.querySelector('.v946') || { innerText: '' }).innerText
  }));
  assert.equal(nav.scene, 'v946story', '스토리 모드 씬으로 이동');
  assert.equal(nav.hasStory, true);
  assert.equal(nav.curCh, 5, '6장 탭(0-based 5)');
  assert.equal(nav.on6, true, '6장 탭이 선택됨');
  assert.equal(nav.row, true, '6-1 칸이 보인다');
  assert.match(nav.txt, /6-1/);

  /* 다음 달: 페이스가 풀리면 6-1 「도전 가능」으로바뀐다 */ 
  const nx = await p.evaluate(() => {
    v7CloseAllScenes(); S.months = 301; S.married = true; save(); renderHome();
    return null;
  });
  await p.waitForTimeout(250);
  const r2 = await p.evaluate(() => __v964read());
  assert.equal(r2.kind, 'story', '다음 달엔 6-1 이 열려 다음 스토리로');
  assert.equal(r2.stage, '6-1');
  assert.equal(r2.tx, '다음 스토리 「6-1」 도전 가능');
  assert.equal(r2.state61, 'open', '6-1 열림 확인');
  clean(g);
});

/* ---------------------------------------------------------------------- 2. ② 청혼 호감 예고 */
test('v9.64-2 청혼: 미혼 연인 호감 62 → 「청혼까지 호감 8 남음!」 · 70이면 청혼 가능 · 조건 경계 · 탭 → 인연 화면', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);
  const set = (aff, extra) => p.evaluate(({ aff, extra }) => {
    S.v933 = S.v933 || { owned: {} };
    S.v933.partner = 'c-04'; S.v933.owned = S.v933.owned || {};
    S.v933.owned['c-04'] = { aff: aff };
    S.house = 2; S.age = 20; S.married = false; S.love = null;
    if (extra) Object.assign(S, extra);
    save(); v7CloseAllScenes(); renderHome();
  }, { aff, extra: extra || null });

  await set(62); await p.waitForTimeout(250);
  const base = await p.evaluate(() => ({ r: __v964read(), lv: (function () { const l = V959.loverOf(S); return l && { id: l.id, name: l.name, aff: l.aff }; })(), can: V959.canMarry(S) }));
  assert.equal(base.lv.id, 'c-04'); assert.equal(base.lv.name, '임지연'); assert.equal(base.lv.aff, 62);
  assert.equal(base.can, false, '호감 62 < 70 → 아직 청혼 불가');
  assert.equal(base.r.n, 1);
  assert.equal(base.r.kind, 'marry');
  assert.equal(base.r.go, 'love');
  assert.equal(base.r.lover, 'c-04');
  assert.equal(base.r.tx, '청혼까지 호감 8 남음!');
  assert.equal(base.r.em, '8');
  assert.equal(base.r.goal.kind, 'marry', '열려 있는 다음 스토리보다 ② 청혼이 먼저');

  /* 경계: 69 → 1 남음 / 40 → 30 남음 / 39 → 대상 아님 / 70 → 청혼 가능 */ 
  let r;
  await set(69); await p.waitForTimeout(180);
  r = await p.evaluate(() => __v964read());
  assert.equal(r.kind, 'marry'); assert.equal(r.tx, '청혼까지 호감 1 남음!'); assert.equal(r.em, '1');
  await set(40); await p.waitForTimeout(180);
  r = await p.evaluate(() => __v964read());
  assert.equal(r.kind, 'marry'); assert.equal(r.tx, '청혼까지 호감 30 남음!'); assert.equal(r.em, '30');
  await set(39); await p.waitForTimeout(180);
  r = await p.evaluate(() => __v964read());
  assert.notEqual(r.kind, 'marry', '호감 39(31 남음)는 청혼 예고 아님');
  assert.equal(r.kind, 'story');
  await set(70); await p.waitForTimeout(180);
  const ready = await p.evaluate(() => ({ r: __v964read(), can: V959.canMarry(S) }));
  assert.equal(ready.can, true, '호감 70 + 독립한 집 + 스무 살 → 청혼 가능');
  assert.equal(ready.r.kind, 'marry');
  assert.equal(ready.r.tx, '「임지연」에게 청혼할 수 있어!');
  assert.equal(ready.r.em, '청혼');
  /* 집 · 나이 · 기혼 경계 */ 
  await set(69, { house: 1 }); await p.waitForTimeout(180);
  r = await p.evaluate(() => __v964read());
  assert.notEqual(r.kind, 'marry', '독립한 집(house<2) 아니면 아직');
  await set(69, { age: 19 }); await p.waitForTimeout(180);
  r = await p.evaluate(() => __v964read());
  assert.notEqual(r.kind, 'marry', '스무 살 미만이면 아직');
  await set(69, { married: true }); await p.waitForTimeout(180);
  r = await p.evaluate(() => __v964read());
  assert.notEqual(r.kind, 'marry', '이미 결혼했으면 청혼 목표 없음');
  /* 연인 없음 */ 
  await set(0, { married: false }); await p.evaluate(() => { S.v933.partner = ''; save(); renderHome(); }); await p.waitForTimeout(180);
  r = await p.evaluate(() => __v964read());
  assert.notEqual(r.kind, 'marry', '연인이 없으면 없음');

  /* 탭 → 인연 화면(파트너 카드 + 청혼 조건) */ 
  await set(62); await p.waitForTimeout(250);
  await tapBanner(p);
  await p.waitForSelector('.overlay .sheet', { timeout: 4000 });
  await p.waitForTimeout(120);
  const sheet = await p.evaluate(() => {
    const s = document.querySelector('.overlay .sheet');
    return { sheet: !!s, partner: !!document.querySelector('[data-v959-partner]'), need: (document.querySelector('[data-v959-need]') || {}).textContent || '', txt: s ? s.innerText : '' };
  });
  assert.equal(sheet.sheet, true, '인연 시트 열림');
  assert.equal(sheet.partner, true, '파트너 카드 표시');
  assert.match(sheet.txt, /임지연/);
  assert.match(sheet.need, /청혼 조건 — 호감도 70\(지금 62\)/);
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
  clean(g);
});

/* ---------------------------------------------------------------------- 3. ③ 세계 방어·엔딩 직전 */
test('v9.64-3 세계 방어·엔딩: 「세계 방어 1회 더 → 불패의 챔피언!」 · 6-6 은 프로의 문 · 코치 루트 · 엔딩 · 탭 → 시합/스토리', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);

  /* 7-5 클리어 · 세계 방어 3회 → 7-6(defw 4) 직전 */ 
  await p.evaluate(() => __v964Champ(3, '7-5'));
  await p.waitForTimeout(250);
  let r = await p.evaluate(() => ({ r: __v964read(), defsW: V947B.defsW(S), st: V946.state(V946.stages.find(x => x.id === '7-6'), S) }));
  assert.equal(r.defsW, 3);
  assert.equal(r.st, 'open', '7-6 잠금 아님(조건만 남음)');
  assert.equal(r.r.n, 1);
  assert.equal(r.r.kind, 'defense');
  assert.equal(r.r.go, 'match');
  assert.equal(r.r.stage, '7-6');
  assert.equal(r.r.tx, '세계 방어 1회 더 → 불패의 챔피언!');
  assert.equal(r.r.em, '1회');
  assert.equal(r.r.goal.rem, 1, '남은 세계 방어 1회');

  /* 탭 → 시합 화면(대회 상세)으로 */ 
  await tapBanner(p);
  await p.waitForSelector('.overlay .sheet', { timeout: 4000 });
  await p.waitForTimeout(120);
  const match = await p.evaluate(() => {
    const s = document.querySelector('.overlay .sheet') || document.querySelector('.sheet');
    return { sheet: !!s, txt: s ? s.innerText : '', arena: !!document.querySelector('.arena') };
  });
  assert.equal(match.sheet, true, '시합(대회 상세) 시트 열림');
  assert.match(match.txt, /대회|출전|시합/);
  assert.equal(match.arena, false);
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } v7CloseAllScenes(); renderHome(); }); await p.waitForTimeout(200);

  /* 6-5 클리어 · 세계 방어 0 → 6-6(def1 1) 직전: 6장 칭호 「프로의 문」 */ 
  await p.evaluate(() => __v964Champ(0, '6-5')); await p.waitForTimeout(250);
  r = await p.evaluate(() => __v964read());
  assert.equal(r.kind, 'defense'); assert.equal(r.stage, '6-6');
  assert.equal(r.tx, '세계 방어 1회 더 → 프로의 문!'); assert.equal(r.em, '1회');

  /* 6-6 클리어 · 세계 방어 1 → 7-1(worldrank 2) 직전 */ 
  await p.evaluate(() => __v964Champ(1, '6-6')); await p.waitForTimeout(250);
  r = await p.evaluate(() => __v964read());
  assert.equal(r.kind, 'defense'); assert.equal(r.stage, '7-1');
  assert.equal(r.tx, '세계 방어 1회 더 → 불패의 챔피언!');

  /* 7-6 클리어 · 세계 방어 4 → 엔딩 카드 7-7 열림 */ 
  await p.evaluate(() => __v964Champ(4, '7-6')); await p.waitForTimeout(250);
  r = await p.evaluate(() => __v964read());
  assert.equal(r.kind, 'ending'); assert.equal(r.go, 'story'); assert.equal(r.stage, '7-7');
  assert.equal(r.tx, '엔딩 「불패의 챔피언」 열림!');
  await tapBanner(p); await p.waitForSelector('.v946', { timeout: 4000 }); await p.waitForTimeout(120);
  const ending = await p.evaluate(() => ({ scene: document.querySelector('.v7-scene') && document.querySelector('.v7-scene').getAttribute('data-v930'), curCh: V946.curCh, on7: !!document.querySelector('.v946-chp[data-v946-ch="6"][aria-selected="true"]') }));
  assert.equal(ending.scene, 'v946story');
  assert.equal(ending.curCh, 6, '7장 탭');
  assert.equal(ending.on7, true);
  await p.evaluate(() => { v7CloseAllScenes(); renderHome(); }); await p.waitForTimeout(200);

  /* 코치 루트: 제자 지도 5 → 7C-3(pupil 6) 직전 · 그 다음 엔딩 7C-E */ 
  await p.evaluate(() => __v964Coach(5, '7C-2')); await p.waitForTimeout(250);
  r = await p.evaluate(() => __v964read());
  assert.equal(r.kind, 'defense'); assert.equal(r.stage, '7C-3');
  assert.equal(r.tx, '제자 지도 1회 더 → 체육관을 이은 사람!'); assert.equal(r.em, '1회');
  await p.evaluate(() => { S.v946.clear['7C-3'] = 1; S.v946.paid['7C-3'] = 1; ensureState(S); save(); renderHome(); }); await p.waitForTimeout(250);
  r = await p.evaluate(() => __v964read());
  assert.equal(r.kind, 'ending'); assert.equal(r.stage, '7C-E');
  assert.equal(r.tx, '엔딩 「체육관을 이은 사람」 열림!');
  clean(g);
});

/* ---------------------------------------------------------------------- 4. ④ 실제 세이브 기본 예고 + XP */
test('v9.64-4 기본 세이브: 다음 스토리 「1-2」 도전 가능 · 탭 → 스토리 · 스토리가 없으면 다음 레벨 XP 15 남음 · ended 면 숨김', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);
  let r = await p.evaluate(() => __v964read());
  assert.equal(r.n, 1);
  assert.equal(r.kind, 'story', '실제 세이브(온보딩 직후) 기본 예고');
  assert.equal(r.stage, '1-2');
  assert.equal(r.tx, '다음 스토리 「1-2」 도전 가능');
  assert.equal(r.em, '도전 가능');
  assert.equal(r.go, 'story');

  /* 탭 → 1장 스토리 보드 */ 
  await tapBanner(p); await p.waitForSelector('.v946', { timeout: 4000 }); await p.waitForTimeout(120);
  const nav = await p.evaluate(() => ({ scene: document.querySelector('.v7-scene') && document.querySelector('.v7-scene').getAttribute('data-v930'), curCh: V946.curCh, on1: !!document.querySelector('.v946-chp[data-v946-ch="0"][aria-selected="true"]'), row: !!document.querySelector('.v946 [data-v946-st="1-2"]') }));
  assert.equal(nav.scene, 'v946story'); assert.equal(nav.curCh, 0); assert.equal(nav.on1, true); assert.equal(nav.row, true);
  await p.evaluate(() => { v7CloseAllScenes(); renderHome(); }); await p.waitForTimeout(200);

  /* 스토리를 전부 끝낸 인생 → 다음 레벨까지 남은 XP(실제 곡선: Lv.1→2 = 60, xp 45 → 15 남음) */ 
  await p.evaluate(() => {
    V946.stages.forEach(s => { S.v946.clear[s.id] = 1; S.v946.paid[s.id] = 1; });
    S.married = true; S.v940.xp = 45; S.ended = false;
    ensureState(S); save(); renderHome();
  });
  await p.waitForTimeout(250);
  r = await p.evaluate(() => ({ r: __v964read(), lv: V940.levelForXp(S.v940.xp), need: V940.xpForLevel(2), xp: S.v940.xp }));
  assert.equal(r.lv, 1); assert.equal(r.need, 60); assert.equal(r.xp, 45);
  assert.equal(r.r.kind, 'xp'); assert.equal(r.r.go, 'player');
  assert.equal(r.r.tx, '다음 레벨까지 XP 15 남음'); assert.equal(r.r.em, '15');
  await tapBanner(p); await p.waitForSelector('.v7-scene', { timeout: 4000 }); await p.waitForTimeout(120);
  const pv = await p.evaluate(() => ({ tab: window.UI && UI.tab, scene: document.querySelector('.v7-scene') && document.querySelector('.v7-scene').getAttribute('data-v930') }));
  assert.equal(pv.tab, 'player', '선수 탭으로 이동');
  assert.equal(pv.scene, 'player');
  await p.evaluate(() => { v7CloseAllScenes(); renderHome(); }); await p.waitForTimeout(200);

  /* 경계: xp 59 → 1 남음 */ 
  await p.evaluate(() => { S.v940.xp = 59; save(); renderHome(); }); await p.waitForTimeout(200);
  r = await p.evaluate(() => __v964read());
  assert.equal(r.kind, 'xp'); assert.equal(r.tx, '다음 레벨까지 XP 1 남음'); assert.equal(r.em, '1');

  /* ended(은퇴·엔딩) 상태면 배너 없음 */ 
  const end = await p.evaluate(() => {
    S.ended = true; V964.decorate();
    const n = document.querySelectorAll('.v964-next').length;
    S.ended = false; V964.decorate();
    return { n, back: document.querySelectorAll('.v964-next').length };
  });
  assert.equal(end.n, 0, 'ended → 배너 숨김');
  assert.equal(end.back, 1, '되돌리면 다시 표시');
  clean(g);
});

/* ---------------------------------------------------------------------- 5. 390×844 / 320 / 430 레이아웃 */
test('v9.64-5 레이아웃 390×844: 1줄 · 겹침 0 · 넘침 0 · 기존 로비 자리 그대로 · 320/430 도 넘침 0', async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(INSTALL);
  const check = async (label) => {
    const l = await p.evaluate(() => __v964lay());
    assert.ok(l, label + ': 배너 있음');
    assert.equal(l.sw, l.cw, label + ': 가로 스크롤 없음 ' + l.sw + '/' + l.cw);
    assert.ok(l.b.l >= 0 && l.b.r <= l.iw, label + ': 배너 화면 안 ' + JSON.stringify([l.b.l, l.b.r, l.iw]));
    assert.ok(l.b.t >= 0 && l.b.b <= l.ih, label + ': 위아래 화면 안');
    assert.ok(l.tx.h <= 20, label + ': 한 줄 높이 ' + l.tx.h);
    assert.ok(l.b.h <= 34, label + ': 배너 높이 ' + l.b.h);
    assert.equal(l.tx.ws, 'nowrap', label + ': 줄바꿈 금지');
    assert.equal(l.topInside, true, label + ': 배너 한가운데가 맨 위에 있어 누를 수 있다');
    assert.deepEqual(l.hits, [], label + ': 기존 요소와 겹침 0 — ' + JSON.stringify(l.hits));
    assert.deepEqual(l.moved, [], label + ': 배너가 기존 로비 자리를 밀지 않는다 — ' + JSON.stringify(l.moved));
    return l;
  };

  /* 390×844 — ① 스토리 페이스 */ 
  await p.evaluate(() => {
    __v964Ch5({ months: 300, married: true });
    S.v947.route = 'champ'; S.v946.clear['6-0'] = 1; S.v946.paid['6-0'] = 1;
    S.v947.base = { spar: S.sparCount, wins: S.wins, at: 300 }; S.v947.pM = 300;
    ensureState(S); save(); renderHome();
  });
  await p.waitForTimeout(250);
  let l = await check('390 story_pace');
  assert.equal(l.kind, 'story_pace');
  assert.equal(l.tx.sw - l.tx.cw <= 0, true, '390 페이스 문구 말줄임 없이 한 줄');

  /* 390×844 — ② 청혼 */ 
  await p.evaluate(() => {
    S.v947.pM = 0; S.months = 310;
    S.v933.partner = 'c-04'; S.v933.owned['c-04'] = { aff: 62 }; S.house = 2; S.age = 24; S.married = false;
    ensureState(S); save(); renderHome();
  });
  await p.waitForTimeout(250);
  l = await check('390 marry');
  assert.equal(l.kind, 'marry');
  assert.equal(l.tx.sw - l.tx.cw <= 0, true, '390 청혼 문구 한 줄');

  /* 390×844 — ③ 세계 방어 */ 
  await p.evaluate(() => __v964Champ(3, '7-5')); await p.waitForTimeout(250);
  l = await check('390 defense');
  assert.equal(l.kind, 'defense');
  assert.equal(l.tx.sw - l.tx.cw <= 0, true, '390 세계 방어 문구(가장 김) 한 줄 · 말줄임 없음');

  /* 320 / 430 — 같은 세 상태 */ 
  for (const w of [320, 430]) {
    await p.setViewportSize({ width: w, height: 844 });
    await p.evaluate(() => { __v964Champ(3, '7-5'); }); await p.waitForTimeout(250);
    l = await check(w + ' defense');
    assert.ok(l.tx.sw - l.tx.cw <= 1, w + ' 세계 방어 문구 말줄임 없음');
    await p.evaluate(() => {
      S.v933.partner = 'c-04'; S.v933.owned['c-04'] = { aff: 62 }; S.house = 2; S.age = 24; S.married = false; save(); renderHome();
    }); await p.waitForTimeout(250);
    l = await check(w + ' marry');
    assert.equal(l.kind, 'marry');
    await p.evaluate(() => {
      __v964Ch5({ months: 300, married: true }); S.v947.route = 'champ'; S.v946.clear['6-0'] = 1; S.v946.paid['6-0'] = 1;
      S.v947.base = { spar: S.sparCount, wins: S.wins, at: 300 }; S.v947.pM = 300; ensureState(S); save(); renderHome();
    }); await p.waitForTimeout(250);
    l = await check(w + ' story_pace');
    assert.equal(l.kind, 'story_pace');
  }
  clean(g);
});
