// v9.42 — 시합 AI 풋워크 · 넉백과 코너 · 강공격 예고 · 퍼펙트 카운터(정확히 1.8배)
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
/** 두 선수를 원하는 자리에 세우고 상대의 선공을 묶는다. 난수도 고정해 값이 흔들리지 않게 한다 */
const set = (p, me, op, style = 'in', m = {}) => p.evaluate(([me, op, style, m]) => {
  const R = V96.R; window.rnd = () => 0.5; R.v942 = R.v922 = null; R.t = 0; R.ev = []; R.me.x = me; R.op.x = op; R.me.guard = false; R.me.gAt = -9;
  R.me.cd = R.me.stunT = R.me.weaveT = R.me.counterUntil = R.op.stunT = R.op.guardT = R.op.streak = 0; R.op.windup = R.op.danger = R.me.punch = null; R.op.cd = R.op.dangerAt = 1e9; R.op.spd = 22; M.v922.opStam = 100;
  V931.chanceCd = Date.now() + 1e7; V96.slow = 0; V96.keys = {}; V942.setStyle(style); V942.lastParry = V942.lastHit = null;
  Object.assign(M, { stamina: 100, oppHp: 90, myHp: 90, combo: 0, momentum: 30, hyper: 0, guardStreak: 0, hitStreak: 0, tactic: null, scout: null }, m);
}, [me, op, style, m]);
/** cond 가 참이 될 때까지 프레임마다 x 를 모은다 */
const track = (p, ms, hold) => p.evaluate(([ms, hold]) => new Promise(ok => { const a = [], t = performance.now(); (function go() { const R = V96.R; if (hold != null) { R.me.x = hold; } a.push([R.op.x, R.me.x, R.op.stunT > R.w]); performance.now() - t > ms ? ok(a) : requestAnimationFrame(go); })(); }), [ms, hold]);
const until = (p, f, a) => p.waitForFunction(f, a, { polling: 'raf' });

