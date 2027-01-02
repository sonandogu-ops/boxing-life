/* v9.69 — 시합 연출 2차 업그레이드 (Match Juice II)
   기존 레이어(V957·V942·V952·V965·V966·V99FX·V98)는 건드리지 않고, 맨 끝에서 감싸기만 한다.
   ① 펀치별 타격 이펙트 차별화 — 잽(짧고 빠른 스냅) · 크로스(직선 임팩트 빔) · 훅(가로 아크 스미어+회전 셰이크) · 어퍼컷(수직 상승 트레일+강한 플래시)
      · 히트스톱: 잽 0ms · 훅 34ms · 크로스 38ms · 어퍼컷 42ms (V952 등급표와 같은 값, 크로스만 상대 스트레이트에 38ms 를 얹는다)
      · 크로스 = v9.42 가 예고하는 스트레이트(kind 'straight') · 직접 호출 kind 'straight' 도 같다. 판정 로직은 그대로.
   ② 라운드 전환 — 브라스 톤 라운드 카드 + 짧은 플래시 + 종소리/미세 딩 타이밍 동기화(중복 벨 0)
   ③ KO/다운 — 임팩트 줌(1.06) + 슬로우 0.30초 + 비네트/플래시(깜빡임 1회, 스트로브 없음)
   ④ 상대 예고 — 글러브 차지 글로우 + 바닥 방향 링(진행도 --p, v942 핫 창과 같은 0.25초에 hot)
   새 저장 키 0 · 새 이미지 0 · 새 캔버스 0 · 외부 주소 0 — 시합 중 메모리(V969·R 없음)만 쓴다 */
