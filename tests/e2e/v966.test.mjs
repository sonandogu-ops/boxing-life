// v9.66 — 설계 개선 4번: 「한 자원 두 용도 (One Resource, Two Uses)」
//   시합 중 필살 게이지(M.hyper) 하나를 두 갈래로 쓴다.
//   · 기존(공격): ★ 필살 — 100%에서 MEGA PUNCH(FINISH), 게이지 전부 소모
//   · 새 용도(생존): ⚡ 세컨드 윈드 — 60% 이상이면 60%를 내고 HP +22 · 스태미나 +35 · 0.45초 무적(상대 펀치 취소)
//     라운드마다 1회 · HP가 가득 차면 비활성 · 조건 미달이면 비활성 힌트
//   새 저장 키 0 · 새 이미지 0 · 외부 주소 0 · v957 블록은 그대로(별도 V966 레이어) · 리포트에 「세컨드 윈드 N회」 한 줄
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { openGame, createCharacter, visible, press } from './flow.mjs';

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
async function withMatch(fn, opt = {}) {
  const g = await openGame({ ...phone, ...opt }), p = g.page;
  p.setDefaultTimeout(8000);
  try {
    await createCharacter(p);
    if (opt.before) await opt.before(p);
    await p.evaluate(auto => { S.flags.auto = auto; beginMatch(makeOpponent(1), 1); OV.innerHTML = ''; G2.view = 'match'; renderMatchStart(); }, !!opt.auto);
    for (let i = 0; i < 25 && !(await p.$('.arena.v940')); i++) { const o = (await visible(p)).find(x => /ScoutSkip|cineNext|cineEnd|weighDone|v938Cut/.test(x)); if (o) await press(p, o); await p.waitForTimeout(150); }
    await p.waitForSelector('.arena.v940'); await p.evaluate(() => { OV.innerHTML = ''; });
    await p.waitForFunction(() => V96.live, null, { timeout: 9000 });
    await fn(p, g);
    assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일');
  } finally { await g.close(); }
}
async function boot(t) {
  const g = await openGame({ ...phone });
  t.after(() => g.close()); g.page.setDefaultTimeout(8000);
  await createCharacter(g.page);
  await g.page.waitForTimeout(600);
  await g.page.evaluate(() => { closeSheet(); v7CloseAct(); v7CloseAllScenes(); renderHome(); });
  await g.page.waitForTimeout(200);
  return g;
}
const until = (p, f, a) => p.waitForFunction(f, a, { polling: 'raf' });

/** 두 선수를 원하는 자리에 세우고 상대 선공을 묶는다. 난수 고정 · v965/v966 라운드 상태 초기화 */
const set = (p, me, op, m = {}) => p.evaluate(([me, op, m]) => {
  const R = V96.R; window.rnd = () => 0.5; R.v942 = R.v922 = R.v965 = R.v966 = null; R.t = 0; R.ev = []; R.me.x = me; R.op.x = op; R.me.guard = false; R.me.gAt = -9;
  R.me.cd = R.me.stunT = R.me.weaveT = R.me.counterUntil = R.op.stunT = R.op.guardT = R.op.streak = 0; R.op.windup = R.op.danger = R.me.punch = null; R.op.cd = R.op.dangerAt = 1e9; R.op.spd = 22; M.v922.opStam = 100;
  V931.chanceCd = Date.now() + 1e7; V96.slow = 0; V96.keys = {}; V96.duckOn = false; V96.inp = { axis: 0, weave: false }; V942.setStyle('in'); V942.lastParry = V942.lastHit = null; V965.reset(); V966.reset();
  Object.assign(M, { stamina: 100, oppHp: 90, myHp: 90, combo: 0, momentum: 30, hyper: 0, guardStreak: 0, hitStreak: 0, tactic: null, scout: null, parryBuf: 0, justWeave: 0, secondWind: 0 }, m);
}, [me, op, m]);