test('v9.42-1 블록: V941 바로 뒤 한 번 · embed 멱등 · 80KB 이하 · 외부 주소/캔버스/새 저장 키 없음', () => {
  const s = readFileSync('index.html', 'utf8');
  assert.match(s, /<!-- V941E -->\s*<!-- V942S -->/); assert.match(s, /<!-- V942E -->\s*(?:<!-- V943S -->[\s\S]*<!-- V943E -->\s*)?(?:<!-- V944S -->[\s\S]*<!-- V944E -->\s*)?(?:<!-- V945S -->[\s\S]*<!-- V945E -->\s*)?(?:<!-- V947S -->[\s\S]*<!-- V947E -->\s*)?(?:<!-- V946S -->[\s\S]*<!-- V946E -->\s*)?(?:<!-- V948S -->[\s\S]*<!-- V948E -->\s*)?(?:<!-- V949S -->[\s\S]*<!-- V949E -->\s*)?(?:<!-- V950S -->[\s\S]*<!-- V950E -->\s*)?(?:<!-- V951S -->[\s\S]*<!-- V951E -->\s*)?(?:<!-- V952S -->[\s\S]*<!-- V952E -->\s*)?(?:<!-- V953S -->[\s\S]*<!-- V953E -->\s*)?(?:<!-- V954S -->[\s\S]*<!-- V954E -->\s*)?(?:<!-- V955S -->[\s\S]*<!-- V955E -->\s*)?(?:<!-- V956S -->[\s\S]*<!-- V956E -->\s*)?(?:<!-- V957S -->[\s\S]*<!-- V957E -->\s*)?(?:<!-- V965S -->[\s\S]*<!-- V965E -->\s*)?(?:<!-- V966S -->[\s\S]*<!-- V966E -->\s*)?(?:<!-- V967S -->[\s\S]*<!-- V967E -->\s*)?(?:<!-- V969S -->[\s\S]*<!-- V969E -->\s*)?<\/body>/);
  assert.equal(s.split('<!-- V942S -->').length, 2); assert.equal(s.split('<!-- V942E -->').length, 2);
  execFileSync('python3', ['tools/v942-embed.py', '--check']);
  const b = s.slice(s.indexOf('<!-- V942S -->'), s.indexOf('<!-- V942E -->') + 15);
  assert.ok(Buffer.byteLength(b) <= 80 * 1024, '용량 ' + Buffer.byteLength(b));
  assert.doesNotMatch(b, /https?:|localStorage|sessionStorage|fetch\(|<canvas|createElement\(.canvas|data:image|url\(|\bS\.v942/);
});

test('v9.42-2 풋워크: 인파이터는 따라붙고, 아웃복서는 파고들면 빠졌다가 다시 온다 · 50~92 를 넘지 않는다', async () => {
  await withMatch(async p => {
    await set(p, 40, 76, 'in');
    let a = await track(p, 1400, 40); const gap = a.at(-1)[0] - 40;
    assert.ok(gap <= 18, '인파이터가 붙는다 ' + gap); assert.ok((await p.evaluate(() => V942.state().want)) <= 16);
    /* 내가 물러나면 다시 붙는다 */
    a = await track(p, 700, 30); assert.ok(a.at(-1)[0] < 40 + gap - 3 && a.at(-1)[0] >= 30 + 12, '뒤로 빠져도 따라온다 ' + a.at(-1)[0]);
    /* 아웃복서: 붙으면 뒤로 */
    await set(p, 46, 60, 'out'); a = await track(p, 260, 46); assert.ok(a.at(-1)[0] > 62.5, '파고들면 뺀다 ' + a.at(-1)[0]);
    assert.equal(await p.evaluate(() => V942.state().dir), 1); assert.ok(await p.evaluate(() => M.v922.opStam < 99), '물러나면 숨이 찬다');
    assert.equal((await p.evaluate(() => V96.hk.hint())).t, '상대가 거리를 뺀다 — 쫓아가라');
    /* 후퇴가 전진보다 빠르다 */
    assert.ok(await p.evaluate(() => V942.FOOT.retreat > 1.12));
    /* 지치면 못 빠진다 */
    await set(p, 46, 60, 'out'); await p.evaluate(() => { M.v922.opStam = 5; }); a = await track(p, 250, 46); assert.ok(a.at(-1)[0] < 61, '지치면 발이 멈춘다 ' + a.at(-1)[0]);
    /* 멀어지면 다시 들어온다 */
    await set(p, 40, 88, 'out'); a = await track(p, 600, 40); assert.ok(a.at(-1)[0] < 82, '멀면 다시 온다');
    /* 밀어붙여도 링 안 */
    await set(p, 70, 90, 'out'); a = a.concat(await track(p, 900, 78)); assert.ok(a.every(r => r[0] >= 50 && r[0] <= 92), '50~92'); assert.equal(Math.max(...a.map(r => r[0])), 92);
    /* 난수와 데이터로 고르는 성향도 셋 중 하나이고 시합 동안 그대로다 */
    const s = await p.evaluate(() => { const o = [], pick = (pow, spd, pool) => { M.opp.pow = M.opp.def = pow; M.opp.spd = M.opp.tec = spd; M.pat = { id: 't', pool }; V942.setStyle(''); o.push(V942.state().style, V942.state().style); }; pick(60, 25, ['hook', 'upper']); pick(25, 60, ['feint', 'straight']); pick(40, 40, ['feint', 'hook']); return o; });
    assert.deepEqual(s, ['in', 'in', 'out', 'out', 'bal', 'bal']);
    /* 물러난 상대를 쫓아갈 수 있다 */
    await set(p, 47, 90, 'out'); await p.evaluate(() => { V96.R.op.stunT = 1e9; V96.keys.d = true; }); a = await track(p, 900); await p.evaluate(() => { V96.keys = {}; }); assert.ok(a.at(-1)[1] > 60, '48 너머로도 쫓아간다 ' + a.at(-1)[1]);
  });
});

test('v9.42-3 넉백 · 코너: 때리면 밀리고, 끝에 몰리면 CORNER · 로프 · 압박 보너스 · 그로기, 내가 몰리면 경고', async () => {
  await withMatch(async p => {
    const push = {};
    for (const [k, want, guard] of [['jab', 0.4], ['hook', 2], ['upper', 3.5], ['hook', 0.6, 1]]) {
      await set(p, 44, 56); await p.evaluate(g => { const R = V96.R; R.op.stunT = R.w + 9; if (g) R.op.guardT = R.w + 9; }, guard);
      const x0 = await p.evaluate(k => { V96.api.punch(k); return V96.R.op.x; }, k);
      await until(p, () => V942.lastHit && !V942.state().knock); push[k + (guard ? '-막힘' : '')] = await p.evaluate(x => V96.R.op.x - x, x0);
      assert.ok(Math.abs(push[k + (guard ? '-막힘' : '')] - want) < 0.02, k + ' ' + JSON.stringify(push));
    }
    await set(p, 44, 58, 'in', { hyper: 100 }); let x0 = await p.evaluate(() => { V96.R.op.stunT = V96.R.w + 9; const x = V96.R.op.x; UI.v96Special(); return x; });
    await until(p, () => V942.lastHit && !V942.state().knock); x0 = await p.evaluate(x => V96.R.op.x - x, x0); assert.ok(Math.abs(x0 - 6) < 0.02 || V922FIN(x0), '필살기 ' + x0);
    /* 코너 */
    await set(p, 67, 83); await p.evaluate(() => { V96.R.op.stunT = V96.R.w + 0.3; V96.api.punch('hook'); }); await until(p, () => V942.state().cornerOp);
    let c = await p.evaluate(() => { const b = document.querySelector('[data-v942-corner=op]'); return { t: b?.innerText.trim(), o: +getComputedStyle(b).opacity, cr: document.querySelector('#stage').classList.contains('v942-cr'), an: getComputedStyle(document.querySelector('.v942-rope.r')).animationName, box: (r => [r.left, r.right])(b.getBoundingClientRect()) }; });
    assert.equal(c.t, 'CORNER!'); assert.equal(c.o, 1); assert.ok(c.cr); assert.equal(c.an, 'v942rope'); assert.ok(c.box[0] >= 0 && c.box[1] <= 390, '화면 안 ' + c.box);
    await p.waitForTimeout(100);
    /* 압박 보너스: 같은 조건에서 가운데보다 정확히 1.15 배 */
    const hit = async (me, op) => { await set(p, me, op); await p.evaluate(() => { V96.R.op.stunT = V96.R.w + 9; }); await p.waitForTimeout(60); await p.evaluate(() => V96.api.punch('hook')); await until(p, () => V942.lastHit); return p.evaluate(() => 90 - M.oppHp); };
    const mid = await hit(48, 62), cor = await hit(72, 86); assert.ok(Math.abs(cor / mid - 1.15) < 1e-9, `코너 ${cor} / 가운데 ${mid}`);
    /* 체력이 반 아래면 0.6초 뒤 그로기 */
    await set(p, 74, 86, 'in', { oppHp: 40 }); await p.evaluate(() => { V942.log.groggy = 0; }); const tw = await p.evaluate(() => new Promise(ok => { const R = V96.R, w0 = R.w; R.op.guardT = w0 + 9; (function go() { if (V942.log.groggy) return ok({ t: R.w - w0, open: R.op.guardT === 0, stun: R.op.stunT - R.w }); if (R.w - w0 > 3) return ok(null); requestAnimationFrame(go); })(); }));
    assert.ok(tw && tw.t >= 0.6 && tw.t < 0.8 && tw.open && tw.stun > 0.4 && tw.stun <= 0.5 + 1e-9, '그로기 ' + JSON.stringify(tw)); await until(p, () => document.querySelector('[data-v942-corner=groggy]')?.innerText.trim() === '그로기!');
    /* 체력이 넉넉하고 연타도 없으면 그로기 대신 스스로 밀고 나온다 */
    await set(p, 74, 86, 'in', { oppHp: 90 }); await until(p, () => V942.state().cornerOp); await until(p, () => !V942.state().cornerOp && !document.querySelector('#stage').classList.contains('v942-cr')); assert.ok(await p.evaluate(() => V96.R.op.x < 84));
    /* 내가 왼쪽 코너 */
    await set(p, 16, 60); await until(p, () => V942.state().cornerMe && document.querySelector('[data-v942-corner=me]'));
    c = await p.evaluate(() => ({ t: document.querySelector('[data-v942-corner=me]').innerText.trim(), cl: document.querySelector('#stage').classList.contains('v942-cl'), h: V96.hk.hint().t }));
    assert.equal(c.t, '위험! 코너'); assert.ok(c.cl); assert.match(c.h, /코너/);
    const hurt = async me => { await set(p, me, me + 14); await p.waitForTimeout(80); await p.evaluate(() => { V942.telegraph('hook'); }); await until(p, () => M.myHp < 90); return p.evaluate(() => 90 - M.myHp); };
    const a = await hurt(38), b = await hurt(16); assert.ok(Math.abs(b / a - 1.1) < 1e-9, `코너에서 맞으면 +10% ${b} / ${a}`);
  });
});
/** FINISH 스킬(3연타)이 켜져 있어도 마지막 한 방은 같은 넉백이다 */
const V922FIN = x => x > 5.9 && x < 9;

test('v9.42-4 예고: 강공격은 0.45~0.65초 앞서 ! · 고리 · 빛 · 당김이 뜨고, 잽에는 없다', async () => {
  await withMatch(async p => {
    for (const [k, cmd] of [['hook', 'hook'], ['upper', 'upper'], ['straight', 'jab']]) {
      await set(p, 42, 54.5); const w = await p.evaluate(k => { const w = V942.telegraph(k); return { cmd: w.cmd, tell: w.tell, dur: w.at - w.at0, same: V96.R.op.windup === w }; }, k);
      assert.equal(w.cmd, cmd); assert.ok(w.tell && w.same); assert.ok(w.dur >= 0.45 && w.dur <= 0.65, '길이 ' + w.dur);
      await until(p, k => V942.state().tell && document.querySelector(`[data-v942-tell=${k}]`) && document.querySelector('#fopp .v940-rig').dataset.act === 'wind', k);
      const s = await p.evaluate(() => { const m = document.querySelector('.v942-mark'), b = m.getBoundingClientRect(), au = document.querySelector('.v942-aura'), rig = document.querySelector('#fopp .v940-rig .bd'); return { t: m.querySelector('b').textContent, p: +m.style.getPropertyValue('--p'), op: +getComputedStyle(m).opacity, au: +getComputedStyle(au).opacity, wind: document.querySelector('#fopp').classList.contains('v942-wind'), an: getComputedStyle(rig).animationName, box: [b.left, b.right, b.top], hud: document.querySelector('#v940hud').getBoundingClientRect().bottom, head: document.querySelector('#fopp').getBoundingClientRect(), warn: getComputedStyle(document.querySelector('.v96-warn')).visibility, x: V96.R.op.x }; });
      assert.equal(s.t, '!'); assert.equal(s.op, 1); assert.ok(s.au >= 0.5); assert.ok(s.wind); assert.match(s.an, /^v942wind/); assert.equal(s.warn, 'hidden');
      assert.ok(s.box[0] >= 0 && s.box[1] <= 390 && s.box[2] > s.hud, 'HUD 아래, 화면 안 ' + JSON.stringify(s.box)); assert.ok(s.p < 100);
      await until(p, () => document.querySelector('.v942-mark.hot')); assert.ok(await p.evaluate(() => { const t = V942.state().tell; return !t || t.left <= 0.25; }));
      assert.ok(await p.evaluate(x => Math.abs(V96.R.op.x - x) < 2.5, s.x), '예고 중엔 거의 멈춘다');
      await until(p, () => !V96.R.op.windup); await until(p, () => !document.querySelector('[data-v942-tell]') && !document.querySelector('.v942-wind'));
    }
    /* 상대 AI 가 스스로 낸 펀치: 잽은 예전 길이 · 훅은 예고 (실제 패턴표는 영어 이름이다) */
    const ai = pool => p.evaluate(pool => new Promise(ok => { const R = V96.R; M.pat = { id: 't', pool }; (function go() { if (R.op.windup) { const w = R.op.windup, at = R.w; R.op.cd = 1e9; return ok({ cmd: w.cmd, tell: !!w.tell, left: w.at - at }); } R.op.aggr = 1; R.op.cd = 0; requestAnimationFrame(go); })(); }), pool);
    await set(p, 42, 55); let w = await ai(['feint']); assert.deepEqual([w.cmd, w.tell], ['jab', false]); assert.ok(w.left <= 0.38);
    await until(p, () => !V96.R.op.windup); await set(p, 42, 55); w = await ai(['body']); assert.deepEqual([w.cmd, w.tell], ['hook', true]); assert.ok(w.left > 0.4 && w.left <= 0.65);
    /* DANGER 콤보는 마지막 한 방에만 */
    await set(p, 42, 55, 'in', { myHp: 100 });
    const d = await p.evaluate(() => new Promise(ok => { const R = V96.R, seen = []; let last = null; R.op.dangerAt = 0; (function go() { const w = R.op.windup; if (w && w !== last) { last = w; seen.push([!!w.fin, !!w.tell]); } if (seen.length && !R.op.danger) { return ok(seen); } R.op.cd = 1e9; requestAnimationFrame(go); })(); }));
    assert.ok(d.length >= 2); assert.ok(d.every(([fin, tell]) => fin === tell), JSON.stringify(d)); assert.ok(d.at(-1)[0]);
  });
});

test('v9.42-5 퍼펙트 카운터: 창 안의 가드 · 회피만 성립하고, 반격은 정확히 1.8배 · 창 밖은 예전 그대로', async () => {
  await withMatch(async p => {
    const tellAt = async left => { await p.evaluate(() => V942.telegraph('hook')); await until(p, l => V942.state().tell?.left < l, left); };
    const dmg = async kind => { const h = await p.evaluate(() => M.oppHp); await p.evaluate(k => V96.api.punch(k), kind); await until(p, h => M.oppHp < h, h); return p.evaluate(h => ({ d: h - M.oppHp, hit: V942.lastHit }), h); };
    const base = {};
    for (const k of ['jab', 'hook', 'upper']) { await set(p, 44, 56); await p.waitForTimeout(50); const r = await dmg(k); assert.equal(r.hit.mult, 1); base[k] = r.d; await p.waitForTimeout(650); }
    for (const [k, how] of [['jab', 'guard'], ['hook', 'dodge'], ['upper', 'guard']]) {
      await set(p, 44, 56); const n = await p.evaluate(() => ({ n: V942.perfectCount, jg: M.jg || 0, c: M.stats.counter }));
      await tellAt(0.2); await p.evaluate(h => { h === 'guard' ? V96.api.guard() : V940.dodge(); }, how);
      await until(p, () => V942.lastParry?.ok);
      const s = await p.evaluate(() => ({ how: V942.lastParry.how, n: V942.perfectCount, open: V96.R.me.counterUntil - V96.R.w, st: V96.R.op.stunT - V96.R.w, w: V96.R.op.windup, hp: M.myHp, b: document.querySelector('[data-v942-counter]')?.innerText, box: document.querySelector('.v942-counter').getBoundingClientRect().top - document.querySelector('#v940hud').getBoundingClientRect().bottom }));
      assert.equal(s.how, how); assert.equal(s.n, n.n + 1); assert.ok(s.open > 0.9 && s.open <= 1.1 + 1e-9, '창 ' + s.open); assert.ok(s.st > 0.4 && s.st <= 0.7 + 1e-9, '스턴 ' + s.st); assert.equal(s.w, null); assert.equal(s.hp, 90); assert.match(s.b, /COUNTER!/); assert.ok(s.box > -12);
      await p.evaluate(() => { V96.api.release(); V96.keys = {}; V96.R.me.weaveT = 0; });
      const r = await dmg(k); assert.equal(r.hit.mult, 1.8);
      assert.ok(Math.abs(r.d / base[k] - 1.8) < 1e-9, `${k}: ${r.d} / ${base[k]} = ${r.d / base[k]}`);
      assert.equal(await p.evaluate(() => M.stats.counter), n.c + 1); assert.match(await p.innerText('.v942-counter'), /×1\.8/);
      await p.waitForTimeout(650);
    }
    /* 키보드 · 실제 가드 버튼(톡)도 된다 */
    await set(p, 44, 56); await tellAt(0.2); await p.keyboard.press('Space'); await until(p, () => V942.lastParry?.ok);
    await set(p, 44, 56); await tellAt(0.2); await p.locator('.v96-c.guard').dispatchEvent('pointerdown'); await until(p, () => V942.lastParry?.ok); await p.locator('.v96-c.guard').dispatchEvent('pointerup'); await p.evaluate(() => V96.api.release());
    /* 너무 일찍 올려 계속 들고 있으면 예전 가드(0.18배) */
    await set(p, 44, 56); await p.waitForTimeout(50); await tellAt(0.45); await p.evaluate(() => V96.api.guard()); await until(p, () => M.myHp < 90); const blk = await p.evaluate(() => ({ d: 90 - M.myHp, ok: V942.lastParry.ok, c: V96.R.me.counterUntil })); await p.evaluate(() => V96.api.release());
    assert.equal(blk.ok, false); assert.equal(blk.c, 0);
    /* 아무것도 안 하면 맞는다 — 막은 것은 맨몸의 0.18배 */
    await set(p, 44, 56); await p.evaluate(() => V942.telegraph('hook')); await until(p, () => M.myHp < 90); const full = await p.evaluate(() => 90 - M.myHp);
    assert.ok(Math.abs(blk.d / (full / (0.92 + 0.5 * 0.2)) - 0.18) < 1e-9, `막음 ${blk.d} 맨몸 ${full}`);
    /* 잽에는 예전 JUST GUARD 가 그대로 */
    await set(p, 44, 56); const jg = await p.evaluate(() => { const n = M.jg || 0, R = V96.R; V96.api.swing({ cmd: 'jab', at: R.w + 0.15, fin: false, danger: false }); V96.api.guard(); return n; }); await until(p, n => (M.jg || 0) > n, jg);
    assert.equal(await p.evaluate(() => V942.lastParry), null); await p.evaluate(() => V96.api.release());
    /* 일반 카운터 창은 원래 1.85배 (직접 연 창) */
    await p.waitForTimeout(400); await set(p, 44, 56); await p.evaluate(() => { V96.R.me.counterUntil = V96.R.w + 5; }); const old = await dmg('hook'); assert.ok(Math.abs(old.d / base.hook - 1.85) < 1e-9, '예전 카운터 ' + old.d / base.hook);
  });
});

test('v9.42-6 회귀: 시합 화면 · 착용 글러브 색은 그대로, 세이브에 새 값이 없다 · 움직임 줄이기에서도 신호와 판정은 남는다', async () => {
  await withMatch(async p => {
    await p.waitForSelector('#fme .v941-gl', { state: 'attached' });
    const s = await p.evaluate(() => ({ hud: !!document.querySelector('#v940hud'), bg: getComputedStyle(document.querySelector('.arena')).backgroundImage, pose: V940.pose(), cv: document.querySelectorAll('#stage canvas').length, sv: 'v942' in S, sw: document.documentElement.scrollWidth }));
    assert.ok(s.hud); assert.match(s.bg, /arena-bg-v940/); assert.equal(s.pose.me.length, 3); assert.ok(s.cv <= 3); assert.equal(s.sv, false); assert.ok(s.sw <= 390);
    await set(p, 44, 56); await p.evaluate(() => V942.telegraph('upper')); await until(p, () => document.querySelector('[data-v942-tell=upper].hot'));
    assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.v942-aura')).animationName), 'none');
    await p.evaluate(() => V96.api.guard()); await until(p, () => V942.lastParry?.ok); assert.equal(await p.evaluate(() => V96.slow), 0); assert.ok(await p.$('[data-v942-counter]')); assert.equal(await p.$('#stage.hitstop'), null);
    await p.evaluate(() => V96.api.release());
  }, { reducedMotion: 'reduce', before: p => p.evaluate(() => { S.gear.robe = 'robe0'; S.gear.glove = 'glove1'; }) });
});

test('v9.42-7 AUTO: 알아서 싸워도 예고 · 넉백 · 카운터가 살아 있고 정상 종료된다', async () => {
  await withMatch(async p => {
    /* 끝까지 볼 수 있게 상대 체력을 잠시 채워 준다 */
    await p.evaluate(() => { M.pat = { id: 't', pool: ['hook', 'upper', 'straight'] }; V96.R.op.dangerAt = 3; V942.setStyle('in'); window.__k = setInterval(() => { if (!M.finished) { M.oppHp = Math.max(M.oppHp, 60); M.myHp = Math.max(M.myHp, 60); } }, 60); window.__see = new Set(); (function go() { document.querySelectorAll('[data-v942-tell],[data-v942-counter],#fopp.v942-kb').forEach(e => __see.add(e.id || e.className.split(' ')[0])); window.requestAnimationFrame(go); })(); });
    await p.waitForFunction(() => __see.size === 3, null, { timeout: 38000 });
    const s = await p.evaluate(() => ({ ...V942.log, seen: [...__see] })); assert.ok(s.tell >= 1 && s.knock >= 3 && s.parry >= 1, JSON.stringify(s));
    await p.evaluate(() => { clearInterval(__k); M.oppHp = 4; }); await p.waitForFunction(() => M.finished, null, { timeout: 30000 });
    await p.waitForFunction(() => !document.querySelector('[data-v942-tell],.v942-telling,.v942-cr')); assert.equal(await p.evaluate(() => M.method), 'KO');
    await p.waitForFunction(() => [...document.querySelectorAll('.arena .big-btn')].some(b => /finishMatch/.test(b.getAttribute('onclick')))); const n = await p.evaluate(() => S.wins + S.losses);
    await p.evaluate(() => UI.finishMatch()); await p.waitForFunction(n => S.wins + S.losses === n + 1, n);
  }, { auto: true });
});
