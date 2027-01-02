// v9.65 — 설계 개선 3번: 「저스트 위빙 (Perfect Timing)」
//   상대 공격이 닿기 직전 마지막 0.30초 안에 위빙(회피)을 새로 넣으면 JUST! 저스트 위빙.
//   · v942 퍼펙트(예고 강공격 핫 창 0.25초)가 가져가는 입력은 그대로 v942 몫 — 이중 보상 없음
//   · 보상: 다음 카운터 1타 ×1.35(1회 소비) · 스태미나 +6 · 0.9초 카운터 창
//   · 연출: 70ms 슬로우 + 70ms 히트스톱 + 골드/시안 링·플래시 + JUST! 배지 + v951 timingDing 소리
//   · 새 저장 키 0 · 새 이미지 0 · 외부 주소 0 · 리포트에 「저스트 회피 N회」 한 줄(있을 때만)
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

/** 두 선수를 원하는 자리에 세우고 상대 선공을 묶는다. 난수 고정 · v965 상태도 초기화 */
const set = (p, me, op, style = 'in', m = {}) => p.evaluate(([me, op, style, m]) => {
  const R = V96.R; window.rnd = () => 0.5; R.v942 = R.v922 = R.v965 = null; R.t = 0; R.ev = []; R.me.x = me; R.op.x = op; R.me.guard = false; R.me.gAt = -9;
  R.me.cd = R.me.stunT = R.me.weaveT = R.me.counterUntil = R.op.stunT = R.op.guardT = R.op.streak = 0; R.op.windup = R.op.danger = R.me.punch = null; R.op.cd = R.op.dangerAt = 1e9; R.op.spd = 22; M.v922.opStam = 100;
  V931.chanceCd = Date.now() + 1e7; V96.slow = 0; V96.keys = {}; V96.duckOn = false; V96.inp = { axis: 0, weave: false }; V942.setStyle(style); V942.lastParry = V942.lastHit = null; V965.reset();
  Object.assign(M, { stamina: 100, oppHp: 90, myHp: 90, combo: 0, momentum: 30, hyper: 0, guardStreak: 0, hitStreak: 0, tactic: null, scout: null, parryBuf: 0, justWeave: 0 }, m);
}, [me, op, style, m]);

/** 상대 펀치 하나를 예약하고, 곧바로 위빙 입력(또는 유지)을 넣는다. 260ms 동안 연출·판정을 모은다 */
const swing = (p, o = {}) => p.evaluate(o => new Promise(ok => {
  const R = V96.R, stg = document.getElementById('stage'); window.rnd = () => 0.5;
  const at = o.at == null ? 0.25 : o.at;
  const w = { cmd: o.cmd || 'jab', at: R.w + at, fin: false, danger: false };
  if (o.tell) { w.tell = true; w.kind = o.cmd || 'jab'; w.at0 = R.w; w.dur = at; }
  V96.api.swing(w);
  const out = { stam0: M.stamina, hp0: M.myHp, oppHp0: M.oppHp, counter0: M.stats.counter, n0: M.justWeave || 0, slow: 0, hitstop: false, badge: false, badgeText: '', badgeRect: null, anim: '', overflow: 0, stamAt: null };
  if (o.hold) V96.keys.s = true; else V940.dodge();
  const t0 = performance.now();
  (function go() {
    if (V96.slow > out.slow) out.slow = V96.slow;
    if (stg && stg.classList.contains('hitstop')) out.hitstop = true;
    const b = document.querySelector('.v965-just');
    if (b && !out.badge) {
      out.badge = true; out.badgeText = b.innerText; out.stamAt = M.stamina; out.anim = getComputedStyle(b).animationName;
      const r = b.getBoundingClientRect(); out.badgeRect = [r.left, r.right, r.top, r.bottom];
      out.hudBottom = document.getElementById('v940hud') ? document.getElementById('v940hud').getBoundingClientRect().bottom : 0;
      out.overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    }
    if (performance.now() - t0 < (o.wait == null ? 260 : o.wait)) return requestAnimationFrame(go);
    if (o.hold) V96.keys.s = false;
    const R2 = V96.R;
    ok(Object.assign(out, { last: V965.last, st: V965.state(), stamina: M.stamina, myHp: M.myHp, oppHp: M.oppHp, counter: M.stats.counter, windup: !!R2.op.windup, open: R2.me.counterUntil - R2.w, bonus: !!(R2.v965 && R2.v965.bonus), lastParry: V942.lastParry, perfect: V942.perfectCount, sound: window.V951 && V951.last ? V951.last.name : null, hit: V965.lastHit }));
  })();
}), o);

