/* v9.42 — 시합 AI 풋워크 · 넉백과 코너 · 강공격 예고 · 퍼펙트 카운터
   엔진(V96)이 부르는 V96.hk 하나로만 끼어든다. 판정 · 저장 · 기록 흐름은 원본 그대로이고 저장값은 쓰지 않는다. */
(function () {
  'use strict';
  if (window.__v942 || !window.V96 || !window.V922 || !window.V940) return;
  window.__v942 = true;

  /* 밸런스 수치는 전부 여기 */
  var FOOT = {
    lo: 50, hi: 92, gap: 12, meHi: 80,             /* 상대가 움직이는 범위. 내가 38 밑으로 물러나면 코앞까지만 더 따라온다 */
    want: { in: [12, 16], out: [26, 34], bal: [17, 23], back: [26, 29] },
    retreat: 1.25, tell: 0.16,                     /* 후퇴는 전진보다 빠르다 · 예고 중엔 거의 멈춘다 */
    cost: { fwd: 4, back: 13 }, tired: 18, fresh: 42, rest: [0.1, 0.25]
  };
  var RING = { push: { jab: 0.4, hook: 2, upper: 3.5, mega: 6 }, guard: 0.3, dur: 0.28, R: 84, L: 18, bonus: 1.15, danger: 1.1, trap: 0.6, stun: 0.5, hp: 50, combo: 3, cd: 7 };
  var TELL = { min: 0.48, max: 0.62, step: 0.02, straight: 0.35, far: 0.55, straightMul: 1.35 };
  var PARRY = { win: 0.25, open: 1.1, mult: 1.8, stun: 0.6, auto: 0.45 };
  var V = window.V942 = { ver: '9.42.0', FOOT: FOOT, RING: RING, TELL: TELL, PARRY: PARRY, perfectCount: 0, lastParry: null, lastHit: null, lastTell: null, log: { tell: 0, knock: 0, corner: 0, groggy: 0, parry: 0 } };
  var REACH = { jab: 24, hook: 18, upper: 13 }, KO = { jab: '잽', straight: '스트레이트', hook: '훅', upper: '어퍼' };

  function $(s, r) { return (r || document).querySelector(s); }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd() { return window.rnd ? window.rnd() : Math.random(); }
  function mix(a) { return a[0] + (a[1] - a[0]) * rnd(); }
  function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function safe(fn, dflt) {
    return function () { try { return fn.apply(null, arguments); } catch (e) { if (window.console) console.warn('[v942]', e); return typeof dflt === 'function' ? dflt.apply(null, arguments) : dflt; } };
  }
  /** 이번 라운드에만 사는 상태 */
  function st() {
    var R = V96.R; if (!R) return null;
    return R.v942 || (R.v942 = { next: 0, dir: 0, dirAt: -9, tired: false, kn: null, opAt: -1, meAt: -1, grogAt: -99, push: 0, pcUntil: 0, gAt: R.me.gAt, grd: false, duck: false });
  }

  /* ================================================================ 1) 풋워크 */
  var who = null, style = 'bal', forced = '';
  /** 상대 성향 — 힘/발 비율 · 준비한 패턴 · 공격성에 약간의 난수. 한 시합 동안 바뀌지 않는다 */
  function readStyle() {
    if (forced) return forced;
    if (who === M) return style;
    who = M;
    if (M.tutorial) return style = 'bal';                         /* 첫 스파링 상대는 무난하게 */
    var o = M.opp || {}, p = num(o.pow) + num(o.def) * 0.3, f = num(o.spd) + num(o.tec) * 0.3, pool = (M.pat && M.pat.pool) || [], h = 0;
    pool.forEach(function (x) { if (/훅|바디|어퍼|오버핸드|hook|body|upper/.test(x)) h++; });
    var a = 0.5 + (p - f) / Math.max(20, p + f) * 1.6 + (pool.length ? h / pool.length - 0.5 : 0) * 0.25 + ((V96.R ? V96.R.op.aggr : 0.5) - 0.55) * 0.5 + (rnd() - 0.5) * 0.24;
    style = a > 0.58 ? 'in' : a < 0.42 ? 'out' : 'bal';
    return style;
  }
  function stam(add) {
    var m = V922.api.mv(); if (!m) return 100;
    if (add) m.opStam = cl(num(m.opStam) + add, 0, 100);
    return num(m.opStam);
  }
  /** 가고 싶은 거리(op.want)를 0.3~0.8초마다 다시 정한다 */
  function think(R, x) {
    var op = R.op, k = readStyle(), e = stam(), W = FOOT.want, D = op.x - R.me.x, better = e > M.stamina + 10 || M.oppHp > M.myHp + 8;
    x.next = R.w + 0.35 + rnd() * 0.45;
    if (op.danger) { op.want = 14; x.next = R.w + 0.2; return; }
    if (k === 'bal') {
      var pressed = M.combo >= 2 || num(M.momentum) > 65 || M.oppHp < M.myHp - 14 - 3 * (3 - cl(num(M.round), 1, 3));
      k = (better || M.stamina < 30 || R.me.x <= RING.L) && !M.tutorial ? 'in' : pressed ? 'back' : 'bal';
    }
    if (k === 'in') op.want = e < 25 ? 21 : better ? 12 + rnd() * 1.5 : mix(W.in);
    else if (k === 'out') {
      /* 밖에서 재다가 한 번씩 뛰어들어 치고, 내가 파고들면 다시 뺀다 */
      if (D > 22 && e > 35 && rnd() < 0.42) { op.want = 19; x.next = R.w + 0.7; }
      else op.want = mix(W.out);
    } else op.want = mix(W[k]);
  }
  function step(R, x, dt) {
    var op = R.op, me = R.me, D = op.x - me.x, v = op.spd * dt, dir = 0;
    if (x.kn) return 0;
    if (op.windup) {                                               /* 예고 중에는 닿을 만큼만 아주 천천히 */
      if (op.windup.tell && D > REACH[op.windup.cmd] - 2) op.x -= v * FOOT.tell;
      return 0;
    }
    if (op.stunT > R.w || op.guardT > R.w) return 0;
    if (x.push > R.w) {                                            /* 코너에서 몸으로 밀고 나온다 */
      op.x -= v * 0.9; me.x = Math.max(14, Math.min(me.x, op.x - FOOT.gap)); stam(-FOOT.cost.back * dt);
      if (op.x < RING.R - 8) x.push = 0;
      return -1;
    }
    if (R.w >= x.next) think(R, x);
    var e = stam(); x.tired = x.tired ? e < FOOT.fresh : e < FOOT.tired;
    if (D > op.want + 1.5) dir = -1;
    else if (D < op.want - 1.5 && !x.tired && op.x < FOOT.hi) dir = 1;
    if (dir < 0) { op.x -= v * (readStyle() === 'in' ? 1.12 : 1); stam(-FOOT.cost.fwd * dt); }
    if (dir > 0) { op.x += v * FOOT.retreat; stam(-FOOT.cost.back * dt); }
    if (!dir && x.dir) op.cd = Math.max(op.cd, R.w + mix(FOOT.rest));      /* 발을 디딘 직후엔 바로 못 친다 */
    return dir;
  }

  /* ================================================================ 2) 넉백 · 코너 */
  function knock(kind, guarded) {
    var R = V96.R, x = st(), a = RING.push[kind]; if (!R || !a) return;
    if (V922.fin && V922.fin.running && kind !== 'mega') return;
    a *= guarded ? RING.guard : 1;
    var left = x.kn ? x.kn.amt - x.kn.done : 0;
    x.kn = { amt: a + left, done: 0, t: 0 };
    V.log.knock++; V.lastKnock = { kind: kind, amt: a, guarded: !!guarded, from: R.op.x };
    if (a >= 1 && !calm()) flick($('#fopp'), 'v942-kb', 320);
  }
  function slide(R, x, dt) {
    var k = x.kn; if (!k) return;
    k.t = Math.min(1, k.t + dt / RING.dur);
    var d = k.amt * (1 - Math.pow(1 - k.t, 3));                   /* 처음에 확 밀리고 끝에서 멎는다 */
    R.op.x += d - k.done; k.done = d;
    if (k.t >= 1) x.kn = null;
  }
  function corner(R, x) {
    var op = R.op, me = R.me, near = op.x - me.x <= 26;
    if (op.x >= RING.R) {
      if (x.opAt < 0) { x.opAt = R.w; x.near = -1; V.log.corner++; sfx('whoosh'); }
      if (!near) x.near = -1; else if (x.near < 0) x.near = R.w;
      var t = x.near < 0 ? 0 : R.w - x.near;
      if (t >= RING.trap && R.w - x.grogAt > RING.cd && (M.oppHp <= RING.hp || M.combo >= RING.combo)) {
        x.grogAt = R.w; V.log.groggy++;
        op.stunT = Math.max(op.stunT, R.w + RING.stun); op.guardT = 0; op.windup = null;
        sfx('crowd');
      } else if (t > 1.3 && op.stunT <= R.w && !op.windup && !op.danger && x.push <= R.w) { x.push = R.w + 0.9; x.near = R.w; }
    } else if (op.x < RING.R - 1) x.opAt = -1;
    if (me.x <= RING.L) { if (x.meAt < 0) { x.meAt = R.w; sfx('whoosh'); } }
    else if (me.x > RING.L + 1) x.meAt = -1;
  }

  /* ================================================================ 3) 강공격 예고 */
  function tell(w, force, far) {
    var R = V96.R, k = w.cmd, pool = (M.pat && M.pat.pool) || [];
    if (k === 'jab' && (w.fin || force === 'straight' || (!w.danger && !force && rnd() < (far ? TELL.far : /스트레이트|원투|straight/.test(pool.join()) ? TELL.straight : 0)))) k = 'straight';
    if (k === 'jab' || (w.danger && !w.fin)) return false;
    var dur = cl(TELL.max + TELL.step - num(M.level || 1) * TELL.step, TELL.min, TELL.max);
    w.tell = true; w.kind = k; w.at0 = R.w; w.at = R.w + dur; w.dur = dur;
    V.log.tell++; V.lastTell = { cmd: w.cmd, kind: k, dur: dur, fin: !!w.fin };
    /* 주먹이 나가는 순간에야 휘두르는 소리 · 모션 */
    R.ev.push({ at: w.at - 0.11, fn: function () { if (V96.R && V96.R.op.windup === w) { v8Move('fopp', w.cmd, 320); sfx('whoosh'); } } });
    sfx('card');
    return true;
  }

  /* ================================================================ 4) 퍼펙트 회피 · 가드 */
  function watchInput(R, x) {
    var me = R.me, w = R.op.windup, duck = !!V96.duckOn, how = '';
    if (me.gAt !== x.gAt && !x.grd) how = 'guard'; else if (duck && !x.duck) how = 'dodge';
    x.gAt = me.gAt; x.grd = me.guard; x.duck = duck;               /* 계속 누르고 있거나 키가 반복 입력된 것은 치지 않는다 */
    if (!how || !w || !w.tell) return;
    var left = w.at - R.w;
    if (left > PARRY.win || R.op.x - me.x > REACH[w.cmd] + 6) { V.lastParry = { ok: false, how: how, left: left, kind: w.kind }; return; }
    perfect(R, x, w, how, left);
  }
  function perfect(R, x, w, how, left) {
    var me = R.me, op = R.op, stage = $('#stage'), m = V922._rv && V922._rv();
    op.windup = null; op.guardT = 0; op.stunT = Math.max(op.stunT, R.w + PARRY.stun); op.cd = Math.max(op.cd, op.stunT + 0.1); op.streak = 0; x.kn = null;
    me.counterUntil = x.pcUntil = R.w + PARRY.open; me.gReady = false; me.guardStreak = M.guardStreak = 0;
    me.x = Math.max(me.x, Math.min(me.x + 2.5, FOOT.meHi, op.x - FOOT.gap));
    if (w.danger && op.danger) op.danger.avoided = num(op.danger.avoided) + 1;
    /* 보상은 원래 JUST GUARD · DODGE 가 주던 만큼 */
    M.stats.oppThrown++; M.perfect++; M.roundPerfect++;
    var g = how === 'guard';
    if (g) { M.jg = num(M.jg) + 1; M.stamina = cl(M.stamina + 8, 0, 100); } else V922.stats.dodges++;
    M.hyper = cl(num(M.hyper) + (g ? 20 : 8), 0, 100); M.momentum = cl(num(M.momentum) + (g ? 16 : 12), 0, 100);
    if (m) m.dodgeUntil = -9;                                      /* 위빙 스킬의 추가 크리티컬과 겹쳐 1.8 배를 넘지 않게 */
    V.perfectCount++; V.log.parry++;
    V.lastParry = { ok: true, how: how, left: left, kind: w.kind, until: me.counterUntil };
    sfx('heavy'); setTimeout(function () { sfx('crowd'); }, 130);
    try { buzz(24); } catch (e) { }
    if (!stage) return;
    badge(stage, '지금 때려라');
    if (calm()) return;
    V96.slow = Math.max(num(V96.slow), 0.1); v8Hitstop(stage, 100); shakeEl(stage, false);
    try { V98.api.flash('gold', 0.5, 180); } catch (e) { }
  }
  var badgeT = 0;
  function badge(stage, sub) {
    var b = $('.v942-counter', stage) || add(stage, 'v942-counter');
    b.setAttribute('data-v942-counter', V.perfectCount);
    b.innerHTML = '<b>COUNTER!</b><span>' + sub + '</span>';
    flick(b, 'go', 0); clearTimeout(badgeT);
    badgeT = setTimeout(function () { b.remove(); }, 1250);
  }

  /* ================================================================ 화면 — 요소는 무대 안에 한 번만 만들고 계속 돌려쓴다 */
  function add(p, cls, h) { var e = document.createElement('div'); e.className = cls; e.setAttribute('aria-hidden', 'true'); e.innerHTML = h || ''; p.appendChild(e); return e; }
  function flick(e, c, ms) { if (!e) return; e.classList.remove(c); void e.offsetWidth; e.classList.add(c); if (ms) setTimeout(function () { e.classList.remove(c); }, ms); }
  function attr(e, k, v) { if (e.getAttribute(k) !== v) e.setAttribute(k, v); }
  var SPARK = '<svg viewBox="-50 -50 100 100"><path d="M0-48 8-14 34-34 15-8 48 0 15 8 34 34 8 14 0 48-8 14-34 34-15 8-48 0-15-8-34-34-8-14Z"/></svg>';
  function paint(R, x) {
    var s = $('#stage'), o = $('#fopp'); if (!s || !o) return;
    var u = s.__v942;
    if (!u) u = s.__v942 = {
      aura: add(s, 'v942-aura'),
      mark: add(s, 'v942-mark', '<svg viewBox="0 0 60 60"><circle class="bg" cx="30" cy="30" r="25"/><circle class="tm" cx="30" cy="30" r="25" pathLength="100"/></svg><b>!</b><em></em>'),
      cop: add(s, 'v942-corner op', SPARK + '<b>CORNER!</b>' + SPARK), cme: add(s, 'v942-corner me', '<b>위험! 코너</b>'),
      rr: add(s, 'v942-rope r', '<i></i><i></i><i></i>'), rl: add(s, 'v942-rope l', '<i></i><i></i><i></i>')
    };
    var w = R && R.op.windup, on = !!(w && w.tell), C = s.classList;
    if (on) {
      var left = cl((w.at - R.w) / w.dur, 0, 1), hot = w.at - R.w <= PARRY.win;
      attr(u.mark, 'data-v942-tell', w.kind); attr(u.aura, 'data-k', w.kind);
      u.mark.style.setProperty('--p', (left * 100).toFixed(1)); u.mark.classList.toggle('hot', hot); u.aura.classList.toggle('hot', hot);
      var t = (w.fin ? '마지막 ' : '') + KO[w.kind]; if (u.mark.lastChild.textContent !== t) u.mark.lastChild.textContent = t;
      o.style.setProperty('--v942t', w.dur + 's');
    } else if (u.mark.hasAttribute('data-v942-tell')) u.mark.removeAttribute('data-v942-tell');
    C.toggle('v942-telling', on); attr(o, 'data-v942-k', on ? w.kind : ''); o.classList.toggle('v942-wind', on);
    var grog = !!x && R.w - x.grogAt < RING.stun + 0.3, co = !!x && x.opAt >= 0, cm = !!x && x.meAt >= 0;
    C.toggle('v942-cr', co); C.toggle('v942-cl', cm);
    var tx = grog ? '그로기!' : 'CORNER!', cb = u.cop.children[1]; if (cb.textContent !== tx) cb.textContent = tx;
    if (co) attr(u.cop, 'data-v942-corner', grog ? 'groggy' : 'op'); else u.cop.removeAttribute('data-v942-corner');
    if (cm) attr(u.cme, 'data-v942-corner', 'me'); else u.cme.removeAttribute('data-v942-corner');
    attr(o, 'data-v942-foot', x && x.dir ? (x.dir < 0 ? 'fwd' : 'back') : '');
    V.dirty = on || co || cm || !!(x && x.dir);
  }
  /* 라운드가 끝나거나 KO 가 나면 남은 신호를 걷는다 */
  setInterval(function () { if (V.dirty && (!V96.live || !V96.R || V96.R.over)) safe(function () { paint(null, null); V.dirty = false; })(); }, 120);

  /* ================================================================ 엔진이 부르는 자리 */
  function world(dt) {
    var R = V96.R, x = st(), op = R.op, me = R.me;
    slide(R, x, dt);
    var d = step(R, x, dt);
    if (d) { x.dirAt = R.w; x.sign = d; }
    x.dir = d;
    var lo = Math.min(FOOT.lo, me.x + FOOT.gap);
    op.x = cl(op.x, lo, FOOT.hi);
    if (op.x - me.x < FOOT.gap) { op.x = Math.min(FOOT.hi, me.x + FOOT.gap); me.x = Math.max(14, Math.min(me.x, op.x - FOOT.gap)); }
    corner(R, x);
    watchInput(R, x);
    paint(R, x);
  }
  V96.hk = {
    world: safe(world),
    meMax: safe(function () { return Math.max(48, Math.min(FOOT.meHi, V96.R.op.x - FOOT.gap)); }, 48),      /* 물러난 상대를 쫓아갈 수 있게 */
    parry: safe(function () { return st().pcUntil > V96.R.w; }, false),
    dealt: safe(function (dmg, pc) {
      var c = st().opAt >= 0 ? RING.bonus : 1, r = dmg * c * (pc ? PARRY.mult : 1);
      V.lastHit = { base: dmg, dmg: r, corner: c, mult: pc ? PARRY.mult : 1, parry: !!pc };
      return r;
    }, function (d) { return d; }),
    landed: safe(function (kind, guarded, pc) { knock(kind, guarded); if (pc && $('#stage')) { badge($('#stage'), '×' + PARRY.mult + ' 반격'); } }),
    taken: safe(function (w) { return (w.kind === 'straight' ? TELL.straightMul : 1) * (st().meAt >= 0 ? RING.danger : 1); }, 1),
    tell: safe(function (w, far) { return tell(w, '', far); }, false),      /* far = 훅 · 어퍼를 노렸지만 멀다 → 스트레이트로 바꾸기도 한다 */
    /* AUTO — 0.45 는 퍼펙트, 0.2 는 일찍 올려 그냥 막고, 나머지는 놓친다 */
    auto: safe(function (w) { var r = rnd(); return r < PARRY.auto ? w.at - 0.12 : r < PARRY.auto + 0.2 ? w.at - PARRY.win - 0.07 : 0; }, 0),
    hint: safe(function () {
      var R = V96.R, x = R.v942; if (!x) return null;
      if (x.meAt >= 0) return { t: '위험! 코너에 몰렸다 — 앞으로 밀고 나와라', c: 'danger' };
      if (x.opAt >= 0) return { t: '상대가 코너에 갇혔다 — 몰아쳐라', c: 'ok' };
      if (R.w - x.dirAt > 0.35) return null;
      return x.sign > 0 ? { t: '상대가 거리를 뺀다 — 쫓아가라', c: '' } : { t: '상대가 밀고 들어온다 — 받아칠 준비', c: 'warn' };
    }, null)
  };

  /* ================================================================ 읽기 · 확정 조작 (테스트 · 촬영) */
  V.state = function () {
    var R = V96.R, x = R && R.v942; if (!x) return null;
    var w = R.op.windup;
    return { style: readStyle(), want: R.op.want, dir: x.dir, stam: stam(), tired: x.tired, op: R.op.x, me: R.me.x, gap: R.op.x - R.me.x, cornerOp: x.opAt >= 0, cornerMe: x.meAt >= 0, knock: !!x.kn,
      tell: w && w.tell ? { cmd: w.cmd, kind: w.kind, left: w.at - R.w, dur: w.dur, hot: w.at - R.w <= PARRY.win } : null, counter: Math.max(0, x.pcUntil - R.w), perfect: V.perfectCount };
  };
  /** 'in' | 'out' | 'bal' 로 성향을 고정한다. 비우면 원래 판별로 돌아간다 */
  V.setStyle = function (k) { forced = FOOT.want[k] && k !== 'back' ? k : ''; who = null; if (V96.R) st().next = 0; };
  /** 강공격을 지금 바로 예약한다: hook · upper · straight */
  V.telegraph = function (kind) {
    var R = V96.R; if (!R || !V96.live || R.over) return null;
    var w = { cmd: kind === 'straight' ? 'jab' : kind, at: 0, fin: false, danger: false };
    if (!REACH[w.cmd]) return null;
    R.op.stunT = R.op.guardT = 0; tell(w, kind); V96.api.swing(w);
    return w;
  };
})();