const waitState = (p, s) => p.waitForFunction(s => { const b = document.getElementById('v966sw'); return !!b && b.getAttribute('data-v966-state') === s; }, s);
const snap = (p) => p.evaluate(() => {
  const b = document.getElementById('v966sw'), sp = document.getElementById('v96sp');
  return { has: !!b, state: b && b.getAttribute('data-v966-state'), ready: b && b.getAttribute('data-v966-ready'), text: b ? b.innerText.replace(/\s+/g, ' ').trim() : '', aria: b && b.getAttribute('aria-label'),
    v: V966.state(), spOn: !!sp && sp.classList.contains('on'), spClass: sp && sp.className, special: M.special || 0, hp: M.myHp, oppHp: M.oppHp, hyper: M.hyper, stamina: M.stamina, n: M.secondWind || 0,
    toast: (document.getElementById('toastbox') || {}).innerText || '', last: V966.last, used: !!(V96.R.v966 && V96.R.v966.used) };
});

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.66-0 정적: V966 은 V965 바로 뒤 ·</body> 앞 한 번 · embed 일치 · v965/v957 embed 통과 · v957 블록 안 키움 · 새 저장키/이미지/외부주소 0', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V965E -->\s*<!-- V966S -->[\s\S]*<!-- V966E -->\s*(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  assert.equal(s.split('<!-- V966S -->').length, 2); assert.equal(s.split('<!-- V966E -->').length, 2);
  execFileSync('python3', ['tools/v966-embed.py', '--check']);
  execFileSync('python3', ['tools/v965-embed.py', '--check']);
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  execFileSync('python3', ['tools/v942-embed.py', '--check']);
  const b = s.slice(s.indexOf('<!-- V966S -->'), s.indexOf('<!-- V966E -->') + 15);
  assert.ok(Buffer.byteLength(b) <= 16 * 1024, 'V966 블록 용량 ' + Buffer.byteLength(b));
  assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image|url\(|\bS\.v966/);
  /* v957 블록은 한 바이트도 키우지 않는다 — 별도 소형 레이어 */
  const b957 = s.slice(s.indexOf('<!-- V957S -->'), s.indexOf('<!-- V957E -->') + 15);
  assert.equal(Buffer.byteLength(b957), 97792, 'V957 블록 97,792B 그대로');
  assert.ok(Buffer.byteLength(b957) <= 98304);
  const j966 = readFileSync('tools/v966.js', 'utf8'), c966 = readFileSync('tools/v966.css', 'utf8');
  assert.ok(j966.includes('V966') && j966.includes('secondWind') && j966.includes('WIND') && j966.includes('unlock'));
  assert.ok(c966.includes('.v966-swbtn') && c966.includes('.v966-sw') && c966.includes('.v966-report'));
  assert.ok(!s.slice(0, s.indexOf('<!-- V966S -->')).includes('v966'), '메인 스크립트·앞선 레이어에는 v966 이 없다');
  assert.equal((s.match(/S\.v966\b/g) || []).length, 0, '새 저장 키 없음');
  assert.equal((s.match(/v966-embed\.py/g) || []).length, 1);
});

