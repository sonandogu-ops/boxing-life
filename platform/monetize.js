/* ============================================================================
   platform/monetize.js — 수익화 슬롯 연결 (Capacitor 에서만 동작)
   · 연결 지점: UI.v97Store (index.html v9.7, 20710행). STORE_DEF/storeUsed 는 클로저 안이라 직접 못 건드린다.
   · 광고: Google 공개 "테스트" 광고단위만 허용한다. 실제 ID 는 넣지 않는다 (계정 준비 후 별도 작업).
   · 결제: 없음. v9.9 작업 규칙 — 게임 머니만 쓰고, 능력치를 현금으로 파는 상품은 만들지 않는다.
     (스페셜 팩은 게임 안 원화로 사는 상품이라 그대로 원본 UI.v97Store 가 처리한다.)
   · 웹에서는 이 파일이 로드되지 않고, 로드되더라도 Platform 이 없으면 즉시 빠진다.
   ========================================================================== */
(function () {
  'use strict';
  var P = window.Platform;
  if (!P || !P.native || !window.UI || typeof UI.v97Store !== 'function') return;

  /* ---------- Google 공개 테스트 ID (https://developers.google.com/admob/android/test-ads) */
  var TEST_PREFIX = 'ca-app-pub-3940256099942544';
  var TEST_REWARDED = { android: 'ca-app-pub-3940256099942544/5224354917', ios: 'ca-app-pub-3940256099942544/1712485313' };
  function assertTestId(id) {
    if (String(id).indexOf(TEST_PREFIX + '/') !== 0) throw new Error('테스트 광고단위만 허용: ' + id);
    return id;
  }

  /* ---------- 슬롯 (현금 결제 상품 없음) */
  var SLOT = {
    pack: { once: 'life', via: 'game' },     /* 게임 머니 — 원본 그대로 */
    heal: { once: 'season', via: 'rewarded' },
    season: { once: 'season', via: 'free' }   /* 무료 참가 유지 */
  };

  /* 게임의 storeUsed() 와 같은 규칙 (S.v97.store) — 광고를 보여 주기 전에 확인해야 "보고도 보상 못 받는" 일이 없다 */
  function alreadyUsed(id) {
    var def = SLOT[id];
    if (!def || !window.S || !S.v97 || !S.v97.store) return false;
    if (def.once === 'life') return !!S.v97.store[id];
    return S.v97.store[id] === (S.seasonNo || 0);
  }

  /* ---------- 보상형 광고 (AdMob 플러그인이 없으면 실패로 처리) */
  var Ads = {
    ready: false,
    init: function () {
      var A = P.plugin('AdMob');
      if (!A) return Promise.resolve(false);
      return A.initialize({ initializeForTesting: true }).then(function () { Ads.ready = true; return true; }, function () { return false; });
    },
    rewarded: function () {
      var A = P.plugin('AdMob');
      if (!A) return Promise.resolve(false);
      var id = assertTestId(TEST_REWARDED[P.os] || TEST_REWARDED.android);
      var bgmWasOn = false;
      try { bgmWasOn = window.BGM && !BGM.isMuted(); if (bgmWasOn) BGM.pause(); } catch (e) { }
      var resume = function (ok) { try { if (bgmWasOn) BGM.resume(); } catch (e) { } return ok; };
      return (Ads.ready ? Promise.resolve(true) : Ads.init())
        .then(function () { return A.prepareRewardVideoAd({ adId: id, isTesting: true }); })
        .then(function () { return A.showRewardVideoAd(); })
        .then(function (reward) { return resume(!!reward); }, function () { return resume(false); });
    }
  };

  /* ---------- 슬롯 감싸기: 원본 UI.v97Store 가 실제 지급·1회 제한·저장을 그대로 한다 */
  P.wrap(UI, 'v97Store', function (orig) {
    return function (id) {
      var self = this, slot = SLOT[id];
      if (!slot || slot.via === 'free' || alreadyUsed(id)) return orig.call(self, id);
      if (slot.via === 'rewarded') {
        return Ads.rewarded().then(function (ok) {
          if (ok) orig.call(self, id);
          else { try { toast('광고를 끝까지 보면 회복할 수 있어요'); } catch (e) { } }
        });
      }
      return orig.call(self, id);
    };
  });

  window.Monetize = { Ads: Ads, alreadyUsed: alreadyUsed, TEST_REWARDED: TEST_REWARDED, assertTestId: assertTestId };
})();
