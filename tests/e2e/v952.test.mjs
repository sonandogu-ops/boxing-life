// v9.52 — 타격감 주스 · 쫀득한 UI 스프링 모션 · 50판 봇 버그 2건
//   ① tools/v952.css + tools/v952.js ≡ index.html V952 블록(V951 바로 뒤 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 60KB)
//   ② 타격감 주스: 강도별 히트스톱(잽·가드 0, 훅 34 · 어퍼 42 · 카운터 58 · KO 66ms) · 카메라 펀치 · 흔들림 ·
//      파티클(가드=링 스파크 / 클린 히트=땀방울+골드 플래시 / 카운터·KO=굵은 버스트+플래시·비네트) · 햅틱 · v9.51 사운드와 중복 0
//   ③ 스프링 모션: 탭 피드백(눌림 .96→스프링) · 시트 진입 탄성 · 알바 판정 바운스·콤보 팝·영수증 등급/합계 팝
//   ④ prefers-reduced-motion: reduce — 움직임 0
//   ⑤ 버그 A: 성인 로비 알바(mode:'adult')에서도 인연 조우 확률·천장이 그대로 발동 · 중복 추첨 0
//   ⑥ 버그 B: rivalDue — 서도현 2승 뒤 유태건 1·2차전 추첨 → 4-7·4-8 해금·클리어 · CH.4 칭호 · 기존 세이브 호환
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openGame, createCharacter, visible, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withGame(fn, opts) {
  const g = await openGame(Object.assign({}, phone, opts || {}));
  try { await fn(g.page, g); assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일'); }
  finally { await g.close(); }
}
async function boot(p) { await createCharacter(p, { birth: { dec: 6 } }); await p.waitForTimeout(200); }

/** 실제 시합 하나를 띄워 V96 실시간 엔진까지 (shots-v940 과 같은 입구) */
async function liveFight(p) {
  await p.evaluate(() => { S.money = 180000; S.v940.guides = {}; S.v940.lv = S.v940.paid = 5; try { closeSheet(); } catch (e) { } G2.view = 'game'; renderHome(); });
  await p.evaluate(() => { beginMatch(makeOpponent(1), 1); M.opp.name = '연습 상대'; G2.view = 'match'; renderMatchStart(); });
  for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) {
    const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x));
    if (o) await press(p, o);
    await p.waitForTimeout(150);
  }
  await p.evaluate(() => { OV.innerHTML = ''; });
  for (let i = 0; i < 12 && (await p.$('.v940-g')); i++) { await p.click('[data-v940-close="start"]'); await p.waitForTimeout(300); }
  await p.waitForFunction(() => V96.live, null, { timeout: 15000 });
}
const near = p => p.evaluate(() => {
  const R = V96.R;
  R.me.x = 40; R.op.x = 54; R.me.cd = R.me.stunT = R.op.stunT = R.op.guardT = 0;
  R.op.cd = R.op.dangerAt = 1e9; R.op.windup = null; M.stamina = 100;
});
async function punch(p, cmd) {
  await near(p);
  await p.evaluate(c => V96.api.punch(c), cmd);
  await p.waitForFunction(() => { const x = V96.R.me.punch; return !x || x.done; }, null, { polling: 'raf' });
  return p.evaluate(() => ({ last: V952.last, slow: V96.slow, hp: M.oppHp, stop: window.V99FX ? V99FX.lastStop : null, cls: document.getElementById('stage').className, inner: (document.querySelector('.arena-inner') || {}).className || '', fx: document.querySelectorAll('.v952-fx > i').length }));
}

