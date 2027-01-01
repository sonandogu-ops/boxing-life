/* v9.66 — 설계 개선 4번: 「한 자원 두 용도 (One Resource, Two Uses)」
   시합 중 필살 게이지(M.hyper 0~100) 하나를 두 갈래로 쓴다.
   · 공격(기존): ★ 필살 — 100%에서 MEGA PUNCH(FINISH)로 전부 소모
   · 생존(새 용도): ⚡ 세컨드 윈드 — 60% 이상이면 60%를 내고 HP +22 · 스태미나 +35 · 0.45초 무적(상대가 넣으려던 펀치 취소)
     라운드마다 1회 · HP가 가득 차면 비활성
   새 저장 키 0 · 새 이미지 0 · 외부 주소 0 — 시합 중 메모리(R.v966 · M.secondWind)만 쓴다 */
(function () {
  'use strict';
  var W = window;
  if (W.__v966) return;
  if (!W.V96 || !W.V96.hk) return;
  W.__v966 = true;

  /* 밸런스 수치는 전부 여기 */
  var WIND = { cost: 60, heal: 22, stam: 35, inv: 0.45 };
  var V = W.V966 = { ver: '9.66.0', WIND: WIND, last: null };

  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function zone() { return document.getElementById('stage'); }
  function st(R) { if (!R) return null; if (!R.v966) R.v966 = { used: false, invUntil: -9 }; return R.v966; }

  /* 쓸 수 있는가 — 'ok' 아니면 이유: gauge(60% 미만) · full(체력 가득) · used(이번 라운드 사용) · off(시합 밖) */
  function reason(R) {
    var m = W.M;
    if (!R || !W.V96 || !V96.live || R.over || !m || m.finished) return 'off';
    var x = st(R);
    if (x.used) return 'used';
    if (num(m.hyper) < WIND.cost) return 'gauge';
    if (num(m.myHp) >= 100) return 'full';
    return 'ok';
  }

  function label(why, hyper) {
    if (why === 'ok') return '세컨드윈드';
    if (why === 'used') return '사용 완료';
    if (why === 'full') return '체력 가득';
    if (why === 'gauge') return '세컨드 ' + Math.round(cl(hyper, 0, 100)) + '%';
    return '세컨드윈드';
  }
  function aria(why) {
    if (why === 'ok') return '세컨드 윈드 발동 — HP +' + WIND.heal + ' · 스태미나 +' + WIND.stam + ' · 무적 ' + WIND.inv + '초';
    if (why === 'used') return '세컨드 윈드 — 이번 라운드에 이미 썼어요';
    if (why === 'full') return '세컨드 윈드 — 체력이 가득해요';
    if (why === 'gauge') return '세컨드 윈드 — 필살 게이지 ' + WIND.cost + '%부터';
    return '세컨드 윈드';
  }
  function denyMsg(why, m) {
    if (why === 'used') return '세컨드 윈드 — 이번 라운드에 이미 썼어요';
    if (why === 'full') return '세컨드 윈드 — 체력이 가득해요';
    if (why === 'gauge') return '세컨드 윈드 — 필살 게이지 ' + WIND.cost + '%부터 (지금 ' + Math.round(num(m && m.hyper)) + '%)';
    return '';
  }

  /* ---------------------------------------------------------------- 조작판 알약 버튼 */
  function ensureBtn() {
    var panel = document.getElementById('v96panel');
    if (!panel) return null;
    var b = document.getElementById('v966sw');
    if (b && b.parentNode === panel) return b;
    if (b && b.parentNode) b.parentNode.removeChild(b);
    b = document.createElement('button');
    b.type = 'button';
    b.id = 'v966sw';
    b.className = 'v966-swbtn';
    b.setAttribute('data-nosfx', '1');
    b.setAttribute('data-v966-btn', '1');
    b.innerHTML = '<i class="ic" aria-hidden="true">\u26a1</i><span class="lb"></span>';
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); V.use(); });
    panel.appendChild(b);
    b.__st = ''; b.__lb = ''; b.__g = -1;
    return b;
  }
  function paint(R) {
    var m = W.M;
    var why = reason(R);
    var b = document.getElementById('v966sw');
    if (why === 'off') { if (b && b.parentNode) b.parentNode.removeChild(b); return; }
    b = b || ensureBtn();
    if (!b) return;
    var hyper = num(m.hyper);
    var g = Math.round(cl(hyper / WIND.cost * 100, 0, 100));
    if (b.__g !== g) { b.__g = g; b.style.setProperty('--v966g', g + '%'); }
    if (b.__st !== why) {
      b.__st = why;
      b.setAttribute('data-v966-state', why);
      b.setAttribute('data-v966-ready', why === 'ok' ? '1' : '0');
      b.setAttribute('aria-disabled', why === 'ok' ? 'false' : 'true');
      b.setAttribute('aria-label', aria(why));
    }
    var lb = label(why, hyper);
    if (b.__lb !== lb) { b.__lb = lb; var sp = b.querySelector('.lb'); if (sp) sp.textContent = lb; }
  }
  function deny(why) {
    var m = W.M, b = document.getElementById('v966sw');
    if (why !== 'off') { try { toast(denyMsg(why, m)); } catch (e) { } }
    try { SFX.play('whoosh'); } catch (e) { }
    if (b) { b.classList.remove('deny'); void b.offsetWidth; b.classList.add('deny'); }
  }

  /* ---------------------------------------------------------------- 연출 (기존 파티클 캔버스 · v951 소리 재사용) */
  var badgeT = 0;
  function aura(stg, x, y) {
    try {
      var d = document.createElement('div');
      d.className = 'v966-aura';
      d.setAttribute('aria-hidden', 'true');
      d.style.left = x.toFixed(1) + 'px';
      d.style.top = y.toFixed(1) + 'px';
      stg.appendChild(d);
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 640);
    } catch (e) { }
  }
  function fx(healed, stamGain) {
    var stg = zone();
    if (stg) {
      var b = stg.querySelector('.v966-sw');
      if (!b) {
        b = document.createElement('div');
        b.className = 'v966-sw';
        b.setAttribute('aria-hidden', 'true');
        b.innerHTML = '<b>SECOND WIND!</b><span>세컨드 윈드 · HP +' + healed + ' · 스태미나 +' + stamGain + ' · 무적 ' + WIND.inv + '초</span>';
        stg.appendChild(b);
      }
      b.setAttribute('data-v966-sw', '1');
      clearTimeout(badgeT);
      badgeT = setTimeout(function () { if (b && b.parentNode) b.parentNode.removeChild(b); }, 920);
    }
    try { if (W.V951 && V951.sfx) V951.sfx('unlock', { force: true, combo: 0 }); } catch (e) { }
    try { if (typeof buzz === 'function') buzz(18); } catch (e) { }
    if (calm()) return;
    try {
      var a = W.V98 && V98.api;
      if (!a) return;
      var c = a.contact ? a.contact(false, 'guard') : null;
      if (!c) return;
      if (a.ring) { a.ring(c.x, c.y, 10, 108, 0.45, 'rgba(96,236,180,.95)', 6); a.ring(c.x, c.y, 6, 76, 0.36, 'rgba(255,220,120,.95)', 4); }
      if (a.burst) a.burst(c.x, c.y, { n: 16, pal: 'perfect', dir: 0, spread: 6.28, speed: 250, life: 0.42, grav: 40, size: 4, lines: 8 });
      if (a.kick) a.kick();
      if (a.flash) a.flash('gold', 0.24, 150);
      aura(stg, c.x, c.y);
    } catch (e) { }
  }

  /* ---------------------------------------------------------------- 발동 */
  V.use = function () {
    var R = W.V96 && V96.R, m = W.M;
    var why = reason(R);
    if (why !== 'ok') { deny(why); return false; }
    var x = st(R), before = num(m.hyper);
    var hp0 = num(m.myHp), stam0 = num(m.stamina);
    x.used = true;
    x.invUntil = R.w + WIND.inv;
    m.hyper = cl(before - WIND.cost, 0, 100);
    m.myHp = cl(hp0 + WIND.heal, 0, 100);
    m.stamina = cl(stam0 + WIND.stam, 0, 100);
    m.secondWind = num(m.secondWind) + 1;
    /* 지금 들어오려던 상대 펀치는 무적 창 안에서 취소된다 */
    var op = R.op;
    if (op) {
      op.windup = null;
      if (num(op.cd) < R.w + WIND.inv) op.cd = R.w + WIND.inv;
    }
    var healed = Math.round((m.myHp - hp0) * 10) / 10;
    var stamGain = Math.round((m.stamina - stam0) * 10) / 10;
    V.last = { at: Math.round(R.w * 1000) / 1000, round: num(m.round) || 1, hyperBefore: before, hyperAfter: m.hyper, heal: healed, stam: stamGain, inv: WIND.inv, n: m.secondWind };
    fx(healed, stamGain);
    paint(R);
    return true;
  };

  /* ---------------------------------------------------------------- 매 프레임 (v942 풋워크보다 먼저) */
  function worldTick() {
    var R = W.V96 && V96.R, m = W.M;
    if (!R || !V96.live || !m) { paint(null); return; }
    var x = R.v966;
    if (x && x.invUntil > R.w && R.op && R.op.windup) {
      R.op.windup = null;
      if (num(R.op.cd) < R.w + 0.08) R.op.cd = R.w + 0.08;
    }
    paint(R.over ? null : R);
  }
  (function install() {
    var hk = W.V96.hk;
    if (typeof hk.world === 'function' && !hk.world.__v966) {
      var _world = hk.world;
      var world = function () {
        try { worldTick(); } catch (e) { }
        return _world.apply(this, arguments);
      };
      world.__v966 = true;
      hk.world = world;
    }
  })();

  /* ---------------------------------------------------------------- 리포트: 「세컨드 윈드 N회」 한 줄(있을 때만) */
  function windReport(m) {
    var n = num(m && m.secondWind);
    if (n <= 0) return '';
    return '<div class="v966-report" data-v966-report="' + n + '"><b>SECOND WIND</b><span>세컨드 윈드 <em>' + n + '회</em></span></div>';
  }
  V.reportHTML = windReport;
  function injectReport() {
    try {
      var m = W.M; if (!m) return;
      var n = num(m.secondWind); if (n <= 0) return;
      var host = document.querySelector('.arena-inner'); if (!host) return;
      if (host.querySelector('[data-v966-report]')) return;
      var box = document.createElement('div');
      box.className = 'v966-report';
      box.setAttribute('data-v966-report', String(n));
      box.innerHTML = '<b>SECOND WIND</b><span>세컨드 윈드 <em>' + n + '회</em></span>';
      var after = host.querySelector('[data-v965-report]') || host.querySelector('.tg-summary');
      if (after && after.parentNode) after.parentNode.insertBefore(box, after.nextSibling);
      else host.appendChild(box);
    } catch (e) { }
  }
  try {
    var _rr966 = W.renderReportV5;
    if (typeof _rr966 === 'function' && !_rr966.__v966) {
      var rr966 = function () {
        var r = _rr966.apply(this, arguments);
        try { injectReport(); } catch (e) { }
        return r;
      };
      rr966.__v966 = true;
      W.renderReportV5 = rr966;
      try { if (W.UI && UI.renderReportV5) UI.renderReportV5 = rr966; } catch (e) { }
    }
  } catch (e) { }

  /* ---------------------------------------------------------------- 읽기 · 시험용 */
  V.state = function () {
    var R = W.V96 && V96.R, x = R && R.v966, m = W.M;
    var why = reason(R);
    return {
      why: why, ready: why === 'ok', state: why, hyper: num(m && m.hyper), hp: num(m && m.myHp), stamina: num(m && m.stamina),
      used: !!(x && x.used), inv: R && x ? Math.max(0, num(x.invUntil) - R.w) : 0, count: num(m && m.secondWind), last: V.last
    };
  };
  V.reset = function () {
    V.last = null;
    try { var b = document.querySelector('.v966-sw'); if (b && b.parentNode) b.parentNode.removeChild(b); } catch (e) { }
    try { var a = document.querySelectorAll('.v966-aura'); for (var i = 0; i < a.length; i++) if (a[i].parentNode) a[i].parentNode.removeChild(a[i]); } catch (e) { }
    try { var btn = document.getElementById('v966sw'); if (btn) btn.classList.remove('deny'); } catch (e) { }
  };
})();
