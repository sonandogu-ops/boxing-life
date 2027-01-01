/* v9.65 — 설계 개선 3번: 「저스트 위빙 (Perfect Timing)」
   상대 공격이 닿기 직전 마지막 0.30초 안에 위빙(회피)을 새로 넣으면 JUST! 저스트 위빙.
   · v942 퍼펙트(예고 강공격의 마지막 0.25초 가드·회피)가 가져가는 입력은 건드리지 않는다.
     → 예고된 강공격의 핫 창은 예전처럼 v942 COUNTER!(1.8배), JUST 위빙은 그 바깥 마지막 0.25~0.30초와
       예고 없는 빠른 펀치(잽 · DANGER 비-마지막) 몫.
   · 보상: 다음 카운터 1타 ×1.35(1회 소비) · 스태미나 +6 · 0.9초 카운터 창.
   · 연출: 70ms 슬로우 + 70ms 히트스톱 + 골드/시안 링·플래시 + 상단 JUST! 배지 + v951 timingDing 소리.
   · 새 저장 키 0 · 새 이미지 0 · 외부 주소 0 — 시합 중 메모리(R.v965 · M.justWeave)만 쓴다 */
(function () {
  'use strict';
  var W = window;
  if (W.__v965) return;
  if (!W.V96 || !W.V96.hk || !W.V942) return;
  W.__v965 = true;

  /* 밸런스 수치는 전부 여기 */
  var JUST = { win: 0.30, mult: 1.35, stam: 6, open: 0.9, slow: 0.07, hitstop: 70, cd: 0.18, ext: 0.34 };
  var REACH = { jab: 24, hook: 18, upper: 13 };
  var V = W.V965 = { ver: '9.65.0', JUST: JUST, last: null, lastHit: null, log: { just: 0, normal: 0 } };

  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function zone() { return document.getElementById('stage'); }
  function st(R) { if (!R) return null; if (!R.v965) R.v965 = { duck: false, lastJustAt: -9, bonus: 0, n: 0 }; return R.v965; }

  /* 이 위빙 입력을 v942 퍼펙트가 가져가는가 — 가져가면 JUST 는 손대지 않는다(이중 보상 금지) */
  function v942Owns(w, left, gap) {
    if (!w || !w.tell) return false;
    try {
      var P = W.V942 && W.V942.PARRY;
      if (!P) return false;
      return left <= P.win && gap <= (REACH[w.cmd] || 0) + 6;
    } catch (e) { return false; }
  }

  var badgeT = 0;
  function fx(R, w, left) {
    var stage = zone();
    try { if (W.SFX) SFX.play('whoosh'); } catch (e) { }
    try { if (W.V951 && V951.sfx) V951.sfx('timingDing', { force: true, combo: 0 }); } catch (e) { }
    try { if (typeof buzz === 'function') buzz(16); } catch (e) { }
    if (!stage) return;
    var b = stage.querySelector('.v965-just');
    if (!b) {
      b = document.createElement('div');
      b.className = 'v965-just';
      b.setAttribute('aria-hidden', 'true');
      b.innerHTML = '<b>JUST!</b><span>저스트 위빙 · 반격 ×' + JUST.mult + '</span>';
      stage.appendChild(b);
    }
    b.setAttribute('data-v965-just', '1');
    b.setAttribute('data-v965-cmd', w.cmd);
    b.setAttribute('data-v965-left', left.toFixed(3));
    clearTimeout(badgeT);
    badgeT = setTimeout(function () { if (b && b.parentNode) b.parentNode.removeChild(b); }, 840);
    if (calm()) return;
    V96.slow = Math.max(num(V96.slow), JUST.slow);
    try { if (typeof v8Hitstop === 'function') v8Hitstop(stage, JUST.hitstop); } catch (e) { }
    try {
      var a = W.V98 && V98.api;
      if (a && a.contact) {
        var c = a.contact(false, 'guard');
        if (c) {
          if (a.ring) { a.ring(c.x, c.y, 12, 96, 0.36, 'rgba(120,236,255,.95)', 5); a.ring(c.x, c.y, 6, 64, 0.28, 'rgba(255,214,110,.95)', 4); }
          if (a.burst) a.burst(c.x, c.y, { n: 12, pal: 'shard', dir: 1, spread: 2.2, speed: 300, life: 0.32, grav: 60, size: 4, lines: 6 });
          if (a.kick) a.kick();
        }
      }
      if (a && a.flash) a.flash('gold', 0.30, 130);
    } catch (e) { }
  }

  /* 성립! 상대 펀치는 것을 못 보고 지나간다 · 다음 카운터 1타 보너스 준비 · 스태미나 +6 */
  function fire(R, x, w, left) {
    var me = R.me, op = R.op, m = W.M;
    op.windup = null;
    op.streak = 0;
    if (w.danger && op.danger) op.danger.avoided = num(op.danger.avoided) + 1;
    me.weaveT = Math.max(num(me.weaveT), R.w + JUST.ext);
    me.counterUntil = Math.max(num(me.counterUntil), R.w + JUST.open);
    x.bonus = 1; x.lastJustAt = R.w; x.n = num(x.n) + 1;
    if (m) {
      m.justWeave = num(m.justWeave) + 1;
      m.stamina = cl(num(m.stamina) + JUST.stam, 0, 100);
      m.momentum = cl(num(m.momentum) + 6, 0, 100);
      m.hyper = cl(num(m.hyper) + 5, 0, 100);
      if (m.stats) m.stats.oppThrown = num(m.stats.oppThrown) + 1;
    }
    V.log.just++;
    V.last = { ok: true, cmd: w.cmd, kind: w.kind || w.cmd, left: Math.round(left * 1000) / 1000, at: Math.round(R.w * 1000) / 1000, mult: JUST.mult, open: JUST.open, stamina: JUST.stam, slow: JUST.slow, hitstop: JUST.hitstop, n: x.n };
    fx(R, w, left);
  }

  /* 매 프레임 · v942 보다 먼저 — 위빙이 새로 들어온 순간만 본다 */
  function pre() {
    var R = V96.R;
    if (!R || !V96.live || R.over) return;
    var x = st(R), me = R.me, op = R.op;
    var duck = !!V96.duckOn;
    var edge = duck && !x.duck;
    x.duck = duck;
    if (x.bonus && !(num(me.counterUntil) > R.w)) x.bonus = 0;
    if (!edge) return;
    var w = op.windup;
    if (!w) { V.log.normal++; return; }
    var left = num(w.at) - R.w, gap = num(op.x) - num(me.x);
    if (left > JUST.win) { V.log.normal++; return; }
    if (left <= 0 || gap > (REACH[w.cmd] || 0) + 6) return;
    if (v942Owns(w, left, gap)) return;
    if (R.w - x.lastJustAt < JUST.cd) return;
    fire(R, x, w, left);
  }

  /* 다음 카운터 1타에만 ×1.35 — 한 번 쓰면 사라진다 */
  function wrapDealt(hk) {
    var _dealt = hk.dealt;
    if (typeof _dealt !== 'function' || _dealt.__v965) return;
    var dealt = function (dmg, pc) {
      var r = _dealt.apply(this, arguments);
      try {
        var R = V96.R, x = R && R.v965;
        if (x && x.bonus && !pc && R.me && num(R.me.counterUntil) > R.w) {
          var base = r;
          r = base * JUST.mult;
          x.bonus = 0;
          V.lastHit = { mult: JUST.mult, base: base, dmg: r, at: Math.round(R.w * 1000) / 1000 };
        }
      } catch (e) { }
      return r;
    };
    dealt.__v965 = true;
    hk.dealt = dealt;
  }

  (function install() {
    var hk = W.V96.hk;
    if (typeof hk.world === 'function' && !hk.world.__v965) {
      var _world = hk.world;
      var world = function () {
        try { pre(); } catch (e) { }
        return _world.apply(this, arguments);
      };
      world.__v965 = true;
      hk.world = world;
    }
    wrapDealt(hk);
  })();

  /* ---------------------------------------------------------------- 리포트: 「저스트 회피 N회」 한 줄(있을 때만) */
  function justReport(m) {
    var n = num(m && m.justWeave);
    if (n <= 0) return '';
    return '<div class="v965-report" data-v965-report="' + n + '"><b>JUST WEAVE</b><span>저스트 회피 <em>' + n + '회</em></span></div>';
  }
  V.reportHTML = justReport;
  function injectReport() {
    try {
      var m = W.M; if (!m) return;
      var n = num(m.justWeave); if (n <= 0) return;
      var host = document.querySelector('.arena-inner'); if (!host) return;
      if (host.querySelector('[data-v965-report]')) return;
      var box = document.createElement('div');
      box.className = 'v965-report';
      box.setAttribute('data-v965-report', String(n));
      box.innerHTML = '<b>JUST WEAVE</b><span>저스트 회피 <em>' + n + '회</em></span>';
      var sum = host.querySelector('.tg-summary');
      if (sum && sum.parentNode) sum.parentNode.insertBefore(box, sum.nextSibling);
      else host.appendChild(box);
    } catch (e) { }
  }
  try {
    var _rr965 = W.renderReportV5;
    if (typeof _rr965 === 'function' && !_rr965.__v965) {
      var rr965 = function () {
        var r = _rr965.apply(this, arguments);
        try { injectReport(); } catch (e) { }
        return r;
      };
      rr965.__v965 = true;
      W.renderReportV5 = rr965;
      try { if (W.UI && UI.renderReportV5) UI.renderReportV5 = rr965; } catch (e) { }
    }
  } catch (e) { }

  /* ---------------------------------------------------------------- 읽기 · 시험용 */
  V.state = function () {
    var R = V96.R, x = R && R.v965;
    return { count: num(W.M && W.M.justWeave), bonus: !!(x && x.bonus), last: V.last, hit: V.lastHit,
      open: R && R.me ? Math.max(0, num(R.me.counterUntil) - R.w) : 0, log: { just: V.log.just, normal: V.log.normal } };
  };
  V.reset = function () {
    V.last = V.lastHit = null; V.log.just = V.log.normal = 0;
    try { var b = document.querySelector('.v965-just'); if (b && b.parentNode) b.parentNode.removeChild(b); } catch (e) { }
  };
})();
