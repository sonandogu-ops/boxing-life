/* v9.45 — [다음 진행] 제거 · 자연스러운 월 흐름 · 한 달 AP 5칸(활동 보상 0.70배)
   · AP 3→5 상한·칸 수·문구는 index.html 본문에서 AP_MAX/AP_BAL 로 바꿨다.
   · 이 레이어는 ① 알바 노선표 1회 보정 ② AP를 다 쓴 활동의 결과 카드·시트를 닫으면
     저절로 월말 마감(endMonth → 월간 결산 → 다음 달·스토리·시합)이 이어지게 잇는다. */
(function () {
  'use strict';
  var W = window;
  if (W.__v945) return;
  W.__v945 = true;
  var V = W.V945 = W.V945 || { ver: '9.45.0' };
  function apNow() { try { return apLeft(); } catch (e) { return 0; } }
  function ovHas() { try { return !!(W.OV && OV.innerHTML); } catch (e) { return false; } }

  /* ① 알바 일당·피로 0.70배 — V910 노선표를 한 번만 조정(두 번 돌아도 같은 값) */
  try {
    if (W.V910 && V910.routes) {
      Object.keys(V910.routes).forEach(function (k) {
        (V910.routes[k].jobs || []).forEach(function (j) {
          if (j.__v945) return;
          j.__v945 = 1;
          j.pay = Math.round(j.pay * AP_BAL / 100) * 100;
          if (j.fat) j.fat = Math.max(1, Math.round(j.fat * AP_BAL));
        });
      });
    }
  } catch (e) { }

  /* ② AP를 다 쓴 활동이 끝나 결과 카드·시트가 닫힌 뒤 — 저절로 월말 마감 */
  var busy = false;
  function canEnd() {
    if (busy || !W.S || S.ended) return false;
    if (apNow() > 0) return false;                              /* 아직 이번 달 AP가 남았다 */
    if (W.G2 && G2.view !== 'game') return false;                 /* 시합·생성 화면 */
    if (ovHas()) return false;                                    /* 결과 카드·이야기·결산 시트가 떠 있다 */
    if (document.querySelector('.v7-act')) return false;          /* 훈련 연출·결과 카드 */
    if (W.V96 && V96.live) return false;                          /* 실시간 시합 중 */
    if (document.querySelector('.arena')) return false;           /* 시합 리포트 */
    try { if (W.V933 && V933.games) { var g = V933.games(); if (g.rh || g.tr) return false; } } catch (e) { }
    if (W.G2 && G2.queue && G2.queue.length) return false;        /* 스토리·계체·대회 큐가 남았다 */
    var top = (W.V7 && V7.stack && V7.stack.length) ? V7.stack[V7.stack.length - 1].kind : '';
    if (top && top !== 'train' && top !== 'map') return false;
    if (!top && !document.querySelector('.v7-lobby')) return false;
    return true;
  }
  function endMonthIfDone() {
    if (!canEnd()) return false;
    busy = true;
    try {
      try { closeSheet(); } catch (e) { }
      try { v7CloseAct(); } catch (e) { }
      try { v7CloseAllScenes(); } catch (e) { }
      try { renderHome(); } catch (e) { }
      if (typeof advanceMonth === 'function') advanceMonth(); else endMonth();
    } finally { busy = false; }
    return true;
  }
  V.canEnd = canEnd;
  V.endMonthIfDone = endMonthIfDone;
  function later(ms) { setTimeout(function () { try { endMonthIfDone(); } catch (e) { } }, ms == null ? 60 : ms); }
  V.later = later;

  /* 결과 확인 버튼(afterAction): 남아 있던 결과 시트를 먼저 닫고 원래 처리로 */
  var _after = W.afterAction;
  if (typeof _after === 'function' && !_after.__v945) {
    var after945 = function () {
      try { closeSheet(); } catch (e) { }
      return _after.apply(this, arguments);
    };
    after945.__v945 = true;
    W.afterAction = after945;
    if (W.UI && UI.afterAction) UI.afterAction = after945;
  }

  /* 미트치기·승급 심사 등 결과 시트의 '확인' → AP 0이면 월말 마감 */
  try {
    if (W.V933 && typeof V933.closeResult === 'function' && !V933.closeResult.__v945) {
      var _close = V933.closeResult;
      var close945 = function () { var r = _close.apply(this, arguments); later(30); return r; };
      close945.__v945 = true;
      V933.closeResult = close945;
    }
  } catch (e) { }

  /* 로비·씬이 다시 그려질 때(대회 리포트→로비, 데이트→로비, 알바 콜백→로비…) AP 0이면 월말 마감 */
  var _rh = W.renderHome;
  if (typeof _rh === 'function' && !_rh.__v945) {
    var rh945 = function () {
      try {
        if (apNow() <= 0 && ovHas() && document.querySelector('.overlay .v914mg')) closeSheet();   /* 끝난 알바 판이 남아 있으면 닫는다 */
      } catch (e) { }
      var r = _rh.apply(this, arguments);
      if (apNow() <= 0) later(60);
      return r;
    };
    rh945.__v945 = true;
    W.renderHome = rh945;
    if (W.UI) UI.renderHome = rh945;
  }
  var _rbt = W.renderByTab;
  if (typeof _rbt === 'function' && !_rbt.__v945) {
    var rbt945 = function () { var r = _rbt.apply(this, arguments); if (apNow() <= 0) later(60); return r; };
    rbt945.__v945 = true;
    W.renderByTab = rbt945;
    if (W.UI) UI.renderByTab = rbt945;
  }
})();