/* ---------------------------------------------------------------------- 1. 조건: 활성 / 비활성 힌트 */
test('v9.66-1 조건: 60%↑·HP 여유일 때만 활성 · 미달이면 눌러도 소모 0 + 이유 힌트 · HP 가득/이미 사용은 비활성 · 새 라운드면 다시', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    const W = await p.evaluate(() => V966.WIND);
    assert.deepEqual(W, { cost: 60, heal: 22, stam: 35, inv: 0.45 });

    /* 게이지 0 → 비활성(gauge) · 눌러도 아무 소모 없음 */
    await set(p, 44, 56, { hyper: 0, myHp: 50, stamina: 40 });
    await waitState(p, 'gauge');
    let r = await p.evaluate(() => {
      const b = document.getElementById('v966sw'); const before = { hp: M.myHp, hyper: M.hyper, stam: M.stamina, n: M.secondWind };
      const ok = V966.use();
      return { ok, attr: b.getAttribute('data-v966-state'), ready: b.getAttribute('data-v966-ready'), text: b.innerText.replace(/\s+/g, ' '), aria: b.getAttribute('aria-label'),
        before, hp: M.myHp, hyper: M.hyper, n: M.secondWind, last: V966.last, toast: (document.getElementById('toastbox') || {}).innerText || '', invLeft: V96.R.v966 && V96.R.v966.invUntil > V96.R.w };
    });
    assert.equal(r.ok, false, '게이지 미달이면 발동 안 함');
    assert.equal(r.attr, 'gauge'); assert.equal(r.ready, '0'); assert.match(r.text, /세컨드\s*0%/);
    assert.equal(r.hp, r.before.hp); assert.equal(r.hyper, r.before.hyper); assert.equal(r.n, r.before.n);
    assert.equal(r.last, null, '발동 기록 없음'); assert.equal(r.invLeft, false, '무적 창 만들지 않음');
    assert.match(r.toast, /60%/, '이유 힌트: ' + r.toast);

    /* 경계: 59% 는 아직, 60% 부터 활성 */
    await set(p, 44, 56, { hyper: 59, myHp: 50 });
    await waitState(p, 'gauge');
    await set(p, 44, 56, { hyper: 60, myHp: 50 });
    await waitState(p, 'ok');
    r = await snap(p);
    assert.equal(r.state, 'ok'); assert.equal(r.ready, '1'); assert.match(r.text, /세컨드윈드/); assert.match(r.aria, /HP \+22/);

    /* HP 가득 → 비활성(full) · 눌러도 소모 0 */
    await set(p, 44, 56, { hyper: 100, myHp: 100 });
    await waitState(p, 'full');
    r = await p.evaluate(() => {
      const b = document.getElementById('v966sw'); const ok = V966.use();
      return { ok, text: b.innerText.replace(/\s+/g, ' '), hp: M.myHp, hyper: M.hyper, n: M.secondWind, last: V966.last, toast: (document.getElementById('toastbox') || {}).innerText || '' };
    });
    assert.equal(r.ok, false); assert.match(r.text, /체력 가득/); assert.equal(r.hp, 100); assert.equal(r.hyper, 100); assert.equal(r.n, 0); assert.equal(r.last, null);
    assert.match(r.toast, /체력이 가득/, '이유 힌트: ' + r.toast);

    /* 한 번 쓰면 같은 라운드는 게이지를 다시 채워도 'used' — 두 번째 소모 0 */
    await set(p, 44, 56, { hyper: 100, myHp: 40 });
    await waitState(p, 'ok');
    r = await p.evaluate(() => { document.getElementById('v966sw').click(); return { ok: !!V966.last, n: M.secondWind, hyper: M.hyper, hp: M.myHp }; });
    assert.equal(r.ok, true, '버튼 클릭으로 발동'); assert.equal(r.n, 1); assert.equal(r.hyper, 40); assert.equal(r.hp, 62);
    await p.evaluate(() => { M.hyper = 100; M.myHp = 40; });
    await waitState(p, 'used');
    r = await p.evaluate(() => {
      const b = document.getElementById('v966sw'); const ok = V966.use();
      return { ok, text: b.innerText.replace(/\s+/g, ' '), n: M.secondWind, hyper: M.hyper, hp: M.myHp, toast: (document.getElementById('toastbox') || {}).innerText || '' };
    });
    assert.equal(r.ok, false, '라운드 1회 제한'); assert.match(r.text, /사용 완료/); assert.equal(r.n, 1); assert.equal(r.hyper, 100); assert.equal(r.hp, 40);
    assert.match(r.toast, /이미 썼어요/, '이유 힌트: ' + r.toast);

    /* 새 라운드(= 새 R)면 다시 쓸 수 있다 — 같은 경기 누적은 2회 */
    await p.evaluate(() => { V96.R.v966 = null; M.hyper = 100; M.myHp = 40; });
    await waitState(p, 'ok');
    r = await p.evaluate(() => { const ok = V966.use(); return { ok, n: M.secondWind, round: M.round }; });
    assert.equal(r.ok, true, '새 라운드 다시 활성'); assert.equal(r.n, 2, '경기 누적 2회');
    assert.equal(await p.evaluate(() => ('v966' in S) || ('secondWind' in S) || JSON.stringify(S).includes('secondWind')), false, '저장에 없음');
  });
});

