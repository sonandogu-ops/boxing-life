// v9.69 — 시합 연출 2차 업그레이드 (Match Juice II)
//   ① 펀치별 타격감 차별화 — 잽(짧은 스냅·히트스톱 0ms) · 크로스(직선 빔·38ms) · 훅(가로 아크·회전 셰이크·34ms) · 어퍼컷(수직 상승 트레일·강한 플래시·42ms)
//      · 크로스 = v9.42 가 예고하는 상대 스트레이트(kind 'straight'). 판정 로직(v942 0.25s · v965 0.30s)은 그대로
//      · v9.57 cross 좌우반전 예외·4포즈 원화는 건드리지 않는다
//   ② 라운드 전환 — 브라스 톤 라운드 카드 + 짧은 플래시 + 종소리/미세 딩 동기화(중복 벨 0)
//   ③ KO/다운 — 임팩트 줌(1.06) + 슬로우 0.30초 + 비네트/짧은 플래시 1회
//   ④ 상대 예고 — 글러브 차지 글로우 + 바닥 방향 링(진행도 --p · v942 핫 창 0.25초에 hot)
//   새 저장 키 0 · 새 이미지 0 · 새 캔버스 0 · 외부 주소 0
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, visible, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const HTML = readFileSync('index.html', 'utf8');

async function withMatch(fn, opt = {}) {
  const g = await openGame({ ...phone, ...opt }), p = g.page;
  p.setDefaultTimeout(8000);
  try {
    await createCharacter(p);
    await p.evaluate(auto => { S.flags.auto = auto; beginMatch(makeOpponent(1), 1); OV.innerHTML = ''; G2.view = 'match'; renderMatchStart(); }, !!opt.auto);
    for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await p.waitForTimeout(150); }
    await p.waitForSelector('.arena.v940'); await p.evaluate(() => { OV.innerHTML = ''; });
    await p.waitForFunction(() => window.V96 && V96.live, null, { timeout: 9000 });
    await fn(p, g);
    assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일');
  } finally { await g.close(); }
}
const until = (p, f, a) => p.waitForFunction(f, a, { polling: 'raf' });

/** 두 선수를 원하는 자리에 세우고 상대 선공을 묶는다(v965 헬퍼와 같은 방식) */
const set = (p, me, op, style = 'in', m = {}) => p.evaluate(([me, op, style, m]) => {
  const R = V96.R; window.rnd = () => 0.5; R.v942 = R.v922 = R.v965 = null; R.t = 0; R.ev = []; R.me.x = me; R.op.x = op; R.me.guard = false; R.me.gAt = -9;
  R.me.cd = R.me.stunT = R.me.weaveT = R.me.counterUntil = R.op.stunT = R.op.guardT = R.op.streak = 0; R.op.windup = R.op.danger = R.me.punch = null; R.op.cd = R.op.dangerAt = 1e9; R.op.spd = 22; M.v922.opStam = 100;
  V931.chanceCd = Date.now() + 1e7; V96.slow = 0; V96.keys = {}; V96.duckOn = false; V96.inp = { axis: 0, weave: false }; V942.setStyle(style); V942.lastParry = V942.lastHit = null;
  V969.reset();
  Object.assign(M, { stamina: 100, oppHp: 90, myHp: 90, combo: 0, momentum: 30, hyper: 0, guardStreak: 0, hitStreak: 0, tactic: null, scout: null, parryBuf: 0, justWeave: 0 }, m);
}, [me, op, style, m]);

/** 한 대 때리고 명중 직후(약 40ms 뒤)의 V969/V952/화면 상태를 모은다 */
const punch = (p, cmd) => p.evaluate(cmd => new Promise(ok => {
  const h0 = M.oppHp, st = document.getElementById('stage'), t0 = performance.now();
  let hitstop = false, slowMax = 0, atHit = null;
  V96.api.punch(cmd);
  (function go() {
    if (st.classList.contains('hitstop')) hitstop = true;
    if (V96.slow > slowMax) slowMax = V96.slow;
    if (M.oppHp < h0 && !atHit) {
      atHit = { last: V969.last, stop: V969.lastStop, v952Kind: V952.last && V952.last.kind, v952Hs: V952.last && V952.last.hs,
        v99Stop: window.V99FX ? V99FX.lastStop : null, stageCls: st.className, anim: getComputedStyle(st).animationName, hitstopNow: st.classList.contains('hitstop'),
        crossFlip: (() => { const l = document.querySelector('#fme .v940-rig .lay[data-p="cross"]'); return l ? l.classList.contains('f') : null; })() };
    }
    if ((atHit && performance.now() - t0 > 10) || performance.now() - t0 > 900) {
      if (!atHit) return ok({ hit: false, fx: [] });
      setTimeout(() => {
        const fx = [...document.querySelectorAll('.v969-fx > *, .v969-fx .v969-arc, .v969-fx .v969-rise')].map(e => e.className);
        ok(Object.assign({ hit: true, hp: M.oppHp, fx, slow: slowMax, hitstop: hitstop }, atHit));
      }, 30);
    } else requestAnimationFrame(go);
  })();
}), cmd);

