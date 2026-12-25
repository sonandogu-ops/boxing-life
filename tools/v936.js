/* v9.36 — 기초 공사 5종
   ① 서브 화면 통일(상점 · 지도 · 승급 · 인연 · 선수) ② 하단 탭 6/6 · 방패 글리프
   ③ 미트치기 스태미나 · 러시 타임 · 목표 보너스 ④ 소리 잠금 해제 ⑤ 보상형 광고 훅(스텁)
   v9.33 엔진과 v9.34 화면은 고치지 않고 감싸기만 한다. 새 저장값은 S.v936 안에만. */
(function () {
  'use strict';
  if (window.__v936 || !window.V933 || !window.V934 || !window.V936DATA) return;
  window.__v936 = true;

  var D = window.V936DATA, B = window.V933, V4 = window.V934, V = window.V936 = { DATA: D };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function comma(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function warn(w, e) { if (window.console) console.warn('[v936] ' + w, e); }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function saveNow() { try { save(); } catch (e) { warn('save', e); } }
  function url(list, id) { return D.basePath + D[list].filter(function (x) { return x.id === id; })[0].file; }
  V.url = url;
  function pic(src, cls) { return '<img class="' + cls + '" src="' + src + '" alt="" draggable="false">'; }

  /* 저장: 쓸 일이 생겼을 때만 만든다. 옛 세이브는 열기만 해서는 바뀌지 않는다 */
  function store() {
    if (!S.v936 || typeof S.v936 !== 'object') S.v936 = {};
    if (!S.v936.ad || typeof S.v936.ad !== 'object') S.v936.ad = {};
    return S.v936;
  }
  V.store = store;

  /* ======================================================================
     1. 하단 탭 6/6 그림 아이콘 · 방패 글리프
     ====================================================================== */
  var NAVIC = { home: 'nav-home', player: 'nav-player', fight: 'nav-match' };
  var _nav = V930U.navHTML;
  V930U.navHTML = function () {
    var h = _nav.apply(this, arguments);
    try {
      return h.replace(/(data-v930-tab="(\w+)"[^>]*>)<i class="v934-ic ln">[\s\S]*?<\/i>/g, function (a, head, k) {
        return NAVIC[k] ? head + pic(url('navIcons', NAVIC[k]), 'v934-ic') : a;
      });
    } catch (e) { warn('nav', e); return h; }
  };
  var OLD_GUARD = V4.url('glyphs', 'guard'), SHIELD = url('glyphs', 'guard-shield');

  /* ======================================================================
     2. 서브 화면 통일
     ====================================================================== */
  /* 장면 → 머리글 아이콘 */
  var SCENE = { shop: 'shop', map: 'map', player: '', v933bond: 'bond', v933prof: 'wardrobe', v933staff: 'quest' };
  function gl(inner) { return '<i class="v936-gl" aria-hidden="true">' + inner + '</i>'; }
  function line(d) { return gl('<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>'); }
  /* 짝이 되는 일러스트가 있으면 그림, 없으면 같은 프레임의 글리프 */
  var GL = {
    '🥊': gl(pic(V4.url('glyphs', 'glove'), '')), '🛡️': gl(pic(SHIELD, '')),
    '🎁': V4.ic('shop'), '🧊': V4.ic('rest'), '🏠': pic(url('navIcons', 'nav-home'), 'v934-ic'),
    '🥋': line('M8.500 3 4 6v5.500l3-1V21h10V10.500l3 1V6l-4.500-3L12 8zM7 15.500h10M12 15.500V21'),
    '👟': line('M5 5h5.500v6c2 1.500 4.700 2.200 7.500 3 1.700.500 2.500 1.700 2.500 4.500h-17C4.200 14 5 9.500 5 5zM10.500 8H8M10.500 11H8M3.800 16h16'),
    '💇': line('M5.500 11.500a6.500 7 0 0 1 13 0V14a6.500 6.500 0 0 1-13 0zM5.500 12c3 .2 5-1.400 5.800-3.700 1.300 2.400 4 3.700 7.200 3.700'),
    '🩹': line('M14.700 4.700 4.700 14.700a3.260 3.260 0 0 0 4.600 4.600l10-10a3.260 3.260 0 0 0-4.600-4.600zM9.700 9.700l4.600 4.600M12 10.300v.1M13.700 12h.1M12 13.700v.1M10.300 12h.1'),
    '✨': line('M11 4l1.900 5.600L18.500 11.500l-5.600 1.900L11 19l-1.900-5.600L3.500 11.500l5.600-1.900zM18.500 3.500v4M16.500 5.500h4M18.500 17v3.500M16.750 18.750h3.500'),
    '⚙️': line('M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.200 2.200M16.200 16.200l2.200 2.200M18.400 5.600l-2.200 2.200M7.800 16.200l-2.200 2.200'),
    '🎬': line('M4 9h16v10.500H4zM4 9l1-4.500 15 1.200M8.500 5 7.500 9M13.500 5.300 12.500 9'),
    '🏃': ''
  };
  GL['🏃'] = GL['👟'];
  var KEY = {}; Object.keys(GL).forEach(function (k) { KEY[k.replace(/\uFE0F/g, '')] = GL[k]; });
  function swap(root) {
    $$('.em, .em2, .gi-em', root).forEach(function (e) {
      if (e.firstElementChild || (e.closest && e.closest('.v8-rm'))) return;
      var h = KEY[e.textContent.replace(/\uFE0F/g, '').trim()]; if (!h) return;
      e.innerHTML = h; e.classList.add('v934-has');
      var box = e.parentNode; if (box && box.classList.contains('ic')) box.classList.add('v936-n');
    });
  }
  function dress(sc) {
    if (!sc || !sc.getAttribute) return;
    var k = sc.getAttribute('data-v930'); if (!(k in SCENE)) return;
    sc.classList.add('v936-dk');
    var t = $('.v7-scene-t', sc);
    if (t && !$('.v936-hi', t)) t.insertAdjacentHTML('afterbegin', k === 'player' ? pic(url('navIcons', 'nav-player'), 'v934-ic v936-hi') : V4.ic(SCENE[k]).replace('v934-ic', 'v934-ic v936-hi'));
    swap($('.v7-scene-body', sc));
    /* 잠긴 장비: '잠김' 배지가 따로 있으니 자물쇠 이모지는 뺀다 */
    $$('.v9s-tile .pr.lock', sc).forEach(function (e) { var n = e.firstChild; if (n && n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/^\s*🔒\s*/, ''); });
  }
  V.dress = dress;
  function dressTop() { var top = window.V7 && V7.stack[V7.stack.length - 1]; if (top) try { dress(top.el); } catch (e) { warn('dress', e); } }
  ['v7Open', 'v7Refresh'].forEach(function (fn) {
    var _o = window[fn];
    window[fn] = function () {
      var r = _o.apply(this, arguments);
      dressTop(); setTimeout(dressTop, 0);      /* v9.31 이 한 박자 늦게 끼워 넣는 카드까지 */
      return r;
    };
    if (UI[fn]) UI[fn] = window[fn];
  });

  /* 시트(승급 심사 · 인연 상세 · 뽑기 결과)는 열리는 즉시, 그려지기 전에 같은 옷을 입힌다 */
  function dressSheet() {
    var s = $('.v933-sheet:not(.v934-dark):not(.v936-dk)', OV); if (!s) return;
    s.classList.add('v936-dk');
    var h = $('h3', s);
    if (h && /승급 심사$/.test(h.textContent) && !h.firstElementChild) h.insertAdjacentHTML('afterbegin', V4.ic('ranking'));
    var bag = $('.bag .body', s); if (bag && !bag.firstElementChild) bag.innerHTML = pic(V4.url('glyphs', 'glove'), '');
  }
  if (window.MutationObserver) new MutationObserver(function () { try { dressSheet(); } catch (e) { warn('sheet', e); } }).observe(OV, { childList: true });

  /* ======================================================================
     3. 미트치기 — 스태미나 · 러시 타임 · 목표 보너스
     ====================================================================== */
  var R = V.MITT = {
    miss: 14, heal: 6, regen: 3,                    /* 놓침 -14 · 완벽 +6 · 1초에 +3 */
    tiredMs: 2500, back: 40, tight: 20,             /* 바닥나면 2.5초 동안 판정이 20ms 빡빡해지고, 40까지 저절로 돌아온다 */
    perfect: 9, good: 6, combo: 0.5,                /* 러시 충전: 완벽 9 · 좋음 6 + 콤보(최대 10)마다 0.5 */
    rushMs: 5000, mul: 2,
    money: 3000, stat: 0.2                          /* 목표 달성 보너스 — 게임 한 달에 한 번만(S.v936.mittAt) */
  };
  var M = B.mittView, g = null;
  V.mitt = function () { return g && { sta: g.sta, rush: g.rush, on: g.on > 0, tired: g.tired > 0, bonus: g.bonus, rushes: g.rushes }; };
  function fill(el, v) { v = Math.round(v); if (el._v !== v) { el._v = v; el.style.clipPath = 'inset(' + (100 - v) + '% 0 0 0)'; } }
  function text(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  function paint(el) {
    if (!g) return;
    fill(g.eSta, g.sta);
    fill(g.eRus, g.on ? (g.on - el) / R.rushMs * 100 : g.rush);
    if (g.on) text(g.eLeft, Math.max(0, Math.ceil((g.on - el) / 1000)) + '초');
  }
  /* el = 박자 시계(일시정지 · 앱 내림 동안 멈춘다) */
  function tick(el) {
    var dt = Math.max(0, el - g.at) / 1000; g.at = el;
    if (g.tired) {
      g.sta = cl(g.sta + R.back / (R.tiredMs / 1000) * dt, 0, 100);
      if (el >= g.tired) { g.tired = 0; g.st.classList.remove('tired'); }
    } else g.sta = cl(g.sta + R.regen * dt, 0, 100);
    if (g.on && el >= g.on) { g.on = 0; g.rush = 0; g.st.classList.remove('rushon'); }
    paint(el);
  }
  function startRush(el) {
    g.on = el + R.rushMs; g.rush = 100; g.rushes++;
    g.st.classList.add('rushon');
    sfx('level');
    try { V922.hitLayer('finish'); } catch (e) { }      /* 합성음 — 이미 깨어 있는 WebAudio 로 바로 울린다 */
    try { buzz(30); } catch (e) { }
  }

  var _pick = M.pick;
  M.pick = function () { return _pick.apply(this, arguments).split(OLD_GUARD).join(SHIELD); };
  var _open = M.open;
  M.open = function (rh) {
    g = null;
    var r = _open.apply(this, arguments);
    try {
      var st = $('.v934-mitt .st', OV), gi = $('.pad.p2 .gl', st);
      gi.setAttribute('src', SHIELD);
      $('.vg', st).insertAdjacentHTML('afterend', '<i class="v936-rush"></i>');
      $('.steps', st).insertAdjacentHTML('afterend', '<div class="v936-rib" aria-hidden="true"><span>러시 타임! 점수 ×' + R.mul + ' <em>5초</em></span></div><div class="v936-tired" role="status" aria-label="스태미나 바닥">숨이 차요 · 잠깐 판정이 빡빡해요</div>');
      g = { st: st, sta: 100, rush: 0, on: 0, tired: 0, at: 0, bonus: 0, rushes: 0, base: 0, eSta: $('.sta .tk i', st), eRus: $('.rus .tk i', st), eLeft: $('.v936-rib em', st), eScore: $('[data-m=score]', st), eAdd: $('[data-m=add]', st) };
      paint(0);
    } catch (e) { g = null; warn('mitt open', e); }
    return r;
  };
  var _sync = M.sync;
  M.sync = function () {
    var r = _sync.apply(this, arguments);
    if (g) { g.eSta._v = g.eRus._v = -1; paint(B.rhElapsed()); }      /* 원본이 그린 표시값을 실제 값으로 덮는다 */
    return r;
  };
  var _judge = M.judge;
  M.judge = function (rh, n, grade) {
    var r = _judge.apply(this, arguments);
    if (!g || !g.st.isConnected) return r;
    try {
      var el = B.rhElapsed(); tick(el);
      if (grade === 'miss') {
        if (!g.tired) {
          g.sta = Math.max(0, g.sta - R.miss);
          if (g.sta <= 0) { g.tired = el + R.tiredMs; g.st.classList.add('tired'); }
        }
      } else {
        var add = (grade === 'perfect' ? 100 : 60) + Math.min(rh.combo - 1, 10) * 10;      /* v9.34 의 점수식 그대로 */
        g.base += add;
        if (grade === 'perfect') g.sta = Math.min(100, g.sta + R.heal);
        if (g.on) { g.bonus += add * (R.mul - 1); text(g.eAdd, '+' + add * R.mul + ' (×' + R.mul + ')'); }
        else {
          g.rush = Math.min(100, g.rush + (grade === 'perfect' ? R.perfect : R.good) + Math.min(rh.combo, 10) * R.combo);
          if (g.rush >= 100) startRush(el);
        }
      }
      if (g.bonus) text(g.eScore, comma(g.base + g.bonus));
      paint(el);
    } catch (e) { warn('judge', e); }
    return r;
  };
  var _frame = M.frame;
  M.frame = function (rh, el) {
    var r = _frame.apply(this, arguments);
    if (g) tick(el);
    return r;
  };
  /* 숨이 찬 동안: 실제로 어긋난 시간에 20ms 를 더해 판정한다(정확한 타격은 그대로 완벽) */
  var _tap = B.rhTap;
  B.rhTap = function () {
    var rh = B.games().rh;
    if (!g || !g.tired || !rh || rh.done || rh.held) return _tap.apply(this, arguments);
    var el = B.rhElapsed(), best = null;
    rh.notes.forEach(function (n) { if (!n.g && (best === null || Math.abs(n.at - el) < Math.abs(best))) best = n.at - el; });
    if (best === null || Math.abs(best) > 240 - R.tight) return _tap.apply(this, arguments);
    var t0 = rh.t0;
    rh.t0 = t0 + (best >= 0 ? R.tight : -R.tight);
    try { return _tap.apply(this, arguments); } finally { rh.t0 = t0; }
  };
  /* 러시로 번 점수까지 더해 최고 점수(S.v934)를 남긴다 */
  var _close = M.close;
  M.close = function (rh) {
    var m = V4.store().mitt, was = num(m[rh.k]);
    V4.last = null;
    var r = _close.apply(this, arguments), x = V4.last;
    V.run = g ? { rushes: g.rushes, bonus: g.bonus } : null;
    if (x && g && g.bonus) {
      x.score += g.bonus; x.best = x.score > was;
      if (x.best) m[rh.k] = x.score;
    }
    g = null;
    return r;
  };
  var _fin = B.finishRhythm;
  B.finishRhythm = function (k, p, o, best, paid) {
    var x = V4.last, hit = !!(x && x.score >= x.goal), month = num(window.S ? S.months : 0);
    V.goal = null;
    if (x) {
      V.goal = { hit: hit, paid: !!paid, left: Math.max(0, x.goal - x.score), money: 0, stat: '', gain: 0, capped: false };
      if (hit && paid) {
        var st = B.RH.modes[k].main, b = num(S.stats[st]);
        addStat(st, R.stat * cl(1.1 - b / 100, 0.15, 1));      /* v9.33 훈련과 같은 체감 곡선 */
        V.goal.stat = st; V.goal.gain = S.stats[st] - b;
        /* 보너스 돈은 게임 한 달에 한 번만 — 같은 달에 또 넘겨도 점수·능력치만 오른다 */
        if (store().mittAt !== month) {
          store().mittAt = month;
          S.money = num(S.money) + R.money;
          V.goal.money = R.money;
        } else V.goal.capped = true;
      }
    }
    var r = _fin.apply(this, arguments);                       /* 저장은 원본이 한다 */
    if (hit) sfx('win');
    return r;
  };
  var _result = M.result;
  M.result = function () {
    var h = _result.apply(this, arguments), q = V.goal, u = V.run, add = '';
    V.goal = V.run = null;
    if (q) add += q.hit
      ? (q.paid
        ? (q.money
          ? '<div class="v936-goal" data-v936-goal="1"><b>목표 달성 보너스</b><span>₩' + comma(q.money) + ' · ' + STAT_NAMES[q.stat] + ' +' + (Math.round(q.gain * 100) / 100) + '</span></div>'
          : '<div class="v936-goal" data-v936-goal="1" data-v936-capped="1"><b>이번 달 보너스 수령 완료</b><span>' + STAT_NAMES[q.stat] + ' +' + (Math.round(q.gain * 100) / 100) + ' · 보너스 금액은 한 달에 한 번</span></div>')
        : '<div class="v936-goal off" data-v936-goal="0">목표를 넘겼어요. 연습이라 보너스는 없어요</div>')
      : '<div class="v936-goal off" data-v936-goal="0">목표까지 ' + comma(q.left) + '점 남았어요</div>';
    if (u && u.rushes) add += '<p class="v936-rushn">러시 타임 ' + u.rushes + '번 · 추가 점수 +' + comma(u.bonus) + '</p>';
    return add ? h.replace('<p class="gain">', function (m) { return add + m; }) : h;
  };

  /* ======================================================================
     4. 소리 잠금 해제
        손가락을 대는 순간(pointerdown · touchstart)은 모바일 브라우저가 '사용자 동작'으로 치지 않는다.
        떼는 순간(pointerup · touchend)과 click 에서도 깨워야 첫 터치부터 소리가 난다.
     ====================================================================== */
  function wake() {
    try { if (window.BGM && BGM.unlock) BGM.unlock(); } catch (e) { }      /* WebAudio resume() */
    try { SFX.unlock(); } catch (e) { }
  }
  V.wake = wake;
  ['pointerup', 'touchend', 'click'].forEach(function (ev) { document.addEventListener(ev, wake, { passive: true, capture: true }); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) wake(); });

  /* ======================================================================
     5. 보상형 광고 훅 — 지금은 스텁. SDK · 외부 호출 · 과금 없음
        나중에: AD_BRIDGE.use({ name: 'admob', isReady: fn, showRewarded: fn({placement}) → Promise<{ok, reason}> })
     ====================================================================== */
  var stub = { name: 'stub', isReady: function () { return false; }, showRewarded: function () { return Promise.resolve({ ok: false, reason: 'not_ready' }); } };
  if (!window.AD_BRIDGE) window.AD_BRIDGE = (function () {
    var ad = stub, busy = false;
    return {
      get provider() { return ad.name; },
      use: function (a) {
        if (!a || typeof a.showRewarded !== 'function' || typeof a.isReady !== 'function') return false;
        ad = { name: String(a.name || 'custom'), isReady: a.isReady.bind(a), showRewarded: a.showRewarded.bind(a) };
        return true;
      },
      isReady: function () { try { return !!ad.isReady(); } catch (e) { return false; } },
      /* 언제나 {ok, reason} 으로 끝난다(거절 · 예외 없음) */
      showRewarded: function (o) {
        if (busy) return Promise.resolve({ ok: false, reason: 'busy' });
        if (!this.isReady()) return Promise.resolve({ ok: false, reason: 'not_ready' });
        busy = true;
        return new Promise(function (res) { res(ad.showRewarded({ placement: String(o && o.placement || '') })); })
          .then(function (r) { return { ok: !!(r && r.ok === true), reason: String(r && r.reason || (r && r.ok === true ? 'rewarded' : 'closed')) }; },
            function (e) { return { ok: false, reason: 'error' }; })
          .then(function (r) { busy = false; return r; });
      }
    };
  })();

  var SLOT = 'bond_roulette';
  function today() { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  V.adUsed = function () { return !!(window.S && S.v936 && S.v936.ad && S.v936.ad[SLOT] === today()); };
  function adHTML() {
    var used = V.adUsed(), ready = AD_BRIDGE.isReady();
    return '<button type="button" class="v936-ad" data-v936-ad="' + SLOT + '" onclick="V936.adPull()"' + (used ? ' disabled' : '') + '>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="13" rx="2.500"/><path d="M10.200 8.800v5.400l4.600-2.700zM8.500 21h7"/></svg>' +
      (used ? '오늘 몫은 받았어요 · 내일 다시' : '광고 보고 무료 1회' + (ready ? '' : ' (준비 중)')) + '</button>';
  }
  /* 하루 한 번. 끝까지 봤다는 답(ok)을 받았을 때만 횟수를 쓰고 한 번 돌린다 */
  V.adPull = function () {
    if (!window.S || S.ended || B.spinning) return Promise.resolve(false);
    if (V.adUsed()) { toast('오늘 몫은 받았어요. 내일 다시 만나요', '룰렛'); return Promise.resolve(false); }
    var life = S;
    return AD_BRIDGE.showRewarded({ placement: SLOT }).then(function (r) {
      if (!r.ok) {
        toast(r.reason === 'not_ready' ? '광고는 아직 준비 중이에요. 이번 달 무료 뽑기를 먼저 써 보세요' : '광고를 끝까지 보면 한 번 돌릴 수 있어요', '룰렛');
        return false;
      }
      if (S !== life || V.adUsed() || B.spinning) return false;
      var d = S.v933, at = d.freeAt;
      d.freeAt = -1;                                           /* 이번 달 무료 뽑기와는 별개의 한 번 */
      var out = null;
      try { out = B.spin('free'); } finally { d.freeAt = at; }
      if (!out) return false;
      store().ad[SLOT] = today();
      saveNow();
      var b = $('[data-v936-ad]'); if (b) b.outerHTML = adHTML();
      return true;
    });
  };
  var _bond = V7SCENES.v933bond.html;
  V7SCENES.v933bond.html = function () {
    var h = _bond.apply(this, arguments), cut = '<div class="v933-card"><div class="v933-sec"><b>등급 확률';
    try { return h.replace(cut, function (m) { return adHTML() + m; }); } catch (e) { warn('ad', e); return h; }
  };
})();
