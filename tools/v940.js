/* v9.40 — 시합 화면 · 선수 XP · 1장 가이드
   ① 시합: 둘이 마주 보고, 주먹은 늘 상대 쪽으로. 판정 · 속도 · 저장은 원본 그대로 두고 그리는 층만 바꾼다
   ② 선수 XP → 레벨업(SP · 장려금 · 칭호)   ③ 미니게임 첫 플레이 가이드 + "?" 다시 보기
   모두 원본을 감싸기만 한다. 새 저장값은 S.v940 안에만. */
(function () {
  'use strict';
  if (window.__v940 || !window.V96 || !window.V922 || !window.V932 || !window.V933 || !window.V938) return;
  window.__v940 = true;

  var V = window.V940 = { ver: '9.40.0' };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function warn(w, e) { if (window.console) console.warn('[v940] ' + w, e); }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function saveNow() { try { save(); } catch (e) { warn('save', e); } }
  function safely(w, f) { try { return f(); } catch (e) { warn(w, e); } }
  function html(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function css(e, k, v) { if (e['__' + k] !== v) { e['__' + k] = v; e.style.setProperty(k, v); } }
  function text(e, v) { if (e && e.__t !== v) { e.__t = v; e.textContent = v; } }
  function attr(e, k, v) { if (e.getAttribute(k) !== v) e.setAttribute(k, v); }
  /* 가이드가 시계를 멈추는 동안에도 이 층은 진짜 시계로 돈다 */
  var W = window, _raf = W.requestAnimationFrame, _st = W.setTimeout, _ct = W.clearTimeout, _pn = performance.now;
  function real() { return _pn.call(performance); }
  function later(f, ms) { return _st.call(W, f, ms); }

  /* ======================================================================
     0. 저장 — S.v940 = { v, xp, lv, paid, titles[], guides{}, ch }
        paid: 보상을 이미 준 마지막 레벨(불러와도 두 번 주지 않는다) · ch: XP를 준 마지막 챕터
     ====================================================================== */
  function chapterNow() { try { return num(v93ChapterIdx()); } catch (e) { return 0; } }
  function ck() {
    var s = W.S; if (!s) return null;
    var d = s.v940;
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = s.v940 = { v: 1, xp: 0, lv: 1, paid: 1, titles: [], guides: {}, ch: chapterNow() };
    d.xp = Math.max(0, Math.floor(num(d.xp)));
    d.paid = Math.max(1, Math.floor(num(d.paid)));
    if (!Array.isArray(d.titles)) d.titles = [];
    if (!d.guides || typeof d.guides !== 'object') d.guides = {};
    d.ch = Math.max(0, num(d.ch));
    d.lv = V.levelForXp(d.xp);
    return d;
  }
  V.state = ck;

  /* ======================================================================
     1. 선수 XP — 수치는 여기 한 곳
     ====================================================================== */
  V.XP = {
    train: { big: 30, succ: 20, fail: 10, perfect: 5 },      /* 훈련 결과별 · 미니훈련 PERFECT 덤 */
    mitt: { base: 15, acc: 15 },                             /* 미트치기(AP 쓴 판만) = base + 정확도 × acc */
    match: { win: 90, ko: 30, loss: 35, draw: 45, spar: 15 },
    chapter: 80,
    curve: { first: 60, step: 30, max: 99 },                 /* Lv.n → n+1 에 first + step × (n-1) */
    reward: { sp: 1, per: 2000, min: 5000, max: 15000 }      /* 레벨마다 SP · 장려금 */
  };
  V.TITLES = { 5: '링의 새싹', 10: '강철 가드', 15: '필살의 달인', 20: '체육관의 간판', 25: '사각의 지배자', 30: '챔피언의 품격', 40: '살아 있는 전설', 50: '링 위의 계절' };
  /* Lv.lv 에 닿는 데 드는 누적 XP */
  V.xpForLevel = function (lv) { var c = V.XP.curve, n = Math.max(0, lv - 1); return c.first * n + c.step * n * (n - 1) / 2; };
  V.levelForXp = function (xp) {
    var lv = 1; xp = num(xp);
    while (lv < V.XP.curve.max && xp >= V.xpForLevel(lv + 1)) lv++;
    return lv;
  };
  V.rewardFor = function (lv) { var r = V.XP.reward; return { sp: r.sp, money: cl(lv * r.per, r.min, r.max), title: V.TITLES[lv] || '' }; };
  V.progress = function () {
    var d = ck(); if (!d) return null;
    var a = V.xpForLevel(d.lv), b = V.xpForLevel(d.lv + 1);
    return { lv: d.lv, xp: d.xp, into: d.xp - a, need: b - a, pct: d.lv >= V.XP.curve.max ? 100 : cl((d.xp - a) / (b - a) * 100, 0, 100) };
  };
  V.addXp = function (n, why) {
    var d = ck(); n = Math.round(num(n)); if (!d || n <= 0) return 0;
    d.xp += n; d.lv = V.levelForXp(d.xp);
    V.last = { n: n, why: why || '' };
    settle(d); saveNow(); lobbyBar();
    return n;
  };
  var pop = null;                                                /* 아직 보여 주지 않은 레벨업(여러 단계면 한 장으로 묶는다) */
  function settle(d) {
    while (d.paid < d.lv) {
      var lv = d.paid + 1, r = V.rewardFor(lv);
      d.paid = lv;
      S.money = num(S.money) + r.money;
      if (V922.api && V922.api.grant) V922.api.grant(r.sp, '선수 Lv.' + lv);
      if (r.title && d.titles.indexOf(r.title) < 0) d.titles.push(r.title);
      if (!pop) pop = { from: lv - 1, sp: 0, money: 0, titles: [] };
      pop.lv = lv; pop.sp += r.sp; pop.money += r.money; if (r.title) pop.titles.push(r.title);
    }
  }
  function busy() {
    var g = V933.games() || {};
    return !!(V96.live || guide || (W.G2 && G2.view === 'match' && $('.arena.v940')) || g.rh || g.tr || $('.v93mg, .v914mg, .v926tg, #v7res.on, .v7-res.on, .v931-decide, #cine.on, .v938-cut'));
  }
  function showPop() {
    if (!pop || busy() || $('.v940-lvup')) return;
    var p = pop, at = real(), e = document.createElement('div'); pop = null;
    e.className = 'v940-lvup'; e.setAttribute('data-v940-lvup', p.lv); e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', '레벨 업');
    e.innerHTML = '<div class="cd"><i class="rays"></i><h2>Lv.UP!</h2><p class="lv">Lv.' + p.from + ' → <b>Lv.' + p.lv + '</b></p>' +
      '<div class="gt"><div><small>스킬 포인트</small><b>SP +' + p.sp + '</b></div><div><small>장려금</small><b>₩' + p.money.toLocaleString() + '</b></div></div>' +
      p.titles.map(function (t) { return '<div class="tt">새 칭호를 얻었다<b>' + html(t) + '</b></div>'; }).join('') +
      '<button type="button" class="v940-btn">좋아!</button></div>';
    /* 결과를 연타하던 손가락이 팝업까지 넘기지 않게 0.6초 잠근다 */
    e.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (real() - at < 600 || !(ev.target.closest('.v940-btn') || ev.target === e)) return;
      e.remove(); sfx('tap');
    });
    document.body.appendChild(e); sfx('level');
  }

  /* 로비: 이름 · 등급 아래 남는 틈에만 얹는다(자리를 밀지 않는다) */
  function lobbyBar() {
    var me = $('.v7-lobby .v7-me'), p = me && V.progress(); if (!p) return;
    var b = $('.v940-xp', me);
    if (!b) {
      b = document.createElement('span'); b.className = 'v940-xp'; b.innerHTML = '<b></b><i><em></em></i>'; me.appendChild(b);
      var t = $('.v7-me-t', me); if (t) b.style.left = t.offsetLeft + 'px';
    }
    text($('b', b), 'Lv.' + p.lv);
    $('em', b).style.width = p.pct.toFixed(1) + '%';
    attr(b, 'title', '선수 XP ' + p.into + ' / ' + p.need); attr(b, 'data-v940-xp', p.lv + ':' + Math.round(p.pct));
  }
  function profileCard() {
    var w = $('.v933-prof'), p = w && V.progress(); if (!p) return;
    var e = $('.v940-prof', w), d = ck();
    var h = '<div class="r"><b>선수 Lv.' + p.lv + '</b><span>XP ' + p.into + ' / ' + p.need + '</span></div><div class="bar"><i style="width:' + p.pct.toFixed(1) + '%"></i></div>' +
      '<div class="ts">' + d.titles.map(function (t) { return '<span>' + html(t) + '</span>'; }).join('') + nextTitle(d.lv) + '</div>';
    if (!e) {
      e = document.createElement('div'); e.className = 'v940-prof';
      var a = $('.v933-preview', w); if (a) a.insertAdjacentElement('afterend', e); else w.insertBefore(e, w.firstChild);
    }
    if (e.__h !== h) { e.__h = h; e.innerHTML = h; }
  }
  function nextTitle(lv) {
    var k = Object.keys(V.TITLES).map(Number).filter(function (n) { return n > lv; })[0];
    return k ? '<span class="no">Lv.' + k + ' · ' + html(V.TITLES[k]) + '</span>' : '';
  }

  /* 적립 — 훈련 · 미트 · 시합 · 챕터 */
  var _sar = W.showActionResult;
  W.showActionResult = function (res) {
    safely('train', function () {
      var t = res && !res.__v940 && (W.TRAININGS || {})[res.tid];
      if (!t || !t.eff || !Object.keys(t.eff).length) return;
      res.__v940 = 1;
      var x = V.XP.train;
      V.addXp((res.grade === 'big' ? x.big : res.grade === 'succ' ? x.succ : x.fail) + (res.game && res.game.trust >= 2 ? x.perfect : 0), '훈련');
    });
    return _sar.apply(this, arguments);
  };
  if (UI.showActionResult) UI.showActionResult = W.showActionResult;
  var _fr = V933.finishRhythm;
  V933.finishRhythm = function () {
    var r = _fr.apply(this, arguments);
    safely('mitt', function () { var l = V933.lastRhythm, x = V.XP.mitt; if (l && l.paid) V.addXp(x.base + x.acc * cl(num(l.acc), 0, 1), '미트치기'); });
    return r;
  };
  var _fm = W.finishMatch;
  W.finishMatch = function () {
    safely('match', function () {
      var m = W.M, x = V.XP.match; if (!m || m.__v940) return;
      m.__v940 = 1;
      V.addXp(m.tutorial ? x.spar : m.result === 'win' ? x.win + (m.method === 'KO' ? x.ko : 0) : m.result === 'loss' ? x.loss : x.draw, '시합');
    });
    return _fm.apply(this, arguments);
  };
  if (UI.finishMatch) UI.finishMatch = W.finishMatch;
  function chapterXp() {
    var d = ck(), c = d ? chapterNow() : 0; if (!d || c <= d.ch) return;
    var n = c - d.ch; d.ch = c; V.addXp(n * V.XP.chapter, '챕터');
  }

  /* ======================================================================
     2. 시합 — 선수 그림
        원화마다 보는 방향이 다르다. 여기서 '오른쪽을 보는' 그림으로 맞춘 뒤 상대 칸만 CSS 로 통째로 뒤집으므로
        내 주먹은 오른쪽(상대), 상대 주먹은 왼쪽(나)으로만 나간다
     ====================================================================== */
  var POSES = ['guard', 'jab', 'cross', 'weave'], ART = 'assets/v940/fight/';
  /* 원화가 왼쪽을 보는 것 — 뒤집어 쓴다 (guard 는 모두 오른쪽 · v9.57 cross v2 는 원래 오른쪽을 보므로 제외) */
  function facesLeft(outfit, pose) { return pose === 'jab' || (pose === 'weave' && outfit !== 't2'); }
  function layer(pose, flip, imgs) {
    return '<div class="lay' + (flip ? ' f' : '') + '" data-p="' + pose + '">' + imgs.map(function (i) {
      return '<img src="' + i[0] + '"' + (i[1] ? ' class="' + i[1] + '"' : '') + ' alt="" draggable="false">';
    }).join('') + '</div>';
  }
  /* 내 선수도 상대도 같은 순서로 쌓는다: 몸 원화 → (옷) → 피격 표정. 표정은 눈 · 입만 덮고 턱선은 건드리지 않는다 */
  function figure(base, hurt, left, wear) {
    return POSES.map(function (p) {
      var a = [[base(p), 'bs']];
      if (wear) a.push([wear(p), 'wr']);
      if (p === 'guard') a.push([ART + 'hurt-' + hurt + '.webp', 'ht']);
      return layer(p, left(p), a);
    }).join('');
  }
  function meLayers(o, tone) {
    var own = !!V932.POSE_OUTFITS[o], b = own ? o : 't2';       /* 포즈 원화가 없는 의상은 같은 색 링 경기복을 덧입힌다 */
    return figure(function (p) { return V932.DIR + p + '-' + b + '-' + tone + '.webp'; }, b + '-' + tone, function (p) { return facesLeft(b, p); },
      own ? null : function (p) { return ART + 'wear-' + o + '-' + p + '.webp'; });
  }
  function opLayers(id) {
    return figure(function (p) { return ART + id + '-' + p + '.webp'; }, id, function () { return true; });
  }
  var TRAIL = '<svg class="tr" viewBox="0 0 415 600" aria-hidden="true"><path class="s" d="M150 214 Q290 190 412 208 Q300 214 168 246Z" fill="#fff6d8"/><path class="s" d="M196 232 Q310 216 404 224 Q300 232 206 246Z" fill="#ffd36a"/>' +
    '<path class="h" d="M-6 258 Q38 330 168 322 Q62 316 18 246Z" fill="#fff" opacity=".85"/><path class="u" d="M250 420 Q372 380 398 232 Q352 344 246 392Z" fill="#fff" opacity=".85"/></svg>' +
    '<svg class="sw" viewBox="0 0 100 100" aria-hidden="true"><g fill="#d8f1ff" stroke="#4a7ea6" stroke-width="3"><path d="M20 34q-13-3-16-16 15 1 16 16z"/><path d="M42 18q-9-7-6-18 12 7 6 18z"/><path d="M14 66q-11 4-14-4 8-6 14 4z"/></g></svg>';
  function dress(f, me) {
    var an = $('.art-anim', f); if (!an) return null;
    var rig = $('.rig.art', f), id, key;
    if (me) key = (rig.getAttribute('data-v932-outfit') || 't1') + '|' + (rig.getAttribute('data-v932-tone') || 'md');
    else {
      id = String((W.M && M.rival && M.rival.img) || 'opp-a').replace(/^.*\//, '').replace(/\.\w+$/, '');
      key = ['opp-a', 'rival-a', 'rival-b'].indexOf(id) >= 0 ? id : 'opp-a';
    }
    var r = $('.v940-rig', an);
    if (r && r.__key === key) return r;
    if (r) r.remove();
    r = document.createElement('div'); r.className = 'v940-rig'; r.__key = key; r.setAttribute('data-pose', 'guard'); r.setAttribute('data-act', 'idle'); r.setAttribute('data-who', me ? 'me' : 'op');
    r.innerHTML = '<i class="sh"></i><div class="bd">' + (me ? meLayers(key.split('|')[0], key.split('|')[1]) : opLayers(key)) + TRAIL + '<i class="fist"></i></div>';
    an.appendChild(r);
    var g = $('.lay[data-p="guard"] img', r), on = function () { an.classList.add('v940-on'); };
    if (g.complete && g.naturalWidth) on(); else g.addEventListener('load', on);     /* 첫 장을 읽기 전엔 옛 그림을 둔다 */
    return r;
  }
  function act(r, pose, a, face) {
    attr(r, 'data-pose', pose); attr(r, 'data-face', face ? 'hurt' : '');
    if (r.getAttribute('data-act') !== a) r.setAttribute('data-act', a);
  }
  function again(r) { var a = r.getAttribute('data-act'); r.setAttribute('data-act', ''); void r.offsetWidth; r.setAttribute('data-act', a); }

  /* 상태 → 포즈 */
  var F = { me: {}, op: {} };
  function hurtOn(k, ms) { F[k].hurt = real() + ms; F[k].kick = 1; }
  var ACT = { jab: ['jab', 'jab'], hook: ['cross', 'hook'], upper: ['cross', 'upper'], counter: ['cross', 'hook'] };
  function pose(k, R) {
    var x = F[k], t = real(), me = k === 'me', s = R && R[k];
    if (M.finished && (M.result === 'win') !== me && M.method === 'KO') return ['guard', 'down', 1];
    if (x.hurt > t) return ['guard', 'hurt', 1];
    if (M.finished) return ['guard', M.result === (me ? 'win' : 'loss') ? 'win' : 'idle', 0];
    if (s) {
      if (s.stunT > R.w && !(me && s.punch)) return ['guard', 'stun', 1];
      if (me) {
        if (V96.duckOn || s.weaveT > R.w) return ['weave', 'weave', 0];
        if (s.punch) return ACT[s.punch.cmd].concat(0);
        if (s.guard) return ['guard', 'block', 0];
      } else {
        if (s.windup) { x.cmd = s.windup.cmd; x.end = s.windup.at + 0.2; if (s.windup.at - R.w > 0.11) return ['guard', 'wind', 0]; }
        if (x.end > R.w && x.end - R.w < 0.34) return ACT[x.cmd].concat(0);
        if (x.sway > t) return ['weave', 'weave', 0];
        if (s.guardT > R.w) return ['guard', 'block', 0];
        if (s.danger) return ['guard', 'wind', 0];
      }
    } else if (x.mv > t) return ACT[x.cmd].concat(0);
    return ['guard', 'idle', 0];
  }
  V.pose = function () { return { me: pose('me', V96.R), op: pose('op', V96.R) }; };

  /* 주먹 · 피격 신호 */
  var _mv = W.v8Move;
  W.v8Move = function (host, a, ms) {
    var r = _mv.apply(this, arguments), x = F[host === 'fme' ? 'me' : 'op'];
    if (ACT[a]) { if (!V96.R || !V96.live) { x.cmd = a; x.mv = real() + Math.max(260, num(ms)); } x.fresh = 1; }
    return r;
  };
  var _ar = W.animateRig;
  if (_ar) W.animateRig = function (host, a, ms) {
    if (a === 'hurt' && host && (host.id === 'fme' || host.id === 'fopp')) hurtOn(host.id === 'fme' ? 'me' : 'op', Math.max(300, Math.min(520, num(ms) || 340)));
    return _ar.apply(this, arguments);
  };

  /* 골든 임팩트 — 노란 별 한 장을 돌려쓴다. 불꽃 알갱이는 v9.8 캔버스가 이미 뿌리므로 더 얹지 않는다 */
  function starPath(n, a, b) {
    var d = '', i, r, t;
    for (i = 0; i < n * 2; i++) { r = i % 2 ? b * (i % 4 === 1 ? 1 : 0.8) : a * (i % 4 ? 0.7 : 1); t = Math.PI * i / n - 0.35; d += (i ? 'L' : 'M') + (Math.cos(t) * r).toFixed(1) + ' ' + (Math.sin(t) * r).toFixed(1); }
    return d + 'Z';
  }
  var STAR = '<svg viewBox="-100 -100 200 200" aria-hidden="true"><ellipse rx="50" ry="74" fill="none" stroke="#ffdf86" stroke-width="7" opacity=".85"/><path d="' + starPath(11, 98, 30) + '" fill="#ffb52e"/><path d="' + starPath(9, 70, 24) + '" fill="#ffe27a"/><path d="' + starPath(8, 40, 18) + '" fill="#fffbe6"/></svg>';
  function contact(onOpp, kind) { try { return V98.api.contact(onOpp, kind === 'guard' ? 'guard' : 'hook'); } catch (e) { return null; } }
  function impact(st, onOpp, kind, grade) {
    var c = contact(onOpp, kind); if (!c) return;
    var e = $('.v940-hit', st), big = grade === 'perfect' || kind === 'upper';
    if (!e) { e = document.createElement('div'); e.className = 'v940-hit'; e.innerHTML = STAR; st.appendChild(e); }
    e.className = 'v940-hit' + (big ? ' big' : kind === 'jab' ? ' sm' : ''); void e.offsetWidth;
    e.style.left = c.x.toFixed(1) + 'px'; e.style.top = c.y.toFixed(1) + 'px'; e.setAttribute('data-on', onOpp ? 'op' : 'me');
    e.classList.add('go');
    e.__by = $((onOpp ? '#fme' : '#fopp') + ' .v940-rig', st); e.__till = real() + 150;
  }
  /* 별은 때린 글러브 끝에 붙는다 — 주먹이 뻗는 동안만 따라가고 그 뒤엔 그 자리에 남는다 */
  function follow(st) {
    var e = $('.v940-hit.go', st), r = e && e.__by; if (!r || e.__till < real()) return;
    if (['jab', 'hook', 'upper'].indexOf(r.getAttribute('data-act')) < 0) return;
    var b = $('.fist', r).getBoundingClientRect(), s = st.getBoundingClientRect(); if (!s.width) return;
    e.style.left = (b.left + b.width / 2 - s.left).toFixed(1) + 'px'; e.style.top = (b.top + b.height / 2 - s.top).toFixed(1) + 'px';
  }
  /* v9.8 캔버스의 네모 조각 · 굵은 막대가 얼굴 위에서 깨진 픽셀처럼 보였다
     → 이 화면의 캔버스에서만 둥근 알갱이 · 가는 선으로 그리고, 두 선수의 얼굴 위에는 그리지 않는다 */
  var faces = [];
  function soften(st) {
    var c = $('.v98-fx', st), x = c && c.getContext('2d'); if (!x || x.__v940) return;
    x.__v940 = 1;
    var skip = false, line = x.lineTo;
    /* v9.44 — 파티클 하나마다 getTransform()(새 DOMMatrix) 와 clientWidth(레이아웃 읽기)를 다시 읽던 것을 캐시한다.
       행렬은 이 ctx 의 행렬을 바꾸는 메서드가 불렸을 때만, 비율은 캔버스 폭·창 폭이 바뀔 때만 다시 읽는다. 결과 픽셀은 같다. */
    var dirty = true, ma = 1, mb = 0, mc = 0, md = 1, me = 0, mf = 0, ratio = 1, rw = -1, rww = -1;
    ['setTransform', 'resetTransform', 'translate', 'rotate', 'scale', 'transform', 'save', 'restore'].forEach(function (k) {
      var o = x[k]; if (typeof o !== 'function') return;
      x[k] = function () { dirty = true; return o.apply(this, arguments); };
    });
    var onFace = function (px, py) {
      if (dirty) { var m = x.getTransform(); ma = m.a; mb = m.b; mc = m.c; md = m.d; me = m.e; mf = m.f; dirty = false; }
      var w = c.width, iw = W.innerWidth;
      if (w !== rw || iw !== rww) { rw = w; rww = iw; ratio = w / (c.clientWidth || w) || 1; }
      var X = (ma * px + mc * py + me) / ratio, Y = (mb * px + md * py + mf) / ratio;
      return faces.some(function (f) { var u = (X - f[0]) / f[2], v = (Y - f[1]) / f[3]; return u * u + v * v < 1; });
    };
    x.fillRect = function (a, b, w, h) {
      var px = a + w / 2, py = b + h / 2; if (onFace(px, py)) return;
      x.beginPath(); x.arc(px, py, Math.min(3, Math.max(1, Math.min(w, h) * 0.45)), 0, 6.2832); x.fill();
    };
    x.moveTo = function (a, b) { skip = onFace(a, b); if (!skip) { x.lineWidth = 1.6; x.lineCap = 'round'; CanvasRenderingContext2D.prototype.moveTo.call(x, a, b); } };
    x.lineTo = function (a, b) { if (!skip && !onFace(a, b)) line.call(x, a, b); };
  }
  var _hit = W.v8Hit, onMeAt = -1e9;
  W.v8Hit = function (st, x, y, kind, grade) {
    var r = _hit.apply(this, arguments);
    if (st && st.id === 'stage' && st.closest('.v940')) safely('impact', function () {
      var onOpp = x >= 50;
      if (!onOpp) onMeAt = real();
      F[onOpp ? 'me' : 'op'].top = real() + 320;
      if (kind !== 'guard') impact(st, onOpp, kind, grade);
    });
    return r;
  };
  /* v9.22 의 묵직한 타격 불꽃은 내가 맞았을 때도 상대 쪽에서 터졌다 → 맞은 쪽으로 옮긴다 */
  if (W.V98 && V98.api) ['burst', 'ring'].forEach(function (k) {
    var o = V98.api[k], fx = 0, fy = 0, t = -1;
    V98.api[k] = function (x, y, p) {
      var a = Array.prototype.slice.call(arguments);
      if (real() - onMeAt < 40 && (k === 'ring' ? num(arguments[6]) === 5 && num(arguments[3]) >= 48 : p && p.pal === 'perfect' && p.speed === 430)) {
        var c = contact(false, 'hook'); if (c) { a[0] = c.x; a[1] = c.y; if (k === 'burst') a[2] = Object.assign({}, p, { dir: -1 }); }
      }
      return o.apply(this, a);
    };
  });
  /* v9.31 궤적 · 충격파는 고정 좌표에 그려 상대 펀치의 시작점이 뒤집혔다 → 기록은 남기고 좌표만 맞은 자리로 바로잡는다 */
  if (W.V931) ['arc', 'shock', 'spark'].forEach(function (k) {
    var o = V931[k]; if (typeof o !== 'function') return;
    V931[k] = function (st, x, y) {
      var a = Array.prototype.slice.call(arguments), off = V931.fxOff;
      if (!st || !st.closest || !st.closest('.v940')) return o.apply(this, a);
      if (k === 'arc') V931.fxOff = true;                       /* 궤적은 선수 그림에 붙은 잔상이 대신한다 */
      else safely('fx', function () {
        var c = contact(real() - onMeAt > 60, 'hook'), b = st.getBoundingClientRect();
        if (c && b.width) { a[1] = c.x / b.width * 100; a[2] = c.y / b.height * 100; }
      });
      try { return o.apply(this, a); } finally { V931.fxOff = off; }
    };
  });
  var _pt = W.popText;
  W.popText = function (h, t) {
    if (h && h.id === 'stage' && t === '휙!') F.op.sway = real() + 340;       /* 내 주먹이 빗나가면 상대가 몸을 뺀 것 */
    return _pt.apply(this, arguments);
  };

  /* ---------------------------------------------------------------- 판 · 상단 바 */
  var IC = {
    jab: '<svg viewBox="0 0 24 24"><path d="M3 8h5M3 16h5M8 12h12M14 6l6 6-6 6"/></svg>',
    hook: '<svg viewBox="0 0 24 24"><path d="M4 19c0-8 5-11 14-11M13 3l6 5-6 5"/></svg>',
    upper: '<svg viewBox="0 0 24 24"><path d="M12 21V4M5 10.500 12 3.500l7 7"/></svg>',
    guard: '<svg viewBox="0 0 24 24"><path d="M12 2.800 20 6v6c0 5-3.500 8-8 9.500C7.500 20 4 17 4 12V6zM8.500 11.800l2.700 2.700 4.600-5"/></svg>'
  };
  function hudHTML() {
    function side(c, n, w, l) { return '<div class="s ' + c + '"><div class="n"><b>' + html(n) + '</b><em>' + num(w) + '승 ' + num(l) + '패</em></div><div class="hp"><i></i></div><div class="st"><i></i></div></div>'; }
    var r = M.opp.rec || {};
    return '<div class="v940-hud" id="v940hud"><div class="in">' + side('me', S.name, S.wins, S.losses) + '<div class="c"><b>0:40</b><span>R1</span></div>' + side('op', M.opp.name || '연습 상대', r.w, r.l) + '</div>' +
      '<div class="pl"><button type="button" class="au" data-nosfx="1" onclick="UI.toggleAuto()"><span><i></i>AUTO</span></button>' +
      '<button type="button" class="sk" data-nosfx="1" onclick="UI.skipRound()"><span><svg viewBox="0 0 10 10"><path d="M0 0l6 5-6 5zM7 0h2.500v10H7z"/></svg>스킵</span></button>' + qBtn('match') + '</div></div>';
  }
  var _shell = W.fighterShell;
  W.fighterShell = function () {
    var h = _shell.apply(this, arguments);
    F = { me: {}, op: {} };
    return safely('shell', function () {
      return h.replace('<div class="arena"><div class="arena-inner">', '<div class="arena v940" data-v940-tray="pad"><div class="arena-inner">' + hudHTML());
    }) || h;
  };
  var H = null;
  function hud(a) {
    var e = $('#v940hud', a); if (!e) return;
    if (!H || H.e !== e) H = { e: e, mh: $('.me .hp i', e), ms: $('.me .st i', e), oh: $('.op .hp i', e), os: $('.op .st i', e), t: $('.c b', e), r: $('.c span', e), au: $('.au', e) };
    var R = V96.R, x = V922.api.mv ? V922.api.mv() : null, left = R ? Math.ceil(Math.max(0, R.dur - R.t)) : (M.finished ? 0 : 40);
    function w(i, v) { css(i, 'width', cl(num(v), 0, 100).toFixed(1) + '%'); }
    w(H.mh, M.myHp); w(H.oh, M.oppHp); w(H.ms, M.stamina); w(H.os, x ? x.opStam : 100);
    H.mh.classList.toggle('low', M.myHp < 30); H.t.classList.toggle('low', !!R && left <= 10);
    if (R || !M.finished) text(H.t, '0:' + (left < 10 ? '0' : '') + left);
    text(H.r, 'R' + cl(num(M.round) || 1, 1, 3));
    var on = !!(S.flags && S.flags.auto); H.au.classList.toggle('on', on); attr(H.au, 'aria-pressed', String(on));
  }
  /* 조작판: 원본 버튼(누르는 처리 그대로)에 그림 · 이름만 갈아입힌다 */
  function tray(a) {
    var m = $('#mact', a); if (!m) return;
    var row = $('.v96-row', m), g = $('.v96-c.guard', m);
    attr(a, 'data-v940-tray', row ? 'pad' : 'free');
    if (row && !row.__v940) {
      row.__v940 = 1;
      [['.jab', 'jab'], ['.hook', 'hook'], ['.up', 'upper'], ['.guard', 'guard']].forEach(function (x) { var i = $('.v96-c' + x[0] + ' .ic', row); if (i) i.innerHTML = IC[x[1]]; });
      if (g) {
        $('b', g).textContent = '가드/회피';
        var at = 0;                                              /* 누르고 있으면 가드, 톡 치면 회피 */
        g.addEventListener('pointerdown', function () { at = real(); });
        g.addEventListener('pointerup', function () { if (at && real() - at < 190 && V96.live) V.dodge(); at = 0; });
      }
      var s = $('.v96-stick', row); if (s) s.insertAdjacentHTML('afterbegin', '<u class="v940-arr n"></u><u class="v940-arr s"></u><u class="v940-arr w"></u><u class="v940-arr e"></u>');
      if (!$('.v96-spbtn', row)) { var sp = $('.v96-sp', row); if (sp) sp.innerHTML = '<button type="button" class="v96-spbtn" disabled aria-label="필살"></button>'; }
      var sb = $('.v96-spbtn', row); if (sb) sb.setAttribute('aria-label', '필살');
    }
    if (row) css(row, '--v940g', cl(num(M.hyper), 0, 100).toFixed(0) + '%');
  }
  var dodgeT = 0;
  V.dodge = function () { V96.keys.s = true; _ct.call(W, dodgeT); dodgeT = later(function () { V96.keys.s = false; }, 260); };

  /* ---------------------------------------------------------------- 자리 — 판정 거리는 그대로 두고 보이는 간격만 그림 폭에 맞춘다 */
  var FOOT = 0.07;                                                /* 발끝 높이(무대 바닥에서) — 링 매트 한가운데 */
  function place(a) {
    var st = $('#stage', a), f = $('#fme', a), o = $('#fopp', a); if (!st || !f || !o) return;
    var W0 = st.clientWidth, H0 = st.clientHeight; if (!W0 || !H0) return;
    var h = Math.round(Math.min(H0 * 0.66, W0 * 0.77, 420)), w = h * 415 / 600, R = V96.R, foot = H0 * (W.innerHeight < 480 ? 0.155 : FOOT);   /* 가로로 눕힌 폰은 조작 버튼이 바닥에 겹쳐 떠 있어 조금 더 위에 선다 */
    var mx = R ? R.me.x : 32, ox = R ? R.op.x : 68, D = ox - mx;
    /* 잽이 닿는 24에서 주먹 끝이 상대 얼굴에 닿고, 멀어질수록 벌어진다 */
    var gap = w * (D <= 24 ? 0.62 + (D - 12) / 12 * 0.11 : 0.73 + (D - 24) / 17 * 0.3), room = W0 - w * 0.84;
    gap = Math.min(gap, room);
    var mid = W0 / 2 + ((mx + ox) / 2 - 50) / 100 * Math.min(W0, 480) * 0.5, half = (room - gap) / 2;
    mid = cl(mid, W0 / 2 - half, W0 / 2 + half);
    css(st, '--v940w', (w * 0.8).toFixed(1) + 'px');   /* 상자는 몸통 폭, 뻗은 팔은 상자 밖으로 나간다 */
    css(st, '--v940h', h + 'px'); css(st, '--v940b', Math.round(foot) + 'px');
    var fx = mid - gap / 2, ox2 = mid + gap / 2;
    if (M.finished && M.method === 'KO') { if (M.result === 'win') ox2 = Math.min(ox2, W0 - h * 0.74); else fx = Math.max(fx, h * 0.74); }   /* 누운 선수가 화면 밖으로 나가지 않게 */
    css(f, '--v940x', fx.toFixed(1) + 'px'); css(o, '--v940x', ox2.toFixed(1) + 'px');
    css(st, '--v940ox', (mid + gap / 2).toFixed(1) + 'px'); css(st, '--v940wy', Math.round(H0 - foot - h - 24) + 'px');
    var dz = $('.v931-decide', st); if (dz) zones(dz, mid + gap / 2, H0 - foot - h, w, h, W0);
    faces = [fx, ox2].map(function (x, i) { return [x + (i ? -1 : 1) * w * 0.05, H0 - foot - h * 0.76, w * 0.36, h * 0.23]; }); soften(st); follow(st);
    [['me', f, 1], ['op', o, 0]].forEach(function (x) {
      var r = dress(x[1], x[2]), k = F[x[0]]; if (!r) return;
      var p = pose(x[0], R), same = r.getAttribute('data-act') === p[1];
      act(r, p[0], p[1], p[2]);
      if (same && ((k.kick && p[1] === 'hurt') || (k.fresh && p[1] === ACT[k.cmd || 'jab'][1] && x[2]))) again(r);
      k.kick = k.fresh = 0;
      x[1].classList.toggle('atk940', k.top > real());
    });
  }

  /* 결정적 순간의 부위 버튼도 상대 몸 위에 놓는다 */
  var ZONE = { temple: [0.12, 0.1], chin: [-0.17, 0.32], gap: [0.21, 0.44], body: [-0.03, 0.67] };
  function zones(d, x, y, w, h, W0) {
    if (d.__v940 === x) return; d.__v940 = x;
    $$('[data-v931-zone]', d).forEach(function (b) {
      var z = ZONE[b.getAttribute('data-v931-zone')]; if (!z) return;
      b.style.left = cl(x + z[0] * w, 36, W0 - 36).toFixed(1) + 'px'; b.style.top = (y + z[1] * h).toFixed(1) + 'px';
    });
  }

  function frame() {
    _raf.call(W, frame);
    var a = $('.arena.v940'); if (!a || !W.M || !W.S || !M.opp) return;
    safely('frame', function () {
      hud(a); tray(a); place(a);
      if (hold.on && W.V931) V931.chanceCd = Math.max(num(V931.chanceCd), Date.now() + 1200);      /* 가이드를 읽는 동안 '결정적 순간'이 뒤에서 지나가지 않게 */
      var q = $('#v940hud .v940-q', a); if (q) q.style.visibility = $('.v931-decide', a) || M.finished ? 'hidden' : '';
    });
  }

  /* ======================================================================
     3. 1장 가이드 · "?" — 열려 있는 동안 게임 시계 · 입력을 멈춘다
     ====================================================================== */
  function ic(p) { return '<svg viewBox="0 0 24 24">' + p + '</svg>'; }
  var I = {
    tap: ic('<path d="M9 11V5.500a2 2 0 0 1 4 0V11l5 1.500c1 .3 1.500 1.200 1.300 2.200L18.500 20H10l-4.500-5.500c-.8-1.200.8-2.600 2-1.600L9 14"/>'),
    aim: ic('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.500"/><path d="M12 1.500V6M12 18v4.500M1.500 12H6M18 12h4.500"/>'),
    clock: ic('<circle cx="12" cy="13" r="8"/><path d="M12 8.500V13l3 2M9 2.500h6"/>'),
    coin: ic('<circle cx="12" cy="12" r="9"/><path d="M7.500 8.500 10 15.500l2-6 2 6 2.500-7M6.500 11.800h11"/>'),
    box: ic('<path d="M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9"/>'),
    drop: ic('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'),
    sort: ic('<path d="M8 6H3.500M3.500 6 6 3.500M3.500 6 6 8.500M16 6h4.500M20.500 6 18 3.500M20.500 6 18 8.500M6 13h5v7H6zM14 13h5v7h-5z"/>'),
    ring: ic('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.500"/>'),
    glove: ic('<path d="M7 20v-5c-2-1-3-3-3-5.500C4 6 6.500 4 10 4h3c4 0 6.500 2.500 6.500 6S17.500 15 16 16v4zM7 16.500h9M4.500 11.500c1.500 1.500 4 1.500 5-.5"/>'),
    shield: IC.guard, stick: ic('<circle cx="12" cy="12" r="4.500"/><path d="M12 2l2 2.500h-4zM12 22l2-2.500h-4zM2 12l2.500-2v4zM22 12l-2.500-2v4z"/>'),
    star: ic('<path d="M12 2.500l2.900 6.200 6.600.8-4.900 4.600 1.300 6.700L12 17.500l-5.900 3.300 1.300-6.700L2.500 9.500l6.600-.8z"/>'), run: ic('<circle cx="15" cy="4" r="2"/><path d="M13 8l-4 3 4 4-2 6M9 9l-4 1M13 9l3 3h4M13 15l-3 2-4 1"/>'),
    fast: ic('<path d="M4 5l7 7-7 7zM12 5l7 7-7 7z"/>'), medal: ic('<circle cx="12" cy="15" r="6"/><path d="M8.500 10 6 2h12l-2.500 8M12 12.500v5"/>')
  };
  var JOB = {
    deliver: ['배달은 딱 멈출 자리에서!', [[I.box, '짐이 좌우로 움직인다. <b>초록 칸</b>을 지날 때를 노린다'], [I.tap, '아래 버튼을 <b>톡</b> 치면 그 자리에 내려놓는다']]],
    counter: ['거스름돈, 틀리면 안 돼!', [[I.coin, '<b>받은 돈 - 물건값</b>이 거스름돈이다'], [I.tap, '보기 셋 중 맞는 금액을 고른다. <b>빠를수록</b> 점수가 높다']]],
    scrub: ['얼룩은 끝까지 문지르기!', [[I.drop, '얼룩 여섯 개를 <b>톡톡</b> 눌러 모두 지운다'], [I.clock, '시간이 다 되기 전에 지우면 PERFECT']]],
    sort: ['왼쪽일까, 오른쪽일까?', [[I.box, '가운데 나온 물건의 <b>종류</b>를 본다'], [I.sort, '맞는 쪽 <b>왼쪽 · 오른쪽</b> 버튼으로 나눈다. 빠를수록 좋다']]]
  };
  var GUIDE = {
    job: function () { var j = JOB[W.V914 && V914.job && V914.job.kind] || JOB.sort; return { k: '알바', t: j[0], li: j[1], tip: 'PERFECT가 많으면 일당이 더 붙는다. 바쁘면 ‘간편히 하기’' }; },
    mitt: function () { return { k: '미트치기', t: '줄어드는 링이 겹칠 때 톡!', li: [[I.ring, '링이 <b>미트에 딱 맞게</b> 줄어드는 순간이 박자다'], [I.glove, '왼쪽은 <b>왼손 잽</b>, 오른쪽은 <b>오른손 스트레이트</b>'], [I.shield, '가운데 신호는 <b>가드/회피</b>로 받는다']], tip: '콤보를 이어 갈수록 점수가 커지고 능력치도 더 오른다' }; },
    mini: function () {
      if ($('.v914-track')) return { k: '러닝 훈련', t: '초록 선에 발을 맞춰!', li: [[I.run, '발자국이 <b>초록 선</b>에 닿을 때 버튼을 톡 누른다'], [I.aim, '박자가 맞으면 페이스가 오르고, 놓치면 떨어진다']], tip: 'PERFECT 6번이면 훈련 효과 ×1.22. 바쁘면 ‘간편히 하기’' };
      if (tgOn()) return { k: '타이밍 훈련', t: '노트가 금색 선에 닿을 때 톡!', li: [[I.ring, '노트가 오른쪽에서 <b>금색 선</b>으로 흘러온다'], [I.tap, '선에 닿는 순간 큰 버튼을 <b>톡</b>. 딱 맞으면 PERFECT'], [I.glove, '여덟 번, 끊기지 않으면 <b>콤보</b>가 쌓인다']], tip: 'PERFECT 5번이면 훈련 보너스. 바쁘면 ‘간편히 하기’' };
      return { k: '타이밍 훈련', t: '노란 칸에 왔을 때, 지금!', li: [[I.aim, '막대 위 점이 <b>가운데 노란 칸</b>을 지날 때를 노린다'], [I.tap, '큰 버튼이나 샌드백을 <b>톡</b>. 칠수록 점이 빨라진다'], [I.clock, '8초 안에 끝낸다']], tip: 'PERFECT 2번이면 훈련 효과 ×1.22. 바쁘면 ‘간편히 하기’' };
    },
    match: function () { return { k: '시합', t: '붙어서 치고, 막고 되받아치기!', li: [[I.stick, '<b>조이스틱</b>으로 다가가고 물러난다. 빛나는 버튼이 지금 닿는 주먹이다'], [I.shield, '상대가 움찔하면 <b>가드</b>를 누르고, 톡 치면 <b>회피</b>'], [I.star, '금빛이 가득 차면 <b>★ 필살</b>을 꽂는다']], tip: '막은 직후가 반격 기회다. 어려우면 위의 AUTO를 켜도 된다' }; },
    trial: function () { return { k: '승급 심사', t: '시간 안에 샌드백을 연타!', li: [[I.fast, '샌드백을 <b>쉬지 않고 톡톡톡</b> 두드린다'], [I.clock, '제한 시간 안에 <b>목표 횟수</b>를 채우면 합격'], [I.glove, '두 손가락을 번갈아 쓰면 훨씬 빠르다']], tip: '통과하면 승급 보상. 모의 심사는 실패해도 HP가 줄지 않는다' }; }
  };
  V.GUIDES = Object.keys(GUIDE);

  /* 3-1. 시계 멈추기
     · 화면 루프(loop · trLoop · tgLoop)는 다음 장을 모아 두었다가 닫을 때 다시 돌린다
     · 알바는 박자를 타이머로 재므로, 그 게임이 떠 있는 동안만 타이머를 받아 적어 두었다가 남은 시간만큼 이어 준다 */
  var hold = { on: false, at: 0, q: [], rh: false }, clk = null;
  function rafHeld(cb) {
    if (hold.on && cb && (cb.name === 'loop' || cb.name === 'trLoop' || cb.name === 'tgLoop')) { hold.q.push(cb); return 0; }
    return _raf.call(W, cb);
  }
  function clockOn() {
    if (!clk) {
      clk = { t: {}, n: 0, pc: W.clearTimeout };
      W.clearTimeout = function (k) {
        var e = clk && clk.t[k]; if (!e) return _ct.call(W, k);
        if (e.id) _ct.call(W, e.id);
        delete clk.t[k];
      };
    }
    clk.off = 0;
    if (clk.on) return;
    clk.on = true; clk.ps = W.setTimeout;
    W.setTimeout = function (fn, ms) {
      if (typeof fn !== 'function' || !clk || !clk.on) return _st.apply(W, arguments);
      var k = 1e9 + (++clk.n); clk.t[k] = { fn: fn, a: Array.prototype.slice.call(arguments, 2), ms: Math.max(0, num(ms)), id: 0 };
      if (!hold.on) arm(k);
      return k;
    };
    /* 멈춘 시계는 알바 코드에만 보인다. 연타 잠금(창 맨 앞에서 듣는 입력 처리)까지 얼면 가이드 단추도 눌리지 않는다 */
    performance.now = function () {
      var j = W.V914 && V914.job, ev = W.event;
      if (!clk || !j || j.done || (ev && ev.currentTarget === W)) return real();
      return (hold.on ? hold.at : real()) - clk.off;
    };
  }
  function arm(k) {
    var e = clk.t[k]; e.at = real();
    e.id = _st.call(W, function () { if (clk) delete clk.t[k]; e.fn.apply(W, e.a); }, e.ms);
  }
  /* 알바가 끝나면 바로 원래 시계로. 이미 걸린 타이머는 제 시간에 울리고, 다 울리면 취소 처리도 원본으로 돌려놓는다 */
  function clockOff() {
    if (!clk || hold.on) return;
    if (clk.on) { clk.on = false; W.setTimeout = clk.ps; delete performance.now; }
    if (!Object.keys(clk.t).length) { W.clearTimeout = clk.pc; clk = null; }
  }
  function pause() {
    if (hold.on) return;
    var g = V933.games() || {};
    hold.on = true; hold.at = real(); hold.q = []; hold.rh = !!(g.rh && !g.rh.held);
    hold.raf = W.requestAnimationFrame; W.requestAnimationFrame = rafHeld;
    if (hold.rh) _rhp.call(V933, true);
    if (clk) Object.keys(clk.t).forEach(function (k) { var e = clk.t[k]; if (e.id) { _ct.call(W, e.id); e.ms = Math.max(0, e.ms - (hold.at - e.at)); e.id = 0; } });
    document.body.classList.add('v940-hold');
  }
  function resume() {
    if (!hold.on) return;
    var d = real() - hold.at, g = V933.games() || {}, q = hold.q;
    hold.on = false; hold.q = []; W.requestAnimationFrame = hold.raf;
    if (W.V93 && V93.mg && V93.mg.t0 && !V93.mg.done) V93.mg.t0 += d;
    if (W.V914 && V914.run && V914.run.t0) { V914.run.t0 += d; (V914.run.beats || []).forEach(function (b) { b.born += d; }); }
    if (tgOn()) V926.tg.t0 += d;
    if (g.tr) g.tr.t0 += d;
    if (clk) { clk.off += d; Object.keys(clk.t).forEach(function (k) { if (!clk.t[k].id) arm(k); }); }
    if (hold.rh) _rhp.call(V933, false);
    if (V96.live) { V96.keys = {}; V96.last = 0; try { V96.api.release(); } catch (e) { } }
    q.forEach(function (cb) { _raf.call(W, cb); });
    document.body.classList.remove('v940-hold');
  }
  var _rhp = V933.rhPause;
  V933.rhPause = function () { return guide ? false : _rhp.apply(this, arguments); };
  V.paused = function () { return hold.on; };

  /* 3-2. 카드 */
  var guide = null;
  function qBtn(k) { return '<button type="button" class="v940-q" data-v940-q="' + k + '" aria-label="조작 방법 다시 보기" onclick="V940.help(\'' + k + '\')"><i>?</i></button>'; }
  V.openGuide = function (k, first) {
    if (!GUIDE[k] || guide) return false;
    var g = GUIDE[k](), e = document.createElement('div');
    e.className = 'v940-g'; e.setAttribute('data-v940-guide', k); e.setAttribute('data-first', first ? '1' : '0'); e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', g.k + ' 가이드');
    e.innerHTML = '<div class="cd"><div class="k">' + g.k + '</div><h3>' + g.t + '</h3><ul>' + g.li.map(function (l) { return '<li><i>' + l[0] + '</i><span>' + l[1] + '</span></li>'; }).join('') + '</ul>' +
      '<p class="tip">' + g.tip + '</p><div class="bt"><button type="button" class="v940-btn gh" data-v940-close="skip">건너뛰기</button><button type="button" class="v940-btn" data-v940-close="start">' + (first ? '시작' : '계속하기') + '</button></div></div>';
    e.addEventListener('click', function (ev) { ev.stopPropagation(); if (ev.target.closest('[data-v940-close]')) V.closeGuide(); });
    ['pointerdown', 'pointerup', 'touchstart'].forEach(function (t) { e.addEventListener(t, function (ev) { ev.stopPropagation(); }, { passive: true }); });
    guide = { k: k, el: e, first: !!first };
    pause(); document.body.appendChild(e); sfx('card');
    return true;
  };
  V.closeGuide = function (gone) {
    if (!guide) return false;
    var g = guide; guide = null; g.el.remove();
    if (g.first && gone !== true) { var d = ck(); if (d) { d.guides[g.k] = 1; saveNow(); } }     /* "?" 로 다시 볼 때는 기록을 건드리지 않는다 */
    resume(); sfx('tap');
    return true;
  };
  V.help = function (k) { return V.openGuide(k, false); };
  function firstTime(k) { var d = ck(); if (d && !d.guides[k]) V.openGuide(k, true); }
  /* 가이드가 떠 있으면 게임 단축키보다 먼저 받아 막는다 */
  W.addEventListener('keydown', function (e) {
    if (!guide) return;
    e.stopImmediatePropagation();
    if (e.key === 'Tab') return;
    e.preventDefault();
    if (!e.repeat && (e.key === 'Enter' || e.key === 'Escape')) V.closeGuide();
  }, true);

  /* 3-3. 네 계열 입구 */
  function addQ(sel, k) { var t = $(sel); if (t && !$('.v940-q', t)) t.insertAdjacentHTML('beforeend', qBtn(k)); return !!t; }
  function gate(obj, name, k, sel, live) {
    var o = obj && obj[name]; if (typeof o !== 'function') return;
    obj[name] = function () {
      if (guide) return undefined;
      var tm = k === 'job'; if (tm) clockOn();
      var r = o.apply(this, arguments);
      safely('guide ' + k, function () { if (live() && addQ(sel, k)) firstTime(k); else if (tm) clockOff(); });
      return r;
    };
  }
  function jobOn() { return !!(W.V914 && V914.job && !V914.job.done && $('.v914mg')); }
  function tgOn() { return !!(W.V926 && V926.tg && !V926.tg.done && $('.v926tg')); }
  function miniOn() { return !!(tgOn() || (W.V93 && V93.mg && !V93.mg.done && $('.v93mg')) || (W.V914 && V914.run && !V914.run.done && $('.v914mg'))); }
  gate(UI, 'v910Job', 'job', '.v914mg-top', jobOn);
  gate(UI, 'v93Work', 'job', '.v914mg-top', jobOn);
  gate(UI, 'v7Run', 'mini', '.v93mg-top, .v914mg-top, .v926tg-top', miniOn);
  gate(V933, 'startRhythm', 'mitt', '.v934-mitt .st', function () { return !!(V933.games() || {}).rh; });
  gate(V933, 'startTrial', 'trial', '.v933-tr .top', function () { return !!(V933.games() || {}).tr; });
  var _rms = W.renderMatchStart;
  W.renderMatchStart = function () {
    var r = _rms.apply(this, arguments);
    safely('match guide', function () { if ($('.arena.v940')) firstTime('match'); });
    return r;
  };

  /* ======================================================================
     4. 돌보기 — 로비 바 · 프로필 · 챕터 · 팝업은 0.3초마다 살핀다
     ====================================================================== */
  function tick() {
    if (!W.S) return;
    if (clk && !jobOn()) clockOff();
    /* 가이드를 띄운 채 게임 화면이 사라졌다면(다른 화면으로 넘어감) 붙들지 않는다 */
    if (guide && guide.k !== 'match' && !jobOn() && !miniOn() && !(V933.games() || {}).rh && !(V933.games() || {}).tr) V.closeGuide(true);
    if (W.G2 && G2.view === 'game') { chapterXp(); lobbyBar(); }
    profileCard(); showPop();
  }
  V.tick = function () { safely('tick', tick); };
  var _lob = W.v7Lobby;
  if (typeof _lob === 'function') W.v7Lobby = function () { var r = _lob.apply(this, arguments); safely('lobby', lobbyBar); return r; };
  setInterval(V.tick, 300);
  _raf.call(W, frame);
})();