async function resetPos(p) {
  await p.evaluate(() => {
    const R = V96.R; R.me.x = 44; R.op.x = 56; R.me.cd = R.me.stunT = 0; R.me.punch = null; R.me.counterUntil = 0; R.me.weaveT = 0; R.me.guard = false; R.op.windup = null; R.op.stunT = R.op.guardT = 0; R.op.cd = R.op.dangerAt = 1e9; R.ev = [];
    M.oppHp = 90; M.myHp = 90; M.stamina = 100; M.combo = 0; V96.slow = 0; V969.reset();
  });
  await p.waitForTimeout(80);
}

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.69-0 정적: V969 는 V967 바로 뒤 ·</body> 앞 한 번 · embed 일치 · v967/v966/v965/v957/v942 embed 통과 · V957/V967 블록 안 키움 · 새 저장키/이미지/캔버스/외부주소 0', () => {
  const s = HTML;
  assert.match(s, /<!-- V967E -->\s*<!-- V969S -->[\s\S]*<!-- V969E -->\s*<\/body>/);
  assert.equal(s.split('<!-- V969S -->').length, 2); assert.equal(s.split('<!-- V969E -->').length, 2);
  execFileSync('python3', ['tools/v969-embed.py', '--check']);
  execFileSync('python3', ['tools/v967-embed.py', '--check']);
  execFileSync('python3', ['tools/v966-embed.py', '--check']);
  execFileSync('python3', ['tools/v965-embed.py', '--check']);
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  execFileSync('python3', ['tools/v942-embed.py', '--check']);
  const b = s.slice(s.indexOf('<!-- V969S -->'), s.indexOf('<!-- V969E -->') + 15);
  assert.ok(Buffer.byteLength(b) <= 32 * 1024, 'V969 블록 용량 ≤ 32KB: ' + Buffer.byteLength(b));
  assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image|url\(|\bS\.v969|assets\//);
  /* 기존 레이어는 한 바이트도 키우지 않는다 */
  const b957 = s.slice(s.indexOf('<!-- V957S -->'), s.indexOf('<!-- V957E -->') + 15);
  assert.equal(Buffer.byteLength(b957), 97792, 'V957 블록 97,792B 그대로');
  const b967 = s.slice(s.indexOf('<!-- V967S -->'), s.indexOf('<!-- V967E -->') + 15);
  assert.equal(Buffer.byteLength(b967), 8012, 'V967 블록 8,012B 그대로');
  const j = readFileSync('tools/v969.js', 'utf8'), c = readFileSync('tools/v969.css', 'utf8');
  for (const k of ['V969', 'straight', 'v969-arc', 'v969-rise', 'v969-beam', 'v969-snap', 'v969-charge', 'v969-floor', 'v969-round', 'v969-ko']) assert.ok(j.includes(k) || c.includes(k), k);
  assert.ok(c.includes('.v969-fx') && c.includes('.v969-round') && c.includes('.v969-ko-vig') && c.includes('prefers-reduced-motion'));
  assert.ok(!s.slice(0, s.indexOf('<!-- V969S -->')).includes('v969'), '메인 스크립트·앞선 레이어에는 v969 가 없다');
  assert.equal((s.match(/S\.v969\b/g) || []).length, 0, '새 저장 키 없음');
  assert.equal((s.match(/v969-embed\.py/g) || []).length, 1);
  /* 판정 상수는 그대로 — v942 0.25초 · v965 0.30초 */
  assert.match(readFileSync('tools/v942.js', 'utf8'), /PARRY = \{ win: 0\.25, open: 1\.1, mult: 1\.8/);
  assert.match(readFileSync('tools/v965.js', 'utf8'), /JUST = \{ win: 0\.30, mult: 1\.35/);
});

/* ---------------------------------------------------------------------- 1. 펀치별 타격감 */
test('v9.69-1 펀치별 타격감: 잽=스냅·히트스톱 0 / 훅=아크·회전 셰이크·34ms / 어퍼컷=상승 트레일·강한 플래시·42ms / 크로스=직선 빔·38ms · v9.57 cross 반전 예외 그대로', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    await set(p, 44, 56);
    const c0 = await p.evaluate(() => ({ hs: V969.T, ko: V969.KO, pwin: V942.PARRY.win, jwin: V965.JUST.win }));
    assert.equal(c0.hs.jab.hs, 0); assert.equal(c0.hs.hook.hs, 34); assert.equal(c0.hs.cross.hs, 38); assert.equal(c0.hs.upper.hs, 42);
    assert.equal(c0.pwin, 0.25, 'v942 퍼펙트 창 그대로'); assert.equal(c0.jwin, 0.30, 'v965 저스트 위빙 창 그대로');
    assert.ok(c0.ko.slow >= 0.22 && c0.ko.slow <= 0.32 && c0.ko.ms >= 220 && c0.ko.ms <= 320, 'KO 슬로우 220~320ms');

    /* ① 잽 — 짧고 빠른 스냅 · 히트스톱 생략 · 마이크로 셰이크 */
    const jab = await punch(p, 'jab');
    assert.equal(jab.hit, true, '잽 명중');
    assert.equal(jab.last.type, 'jab'); assert.equal(jab.last.stop, 0); assert.equal(jab.stop, 0); assert.equal(jab.v99Stop, 0);
    assert.equal(jab.hitstop, false, '잽은 히트스톱 없음');
    assert.ok(jab.fx.some(x => /v969-snap/.test(x)) && jab.fx.some(x => /v969-dot/.test(x)), '잽 스냅+도트: ' + JSON.stringify(jab.fx));
    assert.match(jab.stageCls, /v969-sh-jab/); assert.match(jab.anim, /v969shjab/);
    assert.equal(jab.crossFlip, false, 'v9.57 cross 좌우반전 예외 유지(내 cross 레이어는 뒤집지 않음)');

    /* ② 훅 — 가로 아크 스미어 2겹 · 회전 마이크로 셰이크 · 34ms */
    await resetPos(p);
    const hook = await punch(p, 'hook');
    assert.equal(hook.hit, true); assert.equal(hook.last.type, 'hook'); assert.equal(hook.stop, 34); assert.equal(hook.v99Stop, 34); assert.equal(hook.v952Kind, 'hook');
    assert.equal(hook.hitstop, true, '훅 히트스톱'); assert.ok(hook.slow > 0, '훅 슬로우');
    assert.equal(hook.fx.filter(x => /v969-arc( |$)/.test(x)).length, 2, '아크 2겹: ' + JSON.stringify(hook.fx));
    assert.ok(hook.fx.some(x => /v969-arcw/.test(x)));
    assert.match(hook.stageCls, /v969-sh-hook/); assert.match(hook.anim, /v969shhook/);
    const rot = await p.evaluate(() => { const kf = [...document.styleSheets].flatMap(ss => { try { return [...ss.cssRules]; } catch (e) { return []; } }).find(r => r.name === 'v969shhook'); return kf ? kf.cssText : ''; });
    assert.match(rot, /rotate:\s*-1\.5deg/, '훅은 회전 셰이크');

    /* ③ 어퍼컷 — 수직 상승 트레일 4줄 + 강한 플래시 · 42ms */
    await resetPos(p);
    const up = await punch(p, 'upper');
    assert.equal(up.hit, true); assert.equal(up.last.type, 'upper'); assert.equal(up.stop, 42); assert.equal(up.v99Stop, 42); assert.equal(up.v952Kind, 'upper');
    assert.equal(up.hitstop, true); assert.ok(up.slow > 0);
    assert.equal(up.fx.filter(x => /v969-rise /.test(x)).length, 4, '상승 트레일 4줄: ' + JSON.stringify(up.fx));
    assert.ok(up.fx.some(x => /v969-bigflash/.test(x)), '어퍼컷 강한 플래시');
    assert.match(up.stageCls, /v969-sh-upper/); assert.match(up.anim, /v969shupper/);
    const rkf = await p.evaluate(() => { const kf = [...document.styleSheets].flatMap(ss => { try { return [...ss.cssRules]; } catch (e) { return []; } }).find(r => r.name === 'v969shupper'); return kf ? kf.cssText : ''; });
    assert.match(rkf, /translate:\s*0(?:px)? -3\.6px/, '어퍼컷은 수직 셰이크');

    /* ④ 크로스 — 상대 스트레이트(v942 예고 kind straight)가 나에게 적중 → 직선 임팩트 빔 · 38ms */
    await resetPos(p);
    const cross = await p.evaluate(() => new Promise(ok => {
      const R = V96.R, t0 = performance.now(); let maxSlow = 0;
      const w = V942.telegraph('straight');
      if (!w) return ok({ err: 'no-telegraph' });
      const tel0 = V942.state().tell;
      w.at = R.w + 0.08; R.ev[R.ev.length - 1].at = w.at;
      (function go() {
        if (V96.slow > maxSlow) maxSlow = V96.slow;
        if ((V969.last && V969.last.type === 'cross') || performance.now() - t0 > 1200) {
          setTimeout(() => ok({ tel: tel0, last: V969.last, stop: V969.lastStop, slow: maxSlow, v99Stop: window.V99FX ? V99FX.lastStop : null, v952Kind: V952.last && V952.last.kind,
            fx: [...document.querySelectorAll('.v969-fx > *')].map(e => e.className), stageCls: document.getElementById('stage').className, anim: getComputedStyle(document.getElementById('stage')).animationName,
            myHp: M.myHp, flip: (() => { const l = document.querySelector('#fme .v940-rig .lay[data-p="cross"]'); return l ? l.classList.contains('f') : null; })() }), 30);
        } else requestAnimationFrame(go);
      })();
    }));
    assert.ok(!cross.err, 'telegraph: ' + JSON.stringify(cross));
    assert.equal(cross.tel && cross.tel.kind, 'straight', '예고 종류는 스트레이트 그대로');
    assert.equal(cross.last && cross.last.type, 'cross', '크로스 판별: ' + JSON.stringify(cross.last));
    assert.equal(cross.last.cmd, 'jab', '엔진 커맨드는 잽(스트레이트) 그대로');
    assert.equal(cross.last.onOpp, false);
    assert.equal(cross.stop, 38); assert.equal(cross.v99Stop, 38); assert.equal(cross.v952Kind, 'jab', 'V952 에는 jab 으로 보이지만 V969 가 크로스 38ms 를 얹는다');
    assert.ok(cross.slow > 0, '크로스 슬로우: ' + cross.slow);
    assert.ok(cross.fx.some(x => /v969-beam/.test(x)) && cross.fx.some(x => /v969-spark/.test(x)), '직선 빔+스파크: ' + JSON.stringify(cross.fx));
    assert.match(cross.stageCls, /v969-sh-cross/); assert.match(cross.anim, /v969shcross/);
    assert.ok(cross.myHp < 90, '상대 스트레이트가 실제로 맞았다');
    assert.equal(cross.flip, false, 'v9.57 cross 반전 예외 유지');

    /* ⑤ 판정 · 저장 오염 0 */
    const clean = await p.evaluate(() => ({ cls: V969.classify('straight', 'hit', false), j: V969.classify('jab', 'hit', true), pwin: V942.PARRY.win, jwin: V965.JUST.win, err: V969.errors }));
    assert.equal(clean.cls, 'cross'); assert.equal(clean.j, 'jab'); assert.equal(clean.pwin, 0.25); assert.equal(clean.jwin, 0.30); assert.equal(clean.err, 0);
  });
});

