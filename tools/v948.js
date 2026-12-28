/* v9.48 — 온보딩 순서 정상화 + 전신 미리보기 파츠 반영  (해림 제보 2026-12-28, IMG_1705~1708)

   ① 새 인생 만들기 순서 (9칸):
        1 내 선수 만들기 → 2 증명사진 촬영 → 3 타고난 특성
        → 4~7 나에 대한 몇 가지(문항 4개) → 8 첫 출발(나라·집안 자동 결정) → 9 첫 체육관
      · 예전에는 출생 화면이 맨 앞(1/9)에서 '나라·집안'을 직접 고르게 했다.
        이제 문항을 다 고르면, 그 답으로 집안(흙수저·평범·금수저 · 가구 소득 분위)이 정해지고
        나라·도시·출생 시각은 세계 출생 통계로 뽑혀 '첫 출발' 결과 카드(8/9)에 함께 표시된다.
      · 결과 카드의 '나라 다시 뽑기' · '나라·도시 고르기' · '집안 직접 바꾸기'(접힘)는 보조 동선.
      · 새 저장 키 없음 — 지금까지처럼 G2.create 안에서만 흐른다.

   ② 외형(증명사진 촬영) 화면의 '전신 미리보기':
      v9.32 완성 일러스트(고정 그림: 기본 흑발·둥근 눈)는 그대로 두고, 증명사진과 같은
      v9.25 머리 파츠(v925HeadHTML — 헤어 5종 · 눈매 2종 · 피부톤 3종)를 얼굴·머리 위에 겹쳐
      고른 헤어·눈매·피부톤이 바뀔 때마다 바로 반영된다. 새 이미지 0장(기존 assets/v925/*.png). */
