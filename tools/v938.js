/* v9.38 — 첫인상
   ① 출생 화면 우드 톤 · 자세히 보기 ② 내 선수 만들기 ③ 첫 달 3스텝 안내 ④ CH.1~4 컷신 · 다시 보기
   ⑤ 용어 풀이 ⑥ 대사 다듬기 ⑦ 출발 지역 히든 특성
   모두 원본을 감싸기만 한다. 새 저장값은 S.v938 안에만. */
(function () {
  'use strict';
  if (window.__v938 || !window.V933 || !window.V936 || !window.V937) return;
  window.__v938 = true;

  var V = window.V938 = {};
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function num(v) { v = +v; return isFinite(v) ? v : 0; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function warn(w, e) { if (window.console) console.warn('[v938] ' + w, e); }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function saveNow() { try { save(); } catch (e) { warn('save', e); } }
  function any(a) { return a[Math.floor(Math.random() * a.length)]; }
  function safely(w, f) { try { return f(); } catch (e) { warn(w, e); } }

  /* ======================================================================
     0. 저장 — S.v938 = { v, onboarded, style, from, tut, tutDone, cut, hidden, tn, streak }
        cut[id]: 1~3 = 고른 답 · -1 = 이미 지나간 장면
        onboarded 가 없으면 v9.38 전에 시작한 인생: 만들기 · 안내를 다시 띄우지 않는다
     ====================================================================== */
  var CAPITAL = ['인천', '수원', '성남'], METRO = ['부산', '대구', '광주', '대전', '울산', '세종'];
  V.regionOf = function (b) {
    if (!b || b.cc !== 'KOR') return 'local';
    return b.city === '서울' ? 'seoul' : CAPITAL.indexOf(b.city) >= 0 ? 'capital' : METRO.indexOf(b.city) >= 0 ? 'metro' : 'local';
  };
  var DRILLS = ['road', 'strength', 'mitt', 'spar', 'afternoon'];
  function drillN(st) { var t = st.trainCount || {}; return DRILLS.reduce(function (a, k) { return a + num(t[k]); }, 0); }
  function meets() { try { var r = rivalState(); return r ? num(r.meets) : 0; } catch (e) { return 0; } }

  function legacy(st) {
    var c = { interview: -1, glove: -1 }, f = (st.fights || []).length;
    if (st.permission || (st.ev && st.ev.dinner)) c.permit = -1;
    if (st.permission || f) c.stamp = -1;
    if (f) c.firstbout = -1;
    if ((st.story && st.story['seo-meet']) || f > 1) c.rival = -1;
    if (st.titles || (st.flags && st.flags.cityChamp)) c.city = -1;
    if (st.pro || num(st.age) >= 19) { c.city = -1; c.nation = -1; }
    return { v: 1, tutDone: true, cut: c, from: V.regionOf(st.birth), hidden: null, tn: drillN(st), streak: 0 };
  }
  function ck(st) {
    st = st || window.S; if (!st) return null;
    var d = st.v938;
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = st.v938 = legacy(st);
    if (!d.cut || typeof d.cut !== 'object') d.cut = {};
    if (['local', 'metro', 'capital', 'seoul'].indexOf(d.from) < 0) d.from = V.regionOf(st.birth);
    if (d.hidden && !HID[d.hidden.id]) d.hidden = null;
    /* 부모님 집은 출발 지역에 있다. v9.37 은 늘 '지방'으로 적으므로 새 인생만 바로잡는다 */
    var h = d.onboarded && st.v937 && st.v937.home;
    if (h && !h.own && h.region !== d.from) h.region = d.from;
    return d;
  }
  V.state = ck;

  /* ======================================================================
     1. 출생 화면 — 지역 → 집안 → 시작. 나머지는 '자세히 보기'
     ====================================================================== */
  var moreOpen = false;
  function dressBirth() {
    var w = $('#app .bp-wrap'); if (!w || w.classList.contains('v938-birth')) return;
    w.classList.add('v938-birth');
    var k = $('.bp-kick', w), card = $('.bp-card', w);
    if (!card) {                                               /* 나라 · 도시 고르기 */
      if (k) k.innerHTML = '<b>태어날 곳 고르기</b><span>나라를 고르고, 도시를 정한다</span>';
      return;
    }
    if (k) k.innerHTML = '<b>첫 출발 · 집안 선택</b><span>어디서, 어떤 집에서 시작할까</span>';
    var home = '';
    $$('.bp-row', card).forEach(function (r) { if ($('.k', r).textContent === '가족 주거') home = $('.v', r).textContent; });
    var more = document.createElement('details');
    more.className = 'v938-more'; more.setAttribute('data-v938-more', '1'); more.open = moreOpen;
    more.innerHTML = '<summary><b>자세히 보기</b><span>출생 시각 · 살림 · 확률</span></summary><div class="in"></div>';
    more.addEventListener('toggle', function () { moreOpen = more.open; });
    var box = $('.in', more);
    ['.bp-when', '.bp-kv', '.bp-money', '.bp-odds'].forEach(function (s) { var e = $(s, card); if (e) box.appendChild(e); });
    $$('.bp-note', w).forEach(function (e) { e.removeAttribute('style'); box.appendChild(e); });
    var rule = $('.bp-rule', card); if (rule) rule.remove();
    var line = document.createElement('div');
    line.className = 'v938-home'; line.innerHTML = '<span>부모님 집</span><b></b>';
    $('b', line).textContent = home.replace(' · 부모님 명의', '');
    card.appendChild(line);
    var acts = $('.bp-acts', w), go = $('.bp-act2', w);
    if (acts) {
      card.appendChild(acts);
      var b = $$('button', acts);
      if (b[0]) b[0].textContent = '다시 뽑기';
      if (b[1]) b[1].textContent = '나라 · 도시 고르기';
    }
    if (go) go.insertAdjacentElement('afterend', more); else w.appendChild(more);
  }
  if (window.MutationObserver) new MutationObserver(function () { safely('birth', dressBirth); safely('tut', syncTut); }).observe(document.getElementById('app'), { childList: true });

  /* ======================================================================
     2. 내 선수 만들기
     ====================================================================== */
  var NAME_MAX = 8, AVS = V933DATA.avatars.base, AVALL = AVS.concat(V933DATA.avatars.locked || []);
  var STYLES9 = V.STYLES = {
    inf: { nm: '인파이터', d: '맞아도 앞으로 들어간다', fx: '힘 +4 · 근성(스태미나) +2', add: { pow: 4, sta: 2 }, train: 0,
      mono: '무서워도 앞으로 간다. 뒷걸음질은 내 방식이 아니다.' },
    out: { nm: '아웃복서', d: '발로 거리를 만든다', fx: '스피드 +4 · 회피(디펜스) +2', add: { spd: 4, def: 2 }, train: 0,
      mono: '안 맞고 이기고 싶다. 발이 멈추지 않으면 된다.' },
    all: { nm: '올라운더', d: '뭐든 고르게 배운다', fx: '모든 능력치 +1 · 훈련 효율 +1%', add: { pow: 1, spd: 1, sta: 1, tec: 1, def: 1 }, train: 1,
      mono: '아직 뭘 잘하는지 모르겠다. 그러니까 다 해 본다.' }
  };
  var SUR = '김이박최정강조윤장임한오서신권황안송류홍'.split(''), SUR2 = ['남궁', '황보', '제갈', '선우'];
  var GIVEN = ['도윤', '시윤', '하준', '지호', '은찬', '건우', '태민', '유찬', '선율', '이안', '로운', '한결', '재하', '승우', '라온'];
  V.rollName = function (not) { var n; do { n = any(SUR) + any(GIVEN); } while (n === not); return n; };
  V.cleanName = function (v) { return Array.from(String(v == null ? '' : v).replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim()).slice(0, NAME_MAX).join('').trim(); };
  /* 부르는 이름: 김도윤 → 도윤아, 번개 → 번개야, Leo → Leo */
  V.given = function (n) {
    n = String(n || '').trim();
    if (!/^[가-힣]+$/.test(n)) return n;
    if (n.length >= 3 && SUR2.indexOf(n.slice(0, 2)) >= 0) return n.slice(2);
    return n.length === 3 && SUR.indexOf(n[0]) >= 0 ? n.slice(1) : n;
  };
  V.call = function (n) { n = V.given(n == null && window.S ? S.name : n); return /[가-힣]$/.test(n) ? josa(n, '아', '야') : n; };

  function avSrc(id) { var a = AVALL.filter(function (x) { return x.id === id; })[0] || AVS[0]; return V933DATA.basePath ? V933DATA.basePath + a.file : 'assets/v933/' + a.file; }
  function pickState() {
    var c = G2.create, was = window.S && S.v933 && S.v933.avatarId;
    if (!c.v938) c.v938 = { av: '', show: was || AVS[0].id, style: 'all' };
    return c.v938;
  }
  function styleHTML(on) {
    return Object.keys(STYLES9).map(function (k) {
      var s = STYLES9[k];
      return '<button type="button" role="radio" aria-checked="' + (k === on) + '" class="v938-sty' + (k === on ? ' on' : '') + '" data-v938-style="' + k + '" onclick="V938.pickStyle(\'' + k + '\')"><b>' + s.nm + '</b><span>' + s.d + '</span><em>' + s.fx + '</em></button>';
    }).join('');
  }
  function onboardHTML(c) {
    var p = pickState();
    return '<section class="v938-ob" data-v938-ob="1">' +
      '<div class="v938-id"><span class="v938-face"><img id="v938face" src="' + avSrc(p.av || p.show) + '" alt="고른 프로필"></span><div class="tx"><label for="nameInput">이름이나 별명 <small>' + NAME_MAX + '자까지</small></label>' +
      '<div class="v938-nm"><input id="nameInput" value="' + esc(V.cleanName(c.name) || '김도윤') + '" maxlength="' + NAME_MAX + '" autocomplete="off" oninput="V938.nameHint()" aria-describedby="v938err">' +
      '<button type="button" class="v938-dice" data-v938-dice="1" onclick="V938.dice()">랜덤</button></div><p id="v938err" class="v938-err" role="alert"></p></div></div>' +
      '<div class="v938-hd"><h4>프로필</h4><button type="button" class="v938-cus" data-v938-custom="1" onclick="V938.openLook()"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l1-4L16.500 4.500l3 3L9 18z"/><path d="M14.500 6.500l3 3"/></svg>커스텀</span></button></div><div class="v938-avs" role="radiogroup" aria-label="프로필">' + AVS.map(function (a) {
        var on = a.id === (p.av || p.show);
        return '<button type="button" role="radio" aria-checked="' + on + '" aria-label="' + esc(a.name) + '" class="' + (on ? 'on' : '') + '" data-v938-av="' + a.id + '" onclick="V938.pickAvatar(\'' + a.id + '\')"><img src="' + avSrc(a.id) + '" alt=""></button>';
      }).join('') + '</div>' +
      '<h4>싸우는 방식</h4><div class="v938-stys" role="radiogroup" aria-label="싸우는 방식">' + styleHTML(p.style) + '</div>' +
      '<p class="v938-mono" id="v938mono">“' + STYLES9[p.style].mono + '”</p>' +
      '<button type="button" class="btn-go v938-go" onclick="UI.saveName()">이 선수로 시작</button></section>';
  }
  V.pickAvatar = function (id) {
    if (!G2.create) return; pickState().av = id;
    $$('[data-v938-av]').forEach(function (b) { var on = b.getAttribute('data-v938-av') === id; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    var f = $('#v938face'); if (f) f.src = avSrc(id); sfx('tap');
  };
  V.pickStyle = function (k) {
    if (!STYLES9[k] || !G2.create) return; pickState().style = k;
    $$('[data-v938-style]').forEach(function (b) { var on = b.getAttribute('data-v938-style') === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    var m = $('#v938mono'); if (m) m.textContent = '“' + STYLES9[k].mono + '”'; sfx('tap');
  };
  V.dice = function () { var i = $('#nameInput'); if (!i) return; i.value = V.rollName(i.value); V.nameHint(); sfx('card'); };
  V.nameHint = function () { var e = $('#v938err'); if (e) e.textContent = ''; };
  /* 빈 이름이면 문장을 띄우고 '' 을 돌려준다 */
  function readName() {
    var i = $('#nameInput'), n = i ? V.cleanName(i.value) : '';
    if (i && !n) { var e = $('#v938err'); if (e) e.textContent = '이름을 한 글자라도 적어 주세요.'; i.focus(); sfx('tap'); }
    else if (i) i.value = n;
    return n;
  }
  /* 커스텀 — 원래 있던 외형 편집기(헤어 · 눈매 · 피부톤 · 체격)를 만들기 화면 위에 띄운다.
     아래 화면은 다시 그리지 않으므로 적던 이름 · 고른 프로필 · 방식 · 출생지가 그대로 남는다 */
  var lookWas = null;
  V.openLook = function () {
    var c = window.G2 && G2.create, i = $('#nameInput'); if (!c || !$('.v938-ob')) return false;
    if (i) c.name = V.cleanName(i.value) || c.name;
    /* 지난 인생의 외형을 함께 고치지 않게 베껴 쓴다 */
    c.look = Object.assign({}, c.look || defaultLook()); c.body = Object.assign({}, c.body || { height: 172, weight: 56, cls: 1 });
    lookWas = { look: Object.assign({}, c.look), body: Object.assign({}, c.body) };
    OV.innerHTML = '<div class="overlay dark5 v933-ov"><div class="sheet v933-sheet v938-sheet v938-look"><h3>커스텀</h3><div class="v938-lookin">' + lookEditorHTML() + '</div>' +
      '<div class="v938-lookbt"><button type="button" class="v933-btn big" data-v938-look="cancel" onclick="V938.closeLook(false)">되돌리기</button><button type="button" class="v933-btn hot big" data-v938-look="ok" onclick="V938.closeLook(true)">이 모습으로</button></div></div></div>';
    sfx('card');
    return true;
  };
  V.closeLook = function (keep) {
    var c = window.G2 && G2.create;
    if (!keep && c && lookWas) { c.look = lookWas.look; c.body = lookWas.body; }
    lookWas = null; closeSheet(); sfx('tap');
  };
  var _rc = window.renderCreate;
  window.renderCreate = function () {
    var ed = $('.v938-lookin'); if (ed && window.G2 && G2.create && $('.v938-ob')) { ed.innerHTML = lookEditorHTML(); return; }
    var r = _rc.apply(this, arguments);
    safely('onboard', function () {
      var c = window.G2 && G2.create, page = $('#app .hub-page'); if (!c || !page || c.step !== 0) return;
      var card = $('.pcard', page); if (!card || $('.v938-ob', page)) return;
      page.classList.add('v938-page');
      var t = $('.hub-date b', page); if (t) t.textContent = '내 선수 만들기';
      card.insertAdjacentHTML('beforebegin', onboardHTML(c)); card.remove();
    });
    return r;
  };
  if (UI.renderCreate) UI.renderCreate = window.renderCreate;
  var _sn = UI.saveName;
  UI.saveName = window.saveName = function () {
    if ($('#nameInput') && !readName()) return;
    return _sn.apply(this, arguments);
  };
  /* 새 인생이 막 만들어졌을 때 한 번 — 고른 프로필 · 방식 · 출발 지역을 옮겨 적는다 */
  var _gym = UI.pickGym;
  UI.pickGym = function () {
    var was = window.S, p = G2.create && G2.create.v938, r = _gym.apply(this, arguments);
    safely('start', function () {
      if (!window.S || S === was) return;
      var k = p && STYLES9[p.style] ? p.style : 'all', add = STYLES9[k].add;
      S.v938 = { v: 1, onboarded: 1, style: k, from: V.regionOf(S.birth), tut: 0, tutDone: false, cut: {}, hidden: null, tn: 0, streak: 0 };
      for (var s in add) S.stats[s] = cl(num(S.stats[s]) + add[s], 0, 100);
      if (p && p.av) V933.equip(p.av);
      ck(); saveNow();
    });
    return r;
  };

  /* 시작한 뒤에는 이름만 고칠 수 있다 */
  V.openName = function () {
    if (!window.S || S.ended) return;
    OV.innerHTML = '<div class="overlay dark5 v933-ov"><div class="sheet v933-sheet v938-sheet"><h3>이름 바꾸기</h3><div class="v938-nm"><input id="nameInput" value="' + esc(S.name) + '" maxlength="' + NAME_MAX + '" autocomplete="off" oninput="V938.nameHint()">' +
      '<button type="button" class="v938-dice" onclick="V938.dice()">랜덤</button></div><p id="v938err" class="v938-err" role="alert"></p><p class="v938-note">앞으로의 이야기에서 이 이름으로 불려요. 프로필 사진은 프로필 메뉴에서 바꿀 수 있어요.</p>' +
      '<button type="button" class="v933-btn hot big" data-v938-rename="1" onclick="V938.rename()">이 이름으로</button><button type="button" class="v933-btn big" onclick="closeSheet()">그만두기</button></div></div>';
    sfx('card');
  };
  V.rename = function () {
    var n = readName(); if (!n || !window.S) return false;
    S.name = n; saveNow(); closeSheet(); sfx('card');
    if (V7.stack.length) v7Refresh(); else renderHome();
    return true;
  };
  var _menu = UI.v7Menu;
  UI.v7Menu = window.v7Menu = function () {
    var r = _menu.apply(this, arguments);
    safely('menu', function () {
      var b = V7.menuEl && $('.v7-menu', V7.menuEl), a = b && $('[data-v933-menu="openProfile"]', b);
      if (a && !$('[data-v938-menu]', b)) a.insertAdjacentHTML('afterend', '<button data-v938-menu="name" onclick="v7MenuClose();V938.openName()"><span class="v933-me"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l1-4L16.5 4.5l3 3L9 18z"/><path d="M14.5 6.5l3 3"/></svg></span>이름 바꾸기<span class="mr">' + esc(S.name) + '</span></button>');
    });
    return r;
  };

  /* ======================================================================
     3. 첫 달 안내 — 세 군데를 차례로 비춘다. 화면 단추는 하나도 막지 않는다
     ====================================================================== */
  var STEPS = [
    { hit: '#btnTrain', t: ['한 달에 다섯 번 움직일 수 있어요.', '[훈련 · 일상]에서 할 일을 골라 보세요.'] },
    { hit: '.v931-resbar', t: ['지금 사는 집이에요.', '집을 옮기면 회복과 훈련 효율이 달라져요.'] },
    { hit: '#v932task', also: '#btnTrain', t: ['위 카드에 이번 목표가 적혀 있어요.', '다섯 칸을 다 쓰면 한 달이 저절로 마무리돼요.'] }
  ];
  function tutOn() { var d = window.S && !S.ended && S.v938; return !!(d && d.onboarded && !d.tutDone); }
  function lobbyClear() { return !!$('.v7-lobby') && !V7.stack.some(function (x) { return x.el.isConnected; }) && !OV.innerHTML; }
  function clearTut() { $$('.v938-tut').forEach(function (e) { e.remove(); }); }
  function syncTut() {
    if (!tutOn() || !lobbyClear()) { clearTut(); return; }
    var lob = $('.v7-lobby'), i = cl(num(S.v938.tut), 0, 2), s = STEPS[i], target = $(s.hit, lob);
    if (!target) { clearTut(); return; }
    var b = target.getBoundingClientRect(), o = lob.getBoundingClientRect(), box = $('.v938-tut', lob);
    if (s.also && $(s.also, lob)) {                            /* 목표 카드까지 한 덩어리로 비춘다 */
      var c = $(s.also, lob).getBoundingClientRect();
      b = { left: Math.min(b.left, c.left), top: Math.min(b.top, c.top), right: Math.max(b.right, c.right), bottom: Math.max(b.bottom, c.bottom) };
    }
    if (!b.right) return;
    if (!box || box.getAttribute('data-v938-tut') !== String(i + 1)) {
      clearTut();
      lob.insertAdjacentHTML('beforeend', '<div class="v938-tut" data-v938-tut="' + (i + 1) + '"><i class="hole"></i><div class="say" role="dialog" aria-label="첫 달 안내 ' + (i + 1) + '/3"><small>' + (i + 1) + ' / 3</small><p>' + s.t.join('<br>') + '</p><div class="r">' +
        '<button type="button" class="skip" onclick="UI.v938TutSkip()">건너뛰기</button><button type="button" class="nx" onclick="UI.v938TutNext()">' + (i < 2 ? '다음' : '시작하기') + '</button></div></div></div>');
      box = $('.v938-tut', lob);
      var tb = $('#toastbox.on');                              /* 이미 떠 있던 토스트는 거두었다가 안내가 끝나면 다시 */
      if (tb) { var kd = $('.tk', tb), kt = kd ? kd.textContent : ''; held = [tb.textContent.slice(kt.length), kt]; tb.classList.remove('on'); }
    }
    var h = $('.hole', box), bub = $('.say', box), up = b.top - o.top > o.height / 2;
    h.style.cssText = 'left:' + (b.left - o.left - 5) + 'px;top:' + (b.top - o.top - 5) + 'px;width:' + (b.right - b.left + 10) + 'px;height:' + (b.bottom - b.top + 10) + 'px';
    bub.style.cssText = up ? 'bottom:' + (o.bottom - b.top + 20) + 'px' : 'top:' + (b.bottom - o.top + 20) + 'px';
  }
  V.syncTut = syncTut;
  function tutStep() {
    if (!tutOn()) return;
    if (S.v938.tut >= 2) { endTut(); return; }
    S.v938.tut = num(S.v938.tut) + 1; saveNow(); syncTut();
  }
  function endTut() {
    if (!tutOn()) return;
    S.v938.tutDone = true; saveNow(); clearTut();
    if (held) { var h = held; held = null; if (lobbyClear()) _toast(h[0], h[1]); }
    later();
  }
  UI.v938TutNext = function () { sfx('tap'); tutStep(); };
  UI.v938TutSkip = function () { sfx('tap'); endTut(); };
  /* 비춘 단추를 직접 누르면 그 단추는 원래 일을 하고, 안내도 다음 칸으로 넘어간다 */
  document.addEventListener('click', function (e) {
    var t = e.target, box = $('.v938-tut'); if (!box || !t.closest || t.closest('.v938-tut') || t.closest('[data-v938-tip]')) return;
    var s = STEPS[num(box.getAttribute('data-v938-tut')) - 1];
    if (s && (t.closest(s.hit) || (s.also && t.closest(s.also)))) tutStep();
  }, true);
  window.addEventListener('resize', function () { safely('tut', syncTut); });
  /* 안내가 떠 있는 동안 토스트는 버튼을 가리므로 끝난 뒤에 보여 준다 */
  var _toast = window.toast, held = null;
  window.toast = function (m, k) { if ($('.v938-tut')) { held = [m, k]; return; } return _toast.apply(this, arguments); };
  if (UI.toast) UI.toast = window.toast;
  var _pg = window.paintGuide;
  if (typeof _pg === 'function') window.paintGuide = function () { if (tutOn()) return; return _pg.apply(this, arguments); };

  /* ======================================================================
     4. 컷신 — CH.1~4 여덟 장면. 한 달에 하나, 보상은 처음 한 번
     ====================================================================== */
  function coachNm() { return (GYMS[S.gym] || GYMS.daeseong).coach || gymTitle(); }
  function mine(o) { return o[(S.v938 && S.v938.style) || 'all'] || o.all; }
  function parent(role) {                                      /* 출신 지역에 맞는 부모님 얼굴 */
    var r = safely('parent', function () { return window.P2 && P2.region && P2.region(); });
    return 'assets/p2/npc-' + role + (!r || r === 'east' ? '' : r === 'west' ? '-west' : '-warm') + '.webp';
  }
  function dining() { return 'assets/p2/bg-dining' + (function (o) { return o === 'dirt' ? '-poor' : o === 'gold' ? '-rich' : ''; })(S.v937 && S.v937.origin) + '.webp'; }
  function mot(n) { S.motiv = cl(motivOf() + n, 0, 100); }
  function fat(n) { S.fatigue = cl(num(S.fatigue) + n, 0, 100); }
  function permit() {
    S.permission = true; S.lied = false; S.flags.askedPermission = true; S.flags.permitWhen = todayLabel();
    grantCard('parent-yes');
  }
  /* w: 말하는 사람(c 관장 · m 엄마 · d 아빠 · r 서도현 · 나 · '' 지문). tag: fire 투지 · city 감각 */
  /* w: 말하는 사람(c 관장 · m 엄마 · d 아빠 · r 서도현 · me 나 · '' 지문)
     act: 한 턴씩 탭으로 넘기는 대사 · 'pick' 자리에서 선택지 3개
     opts[i].re: 그 선택에만 맞는 반응 턴(3~5개) · out: 선택 뒤 공통 마무리 턴
     tag: fire 투지 · city 감각 — v9.46b 에서도 그대로 (히든 특성 조건 유지) */
  var CUTS = V.CUTS = {
    interview: { ch: 0, title: '첫 면담', cast: 'c',
      act: [
        ['c', '왔나. 문 닫고 들어와.'],
        ['c', function () { return '네가 ' + S.name + '?'; }],
        ['me', '네.'],
        ['c', '손 좀 펴 봐라.'],
        ['', '손바닥을 내밀었다. 굳은살은 하나도 없었다.'],
        ['c', function () { return '굳은살 하나 없네. ' + V.call() + ', 여긴 왜 왔나.'; }],
        'pick'],
      opts: [
        { t: '당당하게 말하기', s: '“강해지고 싶어서요.”', tag: 'fire', eff: function () { mot(5); addTrust(1); },
          re: [['me', '강해지고 싶어서요.'], ['c', '목소리는 됐다.'], ['c', '내일 여섯 시다. 늦으면 문 잠근다.'], ['me', '…네. 여섯 시요.']] },
        { t: '한 달 계획 보여 주기', s: '“훈련이랑 공부, 시간표를 짜 왔어요.”', tag: 'city', eff: function () { addTrust(2); addStat('tec', .5); },
          re: [['me', '훈련이랑 공부, 시간표를 짜 왔어요.'], ['', '가방에서 공책을 꺼내 펼쳤다. 한 달이 빽빽하게 적혀 있었다.'], ['c', '계획은 좋다.'], ['c', '그대로 사흘만 해 봐라. 그다음에 얘기하자.'], ['me', '사흘이요? …네, 해 볼게요.']] },
        { t: '말없이 글러브 보기', s: '벽에 걸린 낡은 글러브에 눈이 간다', eff: function () { mot(3); },
          re: [['', '대답 대신 벽 쪽으로 눈이 갔다. 낡은 글러브 한 켤레가 걸려 있었다.'], ['c', '그게 마음에 드나.'], ['me', '…저거, 주인은 없어요?'], ['c', '없다. 주인 떠난 지 오래됐다.'], ['c', '껴 봐라.']] }],
      out: [['me', function () { return mine({ inf: '맞는 건 무섭다. 그래도 물러서는 게 더 싫다.', out: '맞지 않고도 이기는 사람을 봤다. 나도 그렇게 하고 싶다.', all: '뭘 잘하는지 아직 모르겠다. 여기서 찾아보고 싶다.' }); }]] },
    glove: { ch: 0, title: '첫 글러브', cast: 'c',
      act: [
        ['c', '가기 전에, 이거 가져가라.'],
        ['', '테이프를 두 번 감은 빨간 글러브였다. 안쪽에 오래된 땀 냄새가 났다.'],
        ['me', '…이거, 저 주시는 거예요?'],
        ['c', '새것 아니다. 대신 이제 네 거다.'],
        ['me', '고맙습니다. 아껴 쓸게요.'],
        ['c', '고맙다는 말은 됐다. 아껴 써라.'],
        ['c', '집에 가서 뭐부터 할 건데?'],
        'pick'],
      opts: [
        { t: '몰래 줄넘기하기', s: '“식구들 자면, 골목 나가서 줄넘기할 거예요.”', tag: 'fire', eff: function () { addStat('sta', .8); fat(3); },
          re: [['me', '식구들 자면, 골목 나가서 줄넘기할 거예요.'], ['c', '걸리면 혼나는 거다. 안 걸리게 해라.'], ['', '그날 밤, 가로등 밑에서 줄넘기를 이백 개 했다. 숨이 차는데 웃음이 났다.']] },
        { t: '거울 앞에서 박자 세기', s: '“집에서 음악 틀고, 거울 보면서 발부터 맞춰 볼 거예요.”', tag: 'city', eff: function () { addStat('spd', .8); },
          re: [['me', '집에서 음악 틀고, 거울 보면서 발부터 맞춰 볼 거예요.'], ['c', '거울은 거짓말을 안 한다. 발이 늦으면 다 보인다.'], ['', '방 거울 앞에서 하나, 둘. 박자를 놓치면 손도 같이 늦었다.']] },
        { t: '글러브 말려 두기', s: '“신문지 말아 넣고, 창가에 말려 둘 거예요.”', eff: function () { addTrust(2); mot(2); },
          re: [['me', '신문지 말아 넣고, 창가에 말려 둘 거예요.'], ['c', '장비 챙길 줄 아네. 그런 놈이 오래 하더라.'], ['', '집에 와서 신문지를 돌돌 말았다. 땀 냄새가 조금 옅어졌다.']] }] },
    permit: { ch: 1, title: '식탁 위의 동의서', cast: 'md',
      act: [
        ['', '저녁 식탁. 가방 안의 접힌 종이가 자꾸 신경 쓰였다.'],
        ['m', function () { return V.call() + ', 얼굴이 왜 그래? 또 맞고 온 거야?'; }],
        ['me', '…스파링이야. 괜찮아.'],
        ['d', '요즘 매일 체육관 가더니, 이제 대회까지 나간다고?'],
        ['d', '다치면 병원비는 누가 내고, 학교는 어쩌려고.'],
        ['', '대답 대신 가방에서 종이를 꺼내 식탁에 올렸다.'],
        ['m', '이게 뭐니. …보호자 동의서?'],
        ['me', function () { return mine({ inf: '돌려 말하는 건 내 방식이 아니다.', out: '서두르면 진다. 한 발 물러서서 말을 골랐다.', all: '어떻게 말해야 할지 몰라서, 연습한 말을 처음부터 다시 외웠다.' }); }],
        ['', '두 사람이 내 대답을 기다렸다.'],
        'pick'],
      opts: [
        { t: '당당하게 말하기', s: '“나가고 싶어요. 도망치지 않을게요.”', tag: 'fire', eff: function () { permit(); mot(6); },
          re: [['me', '나가고 싶어요. 도망치지 않을게요.'], ['d', '…도장은 찍는다.'], ['d', '대신 다치면 그날로 끝이다.'], ['', '아빠가 도장을 꺼내 동의서에 꾹 눌렀다.']] },
        { t: '성적 약속하기', s: '“성적 안 떨어뜨릴게요. 적어 둘게요.”', tag: 'city', eff: function () { permit(); addTrust(3); S.money = num(S.money) + 10000; },
          re: [['me', '성적 안 떨어뜨릴게요. 여기 적어 둘게요.'], ['m', '약속한 거다.'], ['m', '마우스피스는 제대로 된 걸로 사.'], ['', '엄마가 도장을 찍고, 지갑에서 만 원을 쥐여 주셨다.']] },
        { t: '몰래 준비하기', s: '“아무것도 아니야. 그냥 학원 숙제야.”', tag: 'fire', eff: function () { S.lied = true; addStat('sta', 1); fat(4); },
          re: [['', '동의서를 다시 가방에 넣었다.'], ['me', '…아무것도 아니야. 학원 숙제야.'], ['d', '밥이나 먹어라.'], ['', '오늘은 말하지 못했다. 가방 속 종이가 자꾸 바스락거렸다.']] }] },
    stamp: { ch: 1, title: '도장 찍힌 종이', cast: 'c',
      act: [
        ['', '동의서를 내밀었다. 도장이 꾹 찍혀 있었다.'],
        ['c', '받아 왔네.'],
        ['c', '부모님이 뭐라고 하시더냐.'],
        ['me', '…네. 허락해 주셨어요.'],
        ['c', '그 한마디 받아 내는 게 제일 어렵지.'],
        ['', function () { return gymTitle() + '은 동의서를 두 번 읽고 서랍에 넣었다.'; }],
        ['c', '이거 종이 한 장 아니다. 믿고 맡기신 거다.'],
        ['c', '그래서, 이제 뭐 하고 싶나.'],
        'pick'],
      opts: [
        { t: '바로 접수 부탁하기', s: '“제일 빠른 대회로요.”', tag: 'fire', eff: function () { mot(4); },
          re: [['me', '제일 빠른 대회로 넣어 주세요.'], ['c', '급하긴.'], ['c', '접수는 해 둘 테니, 체중부터 맞춰라.']] },
        { t: '경기 영상 보여 달라기', s: '“나올 만한 선수들부터 보고 싶어요.”', tag: 'city', eff: function () { addStat('tec', .8); },
          re: [['me', '나올 만한 선수들부터 보고 싶어요.'], ['c', '눈으로 먼저 싸우겠다고.'], ['c', '나쁘지 않다. 앉아라.'], ['', '노트북 화면에 경기 영상이 떴다. 화면 속 선수들이 다 빨라 보였다.']] },
        { t: '고개 숙여 인사하기', s: '“잘 부탁드립니다.”', eff: function () { addTrust(3); },
          re: [['', '고개를 숙였다.'], ['me', '잘 부탁드립니다.'], ['c', '됐다. 인사는 링 내려와서 해라.'], ['me', '…인사는 링에서 하는 거구나.']] }] },
    firstbout: { ch: 2, title: '첫 공식전', cast: 'c',
      act: [
        ['', '링 아래 대기석. 관중 소리가 멀게 들렸다.'],
        ['c', '손 줘 봐라. 붕대는 내가 감는다.'],
        ['', '손등을 감싸는 붕대가 꽤 단단했다.'],
        ['c', function () { return V.call() + ', 관중 소리는 듣지 마라.'; }],
        ['c', '내 목소리만 들어.'],
        ['me', '…네.'],
        ['c', '첫 종 울리면, 뭐부터 할 거냐?'],
        'pick'],
      opts: [
        { t: '먼저 들어가기', s: '“바로 앞으로 나갈게요.”', eff: function () { addStat('pow', .8); },
          re: [['me', '바로 앞으로 나갈게요.'], ['c', '좋다.'], ['c', '들어갔으면 빈손으로 나오지 마라.']] },
        { t: '거리부터 재기', s: '“잽이 닿는 거리부터 볼게요.”', eff: function () { addStat('spd', .8); },
          re: [['me', '잽이 닿는 거리부터 볼게요.'], ['c', '그래. 급한 쪽이 먼저 맞는다.'], ['', '링 위에서 잽을 한 번 뻗어 봤다. 생각보다 멀었다.']] },
        { t: '숨 고르기', s: '“잠깐 숨 고르고 갈게요.”', eff: function () { fat(-6); },
          re: [['', '눈을 감고 하나부터 열까지 셌다.'], ['c', '손이 안 떨리네.'], ['c', '가자.']] }],
      out: [['me', function () { return mine({ inf: '종이 울리면 딱 한 발. 그 한 발만 먼저 가자.', out: '링은 넓다. 내가 움직일 자리는 충분하다.', all: '배운 걸 하나씩만 꺼내자. 잽, 가드, 발.' }); }]] },
    rival: { ch: 2, get title() { return rivalGymShort('seo') + '의 아이'; }, cast: 'r',
      act: [
        ['', function () { return '대회장 복도. ' + rivalGymShort('seo') + ' 유니폼을 입은 아이가 내 이름표를 읽었다.'; }],
        ['', '키는 나와 비슷한데, 눈빛이 달랐다.'],
        ['r', function () { return S.name + '? 처음 듣는 이름인데.'; }],
        ['me', '…너는?'],
        ['r', function () { return '난 서도현. ' + rivalGymShort('seo') + '에서 뛴다.'; }],
        ['r', '대진표 위쪽에서 기다릴게.'],
        ['r', '올라올 수 있겠어?'],
        'pick'],
      opts: [
        { t: '링에서 보자고 하기', s: '눈을 피하지 않는다', eff: function () { mot(8); fat(3); if (TRAITS.hot && !hasTrait('hot')) S.traits.push('hot'); },
          re: [['', '눈을 피하지 않았다.'], ['me', '링에서 보자.'], ['r', '좋아.'], ['r', '대신 지고 울지는 마.'], ['', '서도현이 어깨를 툭 부딪치고 지나갔다.']] },
        { t: '이름 적어 두기', s: '대진표에 조용히 동그라미를 친다', eff: function () { addStat('tec', 1.1); },
          re: [['', '대진표로 가서, 서도현 이름 옆에 조용히 동그라미를 쳤다.'], ['me', '…서도현.'], ['', '그 이름을 두 번 눌러 적었다.']] },
        { t: '몇 시에 뛰는지 묻기', s: '“아침에 몇 시에 나와?”', eff: function () { addStat('spd', .9); addTrust(2); },
          re: [['me', '아침에 몇 시에 나와?'], ['r', '…뭐?'], ['r', '다섯 시. 별걸 다 묻네.'], ['', '서도현이 어이없다는 표정으로 지나갔다.']] }] },
    city: { ch: 3, title: '첫 메달', cast: 'c',
      act: [
        ['', '메달은 생각보다 가벼웠다. 목에 건 채로 한참 만져 봤다.'],
        ['c', '지역에선 네가 제일 셌다.'],
        ['c', '오늘만 그렇게 생각해라.'],
        ['c', '내일부턴 다시 제일 약한 놈이다. 전국은 넓다.'],
        ['', '메달이 갑자기 무거워졌다.'],
        ['c', '그래서, 그거 어쩔 건데?'],
        'pick'],
      opts: [
        { t: '메달 걸어 드리기', s: '말없이 목에 걸어 드린다', eff: function () { addTrust(5); },
          re: [['', function () { return '말없이 메달을 벗어 ' + coachNm() + ' 목에 걸어 드렸다.'; }], ['c', '…무겁네.'], ['c', '얼른 도로 가져가라.'], ['', function () { return gymTitle() + '은 웃지 않았지만, 목을 빼고 메달을 한참 내려다봤다.'; }]] },
        { t: '집에 먼저 전화하기', s: '신호가 한 번 울리기도 전에 받는다', eff: function () { mot(7); },
          re: [['', '휴대폰을 꺼내 집 전화를 걸었다. 신호가 한 번 울리기도 전에 받으셨다.'], ['me', '엄마, 나 이겼어.'], ['m', '이겼어? 다친 데는?'], ['m', '…그래, 밥 해 놓을게.'], ['', '전화를 끊고, 메달을 한 번 더 만져 봤다.']] },
        { t: '내일 훈련 묻기', s: '“내일도 여섯 시죠?”', eff: function () { addStat('sta', .9); },
          re: [['me', function () { return gymTitle() + ', 내일도 여섯 시죠?'; }], ['c', '일곱 시.'], ['c', '한 시간은 봐준다.'], ['', '오늘 이겼는데도 내일은 여섯 시가 아니었다. 왠지 더 기뻤다.']] }] },
    nation: { ch: 3, title: '전국 무대', cast: 'c',
      act: [
        ['', '체육관 여덟 개를 붙여 놓은 듯한 경기장. 어디를 봐도 모르는 이름뿐이었다.'],
        ['me', function () { return mine({ inf: '모르면 알게 해 주면 된다. 앞으로 걸어가면서.', out: '아무도 내 발을 모른다. 첫 라운드는 내 것이다.', all: '여기까지 와 보니 알겠다. 내가 잘하는 건 계속 배우는 거다.' }); }],
        ['c', '여기선 아무도 널 모른다.'],
        ['c', '그게 좋은 거다.'],
        ['c', '경기 전까지 뭐 하고 있으려고?'],
        'pick'],
      opts: [
        { t: '이름 알리고 오기', s: '인터뷰 줄 맨 앞에 선다', eff: function () { S.fans = num(S.fans) + 6; mot(3); },
          re: [['me', '인터뷰 줄에 서 볼게요. 이름 좀 알리고요.'], ['c', '말은 짧게 해라.'], ['c', '나머지는 링에서 하고.'], ['', '인터뷰 줄 맨 앞에 섰다. 마이크 앞에서 내 이름을 또박또박 말했다.']] },
        { t: '모자란 것 적기', s: '다른 선수들 경기를 보며 수첩을 채운다', eff: function () { addStat('tec', 1); },
          re: [['', '다른 선수들 경기를 보며 수첩을 채웠다.'], ['', '다섯 경기. 적은 것은 두 장이었다.'], ['c', '두 장이나 적었냐.'], ['c', '그중에 하나만 고쳐도 된다.']] },
        { t: '일찍 자기', s: '“숙소 가서 일찍 잘게요.”', eff: function () { fat(-8); mot(2); },
          re: [['me', '…숙소 가서 일찍 잘게요.'], ['c', '긴장될 땐 자는 놈이 이긴다.'], ['c', '잘했다.'], ['', '그날 밤, 숙소에서 내가 제일 먼저 불을 껐다.']] }] }
  };
  var ORDER = ['interview', 'glove', 'permit', 'stamp', 'firstbout', 'rival', 'city', 'nation'];
  /* 호환용 — 선택 전 인트로 턴(문자열로 평가). 기존 테스트·바깥 도구가 읽는다 */
  ORDER.forEach(function (id) {
    CUTS[id].lines = function () { return CUTS[id].act.filter(function (x) { return x !== 'pick'; }).map(function (x) { return [x[0], ctText(x)]; }); };
  });
  function seen(id) { return !!ck().cut[id]; }

  var SPINE = ['firstSpar', 'dinner', 'consent', 'exam', 'lateFee', 'seo-meet'];
  /* 이번 달에 열릴 장면. story = 원래 뽑힌 이야기(있으면 같은 사건을 컷으로 바꿔 보여 준다) */
  function due(story, season) {
    var d = ck(), f = (S.fights || []).length, teen = S.stage !== 'adult' && num(S.age) < 19;
    if (S.permission && !d.cut.permit) d.cut.permit = -1;       /* 다른 길로 허락을 받았으면 허락 장면은 없다 */
    if (story === 'seo-meet' && !seen('rival')) return 'rival';
    if (!teen) return null;
    if ((story === 'dinner' || story === 'consent') && !S.permission && !seen('permit')) return 'permit';
    if (story) return null;                                     /* 첫 스파링 · 시험 · 밀린 회비가 있으면 그달은 양보한다 */
    if (d.onboarded && !seen('glove') && S.months <= 6) return 'glove';
    if (S.permission && d.cut.permit > 0 && !seen('stamp') && !f) return 'stamp';
    if (season && S.permission && !f && !seen('firstbout') && !(S.injury > 0) && seasonOf(S.months - 3) !== '겨울') return 'firstbout';
    if (f && !seen('rival') && !S.story['seo-meet'] && meets() === 0) return 'rival';
    if ((S.titles || 0) >= 1 && !seen('city')) return 'city';
    if (seen('city') && !seen('nation') && levelForSeason() >= 3) return 'nation';
    return null;
  }
  var _pickStory = window.v93PickMonthStory;
  window.v93PickMonthStory = function (flavor) {
    var id = _pickStory.apply(this, arguments);
    return safely('due', function () {
      var last = S.flags.v93Last == null ? -99 : S.flags.v93Last;
      if (S.months - last < 1) return id;
      var c = due(SPINE.indexOf(id) >= 0 ? id : null, !flavor);
      return c ? 'v938:' + c : id;
    }) || id;
  };
  var _nq = window.nextQueue;
  window.nextQueue = function () {
    var q = window.G2 && G2.queue, it = q && q[0];
    if (it && it.type === 'story' && String(it.id).indexOf('v938:') === 0) { q.shift(); V.openCut(it.id.slice(5), 'queue'); return; }
    return _nq.apply(this, arguments);
  };
  if (UI.nextQueue) UI.nextQueue = window.nextQueue;

  var live = null;
  function who(w) { return w === 'c' ? coachNm() : w === 'm' ? '엄마' : w === 'd' ? '아빠' : w === 'r' ? '서도현' : w === 'me' ? S.name : ''; }
  function stageHTML(c) {              /* 그림 틀: 같은 그림의 블러 배경(.bg) 위에 원본 비율 그대로(contain) — 위아래 잘림 없음 */
    var bg = c.cast === 'md' ? dining() : c.cast === 'r' ? 'assets/stage.jpg' : gymCoachImg(S.gym);
    var cls = 'st' + (c.cast === 'md' ? ' two' : c.cast === 'r' ? ' one' : '');
    var scene = c.cast === 'md' || c.cast === 'r' ? '<div class="sc" style="background-image:url(' + bg + ')" aria-hidden="true"></div>' : '';
    var body = c.cast === 'md'
      ? '<img src="' + parent('mom') + '" alt="엄마"><img src="' + parent('dad') + '" alt="아빠">'
      : c.cast === 'r' ? '<img src="assets/rival-a.png" alt="서도현">'
      : '<img class="full" src="' + bg + '" alt="' + esc(coachNm()) + '">';
    return '<div class="' + cls + '"><div class="bg" style="background-image:url(' + bg + ')" aria-hidden="true"></div>' + scene + body + '</div>';
  }
  function ctText(l) { return typeof l[1] === 'function' ? l[1]() : l[1]; }
  function lineHTML(l) { return '<p class="' + (l[0] === 'me' ? 'me' : l[0] ? 'sp' : 'na') + '">' + (l[0] ? '<b>' + esc(who(l[0])) + '</b>' : '') + '<span>' + esc(ctText(l)) + '</span></p>'; }
  function turnList(a) { return (a || []).filter(function (x) { return x !== 'pick'; }); }
  function cutHTML(id, body, tap) {
    var c = CUTS[id];
    OV.innerHTML = '<div class="overlay dark5 v938-ov"><div class="sheet v938-cut" data-v938-cut="' + id + '" role="dialog" aria-label="' + c.title + '"' + (tap ? ' onclick="UI.v938CutNext(event)"' : '') + '><div class="hd"><small>CH.' + (c.ch + 1) + '</small><b>' + c.title + '</b></div>' + stageHTML(c) + body + '</div></div>';
    OV.scrollTop = 0;
  }
  function lsBox() { return $('.v938-cut .ls[data-v938-ls]', OV); }
  function pushP(h) {
    var ls = lsBox(); if (!ls) return;
    ls.insertAdjacentHTML('beforeend', h);
    var sh = $('.v938-cut', OV); if (sh) sh.scrollTop = sh.scrollHeight;
  }
  function hint(on) { var t = $('.v938-tap', OV); if (t) t.style.display = on ? '' : 'none'; }
  function chipHTML(chips) {
    return '<div class="chips" data-v938-chips="1">' + chips.map(function (t) { return '<i class="' + (/피로 \+|-/.test(t) && !/피로 -/.test(t) ? 'dn' : 'up') + '">' + esc(t.replace('관장님', gymTitle())) + '</i>'; }).join('') + '</div><button type="button" class="v933-btn hot big" onclick="UI.v938CutEnd()">계속</button>';
  }
  function optHTML(o, i) { return '<button type="button" data-v938-opt="' + i + '" onclick="UI.v938Cut(' + i + ')"><b>' + o.t + '</b><span>' + o.s + '</span></button>'; }
  V.openCut = function (id, from) {
    var c = CUTS[id];
    if (!c || !window.S || S.ended || (from !== 'replay' && seen(id))) { if (from === 'queue') window.nextQueue(); return false; }
    clearTut(); tipOff();
    var got = num(ck().cut[id]), replay = from === 'replay';
    if (replay && !got) return false;          /* 0=본 적 없음 · -1=자동 스킵된 장면(전체 다시 보기) · 1~3=고른 답 */
    var body = '<div class="ls" data-v938-ls="1"></div><div class="v938-tap" data-v938-tap="1">탭하여 계속 <i>▸</i></div>';
    if (replay) {
      var seq = turnList(c.act), cap = '';
      if (got > 0 && c.opts[got - 1]) { var o = c.opts[got - 1]; cap = '<p class="ch"><b>내 대답</b><span>' + o.t + '</span></p>'; seq = seq.concat(o.re || []); }
      if (c.out) seq = seq.concat(c.out);
      live = { id: id, from: from, mode: 'rep', seq: seq, n: 0, done: false };
      cutHTML(id, body + '<div class="v938-end" data-v938-end="1"></div>', true);
      if (cap) pushP(cap);
      if (seq.length) pushP(lineHTML(seq[0]));
      sfx('card');
      return true;
    }
    S.flags.v93Last = S.months; saveNow();
    live = { id: id, from: from, mode: 'play', phase: 'act', n: 0, optI: -1, chips: [] };
    cutHTML(id, body, true);
    pushP(lineHTML(c.act[0]));
    sfx('card');
    return true;
  };
  /* 탭(화면·대화 영역) → 다음 턴 한 개. 'pick' 자리에서만 선택지 3개 · 선택지/버튼 클릭은 그대로 통과 */
  UI.v938CutNext = function (e) {
    if (e && e.target && e.target.closest && e.target.closest('button')) return false;
    if (!live || !window.S) return false;
    var c = CUTS[live.id];
    if (live.mode === 'rep') {
      if (live.done) return false;
      live.n++;
      if (live.n < live.seq.length) { pushP(lineHTML(live.seq[live.n])); sfx('tap'); return true; }
      live.done = true; hint(false);
      var en = $('.v938-end', OV); if (en && !en.innerHTML) en.innerHTML = '<button type="button" class="v933-btn hot big" onclick="UI.v938CutEnd()">챕터로 돌아가기</button>';
      return true;
    }
    if (live.phase === 'act') {
      live.n++;
      var x = c.act[live.n];
      if (x === 'pick') {
        live.phase = 'pick'; hint(false);
        pushP('<div class="op">' + c.opts.map(optHTML).join('') + '</div>');
        sfx('tap'); return true;
      }
      if (!x) return false;
      pushP(lineHTML(x)); sfx('tap'); return true;
    }
    if (live.phase === 're') {
      live.n++;
      var re = c.opts[live.optI].re || [];
      if (live.n < re.length) { pushP(lineHTML(re[live.n])); sfx('tap'); return true; }
      if (c.out && c.out.length) { live.phase = 'out'; live.n = 0; pushP(lineHTML(c.out[0])); sfx('tap'); return true; }
      return finishCut();
    }
    if (live.phase === 'out') {
      live.n++;
      if (c.out && live.n < c.out.length) { pushP(lineHTML(c.out[live.n])); sfx('tap'); return true; }
      return finishCut();
    }
    return false;
  };
  function finishCut() {
    live.phase = 'chips'; hint(false);
    pushP(chipHTML(live.chips));
    return true;
  }
  UI.v938Cut = function (i) {
    if (!live || live.mode !== 'play' || live.from === 'replay' || !window.S) return false;
    var id = live.id, c = CUTS[id], o = c.opts[i], d = ck();
    if (!o || d.cut[id]) return false;
    var b = v93Snap();
    o.eff();
    d.cut[id] = i + 1;
    if (id === 'permit') { S.ev.dinner = true; }
    if (id === 'rival') S.story['seo-meet'] = true;
    saveNow();
    var chips = [], a = v93Snap(), f = Math.round(a.fatigue - b.fatigue);
    v93Diff(b).forEach(function (t) { t.split(' · ').forEach(function (x) { if (!/^피로/.test(x)) chips.push(x); }); });
    if (f) chips.push('피로 ' + (f > 0 ? '+' : '') + f);
    if (a.fans - b.fans) chips.push('팬 +' + (a.fans - b.fans));
    live.chips = chips; live.optI = i; live.phase = 're'; live.n = 0;
    hint(true);
    var op = $('.v938-cut .op', OV); if (op) op.style.display = 'none';   /* 고른 뒤 선택지는 접는다 */
    pushP('<p class="ch"><b>내 대답</b><span>' + o.t + '</span></p>');
    if (o.re && o.re.length) pushP(lineHTML(o.re[0]));
    sfx('level');
    if (c.ch < 2 && o.tag === (side() === 'awl' ? 'fire' : 'city')) V.unlock('cut');
    return true;
  };
  UI.v938CutEnd = function () {
    var l = live; live = null; if (!l) return;
    closeSheet();
    if (l.from === 'replay') { UI.v93Chapters(); return; }
    if (l.from === 'queue') { window.nextQueue(); return; }
    renderHome();
  };
  /* 첫 면담은 안내가 끝난 로비에서 이어진다 */
  var laterT = 0;
  function later() {
    clearTimeout(laterT);
    laterT = setTimeout(function () {
      safely('interview', function () {
        var d = window.S && !S.ended && S.v938;
        if (!d || !d.onboarded || !d.tutDone || d.cut.interview || !lobbyClear() || G2.view !== 'game') return;
        if (S.months > 2) { d.cut.interview = -1; saveNow(); return; }
        V.openCut('interview', 'lobby');
      });
    }, 450);
  }

  var _chap = UI.v93Chapters;
  UI.v93Chapters = function () {
    var r = _chap.apply(this, arguments);
    safely('chapters', function () {
      var d = ck();
      $$('.v93-chr .row', OV).forEach(function (row, n) {
        var ids = ORDER.filter(function (k) { return CUTS[k].ch === n; }); if (!ids.length || $('.v938-rp', row)) return;
        var left = ids.filter(function (k) { return !d.cut[k]; }).length;
        row.insertAdjacentHTML('beforeend', '<div class="v938-rp">' + ids.filter(function (k) { return d.cut[k]; }).map(function (k) {
          return '<button type="button" data-v938-replay="' + k + '" onclick="V938.openCut(\'' + k + '\',\'replay\')">' + CUTS[k].title + '<em>다시 보기</em></button>';
        }).join('') + (left ? '<span>아직 못 본 장면 ' + left + '</span>' : '') + '</div>');
      });
    });
    return r;
  };

  /* ======================================================================
     5. 용어 풀이 — 작은 물음표만 가로챈다. 원래 단추는 그대로 눌린다
     ====================================================================== */
  var TIPS = V.TIPS = {
    ap: 'AP — 한 달에 5칸, 행동 하나에 1칸',
    ovr: 'OVR — 다섯 능력치를 합쳐 본 지금 실력',
    weigh: '계체 OK — 체중이 체급 안에 들어 있다',
    permit: '보호자 동의 — 도장이 있어야 대회에 나간다',
    job: '알바 Lv. — 일할수록 올라 벌이가 는다',
    living: '살림 Lv. — 오를수록 휴식이 잘 듣는다'
  };
  function q(k) { return '<i class="v938-q" role="button" tabindex="0" aria-label="' + esc(TIPS[k].split(' — ')[0]) + ' 풀이" data-v938-tip="' + k + '">?</i>'; }
  function tipOff() { $$('.v938-pop').forEach(function (e) { e.remove(); }); }
  V.tip = function (k, at) {
    var was = $('.v938-pop'), same = was && was.getAttribute('data-v938-pop') === k;
    tipOff(); if (same || !TIPS[k]) return;
    var p = document.createElement('div'), b = at.getBoundingClientRect(), c = at.closest('.v7-k, .v7-me'), t = TIPS[k].split(' — ');
    p.className = 'v938-pop'; p.setAttribute('role', 'tooltip'); p.setAttribute('data-v938-pop', k);
    p.innerHTML = '<b>' + esc(t[0]) + '</b> — ' + esc(t[1]);
    document.body.appendChild(p);
    var w = p.offsetWidth, h = p.offsetHeight, x = cl(b.left + b.width / 2 - w / 2, 10, window.innerWidth - w - 10), y = Math.max(b.bottom, c ? c.getBoundingClientRect().bottom : 0) + 8;
    if (y + h > window.innerHeight - 10) y = b.top - h - 9;
    p.style.left = x + 'px'; p.style.top = y + 'px'; sfx('tap');
  };
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-v938-tip]');
    if (t) { e.preventDefault(); e.stopImmediatePropagation(); V.tip(t.getAttribute('data-v938-tip'), t); return; }
    if ($('.v938-pop')) tipOff();
  }, true);
  document.addEventListener('keydown', function (e) {
    var t = e.target.closest && e.target.closest('[data-v938-tip]');
    if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopImmediatePropagation(); V.tip(t.getAttribute('data-v938-tip'), t); }
    else if (e.key === 'Escape') tipOff();
  }, true);
  function dressTips(lob) {
    if ($('[data-v938-tip]', lob)) return;
    function put(s, k) { var e = $(s, lob); if (e) e.insertAdjacentHTML('beforeend', q(k)); }
    put('.v7-k.ap', 'ap'); put('.v931-res-lv', 'job');
    put('.v7-me', 'ovr');
    var ok = $('.v932-task .ok', lob) || $('.tr2 .ok', lob); if (ok) ok.insertAdjacentHTML('afterend', q(/동의/.test(ok.textContent) ? 'permit' : 'weigh'));
  }

  /* ======================================================================
     6. 대사 — 상황 · 나이 · 말투가 어긋나던 자리
     ====================================================================== */
  /* 혼잣말은 혼잣말답게: 첫 달에 '익숙해졌지?'라고 묻거나, 다른 체육관에서 '관장님'을 찾지 않는다 */
  function set(m, f) { Object.defineProperty(V8_LINES, m, { configurable: true, enumerable: true, get: f }); }
  function fresh() { return !!(window.S && num(S.months) < 3); }
  /* 말풍선이 좁다(세 줄) → 한 마디씩 짧게 */
  function own() { var d = window.S && S.v938; return { inf: '한 발만 더 앞으로.', out: '발부터 움직이자.', all: '오늘은 뭘 배울까.' }[d && d.style] || ''; }
  function lines(a) { return a.filter(Boolean); }
  set('good', function () { return lines(fresh() ? ['붕대 감는 게 제일 어렵다.', '거울 속 자세가 어색하다.', own()] : ['오늘은 몸이 가볍다.', '손이 먼저 나간다.', gymTitle() + ' 말이 맞았다. 발이 먼저다.', own()]); });
  set('tired', function () { return ['몸이 무겁다. 쉬어야 하나.', '다리에 힘이 안 들어간다.', '숨이 차다. 물부터 마시자.']; });
  set('low', function () { return fresh() ? ['괜히 시작했나.', '집에 가는 길이 길다.'] : ['요즘 왜 하는지 모르겠다.', (S.wins || 0) > 0 ? '이겨도 시원하지 않다.' : '나만 제자리 같다.', '그래도 링은 거기 있다.']; });
  set('hype', function () { return lines(fresh() ? ['글러브 냄새가 아직 낯설다.', '내일도 빨리 오고 싶다.', own()] : ['지금이면 누구든 붙겠다.', (S.fights || []).length ? '이번 시즌은 다르다.' : '빨리 링에 서 보고 싶다.', '글러브 냄새가 익숙하다.', own()]); });
  var SELF = [
    [/재활부터 하자\./, '재활부터 하자.'], [/개월이야\./, '개월.'], [/물부터 줄여\./, '물부터 줄이자.'], [/이번 달은 다 썼어\./, '이번 달은 할 만큼 했다.'],
    [/몸이 지쳤어\. 회복이 먼저야\./, '몸이 지쳤다. 회복이 먼저다.'], [/몸은 멀쩡해\. 밀어붙여도 돼\./, '몸은 멀쩡하다. 더 밀어붙여도 되겠다.'],
    [/뭔가 바꿔야 해\./, '뭔가 바꿔야 한다.'], [/하고 싶은 게 있어\. 지금이 좋아\./, '하고 싶은 게 있다. 지금이 좋다.'], [/컨디션이 바닥이야\. 쉬어야 해\./, '컨디션이 바닥이다. 쉬어야겠다.'], [/컨디션 좋아\. 훈련 들어가자\./, '컨디션이 좋다. 훈련하러 가자.']
  ];
  V.self = function (t) { return SELF.reduce(function (a, x) { return a.replace(x[0], x[1]); }, String(t)); };
  var _bub = window.v8Bubble;
  window.v8Bubble = function (t, ms) { return _bub.call(this, V.self(t), ms); };
  /* v7Talk('문장') 으로 부른 자리는 문장이 버려지고 아무 말이나 나왔다 */
  var _talk = window.v7Talk;
  window.v7Talk = UI.v7Talk = function (t, ms) { if (typeof t === 'string') { window.v8Bubble(t, ms); return; } return _talk.apply(this, arguments); };

  var _cs = window.coachSay;
  window.coachSay = function (MO) {
    var r = _cs.apply(this, arguments);
    safely('coach', function () {
      if (!r || !r.text || !window.S) return;
      var t = r.text;
      if (S.name) t = t.split(josa(S.name, '아', '야') + ',').join(V.call() + ',');
      t = t.replace('부모님께 대회 이야기 꺼내기 준비.', S.lied ? '동의서는 언제 가져올 거냐.' : '대회는 부모님 도장부터다.')
        .replace(/해냈어! \[(.*?)\] 배지에서 보상 받자\./, '해냈구나. [$1] 배지에서 챙겨 가라.').replace(/남았어\./, '남았다.')
        .replace('훈련은 다 끝났어!', '훈련은 다 끝났어. 고생했다.').replace('보상부터 받고, ', '보상부터 챙기고 ').replace('넘어가자.', '넘어가라.')
        .replace('이어 가자.', '이어 가라.').replace('미션은 다 끝났어.', '시킬 건 다 시켰다.').replace('더 빼야 해.', '더 빼라.').replace('대회가 없어.', '대회가 없다.').replace('계체는 OK.', '계체는 OK다.');
      if (!S.permission && MO && MO.def.id === 'm3' && !MO.claimable) t = t.replace(/‘첫 대회 출전’( \([^)]*\))? 이어 가라\. /, '');
      r.text = t.replace(/ +/g, ' ').trim();
    });
    return r;
  };
  var _log = V933.talkLog;
  V933.talkLog = function () {
    var a = _log.apply(this, arguments);
    safely('talk', function () {
      var d = S.v938, s = d && STYLES9[d.style];
      if (!/^왔냐/.test(a[0].t)) return;
      a[0] = { t: s && !S.v933.style ? '왔냐, ' + V.call() + '. 앉아라. ' + { inf: '앞으로 들어가는 게 좋다고 했지. 맞는 각오부터 해야 한다.', out: '거리 싸움이 하고 싶다고 했지. 그럼 발부터 만들어야 한다.', all: '다 배워 보고 싶다고 했지. 욕심은 좋다, 하나씩 하자.' }[d.style] :
        '왔냐, ' + V.call() + '. 앉아라. 요즘 어떻게 싸우고 싶은지 들어 보자.' };
    });
    return a;
  };
  var _th = V933.talkHTML;
  V933.talkHTML = function () {
    var h = _th.apply(this, arguments);
    return safely('face', function () { return S.gym === 'daeseong' || !GYMS[S.gym] ? h : h.replace(/(<img class="v934-face"[^>]*src=")[^"]*/g, '$1' + gymCoachImg(S.gym)).replace(/(<img[^>]*src=")[^"]*("[^>]*class="[^"]*v934-face)/g, '$1' + gymCoachImg(S.gym) + '$2'); }) || h;
  };
  /* 다른 체육관은 지하가 아니고, 어른이 된 뒤엔 학생 신인전에 나갈 수 없다 */
  V93_CH[0].sub = '체육관 문을 밀고 들어가 글러브를 빌린 날';
  MISSIONS.forEach(function (m) {
    if (m.id !== 'm4') return;
    var cur = m.cur, ti = m.title, de = m.desc;
    function late() { return !!(window.S && S.stage === 'adult' && !(S.flags && S.flags.cityChamp)); }
    m.cur = function () { return cur() || (late() && (S.wins || 0) > 0 ? 1 : 0); };
    Object.defineProperty(m, 'title', { enumerable: true, get: function () { return late() ? '공식 경기 첫 승' : ti; } });
    Object.defineProperty(m, 'desc', { enumerable: true, get: function () { return late() ? '어떤 무대든 공식 경기에서 한 번 이긴다' : de; } });
  });

  /* ======================================================================
     7. 히든 특성 — 출발한 동네가 하나를 정한다. 이사해도 바뀌지 않는다
     ====================================================================== */
  var HID = V.HID = {
    awl: { id: 'awl', nm: '변방의 송곳', from: ['local', 'metro'], train: 4, hp: 2, stat: { sta: 2 }, fame: 2, sponsor: 5, fans: 0, sub: 150000,
      cond: '지방 · 광역시에서 출발해 투지를 보였을 때', fx: '훈련 +4% · 스태미나 +2 · 매달 HP +2 · 명성 +2 · 스폰서 +5% · 첫 수도권 이사 지원금 ₩15만' },
    neon: { id: 'neon', nm: '네온의 박자', from: ['capital', 'seoul'], train: 0, hp: 0, stat: { spd: 1, def: 1 }, fame: 3, sponsor: 6, fans: 3, sub: 0,
      cond: '수도권 · 서울에서 출발해 자기 박자를 찾았을 때', fx: '스피드 · 디펜스 +1 · 매달 팬 +3 · 명성 +3 · 스폰서 +6% (서울 핵심지 집에서는 팬 · 명성 · 스폰서 절반)' }
  };
  function side(st) { return HID.awl.from.indexOf(ck(st).from) >= 0 ? 'awl' : 'neon'; }
  V.side = side;
  V.hid = function () { var d = window.S && S.v938 && S.v938.hidden; return d ? HID[d.id] || null : null; };
  /* 서울 핵심지 보너스와 겹치면 절반만 */
  V.fx = function () {
    var h = V.hid(); if (!h) return { train: 0, hp: 0, stat: {}, fame: 0, sponsor: 0, fans: 0 };
    var hm = S.v937 && S.v937.home, k = h.id === 'neon' && hm && hm.own && hm.region === 'seoul' ? .5 : 1;
    return { train: h.train, hp: h.hp, stat: h.stat, fame: Math.floor(h.fame * k), sponsor: h.sponsor * k, fans: Math.floor(h.fans * k) };
  };
  V.unlock = function (why) {
    var d = window.S && !S.ended && ck(); if (!d || d.hidden) return false;
    d.hidden = { id: side(), at: num(S.months), why: why || '' };
    saveNow(); V.popup();
    return true;
  };
  var popT = 0;
  V.popup = function () {
    var h = V.hid(); if (!h) return;
    $$('.v938-hid').forEach(function (e) { e.remove(); }); clearTimeout(popT);
    var e = document.createElement('div');
    e.className = 'v938-hid'; e.setAttribute('data-v938-hid', h.id); e.setAttribute('role', 'status');
    e.innerHTML = '<i class="fl"></i><button type="button" class="cd"><small>히든 특성 발견!</small><b>' + h.nm + '</b><span>' + h.fx + '</span></button>';
    function off() { clearTimeout(popT); e.remove(); }
    $('.cd', e).addEventListener('click', off);
    document.body.appendChild(e); sfx('win'); popT = setTimeout(off, 4500);
  };

  var _tm = window.trainMulFor;
  window.trainMulFor = function (st) {
    var m = _tm.apply(this, arguments);
    try {                                                       /* 넘겨받은 선수의 방식 · 특성을 읽는다 */
      var o = st || window.S, d = o && o.v938; if (!d) return m;
      var s = STYLES9[d.style], h = d.hidden && HID[d.hidden.id];
      return m * (1 + (s ? s.train : 0) / 100) * (1 + (h ? h.train : 0) / 100);
    } catch (e) { warn('train', e); return m; }
  };
  var _eff = window.effStats;
  window.effStats = function () {
    var o = _eff.apply(this, arguments);
    try { var f = V.fx().stat; for (var k in f) o[k] = cl(num(o[k]) + f[k], 0, 100); } catch (e) { warn('eff', e); }
    return o;
  };
  var _fame = window.fameOf;
  window.fameOf = function () { var f = _fame.apply(this, arguments); try { return cl(f + V.fx().fame, 0, 99); } catch (e) { return f; } };
  /* 스폰서 가산은 v9.37 의 월 정산 한 줄에 얹는다 → 살림표와 실제 입금이 같은 값을 쓴다 */
  var _xi = V937.extraIncome;
  V937.extraIncome = function () {
    var x = _xi.apply(this, arguments);
    try { var n = S.promoter && S.promoter.sponsor ? Math.round(num(S.promoter.sponsor) * V.fx().sponsor / 100) : 0; x.sponsor += n; x.sum += n; } catch (e) { warn('sponsor', e); }
    return x;
  };
  var _mon = V937.month;
  V937.month = function () {
    var r = _mon.apply(this, arguments);
    safely('month', function () { var f = V.fx(); if (f.hp && !(r && r.late)) fat(-f.hp); if (f.fans) S.fans = cl(num(S.fans) + f.fans, 0, 99999); });
    return r;
  };
  var _sign = V937.sign;
  V937.sign = function (tier, rid) {
    var r = _sign.apply(this, arguments);
    safely('subsidy', function () {
      var h = V.hid(), d = S.v938; if (!r || !h || !h.sub || d.hidden.paid || (rid !== 'capital' && rid !== 'seoul')) return;
      d.hidden.paid = 1; S.money = num(S.money) + h.sub; saveNow();
      setTimeout(function () { try { toast('이사 지원금 +' + V937.won(h.sub), h.nm); } catch (e) { } }, 2300);
      V937.open();
    });
    return r;
  };
  var _leave = V937.leave;
  V937.leave = function () { var r = _leave.apply(this, arguments); if (r) safely('leave', function () { ck(); saveNow(); if (!V7.stack.length) renderHome(); else v7Refresh(); }); return r; };

  /* 드러나는 길 ② 관장의 인정: 미트 목표 달성 / 송곳은 첫 스파링에서 '한 판 더' / 박자는 첫 공식 경기 승리 */
  var _fin = V933.finishRhythm;
  V933.finishRhythm = function () {
    var m = window.V934 && V934.last, hit = !!(m && m.score >= m.goal), r = _fin.apply(this, arguments);
    if (hit) safely('mitt', function () { V.unlock('mitt'); });
    return r;
  };
  var _choose = window.chooseV5;
  window.chooseV5 = function (i) {
    var n = window.G2 && G2.storyNode, r = _choose.apply(this, arguments);
    if (n && n.id === 'firstSpar' && i === 0) safely('spar', function () { if (side() === 'awl') V.unlock('spar'); });
    return r;
  };
  UI.chooseV5 = window.chooseV5;
  var _fm = window.finishMatch;
  window.finishMatch = function () {
    var n = window.S ? num(S.wins) : 0, r = _fm.apply(this, arguments);
    safely('win', function () { if (window.S && !n && num(S.wins) > 0 && side() === 'neon') V.unlock('win'); });
    return r;
  };
  if (UI.finishMatch) UI.finishMatch = window.finishMatch;
  /* ③ 석 달 내리 훈련(달마다 두 번 이상) */
  var _end = window.endMonth;
  window.endMonth = function () {
    var d = window.S && ck(), m = d ? num(S.months) : 0, n = d ? drillN(S) : 0, r;
    r = _end.apply(this, arguments);
    safely('streak', function () {
      if (!d || !window.S || S.v938 !== d || num(S.months) === m) return;
      d.streak = n - num(d.tn) >= 2 ? num(d.streak) + 1 : 0; d.tn = drillN(S); saveNow();
      if (d.streak >= 3) V.unlock('streak');
    });
    return r;
  };

  var _pass = V933.passives;
  V933.passives = function () {
    var a = _pass.apply(this, arguments);
    safely('passive', function () {
      var h = V.hid(), s = STYLES9[ck().style];
      if (s && s.train) a.push({ em: '🥊', nm: s.nm + ' 기질', on: true, d: '훈련 효율 +' + s.train + '%' });
      a.unshift(h ? { em: '★', nm: h.nm, on: true, d: h.fx + ' — ' + h.cond } : { em: '?', nm: '???', on: false, d: '아직 드러나지 않은 무언가가 있다' });
    });
    return a;
  };

  /* ======================================================================
     8. 화면에 얹기
     ====================================================================== */
  function dressScene() {
    var t = V7.stack[V7.stack.length - 1], b = t && $('.v7-scene-body', t.el); if (!b) return;
    $$('.v933-ps', b).forEach(function (e) {
      var n = $('b', e).textContent, h = V.hid();
      if (n === '???') { e.classList.add('v938-unk'); e.setAttribute('data-v938-badge', 'locked'); }
      else if (h && n === h.nm) { e.classList.add('v938-gold'); e.setAttribute('data-v938-badge', h.id); }
    });
    var liv = $('.v937-liv .nm', b); if (liv && !$('[data-v938-tip]', liv)) liv.insertAdjacentHTML('beforeend', q('living'));
    var pf = $('.v933-prof .v933-preview .tx', b);
    if (pf && !$('[data-v938-name]', pf)) pf.insertAdjacentHTML('beforeend', '<button type="button" class="v938-ren" data-v938-name="1" onclick="V938.openName()">' + esc(S.name) + '<em>이름 바꾸기</em></button>');
  }
  ['v7Open', 'v7Refresh'].forEach(function (fn) {
    var _o = window[fn];
    window[fn] = function () { clearTut(); tipOff(); var r = _o.apply(this, arguments); safely('scene', dressScene); setTimeout(function () { safely('scene', dressScene); }, 0); return r; };
    if (UI[fn]) UI[fn] = window[fn];
  });
  var _lobby = window.v7Lobby;
  window.v7Lobby = function () {
    if (window.S) safely('state', ck);
    var r = _lobby.apply(this, arguments);
    safely('lobby', function () {
      tipOff(); var lob = $('.v7-lobby'); if (!lob || !window.S) return;
      dressTips(lob); syncTut(); requestAnimationFrame(function () { safely('tut', syncTut); }); setTimeout(function () { safely('tut', syncTut); }, 400);
      later();
    });
    return r;
  };
  if (UI.v7Lobby) UI.v7Lobby = window.v7Lobby;
  /* 화면을 닫고 로비로 돌아올 때 · 시트를 닫을 때 안내와 첫 면담을 잇는다 */
  ['v7Back', 'v7CloseAllScenes'].forEach(function (fn) {
    var _o = window[fn]; if (typeof _o !== 'function') return;
    window[fn] = function () { var r = _o.apply(this, arguments); setTimeout(function () { safely('tut', syncTut); later(); }, 420); return r; };
    if (UI[fn]) UI[fn] = window[fn];
  });
  if (window.MutationObserver) new MutationObserver(function () { safely('tut', syncTut); if (OV.innerHTML) tipOff(); else later(); }).observe(document.getElementById('overlay'), { childList: true });
  if ($('#app .bp-wrap')) dressBirth();
})();