/* ---------------------------------------------------------------------- 2. 라운드 카드 + 종소리 동기화 */
test('v9.69-2 라운드 카드: 시작/종료 브라스 카드+플래시 · 종소리가 있으면 벨 동기화(딩 중복 0) · 없으면 미세 딩 · 390 폭 안 · 닫힘', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    await set(p, 44, 56);
    await p.evaluate(() => { try { if (SFX.isMuted && SFX.isMuted()) SFX.toggle(); } catch (e) { } });

    /* 시작 — 벨 없음 → 미세 딩 */
    const a = await p.evaluate(() => new Promise(ok => {
      const d0 = V951.state.log.filter(x => x.n === 'timingDing').length;
      showBanner('ROUND 2', 'FIGHT');
      setTimeout(() => {
        const card = document.querySelector('.arena .v969-round'), fl = document.querySelector('.arena .v969-rflash'), rc = card && card.querySelector('.v969-rc');
        const cs = rc ? getComputedStyle(rc) : null, r = rc ? rc.getBoundingClientRect() : null, st = r ? card.getBoundingClientRect() : null;
        ok({ card: !!card, flash: !!fl, mode: card && card.getAttribute('data-v969-round'), text: card ? card.innerText.replace(/\s+/g, ' ').trim() : '',
          border: cs && cs.borderTopColor, bg: cs && cs.backgroundImage.slice(0, 60), anim: cs && cs.animationName,
          rect: r ? [Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)] : null, vw: window.innerWidth,
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          last: V969.lastRound, ding: V951.state.log.filter(x => x.n === 'timingDing').length - d0, plays: V969.state().log.chimes });
      }, 150);
    }));
    assert.equal(a.card, true, '라운드 카드 표시'); assert.equal(a.flash, true, '라운드 플래시'); assert.equal(a.mode, 'start');
    assert.equal(a.text, 'ROUND 2 FIGHT');
    assert.equal(a.border, 'rgb(242, 208, 140)', '브라스 테두리'); assert.match(a.bg, /linear-gradient/);
    assert.match(a.anim, /v969rc/);
    assert.ok(a.rect[0] >= 0 && a.rect[1] <= a.vw, '390 폭 안: ' + JSON.stringify(a.rect)); assert.equal(a.overflow, 0, '가로 넘침 0');
    assert.equal(a.last && a.last.r, 2); assert.equal(a.last && a.last.mode, 'start'); assert.equal(a.last && a.last.chime, 'ding', '벨이 없으면 미세 딩');
    assert.equal(a.ding, 1, '미세 딩 1회'); assert.equal(a.plays, 1);
    await p.waitForTimeout(1200);
    assert.equal(await p.evaluate(() => !!document.querySelector('.v969-round')), false, '카드는 잠시 뒤 스스로 닫힌다');

    /* 시작 — 엔진 벨(ROUND 1 경로)이 먼저 울리면 딩을 겹치지 않는다 */
    const b = await p.evaluate(() => new Promise(ok => {
      const d0 = V951.state.log.filter(x => x.n === 'timingDing').length;
      showBanner('ROUND 3', 'FINAL'); SFX.play('bell');
      setTimeout(() => ok({ last: V969.lastRound, ding: V951.state.log.filter(x => x.n === 'timingDing').length - d0, text: (document.querySelector('.v969-round') || {}).innerText }), 150);
    }));
    assert.equal(b.last && b.last.r, 3); assert.equal(b.last && b.last.chime, 'bell', '벨 동기화'); assert.equal(b.ding, 0, '벨이 울렸으면 딩 없음');
    await p.waitForTimeout(1200);

    /* 종료 — fxCombo('ROUND 2 종료') → END 카드. 벨이 먼저 울리면 벨 동기화 */
    const c = await p.evaluate(() => new Promise(ok => {
      const d0 = V951.state.log.filter(x => x.n === 'timingDing').length;
      SFX.play('bell'); fxCombo(document.getElementById('stage'), 'ROUND 2 종료', false);
      setTimeout(() => ok({ last: V969.lastRound, mode: document.querySelector('.v969-round') && document.querySelector('.v969-round').getAttribute('data-v969-round'), text: (document.querySelector('.v969-round') || {}).innerText, ding: V951.state.log.filter(x => x.n === 'timingDing').length - d0 }), 150);
    }));
    assert.equal(c.last && c.last.mode, 'end'); assert.equal(c.last && c.last.sub, '종료'); assert.equal(c.last && c.last.chime, 'bell'); assert.equal(c.ding, 0);
    assert.equal(c.mode, 'end'); assert.match(c.text.replace(/\s+/g, ' '), /ROUND 2 종료/);
    const err = await p.evaluate(() => V969.errors); assert.equal(err, 0, 'V969 내부 오류 0');
  });
});

