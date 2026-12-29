/* v9.52 — 타격감 주스 · 쫀득한 UI 스프링 모션 · 50판 봇 버그 2건
   ① 타격감 주스 (2D 시합 화면 · 순수 CSS/DOM · 이미지 0KB · 새 캔버스 0)
      · 히트스톱: 잽·가드는 생략, 훅 34ms · 스트레이트 38ms · 어퍼 42ms · 카운터 58ms · 저스트가드 46ms · KO 66ms
        (V96.slow 로 세계 시간을 잠깐 늦추고 + 기존 .hitstop 클래스로 캐릭터 동작만 멈춘다. 라운드 시계(R.t)·입력·이벤트 큐는 그대로 흐른다)
      · 카메라 펀치: 강타·카운터·KO 에만 scale 1.03~1.05 (개별 scale 속성 — 기존 transform 셰이크와 안 겹침)
      · 흔들림: 가드/잽 약(1.5px) · 훅/어퍼 중(3.4px) · 카운터/KO 강(6px) — translate 개별 속성
      · 파티클·플래시: 가드=흰/파란 링 스파크, 클린 히트=땀방울+골드/주황 플래시, 카운터/KO=굵은 버스트+짧은 플래시/비네트
      · 햅틱: navigator.vibrate 짧은 패턴(지원 기기만 · try/catch)
      · v9.51 사운드와는 같은 틱에서 함께 터진다 — 이 레이어는 소리를 따로 내지 않는다(중복 재생 0)
   ② 쫀득한 UI 스프링 모션 (transform/scale/translate·opacity 만 · prefers-reduced-motion: reduce 존중)
      · 버튼·카드 탭: 눌림 scale(.96) → 스프링 복귀(250ms)
      · 모달/시트 진입 탄성(v952sheet) · 알바 판정 텍스트 바운스 · 콤보 숫자 팝 · 영수증 등급/합계 팝
   ③ 50판 자동 밸런스 봇이 잡은 버그 2건
      · A: 성인 로비 알바(UI.v93Work → mode:'adult')에서 인연 조우 추첨이 통째로 건너뛰어지던 문제
           → 성인 알바 결과(mode:'adult')에서도 같은 rollEncounter(확률·천장·19세·미보유 풀 그대로)를 돌리고 열어 준다
      · B: rivalDue 가 rv.stage >= 2 에서 null 을 돌려 유태건(4-7·4-8)이 영원히 안 나오던 문제
           → "현재 라이벌과의 승수(wins − i×2)" 기준으로 판정. 서도현 2승 뒤 유태건 1·2차전이 정상 추첨되고,
             유태건 2승(총 4승)이면 더 이상 나오지 않는다. 기존 세이브(i=1, stage=2, wins=2)도 그대로 이어진다 */