/** 한 대 때리고 상대 체력 감소량을 잰다 */
async function hit(p, cmd) {
  const h = await p.evaluate(() => M.oppHp);
  await p.evaluate(c => V96.api.punch(c), cmd);
  await until(p, h => M.oppHp < h, h);
  return p.evaluate(h => ({ d: h - M.oppHp, hp: M.oppHp }), h);
}

/* ---------------------------------------------------------------------- 0. 정적 */
test('v9.65-0 정적: V965 는 V957 바로 뒤 ·</body> 앞 한 번 · embed 일치 · v957/v942 embed 도 통과 · 새 저장키/이미지/외부주소 0', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V957E -->\s*<!-- V965S -->[\s\S]*<!-- V965E -->\s*(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  assert.equal(s.split('<!-- V965S -->').length, 2); assert.equal(s.split('<!-- V965E -->').length, 2);
  execFileSync('python3', ['tools/v965-embed.py', '--check']);
  execFileSync('python3', ['tools/v957-embed.py', '--check']);
  execFileSync('python3', ['tools/v942-embed.py', '--check']);
  const b = s.slice(s.indexOf('<!-- V965S -->'), s.indexOf('<!-- V965E -->') + 15);
  assert.ok(Buffer.byteLength(b) <= 16 * 1024, 'V965 블록 용량 ' + Buffer.byteLength(b));
  assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image|url\(|\bS\.v965/);
  /* v965 는 V957 블록(도구 파일 포함)을 키우지 않는다 — 별도 레이어다 */
  const j965 = readFileSync('tools/v965.js', 'utf8'), c965 = readFileSync('tools/v965.css', 'utf8');
  assert.ok(j965.includes('V965') && j965.includes('justWeave') && j965.includes('timingDing'));
  assert.ok(c965.includes('.v965-just') && c965.includes('.v965-report'));
  assert.ok(!s.slice(0, s.indexOf('<!-- V965S -->')).includes('v965'), '메인 스크립트·앞선 레이어에는 v965 가 없다');
  assert.equal((s.match(/S\.v965\b/g) || []).length, 0, '새 저장 키 없음');
  assert.equal((s.match(/v965-embed\.py/g) || []).length, 1);
});