/* ------------------------------------------------------------------ 0. 블록 · 용량 */
test('v9.52-0 삽입: V951 바로 뒤 · 도구 파일과 같다 · 외부주소/저장소/캔버스 없음 · 추가 ≤ 60KB', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V951E -->\s*<!-- V952S -->/);
  assert.equal(s.split('<!-- V952S -->').length, 2);
  assert.match(s, /<!-- V952E -->\s*(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  const b = s.slice(s.indexOf('<!-- V952S -->'), s.indexOf('<!-- V952E -->'));
  const css = readFileSync('tools/v952.css', 'utf8');
  const js = readFileSync('tools/v952.js', 'utf8');
  assert.ok(b.includes(css), 'CSS 임베드가 최신 (python3 tools/v952-embed.py)');
  assert.ok(b.includes(js), 'JS 임베드가 최신 (python3 tools/v952-embed.py)');
  assert.doesNotMatch(b, /https?:\/\/|localStorage|sessionStorage|fetch\(|<canvas/);
  assert.doesNotMatch(css, /url\(/);
  const added = Buffer.byteLength(b, 'utf8');
  assert.ok(added <= 60 * 1024, 'index.html 추가 용량 ≤ 60KB: ' + added);
  assert.ok(!/\.(png|jpe?g|webp|gif|mp3|wav|ogg)/i.test(b), '새 이미지·소리 파일 참조 없음');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});

/* ------------------------------------------------------------------ 1. 타격감 주스 — 실제 시합 */
test('v9.52-1 타격감 주스: 잽=히트스톱 생략 · 훅 34ms · 어퍼 42ms · 카운터 58ms(줌1.05·비네트·버스트) · KO 66ms · 오류 0', async () => {
  await withGame(async (p) => {
    await boot(p);
    await liveFight(p);
    assert.equal(await p.evaluate(() => V952.ver), '9.52.0');

    /* 등급표 숫자 범위 */
    const T = await p.evaluate(() => V952.TIERS);
    assert.equal(T.jab.hs, 0, '잽은 히트스톱 생략');
    assert.equal(T.guard.hs, 0, '가드도 생략');
    assert.ok(T.hook.hs >= 30 && T.hook.hs <= 45, '훅 30~45ms: ' + T.hook.hs);
    assert.ok(T.straight.hs >= 30 && T.straight.hs <= 45);
    assert.ok(T.upper.hs >= 30 && T.upper.hs <= 45, '어퍼 30~45ms: ' + T.upper.hs);
    assert.ok(T.counter.hs >= 50 && T.counter.hs <= 70, '카운터 50~70ms: ' + T.counter.hs);
    assert.ok(T.ko.hs >= 50 && T.ko.hs <= 70, 'KO 50~70ms: ' + T.ko.hs);
    assert.ok(T.hook.z >= 1.03 && T.hook.z <= 1.05 && T.counter.z >= 1.03 && T.counter.z <= 1.05 && T.ko.z >= 1.03 && T.ko.z <= 1.05, '줌 펀치 1.03~1.05');
    assert.equal(T.jab.z, 0, '잽은 줌 없음');
    assert.ok(T.guard.ring >= 1 && T.guard.sweat === 0, '가드 = 링 스파크');
    assert.ok(T.hook.sweat >= 1 && /gold/.test(T.hook.flash), '클린 히트 = 땀방울 + 골드 플래시');
    assert.ok(T.counter.burst >= 1 && T.counter.vig >= 1, '카운터 = 굵은 버스트 + 비네트');
    assert.ok(T.ko.burst >= 2 && T.ko.vig >= 2, 'KO = 더 굵은 버스트 + 비네트');

    /* 햅틱 호출 가로채기 */
    await p.evaluate(() => { window.__hap = []; try { Object.defineProperty(navigator, 'vibrate', { configurable: true, value: function (x) { window.__hap.push(x); return true; } }); } catch (e) { navigator.vibrate = function (x) { window.__hap.push(x); return true; }; } });

    /* ② 잽 — 히트스톱 생략, 줌 없음, 골드-스몰 플래시 + 땀방울 */
    const jab = await punch(p, 'jab');
    assert.equal(jab.last.kind, 'jab'); assert.equal(jab.last.hs, 0);
    assert.equal(jab.stop, 0, 'v9.9 hitfx 히트스톱 표도 v9.52 값(잽 0)으로 동기화');
    assert.ok(!/\bhitsstop\b/.test(jab.cls) && jab.last.z === 0, '잽은 히트스톱·줌 없음');
    assert.ok(jab.fx >= 1, '잽도 임팩트 입자: ' + jab.fx);
    assert.ok(jab.hp < 100, '잽이 실제로 맞았다');

    /* ③ 훅 — 34ms 히트스톱 + 카메라 펀치 1.03 + 중간 흔들림 + 땀방울·골드 플래시 */
    await p.waitForTimeout(350);
    const hook = await punch(p, 'hook');
    assert.equal(hook.last.kind, 'hook'); assert.equal(hook.last.hs, 34); assert.equal(hook.stop, 34, 'V99FX.lastStop = 실제 적용값');
    assert.ok(hook.slow > 0, 'V96.slow 로 짧은 프레임 정지: ' + hook.slow);
    assert.match(hook.cls, /hitstop/, '캐릭터 동작 정지 클래스');
    assert.match(hook.cls, /v952-cam/); assert.match(hook.cls, /v952-punch/);
    assert.match(hook.inner, /v952-sh2/, '훅 = 중간 흔들림');
    assert.ok(hook.fx >= 4, '땀방울+플래시 입자: ' + hook.fx);
    assert.ok(await p.evaluate(() => !!document.querySelector('.v952-fx .v952-flash.gold') && !!document.querySelector('.v952-fx .v952-sweat')), '골드 플래시 + 땀방울 DOM');

    /* ④ 어퍼 — 42ms */
    await p.waitForTimeout(400);
    const up = await punch(p, 'upper');
    assert.equal(up.last.kind, 'upper'); assert.equal(up.last.hs, 42);
    assert.equal(up.last.z, 1.04);
    assert.ok(await p.evaluate(() => !!document.querySelector('.v952-fx .v952-flash.orange')), '어퍼 = 주황 플래시');

    /* ⑤ 카운터 — 58ms + 줌 1.05 + 강한 흔들림 + 버스트 + 비네트 */
    await p.waitForTimeout(450);
    await p.evaluate(() => { V96.R.me.counterUntil = V96.R.w + 5; M.oppHp = 80; });
    const ct = await punch(p, 'upper');
    assert.equal(ct.last.kind, 'counter', '카운터 판정'); assert.equal(ct.stop, 58);
    assert.equal(await p.evaluate(() => V99FX.stopFor('hook', 'hit')), 34, 'V99FX.stopFor 도 새 표');
    assert.equal(ct.last.hs, 58); assert.equal(ct.last.z, 1.05); assert.equal(ct.last.shk, 3);
    assert.ok(ct.slow > 0, '카운터 슬로우');
    assert.match(ct.inner, /v952-sh3/, '카운터 = 강한 흔들림');
    assert.ok(ct.fx >= 10, '굵은 버스트 입자: ' + ct.fx);
    assert.ok(await p.evaluate(() => !!document.querySelector('.v952-fx .v952-bar') && !!document.querySelector('.v952-fx .v952-vig') && !!document.querySelector('.v952-fx .v952-core')), '버스트 막대 + 코어 + 비네트');

    /* ⑥ KO — fxKO 경로의 V922.impactSound('ko') → 66ms + 버스트 + 강한 비네트 */
    await p.waitForTimeout(500);
    await p.evaluate(() => { M.result = 'win'; V922.impactSound('ko'); });
    const ko = await p.evaluate(() => ({ last: V952.last, slow: V96.slow, cls: document.getElementById('stage').className, bars: document.querySelectorAll('.v952-fx .v952-bar.big').length, vig: !!document.querySelector('.v952-fx .v952-vig.ko') }));
    assert.equal(ko.last.kind, 'ko'); assert.equal(ko.last.hs, 66); assert.equal(ko.last.z, 1.05);
    assert.ok(ko.slow >= 0.066, 'KO 슬로우'); assert.match(ko.cls, /hitstop/);
    assert.ok(ko.bars >= 12, 'KO 굵은 버스트'); assert.equal(ko.vig, true, 'KO 비네트');

    /* ⑦ 햅틱: 짧은 패턴이 실제로 navigator.vibrate 로 나갔다 */
    const hap = await p.evaluate(() => ({ calls: window.__hap.slice(), n: V952.state.haptics }));
    assert.ok(hap.calls.length >= 3, '햅틱 호출: ' + JSON.stringify(hap.calls));
    assert.ok(hap.calls.some(x => Array.isArray(x) && x.length === 3), '카운터/KO 는 짧은 패턴 배열');
    assert.ok(hap.calls.every(x => (Array.isArray(x) ? Math.max.apply(null, x) : x) <= 40), '과하지 않게 ≤ 40ms');

    const st = await p.evaluate(() => V952.state);
    assert.equal(st.errors, 0, 'V952 내부 오류 0');
    assert.ok(st.hitstops >= 4 && st.zooms >= 3 && st.shakes >= 4 && st.particles >= 20 && st.flashes >= 4 && st.vigs >= 2 && st.bursts >= 2);
  });
});

/* ------------------------------------------------------------------ 2. v9.51 사운드와 중복 0 · 조준 동기화 */
test('v9.52-2 사운드 중복 0: 주스는 소리를 따로 내지 않는다 · v9.51 팔레트 그대로 · 같은 틱에 터진다', async () => {
  await withGame(async (p) => {
    await boot(p);
    await liveFight(p);
    const r = await p.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms));
      if (SFX.isMuted()) SFX.toggle();
      const stg = document.getElementById('stage');
      const out = {};
      const p0 = V951.state.plays, n0 = V951.state.log.length;
      window.v8Hit(stg, 64, 64, 'hook', 'hit');          /* v8Hit 직접 = V96 이 부르는 그 호출 */
      await wait(30);
      out.hitPlays = V951.state.plays - p0;
      out.lastKind = V952.last.kind;
      const p1 = V951.state.plays;
      window.v8Hit(stg, 64, 64, 'hook', 'perfect');     /* 카운터 — v9.51 counter 레이어가 한 번만 울린다 */
      await wait(30);
      out.counterNames = V951.state.log.slice(n0).map(x => x.n);
      out.counterPlays = V951.state.plays - p1;
      out.readme = V952.ver;
      return out;
    });
    assert.equal(r.hitPlays, 0, '일반 히트 주스는 SFX 를 따로 울리지 않는다');
    assert.equal(r.lastKind, 'hook');
    assert.deepEqual(r.counterNames, ['counter'], '카운터 소리는 v9.51 counter 레이어 한 번뿐');
    assert.equal(r.counterPlays, 1);
  });
});

