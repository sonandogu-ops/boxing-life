/* ============================================================================
   platform/native.js — 모바일 네이티브 다듬기 (Capacitor 에서만 동작)
   · 안드로이드 뒤로가기 → 열린 시트 닫기 (지금은 처리가 없어 앱이 바로 꺼진다)
   · 앱 백그라운드/복귀 → BGM 멈춤/재개 (visibilitychange 보강)
   · 세이브 코드 복사 → 네이티브 클립보드 (WebView 에서 execCommand('copy') 가 실패할 수 있다)
   · 진동 → 햅틱 (iOS WebView 는 navigator.vibrate 미지원)
   · localStorage 미러 → Preferences (iOS 가 저장공간 압박 때 WebView 저장소를 지울 수 있다)
   원본 함수는 지우지 않고 감싸기만 한다. 플러그인이 없으면 원본 동작 그대로.
   ========================================================================== */
(function () {
  'use strict';
  var P = window.Platform;
  if (!P || !P.native) return;

  var App = P.plugin('App'), Clip = P.plugin('Clipboard'), Hap = P.plugin('Haptics'), Pref = P.plugin('Preferences');
  var KEYS = (window.BoxCodec && BoxCodec.CODE_KEYS) || [];

  /* ---------- 뒤로가기 */
  if (App && App.addListener) {
    App.addListener('backButton', function () {
      try {
        var sheet = document.querySelector('#overlay .sheet, .overlay .sheet');
        if (sheet && typeof closeSheet === 'function') { closeSheet(); return; }
        if (window.V96 && V96.live) return;              /* 시합 중에는 무시 (실수로 나가지 않게) */
        if (App.minimizeApp) App.minimizeApp();
      } catch (e) { }
    });
    /* ---------- 백그라운드 */
    App.addListener('pause', function () { try { if (window.BGM) BGM.pause(); } catch (e) { } });
    App.addListener('resume', function () { try { if (window.BGM) BGM.resume(); } catch (e) { } });
  }

  /* ---------- 세이브 코드 복사 */
  if (Clip && window.UI) {
    P.wrap(UI, 'v96Copy', function (orig) {
      return function () {
        var t = document.getElementById('v96out');
        if (!t || !t.value) return orig.apply(this, arguments);
        var self = this, args = arguments;
        Clip.write({ string: t.value }).then(function () {
          try { toast('세이브 코드를 복사했어요'); SFX.play('tap'); } catch (e) { }
        }, function () { orig.apply(self, args); });
      };
    });
  }

  /* ---------- 햅틱 */
  if (Hap && typeof window.buzz === 'function') {
    var _buzz = window.buzz;
    window.buzz = function (ms) {
      try {
        var style = ms >= 30 ? 'HEAVY' : (ms >= 15 ? 'MEDIUM' : 'LIGHT');
        Hap.impact({ style: style }).catch(function () { _buzz(ms); });
      } catch (e) { _buzz(ms); }
    };
  }

  /* ---------- 저장소 미러 (8개 세이브 키만. sound/bgm 은 기기 설정이라 제외) */
  if (Pref && typeof window.storageSet === 'function') {
    var pending = {}, timer = 0;
    function flush() {
      timer = 0;
      Object.keys(pending).forEach(function (k) { Pref.set({ key: k, value: pending[k] }); });
      pending = {};
    }
    var _set = window.storageSet;
    window.storageSet = function (k, v) {
      var ok = _set(k, v);
      if (ok && KEYS.indexOf(k) >= 0) { pending[k] = String(v); if (!timer) timer = setTimeout(flush, 800); }
      return ok;
    };
    if (App && App.addListener) App.addListener('pause', function () { if (timer) { clearTimeout(timer); flush(); } });

    /* 시작 시: WebView 저장소가 비었는데 미러가 있으면 한 번만 복구하고 새로 연다.
       (부트가 localStorage 를 동기로 읽기 때문에 reload 방식만 안전하다) */
    var SAVE = 'boxing-life.save.v1';
    var hasLocal = false;
    try { hasLocal = !!localStorage.getItem(SAVE); } catch (e) { }
    if (!hasLocal) {
      Pref.get({ key: SAVE }).then(function (r) {
        if (!r || !r.value) return;
        try { if (sessionStorage.getItem('bl.restored')) return; sessionStorage.setItem('bl.restored', '1'); } catch (e) { return; }
        return Promise.all(KEYS.map(function (k) {
          return Pref.get({ key: k }).then(function (x) { if (x && x.value != null && x.value !== '') localStorage.setItem(k, x.value); });
        })).then(function () { location.reload(); });
      });
    } else {
      /* 세이브 코드 적용(applyCode 는 storageSet 을 거치지 않는다) 뒤에도 미러가 따라오도록 한 번 동기화 */
      KEYS.forEach(function (k) { var v = localStorage.getItem(k); if (v != null) Pref.set({ key: k, value: v }); });
    }
  }
})();
