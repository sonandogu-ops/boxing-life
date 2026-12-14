/* =====================================================================
   assets/3d/r3d-wire.js — v10 3D 배선 (기능 플래그 ENABLE_3D 전용)
   · index.html 은 window.BOXING_FLAGS.ENABLE_3D === true 일 때만 three.js·r3d*.js·이 파일을
     내려받는다. 기본(2D) 실행에서는 3D 코드·에셋 요청이 하나도 생기지 않는다.
   · 위치·재력 지도는 2D( index.html 의 V99M )이고 이 파일과 무관하다.
   · 저장: S.v10 (선택 필드) = { render, q, fb }. BOX96- 코드·localStorage 키는 그대로.
   ===================================================================== */
(function () {
  'use strict';
  if (window.__v99wire) return;
  window.__v99wire = true;
  var V99D = window.V99D = { matchKey: null };
  var R3D = window.R3D || null;
  function $(s, r) { return (r || document).querySelector(s); }
  function vis(el) { if (!el || !el.isConnected) return false; var r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20; }
  function onTop(el) {
    if (!vis(el)) return false;
    var r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height * 0.55;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    var hit = document.elementFromPoint(x, y);
    return !!hit && (el.contains(hit) || hit.contains(el));
  }
  if (!R3D) return;

  /* ---------------- 3D 장면: 경기(링) · 상점 미리보기 · 집 · 로비 ---------------- */
  function freshLook(v, H) { var m = R3D.myLook(); if (H) H.set(m.look, m.gear); }
  function buildFor(k, cfg) {
    return function (v) {
      if (k === 'show') return R3D.buildShowcase(v, { pose: 'stance' });
      if (k.indexOf('fig:') === 0) return R3D.buildFigure(v, { pose: cfg.pose, yaw: cfg.yaw, dim: cfg.dim });
      if (k.indexOf('arena:') === 0) return R3D.buildArena(v, k.slice(6), arenaOpt());
    };
  }
  function mount(host, k, cfg, after) {
    return R3D.show(host, k, buildFor(k, cfg || {})).then(function (v) {
      if (!v) return null;
      try { if (after) after(v); } catch (e) { console.warn('[v10r]', e); }
      return v;
    });
  }

  /* ---------------- 경기 ---------------- */
  function arenaOpt() {
    var o = { title: '', oppName: '상대', headgear: false };
    try {
      o.title = compName(M.level); o.oppName = (M.opp && M.opp.name) || '상대'; o.headgear = !!M.headgear;
    } catch (e) { }
    return o;
  }
  function matchReset(v) {
    var key = (window.M && (M.opp && M.opp.name) + '|' + M.level + '|' + (M.startedAt || '') + '|' + (S && S.months)) || 'm';
    var F = v.fight;
    if (V99D.matchKey !== key) {
      V99D.matchKey = key;
      F.me.ko = F.op.ko = 0; F.me.cmd = F.op.cmd = null;
      v.introT = 0;
      var o = arenaOpt();
      var tierN = v.tier === 'world' ? 4 : v.tier === 'pro' ? 2 : 0;
      var L = R3D.lookFor(o.oppName, tierN);
      v.op.set(L.look, L.gear, { headgear: o.headgear, gloveCol: '#3b67b0', trunk: '#2d3e6e', trunkBand: '#f4ead6' });
      freshLook(v, v.me);
      v.me.set(v.me.look, v.me.gear, { headgear: o.headgear });
      if (o.title && v.setTitle) v.setTitle(o.title);
    }
    if (window.M && (M.finished || M.result) && !F.me.ko && !F.op.ko && M.method !== 'KO') {
      // 판정 끝: 이긴 쪽 만세
      if (M.result === 'win') v.me.setPose('win'); else if (M.result === 'loss') v.op.setPose('win');
    }
  }
  function curArena() { var c = R3D.current(); return c && c.key.indexOf('arena:') === 0 ? c : null; }
  function wrap(name, fn) {
    var orig = window[name];
    if (typeof orig !== 'function') return;
    window[name] = function () { var r = orig.apply(this, arguments); try { fn.apply(this, arguments); } catch (e) { } return r; };
  }
  wrap('v8Move', function (hostId, act, ms) {
    var v = curArena(); if (!v) return;
    var who = hostId === 'fme' ? 'me' : hostId === 'fopp' ? 'op' : null; if (!who) return;
    v.fight.act(who, act, ms);
  });
  wrap('v8Hit', function (stage, x, y, kind, grade) {
    var v = curArena(); if (!v) return;
    v.fight.hit(x < 50 ? 'me' : 'op', grade === 'perfect' || kind === 'upper' || kind === 'hook');
  });
  wrap('animateRig', function (host, act) {
    var v = curArena(); if (!v || !host) return;
    var who = host.id === 'fme' ? 'me' : host.id === 'fopp' ? 'op' : null; if (!who) return;
    if (act === 'ko') v.fight.ko(who);
    else if (act === 'hurt') v.fight[who].hurt = Math.max(v.fight[who].hurt, 0.3);
    else if (act === 'jab' || act === 'hook' || act === 'upper' || act === 'counter') v.fight.act(who, act, 320);
  });

  /* ---------------- 장면 고르기 (캔버스는 하나: 경기 > 상점 > 집 > 로비) ---------------- */
  function pick() {
    if (!R3D.on) return;
    // 1) 경기
    var st = $('.arena #stage');
    if (st && vis(st) && window.M && !(M.finished && !window.V96)) {
      var tier = R3D.arenaTier((window.M && M.level) || 1);
      return mount(st, 'arena:' + tier, {}, matchReset);
    }
    // 2) 장비 상점 미리보기 (G3.preview 를 입혀 본다)
    var fig = $('.v9s-fig') || $('.fit-rig');
    if (fig && vis(fig)) return mount(fig, 'show', {}, function (v) {
      var m = R3D.myLook(), g = {};
      for (var k in m.gear) g[k] = m.gear[k];
      try { if (G3.preview) { var slot = String(G3.preview).replace(/\d+$/, ''); g[slot] = G3.preview; } } catch (e) { }
      R3D.setShift(v, 0); v.hero.set(m.look, g); v.camera.fov = 30;
    });
    // 3) 집: 2D 방 그림 위에 캐릭터
    var rm = $('.v8-rm-stage');
    if (rm && onTop(rm)) {
      var slot2 = rm.querySelector('.r3d-fig');
      if (!slot2) { slot2 = document.createElement('div'); slot2.className = 'r3d-fig'; rm.insertBefore(slot2, rm.querySelector('.v8-rm-tier')); }
      return mount(slot2, 'fig:room', { pose: 'idle', yaw: -0.25, dim: 0.72 }, function (v) { freshLook(v, v.me); });
    }
    // 4) 로비: 2D 체육관 그림 위, 2D 캐릭터 자리에
    var hero = $('.v7-lobby .v7-hero');
    if (hero && onTop(hero)) return mount(hero, 'fig:lobby', { pose: 'idle', yaw: -0.3 }, function (v) { freshLook(v, v.me); });
    R3D.detach();
  }
  var pend = 0;
  function scanSoon() {
    if (pend) return;
    pend = requestAnimationFrame(function () { pend = 0; try { pick(); } catch (e) { console.warn('[v10r] pick', e); } });
  }
  V99D.scan = scanSoon;

  /* ---------------- 시작 ---------------- */
  function start() {
    if (!R3D.want()) return;
    R3D.boot().then(function (ok) {
      if (!ok) return;
      new MutationObserver(function () {
        // 경기 중엔 팝 텍스트가 자주 붙는다 → 무대가 바뀐 경우만 본다
        var c = R3D.current();
        if (c && c.key.indexOf('arena:') === 0 && c.host && c.host.isConnected && window.V96 && V96.live) return;
        scanSoon();
      }).observe(document.body, { childList: true, subtree: true });
      window.addEventListener('resize', scanSoon);
      scanSoon();
    });
  }
  R3D.onDisable = function () {
    document.querySelectorAll('.r3d-fig').forEach(function (e) { e.parentNode.removeChild(e); });
    try { if (typeof save === 'function') save(); } catch (e) { }
  };

  /* ---------------- 설정: 3D 그래픽 ---------------- */
  function setCard() {
    var o = (window.S && S.v10) || {};
    var mode = o.render === '2d' ? '2d' : o.render === '3d' ? '3d' : 'auto';
    var q = o.q || 'auto';
    function B(k, v, cur, label) { return '<button type="button" class="' + (cur === v ? 'on' : '') + '" onclick="V99D.set(\'' + k + '\',\'' + v + '\')">' + label + '</button>'; }
    return '<div class="card r3d-set" id="r3dset"><div class="lbl">3D 캐릭터 · 링</div>' +
      '<div class="xs muted">' + (R3D.on ? '캐릭터·시합을 3D로 그리는 중 · ' + (R3D.stats.fps ? R3D.stats.fps + 'fps · ' : '') + '품질 ' + R3D.q :
        (R3D.reason === 'nowebgl' ? '이 기기는 WebGL2가 없어 2D로 보여요' : R3D.reason.indexOf('auto') === 0 || o.fb ? '기기가 버거워해서 2D로 바꿨어요' : '2D 화면')) + '</div>' +
      '<div class="seg">' + B('render', 'auto', mode, '자동') + B('render', '3d', mode, '3D') + B('render', '2d', mode, '2D') + '</div>' +
      '<div class="seg">' + B('q', 'auto', q, '품질 자동') + B('q', 'low', q, '가볍게') + B('q', 'mid', q, '보통') + B('q', 'high', q, '선명하게') + '</div>' +
      '<div class="xs muted" style="margin-top:6px">배경·집·지도는 늘 2D 일러스트예요. 주소 끝에 <b>?render=2d</b> 를 붙이면 캐릭터·시합도 2D로 열려요.</div></div>';
  }
  V99D.set = function (k, val) {
    if (!window.S) return;
    S.v10 = S.v10 || {};
    if (k === 'render') { S.v10.render = val; if (val !== '2d') S.v10.fb = 0; }
    if (k === 'q') { S.v10.q = val; if (R3D.on) R3D.setQuality(val === 'auto' ? R3D.pickQuality() : val); }
    try { save(); } catch (e) { }
    if (k === 'render') {
      if (val === '2d') R3D.disable();
      else if (!R3D.on) { location.reload(); return; }
    }
    var c = $('#r3dset'); if (c) c.outerHTML = setCard();
  };
  if (window._v7R && typeof _v7R.set === 'function') {
    var _set = _v7R.set;
    _v7R.set = function () {
      var r = _set.apply(this, arguments);
      try {
        var lbls = document.querySelectorAll('.card .lbl');
        for (var i = 0; i < lbls.length; i++) {
          if (lbls[i].textContent.indexOf('시합 · 진행') >= 0 && !$('#r3dset')) { lbls[i].parentNode.insertAdjacentHTML('afterend', setCard()); break; }
        }
      } catch (e) { }
      return r;
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
