/* ============================================================================
   v9.56 — 대화창 「나」 흉상 = v9.33 프로필 아바타 크롭
   ① 대화창 「나」 흉상(P2.bust · .v917-pf-me · .v916-cap 52px · .v916-busts 44px): 옛 v925 고정틀 머리 대신
      현재 착용 중인 v9.33 프로필 아바타(v933 avatars)를 크롭해 보여 준다. 아바타를 바꾸면 열린 흉상도 즉시 바뀐다.
      표정 라벨(P.EXPR_NAME · "내 캐릭터 · 미소")과 표정 기호(✨·💦·💤)는 그대로 살린다.
   ② 시합 4포즈(guard·jab·cross·weave)는 v9.32 원본 스프라이트(assets/v932/{pose}-{base}-{tone}.webp) 그대로 —
      v9.56 은 시합 그림을 덧씌우지도 가리지도 않는다. lt/dk 머리카락 점박이 노이즈는 원화 자체를 정리했다
      (tools/v956-hair-clean.py · md 머리카락 기준). 잽/크로스 구분은 tools/v956.css 의 연출(v956jab · v956cross).
   원칙: 새 저장 키 0 · 외부 주소 0 · 로비 좌상단 아바타/프로필 탭(v9.33) 변경 0. 표시 전용.
   ========================================================================== */
(function () {
  'use strict';
  if (window.__v956) return;
  window.__v956 = true;
  var W = window;
  var V = W.V956 = W.V956 || { ver: '9.56.0' };
  function warn(tag, e) { if (window.console) console.warn('[v956 ' + tag + ']', e); }
  function mb(p) { try { if (typeof W.mbImg === 'function') return W.mbImg(p); } catch (e) { } return p; }

  /* ======================================================================
     ① 대화창 「나」 흉상 — v9.33 프로필 아바타 크롭
     ====================================================================== */
  var EX_EMO = { smile: '✨', laugh: '✨', awkward: '💦', sleep: '💤' };
  V.EX_EMO = EX_EMO;
  function avatarNow() {
    try {
      var D = W.V933 && V933.DATA;
      if (!D || !D.avatars) return null;
      var d = (V933.data && V933.data()) || null;
      var list = D.avatars.base.concat(D.avatars.locked || []);
      var by = {};
      for (var i = 0; i < list.length; i++) by[list[i].id] = list[i];
      var av = (d && by[d.avatarId]) || D.avatars.base[0];
      if (!av) return null;
      return { id: av.id, name: av.name || '', src: mb(D.basePath + av.file) };
    } catch (e) { warn('avatar', e); return null; }
  }
  V.avatar = avatarNow;
  function bustInner(expr) {
    var av = avatarNow();
    var emo = EX_EMO[expr] || '';
    return '<span class="p2-bust-in v956-bust-in">' +
      '<img class="v956-av" data-v956-av="' + (av ? av.id : '') + '" src="' + (av ? av.src : '') + '" alt="내 프로필" draggable="false" decoding="async">' +
      (emo ? '<i class="v956-ex" aria-hidden="true">' + emo + '</i>' : '') +
      '</span>';
  }
  function bustHTML(o) {
    o = o || {};
    var expr = o.expr || (W.P2 && P2.expr) || 'default';
    var av = avatarNow();
    return '<span class="p2-bust v956-bust" data-p2-expr="' + expr + '" data-v956-bust="1" data-v956-avatar="' +
      (av ? av.id : '') + '" data-v956-key="' + (av ? av.id : '') + '|' + expr + '">' + bustInner(expr) + '</span>';
  }
  V.bust = bustHTML;
  V.bustInner = bustInner;
  function bustKey(expr) { var av = avatarNow(); return (av ? av.id : '') + '|' + expr; }
  /* v916 캡션(.v916-cap)·스토리 카드(.v916-busts)는 v916 안의 지역 bustHTML 을 쓰므로 DOM 에서 갈아 끼운다 */
  function upgradeBusts() {
    var els = document.querySelectorAll('.p2-bust');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var expr = el.getAttribute('data-p2-expr') || (W.P2 && P2.expr) || 'default';
      var key = bustKey(expr);
      if (el.classList.contains('v956-bust') && el.getAttribute('data-v956-key') === key && el.querySelector('.v956-av')) continue;
      el.classList.add('v956-bust');
      el.setAttribute('data-v956-bust', '1');
      el.setAttribute('data-v956-key', key);
      el.setAttribute('data-v956-avatar', (avatarNow() || {}).id || '');
      el.innerHTML = bustInner(expr);
    }
  }
  V.upgradeBusts = upgradeBusts;
  function refreshBusts() {
    var els = document.querySelectorAll('.p2-bust');
    for (var i = 0; i < els.length; i++) { els[i].setAttribute('data-v956-key', ''); }
    upgradeBusts();
  }
  V.refreshBusts = refreshBusts;

  /* P2.bust 교체 — v917 대화창은 P.bust(...) 를 호출 시점에 찾으므로 바로 새 흉상이 나온다 */
  if (W.P2) W.P2.bust = bustHTML;

  /* v9.33 아바타 변경 → 열린 대화 흉상 즉시 반영 (equip · syncHud 뒤에 한 번 더) */
  if (W.V933) {
    ['equip', 'syncHud'].forEach(function (k) {
      if (typeof V933[k] !== 'function' || V933[k].__v956) return;
      var orig = V933[k];
      var wrapped = function () {
        var r = orig.apply(this, arguments);
        try { refreshBusts(); } catch (e) { warn('refresh', e); }
        return r;
      };
      wrapped.__v956 = true;
      V933[k] = wrapped;
    });
  }

  /* DOM 이 바뀔 때(장면 시트) 흉상을 맞춘다. 속성 변경은 보지 않아 재진입이 끝난다 */
  var pending = false;
  function run() {
    pending = false;
    upgradeBusts();
  }
  function schedule() {
    if (pending) return;
    pending = true;
    if (typeof W.requestAnimationFrame === 'function') W.requestAnimationFrame(function () { try { run(); } catch (e) { warn('run', e); } });
    else setTimeout(function () { try { run(); } catch (e) { warn('run', e); } }, 30);
  }
  try {
    if (typeof MutationObserver === 'function') {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
  } catch (e) { warn('observer', e); }
  schedule();
})();
