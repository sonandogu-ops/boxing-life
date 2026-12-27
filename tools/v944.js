/* ============================================================================
   v9.44 — 화면 마감 청소 (용량 다이어트는 tools/boxing-miniapp-sync.py 가 따로 맡는다)
   1) v9.43 코칭 스태프 시트 머리글의 영문 'COACHING STAFF' → 한국어 '전문 코칭진'
   2) 스태프 시트가 열려 있을 때의 알림(고용·승급·해고)은 떠 있는 토스트(화면 아래 96px)가
      카드 능력치·버튼을 덮던 것을, 시트 요약 칸 아래 한 줄에 잠깐 보이는 안내로 바꾼다
   3) 코너 패널이 열리면 이전에 떠 있던 COMBO ×N 칩을 즉시 끈다 (v9.42·v9.43 코너 글자를 가림)
   게임 동작·연출·저장값은 바꾸지 않는다. 새 저장 키 없음.
   ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (W.__v944) return;
  W.__v944 = true;

  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sheet() { return $('.v943-sheet'); }

  /* 1) 머리글 영문 서브라벨 → 한국어 */
  if (W.V943 && typeof V943.html === 'function' && !V943.html.__v944) {
    var _html = V943.html;
    var html944 = function () {
      var h = _html.apply(this, arguments);
      return String(h).replace('<small>COACHING STAFF</small>', '<small>전문 코칭진</small>');
    };
    html944.__v944 = true;
    V943.html = html944;
  }

  /* 2) 스태프 시트 안 알림 — 시트 요약 줄에 잠깐 적는다 (카드 위를 덮지 않는다) */
  var flashT = 0;
  function flash(msg) {
    var b = sheet(), p = b && $('.v943-sum p', b); if (!p) return false;
    if (!p.getAttribute('data-v944-base')) p.setAttribute('data-v944-base', p.innerHTML);
    if (!p.getAttribute('data-v944-flash')) {
      p.setAttribute('data-v944-flash', '1');
      p.innerHTML = '<b data-v944-msg="1">' + esc(msg) + '</b>';
    } else {
      var m = $('[data-v944-msg]', p); if (m) m.textContent = String(msg == null ? '' : msg);
    }
    clearTimeout(flashT);
    flashT = setTimeout(function () {
      var q = sheet(), r = q && $('.v943-sum p[data-v944-flash]', q);
      if (!r) return;
      r.innerHTML = r.getAttribute('data-v944-base') || '';
      r.removeAttribute('data-v944-flash');
      r.removeAttribute('data-v944-base');
    }, 2400);
    return true;
  }
  W.V944 = W.V944 || {};
  W.V944.flash = flash;

  var _toast = W.toast;
  if (typeof _toast === 'function' && !_toast.__v944) {
    var toast944 = function (msg, kind) {
      try { if (sheet() && flash(msg)) return; } catch (e) { }
      return _toast.apply(this, arguments);
    };
    toast944.__v944 = true;
    W.toast = toast944;
    if (W.UI && UI.toast) UI.toast = W.toast;
  }

  /* 3) 코너 패널이 열리면 이전 COMBO 칩을 바로 끈다 (CSS 도 tray=free 에서 숨긴다) */
  function clearCombo() {
    var list = document.querySelectorAll('.v931-combochip.on');
    for (var i = 0; i < list.length; i++) list[i].classList.remove('on');
  }
  var _corner = W.v9CornerPanel;
  if (typeof _corner === 'function' && !_corner.__v944) {
    var corner944 = function () {
      var h = _corner.apply(this, arguments);
      try { clearCombo(); } catch (e) { }
      return h;
    };
    corner944.__v944 = true;
    W.v9CornerPanel = corner944;
  }
})();