(function () {
  'use strict';
  var W = window;
  if (W.__v969) return;
  if (!W.V96 || !W.V98) return;
  W.__v969 = true;

  var T = {
    jab: { hs: 0, shk: 1, name: '잽' },
    cross: { hs: 38, shk: 2, name: '크로스' },
    hook: { hs: 34, shk: 3, name: '훅' },
    upper: { hs: 42, shk: 3, name: '어퍼컷' }
  };
  var KO = { slow: 0.30, ms: 300, zoom: 1.06, flash: 200, vig: 520 };
  var RD = { card: 1000, flash: 340, chime: 30 };
  var V = W.V969 = {
    ver: '9.69.0', T: T, KO: KO, RD: RD,
    last: null, lastStop: 0, lastKo: null, lastRound: null, tell: null,
    log: { hits: 0, jab: 0, cross: 0, hook: 0, upper: 0, ko: 0, down: 0, rounds: 0, chimes: 0, bells: 0 },
    errors: 0
  };

  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function now() { try { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); } catch (e) { return Date.now(); } }
  function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function stageEl() { return document.getElementById('stage'); }
  function fail(e) { V.errors++; try { if (W.console) console.warn('[v969]', e); } catch (e2) { } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function kill(n, ms) { if (!n) return; setTimeout(function () { try { if (n.parentNode) n.parentNode.removeChild(n); } catch (e) { } }, ms); }

  /* ---------------------------------------------------------------- 1. 펀치 종류 판별 */
  var windw = null;   /* v942 예고가 붙은 windup 객체 — 상대 스트레이트(크로스) 판별용 */
  function straightCtx() {
    var R = W.V96 && V96.R;
    if (windw && windw.kind === 'straight' && (!R || Math.abs(num(windw.at) - num(R.w)) <= 0.22)) return true;
    try {
      var fo = document.getElementById('fopp');
      if (fo && fo.getAttribute('data-v942-k') === 'straight') return true;
    } catch (e) { }
    return false;
  }
  /** kind 인자 + 문맥으로 4종 펀치 타입을 정한다. 가드는 '' (기존 연출 그대로) */
  function classify(kind, grade, onOpp) {
    if (kind === 'guard' || !kind) return '';
    if (kind === 'straight' || kind === 'cross') return 'cross';
    if (kind === 'hook' || kind === 'upper') return kind;
    if (kind === 'jab') return (!onOpp && straightCtx()) ? 'cross' : 'jab';
    return '';
  }
  V.classify = classify;

  /* ---------------------------------------------------------------- 2. 펀치별 이펙트 */
  function layer(stg) {
    var L = stg.querySelector('.v969-fx');
    if (L && L.parentNode === stg) return L;
    L = document.createElement('div');
    L.className = 'v969-fx';
    L.setAttribute('aria-hidden', 'true');
    stg.appendChild(L);
    return L;
  }
  function contactPoint(stg, onOpp, type, xPct, yPct) {
    try {
      if (W.V98 && V98.api && typeof V98.api.contact === 'function') {
        var c = V98.api.contact(!!onOpp, type === 'cross' ? 'straight' : type);
        if (c && c.x != null && isFinite(c.x) && isFinite(c.y)) return { x: num(c.x), y: num(c.y) };
      }
    } catch (e) { }
    var w = stg.clientWidth || 360, h = stg.clientHeight || 420;
    return { x: w * (num(xPct) || 50) / 100, y: h * (num(yPct) || 50) / 100 };
  }
  function add(L, cls, x, y, css, life) {
    var d = document.createElement('i');
    d.className = cls;
    d.style.left = x.toFixed(1) + 'px';
    d.style.top = y.toFixed(1) + 'px';
    if (css) for (var k in css) if (css.hasOwnProperty(k)) d.style.setProperty(k, css[k]);
    L.appendChild(d);
    kill(d, life);
    return d;
  }
  function canvasBits(type, c, onOpp) {
    try {
      if (!W.V98 || !V98.api || V98.quality === 'off') return;
      var a = V98.api, dir = onOpp ? 1 : -1;
      if (type === 'jab') a.burst(c.x, c.y, { n: 3, pal: 'guard', dir: dir, spread: 0.5, speed: 260, life: 0.16, grav: 0, size: 3, lines: 3 });
      else if (type === 'cross') a.burst(c.x, c.y, { n: 6, pal: 'perfect', dir: dir, spread: 0.3, speed: 460, life: 0.2, grav: 60, size: 4, lines: 6 });
      else if (type === 'hook') a.burst(c.x, c.y, { n: 7, pal: 'hit', dir: dir, spread: 2.3, speed: 300, life: 0.24, grav: 140, size: 4, lines: 4 });
      else if (type === 'upper') a.burst(c.x, c.y, { n: 8, pal: 'perfect', dir: 0, up: true, spread: 1.1, speed: 300, life: 0.3, grav: 240, size: 4, lines: 5, lift: 120 });
      if (a.kick) a.kick();
    } catch (e) { fail(e); }
  }
  var fxN = 0;
  function spawn(type, stg, c, onOpp) {
    var L = layer(stg), dir = onOpp ? 1 : -1, made = 0, n0 = L.childNodes.length;
    if (type === 'jab') {
      add(L, 'v969-i v969-dot', c.x, c.y, { '--dx': (dir * 10).toFixed(0) + 'px' }, 220);
      add(L, 'v969-i v969-snap', c.x - dir * 26, c.y, { '--dx': (dir * 12).toFixed(0) + 'px' }, 220);
      made = 2;
    } else if (type === 'cross') {
      add(L, 'v969-i v969-beam', c.x, c.y, null, 260);
      add(L, 'v969-i v969-spark', c.x, c.y, null, 260);
      made = 2;
    } else if (type === 'hook') {
      var w = document.createElement('div');
      w.className = 'v969-arcw';
      w.style.left = c.x.toFixed(1) + 'px'; w.style.top = c.y.toFixed(1) + 'px';
      w.style.setProperty('--d', String(dir));
      w.innerHTML = '<i class="v969-arc a1"></i><i class="v969-arc a2"></i>';
      L.appendChild(w);
      kill(w, 400); made = 2;
    } else if (type === 'upper') {
      add(L, 'v969-i v969-bigflash', c.x, c.y, null, 340);
      var rw = document.createElement('div');
      rw.className = 'v969-risew';
      rw.style.left = c.x.toFixed(1) + 'px'; rw.style.top = (c.y + 20).toFixed(1) + 'px';
      rw.innerHTML = '<i class="v969-rise r1"></i><i class="v969-rise r2"></i><i class="v969-rise r3"></i><i class="v969-rise r4"></i>';
      L.appendChild(rw);
      kill(rw, 480); made = 4;
    }
    fxN += made;
    return Math.max(made, L.childNodes.length - n0);
  }

  /* 마이크로 셰이크 — 무대의 개별 translate/rotate 만(카메라 펀치 scale·v952 흔들림과 안 겹침) */
  var shT = 0, shEl = null, shCls = '';
  function shakeStage(stg, type) {
    if (calm() || !stg.classList) return;
    var cls = 'v969-sh-' + type;
    try { if (shEl && shEl !== stg && shCls) shEl.classList.remove(shCls); } catch (e) { }
    stg.classList.remove('v969-sh-jab', 'v969-sh-cross', 'v969-sh-hook', 'v969-sh-upper');
    void stg.offsetWidth;
    stg.classList.add(cls);
    shEl = stg; shCls = cls;
    clearTimeout(shT);
    shT = setTimeout(function () { try { stg.classList.remove(cls); if (shEl === stg) { shEl = null; shCls = ''; } } catch (e) { } }, type === 'hook' ? 330 : 260);
  }

  /* ---------------------------------------------------------------- 3. 히트스톱(크로스 38ms) + 훅 기록 */
  function stopCls(stg, ms) {
    try {
      stg.classList.add('hitstop');
      setTimeout(function () { try { stg.classList.remove('hitstop'); } catch (e) { } }, ms);
    } catch (e) { }
  }
  var _hit = W.v8Hit;
  if (typeof _hit === 'function' && !_hit.__v969) {
    var hit969 = function (st, xPct, yPct, kind, grade) {
      var r = _hit.apply(this, arguments);
      try { onHit(st, xPct, yPct, kind, grade); } catch (e) { fail(e); }
      return r;
    };
    hit969.__v969 = true;
    W.v8Hit = hit969;
  }
  function onHit(st, xPct, yPct, kind, grade) {
    if (!st || st.id !== 'stage') return;
    var onOpp = num(xPct) >= 50;
    var type = classify(kind, grade, onOpp);
    if (!type || !T[type]) { V.pending = null; return; }
    var perfect = grade === 'perfect';
    var rec = { type: type, cmd: kind, grade: grade || 'hit', onOpp: onOpp, perfect: perfect, at: now(), stop: 0, shk: T[type].shk, fx: 0, reduced: false };
    V.last = rec; V.log.hits++; V.log[type]++;
    if (calm()) { rec.reduced = true; V.pending = rec; return; }
    var c = contactPoint(st, onOpp, type, xPct, yPct);
    rec.x = Math.round(c.x * 10) / 10; rec.y = Math.round(c.y * 10) / 10;
    rec.fx = spawn(type, st, c, onOpp);
    shakeStage(st, type);
    canvasBits(type, c, onOpp);
    V.pending = rec;
  }
  var _stop = W.v8Hitstop;
  if (typeof _stop === 'function' && !_stop.__v969) {
    var stop969 = function (st, ms) {
      var out = _stop.apply(this, arguments);
      try {
        var rec = V.pending && (now() - V.pending.at) < 90 ? V.pending : null;
        if (rec && st && st.id === 'stage' && !rec.reduced) {
          var v952 = W.V952 && V952.last && (now() - V952.last.at) < 90 ? num(V952.last.hs) : 0;
          if (!rec.perfect && rec.type === 'cross' && !(v952 > 0)) {
            /* V952 는 상대 스트레이트를 'jab'(0ms) 으로 분류한다 → 크로스 몫 38ms 를 여기서 얹는다 */
            var hs = T.cross.hs;
            try { if (W.V96 && V96.R) V96.slow = Math.max(num(V96.slow), hs / 1000); } catch (e) { }
            stopCls(st, hs);
            rec.stop = hs; V.lastStop = hs;
            try { if (W.V99FX) V99FX.lastStop = hs; } catch (e) { }
          } else {
            rec.stop = rec.perfect ? (v952 || 58) : v952;
            V.lastStop = rec.stop;
          }
        }
        if (rec) V.pending = null;
      } catch (e) { fail(e); }
      return out;
    };
    stop969.__v969 = true;
    W.v8Hitstop = stop969;
  }

  /* ---------------------------------------------------------------- 4. 상대 예고 — 글러브 차지 글로우 + 바닥 방향 링 */
  function tellEls(stg) {
    var u = stg.__v969t;
    if (u && u.ch && u.ch.parentNode === stg && u.fl && u.fl.parentNode === stg) return u;
    u = stg.__v969t = { ch: document.createElement('i'), fl: document.createElement('i'), on: false };
    u.ch.className = 'v969-charge'; u.fl.className = 'v969-floor';
    u.ch.setAttribute('aria-hidden', 'true'); u.fl.setAttribute('aria-hidden', 'true');
    stg.appendChild(u.fl); stg.appendChild(u.ch);
    return u;
  }
  function clearTell(stg, u) {
    u = u || (stg && stg.__v969t); if (!u) return;
    u.on = false;
    u.ch.removeAttribute('data-k'); u.fl.removeAttribute('data-k');
    u.ch.classList.remove('hot'); u.fl.classList.remove('hot');
    try { stg.classList.remove('v969-telling'); } catch (e) { }
    V.tell = null;
  }
  var KIND2TYPE = { straight: 'cross', cross: 'cross', hook: 'hook', upper: 'upper', jab: 'jab' };
  function paintTell() {
    var stg = stageEl(); if (!stg) return;
    var R = W.V96 && V96.live && V96.R && !V96.R.over ? V96.R : null;
    var w = R ? R.op.windup : null;
    var on = !!(w && w.tell);
    var u = stg.__v969t;
    if (!on) { if (u && u.on) clearTell(stg, u); return; }
    u = u || tellEls(stg);
    var kind = w.kind || w.cmd || 'jab';
    var tk = KIND2TYPE[kind] || 'jab';
    var dur = num(w.dur) > 0 ? num(w.dur) : Math.max(0.12, num(w.at) - num(w.at0 == null ? R.w : w.at0));
    var left = Math.max(0, num(w.at) - num(R.w));
    var p = cl(1 - left / dur, 0, 1);
    var win = W.V942 && V942.PARRY ? num(V942.PARRY.win) : 0.25;
    var hot = left <= win;
    u.on = true;
    if (u.ch.getAttribute('data-k') !== tk) { u.ch.setAttribute('data-k', tk); u.fl.setAttribute('data-k', tk); }
    if (u.ch.getAttribute('data-v969-kind') !== kind) { u.ch.setAttribute('data-v969-kind', kind); u.ch.setAttribute('data-v969-tell', kind); }
    u.ch.style.setProperty('--p', p.toFixed(3)); u.fl.style.setProperty('--p', p.toFixed(3));
    if (u.ch.classList.contains('hot') !== hot) { u.ch.classList.toggle('hot', hot); u.fl.classList.toggle('hot', hot); }
    if (!stg.classList.contains('v969-telling')) stg.classList.add('v969-telling');
    V.tell = { k: tk, cmd: w.cmd, kind: kind, left: Math.round(left * 1000) / 1000, dur: Math.round(dur * 1000) / 1000, p: Math.round(p * 1000) / 1000, hot: hot, fin: !!w.fin };
  }

  /* ---------------------------------------------------------------- 5. 라운드 카드 · 플래시 · 종소리 동기화 */
  function roundFx(r, sub, mode) {
    var host = document.querySelector('.arena') || document.body;
    /* 라운드 1 은 renderMatchStart 와 startRound 가 0.95초 안에 두 번 부른다 → 같은 라운드 시작 카드는 한 장만 */
    if (mode === 'start' && V.lastRound && V.lastRound.mode === 'start' && V.lastRound.r === num(r) && (Date.now() - V.lastRound.at) < 1700 && host.querySelector('.v969-round')) return;
    try {
      var old = host.querySelectorAll('.v969-round, .v969-rflash');
      for (var i = 0; i < old.length; i++) if (old[i].parentNode) old[i].parentNode.removeChild(old[i]);
    } catch (e) { }
    var wrap = document.createElement('div');
    wrap.className = 'v969-round';
    wrap.setAttribute('data-v969-round', mode);
    wrap.setAttribute('data-r', String(r));
    wrap.setAttribute('aria-hidden', 'true');
    wrap.innerHTML = '<div class="v969-rc"><b>ROUND <em>' + esc(r) + '</em></b><i>' + esc(sub) + '</i></div>';
    host.appendChild(wrap);
    var fl = document.createElement('div');
    fl.className = 'v969-rflash' + (mode === 'end' ? ' end' : '');
    fl.setAttribute('aria-hidden', 'true');
    host.appendChild(fl);
    kill(wrap, RD.card + 140); kill(fl, RD.flash + 80);
    V.lastRound = { r: num(r), mode: mode, sub: String(sub), at: Date.now(), chime: 'pending', slow: null };
    V.log.rounds++;
    var lr = V.lastRound;
    setTimeout(function () {
      try {
        var bell = !!(W.SFX && SFX.recent && SFX.recent('bell', 180));
        if (bell) { lr.chime = 'bell'; V.log.bells++; }
        else if (W.V951 && V951.sfx) { V951.sfx('timingDing', { force: true, combo: 0 }); lr.chime = 'ding'; V.log.chimes++; }
        else lr.chime = 'none';
      } catch (e) { lr.chime = 'none'; fail(e); }
    }, RD.chime);
  }
  function subText(main, sub) {
    var s = String(sub == null ? '' : sub).trim();
    return s || (num(main) === 3 ? 'FINAL' : 'FIGHT');
  }
  var _banner = W.showBanner;
  if (typeof _banner === 'function' && !_banner.__v969) {
    var banner969 = function (main, sub) {
      try {
        var t = String(main == null ? '' : main).trim();
        var m = /^ROUND\s*(\d)$/i.exec(t);
        if (m) roundFx(m[1], subText(m[1], sub), 'start');
        else if (/^DOWN$/i.test(t)) downImpact();
      } catch (e) { fail(e); }
      return _banner.apply(this, arguments);
    };
    banner969.__v969 = true;
    W.showBanner = banner969;
  }
  var _combo = W.fxCombo;
  if (typeof _combo === 'function' && !_combo.__v969) {
    var combo969 = function (st, text, big) {
      var r = _combo.apply(this, arguments);
      try {
        var m = /^ROUND\s*(\d)\s*종료$/.exec(String(text == null ? '' : text).trim());
        if (m) roundFx(m[1], '종료', 'end');
      } catch (e) { fail(e); }
      return r;
    };
    combo969.__v969 = true;
    W.fxCombo = combo969;
  }

  /* ---------------------------------------------------------------- 6. KO · 다운 — 임팩트 줌 + 슬로우 0.30초 + 비네트/플래시 */
  function koImpact(st, win, down) {
    if (!st || !st.classList) return;
    var t0 = Date.now();
    V.log[down ? 'down' : 'ko']++;
    V.lastKo = { win: !!win, down: !!down, at: t0, ms: KO.ms, slow: down ? 0 : KO.slow, zoom: KO.zoom, slowAt: null };
    if (calm()) return;
    st.classList.remove('v969-ko');
    void st.offsetWidth;
    st.classList.add('v969-ko');
    setTimeout(function () { try { st.classList.remove('v969-ko'); } catch (e) { } }, 380);
    try {
      var old = st.querySelectorAll('.v969-ko-flash, .v969-ko-vig');
      for (var i = 0; i < old.length; i++) if (old[i].parentNode) old[i].parentNode.removeChild(old[i]);
    } catch (e) { }
    var vg = document.createElement('i');
    vg.className = 'v969-ko-vig' + (win ? ' win' : ' loss'); vg.setAttribute('aria-hidden', 'true');
    var fl = document.createElement('i');
    fl.className = 'v969-ko-flash' + (win ? ' win' : ' loss'); fl.setAttribute('aria-hidden', 'true');
    st.appendChild(vg); st.appendChild(fl);
    kill(vg, KO.vig + 80); kill(fl, KO.flash + 80);
    try {
      if (W.V98 && V98.api && V98.quality !== 'off') {
        var c = V98.api.contact(!!win, 'hook'), a = V98.api;
        if (c) {
          a.ring(c.x, c.y, 12, win ? 150 : 110, 0.34, win ? 'rgba(255,226,150,.95)' : 'rgba(255,150,120,.95)', 7);
          a.ring(c.x, c.y, 6, 84, 0.26, 'rgba(255,255,255,.92)', 4);
        }
        if (a.kick) a.kick();
      }
    } catch (e) { fail(e); }
  }
  function downImpact() { var st = stageEl(); if (st) koImpact(st, false, true); }
  var _ko = W.fxKO;
  if (typeof _ko === 'function' && !_ko.__v969) {
    var ko969 = function (st) {
      var r = _ko.apply(this, arguments);
      try {
        if (st && st.id === 'stage') {
          var win = false;
          try { win = !!(W.M && M.result === 'win'); } catch (e) { }
          koImpact(st, win, false);
          if (!calm() && W.V96 && V96.R && V96.R.over) {
            V96.slow = Math.max(num(V96.slow), KO.slow);
            setTimeout(function () {
              try {
                if (V96.R && V96.R.over && num(V96.slow) > KO.slow) V96.slow = KO.slow;
                if (V.lastKo && V.lastKo.slow) V.lastKo.slowAt = Math.round(num(V96.slow) * 1000) / 1000;
              } catch (e) { }
            }, 0);
          }
        }
      } catch (e) { fail(e); }
      return r;
    };
    ko969.__v969 = true;
    W.fxKO = ko969;
  }

  /* ---------------------------------------------------------------- 7. 설치 — 엔진 훅(hk)은 감싸기만(판정 변경 0) */
  (function install() {
    var hk = W.V96 && V96.hk; if (!hk) return;
    if (typeof hk.tell === 'function' && !hk.tell.__v969) {
      var _tell = hk.tell;
      var tell = function (w, far) {
        var r = _tell.apply(this, arguments);
        try { if (r && w) windw = w; } catch (e) { }
        return r;
      };
      tell.__v969 = true;
      hk.tell = tell;
    }
    if (typeof hk.world === 'function' && !hk.world.__v969) {
      var _world = hk.world;
      var world = function () {
        var r = _world.apply(this, arguments);
        try { paintTell(); } catch (e) { fail(e); }
        return r;
      };
      world.__v969 = true;
      hk.world = world;
    }
  })();
  /* 라운드가 끝나 엔진이 멈추면 남은 예고 표시를 걷는다 */
  try {
    setInterval(function () {
      try {
        var stg = stageEl(); if (!stg) return;
        var u = stg.__v969t;
        if (!(W.V96 && V96.live && V96.R && !V96.R.over) && ((u && u.on) || V.tell)) clearTell(stg, u);
      } catch (e) { }
    }, 150);
  } catch (e) { }

  /* ---------------------------------------------------------------- 8. 읽기 · 시험용 */
  V.state = function () {
    return { ver: V.ver, last: V.last, lastStop: V.lastStop, lastKo: V.lastKo, lastRound: V.lastRound, tell: V.tell,
      log: { hits: V.log.hits, jab: V.log.jab, cross: V.log.cross, hook: V.log.hook, upper: V.log.upper, ko: V.log.ko, down: V.log.down, rounds: V.log.rounds, chimes: V.log.chimes, bells: V.log.bells },
      errors: V.errors };
  };
  V.reset = function () {
    V.last = V.lastKo = V.lastRound = V.tell = null; V.lastStop = 0; V.pending = null; windw = null;
    V.log = { hits: 0, jab: 0, cross: 0, hook: 0, upper: 0, ko: 0, down: 0, rounds: 0, chimes: 0, bells: 0 };
    try {
      var ss = document.querySelectorAll('.v969-fx, .v969-round, .v969-rflash, .v969-ko-flash, .v969-ko-vig');
      for (var i = 0; i < ss.length; i++) if (ss[i].parentNode) ss[i].parentNode.removeChild(ss[i]);
      var st = stageEl();
      if (st) {
        st.classList.remove('v969-ko', 'v969-sh-jab', 'v969-sh-cross', 'v969-sh-hook', 'v969-sh-upper');
        clearTell(st, st.__v969t);
      }
    } catch (e) { }
  };
})();