/* ---------------------------------------------------------------------- 2. 소모 · 회복 · 무적 · 상한 */
test('v9.66-2 발동: 게이지 -60 · HP +22 · 스태미나 +35(상한 100) · 0.45초 무적(상대 펀치 취소) · 창이 지나면 다시 맞는다', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    /* 기본 발동 — 버튼을 실제로 눌러 즉시 수치 확인 */
    await set(p, 44, 56, { hyper: 100, myHp: 50, stamina: 20 });
    await waitState(p, 'ok');
    let r = await p.evaluate(() => {
      const b = document.getElementById('v966sw'); const R = V96.R;
      const hp0 = M.myHp, st0 = M.stamina, hy0 = M.hyper, toast0 = (document.getElementById('toastbox') || {}).innerText || ''; b.click();
      return { hp0, st0, hy0, toast0, hp: M.myHp, stam: M.stamina, hyper: M.hyper, n: M.secondWind, inv: R.v966.invUntil - R.w, used: R.v966.used, last: V966.last,
        badge: (document.querySelector('.v966-sw') || {}).innerText || '', sound: window.V951 && V951.last ? V951.last.name : null, toast: (document.getElementById('toastbox') || {}).innerText || '' };
    });
    assert.equal(r.hyper, r.hy0 - 60, '게이지 -60'); assert.ok(Math.abs(r.hp - (r.hp0 + 22)) < 1e-9, 'HP +22'); assert.ok(Math.abs(r.stam - (r.st0 + 35)) < 1e-9, '스태미나 +35');
    assert.equal(r.n, 1); assert.equal(r.used, true); assert.ok(r.inv > 0.40 && r.inv <= 0.45, '0.45초 무적 창: ' + r.inv);
    assert.match(r.badge, /SECOND WIND!/); assert.match(r.badge, /HP \+22/); assert.match(r.badge, /스태미나 \+35/); assert.match(r.badge, /무적 0\.45초/);
    assert.equal(r.last.heal, 22); assert.equal(r.last.stam, 35); assert.equal(r.sound, 'unlock', '기존 v951 WebAudio 효과음');
    assert.equal(r.toast, r.toast0, '성공에는 잔소리 토스트 없음');

    /* 상한 — HP 90 → 100, 스태미나 80대 → 100, 게이지 60 → 0 */
    await set(p, 44, 56, { hyper: 60, myHp: 90, stamina: 80 });
    await waitState(p, 'ok');
    r = await p.evaluate(() => { const st0 = M.stamina; document.getElementById('v966sw').click(); return { st0, hp: M.myHp, stam: M.stamina, hyper: M.hyper, last: V966.last, badge: (document.querySelector('.v966-sw') || {}).innerText || '' }; });
    assert.equal(r.hp, 100, 'HP 상한 100'); assert.equal(r.stam, 100, '스태미나 상한 100'); assert.equal(r.hyper, 0, '게이지 60 → 0');
    assert.equal(r.last.heal, 10, '실제 회복 10'); assert.equal(r.last.stam, Math.round((100 - r.st0) * 10) / 10, '실제 회복 = 100까지'); assert.match(r.badge, /HP \+10/);

    /* 무적 0.45초 — 그 사이 들어오는 상대 펀치는 취소된다 */
    await set(p, 44, 56, { hyper: 100, myHp: 50, stamina: 50 });
    await waitState(p, 'ok');
    r = await p.evaluate(() => new Promise(res => {
      const R = V96.R; window.rnd = () => 0.5; const me = R.me;
      const o = { stun0: me.stunT, oppLanded0: M.stats.oppLanded, oppThrown0: M.stats.oppThrown };
      document.getElementById('v966sw').click();
      o.hp0 = M.myHp;
      V96.api.swing({ cmd: 'hook', at: R.w + 0.10, fin: false, danger: false });
      setTimeout(() => {
        o.hp1 = M.myHp; o.stun1 = me.stunT; o.windup = !!R.op.windup; o.oppLanded1 = M.stats.oppLanded; o.oppThrown1 = M.stats.oppThrown; o.inv = R.v966.invUntil - R.w;
        res(o);
      }, 300);
    }));
    assert.equal(r.hp0, 72, '회복 직후 72'); assert.equal(r.hp1, 72, '무적 창 안의 훅은 맞지 않는다'); assert.ok(r.stun1 <= r.stun0 + 0.001, '스턴도 없다');
    assert.equal(r.oppLanded1, r.oppLanded0, '상대 적중 0'); assert.equal(r.windup, false, '펀치 취소'); assert.ok(r.inv > 0 && r.inv < 0.2, '창 남음 ' + r.inv);

    /* 창이 지나면 평소처럼 맞는다 */
    await until(p, () => V96.R.v966.invUntil <= V96.R.w);
    r = await p.evaluate(() => new Promise(res => {
      const R = V96.R; window.rnd = () => 0.5; const o = { hp0: M.myHp, oppLanded0: M.stats.oppLanded };
      V96.api.swing({ cmd: 'hook', at: R.w + 0.08, fin: false, danger: false });
      setTimeout(() => { o.hp1 = M.myHp; o.oppLanded1 = M.stats.oppLanded; res(o); }, 300);
    }));
    assert.ok(r.hp1 < r.hp0 - 1, '무적이 끝나면 훅이 들어온다: ' + r.hp0 + ' → ' + r.hp1);
    assert.equal(r.oppLanded1, r.oppLanded0 + 1, '상대 적중 +1');
  });
});

