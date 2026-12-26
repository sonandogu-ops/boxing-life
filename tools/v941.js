/* v9.41 — 뽑기 포털(캡슐 3종 · 합성) + 어디서나 쓰는 4단계 폭발 연출 V941_REVEAL
   도감 · 조각 · 천장은 S.v933 을 그대로 읽고 쓴다. 새 값은 S.v941 { cap, fusion } 뿐. 게임 머니만 쓴다. */
(function () {
  'use strict';
  if (window.__v941 || !window.V933 || !window.V931U || !window.V7SCENES) return;
  window.__v941 = true;

  var B = window.V933, L = B.DATA.lovers, G = B.gacha, DIR = 'assets/v941/';
  var V = window.V941 = { ver: '9.41.0', tab: 'draw' };
  var ORDER = ['F', 'E', 'D', 'C', 'B', 'A', 'S'];
  var BY = {}; L.items.forEach(function (l) { BY[l.id] = l; });
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function won(n) { return '₩' + Math.round(num(n)).toLocaleString('en-US'); }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function warn(w, e) { if (window.console) console.warn('[v941 ' + w + ']', e); }
  function calm() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function store() { if (!S.v941 || typeof S.v941 !== 'object' || Array.isArray(S.v941)) S.v941 = {}; return S.v941; }
  function rank(t) { return ORDER.indexOf(t); }

  /* ======================================================================
     그림 — 메달 · 액자 · 링 배경. 새 이미지 없이 인라인 SVG 로만
     ====================================================================== */
  function each(n, f) { var h = ''; for (var i = 0; i < n; i++) h += f(i); return h; }
  function medal(t, mark) {
    var m = mark || t, h = '';
    if (t === 'S') h = each(16, function (i) { var a = (i < 8 ? 1 : -1) * (28 + (i % 8) * 19); return '<ellipse class="lf" cx="0" cy="-44" rx="3.6" ry="8.5" transform="rotate(' + a + ') rotate(' + (a > 0 ? -38 : 38) + ' 0 -44)"/>'; }) + '<path class="lf" d="M0-62l6 14-6 9-6-9zM0 60l5-10-5-7-5 7z"/>';
    else if (t === 'A') h = each(6, function (i) { var s = i < 3 ? 1 : -1, k = i % 3; return '<path class="lf" transform="scale(' + s + ' 1) rotate(' + (k * 17 - 4) + ')" d="M30-8Q50-14 62-30 62-6 34 6z"/>'; }) + '<path class="gem" d="M0-52l6 9-6 9-6-9z"/>';
    else if (t === 'B' || t === 'C') h = each(4, function (i) { return '<path class="lf" transform="rotate(' + i * 90 + ')" d="M0-52l6 11-6 7-6-7z"/>'; });
    return '<svg class="v941-md" data-t="' + t + '" viewBox="-64 -64 128 128" aria-hidden="true">' + h + '<circle class="rim" r="37"/><circle class="in" r="31"/><circle class="dot" r="27"/>' +
      '<text y="1" text-anchor="middle" dominant-baseline="central" font-size="' + (m.length > 1 ? 21 : 40) + '">' + esc(m) + '</text></svg>';
  }
  /* 액자: 양옆 월계수 덩굴 + 네 귀퉁이 소용돌이 */
  function frame() {
    var vine = each(9, function (i) { var y = 70 + i * 26; return '<path d="M13 ' + y + 'q-9-5-8-15 9 3 8 15zM13 ' + (y + 6) + 'q9-5 8-15-9 3-8 15z"/>'; }) + '<path class="ln" d="M13 48V300"/>';
    var cor = '<path class="ln" d="M8 44V22Q8 8 22 8H52M14 38q0-22 24-23 12 1 10 10-3 7-10 3M22 50q-3-20 14-26"/><circle cx="17" cy="17" r="4"/>';
    return '<svg class="fr" viewBox="0 0 250 340" aria-hidden="true">' + [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(function (s) {
      return '<g transform="translate(' + (s[0] < 0 ? 250 : 0) + ' ' + (s[1] < 0 ? 340 : 0) + ') scale(' + s.join(' ') + ')">' + cor + (s[1] > 0 ? vine : '') + '</g>';
    }).join('') + '</svg>';
  }
  /* 불 꺼진 나무 체육관의 링 */
  function ring(box) {
    function lamp(x) { return '<path d="M' + x + ' 0V214" stroke="#1a100a" stroke-width="2"/><path d="M' + (x - 24) + ' 232q4-19 24-20 20 1 24 20z" fill="#7a5a34"/><ellipse cx="' + x + '" cy="233" rx="17" ry="4.500" fill="#ffe6a8"/><path d="M' + (x - 17) + ' 234h34l58 250H' + (x - 75) + 'z" fill="#ffdc93" opacity=".07"/>'; }
    return '<svg class="v941-bg" viewBox="' + (box || '0 0 390 844') + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#1c120b" d="M0 0h390v844H0z"/>' +
      '<path fill="#2c1c11" d="M0 0h390v26H0zM0 150h390v16H0zM34 0h20v560H34zM336 0h20v560h-20zM188 0h14v300h-14zM0 296h390v12H0z"/>' +
      '<path stroke="#2c1c11" stroke-width="12" d="M44 240 150 156M346 240 240 156M195 90 90 20M195 90 300 20"/>' +
      '<path stroke="#38251a" stroke-width="3" d="' + each(20, function (i) { return 'M' + (i * 20 + 6) + ' 262v36'; }) + 'M0 262h390"/>' +
      lamp(74) + lamp(316) +
      '<path fill="#4a382a" d="M0 566 40 540H350L390 566V844H0z"/><ellipse cx="195" cy="590" rx="150" ry="26" fill="#0b0603" opacity=".5"/><path fill="#33241a" d="M0 540h390v8H0z"/>' +
      each(4, function (i) { var y = 366 + i * 48, d = 'd="M0 ' + (y + 12) + 'Q195 ' + (y - 6) + ' 390 ' + (y + 12) + '"'; return '<path ' + d + ' fill="none" stroke="#7d6340" stroke-width="5"/><path ' + d + ' fill="none" stroke="#4a3820" stroke-width="5" stroke-dasharray="2 6"/>'; }) + '</svg>';
  }
  function cap(cls) { return '<img src="' + DIR + 'capsule-' + (cls === 'cr' ? 'cracked' : 'closed') + '.webp" alt="" class="' + (cls || '') + '" draggable="false">'; }

  /* 첫 연출에서 그림이 늦지 않게 미리 읽어 둔다 */
  setTimeout(function () { ['closed', 'cracked'].forEach(function (n) { new Image().src = DIR + 'capsule-' + n + '.webp'; }); }, 1500);

  /* ======================================================================
     1. 공통 4단계 연출 — V941_REVEAL.play(item, opts)
        item·opts { tier, mark, title, subtitle, note, img | em, badge, kind, handoff, onDone }
        ① 암전 0.35 ② 균열·광선 0.55 ③ 폭발 0.35 ④ 결과 카드. 눌러서 건너뛰면 곧장 ④
        handoff: ④ 대신 이미 있는 결과 화면(룰렛 카드 · 새 성장 카드 3장)으로 넘긴다
        이미 재생 중이면 false — 부르는 쪽은 보상을 먼저 저장해 두고 부른다
     ====================================================================== */
  var STEP = [350, 550, 350, 550], cur = null;
  var R = window.V941_REVEAL = { log: [], STEP: STEP };
  Object.defineProperty(R, 'active', { get: function () { return !!cur; } });
  Object.defineProperty(R, 'step', { get: function () { return cur ? cur.step : 0; } });

  function shards() {
    return each(16, function (i) {
      var a = (i * 22.5 + (i % 3) * 7) * Math.PI / 180, d = 150 + (i * 53) % 110;
      return '<i style="--x:' + Math.round(Math.cos(a) * d) + 'px;--y:' + Math.round(Math.sin(a) * d * 1.25) + 'px;--r:' + ((i * 97) % 540 - 270) + 'deg;--s:' + (0.6 + (i % 4) * 0.28).toFixed(2) + '"></i>';
    });
  }
  function cardHTML(o) {
    return '<div class="v941-cd"><div class="pt">' + frame() + '<div class="ph">' + (o.img ? '<img src="' + esc(o.img) + '" alt="' + esc(o.title) + '" draggable="false">' : '<span class="em" aria-hidden="true">' + (o.svg || esc(o.em || '🎁')) + '</span>') + '</div>' +
      medal(o.tier, o.mark) + (o.badge ? '<b class="bd' + (/new/i.test(o.badge) ? '' : ' old') + '">' + esc(o.badge) + '</b>' : '') + '</div>' +
      '<div class="tx"><h3 id="v941t">' + esc(o.title) + '</h3>' + (o.subtitle ? '<p>' + esc(o.subtitle) + '</p>' : '') + (o.note ? '<small>' + esc(o.note) + '</small>' : '') + '</div>' +
      '<button type="button" class="v941-go" data-v941-ok="1" data-nosfx="1">확인</button></div>';
  }
  function go(n) {
    var c = cur; if (!c) return;
    clearTimeout(c.t);
    if (n === 4 && c.o.handoff) { shut(); return; }
    c.step = n; c.el.setAttribute('data-step', n);
    if (n < 4) {
      sfx(['whoosh', 'crit', 'heavy'][n - 1]);
      c.t = setTimeout(function () { go(n + 1); }, STEP[n - 1]);
      return;
    }
    var b = $('.v941-go', c.el);
    $('.v941-hint', c.el).remove();
    $('.v941-cd', c.el).removeAttribute('aria-hidden');
    sfx(c.o.tier === 'S' ? 'win' : c.o.tier === 'A' || c.o.tier === 'B' ? 'level' : 'card');
    /* 건너뛰던 손가락이 확인까지 눌러 버리지 않게 잠깐 잠근다 */
    b.disabled = true;
    c.t = setTimeout(function () { b.disabled = false; try { b.focus({ preventScroll: true }); } catch (e) { } }, 320);
  }
  function shut() {
    var c = cur; if (!c) return;
    cur = null; clearTimeout(c.t);
    document.documentElement.classList.remove('v941-lock');
    /* 사라지는 0.26초 동안은 아래 화면으로 터치가 새지 않는다 */
    c.el.classList.add('out'); setTimeout(function () { c.el.remove(); }, 260);
    try { if (c.back && c.back.isConnected) c.back.focus({ preventScroll: true }); } catch (e) { }
    if (c.o.onDone) try { c.o.onDone(); } catch (e) { warn('onDone', e); }
  }
  R.play = function (item, opts) {
    if (cur) return false;
    var o = Object.assign({ title: '보상' }, item, opts);
    if (rank(o.tier) < 0) o.tier = 'C';
    R.log.push({ kind: o.kind || '', tier: o.tier, title: o.title }); if (R.log.length > 20) R.log.shift();
    var still = calm();
    if (still && o.handoff) { if (o.onDone) try { o.onDone(); } catch (e) { warn('onDone', e); } return true; }
    var e = document.createElement('div');
    e.className = 'v941-rv' + (still ? ' still' : '');
    e.setAttribute('role', 'dialog'); e.setAttribute('aria-modal', 'true'); e.setAttribute('aria-label', '뽑기 결과'); e.tabIndex = -1;
    e.setAttribute('data-t', o.tier); e.setAttribute('data-kind', o.kind || '');
    e.innerHTML = '<div class="sh">' + ring() + '<i class="dim"></i><i class="beam"></i><i class="pool"></i>' +
      (still ? '' : '<i class="rays"></i><div class="cp">' + cap('cl') + cap('cr') + '</div><i class="rays b"></i><i class="wv"></i><i class="wv w2"></i><i class="wv w3"></i><div class="sd">' + shards() + '</div>') +
      '<div class="mt">' + each(10, function (i) { return '<i style="left:' + (12 + (i * 37) % 78) + '%;top:' + (16 + (i * 23) % 52) + '%;--d:' + (i % 5) * 0.35 + 's"></i>'; }) + '</div>' +
      cardHTML(o) + '</div><i class="fl"></i><p class="v941-hint">화면을 누르면 바로 결과</p>';
    $('.v941-cd', e).setAttribute('aria-hidden', 'true');
    e.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (!cur || cur.el !== e) return;
      if (cur.step < 4) go(4);
      else if (ev.target.closest('.v941-go')) { sfx('tap'); shut(); }
    });
    cur = { el: e, o: o, step: 0, t: 0, back: document.activeElement };
    document.documentElement.classList.add('v941-lock');
    document.body.appendChild(e);
    try { e.focus({ preventScroll: true }); } catch (x) { }
    go(still ? 4 : 1);
    return true;
  };
  R.skip = function () { if (cur && cur.step < 4) go(4); };
  window.addEventListener('keydown', function (e) {
    if (!cur) return;
    e.stopImmediatePropagation();                     /* 뒤에 있는 게임 단축키가 함께 눌리지 않게 */
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var ok = $('.v941-go', cur.el);
    if (cur.step < 4) { e.preventDefault(); if (!e.repeat) go(4); return; }
    if (e.key === 'Tab') { e.preventDefault(); ok.focus(); }
    else if (e.repeat) e.preventDefault();
    else if (e.key === 'Escape' && !ok.disabled) { e.preventDefault(); shut(); }
  }, true);

  /* ======================================================================
     2. 캡슐 — 등급 범위를 나눈 세 가지 뽑기
        확률  등급 안에서는 모두 같은 확률(기존 룰렛과 같다). 캡슐마다 합 100%.
              기존 표(F28 E23 D18 C14 B10 A5 S2)를 범위만큼 잘라 비율을 맞추고 높은 등급일수록 낮게 다듬었다.
        가격  중복 때 받는 조각의 기대값으로 룰렛(15,000원 · 9.6개 = 조각당 1,561원)과 견준다.
              일반 5.5개 → 1,455원 · 스페셜 12.9개 → 1,395원 · 챔피언 25.4개 → 1,575원.
              S 1명까지 드는 돈(천장 포함): 룰렛 31.8회 47.7만 · 챔피언 12.3회 49.2만 — 챔피언이 룰렛을 헐값으로 만들지 않는다.
        천장  S.v933.pity 하나를 룰렛과 챔피언이 함께 센다. S 가 없는 일반·스페셜은 세지도, 지우지도 않는다
              (싼 캡슐로 49까지 채워 놓고 S 를 받아 가는 길을 막는다).
     ====================================================================== */
  V.CAPS = {
    normal: { nm: '일반 캡슐', sh: '일반', cost: 8000, hue: 'F', p: { F: 0.4, E: 0.3, D: 0.2, C: 0.1 } },
    special: { nm: '스페셜 캡슐', sh: '스페셜', cost: 18000, hue: 'B', p: { D: 0.45, C: 0.3, B: 0.18, A: 0.07 } },
    champion: { nm: '챔피언 골드 캡슐', sh: '챔피언', cost: 40000, hue: 'S', p: { B: 0.62, A: 0.3, S: 0.08 } }
  };
  V.MULTI = 5;
  function range(c) { var k = Object.keys(c.p); return k[0] + '~' + k[k.length - 1]; }
  function pct(v) { return Math.round(v * 1000) / 10 + '%'; }
  V.capKey = function () { var k = window.S && S.v941 && S.v941.cap; return V.CAPS.hasOwnProperty(k) ? k : 'normal'; };
  V.pickCap = function (k) {
    if (!V.CAPS.hasOwnProperty(k) || R.active) return;
    store().cap = k; save(); sfx('tap'); paint();
  };
  /* r(0~1) → 등급. 기존 drawTier 처럼 높은 등급부터 훑는다 */
  V.drawTier = function (k, r) {
    var p = V.CAPS[k].p, ts = Object.keys(p).reverse(), a = 0;
    for (var i = 0; i < ts.length; i++) { a += p[ts[i]]; if (r < a - 1e-12) return ts[i]; }
    return ts[ts.length - 1];
  };
  /* 실제 뽑기(도감 · 호감도 · 조각 · 천장)는 V933.pull 한 곳에서만. 등급표만 잠깐 바꿔 끼운다.
     free 모드를 빌리되 이번 달 무료 기록은 되돌려 놓는다 */
  function borrow(n, draw, counts) {
    var d = B.data(), keep = { at: d.freeAt, pity: d.pity, draw: B.drawTier }, out = [];
    try {
      B.drawTier = draw;
      for (var i = 0; i < n; i++) { d.freeAt = -1; if (!counts) d.pity = 0; var r = B.pull('free'); if (r) out.push(r[0]); }
    } finally { B.drawTier = keep.draw; d.freeAt = keep.at; if (!counts) d.pity = keep.pity; }
    B.last = out;
    return out;
  }
  V.pull = function (k, n) {
    var c = V.CAPS.hasOwnProperty(k) && V.CAPS[k]; n = n === V.MULTI ? n : 1;
    if (!c || !window.S || S.ended || !B.data()) return null;
    if (num(S.money) < c.cost * n) { toast('돈이 모자라요 · ' + won(c.cost * n), c.nm); return null; }
    S.money -= c.cost * n;
    var out = borrow(n, function (r) { return V.drawTier(k, r); }, 'S' in c.p);
    save();
    return out;
  };

  /* 학생 때는, 그리고 미성년 인물은 언제나 '친구' */
  function lovers(l) { return B.romanceOk(l) && num(S.age) >= 19; }
  function kind(l) { return l.fixed ? '기존 인연' : lovers(l) ? '인연' : '친구'; }
  function best(list) { return list.slice().sort(function (a, b) { return rank(b.tier) - rank(a.tier); })[0]; }
  function item(r) {
    var l = BY[r.id];
    return { tier: r.tier, title: l.name, subtitle: (l.age ? l.ageLabel + ' · ' : '') + l.job, img: B.DATA.basePath + l.file, badge: r.isNew ? 'NEW!' : '다시 만남', kind: 'bond',
      note: (r.sure ? G.pity + '회 확정 S급! ' : '') + (r.isNew ? '도감에 새로 등록했어요 · ' + kind(l) : (lovers(l) ? '호감도' : '친밀도') + ' +10 · 인연 조각 +' + r.shards) };
  }
  V.item = item;
  function grid(list) {
    var sh = list.reduce(function (n, r) { return n + r.shards; }, 0), nw = list.filter(function (r) { return r.isNew; }).length;
    OV.innerHTML = '<div class="overlay dark5 v933-ov"><div class="sheet v933-sheet v933-res" data-v941-grid="' + list.length + '"><h3>' + list.length + '번의 만남</h3><div class="v933-ten v941-five">' + list.map(function (r) {
      return '<div class="v933-dx own" data-tier="' + r.tier + '"><span class="ph"><img src="' + B.DATA.basePath + BY[r.id].file + '" alt="" draggable="false"><span class="v933-tier" data-tier="' + r.tier + '">' + r.tier + '</span>' + (r.isNew ? '<i class="with">NEW</i>' : '') + '</span><b>' + esc(BY[r.id].name) + '</b></div>';
    }).join('') + '</div><p class="v933-note">새 만남 ' + nw + '명' + (sh ? ' · 인연 조각 +' + sh : '') + '</p><button type="button" class="v933-btn hot wide" data-v933-close="1" onclick="UI.closeSheet()">확인</button></div></div>';
  }
  function top() { var t = V7.stack[V7.stack.length - 1]; return t && t.kind === 'v933bond' ? t.el : null; }
  /* 같은 화면을 다시 그리되 보던 자리를 지킨다 */
  function paint() { var t = top(); if (!t) return; var b = $('.v7-scene-body', t), y = b.scrollTop; v7Refresh(); b.scrollTop = y; }
  V.draw = function (n) {
    if (R.active || B.spinning) return null;
    var list = V.pull(V.capKey(), n); if (!list || !list.length) return null;
    R.play(item(best(list)), { onDone: function () { paint(); if (list.length > 1 && top()) grid(list); } });
    return list;
  };

  /* 전 등급 룰렛: 판이 멈추면 같은 폭발 연출을 거쳐 원래 결과 카드로. 10회는 최고 등급을 먼저 보여 준 뒤 10장 */
  var _spin = B.spin;
  B.spin = function (mode) {
    if (R.active) return null;
    var list = _spin.apply(this, arguments);
    if (!list || !B.spinning) return list;            /* 움직임 줄이기 · 판이 없을 때는 바로 결과가 떴다 */
    var end = B.spinEnd, w = $('#v933wheel'), done = false;
    function boom() {
      if (done) return; done = true; clearTimeout(B.spinT);
      if (!top() || !R.play(item(best(list)), { handoff: list.length < 2, onDone: end })) end();
    }
    clearTimeout(B.spinT); B.spinT = setTimeout(boom, 2700); B.spinEnd = boom;
    if (w) w.parentNode.onclick = boom;
    return list;
  };

  /* ======================================================================
     3. 합성 — 같은 등급에서 겹친 만남 3번 + 인연 조각 → 바로 위 등급 1명 확정
        재료는 겹친 수(n-1)만 쓴다. 도감의 사람과 호감도는 줄지 않는다.
        조각 값은 위 등급의 중복 보상과 같다(F→E 5 … A→S 50). 겹친 3번이 준 조각(3×)으로 늘 치를 수 있다.
        뽑기가 아니라서 천장 · 뽑은 횟수는 건드리지 않는다.
     ====================================================================== */
  V.NEED = 3;
  V.fuseInfo = function (t) {
    var i = rank(t), up = ORDER[i + 1]; if (i < 0 || !up) return null;
    var d = B.data(), have = 0;
    L.items.forEach(function (l) { var o = d.owned[l.id]; if (l.tier === t && o) have += Math.max(0, Math.floor(num(o.n)) - 1); });
    return { from: t, to: up, have: have, need: V.NEED, shards: num(d.shards), cost: G.dup[up], ok: have >= V.NEED && num(d.shards) >= G.dup[up] };
  };
  V.fuse = function (t) {
    if (R.active || B.spinning || !window.S || S.ended) return null;
    var f = V.fuseInfo(t), d = B.data(); if (!f || !f.ok) return null;
    for (var i = 0; i < V.NEED; i++) {                /* 가장 많이 겹친 사람부터 한 번씩 */
      var o = L.items.filter(function (l) { return l.tier === t && d.owned[l.id]; }).map(function (l) { return d.owned[l.id]; }).sort(function (a, b) { return num(b.n) - num(a.n); })[0];
      o.n = Math.floor(num(o.n)) - 1;
    }
    d.shards -= f.cost;
    var pulls = d.pulls, r = borrow(1, function () { return f.to; }, false)[0];
    d.pulls = pulls;
    var s = store(); s.fusion = num(s.fusion) + 1;
    save();
    R.play(item(r), { kind: 'fusion', onDone: paint });
    return r;
  };

  /* ======================================================================
     4. 화면
     ====================================================================== */
  function chip(t) { return '<span class="v941-ch" data-t="' + t + '">' + t + '</span>'; }
  function portal() {
    var k = V.capKey(), c = V.CAPS[k], d = B.data(), five = c.cost * V.MULTI, S_ = 'S' in c.p;
    return '<div class="v941-p" data-cap="' + k + '" data-t="' + c.hue + '">' +
      '<div class="v941-caps" role="group" aria-label="캡슐 고르기">' + Object.keys(V.CAPS).map(function (x) {
        var q = V.CAPS[x];
        return '<button type="button" data-v941-cap="' + x + '" data-t="' + q.hue + '" aria-pressed="' + (x === k) + '" class="' + (x === k ? 'on' : '') + '" onclick="V941.pickCap(\'' + x + '\')"><i>' + cap() + '</i><b>' + q.sh + '</b><small>' + range(q) + '급</small></button>';
      }).join('') + '</div>' +
      '<div class="v941-st">' + ring('0 196 390 420') + '<i class="au"></i><i class="rg"></i>' +
        '<button type="button" class="v941-i" data-v941-info="1" aria-label="확률 안내" onclick="V941.info()">i</button>' +
        '<div class="fl"><div class="bo">' + cap() + '</div></div><i class="sp a"></i><i class="sp b"></i><i class="sp c"></i>' +
        '<div class="nm"><b>' + c.nm + '</b><span>' + Object.keys(c.p).map(function (t) { return chip(t) + '<em>' + pct(c.p[t]) + '</em>'; }).join('') + '</span></div></div>' +
      '<div class="v941-pn" data-v941-count="' + (S_ ? 1 : 0) + '">' + (S_ ? '이 캡슐도 확정 횟수를 함께 세요' : '확정 횟수는 챔피언 캡슐과 룰렛에서만 세요') + '</div>' +
      '<div class="v941-by">' + [1, V.MULTI].map(function (n) {
        return '<button type="button" class="v941-go" data-v941-pull="' + n + '" onclick="V941.draw(' + n + ')"' + (num(S.money) < c.cost * n ? ' disabled' : '') + '>' + n + '회 뽑기<small>' + won(n === 1 ? c.cost : five) + '</small></button>';
      }).join('') + '</div>' +
      '<div class="v941-wl"><span>가진 돈 <b>' + won(S.money) + '</b></span><span>인연 조각 <b>' + d.shards + '개</b></span><span>도감 <b>' + B.counts().own + '명</b></span></div></div>' +
      '<div class="v933-sec v941-old"><b>전 등급 룰렛</b><span>F~S 모두 · 무료 · 조각 · 10회</span></div>';
  }
  function fusion() {
    var d = B.data();
    return '<div class="v941-f"><p class="v941-rule"><b>같은 등급에서 겹친 만남 ' + V.NEED + '번 + 인연 조각</b>이면 바로 위 등급 한 명을 반드시 만나요. 도감에 있는 사람과 호감도는 그대로예요.</p>' +
      '<div class="v941-wl"><span>인연 조각 <b>' + d.shards + '개</b></span><span>지금까지 합성 <b>' + num(S.v941 && S.v941.fusion) + '회</b></span></div><div class="v941-tr">' +
      '<div class="tp">' + medal('S') + '<span><b>S급</b>가장 높은 자리 · 합성 끝</span></div>' +
      ORDER.slice(0, 6).reverse().map(function (t, i) {
        var f = V.fuseInfo(t), n = Math.min(f.have, f.need);
        return '<div class="nd' + (f.ok ? ' ok' : '') + '" data-v941-node="' + t + '" data-t="' + t + '" style="--i:' + i + '">' + medal(t) + '<div class="tx"><b>' + t + ' → ' + f.to + '급 확정</b><span class="pp">' + each(f.need, function (j) { return '<i class="' + (j < n ? 'on' : '') + '"></i>'; }) +
          '<em>' + f.have + ' / ' + f.need + '</em><em class="' + (f.shards >= f.cost ? 'en' : 'no') + '">조각 ' + f.shards + ' / ' + f.cost + '</em></span></div>' +
          '<button type="button" class="v941-go" data-v941-fuse="' + t + '" onclick="V941.fuse(\'' + t + '\')" aria-label="' + t + '급을 ' + f.to + '급으로 합성"' + (f.ok ? '' : ' disabled') + '>합성</button></div>';
      }).join('') + '</div><p class="v933-note">위 등급에서 이미 만난 사람이 나오면 +10과 중복 조각을 받아요. 합성은 S급 확정 횟수에 영향을 주지 않아요.</p></div>';
  }
  V.info = function () {
    var ks = Object.keys(V.CAPS), T = L.probabilityTable;
    function row(h, f, last, x) { return '<tr' + (x || '') + '><th scope="row">' + h + '</th>' + ks.map(function (k) { return '<td>' + f(V.CAPS[k]) + '</td>'; }).join('') + last + '</tr>'; }
    OV.innerHTML = '<div class="overlay dark5 v933-ov"><div class="sheet v933-sheet v936-dk v941-info" role="dialog" aria-label="확률 안내" data-v941-sheet="1"><h3>확률 안내</h3>' +
      '<table><thead><tr><th></th>' + ks.map(function (k) { return '<th scope="col">' + V.CAPS[k].sh + '</th>'; }).join('') + '<th scope="col">룰렛</th><th scope="col">중복 조각</th></tr></thead><tbody>' +
      ORDER.slice().reverse().map(function (t) {
        return row(chip(t), function (c) { return t in c.p ? pct(c.p[t]) : '<i>–</i>'; }, '<td>' + pct(T[t]) + '</td><td>+' + G.dup[t] + '</td>', ' data-v941-row="' + t + '"');
      }).join('') +
      row('합계', function (c) { return pct(Object.keys(c.p).reduce(function (n, t) { return n + c.p[t]; }, 0)); }, '<td>100%</td><td></td>') +
      row('1회', function (c) { return won(c.cost); }, '<td>' + won(G.cost1) + '</td><td></td>') +
      row(V.MULTI + '회', function (c) { return won(c.cost * V.MULTI); }, '<td><i>10회</i>' + won(G.cost10) + '</td><td></td>') + '</tbody></table>' +
      '<ul><li><b>S급 확정</b> 챔피언 캡슐과 룰렛을 합쳐 ' + G.pity + '번째까지 S급이 없으면 ' + G.pity + '번째는 반드시 S급이에요. S급이 나오면 처음부터 다시 세요. 일반·스페셜 캡슐은 S급이 없어서 세지 않아요.</li>' +
      '<li><b>중복 보상</b> 이미 만난 사람이면 호감도(친구는 친밀도) +10과 표의 조각을 받아요. 조각 ' + G.shard + '개로 룰렛을 한 번 돌려요.</li>' +
      '<li><b>같은 등급</b> 안에서는 모두 같은 확률이에요. 게임 머니로만 뽑아요.</li>' +
      (num(S.age) < 19 ? '<li>학생 때는 모두 친구로 이어지고, 연인은 열아홉 살부터예요.</li>' : '') + '</ul>' +
      '<button type="button" class="v933-btn hot wide" data-v941-x="1" onclick="UI.closeSheet()">닫기</button></div></div>';
    sfx('tap');
  };

  var _html = V7SCENES.v933bond.html;
  V7SCENES.v933bond.sub = 'PORTAL · 뽑기 · 합성 · 도감';
  V7SCENES.v933bond.html = function () {
    var h = _html.apply(this, arguments);
    try {
      var t = document.createElement('template'); t.innerHTML = h;
      var w = $('.v933-bond', t.content), a = $('[data-v933-btab="wheel"]', w), fus = V.tab === 'fuse' && B.btab !== 'dex';
      a.textContent = '뽑기';
      a.insertAdjacentHTML('afterend', '<button type="button" role="tab" data-v933-btab="fuse" aria-selected="' + fus + '" class="' + (fus ? 'on' : '') + '" onclick="V933.setBond(\'fuse\')">합성</button>');
      if (B.btab === 'dex') return t.innerHTML;
      if (fus) {
        a.classList.remove('on'); a.setAttribute('aria-selected', 'false');
        while ($('.v933-tabs', w).nextSibling) $('.v933-tabs', w).nextSibling.remove();
        w.insertAdjacentHTML('beforeend', fusion());
      } else {
        var pity = $('.v933-pity', w);
        $('.v933-tabs', w).insertAdjacentHTML('afterend', portal());
        $('.v941-pn', w).insertAdjacentElement('beforebegin', pity);      /* 확정 막대는 하나만 — 포털로 옮겨 온다 */
      }
      return t.innerHTML;
    } catch (e) { warn('scene', e); return h; }
  };
  var _set = B.setBond, _open = B.openBond;
  B.setBond = function (t) { if (B.spinning || R.active) return; V.tab = t === 'fuse' ? 'fuse' : 'draw'; return _set.apply(this, arguments); };
  B.openBond = function (t) { V.tab = t === 'fuse' ? 'fuse' : 'draw'; return _open.apply(this, arguments); };

  /* ======================================================================
     5. 다른 뽑기에도 같은 연출 — 성장 카드(고르기 · 리롤) · 지역 5승 상자
     ====================================================================== */
  var U = window.V931U, RAR = { common: ['D', '일반'], rare: ['B', '레어'], epic: ['S', '에픽'] };
  function gcard(id) { return U.GROWTH_POOL.filter(function (c) { return c.id === id; })[0]; }
  function offers() { var g = S.v931 && S.v931.growth; return ((g && g.offers) || []).map(gcard).filter(Boolean); }
  var _pick = U.pickGrowth, _re = U.rerollGrowth, _chest = B.claimChest;
  U.pickGrowth = function (i) {
    var c = offers()[i], r = _pick.apply(this, arguments);
    if (r && c) R.play({ tier: RAR[c.r][0], mark: RAR[c.r][1], title: c.n, subtitle: c.d, em: c.em, kind: 'growth' });
    return r;
  };
  U.rerollGrowth = function () {
    var r = _re.apply(this, arguments);
    if (r) { var t = offers().map(function (c) { return RAR[c.r][0]; }).sort(function (a, b) { return rank(b) - rank(a); })[0]; R.play({ tier: t, title: '새 성장 카드 3장', kind: 'reroll' }, { handoff: true }); }
    return r;
  };
  var CHEST = '<svg viewBox="0 0 100 90"><path d="M8 40Q8 10 32 10H68Q92 10 92 40z" fill="#8a5326" stroke="#ffd98a" stroke-width="4"/><path d="M8 42H92V82H8z" fill="#6d3f1b" stroke="#ffd98a" stroke-width="4"/><path d="M24 11V82M76 11V82" stroke="#d9a653" stroke-width="7"/><path d="M39 32H61V56L50 64 39 56z" fill="#ffe08e" stroke="#7a4a10" stroke-width="3"/><circle cx="50" cy="45" r="4.500" fill="#4a2a08"/></svg>';
  B.claimChest = function () {
    var city = '', m = num(S.money), sp = V922.sp(), r;
    try { city = B.regionInfo().city; } catch (e) { warn('region', e); }
    r = _chest.apply(this, arguments);
    if (r) R.play({ tier: 'A', mark: '5승', title: city + ' 보상 상자', subtitle: won(S.money - m) + ' · SP +' + (V922.sp() - sp), svg: CHEST, kind: 'chest' });
    return r;
  };

  /* ======================================================================
     6. 착용 글러브 색 — 로비 · 상점 · 선수 화면과 시합의 내 선수
        의상 원화에 글러브 색이 함께 그려져 있어 무엇을 껴도 색이 그대로였다.
        원화의 '글러브 자리'만 오려 같은 그림을 한 번 더 얹고 그 조각에만 색 필터를 건다.
        조각 밖(피부 · 머리 · 옷)은 원화 그대로다. 오림선은 원화에서 뽑은 다각형(포즈별 1개, 피부톤 공통).
        의상이 달라도 손 자리가 같아 로비는 t1 원화 한 장, 시합은 t1·t2 포즈 원화로 모두 덮는다.
     ====================================================================== */
  var CUT = {'idle-t1':'M210 421 200 421 192 418 187 414 184 408 184 394 190 388 187 382 188 370 182 356 182 350 188 344 200 338 210 338 214 344 218 356 218 360 222 366 229 380 232 396 228 408 220 417ZM46 427 24 426 18 423 12 416 9 410 8 398 9 390 13 376 17 370 15 368 16 352 20 346 26 343 44 343 50 345 56 352 56 362 54 370 64 382 69 392 69 402 66 408 62 410 61 416 54 423Z','guard-t1':'M310 282 292 281 284 274 282 270 282 250 270 237 268 237 262 230 258 222 258 216 260 210 267 204 267 202 272 194 284 186 290 185 304 190 318 202 324 214 325 236 321 250 322 272 316 279ZM170 293 154 287 148 282 143 272 144 264 151 250 156 246 156 238 169 212 182 200 190 198 192 196 198 196 214 204 222 214 224 212 228 216 230 224 234 222 236 224 236 228 227 238 225 246 216 256 208 258 202 256 198 262 188 270 183 280 183 282 174 291Z','jab-t1':'M286 288 282 288 278 286 268 274 266 268 258 262 250 252 240 253 234 250 229 244 226 238 224 239 221 236 218 230 218 226 221 222 220 220 222 216 224 214 228 214 230 216 238 204 250 195 262 192 276 199 286 208 295 228 296 240 301 246 309 258 310 264 306 274 294 285ZM40 265 30 265 20 261 12 254 8 246 7 230 10 222 12 218 20 209 34 203 52 202 62 204 76 210 80 209 98 211 106 216 110 224 110 236 108 242 102 251 98 253 88 253 76 250 64 258 52 259 46 263Z','cross-t1':'M40 267 26 266 16 260 10 254 6 244 5 232 8 220 11 216 22 206 32 201 36 202 38 200 44 199 58 199 72 203 84 209 106 209 115 216 119 228 118 238 114 248 106 255 90 255 82 251 70 259 58 259 48 265ZM294 298 291 294 294 292 296 294 298 292 292 288 286 280 283 282 286 286 280 291 275 286 274 283 264 280 256 272 250 275 244 275 238 273 232 266 229 262 227 252 227 246 230 234 226 235 221 232 221 224 224 220 223 218 226 215 230 212 234 212 250 200 256 200 258 202 258 210 262 210 272 215 276 214 286 224 294 236 297 248 306 254 316 266 316 280 312 286 304 296 296 296Z','weave-t1':'M268 315 260 314 248 302 244 296 234 292 222 280 218 285 208 285 200 282 194 276 192 277 185 270 183 266 189 260 190 250 194 236 201 224 208 217 218 213 230 213 242 219 254 227 265 240 272 254 273 262 276 262 291 278 292 290 289 298 280 310ZM120 340 114 340 110 337 108 340 102 338 94 328 90 318 86 316 75 304 66 288 66 272 73 254 82 243 94 236 108 237 120 244 128 244 135 250 138 256 137 268 129 278 130 290 128 294 128 296 138 310 138 320 134 328 126 336Z','guard-t2':'M312 284 302 284 296 282 292 280 284 272 283 262 285 260 286 248 278 236 267 226 263 218 264 206 272 198 274 198 275 194 286 183 294 180 308 182 320 190 330 202 335 214 335 230 330 248 327 252 325 274 316 283ZM168 297 166 297 160 292 150 289 136 276 134 272 135 262 143 250 149 244 149 238 155 224 154 222 164 208 178 194 188 192 198 193 208 197 219 210 225 230 224 240 220 248 208 259 206 256 198 256 196 254 194 256 194 258 186 266 184 278 180 286Z','jab-t2':'M292 286 280 274 272 260 268 258 258 249 250 253 232 234 230 226 234 210 239 202 250 191 256 188 276 187 295 204 300 218 303 222 302 224 304 226 303 226 305 236 318 254 320 262 316 270 304 281 296 283ZM40 260 28 259 22 256 10 244 7 238 6 224 7 216 12 206 22 197 34 192 44 190 62 191 74 195 84 201 104 202 108 204 116 212 118 216 118 230 115 236 106 246 94 246 84 243 68 250 60 249 54 256Z','cross-t2':'M312 285 301 274 301 272 294 262 294 258 278 243 272 249 255 234 253 230 252 216 255 208 264 194 272 186 280 182 296 181 310 191 318 198 320 204 323 206 328 226 327 234 332 238 340 252 341 262 339 266 326 279 320 282 316 282ZM38 261 28 260 20 256 10 246 5 234 6 216 13 204 24 196 40 190 62 190 74 193 86 199 110 201 121 212 122 226 120 232 118 236 108 246 84 244 76 248 62 247 56 255 48 259Z','weave-t2':'M218 335 214 335 208 331 194 316 191 306 198 296 198 292 206 283 210 285 212 282 214 272 218 266 217 262 232 247 236 245 242 245 248 242 258 242 268 246 276 254 284 270 286 276 286 290 284 294 268 309 262 304 260 304 248 314 240 316 226 330ZM324 345 314 341 302 330 298 322 298 318 310 300 308 292 303 282 302 276 304 268 312 260 318 259 328 248 334 245 344 245 352 249 360 256 365 264 370 278 370 290 366 300 358 310 344 322 338 334Z'};
  var gdefs = null;
  /* 원화 밝기(빨강/파랑 가죽) → 그림자 · 본색 · 광택 */
  function gloveDefs() {
    if (gdefs && gdefs.isConnected) return;
    var h = Object.keys(CUT).map(function (k) { return '<clipPath id="v941c-' + k + '"><path d="' + CUT[k] + '"/></clipPath>'; }).join('');
    GEAR.glove.forEach(function (g) {
      var c = [1, 3, 5].map(function (i) { return parseInt(g.col.substr(i, 2), 16) / 255; });
      var tb = c.map(function (v, i) { return '<feFunc' + 'RGB'[i] + ' type="table" tableValues="' + [v * 0.12, v * 0.26, v * 0.58, v * 0.96, v + (1 - v) * 0.4].map(function (x) { return x.toFixed(3); }).join(' ') + '"/>'; }).join('');
      [['t1', '.9 .32 0 0 0 '], ['t2', '0 .7 .85 0 0 ']].forEach(function (f) {
        h += '<filter id="v941' + f[0] + g.id + '" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feColorMatrix values="' + f[1] + f[1] + f[1] + '0 0 0 1 0"/><feComponentTransfer>' + tb + '</feComponentTransfer></filter>';
      });
    });
    gdefs = document.createElement('div'); gdefs.setAttribute('aria-hidden', 'true'); gdefs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    gdefs.innerHTML = '<svg width="0" height="0"><defs>' + h + '</defs></svg>';
    document.body.appendChild(gdefs);
  }
  /* 기본 글러브(glove0)는 의상 원화에 그려진 짝 그대로 둔다 */
  function gloveOf(gear) { var id = gear && gear.glove; return id && id !== 'glove0' && GEAR.glove.some(function (g) { return g.id === id; }) ? id : ''; }
  function gloveSVG(id, pose, set, tone, cls, fit) {
    gloveDefs();
    var w = pose === 'idle' ? 241 : 415;
    return '<svg class="v941-gl' + cls + '" data-v941-glove="' + id + '" viewBox="0 0 ' + w + ' 600" preserveAspectRatio="' + fit + '" aria-hidden="true"><g clip-path="url(#v941c-' + pose + '-' + set + ')"><image href="' + V932.DIR + pose + '-' + set + '-' + tone + '.webp" width="' + w + '" height="600" preserveAspectRatio="none" filter="url(#v941' + set + id + ')"/></g></svg>';
  }
  function withGlove(h, gear) {
    var id = gloveOf(gear); if (!id || typeof h !== 'string') return h;
    return h.replace(/<img class="v932-fig" src="[^"]*idle-(?!base)\w+-(lt|md|dk)\.webp"[^>]*>/g, function (m, tone) { return m + gloveSVG(id, 'idle', 't1', tone, ' v932-fig', 'xMidYMax meet'); });
  }
  var _art = window.artOf, _le = window.lookEditorHTML;
  window.artOf = function (o) {
    var h = _art.apply(this, arguments);
    try { return withGlove(h, (o && o.gear) || (window.S && S.gear)); } catch (e) { warn('glove', e); return h; }
  };
  if (_le) window.lookEditorHTML = function () {
    var h = _le.apply(this, arguments);
    try { return withGlove(h, window.S && S.gear); } catch (e) { warn('glove', e); return h; }
  };
  /* 시합: v9.40 이 세운 포즈 네 장 위에 한 번만 얹는다 */
  setInterval(function () {
    var f = document.getElementById('fme'), r = f && $('.v940-rig', f); if (!r || !window.S) return;
    var id = gloveOf(S.gear); if ((r.__v941 || '') === id) return;
    r.__v941 = id;
    try {
      $$('.v941-gl', r).forEach(function (e) { e.remove(); });
      if (id) $$('.lay', r).forEach(function (l) {
        var m = /(\w+)-(t1|t2)-(\w+)\.webp/.exec($('.bs', l).getAttribute('src')); if (!m) return;
        var im = $$('img:not(.ht)', l);
        im[im.length - 1].insertAdjacentHTML('afterend', gloveSVG(id, m[1], m[2], m[3], '', 'none'));
      });
    } catch (e) { warn('glove', e); }
  }, 100);
})();