/* ------------------------------------------------------------------ 3. 스프링 모션 */
test('v9.52-3 스프링 모션: 탭 눌림 .96→스프링 복귀 · 시트 진입 탄성 · 알바 판정 바운스·콤보 팝·영수증 팝', async () => {
  await withGame(async (p) => {
    await boot(p);
    const tap = await p.evaluate(() => {
      const b = document.querySelector('button');
      if (!b) return null;
      const before = V952.state.presses;
      b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      const down = b.classList.contains('v952-down');
      const animDown = getComputedStyle(b).animationName;
      b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      const up = b.classList.contains('v952-up'), downAfter = b.classList.contains('v952-down');
      const animUp = getComputedStyle(b).animationName;
      return { down, up, downAfter, animDown, animUp, pressed: V952.state.presses - before };
    });
    assert.ok(tap, '버튼이 있다');
    assert.equal(tap.down, true, 'pointerdown → 눌림 클래스'); assert.equal(tap.pressed, 1);
    assert.match(tap.animDown, /v952press/, '눌림 = scale(.96) 애니메이션');
    assert.equal(tap.up, true); assert.equal(tap.downAfter, false);
    assert.match(tap.animUp, /v952spring/, '복귀 = 스프링');

    /* 시트 진입 탄성 */
    await p.evaluate(() => UI.openMoney());
    await p.waitForTimeout(80);
    const sheet = await p.evaluate(() => { const s = document.querySelector('.overlay .sheet'); return s ? getComputedStyle(s).animationName : ''; });
    assert.match(sheet, /v952sheet/, '시트 진입 애니메이션');
    await p.evaluate(() => { try { closeSheet(); } catch (e) { } });

    /* 알바 미니게임: 판정 바운스 · 콤보 팝 · 영수증 등급/합계 팝 */
    await p.evaluate(() => { S.age = 16; S.ap = 5; S.money = 50000; S.fatigue = 0; S.v910.jobs = 0; S.v950.hint.serve = 1; save(); V950.setRoll(0.99); UI.v910Job('kr_conv'); });
    await p.waitForTimeout(200);
    await p.evaluate(() => V950.pick(V950.job.order));
    await p.waitForTimeout(40);
    const jm = await p.evaluate(() => ({
      pop: document.getElementById('v950pop'), 
      popCls: (document.getElementById('v950pop') || {}).className || '',
      popText: (document.getElementById('v950pop') || {}).textContent || '',
      popAnim: document.getElementById('v950pop') ? getComputedStyle(document.getElementById('v950pop')).animationName : '',
      comboCls: (document.getElementById('v950combo') || {}).className || '',
      comboText: (document.getElementById('v950combo') || {}).textContent || '',
      comboAnim: document.getElementById('v950combo') ? getComputedStyle(document.getElementById('v950combo')).animationName : ''
    }));
    assert.match(jm.popText, /ORDER OK!/, '판정 텍스트');
    assert.match(jm.popCls, /v952-b\b/, '판정 텍스트 바운스 클래스');
    assert.match(jm.popAnim, /v952judge/);
    assert.match(jm.comboCls, /v952-bump/); assert.equal(jm.comboText, 'COMBO ×1');
    assert.match(jm.comboAnim, /v952combo/);

    await p.evaluate(() => { let n = 0; while (V950.job && !V950.job.done && n++ < 20) V950.pick(V950.job.order); });
    await p.waitForTimeout(80);
    const rc = await p.evaluate(() => ({
      receipt: !!document.querySelector('#v950sheet[data-v950-receipt]'),
      grade: !!document.querySelector('.v950-rc-gr b.v952-pop'),
      total: !!document.querySelector('.v950-rc .rr.total b.v952-pop'),
      gradeAnim: document.querySelector('.v950-rc-gr b.v952-pop') ? getComputedStyle(document.querySelector('.v950-rc-gr b.v952-pop')).animationName : '',
      n: V952.state.motion
    }));
    assert.equal(rc.receipt, true);
    assert.equal(rc.grade, true, '영수증 등급 팝'); assert.equal(rc.total, true, '영수증 합계 팝');
    assert.match(rc.gradeAnim, /v952rcpop/);
    assert.ok(rc.n >= 3, '모션 트리거 기록: ' + rc.n);
    assert.equal(await p.evaluate(() => V952.state.errors), 0);
  });
});