(function () {
  'use strict';
  if (window.__v948 || !window.V99B || !window.V937 || !window.V938) return;
  window.__v948 = true;
  var W = window;
  var V = W.V948 = W.V948 || { ver: '9.48.0' };

  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function warn(w, e) { if (window.console) console.warn('[v948] ' + w, e); }
  function sfx(n) { try { SFX.play(n); } catch (e) { } }
  function escH(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function stepDots(n, cur) {
    var s = '';
    for (var i = 0; i < n; i++) s += '<i class="' + (i <= cur ? 'on' : '') + '"></i>';
    return s;
  }

  /* ======================================================================
     ① 문항 답 → 출발 집안 · 가구 소득 분위
        토요일 오후(weekend) · 거실 풍경(home) 두 문항이 집안 형편을 정한다.
          weekend  학원·과외 +2 · 골목에서 놀았다 0 · 부모님 가게/집안일 -2 · 가족 여행·외식 +2
          home     친척들 북적 +1 · 조용 0 · 부모님이 늦게 -2 · 아버지 친구분 운동 이야기 +1
          합계 -2 이하 → 흙수저(1~2분위) · 3 이상 → 금수저(9~10분위) · 나머지 → 평범(3~8분위)
        분위는 같은 답이면 늘 같은 값(답 조합 해시) — 나라를 다시 뽑아도 집안은 답 그대로.
     ====================================================================== */
  var W_PTS = [2, 0, -2, 2], H_PTS = [1, 0, -2, 1];
  V.pick = function (ans) {
    ans = ans || {};
    var w = typeof ans.weekend === 'number' ? (W_PTS[ans.weekend] || 0) : 0;
    var h = typeof ans.home === 'number' ? (H_PTS[ans.home] || 0) : 0;
    var s = w + h;
    var origin = s <= -2 ? 'dirt' : s >= 3 ? 'gold' : 'normal';
    var keys = ['weekend', 'home', 'body', 'temper'], hash = 0;
    for (var i = 0; i < keys.length; i++) {
      var a = typeof ans[keys[i]] === 'number' ? ans[keys[i]] : 1;
      hash = (hash * 31 + (a + 1) * (i + 3) * 7) % 9973;
    }
    var lo, hi;
    if (origin === 'dirt') { lo = 1; hi = 2; }
    else if (origin === 'gold') { lo = 9; hi = 10; }
    else if (s <= -1) { lo = 3; hi = 3; }
    else if (s === 0) { lo = 4; hi = 5; }
    else if (s === 1) { lo = 6; hi = 6; }
    else { lo = 7; hi = 8; }
    return { origin: origin, dec: lo + (hash % (hi - lo + 1)), score: s };
  };
  V.pickOrigin = function (ans) { return V.pick(ans).origin; };

  function makeBirth() {
    var B = W.V99B, c = W.G2 && G2.create;
    var p = V.pick(c && c.ans);
    var b = B.roll();                       /* 나라·도시·출생 시각은 세계 출생 통계대로 뽑는다 */
    b.dec = p.dec; b.tier = B.tierOf(p.dec);
    if (c) c.v948 = { origin: p.origin, dec: p.dec, score: p.score };
    return b;
  }
  V.makeBirth = makeBirth;

  /* ======================================================================
     ② 첫 출발 결과 화면(8/9) 장식 — v937 · v938 장식이 끝난 .bp-wrap 위에 얹는다
     ====================================================================== */
  function dress() {
    var c = W.G2 && G2.create;
    if (!c || G2.view !== 'birth' || c.step !== 7) return;
    var w = $('#app .bp-wrap'); if (!w || w.getAttribute('data-v948') === '1') return;
    var orgBox = $('.v937-org', w);
    if (!orgBox) { setTimeout(function () { try { dress(); } catch (e) { } }, 30); return; }   /* v937 장식 뒤에 */
    w.setAttribute('data-v948', '1');
    var B = W.V99B, b = B.cur || c.birth;
    var org = (b && W.V937.ORIGINS) ? W.V937.ORIGINS[W.V937.originOf(b.dec)] : null;

    /* 머리글 — 만들기 흐름과 같은 뒤로 · 제목 · 소리 버튼 + 진행 바 9칸(8칸 켜짐) */
    var head = $('.bp-head', w);
    if (head) {
      head.innerHTML = '<button class="hub-tool" onclick="UI.backCreate()" aria-label="뒤로">' + icon('chevL') + '</button>' +
        '<div class="bp-kick"><b>첫 출발</b><span>8 / 9 · 고른 답으로 정해진 출생</span></div>' +
        '<button class="hub-tool" data-nosfx="1" onclick="UI.sound(true)" aria-label="소리">' + icon(SFX.isMuted() ? 'mute' : 'sound') + '</button>';
      head.insertAdjacentHTML('afterend', '<div class="prog v948-prog" data-v948-prog="1">' + stepDots(9, 7) + '</div>');
    }

    var card = $('.bp-card', w);
    if (card) {
      var kick = $('.bp-kicker', card); if (kick) kick.textContent = '문항 답으로 정해진 출발';
      if (org && !$('.v948-res', card)) {
        var auto = !!(c.v948 && c.v948.origin === org.id);
        var banner = '<div class="v948-res" data-v948-res="1"><span>' + (auto ? '네 답으로 정한 집안' : '직접 고른 집안') + '</span><b>' + escH(org.name) + '</b>' +
          '<em>' + escH(org.line + ' · ' + org.bonus) + '</em></div>';
        var hero = $('.bp-hero', card);
        if (hero) hero.insertAdjacentHTML('afterend', banner); else card.insertAdjacentHTML('afterbegin', banner);
      }
    }

    /* 보조 동선 이름 — '다시 뽑기'는 나라만 다시 뽑는다(집안은 문항 답 그대로) */
    var acts = $$('.bp-acts button', w);
    if (acts[0]) acts[0].textContent = '나라 다시 뽑기';
    if (acts[1]) acts[1].textContent = '나라 · 도시 고르기';

    /* 집안 3종 고르기는 접힌 '집안 직접 바꾸기' 안으로 — 기본은 문항 기반 자동 결정 */
    if (orgBox && !$('.v948-org', w)) {
      var det = document.createElement('details');
      det.className = 'v948-org'; det.setAttribute('data-v948-org', '1');
      det.innerHTML = '<summary><b>집안 직접 바꾸기</b><span>원하면 여기서 골라요</span></summary>';
      orgBox.parentNode.insertBefore(det, orgBox);
      det.appendChild(orgBox);
    }

    var go = $('.bp-act2 .btn-go', w);
    if (go) go.innerHTML = '이 출발로 시작' + icon('arrow');
  }
  if (window.MutationObserver) {
    try { new MutationObserver(function () { try { dress(); } catch (e) { warn('obs', e); } }).observe(document.getElementById('app'), { childList: true }); }
    catch (e) { warn('observe', e); }
  }

  /* ======================================================================
     ③ 흐름 — 출생 화면을 맨 앞에서 빼고, 질문 4개 뒤 결과(8/9)로 옮긴다
        내 선수 만들기(1) → 증명사진(2) → 타고난 특성(3) → 질문 1~4(4~7) → 첫 출발(8) → 첫 체육관(9)
        · 첫 체육관은 기존 칸(step 7)을 그대로 쓰되 c.birth 가 채워져 있으면 base 가 9칸으로 센다.
     ====================================================================== */
  function enterBirthResult() {
    var c = W.G2 && G2.create; if (!c) return false;
    var b = makeBirth();
    c.step = 7; c.birth = b;
    W.V99B.cur = b;
    G2.view = 'birth';
    try { W.V99B.renderBirth(); } catch (e) { warn('renderBirth', e); return false; }
    dress();
    return true;
  }
  V.enterBirthResult = enterBirthResult;

  var _startCreate = W.startCreate;
  W.startCreate = function () {
    try {
      var S0 = W.S || null;
      if (W.V99B) W.V99B.cur = null;                 /* 예전 출생 화면으로 되돌아가지 않게 */
      G2.create = {
        step: 0, name: (S0 && S0.name) || '김도윤', ans: {}, birth: null,
        look: (S0 && S0.look) || defaultLook(),
        body: S0 ? { height: bodyOf().height, weight: bodyOf().weight, cls: wclassIndex(bodyOf().weight) }
          : { height: 172, weight: 56, cls: 1 },
        traits: [], traitPts: 3
      };
      G2.view = 'create';
      renderCreate();
      window.scrollTo(0, 0);
      return;
    } catch (e) { warn('startCreate', e); }
    return _startCreate.apply(this, arguments);
  };

  /* 만들기 머리글 — 처음부터 끝까지 9칸(1/9 ~ 9/9) */
  var _rc = W.renderCreate;
  W.renderCreate = function () {
    var r = _rc.apply(this, arguments);
    try {
      var c = W.G2 && G2.create;
      if (c && G2.view === 'create') {
        var page = $('#app .hub-page');
        if (page) {
          var shown = c.step + 1 + (c.birth ? 1 : 0);
          var sp = $('.hub-date span', page); if (sp) sp.textContent = shown + ' / 9';
          var pr = $('.prog', page); if (pr && pr.children.length !== 9) pr.innerHTML = stepDots(9, shown - 1);
        }
      }
    } catch (e) { warn('renderCreate', e); }
    return r;
  };
  if (W.UI && UI.renderCreate) UI.renderCreate = W.renderCreate;

  /* 마지막 문항(7번째 칸)에 답하면 → 첫 출발 결과 화면 */
  var _pick = UI.pickAnswer;
  UI.pickAnswer = function () {
    var r = _pick.apply(this, arguments);
    try {
      var c = W.G2 && G2.create;
      if (c && G2.view === 'create' && c.step === 7 && !c.birth) enterBirthResult();
    } catch (e) { warn('pickAnswer', e); }
    return r;
  };

  /* '이 출발로 시작' → 첫 체육관(9/9) */
  var _birthStart = UI.birthStart;
  UI.birthStart = function () {
    var c = W.G2 && G2.create;
    if (c && G2.view === 'birth' && c.step === 7) {
      c.birth = W.V99B.cur || c.birth;
      c.step = 7;
      G2.view = 'create';
      renderCreate();
      window.scrollTo(0, 0);
      sfx('tap');
      return;
    }
    return _birthStart.apply(this, arguments);
  };

  function backToQuiz() {
    var c = W.G2 && G2.create; if (!c) return;
    c.step = 6; c.birth = null; c.v948 = null;
    if (W.V99B) W.V99B.cur = null;
    G2.view = 'create';
    renderCreate();
    window.scrollTo(0, 0);
    sfx('tap');
  }

  var _backCreate = UI.backCreate;
  UI.backCreate = function () {
    var c = W.G2 && G2.create;
    try {
      if (c) {
        if (G2.view === 'birth') { backToQuiz(); return; }                         /* 첫 출발 → 마지막 문항 */
        if (G2.view === 'create' && c.step === 7 && c.birth) {                     /* 첫 체육관 → 첫 출발 */
          G2.view = 'birth'; W.V99B.cur = c.birth; W.V99B.renderBirth(); dress(); return;
        }
        if (G2.view === 'create' && c.step === 0) { G2.view = 'title'; renderTitle(); window.scrollTo(0, 0); return; }
      }
    } catch (e) { warn('backCreate', e); }
    return _backCreate.apply(this, arguments);
  };

  var _backBirth = UI.backBirth;
  UI.backBirth = function () {
    if (W.G2 && G2.create && G2.create.step === 7) { backToQuiz(); return; }
    return _backBirth.apply(this, arguments);
  };

  /* '나라 다시 뽑기' — 나라·도시·시각만 새로, 집안(분위)은 문항 답 그대로 */
  var _birthRoll = UI.birthRoll;
  UI.birthRoll = function () {
    var c = W.G2 && G2.create;
    if (c && G2.view === 'birth' && c.step === 7 && W.V99B) {
      var B = W.V99B, keep = B.cur ? B.cur.dec : null;
      var b = B.roll();
      if (keep != null) { b.dec = keep; b.tier = B.tierOf(keep); }
      B.cur = b; c.birth = b;
      B.renderBirth(); dress();
      sfx('card');
      return;
    }
    return _birthRoll.apply(this, arguments);
  };

  function syncBirth() {
    var c = W.G2 && G2.create;
    if (c && G2.view === 'birth' && c.step === 7 && W.V99B && W.V99B.cur) c.birth = W.V99B.cur;
  }
  var _birthDirect = UI.birthDirect;
  UI.birthDirect = function () { var r = _birthDirect.apply(this, arguments); try { syncBirth(); dress(); } catch (e) { } return r; };
  var _birthPickCity = UI.birthPickCity;
  UI.birthPickCity = function () { var r = _birthPickCity.apply(this, arguments); try { syncBirth(); dress(); } catch (e) { } return r; };
  var _birthPickBack = UI.birthPickBack;
  UI.birthPickBack = function () { var r = _birthPickBack.apply(this, arguments); try { syncBirth(); dress(); } catch (e) { } return r; };
  var _renderBirth = W.V99B.renderBirth;
  W.V99B.renderBirth = function () { var r = _renderBirth.apply(this, arguments); try { syncBirth(); dress(); } catch (e) { } return r; };

  /* ======================================================================
     ④ 전신 미리보기 — v9.32 완성 일러스트 위에 머리 파츠(v9.25)를 겹친다
     ====================================================================== */
  function lookHeadHTML(lk) {
    var h = '';
    try { h = W.v925HeadHTML({ look: lk || {} }); } catch (e) { h = ''; }
    return h ? '<span class="v948-lookhead" data-v948-lookhead="1">' + h + '</span>' : '';
  }
  V.lookHeadHTML = lookHeadHTML;

  if (typeof W.lookEditorHTML === 'function' && !W.lookEditorHTML.__v948) {
    var _le = W.lookEditorHTML;
    var le948 = function () {
      var h = _le.apply(this, arguments);
      try {
        var t = (typeof lookTarget === 'function' ? lookTarget() : null) || {};
        var lk = t.look || (W.S && S.look) || { skin: 1 };
        var head = lookHeadHTML(lk);
        if (head) {
          var k = h.lastIndexOf('</div></div>');
          if (k >= 0) h = h.slice(0, k) + head + h.slice(k);
        }
        h = h.split('v9.32 일러스트 · 피부톤 반영').join('v9.32 일러스트 · 헤어·눈매·피부톤 반영');
      } catch (e) { warn('lookEditor', e); }
      return h;
    };
    le948.__v948 = true;
    W.lookEditorHTML = le948;
    if (W.UI && UI.lookEditorHTML) UI.lookEditorHTML = le948;
  }
})();