(function () {
  'use strict';
  if (window.__v952) return;
  window.__v952 = true;
  var W = window;
  var V = W.V952 = W.V952 || {};
  V.ver = '9.52.0';

  /* ------------------------------------------------------------------ 도우미 */
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function now() { try { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); } catch (e) { return Date.now(); } }
  function mk(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function reduced() { try { return !!(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  V.reduced = reduced;

  var st = V.state = {
    hits: 0, hitstops: 0, zooms: 0, shakes: 0, particles: 0, flashes: 0, vigs: 0, bursts: 0, rings: 0, sweat: 0,
    haptics: 0, reduces: 0, motion: 0, presses: 0, encRolls: 0, encAdult: 0, errors: 0, logs: 0, log: []
  };
  V.last = null;

  function note(rec) { st.logs++; st.log.push(rec); if (st.log.length > 30) st.log.shift(); }
  function err(e) { st.errors++; try { if (W.console) console.warn('[v952]', e); } catch (e2) { } }

  /* ==========================================================================
     1. 타격감 주스 — 강도별 등급표 (히트스톱 ms · 줌 · 흔들림 · 입자 · 햅틱)
     ========================================================================== */
  var TIERS = V.TIERS = {
    jab:        { hs: 0,  z: 0,    shk: 1, flash: 'gold-s',   sweat: 2, ring: 0, burst: 0, vig: 0, hap: 0 },
    guard:      { hs: 0,  z: 0,    shk: 1, flash: 'blue-s',   sweat: 0, ring: 1, burst: 0, vig: 0, hap: 6 },
    hook:       { hs: 34, z: 1.03, shk: 2, flash: 'gold',     sweat: 4, ring: 0, burst: 0, vig: 0, hap: 12 },
    straight:   { hs: 38, z: 1.03, shk: 2, flash: 'gold',     sweat: 4, ring: 0, burst: 0, vig: 0, hap: 12 },
    upper:      { hs: 42, z: 1.04, shk: 2, flash: 'orange',   sweat: 5, ring: 0, burst: 0, vig: 0, hap: 14 },
    counter:    { hs: 58, z: 1.05, shk: 3, flash: 'orange',   sweat: 7, ring: 0, burst: 1, vig: 1, hap: [10, 24, 14] },
    justguard:  { hs: 46, z: 1.04, shk: 2, flash: 'blue',     sweat: 0, ring: 2, burst: 0, vig: 0, hap: [10] },
    guardbreak: { hs: 40, z: 1.04, shk: 3, flash: 'blue',     sweat: 3, ring: 1, burst: 1, vig: 0, hap: [8, 18] },
    ko:         { hs: 66, z: 1.05, shk: 3, flash: 'gold-big', sweat: 9, ring: 1, burst: 2, vig: 2, hap: [16, 34, 22] }
  };

  function later(node, ms) {
    setTimeout(function () { try { if (node && node.parentNode) node.parentNode.removeChild(node); } catch (e) { } }, ms);
  }

  function fxLayer(stg) {
    var L = stg.__v952fx;
    if (L && L.parentNode === stg) return L;
    L = mk('div', 'v952-fx');
    L.setAttribute('aria-hidden', 'true');
    stg.appendChild(L);
    stg.__v952fx = L;
    return L;
  }

  function contactPoint(stg, xPct, yPct, onOpp, kind) {
    try {
      if (W.V98 && V98.api && typeof V98.api.contact === 'function') {
        var c = V98.api.contact(!!onOpp, kind === 'guard' ? 'guard' : 'hook');
        if (c && c.x != null && isFinite(c.x) && isFinite(c.y)) return { x: num(c.x), y: num(c.y) };
      }
    } catch (e) { }
    var w = stg.clientWidth || 360, h = stg.clientHeight || 420;
    return { x: w * (num(xPct) || 50) / 100, y: h * (num(yPct) || 50) / 100 };
  }

  /* 가드 — 밝은 흰/파란 링 + 가는 스파크 줄 */
  function spawnRing(L, x, y, big) {
    st.rings++;
    var ring = mk('i', 'v952-ring' + (big ? ' big' : ''));
    var sz = big ? 76 : 52;
    ring.style.left = x + 'px'; ring.style.top = y + 'px';
    ring.style.width = sz + 'px'; ring.style.height = sz + 'px';
    L.appendChild(ring); later(ring, 380);
    var n = big ? 8 : 5;
    for (var i = 0; i < n; i++) {
      var s = mk('i', 'v952-spk');
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--a', ((i / n) * 360 + (big ? 0 : 18)).toFixed(0) + 'deg');
      s.style.setProperty('--d', ((big ? 30 : 21) + (i % 2) * 6) + 'px');
      s.style.animationDelay = (i % 3) * 12 + 'ms';
      L.appendChild(s); later(s, 360);
      st.particles++;
    }
  }

  /* 클린 히트 — 땀방울(튀어 오르다 중력으로 떨어짐) */
  function spawnSweat(L, x, y, dir, n) {
    for (var i = 0; i < n; i++) {
      var d = mk('i', 'v952-sweat' + (i % 3 === 0 ? ' big' : ''));
      var dx = dir * (12 + Math.random() * 46);
      var up = 26 + Math.random() * 34;
      d.style.left = x + 'px'; d.style.top = y + 'px';
      d.style.setProperty('--dx', dx.toFixed(0) + 'px');
      d.style.setProperty('--dy', (-up).toFixed(0) + 'px');
      d.style.setProperty('--r', ((Math.random() * 140) - 70).toFixed(0) + 'deg');
      d.style.animationDelay = (i * 9) + 'ms';
      L.appendChild(d); later(d, 600);
      st.sweat++; st.particles++;
    }
  }

  /* 카운터/KO — 굵은 버스트(부챗살 막대 + 코어) */
  function spawnBurst(L, x, y, power) {
    st.bursts++;
    var n = power >= 2 ? 12 : 9, dur = power >= 2 ? 360 : 300;
    var core = mk('i', 'v952-core' + (power >= 2 ? ' big' : ''));
    core.style.left = x + 'px'; core.style.top = y + 'px';
    L.appendChild(core); later(core, dur);
    for (var i = 0; i < n; i++) {
      var b = mk('i', 'v952-bar' + (power >= 2 ? ' big' : ''));
      b.style.left = x + 'px'; b.style.top = y + 'px';
      b.style.setProperty('--a', (i * (360 / n) + (i % 2 ? 9 : 0)).toFixed(0) + 'deg');
      b.style.setProperty('--d', ((power >= 2 ? 46 : 34) + (i % 3) * 8) + 'px');
      b.style.animationDelay = (i % 4) * 8 + 'ms';
      L.appendChild(b); later(b, dur + 80);
      st.particles++;
    }
  }

  /* 골드/주황 임팩트 플래시 */
  function spawnFlash(L, x, y, kind) {
    st.flashes++;
    var f = mk('i', 'v952-flash ' + kind);
    var sz = /big/.test(kind) ? 300 : ((kind === 'gold' || kind === 'orange' || kind === 'blue') ? 210 : 130);
    f.style.left = x + 'px'; f.style.top = y + 'px';
    f.style.width = sz + 'px'; f.style.height = sz + 'px';
    L.appendChild(f); later(f, 440);
    st.particles++;
  }

  /* 짧은 임팩트 비네트 (카운터 약하게 · KO 굵게) */
  function spawnVig(L, power) {
    st.vigs++;
    var v = mk('i', 'v952-vig' + (power >= 2 ? ' ko' : ''));
    L.appendChild(v); later(v, power >= 2 ? 520 : 320);
  }

  /* 카메라 펀치 — 개별 scale 속성 */
  var zt1 = 0, zt2 = 0;
  function zoomPunch(stg, z) {
    st.zooms++;
    stg.style.setProperty('--v952z', String(z));
    stg.classList.remove('v952-rel');
    stg.classList.add('v952-cam');
    void stg.offsetWidth;
    stg.classList.add('v952-punch');
    clearTimeout(zt1); clearTimeout(zt2);
    zt1 = setTimeout(function () {
      try { stg.classList.remove('v952-punch'); stg.classList.add('v952-rel'); } catch (e) { }
      zt2 = setTimeout(function () { try { stg.classList.remove('v952-cam', 'v952-rel'); } catch (e) { } }, 260);
    }, 74);
  }

  /* 타격 강도별 흔들림 — translate 개별 속성(무대 transform 셰이크와 독립) */
  var shT = 0, shHost = null, shCls = '';
  function shake(stg, lvl) {
    if (!(lvl > 0)) return;
    var host = (stg.closest && stg.closest('.arena-inner')) || stg;
    var cls = 'v952-sh' + Math.min(3, lvl);
    try { if (shHost && shHost !== host && shCls) shHost.classList.remove(shCls); } catch (e) { }
    host.classList.remove('v952-sh1', 'v952-sh2', 'v952-sh3');
    void host.offsetWidth;
    host.classList.add(cls);
    shHost = host; shCls = cls;
    st.shakes++;
    clearTimeout(shT);
    shT = setTimeout(function () {
      try { host.classList.remove(cls); if (shHost === host) { shHost = null; shCls = ''; } } catch (e) { }
    }, lvl >= 3 ? 360 : (lvl === 2 ? 270 : 210));
  }

  /* 가벼운 햅틱 — 지원 기기만, 짧은 패턴 */
  function haptic(p) {
    if (p == null || p === 0) return;
    try { if (W.navigator && typeof W.navigator.vibrate === 'function') { W.navigator.vibrate(p); st.haptics++; } } catch (e) { }
  }

  /* 히트스톱(월드) — 라운드 시계(R.t)·입력·이벤트 큐는 그대로 두고 V96.slow 만 잠깐 건다 */
  function setSlow(ms) {
    try { if (W.V96 && W.V96.live && W.V96.R && num(ms) > 0) W.V96.slow = Math.max(num(W.V96.slow), num(ms) / 1000); } catch (e) { }
  }

  function classify(kind, grade, onOpp) {
    if (kind === 'guard') return (grade === 'perfect' && !onOpp) ? 'justguard' : 'guard';
    if (onOpp) {
      if (grade === 'perfect') return 'counter';
      if (kind === 'jab' || kind === 'hook' || kind === 'upper' || kind === 'straight') return kind;
      return 'hook';
    }
    if (kind === 'jab') return 'jab';
    if (kind === 'hook' || kind === 'upper' || kind === 'straight') return kind;
    return 'hook';
  }
  V.classify = classify;

  /* 핵심 진입점 — 등급 이름 하나로 주스를 한 번에 터뜨린다 */
  function juice(kind, stg, o) {
    o = o || {};
    var T = TIERS[kind];
    if (!T || !stg || !stg.classList) return null;
    var onOpp = o.onOpp !== false;
    var rec = { kind: kind, hs: T.hs, z: T.z, shk: T.shk, onOpp: onOpp, particles: 0, flash: T.flash || '', at: now() };
    st.hits++;
    if (reduced()) { st.reduces++; rec.hs = 0; rec.z = 0; rec.shk = 0; V.last = rec; note(rec); return rec; }
    try {
      var p0 = st.particles;
      var L = fxLayer(stg);
      var p = contactPoint(stg, o.x, o.y, onOpp, o.cmd || kind);
      var fk = T.flash;
      if (!onOpp && (fk === 'gold' || fk === 'orange' || fk === 'gold-big' || fk === 'gold-s')) fk = 'red';
      if (fk) spawnFlash(L, p.x, p.y, fk);
      if (T.sweat) spawnSweat(L, p.x, p.y, onOpp ? 1 : -1, T.sweat);
      if (T.ring) spawnRing(L, p.x, p.y, T.ring >= 2);
      if (T.burst) spawnBurst(L, p.x, p.y, T.burst);
      if (T.vig && (onOpp || kind === 'ko')) spawnVig(L, T.vig);
      if (T.z > 1) zoomPunch(stg, T.z);
      if (T.shk) shake(stg, T.shk);
      haptic(T.hap);
      if (kind === 'ko') {
        st.hitstops++; setSlow(T.hs);
        stg.classList.add('hitstop');
        setTimeout(function () { try { stg.classList.remove('hitstop'); } catch (e) { } }, T.hs);
      }
      rec.particles = st.particles - p0;
      rec.flash = fk || '';
    } catch (e) { err(e); }
    V.last = rec; note(rec);
    return rec;
  }
  V.juice = juice;

  /* ---- 시합 훅 ①: v8Hit (V96 실시간 엔진 · V8 · 레거시 모두 이 함수를 탄다) ---------- */
  var _v8Hit = W.v8Hit;
  if (typeof _v8Hit === 'function' && !_v8Hit.__v952) {
    var v8Hit952 = function (stg, xPct, yPct, kind, grade) {
      var r = _v8Hit.apply(this, arguments);
      try {
        if (stg && stg.id === 'stage') {
          var onOpp = num(xPct) >= 50;
          var tier = classify(kind, grade, onOpp);
          if (tier) juice(tier, stg, { onOpp: onOpp, x: xPct, y: yPct, cmd: kind, grade: grade });
        }
      } catch (e) { err(e); }
      return r;
    };
    v8Hit952.__v952 = true;
    W.v8Hit = v8Hit952;
  }

  /* ---- 시합 훅 ②: v8Hitstop — 방금 친 강도에 맞춰 길이를 바꾼다(잽·가드는 생략) ---
     v9.9 hitfx(V99FX)의 히트스톱 표(잽 40 · 강타 100 · 카운터 120)도 v9.52 등급표로 맞춘다.
     그래야 V99FX.lastStop(실제 적용값)이 사실과 같고, 카운터/저스트가드까지 같은 값을 쓴다. */
  if (W.V99FX) {
    try {
      W.V99FX.stopFor = function (kind, grade) {
        var t = 'jab';
        if (kind === 'guard') t = grade === 'perfect' ? 'justguard' : 'guard';
        else if (grade === 'perfect') t = 'counter';
        else if (kind === 'upper' || kind === 'hook' || kind === 'straight') t = kind;
        return TIERS[t] ? TIERS[t].hs : 0;
      };
      W.V99FX.mapStop = W.V99FX.stopFor;
      if (W.V99FX.stop) { W.V99FX.stop.jab = TIERS.jab.hs; W.V99FX.stop.hook = TIERS.hook.hs; W.V99FX.stop.upper = TIERS.upper.hs; W.V99FX.stop.guard = TIERS.guard.hs; W.V99FX.stop.counter = TIERS.counter.hs; }
    } catch (e) { err(e); }
  }
  var _v8Stop = W.v8Hitstop;
  if (typeof _v8Stop === 'function' && !_v8Stop.__v952) {
    var v8Hitstop952 = function (stg, ms) {
      var hs = num(ms), ours = false;
      try {
        if (stg && stg.id === 'stage' && V.last && (now() - V.last.at) < 90) { hs = num(V.last.hs); ours = true; }
      } catch (e) { }
      if (ours) {
        if (!(hs > 0)) { try { if (W.V99FX) W.V99FX.lastStop = 0; } catch (e) { } return undefined; }  /* 잽·가드: 히트스톱 생략 */
        st.hitstops++; setSlow(hs);
        var r = _v8Stop.call(this, stg, hs);
        try { if (W.V99FX) W.V99FX.lastStop = hs; } catch (e) { }
        return r;
      }
      return _v8Stop.apply(this, arguments);
    };
    v8Hitstop952.__v952 = true;
    W.v8Hitstop = v8Hitstop952;
  }

  /* ---- 시합 훅 ③: V922.impactSound — KO 는 fxKO(260ms 뒤)에서 울린다 → KO 주스 ---- */
  var _imp = W.V922 && W.V922.impactSound;
  if (typeof _imp === 'function' && !_imp.__v952) {
    var imp952 = function (kind) {
      var r = _imp.apply(this, arguments);
      try {
        if (kind === 'ko') {
          var stg = document.getElementById('stage');
          if (stg && !(V.last && V.last.kind === 'ko' && (now() - V.last.at) < 400)) {
            var win = !!(W.M && M.result === 'win');
            juice('ko', stg, { onOpp: win, x: win ? 64 : 32, y: 56, cmd: 'ko' });
          }
        }
      } catch (e) { err(e); }
      return r;
    };
    imp952.__v952 = true;
    W.V922.impactSound = imp952;
  }

  /* ==========================================================================
     2. 쫀득한 UI 스프링 모션 — 탭 피드백(눌림 .96 → 스프링 복귀)
     ========================================================================== */
  var pressed = [];
  function tapEl(t) {
    if (!t || !t.closest) return null;
    var el = t.closest('button, .card, .v8-card, .choice, .wopt, [data-v952-tap]');
    if (!el || el.disabled) return null;
    if (el.closest && el.closest('.v950-stage, .v950-ctl, .v950-items, .v950-hud')) return null; /* 미니게임 버튼은 판정·콤보 모션으로 */
    return el;
  }
  function onDown(e) {
    try {
      if (reduced()) return;
      var el = tapEl(e.target); if (!el) return;
      el.classList.remove('v952-up');
      el.classList.add('v952-down');
      if (pressed.indexOf(el) < 0) pressed.push(el);
      st.presses++;
    } catch (e2) { }
  }
  function onUp() {
    try {
      if (!pressed.length) return;
      var list = pressed; pressed = [];
      for (var i = 0; i < list.length; i++) {
        var el = list[i];
        el.classList.remove('v952-down');
        if (reduced()) continue;
        void el.offsetWidth;
        el.classList.add('v952-up');
        (function (n) { setTimeout(function () { try { n.classList.remove('v952-up'); } catch (e) { } }, 290); })(el);
      }
    } catch (e) { }
  }
  try {
    document.addEventListener('pointerdown', onDown, { capture: true, passive: true });
    document.addEventListener('pointerup', onUp, { capture: true, passive: true });
    document.addEventListener('pointercancel', onUp, { capture: true, passive: true });
  } catch (e) { }

  /* ---- 알바 미니게임 판정·콤보·영수증 모션 (v9.50 시트의 #overlay 만 지켜본다) -------- */
  var lastPop = '', lastCombo = '';
  function bump(el, cls) {
    if (!el) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    st.motion++;
  }
  function syncJob() {
    if (reduced()) return;
    try {
      var pop = document.getElementById('v950pop');
      if (pop) {
        var on = pop.classList.contains('on');
        if (on) {
          var key = (pop.textContent || '') + '|' + String(pop.className).replace(/\s*v952-b\b/g, '');
          if (key !== lastPop) { lastPop = key; bump(pop, 'v952-b'); }
        } else if (lastPop) { lastPop = ''; pop.classList.remove('v952-b'); }
      }
      var cb = document.getElementById('v950combo');
      if (cb) {
        var t = cb.textContent || '';
        if (t !== lastCombo) {
          lastCombo = t;
          if (/[1-9]/.test(t) || /ROUND/.test(t)) bump(cb, 'v952-bump');
        }
      }
      var rc = document.querySelector('#v950sheet[data-v950-receipt] .v950-rc');
      if (rc && !rc.__v952) {
        rc.__v952 = 1;
        var nodes = [rc.querySelector('.v950-rc-gr b'), rc.querySelector('.rr.total b')];
        for (var i = 0; i < nodes.length; i++) {
          if (!nodes[i]) continue;
          nodes[i].style.animationDelay = (110 + i * 110) + 'ms';
          bump(nodes[i], 'v952-pop');
        }
      }
    } catch (e) { err(e); }
  }
  V.syncJob = syncJob;
  try {
    var ov = document.getElementById('overlay');
    if (ov && typeof MutationObserver === 'function') {
      var mo = new MutationObserver(function () { syncJob(); });
      mo.observe(ov, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    }
  } catch (e) { }

  /* ==========================================================================
     3. 버그 A — 성인 로비 알바(mode:'adult')에서도 인연 조우가 추첨·발동된다
        v9.50 finishGame 은 mode !== 'adult' 일 때만 rollEncounter 를 불렀다.
        성인 알바 결과가 새로 나온 순간(V950.last 가 바뀐 순간)에 같은 rollEncounter 를 돌린다.
        확률·천장(encPity)·encTotal·19세 게이트·미보유(S 제외) 풀은 v9.50 그대로 쓴다.
     ========================================================================== */
  function adultEncounter(prev) {
    try {
      var V950 = W.V950, S = W.S;
      if (!V950 || !S || typeof V950.rollEncounter !== 'function' || typeof V950.openEncounter !== 'function') return;
      var res = V950.last;
      if (!res || res === prev || res.mode !== 'adult') return;   /* 새 알바 결과가 아니다 */
      if (res.__v952enc) return;                                  /* 같은 결과로 두 번 추첨 금지 */
      res.__v952enc = true;
      if (V950.enc) return;                                       /* 이미 열린 조우가 있으면 덮지 않는다 */
      st.encRolls++;
      if (num(S.age) < 19) return;
      var enc = null;
      try { enc = V950.rollEncounter(res.job || null); } catch (e) { err(e); enc = null; }
      if (enc) { st.encAdult++; try { V950.openEncounter(enc); } catch (e2) { err(e2); } }
    } catch (e) { err(e); }
  }
  V.adultEncounter = adultEncounter;
  if (W.V950) {
    ['pick', 'tap', 'sortSide', 'skipJob', 'autoJob', 'finishGame'].forEach(function (k) {
      var orig = W.V950[k];
      if (typeof orig !== 'function' || orig.__v952) return;
      var wrapped = function () {
        var prev = W.V950.last;
        var r = orig.apply(this, arguments);
        try { adultEncounter(prev); } catch (e) { err(e); }
        return r;
      };
      wrapped.__v952 = true;
      W.V950[k] = wrapped;
    });
  }

  /* ==========================================================================
     4. 버그 B — rivalDue: "현재 라이벌과의 승수"로 판정한다
        기존 v9.3 재정의는 rv.stage >= 2 에서 null 을 돌려 유태건(rv.i=1)이 영원히 안 나왔다.
        · 서도현(i=0): 1차전 조건은 예전 그대로(seasonNo>=2 && levelForSeason>=2 / 패배 후 2시즌)
        · 유태건(i=1): 16세 이상 + 마지막 라이벌전에서 2시즌 뒤 1차전, 다시 2시즌 뒤 2차전
        · 현재 라이벌과 2승(w = wins - i*2 >= 2)을 채우면 더 이상 나오지 않는다
        기존 세이브(i=1, stage=2, wins=2, lastSeason=…)는 w=0 이 되어 그대로 유태건이 이어진다.
     ========================================================================== */
  var _rivalDue = W.rivalDue;
  function rivalWins(rv) {
    if (!rv) return 0;
    var i = Math.max(0, Math.floor(num(rv.i)));
    return num(rv.wins) - i * 2;
  }
  function rivalDue952() {
    try {
      if (!W.S || !W.RIVALS) return null;
      var rv = null; try { rv = W.rivalState(); } catch (e) { rv = null; }
      if (!rv) return null;
      var i = Math.max(0, Math.floor(num(rv.i)));
      var r = W.RIVALS[i];
      if (!r) return null;                                   /* 두 라이벌을 모두 마쳤다 */
      if (num(W.S.age) < num(r.age)) return null;            /* 서도현 13세 · 유태건 16세 */
      if (rivalWins(rv) >= 2) return null;                   /* 이 라이벌과 2승 완료 */
      var sn = num(W.S.seasonNo), gap = sn - num(rv.lastSeason || 0);
      if (i === 0 && num(rv.meets) === 0) {
        var lv = 1; try { lv = W.levelForSeason(); } catch (e2) { lv = 1; }
        return (sn >= 2 && lv >= 2) ? r : null;
      }
      return gap >= 2 ? r : null;
    } catch (e) { err(e); return _rivalDue ? _rivalDue.apply(this, arguments) : null; }
  }
  V.rivalWins = rivalWins;
  V.rivalDue = rivalDue952;
  W.rivalDue = rivalDue952;
})();