/* ---------------------------------------------------------------------- 3. 한 자원 두 용도 — 공격 vs 생존 */
test('v9.66-3 두 용도: 100%에서 ★ 필살과 ⚡ 세컨드 윈드가 동시에 준비 · 한쪽을 쓰면 같은 게이지가 줄어 다른 쪽이 닫힌다', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    /* 100% → 두 선택지 동시 노출 */
    await set(p, 44, 56, { hyper: 100, myHp: 60, stamina: 50 });
    await waitState(p, 'ok');
    await until(p, () => document.getElementById('v96sp').classList.contains('on'));
    let r = await snap(p);
    assert.equal(r.state, 'ok', '세컨드 윈드 준비'); assert.equal(r.spOn, true, '★ 필살도 준비'); assert.equal(r.v.hyper, 100);

    /* 생존을 고르면 → 게이지 40 · ★ 필살 닫힘 · 필살 발동 불가 */
    r = await p.evaluate(() => { document.getElementById('v966sw').click(); return { hyper: M.hyper, special: M.special || 0, oppHp: M.oppHp, hp: M.myHp }; });
    assert.equal(r.hyper, 40); assert.equal(r.hp, 82);
    await until(p, () => !document.getElementById('v96sp').classList.contains('on'));
    r = await snap(p);
    assert.equal(r.spOn, false, '★ 필살 닫힘');
    r = await p.evaluate(() => { const s0 = M.special || 0, o0 = M.oppHp; UI.v96Special(); return { special: M.special || 0, oppHp: M.oppHp, s0, o0, hyper: M.hyper }; });
    assert.equal(r.special, r.s0, '게이지 40으로 필살 발동 안 됨'); assert.equal(r.oppHp, r.o0, '피해 없음'); assert.equal(r.hyper, 40);

    /* 반대로 공격(★ 필살)을 고르면 → 게이지 0 · 세컨드 윈드 닫힘 */
    await set(p, 44, 56, { hyper: 100, myHp: 60, stamina: 50, oppHp: 90 });
    await waitState(p, 'ok');
    r = await p.evaluate(() => { const s0 = M.special || 0; UI.v96Special(); return { special: (M.special || 0) - s0, hyper: M.hyper, oppHp: M.oppHp, dmg: 90 - M.oppHp, hp: M.myHp }; });
    assert.equal(r.special, 1, '★ 필살 1회'); assert.ok(r.dmg > 10, '필살 피해 ' + r.dmg); assert.equal(r.hyper, 0, '게이지 전부 소모'); assert.equal(r.hp, 60, '회복 없음');
    await waitState(p, 'gauge');
    r = await p.evaluate(() => { const ok = V966.use(); return { ok, hp: M.myHp, n: M.secondWind, text: document.getElementById('v966sw').innerText.replace(/\s+/g, ' ') }; });
    assert.equal(r.ok, false, '필살 뒤 세컨드 윈드 불가'); assert.equal(r.hp, 60); assert.equal(r.n, 0); assert.match(r.text, /세컨드\s*0%/);
  });
});