/* ---------------------------------------------------------------------- 3. KO 슬로우 · 임팩트 */
test('v9.69-3 KO 임팩트: 줌(1.06)·슬로우 0.30초·비네트/플래시 1회 · 과한 깜빡임 없음 · 다운 연출도 같은 틀', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    await set(p, 44, 56);
    const ko = await p.evaluate(() => new Promise(ok => {
      const R = V96.R, st = document.getElementById('stage'), t0 = performance.now();
      M.oppHp = 0.05; M.stamina = 100; R.me.cd = R.me.stunT = 0; R.me.punch = null; R.me.counterUntil = 0; R.op.windup = null; R.op.stunT = R.op.guardT = 0;
      V96.api.punch('upper');
      let sawCls = false, sawVig = false, sawFlash = false, maxScale = 0, vigN = 0, flashN = 0, slowAtVig = null, slowMax = 0, clsAt = null;
      (function go() {
        const sc = parseFloat(getComputedStyle(st).scale) || 1; if (sc > maxScale) maxScale = sc;
        if (V96.slow > slowMax && performance.now() - t0 < 500) slowMax = V96.slow;
        if (st.classList.contains('v969-ko')) sawCls = true;
        const vg = st.querySelectorAll('.v969-ko-vig'), fl = st.querySelectorAll('.v969-ko-flash');
        if (vg.length) { sawVig = true; vigN = Math.max(vigN, vg.length); if (slowAtVig == null) slowAtVig = V96.slow; }
        if (fl.length) { sawFlash = true; flashN = Math.max(flashN, fl.length); }
        if (performance.now() - t0 < 1350) return requestAnimationFrame(go);
        ok({ sawCls, sawVig, sawFlash, maxScale: Math.round(maxScale * 1000) / 1000, vigN, flashN, slowAtVig, slowMax,
          lastKo: V969.lastKo, over: R.over, result: M.result, method: M.method, slowEnd: V96.slow,
          gone: !st.querySelector('.v969-ko-vig') && !st.querySelector('.v969-ko-flash') && !st.classList.contains('v969-ko') });
      })();
    }));
    assert.equal(ko.result, 'win'); assert.equal(ko.method, 'KO'); assert.equal(ko.over, true);
    assert.equal(ko.sawCls, true, 'KO 줌 클래스'); assert.equal(ko.sawVig, true, 'KO 비네트'); assert.equal(ko.sawFlash, true, 'KO 플래시');
    assert.equal(ko.vigN, 1, '비네트 1장(깜빡임 반복 없음)'); assert.equal(ko.flashN, 1, '플래시 1장');
    assert.ok(ko.maxScale >= 1.02 && ko.maxScale <= 1.09, '임팩트 줌 1.06 부근: ' + ko.maxScale);
    assert.equal(ko.lastKo && ko.lastKo.win, true); assert.equal(ko.lastKo && ko.lastKo.ms, 300);
    assert.ok(ko.lastKo.slow >= 0.22 && ko.lastKo.slow <= 0.32, '슬로우 220~320ms: ' + ko.lastKo.slow);
    assert.ok(ko.lastKo.slowAt != null && ko.lastKo.slowAt <= 0.305 && ko.lastKo.slowAt >= 0.22, '실제 적용 슬로우: ' + ko.lastKo.slowAt);
    assert.equal(ko.lastKo.slowAt, 0.3);
    assert.ok(ko.slowAtVig > 0, 'KO 순간 슬로우');
    assert.equal(ko.gone, true, '연출은 잠시 뒤 스스로 걷힌다');

    /* 다운 — 레거시 showBanner('DOWN') 도 같은 임팩트 틀(슬로우는 건드리지 않음) */
    const down = await p.evaluate(() => new Promise(ok => {
      V969.reset(); const st = document.getElementById('stage');
      showBanner('DOWN', '카운트');
      setTimeout(() => ok({ ko: V969.lastKo, vig: !!st.querySelector('.v969-ko-vig'), cls: st.classList.contains('v969-ko'), downLog: V969.state().log.down }), 60);
    }));
    assert.equal(down.ko && down.ko.down, true); assert.equal(down.vig, true); assert.equal(down.cls, true); assert.equal(down.downLog, 1);
    assert.equal(down.ko.slow, 0, '다운은 슬로우 없음');
    assert.equal(await p.evaluate(() => V969.errors), 0);
  });
});