/* ---------------------------------------------------------------------- 1. 판정 창 + 연출 */
test('v9.65-1 판정: 창 안 위빙만 JUST! · 창 밖은 일반 회피 · v942 핫 창은 v942 그대로 · 연출/스태미나/390 레이아웃', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    const J = await p.evaluate(() => ({ win: V965.JUST.win, mult: V965.JUST.mult, stam: V965.JUST.stam, open: V965.JUST.open, slow: V965.JUST.slow, hitstop: V965.JUST.hitstop, pwin: V942.PARRY.win }));
    assert.ok(J.win >= 0.26 && J.win <= 0.32, '타이밍 창 260~320ms: ' + J.win);
    assert.equal(J.pwin, 0.25, 'v942 창은 그대로');
    assert.ok(J.slow >= 0.04 && J.slow <= 0.09 && J.hitstop >= 40 && J.hitstop <= 90, '슬로우/히트스톱 40~90ms');
    assert.ok(J.mult > 1 && J.mult <= 1.4, '보너스 배율 절제'); assert.equal(J.stam, 6);

    /* ── 창 안(잽 예고 없음, 마지막 0.25초) → JUST! ── */
    await set(p, 44, 56, 'in', { stamina: 40 });
    let r = await swing(p, { cmd: 'jab', at: J.win - 0.02 });
    assert.equal(r.last && r.last.ok, true, 'JUST 발동: ' + JSON.stringify(r.last));
    assert.equal(r.last.cmd, 'jab'); assert.ok(r.last.left <= J.win && r.last.left > 0, '창 안 ' + r.last.left);
    assert.equal(r.badge, true, 'JUST! 배지'); assert.match(r.badgeText, /JUST!/); assert.match(r.badgeText, /×1\.35/);
    assert.equal(r.windup, false, '상대 펀치는 소비돼 빗나간다');
    assert.equal(r.myHp, 90, '맞지 않는다'); assert.equal(r.counter, r.counter0, '아직 때린 게 없다');
    assert.equal(r.st.count, 1, '저스트 회피 1회'); assert.equal(r.st.bonus, true, '다음 1타 보너스 준비');
    assert.equal(r.last.open, J.open, '카운터 창 = JUST.open'); assert.ok(r.open > 0.2 && r.open < J.open, '창이 실제로 열려 있다 ' + r.open);
    assert.ok(r.stamAt - r.stam0 >= 5.95 && r.stamAt - r.stam0 <= 6.6, '스태미나 +6: ' + (r.stamAt - r.stam0));
    assert.ok(r.stamina <= 100, '스태미나 상한');
    assert.ok(r.slow > 0 || r.hitstop, '슬로우 또는 히트스톱'); assert.ok(r.slow >= 0.04, 'V96.slow ' + r.slow); assert.equal(r.hitstop, true, '히트스톱');
    assert.equal(r.sound, 'timingDing', 'v951 맑은 소리');
    assert.equal(r.perfect, 0, 'v942 퍼펙트는 건드리지 않는다');
    /* 390×844 배지 레이아웃 */
    assert.ok(r.overflow <= 0, '가로 넘침 0: ' + r.overflow);
    assert.ok(r.badgeRect[0] >= 0 && r.badgeRect[1] <= 390, '배지 화면 안: ' + JSON.stringify(r.badgeRect));
    assert.ok(r.badgeRect[2] >= r.hudBottom - 12 && r.badgeRect[3] <= 500, 'HUD 아래·무대 위: ' + JSON.stringify(r.badgeRect));

    /* ── 창 밖(0.33초 > 0.30초) → 일반 위빙(흘리기), JUST 아님 ── */
    await set(p, 44, 56);
    r = await swing(p, { cmd: 'jab', at: J.win + 0.03, hold: true, wait: 560 });
    assert.equal(r.last, null, 'JUST 아님'); assert.equal(r.badge, false, '배지 없음');
    assert.equal(r.st.count, 0); assert.equal(r.bonus, false);
    assert.equal(r.myHp, 90, '일반 위빙으로 흘렸다(84%)');
    assert.ok(r.st.log.normal >= 1, '일반 회피로 셈'); assert.equal(r.st.log.just, 0);

    /* ── 경계: 창 바로 안(0.28초)은 JUST, 바로 밖(0.33초)은 아님 ── */
    await set(p, 44, 56); r = await swing(p, { cmd: 'jab', at: J.win - 0.02 });
    assert.equal(r.last && r.last.ok, true, '0.28초 JUST');
    await set(p, 44, 56); r = await swing(p, { cmd: 'jab', at: J.win + 0.03, hold: true, wait: 560 });
    assert.equal(r.last, null, '0.33초 일반');

    /* ── 사거리 밖이면 JUST 아님(맞을 거리도 아니다) ── */
    await set(p, 20, 70);
    r = await swing(p, { cmd: 'jab', at: 0.2 });
    assert.equal(r.last, null, '사거리 밖 위빙은 JUST 아님');

    /* ── v942 핫 창(예고 훅, 0.2초)은 예전처럼 v942 COUNTER! 몫 ── */
    await set(p, 44, 56);
    await p.evaluate(() => V942.telegraph('hook'));
    await until(p, () => V942.state().tell && V942.state().tell.left < 0.2);
    await p.evaluate(() => V940.dodge());
    await until(p, () => V942.lastParry);
    const c = await p.evaluate(() => ({ ok: V942.lastParry.ok, how: V942.lastParry.how, n: V942.perfectCount, jw: M.justWeave || 0, last: V965.last, badge: !!document.querySelector('.v965-just'), vwin: V942.PARRY.win }));
    assert.equal(c.ok, true, 'v942 퍼펙트 그대로'); assert.equal(c.how, 'dodge'); assert.equal(c.jw, 0, 'JUST 중복 없음');
    assert.equal(c.last, null); assert.equal(c.badge, false); assert.equal(c.vwin, 0.25);
    await p.evaluate(() => { V96.api.release(); V96.keys = {}; V96.R.me.weaveT = 0; });
    assert.equal(await p.evaluate(() => ('v965' in S)), false, '저장 키 없음');
    assert.ok(!(await p.evaluate(() => JSON.stringify(S).includes('v965'))), '세이브에 v965 없음');
  });
});
/* ---------------------------------------------------------------------- 2. 보상: 카운터 1타 ×1.35 · 1회 소비 · 창 만료 */
test('v9.65-2 보상: JUST 다음 카운터 1타만 ×1.85×1.35 · 두 번째 타는 ×1.85만 · 창이 지나면 사라진다', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    const J = await p.evaluate(() => V965.JUST);
    /* 기준 타격 — 잽 · 훅 */
    await set(p, 44, 56); await p.waitForTimeout(60); const bj = await hit(p, 'jab');
    await set(p, 44, 56); await p.waitForTimeout(60); const bh = await hit(p, 'hook');
    assert.ok(bj.d > 0 && bh.d > 0);

    /* JUST → 첫 타(잽): 1.85 × 1.35 */
    await set(p, 44, 56);
    let r = await swing(p, { cmd: 'jab', at: 0.24 });
    assert.equal(r.last && r.last.ok, true);
    let h = await hit(p, 'jab');
    let s = await p.evaluate(() => ({ bonus: !!(V96.R.v965 && V96.R.v965.bonus), counter: M.stats.counter, perfect: M.perfect, hit: V965.lastHit, v942: V942.lastHit, open: V96.R.me.counterUntil - V96.R.w, combo: M.combo }));
    assert.ok(Math.abs(h.d / bj.d - 1.85 * J.mult) < 1e-9, `첫 카운터 ${h.d} / ${bj.d} = ${h.d / bj.d} (기대 ${1.85 * J.mult})`);
    assert.equal(s.bonus, false, '한 번 쓰면 소비'); assert.equal(s.counter, 1, '카운터로 셈');
    assert.equal(s.hit.mult, J.mult); assert.equal(s.v942.mult, 1, 'v942 퍼펙트 배율 아님');
    assert.ok(s.open > 0, '창은 아직 열려 있다');

    /* 같은 창 안 두 번째 타: 1.85 × 콤보 1.05 — JUST 보너스는 없다 */
    await until(p, () => V96.R.me.cd <= V96.R.w && !V96.R.me.punch);
    h = await hit(p, 'jab');
    s = await p.evaluate(() => ({ bonus: !!(V96.R.v965 && V96.R.v965.bonus), combo: M.combo, open: V96.R.me.counterUntil - V96.R.w, counter: M.stats.counter }));
    assert.ok(s.open > 0, '두 번째 타도 창 안: ' + s.open);
    assert.ok(Math.abs(h.d / bj.d - 1.85 * 1.05) < 1e-9, `두 번째 타 ${h.d / bj.d} (기대 ${1.85 * 1.05})`);
    assert.equal(s.bonus, false); assert.equal(s.counter, 2);

    /* 창이 지나면 보너스 소멸 — 그냥 맞힌다(콤보 0) */
    await set(p, 44, 56);
    r = await swing(p, { cmd: 'jab', at: 0.24 });
    assert.equal(r.last && r.last.ok, true);
    await p.waitForTimeout(950);
    s = await p.evaluate(() => ({ bonus: !!(V96.R.v965 && V96.R.v965.bonus), open: V96.R.me.counterUntil - V96.R.w, counterUntil: V96.R.me.counterUntil }));
    assert.equal(s.bonus, false, '창 만료 → 보너스 소멸'); assert.ok(s.open <= 0, '창 닫힘');
    h = await hit(p, 'hook');
    assert.ok(Math.abs(h.d / bh.d - 1) < 1e-9, `만료 뒤 일반 타 ${h.d / bh.d}`);

    /* 스태미나 +6 은 100 을 넘지 않는다 */
    await set(p, 44, 56, 'in', { stamina: 98 });
    r = await swing(p, { cmd: 'jab', at: 0.24 });
    assert.equal(r.last && r.last.ok, true);
    assert.ok(r.stamina <= 100 && r.stamina >= 99, '상한 100: ' + r.stamina);
  });
});

