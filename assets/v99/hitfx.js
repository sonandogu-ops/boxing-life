/* ============================================================================
   assets/v99/hitfx.js — v9.9 · 2D 타격감 강화 레이어 (순수 2D)

   사용자 스펙
   · 히트스톱: 잽 0.04초 · 강타 0.1초 (카운터는 조금 더)
   · 화면 흔들림: 강타와 다운 때만, 그때는 강하게
   · 맞은 캐릭터 흰색 번쩍임 + 뒤로 밀림 + 찌그러졌다 펴지기(squash & stretch)
   · 펀치 궤적 잔상(스미어 프레임), 충격파 링, 땀 파티클, "퍽!" 의성어
   · 카운터·KO: 슬로모션 + 줌인 + 배경 집중선
   · 피격 포즈 2종(약타/강타), 다운 포즈, 승리 포즈

   원칙
   · 기존 함수(v8Hit · v8Hitstop · shakeEl · animateRig · fxKO)는 부르고 덮기만 한다.
   · 파티클은 v9.8 캔버스(V98.api) 하나를 같이 쓴다 → 캔버스 중복 없음.
   · transform / opacity / filter 만 움직인다. reduced-motion 이면 연출을 끄고 판정만 남긴다.
   · 세이브(BOX96-·localStorage 키)는 건드리지 않는다.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__v99hitfx) return;
  window.__v99hitfx = true;

  var RM = false;
  try { RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { }
  var LOW = false;
  try { LOW = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 3); } catch (e) { }

  /* 히트스톱 — 사용자 스펙의 초 단위를 ms 로 */
  var STOP = { jab: 40, hook: 100, upper: 100, guard: 30, counter: 120 };
  var WORD = { jab: '퍽!', hook: '퍽!!', upper: '퍽!!', guard: '틱!' };

  var S = window.V99FX = {
    ver: '9.9.0',
    quality: RM ? 'off' : (LOW ? 'low' : 'high'),
    stop: STOP,
    last: null,          /* 마지막으로 맞은 정보 { kind, grade, onOpp, strong, at } */
    lastStop: 0,         /* 실제로 적용된 히트스톱 ms (테스트·디버그) */
    stats: { hits: 0, strong: 0, counters: 0, kos: 0, words: 0, smears: 0 }
  };
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function stage() { return document.getElementById('stage'); }
  function g(id) { return document.getElementById(id); }

  /* ---------------------------------------------------------------- 스타일 */
  var CSS = '' +
    /* 맞은 캐릭터 흰색 번쩍임: 투명 PNG·파츠 레이어 모두 흰 실루엣이 된다 */
    '.rig.art.v99-flash{animation:v99flash .09s steps(3) both}' +
    '@keyframes v99flash{0%{filter:brightness(1) invert(0)} 18%{filter:brightness(0) invert(1)} 52%{filter:brightness(0) invert(1)} 100%{filter:brightness(1) invert(0)}}' +
    /* 뒤로 밀림 + 찌그러졌다 펴지기 (squash & stretch). 세로는 늘고 가로는 줄었다가 반동 */
    '.rig.art.v99-squash{animation:v99squash .28s cubic-bezier(.2,.9,.3,1) both}' +
    '@keyframes v99squash{' +
    '0%{transform:translateX(0) scale(1,1)}' +
    '16%{transform:translateX(var(--v99kb,-6px)) scale(.88,1.1)}' +
    '38%{transform:translateX(var(--v99kb,-6px)) scale(1.1,.9)}' +
    '62%{transform:translateX(calc(var(--v99kb,-6px) * .4)) scale(.97,1.03)}' +
    '100%{transform:translateX(0) scale(1,1)}}' +
    /* 강타 피격 포즈: 약타(artHurt)와 구분되는 크게 젖혀지는 반응 */
    '.rig.art.v99-heavy:not(.act-ko):not(.act-win) .art-anim{animation:v99hurt2 .54s cubic-bezier(.16,.9,.3,1)}' +
    '@keyframes v99hurt2{0%{transform:none} 12%{transform:translate(-7%,2%) rotate(-11deg) scale(1.02,.97)}' +
    '34%{transform:translate(3%,1%) rotate(6deg) scale(.98,1.03)} 60%{transform:translate(-2%,0) rotate(-3deg)} 100%{transform:none}}' +
    /* 스미어 프레임 캔버스 */
    '.v99-fxcv{position:absolute; inset:0; width:100%; height:100%; z-index:9; pointer-events:none}' +
    /* 의성어 */
    '.v99-word{position:absolute; z-index:12; pointer-events:none; font-family:var(--display,system-ui); font-weight:900;' +
    'font-size:22px; line-height:1; color:#fff8e6; -webkit-text-stroke:3px #351f13; paint-order:stroke fill;' +
    'text-shadow:0 4px 0 rgba(53,31,19,.45); transform:translate(-50%,-50%) rotate(var(--rot,-8deg));' +
    'animation:v99word .52s cubic-bezier(.2,.9,.3,1) both}' +
    '.v99-word.big{font-size:31px; -webkit-text-stroke-width:4px; color:#fff1c6}' +
    '.v99-word.bad{color:#ffd6c8}' +
    '@keyframes v99word{0%{opacity:0; transform:translate(-50%,-42%) rotate(var(--rot,-8deg)) scale(.4)}' +
    '26%{opacity:1; transform:translate(-50%,-52%) rotate(var(--rot,-8deg)) scale(1.16)}' +
    '70%{opacity:1; transform:translate(-50%,-56%) rotate(var(--rot,-8deg)) scale(1)}' +
    '100%{opacity:0; transform:translate(-50%,-74%) rotate(var(--rot,-8deg)) scale(.94)}}' +
    /* 집중선(카운터·KO) */
    '.v99-lines{position:absolute; inset:-12%; z-index:9; pointer-events:none; opacity:0;' +
    'background:repeating-conic-gradient(from 0deg at 50% 52%, rgba(255,255,255,.92) 0deg .55deg, rgba(255,255,255,0) .55deg 3.6deg);' +
    '-webkit-mask-image:radial-gradient(circle at 50% 52%, transparent 33%, #000 64%);' +
    'mask-image:radial-gradient(circle at 50% 52%, transparent 33%, #000 64%);' +
    'animation:v99lines .44s ease-out forwards}' +
    '.v99-lines.gold{background:repeating-conic-gradient(from 0deg at 50% 52%, rgba(255,214,128,.95) 0deg .5deg, rgba(255,214,128,0) .5deg 3.8deg)}' +
    '@keyframes v99lines{0%{opacity:0; transform:scale(1.5) rotate(2deg)} 18%{opacity:.9} 100%{opacity:0; transform:scale(1) rotate(0)}}' +
    /* 카운터·KO 줌인 */
    '.stage.v99-zoom{transition:transform .16s ease-out; transform:scale(1.055)}' +
    '@media (prefers-reduced-motion: reduce){' +
    '.rig.art.v99-flash,.rig.art.v99-squash,.rig.art.v99-heavy .art-anim,.v99-word,.v99-lines{animation:none !important}' +
    '.v99-lines{display:none} .stage.v99-zoom{transition:none; transform:none}}' +
    '';
  (function inject() {
    var st = document.createElement('style');
    st.id = 'v99hitcss';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  })();

  /* ---------------------------------------------------------------- V98 파티클 위임 */
  function api() { return (window.V98 && V98.api) || null; }
  function pal() {
    var a = api(); if (!a || !a.pal) return null;
    if (!a.pal.sweat) a.pal.sweat = ['#ffffff', '#dcf3ff', '#9ad8f0', '#5fa8c8'];
    return a.pal;
  }
  function burst(x, y, o) { var a = api(); if (!a || S.quality === 'off') return; a.burst(x, y, o); a.kick(); }
  function ring(x, y, r0, r1, life, color, w) { var a = api(); if (!a || S.quality === 'off') return; a.ring(x, y, r0, r1, life, color, w); a.kick(); }

  /* ---------------------------------------------------------------- 무대 캔버스(스미어 전용) */
  var SM = { cv: null, ctx: null, st: null, w: 0, h: 0, dpr: 1, arcs: [], raf: 0, last: 0 };
  function ensureSmear() {
    var st = stage(); if (!st) return null;
    if (SM.cv && SM.cv.isConnected && SM.st === st) return SM;
    var cv = st.querySelector('.v99-fxcv');
    if (!cv) { cv = document.createElement('canvas'); cv.className = 'v99-fxcv'; st.appendChild(cv); }
    SM.cv = cv; SM.ctx = cv.getContext('2d'); SM.st = st; SM.w = 0; SM.h = 0;
    return SM;
  }
  function sizeSmear() {
    var m = ensureSmear(); if (!m || !m.cv) return null;
    var r = m.cv.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (w !== m.w || h !== m.h || dpr !== m.dpr) {
      m.w = w; m.h = h; m.dpr = dpr; m.cv.width = Math.round(w * dpr); m.cv.height = Math.round(h * dpr);
    }
    return r;
  }
  /* 궤적 잔상(스미어 프레임): 주먹이 지나온 자리에 굵게 시작해 뾰족하게 끝나는 흰 줄기를 남긴다 */
  function smear(x, y, dir, size, strong) {
    if (S.quality === 'off') return;
    var m = ensureSmear(); if (!m) return;
    var n = strong ? 3 : 2;
    var len = Math.max(26, Math.min(72, size * 0.62));
    for (var i = 0; i < n; i++) {
      m.arcs.push({
        x: x, y: y, dir: dir, size: size, len: len * (1 - i * 0.22),
        t: -i * 0.016, max: 0.1 + i * 0.012, strong: strong, k: i,
        tilt: (i - 1) * 5
      });
    }
    S.stats.smears++;
    if (!m.raf) { m.last = 0; m.raf = requestAnimationFrame(smearTick); }
  }
  function smearTick(ts) {
    var m = SM; m.raf = 0;
    var ctx = m.ctx; if (!ctx) return;
    var dt = m.last ? Math.min((ts - m.last) / 1000, 1 / 30) : 1 / 60;
    m.last = ts;
    var d = m.dpr;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, m.w, m.h);
    for (var i = m.arcs.length - 1; i >= 0; i--) {
      var a = m.arcs[i];
      a.t += dt;
      if (a.t < 0) continue;
      if (a.t >= a.max) { m.arcs.splice(i, 1); continue; }
      var f = a.t / a.max;
      var grow = 0.55 + f * 0.55;
      var L = a.len * grow, w0 = Math.max(2.2, L * 0.2) * (1 - f * 0.55) * (1 - a.k * 0.22);
      var x1 = a.x, y1 = a.y + a.tilt;
      var x0 = a.x - a.dir * L, y0 = a.y + a.tilt * 1.6;
      ctx.globalAlpha = (a.strong ? 0.8 : 0.55) * (1 - f);
      ctx.fillStyle = a.strong ? '#fff3d2' : '#ffffff';
      ctx.beginPath();
      ctx.moveTo(x0, y0 - w0);
      ctx.quadraticCurveTo(x1 - a.dir * L * 0.25, y1 - w0 * 0.35, x1, y1 - w0 * 0.08);
      ctx.lineTo(x1, y1 + w0 * 0.08);
      ctx.quadraticCurveTo(x1 - a.dir * L * 0.25, y1 + w0 * 0.35, x0, y0 + w0);
      ctx.closePath();
      ctx.fill();
      /* 얇은 잔줄 하나 더 */
      ctx.globalAlpha *= 0.5;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, w0 * 0.3);
      ctx.beginPath(); ctx.moveTo(x0 * 0.5 + x1 * 0.5, (y0 + y1) / 2); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (m.arcs.length) m.raf = requestAnimationFrame(smearTick);
    else { ctx.clearRect(0, 0, m.w, m.h); m.last = 0; }
  }

  /* ---------------------------------------------------------------- 캐릭터 연출 */
  var flashT = new WeakMap();
  function rigOf(onOpp) {
    var f = g(onOpp ? 'fopp' : 'fme');
    return f ? f.querySelector('.rig.art') : null;
  }
  function restRig(rig, cls, ms) {
    if (flashT.has(rig)) clearTimeout(flashT.get(rig));
    flashT.set(rig, setTimeout(function () {
      rig.classList.remove(cls); flashT.delete(rig);
    }, ms));
  }
  /* 흰 번쩍임 + 밀림 + 스쿼시 */
  function impactBody(onOpp, dir, strong, kind) {
    var rig = rigOf(onOpp); if (!rig) return;
    if (S.quality === 'off') return;
    var kb = (strong ? -9 : -5) * dir;                 /* 맞은 쪽이 뒤로 */
    rig.style.setProperty('--v99kb', kb + 'px');
    rig.classList.remove('v99-squash', 'v99-flash');
    void rig.offsetWidth;
    rig.classList.add('v99-squash', 'v99-flash');
    restRig(rig, 'v99-squash', 300);
    restRig(rig, 'v99-flash', 130);
    /* 강타는 피격 포즈도 크게 (약타는 기존 artHurt) */
    if (strong) {
      rig.classList.add('v99-heavy');
      setTimeout(function () { rig.classList.remove('v99-heavy'); }, 560);
    }
    if (kind === 'guard') { /* 가드는 몸이 덜 밀린다 */ rig.style.setProperty('--v99kb', (kb * 0.45) + 'px'); }
  }

  /* ---------------------------------------------------------------- 의성어 */
  function word(st, text, xPct, yPct, cls) {
    if (!st || S.quality === 'off') return;
    var d = document.createElement('div');
    d.className = 'v99-word ' + (cls || '');
    d.textContent = text;
    d.style.left = Math.max(12, Math.min(88, xPct)) + '%';
    d.style.top = Math.max(16, Math.min(84, yPct)) + '%';
    d.style.setProperty('--rot', ((Math.random() * 16) - 8).toFixed(1) + 'deg');
    st.appendChild(d);
    S.stats.words++;
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 560);
  }

  /* ---------------------------------------------------------------- 집중선 · 줌 · 슬로모 */
  function lines(gold) {
    var st = stage(); if (!st || S.quality === 'off') return;
    var old = st.querySelector('.v99-lines'); if (old && old.parentNode) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.className = 'v99-lines' + (gold ? ' gold' : '');
    st.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 470);
  }
  var zoomT = 0;
  function zoom(ms) {
    var st = stage(); if (!st || S.quality === 'off') return;
    st.classList.add('v99-zoom');
    clearTimeout(zoomT);
    zoomT = setTimeout(function () { st.classList.remove('v99-zoom'); }, ms || 300);
  }
  function slowmo(sec) {
    try { if (window.V96 && V96.R) V96.slow = Math.max(V96.slow || 0, sec); } catch (e) { }
  }

  /* ---------------------------------------------------------------- 기존 함수 감싸기 */
  /* 1) 맞은 자리: 화면 좌표(px) — v9.8 contact() 와 같은 규칙 */
  function contactPx(onOpp, kind) {
    var st = stage(); if (!st) return null;
    var f = g(onOpp ? 'fopp' : 'fme'); if (!f) return null;
    var b = f.getBoundingClientRect(), r = st.getBoundingClientRect();
    if (!b.width) return null;
    var yk = kind === 'hook' ? 0.4 : kind === 'upper' ? 0.3 : kind === 'guard' ? 0.42 : 0.32;
    var x = onOpp ? b.left + b.width * 0.34 : b.right - b.width * 0.34;
    return { x: x - r.left, y: b.top + b.height * yk - r.top, fw: b.width, cx: b.left + b.width / 2 - r.left, foot: b.bottom - r.top };
  }

  var _hit = window.v8Hit;
  window.v8Hit = function (st, xPct, yPct, kind, grade) {
    var r = _hit.apply(this, arguments);
    try {
      if (!st || st.id !== 'stage') return r;
      var onOpp = (xPct >= 50);
      var strong = (kind === 'hook' || kind === 'upper' || grade === 'perfect');
      S.last = { kind: kind, grade: grade, onOpp: onOpp, strong: strong, at: now() };
      S.stats.hits++;
      if (strong) S.stats.strong++;
      if (grade === 'perfect') S.stats.counters++;
      var dir = onOpp ? 1 : -1;
      var c = contactPx(onOpp, kind);
      var sz = c ? Math.max(40, Math.min(84, c.fw * 0.46)) : 56;

      /* 몸 반응: 번쩍임 + 밀림 + 스쿼시, 강타면 피격 포즈도 교체 */
      impactBody(onOpp, dir, strong, kind);

      if (S.quality === 'off') return r;

      /* 땀 파티클: 강하게 맞을수록 많이, 위로 튄다 */
      if (c) {
        pal();
        burst(c.x, c.y, { n: strong ? 9 : 4, pal: 'sweat', up: true, spread: 2.0, speed: (strong ? 250 : 170), life: 0.42, grav: 620, size: 3, lift: 90, drag: 2.2 });
      }
      /* 충격파 링: 강타·카운터만 크게 한 겹 더 */
      if (c && (strong || kind === 'guard')) {
        ring(c.x, c.y, 4, Math.min(strong ? 96 : 62, sz * (strong ? 1.05 : 0.7)), strong ? 0.26 : 0.18,
          kind === 'guard' ? 'rgba(170,215,255,.9)' : 'rgba(255,236,200,.92)', strong ? 4 : 2.5);
      }
      /* 펀치 궤적 잔상 */
      if (c && kind !== 'guard') smear(c.x, c.y, dir, sz, strong);

      /* 의성어 */
      if (c) {
        var txt = (grade === 'perfect' && onOpp) ? '쨍!' : (WORD[kind] || '퍽!');
        word(st, txt, (c.x / (SM.w || 1)) * 100, (c.y / (SM.h || 1)) * 100, strong ? 'big' : '');
      }

      /* 카운터: 슬로모션 + 줌인 + 집중선 */
      if (grade === 'perfect' && onOpp) {
        slowmo(0.22);
        zoom(280);
        lines(true);
      }
    } catch (e) { }
    return r;
  };

  /* 2) 히트스톱: 사용자 스펙 값으로 바꿔 부른다 (잽 40 · 강타 100 · 가드 30 · 카운터 120) */
  function stopMs(kind, grade) {
    if (grade === 'perfect') return STOP.counter;
    if (kind === 'guard') return STOP.guard;
    if (kind === 'hook' || kind === 'upper') return STOP.hook;
    return STOP.jab;
  }
  S.mapStop = function (kind, grade) { return stopMs(kind, grade); };
  S.stopFor = function (kind, grade) {
    var ms = stopMs(kind, grade);
    if (grade === 'perfect') ms = Math.max(ms, 100);
    return ms;
  };
  if (typeof window.v8Hitstop === 'function') {
    var _stop = window.v8Hitstop;
    window.v8Hitstop = function (st, ms) {
      var out = ms;
      try {
        if (st && st.id === 'stage') {
          var L = S.last;
          if (L && now() - L.at < 400) out = S.stopFor(L.kind, L.grade);
          else if (ms != null) out = Math.min(120, Math.max(30, ms));
          else out = STOP.jab;
          S.lastStop = out;
        }
      } catch (e) { }
      return _stop.call(this, st, out);
    };
  }

  /* 3) 화면 흔들림: 강타·카운터·다운 때만 (그때는 강하게) */
  var koUntil = 0;
  if (typeof window.shakeEl === 'function') {
    var _shake = window.shakeEl;
    window.shakeEl = function (el, hard) {
      try {
        if (el && el.id === 'stage') {
          var L = S.last;
          var strong = (L && now() - L.at < 500 && L.strong) || now() < koUntil || hard === 'down';
          if (!strong) return;                  /* 약타·잽에서는 흔들지 않는다 */
          return _shake.call(this, el, true);   /* 강타·다운은 항상 강하게 */
        }
      } catch (e) { }
      return _shake.apply(this, arguments);
    };
  }

  /* 4) 피격 포즈 2종 / 다운: 강타는 v99-heavy, 다운은 흔들림 허용 + 먼지 */
  if (typeof window.animateRig === 'function') {
    var _rig = window.animateRig;
    window.animateRig = function (host, act, ms) {
      var r = _rig.apply(this, arguments);
      try {
        if (act === 'ko') {
          koUntil = now() + 900;
          S.stats.kos++;
          var c = contactPx(host && host.id === 'fopp', 'jab');
          if (c) {
            burst(c.cx, c.foot - 4, { n: 14, pal: 'dust', up: true, spread: 2.4, speed: 190, life: 0.7, grav: 420, size: 6, drag: 3, lift: 110 });
            ring(c.cx, c.foot - 4, 8, Math.max(60, c.fw * 0.9), 0.4, 'rgba(240,220,180,.7)', 4);
          }
        }
        if (act === 'hurt') {
          var L = S.last;
          if (L && L.strong && now() - L.at < 300 && host) {
            var rg = host.querySelector('.rig.art');
            if (rg) { rg.classList.add('v99-heavy'); setTimeout(function () { rg.classList.remove('v99-heavy'); }, 560); }
          }
        }
      } catch (e) { }
      return r;
    };
    if (window.UI && UI.animateRig) UI.animateRig = window.animateRig;
  }

  /* 5) KO: 슬로모션 유지 + 줌인 + 집중선 (v9.8 fxKO 위에) */
  if (typeof window.fxKO === 'function') {
    var _ko = window.fxKO;
    window.fxKO = function (st) {
      var r = _ko.apply(this, arguments);
      try {
        if (!st || st.id !== 'stage') return r;
        var win = !!(window.M && M.result === 'win');
        slowmo(0.35);
        zoom(420);
        lines(win);
        word(st, win ? 'K.O.!' : 'K.O.', 50, 44, 'big ' + (win ? '' : 'bad'));
        var c = contactPx(!!win, 'hook');
        if (c) burst(c.x, c.y, { n: 20, pal: win ? 'perfect' : 'me', spread: 6.3, speed: 430, life: 0.6, grav: 320, size: 6, lines: 8 });
      } catch (e) { }
      return r;
    };
  }

  /* 시합 무대가 새로 그려질 때 캔버스·v9.8 레이어를 붙인다 */
  function attach() {
    var st = stage(); if (!st) return false;
    try { if (window.V98 && V98.attach) V98.attach(st); } catch (e) { }
    ensureSmear();
    if (S.quality !== 'off') sizeSmear();
    return true;
  }
  S.attach = attach;
  S._debug = function () {
    return { stop: S.lastStop, last: S.last, stats: JSON.parse(JSON.stringify(S.stats)),
      arcs: SM.arcs.length, canvas: !!(SM.cv && SM.cv.isConnected), quality: S.quality,
      word: document.querySelectorAll('.v99-word').length, zoom: !!(stage() && stage().classList.contains('v99-zoom')) };
  };
  var pend = 0;
  try {
    new MutationObserver(function () {
      if (pend) return;
      pend = requestAnimationFrame(function () { pend = 0; if (stage()) attach(); });
    }).observe(document.getElementById('app') || document.body, { childList: true, subtree: true });
    window.addEventListener('resize', sizeSmear);
  } catch (e) { }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach); else attach();
})();