/* ---------------------------------------------------------------------- 4. 상대 예고 글로우 + 바닥 방향 링 */
test('v9.69-4 상대 예고: 글러브 차지 글로우 + 바닥 방향 링 · 진행도(--p) · v942 핫 창(0.25s)과 같은 순간 hot · 판정 로직 무변경 · 예고가 끝나면 정리', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    await set(p, 44, 56);
    const a = await p.evaluate(() => new Promise(ok => {
      const w = V942.telegraph('hook'), st = document.getElementById('stage');
      setTimeout(() => {
        const ch = st.querySelector('.v969-charge'), fl = st.querySelector('.v969-floor');
        const info = e => e ? { k: e.getAttribute('data-k'), kind: e.getAttribute('data-v969-tell'), p: parseFloat(e.style.getPropertyValue('--p')), op: parseFloat(getComputedStyle(e).opacity), hot: e.classList.contains('hot'),
          anim: getComputedStyle(e).animationName, r: (() => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; })() } : null;
        const sr = st.getBoundingClientRect();
        ok({ w: !!w, tell: V969.tell, ch: info(ch), fl: info(fl), stageCls: st.className, sr: [sr.left, sr.top, sr.right, sr.bottom],
          te: V942.state().tell, pwin: V942.PARRY.win, jwin: V965.JUST.win });
      }, 150);
    }));
    assert.equal(a.w, true); assert.ok(a.tell, 'V969 예고 상태');
    assert.equal(a.ch.k, 'hook'); assert.equal(a.ch.kind, 'hook');
    assert.ok(a.ch.p > 0 && a.ch.p < 1, '진행도 0~1: ' + a.ch.p); assert.ok(a.ch.op > 0.2, '글로우 보임: ' + a.ch.op);
    assert.match(a.ch.anim, /v969cpulse/); assert.equal(a.ch.hot, false);
    assert.equal(a.fl.k, 'hook'); assert.ok(a.fl.op > 0.2, '바닥 링 보임: ' + a.fl.op); assert.equal(a.fl.hot, false);
    assert.ok(a.fl.r[2] - a.fl.r[0] <= (a.sr[2] - a.sr[0]) + 2, '바닥 링이 무대 폭 안: ' + (a.fl.r[2] - a.fl.r[0]) + ' / ' + (a.sr[2] - a.sr[0]));
    assert.ok(a.fl.r[3] <= a.sr[3] + 2 && a.fl.r[1] >= a.sr[1], '바닥 링이 무대 높이 안: ' + JSON.stringify(a.fl.r) + ' / ' + JSON.stringify(a.sr));
    assert.match(a.stageCls, /v969-telling/);
    assert.equal(a.pwin, 0.25); assert.equal(a.jwin, 0.30, '판정 창 그대로');

    /* 핫 창(남은 0.25초 이하) — v942 state.tell.hot 과 같은 순간 */
    const b = await p.evaluate(() => new Promise(ok => {
      const R = V96.R, st = document.getElementById('stage');
      R.op.windup.at = R.w + 0.16; R.ev[R.ev.length - 1].at = R.op.windup.at;
      setTimeout(() => {
        const ch = st.querySelector('.v969-charge'), fl = st.querySelector('.v969-floor');
        ok({ tell: V969.tell, te: V942.state().tell, chHot: ch.classList.contains('hot'), flHot: fl.classList.contains('hot') });
      }, 70);
    }));
    assert.equal(b.te.hot, true, 'v942 핫 창');
    assert.equal(b.chHot, true, '글로우 hot'); assert.equal(b.flHot, true, '링 hot');
    assert.equal(b.tell.hot, true); assert.ok(b.tell.left <= 0.25 && b.tell.left > 0, 'left=' + b.tell.left);

    /* 예고가 끝나면 표시가 걷힌다 */
    const c = await p.evaluate(() => new Promise(ok => {
      const R = V96.R, st = document.getElementById('stage');
      R.op.windup = null; R.ev = [];
      setTimeout(() => {
        const ch = st.querySelector('.v969-charge'), fl = st.querySelector('.v969-floor');
        ok({ chK: ch && ch.getAttribute('data-k'), flK: fl && fl.getAttribute('data-k'), tell: V969.tell, cls: st.classList.contains('v969-telling') });
      }, 200);
    }));
    assert.equal(c.chK, null); assert.equal(c.flK, null); assert.equal(c.tell, null); assert.equal(c.cls, false);
    assert.equal(await p.evaluate(() => V969.errors), 0);
  });
});

