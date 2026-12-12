/* ============================================================================
   platform/cloud.js — 클라우드 세이브 연결부 (지금은 꺼져 있음)
   · 켜지는 조건 3가지가 모두 있어야 한다:
       1) Capacitor 네이티브 (window.Platform)
       2) window.BOX_CLOUD_CONFIG   — Firebase 프로젝트 준비 후 채운다 (지금 없음)
       3) window.BoxCloudAdapter    — Firebase SDK 를 감싼 어댑터 {signIn, get(uid), put(uid, doc)}
   · 셋 중 하나라도 없으면 아무것도 하지 않는다.
   · 업로드 훅은 save() 가 아니라 storageSet 을 감싼다 — 카드·전당·레거시·칭호는 save() 를 거치지 않기 때문.
   ========================================================================== */
(function () {
  'use strict';
  var P = window.Platform;
  if (!P || !P.native || !window.BOX_CLOUD_CONFIG || !window.BoxCloudAdapter || !window.BoxCodec || !window.BoxSync) return;

  var A = window.BoxCloudAdapter, KEYS = BoxCodec.CODE_KEYS;
  var state = { uid: null, remote: null, mode: 'idle', busy: false };

  function localData() {
    var r = BoxCodec.decode(BoxCodec.encode(localStorage).code);
    return r.err ? { data: {} } : { data: r.data };
  }

  function upload() {
    if (!state.uid || state.busy || state.mode !== 'sync') return;
    var local = localData();
    if (!BoxSync.canAutoUpload(local.data, state.remote)) return;
    var enc = BoxCodec.encode(localStorage), sum = BoxCodec.summary(local.data);
    var doc = { code: enc.code, format: 96, rev: BoxSync.nextRev(state.remote), device: P.os,
      age: sum.age || 0, months: sum.months || 0, run: sum.run || 1, bytes: enc.code.length };
    state.busy = true;
    A.put(state.uid, doc).then(function () {
      state.remote = { data: local.data, rev: doc.rev };
    }, function (e) {
      /* rev 충돌 = 다른 기기가 먼저 올렸다 → 자동으로 덮지 않고 다시 받아서 고르게 한다 */
      state.mode = 'conflict';
      try { toast('다른 기기에서 저장된 진행이 있어요 · 설정에서 확인해 주세요'); } catch (x) { }
    }).then(function () { state.busy = false; });
  }
  var sched = BoxSync.makeScheduler(upload, 8000);

  var _set = window.storageSet;
  window.storageSet = function (k, v) {
    var ok = _set(k, v);
    if (ok && KEYS.indexOf(k) >= 0) sched.touch();
    return ok;
  };
  var App = P.plugin('App');
  if (App && App.addListener) App.addListener('pause', function () { sched.flush(); });

  A.signIn().then(function (uid) {
    state.uid = uid;
    return A.get(uid);
  }).then(function (remoteDoc) {
    var remote = null;
    if (remoteDoc && remoteDoc.code) {
      var r = BoxCodec.decode(remoteDoc.code, { strict: true });
      if (!r.err) remote = { data: r.data, rev: remoteDoc.rev };
    }
    state.remote = remote;
    var d = BoxSync.decide(localData(), remote);
    state.mode = (d === 'upload-first' || d === 'in-sync' || d === 'noop') ? 'sync' : d;
    if (d === 'upload-first') upload();
    /* offer-download / conflict 는 UI(설정 시트)에서 사용자가 고른다 — 다음 단계 작업 */
  }).catch(function () { state.mode = 'offline'; });

  window.BoxCloud = { state: state, flush: function () { sched.flush(); } };
})();