/* ---------------------------------------------------------------------- 4. 레이아웃 390 / 320 / 430 */
test('v9.66-4 레이아웃: 390/320/430 에서 두 알약이 겹침 0 · 넘침 0 · 글자 잘림 0 · 배지 화면 안', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    await set(p, 44, 56, { hyper: 100, myHp: 40, stamina: 40 });
    await waitState(p, 'ok');
    const pack = () => p.evaluate(() => {
      const box = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
      const b = document.getElementById('v966sw');
      return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight,
        btn: box('#v966sw'), x2: box('#mact .v930-x2'), sp: box('#mact .v96-sp'), padR: box('#mact .v96-pad-r'), padL: box('#mact .v96-pad-l'), panel: box('#v96panel'), stage: box('#stage'), hud: box('#v940hud'), mact: box('#mact'),
        state: b.getAttribute('data-v966-state'), spOn: document.getElementById('v96sp').classList.contains('on'), text: b.innerText.replace(/\s+/g, ' ').trim(),
        clip: b.scrollWidth - b.clientWidth, clipH: b.scrollHeight - b.clientHeight, vis: getComputedStyle(b).visibility, disp: getComputedStyle(b).display, op: +getComputedStyle(b).opacity };
    });
    const hit = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
    for (const w of [390, 320, 430]) {
      await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(200);
      await p.evaluate(() => { V96.R.v966 = null; V966.reset(); M.hyper = 100; M.myHp = 40; M.stamina = 40; });
      await waitState(p, 'ok'); await p.waitForTimeout(80);
      const q = await pack();
      assert.ok(q.btn, w + ' 버튼 있음');
      assert.equal(q.state, 'ok', w + ' 활성'); assert.equal(q.spOn, true, w + ' ★ 필살 동시 활성');
      assert.ok(q.vis === 'visible' && q.disp !== 'none' && q.op > 0.9, w + ' 보임');
      assert.ok(q.sw <= q.cw, w + 'px 가로 넘침 0: ' + q.sw + '/' + q.cw);
      assert.ok(q.sh <= q.ch, w + 'px 세로 넘침 0: ' + q.sh + '/' + q.ch);
      assert.equal(hit(q.btn, q.x2), 0, w + ' x2 겹침 0');
      assert.equal(hit(q.btn, q.sp), 0, w + ' ★ 필살 겹침 0');
      assert.equal(hit(q.btn, q.padR), 0, w + ' 조작 버튼 겹침 0');
      assert.equal(hit(q.btn, q.padL), 0, w + ' 조이스틱 겹침 0');
      assert.equal(hit(q.btn, q.hud), 0, w + ' HUD 겹침 0');
      assert.ok(q.btn.l >= 0 && q.btn.r <= w, w + ' 가로 화면 안: ' + JSON.stringify([q.btn.l, q.btn.r]));
      assert.ok(q.btn.t >= q.panel.t && q.btn.b <= q.panel.b, w + ' 패널 안: ' + JSON.stringify([q.btn.t, q.btn.b, q.panel.t, q.panel.b]));
      assert.ok(hit(q.btn, q.stage) === 0, w + ' 무대 침범 0');
      assert.ok(q.clip <= 1 && q.clipH <= 1, w + ' 글자 잘림 0: ' + q.clip + '/' + q.clipH);
      assert.match(q.text, /세컨드윈드/, w + ' 이름 온전');
      assert.ok(q.btn.h >= 40 && q.btn.w >= 70, w + ' 누르기 충분: ' + q.btn.w + 'x' + q.btn.h);

      /* 발동 배지도 화면 안 한 줄 */
      await p.evaluate(() => { V96.R.v966 = null; M.hyper = 100; M.myHp = 40; });
      await waitState(p, 'ok');
      const bd = await p.evaluate(() => new Promise(res => {
        document.getElementById('v966sw').click();
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const e = document.querySelector('.v966-sw'), s = e && e.querySelector('span'), b = e && e.querySelector('b');
          const r = e ? e.getBoundingClientRect() : null, sr = s ? s.getBoundingClientRect() : null;
          res({ has: !!e, l: r && r.left, r: r && r.right, t: r && r.top, b: r && r.bottom, sl: sr && sr.left, sr: sr && sr.right, txt: e ? e.innerText : '', sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, one: s ? s.getBoundingClientRect().height : 0 });
        }));
      }));
      assert.equal(bd.has, true, w + ' 배지'); assert.ok(bd.l >= 0 && bd.r <= w, w + ' 배지 화면 안: ' + JSON.stringify([bd.l, bd.r]));
      assert.ok(bd.sl >= 0 && bd.sr <= w, w + ' 배지 한 줄 화면 안: ' + JSON.stringify([bd.sl, bd.sr])); assert.ok(bd.one < 30, w + ' 배지 한 줄');
      assert.ok(bd.sw <= bd.cw, w + ' 배지 넘침 0');
      assert.match(bd.txt, /SECOND WIND!/);
    }
  });
});