/* ---------------------------------------------------------------------- 5. reduced motion */
test('v9.69-5 움직임 줄이기: 이펙트 DOM·셰이크·줌·플래시는 끄고, 판정·예고 표시·라운드 카드(정적)는 남긴다', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    await set(p, 44, 56);
    const a = await punch(p, 'hook');
    assert.equal(a.hit, true, '훅은 그대로 맞는다');
    assert.equal(a.last && a.last.type, 'hook'); assert.equal(a.last && a.last.reduced, true);
    assert.equal(a.fx.length, 0, '움직임 줄이기에서 이펙트 DOM 0');
    assert.doesNotMatch(a.stageCls, /v969-sh-/); assert.equal(a.hitstop, false); assert.equal(a.slow, 0);

    const b = await p.evaluate(() => new Promise(ok => {
      V942.telegraph('upper');
      setTimeout(() => {
        const st = document.getElementById('stage'), ch = st.querySelector('.v969-charge'), fl = st.querySelector('.v969-floor');
        const cs = ch && getComputedStyle(ch), fs = fl && getComputedStyle(fl);
        ok({ k: ch && ch.getAttribute('data-k'), op: cs && parseFloat(cs.opacity), anim: cs && cs.animationName, fk: fl && fl.getAttribute('data-k'), fop: fs && parseFloat(fs.opacity), fanim: fs && fs.animationName, tell: V969.tell });
      }, 150);
    }));
    assert.equal(b.k, 'upper', '예고 표시는 남는다'); assert.equal(b.fk, 'upper');
    assert.ok(b.op >= 0.8, '글로우 정적 표시: ' + b.op); assert.equal(b.anim, 'none', '글로우 애니메이션 없음');
    assert.ok(b.fop >= 0.8, '링 정적 표시: ' + b.fop); assert.equal(b.fanim, 'none', '링 애니메이션 없음');

    const c = await p.evaluate(() => new Promise(ok => {
      V96.R.op.windup = null; V96.R.ev = [];
      showBanner('ROUND 2', 'FIGHT');
      setTimeout(() => {
        const rc = document.querySelector('.v969-rc'), fl = document.querySelector('.v969-rflash');
        ok({ card: !!rc, anim: rc && getComputedStyle(rc).animationName, fl: fl && getComputedStyle(fl).display, last: V969.lastRound });
      }, 160);
    }));
    assert.equal(c.card, true, '라운드 카드는 정적으로 보인다'); assert.equal(c.anim, 'none'); assert.equal(c.fl, 'none');
    assert.equal(c.last && c.last.chime, 'ding', '소리는 그대로');

    /* KO — 줌/비네트/플래시 없이 경기는 정상 종료 */
    const d = await p.evaluate(() => new Promise(ok => {
      const R = V96.R, st = document.getElementById('stage'); V969.reset(); V96.slow = 0;
      R.me.x = 44; R.op.x = 56; R.me.cd = R.me.stunT = 0; R.me.punch = null; R.op.windup = null; R.op.cd = 1e9; R.op.stunT = R.op.guardT = 0; M.oppHp = 0.05; M.stamina = 100;
      V96.api.punch('upper');
      setTimeout(() => ok({ over: R.over, method: M.method, ko: V969.lastKo, cls: st.classList.contains('v969-ko'), vig: !!st.querySelector('.v969-ko-vig'), flash: !!st.querySelector('.v969-ko-flash') }), 620);
    }));
    assert.equal(d.over, true); assert.equal(d.method, 'KO');
    assert.equal(d.cls, false, '줌 클래스 없음'); assert.equal(d.vig, false); assert.equal(d.flash, false);
    assert.ok(d.ko && d.ko.ms >= 220 && d.ko.ms <= 320);
    assert.equal(await p.evaluate(() => V969.errors), 0);
  }, { reducedMotion: 'reduce' });
});

/* ---------------------------------------------------------------------- 6. 저장 오염 0 */
test('v9.69-6 저장·리포트 오염 0: 시합 중 연출을 쓰고도 S·localStorage 에 v969 흔적이 없다', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    await set(p, 44, 56);
    await punch(p, 'jab');
    await resetPos(p);
    await punch(p, 'upper');
    await p.evaluate(() => { try { save(); } catch (e) { } });
    const s = await p.evaluate(() => ({
      has: JSON.stringify(S).includes('v969') || JSON.stringify(S).includes('V969'),
      key: 'v969' in S, ls: Object.keys(localStorage).filter(k => /v969/i.test(k)),
      m: Object.keys(M).filter(k => /^v969$/i.test(k)),
      json: Object.keys(localStorage).map(k => localStorage.getItem(k) || '').join(' ').includes('v969')
    }));
    assert.equal(s.has, false); assert.equal(s.key, false); assert.deepEqual(s.ls, []); assert.deepEqual(s.m, []); assert.equal(s.json, false);
  });
});