/* ---------------------------------------------------------------------- 3. 접근성: 움직임 줄이기에서도 판정·보상·배지는 남는다 */
test('v9.65-3 reduced motion: 슬로우·히트스톱·애니메이션은 끄고 JUST 판정·보상·배지는 그대로', { timeout: 120000 }, async () => {
  await withMatch(async p => {
    await set(p, 44, 56);
    const r = await swing(p, { cmd: 'jab', at: 0.24 });
    assert.equal(r.last && r.last.ok, true, 'JUST 판정 유지');
    assert.equal(r.st.count, 1); assert.equal(r.st.bonus, true); assert.equal(r.badge, true);
    assert.equal(r.slow, 0, '슬로우 없음'); assert.equal(r.hitstop, false, '히트스톱 없음');
    assert.equal(r.anim, 'none', '배지 애니메이션 없음: ' + r.anim);
    const h = await hit(p, 'jab');
    assert.equal(await p.evaluate(() => M.stats.counter), 1, '카운터 보상 유지');
    assert.ok(h.d > 0);
  }, { reducedMotion: 'reduce' });
});

/* ---------------------------------------------------------------------- 4. 리포트 「저스트 회피 N회」 */
test('v9.65-4 리포트: JUST 가 있을 때만 한 줄 · tg-summary 아래 · 390/320/430 한 줄 유지 · 없으면 안 뜬다', async t => {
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
    const host = document.querySelector('.arena-inner'), el = document.querySelector('[data-v965-report]');
    const sum = host.querySelector('.tg-summary');
    if (!el) return { has: false, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
    const r = el.getBoundingClientRect(), sr = sum.getBoundingClientRect();
    return { has: true, n: el.getAttribute('data-v965-report'), text: el.innerText, afterSummary: sr.bottom - 0.5 <= r.top && sr.top < r.top, oneLine: r.height < 44, och: el.scrollHeight - el.clientHeight,
      sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, left: r.left, right: r.right, top: r.top, bottom: r.bottom, dup: document.querySelectorAll('[data-v965-report]').length,
      cta: !!host.querySelector('button.cta'), prize: !!host.querySelector('#prize') };
  });

  /* 저스트 회피 3회 */
  await mk({ justWeave: 3 }); await p.waitForTimeout(80);
  let r = await read();
  assert.equal(r.has, true, '리포트 줄 표시'); assert.equal(r.n, '3'); assert.match(r.text, /저스트 회피\s*3\s*회/);
  assert.ok(r.afterSummary, 'tg-summary 아래'); assert.ok(r.oneLine && r.och <= 0, '한 줄');
  assert.equal(r.dup, 1, '한 줄만'); assert.ok(r.cta && r.prize, '기존 버튼·보상 그대로');
  assert.equal(r.sw, r.cw, '가로 넘침 0'); assert.ok(r.left >= 0 && r.right <= 390, '화면 안: ' + JSON.stringify([r.left, r.right]));
  assert.ok(r.top >= 0 && r.bottom <= 844, '첫 화면 안: ' + JSON.stringify([r.top, r.bottom]));

  /* 두 자리 수 */
  await mk({ justWeave: 12 }); await p.waitForTimeout(60);
  r = await read(); assert.match(r.text, /저스트 회피\s*12\s*회/); assert.equal(r.sw, r.cw); assert.ok(r.right <= 390);

  /* 작은 폭 320 · 넓은 폭 430 */
  await mk({ justWeave: 3 });
  for (const w of [320, 430]) {
    await p.setViewportSize({ width: w, height: 844 }); await p.waitForTimeout(120);
    const x = await read();
    assert.ok(x.sw <= x.cw, w + 'px 넘침 0: ' + x.sw + '/' + x.cw);
    assert.ok(x.left >= 0 && x.right <= w, w + 'px 화면 안: ' + JSON.stringify([x.left, x.right]));
    assert.ok(x.oneLine, w + 'px 한 줄');
  }
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(80);

  /* 0회 · 값 없음 → 조용히 안 뜬다 (v963 리포트 목과도 호환) */
  await mk({ justWeave: 0 }); r = await read(); assert.equal(r.has, false, '0회면 없음'); assert.equal(r.sw, r.cw);
  await mk({}); r = await read(); assert.equal(r.has, false, '값 없으면 없음');
  const unit = await p.evaluate(() => ({ z: V965.reportHTML({ justWeave: 0 }), u: V965.reportHTML({}), h: V965.reportHTML({ justWeave: 2 }) }));
  assert.equal(unit.z, ''); assert.equal(unit.u, ''); assert.match(unit.h, /data-v965-report="2"/); assert.match(unit.h, /2회/);
  assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일');
});