/* ---------------------------------------------------------------------- 5. 리포트 「세컨드 윈드 N회」 */
test('v9.66-5 리포트: 세컨드 윈드가 있을 때만 한 줄 · v965 줄 아래 · 390/320/430 한 줄 유지 · 없으면 안 뜬다', async t => {
  const g = await boot(t), p = g.page;
  const mk = (o) => p.evaluate((o) => {
    M = Object.assign({
      opp: { name: '오승현', rec: { w: 3, l: 1 } }, level: 1, stage: 1, maxStage: 1, method: 'KO', result: 'win', round: 2, koAt: { round: 2, clock: 45 },
      rounds: [{ r: 1, me: 12, opp: 15 }], judgeSum: [[0, 0], [0, 0], [0, 0]], judge: [0, 0, 0],
      stats: { landed: 14, thrown: 30, oppLanded: 21, oppThrown: 33, kd: 1 }, perfect: 2, good: 9, miss: 12, bestCombo: 2, readWins: 1, reads: 4, special: 0,
      hpLog: { me: [62, 0], opp: [86, 0] }, rival: null, alive: true, myHp: 35, oppHp: 0
    }, o || {});
    renderReportV5(true, 25000, []);
  }, o);
  const read = () => p.evaluate(() => {
    const host = document.querySelector('.arena-inner'), el = document.querySelector('[data-v966-report]'), e5 = document.querySelector('[data-v965-report]');
    const sum = host.querySelector('.tg-summary');
    if (!el) return { has: false, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
    const r = el.getBoundingClientRect(), sr = sum.getBoundingClientRect(), r5 = e5 ? e5.getBoundingClientRect() : null;
    return { has: true, n: el.getAttribute('data-v966-report'), text: el.innerText, oneLine: r.height < 44, och: el.scrollHeight - el.clientHeight,
      afterSummary: sr.bottom - 0.5 <= r.top && sr.top < r.top, afterV965: r5 ? (r5.bottom - 0.5 <= r.top && r5.top < r.top) : null,
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      dup: document.querySelectorAll('[data-v966-report]').length, dup965: document.querySelectorAll('[data-v965-report]').length, cta: !!host.querySelector('button.cta'), prize: !!host.querySelector('#prize') };
  });

  /* 세컨드 윈드 2회 */
  await mk({ secondWind: 2 }); await p.waitForTimeout(80);
  let r = await read();
  assert.equal(r.has, true, '리포트 줄 표시'); assert.equal(r.n, '2'); assert.match(r.text, /세컨드 윈드\s*2\s*회/);
  assert.ok(r.afterSummary, 'tg-summary 아래'); assert.ok(r.oneLine && r.och <= 0, '한 줄'); assert.equal(r.dup, 1); assert.ok(r.cta && r.prize, '기존 버튼·보상 그대로');
  assert.equal(r.sw, r.cw); assert.ok(r.left >= 0 && r.right <= 390); assert.ok(r.top >= 0 && r.bottom <= 844);

  /* v965 저스트 회피와 함께 — v965 줄 아래에 나란히, 둘 다 한 줄 */
  await mk({ secondWind: 2, justWeave: 1 }); await p.waitForTimeout(80);
  r = await read();
  assert.equal(r.has, true); assert.equal(r.dup965, 1, 'v965 줄도 그대로'); assert.ok(r.afterV965, 'v965 줄 아래'); assert.ok(r.oneLine && r.och <= 0); assert.equal(r.sw, r.cw);

  /* 320 · 430 */
  await mk({ secondWind: 2, justWeave: 1 });
  for (const w of [320, 430]) {
    await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(120);
    const x = await read();
    assert.ok(x.sw <= x.cw, w + 'px 넘침 0: ' + x.sw + '/' + x.cw); assert.ok(x.left >= 0 && x.right <= w, w + 'px 화면 안'); assert.ok(x.oneLine, w + 'px 한 줄');
  }
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(80);

  /* 0회 · 값 없음 → 안 뜬다 */
  await mk({ secondWind: 0 }); r = await read(); assert.equal(r.has, false, '0회면 없음'); assert.equal(r.sw, r.cw);
  await mk({}); r = await read(); assert.equal(r.has, false, '값 없으면 없음');
  const unit = await p.evaluate(() => ({ z: V966.reportHTML({ secondWind: 0 }), u: V966.reportHTML({}), h: V966.reportHTML({ secondWind: 2 }) }));
  assert.equal(unit.z, ''); assert.equal(unit.u, ''); assert.match(unit.h, /data-v966-report="2"/); assert.match(unit.h, /2회/);
  assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일');
});

/* ---------------------------------------------------------------------- 6. 실제 시합 흐름 → 리포트 · 저장소 무변경 */
test('v9.66-6 실제 시합: 세컨드 윈드 1회 뒤 2회째 차단 → 경기 종료 → 리포트 「세컨드 윈드 1회」 · 저장소에 v966 흔적 0', { timeout: 120000 }, async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } V926.startLive(1); });
  await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 8000 });
  await until(p, () => !!document.getElementById('v966sw'));
  await p.evaluate(() => { window.rnd = () => 0.5; const R = V96.R; V931.chanceCd = Date.now() + 1e7; R.op.cd = R.op.dangerAt = 1e9; R.op.windup = null; R.op.stunT = 0; R.op.guardT = 0; R.me.stunT = 0; R.me.punch = null; R.me.cd = 0; V96.slow = 0; M.hyper = 100; M.myHp = 50; M.stamina = 40; R.v966 = null; });
  await waitState(p, 'ok');
  let r = await p.evaluate(() => { document.getElementById('v966sw').click(); return { n: M.secondWind, hp: M.myHp, hyper: M.hyper, last: V966.last }; });
  assert.equal(r.n, 1); assert.equal(r.hp, 72); assert.equal(r.hyper, 40); assert.equal(r.last.n, 1);
  await p.waitForTimeout(300);
  /* 같은 라운드 두 번째 — 게이지를 채워도 막힌다 */
  await p.evaluate(() => { M.hyper = 100; M.myHp = 30; });
  await waitState(p, 'used');
  r = await p.evaluate(() => { const ok = V966.use(); return { ok, n: M.secondWind, hp: M.myHp, hyper: M.hyper }; });
  assert.equal(r.ok, false); assert.equal(r.n, 1); assert.equal(r.hp, 30); assert.equal(r.hyper, 100);
  /* 경기 종료(KO 패배) → 리포트 */
  const end = await p.evaluate(() => { window.rnd = () => 0.99; M.myHp = 0.5; M.oppHp = 14; UI.skipRound(); return { fin: M.finished, result: M.result, n: M.secondWind }; });
  assert.equal(end.fin, true, '경기 종료'); assert.equal(end.n, 1);
  await p.waitForTimeout(250);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(600);
  const rr = await p.evaluate(() => {
    const el = document.querySelector('[data-v966-report]'), e5 = document.querySelector('[data-v965-report]');
    return { has: !!el, n: el && el.getAttribute('data-v966-report'), text: el ? el.innerText : '', has965: !!e5, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
      saveHas: JSON.stringify(S).includes('secondWind') || JSON.stringify(S).includes('v966'), skey: ('v966' in S) || ('secondWind' in S), ls: Object.keys(localStorage).filter(k => /v966|secondWind/i.test(k)), last: S.fights[S.fights.length - 1] };
  });
  assert.equal(rr.has, true, '실제 리포트에 줄'); assert.equal(rr.n, '1'); assert.match(rr.text, /세컨드 윈드\s*1\s*회/);
  assert.equal(rr.has965, false, '저스트 회피 0회면 v965 줄 없음 그대로'); assert.equal(rr.sw, rr.cw, '가로 넘침 0');
  assert.equal(rr.saveHas, false, '세이브에 v966·secondWind 없음'); assert.equal(rr.skey, false); assert.deepEqual(rr.ls, [], 'localStorage 새 키 0');
  assert.equal(rr.last.result, '패', '전적 기록은 그대로');
  await p.evaluate(() => { try { UI.afterReport(false); } catch (e) { } });
  await p.waitForTimeout(400);
  assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일');
});