/* ------------------------------------------------------------------ 4. reduced motion */
test('v9.52-4 prefers-reduced-motion: reduce — 주스·탭·판정 모션 모두 0 (클래스·파티클·슬로우 없음)', async () => {
  await withGame(async (p) => {
    await boot(p);
    const r = await p.evaluate(() => {
      const out = {};
      out.mq = matchMedia('(prefers-reduced-motion: reduce)').matches;
      out.reduced = V952.reduced();
      const stg = document.createElement('div'); stg.className = 'stage'; document.body.appendChild(stg);
      const rec = V952.juice('counter', stg, { onOpp: true });
      out.rec = rec; out.kids = stg.querySelectorAll('.v952-fx').length; out.cls = stg.className;
      out.state = { reduces: V952.state.reduces, particles: V952.state.particles, zooms: V952.state.zooms, shakes: V952.state.shakes, haptics: V952.state.haptics, hitstops: V952.state.hitstops };
      stg.remove();
      const b = document.querySelector('button');
      b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      out.down = b.classList.contains('v952-down'); out.pressed = V952.state.presses;
      b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
      out.up = b.classList.contains('v952-up');
      /* CSS: reduced 미디어에서 v952 애니메이션 무력화 */
      const css = [...document.styleSheets].map(s => { try { return [...s.cssRules].map(r => r.cssText).join('\n'); } catch (e) { return ''; } }).join('\n');
      out.hasReduceRule = /prefers-reduced-motion:\s*reduce/.test(css) && /\.v952-fx\s*\{\s*display:\s*none/.test(css);
      return out;
    });
    assert.equal(r.mq, true); assert.equal(r.reduced, true);
    assert.equal(r.rec.hs, 0); assert.equal(r.rec.z, 0); assert.equal(r.rec.shk, 0, 'reduced: 히트스톱·줌·흔들림 0');
    assert.equal(r.kids, 0, 'reduced: 파티클 레이어 없음'); assert.doesNotMatch(r.cls, /v952-/);
    assert.equal(r.state.reduces, 1); assert.equal(r.state.particles, 0); assert.equal(r.state.zooms, 0); assert.equal(r.state.shakes, 0); assert.equal(r.state.hitstops, 0); assert.equal(r.state.haptics, 0);
    assert.equal(r.down, false, 'reduced: 탭 눌림 모션 없음'); assert.equal(r.up, false); assert.equal(r.pressed, 0);
    assert.equal(r.hasReduceRule, true, 'CSS 에 reduced-motion 무력화 규칙');
  }, { reducedMotion: 'reduce' });
});

/* ------------------------------------------------------------------ 5. 버그 A — 성인 알바 인연 조우 */
test('v9.52-5 버그 A: 성인 로비 알바(mode:adult)에서도 인연 조우가 추첨·천장·확률 그대로 발동 · 중복 추첨 0', async () => {
  await withGame(async (p) => {
    await boot(p);
    const r = await p.evaluate(() => {
      const out = {};
      S.age = 19; S.stage = 'adult'; S.ap = 5; S.money = 50000; S.fatigue = 0;
      S.monthly = S.monthly || {}; S.monthly.worked = -1;
      S.v950.encPity = 0; S.v950.encTotal = 0; S.v950.encNext = 0; S.love = null; S.married = false;
      try { closeSheet(); } catch (e) { }
      save(); renderHome();
      out.chance0 = V950.encChance();                 /* 첫 알바 35% 그대로 */
      out.pool = V950.eligiblePool().length;

      /* ① 실패 롤(0.999) — 천장 카운터만 +1, 조우 없음, 영수증은 정상 */
      V950.setRoll(0.999);
      UI.v93Work();
      out.mode = V950.job && V950.job.mode;
      out.phase = V950.job && V950.job.phase;
      V950.skipJob();
      out.fail = { enc: !!V950.enc, pity: S.v950.encPity, total: S.v950.encTotal, receipt: !!document.querySelector('#v950sheet[data-v950-receipt]'), rolls: V952.state.encRolls, adult: V952.state.encAdult };
      V950.closeReceipt();

      /* ② 같은 결과로 다시 불러도 추첨이 두 번 나가지 않는다 */
      const rollsBefore = V952.state.encRolls;
      V952.adultEncounter(V950.last);
      out.dupRolls = V952.state.encRolls - rollsBefore;

      /* ③ 성공 롤(0.0) — 다음 달 알바 → 조우 창이 열리고 4턴 대화 → 수락 → 영수증에 칩 */
      S.ap = 5; S.months += 1; S.monthly.worked = -1; save();
      V950.setRoll(0.0);
      UI.v93Work();
      out.mode2 = V950.job && V950.job.mode;
      V950.skipJob();
      const enc = V950.enc;
      out.hit = { enc: !!enc, name: enc && enc.partner && enc.partner.name, dom: !!document.querySelector('[data-v950-enc]'), pity: S.v950.encPity, total: S.v950.encTotal, rolls: V952.state.encRolls, adult: V952.state.encAdult, receiptDom: !!document.querySelector('#v950sheet[data-v950-receipt]'), age: enc && enc.partner && enc.partner.age, tier: enc && enc.partner && enc.partner.tier };
      if (enc) {
        let g = 0; while (!enc.resolved && g++ < 8) { if (enc.step < enc.lines.length - 1) V950.encTap(); else V950.encChoose(1); }
        out.accepted = enc.accepted;
        V950.encDone();
        out.done = { receipt: !!document.querySelector('#v950sheet[data-v950-receipt]'), chip: !!document.querySelector('[data-v950-encchip]'), encCleared: !V950.enc, partner: S.v933.partner || null, owned: Object.keys(S.v933.owned || {}) };
      }
      try { closeSheet(); } catch (e) { }

      /* ④ 천장: 실패 9회 뒤(encPity=9)엔 어떤 굴림(0.5)이어도 확정 — 기존 규칙 그대로 */
      S.ap = 5; S.months += 1; S.monthly.worked = -1; S.v950.encPity = 9; save();
      out.chancePity = V950.encChance();
      V950.setRoll(0.5);
      UI.v93Work(); V950.skipJob();
      out.pityHit = { enc: !!V950.enc, total: S.v950.encTotal, adult: V952.state.encAdult };
      if (V950.enc) { V950.encChoose(0); V950.encDone(); }
      try { closeSheet(); } catch (e) { }

      /* ⑤ 19세 미만 성인 경로는 없지만: 나이 게이트는 그대로(18세면 확률 0) */
      S.age = 18; out.chance18 = V950.encChance(); S.age = 19;
      out.errors = V952.state.errors;
      return out;
    });
    assert.ok(Math.abs(r.chance0 - 0.35) < 1e-9, '첫 알바 35% 그대로: ' + r.chance0);
    assert.ok(r.pool >= 50, '미보유 성인 풀 그대로: ' + r.pool);
    assert.equal(r.mode, 'adult', '성인 로비 알바는 mode:adult'); assert.equal(r.phase, 'play');
    assert.equal(r.fail.enc, false); assert.equal(r.fail.pity, 1, '실패 시 천장 카운터 +1'); assert.equal(r.fail.total, 0);
    assert.equal(r.fail.receipt, true, '조우가 없으면 영수증'); assert.equal(r.fail.rolls, 1); assert.equal(r.fail.adult, 0);
    assert.equal(r.dupRolls, 0, '같은 결과로 두 번 추첨하지 않는다');
    assert.equal(r.mode2, 'adult');
    assert.equal(r.hit.enc, true, '성인 알바에서 인연 조우 발동'); assert.equal(r.hit.dom, true, '조우 화면 DOM');
    assert.equal(r.hit.pity, 0, '발동 시 천장 카운터 초기화'); assert.equal(r.hit.total, 1);
    assert.equal(r.hit.adult, 1); assert.equal(r.hit.rolls, 2);
    assert.equal(r.hit.receiptDom, false, '조우 중에는 영수증 대신 조우 창');
    assert.ok(r.hit.age >= 19, '상대는 19세 이상 성인'); assert.ok(r.hit.tier && r.hit.tier !== 'S', 'S급 제외 풀: ' + r.hit.tier);
    assert.equal(r.accepted, true);
    assert.equal(r.done.receipt, true, '확인 후 영수증'); assert.equal(r.done.chip, true, '영수증에 조우 칩'); assert.equal(r.done.encCleared, true);
    assert.equal(r.done.owned.length, 1, '연인 카드 획득'); assert.equal(r.done.partner, r.done.owned[0], '곁에 둔 사람 등록');
    assert.equal(r.chancePity, 1, '10회 천장 그대로'); assert.equal(r.pityHit.enc, true, '천장에서 확정 발동'); assert.equal(r.pityHit.adult, 2);
    assert.equal(r.chance18, 0, '19세 미만은 여전히 0'); assert.equal(r.errors, 0);
  });
});

/* ------------------------------------------------------------------ 6. 버그 B — rivalDue / 4-7 · 4-8 · 칭호 */
test('v9.52-6 버그 B: rivalDue — 서도현 2승 → 유태건 1·2차전 추첨 → 4-7·4-8 클리어 · CH.4 칭호 · 기존 세이브 호환', async () => {
  await withGame(async (p) => {
    await boot(p);
    const r = await p.evaluate(() => {
      const out = {};
      const S0 = { rival: JSON.parse(JSON.stringify(S.rival || null)), seasonNo: S.seasonNo, age: S.age, stage: S.stage, pro: S.pro };
      function reset() {
        S.rival = { i: 0, stage: 0, meets: 0, wins: 0, losses: 0, lastSeason: 0, last: '' };
        S.seasonNo = 3; S.age = 14; S.stage = 'student'; S.flags.cityChamp = true;
      }
      /* 서도현: 1차전 → 2시즌 뒤 2차전 → i=1 (stage 2, wins 2) */
      reset();
      out.seo1 = rivalDue() && rivalDue().id;
      M = { rival: RIVALS[0] }; rivalFinish(true);
      out.seoSameSeason = rivalDue();
      S.seasonNo = S.rival.lastSeason + 2;
      out.seo2 = rivalDue() && rivalDue().id;
      M = { rival: RIVALS[0] }; rivalFinish(true);
      out.afterSeo = { i: S.rival.i, stage: S.rival.stage, wins: S.rival.wins };
      out.yuTooSoon = rivalDue();                                /* 같은 시즌 → null */
      S.seasonNo = S.rival.lastSeason + 2; S.age = 15;
      out.yuUnder16 = rivalDue();                                /* 16세 미만 → null */
      S.age = 17;
      out.yu1due = rivalDue() && rivalDue().id;                  /* 유태건 1차전 */
      out.yu1name = rivalDue() && rivalDue().name;
      M = { rival: RIVALS[1] }; rivalFinish(true);               /* wins 3 → 4-7 */
      out.yuAgainSame = rivalDue();
      S.seasonNo = S.rival.lastSeason + 2;
      out.yu2due = rivalDue() && rivalDue().id;                  /* 유태건 2차전 */
      M = { rival: RIVALS[1] }; rivalFinish(true);               /* wins 4 → 4-8 */
      S.seasonNo = S.rival.lastSeason + 2;
      out.afterYuDone = rivalDue();                              /* 2승 완료 → 더 안 나온다 */

      /* 스토리 반영: 4-6 까지 깬 상태에서 V946.sync → 4-7·4-8 클리어 + CH.4 칭호 */
      V946.ensure(S);
      ['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8', '1-9', '1-10', '2-1', '2-3', '2-4', '2-6', '2-7', '2-8', '2-9', '2-10',
        '3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '4-1', '4-2', '4-3', '4-4', '4-5', '4-6', '4-9', '4-10', '4-11', '4-12'].forEach(id => { S.v946.clear[id] = 1; });
      V946.sync(false);
      const stg47 = V946.stages.find(s => s.id === '4-7'), stg48 = V946.stages.find(s => s.id === '4-8');
      out.s47 = V946.state(stg47); out.s48 = V946.state(stg48);
      out.titles = S.v946.titles.slice();
      out.doneN = Object.keys(S.v946.clear).length;

      /* 기존 세이브 호환: 이미 rv.stage>=2 · i=1 · wins=2 였던 저장 (40개에서 멈춰 있던 세이브) */
      S.rival = { i: 1, stage: 2, meets: 2, wins: 2, losses: 0, lastSeason: 5, last: 'win' };
      S.age = 16; S.seasonNo = 6; out.oldTooSoon = rivalDue();
      S.seasonNo = 7; out.oldDue = rivalDue() && rivalDue().id;
      S.age = 19; S.stage = 'adult'; S.pro = true; S.seasonNo = 9;
      out.oldAdultDue = rivalDue() && rivalDue().id;            /* 성인 월간 시합(beginBout)도 같은 rivalDue 를 본다 */
      /* 유태건 2승을 이미 이룬 기존 세이브는 더 안 나온다 */
      S.rival = { i: 1, stage: 2, meets: 4, wins: 4, losses: 0, lastSeason: 5, last: 'win' };
      S.seasonNo = 12; out.oldFinished = rivalDue();
      /* 서도현 1차전 조건은 예전 그대로 (시즌2 이상 & level 2 이상) */
      S.rival = { i: 0, stage: 0, meets: 0, wins: 0, losses: 0, lastSeason: 0, last: '' };
      S.age = 14; S.seasonNo = 1; S.stage = 'student'; out.seoEarly = rivalDue();
      S.seasonNo = 3; out.seoOk = rivalDue() && rivalDue().id;

      S.rival = S0.rival; S.seasonNo = S0.seasonNo; S.age = S0.age; S.stage = S0.stage; S.pro = S0.pro;
      out.errors = V952.state.errors;
      return out;
    });
    assert.equal(r.seo1, 'seo');
    assert.equal(r.seoSameSeason, null, '서도현 같은 시즌 재전 없음');
    assert.equal(r.seo2, 'seo');
    assert.deepEqual(r.afterSeo, { i: 1, stage: 2, wins: 2 });
    assert.equal(r.yuTooSoon, null); assert.equal(r.yuUnder16, null, '유태건은 16세부터');
    assert.equal(r.yu1due, 'yu', '서도현 2승 뒤 유태건 1차전이 나온다'); assert.equal(r.yu1name, '유태건');
    assert.equal(r.yuAgainSame, null);
    assert.equal(r.yu2due, 'yu', '유태건 2차전');
    assert.equal(r.afterYuDone, null, '유태건 2승 뒤로는 안 나온다');
    assert.equal(r.s47, 'done', '4-7 유태건 1차전 클리어'); assert.equal(r.s48, 'done', '4-8 유태건 2차전 클리어');
    assert.ok(r.titles.indexOf('전국의 얼굴') >= 0, 'CH.4 칭호 획득: ' + JSON.stringify(r.titles));
    assert.equal(r.doneN, 36);
    assert.equal(r.oldTooSoon, null); assert.equal(r.oldDue, 'yu', '기존 세이브(i=1,stage=2,wins=2)도 유태건 1차전이 이어진다');
    assert.equal(r.oldAdultDue, 'yu', '성인 월간 시합에서도 같은 rivalDue'); assert.equal(r.oldFinished, null);
    assert.equal(r.seoEarly, null); assert.equal(r.seoOk, 'seo');
    assert.equal(r.errors, 0);
  });
});

/* ------------------------------------------------------------------ 7. 버그 B — 실제 beginBout 이 유태건을 상대로 띄운다 */
test('v9.52-7 버그 B 실제 시합 입구: beginBout 이 유태건을 상대로 세우고, 승리 정산 → 4-7·4-8·CH.4 칭호까지', async () => {
  await withGame(async (p) => {
    await boot(p);
    const r = await p.evaluate(() => {
      const out = {};
      /* 서도현 2승을 이미 마치고 마지막 라이벌전은 5시즌 · 지금 7시즌 · 17세 */
      S.rival = { i: 1, stage: 2, meets: 2, wins: 2, losses: 0, lastSeason: 5, last: 'win' };
      S.age = 17; S.seasonNo = 7; S.stage = 'student'; S.pro = true; S.proDebutDone = true;
      S.flags.cityChamp = true; S.flags.firstMatchDone = true;
      V946.ensure(S);
      ['1-1', '4-1', '4-2', '4-3', '4-4', '4-5', '4-6', '4-9', '4-10', '4-11', '4-12'].forEach(id => { S.v946.clear[id] = 1; });
      G2.comp = { level: 3, stage: 1, maxStage: 1 };
      beginBout(null);
      out.opp = M.opp && M.opp.name;
      out.rival = M.rival && M.rival.id;
      /* 승리 정산 */
      M.result = 'win'; M.method = 'KO'; M.rounds = []; M.perfect = 0; M.bestCombo = 0; M.stage = 1; M.maxStage = 1;
      try { finishMatch(); } catch (e) { out.finErr = String(e); }
      out.after1 = { wins: S.rival.wins, i: S.rival.i };
      V946.sync(false);
      out.s47 = V946.state(V946.stages.find(s => s.id === '4-7'));
      /* 다시 2시즌 뒤 → 2차전 */
      S.seasonNo = S.rival.lastSeason + 2;
      G2.comp = { level: 3, stage: 1, maxStage: 1 };
      beginBout(null);
      out.rival2 = M.rival && M.rival.id;
      M.result = 'win'; M.method = 'KO'; M.stage = 1; M.maxStage = 1;
      try { finishMatch(); } catch (e) { out.finErr2 = String(e); }
      out.after2 = { wins: S.rival.wins };
      V946.sync(false);
      out.s48 = V946.state(V946.stages.find(s => s.id === '4-8'));
      out.titles = S.v946.titles.slice();
      out.again = rivalDue();
      out.fightsRival = (S.fights || []).filter(f => f.rival === 'yu').length;
      out.errors = V952.state.errors;
      return out;
    });
    assert.equal(r.rival, 'yu', 'beginBout 이 유태건을 세운다: ' + r.opp);
    assert.equal(r.opp, '유태건');
    assert.equal(r.finErr, undefined); assert.equal(r.finErr2, undefined);
    assert.deepEqual(r.after1, { wins: 3, i: 1 });
    assert.equal(r.s47, 'done', '1차전 승리 → 4-7 클리어');
    assert.equal(r.rival2, 'yu', '2시즌 뒤 유태건 2차전');
    assert.deepEqual(r.after2, { wins: 4 });
    assert.equal(r.s48, 'done', '2차전 승리 → 4-8 클리어');
    assert.ok(r.titles.indexOf('전국의 얼굴') >= 0, 'CH.4 「전국의 얼굴」: ' + JSON.stringify(r.titles));
    assert.equal(r.again, null, '끝난 뒤 재출전 없음');
    assert.equal(r.fightsRival, 2, '유태건 전적 2경기 기록');
    assert.equal(r.errors, 0);
  });
});