/* ---------------------------------------------------------------------- 5. 실제 시합 흐름 → 리포트 */
test('v9.65-5 실제 시합: JUST 2회 뒤 경기 종료 → 리포트 「저스트 회피 2회」 · 저장소에 v965 흔적 0', { timeout: 120000 }, async t => {
  const g = await boot(t), p = g.page;
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } V926.startLive(1); });
  await p.waitForFunction(() => !!(window.V96 && V96.live), null, { timeout: 8000 });
  for (let i = 0; i < 2; i++) {
    const ok = await p.evaluate(() => new Promise(res => {
      const R = V96.R; window.rnd = () => 0.5; V931.chanceCd = Date.now() + 1e7;
      R.me.x = 44; R.op.x = 56; R.op.cd = R.op.dangerAt = 1e9; R.op.windup = null; R.op.stunT = 0; R.op.guardT = 0; R.me.stunT = 0; R.me.punch = null; R.me.cd = 0; R.me.counterUntil = 0; R.me.weaveT = 0; V96.slow = 0;
      V96.api.swing({ cmd: 'jab', at: R.w + 0.24, fin: false, danger: false });
      V940.dodge();
      const t0 = performance.now();
      (function go() {
        if (performance.now() - t0 > 400) { V96.keys.s = false; return res({ n: M.justWeave || 0 }); }
        requestAnimationFrame(go);
      })();
    }));
    assert.ok(ok.n >= i + 1, 'JUST 누적 ' + JSON.stringify(ok));
    await p.waitForTimeout(350);
  }
  const n = await p.evaluate(() => M.justWeave);
  assert.equal(n, 2, 'JUST 2회');
  /* 경기 종료(KO 패배) → 리포트 */
  const end = await p.evaluate(() => {
    window.rnd = () => 0.99; M.myHp = 0.5; M.oppHp = 14; UI.skipRound();
    return { fin: M.finished, result: M.result, method: M.method, n: M.justWeave };
  });
  assert.equal(end.fin, true, '경기 종료'); assert.equal(end.n, 2);
  await p.waitForTimeout(250);
  await p.evaluate(() => UI.finishMatch());
  await p.waitForTimeout(600);
  const r = await p.evaluate(() => {
    const el = document.querySelector('[data-v965-report]');
    return { has: !!el, n: el && el.getAttribute('data-v965-report'), text: el ? el.innerText : '', sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
      saveHas: JSON.stringify(S).includes('justWeave') || JSON.stringify(S).includes('v965'), skey: 'v965' in S, ls: Object.keys(localStorage).filter(k => /v965|justWeave/i.test(k)), last: S.fights[S.fights.length - 1] };
  });
  assert.equal(r.has, true, '실제 리포트에 줄'); assert.equal(r.n, '2'); assert.match(r.text, /저스트 회피\s*2\s*회/);
  assert.equal(r.sw, r.cw, '가로 넘침 0');
  assert.equal(r.saveHas, false, '세이브에 v965·justWeave 없음'); assert.equal(r.skey, false); assert.deepEqual(r.ls, [], 'localStorage 새 키 0');
  assert.equal(r.last.result, '패', '전적 기록은 그대로');
  await p.evaluate(() => { try { UI.afterReport(false); } catch (e) { } });
  await p.waitForTimeout(400);
  assert.deepEqual(g.errors, [], '콘솔 에러'); assert.deepEqual(g.bad, [], '빠진 파일');
});
