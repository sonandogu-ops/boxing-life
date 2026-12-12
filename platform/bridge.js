/* ============================================================================
   platform/bridge.js — 네이티브(Capacitor) 감지 + 공용 도구
   · window.Capacitor 가 없거나 네이티브가 아니면 아무것도 하지 않는다 (웹 = 지금과 100% 같음).
   · 이 파일들은 루트 index.html 에는 들어가지 않는다. tools/sync-web.mjs 가 www/index.html 에만 넣는다.
   · 순서: codec → bridge → native → monetize → cloud
   ========================================================================== */
(function () {
  'use strict';
  var C = window.Capacitor;
  var isNative = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
  if (!isNative) return;

  var plugins = C.Plugins || {};
  window.Platform = {
    native: true,
    os: (C.getPlatform && C.getPlatform()) || 'unknown',   /* 'android' | 'ios' */
    plugin: function (name) { return plugins[name] || null; },
    /* 게임 전역 함수가 있을 때만 감싼다. 원본은 지우지 않고 항상 먼저/나중에 부른다. */
    wrap: function (owner, name, make) {
      if (!owner || typeof owner[name] !== 'function' || owner[name].__platformWrapped) return false;
      var orig = owner[name];
      var w = make(orig);
      w.__platformWrapped = true;
      w.__orig = orig;
      owner[name] = w;
      return true;
    },
    log: function () { try { console.info.apply(console, ['[platform]'].concat([].slice.call(arguments))); } catch (e) { } }
  };
})();