/* ---------------------------------------------------------------------- 7. reduced motion */
test('v9.66-7 reduced motion: 배지·발광 애니메이션은 끄고 판정·회복·무적·버튼 상태는 그대로', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    await set(p, 44, 56, { hyper: 100, myHp: 50, stamina: 50 });
    await waitState(p, 'ok');
    const an = await p.evaluate(() => getComputedStyle(document.getElementById('v966sw')).animationName);
    assert.equal(an, 'none', '버튼 발광 애니메이션 없음');
    const r = await p.evaluate(() => new Promise(res => {
      const R = V96.R; window.rnd = () => 0.5; document.getElementById('v966sw').click();
      const b = document.querySelector('.v966-sw');
      V96.api.swing({ cmd: 'hook', at: R.w + 0.10, fin: false, danger: false });
      setTimeout(() => res({ hp: M.myHp, hyper: M.hyper, n: M.secondWind, anim: b ? getComputedStyle(b).animationName : '', aura: !!document.querySelector('.v966-aura'), inv: R.v966.invUntil - R.w, badge: b ? b.innerText : '' }), 280);
    }));
    assert.equal(r.hp, 72, '회복 유지'); assert.equal(r.hyper, 40, '소모 유지'); assert.equal(r.n, 1);
    assert.equal(r.anim, 'none', '배지 애니메이션 없음'); assert.equal(r.aura, false, '번쩍임 아우라 없음');
    assert.match(r.badge, /SECOND WIND!/); assert.ok(r.inv > 0, '무적 창 유지');
  }, { reducedMotion: 'reduce' });
});
