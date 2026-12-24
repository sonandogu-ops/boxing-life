/* v9.34 — 스토어급 비주얼 v2
   ① 관장 면담 화면 ② 미트치기 · 콤보 타이밍 화면 ③ 전용 일러스트 아이콘 10종
   판정 · 보상 · 효과 수치는 v9.33 엔진(window.V933)이 그대로 쥐고, 여기서는 그리기만 한다.
   그림 경로는 전부 assets/v934/manifest.json(V934DATA)에서 온다. 새 저장값은 S.v934 안에만. */
(function () {
  'use strict';
  if (window.__v934 || !window.V933 || !window.V934DATA) return;
  window.__v934 = true;

  var D = window.V934DATA, B = window.V933, V = window.V934 = { DATA: D };
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function warn(w, e) { if (window.console) console.warn('[v934] ' + w, e); }
  function comma(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function by(list, id) { return D[list].filter(function (x) { return x.id === id; })[0]; }
  function path(x) { return D.basePath + x.file; }
  function pic(x, cls, alt) { return '<img class="' + cls + '" src="' + path(x) + '" alt="' + (alt || '') + '" draggable="false">'; }
  /* 공통 라운드 프레임(.v934-ic)을 두른 전용 아이콘 */
  function ic(id) { return pic(by('icons', id), 'v934-ic'); }
  V.ic = ic; V.url = function (list, id) { return path(by(list, id)); };

  /* 저장: 없으면 만든다. 옛 세이브(v9.32 · v9.33)는 손대지 않는다 */
  function store() {
    if (!S.v934 || typeof S.v934 !== 'object') S.v934 = {};
    if (!S.v934.mitt || typeof S.v934.mitt !== 'object') S.v934.mitt = { bag: 0, rope: 0 };
    return S.v934;
  }
  V.store = store;

  /* CSS 에서 쓰는 배경도 manifest 경로로 */
  document.documentElement.style.setProperty('--v934-office', 'url("' + V.url('backgrounds', 'bg-coach-office') + '")');
  document.documentElement.style.setProperty('--v934-gym', 'url("' + V.url('backgrounds', 'bg-mitt-gym') + '")');

  /* ======================================================================
     1. 관장 면담
     ====================================================================== */
  var SIL = { inf: 'infighter', out: 'outboxer', cnt: 'counter', sw: 'switch' };
  var DAYIC = { train: 'train', rest: 'rest', people: 'bond' };
  function chips(fx) { return B.fxChips(fx).replace(/ (▲|▼)/g, '$1'); }
  B.talkHTML = function () {
    var d = B.data(), used = d.dayAt === num(S.months), who = esc(gymTitle());
    var hurt = S.injury > 0 || hpOf() < 15;
    return '<div class="v933 v933-talk v934-talk"><div class="v933-chat" data-v933-chat="1">' +
      B.talkLog().map(function (m) {
        return m.me ? '<div class="v933-bub me">' + esc(m.t) + '</div>' :
          '<div class="v933-bub">' + pic(D.coachFace, 'v934-face') + '<div><small>' + who + '</small><p>' + esc(m.t).replace('앉아라. ', '앉아라.<br>') + '</p></div></div>';
      }).join('') + '</div>' +
      '<section><div class="v934-sec"><b>복싱 스타일</b><span>' + (d.style ? '언제든 바꿀 수 있어요' : '하나를 골라 주세요') + '</span></div><div class="v933-stys">' +
      Object.keys(B.STY).map(function (k) {
        var s = B.STY[k], on = d.style === k;
        return '<button type="button" class="v933-sty' + (on ? ' on' : '') + '" data-v933-style="' + k + '" aria-pressed="' + on + '" onclick="V933.setStyle(\'' + k + '\')">' +
          '<span class="sil">' + pic(by('styles', SIL[k]), '') + '</span><span class="tx"><b>' + s.nm + '</b><small>' + s.d + '</small><span class="fx">' +
          (k === 'sw' ? '<i class="up">모든 능력치▲1</i>' : chips(s.fx)) + '</span></span>' +
          (on ? '<span class="pk"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.4 4.8 9 10 3.2"/></svg>선택</span>' : '') + '</button>';
      }).join('') + '</div></section>' +
      '<section><div class="v934-sec"><b>오늘 하루</b><span>' + (used ? '이번 달은 골랐어요' : '한 달에 한 번 · AP를 쓰지 않아요') + '</span></div><div class="v933-days">' +
      B.dayCards().map(function (c) {
        return '<button type="button" class="v933-day' + (used && d.dayK === c.k ? ' on' : '') + '" data-v933-day="' + c.k + '" onclick="V933.pickDay(\'' + c.k + '\')"' +
          (used || (c.k === 'train' && hurt) ? ' disabled' : '') + '>' + ic(DAYIC[c.k]) + '<b>' + c.nm + '</b><small>' + c.d + '</small><span class="fx">' + chips(c.fx) + '</span></button>';
      }).join('') + '</div></section></div>';
  };

  /* ======================================================================
     2. 미트치기 · 콤보 타이밍
     ====================================================================== */
  var STEPS = ['몸풀기', '1라운드', '2라운드', '러시 타임'];
  var GOAL = 2650, LEAD = 1100, RING = 700;                      /* 레일 위 표시가 출발하는 때 / 링이 좁혀지기 시작하는 때(ms) */
  var MODE = { bag: '왼손 잽과 오른손 스트레이트 위주', rope: '가드와 회피 위주' };
  /* bg-mitt-gym.webp(756×1344) 안에서 미트 두 개의 중심. 화면 크기가 달라도 링이 미트 위에 놓인다 */
  var PADS = [{ x: 213, y: 726 }, { x: 507, y: 787 }];
  var mv = null;

  function star(n, r1, r2) {
    for (var p = [], i = 0; i < n * 2; i++) {
      var r = i % 2 ? r2 : r1 * (i % 4 ? 0.72 : 1), a = Math.PI * i / n - 1.35;
      p.push((r * Math.cos(a)).toFixed(1) + ',' + (r * Math.sin(a)).toFixed(1));
    }
    return p.join(' ');
  }
  function burst(id) {
    var ray = '', dot = '', i, a;
    for (i = 0; i < 10; i++) { a = i * 0.628 + 0.25; ray += 'M' + (74 * Math.cos(a)).toFixed(1) + ' ' + (74 * Math.sin(a)).toFixed(1) + 'L' + (92 * Math.cos(a)).toFixed(1) + ' ' + (92 * Math.sin(a)).toFixed(1); }
    for (i = 0; i < 9; i++) { a = i * 0.7; dot += '<rect x="-3.5" y="-3.5" width="7" height="7" rx="1.6" transform="translate(' + (86 * Math.cos(a)).toFixed(1) + ' ' + (82 * Math.sin(a)).toFixed(1) + ') rotate(' + i * 31 + ')"/>'; }
    return '<svg class="burst" viewBox="-100 -100 200 200" aria-hidden="true"><defs><radialGradient id="' + id + '" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="78"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff3bf"/><stop offset=".68" stop-color="#ffc24d"/><stop offset="1" stop-color="#ff9d2a" stop-opacity="0"/></radialGradient></defs>' +
      '<circle r="62" fill="url(#' + id + ')" opacity=".6"/><polygon points="' + star(9, 82, 19) + '" fill="url(#' + id + ')"/><polygon points="' + star(6, 56, 11) + '" fill="#fffdf0"/><path d="' + ray + '" stroke="#ffe9ae" stroke-width="2.4" stroke-linecap="round" fill="none"/><g fill="#ffd67a">' + dot + '</g></svg>';
  }
  function gauge(cls, name, icon, arrow) {
    return '<div class="gz ' + cls + '" role="img" aria-label="' + name + '"><span class="lb">' + name + '</span><span class="tk"><i></i></span>' +
      '<svg viewBox="0 0 12 20" aria-hidden="true"><path d="' + icon + '"/><path class="ar" d="' + arrow + '"/></svg></div>';
  }
  function target(ln) {
    return '<div class="tg t' + ln + '" data-v934-target="' + ln + '"><i class="base"></i>' + (ln < 2 ? burst('v934b' + ln) : '<i class="pulse"></i>') + '<span class="rb" aria-hidden="true"></span></div>';
  }
  function pad(ln, name, key, gl) {
    return '<button type="button" class="pad p' + ln + '" data-v933-pad="' + ln + '" aria-label="' + name + '"><span class="in">' + pic(by('glyphs', gl), 'gl') + '<b>' + name + '</b><kbd>' + key + '</kbd></span></button>';
  }
  function goalOf(k) { return Math.max(GOAL, num(store().mitt[k])); }
  function me() { var a = B.data().avatarId, P = B.DATA.avatars, x = P.base.concat(P.locked).filter(function (i) { return i.id === a; })[0] || P.base[0]; return B.DATA.basePath + x.file; }

  /* 배경을 화면에 꽉 채우고(cover), 미트 · 레일 · 버튼의 자리를 한 번에 계산한다 */
  function layout() {
    if (!mv) return;
    var st = mv.st, W = st.clientWidth, H = st.clientHeight, u = W / 390, k = Math.max(W / 756, H / 1344) * 1.143;
    var ox = (W - 756 * k) / 2, oy = (H - 1344 * k) * 0.595;
    mv.bg.style.cssText = 'width:' + 756 * k + 'px;height:' + 1344 * k + 'px;transform:translate(' + ox + 'px,' + oy + 'px)';
    st.style.setProperty('--u', u + 'px');
    var bot = H - 139 * u;
    mv.at = PADS.map(function (p) { return { x: p.x * k + ox, y: p.y * k + oy }; });
    mv.at.push({ x: W / 2, y: Math.max(mv.at[1].y + 60 * u, bot - 107 * u) });
    mv.from = [{ x: 67 * u, y: bot }, { x: 324 * u, y: bot }, { x: W / 2, y: bot }];
    var g = ''; mv.to = [];
    mv.at.forEach(function (a, i) {
      var f = mv.from[i], el = $('.tg.t' + i, st), top = a.y + (i < 2 ? 66 : 32) * u, t = (top - a.y) / (f.y - a.y), x = a.x + (f.x - a.x) * t;
      el.style.left = a.x + 'px'; el.style.top = a.y + 'px';
      mv.to[i] = { x: x, y: top };                               /* 레일 위 표시는 링 앞에서 멈춘다 */
      if (top >= bot) return;
      var n = 14 * u, w = (i < 2 ? 20 : 24) * u;
      g += '<g class="r' + i + '"><path class="fl" d="M' + (x - n) + ' ' + top + 'L' + (x + n) + ' ' + top + 'L' + (f.x + w) + ' ' + bot + 'L' + (f.x - w) + ' ' + bot + 'Z"/>' +
        '<path class="ed" d="M' + (x - n) + ' ' + top + 'L' + (f.x - w) + ' ' + bot + 'M' + (x + n) + ' ' + top + 'L' + (f.x + w) + ' ' + bot + '"/>' +
        '<path class="ds" d="M' + f.x + ' ' + bot + 'L' + x + ' ' + top + '"/></g>';
    });
    mv.rail.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    mv.rail.innerHTML = '<defs>' + ['#ffb85e', '#5aa2ff', '#4fe0b0'].map(function (c, i) {
      return '<linearGradient id="v934r' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c + '" stop-opacity=".08"/><stop offset="1" stop-color="' + c + '" stop-opacity=".62"/></linearGradient>';
    }).join('') + '</defs>' + g;
  }
  function replay(el, cls) { el.classList.remove('go'); void el.offsetWidth; el.className = cls; }

  B.mittView = {
    pick: function () {
      var b = B.data().rhythm, M = B.RH.modes, ok = B.rhPaid();
      return '<div class="v934-pick"><div class="cv"><h3>미트치기</h3><p>링이 미트에 딱 겹치는 순간에 치세요. 정확할수록 능력치가 더 올라요.</p></div><div class="v933-days two">' +
        Object.keys(M).map(function (k) {
          var m = M[k];
          return '<button type="button" class="v933-day" data-v933-rh="' + k + '" onclick="V933.startRhythm(\'' + k + '\')"><span class="gt ' + k + '">' + pic(by('glyphs', k === 'bag' ? 'glove' : 'guard'), '') + '</span><b>' + m.nm + '</b><small>' + MODE[k] + '</small>' +
            '<span class="fx"><i class="up">' + STAT_NAMES[m.main] + ' · ' + STAT_NAMES[m.sub] + '</i><i>최고 콤보 ' + num(b[k]) + '</i></span></button>';
        }).join('') + '</div><p class="ct" data-v933-rhcost="1">' + (ok ? 'AP 1 · HP ' + B.RH.hp + '을 써요. 끝까지 해야 소모돼요.' : '지금은 연습만 할 수 있어요 (AP·HP가 모자라거나 부상 중). 능력치는 오르지 않아요.') + '</p>' +
        '<button type="button" class="v933-btn wide" onclick="UI.closeSheet()">다음에 하기</button></div>';
    },
    open: function (rh) {
      OV.innerHTML = '<div class="v934-mitt v933-game" data-mode="' + rh.k + '"><div class="st">' +
        '<img class="bg" src="' + V.url('backgrounds', 'bg-mitt-gym') + '" alt="" draggable="false"><i class="vg"></i>' +
        '<svg class="rail" aria-hidden="true"></svg>' +
        '<div class="hud"><div class="pl me"><img src="' + me() + '" alt=""><span><small>내 점수</small><b data-m="score">0</b></span></div>' +
        '<div class="pl cb"><b><em data-m="combo">0</em> 콤보</b><small data-m="add">+0</small></div>' +
        '<div class="pl go"><small>목표</small><b>' + comma(goalOf(rh.k)) + '</b></div>' +
        '<button type="button" class="pl ps" data-v934-pause="1" aria-label="일시정지" onclick="V933.rhPause(true)"><i></i><i></i></button></div>' +
        '<div class="steps">' + STEPS.map(function (s) { return '<span>' + s + '</span>'; }).join('') + '</div>' +
        gauge('sta', '스태미나', 'M7 0 1.6 7h3.6L4 12.4 10.4 5H6.6Z', 'M2.5 15.5 6 19 9.5 15.5') +
        gauge('rus', '러시', 'M6.6 0C7 3 10.4 4.6 10.4 8.2A4.4 4.4 0 0 1 1.6 8.2C1.6 6 3 5 3.2 3.4 4.4 4 4.8 5 4.9 6 6 4.600 6.900 2.600 6.600 0Z', 'M2.5 19 6 15.500 9.500 19') +
        [0, 1, 2].map(target).join('') +
        '<div class="nts">' + rh.notes.map(function (n) { return '<i class="nt l' + n.ln + '" data-v934-ring="' + n.ln + '"></i><i class="mk l' + n.ln + '"></i>'; }).join('') + '</div>' +
        '<div class="big" aria-hidden="true"></div>' +
        '<div class="pads">' + pad(0, '왼손 잽', 'F', 'glove') + pad(2, '가드/회피', 'SPACE', 'guard') + pad(1, '오른손 스트레이트', 'J', 'glove') + '</div>' +
        '<div class="pz" hidden><div><b>잠깐 멈춤</b><p>지금 그만두면 AP와 HP는 쓰지 않아요.</p><button type="button" class="v933-btn hot wide" onclick="V933.rhPause(false)">계속하기</button><button type="button" class="v933-btn wide q" onclick="V933.quitGame()">그만하기</button></div></div>' +
        '</div></div>';
      var st = $('.v934-mitt .st', OV), nt = $$('.nt', st), mk = $$('.mk', st);
      mv = { st: st, bg: $('.bg', st), rail: $('.rail', st), big: $('.big', st), steps: $$('.steps span', st), sta: $('.sta .tk i', st), rus: $('.rus .tk i', st), pz: $('.pz', st), m: {}, score: 0, last: -1, miss: 0, on: [] };
      $$('[data-m]', st).forEach(function (e) { mv.m[e.getAttribute('data-m')] = e; });
      mv.els = rh.notes.map(function (n, i) { return { r: nt[i], k: mk[i] }; });
      mv.pads = [0, 1, 2].map(function (i) { return $('.pad.p' + i, st); });
      mv.pads.forEach(function (p, i) { p.addEventListener('pointerdown', function (e) { e.preventDefault(); B.rhTap(i); }); });
      st.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      layout(); this.sync(rh, 0);
    },
    alive: function () { return !!(mv && mv.st.isConnected); },
    /* 단계 칸 · 게이지: 보여 주기만 한다(보상 계산에는 쓰지 않는다) */
    sync: function (rh, hit) {
      var step = Math.min(3, Math.floor(hit / (rh.notes.length / 4)));
      mv.steps.forEach(function (e, i) { e.className = i < step ? 'past' : i === step ? 'now' : ''; });
      var sta = Math.max(6, 100 - hit * 1.9 - mv.miss * 5), rus = Math.min(100, rh.combo / 12 * 100);
      mv.sta.style.clipPath = 'inset(' + (100 - sta) + '% 0 0 0)'; mv.rus.style.clipPath = 'inset(' + (100 - rus) + '% 0 0 0)';
      mv.st.classList.toggle('rush', step === 3 || rus >= 100);
    },
    judge: function (rh, n, g, hit) {
      if (!this.alive()) return;
      var e = mv.els[rh.notes.indexOf(n)], add = g === 'miss' ? 0 : (g === 'perfect' ? 100 : 60) + Math.min(rh.combo - 1, 10) * 10;
      e.r.style.opacity = e.k.style.opacity = 0;
      mv.score += add; if (g === 'miss') mv.miss++;
      mv.m.score.textContent = comma(mv.score); mv.m.combo.textContent = rh.combo; mv.m.add.textContent = '+' + add;
      var t = $('.tg.t' + n.ln, mv.st);
      $('.rb', t).textContent = { perfect: '완벽!', good: '좋아!', miss: '놓침' }[g];
      replay(t, 'tg t' + n.ln + ' go ' + g);
      if (n.ln === 1 && g !== 'miss' && mv.last === 0) { mv.big.innerHTML = '<span>원-투!</span>'; replay(mv.big, 'big go'); }
      mv.last = g === 'miss' ? -1 : n.ln;
      this.sync(rh, hit);
    },
    press: function (ln) {
      var p = mv && mv.pads[ln]; if (!p) return;
      p.classList.add('hit'); setTimeout(function () { p.classList.remove('hit'); }, 110);
    },
    frame: function (rh, el) {
      if (!this.alive()) return;
      for (var i = 0; i < rh.notes.length; i++) {
        var n = rh.notes[i], dt = n.at - el; if (n.g) continue;
        if (dt > LEAD) break;                                    /* 박자는 시간순이라 뒤는 아직 볼 일이 없다 */
        var e = mv.els[i], a = mv.at[n.ln], f = mv.from[n.ln], z = mv.to[n.ln], q = Math.min(1, 1 - dt / LEAD);
        e.k.style.opacity = Math.max(0, Math.min(0.95, dt / 160)).toFixed(2);
        e.k.style.transform = 'translate(' + (f.x + (z.x - f.x) * q).toFixed(1) + 'px,' + (f.y + (z.y - f.y) * q).toFixed(1) + 'px)';
        if (dt > RING) continue;
        var s = 1 + Math.max(0, dt) / RING * 1.05;
        e.r.style.opacity = Math.min(1, 1.15 - Math.max(0, dt) / RING).toFixed(2);
        e.r.style.transform = 'translate(' + a.x.toFixed(1) + 'px,' + a.y.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')';
      }
    },
    pause: function (on) { if (mv) { mv.pz.hidden = !on; mv.st.classList.toggle('held', on); } },
    close: function (rh) {
      if (!mv) return;
      var m = store().mitt, goal = goalOf(rh.k);
      V.last = { score: mv.score, goal: goal, best: mv.score > num(m[rh.k]) };
      if (V.last.best) m[rh.k] = mv.score;                       /* 저장은 바로 뒤 finishRhythm 이 한다 */
      mv = null;
    },
    result: function (r, rank, newBest) {
      var x = V.last || { score: r.perfect * 100 + r.good * 60, goal: goalOf(r.k) }; V.last = null;
      return '<div class="v933-fin"><span class="v934-rib"><span>' + (rank === 'S' ? '완벽한 미트!' : rank === 'A' ? '손이 살아 있다!' : rank === 'B' ? '좋은 땀이다' : '다음엔 더 가볍게') + '</span></span>' +
        '<span class="rk" data-v933-rhrank="' + rank + '">' + rank + '</span><h3>정확도 ' + Math.round(r.acc * 100) + '%</h3>' +
        '<div class="sc"><b>' + comma(x.score) + '</b><span>목표 ' + comma(x.goal) + (x.score >= x.goal ? ' 달성' : '') + '</span></div>' +
        '<div class="v933-kv"><div><small>완벽</small><b>' + r.perfect + '</b></div><div><small>좋음</small><b>' + r.good + '</b></div><div><small>놓침</small><b>' + r.miss + '</b></div><div><small>최고 콤보</small><b>' + r.best + '</b></div></div>' +
        '<p class="gain">' + (r.paid ? r.got.join(' · ') + ' · HP -' + B.RH.hp : '연습이라 능력치는 그대로예요') + (newBest ? ' · 콤보 신기록' : '') + '</p></div>' +
        '<div class="v933-row"><button type="button" class="v933-btn" onclick="V933.openRhythm()">한 번 더</button><button type="button" class="v933-btn hot" onclick="V933.closeResult()">확인</button></div>';
    }
  };
  window.addEventListener('resize', layout);
  /* ESC · P = 일시정지. 게임 중에는 다른 단축키(뒤로 가기)보다 먼저 받는다 */
  window.addEventListener('keydown', function (e) {
    var g = B.games().rh; if (!g || (e.code !== 'Escape' && e.code !== 'KeyP') || e.repeat) return;
    e.preventDefault(); e.stopImmediatePropagation(); B.rhPause(!g.held);
  }, true);

  /* ======================================================================
     3. 전용 아이콘 — 시스템 이모지 · 선 아이콘 자리를 채운다
     ====================================================================== */
  var EM = {}; D.icons.forEach(function (i) { EM[i.emoji.replace(/\uFE0F/g, '')] = i.id; });
  function bare(t) { return String(t).replace(/\uFE0F/g, '').trim(); }
  /* 이모지 하나만 들어 있는 아이콘 칸을 전용 그림으로. 방 꾸미기 소품(.v8-rm)은 물건 그 자체라 건드리지 않는다 */
  function sweep(root) {
    if (!root) return;
    $$('.em, .ic, .ei', root).forEach(function (e) {
      var id = !e.firstElementChild && EM[bare(e.textContent)];
      if (id && !(e.closest && e.closest('.v8-rm'))) { e.innerHTML = ic(id); e.classList.add('v934-has'); }
    });
    /* '🔥 연타 콤보' 처럼 제목 앞에 붙은 이모지 */
    $$('b, button', root).forEach(function (e) {
      var t = e.firstChild; if (!t || t.nodeType !== 3) return;
      var m = /^\s*(\S+)\s+/.exec(t.nodeValue), id = m && EM[bare(m[1])];
      if (id) { t.nodeValue = ' ' + t.nodeValue.slice(m[0].length); e.insertAdjacentHTML('afterbegin', ic(id)); }
    });
  }
  V.sweep = sweep;
  function put(el, id) { if (el && !$('.v934-ic', el)) { var s = $('svg', el); if (s) s.outerHTML = ic(id); else el.innerHTML = ic(id); } }

  var GO = { prof: 'wardrobe', bond: 'bond', talk: 'chat', trial: 'ranking', rhythm: 'train', staff: 'quest', openProfile: 'wardrobe', openBond: 'bond', openTalk: 'chat', openStaff: 'quest' };
  function entries(root) {
    $$('[data-v933-go], [data-v933-menu]', root).forEach(function (b) {
      var id = GO[b.getAttribute('data-v933-go') || b.getAttribute('data-v933-menu')], s = $('span', b);
      if (id && s) s.innerHTML = ic(id);
    });
  }

  /* 하단 탭: 짝이 있는 훈련 · 지도 · 상점은 그림, 짝이 없는 거점 · 선수 · 시합은 같은 프레임에 선 아이콘 */
  var TAB = { train: 'train', map: 'map', shop: 'shop' };
  var _nav = V930U.navHTML;
  V930U.navHTML = function () {
    var h = _nav.apply(this, arguments);
    try {
      return h.replace(/(data-v930-tab="(\w+)"[^>]*>)(<svg[\s\S]*?<\/svg>)/g, function (a, head, k, svg) {
        return head + (TAB[k] ? ic(TAB[k]) : '<i class="v934-ic ln">' + svg + '</i>');
      });
    } catch (e) { warn('nav', e); return h; }
  };

  var _lobby = window.v7Lobby;
  window.v7Lobby = function () {
    var r = _lobby.apply(this, arguments);
    try {
      if (window.S) {
        store();
        [['look', 'wardrobe'], ['rank', 'ranking'], ['talk', 'chat']].forEach(function (x) { put($('.v932-fb[data-v932-fb="' + x[0] + '"]'), x[1]); });
        put($('#btnTrain .bi'), 'train');
        sweep($('.v7-lobby'));
      }
    } catch (e) { warn('lobby', e); }
    return r;
  };
  if (UI.v7Lobby) UI.v7Lobby = window.v7Lobby;

  var _fill = window.v7Fill;
  window.v7Fill = function (sc) {
    var r = _fill.apply(this, arguments);
    try { entries(sc); sweep(sc); } catch (e) { warn('fill', e); }
    return r;
  };
  /* v9.31 이 장면을 채운 뒤에 끼워 넣는 카드(연타 콤보 등)까지 훑는다 */
  function sweepTop() { var top = V7.stack[V7.stack.length - 1]; if (top) try { sweep(top.el); } catch (e) { warn('sweep', e); } }
  var _ref = window.v7Refresh;
  window.v7Refresh = function () {
    var r = _ref.apply(this, arguments);
    setTimeout(sweepTop, 0);
    return r;
  };
  if (UI.v7Refresh) UI.v7Refresh = window.v7Refresh;
  var _open = window.v7Open;
  window.v7Open = function (kind) {
    var r = _open.apply(this, arguments);
    try {
      if (kind === 'v933talk') {
        var b = $('.v7-scene[data-v930="v933talk"] .v7-back'), t = b && b.lastChild;
        if (t && t.nodeType === 3) t.nodeValue = '뒤로';
      }
      setTimeout(sweepTop, 0);                                   /* v9.31 은 감시자(MutationObserver)로 한 박자 늦게 끼워 넣는다 */
    } catch (e) { warn('open', e); }
    return r;
  };
  if (UI.v7Open) UI.v7Open = window.v7Open;

  var _menu = UI.v7Menu;
  UI.v7Menu = function () {
    var r = _menu.apply(this, arguments);
    try { if (V7.menuEl) entries(V7.menuEl); } catch (e) { warn('menu', e); }
    return r;
  };
  var _love = UI.v97Love;
  UI.v97Love = function () {
    var r = _love.apply(this, arguments);
    try { sweep($('.v97-act', OV)); } catch (e) { warn('love', e); }
    return r;
  };
  /* 패시브 목록: 고른 스타일은 실루엣으로 */
  var _pass = B.passives;
  B.passives = function () {
    var out = _pass.apply(this, arguments), st = B.data().style;
    try {
      out.forEach(function (p) {
        if (st && p.nm === B.STY[st].nm) p.em = '<span class="v934-sil">' + pic(by('styles', SIL[st]), '') + '</span>';
        else if (p.em === '💞') p.em = ic('bond');
        else if (p.em === '🏋️') p.em = ic('train');
        else if (p.em === '📋') p.em = ic('quest');
      });
    } catch (e) { warn('passive', e); }
    return out;
  };
})();
